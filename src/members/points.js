// 포인트·등급·뱃지·미션·랭킹
import { RULES, MISSIONS, missionsOf, BADGES, badgeById, levelOf, SOLO, soloById } from '../../content/levels.mjs';
import { GAME_META } from '../generated/meta.js';
import { BALANCE_BANK } from '../content/balance-bank.js';
import { one, all, run, kstDay, kstHour, weekStart, DAY } from './db.js';

async function addPoints(env, uid, kind, ref, pts, day) {
  const r = await run(env, 'INSERT OR IGNORE INTO point_log (user_id, kind, ref, pts, day, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6)', uid, kind, String(ref), pts, day, Date.now());
  if (!r.meta.changes) return null;
  if (pts) await run(env, 'UPDATE users SET points = MAX(0, points + ?2) WHERE id = ?1', uid, pts);
  return pts;
}
async function bump(env, uid, day, kind) {
  const r = await one(env, 'INSERT INTO activity (user_id, day, kind, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT(user_id, day, kind) DO UPDATE SET n = n + 1 RETURNING n', uid, day, kind);
  return r ? r.n : 1;
}
async function todayN(env, uid, day, kind) {
  const r = await one(env, 'SELECT n FROM activity WHERE user_id = ?1 AND day = ?2 AND kind = ?3', uid, day, kind);
  return r ? r.n : 0;
}
async function countUp(env, uid, key) {
  const r = await one(env, 'INSERT INTO user_counts (user_id, key, n) VALUES (?1, ?2, 1) ON CONFLICT(user_id, key) DO UPDATE SET n = n + 1 RETURNING n', uid, key);
  return r ? r.n : 1;
}

// 한 번의 활동을 처리하는 동안 얻은 것을 모아 화면에 돌려준다.
function ctxOf(user) {
  return { uid: user.id, before: user.points, day: kstDay(), gains: [], badges: [] };
}
async function give(env, c, kind, ref, pts = RULES[kind].pts, label = RULES[kind].label) {
  const got = await addPoints(env, c.uid, kind, ref, pts, c.day);
  if (got == null) return false;
  if (got > 0) c.gains.push({ label, pts: got });
  return true;
}
// 하루 한도 안에서만 포인트를 준다. 횟수는 한도와 상관없이 센다.
async function giveCapped(env, c, kind, ref) {
  const n = await bump(env, c.uid, c.day, kind);
  const rule = RULES[kind];
  const pts = !rule.cap || n <= rule.cap ? rule.pts : 0;
  await give(env, c, kind, ref, pts);
  return n;
}
async function grant(env, c, id) {
  const b = badgeById[id];
  if (!b) return;
  const r = await run(env, 'INSERT OR IGNORE INTO user_badges (user_id, badge, created) VALUES (?1, ?2, ?3)', c.uid, id, Date.now());
  if (!r.meta.changes) return;
  c.badges.push({ id: b.id, name: b.name, desc: b.desc, tier: b.tier, icon: b.icon });
  if (b.pts) await give(env, c, 'badge', id, b.pts, `뱃지 ‘${b.name}’`);
}

async function checkMissions(env, c) {
  const ids = missionsOf(c.day);
  const rows = await all(env, 'SELECT kind, n FROM activity WHERE user_id = ?1 AND day = ?2', c.uid, c.day);
  const n = Object.fromEntries(rows.map((r) => [r.kind, r.n]));
  let done = 0;
  for (const id of ids) {
    const m = MISSIONS[id];
    if ((n[m.kind] || 0) >= m.need) {
      done++;
      await give(env, c, 'mission', `${c.day}:${id}`, RULES.mission.pts, `미션 ‘${m.label}’`);
    }
  }
  if (done === ids.length) {
    const first = await give(env, c, 'mission_all', c.day);
    if (first) {
      const total = await countUp(env, c.uid, 'mission_all');
      if (total >= 10) await grant(env, c, 'mission10');
    }
  }
}

