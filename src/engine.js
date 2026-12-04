// 방 엔진 — 서버(Durable Object)와 체험판(브라우저)에서 같이 쓰는 순수 로직.
// 입출력은 하지 않는다. 시간·난수·문제은행은 deps 로 받는다.
import { GAMES, LINEUP } from './games/index.js';
import { cleanText, checkNick, clampInt } from './lib/filter.js';

export const MAX_PLAYERS = 20;
export const AVATAR_COUNT = 24;
export const PP_BY_RANK = [10, 7, 5];
export const PP_PARTICIPATE = 3;
const KICK_BLOCK_MS = 30 * 60 * 1000;

export function ppForRank(rank) {
  return PP_BY_RANK[rank - 1] ?? PP_PARTICIPATE;
}

// 그림처럼 큰 데이터는 방 상태(s)와 따로 둔다. 서버는 DO 저장소의 별도 키에, 체험판·테스트는 메모리에.
// 판이 새로 시작하거나 방이 다시 쓰일 때 지우고, 늦어도 24시간이 지나면 지운다.
export const BLOB_KEEP_MS = 24 * 60 * 60 * 1000;
export class MemBlobs {
  constructor() {
    this.map = new Map();
  }
  get(id) {
    return this.map.has(id) ? this.map.get(id) : null;
  }
  put(id, d) {
    this.map.set(id, d);
  }
  clear() {
    this.map.clear();
  }
  get size() {
    return this.map.size;
  }
}

export class Engine {
  constructor(saved, deps) {
    this.d = deps;
    this.blobs = deps.blobs || new MemBlobs();
    this.s = saved && saved.v === 1 ? saved : Engine.fresh();
    this.dirty = false;
    this.logs = [];
    this.notes = [];
  }

  static fresh() {
    return {
      v: 1,
      code: '',
      spot: '',
      label: '',
      created: 0,
      active: 0,
      seq: 0,
      nextPid: 1,
      players: {},
      order: [],
      host: null,
      tvOn: false,
      solo: false,
      phase: 'lobby',
      game: null,
      pp: {},
      plays: 0,
      last: null,
      lastStart: null,
      used: {},
      blocked: {},
      deadline: null,
      blobAt: 0,
    };
  }

  now() {
    return this.d.now();
  }

  touch() {
    this.s.seq += 1;
    this.s.active = this.now();
    this.dirty = true;
  }

  note(pid, msg) {
    if (pid && msg) this.notes.push({ pid, msg });
  }

  takeNotes() {
    const n = this.notes;
    this.notes = [];
    return n;
  }

  takeLogs() {
    const l = this.logs;
    this.logs = [];
    return l;
  }

  claim({ code, spot = '', label = '', solo = false }) {
    this.s = Engine.fresh();
    this.blobs.clear();
    Object.assign(this.s, {
      code,
      spot: cleanText(spot, 24),
      label: cleanText(label, 30),
      solo: !!solo,
      created: this.now(),
    });
    this.touch();
  }

  setTv(on) {
    if (this.s.tvOn !== !!on) {
      this.s.tvOn = !!on;
      this.touch();
    }
  }

  ctx() {
    const e = this;
    const s = this.s;
    return {
      s,
      get g() {
        return s.game;
      },
      now: () => e.now(),
      rand: () => e.d.rand(),
      bank: e.d.bank,
      timing: (ms) => Math.max(200, Math.round(ms * (e.d.timing || 1))),
      online: (pid) => !!(s.players[pid] && s.players[pid].on),
      isHost: (pid) => s.host === pid,
      note: (pid, msg) => e.note(pid, msg),
      nick: (pid) => (s.players[pid] ? s.players[pid].nick : ''),
      player: (pid) => (s.players[pid] ? { pid, nick: s.players[pid].nick, av: s.players[pid].av } : { pid, nick: '나간 사람', av: 0 }),
      onlinePlayers: () => s.order.filter((id) => s.players[id].on),
      setDeadline: (ms) => {
        s.deadline = e.now() + ms;
      },
      clearDeadline: () => {
        s.deadline = null;
      },
      finish: (res) => e.finish(res),
      // 진행할 수 없게 된 판을 접고 대기실로(예: 주인공이 한 문제도 답하지 않음)
      cancel: (msg) => {
        s.game = null;
        s.phase = 'lobby';
        s.deadline = null;
        if (msg) e.note(s.host, msg);
      },
      used: (key) => {
        if (!s.used[key]) s.used[key] = [];
        return s.used[key];
      },
      blob: {
        put: (id, d) => {
          e.blobs.put(id, d);
          if (!s.blobAt) s.blobAt = e.now();
        },
        get: (id) => e.blobs.get(id),
      },
    };
  }

