const VERSION = 'eighty-v10';
const SHELL = [
  '/',
  '/index.html',
  '/partner.html',
  '/manifest.webmanifest',
  '/styles/eighty.css',
  '/js/core.js',
  '/js/pixels.js',
  '/js/scenery.js',
  '/js/audio.js',
  '/js/pets.js',
  '/js/devices.js',
  '/js/qrcode.js',
  '/js/app.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range') || req.destination === 'video' || req.destination === 'audio') return;
  const url = new URL(req.url);
  const isSameOrigin = url.origin === self.location.origin;

  // Pages: network first, cached copy when offline.
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true }).then((m) => m || caches.match('/index.html'))),
    );
    return;
  }

  // Same-origin app code/styles/manifest: network first so HTML and JS never go out of sync!
  if (isSameOrigin && (url.pathname.startsWith('/js/') || url.pathname.startsWith('/styles/') || url.pathname.endsWith('.webmanifest'))) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true })),
    );
    return;
  }

  // Static images & external fonts/CDN: stale-while-revalidate.
  if (url.protocol.startsWith('http')) {
    e.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || net;
      }),
    );
  }
});

// Tapping a notification opens (or focuses) the app and jumps to the right place.
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const target = (e.notification.data && e.notification.data.url) || '/';
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ('focus' in client) {
          client.postMessage({ type: 'goto', url: target });
          return client.focus();
        }
      }
      return self.clients.openWindow(target);
    }),
  );
});
