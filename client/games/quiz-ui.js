// G01 놀다 퀴즈쇼 — TV·폰 화면과 방장 설정
import { esc, fmt, avatarSVG, shapeSVG, SHAPE_NAMES, crownSVG, rankDelta } from '../common.js';

const MODE = { speed: '속도전', accuracy: '정확도' };
const CODE_RE = /^[A-Z0-9]{6}$/;

function who(S, pid) {
  return S.players.find((p) => p.pid === pid) || { pid, nick: '나간 사람', av: 0, on: false };
}

function scoreText(g, n) {
  return g.mode === 'accuracy' ? `${n}개` : `${fmt(n)}점`;
}

function secLeft(ctx, deadline) {
  return Math.ceil(ctx.left(deadline) / 1000);
}

function lastBadge(g, cls, short = false) {
  if (!g.lastQ) return '';
  if (short) return `<span class="${cls} hot">${g.mode === 'speed' ? '마지막 · 2배' : '마지막'}</span>`;
  return g.mode === 'speed' ? `<span class="${cls} hot">마지막 문제 · 점수 2배</span>` : `<span class="${cls} hot">마지막 문제</span>`;
}

export const quizUI = {
  id: 'quiz',

  defaults() {
    return { topic: 'mix', count: 10, mode: 'speed', code: '' };
  },

  // 결과 화면 윗줄에 붙는 요약
  summaryText(sum) {
    if (!sum) return '';
    const mode = MODE[sum.mode] || '';
    return `${sum.topicLabel} · ${sum.played}문제 · ${mode}`;
  },

  // ── 방장 설정(폰) ──
  optionsHTML(o, meta, base) {
    const topics = (meta.opts && meta.opts.topics) || [];
    const counts = (meta.opts && meta.opts.counts) || [5, 10, 15];
    const modes = (meta.opts && meta.opts.modes) || [];
    const custom = o.topic === 'custom';
    const mode = modes.find((m) => m.id === o.mode);
    return `
      <div class="opt-group">
        <span class="label">주제</span>
        <div class="chips">${topics
          .map((t) => `<button type="button" class="chip" data-act="opt" data-k="topic" data-v="${esc(t.id)}" aria-pressed="${o.topic === t.id}">${esc(t.label)}</button>`)
          .join('')}</div>
        ${o.topic === 'kids' ? '<p class="opt-hint">아이들도 풀 수 있는 쉬운 문제예요. 정확도 방식을 추천해요.</p>' : ''}
        ${o.topic === 'party' ? '<p class="opt-hint">파티와 모임 놀이에 관한 문제예요.</p>' : ''}
      </div>
      ${
        custom
          ? `<div class="opt-group">
              <label class="label" for="qz-code">우리끼리 퀴즈 코드</label>
              <input id="qz-code" class="input" data-act="optin" data-k="code" maxlength="6" placeholder="예: K7M2QX" value="${esc(o.code)}" autocomplete="off" autocapitalize="characters" spellcheck="false">
              <p class="opt-hint">퀴즈를 아직 안 만들었다면 <a href="${esc(base)}/make" target="_blank" rel="noopener">우리끼리 퀴즈 만들기</a>에서 3분이면 만들 수 있어요.</p>
            </div>`
          : `<div class="opt-group">
              <span class="label">문제 수</span>
              <div class="seg">${counts
                .map((c) => `<button type="button" data-act="opt" data-k="count" data-v="${c}" aria-pressed="${Number(o.count) === c}">${c}문제</button>`)
                .join('')}</div>
            </div>`
      }
      <div class="opt-group">
        <span class="label">방식</span>
        <div class="seg">${modes
          .map((m) => `<button type="button" data-act="opt" data-k="mode" data-v="${m.id}" aria-pressed="${o.mode === m.id}">${esc(m.label)}</button>`)
          .join('')}</div>
        ${mode ? `<p class="opt-hint">${esc(mode.hint)}</p>` : ''}
      </div>`;
  },

  setOpt(o, k, v) {
    if (k === 'count') o.count = Number(v);
    else if (k === 'code') {
      o.code = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
      return o.code;
    } else o[k] = v;
    return undefined;
  },

  startMsg(o) {
    if (o.topic === 'custom' && !CODE_RE.test(o.code)) return { err: '우리끼리 퀴즈 코드 6자리를 넣어 주세요.' };
    return { t: 'start', game: 'quiz', opts: { topic: o.topic, count: o.count, mode: o.mode, code: o.topic === 'custom' ? o.code : '' } };
  },

  // 장면이 바뀌는 기준(바뀌면 등장 애니메이션)
  key(g) {
    return `${g.phase}:${g.i}`;
  },

  // 남은 5초 째깍 소리를 낼 단계
  ticks(g) {
    return g.phase === 'q';
  },

  // ── TV ──
  tv(g, S, ctx) {
    if (g.phase === 'intro') {
      const speed = g.mode === 'speed';
      return `
        <section class="qz-intro">
          <div>
            <p class="eyebrow">G01 · ${esc(g.topicLabel)}</p>
            <h1>놀다 퀴즈쇼</h1>
            <p class="sub">${esc(g.topicLabel)} · ${g.n}문제 · ${MODE[g.mode]}</p>
            <ul class="rules">
              <li>${shapeSVG(0)}TV의 색과 도형을 보고 폰에서 같은 버튼을 누르세요</li>
              <li>${shapeSVG(1)}${speed ? '빨리 맞힐수록 점수가 커져요' : '맞힌 개수로 순위를 정해요'}</li>
              <li>${shapeSVG(2)}${speed ? '세 문제 연속으로 맞히면 보너스가 붙어요' : '맞힌 개수가 같으면 더 빨리 맞힌 사람이 앞서요'}</li>
              <li>${shapeSVG(3)}${speed ? '마지막 문제는 점수 2배' : '한 번 고른 답은 바꿀 수 없어요'}</li>
            </ul>
          </div>
          <div class="qz-count" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
        </section>`;
    }

    if (g.phase === 'q' || g.phase === 'reveal') {
      const reveal = g.phase === 'reveal';
      const q = g.q;
      const opts = q.o
        .map((t, i) => {
          const cls = reveal ? (i === g.correct ? 'right' : 'dim') : '';
          const cnt = reveal ? `<span class="cnt">${g.dist[i]}명</span>` : '';
          return `<li class="qz-opt o${i} ${cls} ${t.length > 13 ? 'long' : ''}">${shapeSVG(i)}<span class="tx">${esc(t)}</span>${cnt}</li>`;
        })
        .join('');
      const right = reveal ? g.dist[g.correct] || 0 : 0;
      const side = reveal
        ? `<div class="qz-tally">정답 <b>${right}</b>명 / ${g.players.length}명</div>`
        : `<div class="qz-timer"><div class="bar"><i data-deadline="${S.deadline || ''}" data-total="${g.qTime}" data-kind="bar"></i></div><b data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</b></div>`;
      let foot;
      if (reveal) {
        foot = `<ol class="qz-board">${g.top
          .map((r) => {
            const p = who(S, r.pid);
            return `<li data-k="${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${scoreText(g, r.score)} ${rankDelta(r.delta)}</span></li>`;
          })
          .join('')}</ol>`;
      } else {
        const done = new Set(g.answered);
        foot = `<div class="qz-foot"><span class="tally">답한 사람 <b>${done.size}</b> / ${g.players.length}</span><ul class="qz-dots">${g.players
          .map((pid) => `<li class="${done.has(pid) ? 'on' : ''}" data-k="${pid}">${avatarSVG(who(S, pid).av)}</li>`)
          .join('')}</ul></div>`;
      }
      return `
        <section class="qz ${reveal ? 'reveal' : ''}">
          <div class="qz-meta"><span class="qz-no">Q${g.i + 1}<small>/${g.n}</small></span><span class="pill">${esc(q.tl)}</span>${lastBadge(g, 'pill')}${side}</div>
          <div class="qz-q ${q.text.length > 34 ? 'long' : ''}">${esc(q.text)}</div>
          <ol class="qz-opts">${opts}</ol>
          ${foot}
        </section>`;
    }

    if (g.phase === 'final') {
      const list = g.final || [];
      const podium = [1, 0, 2]
        .map((idx) => {
          const r = list[idx];
          if (!r) return '';
          const p = who(S, r.pid);
          const place = idx + 1;
          return `<div class="step p${place}">${place === 1 ? crownSVG() : ''}${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${scoreText(g, r.score)}</span><div class="block">${r.rank}</div></div>`;
        })
        .join('');
      const rest = list
        .slice(3, 11)
        .map((r) => {
          const p = who(S, r.pid);
          return `<li><span class="rk">${r.rank}</span>${avatarSVG(p.av)}<span class="nm">${esc(p.nick)}</span><span class="sc">${scoreText(g, r.score)}</span></li>`;
        })
        .join('');
      return `
        <section class="qz-final">
          <h2>최종 순위</h2>
          <div class="podium">${podium}</div>
          ${rest ? `<ol class="final-rest">${rest}</ol>` : ''}
        </section>`;
    }
    return '';
  },

  // TV 효과음: 이전 상태와 비교해 낼 소리 목록 [이름, 지연ms]
  sounds(prev, g) {
    const out = [];
    const pPhase = prev && prev.id === g.id ? prev.phase : null;
    if (g.phase !== pPhase || (prev && prev.i !== g.i)) {
      if (g.phase === 'intro') out.push(['go', 0]);
      if (g.phase === 'q') out.push(['question', 0]);
      if (g.phase === 'reveal') out.push(['reveal', 0]);
      if (g.phase === 'final') out.push(['drum', 0], ['fanfare', 1650]);
    } else if (g.phase === 'q' && prev && g.answered.length > prev.answered.length) {
      out.push(['answer', 0]);
    }
    return out;
  },

  // ── 폰 ──
  phone(g, me, S, ctx) {
    const textMode = !S.tvOn;
    me = me || {};
    const meta = `
      <div class="pq-meta">
        ${g.i >= 0 ? `<span class="qno">Q${g.i + 1}/${g.n}</span>` : '<span class="qno">퀴즈쇼</span>'}
        <span class="tag">${esc(g.q && g.q.tl ? g.q.tl : g.topicLabel)}</span>
        ${g.phase === 'q' ? lastBadge(g, 'tag', true) : ''}
        <span class="grow"></span>
        ${me.inGame ? `<span class="num">${scoreText(g, me.score || 0)}${me.rank ? ` · ${me.rank}위` : ''}</span>` : ''}
      </div>`;

    if (g.phase === 'intro') {
      return `
        <section class="pq">${meta}
          <div class="pq-center">
            <h2>곧 시작해요</h2>
            <div class="pq-big" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
            <p>${esc(g.topicLabel)} · ${g.n}문제 · ${MODE[g.mode]}</p>
            <p class="small">${textMode ? '문제와 보기가 이 화면에 나와요.' : 'TV에 문제가 나오면 같은 색·도형 버튼을 누르세요.'}</p>
          </div>
        </section>`;
    }

    if (g.phase === 'q') {
      if (!me.inGame) {
        return `<section class="pq">${meta}<div class="pq-center"><h2>다음 문제부터 같이 해요</h2><p>지금 문제가 끝나면 바로 참여할 수 있어요.</p></div></section>`;
      }
      const bar = `<div class="pq-bar"><i data-deadline="${S.deadline || ''}" data-total="${g.qTime}" data-kind="bar"></i></div>`;
      if (me.ans != null) {
        return `
          <section class="pq">${meta}${bar}
            <div class="pq-center">
              <div class="pq-chosen o${me.ans}">${shapeSVG(me.ans)}</div>
              <h2>답을 냈어요</h2>
              <p>${textMode ? esc(g.q.o[me.ans]) : `${SHAPE_NAMES[me.ans]}를 골랐어요`}</p>
              <p class="small">다른 사람을 기다리는 중 · ${g.answered.length}/${g.players.length}명 답함</p>
            </div>
          </section>`;
      }
      const pads = g.q.o
        .map(
          (t, i) =>
            `<button type="button" class="pad o${i}" data-act="ans" data-v="${i}" aria-label="${SHAPE_NAMES[i]}${textMode ? ` ${esc(t)}` : ''}">${shapeSVG(i)}${textMode ? `<span>${esc(t)}</span>` : ''}</button>`,
        )
        .join('');
      return `
        <section class="pq">${meta}${bar}
          ${textMode ? `<div class="pq-text">${esc(g.q.text)}</div>` : ''}
          <div class="pads ${textMode ? 'text' : ''}">${pads}</div>
        </section>`;
    }

    if (g.phase === 'reveal') {
      const r = me.res;
      const c = g.correct;
      const answerLine = `<span class="ans">정답 <span class="dot o${c}">${shapeSVG(c)}</span>${esc(g.q.o[c])}</span>`;
      let box;
      if (!me.inGame || !r) {
        box = `<div class="pq-res bad"><h2>정답 공개</h2>${answerLine}<p class="note">다음 문제부터 같이 해요.</p></div>`;
      } else if (r.correct) {
        const streak = r.bonus ? `<p class="note">${r.streak}문제 연속 정답 · 보너스 +${fmt(r.bonus)}</p>` : '';
        box = `<div class="pq-res good"><h2>정답!</h2><p class="gain">+${g.mode === 'accuracy' ? '1개' : `${fmt(r.gain)}점`}</p>${streak}</div>`;
      } else if (r.v == null) {
        box = `<div class="pq-res bad"><h2>시간 초과</h2>${answerLine}</div>`;
      } else {
        box = `<div class="pq-res bad"><h2>아쉬워요</h2>${answerLine}</div>`;
      }
      return `
        <section class="pq">${meta}
          <div class="pq-center">
            ${box}
            ${me.inGame ? `<div class="pq-score"><span>지금 <b>${scoreText(g, me.score || 0)}</b></span>${me.rank ? `<span><b>${me.rank}</b>위 / ${g.players.length}명</span>` : ''}</div>` : ''}
          </div>
        </section>`;
    }

    if (g.phase === 'final') {
      return `
        <section class="pq">${meta}
          <div class="pq-center">
            <h2>최종 순위 발표</h2>
            ${me.inGame && me.rank ? `<div class="pq-big">${me.rank}위</div><p>${scoreText(g, me.score || 0)}</p>` : ''}
            <p class="small">${textMode ? '잠시 뒤 결과가 나와요.' : 'TV 화면을 봐 주세요!'}</p>
          </div>
        </section>`;
    }
    return '';
  },

  // 폰 진동: 이전 상태와 비교
  haptics(prevG, g, prevMe, me) {
    if (!g || !me) return null;
    if (g.phase === 'reveal' && (!prevG || prevG.phase !== 'reveal') && me.res) {
      return me.res.correct ? [25, 50, 25] : [140];
    }
    return null;
  },
};
