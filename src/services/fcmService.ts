import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import {
  getMessaging,
  getToken,
  isSupported as isMessagingSupported,
  onMessage,
  type MessagePayload,
  type Messaging,
} from 'firebase/messaging';
import { app, db, isFirebaseConfigured } from '@/src/config/firebase';
import type {
  DevicePlatformType,
  FcmTokenDocument,
  NotificationSettingsData,
} from '@/src/types/user';
import { handleFirestoreError, OperationType } from '@/src/utils/firestoreError';
import type { ScheduledReminderCandidate } from '@/src/utils/notificationSchedule';

const LOCAL_TOKEN_STORAGE_KEY = 'planify_fcm_token_record_v1';
const LOCAL_NOTIF_SETTINGS_PREFIX = 'planify_notif_settings_fallback_v1_';

export function isPermissionDeniedError(error: unknown): boolean {
  const code = (error as { code?: string })?.code ?? '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code === 'permission-denied' ||
    code === 'firestore/permission-denied' ||
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions')
  );
}

export function readLocalNotificationSettingsFallback(
  userId?: string | null
): NotificationSettingsData | undefined {
  if (!userId || typeof window === 'undefined') return undefined;
  try {
    const raw = window.localStorage.getItem(`${LOCAL_NOTIF_SETTINGS_PREFIX}${userId}`);
    if (!raw) return undefined;
    return JSON.parse(raw) as NotificationSettingsData;
  } catch {
    return undefined;
  }
}

