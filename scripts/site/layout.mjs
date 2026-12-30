// 놀다 정적 페이지 공통 틀(머리·바닥·아이콘). 빌드 때 쓰고, 서버(공간 페이지)용 조각도 여기서 만든다.
import { SITE } from '../../site.config.mjs';
import { VERSION } from '../../src/generated/version.js';
import { OG } from '../../src/generated/og.js';

export const esc = (s) =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export { VERSION };
export const BASE = (SITE.url || '').replace(/\/$/, '');
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Gothic+A1:wght@400;600;700;800;900&display=swap';
// 글꼴 때문에 첫 화면이 늦지 않게 뒤에서 불러온다(자바스크립트가 꺼져 있으면 바로).
export const FONT_TAGS = `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="${FONT_CSS}">
<link rel="stylesheet" href="${FONT_CSS}" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="${FONT_CSS}"></noscript>`;

// 페이지마다 만든 공유 이미지(scripts/og.mjs)가 있으면 그걸, 없으면 기본 이미지를 쓴다.
const OG_SET = new Set(OG);
export const ogName = (path) => (path === '/' ? 'home' : path.replace(/^\/|\/$/g, '').replace(/\//g, '-'));
export const ogImage = (path) => (OG_SET.has(ogName(path)) ? `/img/og/${ogName(path)}.jpg` : '/img/og.png');

// 구조화 데이터 안의 사이트 안 주소는 모두 절대 주소로 바꾼다.
const URL_KEYS = new Set(['item', 'url', 'image', 'logo', '@id', 'contentUrl', 'mainEntityOfPage']);
export const absLd = (v, key) => {
  if (typeof v === 'string') return URL_KEYS.has(key) && v[0] === '/' ? `${BASE}${v}` : v;
  if (Array.isArray(v)) return v.map((x) => absLd(x, key));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, absLd(x, k)]));
  return v;
};
export const ORG_REF = { '@id': '/#organization' };
// 빌드할 때 그 페이지 내용이 실제로 바뀐 날짜로 채워지는 자리
export const LASTMOD = '%%LASTMOD%%';
// 태그를 통째로 붙여 넣어도 값만 쓴다.
export const verifyValue = (v) => {
  const m = String(v || '').match(/content\s*=\s*["']([^"']+)["']/i);
  return (m ? m[1] : String(v || '')).trim();
};

