// King of Libraries — service worker v6 · Design Wail Elzain
// Opens instantly from the device; updates quietly in the background; each book is saved after its first opening.
const V='kol-v6', BOOKS='kol-books-v6';
const SHELL=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png','./covers.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!==BOOKS).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function cacheFirst(req){const c=await caches.open(BOOKS);const hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;const r=await fetch(req);if(r.ok)c.put(req,r.clone());return r}
async function swr(e,req){const c=await caches.open(V);const hit=await c.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await c.match('./index.html'):null);
 const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r}).catch(()=>hit);
 if(hit){e.waitUntil(net.catch(()=>{}));return hit}return net}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);if(u.origin!==location.origin)return;
 if(/\/(b|ar)\/\d+\.gz$/.test(u.pathname))return e.respondWith(cacheFirst(req));
 e.respondWith(swr(e,req))});
