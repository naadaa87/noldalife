// G03 밸런스 게임 규칙 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine.js';
import { QUIZ_BANK } from '../src/content/quiz-bank.js';
import { BALANCE_BANK, BALANCE_PACKS, BALANCE_MIX } from '../src/content/balance-bank.js';
import { normalizeBalanceOpts, parseCustom, checkPairLine, splitPair, BAL_TIME, SIDE_MAX } from '../src/games/balance.js';
import { isBad, looksPersonal } from '../src/lib/filter.js';

function seeded(seed = 7) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function room(n = 4) {
  const clock = { t: 9_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '5555' });
  const names = ['하나', '두리', '세찌', '네찌', '다섯', '여섯', '일곱', '여덟'];
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(e.hello({ did: `bal-dev-${i}-xxxx`, nick: names[i], av: i }).pid);
  const skip = () => {
    if (!e.s.deadline) return false;
    clock.t = e.s.deadline;
    return e.tick();
  };
  // 질문 하나를 진행: plan = { pid: 'a' | 'b' }
  const play = (plan) => {
    for (const [pid, v] of Object.entries(plan)) e.cmd(pid, { t: 'pick', v });
    if (e.s.game && e.s.game.phase === 'choose') skip();
  };
  return { e, clock, ids, skip, play };
}

test('질문 은행: 300개, 묶음마다 50개, 한쪽 30자 이하, 금칙어·중복 없음', () => {
  assert.equal(BALANCE_BANK.length, 300);
  const ids = new Set(BALANCE_BANK.map((x) => x.id));
  assert.equal(ids.size, BALANCE_BANK.length);
  const pairs = new Set();
  for (const x of BALANCE_BANK) {
    assert.ok(x.a && x.b && x.a !== x.b, x.id);
    assert.ok(Array.from(x.a).length <= SIDE_MAX && Array.from(x.b).length <= SIDE_MAX, x.id);
    assert.ok(!isBad(`${x.a} ${x.b}`) && !looksPersonal(`${x.a} ${x.b}`), x.id);
    const key = [x.a, x.b].sort().join('|');
    assert.ok(!pairs.has(key), `중복 질문 ${x.id}`);
    pairs.add(key);
  }
  for (const p of BALANCE_PACKS.filter((p) => p.id !== 'mix')) {
    assert.equal(BALANCE_BANK.filter((x) => x.t === p.id).length, 50, p.id);
  }
  assert.ok(BALANCE_MIX.every((t) => BALANCE_PACKS.some((p) => p.id === t)));
});

test('설정 정리와 우리끼리 질문 나누기', () => {
  assert.deepEqual(splitPair('라면 vs 떡볶이'), ['라면', '떡볶이']);
  assert.deepEqual(splitPair('라면VS떡볶이'), ['라면', '떡볶이']);
  assert.deepEqual(splitPair('여름 바다 / 겨울 산'), ['여름 바다', '겨울 산']);
  assert.equal(splitPair('canvas 가방'), null);
  assert.match(checkPairLine('짜장면 짬뽕'), /vs/);
  assert.match(checkPairLine('짜장 / 짬뽕 / 볶음밥'), /vs/);
  assert.match(checkPairLine('같은 말 vs 같은 말'), /다르게/);
  assert.match(checkPairLine(`${'가'.repeat(31)} vs 나`), /30자/);
  assert.match(checkPairLine('시발 vs 짬뽕'), /쓸 수 없는/);
  assert.match(checkPairLine('010-1234-5678 vs 문자'), /개인정보/);
  assert.equal(checkPairLine('   '), '');

  const o = normalizeBalanceOpts({ mode: 'nunchi', pack: 'food', count: 5, custom: '라면 vs 떡볶이\n\n잘못된 줄\n라면 vs 떡볶이\n산 / 바다' });
  assert.equal(o.mode, 'nunchi');
  assert.equal(o.pack, 'food');
  assert.equal(o.count, 5);
  assert.deepEqual(o.custom, [
    { a: '라면', b: '떡볶이' },
    { a: '산', b: '바다' },
  ]);
  const d = normalizeBalanceOpts({ mode: 'x', pack: 'nope', count: 7 });
  assert.deepEqual([d.mode, d.pack, d.count], ['basic', 'mix', 10]);
  // ‘한 판 더’로 다시 들어오는 정리된 질문도 그대로 받는다
  assert.deepEqual(parseCustom([{ a: '산', b: '바다' }, { a: 1, b: 2 }]), [{ a: '산', b: '바다' }]);
  assert.equal(parseCustom(Array.from({ length: 14 }, (_, i) => `가${i} vs 나${i}`)).length, 10);
  // 두 명이라 자동으로 바꿨던 판은 원래 방식으로 되돌려 다시 판단
  assert.equal(normalizeBalanceOpts({ mode: 'match', auto: true }).mode, 'basic');
});