async function finish(env, c) {
  await checkMissions(env, c);
  const u = await one(env, 'SELECT points FROM users WHERE id = ?1', c.uid);
  const after = u ? u.points : c.before;
  const l0 = levelOf(c.before);
  const l1 = levelOf(after);
  return {
    gained: c.gains.reduce((s, g) => s + g.pts, 0),
    gains: c.gains,
    badges: c.badges,
    points: after,
    level: l1,
    levelUp: l1.lv > l0.lv ? l1 : null,
  };
}

// ── 활동별 처리 ──
export async function onJoin(env, user) {
  const c = ctxOf(user);
  await give(env, c, 'join', 'once');
  await grant(env, c, 'hello');
  return finish(env, c);
}

export async function onAttend(env, user) {
  const c = ctxOf(user);
  if (user.last_attend === c.day) return null;
  const yesterday = kstDay(Date.now() - DAY);
  const streak = user.last_attend === yesterday ? user.streak + 1 : 1;
  const r = await run(env, 'UPDATE users SET last_attend = ?2, streak = ?3, best_streak = MAX(best_streak, ?3) WHERE id = ?1 AND last_attend != ?2', c.uid, c.day, streak);
  if (!r.meta.changes) return null;
  await bump(env, c.uid, c.day, 'attend');
  await give(env, c, 'attend', c.day);
  if (streak % 7 === 0) await give(env, c, 'streak7', c.day, RULES.streak7.pts, `${streak}일 연속 출석`);
  if (streak >= 3) await grant(env, c, 'streak3');
  if (streak >= 7) await grant(env, c, 'streak7');
  if (streak >= 30) await grant(env, c, 'streak30');
  const out = await finish(env, c);
  out.streak = streak;
  return out;
}

async function playInner(env, c, slug) {
  const meta = GAME_META[slug];
  if (!meta) return false;
  const n = await todayN(env, c.uid, c.day, 'play');
  const pts = n < RULES.play.cap ? RULES.play.pts : 0;
  const first = await give(env, c, 'play', `${c.day}:${slug}`, pts);
  if (!first) return false;
  await bump(env, c.uid, c.day, 'play');
  if (meta.k === 'tool') await bump(env, c.uid, c.day, 'tool');
  await run(env, 'INSERT INTO user_games (user_id, slug, n, last) VALUES (?1, ?2, 1, ?3) ON CONFLICT(user_id, slug) DO UPDATE SET n = n + 1, last = excluded.last', c.uid, slug, Date.now());
  if (kstHour() < 4) await grant(env, c, 'night');
  const rows = await all(env, 'SELECT slug FROM user_games WHERE user_id = ?1', c.uid);
  const total = rows.length;
  if (total >= 5) await grant(env, c, 'try5');
  if (total >= 20) await grant(env, c, 'try20');
  if (total >= 50) await grant(env, c, 'try50');
  const auds = new Set();
  let tools = 0;
  for (const r of rows) {
    const m = GAME_META[r.slug];
    if (!m) continue;
    m.a.forEach((a) => auds.add(a));
    if (m.k === 'tool') tools++;
  }
  if (['big', 'crew', 'duo', 'solo'].every((a) => auds.has(a))) await grant(env, c, 'aud4');
  if (tools >= 5) await grant(env, c, 'tool5');
  return true;
}
export async function onPlay(env, user, slug) {
  const c = ctxOf(user);
  if (!(await playInner(env, c, String(slug || '')))) return null;
  return finish(env, c);
}

