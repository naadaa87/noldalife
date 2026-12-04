// G04 주인공 퀴즈 — TV·폰 화면, 방장 설정, 결과 카드
import { esc, fmt, avatarSVG, shapeSVG, crownSVG, rankDelta } from '../common.js';
import { checkStarLine, checkAnswerText } from '../../src/games/star-check.js';
import { makeStarCard, makeStarAboutCard } from '../card.js';

function who(S, pid) {
  return S.players.find((p) => p.pid === pid) || { pid, nick: '나간 사람', av: 0, on: false };
}

function secLeft(ctx, deadline) {
  return Math.ceil(ctx.left(deadline) / 1000);
}

function timerHTML(S, total, ctx) {
  return `<div class="qz-timer"><div class="bar"><i data-deadline="${S.deadline || ''}" data-total="${total}" data-kind="bar"></i></div><b data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</b></div>`;
}

function dots(S, list, done) {
  const set = new Set(done);
  return `<ul class="qz-dots">${list.map((pid) => `<li class="${set.has(pid) ? 'on' : ''}" data-k="${pid}">${avatarSVG(who(S, pid).av)}</li>`).join('')}</ul>`;
}

function micSVG() {
  return '<svg class="mic" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="2.5" width="8" height="12.5" rx="4" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V22M8.5 22h7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>';
}

function heartSVG() {
  return '<svg class="heart" viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21 C5 15.6 1.5 12 1.5 7.3 1.5 4 4 1.5 7.1 1.5 9.1 1.5 10.9 2.6 12 4.3 13.1 2.6 14.9 1.5 16.9 1.5 20 1.5 22.5 4 22.5 7.3 22.5 12 19 15.6 12 21Z" fill="currentColor"/></svg>';
}

