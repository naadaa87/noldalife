// G05 라이어 게임 — 모두 같은 제시어를 받지만 라이어만 모른다.
// 제시어 확인 → 한 사람씩 설명(1~2바퀴) → 토론 → 투표(동점이면 결선) → 지목 공개 → 라이어의 제시어 맞히기 → 라운드 결과
import { shuffle, tally, scoreRanking, pickFresh } from './kit.js';
import { LIAR_TOPICS, LIAR_WORDS, liarTopicLabel, wordsOf } from '../content/liar-bank.js';
import { checkHint, hasWord, LIAR_HINT_MAX } from './liar-check.js';
import { cleanText } from '../lib/filter.js';

export const LIAR_TIME = {
  word: 25000, // 제시어 확인
  turn: 20000, // 한 사람 설명(말로)
  turnText: 35000, // 한 사람 설명(글로)
  discuss: 60000, // 토론
  vote: 30000,
  runoff: 20000,
  accuse: 7000, // 지목 공개(두구두구 → 결과)
  accuseNone: 5000,
  guess: 30000, // 라이어의 마지막 기회
  result: 15000,
};
export const LIAR_MIN = 3;
export const LIAR_MAX = 12; // 한 라운드에 설명하는 최대 인원. 넘으면 나머지는 관객
export const LIAR_ROUNDS = [1, 2, 3];
export const GUESS_N = 8;
export const CATCH_POINTS = 1; // 라이어를 잡으면 시민 각자
export const LIAR_POINTS = 3; // 라이어가 살아남거나 역전하면
export const PREDICT_POINTS = 1; // 관객이 라이어를 맞히면

export const LIAR_MODES = [
  { id: 'basic', label: '기본', hint: '라이어는 주제만 알고 제시어는 몰라요.' },
  { id: 'fool', label: '바보 라이어', hint: '라이어도 같은 주제의 다른 제시어를 받아요. 자기가 라이어인지 몰라요.' },
];
export const LIAR_SAYS = [
  { id: 'voice', label: '말로 설명', hint: '차례가 되면 제시어를 한 문장으로 말해요.' },
  { id: 'text', label: '글로 설명', hint: '폰에 한 줄로 적으면 TV에 떠요. 늦은 밤 조용히 하기 좋아요.' },
];

export function autoLiars(n) {
  return n >= 9 ? 2 : 1;
}

export function autoLaps(n) {
  return n <= 6 ? 2 : 1;
}

export function normalizeLiarOpts(o = {}) {
  const topic = o.topic === 'mix' || LIAR_TOPICS.some((t) => t.id === o.topic) ? o.topic : 'mix';
  return {
    topic,
    mode: o.mode === 'fool' ? 'fool' : 'basic',
    say: o.say === 'text' ? 'text' : 'voice',
    liars: [1, 2].includes(Number(o.liars)) ? Number(o.liars) : 'auto',
    laps: [1, 2].includes(Number(o.laps)) ? Number(o.laps) : 'auto',
    rounds: LIAR_ROUNDS.includes(Number(o.rounds)) ? Number(o.rounds) : 1,
  };
}

// 득표 순위에서 위쪽 k명을 고른다. 경계에서 표가 같으면 결선 후보(tied)로 돌린다.
export function pickTop(list, k) {
  const ranked = list.filter((r) => r.n > 0);
  if (ranked.length <= k) return { sure: ranked.map((r) => r.pid), tied: [], slots: 0 };
  const edge = ranked[k - 1].n;
  if (ranked[k].n !== edge) return { sure: ranked.slice(0, k).map((r) => r.pid), tied: [], slots: 0 };
  const sure = ranked.filter((r) => r.n > edge).map((r) => r.pid);
  const tied = ranked.filter((r) => r.n === edge).map((r) => r.pid);
  return { sure, tied, slots: k - sure.length };
}

function live(ctx, pid) {
  return ctx.online(pid) && !ctx.g.gone.includes(pid);
}

function inRound(g) {
  return g.players.filter((p) => !g.gone.includes(p));
}

// 투표에서 골라야 하는 사람 수
function needPicks(g, pid) {
  const k = g.liars.length;
  if (g.phase === 'runoff') {
    const avail = g.runoff.cands.filter((c) => c !== pid && !g.gone.includes(c)).length;
    return Math.min(g.runoff.slots, avail);
  }
  if (g.audience.includes(pid)) return Math.min(k, inRound(g).length);
  return Math.min(k, inRound(g).length - 1);
}

