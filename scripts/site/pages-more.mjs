// 놀다 2부 페이지: 대상별 모음, 혼자 놀기, 회원(로그인·내 정보·랭킹·등급), 커뮤니티, 새 진행 화면
import { esc, icon, sitePage, appPage } from './layout.mjs';
import { SITE } from '../../site.config.mjs';
import { GAMES, CATS, AUD, bySlug, catLabel } from '../../content/catalog.mjs';
import { LEVELS, RULES, BADGES, BOARDS, SOLO, MISSIONS } from '../../content/levels.mjs';
import { BOMB_TOPICS, FIVE_SEC, SIMON_CMDS, GATHER_CONDS, PITCH_WORDS, SECRET_MISSIONS, TREASURE, PROVERBS, PROVERB_PACKS, CAPITALS, CAPITAL_PACKS, EMOJI_QUIZ, EMOJI_PACKS } from '../../content/data-2027.mjs';
import { OX_BANK, RIDDLES, BINGO_PROMPTS, FOUR_WORDS, KING_ORDERS, DUO_SYNC } from '../../content/more-data.mjs';
import { CHOSUNG_BANK, CHOSUNG_TOPICS } from '../../src/content/chosung-bank.js';
import { GESTURE_BANK, GESTURE_LEVELS } from '../../src/content/gesture-bank.js';
import { LIAR_WORDS } from '../../src/content/liar-bank.js';
import { gcard, crumbs, crumbLd, faqLd, faqHtml, itemListLd, howtoLd, webAppLd } from './parts.mjs';
import { gamePath } from '../../content/canon.mjs';
import { linkCards } from './pages-seo.mjs';

const H1 = 'font-size:clamp(30px,7vw,44px)';
const audGames = (id) => GAMES.filter((g) => g.aud.includes(id));

