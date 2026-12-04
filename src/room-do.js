// 방 하나 = Durable Object 하나. WebSocket Hibernation 으로 TV와 폰을 잇는다.
import { DurableObject } from 'cloudflare:workers';
import { Engine } from './engine.js';
import { QUIZ_BANK } from './content/quiz-bank.js';
import { loadCustomQuiz, loadStarSet, markCustomQuizUsed, writeLogs } from './db.js';

// 방 번호를 다시 쓰는 기준: 연결이 없으면 마지막 활동 후 3시간, 연결이 남아 있어도 12시간 동안 아무 활동이 없으면.
// TV·폰은 연결돼 있는 동안 10분마다 alive 를 보내므로 켜져 있는 방은 다시 쓰이지 않는다.
const KEEP_MS = 3 * 60 * 60 * 1000;
const STALE_MS = 12 * 60 * 60 * 1000;
const MSG_LIMIT_PER_10S = 60;
const MSG_MAX = 4000;
const DRAW_MAX = 100000; // 그림 한 장(획 목록) 메시지

// 그림은 방 상태와 따로 'b:아이디' 키에 둔다. 메모리에 들고 있다가 commit 때 바뀐 것만 쓴다.
class StoreBlobs {
  constructor() {
    this.map = new Map();
    this.dirty = new Set();
    this.dropped = new Set();
  }
  load(entries) {
    for (const [k, v] of entries) this.map.set(k.slice(2), v);
  }
  get(id) {
    return this.map.has(id) ? this.map.get(id) : null;
  }
  put(id, d) {
    this.map.set(id, d);
    this.dirty.add(id);
    this.dropped.delete(id);
  }
  clear() {
    for (const id of this.map.keys()) this.dropped.add(id);
    this.map.clear();
    this.dirty.clear();
  }
  async flush(storage) {
    if (this.dropped.size) {
      const keys = [...this.dropped].map((id) => `b:${id}`);
      this.dropped.clear();
      for (let i = 0; i < keys.length; i += 128) await storage.delete(keys.slice(i, i + 128));
    }
    if (this.dirty.size) {
      const ids = [...this.dirty];
      this.dirty.clear();
      for (let i = 0; i < ids.length; i += 64) {
        const batch = {};
        for (const id of ids.slice(i, i + 64)) if (this.map.has(id)) batch[`b:${id}`] = this.map.get(id);
        if (Object.keys(batch).length) await storage.put(batch);
      }
    }
  }
}