export function writeLocalNotificationSettingsFallback(
  userId: string,
  settings: NotificationSettingsData
): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${LOCAL_NOTIF_SETTINGS_PREFIX}${userId}`,
      JSON.stringify(settings)
    );
  } catch {
    // Ignore storage quota restrictions
  }
}

interface StoredLocalTokenRecord {
  uid: string;
  tokenId: string;
  token: string;
}

export interface FcmCapabilities {
  notificationSupported: boolean;
  serviceWorkerSupported: boolean;
  pushSupported: boolean;
  messagingSupported: boolean;
  vapidConfigured: boolean;
  permission: NotificationPermission | 'unsupported';
  platform: DevicePlatformType;
  deviceLabel: string;
  isStandalonePWA: boolean;
}

export interface FcmSyncResult {
  status:
    | 'synced'
    | 'permission_denied'
    | 'permission_default'
    | 'unsupported'
    | 'vapid_missing'
    | 'rules_pending'
    | 'offline'
    | 'error';
  tokenId?: string;
  message?: string;
}

let cachedMessaging: Messaging | null = null;

function requireDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firestore belum terkonfigurasi.');
  }
  return db;
}

export function getVapidPublicKey(): string {
  return (import.meta.env.VITE_FIREBASE_VAPID_KEY || '').trim();
}

export function detectDevicePlatform(): {
  platform: DevicePlatformType;
  deviceLabel: string;
  isStandalonePWA: boolean;
} {
  if (typeof window === 'undefined') {
    return { platform: 'unknown', deviceLabel: 'Unknown Device', isStandalonePWA: false };
  }

  const ua = window.navigator.userAgent || '';
  const uaLower = ua.toLowerCase();
  const isStandalonePWA =
    window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;

  const isAndroid = /android/i.test(ua);
  const isIOS = /iphone|ipad|ipod/i.test(ua);

  const browser = uaLower.includes('edg')
    ? 'Edge'
    : uaLower.includes('chrome') || uaLower.includes('crios')
      ? 'Chrome'
      : uaLower.includes('firefox')
        ? 'Firefox'
        : uaLower.includes('safari')
          ? 'Safari'
          : 'Browser';

  if (isAndroid) {
    return {
      platform: isStandalonePWA ? 'android-pwa' : 'android-web',
      deviceLabel: isStandalonePWA ? `Android PWA (${browser})` : `Android ${browser}`,
      isStandalonePWA,
    };
  }

  if (isIOS) {
    return {
      platform: isStandalonePWA ? 'ios-pwa' : 'unknown',
      deviceLabel: isStandalonePWA ? 'iPhone/iPad PWA' : `iOS ${browser}`,
      isStandalonePWA,
    };
  }

  return {
    platform: 'desktop-web',
    deviceLabel: isStandalonePWA ? `Desktop PWA (${browser})` : `Desktop ${browser}`,
    isStandalonePWA,
  };
}

export async function getFcmCapabilities(): Promise<FcmCapabilities> {
  const notificationSupported = typeof window !== 'undefined' && 'Notification' in window;
  const serviceWorkerSupported =
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const pushSupported = typeof window !== 'undefined' && 'PushManager' in window;
  const vapidConfigured = getVapidPublicKey().length >= 20;
  const { platform, deviceLabel, isStandalonePWA } = detectDevicePlatform();

  let messagingSupported = false;
  if (notificationSupported && serviceWorkerSupported && pushSupported) {
    try {
      messagingSupported = await isMessagingSupported();
    } catch {
      messagingSupported = false;
    }
  }

  return {
    notificationSupported,
    serviceWorkerSupported,
    pushSupported,
    messagingSupported,
    vapidConfigured,
    permission: notificationSupported ? Notification.permission : 'unsupported',
    platform,
    deviceLabel,
    isStandalonePWA,
  };
}

async function getMessagingInstance(): Promise<Messaging | null> {
  if (!app || !isFirebaseConfigured) return null;
  if (cachedMessaging) return cachedMessaging;
  const supported = await isMessagingSupported().catch(() => false);
  if (!supported) return null;
  cachedMessaging = getMessaging(app);
  return cachedMessaging;
}

async function hashTokenToId(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const digest = await crypto.subtle.digest('SHA-256', data);
  const bytes = Array.from(new Uint8Array(digest));
  const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `fcm_${hex.slice(0, 48)}`;
}

function readLocalTokenRecord(): StoredLocalTokenRecord | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_TOKEN_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as StoredLocalTokenRecord;
  } catch {
    return null;
  }
}

function writeLocalTokenRecord(record: StoredLocalTokenRecord | null) {
  try {
    if (!record) {
      window.localStorage.removeItem(LOCAL_TOKEN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(LOCAL_TOKEN_STORAGE_KEY, JSON.stringify(record));
    }
  } catch {
    // Ignore storage restrictions
  }
}

async function resolveServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }

  try {
    const existing = await navigator.serviceWorker.getRegistration('/');
    if (existing) {
      return await navigator.serviceWorker.ready;
    }
  } catch {
    // Fall through to explicit registration
  }

  try {
    const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/firebase-cloud-messaging-push-scope',
    });
    return reg;
  } catch {
    return null;
  }
}

export async function registerAndSyncFcmToken(
  userId: string,
  timezone: string,
  requestPermissionIfDefault: boolean
): Promise<FcmSyncResult> {
  const capabilities = await getFcmCapabilities();

  if (!capabilities.notificationSupported || !capabilities.serviceWorkerSupported) {
    return {
      status: 'unsupported',
      message: 'Peramban tidak mendukung Notification atau Service Worker.',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: 'offline',
      message: 'Perangkat sedang offline. Sinkronisasi token FCM akan dilanjutkan saat online.',
    };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === 'default' && requestPermissionIfDefault) {
    permission = await Notification.requestPermission();
  }

  if (permission === 'denied') {
    return {
      status: 'permission_denied',
      message: 'Izin notifikasi diblokir. Aktifkan izin notifikasi di pengaturan situs Android/Chrome.',
    };
  }

  if (permission !== 'granted') {
    return {
      status: 'permission_default',
      message: 'Izin notifikasi belum diberikan.',
    };
  }

  if (!capabilities.vapidConfigured) {
    return {
      status: 'vapid_missing',
      message: 'VITE_FIREBASE_VAPID_KEY belum dikonfigurasi; mode pengingat lokal tetap aktif.',
    };
  }

  if (!capabilities.messagingSupported) {
    return {
      status: 'unsupported',
      message: 'Firebase Cloud Messaging tidak didukung di peramban ini; fallback lokal digunakan.',
    };
  }

  const messaging = await getMessagingInstance();
  if (!messaging) {
    return {
      status: 'unsupported',
      message: 'Messaging SDK tidak tersedia.',
    };
  }

  const swRegistration = await resolveServiceWorkerRegistration();
  if (!swRegistration) {
    return {
      status: 'error',
      message: 'Service Worker belum siap untuk menerima push notification.',
    };
  }

  try {
    const vapidKey = getVapidPublicKey();
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swRegistration,
    });

    if (!token) {
      return {
        status: 'error',
        message: 'Gagal memperoleh FCM registration token dari server.',
      };
    }

    const tokenId = await hashTokenToId(token);
    const firestore = requireDb();
    const tokenPath = `users/${userId}/fcm_tokens/${tokenId}`;

    // If token rotated on this device, deactivate old token record in Firestore
    const previousLocal = readLocalTokenRecord();
    if (previousLocal && previousLocal.uid === userId && previousLocal.tokenId !== tokenId) {
      try {
        await updateDoc(doc(firestore, 'users', userId, 'fcm_tokens', previousLocal.tokenId), {
          active: false,
          lastSeenAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if old doc was already removed
      }
    }

    const cleanTimezone = (timezone || 'Asia/Jakarta').trim().slice(0, 64);
    const userAgent = (typeof navigator !== 'undefined' ? navigator.userAgent : '').slice(0, 300);
    const tokenRef = doc(firestore, 'users', userId, 'fcm_tokens', tokenId);

    try {
      const existingSnap = await getDoc(tokenRef);

      if (existingSnap.exists()) {
        await updateDoc(tokenRef, {
          token,
          platform: capabilities.platform,
          deviceLabel: capabilities.deviceLabel.slice(0, 120),
          userAgent,
          timezone: cleanTimezone,
          permission: 'granted',
          active: true,
          lastSeenAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(tokenRef, {
          userId,
          token,
          platform: capabilities.platform,
          deviceLabel: capabilities.deviceLabel.slice(0, 120),
          userAgent,
          timezone: cleanTimezone,
          permission: 'granted',
          active: true,
          lastSeenAt: serverTimestamp(),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (firestoreErr) {
      if (isPermissionDeniedError(firestoreErr)) {
        return {
          status: 'rules_pending',
          message:
            'Aturan Firestore (firestore.rules) untuk fcm_tokens belum di-deploy ke project Firebase. Jalankan "npx firebase-tools deploy --only firestore" agar token perangkat dapat disimpan; pengingat lokal tetap aktif.',
        };
      }
      handleFirestoreError(firestoreErr, OperationType.WRITE, tokenPath);
    }

    writeLocalTokenRecord({ uid: userId, tokenId, token });
    return { status: 'synced', tokenId };
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      return {
        status: 'rules_pending',
        message:
          'Aturan Firestore (firestore.rules) belum di-deploy ke project Firebase; pengingat lokal tetap aktif.',
      };
    }
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Gagal mendaftarkan token FCM.',
    };
  }
}

export async function deactivateCurrentFcmToken(userId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  const record = readLocalTokenRecord();
  if (!record || record.uid !== userId) return;

  try {
    await updateDoc(doc(db, 'users', userId, 'fcm_tokens', record.tokenId), {
      active: false,
      lastSeenAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Do not block logout or toggle if offline/unverified
  } finally {
    writeLocalTokenRecord(null);
  }
}

export function subscribeUserFcmTokens(
  userId: string,
  onData: (tokens: FcmTokenDocument[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const path = `users/${userId}/fcm_tokens`;
  const q = query(
    collection(firestore, 'users', userId, 'fcm_tokens'),
    where('userId', '==', userId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<FcmTokenDocument, 'id'>) }))
        .filter((item) => item.active);
      onData(items);
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        onData([]);
        onError?.(new Error('RULES_NOT_DEPLOYED'));
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function subscribeForegroundMessages(
  onPayload: (payload: MessagePayload) => void
): Promise<() => void> {
  const messaging = await getMessagingInstance();
  if (!messaging) {
    return () => {};
  }
  return onMessage(messaging, onPayload);
}

export async function recordLocalFallbackDispatch(
  userId: string,
  candidate: ScheduledReminderCandidate
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return;

  try {
    const dispatchRef = doc(db, 'users', userId, 'notification_dispatches', candidate.dispatchId);
    const existing = await getDoc(dispatchRef);
    if (existing.exists()) return;

    await setDoc(dispatchRef, {
      userId,
      sourceType: candidate.sourceType,
      sourceId: candidate.sourceId.slice(0, 128),
      occurrenceKey: candidate.occurrenceKey.slice(0, 64),
      channel: 'local-fallback',
      title: candidate.title.slice(0, 200),
      body: candidate.body.slice(0, 500),
      targetUrl: candidate.targetUrl.slice(0, 200),
      status: 'sent',
      sentAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Fallback recording is best-effort and must never crash the scheduler
  }
}

export async function showSystemNotificationViaSW(params: {
  title: string;
  body: string;
  url: string;
  tag: string;
  timestamp?: number;
}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
    body: params.body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: params.tag,
    renotify: false,
    requireInteraction: false,
    vibrate: [120, 60, 120],
    data: {
      url: params.url,
      timestamp: params.timestamp ?? Date.now(),
    },
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration('/');
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(params.title, options);
        return true;
      }
    }
    new Notification(params.title, options);
    return true;
  } catch {
    return false;
  }
}

export async function sendTestPushNotification(): Promise<{
  mode: 'fcm' | 'local';
  sentCount: number;
}> {
  if (app && isFirebaseConfigured && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const functions = getFunctions(app, 'asia-southeast1');
      const callable = httpsCallable<
        Record<string, never>,
        { sentCount: number; failedCount: number }
      >(functions, 'sendTestNotification');
      const result = await callable({});
      if ((result.data?.sentCount ?? 0) > 0) {
        return { mode: 'fcm', sentCount: result.data.sentCount };
      }
    } catch {
      // Fallback gracefully to local SW notification if Cloud Function is not deployed yet
    }
  }

  const ok = await showSystemNotificationViaSW({
    title: 'Planify — Uji Notifikasi',
    body: 'Pengingat real-time Planify aktif dan siap tampil di perangkat Anda.',
    url: '/settings',
    tag: `planify-test-${Date.now()}`,
  });

  if (!ok) {
    throw new Error('Tidak dapat menampilkan notifikasi uji. Pastikan izin notifikasi diaktifkan.');
  }

  return { mode: 'local', sentCount: 1 };
}
