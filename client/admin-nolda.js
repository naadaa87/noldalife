// 관리 화면 3부: KPI(방문·조회·페이지뷰·예약·전환), 행사 예약 관리, 검색 노출(SEO)
import { GAMES } from '../content/catalog.mjs';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => (n == null ? '-' : Number(n).toLocaleString('ko-KR'));
const kst = (d = 0) => new Date(Date.now() + 9 * 3600000 + d * 86400000).toISOString().slice(0, 10);
const gname = (slug) => (GAMES.find((g) => g.slug === slug) || {}).name || slug;
const pageName = (p) => {
  const m = p.match(/^(?:\/(en|zh|ja))?\/games\/([\w-]+)$/);
  if (m) return `${m[1] ? `[${m[1].toUpperCase()}] ` : ''}게임 · ${gname(m[2])}`;
  const NAMES = { '/': '홈', '/games': '게임 찾기', '/room': 'TV로 같이하기', '/solo': '혼자 놀기', '/tools': '도구', '/planner': '모임 플래너', '/book': '행사 예약', '/community': '커뮤니티', '/rank': '랭킹', '/search': '검색', '/about': '놀다 소개', '/en/': '영어 홈', '/zh/': '중국어 홈', '/ja/': '일본어 홈' };
  return NAMES[p] || p;
};
const SRC = { direct: '직접 방문·북마크', naver: '네이버', google: '구글', 'daum·kakao': '다음·카카오', bing: '빙', instagram: '인스타그램', facebook: '페이스북', youtube: '유튜브', x: 'X(트위터)', threads: '스레드', chatgpt: 'ChatGPT', perplexity: 'Perplexity', claude: 'Claude', gemini: 'Gemini' };
const srcName = (s) => (s.startsWith('utm:') ? `캠페인 · ${s.slice(4)}` : SRC[s] || s);
const DEV = { mobile: '휴대폰', tablet: '태블릿', desktop: 'PC' };
const LANG = { ko: '한국어', en: '영어', zh: '중국어', ja: '일본어' };
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const delta = (a, b) => {
  if (!b) return a ? '<span class="kd up">새로 생김</span>' : '<span class="kd">-</span>';
  const p = Math.round(((a - b) / b) * 1000) / 10;
  return `<span class="kd ${p > 0 ? 'up' : p < 0 ? 'down' : ''}">${p > 0 ? '▲' : p < 0 ? '▼' : ''} ${Math.abs(p)}%</span>`;
};

// 한 가지 값만 그리는 막대(세로). 막대 위에 올리면 날짜와 값이 보인다.
function colChart(rows, key, label, unit = '') {
  const max = Math.max(1, ...rows.map((r) => r[key]));
  const many = rows.length > 31;
  return `<div class="kc" role="img" aria-label="${esc(label)}">${rows
    .map((r, i) => `<div class="kc-c" tabindex="0"><i style="height:${Math.max(r[key] ? 2 : 0, (r[key] / max) * 100)}%"></i><span class="kc-tip"><b>${fmt(r[key])}${unit}</b>${esc(r.label)}</span>${!many && (rows.length <= 14 || i % Math.ceil(rows.length / 10) === 0) ? `<em>${esc(r.short)}</em>` : ''}</div>`)
    .join('')}</div>`;
}
function hbars(rows, label, val, sub) {
  if (!rows.length) return '<p class="hint">아직 기록이 없어요.</p>';
  const max = Math.max(1, ...rows.map(val));
  return `<div class="kb">${rows.map((r) => `<div><span title="${esc(label(r))}">${esc(label(r))}</span><i><s style="width:${(val(r) / max) * 100}%"></s></i><b>${fmt(val(r))}${sub ? `<small>${esc(sub(r))}</small>` : ''}</b></div>`).join('')}</div>`;
}
const share = (n, total) => (total ? `${Math.round((n / total) * 1000) / 10}%` : '0%');

