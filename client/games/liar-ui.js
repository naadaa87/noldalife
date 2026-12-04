// G05 라이어 게임 — TV·폰 화면, 방장 설정, 결과 카드
import { esc, fmt, avatarSVG, shapeSVG } from '../common.js';
import { checkHint, hasWord, LIAR_HINT_MAX } from '../../src/games/liar-check.js';
import { makeLiarCard } from '../card.js';

function who(S, pid) {
  return S.players.find((p) => p.pid === pid) || { pid, nick: '나간 사람', av: 0, on: false };
}

function secLeft(ctx, deadline) {
  return Math.ceil(ctx.left(deadline) / 1000);
}

function bar(S, total, cls = 'pq-bar') {
  return `<div class="${cls}"><i data-deadline="${S.deadline || ''}" data-total="${total || 1}" data-kind="bar"></i></div>`;
}

function eyeSVG() {
  return '<svg class="eye" viewBox="0 0 24 24" aria-hidden="true"><path d="M1.5 12S5.5 4.5 12 4.5 22.5 12 22.5 12 18.5 19.5 12 19.5 1.5 12 1.5 12Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.6" fill="currentColor"/></svg>';
}

function maskSVG() {
  return '<svg class="mask" viewBox="0 0 48 32" aria-hidden="true"><path d="M3 6c7-4 14-4 21 2 7-6 14-6 21-2 1 10-3 21-11 22-5 0-7-6-10-6s-5 6-10 6C6 27 2 16 3 6Z" fill="currentColor"/><ellipse cx="14" cy="14" rx="4.6" ry="3.4" fill="#fff"/><ellipse cx="34" cy="14" rx="4.6" ry="3.4" fill="#fff"/></svg>';
}

