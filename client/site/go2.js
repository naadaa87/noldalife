// 놀다 2부 진행 화면: 단체·소모임·둘이서 하는 게임과 새 도구
import { $, $$, esc, store, rand, shuffle, toast, sheet, log, buzz, beep, fanfare, keepAwake, seg, pageData } from './util.js';
import { holdReveal, countdown } from './go.js';

const P = () => document.getElementById('player');
const penBtn = '<a class="btn" href="/penalty">벌칙 룰렛</a>';
const sess = {
  get(k, d = null) {
    try {
      const v = sessionStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      if (v == null) sessionStorage.removeItem(k);
      else sessionStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
const TEAMS = ['빨강팀', '검정팀', '노랑팀'];
const COLORS = ['#2445ec', '#15171b', '#f2cc12'];

// ───────── 팀 대결 제시어 게임(스피드 퀴즈, 이구동성) ─────────
function teamGame({ key, hint, readyText, hidden = false, levels = false, okLabel = '정답', slug }) {
  const d = pageData();
  const root = P();
  let st = store.get(`pan.${key}`, { lv: 'mix', teams: 2, sec: 60, rounds: 2 });
  let queue = [];
  let score = [];
  let turn = 0;
  const pool = () => (levels ? d.bank.filter(([lv]) => (st.lv === 'mix' ? lv !== 'kids' : lv === st.lv)).map((x) => x[1]) : d.words);
  const nextWord = () => {
    if (!queue.length) queue = shuffle(pool().slice());
    return queue.pop();
  };
  function setup() {
    root.innerHTML = `<div class="panel">
      ${levels ? `<div class="kv"><span>난이도</span></div><div class="seg" id="g-lv">${[['mix', '섞어서'], ...d.levels.map((l) => [l.id, l.label])].map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === st.lv}">${l}</button>`).join('')}</div>` : ''}
      <div class="kv"><span>팀 수</span><div class="seg" id="g-t" style="width:150px">${[2, 3].map((v) => `<button data-v="${v}" aria-pressed="${v === st.teams}">${v}팀</button>`).join('')}</div></div>
      <div class="kv"><span>한 차례</span><div class="seg" id="g-s" style="width:170px">${[60, 90, 120].map((v) => `<button data-v="${v}" aria-pressed="${v === st.sec}">${v}초</button>`).join('')}</div></div>
      <div class="kv"><span>라운드</span><div class="seg" id="g-r" style="width:150px">${[1, 2, 3].map((v) => `<button data-v="${v}" aria-pressed="${v === st.rounds}">${v}</button>`).join('')}</div></div>
      <button class="btn coral big" id="g-go" style="margin-top:14px">시작</button>
      <p class="hint">${hint}</p></div>
      <p style="text-align:center;margin-top:8px"><a href="/tools/team">팀 나누기 도구 ›</a></p>`;
    if (levels) seg($('#g-lv', root), (v) => (st.lv = v));
    seg($('#g-t', root), (v) => (st.teams = +v));
    seg($('#g-s', root), (v) => (st.sec = +v));
    seg($('#g-r', root), (v) => (st.rounds = +v));
    $('#g-go', root).onclick = () => {
      store.set(`pan.${key}`, st);
      score = Array(st.teams).fill(0);
      turn = 0;
      queue = [];
      ready();
    };
  }
  function ready() {
    const t = turn % st.teams;
    root.innerHTML = `<div class="pass" style="background:${COLORS[t]}"><span class="who">${Math.floor(turn / st.teams) + 1}라운드</span><b style="font-size:34px">${TEAMS[t]} 차례</b><p style="color:#fff;opacity:.85">${readyText}</p><button class="btn big" id="g-start" style="background:#fff;color:#23262b">시작</button></div>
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
      ${hidden ? '<div class="pass" style="min-height:200px;margin:14px 0"><div class="hold" id="g-hold">외치는 팀만! 꾹 누르고 있는 동안 제시어가 보여요</div></div>' : `<div class="big-word" id="g-word" style="margin:30px 0;font-size:clamp(40px,12vw,72px)">${esc(word)}</div>`}
      <div class="row"><button class="btn coral big" id="g-ok">${okLabel}</button><button class="btn dark big" id="g-pass">패스 <span id="g-pn">3</span></button></div>
      <p class="muted" style="margin-top:10px">맞힌 개수 <b id="g-n">0</b></p></div>`;
    const set = () => {
      if (hidden) {
        const old = $('#g-hold', root);
        const el = old.cloneNode(false);
        el.textContent = '외치는 팀만! 꾹 누르고 있는 동안 제시어가 보여요';
        old.replaceWith(el);
        holdReveal(el, esc(word));
      } else $('#g-word', root).textContent = word;
    };
    set();
    $('#g-ok', root).onclick = () => {
      got.push(word);
      $('#g-n', root).textContent = got.length;
      beep(988, 90);
      buzz(20);
      word = nextWord();
      set();
    };
    $('#g-pass', root).onclick = () => {
      if (passes <= 0) return toast('패스는 세 번까지예요.');
      passes--;
      $('#g-pn', root).textContent = passes;
      word = nextWord();
      set();
    };
    countdown(st.sec, (s) => {
      const el = $('#g-time', root);
      if (el) el.textContent = s;
    }, () => {
      buzz([200, 80, 200]);
      beep(220, 400);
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
    log(`play:${slug}`);
    root.innerHTML = `<div class="panel result-big"><small>최종 결과</small><strong>${order[0][0] === (order[1] || [])[0] ? '무승부!' : `${TEAMS[order[0][1]]} 승리!`}</strong>
      <ol class="list-out" style="margin-top:14px;text-align:left">${order.map(([s, i], k) => `<li><span class="num" style="background:${COLORS[i]}">${k + 1}</span>${TEAMS[i]}<b style="margin-left:auto">${s}점</b></li>`).join('')}</ol>
      <div class="btn-row"><button class="btn coral" id="g-again">한 판 더</button>${penBtn}</div></div>`;
    $('#g-again', root).onclick = setup;
  }
  setup();
}
const speedQuiz = () =>
  teamGame({ key: 'speedquiz', slug: 'speed-quiz', levels: true, hint: '설명하는 사람만 화면을 봐요. 제시어에 들어간 글자와 영어 번역은 말하면 안 돼요.', readyText: '설명할 사람이 폰을 들고 시작을 눌러요.<br>같은 팀은 화면을 보지 마세요!' });
const fourShout = () =>
  teamGame({ key: 'fourshout', slug: 'four-shout', hidden: true, okLabel: '맞혔어요', hint: '외치는 팀 네 명이 제시어를 한 글자씩 맡아 “하나, 둘, 셋!”에 동시에 외쳐요. 상대 팀이 세 번 안에 맞히면 점수예요.', readyText: '이번 차례는 <b>맞히는 팀</b>이에요.<br>상대 팀 네 명이 폰을 들고 제시어를 확인해요.' });

// ───────── 이마 퀴즈 ─────────
function forehead() {
  const d = pageData();
  const root = P();
  let st = store.get('pan.forehead', { lv: 'mix', sec: 60 });
  const results = [];
  let queue = [];
  const nextWord = () => {
    if (!queue.length) queue = shuffle(d.bank.filter(([lv]) => (st.lv === 'mix' ? lv !== 'kids' : lv === st.lv)).map((x) => x[1]));
    return queue.pop();
  };
  function setup() {
    root.innerHTML = `<div class="panel">
      <div class="kv"><span>난이도</span></div><div class="seg" id="f-lv">${[['mix', '섞어서'], ...d.levels.map((l) => [l.id, l.label])].map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === st.lv}">${l}</button>`).join('')}</div>
      <div class="kv"><span>시간</span><div class="seg" id="f-s" style="width:170px">${[45, 60, 90].map((v) => `<button data-v="${v}" aria-pressed="${v === st.sec}">${v}초</button>`).join('')}</div></div>
      <button class="btn coral big" id="f-go" style="margin-top:14px">${results.length + 1}번째 도전자 시작</button>
      <p class="hint">시작을 누르고 3초 안에 폰을 이마에 가로로 대요. 맞히면 화면 <b>오른쪽</b>, 넘기려면 <b>왼쪽</b>을 눌러요. 누르는 건 본인이 해도, 친구가 해 줘도 돼요.</p>
      ${results.length ? `<ol class="list-out" style="margin-top:12px">${results.map((r, i) => [r, i]).sort((a, b) => b[0] - a[0]).map(([r, i], k) => `<li><span class="num">${k + 1}</span>${i + 1}번째 도전자<b style="margin-left:auto">${r}개</b></li>`).join('')}</ol>` : ''}</div>`;
    seg($('#f-lv', root), (v) => (st.lv = v));
    seg($('#f-s', root), (v) => (st.sec = +v));
    $('#f-go', root).onclick = () => {
      store.set('pan.forehead', st);
      ready();
    };
  }
  function ready() {
    keepAwake();
    let n = 3;
    root.innerHTML = `<div class="fh-full"><div class="fh-word" id="fh-w">${n}</div><p>폰을 이마에 대세요</p></div>`;
    beep(660, 100);
    const iv = setInterval(() => {
      n--;
      if (n > 0) {
        $('#fh-w', root).textContent = n;
        beep(660, 100);
      } else {
        clearInterval(iv);
        play();
      }
    }, 1000);
  }
  function play() {
    let ok = 0;
    let word = nextWord();
    const got = [];
    root.innerHTML = `<div class="fh-full play"><div class="fh-top"><span>패스 ◀</span><b id="fh-t">${st.sec}</b><span>▶ 정답</span></div><div class="fh-word" id="fh-w">${esc(word)}</div><div class="fh-zones"><button type="button" id="fh-pass" aria-label="패스"></button><button type="button" id="fh-ok" aria-label="정답"></button></div></div>`;
    const flash = (cls) => {
      const el = $('.fh-full', root);
      el.classList.add(cls);
      setTimeout(() => el.classList.remove(cls), 220);
    };
    $('#fh-ok', root).onclick = () => {
      ok++;
      got.push(word);
      beep(988, 90);
      buzz(20);
      flash('ok');
      word = nextWord();
      $('#fh-w', root).textContent = word;
    };
    $('#fh-pass', root).onclick = () => {
      beep(330, 90);
      flash('no');
      word = nextWord();
      $('#fh-w', root).textContent = word;
    };
    countdown(st.sec, (s) => {
      const el = $('#fh-t', root);
      if (el) el.textContent = s;
    }, () => {
      buzz([200, 80, 200]);
      beep(220, 400);
      results.push(ok);
      log('play:forehead');
      root.innerHTML = `<div class="panel result-big"><small>${results.length}번째 도전자</small><strong>${ok}개 맞혔어요</strong><p class="muted" style="margin-top:8px">${got.map(esc).join(', ') || '다음 사람이 설욕해 주세요!'}</p><div class="btn-row"><button class="btn coral" id="f-next">다음 사람</button>${penBtn}</div></div>`;
      $('#f-next', root).onclick = setup;
    });
  }
  setup();
}

// ───────── 가위바위보 왕 ─────────
function rpsKing() {
  const root = P();
  const HANDS = [['가위', '✌️'], ['바위', '✊'], ['보', '🖐️']];
  let st = store.get('pan.rps', { tie: 'out', lose: false });
  let round = 0;
  function setup() {
    root.innerHTML = `<div class="panel">
      <div class="kv"><span>비기면</span><div class="seg" id="r-tie" style="width:170px"><button data-v="out" aria-pressed="${st.tie === 'out'}">탈락</button><button data-v="in" aria-pressed="${st.tie === 'in'}">생존</button></div></div>
      <label class="switch"><span>지는 사람이 살아남기<small>화면에 일부러 져야 해서 더 헷갈려요</small></span><input type="checkbox" id="r-lose" ${st.lose ? 'checked' : ''}></label>
      <button class="btn coral big" id="r-go" style="margin-top:14px">${round ? '다음 판' : '시작'} — 가위바위보!</button>
      <p class="hint">모두 일어나 손을 높이 들어요. 화면이 3초를 세면 다 같이 손을 내요. ${round ? `지금까지 ${round}판 했어요.` : ''}</p></div>`;
    seg($('#r-tie', root), (v) => (st.tie = v));
    $('#r-lose', root).onchange = (e) => (st.lose = e.target.checked);
    $('#r-go', root).onclick = go;
  }
  function go() {
    store.set('pan.rps', st);
    keepAwake();
    const words = ['가위', '바위', '보!'];
    let i = 0;
    root.innerHTML = `<div class="panel" style="text-align:center;min-height:360px;display:grid;place-items:center"><div class="big-word" id="r-w">${words[0]}</div></div>`;
    beep(660, 120);
    const iv = setInterval(() => {
      i++;
      if (i < 3) {
        $('#r-w', root).textContent = words[i];
        beep(i === 2 ? 990 : 660, 120);
        return;
      }
      clearInterval(iv);
      const h = rand(3);
      const win = (h + 1) % 3; // 화면을 이기는 손
      const lose = (h + 2) % 3;
      const alive = [HANDS[st.lose ? lose : win][0]];
      if (st.tie === 'in') alive.push(HANDS[h][0]);
      round++;
      buzz(60);
      log('play:rps-king');
      root.innerHTML = `<div class="panel result-big"><small>화면이 낸 손</small><div style="font-size:clamp(110px,36vw,190px);line-height:1.1">${HANDS[h][1]}</div><strong>${HANDS[h][0]}</strong>
        <p style="font-size:19px;font-weight:800;margin-top:10px"><span style="color:var(--coral)">${alive.join(' 또는 ')}</span>를 낸 사람만 남아요</p>
        <p class="muted">나머지는 자리에 앉아 주세요.</p>
        <div class="btn-row"><button class="btn coral big" id="r-next">다음 판</button><button class="btn" id="r-set">설정</button></div></div>`;
      $('#r-next', root).onclick = go;
      $('#r-set', root).onclick = setup;
    }, 800);
  }
  setup();
}

// ───────── 빙고 ─────────
function lineCount(marks, n) {
  let c = 0;
  for (let i = 0; i < n; i++) {
    if (Array.from({ length: n }, (_, j) => marks[i * n + j]).every(Boolean)) c++;
    if (Array.from({ length: n }, (_, j) => marks[j * n + i]).every(Boolean)) c++;
  }
  if (Array.from({ length: n }, (_, j) => marks[j * n + j]).every(Boolean)) c++;
  if (Array.from({ length: n }, (_, j) => marks[j * n + (n - 1 - j)]).every(Boolean)) c++;
  return c;
}
function bingo() {
  const root = P();
  let tab = sess.get('pan.bingo.tab', 'board');
  let range = sess.get('pan.bingo.range', 25);
  let goal = sess.get('pan.bingo.goal', 3);
  function frame() {
    root.innerHTML = `<div class="seg" id="b-tab"><button data-v="board" aria-pressed="${tab === 'board'}">내 빙고판</button><button data-v="call" aria-pressed="${tab === 'call'}">번호 부르기</button></div>
      <div class="kv" style="margin-top:8px"><span>숫자 범위</span><div class="seg" id="b-range" style="width:170px"><button data-v="25" aria-pressed="${range === 25}">1~25</button><button data-v="50" aria-pressed="${range === 50}">1~50</button></div></div>
      <div id="b-body" style="margin-top:10px"></div>`;
    seg($('#b-tab', root), (v) => {
      tab = v;
      sess.set('pan.bingo.tab', v);
      body();
    });
    seg($('#b-range', root), (v) => {
      range = +v;
      sess.set('pan.bingo.range', range);
      sess.set('pan.bingo.board', null);
      sess.set('pan.bingo.calls', null);
      body();
    });
    body();
  }
  function body() {
    if (tab === 'board') board();
    else caller();
  }
  function board() {
    const el = $('#b-body', root);
    let b = sess.get('pan.bingo.board', null);
    if (!b || b.range !== range) {
      b = { range, nums: shuffle(Array.from({ length: range }, (_, i) => i + 1)).slice(0, 25), marks: Array(25).fill(0), won: false };
      sess.set('pan.bingo.board', b);
    }
    const lines = lineCount(b.marks, 5);
    el.innerHTML = `<div class="kv"><span>목표</span><div class="seg" id="b-goal" style="width:190px">${[1, 3, 5].map((v) => `<button data-v="${v}" aria-pressed="${v === goal}">${v}줄</button>`).join('')}</div></div>
      <div class="grid5 bingo" id="b-grid">${b.nums.map((n, i) => `<button type="button" data-i="${i}" class="${b.marks[i] ? 'ok' : ''}">${n}</button>`).join('')}</div>
      <div class="kv"><span>완성한 줄</span><b style="font-size:22px;color:var(--coral)">${lines}줄</b></div>
      <div class="btn-row"><button class="btn" id="b-new">새 판 받기</button></div>
      <p class="hint">불린 숫자를 눌러 표시해요. 잘못 눌렀으면 한 번 더 누르면 지워져요.</p>`;
    seg($('#b-goal', root), (v) => {
      goal = +v;
      sess.set('pan.bingo.goal', goal);
    });
    $('#b-grid', root).onclick = (e) => {
      const c = e.target.closest('[data-i]');
      if (!c) return;
      b.marks[c.dataset.i] = b.marks[c.dataset.i] ? 0 : 1;
      const now = lineCount(b.marks, 5);
      if (now >= goal && !b.won) {
        b.won = true;
        fanfare();
        buzz([80, 60, 80]);
        toast('빙고! 크게 외쳐 주세요', 3000);
        log('play:bingo');
      }
      if (now < goal) b.won = false;
      sess.set('pan.bingo.board', b);
      board();
    };
    $('#b-new', root).onclick = () => {
      sess.set('pan.bingo.board', null);
      board();
    };
  }
  function caller() {
    const el = $('#b-body', root);
    let c = sess.get('pan.bingo.calls', null);
    if (!c || c.range !== range) c = { range, out: [] };
    const last = c.out[c.out.length - 1];
    el.innerHTML = `<div class="panel" style="text-align:center"><p class="muted">${c.out.length}번째 번호</p><div class="big-num" id="b-num">${last || '?'}</div>
      <button class="btn coral big" id="b-call" ${c.out.length >= range ? 'disabled' : ''}>${c.out.length >= range ? '번호를 다 불렀어요' : '번호 뽑기'}</button></div>
      <div class="chips" style="margin-top:12px">${c.out.slice().reverse().map((n) => `<span class="chip">${n}</span>`).join('') || '<span class="muted">아직 부른 번호가 없어요.</span>'}</div>
      <div class="btn-row" style="margin-top:12px"><button class="btn" id="b-reset">처음부터</button></div>`;
    $('#b-call', root).onclick = () => {
      const left = Array.from({ length: range }, (_, i) => i + 1).filter((n) => !c.out.includes(n));
      if (!left.length) return;
      const n = left[rand(left.length)];
      c.out.push(n);
      sess.set('pan.bingo.calls', c);
      beep(784, 120);
      buzz(30);
      caller();
    };
    $('#b-reset', root).onclick = () => {
      sess.set('pan.bingo.calls', null);
      caller();
    };
  }
  frame();
}

// ───────── 사람 빙고 ─────────
function peopleBingo() {
  const d = pageData();
  const root = P();
  let b = sess.get('pan.pbingo', null);
  const fresh = () => ({ cells: shuffle(d.prompts.slice()).slice(0, 16).map((t) => ({ t, name: '' })), swaps: 2 });
  if (!b) b = fresh();
  let swapMode = false;
  function paint() {
    sess.set('pan.pbingo', b);
    const lines = lineCount(b.cells.map((c) => (c.name ? 1 : 0)), 4);
    const filled = b.cells.filter((c) => c.name).length;
    root.innerHTML = `<div class="kv"><span>채운 칸 <b>${filled}/16</b></span><span>완성한 줄 <b style="color:var(--coral)">${lines}줄</b></span></div>
      <div class="grid4 pbingo${swapMode ? ' swap' : ''}" id="pb">${b.cells.map((c, i) => `<button type="button" data-i="${i}" class="${c.name ? 'ok' : ''}"><span>${esc(c.t)}</span>${c.name ? `<b>${esc(c.name)}</b>` : ''}</button>`).join('')}</div>
      <div class="btn-row"><button class="btn${swapMode ? ' coral' : ''}" id="pb-swap" ${b.swaps <= 0 ? 'disabled' : ''}>${swapMode ? '바꿀 칸을 눌러요' : `칸 바꾸기 (${b.swaps}번 남음)`}</button><button class="btn" id="pb-new">새 판 받기</button></div>
      <p class="hint">조건에 맞는 사람을 찾으면 그 칸을 눌러 이름을 적어요. 한 사람 이름은 한 번만 쓸 수 있어요.</p>`;
    $('#pb', root).onclick = (e) => {
      const el = e.target.closest('[data-i]');
      if (!el) return;
      const i = Number(el.dataset.i);
      if (swapMode) {
        const used = new Set(b.cells.map((c) => c.t));
        const rest = d.prompts.filter((t) => !used.has(t));
        if (rest.length) b.cells[i] = { t: rest[rand(rest.length)], name: '' };
        b.swaps--;
        swapMode = false;
        return paint();
      }
      const c = b.cells[i];
      const s = sheet(`<h2>${esc(c.t)}</h2><p>이 조건에 맞는 사람의 이름을 적어 주세요.</p><form id="pbf" class="form"><input class="inp" id="pbn" maxlength="10" value="${esc(c.name)}" placeholder="이름" autocomplete="off"><div class="btn-row"><button class="btn coral" type="submit">적기</button>${c.name ? '<button class="btn" type="button" data-clear>지우기</button>' : ''}<button class="btn" type="button" data-x>취소</button></div></form>`);
      $('[data-x]', s.el).onclick = () => s.close();
      const clr = $('[data-clear]', s.el);
      if (clr) clr.onclick = () => {
        c.name = '';
        s.close();
        paint();
      };
      $('#pbf', s.el).onsubmit = (ev) => {
        ev.preventDefault();
        const name = $('#pbn', s.el).value.trim().slice(0, 10);
        if (!name) return;
        if (b.cells.some((x, k) => k !== i && x.name === name)) return toast('이 이름은 이미 다른 칸에 썼어요.');
        const before = lineCount(b.cells.map((x) => (x.name ? 1 : 0)), 4);
        c.name = name;
        s.close();
        const after = lineCount(b.cells.map((x) => (x.name ? 1 : 0)), 4);
        if (after > before) {
          fanfare();
          toast(`${after}줄 완성!`);
          log('play:people-bingo');
        }
        paint();
      };
    };
    $('#pb-swap', root).onclick = () => {
      swapMode = !swapMode;
      paint();
    };
    $('#pb-new', root).onclick = () => {
      b = fresh();
      swapMode = false;
      paint();
    };
  }
  paint();
}

// ───────── OX 퀴즈 · 넌센스 ─────────
function qa() {
  const d = pageData();
  const root = P();
  const isOx = d.kind === 'ox';
  let st = store.get(`pan.qa.${d.kind}`, isOx ? { easy: false } : { pack: 'mix' });
  let queue = [];
  let n = 0;
  const pool = () => (isOx ? d.items.filter((x) => !st.easy || x[3]) : d.items.filter((x) => st.pack === 'mix' || x[2] === st.pack));
  function setup() {
    root.innerHTML = `<div class="panel">${isOx
      ? `<label class="switch"><span>쉬운 문제만<small>아이들과 함께할 때</small></span><input type="checkbox" id="q-easy" ${st.easy ? 'checked' : ''}></label>`
      : `<div class="kv"><span>묶음</span></div><div class="seg" id="q-pack">${[['mix', '섞어서'], ['pun', '말장난'], ['old', '수수께끼']].map(([v, l]) => `<button data-v="${v}" aria-pressed="${v === st.pack}">${l}</button>`).join('')}</div>`}
      <button class="btn coral big" id="q-go" style="margin-top:14px">시작</button>
      <p class="hint">${isOx ? '진행자가 문제를 읽고 5초를 센 뒤 정답을 공개해요. 틀린 쪽은 탈락!' : '한 사람이 문제를 읽고, 먼저 손 든 사람이 답해요.'}</p></div>`;
    if (isOx) $('#q-easy', root).onchange = (e) => (st.easy = e.target.checked);
    else seg($('#q-pack', root), (v) => (st.pack = v));
    $('#q-go', root).onclick = () => {
      store.set(`pan.qa.${d.kind}`, st);
      queue = shuffle(pool().slice());
      n = 0;
      log(`play:${d.slug}`);
      next();
    };
  }
  function next() {
    if (!queue.length) queue = shuffle(pool().slice());
    const q = queue.pop();
    n++;
    keepAwake();
    root.innerHTML = `<div class="deck-card" style="min-height:300px"><div class="dtop"><span>${n}번 문제</span></div><div class="dtext" style="font-size:clamp(22px,6.4vw,34px)">${esc(q[0])}</div><div class="dfoot" id="q-foot">${isOx ? '<span id="q-cnt"></span>' : ''}</div></div>
      <div class="deck-acts">${isOx ? '<button class="btn dark" id="q-count">5초 세기</button>' : ''}<button class="btn coral wide" id="q-show">정답 ${isOx ? '공개' : '보기'}</button></div>
      <div id="q-ans"></div>`;
    let stop = null;
    if (isOx) {
      $('#q-count', root).onclick = () => {
        if (stop) return;
        stop = countdown(5, (s) => {
          const el = $('#q-cnt', root);
          if (el) el.textContent = s > 0 ? `${s}` : '그만!';
          if (el) el.style.cssText = 'font-size:34px;font-weight:900;color:var(--coral)';
        }, () => buzz(120));
      };
    }
    $('#q-show', root).onclick = () => {
      if (stop) stop();
      buzz(40);
      beep(784, 150);
      $('#q-show', root).disabled = true;
      $('#q-ans', root).innerHTML = isOx
        ? `<div class="panel result-big ox ${q[1] ? 'o' : 'x'}"><strong>${q[1] ? 'O' : 'X'}</strong><p>${esc(q[2])}</p><div class="btn-row"><button class="btn coral big" id="q-next">다음 문제</button></div></div>`
        : `<div class="panel result-big"><small>정답</small><strong style="font-size:clamp(26px,8vw,40px)">${esc(q[1])}</strong><div class="btn-row"><button class="btn coral big" id="q-next">다음 문제</button><a class="btn" href="/tools/score">점수판</a></div></div>`;
      $('#q-next', root).onclick = next;
      $('#q-ans', root).scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    };
  }
  setup();
}

// ───────── 왕 게임 ─────────
function king() {
  const d = pageData();
  const root = P();
  let st = store.get('pan.king', { n: 6, skip: false });
  let lastKing = -1;
  let orders = [];
  function setup() {
    root.innerHTML = `<div class="panel">
      <div class="kv"><span>인원</span><span class="mini-step"><button type="button" data-d="-1" aria-label="한 명 빼기">−</button><output id="k-n">${st.n}명</output><button type="button" data-d="1" aria-label="한 명 더하기">+</button></span></div>
      <label class="switch"><span>전 판 왕은 제외<small>같은 사람이 연속으로 왕이 되지 않아요</small></span><input type="checkbox" id="k-skip" ${st.skip ? 'checked' : ''}></label>
      <button class="btn coral big" id="k-go" style="margin-top:14px">번호 뽑기</button>
      <p class="hint">앉은 순서대로 폰을 돌려 각자 번호를 확인해요. 한 명은 왕이에요. 몸에 닿는 명령과 망신 주는 명령은 무효!</p></div>`;
    $$('[data-d]', root).forEach((b) => (b.onclick = () => {
      st.n = Math.max(4, Math.min(10, st.n + Number(b.dataset.d)));
      $('#k-n', root).textContent = `${st.n}명`;
    }));
    $('#k-skip', root).onchange = (e) => (st.skip = e.target.checked);
    $('#k-go', root).onclick = deal;
  }
  function deal() {
    store.set('pan.king', st);
    keepAwake();
    let kingAt = rand(st.n);
    if (st.skip && st.n > 1) while (kingAt === lastKing) kingAt = rand(st.n);
    lastKing = kingAt;
    const nums = shuffle(Array.from({ length: st.n - 1 }, (_, i) => i + 1));
    const roles = Array.from({ length: st.n }, (_, i) => (i === kingAt ? '왕' : `${nums.pop()}번`));
    let i = 0;
    const show = () => {
      root.innerHTML = `<div class="pass"><span class="who">${i + 1} / ${st.n}</span><b style="font-size:26px">${i + 1}번째 사람 차례예요</b><div class="hold" id="k-hold">이 칸을 꾹 누르고 있는 동안만 보여요</div><button class="btn big" id="k-next" disabled style="background:#fff;color:#23262b">확인했어요 → 다음 사람에게</button></div>`;
      const hold = $('#k-hold', root);
      holdReveal(hold, roles[i] === '왕' ? '<span style="color:#ffd36b">👑 왕</span>' : esc(roles[i]), () => ($('#k-next', root).disabled = false));
      if (roles[i] === '왕') hold.classList.add('liar');
      $('#k-next', root).onclick = () => {
        i++;
        if (i < st.n) show();
        else command();
      };
    };
    show();
  }
  function command() {
    log('play:king');
    const draw = () => {
      if (!orders.length) orders = shuffle(d.orders.slice());
      const o = orders.pop();
      const [a, b] = shuffle(Array.from({ length: st.n - 1 }, (_, i) => i + 1));
      return o.replace(/\{a\}/g, a).replace(/\{b\}/g, b || a);
    };
    const paint = () => {
      root.innerHTML = `<div class="panel result-big"><small>왕은 손을 들어 주세요</small><strong>왕의 명령</strong>
        <p style="font-size:clamp(20px,5.6vw,28px);font-weight:800;margin:16px 0;line-height:1.45">${esc(draw())}</p>
        <p class="muted">왕이 직접 명령해도 돼요. 번호로만 지목하고, 누구든 패스할 수 있어요.</p>
        <div class="btn-row"><button class="btn" id="k-other">다른 명령</button><button class="btn coral" id="k-again">번호 다시 뽑기</button>${penBtn}</div></div>`;
      $('#k-other', root).onclick = paint;
      $('#k-again', root).onclick = deal;
    };
    paint();
  }
  setup();
}

// ───────── 텔레파시 테스트(둘이서) ─────────
function duoSync() {
  const d = pageData();
  const root = P();
  let st = store.get('pan.duo', { mode: 'taste', n: 10 });
  function setup() {
    root.innerHTML = `<div class="panel">
      <div class="kv"><span>방식</span></div><div class="seg" id="d-mode"><button data-v="taste" aria-pressed="${st.mode === 'taste'}">내 취향 고르기</button><button data-v="guess" aria-pressed="${st.mode === 'guess'}">상대 맞히기</button></div>
      <div class="kv"><span>문제 수</span><div class="seg" id="d-n" style="width:150px">${[10, 20].map((v) => `<button data-v="${v}" aria-pressed="${v === st.n}">${v}개</button>`).join('')}</div></div>
      <button class="btn coral big" id="d-go" style="margin-top:14px">첫 번째 사람부터 시작</button>
      <p class="hint">‘내 취향 고르기’는 둘 다 자기 취향을 골라 얼마나 닮았는지 봐요. ‘상대 맞히기’는 두 번째 사람이 첫 번째 사람의 답을 맞혀요.</p></div>`;
    seg($('#d-mode', root), (v) => (st.mode = v));
    seg($('#d-n', root), (v) => (st.n = +v));
    $('#d-go', root).onclick = () => {
      store.set('pan.duo', st);
      const qs = shuffle(d.items.slice()).slice(0, st.n).map((x) => x.split('|'));
      ask(qs, 0, [], []);
    };
  }
  function ask(qs, who, a1, a2) {
    const mine = who === 0 ? a1 : a2;
    const i = mine.length;
    if (i >= qs.length) {
      if (who === 0) {
        root.innerHTML = `<div class="pass"><b style="font-size:28px">폰을 넘겨 주세요</b><p style="color:#fff;opacity:.85">${st.mode === 'guess' ? '두 번째 사람은 <b>첫 번째 사람이 골랐을 답</b>을 맞혀요.' : '두 번째 사람도 자기 취향대로 골라요.'}</p><button class="btn big" id="d-next" style="background:#fff;color:#23262b">두 번째 사람 시작</button></div>`;
        $('#d-next', root).onclick = () => ask(qs, 1, a1, a2);
        return;
      }
      return result(qs, a1, a2);
    }
    const [topic, x, y] = qs[i];
    root.innerHTML = `<div class="panel" style="text-align:center"><p class="muted">${who + 1}번째 사람 · ${i + 1}/${qs.length}</p>
      <h2 style="font-size:clamp(22px,6vw,30px);margin:14px 0 6px">${esc(topic)}</h2>
      <p class="muted">${who === 1 && st.mode === 'guess' ? '상대는 뭘 골랐을까요?' : '나는…'}</p>
      <div class="duo-opts"><button class="btn big" data-p="0">${esc(x)}</button><span>vs</span><button class="btn big dark" data-p="1">${esc(y)}</button></div></div>`;
    $$('[data-p]', root).forEach((b) => (b.onclick = () => {
      mine.push(Number(b.dataset.p));
      buzz(12);
      ask(qs, who, a1, a2);
    }));
  }
  function result(qs, a1, a2) {
    const same = a1.filter((v, i) => v === a2[i]).length;
    const pct = Math.round((same / qs.length) * 100);
    const line = pct >= 90 ? '거의 한 사람이에요' : pct >= 70 ? '찰떡같이 잘 통해요' : pct >= 50 ? '닮은 듯 다른 사이' : pct >= 30 ? '달라서 더 재미있는 사이' : '정반대라 서로 채워 주는 사이';
    fanfare();
    log('play:duo-sync');
    root.innerHTML = `<div class="panel result-big"><small>${st.mode === 'guess' ? '상대를 맞힌 개수' : '서로 같은 답'}</small><strong>${qs.length}개 중 ${same}개</strong><p style="font-weight:800;margin-top:6px">${pct}% · ${line}</p>
      <ul class="duo-list">${qs.map(([t, x, y], i) => `<li class="${a1[i] === a2[i] ? 'same' : 'diff'}"><b>${esc(t)}</b><span>${esc([x, y][a1[i]])}</span><span>${esc([x, y][a2[i]])}</span></li>`).join('')}</ul>
      <p class="muted">달랐던 질문을 하나씩 보며 왜 그걸 골랐는지 이야기해 보세요.</p>
      <div class="btn-row"><button class="btn coral" id="d-again">한 번 더</button><a class="btn" href="/go/know-me">너 나 알아? 하러 가기</a></div></div>`;
    $('#d-again', root).onclick = setup;
  }
  setup();
}

// ───────── 그림 퀴즈(한 폰) ─────────
function drawQuiz() {
  const d = pageData();
  const root = P();
  let queue = [];
  let solved = 0;
  let rounds = 0;
  const nextWord = () => {
    if (!queue.length) queue = shuffle(d.words.slice());
    return queue.pop();
  };
  function ready() {
    const word = nextWord();
    root.innerHTML = `<div class="pass"><span class="who">${rounds + 1}번째 그림 · 지금까지 ${solved}개 맞힘</span><b style="font-size:26px">그릴 사람만 보세요</b><div class="hold" id="dq-hold">이 칸을 꾹 누르고 있는 동안 제시어가 보여요</div><button class="btn big" id="dq-go" disabled style="background:#fff;color:#23262b">그리기 시작</button><button class="tbtn" id="dq-skip" style="color:#c9cbd0">다른 제시어</button></div>`;
    holdReveal($('#dq-hold', root), esc(word), () => ($('#dq-go', root).disabled = false));
    $('#dq-go', root).onclick = () => draw(word);
    $('#dq-skip', root).onclick = ready;
  }
  function draw(word) {
    keepAwake();
    root.innerHTML = `<div class="kv"><span>남은 시간</span><b id="dq-t" style="font-size:22px">60</b></div>
      <div class="canvas-wrap"><canvas id="dq-c"></canvas></div>
      <div class="row"><button class="btn" id="dq-clear">다 지우기</button><button class="btn coral" id="dq-ok">맞혔어요</button></div>
      <p class="hint">글자와 숫자는 쓰면 안 돼요. 화면을 모두에게 보여 주며 그려요.</p>`;
    const cv = $('#dq-c', root);
    const ctx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const fit = () => {
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      cv.width = w * dpr;
      cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#23262b';
    };
    fit();
    let last = null;
    const pos = (e) => {
      const r = cv.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cv.setPointerCapture(e.pointerId);
      last = pos(e);
      ctx.beginPath();
      ctx.arc(last[0], last[1], 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#23262b';
      ctx.fill();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!last) return;
      const p = pos(e);
      ctx.beginPath();
      ctx.moveTo(last[0], last[1]);
      ctx.lineTo(p[0], p[1]);
      ctx.stroke();
      last = p;
    });
    const up = () => (last = null);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    $('#dq-clear', root).onclick = () => ctx.clearRect(0, 0, cv.width, cv.height);
    let ended = false;
    const end = (ok) => {
      if (ended) return;
      ended = true;
      stop();
      rounds++;
      if (ok) {
        solved++;
        fanfare();
      } else buzz([200, 80, 200]);
      log('play:draw-quiz');
      root.innerHTML = `<div class="panel result-big"><small>${ok ? '맞혔어요!' : '시간이 다 됐어요'}</small><strong>${esc(word)}</strong><p class="muted">${ok ? '그린 사람과 맞힌 사람에게 1점씩!' : '아쉽지만 점수는 없어요.'} · 지금까지 ${rounds}개 중 ${solved}개</p><div class="btn-row"><button class="btn coral" id="dq-next">다음 사람</button><a class="btn" href="/tools/score">점수판</a></div></div>`;
      $('#dq-next', root).onclick = ready;
    };
    const stop = countdown(60, (s) => {
      const el = $('#dq-t', root);
      if (el) el.textContent = s;
    }, () => end(false));
    $('#dq-ok', root).onclick = () => end(true);
  }
  ready();
}

export const PLAYERS2 = { 'speed-quiz': speedQuiz, 'four-shout': fourShout, forehead, 'rps-king': rpsKing, bingo, 'people-bingo': peopleBingo, qa, king, 'duo-sync': duoSync, 'draw-quiz': drawQuiz };

// ───────── 도구: 행운 번호 추첨 ─────────
function drawTool(root) {
  let st = sess.get('pan.draw', { from: 1, to: 50, out: [], gone: [] });
  let rolling = false;
  function paint() {
    sess.set('pan.draw', st);
    const total = Math.max(0, st.to - st.from + 1);
    const used = st.out.length + st.gone.length;
    const last = st.out[st.out.length - 1];
    root.innerHTML = `<div class="panel">
      <div class="row"><label><b>시작 번호</b><input class="inp" id="dr-from" type="number" inputmode="numeric" min="0" max="9999" value="${st.from}"></label><label><b>끝 번호</b><input class="inp" id="dr-to" type="number" inputmode="numeric" min="1" max="9999" value="${st.to}"></label></div>
      <div class="stage" style="min-height:220px;margin-top:12px"><div class="big-num" id="dr-num">${last ?? '?'}</div></div>
      <button class="btn coral big" id="dr-go" style="margin-top:12px" ${used >= total ? 'disabled' : ''}>${used >= total ? '번호를 다 뽑았어요' : `번호 뽑기 (${total - used}개 남음)`}</button>
      <div class="btn-row" style="margin-top:8px"><button class="btn" id="dr-redo" ${last == null ? 'disabled' : ''}>다시 뽑기(이 번호 빼기)</button><button class="btn" id="dr-reset">처음으로</button></div></div>
      <div class="panel"><h2>뽑힌 순서</h2>${st.out.length ? `<ol class="list-out" style="margin-top:10px">${st.out.map((n, i) => `<li><span class="num">${i + 1}</span>${n}번</li>`).join('')}</ol>` : '<p class="muted" style="margin-top:6px">아직 뽑은 번호가 없어요.</p>'}</div>`;
    const range = () => {
      const a = Math.max(0, Math.min(9999, Number($('#dr-from', root).value) || 0));
      const b = Math.max(a, Math.min(9999, Number($('#dr-to', root).value) || a));
      if (a !== st.from || b !== st.to) st = { from: a, to: Math.min(b, a + 999), out: [], gone: [] };
    };
    $('#dr-from', root).onchange = () => {
      range();
      paint();
    };
    $('#dr-to', root).onchange = () => {
      range();
      paint();
    };
    $('#dr-go', root).onclick = () => {
      if (rolling) return;
      const left = [];
      for (let n = st.from; n <= st.to; n++) if (!st.out.includes(n) && !st.gone.includes(n)) left.push(n);
      if (!left.length) return;
      rolling = true;
      keepAwake();
      const pick = left[rand(left.length)];
      const el = $('#dr-num', root);
      let k = 0;
      const iv = setInterval(() => {
        el.textContent = left[rand(left.length)];
        beep(500 + k * 12, 30, 'square', 0.04);
        if (++k > 22) {
          clearInterval(iv);
          st.out.push(pick);
          rolling = false;
          fanfare();
          buzz([60, 40, 60]);
          log('play:lucky-draw');
          paint();
        }
      }, 60);
    };
    $('#dr-redo', root).onclick = () => {
      const n = st.out.pop();
      if (n != null) st.gone.push(n);
      paint();
      toast(`${n}번은 빼고 다시 뽑아요.`);
    };
    $('#dr-reset', root).onclick = () => {
      st = { from: st.from, to: st.to, out: [], gone: [] };
      paint();
    };
  }
  paint();
}

// ───────── 도구: 윷 던지기 ─────────
function yutTool(root) {
  let st = store.get('pan.yut', { back: true, nak: false });
  const hist = [];
  const NAMES = ['모', '도', '개', '걸', '윷'];
  const MOVE = { 모: '다섯 칸 · 한 번 더!', 도: '한 칸', 개: '두 칸', 걸: '세 칸', 윷: '네 칸 · 한 번 더!', 빽도: '한 칸 뒤로', 낙: '무효! 다음 편에게' };
  function paint(sticks, name) {
    root.innerHTML = `<div class="panel" style="text-align:center">
      <div class="yut" id="yut">${(sticks || [0, 0, 0, 0]).map((f, i) => `<i class="${f ? 'flat' : 'round'}${st.back && i === 0 ? ' mark' : ''}"></i>`).join('')}</div>
      <div class="result-big"><strong id="yut-name">${name || '윷을 던져요'}</strong><p class="muted" id="yut-move">${name ? MOVE[name] : '도 · 개 · 걸 · 윷 · 모'}</p></div>
      <button class="btn coral big" id="yut-go">윷 던지기</button>
      <label class="switch" style="margin-top:12px"><span>빽도<small>표시한 윷가락 하나만 젖혀지면 한 칸 뒤로</small></span><input type="checkbox" id="yut-back" ${st.back ? 'checked' : ''}></label>
      <label class="switch"><span>낙<small>스무 번에 한 번쯤 윷이 판 밖으로 나가요</small></span><input type="checkbox" id="yut-nak" ${st.nak ? 'checked' : ''}></label></div>
      <div class="panel"><h2>던진 기록</h2><div class="chips" style="margin-top:8px">${hist.length ? hist.slice(0, 16).map((h) => `<span class="chip">${h}</span>`).join('') : '<span class="muted">아직 없어요.</span>'}</div></div>`;
    $('#yut-back', root).onchange = (e) => {
      st.back = e.target.checked;
      store.set('pan.yut', st);
    };
    $('#yut-nak', root).onchange = (e) => {
      st.nak = e.target.checked;
      store.set('pan.yut', st);
    };
    $('#yut-go', root).onclick = () => {
      keepAwake();
      const el = $('#yut', root);
      el.classList.add('toss');
      $('#yut-go', root).disabled = true;
      beep(300, 60, 'square', 0.05);
      setTimeout(() => {
        const s = [0, 1, 2, 3].map(() => (rand(100) < 60 ? 1 : 0));
        const flats = s.reduce((a, b) => a + b, 0);
        let nm = NAMES[flats];
        if (st.nak && rand(20) === 0) nm = '낙';
        else if (st.back && flats === 1 && s[0] === 1) nm = '빽도';
        hist.unshift(nm);
        if (nm === '윷' || nm === '모') fanfare();
        else beep(660, 120);
        buzz(40);
        log('play:yut');
        paint(s, nm);
      }, 650);
    };
  }
  paint();
}
export const TOOLS2 = { draw: drawTool, yut: yutTool };
