// G07 초성 퀴즈 — 초성 뽑기, 답 맞추기, 힌트 칸. 서버와 화면이 같이 쓴다.
import { cleanText } from '../lib/filter.js';

export const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const ANSWER_MAX = 30;
// 글자가 이만큼보다 많은 여러 낱말 답(속담 등)은 힌트를 낱말 단위로 연다
export const WORD_HINT_FROM = 9;

export function choOf(ch) {
  const c = ch.charCodeAt(0);
  if (c >= 0xac00 && c <= 0xd7a3) return CHO[Math.floor((c - 0xac00) / 588)];
  return ch;
}

// '떡볶이' → 'ㄸㅂㅇ', '산 넘어 산' → 'ㅅ ㄴㅇ ㅅ'
export function chosung(text) {
  return Array.from(String(text || ''))
    .map((ch) => (ch === ' ' ? ' ' : choOf(ch)))
    .join('');
}

// 띄어쓰기·문장부호·대소문자는 보지 않는다
export function normAnswer(raw) {
  return String(raw || '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\s.,!?~·・'"`’‘“”\-_()[\]{}:;…]+/g, '');
}

// 띄어쓰기를 뺀 초성(같은 초성인지 볼 때)
export function choKey(text) {
  return chosung(normAnswer(text));
}

export function checkAnswer(raw) {
  const t = cleanText(raw, 80);
  if (!t) return '정답을 입력해 주세요.';
  if (Array.from(t).length > ANSWER_MAX) return `${ANSWER_MAX}자까지 쓸 수 있어요.`;
  return '';
}

// 힌트 단위: 긴 여러 낱말 답은 낱말씩, 나머지는 한 글자씩. 각 단위는 글자 번호(띄어쓰기 뺀) 목록
export function hintUnits(answer) {
  const words = String(answer).split(' ').filter(Boolean);
  const total = words.join('').length;
  const units = [];
  let k = 0;
  if (total >= WORD_HINT_FROM && words.length > 1) {
    for (const w of words) {
      const u = [];
      for (let j = 0; j < Array.from(w).length; j++) u.push(k++);
      units.push(u);
    }
  } else {
    for (let j = 0; j < total; j++) units.push([j]);
  }
  return units;
}

// 화면에 그릴 칸: 낱말마다 [{ c: 초성, s: 열린 글자 또는 '' }]
export function tilesOf(answer, open) {
  const set = open instanceof Set ? open : new Set(open || []);
  const out = [];
  let k = 0;
  for (const w of String(answer).split(' ').filter(Boolean)) {
    out.push(
      Array.from(w).map((ch) => {
        const tile = { c: choOf(ch), s: set.has(k) ? ch : '' };
        k += 1;
        return tile;
      }),
    );
  }
  return out;
}
