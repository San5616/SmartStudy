/**
 * Smart Physics Portal — Offline-First Service Worker (sw.js)
 * Mano Baijnath +2 High School, Kulharia
 *
 * IMPORTANT:
 * 1. Keep this file in the ROOT folder of your GitHub repo (next to index.html).
 * 2. Whenever you update HTML/CSS/JS files, bump CACHE_NAME (v1 -> v2 -> v3)
 *    so student phones and the classroom Smart TV automatically fetch fresh files.
 */

const CACHE_NAME = 'smart-physics-portal-v1';
const FONT_CACHE = 'smart-physics-fonts-v1';

// Core files to pre-cache on first visit (matches your existing index.html links)
const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './smartclass.css',
  './practical-shell.js',
  './attendance.html',
  // Class 9 live chapters
  './motion.html',
  './force.html',
  './gravitation.html',
  './work-power-energy.html',
  './sound.html',
  // Class 11 live chapters
  './c11-ch1-units.html',
  './c11-ch2-motion1d.html',
  './c11-ch3-motion2d.html',
  './c11-ch4-laws.html',
  './c11-ch5-wep.html',
  './c11-ch6-rotational.html',
  './c11-ch7-gravitation.html',
  './c11-ch8-solids.html',
  './c11-ch9-fluids.html',
  './c11-ch10-thermal.html',
  './c11-ch11-thermo.html',
  './c11-ch12-ktg.html',
  './c11-ch13-oscillations.html',
  './c11-ch14-waves.html'
  // Add Class 12 virtual practical files here as you build them:
  // './c12-prac1-ohms-law.html',
  // './c12-prac2-meter-bridge.html',
];

// 1. INSTALL: Pre-cache core assets safely (won't crash if one optional file is missing)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        CORE_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => {
            // Skip any file that hasn't been uploaded yet
          })
        )
      );
    })
  );
  self.skipWaiting();
});

// 2. ACTIVATE: Delete outdated caches when CACHE_NAME version changes
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME && key !== FONT_CACHE)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

// 3. FETCH: Serve from cache first so Airplane Mode / rural classrooms work smoothly
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Cache Google Fonts (Noto Sans Devanagari & Plus Jakarta Sans) for offline Hindi rendering
  if (
    url.origin === 'https://fonts.googleapis.com' ||
    url.origin === 'https://fonts.gstatic.com'
  ) {
    event.respondWith(
      caches.open(FONT_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const networkFetch = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
    return;
  }

  // Same-origin portal pages, CSS, JS, images: Cache-First with network fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        if (cached) return cached;
        try {
          const networkRes = await fetch(request);
          if (networkRes && networkRes.ok) {
            const cache = await caches.open(CACHE_NAME);
            cache.put(request, networkRes.clone());
          }
          return networkRes;
        } catch (err) {
          // If offline and navigating to an uncached page, fall back to index.html
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          throw err;
        }
      })
    );
  }
});