// G02 우리 중에 누가? — 익명 지목 투표 + 1등 예측. 연말 시상식 모드 포함.
//
// 질문 투표: 질문마다 한 명을 고르고(나도 가능), 누가 1등 할지 한 번 더 예측한다.
//   TV에는 표 수만 나오고 누가 누구를 골랐는지는 나오지 않는다. 1등 예측이 맞으면 +100.
//   많이 뽑힌 것 자체는 점수가 아니다(지목이 벌처럼 느껴지지 않게).
//   4~5명이면 2위까지, 6명 이상이면 3위까지 공개. 같은 표는 공동 순위.
// 연말 시상식: 부문별로 한 명씩 고르는 투표를 먼저 끝내고, 시상식처럼 한 부문씩 발표한다.
//   내가 고른 사람이 상을 받으면 +100(안목 점수).
import { WHO_PACKS, WHO_BANK, WHO_MIX, AWARDS, CUSTOM_AWARD_REASON, packLabel, awardName } from '../content/who-bank.js';
import { cleanText } from '../lib/filter.js';
import { shuffle, tally, scoreRanking, pickFresh } from './kit.js';

export const WHO_TIME = { intro: 4500, vote: 25000, reveal: 10000, ballotPer: 14000, ballotMin: 45000, award: 8000, awardEmpty: 3500, final: 10000 };
export const WHO_COUNTS = [5, 8, 12];
export const MAX_CUSTOM = 10;
export const GUESS_POINTS = 100;
export const EYE_POINTS = 100;

import { checkCustomLine } from './who-check.js';

export { checkCustomLine };

// 질문 문장 다듬기: 앞의 '우리 중에/이 중에'를 떼고 물음표를 붙인다.
function tidyQuestion(t) {
  let q = t.replace(/^(우리|이)\s*중(에|에서)?\s*/, '').trim();
  if (!/[?？]$/.test(q)) q += '?';
  return q;
}

// 부문 이름 다듬기: '올해의'를 떼고 끝에 '상'을 붙인다.
function tidyAward(t) {
  let a = t.replace(/^올해의\s*/, '').trim();
  if (!/상$/.test(a)) a += '상';
  return a;
}

export function parseCustom(raw, mode) {
  const lines = (Array.isArray(raw) ? raw : String(raw || '').split(/\r?\n/)).map((x) => cleanText(x, 200)).filter(Boolean);
  const out = [];
  for (const line of lines) {
    if (checkCustomLine(line, mode)) continue;
    const t = mode === 'awards' ? tidyAward(line) : tidyQuestion(line);
    if (!out.includes(t)) out.push(t);
    if (out.length >= MAX_CUSTOM) break;
  }
  return out;
}

export function normalizeWhoOpts(o = {}) {
  const mode = o.mode === 'awards' ? 'awards' : 'vote';
  const pack = WHO_PACKS.some((p) => p.id === o.pack) ? o.pack : 'mix';
  const count = WHO_COUNTS.includes(Number(o.count)) ? Number(o.count) : 8;
  const custom = parseCustom(o.custom, mode);
  return { mode, pack, count, custom };
}

function pickQuestions(ctx, o) {
  const custom = o.custom.slice(0, o.count).map((text, i) => ({ id: `c${i}`, text, custom: true }));
  const need = o.count - custom.length;
  const pool = WHO_BANK.filter((x) => (o.pack === 'mix' ? WHO_MIX.includes(x.t) : x.t === o.pack));
  const fromBank = pickFresh(ctx, 'who', pool, need).map((x) => ({ id: x.id, text: x.text, custom: false }));
  return shuffle(custom.concat(fromBank), ctx.rand);
}

function pickAwards(ctx, o) {
  const grand = AWARDS.find((a) => a.grand);
  const custom = o.custom.slice(0, o.count - 1).map((title, i) => ({ id: `c${i}`, text: awardName(title), title, reason: CUSTOM_AWARD_REASON, custom: true }));
  const need = Math.max(0, o.count - 1 - custom.length);
  const pool = AWARDS.filter((a) => !a.grand);
  const fromBank = pickFresh(ctx, 'awards', pool, need).map((a) => ({ id: a.id, text: awardName(a.title), title: a.title, reason: a.reason, custom: false }));
  const body = shuffle(custom.concat(fromBank), ctx.rand);
  return body.concat([{ id: grand.id, text: awardName(grand.title), title: grand.title, reason: grand.reason, custom: false, grand: true }]);
}

function init(g, pid) {
  g.scores[pid] ??= 0;
  g.hits[pid] ??= 0;
  g.hitTime[pid] ??= 0;
}

