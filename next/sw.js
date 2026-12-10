// Lumenmarch offline cache.
// The game page: try the network first (3 second limit) so players get updates right away,
// and fall back to the saved copy when there is no signal. Icons etc: saved copy first.
const PREFIX = 'next-';
const CACHE = PREFIX + '93291c4ac04e';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k.startsWith(PREFIX)).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const isPage = e.request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('index.html');
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, isPage ? { cache: 'no-cache' } : {})
      .then(r => { if (r.ok) c.put(e.request, r.clone()); return r.ok ? r : null; }).catch(() => null);
    if (isPage) {
      const fresh = await Promise.race([net, new Promise(r => setTimeout(() => r(null), hit ? 3000 : 15000))]);
      return fresh || hit || (await c.match('index.html')) || (await net) || Response.error();
    }
    return hit || (await net) || Response.error();
  }));
});
