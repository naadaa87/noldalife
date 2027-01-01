// 혼자 하는 게임 11종 — 기록이 남고 랭킹에 올라간다
import { $, $$, esc, store, rand, shuffle, toast, buzz, beep, keepAwake, pageData } from './util.js';
import { api, me, reportSolo, avatar } from './api.js';
import { soloById, fmtScore } from '../../content/levels.mjs';
import { chosung } from '../../src/games/chosung-check.js';

export const R = () => document.getElementById('solo');
let gid = '';

// 줄어드는 시간 막대. cut(ms) 로 벌점 시간을 뺄 수 있다.
function clock(sec, onEnd) {
  let end = performance.now() + sec * 1000;
  let stopped = false;
  const el = $('#s-time');
  const bar = $('#s-bar');
  const loop = () => {
    if (stopped) return;
    const left = Math.max(0, end - performance.now());
    if (el) el.textContent = (left / 1000).toFixed(1);
    if (bar) bar.style.transform = `scaleX(${left / (sec * 1000)})`;
    if (left <= 0) {
      stopped = true;
      beep(220, 300);
      buzz([120, 60, 120]);
      return onEnd();
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return { cut: (ms) => (end -= ms), stop: () => (stopped = true) };
}
const hud = (label) => `<div class="s-hud"><span>${label} <b id="s-score">0</b></span><span><b id="s-time">-</b>초</span></div><div class="timer-bar"><i id="s-bar" style="transform-origin:left"></i></div>`;

export function intro(html, start, label = '시작') {
  const s = soloById[gid];
  const mine = store.get(`pan.solo.${gid}`, null);
  R().innerHTML = `<div class="panel s-intro">${html}${mine != null ? `<p class="muted">내 최고 기록 <b>${esc(fmtScore(gid, mine))}</b></p>` : ''}<button class="btn coral big" id="s-go">${label}</button></div>`;
  $('#s-go').onclick = () => {
    keepAwake();
    start();
  };
  void s;
}

export async function done(score, extra = '', { submit = true } = {}) {
  const s = soloById[gid];
  const prev = store.get(`pan.solo.${gid}`, null);
  const better = prev == null || (s.better === 'low' ? score < prev : score > prev);
  if (submit && better) store.set(`pan.solo.${gid}`, score);
  R().innerHTML = `<div class="panel result-big s-result"><small>${esc(s.name)}</small><strong>${esc(fmtScore(gid, score))}</strong>
    ${extra}
    <p class="s-best">${!submit ? '연습 모드라 기록에는 남지 않아요.' : better ? (prev == null ? '첫 기록이에요!' : `내 최고 기록을 새로 썼어요! (전 기록 ${esc(fmtScore(gid, prev))})`) : `내 최고 기록 ${esc(fmtScore(gid, prev))}`}</p>
    <p class="muted" id="s-rank"></p>
    <div class="btn-row"><button class="btn coral" id="s-again">다시 하기</button><a class="btn" href="/rank?kind=game&game=${gid}">순위 보기</a><a class="btn" href="/solo">다른 게임</a></div></div>`;
  $('#s-again').onclick = () => GAMES[gid]();
  if (!submit) return;
  const r = await reportSolo(gid, score);
  const el = $('#s-rank');
  if (!el) return;
  if (r.guest) el.innerHTML = `<a href="/login?next=${encodeURIComponent(location.pathname)}">로그인</a>하면 기록이 랭킹에 올라가고 포인트도 받아요.`;
  else if (r.error) el.textContent = r.error;
  else if (r.rank) el.textContent = `전체 ${r.total}명 중 ${r.rank}위예요.`;
  board();
}

async function board() {
  const el = document.getElementById('solo-board');
  if (!el) return;
  const r = await api(`/api/rank?kind=game&game=${gid}`);
  if (r.error) return;
  const m = await me();
  el.innerHTML = r.rows.length
    ? `<ol class="rank-list small">${r.rows.slice(0, 10).map((x, i) => `<li class="${i < 3 ? `top t${i + 1}` : ''}${m.user && m.user.id === x.id ? ' mine' : ''}"><span class="no">${i + 1}</span>${avatar(x, 28)}<span class="who"><b>${esc(x.nick)}</b><small>Lv.${x.lv}</small></span><b class="val">${esc(fmtScore(gid, x.value))}</b></li>`).join('')}</ol>`
    : '<p class="muted">아직 기록이 없어요. 첫 번째 기록의 주인공이 되어 보세요.</p>';
}

// ───────── 1. 반응속도 ─────────
function reaction() {
  intro('<h2>초록이 되면 바로 터치!</h2><p>다섯 번 재서 평균을 내요. 미리 누르면 그 판은 다시 해요.</p>', () => {
    const times = [];
    let t0 = 0;
    let timer = 0;
    let state = 'wait';
    R().innerHTML = `<button type="button" class="react wait" id="pad"><b id="r-t">기다려요…</b><small id="r-s">1 / 5</small></button>`;
    const pad = $('#pad');
    const arm = () => {
      state = 'wait';
      pad.className = 'react wait';
      $('#r-t').textContent = '기다려요…';
      $('#r-s').textContent = `${times.length + 1} / 5`;
      timer = setTimeout(() => {
        state = 'go';
        pad.className = 'react go';
        $('#r-t').textContent = '지금!';
        t0 = performance.now();
      }, 1800 + rand(3200));
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (state === 'wait') {
        clearTimeout(timer);
        state = 'early';
        pad.className = 'react early';
        $('#r-t').textContent = '너무 빨랐어요';
        $('#r-s').textContent = '눌러서 다시';
      } else if (state === 'go') {
        const ms = Math.round(performance.now() - t0);
        times.push(ms);
        buzz(15);
        state = 'show';
        pad.className = 'react show';
        $('#r-t').textContent = `${ms}ms`;
        $('#r-s').textContent = times.length >= 5 ? '눌러서 결과 보기' : '눌러서 다음';
      } else if (state === 'early') arm();
      else if (state === 'show') {
        if (times.length >= 5) {
          const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
          done(Math.max(100, avg), `<p class="muted">${times.map((t) => `${t}ms`).join(' · ')}</p>`);
        } else arm();
      }
    });
    arm();
  });
}

// ───────── 2. 1부터 25까지 ─────────
function order25() {
  intro('<h2>1부터 25까지 순서대로</h2><p>뒤섞인 숫자를 1부터 차례로 눌러요. 걸린 시간이 기록이에요.</p>', () => {
    const nums = shuffle(Array.from({ length: 25 }, (_, i) => i + 1));
    let next = 1;
    const t0 = performance.now();
    R().innerHTML = `<div class="s-hud"><span>다음 숫자 <b id="s-next">1</b></span><span><b id="s-el">0.0</b>초</span></div><div class="grid5" id="g">${nums.map((n) => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div>`;
    const iv = setInterval(() => {
      const el = $('#s-el');
      if (el) el.textContent = ((performance.now() - t0) / 1000).toFixed(1);
    }, 100);
    $('#g').addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-n]');
      if (!b) return;
      e.preventDefault();
      if (Number(b.dataset.n) !== next) {
        b.classList.add('no');
        setTimeout(() => b.classList.remove('no'), 250);
        return buzz(40);
      }
      b.classList.add('ok');
      b.disabled = true;
      next++;
      if (next > 25) {
        clearInterval(iv);
        return done(Math.round(performance.now() - t0));
      }
      $('#s-next').textContent = next;
    });
  });
}