function addPending(g) {
  for (const pid of g.pending) {
    if (!g.players.includes(pid)) {
      g.players.push(pid);
      init(g, pid);
    }
  }
  g.pending = [];
}

function ranking(g) {
  return scoreRanking(g.players, g.scores, g.hits, g.hitTime);
}

function rankNow(g) {
  return Object.fromEntries(ranking(g).map((r) => [r.pid, r.rank]));
}

// ── 질문 투표 ──
function startVote(ctx) {
  const g = ctx.g;
  addPending(g);
  g.i += 1;
  g.phase = 'vote';
  g.votes = {};
  g.result = null;
  g.counts = {};
  g.qStart = ctx.now();
  g.qTime = ctx.timing(WHO_TIME.vote);
  ctx.setDeadline(g.qTime);
}

function voteDone(g, pid) {
  const v = g.votes[pid];
  return !!(v && v.v && v.g);
}

function revealVote(ctx) {
  const g = ctx.g;
  const item = g.items[g.i];
  const picks = g.players.map((pid) => g.votes[pid] && g.votes[pid].v).filter(Boolean);
  const { list, counts, total } = tally(picks, g.players);
  const maxRank = g.players.length <= 5 ? 2 : 3;
  const shown = list.filter((r) => r.rank <= maxRank);
  const top = list.filter((r) => r.rank === 1).map((r) => r.pid);
  let right = 0;
  for (const pid of g.players) {
    init(g, pid);
    const v = g.votes[pid];
    if (v && v.g && top.includes(v.g)) {
      g.scores[pid] += GUESS_POINTS;
      g.hits[pid] += 1;
      g.hitTime[pid] += v.gt || 0;
      right += 1;
    }
  }
  let streak = 0;
  if (top.length === 1) {
    if (g.topRun.pid === top[0]) g.topRun.n += 1;
    else g.topRun = { pid: top[0], n: 1 };
    streak = g.topRun.n;
  } else {
    g.topRun = { pid: null, n: 0 };
  }
  let mc = 'normal';
  if (!total) mc = 'none';
  else if (top.length > 1) mc = 'tie';
  else if (streak >= 3) mc = 'streak';
  else if (list[0].n >= 3 && list[0].n >= Math.ceil(total * 0.7)) mc = 'landslide';
  g.counts = counts;
  g.result = {
    shown,
    top,
    total,
    voters: g.players.filter((pid) => g.votes[pid] && g.votes[pid].v).length,
    guessers: g.players.filter((pid) => g.votes[pid] && g.votes[pid].g).length,
    right,
    mc,
    streak,
  };
  g.recap.push({ text: item.text, winners: top.map((pid) => ctx.player(pid)), n: list.length ? list[0].n : 0, total });
  g.rankNow = rankNow(g);
  g.phase = 'reveal';
  ctx.setDeadline(ctx.timing(total ? WHO_TIME.reveal : 4000));
}

// ── 연말 시상식 ──
function startBallot(ctx) {
  const g = ctx.g;
  addPending(g);
  g.phase = 'ballot';
  g.ballots = {};
  g.qStart = ctx.now();
  g.qTime = ctx.timing(Math.max(WHO_TIME.ballotMin, WHO_TIME.ballotPer * g.items.length));
  ctx.setDeadline(g.qTime);
}

function ballotDone(g, pid) {
  const b = g.ballots[pid];
  return !!b && g.items.every((_, k) => !!b[k]);
}

function computeAwards(ctx) {
  const g = ctx.g;
  g.awardResults = g.items.map((it, k) => {
    const picks = g.players.map((pid) => g.ballots[pid] && g.ballots[pid][k]).filter(Boolean);
    const { list, total } = tally(picks, g.players);
    const winners = list.filter((r) => r.rank === 1).map((r) => r.pid);
    return { k, title: it.text, reason: it.reason, grand: !!it.grand, winners, n: list.length ? list[0].n : 0, total };
  });
}

function startAward(ctx, k) {
  const g = ctx.g;
  g.ai = k;
  g.phase = 'award';
  const a = g.awardResults[k];
  for (const pid of g.players) {
    init(g, pid);
    const mine = g.ballots[pid] && g.ballots[pid][k];
    if (mine && a.winners.includes(mine)) {
      g.scores[pid] += EYE_POINTS;
      g.hits[pid] += 1;
    }
  }
  g.revealed = k + 1;
  g.rankNow = rankNow(g);
  ctx.setDeadline(ctx.timing(a.total ? WHO_TIME.award : WHO_TIME.awardEmpty));
}

