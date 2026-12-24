// Offline support. The build fills in the list of files, so the first visit already keeps the whole game.
// The page is network-first (updates arrive), everything else cache-first.
const FILES = ["./", "apple-touch-icon.png", "assets/index-BN1-nMi0.css", "assets/index-FlxXRzpL.js", "fonts/LICENSE.txt", "fonts/book-400.woff2", "fonts/book-700.woff2", "fonts/label-400.woff2", "fonts/label-700.woff2", "icon-192.png", "icon-512.png", "manifest.webmanifest"];
const CACHE = 'hearthwood-7de2fe1e';
const missing = async () => {
  const cache = await caches.open(CACHE), out = [];
  for (const f of FILES) if (!(await cache.match(f))) out.push(f);
  return out;
};
const keep = async (files) => { if (files.length) await (await caches.open(CACHE)).addAll(files.map((f) => new Request(f, { cache: 'no-cache' }))); };
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(keep(FILES)); });
self.addEventListener('activate', (e) => {
  // only our own old copies: the other games on this address keep their files here too
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('hearthwood-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// the page asks for this at every start, in case something removed our files
self.addEventListener('message', (e) => { if (e.data === 'check') e.waitUntil(missing().then(keep).catch(() => {})); });
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin || req.url.includes('version.json')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === 'navigate') {
      try { const res = await fetch(req.url, { cache: 'no-cache' }); if (res.ok) cache.put('./', res.clone()); return res; }
      catch { return (await cache.match('./')) || Response.error(); }
    }
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  })());
});
