// G04 주인공 퀴즈 — 질문 한 줄·주관식 답 검사(서버, 폰, 사전 준비 페이지가 같이 쓴다)
import { cleanText, isBad, looksPersonal, normalize } from '../lib/filter.js';

export const STAR_Q_MAX = 60;
export const STAR_OPT_MAX = 20;
export const STAR_ANS_MAX = 20;

// '질문' → 주관식, '질문 / 보기1 / 보기2 (/ 보기3 / 보기4)' → 객관식
export function parseStarLine(raw) {
  const t = cleanText(raw, 300);
  if (!t) return null;
  const parts = t.split(/\s*\/\s*/).map((x) => x.trim());
  if (parts.length === 1) return { type: 'text', text: parts[0] };
  return { type: 'choice', text: parts[0], o: parts.slice(1) };
}

// 질문 하나 검사. 문제가 있으면 안내 문구, 없으면 ''
export function checkStarItem(it) {
  if (!it || !it.text) return '질문을 써 주세요.';
  if (Array.from(it.text).length > STAR_Q_MAX) return `질문은 ${STAR_Q_MAX}자까지 쓸 수 있어요.`;
  const words = [it.text];
  if (it.type === 'choice') {
    const o = Array.isArray(it.o) ? it.o : [];
    if (o.length < 2 || o.length > 4) return '보기는 2~4개로 써 주세요.';
    if (o.some((x) => !x)) return '빈 보기가 있어요.';
    if (o.some((x) => Array.from(x).length > STAR_OPT_MAX)) return `보기는 ${STAR_OPT_MAX}자까지 쓸 수 있어요.`;
    if (new Set(o).size !== o.length) return '같은 보기가 있어요.';
    words.push(...o);
  }
  const all = words.join(' ');
  if (isBad(all)) return '쓸 수 없는 표현이 들어 있어요.';
  if (looksPersonal(all)) return '전화번호·이메일 같은 개인정보는 넣을 수 없어요.';
  return '';
}

export function checkStarLine(raw) {
  const it = parseStarLine(raw);
  return it ? checkStarItem(it) : '';
}

// 주관식 답 검사(주인공 답, 친구 예측 모두)
export function checkAnswerText(raw) {
  const t = cleanText(raw, 100);
  if (!t) return '답을 써 주세요.';
  if (Array.from(t).length > STAR_ANS_MAX) return `답은 ${STAR_ANS_MAX}자까지 쓸 수 있어요.`;
  if (isBad(t)) return '쓸 수 없는 표현이 들어 있어요.';
  if (looksPersonal(t)) return '전화번호 같은 개인정보는 쓸 수 없어요.';
  return '';
}

// 띄어쓰기·문장부호·대소문자를 빼고 같으면 같은 답
export function sameAnswer(a, b) {
  const x = normalize(a);
  return !!x && x === normalize(b);
}

// 질문 속 {name} 자리에 주인공 닉네임을 넣는다
export function fillName(text, nick) {
  return String(text || '').replace(/\{name\}/g, nick || '주인공');
}
