// G07 초성 퀴즈 — TV·폰 화면, 방장 설정, 결과 카드
import { esc, fmt, avatarSVG, shapeSVG } from '../common.js';
import { checkAnswer, ANSWER_MAX } from '../../src/games/chosung-check.js';
import { makeChosungCard } from '../card.js';

const MODE = { phone: '폰 대결', team: 'TV 팀전' };
const NUM = ['', '하나', '두 개', '세 개'];
const TRY_GAP = 600;

function who(S, pid) {
  return (S && S.players.find((p) => p.pid === pid)) || { pid, nick: '나간 사람', av: 0, on: false };
}

function secLeft(ctx, dl) {
  return Math.ceil(ctx.left(dl) / 1000);
}

function sizeOf(len) {
  if (len <= 3) return 'xl';
  if (len <= 6) return 'l';
  if (len <= 10) return 'm';
  if (len <= 15) return 's';
  return 'xs';
}

// 초성 칸: 낱말끼리 묶어서 줄이 바뀌어도 낱말이 쪼개지지 않게
function tilesHTML(q, cls = '') {
  if (!q) return '';
  return `<div class="cs-tiles ${sizeOf(q.len)} ${cls}">${q.words
    .map((w) => `<span class="w">${w.map((t) => `<i class="${t.s ? 'on' : ''}">${esc(t.s || t.c)}</i>`).join('')}</span>`)
    .join('')}</div>`;
}

function hintDots(g) {
  const max = g.q ? g.q.maxHints : 0;
  let dots = '';
  for (let k = 0; k < max; k++) dots += `<i class="${k < g.hints ? 'on' : ''}"></i>`;
  return `<span class="cs-dots">${dots}</span>`;
}

function hintLine(g, ctx, short = false) {
  if (!g.q) return '';
  if (!g.q.maxHints) return '힌트 없이 맞혀 보세요';
  if (g.hintAt)
    return `${hintDots(g)}<span>${short ? '다음 힌트' : '다음 힌트까지'} <b data-deadline="${g.hintAt}">${secLeft(ctx, g.hintAt)}</b>초</span>`;
  return `${hintDots(g)}<span>힌트는 여기까지예요</span>`;
}

function mcLine(g) {
  if (g.mode === 'team') return g.hints ? `힌트가 ${NUM[g.hints] || g.hints}개 열렸어요. 이제부터 ${50 * g.hints}점 깎입니다!` : '알 것 같으면 크게 외치세요! 진행자가 먼저 맞힌 팀을 눌러요.';
  if (g.hints === 1) return '힌트가 하나 열렸어요. 이제부터 50점 깎입니다!';
  if (g.hints > 1) return `힌트가 ${NUM[g.hints] || g.hints} 열렸어요. 이제부터 ${50 * g.hints}점 깎입니다!`;
  if (g.hit.length) return '벌써 맞힌 사람이 나왔어요!';
  return '폰에 정답을 입력하세요. 띄어쓰기는 상관없어요.';
}

function teamBoard(S, g, opts = {}) {
  if (!g.teams) return '';
  const top = Math.max(...g.teams.map((t) => t.score));
  return `<ol class="cs-teams ${g.teams.length > 2 ? 'many' : ''}">${g.teams
    .map(
      (t, k) =>
        `<li class="t${k} ${opts.win === k ? 'win' : ''} ${t.score === top && top > 0 ? 'lead' : ''}" data-k="tm${k}"><div class="hd">${shapeSVG(k)}<b>${esc(t.name)}</b><span class="sc">${fmt(t.score)}</span></div><div class="mb">${
          t.members.length ? t.members.map((pid) => avatarSVG(who(S, pid).av)).join('') : '<em>팀원 없이 TV로</em>'
        }</div></li>`,
    )
    .join('')}</ol>`;
}

