// King of Libraries — service worker: installable app, fast repeat visits, offline reading
const V = 'kol-v3';
const SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => !k.startsWith(V)).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// cache first: fonts and book covers never change, so they load instantly and work offline
const cacheFirst = async (req, name) => {
  const c = await caches.open(name);
  const hit = await c.match(req);
  if (hit) return hit;
  try { const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }
  catch (e) { return hit || Response.error(); }
};
// stale-while-revalidate: show the saved app at once, update it in the background
const swr = async req => {
  const c = await caches.open(V);
  const hit = await c.match(req);
  const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
  return hit || (await net) || c.match('./index.html');
};

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url);
  // the page itself: always try the newest version first, saved copy only when offline
  if (u.origin === location.origin && (req.mode === 'navigate' || u.pathname.endsWith('.html') || u.pathname.endsWith('/') || u.pathname.endsWith('manifest.json')))
    return e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); return r; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  if (u.origin === location.origin) return e.respondWith(swr(req));
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) return e.respondWith(cacheFirst(req, V + '-fonts'));
  if (req.destination === 'image' || /\.cover\.(medium|small)\.jpg$/.test(u.pathname)) return e.respondWith(cacheFirst(req, V + '-covers'));
  // everything else (catalog, book text, counter, translation) goes to the network; the app keeps its own copies
});
