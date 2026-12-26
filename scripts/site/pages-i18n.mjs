// 외국어 페이지(영어·중국어 간체·일본어). 한국 모임 게임 규칙 + 말이 필요 없는 도구·기록 게임 안내.
import { esc, icon, headTags, sprite, langMenu, WORDMARK, VERSION } from './layout.mjs';
import { SITE } from '../../site.config.mjs';
import { bySlug } from '../../content/catalog.mjs';
import { LANGS, FOREIGN } from '../../content/i18n-core.mjs';
import { GAMES_I18N, GROUPS, UI, DRINK_GUIDE, ABOUT } from '../../content/i18n.mjs';
import { crumbLd } from './parts.mjs';
import { gamePath } from '../../content/canon.mjs';

const PEN = { en: 'Spin a penalty', zh: '转惩罚转盘', ja: '罰ゲームルーレット' };
const SUFFIX = { en: ' | NOLDA Korean party games', zh: ' | NOLDA 韩国派对游戏', ja: ' | NOLDA 韓国のパーティーゲーム' };
const gi = (slug, l) => GAMES_I18N[slug][l];
const img = (slug) => `/img/nolda/g/${slug}.webp`;
const playHref = (g, l) => `${g.play.href}${g.play.href.includes('?') ? '&' : '?'}lang=${l}`;

