// G06 그림 릴레이 — 모두 동시에 문장을 쓰면, 다음 사람은 그림으로, 그다음 사람은 다시 문장으로.
// 앨범(사람 수만큼)이 한 칸씩 옆으로 돌고, 최대 6단계가 지나면 TV에서 앨범을 한 장면씩 감상하며 하트를 누른다.
import { shuffle, scoreRanking, pickFresh } from './kit.js';
import { RELAY_PROMPTS, RELAY_KIDS } from '../content/relay-bank.js';
import { checkLine, cleanStrokes, RELAY_TEXT_MAX } from './relay-check.js';
import { cleanText } from '../lib/filter.js';

export const RELAY_TIME = {
  start: 40000, // 시작 문장
  draw: 60000,
  desc: 30000, // 그림 보고 문장
  kidsStart: 50000,
  kidsDraw: 90000,
  kidsDesc: 45000,
  grace: 2500, // 시간이 끝난 뒤 폰이 자동 제출할 여유
  // 감상: 앨범이 6개 이하면 천천히, 넘으면 빠르게
  showText: 3400,
  showDraw: 4800,
  quickText: 1900,
  quickDraw: 2800,
  albumEnd: 9000,
  quickEnd: 7000,
  final: 9000,
  finalNone: 4000,
};
export const RELAY_MIN = 3;
export const RELAY_MAX_STEPS = 6;
export const RELAY_MAX_PLAYERS = 15; // 넘으면 먼저 들어온 15명이 하고 나머지는 구경하며 하트만 누른다
export const LIKE_POINTS = 10;
export const SUGGEST_N = 6;
export const QUICK_FROM = 7; // 앨범이 이만큼 이상이면 빠른 감상

export const RELAY_MODES = [
  { id: 'normal', label: '기본', hint: '그리기 60초, 그림 보고 쓰기 30초. 제시어는 동물·일상·음식·상상·속담 등 600개에서 뽑아요.' },
  { id: 'kids', label: '키즈', hint: '쉬운 제시어 200개, 그리기 90초·쓰기 45초로 넉넉하게 해요.' },
];
export const RELAY_STARTS = [
  { id: 'write', label: '직접 쓰기', hint: '각자 시작 문장을 써요. 막히면 추천 문장을 눌러 쓸 수 있어요.' },
  { id: 'random', label: '랜덤 제시어', hint: '시작 문장을 랜덤으로 받아서 바로 그리기부터 해요.' },
];

export function normalizeRelayOpts(o = {}) {
  return {
    mode: o.mode === 'kids' ? 'kids' : 'normal',
    start: o.start === 'random' ? 'random' : 'write',
  };
}

// 라운드 r 의 할 일: start(시작 문장) / draw(그리기) / desc(그림 보고 문장)
export function kindOf(start, r) {
  if (start === 'write') return r === 0 ? 'start' : r % 2 === 1 ? 'draw' : 'desc';
  return r % 2 === 0 ? 'draw' : 'desc';
}

// i 번째 사람이 r 라운드에 맡는 앨범(한 칸씩 옆으로 돈다)
export function albumOf(n, i, r) {
  return (((i - r) % n) + n) % n;
}

function bank(g) {
  return g.opts.mode === 'kids' ? RELAY_KIDS : RELAY_PROMPTS;
}

function timeOf(g, kind) {
  const kids = g.opts.mode === 'kids';
  if (kind === 'start') return kids ? RELAY_TIME.kidsStart : RELAY_TIME.start;
  if (kind === 'draw') return kids ? RELAY_TIME.kidsDraw : RELAY_TIME.draw;
  return kids ? RELAY_TIME.kidsDesc : RELAY_TIME.desc;
}

function live(ctx, pid) {
  return ctx.online(pid) && !ctx.g.gone.includes(pid);
}

function newId(ctx, r, i) {
  const rnd = Math.floor(ctx.rand() * 36 ** 8)
    .toString(36)
    .padStart(8, '0');
  return `${rnd}${r}x${i}`;
}