  // 그림 요청(폰·TV): 아이디 목록 → { id: 데이터 | null }
  getBlobs(ids) {
    const out = {};
    for (const id of (Array.isArray(ids) ? ids : []).slice(0, 16)) {
      const k = String(id).slice(0, 64);
      out[k] = this.blobs.get(k);
    }
    return out;
  }

  // 24시간이 지난 그림은 지운다. 지웠으면 true
  expireBlobs() {
    const s = this.s;
    if (!s.blobAt || this.now() - s.blobAt < BLOB_KEEP_MS) return false;
    this.blobs.clear();
    s.blobAt = 0;
    return true;
  }

  // 플레이어 입장(재접속 포함). 성공하면 { pid }, 실패하면 { err, msg }
  hello(m) {
    const s = this.s;
    const did = cleanText(m.did, 64);
    if (!did) return { err: 'did', msg: '기기 정보를 확인할 수 없어요. 새로고침해 주세요.' };
    if (s.blocked[did] && s.blocked[did] > this.now()) return { err: 'blocked', msg: '방장이 이 기기를 내보냈어요. 잠시 뒤에 다시 들어와 주세요.' };
    const nick = cleanText(m.nick, 24);
    const bad = checkNick(nick);
    if (bad) return { err: 'nick', msg: bad };
    const av = clampInt(m.av, 0, AVATAR_COUNT - 1, 0);
    let pid = s.order.find((id) => s.players[id].did === did) || null;
    const dup = s.order.find((id) => id !== pid && s.players[id].nick === nick);
    if (dup) return { err: 'nick', msg: '이 방에 같은 닉네임이 있어요. 다른 닉네임을 써 주세요.' };
    if (pid) {
      const p = s.players[pid];
      p.nick = nick;
      p.av = av;
      p.on = true;
    } else {
      if (s.order.length >= MAX_PLAYERS) return { err: 'full', msg: `한 방에는 ${MAX_PLAYERS}명까지 들어올 수 있어요.` };
      pid = `p${s.nextPid++}`;
      s.players[pid] = { pid, did, nick, av, on: true, joined: this.now() };
      s.order.push(pid);
      if (s.phase === 'game' && s.game) GAMES[s.game.id].join(this.ctx(), pid);
    }
    if (!s.host || !s.players[s.host]) s.host = pid;
    this.touch();
    return { pid };
  }

  leave(pid) {
    const s = this.s;
    const p = s.players[pid];
    if (!p || !p.on) return;
    p.on = false;
    if (s.phase === 'game' && s.game) GAMES[s.game.id].leave(this.ctx(), pid);
    this.touch();
  }

  isHost(pid) {
    return this.s.host === pid;
  }

