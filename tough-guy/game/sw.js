// Tough Guy offline cache: everything the game fetches is kept after the first load,
// so it starts fast and plays without a connection. Bump VERSION to drop old files.
const VERSION = 'tg-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // the page and the code: network first so updates arrive; everything else: cache first
  const fresh = req.mode === 'navigate' || /\.(js|html|json|webmanifest)$/.test(new URL(req.url).pathname);
  e.respondWith(caches.open(VERSION).then(async cache => {
    if (fresh) {
      try { const r = await fetch(req); if (r.ok) cache.put(req, r.clone()); return r; }
      catch (err) { return (await cache.match(req)) || Response.error(); }
    }
    const hit = await cache.match(req);
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok) cache.put(req, r.clone());
    return r;
  }));
});