const P = (d) => `<path d="${d}"/>`;
export const ICONS = {
  home: P('M3 11.5 12 4l9 7.5') + P('M5.5 10v10h13V10') + P('M10 20v-5h4v5'),
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/>',
  bolt: P('M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z'),
  tv: '<rect x="3" y="5" width="18" height="12" rx="2.5"/>' + P('M8 21h8') + P('M12 17v4'),
  ladder: P('M7 3v18') + P('M17 3v18') + P('M7 7.5h10') + P('M7 12h10') + P('M7 16.5h10'),
  wheel: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="1.6"/>' + P('M12 3.5v7') + P('M19.4 16.3l-6-3.4') + P('M4.6 16.3l6-3.4'),
  ticket: P('M4 7.5A1.5 1.5 0 0 1 5.5 6h13A1.5 1.5 0 0 1 20 7.5v2a2.5 2.5 0 0 0 0 5v2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 16.5v-2a2.5 2.5 0 0 0 0-5v-2Z') + P('M14 6v12'),
  finger: P('M9 11V5.5a1.5 1.5 0 0 1 3 0V11') + P('M12 10.5V9a1.5 1.5 0 0 1 3 0v2') + P('M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.6-2.2L4.5 16a1.6 1.6 0 0 1 2.4-2.1L9 15.5'),
  bottle: P('M10 3h4') + P('M10.5 3v4.2L8 10.5v9A1.5 1.5 0 0 0 9.5 21h5a1.5 1.5 0 0 0 1.5-1.5v-9l-2.5-3.3V3') + P('M8 13h8'),
  team: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9.5" r="2.4"/>' + P('M3.5 19a5.5 5.5 0 0 1 11 0') + P('M14.5 14.2A4.5 4.5 0 0 1 21 18'),
  order: P('M10 6h10') + P('M10 12h10') + P('M10 18h10') + P('M4 5l1.5-1v4') + P('M3.6 13.2c.4-.9 2.6-1 2.6.3 0 1-2.6 1.6-2.6 2.5h2.8') + P('M3.7 17.4c.5-.6 2.5-.7 2.5.4 0 .9-1.2.9-1.2.9s1.4 0 1.4 1c0 1.2-2.2 1.1-2.8.5'),
  timer: '<circle cx="12" cy="13.5" r="7.5"/>' + P('M12 13.5V9.5') + P('M10 2.5h4') + P('M18.5 6.5l1.3-1.3'),
  score: P('M8 4h8v5a4 4 0 0 1-8 0V4Z') + P('M8 6H5a3 3 0 0 0 3 4') + P('M16 6h3a3 3 0 0 1-3 4') + P('M12 13v4') + P('M8.5 20h7'),
  back: P('M15 5l-7 7 7 7'),
  moon: P('M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z'),
  sliders: P('M4 7h10') + P('M18 7h2') + P('M4 17h4') + P('M12 17h8') + '<circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  book: P('M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5v-15Z') + P('M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5'),
  store: P('M4 9.5 5.5 4h13L20 9.5') + P('M4 9.5a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0') + P('M5.5 11.5V20h13v-8.5') + P('M10 20v-5h4v5'),
  cards: '<rect x="8" y="3.5" width="12" height="16" rx="2.5"/>' + P('M5.5 7.2 4 7.8a1.5 1.5 0 0 0-.8 1.9l3.6 10.2a1.5 1.5 0 0 0 1.9.9L12 19.6'),
  share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/>' + P('M8.3 10.8l7.4-4') + P('M8.3 13.2l7.4 4'),
  refresh: P('M20 12a8 8 0 1 1-2.3-5.7') + P('M20 4v4.5h-4.5'),
  qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/>' + P('M14 14h2v2h-2z') + P('M18 18h2v2h-2z') + P('M14 18h2') + P('M18 14h2'),
  sound: P('M4 9.5h3.5L12 5.5v13l-4.5-4H4v-5Z') + P('M16 9a4.5 4.5 0 0 1 0 6') + P('M18.5 6.5a8 8 0 0 1 0 11'),
  user: '<circle cx="12" cy="8.5" r="3.8"/>' + P('M4.5 20a7.5 7.5 0 0 1 15 0'),
  flame: P('M12 3c.6 3.2 4.8 5 4.8 9.6A4.8 4.8 0 0 1 12 17.5a4.8 4.8 0 0 1-4.8-4.9c0-1.7.8-3 1.8-4 .3 1.3 1 2 1.8 2.3C10.5 8.6 10.8 5.4 12 3Z') + P('M8 20.5h8'),
  pen: P('M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 3L8 18.5 4 20Z') + P('M14.5 6l3 3'),
  chat: P('M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 0 1 4 13.5v-7Z') + P('M8.5 9h7') + P('M8.5 12h4.5'),
  heart: P('M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z'),
  star: P('M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.5 9.7l5.9-.8L12 3.5Z'),
  crown: P('M4 8l3.5 3.5L12 5l4.5 6.5L20 8l-1.5 10h-13L4 8Z'),
  search: '<circle cx="11" cy="11" r="6.5"/>' + P('M16 16l4.5 4.5'),
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/>' + P('M3.5 10h17') + P('M8 3v4') + P('M16 3v4'),
  globe: '<circle cx="12" cy="12" r="8.5"/>' + P('M3.5 12h17') + P('M12 3.5c2.6 2.6 3.6 5.4 3.6 8.5s-1 5.9-3.6 8.5c-2.6-2.6-3.6-5.4-3.6-8.5s1-5.9 3.6-8.5Z'),
  list: P('M9 6h11') + P('M9 12h11') + P('M9 18h11') + P('M4 6h.01') + P('M4 12h.01') + P('M4 18h.01'),
  chart: P('M4 20V4') + P('M4 20h16') + P('M8 16v-5') + P('M12 16V8') + P('M16 16v-8'),
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/>' + P('M5.5 11a6.5 6.5 0 0 0 13 0') + P('M12 17.5V21'),
};

export function sprite() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(ICONS)
    .map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`)
    .join('')}</svg>`;
}
export const icon = (name, cls = 'ico') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

