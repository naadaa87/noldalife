// G08 몸으로 말해요 — TV·폰 화면, 방장 설정, 결과 카드
import { esc, fmt, avatarSVG, shapeSVG, isNight } from '../common.js';
import { makeGestureCard } from '../card.js';

function who(S, pid) {
  return (S && S.players.find((p) => p.pid === pid)) || { pid, nick: '나간 사람', av: 0, on: false };
}

function secLeft(ctx, dl) {
  return Math.ceil(ctx.left(dl) / 1000);
}

// 예상 시간: 차례마다 준비·정리 시간(약 17초)을 더해 어림한다
function playTimeHint(o) {
  const est = (n) => Math.round((n * o.rounds * (o.secs + 17)) / 60);
  if (o.teams === 'auto') return `2팀이면 ${est(2)}분쯤, 3팀이면 ${est(3)}분쯤 걸려요.`;
  return `${o.teams}팀이면 ${est(Number(o.teams))}분쯤 걸려요.`;
}

function teamName(g, k) {
  return g.teams[k] ? g.teams[k].name : '';
}

function okCount(log) {
  return log.filter((x) => x.ok).length;
}

function rulesOf(g) {
  return [
    '설명자 폰에만 제시어가 떠요. 말·입 모양·글자 쓰기는 반칙!',
    `맞히면 설명자가 ‘정답’, 넘기려면 ‘패스’(한 차례에 ${g.passMax || 3}번)`,
    `정답 1개에 1점. 설명자를 바꿔 가며 ${g.rounds}라운드`,
    '가구·TV 주변에서 큰 동작은 조심해 주세요',
  ];
}

function mcOf(g) {
  if (g.mode === 'quiet') return '쉿! 소리 없이 표정과 손짓만. 맞히는 팀도 작은 목소리로!';
  if (g.pass > 0) return `패스는 세 번까지 쓸 수 있어요. ${Math.max(0, g.passMax - g.pass)}번 남았어요.`;
  return '말하면 반칙! 몸으로만 설명하세요.';
}

// 팀 점수판(초성 퀴즈와 같은 모양을 쓴다)
function teamBoard(S, g, cur = null) {
  const top = Math.max(...g.teams.map((t) => t.score));
  return `<ol class="cs-teams gs-teams ${g.teams.length > 2 ? 'many' : ''}">${g.teams
    .map(
      (t, k) =>
        `<li class="t${k} ${cur === k ? 'cur' : ''} ${t.score === top && top > 0 ? 'lead' : ''}" data-k="tm${k}"><div class="hd">${shapeSVG(k)}<b>${esc(t.name)}</b>${cur === k ? '<span class="now">차례</span>' : ''}<span class="sc">${fmt(t.score)}</span></div><div class="mb">${
          t.members.length ? t.members.map((pid) => avatarSVG(who(S, pid).av)).join('') : '<em>폰 없이 TV로</em>'
        }</div></li>`,
    )
    .join('')}</ol>`;
}

function logList(log, cls = '') {
  if (!log.length) return '';
  return `<ul class="gs-log ${cls}">${log.map((x) => `<li class="${x.ok ? 'ok' : 'pass'}"><span>${x.ok ? '정답' : '패스'}</span>${esc(x.w)}</li>`).join('')}</ul>`;
}

function explainerLine(S, g) {
  if (!g.explainer) return '<span class="gs-ex none">방장 폰으로 설명해요</span>';
  const p = who(S, g.explainer);
  return `<span class="gs-ex">${avatarSVG(p.av)}<b>${esc(p.nick)}</b><span>설명</span></span>`;
}