test('기본: 고르는 동안엔 누가 골랐는지만, 공개되면 비율과 고른 사람, 소수파가 청개구리', () => {
  const { e, ids, skip, clock } = room(4);
  const [a, b, c, d] = ids;
  e.cmd(a, { t: 'start', game: 'balance', opts: { pack: 'food', count: 5 } });
  const g = e.s.game;
  assert.equal(g.phase, 'intro');
  assert.equal(g.items.length, 5);
  assert.ok(g.items.every((x) => x.id.startsWith('food-')));
  skip();
  assert.equal(g.phase, 'choose');
  assert.equal(e.s.deadline - clock.t, BAL_TIME.choose);
  e.cmd(a, { t: 'pick', v: 'a' });
  e.cmd(b, { t: 'pick', v: 'b' });
  e.cmd(b, { t: 'pick', v: 'a' }); // 공개 전에는 바꿀 수 있다
  e.cmd(c, { t: 'pick', v: 'x' }); // 잘못된 값은 무시
  e.cmd(c, { t: 'pick', v: 'a' });
  const mid = e.publicState().game;
  assert.deepEqual(mid.done.sort(), [a, b, c].sort());
  assert.equal(mid.result, null);
  assert.ok(!JSON.stringify(mid).includes('"picks"'));
  assert.equal(e.privateState(b).game.pick, 'a');
  e.cmd(d, { t: 'pick', v: 'b' });
  // 다 고르면 바로 공개
  assert.equal(g.phase, 'reveal');
  const r = e.publicState().game.result;
  assert.equal(r.kind, 'split');
  assert.equal(r.minority, 'b');
  assert.deepEqual(r.a.sort(), [a, b, c].sort());
  assert.deepEqual(r.b, [d]);
  assert.deepEqual(r.talk, [d]);
  assert.equal(r.mc, 'lone');
  assert.equal(g.frogs[d], 1);
  assert.equal(e.s.deadline - clock.t, BAL_TIME.talk);
  assert.equal(e.privateState(d).game.side, 'minor');
  assert.equal(e.privateState(d).game.talk, true);
  assert.equal(e.privateState(a).game.side, 'major');

  // 방장만 타이머를 멈출 수 있다
  e.cmd(b, { t: 'hold' });
  assert.ok(e.s.deadline);
  e.cmd(a, { t: 'hold' });
  assert.equal(e.s.deadline, null);
  assert.equal(e.publicState().game.hold, true);
  assert.equal(skip(), false);
  e.cmd(a, { t: 'next' });
  assert.equal(g.phase, 'choose');
  assert.equal(g.i, 1);

  // 정확히 반반이면 무사통과
  e.cmd(a, { t: 'pick', v: 'a' });
  e.cmd(b, { t: 'pick', v: 'a' });
  e.cmd(c, { t: 'pick', v: 'b' });
  e.cmd(d, { t: 'pick', v: 'b' });
  assert.equal(g.result.kind, 'half');
  assert.equal(g.result.talk.length, 0);
  assert.equal(e.s.deadline - clock.t, BAL_TIME.reveal);
  assert.equal(e.privateState(c).game.side, 'half');
  skip();

  // 만장일치(한 명은 안 고름)
  e.cmd(a, { t: 'pick', v: 'b' });
  e.cmd(b, { t: 'pick', v: 'b' });
  e.cmd(c, { t: 'pick', v: 'b' });
  skip();
  assert.equal(g.result.kind, 'all');
  assert.equal(g.result.major, 'b');
  assert.equal(e.privateState(d).game.side, null);
  skip();

  // 끝내기: 공개한 질문까지로 마감, 고르던 질문은 버린다
  e.cmd(c, { t: 'pick', v: 'a' });
  e.cmd(a, { t: 'end' });
  assert.equal(e.s.phase, 'result');
  const L = e.s.last;
  assert.equal(L.unit, '번');
  assert.equal(L.pp, 'participation');
  assert.equal(L.summary.played, 3);
  assert.equal(L.summary.recap.length, 3);
  assert.deepEqual(
    L.summary.recap.map((x) => x.kind),
    ['split', 'half', 'all'],
  );
  assert.equal(L.ranking[0].pid, d);
  assert.equal(L.ranking[0].score, 1);
  assert.ok(L.ranking.slice(1).every((x) => x.rank === 2 && x.score === 0));
  // 점수 경쟁이 아니라서 모두 참여 포인트
  assert.deepEqual(Object.values(L.gain), [3, 3, 3, 3]);
  const log = e.takeLogs().find((x) => x.type === 'play');
  assert.equal(log.game, 'balance');
  assert.equal(log.opts.custom, 0);
});

