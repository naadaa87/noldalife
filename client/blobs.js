// 그림처럼 큰 데이터는 상태와 따로 아이디로 받아 온다(그림 릴레이). 한 번 받은 것은 이 화면에서 기억한다.
const cache = new Map();
const asked = new Map();
const subs = new Set();
let sender = null;

export const blobs = {
  setSender(fn) {
    sender = fn;
  },
  // 없으면 undefined, 서버에 없다고 하면 null
  get(id) {
    return cache.has(id) ? cache.get(id) : undefined;
  },
  need(ids) {
    if (!sender) return;
    const now = Date.now();
    const want = [...new Set(ids)].filter((id) => id && !cache.has(id) && !(asked.get(id) > now - 4000));
    for (let i = 0; i < want.length; i += 12) {
      const part = want.slice(i, i + 12);
      let ok = false;
      try {
        ok = sender({ t: 'blob', ids: part }) !== false;
      } catch {}
      if (ok) part.forEach((id) => asked.set(id, now));
    }
  },
  receive(m) {
    const d = (m && m.d) || {};
    for (const [id, v] of Object.entries(d)) {
      cache.set(id, v);
      asked.delete(id);
    }
    subs.forEach((f) => {
      try {
        f();
      } catch {}
    });
  },
  onChange(f) {
    subs.add(f);
  },
  // 카드 만들 때처럼 다 받아야 할 때: 받으면 true, 시간이 지나면 false
  ensure(ids, ms = 6000) {
    const list = ids.filter(Boolean);
    const has = () => list.every((id) => cache.has(id));
    if (has()) return Promise.resolve(true);
    this.need(list);
    return new Promise((res) => {
      const t0 = Date.now();
      const iv = setInterval(() => {
        if (has() || Date.now() - t0 > ms) {
          clearInterval(iv);
          res(has());
        } else this.need(list);
      }, 200);
    });
  },
};