  cmd(pid, m) {
    const s = this.s;
    const p = s.players[pid];
    if (!p || !m || typeof m.t !== 'string') return;
    const host = this.isHost(pid);
    switch (m.t) {
      case 'start':
        if (!host) return this.note(pid, '게임은 방장이 시작할 수 있어요.');
        this.start(m.game, m.opts || {}, m.extra || {});
        return;
      case 'again':
        if (!host || s.phase !== 'result' || !s.lastStart) return;
        this.start(s.lastStart.game, s.lastStart.opts, s.lastStart.extra);
        return;
      case 'lobby':
        if (!host || s.phase !== 'result') return;
        s.phase = 'lobby';
        this.touch();
        return;
      case 'next':
        if (!host || s.phase !== 'game' || !s.game) return;
        GAMES[s.game.id].next(this.ctx());
        this.touch();
        return;
      case 'end':
        if (!host || s.phase !== 'game' || !s.game) return;
        if (GAMES[s.game.id].end(this.ctx()) === 'cancel') {
          s.game = null;
          s.phase = 'lobby';
          s.deadline = null;
        }
        this.touch();
        return;
      case 'kick':
        if (!host) return;
        this.kick(m.pid);
        return;
      case 'makehost':
        if (!host || !s.players[m.pid] || m.pid === pid) return;
        s.host = m.pid;
        this.touch();
        return;
      case 'claimhost': {
        const cur = s.players[s.host];
        if (cur && cur.on) return this.note(pid, '방장이 접속해 있어요.');
        s.host = pid;
        this.touch();
        return;
      }
      case 'profile': {
        const nick = cleanText(m.nick, 24);
        const bad = checkNick(nick);
        if (bad) return this.note(pid, bad);
        if (s.order.some((id) => id !== pid && s.players[id].nick === nick)) return this.note(pid, '이 방에 같은 닉네임이 있어요.');
        p.nick = nick;
        p.av = clampInt(m.av, 0, AVATAR_COUNT - 1, p.av);
        this.touch();
        return;
      }
      case 'react': {
        if (s.phase !== 'result' || !s.last || !['fun', 'meh'].includes(m.v)) return;
        const first = !s.last.reacts[pid];
        s.last.reacts[pid] = m.v;
        if (first) this.logs.push({ type: 'react', pkey: s.last.pkey, v: m.v });
        this.touch();
        return;
      }
      default:
        if (s.phase === 'game' && s.game) {
          if (GAMES[s.game.id].input(this.ctx(), pid, m)) this.touch();
        }
    }
  }

  start(gameId, opts, extra) {
    const s = this.s;
    const G = GAMES[gameId];
    if (!G || s.phase === 'game') return;
    const online = s.order.filter((id) => s.players[id].on);
    if (online.length < (G.min || 1)) return this.note(s.host, `${G.name}은 ${G.min}명 이상이 있어야 시작할 수 있어요.`);
    s.game = { id: gameId, started: this.now() };
    s.phase = 'game';
    s.deadline = null;
    const err = G.start(this.ctx(), opts || {}, extra || {});
    if (err) {
      s.game = null;
      s.phase = s.last ? 'result' : 'lobby';
      this.note(s.host, err);
    } else {
      s.lastStart = { game: gameId, opts: s.game.opts || opts, extra: extra || {} };
      // 지난 판의 그림은 새 판이 시작되면 지운다(시작할 때 그림을 만드는 게임은 없다)
      this.blobs.clear();
      s.blobAt = 0;
    }
    this.touch();
  }

  // pp: 'rank'(기본, 순위대로 10·7·5·3P) | 'participation'(점수 경쟁이 아닌 판, 모두 참여 3P)
  // ppZero: 0점은 순위와 상관없이 참여 3P(예: 라이어 게임에서 진 편)
  // also: 순위에는 없지만 함께한 사람(예: 주인공 퀴즈의 주인공) — 참여 3P
  finish({ ranking, summary, unit, pp = 'rank', ppZero = false, also = [] }) {
    const s = this.s;
    const g = s.game;
    const G = GAMES[g.id];
    const gain = {};
    for (const r of ranking) {
      const pts = pp === 'participation' || (ppZero && !r.score) ? PP_PARTICIPATE : ppForRank(r.rank);
      gain[r.pid] = pts;
      s.pp[r.pid] = (s.pp[r.pid] || 0) + pts;
    }
    for (const pid of also) {
      if (!s.players[pid] || gain[pid] != null) continue;
      gain[pid] = PP_PARTICIPATE;
      s.pp[pid] = (s.pp[pid] || 0) + PP_PARTICIPATE;
    }
    s.plays += 1;
    const ended = this.now();
    const pkey = `${s.code}-${g.started}`;
    const rows = ranking.map((r) => {
      const p = s.players[r.pid];
      return { ...r, nick: p ? p.nick : '', av: p ? p.av : 0 };
    });
    s.last = { pkey, game: g.id, name: G.name, ended, ranking: rows, unit: unit || '점', pp, summary, gain, reacts: {} };
    this.logs.push({
      type: 'play',
      pkey,
      code: s.code,
      spot: s.spot,
      game: g.id,
      // 우리끼리 질문·부문 문구는 기록에 남기지 않고 개수만 남긴다
      opts: Object.assign({}, g.opts || {}, g.opts && Array.isArray(g.opts.custom) ? { custom: g.opts.custom.length } : {}),
      started: g.started,
      ended,
      ranking: rows.map((r) => ({ rank: r.rank, score: r.score, nick: r.nick })),
      profiles: ranking
        .map((r) => r.pid)
        .concat(also.filter((pid) => !ranking.some((r) => r.pid === pid)))
        .map((pid) => s.players[pid])
        .filter(Boolean)
        .map((p) => ({ did: p.did, nick: p.nick, av: p.av, pp: gain[p.pid] || 0 })),
    });
    s.game = null;
    s.phase = 'result';
    s.deadline = null;
  }