// 앨범에서 그릴 문장 / 볼 그림 찾기(빈칸은 건너뛴다)
function lastOf(album, k) {
  for (let j = album.items.length - 1; j >= 0; j--) {
    const it = album.items[j];
    if (it.k === k && !it.miss) return it;
  }
  return null;
}

function taskOf(g, pid) {
  const i = g.players.indexOf(pid);
  if (i < 0 || g.phase !== 'play') return null;
  const a = albumOf(g.n, i, g.round);
  const album = g.albums[a];
  const kind = g.kind;
  if (kind === 'start') return { kind, a };
  if (kind === 'draw') {
    const t = lastOf(album, 'text');
    return { kind, a, text: t ? t.text : '' };
  }
  const d = lastOf(album, 'draw');
  if (d) return { kind, a, id: d.id };
  const t = lastOf(album, 'text');
  return { kind, a, id: null, text: t ? t.text : '', blank: true };
}

// ── 진행 ──
function startRound(ctx) {
  const g = ctx.g;
  g.round += 1;
  g.kind = kindOf(g.opts.start, g.round);
  g.cur = {};
  g.pTime = ctx.timing(timeOf(g, g.kind));
  g.endsAt = ctx.now() + g.pTime;
  ctx.setDeadline(g.pTime + ctx.timing(RELAY_TIME.grace));
}

function checkRound(ctx) {
  const g = ctx.g;
  if (g.phase !== 'play') return;
  const need = g.players.filter((p) => live(ctx, p));
  if (need.length && need.every((p) => g.cur[p])) endRound(ctx);
}

function endRound(ctx) {
  const g = ctx.g;
  g.players.forEach((pid, i) => {
    const a = albumOf(g.n, i, g.round);
    const c = g.cur[pid];
    let item;
    if (g.kind === 'start') item = c ? { k: 'text', by: pid, text: c.text } : { k: 'text', by: null, text: g.sugg[pid][0], sys: true };
    else if (g.kind === 'draw') item = c ? { k: 'draw', by: pid, id: c.id } : { k: 'draw', by: pid, miss: true };
    else item = c ? { k: 'text', by: pid, text: c.text } : { k: 'text', by: pid, miss: true };
    item.r = g.round;
    g.albums[a].items.push(item);
  });
  g.cur = {};
  if (g.round < g.rounds - 1) startRound(ctx);
  else startReview(ctx);
}

// ── 감상 ──
function shownNext(album, from) {
  for (let j = from + 1; j < album.items.length; j++) {
    const it = album.items[j];
    if (!it.miss && !it.hidden) return j;
  }
  return -1;
}

function showTime(g, it) {
  const quick = g.albums.length >= QUICK_FROM;
  if (it.k === 'draw') return quick ? RELAY_TIME.quickDraw : RELAY_TIME.showDraw;
  return quick ? RELAY_TIME.quickText : RELAY_TIME.showText;
}

function startReview(ctx) {
  const g = ctx.g;
  g.phase = 'review';
  g.kind = null;
  g.endsAt = 0;
  g.rv = { a: 0, i: -1, end: false };
  stepReview(ctx);
}

function stepReview(ctx) {
  const g = ctx.g;
  const rv = g.rv;
  if (!rv.end) {
    const next = shownNext(g.albums[rv.a], rv.i);
    if (next >= 0) {
      rv.i = next;
      g.pTime = ctx.timing(showTime(g, g.albums[rv.a].items[next]));
      ctx.setDeadline(g.pTime);
      return;
    }
    rv.end = true;
    g.pTime = ctx.timing(g.albums.length >= QUICK_FROM ? RELAY_TIME.quickEnd : RELAY_TIME.albumEnd);
    ctx.setDeadline(g.pTime);
    return;
  }
  if (rv.a < g.albums.length - 1) {
    g.rv = { a: rv.a + 1, i: -1, end: false };
    stepReview(ctx);
    return;
  }
  startFinal(ctx);
}