// ───────── 누구랑 놀아요? ─────────
const AUD_PAGE = {
  big: {
    title: '단체·행사 게임 — 워크숍·수련회·송년회 레크리에이션',
    lead: '사람이 많을수록 규칙은 단순해야 해요. 한 화면으로 전원이 참여하고, 5분 안에 승부가 나는 게임만 모았어요.',
    flow: [['몸 풀기', '가위바위보 왕으로 전원을 일으켜 세워요.', 'rps-king'], ['서로 알기', '사람 빙고로 돌아다니며 말을 트게 해요.', 'people-bingo'], ['팀 대결', 'OX 퀴즈와 이구동성으로 조별 점수를 겨뤄요.', 'ox-quiz'], ['마무리', '행운 번호 추첨으로 끝까지 자리를 지키게 해요.', 'lucky-draw']],
    faq: [['50명이 넘는 행사에서는 어떤 게임이 좋나요?', '화면 하나로 전원이 동시에 참여하는 가위바위보 왕, OX 퀴즈, 행운 번호 추첨이 가장 무난해요. 조별 게임은 조당 4~6명으로 나눠 이구동성이나 스피드 퀴즈를 하면 돼요.'], ['진행자가 처음인데 괜찮을까요?', '놀다 화면이 문제와 정답, 타이머를 띄워 주니 읽기만 하면 돼요. 시작 전에 규칙을 한 문장으로 말하고 연습 한 판을 하면 훨씬 매끄러워요.'], ['준비물이 필요한가요?', '대부분 휴대폰이나 노트북 한 대와 큰 화면이면 충분해요. 사람 빙고는 각자 폰을, 행운 번호 추첨은 번호표만 준비하면 돼요.']],
  },
  crew: {
    title: '친구·소모임 게임 — 술자리·MT·동아리 모임 게임 모음',
    lead: '서너 명부터 열 명 남짓, 서로 얼굴이 보이는 자리에 맞는 게임이에요. 가볍게 시작해서 추리 게임으로 넘어가면 시간이 금방 가요.',
    flow: [['가볍게 시작', '밸런스게임이나 이미지 게임으로 입을 풀어요.', 'balance'], ['머리 쓰기', '라이어 게임이나 마피아로 한 판 길게.', 'liar'], ['텐션 올리기', '고요 속의 외침, 이마 퀴즈로 크게 웃어요.', 'silent-shout'], ['벌칙', '진 사람은 벌칙 룰렛. 패스권도 있어요.', null]],
    faq: [['처음 만난 사람이 섞여 있으면요?', '진실 둘 거짓 하나, 첫 만남 질문처럼 서로를 알게 되는 게임으로 시작하고, 지목이나 폭로가 있는 게임은 뒤로 미루세요.'], ['술을 안 마시는 사람이 있어도 되나요?', '놀다의 벌칙은 기본이 술 없는 미션이에요. 술 벌칙이 나와도 늘 술 없는 대안이 함께 나와요.'], ['준비물 없이 바로 할 수 있는 게임은요?', '아파트 게임, 딸기 게임, 바니바니, 눈치 게임, 제로 게임은 말과 손만 있으면 돼요.']],
  },
  duo: {
    title: '커플·가족 게임 — 둘이서, 아이와, 명절에 하기 좋은 게임',
    lead: '둘이서 마주 앉았을 때, 부모님과 아이가 함께 있을 때 하기 좋은 게임이에요. 이기고 지는 것보다 이야기가 남는 게임 위주로 골랐어요.',
    flow: [['통하는지 보기', '텔레파시 테스트로 열 문제.', 'duo-sync'], ['서로 알기', '너 나 알아? 또는 가족 대화 카드.', 'know-me'], ['같이 웃기', '넌센스 퀴즈, 빙고, 윷놀이로 마무리.', 'riddle']],
    faq: [['둘이서 할 수 있는 게임은 무엇이 있나요?', '텔레파시 테스트, 너 나 알아?, 커플 문답, 밸런스게임, 이마 퀴즈, 스무고개, 끝말잇기를 둘이서 할 수 있어요.'], ['아이와 함께 하기 좋은 게임은요?', '넌센스·수수께끼, 빙고, 카드 짝 맞추기, 두더지 잡기, 몸짓 스피드 퀴즈(키즈 난이도)가 초등학생과 하기 좋아요. 가족 모드를 켜면 순한 내용만 나와요.'], ['명절에 온 가족이 할 만한 게임은요?', '윷놀이, 빙고, OX 퀴즈, 몸짓 스피드 퀴즈가 세대 상관없이 잘 돼요. 식사 뒤에는 가족 대화 카드를 몇 장 꺼내 보세요.']],
  },
  solo: {
    title: '혼자 하는 게임 — 반응속도·기억력·암산 기록 도전',
    lead: '기다리는 5분, 자기 전 5분에 하기 좋은 게임이에요. 한 판이 1분 안팎이고, 로그인하면 내 기록이 랭킹에 올라가요.',
    flow: [['손 풀기', '반응속도 테스트로 오늘 컨디션 확인.', 'reaction'], ['집중하기', '1부터 25까지, 카드 짝 맞추기.', 'order25'], ['기록 깨기', '랭킹에서 내 위 사람 한 명만 넘어 봐요.', null]],
    faq: [['가입하지 않아도 할 수 있나요?', '네. 가입하지 않으면 기록이 이 기기에만 남고, 로그인하면 랭킹에 오르고 포인트와 뱃지를 받아요.'], ['친구와 같이 할 수도 있나요?', '폰을 돌려 가며 한 번씩 하고 기록을 비교하면 돼요. 10초 맞추기와 반응속도 테스트는 내기 게임으로도 많이 써요.']],
  },
};
const AUD_LINKS = {
  big: ['/players/20', '/players/50', '/guide/group-recreation-games', '/list/ox-quiz-questions'],
  crew: ['/players/5', '/players/8', '/guide/drinking-games-list', '/list/liar-game-words'],
  duo: ['/players/2', '/players/4', '/guide/couple-games', '/list/couple-questions'],
  solo: ['/guide/solo-games', '/list/chosung-quiz', '/list/nonsense-quiz'],
};
function audPages() {
  return AUD.map((a) => {
    const meta = AUD_PAGE[a.id];
    const list = audGames(a.id);
    const items = [['/', '홈'], ['/games', '게임 찾기'], [`/for/${a.id}`, a.label]];
    const faq = meta.faq.map(([q, an]) => ({ q, a: an }));
    const byCat = CATS.map((c) => {
      const gs = list.filter((g) => g.cat === c.id).sort((x, y) => y.pop - x.pop);
      return gs.length ? `<h2 class="cat-h">${esc(c.label)} <small>${gs.length}가지</small></h2><div class="gcards">${gs.map((g) => gcard(g)).join('')}</div>` : '';
    }).join('');
    const body = `<div class="wrap">${crumbs(items)}
  <header class="aud-hero"><span class="eyebrow">${esc(a.people)}</span><h1 class="display" style="${H1}">${esc(a.label)} 게임</h1><p class="lead">${esc(meta.lead)}</p>
    <nav class="aud-tabs">${AUD.map((x) => `<a href="/for/${x.id}"${x.id === a.id ? ' aria-current="page"' : ''}>${esc(x.label)}</a>`).join('')}</nav></header>
  <section class="flow"><h2>이 순서로 해 보세요</h2><ol>${meta.flow.map(([t, d, slug], i) => `<li><span>${i + 1}</span><b>${esc(t)}</b><p>${esc(d)}</p>${slug ? `<a class="btn sm" href="${gamePath(slug)}">${esc(bySlug[slug].name)} ›</a>` : a.id === 'solo' ? '<a class="btn sm" href="/rank?kind=game">게임별 순위 ›</a>' : '<a class="btn sm" href="/penalty">벌칙 룰렛 ›</a>'}</li>`).join('')}</ol></section>
  <p class="result-count">${esc(a.label)} 게임 ${list.length}가지</p>
  ${byCat}
  <article class="doc" style="max-width:820px">${faqHtml(faq)}<h2>함께 보면 좋은 글</h2>${linkCards(AUD_LINKS[a.id])}</article>
</div>`;
    return {
      path: `/for/${a.id}`,
      html: sitePage({ path: `/for/${a.id}`, title: meta.title, desc: `${meta.lead} 놀다의 ${a.label} 게임 ${list.length}가지.`, body, active: 'games', app: 'for', jsonld: [crumbLd(items), faqLd(faq), itemListLd(`${a.label} 게임`, list.map((g) => [g.name, gamePath(g.slug)]))], pageType: 'CollectionPage' }),
    };
  });
}
export const audTiles = () =>
  `<div class="aud-tiles">${AUD.map((a) => `<a class="aud-tile ${a.id}" href="/for/${a.id}">${icon(a.icon)}<b>${esc(a.label)}</b><span>${esc(a.desc)}</span><em>${audGames(a.id).length}가지 ›</em></a>`).join('')}</div>`;