// ───────── 3. 카드 짝 맞추기 ─────────
const FACES = ['🍎', '🍋', '🍇', '🍉', '🥕', '🌽', '🍩', '🧀', '🐶', '🐱', '🐸', '🐧', '⚽', '🎈', '🚗', '⭐'];
function memory() {
  intro('<h2>같은 그림 여덟 쌍 찾기</h2><p>카드를 두 장씩 열어 짝을 맞춰요. 첫 카드를 열 때부터 시간이 흘러요.</p>', () => {
    const faces = shuffle(FACES).slice(0, 8);
    const deck = shuffle([...faces, ...faces]);
    let open = [];
    let lock = false;
    let found = 0;
    let moves = 0;
    let t0 = 0;
    R().innerHTML = `<div class="s-hud"><span>뒤집은 횟수 <b id="s-score">0</b></span><span><b id="s-el">0.0</b>초</span></div><div class="grid4 mem" id="g">${deck.map((f, i) => `<button type="button" data-i="${i}" aria-label="카드"><span>${f}</span></button>`).join('')}</div>`;
    const iv = setInterval(() => {
      const el = $('#s-el');
      if (el && t0) el.textContent = ((performance.now() - t0) / 1000).toFixed(1);
    }, 100);
    $('#g').addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b || lock || b.classList.contains('open')) return;
      if (!t0) t0 = performance.now();
      b.classList.add('open');
      open.push(b);
      if (open.length < 2) return;
      moves++;
      $('#s-score').textContent = moves;
      const [a, c] = open;
      if (deck[a.dataset.i] === deck[c.dataset.i]) {
        a.classList.add('hit');
        c.classList.add('hit');
        open = [];
        found++;
        beep(880, 60);
        if (found === 8) {
          clearInterval(iv);
          setTimeout(() => done(Math.round(performance.now() - t0), `<p class="muted">${moves}번 만에 다 찾았어요.</p>`), 350);
        }
      } else {
        lock = true;
        setTimeout(() => {
          a.classList.remove('open');
          c.classList.remove('open');
          open = [];
          lock = false;
        }, 650);
      }
    });
  });
}

