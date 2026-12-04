// 실제 서버(wrangler dev)에 붙어 TV 1대 + 폰 3대로 한 판을 끝까지 돌려 보는 점검 스크립트
// 사용법: npx wrangler dev --var TIMING_SCALE:0.06  → 다른 창에서 node tests/live-check.mjs
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const WS = BASE.replace(/^http/, 'ws');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
function check(cond, label) {
  console.log(`${cond ? '  ok ' : '  FAIL'} ${label}`);
  if (!cond) failures += 1;
}

async function api(path, init) {
  const res = await fetch(BASE + path, init);
  let data = null;
  try {
    data = await res.json();
  } catch {}
  return { status: res.status, data, res };
}

function client(code, role, profile) {
  const c = { msgs: [], state: null, priv: null, welcome: null, closed: null, toasts: [], errors: [] };
  c.ws = new WebSocket(`${WS}/ws/${code}?role=${role}`);
  c.ready = new Promise((resolve) => {
    c.ws.addEventListener('open', () => {
      c.ws.send(JSON.stringify(role === 'tv' ? { t: 'hello' } : { t: 'hello', ...profile }));
      resolve();
    });
  });
  c.ws.addEventListener('message', (ev) => {
    if (ev.data === 'pong') return;
    const m = JSON.parse(ev.data);
    c.msgs.push(m);
    if (m.t === 'state') {
      c.state = m;
      if (c.onState) c.onState(m);
    }
    else if (m.t === 'priv') {
      c.priv = m;
      if (c.onPriv) c.onPriv(m);
    }
    else if (m.t === 'welcome') c.welcome = m;
    else if (m.t === 'toast') c.toasts.push(m.msg);
    else if (m.t === 'error') c.errors.push(m);
  });
  c.ws.addEventListener('close', (ev) => {
    c.closed = ev.code;
  });
  c.sent = [];
  c.send = (m) => {
    c.sent.push(Date.now());
    c.ws.send(JSON.stringify(m));
  };
  // 서버는 한 연결에서 10초에 60번 넘게 보내면 무시한다. 많이 보낸 뒤 중요한 명령 전에는 잠깐 쉰다
  c.calm = async () => {
    for (;;) {
      const recent = c.sent.filter((t) => Date.now() - t < 10500);
      if (recent.length < 45) return;
      await sleep(Math.max(100, recent[0] + 10600 - Date.now()));
    }
  };
  c.until = async (fn, ms = 8000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (fn(c)) return true;
      await sleep(30);
    }
    return false;
  };
  return c;
}

async function playRound(host, players, label) {
  // 문제마다: 첫째는 정답, 둘째는 오답, 셋째는 시간이 끝날 때까지 기다린다
  let questions = 0;
  for (;;) {
    const ok = await host.until((c) => c.state && (c.state.phase === 'result' || (c.state.game && c.state.game.phase === 'q' && c.state.game.i === questions)), 20000);
    if (!ok) {
      check(false, `${label}: 다음 문제를 기다리다 시간 초과`);
      return;
    }
    if (host.state.phase === 'result') break;
    const g = host.state.game;
    check(g.correct === null, `${label}: Q${g.i + 1} 문제 중에는 정답이 공개되지 않음`);
    players[0].send({ t: 'ans', v: 0 });
    players[1].send({ t: 'ans', v: 1 });
    await host.until((c) => c.state.game && c.state.game.phase === 'reveal' && c.state.game.i === questions, 20000);
    const rg = host.state.game;
    check(Array.isArray(rg.dist) && rg.correct !== null, `${label}: Q${rg.i + 1} 정답 공개 (정답 ${rg.correct}, 분포 ${rg.dist.join('/')})`);
    questions += 1;
    if (questions > 20) break;
  }
  return questions;
}

