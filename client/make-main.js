// 우리끼리 퀴즈 만들기(/make)
import { esc, store, morph, shapeSVG, makeToaster } from './common.js';
import { validateCustomQuiz } from '../src/db.js';

const root = document.getElementById('maker');
const toast = makeToaster(document.body);
const q = new URLSearchParams(location.search);
const MAX = 20;
const MIN = 3;

let nextId = 1;
const blank = () => ({ id: nextId++, q: '', o: ['', '', '', ''], a: -1 });
const fromData = (it) => ({
  id: nextId++,
  q: String((it && it.q) || ''),
  o: [0, 1, 2, 3].map((k) => String((it && it.o && it.o[k]) || '')),
  a: it && Number.isInteger(it.a) && it.a >= 0 && it.a <= 3 ? it.a : -1,
});

const SAMPLE = {
  title: '민지 생일 특집 퀴즈',
  items: [
    { q: '오늘 생일 주인공이 가장 좋아하는 음식은?', o: ['떡볶이', '초밥', '삼겹살', '마라탕'], a: 0 },
    { q: '우리 단톡방에서 답장이 제일 빠른 사람은?', o: ['민지', '준호', '서연', '도윤'], a: 2 },
    { q: '생일 주인공이 어릴 때 되고 싶었던 것은?', o: ['선생님', '가수', '요리사', '과학자'], a: 3 },
    { q: '우리가 처음 다 같이 놀러 간 곳은?', o: ['강릉', '부산', '가평', '제주'], a: 1 },
  ],
};

const PH = [
  '예: 오늘 생일 주인공이 가장 좋아하는 음식은?',
  '예: 우리 모임에서 지각을 제일 많이 한 사람은?',
  '예: 우리가 처음 만난 곳은?',
];

const st = { title: '', items: [blank(), blank(), blank()], code: '', key: '', saved: null, err: '', busy: false, note: '' };

const draft = store.get('pan.make.draft', null);
if (draft && !q.get('code')) {
  st.title = String(draft.title || '');
  const items = Array.isArray(draft.items) ? draft.items.slice(0, MAX).map(fromData) : [];
  if (items.length) st.items = items;
  while (st.items.length < MIN) st.items.push(blank());
}

function saveDraft() {
  if (st.code) return;
  store.set('pan.make.draft', { title: st.title, items: st.items.map(({ q: qq, o, a }) => ({ q: qq, o, a })) });
}

function expiresText(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function editUrl() {
  return `${location.origin}/make?code=${encodeURIComponent(st.code)}&key=${encodeURIComponent(st.key)}`;
}

function itemHTML(it, i, n) {
  const opts = [0, 1, 2, 3]
    .map(
      (k) => `
      <div class="mk-opt ${it.a === k ? 'is-answer' : ''}">
        <button type="button" class="mk-pick o${k}" data-act="answer" data-i="${i}" data-v="${k}" aria-pressed="${it.a === k}" aria-label="${k + 1}번 보기를 정답으로">${shapeSVG(k)}</button>
        <input class="input" id="o-${it.id}-${k}" data-f="o" data-i="${i}" data-o="${k}" maxlength="30" placeholder="보기 ${k + 1}" value="${esc(it.o[k])}" autocomplete="off">
      </div>`,
    )
    .join('');
  return `
    <li class="mk-item" data-k="${it.id}">
      <div class="mk-item-head"><b>${i + 1}번 문제</b>${n > MIN ? `<button type="button" class="btn sm ghost" data-act="del" data-i="${i}">삭제</button>` : ''}</div>
      <label class="sr" for="q-${it.id}">${i + 1}번 문제</label>
      <textarea class="input" id="q-${it.id}" data-f="q" data-i="${i}" maxlength="80" rows="2" placeholder="${esc(PH[i] || '문제를 써 주세요')}">${esc(it.q)}</textarea>
      <div class="mk-opts">${opts}</div>
      <p class="mk-hint ${it.a < 0 ? '' : 'done'}">${it.a < 0 ? '정답인 보기 왼쪽의 도형 버튼을 눌러 주세요.' : `정답: ${it.a + 1}번 보기`}</p>
    </li>`;
}

function savedHTML() {
  const s = st.saved;
  if (!s) return '';
  return `
    <section class="mk-saved" data-k="saved-${esc(s.code)}">
      <p class="eyebrow">저장했어요</p>
      <div class="mk-code">${esc(s.code)}</div>
      <p class="lead">방장 폰에서 게임을 고를 때 주제를 ‘우리끼리’로 바꾸고 이 코드를 넣으면 시작돼요. 문제 ${s.count}개 · ${expiresText(s.expires)}까지 보관(게임에 쓰면 다시 30일 연장)</p>
      <div class="field"><label class="label" for="mk-edit">수정 링크 · 나만 보관하세요</label><input id="mk-edit" class="input" readonly value="${esc(editUrl())}"></div>
      <div class="two-btn"><button type="button" class="btn dark" data-act="copy-code">코드 복사</button><button type="button" class="btn" data-act="copy-edit">수정 링크 복사</button></div>
      <button type="button" class="btn ghost" data-act="new">새 퀴즈 만들기</button>
    </section>`;
}

function render() {
  const n = st.items.length;
  morph(
    root,
    `
    <section class="mk-head">
      <p class="eyebrow">우리끼리 퀴즈</p>
      <h1 class="display">우리만 아는 문제로 퀴즈쇼</h1>
      <p class="lead">생일 주인공, 동아리, 회사 동료처럼 우리끼리만 맞힐 수 있는 문제를 ${MIN}~${MAX}개 만들어 보세요. 저장하면 6자리 코드가 나와요. 방장이 놀다 퀴즈쇼를 고를 때 주제를 ‘우리끼리’로 바꾸고 코드를 넣으면 바로 시작돼요.</p>
    </section>
    ${st.note ? `<p class="mk-note">${esc(st.note)}</p>` : ''}
    ${savedHTML()}
    <form class="mk-form" data-form="quiz" novalidate>
      <div class="field"><label class="label" for="mk-title">퀴즈 제목</label><input id="mk-title" class="input" data-f="title" maxlength="30" placeholder="예: 민지 생일 특집 퀴즈" value="${esc(st.title)}" autocomplete="off"></div>
      <ol class="mk-list">${st.items.map((it, i) => itemHTML(it, i, n)).join('')}</ol>
      <div class="mk-actions">
        <button type="button" class="btn" data-act="add" ${n >= MAX ? 'disabled' : ''}>문제 추가 (${n}/${MAX})</button>
        ${st.code ? '' : '<button type="button" class="btn ghost" data-act="sample">예시로 채워 보기</button>'}
      </div>
      <p class="err" role="alert">${esc(st.err)}</p>
      <button type="submit" class="btn primary lg block" ${st.busy ? 'disabled' : ''}>${st.busy ? '저장하는 중…' : st.code ? '고친 내용 저장하기' : '저장하고 코드 받기'}</button>
      <p class="small">문제는 30일 동안 보관하고, 게임에 쓸 때마다 다시 30일로 늘어나요. 이름·전화번호 같은 개인정보와 욕설은 넣을 수 없어요.</p>
    </form>`,
  );
}

root.addEventListener('input', (e) => {
  const t = e.target;
  const f = t.dataset.f;
  if (!f) return;
  const i = Number(t.dataset.i);
  if (f === 'title') st.title = t.value;
  else if (f === 'q' && st.items[i]) st.items[i].q = t.value;
  else if (f === 'o' && st.items[i]) st.items[i].o[Number(t.dataset.o)] = t.value;
  if (st.err) {
    st.err = '';
    render();
  }
  saveDraft();
});

async function copy(text, done) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch {
    toast('길게 눌러 직접 복사해 주세요.');
  }
}

