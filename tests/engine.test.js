// 방 엔진·퀴즈 규칙 테스트 (node --test tests/)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine, ppForRank } from '../src/engine.js';
import { QUIZ_BANK, TOPICS, MIX_TOPICS } from '../src/content/quiz-bank.js';
import { prepQuestion, normalizeOpts, ranking, QUIZ_TIME } from '../src/games/quiz.js';

function seeded(seed = 7) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeRoom() {
  const clock = { t: 1_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '4821', spot: 'S-0042-A', label: '테스트룸' });
  const join = (n, did) => e.hello({ did: did || `dev-${n}-xxxxxxxx`, nick: n, av: 3 });
  const advance = (ms) => {
    clock.t += ms;
    return e.tick();
  };
  // 다음 마감 시각까지 시간을 보낸다
  const skip = () => {
    if (!e.s.deadline) return false;
    clock.t = e.s.deadline;
    return e.tick();
  };
  return { e, clock, join, advance, skip };
}

function correctIndex(e) {
  const g = e.s.game;
  return g.qs[g.i].a;
}

test('파티 포인트: 1위 10, 2위 7, 3위 5, 나머지 3', () => {
  assert.equal(ppForRank(1), 10);
  assert.equal(ppForRank(2), 7);
  assert.equal(ppForRank(3), 5);
  assert.equal(ppForRank(4), 3);
  assert.equal(ppForRank(12), 3);
});

test('입장: 첫 사람이 방장, 같은 닉네임 거절, 같은 기기는 재접속', () => {
  const { e, join } = makeRoom();
  const a = join('하나');
  const b = join('두리');
  assert.ok(a.pid && b.pid);
  assert.equal(e.s.host, a.pid);
  const dup = join('하나', 'other-device-1234');
  assert.equal(dup.err, 'nick');
  e.leave(b.pid);
  assert.equal(e.s.players[b.pid].on, false);
  const again = join('두리');
  assert.equal(again.pid, b.pid);
  assert.equal(e.s.players[b.pid].on, true);
});

test('입장: 닉네임 규칙과 인원 제한', () => {
  const { e, join } = makeRoom();
  assert.equal(join('a').err, 'nick');
  assert.equal(join('아주아주긴닉네임입니다').err, 'nick');
  assert.equal(join('010-1234-5678').err, 'nick');
  for (let i = 0; i < 20; i++) assert.ok(join(`사람${i}`, `device-number-${i}`).pid);
  assert.equal(join('스물한째', 'device-number-21').err, 'full');
  assert.equal(e.s.order.length, 20);
});

test('방장만 게임을 시작할 수 있다', () => {
  const { e, join } = makeRoom();
  const a = join('하나');
  const b = join('두리');
  e.cmd(b.pid, { t: 'start', game: 'quiz', opts: {} });
  assert.equal(e.s.phase, 'lobby');
  assert.equal(e.takeNotes()[0].pid, b.pid);
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { topic: 'general', count: 5 } });
  assert.equal(e.s.phase, 'game');
  assert.equal(e.s.game.phase, 'intro');
  assert.equal(e.s.game.qs.length, 5);
  assert.ok(e.s.game.qs.every((q) => q.t === 'general'));
});

test('보기 섞기: 정답 위치가 따라간다', () => {
  const rand = seeded(3);
  for (const item of QUIZ_BANK.slice(0, 40)) {
    const p = prepQuestion(item, rand);
    assert.equal(p.o[p.a], item.o[item.a]);
    assert.deepEqual([...p.o].sort(), [...item.o].sort());
  }
});

test('설정 정리: 잘못된 값은 기본값으로', () => {
  assert.deepEqual(normalizeOpts({}), { topic: 'mix', count: 10, mode: 'speed', code: '' });
  assert.equal(normalizeOpts({ count: 7 }).count, 10);
  assert.equal(normalizeOpts({ count: '15' }).count, 15);
  assert.equal(normalizeOpts({ mode: 'accuracy' }).mode, 'accuracy');
  assert.equal(normalizeOpts({ code: 'abc123xyz789000' }).code, 'ABC123XYZ789');
});

