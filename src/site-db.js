// 놀다 사이트 저장소: 공간(매장) 페이지, 파트너 신청, 의견, 이용 통계
import { cleanText, isBad } from './lib/filter.js';

let ready = false;
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS places (slug TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT, intro TEXT, games TEXT, guide_url TEXT, kakao_url TEXT, phone TEXT, spot TEXT, notice TEXT, active INTEGER NOT NULL DEFAULT 1, created INTEGER NOT NULL, updated INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS partners (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, kind TEXT, area TEXT, person TEXT, contact TEXT, memo TEXT, status TEXT NOT NULL DEFAULT 'new', created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, page TEXT, created INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS events_daily (day TEXT NOT NULL, key TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, key))`,
];

// 처음 만들 때 넣어 두는 직영 매장(관리 화면에서 고치거나 지울 수 있음)
const KAKAO = 'https://pf.kakao.com/_mufLd';
const SEED = [
  { slug: 'urbanholy-sinchon', name: '신촌 어반홀리 파티룸', kind: '파티룸', games: ['balance', 'image', 'quiz-show', 'liar', 'relay', 'star-quiz'] },
  { slug: 'plation-sinchon-2', name: '신촌 플레이션2호점 게임파티룸', kind: '게임파티룸', games: ['quiz-show', 'gesture', 'chosung', 'liar', 'mafia', 'relay'] },
  { slug: 'plation-sinchon-3', name: '신촌 플레이션3호점 게임파티룸', kind: '게임파티룸', games: ['quiz-show', 'gesture', 'chosung', 'liar', 'mafia', 'relay'] },
  { slug: 'restel-sinchon', name: '레스텔 신촌점 파티룸', kind: '파티룸', games: ['balance', 'truth-or-mission', 'image', 'liar', 'relay', 'quiz-show'] },
];

export async function siteSchema(env) {
  if (!env.DB) return false;
  if (ready) return true;
  await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s)));
  const row = await env.DB.prepare('SELECT COUNT(*) AS c FROM places').first();
  if (row && row.c === 0) {
    const now = Date.now();
    await env.DB.batch(
      SEED.map((p) =>
        env.DB.prepare(`INSERT OR IGNORE INTO places (slug, name, kind, intro, games, guide_url, kakao_url, phone, spot, notice, active, created, updated) VALUES (?1,?2,?3,?4,?5,'',?6,'','',?7,1,?8,?8)`).bind(
          p.slug,
          p.name,
          p.kind,
          '짐 풀고 자리 잡으셨나요? 첫 게임은 가볍게, 밸런스게임부터 시작해 보세요.',
          JSON.stringify(p.games),
          KAKAO,
          '밤 10시 이후에는 이웃을 위해 조용한 게임을 골라 주세요.',
          now,
        ),
      ),
    );
  }
  ready = true;
  return true;
}

const today = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); // 한국 날짜

export async function addEvent(env, key) {
  if (!/^[a-z0-9:_\-]{2,48}$/.test(key)) return;
  if (!(await siteSchema(env))) return;
  await env.DB.prepare(`INSERT INTO events_daily (day, key, n) VALUES (?1, ?2, 1) ON CONFLICT(day, key) DO UPDATE SET n = n + 1`).bind(today(), key).run();
}

export async function addFeedback(env, body) {
  const text = cleanText(body && body.text, 500);
  if (!text || text.length < 2) return { err: '의견을 적어 주세요.' };
  const page = cleanText(body && body.page, 80);
  if (!(await siteSchema(env))) return { err: '지금은 저장할 수 없어요.' };
  await env.DB.prepare('INSERT INTO feedback (text, page, created) VALUES (?1, ?2, ?3)').bind(text, page, Date.now()).run();
  return { ok: true };
}

export async function addPartner(env, b) {
  const f = (k, n) => cleanText(b && b[k], n);
  const row = { name: f('name', 40), kind: f('kind', 20), area: f('area', 40), person: f('person', 20), contact: f('contact', 60), memo: f('memo', 500) };
  if (!row.name || !row.kind || !row.area || !row.contact) return { err: '별표(*) 항목을 모두 채워 주세요.' };
  if (!b.agree) return { err: '개인정보 수집·이용에 동의해 주세요.' };
  if (isBad(`${row.name} ${row.memo}`)) return { err: '쓸 수 없는 표현이 들어 있어요.' };
  if (!(await siteSchema(env))) return { err: '지금은 저장할 수 없어요.' };
  await env.DB.prepare('INSERT INTO partners (name, kind, area, person, contact, memo, created) VALUES (?1,?2,?3,?4,?5,?6,?7)')
    .bind(row.name, row.kind, row.area, row.person, row.contact, row.memo, Date.now())
    .run();
  return { ok: true };
}

export async function getPlace(env, slug) {
  if (!(await siteSchema(env))) return null;
  const p = await env.DB.prepare('SELECT * FROM places WHERE slug = ?1 AND active = 1').bind(slug).first();
  if (!p) return null;
  try {
    p.games = JSON.parse(p.games || '[]');
  } catch {
    p.games = [];
  }
  return p;
}

// ───────── 관리자 ─────────
// 오래된 기록 정리 (매일 새벽 자동 + 관리자 화면 열 때)
export async function sitePurge(env) {
  await siteSchema(env);
  const DAY = 86400000;
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM partners WHERE created < ?1').bind(now - 365 * DAY),
    env.DB.prepare('DELETE FROM feedback WHERE created < ?1').bind(now - 365 * DAY),
    env.DB.prepare('DELETE FROM events_daily WHERE day < ?1').bind(new Date(now - 730 * DAY).toISOString().slice(0, 10)),
  ]);
}

export async function adminSummary(env) {
  await siteSchema(env);
  const DAY = 86400000;
  const since = new Date(Date.now() + 9 * 3600 * 1000 - 30 * DAY).toISOString().slice(0, 10);
  await sitePurge(env);
  const ev = await env.DB.prepare('SELECT key, SUM(n) AS n FROM events_daily WHERE day >= ?1 GROUP BY key ORDER BY n DESC LIMIT 80').bind(since).all();
  const days = await env.DB.prepare(`SELECT day, SUM(n) AS n FROM events_daily WHERE day >= ?1 AND key LIKE 'play:%' GROUP BY day ORDER BY day`).bind(since).all();
  let plays = { results: [] };
  try {
    plays = await env.DB.prepare('SELECT game, COUNT(*) AS n, SUM(players) AS people FROM plays WHERE ended >= ?1 GROUP BY game ORDER BY n DESC').bind(now - 30 * DAY).all();
  } catch {}
  const pn = await env.DB.prepare(`SELECT COUNT(*) AS c FROM partners WHERE status = 'new'`).first();
  const fb = await env.DB.prepare('SELECT COUNT(*) AS c FROM feedback').first();
  return { events: ev.results, days: days.results, plays: plays.results, newPartners: pn ? pn.c : 0, feedback: fb ? fb.c : 0 };
}
export async function adminList(env, table) {
  await siteSchema(env);
  if (table === 'places') return (await env.DB.prepare('SELECT * FROM places ORDER BY created').all()).results;
  if (table === 'partners') return (await env.DB.prepare('SELECT * FROM partners ORDER BY created DESC LIMIT 200').all()).results;
  if (table === 'feedback') return (await env.DB.prepare('SELECT * FROM feedback ORDER BY created DESC LIMIT 300').all()).results;
  return [];
}
export async function adminSavePlace(env, b) {
  await siteSchema(env);
  const slug = String((b && b.slug) || '').trim().toLowerCase();
  if (!/^[a-z0-9-]{3,40}$/.test(slug)) return { err: '주소 이름은 영문 소문자·숫자·하이픈 3~40자예요.' };
  const name = cleanText(b.name, 40);
  if (!name) return { err: '공간 이름을 써 주세요.' };
  const url = (u) => {
    const s = String(u || '').trim();
    return /^https?:\/\/[^\s]{3,300}$/.test(s) ? s : '';
  };
  const games = (Array.isArray(b.games) ? b.games : String(b.games || '').split(','))
    .map((x) => String(x).trim())
    .filter((x) => /^[a-z0-9-]{2,30}$/.test(x))
    .slice(0, 12);
  const spot = String(b.spot || '').trim().toUpperCase();
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO places (slug, name, kind, intro, games, guide_url, kakao_url, phone, spot, notice, active, created, updated) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?12)
     ON CONFLICT(slug) DO UPDATE SET name=excluded.name, kind=excluded.kind, intro=excluded.intro, games=excluded.games, guide_url=excluded.guide_url, kakao_url=excluded.kakao_url, phone=excluded.phone, spot=excluded.spot, notice=excluded.notice, active=excluded.active, updated=excluded.updated`,
  )
    .bind(slug, name, cleanText(b.kind, 20), cleanText(b.intro, 200), JSON.stringify(games), url(b.guide_url), url(b.kakao_url), cleanText(b.phone, 20), /^[A-Z0-9-]{3,24}$/.test(spot) ? spot : '', cleanText(b.notice, 200), b.active === false || b.active === 0 ? 0 : 1, now)
    .run();
  return { ok: true, slug };
}
export async function adminDelete(env, table, id) {
  await siteSchema(env);
  if (table === 'places') await env.DB.prepare('DELETE FROM places WHERE slug = ?1').bind(String(id)).run();
  else if (table === 'feedback') await env.DB.prepare('DELETE FROM feedback WHERE id = ?1').bind(Number(id)).run();
  else if (table === 'partners') await env.DB.prepare('DELETE FROM partners WHERE id = ?1').bind(Number(id)).run();
  return { ok: true };
}
export async function adminPartnerStatus(env, id, status) {
  await siteSchema(env);
  if (!['new', 'contacted', 'done'].includes(status)) return { err: '상태 값이 잘못됐어요.' };
  await env.DB.prepare('UPDATE partners SET status = ?1 WHERE id = ?2').bind(status, Number(id)).run();
  return { ok: true };
}
