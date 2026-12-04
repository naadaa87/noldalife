// G05 라이어 게임 규칙 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine.js';
import { QUIZ_BANK } from '../src/content/quiz-bank.js';
import { LIAR_TOPICS, LIAR_WORDS, LIAR_GROUPS, wordsOf } from '../src/content/liar-bank.js';
import { normalizeLiarOpts, autoLiars, autoLaps, pickTop, LIAR_TIME, GUESS_N } from '../src/games/liar.js';
import { checkHint, hasWord } from '../src/games/liar-check.js';
import { isBad, looksPersonal } from '../src/lib/filter.js';

function seeded(seed = 11) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NAMES = ['민지', '준호', '서연', '도윤', '하린', '지우', '태오', '나래', '가온', '다솜', '라온', '마루', '보리', '새봄', '아라'];

function room(n = 5, seed = 11) {
  const clock = { t: 9_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(seed), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '5555' });
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(e.hello({ did: `liar-dev-${i}-xxxx`, nick: NAMES[i], av: i }).pid);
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

// 제시어 확인 → 설명을 모두 마치고 투표 단계까지
function toVote(e, host) {
  const g = G(e);
  for (const p of g.players.concat(g.audience)) e.cmd(p, { t: 'seen' });
  assert.equal(G(e).phase, 'talk');
  let guard = 0;
  while (G(e).phase === 'talk' && guard++ < 40) e.cmd(G(e).speaker, { t: 'said', v: '자주 볼 수 있어요' });
  assert.equal(G(e).phase, 'discuss');
  e.cmd(host, { t: 'next' });
  assert.equal(G(e).phase, 'vote');
}

// 모두 target 을 지목(자기 자신이면 다른 사람)
function voteAll(e, target) {
  const g = G(e);
  for (const p of g.players) {
    const to = p === target ? g.players.find((x) => x !== p) : target;
    e.cmd(p, { t: 'vote', v: [to] });
  }
}

test('제시어: 주제 30개 × 30개 = 900개, 주제 안에서 겹치지 않고 금칙어 없음', () => {
  assert.equal(LIAR_TOPICS.length, 30);
  assert.equal(LIAR_WORDS.length, 900);
  assert.equal(new Set(LIAR_WORDS.map((w) => w.id)).size, 900);
  const groups = new Set(LIAR_GROUPS.map((x) => x.id));
  for (const t of LIAR_TOPICS) {
    assert.ok(groups.has(t.group), t.id);
    const ws = wordsOf(t.id).map((w) => w.word);
    assert.equal(ws.length, 30, t.id);
    assert.equal(new Set(ws).size, 30, t.id);
    for (const w of ws) {
      assert.ok(!isBad(w) && !looksPersonal(w), w);
      assert.ok(Array.from(w).length <= 14, w);
    }
  }
  assert.ok(!LIAR_WORDS.some((w) => /소주|맥주|와인|막걸리|칵테일/.test(w.word)));
});

test('설정 정리, 인원별 라이어 수·설명 바퀴, 득표 경계 처리', () => {
  assert.deepEqual(normalizeLiarOpts({}), { topic: 'mix', mode: 'basic', say: 'voice', liars: 'auto', laps: 'auto', rounds: 1 });
  assert.deepEqual(normalizeLiarOpts({ topic: 'fruit', mode: 'fool', say: 'text', liars: '2', laps: 1, rounds: 3 }), {
    topic: 'fruit',
    mode: 'fool',
    say: 'text',
    liars: 2,
    laps: 1,
    rounds: 3,
  });
  assert.equal(normalizeLiarOpts({ topic: 'nope', rounds: 9 }).topic, 'mix');
  assert.deepEqual([autoLiars(4), autoLiars(8), autoLiars(9), autoLiars(12)], [1, 1, 2, 2]);
  assert.deepEqual([autoLaps(4), autoLaps(6), autoLaps(7)], [2, 2, 1]);
  const L = (arr) => arr.map(([pid, n]) => ({ pid, n }));
  assert.deepEqual(pickTop(L([['a', 3], ['b', 1]]), 1), { sure: ['a'], tied: [], slots: 0 });
  assert.deepEqual(pickTop(L([['a', 2], ['b', 2], ['c', 1]]), 1), { sure: [], tied: ['a', 'b'], slots: 1 });
  assert.deepEqual(pickTop(L([['a', 3], ['b', 2], ['c', 2]]), 2), { sure: ['a'], tied: ['b', 'c'], slots: 1 });
  assert.deepEqual(pickTop(L([['a', 2]]), 2), { sure: ['a'], tied: [], slots: 0 });
  assert.deepEqual(pickTop([], 1), { sure: [], tied: [], slots: 0 });
  assert.match(checkHint(''), /한 줄/);
  assert.match(checkHint('가'.repeat(31)), /30자/);
  assert.ok(hasWord('맛있는 김 밥!', '김밥'));
  assert.ok(!hasWord('맛있는 음식', '김밥'));
});

