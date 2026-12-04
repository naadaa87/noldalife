// G06 그림 릴레이 규칙 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine, BLOB_KEEP_MS } from '../src/engine.js';
import { QUIZ_BANK } from '../src/content/quiz-bank.js';
import { RELAY_PROMPTS, RELAY_KIDS, RELAY_PACKS } from '../src/content/relay-bank.js';
import { kindOf, albumOf, normalizeRelayOpts, RELAY_TIME, LIKE_POINTS } from '../src/games/relay.js';
import { checkLine, cleanStrokes, POINT_MAX } from '../src/games/relay-check.js';
import { isBad, looksPersonal } from '../src/lib/filter.js';

function seeded(seed = 21) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NAMES = ['민지', '준호', '서연', '도윤', '하린', '지우', '태오', '나래', '가온', '다솜'];

function room(n = 4) {
  const clock = { t: 5_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '6666' });
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(e.hello({ did: `relay-dev-${i}-xxxx`, nick: NAMES[i], av: i }).pid);
  const skip = () => {
    if (!e.s.deadline) return false;
    clock.t = e.s.deadline;
    return e.tick();
  };
  return { e, clock, ids, skip };
}

const G = (e) => e.s.game;
const pub = (e) => e.publicState().game;
const me = (e, pid) => e.privateState(pid).game;
const DOT = (k) => [{ c: k % 6, w: 1, p: [100 + k * 10, 100, 500, 500 + k] }];

// 한 라운드를 모두 제출
function playRound(e, fn) {
  const g = G(e);
  const r = g.round;
  for (const pid of g.players) {
    const task = me(e, pid).task;
    const m = fn(pid, task, r);
    if (m) e.cmd(pid, Object.assign({ r }, m));
  }
}

test('제시어 800개: 일반 600(묶음 7개) + 키즈 200, 겹치지 않고 금칙어 없음', () => {
  assert.equal(RELAY_PROMPTS.length, 600);
  assert.equal(RELAY_KIDS.length, 200);
  assert.equal(RELAY_PACKS.length, 7);
  const all = RELAY_PROMPTS.concat(RELAY_KIDS);
  assert.equal(new Set(all.map((x) => x.text)).size, 800);
  assert.equal(new Set(all.map((x) => x.id)).size, 800);
  for (const x of all) {
    assert.ok(!isBad(x.text) && !looksPersonal(x.text), x.text);
    assert.equal(checkLine(x.text), '', x.text);
  }
});

test('순환: 라운드마다 한 칸씩 옆 앨범, 한 앨범에 같은 사람이 두 번 오지 않음', () => {
  assert.deepEqual([0, 1, 2, 3].map((r) => kindOf('write', r)), ['start', 'draw', 'desc', 'draw']);
  assert.deepEqual([0, 1, 2].map((r) => kindOf('random', r)), ['draw', 'desc', 'draw']);
  for (const n of [3, 4, 7, 12]) {
    const steps = Math.min(n, 6);
    for (let a = 0; a < n; a++) {
      const who = [];
      for (let r = 0; r < steps; r++) for (let i = 0; i < n; i++) if (albumOf(n, i, r) === a) who.push(i);
      assert.equal(who.length, steps);
      assert.equal(new Set(who).size, steps);
    }
    for (let r = 0; r < steps; r++) assert.equal(new Set([...Array(n).keys()].map((i) => albumOf(n, i, r))).size, n);
  }
  assert.deepEqual(normalizeRelayOpts({}), { mode: 'normal', start: 'write' });
  assert.deepEqual(normalizeRelayOpts({ mode: 'kids', start: 'random' }), { mode: 'kids', start: 'random' });
});