test('소수파가 셋 이상이면 한 명만 대표로, 아무도 안 고르면 짧게 넘어간다', () => {
  const { e, ids, skip, clock } = room(8);
  e.cmd(ids[0], { t: 'start', game: 'balance', opts: { count: 5 } });
  skip();
  ids.forEach((pid, k) => e.cmd(pid, { t: 'pick', v: k < 3 ? 'b' : 'a' }));
  const r = e.s.game.result;
  assert.equal(r.kind, 'split');
  assert.equal(r.nb, 3);
  assert.equal(r.mc, 'rep');
  assert.equal(r.talk.length, 1);
  assert.ok(ids.slice(0, 3).includes(r.talk[0]));
  assert.ok(ids.slice(0, 3).every((pid) => e.s.game.frogs[pid] === 1));
  skip();
  skip();
  assert.equal(e.s.game.result.kind, 'none');
  assert.equal(e.s.deadline - clock.t, BAL_TIME.none);
});

test('눈치 모드: 다수파에 들면 1점, 반반이면 점수 없음, 순위대로 파티 포인트', () => {
  const { e, ids, skip } = room(5);
  const [a, b, c, d, f] = ids;
  e.cmd(a, { t: 'start', game: 'balance', opts: { mode: 'nunchi', count: 5 } });
  skip();
  const g = e.s.game;
  // 1번: A 3명(다수) — a·b·c +1
  e.cmd(a, { t: 'pick', v: 'a' });
  e.cmd(b, { t: 'pick', v: 'a' });
  e.cmd(c, { t: 'pick', v: 'a' });
  e.cmd(d, { t: 'pick', v: 'b' });
  e.cmd(f, { t: 'pick', v: 'b' });
  assert.equal(g.result.hits, 3);
  assert.deepEqual(g.result.talk, []);
  assert.equal(e.privateState(a).game.hit, true);
  assert.equal(e.privateState(d).game.hit, false);
  assert.equal(e.privateState(a).game.rank, 1);
  skip();
  // 2번: 2:2(한 명 안 고름) — 아무도 점수 없음
  e.cmd(a, { t: 'pick', v: 'a' });
  e.cmd(d, { t: 'pick', v: 'a' });
  e.cmd(b, { t: 'pick', v: 'b' });
  e.cmd(f, { t: 'pick', v: 'b' });
  skip();
  assert.equal(g.result.kind, 'half');
  assert.equal(g.result.hits, 0);
  skip();
  // 3번: B 다수 — a·d·f +1
  e.cmd(a, { t: 'pick', v: 'b' });
  e.cmd(d, { t: 'pick', v: 'b' });
  e.cmd(f, { t: 'pick', v: 'b' });
  e.cmd(b, { t: 'pick', v: 'a' });
  e.cmd(c, { t: 'pick', v: 'a' });
  skip();
  e.cmd(a, { t: 'end' });
  const L = e.s.last;
  assert.equal(L.pp, 'rank');
  const byPid = Object.fromEntries(L.ranking.map((r) => [r.pid, r]));
  assert.equal(byPid[a].score, 2);
  assert.equal(byPid[a].rank, 1);
  assert.equal(byPid[b].rank, 2); // b·c·d·f 모두 1점, 공동 2위
  assert.equal(byPid[f].rank, 2);
  assert.equal(L.gain[a], 10);
  assert.equal(L.gain[b], 7);
  assert.equal(L.gain[f], 7);
});

