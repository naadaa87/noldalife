// G06 그림 릴레이 — TV·폰 화면, 그림판, 방장 설정, 결과 카드
import { esc, fmt, avatarSVG } from '../common.js';
import { checkLine, RELAY_TEXT_MAX } from '../../src/games/relay-check.js';
import { COLORS, COLOR_NAMES, bindPad, prefetch } from '../draw.js';
import { blobs } from '../blobs.js';
import { makeRelayCard } from '../card.js';

function who(S, pid) {
  return (S && S.players.find((p) => p.pid === pid)) || { pid, nick: '나간 사람', av: 0, on: false };
}

// 서버 relay.js 의 kindOf 와 같다(문제 은행을 화면 코드에 싣지 않으려고 따로 둔다)
function kindAt(start, r) {
  if (start === 'write') return r === 0 ? 'start' : r % 2 === 1 ? 'draw' : 'desc';
  return r % 2 === 0 ? 'draw' : 'desc';
}

const KIND_LABEL = { start: '시작 문장', draw: '그리기', desc: '그림 보고 쓰기' };
const DRAW_SEC = { normal: 60, kids: 90 };
const SIZE_NAMES = ['가는 펜', '중간 펜', '굵은 펜'];
const AUTO_SEND_MS = 700; // 시간이 이만큼 남으면 폰이 알아서 낸다

