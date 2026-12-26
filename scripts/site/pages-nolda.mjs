// 놀다 추가 페이지: 단체 행사 예약, 검색, 모임 플래너, 놀다 소개
import { esc, icon, sitePage } from './layout.mjs';
import { SITE } from '../../site.config.mjs';
import { GAMES, ROOM_GAMES, catLabel } from '../../content/catalog.mjs';
import { GUIDES } from '../../content/guides.mjs';
import { SOLO, BADGES, LEVELS } from '../../content/levels.mjs';
import { crumbs, crumbLd, faqLd, faqHtml, gimg, orgLd } from './parts.mjs';
import { linkCards } from './pages-seo.mjs';
import { COLLECTIONS, countOf } from '../../content/collections.mjs';
import { PLAYERS } from '../../content/players.mjs';
import { gamePath } from '../../content/canon.mjs';
import { BOOK_TYPES, BOOK_KINDS } from '../../src/nolda-labels.js';

const compactLite = () => GAMES.map((g) => ({ s: g.slug, n: g.name, c: g.cat, min: g.min, max: g.max, m: g.mins, rel: g.rel, d: g.drink ? 1 : 0, p: g.pop }));
const hero = (img, title, lead, cls = '') => `<section class="wrap"><div class="pagehero ${cls}" style="background-image:url('/img/nolda/${img}.webp')"><h1>${title}</h1><p>${lead}</p></div></section>`;

