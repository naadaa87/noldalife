// G02 우리 중에 누가? 규칙 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine.js';
import { QUIZ_BANK } from '../src/content/quiz-bank.js';
import { WHO_BANK, WHO_PACKS, AWARDS } from '../src/content/who-bank.js';
import { normalizeWhoOpts, parseCustom, checkCustomLine, WHO_TIME } from '../src/games/who.js';
import { tally } from '../src/games/kit.js';
import { isBad } from '../src/lib/filter.js';

function seeded(seed = 11) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function room(n = 4) {
  const clock = { t: 5_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '7777' });
  const names = ['하나', '두리', '세찌', '네찌', '다섯', '여섯', '일곱'];
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(e.hello({ did: `who-dev-${i}-xxxx`, nick: names[i], av: i }).pid);
  const skip = () => {
    if (!e.s.deadline) return false;
    clock.t = e.s.deadline;
    return e.tick();
  };
  return { e, clock, ids, skip };
}

test('표 세기: 같은 표는 같은 순위, 0표는 빠짐', () => {
  const r = tally(['b', 'a', 'b', 'c', 'a', 'x'], ['a', 'b', 'c', 'd']);
  assert.equal(r.total, 5);
  assert.deepEqual(
    r.list.map((x) => [x.pid, x.n, x.rank]),
    [
      ['a', 2, 1],
      ['b', 2, 1],
      ['c', 1, 3],
    ],
  );
  assert.equal(r.counts.d, 0);
});

test('설정 정리와 우리끼리 질문 다듬기', () => {
  const o = normalizeWhoOpts({ mode: 'vote', pack: 'love', count: 5, custom: '우리 중에 제일 잘 웃는 사람\n\n이 중에 노래 잘하는 사람은?\n시발 질문' });
  assert.equal(o.pack, 'love');
  assert.equal(o.count, 5);
  assert.deepEqual(o.custom, ['제일 잘 웃는 사람?', '노래 잘하는 사람은?']);
  assert.equal(normalizeWhoOpts({ count: 7 }).count, 8);
  assert.equal(normalizeWhoOpts({ pack: 'nope' }).pack, 'mix');
  assert.deepEqual(parseCustom('지각대장\n올해의 웃음왕상', 'awards'), ['지각대장상', '웃음왕상']);
  assert.match(checkCustomLine('010-1234-5678 번호 주인?', 'vote'), /개인정보/);
  assert.match(checkCustomLine('아주아주아주아주아주아주 긴 부문 이름입니다', 'awards'), /20자/);
});

test('질문 투표: 표 수만 공개하고 1등 예측이 맞으면 +100', () => {
  const { e, ids, skip } = room(4);
  const [a, b, c, d] = ids;
  e.cmd(a, { t: 'start', game: 'who', opts: { mode: 'vote', pack: 'memory', count: 5 } });
  assert.equal(e.s.game.phase, 'intro');
  assert.equal(e.s.game.items.length, 5);
  skip();
  assert.equal(e.s.game.phase, 'vote');
  // 두리 3표, 하나 1표
  e.cmd(a, { t: 'vote', v: b });
  e.cmd(a, { t: 'guess', g: b });
  e.cmd(b, { t: 'vote', v: a });
  e.cmd(b, { t: 'guess', g: c });
  e.cmd(c, { t: 'vote', v: b });
  e.cmd(c, { t: 'guess', g: b });
  const pubMid = e.publicState().game;
  assert.equal(pubMid.done.length, 3);
  assert.ok(!JSON.stringify(pubMid).includes('"votes"'));
  e.cmd(d, { t: 'vote', v: b });
  assert.equal(e.s.game.phase, 'vote');
  e.cmd(d, { t: 'guess', g: d });
  // 모두 마치면 바로 공개
  const g = e.s.game;
  assert.equal(g.phase, 'reveal');
  assert.deepEqual(g.result.top, [b]);
  assert.equal(g.result.total, 4);
  assert.equal(g.result.mc, 'landslide');
  assert.equal(g.scores[a], 100);
  assert.equal(g.scores[c], 100);
  assert.equal(g.scores[b], 0);
  assert.equal(g.scores[d], 0);
  // 4명이면 2위까지만, 누가 누구를 골랐는지는 공개 상태에 없다
  const pub = e.publicState().game;
  assert.ok(pub.result.shown.every((r) => r.rank <= 2));
  assert.ok(!('votes' in pub));
  assert.equal(e.privateState(b).game.got, 3);
  assert.equal(e.privateState(a).game.right, true);
  assert.equal(e.privateState(d).game.right, false);
});

