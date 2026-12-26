// 검색으로 들어오는 분들이 많이 찾는 글: 질문·제시어 모음(/list), 인원별 게임(/players)
import { esc, sitePage, ogImage } from './layout.mjs';
import { GAMES, CATS, bySlug } from '../../content/catalog.mjs';
import { GUIDES } from '../../content/guides.mjs';
import { COLLECTIONS, colBySlug, countOf, colOfGame } from '../../content/collections.mjs';
import { PLAYERS } from '../../content/players.mjs';
import { gamePath } from '../../content/canon.mjs';
import { crumbs, crumbLd, faqLd, faqHtml, gcard, gameTable, itemListLd, howtoLd } from './parts.mjs';

const H1 = 'font-size:clamp(30px,7vw,44px)';
const num = (n) => n.toLocaleString('ko-KR');
const guideBy = Object.fromEntries(GUIDES.map((g) => [g.slug, g]));
const articleLd = (path, title, desc, published, extra = {}) => ({ '@context': 'https://schema.org', '@type': 'Article', headline: title, description: desc, image: ogImage(path), url: path, mainEntityOfPage: path, datePublished: published, dateModified: '%%LASTMOD%%', inLanguage: 'ko', author: { '@type': 'Organization', '@id': '/#organization', name: '놀다 NOLDA', url: '/about' }, publisher: { '@id': '/#organization' }, ...extra });

// 주소 → 짧은 이름(관련 글 링크에 쓴다)
export function labelOf(href) {
  const [, kind, id] = href.split('/');
  if (kind === 'guide' && guideBy[id]) return [guideBy[id].title.split(' — ')[0], guideBy[id].title.split(' — ')[1] || ''];
  if (kind === 'list' && colBySlug[id]) return [colBySlug[id].name, `${num(countOf(colBySlug[id]))}${colBySlug[id].unit} 바로 보기`];
  if (kind === 'players' && id) { const p = PLAYERS.find((x) => x.n === Number(id)); return [`${p.label} 할 수 있는 게임`, '인원에 맞는 게임과 순서']; }
  return { '/players': ['인원별 게임 추천', '2명부터 100명까지'], '/list': ['질문·제시어 모음', '바로 읽어 주는 질문과 문제'], '/tools/finger': ['손가락 터치 뽑기', '3초 만에 한 명 뽑기'], '/planner': ['모임 플래너', '인원과 시간만 고르면 진행표 완성'], '/book': ['단체 행사 예약', '게임 구성과 진행 상담'], '/for/duo': ['커플·가족 게임', '둘에서 여섯 명까지'], '/for/crew': ['친구·소모임 게임', '세 명에서 열 명까지'], '/for/big': ['단체·행사 게임', '열 명부터 수백 명까지'] }[href] || [href, ''];
}
export const linkCards = (hrefs) => `<div class="guides">${hrefs.map((h) => { const [t, d] = labelOf(h); return `<a class="guide-link" href="${h}"><b>${esc(t)}</b>${d ? `<span>${esc(d)}</span>` : ''}</a>`; }).join('')}</div>`;

