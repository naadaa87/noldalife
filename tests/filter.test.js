// 입력 검사 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanText, checkNick, isBad, looksPersonal } from '../src/lib/filter.js';
import { validateCustomQuiz, tagFor } from '../src/db.js';

test('닉네임 검사', () => {
  assert.equal(checkNick('판깔이'), '');
  assert.equal(checkNick('Party 7'), '');
  assert.match(checkNick('가'), /2자/);
  assert.match(checkNick('123456789'), /8자/);
  assert.match(checkNick('하하<b>'), /한글/);
  assert.match(checkNick('시발점'), /쓸 수 없는/);
  assert.match(checkNick('0101234567'), /개인정보|8자/);
});

test('정리: 제어문자·보이지 않는 문자 제거, 공백 정리, 길이 자르기', () => {
  assert.equal(cleanText('  안​녕\n하세요  '), '안녕 하세요');
  assert.equal(cleanText('가나다라마바사', 3), '가나다');
  assert.equal(cleanText(null), '');
});

test('금칙어·개인정보', () => {
  assert.equal(isBad('즐거운 파티'), false);
  assert.equal(isBad('ㅅ.ㅂ'), true);
  assert.equal(looksPersonal('010-1234-5678'), true);
  assert.equal(looksPersonal('a@b.co'), true);
  assert.equal(looksPersonal('1544'), false);
});

const good = {
  title: '민지 생일',
  items: [
    { q: '민지가 좋아하는 음식은?', o: ['떡볶이', '초밥', '피자', '치킨'], a: 0 },
    { q: '민지의 고향은?', o: ['서울', '부산', '대구', '광주'], a: 1 },
    { q: '민지가 키우는 동물은?', o: ['고양이', '강아지', '햄스터', '거북이'], a: 2 },
  ],
};

test('우리끼리 퀴즈 검사', () => {
  assert.ok(validateCustomQuiz(good).quiz);
  assert.match(validateCustomQuiz({ ...good, items: good.items.slice(0, 2) }).err, /3개 이상/);
  const dupe = structuredClone(good);
  dupe.items[1].o[3] = '서울';
  assert.match(validateCustomQuiz(dupe).err, /같은 보기/);
  const noAns = structuredClone(good);
  noAns.items[2].a = -1;
  assert.match(validateCustomQuiz(noAns).err, /정답/);
  const empty = structuredClone(good);
  empty.items[0].o[2] = ' ';
  assert.match(validateCustomQuiz(empty).err, /보기 4개/);
  const bad = structuredClone(good);
  bad.items[0].q = '존나 어려운 문제';
  assert.match(validateCustomQuiz(bad).err, /쓸 수 없는/);
  const phone = structuredClone(good);
  phone.items[0].q = '민지 번호는 010-2222-3333?';
  assert.match(validateCustomQuiz(phone).err, /개인정보/);
  const many = { title: 'x', items: Array.from({ length: 21 }, () => good.items[0]) };
  assert.match(validateCustomQuiz(many).err, /20개/);
});

test('기기 태그는 4자리 숫자로 늘 같다', () => {
  const t = tagFor('device-abc');
  assert.match(t, /^\d{4}$/);
  assert.equal(t, tagFor('device-abc'));
});