// ───────── 4. 10초 맞추기 ─────────
function timing10() {
  intro('<h2>정확히 10초에 멈추기</h2><p>3초가 지나면 숫자가 가려져요. 속으로 세다가 10초라고 생각할 때 멈춰요.</p>', () => {
    const t0 = performance.now();
    let live = true;
    R().innerHTML = `<div class="panel" style="text-align:center"><div class="timer-face" id="tf">0.00</div><button class="btn coral big" id="stop" style="margin-top:16px">멈춤</button><p class="hint">목표는 10.000초</p></div>`;
    const loop = () => {
      if (!live) return;
      const t = (performance.now() - t0) / 1000;
      $('#tf').textContent = t < 3 ? t.toFixed(2) : '?.??';
      if (t > 30) {
        live = false;
        return timing10();
      }
      requestAnimationFrame(loop);
    };
    loop();
    $('#stop').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (!live) return;
      live = false;
      const t = performance.now() - t0;
      const diff = Math.round(Math.abs(t - 10000));
      done(Math.min(10000, diff), `<p class="muted">멈춘 시간 ${(t / 1000).toFixed(3)}초 (${t < 10000 ? '조금 빨랐어요' : '조금 늦었어요'})</p>`);
    });
  });
}

// ───────── 5. 숫자 야구 ─────────
function baseball() {
  let len = store.get('pan.bb.len', 3);
  intro(`<h2>숨은 숫자를 맞혀라</h2><p>서로 다른 숫자 ${'<b id="bb-n">' + len + '</b>'}개를 맞혀요. 숫자와 자리가 맞으면 스트라이크, 숫자만 맞으면 볼.</p><div class="seg" id="bb-len" style="width:200px;margin:0 auto 10px"><button data-v="3" aria-pressed="${len === 3}">세 자리</button><button data-v="4" aria-pressed="${len === 4}">네 자리(연습)</button></div>`, () => {
    const ans = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, len);
    let cur = [];
    const hist = [];
    R().innerHTML = `<div class="panel"><div class="bb-cur" id="bb-cur"></div>
      <div class="keypad" id="kp">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-k="${n}">${n}</button>`).join('')}<button type="button" data-k="del">지움</button><button type="button" data-k="0">0</button><button type="button" data-k="go" class="go">던지기</button></div>
      <ol class="bb-hist" id="bb-hist"></ol></div>`;
    const paint = () => {
      $('#bb-cur').innerHTML = Array.from({ length: len }, (_, i) => `<span>${cur[i] ?? ''}</span>`).join('');
      $$('#kp [data-k]').forEach((b) => (b.disabled = /^\d$/.test(b.dataset.k) && cur.includes(Number(b.dataset.k))));
    };
    paint();
    $('#kp').onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      const k = b.dataset.k;
      if (k === 'del') cur.pop();
      else if (k === 'go') {
        if (cur.length < len) return toast(`숫자 ${len}개를 골라 주세요.`);
        const st = cur.filter((n, i) => ans[i] === n).length;
        const ball = cur.filter((n, i) => ans[i] !== n && ans.includes(n)).length;
        hist.unshift({ g: cur.join(''), st, ball });
        $('#bb-hist').innerHTML = hist.map((h, i) => `<li><span>${hist.length - i}</span><b>${h.g}</b><em>${h.st === 0 && h.ball === 0 ? '아웃' : `${h.st}S ${h.ball}B`}</em></li>`).join('');
        if (st === len) return done(hist.length, `<p class="muted">정답은 ${ans.join('')}</p>`, { submit: len === 3 });
        if (hist.length >= 30) return done(30, `<p class="muted">정답은 ${ans.join('')}였어요.</p>`, { submit: false });
        cur = [];
      } else if (cur.length < len) cur.push(Number(k));
      paint();
    };
  });
  $('#bb-len').onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    len = Number(b.dataset.v);
    store.set('pan.bb.len', len);
    $$('#bb-len [data-v]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $('#bb-n').textContent = len;
  };
}

// 60초·30초 동안 보기 중에 고르는 게임 공통
function choiceRun({ sec, label, make, penalty = 2000 }) {
  let score = 0;
  R().innerHTML = `${hud(label)}<div class="panel s-q" id="q"></div>`;
  const c = clock(sec, () => done(score));
  const next = () => {
    const q = make(score);
    $('#q').innerHTML = `${q.html}<div class="opts${q.cls ? ` ${q.cls}` : ''}">${q.opts.map((o, i) => `<button type="button" class="btn big" data-o="${i}">${o}</button>`).join('')}</div>`;
    $('#q').onclick = (e) => {
      const b = e.target.closest('[data-o]');
      if (!b) return;
      if (Number(b.dataset.o) === q.answer) {
        score++;
        $('#s-score').textContent = score;
        beep(880, 50);
        next();
      } else {
        c.cut(penalty);
        buzz(60);
        b.classList.add('no');
        b.disabled = true;
      }
    };
  };
  next();
}

// ───────── 6. 암산 60초 ─────────
function mathGame() {
  intro('<h2>60초 암산</h2><p>보기에서 정답을 골라요. 틀리면 2초가 줄어요.</p>', () =>
    choiceRun({
      sec: 60,
      label: '맞힌 개수',
      make(n) {
        const lv = Math.floor(n / 10);
        const op = pick3(lv);
        let a;
        let b;
        let ans;
        if (op === '×') {
          a = 2 + rand(8 + Math.min(lv, 3) * 2);
          b = 2 + rand(8);
          ans = a * b;
        } else {
          const max = 10 + lv * 15;
          a = 3 + rand(max);
          b = 2 + rand(max);
          if (op === '−' && b > a) [a, b] = [b, a];
          ans = op === '+' ? a + b : a - b;
        }
        const set = new Set([ans]);
        while (set.size < 4) {
          const d = [1, 2, 10, -1, -2, -10, 3, -3][rand(8)];
          if (ans + d >= 0) set.add(ans + d);
        }
        const opts = shuffle([...set]);
        return { html: `<div class="big-num" style="font-size:clamp(44px,13vw,72px)">${a} ${op} ${b}</div>`, opts, answer: opts.indexOf(ans), cls: 'two' };
      },
    }),
  );
}
const pick3 = (lv) => (lv < 1 ? ['+', '−'][rand(2)] : ['+', '−', '×'][rand(3)]);

// ───────── 7. 다른 색 찾기 ─────────
function oddcolor() {
  intro('<h2>다른 색 하나 찾기</h2><p>밝기가 살짝 다른 칸을 찾아 눌러요. 30초 동안 몇 단계까지 갈까요? 틀리면 2초가 줄어요.</p>', () => {
    let stage = 0;
    R().innerHTML = `${hud('단계')}<div class="odd" id="g"></div>`;
    const c = clock(30, () => done(stage));
    const next = () => {
      const size = Math.min(7, 2 + Math.floor(stage / 3));
      const hue = rand(360);
      const light = 42 + rand(16);
      const diff = Math.max(3, 18 - stage * 0.6) * (rand(2) ? 1 : -1);
      const odd = rand(size * size);
      const g = $('#g');
      g.style.gridTemplateColumns = `repeat(${size}, 1fr)`;
      g.innerHTML = Array.from({ length: size * size }, (_, i) => `<button type="button" data-i="${i}" style="background:hsl(${hue} 65% ${i === odd ? light + diff : light}%)" aria-label="칸"></button>`).join('');
      g.onpointerdown = (e) => {
        const b = e.target.closest('[data-i]');
        if (!b) return;
        e.preventDefault();
        if (Number(b.dataset.i) === odd) {
          stage++;
          $('#s-score').textContent = stage;
          beep(880, 40);
          next();
        } else {
          c.cut(2000);
          buzz(60);
        }
      };
    };
    next();
  });
}

// ───────── 8. 색깔 글자 ─────────
const COLORS = [['빨강', '#e03131'], ['파랑', '#1c7ed6'], ['초록', '#2f9e44'], ['보라', '#7048e8']];
function stroop() {
  intro('<h2>글자의 색을 골라요</h2><p>글자의 뜻이 아니라 <b>칠해진 색</b>을 골라요. 30초, 틀리면 2초가 줄어요.</p>', () =>
    choiceRun({
      sec: 30,
      label: '맞힌 개수',
      make() {
        const word = rand(4);
        let ink = rand(4);
        if (rand(4) && ink === word) ink = (ink + 1 + rand(3)) % 4;
        return { html: `<div class="big-word" style="color:${COLORS[ink][1]};font-size:clamp(56px,18vw,96px)">${COLORS[word][0]}</div>`, opts: COLORS.map((x) => x[0]), answer: ink, cls: 'two' };
      },
    }),
  );
}

// ───────── 9. 숫자 기억 ─────────
function digits() {
  intro('<h2>숫자를 외워요</h2><p>잠깐 보여 주는 숫자를 그대로 입력해요. 맞히면 한 자리씩 늘어나요.</p>', () => {
    let len = 3;
    let best = 0;
    const round = () => {
      const num = Array.from({ length: len }, (_, i) => (i === 0 ? 1 + rand(9) : rand(10))).join('');
      R().innerHTML = `<div class="panel" style="text-align:center"><p class="muted">${len}자리</p><div class="big-num dg" id="dg">${num}</div><div class="timer-bar"><i id="dbar"></i></div></div>`;
      const ms = 900 + len * 450;
      const bar = $('#dbar');
      bar.style.transition = `transform ${ms}ms linear`;
      requestAnimationFrame(() => (bar.style.transform = 'scaleX(0)'));
      setTimeout(() => {
        let cur = '';
        R().innerHTML = `<div class="panel"><p class="muted" style="text-align:center">${len}자리 숫자를 입력해요</p><div class="dg-in" id="in"></div>
          <div class="keypad" id="kp">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-k="${n}">${n}</button>`).join('')}<button type="button" data-k="del">지움</button><button type="button" data-k="0">0</button><button type="button" data-k="go" class="go">확인</button></div></div>`;
        const paint = () => ($('#in').textContent = cur || ' ');
        paint();
        $('#kp').onclick = (e) => {
          const b = e.target.closest('[data-k]');
          if (!b) return;
          const k = b.dataset.k;
          if (k === 'del') cur = cur.slice(0, -1);
          else if (k === 'go') {
            if (cur === num) {
              best = len;
              len++;
              beep(880, 80);
              return len > 30 ? done(best) : round();
            }
            return done(best, `<p class="muted">정답 ${num}<br>입력 ${cur || '(없음)'}</p>`);
          } else if (cur.length < len) cur += k;
          paint();
        };
      }, ms);
    };
    round();
  });
}

