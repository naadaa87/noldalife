// D1 저장소. DB 연결이 없어도 게임은 돌아가도록 모든 함수가 조용히 실패한다.
import { cleanText, isBad, looksPersonal } from './lib/filter.js';
import { checkStarItem } from './games/star-check.js';

const DAY = 24 * 60 * 60 * 1000;
export const CUSTOM_KEEP_DAYS = 30;
let schemaReady = false;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS spots (spot TEXT PRIMARY KEY, code TEXT NOT NULL, label TEXT, updated INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS custom_quizzes (code TEXT PRIMARY KEY, edit_key TEXT NOT NULL, title TEXT NOT NULL, data TEXT NOT NULL, created INTEGER NOT NULL, updated INTEGER NOT NULL, expires INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS players (did TEXT PRIMARY KEY, nick TEXT, av INTEGER, tag TEXT, pp_total INTEGER NOT NULL DEFAULT 0, games INTEGER NOT NULL DEFAULT 0, first_seen INTEGER, last_seen INTEGER)`,
  `CREATE TABLE IF NOT EXISTS plays (pkey TEXT PRIMARY KEY, code TEXT, spot TEXT, game TEXT, opts TEXT, started INTEGER, ended INTEGER, players INTEGER, result TEXT, fun INTEGER NOT NULL DEFAULT 0, meh INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS plays_ended ON plays (ended)`,
];

export async function ensureSchema(env) {
  if (!env.DB || schemaReady) return !!env.DB;
  await env.DB.batch(SCHEMA.map((sql) => env.DB.prepare(sql)));
  schemaReady = true;
  return true;
}

// 기기별 랭킹 표시용 4자리 태그(#1234)
export function tagFor(did) {
  let h = 2166136261;
  for (let i = 0; i < did.length; i++) {
    h ^= did.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return String(1000 + (Math.abs(h) % 9000));
}

export async function upsertSpot(env, spot, code, label) {
  if (!(await ensureSchema(env))) return;
  await env.DB.prepare(
    `INSERT INTO spots (spot, code, label, updated) VALUES (?1, ?2, ?3, ?4)
     ON CONFLICT(spot) DO UPDATE SET code = excluded.code, label = excluded.label, updated = excluded.updated`,
  )
    .bind(spot, code, label || '', Date.now())
    .run();
}

export async function getSpot(env, spot) {
  if (!(await ensureSchema(env))) return null;
  return env.DB.prepare(`SELECT spot, code, label, updated FROM spots WHERE spot = ?1`).bind(spot).first();
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function randomCode(n) {
  const buf = new Uint8Array(n);
  crypto.getRandomValues(buf);
  return Array.from(buf, (b) => CODE_CHARS[b % CODE_CHARS.length]).join('');
}

// 우리끼리 퀴즈 검사. 문제가 있으면 { err }, 없으면 { quiz }
export function validateCustomQuiz(body) {
  const title = cleanText(body && body.title, 30) || '우리끼리 퀴즈';
  const items = Array.isArray(body && body.items) ? body.items : [];
  if (items.length < 3) return { err: '문제는 3개 이상 만들어 주세요.' };
  if (items.length > 20) return { err: '문제는 20개까지 만들 수 있어요.' };
  const clean = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i] || {};
    const q = cleanText(it.q, 80);
    const o = (Array.isArray(it.o) ? it.o : []).map((x) => cleanText(x, 30));
    const a = Number(it.a);
    if (!q) return { err: `${i + 1}번 문제를 써 주세요.` };
    if (o.length !== 4 || o.some((x) => !x)) return { err: `${i + 1}번 문제의 보기 4개를 모두 써 주세요.` };
    if (new Set(o).size !== 4) return { err: `${i + 1}번 문제에 같은 보기가 있어요.` };
    if (!Number.isInteger(a) || a < 0 || a > 3) return { err: `${i + 1}번 문제의 정답을 골라 주세요.` };
    clean.push({ q, o, a });
  }
  const all = [title, ...clean.flatMap((x) => [x.q, ...x.o])].join(' ');
  if (isBad(all)) return { err: '쓸 수 없는 표현이 들어 있어요. 문구를 고쳐 주세요.' };
  if (looksPersonal(all)) return { err: '전화번호·이메일 같은 개인정보는 넣을 수 없어요.' };
  return { quiz: { title, items: clean } };
}

// G04 주인공 퀴즈 사전 준비(질문 묶음) 검사. 문제가 있으면 { err }, 없으면 { set }
export const STAR_SET_MIN = 3;
export const STAR_SET_LIMIT = 15;
export function validateStarSet(body) {
  const title = cleanText(body && body.title, 30) || '주인공 퀴즈';
  const items = Array.isArray(body && body.items) ? body.items : [];
  if (items.length < STAR_SET_MIN) return { err: `질문을 ${STAR_SET_MIN}개 이상 골라 주세요.` };
  if (items.length > STAR_SET_LIMIT) return { err: `질문은 ${STAR_SET_LIMIT}개까지 넣을 수 있어요.` };
  if (isBad(title) || looksPersonal(title)) return { err: '제목에 쓸 수 없는 표현이 들어 있어요.' };
  const clean = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i] || {};
    const x = { type: it.type === 'choice' ? 'choice' : 'text', text: cleanText(it.text, 100) };
    if (x.type === 'choice') x.o = (Array.isArray(it.o) ? it.o : []).map((o) => cleanText(o, 40));
    const bad = checkStarItem(x);
    if (bad) return { err: `${i + 1}번 질문: ${bad}` };
    if (clean.some((c) => c.text === x.text)) return { err: `${i + 1}번 질문이 앞의 질문과 같아요.` };
    clean.push(x);
  }
  return { set: { title, items: clean } };
}

// 우리끼리 퀴즈와 주인공 퀴즈 준비는 같은 표에 저장하고 코드도 같은 범위에서 뽑는다(data 모양으로 구분)
async function saveRow(env, body, title, data, count) {
  const now = Date.now();
  const expires = now + CUSTOM_KEEP_DAYS * DAY;
  const code = cleanText(body.code, 12).toUpperCase();
  const key = cleanText(body.key, 40);
  if (code && key) {
    const row = await env.DB.prepare(`SELECT edit_key FROM custom_quizzes WHERE code = ?1`).bind(code).first();
    if (!row || row.edit_key !== key) return { err: '수정 권한을 확인하지 못했어요. 처음 받은 수정 링크로 다시 열어 주세요.' };
    await env.DB.prepare(`UPDATE custom_quizzes SET title = ?2, data = ?3, updated = ?4, expires = ?5 WHERE code = ?1`)
      .bind(code, title, data, now, expires)
      .run();
    return { code, key, count, expires };
  }
  for (let tries = 0; tries < 8; tries++) {
    const newCode = randomCode(6);
    const newKey = randomCode(16);
    try {
      await env.DB.prepare(
        `INSERT INTO custom_quizzes (code, edit_key, title, data, created, updated, expires, uses) VALUES (?1, ?2, ?3, ?4, ?5, ?5, ?6, 0)`,
      )
        .bind(newCode, newKey, title, data, now, expires)
        .run();
      if (Math.random() < 0.1) await purgeExpired(env);
      return { code: newCode, key: newKey, count, expires };
    } catch (e) {
      if (!String(e).includes('UNIQUE')) throw e;
    }
  }
  return { err: '잠시 뒤에 다시 시도해 주세요.' };
}

async function loadRow(env, code) {
  if (!(await ensureSchema(env))) return null;
  const c = cleanText(code, 12).toUpperCase();
  if (!c) return null;
  const row = await env.DB.prepare(`SELECT code, edit_key, title, data, expires FROM custom_quizzes WHERE code = ?1`).bind(c).first();
  if (!row || row.expires < Date.now()) return null;
  let data = null;
  try {
    data = JSON.parse(row.data);
  } catch {
    return null;
  }
  return { row, data };
}

export async function saveCustomQuiz(env, body) {
  if (!(await ensureSchema(env))) return { err: '저장소가 아직 연결되지 않았어요. 관리자에게 알려 주세요.' };
  const v = validateCustomQuiz(body);
  if (v.err) return v;
  return saveRow(env, body, v.quiz.title, JSON.stringify(v.quiz.items), v.quiz.items.length);
}

export async function loadCustomQuiz(env, code, key) {
  const r = await loadRow(env, code);
  if (!r || !Array.isArray(r.data)) return null;
  const out = { code: r.row.code, title: r.row.title, items: r.data, expires: r.row.expires };
  if (key !== undefined) out.editable = !!key && key === r.row.edit_key;
  return out;
}

export async function saveStarSet(env, body) {
  if (!(await ensureSchema(env))) return { err: '저장소가 아직 연결되지 않았어요. 관리자에게 알려 주세요.' };
  const v = validateStarSet(body);
  if (v.err) return v;
  if (body.code) {
    const old = await loadRow(env, body.code);
    if (old && (!old.data || old.data.kind !== 'star')) return { err: '이 코드는 주인공 퀴즈 준비 코드가 아니에요.' };
  }
  return saveRow(env, body, v.set.title, JSON.stringify({ kind: 'star', items: v.set.items }), v.set.items.length);
}

export async function loadStarSet(env, code, key) {
  const r = await loadRow(env, code);
  if (!r || !r.data || r.data.kind !== 'star' || !Array.isArray(r.data.items)) return null;
  const out = { code: r.row.code, title: r.row.title, items: r.data.items, expires: r.row.expires };
  if (key !== undefined) out.editable = !!key && key === r.row.edit_key;
  return out;
}

export async function markCustomQuizUsed(env, code) {
  if (!(await ensureSchema(env))) return;
  const exp = Date.now() + CUSTOM_KEEP_DAYS * DAY;
  await env.DB.prepare(`UPDATE custom_quizzes SET uses = uses + 1, expires = MAX(expires, ?2) WHERE code = ?1`).bind(code, exp).run();
}

export async function purgeExpired(env) {
  if (!(await ensureSchema(env))) return;
  const now = Date.now();
  const yearAgo = now - 365 * DAY;
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM custom_quizzes WHERE expires < ?1`).bind(now),
    // 판 기록과 닉네임은 1년 (개인정보 처리방침과 같게)
    env.DB.prepare(`DELETE FROM plays WHERE COALESCE(ended, started, 0) < ?1`).bind(yearAgo),
    env.DB.prepare(`DELETE FROM players WHERE COALESCE(last_seen, first_seen, 0) < ?1`).bind(yearAgo),
  ]);
}

