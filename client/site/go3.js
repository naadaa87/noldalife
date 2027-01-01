// 놀다 3부 진행 화면(2027.01): 화면이 진행하는 게임, 둘이서 한 화면 게임, 내기 도구
import { $, $$, esc, store, rand, shuffle, pick, toast, log, buzz, beep, fanfare, keepAwake, seg, pageData } from './util.js';
import { holdReveal } from './go.js';
import { winLine, manitoPairs } from './logic3.js';

const P = () => document.getElementById('player');
const penBtn = '<a class="btn" href="/penalty">벌칙 룰렛</a>';
const nameList = (raw, count) => {
  const names = String(raw || '').split(/[\n,]/).map((s) => s.trim()).filter(Boolean).slice(0, 40);
  return names.length >= 2 ? names : Array.from({ length: count }, (_, i) => `${i + 1}번`);
};
const stepper = (root, sel, get, set, min, max, unit = '명') => {
  const el = $(sel, root);
  el.innerHTML = `<button type="button" data-d="-1" aria-label="줄이기">−</button><output>${get()}${unit}</output><button type="button" data-d="1" aria-label="늘리기">+</button>`;
  $$('[data-d]', el).forEach((b) => (b.onclick = () => {
    set(Math.max(min, Math.min(max, get() + +b.dataset.d)));
    $('output', el).textContent = `${get()}${unit}`;
  }));
};
const bag = (list) => {
  let q = [];
  return () => {
    if (!q.length) q = shuffle(list.slice());
    return q.pop();
  };
};

// ───────── 업다운 ─────────
function updown() {
  const root = P();
  let st = store.get('pan.updown', { max: 100 });
  function setup() {
    root.innerHTML = `<div class="panel"><div class="kv"><span>숫자 범위</span></div><div class="seg" id="u-max">${[30, 100, 500].map((n) => `<button data-v="${n}" aria-pressed="${st.max === n}">1~${n}</button>`).join('')}</div>
      <button class="btn coral big" id="u-go" style="margin-top:14px">숫자 숨기기</button><p class="hint">화면이 숫자 하나를 숨겨요. 돌아가며 숫자를 부르고 눌러 넣으면 업·다운을 알려 줘요. 숨은 숫자를 부른 사람이 걸려요.</p></div>`;
    seg($('#u-max', root), (v) => (st.max = +v));
    $('#u-go', root).onclick = () => {
      store.set('pan.updown', st);
      log('play:updown');
      play();
    };
  }
  function play() {
    const ans = 1 + rand(st.max);
    let lo = 1;
    let hi = st.max;
    let tries = 0;
    let last = '';
    const paint = () => {
      root.innerHTML = `<div class="panel" style="text-align:center"><small class="muted">남은 범위</small><div class="ud-range"><b>${lo}</b><span>~</span><b>${hi}</b></div>
        <div class="ud-say ${last === '업' ? 'up' : last === '다운' ? 'down' : ''}">${last ? `${last}!` : '숫자를 불러요'}</div>
        <form id="u-f" class="row" style="margin-top:12px"><input class="inp" id="u-n" type="number" inputmode="numeric" min="${lo}" max="${hi}" placeholder="${lo}~${hi}" autocomplete="off" style="font-size:22px;text-align:center"><button class="btn coral" style="flex:0 0 96px">확인</button></form>
        <p class="hint">${tries}번 불렀어요.</p></div>`;
      const inp = $('#u-n', root);
      inp.focus();
      $('#u-f', root).onsubmit = (e) => {
        e.preventDefault();
        const n = +inp.value;
        if (!Number.isInteger(n) || n < lo || n > hi) return toast(`${lo}부터 ${hi} 사이 숫자를 넣어 주세요.`);
        tries++;
        if (n === ans) {
          buzz([80, 40, 160]);
          fanfare();
          root.innerHTML = `<div class="panel result-big bad"><small>숨은 숫자</small><strong>${ans}</strong><p style="font-weight:800">${tries}번째에 걸렸어요. 방금 부른 사람이 벌칙!</p><div class="btn-row"><button class="btn coral big" id="u-again">한 판 더</button>${penBtn}<button class="btn" id="u-set">설정</button></div></div>`;
          $('#u-again', root).onclick = play;
          $('#u-set', root).onclick = setup;
          return;
        }
        if (n < ans) {
          lo = n + 1;
          last = '업';
          beep(880, 120);
        } else {
          hi = n - 1;
          last = '다운';
          beep(440, 120);
        }
        buzz(30);
        paint();
      };
    };
    keepAwake();
    paint();
  }
  setup();
}

// ───────── 참참참 ─────────
function cham() {
  const root = P();
  let st = store.get('pan.cham', { four: false });
  const DIR = [['←', '왼쪽'], ['→', '오른쪽'], ['↑', '위'], ['↓', '아래']];
  let round = 0;
  function setup() {
    root.innerHTML = `<div class="panel"><label class="switch"><span>위·아래도 넣기<small>방향이 네 가지가 돼서 덜 걸려요</small></span><input type="checkbox" id="c-four" ${st.four ? 'checked' : ''}></label>
      <button class="btn coral big" id="c-go" style="margin-top:14px">${round ? '다음 판' : '시작'} — 참참참!</button><p class="hint">모두 화면을 정면으로 보다가 세 번째 “참!”에 고개를 돌려요. 화살표와 같은 쪽을 본 사람이 걸려요.${round ? ` 지금까지 ${round}판.` : ''}</p></div>`;
    $('#c-four', root).onchange = (e) => (st.four = e.target.checked);
    $('#c-go', root).onclick = go;
  }
  function go() {
    store.set('pan.cham', st);
    keepAwake();
    if (!round) log('play:cham');
    let i = 0;
    root.innerHTML = `<div class="panel" style="text-align:center;min-height:360px;display:grid;place-items:center"><div class="big-word" id="c-w">참</div></div>`;
    beep(660, 110);
    const iv = setInterval(() => {
      i++;
      if (i < 3) {
        $('#c-w', root).textContent = i === 2 ? '참!' : '참';
        beep(i === 2 ? 990 : 660, 110);
        if (i < 2) return;
      }
      clearInterval(iv);
      setTimeout(() => {
        const d = DIR[rand(st.four ? 4 : 2)];
        round++;
        buzz(60);
        root.innerHTML = `<div class="panel result-big"><div class="cham-arrow">${d[0]}</div><strong>${d[1]}</strong><p style="font-weight:800">화살표와 같은 쪽을 본 사람이 걸렸어요</p><div class="btn-row"><button class="btn coral big" id="c-next">다음 판</button>${penBtn}<button class="btn" id="c-set">설정</button></div></div>`;
        $('#c-next', root).onclick = go;
        $('#c-set', root).onclick = setup;
      }, 260);
    }, 620);
  }
  setup();
}

