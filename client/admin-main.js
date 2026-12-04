// 놀다 관리 화면(/admin) — 요약, 회원, 게시판, 신고, 기록, 이용 통계, 공간 페이지, 파트너 신청, 의견, 설정, 관리 기록
import { qrSVG } from './qr.js';
import { GAMES } from '../content/catalog.mjs';
import { PANES } from './admin-members.js';
import { kpiPane, bookPane, seoPane } from './admin-nolda.js';
Object.assign(PANES, { kpi: kpiPane, book: bookPane, seo: seoPane });

const root = document.getElementById('admin');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const KEY = 'pan.adminKey';
let key = sessionStorage.getItem(KEY) || '';
let tab = 'kpi';
let who = { name: '', role: 'admin' };

async function api(path, opt = {}) {
  const headers = { 'content-type': 'application/json', ...(opt.headers || {}) };
  if (key) headers['x-admin-key'] = key;
  const res = await fetch(`/api/admin/${path}`, { ...opt, credentials: 'same-origin', headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `오류 ${res.status}`);
  return data;
}
const date = (t) => new Date(t).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' });

function login(msg = '') {
  root.innerHTML = `<div class="panel" style="max-width:420px;margin:40px auto"><h2>관리자 로그인</h2>
    <p class="hint">Cloudflare에 넣어 둔 ADMIN_KEY 값을 입력하세요. 이 탭을 닫으면 다시 입력해야 해요.<br>관리자·운영진 역할을 받은 회원은 <a href="/login?next=/admin">놀다에 로그인</a>한 채로 이 화면을 열면 바로 들어와요.</p>
    <form id="lf" style="margin-top:12px;display:grid;gap:10px"><input class="inp" type="password" id="k" autocomplete="current-password" placeholder="관리자 비밀번호"><button class="btn coral big">들어가기</button><p class="err">${esc(msg)}</p></form></div>`;
  document.getElementById('lf').onsubmit = async (e) => {
    e.preventDefault();
    key = document.getElementById('k').value.trim();
    try {
      who = await api('whoami');
      sessionStorage.setItem(KEY, key);
      render();
    } catch (err) {
      login(err.message);
    }
  };
}

function tabs() {
  const ALL = [['kpi', 'KPI'], ['book', '행사 예약'], ['dash', '회원 요약'], ['members', '회원'], ['posts', '게시판'], ['reports', '신고'], ['scores', '기록'], ['stats', '이용 통계'], ['places', '공간 페이지'], ['partners', '파트너 신청'], ['feedback', '의견'], ['seo', '검색 노출'], ['settings', '설정'], ['log', '관리 기록']];
  const T = who.role === 'admin' ? ALL : ALL.filter(([k]) => ['dash', 'posts', 'reports'].includes(k));
  if (!T.some(([k]) => k === tab)) tab = 'dash';
  return `<div class="adm-tools" style="justify-content:space-between"><span class="muted"><b>${esc(who.name)}</b> · ${who.role === 'admin' ? '관리자' : '운영진'}</span><a href="#" data-out class="tbtn">나가기</a></div><nav class="adm-tabs">${T.map(([k, l]) => `<button type="button" data-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join('')}</nav><div id="pane"></div>`;
}

async function render() {
  root.innerHTML = tabs();
  root.querySelectorAll('[data-tab]').forEach((a) => (a.onclick = (e) => {
    e.preventDefault();
    tab = a.dataset.tab;
    render();
  }));
  root.querySelector('[data-out]').onclick = (e) => {
    e.preventDefault();
    sessionStorage.removeItem(KEY);
    key = '';
    location.href = '/';
  };
  const pane = document.getElementById('pane');
  pane.innerHTML = '<p class="muted">불러오는 중이에요…</p>';
  try {
    if (PANES[tab]) await PANES[tab](pane, { api, role: who.role, render });
    else if (tab === 'stats') await stats(pane);
    else if (tab === 'places') await places(pane);
    else if (tab === 'partners') await partners(pane);
    else await feedback(pane);
  } catch (err) {
    if (/비밀번호|권한이 필요/.test(err.message)) return login(err.message);
    pane.innerHTML = `<p class="err">${esc(err.message)}</p>`;
  }
}

async function stats(pane) {
  const s = await api('summary');
  const max = Math.max(1, ...s.days.map((d) => d.n));
  const name = (k) => {
    const [a, b] = k.split(':');
    const g = GAMES.find((x) => x.slug === b);
    return `${esc(a)}${b ? ` · ${esc(g ? g.name : b)}` : ''}`;
  };
  pane.innerHTML = `
  <div class="facts" style="grid-template-columns:repeat(3,1fr)"><div><dt>새 파트너 신청</dt><dd>${s.newPartners}건</dd></div><div><dt>쌓인 의견</dt><dd>${s.feedback}건</dd></div><div><dt>최근 30일 방 게임 판 수</dt><dd>${s.plays.reduce((a, b) => a + b.n, 0)}판</dd></div></div>
  <div class="panel"><h2>최근 30일 게임·도구 시작 횟수(날짜별)</h2>
    <div style="display:flex;align-items:flex-end;gap:3px;height:140px;margin-top:12px">${s.days.map((d) => `<div title="${d.day} ${d.n}회" style="flex:1;background:var(--coral);border-radius:4px 4px 0 0;height:${Math.max(3, (d.n / max) * 100)}%"></div>`).join('') || '<p class="muted">아직 기록이 없어요.</p>'}</div></div>
  <div class="panel"><h2>많이 쓴 것(최근 30일)</h2><table class="policy" style="width:100%;margin-top:8px"><tr><th>항목</th><th>횟수</th></tr>${s.events.map((e) => `<tr><td>${name(e.key)}</td><td>${e.n}</td></tr>`).join('')}</table>
  <p class="hint">play: 게임·도구 시작 · rec: 추천 클릭 · up/down: 재밌었어요/별로였어요 · src: QR 등 유입 경로 · penalty: 벌칙 수위</p></div>
  <div class="panel"><h2>방 게임(최근 30일)</h2><table class="policy" style="width:100%;margin-top:8px"><tr><th>게임</th><th>판 수</th><th>참여 인원 합</th></tr>${s.plays.map((p) => `<tr><td>${esc(p.game)}</td><td>${p.n}</td><td>${p.people || 0}</td></tr>`).join('') || '<tr><td colspan="3">아직 없어요</td></tr>'}</table></div>`;
}

function placeForm(p = {}) {
  const v = (k) => esc(p[k] || '');
  const games = Array.isArray(p.games) ? p.games.join(', ') : (() => { try { return JSON.parse(p.games || '[]').join(', '); } catch { return ''; } })();
  return `<form class="form panel" id="pf">
    <h2>${p.slug ? '공간 고치기' : '새 공간 만들기'}</h2>
    <label><span>주소 이름 <em>*</em> (영문 소문자·숫자·하이픈)</span><input class="inp" name="slug" value="${v('slug')}" ${p.slug ? 'readonly' : ''} placeholder="예: hongdae-party-1"></label>
    <label><span>공간 이름 <em>*</em></span><input class="inp" name="name" value="${v('name')}" maxlength="40"></label>
    <label><span>종류</span><input class="inp" name="kind" value="${v('kind')}" placeholder="파티룸, 게스트하우스 등"></label>
    <label><span>환영 문구</span><input class="inp" name="intro" value="${v('intro')}" maxlength="200"></label>
    <label><span>추천 게임(쉼표로)</span><input class="inp" name="games" value="${esc(games)}"><small class="hint">쓸 수 있는 값: ${GAMES.map((g) => g.slug).join(', ')}</small></label>
    <label><span>매장 이용안내 주소</span><input class="inp" name="guide_url" value="${v('guide_url')}" placeholder="https://"></label>
    <label><span>카카오톡 문의 주소</span><input class="inp" name="kakao_url" value="${v('kakao_url')}" placeholder="https://pf.kakao.com/..."></label>
    <label><span>전화번호(선택)</span><input class="inp" name="phone" value="${v('phone')}"></label>
    <label><span>TV 자리 코드(선택)</span><input class="inp" name="spot" value="${v('spot')}" placeholder="예: S-0042-A"><small class="hint">TV를 /tv?spot=자리코드 로 열어 두면 이 페이지에서 바로 그 TV 방으로 들어가요.</small></label>
    <label><span>매장 안내 문구</span><input class="inp" name="notice" value="${v('notice')}" maxlength="200"></label>
    <label class="check"><input type="checkbox" name="active" ${p.active === 0 ? '' : 'checked'}><span>공개</span></label>
    <p class="err" id="pf-err"></p>
    <div class="btn-row"><button class="btn coral">저장</button><button class="btn" type="button" id="pf-cancel">닫기</button></div>
  </form>`;
}

async function places(pane) {
  const { rows } = await api('places');
  const origin = location.origin;
  pane.innerHTML = `<div class="btn-row" style="margin-bottom:12px"><button class="btn coral" id="new">+ 새 공간</button></div><div id="edit"></div>
  <div class="gcards">${rows
    .map((p) => {
      const url = `${origin}/place/${p.slug}?src=qr`;
      return `<div class="gcard" style="cursor:default"><span class="gtop">${esc(p.kind || '')}${p.active ? '' : ' · 비공개'}</span><h3>${esc(p.name)}</h3>
      <div style="width:150px">${qrSVG(url, { margin: 1 })}</div>
      <p style="font-size:13px;word-break:break-all">${esc(url)}</p>
      <div class="btn-row"><a class="btn sm" href="/place/${esc(p.slug)}" target="_blank">열기</a><button class="btn sm" data-edit="${esc(p.slug)}">고치기</button><button class="btn sm" data-print="${esc(p.slug)}">QR 인쇄</button><button class="btn sm ghost" data-del="${esc(p.slug)}">지우기</button></div></div>`;
    })
    .join('')}</div>`;
  const edit = (p) => {
    const box = document.getElementById('edit');
    box.innerHTML = placeForm(p);
    box.scrollIntoView({ behavior: 'smooth' });
    document.getElementById('pf-cancel').onclick = () => (box.innerHTML = '');
    document.getElementById('pf').onsubmit = async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const body = Object.fromEntries(fd.entries());
      body.active = !!fd.get('active');
      try {
        await api('places', { method: 'POST', body: JSON.stringify(body) });
        render();
      } catch (err) {
        document.getElementById('pf-err').textContent = err.message;
      }
    };
  };
  document.getElementById('new').onclick = () => edit({});
  pane.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => edit(rows.find((r) => r.slug === b.dataset.edit))));
  pane.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
    if (!confirm('이 공간 페이지를 지울까요? 붙여 둔 QR은 더 이상 열리지 않아요.')) return;
    await api(`places/${b.dataset.del}`, { method: 'DELETE' });
    render();
  }));
  pane.querySelectorAll('[data-print]').forEach((b) => (b.onclick = () => {
    const p = rows.find((r) => r.slug === b.dataset.print);
    const url = `${origin}/place/${p.slug}?src=qr`;
    const w = window.open('', '_blank');
    const card = `<div class="c"><div class="t"><b>판</b>깔아</div><h2>QR 찍고<br>바로 한 판</h2><div class="q">${qrSVG(url, { margin: 1 })}</div><p>${esc(p.name)}<br>앱 설치·회원가입 없이 바로 시작</p></div>`;
    w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(p.name)} QR</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&family=Gothic+A1:wght@700;900&display=swap"><style>@page{size:A4;margin:10mm}body{font-family:'Gothic A1',sans-serif;margin:0}.g{display:grid;grid-template-columns:1fr 1fr;gap:6mm}.c{border:1.5px dashed #bbb;border-radius:8px;height:132mm;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4mm;padding:6mm}.t{font-family:'Black Han Sans';font-size:22px}.t b{color:#ee5a36;font-weight:400}h2{font-family:'Black Han Sans';font-weight:400;font-size:30px;line-height:1.1;margin:0;color:#ee5a36}.q{width:52mm}.q svg{width:100%;height:auto}p{margin:0;font-weight:700;color:#464a52;font-size:13px}</style></head><body><div class="g">${card.repeat(4)}</div><script>setTimeout(()=>print(),600)<\/script></body></html>`);
    w.document.close();
  }));
}