function likeCounts(g) {
  // counts[a][i] = 하트 수(가린 장면은 빼고)
  return g.albums.map((al, a) => {
    const c = {};
    for (const i of Object.values(g.likes[a])) {
      const it = al.items[i];
      if (it && !it.hidden) c[i] = (c[i] || 0) + 1;
    }
    return c;
  });
}

function startFinal(ctx) {
  const g = ctx.g;
  const counts = likeCounts(g);
  const all = [];
  counts.forEach((c, a) => {
    for (const [i, n] of Object.entries(c)) {
      const it = g.albums[a].items[Number(i)];
      all.push({ a, i: Number(i), n, k: it.k, by: it.by, text: it.text || null, id: it.id || null });
    }
  });
  all.sort((x, y) => y.n - x.n || x.a - y.a || x.i - y.i);
  // 하트 수가 같으면 아직 뽑히지 않은 앨범의 장면을 먼저(한 앨범이 베스트를 다 차지하지 않게)
  const best = [];
  const used = {};
  while (best.length < 3 && all.length) {
    const top = all[0].n;
    let k = 0;
    let min = Infinity;
    all.forEach((c, j) => {
      if (c.n === top && (used[c.a] || 0) < min) {
        min = used[c.a] || 0;
        k = j;
      }
    });
    const [pick] = all.splice(k, 1);
    used[pick.a] = (used[pick.a] || 0) + 1;
    best.push(pick);
  }
  g.final = { best };
  g.phase = 'final';
  g.rv = null;
  g.pTime = ctx.timing(best.length ? RELAY_TIME.final : RELAY_TIME.finalNone);
  ctx.setDeadline(g.pTime);
}

function done(ctx) {
  const g = ctx.g;
  const counts = likeCounts(g);
  const scores = {};
  const hearts = {};
  counts.forEach((c, a) => {
    for (const [i, n] of Object.entries(c)) {
      const by = g.albums[a].items[Number(i)].by;
      if (!by) continue;
      scores[by] = (scores[by] || 0) + n * LIKE_POINTS;
      hearts[by] = (hearts[by] || 0) + n;
    }
  });
  const list = scoreRanking(
    g.players.filter((p) => ctx.s.players[p] && !g.dropped.includes(p)),
    scores,
  );
  ctx.finish({
    ranking: list.map((r) => ({ pid: r.pid, rank: r.rank, score: r.score })),
    unit: '점',
    pp: 'rank',
    ppZero: true,
    summary: {
      mode: g.opts.mode,
      start: g.opts.start,
      rounds: g.rounds,
      albums: g.albums.map((al, a) => ({
        owner: ctx.player(al.owner),
        items: al.items
          .map((it, i) => ({ it, i }))
          .filter(({ it }) => !it.miss)
          .map(({ it, i }) => ({
            k: it.k,
            by: it.by ? ctx.player(it.by) : null,
            text: it.k === 'text' && !it.hidden ? it.text : null,
            id: it.k === 'draw' && !it.hidden ? it.id : null,
            hidden: !!it.hidden,
            n: counts[a][i] || 0,
          })),
      })),
      best: (g.final ? g.final.best : []).map((b) => Object.assign({}, b, { by: b.by ? ctx.player(b.by) : null })),
      hearts,
    },
  });
}

function advance(ctx) {
  const g = ctx.g;
  if (g.phase === 'play') endRound(ctx);
  else if (g.phase === 'review') stepReview(ctx);
  else if (g.phase === 'final') done(ctx);
}

// 감상 중 지금까지 공개된 장면인지
function revealed(g, a, i) {
  if (g.phase === 'final') return true;
  if (g.phase !== 'review' || !g.rv) return false;
  if (a < g.rv.a) return true;
  if (a > g.rv.a) return false;
  return g.rv.end || i <= g.rv.i;
}