// ───────── 하이 로우 ─────────
function highlow() {
  const root = P();
  const SUITS = ['♠', '♥', '◆', '♣'];
  const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  let deck = [];
  const draw = () => {
    if (!deck.length) deck = shuffle(Array.from({ length: 52 }, (_, i) => [1 + (i % 13), SUITS[Math.floor(i / 13)]]));
    return deck.pop();
  };
  let cur = draw();
  let streak = 0;
  let best = 0;
  const card = (c, cls = '') => `<div class="pcard ${c[1] === '♥' || c[1] === '◆' ? 'red' : ''} ${cls}"><b>${RANK[c[0]]}</b><i>${c[1]}</i></div>`;
  function paint(msg = '') {
    root.innerHTML = `<div class="panel" style="text-align:center"><div class="kv"><span>연속 성공</span><b>${streak}번 <small class="muted">· 최고 ${best}번</small></b></div>
      <div class="pcards">${card(cur)}<div class="pcard back">?</div></div>
      <p style="font-weight:800;min-height:24px">${msg || '다음 카드는 더 높을까요, 낮을까요?'}</p>
      <div class="btn-row"><button class="btn coral big" data-g="1" style="flex:1">높다 ▲</button><button class="btn dark big" data-g="-1" style="flex:1">낮다 ▼</button></div>
      <p class="hint">A는 1, J·Q·K는 11·12·13이에요. 같은 숫자가 나오면 다시 골라요. 맞히면 폰을 옆 사람에게 넘겨요.</p></div>`;
    $$('[data-g]', root).forEach((b) => (b.onclick = () => guess(+b.dataset.g)));
  }
  function guess(g) {
    const next = draw();
    const diff = Math.sign(next[0] - cur[0]);
    const prev = cur;
    cur = next;
    if (diff === 0) {
      beep(520, 100);
      return paint(`${RANK[prev[0]]} 다음에 또 ${RANK[next[0]]}! 무승부라 다시 골라요.`);
    }
    if (diff === g) {
      streak++;
      best = Math.max(best, streak);
      beep(880, 100);
      buzz(20);
      return paint(`맞혔어요! ${RANK[prev[0]]} → ${RANK[next[0]]}. 폰을 옆으로 넘겨요.`);
    }
    buzz([80, 40, 160]);
    beep(200, 300, 'square', 0.08);
    const lost = streak;
    streak = 0;
    root.innerHTML = `<div class="panel result-big bad"><div class="pcards">${card(prev)}${card(next, 'pop')}</div><strong>틀렸어요</strong><p style="font-weight:800">${lost ? `${lost}번 이어 오던 기록이 끊겼어요. ` : ''}지금 폰을 든 사람이 벌칙!</p><div class="btn-row"><button class="btn coral big" id="h-go">이어서 하기</button>${penBtn}</div></div>`;
    $('#h-go', root).onclick = () => paint();
  }
  log('play:highlow');
  paint();
}

// ───────── 주제 폭탄 ─────────
function topicBomb() {
  const d = pageData();
  const root = P();
  const next = bag(d.topics);
  let round = 0;
  function ready() {
    root.innerHTML = `<div class="panel" style="text-align:center"><div class="tbomb">💣</div><button class="btn coral big" id="b-go">${round ? '새 주제로 다시' : '폭탄에 불 붙이기'}</button>
      <p class="hint">주제에 맞는 말을 하나 하고 폰을 옆으로 넘겨요. 이미 나온 말은 안 돼요. 폭탄은 10~40초 사이 아무 때나 터져요.</p></div>`;
    $('#b-go', root).onclick = go;
  }
  function go() {
    keepAwake();
    if (!round) log('play:topic-bomb');
    round++;
    const topic = next();
    const ms = 10000 + rand(30000);
    const t0 = performance.now();
    root.innerHTML = `<div class="panel bomb-on" style="text-align:center"><small class="muted">주제</small><div class="bomb-topic">${esc(topic)}</div><div class="tbomb tick">💣</div><p style="font-weight:800">말하고 바로 옆으로!</p></div>`;
    const panel = root.firstElementChild;
    const tick = () => {
      if (!document.body.contains(panel)) return;
      const left = ms - (performance.now() - t0);
      if (left <= 0) return boom(topic);
      beep(500 + rand(300), 40, 'square', 0.04);
      setTimeout(tick, 250 + rand(500));
    };
    tick();
  }
  function boom(topic) {
    buzz([200, 80, 300]);
    beep(90, 700, 'sawtooth', 0.2);
    root.innerHTML = `<div class="panel result-big bad boom"><div class="tbomb">💥</div><strong>펑!</strong><p style="font-weight:800">지금 폰을 들고 있는 사람이 걸렸어요</p><p class="muted">주제: ${esc(topic)}</p><div class="btn-row"><button class="btn coral big" id="b-again">새 주제로 다시</button>${penBtn}</div></div>`;
    $('#b-again', root).onclick = go;
  }
  ready();
}

