// G07 초성 퀴즈 — 초성만 보고 단어 맞히기. 10초마다 한 글자씩 힌트가 열린다.
// 폰 대결: 각자 폰에 입력, 맞힌 순서대로 300·200·150·100점(힌트 하나에 −50, 최소 50)
// TV 팀전: TV만 보고 크게 외치면, 진행자(방장)가 먼저 맞힌 팀을 누른다(300점, 힌트 하나에 −50)
import { scoreRanking, pickFresh, shuffle } from './kit.js';
import { CHOSUNG_BANK, chosungTopicLabel } from '../content/chosung-bank.js';
import { chosung, choKey, normAnswer, checkAnswer, hintUnits, tilesOf } from './chosung-check.js';
import { cleanText, isBad, looksPersonal } from '../lib/filter.js';

export const CS_TIME = { intro: 4500, q: 40000, hint: 10000, reveal: 7000, judge: 5000 };
export const CS_COUNTS = [5, 10, 15];
export const CS_TEAMS = [2, 3, 4];
export const TEAM_NAMES = ['빨강팀', '파랑팀', '노랑팀', '초록팀'];
export const RANK_POINTS = [300, 200, 150];
export const BASE_POINTS = 100;
export const HINT_COST = 50;
export const MIN_POINTS = 50;
export const TEAM_POINTS = 300;
export const MAX_HINTS = 3;
export const TRY_GAP = 600; // 같은 사람이 연달아 낼 수 있는 간격
export const TRY_MAX = 40; // 한 문제에 낼 수 있는 횟수
const NEAR_MAX = 6;

export const CS_MODES = [
  { id: 'phone', label: '폰 대결', hint: '각자 폰에 정답을 입력해요. 먼저 맞힐수록 점수가 커요. 띄어쓰기는 상관없어요.' },
  { id: 'team', label: 'TV 팀전', hint: 'TV만 보고 크게 외치면 진행자(방장)가 먼저 맞힌 팀을 눌러요. 방장 폰에는 정답이 보여요. 8명 이상이면 추천해요.' },
];

export function normalizeCsOpts(o = {}) {
  const topics = new Set(CHOSUNG_BANK.map((x) => x.t));
  return {
    topic: o.topic === 'mix' || topics.has(o.topic) ? o.topic : 'mix',
    mode: o.mode === 'team' ? 'team' : 'phone',
    count: CS_COUNTS.includes(Number(o.count)) ? Number(o.count) : 10,
    teams: CS_TEAMS.includes(Number(o.teams)) ? Number(o.teams) : 2,
  };
}

export function pointsFor(rank, hints) {
  const base = rank < RANK_POINTS.length ? RANK_POINTS[rank] : BASE_POINTS;
  return Math.max(MIN_POINTS, base - HINT_COST * hints);
}

export function teamPointsFor(hints) {
  return Math.max(MIN_POINTS, TEAM_POINTS - HINT_COST * hints);
}

// 같은 주제에서 초성이 같은 답은 모두 정답(예: 동물 ㄱㄹ → 기린·고래)
export function prepItem(item, rand) {
  const key = choKey(item.a);
  const ok = new Set([item.a, ...item.alts].map(normAnswer));
  const also = [];
  for (const x of CHOSUNG_BANK) {
    if (x.t !== item.t || x.id === item.id || choKey(x.a) !== key) continue;
    also.push(x.a);
    for (const v of [x.a, ...x.alts]) ok.add(normAnswer(v));
  }
  const units = hintUnits(item.a);
  const maxHints = Math.min(MAX_HINTS, units.length - 1);
  const order = shuffle(
    units.map((_, k) => k),
    rand,
  ).slice(0, maxHints);
  return { id: item.id, t: item.t, a: item.a, cho: chosung(item.a), key, ok: [...ok], also, units, order, maxHints };
}

function openSet(q, hints) {
  const set = new Set();
  for (const u of q.order.slice(0, hints)) for (const k of q.units[u]) set.add(k);
  return set;
}