function myWord(g, pid) {
  if (g.audience.includes(pid)) return g.word;
  if (!g.liars.includes(pid)) return g.word;
  return g.opts.mode === 'fool' ? g.fool : null;
}

// ── 라운드 준비 ──
function newRound(ctx) {
  const g = ctx.g;
  const o = g.opts;
  const online = ctx.onlinePlayers();
  if (online.length < LIAR_MIN) return `라이어 게임은 ${LIAR_MIN}명 이상이 있어야 해요.`;
  // 12명이 넘으면 지난 라운드 관객부터 설명 자리에 넣고 나머지는 섞는다
  let players = online;
  let audience = [];
  if (online.length > LIAR_MAX) {
    const first = online.filter((p) => g.lastAudience.includes(p));
    const rest = shuffle(
      online.filter((p) => !g.lastAudience.includes(p)),
      ctx.rand,
    );
    const pick = new Set(first.concat(rest).slice(0, LIAR_MAX));
    players = online.filter((p) => pick.has(p));
    audience = online.filter((p) => !pick.has(p));
  }
  const n = players.length;
  let k = o.liars === 'auto' ? autoLiars(n) : o.liars;
  if (k === 2 && n < 6) {
    k = 1;
    if (g.round < 0) ctx.note(ctx.s.host, '라이어 2명은 6명 이상일 때 할 수 있어서 1명으로 시작했어요.');
  }
  // 이번 판에서 아직 라이어를 안 해 본 사람 위주로, 방 전체에서도 고르게 돌아가도록
  const fresh = players.filter((p) => !g.wasLiar.includes(p));
  const pool = fresh.length >= k ? fresh : players;
  const liars = pickFresh(
    ctx,
    'liar-who',
    pool.map((pid) => ({ id: pid })),
    k,
  ).map((x) => x.id);
  // 제시어: 고른 주제에서, ‘아무 주제나’면 이번 판에 안 나온 주제에서
  let wpool = o.topic === 'mix' ? LIAR_WORDS.filter((w) => !g.usedTopics.includes(w.topic)) : wordsOf(o.topic);
  if (!wpool.length) wpool = LIAR_WORDS;
  const [w] = pickFresh(ctx, 'liar', wpool, 1, 900);
  const others = wordsOf(w.topic).filter((x) => x.word !== w.word);
  const fool = o.mode === 'fool' ? shuffle(others, ctx.rand)[0].word : null;
  const laps = o.laps === 'auto' ? autoLaps(n) : o.laps;

  g.round += 1;
  Object.assign(g, {
    phase: 'word',
    players,
    audience,
    gone: [],
    liars,
    topic: w.topic,
    word: w.word,
    fool,
    seen: {},
    order: shuffle(players, ctx.rand),
    laps,
    turn: -1,
    speaker: null,
    lap: 0,
    said: [],
    votes: {},
    preds: {},
    tally: [],
    runoff: null,
    sure: [],
    accused: [],
    accuseInfo: [],
    guessers: [],
    options: [],
    guesses: {},
    outcome: null,
    pTime: ctx.timing(LIAR_TIME.word),
    tTime: 0,
  });
  g.usedTopics.push(w.topic);
  for (const p of liars) if (!g.wasLiar.includes(p)) g.wasLiar.push(p);
  g.lastAudience = audience;
  for (const p of players.concat(audience)) {
    g.scores[p] ??= 0;
    if (!g.everyone.includes(p)) g.everyone.push(p);
  }
  ctx.setDeadline(g.pTime);
  return '';
}

// ── 진행 ──
function checkSeen(ctx) {
  const g = ctx.g;
  if (g.phase !== 'word') return;
  const need = inRound(g).filter((p) => live(ctx, p));
  if (need.length && need.every((p) => g.seen[p])) startTalk(ctx);
}

function startTalk(ctx) {
  const g = ctx.g;
  g.phase = 'talk';
  g.turn = -1;
  nextTurn(ctx);
}

function nextTurn(ctx) {
  const g = ctx.g;
  const total = g.order.length * g.laps;
  let t = g.turn + 1;
  while (t < total && !live(ctx, g.order[t % g.order.length])) t += 1;
  if (t >= total) {
    startDiscuss(ctx);
    return;
  }
  g.turn = t;
  g.speaker = g.order[t % g.order.length];
  g.lap = Math.floor(t / g.order.length);
  g.tTime = ctx.timing(g.opts.say === 'text' ? LIAR_TIME.turnText : LIAR_TIME.turn);
  ctx.setDeadline(g.tTime);
}