// ───────── 5초 게임 ─────────
function fiveSec() {
  const d = pageData();
  const root = P();
  const next = bag(d.topics);
  let st = store.get('pan.five', { sec: 5 });
  let ok = 0;
  let fail = 0;
  let turn = 0;
  function ready() {
    root.innerHTML = `<div class="panel"><div class="kv"><span>제한 시간</span><div class="seg" id="f-sec" style="width:170px"><button data-v="5" aria-pressed="${st.sec === 5}">5초</button><button data-v="7" aria-pressed="${st.sec === 7}">7초</button></div></div>
      <div class="kv"><span>지금까지</span><b>성공 ${ok} · 실패 ${fail}</b></div>
      <button class="btn coral big" id="f-go" style="margin-top:14px">${turn + 1}번째 도전 — 주제 보기</button><p class="hint">주제가 나오자마자 ${st.sec}초가 흘러요. 세 가지를 큰 소리로 말해요. 판정은 나머지 사람들이 해요.</p></div>`;
    seg($('#f-sec', root), (v) => {
      st.sec = +v;
      store.set('pan.five', st);
    });
    $('#f-go', root).onclick = go;
  }
  function go() {
    keepAwake();
    if (!turn) log('play:five-sec');
    turn++;
    const topic = next();
    const total = st.sec * 1000;
    const t0 = performance.now();
    root.innerHTML = `<div class="panel" style="text-align:center"><small class="muted">세 가지를 말해요</small><div class="five-topic">${esc(topic)}</div><div class="five-num" id="f-n">${st.sec}</div><div class="timer-bar"><i id="f-bar" style="transform-origin:left"></i></div></div>`;
    let lastS = st.sec;
    const loop = () => {
      const bar = $('#f-bar', root);
      if (!bar) return;
      const left = Math.max(0, total - (performance.now() - t0));
      bar.style.transform = `scaleX(${left / total})`;
      const s = Math.ceil(left / 1000);
      if (s !== lastS) {
        lastS = s;
        $('#f-n', root).textContent = s;
        if (s > 0) beep(660, 60);
      }
      if (left <= 0) {
        beep(220, 400);
        buzz([120, 60, 120]);
        root.innerHTML = `<div class="panel result-big"><small>시간 끝!</small><strong style="font-size:clamp(24px,7vw,34px)">${esc(topic)} 세 가지</strong><p style="font-weight:800">다 말했나요?</p><div class="btn-row"><button class="btn coral big" id="f-ok" style="flex:1">성공</button><button class="btn dark big" id="f-no" style="flex:1">실패</button></div></div>`;
        $('#f-ok', root).onclick = () => {
          ok++;
          ready();
        };
        $('#f-no', root).onclick = () => {
          fail++;
          ready();
        };
        return;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  ready();
}

// ───────── 구령 게임 공통(청기 백기, 가라사대) ─────────
function caller({ key, slug, intro, make, startLabel }) {
  const root = P();
  let st = store.get(`pan.${key}`, { sp: 'mid' });
  const SPEED = { slow: 3400, mid: 2500, fast: 1800 };
  let timer = 0;
  function setup() {
    clearTimeout(timer);
    root.innerHTML = `<div class="panel"><div class="kv"><span>빠르기</span></div><div class="seg" id="k-sp">${[['slow', '느리게'], ['mid', '보통'], ['fast', '빠르게']].map(([v, l]) => `<button data-v="${v}" aria-pressed="${st.sp === v}">${l}</button>`).join('')}</div>
      <button class="btn coral big" id="k-go" style="margin-top:14px">${startLabel}</button><p class="hint">${intro}</p></div>`;
    seg($('#k-sp', root), (v) => (st.sp = v));
    $('#k-go', root).onclick = () => {
      store.set(`pan.${key}`, st);
      log(`play:${slug}`);
      keepAwake();
      run();
    };
  }
  function run() {
    const gen = make();
    let gap = SPEED[st.sp];
    let n = 0;
    root.innerHTML = `<div class="panel caller"><small class="muted" id="k-n">준비…</small><div class="call-text" id="k-t">3</div><div class="call-sub" id="k-s"></div><div class="btn-row" style="justify-content:center"><button class="btn" id="k-stop">멈추기</button></div></div>`;
    $('#k-stop', root).onclick = setup;
    const step = () => {
      const t = $('#k-t', root);
      if (!t) return;
      const c = gen();
      n++;
      $('#k-n', root).textContent = `${n}번째`;
      t.innerHTML = c.html;
      t.classList.remove('pop');
      void t.offsetWidth;
      t.classList.add('pop');
      $('#k-s', root).innerHTML = '';
      beep(c.tone || 700, 70);
      timer = setTimeout(() => {
        const s = $('#k-s', root);
        if (s) s.innerHTML = c.answer;
      }, gap * 0.55);
      gap = Math.max(1100, gap * 0.97);
      timer = setTimeout(step, gap);
    };
    let c = 3;
    const cd = setInterval(() => {
      c--;
      const t = $('#k-t', root);
      if (!t) return clearInterval(cd);
      if (c > 0) {
        t.textContent = c;
        beep(520, 60);
      } else {
        clearInterval(cd);
        step();
      }
    }, 700);
  }
  setup();
}
function blueWhite() {
  caller({
    key: 'bw', slug: 'blue-white', startLabel: '구령 시작',
    intro: '오른손이 청기, 왼손이 백기예요. 두 손을 내린 채 시작해서 구령대로 움직여요. 구령 아래에 조금 뒤 정답 자세가 나오니 그걸로 판정해요.',
    make() {
      const s = { b: false, w: false };
      const nm = { b: '<span class="bw b">청기</span>', w: '<span class="bw w">백기</span>' };
      const act = (up) => (up ? '올려' : '내려');
      return () => {
        const o = [];
        for (const k of ['b', 'w']) {
          const x = k === 'b' ? 'w' : 'b';
          o.push({ t: `${nm[k]} ${act(!s[k])}`, a: { [k]: !s[k] } });
          o.push({ t: `${nm[k]} ${act(!s[k])}`, a: { [k]: !s[k] } });
          o.push({ t: `${nm[x]} ${s[x] ? '내리지' : '올리지'} 말고<br>${nm[k]} ${act(!s[k])}`, a: { [k]: !s[k] } });
        }
        o.push(s.b === s.w ? { t: `둘 다 ${act(!s.b)}`, a: { b: !s.b, w: !s.w } } : { t: `${nm.b} ${s.b ? '내리고' : '올리고'}<br>${nm.w} ${act(!s.w)}`, a: { b: !s.b, w: !s.w } });
        o.push({ t: `${nm.b} ${s.b ? '내리지' : '올리지'} 마`, a: {} });
        o.push({ t: `${nm.w} ${s.w ? '내리지' : '올리지'} 마`, a: {} });
        const c = pick(o);
        Object.assign(s, c.a);
        return { html: c.t, answer: `정답 자세 · 청기 <b>${s.b ? '↑ 올림' : '↓ 내림'}</b> · 백기 <b>${s.w ? '↑ 올림' : '↓ 내림'}</b>` };
      };
    },
  });
}
function simonSays() {
  const d = pageData();
  caller({
    key: 'simon', slug: 'simon-says', startLabel: '명령 시작',
    intro: '“가라사대”가 붙은 명령만 따라 해요. 붙지 않았는데 움직이면 탈락! 명령 아래에 조금 뒤 ‘따라 해요’ 또는 ‘가만히’가 나오니 그걸로 판정해요.',
    make() {
      const next = bag(d.cmds);
      let last = null;
      return () => {
        // 가끔은 방금 명령을 ‘가라사대’만 떼거나 붙여서 다시 낸다(가장 잘 속는 수)
        const again = last && rand(5) === 0;
        const cmd = again ? last.cmd : next();
        const say = again ? !last.say : rand(100) < 66;
        last = { cmd, say };
        return { html: `${say ? '<span class="says">가라사대</span><br>' : ''}${esc(cmd)}`, answer: say ? '<b class="ok">따라 해요</b>' : '<b class="no">가만히! 움직이면 탈락</b>', tone: say ? 760 : 620 };
      };
    },
  });
}

// ───────── 짝짓기 ─────────
function gather() {
  const d = pageData();
  const root = P();
  let st = store.get('pan.gather', { n: 20, mode: 'num' });
  const cond = bag(d.conds);
  let lastN = 0;
  function setup() {
    root.innerHTML = `<div class="panel"><div class="kv"><span>전체 인원</span><span class="mini-step" id="g-n"></span></div>
      <div class="seg" id="g-mode" style="margin-top:10px"><button data-v="num" aria-pressed="${st.mode === 'num'}">숫자로 모이기</button><button data-v="cond" aria-pressed="${st.mode === 'cond'}">조건으로 모이기</button></div>
      <button class="btn coral big" id="g-go" style="margin-top:14px">부르기!</button><p class="hint">${st.mode === 'num' ? '다 같이 걷다가 숫자가 나오면 그 인원수대로 모여 앉아요. 남은 사람이 탈락이에요.' : '조건이 나오면 같은 사람끼리 찾아 모여요. 탈락 없이 서로 알아 가는 모드예요.'}</p></div>`;
    stepper(root, '#g-n', () => st.n, (v) => (st.n = v), 6, 300);
    seg($('#g-mode', root), (v) => {
      st.mode = v;
      setup();
    });
    $('#g-go', root).onclick = () => {
      store.set('pan.gather', st);
      if (!lastN) log('play:gather');
      call();
    };
  }
  function call() {
    keepAwake();
    buzz(80);
    fanfare();
    let html;
    if (st.mode === 'num') {
      const top = Math.max(2, Math.min(9, Math.floor(st.n / 2)));
      let n = 2 + rand(top - 1);
      if (n === lastN && top > 2) n = n === top ? n - 1 : n + 1;
      lastN = n;
      const rest = st.n % n;
      html = `<div class="big-word" style="color:var(--coral)">${n}명!</div><p style="font-weight:800">${n}명씩 모여 앉아요${rest ? ` · ${rest}명이 남아요` : ' · 딱 맞아떨어져요'}</p>`;
    } else {
      lastN = -1;
      html = `<div class="call-text" style="font-size:clamp(28px,8vw,44px)">${esc(cond())}</div><p style="font-weight:800">찾아서 모여요!</p>`;
    }
    root.innerHTML = `<div class="panel result-big">${html}<div class="btn-row"><button class="btn coral big" id="g-next">다음 부르기</button><button class="btn" id="g-set">설정</button></div></div>`;
    $('#g-next', root).onclick = call;
    $('#g-set', root).onclick = setup;
  }
  setup();
}

// ───────── 절대음감 ─────────
function pitch() {
  const d = pageData();
  const root = P();
  const next = bag(d.words);
  let word = '';
  let i = 0;
  let n = 0;
  function paint() {
    const ch = Array.from(word);
    root.innerHTML = `<div class="panel" style="text-align:center"><small class="muted">${i + 1}번째 글자를 세게!</small>
      <div class="pitch">${ch.map((c, k) => `<span class="${k === i ? 'on' : ''}">${esc(c)}</span>`).join('')}</div>
      <div class="btn-row"><button class="btn coral big" id="p-ok" style="flex:1">${i < ch.length - 1 ? '성공 — 다음 글자' : '끝까지 성공!'}</button><button class="btn dark big" id="p-no" style="flex:0 0 110px">틀렸어요</button></div>
      <p class="hint">노란 글자만 높고 세게, 나머지는 낮게 읽어요. 성공하면 폰을 옆 사람에게 넘겨요.</p></div>`;
    $('#p-ok', root).onclick = () => {
      beep(600 + i * 60, 90);
      if (i < ch.length - 1) {
        i++;
        paint();
      } else {
        fanfare();
        fresh('모두 성공! 다음 제시어는 더 어려울지도 몰라요.');
      }
    };
    $('#p-no', root).onclick = () => {
      buzz([80, 40, 160]);
      root.innerHTML = `<div class="panel result-big bad"><strong>걸렸어요</strong><p style="font-weight:800">방금 읽은 사람이 벌칙!</p><div class="btn-row"><button class="btn coral big" id="p-new">새 제시어</button>${penBtn}</div></div>`;
      $('#p-new', root).onclick = () => fresh();
    };
  }
  function fresh(msg) {
    if (!n) log('play:pitch');
    n++;
    word = next();
    i = 0;
    paint();
    if (msg) toast(msg);
  }
  root.innerHTML = `<div class="panel"><button class="btn coral big" id="p-go">제시어 뽑기</button><p class="hint">첫 사람은 첫 글자를, 다음 사람은 둘째 글자를 세게 올려 읽어요. 예: <b>간</b>장공장장 → 간<b>장</b>공장장 → 간장<b>공</b>장장</p></div>`;
  $('#p-go', root).onclick = () => {
    keepAwake();
    fresh();
  };
}

// ───────── 묶음 퀴즈(속담, 수도, 이모지) ─────────
function packQuiz() {
  const d = pageData();
  const root = P();
  let st = store.get(`pan.pq.${d.slug}`, { pack: 'mix' });
  let next = null;
  let n = 0;
  let got = 0;
  function setup() {
    root.innerHTML = `<div class="panel"><div class="kv"><span>묶음</span></div><div class="chips" id="q-pack">${d.packs.map(([v, l]) => `<button class="chip" data-v="${v}" aria-pressed="${st.pack === v}">${esc(l)}</button>`).join('')}</div>
      <button class="btn coral big" id="q-go" style="margin-top:14px">시작</button><p class="hint">${esc(d.hint)}</p></div>`;
    $('#q-pack', root).onclick = (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      st.pack = b.dataset.v;
      $$('[data-v]', root).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    };
    $('#q-go', root).onclick = () => {
      store.set(`pan.pq.${d.slug}`, st);
      next = bag(d.items.filter((x) => st.pack === 'mix' || x[2] === st.pack));
      n = 0;
      got = 0;
      log(`play:${d.slug}`);
      show();
    };
  }
  function show() {
    const q = next();
    n++;
    keepAwake();
    root.innerHTML = `<div class="deck-card" style="min-height:260px"><div class="dtop"><span>${n}번 문제</span><span>맞힌 문제 ${got}</span></div><div class="dtext ${d.big ? 'emoji' : ''}" style="font-size:${d.big ? 'clamp(44px,14vw,84px)' : 'clamp(24px,7vw,38px)'}">${esc(q[0])}${d.tail ? `<span class="q-tail">${esc(d.tail)}</span>` : ''}</div></div>
      <div class="deck-acts"><button class="btn coral wide" id="q-show">정답 보기</button></div><div id="q-ans"></div>`;
    $('#q-show', root).onclick = () => {
      buzz(40);
      beep(784, 150);
      $('#q-show', root).disabled = true;
      $('#q-ans', root).innerHTML = `<div class="panel result-big"><small>정답</small><strong style="font-size:clamp(24px,7.4vw,38px)">${esc(q[1])}</strong><div class="btn-row"><button class="btn coral big" id="q-hit" style="flex:1">맞힌 사람 있음</button><button class="btn big" id="q-miss" style="flex:1">아무도 못 맞힘</button></div><div class="btn-row"><button class="btn" id="q-set">묶음 바꾸기</button></div></div>`;
      $('#q-hit', root).onclick = () => {
        got++;
        show();
      };
      $('#q-miss', root).onclick = show;
      $('#q-set', root).onclick = setup;
      $('#q-ans', root).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  }
  setup();
}

// ───────── 비밀 미션 ─────────
function secretMission() {
  const d = pageData();
  const root = P();
  let st = store.get('pan.secret', { n: 5 });
  function setup() {
    root.innerHTML = `<div class="panel"><div class="kv"><span>참가자 수</span><span class="mini-step" id="s-n"></span></div>
      <button class="btn coral big" id="s-go" style="margin-top:14px">미션 나눠 받기</button><p class="hint">폰을 한 사람씩 돌려 가며 자기 미션을 몰래 확인해요. 모임이 끝날 때까지 들키지 않고 해내면 성공이에요.</p></div>`;
    stepper(root, '#s-n', () => st.n, (v) => (st.n = v), 3, 20);
    $('#s-go', root).onclick = () => {
      store.set('pan.secret', st);
      log('play:secret-mission');
      deal();
    };
  }
  function deal() {
    const pool = shuffle(d.missions.slice());
    let i = 0;
    const turn = () => {
      if (i >= st.n) return end();
      let mission = pool.pop();
      let swapped = false;
      const paint = () => {
        root.innerHTML = `<div class="pass"><span class="who">${i + 1} / ${st.n}</span><b style="font-size:28px">${i + 1}번째 사람 차례예요</b><div class="hold" id="hold">이 칸을 꾹 누르고 있는 동안만 미션이 보여요</div>
          <div class="btn-row" style="justify-content:center"><button class="btn big" id="ok" disabled>확인했어요, 다음 사람</button>${swapped ? '' : '<button class="btn" id="swap" disabled>다른 미션으로(한 번)</button>'}</div></div>`;
        holdReveal($('#hold', root), `<span style="font-size:clamp(20px,5.6vw,28px);line-height:1.4;padding:10px">${esc(mission)}</span>`, () => {
          $('#ok', root).disabled = false;
          const sw = $('#swap', root);
          if (sw) sw.disabled = false;
        });
        $('#ok', root).onclick = () => {
          i++;
          turn();
        };
        const sw = $('#swap', root);
        if (sw) sw.onclick = () => {
          swapped = true;
          mission = pool.pop();
          paint();
        };
      };
      keepAwake();
      paint();
    };
    turn();
  }
  function end() {
    root.innerHTML = `<div class="panel result-big"><small>미션 배부 끝</small><strong style="font-size:clamp(24px,7vw,34px)">이제 평소처럼 놀아요</strong><p>수상한 행동을 보면 “미션이지?” 하고 지목해요. 미션 내용을 맞히면 그 사람은 실패예요.</p><p class="muted">모임이 끝날 때 한 명씩 자기 미션과 성공 여부를 밝혀요.</p><div class="btn-row"><button class="btn coral" id="s-again">새로 나눠 받기</button></div></div>`;
    $('#s-again', root).onclick = setup;
  }
  setup();
}

// ───────── 집 안 보물찾기 ─────────
function treasure() {
  const d = pageData();
  const root = P();
  let st = store.get('pan.treasure', { names: '', n: 3, rounds: 10 });
  function setup() {
    root.innerHTML = `<div class="panel"><label><b>참가자</b><textarea class="ta" id="t-names" rows="3" placeholder="이름을 한 줄에 하나씩. 비워 두면 번호로 해요." style="min-height:84px">${esc(st.names)}</textarea></label>
      <div class="kv" style="margin-top:8px"><span>인원(이름을 안 적었을 때)</span><span class="mini-step" id="t-n"></span></div>
      <button class="btn coral big" id="t-go" style="margin-top:14px">찾아오기 시작</button><p class="hint">열 번을 해요. 깨지는 물건이나 날카로운 물건은 가져오지 않기로 먼저 약속해요. 뛰지 말고 걷기!</p></div>`;
    stepper(root, '#t-n', () => st.n, (v) => (st.n = v), 2, 6);
    $('#t-go', root).onclick = () => {
      st.names = $('#t-names', root).value;
      store.set('pan.treasure', st);
      log('play:treasure');
      play(nameList(st.names, st.n).slice(0, 6));
    };
  }
  function play(names) {
    const next = bag(d.items);
    const score = names.map(() => 0);
    let r = 0;
    const round = () => {
      if (r >= st.rounds) return end();
      r++;
      keepAwake();
      const item = next();
      beep(880, 140);
      buzz(40);
      root.innerHTML = `<div class="panel" style="text-align:center"><small class="muted">${r} / ${st.rounds} · 찾아와요!</small><div class="five-topic" style="color:var(--coral)">${esc(item)}</div>
        <p style="font-weight:800;margin:10px 0 6px">가장 먼저 가져온 사람은?</p><div class="tre-btns">${names.map((n, i) => `<button class="btn big" data-w="${i}">${esc(n)} <small>${score[i]}점</small></button>`).join('')}</div>
        <div class="btn-row" style="justify-content:center"><button class="btn" id="t-skip">집에 없어요, 다음</button></div></div>`;
      $$('[data-w]', root).forEach((b) => (b.onclick = () => {
        score[+b.dataset.w]++;
        round();
      }));
      $('#t-skip', root).onclick = () => {
        r--;
        round();
      };
    };
    const end = () => {
      fanfare();
      const rank = names.map((n, i) => [n, score[i]]).sort((a, b) => b[1] - a[1]);
      root.innerHTML = `<div class="panel result-big"><small>보물찾기 결과</small><strong>${esc(rank[0][0])} 우승!</strong><ol class="list-out" style="text-align:left;margin-top:10px">${rank.map(([n, s], i) => `<li><span class="num">${i + 1}</span>${esc(n)} <b style="margin-left:auto">${s}점</b></li>`).join('')}</ol><p class="muted" style="margin-top:10px">가져온 물건은 제자리에 돌려놓아요.</p><div class="btn-row"><button class="btn coral big" id="t-again">한 판 더</button><button class="btn" id="t-set">설정</button></div></div>`;
      $('#t-again', root).onclick = () => play(names);
      $('#t-set', root).onclick = setup;
    };
    round();
  }
  setup();
}

// ───────── 둘이서 판 게임(오목, 사목, 틱택토) ─────────
function boardGame(kind) {
  const root = P();
  const CFG = {
    omok: { rows: 13, cols: 13, need: 5, names: ['검은 돌', '흰 돌'], slug: 'omok' },
    connect4: { rows: 6, cols: 7, need: 4, names: ['검정', '노랑'], slug: 'connect4' },
    tictactoe: { rows: 3, cols: 3, need: 3, names: ['O', 'X'], slug: 'tictactoe' },
  }[kind];
  const { rows, cols, need, names } = CFG;
  const wins = [0, 0];
  let first = 0;
  let grid;
  let turn;
  let hist;
  let over;
  let line;
  let logged = false;
  function reset() {
    grid = new Array(rows * cols).fill(0);
    turn = first;
    hist = [];
    over = false;
    line = null;
    paint();
  }
  function cellHtml(i) {
    const v = grid[i];
    const on = line && line.includes(i) ? ' win' : '';
    const lastCls = hist.length && hist[hist.length - 1] === i ? ' last' : '';
    if (kind === 'tictactoe') return `<button class="bg-cell${on}" data-i="${i}">${v ? `<b class="p${v}">${v === 1 ? 'O' : 'X'}</b>` : ''}</button>`;
    return `<button class="bg-cell${on}${lastCls}" data-i="${i}" aria-label="${Math.floor(i / cols) + 1}행 ${(i % cols) + 1}열">${v ? `<i class="st p${v}"></i>` : ''}</button>`;
  }
  function paint(msg = '') {
    const full = grid.every(Boolean);
    const state = over ? (line ? `${names[turn]} 승리!` : '무승부') : `${names[turn]} 차례`;
    root.innerHTML = `<div class="bg-wrap ${kind}"><div class="bg-top"><span class="bg-score"><i class="st p1"></i>${wins[0]}</span><b class="bg-state p${over && !line ? 0 : turn + 1}">${state}</b><span class="bg-score">${wins[1]}<i class="st p2"></i></span></div>
      <div class="bg-board" style="--cols:${cols};--rows:${rows}">${grid.map((_, i) => cellHtml(i)).join('')}</div>
      <div class="btn-row" style="justify-content:center">${over ? '<button class="btn coral big" id="bg-new">다음 판</button>' : `<button class="btn" id="bg-undo" ${hist.length ? '' : 'disabled'}>한 수 무르기</button><button class="btn" id="bg-new">새 판</button>`}${over ? penBtn : ''}</div>
      <p class="hint">${msg || (kind === 'omok' ? '번갈아 눌러 돌을 놓아요. 다섯 개를 먼저 이으면 이겨요.' : kind === 'connect4' ? '줄을 누르면 돌이 아래로 떨어져요. 네 개를 먼저 이으면 이겨요.' : '한 줄 세 개를 먼저 만들면 이겨요. 진 사람이 다음 판을 먼저 둬요.')}</p></div>`;
    $('.bg-board', root).onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (b && !over) put(+b.dataset.i);
    };
    $('#bg-new', root).onclick = () => {
      if (over && line) first = 1 - turn; // 진 사람이 먼저
      else if (over) first = 1 - first;
      reset();
    };
    const u = $('#bg-undo', root);
    if (u) u.onclick = () => {
      const i = hist.pop();
      if (i == null) return;
      grid[i] = 0;
      turn = 1 - turn;
      paint();
    };
    void full;
  }
  function put(i) {
    if (kind === 'connect4') {
      const c = i % cols;
      let r = rows - 1;
      while (r >= 0 && grid[r * cols + c]) r--;
      if (r < 0) return toast('이 줄은 꽉 찼어요.');
      i = r * cols + c;
    } else if (grid[i]) return;
    if (!logged) {
      logged = true;
      log(`play:${CFG.slug}`);
      keepAwake();
    }
    grid[i] = turn + 1;
    hist.push(i);
    buzz(12);
    beep(turn ? 520 : 660, 50);
    line = winLine(grid, rows, cols, Math.floor(i / cols), i % cols, need);
    if (line) {
      over = true;
      wins[turn]++;
      fanfare();
      return paint();
    }
    if (grid.every(Boolean)) {
      over = true;
      return paint();
    }
    turn = 1 - turn;
    paint();
  }
  reset();
}

// ───────── 반응속도 대결 ─────────
function duel() {
  const root = P();
  let st = store.get('pan.duel', { n: 2, goal: 5 });
  const COL = ['#2445ec', '#ffe24a', '#f88a72', '#15171b'];
  const NAME = ['파랑', '노랑', '살구', '검정'];
  function setup() {
    root.innerHTML = `<div class="panel"><div class="kv"><span>인원</span><div class="seg" id="d-n" style="width:190px">${[2, 3, 4].map((n) => `<button data-v="${n}" aria-pressed="${st.n === n}">${n}명</button>`).join('')}</div></div>
      <div class="kv"><span>승리 점수</span><div class="seg" id="d-g" style="width:190px">${[3, 5, 7].map((n) => `<button data-v="${n}" aria-pressed="${st.goal === n}">${n}점</button>`).join('')}</div></div>
      <button class="btn coral big" id="d-go" style="margin-top:14px">대결 시작</button><p class="hint">폰을 가운데 눕혀 두고 각자 자기 색 칸을 맡아요. 화면 가운데가 초록으로 바뀌는 순간 자기 칸을 터치! 미리 누르면 1점을 잃어요.</p></div>`;
    seg($('#d-n', root), (v) => (st.n = +v));
    seg($('#d-g', root), (v) => (st.goal = +v));
    $('#d-go', root).onclick = () => {
      store.set('pan.duel', st);
      log('play:duel');
      keepAwake();
      play();
    };
  }
  function play() {
    const score = new Array(st.n).fill(0);
    let state = 'idle';
    let timer = 0;
    root.innerHTML = `<div class="duel n${st.n}">${score.map((_, i) => `<button class="dz" data-p="${i}" style="background:${COL[i]};color:${i === 1 ? '#15171b' : '#fff'}"><b>${NAME[i]}</b><span id="dz-${i}">0</span></button>`).join('')}<div class="duel-mid" id="d-mid">준비</div></div>`;
    const mid = $('#d-mid', root);
    const arm = () => {
      if (!document.body.contains(mid)) return;
      state = 'wait';
      mid.className = 'duel-mid wait';
      mid.textContent = '기다려요…';
      timer = setTimeout(() => {
        state = 'go';
        mid.className = 'duel-mid go';
        mid.textContent = '지금!';
        beep(990, 120);
      }, 1800 + rand(3400));
    };
    const show = () => score.forEach((s, i) => ($(`#dz-${i}`, root).textContent = s));
    const after = (text) => {
      state = 'idle';
      mid.className = 'duel-mid';
      mid.textContent = text;
      show();
      const w = score.findIndex((s) => s >= st.goal);
      if (w >= 0) {
        fanfare();
        return setTimeout(() => {
          const rank = score.map((s, i) => [NAME[i], s]).sort((a, b) => b[1] - a[1]);
          root.innerHTML = `<div class="panel result-big"><small>반응속도 대결</small><strong>${NAME[w]} 승리!</strong><p>${rank.map(([n, s]) => `${n} ${s}점`).join(' · ')}</p><div class="btn-row"><button class="btn coral big" id="d-again">한 판 더</button>${penBtn}<button class="btn" id="d-set">설정</button></div></div>`;
          $('#d-again', root).onclick = play;
          $('#d-set', root).onclick = setup;
        }, 900);
      }
      timer = setTimeout(arm, 1300);
    };
    $$('.dz', root).forEach((z) => z.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const p = +z.dataset.p;
      if (state === 'wait') {
        clearTimeout(timer);
        score[p] = Math.max(0, score[p] - 1);
        buzz([60, 40, 60]);
        beep(200, 200, 'square', 0.06);
        after(`${NAME[p]} 반칙! −1점`);
      } else if (state === 'go') {
        score[p]++;
        buzz(30);
        after(`${NAME[p]} +1점`);
      }
    }));
    timer = setTimeout(arm, 900);
  }
  setup();
}

// ───────── 연타 줄다리기 ─────────
function tapWar() {
  const root = P();
  const GOAL = 30;
  const wins = [0, 0];
  function ready() {
    root.innerHTML = `<div class="panel"><div class="kv"><span>지금까지</span><b>위쪽 ${wins[0]}승 · 아래쪽 ${wins[1]}승</b></div><button class="btn coral big" id="w-go" style="margin-top:8px">줄다리기 시작</button><p class="hint">폰을 사이에 두고 마주 앉아요. 3, 2, 1 뒤에 자기 쪽 화면을 빠르게 연타해서 가운데 매듭을 내 쪽 끝까지 끌어와요. 30초가 지나면 더 많이 끌어온 쪽이 이겨요.</p></div>`;
    $('#w-go', root).onclick = () => {
      if (!wins[0] && !wins[1]) log('play:tap-war');
      keepAwake();
      play();
    };
  }
  function play() {
    let pos = 0; // 음수면 위쪽이 이기는 중
    let on = false;
    root.innerHTML = `<div class="tapwar"><button class="tw top" data-s="-1"><b>여기를 연타!</b></button><div class="tw-rope"><i id="tw-knot"></i><span id="tw-cd">3</span></div><button class="tw bot" data-s="1"><b>여기를 연타!</b></button></div>`;
    const knot = $('#tw-knot', root);
    const span = $('.tapwar', root).clientHeight / 2 - 28;
    const cd = $('#tw-cd', root);
    let end = 0;
    const finish = (w, why = '') => {
      on = false;
      clearTimeout(end);
      wins[w]++;
      fanfare();
      buzz([100, 50, 200]);
      root.innerHTML = `<div class="panel result-big"><small>연타 줄다리기${why}</small><strong>${w ? '아래쪽' : '위쪽'} 승리!</strong><p>위쪽 ${wins[0]}승 · 아래쪽 ${wins[1]}승</p><div class="btn-row"><button class="btn coral big" id="w-again">한 판 더</button>${penBtn}</div></div>`;
      $('#w-again', root).onclick = play;
    };
    $$('.tw', root).forEach((z) => z.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!on) return;
      pos += +z.dataset.s;
      knot.style.transform = `translateY(${(pos / GOAL) * span}px)`;
      if (Math.abs(pos) >= GOAL) finish(pos > 0 ? 1 : 0);
    }));
    let c = 3;
    beep(520, 80);
    const iv = setInterval(() => {
      c--;
      if (!document.body.contains(cd)) return clearInterval(iv);
      if (c > 0) {
        cd.textContent = c;
        beep(520, 80);
        return;
      }
      clearInterval(iv);
      cd.textContent = '시작!';
      beep(990, 160);
      on = true;
      setTimeout(() => cd.isConnected && (cd.textContent = ''), 600);
      end = setTimeout(() => {
        if (!on) return;
        if (pos === 0) {
          cd.textContent = '동점! 다음 한 번이 승부';
          return;
        }
        finish(pos > 0 ? 1 : 0, ' · 시간 종료');
      }, 30000);
    }, 700);
  }
  ready();
}