function teamOf(g, pid) {
  if (!g.teams) return null;
  const k = g.teams.findIndex((t) => t.members.includes(pid));
  return k < 0 ? null : k;
}

function addToTeam(g, pid) {
  if (!g.teams || teamOf(g, pid) != null) return;
  let best = 0;
  g.teams.forEach((t, k) => {
    if (t.members.length < g.teams[best].members.length) best = k;
  });
  g.teams[best].members.push(pid);
}

function live(ctx) {
  return ctx.g.players.filter((pid) => ctx.online(pid));
}

function allHit(ctx) {
  const g = ctx.g;
  if (g.opts.mode !== 'phone') return false;
  const l = live(ctx);
  return l.length > 0 && l.every((pid) => g.hit.some((h) => h.pid === pid));
}

// 이번 문제 점수: 맞힌 시각 순서 + 그때 열린 힌트 수
function scoreHits(g) {
  g.hit.sort((x, y) => x.at - y.at);
  g.hit.forEach((h, k) => {
    h.pts = pointsFor(k, h.h);
  });
}

function schedule(ctx) {
  const g = ctx.g;
  const q = g.qs[g.i];
  const step = ctx.timing(CS_TIME.hint);
  const next = g.hints < q.maxHints ? g.qStart + (g.hints + 1) * step : 0;
  g.hintAt = next && next < g.endsAt ? next : 0;
  ctx.setDeadline(Math.max(0, (g.hintAt || g.endsAt) - ctx.now()));
}

function nextQuestion(ctx) {
  const g = ctx.g;
  for (const pid of g.pending) if (!g.players.includes(pid)) g.players.push(pid);
  g.pending = [];
  g.i += 1;
  g.phase = 'q';
  g.hints = 0;
  g.hit = [];
  g.tries = {};
  g.wrong = {};
  g.why = {};
  g.near = [];
  g.okd = [];
  g.win = null;
  g.winH = 0;
  g.qStart = ctx.now();
  g.qTime = ctx.timing(CS_TIME.q);
  g.endsAt = g.qStart + g.qTime;
  schedule(ctx);
}

function openHint(ctx) {
  const g = ctx.g;
  g.hints += 1;
  schedule(ctx);
}

// 초성은 맞는데 정답 목록에 없는 답(진행자가 인정할 수 있게)
function nearList(g) {
  const q = g.qs[g.i];
  const map = new Map();
  for (const [pid, t] of Object.entries(g.tries)) {
    for (const x of t.list) {
      if (!x.same || q.ok.includes(x.n) || g.okd.includes(x.n)) continue;
      if (isBad(x.v) || looksPersonal(x.v)) continue;
      if (!map.has(x.n)) map.set(x.n, { n: x.n, v: x.v, pids: [] });
      const e = map.get(x.n);
      if (!e.pids.includes(pid)) e.pids.push(pid);
    }
  }
  return [...map.values()].sort((a, b) => b.pids.length - a.pids.length).slice(0, NEAR_MAX);
}

function applyQuestion(g, sign) {
  // 이번 문제 점수를 총점에 더하거나(+1) 빼기(−1)
  if (g.opts.mode === 'team') {
    if (g.win != null) g.teams[g.win].score += sign * teamPointsFor(g.winH);
    return;
  }
  for (const h of g.hit) {
    g.scores[h.pid] = (g.scores[h.pid] || 0) + sign * h.pts;
    g.nhit[h.pid] = (g.nhit[h.pid] || 0) + sign;
    g.ctime[h.pid] = (g.ctime[h.pid] || 0) + sign * h.at;
  }
}

function logQuestion(ctx) {
  const g = ctx.g;
  const q = g.qs[g.i];
  const first = g.hit[0];
  g.log[g.i] = {
    a: q.a,
    cho: q.cho,
    t: q.t,
    tl: chosungTopicLabel(q.t),
    n: g.hit.length,
    first: first ? first.pid : null,
    also: q.also.slice(),
    okd: g.okd.map((n) => (g.okdText && g.okdText[n]) || n),
    win: g.win,
  };
}

