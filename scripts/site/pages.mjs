// 놀다 정적 페이지 만들기. build.mjs 가 불러서 public/ 에 HTML을 쓴다.
import { esc, icon, sitePage, appPage, LOGO, WORDMARK, headTags, sprite, VERSION, FONT_TAGS, ogImage } from './layout.mjs';
import { SITE } from '../../site.config.mjs';
import { GAMES, CATS, REL, AUD, KIND_LABEL, ROOM_GAMES, bySlug, catLabel, audLabel } from '../../content/catalog.mjs';
import { morePages, moreIndexable, audTiles } from './pages-more.mjs';
import { noldaPages, noldaIndexable } from './pages-nolda.mjs';
import { i18nPages, i18nIndexable } from './pages-i18n.mjs';
import { seoPages, seoIndexable, seeAlso, linkCards, playerChips } from './pages-seo.mjs';
import { CANON, gamePath } from '../../content/canon.mjs';
import { COLLECTIONS, countOf } from '../../content/collections.mjs';
import { BADGES, LEVELS, BOARDS } from '../../content/levels.mjs';
import { DECKS, SPY_PLACES } from '../../content/decks.mjs';
import { PENALTIES } from '../../content/penalties.mjs';
import { GUIDES } from '../../content/guides.mjs';
import { BALANCE_BANK, BALANCE_PACKS } from '../../src/content/balance-bank.js';
import { WHO_BANK, WHO_PACKS } from '../../src/content/who-bank.js';
import { CHOSUNG_BANK, CHOSUNG_TOPICS } from '../../src/content/chosung-bank.js';
import { GESTURE_BANK, GESTURE_LEVELS } from '../../src/content/gesture-bank.js';
import { LIAR_TOPICS, LIAR_WORDS, LIAR_GROUPS } from '../../src/content/liar-bank.js';

const MOOD = { calm: '잔잔하게', hype: '텐션 업', both: '어떤 분위기든' };
const TODAY = new Date().toISOString().slice(0, 10);

import { gcard, gimg, people, crumbs, crumbLd, faqLd, faqHtml, TOOL_TILES, tiles, RULES5, rules5, gameTable, itemListLd, howtoLd, webAppLd, orgLd } from './parts.mjs';

// 추천·필터용 간단 목록
export const compact = () =>
  GAMES.map((g) => ({ s: g.slug, n: g.name, c: g.cat, min: g.min, max: g.max, m: g.mins, mood: g.mood, rel: g.rel, d: g.drink ? 1 : 0, q: g.noise === 'quiet' ? 1 : 0, k: g.play.kind, h: g.play.href, pl: g.play.label, r: g.room || '', p: g.pop, o: g.oneLine, t: g.time, a: g.aud }));

