// TV 화면 — 무대 역할만 한다. 게임 조작은 방장 폰에서 한다.
import { esc, fmt, avatarSVG, crownSVG, Clock, updateTimers, isNight, morph, standRanks } from './common.js';
import { qrSVG } from './qr.js';
import { sound } from './sound.js';
import { GAME_UI } from './games/index.js';
import { blobs } from './blobs.js';
import { paintArts } from './draw.js';

const STAGE_W = 1920;
const STAGE_H = 1080;

function who(S, pid) {
  return S.players.find((p) => p.pid === pid) || { pid, nick: '나간 사람', av: 0, on: false };
}

export function mountTV(root, options = {}) {
  const o = Object.assign(
    {
      joinUrl: (code) => code,
      siteLabel: '',
      menu: true,
      fullscreen: true,
      onMenu: null,
    },
    options,
  );

  root.classList.add('tv-root');
  root.innerHTML = '<div class="tv-stage"><header class="tv-top"></header><main class="tv-main"></main><div class="tv-layer"></div></div>';
  const stage = root.querySelector('.tv-stage');
  const topEl = stage.querySelector('.tv-top');
  const mainEl = stage.querySelector('.tv-main');
  const layer = stage.querySelector('.tv-layer');
  const clock = new Clock();
  const ctx = { left: (dl) => clock.left(dl), now: () => clock.now() };
  const st = { S: null, lineup: [], conn: 'connecting', everOpen: false, lastTick: null, night: isNight(), qrFor: '', qr: '', dialog: '' };
  sound.setNight(st.night);

  function fit() {
    const w = root.clientWidth;
    const h = root.clientHeight;
    if (!w || !h) return;
    const s = Math.min(w / STAGE_W, h / STAGE_H);
    const x = Math.round((w - STAGE_W * s) / 2);
    const y = Math.round((h - STAGE_H * s) / 2);
    stage.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  }
  if (typeof ResizeObserver === 'function') new ResizeObserver(fit).observe(root);
  window.addEventListener('resize', fit);
  fit();

  function toggleFullscreen() {
    const d = document;
    const el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) {
        (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      } else {
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        const p = req && req.call(el);
        if (p && p.catch) p.catch(() => {});
      }
    } catch {}
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'sound') {
      if (sound.on) sound.disable();
      else if (sound.enable()) sound.play('join');
      renderTop();
    } else if (act === 'full') {
      toggleFullscreen();
    } else if (act === 'menu' && o.onMenu) {
      o.onMenu();
    }
  });

  // ── 상단 띠 ──
  function renderTop() {
    const S = st.S;
    const online = S ? S.players.filter((p) => p.on).length : 0;
    morph(
      topEl,
      `<span class="wm"><b>판</b>깔아</span>
      ${S && S.label ? `<span class="room-label">${esc(S.label)}</span>` : ''}
      <span class="grow"></span>
      ${st.night ? '<span class="tv-chip night">야간 모드 · 소리 절반</span>' : ''}
      <button type="button" class="tv-btn ${sound.on ? 'on' : 'hot'}" data-act="sound">${sound.on ? '소리 켜짐' : '소리 켜기'}</button>
      ${o.fullscreen ? '<button type="button" class="tv-btn" data-act="full">전체 화면</button>' : ''}
      ${o.menu ? '<button type="button" class="tv-btn" data-act="menu">설정</button>' : ''}
      ${S ? `<span class="tv-chip">${online}명</span><span class="tv-chip code">방 번호 <b>${esc(S.code)}</b></span>` : ''}`,
    );
  }

  // ── 대기실 ──
  function lobbyHTML(S) {
    const url = o.joinUrl(S.code);
    if (st.qrFor !== url) {
      st.qrFor = url;
      st.qr = qrSVG(url);
    }
    const many = S.players.length > 15;
    const crowd = S.players.length
      ? S.players
          .map(
            (p) =>
              `<li class="member ${p.on ? '' : 'off'}" data-k="${p.pid}">${p.pid === S.host ? crownSVG() : ''}${avatarSVG(p.av)}<span class="nick">${esc(p.nick)}</span>${
                S.pp[p.pid] ? `<span class="pp">${S.pp[p.pid]}P</span>` : ''
              }</li>`,
          )
          .join('')
      : `<li class="crowd-empty" data-k="empty">아직 아무도 없어요. QR을 찍고 닉네임을 정하면 여기에 나타나요.</li>${'<li class="member empty"><span class="ghost"></span></li>'.repeat(5)}`;

    let foot;
    if (S.plays > 0 && S.standings.length) {
      const top = standRanks(S.standings).slice(0, 3);
      foot = `<div class="foot-box"><h3>오늘의 순위</h3><ol class="today-mini">${top
        .map((r) => {
          const p = who(S, r.pid);
          return `<li><span class="rk">${r.rank}</span>${avatarSVG(p.av)}${esc(p.nick)} <span class="muted">${r.pp}P</span></li>`;
        })
        .join('')}</ol><span class="plays">오늘 ${S.plays}판째</span></div>`;
    } else {
      const ready = st.lineup.filter((g) => g.ready);
      foot = `<div class="foot-box"><h3>지금 할 수 있는 게임</h3><div class="games">${ready
        .map((g) => `<span class="game-pill"><small>${esc(g.no)}</small>${esc(g.name)}</span>`)
        .join('')}</div></div>`;
    }

    const host = who(S, S.host);
    const sub = S.players.length ? `방장 <b>${esc(host.nick)}</b>님 폰에서 게임을 고르면 시작해요` : '처음 들어온 사람이 방장이 돼요';
    return `
      <section class="lobby">
        <div class="join-card">
          <div class="qr-box">${st.qr}</div>
          <p class="how">폰 카메라로 QR을 찍어 주세요</p>
          <p class="alt">앱 설치·회원가입 없이 바로 들어와요<br>또는 <b>${esc(o.siteLabel)}</b>에서 방 번호 입력</p>
          <div class="big-code">${esc(S.code)}</div>
        </div>
        <div class="lobby-right">
          <div class="lobby-head"><h2>들어온 사람 <b>${S.players.filter((p) => p.on).length}</b></h2><p>${sub}</p></div>
          <ul class="crowd ${many ? 'many' : ''}">${crowd}</ul>
          <div class="lobby-foot">${foot}</div>
        </div>
      </section>`;
  }

  // ── 한 판 결과 + 오늘의 순위 ──
  function resultHTML(S) {
    const L = S.last;
    const ui = GAME_UI[L.game];
    const sum = ui && ui.summaryText ? ui.summaryText(L.summary) : '';
    const unit = (n) => (L.unit === '개' ? `${n}개` : `${fmt(n)}${L.unit || '점'}`);
    const rows = L.ranking.slice(0, 12);
    const list = rows
      .map(
        (r) =>
          `<li class="rank-row r${r.rank}" data-k="${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(r.av)}<span class="nm">${esc(r.nick)}</span><span class="sc">${unit(
            r.score,
          )}</span><span class="gain">+${(L.gain && L.gain[r.pid]) || 0}P</span></li>`,
      )
      .join('');
    const today = standRanks(S.standings).slice(0, 5);
    const mvp = S.mvp ? who(S, S.mvp) : null;
    const mvpPP = S.mvp ? S.pp[S.mvp] || 0 : 0;
    // 게임이 결과 칸을 따로 그리면 그것을 쓴다(제목·본문·안내 한 줄)
    const own = (ui && ui.tvResult ? ui.tvResult(L, S) : null) || {};
    return `
      <section class="result">
        <div class="res-main">
          <p class="eyebrow">${esc(L.name)}${sum ? ` · ${esc(sum)}` : ''}</p>
          <h2 class="display">${esc(own.title || '이번 판 결과')}</h2>
          ${own.body || `<ol class="res-list ${rows.length > 6 ? 'two' : ''}">${list}</ol>`}
          ${own.note ? `<p class="res-note">${esc(own.note)}</p>` : ''}
          <p class="hint-line">방장 폰에서 ‘한 판 더’를 누르면 같은 설정으로 다시 시작해요.</p>
        </div>
        <aside class="res-today">
          <h3>오늘의 순위</h3>
          <p class="sub">파티 포인트 · 1위 10P · 2위 7P · 3위 5P · 참여 3P</p>
          ${
            mvp
              ? `<div class="mvp">${avatarSVG(mvp.av)}<div><p>오늘의 MVP</p><b>${esc(mvp.nick)}</b></div><b class="mvp-pp">${mvpPP}P</b></div>`
              : ''
          }
          <ol>${today
            .map((r) => {
              const p = who(S, r.pid);
              return `<li class="rank-row r${r.rank}" data-k="t-${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}${
                r.pid === S.mvp ? crownSVG() : ''
              }</span><span class="sc">${r.pp}P</span></li>`;
            })
            .join('')}</ol>
        </aside>
      </section>`;
  }

  function renderMain() {
    const S = st.S;
    if (!S) return;
    let key;
    let inner;
    if (S.phase === 'game' && S.game && GAME_UI[S.game.id]) {
      const ui = GAME_UI[S.game.id];
      key = `g:${S.game.id}:${ui.key(S.game)}`;
      inner = ui.tv(S.game, S, ctx);
    } else if (S.phase === 'result' && S.last) {
      key = `result:${S.plays}`;
      inner = resultHTML(S);
    } else {
      key = 'lobby';
      inner = lobbyHTML(S);
    }
    morph(mainEl, `<div class="tv-scene" data-k="${esc(key)}">${inner}</div>`);
    updateTimers(mainEl, clock);
    paintArts(mainEl);
  }

  function renderLayer() {
    let html = '';
    if (st.dialog) {
      html = st.dialog;
    } else if (!st.everOpen) {
      html = '<div class="tv-cover"><div class="spinner"></div><h2>방을 여는 중이에요</h2></div>';
    } else if (st.conn !== 'open') {
      html = '<div class="tv-cover"><div class="spinner"></div><h2>연결이 잠시 끊겼어요</h2><p>다시 연결하는 중이에요. 인터넷 연결을 확인해 주세요.</p></div>';
    }
    morph(layer, html);
  }

  function playSounds(prev, next) {
    if (!sound.on || !prev) return;
    if (next.players.length > prev.players.length) sound.play('join');
    if (next.phase === 'game' && next.game && GAME_UI[next.game.id] && GAME_UI[next.game.id].sounds) {
      const list = GAME_UI[next.game.id].sounds(prev.phase === 'game' ? prev.game : null, next.game) || [];
      for (const [name, delay] of list) {
        if (delay) setTimeout(() => sound.play(name), delay);
        else sound.play(name);
      }
    }
  }

  function render() {
    renderTop();
    renderMain();
    renderLayer();
  }

  setInterval(() => {
    updateTimers(mainEl, clock);
    const S = st.S;
    const ui = S && S.phase === 'game' && S.game ? GAME_UI[S.game.id] : null;
    // 남은 5초 째깍 소리: 게임마다 고르는 단계에서만(기본은 퀴즈 문제 단계)
    // 화면에 보이는 마감이 따로 있는 게임(그림 릴레이: 폰이 자동 제출할 여유를 둔다)은 그 시각에 맞춘다
    const dl = !ui ? 0 : ui.tickDeadline ? ui.tickDeadline(S.game) : S.deadline;
    const ticking = ui && dl && (ui.ticks ? ui.ticks(S.game) : S.game.phase === 'q');
    if (ticking) {
      const sec = Math.ceil(clock.left(dl) / 1000);
      if (sec !== st.lastTick && sec > 0 && sec <= 5) sound.play('tick');
      st.lastTick = sec;
    }
  }, 100);

  setInterval(() => {
    const n = isNight();
    if (n !== st.night) {
      st.night = n;
      sound.setNight(n);
      renderTop();
    }
  }, 60000);

  render();
  // 그림(그림 릴레이)을 받으면 화면의 빈 그림 칸을 채운다
  blobs.onChange(() => paintArts(mainEl));

  return {
    // 그림 요청을 보낼 연결(체험판은 가짜 연결)
    setSend(fn) {
      blobs.setSender(fn);
    },
    handle(m) {
      if (m.t === 'blob') {
        blobs.receive(m);
        return;
      }
      if (m.t === 'welcome') {
        st.lineup = m.lineup || [];
        render();
      } else if (m.t === 'state') {
        clock.sync(m.now);
        const prev = st.S;
        st.S = m;
        playSounds(prev, m);
        render();
      }
    },
    setStatus(s) {
      st.conn = s;
      if (s === 'open') st.everOpen = true;
      renderLayer();
    },
    showDialog(html) {
      st.dialog = `<div class="tv-dialog"><div class="box">${html}</div></div>`;
      renderLayer();
      return layer.querySelector('.tv-dialog');
    },
    closeDialog() {
      st.dialog = '';
      renderLayer();
    },
    get state() {
      return st.S;
    },
  };
}
