import { getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore, type DocumentReference } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import * as logger from 'firebase-functions/logger';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import {
  collectDueNotificationCandidates,
  normalizeNotificationSettings,
  type GoalRecord,
  type HabitLogRecord,
  type HabitRecord,
  type MilestoneRecord,
  type NotificationSettingsInput,
  type ScheduledReminderCandidate,
  type TaskRecord,
  type WorkoutRecord,
} from './notificationPlanner.js';

const FIRESTORE_DATABASE_ID =
  process.env.FIRESTORE_DATABASE_ID || 'ai-studio-0336c3fa-7944-4ad1-aaa9-3aae790279cb';

const app = getApps().length > 0 ? getApps()[0] : initializeApp();
const db = getFirestore(app, FIRESTORE_DATABASE_ID);
const messaging = getMessaging(app);

interface ActiveTokenEntry {
  ref: DocumentReference;
  token: string;
}

const INVALID_TOKEN_CODES = new Set([
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/mismatched-credential',
]);

async function collectActiveTokensByUser(): Promise<Map<string, ActiveTokenEntry[]>> {
  const tokensByUser = new Map<string, ActiveTokenEntry[]>();

  try {
    const snap = await db.collectionGroup('fcm_tokens').where('active', '==', true).get();
    for (const tokenDoc of snap.docs) {
      const parentUserId = tokenDoc.ref.parent.parent?.id;
      const data = tokenDoc.data() as { userId?: string; token?: string };
      if (!parentUserId || data.userId !== parentUserId || !data.token) continue;
      const existing = tokensByUser.get(parentUserId) ?? [];
      existing.push({ ref: tokenDoc.ref, token: data.token });
      tokensByUser.set(parentUserId, existing);
    }
    return tokensByUser;
  } catch (err) {
    // Fallback if collectionGroup single-field index is not yet deployed
    logger.warn('collectionGroup(fcm_tokens) fallback to user scan:', err);
    const usersSnap = await db.collection('users').limit(500).get();
    for (const userDoc of usersSnap.docs) {
      const tokensSnap = await userDoc.ref
        .collection('fcm_tokens')
        .where('active', '==', true)
        .get();
      if (tokensSnap.empty) continue;
      const entries: ActiveTokenEntry[] = [];
      for (const tokenDoc of tokensSnap.docs) {
        const data = tokenDoc.data() as { userId?: string; token?: string };
        if (data.userId === userDoc.id && data.token) {
          entries.push({ ref: tokenDoc.ref, token: data.token });
        }
      }
      if (entries.length > 0) {
        tokensByUser.set(userDoc.id, entries);
      }
    }
    return tokensByUser;
  }
}

async function sendMulticastWithCleanup(
  entries: ActiveTokenEntry[],
  payload: {
    title: string;
    body: string;
    url: string;
    tag: string;
    dispatchId: string;
    sourceType: string;
    sourceId: string;
    eventTime: string;
  }
): Promise<{ sentCount: number; failedCount: number }> {
  if (entries.length === 0) return { sentCount: 0, failedCount: 0 };

  const response = await messaging.sendEachForMulticast({
    tokens: entries.map((e) => e.token),
    data: {
      title: payload.title,
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      url: payload.url,
      tag: payload.tag,
      dispatchId: payload.dispatchId,
      sourceType: payload.sourceType,
      sourceId: payload.sourceId,
      eventTime: payload.eventTime,
      timestamp: String(Date.now()),
    },
    android: {
      priority: 'high',
    },
    webpush: {
      headers: {
        Urgency: 'high',
        TTL: '86400',
      },
      fcmOptions: {
        link: payload.url,
      },
    },
  });

  const deactivatePromises: Promise<unknown>[] = [];
  response.responses.forEach((res, idx) => {
    if (!res.success && res.error && INVALID_TOKEN_CODES.has(res.error.code)) {
      const target = entries[idx];
      if (target) {
        deactivatePromises.push(
          target.ref.update({
            active: false,
            updatedAt: FieldValue.serverTimestamp(),
          })
        );
      }
    }
  });

  if (deactivatePromises.length > 0) {
    await Promise.allSettled(deactivatePromises);
  }

  return {
    sentCount: response.successCount,
    failedCount: response.failureCount,
  };
}

async function claimDispatchSlot(
  userId: string,
  candidate: ScheduledReminderCandidate
): Promise<boolean> {
  const dispatchRef = db.doc(`users/${userId}/notification_dispatches/${candidate.dispatchId}`);
  try {
    await dispatchRef.create({
      userId,
      sourceType: candidate.sourceType,
      sourceId: candidate.sourceId.slice(0, 128),
      occurrenceKey: candidate.occurrenceKey.slice(0, 64),
      channel: 'fcm',
      title: candidate.title.slice(0, 200),
      body: candidate.body.slice(0, 500),
      targetUrl: candidate.targetUrl.slice(0, 200),
      status: 'sent',
      sentAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    });
    return true;
  } catch (err: unknown) {
    const code = (err as { code?: number | string })?.code;
    // gRPC ALREADY_EXISTS (6) means this notification was already dispatched
    if (code === 6 || code === 'already-exists') {
      return false;
    }
    throw err;
  }
}

