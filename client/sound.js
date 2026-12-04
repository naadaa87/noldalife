// TV 효과음. 음원 파일 없이 WebAudio로 직접 만든다(저작권 걱정 없음).
// 브라우저는 사용자가 한 번 눌러야 소리를 낼 수 있어서 TV 화면의 '소리 켜기'로 시작한다.

let ac = null;
let master = null;
let enabled = false;
let night = false;

const BASE_VOL = 0.55;

function tone(t, { f = 440, f2 = 0, d = 0.15, type = 'sine', v = 0.25, a = 0.006 }) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + d + 0.03);
}

function noise(t, { d = 0.2, v = 0.15, hp = 800 }) {
  const len = Math.floor(ac.sampleRate * d);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filt = ac.createBiquadFilter();
  filt.type = 'highpass';
  filt.frequency.value = hp;
  const g = ac.createGain();
  g.gain.value = v;
  src.connect(filt);
  filt.connect(g);
  g.connect(master);
  src.start(t);
}

const SFX = {
  join(t) {
    tone(t, { f: 660, d: 0.09, type: 'triangle', v: 0.22 });
    tone(t + 0.08, { f: 990, d: 0.14, type: 'triangle', v: 0.2 });
  },
  answer(t) {
    tone(t, { f: 480, f2: 720, d: 0.07, type: 'square', v: 0.06 });
  },
  tick(t) {
    tone(t, { f: 1250, d: 0.045, type: 'square', v: 0.05 });
  },
  go(t) {
    [392, 523, 659].forEach((f, i) => tone(t + i * 0.09, { f, d: 0.16, type: 'triangle', v: 0.2 }));
  },
  question(t) {
    tone(t, { f: 330, f2: 660, d: 0.18, type: 'sawtooth', v: 0.06 });
    tone(t + 0.02, { f: 880, d: 0.12, type: 'triangle', v: 0.12 });
  },
  reveal(t) {
    noise(t, { d: 0.12, v: 0.08, hp: 2500 });
    [523, 659, 784].forEach((f, i) => tone(t + 0.05 + i * 0.07, { f, d: 0.28, type: 'triangle', v: 0.2 }));
  },
  drum(t) {
    for (let i = 0; i < 14; i++) noise(t + i * 0.07, { d: 0.06, v: 0.05 + i * 0.006, hp: 300 });
  },
  // 다음 사람 차례(라이어 게임 설명 순서)
  turn(t) {
    tone(t, { f: 784, d: 0.12, type: 'triangle', v: 0.16 });
    tone(t + 0.1, { f: 1047, d: 0.2, type: 'triangle', v: 0.14 });
  },
  // 빗나감(라이어가 아니었을 때)
  miss(t) {
    tone(t, { f: 392, f2: 370, d: 0.28, type: 'sawtooth', v: 0.07 });
    tone(t + 0.3, { f: 349, f2: 330, d: 0.28, type: 'sawtooth', v: 0.07 });
    tone(t + 0.6, { f: 311, f2: 262, d: 0.6, type: 'sawtooth', v: 0.07 });
  },
  fanfare(t) {
    const seq = [523, 659, 784, 1047];
    seq.forEach((f, i) => tone(t + i * 0.12, { f, d: 0.22, type: 'triangle', v: 0.22 }));
    tone(t + 0.5, { f: 1047, d: 0.9, type: 'triangle', v: 0.22 });
    tone(t + 0.5, { f: 784, d: 0.9, type: 'sine', v: 0.12 });
    noise(t + 0.5, { d: 0.4, v: 0.06, hp: 4000 });
  },
};

function applyVolume() {
  if (master) master.gain.value = night ? BASE_VOL * 0.5 : BASE_VOL;
}

export const sound = {
  get on() {
    return enabled;
  },
  enable() {
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ac = new AC();
        master = ac.createGain();
        master.connect(ac.destination);
        applyVolume();
      }
      if (ac.state === 'suspended') ac.resume();
      enabled = true;
    } catch {
      enabled = false;
    }
    return enabled;
  },
  disable() {
    enabled = false;
  },
  // 22시 이후에는 절반 크기
  setNight(v) {
    night = !!v;
    applyVolume();
  },
  play(name) {
    if (!enabled || !ac || !SFX[name]) return;
    try {
      if (ac.state === 'suspended') ac.resume();
      SFX[name](ac.currentTime + 0.01);
    } catch {}
  },
};
