// TV·폰 공통 도우미
export const SHAPES = ['▲', '◆', '●', '■'];
export const SHAPE_NAMES = ['세모', '마름모', '동그라미', '네모'];
export const NUMS = ['①', '②', '③', '④'];

// 글꼴마다 모양이 달라지지 않도록 도형은 SVG로 그린다.
export function shapeSVG(i, cls = '') {
  const p = [
    '<path d="M12 2.6 L22.4 20.6 H1.6 Z"/>',
    '<path d="M12 1.5 L22.5 12 L12 22.5 L1.5 12 Z"/>',
    '<circle cx="12" cy="12" r="10"/>',
    '<rect x="2.5" y="2.5" width="19" height="19" rx="1.6"/>',
  ][i] || '';
  return `<svg class="shp ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${p}</svg>`;
}

export function crownSVG(cls = '') {
  return `<svg class="crown ${cls}" viewBox="0 0 24 18" aria-hidden="true"><path d="M2 5.5 L7 10 L12 2 L17 10 L22 5.5 L20 16 H4 Z" fill="#F2A102" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
}

export const AV_COLORS = ['#EE5A36', '#F08A73', '#F2A102', '#7BB662', '#1E9E6A', '#2D6CDF', '#7B61D9', '#5A5A5A'];
export const AVATAR_COUNT = 24;

export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function fmt(n) {
  return Number(n || 0).toLocaleString('ko-KR');
}

// 놀다 아바타 24종(색 8 × 표정 3)
export function avatarSVG(id, cls = '') {
  const n = Number(id) || 0;
  const c = AV_COLORS[n % 8];
  const face = Math.floor(n / 8) % 3;
  let f = '';
  if (face === 0) {
    f = '<circle cx="17" cy="21" r="3.2" fill="#fff"/><circle cx="31" cy="21" r="3.2" fill="#fff"/><path d="M15.5 29 Q24 37 32.5 29" stroke="#fff" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
  } else if (face === 1) {
    f = '<path d="M12.5 22 Q17 16.5 21.5 22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M26.5 22 Q31 16.5 35.5 22" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M15 27.5 Q24 39 33 27.5 Z" fill="#fff"/>';
  } else {
    f = '<circle cx="17" cy="21" r="3.8" fill="#fff"/><circle cx="31" cy="21" r="3.8" fill="#fff"/><circle cx="17.6" cy="21.6" r="1.6" fill="' + c + '"/><circle cx="31.6" cy="21.6" r="1.6" fill="' + c + '"/><circle cx="24" cy="31" r="3.6" fill="#fff"/>';
  }
  return `<svg class="av ${cls}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="${c}"/>${f}</svg>`;
}

export function avatarDataURL(id) {
  const svg = avatarSVG(id).replace(/^<svg class="av [^"]*"/, '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"');
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

// 내용이 바뀌었을 때만 다시 그린다(깜빡임·포커스 손실 방지)
export function patch(el, html) {
  if (!el || el.__html === html) return false;
  el.innerHTML = html;
  el.__html = html;
  return true;
}

// 새 HTML과 비교해 달라진 부분만 고친다. 입력 중인 칸·진행 중인 애니메이션이 그대로 남는다.
// data-k 값이 다르면 다른 요소로 보고 통째로 바꾼다(장면 전환, 목록 항목).
export function morph(el, html) {
  if (!el || el.__html === html) return false;
  el.__html = html;
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  morphChildren(el, tpl.content);
  return true;
}

function sameNode(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
  if (a.nodeType !== 1) return true;
  return a.getAttribute('data-k') === b.getAttribute('data-k');
}

function syncAttrs(a, b) {
  const timer = a.hasAttribute('data-deadline');
  for (const at of Array.from(b.attributes)) {
    if (timer && at.name === 'style') continue;
    if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value);
  }
  for (const at of Array.from(a.attributes)) {
    if (timer && at.name === 'style') continue;
    if (!b.hasAttribute(at.name)) a.removeAttribute(at.name);
  }
}

