// G08 몸으로 말해요 규칙 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine.js';
import { QUIZ_BANK } from '../src/content/quiz-bank.js';
import { GESTURE_BANK, GESTURE_LEVELS } from '../src/content/gesture-bank.js';
import { normalizeGsOpts, autoTeams, PASS_MAX, GS_TIME } from '../src/games/gesture.js';
import { isBad, looksPersonal } from '../src/lib/filter.js';

function seeded(seed = 5) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NAMES = ['민지', '준호', '서연', '도윤', '하린', '지우', '태오', '나래', '가온'];

function room(n = 6, seed = 5) {
  const clock = { t: 12_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(seed), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '8888' });
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(e.hello({ did: `gs-dev-${i}-xxxx`, nick: NAMES[i], av: i }).pid);
  const skip = () => {
    if (!e.s.deadline) return false;
    clock.t = e.s.deadline;
    return e.tick();
  };
  const wait = (ms) => {
    clock.t += ms;
  };
  return { e, clock, ids, skip, wait };
}

const G = (e) => e.s.game;
const pub = (e) => e.publicState().game;
const me = (e, pid) => e.privateState(pid).game;

test('제시어 1,000개: 쉬움·보통·어려움·키즈 250개씩, 한글과 띄어쓰기만, 겹치지 않고 금칙어 없음', () => {
  assert.equal(GESTURE_LEVELS.length, 4);
  assert.equal(GESTURE_BANK.length, 1000);
  for (const l of GESTURE_LEVELS) {
    const list = GESTURE_BANK.filter((x) => x.lv === l.id);
    assert.equal(list.length, 250, l.id);
    const seen = new Set();
    for (const x of list) {
      assert.match(x.w, /^[가-힣]+( [가-힣]+)*$/, x.w);
      assert.ok(Array.from(x.w).length <= 20, x.w);
      const n = x.w.replace(/ /g, '');
      assert.ok(!seen.has(n), `${l.id} 겹침: ${x.w}`);
      seen.add(n);
      assert.ok(!isBad(x.w) && !looksPersonal(x.w), x.w);
    }
  }
});

test('설정: 자동 팀 수는 7명까지 2팀, 8명부터 3팀. 기본은 3라운드·90초·섞어서·TV에 보이기', () => {
  assert.equal(autoTeams(4), 2);
  assert.equal(autoTeams(7), 2);
  assert.equal(autoTeams(8), 3);
  assert.deepEqual(normalizeGsOpts({}), { level: 'mix', teams: 'auto', rounds: 3, secs: 90, mode: 'normal', tv: 'show' });
  assert.deepEqual(normalizeGsOpts({ level: 'kids', teams: '3', rounds: 2, secs: 60, mode: 'quiet', tv: 'hide' }), { level: 'kids', teams: 3, rounds: 2, secs: 60, mode: 'quiet', tv: 'hide' });
});

test('한 차례: 설명자 폰에만 제시어, 맞히는 팀에는 안 보내고, 구경하는 팀·TV에는 보임. 정답 +1, 패스는 3번까지', () => {
  const { e, ids, skip, wait } = room(6);
  e.cmd(ids[0], { t: 'start', game: 'gesture', opts: {} });
  const g = G(e);
  assert.deepEqual(
    g.teams.map((t) => t.members.length),
    [3, 3],
  );
  assert.equal(g.phase, 'intro');
  skip();
  assert.equal(g.phase, 'ready');
  const team = g.teams[g.turn];
  const ex = g.explainer;
  assert.ok(team.members.includes(ex));
  const guesser = team.members.find((p) => p !== ex);
  const watcher = g.teams[1 - g.turn].members[0];
  assert.equal(me(e, ex).role, 'explain');
  assert.equal(me(e, guesser).role, 'guess');
  assert.equal(me(e, watcher).role, 'watch');
  assert.equal(me(e, ex).word, null, '준비 중에는 제시어를 안 보여 줌');
  e.cmd(guesser, { t: 'go' });
  assert.equal(g.phase, 'ready', '설명자만 시작할 수 있음');
  e.cmd(ex, { t: 'go' });
  assert.equal(g.phase, 'play');
  const w1 = g.cur;
  assert.equal(me(e, ex).word, w1);
  assert.equal(me(e, guesser).word, null);
  assert.equal(me(e, watcher).word, w1);
  assert.equal(pub(e).word, w1);
  assert.ok(!JSON.stringify(e.privateState(guesser)).includes(w1), '맞히는 팀 폰에는 제시어가 없음');
  e.cmd(guesser, { t: 'ok' });
  assert.equal(team.score, 0, '맞히는 팀원은 정답을 누를 수 없음');
  e.cmd(ex, { t: 'ok' });
  assert.equal(team.score, 1);
  assert.notEqual(g.cur, w1);
  e.cmd(ex, { t: 'ok' });
  assert.equal(team.score, 1, '0.35초 안에 다시 누르면 무시');
  for (let k = 0; k < PASS_MAX; k++) {
    wait(400);
    e.cmd(ex, { t: 'pass' });
  }
  assert.equal(g.pass, PASS_MAX);
  wait(400);
  const before = g.cur;
  e.cmd(ex, { t: 'pass' });
  assert.equal(g.cur, before, '패스는 세 번까지');
  assert.equal(me(e, ex).passLeft, 0);
  // 되돌리기: 방금 패스를 취소하면 그 제시어로 돌아가고, 보던 제시어는 다음에 다시 나옴
  const lastPassed = g.log[g.log.length - 1].w;
  e.cmd(ex, { t: 'undo' });
  assert.equal(g.cur, lastPassed);
  assert.equal(g.pass, PASS_MAX - 1);
  wait(400);
  e.cmd(ex, { t: 'ok' });
  assert.equal(team.score, 2);
  assert.equal(g.cur, before);
  assert.deepEqual(
    pub(e).log.map((x) => x.ok),
    [true, false, false, true],
  );
  // 시간이 끝나면 차례 정리
  skip();
  assert.equal(g.phase, 'end');
  assert.deepEqual(pub(e).last, { team: g.turn, ok: 2, pass: 2, left: before });
  assert.equal(pub(e).nextTeam, g.order[1]);
});

