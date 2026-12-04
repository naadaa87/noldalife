// G04 주인공 퀴즈 규칙 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine.js';
import { QUIZ_BANK } from '../src/content/quiz-bank.js';
import { STAR_BANK, STAR_PACKS } from '../src/content/star-bank.js';
import { normalizeStarOpts, parseCustom, pickItems, STAR_TIME } from '../src/games/star.js';
import { checkStarLine, checkAnswerText, sameAnswer, fillName } from '../src/games/star-check.js';
import { validateStarSet, validateCustomQuiz } from '../src/db.js';
import { isBad, looksPersonal } from '../src/lib/filter.js';

function seeded(seed = 5) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function room(n = 4) {
  const clock = { t: 7_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '4444' });
  const names = ['민지', '준호', '서연', '도윤', '하린', '지우', '태오', '나래', '가온', '다솜', '라온', '마루'];
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(e.hello({ did: `star-dev-${i}-xxxx`, nick: names[i], av: i }).pid);
  const skip = () => {
    if (!e.s.deadline) return false;
    clock.t = e.s.deadline;
    return e.tick();
  };
  return { e, clock, ids, skip };
}

// 주인공이 모든 질문에 답한다: 객관식은 첫 보기, 주관식은 '떡볶이'
function answerAll(e, star, skipKs = []) {
  const g = e.s.game;
  g.items.forEach((it, k) => {
    if (skipKs.includes(k)) e.cmd(star, { t: 'sa', k, skip: true });
    else e.cmd(star, { t: 'sa', k, v: it.type === 'choice' ? 0 : '떡볶이' });
  });
}

test('질문 템플릿: 120개, 묶음마다 8개, 보기 4개, 금칙어 없음', () => {
  assert.equal(STAR_BANK.length, 120);
  assert.equal(new Set(STAR_BANK.map((x) => x.id)).size, 120);
  assert.equal(new Set(STAR_BANK.map((x) => x.text)).size, 120);
  for (const p of STAR_PACKS.filter((p) => p.id !== 'mix')) assert.equal(STAR_BANK.filter((x) => x.occ === p.id).length, 8, p.id);
  for (const x of STAR_BANK) {
    assert.ok(x.text.includes('{name}'), x.id);
    const all = [x.text, ...(x.o || []), ...(x.ex || [])].join(' ');
    assert.ok(!isBad(all) && !looksPersonal(all), x.id);
    if (x.type === 'choice') assert.equal(new Set(x.o).size, 4, x.id);
    else assert.ok(x.ex.length >= 2, x.id);
  }
  assert.ok(STAR_BANK.filter((x) => x.type === 'text').length >= 24);
});

test('우리끼리 질문 한 줄: 질문만 쓰면 주관식, / 로 보기를 쓰면 객관식', () => {
  assert.deepEqual(parseCustom('민지가 제일 좋아하는 색은? / 빨강 / 파랑 / 노랑\n민지의 첫인상은?\n짝 없는 보기 / 하나\n'), [
    { type: 'choice', text: '민지가 제일 좋아하는 색은?', o: ['빨강', '파랑', '노랑'] },
    { type: 'text', text: '민지의 첫인상은?' },
  ]);
  assert.match(checkStarLine('질문 / 하나'), /2~4개/);
  assert.match(checkStarLine('질문 / 같은 / 같은'), /같은 보기/);
  assert.match(checkStarLine('시발 질문'), /쓸 수 없는/);
  assert.equal(parseCustom(Array.from({ length: 8 }, (_, i) => `질문${i}`)).length, 5);
  assert.deepEqual(parseCustom([{ type: 'choice', text: '질문', o: ['가', '나'] }]), [{ type: 'choice', text: '질문', o: ['가', '나'] }]);
  const o = normalizeStarOpts({ pack: 'birthday', count: 8, star: 'p2', code: 'ab-12cd' });
  assert.deepEqual([o.pack, o.count, o.star, o.code], ['birthday', 8, 'p2', 'AB12CD']);
  assert.deepEqual([normalizeStarOpts({}).pack, normalizeStarOpts({ count: 7 }).count], ['mix', 10]);
  assert.equal(normalizeStarOpts({ count: 8, auto: true }).count, 10);
  assert.match(checkAnswerText(''), /써 주세요/);
  assert.match(checkAnswerText('가'.repeat(21)), /20자/);
  assert.ok(sameAnswer('떡 볶이!', '떡볶이'));
  assert.ok(!sameAnswer('', ''));
  assert.equal(fillName('{name}님이 좋아하는 것은?', '민지'), '민지님이 좋아하는 것은?');
});

