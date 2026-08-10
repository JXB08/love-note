self.addEventListener('install', event => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', event => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch (e) {
      payload = { title: '新纸条', body: event.data.text() };
    }
  }

  const title = payload.title || '你收到一张纸条';
  const options = {
    body: payload.body || '有人给你寄来了心里话。',
    icon: payload.icon || '/icons/envelope.svg',
    badge: payload.badge || '/icons/envelope.svg',
    tag: payload.data?.messageId || 'love-note',
    data: payload.data || {},
    requireInteraction: false,
    actions: payload.actions || []
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if (client.url === url && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(url);
      }
    })
  );
});