test('6명 이상이면 3위까지, 동표는 공동 순위', () => {
  const { e, ids, skip } = room(6);
  const [a, b, c, d, f, h] = ids;
  e.cmd(a, { t: 'start', game: 'who', opts: { count: 5 } });
  skip();
  const plan = [
    [a, b],
    [b, a],
    [c, b],
    [d, a],
    [f, c],
    [h, d],
  ];
  for (const [who, target] of plan) {
    e.cmd(who, { t: 'vote', v: target });
    e.cmd(who, { t: 'guess', g: a });
  }
  const r = e.s.game.result;
  assert.deepEqual(r.top.sort(), [a, b].sort());
  assert.equal(r.mc, 'tie');
  assert.ok(r.shown.some((x) => x.rank === 3));
  assert.ok(r.shown.filter((x) => x.rank === 1).length === 2);
  // 공동 1위 중 한 명을 예측했으면 정답
  assert.equal(e.s.game.scores[f], 100);
});

test('시간이 끝나면 고른 것만 반영, 예측을 안 했으면 점수 없음', () => {
  const { e, ids, skip } = room(4);
  const [a, b] = ids;
  e.cmd(a, { t: 'start', game: 'who', opts: { count: 5 } });
  skip();
  e.cmd(a, { t: 'vote', v: b });
  e.cmd(b, { t: 'vote', v: b });
  e.cmd(b, { t: 'guess', g: b });
  skip();
  const g = e.s.game;
  assert.equal(g.phase, 'reveal');
  assert.deepEqual(g.result.top, [b]);
  assert.equal(g.result.voters, 2);
  assert.equal(g.scores[a], 0);
  assert.equal(g.scores[b], 100);
});

test('같은 사람이 세 번 연속 1등이면 분위기 전환 멘트', () => {
  const { e, ids, skip } = room(4);
  const [a, b, c, d] = ids;
  e.cmd(a, { t: 'start', game: 'who', opts: { count: 5 } });
  skip();
  for (let q = 0; q < 3; q++) {
    for (const p of [a, b, c]) {
      e.cmd(p, { t: 'vote', v: d });
      e.cmd(p, { t: 'guess', g: d });
    }
    e.cmd(d, { t: 'vote', v: a });
    e.cmd(d, { t: 'guess', g: d });
    if (q < 2) skip();
  }
  assert.equal(e.s.game.result.mc, 'streak');
  assert.equal(e.s.game.result.streak, 3);
});

test('끝까지 하면 예측 점수로 순위·파티 포인트, 요약에 질문별 1등', () => {
  const { e, ids, skip } = room(4);
  const [a, b, c, d] = ids;
  e.cmd(a, { t: 'start', game: 'who', opts: { count: 5, pack: 'daily' } });
  skip();
  for (let q = 0; q < 5; q++) {
    for (const p of [a, b, c, d]) {
      e.cmd(p, { t: 'vote', v: c });
      e.cmd(p, { t: 'guess', g: p === a ? c : b });
    }
    skip();
  }
  assert.equal(e.s.game.phase, 'final');
  assert.equal(e.s.game.final.recap.length, 5);
  skip();
  assert.equal(e.s.phase, 'result');
  const L = e.s.last;
  assert.equal(L.ranking[0].pid, a);
  assert.equal(L.ranking[0].score, 500);
  assert.equal(L.gain[a], 10);
  assert.equal(L.summary.recap.length, 5);
  assert.equal(L.summary.recap[0].winners[0].nick, '세찌');
  assert.equal(L.summary.packLabel, '일상');
});

test('끝내기: 공개 전이면 취소, 공개 뒤면 그때까지로 마감', () => {
  const r1 = room(4);
  r1.e.cmd(r1.ids[0], { t: 'start', game: 'who', opts: { count: 5 } });
  r1.skip();
  r1.e.cmd(r1.ids[0], { t: 'end' });
  assert.equal(r1.e.s.phase, 'lobby');

  const r2 = room(4);
  r2.e.cmd(r2.ids[0], { t: 'start', game: 'who', opts: { count: 5 } });
  r2.skip();
  r2.skip(); // 1번 공개
  r2.skip(); // 2번 투표
  r2.e.cmd(r2.ids[0], { t: 'end' });
  assert.equal(r2.e.s.phase, 'result');
  assert.equal(r2.e.s.last.summary.played, 1);
});