// 글로 설명할 때 시간 안에 못 적은 차례는 빈칸으로 남긴다
function missTurn(g) {
  if (g.opts.say !== 'text' || !g.speaker) return;
  if (!g.said.some((x) => x.turn === g.turn)) g.said.push({ pid: g.speaker, v: '', miss: true, lap: g.lap, turn: g.turn });
}

function startDiscuss(ctx) {
  const g = ctx.g;
  g.phase = 'discuss';
  g.speaker = null;
  g.pTime = ctx.timing(LIAR_TIME.discuss);
  ctx.setDeadline(g.pTime);
}

function startVote(ctx) {
  const g = ctx.g;
  g.phase = 'vote';
  g.votes = {};
  g.preds = {};
  g.pTime = ctx.timing(LIAR_TIME.vote);
  ctx.setDeadline(g.pTime);
}

function voteDone(ctx) {
  const g = ctx.g;
  const voters = inRound(g).filter((p) => live(ctx, p));
  if (g.phase === 'runoff') return voters.every((p) => (g.runoff.votes[p] || []).length >= needPicks(g, p));
  const fans = g.audience.filter((p) => live(ctx, p));
  return voters.every((p) => (g.votes[p] || []).length >= needPicks(g, p)) && fans.every((p) => (g.preds[p] || []).length >= needPicks(g, p));
}

function checkVotes(ctx) {
  const g = ctx.g;
  if (g.phase !== 'vote' && g.phase !== 'runoff') return;
  if (!voteDone(ctx)) return;
  if (g.phase === 'vote') closeVote(ctx);
  else closeRunoff(ctx);
}

function closeVote(ctx) {
  const g = ctx.g;
  const cands = inRound(g);
  const t = tally(
    cands.flatMap((p) => g.votes[p] || []),
    cands,
  );
  g.tally = t.list;
  const res = pickTop(t.list, g.liars.length);
  if (res.tied.length) {
    g.phase = 'runoff';
    g.sure = res.sure;
    g.runoff = { cands: res.tied, slots: res.slots, votes: {}, tally: [], stillTied: false };
    g.pTime = ctx.timing(LIAR_TIME.runoff);
    ctx.setDeadline(g.pTime);
    return;
  }
  g.accused = res.sure;
  toAccuse(ctx);
}

function closeRunoff(ctx) {
  const g = ctx.g;
  const r = g.runoff;
  const cands = r.cands.filter((c) => !g.gone.includes(c));
  const t = tally(
    inRound(g).flatMap((p) => r.votes[p] || []),
    cands,
  );
  r.tally = t.list;
  const res = pickTop(t.list, r.slots);
  // 결선에서도 표가 같으면 그 자리는 아무도 지목하지 않는다(라이어에게 유리)
  r.stillTied = res.tied.length > 0;
  g.accused = g.sure.concat(res.sure);
  toAccuse(ctx);
}

function toAccuse(ctx) {
  const g = ctx.g;
  g.accused = g.accused.filter((p) => !g.gone.includes(p));
  g.phase = 'accuse';
  g.accuseInfo = g.accused.map((pid) => ({ pid, liar: g.liars.includes(pid) }));
  g.pTime = ctx.timing(g.accused.length ? LIAR_TIME.accuse : LIAR_TIME.accuseNone);
  ctx.setDeadline(g.pTime);
}

function afterAccuse(ctx) {
  const g = ctx.g;
  const caught = g.accused.filter((p) => g.liars.includes(p));
  if (!caught.length) {
    finishRound(ctx);
    return;
  }
  // 마지막 기회: 같은 주제의 제시어 8개 중에서 진짜 제시어 고르기(바보 라이어가 받은 말은 빼고)
  const others = shuffle(
    wordsOf(g.topic).filter((x) => x.word !== g.word && x.word !== g.fool),
    ctx.rand,
  )
    .slice(0, GUESS_N - 1)
    .map((x) => x.word);
  g.options = shuffle(others.concat(g.word), ctx.rand);
  g.guessers = caught;
  g.guesses = {};
  g.phase = 'guess';
  g.pTime = ctx.timing(LIAR_TIME.guess);
  ctx.setDeadline(g.pTime);
}

function checkGuess(ctx) {
  const g = ctx.g;
  if (g.phase !== 'guess') return;
  const need = g.guessers.filter((p) => live(ctx, p));
  if (need.every((p) => g.guesses[p])) finishRound(ctx);
}

