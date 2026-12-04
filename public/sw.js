// 놀다 오프라인 지원 — 빌드 때 자동으로 만들어집니다.
const CACHE = 'nolda-mx8dzyy8';
const PRE = ["/","/tools","/penalty","/offline","/games","/tools/ladder","/tools/roulette","/tools/pick","/tools/finger","/tools/bottle","/tools/team","/tools/order","/tools/timer","/tools/score","/go/truth-or-mission","/go/balance","/go/never","/go/image","/go/br31","/go/369","/go/chosung","/go/gesture","/go/liar","/go/mafia","/solo","/solo/reaction","/solo/order25","/solo/memory","/solo/timing10","/tools/draw","/tools/yut","/go/ox-quiz","/go/bingo","/css/base.css?v=mx8dzyy8","/css/pan.css?v=mx8dzyy8","/css/pan2.css?v=mx8dzyy8","/js/site.js?v=mx8dzyy8","/favicon.svg"];
const SKIP = /^\/(api|ws|p|tv|admin|auth|make|star|sticker|s)(\/|$)/;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || SKIP.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put(url.pathname, copy));
          return res;
        })
        .catch(() => caches.match(url.pathname).then((r) => r || caches.match('/offline'))),
    );
    return;
  }
  if (/^\/(css|js|img)\//.test(url.pathname) || url.pathname === '/favicon.ico') {
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        }).catch(() => hit);
        return hit || net;
      }),
    );
  }
});