test('둘이서: 기본을 고르면 취향 일치로 바꿔 시작하고 일치율을 낸다', () => {
  const { e, ids, skip } = room(2);
  const [a, b] = ids;
  e.cmd(a, { t: 'start', game: 'balance', opts: { mode: 'basic', count: 5 } });
  const g = e.s.game;
  assert.equal(g.opts.mode, 'match');
  assert.equal(g.opts.auto, true);
  assert.ok(e.takeNotes().some((n) => n.pid === a && /취향 일치/.test(n.msg)));
  skip();
  const plan = [
    ['a', 'a'],
    ['a', 'b'],
    ['b', 'b'],
    ['b', 'b'],
    ['a', 'b'],
  ];
  plan.forEach(([x, y], k) => {
    e.cmd(a, { t: 'pick', v: x });
    e.cmd(b, { t: 'pick', v: y });
    assert.equal(g.result.duo.same, x === y);
    if (k === 1) assert.equal(g.result.duo.rate, 50);
    skip();
  });
  assert.equal(g.phase, 'final');
  assert.equal(g.final.duo.rate, 60);
  skip();
  const L = e.s.last;
  assert.equal(L.unit, '%');
  assert.equal(L.summary.duo.rate, 60);
  assert.equal(L.summary.duo.same, 3);
  assert.deepEqual(
    L.summary.recap.map((r) => r.same),
    [true, false, true, true, false],
  );
  assert.ok(L.ranking.every((r) => r.score === 60 && r.rank === 1));
  assert.deepEqual(Object.values(L.gain), [3, 3]);
  // 셋이 된 뒤 ‘한 판 더’ 하면 원래 고른 기본 방식으로
  e.hello({ did: 'bal-dev-late-xxxx', nick: '늦둥이', av: 5 });
  e.cmd(a, { t: 'again' });
  assert.equal(e.s.game.opts.mode, 'basic');
});

test('셋 이상 취향 일치: 가장 잘 맞는 짝과 각자의 베스트 짝꿍', () => {
  const { e, ids, skip } = room(4);
  const [a, b, c, d] = ids;
  e.cmd(a, { t: 'start', game: 'balance', opts: { mode: 'match', count: 5 } });
  skip();
  // a·b 는 늘 같고, c 는 a 와 늘 반대, d 는 반반
  const rows = [
    ['a', 'a', 'b', 'a'],
    ['b', 'b', 'a', 'a'],
    ['a', 'a', 'b', 'b'],
    ['b', 'b', 'a', 'b'],
    ['a', 'a', 'b', 'a'],
  ];
  for (const row of rows) {
    ids.forEach((pid, k) => e.cmd(pid, { t: 'pick', v: row[k] }));
    skip();
  }
  const f = e.s.game.final;
  assert.equal(e.s.game.phase, 'final');
  assert.deepEqual([f.pairs[0].a, f.pairs[0].b], [a, b]);
  assert.equal(f.pairs[0].rate, 100);
  assert.equal(f.best[c].pid, d);
  assert.ok(f.low && f.low.rate === 0);
  assert.equal(e.privateState(a).game.best.pid, b);
  skip();
  const L = e.s.last;
  assert.equal(L.summary.pairs[0].rate, 100);
  assert.equal(L.summary.pairs[0].rank, 1);
  assert.ok(L.summary.pairs.every((p, k, arr) => p.rank === 1 + arr.filter((x) => x.rate > p.rate).length));
  assert.equal(L.summary.pairs[0].a.nick, '하나');
  assert.equal(L.summary.best[c].nick, '네찌');
  assert.equal(L.ranking[0].score, 100);
});

test('늦게 온 사람은 고르는 중에도 바로 같이 하고, 끊겼던 사람도 고르면 들어온다', () => {
  const { e, ids, skip } = room(3);
  const [a, b, c] = ids;
  e.leave(c);
  e.cmd(a, { t: 'start', game: 'balance', opts: { count: 5 } });
  const g = e.s.game;
  assert.deepEqual(g.players, [a, b]);
  skip();
  const late = e.hello({ did: 'bal-dev-late-yyyy', nick: '지각생', av: 9 }).pid;
  assert.ok(g.players.includes(late));
  e.cmd(a, { t: 'pick', v: 'a' });
  e.cmd(b, { t: 'pick', v: 'a' });
  assert.equal(g.phase, 'choose'); // 늦게 온 사람이 아직 안 골랐다
  e.hello({ did: 'bal-dev-2-xxxx', nick: '세찌', av: 2 }); // 다시 연결
  e.cmd(c, { t: 'pick', v: 'b' });
  assert.ok(g.players.includes(c));
  e.cmd(late, { t: 'pick', v: 'a' });
  assert.equal(g.phase, 'reveal');
  assert.equal(g.result.total, 4);
  assert.deepEqual(g.result.talk, [c]);
  // 나가면 남은 사람끼리 다 고르면 공개
  skip();
  e.cmd(a, { t: 'pick', v: 'b' });
  e.cmd(b, { t: 'pick', v: 'b' });
  e.cmd(c, { t: 'pick', v: 'b' });
  e.leave(late);
  assert.equal(g.phase, 'reveal');
});

