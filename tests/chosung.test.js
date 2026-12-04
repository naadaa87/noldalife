// G07 초성 퀴즈 규칙 테스트
import test from 'node:test';
import assert from 'node:assert/strict';
import { Engine } from '../src/engine.js';
import { QUIZ_BANK } from '../src/content/quiz-bank.js';
import { CHOSUNG_BANK, CHOSUNG_TOPICS } from '../src/content/chosung-bank.js';
import { chosung, choKey, normAnswer, hintUnits, tilesOf, checkAnswer } from '../src/games/chosung-check.js';
import { prepItem, pointsFor, teamPointsFor, CS_TIME, TRY_GAP } from '../src/games/chosung.js';
import { isBad, looksPersonal } from '../src/lib/filter.js';

function seeded(seed = 7) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const NAMES = ['민지', '준호', '서연', '도윤', '하린', '지우'];

function room(n = 4, seed = 7) {
  const clock = { t: 9_000_000 };
  const e = new Engine(null, { now: () => clock.t, rand: seeded(seed), bank: QUIZ_BANK, timing: 1 });
  e.claim({ code: '7777' });
  const ids = [];
  for (let i = 0; i < n; i++) ids.push(e.hello({ did: `cs-dev-${i}-xxxx`, nick: NAMES[i], av: i }).pid);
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
const Q = (e) => G(e).qs[G(e).i];

test('문항 1,500개: 주제 10개 × 150, 한글과 띄어쓰기만, 주제 안에서 겹치지 않고 금칙어 없음', () => {
  assert.equal(CHOSUNG_TOPICS.length, 10);
  assert.equal(CHOSUNG_BANK.length, 1500);
  for (const t of CHOSUNG_TOPICS) {
    const list = CHOSUNG_BANK.filter((x) => x.t === t.id);
    assert.equal(list.length, 150, t.id);
    const seen = new Set();
    for (const x of list) {
      for (const v of [x.a, ...x.alts]) {
        assert.match(v, /^[가-힣]+( [가-힣]+)*$/, v);
        assert.ok(!seen.has(normAnswer(v)), `${t.id} 겹침: ${v}`);
        seen.add(normAnswer(v));
        assert.ok(!isBad(v) && !looksPersonal(v), v);
      }
      assert.ok(normAnswer(x.a).length >= 2, x.a);
      assert.equal(checkAnswer(x.a), '', x.a);
    }
  }
  assert.equal(new Set(CHOSUNG_BANK.map((x) => x.id)).size, 1500);
});

test('초성 뽑기·답 맞추기: 띄어쓰기·문장부호는 보지 않고, 긴 속담은 낱말씩 힌트', () => {
  assert.equal(chosung('떡볶이'), 'ㄸㅂㅇ');
  assert.equal(chosung('산 넘어 산'), 'ㅅ ㄴㅇ ㅅ');
  assert.equal(choKey('놀다 파티룸!'), 'ㄴㄷㅍㅌㄹ');
  assert.equal(normAnswer(' 가는 말이, 고와야 오는 말이 곱다. '), normAnswer('가는말이고와야오는말이곱다'));
  assert.deepEqual(hintUnits('떡볶이'), [[0], [1], [2]]);
  assert.deepEqual(hintUnits('산 넘어 산'), [[0], [1], [2], [3]]);
  const u = hintUnits('가는 말이 고와야 오는 말이 곱다');
  assert.equal(u.length, 6);
  assert.deepEqual(u[0], [0, 1]);
  const tiles = tilesOf('산 넘어 산', new Set([1]));
  assert.deepEqual(tiles, [[{ c: 'ㅅ', s: '' }], [{ c: 'ㄴ', s: '넘' }, { c: 'ㅇ', s: '' }], [{ c: 'ㅅ', s: '' }]]);
  assert.equal(checkAnswer(''), '정답을 입력해 주세요.');
});

test('같은 주제에서 초성이 같은 답과 다른 표기는 모두 정답', () => {
  const rand = seeded(3);
  const giraffe = CHOSUNG_BANK.find((x) => x.t === 'animal' && x.a === '기린');
  const q = prepItem(giraffe, rand);
  assert.ok(q.also.includes('고래'));
  assert.ok(q.ok.includes(normAnswer('고래')) && q.ok.includes(normAnswer('기린')));
  const jj = prepItem(
    CHOSUNG_BANK.find((x) => x.a === '짜장면'),
    rand,
  );
  assert.ok(jj.ok.includes(normAnswer('자장면')));
  assert.ok(q.maxHints === 1 && jj.maxHints === 2, '두 글자는 힌트 1개, 세 글자는 2개');
  const pv = prepItem(
    CHOSUNG_BANK.find((x) => x.a === '가는 말이 고와야 오는 말이 곱다'),
    rand,
  );
  assert.equal(pv.maxHints, 3);
});

test('점수: 1등 300·2등 200·3등 150·이후 100, 힌트 하나에 −50(최소 50), 팀전 300', () => {
  assert.deepEqual([0, 1, 2, 3, 7].map((r) => pointsFor(r, 0)), [300, 200, 150, 100, 100]);
  assert.deepEqual([0, 1, 2, 3].map((r) => pointsFor(r, 1)), [250, 150, 100, 50]);
  assert.equal(pointsFor(3, 3), 50);
  assert.equal(pointsFor(0, 3), 150);
  assert.deepEqual([0, 1, 2, 3].map(teamPointsFor), [300, 250, 200, 150]);
});

test('폰 대결: 초성만 공개, 틀리면 이유(초성이 다름/목록에 없음), 맞힌 순서대로 점수, 모두 맞히면 바로 공개', () => {
  const { e, ids, skip, wait } = room(4);
  e.cmd(ids[0], { t: 'start', game: 'chosung', opts: { topic: 'food', count: 5 } });
  assert.equal(G(e).phase, 'intro');
  skip();
  assert.equal(G(e).phase, 'q');
  const q = Q(e);
  const p = pub(e);
  const s = JSON.stringify(p);
  assert.ok(!s.includes(q.a), '문제 중 공개 상태에 정답 없음');
  assert.ok(p.q.words.flat().every((t) => t.s === ''), '처음에는 글자가 하나도 안 열림');
  assert.equal(p.q.words.flat().map((t) => t.c).join(''), choKey(q.a));
  for (const pid of ids) assert.equal(me(e, pid).answer, null);
  // 초성이 다른 답 → 'cho', 연달아 내면 막힘
  e.cmd(ids[1], { t: 'try', v: '하하하하하하' });
  assert.equal(me(e, ids[1]).wrong, 1);
  assert.equal(me(e, ids[1]).why, 'cho');
  e.cmd(ids[1], { t: 'try', v: q.a });
  assert.equal(me(e, ids[1]).done, null, '너무 빨리 다시 내면 받지 않음');
  wait(TRY_GAP);
  // 정답(띄어쓰기 섞어서)
  e.cmd(ids[2], { t: 'try', v: ` ${q.a.split('').join(' ')} ` });
  assert.equal(me(e, ids[2]).done, 0);
  assert.equal(me(e, ids[2]).pts, 300);
  wait(500);
  e.cmd(ids[1], { t: 'try', v: q.a });
  assert.equal(me(e, ids[1]).done, 1);
  assert.equal(me(e, ids[1]).pts, 200);
  assert.deepEqual(
    pub(e).hit.map((h) => h.pts),
    [300, 200],
  );
  e.cmd(ids[0], { t: 'try', v: q.a });
  assert.equal(G(e).phase, 'q');
  e.cmd(ids[3], { t: 'try', v: q.a });
  assert.equal(G(e).phase, 'reveal', '모두 맞히면 바로 공개');
  const r = pub(e);
  assert.equal(r.q.a, q.a);
  assert.deepEqual(
    r.hit.map((h) => h.pts),
    [300, 200, 150, 100],
  );
  assert.equal(r.board[0].pid, ids[2]);
  assert.equal(me(e, ids[2]).score, 300);
});

test('10초마다 힌트가 한 칸씩 열리고, 힌트가 열린 뒤 맞히면 50점씩 깎임', () => {
  const { e, ids, skip, clock } = room(3);
  e.cmd(ids[0], { t: 'start', game: 'chosung', opts: { topic: 'proverb', count: 5 } });
  skip();
  const q = Q(e);
  assert.equal(q.maxHints, 3);
  assert.equal(pub(e).hintAt, G(e).qStart + CS_TIME.hint);
  skip();
  assert.equal(G(e).hints, 1);
  const open1 = pub(e).q.words.flat().filter((t) => t.s).length;
  assert.ok(open1 >= 1, '힌트 하나에 낱말 하나');
  skip();
  skip();
  assert.equal(G(e).hints, 3);
  assert.equal(pub(e).hintAt, 0, '힌트는 최대 3개');
  assert.ok(pub(e).q.words.flat().some((t) => !t.s), '정답 전체를 다 열지는 않음');
  e.cmd(ids[1], { t: 'try', v: q.a });
  assert.equal(me(e, ids[1]).pts, 150, '1등이지만 힌트 3개 → 150');
  // 시간이 끝나면 공개
  assert.equal(e.s.deadline, G(e).endsAt);
  clock.t = G(e).endsAt;
  e.tick();
  assert.equal(G(e).phase, 'reveal');
});

test('진행자 인정: 초성은 맞는데 목록에 없던 답을 인정하면 그때 시각으로 순위·점수를 다시 매김', () => {
  const { e, ids, skip, wait } = room(3);
  e.cmd(ids[0], { t: 'start', game: 'chosung', opts: { topic: 'food', count: 5 } });
  skip();
  const q = Q(e);
  // 초성은 같지만 목록에 없는 말을 지어낸다(각 글자를 같은 초성의 다른 글자로)
  const fake = Array.from(q.a.replace(/ /g, ''))
    .map((ch) => {
      const c = ch.charCodeAt(0) - 0xac00;
      const base = 0xac00 + Math.floor(c / 588) * 588;
      return String.fromCharCode(base + ((c % 588) + 28 * 3) % 588);
    })
    .join('');
  assert.equal(choKey(fake), choKey(q.a));
  e.cmd(ids[1], { t: 'try', v: fake });
  assert.equal(me(e, ids[1]).why, 'miss');
  wait(3000);
  e.cmd(ids[2], { t: 'try', v: q.a });
  assert.equal(me(e, ids[2]).pts, 300);
  e.cmd(ids[0], { t: 'next' });
  assert.equal(G(e).phase, 'reveal');
  const near = pub(e).near;
  assert.equal(near.length, 1);
  assert.equal(near[0].v, fake);
  assert.equal(e.cmd(ids[1], { t: 'ok', n: near[0].n }) === true, false);
  assert.equal(G(e).okd.length, 0, '진행자(방장)만 인정할 수 있음');
  e.cmd(ids[0], { t: 'ok', n: near[0].n });
  const hit = pub(e).hit;
  assert.deepEqual(
    hit.map((h) => [h.pid, h.pts]),
    [
      [ids[1], 300],
      [ids[2], 200],
    ],
  );
  assert.equal(me(e, ids[1]).score, 300);
  assert.equal(me(e, ids[2]).score, 200);
  assert.deepEqual(pub(e).okd, [fake]);
  assert.equal(pub(e).near.length, 0);
});

test('TV 팀전: 방장은 진행자(정답이 보임), 팀원 폰과 TV에는 정답 없음, 누른 팀에 300점(힌트 하나에 −50), 공개 중에 고칠 수 있음', () => {
  const { e, ids, skip } = room(5);
  e.cmd(ids[0], { t: 'start', game: 'chosung', opts: { topic: 'animal', mode: 'team', teams: 2, count: 5 } });
  const g = G(e);
  assert.ok(!g.players.includes(ids[0]));
  assert.equal(g.teams.length, 2);
  assert.deepEqual(
    g.teams.map((t) => t.members.length).sort(),
    [2, 2],
  );
  skip();
  const q = Q(e);
  assert.equal(me(e, ids[0]).answer, q.a);
  assert.equal(me(e, ids[0]).judge, true);
  for (const pid of ids.slice(1)) {
    assert.equal(me(e, pid).answer, null);
    assert.ok(me(e, pid).team === 0 || me(e, pid).team === 1);
  }
  assert.ok(!JSON.stringify(pub(e)).includes(`"${q.a}"`));
  assert.equal(e.cmd(ids[1], { t: 'win', team: 0 }) === true, false);
  assert.equal(G(e).phase, 'q', '진행자만 팀을 고를 수 있음');
  skip(); // 힌트 하나
  e.cmd(ids[0], { t: 'win', team: 1 });
  assert.equal(G(e).phase, 'reveal');
  assert.equal(pub(e).winPts, 250);
  assert.equal(G(e).teams[1].score, 250);
  e.cmd(ids[0], { t: 'win', team: 0 });
  assert.equal(G(e).teams[1].score, 0);
  assert.equal(G(e).teams[0].score, 250);
  // 나머지 문제는 아무도 못 맞힘으로 넘기고 끝까지
  for (let k = 0; k < 40 && e.s.phase === 'game'; k++) e.cmd(ids[0], { t: 'next' });
  assert.equal(e.s.phase, 'result');
  const L = e.s.last;
  const winTeam = L.summary.teams.find((t) => t.rank === 1);
  assert.equal(winTeam.name, '빨강팀');
  assert.equal(winTeam.score, 250);
  for (const m of winTeam.members) assert.equal(L.gain[m.pid], 10);
  assert.equal(L.gain[ids[0]], 3, '진행자는 참여 3P');
  assert.equal(L.ranking.length, 4);
  assert.equal(L.summary.items.length, 5);
});

test('늦게 온 사람: 폰 대결은 다음 문제부터, 팀전은 사람이 적은 팀으로', () => {
  const { e, ids, skip } = room(3);
  e.cmd(ids[0], { t: 'start', game: 'chosung', opts: { count: 5 } });
  skip();
  const late = e.hello({ did: 'cs-late-xxxx', nick: '늦은이', av: 9 }).pid;
  assert.ok(G(e).pending.includes(late));
  assert.equal(me(e, late).pending, true);
  e.cmd(late, { t: 'try', v: Q(e).a });
  assert.equal(G(e).hit.length, 0);
  e.cmd(ids[0], { t: 'next' });
  e.cmd(ids[0], { t: 'next' });
  assert.ok(G(e).players.includes(late));

  const r2 = room(4, 11);
  r2.e.cmd(r2.ids[0], { t: 'start', game: 'chosung', opts: { mode: 'team', teams: 3, count: 5 } });
  const sizes = () => G(r2.e).teams.map((t) => t.members.length);
  assert.deepEqual(sizes().slice().sort(), [1, 1, 1]);
  const l2 = r2.e.hello({ did: 'cs-late2-xxxx', nick: '늦은이', av: 9 }).pid;
  assert.ok(G(r2.e).teams.some((t) => t.members.includes(l2)));
  assert.deepEqual(sizes().slice().sort(), [1, 1, 2]);
});

test('끝내기: 공개한 문제가 없으면 취소, 있으면 거기까지 결과. 같은 방에서는 문제가 겹치지 않음', () => {
  const { e, ids, skip } = room(2);
  e.cmd(ids[0], { t: 'start', game: 'chosung', opts: { topic: 'job', count: 5 } });
  skip();
  e.cmd(ids[0], { t: 'end' });
  assert.equal(e.s.phase, 'lobby');
  e.cmd(ids[0], { t: 'start', game: 'chosung', opts: { topic: 'job', count: 5 } });
  const first = G(e).qs.map((q) => q.id);
  skip();
  e.cmd(ids[1], { t: 'try', v: Q(e).a });
  e.cmd(ids[0], { t: 'next' });
  e.cmd(ids[0], { t: 'end' });
  assert.equal(e.s.phase, 'result');
  assert.equal(e.s.last.summary.played, 1);
  assert.equal(e.s.last.ranking[0].pid, ids[1]);
  assert.equal(e.s.last.summary.items[0].first.pid, ids[1]);
  e.cmd(ids[0], { t: 'start', game: 'chosung', opts: { topic: 'job', count: 15 } });
  const second = G(e).qs.map((q) => q.id);
  assert.ok(second.every((id) => !first.includes(id)), '방금 나온 문제는 다시 안 나옴');
});
