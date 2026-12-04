// G03 밸런스 게임 — 둘 중 하나를 고르면 TV에 비율과 고른 사람이 함께 나온다.
//
// 기본: 20초 안에 A·B 중 하나. 소수파가 이유를 한마디 하고, 정확히 반반이면 모두 무사통과.
//   끝나면 소수파였던 횟수로 ‘청개구리 순위’를 발표한다. 점수 경쟁이 아니라서 파티 포인트는 모두 참여 포인트.
//   두 명이면 소수파가 생기지 않으니 취향 일치로 바꿔 시작한다.
// 눈치 모드: 내 취향 말고 다수파가 될 것 같은 쪽을 고른다. 다수파에 들면 1점, 반반이면 아무도 점수 없음.
//   점수가 같으면 맞힌 질문에서 더 빨리 고른 사람이 앞선다. 유일하게 점수를 겨루는 방식이라 순위대로 파티 포인트.
// 취향 일치: 둘이면 두 사람의 선택이 같았던 비율(취향 일치율), 셋 이상이면 선택이 가장 많이 겹친 짝(취향 쌍둥이).
//   파티 포인트는 참여 포인트.
// 입실 직후 첫 게임이라 늦게 온 사람도 바로 끼어든다(고르는 중이면 그 질문부터).
import { BALANCE_PACKS, BALANCE_BANK, BALANCE_MIX, balancePackLabel } from '../content/balance-bank.js';
import { cleanText } from '../lib/filter.js';
import { shuffle, scoreRanking, pickFresh } from './kit.js';
import { splitPair, checkPairLine, SIDE_MAX } from './balance-check.js';

export { splitPair, checkPairLine, SIDE_MAX };

export const BAL_TIME = { intro: 4500, choose: 20000, talk: 14000, reveal: 7000, none: 3500, final: 12000 };
export const BAL_COUNTS = [5, 10, 15];
export const BAL_MAX_CUSTOM = 10;
export const BAL_MODES = [
  { id: 'basic', label: '기본', hint: '소수파가 이유를 말하고, 끝나면 소수파였던 횟수로 청개구리 순위를 발표해요. 파티 포인트는 모두 참여 포인트예요.' },
  { id: 'nunchi', label: '눈치 모드', hint: '내 취향 말고 다수파가 될 것 같은 쪽을 골라요. 다수파에 들면 1점, 점수가 같으면 빨리 고른 사람이 앞서요. 순위대로 파티 포인트를 받아요.' },
  { id: 'match', label: '취향 일치', hint: '둘이면 취향 일치율을, 셋 이상이면 선택이 가장 잘 맞는 짝을 찾아 줘요. 커플·소규모 모임에 추천해요.' },
];
const MODE_LABEL = { basic: '기본', nunchi: '눈치 모드', match: '취향 일치' };

export function modeLabel(id) {
  return MODE_LABEL[id] || MODE_LABEL.basic;
}

// 우리끼리 질문: 'A vs B' 줄 목록 → [{ a, b }]. 문제 있는 줄은 빼고 최대 10개.
// ‘한 판 더’ 때는 이미 정리된 { a, b } 가 다시 들어오므로 그것도 받는다.
export function parseCustom(raw) {
  const src = Array.isArray(raw) ? raw : String(raw || '').split(/\r?\n/);
  const out = [];
  for (const x of src) {
    let line = '';
    if (typeof x === 'string') line = cleanText(x, 200);
    else if (x && typeof x === 'object' && typeof x.a === 'string' && typeof x.b === 'string') line = cleanText(`${x.a} vs ${x.b}`, 200);
    if (!line || checkPairLine(line)) continue;
    const [a, b] = splitPair(line);
    if (!out.some((p) => p.a === a && p.b === b)) out.push({ a, b });
    if (out.length >= BAL_MAX_CUSTOM) break;
  }
  return out;
}

