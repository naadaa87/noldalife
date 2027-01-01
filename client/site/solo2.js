// 혼자 놀기 2부(2027.01): 2048, 지뢰찾기, 과녁 맞히기, 순서 기억, 숫자 퍼즐, 10초 연타, 피하기 게임
import { $, $$, rand, shuffle, buzz, beep, fanfare } from './util.js';
import { R, intro, done, GAMES } from './solo.js';
import { move2048 } from './logic3.js';

const alive = (el) => el && document.body.contains(el);
const again = (id) => GAMES[id]();

// ───────── 2048 ─────────
function game2048() {
  intro('<h2>같은 숫자를 합쳐 2048 만들기</h2><p>화면을 밀면 타일이 모두 그쪽으로 움직여요. 더 움직일 수 없을 때까지의 점수가 기록이에요.</p>', () => {
    let g = new Array(16).fill(0);
    let score = 0;
    let won = false;
    const add = () => {
      const empty = g.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
      if (empty.length) g[empty[rand(empty.length)]] = rand(10) ? 2 : 4;
    };
    add();
    add();
    R().innerHTML = `<div class="s-hud"><span>점수 <b id="s-score">0</b></span><span>가장 큰 타일 <b id="s-max">2</b></span></div><div class="g2048" id="bd" tabindex="0"></div><p class="hint" style="text-align:center">화면을 밀거나 방향키를 눌러요.</p><div class="btn-row" style="justify-content:center"><button class="btn" id="g-end">그만하고 기록 남기기</button></div>`;
    const bd = $('#bd');
    const paint = () => {
      bd.innerHTML = g.map((v) => `<i class="t t${Math.min(v, 4096)}">${v || ''}</i>`).join('');
      $('#s-score').textContent = score.toLocaleString('ko-KR');
      $('#s-max').textContent = Math.max(...g);
    };
    const stuck = () => [0, 1, 2, 3].every((d) => !move2048(g, d).moved);
    const finish = () => {
      window.removeEventListener('keydown', key);
      done(score, `<p class="muted">가장 큰 타일 ${Math.max(...g)}</p>`);
    };
    const go = (d) => {
      if (!alive(bd)) return window.removeEventListener('keydown', key);
      const r = move2048(g, d);
      if (!r.moved) return;
      g = r.grid;
      score += r.gain;
      add();
      if (r.gain) {
        buzz(8);
        beep(420 + Math.min(600, r.gain), 40, 'sine', 0.06);
      }
      paint();
      if (!won && g.includes(2048)) {
        won = true;
        fanfare();
      }
      if (stuck()) setTimeout(finish, 500);
    };
    const key = (e) => {
      const d = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.key];
      if (d == null) return;
      e.preventDefault();
      go(d);
    };
    window.addEventListener('keydown', key);
    let sx = 0;
    let sy = 0;
    bd.addEventListener('pointerdown', (e) => {
      sx = e.clientX;
      sy = e.clientY;
      bd.setPointerCapture && bd.setPointerCapture(e.pointerId);
    });
    bd.addEventListener('pointerup', (e) => {
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
      go(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 0 : 2) : dy < 0 ? 1 : 3);
    });
    $('#g-end').onclick = finish;
    paint();
  });
}