export const PLAYERS3 = {
  updown, cham, highlow, 'topic-bomb': topicBomb, 'five-sec': fiveSec, 'blue-white': blueWhite, 'simon-says': simonSays, gather, pitch, 'pack-quiz': packQuiz,
  'secret-mission': secretMission, treasure, omok: () => boardGame('omok'), connect4: () => boardGame('connect4'), tictactoe: () => boardGame('tictactoe'), duel, 'tap-war': tapWar,
};

// ═════════ 내기 도구 ═════════
// ───────── 주사위 ─────────
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const dieHtml = (n, cls = '') => `<div class="die ${cls}" aria-label="${n}">${Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('')}</div>`;
function diceTool(root) {
  let st = store.get('pan.dice', { n: 2 });
  let vals = Array.from({ length: st.n }, () => 1 + rand(6));
  const hist = [];
  let rolling = false;
  let motionOn = false;
  function paint(done = false) {
    const sum = vals.reduce((a, b) => a + b, 0);
    const same = done && vals.length > 1 && vals.every((x) => x === vals[0]);
    root.innerHTML = `<div class="panel" style="text-align:center"><div class="kv"><span>주사위 개수</span><span class="mini-step" id="di-n"></span></div>
      <div class="dice-row ${rolling ? 'rolling' : ''}">${vals.map((v) => dieHtml(v)).join('')}</div>
      <div class="dice-sum">${done ? `합계 <b>${sum}</b>${same ? ' · 모두 같은 눈!' : ''}` : rolling ? '구르는 중…' : '굴려 보세요'}</div>
      <button class="btn coral big" id="di-go" ${rolling ? 'disabled' : ''}>굴리기</button>
      ${hist.length ? `<p class="hint" style="text-align:left">지난 결과: ${hist.slice(0, 10).map((h) => `<b>${h.join('·')}</b>${h.length > 1 ? `(${h.reduce((a, b) => a + b, 0)})` : ''}`).join(' → ')}</p>` : '<p class="hint">굴리기를 누르거나, 한 번 누른 뒤에는 휴대폰을 흔들어도 굴러요.</p>'}</div>`;
    stepper(root, '#di-n', () => st.n, (v) => {
      st.n = v;
      store.set('pan.dice', st);
      vals = Array.from({ length: st.n }, () => 1 + rand(6));
      if (!rolling) paint();
    }, 1, 6, '개');
    $('#di-go', root).onclick = () => {
      enableMotion();
      roll();
    };
  }
  function roll() {
    if (rolling || !document.body.contains(root)) return;
    rolling = true;
    keepAwake();
    let k = 0;
    paint();
    const iv = setInterval(() => {
      k++;
      vals = vals.map(() => 1 + rand(6));
      $$('.die', root).forEach((el, i) => (el.outerHTML = dieHtml(vals[i])));
      beep(300 + rand(200), 25, 'square', 0.03);
      if (k >= 9) {
        clearInterval(iv);
        rolling = false;
        hist.unshift(vals.slice());
        buzz(40);
        beep(760, 120);
        if (hist.length === 1) log('play:dice');
        paint(true);
      }
    }, 70);
  }
  function enableMotion() {
    if (motionOn || typeof DeviceMotionEvent === 'undefined') return;
    motionOn = true;
    let last = 0;
    const on = (e) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const m = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0);
      if (m > 32 && Date.now() - last > 1200) {
        last = Date.now();
        roll();
      }
    };
    try {
      if (typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().then((r) => r === 'granted' && window.addEventListener('devicemotion', on)).catch(() => {});
      else window.addEventListener('devicemotion', on);
    } catch {}
  }
  paint();
}

