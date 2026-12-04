// TV 페이지(/tv) — 방을 열고 무대 화면을 띄운다.
import { mountTV } from './tv-app.js';
import { connect, wsUrl } from './net.js';
import { store, esc } from './common.js';

const root = document.getElementById('tv');
const q = new URLSearchParams(location.search);

// 객실 설정: 주소에 ?spot=S-0042-A&label=... 를 붙여 열면 이 TV에 저장해 두고 계속 쓴다
let conf = store.get('pan.tv', {}) || {};
if (q.has('spot') || q.has('label')) {
  conf = { spot: (q.get('spot') || '').trim().toUpperCase(), label: (q.get('label') || '').trim() };
  store.set('pan.tv', conf);
}

const ui = mountTV(root, {
  joinUrl: (code) => `${location.origin}/p/${code}`,
  siteLabel: location.host,
  onMenu: openMenu,
});

let conn = null;

async function api(path, init) {
  const res = await fetch(path, init);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

async function roomAlive(c) {
  try {
    const r = await api(`/api/rooms/${c}`);
    return r.ok && r.data.ok;
  } catch {
    return false;
  }
}

async function createRoom() {
  const r = await api('/api/rooms', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ spot: conf.spot || '', label: conf.label || '' }),
  });
  if (!r.ok || !r.data.code) throw new Error(r.data.error || '방을 만들지 못했어요.');
  return r.data.code;
}

function showError(msg) {
  ui.showDialog(`
    <h2>방을 열지 못했어요</h2>
    <p>${esc(msg)} 인터넷 연결을 확인한 뒤 다시 시도해 주세요.</p>
    <div class="row"><button type="button" class="tv-btn hot" data-dlg="retry">다시 시도</button></div>`);
}

async function start(fresh) {
  if (conn) {
    conn.close();
    conn = null;
  }
  ui.closeDialog();
  ui.setStatus('connecting');
  let code = '';
  if (!fresh) {
    const want = q.get('code');
    const saved = store.sget('pan.tv.code');
    if (want && /^[1-9]\d{3}$/.test(want) && (await roomAlive(want))) code = want;
    else if (saved && (await roomAlive(saved))) code = saved;
  }
  try {
    if (!code) code = await createRoom();
  } catch (e) {
    showError(e.message || '');
    return;
  }
  store.sset('pan.tv.code', code);
  conn = connect({
    url: wsUrl(`/ws/${code}?role=tv`),
    hello: () => ({ t: 'hello' }),
    onMessage: (m) => {
      if (m.t === 'reset') start(true);
      else ui.handle(m);
    },
    onStatus: async (s, tries) => {
      ui.setStatus(s);
      if (s === 'reconnecting' && tries === 4 && !(await roomAlive(code))) start(true);
    },
  });
  const c = conn;
  ui.setSend((msg) => c.send(msg));
}

function openMenu() {
  ui.showDialog(`
    <h2>TV 설정</h2>
    <p>자리 QR 스티커를 쓰려면 자리 코드를 넣어 주세요. 스티커 주소의 끝부분(예: S-0042-A)이 자리 코드예요. 비워 두어도 게임은 할 수 있어요.</p>
    <label>자리 코드<input id="tv-spot" value="${esc(conf.spot || '')}" placeholder="예: S-0042-A" maxlength="24" autocomplete="off"></label>
    <label>TV에 보일 이름<input id="tv-label" value="${esc(conf.label || '')}" placeholder="예: 플레이션 2호점" maxlength="30" autocomplete="off"></label>
    <p class="dlg-err"></p>
    <div class="row">
      <button type="button" class="tv-btn" data-dlg="close">닫기</button>
      <button type="button" class="tv-btn" data-dlg="new">새 방 만들기</button>
      <button type="button" class="tv-btn hot" data-dlg="save">저장하고 새 방 열기</button>
    </div>`);
}

root.addEventListener('click', (e) => {
  const b = e.target.closest('[data-dlg]');
  if (!b) return;
  const act = b.dataset.dlg;
  if (act === 'close') ui.closeDialog();
  else if (act === 'retry' || act === 'new') start(true);
  else if (act === 'save') {
    const spot = (root.querySelector('#tv-spot').value || '').trim().toUpperCase();
    const label = (root.querySelector('#tv-label').value || '').trim().slice(0, 30);
    if (spot && !/^[A-Z0-9-]{3,24}$/.test(spot)) {
      const err = root.querySelector('.dlg-err');
      if (err) err.textContent = '자리 코드는 영문·숫자·하이픈(-)으로 3~24자예요.';
      return;
    }
    conf = { spot, label };
    store.set('pan.tv', conf);
    start(true);
  }
});

// TV 화면이 꺼지지 않게(지원하는 브라우저만)
let lock = null;
async function keepAwake() {
  try {
    if (document.visibilityState === 'visible' && 'wakeLock' in navigator && !lock) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => {
        lock = null;
      });
    }
  } catch {
    lock = null;
  }
}
document.addEventListener('visibilitychange', keepAwake);
document.addEventListener('click', keepAwake);
keepAwake();

start(false);