test('TV 숨기기면 공개 상태에 제시어 없음(구경하는 팀은 폰으로 봄)', () => {
  const { e, ids, skip } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'gesture', opts: { tv: 'hide' } });
  skip();
  skip();
  const g = G(e);
  assert.equal(g.phase, 'play');
  assert.equal(pub(e).word, null);
  assert.ok(!JSON.stringify(e.publicState()).includes(`"${g.cur}"`));
  const watcher = g.teams[1 - g.turn].members[0];
  assert.equal(me(e, watcher).word, g.cur);
});

test('라운드마다 설명자를 바꾸고, 끝나면 팀 순위대로 팀원 모두에게 같은 포인트', () => {
  const { e, ids, skip, wait } = room(6, 9);
  e.cmd(ids[0], { t: 'start', game: 'gesture', opts: { rounds: 3 } });
  const g = G(e);
  const seen = g.teams.map(() => []);
  skip();
  for (let k = 0; k < 6; k++) {
    assert.equal(g.phase, 'ready');
    seen[g.turn].push(g.explainer);
    e.cmd(g.explainer, { t: 'go' });
    // 첫 팀은 3개, 둘째 팀은 1개씩
    const n = g.turn === g.order[0] ? 3 : 1;
    for (let j = 0; j < n; j++) {
      wait(400);
      e.cmd(g.explainer, { t: 'ok' });
    }
    skip();
    assert.equal(g.phase, 'end');
    skip();
  }
  assert.equal(e.s.phase, 'result');
  for (const s of seen) assert.equal(new Set(s).size, 3, '세 라운드 동안 팀원 세 명이 한 번씩 설명');
  const L = e.s.last;
  const win = L.summary.teams.find((t) => t.rank === 1);
  assert.equal(win.score, 9);
  assert.equal(win.k, g.order[0]);
  for (const m of win.members) assert.equal(L.gain[m.pid], 10);
  const lose = L.summary.teams.find((t) => t.rank === 2);
  for (const m of lose.members) assert.equal(L.gain[m.pid], 7);
  assert.equal(L.summary.turns.length, 6);
  assert.equal(L.summary.best.ok, 3);
  assert.equal(L.ranking.length, 6);
});

test('TV 단독: 혼자 들어와도 두 팀, 팀원이 없는 팀은 방장 폰으로 설명', () => {
  const { e, ids, skip } = room(1);
  e.cmd(ids[0], { t: 'start', game: 'gesture', opts: { teams: 2 } });
  const g = G(e);
  skip();
  // 두 팀 모두 방장이 설명(한 팀은 팀원, 한 팀은 대신)
  for (let k = 0; k < 2; k++) {
    assert.equal(me(e, ids[0]).role, 'explain');
    e.cmd(ids[0], { t: 'go' });
    assert.equal(g.phase, 'play');
    assert.ok(me(e, ids[0]).word);
    skip();
    skip();
  }
  const empty = g.teams.findIndex((t) => !t.members.length);
  assert.ok(empty >= 0);
});

test('늦게 온 사람은 사람이 적은 팀으로, 설명자가 나가면 방장이 대신 누를 수 있음, 끝내기', () => {
  const { e, ids, skip, wait } = room(5, 3);
  e.cmd(ids[0], { t: 'start', game: 'gesture', opts: {} });
  const g = G(e);
  const sizes = () => g.teams.map((t) => t.members.length).sort();
  assert.deepEqual(sizes(), [2, 3]);
  const late = e.hello({ did: 'gs-late-xxxx', nick: '늦은이', av: 9 }).pid;
  assert.deepEqual(sizes(), [3, 3]);
  assert.ok(g.teams.some((t) => t.members.includes(late)));
  // 끝낸 차례가 없으면 취소
  e.cmd(ids[0], { t: 'end' });
  assert.equal(e.s.phase, 'lobby');
  e.cmd(ids[0], { t: 'start', game: 'gesture', opts: {} });
  const g2 = G(e);
  skip();
  // 방장이 아닌 사람이 설명하는 차례를 만든다
  for (let k = 0; k < 4 && (g2.explainer === ids[0] || g2.phase !== 'ready'); k++) {
    skip();
    skip();
    skip();
  }
  const ex = g2.explainer;
  assert.notEqual(ex, ids[0]);
  e.cmd(ex, { t: 'go' });
  e.cmd(ids[0], { t: 'kick', pid: ex });
  assert.equal(g2.explainer, null);
  const team = g2.teams[g2.turn];
  const s0 = team.score;
  wait(400);
  e.cmd(ids[0], { t: 'ok' });
  assert.equal(team.score, s0 + 1, '설명자가 없으면 방장이 대신');
  e.cmd(ids[0], { t: 'end' });
  assert.equal(e.s.phase, 'result');
  assert.ok(e.s.last.summary.turns.length >= 1);
});

test('준비 화면은 20초 뒤 자동으로 시작', () => {
  const { e, ids, skip, clock } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'gesture', opts: { secs: 60 } });
  skip();
  const t0 = clock.t;
  skip();
  assert.equal(G(e).phase, 'play');
  assert.equal(clock.t - t0, GS_TIME.ready);
  assert.equal(G(e).turnTime, 60000);
});