function reveal(ctx) {
  const g = ctx.g;
  g.phase = 'reveal';
  g.hintAt = 0;
  if (g.opts.mode === 'phone') scoreHits(g);
  applyQuestion(g, 1);
  g.near = g.opts.mode === 'phone' ? nearList(g) : [];
  logQuestion(ctx);
  ctx.setDeadline(ctx.timing(CS_TIME.reveal));
}

function phoneRanking(g) {
  return scoreRanking(g.players, g.scores, g.nhit, g.ctime);
}

function teamRanking(g) {
  return g.teams.map((t, k) => ({ k, name: t.name, score: t.score, rank: 1 + g.teams.filter((x) => x.score > t.score).length, members: t.members.slice() }));
}

function done(ctx) {
  const g = ctx.g;
  const played = g.log.filter(Boolean);
  let ranking;
  let also = [];
  let teams = null;
  if (g.opts.mode === 'team') {
    teams = teamRanking(g);
    ranking = [];
    for (const t of teams) for (const pid of t.members) if (ctx.s.players[pid]) ranking.push({ pid, rank: t.rank, score: t.score, team: t.k });
    ranking.sort((a, b) => a.rank - b.rank || a.team - b.team);
    also = g.judges.slice();
  } else {
    ranking = phoneRanking(g).map((r) => ({ pid: r.pid, rank: r.rank, score: r.score, nc: r.nc }));
  }
  ctx.finish({
    ranking,
    unit: '점',
    pp: 'rank',
    also,
    summary: {
      topic: g.opts.topic,
      topicLabel: chosungTopicLabel(g.opts.topic),
      mode: g.opts.mode,
      count: g.qs.length,
      played: played.length,
      items: played.map((x) => Object.assign({}, x, { first: x.first ? ctx.player(x.first) : null })),
      teams: teams ? teams.map((t) => ({ k: t.k, name: t.name, score: t.score, rank: t.rank, members: t.members.filter((p) => ctx.s.players[p]).map((p) => ctx.player(p)) })) : null,
    },
  });
}

function advance(ctx) {
  const g = ctx.g;
  if (g.phase === 'intro') nextQuestion(ctx);
  else if (g.phase === 'q') reveal(ctx);
  else if (g.phase === 'reveal') {
    if (g.i < g.qs.length - 1) nextQuestion(ctx);
    else done(ctx);
  }
}