test('늦게 들어온 사람은 다음 질문부터, 내보내면 표에서 빠짐', () => {
  const { e, ids, skip } = room(4);
  const [a, b, c, d] = ids;
  e.cmd(a, { t: 'start', game: 'who', opts: { count: 5 } });
  skip();
  const late = e.hello({ did: 'who-late-device', nick: '늦둥이', av: 5 }).pid;
  assert.ok(e.s.game.pending.includes(late));
  e.cmd(late, { t: 'vote', v: a });
  assert.equal(e.s.game.votes[late], undefined);
  for (const p of [a, b, c]) {
    e.cmd(p, { t: 'vote', v: d });
    e.cmd(p, { t: 'guess', g: d });
  }
  e.cmd(a, { t: 'kick', pid: d });
  // 남은 사람이 모두 마쳤으니 공개, 내보낸 사람에게 간 표는 세지 않는다
  assert.equal(e.s.game.phase, 'reveal');
  assert.equal(e.s.game.result.total, 0);
  skip();
  assert.ok(e.s.game.players.includes(late));
});

test('연말 시상식: 부문별 투표 → 한 부문씩 발표, 고른 사람이 받으면 +100', () => {
  const { e, ids, skip } = room(4);
  const [a, b, c, d] = ids;
  e.cmd(a, { t: 'start', game: 'who', opts: { mode: 'awards', count: 5, custom: '지각대장' } });
  const g = e.s.game;
  assert.equal(g.items.length, 5);
  assert.equal(g.items[g.items.length - 1].text, '올해의 대상');
  assert.ok(g.items.some((it) => it.text === '올해의 지각대장상'));
  skip();
  assert.equal(g.phase, 'ballot');
  // 모두 모든 부문에 하나(a)를 고르되, d는 0번만 b
  for (const p of [a, b, c, d]) {
    for (let k = 0; k < 5; k++) e.cmd(p, { t: 'ballot', i: k, v: p === d && k === 0 ? b : a });
  }
  assert.equal(e.s.game.phase, 'award');
  assert.equal(e.s.game.ai, 0);
  const pub = e.publicState().game;
  assert.deepEqual(pub.award.winners, [a]);
  assert.equal(pub.award.n, 3);
  assert.equal(e.privateState(a).game.award.won, true);
  assert.equal(e.privateState(d).game.award.hit, false);
  assert.equal(e.s.game.scores[b], 100);
  for (let k = 1; k < 5; k++) skip();
  assert.equal(e.s.game.ai, 4);
  skip();
  assert.equal(e.s.game.phase, 'final');
  assert.equal(e.s.game.final.awards.length, 5);
  assert.equal(e.privateState(a).game.wins.length, 5);
  skip();
  assert.equal(e.s.phase, 'result');
  assert.equal(e.s.last.summary.awards.length, 5);
  assert.equal(e.s.last.summary.awards[4].winners[0].nick, '하나');
});

test('시상식: 투표 중에 끝내면 취소, 아무도 안 고른 부문은 수상자 없음', () => {
  const r1 = room(4);
  r1.e.cmd(r1.ids[0], { t: 'start', game: 'who', opts: { mode: 'awards', count: 5 } });
  r1.skip();
  r1.e.cmd(r1.ids[0], { t: 'end' });
  assert.equal(r1.e.s.phase, 'lobby');

  const r2 = room(3);
  r2.e.cmd(r2.ids[0], { t: 'start', game: 'who', opts: { mode: 'awards', count: 5 } });
  r2.skip();
  r2.e.cmd(r2.ids[0], { t: 'ballot', i: 1, v: r2.ids[1] });
  r2.skip(); // 시간 끝 → 발표 시작
  const a0 = r2.e.s.game.awardResults[0];
  assert.equal(a0.total, 0);
  assert.deepEqual(a0.winners, []);
  assert.equal(r2.e.s.deadline - 5_000_000 > 0, true);
});

test('3명 미만이면 시작할 수 없다', () => {
  const { e, ids } = room(2);
  e.cmd(ids[0], { t: 'start', game: 'who', opts: {} });
  assert.equal(e.s.phase, 'lobby');
  assert.match(e.takeNotes()[0].msg, /3명 이상/);
});

test('질문·부문 문구 점검: 금칙어 없음, 묶음마다 30개 이상, 시상 부문 30개', () => {
  for (const p of WHO_PACKS.filter((x) => x.id !== 'mix')) {
    const n = WHO_BANK.filter((q) => q.t === p.id).length;
    assert.ok(n >= 30, `${p.id} ${n}`);
  }
  const texts = WHO_BANK.map((q) => q.text);
  assert.equal(new Set(texts).size, texts.length, '중복 질문');
  for (const t of texts) {
    assert.ok(!isBad(t), t);
    assert.ok(/[?？]$/.test(t), t);
    assert.ok(t.length <= 40, `${t} (${t.length}자)`);
  }
  assert.equal(AWARDS.length, 30);
  assert.equal(AWARDS.filter((a) => a.grand).length, 1);
  for (const a of AWARDS) assert.ok(a.reason.endsWith('기에'), a.title);
  assert.ok(WHO_TIME.vote > 10000);
});