function finishRound(ctx) {
  const g = ctx.g;
  const citizens = inRound(g).filter((p) => !g.liars.includes(p));
  const gain = {};
  const add = (pid, n) => {
    gain[pid] = (gain[pid] || 0) + n;
    g.scores[pid] = (g.scores[pid] || 0) + n;
  };
  const liars = g.liars.map((pid) => {
    const accused = g.accused.includes(pid);
    const gs = g.guesses[pid];
    const result = !accused ? 'escape' : gs && gs.ok ? 'reverse' : 'caught';
    if (result === 'caught') citizens.forEach((c) => add(c, CATCH_POINTS));
    else if (!g.gone.includes(pid)) add(pid, LIAR_POINTS);
    return { pid, result, guess: gs ? g.options[gs.v] : null };
  });
  const preds = {};
  for (const a of g.audience) {
    const picks = g.preds[a] || [];
    const hits = picks.filter((p) => g.liars.includes(p)).length;
    preds[a] = { picks: picks.slice(), hits };
    if (hits) add(a, hits * PREDICT_POINTS);
  }
  const caught = liars.filter((l) => l.result === 'caught').length;
  const win = caught === liars.length ? 'citizens' : caught === 0 ? 'liars' : 'split';
  g.outcome = { liars, gain, preds, win };
  g.recap.push({
    round: g.round + 1,
    topic: g.topic,
    topicLabel: liarTopicLabel(g.topic),
    word: g.word,
    fool: g.fool,
    win,
    liars: liars.map((l) => Object.assign(ctx.player(l.pid), { result: l.result, guess: l.guess })),
    accused: g.accused.slice(),
    players: inRound(g).length,
  });
  g.phase = 'result';
  g.speaker = null;
  g.pTime = ctx.timing(LIAR_TIME.result);
  ctx.setDeadline(g.pTime);
}

function done(ctx) {
  const g = ctx.g;
  const list = scoreRanking(
    g.everyone.filter((p) => ctx.s.players[p] && !g.dropped.includes(p)),
    g.scores,
  );
  ctx.finish({
    ranking: list.map((r) => ({ pid: r.pid, rank: r.rank, score: r.score })),
    unit: '점',
    pp: 'rank',
    ppZero: true,
    summary: {
      topic: g.opts.topic,
      topicLabel: g.opts.topic === 'mix' ? '아무 주제나' : liarTopicLabel(g.opts.topic),
      mode: g.opts.mode,
      say: g.opts.say,
      rounds: g.recap.length,
      recap: g.recap.map((r) => Object.assign({}, r, { liars: r.liars.map((l) => Object.assign({}, l)) })),
    },
  });
}

function advance(ctx) {
  const g = ctx.g;
  switch (g.phase) {
    case 'word':
      startTalk(ctx);
      break;
    case 'talk':
      missTurn(g);
      nextTurn(ctx);
      break;
    case 'discuss':
      startVote(ctx);
      break;
    case 'vote':
      closeVote(ctx);
      break;
    case 'runoff':
      closeRunoff(ctx);
      break;
    case 'accuse':
      afterAccuse(ctx);
      break;
    case 'guess':
      finishRound(ctx);
      break;
    case 'result':
      if (g.round < g.rounds - 1 && !newRound(ctx)) break;
      done(ctx);
      break;
    default:
  }
}

// 라운드를 이어 갈 수 없을 때: 끝낸 라운드가 있으면 거기까지로 마감, 없으면 취소
function stop(ctx, msg) {
  const g = ctx.g;
  if (g.recap.length) {
    if (msg) ctx.note(ctx.s.host, msg);
    done(ctx);
  } else ctx.cancel(msg);
}

