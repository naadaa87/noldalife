// 공유 이미지(1200×630) 만들기 — 카카오톡·검색 결과에 보이는 그림. 게임·글을 더하거나 제목을 바꿨을 때만 실행합니다.
// 실행: node scripts/og.mjs            (없는 것만)
//       node scripts/og.mjs --all      (전부 다시)
//       node scripts/og.mjs /games/liar (하나만)
// playwright 가 필요합니다. Cloudflare 빌드에서는 실행하지 않고, 만들어진 파일을 커밋해 둡니다.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { GAMES, CATS, AUD, bySlug, catLabel } from '../content/catalog.mjs';
import { GUIDES } from '../content/guides.mjs';
import { COLLECTIONS, countOf } from '../content/collections.mjs';
import { PLAYERS } from '../content/players.mjs';
import { gamePath } from '../content/canon.mjs';
import { ogName, esc } from './site/layout.mjs';
import { guideImg } from './site/pages.mjs';
import { people } from './site/parts.mjs';
import { GAMES_I18N, UI, DRINK_GUIDE } from '../content/i18n.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const OUT = 'public/img/og';
const g = (s) => `/img/nolda/g/${s}.webp`;
const n = (s) => `/img/nolda/${s}.webp`;
const split = (t) => [t.split(' — ')[0], t.split(' — ')[1] || ''];

// [주소, 윗줄, 큰 제목, 아랫줄, 그림, 언어]
const list = [];
for (const x of GAMES) list.push([gamePath(x.slug), catLabel(x.cat), x.name, `${people(x)} · 한 판 ${x.time} · ${x.cat === 'R' || x.cat === 'M' ? '설치 없이 바로' : '하는 법과 규칙'}`, g(x.slug)]);
list.push(['/tools/yut', '랜덤 도구', '윷 던지기', '윷 없이 휴대폰으로 하는 윷놀이', g('yut')], ['/tools/timer', '랜덤 도구', '타이머', '큰 글씨로 보는 제한 시간', g('timing10')], ['/tools/score', '랜덤 도구', '점수판', '팀별 점수를 크게', g('quiz-show')]);
for (const x of GUIDES) { const [a, b] = split(x.title); list.push([`/guide/${x.slug}`, '모임 꿀팁', a, b, guideImg(x.slug)]); }
for (const c of COLLECTIONS) list.push([`/list/${c.slug}`, '질문·제시어 모음', c.name, `${countOf(c).toLocaleString('ko-KR')}${c.unit} · 바로 읽고 복사해서 쓰기`, g(c.game || 'king')]);
for (const p of PLAYERS) list.push([`/players/${p.n}`, '인원별 게임 추천', `${p.n}명이 할 수 있는 게임`, p.picks.slice(0, 3).map(([s]) => bySlug[s].name).join(' · '), n(p.n <= 2 ? 'aud-duo' : p.n <= 8 ? 'aud-crew' : 'aud-big')]);
for (const a of AUD) list.push([`/for/${a.id}`, a.people, `${a.label} 게임`, a.desc, n(`aud-${a.id}`)]);
list.push(
  ['/games', '놀다 NOLDA', `게임 찾기 ${GAMES.length}가지`, '인원과 상황으로 고르는 게임 목록', n('banner-recommend')],
  ['/players', '놀다 NOLDA', '인원별 게임 추천', '2명부터 100명까지', n('aud-crew')],
  ['/list', '놀다 NOLDA', '질문·제시어 모음', '밸런스게임부터 초성 퀴즈까지', n('banner-community')],
  ['/tools', '놀다 NOLDA', '랜덤 도구', '사다리타기 · 룰렛 · 제비뽑기 · 팀 나누기', n('banner-mission')],
  ['/penalty', '놀다 NOLDA', '벌칙 룰렛', '술 없는 벌칙이 기본, 패스권도 있어요', n('banner-mission')],
  ['/room', '놀다 NOLDA', 'TV로 같이하기', '큰 화면을 띄우고 각자 폰으로', n('tv')],
  ['/solo', '놀다 NOLDA', '혼자 놀기', '1분이면 하는 기록 게임', n('aud-solo')],
  ['/guide', '놀다 NOLDA', '모임 꿀팁', '상황별 게임 추천과 진행 순서', n('banner-guide')],
  ['/planner', '놀다 NOLDA', '모임 플래너', '인원과 시간만 고르면 진행표 완성', n('banner-guide')],
  ['/book', '놀다 NOLDA', '단체 행사 예약', '송년회 · 워크숍 · MT 게임 진행 상담', n('banner-awards')],
  ['/make', '놀다 NOLDA', '우리끼리 퀴즈 만들기', '우리만 아는 문제로 여는 퀴즈쇼', n('banner-make')],
  ['/star', '놀다 NOLDA', '주인공 퀴즈 준비하기', '생일 · 송별회 주인공 몰래', n('scene-birthday')],
  ['/partner', '놀다 NOLDA', '공간 파트너', '매장 전용 게임 페이지와 QR 카드', n('banner-partner')],
  ['/community', '놀다 NOLDA', '커뮤니티', '게임 후기와 우리 모임 룰', n('banner-community')],
);
for (const l of ['en', 'zh', 'ja']) {
  list.push([`/${l}/korean-drinking-games`, 'NOLDA', UI[l].guideH, UI[l].tagline, n('banner-community'), l]);
  for (const s of Object.keys(GAMES_I18N)) list.push([`/${l}/games/${s}`, 'NOLDA', GAMES_I18N[s][l][0], GAMES_I18N[s][l][2], g(s), l]);
}

