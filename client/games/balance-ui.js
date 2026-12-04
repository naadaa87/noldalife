// G03 밸런스 게임 — TV·폰 화면, 방장 설정, 결과 카드
import { esc, fmt, avatarSVG, shapeSVG, crownSVG } from '../common.js';
import { checkPairLine } from '../../src/games/balance-check.js';
import { makeResultCard, makeBalanceCard, makeMatchCard } from '../card.js';

function who(S, pid) {
  return S.players.find((p) => p.pid === pid) || { pid, nick: '나간 사람', av: 0, on: false };
}

function secLeft(ctx, deadline) {
  return Math.ceil(ctx.left(deadline) / 1000);
}

function timerHTML(S, g, ctx) {
  return `<div class="qz-timer"><div class="bar"><i data-deadline="${S.deadline || ''}" data-total="${g.qTime}" data-kind="bar"></i></div><b data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</b></div>`;
}

function dots(S, list, done) {
  const set = new Set(done);
  return `<ul class="qz-dots">${list.map((pid) => `<li class="${set.has(pid) ? 'on' : ''}" data-k="${pid}">${avatarSVG(who(S, pid).av)}</li>`).join('')}</ul>`;
}

// 비율(합이 100이 되게)
function pct(na, nb) {
  const t = na + nb;
  if (!t) return [0, 0];
  const pa = Math.round((na / t) * 100);
  return [pa, 100 - pa];
}

function micSVG(cls = '') {
  return `<svg class="mic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="2.5" width="8" height="12.5" rx="4" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22M8.5 22h7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
}

function heartSVG(cls = '') {
  return `<svg class="heart ${cls}" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21 C5 15.6 1.5 12 1.5 7.3 1.5 4 4 1.5 7.1 1.5 9.1 1.5 10.9 2.6 12 4.3 13.1 2.6 14.9 1.5 16.9 1.5 20 1.5 22.5 4 22.5 7.3 22.5 12 19 15.6 12 21Z" fill="currentColor"/></svg>`;
}

// 취향 일치율 한마디(낮아도 기분 상하지 않게)
export function matchLabel(rate) {
  if (rate >= 90) return '거의 한 사람이에요';
  if (rate >= 70) return '취향 찰떡';
  if (rate >= 50) return '닮은 듯 다른 우리';
  if (rate >= 30) return '달라서 더 재밌는 사이';
  return '정반대라 끌리는 사이';
}

const RULES = {
  basic: [
    '20초 안에 폰에서 A와 B 중 하나를 골라요',
    'TV에 비율과 누가 어느 쪽을 골랐는지 나와요',
    '소수파는 이유를 한마디! 정확히 반반이면 무사통과',
    '끝나면 소수파였던 횟수로 청개구리 순위를 발표해요',
  ],
  nunchi: [
    '내 취향 말고, 다수파가 될 것 같은 쪽을 골라요',
    'TV에 비율과 누가 어느 쪽을 골랐는지 나와요',
    '다수파에 들면 1점, 정확히 반반이면 아무도 점수 없음',
    '점수가 같으면 더 빨리 고른 사람이 앞서요',
  ],
  duo: [
    '20초 안에 폰에서 A와 B 중 하나를 골라요',
    '두 사람이 무엇을 골랐는지 TV에 같이 나와요',
    '같은 쪽을 고를 때마다 취향 일치율이 올라가요',
    '맞고 틀린 건 없어요. 고른 이유를 서로 들어 봐요',
  ],
  group: [
    '20초 안에 폰에서 A와 B 중 하나를 골라요',
    'TV에 비율과 누가 어느 쪽을 골랐는지 나와요',
    '선택이 가장 많이 겹친 두 사람이 오늘의 취향 쌍둥이',
    '맞고 틀린 건 없어요. 고른 이유를 서로 들어 봐요',
  ],
};

function rulesFor(g) {
  if (g.mode === 'match') return g.players.length === 2 ? RULES.duo : RULES.group;
  return RULES[g.mode] || RULES.basic;
}

function askText(g) {
  return g.mode === 'nunchi' ? '다수파가 될 것 같은 쪽은?' : '둘 중 하나만 고른다면?';
}

