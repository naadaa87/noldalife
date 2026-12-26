// 공간(매장) 전용 페이지 /place/주소이름 — 서버에서 그린다.
import { sitePage, esc, icon } from '../scripts/site/layout.mjs';
import { gcard, tiles } from '../scripts/site/parts.mjs';
import { bySlug } from '../content/catalog.mjs';

const DEFAULT_GAMES = ['balance', 'liar', 'quiz-show', 'gesture', 'chosung', 'relay'];

export function placeHtml(p) {
  const games = (p.games && p.games.length ? p.games : DEFAULT_GAMES).map((s) => bySlug[s]).filter(Boolean);
  const tvHref = `/tv?${p.spot ? `spot=${encodeURIComponent(p.spot)}&` : ''}label=${encodeURIComponent(p.name)}`;
  const roomHref = `/room${p.spot ? `?spot=${encodeURIComponent(p.spot)}` : ''}`;
  const links = [
    p.guide_url ? `<a class="btn" href="${esc(p.guide_url)}" rel="noopener">매장 이용안내</a>` : '',
    p.kakao_url ? `<a class="btn" href="${esc(p.kakao_url)}" rel="noopener">카카오톡 문의</a>` : '',
    p.phone ? `<a class="btn" href="tel:${esc(p.phone.replace(/[^0-9+]/g, ''))}">전화 ${esc(p.phone)}</a>` : '',
  ].filter(Boolean);
  const body = `
<section class="hero" style="padding-bottom:10px"><div class="wrap mid">
  <span class="eyebrow">${esc(p.kind || '놀다 공간 파트너')}</span>
  <h1 class="display" style="font-size:clamp(32px,8vw,52px);line-height:1.15;margin:14px 0 10px">${esc(p.name)}에<br><em style="font-style:normal;color:var(--coral)">오신 걸 환영해요</em></h1>
  ${p.intro ? `<p class="lead">${esc(p.intro)}</p>` : ''}
  <div class="tiles" style="grid-template-columns:repeat(2,1fr);margin-top:20px">
    <a class="tile dark" href="/?rec=1&n=6" data-log="place:rec">${icon('dice')}<span>우리한테 맞는 게임 추천</span></a>
    <a class="tile" href="${tvHref}" data-log="place:tv">${icon('tv')}<span>TV에 방 게임 열기</span></a>
    <a class="tile" href="${roomHref}">${icon('qr')}<span>방 번호로 들어가기</span></a>
    <a class="tile" href="/penalty">${icon('bolt')}<span>벌칙 룰렛</span></a>
  </div>
  ${p.notice ? `<div class="answer" style="margin-top:18px"><b>매장 안내</b><p>${esc(p.notice)}</p></div>` : ''}
</div></section>
<section class="sec tight"><div class="wrap mid">
  <div class="sec-h"><div><h2>여기서 많이 하는 게임</h2><p>규칙은 30초면 읽어요. 누르면 바로 시작할 수 있어요.</p></div></div>
  <div class="gcards">${games.map((g) => gcard(g)).join('')}</div>
</div></section>
<section class="sec tight"><div class="wrap mid">
  <div class="sec-h"><div><h2>당번 정하기·순서 정하기</h2></div><a class="more" href="/tools">전체 도구 ›</a></div>
  ${tiles()}
</div></section>
${links.length ? `<section class="sec tight"><div class="wrap mid"><div class="partner-band"><div><h2>매장에 문의하기</h2><p>이용 중 불편한 점이나 궁금한 점은 매장으로 바로 알려 주세요.</p></div><div class="btn-row">${links.join('')}</div></div></div></section>` : ''}`;
  return sitePage({ path: `/place/${p.slug}`, dated: false, title: `${p.name} 게임 안내`, desc: `${p.name}에서 바로 하는 파티 게임. 추천 게임, TV 방 게임, 벌칙 룰렛까지 QR 하나로.`, body, active: '', app: 'place', noindex: true });
}