function hitList(S, g, max = 8) {
  if (!g.hit.length) return `<div class="cs-none"><b>아직 맞힌 사람이 없어요</b>${g.tried ? `<span>지금까지 ${g.tried}번 도전</span>` : ''}</div>`;
  const rows = g.hit
    .slice(0, max)
    .map((h, k) => {
      const p = who(S, h.pid);
      return `<li class="r${k + 1}" data-k="h${h.pid}"><span class="rk">${k + 1}</span>${avatarSVG(p.av)}<b>${esc(p.nick)}</b><span class="pt">+${h.pts}</span></li>`;
    })
    .join('');
  return `<ol class="cs-hits">${rows}</ol>${g.hit.length > max ? `<p class="cs-more">외 ${g.hit.length - max}명</p>` : ''}`;
}

function itemsStrip(items) {
  return `<ul class="cs-rlist">${(items || [])
    .map((x) => `<li><span class="c">${esc(x.cho)}</span><b>${esc(x.a)}</b>${x.first ? `<span class="f">${esc(x.first.nick)}</span>` : ''}</li>`)
    .join('')}</ul>`;
}

export const chosungUI = {
  id: 'chosung',

  defaults() {
    return { topic: 'mix', mode: 'phone', count: 10, teams: 2 };
  },

  summaryText(sum) {
    if (!sum) return '';
    return `${sum.topicLabel} · ${sum.played}문제 · ${MODE[sum.mode] || ''}`;
  },

  rankTitle(L) {
    return L && L.summary && L.summary.mode === 'team' ? '팀 순위(팀원별)' : '초성 퀴즈 순위';
  },

  // ── 방장 설정 ──
  optionsHTML(o, meta) {
    const m = meta.opts || {};
    const topics = m.topics || [];
    const modes = m.modes || [];
    const counts = m.counts || [5, 10, 15];
    const teams = m.teams || [2, 3, 4];
    const mode = modes.find((x) => x.id === o.mode);
    const chip = (id, label) => `<button type="button" class="chip" data-act="opt" data-k="topic" data-v="${esc(id)}" aria-pressed="${o.topic === id}">${esc(label)}</button>`;
    return `
      <div class="opt-group">
        <span class="label">주제</span>
        <div class="chips">${chip('mix', '아무 주제나')}${topics.map((t) => chip(t.id, t.label)).join('')}</div>
        <p class="opt-hint">${o.topic === 'party' ? '파티·모임·놀이에 관한 말이에요.' : o.topic === 'mix' ? '열 가지 주제에서 골고루 나와요.' : '주제마다 150문항 중에서 뽑아요.'}</p>
      </div>
      <div class="opt-group">
        <span class="label">방식</span>
        <div class="seg">${modes.map((x) => `<button type="button" data-act="opt" data-k="mode" data-v="${x.id}" aria-pressed="${o.mode === x.id}">${esc(x.label)}</button>`).join('')}</div>
        ${mode ? `<p class="opt-hint">${esc(mode.hint)}</p>` : ''}
      </div>
      ${
        o.mode === 'team'
          ? `<div class="opt-group">
              <span class="label">팀 수</span>
              <div class="seg">${teams.map((n) => `<button type="button" data-act="opt" data-k="teams" data-v="${n}" aria-pressed="${Number(o.teams) === n}">${n}팀</button>`).join('')}</div>
              <p class="opt-hint">들어온 사람을 팀에 고르게 나눠요. 폰이 없어도 TV만 보고 할 수 있어요.</p>
            </div>`
          : ''
      }
      <div class="opt-group">
        <span class="label">문제 수</span>
        <div class="seg">${counts.map((c) => `<button type="button" data-act="opt" data-k="count" data-v="${c}" aria-pressed="${Number(o.count) === c}">${c}문제</button>`).join('')}</div>
        <p class="opt-hint">10초마다 한 글자씩 힌트가 열리고, 힌트 하나에 50점씩 깎여요.</p>
      </div>`;
  },

  setOpt(o, k, v) {
    if (k === 'count' || k === 'teams') o[k] = Number(v);
    else o[k] = v;
    return undefined;
  },

  startMsg(o) {
    return { t: 'start', game: 'chosung', opts: { topic: o.topic, mode: o.mode, count: o.count, teams: o.teams } };
  },

  key(g) {
    return `${g.phase}:${g.i}`;
  },

  ticks(g) {
    return g.phase === 'q';
  },

  tickDeadline(g) {
    return g.phase === 'q' ? g.endsAt : 0;
  },

  // ── TV ──
  tv(g, S, ctx) {
    const team = g.mode === 'team';
    if (g.phase === 'intro') {
      const rules = team
        ? ['팀별로 모여 앉아 TV의 초성을 보세요', '알 것 같으면 크게 외치세요!', '진행자(방장)가 먼저 맞힌 팀을 눌러요. 한 문제 300점', '10초마다 한 글자씩 힌트, 힌트 하나에 50점씩 깎여요']
        : ['TV의 초성을 보고 폰에 정답을 입력하세요', '먼저 맞힐수록 점수가 커요. 1등 300 · 2등 200 · 3등 150', '10초마다 한 글자씩 힌트, 힌트 하나에 50점씩 깎여요', '띄어쓰기는 상관없고, 틀려도 다시 낼 수 있어요'];
      return `
        <section class="qz-intro cs-intro">
          <div>
            <p class="eyebrow">G07 · ${esc(g.topicLabel)}</p>
            <h1>초성 퀴즈</h1>
            <p class="sub">${esc(g.topicLabel)} · ${g.n}문제 · ${MODE[g.mode]}</p>
            <ul class="rules">${rules.map((t, k) => `<li>${shapeSVG(k)}${esc(t)}</li>`).join('')}</ul>
            ${team ? teamBoard(S, g) : ''}
          </div>
          <div class="qz-count" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
        </section>`;
    }

    if (g.phase === 'q') {
      const side = team ? teamBoard(S, g) : `<h3>맞힌 순서</h3>${hitList(S, g)}`;
      return `
        <section class="cs-q ${team ? 'team' : ''}">
          <div class="qz-meta"><span class="pill hot">${g.i + 1} / ${g.n}</span><span class="pill">${esc(g.q.tl)}</span>${team ? '<span class="pill">TV 팀전</span>' : ''}<span class="grow"></span>${
            team ? '' : `<div class="qz-tally">맞힌 사람 <b>${g.hit.length}</b> / ${g.players.length}</div>`
          }</div>
          <div class="cs-body">
            <div class="cs-stage">
              ${tilesHTML(g.q)}
              <div class="cs-hintline">${hintLine(g, ctx)}</div>
              <p class="cs-mc">${esc(mcLine(g))}</p>
              <div class="cs-time"><div class="bar"><i data-deadline="${g.endsAt}" data-total="${g.qTime}" data-kind="bar"></i></div><b data-deadline="${g.endsAt}">${secLeft(ctx, g.endsAt)}</b></div>
            </div>
            <aside class="cs-side">${side}</aside>
          </div>
        </section>`;
    }

    if (g.phase === 'reveal') {
      const notes = [];
      if (g.q.also && g.q.also.length) notes.push(`<p class="cs-also">같은 초성 정답: ${g.q.also.map(esc).join(' · ')}</p>`);
      if (g.okd.length) notes.push(`<p class="cs-also ok">진행자가 인정한 답: ${g.okd.map(esc).join(' · ')}</p>`);
      if (g.near.length) notes.push(`<div class="cs-near"><span>이런 답도 나왔어요</span>${g.near.map((x) => `<q>${esc(x.v)}</q>`).join('')}</div>`);
      let side;
      if (team) {
        const w = g.win != null ? g.teams[g.win] : null;
        side = `${
          w ? `<div class="cs-winner t${g.win}">${shapeSVG(g.win)}<b>${esc(w.name)}</b><span>정답! +${g.winPts}</span></div>` : '<div class="cs-winner none"><b>아무도 못 맞혔어요</b></div>'
        }${teamBoard(S, g, { win: g.win })}`;
      } else {
        const board = g.board
          .map((r) => {
            const p = who(S, r.pid);
            return `<li data-k="b${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(p.av)}<b>${esc(p.nick)}</b><span class="sc">${fmt(r.score)}</span></li>`;
          })
          .join('');
        side = `<h3>${g.hit.length ? `맞힌 사람 ${g.hit.length}명` : '이번 문제'}</h3>${g.hit.length ? hitList(S, g, 5) : '<div class="cs-none"><b>아무도 못 맞혔어요</b></div>'}<h3>지금 순위</h3><ol class="cs-board">${board}</ol>`;
      }
      return `
        <section class="cs-rv ${team ? 'team' : ''}">
          <div class="qz-meta"><span class="pill hot">${g.i + 1} / ${g.n}</span><span class="pill">${esc(g.q.tl)}</span><span class="grow"></span><span class="pill">${g.i + 1 < g.n ? '곧 다음 문제' : '마지막 문제였어요'}</span></div>
          <div class="cs-body">
            <div class="cs-stage">
              <p class="cs-albl">정답</p>
              ${tilesHTML(g.q, 'open')}
              ${notes.join('')}
            </div>
            <aside class="cs-side">${side}</aside>
          </div>
        </section>`;
    }
    return '';
  },

  sounds(prev, g) {
    const out = [];
    const changed = !prev || prev.id !== g.id || prev.phase !== g.phase || prev.i !== g.i;
    if (changed) {
      if (g.phase === 'intro') out.push(['go', 0]);
      if (g.phase === 'q') out.push(['question', 0]);
      if (g.phase === 'reveal') out.push([g.hit.length || g.win != null ? 'reveal' : 'miss', 0]);
    } else if (g.phase === 'q') {
      if (prev.hints !== g.hints) out.push(['turn', 0]);
      else if (prev.hit && g.hit.length > prev.hit.length) out.push(['answer', 0]);
    }
    return out;
  },

  // ── 폰 ──
  phone(g, me, S, ctx) {
    me = me || {};
    const team = g.mode === 'team';
    const meta = (extra = '') =>
      `<div class="pq-meta"><span class="qno">${g.i >= 0 ? `${g.i + 1}/${g.n}` : '초성 퀴즈'}</span>${g.q ? `<span class="tag">${esc(g.q.tl)}</span>` : `<span class="tag">${esc(g.topicLabel)}</span>`}${
        team && me.team != null ? `<span class="tag cs-tag t${me.team}">${esc(g.teams[me.team].name)}</span>` : ''
      }${me.judge ? '<span class="tag hot">진행자</span>' : ''}<span class="grow"></span>${!team && me.inGame ? `<span class="num">${fmt(me.score || 0)}점</span>` : ''}${extra}</div>`;
    const bar = g.phase === 'q' ? `<div class="pq-bar"><i data-deadline="${g.endsAt}" data-total="${g.qTime}" data-kind="bar"></i></div>` : '';

    if (g.phase === 'intro') {
      const teamLine = team && me.team != null ? `<div class="cs-myteam t${me.team}">${shapeSVG(me.team)}<b>${esc(g.teams[me.team].name)}</b></div>` : '';
      return `
        <section class="pq cs-ph">${meta()}
          <div class="pq-center">
            ${teamLine}
            <h2>${me.judge ? '진행자를 맡아 주세요' : '곧 첫 문제가 나와요'}</h2>
            <p>${
              me.judge
                ? '폰에 정답이 보여요. 먼저 정확히 외친 팀을 눌러 주세요.'
                : team
                  ? 'TV의 초성을 보고 알 것 같으면 크게 외치세요!'
                  : 'TV의 초성을 보고 폰에 정답을 입력해요. 먼저 맞힐수록 점수가 커요.'
            }</p>
          </div>
        </section>`;
    }

    // TV 팀전 — 진행자
    if (team && me.judge) {
      const reveal = g.phase === 'reveal';
      const showing = ctx.local.hold === 'ans';
      const card = `<div class="lh cs-ans ${showing ? 'show' : ''}" data-hold="ans" role="button" tabindex="0" aria-label="누르고 있는 동안 정답 보기">
          <div class="cover"><b>꾹 누르고 있는 동안 정답이 보여요</b><span>손님들이 못 보게 살짝 가려 주세요</span></div>
          <div class="face"><span class="k">정답</span><b class="w">${esc(me.answer || '')}</b>${me.also && me.also.length ? `<span class="s">이것도 정답: ${me.also.map(esc).join(' · ')}</span>` : ''}</div>
        </div>`;
      const btns = g.teams
        .map(
          (t, k) =>
            `<button type="button" class="pad cs-tb o${k} ${reveal && g.win === k ? 'on' : ''}" data-act="g:win" data-team="${k}">${shapeSVG(k)}<span>${esc(t.name)}${reveal ? (g.win === k ? ' (정답)' : '로 바꾸기') : ' 정답!'}</span><b>${fmt(t.score)}</b></button>`,
        )
        .join('');
      return `
        <section class="pq cs-ph judge">${meta()}${bar}
          ${tilesHTML(g.q, 'ph')}
          ${reveal ? `<div class="cs-judged">${g.win != null ? `<b>${esc(g.teams[g.win].name)} +${g.winPts}</b>` : '<b>아무도 못 맞혔어요</b>'}<span>정답: ${esc(g.q.a)}</span></div>` : card}
          <p class="small">${reveal ? '잘못 눌렀다면 아래에서 고칠 수 있어요.' : '먼저 정확히 외친 팀을 눌러 주세요. 아무도 못 맞히면 아래 ‘아무도 못 맞힘’.'}</p>
          <div class="cs-tbs n${g.teams.length}">${btns}</div>
          ${reveal && g.win != null ? '<button type="button" class="btn block" data-act="g:win" data-team="-1">점수 없음으로 바꾸기</button>' : ''}
        </section>`;
    }

    // TV 팀전 — 팀원
    if (team) {
      const t = me.team != null ? g.teams[me.team] : null;
      if (g.phase === 'q') {
        return `
          <section class="pq cs-ph">${meta()}${bar}
            ${t ? `<div class="cs-myteam t${me.team}">${shapeSVG(me.team)}<b>${esc(t.name)}</b><span>${fmt(t.score)}점</span></div>` : ''}
            ${tilesHTML(g.q, 'ph')}
            <div class="cs-hintline ph">${hintLine(g, ctx, true)}</div>
            <div class="pq-center"><h2>알 것 같으면 크게 외치세요!</h2><p>진행자가 먼저 맞힌 팀을 눌러요.</p></div>
          </section>`;
      }
      const mine = g.win != null && g.win === me.team;
      return `
        <section class="pq cs-ph">${meta()}
          <div class="pq-center">
            <div class="pq-res ${mine ? 'good' : 'bad'}"><h2>${g.win == null ? '아무도 못 맞혔어요' : mine ? '우리 팀 정답!' : `${esc(g.teams[g.win].name)} 정답`}</h2>${mine ? `<p class="gain">+${g.winPts}</p>` : ''}<p class="note">정답: ${esc(g.q.a)}</p></div>
            ${t ? `<p class="small">${esc(t.name)} 지금 ${fmt(t.score)}점</p>` : ''}
          </div>
        </section>`;
    }

    // 폰 대결
    if (me.pending || !me.inGame) {
      return `<section class="pq cs-ph">${meta()}<div class="pq-center"><h2>다음 문제부터 같이 해요</h2><p>이번 문제가 끝나면 바로 참여할 수 있어요.</p></div></section>`;
    }

    if (g.phase === 'q') {
      const first = g.hit[0] ? who(S, g.hit[0].pid) : null;
      const status = `<p class="small center">맞힌 사람 ${g.hit.length}명${first ? ` · 1등 ${esc(first.nick)}` : ''}</p>`;
      if (me.done != null) {
        return `
          <section class="pq cs-ph">${meta()}${bar}
            ${tilesHTML(g.q, 'ph')}
            <div class="pq-center cs-okbox"><span class="cs-rank">${me.done + 1}등</span><h2>정답!</h2><p class="gain">+${me.pts}</p><p class="mine">${esc(me.mine || '')}</p></div>
            ${status}
          </section>`;
      }
      const key = `c${g.i}`;
      const why = me.wrong ? (me.why === 'cho' ? '초성이 달라요. 초성을 다시 보세요.' : '아쉬워요. 다른 답을 떠올려 보세요.') : '띄어쓰기는 상관없어요. 틀려도 다시 낼 수 있어요.';
      return `
        <section class="pq cs-ph">${meta()}${bar}
          ${tilesHTML(g.q, 'ph')}
          <div class="cs-hintline ph">${hintLine(g, ctx, true)}</div>
          <form class="ps-form cs-form" data-gform="try" data-k="f${g.i}">
            <input class="input" data-gin="${key}" maxlength="${ANSWER_MAX}" enterkeyhint="send" placeholder="정답을 입력하세요" value="${esc(ctx.local[key] || '')}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
            <button type="submit" class="btn primary">확인</button>
          </form>
          <p class="cs-why ${me.wrong ? 'bad' : ''}">${why}${me.wrong ? ` <span>(${me.wrong}번 틀림)</span>` : ''}</p>
          ${status}
        </section>`;
    }

    if (g.phase === 'reveal') {
      const ok = me.done != null;
      const judge = S.host === ctx.pid && g.near.length;
      return `
        <section class="pq cs-ph">${meta()}
          <div class="pq-center">
            <div class="pq-res ${ok ? 'good' : 'bad'}"><h2>${ok ? `정답! ${me.done + 1}등` : '아쉬워요'}</h2>${ok ? `<p class="gain">+${me.pts}</p>` : ''}<p class="note">정답: ${esc(g.q.a)}${g.q.also.length ? ` (${g.q.also.map(esc).join('·')}도 정답)` : ''}</p></div>
            <div class="pq-score"><span>지금 <b>${fmt(me.score || 0)}점</b></span>${me.rank ? `<span>${me.rank}위</span>` : ''}</div>
          </div>
          ${
            judge
              ? `<div class="cs-judge"><p>초성이 맞는 답이 나왔어요. 정답으로 인정할까요?</p><div class="chips">${g.near
                  .map((x) => `<button type="button" class="chip" data-act="g:ok" data-n="${esc(x.n)}">‘${esc(x.v)}’ 인정${x.k > 1 ? ` · ${x.k}명` : ''}</button>`)
                  .join('')}</div></div>`
              : ''
          }
        </section>`;
    }
    return '';
  },

  // 화면을 그린 뒤: 입력 칸 내용 맞추기, 틀렸으면 입력 칸 흔들기
  mount(root, g, me, api) {
    if (!g || g.phase !== 'q' || !me) return;
    const key = `c${g.i}`;
    const inp = root.querySelector(`input[data-gin="${key}"]`);
    if (inp && inp.value !== (api.local[key] || '')) inp.value = api.local[key] || '';
    const seen = api.local.shook && api.local.shook.i === g.i ? api.local.shook.n : 0;
    if ((me.wrong || 0) > seen) {
      api.local.shook = { i: g.i, n: me.wrong };
      const form = root.querySelector('.cs-form');
      if (form && form.animate) {
        try {
          form.animate(
            [{ transform: 'translateX(0)' }, { transform: 'translateX(-12px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }],
            { duration: 420, easing: 'ease-out' },
          );
        } catch {}
      }
    }
  },

  hostExtra() {
    return '';
  },

  nextLabel(g) {
    if (g.phase === 'intro') return '바로 시작';
    if (g.phase === 'q') return g.mode === 'team' ? '아무도 못 맞힘' : '정답 공개';
    if (g.phase === 'reveal') return g.i + 1 < g.n ? '다음 문제' : '결과 보기';
    return '';
  },

  act(name, data, api) {
    const g = api.game || {};
    const local = api.local;
    if (name === 'try') {
      if (g.phase !== 'q') return;
      const key = `c${g.i}`;
      const v = String(local[key] || '').trim();
      const bad = checkAnswer(v);
      if (bad) return api.toast(bad);
      if (local.lastTry && Date.now() - local.lastTry < TRY_GAP) return;
      if (api.send({ t: 'try', v })) local.lastTry = Date.now();
    } else if (name === 'ok') {
      if (api.send({ t: 'ok', n: data.n })) api.vibrate(12);
    } else if (name === 'win') {
      if (api.send({ t: 'win', team: Number(data.team) })) api.vibrate(20);
    }
  },

  haptics(prevG, g, prevMe, me) {
    if (!g || !me) return null;
    if (me.done != null && (!prevMe || prevMe.done == null)) return [30, 40, 30];
    if (prevMe && (me.wrong || 0) > (prevMe.wrong || 0)) return [70];
    return null;
  },

  // ── 결과 화면 ──
  tvResult(L) {
    const sum = L.summary || {};
    if (sum.mode === 'team' && sum.teams) {
      const teams = sum.teams.slice().sort((a, b) => a.rank - b.rank || a.k - b.k);
      const top = teams.filter((t) => t.rank === 1);
      const title = top.length === 1 ? `${top[0].name} 승리!` : '공동 1위!';
      const body = `<ol class="cs-rteams n${teams.length}">${teams
        .map(
          (t) =>
            `<li class="t${t.k} r${t.rank}"><span class="rk">${t.rank}위</span>${shapeSVG(t.k)}<b>${esc(t.name)}</b><span class="sc">${fmt(t.score)}점</span><div class="mb">${t.members
              .map((p) => `<span>${avatarSVG(p.av)}${esc(p.nick)}</span>`)
              .join('')}</div></li>`,
        )
        .join('')}</ol>${itemsStrip(sum.items)}`;
      return { title, body, note: '한 문제 300점, 힌트 하나에 50점씩 깎여요. 이긴 팀원은 모두 같은 순위로 파티 포인트를 받아요.' };
    }
    const list = L.ranking
      .slice(0, 8)
      .map(
        (r) =>
          `<li class="rank-row r${r.rank}" data-k="${r.pid}"><span class="rk">${r.rank}</span>${avatarSVG(r.av)}<span class="nm">${esc(r.nick)}</span><span class="sc">${fmt(r.score)}점</span><span class="gain">+${
            (L.gain && L.gain[r.pid]) || 0
          }P</span></li>`,
      )
      .join('');
    return {
      title: '초성 퀴즈 결과',
      body: `<ol class="res-list ${L.ranking.length > 4 ? 'two' : ''} cs-rrank">${list}</ol>${itemsStrip(sum.items)}`,
      note: '1등 300 · 2등 200 · 3등 150 · 이후 100점, 힌트 하나에 50점씩 깎여요.',
    };
  },

  myResult(L, pid, mine) {
    const sum = L.summary || {};
    if (sum.mode !== 'team' || !sum.teams) return null;
    const t = sum.teams.find((x) => x.members.some((p) => p.pid === pid));
    if (!t) return `<div class="rank sm">진행자</div><p class="lead">진행을 맡아 주셔서 고마워요 · 참여 3P</p>`;
    return `<div class="rank">${t.rank}위</div><p class="lead">${esc(t.name)} · ${fmt(t.score)}점</p>`;
  },

  resultHTML(L) {
    const sum = L.summary || {};
    return `<section class="sec"><h2>문제와 정답</h2><ul class="pr-list cs-plist">${(sum.items || [])
      .map(
        (x, k) =>
          `<li><p>${k + 1}. ${esc(x.tl)} · <span class="cs-c">${esc(x.cho)}</span></p><b>${esc(x.a)}</b><span>${
            sum.mode === 'team'
              ? x.win != null && sum.teams
                ? `${esc((sum.teams.find((t) => t.k === x.win) || {}).name || '')} 정답`
                : '아무도 못 맞힘'
              : x.first
                ? `1등 ${esc(x.first.nick)} · ${x.n}명 정답`
                : '아무도 못 맞힘'
          }${x.also && x.also.length ? ` · 같은 초성 ${x.also.map(esc).join('·')}` : ''}${x.okd && x.okd.length ? ` · 인정 ${x.okd.map(esc).join('·')}` : ''}</span></li>`,
      )
      .join('')}</ul></section>`;
  },

  cards() {
    return [
      { id: 'chosung', label: '초성 퀴즈 결과 카드 만들기' },
      { id: 'rank', label: '순위 카드 만들기' },
    ];
  },

  makeCard(id, L, S, pid) {
    const sum = L.summary || {};
    if (id !== 'chosung') return null;
    return makeChosungCard({ items: sum.items || [], teams: sum.teams, rows: L.ranking, label: S.label, ended: L.ended || Date.now(), summary: this.summaryText(sum), meId: pid });
  },
};