export function normalizeBalanceOpts(o = {}) {
  let mode = BAL_MODES.some((m) => m.id === o.mode) ? o.mode : 'basic';
  // 두 명이라 자동으로 바꿨던 판을 ‘한 판 더’ 하면 원래 고른 방식으로 되돌려 다시 판단한다
  if (o.auto === true && mode === 'match') mode = 'basic';
  const pack = BALANCE_PACKS.some((p) => p.id === o.pack) ? o.pack : 'mix';
  const count = BAL_COUNTS.includes(Number(o.count)) ? Number(o.count) : 10;
  return { mode, pack, count, custom: parseCustom(o.custom) };
}

function pickItems(ctx, o) {
  const custom = o.custom.slice(0, o.count).map((p, i) => ({ id: `c${i}`, a: p.a, b: p.b, custom: true }));
  const pool = BALANCE_BANK.filter((x) => (o.pack === 'mix' ? BALANCE_MIX.includes(x.t) : x.t === o.pack));
  const bank = pickFresh(ctx, 'balance', pool, o.count - custom.length).map((x) => ({ id: x.id, a: x.a, b: x.b, custom: false }));
  return shuffle(custom.concat(bank), ctx.rand);
}

function init(g, pid) {
  g.frogs[pid] ??= 0;
  g.scores[pid] ??= 0;
  g.hitTime[pid] ??= 0;
  g.answered[pid] ??= 0;
  g.hist[pid] ??= {};
}

// 두 사람이 같이 답한 질문 수와 같은 선택을 한 수
function pairStat(g, p, q) {
  const A = g.hist[p] || {};
  const B = g.hist[q] || {};
  let common = 0;
  let same = 0;
  for (const k of Object.keys(A)) {
    if (!B[k]) continue;
    common += 1;
    if (A[k] === B[k]) same += 1;
  }
  return { common, same, rate: common ? Math.round((same / common) * 100) : 0 };
}

function answeredPlayers(g) {
  return g.players.filter((pid) => (g.answered[pid] || 0) > 0);
}

// 눈치 순위: 다수파를 맞힌 횟수 → 같으면 맞힌 질문에서 더 빨리 고른 사람
function nunchiRanking(g, players) {
  return scoreRanking(players, g.scores, g.scores, g.hitTime);
}

// 취향 일치 결과. 둘이면 duo, 셋 이상이면 짝 순위(같이 답한 질문이 절반 이상인 짝만).
function matchResult(g) {
  const ps = answeredPlayers(g);
  if (ps.length === 2) {
    const st = pairStat(g, ps[0], ps[1]);
    return { duo: st.common ? { a: ps[0], b: ps[1], ...st } : null, pairs: [], low: null, best: {} };
  }
  const need = Math.max(1, Math.ceil(g.recap.length / 2));
  const pairs = [];
  for (let x = 0; x < ps.length; x++) {
    for (let y = x + 1; y < ps.length; y++) {
      const st = pairStat(g, ps[x], ps[y]);
      if (st.common >= need) pairs.push({ a: ps[x], b: ps[y], ...st });
    }
  }
  pairs.sort((p, q) => q.rate - p.rate || q.common - p.common);
  for (const p of pairs) p.rank = 1 + pairs.filter((x) => x.rate > p.rate).length;
  const best = {};
  for (const p of pairs) {
    if (!best[p.a] || p.rate > best[p.a].rate) best[p.a] = { pid: p.b, rate: p.rate };
    if (!best[p.b] || p.rate > best[p.b].rate) best[p.b] = { pid: p.a, rate: p.rate };
  }
  // 정반대 짝(반전 케미)은 넷 이상일 때만 보여 준다
  const low = ps.length >= 4 && pairs.length > 1 && pairs[pairs.length - 1].rate < pairs[0].rate ? pairs[pairs.length - 1] : null;
  return { duo: null, pairs: pairs.slice(0, 5), low, best };
}

// ── 진행 ──
function startChoose(ctx) {
  const g = ctx.g;
  g.i += 1;
  g.phase = 'choose';
  g.picks = {};
  g.pickAt = {};
  g.result = null;
  g.hold = false;
  g.qStart = ctx.now();
  g.qTime = ctx.timing(BAL_TIME.choose);
  ctx.setDeadline(g.qTime);
}