// ───────── 단체 행사 예약 ─────────
const BOOK_FAQ = [
  { q: '몇 명부터 신청할 수 있나요?', a: '인원 제한은 따로 없어요. 열 명 안팎의 팀 회식부터 수백 명이 모이는 송년회까지 인원에 맞춰 게임 구성을 달리 제안해 드려요.' },
  { q: '비용은 어떻게 되나요?', a: '놀다의 게임과 도구는 누구나 무료로 쓸 수 있어요. 맞춤 퀴즈 제작이나 진행자 방문처럼 따로 준비가 필요한 경우에만 인원, 시간, 지역을 확인한 뒤 비용을 안내해 드리고, 안내를 듣고 결정하셔도 돼요.' },
  { q: '무엇을 준비하면 되나요?', a: '참가자 각자의 휴대폰과 와이파이, 그리고 다 같이 볼 TV나 빔프로젝터 한 대면 충분해요. 큰 화면이 없으면 휴대폰 한 대로 진행하는 구성으로 바꿔 드려요.' },
  { q: '술 없는 행사도 괜찮나요?', a: '네. 놀다의 기본 벌칙과 미션은 술이 없어요. 회사 행사나 학교 행사라면 지목형 질문과 신체 접촉이 있는 게임도 빼고 구성해요.' },
  { q: '신청한 내용을 바꾸거나 취소하려면요?', a: '접수번호와 함께 이메일로 알려 주시거나, 연락드릴 때 말씀해 주세요. 신청만으로는 비용이 생기지 않아요.' },
];
function book() {
  const items = [['/', '홈'], ['/book', '단체 행사 예약']];
  const body = `${hero('banner-awards', '송년회·워크숍 게임,<br>놀다에 맡기세요', '인원과 날짜만 남기면 행사 성격에 맞는 게임 구성과 진행 방법을 상담해 드려요. 신청만으로는 비용이 생기지 않아요.')}
<div class="wrap mid">${crumbs(items)}
<section class="sec tight"><h2 class="slant" style="font-size:28px">이렇게 진행돼요</h2>
<ol class="steps-line" style="margin-top:14px"><li><b>신청 남기기</b><span>행사 날짜, 인원, 분위기를 적어 주세요.</span></li><li><b>담당자 연락</b><span>남긴 연락처로 필요한 내용을 여쭤봐요.</span></li><li><b>구성 제안</b><span>시간표와 게임, 시상 구성을 정리해 드려요.</span></li><li><b>행사 당일</b><span>큰 화면과 휴대폰으로 함께 참여해요.</span></li></ol></section>
<section class="sec tight"><h2 class="slant" style="font-size:28px">이런 도움을 드려요</h2>
<div class="pkgs" style="margin-top:14px">
<div class="pkg"><h3>게임 구성표</h3><p class="muted">직접 진행하실 때</p><ul><li>행사 성격과 인원에 맞춘 게임 순서</li><li>사회자 진행 멘트와 시간 배분</li><li>TV 방 게임 세팅 안내</li></ul></div>
<div class="pkg hot"><h3>맞춤 퀴즈쇼</h3><p class="muted">우리 회사·우리 팀 이야기로</p><ul><li>미리 받은 문제로 OX·퀴즈쇼 구성</li><li>팀 점수판과 시상 순서</li><li>행사 당일 큰 화면 진행</li></ul></div>
<div class="pkg"><h3>진행자 방문</h3><p class="muted">현장 진행까지 맡기실 때</p><ul><li>진행자가 현장에서 직접 진행</li><li>장비 점검과 리허설</li><li>지역·인원에 따라 상담 후 안내</li></ul></div>
</div></section>
<section class="sec tight" id="apply"><div class="form-card">
<h2 class="slant" style="font-size:28px">예약 신청</h2>
<form id="bookf" class="form-grid" style="margin-top:14px" novalidate>
  <div class="field"><span>신청 종류<em class="req">*</em></span><div class="radios">${Object.entries(BOOK_TYPES).map(([k, v], i) => `<label><input type="radio" name="type" value="${k}"${i === 0 ? ' checked' : ''}>${esc(v)}</label>`).join('')}</div></div>
  <div class="form-grid two">
    <div class="field"><label for="b-kind">행사 종류</label><select id="b-kind" name="kind">${BOOK_KINDS.map((k) => `<option>${esc(k)}</option>`).join('')}</select></div>
    <div class="field"><label for="b-date">행사 날짜</label><input id="b-date" name="date" type="date"><small>아직 정해지지 않았으면 비워 두세요.</small></div>
    <div class="field"><label for="b-people">예상 인원</label><input id="b-people" name="people" type="number" min="1" max="5000" inputmode="numeric" placeholder="예: 40"></div>
    <div class="field"><label for="b-place">장소·지역</label><input id="b-place" name="place" maxlength="60" placeholder="예: 서울 강남구, 회사 대회의실"></div>
    <div class="field"><label for="b-name">이름(담당자)<em class="req">*</em></label><input id="b-name" name="name" maxlength="30" autocomplete="name" required></div>
    <div class="field"><label for="b-org">회사·단체 이름</label><input id="b-org" name="org" maxlength="60" autocomplete="organization"></div>
    <div class="field"><label for="b-phone">전화번호</label><input id="b-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000"></div>
    <div class="field"><label for="b-email">이메일</label><input id="b-email" name="email" type="email" autocomplete="email" placeholder="name@example.com"><small>전화번호와 이메일 중 하나는 꼭 적어 주세요.</small></div>
  </div>
  <div class="field"><label for="b-msg">요청 사항</label><textarea id="b-msg" name="msg" maxlength="1000" placeholder="행사 분위기, 진행 시간, 꼭 넣고 싶은 순서(시상, 경품 추첨 등)를 자유롭게 적어 주세요."></textarea></div>
  <input type="text" name="hp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px">
  <label class="agree"><input type="checkbox" name="agree" value="1"><span>[필수] 개인정보 수집·이용에 동의해요. 수집 항목은 이름, 연락처(전화번호·이메일), 회사·단체 이름이고 예약 상담에만 써요. 상담이 끝나고 1년이 지나면 지워요. 자세한 내용은 <a href="/policy/privacy">개인정보 처리방침</a>을 봐 주세요.</span></label>
  <button class="btn coral lg" type="submit">예약 신청하기</button>
</form>
<div id="book-done" class="done-box" hidden><b style="font-size:20px">신청이 접수됐어요</b><div class="code" id="book-code"></div><p class="muted">접수번호를 적어 두세요. 아래에서 접수번호와 연락처 끝 네 자리로 진행 상태를 볼 수 있어요. 로그인한 채로 신청했다면 내 정보에도 보여요.</p></div>
</div></section>
<section class="sec tight"><div class="form-card"><h2 style="font-size:20px;font-weight:900">신청 상태 확인</h2>
<form id="bookc" class="form-grid two" style="margin-top:12px"><div class="field"><label for="c-code">접수번호</label><input id="c-code" name="code" maxlength="8" placeholder="예: K7P2QD" style="text-transform:uppercase"></div><div class="field"><label for="c-tail">연락처 끝 네 자리</label><input id="c-tail" name="tail" maxlength="4" inputmode="numeric" placeholder="전화번호 끝 4자리"></div><button class="btn" type="submit">확인하기</button></form>
<div id="bookc-out" class="i18n-note" style="margin-top:12px" hidden></div></div></section>
${faqHtml(BOOK_FAQ)}
<section class="sec tight doc"><h2>행사 준비에 도움이 되는 글</h2>${linkCards(['/guide/year-end-party-games', '/guide/new-year-party-games', '/guide/group-recreation-games', '/players/50'])}</section>
<p class="muted" style="margin-top:18px">공간을 운영하시나요? 매장 전용 게임 페이지는 <a href="/partner">공간 파트너</a>에서 따로 신청해 주세요.</p>
</div>`;
  return {
    path: '/book',
    html: sitePage({
      path: '/book', title: '단체 행사 게임 진행 예약 — 송년회·워크숍·MT 레크리에이션 상담', desc: '송년회, 워크숍, MT, 동호회 행사에 맞는 게임 구성과 맞춤 퀴즈쇼, 진행자 방문을 상담해 드려요. 인원과 날짜만 남기면 담당자가 연락드려요.', body, active: 'book', app: 'book',
      jsonld: [crumbLd(items), faqLd(BOOK_FAQ), { '@context': 'https://schema.org', '@type': 'Service', name: '놀다 단체 행사 게임 진행', serviceType: '레크리에이션·행사 게임 진행 상담', url: '/book', provider: { '@id': '/#organization' }, areaServed: { '@type': 'Country', name: '대한민국' }, description: '송년회·워크숍·MT·동호회 행사 게임 구성, 맞춤 퀴즈쇼, 진행자 방문 상담' }],
    }),
  };
}