let range = { from: kst(-6), to: kst(0) };
export async function kpiPane(pane, { api }) {
  pane.innerHTML = '<p class="hint">불러오는 중이에요…</p>';
  const d = await api(`kpi?from=${range.from}&to=${range.to}`);
  const c = d.cur;
  const p = d.prev;
  const card = (label, a, b, hint = '') => `<div><small>${label}</small><b>${fmt(a)}</b>${delta(a, b)}${hint ? `<small class="kh">${hint}</small>` : ''}</div>`;
  const daily = d.daily.map((r) => ({ ...r, label: `${r.day} (${WD[new Date(`${r.day}T00:00:00Z`).getUTCDay()]})`, short: r.day.slice(5).replace('-', '/') }));
  const hours = Array.from({ length: 24 }, (_, h) => ({ hr: h, n: (d.hourly.find((x) => x.hr === h) || {}).n || 0, label: `${h}시`, short: h % 3 ? '' : `${h}시` }));
  const wds = WD.map((w, i) => ({ n: (d.weekday.find((x) => x.wd === i) || {}).pv || 0, label: `${w}요일`, short: w }));
  const totalSess = d.sources.reduce((a, b) => a + b.s, 0);
  const devSess = d.devices.reduce((a, b) => a + b.s, 0);
  const f0 = d.funnel[0][1] || 0;
  const bs = Object.fromEntries(d.book.status.map((x) => [x.status, x.n]));
  const bookTotal = d.book.status.reduce((a, b) => a + b.n, 0);
  pane.innerHTML = `
  <div class="kpi-bar">
    <div class="seg">${[['오늘', 0, 0], ['어제', -1, -1], ['7일', -6, 0], ['30일', -29, 0], ['90일', -89, 0]].map(([l, a, b]) => `<button type="button" data-r="${a},${b}" aria-pressed="${range.from === kst(a) && range.to === kst(b)}">${l}</button>`).join('')}</div>
    <label>시작 <input type="date" id="k-from" value="${d.from}"></label><label>끝 <input type="date" id="k-to" value="${d.to}"></label><button type="button" class="btn sm" id="k-go">보기</button>
    <button type="button" class="btn sm" id="k-csv">CSV 받기</button>
  </div>
  <p class="hint">${d.from} ~ ${d.to} (${d.len}일) · 비교 기간 ${d.pfrom} ~ ${d.pto}. 방문 기록은 이름·연락처 없이 기기마다 무작위 번호로만 세고, 검색 로봇은 빼요.</p>
  <h3 class="kt">방문</h3>
  <div class="adm-cards">
    ${card('방문자(순)', c.uv, p.uv, '같은 기기는 한 번')}
    ${card('신규 방문자', c.newv, p.newv)}
    ${card('방문(세션)', c.sess, p.sess)}
    ${card('페이지뷰', c.pv, p.pv)}
    ${card('세션당 페이지', c.pps, p.pps)}
    ${card('한 페이지만 보고 나감', c.bounce, p.bounce, '% · 낮을수록 좋아요')}
    ${card('로그인 회원 방문', c.members, p.members)}
    ${card('회원가입', c.joins, p.joins)}
    ${card('가입 전환율', c.sess ? Math.round((c.joins / c.sess) * 10000) / 100 : 0, p.sess ? Math.round((p.joins / p.sess) * 10000) / 100 : 0, '% · 가입 ÷ 세션')}
    ${card('외국어 페이지 방문자', (d.langs.filter((x) => x.lang !== 'ko').reduce((a, b) => a + b.uv, 0)), 0)}
  </div>
  <h3 class="kt">이용·조회</h3>
  <div class="adm-cards">
    ${card('게임 시작', c.plays, p.plays)}
    ${card('TV 큰 화면 열기', c.tv, p.tv)}
    ${card('혼자 놀기 시작', c.solo, p.solo)}
    ${card('찜하기', c.favs, p.favs)}
    ${card('공유하기', c.shares, p.shares)}
    ${card('모임 진행표 만들기', c.plans, p.plans)}
    ${card('검색', c.searches, p.searches)}
    ${card('결과 없는 검색', c.zero, p.zero, '게임·글 보충 후보')}
    ${card('새 글', c.posts, p.posts)}
    ${card('새 댓글', c.comments, p.comments)}
  </div>
  <h3 class="kt">행사 예약</h3>
  <div class="adm-cards">
    ${card('예약 신청', c.books, p.books)}
    ${card('확정·완료', c.booksOk, p.booksOk)}
    ${card('예약 화면 조회', c.bookOpen, p.bookOpen)}
    ${card('신청 전환율', c.bookOpen ? Math.round((c.books / c.bookOpen) * 1000) / 10 : 0, p.bookOpen ? Math.round((p.books / p.bookOpen) * 1000) / 10 : 0, '% · 신청 ÷ 예약 화면 조회')}
    ${card('지금 처리할 신청', bs.new || 0, 0, '상태가 ‘접수’인 것')}
  </div>
  <div class="adm-grid">
    <div class="panel wide"><h2>날짜별 방문자</h2>${colChart(daily, 'uv', '날짜별 방문자', '명')}</div>
    <div class="panel"><h2>날짜별 페이지뷰</h2>${colChart(daily, 'pv', '날짜별 페이지뷰', '회')}</div>
    <div class="panel"><h2>날짜별 게임 시작</h2>${colChart(daily, 'play', '날짜별 게임 시작', '회')}</div>
    <div class="panel"><h2>시간대별 페이지뷰(한국 시간)</h2>${colChart(hours, 'n', '시간대별 페이지뷰', '회')}</div>
    <div class="panel"><h2>요일별 페이지뷰</h2>${colChart(wds, 'n', '요일별 페이지뷰', '회')}</div>
    <div class="panel"><h2>들어온 경로</h2>${hbars(d.sources, (r) => srcName(r.src), (r) => r.s, (r) => share(r.s, totalSess))}<p class="hint">세션 기준. 광고·SNS 링크에 ?utm_source=이름 을 붙이면 캠페인별로 나뉘어 보여요.</p></div>
    <div class="panel"><h2>단계별 전환</h2>${hbars(d.funnel, (r) => r[0], (r) => r[1], (r) => share(r[1], f0))}<p class="hint">방문 대비 비율이에요. 회원가입과 예약은 같은 기간 전체 건수예요.</p></div>
    <div class="panel"><h2>많이 본 페이지</h2>${hbars(d.pages.slice(0, 15), (r) => pageName(r.path), (r) => r.pv, (r) => `${fmt(r.uv)}명`)}</div>
    <div class="panel"><h2>많이 본 게임 소개</h2>${hbars(d.games, (r) => pageName(r.path), (r) => r.pv)}</div>
    <div class="panel"><h2>많이 시작한 게임·도구</h2>${hbars(d.plays, (r) => gname(r.k), (r) => r.n, (r) => `${fmt(r.uv)}명`)}</div>
    <div class="panel"><h2>기기</h2>${hbars(d.devices, (r) => DEV[r.dev] || r.dev, (r) => r.s, (r) => share(r.s, devSess))}</div>
    <div class="panel"><h2>언어</h2>${hbars(d.langs, (r) => LANG[r.lang] || r.lang, (r) => r.pv, (r) => `${fmt(r.uv)}명`)}</div>
    <div class="panel"><h2>나라</h2>${hbars(d.countries, (r) => r.ctry || '알 수 없음', (r) => r.uv)}</div>
    <div class="panel"><h2>많이 찾은 검색어</h2>${hbars(d.searches, (r) => r.k, (r) => r.n)}</div>
    <div class="panel"><h2>결과가 없던 검색어</h2>${hbars(d.zero, (r) => r.k, (r) => r.n)}<p class="hint">자주 나오면 게임 별칭이나 새 글로 채워 주세요.</p></div>
    <div class="panel"><h2>예약 신청 상태</h2>${hbars(d.book.status, (r) => d.labels.status[r.status] || r.status, (r) => r.n, (r) => share(r.n, bookTotal))}</div>
    <div class="panel"><h2>예약 행사 종류</h2>${hbars(d.book.kind, (r) => r.kind || '미정', (r) => r.n, (r) => `${fmt(r.people || 0)}명 규모`)}</div>
  </div>
  <details class="panel" style="margin-top:14px"><summary><b>날짜별 표로 보기</b></summary><table class="policy" style="width:100%;margin-top:8px"><tr><th>날짜</th><th>방문자</th><th>신규</th><th>세션</th><th>페이지뷰</th><th>게임 시작</th><th>검색</th></tr>${daily.map((r) => `<tr><td>${r.label}</td><td>${fmt(r.uv)}</td><td>${fmt(r.newv)}</td><td>${fmt(r.sess)}</td><td>${fmt(r.pv)}</td><td>${fmt(r.play)}</td><td>${fmt(r.search)}</td></tr>`).join('')}</table></details>`;
  const reload = () => kpiPane(pane, { api });
  pane.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => {
    const [a, z] = b.dataset.r.split(',').map(Number);
    range = { from: kst(a), to: kst(z) };
    reload();
  }));
  pane.querySelector('#k-go').onclick = () => {
    range = { from: pane.querySelector('#k-from').value || range.from, to: pane.querySelector('#k-to').value || range.to };
    reload();
  };
  pane.querySelector('#k-csv').onclick = () => {
    const head = '날짜,방문자,신규 방문자,세션,페이지뷰,게임 시작,검색\n';
    const body = daily.map((r) => [r.day, r.uv, r.newv, r.sess, r.pv, r.play, r.search].join(',')).join('\n');
    const pages = '\n\n페이지,페이지뷰,방문자\n' + d.pages.map((r) => `"${pageName(r.path).replace(/"/g, '""')}",${r.pv},${r.uv}`).join('\n');
    const src = '\n\n유입 경로,세션\n' + d.sources.map((r) => `"${srcName(r.src)}",${r.s}`).join('\n');
    const blob = new Blob(['﻿' + head + body + pages + src], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `nolda-kpi-${d.from}_${d.to}.csv`;
    a.click();
  };
}