test('질문 고르기: 주관식은 두 개까지, 첫 질문은 객관식, 묶음 질문은 40%', () => {
  const { e } = room(2);
  const ctx = e.ctx();
  for (let r = 0; r < 5; r++) {
    const items = pickItems(ctx, normalizeStarOpts({ pack: 'birthday', count: 10 }));
    assert.equal(items.length, 10);
    assert.equal(items[0].type, 'choice');
    assert.ok(items.filter((x) => x.type === 'text').length <= 2);
    assert.equal(items.filter((x) => x.id.startsWith('st-birthday')).length, 4);
    assert.equal(new Set(items.map((x) => x.id)).size, 10);
  }
  const five = pickItems(ctx, normalizeStarOpts({ count: 5 }));
  assert.equal(five.length, 5);
  assert.ok(five.filter((x) => x.type === 'text').length <= 1);
  assert.ok(five.every((x) => x.id.startsWith('st-ta') || x.id.startsWith('st-me') || x.id.startsWith('st-ha') || x.id.startsWith('st-fu') || x.id.startsWith('st-us')));
  const withCustom = pickItems(ctx, normalizeStarOpts({ count: 5, custom: '민지의 별명은?\n민지가 좋아하는 색 / 빨강 / 파랑' }));
  assert.equal(withCustom.length, 5);
  assert.equal(withCustom.filter((x) => x.custom).length, 2);
});

test('시작 조건: 주인공을 고르고, 맞힐 친구가 있어야 한다', () => {
  const { e, ids } = room(3);
  const [a, b] = ids;
  e.cmd(a, { t: 'start', game: 'star', opts: {} });
  assert.equal(e.s.phase, 'lobby');
  assert.ok(e.takeNotes().some((n) => /주인공을 골라/.test(n.msg)));
  e.leave(b);
  e.cmd(a, { t: 'start', game: 'star', opts: { star: b } });
  assert.equal(e.s.phase, 'lobby');
  const solo = room(1);
  solo.e.cmd(solo.ids[0], { t: 'start', game: 'star', opts: { star: solo.ids[0] } });
  assert.equal(solo.e.s.phase, 'lobby');
});