// ───────── 동전 ─────────
function coinTool(root) {
  let st = store.get('pan.coin', { a: '앞면', b: '뒷면' });
  const cnt = [0, 0];
  let busy = false;
  let last = -1;
  function paint() {
    root.innerHTML = `<div class="panel" style="text-align:center"><div class="row"><label><b>앞면</b><input class="inp" id="co-a" maxlength="10" value="${esc(st.a)}"></label><label><b>뒷면</b><input class="inp" id="co-b" maxlength="10" value="${esc(st.b)}"></label></div>
      <div class="coin-stage"><div class="coin ${last === 1 ? 'tails' : ''}" id="coin"><div class="cf front"><span>${esc(st.a)}</span></div><div class="cf back"><span>${esc(st.b)}</span></div></div></div>
      <div class="dice-sum" id="co-res">${last < 0 ? '던져 보세요' : `<b>${esc(last ? st.b : st.a)}</b>`}</div>
      <button class="btn coral big" id="co-go">던지기</button>
      <p class="hint">${esc(st.a)} ${cnt[0]}번 · ${esc(st.b)} ${cnt[1]}번</p></div>`;
    const save = () => {
      st = { a: $('#co-a', root).value.trim() || '앞면', b: $('#co-b', root).value.trim() || '뒷면' };
      store.set('pan.coin', st);
    };
    $('#co-a', root).onchange = () => {
      save();
      paint();
    };
    $('#co-b', root).onchange = () => {
      save();
      paint();
    };
    $('#co-go', root).onclick = () => {
      if (busy) return;
      save();
      busy = true;
      const r = rand(2);
      const coin = $('#coin', root);
      $('#co-res', root).textContent = '…';
      coin.style.transition = 'none';
      coin.style.transform = `rotateX(${last === 1 ? 180 : 0}deg)`;
      void coin.offsetWidth;
      coin.style.transition = 'transform 1.3s cubic-bezier(.2,.7,.3,1)';
      coin.style.transform = `rotateX(${1800 + (r ? 180 : 0)}deg)`;
      coin.classList.add('toss');
      beep(900, 60);
      setTimeout(() => {
        busy = false;
        last = r;
        cnt[r]++;
        buzz(40);
        beep(r ? 560 : 760, 140);
        if (cnt[0] + cnt[1] === 1) log('play:coin');
        paint();
      }, 1400);
    };
  }
  paint();
}

