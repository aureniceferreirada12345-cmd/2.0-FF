/* Mine Fire · sw.js v2 */
const CACHE = 'minefire-rede-2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)));
  await self.clients.claim();
  const wins = await self.clients.matchAll({ type: 'window' });
  wins.forEach(c => { try { c.navigate(c.url); } catch (e) {} });
})()));

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;

  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const page = req.mode === 'navigate';
    const saved = async () =>
      (await cache.match(req, { ignoreSearch: true })) ||
      (page ? await cache.match('index.html') : undefined);
    try {
      const r = await fetch(req.url, { cache: 'reload', credentials: 'same-origin' });
      if (page && r.redirected) return Response.redirect(r.url);
      if (r.status === 200) {
        e.waitUntil(cache.put(req.url, r.clone()).catch(() => {}));
        return r;
      }
      return (await saved()) || r;
    } catch (err) {
      return (await saved()) || Response.error();
    }
  })());
});