// G02 우리 중에 누가? — 질문 투표 한 판 + 연말 시상식 한 판
async function whoChecks() {
  const room = await api('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ label: '시상식룸' }) });
  const code = room.data.code;
  const tv = client(code, 'tv');
  await tv.ready;
  const names = ['가온', '나래', '다솜', '라온'];
  const ps = names.map((nick, i) => client(code, 'player', { did: `who-live-${i}`, nick, av: i * 5 }));
  await Promise.all(ps.map((p) => p.ready));
  check(await tv.until((c) => c.state && c.state.players.length === 4), 'G02: 4명 입장');
  const pid = (k) => ps[k].welcome.pid;

  // 질문 투표: 모두 나래(1번)를 고르고, 나래는 다솜(2번)을 고른다. 가온만 1등 예측을 맞힌다.
  let leaked = false;
  ps.forEach((p, k) => {
    let last = '';
    p.onState = (m) => {
      const g = m.game;
      if (!g || g.id !== 'who') return;
      if (g.result && (JSON.stringify(g).includes('"votes"') || g.result.shown.some((r) => Object.keys(r).join() !== 'pid,n,rank'))) leaked = true;
      if (g.phase !== 'vote') return;
      const key = `${g.key}:${g.i}`;
      if (key === last) return;
      last = key;
      p.send({ t: 'vote', v: k === 1 ? pid(2) : pid(1) });
      p.send({ t: 'guess', g: k === 0 ? pid(1) : pid(3) });
    };
  });
  await Promise.all(ps.map((p) => p.until((c) => c.priv)));
  const host = ps.find((p) => p.priv.host);
  const guest = ps.find((p) => !p.priv.host);
  const seen = [];
  tv.onState = (m) => seen.push(m.game ? `${m.game.id}:${m.game.mode}:${m.game.phase}` : m.phase);
  guest.send({ t: 'start', game: 'who', opts: { mode: 'vote', count: 5 } });
  check(await guest.until((c) => c.toasts.length > 0), 'G02: 방장이 아니면 시작 안 됨');
  host.send({ t: 'start', game: 'who', opts: { mode: 'vote', pack: 'mix', count: 5, custom: ['우리 중에 노래방에서 마이크를 제일 오래 잡을 사람'] } });
  check(await tv.until((c) => c.state.phase === 'result', 40000), 'G02: 질문 투표 끝까지 진행');
  check(['who:vote:intro', 'who:vote:vote', 'who:vote:reveal', 'who:vote:final'].every((x) => seen.includes(x)), 'G02: 안내 → 투표 → 공개 → 최종 순서로 진행');
  const L = tv.state.last;
  check(L.game === 'who' && L.summary.recap.length === 5, `G02: 질문 5개 결과 요약 (${L.summary.recap.length})`);
  check(L.summary.recap.some((r) => r.text === '노래방에서 마이크를 제일 오래 잡을 사람?'), 'G02: 우리끼리 질문이 들어감');
  check(L.summary.recap.every((r) => r.winners[0] && r.winners[0].nick === '나래' && r.n === 3), 'G02: 매번 나래 3표로 1등');
  check(L.ranking[0].pid === pid(0) && L.ranking[0].score === 500, `G02: 1등 예측 다 맞힌 가온이 1위 500점 (${L.ranking[0].score})`);
  check(!leaked, 'G02: 누가 누구를 골랐는지 공개 상태에 없음');

  // 연말 시상식: 모든 부문에서 다솜(2번)을 고른다
  ps.forEach((p) => {
    let last = '';
    p.onState = (m) => {
      const g = m.game;
      if (!g || g.id !== 'who' || g.phase !== 'ballot') return;
      if (last === g.key) return;
      last = g.key;
      for (let k = 0; k < g.titles.length; k++) p.send({ t: 'ballot', i: k, v: pid(2) });
    };
  });
  host.send({ t: 'lobby' });
  await tv.until((c) => c.state.phase === 'lobby');
  seen.length = 0;
  host.send({ t: 'start', game: 'who', opts: { mode: 'awards', count: 5, custom: ['지각대장'] } });
  check(await tv.until((c) => c.state.phase === 'result', 40000), 'G02: 시상식 끝까지 진행');
  check(['who:awards:intro', 'who:awards:ballot', 'who:awards:award', 'who:awards:final'].every((x) => seen.includes(x)), 'G02: 안내 → 투표 → 발표 → 결과 순서로 진행');
  check(seen.filter((x) => x === 'who:awards:award').length >= 5, 'G02: 부문마다 한 번씩 발표');
  const A = tv.state.last.summary.awards;
  check(A.length === 5 && A.every((a) => a.winners[0].nick === '다솜'), 'G02: 5개 부문 모두 다솜 수상');
  check(A.some((a) => a.title === '올해의 지각대장상') && A[4].title === '올해의 대상', 'G02: 우리끼리 부문과 마지막 대상');
  check(tv.state.last.ranking.every((r) => r.score === 500), 'G02: 모두 안목 점수 500점');
  for (const c of [tv, ...ps]) {
    try {
      c.ws.close();
    } catch {}
  }
}

// G03 밸런스 게임 — 기본(청개구리) + 눈치 모드 + 둘이서 취향 일치
async function balanceChecks() {
  const room = await api('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ label: '밸런스룸' }) });
  const code = room.data.code;
  const tv = client(code, 'tv');
  await tv.ready;
  const names = ['가온', '나래', '다솜', '라온'];
  const ps = names.map((nick, i) => client(code, 'player', { did: `bal-live-${i}`, nick, av: i * 4 }));
  await Promise.all(ps.map((p) => p.ready));
  check(await tv.until((c) => c.state && c.state.players.length === 4), 'G03: 4명 입장');
  await Promise.all(ps.map((p) => p.until((c) => c.priv)));
  const host = ps.find((p) => p.priv.host);
  const pid = (k) => ps[k].welcome.pid;

  // 라온(3번)만 늘 B, 나머지는 A → 라온이 매번 소수파
  let leaked = false;
  let held = false;
  let nexted = false;
  ps.forEach((p, k) => {
    let last = '';
    p.onState = (m) => {
      const g = m.game;
      if (!g || g.id !== 'balance') return;
      if (g.phase === 'choose' && (g.result || JSON.stringify(g).includes('"picks"'))) leaked = true;
      if (p === host && g.phase === 'reveal' && g.i === 0) {
        if (!g.hold && !held) {
          held = true;
          p.send({ t: 'hold' });
        } else if (g.hold && m.deadline === null && !nexted) {
          nexted = true;
          p.send({ t: 'next' });
        }
      }
      if (g.phase !== 'choose') return;
      const key = `${g.key}:${g.i}`;
      if (key === last) return;
      last = key;
      p.send({ t: 'pick', v: k === 3 ? 'b' : 'a' });
    };
  });
  const seen = [];
  let holdSeen = false;
  tv.onState = (m) => {
    seen.push(m.game ? `${m.game.id}:${m.game.mode}:${m.game.phase}` : m.phase);
    if (m.game && m.game.phase === 'reveal' && m.game.hold && m.deadline === null) holdSeen = true;
  };
  host.send({ t: 'start', game: 'balance', opts: { mode: 'basic', pack: 'mix', count: 5, custom: ['라면 vs 떡볶이'] } });
  check(await tv.until((c) => c.state.phase === 'result', 40000), 'G03: 기본 방식 끝까지 진행');
  check(['balance:basic:intro', 'balance:basic:choose', 'balance:basic:reveal', 'balance:basic:final'].every((x) => seen.includes(x)), 'G03: 안내 → 고르기 → 공개 → 청개구리 순위 순서로 진행');
  check(holdSeen, 'G03: 방장이 공개 화면 타이머를 멈추고 다음으로 넘김');
  check(!leaked, 'G03: 고르는 동안에는 누가 무엇을 골랐는지 공개 상태에 없음');
  let L = tv.state.last;
  check(L.game === 'balance' && L.summary.recap.length === 5, `G03: 질문 5개 결과 요약 (${L.summary.recap.length})`);
  check(L.summary.recap.some((r) => r.a === '라면' && r.b === '떡볶이' && r.custom), 'G03: 우리끼리 질문이 들어감');
  check(L.summary.recap.every((r) => r.na === 3 && r.nb === 1 && r.kind === 'split'), 'G03: 매번 3:1로 갈림');
  check(L.unit === '번' && L.ranking[0].pid === pid(3) && L.ranking[0].score === 5, `G03: 라온이 소수파 5번으로 청개구리 1위 (${L.ranking[0].score})`);
  check(Object.values(L.gain).every((x) => x === 3) && L.pp === 'participation', 'G03: 기본 방식은 모두 참여 포인트 3P');
  check(tv.state.mvp === null, 'G03: 파티 포인트가 모두 같으면 오늘의 MVP 없음');

  // 눈치 모드: 같은 선택을 하면 가온·나래·다솜이 다수파를 맞힌다
  host.send({ t: 'lobby' });
  await tv.until((c) => c.state.phase === 'lobby');
  seen.length = 0;
  host.send({ t: 'start', game: 'balance', opts: { mode: 'nunchi', count: 5 } });
  check(await tv.until((c) => c.state.phase === 'result' && c.state.plays === 2, 40000), 'G03: 눈치 모드 끝까지 진행');
  L = tv.state.last;
  const raon = L.ranking.find((r) => r.pid === pid(3));
  check(raon && raon.score === 0 && raon.rank === 4, 'G03: 늘 소수파였던 라온은 0점 4위');
  check(L.ranking.filter((r) => r.score === 5).length === 3, 'G03: 나머지 셋은 다수파 5번');
  check(L.pp === 'rank' && L.ranking.every((r) => L.gain[r.pid] === ([10, 7, 5][r.rank - 1] ?? 3)), `G03: 눈치 모드는 순위대로 파티 포인트 (${L.ranking.map((r) => `${r.rank}위 ${L.gain[r.pid]}P`).join(', ')})`);
  for (const c of [tv, ...ps]) {
    try {
      c.ws.close();
    } catch {}
  }

  // 둘이서: 기본을 골라도 취향 일치로 바꿔 시작
  const room2 = await api('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ label: '커플룸' }) });
  const tv2 = client(room2.data.code, 'tv');
  await tv2.ready;
  const duo = ['지민', '태오'].map((nick, i) => client(room2.data.code, 'player', { did: `bal-duo-${i}`, nick, av: i + 5 }));
  await Promise.all(duo.map((p) => p.ready));
  await Promise.all(duo.map((p) => p.until((c) => c.priv)));
  duo.forEach((p, k) => {
    let last = '';
    p.onState = (m) => {
      const g = m.game;
      if (!g || g.id !== 'balance' || g.phase !== 'choose') return;
      const key = `${g.key}:${g.i}`;
      if (key === last) return;
      last = key;
      p.send({ t: 'pick', v: k === 0 || g.i % 2 === 0 ? 'a' : 'b' });
    };
  });
  const h2 = duo.find((p) => p.priv.host);
  h2.send({ t: 'start', game: 'balance', opts: { mode: 'basic', count: 5 } });
  check(await h2.until((c) => c.toasts.some((t) => t.includes('취향 일치'))), 'G03: 두 명이면 취향 일치로 바꿨다고 안내');
  check(await tv2.until((c) => c.state.phase === 'result', 40000), 'G03: 둘이서 끝까지 진행');
  const D = tv2.state.last.summary;
  check(D.mode === 'match' && D.duo && D.duo.rate === 60 && D.duo.same === 3, `G03: 취향 일치율 60% (${D.duo && D.duo.rate}%)`);
  check(tv2.state.last.unit === '%' && Object.values(tv2.state.last.gain).every((x) => x === 3), 'G03: 둘 다 참여 포인트');
  for (const c of [tv2, ...duo]) {
    try {
      c.ws.close();
    } catch {}
  }
}

// G04 주인공 퀴즈 — 사전 준비 코드로 시작 + 주관식 판정 + 주인공 퇴장
async function starChecks() {
  const json = { 'content-type': 'application/json' };
  const saved = await api('/api/star', {
    method: 'POST',
    headers: json,
    body: JSON.stringify({
      title: '나래 생일 퀴즈',
      items: [
        { type: 'choice', text: '{name}님이 제일 좋아하는 계절은?', o: ['봄', '여름', '가을', '겨울'] },
        { type: 'text', text: '{name}님의 최애 간식은?' },
        { type: 'choice', text: '{name}님의 여행 스타일은?', o: ['계획파', '즉흥파'] },
      ],
    }),
  });
  check(saved.status === 200 && /^[A-Z0-9]{6}$/.test(saved.data.code) && saved.data.key, `G04: 사전 준비 저장 (${saved.data && saved.data.code})`);
  const sc = saved.data.code;
  const peek = await api(`/api/star/${sc}`);
  check(peek.status === 200 && peek.data.count === 3 && !peek.data.items, 'G04: 코드만으로는 제목·질문 수만 보임(주인공이 미리 못 봄)');
  const own = await api(`/api/star/${sc}?key=${saved.data.key}`);
  check(own.status === 200 && own.data.editable && own.data.items.length === 3, 'G04: 수정 키로 전체 불러오기');
  const asQuiz = await api(`/api/quiz/${sc}`);
  check(asQuiz.status === 404, 'G04: 주인공 준비 코드는 우리끼리 퀴즈로 열리지 않음');
  const few = await api('/api/star', { method: 'POST', headers: json, body: JSON.stringify({ title: 'x', items: [{ type: 'text', text: '하나' }] }) });
  check(few.status === 400 && few.data.err, `G04: 질문이 너무 적으면 거절 (${few.data && few.data.err})`);

  const room = await api('/api/rooms', { method: 'POST', headers: json, body: JSON.stringify({ label: '주인공룸' }) });
  const code = room.data.code;
  const tv = client(code, 'tv');
  await tv.ready;
  const names = ['가온', '나래', '다솜', '라온'];
  const ps = names.map((nick, i) => client(code, 'player', { did: `star-live-${i}`, nick, av: i * 3 + 1 }));
  await Promise.all(ps.map((p) => p.ready));
  check(await tv.until((c) => c.state && c.state.players.length === 4), 'G04: 4명 입장');
  await Promise.all(ps.map((p) => p.until((c) => c.priv)));
  const host = ps.find((p) => p.priv.host);
  const pid = (k) => ps[k].welcome.pid;
  const star = ps[1];

  host.send({ t: 'start', game: 'star', opts: { pack: 'mix', count: 5 } });
  check(await host.until((c) => c.toasts.some((t) => t.includes('주인공을 골라'))), 'G04: 주인공을 안 고르면 시작 안 됨');

  // 친구들의 예측: 가온·라온은 주인공 답을 맞히고 다솜은 빗나간다
  const guess = {
    0: (g) => (g.q.type === 'choice' ? (g.q.text.includes('계절') ? 2 : 0) : '떡 볶이'),
    2: (g) => (g.q.type === 'choice' ? 1 : '라면'),
    3: (g) => (g.q.type === 'choice' ? (g.q.text.includes('계절') ? 2 : 0) : '로제떡볶이'),
  };
  let leaked = false;
  let friendSawItems = false;
  ps.forEach((p, k) => {
    if (k === 1) return;
    let last = '';
    p.onState = (m) => {
      const g = m.game;
      if (!g || g.id !== 'star') return;
      if ((g.phase === 'prep' || g.phase === 'q') && (g.result || JSON.stringify(g).includes('"sa"'))) leaked = true;
      if (p.priv && p.priv.game && p.priv.game.items) friendSawItems = true;
      if (g.phase !== 'q') return;
      const key = `${g.key}:${g.i}`;
      if (key === last) return;
      last = key;
      p.send({ t: 'guess', v: guess[k](g) });
    };
  });
  let preMarked = null;
  let judged = false;
  star.onState = (m) => {
    const g = m.game;
    if (!g || g.id !== 'star' || g.phase !== 'reveal' || !g.result || g.result.kind !== 'text' || !g.result.judging || judged) return;
    judged = true;
    const gs = Object.fromEntries(g.result.guesses.map((x) => [x.pid, x.ok]));
    preMarked = gs[pid(0)] === true && gs[pid(2)] === false && gs[pid(3)] === false;
    star.send({ t: 'mark', pid: pid(3) });
    star.send({ t: 'heart', pid: pid(2) });
    star.send({ t: 'judged' });
  };
  const seen = [];
  tv.onState = (m) => seen.push(m.game ? `${m.game.id}:${m.game.phase}` : m.phase);

  host.send({ t: 'start', game: 'star', opts: { code: sc.toLowerCase(), star: pid(1) } });
  check(await tv.until((c) => c.state.game && c.state.game.id === 'star' && c.state.game.phase === 'prep'), 'G04: 준비 코드로 시작 → 주인공 답하기');
  check(tv.state.game.packLabel === '나래 생일 퀴즈' && tv.state.game.prep.n === 3, 'G04: 준비한 질문 3개와 제목');
  check(await star.until((c) => c.priv.game && c.priv.game.isStar && c.priv.game.items && c.priv.game.items.length === 3), 'G04: 주인공 폰에만 질문 목록');
  check(star.priv.game.items[0].text === '나래님이 제일 좋아하는 계절은?', `G04: 질문 속 이름이 주인공 닉네임으로 (${star.priv.game.items[0].text})`);
  star.send({ t: 'sdone' });
  check(await star.until((c) => c.toasts.some((t) => t.includes('한 문제 이상'))), 'G04: 하나도 안 답하면 시작 안 됨');
  star.send({ t: 'sa', k: 1, v: '' });
  check(await star.until((c) => c.toasts.some((t) => t.includes('답을 써'))), 'G04: 빈 주관식 답은 안내');
  star.send({ t: 'sa', k: 0, v: 2 });
  star.send({ t: 'sa', k: 1, v: '떡볶이' });
  star.send({ t: 'sa', k: 2, skip: true });
  check(await tv.until((c) => c.state.game && c.state.game.prep && c.state.game.prep.done === 3), 'G04: TV에 주인공 진행 상황 3/3');
  star.send({ t: 'sdone' });
  check(await tv.until((c) => c.state.game && c.state.game.phase === 'intro'), 'G04: 주인공이 다 고르면 안내 화면');
  check(tv.state.game.n === 2, `G04: 건너뛴 질문은 빼고 2문제 (${tv.state.game.n})`);

  check(await tv.until((c) => c.state.phase === 'result', 40000), 'G04: 끝까지 진행');
  check(['star:prep', 'star:intro', 'star:q', 'star:reveal', 'star:final'].every((x) => seen.includes(x)), 'G04: 준비 → 안내 → 맞히기 → 공개 → 찐친 순위 순서로 진행');
  check(!leaked, 'G04: 맞히는 동안에는 주인공 답이 공개 상태에 없음');
  check(!friendSawItems, 'G04: 친구 폰에는 질문 목록이 가지 않음');
  check(preMarked === true, 'G04: 띄어쓰기만 다른 주관식 답은 미리 인정 표시');
  const L = tv.state.last;
  const R = L.summary.recap;
  check(L.game === 'star' && R.length === 2 && L.summary.star.nick === '나래', `G04: 질문 2개 결과 요약, 주인공 나래 (${R.length})`);
  check(R[0].answer === '가을' && R[0].right === 2 && R[0].total === 3, `G04: 객관식 3명 중 2명 맞힘 (${R[0].right}/${R[0].total})`);
  check(R[1].type === 'text' && R[1].answer === '떡볶이' && R[1].right === 2 && R[1].heart && R[1].heart.nick === '다솜' && R[1].heart.v === '라면', 'G04: 주관식 인정 2명 + 다솜 감동');
  const sc0 = L.ranking.find((r) => r.pid === pid(0));
  const sc2 = L.ranking.find((r) => r.pid === pid(2));
  const sc3 = L.ranking.find((r) => r.pid === pid(3));
  check(L.ranking.length === 3 && !L.ranking.some((r) => r.pid === pid(1)), 'G04: 순위에는 친구 3명만(주인공 제외)');
  check(sc0.score === 200 && sc3.score === 200 && sc2.score === 50 && sc2.rank === 3, `G04: 가온·라온 200점, 다솜 감동 50점 (${sc0.score}/${sc3.score}/${sc2.score})`);
  check(L.pp === 'rank' && L.gain[pid(1)] === 3 && L.gain[pid(2)] === 5, `G04: 주인공은 참여 3P, 친구는 순위대로 (${L.gain[pid(1)]}P / ${L.gain[pid(2)]}P)`);

  // 주인공이 준비 중에 방을 나가면 게임을 마친다(방장이 앞에서 많이 보냈으면 잠깐 쉬었다가)
  await host.calm();
  host.send({ t: 'lobby' });
  await tv.until((c) => c.state.phase === 'lobby');
  ps.forEach((p) => (p.onState = null));
  star.onState = null;
  const raon = ps[3];
  host.send({ t: 'start', game: 'star', opts: { pack: 'mix', count: 5, star: pid(3) } });
  check(await tv.until((c) => c.state.game && c.state.game.phase === 'prep' && c.state.game.star === pid(3)), 'G04: 기본 질문으로 라온 주인공 시작');
  check(await raon.until((c) => c.priv.game && c.priv.game.items && c.priv.game.items.length === 5), 'G04: 기본 질문 5개');
  host.send({ t: 'kick', pid: pid(3) });
  check(await tv.until((c) => c.state.phase === 'result' || c.state.phase === 'lobby'), 'G04: 주인공이 나가면 게임 종료');
  const told = await host.until((c) => c.toasts.some((t) => t.includes('주인공이 방을 나가')));
  check(told, `G04: 방장에게 주인공 퇴장 안내${told ? '' : ` (받은 안내: ${host.toasts.slice(-3).join(' / ')} · 화면 ${tv.state.phase} · 연결 ${host.closed})`}`);
  for (const c of [tv, ...ps]) {
    try {
      c.ws.close();
    } catch {}
  }
}

// G05 라이어 게임 — 기본(라이어를 잡음) + 바보 라이어·글로 설명(라이어가 살아남음)
async function liarChecks() {
  const json = { 'content-type': 'application/json' };
  const room = await api('/api/rooms', { method: 'POST', headers: json, body: JSON.stringify({ label: '라이어룸' }) });
  const code = room.data.code;
  const tv = client(code, 'tv');
  await tv.ready;
  const names = ['가온', '나래', '다솜', '라온', '마루'];
  const ps = names.map((nick, i) => client(code, 'player', { did: `liar-live-${i}`, nick, av: i * 2 + 1 }));
  await Promise.all(ps.map((p) => p.ready));
  check(await tv.until((c) => c.state && c.state.players.length === 5), 'G05: 5명 입장');
  await Promise.all(ps.map((p) => p.until((c) => c.priv)));
  const host = ps.find((p) => p.priv.host);
  const pid = (p) => p.welcome.pid;

  // 각 폰의 행동: 확인 → 내 차례면 넘기기(글로 설명이면 한 줄) → 투표(작전에 따라) → 라이어면 오답
  const plan = { target: 'liar', text: false, word: '' };
  let leaked = false;
  const blocked = [];
  ps.forEach((p) => {
    const done = new Set();
    const act = () => {
      const g = p.state && p.state.game;
      const me = p.priv && p.priv.game;
      if (!g || g.id !== 'liar' || !me) return;
      const once = (k, fn) => {
        if (done.has(k)) return;
        done.add(k);
        fn();
      };
      if (g.phase === 'word') once(`seen${g.key}`, () => p.send({ t: 'seen' }));
      if (g.phase === 'talk' && g.turn && g.turn.pid === pid(p))
        once(`said${g.key}:${g.turn.idx}`, () => {
          if (!plan.text) return p.send({ t: 'said' });
          // 시민이면 먼저 제시어를 그대로 써 본다(막혀야 한다)
          if (me.word && !me.liar) {
            blocked.push(pid(p));
            p.send({ t: 'said', v: `${me.word} 맞아요` });
          }
          setTimeout(() => p.send({ t: 'said', v: '자주 보는 거예요' }), 60);
        });
      if (g.phase === 'vote')
        once(`vote${g.key}`, () => {
          const liars = ps.filter((x) => cap.get(x) && (cap.get(x).liar || cap.get(x).word !== plan.word)).map(pid);
          const others = g.players.filter((x) => x !== pid(p));
          const pick = plan.target === 'liar' ? others.find((x) => liars.includes(x)) : others.find((x) => !liars.includes(x) && x !== pid(host));
          p.send({ t: 'vote', v: [pick || others[0]] });
        });
      if (g.phase === 'guess' && me.guessing)
        once(`guess${g.key}`, () => p.send({ t: 'guess', v: g.guess.options.findIndex((w) => w !== plan.word) }));
    };
    p.onState = (m) => {
      const g = m.game;
      if (g && g.id === 'liar' && ['word', 'talk', 'discuss', 'vote', 'runoff', 'accuse'].includes(g.phase)) {
        const s = JSON.stringify(g);
        if (s.includes('"liars"') || (plan.word && s.includes(`"${plan.word}"`))) leaked = true;
      }
      setTimeout(act, 0);
    };
  });
  const seen = [];
  let topicLabel = '';
  tv.onState = (m) => {
    seen.push(m.game ? `${m.game.id}:${m.game.phase}` : m.phase);
    if (m.game && m.game.id === 'liar' && m.game.phase === 'word') topicLabel = m.game.topicLabel;
  };
  // 판마다 각 폰이 처음 받은 내 정보(제시어·라이어 여부)를 잡아 둔다
  const cap = new Map();
  ps.forEach((p) =>
    (p.onPriv = (m) => {
      if (m.game && m.game.role && !cap.has(p)) {
        cap.set(p, m.game);
        if (!m.game.liar && cap.size === ps.length) {
          const c = {};
          for (const g of cap.values()) if (g.word) c[g.word] = (c[g.word] || 0) + 1;
          plan.word = Object.entries(c).sort((x, y) => y[1] - x[1])[0][0];
        }
      }
    }),
  );
  const capWord = () => {
    const c = {};
    for (const g of cap.values()) if (g.word) c[g.word] = (c[g.word] || 0) + 1;
    return Object.entries(c).sort((x, y) => y[1] - x[1]);
  };

  host.send({ t: 'start', game: 'liar', opts: { topic: 'fruit', laps: 1 } });
  check(await tv.until(() => seen.includes('liar:word')), 'G05: 시작 → 제시어 확인');
  check(await host.until(() => cap.size === ps.length && [...cap.values()].every((g) => g.role === 'player')), 'G05: 모두 설명하는 사람(관객 없음)');
  const liarP = ps.filter((p) => cap.get(p).liar);
  const words = new Set(ps.filter((p) => !cap.get(p).liar).map((p) => cap.get(p).word));
  plan.word = [...words][0] || '';
  check(liarP.length === 1 && cap.get(liarP[0]).word === null, 'G05: 라이어 1명, 라이어 폰에는 제시어 없음');
  check(words.size === 1 && plan.word, `G05: 시민은 모두 같은 제시어 (${plan.word})`);
  check(topicLabel === '과일', 'G05: TV에는 주제만 보임');
  // 모두 확인하면 설명 시작 → 차례대로 넘기고 → 토론·투표는 시간·투표로 진행
  check(await tv.until((c) => c.state.phase === 'result', 40000), 'G05: 기본 한 판 끝까지 진행');
  check(['liar:word', 'liar:talk', 'liar:discuss', 'liar:vote', 'liar:accuse', 'liar:guess', 'liar:result'].every((x) => seen.includes(x)), 'G05: 확인 → 설명 → 토론 → 투표 → 지목 → 맞히기 → 결과 순서');
  check(!leaked, 'G05: 결과 전까지 공개 상태에 제시어·라이어가 없음');
  let L = tv.state.last;
  const R0 = L.summary.recap[0];
  check(L.game === 'liar' && R0.win === 'citizens' && R0.word === plan.word && R0.liars[0].result === 'caught', `G05: 시민 승리, 제시어 공개 (${R0.word})`);
  const liarPid = pid(liarP[0]);
  check(
    L.ranking.filter((r) => r.pid !== liarPid).every((r) => r.score === 1 && r.rank === 1 && L.gain[r.pid] === 10),
    'G05: 시민 모두 1점 공동 1위 10P',
  );
  check(L.gain[liarPid] === 3, 'G05: 잡힌 라이어는 0점이라 참여 3P');

  // 바보 라이어 + 글로 설명: 엉뚱한 사람을 지목해 라이어가 살아남는다
  host.send({ t: 'lobby' });
  await tv.until((c) => c.state.phase === 'lobby');
  seen.length = 0;
  plan.target = 'citizen';
  plan.text = true;
  plan.word = '';
  leaked = false;
  cap.clear();
  host.send({ t: 'start', game: 'liar', opts: { topic: 'animal', mode: 'fool', say: 'text', laps: 1 } });
  check(await tv.until(() => seen.includes('liar:word')), 'G05: 바보 라이어·글로 설명 시작');
  await host.until(() => cap.size === ps.length);
  const sorted = capWord();
  plan.word = sorted[0][0];
  check(sorted.length === 2 && sorted[1][1] === 1, `G05: 바보 라이어 혼자 다른 제시어 (${sorted.map((x) => x[0]).join('/')})`);
  check([...cap.values()].every((g) => !('liar' in g)), 'G05: 바보 라이어 폰은 시민과 같은 모양(라이어 표시 없음)');
  check(await tv.until((c) => c.state.phase === 'result', 40000), 'G05: 글로 설명 한 판 끝까지 진행');
  check(blocked.length > 0 && ps.some((p) => p.toasts.some((t) => t.includes('그대로 쓰면'))), 'G05: 제시어를 그대로 적으면 막고 안내');
  check(!leaked, 'G05: 바보 라이어 판도 결과 전까지 제시어 비공개');
  L = tv.state.last;
  const R1 = L.summary.recap[0];
  check(R1.win === 'liars' && R1.liars[0].result === 'escape' && R1.fool && R1.fool !== R1.word, `G05: 라이어 승리, 라이어가 받은 말 공개 (${R1.fool})`);
  check(L.gain[R1.liars[0].pid] === 10 && L.ranking[0].score === 3, 'G05: 살아남은 라이어 3점 1위 10P');
  check(tv.state.game === null && (tv.state.last.summary.say === 'text'), 'G05: 결과 요약에 설명 방식 기록');
  for (const c of [tv, ...ps]) {
    try {
      c.ws.close();
    } catch {}
  }
}

// G06 그림 릴레이: 4명이 쓰고 그리고(그림 하나는 비움), 감상 때 하트·가리기, 그림은 아이디로 따로 받아 간다
async function relayChecks() {
  const json = { 'content-type': 'application/json' };
  const room = await api('/api/rooms', { method: 'POST', headers: json, body: JSON.stringify({ label: '그림릴레이룸' }) });
  const code = room.data.code;
  const tv = client(code, 'tv');
  await tv.ready;
  const names = ['가람', '나비', '다온', '라희'];
  const ps = names.map((nick, i) => client(code, 'player', { did: `relay-live-${i}`, nick, av: i * 3 + 2 }));
  await Promise.all(ps.map((p) => p.ready));
  check(await tv.until((c) => c.state && c.state.players.length === 4), 'G06: 4명 입장');
  await Promise.all(ps.map((p) => p.until((c) => c.priv)));
  const host = ps.find((p) => p.priv.host);
  const pid = (p) => p.welcome.pid;
  let leaked = false;
  let sawBlank = false;
  let hidAt = null;
  const big = [];
  for (let i = 0; i < 5400; i++) big.push(Math.round(500 + Math.cos(i / 9) * (i % 400)), Math.round(500 + Math.sin(i / 9) * (i % 400)));
  ps.forEach((p, k) => {
    const done = new Set();
    p.onPriv = (m) => {
      const g = p.state && p.state.game;
      const me = m.game;
      if (!g || g.id !== 'relay' || !me) return;
      if (g.phase === 'play' && me.task && !me.done && !done.has(g.round)) {
        const r = g.round;
        done.add(r);
        if (me.task.blank) sawBlank = true;
        if (me.task.kind === 'draw') {
          if (k === 3 && r === 1) return; // 그림 하나는 내지 않는다 → 빈칸
          const d = k === 0 && r === 1 ? [{ c: 2, w: 0, p: big }] : [{ c: k, w: 1, p: [100, 100 + k * 50, 800, 800, 300, 900] }];
          p.send({ t: 'draw', r, d });
        } else p.send({ t: 'text', r, v: `${names[k]}의 문장 ${r}` });
      }
      // 감상: 앨범이 끝나면 남의 장면 하나에 하트, 방장은 두 번째 앨범의 두 번째 장면을 가린다
      if (g.phase === 'review' && g.review && g.review.end && !done.has(`l${g.review.a}`)) {
        done.add(`l${g.review.a}`);
        const R = g.review;
        const target = R.items.find((x) => x.k === 'text' && x.i > 0 && !x.hidden);
        if (p === host && R.a === 1 && target) {
          hidAt = { a: 1, i: target.i };
          p.send({ t: 'hide', a: 1, i: target.i });
        }
        const it = R.items.find((x) => x.by && x.by !== pid(p) && !x.hidden && !(R.a === 1 && x.i === (hidAt && hidAt.i)));
        if (it) p.send({ t: 'like', a: R.a, i: it.i });
      }
    };
    p.onState = (m) => {
      const g = m.game;
      if (g && g.id === 'relay' && g.phase === 'play') {
        const s = JSON.stringify(g);
        if (s.includes('의 문장') || s.includes('"p":[')) leaked = true;
      }
    };
  });
  const seen = [];
  let g0 = null;
  tv.onState = (m) => {
    seen.push(m.game ? `${m.game.id}:${m.game.phase}` : m.phase);
    if (!g0 && m.game && m.game.id === 'relay') g0 = m.game;
  };
  host.send({ t: 'start', game: 'relay', opts: { mode: 'normal', start: 'write' } });
  check(await tv.until(() => g0 && g0.phase === 'play'), 'G06: 시작 → 시작 문장 쓰기');
  check(g0.rounds === 4 && g0.kind === 'start' && g0.players.length === 4, 'G06: 4명이면 4단계(문장 → 그림 → 문장 → 그림)');
  check(await tv.until((c) => c.state.game && c.state.game.phase === 'review', 30000), 'G06: 네 단계를 지나 감상으로');
  check(!leaked, 'G06: 그리는 동안 공개 상태에 문장·그림 내용이 없음');
  check(sawBlank, 'G06: 그림을 못 낸 자리는 다음 사람에게 앞 문장을 보여 줌');
  const R0 = tv.state.game.review;
  check(R0.a === 0 && R0.items.length >= 1 && R0.items[0].k === 'text' && R0.pre.length > 0, 'G06: 감상은 첫 앨범의 시작 문장부터, 그림 아이디만 미리 알려 줌');
  // TV가 그림을 아이디로 받아 간다
  tv.send({ t: 'blob', ids: R0.pre });
  check(await tv.until((c) => c.msgs.some((x) => x.t === 'blob' && R0.pre.every((id) => Array.isArray(x.d[id]) && x.d[id].length > 0))), 'G06: TV가 그림을 아이디로 받아 옴');
  // 들어오지 않은 연결은 그림을 받을 수 없다
  const stranger = client(code, 'player', null);
  stranger.ws.addEventListener('open', () => stranger.ws.send(JSON.stringify({ t: 'blob', ids: R0.pre })));
  await sleep(700);
  check(!stranger.msgs.some((x) => x.t === 'blob'), 'G06: 입장하지 않은 연결에는 그림을 주지 않음');
  try {
    stranger.ws.close();
  } catch {}
  check(await tv.until((c) => c.state.phase === 'result', 40000), 'G06: 감상 → 베스트 장면 → 결과');
  check(['relay:play', 'relay:review', 'relay:final', 'result'].every((x) => seen.includes(x)), 'G06: 그리기 → 감상 → 베스트 → 결과 순서');
  const L = tv.state.last;
  const albums = L.summary.albums;
  const items = albums.flatMap((a) => a.items);
  check(L.game === 'relay' && albums.length === 4 && items.length === 15, `G06: 앨범 4개, 장면 15개(그림 하나 빈칸) (${items.length})`);
  const hearts = items.reduce((t, it) => t + it.n, 0);
  const scores = L.ranking.reduce((t, r) => t + r.score, 0);
  check(hearts > 0 && scores === hearts * 10, `G06: 하트 1개에 10점 (하트 ${hearts}개, 점수 합 ${scores})`);
  check(L.ranking.filter((r) => r.score === 0).every((r) => L.gain[r.pid] === 3), 'G06: 하트 0개는 참여 3P');
  const hid = hidAt && albums[1].items.find((it) => it.hidden);
  check(hid && hid.n === 0 && hid.text === null && hid.id === null, 'G06: 가린 장면은 하트도 내용도 결과에 남지 않음');
  // 결과 화면에서도 그림을 받을 수 있다(카드 만들기). 큰 그림(5,400점)도 그대로
  const ids = items.filter((it) => it.id).map((it) => it.id);
  host.msgs.length = 0;
  host.send({ t: 'blob', ids });
  check(await host.until((c) => c.msgs.some((x) => x.t === 'blob')), 'G06: 결과 화면에서 그림 받아 오기');
  const got = host.msgs.find((x) => x.t === 'blob').d;
  const sizes = ids.map((id) => (got[id] || []).reduce((t, st) => t + st.p.length / 2, 0));
  check(ids.every((id) => Array.isArray(got[id])) && Math.max(...sizes) === 5400, `G06: 그림 ${ids.length}장 모두, 큰 그림도 받아 옴 (최대 ${Math.max(...sizes)}점)`);
  // 새 게임을 시작하면 그림은 지운다
  host.send({ t: 'lobby' });
  await tv.until((c) => c.state.phase === 'lobby');
  host.send({ t: 'start', game: 'quiz', opts: { count: 5 } });
  await tv.until((c) => c.state.game && c.state.game.id === 'quiz');
  host.msgs.length = 0;
  host.send({ t: 'blob', ids: ids.slice(0, 3) });
  check(await host.until((c) => c.msgs.some((x) => x.t === 'blob' && ids.slice(0, 3).every((id) => x.d[id] === null))), 'G06: 다음 게임을 시작하면 그림을 지움');
  for (const c of [tv, ...ps]) {
    try {
      c.ws.close();
    } catch {}
  }
}

// G07 초성 퀴즈: 폰 대결(틀림 이유·순서 점수·진행자 인정)과 TV 팀전(진행자에게만 정답)
async function chosungChecks() {
  const { CHOSUNG_BANK, CHOSUNG_TOPICS } = await import('../src/content/chosung-bank.js');
  const { choKey } = await import('../src/games/chosung-check.js');
  const solve = (q) => {
    const key = q.words.flat().map((t) => t.c).join('');
    const topic = CHOSUNG_TOPICS.find((t) => t.label === q.tl);
    const hit = CHOSUNG_BANK.find((x) => (!topic || x.t === topic.id) && choKey(x.a) === key);
    return hit ? hit.a : null;
  };
  const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  const fake = (q) => q.words.flat().map((t, k) => String.fromCharCode(0xac00 + CHO.indexOf(t.c) * 588 + ((k * 5 + 2) % 21) * 28)).join('');
  const json = { 'content-type': 'application/json' };
  const room = await api('/api/rooms', { method: 'POST', headers: json, body: JSON.stringify({ label: '초성룸' }) });
  const code = room.data.code;
  const tv = client(code, 'tv');
  await tv.ready;
  const names = ['가빈', '나연', '다인', '라엘'];
  const ps = names.map((nick, i) => client(code, 'player', { did: `cs-live-${i}`, nick, av: i * 4 + 1 }));
  await Promise.all(ps.map((p) => p.ready));
  check(await tv.until((c) => c.state && c.state.players.length === 4), 'G07: 4명 입장');
  await Promise.all(ps.map((p) => p.until((c) => c.priv)));
  const host = ps.find((p) => p.priv.host);
  const others = ps.filter((p) => p !== host);
  const pid = (p) => p.welcome.pid;
  let leaked = false;
  const seen = [];
  const reveals = {};
  const first = {};
  tv.onState = (m) => {
    const g = m.game;
    seen.push(g ? `${g.id}:${g.phase}` : m.phase);
    if (g && g.id === 'chosung' && g.phase === 'q' && g.q) {
      const a = solve(g.q);
      if (a && JSON.stringify(g).includes(`"${a}"`)) leaked = true;
    }
    if (g && g.id === 'chosung' && g.phase === 'reveal') {
      if (!first[g.i]) first[g.i] = g;
      reveals[g.i] = g;
    }
  };
  // 문제마다: 첫 사람은 먼저 엉뚱한 답 → 이유 확인, 둘째·셋째는 정답, 넷째는 초성만 맞는 말
  const plan = { reason: null, retryBlocked: null, nearSent: false };
  ps.forEach((p, k) => {
    const done = new Set();
    p.onState = (m) => {
      const g = m.game;
      // 공개 시간이 짧아서(빠른 서버) 방장은 공개되자마자 인정한다
      if (p === host && g && g.id === 'chosung' && g.phase === 'reveal' && g.i === 0 && g.near.length && !plan.okSent) {
        plan.okSent = true;
        p.send({ t: 'ok', n: g.near[0].n });
      }
      if (!g || g.id !== 'chosung' || g.mode !== 'phone' || g.phase !== 'q' || done.has(g.i)) return;
      done.add(g.i);
      const a = solve(g.q);
      if (k === 0) {
        p.send({ t: 'try', v: '아무말대잔치' });
        p.send({ t: 'try', v: a });
      } else if (k === 3) {
        if (g.i === 0) {
          plan.nearSent = true;
          p.send({ t: 'try', v: fake(g.q) });
        }
      } else p.send({ t: 'try', v: a });
    };
  });
  host.send({ t: 'start', game: 'chosung', opts: { topic: 'animal', count: 5 } });
  check(await tv.until((c) => c.state.game && c.state.game.id === 'chosung' && c.state.game.phase === 'q' && c.state.game.i === 0), 'G07: 시작 → 첫 문제');
  check(await ps[0].until((c) => c.priv.game && c.priv.game.wrong === 1), 'G07: 엉뚱한 답은 틀림으로 셈');
  check(ps[0].priv.game.why === 'cho' && ps[0].priv.game.done === null, 'G07: 초성이 다르다고 알려 주고, 바로 다시 낸 답은 받지 않음(0.6초 간격)');
  check(await ps[3].until((c) => c.priv.game && c.priv.game.wrong === 1 && c.priv.game.why === 'miss'), 'G07: 초성만 맞는 답은 ‘목록에 없음’으로');
  check(await tv.until(() => first[0]), 'G07: 정답 공개');
  const r0 = first[0];
  check(r0.hit.length === 2 && r0.hit[0].pts >= r0.hit[1].pts && r0.hit.every((h) => h.pts >= 50 && h.pts <= 300), `G07: 맞힌 순서대로 점수 (${r0.hit.map((h) => h.pts).join('/')})`);
  check(r0.near.length === 1 && choKey(r0.near[0].v) === choKey(r0.q.a), `G07: 초성만 맞는 답을 공개 화면에 보여 줌 (${r0.near[0] && r0.near[0].v})`);
  // 진행자(방장) 인정(공개되자마자 보냄)
  check(await tv.until(() => reveals[0] && reveals[0].hit.length === 3 && reveals[0].okd.length === 1), 'G07: 방장이 인정하면 그 사람도 정답');
  check(!leaked, 'G07: 문제 중 공개 상태에 정답 없음');
  // 나머지 문제는 방장이 넘겨서 끝까지
  for (let k = 0; k < 30 && tv.state.phase === 'game'; k++) {
    host.send({ t: 'next' });
    await sleep(120);
  }
  check(await tv.until((c) => c.state.phase === 'result', 15000), 'G07: 폰 대결 결과');
  let L = tv.state.last;
  const sumHit = Object.values(reveals).reduce((t, g) => t + g.hit.reduce((u, h) => u + h.pts, 0), 0);
  const sumScore = L.ranking.reduce((t, r) => t + r.score, 0);
  check(L.game === 'chosung' && L.summary.items.length === L.summary.played && L.summary.played >= 1, `G07: 문제별 정답 기록 (${L.summary.played}문제)`);
  check(sumScore === sumHit, `G07: 총점 = 문제별 점수 합 (${sumScore})`);
  check(L.summary.items[0].okd.length === 1 && L.summary.items[0].n === 3, 'G07: 인정한 답도 결과에 남음');

  // TV 팀전
  host.send({ t: 'lobby' });
  await tv.until((c) => c.state.phase === 'lobby');
  host.send({ t: 'start', game: 'chosung', opts: { topic: 'party', mode: 'team', teams: 2, count: 5 } });
  check(await tv.until((c) => c.state.game && c.state.game.mode === 'team' && c.state.game.phase === 'q'), 'G07: TV 팀전 시작');
  const tg = tv.state.game;
  check(tg.teams.length === 2 && tg.teams.reduce((t, x) => t + x.members.length, 0) === 3 && !tg.players.includes(pid(host)), 'G07: 방장은 진행자, 나머지 3명을 두 팀으로');
  await host.until((c) => c.priv.game && c.priv.game.answer);
  const ans = host.priv.game.answer;
  check(ans && solve(tg.q) && choKey(ans) === choKey(solve(tg.q)), `G07: 진행자 폰에만 정답 (${ans})`);
  check(others.every((p) => p.priv.game && p.priv.game.answer === null && (p.priv.game.team === 0 || p.priv.game.team === 1)), 'G07: 팀원 폰에는 정답 없이 팀만');
  check(!JSON.stringify(tv.state.game).includes(`"${ans}"`), 'G07: 팀전 TV에도 정답 없음');
  others[0].send({ t: 'win', team: 0 });
  await sleep(300);
  check(tv.state.game.phase === 'q', 'G07: 팀원은 정답 팀을 고를 수 없음');
  host.send({ t: 'win', team: 1 });
  check(await tv.until((c) => c.state.game && c.state.game.phase === 'reveal' && c.state.game.win === 1), 'G07: 진행자가 누른 팀이 정답');
  const won = tv.state.game.teams[1].score;
  check(won >= 150 && won <= 300 && won === tv.state.game.winPts, `G07: 이긴 팀 점수 (${won})`);
  for (let k = 0; k < 30 && tv.state.phase === 'game'; k++) {
    host.send({ t: 'next' });
    await sleep(120);
  }
  check(await tv.until((c) => c.state.phase === 'result', 15000), 'G07: 팀전 결과');
  L = tv.state.last;
  const blue = L.summary.teams.find((t) => t.k === 1);
  check(blue.rank === 1 && blue.members.every((m) => L.gain[m.pid] === 10), 'G07: 이긴 팀원 모두 1위 10P');
  check(L.gain[pid(host)] === 3 && !L.ranking.some((r) => r.pid === pid(host)), 'G07: 진행자는 순위 밖, 참여 3P');
  for (const c of [tv, ...ps]) {
    try {
      c.ws.close();
    } catch {}
  }
}

async function gestureChecks() {
  const json = { 'content-type': 'application/json' };
  const room = await api('/api/rooms', { method: 'POST', headers: json, body: JSON.stringify({ label: '몸짓룸' }) });
  const code = room.data.code;
  const tv = client(code, 'tv');
  await tv.ready;
  const names = ['가람', '나봄', '다올', '라온', '마루', '바다'];
  const ps = names.map((nick, i) => client(code, 'player', { did: `gs-live-${i}`, nick, av: i * 3 + 2 }));
  await Promise.all(ps.map((p) => p.ready));
  check(await tv.until((c) => c.state && c.state.players.length === 6), 'G08: 6명 입장');
  await Promise.all(ps.map((p) => p.until((c) => c.priv)));
  const host = ps.find((p) => p.priv.host);
  const pid = (p) => p.welcome.pid;
  const byPid = (id) => ps.find((p) => pid(p) === id);
  let guessLeak = false;
  let pubLeak = false;
  const explainers = {};
  const seenTurns = new Set();
  // 설명자는 준비 화면이 뜨면 바로 시작한다
  ps.forEach((p) => {
    p.onState = (m) => {
      const g = m.game;
      if (!g || g.id !== 'gesture') return;
      if (g.phase === 'ready' && g.explainer === pid(p)) {
        const k = `${g.key}:${g.round}:${g.turn}`;
        if (!seenTurns.has(k)) {
          seenTurns.add(k);
          (explainers[g.turn] = explainers[g.turn] || []).push(g.explainer);
          p.send({ t: 'go' });
        }
      }
    };
  });
  tv.onState = (m) => {
    const g = m.game;
    if (!g || g.id !== 'gesture' || g.phase !== 'play') return;
    // 맞히는 팀 폰에 제시어가 들어가면 안 된다(설명자 폰에서 현재 제시어를 알아낸다)
    const ex = byPid(g.explainer);
    const w = ex && ex.priv && ex.priv.game && ex.priv.game.word;
    if (!w) return;
    for (const p of ps) {
      const me = p.priv && p.priv.game;
      if (me && me.role === 'guess' && JSON.stringify(p.priv).includes(`"${w}"`)) guessLeak = true;
    }
    if (g.tv === 'hide' && JSON.stringify(g).includes(`"${w}"`)) pubLeak = true;
  };
  host.send({ t: 'start', game: 'gesture', opts: { rounds: 2, secs: 60 } });
  check(await tv.until((c) => c.state.game && c.state.game.id === 'gesture'), 'G08: 시작');
  const g0 = tv.state.game;
  check(g0.teams.length === 2 && g0.teams.every((t) => t.members.length === 3), `G08: 6명은 3명씩 두 팀 (${g0.teams.map((t) => t.members.length).join('/')})`);
  check(await tv.until((c) => c.state.game && c.state.game.phase === 'play'), 'G08: 설명자가 시작 → 차례 시작');
  const g1 = tv.state.game;
  const ex = byPid(g1.explainer);
  await ex.until((c) => c.priv.game && c.priv.game.word);
  const word = ex.priv.game.word;
  const team = g1.teams[g1.turn].members;
  const guesser = ps.find((p) => team.includes(pid(p)) && p !== ex);
  const watcher = ps.find((p) => !team.includes(pid(p)));
  await sleep(150);
  check(ex.priv.game.role === 'explain' && g1.word === word, `G08: 설명자 폰과 TV에 제시어 (${word})`);
  check(guesser.priv.game.role === 'guess' && guesser.priv.game.word === null && !JSON.stringify(guesser.priv).includes(`"${word}"`), 'G08: 맞히는 팀 폰에는 제시어 없음');
  check(watcher.priv.game.role === 'watch' && watcher.priv.game.word === word, 'G08: 구경하는 팀 폰에는 제시어(누르고 있는 동안 보기)');
  guesser.send({ t: 'ok' });
  ex.send({ t: 'ok' });
  await sleep(450);
  ex.send({ t: 'ok' });
  await sleep(450);
  ex.send({ t: 'pass' });
  check(await tv.until((c) => c.state.game.log && c.state.game.log.length === 3), 'G08: 정답 2 · 패스 1 기록');
  check(tv.state.game.teams[g1.turn].score === 2 && tv.state.game.pass === 1, `G08: 맞히는 팀원은 못 누르고, 설명자만 점수 (${tv.state.game.teams[g1.turn].score}점)`);
  check(await tv.until((c) => c.state.game && c.state.game.phase === 'end', 8000), 'G08: 시간이 끝나면 차례 정리');
  const last = tv.state.game.last;
  check(last.ok === 2 && last.pass === 1 && tv.state.game.nextTeam === 1 - g1.turn, `G08: 차례 결과와 다음 팀 (${JSON.stringify(last)})`);
  check(await tv.until((c) => c.state.phase === 'result', 30000), 'G08: 2라운드 끝까지 → 결과');
  let L = tv.state.last;
  const win = L.summary.teams.find((t) => t.rank === 1);
  check(L.game === 'gesture' && L.summary.turns.length === 4, `G08: 차례 기록 4개 (${L.summary.turns.length})`);
  check(win.members.every((m) => L.gain[m.pid] === 10) && L.ranking.length === 6, 'G08: 이긴 팀원 모두 1위 10P');
  check(Object.values(explainers).every((list) => new Set(list).size === list.length && list.length === 2), `G08: 라운드마다 설명자가 바뀜 (${JSON.stringify(explainers)})`);
  check(!guessLeak, 'G08: 차례 내내 맞히는 팀 폰에 제시어 없음');

  // TV 숨기기 + 조용히, 3팀
  host.send({ t: 'lobby' });
  await tv.until((c) => c.state.phase === 'lobby');
  host.send({ t: 'start', game: 'gesture', opts: { tv: 'hide', mode: 'quiet', teams: 3, rounds: 2, secs: 60, level: 'kids' } });
  check(await tv.until((c) => c.state.game && c.state.game.phase === 'play'), 'G08: 숨기기 모드 시작');
  const h = tv.state.game;
  check(h.teams.length === 3 && h.teams.every((t) => t.members.length === 2) && h.mode === 'quiet' && h.level === 'kids', 'G08: 3팀 · 조용히 · 키즈');
  check(h.word === null, 'G08: 숨기기면 TV에 제시어 없음');
  const ex2 = byPid(h.explainer);
  await ex2.until((c) => c.priv.game && c.priv.game.word);
  const w2 = ex2.priv.game.word;
  const watch2 = ps.find((p) => !h.teams[h.turn].members.includes(pid(p)));
  await sleep(150);
  check(watch2.priv.game.word === w2, 'G08: 숨기기여도 구경하는 팀 폰에는 제시어');
  // 설명자가 나가면 방장이 대신 누름
  if (ex2 !== host) {
    host.send({ t: 'kick', pid: pid(ex2) });
    check(await tv.until((c) => c.state.game && c.state.game.explainer === null), 'G08: 설명자가 나가면 방장 폰이 대신');
    const s0 = tv.state.game.teams[h.turn].score;
    await sleep(400);
    host.send({ t: 'ok' });
    check(await tv.until((c) => c.state.game && c.state.game.teams[h.turn].score === s0 + 1), 'G08: 방장이 대신 정답 처리');
  }
  host.send({ t: 'end' });
  check(await tv.until((c) => c.state.phase === 'result', 8000), 'G08: 중간에 끝내도 결과');
  L = tv.state.last;
  check(L.summary.turns.length >= 1 && L.summary.mode === 'quiet', 'G08: 끝낸 차례까지 기록');
  check(!pubLeak && !guessLeak, 'G08: 숨기기 모드 공개 상태와 맞히는 팀 폰에 제시어 없음');
  for (const c of [tv, ...ps]) {
    try {
      c.ws.close();
    } catch {}
  }
}

async function main() {
  console.log(`점검 대상: ${BASE}`);
  const lineup = await api('/api/lineup');
  check(lineup.status === 200 && lineup.data.lineup.length === 8, '게임 라인업 8종');
  check(lineup.data.lineup.filter((g) => g.ready).length === 8, `열린 게임 8종 (${lineup.data.lineup.filter((g) => g.ready).map((g) => g.no).join(',')})`);

  const room = await api('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ spot: 'S-0007-B', label: '점검룸' }) });
  check(room.status === 200 && /^\d{4}$/.test(room.data.code), `방 만들기 (${room.data && room.data.code})`);
  const code = room.data.code;

  const tv = client(code, 'tv');
  await tv.ready;
  check(await tv.until((c) => c.welcome && c.state), 'TV 연결과 첫 상태');
  check(tv.state.tvOn === true, 'TV 켜짐 표시');

  const spot = await fetch(`${BASE}/s/S-0007-B`, { redirect: 'manual' });
  check(spot.status === 302 && spot.headers.get('location').endsWith(`/p/${code}`), `자리 QR → 지금 방으로 연결 (${spot.headers.get('location')})`);

  const p1 = client(code, 'player', { did: 'live-check-dev-1', nick: '하나', av: 1 });
  const p2 = client(code, 'player', { did: 'live-check-dev-2', nick: '두리', av: 9 });
  const p3 = client(code, 'player', { did: 'live-check-dev-3', nick: '세찌', av: 17 });
  await Promise.all([p1.ready, p2.ready, p3.ready]);
  check(await p3.until((c) => c.welcome && c.priv), '폰 3대 입장');
  check(await tv.until((c) => c.state.players.length === 3), 'TV에 3명 표시');
  check(p1.priv.host === true && p2.priv.host === false, '첫 입장자가 방장');

  const dup = client(code, 'player', { did: 'live-check-dev-4', nick: '하나', av: 2 });
  await dup.ready;
  check(await dup.until((c) => c.errors.length > 0), '같은 닉네임 거절');
  dup.ws.close();

  p2.send({ t: 'start', game: 'quiz', opts: { count: 5 } });
  check(await p2.until((c) => c.toasts.length > 0), '방장이 아니면 시작 안 됨(안내 받음)');

  p1.send({ t: 'start', game: 'quiz', opts: { topic: 'general', count: 5, mode: 'speed' } });
  check(await tv.until((c) => c.state.phase === 'game' && c.state.game.phase === 'intro'), '퀴즈 시작(안내 화면)');
  const n = await playRound(tv, [p1, p2, p3], '속도전');
  check(n === 5, `5문제 진행 (${n})`);
  check(await tv.until((c) => c.state.phase === 'result'), '결과 화면');
  const last = tv.state.last;
  check(last && last.ranking.length === 3, '결과에 3명');
  const sumPP = Object.values(tv.state.pp).reduce((a, b) => a + b, 0);
  const expectPP = last.ranking.reduce((a, r) => a + ([10, 7, 5][r.rank - 1] ?? 3), 0);
  check(sumPP === expectPP, `파티 포인트가 순위대로 (합계 ${sumPP}, 순위 ${last.ranking.map((r) => r.rank).join('/')})`);
  check(await p1.until((c) => c.priv && c.priv.gain !== null), '내 파티 포인트 받음');

  p1.send({ t: 'react', v: 'fun' });
  await sleep(300);

  // 우리끼리 퀴즈 저장 → 시작
  const quiz = await api('/api/quiz', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      title: '점검 모임 퀴즈',
      items: [
        { q: '첫째 문제', o: ['가', '나', '다', '라'], a: 0 },
        { q: '둘째 문제', o: ['봄', '여름', '가을', '겨울'], a: 1 },
        { q: '셋째 문제', o: ['1', '2', '3', '4'], a: 2 },
      ],
    }),
  });
  check(quiz.status === 200 && /^[A-Z0-9]{6}$/.test(quiz.data.code) && quiz.data.key, `우리끼리 퀴즈 저장 (${quiz.data && quiz.data.code})`);
  const view = await api(`/api/quiz/${quiz.data.code}`);
  check(view.status === 200 && view.data.count === 3 && !view.data.items, '코드만으로는 제목·문항 수만 보임');
  const edit = await api(`/api/quiz/${quiz.data.code}?key=${quiz.data.key}`);
  check(edit.status === 200 && edit.data.editable && edit.data.items.length === 3, '수정 키로 전체 불러오기');
  const bad = await api('/api/quiz', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ title: 'x', items: [] }) });
  check(bad.status === 400 && bad.data.err, `잘못된 퀴즈 거절 (${bad.data && bad.data.err})`);

  p1.send({ t: 'lobby' });
  check(await tv.until((c) => c.state.phase === 'lobby'), '대기실로');
  p1.send({ t: 'start', game: 'quiz', opts: { topic: 'custom', code: 'ZZZZZZ' } });
  check(await p1.until((c) => c.toasts.some((t) => t.includes('찾지 못했'))), '없는 코드는 안내');
  p1.send({ t: 'start', game: 'quiz', opts: { topic: 'custom', code: quiz.data.code } });
  check(await tv.until((c) => c.state.phase === 'game' && c.state.game.topicLabel === '점검 모임 퀴즈'), '우리끼리 퀴즈 시작');
  const n2 = await playRound(tv, [p1, p2, p3], '우리끼리');
  check(n2 === 3, `3문제 진행 (${n2})`);
  check(await tv.until((c) => c.state.phase === 'result' && c.state.plays === 2), '두 번째 판 결과');

  // 한 판 더 → 바로 끝내기(첫 문제 전이면 취소)
  p1.send({ t: 'again' });
  check(await tv.until((c) => c.state.phase === 'game'), '한 판 더');
  p1.send({ t: 'end' });
  check(await tv.until((c) => c.state.phase === 'lobby'), '첫 문제 전에 끝내면 대기실로');

  // 재접속: 같은 기기 값이면 같은 사람
  const pid2 = p2.welcome.pid;
  p2.ws.close();
  check(await tv.until((c) => c.state.players.find((p) => p.pid === pid2 && !p.on)), '나간 사람 표시');
  const p2b = client(code, 'player', { did: 'live-check-dev-2', nick: '두리', av: 9 });
  await p2b.ready;
  check(await p2b.until((c) => c.welcome && c.welcome.pid === pid2), '같은 기기로 다시 들어오면 같은 자리');

  // 같은 기기로 두 창 → 먼저 창은 끊김
  const p2c = client(code, 'player', { did: 'live-check-dev-2', nick: '두리', av: 9 });
  await p2c.ready;
  check(await p2b.until((c) => c.closed === 4001), '같은 폰 다른 창 접속 시 이전 창 정리');

  // 내보내기
  p1.send({ t: 'kick', pid: p3.welcome.pid });
  check(await p3.until((c) => c.closed === 4003), '내보낸 사람 연결 끊김');
  const p3b = client(code, 'player', { did: 'live-check-dev-3', nick: '세찌', av: 17 });
  await p3b.ready;
  check(await p3b.until((c) => c.errors.some((e) => e.code === 'blocked')), '내보낸 기기는 다시 못 들어옴');

  // 방장 넘기기
  p1.send({ t: 'makehost', pid: pid2 });
  check(await tv.until((c) => c.state.host === pid2), '방장 넘기기');

  const info = await api(`/api/rooms/${code}`);
  check(info.data.ok && info.data.players === 2, `방 정보 (${JSON.stringify(info.data)})`);

  for (const c of [tv, p1, p2c, p3b]) {
    try {
      c.ws.close();
    } catch {}
  }
  await sleep(300);
  const spot2 = await fetch(`${BASE}/s/S-0007-B`, { redirect: 'manual' });
  check(spot2.status === 302 && spot2.headers.get('location').includes('notv=1'), 'TV가 꺼지면 자리 QR은 안내 페이지로');

  await whoChecks();
  await balanceChecks();
  await starChecks();
  await liarChecks();
  await relayChecks();
  await chosungChecks();
  await gestureChecks();

  console.log(failures ? `\n실패 ${failures}건` : '\n모두 통과');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