// ───────── 10. 두더지 잡기 ─────────
function mole() {
  intro('<h2>두더지 잡기</h2><p>30초 동안 올라오는 두더지를 눌러 잡아요. 빈 구멍을 누르면 1초가 줄어요.</p>', () => {
    let score = 0;
    let live = true;
    R().innerHTML = `${hud('잡은 수')}<div class="moles" id="g">${Array.from({ length: 9 }, (_, i) => `<button type="button" data-i="${i}" aria-label="구멍"><span></span></button>`).join('')}</div>`;
    const holes = $$('#g [data-i]');
    const t0 = performance.now();
    const c = clock(30, () => {
      live = false;
      done(score);
    });
    const pop = () => {
      if (!live) return;
      const el = (performance.now() - t0) / 1000;
      const stay = Math.max(380, 900 - el * 17);
      const free = holes.filter((h) => !h.classList.contains('up'));
      const n = el > 12 && rand(4) === 0 ? 2 : 1;
      shuffle(free).slice(0, n).forEach((h) => {
        h.classList.add('up');
        setTimeout(() => h.classList.remove('up'), stay);
      });
      setTimeout(pop, Math.max(300, 760 - el * 14));
    };
    pop();
    $('#g').addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b || !live) return;
      e.preventDefault();
      if (b.classList.contains('up')) {
        b.classList.remove('up');
        b.classList.add('hit');
        setTimeout(() => b.classList.remove('hit'), 160);
        score++;
        $('#s-score').textContent = score;
        buzz(12);
        beep(700, 40);
      } else c.cut(1000);
    });
  });
}

