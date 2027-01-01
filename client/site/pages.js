// 홈(3초 추천), 게임 찾기 필터, 방 게임 안내, 게임 상세, 파트너 신청
import { $, $$, esc, store, pageData, rand, log, toast, seg } from './util.js';
import { getMode } from './mode.js';

const REL_LABEL = { friend: '친구', first: '처음 만난 사이', work: '회사', mt: '동아리·MT', couple: '커플', family: '가족' };

// ───────── 홈: 3초 추천 ─────────
export function initHome() {
  const form = $('#rec');
  if (!form) return;
  const { games = [] } = pageData();
  const q = new URLSearchParams(location.search);
  const saved = store.get('pan.rec', {}) || {};
  const st = {
    n: Math.min(300, Math.max(1, Number(q.get('n')) || saved.n || 6)),
    rel: q.get('rel') || saved.rel || 'friend',
    mood: saved.mood || 'hype',
    drink: saved.drink != null ? saved.drink : '0',
    time: saved.time || '30',
    tv: !!saved.tv,
  };
  const nOut = $('#rec-n');
  const paintN = () => (nOut.innerHTML = st.n === 1 ? '혼자' : `${st.n}<small>명</small>`);
  paintN();
  $$('[data-step]', form).forEach((b) =>
    b.addEventListener('click', () => {
      const d = Number(b.dataset.step) * (st.n >= 100 ? 50 : st.n >= 30 ? 10 : 1);
      st.n = Math.min(300, Math.max(1, st.n + d));
      paintN();
    }),
  );
  const setPressed = (wrap, v) => $$('[data-v]', wrap).forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === String(v))));
  const relWrap = $('[data-pick="rel"]', form);
  setPressed(relWrap, st.rel);
  relWrap.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    st.rel = b.dataset.v;
    setPressed(relWrap, st.rel);
    if (st.rel === 'couple' && st.n > 4) {
      st.n = 2;
      paintN();
    }
  });
  ['mood', 'drink', 'time'].forEach((k) => {
    const w = $(`[data-pick="${k}"]`, form);
    setPressed(w, st[k]);
    seg(w, (v) => (st[k] = v));
  });
  const tv = $('#rec-tv');
  tv.checked = st.tv;
  tv.addEventListener('change', () => (st.tv = tv.checked));

  const out = $('#rec-out');
  let shown = [];
  function score(g, seed) {
    if (st.n === 1) return g.c === 'M' ? g.p + (shown.includes(g.s) ? -4 : 0) + rand(300) / 100 : -Infinity;
    if (g.c === 'R' && !(st.n >= 30 && (g.s === 'rps-king' || g.s === 'lucky-draw'))) return -Infinity;
    if (st.n < g.min || st.n > g.max) return -Infinity;
    if (!g.rel.includes(st.rel)) return -Infinity;
    const mode = getMode();
    if ((mode === 'work' || mode === 'family') && g.s === 'truth-or-mission') return -Infinity;
    let s = g.p;
    s += g.mood === st.mood ? 3 : g.mood === 'both' ? 2 : -3;
    if (st.drink === '1' && g.d) s += 2;
    const t = Number(st.time);
    if (g.m > t) s -= 5;
    if (t >= 90 && g.m >= 15) s += 1;
    if (st.tv && g.r) s += 3;
    if (!st.tv && g.k === 'room') s -= 3;
    if (st.n >= 8 && (g.c === 'P' || g.c === 'Q')) s += 1;
    if (st.n >= 12 && g.a && g.a.includes('big')) s += 3;
    if (st.n <= 3 && g.a && g.a.includes('duo')) s += 2;
    if (st.n >= 12 && g.k === 'rules') s -= 2;
    if (st.rel === 'couple' && g.s === 'couple') s += 4;
    if (st.rel === 'first' && (g.s === 'first-meet' || g.s === 'telepathy')) s += 2;
    if (st.rel === 'work' && (g.s === 'awards' || g.s === 'quiz-show')) s += 2;
    if (shown.includes(g.s)) s -= 4;
    return s + (seed ? rand(300) / 100 : 0);
  }
  function why(g) {
    const r = [];
    if (st.n === 1) return '혼자서 기록에 도전해요 · 랭킹 있음';
    r.push(`${st.n}명이 하기 좋아요`);
    if (g.mood === st.mood) r.push(st.mood === 'hype' ? '분위기를 확 올려요' : '차분하게 이야기하기 좋아요');
    if (st.tv && g.r) r.push('TV에 띄우면 더 재밌어요');
    else if (st.drink === '0') r.push('술 없이도 충분해요');
    else if (g.d) r.push('술자리 단골 게임');
    return r.slice(0, 2).join(' · ');
  }
  function recommend(seed) {
    const ranked = games.map((g) => ({ g, s: score(g, seed) })).filter((x) => x.s > -Infinity).sort((a, b) => b.s - a.s);
    const pickd = [];
    const cats = new Set();
    for (const { g } of ranked) {
      if (pickd.length >= 3) break;
      if (cats.has(g.c) && ranked.length > 6) continue;
      pickd.push(g);
      cats.add(g.c);
    }
    for (const { g } of ranked) if (pickd.length < 3 && !pickd.includes(g)) pickd.push(g);
    return pickd;
  }
  function render(seed) {
    const list = recommend(seed);
    out.hidden = false;
    if (!list.length) {
      out.innerHTML = `<p class="muted">이 조건에 딱 맞는 게임을 못 찾았어요. 인원이나 사이를 바꿔 보세요.</p>`;
      return;
    }
    shown = list.map((g) => g.s);
    out.innerHTML =
      list
        .map((g, i) => {
          const roomHref = st.tv && g.r ? (g.k === 'room' ? g.h : `/room?game=${g.r}`) : g.h;
          const label = st.tv && g.r && g.k !== 'room' ? 'TV로 하기' : g.pl;
          return `<div class="rec-card"><span class="n">${i + 1}</span><b>${esc(g.n)}</b><p>${esc(why(g))} · ${esc(g.t)}</p>
          <div class="acts"><a class="btn coral" href="${roomHref}" data-log="rec:${g.s}">${esc(label)}</a><a class="btn" href="/games/${g.s}">규칙 보기</a></div></div>`;
        })
        .join('') + `<div class="rec-more"><span>${st.n === 1 ? '혼자 할 때' : `${esc(REL_LABEL[st.rel])} ${st.n}명`} 기준</span><button type="button" id="rec-again">다른 게임 추천 ↻</button></div>`;
    $('#rec-again').onclick = () => render(true);
  }
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    store.set('pan.rec', st);
    shown = [];
    render(false);
    log('rec:show');
    if (window.innerWidth < 980) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  if (q.get('rec') === '1') form.requestSubmit ? form.requestSubmit() : render(false);
}