// ───────── 검색 ─────────
const TOOL_ITEMS = [
  ['/tools/ladder', '사다리타기', '당번·순서 정하기'], ['/tools/roulette', '룰렛 돌리기', '항목을 적고 돌리는 돌림판'], ['/tools/pick', '제비뽑기·폭탄 돌리기', '복불복 한 명 뽑기'], ['/tools/finger', '손가락 뽑기', '화면에 손가락을 올리면 한 명 선택'], ['/tools/bottle', '병 돌리기', '화면 속 병이 가리키는 사람'], ['/tools/team', '팀 나누기', '인원수만 넣으면 고른 팀'], ['/tools/order', '순서 정하기', '발표·게임 순서 무작위'], ['/tools/draw', '행운 번호 추첨', '경품 추첨 번호 뽑기'], ['/tools/yut', '윷 던지기', '윷놀이 윷 대신'], ['/tools/timer', '타이머', '큰 글씨 제한 시간'], ['/tools/score', '점수판', '팀 점수 기록'], ['/penalty', '벌칙 룰렛', '술 없는 벌칙부터 매운맛까지'],
  ['/planner', '모임 플래너', '모임 진행표 만들기'], ['/book', '단체 행사 예약', '송년회·워크숍 진행 상담'], ['/room', 'TV로 같이하기', '큰 화면 + 각자 폰 방 게임'], ['/make', '우리끼리 퀴즈 만들기', '우리 문제로 퀴즈쇼'], ['/community', '커뮤니티', '게임 후기·우리 룰'], ['/rank', '랭킹', '이번 주 포인트 순위'], ['/level', '등급·포인트·뱃지', '활동하고 등급 올리기'], ['/partner', '공간 파트너', '파티룸·게스트하우스 QR 카드'],
];
function search() {
  const items = [
    ...GAMES.map((g) => ({ t: g.name, a: (g.alias || []).join(' '), d: g.oneLine, k: `${catLabel(g.cat)} ${g.min}명 ${g.max}명 ${g.drink ? '술게임' : ''} ${(g.aud || []).join(' ')}`, g: `게임 · ${catLabel(g.cat)}`, h: gamePath(g.slug), i: gimg(g.slug), p: g.pop })),
    ...GUIDES.map((g) => ({ t: g.title, d: g.desc, k: g.short, g: '모임 꿀팁', h: `/guide/${g.slug}`, i: '', p: 50 })),
    ...COLLECTIONS.map((c) => ({ t: c.name, d: `${c.title.split(' — ')[1] || ''} · ${countOf(c)}${c.unit}`, k: c.desc, g: '질문·제시어', h: `/list/${c.slug}`, i: '', p: 55 })),
    ...PLAYERS.map((p) => ({ t: `${p.n}명 게임 추천`, d: p.desc, k: `${p.n}인 ${p.label} 인원`, g: '인원별', h: `/players/${p.n}`, i: '', p: 45 })),
    ...TOOL_ITEMS.map(([h, t, d]) => ({ t, d, g: '도구·메뉴', h, i: '', p: 40 })),
  ];
  const tags = ['술게임', '아이스브레이킹', 'MT', '회식', '커플', '가족', '2명', '단체', '사다리', '룰렛', '퀴즈', 'ㄹㅇ'];
  const body = `<div class="wrap mid">${crumbs([['/', '홈'], ['/search', '검색']])}
<h1 class="display" style="font-size:clamp(30px,7vw,44px);margin-top:12px">무엇을 하고 놀까요?</h1>
<form id="sform" class="sbox" role="search" style="margin-top:14px"><label class="sr" for="sq">게임·꿀팁·도구 검색</label><input id="sq" type="search" name="q" placeholder="게임 이름, 상황, 초성(ㄹㅇ)으로 찾기" autocomplete="off" enterkeyhint="search"><button class="btn coral" type="submit">${icon('search')}<span class="sr">검색</span></button></form>
<div class="stags">${tags.map((t) => `<button type="button" class="chip" data-sq="${esc(t)}">${esc(t)}</button>`).join('')}</div>
<p class="result-count" id="scount" aria-live="polite" style="margin-top:14px"></p>
<div class="sres" id="sres"></div></div>`;
  return { path: '/search', html: sitePage({ path: '/search', title: '검색 — 게임·모임 꿀팁·도구 찾기', desc: '놀다의 게임, 모임 꿀팁, 랜덤 도구를 이름과 상황, 초성으로 찾아보세요.', body, active: 'search', app: 'search', noindex: true, data: { items } }) };
}