// 무드보드 워드마크: 굵은 기울임 '놀다' + NOLDA + 노란 반짝 선
export const SPARK = `<svg class="spark" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9 8 2M11 11 17 5M13 16 21 14"/></svg>`;
export const LOGO = '';
export const WORDMARK = `<span class="wm"><b>놀다</b><i>NOLDA</i>${SPARK}</span>`;
import { altOf, LANGS } from '../../content/i18n-core.mjs';

const NAV = [
  ['games', '/games', '게임 찾기'],
  ['room', '/room', 'TV로 같이하기'],
  ['solo', '/solo', '혼자 놀기'],
  ['tools', '/tools', '도구'],
  ['planner', '/planner', '모임 플래너'],
  ['book', '/book', '행사 예약'],
  ['community', '/community', '커뮤니티'],
  ['rank', '/rank', '랭킹'],
];
const TABS = [
  ['home', '/', '홈', 'home'],
  ['games', '/games', '게임', 'grid'],
  ['tools', '/tools', '도구', 'dice'],
  ['community', '/community', '커뮤니티', 'chat'],
  ['me', '/me', '내 정보', 'user'],
];

// 다국어 짝 페이지(hreflang). 절대 주소가 필요해서 SITE.url 이 있을 때만 넣는다.
export function hreflang(base, path) {
  const alt = altOf(path);
  if (!alt || !base) return '';
  return Object.entries(alt).map(([l, p]) => `<link rel="alternate" hreflang="${LANGS[l].html}" href="${base}${p}">`).join('\n') + `\n<link rel="alternate" hreflang="x-default" href="${base}${alt.ko || path}">`;
}
export const langMenu = (path, cur = 'ko') => {
  const alt = altOf(path) || {};
  return `<details class="lang"><summary aria-label="언어 Language">${LANGS[cur].short}</summary><div>${Object.entries(LANGS).map(([l, v]) => `<a href="${alt[l] || v.home}" hreflang="${l}" lang="${l}"${l === cur ? ' aria-current="true"' : ''}>${v.label}</a>`).join('')}</div></details>`;
};

