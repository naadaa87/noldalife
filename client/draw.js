// 그림 릴레이 그림판과 그림 그리기(폰·TV·결과 카드가 같이 쓴다)
// 그림은 0~1000 좌표의 획 목록: [{ c: 색 번호, w: 굵기 번호, p: [x0, y0, x1, y1, ...] }]
import { blobs } from './blobs.js';
import { POINT_MAX } from '../src/games/relay-check.js';

export const COLORS = ['#23262b', '#ee5a36', '#2d6cdf', '#f2a102', '#1e9e6a', '#8a5a3c'];
export const COLOR_NAMES = ['검정', '빨강', '파랑', '노랑', '초록', '갈색'];
export const ERASER = 6;
export const WIDTHS = [8, 18, 38];
const PAPER = '#ffffff';

function colorOf(c) {
  return c === ERASER ? PAPER : COLORS[c] || COLORS[0];
}

export function renderStrokes(x, strokes, ox, oy, size, bg = PAPER) {
  x.save();
  x.fillStyle = bg;
  x.fillRect(ox, oy, size, size);
  x.beginPath();
  x.rect(ox, oy, size, size);
  x.clip();
  x.lineCap = 'round';
  x.lineJoin = 'round';
  const s = size / 1000;
  for (const st of strokes || []) {
    const p = st.p || [];
    if (p.length < 2) continue;
    const lw = Math.max(1, (WIDTHS[st.w] || WIDTHS[1]) * s);
    x.strokeStyle = colorOf(st.c);
    x.fillStyle = colorOf(st.c);
    if (p.length === 2) {
      x.beginPath();
      x.arc(ox + p[0] * s, oy + p[1] * s, lw / 2, 0, Math.PI * 2);
      x.fill();
      continue;
    }
    x.lineWidth = lw;
    x.beginPath();
    x.moveTo(ox + p[0] * s, oy + p[1] * s);
    for (let i = 2; i + 1 < p.length; i += 2) x.lineTo(ox + p[i] * s, oy + p[i + 1] * s);
    x.stroke();
  }
  x.restore();
}

function repaint(cv, pad) {
  renderStrokes(cv.getContext('2d'), pad.strokes, 0, 0, cv.width);
  cv.__v = pad.v;
}

function points(strokes) {
  let n = 0;
  for (const s of strokes) n += s.p.length / 2;
  return n;
}

// 폰 그림판: 손가락(또는 마우스)으로 그린 획을 pad.strokes 에 쌓는다.
// 같은 캔버스에 다시 불러도 한 번만 묶고, pad.v 가 바뀌었으면(되돌리기 등) 다시 그린다.
export function bindPad(cv, pad, opts = {}) {
  if (cv.__pad === pad) {
    if (cv.__v !== pad.v) repaint(cv, pad);
    return;
  }
  cv.__pad = pad;
  repaint(cv, pad);
  let cur = null;
  let pid = null;
  let total = points(pad.strokes);
  const at = (e) => {
    const r = cv.getBoundingClientRect();
    const k = (v) => Math.max(0, Math.min(1000, Math.round(v)));
    return [k(((e.clientX - r.left) / r.width) * 1000), k(((e.clientY - r.top) / r.height) * 1000)];
  };
  const seg = (st, x0, y0, x1, y1) => {
    const x = cv.getContext('2d');
    const s = cv.width / 1000;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.strokeStyle = colorOf(st.c);
    x.lineWidth = Math.max(1, WIDTHS[st.w] * s);
    x.beginPath();
    x.moveTo(x0 * s, y0 * s);
    x.lineTo(x1 * s, y1 * s);
    x.stroke();
  };
  cv.addEventListener('pointerdown', (e) => {
    if (pid !== null || pad.locked) return;
    e.preventDefault();
    total = points(pad.strokes);
    if (total >= POINT_MAX) {
      if (opts.onLimit) opts.onLimit();
      return;
    }
    pid = e.pointerId;
    try {
      cv.setPointerCapture(pid);
    } catch {}
    const [x0, y0] = at(e);
    cur = { c: pad.er ? ERASER : pad.c, w: pad.w, p: [x0, y0] };
    pad.strokes.push(cur);
    total += 1;
    seg(cur, x0, y0, x0, y0);
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid || !cur) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs.length ? evs : [e]) {
      if (total >= POINT_MAX) break;
      const [x, y] = at(ev);
      const n = cur.p.length;
      const lx = cur.p[n - 2];
      const ly = cur.p[n - 1];
      if (Math.abs(x - lx) + Math.abs(y - ly) < 6) continue;
      cur.p.push(x, y);
      total += 1;
      seg(cur, lx, ly, x, y);
    }
  });
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null;
    cur = null;
    pad.v += 1;
    cv.__v = pad.v;
    if (opts.onStroke) opts.onStroke();
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);
}

// 화면 안의 <canvas data-art="그림 아이디"> 에 그림을 그린다. 아직 없으면 받아 온다.
export function paintArts(root) {
  if (!root) return;
  const want = [];
  root.querySelectorAll('canvas[data-art]').forEach((cv) => {
    const id = cv.dataset.art;
    // 같은 그림이어도 캔버스 크기가 바뀌면(크기를 바꾸면 내용이 지워진다) 다시 그린다
    if (!id || (cv.__art === id && cv.__w === cv.width)) return;
    const d = blobs.get(id);
    if (d === undefined) {
      want.push(id);
      return;
    }
    renderStrokes(cv.getContext('2d'), d || [], 0, 0, cv.width);
    cv.__art = id;
    cv.__w = cv.width;
  });
  if (want.length) blobs.need(want);
}

// 미리 받아 두기(감상 화면의 다음 장면들)
export function prefetch(ids) {
  if (ids && ids.length) blobs.need(ids);
}