async function partners(pane) {
  const { rows } = await api('partners');
  const S = { new: '새 신청', contacted: '연락함', done: '완료' };
  pane.innerHTML = rows.length
    ? `<table class="policy" style="width:100%"><tr><th>받은 날</th><th>공간</th><th>지역</th><th>담당자·연락처</th><th>내용</th><th>상태</th><th></th></tr>${rows
        .map((r) => `<tr><td>${date(r.created)}</td><td><b>${esc(r.name)}</b><br>${esc(r.kind)}</td><td>${esc(r.area)}</td><td>${esc(r.person)}<br>${esc(r.contact)}</td><td>${esc(r.memo)}</td><td><select data-st="${r.id}">${Object.entries(S).map(([k, l]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${l}</option>`).join('')}</select></td><td><button class="btn sm ghost" data-del="${r.id}">지우기</button></td></tr>`)
        .join('')}</table><p class="hint">상담이 끝난 신청은 개인정보 처리방침에 따라 지워 주세요(1년이 지나면 자동으로 지워져요).</p>`
    : '<p class="muted">아직 신청이 없어요.</p>';
  pane.querySelectorAll('[data-st]').forEach((s) => (s.onchange = () => api(`partners/${s.dataset.st}`, { method: 'POST', body: JSON.stringify({ status: s.value }) })));
  pane.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
    if (!confirm('이 신청을 지울까요?')) return;
    await api(`partners/${b.dataset.del}`, { method: 'DELETE' });
    render();
  }));
}

async function feedback(pane) {
  const { rows } = await api('feedback');
  pane.innerHTML = rows.length
    ? `<div style="display:grid;gap:8px">${rows.map((r) => `<div class="panel"><div class="kv"><span class="muted" style="font-size:13px">${date(r.created)} · ${esc(r.page || '')}</span><button class="btn sm ghost" data-del="${r.id}">지우기</button></div><p style="white-space:pre-wrap">${esc(r.text)}</p></div>`).join('')}</div>`
    : '<p class="muted">아직 의견이 없어요.</p>';
  pane.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
    await api(`feedback/${b.dataset.del}`, { method: 'DELETE' });
    render();
  }));
}

// 키가 있거나, 관리자·운영진으로 로그인한 회원이면 바로 들어간다
api('whoami')
  .then((w) => {
    who = w;
    render();
  })
  .catch(() => login());
