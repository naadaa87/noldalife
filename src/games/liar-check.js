// G05 라이어 게임 — ‘글로 설명’ 한 줄 검사(서버와 폰이 같이 쓴다)
import { cleanText, isBad, looksPersonal, normalize } from '../lib/filter.js';

export const LIAR_HINT_MAX = 30;

// 설명 한 줄 검사. 문제가 있으면 안내 문구, 없으면 ''
export function checkHint(raw) {
  const t = cleanText(raw, 200);
  if (!t) return '설명을 한 줄 써 주세요.';
  if (Array.from(t).length > LIAR_HINT_MAX) return `설명은 ${LIAR_HINT_MAX}자까지 쓸 수 있어요.`;
  if (isBad(t)) return '쓸 수 없는 표현이 들어 있어요.';
  if (looksPersonal(t)) return '전화번호 같은 개인정보는 쓸 수 없어요.';
  return '';
}

// 설명에 제시어가 그대로 들어 있는지(띄어쓰기·문장부호는 무시)
export function hasWord(text, word) {
  const w = normalize(word);
  return !!w && normalize(text).includes(w);
}
