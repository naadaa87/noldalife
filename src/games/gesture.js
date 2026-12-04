// G08 몸으로 말해요 — 팀 대결. 설명하는 사람 폰에만 제시어가 뜨고, 말없이 몸짓으로 설명하면 같은 팀이 맞힌다.
// 팀마다 90초(또는 60초), 정답 1개당 팀 +1, 패스는 한 차례에 3번까지. 설명자를 바꿔 가며 3라운드(또는 2라운드).
import { pickFresh, shuffle } from './kit.js';
import { GESTURE_BANK, GESTURE_LEVELS } from '../content/gesture-bank.js';

export const GS_TIME = { intro: 9000, ready: 20000, end: 6500 };
export const GS_TURN_SECS = [60, 90];
export const GS_ROUNDS = [2, 3];
export const GS_TEAM_OPTS = ['auto', 2, 3];
export const PASS_MAX = 3;
export const TEAM_NAMES = ['빨강팀', '파랑팀', '노랑팀'];
const TAP_GAP = 350; // 같은 버튼을 두 번 눌러 두 개가 넘어가지 않게
const DECK_MAX = 240;

export const GS_LEVELS = [{ id: 'mix', label: '섞어서' }, ...GESTURE_LEVELS];
export const GS_MODES = [
  { id: 'normal', label: '기본', hint: '말·입 모양·글자 쓰기는 반칙. 몸짓으로만 설명해요.' },
  { id: 'quiet', label: '조용히', hint: '설명자는 소리 없이 표정과 손짓만, 맞히는 팀도 작은 목소리로 말해요. 밤 10시 이후에 추천해요.' },
];
export const GS_TV = [
  { id: 'show', label: 'TV에 보이기', hint: '구경하는 팀이 TV로 제시어를 보며 즐겨요. 맞히는 팀은 TV를 등지고 앉아요.' },
  { id: 'hide', label: '숨기기', hint: '제시어는 설명자 폰에만 보여요. 자리를 바꾸기 어려울 때 골라요.' },
];

export function normalizeGsOpts(o = {}) {
  const levels = GS_LEVELS.map((x) => x.id);
  const teams = o.teams === 'auto' || o.teams == null ? 'auto' : Number(o.teams);
  return {
    level: levels.includes(o.level) ? o.level : 'mix',
    teams: teams === 2 || teams === 3 ? teams : 'auto',
    rounds: GS_ROUNDS.includes(Number(o.rounds)) ? Number(o.rounds) : 3,
    secs: GS_TURN_SECS.includes(Number(o.secs)) ? Number(o.secs) : 90,
    mode: o.mode === 'quiet' ? 'quiet' : 'normal',
    tv: o.tv === 'hide' ? 'hide' : 'show',
  };
}

export function levelLabel(id) {
  const l = GS_LEVELS.find((x) => x.id === id);
  return l ? l.label : '';
}

// 자동 팀 수: 7명까지 2팀, 8명부터 3팀
export function autoTeams(n) {
  return n >= 8 ? 3 : 2;
}

function pool(level) {
  if (level === 'mix') return GESTURE_BANK.filter((x) => x.lv !== 'kids');
  return GESTURE_BANK.filter((x) => x.lv === level);
}

function teamOf(g, pid) {
  const k = g.teams.findIndex((t) => t.members.includes(pid));
  return k < 0 ? null : k;
}

function addToTeam(g, pid) {
  if (teamOf(g, pid) != null) return;
  let best = 0;
  g.teams.forEach((t, k) => {
    if (t.members.length < g.teams[best].members.length) best = k;
  });
  g.teams[best].members.push(pid);
}

// 이번 차례 설명자: 팀원을 차례로 돌린다(접속이 끊긴 사람은 건너뜀). 팀원이 없으면 null → 방장 폰으로 설명
function pickExplainer(ctx, k) {
  const g = ctx.g;
  const t = g.teams[k];
  const n = t.members.length;
  for (let j = 0; j < n; j++) {
    const pid = t.members[(t.turns + j) % n];
    if (ctx.online(pid)) return pid;
  }
  return null;
}

function drawWord(ctx) {
  const g = ctx.g;
  if (g.di >= g.deck.length) {
    // 다 썼으면(드문 경우) 다시 섞는다
    g.deck = shuffle(pool(g.opts.level).map((x) => x.w), ctx.rand);
    g.di = 0;
  }
  g.cur = g.deck[g.di];
  g.di += 1;
}

function toReady(ctx) {
  const g = ctx.g;
  g.phase = 'ready';
  g.turn = g.order[g.t];
  g.explainer = pickExplainer(ctx, g.turn);
  g.log = [];
  g.pass = 0;
  g.cur = null;
  g.endsAt = 0;
  ctx.setDeadline(ctx.timing(GS_TIME.ready));
}

