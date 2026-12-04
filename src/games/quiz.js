// G01 놀다 퀴즈쇼 — 4지선다 실시간 퀴즈
// 점수: 정답 기본 600 + 속도 보너스 최대 400, 3연속 정답부터 +100(최대 +300), 마지막 문제 2배
// 정확도 모드: 정답 1개당 1점(동점이면 정답을 맞힌 시간이 짧은 쪽)
import { MIX_TOPICS, topicLabel } from '../content/quiz-bank.js';

export const QUIZ_TIME = { intro: 4000, q: 15000, reveal: 6500, final: 8000 };
export const COUNTS = [5, 10, 15];
export const MAX_CUSTOM = 20;
const USED_CAP = 400;

function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 보기를 섞고 정답 위치를 다시 계산한다.
export function prepQuestion(item, rand) {
  const idx = shuffle([0, 1, 2, 3].slice(0, item.o.length), rand);
  return { id: item.id, t: item.t || 'custom', q: item.q, o: idx.map((k) => item.o[k]), a: idx.indexOf(item.a) };
}

export function normalizeOpts(o = {}) {
  const topic = typeof o.topic === 'string' ? o.topic : 'mix';
  const count = COUNTS.includes(Number(o.count)) ? Number(o.count) : 10;
  const mode = o.mode === 'accuracy' ? 'accuracy' : 'speed';
  return { topic, count, mode, code: typeof o.code === 'string' ? o.code.slice(0, 12).toUpperCase() : '' };
}

function pickQuestions(ctx, topic, count) {
  const pool = ctx.bank.filter((x) => (topic === 'mix' ? MIX_TOPICS.includes(x.t) : x.t === topic));
  if (!pool.length) return [];
  const used = ctx.used('quiz');
  let fresh = pool.filter((x) => !used.includes(x.id));
  if (fresh.length < count) {
    const ids = new Set(pool.map((x) => x.id));
    for (let i = used.length - 1; i >= 0; i--) if (ids.has(used[i])) used.splice(i, 1);
    fresh = pool.slice();
  }
  const picked = shuffle(fresh, ctx.rand).slice(0, count);
  for (const x of picked) used.push(x.id);
  if (used.length > USED_CAP) used.splice(0, used.length - USED_CAP);
  return picked.map((x) => prepQuestion(x, ctx.rand));
}

function init(g, pid) {
  g.scores[pid] ??= 0;
  g.streak[pid] ??= 0;
  g.ctime[pid] ??= 0;
  g.ncorrect[pid] ??= 0;
}

export function ranking(g) {
  const list = g.players.map((pid, idx) => ({
    pid,
    score: g.scores[pid] || 0,
    nc: g.ncorrect[pid] || 0,
    ct: g.ctime[pid] || 0,
    idx,
  }));
  list.sort((a, b) => b.score - a.score || b.nc - a.nc || a.ct - b.ct || a.idx - b.idx);
  let rank = 0;
  let prev = null;
  list.forEach((r, i) => {
    if (!prev || r.score !== prev.score || r.nc !== prev.nc || r.ct !== prev.ct) rank = i + 1;
    r.rank = rank;
    prev = r;
  });
  return list;
}

function nextQuestion(ctx) {
  const g = ctx.g;
  for (const pid of g.pending) {
    if (!g.players.includes(pid)) {
      g.players.push(pid);
      init(g, pid);
    }
  }
  g.pending = [];
  g.i += 1;
  g.phase = 'q';
  g.ans = {};
  g.res = {};
  g.dist = null;
  g.qStart = ctx.now();
  g.qTime = ctx.timing(QUIZ_TIME.q);
  ctx.setDeadline(g.qTime);
}