function reveal(ctx) {
  const g = ctx.g;
  const item = g.items[g.i];
  const mode = g.opts.mode;
  const a = g.players.filter((pid) => g.picks[pid] === 'a');
  const b = g.players.filter((pid) => g.picks[pid] === 'b');
  const total = a.length + b.length;
  let kind = 'split';
  if (!total) kind = 'none';
  else if (!a.length || !b.length) kind = 'all';
  else if (a.length === b.length) kind = 'half';
  const minority = kind === 'split' ? (a.length < b.length ? 'a' : 'b') : null;
  let major = null;
  if (kind === 'split') major = minority === 'a' ? 'b' : 'a';
  else if (kind === 'all') major = a.length ? 'a' : 'b';
  const minorList = minority === 'a' ? a : minority === 'b' ? b : [];
  // 이유를 말할 사람: 소수파가 한두 명이면 모두, 셋 이상이면 한 명만 대표로
  const talk = minorList.length <= 2 ? minorList.slice() : [minorList[Math.floor(ctx.rand() * minorList.length)]];

  for (const pid of a.concat(b)) {
    init(g, pid);
    g.answered[pid] += 1;
    g.hist[pid][g.i] = g.picks[pid];
  }
  let hits = 0;
  if (mode === 'basic') for (const pid of minorList) g.frogs[pid] += 1;
  if (mode === 'nunchi' && major) {
    for (const pid of major === 'a' ? a : b) {
      g.scores[pid] += 1;
      g.hitTime[pid] += g.pickAt[pid] || 0;
      hits += 1;
    }
    g.rankNow = Object.fromEntries(nunchiRanking(g, g.players).map((r) => [r.pid, r.rank]));
  }

  let mc = kind;
  if (kind === 'all' && total === 1) mc = 'one';
  if (kind === 'split') mc = minorList.length === 1 ? 'lone' : minorList.length === 2 ? 'two' : 'rep';

  // 둘이서 하는 취향 일치: 이번 질문이 같았는지와 지금까지의 일치율
  let duo = null;
  if (mode === 'match' && g.players.length === 2) {
    const [p, q] = g.players;
    const st = pairStat(g, p, q);
    duo = { same: g.picks[p] && g.picks[q] ? g.picks[p] === g.picks[q] : null, rate: st.common ? st.rate : null, n: st.common };
  }

  g.result = { a, b, na: a.length, nb: b.length, total, kind, minority, major, talk: mode === 'nunchi' ? [] : talk, mc, hits, duo };
  g.recap.push({ a: item.a, b: item.b, na: a.length, nb: b.length, kind, custom: !!item.custom });
  g.phase = 'reveal';
  g.hold = false;
  let ms = BAL_TIME.reveal;
  if (kind === 'none') ms = BAL_TIME.none;
  else if (mode !== 'nunchi' && (kind === 'split' || (duo && duo.same === false))) ms = BAL_TIME.talk;
  g.rTime = ctx.timing(ms);
  ctx.setDeadline(g.rTime);
}

// 둘이서 한 판: 질문마다 두 사람의 선택이 같았는지 덧붙인 질문 목록
function duoRecap(g, duo) {
  return g.recap.map((r, k) => {
    const x = g.hist[duo.a] && g.hist[duo.a][k];
    const y = g.hist[duo.b] && g.hist[duo.b][k];
    return { ...r, same: x && y ? x === y : null };
  });
}

function buildFinal(ctx) {
  const g = ctx.g;
  const mode = g.opts.mode;
  const ps = answeredPlayers(g);
  const out = { recap: g.recap, played: g.recap.length };
  if (mode === 'basic') {
    out.frogs = scoreRanking(ps, g.frogs)
      .filter((r) => r.score > 0)
      .slice(0, 5)
      .map((r) => ({ pid: r.pid, n: r.score, rank: r.rank }));
  } else if (mode === 'nunchi') {
    out.top = nunchiRanking(g, ps)
      .slice(0, 5)
      .map((r) => ({ pid: r.pid, score: r.score, rank: r.rank }));
  } else {
    Object.assign(out, matchResult(g));
    if (out.duo) out.recap = duoRecap(g, out.duo);
  }
  return out;
}

