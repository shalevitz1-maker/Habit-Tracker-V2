// Minimal service worker for caching + push notifications
const CACHE_NAME = 'nail-tracker-cache-v1';
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/service-worker.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png'
  // add icons if you create them
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(FILES_TO_CACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (ev) => {
  // network-first for fresh data, fallback to cache
  if (ev.request.method !== 'GET') return;
  ev.respondWith(
    fetch(ev.request).catch(() => caches.match(ev.request))
  );
});

// handle push events (comes from server)
self.addEventListener('push', function(event) {
  let payload = {};
  try { payload = event.data.json(); } catch(e) { payload = {title: 'Reminder', body: event.data?.text() || 'Open the tracker.'}; }
  const title = payload.title || 'Habit Reminder';
  const options = {
    body: payload.body || 'Open the tracker to add today\\'s entry.',
    tag: payload.tag || 'nail-push',
    renotify: true,
    data: payload.data || { url: '/' },
    badge: '/icons/icon-192.png'
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || '/';
  event.waitUntil(
    self.clients.matchAll({type:'window', includeUncontrolled:true}).then(windowClients => {
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url === urlToOpen && 'focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(urlToOpen);
    })
  );
});