export const liar = {
  id: 'liar',
  name: '라이어 게임',
  min: LIAR_MIN,

  start(ctx, opts) {
    const o = normalizeLiarOpts(opts);
    const g = ctx.g;
    Object.assign(g, {
      opts: o,
      round: -1,
      rounds: o.rounds,
      scores: {},
      everyone: [],
      dropped: [],
      recap: [],
      usedTopics: [],
      wasLiar: [],
      lastAudience: [],
      gone: [],
      players: [],
      audience: [],
      liars: [],
    });
    return newRound(ctx);
  },

  input(ctx, pid, m) {
    const g = ctx.g;
    const isPlayer = inRound(g).includes(pid);
    const isFan = g.audience.includes(pid);
    if (m.t === 'seen') {
      if (g.phase !== 'word' || (!isPlayer && !isFan) || g.seen[pid]) return false;
      g.seen[pid] = true;
      checkSeen(ctx);
      return true;
    }
    if (m.t === 'said') {
      if (g.phase !== 'talk' || pid !== g.speaker) return false;
      if (g.opts.say === 'text') {
        const v = cleanText(m.v, LIAR_HINT_MAX + 20);
        const bad = checkHint(v);
        if (bad) {
          ctx.note(pid, bad);
          return false;
        }
        const mine = myWord(g, pid);
        if (mine && hasWord(v, mine)) {
          ctx.note(pid, '제시어를 그대로 쓰면 안 돼요. 다르게 설명해 주세요.');
          return false;
        }
        g.said.push({ pid, v, lap: g.lap, turn: g.turn });
      }
      nextTurn(ctx);
      return true;
    }
    if (m.t === 'skip') {
      // 방장: 남은 설명을 건너뛰고 토론으로
      if (!ctx.isHost(pid) || g.phase !== 'talk') return false;
      missTurn(g);
      startDiscuss(ctx);
      return true;
    }
    if (m.t === 'vote') {
      if (g.phase !== 'vote' && g.phase !== 'runoff') return false;
      if (!isPlayer && !(isFan && g.phase === 'vote')) return false;
      const raw = Array.isArray(m.v) ? m.v : [m.v];
      const cands = g.phase === 'runoff' ? g.runoff.cands : inRound(g);
      const allowed = cands.filter((c) => c !== pid && !g.gone.includes(c));
      const picks = [...new Set(raw.map((x) => String(x)))].filter((c) => allowed.includes(c)).slice(0, needPicks(g, pid));
      if (!picks.length) return false;
      if (g.phase === 'runoff') g.runoff.votes[pid] = picks;
      else if (isPlayer) g.votes[pid] = picks;
      else g.preds[pid] = picks;
      checkVotes(ctx);
      return true;
    }
    if (m.t === 'guess') {
      if (g.phase !== 'guess' || !g.guessers.includes(pid) || g.guesses[pid]) return false;
      const v = Number(m.v);
      if (!Number.isInteger(v) || v < 0 || v >= g.options.length) return false;
      g.guesses[pid] = { v, ok: g.options[v] === g.word };
      checkGuess(ctx);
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

  // 끝내기: 끝낸 라운드가 있으면 거기까지로 마감, 없으면 취소
  end(ctx) {
    const g = ctx.g;
    if (g.phase === 'result' || g.recap.length) {
      done(ctx);
      return '';
    }
    return 'cancel';
  },

  // 라운드 중간에 들어온 사람은 관객으로(제시어는 보이고, 라이어 예측을 할 수 있다). 다음 라운드부터 설명에 참여
  join(ctx, pid) {
    const g = ctx.g;
    if (g.phase === 'result' || g.players.includes(pid) || g.audience.includes(pid)) return;
    g.audience.push(pid);
    g.scores[pid] ??= 0;
    if (!g.everyone.includes(pid)) g.everyone.push(pid);
  },

  leave(ctx) {
    checkSeen(ctx);
    checkVotes(ctx);
    checkGuess(ctx);
  },

  remove(ctx, pid) {
    const g = ctx.g;
    g.dropped.push(pid);
    if (g.audience.includes(pid)) {
      g.audience = g.audience.filter((x) => x !== pid);
      delete g.preds[pid];
      checkVotes(ctx);
      return;
    }
    if (!g.players.includes(pid) || g.phase === 'result') return;
    if (g.liars.includes(pid)) {
      stop(ctx, '라이어가 방을 나가서 이번 라운드는 여기서 마쳤어요.');
      return;
    }
    g.gone.push(pid);
    if (inRound(g).length < LIAR_MIN) {
      stop(ctx, '사람이 줄어서 라이어 게임을 마쳤어요.');
      return;
    }
    delete g.votes[pid];
    for (const k of Object.keys(g.votes)) g.votes[k] = g.votes[k].filter((x) => x !== pid);
    for (const k of Object.keys(g.preds)) g.preds[k] = g.preds[k].filter((x) => x !== pid);
    if (g.runoff) {
      delete g.runoff.votes[pid];
      for (const k of Object.keys(g.runoff.votes)) g.runoff.votes[k] = g.runoff.votes[k].filter((x) => x !== pid);
    }
    if (g.phase === 'talk' && g.speaker === pid) nextTurn(ctx);
    checkSeen(ctx);
    checkVotes(ctx);
  },

  pub(ctx) {
    const g = ctx.g;
    const ph = g.phase;
    const after = ph === 'accuse' || ph === 'guess' || ph === 'result';
    const voting = ph === 'vote' || ph === 'runoff';
    const voters = inRound(g);
    let result = null;
    if (ph === 'result' && g.outcome) {
      result = {
        word: g.word,
        fool: g.fool,
        liars: g.outcome.liars,
        win: g.outcome.win,
        gain: g.outcome.gain,
        votes: voters.map((p) => ({ pid: p, to: g.votes[p] || [] })),
        preds: g.audience.map((p) => ({ pid: p, to: (g.outcome.preds[p] || {}).picks || [], hits: (g.outcome.preds[p] || {}).hits || 0 })),
      };
    }
    return {
      id: 'liar',
      phase: ph,
      i: g.round,
      round: g.round,
      rounds: g.rounds,
      topic: g.topic,
      topicLabel: liarTopicLabel(g.topic),
      mode: g.opts.mode,
      say: g.opts.say,
      nLiars: g.liars.length,
      players: g.players.slice(),
      audience: g.audience.slice(),
      gone: g.gone.slice(),
      pTime: g.pTime,
      seen: ph === 'word' ? Object.keys(g.seen) : [],
      order: g.order.slice(),
      laps: g.laps,
      turn: ph === 'talk' ? { idx: g.turn, pid: g.speaker, lap: g.lap, total: g.order.length * g.laps, time: g.tTime } : null,
      said: g.opts.say === 'text' ? g.said.map((x) => ({ pid: x.pid, v: x.v, miss: !!x.miss, lap: x.lap })) : [],
      voted: voting ? voters.filter((p) => ((ph === 'runoff' ? g.runoff.votes[p] : g.votes[p]) || []).length) : [],
      fanVoted: ph === 'vote' ? g.audience.filter((p) => (g.preds[p] || []).length) : [],
      runoff: g.runoff ? { cands: g.runoff.cands.slice(), slots: g.runoff.slots, tally: after ? g.runoff.tally : [], stillTied: after ? g.runoff.stillTied : false } : null,
      sure: ph === 'runoff' || after ? g.sure.slice() : [],
      tally: ph === 'runoff' || after ? g.tally : [],
      accused: after ? g.accuseInfo : [],
      guess: ph === 'guess' || ph === 'result' ? { who: g.guessers.slice(), options: g.options.slice(), done: Object.keys(g.guesses) } : null,
      result,
      board:
        ph === 'result'
          ? scoreRanking(
              g.everyone.filter((p) => ctx.s.players[p] && !g.dropped.includes(p)),
              g.scores,
            )
              .slice(0, 8)
              .map((r) => ({ pid: r.pid, score: r.score, rank: r.rank }))
          : null,
    };
  },

  priv(ctx, pid) {
    const g = ctx.g;
    const isPlayer = g.players.includes(pid);
    const isFan = g.audience.includes(pid);
    const out = { role: isPlayer ? 'player' : isFan ? 'audience' : 'none', score: g.scores[pid] || 0 };
    if (isPlayer) {
      // 바보 라이어는 시민과 똑같은 모양으로 받는다(자기가 라이어인지 모르게)
      if (g.liars.includes(pid) && g.opts.mode === 'basic') {
        out.liar = true;
        out.word = null;
      } else out.word = myWord(g, pid);
      out.seen = !!g.seen[pid];
      out.myTurn = g.phase === 'talk' && g.speaker === pid;
      out.vote = (g.phase === 'runoff' ? g.runoff.votes[pid] : g.votes[pid]) || [];
    } else if (isFan) {
      out.word = g.word;
      out.seen = !!g.seen[pid];
      out.vote = g.preds[pid] || [];
    }
    if (g.phase === 'vote' || g.phase === 'runoff') out.need = isPlayer || (isFan && g.phase === 'vote') ? needPicks(g, pid) : 0;
    if (g.phase === 'guess' && g.guessers.includes(pid)) {
      out.guessing = true;
      out.guessV = g.guesses[pid] ? g.guesses[pid].v : null;
    }
    if (g.phase === 'result' && g.outcome) {
      const l = g.outcome.liars.find((x) => x.pid === pid);
      out.res = { liar: !!l, result: l ? l.result : null, gain: g.outcome.gain[pid] || 0, hits: isFan ? (g.outcome.preds[pid] || {}).hits || 0 : 0 };
    }
    return out;
  },
};
