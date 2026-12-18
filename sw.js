// King of Libraries — service worker v5
// app opens instantly, books stay on the device after first read, works offline
const V = 'kol-v5';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './catalog.json', './covers.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !k.startsWith(V) && k !== 'kol-books').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const cacheFirst = async (req, name) => {
  const c = await caches.open(name);
  const hit = await c.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const r = await fetch(req);
  if (r.ok || r.type === 'opaque') c.put(req, r.clone());
  return r;
};
const networkFirst = async req => {
  const c = await caches.open(V);
  try { const r = await fetch(req, { cache: 'no-store' }); if (r.ok) c.put(req, r.clone()); return r; }
  catch (e) { return (await c.match(req, { ignoreSearch: true })) || (await c.match('./index.html')); }
};
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin === location.origin) {
    if (/\/books-\d+\.gz$/.test(u.pathname) || /\/ar\/\d+\.gz$/.test(u.pathname)) return e.respondWith(cacheFirst(req, 'kol-books'));   // book bundles never change
    return e.respondWith(networkFirst(req));                                                      // page, catalog: newest first
  }
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(cacheFirst(req, V + '-fonts'));
});
