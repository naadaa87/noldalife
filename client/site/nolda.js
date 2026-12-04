// 놀다 추가 기능(화면): 방문 기록, 찜, 검색, 행사 예약, 모임 플래너, 내 정보 추가 칸
import { $, $$, esc, toast } from './util.js';
import { api } from './api.js';

const ls = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-6);
const pageData = () => {
  try {
    return JSON.parse(($('#page-data') || {}).textContent || '{}');
  } catch {
    return {};
  }
};

// ───────── 방문 기록(KPI) — 이름·연락처 없이 무작위 번호만 ─────────
let VID = '';
let SID = '';
let NEWV = 0;
let SRC = { r: '', u: '' };
function ids() {
  if (VID) return;
  VID = ls.get('nolda.vid', '');
  if (!VID) {
    VID = rid();
    NEWV = 1;
    ls.set('nolda.vid', VID);
  }
  try {
    SID = sessionStorage.getItem('nolda.sid') || '';
    if (!SID) {
      SID = rid();
      sessionStorage.setItem('nolda.sid', SID);
      const q = new URLSearchParams(location.search);
      SRC = { r: document.referrer || '', u: q.get('utm_source') || q.get('src') || '' };
      sessionStorage.setItem('nolda.src', JSON.stringify(SRC));
    } else SRC = JSON.parse(sessionStorage.getItem('nolda.src') || '{}');
  } catch {
    SID = SID || rid();
  }
}
export function track(e = 'pv', k = '') {
  try {
    ids();
    const body = JSON.stringify({ e, k, p: location.pathname, v: VID, s: SID, n: e === 'pv' ? NEWV : 0, r: SRC.r, u: SRC.u });
    if (e === 'pv') NEWV = 0;
    if (navigator.sendBeacon) navigator.sendBeacon('/api/hit', new Blob([body], { type: 'application/json' }));
    else fetch('/api/hit', { method: 'POST', body, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => {});
  } catch {}
}
export function initTrack() {
  if (/^\/(admin)/.test(location.pathname)) return;
  track('pv');
  const m = location.pathname.match(/^\/(go|tools|solo)\/([\w-]+)/);
  if (m) track(m[1] === 'solo' ? 'solo' : 'play', m[2]);
  if (location.pathname === '/tv' || location.pathname === '/tv/') track('tv');
  document.addEventListener('click', (ev) => {
    const a = ev.target.closest && ev.target.closest('[data-share], [data-act="share"]');
    if (a) track('share', location.pathname.split('/').pop());
  });
}

// ───────── 찜 ─────────
export const favs = () => ls.get('nolda.fav', []);
function setFav(slug, on) {
  const list = favs().filter((s) => s !== slug);
  if (on) list.unshift(slug);
  ls.set('nolda.fav', list.slice(0, 60));
}
export function initFav() {
  $$('[data-fav]').forEach((b) => {
    const slug = b.dataset.fav;
    const paint = () => {
      const on = favs().includes(slug);
      b.setAttribute('aria-pressed', String(on));
      const t = b.querySelector('[data-fav-t]');
      if (t) t.textContent = on ? '찜했어요' : '찜하기';
    };
    paint();
    b.addEventListener('click', (e) => {
      e.preventDefault();
      const on = !favs().includes(slug);
      setFav(slug, on);
      paint();
      if (on) track('fav', slug);
      toast(on ? '찜한 게임에 담았어요. 내 정보와 모임 플래너에서 볼 수 있어요.' : '찜을 뺐어요.');
    });
  });
}

// ───────── 검색 ─────────
const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const choOf = (s) => Array.from(String(s || '')).map((c) => {
  const k = c.charCodeAt(0) - 0xac00;
  return k >= 0 && k < 11172 ? CHO[Math.floor(k / 588)] : c;
}).join('');
const isCho = (q) => /^[ㄱ-ㅎ]+$/.test(q);
export function initSearch() {
  const d = pageData();
  const items = d.items || [];
  const input = $('#sq');
  const out = $('#sres');
  const count = $('#scount');
  if (!input || !out) return;
  let logT = 0;
  let lastLogged = '';
  const hl = (t, q) => {
    if (!q || isCho(q)) return esc(t);
    const i = norm(t).indexOf(norm(q));
    if (i < 0) return esc(t);
    // 공백을 무시하고 찾았으니 원문 위치를 다시 맞춘다
    let n = 0;
    let s = -1;
    let e = -1;
    for (let j = 0; j < t.length; j++) {
      if (/\s/.test(t[j])) continue;
      if (n === i) s = j;
      if (n === i + norm(q).length - 1) {
        e = j + 1;
        break;
      }
      n++;
    }
    return s < 0 || e < 0 ? esc(t) : `${esc(t.slice(0, s))}<mark>${esc(t.slice(s, e))}</mark>${esc(t.slice(e))}`;
  };
  const run = (raw, log = true) => {
    const q = raw.trim();
    const nq = norm(q);
    if (!nq) {
      out.innerHTML = '';
      count.textContent = '';
      return;
    }
    const scored = items
      .map((it) => {
        const name = norm(it.t);
        const body = norm(`${it.a || ''} ${it.d || ''} ${it.k || ''}`);
        let sc = 0;
        if (isCho(q)) sc = choOf(it.t).replace(/\s/g, '').includes(nq) ? 5 : 0;
        else {
          if (name === nq) sc = 10;
          else if (name.startsWith(nq)) sc = 8;
          else if (name.includes(nq)) sc = 6;
          else if (body.includes(nq)) sc = 3;
          else {
            const words = q.split(/\s+/).filter(Boolean).map(norm);
            if (words.length > 1 && words.every((w) => (name + body).includes(w))) sc = 2;
          }
        }
        return [sc + (it.p || 0) / 1000, it];
      })
      .filter(([sc]) => sc >= 1)
      .sort((a, b) => b[0] - a[0])
      .slice(0, 40);
    count.textContent = scored.length ? `‘${q}’ 검색 결과 ${scored.length}개` : `‘${q}’에 맞는 결과가 없어요. 다른 말로 찾아보거나 아래 추천을 눌러 보세요.`;
    out.innerHTML = scored
      .map(([, it]) => `<a href="${it.h}">${it.i ? `<img src="${it.i}" alt="" width="52" height="52" loading="lazy">` : ''}<span><b>${hl(it.t, q)}</b><small>${esc(it.g)} · ${esc(it.d || '')}</small></span></a>`)
      .join('');
    clearTimeout(logT);
    if (log && q !== lastLogged)
      logT = setTimeout(() => {
        lastLogged = q;
        track(scored.length ? 'search' : 'search0', q);
      }, 1200);
  };
  const q0 = new URLSearchParams(location.search).get('q') || '';
  input.value = q0;
  run(q0, !!q0);
  input.addEventListener('input', () => run(input.value));
  $('#sform').addEventListener('submit', (e) => {
    e.preventDefault();
    history.replaceState(null, '', `/search?q=${encodeURIComponent(input.value.trim())}`);
    run(input.value);
  });
  $$('[data-sq]').forEach((b) => b.addEventListener('click', () => {
    input.value = b.dataset.sq;
    run(input.value);
  }));
  if (!q0) input.focus();
}

// ───────── 행사 예약 ─────────
export function initBook() {
  const f = $('#bookf');
  if (!f) return;
  track('book_open');
  const q = new URLSearchParams(location.search);
  if (q.get('type') && f.querySelector(`[name=type][value="${q.get('type')}"]`)) f.querySelector(`[name=type][value="${q.get('type')}"]`).checked = true;
  if (q.get('kind')) {
    const k = f.querySelector('[name=kind]');
    if ([...k.options].some((o) => o.value === q.get('kind'))) k.value = q.get('kind');
  }
  const min = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  f.querySelector('[name=date]').min = min;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(f);
    const b = Object.fromEntries(fd.entries());
    b.agree = !!fd.get('agree');
    try {
      b.src = (JSON.parse(sessionStorage.getItem('nolda.src') || '{}').u || '').slice(0, 30);
    } catch {}
    const btn = f.querySelector('[type=submit]');
    btn.disabled = true;
    const r = await api('/api/book', { method: 'POST', body: b });
    btn.disabled = false;
    if (r.error) return toast(r.error);
    track('book_done');
    $('#book-done').hidden = false;
    $('#book-code').textContent = r.code;
    f.hidden = true;
    $('#book-done').scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  const c = $('#bookc');
  if (c)
    c.addEventListener('submit', async (e) => {
      e.preventDefault();
      const out = $('#bookc-out');
      const r = await api(`/api/book/check?code=${encodeURIComponent(c.code.value.trim())}&tail=${encodeURIComponent(c.tail.value.trim())}`);
      out.hidden = false;
      out.innerHTML = r.error ? `<p>${esc(r.error)}</p>` : `<p><b>${esc(r.row.code)}</b> · ${esc(r.row.type)} · ${esc(r.row.kind || '')}<br>지금 상태: <b class="kr">${esc(r.row.statusLabel)}</b>${r.row.date ? ` · 행사일 ${esc(r.row.date)}` : ''}</p>`;
    });
}

// ───────── 모임 플래너 ─────────
const OCC = {
  mt: { label: 'MT·수련회', rel: 'mt', phases: [['팀 나누기', ['team']], ['말문 열기', ['T']], ['팀 대결', ['P', 'Q', 'D']], ['밤 추리 게임', ['S']], ['벌칙·마무리', ['penalty']]] },
  work: { label: '워크숍·회식', rel: 'work', phases: [['말문 열기', ['T']], ['다 같이 참여', ['Q']], ['팀 대결', ['P', 'D']], ['시상·마무리', ['H', 'R']]] },
  first: { label: '처음 만난 자리', rel: 'first', phases: [['자기소개 대신', ['T']], ['가벼운 대결', ['P', 'Q']], ['서로 맞히기', ['S', 'T']], ['마무리', ['R']]] },
  friend: { label: '친구 모임·술자리', rel: 'friend', phases: [['몸풀기', ['P']], ['수다 게임', ['T']], ['한판 승부', ['S', 'Q']], ['벌칙 정하기', ['penalty']]] },
  birthday: { label: '생일 파티', rel: 'friend', phases: [['주인공 띄우기', ['H']], ['다 같이', ['P', 'Q']], ['이야기 게임', ['T']], ['선물·당번 정하기', ['R']]] },
  family: { label: '가족·명절', rel: 'family', phases: [['다 같이 몸풀기', ['Q', 'P']], ['가족 이야기', ['T']], ['한판 승부', ['R', 'D']], ['마무리', ['R']]] },
  couple: { label: '둘이서', rel: 'couple', phases: [['몸풀기', ['T']], ['서로 맞히기', ['T', 'Q']], ['승부', ['P', 'R']]] },
  big: { label: '50명 넘는 행사', rel: 'work', phases: [['오프닝', ['R']], ['전원 참여 퀴즈', ['Q']], ['팀 대결', ['P']], ['경품·시상', ['R', 'H']]] },
};
const TALK = { T: '“이번엔 서로 조금 알아 가는 시간이에요. 정답은 없어요.”', P: '“이제 몸 좀 풀어 볼까요? 틀리면 바로 벌칙 후보!”', Q: '“다 같이 맞혀 봐요. 점수는 화면이 세요.”', S: '“이번 판은 머리싸움이에요. 표정 관리 잘하세요.”', D: '“말 대신 그림과 몸으로만 설명해요.”', H: '“오늘의 주인공을 위한 시간이에요.”', R: '“고민될 땐 운에 맡겨요. 결과에 군말 없기!”', penalty: '“벌칙은 술 없이도 충분히 재밌어요. 패스권은 한 사람당 두 장.”' };
export function initPlanner() {
  const d = pageData();
  const G = d.games || [];
  const by = Object.fromEntries(G.map((g) => [g.s, g]));
  const f = $('#planf');
  const out = $('#plan-out');
  if (!f || !out) return;
  let plan = null;
  const fits = (g, n) => n >= g.min && n <= g.max;
  function build(occ, n, mins, drink) {
    const o = OCC[occ] || OCC.friend;
    const used = new Set();
    const per = Math.max(8, Math.round(mins / o.phases.length));
    const fav = favs();
    return o.phases.map(([title, cats]) => {
      if (cats[0] === 'team') return { title, s: 'team', m: 5 };
      if (cats[0] === 'penalty') return { title, s: 'penalty', m: 10 };
      const pool = G.filter((g) => cats.includes(g.c) && g.c !== 'M' && fits(g, n) && !used.has(g.s) && (drink || !g.d || g.c === 'T'))
        .map((g) => [g, (g.rel.includes(o.rel) ? 30 : 0) + (fav.includes(g.s) ? 25 : 0) + g.p / 10 + Math.random() * 12])
        .sort((a, b) => b[1] - a[1]);
      const pick = pool.length ? pool[0][0] : G.find((g) => g.c === 'R' && fits(g, n) && !used.has(g.s));
      if (!pick) return { title, s: 'roulette', m: 5 };
      used.add(pick.s);
      return { title, s: pick.s, m: Math.min(per, Math.max(5, pick.m || 10)) };
    });
  }
  const nameOf = (s) => (s === 'penalty' ? '벌칙 룰렛' : by[s] ? by[s].n : s);
  const hrefOf = (s) => (s === 'penalty' ? '/penalty' : `/games/${s}`);
  const catOf = (s) => (s === 'penalty' ? 'penalty' : by[s] ? by[s].c : 'R');
  function paint() {
    const o = OCC[plan.occ] || OCC.friend;
    let t = 0;
    const rows = plan.items
      .map((it, i) => {
        const start = t;
        t += it.m;
        return `<div class="plan-row"><span class="tm">${start}~${t}분</span><img src="/img/nolda/g/${it.s === 'penalty' ? 'penalty' : it.s}.webp" alt="" width="56" height="56" loading="lazy"><span><small>${esc(it.title)}</small><b><a href="${hrefOf(it.s)}">${esc(nameOf(it.s))}</a></b><small>${esc(TALK[catOf(it.s)] || '')}</small></span><span class="acts no-print"><button type="button" data-up="${i}" aria-label="위로">↑</button><button type="button" data-swap="${i}" aria-label="다른 게임으로">↻</button><button type="button" data-del="${i}" aria-label="빼기">×</button></span></div>`;
      })
      .join('');
    out.innerHTML = `<div class="plan-sheet"><h2>${esc(o.label)} · ${plan.n}명 · ${t}분 진행표</h2><p class="muted" style="margin:6px 0 10px">순서대로 누르면 게임 규칙과 진행 화면이 열려요. ↻를 누르면 같은 단계의 다른 게임으로 바꿔요.</p>${rows}</div>
<div class="btn-row no-print" style="margin-top:14px"><button type="button" class="btn coral" data-plan-share>${'링크로 공유하기'}</button><button type="button" class="btn" data-plan-print>인쇄하기</button><button type="button" class="btn" data-plan-again>다시 짜기</button><a class="btn" href="/book?type=event">이 구성으로 행사 상담받기</a></div>`;
    out.hidden = false;
  }
  const encode = () => `${plan.occ}.${plan.n}.${plan.items.map((it) => `${it.s}~${it.m}`).join('-')}`;
  function decode(p) {
    const [occ, n, list] = String(p).split('.');
    if (!OCC[occ] || !list) return null;
    const items = list.split('-').map((x, i) => {
      const [s, m] = x.split('~');
      return { title: (OCC[occ].phases[i] || ['추가 게임'])[0], s, m: Math.max(3, Math.min(90, +m || 10)) };
    }).filter((it) => it.s === 'penalty' || by[it.s]);
    return items.length ? { occ, n: Math.max(2, Math.min(300, +n || 6)), items } : null;
  }
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const occ = f.occ.value;
    const n = Math.max(2, Math.min(300, +f.n.value || 6));
    const mins = +f.mins.value || 60;
    plan = { occ, n, items: build(occ, n, mins, f.drink.checked) };
    paint();
    track('plan', occ);
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  out.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || !plan) return;
    if (b.dataset.up) {
      const i = +b.dataset.up;
      if (i > 0) [plan.items[i - 1], plan.items[i]] = [plan.items[i], plan.items[i - 1]];
      paint();
    } else if (b.dataset.del) {
      plan.items.splice(+b.dataset.del, 1);
      if (!plan.items.length) out.hidden = true;
      else paint();
    } else if (b.dataset.swap) {
      const i = +b.dataset.swap;
      const cur = plan.items[i];
      const c = catOf(cur.s);
      const taken = new Set(plan.items.map((x) => x.s));
      const pool = G.filter((g) => g.c === c && g.c !== 'M' && plan.n >= g.min && plan.n <= g.max && !taken.has(g.s));
      if (!pool.length) return toast('같은 단계에서 바꿀 게임이 더 없어요.');
      const g = pool[Math.floor(Math.random() * pool.length)];
      plan.items[i] = { ...cur, s: g.s };
      paint();
    } else if (b.hasAttribute('data-plan-print')) window.print();
    else if (b.hasAttribute('data-plan-again')) f.requestSubmit();
    else if (b.hasAttribute('data-plan-share')) {
      const link = `${location.origin}/planner?p=${encodeURIComponent(encode())}`;
      history.replaceState(null, '', `/planner?p=${encodeURIComponent(encode())}`);
      track('share', 'planner');
      if (navigator.share) navigator.share({ title: '놀다 모임 진행표', url: link }).catch(() => {});
      else {
        await navigator.clipboard.writeText(link).catch(() => {});
        toast('진행표 링크를 복사했어요.');
      }
    }
  });
  const p = new URLSearchParams(location.search).get('p');
  if (p) {
    plan = decode(p);
    if (plan) paint();
  }
}