// ───────── 달리기 경주 ─────────
function raceTool(root) {
  let st = store.get('pan.race', { names: '', count: 5 });
  const COL = ['#2445ec', '#f2cc12', '#f88a72', '#15171b', '#1e9e6a', '#8a5cf6', '#e0457b', '#0ea5b7', '#b45309', '#6b7079'];
  function setup() {
    root.innerHTML = `<div class="panel"><label><b>참가자</b><textarea class="ta" id="ra-names" rows="5" placeholder="이름을 한 줄에 하나씩(최대 10명). 비워 두면 번호로 달려요.">${esc(st.names)}</textarea></label>
      <div class="kv" style="margin-top:8px"><span>인원(이름을 안 적었을 때)</span><span class="mini-step" id="ra-n"></span></div>
      <button class="btn coral big" id="ra-go" style="margin-top:12px">출발!</button></div>`;
    stepper(root, '#ra-n', () => st.count, (v) => (st.count = v), 2, 10);
    $('#ra-go', root).onclick = () => {
      st.names = $('#ra-names', root).value;
      store.set('pan.race', st);
      run(nameList(st.names, st.count).slice(0, 10));
    };
  }
  function run(names) {
    keepAwake();
    log('play:race');
    const R = names.map((n, i) => ({ n, i, x: 0, v: 0.1, until: 0, done: 0 }));
    root.innerHTML = `<div class="panel race"><div class="race-track">${R.map((r) => `<div class="lane"><span class="ln">${esc(r.n)}</span><div class="lane-run"><i class="runner" id="rn-${r.i}" style="background:${COL[r.i]}">${r.i + 1}</i></div></div>`).join('')}<div class="race-fin" aria-hidden="true"></div></div><p class="hint" id="ra-msg">준비… 출발!</p></div><div id="ra-out" style="margin-top:12px"></div>`;
    const order = [];
    let t0 = 0;
    let lastT = 0;
    beep(520, 100);
    const loop = (t) => {
      if (!document.getElementById('rn-0')) return;
      if (!t0) {
        t0 = t;
        lastT = t;
      }
      const dt = Math.min(50, t - lastT) / 1000;
      lastT = t;
      for (const r of R) {
        if (r.done) continue;
        if (t > r.until) {
          // 구간마다 속도를 새로 뽑는다. 뒤처진 선수는 조금 더 빨라질 기회를 얻는다.
          const lead = Math.max(...R.map((x) => x.x));
          r.v = 0.05 + Math.random() * 0.13 + (lead - r.x) * 0.06;
          r.until = t + 350 + Math.random() * 700;
        }
        r.x = Math.min(1, r.x + r.v * dt);
        const el = document.getElementById(`rn-${r.i}`);
        el.style.left = `calc(${r.x * 100}% - ${r.x * 34}px)`;
        if (r.x >= 1) {
          r.done = order.push(r);
          beep(600 + order.length * 40, 80);
          el.classList.add('fin');
          el.textContent = order.length;
        }
      }
      const lead = R.filter((r) => !r.done).sort((a, b) => b.x - a.x)[0];
      const msg = document.getElementById('ra-msg');
      if (lead && msg) msg.textContent = order.length ? `${order[0].n} 1등으로 통과! 남은 선수 중 ${lead.n} 선두` : `${lead.n} 선두!`;
      if (order.length < R.length) return requestAnimationFrame(loop);
      fanfare();
      buzz([80, 40, 160]);
      if (msg) msg.textContent = '모두 들어왔어요!';
      const out = $('#ra-out', root);
      out.innerHTML = `<ol class="list-out">${order.map((r, i) => `<li><span class="num" style="background:${COL[r.i]};color:${r.i === 1 ? '#15171b' : '#fff'}">${i + 1}</span>${esc(r.n)}${i === 0 ? ' <b style="margin-left:auto">1등</b>' : i === order.length - 1 ? ' <b style="margin-left:auto;color:var(--coral)">꼴찌</b>' : ''}</li>`).join('')}</ol><div class="btn-row" style="margin-top:10px"><button class="btn coral" id="ra-again" style="flex:1">한 번 더</button><button class="btn" id="ra-set" style="flex:1">참가자 바꾸기</button></div>`;
      $('#ra-again', out).onclick = () => run(names);
      $('#ra-set', out).onclick = setup;
      out.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
    setTimeout(() => requestAnimationFrame(loop), 700);
  }
  setup();
}

// ───────── 악어 이빨 ─────────
function crocTool(root) {
  let st = store.get('pan.croc', { n: 12, traps: 1 });
  let round = 0;
  function play() {
    const traps = new Set(shuffle(Array.from({ length: st.n }, (_, i) => i)).slice(0, st.traps));
    const pressed = new Set();
    let found = 0;
    let over = false;
    const paint = (hit = -1) => {
      const half = Math.ceil(st.n / 2);
      const tooth = (i) => `<button class="tooth${pressed.has(i) ? (traps.has(i) ? ' trap' : ' in') : ''}" data-t="${i}" ${pressed.has(i) || over ? 'disabled' : ''} aria-label="이빨 ${i + 1}"></button>`;
      root.innerHTML = `<div class="panel" style="text-align:center"><div class="kv"><span>이빨 개수</span><div class="seg" id="cr-n" style="width:200px">${[8, 12, 16].map((n) => `<button data-v="${n}" aria-pressed="${st.n === n}">${n}개</button>`).join('')}</div></div>
        <label class="switch"><span>숨은 이빨 두 개<small>두 명이 걸릴 때까지 해요</small></span><input type="checkbox" id="cr-2" ${st.traps === 2 ? 'checked' : ''}></label>
        <div class="croc ${over ? 'snap' : ''}"><div class="croc-eyes"><i></i><i></i></div><div class="croc-mouth"><div class="teeth">${Array.from({ length: half }, (_, i) => tooth(i)).join('')}</div><div class="teeth low">${Array.from({ length: st.n - half }, (_, i) => tooth(half + i)).join('')}</div></div></div>
        <div class="dice-sum">${over ? '<b style="color:var(--coral)">덥석! 방금 누른 사람이 걸렸어요</b>' : hit >= 0 && traps.has(hit) ? '<b style="color:var(--coral)">덥석! 한 명 걸렸어요. 하나 더 남았어요</b>' : `남은 이빨 ${st.n - pressed.size}개 · 한 사람씩 하나만 눌러요`}</div>
        <div class="btn-row" style="justify-content:center"><button class="btn ${over ? 'coral big' : ''}" id="cr-new">${over ? '다시 하기' : '새로 섞기'}</button>${over ? penBtn : ''}</div></div>`;
      seg($('#cr-n', root), (v) => {
        st.n = +v;
        store.set('pan.croc', st);
        play();
      });
      $('#cr-2', root).onchange = (e) => {
        st.traps = e.target.checked ? 2 : 1;
        store.set('pan.croc', st);
        play();
      };
      $('#cr-new', root).onclick = play;
      $$('.tooth', root).forEach((b) => (b.onclick = () => {
        const i = +b.dataset.t;
        if (over || pressed.has(i)) return;
        pressed.add(i);
        if (!round) {
          round = 1;
          log('play:crocodile');
          keepAwake();
        }
        if (traps.has(i)) {
          found++;
          buzz([200, 60, 260]);
          beep(110, 500, 'sawtooth', 0.18);
          if (found >= st.traps) over = true;
        } else {
          buzz(15);
          beep(500 + pressed.size * 25, 60);
        }
        paint(i);
      }));
    };
    paint();
  }
  play();
}

// ───────── 마니또 ─────────
function manitoTool(root) {
  let st = store.get('pan.manito', { names: '' });
  function setup() {
    root.innerHTML = `<div class="panel"><label><b>참가자 이름</b><textarea class="ta" id="ma-names" rows="6" placeholder="이름을 한 줄에 하나씩, 세 명 이상 적어 주세요.">${esc(st.names)}</textarea></label>
      <button class="btn coral big" id="ma-go" style="margin-top:12px">뽑기 시작</button><p class="hint">자기 자신은 절대 나오지 않아요. 폰을 돌려 가며 한 사람씩 확인하고, 화면을 닫으면 결과는 사라져요.</p></div>`;
    $('#ma-go', root).onclick = () => {
      const raw = $('#ma-names', root).value;
      const names = [...new Set(raw.split(/[\n,]/).map((s) => s.trim()).filter(Boolean))].slice(0, 30);
      if (names.length < 3) return toast('이름을 세 명 이상, 서로 다르게 적어 주세요.');
      st.names = raw;
      store.set('pan.manito', st);
      log('play:manito');
      deal(names);
    };
  }
  function deal(names) {
    const map = manitoPairs(shuffle(names.slice()));
    let i = 0;
    const turn = () => {
      if (i >= names.length) {
        root.innerHTML = `<div class="panel result-big"><small>마니또 뽑기 끝</small><strong style="font-size:clamp(24px,7vw,34px)">모두 확인했어요</strong><p>내 마니또가 누구인지는 공개하는 날까지 비밀이에요. 기간과 선물 기준은 모임에서 정해 주세요.</p><div class="btn-row"><button class="btn" id="ma-new">새로 뽑기</button></div></div>`;
        $('#ma-new', root).onclick = setup;
        return;
      }
      const me = names[i];
      keepAwake();
      root.innerHTML = `<div class="pass"><span class="who">${i + 1} / ${names.length}</span><b style="font-size:30px">${esc(me)}</b><p style="color:#fff;opacity:.85;margin:0">${esc(me)} 님만 화면을 봐 주세요</p><div class="hold" id="hold">이 칸을 꾹 누르고 있는 동안만 내 마니또가 보여요</div><button class="btn big" id="ok" disabled>확인했어요, 다음 사람</button></div>`;
      holdReveal($('#hold', root), `<span>${esc(map[me])}</span>`, () => ($('#ok', root).disabled = false));
      $('#ok', root).onclick = () => {
        i++;
        turn();
      };
    };
    turn();
  }
  setup();
}

export const TOOLS3 = { dice: diceTool, coin: coinTool, race: raceTool, crocodile: crocTool, manito: manitoTool };
