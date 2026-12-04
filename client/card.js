// 결과 카드(1080×1350, 인스타 세로 비율) — 한 판 결과를 이미지로 만들어 저장·공유한다.
import { AV_COLORS, fmt } from './common.js';
import { renderStrokes } from './draw.js';

const W = 1080;
const H = 1350;
const C = {
  paper: '#FAFAF8',
  card: '#FFFFFF',
  ink: '#23262B',
  ink2: '#464A52',
  muted: '#6b7079',
  line: '#E6E5E1',
  sunk: '#F1F1EE',
  red: '#EE5A36',
  redTint: '#FDEEE8',
  gold: '#F2A102',
  silver: '#9AA3AD',
  bronze: '#C7834F',
  opts: ['#EE5A36', '#2D6CDF', '#F2A102', '#1E9E6A'],
};
const DISPLAY = '"Black Han Sans", "Gothic A1", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const BODY = '"Gothic A1", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';

function roundRect(x, px, py, w, h, r) {
  x.beginPath();
  x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r);
  x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r);
  x.arcTo(px, py, px + w, py, r);
  x.closePath();
}

function dot(x, cx, cy, r) {
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.fill();
}

// common.js 의 avatarSVG 와 같은 모양을 캔버스에 직접 그린다
export function drawAvatar(x, id, cx, cy, size) {
  const n = Number(id) || 0;
  const color = AV_COLORS[n % 8];
  const face = Math.floor(n / 8) % 3;
  const s = size / 48;
  x.save();
  x.translate(cx - size / 2, cy - size / 2);
  x.scale(s, s);
  x.fillStyle = color;
  dot(x, 24, 24, 23);
  x.fillStyle = '#fff';
  x.strokeStyle = '#fff';
  x.lineCap = 'round';
  if (face === 0) {
    dot(x, 17, 21, 3.2);
    dot(x, 31, 21, 3.2);
    x.lineWidth = 3.2;
    x.beginPath();
    x.moveTo(15.5, 29);
    x.quadraticCurveTo(24, 37, 32.5, 29);
    x.stroke();
  } else if (face === 1) {
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(12.5, 22);
    x.quadraticCurveTo(17, 16.5, 21.5, 22);
    x.stroke();
    x.beginPath();
    x.moveTo(26.5, 22);
    x.quadraticCurveTo(31, 16.5, 35.5, 22);
    x.stroke();
    x.beginPath();
    x.moveTo(15, 27.5);
    x.quadraticCurveTo(24, 39, 33, 27.5);
    x.closePath();
    x.fill();
  } else {
    dot(x, 17, 21, 3.8);
    dot(x, 31, 21, 3.8);
    x.fillStyle = color;
    dot(x, 17.6, 21.6, 1.6);
    dot(x, 31.6, 21.6, 1.6);
    x.fillStyle = '#fff';
    dot(x, 24, 31, 3.6);
  }
  x.restore();
}

function drawShape(x, i, cx, cy, r) {
  x.fillStyle = C.opts[i];
  x.beginPath();
  if (i === 0) {
    x.moveTo(cx, cy - r);
    x.lineTo(cx + r * 1.05, cy + r * 0.8);
    x.lineTo(cx - r * 1.05, cy + r * 0.8);
  } else if (i === 1) {
    x.moveTo(cx, cy - r);
    x.lineTo(cx + r, cy);
    x.lineTo(cx, cy + r);
    x.lineTo(cx - r, cy);
  } else if (i === 2) {
    x.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  } else {
    x.rect(cx - r * 0.82, cy - r * 0.82, r * 1.64, r * 1.64);
  }
  x.closePath();
  x.fill();
}

function fitText(x, text, max) {
  let t = String(text || '');
  if (x.measureText(t).width <= max) return t;
  while (t.length > 1 && x.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t}…`;
}

function dateText(ts) {
  const d = new Date(ts || Date.now());
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`;
}

