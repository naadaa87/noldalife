// 첫 화면·게임 상세에 붙는 회원 기능: 오늘의 밸런스, 내 등급, 주간 순위, 최근 글
import { $, $$, esc, store } from './util.js';
import { api, me, avatar, lvTag, showReward } from './api.js';
import { mountRecent } from './community.js';

async function todayBalance() {
  const el = $('#today-box');
  if (!el) return;
  const d = await api('/api/daily');
  if (d.error) {
    el.innerHTML = '<p class="muted">오늘의 질문을 불러오지 못했어요.</p>';
    return;
  }
  const m = await me();
  const localKey = `pan.daily.${d.day}`;
  const paint = (st) => {
    const my = st.my != null ? st.my : store.get(localKey, null);
    const total = st.counts[0] + st.counts[1];
    const pct = (i) => (total ? Math.round((st.counts[i] / total) * 100) : 50);
    const done = my != null;
    el.innerHTML = `<div class="today-q${done ? ' done' : ''}">
      ${[st.a, st.b].map((t, i) => `<button type="button" data-bal="${i}" class="${my === i ? 'on' : ''}" ${done ? 'disabled' : ''}><b>${esc(t)}</b>${done ? `<span class="pct">${pct(i)}%</span><i style="width:${pct(i)}%"></i>` : ''}</button>`).join('<span class="vs">vs</span>')}
    </div>
    <p class="hint">${done ? `${total.toLocaleString()}명이 골랐어요.${m.user ? '' : ' <a href="/login">로그인</a>하면 내 선택이 집계에 들어가고 포인트도 받아요.'}` : '하나를 고르면 다른 사람들의 선택이 보여요. 질문은 매일 바뀌어요.'} <a href="/go/balance">밸런스게임 더 하기 ›</a></p>`;
    $$('[data-bal]', el).forEach((b) => (b.onclick = async () => {
      const pick = Number(b.dataset.bal);
      if (!m.user) {
        store.set(localKey, pick);
        return paint(st);
      }
      const r = await api('/api/daily', { method: 'POST', body: { pick } });
      if (r.error) return paint(st);
      showReward(r.reward);
      paint(r);
    }));
  };
  paint(d);
}

async function memberStrip() {
  const el = $('#home-me');
  if (!el) return;
  const m = await me();
  if (!m.user) {
    el.innerHTML = `<div class="join-band"><div><b>놀수록 쌓여요</b><p>출석하고, 게임하고, 글 쓰면 포인트가 쌓이고 등급이 올라가요. 뱃지 ${el.dataset.badges}개도 모아 보세요.</p></div><div class="btn-row"><a class="btn coral" href="/join">무료로 가입하기</a><a class="btn" href="/level">등급·포인트 안내</a></div></div>`;
    return;
  }
  const u = m.user;
  const l = u.level;
  const pct = l.next ? Math.max(3, Math.min(100, Math.round(((u.points - l.min) / (l.next.min - l.min)) * 100))) : 100;
  const full = await api('/api/me/full');
  const ms = full.error ? [] : full.profile.missions;
  el.innerHTML = `<div class="me-band"><a class="me-band-id" href="/me">${avatar(u, 44)}<span><b>${esc(u.nick)}</b><small>${lvTag(l.lv, l.name)} · ${u.points.toLocaleString()}P${l.next ? ` · 다음 등급까지 ${(l.next.min - u.points).toLocaleString()}P` : ''}</small></span></a>
    <div class="bar"><i style="width:${pct}%"></i></div>
    <ul class="missions mini">${ms.map((x) => `<li class="${x.done ? 'done' : ''}"><span class="mk">${x.done ? '✓' : ''}</span><span class="mt">${x.href && !x.done ? `<a href="${x.href}">${esc(x.label)}</a>` : esc(x.label)}<small>${x.have}/${x.need}</small></span></li>`).join('')}</ul></div>`;
}

async function rankPreview() {
  const el = $('#home-rank');
  if (!el) return;
  const r = await api('/api/rank?kind=week');
  if (r.error || !r.rows.length) {
    el.innerHTML = '<p class="muted">이번 주 순위가 아직 비어 있어요. 첫 주인공이 되어 보세요.</p>';
    return;
  }
  el.innerHTML = `<ol class="rank-list small">${r.rows.slice(0, 5).map((x, i) => `<li class="${i < 3 ? `top t${i + 1}` : ''}"><span class="no">${i + 1}</span>${avatar(x, 28)}<span class="who"><b>${esc(x.nick)}</b><small>Lv.${x.lv} ${esc(x.lvName)}</small></span><b class="val">${Number(x.value).toLocaleString()}P</b></li>`).join('')}</ol>`;
}

export function initHomeMember() {
  todayBalance();
  memberStrip();
  let t = 0;
  document.addEventListener('pan:points', () => {
    clearTimeout(t);
    t = setTimeout(memberStrip, 500);
  });
  rankPreview();
  mountRecent($('#home-posts'));
}
export function initDetailMember() {
  const el = $('#game-posts');
  if (el) mountRecent(el, el.dataset.game);
}