test('그림 정리: 범위 밖 좌표는 자르고, 이상한 값은 버리고, 점 수를 제한', () => {
  assert.deepEqual(cleanStrokes([{ c: 9, w: -1, p: [-5, 2000, 10.4, 'x', 20, 30] }, { c: 1, p: [] }, null, 'x']), [{ c: 6, w: 0, p: [0, 1000, 20, 30] }]);
  assert.deepEqual(cleanStrokes('nope'), []);
  const big = [{ c: 0, w: 1, p: Array.from({ length: (POINT_MAX + 500) * 2 }, (_, i) => i % 1000) }];
  assert.equal(cleanStrokes(big)[0].p.length / 2, POINT_MAX);
  assert.match(checkLine(''), /한 줄/);
  assert.match(checkLine('가'.repeat(41)), /40자/);
});

test('4명 한 판: 문장 → 그림 → 문장 → 그림, 내용은 맡은 사람에게만, 그림은 따로 저장', () => {
  const { e, ids } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'relay', opts: {} });
  const g = G(e);
  assert.equal(g.rounds, 4);
  assert.equal(g.kind, 'start');
  assert.equal(me(e, ids[1]).sugg.length, 6);
  assert.equal(new Set(ids.flatMap((p) => me(e, p).sugg)).size, 24, '사람마다 다른 추천 문장');
  // 나쁜 문장은 거절, 지난 라운드 번호도 거절
  e.cmd(ids[0], { t: 'text', r: 0, v: '' });
  e.cmd(ids[0], { t: 'text', r: 1, v: '다음 라운드' });
  assert.equal(Object.keys(g.cur).length, 0);
  playRound(e, (pid) => ({ t: 'text', v: `${e.s.players[pid].nick}의 첫 문장` }));
  assert.equal(G(e).kind, 'draw');
  // 그리는 사람은 옆 사람(앨범 주인)의 문장을 받는다
  for (const pid of g.players) {
    const t = me(e, pid).task;
    assert.equal(t.text, `${e.s.players[g.albums[t.a].owner].nick}의 첫 문장`);
    assert.notEqual(g.albums[t.a].owner, pid);
  }
  const leak = () => {
    const s = JSON.stringify(pub(e));
    assert.ok(!s.includes('첫 문장') && !s.includes('"p":'), G(e).kind);
  };
  leak();
  e.cmd(ids[1], { t: 'draw', r: 1, d: [] });
  assert.ok(!g.cur[ids[1]]);
  e.cmd(ids[1], { t: 'text', r: 1, v: '그림 대신 글' });
  assert.ok(!g.cur[ids[1]]);
  playRound(e, (pid, t, r) => ({ t: 'draw', d: DOT(g.players.indexOf(pid)) }));
  assert.equal(G(e).kind, 'desc');
  leak();
  // 문장 쓰는 사람은 그림 아이디만 받고, 그림은 요청해서 본다
  const t2 = me(e, ids[2]).task;
  assert.ok(t2.id && !t2.text);
  const blob = e.getBlobs([t2.id])[t2.id];
  assert.equal(blob.length, 1);
  assert.ok(!JSON.stringify(e.s).includes('"p":['), '그림은 방 상태에 들어가지 않는다');
  playRound(e, (pid) => ({ t: 'text', v: `${e.s.players[pid].nick}가 본 그림` }));
  playRound(e, (pid, t) => {
    assert.ok(t.text.endsWith('가 본 그림'));
    return { t: 'draw', d: DOT(1) };
  });
  assert.equal(G(e).phase, 'review');
  for (const al of g.albums) {
    assert.deepEqual(al.items.map((x) => x.k), ['text', 'draw', 'text', 'draw']);
    assert.equal(new Set(al.items.map((x) => x.by)).size, 4);
    assert.equal(al.items[0].by, al.owner);
  }
});

function toReview(e, ids) {
  playRound(e, (pid) => ({ t: 'text', v: `${e.s.players[pid].nick} 문장` }));
  while (G(e).phase === 'play') {
    const g = G(e);
    if (g.kind === 'draw') playRound(e, (pid) => ({ t: 'draw', d: DOT(g.players.indexOf(pid)) }));
    else playRound(e, (pid) => ({ t: 'text', v: `${e.s.players[pid].nick} 해석 ${g.round}` }));
  }
}