test('주인공이 먼저 몰래 답하고, 친구들이 맞히면 100점 · 주관식은 주인공이 판정하고 감동 50점', () => {
  const { e, ids, skip, clock } = room(4);
  const [host, star, f1, f2] = ids;
  e.cmd(host, { t: 'start', game: 'star', opts: { star, count: 5, custom: '민지가 좋아하는 색 / 빨강 / 파랑' } });
  const g = e.s.game;
  assert.equal(g.phase, 'prep');
  assert.deepEqual(g.players.sort(), [host, f1, f2].sort());
  assert.equal(e.s.deadline - clock.t, Math.max(STAR_TIME.prepMin, STAR_TIME.prepPer * 5));
  // 질문은 주인공 폰에만
  const sp = e.privateState(star).game;
  assert.equal(sp.isStar, true);
  assert.equal(sp.items.length, 5);
  assert.ok(sp.items.every((it) => !it.text.includes('{name}')));
  assert.equal(e.privateState(f1).game.items, undefined);
  assert.ok(!JSON.stringify(e.publicState()).includes(g.items[1].text.slice(0, 6)));
  // 친구는 주인공 대신 답할 수 없다
  e.cmd(f1, { t: 'sa', k: 0, v: 1 });
  assert.equal(Object.keys(g.sa).length, 0);
  // 마지막 질문은 건너뛰고 끝내기
  answerAll(e, star, [4]);
  assert.equal(e.publicState().game.prep.done, 5);
  e.cmd(star, { t: 'sdone' });
  assert.equal(g.phase, 'intro');
  assert.deepEqual(g.order, [0, 1, 2, 3]);
  skip();
  assert.equal(g.phase, 'q');
  // 문제 중에는 주인공 답이 공개 상태에 없다
  assert.equal(e.publicState().game.result, null);
  assert.ok(!JSON.stringify(e.publicState().game).includes('"sa"'));

  // 객관식: f1 맞힘(0), f2 틀림, host 안 냄
  let item = g.items[g.order[0]];
  assert.equal(item.type, 'choice');
  e.cmd(f1, { t: 'guess', v: 0 });
  e.cmd(f1, { t: 'guess', v: 1 }); // 한 번 낸 답은 못 바꾼다
  e.cmd(f2, { t: 'guess', v: 1 });
  assert.equal(g.phase, 'q');
  e.cmd(host, { t: 'guess', v: 0 });
  assert.equal(g.phase, 'reveal');
  assert.deepEqual(g.result.right.sort(), [host, f1].sort());
  assert.equal(g.scores[f1], 100);
  assert.equal(g.scores[f2], 0);
  assert.deepEqual(e.privateState(f1).game.res, { right: true, heart: false, gain: 100 });
  assert.equal(e.privateState(star).game.mine, item.o[0]);
  assert.ok(e.publicState().game.top.length === 3);

  // 주관식이 나올 때까지 진행(객관식은 모두 맞힌다)
  for (;;) {
    skip();
    if (g.phase !== 'q') break;
    item = g.items[g.order[g.qi]];
    if (item.type === 'text') break;
    for (const p of [host, f1, f2]) e.cmd(p, { t: 'guess', v: 0 });
  }
  if (g.phase === 'q') {
    // 주관식: 같은 답(띄어쓰기 차이)은 미리 인정, 주인공이 고친다
    e.cmd(f1, { t: 'guess', v: '떡 볶이' });
    e.cmd(f2, { t: 'guess', v: '시발' });
    assert.ok(e.takeNotes().some((n) => n.pid === f2));
    e.cmd(f2, { t: 'guess', v: '라면' });
    e.cmd(host, { t: 'guess', v: '김밥' });
    assert.equal(g.phase, 'reveal');
    assert.equal(g.judging, true);
    assert.equal(e.s.deadline - clock.t, STAR_TIME.judge);
    const pr = e.publicState().game.result;
    assert.equal(pr.judging, true);
    assert.equal(pr.guesses.find((x) => x.pid === f1).ok, true);
    const before = { ...g.scores };
    e.cmd(f1, { t: 'mark', pid: f2 }); // 친구는 판정 못 함
    e.cmd(star, { t: 'mark', pid: f2 }); // 라면도 정답 인정
    e.cmd(star, { t: 'heart', pid: host }); // 김밥에 감동
    e.cmd(star, { t: 'heart', pid: f1 }); // 감동은 질문마다 한 명 — f1로 옮긴다
    e.cmd(star, { t: 'judged' });
    assert.equal(g.judging, false);
    assert.equal(g.scores[f1] - before[f1], 150);
    assert.equal(g.scores[f2] - before[f2], 100);
    assert.equal(g.scores[host] - before[host], 0);
    assert.deepEqual(e.privateState(f1).game.res, { right: true, heart: true, gain: 150 });
    const last = g.recap[g.recap.length - 1];
    assert.equal(last.answer, '떡볶이');
    assert.equal(last.heart.nick, '서연');
  }
  // 끝까지 진행
  for (let guard = 0; guard < 20 && e.s.phase === 'game'; guard++) {
    if (g.phase === 'q') for (const p of [host, f1, f2]) e.cmd(p, { t: 'guess', v: g.items[g.order[g.qi]].type === 'choice' ? 0 : '떡볶이' });
    else skip();
  }
  assert.equal(e.s.phase, 'result');
  const L = e.s.last;
  assert.equal(L.game, 'star');
  assert.ok(!L.ranking.some((r) => r.pid === star));
  assert.equal(L.gain[star], 3); // 주인공은 참여 포인트
  assert.equal(L.summary.star.nick, '준호');
  assert.equal(L.summary.recap.length, 4);
  assert.ok(L.summary.recap.every((r) => r.answer && !r.text.includes('{name}')));
  assert.equal(L.ranking[0].rank, 1);
  assert.equal(L.gain[L.ranking[0].pid], 10);
});

test('주인공이 아무것도 답하지 않으면 접고, 방장이 넘기면 안 고른 질문은 건너뛴다', () => {
  const { e, ids, skip } = room(3);
  const [host, star] = ids;
  e.cmd(host, { t: 'start', game: 'star', opts: { star, count: 5 } });
  e.cmd(star, { t: 'sdone' });
  assert.ok(e.takeNotes().some((n) => n.pid === star));
  assert.equal(e.s.game.phase, 'prep');
  skip();
  assert.equal(e.s.phase, 'lobby');
  assert.equal(e.s.game, null);
  assert.ok(e.takeNotes().some((n) => /답한 질문이 없어서/.test(n.msg)));
  e.cmd(host, { t: 'start', game: 'star', opts: { star, count: 5 } });
  e.cmd(star, { t: 'sa', k: 2, v: 1 });
  e.cmd(star, { t: 'sa', k: 3, v: e.s.game.items[3].type === 'choice' ? 0 : '바다' });
  e.cmd(host, { t: 'next' });
  assert.equal(e.s.game.phase, 'intro');
  assert.deepEqual(e.s.game.order, [2, 3]);
});

