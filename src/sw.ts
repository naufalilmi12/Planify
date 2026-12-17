/// <reference lib="webworker" />
import { initializeApp, getApps } from 'firebase/app';
import { getMessaging, onBackgroundMessage } from 'firebase/messaging/sw';
import { CacheableResponsePlugin } from 'workbox-cacheable-response';
import { cleanupOutdatedCaches, precacheAndRoute } from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { CacheFirst } from 'workbox-strategies';
import { ExpirationPlugin } from 'workbox-expiration';
import rawConfig from '../firebase-applet-config.json';

declare let self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
};

// Activate updated Service Worker immediately for reliable Android PWA push delivery
self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST || []);

// Runtime cache for Google Fonts (matches previous Workbox config)
registerRoute(
  /^https:\/\/fonts\.googleapis\.com\/.*/i,
  new CacheFirst({
    cacheName: 'google-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

registerRoute(
  /^https:\/\/fonts\.gstatic\.com\/.*/i,
  new CacheFirst({
    cacheName: 'gstatic-fonts-cache',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60 * 24 * 365,
      }),
      new CacheableResponsePlugin({
        statuses: [0, 200],
      }),
    ],
  })
);

// SPA navigation fallback
const navigationRoute = new NavigationRoute(
  async () => {
    const cached = await caches.match('/index.html');
    if (cached) return cached;
    return fetch('/index.html');
  },
  {
    denylist: [/^\/api\//, /^\/firebase-messaging-sw\.js$/],
  }
);
registerRoute(navigationRoute);

function sanitizeTargetUrl(rawUrl?: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '/dashboard';
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return '/dashboard';
  }
  return trimmed;
}

function formatTimeFromEpoch(ts: number): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

// Initialize Firebase Messaging inside Service Worker using public Web App config
const firebaseWebConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || rawConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || rawConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || rawConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || rawConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || rawConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || rawConfig.appId,
};

if (firebaseWebConfig.apiKey && firebaseWebConfig.projectId && firebaseWebConfig.appId) {
  const swApp = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseWebConfig);
  const swMessaging = getMessaging(swApp);

  onBackgroundMessage(swMessaging, (payload) => {
    const data = payload.data ?? {};
    const title = data.title || payload.notification?.title || 'Pengingat Planify';
    const rawBody = data.body || payload.notification?.body || 'Anda memiliki jadwal yang perlu diperhatikan.';
    const parsedTs = Number(data.timestamp);
    const timestamp = Number.isFinite(parsedTs) && parsedTs > 0 ? parsedTs : Date.now();
    const timeLabel = data.eventTime || formatTimeFromEpoch(timestamp);
    const body =
      timeLabel && !rawBody.includes(timeLabel)
        ? `${rawBody} (${timeLabel})`
        : rawBody;
    const targetUrl = sanitizeTargetUrl(data.url);
    const tag = data.dispatchId || data.tag || `planify-${Date.now()}`;

    const notifOptions: NotificationOptions & {
      renotify?: boolean;
      vibrate?: number[];
      timestamp?: number;
    } = {
      body,
      icon: data.icon || '/pwa-192x192.png',
      badge: data.badge || '/pwa-192x192.png',
      tag,
      renotify: false,
      requireInteraction: false,
      vibrate: [150, 70, 150],
      timestamp,
      data: {
        url: targetUrl,
        timestamp,
        sourceType: data.sourceType || '',
        sourceId: data.sourceId || '',
      },
    };

    return self.registration.showNotification(title, notifOptions);
  });
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const notifData = (event.notification.data ?? {}) as {
    url?: string;
    FCM_MSG?: { data?: { url?: string } };
  };
  const targetPath = sanitizeTargetUrl(notifData.url || notifData.FCM_MSG?.data?.url);
  const fullTargetUrl = new URL(targetPath, self.location.origin).toString();

  event.waitUntil(
    (async () => {
      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin)) {
          await client.focus();
          client.postMessage({
            type: 'PLANIFY_NAVIGATE',
            url: targetPath,
          });
          return;
        }
      }

      if (self.clients.openWindow) {
        await self.clients.openWindow(fullTargetUrl);
      }
    })()
  );
});