test('기본 한 판: 라이어 폰에는 주제만, 공개 상태에는 제시어·라이어가 없고, 잡히면 시민 +1', () => {
  const { e, ids } = room(5);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: { topic: 'street' } });
  const g = G(e);
  assert.equal(g.phase, 'word');
  assert.equal(g.liars.length, 1);
  assert.equal(g.laps, 2);
  const liar = g.liars[0];
  const cit = ids.filter((p) => p !== liar);
  assert.deepEqual([me(e, liar).liar, me(e, liar).word], [true, null]);
  for (const p of cit) assert.equal(me(e, p).word, g.word);
  assert.ok(wordsOf('street').some((w) => w.word === g.word));
  const leak = () => {
    const s = JSON.stringify(pub(e));
    assert.ok(!s.includes(`"${g.word}"`) && !s.includes('"liars"') && !s.includes('"word":') && !s.includes('"fool":'), G(e).phase);
  };
  leak();
  // 남의 차례에는 넘길 수 없다
  e.cmd(ids[0], { t: 'seen' });
  for (const p of ids) e.cmd(p, { t: 'seen' });
  assert.equal(G(e).phase, 'talk');
  const first = G(e).speaker;
  e.cmd(ids.find((p) => p !== first), { t: 'said' });
  assert.equal(G(e).speaker, first);
  let turns = 0;
  while (G(e).phase === 'talk') {
    leak();
    e.cmd(G(e).speaker, { t: 'said' });
    turns += 1;
  }
  assert.equal(turns, 10);
  assert.equal(G(e).phase, 'discuss');
  e.cmd(ids[0], { t: 'next' });
  leak();
  // 자기 자신은 지목할 수 없다
  assert.equal(e.cmd(liar, { t: 'vote', v: [liar] }), undefined);
  assert.deepEqual(G(e).votes[liar] || [], []);
  voteAll(e, liar);
  assert.equal(G(e).phase, 'accuse');
  assert.deepEqual(pub(e).accused, [{ pid: liar, liar: true }]);
  e.cmd(ids[0], { t: 'next' });
  assert.equal(G(e).phase, 'guess');
  const opts = pub(e).guess.options;
  assert.equal(opts.length, GUESS_N);
  assert.ok(opts.includes(g.word));
  assert.ok(me(e, liar).guessing && !me(e, cit[0]).guessing);
  e.cmd(cit[0], { t: 'guess', v: 0 });
  assert.equal(G(e).phase, 'guess');
  const wrong = opts.findIndex((w) => w !== g.word);
  e.cmd(liar, { t: 'guess', v: wrong });
  assert.equal(G(e).phase, 'result');
  const R = pub(e).result;
  assert.equal(R.win, 'citizens');
  assert.equal(R.word, g.word);
  assert.deepEqual(R.liars, [{ pid: liar, result: 'caught', guess: opts[wrong] }]);
  for (const p of cit) assert.equal(R.gain[p], 1);
  assert.equal(me(e, liar).res.result, 'caught');
  e.cmd(ids[0], { t: 'next' });
  assert.equal(e.s.phase, 'result');
  const last = e.s.last;
  assert.equal(last.game, 'liar');
  for (const p of cit) assert.deepEqual([last.ranking.find((r) => r.pid === p).rank, last.gain[p]], [1, 10]);
  assert.equal(last.gain[liar], 3, '진 라이어는 0점이라 참여 3P');
  assert.equal(last.summary.recap[0].win, 'citizens');
});