export const gestureUI = {
  id: 'gesture',

  defaults() {
    // 밤 10시가 넘으면 ‘조용히’가 기본
    return { level: 'mix', teams: 'auto', rounds: 3, secs: 90, mode: isNight() ? 'quiet' : 'normal', tv: 'show' };
  },

  summaryText(sum) {
    if (!sum) return '';
    return `${sum.levelLabel} · ${sum.rounds}라운드 · ${sum.secs}초${sum.mode === 'quiet' ? ' · 조용히' : ''}`;
  },

  rankTitle() {
    return '팀 순위(팀원별)';
  },

  // ── 방장 설정 ──
  optionsHTML(o, meta) {
    const m = meta.opts || {};
    const seg = (k, list) =>
      `<div class="seg">${list.map(([v, label]) => `<button type="button" data-act="opt" data-k="${k}" data-v="${v}" aria-pressed="${String(o[k]) === String(v)}">${esc(label)}</button>`).join('')}</div>`;
    const mode = (m.modes || []).find((x) => x.id === o.mode);
    const tv = (m.tv || []).find((x) => x.id === o.tv);
    return `
      <div class="opt-group">
        <span class="label">제시어</span>
        <div class="chips">${(m.levels || [])
          .map((x) => `<button type="button" class="chip" data-act="opt" data-k="level" data-v="${x.id}" aria-pressed="${o.level === x.id}">${esc(x.label)}</button>`)
          .join('')}</div>
        <p class="opt-hint">${o.level === 'kids' ? '아이들도 할 수 있는 쉬운 제시어예요.' : o.level === 'mix' ? '쉬움·보통·어려움에서 골고루 나와요.' : '제시어 250개 중에서 뽑아요.'}</p>
      </div>
      <div class="opt-group">
        <span class="label">방식</span>
        ${seg(
          'mode',
          (m.modes || []).map((x) => [x.id, x.label]),
        )}
        ${mode ? `<p class="opt-hint">${esc(mode.hint)}</p>` : ''}
      </div>
      <div class="opt-group">
        <span class="label">팀</span>
        ${seg('teams', [
          ['auto', '자동'],
          ['2', '2팀'],
          ['3', '3팀'],
        ])}
        <p class="opt-hint">자동은 7명까지 2팀, 8명부터 3팀이에요. 폰이 없는 팀은 방장 폰을 넘겨 가며 설명해요.</p>
      </div>
      <div class="opt-group">
        <span class="label">라운드 · 시간</span>
        <div class="gs-two">${seg('rounds', [
          ['2', '2라운드'],
          ['3', '3라운드'],
        ])}${seg('secs', [
          ['60', '60초'],
          ['90', '90초'],
        ])}</div>
        <p class="opt-hint">${playTimeHint(o)}</p>
      </div>
      <div class="opt-group">
        <span class="label">TV 제시어</span>
        ${seg(
          'tv',
          (m.tv || []).map((x) => [x.id, x.label]),
        )}
        ${tv ? `<p class="opt-hint">${esc(tv.hint)}</p>` : ''}
      </div>`;
  },

  setOpt(o, k, v) {
    if (k === 'rounds' || k === 'secs') o[k] = Number(v);
    else if (k === 'teams') o.teams = v === 'auto' ? 'auto' : Number(v);
    else o[k] = v;
    return undefined;
  },

  startMsg(o) {
    return { t: 'start', game: 'gesture', opts: { level: o.level, teams: o.teams, rounds: o.rounds, secs: o.secs, mode: o.mode, tv: o.tv } };
  },

  key(g) {
    return `${g.phase}:${g.round}:${g.turn}`;
  },

  ticks(g) {
    return g.phase === 'play';
  },

  tickDeadline(g) {
    return g.phase === 'play' ? g.endsAt : 0;
  },

  // ── TV ──
  tv(g, S, ctx) {
    const quiet = g.mode === 'quiet' ? '<span class="pill">조용히</span>' : '';
    const roundPill = `<span class="pill hot">라운드 ${g.round + 1} / ${g.rounds}</span>`;
    if (g.phase === 'intro') {
      return `
        <section class="qz-intro gs-intro">
          <div>
            <p class="eyebrow">G08 · ${esc(g.levelLabel)}${g.mode === 'quiet' ? ' · 조용히' : ''}</p>
            <h1>몸으로 말해요</h1>
            <p class="sub">${g.teams.length}팀 · ${g.rounds}라운드 · 팀마다 ${g.secs}초</p>
            <ul class="rules">${rulesOf(g)
              .map((t, k) => `<li>${shapeSVG(k)}${esc(t)}</li>`)
              .join('')}</ul>
            ${teamBoard(S, g, g.nextTeam)}
          </div>
          <div class="qz-count" data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</div>
        </section>`;
    }

    if (g.phase === 'ready') {
      const k = g.turn;
      const p = g.explainer ? who(S, g.explainer) : null;
      return `
        <section class="gs-ready">
          <div class="qz-meta">${roundPill}${quiet}<span class="grow"></span><span class="pill">${g.secs}초</span></div>
          <div class="gs-rbody">
            <div class="gs-turncard t${k}">
              ${shapeSVG(k)}
              <h1 class="display">${esc(teamName(g, k))} 차례</h1>
              ${p ? `<div class="gs-who">${avatarSVG(p.av)}<div><span>설명할 사람</span><b>${esc(p.nick)}</b></div></div>` : '<div class="gs-who none"><div><span>설명할 사람</span><b>방장 폰을 받은 사람</b></div></div>'}
              <p class="gs-tip">${g.tv === 'show' ? `${esc(teamName(g, k))}은 TV를 등지고 앉아 주세요. 다른 팀은 TV로 제시어를 봐요.` : '제시어는 설명할 사람 폰에만 나와요.'}</p>
              <p class="gs-auto">설명할 사람이 폰에서 ‘시작’을 누르면 ${g.secs}초가 흘러요 · <b data-deadline="${S.deadline || ''}">${secLeft(ctx, S.deadline)}</b>초 뒤 자동 시작</p>
            </div>
            <aside class="gs-side">${teamBoard(S, g, k)}</aside>
          </div>
        </section>`;
    }

    if (g.phase === 'play') {
      const k = g.turn;
      const word = g.word
        ? `<div class="gs-word show"><span class="lbl">구경하는 팀만 보세요! ${esc(teamName(g, k))}은 보면 안 돼요</span><b class="${Array.from(g.word).length > 9 ? 'long' : ''}">${esc(g.word)}</b></div>`
        : '<div class="gs-word hide"><b>제시어는 설명하는 사람 폰에만</b><span>몸짓을 보고 맞혀 보세요!</span></div>';
      return `
        <section class="gs-play">
          <div class="qz-meta">${roundPill}<span class="pill gs-tpill t${k}">${esc(teamName(g, k))}</span>${quiet}<span class="grow"></span><div class="qz-tally">정답 <b>${okCount(g.log)}</b> · 패스 ${g.pass}/${g.passMax}</div></div>
          <div class="gs-pbody">
            <div class="gs-stage">
              ${word}
              <div class="gs-row">${explainerLine(S, g)}<p class="gs-mc">${esc(mcOf(g))}</p></div>
              <div class="cs-time gs-time"><div class="bar"><i data-deadline="${g.endsAt}" data-total="${g.turnTime}" data-kind="bar"></i></div><b data-deadline="${g.endsAt}">${secLeft(ctx, g.endsAt)}</b></div>
            </div>
            <aside class="gs-side">${teamBoard(S, g, k)}${logList(g.log.slice(-8).reverse(), 'tv')}</aside>
          </div>
        </section>`;
    }

    if (g.phase === 'end' && g.last) {
      const k = g.last.team;
      const nx = g.nextTeam;
      return `
        <section class="gs-end">
          <div class="qz-meta">${roundPill}${quiet}<span class="grow"></span><span class="pill">${nx != null ? `다음은 ${esc(teamName(g, nx))}` : '곧 결과'}</span></div>
          <div class="gs-rbody">
            <div class="gs-endcard t${k}">
              <p class="eyebrow">${esc(teamName(g, k))} 이번 차례</p>
              <h1 class="display">${g.last.ok ? `${g.last.ok}개 맞혔어요!` : '아쉽게 0개!'}</h1>
              ${logList(g.log)}
              ${g.last.left ? `<p class="gs-left">마지막 제시어 ‘${esc(g.last.left)}’는 아쉽게 시간 초과</p>` : ''}
            </div>
            <aside class="gs-side">${teamBoard(S, g, nx)}</aside>
          </div>
        </section>`;
    }
    return '';
  },

  sounds(prev, g) {
    const out = [];
    const changed = !prev || prev.id !== g.id || prev.phase !== g.phase || prev.turn !== g.turn || prev.round !== g.round;
    if (changed) {
      if (g.phase === 'ready') out.push(['turn', 0]);
      if (g.phase === 'play') out.push(['go', 0]);
      if (g.phase === 'end') out.push(['reveal', 0]);
    } else if (g.phase === 'play' && g.mode !== 'quiet' && prev.log && g.log.length > prev.log.length) {
      out.push([g.log[g.log.length - 1].ok ? 'answer' : 'miss', 0]);
    }
    return out;
  },

  // ── 폰 ──
  phone(g, me, S, ctx) {
    me = me || {};
    const k = me.team;
    const myTeam = k != null ? `<span class="tag cs-tag t${k}">${esc(teamName(g, k))}</span>` : '';
    const meta = (extra = '') =>
      `<div class="pq-meta"><span class="qno">${g.phase === 'intro' ? '몸으로 말해요' : `R${g.round + 1}/${g.rounds}`}</span>${myTeam}${g.mode === 'quiet' ? '<span class="tag">조용히</span>' : ''}<span class="grow"></span>${extra}</div>`;
    const bar = g.phase === 'play' ? `<div class="pq-bar"><i data-deadline="${g.endsAt}" data-total="${g.turnTime}" data-kind="bar"></i></div>` : '';
    const sec = g.phase === 'play' ? `<span class="num gs-sec" data-deadline="${g.endsAt}">${secLeft(ctx, g.endsAt)}</span>` : '';
    const turnName = g.turn != null ? teamName(g, g.turn) : '';

    if (g.phase === 'intro') {
      return `
        <section class="pq gs-ph">${meta()}
          <div class="pq-center">
            ${k != null ? `<div class="cs-myteam t${k}">${shapeSVG(k)}<b>${esc(teamName(g, k))}</b></div>` : ''}
            <h2>곧 시작해요</h2>
            <ul class="gs-rules">${rulesOf(g)
              .map((t) => `<li>${esc(t)}</li>`)
              .join('')}</ul>
          </div>
        </section>`;
    }

    if (g.phase === 'ready') {
      if (me.role === 'explain') {
        return `
          <section class="pq gs-ph">${meta()}
            <div class="pq-center">
              <div class="cs-myteam t${g.turn}">${shapeSVG(g.turn)}<b>${esc(turnName)} 차례</b></div>
              <h2>${me.shared ? '이 폰으로 설명해요' : '내가 설명할 차례예요'}</h2>
              <p>${me.shared ? `${esc(turnName)}에서 설명할 사람에게 이 폰을 넘겨 주세요.` : '준비되면 시작을 누르세요. 제시어가 바로 나와요.'}</p>
              <ul class="gs-rules sm"><li>말·입 모양·글자 쓰기는 반칙</li><li>맞히면 ‘정답’, 어려우면 ‘패스’(${g.passMax}번까지)</li>${g.mode === 'quiet' ? '<li>소리 없이 표정과 손짓만</li>' : ''}</ul>
            </div>
            <button type="button" class="btn primary lg block gs-go" data-act="g:go">시작</button>
          </section>`;
      }
      const ex = g.explainer ? who(S, g.explainer) : null;
      return `
        <section class="pq gs-ph">${meta()}
          <div class="pq-center">
            <div class="cs-myteam t${g.turn}">${shapeSVG(g.turn)}<b>${esc(turnName)} 차례</b></div>
            <h2>${me.role === 'guess' ? '우리 팀 차례예요!' : '구경하면서 응원해요'}</h2>
            <p>${
              me.role === 'guess'
                ? `${ex ? `${esc(ex.nick)}님의 몸짓을 보고 맞혀요.` : '설명하는 사람의 몸짓을 보고 맞혀요.'}${g.tv === 'show' ? ' TV는 보지 말고 등지고 앉아 주세요.' : ''}`
                : g.tv === 'show'
                  ? 'TV에 제시어가 나와요. 맞히는 팀에게 알려 주면 반칙!'
                  : '시작하면 이 폰을 꾹 눌러 제시어를 볼 수 있어요.'
            }</p>
          </div>
        </section>`;
    }

    if (g.phase === 'play') {
      const n = okCount(g.log);
      if (me.role === 'explain') {
        const w = me.word || '';
        return `
          <section class="pq gs-ph explain">${meta(sec)}${bar}
            <div class="gs-myword"><span>${esc(turnName)} · 몸으로 설명하세요</span><b class="${Array.from(w).length > 8 ? 'long' : ''}">${esc(w)}</b></div>
            <div class="gs-btns">
              <button type="button" class="pad gs-ok" data-act="g:ok"><b>정답!</b><span>${n}개 맞힘</span></button>
              <button type="button" class="pad gs-pass" data-act="g:pass" ${me.passLeft > 0 ? '' : 'disabled'}><b>패스</b><span>${me.passLeft > 0 ? `${me.passLeft}번 남음` : '다 썼어요'}</span></button>
            </div>
            <button type="button" class="btn sm ghost gs-undo" data-act="g:undo" ${g.log.length ? '' : 'disabled'}>방금 누른 것 되돌리기</button>
          </section>`;
      }
      if (me.role === 'guess') {
        return `
          <section class="pq gs-ph">${meta(sec)}${bar}
            <div class="pq-center">
              <div class="cs-myteam t${g.turn}">${shapeSVG(g.turn)}<b>우리 팀 ${n}개</b></div>
              <h2>맞혀 보세요!</h2>
              <p>${g.mode === 'quiet' ? '작은 목소리로 답을 말해요.' : '설명하는 사람을 보고 크게 외치세요!'}${g.tv === 'show' ? ' TV는 보면 안 돼요.' : ''}</p>
              <div class="pq-big" data-deadline="${g.endsAt}">${secLeft(ctx, g.endsAt)}</div>
            </div>
          </section>`;
      }
      const showing = ctx.local.hold === 'word';
      return `
        <section class="pq gs-ph">${meta(sec)}${bar}
          <div class="pq-center">
            <div class="cs-myteam t${g.turn}">${shapeSVG(g.turn)}<b>${esc(turnName)} ${n}개</b></div>
            <h2>구경하는 팀</h2>
          </div>
          <div class="lh gs-hold ${showing ? 'show' : ''}" data-hold="word" role="button" tabindex="0" aria-label="누르고 있는 동안 제시어 보기">
            <div class="cover"><b>꾹 누르고 있는 동안 제시어가 보여요</b><span>맞히는 팀에게 보여 주면 반칙!</span></div>
            <div class="face"><span class="k">지금 제시어</span><b class="w">${esc(me.word || '')}</b></div>
          </div>
        </section>`;
    }

    if (g.phase === 'end' && g.last) {
      const mine = g.last.team === k;
      const nx = g.nextTeam;
      return `
        <section class="pq gs-ph">${meta()}
          <div class="pq-center">
            <div class="pq-res ${mine ? 'good' : ''}"><h2>${esc(teamName(g, g.last.team))} ${g.last.ok}개</h2><p class="note">${mine ? '수고했어요!' : '이번 차례 결과예요'}</p></div>
            ${logList(g.log, 'ph')}
            <p class="small">${nx != null ? `다음은 ${esc(teamName(g, nx))}${nx === k ? '(우리 팀)' : ''}` : '곧 결과가 나와요'}</p>
          </div>
        </section>`;
    }
    return '';
  },

  hostExtra() {
    return '';
  },

  nextLabel(g) {
    if (g.phase === 'intro') return '바로 시작';
    if (g.phase === 'ready') return '바로 시작';
    if (g.phase === 'play') return '이번 차례 끝내기';
    if (g.phase === 'end') return g.nextTeam != null ? '다음 팀' : '결과 보기';
    return '';
  },

  act(name, data, api) {
    if (name === 'go') {
      if (api.send({ t: 'go' })) api.vibrate(20);
    } else if (name === 'ok') {
      if (api.send({ t: 'ok' })) api.vibrate(15);
    } else if (name === 'pass') {
      if (api.send({ t: 'pass' })) api.vibrate(8);
    } else if (name === 'undo') {
      api.send({ t: 'undo' });
    }
  },

  haptics(prevG, g, prevMe, me) {
    if (!g || !me) return null;
    if (g.phase === 'ready' && me.role === 'explain' && (!prevMe || prevMe.role !== 'explain')) return [60, 40, 60];
    return null;
  },

  // ── 결과 화면 ──
  tvResult(L) {
    const sum = L.summary || {};
    const teams = (sum.teams || []).slice().sort((a, b) => a.rank - b.rank || a.k - b.k);
    const top = teams.filter((t) => t.rank === 1);
    const title = top.length === 1 ? `${top[0].name} 승리!` : '공동 1위!';
    const best = sum.best;
    const bestLine = best
      ? `<div class="gs-best">${best.explainer ? avatarSVG(best.explainer.av) : ''}<div><span>오늘의 몸짓왕</span><b>${esc(best.explainer ? best.explainer.nick : '방장 폰')}</b></div><em>한 차례 ${best.ok}개</em></div>`
      : '';
    const body = `<div class="gs-res"><ol class="cs-rteams n${teams.length}">${teams
      .map(
        (t) =>
          `<li class="t${t.k} r${t.rank}"><span class="rk">${t.rank}위</span>${shapeSVG(t.k)}<b>${esc(t.name)}</b><span class="sc">${fmt(t.score)}점</span><div class="mb">${
            t.members.length ? t.members.map((p) => `<span>${avatarSVG(p.av)}${esc(p.nick)}</span>`).join('') : '<span>폰 없이 TV로</span>'
          }</div></li>`,
      )
      .join('')}</ol>${bestLine}</div>`;
    // 라운드별 점수표(팀 × 라운드, 칸마다 맞힌 개수와 설명한 사람)
    const turns = sum.turns || [];
    const rounds = Array.from({ length: sum.rounds || 0 }, (_, r) => r);
    const cell = (k, r) => {
      const x = turns.find((t) => t.team === k && t.round === r);
      return x ? `<td><b>${x.ok}</b><span>${esc(x.explainer ? x.explainer.nick : '방장 폰')}</span></td>` : '<td class="none">–</td>';
    };
    const table = `<table class="gs-rtable"><thead><tr><th></th>${rounds.map((r) => `<th>${r + 1}라운드</th>`).join('')}<th>합계</th></tr></thead><tbody>${teams
      .slice()
      .sort((a, b) => a.k - b.k)
      .map((t) => `<tr class="t${t.k}"><th>${shapeSVG(t.k)}${esc(t.name)}</th>${rounds.map((r) => cell(t.k, r)).join('')}<td class="sum">${fmt(t.score)}</td></tr>`)
      .join('')}</tbody></table>`;
    return { title, body: body.replace(/<\/div>$/, `${table}</div>`), note: '정답 1개에 1점이에요. 이긴 팀원은 모두 같은 순위로 파티 포인트를 받아요.' };
  },

  myResult(L, pid) {
    const sum = L.summary || {};
    const t = (sum.teams || []).find((x) => x.members.some((p) => p.pid === pid));
    if (!t) return null;
    return `<div class="rank">${t.rank}위</div><p class="lead">${esc(t.name)} · ${fmt(t.score)}점</p>`;
  },

  resultHTML(L) {
    const sum = L.summary || {};
    const name = (k) => ((sum.teams || []).find((t) => t.k === k) || {}).name || '';
    return `<section class="sec"><h2>차례별 기록</h2><ul class="pr-list gs-plist">${(sum.turns || [])
      .map(
        (x) =>
          `<li><p>R${x.round + 1} · ${esc(name(x.team))} · 설명 ${esc(x.explainer ? x.explainer.nick : '방장 폰')}</p><b>${x.ok}개 맞힘${x.pass ? ` · 패스 ${x.pass}` : ''}</b><span>${x.words
            .filter((w) => w.ok)
            .map((w) => esc(w.w))
            .join(' · ')}</span></li>`,
      )
      .join('')}</ul></section>`;
  },

  cards() {
    return [
      { id: 'gesture', label: '몸으로 말해요 결과 카드 만들기' },
      { id: 'rank', label: '순위 카드 만들기' },
    ];
  },

  makeCard(id, L, S, pid) {
    if (id !== 'gesture') return null;
    const sum = L.summary || {};
    return makeGestureCard({ teams: sum.teams || [], turns: sum.turns || [], best: sum.best, label: S.label, ended: L.ended || Date.now(), summary: this.summaryText(sum), meId: pid });
  },
};
