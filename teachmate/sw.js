/* TeachMate service worker — app shell only.
   AI requests go to localhost:11434 or the cloud API and are never cached. */
const VERSION = 'teachmate-v30';
const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon.svg',
  'assets/styles.css',
  'assets/img/hero-classroom.svg',
  'assets/img/weekly-banner.svg',
  'assets/img/indicators-banner.svg',
  'assets/img/library-empty.svg',
  'assets/data.js',
  'assets/curriculum.js',
  'assets/indicators.js',
  'assets/core.js',
  'vendor/jspdf.umd.min.js',
  'vendor/jspdf.plugin.autotable.min.js',
  'assets/markdown.js',
  'assets/ai.js',
  'assets/app.js',
  'assets/weekly.js'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // Always revalidate with the server. Plain static servers (like Python's
    // http.server used by start.bat) send no Cache-Control, so the browser's
    // HTTP cache can otherwise hand back an old copy of a changed file.
    await Promise.all(ASSETS.map(async a => {
      const res = await fetch(new Request(a, { cache: 'no-cache' }));
      if (!res.ok) throw new Error('Precache failed: ' + a + ' (' + res.status + ')');
      await cache.put(a, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const stale = keys.filter(k => k !== VERSION);
    await Promise.all(stale.map(k => caches.delete(k)));
    await self.clients.claim();
    // Older TeachMate builds shipped a cache-first worker that keeps showing the
    // previous app shell even after this worker takes over. If a previous cache
    // existed we have just upgraded an installed copy, so refresh open windows
    // onto the new version right away instead of waiting for a manual reload.
    if (stale.length) {
      const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      // Fire the reloads without awaiting them: a navigation is handled by this
      // worker's fetch handler, which only runs after activation has finished.
      // Waiting for the navigation here would deadlock activation. The short
      // pause below keeps the worker alive until the navigation requests are out.
      for (const w of wins) {
        try { w.navigate(w.url).catch(() => {}); } catch (e) {}
      }
      await new Promise(resolve => setTimeout(resolve, 250));
    }
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  event.respondWith(
    // Network first, with revalidation so a static server's stale HTTP-cache
    // copy is never preferred over the file that is actually on disk.
    fetch(req, { cache: 'no-cache' }).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
