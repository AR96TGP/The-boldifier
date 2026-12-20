// Unmix service worker: works offline, and adds the cross-origin isolation headers that let the
// AI model use several CPU cores.
// App files: network first (updates arrive at once), cache as the offline fallback.
// The big runtime file: cache first. The model is cached and checked by the worker itself.
const SHELL_CACHE = 'unmix-shell'
const BIG_CACHE = 'unmix-big-ort-1.31.1' // renamed whenever the runtime version changes
const SHELL = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/app.js', 'js/decode.js', 'js/dsp.js', 'js/bandit.js', 'js/wav.js', 'js/zip.js', 'js/worker.js', 'vendor/ort.min.mjs', 'vendor/ort-wasm-simd-threaded.jsep.mjs', 'vendor/ort.wasm.min.mjs', 'vendor/ort-wasm-simd-threaded.mjs', 'vendor/mediabunny.min.mjs', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-32.png']
const BIG = ['vendor/ort-wasm-simd-threaded.jsep.wasm', 'vendor/ort-wasm-simd-threaded.wasm']

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL_CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('unmix-big-') && k !== BIG_CACHE || k.startsWith('unmix-v')).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})

function isolate(res) {
  if (!res || res.status === 0 || res.type === 'opaque') return res
  const h = new Headers(res.headers)
  h.set('Cross-Origin-Opener-Policy', 'same-origin')
  h.set('Cross-Origin-Embedder-Policy', 'require-corp')
  h.set('Cross-Origin-Resource-Policy', 'same-origin')
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h })
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url)
  if (e.request.method !== 'GET' || url.origin !== location.origin) return
  if (/\/models\/[^/]+\.onnx$/.test(url.pathname)) { e.respondWith(fetch(e.request).then(isolate)); return } // the worker caches and checks models
  const big = BIG.some(p => url.pathname.endsWith('/' + p))
  e.respondWith((async () => {
    if (big) {
      const cache = await caches.open(BIG_CACHE)
      const hit = await cache.match(e.request, { ignoreSearch: true })
      if (hit) return isolate(hit)
      const r = await fetch(e.request)
      if (r.ok) cache.put(e.request, r.clone()).catch(() => {})
      return isolate(r)
    }
    const cache = await caches.open(SHELL_CACHE)
    try {
      const r = await fetch(e.request, { cache: 'no-cache' })
      if (r.ok) cache.put(e.request, r.clone()).catch(() => {})
      return isolate(r)
    } catch {
      const hit = await cache.match(e.request, { ignoreSearch: true }) || (e.request.mode === 'navigate' && await cache.match('index.html'))
      if (hit) return isolate(hit)
      throw new Error('offline and not cached')
    }
  })())
})
