// 폰 페이지(/p/1234) — 방에 들어가 버튼 역할을 한다.
import { mountPhone } from './phone-app.js';
import { connect, wsUrl } from './net.js';
import { store, deviceId } from './common.js';

const root = document.getElementById('app');
const m = location.pathname.match(/\/p\/(\d{4})/);
const code = m ? m[1] : '';

async function roomInfo(c) {
  try {
    const res = await fetch(`/api/rooms/${c}`);
    const data = await res.json().catch(() => ({}));
    return { reached: true, ok: res.ok && !!data.ok, data };
  } catch {
    return { reached: false, ok: false, data: {} };
  }
}

async function main() {
  if (!/^[1-9]\d{3}$/.test(code)) {
    location.replace('/room');
    return;
  }
  const info = await roomInfo(code);
  let profile = store.get('pan.profile', null);
  let conn = null;

  const ui = mountPhone(root, {
    code,
    label: info.data.label || '',
    profile,
    inviteUrl: (c) => `${location.origin}/p/${c}`,
    base: location.origin,
    home: '/room',
    saveProfile: (p) => {
      profile = { nick: p.nick, av: p.av };
      store.set('pan.profile', profile);
    },
    join: (p) => join(p),
    onRetry: () => {
      if (conn) conn.resume();
    },
  });

  if (info.reached && !info.ok) {
    ui.closed();
    return;
  }

  function hello() {
    const p = profile || { nick: '', av: 0 };
    return { t: 'hello', did: deviceId(), nick: p.nick, av: p.av };
  }

  function join(p) {
    profile = { nick: p.nick, av: p.av };
    store.sset('pan.joined', code);
    if (conn) {
      if (!conn.send(hello())) conn.resume();
      return;
    }
    conn = connect({
      url: wsUrl(`/ws/${code}?role=player`),
      hello,
      onMessage: (msg) => ui.handle(msg),
      onStatus: async (s, tries) => {
        ui.setStatus(s);
        if (s === 'reconnecting' && tries === 4) {
          const again = await roomInfo(code);
          if (again.reached && !again.ok) {
            conn.close();
            ui.closed();
          }
        }
      },
    });
    ui.setSend((msg) => conn.send(msg));
  }

  // 새로고침했을 때는 확인 없이 바로 다시 들어간다
  if (profile && profile.nick && store.sget('pan.joined') === code) ui.autoJoin();
}

main();