// 결과 멘트(TV)
function mcLine(S, g, r) {
  const nm = (pid) => who(S, pid).nick;
  if (r.kind === 'none') return '아무도 고르지 않았어요. 다음 질문으로 갈게요.';
  if (g.mode === 'nunchi') {
    if (r.kind === 'half') return '정확히 반반! 이번엔 아무도 점수를 못 받아요.';
    if (r.kind === 'all') return r.total === 1 ? '한 명만 골랐어요. 다음엔 다 같이 골라 봐요.' : '만장일치! 모두 1점씩 가져가요.';
    return `다수파를 맞힌 ${r.hits}명, 1점씩!`;
  }
  if (r.duo) {
    if (r.duo.same == null) return '한 명만 골랐어요. 다음 질문은 둘 다 골라 주세요.';
    return r.duo.same ? '같은 선택! 취향이 통했어요.' : '서로 다른 선택! 왜 그쪽인지 이야기해 볼까요?';
  }
  if (r.kind === 'half') return '정확히 반반! 이번엔 모두 무사통과입니다.';
  if (r.kind === 'all') return r.total === 1 ? '한 명만 골랐어요. 다음엔 다 같이 골라 봐요.' : '만장일치! 모두 같은 생각이네요.';
  if (r.mc === 'lone') return `혼자 다른 선택! ${nm(r.talk[0])}님, 이유를 들어 볼까요?`;
  if (r.mc === 'two') return '의견이 갈렸네요. 소수파 두 분, 이유를 들어 볼까요?';
  return `의견이 갈렸네요. 소수파 대표로 ${nm(r.talk[0])}님, 이유를 들어 볼까요?`;
}

// 폰 공개 화면의 내 결과
function myLine(S, g, r, me) {
  const nm = (pid) => who(S, pid).nick;
  if (r.kind === 'none') return { head: '아무도 안 골랐어요', sub: '다음 질문으로 넘어가요', tone: 'bad' };
  if (!me.pick) return { head: '이번엔 안 골랐어요', sub: '다음 질문은 꼭 골라 주세요', tone: 'bad' };
  if (g.mode === 'nunchi') {
    if (r.kind === 'half') return { head: '정확히 반반!', sub: '이번엔 아무도 점수가 없어요', tone: 'bad' };
    if (me.hit) return { head: '다수파 적중!', sub: '+1점', tone: 'good' };
    return { head: '아쉽게 소수파', sub: '이번엔 점수가 없어요', tone: 'bad' };
  }
  if (r.duo) {
    const rate = r.duo.rate != null ? `지금까지 일치율 ${r.duo.rate}%` : '';
    if (r.duo.same == null) return { head: '상대가 안 골랐어요', sub: rate, tone: 'bad' };
    return r.duo.same ? { head: '같은 선택!', sub: rate, tone: 'good' } : { head: '서로 달랐어요', sub: rate, tone: 'hot' };
  }
  if (r.kind === 'half') return { head: '정확히 반반!', sub: '이번엔 모두 무사통과', tone: 'good' };
  if (r.kind === 'all') return { head: '만장일치!', sub: r.total > 1 ? '모두 같은 생각이에요' : '', tone: 'good' };
  if (me.side === 'minor') {
    if (me.talk) return { head: r.mc === 'lone' ? '혼자 다른 선택!' : r.mc === 'rep' ? '소수파 대표!' : '소수파예요', sub: '', tone: 'hot' };
    return { head: '소수파예요', sub: `이번엔 ${nm(r.talk[0])}님이 대표로 말해요`, tone: 'hot' };
  }
  return { head: '다수파예요', sub: `소수파 ${r.talk.map(nm).join(', ')}님 이야기를 들어 봐요`, tone: 'good' };
}

// TV·결과 화면에 같이 쓰는 질문별 결과 줄
function recapRows(items, duo) {
  return items
    .map((it, k) => {
      if (duo) {
        const mark = it.same == null ? '<span class="bx-chip">-</span>' : it.same ? '<span class="bx-chip same">같은 선택</span>' : '<span class="bx-chip">다른 선택</span>';
        return `<li class="duo"><span class="no">${k + 1}</span><p class="qx">${esc(it.a)} <i>vs</i> ${esc(it.b)}</p>${mark}</li>`;
      }
      const [pa, pb] = pct(it.na, it.nb);
      const tot = it.na + it.nb;
      const win = (side) => (it.kind === 'split' && (side === 'a' ? it.na > it.nb : it.nb > it.na) ? 'win' : '');
      return `<li><span class="no">${k + 1}</span><p class="qa ${win('a')}">${esc(it.a)}</p><div class="mini">${
        tot ? `<i class="a" style="width:${pa}%">${pa >= 22 ? it.na : ''}</i><i class="b" style="width:${pb}%">${pb >= 22 ? it.nb : ''}</i>` : '<span>-</span>'
      }</div><p class="qb ${win('b')}">${esc(it.b)}</p></li>`;
    })
    .join('');
}

function pairAvatars(S, a, b, live = true) {
  const A = live ? who(S, a) : a;
  const B = live ? who(S, b) : b;
  return `<span class="bx-two">${avatarSVG(A.av)}${avatarSVG(B.av)}</span>`;
}

function pairNames(S, a, b, live = true) {
  const A = live ? who(S, a) : a;
  const B = live ? who(S, b) : b;
  return `${esc(A.nick)} · ${esc(B.nick)}`;
}