// ───────── 혼자 놀기 ─────────
const soloGames = () => SOLO.map((s) => bySlug[s.id]);
function soloIndex() {
  const items = [['/', '홈'], ['/solo', '혼자 놀기']];
  const body = `<div class="wrap">${crumbs(items)}
  <div class="sec-h" style="margin-top:12px"><div><h1 class="display" style="${H1}">혼자 놀기</h1><p>한 판에 1분. 반응속도, 기억력, 암산… 내 기록을 재고 순위에 도전해요. 가입하지 않아도 할 수 있고, 로그인하면 기록이 랭킹에 올라가요.</p></div><a class="more" href="/rank?kind=game">게임별 순위 ›</a></div>
  <div class="solo-cards">${soloGames().map((g) => `<a class="solo-card" href="/solo/${g.slug}" data-solo="${g.slug}"><span class="code">${g.code}</span><h3>${esc(g.name)}</h3><p>${esc(g.oneLine)}</p><span class="solo-meta"><span>내 기록 <b>-</b></span><span>1위 <b>-</b></span></span></a>`).join('')}</div>
  <div class="join-band" style="margin-top:22px"><div><b>오늘의 밸런스</b><p>매일 바뀌는 질문 하나. 고르면 다른 사람들의 선택이 보여요.</p></div><div class="btn-row"><a class="btn coral" href="/#today">오늘 질문 보기</a><a class="btn" href="/for/solo">혼자 하는 게임 안내</a></div></div>
</div>`;
  return { path: '/solo', html: sitePage({ path: '/solo', title: '혼자 놀기 — 반응속도 테스트·기억력 게임·암산 기록 도전', desc: '반응속도 테스트, 1부터 25까지, 카드 짝 맞추기, 10초 맞추기, 숫자 야구까지. 혼자서 1분이면 하는 게임 11가지와 전체 랭킹.', body, active: 'solo', app: 'solo-index', jsonld: [crumbLd(items), { '@context': 'https://schema.org', '@type': 'ItemList', name: '혼자 하는 게임', itemListElement: soloGames().map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.name, url: `/solo/${g.slug}` })) }] }) };
}
function soloPage(g) {
  const items = [['/', '홈'], ['/solo', '혼자 놀기'], [`/solo/${g.slug}`, g.name]];
  const data = g.slug === 'chosung-solo' ? { topics: CHOSUNG_TOPICS, bank: CHOSUNG_BANK.map((c) => [c.t, c.a]) } : null;
  const body = `<div class="wrap mid">${crumbs(items)}</div>
<div class="app-wrap" style="padding-top:8px">
  <div class="tool-h"><div><h1>${esc(g.name)}</h1><p>${esc(g.oneLine)}</p></div></div>
  <div id="solo" data-game="${g.slug}"><p class="muted">불러오는 중이에요…</p></div>
  <section class="panel" style="margin-top:14px"><div class="panel-h"><h2>순위</h2><a href="/rank?kind=game&game=${g.slug}">전체 보기 ›</a></div><div id="solo-board"><p class="muted">불러오는 중이에요…</p></div></section>
</div>
<div class="wrap mid"><article class="doc">
  <div class="answer"><b>짧게 답하면</b><p>${esc(g.short)}</p></div>
  <h2>하는 법</h2><ol class="howto">${g.steps.map((s, i) => `<li data-n="${i + 1}">${esc(s)}</li>`).join('')}</ol>
  <h2>기록을 올리는 요령</h2><ul class="tips">${g.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
  ${g.variants && g.variants.length ? `<h2>이렇게도 즐겨요</h2><ul class="variants">${g.variants.map((v) => `<li><b>${esc(v.t)}</b><span>${esc(v.d)}</span></li>`).join('')}</ul>` : ''}
  ${faqHtml(g.faq)}
  <p><a href="/games/${g.slug}">${esc(g.name)} 후기 보기 ›</a></p>
  <h2>다른 혼자 하는 게임</h2><div class="gcards">${soloGames().filter((x) => x.slug !== g.slug).slice(0, 6).map((x) => `<a class="gcard" href="/solo/${x.slug}"><span class="gtop"><span class="code">${x.code}</span></span><h3>${esc(x.name)}</h3><p>${esc(x.oneLine)}</p></a>`).join('')}</div>
</article></div>`;
  return { path: `/solo/${g.slug}`, html: sitePage({ path: `/solo/${g.slug}`, title: `${g.name} — 설치 없이 바로 하기, 전체 순위`, desc: g.short, body, active: 'solo', app: 'solo', data, jsonld: [crumbLd(items), webAppLd(g.name, g.short, `/solo/${g.slug}`, 'GameApplication'), howtoLd(`${g.name} 하는 법`, g.short, g.steps), faqLd(g.faq)] }) };
}