// 글꼴이 글자 범위별로 나뉘어 있어서, 실제로 그릴 글자를 알려 줘야 그 조각까지 받아 온다
async function fontsReady(displayText, bodyText) {
  try {
    if (!document.fonts || !document.fonts.load) return;
    await Promise.race([
      Promise.all([
        document.fonts.load(`400 100px ${DISPLAY}`, displayText),
        document.fonts.load(`800 40px ${BODY}`, bodyText),
        document.fonts.load(`700 30px ${BODY}`, bodyText),
      ]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch {}
}

function scoreText(score, unit) {
  return unit === '개' ? `${score}개` : `${fmt(score)}${unit || '점'}`;
}

/**
 * rows: [{ pid, rank, nick, av, score }], unit: '점' | '개'
 * 반환: { url: dataURL, blob }
 */
export async function makeResultCard({ title, summary, label, ended, rows, unit, meId }) {
  const winner = rows[0];
  const digits = rows.map((r) => r.rank).join('');
  const bodyAll = [summary, label, dateText(ended), ...rows.map((r) => `${r.nick} (나) ${scoreText(r.score, unit)}`), '참여명 · 놀다에서 함께한 한 판 #놀다 1위 오늘의 주인공'].join(' ');
  await fontsReady(`놀다 ${title} ${winner ? winner.nick : ''} ${digits}0123456789위`, bodyAll);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.textBaseline = 'alphabetic';

  x.fillStyle = C.paper;
  x.fillRect(0, 0, W, H);

  // 머리: 워드마크 + 네 도형 + 날짜
  x.font = `400 46px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('놀다', 80, 118);
  const w1 = x.measureText('놀다').width + 6;
  const w2 = 0;
  [0, 1, 2, 3].forEach((i) => drawShape(x, i, 80 + w1 + w2 + 34 + i * 30, 102, 11));
  x.font = `700 30px ${BODY}`;
  x.fillStyle = C.muted;
  x.textAlign = 'right';
  x.fillText(dateText(ended), W - 80, 116);
  x.textAlign = 'left';

  // 제목
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText(fitText(x, title, W - 160), 80, 272);
  x.font = `800 38px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, summary || '', W - 160), 80, 336);
  if (label) {
    x.font = `700 30px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 384);
  }

  // 1위 칸
  let y = 428;
  if (winner) {
    const me = winner.pid === meId;
    roundRect(x, 80, y, W - 160, 236, 32);
    x.fillStyle = C.red;
    x.fill();
    // 왕관
    const cx = 210;
    x.fillStyle = C.gold;
    x.strokeStyle = '#fff';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(cx - 46, y + 52);
    x.lineTo(cx - 24, y + 72);
    x.lineTo(cx, y + 38);
    x.lineTo(cx + 24, y + 72);
    x.lineTo(cx + 46, y + 52);
    x.lineTo(cx + 38, y + 92);
    x.lineTo(cx - 38, y + 92);
    x.closePath();
    x.fill();
    x.stroke();
    x.fillStyle = '#fff';
    dot(x, cx, y + 158, 66);
    drawAvatar(x, winner.av, cx, y + 158, 120);
    x.fillStyle = '#fff';
    x.font = `800 30px ${BODY}`;
    x.fillText(me ? '1위 · 나' : '1위', 326, y + 84);
    x.font = `400 76px ${DISPLAY}`;
    x.fillText(fitText(x, winner.nick, W - 160 - 290), 322, y + 160);
    x.font = `800 36px ${BODY}`;
    x.fillStyle = '#ffe1d9';
    x.fillText(scoreText(winner.score, unit), 326, y + 208);
    y += 236 + 26;
  }

  // 나머지 순위(최대 5줄, 내가 그 밖이면 마지막 줄에 나)
  const others = rows.slice(1);
  let show = others.slice(0, 5);
  const mine = others.find((r) => r.pid === meId);
  if (mine && !show.includes(mine)) show = others.slice(0, 4).concat(mine);
  const rh = 86;
  const gap = 12;
  show.forEach((r, i) => {
    const ry = y + i * (rh + gap);
    const me = r.pid === meId;
    roundRect(x, 80, ry, W - 160, rh, 22);
    x.fillStyle = me ? C.redTint : C.card;
    x.fill();
    x.lineWidth = me ? 4 : 2;
    x.strokeStyle = me ? C.red : C.line;
    x.stroke();
    x.font = `400 44px ${DISPLAY}`;
    x.fillStyle = r.rank === 1 ? C.gold : r.rank === 2 ? C.silver : r.rank === 3 ? C.bronze : C.muted;
    x.textAlign = 'center';
    x.fillText(String(r.rank), 136, ry + 58);
    x.textAlign = 'left';
    drawAvatar(x, r.av, 216, ry + rh / 2, 58);
    x.font = `800 36px ${BODY}`;
    x.fillStyle = C.ink;
    x.fillText(fitText(x, r.nick + (me ? ' (나)' : ''), 470), 264, ry + 56);
    x.font = `800 32px ${BODY}`;
    x.fillStyle = C.ink2;
    x.textAlign = 'right';
    x.fillText(scoreText(r.score, unit), W - 112, ry + 55);
    x.textAlign = 'left';
  });
  if (!show.length && winner) {
    x.font = `700 32px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText('혼자서도 끝까지 해냈어요.', 84, y + 50);
  }

  // 바닥
  x.strokeStyle = C.line;
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(80, H - 118);
  x.lineTo(W - 80, H - 118);
  x.stroke();
  x.font = `700 30px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(`참여 ${rows.length}명 · 놀다에서 함께한 한 판`, 80, H - 66);
  x.fillStyle = C.red;
  x.textAlign = 'right';
  x.fillText('#놀다', W - 80, H - 66);
  x.textAlign = 'left';

  const url = c.toDataURL('image/png');
  const blob = await new Promise((res) => {
    try {
      c.toBlob((b) => res(b), 'image/png');
    } catch {
      res(null);
    }
  });
  return { url, blob };
}

export async function shareCard(blob, name = 'nolda-result.png') {
  try {
    if (!blob || typeof File !== 'function' || !navigator.canShare) return false;
    const file = new File([blob], name, { type: 'image/png' });
    if (!navigator.canShare({ files: [file] })) return false;
    await navigator.share({ files: [file], title: '놀다 게임 결과' });
    return true;
  } catch {
    return false;
  }
}

// ── 여러 카드가 같이 쓰는 머리·바닥·줄바꿈 ──
function newCanvas() {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');
  x.textBaseline = 'alphabetic';
  x.fillStyle = C.paper;
  x.fillRect(0, 0, W, H);
  return { c, x };
}

function drawHeader(x, ended) {
  x.font = `400 46px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('놀다', 80, 118);
  const w1 = x.measureText('놀다').width + 6;
  const w2 = 0;
  [0, 1, 2, 3].forEach((i) => drawShape(x, i, 80 + w1 + w2 + 34 + i * 30, 102, 11));
  x.font = `700 30px ${BODY}`;
  x.fillStyle = C.muted;
  x.textAlign = 'right';
  x.fillText(dateText(ended), W - 80, 116);
  x.textAlign = 'left';
}

function drawFooter(x, left) {
  x.strokeStyle = C.line;
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(80, H - 118);
  x.lineTo(W - 80, H - 118);
  x.stroke();
  x.font = `700 30px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, left, W - 420), 80, H - 66);
  x.fillStyle = C.red;
  x.textAlign = 'right';
  x.fillText('#놀다', W - 80, H - 66);
  x.textAlign = 'left';
}

// 폭에 맞춰 줄을 나눈다(띄어쓰기 기준, 너무 긴 낱말은 글자 단위)
function wrapText(x, text, maxW, maxLines = 3) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  const push = (s) => lines.push(s);
  for (const w of words) {
    const test = cur ? `${cur} ${w}` : w;
    if (x.measureText(test).width <= maxW) {
      cur = test;
      continue;
    }
    if (cur) push(cur);
    if (x.measureText(w).width <= maxW) {
      cur = w;
    } else {
      let part = '';
      for (const ch of Array.from(w)) {
        if (x.measureText(part + ch).width > maxW) {
          push(part);
          part = ch;
        } else part += ch;
      }
      cur = part;
    }
  }
  if (cur) push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = fitText(x, `${kept[maxLines - 1]} ${lines.slice(maxLines).join(' ')}`, maxW);
    return kept;
  }
  return lines;
}

async function finishCanvas(c) {
  const url = c.toDataURL('image/png');
  const blob = await new Promise((res) => {
    try {
      c.toBlob((b) => res(b), 'image/png');
    } catch {
      res(null);
    }
  });
  return { url, blob };
}

function drawWinners(x, winners, left, cy, size, maxW, font) {
  let px = left;
  const shown = winners.slice(0, 3);
  shown.forEach((w) => {
    drawAvatar(x, w.av, px + size / 2, cy, size);
    px += size + 10;
  });
  x.font = font;
  x.fillStyle = C.ink;
  const names = winners.map((w) => w.nick).join(', ');
  x.fillText(fitText(x, names, Math.max(80, left + maxW - px)), px + 4, cy + 12);
}

/**
 * G02 질문 투표 '오늘의 우리' 카드: 질문별 1등을 모아 보여 준다.
 * items: [{ text, winners: [{ nick, av }], n }]
 */
export async function makeRecapCard({ summary, label, ended, items }) {
  const all = items.map((it) => `${it.text} ${it.winners.map((w) => w.nick).join(' ')}`).join(' ');
  await fontsReady('놀다 오늘의 우리 0123456789표', `${summary} ${label || ''} ${all} 표 외 개 질문 놀다에서 함께한 한 판 #놀다`);
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('오늘의 우리', 80, 272);
  x.font = `800 36px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, summary || '', W - 160), 80, 334);
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 380);
  }
  const rows = items.slice(0, 6);
  let y = 420;
  const gap = 14;
  rows.forEach((it) => {
    x.font = `700 28px ${BODY}`;
    const lines = wrapText(x, `우리 중에 ${it.text}`, W - 220, 2);
    const h = 40 + lines.length * 38 + 66;
    roundRect(x, 80, y, W - 160, h, 22);
    x.fillStyle = C.card;
    x.fill();
    x.lineWidth = 2;
    x.strokeStyle = C.line;
    x.stroke();
    x.fillStyle = C.ink2;
    lines.forEach((ln, li) => x.fillText(ln, 112, y + 52 + li * 38));
    const wy = y + 40 + lines.length * 38 + 26;
    if (it.winners.length) {
      drawWinners(x, it.winners, 112, wy, 48, W - 160 - 200, `800 34px ${BODY}`);
      x.font = `800 30px ${BODY}`;
      x.fillStyle = C.red;
      x.textAlign = 'right';
      x.fillText(`${it.n}표`, W - 112, wy + 11);
      x.textAlign = 'left';
    } else {
      x.font = `700 30px ${BODY}`;
      x.fillStyle = C.muted;
      x.fillText('아무도 고르지 않았어요', 112, wy + 11);
    }
    y += h + gap;
  });
  if (items.length > rows.length) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(`외 ${items.length - rows.length}개 질문`, 84, y + 26);
  }
  drawFooter(x, '우리 중에 누가? · 놀다에서 함께한 한 판');
  return finishCanvas(c);
}

/**
 * G02 연말 시상식 결과 카드: 부문과 수상자를 한 장에.
 * awards: [{ title, grand, winners: [{ nick, av }], n }]
 */
export async function makeAwardsCard({ label, ended, awards }) {
  const all = awards.map((a) => `${a.title} ${a.winners.map((w) => w.nick).join(' ')}`).join(' ');
  await fontsReady('놀다 올해의 시상식 0123456789', `${label || ''} ${all} 수상자 없음 공동 수상 우리 모임 놀다에서 함께한 한 판 #놀다`);
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('올해의 시상식', 80, 272);
  x.font = `800 36px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, `${label || '우리 모임'} · 부문 ${awards.length}개`, W - 160), 80, 334);
  const list = awards.slice(0, 10);
  const colW = (W - 160 - 20) / 2;
  const rowH = 148;
  list.forEach((a, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const px = 80 + col * (colW + 20);
    const py = 384 + row * (rowH + 14);
    roundRect(x, px, py, colW, rowH, 22);
    x.fillStyle = a.grand ? C.redTint : C.card;
    x.fill();
    x.lineWidth = a.grand ? 4 : 2;
    x.strokeStyle = a.grand ? C.red : C.line;
    x.stroke();
    x.font = `800 26px ${BODY}`;
    x.fillStyle = a.grand ? C.red : C.ink2;
    x.fillText(fitText(x, a.title, colW - 48), px + 24, py + 46);
    if (a.winners.length) {
      drawWinners(x, a.winners, px + 24, py + 102, 56, colW - 48, `800 32px ${BODY}`);
    } else {
      x.font = `700 28px ${BODY}`;
      x.fillStyle = C.muted;
      x.fillText('수상자 없음', px + 24, py + 112);
    }
  });
  drawFooter(x, '우리 중에 누가? 연말 시상식 · 놀다에서');
  return finishCanvas(c);
}

/**
 * 상장 카드. award: '올해의 분위기 메이커상', reason: '…해 주었기에'
 */
export async function makeCertificate({ award, reason, nick, av, ended, label, n, total }) {
  const d = new Date(ended || Date.now());
  const dateLine = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  const issuer = '우리 모임 일동';
  const body = `위 사람은 ${reason} 우리 모두의 마음을 모아 이 상장을 드립니다.`;
  await fontsReady(`상 장 ${award} ${nick} 놀다 0123456789`, `${body} ${dateLine} ${issuer} ${n}표 중 표 ${label || ''} 놀다 놀다에서`);
  const { c, x } = newCanvas();
  // 테두리
  x.lineWidth = 8;
  x.strokeStyle = C.red;
  x.strokeRect(44, 44, W - 88, H - 88);
  x.lineWidth = 2;
  x.strokeStyle = C.gold;
  x.strokeRect(64, 64, W - 128, H - 128);
  // 네 모서리 도형
  drawShape(x, 0, 104, 104, 14);
  drawShape(x, 1, W - 104, 104, 14);
  drawShape(x, 2, 104, H - 104, 14);
  drawShape(x, 3, W - 104, H - 104, 14);

  x.textAlign = 'center';
  x.font = `400 120px ${DISPLAY}`;
  x.fillStyle = C.ink;
  x.fillText('상  장', W / 2, 252);
  x.font = `400 64px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText(fitText(x, award, W - 240), W / 2, 360);
  if (total) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(`${total}표 중 ${n}표`, W / 2, 410);
  }
  x.fillStyle = '#fff';
  dot(x, W / 2, 540, 92);
  x.lineWidth = 6;
  x.strokeStyle = C.gold;
  x.beginPath();
  x.arc(W / 2, 540, 92, 0, Math.PI * 2);
  x.stroke();
  drawAvatar(x, av, W / 2, 540, 160);
  x.font = `400 76px ${DISPLAY}`;
  x.fillStyle = C.ink;
  x.fillText(fitText(x, nick, W - 240), W / 2, 724);
  x.font = `600 36px ${BODY}`;
  x.fillStyle = C.ink2;
  const lines = wrapText(x, body, W - 280, 4);
  lines.forEach((ln, i) => x.fillText(ln, W / 2, 830 + i * 56));
  x.font = `700 32px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(dateLine, W / 2, 1100);
  x.font = `800 38px ${BODY}`;
  x.fillStyle = C.ink;
  x.fillText(fitText(x, issuer, W - 400), W / 2 - 40, 1170);
  // 도장
  const iw = Math.min(x.measureText(issuer).width, W - 400);
  const sx = W / 2 - 40 + iw / 2 + 70;
  x.save();
  x.translate(sx, 1156);
  x.rotate(-0.12);
  x.globalAlpha = 0.9;
  x.strokeStyle = C.red;
  x.lineWidth = 5;
  x.beginPath();
  x.arc(0, 0, 48, 0, Math.PI * 2);
  x.stroke();
  x.font = `400 24px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('놀다', 0, 9);
  x.restore();
  x.font = `600 24px ${BODY}`;
  x.fillStyle = C.muted;
  x.fillText(`${label ? `${label} · ` : ''}놀다 · 놀다에서`, W / 2, H - 120);
  x.textAlign = 'left';
  return finishCanvas(c);
}

function drawHeart(x, cx, cy, size, color) {
  x.save();
  x.translate(cx - size / 2, cy - size / 2);
  x.scale(size / 24, size / 24);
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(12, 21);
  x.bezierCurveTo(5, 15.6, 1.5, 12, 1.5, 7.3);
  x.bezierCurveTo(1.5, 4, 4, 1.5, 7.1, 1.5);
  x.bezierCurveTo(9.1, 1.5, 10.9, 2.6, 12, 4.3);
  x.bezierCurveTo(13.1, 2.6, 14.9, 1.5, 16.9, 1.5);
  x.bezierCurveTo(20, 1.5, 22.5, 4, 22.5, 7.3);
  x.bezierCurveTo(22.5, 12, 19, 15.6, 12, 21);
  x.closePath();
  x.fill();
  x.restore();
}

function ringAvatar(x, av, cx, cy, size, ring = '#fff') {
  x.fillStyle = ring;
  dot(x, cx, cy, size / 2 + 8);
  drawAvatar(x, av, cx, cy, size);
}

/**
 * G03 밸런스 게임 질문별 결과 카드: 질문마다 A·B 비율 막대.
 * items: [{ a, b, na, nb, kind }], highlight: { label, people: [{ nick, av }], value } | null
 */
export async function makeBalanceCard({ summary, label, ended, items, highlight }) {
  const hl = highlight ? `${highlight.label} ${highlight.people.map((p) => p.nick).join(' ')} ${highlight.value}` : '';
  const all = items.map((it) => `${it.a} ${it.b}`).join(' ');
  await fontsReady(
    `놀다 밸런스 게임 ${highlight ? `${highlight.value} ${highlight.people.map((p) => p.nick).join(' ')}` : ''} 0123456789%`,
    `${summary} ${label || ''} ${all} ${hl} 외 개 질문 아무도 안 골랐어요 놀다에서 함께한 한 판 #놀다 0123456789%`,
  );
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('밸런스 게임', 80, 272);
  x.font = `800 36px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, summary || '', W - 160), 80, 334);
  let y = 372;
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 380);
    y = 408;
  }
  if (highlight && highlight.people.length) {
    const hh = 132;
    roundRect(x, 80, y, W - 160, hh, 28);
    x.fillStyle = C.red;
    x.fill();
    x.font = `800 26px ${BODY}`;
    x.fillStyle = '#ffe1d9';
    x.fillText(fitText(x, highlight.label, 560), 112, y + 46);
    let px = 112;
    const shown = highlight.people.slice(0, 3);
    shown.forEach((p) => {
      ringAvatar(x, p.av, px + 30, y + 92, 52);
      px += 70;
    });
    x.font = `400 54px ${DISPLAY}`;
    const vw = x.measureText(highlight.value).width;
    x.fillStyle = '#fff';
    x.textAlign = 'right';
    x.fillText(highlight.value, W - 112, y + 108);
    x.textAlign = 'left';
    x.font = `400 42px ${DISPLAY}`;
    x.fillText(fitText(x, shown.map((p) => p.nick).join(', '), Math.max(120, W - 112 - vw - 40 - (px + 6))), px + 6, y + 107);
    y += hh + 22;
  }
  const rows = items.slice(0, highlight ? 5 : 6);
  const rh = 104;
  rows.forEach((it) => {
    roundRect(x, 80, y, W - 160, rh, 22);
    x.fillStyle = C.card;
    x.fill();
    x.lineWidth = 2;
    x.strokeStyle = C.line;
    x.stroke();
    const tot = it.na + it.nb;
    const pa = tot ? Math.round((it.na / tot) * 100) : 0;
    const pb = tot ? 100 - pa : 0;
    const half = (W - 224 - 40) / 2;
    x.font = `800 28px ${BODY}`;
    x.fillStyle = it.kind === 'split' && it.na < it.nb ? C.muted : C.ink;
    x.fillText(fitText(x, it.a, half), 112, y + 42);
    x.fillStyle = it.kind === 'split' && it.nb < it.na ? C.muted : C.ink;
    x.textAlign = 'right';
    x.fillText(fitText(x, it.b, half), W - 112, y + 42);
    x.textAlign = 'left';
    const bx = 112;
    const by = y + 58;
    const bw = W - 224;
    const bh = 30;
    x.save();
    roundRect(x, bx, by, bw, bh, 15);
    x.clip();
    x.fillStyle = C.sunk;
    x.fillRect(bx, by, bw, bh);
    if (tot) {
      const wa = Math.round((bw * pa) / 100);
      x.fillStyle = C.opts[0];
      x.fillRect(bx, by, wa, bh);
      x.fillStyle = C.opts[1];
      x.fillRect(bx + wa, by, bw - wa, bh);
    }
    x.restore();
    x.font = `800 22px ${BODY}`;
    if (tot) {
      x.fillStyle = '#fff';
      if (pa >= 12) x.fillText(`${pa}%`, bx + 14, by + 23);
      x.textAlign = 'right';
      if (pb >= 12) x.fillText(`${pb}%`, bx + bw - 14, by + 23);
    } else {
      x.fillStyle = C.muted;
      x.textAlign = 'center';
      x.fillText('아무도 안 골랐어요', bx + bw / 2, by + 23);
    }
    x.textAlign = 'left';
    y += rh + 12;
  });
  if (items.length > rows.length) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(`외 ${items.length - rows.length}개 질문`, 84, y + 26);
  }
  drawFooter(x, '밸런스 게임 · 놀다에서 함께한 한 판');
  return finishCanvas(c);
}

/**
 * G03 취향 일치 카드. 둘이면 취향 일치율, 셋 이상이면 취향 쌍둥이 순위.
 * duo: { a: { nick, av }, b, rate, same, common } | null, text: 일치율 한마디,
 * pairs: [{ a, b, rate }], items: 질문별 결과(둘이면 same 포함)
 */
export async function makeMatchCard({ summary, label, ended, duo, text, pairs, items }) {
  const list = pairs || [];
  const names = duo ? `${duo.a.nick} ${duo.b.nick}` : list.map((p) => `${p.a.nick} ${p.b.nick}`).join(' ');
  // 둘 다 같은 쪽을 고른 질문의 그 선택지
  const both = duo ? (items || []).filter((it) => it.same && (it.na === 2 || it.nb === 2)).map((it) => (it.na === 2 ? it.a : it.b)) : [];
  await fontsReady(
    `놀다 취향 일치율 취향 쌍둥이 ${names} 0123456789%`,
    `${summary} ${label || ''} ${text || ''} ${names} ${both.join(' ')} 문제 중 같은 선택 둘 다 고른 것 오늘의 취향 쌍둥이 아직 짝을 정하지 못했어요 놀다에서 #놀다 0123456789%`,
  );
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText(duo ? '취향 일치율' : '취향 쌍둥이', 80, 272);
  x.font = `800 36px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, summary || '', W - 160), 80, 334);
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 380);
  }
  if (duo) {
    const cy = 548;
    [
      [W / 2 - 230, duo.a],
      [W / 2 + 230, duo.b],
    ].forEach(([cx, p]) => {
      x.fillStyle = C.line;
      dot(x, cx, cy, 100);
      ringAvatar(x, p.av, cx, cy, 168);
      x.font = `400 52px ${DISPLAY}`;
      x.fillStyle = C.ink;
      x.textAlign = 'center';
      x.fillText(fitText(x, p.nick, 380), cx, cy + 156);
    });
    drawHeart(x, W / 2, cy, 64, C.red);
    x.textAlign = 'center';
    x.font = `400 220px ${DISPLAY}`;
    x.fillStyle = C.red;
    x.fillText(`${duo.rate}%`, W / 2, 944);
    x.font = `800 48px ${BODY}`;
    x.fillStyle = C.ink;
    x.fillText(fitText(x, text || '', W - 200), W / 2, 1024);
    x.font = `700 30px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(`${duo.common}문제 중 ${duo.same}문제 같은 선택`, W / 2, 1076);
    if (both.length) {
      x.font = `700 28px ${BODY}`;
      x.fillStyle = C.ink2;
      x.fillText(fitText(x, `둘 다 고른 것 · ${both.slice(0, 3).join(' · ')}`, W - 200), W / 2, 1150);
    }
    x.textAlign = 'left';
  } else if (list.length) {
    const top = list[0];
    let y = 420;
    roundRect(x, 80, y, W - 160, 300, 32);
    x.fillStyle = C.red;
    x.fill();
    ringAvatar(x, top.a.av, 220, y + 150, 124);
    ringAvatar(x, top.b.av, 352, y + 150, 124);
    x.font = `800 30px ${BODY}`;
    x.fillStyle = '#ffe1d9';
    x.fillText('오늘의 취향 쌍둥이', 466, y + 98);
    x.font = `400 56px ${DISPLAY}`;
    x.fillStyle = '#fff';
    x.fillText(fitText(x, `${top.a.nick} · ${top.b.nick}`, W - 80 - 466 - 32), 466, y + 172);
    x.font = `400 80px ${DISPLAY}`;
    x.fillText(`${top.rate}%`, 466, y + 258);
    y += 300 + 26;
    list.slice(1, 5).forEach((p, k) => {
      const rh = 96;
      roundRect(x, 80, y, W - 160, rh, 22);
      x.fillStyle = C.card;
      x.fill();
      x.lineWidth = 2;
      x.strokeStyle = C.line;
      x.stroke();
      x.font = `400 44px ${DISPLAY}`;
      x.fillStyle = C.muted;
      x.textAlign = 'center';
      x.fillText(String(p.rank || k + 2), 132, y + 63);
      x.textAlign = 'left';
      drawAvatar(x, p.a.av, 214, y + rh / 2, 58);
      drawAvatar(x, p.b.av, 268, y + rh / 2, 58);
      x.font = `800 34px ${BODY}`;
      x.fillStyle = C.ink;
      x.fillText(fitText(x, `${p.a.nick} · ${p.b.nick}`, W - 160 - 240 - 180), 318, y + 60);
      x.font = `400 44px ${DISPLAY}`;
      x.fillStyle = C.red;
      x.textAlign = 'right';
      x.fillText(`${p.rate}%`, W - 112, y + 63);
      x.textAlign = 'left';
      y += rh + 12;
    });
  } else {
    x.font = `800 40px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText('아직 짝을 정하지 못했어요', 80, 520);
  }
  drawFooter(x, '밸런스 게임 취향 일치 · 놀다에서');
  return finishCanvas(c);
}

function crownAt(x, cx, top, w) {
  const s = w / 92;
  x.save();
  x.translate(cx - w / 2, top);
  x.scale(s, s);
  x.fillStyle = C.gold;
  x.strokeStyle = '#fff';
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(0, 14);
  x.lineTo(22, 34);
  x.lineTo(46, 0);
  x.lineTo(70, 34);
  x.lineTo(92, 14);
  x.lineTo(84, 54);
  x.lineTo(8, 54);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
}

/**
 * G04 찐친 순위 카드: 주인공 이름·날짜·지점과 친구 순위.
 * star: { nick, av }, rows: [{ pid, rank, nick, av, score }]
 */
export async function makeStarCard({ star, rows, label, ended, summary, meId }) {
  const d = new Date(ended || Date.now());
  const dateLine = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  const nick = (star && star.nick) || '주인공';
  await fontsReady(`놀다 찐친 순위 ${nick} ${rows.map((r) => r.nick).join(' ')} 0123456789점`, `${summary || ''} ${label || ''} ${dateLine} 오늘의 주인공 ${rows.map((r) => `${r.nick} (나)`).join(' ')} 0123456789점 주인공 퀴즈 놀다에서 #놀다 아직 맞힌 친구가 없어요`);
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('찐친 순위', 80, 272);
  x.font = `800 34px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, summary || '', W - 160), 80, 332);
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 376);
  }
  // 주인공 칸
  let y = 408;
  roundRect(x, 80, y, W - 160, 228, 32);
  x.fillStyle = C.red;
  x.fill();
  crownAt(x, 200, y + 26, 70);
  ringAvatar(x, star ? star.av : 0, 200, y + 140, 112);
  x.font = `800 28px ${BODY}`;
  x.fillStyle = '#ffe1d9';
  x.fillText('오늘의 주인공', 320, y + 78);
  x.font = `400 74px ${DISPLAY}`;
  x.fillStyle = '#fff';
  x.fillText(fitText(x, nick, W - 160 - 280), 316, y + 156);
  x.font = `700 28px ${BODY}`;
  x.fillStyle = '#ffe1d9';
  x.fillText(dateLine, 320, y + 200);
  y += 228 + 26;
  // 친구 순위(최대 5줄, 내가 밖이면 마지막 줄에)
  let show = rows.slice(0, 5);
  const mine = rows.find((r) => r.pid === meId);
  if (mine && !show.includes(mine)) show = rows.slice(0, 4).concat(mine);
  const rh = 90;
  show.forEach((r, i) => {
    const ry = y + i * (rh + 12);
    const me = r.pid === meId;
    roundRect(x, 80, ry, W - 160, rh, 22);
    x.fillStyle = me ? C.redTint : C.card;
    x.fill();
    x.lineWidth = me ? 4 : 2;
    x.strokeStyle = me ? C.red : C.line;
    x.stroke();
    x.font = `400 44px ${DISPLAY}`;
    x.fillStyle = r.rank === 1 ? C.gold : r.rank === 2 ? C.silver : r.rank === 3 ? C.bronze : C.muted;
    x.textAlign = 'center';
    x.fillText(String(r.rank), 136, ry + 60);
    x.textAlign = 'left';
    drawAvatar(x, r.av, 216, ry + rh / 2, 60);
    x.font = `800 36px ${BODY}`;
    x.fillStyle = C.ink;
    x.fillText(fitText(x, r.nick + (me ? ' (나)' : ''), 470), 264, ry + 58);
    x.font = `800 32px ${BODY}`;
    x.fillStyle = r.rank === 1 ? C.red : C.ink2;
    x.textAlign = 'right';
    x.fillText(`${fmt(r.score)}점`, W - 112, ry + 57);
    x.textAlign = 'left';
  });
  if (!show.length) {
    x.font = `700 32px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText('아직 맞힌 친구가 없어요', 84, y + 50);
  }
  drawFooter(x, '주인공 퀴즈 · 놀다에서');
  return finishCanvas(c);
}

