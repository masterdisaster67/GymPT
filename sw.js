// GymPT Service Worker
// Strategie: NETZWERK ZUERST (mit 4-s-Zeitlimit und Umgehung des HTTP-Caches), bei Fehler/Offline Cache.
// Dadurch liefert die App nie dauerhaft eine alte Version aus, funktioniert aber trotzdem offline.
// Nur gültige Antworten (response.ok) werden gespeichert. Fehlerseiten landen nie im Cache.
const VERSION = '3.0.0';
const CACHE = `gympt-${VERSION}`;
const PRECACHE = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/id.js', './js/dates.js', './js/i18n.js', './js/data.js', './js/nutrition.js', './js/workout.js', './js/insights.js',
  './js/migrate.js', './js/storage.js', './js/charts.js',
  './js/ui/util.js', './js/ui/home.js', './js/ui/training.js', './js/ui/nutrition.js', './js/ui/recipes.js', './js/ui/progress.js', './js/ui/profile.js',
  './icons/gympt-192.png', './icons/gympt-512.png', './icons/gympt-maskable-512.png', './icons/apple-touch-icon-180.png',
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Einzeln laden: fehlt eine Datei, scheitert nicht die gesamte Installation.
    await Promise.all(PRECACHE.map(async url => {
      try { const r = await fetch(url, { cache: 'reload' }); if (r.ok) await cache.put(url, r); } catch { /* wird später nachgeladen */ }
    }));
  })());
});
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('gympt-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)); }
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await Promise.race([fetch(request, { cache: 'reload' }), timeout(4000)]);
    if (response.ok) cache.put(request, response.clone());
    else if (response.status === 404) { const old = await cache.match(request); if (old) return old; }
    return response;
  } catch {
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    if (request.mode === 'navigate') return (await cache.match('./index.html')) || (await cache.match('./'));
    return Response.error();
  }
}
self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(networkFirst(req));
});