// ───────── 회원 ─────────
const authShell = (path, title, app) => ({
  path,
  html: sitePage({ path, title, desc: title, active: 'me', app, noindex: true, body: `<div class="wrap narrow"><div class="auth-box" id="auth" data-email="${esc(SITE.email)}"><p class="muted">불러오는 중이에요…</p></div></div>` }),
});
function memberPages() {
  const me = { path: '/me', html: sitePage({ path: '/me', title: '내 정보', desc: '내 등급, 포인트, 뱃지, 기록', active: 'me', app: 'me', noindex: true, data: { games: GAMES.map((g) => ({ s: g.slug, n: g.name })) }, body: `<div class="wrap narrow me-wrap" id="me"><p class="muted" style="padding:40px 0">불러오는 중이에요…</p></div><div class="wrap narrow" id="me-extra" style="display:grid;gap:12px;margin-top:12px"></div>` }) };
  const rankItems = [['/', '홈'], ['/rank', '랭킹']];
  const rank = {
    path: '/rank',
    html: sitePage({
      path: '/rank', title: '랭킹 — 이번 주 포인트 순위와 게임별 기록', desc: '놀다 회원들의 이번 주 포인트 순위, 전체 순위, 반응속도·기억력 게임 등 게임별 최고 기록 순위.', active: 'rank', app: 'rank', jsonld: [crumbLd(rankItems)],
      body: `<div class="wrap narrow">${crumbs(rankItems)}<div class="sec-h" style="margin-top:12px"><div><h1 class="display" style="${H1}">랭킹</h1><p>출석하고, 게임하고, 글을 쓰면 포인트가 쌓여요. 순위는 재미로만 겨뤄요. 상금이나 상품은 없어요.</p></div><a class="more" href="/level">포인트 받는 법 ›</a></div><div id="rank"><p class="muted">불러오는 중이에요…</p></div></div>`,
    }),
  };
  return [authShell('/login', '로그인', 'login'), authShell('/join', '회원가입', 'join'), authShell('/reset', '비밀번호 다시 정하기', 'reset'), me, rank, levelPage()];
}

