// 놀다 추가 기능 서버: 단체 행사 예약, 방문·페이지뷰 기록(KPI), 검색어, 관리자 KPI·예약·SEO
import { cleanText } from './lib/filter.js';
import { one, all, run, rateOk, adminLog, kstDay, DAY, memberSchema } from './members/db.js';
import { clientKey, currentUser, mailReady } from './members/auth.js';
import { SITE } from '../site.config.mjs';
import { PAGES } from './generated/pages.js';
const INDEXNOW_KEY = SITE.indexNowKey;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS reservations (id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL UNIQUE, type TEXT NOT NULL, kind TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new', name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', org TEXT NOT NULL DEFAULT '', event_date TEXT NOT NULL DEFAULT '', people INTEGER NOT NULL DEFAULT 0, place TEXT NOT NULL DEFAULT '', msg TEXT NOT NULL DEFAULT '', src TEXT NOT NULL DEFAULT '', uid INTEGER NOT NULL DEFAULT 0, memo TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS reservations_time ON reservations (created DESC)`,
  `CREATE INDEX IF NOT EXISTS reservations_user ON reservations (uid, created DESC)`,
  `CREATE TABLE IF NOT EXISTS hits (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, day TEXT NOT NULL, hr INTEGER NOT NULL, vid TEXT NOT NULL, sid TEXT NOT NULL, nv INTEGER NOT NULL DEFAULT 0, ev TEXT NOT NULL, path TEXT NOT NULL, k TEXT NOT NULL DEFAULT '', src TEXT NOT NULL DEFAULT '', dev TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT '', ctry TEXT NOT NULL DEFAULT '', uid INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS hits_day ON hits (day, ev)`,
];
let ready = false;
export async function noldaSchema(env) {
  if (ready || !env.DB) return;
  await memberSchema(env);
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  ready = true;
}

// ───────── 예약 신청 ─────────
import { BOOK_TYPES, BOOK_KINDS, BOOK_STATUS } from './nolda-labels.js';
export { BOOK_TYPES, BOOK_KINDS, BOOK_STATUS };
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => CODE_CH[b % CODE_CH.length]).join('');
const digits = (s) => String(s || '').replace(/\D/g, '');

export async function addReservation(env, request, b, ctx) {
  await noldaSchema(env);
  if (!b || typeof b !== 'object') return { err: '내용을 읽지 못했어요.' };
  if (b.hp) return { ok: true, code: 'OK' }; // 자동 입력 방지용 빈칸
  if (!(await rateOk(env, `book:${await clientKey(request)}`, 5, 3600 * 1000))) return { err: '신청이 너무 많아요. 잠시 뒤에 다시 해 주세요.' };
  const type = BOOK_TYPES[b.type] ? b.type : '';
  const kind = BOOK_KINDS.includes(b.kind) ? b.kind : '';
  const name = cleanText(b.name, 30);
  const phone = digits(b.phone).slice(0, 13);
  const email = String(b.email || '').trim().slice(0, 120);
  const people = Math.max(0, Math.min(5000, parseInt(b.people, 10) || 0));
  const date = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : '';
  if (!type) return { err: '신청 종류를 골라 주세요.' };
  if (!name) return { err: '이름(담당자)을 적어 주세요.' };
  if (phone.length < 9 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { err: '연락받을 전화번호나 이메일 중 하나는 꼭 적어 주세요.' };
  if (!b.agree) return { err: '개인정보 수집·이용에 동의해 주세요.' };
  const u = await currentUser(env, request).catch(() => null);
  const now = Date.now();
  let code = newCode();
  for (let i = 0; i < 4 && (await one(env, 'SELECT 1 FROM reservations WHERE code = ?1', code)); i++) code = newCode();
  await run(
    env,
    `INSERT INTO reservations (code, type, kind, name, phone, email, org, event_date, people, place, msg, src, uid, created, updated) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?14)`,
    code, type, kind, name, phone, email, cleanText(b.org, 60), date, people, cleanText(b.place, 60), cleanText(b.msg, 1000), cleanText(b.src, 40), u ? u.id : 0, now,
  );
  if (mailReady(env) && ctx) {
    ctx.waitUntil(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify({
          from: env.MAIL_FROM,
          to: [env.BOOK_NOTIFY || SITE.email],
          subject: `[놀다] 새 예약 신청 ${code} · ${BOOK_TYPES[type]}`,
          text: `접수번호 ${code}\n종류 ${BOOK_TYPES[type]} / ${kind}\n날짜 ${date || '미정'} · 인원 ${people || '미정'}\n장소 ${b.place || '-'}\n신청자 ${name} ${b.org ? `(${b.org})` : ''}\n연락처 ${phone || '-'} / ${email || '-'}\n\n${b.msg || ''}\n\n관리 화면의 '예약' 탭에서 확인해 주세요.`,
        }),
      }).catch(() => {}),
    );
  }
  return { ok: true, code };
}
const pubRow = (r) => ({ code: r.code, type: BOOK_TYPES[r.type], kind: r.kind, date: r.event_date, people: r.people, status: r.status, statusLabel: BOOK_STATUS[r.status], created: r.created });
export async function myReservations(env, request) {
  await noldaSchema(env);
  const u = await currentUser(env, request).catch(() => null);
  if (!u) return { rows: [] };
  return { rows: (await all(env, 'SELECT * FROM reservations WHERE uid = ?1 ORDER BY created DESC LIMIT 30', u.id)).map(pubRow) };
}
export async function checkReservation(env, request, code, tail) {
  await noldaSchema(env);
  if (!(await rateOk(env, `bookchk:${await clientKey(request)}`, 20, 3600 * 1000))) return { err: '조회가 너무 많아요. 잠시 뒤에 다시 해 주세요.' };
  const r = await one(env, 'SELECT * FROM reservations WHERE code = ?1', String(code || '').toUpperCase().slice(0, 8));
  const t = digits(tail);
  if (!r || t.length !== 4 || !(r.phone.endsWith(t) || r.email.slice(0, 4) === tail)) return { err: '접수번호와 연락처 끝 네 자리가 맞는 신청을 찾지 못했어요.' };
  return { row: pubRow(r) };
}

// ───────── 방문 기록 ─────────
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|monitor|facebookexternalhit|embedly|whatsapp|kakaotalk-scrap|yeti|daumoa/i;
const SRC_RULES = [
  [/(^|\.)naver\.(com|me)$/, 'naver'], [/(^|\.)google\./, 'google'], [/(^|\.)(daum\.net|kakao\.com)$/, 'daum·kakao'], [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)(instagram\.com|l\.instagram\.com)$/, 'instagram'], [/(^|\.)(facebook\.com|fb\.com)$/, 'facebook'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
  [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'x'], [/(^|\.)threads\.net$/, 'threads'], [/(^|\.)(chatgpt\.com|openai\.com)$/, 'chatgpt'], [/(^|\.)perplexity\.ai$/, 'perplexity'], [/(^|\.)claude\.ai$/, 'claude'], [/(^|\.)gemini\.google\.com$/, 'gemini'],
];
export function sourceOf(ref, utm, host) {
  const u = String(utm || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 24);
  if (u) return `utm:${u}`;
  let h = '';
  try {
    h = new URL(ref).hostname.replace(/^www\./, '');
  } catch {
    return 'direct';
  }
  if (!h || h === host) return 'direct';
  for (const [re, name] of SRC_RULES) if (re.test(h)) return name;
  return h.slice(0, 40);
}
const devOf = (ua) => (/ipad|tablet|sm-t|tab /i.test(ua) ? 'tablet' : /mobi|android|iphone/i.test(ua) ? 'mobile' : 'desktop');
const EVENTS = new Set(['pv', 'play', 'fav', 'search', 'search0', 'share', 'book_open', 'plan', 'tv', 'solo', 'join_open', 'book_done']);
const cleanPath = (p) => (String(p || '/').split('?')[0].split('#')[0].replace(/[^\w\-./%가-힣]/g, '').slice(0, 120) || '/');

export async function recordHit(env, request, b) {
  if (!env.DB || !b) return;
  const ua = request.headers.get('user-agent') || '';
  if (BOT.test(ua)) return;
  const vid = String(b.v || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
  const sid = String(b.s || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
  const ev = EVENTS.has(b.e) ? b.e : 'pv';
  if (!vid || !sid) return;
  await noldaSchema(env);
  if (!(await rateOk(env, `hit:${vid}`, 400, 3600 * 1000))) return;
  const now = Date.now();
  const path = cleanPath(b.p);
  const lang = (path.match(/^\/(en|zh|ja)(\/|$)/) || [, 'ko'])[1];
  const host = new URL(request.url).hostname;
  const src = sourceOf(b.r, b.u, host);
  const ctry = ((request.cf && request.cf.country) || '').slice(0, 2);
  const k = ev === 'search' || ev === 'search0' ? cleanText(b.k, 40).toLowerCase() : String(b.k || '').replace(/[^\w\-가-힣]/g, '').slice(0, 40);
  let uid = 0;
  if ((request.headers.get('cookie') || '').includes('pan_sid=') && ev === 'pv') {
    const u = await currentUser(env, request).catch(() => null);
    if (u) uid = u.id;
  }
  await run(
    env,
    `INSERT INTO hits (ts, day, hr, vid, sid, nv, ev, path, k, src, dev, lang, ctry, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)`,
    now, kstDay(now), new Date(now + 9 * 3600 * 1000).getUTCHours(), vid, sid, b.n ? 1 : 0, ev, path, k, src, devOf(ua), lang, ctry, uid,
  );
}

// ───────── KPI ─────────
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
const dayDiff = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
const kstStart = (d) => Date.parse(`${d}T00:00:00+09:00`);
async function totals(env, from, to) {
  const t0 = kstStart(from);
  const t1 = kstStart(addDays(to, 1));
  const [v, bounce, ev, joins, books, posts, comments, booksOk] = await Promise.all([
    one(env, `SELECT COUNT(*) pv, COUNT(DISTINCT vid) uv, COUNT(DISTINCT sid) sess, COUNT(DISTINCT CASE WHEN nv = 1 THEN vid END) newv, COUNT(DISTINCT CASE WHEN uid > 0 THEN uid END) members FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2`, from, to),
    one(env, `SELECT COUNT(*) n FROM (SELECT sid FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY sid HAVING COUNT(*) = 1)`, from, to),
    all(env, `SELECT ev, COUNT(*) n, COUNT(DISTINCT sid) s FROM hits WHERE ev != 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY ev`, from, to),
    one(env, `SELECT COUNT(*) n FROM users WHERE created >= ?1 AND created < ?2`, t0, t1),
    one(env, `SELECT COUNT(*) n FROM reservations WHERE created >= ?1 AND created < ?2`, t0, t1),
    one(env, `SELECT COUNT(*) n FROM posts WHERE created >= ?1 AND created < ?2`, t0, t1),
    one(env, `SELECT COUNT(*) n FROM comments WHERE created >= ?1 AND created < ?2`, t0, t1),
    one(env, `SELECT COUNT(*) n FROM reservations WHERE created >= ?1 AND created < ?2 AND status IN ('confirm', 'done')`, t0, t1),
  ]);
  const e = Object.fromEntries(ev.map((x) => [x.ev, x]));
  const n = (k) => (e[k] ? e[k].n : 0);
  return {
    pv: v.pv || 0, uv: v.uv || 0, sess: v.sess || 0, newv: v.newv || 0, members: v.members || 0,
    bounce: v.sess ? Math.round(((bounce.n || 0) / v.sess) * 1000) / 10 : 0,
    pps: v.sess ? Math.round((v.pv / v.sess) * 10) / 10 : 0,
    plays: n('play'), playSess: e.play ? e.play.s : 0, tv: n('tv'), solo: n('solo'), favs: n('fav'), shares: n('share'), plans: n('plan'),
    searches: n('search') + n('search0'), zero: n('search0'), bookOpen: n('book_open'),
    joins: joins.n || 0, books: books.n || 0, booksOk: booksOk.n || 0, posts: posts.n || 0, comments: comments.n || 0,
  };
}
export async function kpi(env, url) {
  await noldaSchema(env);
  const today = kstDay();
  let to = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('to') || '') ? url.searchParams.get('to') : today;
  let from = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get('from') || '') ? url.searchParams.get('from') : addDays(to, -6);
  if (from > to) [from, to] = [to, from];
  if (dayDiff(from, to) > 365) from = addDays(to, -365);
  const len = dayDiff(from, to) + 1;
  const pto = addDays(from, -1);
  const pfrom = addDays(pto, -(len - 1));
  const q = (sql) => all(env, sql, from, to);
  const [cur, prev, daily, dailyEv, hourly, pages, games, sources, devices, langs, countries, plays, searches, zero, weekday, bookStat, bookType, bookKind, funnelDetail] = await Promise.all([
    totals(env, from, to),
    totals(env, pfrom, pto),
    q(`SELECT day, COUNT(*) pv, COUNT(DISTINCT vid) uv, COUNT(DISTINCT sid) sess, COUNT(DISTINCT CASE WHEN nv = 1 THEN vid END) newv FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY day ORDER BY day`),
    q(`SELECT day, ev, COUNT(*) n FROM hits WHERE ev IN ('play', 'search', 'search0') AND day BETWEEN ?1 AND ?2 GROUP BY day, ev`),
    q(`SELECT hr, COUNT(*) n FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY hr ORDER BY hr`),
    q(`SELECT path, COUNT(*) pv, COUNT(DISTINCT vid) uv FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY path ORDER BY pv DESC LIMIT 40`),
    q(`SELECT path, COUNT(*) pv FROM hits WHERE ev = 'pv' AND (path LIKE '/games/%' OR path LIKE '/__/games/%') AND day BETWEEN ?1 AND ?2 GROUP BY path ORDER BY pv DESC LIMIT 20`),
    q(`SELECT src, COUNT(DISTINCT sid) s, COUNT(*) pv FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY src ORDER BY s DESC LIMIT 20`),
    q(`SELECT dev, COUNT(DISTINCT sid) s FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY dev ORDER BY s DESC`),
    q(`SELECT lang, COUNT(*) pv, COUNT(DISTINCT vid) uv FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY lang ORDER BY pv DESC`),
    q(`SELECT ctry, COUNT(DISTINCT vid) uv FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY ctry ORDER BY uv DESC LIMIT 15`),
    q(`SELECT k, COUNT(*) n, COUNT(DISTINCT vid) uv FROM hits WHERE ev = 'play' AND day BETWEEN ?1 AND ?2 GROUP BY k ORDER BY n DESC LIMIT 20`),
    q(`SELECT k, COUNT(*) n FROM hits WHERE ev IN ('search', 'search0') AND k != '' AND day BETWEEN ?1 AND ?2 GROUP BY k ORDER BY n DESC LIMIT 25`),
    q(`SELECT k, COUNT(*) n FROM hits WHERE ev = 'search0' AND k != '' AND day BETWEEN ?1 AND ?2 GROUP BY k ORDER BY n DESC LIMIT 15`),
    q(`SELECT CAST(strftime('%w', day) AS INTEGER) wd, COUNT(*) pv FROM hits WHERE ev = 'pv' AND day BETWEEN ?1 AND ?2 GROUP BY wd`),
    all(env, `SELECT status, COUNT(*) n FROM reservations WHERE created >= ?1 AND created < ?2 GROUP BY status`, kstStart(from), kstStart(addDays(to, 1))),
    all(env, `SELECT type, COUNT(*) n FROM reservations WHERE created >= ?1 AND created < ?2 GROUP BY type`, kstStart(from), kstStart(addDays(to, 1))),
    all(env, `SELECT kind, COUNT(*) n, SUM(people) people FROM reservations WHERE created >= ?1 AND created < ?2 GROUP BY kind ORDER BY n DESC`, kstStart(from), kstStart(addDays(to, 1))),
    one(env, `SELECT COUNT(DISTINCT sid) n FROM hits WHERE ev = 'pv' AND (path LIKE '/games/%' OR path LIKE '/__/games/%') AND day BETWEEN ?1 AND ?2`, from, to),
  ]);
  const days = [];
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d);
  const dm = Object.fromEntries(daily.map((r) => [r.day, r]));
  const em = {};
  for (const r of dailyEv) (em[r.day] ||= {})[r.ev] = r.n;
  return {
    from, to, pfrom, pto, len, cur, prev,
    daily: days.map((d) => ({ day: d, pv: dm[d] ? dm[d].pv : 0, uv: dm[d] ? dm[d].uv : 0, sess: dm[d] ? dm[d].sess : 0, newv: dm[d] ? dm[d].newv : 0, play: (em[d] || {}).play || 0, search: ((em[d] || {}).search || 0) + ((em[d] || {}).search0 || 0) })),
    hourly, pages, games, sources, devices, langs, countries, plays, searches, zero, weekday,
    book: { status: bookStat, type: bookType, kind: bookKind },
    funnel: [
      ['방문(세션)', cur.sess],
      ['게임 소개 조회', funnelDetail.n || 0],
      ['게임 시작', cur.playSess],
      ['회원가입', cur.joins],
      ['예약 신청', cur.books],
    ],
    labels: { type: BOOK_TYPES, status: BOOK_STATUS },
  };
}

// ───────── 관리자: 예약 ─────────
export async function adminBook(request, env, url, actor, sub) {
  await noldaSchema(env);
  if (sub === 'book' && request.method === 'GET') {
    const st = url.searchParams.get('status') || '';
    const qq = `%${(url.searchParams.get('q') || '').slice(0, 30)}%`;
    const rows = await all(
      env,
      `SELECT * FROM reservations WHERE (?1 = '' OR status = ?1) AND (name LIKE ?2 OR code LIKE ?2 OR org LIKE ?2 OR phone LIKE ?2 OR place LIKE ?2) ORDER BY created DESC LIMIT 300`,
      BOOK_STATUS[st] ? st : '', qq,
    );
    const counts = await all(env, 'SELECT status, COUNT(*) n FROM reservations GROUP BY status');
    return { rows, counts, labels: { type: BOOK_TYPES, status: BOOK_STATUS } };
  }
  const m = sub.match(/^book\/(\d+)$/);
  if (m && request.method === 'POST') {
    const b = (await request.json().catch(() => null)) || {};
    const r = await one(env, 'SELECT * FROM reservations WHERE id = ?1', +m[1]);
    if (!r) return { err: '신청을 찾지 못했어요.' };
    const status = BOOK_STATUS[b.status] ? b.status : r.status;
    const memo = b.memo == null ? r.memo : cleanText(b.memo, 1000);
    await run(env, 'UPDATE reservations SET status = ?2, memo = ?3, updated = ?4 WHERE id = ?1', r.id, status, memo, Date.now());
    if (status !== r.status) await adminLog(env, actor.name, 'book', r.code, `${BOOK_STATUS[r.status]} → ${BOOK_STATUS[status]}`);
    return { ok: true };
  }
  if (m && request.method === 'DELETE') {
    const r = await one(env, 'SELECT code FROM reservations WHERE id = ?1', +m[1]);
    await run(env, 'DELETE FROM reservations WHERE id = ?1', +m[1]);
    if (r) await adminLog(env, actor.name, 'book-del', r.code, '');
    return { ok: true };
  }
  return null;
}

// ───────── SEO: IndexNow 로 새 주소 알리기(네이버·빙 등) ─────────
export async function indexNow(env, url) {
  const base = (SITE.url || url.origin).replace(/\/$/, '');
  const host = new URL(base).hostname;
  if (/localhost|127\.0\.0\.1/.test(host)) return { err: '실제 주소에서만 보낼 수 있어요.' };
  const list = PAGES.map((p) => `${base}${p}`).slice(0, 9000);
  const body = JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${base}/${INDEXNOW_KEY}.txt`, urlList: list });
  const out = [];
  for (const ep of ['https://searchadvisor.naver.com/indexnow', 'https://api.indexnow.org/indexnow']) {
    const r = await fetch(ep, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body }).catch((e) => ({ status: 0, statusText: String(e) }));
    out.push({ ep, status: r.status });
  }
  return { ok: true, count: list.length, out };
}

// 오래된 기록 정리: 방문 기록 400일, 끝난 예약의 연락처는 1년 뒤 지움
export async function noldaPurge(env) {
  await noldaSchema(env);
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM hits WHERE ts < ?1').bind(now - 400 * DAY),
    env.DB.prepare(`UPDATE reservations SET name = '(지움)', phone = '', email = '', msg = '', memo = '' WHERE updated < ?1 AND name != '(지움)'`).bind(now - 365 * DAY),
  ]);
}