// ───────── 내 정보: 찜한 게임·내 예약 ─────────
export async function initMeExtra() {
  const box = document.createElement('section');
  box.className = 'me-extra';
  const d = pageData();
  const names = Object.fromEntries((d.games || []).map((g) => [g.s, g.n]));
  const fl = favs().filter((s) => names[s]);
  const r = await api('/api/book/mine');
  box.innerHTML = `<div class="panel"><div class="panel-h"><h2>찜한 게임</h2><a class="muted" href="/planner">모임 플래너 ›</a></div>${fl.length ? `<div class="stags">${fl.map((s) => `<a class="chip" href="/games/${s}">${esc(names[s])}</a>`).join('')}</div>` : '<p class="muted">게임 소개 화면에서 ♡를 누르면 여기에 모여요.</p>'}</div>
<div class="panel"><div class="panel-h"><h2>내 행사 예약</h2><a class="muted" href="/book">새로 신청 ›</a></div>${(r.rows || []).length ? `<ul class="rec-list">${r.rows.map((x) => `<li><a href="/book?code=${esc(x.code)}"><span>${esc(x.code)} · ${esc(x.type)}${x.date ? ` · ${esc(x.date)}` : ''}</span><b>${esc(x.statusLabel)}</b></a></li>`).join('')}</ul>` : '<p class="muted">로그인한 채로 신청한 행사 예약이 여기에 보여요.</p>'}</div>`;
  const slot = $('#me-extra');
  if (slot) slot.appendChild(box);
}

// ───────── 외국어 페이지에서 한국어 게임 화면으로 왔을 때 안내 ─────────
const LNOTE = {
  en: ['This screen is in Korean. Tap the big button to start — the rest works the same in any language.', 'Back to the rules'],
  zh: ['这个画面是韩语。点大按钮就能开始，其他操作不分语言都一样。', '返回规则'],
  ja: ['この画面は韓国語です。大きなボタンを押せば始まります。ほかの操作は言語に関係なく同じです。', 'ルールに戻る'],
};
export function initLangNote() {
  const l = new URLSearchParams(location.search).get('lang');
  if (!LNOTE[l] || document.body.classList.contains('i18n')) return;
  const slug = location.pathname.split('/').filter(Boolean).pop();
  const back = /\/(en|zh|ja)\//.test(document.referrer) ? document.referrer : `/${l}/games/${slug}`;
  const bar = document.createElement('div');
  bar.className = 'lang-bar';
  bar.lang = l;
  bar.innerHTML = `<span>${esc(LNOTE[l][0])}</span><a href="${esc(back)}">${esc(LNOTE[l][1])}</a><button type="button" aria-label="close">×</button>`;
  bar.querySelector('button').onclick = () => bar.remove();
  document.body.appendChild(bar);
}