export function headTags({ title, desc, path, noindex, jsonld, ogType = 'website', canonical, image, lang = 'ko', pageType = 'WebPage', preload = [], dated = true }) {
  const v = SITE.verify || {};
  const canon = canonical || path;
  const img = `${BASE}${image || ogImage(canon)}`;
  const own = canon === path;
  const verify = [['google-site-verification', v.google], ['naver-site-verification', v.naver], ['msvalidate.01', v.bing]].filter(([, x]) => x).map(([n, x]) => `<meta name="${n}" content="${esc(verifyValue(x))}">`);
  const pageLd = noindex || !own ? [] : [{
    '@context': 'https://schema.org', '@type': pageType, '@id': `${path}#webpage`, url: path, name: title, description: desc, inLanguage: lang,
    isPartOf: { '@id': '/#website' }, publisher: ORG_REF, primaryImageOfPage: { '@type': 'ImageObject', url: img, width: 1200, height: 630 },
    ...(dated ? { dateModified: LASTMOD } : {}),
    ...((jsonld || []).some((j) => j && j['@type'] === 'BreadcrumbList') ? { breadcrumb: { '@id': `${path}#breadcrumb` } } : {}),
    ...(lang === 'ko' ? { speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.answer p'] } } : {}),
  }];
  const ld = [...pageLd, ...(jsonld || []).filter(Boolean).map((j) => (j['@type'] === 'BreadcrumbList' ? { ...j, '@id': `${path}#breadcrumb` } : j))].map((j) => absLd(j));
  return [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}">`,
    BASE && !noindex ? `<link rel="canonical" href="${BASE}${canon}">` : '',
    '<meta name="theme-color" content="#2445EC">',
    noindex || !own ? '' : hreflang(BASE, path),
    `<meta property="og:type" content="${ogType}">`,
    '<meta property="og:site_name" content="놀다 NOLDA">',
    '<meta property="og:locale" content="ko_KR">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:image" content="${img}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(title)}">`,
    BASE ? `<meta property="og:url" content="${BASE}${canon}">` : '',
    ogType === 'article' && dated && own ? `<meta property="article:modified_time" content="${LASTMOD}">` : '',
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:image" content="${img}">`,
    ...verify,
    '<meta name="application-name" content="놀다">',
    '<meta name="apple-mobile-web-app-title" content="놀다">',
    '<meta name="format-detection" content="telephone=no">',
    '<link rel="icon" href="/favicon.ico" sizes="any">',
    '<link rel="icon" href="/img/icon-192.png" type="image/png" sizes="192x192">',
    '<link rel="apple-touch-icon" href="/img/icon-180.png">',
    '<link rel="manifest" href="/manifest.webmanifest">',
    ...preload.map(([href, media]) => `<link rel="preload" as="image" href="${href}"${media ? ` media="${media}"` : ''} fetchpriority="high">`),
    `<link rel="stylesheet" href="/css/app.css?v=${VERSION}">`,
    FONT_TAGS,
    '<link rel="alternate" type="application/rss+xml" title="놀다 새 글" href="/feed.xml">',
    ...ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`),
  ].filter(Boolean).join('\n');
}

export function header(active, path = '/') {
  return `<header class="top"><div class="wrap">
<a class="brand" href="/" aria-label="놀다 NOLDA 처음으로">${WORDMARK}</a>
<nav class="nav" aria-label="주요 메뉴">${NAV.map(([k, href, label]) => `<a href="${href}"${k === active ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
<div class="top-right"><a class="icon-btn" href="/search" aria-label="게임·글 검색">${icon('search')}</a>${langMenu(path)}<button type="button" class="mode-btn" data-mode-btn aria-label="모임 모드 바꾸기"><i></i><span data-mode-label>기본 모드</span></button><a class="user-chip" data-user href="/login">로그인</a></div>
</div></header>`;
}

export function tabbar(active) {
  return `<nav class="tabbar" aria-label="빠른 이동">${TABS.map(([k, href, label, ic]) => `<a href="${href}"${k === active ? ' aria-current="page"' : ''}${k === 'me' ? ' data-tab-me' : ''}>${icon(ic)}<span>${label}</span></a>`).join('')}</nav>`;
}

export function footer() {
  const o = SITE.operator;
  return `<footer class="foot"><div class="wrap">
<div class="cols">
  <div>
    <a class="brand" href="/" aria-label="놀다 처음으로">${WORDMARK}</a>
    <p style="margin-top:10px">${esc(SITE.tagline)}. 앱 설치도 가입도 없이, 휴대폰 하나로 바로 시작해요.</p>
    <form class="fb" data-feedback>
      <label class="sr" for="fb-text">놀다에 의견 보내기</label>
      <textarea id="fb-text" class="ta" maxlength="500" placeholder="이런 게임이 있으면 좋겠어요, 여기가 불편했어요…"></textarea>
      <button class="btn sm" type="submit">의견 보내기</button>
    </form>
  </div>
  <div><b>게임</b><ul>
    <li><a href="/games">게임 찾기</a></li><li><a href="/room">TV로 같이하기</a></li><li><a href="/solo">혼자 놀기</a></li><li><a href="/tools">랜덤 도구</a></li><li><a href="/penalty">벌칙 룰렛</a></li><li><a href="/make">우리끼리 퀴즈 만들기</a></li><li><a href="/players">인원별 게임 추천</a></li><li><a href="/list">질문·제시어 모음</a></li><li><a href="/search">검색</a></li>
  </ul></div>
  <div><b>함께</b><ul>
    <li><a href="/planner">모임 플래너</a></li><li><a href="/book">단체 행사 예약</a></li><li><a href="/community">커뮤니티</a></li><li><a href="/rank">랭킹</a></li><li><a href="/level">등급·포인트·뱃지</a></li><li><a href="/guide">모임 꿀팁</a></li><li><a href="/partner">공간 파트너</a></li><li><a href="/about">놀다 소개</a></li>
  </ul></div>
  <div><b>약속</b><ul>
    <li><a href="/policy">놀다 놀이 수칙</a></li><li><a href="/policy/terms">이용약관</a></li><li><a href="/policy/privacy"><b style="display:inline;color:inherit;margin:0">개인정보 처리방침</b></a></li><li><a href="/policy/youth">청소년 보호 정책</a></li>
  </ul><b style="margin-top:16px">Language</b><ul class="langs">${Object.entries(LANGS).map(([l, v]) => `<li><a href="${v.home}" hreflang="${l}" lang="${l}">${v.label}</a></li>`).join('')}</ul></div>
</div>
<div role="navigation" aria-label="패밀리 사이트" data-fam8 style="grid-column:1/-1;width:100%;margin:26px 0 0;padding:18px 0 4px;border-top:1px solid rgba(128,128,128,.32);font-size:13px;line-height:1.55;text-align:left"><p style="margin:0 0 8px;font-size:13px;font-weight:700">패밀리 사이트</p><dl style="margin:0;padding:0;display:grid;gap:6px"><div style="display:flex;flex-wrap:wrap;gap:2px 14px;align-items:baseline"><dt style="margin:0;font-weight:600;opacity:.72;min-width:6.2em">파티·놀이</dt><dd style="margin:0;padding:0;display:flex;flex-wrap:wrap;gap:2px 16px"><a href="https://ssople.com/" target="_blank" rel="noopener" title="전국 무인 파티룸" style="color:inherit;text-decoration:none;display:inline-block;padding:3px 0">쏘플파티룸 <span style="opacity:.62;font-weight:400">전국 무인 파티룸</span></a><a href="https://playtion.kr/" target="_blank" rel="noopener" title="게임파티룸 · 가챠숍" style="color:inherit;text-decoration:none;display:inline-block;padding:3px 0">플레이션 <span style="opacity:.62;font-weight:400">게임파티룸 · 가챠숍</span></a><a href="https://partyroom.life/" target="_blank" rel="noopener" title="오늘 비는 파티룸 특가" style="color:inherit;text-decoration:none;display:inline-block;padding:3px 0">오늘의파티룸 <span style="opacity:.62;font-weight:400">오늘 비는 파티룸 특가</span></a><a href="https://pvit.kr/" target="_blank" rel="noopener" title="프라이빗 공간 찾기" style="color:inherit;text-decoration:none;display:inline-block;padding:3px 0">프빗 <span style="opacity:.62;font-weight:400">프라이빗 공간 찾기</span></a><a href="https://rulerule.kr/" target="_blank" rel="noopener" title="보드게임 룰 설명서" style="color:inherit;text-decoration:none;display:inline-block;padding:3px 0">룰룰 <span style="opacity:.62;font-weight:400">보드게임 룰 설명서</span></a></dd></div></dl></div>
<div class="biz">
  ${esc(o.company)} · 대표 ${esc(o.ceo)} · 사업자등록번호 ${esc(o.bizNo)}<br>
  ${esc(o.address)} · <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a><br>
  게임 결과나 포인트로 돈·상품·할인을 주지 않습니다. 술은 선택이고, 누구든 패스할 수 있어요.<br>
  © 놀다 NOLDA
</div>
</div></footer>`;
}

// 사이트형 페이지
export function sitePage({ path, title, desc, body, active, app, data, noindex, jsonld, ogType, canonical, pageType, preload, dated }) {
  const full = path === '/' ? title : `${title} · 놀다`;
  const _h = header(active, canonical || path);
  return `<!doctype html>
<html lang="ko">
<head>
${headTags({ title: full, desc, path, noindex, jsonld, ogType, canonical, pageType, preload, dated })}
</head>
<body class="site"${app ? ` data-app="${app}"` : ''}>
${sprite()}
<a class="sr" href="#main">본문 바로가기</a>
${_h}
<main id="main">
${body}
</main>
${footer()}
${tabbar(active)}
${data ? `<script type="application/json" id="page-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}
<script src="/js/site.js?v=${VERSION}" defer></script>
<script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body>
</html>`;
}

// 앱형 페이지(카드 넘기기, 진행 도우미): 위쪽에 뒤로가기·제목·설정만
export function appPage({ path, title, desc, body, back = '/', app, data, noindex = true, dark = true }) {
  return `<!doctype html>
<html lang="ko">
<head>
${headTags({ title: `${title} · 놀다`, desc, path, noindex })}
</head>
<body class="app" data-app="${app}">
${sprite()}
<header class="app-top"><div class="in">
  <a class="back" href="${back}" aria-label="뒤로">${icon('back')}</a>
  <h1>${esc(title)}</h1>
  <button type="button" class="mode-btn" data-mode-btn aria-label="모임 모드 바꾸기"><i></i><span data-mode-label>기본</span></button>
  ${dark ? `<button type="button" class="icon-btn" data-theme-btn aria-label="어두운 조명 모드">${icon('moon')}</button>` : ''}
</div></header>
<main id="main" class="app-wrap">
${body}
</main>
${data ? `<script type="application/json" id="page-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}
<script src="/js/site.js?v=${VERSION}" defer></script>
<script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body>
</html>`;
}
