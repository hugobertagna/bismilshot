// Application web : le jeu s'installe et s'ouvre même sans réseau.
// Toujours la version en ligne d'abord, pour que deux amis jouent avec la même ; la copie gardée ne sert qu'en secours.
const GARDE = 'bismilshot';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range')) return;
  const cle = u.origin + u.pathname; e.respondWith((async () => {
    const c = await caches.open(GARDE);
    try {
      const n = await fetch(new Request(r, { cache: 'no-cache' }));
      if (n.ok && n.status === 200) { const a = await c.match(cle), m = x => x?.headers.get('etag') || x?.headers.get('last-modified'); if (!a || !m(n) || m(a) !== m(n)) { const k = n.clone(); e.waitUntil(c.put(cle, k).catch(() => {})); } }
      return n;
    } catch (x) { const a = await c.match(cle); if (a) return a; throw x; }
  })());
});