export async function onSolo(env, user, game, score) {
  const s = soloById[game];
  const v = Math.round(Number(score));
  if (!s || !Number.isFinite(v) || v < s.min || v > s.max) return { error: '기록을 저장하지 못했어요.' };
  const c = ctxOf(user);
  const prev = await one(env, 'SELECT best, tries FROM scores WHERE user_id = ?1 AND game = ?2', c.uid, game);
  const better = !prev || (s.better === 'low' ? v < prev.best : v > prev.best);
  const now = Date.now();
  if (!prev) await run(env, 'INSERT OR IGNORE INTO scores (user_id, game, best, tries, updated) VALUES (?1, ?2, ?3, 1, ?4)', c.uid, game, v, now);
  else if (better) await run(env, 'UPDATE scores SET best = ?3, tries = tries + 1, updated = ?4 WHERE user_id = ?1 AND game = ?2', c.uid, game, v, now);
  else await run(env, 'UPDATE scores SET tries = tries + 1 WHERE user_id = ?1 AND game = ?2', c.uid, game);

  const n = await bump(env, c.uid, c.day, 'solo');
  await give(env, c, 'solo', `${c.day}:${n}`, n <= RULES.solo.cap ? RULES.solo.pts : 0);
  if (better && prev) {
    const bn = await bump(env, c.uid, c.day, 'best');
    await give(env, c, 'best', `${c.day}:${bn}`, bn <= RULES.best.cap ? RULES.best.pts : 0);
  }
  await playInner(env, c, game);
  await grant(env, c, 'solo1');
  const kinds = await one(env, 'SELECT COUNT(*) AS c FROM scores WHERE user_id = ?1', c.uid);
  if (kinds && kinds.c >= 8) await grant(env, c, 'solo8');
  const best = better ? v : prev.best;
  if (game === 'reaction' && best <= 220) await grant(env, c, 'react220');
  if (game === 'order25' && best <= 20000) await grant(env, c, 'order20');
  const cmp = s.better === 'low' ? '<' : '>';
  const pos = await one(env, `SELECT (SELECT COUNT(*) FROM scores WHERE game = ?1 AND best ${cmp} ?2) AS ahead, (SELECT COUNT(*) FROM scores WHERE game = ?1) AS total`, game, best);
  if (pos && pos.total >= 20 && pos.ahead < 10) await grant(env, c, 'top10');
  rankCache.delete(`game:${game}`);
  const out = await finish(env, c);
  out.best = best;
  out.isBest = better;
  out.rank = pos ? pos.ahead + 1 : null;
  out.total = pos ? pos.total : null;
  return out;
}

// 오늘의 밸런스: 날짜마다 질문 하나. 연애 질문은 빼고 고른다.
const DAILY_POOL = BALANCE_BANK.filter((b) => b.t !== 'love');
export function dailyQuestion(day = kstDay()) {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY);
  const q = DAILY_POOL[(n * 7 + 3) % DAILY_POOL.length];
  return { day, a: q.a, b: q.b };
}
export async function dailyState(env, user) {
  const q = dailyQuestion();
  const rows = await all(env, 'SELECT pick, COUNT(*) AS c FROM daily_votes WHERE day = ?1 GROUP BY pick', q.day);
  const counts = [0, 0];
  rows.forEach((r) => (counts[r.pick ? 1 : 0] = r.c));
  let my = null;
  if (user) {
    const v = await one(env, 'SELECT pick FROM daily_votes WHERE day = ?1 AND user_id = ?2', q.day, user.id);
    if (v) my = v.pick;
  }
  return { ...q, counts, my };
}
export async function onVote(env, user, pick) {
  const c = ctxOf(user);
  const r = await run(env, 'INSERT OR IGNORE INTO daily_votes (day, user_id, pick) VALUES (?1, ?2, ?3)', c.day, c.uid, pick ? 1 : 0);
  if (!r.meta.changes) return null;
  await bump(env, c.uid, c.day, 'vote');
  await give(env, c, 'vote', c.day);
  const total = await countUp(env, c.uid, 'vote');
  if (total >= 7) await grant(env, c, 'vote7');
  return finish(env, c);
}