function checkSVG() {
  return '<svg class="chk" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}

const RULES = [
  '주인공이 먼저 몰래 답을 골라요',
  '친구들은 ‘주인공이라면 뭐라고 했을까’를 맞혀요',
  '맞히면 100점, 주관식은 주인공이 정답을 인정해 줘요',
  '주인공 마음을 울린 답에는 감동 점수 50점',
];

function starChip(S, g, cls = '') {
  const p = who(S, g.star);
  return `<div class="sq-star ${cls}">${avatarSVG(p.av)}<span>주인공</span><b>${esc(p.nick)}</b></div>`;
}

function board(S, top) {
  return `<ol class="qz-board">${(top || [])
    .map((r) => {
      const p = who(S, r.pid);
      return `<li data-k="${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${fmt(r.score)}점 ${rankDelta(r.delta)}</span></li>`;
    })
    .join('')}</ol>`;
}

export const starUI = {
  id: 'star',

  defaults() {
    return { star: '', pack: 'mix', count: 10, code: '', customText: '' };
  },

  summaryText(sum) {
    if (!sum) return '';
    return `${sum.packLabel} · ${sum.played}문제${sum.star ? ` · 주인공 ${sum.star.nick}` : ''}`;
  },

  rankTitle() {
    return '찐친 순위 · 주인공을 가장 잘 아는 친구';
  },

  // ── 방장 설정 ──
  optionsHTML(o, meta, base, S, me) {
    const m = meta.opts || {};
    const packs = m.packs || [];
    const counts = m.counts || [5, 8, 10];
    const online = S ? S.players.filter((p) => p.on) : [];
    if (o.star && !online.some((p) => p.pid === o.star)) o.star = '';
    const pack = packs.find((x) => x.id === o.pack);
    const useCode = m.prep !== false && !!o.code;
    return `
      <div class="opt-group">
        <span class="label">오늘의 주인공</span>
        <div class="star-pick">${online
          .map(
            (p) =>
              `<button type="button" class="sp-chip" data-act="opt" data-k="star" data-v="${p.pid}" aria-pressed="${o.star === p.pid}">${avatarSVG(p.av)}<span>${esc(p.nick)}</span>${
                p.pid === me ? '<em>나</em>' : ''
              }</button>`,
          )
          .join('')}</div>
        <p class="opt-hint">${o.star ? '주인공 폰에만 질문이 먼저 떠요. 주인공이 답하는 동안 다른 사람은 잠깐 기다려요.' : '주인공을 한 명 골라 주세요.'}</p>
      </div>
      ${
        useCode
          ? ''
          : `<div class="opt-group">
              <span class="label">질문 묶음</span>
              <div class="chips">${packs.map((p) => `<button type="button" class="chip" data-act="opt" data-k="pack" data-v="${p.id}" aria-pressed="${o.pack === p.id}">${esc(p.label)}</button>`).join('')}</div>
              ${pack ? `<p class="opt-hint">${esc(pack.hint)}</p>` : ''}
            </div>
            <div class="opt-group">
              <span class="label">질문 수</span>
              <div class="seg">${counts.map((c) => `<button type="button" data-act="opt" data-k="count" data-v="${c}" aria-pressed="${Number(o.count) === c}">${c}개</button>`).join('')}</div>
            </div>`
      }
      ${
        m.prep === false
          ? ''
          : `<div class="opt-group">
              <label class="label" for="star-code">미리 준비한 질문 코드 (선택)</label>
              <input id="star-code" class="input" data-act="optin" data-k="code" maxlength="6" placeholder="예: K7M2QX" value="${esc(o.code)}" autocomplete="off" autocapitalize="characters" spellcheck="false">
              <p class="opt-hint">예약 후 <a href="${esc(base)}/star" target="_blank" rel="noopener">주인공 퀴즈 준비</a>에서 질문을 골라 두었다면 코드를 넣으세요. 코드를 넣으면 준비한 질문으로만 해요.</p>
            </div>`
      }
      ${
        useCode
          ? ''
          : `<div class="opt-group">
              <label class="label" for="star-custom">우리끼리 질문 (선택)</label>
              <textarea id="star-custom" class="input" data-act="optin" data-k="custom" rows="3" maxlength="600" placeholder="한 줄에 하나씩. 예: 민지가 제일 아끼는 물건은?&#10;예: 민지의 최애 가수는? / 아이유 / 뉴진스 / 성시경">${esc(o.customText)}</textarea>
              <p class="opt-hint">최대 ${m.maxCustom || 5}개. 질문만 쓰면 주관식, ‘질문 / 보기 / 보기’처럼 쓰면 객관식이에요.</p>
            </div>`
      }
      <p class="opt-hint">2명부터 할 수 있어요. 10명 이상이면 질문을 8개로 줄여요.</p>`;
  },

  setOpt(o, k, v) {
    if (k === 'count') o.count = Number(v);
    else if (k === 'custom') o.customText = String(v || '').slice(0, 600);
    else if (k === 'code') {
      o.code = String(v || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6);
      return o.code;
    } else if (k === 'star') o.star = o.star === v ? '' : v;
    else o[k] = v;
    return undefined;
  },

  startMsg(o) {
    if (!o.star) return { err: '오늘의 주인공을 골라 주세요.' };
    if (o.code && !/^[A-Z0-9]{6}$/.test(o.code)) return { err: '준비한 질문 코드 6자리를 다시 확인해 주세요.' };
    const lines = String(o.customText || '')
      .split(/\r?\n/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (!o.code) {
      for (let i = 0; i < lines.length; i++) {
        const bad = checkStarLine(lines[i]);
        if (bad) return { err: `우리끼리 질문 ${i + 1}번째 줄: ${bad}` };
      }
      if (lines.length > 5) return { err: '우리끼리 질문은 5개까지 넣을 수 있어요.' };
    }
    return { t: 'start', game: 'star', opts: { star: o.star, pack: o.pack, count: o.count, code: o.code, custom: o.code ? [] : lines } };
  },

  key(g) {
    return `${g.phase}:${g.i}`;
  },

  ticks(g) {
    return g.phase === 'q';
  },

  // ── TV ──
  tv(g, S, ctx) {
    const st = who(S, g.star);
    if (g.phase === 'prep') {
      const p = g.prep || { n: g.n, done: 0 };
      return `
        <section class="sp">
          <div class="sp-star">
            <div class="sp-av">${crownSVG()}${avatarSVG(st.av)}</div>
            <p class="sp-lbl">오늘의 주인공</p>
            <h1>${esc(st.nick)}</h1>
          </div>
          <div class="sp-main">
            <p class="eyebrow">G04 · ${esc(g.packLabel)}</p>
            <h2 class="display">주인공 퀴즈</h2>
            <div class="sp-wait"><span class="dots"><i></i><i></i><i></i></span><b>주인공이 몰래 답을 고르는 중이에요</b></div>
            <div class="sp-prog"><div class="bar"><i style="width:${p.n ? Math.round((p.done / p.n) * 100) : 0}%"></i></div><span><b>${p.done}</b> / ${p.n}</span></div>
            <ul class="rules">${RULES.map((t, i) => `<li>${shapeSVG(i)}${esc(t)}</li>`).join('')}</ul>
            <div class="sp-friends"><span>같이 맞힐 친구 ${g.players.length}명</span>${dots(S, g.players, g.players)}</div>
          </div>
        </section>`;
    }

    if (g.phase === 'intro') {
      return `
        <section class="si">
          <div class="si-star">${crownSVG()}${avatarSVG(st.av)}<b>${esc(st.nick)}</b></div>
          <p class="si-mc">주인공은 이미 답을 골랐습니다.<br><em>여러분은 얼마나 알고 있을까요?</em></p>
          <p class="si-sub">질문 ${g.n}개 · 맞히면 100점</p>
          <div class="si-count" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
        </section>`;
    }

    if (g.phase === 'q' || (g.phase === 'reveal' && g.q.type === 'choice')) {
      const reveal = g.phase === 'reveal';
      const q = g.q;
      const r = reveal ? g.result : null;
      const opts = q.type === 'choice'
        ? `<ol class="qz-opts n${q.o.length}">${q.o
            .map((t, k) => {
              const cls = reveal ? (k === r.answer ? 'right' : 'dim') : '';
              return `<li class="qz-opt o${k} ${cls} ${t.length > 13 ? 'long' : ''}">${shapeSVG(k)}<span class="tx">${esc(t)}</span>${reveal ? `<span class="cnt">${r.dist[k]}명</span>` : ''}</li>`;
            })
            .join('')}</ol>`
        : '<div class="sq-text"><span class="pill hot">주관식</span><p>주인공이 뭐라고 적었을지 폰에 한 줄로 적어 주세요</p></div>';
      const meta = `<div class="qz-meta"><span class="qz-no">Q${g.i + 1}<small>/${g.n}</small></span><span class="pill">${esc(g.packLabel)}</span>${q.custom ? '<span class="pill">우리끼리 질문</span>' : ''}${
        g.lastQ ? '<span class="pill hot">마지막 질문</span>' : ''
      }${reveal ? `<div class="qz-tally">맞힌 친구 <b>${r.right.length}</b>명 / ${r.total}명</div>` : timerHTML(S, g.qTime, ctx)}</div>`;
      const foot = reveal
        ? `<div class="sq-mc"><p>${micSVG()}<b>${esc(st.nick)}님 한마디!</b> 왜 이 답을 골랐나요?</p></div>${board(S, g.top)}`
        : `<div class="qz-foot"><span class="tally">답한 친구 <b>${g.answered.length}</b> / ${g.players.length}</span>${dots(S, g.players, g.answered)}</div>`;
      return `
        <section class="qz sq ${reveal ? 'reveal' : ''}">
          ${meta}
          <div class="sq-head">${starChip(S, g)}<div class="qz-q ${q.text.length > 30 ? 'long' : ''}">${esc(q.text)}</div></div>
          ${opts}
          ${foot}
        </section>`;
    }

    if (g.phase === 'reveal') {
      const r = g.result;
      const list = r.guesses || [];
      const size = list.length > 10 ? 's' : list.length > 6 ? 'm' : '';
      const cards = list.length
        ? `<ul class="st-guesses ${size}">${list
            .map((x, j) => {
              const p = who(S, x.pid);
              const heart = r.heart === x.pid;
              return `<li class="${x.ok ? 'ok' : ''} ${heart ? 'heart' : ''}" data-k="${x.pid}" style="animation-delay:${(0.2 + j * 0.08).toFixed(2)}s"><div class="who">${avatarSVG(p.av)}<span>${esc(p.nick)}</span></div><p>${esc(x.v)}</p><div class="badges">${
                x.ok ? `<span class="b-ok">${checkSVG()}인정</span>` : ''
              }${heart ? `<span class="b-heart">${heartSVG()}감동</span>` : ''}</div></li>`;
            })
            .join('')}</ul>`
        : '<div class="wr-none">아무도 적지 않았어요</div>';
      const timer = S.deadline && g.rTime ? `<div class="br-time"><i data-deadline="${S.deadline}" data-total="${g.rTime}" data-kind="bar"></i></div>` : '';
      return `
        <section class="st ${r.judging ? 'judging' : ''}">
          <div class="qz-meta"><span class="qz-no">Q${g.i + 1}<small>/${g.n}</small></span><span class="pill hot">주관식</span>${
            r.judging ? '<span class="pill">주인공이 판정하는 중</span>' : `<div class="qz-tally">정답 인정 <b>${r.right.length}</b>명 / ${r.total}명</div>`
          }</div>
          <div class="st-top">${starChip(S, g, 'small')}<div class="st-q"><p class="q">${esc(g.q.text)}</p><p class="ans"><span>주인공의 답</span><b>${esc(r.answer)}</b></p></div></div>
          ${cards}
          ${
            r.judging
              ? `<div class="st-foot"><p>${esc(st.nick)}님이 정답으로 인정할 답과 감동한 답을 고르고 있어요</p>${timer}</div>`
              : `<div class="st-foot done">${board(S, g.top)}</div>`
          }
        </section>`;
    }

    if (g.phase === 'final') {
      const f = g.final || {};
      const list = f.best || [];
      const podium = [1, 0, 2]
        .map((idx) => {
          const r = list[idx];
          if (!r) return '';
          const p = who(S, r.pid);
          const place = idx + 1;
          return `<div class="step p${place}">${place === 1 ? crownSVG() : ''}${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${fmt(r.score)}점</span><div class="block">${r.rank}</div></div>`;
        })
        .join('');
      const rest = list
        .slice(3)
        .map((r) => {
          const p = who(S, r.pid);
          return `<li><span class="rk">${r.rank}</span>${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${fmt(r.score)}점</span></li>`;
        })
        .join('');
      return `
        <section class="sf">
          <div class="sf-star">${crownSVG()}${avatarSVG(st.av)}<p>오늘의 주인공</p><b>${esc(st.nick)}</b></div>
          <div class="sf-main">
            <p class="eyebrow">주인공을 가장 잘 아는 사람 · ${f.played || 0}문제</p>
            <h2 class="display">찐친 순위</h2>
            ${list.length ? `<div class="podium">${podium}</div>${rest ? `<ol class="final-rest">${rest}</ol>` : ''}<p class="sf-mc">오늘의 찐친 1위가 나왔습니다!</p>` : '<div class="bf-none"><b>맞힌 친구가 아직 없어요</b><p>다음 판에는 주인공을 조금 더 관찰해 봐요.</p></div>'}
          </div>
        </section>`;
    }
    return '';
  },

  sounds(prev, g) {
    const out = [];
    const changed = !prev || prev.id !== g.id || prev.phase !== g.phase || prev.i !== g.i;
    if (changed) {
      if (g.phase === 'prep' || g.phase === 'intro') out.push(['go', 0]);
      if (g.phase === 'q') out.push(['question', 0]);
      if (g.phase === 'reveal') {
        if (g.result && g.result.kind === 'choice') out.push(['drum', 0], ['reveal', 1000]);
        else out.push(['reveal', 0]);
      }
      if (g.phase === 'final') out.push(['drum', 0], ['fanfare', 1200]);
    } else if (g.phase === 'q' && prev && g.answered.length > prev.answered.length) {
      out.push(['answer', 0]);
    } else if (g.phase === 'reveal' && prev && prev.result && prev.result.judging && g.result && !g.result.judging) {
      out.push(['fanfare', 0]);
    }
    return out;
  },

  // ── 폰 ──
  phone(g, me, S, ctx) {
    me = me || {};
    const st = who(S, g.star);
    const isStar = !!me.isStar;
    const meta = (label) => `
      <div class="pq-meta">
        <span class="qno">${label}</span>
        <span class="tag">${esc(g.packLabel)}</span>
        ${isStar ? '<span class="tag hot">내가 주인공</span>' : ''}
        <span class="grow"></span>
        ${!isStar && me.inGame && me.score != null && g.phase !== 'prep' ? `<span class="num">${fmt(me.score || 0)}점${me.rank ? ` · ${me.rank}위` : ''}</span>` : ''}
      </div>`;

    if (g.phase === 'prep') {
      if (!isStar) {
        const p = g.prep || { n: g.n, done: 0 };
        return `
          <section class="pq">${meta('주인공 퀴즈')}
            <div class="pq-center">
              <div class="ps-wait">${crownSVG()}${avatarSVG(st.av)}</div>
              <h2>${esc(st.nick)}님이 몰래 답을 고르는 중이에요</h2>
              <p class="pq-big">${p.done}<small>/${p.n}</small></p>
              <p class="small">답이 모이면 TV에 첫 질문이 나와요. 주인공이라면 뭐라고 했을지 맞혀 보세요!</p>
            </div>
          </section>`;
      }
      const items = me.items || [];
      const sa = me.sa || {};
      const n = items.length;
      const firstOpen = items.findIndex((it) => !sa[it.k]);
      let k = typeof ctx.local.k === 'number' ? ctx.local.k : firstOpen === -1 ? n : firstOpen;
      if (k > n) k = n;
      const bar = `<div class="pq-bar"><i data-deadline="${S.deadline || ''}" data-total="${g.qTime}" data-kind="bar"></i></div>`;
      const dotRow = `<div class="ps-dots">${items
        .map((it) => {
          const a = sa[it.k];
          return `<button type="button" class="${a ? (a.skip ? 'skip' : 'done') : ''} ${it.k === k ? 'cur' : ''}" data-act="g:go" data-k="${it.k}" aria-label="${it.k + 1}번 질문">${it.k + 1}</button>`;
        })
        .join('')}</div>`;
      if (k >= n) {
        const answered = items.filter((it) => sa[it.k] && !sa[it.k].skip).length;
        return `
          <section class="pq">${meta('주인공 답하기')}${bar}${dotRow}
            <div class="ps-review">
              <h2>${answered ? '다 골랐어요!' : '아직 답한 질문이 없어요'}</h2>
              <ul>${items
                .map((it) => {
                  const a = sa[it.k];
                  const txt = !a ? '아직 안 골랐어요' : a.skip ? '건너뜀' : it.type === 'choice' ? it.o[a.v] : a.v;
                  return `<li><button type="button" data-act="g:go" data-k="${it.k}"><span>${esc(it.text)}</span><b class="${!a || a.skip ? 'muted' : ''}">${esc(txt)}</b></button></li>`;
                })
                .join('')}</ul>
            </div>
            <button type="button" class="btn primary lg block" data-act="g:sdone" ${answered ? '' : 'disabled'}>이대로 시작할게요</button>
            <p class="small center">시작하면 친구들 화면에 같은 질문이 나와요. 시간이 다 되면 안 고른 질문은 건너뛰어요.</p>
          </section>`;
      }
      const it = items[k];
      const a = sa[it.k];
      const body =
        it.type === 'choice'
          ? `<div class="ps-opts">${it.o
              .map(
                (t, j) =>
                  `<button type="button" class="ps-opt o${j}" data-act="g:sa" data-k="${it.k}" data-v="${j}" aria-pressed="${!!a && !a.skip && a.v === j}">${shapeSVG(j)}<span>${esc(t)}</span></button>`,
              )
              .join('')}</div>`
          : `<form class="ps-form" data-gform="sa-text" data-k="${it.k}">
               <input class="input" data-gin="t${it.k}" maxlength="20" enterkeyhint="done" placeholder="${esc(it.hint ? `예: ${it.hint}` : '한 줄로 적어 주세요')}" value="${esc(
                 ctx.local[`t${it.k}`] ?? (a && !a.skip ? a.v : ''),
               )}" autocomplete="off">
               <button type="submit" class="btn primary">이걸로 할게요</button>
             </form>`;
      return `
        <section class="pq">${meta(`주인공 답하기 ${k + 1}/${n}`)}${bar}${dotRow}
          <div class="ps-card"><p>${esc(it.text)}</p><small>${it.type === 'choice' ? '친구들 화면에도 이 질문이 나와요. 내 답을 골라 주세요.' : '주관식이에요. 친구들도 한 줄로 적어서 맞혀요.'}</small></div>
          ${body}
          <div class="ps-nav">
            <button type="button" class="btn sm" data-act="g:go" data-k="${k - 1}" ${k === 0 ? 'disabled' : ''}>이전</button>
            <button type="button" class="btn sm ghost" data-act="g:sa-skip" data-k="${it.k}">이 질문은 건너뛸게요</button>
          </div>
        </section>`;
    }

    if (g.phase === 'intro') {
      return `
        <section class="pq">${meta('주인공 퀴즈')}
          <div class="pq-center">
            <h2>${isStar ? '이제 친구들이 내 답을 맞혀요' : '주인공은 이미 답을 골랐어요'}</h2>
            <div class="pq-big" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
            <p>${isStar ? '정답이 공개되면 왜 그 답을 골랐는지 한마디 해 주세요.' : `질문 ${g.n}개 · 맞히면 100점`}</p>
          </div>
        </section>`;
    }

    const q = g.q || { type: 'choice', text: '', o: [] };
    const qbox = g.q ? `<div class="pw-q"><span>${q.type === 'text' ? '주관식' : '주인공이라면?'}</span><b>${esc(q.text)}</b></div>` : '';

    if (g.phase === 'q') {
      const bar = `<div class="pq-bar"><i data-deadline="${S.deadline || ''}" data-total="${g.qTime}" data-kind="bar"></i></div>`;
      if (isStar) {
        return `
          <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${bar}${qbox}
            <div class="pq-center">
              <h2>친구들이 맞히는 중이에요</h2>
              <div class="ps-mine"><span>내 답</span><b>${esc(me.mine || '')}</b></div>
              <p class="small">${g.answered.length}/${g.players.length}명 답함 · 공개되면 한마디 해 주세요</p>
            </div>
          </section>`;
      }
      if (!me.inGame) {
        return `<section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${qbox}<div class="pq-center"><h2>다음 질문부터 같이 해요</h2><p>지금 질문이 끝나면 바로 참여할 수 있어요.</p></div></section>`;
      }
      if (me.mine != null) {
        const mine = q.type === 'choice' ? q.o[me.mine] : me.mine;
        return `
          <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${bar}${qbox}
            <div class="pq-center">
              ${q.type === 'choice' ? `<div class="pq-chosen o${me.mine}">${shapeSVG(me.mine)}</div>` : ''}
              <h2>답을 냈어요</h2>
              <p>${esc(mine)}</p>
              <p class="small">${g.answered.length}/${g.players.length}명 답함 · 다 모이면 바로 공개해요</p>
            </div>
          </section>`;
      }
      if (q.type === 'choice') {
        return `
          <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${bar}${qbox}
            <div class="pads text n${q.o.length}">${q.o
              .map((t, k) => `<button type="button" class="pad o${k}" data-act="g:guess" data-v="${k}">${shapeSVG(k)}<span>${esc(t)}</span></button>`)
              .join('')}</div>
          </section>`;
      }
      return `
        <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${bar}${qbox}
          <form class="ps-form big" data-gform="guess-text">
            <input class="input" data-gin="g${g.i}" maxlength="20" enterkeyhint="send" placeholder="주인공이 뭐라고 적었을까요?" value="${esc(ctx.local[`g${g.i}`] || '')}" autocomplete="off">
            <button type="submit" class="btn primary lg">제출</button>
          </form>
          <p class="small center">20자까지. 비슷한 뜻이면 주인공이 정답으로 인정해 줄 수 있어요.</p>
        </section>`;
    }

    if (g.phase === 'reveal') {
      const r = g.result;
      const answer = q.type === 'choice' ? q.o[r.answer] : r.answer;
      if (isStar) {
        if (r.kind === 'text' && r.judging) {
          return `
            <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}
              <div class="ps-mine"><span>내 답</span><b>${esc(answer)}</b></div>
              <p class="pj-help">정답으로 인정할 답을 누르고, 마음을 울린 답 하나에 감동을 눌러 주세요</p>
              <ul class="pj-list">${(r.guesses || [])
                .map((x) => {
                  const p = who(S, x.pid);
                  return `<li><div class="who">${avatarSVG(p.av)}<span>${esc(p.nick)}</span></div><p>${esc(x.v)}</p><div class="acts"><button type="button" class="pj-ok" data-act="g:mark" data-p="${x.pid}" aria-pressed="${!!x.ok}">${checkSVG()}인정</button><button type="button" class="pj-heart" data-act="g:heart" data-p="${x.pid}" aria-pressed="${r.heart === x.pid}">${heartSVG()}감동</button></div></li>`;
                })
                .join('')}</ul>
              <button type="button" class="btn primary lg block" data-act="g:judged">판정 끝</button>
            </section>`;
        }
        const right = (r.right || []).map((pid) => who(S, pid));
        return `
          <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${qbox}
            <div class="pq-center">
              <div class="pw-mic pb-mic">${micSVG()}<span>한마디 해 주세요! 왜 ‘${esc(answer)}’였나요?</span></div>
              <p class="note">맞힌 친구 ${right.length}명 / ${r.total}명</p>
              ${right.length ? `<div class="pw-top">${right.slice(0, 8).map((p) => `<span>${avatarSVG(p.av)}<b>${esc(p.nick)}</b></span>`).join('')}</div>` : ''}
            </div>
          </section>`;
      }
      let box;
      if (r.kind === 'text' && r.judging) {
        box = `<div class="pq-res bad"><h2>판정 중</h2><p class="note">${esc(st.nick)}님이 답을 보고 있어요</p>${me.mine != null ? `<p class="gain">내 답: ${esc(me.mine)}</p>` : ''}</div>`;
      } else if (!me.inGame || me.mine == null) {
        box = `<div class="pq-res bad"><h2>정답 공개</h2><p class="gain">주인공의 답: ${esc(answer)}</p><p class="note">${me.inGame ? '이번 질문은 답하지 않았어요.' : '다음 질문부터 같이 해요.'}</p></div>`;
      } else if (me.res && (me.res.right || me.res.heart)) {
        const lines = [me.res.right ? (r.kind === 'text' ? '정답 인정! +100' : '맞혔어요! +100') : '', me.res.heart ? '감동했대요 +50' : ''].filter(Boolean);
        box = `<div class="pq-res good"><h2>${me.res.right ? '찐친 인정' : '감동!'}</h2>${lines.map((l) => `<p class="gain">${l}</p>`).join('')}<p class="note">주인공의 답: ${esc(answer)}</p></div>`;
      } else {
        box = `<div class="pq-res bad"><h2>아쉬워요</h2><p class="gain">주인공의 답: ${esc(answer)}</p><p class="note">내 답: ${esc(q.type === 'choice' ? q.o[me.mine] : me.mine)}</p></div>`;
      }
      return `
        <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${qbox}
          <div class="pq-center">${box}${
            me.inGame && me.rank ? `<div class="pq-score"><span>지금 <b>${fmt(me.score || 0)}점</b></span><span><b>${me.rank}</b>위 / ${g.players.length}명</span></div>` : ''
          }</div>
        </section>`;
    }

    if (g.phase === 'final') {
      const best = (g.final && g.final.best) || [];
      const first = best.filter((r) => r.rank === 1).map((r) => who(S, r.pid).nick);
      return `
        <section class="pq">${meta('마지막')}
          <div class="pq-center">
            <h2>찐친 순위 발표</h2>
            ${isStar ? (first.length ? `<p>나를 가장 잘 아는 친구는</p><div class="pq-big sm">${esc(first.join(', '))}</div>` : '') : me.inGame && me.rank ? `<div class="pq-big">${me.rank}위</div><p>${fmt(me.score || 0)}점</p>` : ''}
            <p class="small">${S.tvOn ? 'TV 화면을 봐 주세요!' : '잠시 뒤 결과가 나와요.'} 결과 화면에서 찐친 카드를 만들 수 있어요.</p>
          </div>
        </section>`;
    }
    return '';
  },

  nextLabel(g) {
    if (g.phase === 'prep') return '지금 시작하기';
    if (g.phase === 'intro') return '바로 시작';
    if (g.phase === 'q') return '바로 공개';
    if (g.phase === 'reveal') {
      if (g.result && g.result.judging) return '판정 마치기';
      return g.lastQ ? '최종 결과 보기' : '다음 질문';
    }
    if (g.phase === 'final') return '결과 화면으로';
    return '';
  },

  act(name, data, api) {
    const me = api.me || {};
    const g = api.game || {};
    const items = me.items || [];
    const nextOpen = (from) => {
      const sa = me.sa || {};
      const after = items.findIndex((it) => it.k > from && !sa[it.k]);
      if (after !== -1) return after;
      const any = items.findIndex((it) => !sa[it.k]);
      return any !== -1 ? any : items.length;
    };
    const setSa = (k, v) => {
      me.sa = Object.assign({}, me.sa || {}, { [k]: v });
      api.local.k = nextOpen(k);
      api.vibrate(12);
    };
    if (name === 'go') {
      api.local.k = Math.max(0, Math.min(items.length, Number(data.k)));
    } else if (name === 'sa') {
      const k = Number(data.k);
      const v = Number(data.v);
      if (api.send({ t: 'sa', k, v })) setSa(k, { v });
    } else if (name === 'sa-text') {
      const k = Number(data.k);
      const it = items.find((x) => x.k === k);
      const cur = me.sa && me.sa[k] && !me.sa[k].skip ? me.sa[k].v : '';
      const text = String(api.local[`t${k}`] ?? cur).trim();
      const bad = checkAnswerText(text);
      if (bad) return api.toast(bad);
      if (it && api.send({ t: 'sa', k, v: text })) setSa(k, { v: text });
    } else if (name === 'sa-skip') {
      const k = Number(data.k);
      if (api.send({ t: 'sa', k, skip: true })) setSa(k, { skip: true });
    } else if (name === 'sdone') {
      api.send({ t: 'sdone' });
    } else if (name === 'guess') {
      if (me.mine != null) return;
      const v = Number(data.v);
      if (api.send({ t: 'guess', v })) {
        me.mine = v;
        api.vibrate(15);
      }
    } else if (name === 'guess-text') {
      if (me.mine != null) return;
      const text = String(api.local[`g${g.i}`] || '').trim();
      const bad = checkAnswerText(text);
      if (bad) return api.toast(bad);
      if (api.send({ t: 'guess', v: text })) {
        me.mine = text;
        api.vibrate(15);
      }
    } else if (name === 'mark' || name === 'heart') {
      const pid = data.p;
      if (!api.send({ t: name, pid })) return;
      const r = g.result || {};
      if (name === 'mark') (r.guesses || []).forEach((x) => x.pid === pid && (x.ok = !x.ok));
      else r.heart = r.heart === pid ? null : pid;
    } else if (name === 'judged') {
      api.send({ t: 'judged' });
    }
  },

  haptics(prevG, g, prevMe, me) {
    if (!g || !me) return null;
    if (g.phase === 'prep' && (!prevG || prevG.phase !== 'prep') && me.isStar) return [40, 60, 40];
    if (g.phase === 'reveal' && me.res && (!prevMe || !prevMe.res)) return me.res.right || me.res.heart ? [25, 50, 25] : [140];
    return null;
  },

  // ── 결과 화면 ──
  tvResult(L) {
    const sum = L.summary || {};
    const nick = sum.star ? sum.star.nick : '주인공';
    return { title: '찐친 순위', note: `주인공 ${nick}님을 가장 잘 아는 친구 순위예요. ${nick}님은 참여 3P를 받아요.` };
  },

  myResult(L, pid, mine) {
    const sum = L.summary || {};
    if (sum.star && sum.star.pid === pid) {
      const first = L.ranking.filter((r) => r.rank === 1).map((r) => r.nick);
      return `<div class="rank sm">오늘의 주인공</div><p class="lead">${first.length ? `나를 가장 잘 아는 친구 ${esc(first.join(', '))}님` : '친구들이 내 답을 맞혀 봤어요'} · 친구 ${L.ranking.length}명</p>`;
    }
    if (mine && mine.rank === 1) return `<div class="rank sm">오늘의 찐친</div><p class="lead">${fmt(mine.score)}점 · ${esc(sum.star ? sum.star.nick : '주인공')}님을 가장 잘 알아요</p>`;
    return null;
  },

  resultHTML(L) {
    const sum = L.summary || {};
    return `<section class="sec"><h2>${esc(sum.star ? sum.star.nick : '주인공')}님의 답</h2><ul class="pr-list">${(sum.recap || [])
      .map(
        (r) =>
          `<li><p>${esc(r.text)}</p><b>${esc(r.answer)}</b><span>맞힌 친구 ${r.right}/${r.total}명${r.heart ? ` · 감동 ${esc(r.heart.nick)}님 “${esc(r.heart.v)}”` : ''}</span></li>`,
      )
      .join('')}</ul></section>`;
  },

  cards(L) {
    const sum = L.summary || {};
    const nick = sum.star ? sum.star.nick : '주인공';
    return [
      { id: 'jjin', label: '찐친 순위 카드 만들기' },
      { id: 'about', label: `${nick} 사용 설명서 카드 만들기` },
    ];
  },

  makeCard(id, L, S, pid) {
    const sum = L.summary || {};
    const ended = L.ended || Date.now();
    if (id === 'jjin') return makeStarCard({ star: sum.star, rows: L.ranking, label: S.label, ended, summary: this.summaryText(sum), meId: pid });
    if (id === 'about') return makeStarAboutCard({ star: sum.star, items: sum.recap || [], label: S.label, ended });
    return null;
  },
};