export class RoomDO extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.engine = null;
    this.rate = new Map();
    this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  deps() {
    const scale = Number(this.env.TIMING_SCALE || 1);
    return { now: () => Date.now(), rand: Math.random, bank: QUIZ_BANK, timing: scale > 0 ? scale : 1, blobs: this.blobs };
  }

  async ensure() {
    if (this.engine) return;
    const saved = await this.ctx.storage.get('s');
    this.blobs = new StoreBlobs();
    this.blobs.load(await this.ctx.storage.list({ prefix: 'b:' }));
    this.engine = new Engine(saved, this.deps());
  }

  sockets(tag) {
    return this.ctx.getWebSockets(tag).filter((ws) => ws.readyState === 1);
  }

  alive() {
    const s = this.engine.s;
    if (!s.code) return false;
    const idle = Date.now() - s.active;
    return idle < KEEP_MS || (this.ctx.getWebSockets().length > 0 && idle < STALE_MS);
  }

  async fetch(request) {
    await this.ensure();
    const url = new URL(request.url);
    const e = this.engine;

    if (url.pathname === '/claim' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      if (this.alive()) return Response.json({ ok: false }, { status: 409 });
      // 오래 방치된 연결이 남아 있으면 정리한다(이전 방 화면이 새 방에 붙지 않게)
      for (const ws of this.ctx.getWebSockets()) {
        try {
          ws.serializeAttachment({ role: 'gone', pid: null });
          ws.send(JSON.stringify({ t: 'reset' }));
          ws.close(4002, 'reset');
        } catch {}
      }
      e.claim({ code: body.code, spot: body.spot, label: body.label, solo: body.solo });
      await this.commit();
      return Response.json({ ok: true });
    }

    if (url.pathname === '/info') {
      return Response.json({
        ok: this.alive(),
        code: e.s.code,
        label: e.s.label,
        tvOn: e.s.tvOn,
        phase: e.s.phase,
        players: e.s.order.filter((id) => e.s.players[id].on).length,
      });
    }

    if (request.headers.get('Upgrade') === 'websocket') {
      if (!e.s.code) return new Response('방이 없어요', { status: 404 });
      const role = url.searchParams.get('role') === 'tv' ? 'tv' : 'player';
      const pair = new WebSocketPair();
      const [client, server] = Object.values(pair);
      this.ctx.acceptWebSocket(server, [role]);
      server.serializeAttachment({ role, pid: null });
      return new Response(null, { status: 101, webSocket: client });
    }

    return new Response('not found', { status: 404 });
  }

  limited(ws) {
    const now = Date.now();
    const r = this.rate.get(ws) || { start: now, n: 0 };
    if (now - r.start > 10000) {
      r.start = now;
      r.n = 0;
    }
    r.n += 1;
    this.rate.set(ws, r);
    return r.n > MSG_LIMIT_PER_10S;
  }

  async webSocketMessage(ws, raw) {
    await this.ensure();
    if (typeof raw !== 'string' || raw.length > (raw.startsWith('{"t":"draw"') ? DRAW_MAX : MSG_MAX) || this.limited(ws)) return;
    let m;
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    const e = this.engine;
    const att = ws.deserializeAttachment() || {};
    if (att.role === 'gone') return;

    // 연결 유지 신호: 방이 살아 있다고만 기록한다
    if (m.t === 'alive') {
      e.s.active = Date.now();
      await this.ctx.storage.put('s', e.s);
      return;
    }

    if (m.t === 'hello') {
      if (att.role === 'tv') {
        e.setTv(true);
        ws.send(JSON.stringify({ t: 'welcome', role: 'tv', code: e.s.code, lineup: Engine.lineup() }));
      } else {
        const r = e.hello(m);
        if (r.err) {
          ws.send(JSON.stringify({ t: 'error', code: r.err, msg: r.msg }));
          return;
        }
        for (const other of this.ctx.getWebSockets('player')) {
          if (other === ws) continue;
          const a = other.deserializeAttachment() || {};
          if (a.pid === r.pid) {
            other.serializeAttachment({ ...a, pid: null });
            try {
              other.send(JSON.stringify({ t: 'replaced' }));
              other.close(4001, 'replaced');
            } catch {}
          }
        }
        ws.serializeAttachment({ ...att, pid: r.pid });
        ws.send(JSON.stringify({ t: 'welcome', role: 'player', pid: r.pid, code: e.s.code, lineup: Engine.lineup() }));
      }
      await this.commit(true);
      return;
    }

    // 그림 받기(TV·폰): 아이디로 요청하면 그 그림들만 보내 준다
    if (m.t === 'blob') {
      if (att.role === 'player' && !att.pid) return;
      ws.send(JSON.stringify({ t: 'blob', d: e.getBlobs(m.ids) }));
      return;
    }

    if (att.role !== 'player' || !att.pid) return;

    if (m.t === 'start' && m.opts && m.opts.topic === 'custom') {
      if (!e.isHost(att.pid)) return;
      const cq = await loadCustomQuiz(this.env, m.opts.code).catch(() => null);
      if (!cq) {
        ws.send(JSON.stringify({ t: 'toast', msg: '우리끼리 퀴즈를 찾지 못했어요. 코드를 다시 확인해 주세요.' }));
        return;
      }
      e.cmd(att.pid, { t: 'start', game: m.game, opts: m.opts, extra: { custom: { title: cq.title, items: cq.items } } });
      this.ctx.waitUntil(markCustomQuizUsed(this.env, cq.code).catch(() => {}));
    } else if (m.t === 'start' && m.game === 'star' && m.opts && m.opts.code) {
      // 주인공 퀴즈: 미리 준비해 둔 질문 묶음을 불러와 시작
      if (!e.isHost(att.pid)) return;
      const set = await loadStarSet(this.env, m.opts.code).catch(() => null);
      if (!set) {
        ws.send(JSON.stringify({ t: 'toast', msg: '준비한 질문을 찾지 못했어요. 코드를 다시 확인해 주세요.' }));
        return;
      }
      e.cmd(att.pid, { t: 'start', game: 'star', opts: m.opts, extra: { set: { title: set.title, items: set.items } } });
      this.ctx.waitUntil(markCustomQuizUsed(this.env, set.code).catch(() => {}));
    } else {
      e.cmd(att.pid, m);
    }
    await this.commit();
  }

  async webSocketClose(ws) {
    await this.ensure();
    const att = ws.deserializeAttachment() || {};
    const e = this.engine;
    if (att.role === 'gone') return;
    if (att.role === 'tv') {
      const left = this.ctx.getWebSockets('tv').filter((x) => x !== ws && x.readyState === 1).length;
      e.setTv(left > 0);
    } else if (att.pid) {
      const still = this.ctx.getWebSockets('player').some((x) => x !== ws && x.readyState === 1 && (x.deserializeAttachment() || {}).pid === att.pid);
      if (!still) e.leave(att.pid);
    }
    this.rate.delete(ws);
    await this.commit();
  }

  async webSocketError(ws) {
    await this.webSocketClose(ws);
  }

  async alarm() {
    await this.ensure();
    this.engine.tick();
    await this.commit();
    // 알람이 조금 일찍 울려 진행되지 않았다면 다시 건다
    const dl = this.engine.s.deadline;
    if (dl && !(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(dl);
  }

  async commit(force = false) {
    const e = this.engine;
    if (e.expireBlobs()) e.dirty = true;
    const notes = e.takeNotes();
    const kicked = e.takeKicked();
    const logs = e.takeLogs();
    if (e.dirty || force) {
      e.dirty = false;
      await this.ctx.storage.put('s', e.s);
      if (e.s.deadline) await this.ctx.storage.setAlarm(e.s.deadline);
      else await this.ctx.storage.deleteAlarm();
      this.broadcast(kicked);
    }
    await this.blobs.flush(this.ctx.storage);
    for (const n of notes) this.sendTo(n.pid, { t: 'toast', msg: n.msg });
    if (logs.length) this.ctx.waitUntil(writeLogs(this.env, logs).catch((err) => console.log('log fail', String(err))));
  }

  sendTo(pid, obj) {
    const msg = JSON.stringify(obj);
    for (const ws of this.ctx.getWebSockets('player')) {
      const a = ws.deserializeAttachment() || {};
      if (a.pid === pid) {
        try {
          ws.send(msg);
        } catch {}
      }
    }
  }

  broadcast(kicked = []) {
    const e = this.engine;
    const pub = JSON.stringify(e.publicState());
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment() || {};
      try {
        if (a.pid && kicked.includes(a.pid)) {
          ws.serializeAttachment({ ...a, pid: null });
          ws.send(JSON.stringify({ t: 'kicked' }));
          ws.close(4003, 'kicked');
          continue;
        }
        if (a.role === 'player' && !a.pid) continue;
        ws.send(pub);
        if (a.role === 'player' && a.pid) ws.send(JSON.stringify(e.privateState(a.pid)));
      } catch {}
    }
  }
}