export async function onPost(env, user, postId) {
  const c = ctxOf(user);
  await giveCapped(env, c, 'post', `p${postId}`);
  const total = await countUp(env, c.uid, 'post');
  if (total >= 1) await grant(env, c, 'post1');
  if (total >= 10) await grant(env, c, 'post10');
  return finish(env, c);
}
export async function onComment(env, user, commentId) {
  const c = ctxOf(user);
  await giveCapped(env, c, 'comment', `c${commentId}`);
  const total = await countUp(env, c.uid, 'comment');
  if (total >= 10) await grant(env, c, 'cmt10');
  if (total >= 50) await grant(env, c, 'cmt50');
  return finish(env, c);
}
// 좋아요를 누른 사람(미션용 횟수)과 받은 사람(포인트)
export async function onLike(env, liker, postId, authorId) {
  const c = ctxOf(liker);
  await bump(env, c.uid, c.day, 'like');
  const mine = await finish(env, c);
  if (authorId && authorId !== liker.id) {
    const author = await one(env, 'SELECT id, points FROM users WHERE id = ?1', authorId);
    if (author) {
      const a = ctxOf(author);
      const n = await todayN(env, a.uid, a.day, 'liked');
      const first = await give(env, a, 'liked', `p${postId}:u${liker.id}`, n < RULES.liked.cap ? RULES.liked.pts : 0);
      if (first) {
        await bump(env, a.uid, a.day, 'liked');
        const total = await countUp(env, a.uid, 'liked');
        if (total >= 10) await grant(env, a, 'liked10');
        if (total >= 50) await grant(env, a, 'liked50');
      }
    }
  }
  return mine;
}
export async function onRoom(env, user) {
  const c = ctxOf(user);
  await countUp(env, c.uid, 'room');
  await grant(env, c, 'room1');
  return finish(env, c);
}
export async function onProfile(env, user) {
  const c = ctxOf(user);
  await grant(env, c, 'profile');
  return finish(env, c);
}
// 관리자가 직접 주거나 빼는 포인트
export async function adminPoints(env, uid, pts, reason) {
  const day = kstDay();
  await run(env, 'INSERT INTO point_log (user_id, kind, ref, pts, day, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6)', uid, 'admin', `${Date.now()}:${String(reason || '').slice(0, 60)}`, pts, day, Date.now());
  await run(env, 'UPDATE users SET points = MAX(0, points + ?2) WHERE id = ?1', uid, pts);
}

// ── 내 정보 ──
export async function missionState(env, uid, day = kstDay()) {
  const rows = await all(env, 'SELECT kind, n FROM activity WHERE user_id = ?1 AND day = ?2', uid, day);
  const n = Object.fromEntries(rows.map((r) => [r.kind, r.n]));
  return missionsOf(day).map((id) => {
    const m = MISSIONS[id];
    const have = Math.min(m.need, n[m.kind] || 0);
    return { id, label: m.label, need: m.need, have, done: have >= m.need, href: m.href || '' };
  });
}

export function publicUser(u) {
  const l = levelOf(u.points);
  return { id: u.id, nick: u.nick, av: u.av, lv: l.lv, lvName: l.name, points: u.points };
}