function levelPage() {
  const items = [['/', '홈'], ['/level', '등급·포인트·뱃지']];
  const groups = [...new Set(BADGES.map((b) => b.group))];
  const order = ['attend', 'streak7', 'play', 'solo', 'best', 'vote', 'mission', 'mission_all', 'post', 'comment', 'liked', 'join'];
  const faq = [
    { q: '포인트로 무엇을 할 수 있나요?', a: '포인트는 등급과 순위를 정하는 데만 쓰여요. 돈이나 상품으로 바꿀 수 없고, 다른 사람에게 줄 수도 없어요.' },
    { q: '포인트가 줄어들기도 하나요?', a: '활동으로 받은 포인트는 줄지 않아요. 다만 기록을 조작하거나 도배로 받은 포인트는 운영자가 확인해 되돌릴 수 있어요.' },
    { q: '주간 순위는 언제 새로 시작하나요?', a: '매주 월요일 0시(한국 시간)에 새로 시작해요. 전체 순위는 가입한 뒤로 모은 포인트로 정해요.' },
    { q: '탈퇴하면 포인트는 어떻게 되나요?', a: '탈퇴하면 포인트, 등급, 뱃지, 기록이 모두 지워지고 되살릴 수 없어요.' },
  ];
  const body = `<div class="wrap mid">${crumbs(items)}
<article class="doc">
  <header class="ghead"><h1>등급·포인트·뱃지</h1><p class="one">놀수록 쌓이고, 쌓일수록 올라가요. 놀다에서 포인트를 받는 방법과 등급, 뱃지를 한 번에 정리했어요.</p></header>
  <div class="rank-me" id="lv-me" style="margin:14px 0"><span>로그인하면 내 등급이 여기에 나와요.</span><a class="btn sm coral" href="/login?next=/level">로그인</a></div>
  <div class="answer"><b>짧게 답하면</b><p>로그인한 채로 출석하고, 게임을 하고, 기록을 남기고, 커뮤니티에 글을 쓰면 포인트를 받아요. 누적 포인트에 따라 ‘구경꾼’부터 ‘전설의 놀이꾼’까지 여덟 등급이 있고, 특정 활동을 달성하면 뱃지 ${BADGES.length}개를 모을 수 있어요. 포인트는 돈이나 상품과 관계가 없어요.</p></div>

  <h2 id="points">포인트 받는 법</h2>
  <div class="tbl"><table><thead><tr><th>활동</th><th>포인트</th><th>하루 한도</th><th>조건</th></tr></thead><tbody>
  ${order.map((k) => `<tr><td>${esc(RULES[k].label)}</td><td><b>+${RULES[k].pts}P</b></td><td>${RULES[k].cap ? `${RULES[k].cap}번` : '-'}</td><td>${esc(RULES[k].how)}</td></tr>`).join('')}
  <tr><td>뱃지 받기</td><td><b>+10~200P</b></td><td>-</td><td>뱃지를 처음 받을 때 한 번</td></tr>
  </tbody></table></div>
  <p>하루 한도를 넘겨도 게임과 글쓰기는 계속할 수 있어요. 포인트만 더 쌓이지 않아요.</p>

  <h2 id="mission">오늘의 미션</h2>
  <p>매일 미션 세 개가 나와요. 첫 번째는 늘 출석이고, 나머지 둘은 날마다 바뀌어요. 하나를 끝낼 때마다 ${RULES.mission.pts}P, 세 개를 모두 끝내면 ${RULES.mission_all.pts}P를 더 받아요.</p>
  <ul class="tips">${Object.values(MISSIONS).map((m) => `<li>${esc(m.label)}</li>`).join('')}</ul>

  <h2 id="levels">등급 여덟 단계</h2>
  <ol class="lv-list">${LEVELS.map((l) => `<li data-lv="${l.lv}"><span class="lvtag lv${l.lv}">Lv.${l.lv}</span><b>${esc(l.name)}</b><span>${esc(l.desc)}</span><em>${l.min.toLocaleString()}P부터</em></li>`).join('')}</ol>

  <h2 id="badges">뱃지 ${BADGES.length}개</h2>
  ${groups.map((g) => `<h3>${esc(g)}</h3><ul class="badge-list">${BADGES.filter((b) => b.group === g).map((b) => `<li><span class="badge t${b.tier}">${icon(b.icon)}</span><span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></span><em>+${b.pts}P</em></li>`).join('')}</ul>`).join('')}

  <h2 id="fair">공정하게 겨루기 위한 약속</h2>
  <ul class="tips"><li>혼자 하는 게임의 기록은 사람이 낼 수 없는 값이면 저장되지 않아요.</li><li>프로그램으로 조작한 기록이나 도배로 받은 포인트는 운영자가 지울 수 있어요.</li><li>순위는 재미로 겨루는 것이고, 순위에 따른 상금·상품은 없어요.</li></ul>
  ${faqHtml(faq)}
</article></div>`;
  return { path: '/level', html: sitePage({ path: '/level', title: '등급·포인트·뱃지 안내', desc: `놀다에서 포인트를 받는 방법, 여덟 단계 등급, 뱃지 ${BADGES.length}개, 오늘의 미션과 랭킹 기준을 정리했어요.`, body, active: 'rank', app: 'level', jsonld: [crumbLd(items), faqLd(faq)] }) };
}

