// G02 우리끼리 질문·부문 한 줄 검사(서버와 폰 화면이 같이 쓴다). 문제가 있으면 안내 문구, 없으면 ''.
import { cleanText, isBad, looksPersonal } from '../lib/filter.js';

export function checkCustomLine(raw, mode) {
  const t = cleanText(raw, 200);
  if (!t) return '';
  const max = mode === 'awards' ? 20 : 60;
  if (Array.from(t).length > max) return `${max}자까지 쓸 수 있어요.`;
  if (isBad(t)) return '쓸 수 없는 표현이 들어 있어요.';
  if (looksPersonal(t)) return '전화번호·이메일 같은 개인정보는 넣을 수 없어요.';
  return '';
}