test('감상: 한 장면씩 공개, 공개된 남의 장면에만 하트(앨범마다 하나), 가린 장면은 건너뛰고 점수에서 뺌', () => {
  const { e, ids, skip } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'relay', opts: {} });
  toReview(e, ids);
  const g = G(e);
  let rv = pub(e).review;
  assert.deepEqual([rv.a, rv.i, rv.end, rv.items.length], [0, 0, false, 1]);
  assert.equal(rv.n, 4);
  assert.ok(rv.pre.length >= 2, '그림 미리 받기 목록');
  const al0 = g.albums[0];
  const fan = ids.find((p) => p !== al0.items[0].by && p !== al0.items[1].by);
  // 아직 안 나온 장면에는 하트 불가
  e.cmd(fan, { t: 'like', a: 0, i: 1 });
  assert.equal(g.likes[0][fan], undefined);
  // 내 장면에는 불가
  e.cmd(al0.items[0].by, { t: 'like', a: 0, i: 0 });
  assert.equal(g.likes[0][al0.items[0].by], undefined);
  e.cmd(fan, { t: 'like', a: 0, i: 0 });
  assert.equal(g.likes[0][fan], 0);
  skip();
  rv = pub(e).review;
  assert.equal(rv.items.length, 2);
  assert.equal(e.s.deadline - 5_000_000 > 0, true);
  // 하트를 다른 장면으로 옮기기
  e.cmd(fan, { t: 'like', a: 0, i: 1 });
  assert.equal(g.likes[0][fan], 1);
  // 두 번째 앨범의 세 번째 장면을 미리 가리면 감상에서 건너뛴다
  skip();
  skip();
  skip();
  rv = pub(e).review;
  assert.ok(rv.end && rv.a === 0);
  for (const p of ids) if (p !== al0.items[3].by) e.cmd(p, { t: 'like', a: 0, i: 3 });
  assert.equal(pub(e).review.items[3].n, 3);
  skip();
  assert.equal(pub(e).review.a, 1);
  e.cmd(ids[0], { t: 'hide', a: 1, i: 0 });
  assert.ok(g.albums[1].items[0].hidden);
  assert.equal(pub(e).review.items[0].text, null);
  e.cmd(ids[0], { t: 'hide', a: 1, i: 2 });
  assert.ok(!g.albums[1].items[2].hidden, '아직 안 나온 장면은 가릴 수 없다');
  // 끝까지 넘기기
  let guard = 0;
  while (G(e) && G(e).phase === 'review' && guard++ < 40) e.cmd(ids[0], { t: 'next' });
  assert.equal(G(e).phase, 'final');
  const best = pub(e).final.best;
  assert.equal(best[0].a, 0);
  assert.equal(best[0].i, 3);
  assert.equal(best[0].n, 3);
  e.cmd(ids[0], { t: 'next' });
  assert.equal(e.s.phase, 'result');
  const L = e.s.last;
  const star = al0.items[3].by;
  assert.equal(L.ranking.find((r) => r.pid === star).score, 3 * LIKE_POINTS);
  assert.equal(L.ranking[0].pid, star);
  assert.equal(L.summary.albums.length, 4);
  assert.ok(L.summary.albums[1].items[0].hidden);
  assert.equal(L.summary.albums[1].items[0].text, null, '가린 장면은 결과 요약에 내용을 남기지 않는다');
  const zero = L.ranking.filter((r) => r.score === 0);
  for (const r of zero) assert.equal(L.gain[r.pid], 3, '하트 0개는 참여 3P');
  // 그림은 결과 화면에서도 받을 수 있고, 새 판을 시작하면 지운다
  const id = L.summary.albums[0].items[1].id;
  assert.ok(e.getBlobs([id])[id]);
  e.cmd(ids[0], { t: 'start', game: 'quiz', opts: { count: 5 } });
  assert.equal(e.getBlobs([id])[id], null);
});