export const chosungGame = {
  id: 'chosung',
  name: '초성 퀴즈',
  min: 1,

  start(ctx, opts) {
    const o = normalizeCsOpts(opts);
    const pool = CHOSUNG_BANK.filter((x) => o.topic === 'mix' || x.t === o.topic);
    const picked = pickFresh(ctx, 'chosung', pool, o.count, 600);
    if (!picked.length) return '문항을 불러오지 못했어요.';
    const qs = picked.map((x) => prepItem(x, ctx.rand));
    const online = ctx.onlinePlayers();
    const g = ctx.g;
    const host = ctx.s.host;
    Object.assign(g, {
      opts: o,
      qs,
      i: -1,
      phase: 'intro',
      // 팀전에서는 방장이 진행자라 팀에 넣지 않는다(정답을 보고 판정하므로)
      players: o.mode === 'team' ? online.filter((p) => p !== host) : online,
      judges: o.mode === 'team' && host ? [host] : [],
      pending: [],
      scores: {},
      nhit: {},
      ctime: {},
      hints: 0,
      hintAt: 0,
      endsAt: 0,
      qStart: 0,
      qTime: ctx.timing(CS_TIME.q),
      hit: [],
      tries: {},
      wrong: {},
      why: {},
      near: [],
      okd: [],
      okdText: {},
      win: null,
      winH: 0,
      log: [],
      teams: null,
    });
    if (o.mode === 'team') {
      g.teams = TEAM_NAMES.slice(0, o.teams).map((name) => ({ name, members: [], score: 0 }));
      shuffle(g.players, ctx.rand).forEach((pid, k) => g.teams[k % o.teams].members.push(pid));
    }
    ctx.setDeadline(ctx.timing(CS_TIME.intro));
    return '';
  },

  input(ctx, pid, m) {
    const g = ctx.g;
    if (m.t === 'try') {
      if (g.opts.mode !== 'phone' || g.phase !== 'q' || !g.players.includes(pid)) return false;
      if (g.hit.some((h) => h.pid === pid)) return false;
      const t = g.tries[pid] || (g.tries[pid] = { list: [], last: 0 });
      const now = ctx.now();
      if (t.list.length >= TRY_MAX || now - t.last < TRY_GAP) return false;
      const bad = checkAnswer(m.v);
      if (bad) {
        ctx.note(pid, bad);
        return false;
      }
      const v = cleanText(m.v, 80);
      const n = normAnswer(v);
      const q = g.qs[g.i];
      t.last = now;
      const at = now - g.qStart;
      if (q.ok.includes(n) || g.okd.includes(n)) {
        g.hit.push({ pid, at, h: g.hints, v });
        scoreHits(g);
        if (allHit(ctx)) reveal(ctx);
        return true;
      }
      const same = choKey(v) === q.key;
      t.list.push({ v, n, at, h: g.hints, same });
      g.wrong[pid] = (g.wrong[pid] || 0) + 1;
      g.why[pid] = same ? 'miss' : 'cho';
      return true;
    }
    if (m.t === 'ok') {
      // 진행자 인정: 초성은 맞는데 목록에 없던 답을 정답으로
      if (g.opts.mode !== 'phone' || g.phase !== 'reveal' || !ctx.isHost(pid)) return false;
      const e = g.near.find((x) => x.n === m.n);
      if (!e) return false;
      applyQuestion(g, -1);
      g.okd.push(e.n);
      g.okdText[e.n] = e.v;
      for (const p of e.pids) {
        const x = g.tries[p].list.find((y) => y.n === e.n);
        const cur = g.hit.find((h) => h.pid === p);
        if (!cur) g.hit.push({ pid: p, at: x.at, h: x.h, v: x.v });
        else if (x.at < cur.at) Object.assign(cur, { at: x.at, h: x.h, v: x.v });
      }
      scoreHits(g);
      applyQuestion(g, 1);
      g.near = g.near.filter((x) => x !== e);
      logQuestion(ctx);
      const left = (ctx.s.deadline || 0) - ctx.now();
      ctx.setDeadline(Math.max(left, ctx.timing(CS_TIME.judge)));
      return true;
    }
    if (m.t === 'win') {
      // 팀전: 진행자가 먼저 맞힌 팀을 누른다(−1이면 아무도). 공개 중에도 고칠 수 있다
      if (g.opts.mode !== 'team' || !ctx.isHost(pid)) return false;
      const k = Number(m.team);
      if (!(k === -1 || (Number.isInteger(k) && k >= 0 && k < g.teams.length))) return false;
      if (g.phase === 'q') {
        g.win = k < 0 ? null : k;
        g.winH = g.hints;
        reveal(ctx);
        return true;
      }
      if (g.phase === 'reveal') {
        applyQuestion(g, -1);
        g.win = k < 0 ? null : k;
        applyQuestion(g, 1);
        logQuestion(ctx);
        const left = (ctx.s.deadline || 0) - ctx.now();
        ctx.setDeadline(Math.max(left, ctx.timing(CS_TIME.judge)));
        return true;
      }
      return false;
    }
    return false;
  },

  timeout(ctx) {
    const g = ctx.g;
    if (g.phase === 'q' && g.hintAt && ctx.now() >= g.hintAt - 5 && g.hintAt < g.endsAt) openHint(ctx);
    else advance(ctx);
  },

  next(ctx) {
    advance(ctx);
  },

  // 끝내기: 공개한 문제가 있으면 거기까지 점수로 마감, 아니면 취소
  end(ctx) {
    const g = ctx.g;
    if (!g.log.filter(Boolean).length) return 'cancel';
    done(ctx);
    return '';
  },

  join(ctx, pid) {
    const g = ctx.g;
    if (g.players.includes(pid) || g.pending.includes(pid) || g.judges.includes(pid)) return;
    if (g.opts.mode === 'team') {
      g.players.push(pid);
      addToTeam(g, pid);
    } else if (g.phase === 'q') g.pending.push(pid);
    else g.players.push(pid);
  },

  leave(ctx) {
    const g = ctx.g;
    if (g.phase === 'q' && allHit(ctx)) reveal(ctx);
  },

  remove(ctx, pid) {
    const g = ctx.g;
    g.players = g.players.filter((x) => x !== pid);
    g.pending = g.pending.filter((x) => x !== pid);
    if (g.teams) for (const t of g.teams) t.members = t.members.filter((x) => x !== pid);
    if (g.phase === 'q' && allHit(ctx)) reveal(ctx);
  },

  pub(ctx) {
    const g = ctx.g;
    const q = g.qs[g.i];
    const show = q && (g.phase === 'q' || g.phase === 'reveal');
    const rv = g.phase === 'reveal';
    const out = {
      id: 'chosung',
      phase: g.phase,
      i: g.i,
      n: g.qs.length,
      mode: g.opts.mode,
      topic: g.opts.topic,
      topicLabel: chosungTopicLabel(g.opts.topic),
      players: g.players.slice(),
      pending: g.pending.slice(),
      q: show
        ? {
            tl: chosungTopicLabel(q.t),
            words: rv ? tilesOf(q.a, new Set(q.units.flat())) : tilesOf(q.a, openSet(q, g.hints)),
            len: q.units.flat().length,
            maxHints: q.maxHints,
            a: rv ? q.a : null,
            also: rv ? q.also.slice() : [],
          }
        : null,
      hints: g.hints,
      hintAt: g.phase === 'q' ? g.hintAt : 0,
      endsAt: g.phase === 'q' ? g.endsAt : 0,
      qTime: g.qTime,
      hit: show ? g.hit.map((h) => ({ pid: h.pid, pts: h.pts })) : [],
      tried: show ? Object.values(g.wrong).reduce((s, n) => s + n, 0) + g.hit.length : 0,
      near: rv ? g.near.map((x) => ({ v: x.v, n: x.n, k: x.pids.length })) : [],
      okd: rv ? g.okd.map((n) => g.okdText[n] || n) : [],
      board: rv && g.opts.mode === 'phone' ? phoneRanking(g).slice(0, 5).map((r) => ({ pid: r.pid, score: r.score, rank: r.rank })) : [],
      teams: g.teams ? g.teams.map((t) => ({ name: t.name, members: t.members.slice(), score: t.score })) : null,
      win: show ? g.win : null,
      winPts: rv && g.win != null ? teamPointsFor(g.winH) : 0,
      judges: g.judges.slice(),
    };
    return out;
  },

  priv(ctx, pid) {
    const g = ctx.g;
    const q = g.qs[g.i];
    const k = g.hit.findIndex((h) => h.pid === pid);
    const judge = g.opts.mode === 'team' && ctx.isHost(pid);
    let rank = null;
    if (g.opts.mode === 'phone' && g.players.includes(pid)) {
      const r = phoneRanking(g).find((x) => x.pid === pid);
      rank = r ? r.rank : null;
    }
    return {
      inGame: g.players.includes(pid),
      pending: g.pending.includes(pid),
      team: teamOf(g, pid),
      judge,
      done: k >= 0 ? k : null,
      pts: k >= 0 ? g.hit[k].pts : 0,
      mine: k >= 0 ? g.hit[k].v : null,
      wrong: g.wrong[pid] || 0,
      why: g.why[pid] || null,
      score: g.scores[pid] || 0,
      rank,
      // 팀전 진행자에게만 정답을 보여 준다(판정용)
      answer: judge && q && (g.phase === 'q' || g.phase === 'reveal') ? q.a : null,
      also: judge && q && g.phase === 'q' ? q.also.slice() : [],
    };
  },
};