test('역전: 지목된 라이어가 제시어를 맞히면 라이어 +3, 시민은 참여 포인트', () => {
  const { e, ids } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: { topic: 'fruit' } });
  const liar = G(e).liars[0];
  toVote(e, ids[0]);
  voteAll(e, liar);
  e.cmd(ids[0], { t: 'next' });
  const right = pub(e).guess.options.indexOf(G(e).word);
  e.cmd(liar, { t: 'guess', v: right });
  assert.equal(pub(e).result.win, 'liars');
  assert.equal(pub(e).result.liars[0].result, 'reverse');
  assert.equal(pub(e).result.gain[liar], 3);
  e.cmd(ids[0], { t: 'next' });
  assert.equal(e.s.last.gain[liar], 10);
  for (const p of ids.filter((x) => x !== liar)) assert.equal(e.s.last.gain[p], 3);
});

test('엉뚱한 사람을 지목하면 라이어가 살아남는다(맞히기 단계 없이 결과로)', () => {
  const { e, ids } = room(5);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: {} });
  const liar = G(e).liars[0];
  const innocent = ids.find((p) => p !== liar);
  toVote(e, ids[0]);
  voteAll(e, innocent);
  assert.deepEqual(pub(e).accused, [{ pid: innocent, liar: false }]);
  e.cmd(ids[0], { t: 'next' });
  assert.equal(G(e).phase, 'result');
  assert.equal(pub(e).result.liars[0].result, 'escape');
  assert.equal(pub(e).result.gain[liar], 3);
});

test('동점이면 결선 투표, 결선도 동점이면 아무도 지목하지 않는다', () => {
  const { e, ids } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: {} });
  toVote(e, ids[0]);
  const [a, b, c, d] = ids;
  // a·b 가 2표씩
  e.cmd(a, { t: 'vote', v: [b] });
  e.cmd(b, { t: 'vote', v: [a] });
  e.cmd(c, { t: 'vote', v: [a] });
  e.cmd(d, { t: 'vote', v: [b] });
  assert.equal(G(e).phase, 'runoff');
  assert.deepEqual(pub(e).runoff.cands.sort(), [a, b].sort());
  assert.equal(me(e, a).need, 1);
  // 후보가 아닌 사람은 고를 수 없다
  e.cmd(c, { t: 'vote', v: [d] });
  assert.equal((G(e).runoff.votes[c] || []).length, 0);
  e.cmd(a, { t: 'vote', v: [b] });
  e.cmd(b, { t: 'vote', v: [a] });
  e.cmd(c, { t: 'vote', v: [a] });
  e.cmd(d, { t: 'vote', v: [b] });
  assert.equal(G(e).phase, 'accuse');
  assert.deepEqual(pub(e).accused, []);
  assert.ok(pub(e).runoff.stillTied);
  e.cmd(a, { t: 'next' });
  assert.equal(pub(e).result.win, 'liars');
});

test('바보 라이어: 라이어도 같은 주제의 다른 제시어를 시민과 같은 모양으로 받는다', () => {
  const { e, ids } = room(5, 3);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: { mode: 'fool', topic: 'animal' } });
  const g = G(e);
  const liar = g.liars[0];
  const L = me(e, liar);
  const C = me(e, ids.find((p) => p !== liar));
  assert.deepEqual(Object.keys(L).sort(), Object.keys(C).sort());
  assert.ok(!('liar' in L));
  assert.notEqual(L.word, C.word);
  assert.ok(wordsOf('animal').some((w) => w.word === L.word));
  toVote(e, ids[0]);
  voteAll(e, liar);
  e.cmd(ids[0], { t: 'next' });
  const opts = pub(e).guess.options;
  assert.ok(opts.includes(g.word) && !opts.includes(g.fool));
});

