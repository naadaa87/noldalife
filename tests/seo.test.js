import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GAMES, bySlug } from '../content/catalog.mjs';
import { CANON, gamePath } from '../content/canon.mjs';
import { COLLECTIONS, colBySlug, countOf, initials } from '../content/collections.mjs';
import { PLAYERS } from '../content/players.mjs';
import { GUIDES } from '../content/guides.mjs';
import { PAGES, LASTMOD } from '../src/generated/pages.js';
import { canonicalRedirect, withSiteHeaders, sitemapXml, robotsTxt, changedPaths, announce } from '../src/seo.js';
import { verifyValue } from '../scripts/site/layout.mjs';

const BASE = 'https://nolda.life';
const file = (p) => `public${p.endsWith('/') ? `${p}index` : p}.html`;
const read = (p) => fs.readFileSync(file(p), 'utf8');
const go = (u, method = 'GET') => canonicalRedirect(new Request(u, { method }), new URL(u));

test('대표 주소가 아닌 곳으로 들어오면 nolda.life 로 넘긴다', () => {
  assert.equal(go('https://www.nolda.life/games?x=1').headers.get('location'), `${BASE}/games?x=1`);
  assert.equal(go('https://noldalife.someone.workers.dev/p/1234').headers.get('location'), `${BASE}/p/1234`);
  assert.equal(go('http://nolda.life/').headers.get('location'), `${BASE}/`);
  assert.equal(go('https://www.nolda.life/').status, 301);
  for (const u of ['https://nolda.life/games', 'http://localhost:8787/', 'https://noldalife.someone.workers.dev/ws/1234', 'https://noldalife.someone.workers.dev/api/lineup', 'https://www.nolda.life/auth/kakao/callback?code=1']) assert.equal(go(u), null, u);
  assert.equal(go('https://www.nolda.life/api/hit', 'POST'), null);
});
test('응답 머리말: 대표 주소는 HSTS, 예전 주소는 색인 금지', () => {
  assert.ok(withSiteHeaders(new Response('a'), new URL('https://nolda.life/')).headers.get('strict-transport-security'));
  assert.equal(withSiteHeaders(new Response('a', { headers: { 'content-type': 'text/plain' } }), new URL('https://nolda.life/llms.txt')).headers.get('content-type'), 'text/plain; charset=utf-8');
  assert.equal(withSiteHeaders(new Response('a'), new URL('https://noldalife.x.workers.dev/api/x')).headers.get('x-robots-tag'), 'noindex');
});
test('사이트맵: 모든 주소가 대표 주소이고, 색인할 수 있고, 자기 자신을 대표로 가리킨다', () => {
  const xml = sitemapXml();
  const locs = [...xml.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>\d{4}-\d\d-\d\d<\/lastmod>/g)].map((m) => m[1]);
  assert.equal(locs.length, PAGES.length);
  assert.equal(new Set(locs).size, locs.length);
  for (const l of locs) {
    assert.ok(l.startsWith(`${BASE}/`), l);
    const h = read(l.slice(BASE.length));
    assert.ok(h.includes(`<link rel="canonical" href="${l}">`), `canonical ${l}`);
    assert.ok(!/name="robots" content="noindex/.test(h), `noindex ${l}`);
  }
});
test('제목과 설명: 비어 있거나 겹치지 않는다', () => {
  const T = new Map();
  for (const p of PAGES) {
    const h = read(p);
    const t = h.match(/<title>([^<]+)<\/title>/)[1];
    const d = h.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(!T.has(t), `제목 겹침: ${t} (${p}, ${T.get(t)})`);
    T.set(t, p);
    assert.ok(d.length >= 10, `설명이 짧음 ${p}`);
    assert.ok(!h.includes('%%LASTMOD%%') && !/\bundefined\b/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), p);
    assert.equal((h.match(/<h1[ >]/g) || []).length, ['/make', '/star'].includes(p) ? 0 : 1, `h1 ${p}`);
  }
});
test('구조화 데이터: JSON 이 맞고 주소가 모두 절대 주소다', () => {
  for (const p of PAGES) {
    for (const m of read(p).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      const walk = (v, k) => {
        if (typeof v === 'string' && ['item', 'url', 'image', 'logo', '@id', 'mainEntityOfPage'].includes(k)) assert.match(v, /^https:\/\//, `${p} ${k} ${v}`);
        else if (Array.isArray(v)) v.forEach((x) => walk(x, k));
        else if (v && typeof v === 'object') for (const [a, b] of Object.entries(v)) walk(b, a);
      };
      walk(JSON.parse(m[1]));
    }
  }
});
test('사이트 안 링크와 그림이 모두 살아 있다', () => {
  const ok = new Set();
  const dynamic = /^\/(sitemap\.xml|robots\.txt|p\/|auth\/|api\/)/;
  const bad = [];
  const exists = (u) => {
    const p = u.replace(BASE, '').split(/[?#]/)[0] || '/';
    if (ok.has(p) || dynamic.test(p)) return true;
    const hit = fs.existsSync(`public${p}`) && fs.statSync(`public${p}`).isFile() ? true : fs.existsSync(file(p));
    if (hit) ok.add(p);
    return hit;
  };
  for (const p of PAGES) for (const m of read(p).matchAll(/(?:href|src|content)="(\/[^"/][^"]*|\/|https:\/\/nolda\.life[^"]*)"/g)) if (!exists(m[1].replace(/&amp;/g, '&'))) bad.push(`${p} → ${m[1]}`);
  assert.deepEqual([...new Set(bad)], []);
});
test('찾아 들어올 길이 없는 페이지가 없다', () => {
  const linked = new Set();
  for (const p of PAGES) for (const m of read(p).matchAll(/href="(\/[^"?#]*)/g)) if (m[1] !== p) linked.add(m[1]);
  assert.deepEqual(PAGES.filter((p) => !linked.has(p)), []);
});
test('도구·혼자 게임의 대표 주소가 목록과 맞다', () => {
  for (const g of GAMES) {
    if (g.slug === 'yut') assert.equal(CANON.yut, undefined);
    else if (g.play.kind === 'solo') assert.equal(gamePath(g.slug), g.play.href);
    else if (g.play.kind === 'tool' && g.cat === 'R') assert.equal(gamePath(g.slug), g.play.href);
    else assert.equal(gamePath(g.slug), `/games/${g.slug}`);
    if (CANON[g.slug]) assert.ok(read(`/games/${g.slug}`).includes(`<link rel="canonical" href="${BASE}${CANON[g.slug]}">`));
  }
});
test('모음 글: 제목에 적은 개수가 실제와 같고, 겹치는 문장이 없다', () => {
  for (const c of COLLECTIONS) {
    const n = c.title.match(/(\d+)(개|가지)(?! 주제)/);
    if (n && !/주제 \d+가지$/.test(n.input.slice(0, n.index + n[0].length))) assert.equal(Number(n[1]), countOf(c), c.title);
    for (const s of c.sections) assert.equal(new Set(s.items.map(String)).size, s.items.length, `${c.slug} ${s.h}`);
    for (const r of c.related) assert.ok(colBySlug[r], r);
    if (c.game) assert.ok(bySlug[c.game], c.game);
    assert.ok(c.faq.length >= 2 && c.how.length >= 3, c.slug);
  }
  assert.equal(initials('떡볶이'), 'ㄸㅂㅇ');
});
test('벌칙·질문 모음에 술자리(매운맛) 카드가 섞이지 않는다', () => {
  const text = JSON.stringify([colBySlug['party-penalties'], colBySlug['truth-game-questions'], colBySlug['never-have-i-ever']].flatMap((c) => c.sections.flatMap((s) => s.items)));
  assert.ok(!/원샷|한 잔|소주|맥주/.test(text));
});
test('인원별 글: 추천 게임이 그 인원으로 할 수 있는 게임이다', () => {
  for (const p of PLAYERS) for (const [s, why] of p.picks) {
    const g = bySlug[s];
    assert.ok(g && g.min <= p.n && g.max >= p.n && why.length > 10, `${p.n}명 ${s}`);
  }
});
test('꿀팁 글: 게임 이름이 맞고 질문이 두 개 이상이다', () => {
  assert.equal(new Set(GUIDES.map((g) => g.slug)).size, GUIDES.length);
  for (const g of GUIDES) {
    assert.ok(g.faq.length >= 2, g.slug);
    for (const s of g.sections) for (const x of s.games) assert.ok(bySlug[x], `${g.slug} ${x}`);
  }
});
test('robots: 색인 금지 화면은 막지 않고, 사이트맵 주소가 들어 있다', () => {
  const r = robotsTxt();
  assert.ok(r.includes(`Sitemap: ${BASE}/sitemap.xml`));
  assert.ok(!/Disallow: \/(go|login|search)/.test(r) && r.includes('Disallow: /api/'));
});
test('소유 확인 값은 태그를 통째로 넣어도 읽는다', () => {
  assert.equal(verifyValue('<meta name="naver-site-verification" content="abc123" />'), 'abc123');
  assert.equal(verifyValue(' abc123 '), 'abc123');
});
test('RSS: 항목마다 날짜와 대표 주소가 있다', () => {
  const x = fs.readFileSync('public/feed.xml', 'utf8');
  const items = x.match(/<item>/g).length;
  assert.equal(x.match(/<pubDate>/g).length, items);
  assert.ok(items >= 60 && items <= 100 && !/workers\.dev/.test(x));
});
test('IndexNow: 바뀐 주소만 보내고, 받아들여졌을 때만 기록한다', async () => {
  assert.deepEqual(changedPaths({ '/a': ['1', 'd'], '/b': ['2', 'd'] }, { '/a': '1', '/b': 'x' }), ['/b']);
  const db = new Map();
  const env = { DB: { prepare: (sql) => ({ run: async () => {}, bind: (...a) => ({ run: async () => db.set(a[0], { v: a[1], ts: a[2] }), first: async () => db.get(a[0]) || null }), sql }) } };
  const calls = [];
  let status = 403;
  const real = globalThis.fetch;
  globalThis.fetch = async (u, o) => { calls.push(JSON.parse(o.body)); return { status }; };
  try {
    assert.equal((await announce(env)).count, Object.keys(LASTMOD).length);
    assert.ok(!db.has('sent'));
    status = 202;
    await announce(env);
    assert.ok(db.has('sent'));
    const before = calls.length;
    assert.equal((await announce(env)).count, 0);
    assert.equal(calls.length, before);
    assert.ok(calls[0].urlList.every((u) => u.startsWith(`${BASE}/`)) && calls[0].host === 'nolda.life');
  } finally {
    globalThis.fetch = real;
  }
});