// ── 아이콘 ──
function penSVG(cls = '') {
  return `<svg class="ic-pen ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L16.6 4a2.1 2.1 0 0 1 3 0l.4.4a2.1 2.1 0 0 1 0 3L8.6 18.8 4 20Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M14.4 6.2l3.4 3.4" stroke="currentColor" stroke-width="2.2"/></svg>`;
}
function brushSVG(cls = '') {
  return `<svg class="ic-brush ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0 0 18c1.4 0 2.1-.9 2.1-1.9 0-1.2-1-1.7-1-2.9 0-1 .8-1.8 1.9-1.8H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="7.6" cy="11.4" r="1.6" fill="currentColor"/><circle cx="10.2" cy="7.2" r="1.6" fill="currentColor"/><circle cx="15.2" cy="7.4" r="1.6" fill="currentColor"/></svg>`;
}
function heartSVG(cls = '') {
  return `<svg class="hrt ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.6 1.5 12 1.5 7.3 1.5 4 4 1.5 7.1 1.5c2 0 3.8 1.1 4.9 2.8 1.1-1.7 2.9-2.8 4.9-2.8 3.1 0 5.6 2.5 5.6 5.8 0 4.7-3.5 8.3-10.5 13.7Z" fill="currentColor"/></svg>`;
}
function checkSVG() {
  return '<svg class="chk" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function undoSVG() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14L4 9l5-5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
}
function trashSVG() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M5.6 7l1 12.4A2 2 0 0 0 8.6 21h6.8a2 2 0 0 0 2-1.6L18.4 7M9 7V4.6A1.6 1.6 0 0 1 10.6 3h2.8A1.6 1.6 0 0 1 15 4.6V7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function eraserSVG() {
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.2 3.8l4 4a1.8 1.8 0 0 1 0 2.6L11 19.6H6.4l-2.6-2.6a1.8 1.8 0 0 1 0-2.6L13.6 3.8a1.8 1.8 0 0 1 2.6 0Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><path d="M9 8.6l6.4 6.4M11 19.6h9" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';
}
function eyeOffSVG() {
  return '<svg class="eyeoff" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M10.6 5.1c.5-.1.9-.1 1.4-.1 6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.2M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
}
function arrowSVG() {
  return '<svg class="arr" viewBox="0 0 48 24" aria-hidden="true"><path d="M2 12h40M32 3l10 9-10 9" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

// 그림 칸: 그림은 상태와 따로 받아 와서 paintArts 가 그린다
function artHTML(id, px, cls = '') {
  if (!id) return `<div class="rl-noart ${cls}">${eyeOffSVG()}<span>가려진 그림</span></div>`;
  return `<canvas class="rl-art ${cls}" data-art="${esc(id)}" data-k="a-${esc(id)}-${px}" width="${px}" height="${px}"></canvas>`;
}

function liveOf(g) {
  return g.players.filter((p) => !g.gone.includes(p));
}

function stepLabel(g) {
  return `${g.round + 1}/${g.rounds}단계`;
}

function playTitle(g) {
  const sec = DRAW_SEC[g.mode] || 60;
  if (g.kind === 'start') return ['시작 문장을 써 주세요', '다음 사람이 이 문장을 그림으로 그려요. 엉뚱할수록 재밌어요!'];
  if (g.kind === 'draw') return [g.start === 'random' && g.round === 0 ? '제시어를 그림으로!' : '문장을 그림으로!', `그림 실력은 상관없어요. ${sec}초 안에 그려 주세요!`];
  return ['그림을 보고 한 문장으로', '무엇을 그린 걸까요? 보이는 대로 적어 주세요.'];
}

// 진행 단계 줄(TV)
function stepsHTML(g) {
  const steps = [];
  if (g.start === 'random') steps.push({ k: 'sys', st: 'done' });
  for (let r = 0; r < g.rounds; r++) steps.push({ k: kindAt(g.start, r), st: g.phase !== 'play' || r < g.round ? 'done' : r === g.round ? 'cur' : '' });
  return `<ol class="rl-steps ${steps.length > 6 ? 'many' : ''}">${steps
    .map((s) => `<li class="${s.st} ${s.k}">${s.k === 'draw' ? brushSVG() : penSVG()}<span>${s.k === 'sys' ? '제시어' : s.k === 'draw' ? '그림' : '문장'}</span></li>`)
    .join('')}</ol>`;
}

// 한 장면(문장) — TV 감상
function sayHTML(S, it, label, cls = '') {
  const p = it.by ? who(S, it.by) : null;
  const by = p ? `<span class="by">${avatarSVG(p.av)}<b>${esc(p.nick)}</b></span>` : '<span class="by sys">랜덤 제시어</span>';
  if (it.hidden) return `<div class="rl-say hid ${cls}">${label ? `<span class="lbl">${label}</span>` : ''}<p class="gone">${eyeOffSVG()}가려진 문장이에요</p>${by}</div>`;
  const len = Array.from(it.text || '').length;
  return `<div class="rl-say ${it.sys ? 'sys' : ''} ${len > 22 ? 'long' : ''} ${cls}">${label ? `<span class="lbl">${label}</span>` : ''}<q>${esc(it.text || '')}</q>${by}</div>`;
}

// 한 장면(그림) — TV 감상
function figHTML(S, it, px, label, cls = '') {
  const p = who(S, it.by);
  return `<figure class="rl-fig ${cls}">${label ? `<span class="lbl">${label}</span>` : ''}${artHTML(it.hidden ? null : it.id, px)}<figcaption>${avatarSVG(p.av)}<span><b>${esc(p.nick)}</b>의 그림</span></figcaption></figure>`;
}

function sceneHTML(S, it, px, label, cls) {
  return it.k === 'draw' ? figHTML(S, it, px, label, cls) : sayHTML(S, it, label, cls);
}

// 폰 그림판 상태(라운드마다 새로)
function padOf(local, r) {
  if (!local.pad || local.pad.r !== r) local.pad = { r, strokes: [], c: 0, w: 1, er: false, v: 0, locked: false, sentV: -1, auto: false };
  return local.pad;
}

// 결과에서 보여 줄 앨범: 내가 시작한 앨범, 없으면 하트를 가장 많이 받은 앨범
function albumFor(sum, pid) {
  const albums = (sum && sum.albums) || [];
  const mine = albums.find((a) => a.owner && a.owner.pid === pid);
  if (mine) return { al: mine, mine: true };
  let best = null;
  let most = -1;
  for (const a of albums) {
    const n = a.items.reduce((t, it) => t + (it.n || 0), 0);
    if (n > most) {
      most = n;
      best = a;
    }
  }
  return best ? { al: best, mine: false } : null;
}

function rankOf(list, k) {
  return 1 + list.filter((x) => x.n > list[k].n).length;
}

export const relayUI = {
  id: 'relay',

  defaults() {
    return { mode: 'normal', start: 'write' };
  },

  summaryText(sum) {
    if (!sum) return '';
    return `${sum.mode === 'kids' ? '키즈 · ' : ''}${sum.start === 'random' ? '랜덤 제시어' : '직접 쓰기'} · ${sum.rounds}단계`;
  },

  rankTitle() {
    return '그림 릴레이 순위';
  },

  // ── 방장 설정 ──
  optionsHTML(o, meta) {
    const m = meta.opts || {};
    const modes = m.modes || [];
    const starts = m.starts || [];
    const mode = modes.find((x) => x.id === o.mode);
    const st = starts.find((x) => x.id === o.start);
    const seg = (k, list) => `<div class="seg">${list.map((x) => `<button type="button" data-act="opt" data-k="${k}" data-v="${x.id}" aria-pressed="${o[k] === x.id}">${esc(x.label)}</button>`).join('')}</div>`;
    return `
      <div class="opt-group">
        <span class="label">난이도</span>
        ${seg('mode', modes)}
        ${mode ? `<p class="opt-hint">${esc(mode.hint)}</p>` : ''}
      </div>
      <div class="opt-group">
        <span class="label">시작</span>
        ${seg('start', starts)}
        ${st ? `<p class="opt-hint">${esc(st.hint)}</p>` : ''}
      </div>
      <p class="opt-hint">3명부터 할 수 있어요. 사람 수만큼 단계가 돌고, ${m.maxSteps || 6}명 이상이면 ${m.maxSteps || 6}단계로 끝나요. ${m.max || 15}명이 넘으면 먼저 들어온 ${m.max || 15}명이 그리고 나머지는 구경하며 하트를 눌러요.</p>`;
  },

  setOpt(o, k, v) {
    o[k] = v;
    return undefined;
  },

  startMsg(o) {
    return { t: 'start', game: 'relay', opts: { mode: o.mode, start: o.start } };
  },

  key(g) {
    if (g.phase === 'play') return `p${g.round}`;
    if (g.phase === 'review' && g.review) return `r${g.review.a}${g.review.end ? 'e' : ''}`;
    return g.phase;
  },

  ticks(g) {
    return g.phase === 'play';
  },

  // 화면 시계는 폰이 자동으로 낼 여유(grace)를 뺀 시각을 쓴다
  tickDeadline(g) {
    return g.phase === 'play' ? g.endsAt : 0;
  },

  // ── TV ──
  tv(g, S, ctx) {
    const kids = g.mode === 'kids' ? '<span class="pill">키즈</span>' : '';
    if (g.phase === 'play') {
      const live = liveOf(g);
      const done = new Set(g.done);
      const [title, mc] = playTitle(g);
      const size = g.players.length > 10 ? 's' : g.players.length > 6 ? 'm' : '';
      const people = g.players
        .map((pid) => {
          const p = who(S, pid);
          const gone = g.gone.includes(pid);
          const ok = done.has(pid);
          const st = ok ? checkSVG() : gone ? '<em>나감</em>' : !p.on ? '<em>연결 끊김</em>' : g.kind === 'draw' ? brushSVG('wip') : penSVG('wip');
          return `<li class="${ok ? 'ok' : ''} ${gone || !p.on ? 'off' : ''}" data-k="${pid}">${avatarSVG(p.av)}<b>${esc(p.nick)}</b><span class="rl-st">${st}</span></li>`;
        })
        .join('');
      const sec = Math.ceil(ctx.left(g.endsAt) / 1000);
      return `
        <section class="rl-play ${g.kind}">
          <div class="qz-meta"><span class="pill hot">${stepLabel(g)}</span><span class="pill">${KIND_LABEL[g.kind]}</span>${kids}${
            g.watchers.length ? `<span class="pill">구경 ${g.watchers.length}명</span>` : ''
          }<span class="grow"></span><div class="qz-tally">다 한 사람 <b>${g.done.length}</b> / ${live.length}</div></div>
          <div class="rl-pbody ${size}">
            <div class="rl-pleft">
              <div class="rl-ptitle"><span class="ic">${g.kind === 'draw' ? brushSVG() : penSVG()}</span><div><p class="eyebrow">G06 그림 릴레이</p><h1 class="display">${esc(title)}</h1><p class="mc">${esc(mc)}</p></div></div>
              <div class="rl-clock"><b data-deadline="${g.endsAt}">${sec}</b><span>초</span></div>
              <div class="rl-bar"><i data-deadline="${g.endsAt}" data-total="${g.pTime || 1}" data-kind="bar"></i></div>
              ${stepsHTML(g)}
            </div>
            <ul class="rl-people ${size}">${people}</ul>
          </div>
        </section>`;
    }

    if (g.phase === 'review' && g.review) {
      const R = g.review;
      prefetch(R.pre);
      const owner = who(S, R.owner);
      const meta = `<div class="qz-meta"><span class="pill hot">앨범 ${R.a + 1} / ${R.n}</span><span class="rl-owner">${avatarSVG(owner.av)}<span><b>${esc(owner.nick)}</b>의 앨범</span></span>${kids}<span class="grow"></span><span class="rl-hint">${heartSVG()}가장 웃긴 장면에 폰으로 하트!</span></div>`;
      if (R.end) {
        // 하트를 가장 많이 받은 장면이 하나뿐일 때만 강조한다
        const top = Math.max(0, ...R.items.map((it) => it.n || 0));
        const solo = R.items.filter((it) => (it.n || 0) === top).length === 1;
        const cards = R.items
          .map((it, k) => {
            const best = top > 0 && solo && it.n === top;
            const p = it.by ? who(S, it.by) : null;
            const body = it.hidden
              ? `<div class="rl-noart">${eyeOffSVG()}<span>가려진 장면</span></div>`
              : it.k === 'draw'
                ? artHTML(it.id, 480)
                : `<q class="${Array.from(it.text || '').length > 18 ? 'long' : ''}">${esc(it.text || '')}</q>`;
            return `<li class="${it.k} ${best ? 'best' : ''}" data-k="e${R.a}-${it.i}"><span class="no">${k + 1}</span>${it.n ? `<span class="cnt">${heartSVG()}${it.n}</span>` : ''}<div class="bd">${body}</div><div class="by">${
              p ? `${avatarSVG(p.av)}<b>${esc(p.nick)}</b>` : '<b class="sys">랜덤 제시어</b>'
            }</div></li>`;
          })
          .join('');
        return `
          <section class="rl-rv rl-fin">
            ${meta}
            <div class="rl-endhead"><h2 class="display">처음 문장이 뭐였는지 기억나시나요?</h2><p>마음에 드는 장면에 하트를 눌러 주세요. 앨범마다 하나씩 누를 수 있어요.</p></div>
            <ol class="rl-chain n${R.items.length > 4 ? 'm' : 's'}">${cards}</ol>
          </section>`;
      }
      const pos = R.items.findIndex((x) => x.i === R.i);
      const cur = R.items[pos];
      if (!cur) return `<section class="rl-rv">${meta}</section>`;
      const prev = pos > 0 ? R.items[pos - 1] : null;
      const curLabel = cur.k === 'draw' ? '' : cur.sys ? '랜덤 제시어' : pos === 0 ? '시작 문장' : prev && prev.k === 'draw' ? '그림을 보고 쓴 문장' : '바꿔 쓴 문장';
      let pair;
      if (!prev) pair = `<div class="rl-pair solo" data-k="c${R.a}-${R.i}">${sceneHTML(S, cur, 900, curLabel, 'main')}</div>`;
      else
        pair = `<div class="rl-pair" data-k="c${R.a}-${R.i}">${sceneHTML(S, prev, 640, '앞 장면', 'side')}${arrowSVG()}${sceneHTML(S, cur, 900, curLabel, 'main')}</div>`;
      const strip = R.items
        .map((it) => {
          const body = it.hidden ? `<span class="gone">${eyeOffSVG()}</span>` : it.k === 'draw' ? artHTML(it.id, 220) : `<q>${esc(it.text || '')}</q>`;
          return `<li class="${it.k} ${it.i === R.i ? 'cur' : ''}" data-k="s${R.a}-${it.i}">${body}</li>`;
        })
        .join('');
      return `
        <section class="rl-rv">
          ${meta}
          ${pair}
          <ol class="rl-strip">${strip}<li class="more" aria-hidden="true">?</li></ol>
        </section>`;
    }

    if (g.phase === 'final') {
      const best = (g.final && g.final.best) || [];
      if (!best.length) {
        return `
          <section class="rl-final none">
            <div class="rl-fhead"><p class="eyebrow">오늘의 베스트 장면</p><h2 class="display">이번 판은 하트가 없었어요</h2><p>그래도 모두의 그림은 결과 화면에 남아 있어요. 곧 순위를 보여 드려요.</p></div>
          </section>`;
      }
      const cards = best
        .map((b, k) => {
          const p = b.by ? who(S, b.by) : null;
          const rk = rankOf(best, k);
          return `<li class="b${k + 1} ${b.k}" data-k="fb${b.a}-${b.i}"><span class="medal r${rk}">${rk}위</span><div class="bd">${
            b.k === 'draw' ? artHTML(b.id, 720) : `<q>${esc(b.text || '')}</q>`
          }</div><div class="by">${p ? `${avatarSVG(p.av)}<b>${esc(p.nick)}</b>` : ''}<span class="h">${heartSVG()}${b.n}</span></div><span class="al">앨범 ${b.a + 1}</span></li>`;
        })
        .join('');
      return `
        <section class="rl-final">
          <div class="rl-fhead"><p class="eyebrow">오늘의 베스트 장면</p><h2 class="display">하트를 가장 많이 받은 장면</h2></div>
          <ol class="rl-best n${best.length}">${cards}</ol>
        </section>`;
    }
    return '';
  },

  sounds(prev, g) {
    const out = [];
    const phaseChanged = !prev || prev.id !== g.id || prev.phase !== g.phase;
    if (g.phase === 'play') {
      if (phaseChanged || prev.round !== g.round) out.push([g.round === 0 ? 'go' : 'turn', 0]);
      else if (prev.done && g.done.length > prev.done.length) out.push(['answer', 0]);
    } else if (g.phase === 'review' && g.review) {
      const a = prev && prev.review;
      const R = g.review;
      if (phaseChanged || !a || a.a !== R.a || a.i !== R.i || a.end !== R.end) {
        if (R.end) out.push(['drum', 0]);
        else {
          const cur = R.items.find((x) => x.i === R.i);
          out.push([cur && cur.k === 'draw' ? 'reveal' : 'turn', 0]);
        }
      }
    } else if (g.phase === 'final' && phaseChanged) {
      out.push(['fanfare', 0]);
    }
    return out;
  },

  // ── 폰 ──
  phone(g, me, S, ctx) {
    me = me || {};
    const kids = g.mode === 'kids' ? '<span class="tag">키즈</span>' : '';

    if (g.phase === 'play') {
      const live = liveOf(g);
      const doneN = g.done.length;
      const head = `
        <div class="pq-meta"><span class="qno">${stepLabel(g)}</span><span class="tag hot">${KIND_LABEL[g.kind]}</span>${kids}<span class="grow"></span><span class="num rl-sec" data-deadline="${g.endsAt}">${Math.ceil(ctx.left(g.endsAt) / 1000)}</span></div>
        <div class="pq-bar"><i data-deadline="${g.endsAt}" data-total="${g.pTime || 1}" data-kind="bar"></i></div>`;
      const wait = `<p class="small center">다른 사람을 기다리는 중이에요 (${doneN}/${live.length})</p>`;
      const t = me.task;
      if (me.role !== 'player' || !t) {
        return `
          <section class="pq rl-ph">${head}
            <div class="pq-center"><span class="rl-bigic">${brushSVG()}</span><h2>이번 판은 구경해요</h2><p>${
              g.players.length >= 15 ? '그림은 15명까지 함께 그려요.' : '다음 판부터 같이 그려요.'
            } 감상 시간에는 하트를 누를 수 있어요.</p><p class="small">${doneN}/${live.length}명 완료</p></div>
          </section>`;
      }

      if (t.kind === 'draw') {
        const pad = padOf(ctx.local, g.round);
        const more = ctx.local.more === g.round;
        const locked = !!me.done && !more;
        const pc = pad.er ? '#b8b0a9' : COLORS[pad.c];
        const src = `<div class="rl-src"><span class="lbl">${g.start === 'random' && g.round === 0 ? '제시어' : '이 문장을 그려 주세요'}</span><b>${esc(t.text || '자유롭게 그려 주세요')}</b></div>`;
        const board = `<div class="rl-padwrap"><div class="rl-padbox ${locked ? 'locked' : ''}"><canvas class="rl-pad" data-pad="1" data-k="pad-${g.round}" width="720" height="720"></canvas>${
          locked ? `<div class="rl-cover">${checkSVG()}<b>제출했어요!</b><span>시간이 남았으면 더 그려도 돼요</span><button type="button" class="btn sm" data-act="g:more">더 그리기</button></div>` : ''
        }</div></div>`;
        const tools = locked
          ? wait
          : `<div class="rl-tools" style="--pc:${pc}">
              <div class="rl-colors">${COLORS.map((c, k) => `<button type="button" class="sw" style="--c:${c}" data-act="g:color" data-v="${k}" aria-pressed="${!pad.er && pad.c === k}" aria-label="${COLOR_NAMES[k]}"></button>`).join('')}<button type="button" class="sw er" data-act="g:eraser" aria-pressed="${pad.er}" aria-label="지우개">${eraserSVG()}</button></div>
              <div class="rl-row2"><div class="rl-sizes">${[0, 1, 2]
                .map((k) => `<button type="button" class="sz" data-act="g:size" data-v="${k}" aria-pressed="${pad.w === k}" aria-label="${SIZE_NAMES[k]}"><i class="d${k}"></i></button>`)
                .join('')}</div><button type="button" class="tl" data-act="g:undo" ${pad.strokes.length ? '' : 'disabled'}>${undoSVG()}<span>되돌리기</span></button><button type="button" class="tl" data-act="g:clear" ${
                pad.strokes.length ? '' : 'disabled'
              }>${trashSVG()}<span>다 지우기</span></button></div>
            </div>
            <button type="button" class="btn primary lg block" data-act="g:draw">${me.done ? '고친 그림 내기' : '다 그렸어요'}</button>`;
        return `<section class="pq rl-ph draw">${head}${src}${board}${tools}</section>`;
      }

      // 문장 쓰기(시작 문장 / 그림 보고 쓰기)
      const key = `t${g.round}`;
      const editing = ctx.local.edit === g.round;
      const showForm = !me.done || editing;
      const val = typeof ctx.local[key] === 'string' ? ctx.local[key] : '';
      let top;
      if (t.kind === 'start') {
        top = `<div class="rl-task"><span class="ic">${penSVG()}</span><div><h2>시작 문장을 써 주세요</h2><p>다음 사람이 이 문장을 그림으로 그려요. 짧고 엉뚱할수록 재밌어요.</p></div></div>`;
      } else if (t.id) {
        top = `<div class="rl-ask"><h2>무엇을 그린 걸까요?</h2><p>보이는 대로 한 문장으로 적어 주세요.</p></div><div class="rl-see"><div class="rl-seebox">${artHTML(t.id, 640)}</div></div>`;
      } else {
        top = `<div class="rl-src blank"><span class="lbl">앞사람이 그림을 못 그렸어요</span><b>${esc(t.text || '')}</b><small>이 문장을 다른 말로 바꿔 써 주세요</small></div>`;
      }
      const form = `<form class="ps-form rl-form" data-gform="text"><input class="input" data-gin="${key}" maxlength="${RELAY_TEXT_MAX}" enterkeyhint="send" placeholder="${
        t.kind === 'start' ? '예: 하마가 발레를 한다' : '예: 펭귄이 썰매를 탄다'
      }" value="${esc(val)}" autocomplete="off"><button type="submit" class="btn primary">${me.done ? '고치기' : '올리기'}</button></form>`;
      const sugg =
        t.kind === 'start' && me.sugg && me.sugg.length && showForm
          ? `<div class="rl-sugg"><span class="lbl">막히면 하나 골라 보세요</span><div class="chips sm">${me.sugg.map((s, k) => `<button type="button" class="chip" data-act="g:sugg" data-v="${k}">${esc(s)}</button>`).join('')}</div></div>`
          : '';
      const sent = `<div class="rl-sent">${checkSVG()}<div class="tx"><span>올렸어요</span><q>${esc(me.mine || '')}</q></div><button type="button" class="btn sm" data-act="g:edit">고치기</button></div>${wait}`;
      return `<section class="pq rl-ph ${t.kind}">${head}${top}${showForm ? form + sugg : sent}</section>`;
    }

    if (g.phase === 'review' && g.review) {
      const R = g.review;
      const owner = who(S, R.owner);
      const likes = me.likes || [];
      const liked = likes[R.a];
      const ask = ctx.local.hideAsk;
      const feed = R.items
        .slice()
        .reverse()
        .map((it) => {
          const p = it.by ? who(S, it.by) : null;
          const mine = it.by === ctx.pid;
          const can = !it.hidden && it.by && !mine && me.likes;
          const on = liked === it.i;
          const cur = !R.end && it.i === R.i;
          const body = it.hidden ? `<p class="gone">${eyeOffSVG()}가려진 장면이에요</p>` : it.k === 'draw' ? artHTML(it.id, 480) : `<q>${esc(it.text || '')}</q>`;
          const askHere = ask === `${R.a}:${it.i}`;
          return `<li class="${it.k} ${cur ? 'cur' : ''} ${it.hidden ? 'hid' : ''} ${on ? 'liked' : ''}" data-k="f${R.a}-${it.i}">
            <div class="bd">${body}</div>
            <div class="ft">${p ? `${avatarSVG(p.av)}<b>${esc(p.nick)}${mine ? ' (나)' : ''}</b>` : '<b class="sys">랜덤 제시어</b>'}<span class="grow"></span>${
              R.end && it.n ? `<span class="cnt">${heartSVG()}${it.n}</span>` : ''
            }${!it.hidden ? `<button type="button" class="rl-hide" data-act="g:hideask" data-a="${R.a}" data-i="${it.i}">${eyeOffSVG()}<span>가리기</span></button>` : ''}${
              can ? `<button type="button" class="rl-like" data-act="g:like" data-a="${R.a}" data-i="${it.i}" aria-pressed="${on}" aria-label="${on ? '하트 취소' : '하트 누르기'}">${heartSVG()}</button>` : ''
            }</div>
            ${
              askHere
                ? `<div class="rl-askhide"><span>이 장면을 모두의 화면에서 가릴까요?</span><button type="button" class="btn sm" data-act="g:hideno">취소</button><button type="button" class="btn sm primary" data-act="g:hide" data-a="${R.a}" data-i="${it.i}">가리기</button></div>`
                : ''
            }
          </li>`;
        })
        .join('');
      return `
        <section class="pq rl-ph rv">
          <div class="pq-meta"><span class="qno">앨범 ${R.a + 1}/${R.n}</span><span class="tag">${esc(owner.nick)}의 앨범</span><span class="grow"></span>${R.end ? '<span class="tag hot">다 봤어요</span>' : ''}</div>
          <p class="rl-tip">${heartSVG()}<span>${liked != null ? '하트를 눌렀어요. 다른 장면을 누르면 옮겨 가요.' : '가장 웃긴 장면에 하트를 눌러 주세요. 앨범마다 하나씩이에요.'}</span></p>
          <ol class="rl-feed">${feed}</ol>
        </section>`;
    }

    if (g.phase === 'final') {
      const best = (g.final && g.final.best) || [];
      const list = best
        .map((b, k) => {
          const p = b.by ? who(S, b.by) : null;
          return `<li class="${b.k}" data-k="pb${b.a}-${b.i}"><div class="bd">${b.k === 'draw' ? artHTML(b.id, 480) : `<q>${esc(b.text || '')}</q>`}</div><div class="ft"><span class="medal">${rankOf(best, k)}위</span>${
            p ? `${avatarSVG(p.av)}<b>${esc(p.nick)}${b.by === ctx.pid ? ' (나)' : ''}</b>` : ''
          }<span class="grow"></span><span class="cnt">${heartSVG()}${b.n}</span></div></li>`;
        })
        .join('');
      return `
        <section class="pq rl-ph rv">
          <div class="pq-meta"><span class="qno">베스트 장면</span><span class="grow"></span></div>
          ${best.length ? `<ol class="rl-feed rl-bfeed">${list}</ol>` : '<div class="pq-center"><h2>이번 판은 하트가 없었어요</h2><p>곧 순위가 나와요.</p></div>'}
          ${best.length ? '<p class="small center">곧 순위가 나와요</p>' : ''}
        </section>`;
    }
    return '';
  },

  // 화면을 그린 뒤: 그림판 연결, 입력 칸 맞추기
  mount(root, g, me, api) {
    if (!g || g.phase !== 'play' || !me || me.role !== 'player' || !me.task) return;
    const key = `t${g.round}`;
    const inp = root.querySelector(`input[data-gin="${key}"]`);
    if (inp && typeof api.local[key] === 'string' && inp.value !== api.local[key]) inp.value = api.local[key];
    if (me.task.kind !== 'draw') return;
    const cv = root.querySelector('canvas[data-pad]');
    if (!cv) return;
    const pad = padOf(api.local, g.round);
    pad.locked = pad.auto || (!!me.done && api.local.more !== g.round) || api.left(g.endsAt) <= 0;
    bindPad(cv, pad, {
      onLimit: () => api.toast('그림이 너무 복잡해서 더 그릴 수 없어요. 이대로 내 주세요.'),
      onStroke: () => api.rerender(),
    });
  },

  // 0.1초마다: 시간이 거의 끝나면 그리던 그림·쓰던 문장을 알아서 낸다
  tick(g, me, api) {
    if (!g || g.phase !== 'play' || !me || me.role !== 'player' || !me.task) return;
    const left = api.left(g.endsAt);
    if (left > AUTO_SEND_MS) return;
    const r = g.round;
    if (me.task.kind === 'draw') {
      const pad = api.local.pad;
      if (!pad || pad.r !== r) return;
      if (left <= 0) pad.locked = true;
      if (pad.auto || !pad.strokes.length) return;
      if (me.done && pad.sentV === pad.v) return;
      pad.auto = true;
      pad.locked = true;
      if (api.send({ t: 'draw', r, d: pad.strokes })) pad.sentV = pad.v;
      return;
    }
    const k = `auto${r}`;
    if (api.local[k]) return;
    api.local[k] = true;
    const text = String(api.local[`t${r}`] || '').trim();
    if (!text || checkLine(text)) return;
    if (me.done && (api.local.edit !== r || text === me.mine)) return;
    api.send({ t: 'text', r, v: text });
  },

  hostExtra() {
    return '';
  },

  nextLabel(g) {
    if (g.phase === 'play') return '지금 바로 마감';
    if (g.phase === 'review' && g.review) {
      if (!g.review.end) return '다음 장면';
      return g.review.a + 1 < g.review.n ? '다음 앨범' : '베스트 장면 보기';
    }
    if (g.phase === 'final') return '순위 보기';
    return '';
  },

  act(name, data, api) {
    const me = api.me || {};
    const g = api.game || {};
    const local = api.local;
    if (name === 'text') {
      if (g.phase !== 'play') return;
      const key = `t${g.round}`;
      const text = String(local[key] || '').trim();
      const bad = checkLine(text);
      if (bad) return api.toast(bad);
      if (api.send({ t: 'text', r: g.round, v: text })) {
        local.edit = null;
        me.done = true;
        me.mine = text;
        api.vibrate(12);
      }
    } else if (name === 'sugg') {
      const s = (me.sugg || [])[Number(data.v)];
      if (s) local[`t${g.round}`] = s;
    } else if (name === 'edit') {
      local.edit = g.round;
      if (me.mine && !local[`t${g.round}`]) local[`t${g.round}`] = me.mine;
    } else if (name === 'draw') {
      const pad = padOf(local, g.round);
      if (!pad.strokes.length) return api.toast('한 획이라도 그려 주세요.');
      if (api.send({ t: 'draw', r: g.round, d: pad.strokes })) {
        pad.sentV = pad.v;
        local.more = null;
        me.done = true;
        api.vibrate(15);
      }
    } else if (name === 'more') {
      local.more = g.round;
    } else if (name === 'color') {
      const pad = padOf(local, g.round);
      pad.c = Number(data.v) || 0;
      pad.er = false;
    } else if (name === 'eraser') {
      const pad = padOf(local, g.round);
      pad.er = !pad.er;
    } else if (name === 'size') {
      padOf(local, g.round).w = Number(data.v) || 0;
    } else if (name === 'undo') {
      const pad = padOf(local, g.round);
      if (pad.locked || !pad.strokes.length) return;
      pad.strokes.pop();
      pad.v += 1;
    } else if (name === 'clear') {
      const pad = padOf(local, g.round);
      if (pad.locked || !pad.strokes.length) return;
      // 실수로 다 지우지 않게 2.5초 안에 한 번 더 눌러야 지운다
      if (!(local.clearAt > Date.now() - 2500)) {
        local.clearAt = Date.now();
        return api.toast('한 번 더 누르면 다 지워져요.');
      }
      local.clearAt = 0;
      pad.strokes = [];
      pad.v += 1;
    } else if (name === 'like') {
      const a = Number(data.a);
      const i = Number(data.i);
      if (api.send({ t: 'like', a, i })) {
        if (!me.likes) me.likes = [];
        me.likes[a] = me.likes[a] === i ? null : i;
        api.vibrate(10);
      }
    } else if (name === 'hideask') {
      local.hideAsk = `${data.a}:${data.i}`;
    } else if (name === 'hideno') {
      local.hideAsk = null;
    } else if (name === 'hide') {
      local.hideAsk = null;
      if (api.send({ t: 'hide', a: Number(data.a), i: Number(data.i) })) api.toast('가렸어요. 이 장면은 감상에서 건너뛰어요.');
    }
  },

  haptics(prevG, g, prevMe, me) {
    if (!g || !me) return null;
    if (g.phase === 'play' && me.role === 'player' && (!prevG || prevG.phase !== 'play' || prevG.i !== g.i)) return [40, 30, 40];
    return null;
  },

  // ── 결과 화면 ──
  tvResult(L) {
    const sum = L.summary || {};
    const best = (sum.best || []).slice(0, 3);
    const hearts = sum.hearts || {};
    const bestHTML = best.length
      ? `<ol class="rl-rbest">${best
          .map(
            (b, k) =>
              `<li class="${b.k}" data-k="rb${k}"><span class="medal r${rankOf(best, k)}">${rankOf(best, k)}위</span><div class="bd">${b.k === 'draw' ? artHTML(b.id, 480) : `<q>${esc(b.text || '')}</q>`}</div><div class="by">${
                b.by ? `${avatarSVG(b.by.av)}<b>${esc(b.by.nick)}</b>` : ''
              }<span class="h">${heartSVG()}${b.n}</span></div></li>`,
          )
          .join('')}</ol>`
      : '<p class="rl-rnone">이번 판은 하트가 없었어요. 모두 참여 3P!</p>';
    const list = L.ranking
      .slice(0, 6)
      .map(
        (r) =>
          `<li class="rank-row r${r.rank}" data-k="${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(r.av)}<span class="nm">${esc(r.nick)}</span><span class="sc">${heartSVG()}${hearts[r.pid] || 0}</span><span class="gain">+${
            (L.gain && L.gain[r.pid]) || 0
          }P</span></li>`,
      )
      .join('');
    return {
      title: best.length ? '오늘의 베스트 장면' : '그림 릴레이 결과',
      body: `<div class="rl-res">${bestHTML}<ol class="res-list two rl-rrank">${list}</ol></div>`,
      note: '하트 1개에 10점이에요. 하트를 못 받아도 참여 3P를 받아요.',
    };
  },

  myResult(L, pid, mine) {
    if (!mine) return null;
    const h = ((L.summary || {}).hearts || {})[pid] || 0;
    return `<div class="rank">${mine.rank}위</div><p class="lead">${h ? `하트 ${h}개 · ${fmt(mine.score)}점` : '하트는 못 받았지만 참여 3P'} · ${L.ranking.length}명 중</p>`;
  },

  resultHTML(L, pid) {
    const sum = L.summary || {};
    const pick = albumFor(sum, pid);
    if (!pick) return '';
    const { al, mine } = pick;
    const items = al.items
      .map((it, k) => {
        const body = it.hidden ? `<p class="gone">${eyeOffSVG()}가려진 장면이에요</p>` : it.k === 'draw' ? artHTML(it.id, 360) : `<q>${esc(it.text || '')}</q>`;
        return `<li class="${it.k}" data-k="ra${k}"><span class="no">${k + 1}</span><div class="bd">${body}</div><div class="ft">${it.by ? `${avatarSVG(it.by.av)}<b>${esc(it.by.nick)}</b>` : '<b class="sys">랜덤 제시어</b>'}<span class="grow"></span>${
          it.n ? `<span class="cnt">${heartSVG()}${it.n}</span>` : ''
        }</div></li>`;
      })
      .join('');
    return `<section class="sec rl-ralbum"><h2>${mine ? '내 앨범 변천사' : `${esc(al.owner ? al.owner.nick : '')}의 앨범`}</h2><p class="small">${
      mine ? '내가 시작한 문장이 이렇게 바뀌었어요.' : '하트를 가장 많이 받은 앨범이에요.'
    }</p><ol class="rl-feed rl-mini">${items}</ol></section>`;
  },

  cards(L) {
    const sum = L.summary || {};
    const out = [{ id: 'album', label: '앨범 변천사 카드 만들기' }];
    if ((sum.best || []).length) out.push({ id: 'best', label: '베스트 장면 카드 만들기' });
    out.push({ id: 'rank', label: '순위 카드 만들기' });
    return out;
  },

  async makeCard(id, L, S, pid) {
    const sum = L.summary || {};
    const base = { label: S.label, ended: L.ended || Date.now(), summary: this.summaryText(sum) };
    let items;
    let extra;
    if (id === 'album') {
      const pick = albumFor(sum, pid);
      if (!pick) return null;
      items = pick.al.items;
      extra = { kind: 'album', owner: pick.al.owner, mine: pick.mine };
    } else if (id === 'best') {
      items = (sum.best || []).slice(0, 3);
      if (!items.length) return null;
      extra = { kind: 'best' };
    } else return null;
    const ids = items.filter((it) => it.k === 'draw' && it.id).map((it) => it.id);
    await blobs.ensure(ids, 8000);
    const art = {};
    for (const x of ids) art[x] = blobs.get(x) || null;
    return makeRelayCard(Object.assign(base, extra, { items, art }));
  },
};
