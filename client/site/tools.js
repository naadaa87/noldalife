// 랜덤 도구: 사다리, 룰렛, 제비·폭탄, 손가락, 병, 팀, 순서, 타이머, 점수판, 벌칙 룰렛
import { $, $$, esc, store, rand, shuffle, pick, toast, log, buzz, beep, fanfare, keepAwake, seg, lines, pageData } from './util.js';
import { getMode, maxLevel, onMode, setMode } from './mode.js';

const PALETTE = ['#2445ec', '#15171b', '#ffe24a', '#f88a72', '#1e9e6a', '#8a5cf6', '#e0457b', '#0ea5b7', '#6b7079', '#b45309'];
const TEAM_NAMES = ['빨강팀', '검정팀', '노랑팀', '파랑팀', '초록팀', '보라팀', '분홍팀', '하늘팀', '회색팀', '갈색팀'];
const penaltyLink = '<a class="btn" href="/penalty">벌칙 룰렛 돌리기</a>';

function nameList(raw, count) {
  const l = lines(raw, 40);
  if (l.length >= 2) return l;
  return Array.from({ length: count }, (_, i) => `${i + 1}번`);
}

// ───────── 사다리 ─────────
function ladder(root) {
  const saved = store.get('pan.ladder', null) || { names: '민지\n준호\n서연\n도윤', goals: '설거지\n꽝\n꽝\n꽝' };
  root.innerHTML = `
  <div class="panel">
    <div class="row" style="align-items:start">
      <label><b>참가자</b><textarea class="ta" id="ld-names" rows="5" placeholder="한 줄에 한 명">${esc(saved.names)}</textarea></label>
      <label><b>결과</b><textarea class="ta" id="ld-goals" rows="5" placeholder="한 줄에 하나(모자라면 꽝)">${esc(saved.goals)}</textarea></label>
    </div>
    <p class="hint">줄바꿈이나 쉼표로 나눠요. 2~30명. 결과가 모자라면 ‘꽝’으로 채워요.</p>
    <button class="btn coral big" id="ld-make" style="margin-top:12px">사다리 만들기</button>
  </div>
  <div id="ld-out" style="margin-top:12px"></div>`;
  $('#ld-make', root).onclick = () => {
    const names = lines($('#ld-names', root).value, 30);
    let goals = lines($('#ld-goals', root).value, 30);
    if (names.length < 2) return toast('참가자를 두 명 이상 넣어 주세요.');
    store.set('pan.ladder', { names: $('#ld-names', root).value, goals: $('#ld-goals', root).value });
    goals = goals.slice(0, names.length);
    while (goals.length < names.length) goals.push('꽝');
    goals = shuffle(goals);
    build(names, goals);
    log('play:ladder');
  };
  function build(names, goals) {
    const n = names.length;
    const rows = Math.max(9, Math.min(18, n * 2 + 3));
    const rungs = [];
    for (let r = 0; r < rows; r++) {
      const row = new Array(n - 1).fill(false);
      for (let i = 0; i < n - 1; i++) if (!(i > 0 && row[i - 1]) && rand(100) < 42) row[i] = true;
      rungs.push(row);
    }
    for (let i = 0; i < n - 1; i++) if (!rungs.some((row) => row[i])) {
      const r = rand(rows);
      rungs[r][i] = true;
      if (i > 0) rungs[r][i - 1] = false;
      if (i < n - 2) rungs[r][i + 1] = false;
    }
    const W = 64, top = 54, H = 30, bottom = top + rows * H + 20;
    const width = n * W, height = bottom + 52;
    const x = (i) => W / 2 + i * W;
    const y = (r) => top + 10 + r * H + H / 2;
    function trace(start) {
      let c = start;
      const pts = [[x(c), top]];
      for (let r = 0; r < rows; r++) {
        pts.push([x(c), y(r)]);
        if (c < n - 1 && rungs[r][c]) c++;
        else if (c > 0 && rungs[r][c - 1]) c--;
        pts.push([x(c), y(r)]);
      }
      pts.push([x(c), bottom]);
      return { end: c, pts };
    }
    const result = names.map((_, i) => trace(i));
    let svg = `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="사다리">`;
    for (let i = 0; i < n; i++) svg += `<line x1="${x(i)}" y1="${top}" x2="${x(i)}" y2="${bottom}" stroke="#c9c8c2" stroke-width="4" stroke-linecap="round"/>`;
    rungs.forEach((row, r) => row.forEach((on, i) => on && (svg += `<line x1="${x(i)}" y1="${y(r)}" x2="${x(i + 1)}" y2="${y(r)}" stroke="#c9c8c2" stroke-width="4" stroke-linecap="round"/>`)));
    svg += `<g id="ld-paths"></g>`;
    names.forEach((nm, i) => (svg += `<g data-i="${i}" style="cursor:pointer"><rect x="${x(i) - 28}" y="6" width="56" height="34" rx="10" fill="${PALETTE[i % PALETTE.length]}"/><text x="${x(i)}" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">${esc(nm.slice(0, 5))}</text></g>`));
    goals.forEach((g, i) => (svg += `<g data-goal="${i}"><rect x="${x(i) - 28}" y="${bottom + 10}" width="56" height="34" rx="10" fill="#efefeb"/><text x="${x(i)}" y="${bottom + 32}" text-anchor="middle" font-size="13" font-weight="800" fill="#23262b" data-gt>?</text></g>`));
    svg += '</svg>';
    const out = $('#ld-out', root);
    out.innerHTML = `<div class="ladder-box">${svg}</div>
      <p class="hint" style="text-align:center">위의 이름을 누르면 한 명씩 내려가요.</p>
      <div class="btn-row" style="margin-top:10px"><button class="btn coral" id="ld-all" style="flex:1">전체 결과</button><button class="btn" id="ld-re" style="flex:1">다시 만들기</button></div>
      <ul class="list-out" id="ld-list" style="margin-top:12px"></ul>`;
    const g = $('#ld-paths', out);
    const done = new Set();
    function run(i) {
      if (done.has(i)) return;
      done.add(i);
      const { end, pts } = result[i];
      const d = 'M' + pts.map((p) => p.join(',')).join(' L');
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      p.setAttribute('fill', 'none');
      p.setAttribute('stroke', PALETTE[i % PALETTE.length]);
      p.setAttribute('stroke-width', '6');
      p.setAttribute('stroke-linecap', 'round');
      p.setAttribute('stroke-linejoin', 'round');
      g.appendChild(p);
      const len = p.getTotalLength();
      p.style.strokeDasharray = len;
      p.style.strokeDashoffset = len;
      p.getBoundingClientRect();
      p.style.transition = 'stroke-dashoffset 1.6s ease-in-out';
      p.style.strokeDashoffset = '0';
      beep(520, 80);
      setTimeout(() => {
        const t = $(`[data-goal="${end}"] [data-gt]`, out);
        t.textContent = goals[end].slice(0, 5);
        $(`[data-goal="${end}"] rect`, out).setAttribute('fill', PALETTE[i % PALETTE.length] + '33');
        $('#ld-list', out).insertAdjacentHTML('beforeend', `<li><span class="num" style="background:${PALETTE[i % PALETTE.length]}">${i + 1}</span>${esc(names[i])} → <b>${esc(goals[end])}</b></li>`);
        beep(880, 120, 'triangle');
      }, 1650);
    }
    $$('[data-i]', out).forEach((el) => el.addEventListener('click', () => run(+el.dataset.i)));
    $('#ld-all', out).onclick = () => names.forEach((_, i) => setTimeout(() => run(i), i * 220));
    $('#ld-re', out).onclick = () => build(names, shuffle(goals));
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ───────── 돌림판(룰렛·벌칙 공용) ─────────
function wheel(canvas, items, colors) {
  const ctx = canvas.getContext('2d');
  let rot = 0;
  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 360;
    canvas.width = w * dpr;
    canvas.height = w * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return w;
  }
  function draw() {
    const w = size();
    const r = w / 2;
    const n = items.length;
    ctx.clearRect(0, 0, w, w);
    ctx.save();
    ctx.translate(r, r);
    ctx.rotate(rot);
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const a1 = a0 + (2 * Math.PI) / n;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r - 4, a0, a1);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.save();
      const mid = (a0 + a1) / 2;
      ctx.rotate(mid);
      ctx.fillStyle = ['#f2a102', '#efefeb', '#fdeee8'].includes(colors[i % colors.length]) ? '#23262b' : '#fff';
      const fs = Math.max(11, Math.min(18, (r * 2.4) / Math.max(n, 6)));
      ctx.font = `800 ${fs}px "Gothic A1", sans-serif`;
      ctx.textBaseline = 'middle';
      let t = items[i];
      const maxW = r * 0.62;
      while (ctx.measureText(t).width > maxW && t.length > 2) t = t.slice(0, -2) + '…';
      // 왼쪽 절반에 온 글자는 뒤집어서 늘 바로 읽히게
      if (Math.cos(mid + rot) < 0) {
        ctx.rotate(Math.PI);
        ctx.textAlign = 'left';
        ctx.fillText(t, -(r - 18), 0);
      } else {
        ctx.textAlign = 'right';
        ctx.fillText(t, r - 18, 0);
      }
      ctx.restore();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.arc(r, r, 26, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#23262b';
    ctx.stroke();
  }
  function spin(idx, done) {
    const n = items.length;
    const seg = (2 * Math.PI) / n;
    const jitter = (rand(60) / 100 - 0.3) * seg;
    // 바늘은 위쪽(-90도). i번째 칸 중심이 위로 오게
    const target = -(idx * seg + seg / 2) + jitter;
    const base = rot - (rot % (2 * Math.PI));
    const end = base + 2 * Math.PI * (5 + rand(3)) + ((target % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const start = rot;
    const dur = 4200;
    const t0 = performance.now();
    let lastSeg = -1;
    function frame(t) {
      const k = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      rot = start + (end - start) * e;
      draw();
      const cur = Math.floor(((((-rot) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) / seg);
      if (cur !== lastSeg) {
        lastSeg = cur;
        beep(1200, 18, 'square', 0.04);
      }
      if (k < 1) requestAnimationFrame(frame);
      else done && done();
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', draw);
  draw();
  return {
    spin,
    set(newItems) {
      items = newItems;
      draw();
    },
  };
}

function roulette(root) {
  const saved = store.get('pan.roulette', '치킨\n피자\n떡볶이\n족발\n짜장면\n초밥');
  root.innerHTML = `
  <div class="wheel-wrap"><span class="needle"></span><canvas id="rl-c"></canvas></div>
  <button class="btn coral big" id="rl-go" style="margin-top:14px">돌리기</button>
  <div class="result-big" id="rl-res" hidden></div>
  <div class="panel" style="margin-top:12px"><label><b>항목</b><textarea class="ta" id="rl-items" rows="5">${esc(saved)}</textarea></label>
    <p class="hint">한 줄에 하나, 최대 20개.</p>
    <label class="switch" style="margin-top:10px"><span>걸린 항목 빼고 다시 돌리기<small>순서 정하기처럼 쓸 때 켜요</small></span><input type="checkbox" id="rl-remove"></label>
  </div>`;
  let items = lines(saved, 20);
  const w = wheel($('#rl-c', root), items.length ? items : ['?', '?'], PALETTE);
  const ta = $('#rl-items', root);
  ta.addEventListener('input', () => {
    items = lines(ta.value, 20);
    store.set('pan.roulette', ta.value);
    w.set(items.length >= 2 ? items : ['항목을', '적어 주세요']);
  });
  let busy = false;
  $('#rl-go', root).onclick = () => {
    if (busy) return;
    if (items.length < 2) return toast('항목을 두 개 이상 적어 주세요.');
    busy = true;
    const idx = rand(items.length);
    const res = $('#rl-res', root);
    res.hidden = true;
    w.spin(idx, () => {
      busy = false;
      buzz(60);
      fanfare();
      res.hidden = false;
      res.innerHTML = `<small>결과</small><strong>${esc(items[idx])}</strong>`;
      log('play:roulette');
      if ($('#rl-remove', root).checked && items.length > 2) {
        items.splice(idx, 1);
        ta.value = items.join('\n');
        setTimeout(() => w.set(items), 1200);
      }
    });
  };
}

// ───────── 제비·폭탄 ─────────
function pickTool(root) {
  root.innerHTML = `
  <div class="seg" id="pk-mode" style="margin-bottom:12px"><button data-v="lot" aria-pressed="true">제비뽑기</button><button data-v="bomb" aria-pressed="false">폭탄 돌리기</button></div>
  <div id="pk-body"></div>`;
  const body = $('#pk-body', root);
  const modeOf = seg($('#pk-mode', root), (v) => (v === 'bomb' ? bomb() : lots()));
  let timer = 0;
  function lots() {
    clearTimeout(timer);
    const s = store.get('pan.lots', { n: 6, k: 1, hit: '당첨', miss: '꽝' });
    body.innerHTML = `<div class="panel"><div class="row"><label><b>전체 장수</b><input class="inp" id="lt-n" type="number" min="2" max="40" value="${s.n}"></label><label><b>당첨 수</b><input class="inp" id="lt-k" type="number" min="1" max="39" value="${s.k}"></label></div>
      <div class="row" style="margin-top:10px"><label><b>당첨 글자</b><input class="inp" id="lt-hit" maxlength="8" value="${esc(s.hit)}"></label><label><b>꽝 글자</b><input class="inp" id="lt-miss" maxlength="8" value="${esc(s.miss)}"></label></div>
      <button class="btn coral big" id="lt-go" style="margin-top:12px">제비 만들기</button></div>
      <div id="lt-out" style="margin-top:12px"></div>`;
    $('#lt-go', body).onclick = () => {
      const n = Math.max(2, Math.min(40, +$('#lt-n', body).value || 6));
      const k = Math.max(1, Math.min(n - 1, +$('#lt-k', body).value || 1));
      const hit = $('#lt-hit', body).value.trim() || '당첨';
      const miss = $('#lt-miss', body).value.trim() || '꽝';
      store.set('pan.lots', { n, k, hit, miss });
      const deck = shuffle(Array.from({ length: n }, (_, i) => i < k));
      let opened = 0;
      const out = $('#lt-out', body);
      out.innerHTML = `<p class="hint" style="margin-bottom:8px">한 사람씩 한 장을 눌러 뒤집어요. 남은 당첨 <b id="lt-left">${k}</b>장</p><div class="lots">${deck.map((_, i) => `<button class="lot" data-i="${i}">${i + 1}</button>`).join('')}</div>`;
      let left = k;
      $$('.lot', out).forEach((b) =>
        b.addEventListener('click', () => {
          if (b.classList.contains('open')) return;
          const isHit = deck[+b.dataset.i];
          b.classList.add('open');
          if (isHit) b.classList.add('hit');
          b.textContent = isHit ? hit : miss;
          opened++;
          if (isHit) {
            left--;
            buzz([60, 40, 60]);
            fanfare();
            toast(`${b.dataset.i * 1 + 1}번 ${hit}!`);
          } else beep(440, 90);
          $('#lt-left', out).textContent = left;
          log('play:pick');
        }),
      );
    };
  }
  function bomb() {
    const s = store.get('pan.bomb', { min: 10, max: 40 });
    body.innerHTML = `<div class="panel" style="text-align:center">
      <div class="bomb" id="bm">💣</div>
      <p class="muted" id="bm-msg">시작을 누르고 옆 사람에게 폰을 넘겨요. 언제 터질지는 아무도 몰라요.</p>
      <button class="btn coral big" id="bm-go" style="margin-top:12px">시작</button>
      <div class="row" style="margin-top:14px"><label><b>최소(초)</b><input class="inp" id="bm-min" type="number" min="3" max="120" value="${s.min}"></label><label><b>최대(초)</b><input class="inp" id="bm-max" type="number" min="5" max="180" value="${s.max}"></label></div>
    </div>`;
    const el = $('#bm', body);
    const msg = $('#bm-msg', body);
    const go = $('#bm-go', body);
    go.onclick = () => {
      clearTimeout(timer);
      const min = Math.max(3, +$('#bm-min', body).value || 10);
      const max = Math.max(min + 2, +$('#bm-max', body).value || 40);
      store.set('pan.bomb', { min, max });
      const total = (min + rand((max - min) * 10 + 1) / 10) * 1000;
      const t0 = Date.now();
      el.className = 'bomb live';
      el.textContent = '💣';
      msg.textContent = '넘겨요! 넘겨요!';
      go.disabled = true;
      keepAwake();
      log('play:bomb');
      (function tick() {
        const left = total - (Date.now() - t0);
        if (left <= 0) {
          el.className = 'bomb boom';
          el.textContent = '펑!';
          msg.innerHTML = '지금 폰을 들고 있는 사람이 걸렸어요!';
          go.disabled = false;
          go.textContent = '다시 시작';
          buzz([200, 80, 300]);
          beep(90, 600, 'sawtooth', 0.25);
          return;
        }
        beep(980, 40, 'square', 0.05);
        timer = setTimeout(tick, Math.max(140, Math.min(900, left / 9)));
      })();
    };
  }
  modeOf() === 'bomb' ? bomb() : lots();
}

// ───────── 손가락 뽑기 ─────────
function finger(root) {
  root.innerHTML = `
  <div class="seg" id="fg-mode" style="margin-bottom:10px"><button data-v="one" aria-pressed="true">한 명 뽑기</button><button data-v="team" aria-pressed="false">두 팀 나누기</button></div>
  <div class="touch-area" id="fg"><p>참가자 모두 화면에 손가락을 하나씩 올려 주세요.<br>3초 동안 그대로 두면 뽑혀요.</p></div>`;
  const area = $('#fg', root);
  const getMode2 = seg($('#fg-mode', root), () => reset());
  const pts = new Map();
  let wait = 0;
  let locked = false;
  const hint = area.querySelector('p');
  function reset() {
    clearTimeout(wait);
    locked = false;
    pts.forEach((p) => p.el.remove());
    pts.clear();
    hint.hidden = false;
  }
  function schedule() {
    clearTimeout(wait);
    if (locked) return;
    if (pts.size >= 2) {
      hint.hidden = true;
      wait = setTimeout(choose, 2600);
    }
  }
  function choose() {
    if (pts.size < 2) return;
    locked = true;
    const ids = [...pts.keys()];
    if (getMode2() === 'team') {
      const sh = shuffle(ids);
      sh.forEach((id, i) => {
        const p = pts.get(id);
        p.el.style.color = i % 2 ? '#15171b' : '#2445ec';
        p.el.style.animation = 'none';
      });
      beep(700, 160, 'triangle');
    } else {
      const win = pick(ids);
      pts.forEach((p, id) => p.el.classList.add(id === win ? 'win' : 'lose'));
      fanfare();
    }
    buzz([80, 40, 80]);
    log('play:finger');
  }
  const add = (e) => {
    e.preventDefault();
    if (locked || pts.size >= 12) return;
    const r = area.getBoundingClientRect();
    const el = document.createElement('i');
    el.className = 'touch-dot';
    el.style.color = PALETTE[pts.size % PALETTE.length] === '#23262b' ? '#ffffff' : PALETTE[pts.size % PALETTE.length];
    el.style.left = `${e.clientX - r.left}px`;
    el.style.top = `${e.clientY - r.top}px`;
    area.appendChild(el);
    pts.set(e.pointerId, { el });
    beep(500 + pts.size * 60, 50);
    schedule();
  };
  const move = (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const r = area.getBoundingClientRect();
    p.el.style.left = `${e.clientX - r.left}px`;
    p.el.style.top = `${e.clientY - r.top}px`;
  };
  const up = (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (locked) {
      pts.delete(e.pointerId);
      if (!pts.size) setTimeout(reset, 1800);
      return;
    }
    p.el.remove();
    pts.delete(e.pointerId);
    if (!pts.size) hint.hidden = false;
    schedule();
  };
  area.addEventListener('pointerdown', add);
  area.addEventListener('pointermove', move);
  area.addEventListener('pointerup', up);
  area.addEventListener('pointercancel', up);
  area.addEventListener('contextmenu', (e) => e.preventDefault());
}

// ───────── 병 돌리기 ─────────
function bottle(root) {
  root.innerHTML = `
  <div class="stage" style="min-height:min(92vw,440px)" id="bt-stage">
    <svg id="bt" viewBox="-60 -150 120 300" width="140" height="350" style="transition:none">
      <rect x="-14" y="-150" width="28" height="44" rx="6" fill="#1e9e6a"/>
      <path d="M-14 -108 C -14 -80 -40 -70 -40 -40 L -40 130 Q -40 148 -22 148 L 22 148 Q 40 148 40 130 L 40 -40 C 40 -70 14 -80 14 -108 Z" fill="#2fb57d"/>
      <rect x="-30" y="-10" width="60" height="70" rx="8" fill="#fff" opacity=".9"/>
      <text x="0" y="32" text-anchor="middle" font-size="20" font-weight="900" fill="#2445ec">놀다</text>
      <rect x="-12" y="-154" width="24" height="10" rx="3" fill="#2445ec"/>
    </svg>
  </div>
  <button class="btn coral big" id="bt-go" style="margin-top:14px">돌리기</button>
  <p class="hint" style="text-align:center">빨간 뚜껑 쪽에 앉은 사람이 걸려요.</p>`;
  const svg = $('#bt', root);
  let angle = 0;
  let busy = false;
  const go = () => {
    if (busy) return;
    busy = true;
    const end = angle + 360 * (4 + rand(3)) + rand(360);
    svg.style.transition = 'transform 3.8s cubic-bezier(.12,.68,.18,1)';
    svg.style.transform = `rotate(${end}deg)`;
    angle = end;
    let k = 0;
    const tk = setInterval(() => {
      beep(900, 15, 'square', 0.03);
      if (++k > 24) clearInterval(tk);
    }, 140);
    setTimeout(() => {
      busy = false;
      buzz(60);
      beep(880, 160, 'triangle');
      log('play:bottle');
    }, 3900);
  };
  $('#bt-go', root).onclick = go;
  $('#bt-stage', root).onclick = go;
}

// ───────── 팀 나누기 ─────────
function team(root) {
  const s = store.get('pan.team', { names: '', count: 10, teams: 2, avoid: '' });
  root.innerHTML = `
  <div class="panel">
    <label><b>참가자</b><textarea class="ta" id="tm-names" rows="5" placeholder="이름을 한 줄에 하나씩. 비워 두면 인원수로 나눠요.">${esc(s.names)}</textarea></label>
    <div class="row" style="margin-top:10px"><label><b>인원수</b><input class="inp" id="tm-count" type="number" min="2" max="60" value="${s.count}"></label><label><b>팀 수</b><input class="inp" id="tm-teams" type="number" min="2" max="10" value="${s.teams}"></label></div>
    <label style="display:block;margin-top:10px"><b>같은 팀 피하기</b><input class="inp" id="tm-avoid" placeholder="예: 민지-준호, 서연-도윤" value="${esc(s.avoid)}"></label>
    <button class="btn coral big" id="tm-go" style="margin-top:12px">팀 나누기</button>
  </div>
  <div class="teams" id="tm-out" style="margin-top:12px"></div>`;
  $('#tm-go', root).onclick = () => {
    const raw = $('#tm-names', root).value;
    const count = Math.max(2, Math.min(60, +$('#tm-count', root).value || 10));
    const k = Math.max(2, Math.min(10, +$('#tm-teams', root).value || 2));
    const avoidRaw = $('#tm-avoid', root).value;
    store.set('pan.team', { names: raw, count, teams: k, avoid: avoidRaw });
    const names = lines(raw, 60).length >= 2 ? lines(raw, 60) : Array.from({ length: count }, (_, i) => `${i + 1}번`);
    if (names.length < k) return toast('팀 수보다 사람이 많아야 해요.');
    const avoid = avoidRaw.split(',').map((p) => p.split(/[-~/]/).map((x) => x.trim())).filter((p) => p.length === 2 && p[0] && p[1]);
    let best = null;
    let bestBad = Infinity;
    for (let tries = 0; tries < 200; tries++) {
      const sh = shuffle(names);
      const teams = Array.from({ length: k }, () => []);
      sh.forEach((nm, i) => teams[i % k].push(nm));
      const bad = avoid.filter(([a, b]) => teams.some((t) => t.includes(a) && t.includes(b))).length;
      if (bad < bestBad) {
        best = teams;
        bestBad = bad;
      }
      if (!bad) break;
    }
    $('#tm-out', root).innerHTML = best
      .map((t, i) => `<div class="team" style="background:${PALETTE[i]};animation-delay:${i * 0.06}s"><b>${TEAM_NAMES[i]} · ${t.length}명</b>${t.map((nm) => `<span>${esc(nm)}</span>`).join('')}</div>`)
      .join('');
    if (bestBad) toast('피하고 싶은 조합을 모두 떼어 놓지는 못했어요.');
    beep(700, 120, 'triangle');
    log('play:team');
  };
}

// ───────── 순서 정하기 ─────────
function order(root) {
  const s = store.get('pan.order', { names: '', count: 6 });
  root.innerHTML = `
  <div class="panel">
    <label><b>참가자</b><textarea class="ta" id="od-names" rows="5" placeholder="이름을 한 줄에 하나씩. 비워 두면 번호로 정해요.">${esc(s.names)}</textarea></label>
    <div class="row" style="margin-top:10px"><label><b>인원수</b><input class="inp" id="od-count" type="number" min="2" max="40" value="${s.count}"></label><label class="switch" style="margin-top:22px"><span>꼴찌부터 공개</span><input type="checkbox" id="od-rev"></label></div>
    <button class="btn coral big" id="od-go" style="margin-top:12px">순서 정하기</button>
  </div>
  <div id="od-out" style="margin-top:12px"></div>`;
  $('#od-go', root).onclick = () => {
    const raw = $('#od-names', root).value;
    const count = Math.max(2, Math.min(40, +$('#od-count', root).value || 6));
    store.set('pan.order', { names: raw, count });
    const names = nameList(raw, count);
    const ord = shuffle(names);
    const rev = $('#od-rev', root).checked;
    const seq = rev ? ord.map((n, i) => [i, n]).reverse() : ord.map((n, i) => [i, n]);
    const out = $('#od-out', root);
    out.innerHTML = `<ol class="list-out" id="od-list"></ol><div class="btn-row" style="margin-top:10px"><button class="btn coral" id="od-next" style="flex:1">한 명 공개</button><button class="btn" id="od-all" style="flex:1">한 번에 보기</button></div>`;
    let k = 0;
    const show = () => {
      if (k >= seq.length) return;
      const [i, n] = seq[k++];
      const li = `<li><span class="num">${i + 1}</span>${esc(n)}</li>`;
      $('#od-list', out).insertAdjacentHTML(rev ? 'afterbegin' : 'beforeend', li);
      beep(600 + k * 30, 80);
      if (k >= seq.length) $('#od-next', out).disabled = true;
    };
    $('#od-next', out).onclick = show;
    $('#od-all', out).onclick = () => {
      while (k < seq.length) show();
    };
    show();
    log('play:order');
  };
}

// ───────── 타이머 ─────────
function timerTool(root) {
  let total = store.get('pan.timer', 60);
  let left = total * 1000;
  let run = false;
  let t0 = 0;
  let raf = 0;
  root.innerHTML = `
  <div class="panel">
    <div class="timer-face" id="tf">0:00</div>
    <div class="chips" style="justify-content:center;margin:10px 0">${[30, 60, 90, 180, 300].map((s) => `<button class="chip" data-s="${s}" aria-pressed="false">${s < 60 ? `${s}초` : `${s / 60}분${s % 60 ? ' 30초' : ''}`}</button>`).join('')}</div>
    <div class="row"><button class="btn" id="t-m">−10초</button><button class="btn" id="t-p">+10초</button></div>
    <div class="row" style="margin-top:10px"><button class="btn coral big" id="t-go">시작</button><button class="btn big" id="t-re" style="flex:.5">처음으로</button></div>
  </div>`;
  const face = $('#tf', root);
  const fmt = (ms) => {
    const s = Math.ceil(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const paint = () => {
    face.textContent = fmt(left);
    $$('[data-s]', root).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.s === total)));
  };
  let lastSec = -1;
  function loop() {
    const now = performance.now();
    left = Math.max(0, left - (now - t0));
    t0 = now;
    face.textContent = fmt(left);
    const sec = Math.ceil(left / 1000);
    if (sec !== lastSec && sec <= 5 && sec > 0) beep(880, 90);
    lastSec = sec;
    if (left <= 0) {
      run = false;
      face.classList.add('done');
      $('#t-go', root).textContent = '시작';
      buzz([300, 100, 300]);
      beep(523, 300, 'triangle', 0.25);
      setTimeout(() => beep(392, 500, 'triangle', 0.25), 320);
      return;
    }
    if (run) raf = requestAnimationFrame(loop);
  }
  const set = (s) => {
    total = Math.max(5, Math.min(3600, s));
    store.set('pan.timer', total);
    left = total * 1000;
    face.classList.remove('done');
    paint();
  };
  $$('[data-s]', root).forEach((b) => (b.onclick = () => !run && set(+b.dataset.s)));
  $('#t-m', root).onclick = () => (run ? (left = Math.max(0, left - 10000)) : set(total - 10));
  $('#t-p', root).onclick = () => (run ? (left += 10000) : set(total + 10));
  $('#t-go', root).onclick = (e) => {
    if (left <= 0) set(total);
    run = !run;
    e.target.textContent = run ? '멈춤' : '계속';
    if (run) {
      keepAwake();
      t0 = performance.now();
      raf = requestAnimationFrame(loop);
      log('play:timer');
    } else cancelAnimationFrame(raf);
  };
  $('#t-re', root).onclick = () => {
    run = false;
    cancelAnimationFrame(raf);
    $('#t-go', root).textContent = '시작';
    set(total);
  };
  paint();
}

// ───────── 점수판 ─────────
function score(root) {
  let st = store.get('pan.score', null) || [{ n: '빨강팀', v: 0 }, { n: '검정팀', v: 0 }];
  root.innerHTML = `<div class="scoreboard" id="sb"></div>
  <div class="row" style="margin-top:12px"><button class="btn" id="sb-add">+ 팀·사람 추가</button><button class="btn" id="sb-zero">점수 0으로</button></div>`;
  const box = $('#sb', root);
  const save = () => store.set('pan.score', st);
  function paint() {
    const top = Math.max(...st.map((x) => x.v));
    box.innerHTML = st
      .map(
        (x, i) => `<div class="score-item${x.v === top && top > 0 ? ' top1' : ''}" style="border-top:6px solid ${PALETTE[i % PALETTE.length]}">
        <input value="${esc(x.n)}" data-name="${i}" maxlength="10" aria-label="이름">
        <div class="sv">${x.v}</div>
        <div class="row"><button data-d="${i}" data-v="-1" aria-label="1점 빼기">−</button><button data-d="${i}" data-v="1" aria-label="1점 더하기">+</button></div>
        ${st.length > 2 ? `<button class="btn sm ghost" data-del="${i}" style="margin-top:6px">빼기</button>` : ''}
      </div>`,
      )
      .join('');
  }
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]');
    if (b) {
      st[+b.dataset.d].v += +b.dataset.v;
      beep(+b.dataset.v > 0 ? 880 : 330, 70);
      save();
      paint();
      return;
    }
    const d = e.target.closest('[data-del]');
    if (d) {
      st.splice(+d.dataset.del, 1);
      save();
      paint();
    }
  });
  box.addEventListener('change', (e) => {
    const i = e.target.dataset.name;
    if (i != null) {
      st[+i].n = e.target.value.trim() || `팀 ${+i + 1}`;
      save();
    }
  });
  $('#sb-add', root).onclick = () => {
    if (st.length >= 10) return toast('10개까지 만들 수 있어요.');
    st.push({ n: TEAM_NAMES[st.length] || `팀 ${st.length + 1}`, v: 0 });
    save();
    paint();
  };
  $('#sb-zero', root).onclick = () => {
    st = st.map((x) => ({ ...x, v: 0 }));
    save();
    paint();
  };
  paint();
  log('play:score');
}

// ───────── 벌칙 룰렛 ─────────
function penaltyTool(root) {
  const { penalties = [] } = pageData();
  const LV = { 1: '순한맛', 2: '보통맛', 3: '매운맛' };
  let lv = Math.min(store.get('pan.penLv', 1), maxLevel());
  let pool = [];
  let passes = 2;
  root.innerHTML = `
  <div class="seg lvl-seg" id="pn-lv" style="margin-bottom:12px">${[1, 2, 3].map((v) => `<button data-v="${v}" data-lv="${v}" aria-pressed="${v === lv}">${LV[v]}${v === 3 ? ' 🔒' : ''}</button>`).join('')}</div>
  <div class="wheel-wrap"><span class="needle"></span><canvas id="pn-c"></canvas></div>
  <div class="row" style="margin-top:14px"><button class="btn coral big" id="pn-go">벌칙 돌리기</button></div>
  <div class="pen-result" id="pn-res" hidden></div>
  <div class="panel" style="margin-top:12px">
    <h2>우리 벌칙 넣기</h2>
    <textarea class="ta" id="pn-own" rows="3" placeholder="한 줄에 하나. 예: 다음 판 사회자">${esc(store.get('pan.penOwn', ''))}</textarea>
    <label class="switch" style="margin-top:10px"><span>우리 벌칙만 쓰기</span><input type="checkbox" id="pn-only" ${store.get('pan.penOnly', false) ? 'checked' : ''}></label>
  </div>`;
  const w = wheel($('#pn-c', root), ['?', '?'], ['#2445ec', '#ffe24a', '#15171b', '#efede5']);
  function build() {
    const own = lines($('#pn-own', root).value, 30).map((t) => ({ t, lv }));
    const base = penalties.filter((p) => p.lv === lv);
    const src = $('#pn-only', root).checked && own.length >= 2 ? own : [...base, ...own];
    pool = shuffle(src).slice(0, 8);
    w.set(pool.map((p) => p.t));
  }
  const lvSeg = $('#pn-lv', root);
  lvSeg.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    const v = +b.dataset.v;
    if (v > maxLevel()) {
      if (v === 3) {
        const ok = await setMode('drink');
        if (!ok) return;
      } else return toast('지금 모드에서는 순한맛만 쓸 수 있어요. 위쪽 모드 버튼에서 바꿀 수 있어요.');
    }
    lv = v;
    store.set('pan.penLv', lv);
    $$('[data-v]', lvSeg).forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.v === lv)));
    build();
  });
  onMode(() => {
    if (lv > maxLevel()) {
      lv = 1;
      $$('[data-v]', lvSeg).forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.v === lv)));
    }
    build();
  });
  $('#pn-own', root).addEventListener('change', (e) => {
    store.set('pan.penOwn', e.target.value);
    build();
  });
  $('#pn-only', root).addEventListener('change', (e) => {
    store.set('pan.penOnly', e.target.checked);
    build();
  });
  let busy = false;
  const res = $('#pn-res', root);
  function spinOnce() {
    if (busy || pool.length < 2) return;
    busy = true;
    res.hidden = true;
    const idx = rand(pool.length);
    w.spin(idx, () => {
      busy = false;
      const p = pool[idx];
      buzz(80);
      fanfare();
      res.hidden = false;
      res.innerHTML = `<small class="muted" style="font-weight:800">${LV[p.lv] || ''} 벌칙</small><strong>${esc(p.t)}</strong>${p.alt ? `<p class="alt">술 대신: ${esc(p.alt)}</p>` : ''}
        <div class="btn-row" style="justify-content:center;margin-top:12px"><button class="btn" id="pn-pass">패스권 쓰기 (남은 ${passes}장)</button><button class="btn dark" id="pn-again">다시 돌리기</button></div>
        <p class="hint">패스권은 한 사람당 두 장이 기본이에요. 사람이 바뀌면 다시 채워요.</p>`;
      $('#pn-again', res).onclick = () => {
        passes = 2;
        build();
        spinOnce();
      };
      $('#pn-pass', res).onclick = () => {
        if (passes <= 0) return toast('패스권을 다 썼어요. 이번 벌칙은 피할 수 없어요!');
        passes--;
        pool.splice(idx, 1);
        if (pool.length < 2) build();
        else w.set(pool.map((x) => x.t));
        spinOnce();
      };
      log(`penalty:${p.lv}`);
    });
  }
  $('#pn-go', root).onclick = () => {
    passes = 2;
    spinOnce();
  };
  build();
}

export const TOOLS = { ladder, roulette, pick: pickTool, finger, bottle, team, order, timer: timerTool, score, penalty: penaltyTool };
export function initTool() {
  const el = document.getElementById('tool');
  if (!el) return;
  const fn = TOOLS[el.dataset.tool];
  if (fn) fn(el);
}