test('9명이면 라이어 2명: 두 명씩 지목하고 라이어마다 따로 결과', () => {
  const { e, ids } = room(9);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: {} });
  const g = G(e);
  assert.equal(g.liars.length, 2);
  assert.equal(g.laps, 1);
  const [l1, l2] = g.liars;
  toVote(e, ids[0]);
  assert.equal(me(e, ids[0]).need, 2);
  // 모두 l1 과 (l1 이 아닌) 다른 시민 한 명을 지목 → l1 은 잡히고 l2 는 살아남는다
  const cit = ids.filter((p) => !g.liars.includes(p));
  for (const p of ids) {
    const picks = p === l1 ? [cit[0], cit[1]] : [l1, p === cit[0] ? cit[1] : cit[0]];
    e.cmd(p, { t: 'vote', v: [...picks, picks[0]] });
  }
  assert.equal(G(e).phase, 'accuse');
  assert.deepEqual(pub(e).accused.map((x) => x.liar).sort(), [false, true]);
  e.cmd(ids[0], { t: 'next' });
  assert.deepEqual(G(e).guessers, [l1]);
  e.cmd(l1, { t: 'guess', v: pub(e).guess.options.findIndex((w) => w !== g.word) });
  const R = pub(e).result;
  assert.equal(R.win, 'split');
  assert.deepEqual(R.liars.map((x) => x.result), ['caught', 'escape']);
  assert.equal(R.gain[l2], 3);
  assert.equal(R.gain[cit[2]], 1);
});

test('13명이면 12명이 설명하고 나머지는 관객: 관객은 제시어를 보고 라이어를 예측한다', () => {
  const { e, ids } = room(13);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: {} });
  const g = G(e);
  assert.equal(g.players.length, 12);
  assert.equal(g.audience.length, 1);
  const fan = g.audience[0];
  assert.ok(!g.order.includes(fan));
  assert.deepEqual([me(e, fan).role, me(e, fan).word], ['audience', g.word]);
  toVote(e, ids[0]);
  assert.equal(me(e, fan).need, 2);
  const [l1, l2] = g.liars;
  for (const p of g.players) e.cmd(p, { t: 'vote', v: g.players.filter((x) => x !== p && !g.liars.includes(x)).slice(0, 2) });
  // 관객이 아직 안 골랐으면 투표가 닫히지 않는다
  assert.equal(G(e).phase, 'vote');
  e.cmd(fan, { t: 'vote', v: [l1, g.players.find((x) => !g.liars.includes(x))] });
  assert.equal(G(e).phase, 'accuse');
  e.cmd(ids[0], { t: 'next' });
  assert.equal(G(e).phase, 'result');
  assert.equal(pub(e).result.gain[fan], 1);
  assert.equal(pub(e).result.preds[0].hits, 1);
  assert.equal(pub(e).result.gain[l2], 3);
});

test('글로 설명: 제시어를 그대로 쓰면 막고, 시간이 지나면 빈칸으로 넘어간다', () => {
  const { e, ids, skip } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: { say: 'text', topic: 'fruit', laps: 1 } });
  const g = G(e);
  for (const p of ids) e.cmd(p, { t: 'seen' });
  const notes = () => e.takeNotes().map((n) => n.msg).join('|');
  e.takeNotes();
  let sp = G(e).speaker;
  if (g.liars.includes(sp)) {
    e.cmd(sp, { t: 'said', v: `${g.word} 맞죠?` });
    assert.equal(G(e).said.length, 1, '라이어는 제시어를 몰라서 막지 않는다');
  } else {
    e.cmd(sp, { t: 'said', v: `${g.word} 좋아요` });
    assert.match(notes(), /그대로 쓰면 안/);
    assert.equal(G(e).speaker, sp);
    e.cmd(sp, { t: 'said', v: '' });
    assert.match(notes(), /한 줄/);
    e.cmd(sp, { t: 'said', v: '여름에 많이 먹어요' });
  }
  sp = G(e).speaker;
  assert.equal(e.s.deadline - 9_000_000 >= LIAR_TIME.turnText - 1, true);
  skip();
  const last = G(e).said[G(e).said.length - 1];
  assert.deepEqual([last.pid, last.miss], [sp, true]);
  assert.equal(pub(e).said.length, 2);
  while (G(e).phase === 'talk') e.cmd(G(e).speaker, { t: 'said', v: '동그래요' });
  assert.equal(G(e).phase, 'discuss');
});