function reveal(ctx) {
  const g = ctx.g;
  const q = g.qs[g.i];
  const last = g.i === g.qs.length - 1;
  const dist = q.o.map(() => 0);
  for (const pid of g.players) {
    init(g, pid);
    const a = g.ans[pid];
    if (a) dist[a.v] += 1;
    const correct = !!a && a.v === q.a;
    let gain = 0;
    let bonus = 0;
    if (correct) {
      g.ncorrect[pid] += 1;
      g.ctime[pid] += a.t;
      g.streak[pid] += 1;
      if (g.opts.mode === 'accuracy') {
        gain = 1;
      } else {
        const remain = Math.max(0, g.qTime - a.t);
        gain = 600 + Math.round((400 * remain) / g.qTime);
        if (last) gain *= 2;
        if (g.streak[pid] >= 3) bonus = Math.min(100 * (g.streak[pid] - 2), 300);
        gain += bonus;
      }
    } else {
      g.streak[pid] = 0;
    }
    g.scores[pid] += gain;
    g.res[pid] = { v: a ? a.v : null, correct, gain, bonus, streak: g.streak[pid] };
  }
  g.dist = dist;
  const prev = g.rankNow || {};
  const list = ranking(g);
  g.rankNow = Object.fromEntries(list.map((r) => [r.pid, r.rank]));
  g.top = list.slice(0, 5).map((r) => ({
    pid: r.pid,
    score: r.score,
    rank: r.rank,
    delta: prev[r.pid] ? prev[r.pid] - r.rank : 0,
  }));
  g.phase = 'reveal';
  ctx.setDeadline(ctx.timing(QUIZ_TIME.reveal));
}

function toFinal(ctx) {
  const g = ctx.g;
  const list = ranking(g);
  g.final = list.map((r) => ({ pid: r.pid, score: r.score, rank: r.rank, nc: r.nc }));
  g.rankNow = Object.fromEntries(list.map((r) => [r.pid, r.rank]));
  g.phase = 'final';
  ctx.setDeadline(ctx.timing(QUIZ_TIME.final));
}

function done(ctx) {
  const g = ctx.g;
  const list = ranking(g);
  const best = list.slice().sort((a, b) => b.nc - a.nc || a.ct - b.ct)[0];
  ctx.finish({
    ranking: list.map((r) => ({ pid: r.pid, rank: r.rank, score: r.score, nc: r.nc })),
    unit: g.opts.mode === 'accuracy' ? '개' : '점',
    summary: {
      topic: g.opts.topic,
      topicLabel: g.opts.topic === 'custom' ? g.title : topicLabel(g.opts.topic),
      count: g.qs.length,
      played: Math.max(0, g.i + 1),
      mode: g.opts.mode,
      best: best ? { pid: best.pid, nc: best.nc } : null,
    },
  });
}

function allAnswered(ctx) {
  const g = ctx.g;
  const live = g.players.filter((pid) => ctx.online(pid));
  return live.length > 0 && live.every((pid) => g.ans[pid]);
}

function advance(ctx) {
  const g = ctx.g;
  if (g.phase === 'intro') nextQuestion(ctx);
  else if (g.phase === 'q') reveal(ctx);
  else if (g.phase === 'reveal') {
    if (g.i < g.qs.length - 1) nextQuestion(ctx);
    else toFinal(ctx);
  } else if (g.phase === 'final') done(ctx);
}