// ───────── 커뮤니티 ─────────
const gameOptions = () => GAMES.map((g) => [g.slug, g.name]);
function communityPages() {
  const items = [['/', '홈'], ['/community', '커뮤니티']];
  const list = {
    path: '/community',
    html: sitePage({
      path: '/community', title: '커뮤니티 — 모임·게임 이야기', desc: '게임 후기와 추천, 우리 모임만의 규칙과 벌칙, MT·회식 준비 팁을 나누는 놀다 커뮤니티.', active: 'community', app: 'community', data: { games: gameOptions() }, jsonld: [crumbLd(items)],
      body: `<div class="wrap mid">${crumbs(items)}<div class="sec-h" style="margin-top:12px"><div><h1 class="display" style="${H1}">커뮤니티</h1></div></div>
<div id="com"><p class="muted">불러오는 중이에요…</p></div>
<section class="com-rules"><h2>커뮤니티 약속</h2><ul><li><b>서로 존중하기</b><span>욕설, 비방, 차별하는 말은 가려져요.</span></li><li><b>연락처 올리지 않기</b><span>전화번호·이메일·메신저 아이디는 올릴 수 없어요.</span></li><li><b>과음 부추기지 않기</b><span>원샷 강요, 위험한 벌칙 자랑은 삼가 주세요.</span></li><li><b>신고는 가볍게, 판단은 신중하게</b><span>여러 명이 신고한 글은 운영자가 볼 때까지 가려져요.</span></li></ul><p class="hint">게시판은 ${BOARDS.map((b) => b.name).join(', ')}로 나뉘어 있어요. 글을 쓰면 포인트를 받아요. <a href="/level#points">포인트 안내 ›</a></p></section></div>`,
    }),
  };
  const write = { path: '/community/write', html: sitePage({ path: '/community/write', title: '글쓰기', desc: '커뮤니티 글쓰기', active: 'community', app: 'com-write', noindex: true, data: { games: gameOptions() }, body: `<div class="wrap narrow"><div class="write-box" id="com-write"><p class="muted">불러오는 중이에요…</p></div></div>` }) };
  const post = { path: '/community/post', html: sitePage({ path: '/community/post', title: '커뮤니티', desc: '놀다 커뮤니티 글', active: 'community', app: 'com-post', noindex: true, data: { games: gameOptions() }, body: `<div class="wrap narrow"><div id="com-post" class="post-wrap"><p class="muted" style="padding:40px 0">불러오는 중이에요…</p></div></div>` }) };
  return [list, write, post];
}

