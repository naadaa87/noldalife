// 검색 노출 관련 서버 기능: 대표 주소로 모으기, 사이트맵, robots, 바뀐 주소 알리기(IndexNow)
import { SITE } from '../site.config.mjs';
import { PAGES, LASTMOD } from './generated/pages.js';
import { GAME_META } from './generated/meta.js';
import { OG } from './generated/og.js';
import { ALL_ALTS, LANGS } from '../content/i18n-core.mjs';
import { CANON } from '../content/canon.mjs';
import { ogImage, verifyValue } from '../scripts/site/layout.mjs';

const BASE = SITE.url.replace(/\/$/, '');
const HOST = new URL(BASE).hostname;

// www·예전 workers.dev 주소·http 로 들어온 화면 요청은 대표 주소로 넘긴다.
// 이미 열려 있는 화면이 쓰는 API·WebSocket 과, 로그인 도중의 요청은 그대로 둔다.
export function canonicalRedirect(request, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  const h = url.hostname;
  const alias = h === `www.${HOST}` || /^noldalife\.[a-z0-9-]+\.workers\.dev$/.test(h);
  if (!alias && !(h === HOST && url.protocol === 'http:')) return null;
  if (alias && /^\/(api|ws|auth)\//.test(url.pathname)) return null;
  return new Response(null, { status: 301, headers: { location: `${BASE}${url.pathname}${url.search}`, 'cache-control': 'public, max-age=3600' } });
}

// 대표 주소에는 HTTPS 고정, 그 밖의 주소에는 색인 금지를 붙인다.
export function withSiteHeaders(res, url) {
  if (res.status === 101 || res.webSocket) return res;
  const out = new Response(res.body, res);
  if (url.hostname === HOST) out.headers.set('strict-transport-security', 'max-age=15552000');
  else if (/\.workers\.dev$/.test(url.hostname)) out.headers.set('x-robots-tag', 'noindex');
  // 한글이 깨지지 않게 글자 방식을 밝힌다(정적 파일은 배포 환경에서 이 표시가 빠진다)
  const type = out.headers.get('content-type') || '';
  if (/^(text\/(html|plain)|application\/xml)$/i.test(type.trim())) out.headers.set('content-type', `${type.trim()}; charset=utf-8`);
  out.headers.set('x-content-type-options', 'nosniff');
  out.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  return out;
}

const IMG_OF = Object.fromEntries(Object.entries(CANON).map(([slug, p]) => [p, slug]));
export function sitemapXml() {
  const alts = {};
  for (const set of ALL_ALTS()) for (const p of Object.values(set)) alts[p] = set;
  const og = new Set(OG);
  const tag = (p) => {
    const a = alts[p];
    const m = p.match(/^(?:\/(?:en|zh|ja))?\/games\/([\w-]+)$/);
    const slug = (m && m[1]) || IMG_OF[p];
    const imgs = [];
    if (og.size && ogImage(p) !== '/img/og.png') imgs.push(ogImage(p));
    if (slug && GAME_META[slug]) imgs.push(`/img/nolda/g/${slug}.webp`);
    const hl = a ? `${Object.entries(a).map(([l, h]) => `<xhtml:link rel="alternate" hreflang="${LANGS[l].html}" href="${BASE}${h}"/>`).join('')}<xhtml:link rel="alternate" hreflang="x-default" href="${BASE}${a.ko}"/>` : '';
    return `<url><loc>${BASE}${p}</loc>${LASTMOD[p] ? `<lastmod>${LASTMOD[p][1]}</lastmod>` : ''}${hl}${imgs.map((i) => `<image:image><image:loc>${BASE}${i}</image:loc></image:image>`).join('')}</url>`;
  };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${PAGES.map(tag).join('\n')}\n</urlset>\n`;
}

// 색인하지 않을 화면(/go/, /login 등)은 막지 않는다. 막으면 그 안의 noindex 를 읽지 못해 주소만 노출될 수 있다.
const DISALLOW = ['/api/', '/admin', '/auth/', '/p/', '/ws/'];
const BOTS = ['Googlebot', 'Googlebot-Image', 'Yeti', 'Daumoa', 'Bingbot', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'Amazonbot', 'meta-externalagent', 'DuckAssistBot', 'MistralAI-User', 'CCBot'];
export function robotsTxt() {
  const dis = DISALLOW.map((d) => `Disallow: ${d}`).join('\n');
  const daum = verifyValue(SITE.verify.daum).replace(/^#?\s*DaumWebMasterTool:/i, '').trim();
  return `# 놀다 NOLDA — 검색엔진과 AI 검색 모두 환영합니다.
# 사이트 요약은 /llms.txt, 게임 규칙 전체는 /llms-full.txt
${BOTS.map((a) => `User-agent: ${a}`).join('\n')}
Allow: /
${dis}

User-agent: *
Allow: /
${dis}

Sitemap: ${BASE}/sitemap.xml
${daum ? `\n#DaumWebMasterTool:${daum}\n` : ''}`;
}

// ───────── 바뀐 주소 알리기 ─────────
const ENDPOINTS = ['https://api.indexnow.org/indexnow', 'https://searchadvisor.naver.com/indexnow'];
export async function submitIndexNow(paths) {
  const key = SITE.indexNowKey;
  const body = JSON.stringify({ host: HOST, key, keyLocation: `${BASE}/${key}.txt`, urlList: paths.slice(0, 9000).map((p) => `${BASE}${p}`) });
  return Promise.all(ENDPOINTS.map(async (ep) => {
    const r = await fetch(ep, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body }).catch((e) => ({ status: 0, statusText: String(e) }));
    return { ep, status: r.status };
  }));
}
export const changedPaths = (now, sent) => Object.keys(now).filter((p) => now[p][0] !== sent[p]);
const TABLE = 'CREATE TABLE IF NOT EXISTS seo_state (k TEXT PRIMARY KEY, v TEXT NOT NULL, ts INTEGER NOT NULL)';
const accepted = (out) => out.some((x) => x.status === 200 || x.status === 202);

async function saveState(env, k, v) {
  await env.DB.prepare('INSERT INTO seo_state (k, v, ts) VALUES (?1, ?2, ?3) ON CONFLICT (k) DO UPDATE SET v = ?2, ts = ?3').bind(k, JSON.stringify(v), Date.now()).run();
}
async function loadState(env, k) {
  await env.DB.prepare(TABLE).run();
  const row = await env.DB.prepare('SELECT v, ts FROM seo_state WHERE k = ?1').bind(k).first();
  return row ? { v: JSON.parse(row.v), ts: row.ts } : null;
}
// all=true 면 전체를, 아니면 지난번에 알린 뒤로 바뀐 주소만 보낸다.
export async function announce(env, { all = false } = {}) {
  const sent = (await loadState(env, 'sent')) || { v: {} };
  const list = all ? PAGES : changedPaths(LASTMOD, sent.v);
  if (!list.length) return { ok: true, count: 0, out: [] };
  const out = await submitIndexNow(list);
  if (accepted(out)) await saveState(env, 'sent', Object.fromEntries(Object.entries(LASTMOD).map(([p, [h]]) => [p, h])));
  await saveState(env, 'last', { count: list.length, out });
  return { ok: true, count: list.length, out };
}
export async function lastAnnounce(env) {
  const r = await loadState(env, 'last').catch(() => null);
  return r ? { ...r.v, ts: r.ts } : null;
}
