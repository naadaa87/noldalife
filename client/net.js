// 서버 연결. 끊기면 간격을 늘려 가며 다시 붙고, 화면이 다시 보이면 바로 붙는다.
// 화면 모듈은 send / status 만 알면 되도록 감싼다(체험판은 같은 모양의 가짜 연결을 쓴다).

export function wsUrl(path) {
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${location.host}${path}`;
}

export function connect({ url, hello, onMessage, onStatus = () => {} }) {
  let ws = null;
  let tries = 0;
  let timer = null;
  let pinger = null;
  let aliver = null;
  let stopped = false;
  let status = '';

  const set = (s) => {
    if (s === status) return;
    status = s;
    onStatus(s, tries);
  };

  function open() {
    clearTimeout(timer);
    if (stopped) return;
    set(tries ? 'reconnecting' : 'connecting');
    try {
      ws = new WebSocket(url);
    } catch {
      schedule();
      return;
    }
    const sock = ws;
    sock.onopen = () => {
      if (sock !== ws) return;
      tries = 0;
      set('open');
      const h = hello && hello();
      if (h) sock.send(JSON.stringify(h));
      clearInterval(pinger);
      pinger = setInterval(() => {
        try {
          if (sock.readyState === 1) sock.send('ping');
        } catch {}
      }, 25000);
      // 켜져 있는 방이 다른 방으로 다시 쓰이지 않도록 10분마다 알린다
      clearInterval(aliver);
      aliver = setInterval(() => {
        try {
          if (sock.readyState === 1) sock.send('{"t":"alive"}');
        } catch {}
      }, 10 * 60 * 1000);
    };
    sock.onmessage = (ev) => {
      if (sock !== ws || ev.data === 'pong') return;
      let m;
      try {
        m = JSON.parse(ev.data);
      } catch {
        return;
      }
      if (m.t === 'kicked' || m.t === 'replaced' || m.t === 'reset') stopped = true;
      onMessage(m);
    };
    sock.onclose = (ev) => {
      if (sock !== ws) return;
      clearInterval(pinger);
      clearInterval(aliver);
      ws = null;
      if (stopped || ev.code === 4001 || ev.code === 4002 || ev.code === 4003) {
        stopped = true;
        set('stopped');
        return;
      }
      schedule();
    };
    sock.onerror = () => {};
  }

  function schedule() {
    tries += 1;
    status = 'reconnecting';
    onStatus('reconnecting', tries);
    const wait = Math.min(10000, 700 * 2 ** Math.min(tries - 1, 4)) + Math.random() * 400;
    timer = setTimeout(open, wait);
  }

  function wake() {
    if (stopped || document.visibilityState === 'hidden') return;
    if (!ws || ws.readyState > 1) {
      tries = Math.min(tries, 1);
      open();
    }
  }
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('online', wake);
  window.addEventListener('pageshow', wake);

  open();

  return {
    send(obj) {
      if (!ws || ws.readyState !== 1) return false;
      try {
        ws.send(JSON.stringify(obj));
        return true;
      } catch {
        return false;
      }
    },
    close() {
      stopped = true;
      clearTimeout(timer);
      clearInterval(pinger);
      clearInterval(aliver);
      document.removeEventListener('visibilitychange', wake);
      window.removeEventListener('online', wake);
      window.removeEventListener('pageshow', wake);
      if (ws) {
        try {
          ws.close(1000);
        } catch {}
      }
      ws = null;
    },
    resume() {
      stopped = false;
      tries = 0;
      open();
    },
    get status() {
      return status;
    },
    get tries() {
      return tries;
    },
  };
}