// ───────── 홈 ─────────
export const SCENES = [
  ['scene-guesthouse', '게스트하우스 첫 만남', '처음 본 여행자끼리 금방 친해지는 법', '/guide/guesthouse-party-games'],
  ['scene-mt', '동아리 MT', '열 명 넘게 모였을 때 시간대별 게임', '/guide/mt-games'],
  ['scene-birthday', '생일 파티룸', '주인공을 띄워 주는 진행 순서', '/guide/birthday-party-games'],
  ['scene-workshop', '사내 워크숍', '직급이 섞여도 편한 30분 진행안', '/guide/work-party-games'],
  ['scene-couple', '둘이 노는 저녁', '커플·친구 2인용 게임', '/guide/couple-games'],
  ['scene-holiday', '명절 가족 모임', '아이부터 어른까지 다 같이', '/guide/family-games'],
  ['scene-club', '동호회 정모', '처음 온 회원도 금방 섞이는 순서', '/guide/club-meetup-games'],
  ['scene-boardgame', '카페에서 둘셋이', '보드게임 없이 폰 하나로', '/guide/cafe-games'],
];
export const sceneCards = (list = SCENES) => `<div class="scenes">${list.map(([img, t, d, href]) => `<a class="scene" href="${href}"><img src="/img/nolda/${img}.webp" alt="${esc(t)} 장면 그림" width="400" height="250" loading="lazy" decoding="async"><div><b>${esc(t)}</b><span>${esc(d)}</span></div></a>`).join('')}</div>`;
const QUICK = [['liar', 'c1', '정체를 숨긴 한 명 찾기'], ['chosung', 'c2', 'ㄱㅅ 보고 단어 맞히기'], ['bingo', 'c3', '우리끼리 빙고판 만들기'], ['ox-quiz', 'c4', '단체 서바이벌 퀴즈']];
const AUD_IMG = { big: 'aud-big', crew: 'aud-crew', duo: 'aud-duo', solo: 'aud-solo' };
const HOME_FAQ = [
  { q: '놀다는 무료인가요?', a: '네. 게임과 도구를 모두 무료로 쓸 수 있어요. 앱을 설치하거나 가입하지 않아도 바로 시작돼요.' },
  { q: '어떤 게임부터 하면 좋을까요?', a: '처음 만난 자리라면 밸런스게임이나 아이스브레이킹 질문, 친한 친구끼리라면 라이어 게임이나 이미지 게임으로 시작해 보세요. 인원과 분위기를 고르면 화면이 게임 세 개를 추천해 줘요.' },
  { q: '휴대폰이 한 대만 있어도 되나요?', a: '대부분의 게임은 휴대폰 한 대로 할 수 있어요. TV나 노트북이 있으면 큰 화면을 띄우고 각자 폰으로 참여하는 방 게임도 할 수 있어요.' },
  { q: '몇 명까지 함께 할 수 있나요?', a: '각자 폰으로 들어오는 방 게임은 한 방에 20명까지예요. OX 퀴즈나 가위바위보 왕처럼 화면 하나를 함께 보는 게임은 수백 명도 할 수 있어요.' },
  { q: '술을 마시지 않아도 재미있나요?', a: '네. 기본 벌칙은 노래 한 소절이나 성대모사처럼 술이 없는 미션이에요. 술 벌칙은 만 19세 이상인지 확인한 뒤 술자리 모드를 켜야 나와요.' },
];
function home() {
  const popular = [...GAMES].filter((g) => g.cat !== 'R' && g.cat !== 'M').sort((a, b) => b.pop - a.pop).slice(0, 8);
  const audN = (id) => GAMES.filter((g) => g.aud.includes(id)).length;
  const fresh = GAMES.filter((g) => g.added);
  const freshPick = ['race', 'crocodile', 'omok', 'five-sec', '2048', 'emoji-quiz', 'duel', 'secret-mission'].map((s) => bySlug[s]);
  const body = `
<section class="nhero"><div class="wrap">
  <div class="nhero-panel">
    <div class="copy">
      <span class="kick"><b>NOLDA</b> 같이 놀고 바로 즐기는 웹 게임 플랫폼</span>
      <h1>뭐 하고<br>놀까?</h1>
      <p class="lead">몇 명인지, 어떤 사이인지만 고르면 오늘 할 게임을 바로 골라 드려요. 규칙 설명부터 진행, 벌칙까지 화면이 맡고, 설치나 가입 없이 바로 시작해요.</p>
      <div class="btn-row"><a class="btn yel pillbtn" href="#rec-sec">게임 추천 ${icon('back', 'ico flip')}</a><a class="btn ghost-w pillbtn" href="/room">${icon('tv')} TV로 같이하기</a></div>
      <div class="nhero-stats"><span><b>${GAMES.length}</b>가지 게임</span><span><b>8</b>종 TV 방 게임</span><span><b>0</b>원 · 설치 없음</span></div>
    </div>
  </div>
  <div class="qtiles">${QUICK.map(([slug, c, d]) => `<a class="qtile ${c}" href="/games/${slug}"><img src="/img/nolda/g/${slug}.webp" alt="" width="62" height="62"><span><b>${esc(bySlug[slug].name)}</b><small>${esc(d)}</small></span>${icon('back', 'ico flip')}</a>`).join('')}</div>
</div></section>

<section class="sec tight" id="rec-sec"><div class="wrap">
  <div class="recwrap">
    <div class="recart"><h2>3초면<br>오늘 게임 결정</h2><p>인원, 사이, 분위기만 고르면 지금 자리에 맞는 게임 세 개를 바로 추천해요.</p></div>
    <form class="rec" id="rec" novalidate>
      <h2>오늘 모임에 맞는 게임 찾기</h2>
      <div class="q"><span>몇 명이서 놀아요?</span>
        <div class="stepper"><button type="button" data-step="-1" aria-label="한 명 빼기">−</button><output id="rec-n">6<small>명</small></output><button type="button" data-step="1" aria-label="한 명 더하기">+</button></div>
      </div>
      <div class="q"><span>어떤 사이예요?</span>
        <div class="chips" data-pick="rel">${REL.map((r, i) => `<button type="button" class="chip" data-v="${r.id}" aria-pressed="${i === 0}">${r.label}</button>`).join('')}</div>
      </div>
      <div class="two">
        <div class="q"><span>분위기는?</span><div class="seg" data-pick="mood"><button type="button" data-v="calm" aria-pressed="false">잔잔하게</button><button type="button" data-v="hype" aria-pressed="true">텐션 업</button></div></div>
        <div class="q"><span>술은요?</span><div class="seg" data-pick="drink"><button type="button" data-v="1" aria-pressed="false">있어요</button><button type="button" data-v="0" aria-pressed="true">없어요</button></div></div>
      </div>
      <div class="q"><span>시간은 얼마나?</span><div class="seg" data-pick="time"><button type="button" data-v="10" aria-pressed="false">10분</button><button type="button" data-v="30" aria-pressed="true">30분</button><button type="button" data-v="90" aria-pressed="false">1시간 이상</button></div></div>
      <label class="switch"><span>TV나 노트북이 있어요<small>큰 화면에 띄우고 각자 폰으로 하는 방 게임도 추천해요</small></span><input type="checkbox" id="rec-tv"></label>
      <button class="btn coral go" type="submit">게임 추천받기</button>
      <div class="rec-out" id="rec-out" hidden aria-live="polite"></div>
    </form>
  </div>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>누구랑 놀아요?</h2><p>수백 명 행사부터 혼자 있는 5분까지, 자리에 맞는 게임이 따로 있어요.</p></div><a class="more" href="/games">전체 ${GAMES.length}가지 ›</a></div>
  <div class="aud-cards">${AUD.map((a) => `<a class="acard" href="/for/${a.id}"><img src="/img/nolda/${AUD_IMG[a.id]}.webp" alt="${esc(a.label)} 게임 그림" width="480" height="320" loading="lazy" decoding="async"><span class="n">${esc(a.people)}</span><div class="t"><b>${esc(a.label)}</b><small>${esc(a.desc)} · ${audN(a.id)}가지</small></div></a>`).join('')}</div>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>몇 명이서 놀아요?</h2><p>인원만 누르면 그 숫자에 딱 맞는 게임과 진행 요령이 나와요.</p></div><a class="more" href="/players">인원별 추천 ›</a></div>
  ${playerChips(0)}
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="tvband">
    <div class="copy">
      <span class="eyebrow">TV로 같이하기 · 방 게임 8종</span>
      <h2 style="margin-top:14px">TV는 무대,<br><em>폰은 버튼</em></h2>
      <p>TV나 노트북에 큰 화면을 열고 다 같이 QR만 찍으면 바로 한 판이에요. OX 퀴즈쇼, 라이어 게임, 그림 릴레이처럼 각자 폰으로 동시에 참여하고 점수는 큰 화면에 모여요.</p>
      <div class="btn-row" style="margin-top:18px"><a class="btn coral" href="/tv">큰 화면 열기</a><a class="btn" href="/room">방 번호로 들어가기</a></div>
      <div class="room-chips light" style="margin-top:16px">${ROOM_GAMES.map((r) => `<a href="/games/${r.slug}">${esc(r.name)}</a>`).join('')}</div>
    </div>
    <div class="art" role="img" aria-label="큰 화면의 OX 퀴즈를 보며 폰으로 참여하는 사람들"></div>
  </div>
</div></section>

<section class="sec tight" id="today"><div class="wrap">
  <div class="two-col">
    <div class="panel today"><div class="panel-h"><h2>오늘의 밸런스</h2><span class="muted">매일 0시에 바뀌어요</span></div><div id="today-box"><p class="muted">불러오는 중이에요…</p></div></div>
    <div id="home-me" data-badges="${BADGES.length}"></div>
  </div>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>요즘 많이 하는 게임</h2><p>규칙은 30초면 읽고, 진행은 화면이 맡아요.</p></div><a class="more" href="/games">게임 ${GAMES.length}가지 ›</a></div>
  <div class="gcards">${popular.map((g) => gcard(g)).join('')}</div>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>새로 나온 게임</h2><p>내기 도구, 둘이서 두는 판 게임, 혼자 하는 퍼즐까지 ${fresh.length}가지를 더했어요.</p></div><a class="more" href="/games?new=1">새 게임 모두 보기 ›</a></div>
  <div class="gcards">${freshPick.map((g) => gcard(g)).join('')}</div>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>이런 자리에서 놀다</h2><p>MT, 회식, 생일파티, 명절… 자리마다 어울리는 게임 순서를 정리했어요.</p></div><a class="more" href="/guide">모임 꿀팁 ›</a></div>
  ${sceneCards()}
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>고민 없이 바로 쓰는 도구</h2><p>당번 정하기, 순서 정하기, 벌칙 정하기. 누르면 바로 시작해요.</p></div><a class="more" href="/tools">전체 보기 ›</a></div>
  ${tiles()}
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>질문·제시어 모음</h2><p>읽어 주기만 하면 되는 질문과 문제를 주제별로 모았어요.</p></div><a class="more" href="/list">전체 ${COLLECTIONS.length}가지 ›</a></div>
  <div class="guides">${['balance-game-questions', 'liar-game-words', 'chosung-quiz', 'nonsense-quiz', 'party-penalties', 'icebreaking-questions', 'truth-game-questions', 'speed-quiz-words'].map((s) => COLLECTIONS.find((c) => c.slug === s)).map((c) => `<a class="guide-link" href="/list/${c.slug}"><b>${esc(c.name)}</b><span>${countOf(c).toLocaleString('ko-KR')}${c.unit} 바로 보기</span></a>`).join('')}</div>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="fbanners">
    <a class="fban" href="/planner" style="background-image:url('/img/nolda/banner-guide.webp')"><span class="t"><b>모임 진행표를<br>1분 만에</b><span>상황과 시간만 고르면 순서대로 할 게임과 진행 멘트가 나와요. 인쇄도 공유도 돼요.</span><em>모임 플래너 ›</em></span></a>
    <a class="fban yel" href="/make" style="background-image:url('/img/nolda/banner-make.webp')"><span class="t"><b>우리끼리<br>퀴즈 만들기</b><span>우리만 아는 문제로 퀴즈쇼를 열어요. 링크 하나로 TV에 띄워요.</span><em>퀴즈 만들기 ›</em></span></a>
    <a class="fban" href="/book" style="background-image:url('/img/nolda/banner-awards.webp')"><span class="t"><b>송년회·워크숍<br>진행 예약</b><span>인원과 날짜만 남기면 행사에 맞는 게임 구성과 진행 방법을 상담해 드려요.</span><em>행사 예약 신청 ›</em></span></a>
    <a class="fban light" href="/level" style="background-image:url('/img/nolda/banner-mission.webp')"><span class="t"><b>오늘의 미션 깨고<br>등급 올리기</b><span>출석하고, 게임하고, 글을 남기면 포인트와 뱃지가 쌓여요.</span><em>등급·뱃지 보기 ›</em></span></a>
  </div>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="two-col">
    <div><div class="sec-h"><div><h2>이번 주 순위</h2><p>출석하고 게임하면 포인트가 쌓여요.</p></div><a class="more" href="/rank">랭킹 ›</a></div><div id="home-rank"><p class="muted">불러오는 중이에요…</p></div></div>
    <div><div class="sec-h"><div><h2>커뮤니티 새 글</h2><p>게임 후기와 우리 모임 룰.</p></div><a class="more" href="/community">커뮤니티 ›</a></div><div id="home-posts"><p class="muted">불러오는 중이에요…</p></div></div>
  </div>
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>놀다 놀이 수칙</h2><p>모두가 끝까지 웃으며 놀 수 있도록 다섯 가지를 지켜요.</p></div><a class="more" href="/policy">자세히 ›</a></div>
  ${rules5()}
</div></section>

<section class="sec tight"><div class="wrap">
  <div class="sec-h"><div><h2>놀다가 처음이라면</h2><p>자주 묻는 것부터 확인해 보세요.</p></div><a class="more" href="/about">놀다 소개 ›</a></div>
  <div class="faq">${HOME_FAQ.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
</div></section>

<section class="sec tight"><div class="wrap">
  <a class="fban light" href="/partner" style="background-image:url('/img/nolda/banner-partner.webp');min-height:220px"><span class="t"><b>파티룸·게스트하우스를<br>운영하시나요?</b><span>매장 전용 게임 페이지와 테이블 QR 카드를 만들어 드려요. 손님은 도착해서 QR만 찍으면 바로 놀 수 있어요.</span><em>공간 파트너 알아보기 ›</em></span></a>
</div></section>`;
  return {
    path: '/',
    html: sitePage({
      path: '/', title: `놀다 NOLDA — 파티·모임·술자리 게임 추천, 같이 놀고 바로 즐기는 웹 게임`, desc: SITE.description, body, active: 'home', app: 'home',
      data: { games: compact() },
      preload: [['/img/nolda/hero-mobile.webp', '(max-width: 819.98px)'], ['/img/nolda/hero-desktop.webp', '(min-width: 820px)']],
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'WebSite', '@id': '/#website', name: '놀다', alternateName: ['NOLDA', '놀다 NOLDA', '놀다 게임', 'nolda.life'], url: '/', publisher: { '@id': '/#organization' }, description: SITE.description, inLanguage: ['ko', 'en', 'zh', 'ja'], potentialAction: { '@type': 'SearchAction', target: `${SITE.url || ''}/search?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
        orgLd(),
        webAppLd('놀다 NOLDA', SITE.tagline, '/', 'GameApplication'),
        faqLd(HOME_FAQ),
      ],
    }),
  };
}

// ───────── 게임 찾기 ─────────
function gamesIndex() {
  const byCat = CATS.map((c) => {
    const list = GAMES.filter((g) => g.cat === c.id);
    return `<section data-catsec="${c.id}"><h2 class="cat-h">${esc(c.label)} <small>${esc(c.desc)}</small></h2><div class="gcards">${list.map((g) => gcard(g)).join('')}</div></section>`;
  }).join('');
  const body = `
<div class="wrap">${crumbs([['/', '홈'], ['/games', '게임 찾기']])}
  <div class="sec-h" style="margin-top:12px"><div><h1 class="display" style="font-size:clamp(30px,7vw,44px)">게임 찾기</h1><p>놀다에 있는 게임 ${GAMES.length}가지. 누구랑 노는지, 몇 명인지로 걸러 보세요.</p></div></div>
</div>
<div class="filters"><div class="wrap">
  <div class="frow"><span class="lbl">인원</span><span class="mini-step"><button type="button" data-n="-1" aria-label="한 명 빼기">−</button><output id="f-n">전체</output><button type="button" data-n="1" aria-label="한 명 더하기">+</button></span>
    <span class="lbl" style="margin-left:8px">방식</span>
    <button class="chip" type="button" data-f="kind" data-v="one" aria-pressed="false">폰 하나로</button>
    <button class="chip" type="button" data-f="kind" data-v="room" aria-pressed="false">각자 폰(방 게임)</button>
    <button class="chip" type="button" data-f="quiet" data-v="1" aria-pressed="false">조용히 가능</button>
    <button class="chip" type="button" data-f="fresh" data-v="1" aria-pressed="false">새로 나온 게임</button>
  </div>
  <div class="frow"><span class="lbl">누구랑</span>${AUD.map((a) => `<button class="chip" type="button" data-f="aud" data-v="${a.id}" aria-pressed="false">${a.label}</button>`).join('')}</div>
  <div class="frow"><span class="lbl">사이</span>${REL.map((r) => `<button class="chip" type="button" data-f="rel" data-v="${r.id}" aria-pressed="false">${r.label}</button>`).join('')}
    <span class="lbl" style="margin-left:8px">분위기</span><button class="chip" type="button" data-f="mood" data-v="calm" aria-pressed="false">잔잔하게</button><button class="chip" type="button" data-f="mood" data-v="hype" aria-pressed="false">텐션 업</button>
  </div>
  <div class="frow"><span class="lbl">분류</span>${CATS.map((c) => `<button class="chip" type="button" data-f="cat" data-v="${c.id}" aria-pressed="false">${c.label}</button>`).join('')}</div>
</div></div>
<div class="wrap"><p class="result-count" id="f-count" aria-live="polite">게임 ${GAMES.length}가지</p>${byCat}<p class="empty" id="f-empty" hidden>조건에 맞는 게임이 없어요. 조건을 하나씩 풀어 보세요.</p>
<h2 class="cat-h">인원별 추천 <small>몇 명인지에 따라 골라 보세요</small></h2>${playerChips(0)}</div>`;
  return {
    path: '/games',
    html: sitePage({
      path: '/games', title: '게임 찾기 — 인원·상황별 파티 게임 목록', desc: `사다리타기, 369, 라이어 게임, 마피아, OX 퀴즈, 반응속도 테스트까지. 단체·소모임·커플·가족·혼자 하는 게임 ${GAMES.length}가지를 인원과 상황으로 골라 보세요.`,
      body, active: 'games', app: 'games',
      pageType: 'CollectionPage', jsonld: [crumbLd([['/', '홈'], ['/games', '게임 찾기']]), itemListLd('놀다 게임 목록', GAMES.map((g) => [g.name, gamePath(g.slug)]))],
    }),
  };
}

// ───────── 게임 상세 ─────────
function related(g) {
  const same = GAMES.filter((x) => x.slug !== g.slug && x.cat === g.cat);
  const other = GAMES.filter((x) => x.slug !== g.slug && x.cat !== g.cat && x.rel.some((r) => g.rel.includes(r)) && x.mood !== (g.mood === 'calm' ? 'hype' : 'calm'));
  return [...same.slice(0, 2), ...other.sort((a, b) => b.pop - a.pop).slice(0, 4 - Math.min(2, same.length))].slice(0, 4);
}
// 받침에 맞춰 은/는
const eun = (w) => { const c = w.replace(/[^가-힣0-9]/g, '').slice(-1); const n = c.charCodeAt(0) - 0xac00; return `${w}${n >= 0 && n < 11172 ? (n % 28 ? '은' : '는') : /[013678]/.test(c) ? '은' : '는'}`; };
// 글에 없는 기본 질문(인원·준비물)은 게임 정보로 채운다
function detailFaq(g) {
  const has = (re) => g.faq.some((f) => re.test(f.q));
  const add = [];
  if (!has(/몇 명|명이서|둘이서도|몇 조/) && g.max > 1) add.push({ q: `${eun(g.name)} 몇 명이 할 수 있나요?`, a: `${g.min === g.max ? `${g.min}명이 하는 게임이에요.` : `${g.min}명부터 ${g.max}명까지 할 수 있어요.`} 한 판은 ${g.time.includes('~') && !/~$/.test(g.time) ? g.time : g.time.replace('~', '')} 정도 걸려요.` });
  if (!has(/준비물|종이 없이|의자가 없|이어폰/) && g.cat !== 'M') {
    const prep = g.prep.replace(/\s*\(.*$/, '');
    add.push({ q: `${g.name} 준비물은 무엇인가요?`, a: g.play.kind === 'room' ? '각자 휴대폰만 있으면 돼요. TV나 노트북이 있으면 큰 화면에 띄우고 함께 볼 수 있어요.' : prep === '없음' ? '준비물은 없어요. 자리에 앉아서 바로 시작하면 돼요.' : prep === '휴대폰 1대' ? '휴대폰 한 대만 있으면 돼요. 앱을 설치하지 않고 브라우저에서 바로 열 수 있어요.' : `${g.prep}이 있으면 돼요.` });
  }
  return [...g.faq, ...add];
}
function gameDetail(g) {
  const faq = detailFaq(g);
  const canonical = gamePath(g.slug);
  const more = seeAlso(g);
  const pens = PENALTIES.filter((p) => p.lv === 1);
  const pick = [0, 7, 13].map((i) => pens[(i + g.code.charCodeAt(2)) % pens.length]);
  const roomInfo = g.room ? ROOM_GAMES.find((r) => r.id === g.room) : null;
  const roomHref = g.play.kind === 'room' ? null : g.room ? `/room?game=${g.room}` : null;
  const items = [['/', '홈'], ['/games', '게임 찾기'], [`/games/${g.slug}`, g.name]];
  const body = `
<div class="wrap mid">
${crumbs(items)}
<article class="doc">
<header class="ghead withart"><div>
  <div class="gtop"><span class="pill coral">${g.code}</span><span class="pill">${esc(catLabel(g.cat))}</span>${g.aud.map((a) => `<a class="pill link" href="/for/${a}">${esc(audLabel(a))}</a>`).join('')}${g.drink ? '<span class="pill">술자리 단골</span>' : ''}${g.noise === 'quiet' ? '<span class="pill">조용히 가능</span>' : ''}</div>
  <h1>${esc(g.name)}</h1>
  ${g.alias && g.alias.length ? `<p class="alias">다른 이름: ${g.alias.map(esc).join(', ')}</p>` : ''}
  <p class="one">${esc(g.oneLine)}</p>
  <button type="button" class="favbig" data-fav="${g.slug}" aria-pressed="false">${icon('heart')}<span data-fav-t>찜하기</span></button>
</div><img class="gart" src="${gimg(g.slug)}" alt="${esc(g.name)} 그림" width="220" height="220" decoding="async"></header>
<dl class="facts"><div><dt>인원</dt><dd>${people(g)}</dd></div><div><dt>한 판</dt><dd>${esc(g.time)}</dd></div><div><dt>준비물</dt><dd>${esc(g.prep)}</dd></div><div><dt>분위기</dt><dd>${MOOD[g.mood]}</dd></div></dl>
<div class="cta">
  <a class="btn coral" href="${g.play.href}" data-log="play:${g.slug}">${esc(g.play.label)}</a>
  ${roomHref ? `<a class="btn dark" href="${roomHref}">각자 폰으로 하기 (${esc(roomInfo.name)})</a>` : ''}
  ${g.play.kind !== 'tool' && g.cat !== 'R' && g.cat !== 'M' && g.play.href !== '/penalty' ? '<a class="btn" href="/penalty">벌칙 준비하기</a>' : ''}${g.cat === 'M' ? `<a class="btn" href="/rank?kind=game&game=${g.slug}">순위 보기</a>` : ''}
</div>
<div class="answer"><b>짧게 답하면</b><p>${esc(g.short)}</p></div>
<h2>30초 규칙</h2>
<ol class="steps30">${g.summary.map((s, i) => `<li><span>${i + 1}</span>${esc(s)}</li>`).join('')}</ol>
<h2>자세한 진행 방법</h2>
<ol class="howto">${g.steps.map((s, i) => `<li data-n="${i + 1}">${esc(s)}</li>`).join('')}</ol>
${g.variants.length ? `<h2>우리 룰 — 시작 전에 골라요</h2><p>같은 게임도 모임마다 규칙이 조금씩 달라요. 시작 전에 아래 중 무엇으로 할지 정해 두면 다툴 일이 없어요.</p><ul class="variants">${g.variants.map((v) => `<li><b>${esc(v.t)}</b><span>${esc(v.d)}</span></li>`).join('')}</ul>` : ''}
${g.tips.length ? `<h2>진행 팁</h2><ul class="tips">${g.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
${g.cat !== 'R' && g.cat !== 'M' ? `<h2>어울리는 벌칙</h2><ul class="pen-list">${pick.map((p) => `<li>${esc(p.t)}<span class="pill">순한맛</span></li>`).join('')}</ul><p><a href="/penalty">벌칙 룰렛에서 더 보기 ›</a></p>` : ''}
${faqHtml(faq)}
${more.length ? `<h2>${esc(g.name)} 더 재미있게 하기</h2>${linkCards(more)}` : ''}
<h2>이 게임 이야기</h2><div id="game-posts" data-game="${g.slug}"><p class="muted">불러오는 중이에요…</p></div><p><a href="/community/write?board=review&game=${g.slug}">후기·우리 룰 남기기 ›</a></p>
<div class="vote" data-vote="${g.slug}"><b>이 게임 어땠어요?</b><button type="button" data-v="up">재밌었어요</button><button type="button" data-v="down">별로였어요</button></div>
<h2>함께 하기 좋은 게임</h2>
<div class="gcards">${related(g).map((x) => gcard(x)).join('')}</div>
</article>
</div>`;
  const path = `/games/${g.slug}`;
  const own = canonical === path;
  const ld = own ? [
    crumbLd(items), faqLd(faq),
    howtoLd(`${g.name} 하는 법`, g.short, g.steps, { image: gimg(g.slug), totalTime: `PT${g.mins || 10}M`, supply: g.prep && !/^없음/.test(g.prep) ? [{ '@type': 'HowToSupply', name: g.prep }] : undefined }),
    { '@context': 'https://schema.org', '@type': 'Game', '@id': `${path}#game`, name: g.name, alternateName: g.alias && g.alias.length ? g.alias : undefined, description: g.oneLine, url: path, image: gimg(g.slug), inLanguage: 'ko', genre: catLabel(g.cat), isAccessibleForFree: true, numberOfPlayers: { '@type': 'QuantitativeValue', minValue: g.min, maxValue: g.max }, publisher: { '@id': '/#organization' } },
  ].filter(Boolean) : [];
  return {
    path: `/games/${g.slug}`,
    html: sitePage({ path, canonical, title: `${g.name} 하는 법과 규칙 — ${people(g)}, ${g.time}`, desc: g.short, body, active: 'games', app: 'detail', jsonld: ld, ogType: 'article', data: { games: [[g.slug, g.name]] } }),
  };
}

// ───────── 랜덤 도구 ─────────
const TOOLS = [
  { slug: 'ladder', game: 'ladder' },
  { slug: 'roulette', game: 'roulette' },
  { slug: 'pick', game: 'pick' },
  { slug: 'finger', game: 'finger' },
  { slug: 'bottle', game: 'bottle' },
  { slug: 'team', game: 'team' },
  { slug: 'order', game: 'order' },
  { slug: 'draw', game: 'lucky-draw' },
  { slug: 'yut', game: 'yut' },
  { slug: 'dice', game: 'dice' },
  { slug: 'coin', game: 'coin' },
  { slug: 'race', game: 'race' },
  { slug: 'crocodile', game: 'crocodile' },
  { slug: 'manito', game: 'manito' },
  { slug: 'timer', name: '타이머', short: '게임 제한 시간을 크게 보여 주는 타이머예요. 끝나면 소리와 진동으로 알려 줘요.', one: '라운드 시간을 크게, 끝나면 소리로', icon: 'timer' },
  { slug: 'score', name: '점수판', short: '팀이나 사람별 점수를 크게 띄워 두는 점수판이에요. 이름을 바꾸고 + − 로 점수를 매겨요.', one: '팀·사람별 점수를 크게', icon: 'score' },
];
const TOOL_ICON = { ladder: 'ladder', roulette: 'wheel', pick: 'ticket', finger: 'finger', bottle: 'bottle', team: 'team', order: 'order', timer: 'timer', score: 'score', draw: 'ticket', yut: 'dice', dice: 'dice', coin: 'star', race: 'bolt', crocodile: 'heart', manito: 'crown' };

function toolsIndex() {
  const cards = TOOLS.map((t) => {
    const g = t.game ? bySlug[t.game] : null;
    return `<a class="gcard" href="/tools/${t.slug}"><span class="gtop">${icon(TOOL_ICON[t.slug])}</span><h3>${esc(g ? g.name : t.name)}</h3><p>${esc(g ? g.oneLine : t.one)}</p></a>`;
  }).join('');
  const body = `<div class="wrap">${crumbs([['/', '홈'], ['/tools', '랜덤 도구']])}
<div class="sec-h" style="margin-top:12px"><div><h1 class="display" style="font-size:clamp(30px,7vw,44px)">랜덤 도구</h1><p>사다리, 룰렛, 제비뽑기처럼 공평하게 정해야 할 때. 진행을 돕는 타이머와 점수판도 있어요.</p></div></div>
<div class="gcards">${cards}<a class="gcard" href="/penalty" style="background:var(--ink);color:#fff;border-color:var(--ink)"><span class="gtop" style="color:#c9cbd0">${icon('bolt')}</span><h3>벌칙 룰렛</h3><p style="color:#c9cbd0">순한맛부터 매운맛까지, 술 없는 벌칙 기본</p></a></div>
</div>`;
  return { path: '/tools', html: sitePage({ path: '/tools', title: '랜덤 도구 — 사다리타기·룰렛·제비뽑기·팀 나누기', desc: '사다리타기, 룰렛 돌리기, 제비뽑기, 손가락 뽑기, 병 돌리기, 팀 나누기, 순서 정하기, 행운 번호 추첨, 윷 던지기를 설치 없이 바로. 타이머와 점수판도 있어요.', body, active: 'tools', app: 'tools', pageType: 'CollectionPage', jsonld: [crumbLd([['/', '홈'], ['/tools', '랜덤 도구']]), itemListLd('랜덤 도구', [...TOOLS.map((t) => [t.game ? bySlug[t.game].name : t.name, `/tools/${t.slug}`]), ['벌칙 룰렛', '/penalty']])] }) };
}

const TOOL_TITLE = {
  ladder: '사다리타기 — 2명부터 30명까지, 온라인 사다리 게임', roulette: '룰렛 돌리기 — 항목을 직접 적는 온라인 돌림판', pick: '제비뽑기·폭탄 돌리기 — 휴대폰으로 하는 복불복', finger: '손가락 터치 뽑기 — 화면에 손가락 올려 한 명 뽑기', bottle: '병 돌리기 — 휴대폰 화면으로 돌리는 병', team: '팀 나누기 — 랜덤 조 짜기, 이름만 넣으면 끝', order: '순서 정하기 — 발표·게임 순서 랜덤 뽑기', draw: '행운 번호 추첨 — 경품 추첨용 랜덤 번호 뽑기', yut: '윷 던지기 — 윷 없이 휴대폰으로 하는 윷놀이', dice: '주사위 굴리기 — 온라인 주사위 1개부터 6개까지', coin: '동전 던지기 — 앞면 뒷면 정하기, 온라인 동전', race: '달리기 경주 — 이름 넣고 달리는 랜덤 내기 게임', crocodile: '악어 이빨 게임 — 휴대폰으로 하는 복불복 이빨 누르기', manito: '마니또 뽑기 — 겹치지 않게 정하는 비밀 친구·선물 교환', timer: '타이머 — 큰 글씨로 보는 온라인 타이머', score: '점수판 — 팀별 점수를 크게 띄우는 온라인 점수판',
};
const TOOL_EXTRA = {
  timer: { steps: ['30초부터 5분까지 자주 쓰는 시간을 고르고, 필요하면 10초씩 늘리거나 줄여요.', '시작을 누르면 남은 시간이 크게 보여요. 진행 중에도 10초를 더하거나 뺄 수 있어요.', '5초 남았을 때부터 소리가 나고, 끝나면 소리와 진동으로 알려 줘요.'], faq: [{ q: '타이머 소리가 안 나요.', a: '휴대폰이 무음이거나 미디어 음량이 꺼져 있는지 확인해 보세요. 타이머가 도는 동안에는 다른 앱으로 넘어가지 말고 화면을 켜 두세요.' }] },
  score: { steps: ['팀이나 사람 이름을 적어요.', '점수가 날 때마다 + 와 − 를 눌러요.', '휴대폰을 눕혀 모두가 보이는 곳에 두면 응원이 붙어요.'], faq: [{ q: '팀이 여러 개여도 되나요?', a: '네. 팀·사람 추가를 눌러 열 칸까지 늘릴 수 있어요. 적어 둔 이름과 점수는 이 휴대폰에 남아 있어요.' }] },
};
function toolPage(t) {
  const g = t.game ? bySlug[t.game] : null;
  const name = g ? g.name : t.name;
  const items = [['/', '홈'], ['/tools', '랜덤 도구'], [`/tools/${t.slug}`, name]];
  const steps = g ? g.steps : TOOL_EXTRA[t.slug].steps;
  const faq = g ? g.faq : TOOL_EXTRA[t.slug].faq;
  const desc = g ? g.short : t.short;
  const body = `<div class="wrap mid">${crumbs(items)}</div>
<div class="app-wrap" style="padding-top:8px">
  <div class="tool-h"><div><h1>${esc(name)}</h1><p>${esc(g ? g.oneLine : t.one)}</p></div></div>
  <div id="tool" data-tool="${t.slug}"><p class="muted">불러오는 중이에요…</p></div>
</div>
<div class="wrap mid"><article class="doc">
  <div class="answer"><b>짧게 답하면</b><p>${esc(g ? g.short : t.short)}</p></div>
  ${g ? `<h2>쓰는 법</h2><ol class="howto">${g.steps.map((s, i) => `<li data-n="${i + 1}">${esc(s)}</li>`).join('')}</ol>${g.variants.length ? `<h2>이렇게도 써요</h2><ul class="variants">${g.variants.map((v) => `<li><b>${esc(v.t)}</b><span>${esc(v.d)}</span></li>`).join('')}</ul>` : ''}${g.tips.length ? `<h2>쓸 때 알아 두면 좋은 것</h2><ul class="tips">${g.tips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}` : `<h2>쓰는 법</h2><ol class="howto">${steps.map((s, i) => `<li data-n="${i + 1}">${esc(s)}</li>`).join('')}</ol>`}${faqHtml(faq)}
  ${g ? `<h2>함께 보면 좋은 글</h2>${linkCards([...new Set(['/guide/fair-random-pick', ...seeAlso(g)])].slice(0, 4))}<p><a href="/games/${g.slug}">${g.slug === 'yut' ? '윷놀이 규칙과 말판 보기' : `${esc(g.name)} 후기와 우리 룰 보기`} ›</a></p>` : ''}
  <h2>다른 도구</h2>${tiles()}
</article></div>`;
  return {
    path: `/tools/${t.slug}`,
    html: sitePage({ path: `/tools/${t.slug}`, title: TOOL_TITLE[t.slug], desc, body, active: 'tools', app: `tool-${t.slug}`, jsonld: [crumbLd(items), webAppLd(name, desc, `/tools/${t.slug}`), howtoLd(`${name} 쓰는 법`, desc, steps), faqLd(faq)] }),
  };
}

// ───────── 벌칙 ─────────
const PENALTY_FAQ = [
  { q: '술 없는 벌칙만 나오게 할 수 있나요?', a: '기본이 술 없는 벌칙이에요. 술 벌칙은 만 19세 이상임을 확인하고 술자리 모드를 켰을 때만 나오고, 그때도 술 없는 대안이 함께 보여요.' },
  { q: '벌칙이 하기 싫으면 어떻게 하나요?', a: '패스권을 쓰면 돼요. 한 사람당 두 장이 기본이고, 쓴 이유는 묻지 않는 게 규칙이에요.' },
  { q: '벌칙 목록을 한 번에 볼 수 있나요?', a: '벌칙 모음 페이지에 술 없는 벌칙을 가벼운 것과 조금 용기가 필요한 것으로 나눠 정리해 두었어요.' },
];
function penalty() {
  const items = [['/', '홈'], ['/penalty', '벌칙 룰렛']];
  const body = `<div class="wrap mid">${crumbs(items)}</div>
<div class="app-wrap" style="padding-top:8px">
  <div class="tool-h"><div><h1>벌칙 룰렛</h1><p>기본은 술 없는 벌칙. 누구든 패스권을 쓸 수 있어요.</p></div></div>
  <div id="tool" data-tool="penalty"><p class="muted">불러오는 중이에요…</p></div>
</div>
<div class="wrap mid"><article class="doc">
  <div class="answer"><b>짧게 답하면</b><p>게임에서 진 사람이 돌리는 벌칙 룰렛이에요. 순한맛·보통맛은 술 없는 미션이고, 매운맛은 술자리 모드(성인 확인)에서만 열리며 술 벌칙마다 술 없는 대안이 함께 나와요.</p></div>
  <h2>수위는 이렇게 나눠요</h2>
  <ul class="variants"><li><b>순한맛</b><span>노래 한 소절, 성대모사, 칭찬 세 가지처럼 누구나 할 수 있는 미션</span></li><li><b>보통맛</b><span>노래 1절, 즉석 CF, 별명으로 불리기처럼 조금 더 용기가 필요한 미션</span></li><li><b>매운맛</b><span>술자리 모드에서만. 술 벌칙에는 술 없는 대안이 함께 나와요</span></li><li><b>패스권</b><span>한 사람당 두 장이 기본. 다 쓰면 다음 벌칙은 피할 수 없어요</span></li></ul>
  <h2>놀다 벌칙에 없는 것</h2>
  <ul class="tips"><li>연속 원샷처럼 과음을 부추기는 벌칙</li><li>몸에 닿거나 외모를 평가하는 벌칙</li><li>한 사람을 망신 주는 벌칙</li></ul>
  ${faqHtml(PENALTY_FAQ)}
  <h2>함께 보면 좋은 글</h2>${linkCards(['/list/party-penalties', '/list/king-game-orders', '/guide/drinking-games-list', '/guide/fair-random-pick'])}
</article></div>`;
  return { path: '/penalty', html: sitePage({ path: '/penalty', title: '벌칙 룰렛 — 술 없는 벌칙부터 매운맛까지', desc: '게임에서 진 사람이 돌리는 벌칙 룰렛. 노래 한 소절, 성대모사 같은 술 없는 벌칙이 기본이고 패스권도 있어요.', body, active: 'penalty', app: 'tool-penalty', data: { penalties: PENALTIES }, jsonld: [crumbLd(items), webAppLd('벌칙 룰렛', '게임에서 진 사람이 돌리는 벌칙 룰렛', '/penalty'), faqLd(PENALTY_FAQ)] }) };
}

// ───────── 폰 하나로 하는 게임(/go) ─────────
const foldText = (t) => (t.endsWith('있다') ? `${t.slice(0, -2)}있는 사람 접어!` : t.endsWith('는다') ? `${t.slice(0, -2)}는 사람 접어!` : `${t} 사람 접어!`);
function goPages() {
  const out = [];
  const deckPage = (slug, deck, extra = {}) => {
    const g = bySlug[slug];
    out.push({
      path: `/go/${slug}`,
      html: appPage({ path: `/go/${slug}`, title: g.name, desc: g.short, back: `/games/${slug}`, app: 'cards', body: '<div id="player"><p class="muted">불러오는 중이에요…</p></div>', data: { slug, title: g.name, ...deck, ...extra } }),
    });
  };
  for (const [slug, deck] of Object.entries(DECKS)) {
    const piles = deck.piles.map((p) => ({ id: p.id, label: p.label, items: slug === 'fold' ? p.items.map((x) => ({ ...x, t: foldText(x.t) })) : p.items }));
    deckPage(slug, { piles, timer: deck.timer || false });
  }
  // 밸런스게임: 묶음별
  deckPage('balance', {
    packs: BALANCE_PACKS.filter((p) => p.id !== 'mix').map((p) => ({ id: p.id, label: p.label })),
    piles: [{ id: 'balance', label: '밸런스', items: BALANCE_BANK.map((b) => ({ t: `${b.a}|${b.b}`, lv: b.t === 'love' ? 2 : 1, p: b.t })) }],
    balance: true,
  });
  // 이미지 게임: 우리 중에 누가? 질문
  deckPage('image', {
    packs: WHO_PACKS.filter((p) => p.id !== 'mix').map((p) => ({ id: p.id, label: p.label })),
    piles: [{ id: 'image', label: '우리 중에', items: WHO_BANK.map((w) => ({ t: `우리 중에 ${w.text}`, lv: w.t === 'love' ? 2 : 1, p: w.t })) }],
  });
  const helper = (slug, app, data = {}, title) => {
    const g = bySlug[slug];
    out.push({ path: `/go/${slug}`, html: appPage({ path: `/go/${slug}`, title: title || g.name, desc: g.short, back: `/games/${slug}`, app, body: '<div id="player"><p class="muted">불러오는 중이에요…</p></div>', data }) });
  };
  helper('br31', 'br31');
  helper('369', 'beat369');
  helper('chosung', 'chosung', { topics: CHOSUNG_TOPICS, bank: CHOSUNG_BANK.map((c) => [c.t, c.a]) }, '초성 게임');
  helper('gesture', 'gesture', { levels: GESTURE_LEVELS, bank: GESTURE_BANK.map((w) => [w.lv, w.w]) });
  helper('liar', 'liar', { groups: LIAR_GROUPS, topics: LIAR_TOPICS, words: LIAR_WORDS.map((w) => [w.topic, w.word]) });
  helper('spy', 'spy', { places: SPY_PLACES });
  helper('mafia', 'mafia');
  return out;
}

// ───────── 방 게임 안내 ─────────
function room() {
  const body = `
<div class="notice-bar" id="notv" hidden><div class="wrap">이 자리 TV에서 아직 놀다 화면이 켜지지 않았어요. TV에서 큰 화면을 열거나, 폰으로만 시작할 수 있어요. <a id="notv-tv" href="/tv">이 기기에서 큰 화면 열기 ›</a></div></div>
<section class="room-hero"><div class="wrap mid">
  ${crumbs([['/', '홈'], ['/room', '방 게임']])}
  <span class="eyebrow" style="margin-top:14px">방 게임 8종</span>
  <h1 class="display">TV는 무대,<br><em>폰은 버튼</em></h1>
  <p class="lead">TV나 노트북에 큰 화면을 열고 다 같이 QR만 찍으면 바로 한 판. 네 명이든 스무 명이든 같은 화면을 보며 동시에 참여해요. 앱 설치도, 회원가입도 없어요.</p>
  <div id="focus-game"></div>
  <form class="join" id="join-form" novalidate>
    <label for="code" style="font-weight:800">방 번호로 들어가기</label>
    <div class="join-row"><input id="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" placeholder="0000" autocomplete="off" aria-label="방 번호 4자리"><button class="btn coral" type="submit">입장</button></div>
    <p class="err" id="join-err" role="alert"></p>
  </form>
  <div class="btn-row" style="margin-top:6px"><a class="btn dark lg" href="/tv" id="open-tv">${icon('tv')} 큰 화면 열기</a><button class="btn lg" type="button" id="solo">TV 없이 폰으로만 하기</button></div>
  <p class="hint">큰 화면이 켜져 있다면 폰 카메라로 화면의 QR을 찍는 게 가장 빨라요.</p>
</div></section>
<section class="sec tight"><div class="wrap mid">
  <h2 class="sec-h" style="font-size:24px;font-weight:900">이렇게 놀아요</h2>
  <ol class="howstep"><li><b>큰 화면 열기</b><span>TV 브라우저나 TV에 연결한 노트북에서 ‘큰 화면 열기’를 누르면 방 번호와 QR이 나와요.</span></li><li><b>QR 찍고 닉네임 정하기</b><span>폰 카메라로 QR을 찍고 닉네임과 캐릭터를 고르면 화면에 내 캐릭터가 나타나요.</span></li><li><b>방장이 게임 시작</b><span>처음 들어온 사람이 방장이에요. 방장 폰에서 게임을 골라 시작하면 모두의 폰이 버튼으로 바뀌어요.</span></li></ol>
</div></section>
<section class="sec tight"><div class="wrap mid">
  <div class="sec-h"><div><h2>방 게임 8종</h2><p>판이 끝나면 순위와 결과 카드가 나와요. 게임 결과로 돈이나 상품을 주지는 않아요.</p></div></div>
  <div class="gcards">${ROOM_GAMES.map((r) => `<a class="gcard" href="/games/${r.slug}" data-room-game="${r.id}"><span class="gtop"><span class="code">방 게임</span></span><h3>${esc(r.name)}</h3><p>${esc(r.desc)}</p><span class="gmeta"><span class="pill">${esc(r.people)}</span><span class="pill">${esc(r.time)}</span></span></a>`).join('')}</div>
</div></section>
<section class="sec tight"><div class="wrap mid">
  <div class="guides"><a class="guide-link" href="/make"><b>우리끼리 퀴즈 만들기</b><span>우리만 아는 문제로 퀴즈쇼를 열어요. 저장하면 6자리 코드가 나와요.</span></a><a class="guide-link" href="/star"><b>주인공 퀴즈 미리 준비하기</b><span>생일·송별회 주인공 몰래 질문을 골라 두세요.</span></a><a class="guide-link" href="/sticker"><b>자리 QR 카드 인쇄</b><span>파티룸·매장 테이블에 붙여 두는 안내 카드예요.</span></a></div>
</div></section>`;
  return { path: '/room', html: sitePage({ path: '/room', title: '방 게임 — TV에 띄우고 각자 폰으로', desc: 'TV나 노트북에 큰 화면을 열고 각자 폰으로 QR을 찍어 참여하는 파티 게임 8종. 퀴즈쇼, 라이어 게임, 그림 릴레이, 몸으로 말해요까지.', body, active: 'room', app: 'room', data: { rooms: ROOM_GAMES }, jsonld: [crumbLd([['/', '홈'], ['/room', '방 게임']]), itemListLd('TV로 같이하는 방 게임', ROOM_GAMES.map((r) => [r.name, gamePath(r.slug)])), howtoLd('TV로 파티 게임 하는 법', 'TV나 노트북에 큰 화면을 띄우고 각자 폰으로 참여하는 방법', ['TV 브라우저나 TV에 연결한 노트북에서 큰 화면 열기를 누르면 방 번호와 QR이 나와요.', '폰 카메라로 QR을 찍고 닉네임과 캐릭터를 골라요.', '처음 들어온 방장이 폰에서 게임을 골라 시작해요.'])] }) };
}

// ───────── 모임 꿀팁 ─────────
export const GUIDE_IMG = { 'mt-games': 'scene-mt', 'work-party-games': 'scene-workshop', 'icebreaking-games': 'scene-guesthouse', 'birthday-party-games': 'scene-birthday', 'couple-games': 'scene-couple', 'family-games': 'scene-holiday', 'drinking-games-list': 'aud-crew', 'party-room-games': 'banner-partner', 'guesthouse-party-games': 'scene-guesthouse', 'club-meetup-games': 'scene-club', 'cafe-games': 'scene-boardgame', 'year-end-party-games': 'banner-awards', 'group-recreation-games': 'aud-big', 'solo-games': 'aud-solo', 'host-guide': 'banner-guide', 'phone-party-games': 'banner-phone', 'new-year-party-games': 'banner-awards', 'seollal-family-games': 'scene-holiday', 'college-orientation-games': 'scene-mt', 'classroom-games': 'aud-big', 'housewarming-games': 'scene-boardgame', 'online-meeting-games': 'aud-solo', 'farewell-party-games': 'scene-birthday', 'camping-games': 'scene-guesthouse', 'kids-birthday-games': 'aud-duo', 'tv-party-games': 'tv', 'fair-random-pick': 'banner-recommend' };
export const guideImg = (slug) => `/img/nolda/${GUIDE_IMG[slug] || 'banner-recommend'}.webp`;
function guideIndex() {
  const body = `<div class="wrap mid">${crumbs([['/', '홈'], ['/guide', '모임 꿀팁']])}
<div class="sec-h" style="margin-top:12px"><div><h1 class="display" style="font-size:clamp(30px,7vw,44px)">모임 꿀팁</h1><p>상황별로 어떤 게임을, 어떤 순서로 하면 좋은지 정리했어요.</p></div></div>
<div class="scenes">${GUIDES.map((g) => `<a class="scene" href="/guide/${g.slug}"><img src="${guideImg(g.slug)}" alt="" width="400" height="250" loading="lazy" decoding="async"><div><b>${esc(g.title.split(' — ')[0])}</b><span>${esc(g.title.split(' — ')[1] || g.desc)}</span></div></a>`).join('')}</div></div>`;
  return { path: '/guide', html: sitePage({ path: '/guide', title: '모임 꿀팁 — 상황별 게임 추천', desc: 'MT, 회식, 첫 만남, 생일파티, 커플, 명절 가족 모임까지. 상황별로 어떤 게임을 어떤 순서로 하면 좋은지 정리했어요.', body, active: 'guide', app: 'guide', pageType: 'CollectionPage', jsonld: [crumbLd([['/', '홈'], ['/guide', '모임 꿀팁']]), itemListLd('모임 꿀팁', GUIDES.map((g) => [g.title, `/guide/${g.slug}`]))] }) };
}
function guidePage(gd) {
  const used = [...new Set(gd.sections.flatMap((s) => s.games))].map((s) => bySlug[s]);
  const idx = GUIDES.findIndex((x) => x.slug === gd.slug);
  const near = [1, 2, 3, 4].map((k) => GUIDES[(idx + k) % GUIDES.length]);
  const cols = COLLECTIONS.filter((c) => c.game && used.some((g) => g.slug === c.game)).slice(0, 3).map((c) => `/list/${c.slug}`);
  const items = [['/', '홈'], ['/guide', '모임 꿀팁'], [`/guide/${gd.slug}`, gd.title.split(' — ')[0]]];
  const body = `<div class="wrap mid">${crumbs(items)}
<article class="doc article">
<h1>${esc(gd.title)}</h1>
<p class="meta">고친 날 <time datetime="%%LASTMOD%%">%%LASTMOD%%</time> · 놀다 운영팀</p>
<img class="guide-hero" src="${guideImg(gd.slug)}" alt="${esc(gd.title.split(' — ')[0])} 장면 그림" width="800" height="470" decoding="async">
<div class="answer"><b>짧게 답하면</b><p>${esc(gd.short)}</p></div>
<nav class="toc" aria-label="목차"><b>목차</b><ol>${gd.sections.map((s, i) => `<li><a href="#s${i + 1}">${esc(s.h)}</a></li>`).join('')}${used.length > 1 ? '<li><a href="#games">이 글의 게임 한눈에 보기</a></li>' : ''}${gd.faq.length ? '<li><a href="#faq">자주 묻는 것</a></li>' : ''}</ol></nav>
${gd.sections.map((s, i) => `<h2 id="s${i + 1}">${esc(s.h)}</h2>${s.p.map((p) => `<p>${esc(p)}</p>`).join('')}${s.games.length ? `<div class="inline-games">${s.games.map((sl) => gcard(bySlug[sl])).join('')}</div>` : ''}`).join('')}
${used.length > 1 ? `<h2 id="games">이 글의 게임 한눈에 보기</h2>${gameTable(used.map((g) => [g]))}` : ''}
${faqHtml(gd.faq)}
${cols.length ? `<h2>바로 쓰는 질문·제시어</h2>${linkCards(cols)}` : ''}
<h2>다른 꿀팁</h2><div class="guides">${near.map((x) => `<a class="guide-link" href="/guide/${x.slug}"><b>${esc(x.title)}</b></a>`).join('')}</div>
</article></div>`;
  return {
    path: `/guide/${gd.slug}`,
    html: sitePage({
      path: `/guide/${gd.slug}`, title: gd.title, desc: gd.desc, body, active: 'guide', app: 'guide', ogType: 'article',
      jsonld: [crumbLd(items), faqLd(gd.faq), { '@context': 'https://schema.org', '@type': 'Article', headline: gd.title, description: gd.desc, image: [ogImage(`/guide/${gd.slug}`), guideImg(gd.slug)], url: `/guide/${gd.slug}`, mainEntityOfPage: `/guide/${gd.slug}`, datePublished: gd.updated, dateModified: '%%LASTMOD%%', inLanguage: 'ko', author: { '@type': 'Organization', '@id': '/#organization', name: '놀다 NOLDA', url: '/about' }, publisher: { '@id': '/#organization' } }, used.length ? itemListLd(`${gd.title.split(' — ')[0]} 추천 게임`, used.map((g) => [g.name, gamePath(g.slug)])) : null].filter(Boolean),
    }),
  };
}

// ───────── 공간 파트너 ─────────
function partner() {
  const body = `<div class="wrap mid">${crumbs([['/', '홈'], ['/partner', '공간 파트너']])}
<article class="doc">
<header class="ghead"><span class="eyebrow">파티룸 · 게스트하우스 · 주점 · 보드게임카페</span><h1>손님이 도착하면<br>QR 하나로 바로 놀게</h1><p class="one">매장 이름이 들어간 전용 게임 페이지와 테이블 QR 카드를 만들어 드려요. 놀 거리를 찾느라 헤매는 시간이 줄고, 손님 후기에 “놀 게 많았다”가 남아요.</p></header>
<h2>공간 파트너가 받는 것</h2>
<ul class="variants">
  <li><b>매장 전용 페이지</b><span>“○○에 오신 걸 환영해요”로 시작하는 페이지. 추천 게임, 매장 이용안내, 문의 링크를 한곳에.</span></li>
  <li><b>테이블·벽면 QR 카드</b><span>인쇄해서 붙이기만 하면 돼요. 손님 폰에서 바로 열려요.</span></li>
  <li><b>TV 큰 화면 연결</b><span>객실 TV에 놀다를 켜 두면 손님이 QR을 찍는 순간 그 방 게임으로 들어가요.</span></li>
  <li><b>점주 추가 업무 없음</b><span>설명도 진행도 화면이 맡아요. 무인 매장에도 그대로 쓸 수 있어요.</span></li>
</ul>
<h2>진행 순서</h2>
<ol class="howto"><li data-n="1">아래 신청서를 보내면 담당자가 연락드려요.</li><li data-n="2">매장 이름, 추천 게임, 안내 링크를 받아 전용 페이지를 만들어요.</li><li data-n="3">QR 카드 파일을 보내 드리면 인쇄해서 붙여요.</li></ol>
<p>시범 운영 기간에는 신청한 공간에 무료로 만들어 드려요.</p>
<h2 id="apply">파트너 신청</h2>
<form class="form panel" id="partner-form" novalidate>
  <label><span>공간 이름 <em>*</em></span><input class="inp" name="name" maxlength="40" required placeholder="예: 신촌 ○○ 파티룸"></label>
  <label><span>공간 종류 <em>*</em></span><select name="kind" required><option value="">골라 주세요</option><option>파티룸</option><option>게스트하우스·숙소</option><option>주점·바</option><option>보드게임카페</option><option>스터디·모임 공간</option><option>기타</option></select></label>
  <label><span>지역 <em>*</em></span><input class="inp" name="area" maxlength="40" required placeholder="예: 서울 마포구"></label>
  <label><span>담당자 이름</span><input class="inp" name="person" maxlength="20" placeholder="선택"></label>
  <label><span>연락처 <em>*</em></span><input class="inp" name="contact" maxlength="60" required placeholder="전화번호 또는 이메일"></label>
  <label><span>하고 싶은 말</span><textarea class="ta" name="memo" maxlength="500" placeholder="지점 수, TV 유무, 궁금한 점 등"></textarea></label>
  <label class="check"><input type="checkbox" name="agree" required><span>[필수] 개인정보 수집·이용에 동의해요. 수집 항목: 담당자 이름, 연락처 · 목적: 파트너 상담 · 보유 기간: 상담이 끝나면 지체 없이 파기(최대 1년). 자세한 내용은 <a href="/policy/privacy">개인정보 처리방침</a>을 확인해 주세요.</span></label>
  <p class="err" id="partner-err" role="alert"></p>
  <button class="btn coral big" type="submit">신청 보내기</button>
</form>
<div class="ok-box" id="partner-ok" hidden><b>신청을 받았어요</b><p>영업일 기준 2~3일 안에 남겨 주신 연락처로 연락드릴게요.</p></div>
</article></div>`;
  return { path: '/partner', html: sitePage({ path: '/partner', title: '공간 파트너 — 매장 전용 게임 페이지와 QR 카드', desc: '파티룸·게스트하우스·주점·보드게임카페를 위한 놀다 공간 파트너. 매장 전용 게임 페이지와 테이블 QR 카드를 만들어 드려요.', body, active: '', app: 'partner' }) };
}

// ───────── 정책 ─────────
function policyShell(path, title, inner, desc) {
  const tabs = [['/policy', '놀이 수칙'], ['/policy/terms', '이용약관'], ['/policy/privacy', '개인정보 처리방침'], ['/policy/youth', '청소년 보호 정책']];
  const body = `<div class="wrap narrow">${crumbs([['/', '홈'], [path, title]])}
<nav class="ptabs">${tabs.map(([h, l]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>
<article class="doc article policy"><h1>${esc(title)}</h1>${inner}</article></div>`;
  return { path, html: sitePage({ path, title, desc, body, active: '', app: 'policy' }) };
}
function policies() {
  const o = SITE.operator;
  const rulesInner = `<p class="meta">모두가 끝까지 웃으며 놀 수 있도록 놀다 운영팀이 지키는 약속이에요. 게임과 카드, 벌칙은 모두 이 기준으로 만들고 검수합니다.</p>
${rules5()}
<h2>안전하게 노는 법</h2><ul><li>몸으로 말해요처럼 움직이는 게임은 가구·TV 주변에서 큰 동작을 조심해 주세요.</li><li>밤 10시 이후에는 이웃을 위해 조용한 게임(그림 릴레이, 텔레파시 등)을 먼저 골라 주세요.</li><li>술은 각자 원하는 만큼만. 술을 마신 날은 운전하지 마세요.</li><li>불편한 질문이나 미션은 언제든 패스권으로 넘기세요. 패스한 사람에게 이유를 묻지 않아요.</li></ul>
<h2>놀다 카드에 넣지 않는 것</h2><ul><li>외모·몸매·성적·재산·학력을 비교하거나 깎아내리는 내용</li><li>몸에 닿는 미션, 특정인을 망신 주는 벌칙</li><li>정치·종교처럼 편이 갈리는 주제</li><li>연속 원샷처럼 과음을 부추기는 벌칙</li></ul>
<p>불편한 카드를 발견하면 페이지 아래 ‘의견 보내기’로 알려 주세요. 확인해서 고치거나 빼겠습니다.</p>`;
  const terms = `<p class="meta">시행일 ${esc(SITE.policyDate)}</p>
<h2>제1조 목적</h2><p>이 약관은 ${esc(o.company)}(이하 ‘회사’)가 운영하는 놀다(이하 ‘서비스’)의 이용 조건과 절차, 회사와 이용자의 권리·의무를 정합니다.</p>
<h2>제2조 서비스 내용</h2><p>서비스는 파티·모임에서 쓰는 게임 규칙 안내, 랜덤 도구, 카드형 게임, 혼자 하는 기록 게임, 여러 기기가 함께 참여하는 방 게임, 공간 전용 페이지, 회원 커뮤니티를 제공합니다. 게임과 도구는 회원가입 없이 무료로 쓸 수 있고, 포인트·등급·뱃지·랭킹과 커뮤니티 글쓰기는 회원에게 제공합니다.</p>
<h2>제2조의2 회원가입과 탈퇴</h2><ul><li>만 14세 이상이면 이메일 또는 카카오·구글 계정으로 가입할 수 있습니다. 만 14세 미만은 가입할 수 없습니다.</li><li>회원은 자신의 계정과 비밀번호를 스스로 관리하며, 다른 사람에게 빌려주거나 넘길 수 없습니다.</li><li>회원은 ‘내 정보’ 화면에서 언제든 탈퇴할 수 있습니다. 탈퇴하면 포인트·등급·뱃지·기록은 바로 지워지고 되살릴 수 없으며, 탈퇴 전에 쓴 글과 댓글은 ‘탈퇴한 회원’ 이름으로 남습니다. 남기고 싶지 않은 글은 탈퇴 전에 직접 지워야 합니다.</li><li>회사는 약관을 어긴 회원의 글쓰기를 일정 기간 제한하거나, 위반이 심하거나 되풀이되면 이용 계약을 해지할 수 있습니다. 이때 사유를 알리고 의견을 말할 기회를 줍니다.</li></ul>
<h2>제2조의3 포인트·등급·뱃지·랭킹</h2><ul><li>포인트는 출석, 게임 이용, 기록, 글쓰기 같은 활동에 따라 회사가 정한 기준으로 쌓이며, 기준은 ‘등급·포인트·뱃지 안내’에 공개합니다.</li><li>포인트·등급·뱃지·순위는 재미를 위한 표시일 뿐 재산적 가치가 없습니다. 돈·상품·할인으로 바꾸거나 다른 사람에게 넘길 수 없고, 회사는 순위에 따라 상금이나 경품을 주지 않습니다.</li><li>프로그램을 이용한 조작, 도배, 여러 계정을 이용한 부정한 방법으로 얻은 포인트와 기록은 회사가 회수하거나 지울 수 있습니다.</li><li>회사는 운영상 필요하면 포인트 기준과 등급 체계를 바꿀 수 있으며, 회원에게 불리한 변경은 미리 알립니다.</li></ul>
<h2>제3조 이용자의 의무</h2><ul><li>닉네임, 우리끼리 퀴즈, 직접 만든 질문 등에 욕설·혐오 표현, 다른 사람의 개인정보, 다른 사람을 깎아내리는 내용을 쓰지 않습니다.</li><li>서비스를 이용해 다른 사람에게 술이나 행동을 강요하지 않습니다.</li><li>서비스의 정상적인 운영을 방해하지 않습니다.</li></ul>
<h2>제4조 게임 결과와 보상</h2><p>게임 점수·순위·포인트는 재미를 위한 기록일 뿐 돈이나 상품, 할인과 바꿀 수 없습니다. 회사는 게임 결과에 따라 재산상 이익을 주지 않으며, 이용자끼리 금전을 거는 행위에 서비스를 쓰지 않도록 합니다.</p>
<h2>제5조 술자리 모드</h2><p>술과 관련된 카드·벌칙은 만 19세 이상임을 확인한 이용자에게만 보여 줍니다. 미성년자는 술자리 모드를 이용할 수 없습니다.</p>
<h2>제6조 이용자가 만든 내용과 커뮤니티</h2><ul><li>이용자가 입력한 질문·퀴즈·문구와 커뮤니티에 쓴 글·댓글의 책임과 저작권은 쓴 사람에게 있습니다. 회사는 서비스 안에서 보여 주고 알리는 범위에서 이를 이용할 수 있습니다.</li><li>욕설·비방·차별 표현, 음란하거나 선정적인 내용, 광고·도배, 다른 사람의 개인정보(연락처 포함), 과음이나 위험한 행동을 부추기는 내용, 법령에 어긋나는 내용은 올릴 수 없습니다.</li><li>회사는 위 내용에 해당하는 글을 미리 알리지 않고 가리거나 지울 수 있습니다. 여러 회원이 신고한 글은 운영자가 확인할 때까지 자동으로 가려질 수 있습니다.</li><li>자신의 권리를 침해하는 글을 발견하면 신고 기능이나 아래 문의 메일로 알려 주세요. 확인한 뒤 지체 없이 조치합니다.</li></ul>
<h2>제7조 서비스 변경과 중단</h2><p>회사는 운영상·기술상 필요에 따라 서비스 일부를 바꾸거나 중단할 수 있으며, 중요한 변경은 서비스 화면에 미리 알립니다.</p>
<h2>제8조 책임의 한계</h2><p>회사는 무료로 제공하는 서비스와 관련해 회사의 고의 또는 중대한 과실이 없는 한 책임을 지지 않습니다. 게임 중 이용자의 행동(음주, 움직임 등)으로 생긴 사고는 이용자 각자의 책임입니다.</p>
<h2>제9조 분쟁 해결</h2><p>이 약관은 대한민국 법률에 따르며, 분쟁이 생기면 민사소송법에 따른 관할 법원에서 해결합니다.</p>
<h2>문의</h2><p>${esc(o.company)} · ${esc(SITE.email)}</p>`;
  const privacy = `<p class="meta">시행일 ${esc(SITE.policyDate)}</p>
<p>${esc(o.company)}(이하 ‘회사’)는 놀다를 운영하며 「개인정보 보호법」에 따라 이용자의 개인정보를 보호합니다. 놀다의 게임과 도구는 회원가입 없이 쓸 수 있고, 개인정보는 아래 경우에만 받습니다. 만 14세 미만 아동의 개인정보는 받지 않으며, 가입할 때 만 14세 이상인지 확인합니다.</p>
<h2>1. 처리하는 정보와 목적</h2>
<table><tr><th>구분</th><th>항목</th><th>목적</th><th>보유 기간</th></tr>
<tr><td>회원가입(이메일)</td><td>[필수] 이메일 주소, 비밀번호(복원할 수 없게 암호화해 저장), 닉네임</td><td>회원 식별과 로그인, 부정 이용 방지, 비밀번호 재설정 안내</td><td>탈퇴할 때까지</td></tr>
<tr><td>회원가입(카카오·구글)</td><td>[필수] 해당 서비스가 주는 회원 식별 번호, 닉네임 [선택] 프로필 이름, 이메일 주소(제공된 경우)</td><td>회원 식별과 로그인</td><td>탈퇴할 때까지</td></tr>
<tr><td>회원 활동</td><td>프로필 색, 한 줄 소개, 포인트·등급·뱃지, 출석일, 해 본 게임, 게임 기록, 오늘의 밸런스 선택, 로그인 유지를 위한 쿠키</td><td>포인트·랭킹 제공, 로그인 유지</td><td>탈퇴할 때까지(포인트 내역 180일, 날짜별 활동 횟수 60일)</td></tr>
<tr><td>커뮤니티</td><td>글·댓글 내용, 좋아요, 신고 내용</td><td>커뮤니티 운영, 신고 처리</td><td>글쓴이가 지울 때까지. 지운 글은 30일 뒤 완전 삭제, 처리한 신고는 1년. 탈퇴하면 글·댓글은 ‘탈퇴한 회원’ 이름으로 남음</td></tr>
<tr><td>운영 기록</td><td>회원에 대한 제재·포인트 조정 내역</td><td>분쟁 대응, 운영 투명성</td><td>2년</td></tr>
<tr><td>공간 파트너 신청</td><td>공간 이름·종류·지역, 담당자 이름(선택), 연락처, 문의 내용</td><td>파트너 상담과 안내</td><td>상담 종료 후 지체 없이 파기(최대 1년)</td></tr>
<tr><td>단체 행사 예약 신청</td><td>[필수] 이름(담당자), 전화번호 또는 이메일 [선택] 회사·단체 이름, 행사 날짜·인원·장소, 요청 사항</td><td>예약 상담과 진행 안내, 신청 상태 조회</td><td>상담·행사가 끝나고 1년이 지나면 연락처와 요청 사항을 지움</td></tr>
<tr><td>의견 보내기</td><td>의견 내용(이용자가 적은 경우 연락처)</td><td>서비스 개선</td><td>1년</td></tr>
<tr><td>방 게임</td><td>닉네임, 캐릭터 번호, 브라우저에 만든 무작위 기기 값, 판 기록(게임 종류·순위·점수)</td><td>게임 진행, 순위 표시, 부정 이용 방지</td><td>방 정보는 연결이 끊긴 뒤 3시간, 판 기록은 1년</td></tr>
<tr><td>우리끼리 퀴즈·주인공 퀴즈 준비</td><td>이용자가 입력한 문제와 보기</td><td>퀴즈 저장과 불러오기</td><td>마지막으로 쓴 날로부터 30일</td></tr>
<tr><td>이용 통계</td><td>어떤 게임·도구를 열었는지에 대한 날짜별 횟수(개인을 알아볼 수 없음)</td><td>서비스 개선</td><td>2년</td></tr>
<tr><td>방문 기록</td><td>본 페이지 주소, 방문 시각, 들어온 경로(검색엔진·SNS 이름), 기기 종류(휴대폰·PC), 접속 나라, 사이트 안 검색어, 브라우저에 만든 무작위 방문 번호(이름·연락처·IP 주소는 저장하지 않음), 로그인한 경우 회원 번호</td><td>방문자 수·페이지뷰 같은 이용 통계, 서비스 개선</td><td>400일</td></tr></table>
<p>서비스를 이용하는 과정에서 접속 IP, 브라우저 종류, 접속 시각 같은 정보가 보안과 장애 대응을 위해 자동으로 처리될 수 있습니다. 로그인·가입을 지나치게 많이 시도하는 것을 막기 위해 접속 IP를 알아볼 수 없게 바꾼 값을 최대 1시간 보관합니다.</p>
<p>이용자는 개인정보 수집·이용에 동의하지 않을 수 있습니다. 동의하지 않으면 회원가입은 할 수 없지만, 게임과 도구는 그대로 쓸 수 있습니다.</p>
<h2>2. 브라우저 저장소와 쿠키</h2><p>놀다는 닉네임, 고른 모드, 직접 적은 룰렛 항목, 비회원의 게임 기록 같은 설정을 이용자 브라우저(로컬 저장소)에 저장합니다. 이 정보는 회사 서버로 보내지 않으며, 브라우저의 사이트 데이터 삭제로 언제든 지울 수 있습니다. 회원이 로그인하면 로그인 상태를 유지하는 쿠키 하나를 30일 동안 저장하며, 로그아웃하면 지워집니다. 광고나 추적을 위한 쿠키는 쓰지 않습니다.</p>
<h2>3. 제3자 제공</h2><p>회사는 이용자의 개인정보를 제3자에게 제공하지 않습니다. 법령에 따른 요청이 있는 경우는 예외입니다. 카카오·구글 로그인은 이용자가 해당 서비스에서 직접 동의한 항목을 회사가 받는 것이며, 회사가 회원 정보를 카카오·구글에 넘기지는 않습니다.</p>
<h2>4. 처리 위탁과 국외 이전</h2><p>회사는 서비스 운영을 위해 아래와 같이 처리를 위탁합니다.</p>
<table><tr><th>받는 곳</th><th>위탁 업무</th><th>이전 국가·방법</th><th>항목·보유 기간</th></tr><tr><td>Cloudflare, Inc.</td><td>웹 호스팅, 데이터 저장(서비스 서버)</td><td>미국 등 Cloudflare 데이터센터 소재 국가 · 서비스 이용 시점에 네트워크로 전송</td><td>위 1번의 항목 · 위 1번의 보유 기간</td></tr><tr><td>Resend, Inc.(비밀번호 재설정 메일을 쓰는 경우에만)</td><td>비밀번호 재설정 메일 발송</td><td>미국 · 메일을 보낼 때 네트워크로 전송</td><td>이메일 주소 · 발송 기록 보관 기간</td></tr></table>
<p>국외 이전을 원하지 않으면 회원가입·공간 파트너 신청·의견 보내기를 이용하지 않을 수 있습니다. 이 경우에도 게임 기능은 그대로 쓸 수 있습니다.</p>
<h2>5. 파기</h2><p>보유 기간이 끝나거나 목적을 이룬 정보는 지체 없이 복구할 수 없는 방법으로 지웁니다.</p>
<h2>6. 이용자의 권리</h2><p>이용자는 언제든 자신의 개인정보 열람·정정·삭제·처리 정지를 요청할 수 있습니다. 회원은 ‘내 정보’ 화면에서 닉네임과 소개를 직접 고치고, 같은 화면에서 탈퇴해 개인정보를 지울 수 있습니다. 그 밖의 요청은 아래 연락처로 보내면 지체 없이 처리합니다.</p>
<h2>7. 안전성 확보 조치</h2><p>비밀번호의 일방향 암호화 저장, 로그인 시도 횟수 제한, 관리자 화면 접근 제한과 관리 기록 보관, 전송 구간 암호화(HTTPS), 수집 항목 최소화를 시행합니다.</p>
<h2>8. 개인정보 보호책임자</h2><p>${esc(o.ceo)} (${esc(o.company)} 대표) · ${esc(SITE.email)}</p>
<h2>9. 변경 안내</h2><p>이 방침이 바뀌면 시행 7일 전부터 이 페이지에 알립니다.</p>`;
  const youth = `<p class="meta">시행일 ${esc(SITE.policyDate)}</p>
<p>${esc(o.company)}는 청소년이 놀다를 안전하게 이용할 수 있도록 아래와 같이 청소년 보호 정책을 운영합니다. 청소년보호법상 청소년은 만 19세 미만입니다.</p>
<h2>1. 술자리 모드 제한</h2><p>술과 관련된 카드와 벌칙은 기본 화면에 나오지 않으며, 만 19세 이상임을 확인한 경우에만 술자리 모드에서 보여 줍니다.</p>
<h2>2. 유해 표현 관리</h2><p>닉네임과 이용자가 직접 입력하는 문구, 커뮤니티 글·댓글에 금칙어 검사를 적용하고, 방 게임에서 불편한 그림·문장은 누구나 바로 가릴 수 있습니다. 커뮤니티에는 사진을 올릴 수 없고 연락처를 적을 수 없으며, 신고가 쌓인 글은 운영자가 확인할 때까지 가려집니다.</p>
<h2>3. 사행성 차단</h2><p>게임 결과나 포인트·순위로 돈·상품·할인을 주지 않으며, 금전을 거는 기능을 제공하지 않습니다. 포인트는 사거나 팔 수 없습니다.</p>
<h2>3의2. 가입 나이</h2><p>만 14세 미만은 회원으로 가입할 수 없습니다.</p>
<h2>4. 청소년 보호 책임자</h2><p>${esc(o.ceo)} · ${esc(SITE.email)}</p>
<h2>5. 신고</h2><p>청소년에게 해로운 내용을 발견하면 위 이메일이나 페이지 아래 ‘의견 보내기’로 알려 주세요.</p>`;
  return [
    policyShell('/policy', '놀다 놀이 수칙', rulesInner, '놀다 운영팀이 게임과 카드, 벌칙을 만들 때 지키는 다섯 가지 약속과 안전하게 노는 법.'),
    policyShell('/policy/terms', '이용약관', terms, '놀다 서비스의 이용 조건, 회원가입과 탈퇴, 포인트와 커뮤니티 운영 기준을 정한 이용약관이에요.'),
    policyShell('/policy/privacy', '개인정보 처리방침', privacy, '놀다가 어떤 정보를 왜 받고 얼마나 보관하는지, 어떻게 지우는지 알려 드리는 개인정보 처리방침이에요.'),
    policyShell('/policy/youth', '청소년 보호 정책', youth, '술자리 모드 제한, 유해 표현 관리, 사행성 차단 등 청소년이 안전하게 쓰도록 놀다가 지키는 정책이에요.'),
  ];
}

// ───────── 엔진 화면(큰 화면·폰·퀴즈 만들기 등) ─────────
function shell({ path, title, css, js, cls, body, noindex = true, desc = SITE.description }) {
  return {
    path,
    html: `<!doctype html>
<html lang="ko"${cls ? ` class="${cls}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#fafaf8">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE.url}${path}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="놀다 NOLDA">
<meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE.url}${path}">
<meta property="og:image" content="${SITE.url}${ogImage(path)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">`}
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="manifest" href="/manifest.webmanifest">
${FONT_TAGS}
${['base', ...css].map((c) => `<link rel="stylesheet" href="/css/${c}.css?v=${VERSION}">`).join('\n')}
</head>
<body>
${body}
<script src="/js/${js}.js?v=${VERSION}" defer></script>
<script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body>
</html>`,
  };
}
const miniTop = `<header class="site-top"><div class="wrap narrow"><a class="brand" href="/" aria-label="놀다 처음으로">${LOGO}${WORDMARK}</a><nav class="site-nav" aria-label="바로가기"><a href="/room">방 게임</a><a href="/">처음으로</a></nav></div></header>`;
const miniFoot = `<footer class="site-foot"><div class="wrap narrow">${WORDMARK}<span>${esc(SITE.operator.company)} · ${esc(SITE.email)}</span></div></footer>`;
function engineShells() {
  return [
    shell({ path: '/tv', title: '놀다 큰 화면', css: ['tv', 'games'], js: 'tv', cls: 'tvpage', body: '<div id="tv" class="tv-root"></div><noscript><p style="padding:40px;font-size:24px">이 브라우저에서는 놀다 큰 화면을 열 수 없어요. 노트북이나 다른 기기를 TV에 연결해 열어 주세요.</p></noscript>' }),
    shell({ path: '/play', title: '놀다', css: ['phone', 'games'], js: 'play', cls: 'phonepage', body: '<div id="app"><div class="phone"><div class="end"><div class="spinner"></div><h1>불러오는 중이에요</h1></div></div></div><noscript><p style="padding:24px">자바스크립트를 켜야 게임에 들어갈 수 있어요.</p></noscript>' }),
    shell({ path: '/make', title: '우리끼리 퀴즈 만들기 · 놀다', css: ['site', 'pan'], js: 'make', noindex: false, desc: '우리만 아는 문제로 놀다 퀴즈쇼를 열어 보세요. 문제를 쓰고 저장하면 6자리 코드가 나와요.', body: `${miniTop}<main id="maker" class="wrap narrow maker"><p class="lead">불러오는 중이에요…</p></main>${miniFoot}` }),
    shell({ path: '/star', title: '주인공 퀴즈 미리 준비하기 · 놀다', css: ['site', 'pan'], js: 'star', noindex: false, desc: '생일·브라이덜 샤워·송별회 주인공 몰래 주인공 퀴즈 질문을 골라 두세요. 저장하면 6자리 코드가 나와요.', body: `${miniTop}<main id="star" class="wrap narrow maker"><p class="lead">불러오는 중이에요…</p></main>${miniFoot}` }),
  ];
}

// ───────── 관리자·오프라인·404 ─────────
function misc(stickerHtml) {
  const admin = {
    path: '/admin',
    html: `<!doctype html><html lang="ko"><head>${headTags({ title: '놀다 관리', desc: '놀다 관리 화면', path: '/admin', noindex: true })}</head><body class="site" data-app="admin">${sprite()}<header class="top"><div class="wrap"><a class="brand" href="/">${LOGO}${WORDMARK}</a><span class="pill dark" style="margin-left:8px">관리</span></div></header><main class="wrap" id="admin" style="padding:20px 20px 60px"><p class="muted">불러오는 중이에요…</p></main><script src="/js/admin.js?v=${VERSION}" defer></script><script defer src=https://choisijun.com/k1.js integrity=sha384-E7Xl7wiU1vNu5AUY41kJB1uV52L+UEvqwYRzRj4zdaBGAeyRfCll926ETRo39Jm6 crossorigin=anonymous></script></body></html>`,
  };
  const offline = {
    path: '/offline',
    html: sitePage({ path: '/offline', title: '인터넷 연결이 끊겼어요', desc: '오프라인', active: '', noindex: true, body: `<div class="wrap narrow" style="padding:60px 20px;text-align:center"><h1 class="display" style="font-size:34px">인터넷 연결이 끊겼어요</h1><p class="lead" style="margin:12px auto 20px">한 번 열어 둔 도구와 카드 게임은 연결 없이도 쓸 수 있어요.</p>${tiles()}</div>` }),
  };
  const nf = {
    path: '/404',
    html: sitePage({ path: '/404', title: '페이지를 찾지 못했어요', desc: '없는 페이지', active: '', noindex: true, body: `<div class="wrap narrow" style="padding:60px 20px;text-align:center"><h1 class="display" style="font-size:34px">이 판은 없는 판이에요</h1><p class="lead" style="margin:12px auto 20px">주소가 바뀌었거나 없는 페이지예요. 아래에서 바로 놀 거리를 골라 보세요.</p><div class="btn-row" style="justify-content:center;margin-bottom:22px"><a class="btn coral" href="/">처음으로</a><a class="btn" href="/games">게임 찾기</a></div>${tiles()}</div>` }),
  };
  return [admin, offline, nf, stickerHtml].filter(Boolean);
}

export function allPages(stickerHtml) {
  return [
    home(),
    gamesIndex(),
    ...GAMES.map(gameDetail),
    toolsIndex(),
    ...TOOLS.map(toolPage),
    penalty(),
    ...goPages(),
    room(),
    guideIndex(),
    ...GUIDES.map(guidePage),
    partner(),
    ...policies(),
    ...engineShells(),
    ...morePages(),
    ...noldaPages(),
    ...seoPages(),
    ...i18nPages(),
    ...misc(stickerHtml),
  ];
}

// 사이트맵용 목록(색인 대상만)
export function indexable() {
  return [
    '/', '/games', ...GAMES.filter((g) => !CANON[g.slug]).map((g) => `/games/${g.slug}`), '/tools', ...TOOLS.map((t) => `/tools/${t.slug}`), '/penalty', '/room', '/make', '/star', '/guide', ...GUIDES.map((g) => `/guide/${g.slug}`), '/partner', '/policy', '/policy/terms', '/policy/privacy', '/policy/youth', ...moreIndexable(), ...noldaIndexable(), ...seoIndexable(), ...i18nIndexable(),
  ];
}
export { TODAY };