function toPlay(ctx) {
  const g = ctx.g;
  g.phase = 'play';
  g.turnTime = ctx.timing(g.opts.secs * 1000);
  g.endsAt = ctx.now() + g.turnTime;
  g.lastAct = 0;
  drawWord(ctx);
  ctx.setDeadline(g.turnTime);
}

function endTurn(ctx) {
  const g = ctx.g;
  const t = g.teams[g.turn];
  t.turns += 1;
  g.turns.push({
    team: g.turn,
    round: g.round,
    explainer: g.explainer,
    ok: g.log.filter((x) => x.ok).length,
    pass: g.log.filter((x) => !x.ok).length,
    words: g.log.slice(),
    left: g.cur,
  });
  g.phase = 'end';
  g.cur = null;
  g.endsAt = 0;
  ctx.setDeadline(ctx.timing(GS_TIME.end));
}

function nextTurn(ctx) {
  const g = ctx.g;
  g.t += 1;
  if (g.t >= g.order.length) {
    g.t = 0;
    g.round += 1;
  }
  if (g.round >= g.opts.rounds) done(ctx);
  else toReady(ctx);
}

function teamRanking(g) {
  return g.teams.map((t, k) => ({ k, name: t.name, score: t.score, rank: 1 + g.teams.filter((x) => x.score > t.score).length, members: t.members.slice() }));
}

function done(ctx) {
  const g = ctx.g;
  const teams = teamRanking(g);
  const ranking = [];
  for (const t of teams) for (const pid of t.members) if (ctx.s.players[pid]) ranking.push({ pid, rank: t.rank, score: t.score, team: t.k });
  ranking.sort((a, b) => a.rank - b.rank || a.team - b.team);
  let best = null;
  for (const x of g.turns) if (x.ok > 0 && (!best || x.ok > best.ok)) best = x;
  ctx.finish({
    ranking,
    unit: '점',
    pp: 'rank',
    summary: {
      level: g.opts.level,
      levelLabel: levelLabel(g.opts.level),
      mode: g.opts.mode,
      rounds: g.opts.rounds,
      secs: g.opts.secs,
      played: g.turns.length,
      teams: teams.map((t) => ({ k: t.k, name: t.name, score: t.score, rank: t.rank, members: t.members.filter((p) => ctx.s.players[p]).map((p) => ctx.player(p)) })),
      turns: g.turns.map((x) => ({ team: x.team, round: x.round, explainer: x.explainer ? ctx.player(x.explainer) : null, ok: x.ok, pass: x.pass, words: x.words })),
      best: best ? { team: best.team, ok: best.ok, explainer: best.explainer ? ctx.player(best.explainer) : null } : null,
    },
  });
}

function advance(ctx) {
  const g = ctx.g;
  if (g.phase === 'intro') toReady(ctx);
  else if (g.phase === 'ready') toPlay(ctx);
  else if (g.phase === 'play') endTurn(ctx);
  else if (g.phase === 'end') nextTurn(ctx);
}

// 설명자(또는 설명자가 없으면 방장)만 버튼을 누를 수 있다
function canAct(ctx, pid) {
  const g = ctx.g;
  if (g.explainer) return pid === g.explainer || (ctx.isHost(pid) && !ctx.online(g.explainer));
  return ctx.isHost(pid);
}

