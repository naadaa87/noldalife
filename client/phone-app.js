// 폰 화면 — 입장, 대기실(방장은 게임 고르기), 게임 버튼, 결과.
import { esc, fmt, avatarSVG, crownSVG, Clock, updateTimers, morph, makeToaster, vibrate, AVATAR_COUNT, standRanks } from './common.js';
import { qrSVG } from './qr.js';
import { GAME_UI } from './games/index.js';
import { makeResultCard, shareCard } from './card.js';
import { checkNick } from '../src/lib/filter.js';
import { blobs } from './blobs.js';
import { paintArts } from './draw.js';

function who(S, pid) {
  return (S && S.players.find((p) => p.pid === pid)) || { pid, nick: '나간 사람', av: 0, on: false };
}

function avGrid(sel, act) {
  let h = '';
  for (let i = 0; i < AVATAR_COUNT; i++) {
    h += `<button type="button" data-act="${act}" data-v="${i}" aria-pressed="${sel === i}" aria-label="캐릭터 ${i + 1}">${avatarSVG(i)}</button>`;
  }
  return `<div class="av-grid">${h}</div>`;
}

export function mountPhone(root, options = {}) {
  const o = Object.assign(
    {
      code: '',
      label: '',
      profile: null,
      join: () => {},
      saveProfile: () => {},
      inviteUrl: (code) => code,
      base: '',
      home: '/',
      onRetry: null,
      toastHost: null,
      demo: false,
      defaults: {},
    },
    options,
  );
  const prof0 = o.profile || {};
  const clock = new Clock();
  const toast = makeToaster(o.toastHost || document.body);
  const st = {
    screen: 'join',
    S: null,
    P: null,
    pid: null,
    lineup: [],
    conn: '',
    joinErr: '',
    prof: {
      nick: typeof prof0.nick === 'string' ? prof0.nick : '',
      av: Number.isInteger(prof0.av) ? prof0.av : Math.floor(Math.random() * AVATAR_COUNT),
    },
    edit: null,
    pick: null,
    gopts: {},
    startErr: '',
    sheet: null,
    confirmEnd: false,
    confirmKick: null,
    card: null,
    busy: false,
    local: {},
  };
  let send = () => false;

  function ready() {
    return st.lineup.filter((g) => g.ready && GAME_UI[g.id]);
  }

  function gameOpts(id) {
    if (!st.gopts[id]) st.gopts[id] = Object.assign(GAME_UI[id].defaults(), o.defaults[id] || {});
    return st.gopts[id];
  }

  function isHost() {
    return !!(st.P && st.P.host);
  }

  function out(msg) {
    const ok = send(msg);
    if (!ok) toast('연결이 끊겨서 보내지 못했어요. 잠시 뒤 다시 눌러 주세요.');
    return ok;
  }

  // ── 화면 조각 ──
  function topHTML() {
    const S = st.S;
    const me = S && st.pid ? who(S, st.pid) : null;
    return `
      <header class="ph-top">
        <span class="wm"><b>판</b>깔아</span>
        <span class="grow"></span>
        ${o.code ? `<button type="button" class="code" data-act="sheet" data-v="invite">방 <b>${esc(o.code)}</b></button>` : ''}
        ${me ? `<button type="button" class="me-btn" data-act="sheet" data-v="profile"><span>${esc(me.nick)}</span>${avatarSVG(me.av)}</button>` : ''}
      </header>
      ${st.screen === 'room' && st.conn && st.conn !== 'open' ? '<div class="netbar">연결이 끊겼어요. 다시 연결하는 중이에요…</div>' : ''}`;
  }

  function joinHTML() {
    return `
      <main class="ph-body">
        <div class="join-head">
          <p class="room">${esc(o.label || '놀다')} · 방 ${esc(o.code)}</p>
          <h1>닉네임과 캐릭터를 정해 주세요</h1>
        </div>
        <form class="sec" data-form="join" novalidate>
          <div class="field">
            <label class="label" for="nick">닉네임 (2~8자)</label>
            <input id="nick" class="input" data-in="nick" maxlength="8" value="${esc(st.prof.nick)}" placeholder="예: 놀이꾼" autocomplete="nickname" enterkeyhint="go">
          </div>
          <div class="field">
            <span class="label">캐릭터</span>
            ${avGrid(st.prof.av, 'av')}
          </div>
          <p class="err" role="alert">${esc(st.joinErr)}</p>
          <button class="btn primary lg block" type="submit">입장하기</button>
        </form>
        <p class="privacy">닉네임과 캐릭터만 써요. 이름이나 전화번호는 묻지 않아요. 같은 폰으로 다시 들어오면 이어서 할 수 있도록 이 폰에만 무작위 기기 값을 저장해요.</p>
      </main>`;
  }

  function waitHTML(title, sub) {
    return `<main class="ph-body"><div class="end"><div class="spinner sm"></div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ''}</div></main>`;
  }

  function endHTML(title, sub, btns) {
    return `<main class="ph-body"><div class="end"><h1>${esc(title)}</h1><p>${esc(sub)}</p>${btns}</div></main>`;
  }

  function inviteBox(S) {
    const url = o.inviteUrl(o.code);
    return `
      <section class="sec">
        <div class="sec-head"><h2>친구 부르기</h2><button type="button" class="btn sm" data-act="copy">링크 복사</button></div>
        <div class="invite">${qrSVG(url)}<div><p class="small">방 번호</p><div class="code-big">${esc(o.code)}</div><p class="small">${
          S && S.tvOn ? 'TV 화면의 QR을 찍어도 돼요.' : 'TV 없이 폰으로만 하고 있어요. 친구가 이 QR을 찍으면 같이 할 수 있어요.'
        }</p></div></div>
      </section>`;
  }

  function playersBox(S) {
    const online = S.players.filter((p) => p.on).length;
    const rows = S.players
      .map((p) => {
        const badges = `${p.pid === S.host ? '<span class="badge host">방장</span>' : ''}${p.pid === st.pid ? '<span class="badge me">나</span>' : ''}`;
        return `<li class="prow ${p.on ? '' : 'off'}" data-k="${p.pid}">${avatarSVG(p.av)}<div class="nm"><span>${esc(p.nick)}</span>${badges}</div><span class="side">${
          p.on ? (S.pp[p.pid] ? `${S.pp[p.pid]}P` : '') : '연결 끊김'
        }</span></li>`;
      })
      .join('');
    return `
      <section class="sec">
        <div class="sec-head"><h2>같이 있는 사람 <span class="count">${online}</span></h2>${isHost() && S.players.length > 1 ? '<button type="button" class="btn sm" data-act="sheet" data-v="manage">관리</button>' : ''}</div>
        <ul class="plist">${rows}</ul>
      </section>`;
  }

  function todayBox(S) {
    if (!S.plays || !S.standings.length) return '';
    const rows = standRanks(S.standings)
      .slice(0, 8)
      .map((r) => {
        const p = who(S, r.pid);
        return `<li class="prow ranked ${r.rank === 1 ? 'top' : ''}" data-k="t-${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(
          p.av,
        )}<div class="nm"><span>${esc(p.nick)}</span>${r.pid === S.mvp ? crownSVG() : ''}</div><span class="side">${r.pp}P</span></li>`;
      })
      .join('');
    return `<section class="sec"><div class="sec-head"><h2>오늘의 순위</h2><span class="small">${S.plays}판째 · 1위가 오늘의 MVP</span></div><ul class="plist">${rows}</ul></section>`;
  }

  function hostPanel() {
    const list = ready();
    if (!list.length) return '<section class="sec"><p class="lead">게임 목록을 불러오는 중이에요.</p></section>';
    if (!st.pick || !list.find((g) => g.id === st.pick)) st.pick = list[0].id;
    const meta = list.find((g) => g.id === st.pick);
    const ui = GAME_UI[st.pick];
    const soon = st.lineup.filter((g) => !g.ready);
    return `
      <section class="sec">
        <div class="sec-head"><h2>게임 고르기</h2><span class="small">방장 화면</span></div>
        <div class="game-list">${list
          .map(
            (g) =>
              `<button type="button" class="game-card" data-act="pick" data-v="${g.id}" aria-pressed="${g.id === st.pick}"><span class="no">${esc(g.no)}</span><div><b>${esc(g.name)}</b><span>${esc(
                g.desc,
              )} · ${esc(g.people)}</span></div><span class="tick"></span></button>`,
          )
          .join('')}</div>
        ${soon.length ? `<p class="small">곧 열려요: ${soon.map((g) => esc(g.name)).join(', ')}</p>` : ''}
        <div>${ui.optionsHTML(gameOpts(st.pick), meta, o.base, st.S, st.pid)}</div>
        ${st.startErr ? `<p class="err" role="alert">${esc(st.startErr)}</p>` : ''}
        <button type="button" class="btn primary lg block" data-act="start">${esc(meta.name)} 시작하기</button>
      </section>`;
  }

  function guestPanel(S) {
    const host = who(S, S.host);
    const off = !host.on;
    return `
      <section class="sec">
        <div class="waiting"><span class="dots"><i></i><i></i><i></i></span><b>${off ? '방장 연결이 끊겼어요' : `방장 ${esc(host.nick)}님이 게임을 고르고 있어요`}</b></div>
        ${off ? '<p class="small">방장이 돌아오지 않으면 다른 사람이 방장을 맡을 수 있어요.</p><button type="button" class="btn block" data-act="claimhost">내가 방장 하기</button>' : ''}
      </section>`;
  }

  function lobbyHTML(S) {
    const me = who(S, st.pid);
    const head = S.tvOn
      ? `<div class="welcome">${avatarSVG(me.av)}<div><b>${esc(me.nick)}님, 들어왔어요</b><span>TV 화면에 내 캐릭터가 보이면 준비 끝이에요.</span></div></div>`
      : inviteBox(S);
    return `<main class="ph-body">${head}${isHost() ? hostPanel() : guestPanel(S)}${playersBox(S)}${todayBox(S)}</main>`;
  }

  function gameHTML(S) {
    const ui = GAME_UI[S.game.id];
    const body = ui
      ? ui.phone(S.game, st.P && st.P.game, S, { left: (dl) => clock.left(dl), local: st.local, pid: st.pid })
      : '<div class="end"><h1>이 게임은 아직 폰 화면이 없어요</h1></div>';
    let bar = '';
    if (isHost()) {
      // 게임마다 방장 버튼을 하나 더 두거나(hostExtra) ‘다음’ 버튼 이름을 장면에 맞게 바꿀 수 있다(nextLabel)
      const extra = ui && ui.hostExtra ? ui.hostExtra(S.game, st.P && st.P.game) || '' : '';
      const nextLabel = (ui && ui.nextLabel && ui.nextLabel(S.game)) || '다음으로 넘기기';
      bar = st.confirmEnd
        ? `<div class="hostbar"><div class="confirm"><span>게임을 끝낼까요?</span><button type="button" class="btn sm" data-act="end-no">계속하기</button><button type="button" class="btn sm primary" data-act="end-yes">끝내기</button></div></div>`
        : `<div class="hostbar">${extra}<button type="button" class="btn" data-act="next">${esc(nextLabel)}</button><button type="button" class="btn" data-act="end-ask">게임 끝내기</button></div>`;
    }
    return `<main class="ph-body">${body}</main>${bar}`;
  }

  function resultHTML(S) {
    const L = S.last;
    const ui = GAME_UI[L.game];
    const sum = ui && ui.summaryText ? ui.summaryText(L.summary) : '';
    const mine = L.ranking.find((r) => r.pid === st.pid);
    const unit = (n) => (L.unit === '개' ? `${n}개` : `${fmt(n)}${L.unit || '점'}`);
    const today = standRanks(S.standings).find((r) => r.pid === st.pid);
    const react = st.P && st.P.react;
    const pts = `<div class="pts"><span class="pp">+${(st.P && st.P.gain) ?? (L.gain && L.gain[st.pid]) ?? 0}P</span>${today ? `<span>오늘 ${today.pp}P · ${today.rank}위</span>` : ''}</div>`;
    // 게임이 내 결과 칸을 따로 그릴 수 있다(순위에 없는 주인공 퀴즈의 주인공 등)
    const head = ui && ui.myResult ? ui.myResult(L, st.pid, mine) : null;
    const myBox =
      mine || head
        ? `${head || `<div class="rank">${mine.rank}위</div><p class="lead">${unit(mine.score)} · ${L.ranking.length}명 중</p>`}${pts}`
        : '<p class="lead">이번 판에는 참여하지 않았어요. 다음 판부터 같이 해요.</p>';
    const rows = L.ranking
      .map(
        (r) =>
          `<li class="prow ranked ${r.rank === 1 ? 'top' : ''}" data-k="r-${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(
            r.av,
          )}<div class="nm"><span>${esc(r.nick)}</span>${r.pid === st.pid ? '<span class="badge me">나</span>' : ''}</div><span class="side">${unit(r.score)} · +${(L.gain && L.gain[r.pid]) || 0}P</span></li>`,
      )
      .join('');
    const hostBtns = isHost()
      ? '<div class="two-btn"><button type="button" class="btn primary lg" data-act="again">한 판 더</button><button type="button" class="btn lg" data-act="lobby">다른 게임 고르기</button></div>'
      : `<section class="sec"><div class="waiting"><span class="dots"><i></i><i></i><i></i></span><b>방장이 다음 게임을 고르는 중이에요</b></div></section>`;
    return `
      <main class="ph-body">
        <section class="my-result ${(mine && mine.rank === 1) || head ? 'r1' : ''}"><p class="small">${esc(L.name)}${sum ? ` · ${esc(sum)}` : ''}</p>${myBox}</section>
        ${hostBtns}
        ${
          mine
            ? `<section class="sec"><h2>이번 판 어땠어요?</h2><div class="react"><button type="button" class="btn" data-act="react" data-v="fun" aria-pressed="${react === 'fun'}">재밌었어요</button><button type="button" class="btn" data-act="react" data-v="meh" aria-pressed="${react === 'meh'}">그저 그랬어요</button></div><p class="small">게임을 다듬는 데 참고해요.</p></section>`
            : ''
        }
        ${ui && ui.resultHTML ? ui.resultHTML(L, st.pid, S) : ''}
        <div class="card-btns">${(ui && ui.cards ? ui.cards(L, st.pid) : [{ id: 'rank', label: '결과 카드 만들기' }])
          .map((c) => `<button type="button" class="btn block" data-act="card" data-v="${esc(c.id)}">${esc(c.label)}</button>`)
          .join('')}</div>
        <section class="sec"><h2>${esc((ui && ui.rankTitle ? ui.rankTitle(L) : '') || '이번 판 순위')}</h2><ul class="plist">${rows}</ul></section>
        ${todayBox(S)}
      </main>`;
  }

  // ── 아래 창 ──
  function sheetHTML() {
    const S = st.S;
    if (!st.sheet || !S) return '';
    let inner = '';
    if (st.sheet === 'profile') {
      const e = st.edit || (st.edit = { nick: who(S, st.pid).nick, av: who(S, st.pid).av, err: '' });
      inner = `
        <div class="sheet-head"><h2>내 프로필</h2><button type="button" class="btn sm ghost" data-act="close">닫기</button></div>
        <div class="field"><label class="label" for="nick2">닉네임</label><input id="nick2" class="input" data-in="nick2" maxlength="8" value="${esc(e.nick)}"></div>
        ${avGrid(e.av, 'av2')}
        <p class="err" role="alert">${esc(e.err)}</p>
        <button type="button" class="btn primary lg block" data-act="save-profile">저장하기</button>`;
    } else if (st.sheet === 'invite') {
      const url = o.inviteUrl(o.code);
      inner = `
        <div class="sheet-head"><h2>친구 부르기</h2><button type="button" class="btn sm ghost" data-act="close">닫기</button></div>
        <div class="invite-big">${qrSVG(url, { cls: 'qr-lg' })}<div class="code-big">${esc(o.code)}</div></div>
        <div class="field"><label class="label" for="link">입장 링크</label><input id="link" class="input" readonly value="${esc(url)}"></div>
        <button type="button" class="btn dark block" data-act="copy">링크 복사</button>`;
    } else if (st.sheet === 'manage') {
      const rows = S.players
        .filter((p) => p.pid !== st.pid)
        .map((p) => {
          const asking = st.confirmKick === p.pid;
          const acts = asking
            ? `<button type="button" class="btn sm" data-act="kick-no">취소</button><button type="button" class="btn sm primary" data-act="kick-yes" data-v="${p.pid}">내보내기</button>`
            : `<button type="button" class="btn sm" data-act="makehost" data-v="${p.pid}">방장 넘기기</button><button type="button" class="btn sm" data-act="kick-ask" data-v="${p.pid}">내보내기</button>`;
          return `<div class="manage-row" data-k="${p.pid}">${avatarSVG(p.av)}<div class="nm">${esc(p.nick)}${
            p.on ? '' : ' <span class="small">연결 끊김</span>'
          }${asking ? '<div class="small">30분 동안 다시 들어올 수 없어요.</div>' : ''}</div><div class="acts">${acts}</div></div>`;
        })
        .join('');
      inner = `<div class="sheet-head"><h2>사람 관리</h2><button type="button" class="btn sm ghost" data-act="close">닫기</button></div><div>${rows || '<p class="lead">아직 다른 사람이 없어요.</p>'}</div>`;
    } else if (st.sheet === 'card') {
      inner = `<div class="sheet-head"><h2>결과 카드</h2><button type="button" class="btn sm ghost" data-act="close">닫기</button></div>
        ${
          st.card
            ? `<div class="card-preview"><img src="${st.card.url}" alt="이번 판 결과 카드"></div>
               <p class="small">이미지를 길게 누르면 사진첩에 저장할 수 있어요.</p>
               ${o.demo ? '' : `<div class="two-btn"><button type="button" class="btn dark" data-act="share">공유하기</button><a class="btn" href="${st.card.url}" download="nolda-result.png">이미지 저장</a></div>`}`
            : '<div class="end slim"><div class="spinner sm"></div><h1>카드를 만드는 중이에요</h1></div>'
        }`;
    }
    return `<div class="sheet-wrap" data-act="backdrop"><div class="sheet" role="dialog" aria-modal="true">${inner}</div></div>`;
  }

  // ── 그리기 ──
  function render() {
    const S = st.S;
    let body = '';
    let fill = false;
    if (st.screen === 'join') body = joinHTML();
    else if (st.screen === 'joining') body = waitHTML('입장하는 중이에요', '');
    else if (st.screen === 'kicked') body = endHTML('방장이 이 방에서 내보냈어요', '30분 뒤에 다시 들어올 수 있어요.', `<a class="btn" href="${esc(o.home)}">처음 화면으로</a>`);
    else if (st.screen === 'replaced')
      body = endHTML('다른 창에서 같은 폰으로 들어왔어요', '이 창의 연결은 끊었어요. 이 창에서 계속하려면 아래 버튼을 눌러 주세요.', '<button type="button" class="btn primary" data-act="retry">여기서 계속하기</button>');
    else if (st.screen === 'closed') body = endHTML('방이 닫혔어요', 'TV 화면의 새 QR을 찍거나 방 번호를 다시 확인해 주세요.', `<a class="btn primary" href="${esc(o.home)}">방 번호 다시 넣기</a>`);
    else if (!S || !st.P) body = waitHTML('입장하는 중이에요', '');
    else if (S.phase === 'game' && S.game) {
      body = gameHTML(S);
      fill = true;
    } else if (S.phase === 'result' && S.last) body = resultHTML(S);
    else body = lobbyHTML(S);

    morph(root, `<div class="phone ${fill ? 'fill' : ''}">${topHTML()}${body}</div>${sheetHTML()}`);
    updateTimers(root, clock);
    paintArts(root);
    // 게임이 화면을 그린 뒤 할 일(그림판 연결 등)
    const g = S && S.phase === 'game' && S.game;
    const ui = g && GAME_UI[g.id];
    if (ui && ui.mount) ui.mount(root, g, st.P && st.P.game, gameApi());
  }

  // ── 이벤트 ──
  root.addEventListener('submit', (e) => {
    // 게임 안의 입력 칸(주관식 답 등): 엔터나 제출 버튼으로 보낸다
    const gf = e.target.closest('[data-gform]');
    if (gf) {
      e.preventDefault();
      gameAct(gf.dataset.gform, gf.dataset);
      render();
      return;
    }
    const f = e.target.closest('[data-form]');
    if (!f) return;
    e.preventDefault();
    if (f.dataset.form === 'join') {
      const nick = String(st.prof.nick || '').trim();
      const bad = checkNick(nick);
      if (bad) {
        st.joinErr = bad;
        render();
        return;
      }
      st.prof.nick = nick;
      st.joinErr = '';
      st.screen = 'joining';
      o.saveProfile(st.prof);
      render();
      o.join(st.prof);
    }
  });

  // 누르고 있는 동안만 보이는 칸(라이어 게임 제시어 등): data-hold 를 단 요소
  // 다시 그려도 보이던 상태가 유지되도록 st.local.hold 에 기억해 둔다
  function holdOn(el) {
    st.local.hold = el.dataset.hold;
    el.classList.add('show');
  }
  function holdOff() {
    if (!st.local.hold) return;
    st.local.hold = null;
    root.querySelectorAll('[data-hold].show').forEach((el) => el.classList.remove('show'));
  }
  root.addEventListener('pointerdown', (e) => {
    const h = e.target.closest('[data-hold]');
    if (!h) return;
    e.preventDefault();
    holdOn(h);
    vibrate(8);
  });
  root.addEventListener('pointerout', (e) => {
    if (e.target.closest('[data-hold]') && !e.relatedTarget?.closest?.('[data-hold]')) holdOff();
  });
  root.addEventListener('contextmenu', (e) => {
    if (e.target.closest('[data-hold]')) e.preventDefault();
  });
  root.addEventListener('keydown', (e) => {
    const h = e.target.closest && e.target.closest('[data-hold]');
    if (h && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault();
      holdOn(h);
    }
  });
  root.addEventListener('keyup', (e) => {
    if (e.target.closest && e.target.closest('[data-hold]')) holdOff();
  });
  window.addEventListener('pointerup', holdOff);
  window.addEventListener('pointercancel', holdOff);
  window.addEventListener('blur', holdOff);
  document.addEventListener('visibilitychange', holdOff);

  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.gin) {
      // 게임 입력 칸 내용은 다시 그리지 않고 기억만 한다(제출할 때 쓴다)
      st.local[t.dataset.gin] = t.value;
      return;
    }
    if (t.dataset.in === 'nick') st.prof.nick = t.value;
    else if (t.dataset.in === 'nick2' && st.edit) st.edit.nick = t.value;
    else if (t.dataset.act === 'optin' && st.pick) {
      const nv = GAME_UI[st.pick].setOpt(gameOpts(st.pick), t.dataset.k, t.value);
      if (typeof nv === 'string' && nv !== t.value) t.value = nv;
      st.startErr = '';
    }
  });

  root.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    const v = b.dataset.v;
    if (act === 'backdrop') {
      if (e.target !== b) return;
      st.sheet = null;
      st.confirmKick = null;
      render();
      return;
    }
    if (act.startsWith('g:')) {
      gameAct(act.slice(2), b.dataset);
      render();
      return;
    }
    switch (act) {
      case 'av':
        st.prof.av = Number(v);
        break;
      case 'av2':
        if (st.edit) st.edit.av = Number(v);
        break;
      case 'ans': {
        const g = st.P && st.P.game;
        if (!g || g.ans != null) return;
        if (out({ t: 'ans', v: Number(v) })) {
          g.ans = Number(v);
          vibrate(15);
        }
        break;
      }
      case 'pick':
        st.pick = v;
        st.startErr = '';
        break;
      case 'opt':
        GAME_UI[st.pick].setOpt(gameOpts(st.pick), b.dataset.k, v);
        st.startErr = '';
        break;
      case 'start': {
        const msg = GAME_UI[st.pick].startMsg(gameOpts(st.pick));
        if (msg.err) st.startErr = msg.err;
        else out(msg);
        break;
      }
      case 'next':
        out({ t: 'next' });
        return;
      case 'end-ask':
        st.confirmEnd = true;
        break;
      case 'end-no':
        st.confirmEnd = false;
        break;
      case 'end-yes':
        st.confirmEnd = false;
        out({ t: 'end' });
        break;
      case 'again':
        out({ t: 'again' });
        return;
      case 'lobby':
        out({ t: 'lobby' });
        return;
      case 'claimhost':
        out({ t: 'claimhost' });
        return;
      case 'react':
        if (st.P) st.P.react = v;
        out({ t: 'react', v });
        break;
      case 'sheet':
        st.sheet = v;
        st.edit = null;
        st.confirmKick = null;
        break;
      case 'close':
        st.sheet = null;
        st.confirmKick = null;
        break;
      case 'kick-ask':
        st.confirmKick = v;
        break;
      case 'kick-no':
        st.confirmKick = null;
        break;
      case 'kick-yes':
        st.confirmKick = null;
        out({ t: 'kick', pid: v });
        break;
      case 'makehost':
        out({ t: 'makehost', pid: v });
        st.sheet = null;
        break;
      case 'save-profile': {
        const ed = st.edit;
        if (!ed) return;
        const nick = String(ed.nick || '').trim();
        const bad = checkNick(nick);
        if (bad) {
          ed.err = bad;
          break;
        }
        if (out({ t: 'profile', nick, av: ed.av })) {
          st.prof = { nick, av: ed.av };
          o.saveProfile(st.prof);
          st.sheet = null;
          toast('프로필을 바꿨어요.');
        }
        break;
      }
      case 'copy': {
        const url = o.inviteUrl(o.code);
        try {
          await navigator.clipboard.writeText(url);
          toast('입장 링크를 복사했어요.');
        } catch {
          st.sheet = 'invite';
          render();
          const inp = root.querySelector('#link');
          if (inp) inp.select();
          toast('링크를 길게 눌러 복사해 주세요.');
        }
        return;
      }
      case 'card':
        await openCard(v);
        return;
      case 'share': {
        const ok = st.card && (await shareCard(st.card.blob));
        if (!ok) toast('이 브라우저에서는 바로 공유가 안 돼요. 이미지를 길게 눌러 저장해 주세요.');
        return;
      }
      case 'retry':
        st.screen = 'joining';
        render();
        if (o.onRetry) o.onRetry();
        return;
      default:
        return;
    }
    render();
  });

  function gameApi() {
    const S = st.S;
    return {
      send: out,
      local: st.local,
      me: st.P && st.P.game,
      game: S && S.game,
      vibrate,
      toast,
      left: (dl) => clock.left(dl),
      rerender: () => render(),
    };
  }

  function gameAct(name, dataset) {
    const S = st.S;
    const ui = S && S.game && GAME_UI[S.game.id];
    if (!ui || !ui.act) return;
    ui.act(name, dataset, gameApi());
  }

  async function openCard(id) {
    const S = st.S;
    if (!S || !S.last) return;
    st.sheet = 'card';
    st.card = null;
    render();
    const L = S.last;
    const ui = GAME_UI[L.game];
    try {
      if (ui && ui.makeCard && id && id !== 'rank') st.card = await ui.makeCard(id, L, S, st.pid);
      else st.card = await makeResultCard({
        title: L.name,
        summary: ui && ui.summaryText ? ui.summaryText(L.summary) : '',
        label: S.label,
        ended: Date.now(),
        rows: L.ranking,
        unit: L.unit,
        meId: st.pid,
      });
    } catch {
      st.card = null;
    }
    if (!st.card) {
      st.sheet = null;
      toast('카드를 만들지 못했어요.');
    }
    render();
  }

  setInterval(() => {
    updateTimers(root, clock);
    // 게임별 시간 맞춰 할 일(그림 릴레이: 시간이 끝나기 직전 자동 제출)
    const S = st.S;
    const ui = S && S.phase === 'game' && S.game && GAME_UI[S.game.id];
    if (ui && ui.tick) ui.tick(S.game, st.P && st.P.game, gameApi());
  }, 100);
  render();
  blobs.onChange(() => paintArts(root));

  return {
    setSend(fn) {
      send = fn;
      blobs.setSender(fn);
    },
    setStatus(s) {
      if (st.conn === s) return;
      st.conn = s;
      render();
    },
    handle(m) {
      switch (m.t) {
        case 'welcome':
          st.pid = m.pid;
          st.lineup = m.lineup || [];
          st.screen = 'room';
          break;
        case 'state': {
          clock.sync(m.now);
          const prev = st.S;
          st.S = m;
          if (m.game && (!prev || !prev.game || prev.game.key !== m.game.key)) st.local = {};
          if (!prev || prev.phase !== m.phase) {
            st.confirmEnd = false;
            st.startErr = '';
            if (st.sheet === 'card' && m.phase !== 'result') st.sheet = null;
          }
          break;
        }
        case 'priv': {
          const prevMe = st.P && st.P.game;
          const prevG = st.prevG;
          st.P = m;
          const S = st.S;
          if (S && S.game && GAME_UI[S.game.id] && GAME_UI[S.game.id].haptics) {
            const h = GAME_UI[S.game.id].haptics(prevG, S.game, prevMe, m.game);
            if (h) vibrate(h);
          }
          st.prevG = S && S.game ? { id: S.game.id, phase: S.game.phase, i: S.game.i } : null;
          break;
        }
        case 'toast':
          toast(m.msg);
          return;
        case 'blob':
          blobs.receive(m);
          return;
        case 'error':
          st.screen = 'join';
          st.joinErr = m.msg || '들어가지 못했어요. 다시 시도해 주세요.';
          break;
        case 'kicked':
          st.screen = 'kicked';
          st.sheet = null;
          break;
        case 'replaced':
          st.screen = 'replaced';
          st.sheet = null;
          break;
        case 'reset':
          st.screen = 'closed';
          st.sheet = null;
          break;
        default:
          return;
      }
      render();
    },
    autoJoin() {
      st.screen = 'joining';
      render();
      o.join(st.prof);
    },
    closed() {
      st.screen = 'closed';
      st.sheet = null;
      render();
    },
    get screen() {
      return st.screen;
    },
  };
}