function awardsSnapshot(ctx, upto) {
  const g = ctx.g;
  return (g.awardResults || []).slice(0, upto).map((a) => ({
    title: a.title,
    reason: a.reason,
    grand: a.grand,
    n: a.n,
    total: a.total,
    winners: a.winners.map((pid) => ctx.player(pid)),
  }));
}

// ── 공통 ──
function toFinal(ctx) {
  const g = ctx.g;
  const list = ranking(g);
  g.rankNow = Object.fromEntries(list.map((r) => [r.pid, r.rank]));
  g.final = {
    best: list.slice(0, 3).map((r) => ({ pid: r.pid, score: r.score, rank: r.rank, nc: r.nc })),
    recap: g.opts.mode === 'vote' ? g.recap : null,
    awards: g.opts.mode === 'awards' ? awardsSnapshot(ctx, g.revealed) : null,
  };
  g.phase = 'final';
  ctx.setDeadline(ctx.timing(WHO_TIME.final));
}

function done(ctx) {
  const g = ctx.g;
  const list = ranking(g);
  const awards = g.opts.mode === 'awards';
  ctx.finish({
    ranking: list.map((r) => ({ pid: r.pid, rank: r.rank, score: r.score, nc: r.nc })),
    unit: '점',
    summary: {
      mode: g.opts.mode,
      pack: g.opts.pack,
      packLabel: awards ? '연말 시상식' : packLabel(g.opts.pack),
      count: g.items.length,
      played: awards ? g.revealed : g.recap.length,
      recap: awards ? null : g.recap,
      awards: awards ? awardsSnapshot(ctx, g.revealed) : null,
    },
  });
}

function advance(ctx) {
  const g = ctx.g;
  if (g.opts.mode === 'vote') {
    if (g.phase === 'intro') startVote(ctx);
    else if (g.phase === 'vote') revealVote(ctx);
    else if (g.phase === 'reveal') {
      if (g.i < g.items.length - 1) startVote(ctx);
      else toFinal(ctx);
    } else if (g.phase === 'final') done(ctx);
  } else {
    if (g.phase === 'intro') startBallot(ctx);
    else if (g.phase === 'ballot') {
      computeAwards(ctx);
      startAward(ctx, 0);
    } else if (g.phase === 'award') {
      if (g.ai < g.items.length - 1) startAward(ctx, g.ai + 1);
      else toFinal(ctx);
    } else if (g.phase === 'final') done(ctx);
  }
}

function allDone(ctx) {
  const g = ctx.g;
  const live = g.players.filter((pid) => ctx.online(pid));
  if (!live.length) return false;
  if (g.phase === 'vote') return live.every((pid) => voteDone(g, pid));
  if (g.phase === 'ballot') return live.every((pid) => ballotDone(g, pid));
  return false;
}

function checkAll(ctx) {
  if (allDone(ctx)) advance(ctx);
}

