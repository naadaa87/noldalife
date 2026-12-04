// G06 그림 릴레이 — 문장 검사와 그림(획) 정리. 서버와 폰이 같이 쓴다.
import { cleanText, isBad, looksPersonal } from '../lib/filter.js';

export const RELAY_TEXT_MAX = 40;
// 그림은 0~1000 좌표의 획 목록: [{ c: 색 번호, w: 굵기 번호, p: [x0, y0, x1, y1, ...] }]
export const STROKE_MAX = 400;
export const POINT_MAX = 6000;
export const COLOR_N = 7; // 0~5 색 6개 + 6 지우개(흰색)
export const WIDTH_N = 3;

export function checkLine(raw) {
  const t = cleanText(raw, 200);
  if (!t) return '한 줄로 써 주세요.';
  if (Array.from(t).length > RELAY_TEXT_MAX) return `${RELAY_TEXT_MAX}자까지 쓸 수 있어요.`;
  if (isBad(t)) return '쓸 수 없는 표현이 들어 있어요.';
  if (looksPersonal(t)) return '전화번호 같은 개인정보는 쓸 수 없어요.';
  return '';
}

function clampInt(v, lo, hi) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return null;
  return Math.max(lo, Math.min(hi, n));
}

// 받은 그림을 안전한 모양으로 다시 만든다(숫자만, 범위 안, 개수 제한). 쓸 수 있는 획이 없으면 빈 배열
export function cleanStrokes(d) {
  if (!Array.isArray(d)) return [];
  const out = [];
  let pts = 0;
  for (const s of d.slice(0, STROKE_MAX)) {
    if (!s || !Array.isArray(s.p)) continue;
    const c = clampInt(s.c, 0, COLOR_N - 1) ?? 0;
    const w = clampInt(s.w, 0, WIDTH_N - 1) ?? 1;
    const p = [];
    for (let i = 0; i + 1 < s.p.length && pts + p.length / 2 < POINT_MAX; i += 2) {
      const x = clampInt(s.p[i], 0, 1000);
      const y = clampInt(s.p[i + 1], 0, 1000);
      if (x == null || y == null) continue;
      p.push(x, y);
    }
    if (!p.length) continue;
    pts += p.length / 2;
    out.push({ c, w, p });
    if (pts >= POINT_MAX) break;
  }
  return out;
}