// ───────── 11. 초성 타임어택 ─────────
function chosungSolo() {
  const d = pageData();
  const bank = (d.bank || []).filter(([, a]) => Array.from(a.replace(/\s/g, '')).length >= 2);
  intro('<h2>초성 타임어택</h2><p>초성에 맞는 단어를 보기에서 골라요. 60초, 틀리면 2초가 줄어요.</p>', () => {
    let queue = [];
    choiceRun({
      sec: 60,
      label: '맞힌 개수',
      make() {
        if (!queue.length) queue = shuffle(bank.slice());
        const [topic, ans] = queue.pop();
        const len = Array.from(ans).length;
        const cs = chosung(ans);
        const same = shuffle(bank.filter(([t, a]) => a !== ans && Array.from(a).length === len && chosung(a) !== cs && t === topic));
        const other = shuffle(bank.filter(([t, a]) => a !== ans && Array.from(a).length === len && chosung(a) !== cs && t !== topic));
        const wrong = [...same, ...other].slice(0, 3).map((x) => x[1]);
        while (wrong.length < 3) wrong.push(shuffle(bank)[0][1]);
        const opts = shuffle([ans, ...wrong]);
        const tl = (d.topics || []).find((t) => t.id === topic);
        return { html: `<p class="muted" style="text-align:center">${esc(tl ? tl.label : '')}</p><div class="big-word" style="letter-spacing:.12em;font-size:clamp(40px,12vw,68px)">${esc(cs)}</div>`, opts: opts.map(esc), answer: opts.indexOf(ans), cls: 'two' };
      },
    });
  });
}

export const GAMES = { reaction, order25, memory, timing10, baseball, math: mathGame, oddcolor, stroop, digits, mole, 'chosung-solo': chosungSolo };

export function initSolo() {
  const root = R();
  if (!root) return;
  gid = root.dataset.game;
  if (!GAMES[gid]) return;
  GAMES[gid]();
  board();
}

// 목록 화면: 내 기록과 1위 기록 채우기
export async function initSoloIndex() {
  const r = await api('/api/solo/tops');
  $$('[data-solo]').forEach((el) => {
    const id = el.dataset.solo;
    const local = store.get(`pan.solo.${id}`, null);
    const mine = r.mine && r.mine[id] != null ? r.mine[id] : local;
    const top = r.tops && r.tops[id] && r.tops[id].top;
    const slot = $('.solo-meta', el);
    if (slot) slot.innerHTML = `<span>내 기록 <b>${mine != null ? esc(fmtScore(id, mine)) : '-'}</b></span><span>1위 <b>${top ? `${esc(fmtScore(id, top.best))} · ${esc(top.nick)}` : '-'}</b></span>`;
  });
}