function checkSVG() {
  return '<svg class="chk" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

const TALK_MC = ['너무 자세히 말하면 라이어가 눈치챕니다!', '너무 애매하면 내가 라이어로 몰릴 수 있어요.', '한 문장이면 충분해요. 다른 사람 설명도 잘 들어 두세요.', '라이어는 앞사람 설명을 잘 듣고 슬쩍 따라가 보세요.'];

function rules(g) {
  return [
    g.mode === 'fool' ? '모두 제시어를 받지만 라이어만 살짝 다른 말을 받아요. 라이어 자신도 몰라요' : '모두 같은 제시어를 받지만 라이어는 주제만 알아요',
    g.say === 'text' ? '차례대로 제시어를 한 줄로 적어 설명해요' : '차례대로 제시어를 한 문장으로 설명해요',
    '토론한 뒤 투표로 라이어를 찾아요',
    '걸린 라이어도 제시어를 맞히면 역전!',
  ];
}

function liarCount(g) {
  return g.nLiars === 2 ? '라이어 2명' : '라이어 1명';
}

function roundTag(g) {
  return g.rounds > 1 ? `라운드 ${g.round + 1}/${g.rounds}` : '';
}

// 글로 설명한 내용(사람별, 바퀴 순서대로)
function saidOf(g, pid) {
  return (g.said || []).filter((x) => x.pid === pid);
}

function saidHTML(g, pid, cls = 'lsaid') {
  const list = saidOf(g, pid);
  if (!list.length) return '';
  return `<span class="${cls}">${list.map((x) => (x.miss ? '<i class="miss">(못 적음)</i>' : `<q>${esc(x.v)}</q>`)).join('')}</span>`;
}

function headline(R) {
  if (!R) return { h: '', s: '' };
  const res = R.liars.map((l) => l.result);
  if (R.win === 'citizens') return { h: '시민 승리!', s: R.liars.length > 1 ? '라이어 두 명을 모두 잡았어요' : '라이어를 잡았어요' };
  if (R.win === 'split') return { h: '무승부', s: '라이어 한 명은 잡고, 한 명은 놓쳤어요' };
  if (res.includes('reverse')) return { h: '라이어 역전승!', s: '걸렸지만 제시어를 맞혔어요' };
  return { h: '라이어 승리!', s: '끝까지 들키지 않았어요' };
}

const RESULT_LABEL = { caught: '잡혔어요', escape: '살아남았어요', reverse: '역전!' };

// TV 아래쪽 순서 줄(설명 단계)
function orderList(S, g) {
  const n = g.order.length || 1;
  const t = g.turn || { idx: -1 };
  return `<ol class="lt-order ${g.order.length > 8 ? 'm' : ''}">${g.order
    .map((pid, k) => {
      const p = who(S, pid);
      const gone = (g.gone || []).includes(pid) || !p.on;
      const cur = t.pid === pid;
      // 지금 바퀴에서 이미 말했는지
      const doneNow = t.idx >= 0 && (t.lap * n + k < t.idx);
      const doneAll = t.idx >= 0 && (g.laps - 1) * n + k < t.idx;
      const cls = cur ? 'cur' : doneAll ? 'done' : doneNow ? 'half' : '';
      return `<li class="${cls} ${gone ? 'gone' : ''}" data-k="${pid}"><span class="no">${k + 1}</span>${avatarSVG(p.av)}<div class="nm"><b>${esc(p.nick)}</b>${
        g.say === 'text' ? saidHTML(g, pid) : ''
      }</div>${cur ? '<span class="now">지금</span>' : doneNow ? `<span class="ok">${checkSVG()}</span>` : ''}</li>`;
    })
    .join('')}</ol>`;
}

// 사람 카드 묶음(토론·투표 화면)
function peopleGrid(S, g, { voted = [], cands = null, counts = null, cls = '' } = {}) {
  const list = cands || g.players.filter((p) => !(g.gone || []).includes(p));
  const size = list.length > 9 ? 's' : list.length > 6 ? 'm' : '';
  const vset = new Set(voted);
  return `<ul class="lp-grid ${size} ${cls}">${list
    .map((pid) => {
      const p = who(S, pid);
      const n = counts ? counts[pid] || 0 : null;
      return `<li class="${vset.has(pid) ? 'voted' : ''}" data-k="${pid}">${avatarSVG(p.av)}<div class="tx"><b>${esc(p.nick)}</b>${g.say === 'text' ? saidHTML(g, pid) : ''}</div>${
        n != null ? `<span class="cnt">${n}표</span>` : vset.has(pid) ? `<span class="vk">${checkSVG()}</span>` : ''
      }</li>`;
    })
    .join('')}</ul>`;
}

function countsOf(list) {
  const out = {};
  for (const r of list || []) out[r.pid] = r.n;
  return out;
}

export const liarUI = {
  id: 'liar',

  defaults() {
    return { topic: 'mix', mode: 'basic', say: 'voice', liars: 'auto', laps: 'auto', rounds: 1 };
  },

  summaryText(sum) {
    if (!sum) return '';
    return `${sum.topicLabel}${sum.rounds > 1 ? ` · ${sum.rounds}라운드` : ''}${sum.mode === 'fool' ? ' · 바보 라이어' : ''}${sum.say === 'text' ? ' · 글로 설명' : ''}`;
  },

  rankTitle() {
    return '라이어 게임 순위';
  },

  // ── 방장 설정 ──
  optionsHTML(o, meta) {
    const m = meta.opts || {};
    const topics = m.topics || [];
    const groups = m.groups || [];
    const modes = m.modes || [];
    const says = m.says || [];
    const rounds = m.rounds || [1, 2, 3];
    const mode = modes.find((x) => x.id === o.mode);
    const say = says.find((x) => x.id === o.say);
    const chip = (id, label) => `<button type="button" class="chip" data-act="opt" data-k="topic" data-v="${id}" aria-pressed="${o.topic === id}">${esc(label)}</button>`;
    const seg = (k, list) =>
      `<div class="seg">${list.map(([v, label]) => `<button type="button" data-act="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${esc(label)}</button>`).join('')}</div>`;
    return `
      <div class="opt-group">
        <span class="label">주제</span>
        <div class="chips">${chip('mix', '아무 주제나')}</div>
        <div class="lr-topics">${groups
          .map(
            (gp) =>
              `<div class="lr-tg"><span>${esc(gp.label)}</span><div class="chips sm">${topics
                .filter((t) => t.group === gp.id)
                .map((t) => chip(t.id, t.label))
                .join('')}</div></div>`,
          )
          .join('')}</div>
        <p class="opt-hint">${o.topic === 'mix' ? '라운드마다 다른 주제에서 제시어를 뽑아요.' : '고른 주제의 제시어 30개 중에서 뽑아요.'}</p>
      </div>
      <div class="opt-group">
        <span class="label">방식</span>
        <div class="seg">${modes.map((x) => `<button type="button" data-act="opt" data-k="mode" data-v="${x.id}" aria-pressed="${o.mode === x.id}">${esc(x.label)}</button>`).join('')}</div>
        ${mode ? `<p class="opt-hint">${esc(mode.hint)}</p>` : ''}
      </div>
      <div class="opt-group">
        <span class="label">설명</span>
        <div class="seg">${says.map((x) => `<button type="button" data-act="opt" data-k="say" data-v="${x.id}" aria-pressed="${o.say === x.id}">${esc(x.label)}</button>`).join('')}</div>
        ${say ? `<p class="opt-hint">${esc(say.hint)}</p>` : ''}
      </div>
      <div class="opt-group">
        <span class="label">라이어 수</span>
        ${seg('liars', [
          ['auto', '자동'],
          ['1', '1명'],
          ['2', '2명'],
        ])}
        <p class="opt-hint">자동은 8명까지 1명, 9명부터 2명이에요. 라이어 2명은 서로를 몰라요.</p>
      </div>
      <div class="opt-group">
        <span class="label">설명 바퀴</span>
        ${seg('laps', [
          ['auto', '자동'],
          ['1', '1바퀴'],
          ['2', '2바퀴'],
        ])}
        <p class="opt-hint">자동은 6명까지 2바퀴, 7명부터 1바퀴예요. 한 사람 20초${o.say === 'text' ? '(글로 설명은 35초)' : ''}.</p>
      </div>
      <div class="opt-group">
        <span class="label">라운드</span>
        ${seg(
          'rounds',
          rounds.map((r) => [r, `${r}라운드`]),
        )}
        <p class="opt-hint">라운드마다 라이어와 제시어가 바뀌고 점수가 쌓여요.</p>
      </div>
      <p class="opt-hint">3명부터 할 수 있어요. ${m.max || 12}명이 넘으면 ${m.max || 12}명이 설명하고 나머지는 관객으로 라이어를 예측해요.</p>`;
  },

  setOpt(o, k, v) {
    if (k === 'rounds') o.rounds = Number(v);
    else o[k] = v;
    return undefined;
  },

  startMsg(o) {
    return { t: 'start', game: 'liar', opts: { topic: o.topic, mode: o.mode, say: o.say, liars: o.liars, laps: o.laps, rounds: o.rounds } };
  },

  key(g) {
    return `${g.round}:${g.phase}`;
  },

  ticks(g) {
    return g.phase === 'talk' || g.phase === 'vote' || g.phase === 'runoff' || g.phase === 'guess';
  },

  // ── TV ──
  tv(g, S, ctx) {
    const meta = (extra = '') =>
      `<div class="qz-meta"><span class="pill hot">주제 ${esc(g.topicLabel)}</span>${roundTag(g) ? `<span class="pill">${roundTag(g)}</span>` : ''}<span class="pill">${liarCount(g)}</span>${
        g.mode === 'fool' ? '<span class="pill">바보 라이어</span>' : ''
      }${extra}</div>`;
    const fans = (g.audience || []).length ? `<p class="l-fans">관객 ${g.audience.length}명은 라이어가 누군지 예측해요</p>` : '';

    if (g.phase === 'word') {
      const live = g.players.filter((p) => who(S, p).on);
      return `
        <section class="lw">
          <div class="lw-topic">
            ${maskSVG()}
            <p class="lbl">이번 주제</p>
            <h1 class="${Array.from(g.topicLabel).length > 6 ? 'long' : ''}">${esc(g.topicLabel)}</h1>
            <p class="sub">${liarCount(g)}${g.mode === 'fool' ? ' · 바보 라이어' : ''}${roundTag(g) ? ` · ${roundTag(g)}` : ''}</p>
          </div>
          <div class="lw-main">
            <p class="eyebrow">G05${g.rounds > 1 ? ` · 라운드 ${g.round + 1}` : ''}</p>
            <h2 class="display">라이어 게임</h2>
            <div class="sp-wait"><span class="dots"><i></i><i></i><i></i></span><b>폰에서 제시어를 확인하세요</b></div>
            <p class="lw-hint">화면을 꾹 누르고 있는 동안만 보여요. 옆 사람이 못 보게 살짝 가려 주세요.</p>
            <div class="sp-prog"><div class="bar"><i style="width:${live.length ? Math.round((g.seen.filter((p) => g.players.includes(p)).length / live.length) * 100) : 0}%"></i></div><span><b>${
              g.seen.filter((p) => g.players.includes(p)).length
            }</b> / ${live.length}</span></div>
            <ul class="rules">${rules(g)
              .map((t, i) => `<li>${shapeSVG(i)}${esc(t)}</li>`)
              .join('')}</ul>
            ${fans}
          </div>
        </section>`;
    }

    if (g.phase === 'talk') {
      const t = g.turn || {};
      const sp = who(S, t.pid);
      const text = g.say === 'text';
      const mine = text ? saidOf(g, t.pid).filter((x) => x.lap === t.lap) : [];
      return `
        <section class="lt ${text ? 'text' : ''}">
          ${meta(`<span class="grow"></span><span class="lt-lap">${g.laps > 1 ? `${t.lap + 1}바퀴째 / ${g.laps}` : '설명 한 바퀴'}</span>`)}
          <div class="lt-body">
            <div class="lt-speaker" data-k="sp-${t.idx}">
              <p class="lbl">${t.idx + 1} / ${t.total} 번째 차례</p>
              ${avatarSVG(sp.av)}
              <h1>${esc(sp.nick)}</h1>
              <p class="say">${text ? (mine.length ? `<q>${esc(mine[0].v)}</q>` : '<span class="typing">한 줄로 적는 중<span class="dots"><i></i><i></i><i></i></span></span>') : '제시어를 한 문장으로 설명해 주세요'}</p>
              <div class="lt-time"><b data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</b>${bar(S, t.time, 'lt-bar')}</div>
              <p class="lt-mc">${esc(TALK_MC[Math.max(0, t.idx) % TALK_MC.length])}</p>
            </div>
            ${orderList(S, g)}
          </div>
          ${fans}
        </section>`;
    }

    if (g.phase === 'discuss') {
      return `
        <section class="ld">
          ${meta()}
          <div class="ld-head">
            <div><p class="eyebrow">토론 시간</p><h2 class="display">라이어는 누구일까요?</h2><p class="ld-mc">수상했던 설명을 떠올려 보세요. 끝나면 폰으로 투표해요.</p></div>
            <div class="ld-clock"><b data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</b><span>초</span></div>
          </div>
          ${bar(S, g.pTime, 'br-time')}
          ${peopleGrid(S, g)}
          ${fans}
        </section>`;
    }

    if (g.phase === 'vote' || g.phase === 'runoff') {
      const run = g.phase === 'runoff';
      const voters = g.players.filter((p) => !(g.gone || []).includes(p));
      const title = run ? '동점! 결선 투표' : g.nLiars === 2 ? '라이어 2명을 지목하세요' : '라이어를 지목하세요';
      const sub = run
        ? `표가 같은 ${g.runoff.cands.length}명 중에서 ${g.runoff.slots === 2 ? '두 명' : '한 명'}을 다시 골라요${g.sure.length ? `. ${g.sure.map((p) => esc(who(S, p).nick)).join(', ')}님은 이미 지목됐어요` : ''}`
        : '폰에서 라이어라고 생각하는 사람을 고르세요. 마감 전까지 바꿀 수 있어요.';
      return `
        <section class="lv ${run ? 'run' : ''}">
          ${meta(`<span class="grow"></span><div class="qz-tally">투표 <b>${g.voted.length}</b> / ${voters.length}${(g.audience || []).length && !run ? ` · 관객 예측 ${g.fanVoted.length}/${g.audience.length}` : ''}</div>`)}
          <div class="lv-head"><h2 class="display">${title}</h2><p>${sub}</p></div>
          ${bar(S, g.pTime, 'br-time')}
          ${run ? peopleGrid(S, g, { cands: g.runoff.cands, counts: countsOf(g.tally), cls: 'cands' }) : peopleGrid(S, g, { voted: g.voted })}
        </section>`;
    }

    if (g.phase === 'accuse') {
      const acc = g.accused || [];
      const counts = countsOf(g.tally);
      const tally = (g.tally || [])
        .slice(0, 6)
        .map((r) => {
          const p = who(S, r.pid);
          const max = g.tally[0] ? g.tally[0].n : 1;
          return `<li data-k="${r.pid}">${avatarSVG(p.av)}<b>${esc(p.nick)}</b><span class="bar"><i style="width:${Math.round((r.n / max) * 100)}%"></i></span><span class="n">${r.n}표</span></li>`;
        })
        .join('');
      if (!acc.length) {
        return `
          <section class="la none">
            ${meta()}
            <div class="la-none"><h2 class="display">표가 갈렸어요</h2><p>${g.runoff && g.runoff.stillTied ? '결선에서도 표가 같아서' : '표가 모이지 않아서'} 아무도 지목되지 않았어요. 라이어는 안심해도 될까요?</p></div>
            ${tally ? `<ul class="la-tally">${tally}</ul>` : ''}
          </section>`;
      }
      const caught = acc.some((a) => a.liar);
      return `
        <section class="la ${acc.length > 1 ? 'two' : ''}">
          ${meta()}
          <p class="la-eyebrow">지목된 사람은…</p>
          <div class="la-cards">${acc
            .map((a) => {
              const p = who(S, a.pid);
              return `<div class="la-card ${a.liar ? 'liar' : 'not'}" data-k="${a.pid}">${avatarSVG(p.av)}<h1>${esc(p.nick)}</h1><span class="votes">${counts[a.pid] || 0}표</span><div class="stamp">${
                a.liar ? '라이어가 맞습니다!' : '라이어가 아닙니다'
              }</div></div>`;
            })
            .join('')}</div>
          <p class="la-mc">${caught ? '마지막 기회, 제시어를 맞혀 보세요.' : '진짜 라이어는 따로 있었어요!'}</p>
          ${tally ? `<ul class="la-tally">${tally}</ul>` : ''}
        </section>`;
    }

    if (g.phase === 'guess') {
      const G = g.guess || { who: [], options: [], done: [] };
      return `
        <section class="lgs">
          ${meta(`<span class="grow"></span><div class="qz-tally">${G.done.length ? '골랐어요!' : '고르는 중'}</div>`)}
          <div class="lg-head">
            <div class="lg-who">${G.who
              .map((pid) => {
                const p = who(S, pid);
                return `<span class="${G.done.includes(pid) ? 'done' : ''}">${avatarSVG(p.av)}<b>${esc(p.nick)}</b></span>`;
              })
              .join('')}</div>
            <div><p class="eyebrow">라이어의 마지막 기회</p><h2 class="display">제시어를 맞히면 역전!</h2><p>주제 ‘${esc(g.topicLabel)}’ 제시어 8개 중 진짜를 골라요</p></div>
          </div>
          ${bar(S, g.pTime, 'br-time')}
          <ol class="lg-opts">${G.options.map((w, k) => `<li class="o${k % 4}">${shapeSVG(k % 4)}<span>${esc(w)}</span></li>`).join('')}</ol>
        </section>`;
    }

    if (g.phase === 'result') {
      const R = g.result;
      if (!R) return '';
      const hl = headline(R);
      const liars = R.liars
        .map((l) => {
          const p = who(S, l.pid);
          return `<div class="lr-liar ${l.result}" data-k="${l.pid}">${avatarSVG(p.av)}<div><span class="tag">라이어</span><b>${esc(p.nick)}</b><span class="res">${RESULT_LABEL[l.result]}${
            l.guess ? ` · 고른 답 ‘${esc(l.guess)}’` : ''
          }</span></div><span class="pts">${l.result === 'caught' ? '' : `+${(R.gain && R.gain[l.pid]) || 0}`}</span></div>`;
        })
        .join('');
      const votes = (R.votes || [])
        .map((v) => {
          const p = who(S, v.pid);
          const to = v.to.map((t) => who(S, t));
          const hit = v.to.some((t) => R.liars.some((l) => l.pid === t));
          return `<li class="${hit ? 'hit' : ''}">${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="arr">→</span>${
            to.length ? to.map((x) => `${avatarSVG(x.av)}<span class="nm">${esc(x.nick)}</span>`).join('') : '<span class="nm muted">투표 안 함</span>'
          }</li>`;
        })
        .join('');
      const board = (g.board || [])
        .slice(0, 6)
        .map((r) => {
          const p = who(S, r.pid);
          const gain = (R.gain && R.gain[r.pid]) || 0;
          return `<li data-k="${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${fmt(r.score)}점${gain ? ` <em>+${gain}</em>` : ''}</span></li>`;
        })
        .join('');
      return `
        <section class="lr ${R.win}">
          <div class="lr-top">
            <div class="lr-hl"><p class="eyebrow">${roundTag(g) || '결과'}</p><h2 class="display">${esc(hl.h)}</h2><p>${esc(hl.s)}</p></div>
            <div class="lr-word"><span>제시어</span><b>${esc(R.word)}</b>${R.fool ? `<small>라이어가 받은 말 ‘${esc(R.fool)}’</small>` : `<small>주제 ${esc(g.topicLabel)}</small>`}</div>
          </div>
          <div class="lr-body">
            <div class="lr-left">${liars}<ul class="lr-votes ${R.votes.length > 8 ? 'm' : ''}">${votes}</ul></div>
            <ol class="qz-board lr-board">${board}</ol>
          </div>
        </section>`;
    }
    return '';
  },

  sounds(prev, g) {
    const out = [];
    const changed = !prev || prev.id !== g.id || prev.phase !== g.phase || prev.round !== g.round;
    if (changed) {
      if (g.phase === 'word') out.push(['go', 0]);
      if (g.phase === 'talk') out.push(['turn', 0]);
      if (g.phase === 'discuss' || g.phase === 'vote' || g.phase === 'runoff') out.push(['question', 0]);
      if (g.phase === 'accuse') {
        out.push(['drum', 0]);
        if (g.accused && g.accused.length) out.push([g.accused.some((a) => a.liar) ? 'reveal' : 'miss', 2200]);
      }
      if (g.phase === 'guess') out.push(['question', 0]);
      if (g.phase === 'result') {
        const R = g.result || {};
        out.push(R.win === 'citizens' ? ['fanfare', 0] : R.win === 'liars' ? ['fanfare', 0] : ['reveal', 0]);
      }
    } else if (g.phase === 'talk' && prev.turn && g.turn && prev.turn.idx !== g.turn.idx) {
      out.push(['turn', 0]);
    } else if ((g.phase === 'vote' || g.phase === 'runoff') && prev.voted && g.voted.length > prev.voted.length) {
      out.push(['answer', 0]);
    } else if (g.phase === 'word' && prev.seen && g.seen.length > prev.seen.length) {
      out.push(['answer', 0]);
    }
    return out;
  },

  // ── 폰 ──
  phone(g, me, S, ctx) {
    me = me || {};
    const fan = me.role === 'audience';
    const out = me.role === 'none';
    const meta = (label) => `
      <div class="pq-meta">
        <span class="qno">${label}</span>
        <span class="tag">${esc(g.topicLabel)}</span>
        ${fan ? '<span class="tag hot">관객</span>' : ''}
        <span class="grow"></span>
        ${g.rounds > 1 && !out ? `<span class="num">${fmt(me.score || 0)}점</span>` : ''}
      </div>`;

    // 누르고 있는 동안만 보이는 제시어 카드
    const hold = (big) => {
      if (out) return '';
      const showing = ctx.local.hold === 'word';
      let face;
      if (fan) face = `<span class="k">관객 · 제시어</span><b class="w">${esc(me.word || '')}</b><span class="s">라이어가 누군지 맞혀 보세요</span>`;
      else if (me.liar) face = `<span class="k">주제 ${esc(g.topicLabel)}</span><b class="w liar">당신은 라이어</b><span class="s">제시어를 모르는 걸 들키지 마세요</span>`;
      else face = `<span class="k">제시어</span><b class="w">${esc(me.word || '')}</b><span class="s">주제 ${esc(g.topicLabel)}</span>`;
      return `<div class="lh ${big ? '' : 'sm'} ${showing ? 'show' : ''}" data-hold="word" role="button" tabindex="0" aria-label="누르고 있는 동안 제시어 보기">
          <div class="cover">${eyeSVG()}<b>${big ? '꾹 누르고 있는 동안만 보여요' : '꾹 눌러 제시어 다시 보기'}</b>${big ? `<span>주제 ${esc(g.topicLabel)}</span>` : ''}</div>
          <div class="face">${face}</div>
        </div>`;
    };

    if (out) {
      return `<section class="pq">${meta('라이어 게임')}<div class="pq-center"><h2>다음 라운드부터 같이 해요</h2><p>지금 라운드가 끝나면 바로 참여할 수 있어요.</p></div></section>`;
    }

    const tag = roundTag(g) || '라이어 게임';

    if (g.phase === 'word') {
      const live = g.players.filter((p) => who(S, p).on);
      const n = g.seen.filter((p) => g.players.includes(p)).length;
      return `
        <section class="pq">${meta(tag)}${bar(S, g.pTime)}
          ${hold(true)}
          ${
            me.seen
              ? `<p class="small center">확인했어요. 다른 사람을 기다리는 중 (${n}/${live.length})</p>`
              : `<button type="button" class="btn primary lg block" data-act="g:seen">확인했어요</button><p class="small center">${fan ? '관객은 설명하지 않고 라이어를 예측해요.' : '확인하면 TV에 설명 순서가 나와요.'}</p>`
          }
        </section>`;
    }

    if (g.phase === 'talk') {
      const t = g.turn || {};
      const sp = who(S, t.pid);
      const mineTurn = t.pid === ctx.pid;
      const n = g.order.length || 1;
      // 내 남은 차례
      const pos = g.order.indexOf(ctx.pid);
      let wait = '';
      if (pos >= 0 && !mineTurn) {
        let next = -1;
        for (let k = t.idx + 1; k < t.total; k++)
          if (k % n === pos) {
            next = k;
            break;
          }
        wait = next >= 0 ? `내 차례까지 ${next - t.idx}명 남았어요` : '이번 설명은 다 했어요';
      }
      if (mineTurn) {
        if (g.say === 'text') {
          return `
            <section class="pq">${meta(tag)}${bar(S, t.time)}
              <div class="lt-me"><h2>내 차례예요!</h2><p>제시어를 한 줄로 설명해 주세요. 제시어를 그대로 쓰면 안 돼요.</p></div>
              <form class="ps-form big" data-gform="said">
                <input class="input" data-gin="s${g.round}-${t.idx}" maxlength="${LIAR_HINT_MAX}" enterkeyhint="send" placeholder="한 줄로 설명해 주세요" value="${esc(ctx.local[`s${g.round}-${t.idx}`] || '')}" autocomplete="off">
                <button type="submit" class="btn primary lg">올리기</button>
              </form>
              ${hold(false)}
            </section>`;
        }
        return `
          <section class="pq">${meta(tag)}${bar(S, t.time)}
            <div class="lt-me"><h2>내 차례예요!</h2><p>제시어를 한 문장으로 설명해 주세요. 너무 자세하면 라이어가 눈치채요.</p><div class="pq-big" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div></div>
            <button type="button" class="btn primary lg block" data-act="g:said">다 말했어요</button>
            ${hold(false)}
          </section>`;
      }
      return `
        <section class="pq">${meta(tag)}${bar(S, t.time)}
          <div class="lt-other">${avatarSVG(sp.av)}<div><span>${t.idx + 1}/${t.total} 번째 차례</span><b>${esc(sp.nick)}님 차례</b></div></div>
          ${g.say === 'text' ? `<ul class="lt-said">${g.order
            .filter((pid) => saidOf(g, pid).length)
            .map((pid) => `<li>${avatarSVG(who(S, pid).av)}<b>${esc(who(S, pid).nick)}</b>${saidHTML(g, pid)}</li>`)
            .join('')}</ul>` : ''}
          ${wait ? `<p class="small center">${wait}</p>` : fan ? '<p class="small center">설명을 잘 듣고 라이어를 찾아 보세요.</p>' : ''}
          ${hold(false)}
        </section>`;
    }

    if (g.phase === 'discuss') {
      return `
        <section class="pq">${meta(tag)}${bar(S, g.pTime)}
          <div class="pq-center">
            <h2>토론 시간</h2>
            <div class="pq-big" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
            <p>누구 설명이 수상했나요? 끝나면 바로 투표해요.</p>
          </div>
          ${g.say === 'text' ? `<ul class="lt-said">${g.order.map((pid) => `<li>${avatarSVG(who(S, pid).av)}<b>${esc(who(S, pid).nick)}</b>${saidHTML(g, pid)}</li>`).join('')}</ul>` : ''}
          ${hold(false)}
        </section>`;
    }

    if (g.phase === 'vote' || g.phase === 'runoff') {
      const run = g.phase === 'runoff';
      const need = me.need || 0;
      if (run && fan) {
        return `<section class="pq">${meta(tag)}${bar(S, g.pTime)}<div class="pq-center"><h2>동점이라 결선 투표 중이에요</h2><p>관객 예측은 이미 받았어요.</p></div></section>`;
      }
      const cands = (run ? g.runoff.cands : g.players).filter((p) => p !== ctx.pid && !(g.gone || []).includes(p));
      const picks = Array.isArray(ctx.local.picks) && ctx.local.pickKey === `${g.round}:${g.phase}` ? ctx.local.picks : me.vote || [];
      const done = picks.length >= need && need > 0;
      const title = run ? '동점! 결선 투표' : fan ? '라이어 예측' : need === 2 ? '라이어 2명을 고르세요' : '라이어를 고르세요';
      return `
        <section class="pq">${meta(tag)}${bar(S, g.pTime)}
          <div class="lv-me"><h2>${title}</h2><p>${run ? `표가 같은 사람 중에서 ${need === 2 ? '두 명' : '한 명'}을 다시 골라요.` : fan ? `맞히면 ${need === 2 ? '한 명당 ' : ''}1점이에요.` : '마감 전까지 바꿀 수 있어요.'}</p></div>
          <div class="lv-pick ${cands.length > 6 ? 'm' : ''}">${cands
            .map((pid) => {
              const p = who(S, pid);
              return `<button type="button" data-act="g:vote" data-p="${pid}" aria-pressed="${picks.includes(pid)}">${avatarSVG(p.av)}<span class="tx"><b>${esc(p.nick)}</b>${g.say === 'text' ? saidHTML(g, pid) : ''}</span></button>`;
            })
            .join('')}</div>
          <p class="small center">${done ? '투표했어요. 다 모이면 바로 공개해요.' : need === 2 ? `${picks.length}/2명 골랐어요` : '한 명을 눌러 주세요'} · ${g.voted.length}/${g.players.filter((p) => !(g.gone || []).includes(p)).length}명 투표</p>
        </section>`;
    }

    if (g.phase === 'accuse') {
      const acc = g.accused || [];
      return `
        <section class="pq">${meta(tag)}
          <div class="pq-center la-phone">
            ${
              acc.length
                ? `<p>지목된 사람은…</p>${acc
                    .map((a) => {
                      const p = who(S, a.pid);
                      return `<div class="la-mini ${a.liar ? 'liar' : 'not'}">${avatarSVG(p.av)}<b>${esc(p.nick)}${a.pid === ctx.pid ? ' (나)' : ''}</b><span class="stamp">${a.liar ? '라이어가 맞아요!' : '라이어가 아니에요'}</span></div>`;
                    })
                    .join('')}`
                : '<h2>표가 갈렸어요</h2><p>아무도 지목되지 않았어요.</p>'
            }
            <p class="small">${S.tvOn ? 'TV를 봐 주세요!' : ''}</p>
          </div>
        </section>`;
    }

    if (g.phase === 'guess') {
      const G = g.guess || { who: [], options: [], done: [] };
      if (me.guessing) {
        if (me.guessV != null) {
          return `<section class="pq">${meta(tag)}${bar(S, g.pTime)}<div class="pq-center"><h2>골랐어요</h2><div class="pq-big sm">${esc(G.options[me.guessV] || '')}</div><p>맞혔을까요? 결과는 TV에서!</p></div></section>`;
        }
        return `
          <section class="pq">${meta(tag)}${bar(S, g.pTime)}
            <div class="lt-me"><h2>마지막 기회!</h2><p>진짜 제시어를 고르면 역전이에요. 한 번만 고를 수 있어요.</p></div>
            <div class="pads text lg-pads">${G.options
              .map((w, k) => `<button type="button" class="pad o${k % 4}" data-act="g:guess" data-v="${k}">${shapeSVG(k % 4)}<span>${esc(w)}</span></button>`)
              .join('')}</div>
          </section>`;
      }
      return `
        <section class="pq">${meta(tag)}${bar(S, g.pTime)}
          <div class="pq-center">
            <h2>라이어가 제시어를 고르는 중</h2>
            <div class="lg-mini">${G.who.map((pid) => `<span>${avatarSVG(who(S, pid).av)}<b>${esc(who(S, pid).nick)}</b></span>`).join('')}</div>
            <p class="small">맞히면 라이어 역전승이에요.</p>
          </div>
        </section>`;
    }

    if (g.phase === 'result') {
      const R = g.result || { liars: [] };
      const r = me.res || {};
      const hl = headline(R);
      let box;
      if (r.liar) {
        const good = r.result !== 'caught';
        box = `<div class="pq-res ${good ? 'good' : 'bad'}"><h2>${good ? (r.result === 'reverse' ? '역전승!' : '라이어 승리!') : '잡혔어요'}</h2><p class="gain">${good ? `라이어로 ${RESULT_LABEL[r.result]} +${r.gain}` : '아쉽게 제시어를 못 맞혔어요'}</p><p class="note">제시어: ${esc(R.word)}</p></div>`;
      } else if (fan) {
        box = `<div class="pq-res ${r.hits ? 'good' : 'bad'}"><h2>${r.hits ? '예측 적중!' : '예측 실패'}</h2><p class="gain">${r.hits ? `+${r.gain}` : '라이어는 다른 사람이었어요'}</p><p class="note">제시어: ${esc(R.word)}</p></div>`;
      } else {
        const win = r.gain > 0;
        box = `<div class="pq-res ${win ? 'good' : 'bad'}"><h2>${esc(hl.h)}</h2><p class="gain">${win ? `라이어를 잡았어요 +${r.gain}` : esc(hl.s)}</p><p class="note">제시어: ${esc(R.word)}${R.fool ? ` · 라이어가 받은 말: ${esc(R.fool)}` : ''}</p></div>`;
      }
      const liars = R.liars.map((l) => `${esc(who(S, l.pid).nick)}(${RESULT_LABEL[l.result]})`).join(', ');
      return `
        <section class="pq">${meta(tag)}
          <div class="pq-center">${box}
            <p class="small">라이어: ${liars}</p>
            ${g.rounds > 1 ? `<div class="pq-score"><span>지금 <b>${fmt(me.score || 0)}점</b></span><span>${g.round + 1 < g.rounds ? `다음은 라운드 ${g.round + 2}` : '마지막 라운드였어요'}</span></div>` : ''}
          </div>
        </section>`;
    }
    return '';
  },

  hostExtra(g) {
    if (g.phase === 'talk') return '<button type="button" class="btn wide" data-act="g:skip">남은 설명 건너뛰고 토론하기</button>';
    return '';
  },

  nextLabel(g) {
    switch (g.phase) {
      case 'word':
        return '설명 시작';
      case 'talk':
        return '다음 사람';
      case 'discuss':
        return '바로 투표';
      case 'vote':
        return '투표 마감';
      case 'runoff':
        return '결선 마감';
      case 'accuse':
        return '다음';
      case 'guess':
        return '마감';
      case 'result':
        return g.round + 1 < g.rounds ? '다음 라운드' : '최종 결과';
      default:
        return '';
    }
  },

  act(name, data, api) {
    const me = api.me || {};
    const g = api.game || {};
    if (name === 'seen') {
      if (api.send({ t: 'seen' })) me.seen = true;
    } else if (name === 'said') {
      const t = g.turn || {};
      if (g.say === 'text') {
        const key = `s${g.round}-${t.idx}`;
        const text = String(api.local[key] || '').trim();
        const bad = checkHint(text);
        if (bad) return api.toast(bad);
        if (me.word && hasWord(text, me.word)) return api.toast('제시어를 그대로 쓰면 안 돼요. 다르게 설명해 주세요.');
        api.send({ t: 'said', v: text });
      } else api.send({ t: 'said' });
      api.vibrate(12);
    } else if (name === 'skip') {
      api.send({ t: 'skip' });
    } else if (name === 'vote') {
      const pid = data.p;
      const need = me.need || 1;
      const key = `${g.round}:${g.phase}`;
      let picks = api.local.pickKey === key && Array.isArray(api.local.picks) ? api.local.picks.slice() : (me.vote || []).slice();
      if (picks.includes(pid)) {
        if (picks.length > 1) picks = picks.filter((x) => x !== pid);
        else return;
      } else {
        picks.push(pid);
        if (picks.length > need) picks = picks.slice(picks.length - need);
      }
      if (api.send({ t: 'vote', v: picks })) {
        api.local.picks = picks;
        api.local.pickKey = key;
        me.vote = picks;
        api.vibrate(12);
      }
    } else if (name === 'guess') {
      if (me.guessV != null) return;
      const v = Number(data.v);
      if (api.send({ t: 'guess', v })) {
        me.guessV = v;
        api.vibrate(15);
      }
    }
  },

  haptics(prevG, g, prevMe, me) {
    if (!g || !me) return null;
    if (g.phase === 'talk' && me.myTurn && (!prevMe || !prevMe.myTurn)) return [60, 40, 60];
    if (g.phase === 'guess' && me.guessing && (!prevMe || !prevMe.guessing)) return [60, 40, 60];
    if (g.phase === 'result' && me.res && (!prevMe || !prevMe.res)) return me.res.gain > 0 ? [25, 50, 25] : [140];
    return null;
  },

  // ── 결과 화면 ──
  tvResult(L) {
    const sum = L.summary || {};
    const recap = sum.recap || [];
    const hl = recap.length === 1 ? headline({ win: recap[0].win, liars: recap[0].liars }) : null;
    const rows = recap
      .map((r) => {
        const liars = r.liars.map((l) => `${avatarSVG(l.av)}<b>${esc(l.nick)}</b><span class="tag ${l.result}">${RESULT_LABEL[l.result]}</span>`).join('');
        return `<li><span class="rd">${recap.length > 1 ? `R${r.round}` : '제시어'}</span><span class="w">${esc(r.word)}</span><span class="tp">${esc(r.topicLabel)}</span><span class="lz">${liars}</span></li>`;
      })
      .join('');
    const list = L.ranking
      .slice(0, 8)
      .map(
        (r) =>
          `<li class="rank-row r${r.rank}" data-k="${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(r.av)}<span class="nm">${esc(r.nick)}</span><span class="sc">${fmt(r.score)}점</span><span class="gain">+${(L.gain && L.gain[r.pid]) || 0}P</span></li>`,
      )
      .join('');
    return {
      title: hl ? hl.h : '라이어 게임 결과',
      body: `<ul class="lres-rounds">${rows}</ul><ol class="res-list ${L.ranking.length > 4 ? 'two' : ''} lres-rank">${list}</ol>`,
      note: '라이어를 잡으면 시민 +1, 라이어가 살아남거나 역전하면 +3점. 0점은 참여 3P예요.',
    };
  },

  myResult(L, pid, mine) {
    const sum = L.summary || {};
    const recap = sum.recap || [];
    if (recap.length !== 1) return null;
    const r = recap[0];
    const l = r.liars.find((x) => x.pid === pid);
    if (l) return `<div class="rank sm">${l.result === 'caught' ? '잡힌 라이어' : l.result === 'reverse' ? '역전한 라이어' : '살아남은 라이어'}</div><p class="lead">제시어 ‘${esc(r.word)}’ · ${mine ? `${fmt(mine.score)}점` : ''}</p>`;
    if (mine && mine.score > 0) return `<div class="rank sm">${r.win === 'liars' ? '예측 적중' : '시민 승리'}</div><p class="lead">제시어 ‘${esc(r.word)}’ · ${fmt(mine.score)}점</p>`;
    if (mine) return `<div class="rank sm">${esc(headline({ win: r.win, liars: r.liars }).h)}</div><p class="lead">제시어 ‘${esc(r.word)}’ · 참여 3P</p>`;
    return null;
  },

  resultHTML(L) {
    const sum = L.summary || {};
    return `<section class="sec"><h2>라운드별 결과</h2><ul class="pr-list">${(sum.recap || [])
      .map(
        (r) =>
          `<li><p>${sum.recap.length > 1 ? `라운드 ${r.round} · ` : ''}주제 ${esc(r.topicLabel)}</p><b>${esc(r.word)}</b><span>${r.liars
            .map((l) => `라이어 ${esc(l.nick)} ${RESULT_LABEL[l.result]}${l.guess ? `(고른 답 ‘${esc(l.guess)}’)` : ''}`)
            .join(' · ')}${r.fool ? ` · 라이어가 받은 말 ‘${esc(r.fool)}’` : ''}</span></li>`,
      )
      .join('')}</ul></section>`;
  },

  cards() {
    return [
      { id: 'liar', label: '라이어 게임 결과 카드 만들기' },
      { id: 'rank', label: '순위 카드 만들기' },
    ];
  },

  makeCard(id, L, S, pid) {
    const sum = L.summary || {};
    if (id === 'liar') return makeLiarCard({ recap: sum.recap || [], rows: L.ranking, label: S.label, ended: L.ended || Date.now(), summary: this.summaryText(sum), meId: pid, headline: headline });
    return null;
  },
};