// ───────── 모임 플래너 ─────────
const PLAN_FAQ = [
  { q: '모임 진행표는 어떻게 만들어지나요?', a: '모임 종류, 인원, 시간을 고르면 놀다 게임 중에서 인원에 맞는 게임을 단계별로 골라 순서와 시간을 나눠 줘요. 찜해 둔 게임이 있으면 먼저 넣어요.' },
  { q: '만든 진행표를 같이 볼 수 있나요?', a: '링크로 공유하기를 누르면 진행표가 담긴 주소가 복사돼요. 단톡방에 붙여 넣으면 모두 같은 순서를 볼 수 있어요. 인쇄하기로 종이에 뽑아 둘 수도 있어요.' },
  { q: '게임을 바꾸고 싶으면요?', a: '각 줄의 ↻를 누르면 같은 단계의 다른 게임으로 바뀌고, ↑로 순서를 올리고 ×로 뺄 수 있어요.' },
];
const OCC_OPT = [['friend', '친구 모임·술자리'], ['mt', 'MT·수련회'], ['work', '워크숍·회식'], ['first', '처음 만난 자리'], ['birthday', '생일 파티'], ['family', '가족·명절'], ['couple', '둘이서'], ['big', '50명 넘는 행사']];
function planner() {
  const items = [['/', '홈'], ['/planner', '모임 플래너']];
  const body = `${hero('banner-guide', '모임 진행표,<br>1분이면 끝', '모임 종류와 인원, 시간만 고르면 순서대로 할 게임과 진행 멘트가 담긴 진행표가 나와요.')}
<div class="wrap mid">${crumbs(items)}
<form id="planf" class="form-card form-grid" style="margin-top:6px">
  <div class="field"><span>어떤 모임이에요?</span><div class="radios">${OCC_OPT.map(([k, v], i) => `<label><input type="radio" name="occ" value="${k}"${i === 0 ? ' checked' : ''}>${esc(v)}</label>`).join('')}</div></div>
  <div class="form-grid two">
    <div class="field"><label for="p-n">인원</label><input id="p-n" name="n" type="number" min="2" max="300" value="8" inputmode="numeric"></div>
    <div class="field"><label for="p-m">진행 시간</label><select id="p-m" name="mins"><option value="30">30분</option><option value="60" selected>1시간</option><option value="90">1시간 30분</option><option value="120">2시간</option></select></div>
  </div>
  <label class="agree" style="background:#fff;border:1px solid var(--line)"><input type="checkbox" name="drink"><span>술자리예요 (구호·술게임도 넣어요. 벌칙은 그래도 술 없이 고를 수 있어요)</span></label>
  <button class="btn coral lg" type="submit">진행표 만들기</button>
</form>
<div class="plan-out" id="plan-out" hidden aria-live="polite"></div>
<section class="sec tight"><h2 class="slant" style="font-size:26px">진행을 잘하는 세 가지 요령</h2>
<ul class="tips"><li>처음 5분은 누구나 답할 수 있는 질문 게임으로 시작하세요. 바로 승부 게임을 하면 낯가리는 사람이 빠져요.</li><li>가장 시끄러운 게임은 중간에 두고, 끝은 다 같이 웃으며 정리되는 게임으로 마무리하세요.</li><li>벌칙과 패스권 규칙은 시작 전에 정해 두세요. 끝까지 남는 사람이 많아져요.</li></ul></section>
${faqHtml(PLAN_FAQ)}
<section class="sec tight doc"><h2>진행표와 함께 보면 좋은 글</h2>${linkCards(['/guide/group-recreation-games', '/guide/mt-games', '/players', '/list'])}</section>
</div>`;
  return { path: '/planner', html: sitePage({ path: '/planner', title: '모임 플래너 — 모임 진행표·레크리에이션 순서 만들기', desc: 'MT, 회식, 생일파티, 가족 모임에서 무슨 게임을 어떤 순서로 할지 인원과 시간에 맞춰 진행표로 만들어 줘요. 링크 공유와 인쇄도 돼요.', body, active: 'planner', app: 'planner', data: { games: compactLite() }, jsonld: [crumbLd(items), { '@context': 'https://schema.org', '@type': 'WebApplication', name: '놀다 모임 플래너', url: '/planner', applicationCategory: 'UtilitiesApplication', operatingSystem: 'Web browser', offers: { '@type': 'Offer', price: '0', priceCurrency: 'KRW' }, publisher: { '@id': '/#organization' } }, faqLd(PLAN_FAQ)] }) };
}