// ───────── 모음 ─────────
const itemHtml = (kind, it, i) => {
  if (kind === 'vs') return `<li><span>${esc(it[0])}</span><i>vs</i><span>${esc(it[1])}</span></li>`;
  if (kind === 'qa') return `<li><span class="q">${esc(it[0])}</span><span class="a">${esc(it[1])}</span></li>`;
  return `<li>${esc(it)}</li>`;
};
function listPage(c) {
  const path = `/list/${c.slug}`;
  const n = countOf(c);
  const g = c.game ? bySlug[c.game] : null;
  const items = [['/', '홈'], ['/list', '질문·제시어 모음'], [path, c.name]];
  const cta = g ? `<a class="btn coral" href="${g.play.href}" data-log="play:${g.slug}">화면으로 바로 하기</a><a class="btn" href="${gamePath(g.slug)}">${esc(g.name)} 규칙</a>` : `<a class="btn coral" href="${c.href}">${esc(c.hrefLabel)}</a>`;
  const guides = GUIDES.filter((x) => c.game && x.sections.some((s) => s.games.includes(c.game))).slice(0, 2).map((x) => `/guide/${x.slug}`);
  const body = `<div class="wrap mid">${crumbs(items)}
<article class="doc article">
<h1>${esc(c.title)}</h1>
<p class="meta">${num(n)}${c.unit} · 고친 날 <time datetime="%%LASTMOD%%">%%LASTMOD%%</time> · 놀다 운영팀</p>
<div class="answer"><b>짧게 답하면</b><p>${esc(c.short)}</p></div>
<div class="cta">${cta}</div>
<nav class="toc${c.sections.length > 8 ? ' many' : ''}" aria-label="목차"><b>목차</b><ol>${c.sections.map((s, i) => `<li><a href="#s${i + 1}">${esc(s.h)} <small>${num(s.items.length)}${c.unit}</small></a></li>`).join('')}<li><a href="#how">진행 방법</a></li><li><a href="#faq">자주 묻는 것</a></li></ol></nav>
${c.kind === 'qa' ? '<p class="qa-tool"><button type="button" class="btn sm" data-hide-answers aria-pressed="false">정답 가리기</button><span class="muted">가린 뒤에는 문제를 누르면 정답이 하나씩 보여요.</span></p>' : ''}
<div class="lists k-${c.kind}">
${c.sections.map((s, i) => `<section><div class="ls-h"><h2 id="s${i + 1}">${esc(s.h)}</h2><button type="button" class="btn sm" data-copy-list>복사</button></div>${s.p ? `<p>${esc(s.p)}</p>` : ''}<ol class="ls ${c.kind}">${s.items.map((it, j) => itemHtml(c.kind, it, j)).join('')}</ol></section>`).join('\n')}
</div>
<h2 id="how">진행 방법</h2>
<ol class="howto">${c.how.map((s, i) => `<li data-n="${i + 1}">${esc(s)}</li>`).join('')}</ol>
${faqHtml(c.faq)}
${g ? `<h2>이 목록으로 하는 게임</h2><div class="inline-games">${gcard(g)}</div>` : ''}
<h2>함께 보면 좋은 글</h2>${linkCards([...c.related.map((r) => `/list/${r}`), ...guides])}
</article></div>`;
  return {
    path,
    html: sitePage({
      path, title: c.title, desc: c.desc, body, active: 'games', app: 'list', ogType: 'article',
      jsonld: [crumbLd(items), articleLd(path, c.title, c.desc, c.updated, { about: g ? { '@type': 'Game', name: g.name, url: gamePath(g.slug) } : undefined }), howtoLd(`${c.name.replace(/ (질문|문제|제시어|문구|명령)? ?모음$/, '')} 진행 방법`, c.short, c.how), faqLd(c.faq)],
    }),
  };
}
function listIndex() {
  const items = [['/', '홈'], ['/list', '질문·제시어 모음']];
  const total = COLLECTIONS.reduce((s, c) => s + countOf(c), 0);
  const lead = `모임에서 바로 읽어 줄 수 있는 질문, 제시어, 퀴즈 문제, 벌칙 ${num(total)}개를 ${COLLECTIONS.length}가지 주제로 정리했어요.`;
  const body = `<div class="wrap mid">${crumbs(items)}
<div class="sec-h" style="margin-top:12px"><div><h1 class="display" style="${H1}">질문·제시어 모음</h1><p>${lead}</p></div></div>
<div class="guides">${COLLECTIONS.map((c) => `<a class="guide-link" href="/list/${c.slug}"><b>${esc(c.name)}</b><span>${esc(c.desc)}</span><em class="cnt">${num(countOf(c))}${c.unit}</em></a>`).join('')}</div></div>`;
  return { path: '/list', html: sitePage({ path: '/list', title: '게임 질문·제시어·문제 모음 — 밸런스게임부터 초성 퀴즈까지', desc: `${lead} 밸런스게임 질문, 라이어 게임 제시어, 넌센스 퀴즈, OX 퀴즈, 벌칙까지.`, body, active: 'games', app: 'list', pageType: 'CollectionPage', jsonld: [crumbLd(items), itemListLd('게임 질문·제시어 모음', COLLECTIONS.map((c) => [c.name, `/list/${c.slug}`]))] }) };
}