test('못 낸 사람: 시작 문장은 추천 문장으로, 그림은 빈칸(다음 사람은 앞 문장을 보고 씀)', () => {
  const { e, ids, skip } = room(3);
  e.cmd(ids[0], { t: 'start', game: 'relay', opts: {} });
  const g = G(e);
  assert.equal(e.s.deadline - 5_000_000, RELAY_TIME.start + RELAY_TIME.grace);
  const lazy = ids[2];
  const s0 = me(e, lazy).sugg[0];
  e.cmd(ids[0], { t: 'text', r: 0, v: '하나' });
  e.cmd(ids[1], { t: 'text', r: 0, v: '둘' });
  skip();
  const own = g.albums.find((al) => al.owner === lazy);
  assert.deepEqual([own.items[0].text, own.items[0].sys, own.items[0].by], [s0, true, null]);
  assert.equal(g.kind, 'draw');
  // 그림 라운드: 아무도 안 그림
  skip();
  assert.equal(g.kind, 'desc');
  const t = me(e, ids[0]).task;
  assert.ok(t.blank && t.text && !t.id);
  skip();
  assert.equal(G(e).phase, 'review');
  // 빈칸은 감상에 나오지 않는다
  assert.ok(pub(e).review.items.every((x) => x.k === 'text'));
});

test('랜덤 제시어로 시작하면 첫 라운드부터 그리기, 키즈 모드는 시간이 넉넉', () => {
  const { e, ids } = room(5);
  e.cmd(ids[0], { t: 'start', game: 'relay', opts: { start: 'random', mode: 'kids' } });
  const g = G(e);
  assert.equal(g.kind, 'draw');
  assert.equal(e.s.deadline - 5_000_000, RELAY_TIME.kidsDraw + RELAY_TIME.grace);
  const kids = new Set(RELAY_KIDS.map((x) => x.text));
  for (const al of g.albums) assert.ok(al.items[0].sys && kids.has(al.items[0].text));
  assert.ok(kids.has(me(e, ids[0]).task.text));
  assert.equal(me(e, ids[0]).sugg, undefined);
});

test('늦게 온 사람은 구경하다 감상 때 하트를 누를 수 있고, 10명이면 6단계까지', () => {
  const { e, ids } = room(10);
  e.cmd(ids[0], { t: 'start', game: 'relay', opts: { start: 'random' } });
  assert.equal(G(e).rounds, 6);
  const late = e.hello({ did: 'relay-late-xxxx', nick: '늦은이', av: 5 }).pid;
  assert.equal(me(e, late).role, 'watch');
  assert.ok(G(e).watchers.includes(late));
  while (G(e).phase === 'play') {
    const g = G(e);
    if (g.kind === 'draw') playRound(e, (pid) => ({ t: 'draw', d: DOT(1) }));
    else playRound(e, (pid) => ({ t: 'text', v: '아무 말' }));
  }
  assert.ok(pub(e).review.quick, '앨범이 많으면 빠른 감상');
  e.cmd(late, { t: 'like', a: 0, i: 0 });
  assert.equal(G(e).likes[0][late], undefined, '시스템이 낸 제시어에는 하트 불가');
  e.cmd(ids[0], { t: 'next' });
  e.cmd(late, { t: 'like', a: 0, i: 1 });
  assert.equal(G(e).likes[0][late], 1);
});