export async function fullProfile(env, u) {
  const day = kstDay();
  const [badges, scores, counts, games, idents, week, posts, rank] = await Promise.all([
    all(env, 'SELECT badge, created FROM user_badges WHERE user_id = ?1 ORDER BY created', u.id),
    all(env, 'SELECT game, best, tries FROM scores WHERE user_id = ?1', u.id),
    all(env, 'SELECT key, n FROM user_counts WHERE user_id = ?1', u.id),
    one(env, 'SELECT COUNT(*) AS c FROM user_games WHERE user_id = ?1', u.id),
    all(env, 'SELECT provider FROM identities WHERE user_id = ?1', u.id),
    one(env, 'SELECT COALESCE(SUM(pts), 0) AS s FROM point_log WHERE user_id = ?1 AND created >= ?2', u.id, weekStart()),
    one(env, `SELECT COUNT(*) AS c FROM posts WHERE user_id = ?1 AND status = 'ok'`, u.id),
    one(env, `SELECT COUNT(*) AS c FROM users WHERE points > ?1 AND status = 'active'`, u.points),
  ]);
  const log = await all(env, 'SELECT kind, pts, created FROM point_log WHERE user_id = ?1 AND pts != 0 ORDER BY id DESC LIMIT 20', u.id);
  return {
    email: u.email || '',
    hasPassword: !!u.pw,
    providers: idents.map((i) => i.provider),
    bio: u.bio,
    created: u.created,
    streak: u.last_attend === day || u.last_attend === kstDay(Date.now() - DAY) ? u.streak : 0,
    bestStreak: u.best_streak,
    attended: u.last_attend === day,
    missions: await missionState(env, u.id, day),
    badges: badges.map((b) => b.badge),
    scores,
    counts: Object.fromEntries(counts.map((c) => [c.key, c.n])),
    games: games ? games.c : 0,
    posts: posts ? posts.c : 0,
    weekPoints: week ? week.s : 0,
    rank: rank ? rank.c + 1 : null,
    log: log.map((l) => ({ label: (RULES[l.kind] || {}).label || (l.kind === 'badge' ? '뱃지 획득' : l.kind === 'admin' ? '운영자 조정' : l.kind), pts: l.pts, t: l.created })),
  };
}

// ── 랭킹 ── (30초 동안은 같은 결과를 돌려준다)
const rankCache = new Map();
async function cached(key, ms, fn) {
  const hit = rankCache.get(key);
  if (hit && Date.now() - hit.t < ms) return hit.v;
  const v = await fn();
  rankCache.set(key, { t: Date.now(), v });
  return v;
}
const rowOf = (r) => ({ id: r.id, nick: r.nick, av: r.av, lv: levelOf(r.points).lv, lvName: levelOf(r.points).name, points: r.points, value: r.value });

export async function ranking(env, kind, game) {
  if (kind === 'week') {
    return cached('week', 30000, async () => {
      const rows = await all(env, `SELECT u.id, u.nick, u.av, u.points, SUM(p.pts) AS value FROM point_log p JOIN users u ON u.id = p.user_id WHERE p.created >= ?1 AND u.status = 'active' GROUP BY p.user_id HAVING value > 0 ORDER BY value DESC, u.id LIMIT 50`, weekStart());
      return rows.map(rowOf);
    });
  }
  if (kind === 'game') {
    const s = soloById[game];
    if (!s) return [];
    return cached(`game:${game}`, 30000, async () => {
      const rows = await all(env, `SELECT u.id, u.nick, u.av, u.points, s.best AS value FROM scores s JOIN users u ON u.id = s.user_id WHERE s.game = ?1 AND u.status = 'active' ORDER BY s.best ${s.better === 'low' ? 'ASC' : 'DESC'}, s.updated LIMIT 50`, game);
      return rows.map(rowOf);
    });
  }
  return cached('total', 30000, async () => {
    const rows = await all(env, `SELECT id, nick, av, points, points AS value FROM users WHERE status = 'active' AND points > 0 ORDER BY points DESC, id LIMIT 50`);
    return rows.map(rowOf);
  });
}
// 혼자 하는 게임마다 1위 기록(목록 화면용)
export async function soloTops(env) {
  return cached('solotops', 60000, async () => {
    const out = {};
    for (const s of SOLO) {
      const r = await one(env, `SELECT u.nick, s.best FROM scores s JOIN users u ON u.id = s.user_id WHERE s.game = ?1 AND u.status = 'active' ORDER BY s.best ${s.better === 'low' ? 'ASC' : 'DESC'} LIMIT 1`, s.id);
      const c = await one(env, 'SELECT COUNT(*) AS c FROM scores WHERE game = ?1', s.id);
      out[s.id] = { top: r ? { nick: r.nick, best: r.best } : null, players: c ? c.c : 0 };
    }
    return out;
  });
}
export function clearRankCache() {
  rankCache.clear();
}
export { BADGES };