// ───────── 인원별 ─────────
const fits = (n) => GAMES.filter((g) => g.cat !== 'M' && g.min <= n && g.max >= n).sort((a, b) => b.pop - a.pop);
export const playerChips = (cur) => `<nav class="nchips" aria-label="인원별 게임">${PLAYERS.map((p) => `<a href="/players/${p.n}"${p.n === cur ? ' aria-current="page"' : ''}>${p.n}명</a>`).join('')}</nav>`;
function playersPage(p) {
  const path = `/players/${p.n}`;
  const items = [['/', '홈'], ['/players', '인원별 게임'], [path, `${p.n}명`]];
  const all = fits(p.n);
  const picks = p.picks.map(([s, why]) => [bySlug[s], why]);
  const body = `<div class="wrap mid">${crumbs(items)}
<article class="doc article">
<h1>${esc(p.title)}</h1>
${playerChips(p.n)}
<div class="answer"><b>짧게 답하면</b><p>${esc(p.short)}</p></div>
${p.intro.map((x) => `<p>${esc(x)}</p>`).join('')}
<h2 id="pick">${p.n}명일 때 추천하는 게임 ${picks.length}가지</h2>
<ol class="picks">${picks.map(([g, why]) => `<li>${gcard(g)}<p>${esc(why)}</p></li>`).join('')}</ol>
<h2 id="tips">${p.n}명 모임을 진행하는 요령</h2>
<ul class="tips">${p.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<h2 id="all">${p.n}명이 할 수 있는 게임 ${all.length}가지</h2>
${CATS.map((c) => { const l = all.filter((g) => g.cat === c.id); return l.length ? `<h3>${esc(c.label)}</h3>${gameTable(l.map((g) => [g, g.oneLine]), '한 줄 설명')}` : ''; }).join('')}
${faqHtml(p.faq)}
<h2>함께 보면 좋은 글</h2>${linkCards(p.links)}
</article></div>`;
  return { path, html: sitePage({ path, title: p.title, desc: p.desc, body, active: 'games', app: 'players', ogType: 'article', jsonld: [crumbLd(items), articleLd(path, p.title, p.desc, '2026-12-26'), itemListLd(`${p.n}명이 할 수 있는 게임`, [...picks.map(([g]) => g), ...all.filter((g) => !p.picks.some(([s]) => s === g.slug))].map((g) => [g.name, gamePath(g.slug)])), faqLd(p.faq)] }) };
}
const PLAYERS_FAQ = [
  { q: '인원이 딱 맞지 않으면 어떻게 고르나요?', a: '가까운 숫자 중 적은 쪽을 보세요. 예를 들어 일곱 명이면 6인 게임을 고르고 한 명이 사회자를 맡으면 돼요.' },
  { q: '모임 도중에 사람이 더 오면요?', a: '밸런스게임, 베스킨라빈스31, OX 퀴즈처럼 중간에 끼어도 되는 게임으로 바꾸세요. 역할을 나눠 가진 마피아나 라이어 게임은 다음 판부터 함께하는 게 좋아요.' },
  { q: '혼자 할 수 있는 게임도 있나요?', a: '반응속도 테스트, 숫자 야구, 카드 짝 맞추기처럼 혼자 기록을 재는 게임이 혼자 놀기에 모여 있어요.' },
];
function playersIndex() {
  const items = [['/', '홈'], ['/players', '인원별 게임']];
  const rows = PLAYERS.map((p) => `<tr><td><a href="/players/${p.n}"><b>${p.n}명</b></a></td><td>${p.picks.slice(0, 3).map(([s]) => `<a href="${gamePath(s)}">${esc(bySlug[s].name)}</a>`).join(', ')}</td><td>${fits(p.n).length}가지</td></tr>`).join('');
  const body = `<div class="wrap mid">${crumbs(items)}
<article class="doc article"><h1>인원별 게임 추천 — 2명부터 100명까지</h1>
${playerChips(0)}
<div class="answer"><b>짧게 답하면</b><p>둘이면 서로의 답을 맞히는 게임, 서너 명이면 차례가 빨리 도는 게임, 다섯에서 여덟 명이면 라이어 게임이나 마피아 같은 추리 게임이 좋아요. 열 명이 넘으면 팀을 나누고, 서른 명이 넘으면 OX 퀴즈처럼 모두가 한 번에 움직이는 게임을 고르세요.</p></div>
<h2>한눈에 보는 인원별 추천</h2>
<div class="tbl"><table><thead><tr><th>인원</th><th>먼저 해 볼 게임</th><th>할 수 있는 게임</th></tr></thead><tbody>${rows}</tbody></table></div>
${faqHtml(PLAYERS_FAQ)}
<h2>함께 보면 좋은 글</h2>${linkCards(['/for/duo', '/for/crew', '/for/big', '/planner'])}
</article></div>`;
  return { path: '/players', html: sitePage({ path: '/players', title: '인원별 게임 추천 — 2인부터 100명 단체까지', desc: '2명, 3명, 4명, 5명, 6명, 10명, 20명, 30명, 100명까지. 모인 인원에 맞는 게임을 이유와 진행 요령까지 묶어 추천해요.', body, active: 'games', app: 'players', pageType: 'CollectionPage', jsonld: [crumbLd(items), itemListLd('인원별 게임 추천', PLAYERS.map((p) => [`${p.n}명 게임`, `/players/${p.n}`])), faqLd(PLAYERS_FAQ)] }) };
}

// 게임 페이지 아래에 붙는 관련 글
export function seeAlso(g) {
  const col = colOfGame(g.slug);
  const gs = GUIDES.filter((x) => x.sections.some((s) => s.games.includes(g.slug))).slice(0, 3).map((x) => `/guide/${x.slug}`);
  const pl = PLAYERS.filter((p) => p.picks.some(([s]) => s === g.slug)).slice(0, 2).map((p) => `/players/${p.n}`);
  return [col ? `/list/${col.slug}` : null, ...gs, ...pl].filter(Boolean);
}

export const seoPages = () => [listIndex(), ...COLLECTIONS.map(listPage), playersIndex(), ...PLAYERS.map(playersPage)];
export const seoIndexable = () => ['/list', ...COLLECTIONS.map((c) => `/list/${c.slug}`), '/players', ...PLAYERS.map((p) => `/players/${p.n}`)];
