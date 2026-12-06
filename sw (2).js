const CACHE_NAME = 'smart-physics-v5';
const CORE_ASSETS = [
  './',
  './index.html',
  './smartclass.css',
  './smartclass.js',
  './manifest.json',
  './attendance.html',
  './teacher-diary.html',
  './super-admin.html',
  './practical-shell.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(CORE_ASSETS.map(url => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Never cache Google Apps Script, external APIs, or cross-origin requests
  if (url.origin !== self.location.origin) return;

  // Network-First: online par hamesha latest GitHub Pages file milegi aur cache update hoga; offline par cached version chalega
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