function morphChildren(a, b) {
  const an = Array.from(a.childNodes);
  const bn = Array.from(b.childNodes);
  for (let i = 0; i < bn.length; i++) {
    const x = an[i];
    const y = bn[i];
    if (!x) {
      a.appendChild(y);
      continue;
    }
    if (!sameNode(x, y)) {
      a.replaceChild(y, x);
      continue;
    }
    if (x.nodeType !== 1) {
      if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue;
      continue;
    }
    syncAttrs(x, y);
    const tag = x.nodeName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') continue;
    if (x.hasAttribute('data-deadline') && !x.children.length) continue;
    morphChildren(x, y);
  }
  for (let i = an.length - 1; i >= bn.length; i--) a.removeChild(an[i]);
}

// 저장소는 막혀 있을 수 있으니(사생활 보호 모드 등) 항상 감싸서 쓴다.
const mem = {};
export const store = {
  get(k, d = null) {
    try {
      const v = localStorage.getItem(k);
      return v == null ? (k in mem ? mem[k] : d) : JSON.parse(v);
    } catch {
      return k in mem ? mem[k] : d;
    }
  },
  set(k, v) {
    mem[k] = v;
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
  sget(k, d = null) {
    try {
      const v = sessionStorage.getItem(k);
      return v == null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  sset(k, v) {
    try {
      if (v == null) sessionStorage.removeItem(k);
      else sessionStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};

function randomId(n = 20) {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  const buf = new Uint8Array(n);
  try {
    crypto.getRandomValues(buf);
  } catch {
    for (let i = 0; i < n; i++) buf[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(buf, (b) => chars[b % chars.length]).join('');
}

// 기기 식별값: 이 기기 브라우저에만 저장된다(이름·전화번호와 무관한 무작위 값)
export function deviceId() {
  let id = store.get('pan.did');
  if (typeof id !== 'string' || id.length < 12) {
    id = 'd' + randomId(20);
    store.set('pan.did', id);
  }
  return id;
}

export function makeToaster(host) {
  const wrap = document.createElement('div');
  wrap.className = 'toast-wrap';
  wrap.setAttribute('role', 'status');
  wrap.setAttribute('aria-live', 'polite');
  host.appendChild(wrap);
  return (msg, ms = 2800) => {
    if (!msg) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    while (wrap.children.length > 3) wrap.firstChild.remove();
    setTimeout(() => el.remove(), ms);
  };
}

export function vibrate(p) {
  try {
    if (navigator.vibrate) navigator.vibrate(p);
  } catch {}
}

export function player(state, pid) {
  return (state && state.players.find((p) => p.pid === pid)) || null;
}

export function nick(state, pid) {
  const p = player(state, pid);
  return p ? p.nick : '나간 사람';
}

// 서버 시각과의 차이를 보정한 시계
export class Clock {
  constructor() {
    this.skew = 0;
  }
  sync(serverNow) {
    if (typeof serverNow === 'number') this.skew = serverNow - Date.now();
  }
  now() {
    return Date.now() + this.skew;
  }
  left(deadline) {
    return deadline ? Math.max(0, deadline - this.now()) : 0;
  }
}

export function isNight(d = new Date()) {
  const h = d.getHours();
  return h >= 22 || h < 6;
}

// data-deadline / data-total 을 가진 요소의 남은 시간 표시를 갱신
export function updateTimers(root, clock) {
  root.querySelectorAll('[data-deadline]').forEach((el) => {
    const dl = Number(el.dataset.deadline);
    const left = clock.left(dl);
    const total = Number(el.dataset.total || 0);
    if (el.dataset.kind === 'bar' && total) {
      el.style.width = `${Math.max(0, Math.min(100, (left / total) * 100))}%`;
    } else {
      const sec = Math.ceil(left / 1000);
      if (el.textContent !== String(sec)) el.textContent = String(sec);
      el.classList.toggle('hurry', sec <= 5 && sec > 0);
    }
  });
}

// 파티 포인트 순위(같은 점수는 같은 등수)
export function standRanks(list) {
  return list.map((r) => Object.assign({}, r, { rank: 1 + list.filter((x) => x.pp > r.pp).length }));
}

export function rankDelta(d) {
  if (d > 0) return `<span class="up">▲${d}</span>`;
  if (d < 0) return `<span class="down">▼${-d}</span>`;
  return '<span class="same">–</span>';
}