function toFinal(ctx) {
  const g = ctx.g;
  g.final = buildFinal(ctx);
  g.phase = 'final';
  g.hold = false;
  ctx.setDeadline(ctx.timing(BAL_TIME.final));
}

function done(ctx) {
  const g = ctx.g;
  const mode = g.opts.mode;
  const ps = answeredPlayers(g);
  const P = (pid) => ctx.player(pid);
  let list;
  let unit = '점';
  let pp = 'rank';
  const summary = {
    mode,
    modeLabel: modeLabel(mode),
    pack: g.opts.pack,
    packLabel: balancePackLabel(g.opts.pack),
    count: g.items.length,
    played: g.recap.length,
    recap: g.recap.map((r) => ({ ...r })),
  };
  if (mode === 'basic') {
    list = scoreRanking(ps, g.frogs);
    unit = '번';
    pp = 'participation';
  } else if (mode === 'nunchi') {
    list = nunchiRanking(g, ps);
  } else {
    const m = matchResult(g);
    const sc = {};
    for (const pid of ps) {
      if (m.duo) sc[pid] = m.duo.rate;
      else sc[pid] = m.best[pid] ? m.best[pid].rate : 0;
    }
    list = scoreRanking(ps, sc);
    unit = '%';
    pp = 'participation';
    summary.duo = m.duo ? { a: P(m.duo.a), b: P(m.duo.b), rate: m.duo.rate, same: m.duo.same, common: m.duo.common } : null;
    summary.pairs = m.pairs.map((p) => ({ a: P(p.a), b: P(p.b), rate: p.rate, same: p.same, common: p.common, rank: p.rank }));
    summary.low = m.low ? { a: P(m.low.a), b: P(m.low.b), rate: m.low.rate, same: m.low.same, common: m.low.common } : null;
    summary.best = Object.fromEntries(Object.entries(m.best).map(([pid, x]) => [pid, { ...P(x.pid), rate: x.rate }]));
    if (m.duo) summary.recap = duoRecap(g, m.duo);
  }
  ctx.finish({
    ranking: list.map((r) => ({ pid: r.pid, rank: r.rank, score: r.score })),
    unit,
    pp,
    summary,
  });
}

function advance(ctx) {
  const g = ctx.g;
  if (g.phase === 'intro') startChoose(ctx);
  else if (g.phase === 'choose') reveal(ctx);
  else if (g.phase === 'reveal') {
    if (g.i < g.items.length - 1) startChoose(ctx);
    else toFinal(ctx);
  } else if (g.phase === 'final') done(ctx);
}

function checkAll(ctx) {
  const g = ctx.g;
  if (g.phase !== 'choose') return;
  const live = g.players.filter((pid) => ctx.online(pid));
  if (live.length && live.every((pid) => g.picks[pid])) reveal(ctx);
}