  kick(pid) {
    const s = this.s;
    const p = s.players[pid];
    if (!p || pid === s.host) return;
    if (s.phase === 'game' && s.game) GAMES[s.game.id].remove(this.ctx(), pid);
    s.blocked[p.did] = this.now() + KICK_BLOCK_MS;
    delete s.players[pid];
    delete s.pp[pid];
    s.order = s.order.filter((x) => x !== pid);
    this.kicked = (this.kicked || []).concat(pid);
    this.touch();
  }

  takeKicked() {
    const k = this.kicked || [];
    this.kicked = [];
    return k;
  }

  tick() {
    const s = this.s;
    if (!s.deadline || this.now() < s.deadline - 40) return false;
    s.deadline = null;
    if (s.phase === 'game' && s.game) GAMES[s.game.id].timeout(this.ctx());
    this.touch();
    return true;
  }

  standings() {
    const s = this.s;
    return s.order
      .map((pid) => ({ pid, pp: s.pp[pid] || 0 }))
      .filter((r) => r.pp > 0)
      .sort((a, b) => b.pp - a.pp || s.order.indexOf(a.pid) - s.order.indexOf(b.pid));
  }

  publicState() {
    const s = this.s;
    const ctx = this.ctx();
    const st = this.standings();
    return {
      t: 'state',
      seq: s.seq,
      now: this.now(),
      code: s.code,
      label: s.label,
      solo: s.solo,
      tvOn: s.tvOn,
      host: s.host,
      phase: s.phase,
      deadline: s.deadline,
      players: s.order.map((pid) => {
        const p = s.players[pid];
        return { pid, nick: p.nick, av: p.av, on: p.on };
      }),
      pp: s.pp,
      plays: s.plays,
      standings: st,
      // 파티 포인트 1위가 한 명일 때만 오늘의 MVP(동점이면 아직 없음)
      mvp: st.length && (st.length === 1 || st[0].pp > st[1].pp) ? st[0].pid : null,
      game: s.game ? Object.assign(GAMES[s.game.id].pub(ctx), { key: s.game.started }) : null,
      last: s.last
        ? { game: s.last.game, name: s.last.name, ended: s.last.ended, ranking: s.last.ranking, unit: s.last.unit, pp: s.last.pp || 'rank', summary: s.last.summary, gain: s.last.gain }
        : null,
    };
  }

  privateState(pid) {
    const s = this.s;
    const ctx = this.ctx();
    return {
      t: 'priv',
      seq: s.seq,
      pid,
      host: s.host === pid,
      pp: s.pp[pid] || 0,
      gain: s.last && s.last.gain ? s.last.gain[pid] ?? null : null,
      react: s.last && s.last.reacts ? s.last.reacts[pid] || null : null,
      game: s.game ? GAMES[s.game.id].priv(ctx, pid) : null,
    };
  }

  static lineup() {
    return LINEUP;
  }
}
