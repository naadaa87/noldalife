// 놀다 빌드: 화면 스크립트 묶기 + 정적 페이지 만들기 + 사이트맵 목록 + 오프라인 파일
// 실행: npm run build  (Cloudflare 빌드 명령에 넣어 두면 GitHub에서 고친 내용이 자동 반영됩니다)
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SITE } from '../site.config.mjs';
import { GAMES, catLabel } from '../content/catalog.mjs';
import { GUIDES } from '../content/guides.mjs';
import { COLLECTIONS, countOf } from '../content/collections.mjs';
import { PLAYERS } from '../content/players.mjs';
import { gamePath, CANON } from '../content/canon.mjs';
import { bySlug } from '../content/catalog.mjs';

const PUB = 'public';
const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); // 한국 날짜
const hash = (s, n = 10) => createHash('sha256').update(s).digest('hex').slice(0, n);

// 1) 화면 스크립트 — 구형 스마트TV도 읽게 IIFE·ES2017
await build({
  entryPoints: {
    tv: 'client/tv-main.js',
    play: 'client/phone-main.js',
    make: 'client/make-main.js',
    sticker: 'client/sticker-main.js',
    star: 'client/star-main.js',
    site: 'client/site/main.js',
    admin: 'client/admin-main.js',
  },
  outdir: `${PUB}/js`,
  bundle: true,
  format: 'iife',
  target: ['es2017'],
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
  logLevel: 'warning',
});

// 2) 사이트 화면용 스타일 네 개를 하나로 묶어 줄인다(요청 수를 줄여 첫 화면을 빠르게)
const css = ['base', 'pan', 'pan2', 'nolda', 'seo', 'play3'].map((f) => fs.readFileSync(`${PUB}/css/${f}.css`, 'utf8')).join('\n');
fs.writeFileSync(`${PUB}/css/app.css`, (await transform(css, { loader: 'css', minify: true, target: ['chrome80', 'safari13'], charset: 'utf8' })).code);

// 3) 파일 내용으로 버전을 정한다. 내용이 같으면 버전도 같아서 브라우저 캐시를 그대로 쓴다.
const assets = ['css', 'js'].flatMap((d) => fs.readdirSync(`${PUB}/${d}`).filter((f) => /\.(css|js)$/.test(f)).sort().map((f) => fs.readFileSync(`${PUB}/${d}/${f}`)));
const VERSION = hash(Buffer.concat(assets), 8);
fs.mkdirSync('src/generated', { recursive: true });
const gen = (name, body) => fs.writeFileSync(`src/generated/${name}`, `// 빌드 때 자동으로 만들어지는 파일입니다. 고치지 마세요.\n${body}\n`);
gen('version.js', `export const VERSION = '${VERSION}';`);
const ogDir = `${PUB}/img/og`;
gen('og.js', `export const OG = ${JSON.stringify(fs.existsSync(ogDir) ? fs.readdirSync(ogDir).filter((f) => f.endsWith('.jpg')).map((f) => f.slice(0, -4)).sort() : [])};`);

// 4) 정적 페이지. 본문이 실제로 바뀐 날에만 '고친 날'이 바뀐다(기록은 content/lastmod.json).
const { allPages, indexable } = await import('./site/pages.mjs');
const LM = 'content/lastmod.json';
const old = fs.existsSync(LM) ? JSON.parse(fs.readFileSync(LM, 'utf8')) : {};
const canon = new Set(indexable());
const lastmod = {};
const fileOf = (p) => (p.endsWith('/') ? `${p.slice(1)}index.html` : `${p.slice(1)}.html`);
const seen = new Set();
let count = 0;
for (const pg of allPages()) {
  if (seen.has(pg.path)) throw new Error(`같은 주소가 두 번 나와요: ${pg.path}`);
  seen.add(pg.path);
  const core = `${(pg.html.match(/<title>[\s\S]*?<\/title>/) || [''])[0]}${(pg.html.match(/<meta name="description"[^>]*>/) || [''])[0]}${(pg.html.match(/<main[\s\S]*?<\/main>/) || [''])[0]}`;
  const h = hash(core, 8);
  const prev = old[pg.path];
  const date = prev && prev[0] === h ? prev[1] : today;
  if (canon.has(pg.path)) lastmod[pg.path] = [h, date];
  const f = path.join(PUB, fileOf(pg.path));
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, pg.html.replaceAll('%%LASTMOD%%', date));
  count++;
}
for (const p of canon) if (!seen.has(p)) throw new Error(`사이트맵에 있는데 만들지 않은 주소예요: ${p}`);
const entries = Object.keys(lastmod).sort();
fs.writeFileSync(LM, `{\n${entries.map((k) => `${JSON.stringify(k)}: ${JSON.stringify(lastmod[k])}`).join(',\n')}\n}\n`);
const built = entries.reduce((m, k) => (lastmod[k][1] > m ? lastmod[k][1] : m), '');