// ───────── 지뢰찾기 ─────────
function mines() {
  const N = 9;
  const M = 10;
  intro('<h2>지뢰 열 개를 피해 모든 칸 열기</h2><p>숫자는 둘레 여덟 칸에 있는 지뢰 개수예요. 첫 칸은 어디를 눌러도 안전하고, 그때부터 시간이 흘러요.</p>', () => {
    let mine = null;
    const open = new Array(N * N).fill(false);
    const flag = new Array(N * N).fill(false);
    let flagMode = false;
    let t0 = 0;
    let over = false;
    let tick = 0;
    const near = (i) => {
      const r = Math.floor(i / N);
      const c = i % N;
      const out = [];
      for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if ((y !== r || x !== c) && y >= 0 && y < N && x >= 0 && x < N) out.push(y * N + x);
      return out;
    };
    const count = (i) => near(i).filter((j) => mine[j]).length;
    const lay = (safe) => {
      const ban = new Set([safe, ...near(safe)]);
      const spots = shuffle(Array.from({ length: N * N }, (_, i) => i).filter((i) => !ban.has(i))).slice(0, M);
      mine = new Array(N * N).fill(false);
      spots.forEach((i) => (mine[i] = true));
    };
    R().innerHTML = `<div class="s-hud"><span>남은 지뢰 <b id="s-score">${M}</b></span><span><b id="s-time">0.0</b>초</span></div><div class="mines" id="bd"></div><div class="btn-row" style="justify-content:center"><button class="btn" id="m-flag" aria-pressed="false">깃발 모드 꺼짐</button></div><p class="hint" style="text-align:center" id="m-msg">칸을 눌러 열어요. 깃발 모드를 켜면 지뢰 표시를 할 수 있어요.</p>`;
    const bd = $('#bd');
    const paint = (boom = -1) => {
      bd.innerHTML = open.map((o, i) => {
        if (over && mine && mine[i]) return `<button class="mc mine${i === boom ? ' boom' : ''}" disabled>●</button>`;
        if (o) {
          const n = count(i);
          return `<button class="mc open n${n}" disabled>${n || ''}</button>`;
        }
        return `<button class="mc${flag[i] ? ' flag' : ''}" data-i="${i}">${flag[i] ? '⚑' : ''}</button>`;
      }).join('');
      $('#s-score').textContent = M - flag.filter(Boolean).length;
    };
    const reveal = (i) => {
      const q = [i];
      while (q.length) {
        const k = q.pop();
        if (open[k] || flag[k]) continue;
        open[k] = true;
        if (count(k) === 0) q.push(...near(k));
      }
    };
    const end = (win, boom = -1) => {
      over = true;
      clearInterval(tick);
      paint(boom);
      if (win) {
        fanfare();
        return setTimeout(() => done(Math.max(3000, Math.round(performance.now() - t0))), 700);
      }
      buzz([200, 60, 260]);
      beep(110, 500, 'sawtooth', 0.16);
      $('#m-msg').innerHTML = '<b style="color:var(--coral)">지뢰를 밟았어요.</b> 실패한 판은 기록에 남지 않아요.';
      $('#m-flag').outerHTML = '<button class="btn coral big" id="m-again">다시 하기</button>';
      $('#m-again').onclick = () => again('mines');
    };
    bd.onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (!b || over) return;
      const i = +b.dataset.i;
      if (flagMode) {
        flag[i] = !flag[i];
        buzz(10);
        return paint();
      }
      if (flag[i]) return;
      if (!mine) {
        lay(i);
        t0 = performance.now();
        tick = setInterval(() => {
          const el = $('#s-time');
          if (!el) return clearInterval(tick);
          el.textContent = ((performance.now() - t0) / 1000).toFixed(1);
        }, 100);
      }
      if (mine[i]) return end(false, i);
      reveal(i);
      beep(520, 30, 'sine', 0.05);
      if (open.filter(Boolean).length === N * N - M) return end(true);
      paint();
    };
    $('#m-flag').onclick = (e) => {
      flagMode = !flagMode;
      e.currentTarget.setAttribute('aria-pressed', String(flagMode));
      e.currentTarget.textContent = flagMode ? '⚑ 깃발 모드 켜짐' : '깃발 모드 꺼짐';
      e.currentTarget.classList.toggle('dark', flagMode);
    };
    paint();
  });
}

// ───────── 과녁 맞히기 ─────────
function aim() {
  const TOTAL = 30;
  intro('<h2>과녁 서른 개를 가장 빨리!</h2><p>나타나는 과녁을 차례로 눌러요. 빗나가면 0.3초가 더해져요.</p>', () => {
    let hit = 0;
    let miss = 0;
    const t0 = performance.now();
    R().innerHTML = `<div class="s-hud"><span>맞힌 과녁 <b id="s-score">0</b> / ${TOTAL}</span><span>빗나감 <b id="s-miss">0</b></span></div><div class="aim" id="bd"><button class="target" id="tg" aria-label="과녁"></button></div>`;
    const bd = $('#bd');
    const tg = $('#tg');
    const place = () => {
      const size = Math.round(66 - (hit / TOTAL) * 26);
      const w = bd.clientWidth - size - 8;
      const h = bd.clientHeight - size - 8;
      tg.style.width = tg.style.height = `${size}px`;
      tg.style.left = `${4 + rand(Math.max(1, w))}px`;
      tg.style.top = `${4 + rand(Math.max(1, h))}px`;
    };
    bd.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.target === tg) {
        hit++;
        buzz(10);
        beep(600 + hit * 12, 30, 'sine', 0.06);
        $('#s-score').textContent = hit;
        if (hit >= TOTAL) return done(Math.round(performance.now() - t0) + miss * 300, `<p class="muted">빗나간 횟수 ${miss}번(+${(miss * 0.3).toFixed(1)}초)</p>`);
        place();
      } else {
        miss++;
        $('#s-miss').textContent = miss;
        bd.classList.remove('shake');
        void bd.offsetWidth;
        bd.classList.add('shake');
      }
    });
    place();
  });
}

