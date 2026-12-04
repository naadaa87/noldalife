// G03 우리끼리 질문 한 줄 검사(서버와 폰 화면이 같이 쓴다). 문제가 있으면 안내 문구, 없으면 ''.
// 한 줄에 'A vs B' 또는 'A / B' 처럼 두 가지를 쓴다.
import { cleanText, isBad, looksPersonal } from '../lib/filter.js';

export const SIDE_MAX = 30;
const SEP = /\s*\bvs\b\.?\s*|\s*\/\s*/i;

// 'A vs B' → ['A', 'B']. 두 가지로 나뉘지 않으면 null
export function splitPair(raw) {
  const t = cleanText(raw, 200);
  if (!t) return null;
  const parts = t.split(SEP).map((x) => x.trim());
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  return parts;
}

export function checkPairLine(raw) {
  const t = cleanText(raw, 200);
  if (!t) return '';
  const p = splitPair(t);
  if (!p) return '‘라면 vs 떡볶이’처럼 vs나 /로 두 가지를 나눠 써 주세요.';
  if (p[0] === p[1]) return '두 가지를 서로 다르게 써 주세요.';
  if (p.some((x) => Array.from(x).length > SIDE_MAX)) return `한쪽에 ${SIDE_MAX}자까지 쓸 수 있어요.`;
  if (isBad(t)) return '쓸 수 없는 표현이 들어 있어요.';
  if (looksPersonal(t)) return '전화번호·이메일 같은 개인정보는 넣을 수 없어요.';
  return '';
}