// ───────── 행사 예약 관리 ─────────
let bst = { status: '', q: '' };
export async function bookPane(pane, { api }) {
  const d = await api(`book?status=${bst.status}&q=${encodeURIComponent(bst.q)}`);
  const L = d.labels;
  const cnt = Object.fromEntries(d.counts.map((x) => [x.status, x.n]));
  const tel = (p) => (p ? p.replace(/^(\d{3})(\d{3,4})(\d{4})$/, '$1-$2-$3') : '');
  pane.innerHTML = `<div class="adm-tools"><div class="seg"><button type="button" data-st="" aria-pressed="${!bst.status}">전체</button>${Object.entries(L.status).map(([k, v]) => `<button type="button" data-st="${k}" aria-pressed="${bst.status === k}">${v} ${cnt[k] || 0}</button>`).join('')}</div>
  <form id="bq" style="display:flex;gap:6px"><input class="inp" name="q" value="${esc(bst.q)}" placeholder="이름·접수번호·단체·연락처"><button class="btn sm">찾기</button></form><button type="button" class="btn sm" id="bcsv">CSV 받기</button></div>
  ${d.rows.length ? `<div class="book-list">${d.rows.map((r) => `<div class="panel book-row" data-id="${r.id}">
    <div class="br-h"><b>${esc(r.code)}</b><span class="tag">${esc(L.type[r.type] || r.type)}</span><span class="muted">${new Date(r.created).toLocaleString('ko-KR', { dateStyle: 'short', timeStyle: 'short' })}</span>
    <select data-status>${Object.entries(L.status).map(([k, v]) => `<option value="${k}"${k === r.status ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
    <p><b>${esc(r.name)}</b>${r.org ? ` · ${esc(r.org)}` : ''} · ${r.phone ? `<a href="tel:${esc(r.phone)}">${esc(tel(r.phone))}</a>` : ''} ${r.email ? `<a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ''}</p>
    <p class="muted">${esc(r.kind || '종류 미정')} · ${esc(r.event_date || '날짜 미정')} · ${r.people ? `${fmt(r.people)}명` : '인원 미정'} · ${esc(r.place || '장소 미정')}${r.src ? ` · 경로 ${esc(r.src)}` : ''}</p>
    ${r.msg ? `<p class="br-msg">${esc(r.msg)}</p>` : ''}
    <div style="display:flex;gap:6px;margin-top:8px"><input class="inp" data-memo value="${esc(r.memo)}" placeholder="운영 메모(신청자에게 보이지 않아요)" style="flex:1"><button type="button" class="btn sm" data-save>저장</button><button type="button" class="tbtn" data-del>지우기</button></div>
  </div>`).join('')}</div>` : '<p class="hint" style="margin-top:14px">해당하는 신청이 없어요.</p>'}
  <p class="hint">예약 신청에 들어 있는 이름·연락처는 개인정보예요. 상담이 끝나면 상태를 ‘진행 완료’나 ‘취소’로 바꿔 두세요. 마지막으로 바꾼 지 1년이 지나면 연락처가 자동으로 지워져요.</p>`;
  const again = () => bookPane(pane, { api });
  pane.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => {
    bst.status = b.dataset.st;
    again();
  }));
  pane.querySelector('#bq').onsubmit = (e) => {
    e.preventDefault();
    bst.q = e.target.q.value.trim();
    again();
  };
  pane.querySelectorAll('.book-row').forEach((row) => {
    const id = row.dataset.id;
    const save = async () => {
      await api(`book/${id}`, { method: 'POST', body: JSON.stringify({ status: row.querySelector('[data-status]').value, memo: row.querySelector('[data-memo]').value }) });
      row.querySelector('[data-save]').textContent = '저장됨';
    };
    row.querySelector('[data-status]').onchange = save;
    row.querySelector('[data-save]').onclick = save;
    row.querySelector('[data-del]').onclick = async () => {
      if (!confirm('이 신청을 완전히 지울까요? 되돌릴 수 없어요.')) return;
      await api(`book/${id}`, { method: 'DELETE' });
      again();
    };
  });
  pane.querySelector('#bcsv').onclick = () => {
    const cols = ['code', 'created', 'type', 'kind', 'status', 'event_date', 'people', 'place', 'name', 'org', 'phone', 'email', 'msg', 'memo'];
    const head = '접수번호,신청일,종류,행사 종류,상태,행사일,인원,장소,이름,단체,전화,이메일,요청 사항,메모\n';
    const val = (r, k) => (k === 'created' ? new Date(r.created).toISOString().slice(0, 10) : k === 'type' ? L.type[r.type] : k === 'status' ? L.status[r.status] : r[k]);
    const body = d.rows.map((r) => cols.map((k) => `"${String(val(r, k) == null ? '' : val(r, k)).replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + head + body], { type: 'text/csv;charset=utf-8' }));
    a.download = `nolda-booking-${kst(0)}.csv`;
    a.click();
  };
}

// ───────── 검색 노출(SEO·GEO·AEO) ─────────
export async function seoPane(pane, { api }) {
  const s = await api('seo');
  const v = s.verify || {};
  const ok = (b) => (b ? '<span class="tag green">완료</span>' : '<span class="tag red">해야 해요</span>');
  pane.innerHTML = `<div class="adm-grid">
  <div class="panel"><h2>기본 상태</h2><table class="policy" style="width:100%;margin-top:8px">
    <tr><td>대표 주소 고정(site.config.mjs 의 url)</td><td>${ok(s.fixed)} ${esc(s.url)}</td></tr>
    <tr><td>구글 서치 콘솔 소유 확인</td><td>${ok(v.google)}</td></tr>
    <tr><td>네이버 서치어드바이저 소유 확인</td><td>${ok(v.naver)}</td></tr>
    <tr><td>빙 웹마스터 도구 소유 확인</td><td>${v.bing ? ok(1) : '<span class="tag">구글에서 가져왔다면 비워 둬도 돼요</span>'}</td></tr>
    <tr><td>다음 웹마스터도구 소유 확인</td><td>${ok(v.daum)}</td></tr>
    <tr><td>사이트맵 주소 수</td><td>${fmt(s.pages)}개 (마지막으로 바뀐 날 ${esc(s.built)})</td></tr>
  </table><p class="hint">소유 확인 값은 GitHub의 site.config.mjs → verify 에 넣고 저장하면 자동으로 다시 배포돼요.</p></div>
  <div class="panel"><h2>검색엔진에 알리기</h2>
    <p>글이나 게임을 고쳐 배포하면 한 시간 안에 바뀐 주소만 네이버와 빙(IndexNow)에 자동으로 알려요. 전체 주소를 다시 보내고 싶을 때만 버튼을 누르세요.</p>
    <p class="hint">${s.last ? `마지막 알림: ${esc(new Date(s.last.ts).toLocaleString('ko-KR'))} · ${fmt(s.last.count)}개 · ${s.last.out.map((x) => `${x.ep.includes('naver') ? '네이버' : 'IndexNow'} ${x.status}`).join(' · ')}` : '아직 알린 기록이 없어요.'}</p>
    <button type="button" class="btn coral" id="inow" style="margin-top:10px">전체 주소 다시 알리기</button><div id="inow-out" class="hint"></div>
    <ul class="hint" style="margin-top:10px;padding-left:18px;display:grid;gap:4px">
      <li>사이트맵: <a href="/sitemap.xml" target="_blank">${esc(s.url)}/sitemap.xml</a> — 구글·네이버·다음·빙에 한 번씩 제출</li>
      <li>RSS: <a href="/feed.xml" target="_blank">/feed.xml</a> — 네이버 서치어드바이저 ‘RSS 제출’</li>
      <li>AI 검색용 요약: <a href="/llms.txt" target="_blank">/llms.txt</a>, 전체 규칙: <a href="/llms-full.txt" target="_blank">/llms-full.txt</a></li>
      <li>IndexNow 키 파일: <a href="/${esc(s.key)}.txt" target="_blank">/${esc(s.key)}.txt</a></li>
    </ul></div>
  <div class="panel wide"><h2>등록 순서(처음 한 번)</h2><ol class="hint" style="padding-left:18px;display:grid;gap:6px">
    <li><b>구글</b>: search.google.com/search-console → 속성 추가 → 왼쪽 ‘도메인’에 nolda.life 입력 → Cloudflare 로그인으로 확인(또는 TXT 값을 DNS에 추가) → Sitemaps에 sitemap.xml 제출</li>
    <li><b>빙</b>: bing.com/webmasters → 구글 계정으로 로그인 → ‘Google Search Console에서 가져오기’ (ChatGPT 검색에도 도움이 돼요)</li>
    <li><b>다음</b>: webmaster.daum.net → 사이트 주소로 PIN 코드 발급 → 받은 ‘#DaumWebMasterTool:…’ 줄을 verify.daum 에 넣기 → 배포 뒤 인증 → 사이트맵·RSS 제출</li>
    <li><b>네이버</b>: searchadvisor.naver.com → 사이트 등록 → HTML 태그를 verify.naver 에 넣기 → 배포 뒤 소유 확인 → 사이트맵·RSS 제출</li>
  </ol></div></div>`;
  pane.querySelector('#inow').onclick = async () => {
    const out = pane.querySelector('#inow-out');
    out.textContent = '보내는 중이에요…';
    try {
      const r = await api('indexnow', { method: 'POST', body: '{}' });
      out.textContent = `주소 ${fmt(r.count)}개를 보냈어요. ${r.out.map((x) => `${x.ep.includes('naver') ? '네이버' : 'IndexNow'} ${x.status}`).join(' · ')} (200·202면 정상)`;
    } catch (e) {
      out.textContent = e.message;
    }
  };
}
