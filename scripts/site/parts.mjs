// 여러 페이지가 같이 쓰는 조각(서버의 공간 페이지도 씀)
import { esc, icon } from './layout.mjs';
import { KIND_LABEL, catLabel } from '../../content/catalog.mjs';

export const gimg = (slug) => `/img/nolda/g/${slug}.webp`;
export function gcard(g, extra = '') {
  const rel = g.rel.join(' ');
  return `<a class="gcard" href="/games/${g.slug}" data-slug="${g.slug}" data-cat="${g.cat}" data-min="${g.min}" data-max="${g.max}" data-rel="${rel}" data-mood="${g.mood}" data-kind="${g.play.kind}" data-room="${g.room ? 1 : 0}" data-drink="${g.drink ? 1 : 0}" data-quiet="${g.noise === 'quiet' ? 1 : 0}" data-aud="${(g.aud || []).join(' ')}"${extra}>
  <img class="gimg" src="${gimg(g.slug)}" alt="" width="88" height="88" loading="lazy" decoding="async">
  <span class="gbody">
  <span class="gtop"><span class="code">${g.code}</span>${esc(catLabel(g.cat))}</span>
  <h3>${esc(g.name)}</h3>
  <p>${esc(g.oneLine)}</p>
  <span class="gmeta"><span class="pill">${g.min === g.max ? `${g.min}명` : `${g.min}~${g.max}명`}</span><span class="pill">${esc(g.time)}</span>${g.room ? '<span class="pill coral">각자 폰 버전</span>' : `<span class="pill">${esc(KIND_LABEL[g.play.kind])}</span>`}</span>
  </span>
</a>`;
}
export const people = (g) => (g.min === g.max ? `${g.min}명` : `${g.min}~${g.max}명`);
export const crumbs = (items) =>
  `<nav class="crumbs" aria-label="현재 위치">${items.map(([href, label], i) => (i < items.length - 1 ? `<a href="${href}">${esc(label)}</a><span>›</span>` : `<span aria-current="page">${esc(label)}</span>`)).join('')}</nav>`;
export const crumbLd = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([href, label], i) => ({ '@type': 'ListItem', position: i + 1, name: label, item: href })),
});
export const faqLd = (faq) =>
  faq && faq.length
    ? { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }
    : null;
export const faqHtml = (faq) =>
  faq && faq.length ? `<h2 id="faq">자주 묻는 것</h2><div class="faq">${faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>` : '';

export const TOOL_TILES = [
  ['/tools/ladder', '사다리', 'ladder'],
  ['/tools/roulette', '룰렛', 'wheel'],
  ['/tools/pick', '제비·폭탄', 'ticket'],
  ['/tools/finger', '손가락 뽑기', 'finger'],
  ['/tools/bottle', '병 돌리기', 'bottle'],
  ['/tools/team', '팀 나누기', 'team'],
  ['/tools/order', '순서 정하기', 'order'],
  ['/penalty', '벌칙 룰렛', 'bolt'],
];
export const tiles = () => `<div class="tiles">${TOOL_TILES.map(([h, l, ic], i) => `<a class="tile${i === 7 ? ' dark' : ''}" href="${h}">${icon(ic)}<span>${l}</span></a>`).join('')}</div>`;

export const RULES5 = [
  ['누구든 패스할 수 있다', '모든 벌칙에 패스권이 붙어요.'],
  ['술은 선택이다', '술 벌칙 옆에는 늘 술 없는 벌칙.'],
  ['몸은 건드리지 않는다', '신체 접촉 벌칙은 넣지 않았어요.'],
  ['사생활은 본인이 꺼낼 때만', '외모·연애·가족 캐묻기는 순한맛에 없어요.'],
  ['미성년자에게 술자리 모드는 없다', '성인 확인 뒤에만 열려요.'],
];
export const rules5 = () => `<ol class="rules5">${RULES5.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('')}</ol>`;