// ───────── 놀다 소개 ─────────
const ABOUT_FAQ = [
  { q: '놀다(NOLDA)는 어떤 서비스인가요?', a: `놀다는 파티, 모임, 술자리, 가족 모임에서 할 게임을 골라 주고 규칙 설명과 진행, 벌칙까지 화면으로 도와주는 한국어 웹 게임 플랫폼이에요. 게임 ${GAMES.length}가지와 랜덤 도구, TV 방 게임, 혼자 하는 기록 게임이 있어요.` },
  { q: '돈을 내야 하나요?', a: '게임과 도구, 회원 기능은 모두 무료예요. 포인트와 등급은 재미를 위한 것이라 돈이나 상품으로 바꿀 수 없어요.' },
  { q: '앱을 설치해야 하나요?', a: '아니요. 휴대폰이나 노트북 브라우저에서 바로 열려요. 원하면 홈 화면에 추가해 앱처럼 쓸 수 있어요.' },
  { q: '외국인 친구와도 쓸 수 있나요?', a: '영어, 중국어(간체), 일본어 안내 페이지가 있어요. 한국 술자리 게임 규칙을 각 언어로 설명하고, 말이 필요 없는 도구와 기록 게임은 그대로 함께 쓸 수 있어요.' },
  { q: '누가 운영하나요?', a: `${SITE.operator.company}가 운영해요. 문의는 ${SITE.email}로 보내 주세요.` },
];
function about() {
  const items = [['/', '홈'], ['/about', '놀다 소개']];
  const body = `${hero('hero-desktop', '같이 놀고<br>바로 즐기는 곳, 놀다', '모임에서 “뭐 하고 놀지?” 하는 순간부터 마지막 벌칙까지, 휴대폰 하나로 해결하도록 만들었어요.')}
<div class="wrap mid">${crumbs(items)}
<article class="doc article">
<div class="answer"><b>짧게 답하면</b><p>${esc(ABOUT_FAQ[0].a)}</p></div>
<h2>숫자로 보는 놀다</h2>
<dl class="facts"><div><dt>게임</dt><dd>${GAMES.length}가지</dd></div><div><dt>TV 방 게임</dt><dd>${ROOM_GAMES.length}종</dd></div><div><dt>혼자 기록 게임</dt><dd>${SOLO.length}종</dd></div><div><dt>지원 언어</dt><dd>4개</dd></div></dl>
<div class="tbl"><table><tbody><tr><th>공식 이름</th><td>놀다 (영문 NOLDA)</td></tr><tr><th>공식 주소</th><td><a href="/">https://nolda.life</a></td></tr><tr><th>하는 일</th><td>파티·모임·술자리·단체 행사 게임 추천, 규칙 안내, 진행 화면 제공</td></tr><tr><th>이용 요금</th><td>무료. 맞춤 퀴즈 제작과 진행자 방문만 상담 후 비용 안내</td></tr><tr><th>이용 방법</th><td>휴대폰·태블릿·노트북·TV의 웹 브라우저. 앱 설치와 가입 없이 사용</td></tr><tr><th>참여 인원</th><td>방 게임 한 방 20명까지, 화면을 함께 보는 게임은 수백 명까지</td></tr><tr><th>질문·제시어</th><td>${COLLECTIONS.length}가지 주제 ${COLLECTIONS.reduce((s, c) => s + countOf(c), 0).toLocaleString('ko-KR')}개를 <a href="/list">모음 페이지</a>에 공개</td></tr></tbody></table></div>
<h2>글과 규칙은 이렇게 만들어요</h2>
<p>게임 규칙과 모임 꿀팁은 놀다 운영팀이 직접 쓰고, 화면에서 실제로 진행되는 방식과 맞는지 확인한 뒤 올려요. 규칙이 바뀌거나 잘못된 내용을 알려 주시면 고치고, 글마다 고친 날을 적어 둬요. 잘못된 곳을 찾으면 페이지 아래 ‘의견 보내기’로 알려 주세요.</p>
<h2>이렇게 쓰여요</h2>
<p>단체 행사에서는 OX 퀴즈와 가위바위보 왕처럼 수백 명이 동시에 참여하는 게임을, 친구 모임에서는 라이어 게임과 초성 게임을, 둘이 있을 때는 서로 맞히는 질문 게임을, 혼자 있을 때는 반응속도와 기억력 기록 게임을 골라 쓸 수 있어요. 큰 화면이 있으면 TV에 문제를 띄우고 각자 폰으로 답하는 방 게임도 열 수 있어요.</p>
<h2>놀면서 쌓이는 재미</h2>
<p>로그인하면 출석, 게임, 글쓰기로 포인트가 쌓이고 ${LEVELS.length}단계 등급과 ${BADGES.length}가지 뱃지를 모을 수 있어요. 이번 주 포인트 순위와 게임별 최고 기록 랭킹도 있어요. 회원가입은 이메일, 구글, 카카오 중 편한 방법으로 하면 돼요.</p>
<h2>지키는 약속</h2>
<p>기본 벌칙은 술이 없고, 누구든 언제든 패스할 수 있어요. 외모, 연애, 개인사를 캐묻는 질문은 기본 모드에 넣지 않았어요. 자세한 기준은 <a href="/policy">놀다 놀이 수칙</a>에 정리했어요.</p>
<h2>운영 정보</h2>
<p>${esc(SITE.operator.company)} · 대표 ${esc(SITE.operator.ceo)} · 사업자등록번호 ${esc(SITE.operator.bizNo)}<br>${esc(SITE.operator.address)}<br>문의 <a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a> · 단체 행사 상담은 <a href="/book">행사 예약</a>에서 신청해 주세요.</p>
${faqHtml(ABOUT_FAQ)}
</article></div>`;
  return { path: '/about', html: sitePage({ path: '/about', title: '놀다 소개 — 파티·모임 게임 웹 플랫폼 NOLDA', desc: `놀다(NOLDA)는 파티·모임·술자리 게임 ${GAMES.length}가지와 랜덤 도구, TV 방 게임을 설치 없이 쓰는 웹 게임 플랫폼이에요. 운영 정보와 자주 묻는 것.`, body, active: 'about', app: 'about', pageType: 'AboutPage', jsonld: [crumbLd(items), orgLd(), faqLd(ABOUT_FAQ)] }) };
}

export function noldaPages() {
  return [book(), search(), planner(), about()];
}
export const noldaIndexable = () => ['/book', '/planner', '/about'];