// ───────── 게임 찾기 필터 ─────────
export function initGames() {
  const cards = $$('.gcard[data-slug]');
  const f = { n: 0, kind: new Set(), rel: new Set(), mood: new Set(), cat: new Set(), quiet: new Set(), aud: new Set(), fresh: new Set() };
  const q = new URLSearchParams(location.search);
  if (q.get('cat')) f.cat.add(q.get('cat'));
  if (q.get('rel')) f.rel.add(q.get('rel'));
  if (q.get('aud')) f.aud.add(q.get('aud'));
  if (q.get('new')) f.fresh.add('1');
  const nOut = $('#f-n');
  $$('[data-f]').forEach((b) => {
    if (f[b.dataset.f] && f[b.dataset.f].has && f[b.dataset.f].has(b.dataset.v)) b.setAttribute('aria-pressed', 'true');
    b.addEventListener('click', () => {
      const set = f[b.dataset.f];
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      if (on) set.add(b.dataset.v);
      else set.delete(b.dataset.v);
      apply();
    });
  });
  $$('[data-n]').forEach((b) =>
    b.addEventListener('click', () => {
      const d = Number(b.dataset.n);
      f.n = f.n === 0 ? (d > 0 ? 1 : 0) : Math.max(0, Math.min(100, f.n + (f.n >= 20 ? d * 10 : d)));
      nOut.textContent = f.n ? `${f.n}명` : '전체';
      apply();
    }),
  );
  function ok(c) {
    const d = c.dataset;
    if (f.n && (f.n < +d.min || f.n > +d.max)) return false;
    if (f.cat.size && !f.cat.has(d.cat)) return false;
    if (f.aud.size && ![...f.aud].some((a) => (d.aud || '').split(' ').includes(a))) return false;
    if (f.rel.size && ![...f.rel].some((r) => d.rel.split(' ').includes(r))) return false;
    if (f.mood.size && !(f.mood.has(d.mood) || d.mood === 'both')) return false;
    if (f.quiet.size && d.quiet !== '1') return false;
    if (f.fresh.size && d.fresh !== '1') return false;
    if (f.kind.size) {
      const one = ['tool', 'cards', 'helper', 'rules', 'solo'].includes(d.kind);
      const room = d.room === '1' || d.kind === 'room';
      if (!((f.kind.has('one') && one) || (f.kind.has('room') && room))) return false;
    }
    return true;
  }
  function apply() {
    let n = 0;
    cards.forEach((c) => {
      const v = ok(c);
      c.hidden = !v;
      if (v) n++;
    });
    $$('[data-catsec]').forEach((s) => (s.hidden = !$$('.gcard:not([hidden])', s).length));
    $('#f-count').textContent = `게임 ${n}가지`;
    $('#f-empty').hidden = n > 0;
  }
  apply();
}