/**
 * G04 주인공 사용 설명서 카드: 주인공이 직접 고른 답 모음.
 * items: [{ text, answer }]
 */
export async function makeStarAboutCard({ star, items, label, ended }) {
  const nick = (star && star.nick) || '주인공';
  const title = `${nick} 사용 설명서`;
  const all = items.map((it) => `${it.text} ${it.answer}`).join(' ');
  await fontsReady(`놀다 ${title} ${items.map((it) => it.answer).join(' ')}`, `${all} ${label || ''} 주인공이 직접 고른 답 외 개 주인공 퀴즈 놀다에서 #놀다`);
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 92px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText(fitText(x, title, W - 160 - 170), 80, 268);
  ringAvatar(x, star ? star.av : 0, W - 150, 228, 120);
  crownAt(x, W - 150, 138, 56);
  x.font = `800 34px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText('주인공이 직접 고른 답', 80, 330);
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 374);
  }
  const rows = items.slice(0, 7);
  let y = 412;
  const rh = 104;
  rows.forEach((it) => {
    roundRect(x, 80, y, W - 160, rh, 22);
    x.fillStyle = C.card;
    x.fill();
    x.lineWidth = 2;
    x.strokeStyle = C.line;
    x.stroke();
    x.font = `700 26px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, it.text, W - 224), 112, y + 40);
    x.font = `800 38px ${BODY}`;
    x.fillStyle = C.ink;
    x.fillText(fitText(x, it.answer, W - 224), 112, y + 84);
    y += rh + 12;
  });
  if (items.length > rows.length) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(`외 ${items.length - rows.length}개`, 84, y + 24);
  }
  drawFooter(x, '주인공 퀴즈 · 놀다에서');
  return finishCanvas(c);
}