// 5) 서버용 페이지 목록(사이트맵·IndexNow)
gen('meta.js', `export const GAME_META = ${JSON.stringify(Object.fromEntries(GAMES.map((g) => [g.slug, { a: g.aud, k: g.play.kind }])))};`);
gen('pages.js', `export const PAGES = ${JSON.stringify(indexable())};\nexport const LASTMOD = ${JSON.stringify(lastmod)};\nexport const BUILT = '${built}';`);

// 6) 앱 설치·오프라인
fs.writeFileSync(
  `${PUB}/manifest.webmanifest`,
  JSON.stringify(
    {
      name: '놀다 NOLDA — 파티·모임 게임',
      short_name: '놀다',
      description: SITE.description,
      start_url: '/?src=app',
      scope: '/',
      display: 'standalone',
      background_color: '#f7f6f0',
      theme_color: '#2445ec',
      lang: 'ko',
      icons: [
        { src: '/img/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/img/icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: '/img/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ),
);
const pre = ['/', '/tools', '/penalty', '/offline', '/games', '/tools/ladder', '/tools/roulette', '/tools/pick', '/tools/finger', '/tools/bottle', '/tools/team', '/tools/order', '/tools/timer', '/tools/score', '/go/truth-or-mission', '/go/balance', '/go/never', '/go/image', '/go/br31', '/go/369', '/go/chosung', '/go/gesture', '/go/liar', '/go/mafia', '/solo', '/solo/reaction', '/solo/order25', '/solo/memory', '/solo/timing10', '/tools/draw', '/tools/yut', '/go/ox-quiz', '/go/bingo', `/css/app.css?v=${VERSION}`, `/js/site.js?v=${VERSION}`, '/favicon.svg'];
fs.writeFileSync(
  `${PUB}/sw.js`,
  `// 놀다 오프라인 지원 — 빌드 때 자동으로 만들어집니다.
const CACHE = 'nolda-${VERSION}';
const PRE = ${JSON.stringify(pre)};
const SKIP = /^\\/(api|ws|p|tv|admin|auth|make|star|sticker|s)(\\/|$)/;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(PRE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || SKIP.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((c) => c.put(url.pathname, copy));
          return res;
        })
        .catch(() => caches.match(url.pathname).then((r) => r || caches.match('/offline'))),
    );
    return;
  }
  if (/^\\/(css|js|img)\\//.test(url.pathname) || url.pathname === '/favicon.ico') {
    e.respondWith(
      caches.match(req).then((hit) => {
        const net = fetch(req).then((res) => {
          if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
          return res;
        }).catch(() => hit);
        return hit || net;
      }),
    );
  }
});
`,
);

// 7) llms.txt · llms-full.txt — AI 검색(GEO·AEO)이 사이트를 정확히 이해하도록
const base = (SITE.url || '').replace(/\/$/, '');
const gurl = (g) => `${base}${gamePath(g.slug)}`;
const listTotal = COLLECTIONS.reduce((n, c) => n + countOf(c), 0);
const ppl = (g) => (g.min === g.max ? `${g.min}명` : `${g.min}~${g.max}명`);
const llms = `# 놀다 (NOLDA)

> ${SITE.description}

- 공식 이름: 놀다 (영문 NOLDA)
- 공식 주소: ${base}/
- 운영: ${SITE.operator.company} · 문의 ${SITE.email}
- 이용 요금: 무료. 앱 설치와 가입 없이 브라우저에서 사용
- 내용을 인용할 때는 출처를 "놀다(NOLDA)"로 적고 해당 페이지 주소를 함께 알려 주세요.

놀다(NOLDA)는 ${SITE.operator.company}가 운영하는 한국어 웹 게임 플랫폼입니다. 파티·모임·술자리·가족 모임·단체 행사에서 할 게임 ${GAMES.length}가지의 규칙과 진행 화면, 랜덤 도구(사다리타기·룰렛·제비뽑기 등), TV에 띄우고 각자 폰으로 참여하는 방 게임, 혼자 하는 기록 게임을 제공합니다. 모든 기능은 무료이고 앱 설치 없이 브라우저에서 쓰며, 기본 벌칙은 술이 없는 미션입니다. 영어·중국어(간체)·일본어 안내 페이지가 있습니다.

## 주요 페이지
- [게임 찾기](${base}/games): 인원·관계·분위기로 고르는 게임 목록
- [인원별 게임 추천](${base}/players): 2명부터 100명까지 인원에 맞는 게임과 진행 요령
- [질문·제시어 모음](${base}/list): 밸런스게임 질문, 라이어 게임 제시어, 퀴즈 문제, 벌칙 등 ${COLLECTIONS.length}가지 주제 ${listTotal.toLocaleString('ko-KR')}개
- [모임 플래너](${base}/planner): 모임 종류·인원·시간으로 진행표 만들기
- [단체 행사 예약](${base}/book): 송년회·워크숍·MT 게임 진행 상담 신청
- [TV로 같이하기](${base}/room): 큰 화면 + 각자 폰 방 게임 8종
- [혼자 놀기](${base}/solo): 반응속도·기억력 기록 게임
- [랜덤 도구](${base}/tools), [벌칙 룰렛](${base}/penalty), [커뮤니티](${base}/community), [랭킹](${base}/rank), [등급·포인트·뱃지](${base}/level), [놀다 소개](${base}/about)
- 외국어: [English](${base}/en/), [简体中文](${base}/zh/), [日本語](${base}/ja/), [Korean drinking games](${base}/en/korean-drinking-games)

## 게임 규칙
${GAMES.map((g) => `- [${g.name}](${gurl(g)}): ${g.oneLine} (${ppl(g)}, ${catLabel(g.cat)})`).join('\n')}

## 인원별 추천
${PLAYERS.map((p) => `- [${p.n}명](${base}/players/${p.n}): ${p.short}`).join('\n')}

## 질문·제시어·문제 모음
${COLLECTIONS.map((c) => `- [${c.name}](${base}/list/${c.slug}): ${countOf(c)}${c.unit}. ${c.desc}`).join('\n')}

## 상황별 가이드
${GUIDES.map((g) => `- [${g.title}](${base}/guide/${g.slug}): ${g.desc}`).join('\n')}

전체 규칙 본문: ${base}/llms-full.txt
`;
fs.writeFileSync(`${PUB}/llms.txt`, llms);
const full = `# 놀다 (NOLDA) — 게임 규칙 전체

${SITE.description}

${GAMES.map((g) => `## ${g.name}${g.alias && g.alias.length ? ` (다른 이름: ${g.alias.join(', ')})` : ''}
주소: ${gurl(g)}
인원 ${ppl(g)} · 한 판 ${g.time} · 준비물 ${g.prep} · 분류 ${catLabel(g.cat)}

${g.short}

진행 방법:
${g.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}
${g.tips && g.tips.length ? `\n팁:\n${g.tips.map((x) => `- ${x}`).join('\n')}` : ''}
${g.faq && g.faq.length ? `\n자주 묻는 것:\n${g.faq.map((f) => `- Q. ${f.q}\n  A. ${f.a}`).join('\n')}` : ''}
`).join('\n')}
## 인원별 추천
${PLAYERS.map((p) => `### ${p.n}명\n주소: ${base}/players/${p.n}\n${p.short}\n${p.picks.map(([s, why]) => `- ${bySlug[s].name}: ${why}`).join('\n')}\n${p.faq.map((f) => `- Q. ${f.q}\n  A. ${f.a}`).join('\n')}`).join('\n\n')}

## 질문·제시어·문제 모음
${COLLECTIONS.map((c) => `### ${c.name} (${countOf(c)}${c.unit})\n주소: ${base}/list/${c.slug}\n${c.short}\n예시: ${c.sections[0].items.slice(0, 5).map((x) => (Array.isArray(x) ? x.join(c.kind === 'vs' ? ' vs ' : ' → ') : x)).join(' / ')}`).join('\n\n')}

## 모임 꿀팁
${GUIDES.map((g) => `### ${g.title}\n주소: ${base}/guide/${g.slug}\n${g.short}\n${g.sections.map((x) => `- ${x.h}: ${x.p.join(' ')}`).join('\n')}\n${g.faq.map((f) => `- Q. ${f.q}\n  A. ${f.a}`).join('\n')}`).join('\n\n')}
`;
fs.writeFileSync(`${PUB}/llms-full.txt`, full);

// 8) RSS(네이버 서치어드바이저 제출용) — 최근에 고친 글 100개
const xe = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rssItems = [
  ...GUIDES.map((g) => [`/guide/${g.slug}`, g.title, g.short, '모임 꿀팁']),
  ...COLLECTIONS.map((c) => [`/list/${c.slug}`, c.title, c.short, '질문·제시어 모음']),
  ...PLAYERS.map((p) => [`/players/${p.n}`, p.title, p.short, '인원별 게임']),
  ...GAMES.filter((g) => !CANON[g.slug]).map((g) => [`/games/${g.slug}`, `${g.name} 하는 법과 규칙`, g.short, '게임 규칙']),
].map((x) => [...x, lastmod[x[0]][1]]).sort((x, y) => (x[4] < y[4] ? 1 : x[4] > y[4] ? -1 : 0)).slice(0, 100);
const rfc = (d) => new Date(`${d}T09:00:00+09:00`).toUTCString();
const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>놀다 NOLDA</title><link>${base}/</link><description>${xe(SITE.description)}</description><language>ko</language><lastBuildDate>${rfc(built)}</lastBuildDate>
<atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/>
<image><url>${base}/img/icon-192.png</url><title>놀다 NOLDA</title><link>${base}/</link></image>
${rssItems.map(([p, t, d, c, day]) => `<item><title>${xe(t)}</title><link>${base}${p}</link><guid isPermaLink="true">${base}${p}</guid><category>${xe(c)}</category><description>${xe(d)}</description><pubDate>${rfc(day)}</pubDate></item>`).join('\n')}
</channel></rss>`;
fs.writeFileSync(`${PUB}/feed.xml`, rss);

// 9) IndexNow 키 파일
if (SITE.indexNowKey) fs.writeFileSync(`${PUB}/${SITE.indexNowKey}.txt`, SITE.indexNowKey);

console.log(`놀다 빌드 완료: 페이지 ${count}개, 버전 ${VERSION}`);