export const balance = {
  id: 'balance',
  name: '밸런스 게임',
  min: 2,

  start(ctx, opts) {
    const o = normalizeBalanceOpts(opts);
    const players = ctx.onlinePlayers();
    if (o.mode === 'basic' && players.length === 2) {
      o.mode = 'match';
      o.auto = true;
      ctx.note(ctx.s.host, '두 명이라 취향 일치 방식으로 시작했어요.');
    }
    const items = pickItems(ctx, o);
    if (!items.length) return '질문을 불러오지 못했어요.';
    const g = ctx.g;
    Object.assign(g, {
      opts: o,
      items,
      i: -1,
      phase: 'intro',
      players,
      picks: {},
      result: null,
      hold: false,
      recap: [],
      frogs: {},
      scores: {},
      hitTime: {},
      pickAt: {},
      answered: {},
      hist: {},
      rankNow: {},
      final: null,
      qStart: 0,
      qTime: ctx.timing(BAL_TIME.choose),
      rTime: 0,
    });
    for (const pid of g.players) init(g, pid);
    ctx.setDeadline(ctx.timing(BAL_TIME.intro));
    return '';
  },

  input(ctx, pid, m) {
    const g = ctx.g;
    // 방장: 이유를 더 듣고 싶을 때 공개 화면에서 타이머를 멈춘다(넘기기는 방장 ‘다음’)
    if (m.t === 'hold') {
      if (g.phase !== 'reveal' || g.hold || !ctx.isHost(pid)) return false;
      g.hold = true;
      ctx.clearDeadline();
      return true;
    }
    if (m.t === 'pick' && g.phase === 'choose') {
      if (m.v !== 'a' && m.v !== 'b') return false;
      // 게임이 시작할 때 연결이 끊겨 있던 사람도 고르는 순간 같이 한다
      if (!g.players.includes(pid)) {
        g.players.push(pid);
        init(g, pid);
      }
      if (g.picks[pid] === m.v) return false;
      g.picks[pid] = m.v; // 공개 전까지는 바꿀 수 있다(마지막으로 고른 시각을 쓴다)
      g.pickAt[pid] = Math.max(0, ctx.now() - g.qStart);
      checkAll(ctx);
      return true;
    }
    return false;
  },

  timeout(ctx) {
    advance(ctx);
  },

  next(ctx) {
    advance(ctx);
  },

  // 끝내기: 아직 공개한 질문이 없으면 취소, 아니면 공개한 데까지로 마감(고르던 질문은 버린다)
  end(ctx) {
    const g = ctx.g;
    if (!g.recap.length) return 'cancel';
    done(ctx);
    return '';
  },

  join(ctx, pid) {
    const g = ctx.g;
    if (g.phase === 'final' || g.players.includes(pid)) return;
    g.players.push(pid);
    init(g, pid);
  },

  leave(ctx) {
    checkAll(ctx);
  },

  remove(ctx, pid) {
    const g = ctx.g;
    g.players = g.players.filter((x) => x !== pid);
    delete g.picks[pid];
    delete g.hist[pid];
    delete g.frogs[pid];
    delete g.scores[pid];
    delete g.hitTime[pid];
    delete g.answered[pid];
    checkAll(ctx);
  },

  pub(ctx) {
    const g = ctx.g;
    const item = g.items[g.i];
    const show = g.phase === 'choose' || g.phase === 'reveal';
    return {
      id: 'balance',
      phase: g.phase,
      mode: g.opts.mode,
      modeLabel: modeLabel(g.opts.mode),
      auto: !!g.opts.auto,
      pack: g.opts.pack,
      packLabel: balancePackLabel(g.opts.pack),
      i: g.i,
      n: g.items.length,
      q: show && item ? { a: item.a, b: item.b, custom: !!item.custom } : null,
      lastQ: g.i === g.items.length - 1,
      players: g.players.slice(),
      // 고르는 중에는 누가 골랐는지만 보이고 무엇을 골랐는지는 안 보인다
      done: g.phase === 'choose' ? g.players.filter((pid) => g.picks[pid]) : [],
      qTime: g.qTime,
      rTime: g.phase === 'reveal' ? g.rTime : 0,
      result: g.phase === 'reveal' ? g.result : null,
      hold: g.phase === 'reveal' && !!g.hold,
      final: g.phase === 'final' ? g.final : null,
    };
  },

  priv(ctx, pid) {
    const g = ctx.g;
    const r = g.phase === 'reveal' ? g.result : null;
    const pick = g.phase === 'choose' || g.phase === 'reveal' ? g.picks[pid] || null : null;
    let side = null;
    if (r && pick) {
      if (r.kind === 'half') side = 'half';
      else if (r.kind === 'all') side = 'all';
      else side = pick === r.minority ? 'minor' : 'major';
    }
    return {
      inGame: g.players.includes(pid),
      pick,
      side,
      talk: !!(r && r.talk.includes(pid)),
      hit: g.opts.mode === 'nunchi' && r && pick ? pick === r.major : null,
      frogs: g.frogs[pid] || 0,
      score: g.scores[pid] || 0,
      rank: g.opts.mode === 'nunchi' ? (g.rankNow && g.rankNow[pid]) || null : null,
      answered: g.answered[pid] || 0,
      best: g.phase === 'final' && g.final && g.final.best ? g.final.best[pid] || null : null,
    };
  },
};