test('속도전 점수: 빠를수록 크고, 3연속부터 보너스, 마지막 문제 2배', () => {
  const { e, clock, join, skip } = makeRoom();
  const a = join('하나');
  const b = join('두리');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { topic: 'general', count: 5, mode: 'speed' } });
  skip(); // intro → 1번 문제
  const expect = { [a.pid]: 0, [b.pid]: 0 };
  let streak = 0;
  for (let i = 0; i < 5; i++) {
    const g = e.s.game;
    assert.equal(g.phase, 'q');
    assert.equal(g.i, i);
    const c = correctIndex(e);
    // 하나: 3초 만에 정답 / 두리: 1초 만에 오답
    clock.t += 1000;
    e.cmd(b.pid, { t: 'ans', v: (c + 1) % 4 });
    clock.t += 2000;
    e.cmd(a.pid, { t: 'ans', v: c });
    // 모두 답하면 바로 공개
    assert.equal(e.s.game.phase, 'reveal');
    streak += 1;
    let gain = 600 + Math.round((400 * (QUIZ_TIME.q - 3000)) / QUIZ_TIME.q);
    if (i === 4) gain *= 2;
    if (streak >= 3) gain += Math.min(100 * (streak - 2), 300);
    expect[a.pid] += gain;
    assert.equal(e.s.game.scores[a.pid], expect[a.pid]);
    assert.equal(e.s.game.scores[b.pid], 0);
    assert.equal(e.s.game.res[a.pid].correct, true);
    assert.equal(e.s.game.res[b.pid].correct, false);
    skip(); // 다음 문제 또는 최종 순위
  }
  assert.equal(e.s.game.phase, 'final');
  skip();
  assert.equal(e.s.phase, 'result');
  assert.equal(e.s.last.ranking[0].pid, a.pid);
  assert.equal(e.s.last.gain[a.pid], 10);
  assert.equal(e.s.last.gain[b.pid], 7);
  assert.equal(e.s.pp[a.pid], 10);
  const logs = e.takeLogs();
  assert.equal(logs.length, 1);
  assert.equal(logs[0].type, 'play');
  assert.equal(logs[0].profiles.length, 2);
  assert.equal(logs[0].spot, 'S-0042-A');
});

test('시간이 끝나면 답하지 않은 사람은 0점, 연속 기록이 끊긴다', () => {
  const { e, clock, join, skip } = makeRoom();
  const a = join('하나');
  join('두리');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { topic: 'food', count: 5 } });
  skip();
  clock.t += 500;
  e.cmd(a.pid, { t: 'ans', v: correctIndex(e) });
  assert.equal(e.s.game.phase, 'q');
  skip();
  const g = e.s.game;
  assert.equal(g.phase, 'reveal');
  const other = g.players.find((p) => p !== a.pid);
  assert.equal(g.res[other].v, null);
  assert.equal(g.res[other].gain, 0);
  assert.equal(g.streak[other], 0);
});

test('정확도 모드: 맞힌 개수, 같으면 빨리 맞힌 사람이 앞선다', () => {
  const { e, clock, join, skip } = makeRoom();
  const a = join('하나');
  const b = join('두리');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { topic: 'kids', count: 5, mode: 'accuracy' } });
  skip();
  for (let i = 0; i < 5; i++) {
    const c = correctIndex(e);
    clock.t += 1000;
    e.cmd(b.pid, { t: 'ans', v: c });
    clock.t += 1000;
    e.cmd(a.pid, { t: 'ans', v: c });
    skip();
  }
  skip();
  assert.equal(e.s.phase, 'result');
  const [first, second] = e.s.last.ranking;
  assert.equal(first.score, 5);
  assert.equal(second.score, 5);
  assert.equal(first.pid, b.pid);
  assert.equal(first.rank, 1);
  assert.equal(second.rank, 2);
  assert.equal(e.s.last.unit, '개');
});

