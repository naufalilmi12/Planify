import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/src/config/firebase';
import { useAuth } from '@/src/contexts/AuthContext';
import { useToast } from '@/src/contexts/ToastContext';
import { useWorkspaceData } from '@/src/contexts/WorkspaceDataContext';
import { useOnlineStatus } from '@/src/hooks/useOnlineStatus';
import {
  isPermissionDeniedError,
  readLocalNotificationSettingsFallback,
  recordLocalFallbackDispatch,
  registerAndSyncFcmToken,
  showSystemNotificationViaSW,
  subscribeForegroundMessages,
} from '@/src/services/fcmService';
import { collectDueNotificationCandidates } from '@/src/utils/notificationSchedule';
import { normalizeNotificationSettings } from '@/src/utils/validation';

const LOCAL_SENT_CACHE_PREFIX = 'planify_notif_sent_v1_';
const MAX_LOCAL_CACHE_ENTRIES = 250;

function readSentDispatchCache(uid: string): Map<string, number> {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_SENT_CACHE_PREFIX}${uid}`);
    if (!raw) return new Map();
    const parsed = JSON.parse(raw) as Record<string, number>;
    return new Map(Object.entries(parsed));
  } catch {
    return new Map();
  }
}

function writeSentDispatchCache(uid: string, map: Map<string, number>) {
  try {
    const entries = Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_LOCAL_CACHE_ENTRIES);
    window.localStorage.setItem(
      `${LOCAL_SENT_CACHE_PREFIX}${uid}`,
      JSON.stringify(Object.fromEntries(entries))
    );
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeRoute(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '/dashboard';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/dashboard';
  return trimmed;
}

export function NotificationOrchestrator() {
  const navigate = useNavigate();
  const isOnline = useOnlineStatus();
  const { user, userAccount, authReady } = useAuth();
  const { showToast } = useToast();
  const { tasks, habits, habitLogs, goals, milestones, workouts } = useWorkspaceData();

  const fcmSyncedRef = useRef(false);
  const rulesBlockedRef = useRef(false);
  const runningFallbackRef = useRef(false);

  const notificationSettings = normalizeNotificationSettings(
    userAccount?.preferences?.notificationSettings ??
      readLocalNotificationSettingsFallback(user?.uid),
    userAccount?.preferences?.browserNotifications
  );

  const isEligible = Boolean(
    authReady &&
      user &&
      user.emailVerified &&
      userAccount?.profile?.profileCompleted &&
      notificationSettings.enabled
  );

  // 1. Handle Service Worker click navigation messages
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const handleSwMessage = (event: MessageEvent) => {
      const payload = event.data as { type?: string; url?: string } | undefined;
      if (payload?.type === 'PLANIFY_NAVIGATE' && payload.url) {
        navigate(sanitizeRoute(payload.url));
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSwMessage);
    };
  }, [navigate]);

  // 2. Sync FCM token silently when eligible, permitted, and online
  useEffect(() => {
    if (!isEligible || !user || !userAccount) {
      fcmSyncedRef.current = false;
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      fcmSyncedRef.current = false;
      return;
    }

    if (Notification.permission !== 'granted' || !isOnline) {
      fcmSyncedRef.current = false;
      return;
    }

    let cancelled = false;
    registerAndSyncFcmToken(user.uid, userAccount.profile.timezone || 'Asia/Jakarta', false).then(
      (res) => {
        if (!cancelled) {
          fcmSyncedRef.current = res.status === 'synced';
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [
    isEligible,
    isOnline,
    user,
    userAccount?.profile?.timezone,
    notificationSettings.enabled,
  ]);

  // 3. Subscribe to foreground FCM messages
  useEffect(() => {
    if (!isEligible || !user) return;

    let active = true;
    let unsubscribe = () => {};

    subscribeForegroundMessages((payload) => {
      if (!active) return;
      const data = payload.data ?? {};
      const title = data.title || payload.notification?.title || 'Pengingat Planify';
      const body = data.body || payload.notification?.body || '';
      const dispatchId = data.dispatchId || data.tag || '';
      const targetUrl = sanitizeRoute(data.url);

      if (dispatchId) {
        const cache = readSentDispatchCache(user.uid);
        if (cache.has(dispatchId)) return;
        cache.set(dispatchId, Date.now());
        writeSentDispatchCache(user.uid, cache);
      }

      showToast({
        type: 'info',
        title,
        description: body,
      });

      if (document.visibilityState === 'hidden') {
        void showSystemNotificationViaSW({
          title,
          body,
          url: targetUrl,
          tag: dispatchId || `planify-fg-${Date.now()}`,
          timestamp: Number(data.timestamp) || Date.now(),
        });
      }
    }).then((unsub) => {
      if (!active) {
        unsub();
      } else {
        unsubscribe = unsub;
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [isEligible, user, showToast]);

  // 4. Local fallback reminder evaluator (works offline & when FCM/Cloud Functions unavailable)
  useEffect(() => {
    if (!isEligible || !user || !userAccount) return;

    const evaluateAndDispatchFallback = async () => {
      if (runningFallbackRef.current) return;
      runningFallbackRef.current = true;
      try {
        const useGraceWindow = isOnline && fcmSyncedRef.current;
        const candidates = collectDueNotificationCandidates({
          tasks,
          habits,
          habitLogs,
          goals,
          milestones,
          workouts,
          settings: notificationSettings,
          legacyBrowserNotifications: userAccount.preferences.browserNotifications,
          timeZone: userAccount.profile.timezone || 'Asia/Jakarta',
          windowMinutes: 15,
          minAgeSeconds: useGraceWindow ? 90 : 0,
        });

        if (candidates.length === 0) return;
        const sentCache = readSentDispatchCache(user.uid);
        let cacheDirty = false;

        for (const candidate of candidates) {
          if (sentCache.has(candidate.dispatchId)) continue;

          // If online, check if Cloud Functions already dispatched via FCM to prevent duplicates
          if (isOnline && isFirebaseConfigured && db && !rulesBlockedRef.current) {
            try {
              const existingDispatch = await getDoc(
                doc(db, 'users', user.uid, 'notification_dispatches', candidate.dispatchId)
              );
              if (existingDispatch.exists()) {
                sentCache.set(candidate.dispatchId, Date.now());
                cacheDirty = true;
                continue;
              }
            } catch (err) {
              if (isPermissionDeniedError(err)) {
                rulesBlockedRef.current = true;
              }
              // Proceed to local fallback if check fails
            }
          }

          sentCache.set(candidate.dispatchId, Date.now());
          cacheDirty = true;

          const bodyWithTime = `${candidate.body} (${candidate.eventLabelTime})`;
          showToast({
            type: 'info',
            title: candidate.title,
            description: bodyWithTime,
          });

          if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
            await showSystemNotificationViaSW({
              title: candidate.title,
              body: bodyWithTime,
              url: candidate.targetUrl,
              tag: candidate.dispatchId,
            });
          }

          if (!rulesBlockedRef.current) {
            await recordLocalFallbackDispatch(user.uid, candidate);
          }
        }

        if (cacheDirty) {
          writeSentDispatchCache(user.uid, sentCache);
        }
      } finally {
        runningFallbackRef.current = false;
      }
    };

    void evaluateAndDispatchFallback();
    const timer = window.setInterval(() => {
      void evaluateAndDispatchFallback();
    }, 30_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void evaluateAndDispatchFallback();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    isEligible,
    isOnline,
    user,
    userAccount,
    tasks,
    habits,
    habitLogs,
    goals,
    milestones,
    workouts,
    notificationSettings,
    showToast,
  ]);

  return null;
}
