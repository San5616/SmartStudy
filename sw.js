/**
 * Smart Physics Portal — Final Offline-First Service Worker (sw.js) — Version 4
 * Mano Baijnath +2 High School, Kulharia
 * Covers Class 9 (5), Class 10 (5), Class 11 (14 Theory + 17 Labs), Class 12 (14 Theory + 6 Labs)
 */

const CACHE_NAME = 'smart-physics-portal-v4';
const FONT_CACHE = 'smart-physics-fonts-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './smartclass.css',
  './smartclass.js',
  './practical-shell.js',
  './attendance.html',
  './teacher-diary.html',
  './super-admin.html',
  // Class 9 (5)
  './motion.html',
  './force.html',
  './gravitation.html',
  './work-power-energy.html',
  './sound.html',
  // Class 10 (5)
  './c10-ch1-light.html',
  './c10-ch2-eye.html',
  './c10-ch3-electricity.html',
  './c10-ch4-magnetic.html',
  './c10-ch5-energy.html',
  // Class 11 Theory (14)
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
  './c11-ch14-waves.html',
  // Class 11 Virtual Practicals (17)
  './c11-prac1-vernier.html',
  './c11-prac2-screw-gauge.html',
  './c11-prac3-spherometer.html',
  './c11-prac4-beam-balance.html',
  './c11-prac5-parallelogram-law.html',
  './c11-prac6-pendulum.html',
  './c11-prac7-friction.html',
  './c11-prac8-inclined-plane.html',
  './c11-prac9-youngs-modulus.html',
  './c11-prac10-spring-constant.html',
  './c11-prac11-boyles-law.html',
  './c11-prac12-surface-tension.html',
  './c11-prac13-viscosity.html',
  './c11-prac14-newtons-cooling.html',
  './c11-prac15-sonometer.html',
  './c11-prac16-resonance-tube.html',
  './c11-prac17-specific-heat.html',
  // Class 12 Theory (14)
  './c12-ch1-charges.html',
  './c12-ch2-potential.html',
  './c12-ch3-current.html',
  './c12-ch4-magnetism.html',
  './c12-ch5-matter.html',
  './c12-ch6-emi.html',
  './c12-ch7-ac.html',
  './c12-ch8-emwaves.html',
  './c12-ch9-rayoptics.html',
  './c12-ch10-waveoptics.html',
  './c12-ch11-dualnature.html',
  './c12-ch12-atoms.html',
  './c12-ch13-nuclei.html',
  './c12-ch14-semiconductors.html',
  // Class 12 Virtual Practicals (6)
  './c12-prac1-ohms-law.html',
  './c12-prac2-meter-bridge.html',
  './c12-prac3-potentiometer.html',
  './c12-prac4-convex-lens.html',
  './c12-prac5-prism.html',
  './c12-prac6-galvanometer.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        CORE_ASSETS.map((url) =>
          cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
        )
      );
    })
  );
  self.skipWaiting();
});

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

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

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
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          throw err;
        }
      })
    );
  }
});