export const relay = {
  id: 'relay',
  name: '그림 릴레이',
  min: RELAY_MIN,

  start(ctx, opts) {
    const o = normalizeRelayOpts(opts);
    const online = ctx.onlinePlayers();
    if (online.length < RELAY_MIN) return `그림 릴레이는 ${RELAY_MIN}명 이상이 있어야 해요.`;
    const players = shuffle(online.slice(0, RELAY_MAX_PLAYERS), ctx.rand);
    const n = players.length;
    const g = ctx.g;
    Object.assign(g, {
      opts: o,
      players,
      n,
      rounds: Math.min(n, RELAY_MAX_STEPS),
      round: -1,
      kind: null,
      phase: 'play',
      albums: players.map((owner) => ({ owner, items: [] })),
      sugg: {},
      cur: {},
      ids: {},
      likes: players.map(() => ({})),
      watchers: online.slice(RELAY_MAX_PLAYERS),
      gone: [],
      dropped: [],
      rv: null,
      final: null,
      pTime: 0,
      endsAt: 0,
    });
    const key = o.mode === 'kids' ? 'relay-kids' : 'relay';
    if (o.start === 'random') {
      const picks = pickFresh(ctx, key, bank(g), n);
      g.albums.forEach((al, a) => al.items.push({ k: 'text', by: null, text: picks[a % picks.length].text, sys: true, r: -1 }));
    } else {
      // 막히는 사람을 위한 추천 문장(사람마다 다르게)
      const picks = pickFresh(ctx, key, bank(g), SUGGEST_N * n);
      players.forEach((pid, i) => {
        g.sugg[pid] = picks.slice(i * SUGGEST_N, i * SUGGEST_N + SUGGEST_N).map((x) => x.text);
        if (g.sugg[pid].length < SUGGEST_N) g.sugg[pid] = shuffle(bank(g), ctx.rand).slice(0, SUGGEST_N).map((x) => x.text);
      });
    }
    startRound(ctx);
    return '';
  },

  input(ctx, pid, m) {
    const g = ctx.g;
    if (m.t === 'text' || m.t === 'draw') {
      if (g.phase !== 'play' || Number(m.r) !== g.round) return false;
      const i = g.players.indexOf(pid);
      if (i < 0 || g.gone.includes(pid)) return false;
      if (m.t === 'text') {
        if (g.kind === 'draw') return false;
        const v = cleanText(m.v, RELAY_TEXT_MAX + 20);
        const bad = checkLine(v);
        if (bad) {
          ctx.note(pid, bad);
          return false;
        }
        g.cur[pid] = { text: v };
      } else {
        if (g.kind !== 'draw') return false;
        const strokes = cleanStrokes(m.d);
        if (!strokes.length) {
          ctx.note(pid, '한 획이라도 그려 주세요.');
          return false;
        }
        const k = `${g.round}:${pid}`;
        if (!g.ids[k]) g.ids[k] = newId(ctx, g.round, i);
        ctx.blob.put(g.ids[k], strokes);
        g.cur[pid] = { id: g.ids[k] };
      }
      checkRound(ctx);
      return true;
    }
    if (m.t === 'like') {
      // 감상 중 마음에 드는 장면에 하트(앨범마다 하나, 내 장면은 안 됨). 같은 장면을 다시 누르면 취소
      if (g.phase !== 'review' && g.phase !== 'final') return false;
      if (!ctx.s.players[pid]) return false;
      const a = Number(m.a);
      const i = Number(m.i);
      const al = g.albums[a];
      const it = al && al.items[i];
      if (!it || it.miss || it.hidden || !it.by || it.by === pid || !revealed(g, a, i)) return false;
      if (g.likes[a][pid] === i) delete g.likes[a][pid];
      else g.likes[a][pid] = i;
      return true;
    }
    if (m.t === 'hide') {
      // 불편한 그림·문장 가리기(누구나). 감상에서 건너뛰고 하트도 세지 않는다
      if (g.phase !== 'review' && g.phase !== 'final') return false;
      const a = Number(m.a);
      const i = Number(m.i);
      const it = g.albums[a] && g.albums[a].items[i];
      if (!it || it.miss || it.hidden || !revealed(g, a, i)) return false;
      it.hidden = true;
      if (g.final) g.final.best = g.final.best.filter((b) => !(b.a === a && b.i === i));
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

  // 끝내기: 그리는 중이면 2단계 이상 진행했을 때 바로 감상으로, 아니면 취소. 감상 중이면 마감
  end(ctx) {
    const g = ctx.g;
    if (g.phase === 'play') {
      if (g.round < 2) return 'cancel';
      g.rounds = g.round + 1;
      endRound(ctx);
      return '';
    }
    done(ctx);
    return '';
  },

  join(ctx, pid) {
    const g = ctx.g;
    if (!g.players.includes(pid) && !g.watchers.includes(pid)) g.watchers.push(pid);
  },

  leave(ctx) {
    checkRound(ctx);
  },

  remove(ctx, pid) {
    const g = ctx.g;
    g.dropped.push(pid);
    g.watchers = g.watchers.filter((x) => x !== pid);
    for (const l of g.likes) delete l[pid];
    if (!g.players.includes(pid)) return;
    g.gone.push(pid);
    if (g.phase === 'play') {
      delete g.cur[pid];
      if (g.players.filter((p) => !g.gone.includes(p)).length < 2) {
        if (g.round >= 2) {
          g.rounds = g.round + 1;
          endRound(ctx);
        } else ctx.cancel('사람이 줄어서 그림 릴레이를 마쳤어요.');
        return;
      }
      checkRound(ctx);
    }
  },

  pub(ctx) {
    const g = ctx.g;
    const out = {
      id: 'relay',
      phase: g.phase,
      i: g.round,
      mode: g.opts.mode,
      start: g.opts.start,
      round: g.round,
      rounds: g.rounds,
      kind: g.kind,
      players: g.players.slice(),
      watchers: g.watchers.slice(),
      gone: g.gone.slice(),
      done: g.phase === 'play' ? Object.keys(g.cur) : [],
      endsAt: g.endsAt,
      pTime: g.pTime,
      review: null,
      final: null,
    };
    if (g.phase === 'review' && g.rv) {
      const al = g.albums[g.rv.a];
      const counts = g.rv.end ? likeCounts(g)[g.rv.a] : {};
      const items = [];
      al.items.forEach((it, i) => {
        if (it.miss || i > g.rv.i) return;
        items.push({ i, k: it.k, by: it.by, sys: !!it.sys, text: it.hidden ? null : it.k === 'text' ? it.text : null, id: it.hidden ? null : it.id || null, hidden: !!it.hidden, n: counts[i] || 0 });
      });
      // 그림을 미리 받아 둘 수 있게 지금·다음 앨범의 그림 아이디(내용은 각자 요청)
      const pre = [];
      for (const b of [g.rv.a, g.rv.a + 1]) if (g.albums[b]) for (const it of g.albums[b].items) if (it.k === 'draw' && !it.miss && !it.hidden) pre.push(it.id);
      out.review = { a: g.rv.a, n: g.albums.length, owner: al.owner, i: g.rv.i, end: g.rv.end, items, pre, quick: g.albums.length >= QUICK_FROM };
    }
    if (g.phase === 'final' && g.final) out.final = { best: g.final.best.slice() };
    return out;
  },

  priv(ctx, pid) {
    const g = ctx.g;
    const out = { role: g.players.includes(pid) && !g.gone.includes(pid) ? 'player' : 'watch' };
    if (g.phase === 'play' && out.role === 'player') {
      out.task = taskOf(g, pid);
      out.done = !!g.cur[pid];
      out.mine = g.cur[pid] ? g.cur[pid].text || null : null;
      if (g.kind === 'start') out.sugg = (g.sugg[pid] || []).slice();
    }
    if (g.phase === 'review' || g.phase === 'final') out.likes = g.likes.map((l) => (l[pid] ?? null));
    return out;
  },
};
