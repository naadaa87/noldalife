// G04 주인공 퀴즈 — 주인공이 먼저 몰래 답하고, 친구들은 ‘주인공이라면 뭐라고 했을까’를 맞힌다.
//
// 흐름: 방장이 주인공 지정 → 주인공 폰에만 질문이 떠서 먼저 답함(건너뛰기 가능, 그동안 TV는 대기 화면)
//   → TV에 같은 질문, 친구들이 예측 → 정답 공개 때 주인공이 한마디 → 끝나면 ‘찐친 순위’.
// 점수: 맞히면 +100. 주관식은 주인공이 ‘정답 인정’으로 판정(띄어쓰기만 다른 같은 답은 미리 인정해 둔다).
//   주인공이 ‘감동’을 누른 답에 +50(질문마다 한 명). 동점이면 맞힌 수 → 맞힌 문제에서 더 빨리 고른 사람.
// 파티 포인트: 친구들은 찐친 순위대로, 주인공은 참여 포인트.
// 사전 준비: 예약 후 안내 링크(/star)에서 질문을 미리 골라 두면 코드로 불러온다. 당일 주인공은 답만 한다.
import { STAR_PACKS, STAR_BANK, starPackLabel } from '../content/star-bank.js';
import { cleanText } from '../lib/filter.js';
import { shuffle, scoreRanking, pickFresh } from './kit.js';
import { parseStarLine, checkStarItem, checkAnswerText, sameAnswer, fillName, STAR_ANS_MAX } from './star-check.js';

export const STAR_TIME = { prepPer: 15000, prepMin: 60000, intro: 5000, choice: 20000, text: 35000, reveal: 9000, judge: 40000, judged: 6000, none: 3500, final: 12000 };
export const STAR_COUNTS = [5, 8, 10];
export const STAR_MAX_CUSTOM = 5;
export const STAR_SET_MAX = 15;
export const RIGHT_POINTS = 100;
export const HEART_POINTS = 50;

// 방장이 넣는 우리끼리 질문: 한 줄에 하나. ‘질문’은 주관식, ‘질문 / 보기 / 보기’는 객관식
export function parseCustom(raw) {
  const src = Array.isArray(raw) ? raw : String(raw || '').split(/\r?\n/);
  const out = [];
  for (const x of src) {
    let it = null;
    if (typeof x === 'string') it = parseStarLine(x);
    else if (x && typeof x === 'object' && typeof x.text === 'string') {
      it = { type: x.type === 'choice' ? 'choice' : 'text', text: cleanText(x.text, 300) };
      if (it.type === 'choice') it.o = (Array.isArray(x.o) ? x.o : []).map((s) => cleanText(s, 100));
    }
    if (!it || checkStarItem(it)) continue;
    if (!out.some((p) => p.text === it.text)) out.push(it);
    if (out.length >= STAR_MAX_CUSTOM) break;
  }
  return out;
}