test('방장이 끝내기: 2단계 전이면 취소, 그 뒤면 바로 감상으로. 사람이 2명 아래로 줄면 마감', () => {
  {
    const { e, ids } = room(4);
    e.cmd(ids[0], { t: 'start', game: 'relay', opts: {} });
    e.cmd(ids[0], { t: 'end' });
    assert.equal(e.s.phase, 'lobby');
  }
  {
    const { e, ids } = room(5);
    e.cmd(ids[0], { t: 'start', game: 'relay', opts: {} });
    playRound(e, () => ({ t: 'text', v: '시작' }));
    playRound(e, (pid) => ({ t: 'draw', d: DOT(1) }));
    assert.equal(G(e).round, 2);
    e.cmd(ids[0], { t: 'end' });
    assert.equal(G(e).phase, 'review');
    assert.ok(G(e).albums.every((al) => al.items.length === 3));
  }
  {
    const { e, ids } = room(3);
    e.cmd(ids[0], { t: 'start', game: 'relay', opts: {} });
    e.kick(ids[1]);
    assert.equal(e.s.phase, 'game');
    assert.ok(G(e).gone.includes(ids[1]));
    e.kick(ids[2]);
    assert.equal(e.s.phase, 'lobby');
  }
});

test('그림은 24시간이 지나면 지운다', () => {
  const { e, ids, clock } = room(3);
  e.cmd(ids[0], { t: 'start', game: 'relay', opts: { start: 'random' } });
  playRound(e, (pid) => ({ t: 'draw', d: DOT(2) }));
  const id = Object.values(G(e).ids)[0];
  assert.ok(e.getBlobs([id])[id]);
  assert.equal(e.expireBlobs(), false);
  clock.t += BLOB_KEEP_MS + 1;
  assert.equal(e.expireBlobs(), true);
  assert.equal(e.getBlobs([id])[id], null);
});

test('15명이 넘으면 먼저 들어온 15명이 그리고 나머지는 구경하며 하트만 누른다', () => {
  const clock = { t: 7_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(5), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '6767' });
  const ids = [];
  for (let i = 0; i < 17; i++) ids.push(e.hello({ did: `relay-many-${i}-xxxx`, nick: `친구${i + 1}`, av: i % 24 }).pid);
  e.cmd(ids[0], { t: 'start', game: 'relay', opts: {} });
  const g = G(e);
  assert.equal(g.players.length, 15);
  assert.equal(g.rounds, 6);
  assert.deepEqual(g.watchers, ids.slice(15));
  assert.ok(ids.slice(0, 15).every((p) => g.players.includes(p)));
  assert.equal(me(e, ids[16]).role, 'watch');
  assert.equal(me(e, ids[16]).task, undefined);
  assert.equal(e.cmd(ids[16], { t: 'text', r: 0, v: '나도 쓸래요' }) === true, false);
  assert.equal(g.cur[ids[16]], undefined);
});

test('베스트 장면: 하트가 같으면 다른 앨범 장면부터 뽑는다', () => {
  const { e, ids } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'relay', opts: { start: 'write' } });
  while (G(e).phase === 'play') playRound(e, (pid, task, r) => (task.kind === 'draw' ? { t: 'draw', d: DOT(r) } : { t: 'text', v: `문장 ${NAMES[ids.indexOf(pid)]} ${r}` }));
  assert.equal(G(e).phase, 'review');
  // 마지막 앨범 끝까지 넘겨 모든 장면을 공개
  for (let k = 0; k < 40 && !(G(e).rv && G(e).rv.a === G(e).albums.length - 1 && G(e).rv.end); k++) e.cmd(ids[0], { t: 'next' });
  const g = G(e);
  const like = (a, i) => {
    const it = g.albums[a].items[i];
    const voter = g.players.find((p) => p !== it.by && g.likes[a][p] === undefined);
    e.cmd(voter, { t: 'like', a, i });
    assert.equal(g.likes[a][voter], i);
  };
  like(0, 1);
  like(0, 2);
  like(0, 3);
  like(1, 2);
  e.cmd(ids[0], { t: 'next' });
  const best = pub(e).final.best.map((b) => `${b.a}:${b.i}`);
  assert.deepEqual(best, ['0:1', '1:2', '0:2']);
});