export const who = {
  id: 'who',
  name: '우리 중에 누가?',
  min: 3,

  start(ctx, opts) {
    const o = normalizeWhoOpts(opts);
    const items = o.mode === 'awards' ? pickAwards(ctx, o) : pickQuestions(ctx, o);
    if (!items.length) return '질문을 불러오지 못했어요.';
    const g = ctx.g;
    Object.assign(g, {
      opts: o,
      items,
      i: -1,
      phase: 'intro',
      players: ctx.onlinePlayers(),
      pending: [],
      votes: {},
      counts: {},
      result: null,
      recap: [],
      topRun: { pid: null, n: 0 },
      ballots: {},
      awardResults: null,
      ai: -1,
      revealed: 0,
      scores: {},
      hits: {},
      hitTime: {},
      rankNow: {},
      final: null,
      qStart: 0,
      qTime: ctx.timing(o.mode === 'awards' ? WHO_TIME.ballotMin : WHO_TIME.vote),
    });
    for (const pid of g.players) init(g, pid);
    ctx.setDeadline(ctx.timing(WHO_TIME.intro));
    return '';
  },

  input(ctx, pid, m) {
    const g = ctx.g;
    if (!g.players.includes(pid)) return false;
    if (m.t === 'vote' && g.phase === 'vote') {
      if (!g.players.includes(m.v)) return false;
      const cur = g.votes[pid] || {};
      if (cur.v) return false;
      g.votes[pid] = Object.assign(cur, { v: m.v, vt: Math.max(0, ctx.now() - g.qStart) });
      checkAll(ctx);
      return true;
    }
    if (m.t === 'guess' && g.phase === 'vote') {
      if (!g.players.includes(m.g)) return false;
      const cur = g.votes[pid] || {};
      if (!cur.v || cur.g) return false;
      g.votes[pid] = Object.assign(cur, { g: m.g, gt: Math.max(0, ctx.now() - g.qStart) });
      checkAll(ctx);
      return true;
    }
    if (m.t === 'ballot' && g.phase === 'ballot') {
      const k = Number(m.i);
      if (!Number.isInteger(k) || k < 0 || k >= g.items.length || !g.players.includes(m.v)) return false;
      if (!g.ballots[pid]) g.ballots[pid] = {};
      g.ballots[pid][k] = m.v;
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

  // 끝내기: 아직 아무것도 공개하지 않았으면 취소, 아니면 공개한 데까지로 마감
  end(ctx) {
    const g = ctx.g;
    if (g.opts.mode === 'vote') {
      if (!g.recap.length && (g.phase === 'intro' || g.phase === 'vote')) return 'cancel';
      if (g.phase === 'vote') g.i -= 1;
    } else if (g.phase === 'intro' || g.phase === 'ballot') {
      return 'cancel';
    }
    done(ctx);
    return '';
  },

  join(ctx, pid) {
    const g = ctx.g;
    if (g.players.includes(pid) || g.pending.includes(pid)) return;
    if (g.phase === 'intro' || g.phase === 'reveal' || g.phase === 'ballot') {
      g.players.push(pid);
      init(g, pid);
    } else if (g.phase === 'vote') {
      g.pending.push(pid);
    }
  },

  leave(ctx) {
    checkAll(ctx);
  },

  remove(ctx, pid) {
    const g = ctx.g;
    g.players = g.players.filter((x) => x !== pid);
    g.pending = g.pending.filter((x) => x !== pid);
    delete g.votes[pid];
    delete g.ballots[pid];
    checkAll(ctx);
  },

  pub(ctx) {
    const g = ctx.g;
    const awards = g.opts.mode === 'awards';
    const item = g.items[g.i];
    let done = [];
    if (g.phase === 'vote') done = g.players.filter((pid) => voteDone(g, pid));
    else if (g.phase === 'ballot') done = g.players.filter((pid) => ballotDone(g, pid));
    const a = g.phase === 'award' ? g.awardResults[g.ai] : null;
    return {
      id: 'who',
      phase: g.phase,
      mode: g.opts.mode,
      pack: g.opts.pack,
      packLabel: awards ? '연말 시상식' : packLabel(g.opts.pack),
      i: g.i,
      n: g.items.length,
      q: (g.phase === 'vote' || g.phase === 'reveal') && item ? { text: item.text, custom: !!item.custom } : null,
      lastQ: !awards && g.i === g.items.length - 1,
      players: g.players.slice(),
      done,
      picked: g.phase === 'vote' ? g.players.filter((pid) => g.votes[pid] && g.votes[pid].v).length : 0,
      qTime: g.qTime,
      result: g.phase === 'reveal' ? g.result : null,
      titles: awards ? g.items.map((it) => it.text) : null,
      award: a ? { k: g.ai, title: a.title, reason: a.reason, grand: a.grand, winners: a.winners, n: a.n, total: a.total } : null,
      final: g.phase === 'final' ? g.final : null,
    };
  },

  priv(ctx, pid) {
    const g = ctx.g;
    const v = g.votes[pid] || {};
    const out = {
      inGame: g.players.includes(pid),
      pending: g.pending.includes(pid),
      v: g.phase === 'vote' || g.phase === 'reveal' ? v.v || null : null,
      g: g.phase === 'vote' || g.phase === 'reveal' ? v.g || null : null,
      got: g.phase === 'reveal' ? g.counts[pid] || 0 : null,
      right: g.phase === 'reveal' && v.g ? g.result.top.includes(v.g) : null,
      ballot: g.opts.mode === 'awards' ? Object.assign({}, g.ballots[pid] || {}) : null,
      score: g.scores[pid] || 0,
      rank: (g.rankNow && g.rankNow[pid]) || null,
      award: null,
      wins: [],
    };
    if (g.opts.mode === 'awards' && g.awardResults) {
      for (let k = 0; k < g.revealed; k++) if (g.awardResults[k].winners.includes(pid)) out.wins.push(g.awardResults[k].title);
      if (g.phase === 'award') {
        const a = g.awardResults[g.ai];
        const mine = g.ballots[pid] && g.ballots[pid][g.ai];
        out.award = { voted: mine || null, hit: !!mine && a.winners.includes(mine), won: a.winners.includes(pid) };
      }
    }
    return out;
  },
};