function shell(l, { path, title, desc, body, jsonld = [], preload, pageType, ogType }) {
  const u = UI[l];
  const head = headTags({ title, desc, path, jsonld, lang: LANGS[l].html, preload, pageType, ogType })
    .replace('content="ko_KR"', `content="${LANGS[l].og}"`)
    .replace('<meta property="og:site_name" content="놀다 NOLDA">', '<meta property="og:site_name" content="NOLDA">');
  const nav = u.nav.map(([h, t]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ''}>${esc(t)}</a>`).join('');
  const o = SITE.operator;
  return `<!doctype html>
<html lang="${LANGS[l].html}">
<head>
${head}
</head>
<body class="site i18n" data-app="i18n" data-lang="${l}">
${sprite()}
<header class="top"><div class="wrap">
<a class="brand" href="/${l}/" aria-label="NOLDA">${WORDMARK}</a>
<nav class="nav" aria-label="menu">${nav}</nav>
<div class="top-right">${langMenu(path, l)}</div>
</div></header>
<main id="main">
${body}
</main>
<footer class="foot"><div class="wrap">
<div class="cols"><div><a class="brand" href="/${l}/">${WORDMARK}</a><p style="margin-top:10px">${esc(u.tagline)}</p></div>
<div><b>NOLDA</b><ul>${u.nav.map(([h, t]) => `<li><a href="${h}">${esc(t)}</a></li>`).join('')}<li><a href="/" hreflang="ko">${esc(u.koSite)}</a></li></ul></div>
<div><b>Language</b><ul class="langs">${Object.entries(LANGS).map(([k, v]) => `<li><a href="${v.home}" hreflang="${k}" lang="${k}">${v.label}</a></li>`).join('')}</ul></div></div>
<div class="biz">${esc(u.foot)}: ${esc(o.company)} (Blank Inc.) · CEO ${esc(o.ceo)} · ${esc(o.bizNo)}<br>${esc(o.address)}, Seoul, Korea · <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a><br>© NOLDA</div>
</div></footer>
<script src="/js/site.js?v=${VERSION}" defer></script>
<script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body>
</html>`;
}

const card = (slug, l) => {
  const g = bySlug[slug];
  const t = gi(slug, l);
  return `<a class="gcard" href="/${l}/games/${slug}"><img class="gimg" src="${img(slug)}" alt="" width="88" height="88" loading="lazy" decoding="async"><span class="gbody"><span class="gtop"><span class="code">${esc(t[1].split(' · ')[0])}</span></span><h3>${esc(t[0])}</h3><p>${esc(t[2])}</p><span class="gmeta"><span class="pill">${UI[l].people(g.min, g.max)}</span></span></span></a>`;
};
const section = (l, key, h, p, more) => `<section class="sec tight"><div class="wrap"><div class="sec-h"><div><h2>${esc(h)}</h2><p>${esc(p)}</p></div>${more ? `<a class="more" href="${more}">${esc(UI[l].all)} ›</a>` : ''}</div><div class="gcards">${GROUPS[key].map((s) => card(s, l)).join('')}</div></div></section>`;
const crumbsL = (l, items) => `<nav class="crumbs" aria-label="breadcrumb">${items.map(([h, t], i) => (i < items.length - 1 ? `<a href="${h}">${esc(t)}</a><span>›</span>` : `<span aria-current="page">${esc(t)}</span>`)).join('')}</nav>`;

function home(l) {
  const u = UI[l];
  const path = `/${l}/`;
  const body = `<section class="nhero"><div class="wrap"><div class="nhero-panel"><div class="copy">
<span class="kick"><b>NOLDA</b> ${esc(u.tagline)}</span>
<h1>${u.heroH}</h1><p class="lead">${esc(u.heroP)}</p>
<div class="btn-row"><a class="btn yel pillbtn" href="/${l}/games">${esc(u.heroBtn)} ${icon('back', 'ico flip')}</a><a class="btn ghost-w pillbtn" href="/${l}/korean-drinking-games">${esc(u.heroBtn2)}</a></div>
</div></div>
<div class="qtiles">${['apt', 'br31', 'liar', 'ladder'].map((s, i) => `<a class="qtile c${i + 1}" href="/${l}/games/${s}"><img src="${img(s)}" alt="" width="62" height="62"><span><b>${esc(gi(s, l)[0])}</b><small>${esc(gi(s, l)[1].split(' · ')[0])}</small></span>${icon('back', 'ico flip')}</a>`).join('')}</div>
</div></section>
${section(l, 'party', u.secParty, u.secPartyP, `/${l}/korean-drinking-games`)}
${section(l, 'tools', u.secTools, u.secToolsP, `/${l}/tools`)}
<section class="sec tight"><div class="wrap"><div class="tvband"><div class="copy"><h2>${esc(u.secTv)}</h2><p>${esc(u.secTvP)}</p><p class="i18n-note" style="margin-top:12px">${esc(u.note)}</p><div class="btn-row" style="margin-top:16px"><a class="btn coral" href="/tv?lang=${l}">TV</a><a class="btn" href="/room?lang=${l}">Room</a></div></div><div class="art" role="img" aria-label="TV quiz"></div></div></div></section>
${section(l, 'solo', u.secSolo, u.secSoloP, `/${l}/solo`)}
<section class="sec tight"><div class="wrap mid"><h2 class="slant" style="font-size:28px">${esc(u.aboutH)}</h2>${ABOUT[l].map((p) => `<p style="margin-top:10px">${esc(p)}</p>`).join('')}<p style="margin-top:12px"><a href="/" hreflang="ko">${esc(u.koSite)} ›</a></p></div></section>`;
  return {
    path,
    html: shell(l, {
      path, title: `NOLDA — ${u.tagline}`, desc: u.heroP, body, preload: [['/img/nolda/hero-mobile.webp', '(max-width: 819.98px)'], ['/img/nolda/hero-desktop.webp', '(min-width: 820px)']],
      jsonld: [{ '@context': 'https://schema.org', '@type': 'WebSite', '@id': '/#website', name: 'NOLDA', alternateName: '놀다', inLanguage: ['ko', 'en', 'zh-Hans', 'ja'], url: '/', publisher: { '@id': '/#organization' } }, { '@context': 'https://schema.org', '@type': 'Organization', '@id': '/#organization', name: 'NOLDA', alternateName: '놀다', legalName: SITE.operator.company, url: '/', logo: '/img/icon-512.png' }],
    }),
  };
}

function listPage(l, key, sub, title, lead) {
  const u = UI[l];
  const path = `/${l}${sub}`;
  const keys = key === 'all' ? ['party', 'tools', 'solo'] : [key];
  const heads = { party: [u.secParty, u.secPartyP], tools: [u.secTools, u.secToolsP], solo: [u.secSolo, u.secSoloP] };
  const body = `<div class="wrap">${crumbsL(l, [[`/${l}/`, u.crumbHome], [path, title]])}<h1 class="display" style="font-size:clamp(30px,7vw,44px);margin-top:12px">${esc(title)}</h1><p class="muted" style="max-width:680px;margin-top:6px">${esc(lead)}</p></div>
${keys.map((k) => section(l, k, heads[k][0], heads[k][1])).join('')}`;
  return { path, html: shell(l, { path, title: `${title}${SUFFIX[l]}`, desc: lead, body, jsonld: [crumbLd([[`/${l}/`, u.crumbHome], [path, title]]), { '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: keys.flatMap((k) => GROUPS[k]).map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: gi(s, l)[0], url: `/${l}/games/${s}` })) }] }) };
}

function gamePage(l, slug) {
  const u = UI[l];
  const g = bySlug[slug];
  const [name, kr, one, steps, tip] = gi(slug, l);
  const path = `/${l}/games/${slug}`;
  const group = Object.keys(GROUPS).find((k) => GROUPS[k].includes(slug));
  const rel = GROUPS[group].filter((s) => s !== slug).slice(0, 4);
  const isRules = g.play.kind === 'rules';
  const items = [[`/${l}/`, u.crumbHome], [`/${l}/games`, u.back], [path, name]];
  const body = `<div class="wrap mid">${crumbsL(l, items)}
<article class="doc">
<header class="ghead withart"><div>
  <div class="gtop"><span class="pill coral">${esc(u.korean)}: ${esc(kr)}</span></div>
  <h1>${esc(name)}</h1>
  <p class="one">${esc(one)}</p>
</div><img class="gart" src="${img(slug)}" alt="${esc(name)}" width="220" height="220" decoding="async"></header>
<dl class="facts"><div><dt>${esc(u.players)}</dt><dd>${u.people(g.min, g.max)}</dd></div><div><dt>${esc(u.time)}</dt><dd>${esc(String(g.mins || 5))} min</dd></div></dl>
<div class="cta"><a class="btn coral" href="${playHref(g, l)}">${esc(isRules ? PEN[l] : u.play)}</a></div>
<h2>${esc(u.rules)}</h2>
<ol class="steps30">${steps.map((s, i) => `<li><span>${i + 1}</span>${esc(s)}</li>`).join('')}</ol>
${tip ? `<div class="answer"><b>${esc(u.tip)}</b><p>${esc(tip)}</p></div>` : ''}
<p class="i18n-note" style="margin-top:16px">${esc(u.note)}</p>
<h2>${esc(u.more)}</h2>
<div class="gcards">${rel.map((s) => card(s, l)).join('')}</div>
<p style="margin-top:16px"><a href="${gamePath(slug)}" hreflang="ko">${esc(g.name)} (한국어) ›</a></p>
</article></div>`;
  return {
    path,
    html: shell(l, {
      path, title: `${name}${l === 'en' ? ': rules & how to play' : l === 'zh' ? '怎么玩？规则说明' : 'のルールと遊び方'}${SUFFIX[l]}`, desc: `${one} ${steps[0]}`, body,
      jsonld: [crumbLd(items), { '@context': 'https://schema.org', '@type': 'HowTo', name, description: one, inLanguage: LANGS[l].html, image: img(slug), step: steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, text: s })) }, { '@context': 'https://schema.org', '@type': 'Game', name, alternateName: kr, description: one, url: path, image: img(slug), inLanguage: LANGS[l].html, isAccessibleForFree: true, numberOfPlayers: { '@type': 'QuantitativeValue', minValue: g.min, maxValue: g.max } }],
    }),
  };
}

function guide(l) {
  const u = UI[l];
  const G = DRINK_GUIDE[l];
  const path = `/${l}/korean-drinking-games`;
  const items = [[`/${l}/`, u.crumbHome], [path, u.guideH]];
  const body = `<section class="wrap"><div class="pagehero" style="background-image:url('/img/nolda/banner-community.webp')"><h1>${esc(u.guideH)}</h1><p>${esc(G.desc)}</p></div></section>
<div class="wrap mid">${crumbsL(l, items)}
<article class="doc article">
${G.intro.map((p) => `<p>${esc(p)}</p>`).join('')}
${GROUPS.party.map((s, i) => {
    const [name, kr, one, steps] = gi(s, l);
    return `<h2 id="${s}">${i + 1}. ${esc(name)} <small class="kr">${esc(kr)}</small></h2><p>${esc(one)}</p><ol class="howto">${steps.map((x, j) => `<li data-n="${j + 1}">${esc(x)}</li>`).join('')}</ol><p><a href="/${l}/games/${s}">${esc(u.rules)} · ${esc(name)} ›</a></p>`;
  }).join('')}
<h2>${esc(G.etiquetteH)}</h2><ul class="tips">${G.etiquette.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<h2 id="faq">FAQ</h2><div class="faq">${G.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
</article></div>`;
  return {
    path,
    html: shell(l, {
      path, title: `${u.guideH}${SUFFIX[l]}`, desc: G.desc, body,
      jsonld: [crumbLd(items), { '@context': 'https://schema.org', '@type': 'Article', headline: u.guideH, description: G.desc, inLanguage: LANGS[l].html, image: '/img/nolda/banner-community.webp', url: path, datePublished: '2026-12-04', dateModified: '%%LASTMOD%%', author: { '@type': 'Organization', '@id': '/#organization', name: 'NOLDA' }, publisher: { '@id': '/#organization' } }, { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: G.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
    }),
  };
}

function about(l) {
  const u = UI[l];
  const path = `/${l}/about`;
  const o = SITE.operator;
  const body = `<section class="wrap"><div class="pagehero" style="background-image:url('/img/nolda/hero-desktop.webp')"><h1>${esc(u.aboutH)}</h1><p>${esc(u.tagline)}</p></div></section>
<div class="wrap mid"><article class="doc article">${ABOUT[l].map((p) => `<p>${esc(p)}</p>`).join('')}
<h2>${esc(u.foot)}</h2><p>${esc(o.company)} (Blank Inc.) · ${esc(o.ceo)}<br>${esc(o.address)}, Seoul, Republic of Korea<br><a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a></p>
<p><a href="/" hreflang="ko">${esc(u.koSite)} ›</a></p></article></div>`;
  return { path, html: shell(l, { path, title: `${u.aboutH}${SUFFIX[l]}`, desc: ABOUT[l][0], body, pageType: 'AboutPage', jsonld: [crumbLd([[`/${l}/`, u.crumbHome], [path, u.aboutH]])] }) };
}

const LIST_T = {
  en: [['Games', 'Korean party and drinking games, random tools and solo challenges — rules in English.'], ['Random tools', 'Ladder, roulette, spin the bottle and hot-potato bomb. No words needed.'], ['Solo games', 'One-minute brain and reflex challenges with a score to beat.']],
  zh: [['全部游戏', '韩国派对·酒桌游戏、随机工具和单人挑战，规则用中文说明。'], ['随机工具', '爬梯子、转盘、转瓶子、传炸弹，不需要语言。'], ['单人游戏', '一分钟的反应和脑力挑战，刷新自己的纪录。']],
  ja: [['ゲーム一覧', '韓国のパーティー・飲み会ゲーム、ランダムツール、ひとり用チャレンジ。ルールは日本語で。'], ['ランダムツール', 'あみだくじ、ルーレット、瓶回し、爆弾回し。言葉はいりません。'], ['ひとり遊び', '1分で終わる反射神経・脳トレのチャレンジ。']],
};
export function i18nPages() {
  const out = [];
  for (const l of FOREIGN) {
    out.push(home(l), guide(l), about(l));
    out.push(listPage(l, 'all', '/games', ...LIST_T[l][0]), listPage(l, 'tools', '/tools', ...LIST_T[l][1]), listPage(l, 'solo', '/solo', ...LIST_T[l][2]));
    for (const s of Object.keys(GAMES_I18N)) out.push(gamePage(l, s));
  }
  return out;
}
export const i18nIndexable = () => FOREIGN.flatMap((l) => [`/${l}/`, `/${l}/games`, `/${l}/korean-drinking-games`, `/${l}/tools`, `/${l}/solo`, `/${l}/about`, ...Object.keys(GAMES_I18N).map((s) => `/${l}/games/${s}`)]);
