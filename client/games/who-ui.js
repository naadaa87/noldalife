// G02 우리 중에 누가? — TV·폰 화면, 방장 설정, 결과 카드
import { esc, fmt, avatarSVG, shapeSVG, crownSVG } from '../common.js';
import { checkCustomLine } from '../../src/games/who-check.js';
import { makeRecapCard, makeAwardsCard, makeCertificate } from '../card.js';

function who(S, pid) {
  return S.players.find((p) => p.pid === pid) || { pid, nick: '나간 사람', av: 0, on: false };
}

function names(S, pids) {
  return pids.map((pid) => who(S, pid).nick).join(', ');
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

// 결과 멘트(TV·폰 공통)
function mcLine(S, r) {
  const top = names(S, r.top);
  switch (r.mc) {
    case 'none':
      return '아무도 고르지 않았어요. 다음 질문으로 갈게요.';
    case 'tie':
      return `공동 1등이 나왔어요. ${top}님 모두 한마디씩!`;
    case 'streak':
      return `${top}님 벌써 ${r.streak}번 연속 1등! 다음 질문은 새 얼굴이 나올까요?`;
    case 'landslide':
      return `거의 만장일치네요. ${top}님, 소감 한마디 부탁해요!`;
    default:
      return `1등 ${top}님, 한마디 부탁해요!`;
  }
}

// 상장 문구(‘…해 주었기에’)를 화면용 문장으로
function sentence(reason) {
  return String(reason || '')
    .replace(/이기에$/, '이에요')
    .replace(/기에$/, '어요');
}

function splitAward(title) {
  const m = /^올해의\s+(.*)$/.exec(title || '');
  return m ? { pre: '올해의', main: m[1] } : { pre: '', main: title || '' };
}

const RULES = {
  vote: [
    '질문마다 우리 중 한 명을 골라요. 나를 골라도 돼요',
    '이어서 누가 1등 할지 한 번 더 예측해요',
    'TV에는 표 수만 나오고, 누가 누구를 골랐는지는 안 나와요',
    '1등 예측을 맞히면 100점',
  ],
  awards: [
    '부문마다 상을 받을 사람을 한 명씩 골라요',
    '투표가 끝나면 시상식처럼 한 부문씩 발표해요',
    '누가 누구를 골랐는지는 공개되지 않아요',
    '내가 고른 사람이 상을 받으면 100점',
  ],
};

export const whoUI = {
  id: 'who',

  defaults() {
    return { mode: 'vote', pack: 'mix', count: 8, customText: '' };
  },

  summaryText(sum) {
    if (!sum) return '';
    if (sum.mode === 'awards') return `연말 시상식 · 부문 ${sum.played}개`;
    return `${sum.packLabel} · ${sum.played}문제`;
  },

  rankTitle(L) {
    return L.summary && L.summary.mode === 'awards' ? '안목 점수 순위' : '1등 예측 순위';
  },

  // ── 방장 설정 ──
  optionsHTML(o, meta) {
    const m = meta.opts || {};
    const modes = m.modes || [];
    const packs = m.packs || [];
    const counts = m.counts || [5, 8, 12];
    const awards = o.mode === 'awards';
    const mode = modes.find((x) => x.id === o.mode);
    const pack = packs.find((x) => x.id === o.pack);
    return `
      <div class="opt-group">
        <span class="label">방식</span>
        <div class="seg">${modes.map((x) => `<button type="button" data-act="opt" data-k="mode" data-v="${x.id}" aria-pressed="${o.mode === x.id}">${esc(x.label)}</button>`).join('')}</div>
        ${mode ? `<p class="opt-hint">${esc(mode.hint)}</p>` : ''}
      </div>
      ${
        awards
          ? ''
          : `<div class="opt-group">
              <span class="label">질문 묶음</span>
              <div class="chips">${packs.map((p) => `<button type="button" class="chip" data-act="opt" data-k="pack" data-v="${p.id}" aria-pressed="${o.pack === p.id}">${esc(p.label)}</button>`).join('')}</div>
              ${pack ? `<p class="opt-hint">${esc(pack.hint)}</p>` : ''}
            </div>`
      }
      <div class="opt-group">
        <span class="label">${awards ? '부문 수' : '질문 수'}</span>
        <div class="seg">${counts.map((c) => `<button type="button" data-act="opt" data-k="count" data-v="${c}" aria-pressed="${Number(o.count) === c}">${c}${awards ? '개' : '문제'}</button>`).join('')}</div>
        ${awards ? '<p class="opt-hint">마지막 부문은 늘 ‘올해의 대상’이에요.</p>' : ''}
      </div>
      <div class="opt-group">
        <label class="label" for="who-custom">${awards ? '우리끼리 부문 (선택)' : '우리끼리 질문 (선택)'}</label>
        <textarea id="who-custom" class="input" data-act="optin" data-k="custom" rows="3" maxlength="800" placeholder="${
          awards ? '한 줄에 하나씩. 예: 지각대장' : '한 줄에 하나씩. 예: 노래방에서 마이크를 제일 오래 잡을 사람은?'
        }">${esc(o.customText)}</textarea>
        <p class="opt-hint">최대 ${m.maxCustom || 10}개, 한 줄에 ${awards ? 20 : 60}자까지. 먼저 쓴 것부터 들어가고 남는 자리는 준비된 ${awards ? '부문' : '질문'}으로 채워요.</p>
      </div>
      <p class="opt-hint">3명부터 할 수 있고, 4명 이상이면 더 재밌어요.</p>`;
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
      const bad = checkCustomLine(lines[i], o.mode);
      if (bad) return { err: `우리끼리 ${o.mode === 'awards' ? '부문' : '질문'} ${i + 1}번째 줄: ${bad}` };
    }
    if (lines.length > 10) return { err: '우리끼리 항목은 10개까지 넣을 수 있어요.' };
    return { t: 'start', game: 'who', opts: { mode: o.mode, pack: o.pack, count: o.count, custom: lines } };
  },

  key(g) {
    if (g.phase === 'award') return `award:${g.award ? g.award.k : 0}`;
    return `${g.phase}:${g.i}`;
  },

  // 남은 5초 째깍 소리를 낼 단계
  ticks(g) {
    return g.phase === 'vote' || g.phase === 'ballot';
  },

  // ── TV ──
  tv(g, S, ctx) {
    const awards = g.mode === 'awards';
    if (g.phase === 'intro') {
      return `
        <section class="qz-intro wi">
          <div>
            <p class="eyebrow">G02 · ${awards ? '연말 시상식' : esc(g.packLabel)}</p>
            <h1>${awards ? '올해의 시상식' : '우리 중에 누가?'}</h1>
            <p class="sub">${awards ? `부문 ${g.n}개 · 투표 후 한 부문씩 발표` : `${esc(g.packLabel)} · ${g.n}문제`}</p>
            <ul class="rules">${RULES[awards ? 'awards' : 'vote'].map((t, i) => `<li>${shapeSVG(i)}${t}</li>`).join('')}</ul>
          </div>
          <div class="qz-count" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
        </section>`;
    }

    if (g.phase === 'vote') {
      return `
        <section class="wv">
          <div class="qz-meta"><span class="qz-no">Q${g.i + 1}<small>/${g.n}</small></span><span class="pill">${esc(g.packLabel)}</span>${
            g.q.custom ? '<span class="pill">우리끼리 질문</span>' : ''
          }${g.lastQ ? '<span class="pill hot">마지막 질문</span>' : ''}${timerHTML(S, g, ctx)}</div>
          <div class="wv-q"><span class="wv-pre">우리 중에</span><h2 class="${g.q.text.length > 26 ? 'long' : ''}">${esc(g.q.text)}</h2><p>폰에서 한 명을 고르고, 누가 1등 할지도 예측해 주세요</p></div>
          <div class="qz-foot"><span class="tally">투표를 마친 사람 <b>${g.done.length}</b> / ${g.players.length}</span>${dots(S, g.players, g.done)}</div>
        </section>`;
    }

    if (g.phase === 'reveal') {
      const r = g.result;
      const maxRank = g.players.length <= 5 ? 2 : 3;
      const order = maxRank === 3 ? [2, 1, 3] : [2, 1];
      const steps = order
        .map((rank) => {
          const people = r.shown.filter((x) => x.rank === rank);
          if (!people.length) return `<div class="wr-step s${rank} empty"><div class="block">${rank}</div></div>`;
          const many = people.length > 2 ? 'many' : '';
          return `<div class="wr-step s${rank} ${many}">
              <div class="wr-who">${people.map((x) => `<div class="wr-p">${rank === 1 ? crownSVG() : ''}${avatarSVG(who(S, x.pid).av)}<span>${esc(who(S, x.pid).nick)}</span></div>`).join('')}</div>
              <p class="wr-n">${people[0].n}표</p>
              <div class="block">${rank}</div>
            </div>`;
        })
        .join('');
      return `
        <section class="wr">
          <div class="wr-top"><span class="qz-no">Q${g.i + 1}<small>/${g.n}</small></span><p class="wr-q"><span>우리 중에</span> ${esc(g.q.text)}</p></div>
          ${r.total ? `<div class="wr-stage">${steps}</div>` : '<div class="wr-none">아무도 고르지 않았어요</div>'}
          <div class="wr-mc"><p>${esc(mcLine(S, r))}</p>${r.guessers ? `<span class="pill">1등 예측 성공 ${r.right}명</span>` : ''}</div>
        </section>`;
    }

    if (g.phase === 'ballot') {
      return `
        <section class="wb">
          <div class="qz-meta"><h2 class="wb-title">시상식 투표 중</h2>${timerHTML(S, g, ctx)}</div>
          <p class="wb-sub">폰에서 부문마다 상을 받을 사람을 한 명씩 골라 주세요. 누가 누구를 골랐는지는 공개되지 않아요.</p>
          <ol class="wb-titles">${(g.titles || [])
            .map((t, k) => {
              const s = splitAward(t);
              return `<li class="${k === g.titles.length - 1 ? 'grand' : ''}"><b>${k + 1}</b><span>${esc(s.main)}</span></li>`;
            })
            .join('')}</ol>
          <div class="qz-foot"><span class="tally">투표를 마친 사람 <b>${g.done.length}</b> / ${g.players.length}</span>${dots(S, g.players, g.done)}</div>
        </section>`;
    }

    if (g.phase === 'award') {
      const a = g.award;
      const s = splitAward(a.title);
      const winners = a.winners.map((pid) => who(S, pid));
      return `
        <section class="wa ${a.grand ? 'grand' : ''}">
          <div class="wa-top"><span class="pill">${a.k + 1} / ${g.n}</span>${a.grand ? '<span class="pill hot">마지막 부문</span>' : ''}</div>
          <div class="wa-card">
            <p class="wa-pre">${esc(s.pre)}</p>
            <h2>${esc(s.main)}</h2>
            ${
              a.total
                ? `<div class="wa-drum">두구두구…</div>
                   <div class="wa-win">
                     <div class="wa-people ${winners.length > 2 ? 'many' : ''}">${winners.map((p) => `<div class="wa-p">${avatarSVG(p.av)}<span>${esc(p.nick)}</span></div>`).join('')}</div>
                     <p class="wa-votes">${winners.length > 1 ? '공동 수상 · ' : ''}${a.total}표 중 ${a.n}표</p>
                     <p class="wa-reason">${esc(sentence(a.reason))}</p>
                   </div>`
                : '<div class="wa-none">아무도 고르지 않은 부문이에요</div>'
            }
          </div>
        </section>`;
    }

    if (g.phase === 'final') {
      const f = g.final || {};
      const best = (f.best || [])
        .map((r) => {
          const p = who(S, r.pid);
          return `<li class="rank-row r${r.rank}"><span class="rk">${r.rank}</span>${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${fmt(r.score)}점</span></li>`;
        })
        .join('');
      if (awards) {
        const list = (f.awards || [])
          .map((a) => {
            const s = splitAward(a.title);
            return `<li class="${a.grand ? 'grand' : ''}"><p>${esc(s.main)}</p>${
              a.winners.length
                ? `<div class="wt-w">${a.winners
                    .slice(0, 3)
                    .map((w) => avatarSVG(w.av))
                    .join('')}<b>${esc(a.winners.map((w) => w.nick).join(', '))}</b></div>`
                : '<div class="wt-w none">수상자 없음</div>'
            }</li>`;
          })
          .join('');
        return `
          <section class="wt">
            <h2 class="display">올해의 시상식 결과</h2>
            <ol class="wt-grid">${list}</ol>
            <div class="wt-best"><span>안목왕</span><ol>${best}</ol></div>
          </section>`;
      }
      const recap = (f.recap || [])
        .map(
          (it, k) =>
            `<li><span class="no">${k + 1}</span><p>${esc(it.text)}</p><div class="w">${
              it.winners.length
                ? `${it.winners
                    .slice(0, 3)
                    .map((w) => avatarSVG(w.av))
                    .join('')}<b>${esc(it.winners.map((w) => w.nick).join(', '))}</b><em>${it.n}표</em>`
                : '<em>-</em>'
            }</div></li>`,
        )
        .join('');
      return `
        <section class="wf">
          <div class="wf-main"><h2 class="display">오늘의 우리</h2><ol class="wf-recap ${(f.recap || []).length > 8 ? 'dense' : ''}">${recap}</ol></div>
          <aside class="res-today wf-best"><h3>1등 예측왕</h3><p class="sub">1등을 맞힐 때마다 100점</p><ol>${best}</ol></aside>
        </section>`;
    }
    return '';
  },

  sounds(prev, g) {
    const out = [];
    const changed = !prev || prev.phase !== g.phase || prev.i !== g.i || (g.award && (!prev.award || prev.award.k !== g.award.k));
    if (changed) {
      if (g.phase === 'intro') out.push(['go', 0]);
      if (g.phase === 'vote') out.push(['question', 0]);
      if (g.phase === 'ballot') out.push(['go', 0]);
      if (g.phase === 'reveal') {
        if (g.result && g.result.total) out.push(['drum', 0], ['reveal', 3000]);
      }
      if (g.phase === 'award' && g.award && g.award.total) out.push(['drum', 0], ['fanfare', 2500]);
      if (g.phase === 'final') out.push(['fanfare', 300]);
    } else if ((g.phase === 'vote' || g.phase === 'ballot') && prev && g.done.length > prev.done.length) {
      out.push(['answer', 0]);
    }
    return out;
  },

  // ── 폰 ──
  phone(g, me, S, ctx) {
    me = me || {};
    const textMode = !S.tvOn;
    const awards = g.mode === 'awards';
    const meta = (label) => `
      <div class="pq-meta">
        <span class="qno">${label}</span>
        <span class="tag">${awards ? '연말 시상식' : esc(g.packLabel)}</span>
        <span class="grow"></span>
        ${me.inGame ? `<span class="num">${fmt(me.score || 0)}점${me.rank ? ` · ${me.rank}위` : ''}</span>` : ''}
      </div>`;

    if (g.phase === 'intro') {
      return `
        <section class="pq">${meta(awards ? '시상식' : '우리 중에 누가?')}
          <div class="pq-center">
            <h2>${awards ? '곧 시상식 투표를 시작해요' : '곧 첫 질문이 나와요'}</h2>
            <div class="pq-big" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
            <ul class="pw-rules">${RULES[awards ? 'awards' : 'vote'].map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
          </div>
        </section>`;
    }

    const grid = (act, selected, extra = '') =>
      `<div class="pw-grid">${g.players
        .map((pid) => {
          const p = who(S, pid);
          return `<button type="button" class="pw-pick" data-act="g:${act}" data-v="${pid}" ${extra} aria-pressed="${selected === pid}">${avatarSVG(p.av)}<span>${esc(p.nick)}</span>${
            pid === ctx.pid ? '<em>나</em>' : ''
          }</button>`;
        })
        .join('')}</div>`;

    if (g.phase === 'vote') {
      const bar = `<div class="pq-bar"><i data-deadline="${S.deadline || ''}" data-total="${g.qTime}" data-kind="bar"></i></div>`;
      const qbox = `<div class="pw-q"><span>우리 중에</span><b>${esc(g.q.text)}</b></div>`;
      if (!me.inGame) {
        return `<section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${qbox}<div class="pq-center"><h2>다음 질문부터 같이 해요</h2><p>지금 질문이 끝나면 바로 참여할 수 있어요.</p></div></section>`;
      }
      if (!me.v) {
        return `<section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${bar}${qbox}<p class="pw-ask">누가 제일 그럴 것 같나요?</p>${grid('vote', null)}</section>`;
      }
      if (!me.g) {
        return `<section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${bar}${qbox}<p class="pw-ask">그럼 1등은 누가 될까요? <small>맞히면 100점</small></p>${grid('guess', null)}<p class="small pw-mine">내가 고른 사람: <b>${esc(
          who(S, me.v).nick,
        )}</b></p></section>`;
      }
      return `
        <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}${bar}${qbox}
          <div class="pq-center">
            <h2>투표를 마쳤어요</h2>
            <div class="pw-chosen"><span>내가 고른 사람 <b>${esc(who(S, me.v).nick)}</b></span><span>1등 예측 <b>${esc(who(S, me.g).nick)}</b></span></div>
            <p class="small">${g.done.length}/${g.players.length}명 투표 완료 · 다 모이면 바로 공개해요</p>
          </div>
        </section>`;
    }

    if (g.phase === 'reveal') {
      const r = g.result;
      const topPeople = r.top.map((pid) => who(S, pid));
      const iWon = r.top.includes(ctx.pid);
      let res;
      if (!me.inGame) res = '<p class="gain">다음 질문부터 같이 해요</p>';
      else if (me.right) res = '<p class="gain">1등 예측 성공! +100점</p>';
      else if (me.g) res = `<p class="gain">예측은 빗나갔어요</p><p class="note">내 예측: ${esc(who(S, me.g).nick)}</p>`;
      else res = '<p class="gain">1등 예측을 고르지 않았어요</p>';
      const list = textMode
        ? `<ol class="pw-ranks">${r.shown
            .slice()
            .reverse()
            .map((x, k) => `<li style="animation-delay:${0.5 + k * 1.1}s"><b>${x.rank}위</b>${avatarSVG(who(S, x.pid).av)}<span>${esc(who(S, x.pid).nick)}</span><em>${x.n}표</em></li>`)
            .join('')}</ol>`
        : '';
      return `
        <section class="pq">${meta(`Q${g.i + 1}/${g.n}`)}
          <div class="pw-q small"><span>우리 중에</span><b>${esc(g.q.text)}</b></div>
          <div class="pq-center">
            ${textMode ? list : '<p class="pw-wait">TV를 봐 주세요! 순위를 공개하고 있어요</p>'}
            <div class="pw-late">
              ${
                r.total
                  ? `<div class="pq-res ${me.right ? 'good' : 'bad'}"><p class="note">1등</p><div class="pw-top">${topPeople
                      .map((p) => `<span>${avatarSVG(p.av)}<b>${esc(p.nick)}</b></span>`)
                      .join('')}</div>${res}</div>`
                  : `<div class="pq-res bad"><h2>아무도 안 골랐어요</h2></div>`
              }
              ${iWon ? '<div class="pw-mic">1등 소감 한마디 부탁해요!</div>' : ''}
              ${me.got ? `<p class="small">나를 고른 사람 ${me.got}명</p>` : ''}
            </div>
          </div>
        </section>`;
    }

    if (g.phase === 'ballot') {
      const titles = g.titles || [];
      const n = titles.length;
      const ballot = me.ballot || {};
      const firstOpen = titles.findIndex((_, k) => !ballot[k]);
      if (!me.inGame) {
        return `<section class="pq">${meta('시상식 투표')}<div class="pq-center"><h2>시상식을 기다려 주세요</h2><p>이번 시상식은 구경만 할 수 있어요.</p></div></section>`;
      }
      let k = typeof ctx.local.k === 'number' ? ctx.local.k : firstOpen === -1 ? n : firstOpen;
      if (k > n) k = n;
      const doneAll = firstOpen === -1;
      if (k >= n && doneAll) {
        return `
          <section class="pq">${meta('시상식 투표')}
            <div class="pq-center">
              <h2>투표를 마쳤어요</h2>
              <p class="small">${g.done.length}/${g.players.length}명 완료 · 다 모이면 시상식을 시작해요</p>
            </div>
            <ul class="pw-ballot">${titles
              .map((t, j) => `<li><span>${esc(splitAward(t).main)}</span><b>${esc(who(S, ballot[j]).nick)}</b><button type="button" class="btn sm ghost" data-act="g:step" data-v="${j}">고치기</button></li>`)
              .join('')}</ul>
          </section>`;
      }
      if (k >= n) k = firstOpen;
      const s = splitAward(titles[k]);
      return `
        <section class="pq">${meta(`부문 ${k + 1}/${n}`)}
          <div class="pq-bar"><i data-deadline="${S.deadline || ''}" data-total="${g.qTime}" data-kind="bar"></i></div>
          <div class="pw-q award"><span>${esc(s.pre)}</span><b>${esc(s.main)}</b></div>
          <p class="pw-ask">이 상을 받을 사람은?</p>
          ${grid('ballot', ballot[k] || null, `data-i="${k}"`)}
          <div class="pw-nav">
            <button type="button" class="btn sm" data-act="g:step" data-v="${k - 1}" ${k === 0 ? 'disabled' : ''}>이전 부문</button>
            <span class="small">${titles.filter((_, j) => ballot[j]).length}/${n} 완료</span>
            <button type="button" class="btn sm" data-act="g:step" data-v="${doneAll ? n : k + 1}" ${!ballot[k] ? 'disabled' : ''}>${doneAll ? '다 골랐어요' : '다음 부문'}</button>
          </div>
        </section>`;
    }

    if (g.phase === 'award') {
      const a = g.award;
      const s = splitAward(a.title);
      const mine = me.award || {};
      const winners = a.winners.map((pid) => who(S, pid));
      let line = '';
      if (mine.voted) line = mine.hit ? '내가 고른 사람이 받았어요! +100점' : `내가 고른 사람: ${esc(who(S, mine.voted).nick)}`;
      else if (me.inGame) line = '이 부문은 고르지 않았어요';
      return `
        <section class="pq">${meta(`부문 ${a.k + 1}/${g.n}`)}
          <div class="pw-q award ${a.grand ? 'grand' : ''}"><span>${esc(s.pre)}</span><b>${esc(s.main)}</b></div>
          <div class="pq-center">
            ${
              a.total
                ? `<p class="pw-drum">두구두구…</p>
                   <div class="pw-late award">
                     <div class="pq-res ${mine.won || mine.hit ? 'good' : 'bad'}"><p class="note">${winners.length > 1 ? '공동 수상' : '수상'}</p><div class="pw-top">${winners
                       .map((p) => `<span>${avatarSVG(p.av)}<b>${esc(p.nick)}</b></span>`)
                       .join('')}</div><p class="note">${a.total}표 중 ${a.n}표</p></div>
                     ${mine.won ? '<div class="pw-mic">수상을 축하해요! 소감 한마디 부탁해요</div>' : ''}
                     ${line ? `<p class="small">${line}</p>` : ''}
                   </div>`
                : '<div class="pq-res bad"><h2>수상자 없음</h2><p class="note">아무도 고르지 않은 부문이에요</p></div>'
            }
          </div>
        </section>`;
    }

    if (g.phase === 'final') {
      const wins = me.wins || [];
      return `
        <section class="pq">${meta(awards ? '시상식 끝' : '마지막')}
          <div class="pq-center">
            <h2>${awards ? '시상식이 끝났어요' : '1등 예측왕 발표'}</h2>
            ${me.inGame && me.rank ? `<div class="pq-big">${me.rank}위</div><p>${fmt(me.score || 0)}점</p>` : ''}
            ${awards && wins.length ? `<div class="pw-wins"><p class="note">내가 받은 상</p>${wins.map((t) => `<b>${esc(t)}</b>`).join('')}</div>` : ''}
            <p class="small">${textMode ? '잠시 뒤 결과가 나와요.' : 'TV 화면을 봐 주세요!'} 결과 화면에서 ${awards ? '상장과 시상식 카드' : '‘오늘의 우리’ 카드'}를 만들 수 있어요.</p>
          </div>
        </section>`;
    }
    return '';
  },

  // 폰 버튼 처리
  act(name, data, api) {
    const me = api.me || {};
    const g = api.game || {};
    if (name === 'vote' && !me.v) {
      if (api.send({ t: 'vote', v: data.v })) {
        me.v = data.v;
        api.vibrate(12);
      }
    } else if (name === 'guess' && me.v && !me.g) {
      if (api.send({ t: 'guess', g: data.v })) {
        me.g = data.v;
        api.vibrate(12);
      }
    } else if (name === 'ballot') {
      const k = Number(data.i);
      if (api.send({ t: 'ballot', i: k, v: data.v })) {
        me.ballot = Object.assign({}, me.ballot || {}, { [k]: data.v });
        const titles = g.titles || [];
        const next = titles.findIndex((_, j) => j > k && !me.ballot[j]);
        const anyOpen = titles.findIndex((_, j) => !me.ballot[j]);
        api.local.k = next !== -1 ? next : anyOpen !== -1 ? anyOpen : titles.length;
        api.vibrate(12);
      }
    } else if (name === 'step') {
      api.local.k = Math.max(0, Number(data.v));
    }
  },

  haptics() {
    return null;
  },

  // ── 결과 화면(폰) ──
  // 내 결과 칸: 시상식에서 상을 받았으면 순위보다 수상을 앞세운다
  myResult(L, pid, mine) {
    const sum = L.summary || {};
    if (sum.mode !== 'awards' || !mine) return null;
    const wins = (sum.awards || []).filter((a) => a.winners.some((w) => w.pid === pid));
    if (!wins.length) return null;
    const head = wins.length > 1 ? `${wins.length}관왕` : '수상';
    const names = wins.length > 1 ? `${wins[0].title} 외 ${wins.length - 1}개` : wins[0].title;
    return `<div class="rank">${head}</div><p class="lead">${esc(names)} · 안목 점수 ${fmt(mine.score)}점</p>`;
  },

  resultHTML(L, pid) {
    const sum = L.summary || {};
    if (sum.mode === 'awards') {
      const mine = (sum.awards || []).filter((a) => a.winners.some((w) => w.pid === pid));
      return `
        ${mine.length ? `<section class="sec pw-wins-sec"><h2>내가 받은 상</h2><ul class="pw-trophies">${mine.map((a) => `<li>${crownSVG()}<b>${esc(a.title)}</b><span>${a.total}표 중 ${a.n}표</span></li>`).join('')}</ul></section>` : ''}
        <section class="sec"><h2>시상식 결과</h2><ul class="pw-recap">${(sum.awards || [])
          .map(
            (a) =>
              `<li><p>${esc(a.title)}</p><div>${a.winners.length ? a.winners.map((w) => `${avatarSVG(w.av)}<b>${esc(w.nick)}</b>`).join('') : '<span class="muted">수상자 없음</span>'}</div></li>`,
          )
          .join('')}</ul></section>`;
    }
    return `
      <section class="sec"><h2>오늘의 우리</h2><ul class="pw-recap">${(sum.recap || [])
        .map(
          (it) =>
            `<li><p>우리 중에 ${esc(it.text)}</p><div>${it.winners.length ? it.winners.map((w) => `${avatarSVG(w.av)}<b>${esc(w.nick)}</b>`).join('') + `<em>${it.n}표</em>` : '<span class="muted">아무도 안 골랐어요</span>'}</div></li>`,
        )
        .join('')}</ul></section>`;
  },

  cards(L, pid) {
    const sum = L.summary || {};
    if (sum.mode === 'awards') {
      const list = [{ id: 'awards', label: '시상식 결과 카드 만들기' }];
      (sum.awards || []).forEach((a, k) => {
        if (a.winners.some((w) => w.pid === pid)) list.push({ id: `cert-${k}`, label: `상장 만들기 · ${a.title}` });
      });
      return list;
    }
    return [
      { id: 'recap', label: '‘오늘의 우리’ 카드 만들기' },
      { id: 'rank', label: '예측 순위 카드 만들기' },
    ];
  },

  makeCard(id, L, S, pid) {
    const sum = L.summary || {};
    const ended = L.ended || Date.now();
    if (id === 'recap') return makeRecapCard({ summary: `우리 중에 누가? · ${sum.packLabel} · ${sum.played}문제`, label: S.label, ended, items: sum.recap || [] });
    if (id === 'awards') return makeAwardsCard({ label: S.label, ended, awards: sum.awards || [] });
    const m = /^cert-(\d+)$/.exec(id);
    if (m) {
      const a = (sum.awards || [])[Number(m[1])];
      const w = a && a.winners.find((x) => x.pid === pid);
      if (a && w) return makeCertificate({ award: a.title, reason: a.reason, nick: w.nick, av: w.av, ended, label: S.label, n: a.n, total: a.total });
    }
    return null;
  },
};
