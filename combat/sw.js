// Offline cache for the home-screen app.
// Network first: when online, players always get the newest files (and the cache is refreshed).
// When offline, the last copy that was played is served from the cache.
// Bump VERSION when releasing to drop old caches.
const VERSION = 'nc-v10';
const CORE = ['./', './index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;
  e.respondWith(
    (same ? fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(req)).then(res => {   // HTTP 캐시(Pages 10분)를 건너뛰고 새 파일 확인
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req)
      .then(hit => hit || caches.match(req, { ignoreSearch: true }))
      .then(hit => hit || (req.mode === 'navigate' ? caches.match('./') : undefined))
      .then(hit => hit || Response.error()))
  );
});