// ───────── 순서 기억 ─────────
function simon() {
  const TONE = [392, 523, 659, 784];
  intro('<h2>불이 켜진 순서를 그대로!</h2><p>단계마다 순서가 하나씩 길어져요. 틀릴 때까지 통과한 단계가 기록이에요.</p>', () => {
    const seq = [];
    let pos = 0;
    let input = false;
    R().innerHTML = `<div class="s-hud"><span>통과한 단계 <b id="s-score">0</b></span><span id="s-say">잘 보세요</span></div><div class="simon" id="bd">${[0, 1, 2, 3].map((i) => `<button class="sp sp${i}" data-p="${i}" aria-label="단추 ${i + 1}"></button>`).join('')}</div>`;
    const bd = $('#bd');
    const pads = $$('.sp', bd);
    const flash = (i, ms) => {
      pads[i].classList.add('lit');
      beep(TONE[i], ms * 0.8, 'sine', 0.12);
      setTimeout(() => pads[i] && pads[i].classList.remove('lit'), ms * 0.7);
    };
    const play = () => {
      input = false;
      $('#s-say').textContent = '잘 보세요';
      seq.push(rand(4));
      const gap = Math.max(300, 620 - seq.length * 22);
      seq.forEach((p, k) => setTimeout(() => alive(bd) && flash(p, gap), 500 + k * gap));
      setTimeout(() => {
        if (!alive(bd)) return;
        input = true;
        pos = 0;
        $('#s-say').textContent = '따라 눌러요';
      }, 500 + seq.length * gap);
    };
    bd.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-p]');
      if (!b || !input) return;
      e.preventDefault();
      const p = +b.dataset.p;
      flash(p, 260);
      if (p !== seq[pos]) {
        input = false;
        buzz([120, 60, 120]);
        beep(160, 400, 'square', 0.08);
        return setTimeout(() => done(seq.length - 1), 500);
      }
      pos++;
      if (pos >= seq.length) {
        input = false;
        $('#s-score').textContent = seq.length;
        setTimeout(play, 500);
      }
    });
    play();
  });
}

// ───────── 숫자 퍼즐(8퍼즐) ─────────
function puzzle8() {
  intro('<h2>1부터 8까지 순서대로</h2><p>빈칸 옆 숫자를 누르면 밀려요. 첫 숫자를 움직이는 순간부터 시간이 흘러요.</p>', () => {
    const g = [1, 2, 3, 4, 5, 6, 7, 8, 0];
    const adj = (i) => [i - 3, i + 3, i % 3 ? i - 1 : -1, i % 3 < 2 ? i + 1 : -1].filter((j) => j >= 0 && j < 9);
    let hole = 8;
    let prev = -1;
    for (let k = 0; k < 140; k++) {
      const opts = adj(hole).filter((j) => j !== prev);
      const j = opts[rand(opts.length)];
      g[hole] = g[j];
      g[j] = 0;
      prev = hole;
      hole = j;
    }
    if (g.every((v, i) => v === (i + 1) % 9)) {
      g[8] = g[7];
      g[7] = 0;
      hole = 7;
    }
    let moves = 0;
    let t0 = 0;
    let tick = 0;
    R().innerHTML = `<div class="s-hud"><span>움직인 횟수 <b id="s-score">0</b></span><span><b id="s-time">0.0</b>초</span></div><div class="puz8" id="bd"></div>`;
    const bd = $('#bd');
    const paint = () => (bd.innerHTML = g.map((v, i) => (v ? `<button class="pz${v === i + 1 ? ' ok' : ''}" data-i="${i}">${v}</button>` : '<span class="pz hole"></span>')).join(''));
    bd.onclick = (e) => {
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const i = +b.dataset.i;
      if (!adj(i).includes(hole)) return;
      if (!t0) {
        t0 = performance.now();
        tick = setInterval(() => {
          const el = $('#s-time');
          if (!el) return clearInterval(tick);
          el.textContent = ((performance.now() - t0) / 1000).toFixed(1);
        }, 100);
      }
      g[hole] = g[i];
      g[i] = 0;
      hole = i;
      moves++;
      buzz(8);
      beep(500, 25, 'sine', 0.05);
      $('#s-score').textContent = moves;
      paint();
      if (g.every((v, k) => v === (k + 1) % 9)) {
        clearInterval(tick);
        fanfare();
        setTimeout(() => done(Math.max(2000, Math.round(performance.now() - t0)), `<p class="muted">${moves}번 움직였어요</p>`), 400);
      }
    };
    paint();
  });
}