// ───────── 방 게임 안내 ─────────
const ROOM_HINT = {
  quiz: ['놀다 퀴즈쇼', '큰 화면을 열고 다 같이 들어온 뒤, 방장이 폰에서 ‘놀다 퀴즈쇼’를 고르세요.'],
  who: ['우리 중에 누가?', '방장이 폰에서 ‘우리 중에 누가?’를 고르고 질문 투표로 시작하세요.'],
  awards: ['연말 시상식', '방장이 폰에서 ‘우리 중에 누가?’를 고른 뒤 ‘연말 시상식’ 모드를 선택하세요.'],
  balance: ['밸런스 게임', '방장이 폰에서 ‘밸런스 게임’을 고르세요. 각자 폰으로 투표하고 큰 화면에 결과가 나와요.'],
  star: ['주인공 퀴즈', '방장이 ‘주인공 퀴즈’를 고르고 오늘의 주인공을 정하세요. 미리 준비한 코드가 있으면 넣어 주세요.'],
  liar: ['라이어 게임', '방장이 폰에서 ‘라이어 게임’을 고르세요. 제시어는 각자 폰에만 보여요.'],
  relay: ['그림 릴레이', '방장이 폰에서 ‘그림 릴레이’를 고르세요. 그림은 각자 폰에서 그려요.'],
  chosung: ['초성 퀴즈', '방장이 폰에서 ‘초성 퀴즈’를 고르고, 폰 대결이나 TV 팀전을 선택하세요.'],
  gesture: ['몸으로 말해요', '방장이 폰에서 ‘몸으로 말해요’를 고르세요. 팀은 자동으로 나뉘어요.'],
};
export function initRoom() {
  const q = new URLSearchParams(location.search);
  const spot = q.get('spot') || '';
  if (q.get('notv') === '1') {
    const box = $('#notv');
    if (box) box.hidden = false;
  }
  if (spot) {
    const tvHref = `/tv?spot=${encodeURIComponent(spot)}`;
    $$('#notv-tv, #open-tv').forEach((a) => (a.href = tvHref));
  }
  const g = q.get('game');
  if (g && ROOM_HINT[g]) {
    const [name, hint] = ROOM_HINT[g];
    $('#focus-game').innerHTML = `<div class="focus-game"><b>${esc(name)} 하는 법</b><p class="ink-2" style="margin-top:4px">${esc(hint)}</p></div>`;
  }
  const form = $('#join-form');
  const input = $('#code');
  const err = $('#join-err');
  if (q.get('code')) input.value = q.get('code').replace(/\D/g, '').slice(0, 4);
  input.addEventListener('input', () => {
    input.value = input.value.replace(/\D/g, '').slice(0, 4);
    err.textContent = '';
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = input.value.trim();
    if (!/^[1-9]\d{3}$/.test(code)) {
      err.textContent = '큰 화면에 보이는 방 번호 4자리를 넣어 주세요.';
      input.focus();
      return;
    }
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
      const res = await fetch(`/api/rooms/${code}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        location.href = `/p/${code}`;
        return;
      }
      err.textContent = '그 번호의 방을 찾지 못했어요. 화면의 번호를 다시 확인해 주세요.';
    } catch {
      err.textContent = '연결이 불안정해요. 잠시 뒤 다시 시도해 주세요.';
    }
    btn.disabled = false;
  });
  const solo = $('#solo');
  solo.addEventListener('click', async () => {
    solo.disabled = true;
    const label = solo.textContent;
    solo.textContent = '방을 만드는 중…';
    try {
      const res = await fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ solo: true, spot }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.code) {
        log('room:solo');
        location.href = `/p/${data.code}`;
        return;
      }
      err.textContent = data.error || '방을 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    } catch {
      err.textContent = '연결이 불안정해요. 잠시 뒤 다시 시도해 주세요.';
    }
    solo.disabled = false;
    solo.textContent = label;
  });
}

// ───────── 게임 상세: 좋아요 ─────────
export function initDetail() {
  const box = $('[data-vote]');
  if (!box) return;
  const slug = box.dataset.vote;
  const key = `pan.vote.${slug}`;
  const paint = (v) => $$('button', box).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  paint(store.get(key, ''));
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    store.set(key, b.dataset.v);
    paint(b.dataset.v);
    log(`${b.dataset.v}:${slug}`);
    toast(b.dataset.v === 'up' ? '고마워요! 추천에 반영할게요.' : '알려 줘서 고마워요. 더 다듬어 볼게요.');
  });
}

// ───────── 파트너 신청 ─────────
export function initPartner() {
  const form = $('#partner-form');
  if (!form) return;
  const err = $('#partner-err');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = Object.fromEntries(fd.entries());
    body.agree = !!fd.get('agree');
    if (!body.name || !body.kind || !body.area || !body.contact) {
      err.textContent = '별표(*) 항목을 모두 채워 주세요.';
      return;
    }
    if (!body.agree) {
      err.textContent = '개인정보 수집·이용에 동의해 주세요.';
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    try {
      const res = await fetch('/api/partner', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        form.hidden = true;
        $('#partner-ok').hidden = false;
        log('partner:apply');
        return;
      }
      err.textContent = data.error || '보내지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    } catch {
      err.textContent = '연결이 불안정해요. 잠시 뒤 다시 시도해 주세요.';
    }
    btn.disabled = false;
  });
}

// ───────── 의견 보내기(바닥) ─────────
export function initFeedback() {
  $$('[data-feedback]').forEach((form) => {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ta = form.querySelector('textarea');
      const text = ta.value.trim();
      if (text.length < 2) {
        toast('의견을 적어 주세요.');
        return;
      }
      try {
        const res = await fetch('/api/feedback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, page: location.pathname }) });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.ok) {
          ta.value = '';
          toast('의견 고마워요! 꼼꼼히 읽어 볼게요.');
        } else toast(data.error || '보내지 못했어요.');
      } catch {
        toast('연결이 불안정해요.');
      }
    });
  });
}
