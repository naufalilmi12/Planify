// Fallback Service Worker for Firebase Cloud Messaging push scope
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

function sanitizePath(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '/dashboard';
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/dashboard';
  return trimmed;
}

self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    return;
  }

  const data = payload.data || {};
  const notif = payload.notification || {};
  const title = data.title || notif.title || 'Pengingat Planify';
  const body = data.body || notif.body || 'Anda memiliki pengingat jadwal di Planify.';
  const targetUrl = sanitizePath(data.url);
  const parsedTs = Number(data.timestamp);
  const timestamp = Number.isFinite(parsedTs) && parsedTs > 0 ? parsedTs : Date.now();
  const tag = data.dispatchId || data.tag || 'planify-push';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: data.icon || '/pwa-192x192.png',
      badge: data.badge || '/pwa-192x192.png',
      tag,
      timestamp,
      vibrate: [150, 70, 150],
      data: { url: targetUrl, timestamp },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetPath = sanitizePath(data.url || (data.FCM_MSG && data.FCM_MSG.data && data.FCM_MSG.data.url));
  const fullUrl = new URL(targetPath, self.location.origin).toString();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.startsWith(self.location.origin)) {
          return client.focus().then(() => {
            client.postMessage({ type: 'PLANIFY_NAVIGATE', url: targetPath });
          });
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(fullUrl);
      }
      return undefined;
    })
  );
});