// ───────── 10초 연타 ─────────
function tap10() {
  intro('<h2>10초 동안 최대한 많이!</h2><p>단추를 처음 누르는 순간 10초가 시작돼요. 두 손가락을 번갈아 써도 좋아요.</p>', () => {
    let n = 0;
    let t0 = 0;
    let ended = false;
    R().innerHTML = `<div class="s-hud"><span>누른 횟수 <b id="s-score">0</b></span><span><b id="s-time">10.0</b>초</span></div><button type="button" class="tap10" id="pad"><b id="tp-n">눌러서 시작</b></button>`;
    const pad = $('#pad');
    const loop = () => {
      if (!alive(pad) || ended) return;
      const left = Math.max(0, 10000 - (performance.now() - t0));
      $('#s-time').textContent = (left / 1000).toFixed(1);
      if (left <= 0) {
        ended = true;
        beep(220, 300);
        buzz([120, 60, 120]);
        return done(n, `<p class="muted">1초에 ${(n / 10).toFixed(1)}번</p>`);
      }
      requestAnimationFrame(loop);
    };
    pad.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (ended) return;
      if (!t0) {
        t0 = performance.now();
        requestAnimationFrame(loop);
      }
      n++;
      $('#s-score').textContent = n;
      $('#tp-n').textContent = n;
      pad.classList.toggle('alt');
    });
  });
}

// ───────── 피하기 게임 ─────────
function dodge() {
  intro('<h2>떨어지는 것을 피해 오래 버티기</h2><p>화면 왼쪽을 누르고 있으면 왼쪽으로, 오른쪽을 누르고 있으면 오른쪽으로 움직여요. 방향키도 돼요.</p>', () => {
    const W = 320;
    const H = 420;
    R().innerHTML = `<div class="s-hud"><span>버틴 시간 <b id="s-score">0.0</b>초</span><span id="s-lv">1단계</span></div><canvas class="dodge" id="cv" width="${W}" height="${H}"></canvas><p class="hint" style="text-align:center">왼쪽·오른쪽을 누르고 있으면 움직여요.</p>`;
    const cv = $('#cv');
    const ctx = cv.getContext('2d');
    const me = { x: W / 2, w: 26, h: 26 };
    let dir = 0;
    const keys = new Set();
    const drops = [];
    let t0 = 0;
    let last = 0;
    let spawn = 0;
    let dead = false;
    const press = (e) => {
      const r = cv.getBoundingClientRect();
      dir = e.clientX - r.left < r.width / 2 ? -1 : 1;
    };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
      press(e);
    });
    cv.addEventListener('pointermove', (e) => e.buttons && press(e));
    const up = () => (dir = 0);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    const kd = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        keys.add(e.key);
      }
    };
    const ku = (e) => keys.delete(e.key);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    const stop = () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
    const loop = (t) => {
      if (!alive(cv)) return stop();
      if (!t0) {
        t0 = t;
        last = t;
      }
      const dt = Math.min(40, t - last) / 1000;
      last = t;
      const el = (t - t0) / 1000;
      const lv = 1 + Math.floor(el / 10);
      const kdir = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      me.x = Math.max(me.w / 2, Math.min(W - me.w / 2, me.x + (dir || kdir) * 230 * dt));
      spawn -= dt;
      if (spawn <= 0) {
        spawn = Math.max(0.16, 0.62 - lv * 0.055) * (0.6 + Math.random() * 0.8);
        const r = 9 + Math.random() * 7;
        drops.push({ x: r + Math.random() * (W - 2 * r), y: -r, r, v: 120 + lv * 26 + Math.random() * 70, c: rand(3) });
      }
      ctx.fillStyle = '#f7f6f0';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e3e1d8';
      ctx.fillRect(0, H - 8, W, 8);
      for (let i = drops.length - 1; i >= 0; i--) {
        const d = drops[i];
        d.y += d.v * dt;
        if (d.y - d.r > H) {
          drops.splice(i, 1);
          continue;
        }
        ctx.fillStyle = ['#15171b', '#f88a72', '#f2cc12'][d.c];
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        const rx = me.x - me.w / 2;
        const ry = H - 8 - me.h;
        const cx = Math.max(rx, Math.min(d.x, rx + me.w));
        const cy = Math.max(ry, Math.min(d.y, ry + me.h));
        if (Math.hypot(d.x - cx, d.y - cy) < d.r - 2) dead = true;
      }
      ctx.fillStyle = '#2445ec';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(me.x - me.w / 2, H - 8 - me.h, me.w, me.h, 7);
      else ctx.rect(me.x - me.w / 2, H - 8 - me.h, me.w, me.h);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(me.x - 7, H - 8 - me.h + 8, 4, 5);
      ctx.fillRect(me.x + 3, H - 8 - me.h + 8, 4, 5);
      $('#s-score').textContent = el.toFixed(1);
      $('#s-lv').textContent = `${lv}단계`;
      if (dead) {
        stop();
        buzz([200, 60, 200]);
        beep(140, 400, 'sawtooth', 0.14);
        return setTimeout(() => done(Math.round(el * 1000), `<p class="muted">${lv}단계까지 갔어요</p>`), 350);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}

export const SOLO2 = { 2048: game2048, mines, aim, simon, puzzle8, tap10, dodge };