test('공개 상태에는 문제 중 정답이 들어 있지 않다', () => {
  const { e, join, skip } = makeRoom();
  const a = join('하나');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { topic: 'geo', count: 5 } });
  skip();
  const pub = e.publicState();
  assert.equal(pub.game.phase, 'q');
  assert.equal(pub.game.correct, null);
  assert.ok(!JSON.stringify(pub).includes('"a":'));
});

test('늦게 들어온 사람은 다음 문제부터 참여', () => {
  const { e, join, skip } = makeRoom();
  const a = join('하나');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { topic: 'sports', count: 5 } });
  skip();
  const c = join('세찌');
  assert.ok(e.s.game.pending.includes(c.pid));
  assert.equal(e.privateState(c.pid).game.inGame, false);
  e.cmd(c.pid, { t: 'ans', v: 0 });
  assert.equal(e.s.game.ans[c.pid], undefined);
  skip(); // 공개
  skip(); // 다음 문제
  assert.ok(e.s.game.players.includes(c.pid));
  assert.equal(e.privateState(c.pid).game.inGame, true);
});

test('게임 끝내기: 첫 문제 전이면 취소, 중간이면 진행 중인 문제 빼고 마감', () => {
  const r1 = makeRoom();
  const a1 = r1.join('하나');
  r1.e.cmd(a1.pid, { t: 'start', game: 'quiz', opts: { count: 5 } });
  r1.e.cmd(a1.pid, { t: 'end' });
  assert.equal(r1.e.s.phase, 'lobby');
  assert.equal(r1.e.s.plays, 0);

  const r2 = makeRoom();
  const a2 = r2.join('하나');
  r2.e.cmd(a2.pid, { t: 'start', game: 'quiz', opts: { topic: 'culture', count: 5 } });
  r2.skip();
  r2.e.cmd(a2.pid, { t: 'ans', v: correctIndex(r2.e) });
  r2.skip(); // 1번 공개 → 2번 문제
  assert.equal(r2.e.s.game.phase, 'q');
  r2.e.cmd(a2.pid, { t: 'end' });
  assert.equal(r2.e.s.phase, 'result');
  assert.equal(r2.e.s.last.summary.played, 1);
  assert.equal(r2.e.s.plays, 1);
});

test('방장 다음으로 넘기기: 답을 기다리지 않고 공개', () => {
  const { e, join, skip } = makeRoom();
  const a = join('하나');
  join('두리');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { count: 5 } });
  e.cmd(a.pid, { t: 'next' });
  assert.equal(e.s.game.phase, 'q');
  e.cmd(a.pid, { t: 'next' });
  assert.equal(e.s.game.phase, 'reveal');
  skip();
  assert.equal(e.s.game.i, 1);
});

test('내보내기: 게임에서 빠지고 30분 동안 다시 못 들어온다', () => {
  const { e, clock, join, skip } = makeRoom();
  const a = join('하나');
  const b = join('두리', 'kicked-device-001');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { count: 5 } });
  skip();
  e.cmd(a.pid, { t: 'ans', v: 0 });
  assert.equal(e.s.game.phase, 'q');
  e.cmd(a.pid, { t: 'kick', pid: b.pid });
  assert.deepEqual(e.takeKicked(), [b.pid]);
  assert.equal(e.s.players[b.pid], undefined);
  assert.equal(e.s.game.phase, 'reveal'); // 남은 사람이 다 답했으니 공개
  assert.equal(join('두리', 'kicked-device-001').err, 'blocked');
  clock.t += 31 * 60 * 1000;
  assert.ok(join('두리', 'kicked-device-001').pid);
});

test('방장이 나가면 다른 사람이 방장을 맡을 수 있다', () => {
  const { e, join } = makeRoom();
  const a = join('하나');
  const b = join('두리');
  e.cmd(b.pid, { t: 'claimhost' });
  assert.equal(e.s.host, a.pid);
  e.leave(a.pid);
  e.cmd(b.pid, { t: 'claimhost' });
  assert.equal(e.s.host, b.pid);
  e.cmd(b.pid, { t: 'makehost', pid: a.pid });
  assert.equal(e.s.host, a.pid);
});