const css = `*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;background:#f7f6f1;color:#111;font-family:'Gothic A1','Noto Sans SC','Noto Sans JP',sans-serif;overflow:hidden;position:relative}
.bar{position:absolute;left:0;top:0;width:18px;height:630px;background:#2445ec}
.t{position:absolute;left:74px;top:64px;width:620px;height:502px;display:flex;flex-direction:column}
.k{align-self:flex-start;background:#2445ec;color:#fff;font-weight:800;font-size:25px;padding:10px 22px;border-radius:99px}
h1{font-family:'Black Han Sans','Noto Sans SC','Noto Sans JP',sans-serif;font-weight:400;font-size:92px;line-height:1.12;letter-spacing:-.02em;margin-top:34px;word-break:keep-all;overflow-wrap:anywhere}
.f h1{font-weight:900}
p{font-size:31px;font-weight:700;line-height:1.45;color:#4a4a48;margin-top:24px;word-break:keep-all;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.b{margin-top:auto;font-family:'Black Han Sans';font-size:38px;display:flex;align-items:baseline;gap:12px}.b i{font-style:normal;color:#2445ec}.b small{font:700 23px 'Gothic A1';color:#777}
.i{position:absolute;right:56px;top:75px;width:410px;height:480px;border-radius:40px;overflow:hidden;background:#fff}
.i img{width:100%;height:100%;object-fit:cover}
.i.g{height:410px;top:110px}
.i.r img{object-position:right center}`;
const FONT = 'https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Gothic+A1:wght@700;800;900&display=block';
const LF = { zh: 'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@700;900&display=block', ja: 'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@700;900&display=block' };
const page1 = ([, k, t, s, img, l]) => `<!doctype html><html lang="${l || 'ko'}"><head><meta charset="utf-8"><link rel="stylesheet" href="${FONT}">${LF[l] ? `<link rel="stylesheet" href="${LF[l]}">` : ''}<style>${css}</style></head><body class="${l ? 'f' : ''}"><div class="bar"></div><div class="t"><span class="k">${esc(k)}</span><h1>${esc(t)}</h1><p>${esc(s)}</p><div class="b">놀다 <i>NOLDA</i><small>nolda.life</small></div></div><div class="i ${img.includes('/g/') ? 'g' : /banner|tv/.test(img) ? 'r' : ''}"><img src="data:image/webp;base64,${fs.readFileSync(path.join('public', img)).toString('base64')}"></div></body></html>`;

const arg = process.argv[2];
fs.mkdirSync(OUT, { recursive: true });
const todo = list.filter(([p]) => (arg === '--all' ? true : arg ? p === arg : !fs.existsSync(`${OUT}/${ogName(p)}.jpg`)));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 630 } });
const work = async () => {
  const pg = await ctx.newPage();
  for (let it; (it = todo.shift()); ) {
    await pg.setContent(page1(it), { waitUntil: 'load' });
    // 제목이 길면 세 줄 안에 들어올 때까지 줄인다
    await pg.evaluate(async () => {
      await document.fonts.ready;
      const h = document.querySelector('h1');
      let s = 92;
      while (h.offsetHeight > 250 && s > 44) h.style.fontSize = `${(s -= 4)}px`;
      await document.fonts.ready;
    });
    await pg.screenshot({ path: `${OUT}/${ogName(it[0])}.jpg`, type: 'jpeg', quality: 80 });
  }
};
const total = todo.length;
await Promise.all([work(), work(), work(), work()]);
await browser.close();
console.log(`공유 이미지 ${total}장을 만들었어요. 이제 npm run build 를 실행하세요. (전체 ${CATS.length && list.length}장)`);
