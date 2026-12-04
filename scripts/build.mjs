// 놀다 빌드: 화면 스크립트 묶기 + 정적 페이지 만들기 + 사이트맵 목록 + 오프라인 파일
// 실행: npm run build  (Cloudflare 빌드 명령에 넣어 두면 GitHub에서 고친 내용이 자동 반영됩니다)
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { allPages, indexable } from './site/pages.mjs';
import { VERSION } from './site/layout.mjs';
import { SITE } from '../site.config.mjs';
import { GAMES, catLabel } from '../content/catalog.mjs';
import { GUIDES } from '../content/guides.mjs';

const PUB = 'public';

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

// 2) 정적 페이지
const fileOf = (p) => (p.endsWith('/') ? `${p.slice(1)}index.html` : `${p.slice(1)}.html`);
let count = 0;
for (const pg of allPages()) {
  const f = path.join(PUB, fileOf(pg.path));
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, pg.html);
  count++;
}

// 3) 서버용 페이지 목록(사이트맵)
const built = new Date().toISOString().slice(0, 10);
fs.mkdirSync('src/generated', { recursive: true });
fs.writeFileSync('src/generated/meta.js', `// 빌드 때 자동으로 만들어지는 파일입니다. 고치지 마세요.\nexport const GAME_META = ${JSON.stringify(Object.fromEntries(GAMES.map((g) => [g.slug, { a: g.aud, k: g.play.kind }])))};\n`);
fs.writeFileSync('src/generated/pages.js', `// 빌드 때 자동으로 만들어지는 파일입니다. 고치지 마세요.\nexport const PAGES = ${JSON.stringify(indexable())};\nexport const BUILT = '${built}';\n`);

// 4) 앱 설치·오프라인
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
const pre = ['/', '/tools', '/penalty', '/offline', '/games', '/tools/ladder', '/tools/roulette', '/tools/pick', '/tools/finger', '/tools/bottle', '/tools/team', '/tools/order', '/tools/timer', '/tools/score', '/go/truth-or-mission', '/go/balance', '/go/never', '/go/image', '/go/br31', '/go/369', '/go/chosung', '/go/gesture', '/go/liar', '/go/mafia', '/solo', '/solo/reaction', '/solo/order25', '/solo/memory', '/solo/timing10', '/tools/draw', '/tools/yut', '/go/ox-quiz', '/go/bingo', `/css/base.css?v=${VERSION}`, `/css/pan.css?v=${VERSION}`, `/css/pan2.css?v=${VERSION}`, `/js/site.js?v=${VERSION}`, '/favicon.svg'];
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

// 5) llms.txt · llms-full.txt — AI 검색(GEO·AEO)이 사이트를 정확히 이해하도록
const base = (SITE.url || '').replace(/\/$/, '');
const ppl = (g) => (g.min === g.max ? `${g.min}명` : `${g.min}~${g.max}명`);
const llms = `# 놀다 (NOLDA)

> ${SITE.description}

놀다(NOLDA)는 ${SITE.operator.company}가 운영하는 한국어 웹 게임 플랫폼입니다. 파티·모임·술자리·가족 모임·단체 행사에서 할 게임 ${GAMES.length}가지의 규칙과 진행 화면, 랜덤 도구(사다리타기·룰렛·제비뽑기 등), TV에 띄우고 각자 폰으로 참여하는 방 게임, 혼자 하는 기록 게임을 제공합니다. 모든 기능은 무료이고 앱 설치 없이 브라우저에서 쓰며, 기본 벌칙은 술이 없는 미션입니다. 영어·중국어(간체)·일본어 안내 페이지가 있습니다.

## 주요 페이지
- [게임 찾기](${base}/games): 인원·관계·분위기로 고르는 게임 목록
- [모임 플래너](${base}/planner): 모임 종류·인원·시간으로 진행표 만들기
- [단체 행사 예약](${base}/book): 송년회·워크숍·MT 게임 진행 상담 신청
- [TV로 같이하기](${base}/room): 큰 화면 + 각자 폰 방 게임 8종
- [혼자 놀기](${base}/solo): 반응속도·기억력 기록 게임
- [랜덤 도구](${base}/tools), [벌칙 룰렛](${base}/penalty), [커뮤니티](${base}/community), [랭킹](${base}/rank), [등급·포인트·뱃지](${base}/level), [놀다 소개](${base}/about)
- 외국어: [English](${base}/en/), [简体中文](${base}/zh/), [日本語](${base}/ja/), [Korean drinking games](${base}/en/korean-drinking-games)

## 게임 규칙
${GAMES.map((g) => `- [${g.name}](${base}/games/${g.slug}): ${g.oneLine} (${ppl(g)}, ${catLabel(g.cat)})`).join('\n')}

## 상황별 가이드
${GUIDES.map((g) => `- [${g.title}](${base}/guide/${g.slug}): ${g.desc}`).join('\n')}

전체 규칙 본문: ${base}/llms-full.txt
`;
fs.writeFileSync(`${PUB}/llms.txt`, llms);
const full = `# 놀다 (NOLDA) — 게임 규칙 전체

${SITE.description}

${GAMES.map((g) => `## ${g.name}${g.alias && g.alias.length ? ` (다른 이름: ${g.alias.join(', ')})` : ''}
주소: ${base}/games/${g.slug}
인원 ${ppl(g)} · 한 판 ${g.time} · 준비물 ${g.prep} · 분류 ${catLabel(g.cat)}

${g.short}

진행 방법:
${g.steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}
${g.tips && g.tips.length ? `\n팁:\n${g.tips.map((x) => `- ${x}`).join('\n')}` : ''}
${g.faq && g.faq.length ? `\n자주 묻는 것:\n${g.faq.map((f) => `- Q. ${f.q}\n  A. ${f.a}`).join('\n')}` : ''}
`).join('\n')}
## 모임 꿀팁
${GUIDES.map((g) => `### ${g.title}\n${g.short}\n${g.sections.map((x) => `- ${x.h}: ${x.p.join(' ')}`).join('\n')}`).join('\n\n')}
`;
fs.writeFileSync(`${PUB}/llms-full.txt`, full);

// 6) RSS(네이버 서치어드바이저 제출용) — 모임 꿀팁 글
const xe = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>놀다 NOLDA — 모임 꿀팁</title><link>${base || '/'}</link><description>${xe(SITE.description)}</description><language>ko</language>
${GUIDES.map((g) => `<item><title>${xe(g.title)}</title><link>${base}/guide/${g.slug}</link><guid>${base}/guide/${g.slug}</guid><description>${xe(g.short)}</description><pubDate>${new Date(`${g.updated}T09:00:00+09:00`).toUTCString()}</pubDate></item>`).join('\n')}
${GAMES.slice(0, 30).map((g) => `<item><title>${xe(`${g.name} 규칙과 하는 법`)}</title><link>${base}/games/${g.slug}</link><guid>${base}/games/${g.slug}</guid><description>${xe(g.short)}</description></item>`).join('\n')}
</channel></rss>`;
fs.writeFileSync(`${PUB}/feed.xml`, rss);

// 7) IndexNow 키 파일
if (SITE.indexNowKey) fs.writeFileSync(`${PUB}/${SITE.indexNowKey}.txt`, SITE.indexNowKey);

console.log(`놀다 빌드 완료: 페이지 ${count}개, 버전 ${VERSION}`);
