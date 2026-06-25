// Pyramid — service worker (network-first for app shell, offline fallback)
const CACHE = 'pyramid-v4';
const ASSETS = ['./', './index.html', './app.webmanifest', './icon-192.png', './icon-512.png', './icon-512-maskable.png', './icon-180.png', './logo.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS).catch(() => {})));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const req = e.request;
  const isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');
  if (isHTML) {
    // Network-first: always serve the freshest app when online; cache is offline fallback only
    e.respondWith(
      fetch(req).then(resp => {
        try { const cp = resp.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } catch (_) {}
        return resp;
      }).catch(() => caches.match(req).then(c => c || caches.match('./index.html')))
    );
    return;
  }
  // Static assets: cache-first with background refresh
  e.respondWith(
    caches.match(req).then(cached => {
      const net = fetch(req).then(resp => {
        try { const cp = resp.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } catch (_) {}
        return resp;
      }).catch(() => cached);
      return cached || net;
    })
  );
});
