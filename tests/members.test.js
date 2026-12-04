// 회원 제도와 2부 콘텐츠의 기본 규칙 점검
import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, levelOf, RULES, MISSIONS, missionsOf, BADGES, BOARDS, SOLO, fmtScore } from '../content/levels.mjs';
import { GAMES, AUD, CATS, bySlug } from '../content/catalog.mjs';
import { DECKS } from '../content/decks.mjs';
import { OX_BANK, RIDDLES, FOUR_WORDS, DUO_SYNC, KING_ORDERS, BINGO_PROMPTS } from '../content/more-data.mjs';
import { checkEmail, checkPassword, checkMemberNick, hashPassword, verifyPassword, nickKey } from '../src/members/auth.js';
import { kstDay, weekStart } from '../src/members/db.js';
import { dailyQuestion } from '../src/members/points.js';

test('등급: 경계값과 다음 등급', () => {
  assert.equal(levelOf(0).lv, 1);
  assert.equal(levelOf(99).lv, 1);
  assert.equal(levelOf(100).lv, 2);
  assert.equal(levelOf(11999).lv, 7);
  assert.equal(levelOf(12000).lv, 8);
  assert.equal(levelOf(12000).next, null);
  assert.equal(levelOf(100).next.min, 300);
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].min > LEVELS[i - 1].min);
});

test('오늘의 미션: 세 개, 첫 칸은 출석, 종류가 겹치지 않음', () => {
  for (let d = 0; d < 400; d++) {
    const day = new Date(Date.UTC(2026, 0, 1) + d * 86400000).toISOString().slice(0, 10);
    const ids = missionsOf(day);
    assert.equal(ids.length, 3);
    assert.equal(ids[0], 'attend');
    ids.forEach((id) => assert.ok(MISSIONS[id], id));
    assert.equal(new Set(ids.map((id) => MISSIONS[id].kind)).size, 3, day);
  }
});

test('포인트 규칙·뱃지·게시판 정의', () => {
  Object.values(RULES).forEach((r) => assert.ok(r.pts > 0 && r.cap >= 0 && r.label && r.how));
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  BADGES.forEach((b) => assert.ok([1, 2, 3].includes(b.tier) && b.pts >= 0 && b.icon && b.group));
  assert.ok(BOARDS.find((b) => b.id === 'notice').admin);
});

test('게임 카탈로그: 대상·분류·바로가기', () => {
  const auds = new Set(AUD.map((a) => a.id));
  const cats = new Set(CATS.map((c) => c.id));
  assert.equal(new Set(GAMES.map((g) => g.slug)).size, GAMES.length);
  assert.equal(new Set(GAMES.map((g) => g.code)).size, GAMES.length);
  for (const g of GAMES) {
    assert.ok(g.aud.length && g.aud.every((a) => auds.has(a)), g.slug);
    assert.ok(cats.has(g.cat), g.slug);
    assert.ok(g.summary.length === 3 && g.steps.length >= 2 && Array.isArray(g.faq), g.slug);
    if (g.play.kind === 'cards') assert.ok(DECKS[g.slug] || ['balance', 'image'].includes(g.slug), `덱 없음: ${g.slug}`);
    if (g.play.kind === 'solo') assert.equal(g.play.href, `/solo/${g.slug}`);
  }
  AUD.forEach((a) => assert.ok(GAMES.filter((g) => g.aud.includes(a.id)).length >= 10, a.id));
  SOLO.forEach((s) => assert.ok(bySlug[s.id] && bySlug[s.id].aud.includes('solo'), s.id));
});

test('문제·카드 묶음 모양', () => {
  OX_BANK.forEach((q) => assert.ok(typeof q[0] === 'string' && typeof q[1] === 'boolean' && q[2].length > 5));
  assert.ok(OX_BANK.filter((q) => q[3]).length >= 15);
  const oRatio = OX_BANK.filter((q) => q[1]).length / OX_BANK.length;
  assert.ok(oRatio > 0.35 && oRatio < 0.65, `O 비율 ${oRatio}`);
  RIDDLES.forEach((r) => assert.ok(r[0] && r[1] && ['pun', 'old'].includes(r[2])));
  FOUR_WORDS.forEach((w) => assert.equal(Array.from(w).length, 4, w));
  DUO_SYNC.forEach((d) => assert.equal(d.split('|').length, 3, d));
  KING_ORDERS.forEach((o) => assert.ok(o.includes('{a}'), o));
  assert.ok(BINGO_PROMPTS.length >= 32);
  assert.equal(new Set(BINGO_PROMPTS).size, BINGO_PROMPTS.length);
});

test('기록 표시', () => {
  assert.equal(fmtScore('reaction', 215), '215ms');
  assert.equal(fmtScore('order25', 23456), '23.46초');
  assert.equal(fmtScore('baseball', 5), '5번 만에');
});

test('가입 입력 검사', () => {
  assert.equal(checkEmail(' Tester@Example.com '), 'tester@example.com');
  assert.equal(checkEmail('no-at-sign'), null);
  assert.equal(checkEmail('a@b'), null);
  assert.equal(checkPassword('abc12345'), '');
  assert.ok(checkPassword('short1'));
  assert.ok(checkPassword('aaaaaaaa'));
  assert.ok(checkPassword('onlyletters'));
  assert.equal(checkMemberNick('놀이꾼123'), '');
  assert.ok(checkMemberNick('a'));
  assert.ok(checkMemberNick('띄어 쓰기'));
  assert.ok(checkMemberNick('운영자'));
  assert.ok(checkMemberNick('<b>x</b>'));
  assert.equal(nickKey('PanKkun'), 'pankkun');
});

test('비밀번호 암호화: 같은 비밀번호만 통과', async () => {
  const env = { PW_ITERATIONS: '20000' };
  const h = await hashPassword(env, 'panTest1234');
  assert.match(h, /^pbkdf2\$20000\$/);
  assert.notEqual(h, await hashPassword(env, 'panTest1234'));
  assert.equal(await verifyPassword('panTest1234', h), true);
  assert.equal(await verifyPassword('panTest1235', h), false);
  assert.equal(await verifyPassword('x', 'garbage'), false);
});

test('한국 날짜와 주 시작', () => {
  assert.equal(kstDay(Date.UTC(2026, 11, 3, 15, 0)), '2026-12-04'); // UTC 15시 = 한국 자정
  const mon = weekStart(Date.UTC(2026, 11, 3, 3, 0)); // 2026-12-03(목) 한국 낮
  assert.equal(new Date(mon + 9 * 3600000).toISOString().slice(0, 16), '2026-11-30T00:00');
  const q = dailyQuestion('2026-12-03');
  assert.ok(q.a && q.b);
  assert.deepEqual(dailyQuestion('2026-12-03'), q);
});