async function processUserNotifications(userId: string, entries: ActiveTokenEntry[]): Promise<number> {
  const userSnap = await db.doc(`users/${userId}`).get();
  if (!userSnap.exists) return 0;

  const userData = userSnap.data() as {
    uid?: string;
    profile?: { timezone?: string; profileCompleted?: boolean };
    preferences?: {
      browserNotifications?: boolean;
      notificationSettings?: NotificationSettingsInput;
    };
  };

  if (userData.uid !== userId || !userData.profile?.profileCompleted) {
    return 0;
  }

  const settings = normalizeNotificationSettings(
    userData.preferences?.notificationSettings,
    userData.preferences?.browserNotifications
  );

  if (!settings.enabled) {
    return 0;
  }

  const timeZone = userData.profile?.timezone || 'Asia/Jakarta';
  const userRef = db.doc(`users/${userId}`);

  const [tasksSnap, habitsSnap, habitLogsSnap, workoutsSnap, goalsSnap, milestonesSnap] =
    await Promise.all([
      userRef.collection('tasks').where('userId', '==', userId).where('status', '==', 'active').get(),
      userRef.collection('habits').where('userId', '==', userId).where('status', '==', 'active').get(),
      userRef
        .collection('habit_logs')
        .where('userId', '==', userId)
        .where('status', '==', 'completed')
        .get(),
      userRef
        .collection('workouts')
        .where('userId', '==', userId)
        .where('status', '==', 'active')
        .get(),
      userRef.collection('goals').where('userId', '==', userId).where('status', '==', 'active').get(),
      userRef
        .collection('milestones')
        .where('userId', '==', userId)
        .where('status', '==', 'active')
        .get(),
    ]);

  const candidates = collectDueNotificationCandidates({
    tasks: tasksSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TaskRecord, 'id'>) })),
    habits: habitsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<HabitRecord, 'id'>) })),
    habitLogs: habitLogsSnap.docs.map((d) => d.data() as HabitLogRecord),
    workouts: workoutsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<WorkoutRecord, 'id'>),
    })),
    goals: goalsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GoalRecord, 'id'>) })),
    milestones: milestonesSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<MilestoneRecord, 'id'>),
    })),
    settings,
    timeZone,
    windowMinutes: 10,
  });

  let dispatched = 0;
  for (const candidate of candidates) {
    const claimed = await claimDispatchSlot(userId, candidate);
    if (!claimed) continue;

    const result = await sendMulticastWithCleanup(entries, {
      title: candidate.title,
      body: candidate.body,
      url: candidate.targetUrl,
      tag: candidate.dispatchId,
      dispatchId: candidate.dispatchId,
      sourceType: candidate.sourceType,
      sourceId: candidate.sourceId,
      eventTime: candidate.eventLabelTime,
    });

    if (result.sentCount > 0) {
      dispatched += result.sentCount;
    }
  }

  return dispatched;
}

export const dispatchScheduledNotifications = onSchedule(
  {
    schedule: 'every 1 minutes',
    timeZone: 'UTC',
    region: 'asia-southeast1',
    memory: '512MiB',
    timeoutSeconds: 120,
  },
  async () => {
    const tokensByUser = await collectActiveTokensByUser();
    if (tokensByUser.size === 0) {
      logger.debug('No active FCM tokens found.');
      return;
    }

    let totalDispatched = 0;
    const tasks: Promise<void>[] = [];

    for (const [userId, entries] of tokensByUser.entries()) {
      tasks.push(
        processUserNotifications(userId, entries)
          .then((count) => {
            totalDispatched += count;
          })
          .catch((err) => {
            logger.error(`Failed processing notifications for user ${userId}:`, err);
          })
      );
    }

    await Promise.all(tasks);
    logger.info('Scheduled notification run completed', {
      usersChecked: tokensByUser.size,
      totalDispatched,
    });
  }
);

export const sendTestNotification = onCall(
  {
    region: 'asia-southeast1',
    cors: true,
  },
  async (request) => {
    const uid = request.auth?.uid;
    const emailVerified = request.auth?.token?.email_verified === true;
    if (!uid || !emailVerified) {
      throw new HttpsError(
        'unauthenticated',
        'Autentikasi dan verifikasi email diperlukan untuk mengirim notifikasi uji.'
      );
    }

    const tokensSnap = await db
      .collection(`users/${uid}/fcm_tokens`)
      .where('userId', '==', uid)
      .where('active', '==', true)
      .get();

    const entries: ActiveTokenEntry[] = [];
    for (const docSnap of tokensSnap.docs) {
      const data = docSnap.data() as { userId?: string; token?: string };
      if (data.userId === uid && data.token) {
        entries.push({ ref: docSnap.ref, token: data.token });
      }
    }

    if (entries.length === 0) {
      throw new HttpsError(
        'failed-precondition',
        'Belum ada token perangkat aktif terdaftar untuk akun Anda.'
      );
    }

    const nowTime = new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    }).format(new Date());

    const result = await sendMulticastWithCleanup(entries, {
      title: 'Planify — Notifikasi Push Aktif',
      body: 'Pengingat real-time Planify berhasil terhubung ke perangkat Anda.',
      url: '/settings',
      tag: `planify-test-${Date.now()}`,
      dispatchId: `test_${uid}_${Date.now()}`,
      sourceType: 'reminder',
      sourceId: uid,
      eventTime: nowTime,
    });

    return result;
  }
);