test('한 판 더: 같은 설정으로 다시 시작, 문제는 겹치지 않게', () => {
  const { e, join, skip } = makeRoom();
  const a = join('하나');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { topic: 'nonsense', count: 10 } });
  const first = e.s.game.qs.map((q) => q.id);
  while (e.s.phase === 'game') skip();
  e.cmd(a.pid, { t: 'again' });
  assert.equal(e.s.phase, 'game');
  const second = e.s.game.qs.map((q) => q.id);
  assert.equal(second.length, 10);
  assert.equal(second.filter((id) => first.includes(id)).length, 0);
});

test('반응(재밌었어요)은 판마다 한 번만 기록', () => {
  const { e, join, skip } = makeRoom();
  const a = join('하나');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { count: 5 } });
  while (e.s.phase === 'game') skip();
  e.takeLogs();
  e.cmd(a.pid, { t: 'react', v: 'fun' });
  e.cmd(a.pid, { t: 'react', v: 'meh' });
  const logs = e.takeLogs();
  assert.equal(logs.length, 1);
  assert.equal(e.privateState(a.pid).react, 'meh');
});

test('우리끼리 퀴즈: 받은 문제 그대로 진행', () => {
  const { e, join, skip } = makeRoom();
  const a = join('하나');
  const items = [
    { q: '첫 문제', o: ['가', '나', '다', '라'], a: 2 },
    { q: '둘째 문제', o: ['1', '2', '3', '4'], a: 0 },
    { q: '셋째 문제', o: ['봄', '여름', '가을', '겨울'], a: 3 },
  ];
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { topic: 'custom', code: 'ABC123' }, extra: { custom: { title: '우리 모임', items } } });
  assert.equal(e.s.game.qs.length, 3);
  skip();
  const g = e.s.game;
  assert.equal(g.qs[0].o[g.qs[0].a], '다');
  assert.equal(e.publicState().game.topicLabel, '우리 모임');
});

test('문제은행: 주제마다 15문제 이상, 보기 4개가 모두 다르다', () => {
  for (const t of TOPICS.filter((x) => !['mix', 'custom'].includes(x.id))) {
    const n = QUIZ_BANK.filter((q) => q.t === t.id).length;
    assert.ok(n >= 15, `${t.id} ${n}`);
  }
  for (const q of QUIZ_BANK) {
    assert.equal(q.o.length, 4, q.id);
    assert.equal(new Set(q.o).size, 4, q.id);
    assert.ok(q.q.length > 3, q.id);
  }
  assert.ok(MIX_TOPICS.every((t) => QUIZ_BANK.some((q) => q.t === t)));
});

test('저장 후 다시 불러와도 같은 상태', () => {
  const { e, join, skip } = makeRoom();
  const a = join('하나');
  e.cmd(a.pid, { t: 'start', game: 'quiz', opts: { count: 5 } });
  skip();
  const copy = JSON.parse(JSON.stringify(e.s));
  const e2 = new Engine(copy, { now: () => 0, rand: Math.random, bank: QUIZ_BANK, timing: 1 });
  assert.equal(e2.s.game.phase, 'q');
  assert.deepEqual(e2.publicState().players, e.publicState().players);
});

test('랭킹: 점수 같으면 맞힌 수, 그다음 시간', () => {
  const g = {
    players: ['p1', 'p2', 'p3'],
    scores: { p1: 100, p2: 100, p3: 50 },
    ncorrect: { p1: 1, p2: 2, p3: 1 },
    ctime: { p1: 100, p2: 900, p3: 10 },
  };
  const r = ranking(g);
  assert.deepEqual(
    r.map((x) => [x.pid, x.rank]),
    [
      ['p2', 1],
      ['p1', 2],
      ['p3', 3],
    ],
  );
});
