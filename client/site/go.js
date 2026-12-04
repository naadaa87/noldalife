// 폰 하나로 하는 게임: 카드 넘기기, 베스킨라빈스31, 369, 초성, 몸짓 스피드 퀴즈, 라이어·스파이(폰 돌리기), 마피아 사회자
import { $, $$, esc, store, rand, shuffle, toast, log, buzz, beep, fanfare, keepAwake, seg, pageData } from './util.js';
import { getMode, maxLevel, blockedPacks, onMode, setMode } from './mode.js';
import { chosung, hintUnits, tilesOf } from '../../src/games/chosung-check.js';

const LV = { 1: '순한맛', 2: '보통맛', 3: '매운맛' };
const lvDots = (lv) => `<span class="lv" aria-label="${LV[lv]}">${[1, 2, 3].map((i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span>`;
const penBtn = '<a class="btn" href="/penalty">벌칙 룰렛</a>';
const P = () => document.getElementById('player');

// 꾹 누르는 동안만 보이는 칸
export function holdReveal(el, showHtml, onSeen) {
  const hide = el.innerHTML;
  let seen = false;
  const on = (e) => {
    e.preventDefault();
    el.classList.add('show');
    el.innerHTML = showHtml;
    if (!seen) {
      seen = true;
      buzz(20);
      onSeen && onSeen();
    }
  };
  const off = () => {
    el.classList.remove('show');
    el.innerHTML = hide;
  };
  el.addEventListener('pointerdown', on);
  el.addEventListener('pointerup', off);
  el.addEventListener('pointerleave', off);
  el.addEventListener('pointercancel', off);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function countdown(sec, onTick, onEnd) {
  let left = sec;
  onTick(left);
  const id = setInterval(() => {
    left--;
    onTick(left);
    if (left <= 3 && left > 0) beep(880, 80);
    if (left <= 0) {
      clearInterval(id);
      onEnd && onEnd();
    }
  }, 1000);
  return () => clearInterval(id);
}

// ───────── 카드 넘기기 ─────────
function cards() {
  const d = pageData();
  const root = P();
  const piles = d.piles || [];
  const hasPacks = Array.isArray(d.packs);
  let lvMax = Math.min(store.get(`pan.lv.${d.slug}`, 2), maxLevel());
  let packs = new Set(store.get(`pan.packs.${d.slug}`, null) || (d.packs || []).map((p) => p.id));
  const queues = {};
  let cur = null;
  let hist = [];
  let stopTimer = null;

  const allowed = (pile) =>
    pile.items.filter((it) => it.lv <= lvMax && (!hasPacks || (packs.has(it.p) && !blockedPacks().includes(it.p))));
  function next(pileId) {
    const pile = piles.find((p) => p.id === pileId) || piles[0];
    if (!queues[pile.id] || !queues[pile.id].length) {
      const pool = allowed(pile);
      if (!pool.length) {
        toast('고른 조건에 맞는 카드가 없어요.');
        return null;
      }
      if (queues[pile.id]) toast('한 바퀴 다 봤어요. 다시 섞을게요.');
      queues[pile.id] = shuffle(pool);
    }
    const it = queues[pile.id].pop();
    return { pile, it, left: queues[pile.id].length };
  }
  function show(c) {
    if (!c) return;
    if (stopTimer) stopTimer();
    cur = c;
    hist.push(c);
    const isBal = d.balance;
    const text = isBal
      ? (() => {
          const [a, b] = c.it.t.split('|');
          return `<span style="display:grid;gap:10px;width:100%"><span style="color:var(--coral-d)">${esc(a)}</span><span style="font-size:.6em;color:var(--muted)">vs</span><span>${esc(b)}</span></span>`;
        })()
      : esc(c.it.t);
    $('#card', root).outerHTML = `<div class="deck-card pile-${c.pile.id}" id="card">
      <div class="dtop"><span>${esc(c.pile.label)}</span>${lvDots(c.it.lv)}</div>
      <div class="dtext">${text}</div>
      <div class="dfoot"><span>남은 카드 ${c.left}장</span></div>
      ${typeof d.timer === 'number' ? '<div class="timer-bar"><i id="tbar"></i></div>' : ''}
    </div>`;
    beep(620, 60);
    if (typeof d.timer === 'number') {
      const bar = $('#tbar', root);
      bar.style.transition = 'none';
      bar.style.transform = 'scaleX(1)';
      bar.getBoundingClientRect();
      bar.style.transition = `transform ${d.timer}s linear`;
      bar.style.transform = 'scaleX(0)';
      stopTimer = countdown(d.timer, () => {}, () => {
        beep(523, 250, 'triangle', 0.2);
        buzz(120);
        toast('하나, 둘, 셋! 동시에 공개!');
      });
    }
    bindSwipe();
    log(`play:${d.slug}`);
  }
  function bindSwipe() {
    const el = $('#card', root);
    let x0 = null;
    el.addEventListener('pointerdown', (e) => (x0 = e.clientX));
    el.addEventListener('pointerup', (e) => {
      if (x0 != null && Math.abs(e.clientX - x0) > 60) show(next(cur ? cur.pile.id : piles[0].id));
      x0 = null;
    });
  }
  function render() {
    const multi = piles.length > 1;
    const hasLevels = piles.some((p) => p.items.some((it) => it.lv > 1));
    const lvBtns = [1, 2, 3].map((v) => `<button data-v="${v}" data-lv="${v}" aria-pressed="${v === lvMax}">${LV[v]}까지${v === 3 ? ' 🔒' : ''}</button>`).join('');
    root.innerHTML = `
      ${!hasLevels || d.slug === 'couple' || d.slug === 'praise' || d.slug === 'forbidden' || d.slug === 'telepathy' || d.slug === 'first-meet' ? '' : `<div class="seg lvl-seg" id="lvseg" style="margin-bottom:10px">${lvBtns}</div>`}
      ${hasPacks ? `<div class="chips" id="packs" style="margin-bottom:12px">${d.packs.filter((p) => !blockedPacks().includes(p.id)).map((p) => `<button class="chip" data-p="${p.id}" aria-pressed="${packs.has(p.id)}">${esc(p.label)}</button>`).join('')}</div>` : ''}
      <div class="deck-card" id="card"><div class="dtop"><span>${esc(d.title)}</span></div><div class="dtext" style="font-size:22px;color:var(--muted)">${multi ? '진실이냐 미션이냐, 골라서 뽑아요' : '아래 버튼을 눌러 첫 카드를 뽑아요'}</div><div class="dfoot"><span>옆으로 밀어도 다음 카드</span></div></div>
      <div class="deck-acts">
        ${multi ? piles.map((p) => `<button class="btn ${p.id === 'mission' ? 'dark' : 'coral'} big" data-draw="${p.id}">${esc(p.label)} 뽑기</button>`).join('') : `<button class="btn coral big wide" data-draw="${piles[0].id}">다음 카드</button>`}
        <button class="btn" id="prev">이전 카드</button>
        ${penBtn}
      </div>
      ${d.timer === true ? `<div class="panel" style="margin-top:12px"><h2>규칙 시간</h2><div class="chips" id="dur" style="margin-top:8px">${[5, 10, 30].map((m) => `<button class="chip" data-m="${m}">${m}분</button>`).join('')}</div><div class="timer-face" id="dface" style="font-size:56px;margin-top:8px">--:--</div></div>` : ''}
      <p class="hint" style="margin-top:12px">${!hasLevels ? '' : getMode() === 'drink' ? '술자리 모드예요. 매운맛까지 열 수 있어요.' : '매운맛은 술자리 모드(만 19세 이상)에서 열려요.'} 하기 싫은 카드는 언제든 패스!</p>`;
    $$('[data-draw]', root).forEach((b) => (b.onclick = () => show(next(b.dataset.draw))));
    $('#prev', root).onclick = () => {
      if (hist.length < 2) return toast('이전 카드가 없어요.');
      hist.pop();
      const c = hist.pop();
      show(c);
    };
    const lvseg = $('#lvseg', root);
    if (lvseg)
      lvseg.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        const v = +b.dataset.v;
        if (v > maxLevel()) {
          if (v === 3) {
            if (!(await setMode('drink'))) return;
          } else return toast('지금 모드에서는 순한맛만 볼 수 있어요.');
        }
        lvMax = v;
        store.set(`pan.lv.${d.slug}`, v);
        Object.keys(queues).forEach((k) => delete queues[k]);
        $$('[data-v]', lvseg).forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.v === v)));
      });
    const pk = $('#packs', root);
    if (pk)
      pk.addEventListener('click', (e) => {
        const b = e.target.closest('[data-p]');
        if (!b) return;
        const on = b.getAttribute('aria-pressed') !== 'true';
        if (!on && packs.size <= 1) return toast('묶음을 하나 이상 골라 주세요.');
        b.setAttribute('aria-pressed', String(on));
        on ? packs.add(b.dataset.p) : packs.delete(b.dataset.p);
        store.set(`pan.packs.${d.slug}`, [...packs]);
        Object.keys(queues).forEach((k) => delete queues[k]);
      });
    const dur = $('#dur', root);
    if (dur) {
      let stop = null;
      dur.addEventListener('click', (e) => {
        const b = e.target.closest('[data-m]');
        if (!b) return;
        if (stop) stop();
        keepAwake();
        const face = $('#dface', root);
        stop = countdown(+b.dataset.m * 60, (s) => (face.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`), () => {
          fanfare();
          buzz([200, 100, 200]);
          toast('시간 끝! 새 규칙을 뽑아요.');
        });
      });
    }
  }
  render();
  onMode(() => {
    if (lvMax > maxLevel()) lvMax = maxLevel();
    Object.keys(queues).forEach((k) => delete queues[k]);
    render();
  });
}

// ───────── 베스킨라빈스31 ─────────
function br31() {
  const root = P();
  let st = store.get('pan.br31', { n: 4, goal: 31 });
  let num = 0;
  let turn = 0;
  let said = [];
  function setup() {
    root.innerHTML = `<div class="panel">
      <div class="kv"><span>참가자 수</span><span class="mini-step"><button data-a="n" data-d="-1">−</button><output>${st.n}명</output><button data-a="n" data-d="1">+</button></span></div>
      <div class="kv"><span>지는 숫자</span><div class="seg" id="goal" style="width:180px">${[21, 31, 50].map((g) => `<button data-v="${g}" aria-pressed="${g === st.goal}">${g}</button>`).join('')}</div></div>
      <button class="btn coral big" id="go" style="margin-top:14px">시작</button>
      <p class="hint">한 사람이 한 번에 숫자를 1~3개 말해요. 말한 만큼 버튼을 누르면 숫자판이 따라가요.</p></div>`;
    $$('[data-a]', root).forEach((b) => (b.onclick = () => {
      st.n = Math.max(2, Math.min(10, st.n + +b.dataset.d));
      setup();
    }));
    seg($('#goal', root), (v) => (st.goal = +v));
    $('#go', root).onclick = () => {
      store.set('pan.br31', st);
      num = 0;
      said = [];
      play();
    };
  }
  function play() {
    keepAwake();
    const left = st.goal - num;
    root.innerHTML = `<div class="panel" style="text-align:center">
      <p class="muted" style="font-weight:800">지금 차례 <b style="color:var(--coral-d);font-size:20px">${turn + 1}번</b></p>
      <div class="big-num">${num}</div>
      <p class="muted">${said.length ? `방금: ${said.slice(-3).join(', ')}` : '1부터 시작해요'} · ${st.goal}을 말하면 져요</p>
      <div class="row" style="margin-top:16px">${[1, 2, 3].map((k) => `<button class="btn ${k === 1 ? 'coral' : 'dark'} big" data-k="${k}" ${k > left ? 'disabled' : ''}>+${k}</button>`).join('')}</div>
      <button class="btn" id="undo" style="margin-top:10px">되돌리기</button></div>`;
    $$('[data-k]', root).forEach((b) => (b.onclick = () => {
      const k = +b.dataset.k;
      const nums = Array.from({ length: k }, (_, i) => num + i + 1);
      num += k;
      said.push(nums.join(' '));
      beep(500 + num * 12, 70);
      if (num >= st.goal) return lose();
      turn = (turn + 1) % st.n;
      play();
    }));
    $('#undo', root).onclick = () => {
      if (!said.length) return;
      const last = said.pop().split(' ').length;
      num -= last;
      turn = (turn - 1 + st.n) % st.n;
      play();
    };
  }
  function lose() {
    buzz([200, 80, 200]);
    beep(150, 500, 'sawtooth', 0.2);
    log('play:br31');
    root.innerHTML = `<div class="panel result-big"><small>${st.goal}을 말했어요</small><strong>${turn + 1}번 패배!</strong>
      <div class="btn-row"><button class="btn coral" id="again">진 사람부터 다시</button>${penBtn}</div></div>`;
    $('#again', root).onclick = () => {
      num = 0;
      said = [];
      play();
    };
  }
  setup();
}

// ───────── 369 박자 도우미 ─────────
function beat369() {
  const root = P();
  let st = store.get('pan.369', { bpm: 72, n: 5, mul: false });
  let cnt = 0;
  let timer = 0;
  let on = false;
  const claps = (k) => {
    let c = String(k).split('').filter((x) => '369'.includes(x)).length;
    if (st.mul && k % 3 === 0 && c === 0) c = 1;
    return c;
  };
  function clap() {
    beep(1800, 30, 'square', 0.12);
    setTimeout(() => beep(1400, 30, 'square', 0.08), 12);
  }
  function render() {
    root.innerHTML = `<div class="panel" style="text-align:center">
      <p class="muted" style="font-weight:800" id="who">${on ? '' : '시작을 누르면 박자가 나와요'}</p>
      <div class="big-num" id="num" style="min-height:1em">${cnt ? (claps(cnt) ? '짝'.repeat(claps(cnt)) : cnt) : '369'}</div>
      <p class="muted" id="sub">${cnt ? `${cnt}번째` : '3·6·9가 들어간 숫자에서는 박수'}</p>
      <div class="row" style="margin-top:14px"><button class="btn coral big" id="go">${on ? '멈춤' : '시작'}</button><button class="btn dark big" id="miss">틀렸다!</button></div>
    </div>
    <div class="panel"><div class="kv"><span>빠르기</span><span><input type="range" min="50" max="150" value="${st.bpm}" id="bpm" style="width:160px;vertical-align:middle"> <b id="bpmv">${st.bpm}</b></span></div>
    <div class="kv"><span>참가자 수</span><span class="mini-step"><button data-d="-1">−</button><output>${st.n}명</output><button data-d="1">+</button></span></div>
    <label class="switch"><span>3의 배수에서도 박수<small>어려운 버전</small></span><input type="checkbox" id="mul" ${st.mul ? 'checked' : ''}></label></div>`;
    $('#go', root).onclick = toggle;
    $('#miss', root).onclick = () => {
      stop();
      buzz([200, 80, 200]);
      const who = cnt ? ((cnt - 1) % st.n) + 1 : 1;
      log('play:369');
      root.innerHTML = `<div class="panel result-big"><small>${cnt}번째에서 멈췄어요${cnt ? ` · 정답은 ${claps(cnt) ? '짝'.repeat(claps(cnt)) : cnt}` : ''}</small><strong>${who}번 차례에서 걸렸어요</strong><div class="btn-row"><button class="btn coral" id="again">다시 1부터</button>${penBtn}</div></div>`;
      $('#again', root).onclick = () => {
        cnt = 0;
        render();
      };
    };
    $('#bpm', root).oninput = (e) => {
      st.bpm = +e.target.value;
      $('#bpmv', root).textContent = st.bpm;
      store.set('pan.369', st);
      if (on) {
        stop();
        start();
      }
    };
    $$('[data-d]', root).forEach((b) => (b.onclick = () => {
      st.n = Math.max(2, Math.min(15, st.n + +b.dataset.d));
      store.set('pan.369', st);
      render();
    }));
    $('#mul', root).onchange = (e) => {
      st.mul = e.target.checked;
      store.set('pan.369', st);
    };
  }
  function tickOnce() {
    cnt++;
    const c = claps(cnt);
    const num = $('#num', root);
    if (!num) return;
    num.textContent = c ? '짝'.repeat(c) : cnt;
    num.style.color = c ? 'var(--coral)' : '';
    $('#sub', root).textContent = `${cnt}번째`;
    $('#who', root).textContent = `${((cnt - 1) % st.n) + 1}번 차례`;
    if (c) {
      clap();
      if (c > 1) setTimeout(clap, 60000 / st.bpm / 3);
    } else beep(700, 50);
  }
  function start() {
    on = true;
    keepAwake();
    timer = setInterval(tickOnce, 60000 / st.bpm);
  }
  function stop() {
    on = false;
    clearInterval(timer);
  }
  function toggle() {
    if (on) stop();
    else start();
    $('#go', root).textContent = on ? '멈춤' : '시작';
  }
  render();
}

// ───────── 초성 게임 ─────────
function chosungGame() {
  const d = pageData();
  const root = P();
  const q = new URLSearchParams(location.search);
  let topic = q.get('topic') || store.get('pan.cho.topic', 'mix');
  let queue = [];
  let cur = null;
  let open = new Set();
  let stop = null;
  const sc = [0, 0];
  const pool = () => d.bank.filter(([t]) => topic === 'mix' || t === topic);
  function draw() {
    if (!queue.length) queue = shuffle(pool());
    cur = queue.pop();
    open = new Set();
    paint(false);
    if (stop) stop();
    let s = 30;
    stop = countdown(30, (left) => {
      s = left;
      const f = $('#cs-t', root);
      if (f) f.textContent = `${left}초`;
      if (left === 20 || left === 10) hint();
    }, () => paint(true));
    log('play:chosung');
  }
  function hint() {
    if (!cur) return;
    const units = hintUnits(cur[1]);
    const max = Math.min(3, units.length - 1);
    const opened = units.filter((u) => u.every((i) => open.has(i))).length;
    if (opened >= max) return;
    units[opened].forEach((i) => open.add(i));
    paint(false);
  }
  function paint(reveal) {
    const label = d.topics.find((t) => t.id === cur[0]);
    const tiles = tilesOf(cur[1], reveal ? new Set(hintUnits(cur[1]).flat()) : open);
    $('#cs-card', root).innerHTML = `<div class="dtop"><span>${esc(label ? label.label : '')}</span><span id="cs-t">${reveal ? '정답' : ''}</span></div>
      <div class="dtext"><span class="big-word" style="font-size:clamp(44px,15vw,92px)">${tiles.map((w) => w.map((t) => (t.s ? `<span style="color:var(--coral)">${esc(t.s)}</span>` : esc(t.c))).join('')).join(' ')}</span></div>
      <div class="dfoot">${reveal ? `<b style="font-size:20px;color:var(--ink)">${esc(cur[1])}</b>` : '먼저 외친 사람이 맞히면 1점'}</div>`;
    if (reveal && stop) stop();
  }
  root.innerHTML = `
    <div class="chips" id="cs-topic" style="margin-bottom:12px"><button class="chip" data-t="mix" aria-pressed="${topic === 'mix'}">섞어서</button>${d.topics.map((t) => `<button class="chip" data-t="${t.id}" aria-pressed="${topic === t.id}">${esc(t.label)}</button>`).join('')}</div>
    <div class="deck-card" id="cs-card"><div class="dtext" style="font-size:22px;color:var(--muted)">‘다음 문제’를 누르면 초성이 나와요.<br>10초마다 힌트가 한 글자씩 열려요.</div></div>
    <div class="deck-acts"><button class="btn coral big wide" id="cs-next">다음 문제</button><button class="btn" id="cs-hint">힌트 열기</button><button class="btn dark" id="cs-ans">정답 보기</button></div>
    <div class="panel" style="margin-top:12px"><h2>팀 점수</h2><div class="row" style="margin-top:8px">${['빨강팀', '검정팀'].map((n, i) => `<button class="btn" data-sc="${i}"><b>${n}</b> <span id="sc${i}">0</span>점 +1</button>`).join('')}</div></div>`;
  $('#cs-topic', root).addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]');
    if (!b) return;
    topic = b.dataset.t;
    store.set('pan.cho.topic', topic);
    queue = [];
    $$('[data-t]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  });
  $('#cs-next', root).onclick = () => {
    keepAwake();
    draw();
  };
  $('#cs-hint', root).onclick = () => cur && hint();
  $('#cs-ans', root).onclick = () => cur && paint(true);
  $$('[data-sc]', root).forEach((b) => (b.onclick = () => {
    const i = +b.dataset.sc;
    sc[i]++;
    $(`#sc${i}`, root).textContent = sc[i];
    beep(880, 80);
  }));
}

// ───────── 몸짓 스피드 퀴즈 ─────────
function gesture() {
  const d = pageData();
  const root = P();
  let st = store.get('pan.gesture', { lv: 'mix', teams: 2, sec: 60, rounds: 2, quiet: false });
  const TEAMS = ['빨강팀', '검정팀', '노랑팀'];
  const COLORS = ['#2445ec', '#15171b', '#f2cc12'];
  let queue = [];
  let score = [];
  let turn = 0;
  const nextWord = () => {
    if (!queue.length) queue = shuffle(d.bank.filter(([lv]) => (st.lv === 'mix' ? lv !== 'kids' : lv === st.lv)).map((x) => x[1]));
    return queue.pop();
  };
  const sound = (f, ms) => !st.quiet && beep(f, ms);
  function setup() {
    root.innerHTML = `<div class="panel">
      <div class="kv"><span>난이도</span></div><div class="seg" id="g-lv">${[['mix', '섞어서'], ...d.levels.map((l) => [l.id, l.label])].map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === st.lv}">${l}</button>`).join('')}</div>
      <div class="kv"><span>팀 수</span><div class="seg" id="g-t" style="width:150px">${[2, 3].map((v) => `<button data-v="${v}" aria-pressed="${v === st.teams}">${v}팀</button>`).join('')}</div></div>
      <div class="kv"><span>한 차례</span><div class="seg" id="g-s" style="width:150px">${[60, 90].map((v) => `<button data-v="${v}" aria-pressed="${v === st.sec}">${v}초</button>`).join('')}</div></div>
      <div class="kv"><span>라운드</span><div class="seg" id="g-r" style="width:150px">${[1, 2, 3].map((v) => `<button data-v="${v}" aria-pressed="${v === st.rounds}">${v}</button>`).join('')}</div></div>
      <label class="switch"><span>조용히 모드<small>효과음 끄고 몸짓·표정만</small></span><input type="checkbox" id="g-q" ${st.quiet ? 'checked' : ''}></label>
      <button class="btn coral big" id="g-go" style="margin-top:14px">시작</button>
      <p class="hint">팀은 미리 나눠 두세요. 설명하는 사람만 화면을 보고, 말·입 모양·글자 없이 몸짓으로 설명해요.</p></div>
      <p style="text-align:center;margin-top:8px"><a href="/tools/team">팀 나누기 도구 ›</a></p>`;
    seg($('#g-lv', root), (v) => (st.lv = v));
    seg($('#g-t', root), (v) => (st.teams = +v));
    seg($('#g-s', root), (v) => (st.sec = +v));
    seg($('#g-r', root), (v) => (st.rounds = +v));
    $('#g-q', root).onchange = (e) => (st.quiet = e.target.checked);
    $('#g-go', root).onclick = () => {
      store.set('pan.gesture', st);
      score = Array(st.teams).fill(0);
      turn = 0;
      queue = [];
      ready();
    };
  }
  function ready() {
    const t = turn % st.teams;
    const round = Math.floor(turn / st.teams) + 1;
    root.innerHTML = `<div class="pass" style="background:${COLORS[t]}"><span class="who">${round}라운드</span><b style="font-size:34px">${TEAMS[t]} 차례</b><p style="color:#fff;opacity:.85">설명할 사람이 폰을 들고 시작을 눌러요.<br>같은 팀은 화면을 보지 마세요!</p><button class="btn big" id="g-start" style="background:#fff;color:#23262b">시작</button></div>
      <p class="hint" style="text-align:center;margin-top:10px">점수 ${score.map((s, i) => `${TEAMS[i]} ${s}`).join(' · ')}</p>`;
    $('#g-start', root).onclick = playTurn;
  }
  function playTurn() {
    keepAwake();
    const t = turn % st.teams;
    let passes = 3;
    const got = [];
    let word = nextWord();
    root.innerHTML = `<div class="panel" style="text-align:center;border-top:8px solid ${COLORS[t]}">
      <div class="kv"><b>${TEAMS[t]}</b><b id="g-time" style="font-size:22px">${st.sec}</b></div>
      <div class="big-word" id="g-word" style="margin:30px 0;font-size:clamp(40px,12vw,72px)">${esc(word)}</div>
      <div class="row"><button class="btn coral big" id="g-ok">정답</button><button class="btn dark big" id="g-pass">패스 <span id="g-pn">3</span></button></div>
      <p class="muted" style="margin-top:10px">맞힌 개수 <b id="g-n">0</b></p></div>`;
    const set = () => ($('#g-word', root).textContent = word);
    $('#g-ok', root).onclick = () => {
      got.push(word);
      $('#g-n', root).textContent = got.length;
      sound(988, 90);
      buzz(20);
      word = nextWord();
      set();
    };
    $('#g-pass', root).onclick = () => {
      if (passes <= 0) return toast('패스는 세 번까지예요.');
      passes--;
      $('#g-pn', root).textContent = passes;
      sound(330, 90);
      word = nextWord();
      set();
    };
    countdown(st.sec, (s) => {
      const el = $('#g-time', root);
      if (el) el.textContent = s;
    }, () => {
      buzz([200, 80, 200]);
      sound(220, 400);
      score[t] += got.length;
      turn++;
      const doneAll = turn >= st.teams * st.rounds;
      root.innerHTML = `<div class="panel result-big"><small>${TEAMS[t]} 이번 차례</small><strong>${got.length}개 맞혔어요</strong>
        <p class="muted" style="margin-top:8px">${got.map(esc).join(', ') || '다음엔 더 잘할 수 있어요!'}</p>
        <div class="btn-row"><button class="btn coral" id="g-next">${doneAll ? '최종 결과 보기' : '다음 팀'}</button></div></div>`;
      $('#g-next', root).onclick = doneAll ? final : ready;
    });
  }
  function final() {
    const order = score.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]);
    fanfare();
    log('play:gesture');
    root.innerHTML = `<div class="panel result-big"><small>최종 결과</small><strong>${order[0][0] === (order[1] || [])[0] ? '무승부!' : `${TEAMS[order[0][1]]} 승리!`}</strong>
      <ol class="list-out" style="margin-top:14px;text-align:left">${order.map(([s, i], k) => `<li><span class="num" style="background:${COLORS[i]}">${k + 1}</span>${TEAMS[i]}<b style="margin-left:auto">${s}점</b></li>`).join('')}</ol>
      <div class="btn-row"><button class="btn coral" id="g-again">한 판 더</button>${penBtn}</div></div>`;
    $('#g-again', root).onclick = setup;
  }
  setup();
}

// ───────── 폰 돌리기(라이어·스파이) ─────────
function passGame(kind) {
  const d = pageData();
  const root = P();
  const isLiar = kind === 'liar';
  let st = store.get(`pan.${kind}`, { n: isLiar ? 5 : 6, topic: 'any', fool: false });
  function setup() {
    const topics = isLiar ? d.topics : [];
    root.innerHTML = `<div class="panel">
      <div class="kv"><span>참가자 수</span><span class="mini-step"><button data-d="-1">−</button><output>${st.n}명</output><button data-d="1">+</button></span></div>
      ${isLiar ? `<div style="margin:12px 0 6px;font-weight:800">주제</div><div class="chips" id="tp"><button class="chip" data-t="any" aria-pressed="${st.topic === 'any'}">아무 주제나</button>${topics.map((t) => `<button class="chip" data-t="${t.id}" aria-pressed="${st.topic === t.id}">${esc(t.label)}</button>`).join('')}</div>
      <label class="switch"><span>바보 라이어<small>라이어도 비슷한 다른 제시어를 받아요</small></span><input type="checkbox" id="fool" ${st.fool ? 'checked' : ''}></label>` : '<p class="hint" style="margin-top:8px">장소는 50곳 중에서 무작위로 골라요. 스파이는 한 명이에요.</p>'}
      <button class="btn coral big" id="go" style="margin-top:14px">역할 나누기</button>
      <p class="hint">${isLiar ? '9명 이상이면 라이어가 두 명이에요(서로 몰라요).' : '스파이는 대화 속에서 장소를 알아내면 이겨요.'}</p></div>`;
    $$('[data-d]', root).forEach((b) => (b.onclick = () => {
      st.n = Math.max(isLiar ? 3 : 4, Math.min(12, st.n + +b.dataset.d));
      setup();
    }));
    const tp = $('#tp', root);
    if (tp) tp.addEventListener('click', (e) => {
      const b = e.target.closest('[data-t]');
      if (!b) return;
      st.topic = b.dataset.t;
      $$('[data-t]', tp).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
    const fool = $('#fool', root);
    if (fool) fool.onchange = (e) => (st.fool = e.target.checked);
    $('#go', root).onclick = () => {
      store.set(`pan.${kind}`, st);
      deal();
    };
  }
  function deal() {
    const n = st.n;
    let secret, topicLabel, liars, foolWord = '', options = [];
    if (isLiar) {
      const tid = st.topic === 'any' ? d.topics[rand(d.topics.length)].id : st.topic;
      const words = d.words.filter(([t]) => t === tid).map((x) => x[1]);
      const sh = shuffle(words);
      secret = sh[0];
      foolWord = sh[1];
      topicLabel = d.topics.find((t) => t.id === tid).label;
      liars = shuffle([...Array(n).keys()]).slice(0, n >= 9 ? 2 : 1);
      options = shuffle(sh.slice(0, 8));
    } else {
      const sh = shuffle(d.places);
      secret = sh[0];
      topicLabel = '장소';
      liars = [rand(n)];
      options = shuffle(sh.slice(0, 12));
    }
    let i = 0;
    keepAwake();
    function step() {
      if (i >= n) return talk();
      const me = liars.includes(i);
      let reveal;
      if (isLiar) reveal = me && !st.fool ? `<span>당신은 라이어<br><small style="font-size:16px;color:#c9cbd0">주제: ${esc(topicLabel)}</small></span>` : `<span>${esc(me ? foolWord : secret)}<br><small style="font-size:16px;color:#c9cbd0">주제: ${esc(topicLabel)}</small></span>`;
      else reveal = me ? '<span>당신은 스파이<br><small style="font-size:16px;color:#c9cbd0">장소를 알아내세요</small></span>' : `<span>${esc(secret)}<br><small style="font-size:16px;color:#c9cbd0">스파이에게 들키지 마세요</small></span>`;
      root.innerHTML = `<div class="pass"><span class="who">${i + 1} / ${n}</span><b style="font-size:28px">${i + 1}번 차례예요</b><div class="hold" id="hold">이 칸을 꾹 누르고 있는 동안만 보여요</div><button class="btn big" id="ok" disabled style="background:#fff;color:#23262b">확인했어요 → 다음 사람에게</button></div>`;
      const hold = $('#hold', root);
      holdReveal(hold, reveal, () => ($('#ok', root).disabled = false));
      if (me && isLiar && !st.fool) hold.classList.add('liar');
      $('#ok', root).onclick = () => {
        i++;
        step();
      };
    }
    function talk() {
      const first = rand(n) + 1;
      root.innerHTML = `<div class="panel" style="text-align:center"><span class="pill coral">${esc(topicLabel)}</span>
        <h2 style="font-size:24px;margin-top:12px">${isLiar ? `${first}번부터 한 문장씩 설명해요` : `${first}번이 먼저 아무에게나 질문해요`}</h2>
        <p class="muted" style="margin-top:6px">${isLiar ? '한두 바퀴 돌고 1분 토론, 그다음 동시에 라이어를 가리켜요.' : '질문을 받은 사람이 답하고 다음 질문자가 돼요. 8분 안에 스파이를 찾아요.'}</p>
        <div class="timer-face" id="tface" style="font-size:64px;margin-top:10px">${isLiar ? '1:00' : '8:00'}</div>
        <div class="row"><button class="btn coral big" id="tgo">${isLiar ? '토론 1분 시작' : '8분 시작'}</button></div>
        <button class="btn dark big" id="reveal" style="margin-top:10px">${isLiar ? '라이어 공개' : '스파이 공개'}</button></div>`;
      let stop = null;
      $('#tgo', root).onclick = () => {
        if (stop) stop();
        const face = $('#tface', root);
        stop = countdown(isLiar ? 60 : 480, (s) => (face.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`), () => {
          fanfare();
          buzz([200, 80, 200]);
          toast('시간 끝! 하나, 둘, 셋에 동시에 가리켜요.');
        });
      };
      $('#reveal', root).onclick = () => {
        if (stop) stop();
        reveal();
      };
    }
    function reveal() {
      const who = liars.map((x) => `${x + 1}번`).join(', ');
      log(`play:${kind}`);
      root.innerHTML = `<div class="panel result-big"><small>${isLiar ? '라이어' : '스파이'}는</small><strong>${who}</strong><p class="muted" style="margin-top:6px">${isLiar ? '제시어' : '장소'}: <b style="color:var(--ink)">${esc(secret)}</b></p>
        <p style="margin-top:14px;font-weight:800">${isLiar ? '지목된 라이어는 마지막 기회! 아래에서 제시어를 골라요' : '스파이의 마지막 기회! 아래에서 장소를 골라요'}</p>
        <div class="chips" id="opts" style="justify-content:center;margin-top:10px">${options.map((o) => `<button class="chip" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
        <div class="btn-row"><button class="btn coral" id="again">한 판 더</button>${penBtn}</div></div>`;
      $('#opts', root).addEventListener('click', (e) => {
        const b = e.target.closest('[data-o]');
        if (!b) return;
        const ok = b.dataset.o === secret;
        b.style.background = ok ? 'var(--o3)' : 'var(--coral)';
        b.style.color = '#fff';
        if (ok) fanfare();
        toast(ok ? `정답! ${isLiar ? '라이어' : '스파이'} 역전승!` : `땡! ${isLiar ? '시민' : '시민'} 승리!`);
      });
      $('#again', root).onclick = setup;
    }
    step();
  }
  setup();
}

// ───────── 마피아 사회자 ─────────
function mafia() {
  const root = P();
  let st = store.get('pan.mafia', { n: 8, police: true, doctor: true });
  const mafiaCount = (n) => (n >= 12 ? 3 : n >= 8 ? 2 : 1);
  const ROLE = {
    mafia: ['마피아', '밤마다 동료와 함께 한 명을 골라요. 낮에는 시민인 척!'],
    police: ['경찰', '밤마다 한 명을 골라 마피아인지 확인할 수 있어요.'],
    doctor: ['의사', '밤마다 한 명을 골라 마피아에게서 살릴 수 있어요.'],
    citizen: ['시민', '특별한 능력은 없어요. 토론과 투표로 마피아를 찾아요.'],
  };
  let roles = [];
  let alive = [];
  function setup() {
    root.innerHTML = `<div class="panel">
      <div class="kv"><span>참가자 수(사회자 빼고)</span><span class="mini-step"><button data-d="-1">−</button><output>${st.n}명</output><button data-d="1">+</button></span></div>
      <p class="hint">마피아 ${mafiaCount(st.n)}명 · 경찰 ${st.police ? 1 : 0} · 의사 ${st.doctor ? 1 : 0} · 시민 ${st.n - mafiaCount(st.n) - (st.police ? 1 : 0) - (st.doctor ? 1 : 0)}</p>
      <label class="switch"><span>경찰</span><input type="checkbox" id="mp" ${st.police ? 'checked' : ''}></label>
      <label class="switch"><span>의사</span><input type="checkbox" id="md" ${st.doctor ? 'checked' : ''}></label>
      <button class="btn coral big" id="go" style="margin-top:14px">역할 나누기</button>
      <p class="hint">폰을 든 사람이 사회자예요. 역할을 나눈 뒤 사회자 화면의 대본을 읽어 주세요.</p></div>`;
    $$('[data-d]', root).forEach((b) => (b.onclick = () => {
      st.n = Math.max(6, Math.min(16, st.n + +b.dataset.d));
      setup();
    }));
    $('#mp', root).onchange = (e) => {
      st.police = e.target.checked;
      setup();
    };
    $('#md', root).onchange = (e) => {
      st.doctor = e.target.checked;
      setup();
    };
    $('#go', root).onclick = () => {
      store.set('pan.mafia', st);
      const r = [...Array(mafiaCount(st.n)).fill('mafia')];
      if (st.police) r.push('police');
      if (st.doctor) r.push('doctor');
      while (r.length < st.n) r.push('citizen');
      roles = shuffle(r);
      alive = roles.map(() => true);
      deal(0);
    };
  }
  function deal(i) {
    if (i >= st.n) return moderator();
    keepAwake();
    const [name, desc] = ROLE[roles[i]];
    root.innerHTML = `<div class="pass"><span class="who">${i + 1} / ${st.n}</span><b style="font-size:28px">${i + 1}번 차례예요</b><div class="hold" id="hold">이 칸을 꾹 누르고 있는 동안만 보여요</div><button class="btn big" id="ok" disabled style="background:#fff;color:#23262b">확인했어요 → 다음 사람에게</button></div>`;
    const hold = $('#hold', root);
    holdReveal(hold, `<span>${name}<br><small style="font-size:15px;color:#c9cbd0">${desc}</small></span>`, () => ($('#ok', root).disabled = false));
    if (roles[i] === 'mafia') hold.classList.add('liar');
    $('#ok', root).onclick = () => deal(i + 1);
  }
  let day = 1;
  function script() {
    const s = [
      ['밤이 되었습니다. 모두 눈을 감아 주세요.', '모두 테이블을 손으로 톡톡 두드리면 움직이는 소리가 묻혀요.'],
      ['마피아는 눈을 뜨고 서로 확인한 뒤, 제거할 사람을 손으로 가리켜 주세요.', '사회자는 가리킨 번호를 기억해요.'],
      ['마피아는 눈을 감아 주세요.', ''],
    ];
    if (st.doctor && aliveRole('doctor')) s.push(['의사는 눈을 뜨고 살릴 사람을 가리켜 주세요.', ''], ['의사는 눈을 감아 주세요.', '']);
    if (st.police && aliveRole('police')) s.push(['경찰은 눈을 뜨고 조사할 사람을 가리켜 주세요.', '사회자는 마피아면 고개를 끄덕, 아니면 가로저어요.'], ['경찰은 눈을 감아 주세요.', '']);
    s.push(
      ['아침이 밝았습니다. 모두 눈을 떠 주세요.', '마피아가 고른 사람과 의사가 살린 사람이 같으면 아무도 죽지 않아요.'],
      ['밤사이 일을 발표하고, 토론을 시작해요.', '아래 토론 타이머를 쓰세요.'],
      ['하나, 둘, 셋에 의심되는 사람을 동시에 가리켜요.', '가장 많이 지목된 사람이 최후 변론 30초.'],
      ['찬반 투표로 내보낼지 정해요.', '내보낸 사람은 아래 번호에서 탈락 표시. 정체는 밝히지 않아요.'],
    );
    return s;
  }
  const aliveRole = (r) => roles.some((x, i) => x === r && alive[i]);
  function check() {
    const m = roles.filter((x, i) => x === 'mafia' && alive[i]).length;
    const c = alive.filter(Boolean).length - m;
    if (m === 0) return '시민 승리! 마피아를 모두 찾았어요.';
    if (m >= c) return '마피아 승리! 마피아 수가 시민과 같아졌어요.';
    return '';
  }
  let at = 0;
  function moderator() {
    const s = script();
    const win = check();
    root.innerHTML = `
      ${win ? `<div class="panel result-big"><strong>${win}</strong><div class="btn-row"><button class="btn coral" id="again">한 판 더</button></div></div>` : ''}
      <div class="panel"><div class="kv"><b>${day}번째 밤과 낮</b><button class="btn sm" id="roles">역할표 꾹 보기</button></div>
      <ol class="script" style="margin-top:8px">${s.map(([t, sub], i) => `<li class="${i === at ? 'now' : ''}" data-i="${i}">${esc(t)}${sub ? `<small>${esc(sub)}</small>` : ''}</li>`).join('')}</ol>
      <div class="row" style="margin-top:12px"><button class="btn coral big" id="nx">${at < s.length - 1 ? '다음 대사' : '다음 밤으로'}</button></div></div>
      <div class="panel"><h2>토론 타이머</h2><div class="timer-face" id="tf" style="font-size:52px">2:00</div><div class="chips" style="justify-content:center"><button class="chip" data-tm="120">2분</button><button class="chip" data-tm="180">3분</button><button class="chip" data-tm="30">최후 변론 30초</button></div></div>
      <div class="panel"><h2>살아 있는 사람</h2><p class="hint">탈락한 번호를 누르면 회색이 돼요. 승패는 자동으로 알려 줘요.</p><div class="chips" style="margin-top:8px">${roles.map((_, i) => `<button class="chip" data-a="${i}" aria-pressed="${!alive[i]}" style="${alive[i] ? '' : 'opacity:.45;text-decoration:line-through'}">${i + 1}번</button>`).join('')}</div></div>`;
    const again = $('#again', root);
    if (again) again.onclick = () => {
      day = 1;
      at = 0;
      setup();
    };
    $('#nx', root).onclick = () => {
      if (at < s.length - 1) at++;
      else {
        at = 0;
        day++;
      }
      beep(660, 60);
      moderator();
    };
    $$('[data-i]', root).forEach((li) => (li.onclick = () => {
      at = +li.dataset.i;
      moderator();
    }));
    $$('[data-a]', root).forEach((b) => (b.onclick = () => {
      const i = +b.dataset.a;
      alive[i] = !alive[i];
      moderator();
      const w = check();
      if (w) {
        fanfare();
        log('play:mafia');
      }
    }));
    let stop = null;
    $$('[data-tm]', root).forEach((b) => (b.onclick = () => {
      if (stop) stop();
      const f = $('#tf', root);
      stop = countdown(+b.dataset.tm, (x) => (f.textContent = `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`), () => {
        buzz([200, 80, 200]);
        beep(523, 300, 'triangle', 0.2);
      });
    }));
    const rb = $('#roles', root);
    const list = roles.map((r, i) => `${i + 1}번 ${ROLE[r][0]}`).join(' · ');
    const show = () => (rb.textContent = list);
    const hide = () => (rb.textContent = '역할표 꾹 보기');
    rb.addEventListener('pointerdown', show);
    rb.addEventListener('pointerup', hide);
    rb.addEventListener('pointerleave', hide);
  }
  setup();
}

export const PLAYERS = { cards, br31, beat369, chosung: chosungGame, gesture, liar: () => passGame('liar'), spy: () => passGame('spy'), mafia };