export function normalizeStarOpts(o = {}) {
  const pack = STAR_PACKS.some((p) => p.id === o.pack) ? o.pack : 'mix';
  let count = STAR_COUNTS.includes(Number(o.count)) ? Number(o.count) : 10;
  // 10명이 넘어 8개로 줄였던 판을 ‘한 판 더’ 하면 다시 판단한다
  if (o.auto === true && count === 8) count = 10;
  const star = typeof o.star === 'string' ? o.star.slice(0, 12) : '';
  const code = String(o.code || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
  return { pack, count, star, code, custom: parseCustom(o.custom) };
}

function bankItem(x) {
  return x.type === 'choice' ? { id: x.id, type: 'choice', text: x.text, o: x.o.slice(), custom: false } : { id: x.id, type: 'text', text: x.text, ex: x.ex.slice(), custom: false };
}

// 질문 고르기: 우리끼리 질문을 먼저 넣고, 묶음(생일 등)이면 40%를 그 묶음 질문으로.
// 주관식은 판정에 시간이 걸려 8개 이상이면 두 개, 그보다 적으면 한 개만 넣고 첫 질문으로는 쓰지 않는다.
export function pickItems(ctx, o) {
  const custom = o.custom.slice(0, o.count).map((it, i) => Object.assign({ id: `c${i}`, custom: true }, it, it.o ? { o: it.o.slice() } : {}));
  const need = o.count - custom.length;
  let picked = [];
  if (need > 0) {
    const quota = Math.max(0, (o.count >= 8 ? 2 : 1) - custom.filter((x) => x.type === 'text').length);
    const occ = o.pack === 'mix' ? [] : STAR_BANK.filter((x) => x.occ === o.pack);
    const gen = STAR_BANK.filter((x) => x.occ === 'all');
    const nOcc = Math.min(occ.length, Math.round(need * 0.4));
    const pick = (pool, n) => (n > 0 ? pickFresh(ctx, 'star', pool, n) : []);
    const occText = pick(
      occ.filter((x) => x.type === 'text'),
      Math.min(quota ? 1 : 0, nOcc),
    );
    const genText = pick(
      gen.filter((x) => x.type === 'text'),
      Math.min(quota - occText.length, need - nOcc),
    );
    const occChoice = pick(
      occ.filter((x) => x.type === 'choice'),
      nOcc - occText.length,
    );
    const genChoice = pick(
      gen.filter((x) => x.type === 'choice'),
      need - occText.length - genText.length - occChoice.length,
    );
    picked = occText.concat(genText, occChoice, genChoice).map(bankItem);
  }
  const all = custom.concat(picked);
  const choices = shuffle(
    all.filter((x) => x.type === 'choice'),
    ctx.rand,
  );
  const texts = shuffle(
    all.filter((x) => x.type === 'text'),
    ctx.rand,
  );
  const out = choices.slice();
  const total = choices.length + texts.length;
  texts.forEach((t, k) => {
    const at = Math.min(out.length, Math.max(1, Math.round(((k + 1) * total) / (texts.length + 1)) - 1));
    out.splice(at, 0, t);
  });
  return out;
}

function init(g, pid) {
  g.scores[pid] ??= 0;
  g.hits[pid] ??= 0;
  g.hitTime[pid] ??= 0;
  g.answered[pid] ??= 0;
}

function cur(g) {
  return g.items[g.order[g.qi]];
}

function curAnswer(g) {
  return g.sa[g.order[g.qi]];
}

function answerText(item, a) {
  if (!a || a.skip) return '';
  return item.type === 'choice' ? item.o[a.v] : a.v;
}

function ranking(g, list = g.players) {
  return scoreRanking(list, g.scores, g.hits, g.hitTime);
}

function rankMap(g) {
  return Object.fromEntries(ranking(g).map((r) => [r.pid, r.rank]));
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

// ── 진행 ──
function toIntro(ctx) {
  const g = ctx.g;
  g.order = g.items.map((_, k) => k).filter((k) => g.sa[k] && !g.sa[k].skip);
  if (!g.order.length) {
    ctx.cancel('주인공이 답한 질문이 없어서 게임을 마쳤어요.');
    return;
  }
  g.phase = 'intro';
  ctx.setDeadline(ctx.timing(STAR_TIME.intro));
}

function startQ(ctx) {
  const g = ctx.g;
  addPending(g);
  g.qi += 1;
  g.phase = 'q';
  g.ans = {};
  g.marks = {};
  g.heart = null;
  g.judging = false;
  g.result = null;
  g.qStart = ctx.now();
  g.qTime = ctx.timing(cur(g).type === 'choice' ? STAR_TIME.choice : STAR_TIME.text);
  ctx.setDeadline(g.qTime);
}

function reveal(ctx) {
  const g = ctx.g;
  const item = cur(g);
  const sa = curAnswer(g);
  const nick = ctx.nick(g.star) || '주인공';
  g.prevRank = Object.assign({}, g.rankNow);
  const answered = g.players.filter((pid) => g.ans[pid]);
  for (const pid of answered) {
    init(g, pid);
    g.answered[pid] += 1;
  }
  g.phase = 'reveal';
  let ms = STAR_TIME.reveal;
  if (item.type === 'choice') {
    const dist = item.o.map(() => 0);
    const right = [];
    for (const pid of answered) {
      const a = g.ans[pid];
      dist[a.v] += 1;
      if (a.v === sa.v) {
        g.scores[pid] += RIGHT_POINTS;
        g.hits[pid] += 1;
        g.hitTime[pid] += a.t;
        right.push(pid);
      }
    }
    g.judging = false;
    g.result = { kind: 'choice', answer: sa.v, dist, right, total: answered.length };
    g.recap.push({ text: fillName(item.text, nick), type: 'choice', answer: item.o[sa.v], right: right.length, total: answered.length, heart: null, custom: !!item.custom });
    g.rankNow = rankMap(g);
    if (!answered.length) ms = STAR_TIME.none;
  } else {
    // 띄어쓰기·문장부호만 다른 같은 답은 미리 인정해 두고, 주인공이 고친다
    g.marks = {};
    for (const pid of answered) g.marks[pid] = { ok: sameAnswer(g.ans[pid].v, sa.v) };
    g.heart = null;
    g.result = { kind: 'text', answer: sa.v, total: answered.length, right: [] };
    g.judging = true;
    if (!answered.length) {
      finishJudge(ctx);
      ms = STAR_TIME.none;
    } else ms = STAR_TIME.judge;
  }
  g.rTime = ctx.timing(ms);
  ctx.setDeadline(g.rTime);
}

function finishJudge(ctx) {
  const g = ctx.g;
  if (!g.judging) return;
  const item = cur(g);
  const nick = ctx.nick(g.star) || '주인공';
  g.judging = false;
  const right = [];
  for (const pid of g.players) {
    const mk = g.marks[pid];
    if (!mk || !mk.ok || !g.ans[pid]) continue;
    g.scores[pid] += RIGHT_POINTS;
    g.hits[pid] += 1;
    g.hitTime[pid] += g.ans[pid].t;
    right.push(pid);
  }
  const heart = g.heart && g.marks[g.heart] && g.players.includes(g.heart) ? g.heart : null;
  if (heart) g.scores[heart] += HEART_POINTS;
  g.heart = heart;
  g.result.right = right;
  g.result.heart = heart;
  g.recap.push({
    text: fillName(item.text, nick),
    type: 'text',
    answer: curAnswer(g).v,
    right: right.length,
    total: g.result.total,
    heart: heart ? Object.assign(ctx.player(heart), { v: g.ans[heart].v }) : null,
    custom: !!item.custom,
  });
  g.rankNow = rankMap(g);
  g.rTime = ctx.timing(g.result.total ? STAR_TIME.judged : STAR_TIME.none);
  ctx.setDeadline(g.rTime);
}

function toFinal(ctx) {
  const g = ctx.g;
  const list = ranking(
    g,
    g.players.filter((pid) => g.answered[pid] > 0),
  );
  g.final = {
    best: list.slice(0, 5).map((r) => ({ pid: r.pid, score: r.score, rank: r.rank, nc: r.nc })),
    played: g.recap.length,
  };
  g.rankNow = Object.fromEntries(list.map((r) => [r.pid, r.rank]));
  g.phase = 'final';
  ctx.setDeadline(ctx.timing(STAR_TIME.final));
}

function done(ctx) {
  const g = ctx.g;
  const list = ranking(
    g,
    g.players.filter((pid) => g.answered[pid] > 0),
  );
  ctx.finish({
    ranking: list.map((r) => ({ pid: r.pid, rank: r.rank, score: r.score, nc: r.nc })),
    unit: '점',
    pp: 'rank',
    also: [g.star],
    summary: {
      pack: g.opts.pack,
      packLabel: g.setTitle || starPackLabel(g.opts.pack),
      star: ctx.player(g.star),
      count: g.order.length,
      played: g.recap.length,
      recap: g.recap.map((r) => Object.assign({}, r)),
    },
  });
}

function advance(ctx) {
  const g = ctx.g;
  if (g.phase === 'prep') toIntro(ctx);
  else if (g.phase === 'intro') startQ(ctx);
  else if (g.phase === 'q') reveal(ctx);
  else if (g.phase === 'reveal') {
    if (g.judging) finishJudge(ctx);
    else if (g.qi < g.order.length - 1) startQ(ctx);
    else toFinal(ctx);
  } else if (g.phase === 'final') done(ctx);
}

function checkAll(ctx) {
  const g = ctx.g;
  if (g.phase !== 'q') return;
  const live = g.players.filter((pid) => ctx.online(pid));
  if (live.length && live.every((pid) => g.ans[pid])) reveal(ctx);
}

function starInput(ctx, m) {
  const g = ctx.g;
  if (g.phase === 'prep') {
    if (m.t === 'sa') {
      const k = Number(m.k);
      const it = g.items[k];
      if (!Number.isInteger(k) || !it) return false;
      if (m.skip) {
        g.sa[k] = { skip: true };
        return true;
      }
      if (it.type === 'choice') {
        const v = Number(m.v);
        if (!Number.isInteger(v) || v < 0 || v >= it.o.length) return false;
        g.sa[k] = { v };
      } else {
        const v = cleanText(m.v, STAR_ANS_MAX + 20);
        const bad = checkAnswerText(v);
        if (bad) {
          ctx.note(g.star, bad);
          return false;
        }
        g.sa[k] = { v };
      }
      return true;
    }
    if (m.t === 'sdone') {
      if (!g.items.some((_, k) => g.sa[k] && !g.sa[k].skip)) {
        ctx.note(g.star, '한 문제 이상 답해 주세요.');
        return false;
      }
      toIntro(ctx);
      return true;
    }
    return false;
  }
  if (g.phase === 'reveal' && g.judging) {
    if (m.t === 'mark' && g.marks[m.pid]) {
      g.marks[m.pid].ok = !g.marks[m.pid].ok;
      return true;
    }
    if (m.t === 'heart' && g.marks[m.pid]) {
      g.heart = g.heart === m.pid ? null : m.pid;
      return true;
    }
    if (m.t === 'judged') {
      finishJudge(ctx);
      return true;
    }
  }
  return false;
}

function pubResult(g) {
  const r = g.result;
  if (!r) return null;
  if (r.kind === 'choice') return r;
  return {
    kind: 'text',
    answer: r.answer,
    total: r.total,
    judging: g.judging,
    right: r.right,
    heart: g.judging ? g.heart : r.heart,
    guesses: g.players.filter((pid) => g.ans[pid]).map((pid) => ({ pid, v: g.ans[pid].v, ok: !!(g.marks[pid] && g.marks[pid].ok) })),
  };
}

export const star = {
  id: 'star',
  name: '주인공 퀴즈',
  min: 2,

  start(ctx, opts, extra) {
    const o = normalizeStarOpts(opts);
    const online = ctx.onlinePlayers();
    if (!o.star || !online.includes(o.star)) return '주인공을 골라 주세요. 지금 방에 들어와 있는 사람만 주인공이 될 수 있어요.';
    const friends = online.filter((pid) => pid !== o.star);
    if (!friends.length) return '주인공 말고 맞힐 친구가 한 명 이상 있어야 해요.';
    const set = extra && extra.set && Array.isArray(extra.set.items) ? extra.set : null;
    if (!set && o.count === 10 && online.length >= 10) {
      o.count = 8;
      o.auto = true;
      ctx.note(ctx.s.host, '10명 이상이라 시간을 맞추려고 질문을 8개로 줄였어요.');
    }
    const items = set
      ? set.items.slice(0, STAR_SET_MAX).map((it, i) => Object.assign({ id: `s${i}`, custom: true }, it, it.o ? { o: it.o.slice() } : {}))
      : pickItems(ctx, o);
    if (!items.length) return '질문을 불러오지 못했어요.';
    const g = ctx.g;
    Object.assign(g, {
      opts: o,
      setTitle: set ? set.title || '' : '',
      star: o.star,
      items,
      sa: {},
      order: [],
      qi: -1,
      phase: 'prep',
      players: friends,
      pending: [],
      ans: {},
      marks: {},
      heart: null,
      judging: false,
      result: null,
      scores: {},
      hits: {},
      hitTime: {},
      answered: {},
      rankNow: {},
      prevRank: {},
      recap: [],
      final: null,
      qStart: ctx.now(),
      qTime: ctx.timing(Math.max(STAR_TIME.prepMin, STAR_TIME.prepPer * items.length)),
      rTime: 0,
    });
    for (const pid of friends) init(g, pid);
    ctx.setDeadline(g.qTime);
    return '';
  },

  input(ctx, pid, m) {
    const g = ctx.g;
    if (pid === g.star) return starInput(ctx, m);
    if (m.t !== 'guess' || g.phase !== 'q') return false;
    if (!g.players.includes(pid) || g.ans[pid]) return false;
    const item = cur(g);
    let v;
    if (item.type === 'choice') {
      v = Number(m.v);
      if (!Number.isInteger(v) || v < 0 || v >= item.o.length) return false;
    } else {
      v = cleanText(m.v, STAR_ANS_MAX + 20);
      const bad = checkAnswerText(v);
      if (bad) {
        ctx.note(pid, bad);
        return false;
      }
    }
    g.ans[pid] = { v, t: Math.max(0, ctx.now() - g.qStart) };
    checkAll(ctx);
    return true;
  },

  timeout(ctx) {
    advance(ctx);
  },

  next(ctx) {
    advance(ctx);
  },

  // 끝내기: 아직 공개한 질문이 없으면 취소, 아니면 공개한 데까지로 마감
  end(ctx) {
    const g = ctx.g;
    if (g.judging) finishJudge(ctx);
    if (!g.recap.length) return 'cancel';
    done(ctx);
    return '';
  },

  join(ctx, pid) {
    const g = ctx.g;
    if (pid === g.star || g.players.includes(pid) || g.pending.includes(pid) || g.phase === 'final') return;
    if (g.phase === 'q') g.pending.push(pid);
    else {
      g.players.push(pid);
      init(g, pid);
    }
  },

  leave(ctx) {
    checkAll(ctx);
  },

  remove(ctx, pid) {
    const g = ctx.g;
    if (pid === g.star) {
      if (g.phase === 'prep' || g.phase === 'intro') ctx.cancel('주인공이 방을 나가서 게임을 마쳤어요.');
      else if (g.judging) finishJudge(ctx);
      return;
    }
    g.players = g.players.filter((x) => x !== pid);
    g.pending = g.pending.filter((x) => x !== pid);
    delete g.ans[pid];
    delete g.marks[pid];
    if (g.heart === pid) g.heart = null;
    checkAll(ctx);
  },

  pub(ctx) {
    const g = ctx.g;
    const show = g.phase === 'q' || g.phase === 'reveal';
    const item = show ? cur(g) : null;
    const nick = ctx.nick(g.star) || '주인공';
    let top = null;
    if (g.phase === 'reveal' && !g.judging) {
      top = ranking(g)
        .slice(0, 5)
        .map((r) => ({ pid: r.pid, score: r.score, rank: r.rank, delta: g.prevRank[r.pid] ? g.prevRank[r.pid] - r.rank : 0 }));
    }
    return {
      id: 'star',
      phase: g.phase,
      pack: g.opts.pack,
      packLabel: g.setTitle || starPackLabel(g.opts.pack),
      star: g.star,
      i: g.qi,
      n: g.phase === 'prep' ? g.items.length : g.order.length,
      prep: g.phase === 'prep' ? { n: g.items.length, done: Object.keys(g.sa).length } : null,
      q: item ? { text: fillName(item.text, nick), type: item.type, o: item.o || null, custom: !!item.custom } : null,
      lastQ: g.qi === g.order.length - 1,
      players: g.players.slice(),
      answered: g.phase === 'q' ? g.players.filter((pid) => g.ans[pid]) : [],
      qTime: g.qTime,
      rTime: g.phase === 'reveal' ? g.rTime : 0,
      result: g.phase === 'reveal' ? pubResult(g) : null,
      top,
      final: g.phase === 'final' ? g.final : null,
    };
  },

  priv(ctx, pid) {
    const g = ctx.g;
    const show = g.phase === 'q' || g.phase === 'reveal';
    if (pid === g.star) {
      const nick = ctx.nick(g.star) || '주인공';
      return {
        isStar: true,
        inGame: true,
        items:
          g.phase === 'prep'
            ? g.items.map((it, k) => ({ k, text: fillName(it.text, nick), type: it.type, o: it.o || null, hint: it.ex && it.ex.length ? it.ex.slice(0, 2).join(', ') : '' }))
            : null,
        sa: g.phase === 'prep' ? JSON.parse(JSON.stringify(g.sa)) : null,
        mine: show ? answerText(cur(g), curAnswer(g)) : null,
      };
    }
    const a = show ? g.ans[pid] : null;
    let res = null;
    if (g.phase === 'reveal' && !g.judging && a) {
      const right = (g.result.right || []).includes(pid);
      const heart = g.result.heart === pid;
      res = { right, heart, gain: (right ? RIGHT_POINTS : 0) + (heart ? HEART_POINTS : 0) };
    }
    return {
      isStar: false,
      inGame: g.players.includes(pid),
      pending: g.pending.includes(pid),
      mine: a ? a.v : null,
      res,
      score: g.scores[pid] || 0,
      rank: (g.rankNow && g.rankNow[pid]) || null,
    };
  },
};