test('아직 공개한 질문이 없으면 끝내기는 취소, 내보내면 기록에서도 빠진다', () => {
  const { e, ids, skip } = room(4);
  const [a, b, c, d] = ids;
  e.cmd(a, { t: 'start', game: 'balance', opts: { count: 5 } });
  skip();
  e.cmd(b, { t: 'pick', v: 'a' });
  e.cmd(a, { t: 'end' });
  assert.equal(e.s.phase, 'lobby');
  assert.equal(e.s.game, null);
  e.cmd(a, { t: 'start', game: 'balance', opts: { count: 5 } });
  skip();
  e.cmd(a, { t: 'pick', v: 'a' });
  e.cmd(b, { t: 'pick', v: 'a' });
  e.cmd(c, { t: 'pick', v: 'b' });
  e.cmd(a, { t: 'kick', pid: d });
  assert.equal(e.s.game.phase, 'reveal');
  assert.ok(!e.s.game.players.includes(d));
  skip();
  e.cmd(a, { t: 'end' });
  assert.ok(!e.s.last.ranking.some((r) => r.pid === d));
  assert.equal(e.s.last.ranking.length, 3);
});

test('눈치 모드: 맞힌 수가 같으면 맞힌 질문에서 더 빨리 고른 사람이 앞선다', () => {
  const { e, ids, skip, clock } = room(3);
  const [a, b, c] = ids;
  e.cmd(a, { t: 'start', game: 'balance', opts: { mode: 'nunchi', count: 5 } });
  skip();
  clock.t += 2000;
  e.cmd(b, { t: 'pick', v: 'a' });
  clock.t += 3000;
  e.cmd(a, { t: 'pick', v: 'b' });
  e.cmd(a, { t: 'pick', v: 'a' }); // 바꾼 시각(5초)이 기록된다
  e.cmd(c, { t: 'pick', v: 'b' });
  const g = e.s.game;
  assert.equal(g.result.major, 'a');
  assert.equal(g.hitTime[b], 2000);
  assert.equal(g.hitTime[a], 5000);
  assert.equal(e.privateState(b).game.rank, 1);
  assert.equal(e.privateState(a).game.rank, 2);
  skip();
  e.cmd(a, { t: 'end' });
  const L = e.s.last;
  assert.deepEqual(
    L.ranking.map((r) => [r.pid, r.rank]),
    [
      [b, 1],
      [a, 2],
      [c, 3],
    ],
  );
  assert.deepEqual([L.gain[b], L.gain[a], L.gain[c]], [10, 7, 5]);
});

test('오늘의 MVP는 파티 포인트 1위가 한 명일 때만', () => {
  const { e, ids, skip, clock } = room(3);
  const [a, b, c] = ids;
  e.cmd(a, { t: 'start', game: 'balance', opts: { count: 5 } });
  skip();
  e.cmd(a, { t: 'pick', v: 'a' });
  e.cmd(b, { t: 'pick', v: 'a' });
  e.cmd(c, { t: 'pick', v: 'b' });
  skip();
  e.cmd(a, { t: 'end' });
  assert.equal(e.publicState().mvp, null); // 모두 참여 3P로 동점이면 MVP 없음
  e.cmd(a, { t: 'lobby' });
  e.cmd(a, { t: 'start', game: 'balance', opts: { mode: 'nunchi', count: 5 } });
  skip();
  e.cmd(a, { t: 'pick', v: 'a' });
  e.cmd(b, { t: 'pick', v: 'b' });
  clock.t += 1500;
  e.cmd(c, { t: 'pick', v: 'b' });
  skip();
  e.cmd(a, { t: 'end' });
  // b 13P(3+10), c 10P(3+7), a 8P(3+5)
  assert.equal(e.publicState().mvp, b);
});