export const balanceUI = {
  id: 'balance',

  defaults() {
    return { mode: 'basic', pack: 'mix', count: 10, customText: '' };
  },

  summaryText(sum) {
    if (!sum) return '';
    return `${sum.packLabel} · ${sum.played}문제${sum.mode === 'basic' ? '' : ` · ${sum.modeLabel}`}`;
  },

  rankTitle(L) {
    const m = L.summary && L.summary.mode;
    if (m === 'nunchi') return '눈치 순위 · 점수가 같으면 빨리 고른 순';
    if (m === 'match') return L.summary.duo ? '취향 일치율' : '베스트 짝꿍 일치율';
    return '청개구리 순위 · 소수파였던 횟수';
  },

  // ── 방장 설정 ──
  optionsHTML(o, meta) {
    const m = meta.opts || {};
    const modes = m.modes || [];
    const packs = m.packs || [];
    const counts = m.counts || [5, 10, 15];
    const mode = modes.find((x) => x.id === o.mode);
    const pack = packs.find((x) => x.id === o.pack);
    return `
      <div class="opt-group">
        <span class="label">방식</span>
        <div class="seg">${modes.map((x) => `<button type="button" data-act="opt" data-k="mode" data-v="${x.id}" aria-pressed="${o.mode === x.id}">${esc(x.label)}</button>`).join('')}</div>
        ${mode ? `<p class="opt-hint">${esc(mode.hint)}</p>` : ''}
      </div>
      <div class="opt-group">
        <span class="label">질문 묶음</span>
        <div class="chips">${packs.map((p) => `<button type="button" class="chip" data-act="opt" data-k="pack" data-v="${p.id}" aria-pressed="${o.pack === p.id}">${esc(p.label)}</button>`).join('')}</div>
        ${pack ? `<p class="opt-hint">${esc(pack.hint)}</p>` : ''}
      </div>
      <div class="opt-group">
        <span class="label">질문 수</span>
        <div class="seg">${counts.map((c) => `<button type="button" data-act="opt" data-k="count" data-v="${c}" aria-pressed="${Number(o.count) === c}">${c}문제</button>`).join('')}</div>
      </div>
      <div class="opt-group">
        <label class="label" for="bal-custom">우리끼리 질문 (선택)</label>
        <textarea id="bal-custom" class="input" data-act="optin" data-k="custom" rows="3" maxlength="800" placeholder="한 줄에 하나씩. 예: 평생 여름 vs 평생 겨울">${esc(o.customText)}</textarea>
        <p class="opt-hint">최대 ${m.maxCustom || 10}개, vs나 /로 두 가지를 나눠 써요(한쪽 ${m.sideMax || 30}자까지). 남는 자리는 준비된 질문으로 채워요.</p>
      </div>
      <p class="opt-hint">2명부터 할 수 있어요. 2~3명이면 취향 일치를 추천해요. 두 명이 기본으로 시작하면 취향 일치로 바꿔서 시작해요.</p>`;
  },

  setOpt(o, k, v) {
    if (k === 'count') o.count = Number(v);
    else if (k === 'custom') o.customText = String(v || '').slice(0, 800);
    else o[k] = v;
    return undefined;
  },

  startMsg(o) {
    const lines = String(o.customText || '')
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    for (let i = 0; i < lines.length; i++) {
      const bad = checkPairLine(lines[i]);
      if (bad) return { err: `우리끼리 질문 ${i + 1}번째 줄: ${bad}` };
    }
    if (lines.length > 10) return { err: '우리끼리 질문은 10개까지 넣을 수 있어요.' };
    return { t: 'start', game: 'balance', opts: { mode: o.mode, pack: o.pack, count: o.count, custom: lines } };
  },

  key(g) {
    return `${g.phase}:${g.i}`;
  },

  ticks(g) {
    return g.phase === 'choose';
  },

  // ── TV ──
  tv(g, S, ctx) {
    if (g.phase === 'intro') {
      return `
        <section class="qz-intro bi">
          <div>
            <p class="eyebrow">G03 · ${esc(g.packLabel)} · ${esc(g.modeLabel)}</p>
            <h1>밸런스 게임</h1>
            <p class="sub">${esc(g.packLabel)} · ${g.n}문제${g.mode === 'basic' ? '' : ` · ${esc(g.modeLabel)}`}</p>
            <ul class="rules">${rulesFor(g)
              .map((t, i) => `<li>${shapeSVG(i)}${esc(t)}</li>`)
              .join('')}</ul>
            ${g.auto ? '<p class="bi-note">두 명이라 취향 일치 방식으로 바꿔서 시작해요</p>' : ''}
          </div>
          <div class="qz-count" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
        </section>`;
    }

    if (g.phase === 'choose') {
      const side = (k) => {
        const len = Array.from(g.q[k]).length;
        return `<div class="bc-side ${k}"><span class="ab">${k.toUpperCase()}</span><p class="${len > 20 ? 'xl' : len > 11 ? 'l' : ''}">${esc(g.q[k])}</p></div>`;
      };
      return `
        <section class="bc">
          <div class="qz-meta"><span class="qz-no">Q${g.i + 1}<small>/${g.n}</small></span><span class="pill">${esc(g.packLabel)}</span>${
            g.mode !== 'basic' ? `<span class="pill">${esc(g.modeLabel)}</span>` : ''
          }${g.q.custom ? '<span class="pill">우리끼리 질문</span>' : ''}${g.lastQ ? '<span class="pill hot">마지막 질문</span>' : ''}${timerHTML(S, g, ctx)}</div>
          <p class="bc-ask">${askText(g)}</p>
          <div class="bc-vs">${side('a')}<span class="vs">VS</span>${side('b')}</div>
          <div class="qz-foot"><span class="tally">고른 사람 <b>${g.done.length}</b> / ${g.players.length}</span>${dots(S, g.players, g.done)}</div>
        </section>`;
    }

    if (g.phase === 'reveal') {
      const r = g.result;
      const [pa, pb] = pct(r.na, r.nb);
      const col = (k) => {
        const list = r[k];
        const n = list.length;
        let tag = '';
        if (r.duo) tag = r.kind === 'all' && n === 2 ? '<span class="br-tag minor">같은 선택</span>' : '';
        else if (r.kind === 'split') tag = r.minority === k ? '<span class="br-tag minor">소수파</span>' : '<span class="br-tag">다수파</span>';
        else if (r.kind === 'half') tag = '<span class="br-tag">반반</span>';
        else if (r.kind === 'all' && n > 1) tag = '<span class="br-tag">만장일치</span>';
        const size = n > 18 ? 's' : n > 8 ? 'm' : n > 4 ? '' : 'l';
        const people = n
          ? `<ul class="br-people ${size}">${list
              .map((pid, j) => {
                const p = who(S, pid);
                const talk = r.talk.includes(pid);
                return `<li class="br-p ${talk ? 'talk' : ''}" data-k="${pid}" style="animation-delay:${(0.75 + j * 0.06).toFixed(2)}s">${talk ? micSVG() : ''}${avatarSVG(p.av)}<span>${esc(p.nick)}</span></li>`;
              })
              .join('')}</ul>`
          : '<p class="br-empty">아무도 없어요</p>';
        const cls = r.kind === 'split' ? (r.minority === k ? 'minor' : 'major') : '';
        return `<div class="br-col ${k} ${cls}">${tag}<div class="br-head"><span class="ab">${k.toUpperCase()}</span><p>${esc(g.q[k])}</p><b>${n}명</b></div>${people}</div>`;
      };
      const timer = S.deadline && g.rTime ? `<div class="br-time"><i data-deadline="${S.deadline}" data-total="${g.rTime}" data-kind="bar"></i></div>` : '';
      const state = g.hold ? '<span class="pill hot">잠깐 멈춤 · 이야기가 끝나면 방장이 넘겨요</span>' : timer;
      return `
        <section class="br ${r.kind}">
          <div class="br-top"><span class="qz-no">Q${g.i + 1}<small>/${g.n}</small></span><p class="br-q">${esc(g.q.a)} <i>vs</i> ${esc(g.q.b)}</p></div>
          ${
            r.total
              ? `<div class="br-bar"><i class="a ${pa < 12 ? 'nar' : ''}" style="width:${pa}%">${pa ? `<b>${pa}%</b>` : ''}</i><i class="b ${pb < 12 ? 'nar' : ''}" style="width:${pb}%">${pb ? `<b>${pb}%</b>` : ''}</i></div>
                 <div class="br-cols">${col('a')}${col('b')}</div>`
              : '<div class="wr-none">아무도 고르지 않았어요</div>'
          }
          <div class="br-mc"><p>${esc(mcLine(S, g, r))}</p><div class="br-state">${state}</div></div>
        </section>`;
    }

    if (g.phase === 'final') {
      const f = g.final || {};
      const recap = f.recap || [];
      const duo = g.mode === 'match' && f.duo;
      const aside = `<aside class="bf-recap"><h3>오늘의 질문</h3><ol class="${recap.length > 10 ? 'dense' : ''}">${recapRows(recap, !!duo)}</ol></aside>`;
      let main = '';
      if (g.mode === 'basic' || g.mode === 'nunchi') {
        const basic = g.mode === 'basic';
        const list = basic ? (f.frogs || []).map((x) => ({ pid: x.pid, rank: x.rank, v: x.n })) : (f.top || []).filter((x) => x.score > 0).map((x) => ({ pid: x.pid, rank: x.rank, v: x.score }));
        const unit = (v) => (basic ? `소수파 ${v}번` : `${v}점`);
        const firsts = list.filter((x) => x.rank === 1);
        const rest = list.filter((x) => x.rank !== 1).slice(0, 4);
        main = `
          <div class="bf-main">
            <p class="eyebrow">${basic ? '소수파였던 횟수' : '다수파를 맞힌 횟수'} · ${f.played}문제</p>
            <h2 class="display">${basic ? '청개구리 순위' : '눈치 순위'}</h2>
            ${
              firsts.length
                ? `<div class="bf-king"><p class="lbl">${basic ? '오늘의 청개구리' : '오늘의 눈치왕'}</p><div class="ppl ${firsts.length > 1 ? 'many' : ''}">${firsts
                    .slice(0, 3)
                    .map((x) => `<div class="kp">${crownSVG()}${avatarSVG(who(S, x.pid).av)}<span>${esc(who(S, x.pid).nick)}</span></div>`)
                    .join('')}</div><p class="cnt">${unit(firsts[0].v)}${firsts.length > 1 ? ' · 공동 1위' : ''}</p></div>
                   ${
                     rest.length
                       ? `<ol class="bf-rest">${rest
                           .map((x) => {
                             const p = who(S, x.pid);
                             return `<li class="rank-row r${x.rank}"><span class="rk">${x.rank}</span>${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${unit(x.v)}</span></li>`;
                           })
                           .join('')}</ol>`
                       : ''
                   }`
                : `<div class="bf-none"><b>${basic ? '오늘은 청개구리가 없어요' : '아무도 다수파를 맞히지 못했어요'}</b><p>${
                    basic ? '소수파가 한 번도 나오지 않았어요. 생각이 정말 비슷한 모임이네요!' : '다음 판에는 서로의 눈치를 조금 더 살펴봐요.'
                  }</p></div>`
            }
          </div>`;
      } else if (duo) {
        const A = who(S, duo.a);
        const B = who(S, duo.b);
        main = `
          <div class="bm-duo">
            <p class="eyebrow">취향 일치율 · ${duo.common}문제</p>
            <div class="bm-pair"><div class="bm-p">${avatarSVG(A.av)}<span>${esc(A.nick)}</span></div>${heartSVG()}<div class="bm-p">${avatarSVG(B.av)}<span>${esc(B.nick)}</span></div></div>
            <div class="bm-rate">${duo.rate}<small>%</small></div>
            <p class="bm-label">${esc(matchLabel(duo.rate))}</p>
            <p class="bm-sub">${duo.common}문제 중 ${duo.same}문제 같은 선택</p>
          </div>`;
      } else {
        const pairs = f.pairs || [];
        const top = pairs[0];
        main = `
          <div class="bf-main">
            <p class="eyebrow">선택이 가장 많이 겹친 두 사람 · ${f.played}문제</p>
            <h2 class="display">취향 쌍둥이</h2>
            ${
              top
                ? `<div class="bm-top">${pairAvatars(S, top.a, top.b)}<div class="tx"><p class="nm">${pairNames(S, top.a, top.b)}</p><p class="sub">${top.common}문제 중 ${top.same}문제 같은 선택</p></div><b class="rt">${top.rate}%</b></div>
                   <ol class="bm-list">${pairs
                     .slice(1, 4)
                     .map((p, k) => `<li><span class="rk">${p.rank || k + 2}</span>${pairAvatars(S, p.a, p.b)}<span class="nm">${pairNames(S, p.a, p.b)}</span><b>${p.rate}%</b></li>`)
                     .join('')}</ol>
                   ${f.low ? `<div class="bm-low"><span class="lbl">반전 케미</span>${pairAvatars(S, f.low.a, f.low.b)}<span class="nm">${pairNames(S, f.low.a, f.low.b)}</span><b>${f.low.rate}%</b></div>` : ''}`
                : '<div class="bf-none"><b>아직 짝을 정하기엔 질문이 적어요</b><p>다음 판에는 끝까지 같이 골라 봐요.</p></div>'
            }
          </div>`;
      }
      return `<section class="bf ${duo ? 'duo' : ''}">${main}${aside}</section>`;
    }
    return '';
  },

  sounds(prev, g) {
    const out = [];
    const changed = !prev || prev.id !== g.id || prev.phase !== g.phase || prev.i !== g.i;
    if (changed) {
      if (g.phase === 'intro') out.push(['go', 0]);
      if (g.phase === 'choose') out.push(['question', 0]);
      if (g.phase === 'reveal' && g.result && g.result.total) out.push(['drum', 0], ['reveal', 1000]);
      if (g.phase === 'final') out.push(['drum', 0], ['fanfare', 1200]);
    } else if (g.phase === 'choose' && prev && g.done.length > prev.done.length) {
      out.push(['answer', 0]);
    }
    return out;
  },

  // ── 폰 ──
  phone(g, me, S, ctx) {
    me = me || {};
    let right = '';
    if (g.mode === 'basic' && me.answered) right = `소수파 ${me.frogs || 0}번`;
    if (g.mode === 'nunchi' && me.answered) right = `${me.score || 0}점${me.rank ? ` · ${me.rank}위` : ''}`;
    const meta = (label) => `
      <div class="pq-meta">
        <span class="qno">${label}</span>
        <span class="tag">${esc(g.packLabel)}</span>
        ${g.mode !== 'basic' ? `<span class="tag">${esc(g.modeLabel)}</span>` : ''}
        <span class="grow"></span>
        ${right ? `<span class="num">${right}</span>` : ''}
      </div>`;

    if (g.phase === 'intro') {
      return `
        <section class="pq">${meta('밸런스 게임')}
          <div class="pq-center">
            <h2>곧 첫 질문이 나와요</h2>
            <div class="pq-big" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
            <ul class="pw-rules">${rulesFor(g)
              .map((t) => `<li>${esc(t)}</li>`)
              .join('')}</ul>
          </div>
        </section>`;
    }

    if (g.phase === 'choose') {
      const pick = me.pick;
      const pad = (k) =>
        `<button type="button" class="pb-pad ${k} ${pick && pick !== k ? 'off' : ''}" data-act="g:pick" data-v="${k}" aria-pressed="${pick === k}"><span class="ab">${k.toUpperCase()}</span><b>${esc(
          g.q[k],
        )}</b>${pick === k ? '<em>내 선택</em>' : ''}</button>`;
      return `
        <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}
          <div class="pq-bar"><i data-deadline="${S.deadline || ''}" data-total="${g.qTime}" data-kind="bar"></i></div>
          <p class="pb-ask">${askText(g)}${g.q.custom ? '<small>우리끼리 질문</small>' : ''}${g.lastQ ? '<small>마지막 질문</small>' : ''}</p>
          <div class="pb-pads">${pad('a')}<span class="pb-vs">VS</span>${pad('b')}</div>
          <p class="pb-status">${pick ? '다른 쪽을 누르면 바꿀 수 있어요 · ' : ''}${g.done.length}/${g.players.length}명 골랐어요</p>
        </section>`;
    }

    if (g.phase === 'reveal') {
      const r = g.result;
      const [pa, pb] = pct(r.na, r.nb);
      const line = myLine(S, g, r, me);
      const box = (k) => {
        const list = r[k];
        const shown = list.slice(0, 8);
        return `<div class="pb-col ${k} ${me.pick === k ? 'mine' : ''}">
            <div class="hd"><span class="ab">${k.toUpperCase()}</span><b>${r.total ? `${k === 'a' ? pa : pb}%` : '-'}</b><em>${list.length}명</em></div>
            <p>${esc(g.q[k])}</p>
            <ul class="pb-who">${shown
              .map((pid) => {
                const p = who(S, pid);
                return `<li class="${r.talk.includes(pid) ? 'talk' : ''}">${avatarSVG(p.av)}<span>${esc(p.nick)}</span></li>`;
              })
              .join('')}${list.length > shown.length ? `<li class="more">+${list.length - shown.length}명</li>` : ''}</ul>
          </div>`;
      };
      return `
        <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}
          <div class="pb-mid">
            <div class="pb-res ${line.tone}"><h2>${esc(line.head)}</h2>${line.sub ? `<p>${esc(line.sub)}</p>` : ''}</div>
            ${me.talk ? `<div class="pw-mic pb-mic">${micSVG()}<span>이유를 한마디 들려주세요!</span></div>` : ''}
            ${r.total ? `<div class="pb-split">${box('a')}${box('b')}</div>` : ''}
            ${g.hold ? '<p class="small pb-hold">방장이 타이머를 멈췄어요. 이야기가 끝나면 넘어가요.</p>' : ''}
          </div>
        </section>`;
    }

    if (g.phase === 'final') {
      const f = g.final || {};
      const tail = `<p class="small">${S.tvOn ? 'TV 화면을 봐 주세요!' : '잠시 뒤 결과가 나와요.'} 결과 화면에서 카드를 만들 수 있어요.</p>`;
      let body = '';
      if (g.mode === 'basic') {
        const king = (f.frogs || []).some((x) => x.rank === 1 && x.pid === ctx.pid);
        body = `<h2>청개구리 순위 발표</h2>${me.answered ? `<div class="pq-big">${me.frogs || 0}<small>번</small></div><p>내가 소수파였던 횟수</p>` : ''}${
          king ? '<div class="pw-mic">오늘의 청개구리는 바로 나!</div>' : ''
        }`;
      } else if (g.mode === 'nunchi') {
        body = `<h2>눈치 순위 발표</h2>${me.answered && me.rank ? `<div class="pq-big">${me.rank}위</div><p>다수파 적중 ${me.score || 0}번</p>` : ''}`;
      } else if (f.duo) {
        body = `<h2>취향 일치율 발표</h2><div class="pq-big">${f.duo.rate}<small>%</small></div><p>${esc(matchLabel(f.duo.rate))}</p>`;
      } else {
        const b = me.best;
        body = `<h2>취향 쌍둥이 발표</h2>${
          b ? `<p>나와 가장 잘 맞는 사람</p><div class="pb-best">${avatarSVG(who(S, b.pid).av)}<b>${esc(who(S, b.pid).nick)}</b><em>${b.rate}%</em></div>` : ''
        }`;
      }
      return `<section class="pq">${meta('마지막')}<div class="pq-center">${body}${tail}</div></section>`;
    }
    return '';
  },

  // 방장 버튼: 공개 화면에서 이유를 더 듣고 싶으면 타이머를 멈춘다
  hostExtra(g) {
    if (g.phase !== 'reveal' || g.hold || !g.result || !g.result.total) return '';
    return '<button type="button" class="btn dark wide" data-act="g:hold">이야기 더 듣기 · 타이머 멈춤</button>';
  },

  nextLabel(g) {
    if (g.phase === 'intro') return '바로 시작';
    if (g.phase === 'choose') return '바로 공개';
    if (g.phase === 'reveal') return g.lastQ ? '최종 결과 보기' : '다음 질문';
    if (g.phase === 'final') return '결과 화면으로';
    return '';
  },

  act(name, data, api) {
    const me = api.me || {};
    if (name === 'pick') {
      const v = data.v === 'b' ? 'b' : 'a';
      if (me.pick === v) return;
      if (api.send({ t: 'pick', v })) {
        me.pick = v;
        api.vibrate(12);
      }
    } else if (name === 'hold') {
      if (api.send({ t: 'hold' }) && api.game) api.game.hold = true;
    }
  },

  haptics(prevG, g, prevMe, me) {
    if (!g || !me || g.phase !== 'reveal' || (prevG && prevG.phase === 'reveal' && prevG.i === g.i)) return null;
    if (me.talk) return [30, 60, 30, 60, 30];
    if (me.hit) return [25, 50, 25];
    return null;
  },

  // ── 결과 화면 ──
  tvResult(L, S) {
    const sum = L.summary || {};
    if (sum.mode === 'basic') return { title: '청개구리 순위', note: '소수파였던 횟수로 매긴 순위예요. 파티 포인트는 모두 참여 3P!' };
    if (sum.mode === 'nunchi') return { title: '눈치 순위', note: '다수파를 맞힌 횟수로 매긴 순위예요. 점수가 같으면 맞힌 질문에서 더 빨리 고른 사람이 앞서요.' };
    if (sum.duo) {
      const d = sum.duo;
      return {
        title: '취향 일치율',
        body: `<div class="bx-duo">${pairAvatars(S, d.a, d.b, false)}<div class="tx"><p class="nm">${pairNames(S, d.a, d.b, false)}</p><p class="lb">${esc(matchLabel(d.rate))} · ${d.common}문제 중 ${d.same}문제 같은 선택</p></div><b class="rt">${d.rate}%</b></div>`,
        note: '파티 포인트는 둘 다 참여 3P예요.',
      };
    }
    const pairs = sum.pairs || [];
    return {
      title: '취향 쌍둥이',
      body: pairs.length
        ? `<ol class="bx-pairs">${pairs
            .map((p, k) => `<li class="${(p.rank || k + 1) === 1 ? 'top' : ''}"><span class="rk">${p.rank || k + 1}</span>${pairAvatars(S, p.a, p.b, false)}<span class="nm">${pairNames(S, p.a, p.b, false)}</span><b>${p.rate}%</b></li>`)
            .join('')}</ol>`
        : '<p class="res-note">짝을 정할 만큼 함께 고른 질문이 없었어요.</p>',
      note: '파티 포인트는 모두 참여 3P예요.',
    };
  },

  myResult(L, pid, mine) {
    const sum = L.summary || {};
    if (!mine) return null;
    if (sum.mode === 'basic') {
      if (mine.rank === 1 && mine.score > 0) return `<div class="rank sm">오늘의 청개구리</div><p class="lead">소수파 ${mine.score}번 · 청개구리 순위 1위</p>`;
      return `<div class="rank sm">소수파 ${mine.score}번</div><p class="lead">청개구리 순위 ${mine.rank}위 · ${L.ranking.length}명 중</p>`;
    }
    if (sum.mode === 'match') {
      if (sum.duo) {
        const other = sum.duo.a.pid === pid ? sum.duo.b : sum.duo.a;
        return `<div class="rank">${sum.duo.rate}%</div><p class="lead">${esc(other.nick)}님과 취향 일치율 · ${esc(matchLabel(sum.duo.rate))}</p>`;
      }
      const b = sum.best && sum.best[pid];
      const twin = (sum.pairs || [])[0];
      if (twin && (twin.a.pid === pid || twin.b.pid === pid)) {
        const other = twin.a.pid === pid ? twin.b : twin.a;
        return `<div class="rank sm">취향 쌍둥이</div><p class="lead">${esc(other.nick)}님과 ${twin.rate}% 같은 선택</p>`;
      }
      if (b) return `<div class="rank">${b.rate}%</div><p class="lead">베스트 짝꿍 ${esc(b.nick)}님</p>`;
      return '<div class="rank sm">함께 고르기</div><p class="lead">짝을 정할 만큼 같이 고른 질문이 적었어요</p>';
    }
    return null;
  },

  resultHTML(L) {
    const sum = L.summary || {};
    const recap = sum.recap || [];
    const duo = sum.mode === 'match' && !!sum.duo;
    let pairs = '';
    if (sum.mode === 'match' && !duo && (sum.pairs || []).length) {
      pairs = `<section class="sec"><h2>취향 쌍둥이 순위</h2><ol class="pb-pairs">${sum.pairs
        .map((p) => `<li>${avatarSVG(p.a.av)}${avatarSVG(p.b.av)}<span>${esc(p.a.nick)} · ${esc(p.b.nick)}</span><b>${p.rate}%</b></li>`)
        .join('')}${
        sum.low ? `<li class="low"><em>반전 케미</em>${avatarSVG(sum.low.a.av)}${avatarSVG(sum.low.b.av)}<span>${esc(sum.low.a.nick)} · ${esc(sum.low.b.nick)}</span><b>${sum.low.rate}%</b></li>` : ''
      }</ol></section>`;
    }
    return `${pairs}<section class="sec"><h2>질문별 결과</h2><ol class="pb-recap ${duo ? 'duo' : ''}">${recapRows(recap, duo)}</ol></section>`;
  },

  cards(L) {
    const sum = L.summary || {};
    if (sum.mode === 'match') {
      return [
        { id: 'match', label: sum.duo ? '취향 일치율 카드 만들기' : '취향 쌍둥이 카드 만들기' },
        { id: 'recap', label: '질문별 결과 카드 만들기' },
      ];
    }
    return [
      { id: 'recap', label: '질문별 결과 카드 만들기' },
      { id: 'order', label: sum.mode === 'nunchi' ? '눈치 순위 카드 만들기' : '청개구리 순위 카드 만들기' },
    ];
  },

  makeCard(id, L, S, pid) {
    const sum = L.summary || {};
    const ended = L.ended || Date.now();
    const line = `밸런스 게임 · ${this.summaryText(sum)}`;
    const short = `밸런스 게임 · ${sum.packLabel} · ${sum.played}문제`;
    if (id === 'recap') {
      let highlight = null;
      const firsts = L.ranking.filter((r) => r.rank === 1 && r.score > 0);
      if (sum.mode === 'basic' && firsts.length) highlight = { label: '오늘의 청개구리', people: firsts, value: `소수파 ${firsts[0].score}번` };
      if (sum.mode === 'nunchi' && firsts.length) highlight = { label: '오늘의 눈치왕', people: firsts, value: `${firsts[0].score}점` };
      if (sum.mode === 'match' && sum.duo) highlight = { label: matchLabel(sum.duo.rate), people: [sum.duo.a, sum.duo.b], value: `${sum.duo.rate}%` };
      if (sum.mode === 'match' && !sum.duo && (sum.pairs || []).length) {
        const t = sum.pairs[0];
        highlight = { label: '취향 쌍둥이', people: [t.a, t.b], value: `${t.rate}%` };
      }
      return makeBalanceCard({ summary: this.summaryText(sum), label: S.label, ended, items: sum.recap || [], highlight });
    }
    if (id === 'match') {
      return makeMatchCard({ summary: short, label: S.label, ended, duo: sum.duo || null, text: sum.duo ? matchLabel(sum.duo.rate) : '', pairs: sum.pairs || [], items: sum.recap || [] });
    }
    if (id === 'order') {
      const basic = sum.mode === 'basic';
      return makeResultCard({
        title: basic ? '청개구리 순위' : '눈치 순위',
        summary: `${line} · ${basic ? '소수파였던 횟수' : '다수파를 맞힌 횟수'}`,
        label: S.label,
        ended,
        rows: L.ranking,
        unit: L.unit,
        meId: pid,
      });
    }
    return null;
  },
};
