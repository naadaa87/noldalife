// 자리 QR 안내물 만들기(/sticker) — 자리 코드를 넣으면 인쇄용 안내 카드 4장을 만든다.
import { esc, store } from './common.js';
import { qrSVG } from './qr.js';

const form = document.getElementById('sticker-form');
const sheet = document.getElementById('sheet');
const spotIn = document.getElementById('spot');
const labelIn = document.getElementById('label');
const err = document.getElementById('sticker-err');
const q = new URLSearchParams(location.search);

const saved = store.get('pan.sticker', {}) || {};
spotIn.value = (q.get('spot') || saved.spot || '').toUpperCase();
labelIn.value = q.get('label') || saved.label || '';

function card(spot, label, url) {
  return `
    <article class="stk">
      <div class="stk-top"><span class="wm"><b>판</b>깔아</span><span class="stk-room">${esc(label || spot)}</span></div>
      <h2>QR 찍고<br>다 같이 한 판</h2>
      <div class="stk-qr">${qrSVG(url, { margin: 1 })}</div>
      <ol class="stk-steps">
        <li><b>1</b>TV에 놀다 큰 화면을 켜 주세요</li>
        <li><b>2</b>폰 카메라로 이 QR을 찍어요</li>
        <li><b>3</b>닉네임을 정하면 바로 입장</li>
      </ol>
      <p class="stk-foot">앱 설치·회원가입 없음 · 자리 ${esc(spot)}</p>
    </article>`;
}

function render() {
  const spot = spotIn.value.trim().toUpperCase();
  const label = labelIn.value.trim().slice(0, 30);
  if (!spot) {
    sheet.innerHTML = '<p class="stk-empty">자리 코드를 넣으면 여기에 안내 카드가 나와요.</p>';
    return;
  }
  if (!/^[A-Z0-9-]{3,24}$/.test(spot)) {
    err.textContent = '자리 코드는 영문·숫자·하이픈(-)으로 3~24자예요. 예: S-0042-A';
    return;
  }
  err.textContent = '';
  store.set('pan.sticker', { spot, label });
  const url = `${location.origin}/s/${spot}`;
  sheet.innerHTML = `<p class="stk-url">QR 주소: <b>${esc(url)}</b></p><div class="stk-grid">${card(spot, label, url).repeat(4)}</div>`;
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  render();
});
document.getElementById('print').addEventListener('click', () => {
  render();
  window.print();
});
render();
