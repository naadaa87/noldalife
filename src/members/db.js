// 회원·포인트·커뮤니티 저장소(D1). 표는 처음 쓸 때 자동으로 만들어집니다.

let ready = false;
const SCHEMA = [
  // 회원
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    pw TEXT,
    nick TEXT NOT NULL,
    nick_key TEXT NOT NULL UNIQUE,
    av INTEGER NOT NULL DEFAULT 0,
    bio TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'user',
    status TEXT NOT NULL DEFAULT 'active',
    ban_until INTEGER NOT NULL DEFAULT 0,
    ban_reason TEXT NOT NULL DEFAULT '',
    points INTEGER NOT NULL DEFAULT 0,
    streak INTEGER NOT NULL DEFAULT 0,
    best_streak INTEGER NOT NULL DEFAULT 0,
    last_attend TEXT NOT NULL DEFAULT '',
    created INTEGER NOT NULL,
    last_seen INTEGER NOT NULL,
    agreed INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS users_points ON users (points DESC)`,
  `CREATE TABLE IF NOT EXISTS identities (provider TEXT NOT NULL, pid TEXT NOT NULL, user_id INTEGER NOT NULL, email TEXT, created INTEGER NOT NULL, PRIMARY KEY (provider, pid))`,
  `CREATE INDEX IF NOT EXISTS identities_user ON identities (user_id)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id)`,
  `CREATE TABLE IF NOT EXISTS pending_social (token TEXT PRIMARY KEY, provider TEXT NOT NULL, pid TEXT NOT NULL, email TEXT, name TEXT, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pw_resets (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rate (key TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL)`,
  // 포인트·활동
  `CREATE TABLE IF NOT EXISTS point_log (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, kind TEXT NOT NULL, ref TEXT NOT NULL, pts INTEGER NOT NULL, day TEXT NOT NULL, created INTEGER NOT NULL, UNIQUE (user_id, kind, ref))`,
  `CREATE INDEX IF NOT EXISTS point_log_time ON point_log (created)`,
  `CREATE INDEX IF NOT EXISTS point_log_user ON point_log (user_id, created)`,
  `CREATE TABLE IF NOT EXISTS activity (user_id INTEGER NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, day, kind))`,
  `CREATE TABLE IF NOT EXISTS user_counts (user_id INTEGER NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, key))`,
  `CREATE TABLE IF NOT EXISTS user_games (user_id INTEGER NOT NULL, slug TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, last INTEGER NOT NULL, PRIMARY KEY (user_id, slug))`,
  `CREATE TABLE IF NOT EXISTS user_badges (user_id INTEGER NOT NULL, badge TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (user_id, badge))`,
  `CREATE TABLE IF NOT EXISTS scores (user_id INTEGER NOT NULL, game TEXT NOT NULL, best INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 1, updated INTEGER NOT NULL, PRIMARY KEY (user_id, game))`,
  `CREATE INDEX IF NOT EXISTS scores_game ON scores (game, best)`,
  // 오늘의 밸런스
  `CREATE TABLE IF NOT EXISTS daily_votes (day TEXT NOT NULL, user_id INTEGER NOT NULL, pick INTEGER NOT NULL, PRIMARY KEY (day, user_id))`,
  // 커뮤니티
  `CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    board TEXT NOT NULL,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    game TEXT NOT NULL DEFAULT '',
    created INTEGER NOT NULL,
    updated INTEGER NOT NULL DEFAULT 0,
    views INTEGER NOT NULL DEFAULT 0,
    likes INTEGER NOT NULL DEFAULT 0,
    comments INTEGER NOT NULL DEFAULT 0,
    reports INTEGER NOT NULL DEFAULT 0,
    pinned INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'ok'
  )`,
  `CREATE INDEX IF NOT EXISTS posts_board ON posts (board, status, created DESC)`,
  `CREATE INDEX IF NOT EXISTS posts_user ON posts (user_id, created DESC)`,
  `CREATE TABLE IF NOT EXISTS comments (id INTEGER PRIMARY KEY AUTOINCREMENT, post_id INTEGER NOT NULL, user_id INTEGER NOT NULL, body TEXT NOT NULL, created INTEGER NOT NULL, reports INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'ok')`,
  `CREATE INDEX IF NOT EXISTS comments_post ON comments (post_id, created)`,
  `CREATE INDEX IF NOT EXISTS comments_user ON comments (user_id, created DESC)`,
  `CREATE TABLE IF NOT EXISTS post_likes (post_id INTEGER NOT NULL, user_id INTEGER NOT NULL, created INTEGER NOT NULL, PRIMARY KEY (post_id, user_id))`,
  `CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, target_id INTEGER NOT NULL, user_id INTEGER NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open', UNIQUE (kind, target_id, user_id))`,
  // 운영
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS admin_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL DEFAULT '', detail TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)`,
];

export async function memberSchema(env) {
  if (!env.DB) return false;
  if (ready) return true;
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s.replace(/\s+/g, ' '))));
  ready = true;
  return true;
}

export const DAY = 86400000;
export const kstDay = (t = Date.now()) => new Date(t + 9 * 3600 * 1000).toISOString().slice(0, 10);
export const kstHour = (t = Date.now()) => new Date(t + 9 * 3600 * 1000).getUTCHours();
// 이번 주 월요일 0시(한국 시간)의 시각
export function weekStart(t = Date.now()) {
  const k = new Date(t + 9 * 3600 * 1000);
  const dow = (k.getUTCDay() + 6) % 7;
  const mid = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - dow * DAY;
  return mid - 9 * 3600 * 1000;
}

export const one = (env, sql, ...args) => env.DB.prepare(sql).bind(...args).first();
export const all = async (env, sql, ...args) => (await env.DB.prepare(sql).bind(...args).all()).results || [];
export const run = (env, sql, ...args) => env.DB.prepare(sql).bind(...args).run();

// 설정값(가입 받기, 공지 띠, 추가 금칙어 등)
const DEFAULTS = { signup: 'on', community: 'on', banner: '', words: '' };
let settingsCache = null;
let settingsAt = 0;
export async function getSettings(env, fresh = false) {
  if (!fresh && settingsCache && Date.now() - settingsAt < 30000) return settingsCache;
  const rows = await all(env, 'SELECT key, value FROM settings');
  settingsCache = { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) };
  settingsAt = Date.now();
  return settingsCache;
}
export async function setSetting(env, key, value) {
  if (!(key in DEFAULTS)) return false;
  await run(env, 'INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, String(value));
  settingsCache = null;
  return true;
}

// 횟수 제한. 한도를 넘으면 false.
export async function rateOk(env, key, limit, windowMs) {
  const now = Date.now();
  const row = await one(env, 'SELECT n, reset FROM rate WHERE key = ?1', key);
  if (!row || row.reset < now) {
    await run(env, 'INSERT INTO rate (key, n, reset) VALUES (?1, 1, ?2) ON CONFLICT(key) DO UPDATE SET n = 1, reset = excluded.reset', key, now + windowMs);
    return true;
  }
  if (row.n >= limit) return false;
  await run(env, 'UPDATE rate SET n = n + 1 WHERE key = ?1', key);
  return true;
}

export async function adminLog(env, actor, action, target = '', detail = '') {
  await run(env, 'INSERT INTO admin_log (actor, action, target, detail, created) VALUES (?1, ?2, ?3, ?4, ?5)', String(actor), action, String(target), String(detail).slice(0, 300), Date.now());
}

// 보관 기간이 지난 기록 정리(매일 새벽)
export async function memberPurge(env) {
  if (!(await memberSchema(env))) return;
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?1').bind(now),
    env.DB.prepare('DELETE FROM pending_social WHERE expires < ?1').bind(now),
    env.DB.prepare('DELETE FROM pw_resets WHERE expires < ?1').bind(now),
    env.DB.prepare('DELETE FROM rate WHERE reset < ?1').bind(now),
    env.DB.prepare('DELETE FROM point_log WHERE created < ?1').bind(now - 180 * DAY),
    env.DB.prepare('DELETE FROM activity WHERE day < ?1').bind(kstDay(now - 60 * DAY)),
    env.DB.prepare('DELETE FROM daily_votes WHERE day < ?1').bind(kstDay(now - 60 * DAY)),
    env.DB.prepare(`DELETE FROM reports WHERE status = 'done' AND created < ?1`).bind(now - 365 * DAY),
    env.DB.prepare(`DELETE FROM posts WHERE status = 'deleted' AND updated < ?1`).bind(now - 30 * DAY),
    env.DB.prepare(`DELETE FROM comments WHERE status = 'deleted' AND created < ?1`).bind(now - 30 * DAY),
    env.DB.prepare('DELETE FROM admin_log WHERE created < ?1').bind(now - 730 * DAY),
  ]);
}