// ───────── 새 진행 화면(/go) ─────────
function goMore() {
  const out = [];
  const helper = (slug, app, data = {}) => {
    const g = bySlug[slug];
    out.push({ path: `/go/${slug}`, html: appPage({ path: `/go/${slug}`, title: g.name, desc: g.short, back: `/games/${slug}`, app, body: '<div id="player"><p class="muted">불러오는 중이에요…</p></div>', data: { slug, ...data } }) });
  };
  const words = { levels: GESTURE_LEVELS, bank: GESTURE_BANK.map((w) => [w.lv, w.w]) };
  helper('speed-quiz', 'speed-quiz', words);
  helper('forehead', 'forehead', words);
  helper('four-shout', 'four-shout', { words: FOUR_WORDS });
  helper('rps-king', 'rps-king');
  helper('bingo', 'bingo');
  helper('people-bingo', 'people-bingo', { prompts: BINGO_PROMPTS });
  helper('ox-quiz', 'qa', { kind: 'ox', items: OX_BANK });
  helper('riddle', 'qa', { kind: 'riddle', items: RIDDLES });
  helper('king', 'king', { orders: KING_ORDERS });
  helper('duo-sync', 'duo-sync', { items: DUO_SYNC });
  helper('draw-quiz', 'draw-quiz', { words: LIAR_WORDS.map((w) => w.word) });
  // 2027.01
  for (const s of ['updown', 'cham', 'highlow', 'blue-white', 'omok', 'connect4', 'tictactoe', 'duel', 'tap-war']) helper(s, s);
  helper('topic-bomb', 'topic-bomb', { topics: BOMB_TOPICS });
  helper('five-sec', 'five-sec', { topics: FIVE_SEC });
  helper('simon-says', 'simon-says', { cmds: SIMON_CMDS });
  helper('gather', 'gather', { conds: GATHER_CONDS });
  helper('pitch', 'pitch', { words: PITCH_WORDS });
  helper('secret-mission', 'secret-mission', { missions: SECRET_MISSIONS });
  helper('treasure', 'treasure', { items: TREASURE });
  helper('proverb', 'pack-quiz', { items: PROVERBS, packs: PROVERB_PACKS, tail: '…', hint: '한 사람이 앞부분을 읽으면 먼저 손 든 사람이 뒷부분을 말해요.' });
  helper('capital', 'pack-quiz', { items: CAPITALS, packs: CAPITAL_PACKS, hint: '진행자가 문제를 읽고, 먼저 손 든 사람이 답해요.' });
  helper('emoji-quiz', 'pack-quiz', { items: EMOJI_QUIZ, packs: EMOJI_PACKS, big: true, hint: '이모지를 보고 무엇을 뜻하는지 먼저 외쳐요. 큰 화면에 띄우면 더 좋아요.' });
  return out;
}

export function morePages() {
  return [...audPages(), soloIndex(), ...soloGames().map(soloPage), ...memberPages(), ...communityPages(), ...goMore()];
}
export const moreIndexable = () => [...AUD.map((a) => `/for/${a.id}`), '/solo', ...SOLO.map((s) => `/solo/${s.id}`), '/rank', '/level', '/community'];
export { catLabel };