// 엔진이 쌓은 기록(판 결과, 반응)을 저장
export async function writeLogs(env, logs) {
  if (!logs.length || !(await ensureSchema(env))) return;
  const now = Date.now();
  const stmts = [];
  for (const l of logs) {
    if (l.type === 'play') {
      stmts.push(
        env.DB.prepare(
          `INSERT OR IGNORE INTO plays (pkey, code, spot, game, opts, started, ended, players, result) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
        ).bind(l.pkey, l.code, l.spot || '', l.game, JSON.stringify(l.opts || {}), l.started, l.ended, l.ranking.length, JSON.stringify(l.ranking)),
      );
      for (const p of l.profiles) {
        stmts.push(
          env.DB.prepare(
            `INSERT INTO players (did, nick, av, tag, pp_total, games, first_seen, last_seen) VALUES (?1, ?2, ?3, ?4, ?5, 1, ?6, ?6)
             ON CONFLICT(did) DO UPDATE SET nick = excluded.nick, av = excluded.av, pp_total = players.pp_total + excluded.pp_total, games = players.games + 1, last_seen = excluded.last_seen`,
          ).bind(p.did, p.nick, p.av, tagFor(p.did), p.pp, now),
        );
      }
    } else if (l.type === 'react') {
      const col = l.v === 'fun' ? 'fun' : 'meh';
      stmts.push(env.DB.prepare(`UPDATE plays SET ${col} = ${col} + 1 WHERE pkey = ?1`).bind(l.pkey));
    }
  }
  if (stmts.length) await env.DB.batch(stmts);
}
