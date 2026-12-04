// 모임 모드(기본·회사·가족·술자리)와 성인 확인, 어두운 조명 모드
import { $$, store, sheet, esc } from './util.js';

export const MODES = [
  { id: 'basic', label: '기본', name: '기본 모드', desc: '순한맛·보통맛 카드, 술 없는 벌칙' },
  { id: 'work', label: '회사', name: '회사 모드', desc: '연애·사생활 질문을 빼고 순한맛만' },
  { id: 'family', label: '가족', name: '가족 모드', desc: '아이와 어른이 함께. 순한맛만' },
  { id: 'drink', label: '술자리', name: '술자리 모드', desc: '만 19세 이상. 매운맛 카드와 술 벌칙(대안 함께)' },
];
const ADULT_KEY = 'pan.adult';
const ADULT_TTL = 24 * 60 * 60 * 1000;

export function isAdult() {
  const t = store.get(ADULT_KEY, 0);
  return typeof t === 'number' && Date.now() - t < ADULT_TTL;
}
export function getMode() {
  const m = store.get('pan.mode', 'basic');
  if (m === 'drink' && !isAdult()) return 'basic';
  return MODES.some((x) => x.id === m) ? m : 'basic';
}
// 수위 상한: 기본 2, 회사·가족 1, 술자리 3
export function maxLevel(mode = getMode()) {
  return mode === 'drink' ? 3 : mode === 'basic' ? 2 : 1;
}
// 빼야 하는 묶음(밸런스·이미지 게임)
export function blockedPacks(mode = getMode()) {
  return mode === 'work' || mode === 'family' ? ['love'] : [];
}

const listeners = new Set();
export function onMode(fn) {
  listeners.add(fn);
}

function paint() {
  const m = getMode();
  const info = MODES.find((x) => x.id === m);
  $$('[data-mode-btn]').forEach((b) => (b.dataset.mode = m));
  $$('[data-mode-label]').forEach((s) => {
    s.textContent = s.closest('.app-top') ? info.label : info.name;
  });
}

export function confirmAdult() {
  return new Promise((resolve) => {
    if (isAdult()) return resolve(true);
    const s = sheet(
      `<h2>만 19세 이상인가요?</h2>
       <p>술자리 모드에는 술과 관련된 카드와 벌칙이 나와요. 청소년보호법에 따라 만 19세 이상만 이용할 수 있어요.</p>
       <p style="font-size:14px;color:var(--muted)">술 벌칙에는 언제나 술 없는 대안이 함께 나오고, 누구든 패스할 수 있어요. 술을 마신 날은 운전하지 마세요.</p>
       <div class="btn-row" style="margin-top:18px"><button class="btn coral" type="button" data-yes style="flex:1">네, 만 19세 이상이에요</button><button class="btn" type="button" data-no style="flex:1">아니요</button></div>`,
      { onClose: (v) => resolve(!!v) },
    );
    s.el.querySelector('[data-yes]').onclick = () => {
      store.set(ADULT_KEY, Date.now());
      s.close(true);
    };
    s.el.querySelector('[data-no]').onclick = () => s.close(false);
  });
}

export async function setMode(m) {
  if (m === 'drink') {
    const ok = await confirmAdult();
    if (!ok) return false;
  }
  store.set('pan.mode', m);
  paint();
  listeners.forEach((fn) => fn(m));
  return true;
}

function openPicker() {
  const now = getMode();
  const s = sheet(
    `<h2>모임 모드</h2><p>모드에 따라 카드 수위와 벌칙이 바뀌어요. 이 폰에 저장돼요.</p>
     <div class="modes">${MODES.map((m) => `<button type="button" data-m="${m.id}" aria-pressed="${m.id === now}"><b>${esc(m.name)}</b><span>${esc(m.desc)}</span></button>`).join('')}</div>
     <button class="btn block" type="button" data-close>닫기</button>`,
  );
  s.el.querySelector('[data-close]').onclick = () => s.close();
  s.el.querySelectorAll('[data-m]').forEach((b) => {
    b.onclick = async () => {
      s.close();
      await setMode(b.dataset.m);
    };
  });
}

export function initMode() {
  paint();
  $$('[data-mode-btn]').forEach((b) => b.addEventListener('click', openPicker));
  // 어두운 조명 모드(앱 화면)
  const root = document.documentElement;
  if (store.get('pan.dark', false) && document.body.classList.contains('app')) root.dataset.theme = 'dark';
  $$('[data-theme-btn]').forEach((b) =>
    b.addEventListener('click', () => {
      const on = root.dataset.theme !== 'dark';
      root.dataset.theme = on ? 'dark' : '';
      store.set('pan.dark', on);
    }),
  );
}