export const gesture = {
  id: 'gesture',
  name: '몸으로 말해요',
  min: 1,

  start(ctx, opts) {
    const o = normalizeGsOpts(opts);
    const online = ctx.onlinePlayers();
    const n = o.teams === 'auto' ? autoTeams(online.length) : o.teams;
    const p = pool(o.level);
    const deck = pickFresh(ctx, 'gesture', p, Math.min(p.length, DECK_MAX), 900).map((x) => x.w);
    if (!deck.length) return '제시어를 불러오지 못했어요.';
    const g = ctx.g;
    Object.assign(g, {
      opts: o,
      teams: TEAM_NAMES.slice(0, n).map((name) => ({ name, members: [], score: 0, turns: 0 })),
      order: [],
      round: 0,
      t: 0,
      turn: 0,
      phase: 'intro',
      deck,
      di: 0,
      cur: null,
      log: [],
      pass: 0,
      explainer: null,
      endsAt: 0,
      turnTime: ctx.timing(o.secs * 1000),
      lastAct: 0,
      turns: [],
    });
    shuffle(online, ctx.rand).forEach((pid, k) => g.teams[k % n].members.push(pid));
    // 팀 순서는 무작위로 정하고 라운드마다 같은 순서로 돈다
    g.order = shuffle(
      g.teams.map((_, k) => k),
      ctx.rand,
    );
    ctx.setDeadline(ctx.timing(GS_TIME.intro));
    return '';
  },

  input(ctx, pid, m) {
    const g = ctx.g;
    if (m.t === 'go') {
      if (g.phase !== 'ready' || !canAct(ctx, pid)) return false;
      toPlay(ctx);
      return true;
    }
    if (m.t === 'ok' || m.t === 'pass') {
      if (g.phase !== 'play' || !canAct(ctx, pid) || !g.cur) return false;
      const now = ctx.now();
      if (now - g.lastAct < TAP_GAP) return false;
      if (m.t === 'pass' && g.pass >= PASS_MAX) {
        ctx.note(pid, `패스는 한 차례에 ${PASS_MAX}번까지예요.`);
        return false;
      }
      g.lastAct = now;
      const ok = m.t === 'ok';
      g.log.push({ w: g.cur, ok });
      if (ok) g.teams[g.turn].score += 1;
      else g.pass += 1;
      drawWord(ctx);
      return true;
    }
    if (m.t === 'undo') {
      // 방금 누른 정답·패스 되돌리기(잘못 눌렀을 때). 그 제시어로 돌아간다
      if (g.phase !== 'play' || !canAct(ctx, pid) || !g.log.length) return false;
      const last = g.log.pop();
      if (last.ok) g.teams[g.turn].score -= 1;
      else g.pass -= 1;
      // 지금 보던 제시어는 덱에 돌려놓아 바로 다음에 다시 나오게 한다
      g.di = Math.max(0, g.di - 1);
      g.deck[g.di] = g.cur;
      g.cur = last.w;
      g.lastAct = ctx.now();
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

  // 끝내기: 끝난 차례가 있으면(진행 중인 차례도 마감해서) 결과, 아니면 취소
  end(ctx) {
    const g = ctx.g;
    if (g.phase === 'play') endTurn(ctx);
    if (!g.turns.length) return 'cancel';
    done(ctx);
    return '';
  },

  join(ctx, pid) {
    addToTeam(ctx.g, pid);
  },

  leave(ctx, pid) {
    const g = ctx.g;
    // 준비 중에 설명자가 나가면 같은 팀 다른 사람으로
    if (g.phase === 'ready' && g.explainer === pid) g.explainer = pickExplainer(ctx, g.turn);
  },

  remove(ctx, pid) {
    const g = ctx.g;
    for (const t of g.teams) t.members = t.members.filter((x) => x !== pid);
    if (g.explainer === pid) g.explainer = g.phase === 'ready' ? pickExplainer(ctx, g.turn) : null;
  },

  pub(ctx) {
    const g = ctx.g;
    const live = g.phase === 'ready' || g.phase === 'play' || g.phase === 'end';
    const last = g.phase === 'end' ? g.turns[g.turns.length - 1] : null;
    let nextTeam = null;
    if (g.phase === 'intro') nextTeam = g.order[0];
    else if (g.phase === 'end') {
      const t = g.t + 1;
      nextTeam = t < g.order.length ? g.order[t] : g.round + 1 < g.opts.rounds ? g.order[0] : null;
    }
    return {
      id: 'gesture',
      phase: g.phase,
      level: g.opts.level,
      levelLabel: levelLabel(g.opts.level),
      mode: g.opts.mode,
      tv: g.opts.tv,
      secs: g.opts.secs,
      round: g.round,
      rounds: g.opts.rounds,
      order: g.order.slice(),
      turn: live ? g.turn : null,
      explainer: live ? g.explainer : null,
      teams: g.teams.map((t) => ({ name: t.name, members: t.members.slice(), score: t.score })),
      endsAt: g.phase === 'play' ? g.endsAt : 0,
      turnTime: g.turnTime,
      word: g.phase === 'play' && g.opts.tv === 'show' ? g.cur : null,
      log: g.phase === 'play' || g.phase === 'end' ? (last ? last.words : g.log).slice() : [],
      pass: g.pass,
      passMax: PASS_MAX,
      last: last ? { team: last.team, ok: last.ok, pass: last.pass, left: g.opts.tv === 'show' ? last.left : null } : null,
      nextTeam,
      lastRound: g.round === g.opts.rounds - 1,
    };
  },

  priv(ctx, pid) {
    const g = ctx.g;
    const team = teamOf(g, pid);
    let role = 'watch';
    if (g.phase === 'ready' || g.phase === 'play' || g.phase === 'end') {
      if (canAct(ctx, pid)) role = 'explain';
      else if (team === g.turn) role = 'guess';
    }
    if (g.phase === 'intro') role = team != null ? 'wait' : 'watch';
    const showWord = g.phase === 'play' && (role === 'explain' || (role === 'watch' && team !== g.turn));
    return {
      team,
      role,
      // 설명자는 바로, 구경하는 팀은 누르고 있는 동안만 본다. 맞히는 팀에게는 보내지 않는다
      word: showWord ? g.cur : null,
      passLeft: PASS_MAX - g.pass,
      shared: role === 'explain' && g.explainer !== pid,
    };
  },
};