export const quiz = {
  id: 'quiz',
  name: '놀다 퀴즈쇼',
  min: 1,

  start(ctx, opts, extra) {
    const o = normalizeOpts(opts);
    let qs;
    let title = '';
    if (o.topic === 'custom') {
      const cq = extra && extra.custom;
      if (!cq || !Array.isArray(cq.items) || !cq.items.length) return '우리끼리 퀴즈를 불러오지 못했어요. 코드를 다시 확인해 주세요.';
      qs = cq.items.slice(0, MAX_CUSTOM).map((it, i) => prepQuestion({ id: `c${i}`, t: 'custom', q: it.q, o: it.o, a: it.a }, ctx.rand));
      title = cq.title || '우리끼리 퀴즈';
    } else {
      qs = pickQuestions(ctx, o.topic, o.count);
      if (!qs.length) return '이 주제의 문제를 불러오지 못했어요.';
    }
    const g = ctx.g;
    Object.assign(g, {
      opts: o,
      title,
      qs,
      i: -1,
      phase: 'intro',
      players: ctx.onlinePlayers(),
      pending: [],
      ans: {},
      res: {},
      scores: {},
      streak: {},
      ctime: {},
      ncorrect: {},
      dist: null,
      top: [],
      final: null,
      rankNow: {},
      qStart: 0,
      qTime: ctx.timing(QUIZ_TIME.q),
    });
    for (const pid of g.players) init(g, pid);
    ctx.setDeadline(ctx.timing(QUIZ_TIME.intro));
    return '';
  },

  input(ctx, pid, m) {
    const g = ctx.g;
    if (m.t !== 'ans' || g.phase !== 'q' || !g.players.includes(pid) || g.ans[pid]) return false;
    const v = Number(m.v);
    if (!Number.isInteger(v) || v < 0 || v >= g.qs[g.i].o.length) return false;
    g.ans[pid] = { v, t: Math.max(0, ctx.now() - g.qStart) };
    if (allAnswered(ctx)) reveal(ctx);
    return true;
  },

  timeout(ctx) {
    advance(ctx);
  },

  next(ctx) {
    advance(ctx);
  },

  // 게임 끝내기: 문제를 한 번이라도 공개했으면 지금까지 점수로 마감, 아니면 취소
  end(ctx) {
    const g = ctx.g;
    if (g.i < 0 || (g.i === 0 && g.phase === 'q')) return 'cancel';
    if (g.phase === 'q') {
      // 진행 중이던 문제는 점수에 넣지 않는다
      g.i -= 1;
    }
    done(ctx);
    return '';
  },

  join(ctx, pid) {
    const g = ctx.g;
    if (g.players.includes(pid) || g.pending.includes(pid)) return;
    if (g.phase === 'intro' || g.phase === 'reveal') {
      g.players.push(pid);
      init(g, pid);
    } else if (g.phase === 'q') {
      g.pending.push(pid);
    }
  },

  leave(ctx) {
    const g = ctx.g;
    if (g.phase === 'q' && allAnswered(ctx)) reveal(ctx);
  },

  remove(ctx, pid) {
    const g = ctx.g;
    g.players = g.players.filter((x) => x !== pid);
    g.pending = g.pending.filter((x) => x !== pid);
    delete g.ans[pid];
    if (g.phase === 'q' && allAnswered(ctx)) reveal(ctx);
  },

  pub(ctx) {
    const g = ctx.g;
    const q = g.qs[g.i];
    const showQ = (g.phase === 'q' || g.phase === 'reveal') && q;
    return {
      id: 'quiz',
      phase: g.phase,
      i: g.i,
      n: g.qs.length,
      topic: g.opts.topic,
      topicLabel: g.opts.topic === 'custom' ? g.title : topicLabel(g.opts.topic),
      mode: g.opts.mode,
      q: showQ ? { text: q.q, o: q.o, tl: q.t === 'custom' ? g.title : topicLabel(q.t) } : null,
      lastQ: g.i === g.qs.length - 1,
      players: g.players.slice(),
      answered: g.phase === 'q' ? g.players.filter((pid) => g.ans[pid]) : [],
      correct: g.phase === 'reveal' ? q.a : null,
      dist: g.phase === 'reveal' ? g.dist : null,
      top: g.phase === 'reveal' ? g.top : [],
      final: g.phase === 'final' ? g.final : null,
      qTime: g.qTime,
    };
  },

  priv(ctx, pid) {
    const g = ctx.g;
    const a = g.ans[pid];
    return {
      inGame: g.players.includes(pid),
      pending: g.pending.includes(pid),
      ans: a ? a.v : null,
      res: g.phase === 'reveal' ? g.res[pid] || null : null,
      score: g.scores[pid] || 0,
      rank: (g.rankNow && g.rankNow[pid]) || null,
      streak: g.streak[pid] || 0,
    };
  },
};