/**
 * G05 라이어 게임 결과 카드: 라운드별 제시어·라이어·결과, 아래에 순위.
 * recap: [{ round, topicLabel, word, fool, win, liars: [{ pid, nick, av, result, guess }] }]
 * headline: (R) => { h, s } — 화면과 같은 문구를 쓰려고 넘겨받는다
 */
export async function makeLiarCard({ recap, rows, label, ended, summary, meId, headline }) {
  const RES = { caught: '잡힘', escape: '살아남음', reverse: '역전' };
  const one = recap.length === 1;
  const hl = one ? headline({ win: recap[0].win, liars: recap[0].liars }) : { h: '라이어 게임', s: `${recap.length}라운드 결과` };
  const words = recap.map((r) => `${r.word} ${r.fool || ''} ${r.topicLabel} ${r.liars.map((l) => `${l.nick} ${l.guess || ''}`).join(' ')}`).join(' ');
  await fontsReady(`놀다 ${hl.h} ${recap.map((r) => r.word).join(' ')} 제시어`, `${hl.s} ${summary || ''} ${label || ''} ${words} ${rows.map((r) => `${r.nick} (나)`).join(' ')} 0123456789점 라운드 라이어 잡힘 살아남음 역전 고른 답 받은 말 주제 라이어 게임 놀다에서 #놀다`);
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText(fitText(x, hl.h, W - 160), 80, 272);
  x.font = `800 34px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, [hl.s, summary].filter(Boolean).join(' · '), W - 160), 80, 332);
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 376);
  }
  let y = 410;
  const list = recap.slice(0, 3);
  const bh = one ? 250 : 168;
  list.forEach((r) => {
    roundRect(x, 80, y, W - 160, bh, 30);
    x.fillStyle = one ? C.red : C.card;
    x.fill();
    if (!one) {
      x.lineWidth = 2;
      x.strokeStyle = C.line;
      x.stroke();
    }
    const fg = one ? '#fff' : C.ink;
    const sub = one ? '#ffe1d9' : C.muted;
    x.font = `800 ${one ? 30 : 26}px ${BODY}`;
    x.fillStyle = sub;
    x.fillText(fitText(x, `${one ? '' : `라운드 ${r.round} · `}주제 ${r.topicLabel}`, 520), 116, y + (one ? 62 : 50));
    x.font = `400 ${one ? 92 : 62}px ${DISPLAY}`;
    x.fillStyle = fg;
    x.fillText(fitText(x, r.word, 520), 112, y + (one ? 160 : 118));
    if (r.fool) {
      x.font = `700 ${one ? 28 : 24}px ${BODY}`;
      x.fillStyle = sub;
      x.fillText(fitText(x, `라이어가 받은 말 ‘${r.fool}’`, 520), 116, y + (one ? 212 : 152));
    }
    // 오른쪽: 라이어(최대 2명)
    const ls = r.liars.slice(0, 2);
    ls.forEach((l, j) => {
      const cy = ls.length === 1 ? y + bh / 2 : y + bh / 2 + (j === 0 ? -bh / 4 : bh / 4);
      const size = ls.length === 1 ? (one ? 108 : 78) : one ? 74 : 56;
      const cx = W - 80 - 300;
      if (one) {
        x.fillStyle = '#fff';
        dot(x, cx, cy, size / 2 + 6);
      }
      drawAvatar(x, l.av, cx, cy, size);
      x.font = `800 ${ls.length === 1 ? 34 : 28}px ${BODY}`;
      x.fillStyle = fg;
      x.fillText(fitText(x, l.nick, 220), cx + size / 2 + 18, cy - 4);
      x.font = `800 ${ls.length === 1 ? 26 : 22}px ${BODY}`;
      x.fillStyle = one ? '#fff' : l.result === 'caught' ? C.muted : C.red;
      x.fillText(fitText(x, `라이어 · ${RES[l.result]}`, 220), cx + size / 2 + 18, cy + (ls.length === 1 ? 32 : 26));
    });
    y += bh + 16;
  });
  // 순위(남는 자리만큼)
  const rh = 80;
  const room = Math.max(0, Math.floor((H - 150 - y) / (rh + 10)));
  let show = rows.slice(0, Math.min(5, room));
  const mine = rows.find((r) => r.pid === meId);
  if (mine && show.length && !show.includes(mine)) show = show.slice(0, -1).concat(mine);
  show.forEach((r, i) => {
    const ry = y + 6 + i * (rh + 10);
    const me = r.pid === meId;
    roundRect(x, 80, ry, W - 160, rh, 20);
    x.fillStyle = me ? C.redTint : C.card;
    x.fill();
    x.lineWidth = me ? 4 : 2;
    x.strokeStyle = me ? C.red : C.line;
    x.stroke();
    x.font = `400 40px ${DISPLAY}`;
    x.fillStyle = r.rank === 1 ? C.gold : r.rank === 2 ? C.silver : r.rank === 3 ? C.bronze : C.muted;
    x.textAlign = 'center';
    x.fillText(String(r.rank), 132, ry + 54);
    x.textAlign = 'left';
    drawAvatar(x, r.av, 206, ry + rh / 2, 54);
    x.font = `800 32px ${BODY}`;
    x.fillStyle = C.ink;
    x.fillText(fitText(x, r.nick + (me ? ' (나)' : ''), 480), 250, ry + 52);
    x.font = `800 30px ${BODY}`;
    x.fillStyle = r.rank === 1 && r.score > 0 ? C.red : C.ink2;
    x.textAlign = 'right';
    x.fillText(`${fmt(r.score)}점`, W - 110, ry + 51);
    x.textAlign = 'left';
  });
  drawFooter(x, '라이어 게임 · 놀다에서');
  return finishCanvas(c);
}

// G06 앨범 칸 하나(문장 또는 그림)
function relayTile(x, it, k, tx, ty, tw, th, art) {
  const pad = 14;
  const byH = 46;
  const text = it.k !== 'draw';
  roundRect(x, tx, ty, tw, th, 24);
  x.fillStyle = text ? C.redTint : C.card;
  x.fill();
  if (!text) {
    x.lineWidth = 2;
    x.strokeStyle = C.line;
    x.stroke();
  }
  const innerH = th - byH - pad;
  if (it.hidden || (!text && !it.id)) {
    x.font = `700 26px ${BODY}`;
    x.fillStyle = C.muted;
    x.textAlign = 'center';
    x.fillText('가려진 장면', tx + tw / 2, ty + pad + innerH / 2 + 8);
    x.textAlign = 'left';
  } else if (!text) {
    const sz = Math.min(tw - pad * 2, innerH);
    const ox = tx + (tw - sz) / 2;
    const oy = ty + pad;
    renderStrokes(x, art[it.id] || [], ox, oy, sz, '#ffffff');
    x.lineWidth = 2;
    x.strokeStyle = C.line;
    x.strokeRect(ox, oy, sz, sz);
  } else {
    const fs = tw > 400 ? 40 : 30;
    x.font = `800 ${fs}px ${BODY}`;
    x.fillStyle = C.ink;
    const lines = wrapText(x, `“${it.text || ''}”`, tw - 52, 4);
    const lh = fs * 1.3;
    const y0 = ty + pad + innerH / 2 - ((lines.length - 1) * lh) / 2 + fs * 0.36;
    x.textAlign = 'center';
    lines.forEach((ln, j) => x.fillText(ln, tx + tw / 2, y0 + j * lh));
    x.textAlign = 'left';
  }
  // 번호
  x.fillStyle = text ? C.red : C.ink;
  dot(x, tx + 30, ty + 30, 19);
  x.font = `800 22px ${BODY}`;
  x.fillStyle = '#fff';
  x.textAlign = 'center';
  x.fillText(String(k + 1), tx + 30, ty + 38);
  x.textAlign = 'left';
  // 누가, 하트
  const by = ty + th - byH / 2 - 4;
  const heartW = it.n ? 70 : 0;
  if (it.by) {
    drawAvatar(x, it.by.av, tx + pad + 18, by, 34);
    x.font = `800 24px ${BODY}`;
    x.fillStyle = C.ink2;
    x.fillText(fitText(x, it.by.nick, tw - pad * 2 - 48 - heartW), tx + pad + 44, by + 8);
  } else {
    x.font = `800 24px ${BODY}`;
    x.fillStyle = C.red;
    x.fillText('랜덤 제시어', tx + pad + 4, by + 8);
  }
  if (it.n) {
    x.font = `800 26px ${BODY}`;
    x.fillStyle = C.red;
    x.textAlign = 'right';
    x.fillText(String(it.n), tx + tw - pad - 4, by + 9);
    const nw = x.measureText(String(it.n)).width;
    x.textAlign = 'left';
    drawHeart(x, tx + tw - pad - 4 - nw - 20, by, 28, C.red);
  }
}

/**
 * G06 그림 릴레이 카드.
 * kind 'album': 한 앨범의 변천사(문장 → 그림 → 문장 …), 'best': 하트를 가장 많이 받은 장면 3개
 * items: [{ k: 'text' | 'draw', by: { nick, av } | null, text, id, hidden, n }], art: { 그림 아이디: 획 목록 }
 */
export async function makeRelayCard({ kind, owner, mine, items, art, label, ended, summary }) {
  const album = kind === 'album';
  const title = album ? `${(owner && owner.nick) || '친구'}의 앨범` : '베스트 장면';
  const sub = album ? (mine ? '내 문장이 이렇게 바뀌었어요' : '처음 문장이 이렇게 바뀌었어요') : '하트를 가장 많이 받은 장면';
  const texts = items.map((it) => `${it.text || ''} ${it.by ? it.by.nick : ''}`).join(' ');
  await fontsReady(`놀다 ${title} 0123456789위`, `${sub} ${summary || ''} ${label || ''} ${texts} “” 랜덤 제시어 가려진 장면 하트 개 그림 릴레이 놀다에서 #놀다 0123456789`);
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 96px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText(fitText(x, title, W - 160), 80, 268);
  x.font = `800 34px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, [sub, summary].filter(Boolean).join(' · '), W - 160), 80, 328);
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 372);
  }
  const top = 404;
  const bottom = H - 146;
  if (album) {
    const list = items.slice(0, 9);
    const n = list.length;
    const cols = n <= 4 ? 2 : 3;
    const rows = Math.max(1, Math.ceil(n / cols));
    const gap = 20;
    const tw = (W - 160 - gap * (cols - 1)) / cols;
    const th = Math.min(cols === 2 ? 380 : 300, (bottom - top - gap * (rows - 1)) / rows);
    list.forEach((it, k) => {
      const col = k % cols;
      const row = Math.floor(k / cols);
      relayTile(x, it, k, 80 + col * (tw + gap), top + row * (th + gap), tw, th, art);
    });
  } else {
    const list = items.slice(0, 3);
    const rh = 240;
    const gap = 22;
    list.forEach((b, k) => {
      const ry = top + k * (rh + gap);
      const first = k === 0;
      const rank = 1 + list.filter((o) => o.n > b.n).length;
      roundRect(x, 80, ry, W - 160, rh, 30);
      x.fillStyle = first ? C.red : C.card;
      x.fill();
      if (!first) {
        x.lineWidth = 2;
        x.strokeStyle = C.line;
        x.stroke();
      }
      const sz = rh - 36;
      const ox = 100;
      const oy = ry + 18;
      if (b.k === 'draw') {
        renderStrokes(x, art[b.id] || [], ox, oy, sz, '#ffffff');
        if (!first) {
          x.lineWidth = 2;
          x.strokeStyle = C.line;
          x.strokeRect(ox, oy, sz, sz);
        }
      } else {
        roundRect(x, ox, oy, sz, sz, 20);
        x.fillStyle = first ? '#ffffff' : C.redTint;
        x.fill();
        x.font = `800 28px ${BODY}`;
        x.fillStyle = C.ink;
        const lines = wrapText(x, `“${b.text || ''}”`, sz - 32, 5);
        const lh = 36;
        const y0 = oy + sz / 2 - ((lines.length - 1) * lh) / 2 + 10;
        x.textAlign = 'center';
        lines.forEach((ln, j) => x.fillText(ln, ox + sz / 2, y0 + j * lh));
        x.textAlign = 'left';
      }
      const lx = ox + sz + 40;
      x.font = `400 64px ${DISPLAY}`;
      x.fillStyle = first ? '#ffffff' : rank === 2 ? C.silver : rank === 3 ? C.bronze : C.gold;
      x.fillText(`${rank}위`, lx, ry + 92);
      if (b.by) {
        drawAvatar(x, b.by.av, lx + 26, ry + 148, 52);
        x.font = `800 40px ${BODY}`;
        x.fillStyle = first ? '#ffffff' : C.ink;
        x.fillText(fitText(x, b.by.nick, W - 80 - 40 - (lx + 66)), lx + 66, ry + 162);
      }
      drawHeart(x, lx + 18, ry + 204, 32, first ? '#ffffff' : C.red);
      x.font = `800 32px ${BODY}`;
      x.fillStyle = first ? '#ffe1d9' : C.red;
      x.fillText(`하트 ${b.n}개`, lx + 46, ry + 215);
    });
  }
  drawFooter(x, '그림 릴레이 · 놀다에서');
  return finishCanvas(c);
}

/**
 * G07 초성 퀴즈 결과 카드: 문제(초성 → 정답) 최대 6개, 아래에 순위(팀전이면 팀 점수).
 * items: [{ cho, a, tl, first: { nick } | null, win }], teams: [{ k, name, score, rank, members }] | null
 */
export async function makeChosungCard({ items, teams, rows, label, ended, summary, meId }) {
  const list = items.slice(0, 6);
  const words = list.map((x) => `${x.cho} ${x.a} ${x.tl} ${x.first ? x.first.nick : ''}`).join(' ');
  const teamText = teams ? teams.map((t) => `${t.name} ${t.score}`).join(' ') : '';
  await fontsReady(`놀다 초성 퀴즈 ${list.map((x) => x.cho).join(' ')} 0123456789위점`, `${summary || ''} ${label || ''} ${words} ${teamText} ${rows.map((r) => `${r.nick} (나)`).join(' ')} 1등 아무도 못 맞힘 0123456789점 위 초성 퀴즈 놀다에서 #놀다`);
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('초성 퀴즈', 80, 268);
  x.font = `800 34px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, summary || '', W - 160), 80, 328);
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 372);
  }
  // 문제 칸(2열)
  const gap = 18;
  const bw = (W - 160 - gap) / 2;
  const bh = 128;
  let y = 404;
  list.forEach((it, k) => {
    const bx = 80 + (k % 2) * (bw + gap);
    const by = y + Math.floor(k / 2) * (bh + 14);
    roundRect(x, bx, by, bw, bh, 24);
    x.fillStyle = k === 0 ? C.red : C.card;
    x.fill();
    if (k !== 0) {
      x.lineWidth = 2;
      x.strokeStyle = C.line;
      x.stroke();
    }
    const fg = k === 0 ? '#ffffff' : C.ink;
    const sub = k === 0 ? '#ffe1d9' : C.muted;
    x.font = `400 44px ${DISPLAY}`;
    x.fillStyle = k === 0 ? '#ffffff' : C.red;
    x.fillText(fitText(x, it.cho, bw - 48), bx + 24, by + 56);
    x.font = `800 30px ${BODY}`;
    x.fillStyle = fg;
    x.fillText(fitText(x, it.a, bw - 48), bx + 24, by + 96);
    x.font = `700 21px ${BODY}`;
    x.fillStyle = sub;
    x.textAlign = 'right';
    const who = teams ? (it.win != null ? (teams.find((t) => t.k === it.win) || {}).name || '' : '아무도 못 맞힘') : it.first ? `1등 ${it.first.nick}` : '아무도 못 맞힘';
    x.fillText(fitText(x, who, bw / 2), bx + bw - 22, by + 34);
    x.textAlign = 'left';
  });
  y += Math.ceil(list.length / 2) * (bh + 14) + 16;
  // 순위
  const rh = 80;
  const room = Math.max(0, Math.floor((H - 150 - y) / (rh + 10)));
  let lines;
  if (teams) {
    lines = teams
      .slice()
      .sort((a, b) => a.rank - b.rank || a.k - b.k)
      .map((t) => ({ rank: t.rank, nick: t.name, score: t.score, me: t.members.some((p) => p.pid === meId), team: t.k, sub: t.members.map((p) => p.nick).join(' · ') }));
  } else {
    lines = rows.map((r) => ({ rank: r.rank, nick: r.nick, score: r.score, me: r.pid === meId, av: r.av, pid: r.pid }));
  }
  let show = lines.slice(0, Math.min(teams ? 4 : 5, room));
  const mine = lines.find((r) => r.me);
  if (mine && show.length && !show.includes(mine)) show = show.slice(0, -1).concat(mine);
  show.forEach((r, i) => {
    const ry = y + i * (rh + 10);
    roundRect(x, 80, ry, W - 160, rh, 20);
    x.fillStyle = r.me ? C.redTint : C.card;
    x.fill();
    x.lineWidth = r.me ? 4 : 2;
    x.strokeStyle = r.me ? C.red : C.line;
    x.stroke();
    x.font = `400 40px ${DISPLAY}`;
    x.fillStyle = r.rank === 1 ? C.gold : r.rank === 2 ? C.silver : r.rank === 3 ? C.bronze : C.muted;
    x.textAlign = 'center';
    x.fillText(String(r.rank), 132, ry + 54);
    x.textAlign = 'left';
    if (teams) drawShape(x, r.team, 206, ry + rh / 2, 22);
    else drawAvatar(x, r.av, 206, ry + rh / 2, 54);
    x.font = `800 32px ${BODY}`;
    x.fillStyle = C.ink;
    x.fillText(fitText(x, r.nick + (r.me && !teams ? ' (나)' : ''), teams ? 200 : 480), 250, ry + 52);
    if (teams && r.sub) {
      x.font = `700 22px ${BODY}`;
      x.fillStyle = C.muted;
      x.fillText(fitText(x, r.sub, 380), 420, ry + 50);
    }
    x.font = `800 30px ${BODY}`;
    x.fillStyle = r.rank === 1 && r.score > 0 ? C.red : C.ink2;
    x.textAlign = 'right';
    x.fillText(`${fmt(r.score)}점`, W - 110, ry + 51);
    x.textAlign = 'left';
  });
  drawFooter(x, '초성 퀴즈 · 놀다에서');
  return finishCanvas(c);
}

/**
 * G08 몸으로 말해요 결과 카드: 팀 순위, 오늘의 몸짓왕, 맞힌 제시어.
 * teams: [{ k, name, score, rank, members: [{ pid, nick, av }] }]
 * turns: [{ team, round, explainer, ok, pass, words: [{ w, ok }] }]
 */
export async function makeGestureCard({ teams, turns, best, label, ended, summary, meId }) {
  const sorted = teams.slice().sort((a, b) => a.rank - b.rank || a.k - b.k);
  const okWords = [];
  for (const t of turns) for (const w of t.words) if (w.ok) okWords.push(w.w);
  const names = sorted.map((t) => `${t.name} ${t.members.map((p) => p.nick).join(' ')}`).join(' ');
  await fontsReady(
    `놀다 몸으로 말해요 0123456789위점개 ${sorted.map((t) => t.name).join(' ')}`,
    `${summary || ''} ${label || ''} ${names} ${best && best.explainer ? best.explainer.nick : ''} ${okWords.join(' ')} 우리 팀 오늘의 몸짓왕 한 차례 맞힌 제시어 방장 폰 0123456789점 위 개 몸으로 말해요 놀다에서 #놀다`,
  );
  const { c, x } = newCanvas();
  drawHeader(x, ended);
  x.font = `400 100px ${DISPLAY}`;
  x.fillStyle = C.red;
  x.fillText('몸으로 말해요', 80, 268);
  x.font = `800 34px ${BODY}`;
  x.fillStyle = C.ink2;
  x.fillText(fitText(x, summary || '', W - 160), 80, 328);
  if (label) {
    x.font = `700 28px ${BODY}`;
    x.fillStyle = C.muted;
    x.fillText(fitText(x, label, W - 160), 80, 372);
  }
  // 팀 순위
  let y = 410;
  const rh = sorted.length > 2 ? 136 : 156;
  sorted.forEach((t) => {
    const mine = t.members.some((p) => p.pid === meId);
    const win = t.rank === 1;
    roundRect(x, 80, y, W - 160, rh, 28);
    x.fillStyle = win ? C.redTint : C.card;
    x.fill();
    x.lineWidth = win ? 4 : 2;
    x.strokeStyle = win ? C.red : C.line;
    x.stroke();
    // 왼쪽 팀 색 띠
    x.save();
    roundRect(x, 80, y, W - 160, rh, 28);
    x.clip();
    x.fillStyle = C.opts[t.k];
    x.fillRect(80, y, 14, rh);
    x.restore();
    x.font = `400 52px ${DISPLAY}`;
    x.fillStyle = t.rank === 1 ? C.gold : t.rank === 2 ? C.silver : C.bronze;
    x.textAlign = 'center';
    x.fillText(`${t.rank}위`, 166, y + rh / 2 + 18);
    x.textAlign = 'left';
    drawShape(x, t.k, 262, y + 52, 20);
    x.font = `800 40px ${BODY}`;
    x.fillStyle = C.ink;
    const nm = t.name + (mine ? ' (우리 팀)' : '');
    x.fillText(fitText(x, nm, 420), 298, y + 66);
    x.font = `700 24px ${BODY}`;
    x.fillStyle = C.muted;
    const mem = t.members.length ? t.members.map((p) => p.nick).join(' · ') : '폰 없이 TV로';
    x.fillText(fitText(x, mem, W - 160 - 218 - 220), 242, y + rh - 34);
    x.font = `400 80px ${DISPLAY}`;
    x.fillStyle = win && t.score > 0 ? C.red : C.ink2;
    x.textAlign = 'right';
    x.fillText(String(t.score), W - 150, y + rh / 2 + 28);
    x.font = `800 30px ${BODY}`;
    x.fillText('점', W - 112, y + rh / 2 + 26);
    x.textAlign = 'left';
    y += rh + 14;
  });
  // 오늘의 몸짓왕
  if (best) {
    y += 6;
    const bh = 124;
    roundRect(x, 80, y, W - 160, bh, 28);
    x.fillStyle = C.ink;
    x.fill();
    const who = best.explainer;
    let tx = 120;
    if (who) {
      drawAvatar(x, who.av, 150, y + bh / 2, 76);
      tx = 214;
    }
    x.font = `700 24px ${BODY}`;
    x.fillStyle = '#d9d0c9';
    x.fillText('오늘의 몸짓왕', tx, y + 48);
    x.font = `800 38px ${BODY}`;
    x.fillStyle = '#ffffff';
    const team = teams.find((t) => t.k === best.team);
    x.fillText(fitText(x, `${who ? who.nick : '방장 폰'}${team ? ` · ${team.name}` : ''}`, 520), tx, y + 94);
    x.font = `400 54px ${DISPLAY}`;
    x.fillStyle = C.red;
    x.textAlign = 'right';
    x.fillText(`한 차례 ${best.ok}개`, W - 116, y + bh / 2 + 20);
    x.textAlign = 'left';
    y += bh + 20;
  }
  // 맞힌 제시어
  const bottom = H - 150;
  if (okWords.length && bottom - y > 110) {
    x.font = `800 28px ${BODY}`;
    x.fillStyle = C.ink2;
    x.fillText(`맞힌 제시어 ${okWords.length}개`, 80, y + 34);
    y += 56;
    x.font = `800 28px ${BODY}`;
    const ch = 54;
    let cx = 80;
    let row = 0;
    const maxRows = Math.max(1, Math.floor((bottom - y + 10) / (ch + 10)));
    for (const w of okWords) {
      const tw = Math.min(x.measureText(w).width, W - 220) + 40;
      if (cx + tw > W - 80) {
        row += 1;
        cx = 80;
        if (row >= maxRows) break;
      }
      const cy = y + row * (ch + 10);
      roundRect(x, cx, cy, tw, ch, ch / 2);
      x.fillStyle = C.card;
      x.fill();
      x.lineWidth = 2;
      x.strokeStyle = C.line;
      x.stroke();
      x.fillStyle = C.ink;
      x.fillText(fitText(x, w, tw - 40), cx + 20, cy + 37);
      cx += tw + 10;
    }
  }
  drawFooter(x, '몸으로 말해요 · 놀다에서');
  return finishCanvas(c);
}