root.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const act = b.dataset.act;
  const i = Number(b.dataset.i);
  if (act === 'answer' && st.items[i]) st.items[i].a = Number(b.dataset.v);
  else if (act === 'add' && st.items.length < MAX) {
    st.items.push(blank());
    render();
    const last = st.items[st.items.length - 1];
    const el = root.querySelector(`#q-${last.id}`);
    if (el) el.focus();
    saveDraft();
    return;
  } else if (act === 'del' && st.items.length > MIN) st.items.splice(i, 1);
  else if (act === 'sample') {
    st.title = SAMPLE.title;
    st.items = SAMPLE.items.map(fromData);
    st.note = '예시 문제를 채웠어요. 우리 모임에 맞게 고쳐서 쓰세요.';
  } else if (act === 'copy-code') return copy(st.saved.code, '코드를 복사했어요.');
  else if (act === 'copy-edit') return copy(editUrl(), '수정 링크를 복사했어요.');
  else if (act === 'new') {
    st.title = '';
    st.items = [blank(), blank(), blank()];
    st.code = '';
    st.key = '';
    st.saved = null;
    st.note = '';
    history.replaceState(null, '', '/make');
    window.scrollTo(0, 0);
  } else return;
  saveDraft();
  render();
});

root.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (st.busy) return;
  const body = { title: st.title, items: st.items.map(({ q: qq, o, a }) => ({ q: qq, o, a })) };
  const missing = st.items.findIndex((it) => it.a < 0);
  if (missing >= 0 && st.items[missing].q.trim()) {
    st.err = `${missing + 1}번 문제의 정답을 골라 주세요.`;
    render();
    return;
  }
  const v = validateCustomQuiz(body);
  if (v.err) {
    st.err = v.err;
    render();
    return;
  }
  st.busy = true;
  render();
  try {
    const res = await fetch('/api/quiz', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(Object.assign({}, body, st.code ? { code: st.code, key: st.key } : {})),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.err || data.error) {
      st.err = data.err || data.error || '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    } else {
      st.code = data.code;
      st.key = data.key;
      st.saved = data;
      st.note = '';
      store.set('pan.make.draft', null);
      history.replaceState(null, '', `/make?code=${encodeURIComponent(data.code)}&key=${encodeURIComponent(data.key)}`);
      toast('저장했어요.');
      window.scrollTo(0, 0);
    }
  } catch {
    st.err = '연결이 불안정해요. 잠시 뒤 다시 시도해 주세요.';
  }
  st.busy = false;
  render();
});

async function loadExisting() {
  const code = (q.get('code') || '').toUpperCase();
  const key = q.get('key') || '';
  if (!code) return;
  try {
    const res = await fetch(`/api/quiz/${encodeURIComponent(code)}?key=${encodeURIComponent(key)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      st.note = data.error || '퀴즈를 찾지 못했어요.';
    } else if (data.editable) {
      st.code = data.code;
      st.key = key;
      st.title = data.title || '';
      st.items = data.items.map(fromData);
      while (st.items.length < MIN) st.items.push(blank());
      st.saved = { code: data.code, key, count: data.items.length, expires: data.expires };
    } else {
      st.note = `‘${data.title}’ 퀴즈(문제 ${data.count}개)는 처음 받은 수정 링크로만 고칠 수 있어요. 게임에는 코드 ${data.code}로 바로 쓸 수 있어요.`;
    }
  } catch {
    st.note = '퀴즈를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
  }
  render();
}

render();
loadExisting();
