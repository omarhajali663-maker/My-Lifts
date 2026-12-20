/* سجل الحديد: the whole app is one page, a few fonts and icons. Keep all of it so it opens instantly, also with no signal.
   Bump V on every release; that is what makes phones notice the new version and offer the refresh button. */
const V = 'sijill-v5';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png',
  './fonts/kufi-arabic.woff2', './fonts/shoulders-latin.woff2',
  './fonts/tajawal-arabic-400.woff2', './fonts/tajawal-arabic-500.woff2', './fonts/tajawal-arabic-700.woff2', './fonts/tajawal-arabic-800.woff2',
  './fonts/tajawal-latin-400.woff2', './fonts/tajawal-latin-500.woff2', './fonts/tajawal-latin-700.woff2', './fonts/tajawal-latin-800.woff2'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V)
    .then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

/* an older version can still write into its own cache for a moment while it is being replaced, so the first request after an update sweeps the old caches again */
let swept = false;
function sweep() { if (swept) return; swept = true; caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).catch(() => {}); }

/* cached copy first, and quietly fetch a fresh one for next time. Other sites (the coach talks to Anthropic) are never touched.
   Only this version's cache is read, so a leftover cache of an older version can never serve an old page. */
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  sweep();
  e.respondWith(caches.open(V).then(c => c.match(req, { ignoreSearch: true })).then(hit => {
    const net = fetch(req).then(res => {
      if (res && res.ok && !url.search) { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }
    return net.then(r => r || (req.mode === 'navigate' ? caches.open(V).then(c => c.match('./index.html')) : Response.error()));
  }));
});