test('10명 이상이면 질문을 8개로 줄이고, 늦게 온 친구는 다음 질문부터', () => {
  const { e, ids, skip } = room(10);
  const [host, star] = ids;
  e.cmd(host, { t: 'start', game: 'star', opts: { star, count: 10 } });
  const g = e.s.game;
  assert.equal(g.items.length, 8);
  assert.ok(e.takeNotes().some((n) => /8개/.test(n.msg)));
  answerAll(e, star);
  e.cmd(star, { t: 'sdone' });
  skip();
  const late = e.hello({ did: 'star-late-xxxx', nick: '늦둥이', av: 3 }).pid;
  assert.ok(g.pending.includes(late));
  for (const p of g.players) e.cmd(p, { t: 'guess', v: g.items[g.order[0]].type === 'choice' ? 0 : '떡볶이' });
  if (g.judging) e.cmd(star, { t: 'judged' });
  skip();
  assert.ok(g.players.includes(late));
});

test('주인공을 내보내면: 답하는 중이면 접고, 판정 중이면 그대로 마감', () => {
  const a = room(3);
  a.e.cmd(a.ids[0], { t: 'start', game: 'star', opts: { star: a.ids[1], count: 5 } });
  a.e.cmd(a.ids[0], { t: 'kick', pid: a.ids[1] });
  assert.equal(a.e.s.phase, 'lobby');

  const b = room(3);
  const [host, star, f1] = b.ids;
  b.e.cmd(host, { t: 'start', game: 'star', opts: { star, count: 5, custom: '준호의 별명은?\n준호의 버릇은?' } });
  const g = b.e.s.game;
  answerAll(b.e, star);
  b.e.cmd(star, { t: 'sdone' });
  b.skip();
  // 주관식이 나올 때까지
  for (let guard = 0; guard < 10 && g.items[g.order[g.qi]].type !== 'text'; guard++) {
    for (const p of [host, f1]) b.e.cmd(p, { t: 'guess', v: 0 });
    b.skip();
  }
  assert.equal(g.phase, 'q');
  b.e.cmd(host, { t: 'guess', v: '떡볶이' });
  b.e.cmd(f1, { t: 'guess', v: '모름' });
  assert.equal(g.judging, true);
  b.e.cmd(host, { t: 'kick', pid: star });
  assert.equal(g.judging, false);
  assert.ok(g.result.right.includes(host));
});

test('미리 준비한 질문 묶음으로 시작하면 주인공 이름이 들어간다', () => {
  const { e, ids } = room(3);
  const [host, star] = ids;
  const set = { title: '준호 생일 퀴즈', items: [{ type: 'choice', text: '{name}님이 좋아하는 색은?', o: ['빨강', '파랑'] }, { type: 'text', text: '{name}님의 별명은?' }, { type: 'choice', text: '아무 질문', o: ['가', '나', '다'] }] };
  e.cmd(host, { t: 'start', game: 'star', opts: { star, code: 'ABC123', count: 5 }, extra: { set } });
  const g = e.s.game;
  assert.equal(g.items.length, 3);
  assert.equal(e.publicState().game.packLabel, '준호 생일 퀴즈');
  assert.equal(e.privateState(star).game.items[0].text, '준호님이 좋아하는 색은?');
  // 한 판 더도 같은 묶음
  e.s.lastStart && assert.equal(e.s.lastStart.extra.set.title, '준호 생일 퀴즈');
});

test('사전 준비 검사: 3~15개, 보기 2~4개, 개인정보·금칙어 차단, 퀴즈 코드와 섞이지 않음', () => {
  const ok = validateStarSet({ title: '민지 생일', items: [{ type: 'choice', text: '{name}님이 좋아하는 색은?', o: ['빨강', '파랑'] }, { type: 'text', text: '{name}님의 별명은?' }, { type: 'text', text: '{name}님의 버릇은?' }] });
  assert.equal(ok.set.items.length, 3);
  assert.match(validateStarSet({ items: [{ type: 'text', text: 'a' }] }).err, /3개 이상/);
  assert.match(validateStarSet({ items: Array.from({ length: 16 }, (_, i) => ({ type: 'text', text: `질문${i}` })) }).err, /15개/);
  assert.match(validateStarSet({ items: [{ type: 'choice', text: '질문', o: ['하나'] }, { type: 'text', text: 'b' }, { type: 'text', text: 'c' }] }).err, /1번 질문.*2~4개/);
  assert.match(validateStarSet({ items: [{ type: 'text', text: '010-1234-5678' }, { type: 'text', text: 'b' }, { type: 'text', text: 'c' }] }).err, /개인정보/);
  assert.match(validateStarSet({ items: [{ type: 'text', text: '같은 질문' }, { type: 'text', text: '같은 질문' }, { type: 'text', text: 'c' }] }).err, /같아요/);
  assert.equal(validateStarSet({ items: ok.set.items }).set.title, '주인공 퀴즈');
  assert.ok(validateCustomQuiz({ items: [] }).err);
});