test('여러 라운드: 주제와 라이어가 겹치지 않게 돌아가고, 라운드 점수가 쌓인다', () => {
  const { e, ids } = room(4, 7);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: { rounds: 3 } });
  const topics = [];
  const liars = [];
  for (let r = 0; r < 3; r++) {
    const g = G(e);
    assert.equal(g.round, r);
    topics.push(g.topic);
    liars.push(g.liars[0]);
    toVote(e, ids[0]);
    voteAll(e, g.liars[0]);
    e.cmd(ids[0], { t: 'next' });
    e.cmd(g.liars[0], { t: 'guess', v: pub(e).guess.options.findIndex((w) => w !== g.word) });
    assert.equal(G(e).phase, 'result');
    e.cmd(ids[0], { t: 'next' });
  }
  assert.equal(new Set(topics).size, 3);
  assert.equal(new Set(liars).size, 3);
  assert.equal(e.s.phase, 'result');
  assert.equal(e.s.last.summary.rounds, 3);
  const top = e.s.last.ranking[0];
  assert.equal(top.score, 3);
  const never = ids.find((p) => !liars.includes(p));
  assert.equal(e.s.last.ranking.find((r) => r.pid === never).score, 3);
});

test('방장만 설명을 건너뛸 수 있고, 늦게 온 사람은 관객으로 들어온다', () => {
  const { e, ids } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: {} });
  for (const p of ids) e.cmd(p, { t: 'seen' });
  e.cmd(ids[1], { t: 'skip' });
  assert.equal(G(e).phase, 'talk');
  const late = e.hello({ did: 'liar-late-xxxx', nick: '늦은이', av: 3 }).pid;
  assert.ok(G(e).audience.includes(late));
  assert.equal(me(e, late).role, 'audience');
  e.cmd(ids[0], { t: 'skip' });
  assert.equal(G(e).phase, 'discuss');
});

test('라이어가 나가면 첫 라운드는 취소, 시민이 나가 3명 아래가 되면 마감', () => {
  {
    const { e, ids } = room(5);
    e.cmd(ids[0], { t: 'start', game: 'liar', opts: {} });
    const liar = G(e).liars.find((p) => p !== ids[0]) || null;
    if (liar) {
      e.kick(liar);
      assert.equal(e.s.phase, 'lobby');
      assert.ok(e.takeNotes().some((n) => /라이어가 방을 나가/.test(n.msg)));
    }
  }
  {
    const { e, ids } = room(4);
    e.cmd(ids[0], { t: 'start', game: 'liar', opts: {} });
    const cit = ids.filter((p) => !G(e).liars.includes(p) && p !== ids[0]);
    e.kick(cit[0]);
    assert.equal(e.s.phase, 'game');
    assert.ok(G(e).gone.includes(cit[0]));
    for (const p of ids) e.cmd(p, { t: 'seen' });
    assert.ok(!G(e).order.filter((p) => p !== cit[0]).includes(cit[0]));
    let guard = 0;
    while (G(e).phase === 'talk' && guard++ < 20) {
      assert.notEqual(G(e).speaker, cit[0]);
      e.cmd(G(e).speaker, { t: 'said' });
    }
    e.kick(cit[1]);
    assert.equal(e.s.phase, 'lobby');
  }
});

test('시간이 지나면 다음 단계로: 제시어 확인 → 설명 → 토론 → 투표 → 결과까지 자동 진행', () => {
  const { e, ids, skip } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'liar', opts: { laps: 1 } });
  const seen = [];
  let guard = 0;
  while (e.s.phase === 'game' && guard++ < 40) {
    const p = G(e).phase;
    if (seen[seen.length - 1] !== p) seen.push(p);
    skip();
  }
  assert.deepEqual(seen, ['word', 'talk', 'discuss', 'vote', 'accuse', 'result']);
  assert.equal(e.s.last.summary.recap[0].win, 'liars');
});
