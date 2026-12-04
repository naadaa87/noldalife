// 주인공 퀴즈 사전 준비(/star) — 주인공 몰래 질문을 골라 두면 코드가 나온다. 당일 주인공은 답만 한다.
import { esc, store, morph, makeToaster, shapeSVG } from './common.js';
import { STAR_BANK, STAR_PACKS, STAR_CATS } from '../src/content/star-bank.js';
import { validateStarSet, STAR_SET_MIN, STAR_SET_LIMIT } from '../src/db.js';

const root = document.getElementById('maker');
const toast = makeToaster(document.body);
const q = new URLSearchParams(location.search);
const DRAFT = 'pan.star.draft';
const byId = Object.fromEntries(STAR_BANK.map((x) => [x.id, x]));

let nextId = 1;
const blankCustom = (type = 'choice') => ({ id: `n${nextId++}`, type, text: '', o: ['', '', '', ''] });

const st = {
  title: '',
  name: '',
  picked: [], // 템플릿 id 또는 직접 쓴 질문 id, 고른 순서대로
  custom: {}, // id → { id, type, text, o }
  occ: 'all',
  cat: 'all',
  code: '',
  key: '',
  saved: null,
  err: '',
  note: '',
  busy: false,
};

const draft = store.get(DRAFT, null);
if (draft && !q.get('code')) {
  st.title = String(draft.title || '');
  st.name = String(draft.name || '');
  for (const c of Array.isArray(draft.custom) ? draft.custom : []) {
    const id = `n${nextId++}`;
    st.custom[id] = { id, type: c.type === 'text' ? 'text' : 'choice', text: String(c.text || ''), o: [0, 1, 2, 3].map((k) => String((c.o && c.o[k]) || '')) };
    if (c.picked !== false) st.picked.push(id);
  }
  for (const id of Array.isArray(draft.picked) ? draft.picked : []) if (byId[id] && !st.picked.includes(id)) st.picked.push(id);
}

function saveDraft() {
  if (st.code) return;
  store.set(DRAFT, {
    title: st.title,
    name: st.name,
    picked: st.picked.filter((id) => byId[id]),
    custom: Object.values(st.custom).map((c) => ({ type: c.type, text: c.text, o: c.o, picked: st.picked.includes(c.id) })),
  });
}

const preview = (text) => String(text || '').replace(/\{name\}/g, st.name.trim() || '(주인공)');

function itemsForSave() {
  return st.picked
    .map((id) => {
      if (byId[id]) {
        const t = byId[id];
        return t.type === 'choice' ? { type: 'choice', text: t.text, o: t.o.slice() } : { type: 'text', text: t.text };
      }
      const c = st.custom[id];
      if (!c) return null;
      return c.type === 'choice' ? { type: 'choice', text: c.text.trim(), o: c.o.map((x) => x.trim()).filter(Boolean) } : { type: 'text', text: c.text.trim() };
    })
    .filter(Boolean);
}

function expiresText(ts) {
  const d = new Date(ts);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`;
}

function editUrl() {
  return `${location.origin}/star?code=${encodeURIComponent(st.code)}&key=${encodeURIComponent(st.key)}`;
}

function savedHTML() {
  const s = st.saved;
  if (!s) return '';
  return `
    <section class="mk-saved" data-k="saved-${esc(s.code)}">
      <p class="eyebrow">저장했어요</p>
      <div class="mk-code">${esc(s.code)}</div>
      <p class="lead">파티 날 방장 폰에서 ‘주인공 퀴즈’를 고르고, 주인공을 정한 다음 ‘미리 준비한 질문 코드’에 이 코드를 넣으세요. 주인공은 게임이 시작되면 답만 하면 돼요. 질문 ${s.count}개 · ${expiresText(s.expires)}까지 보관(게임에 쓰면 다시 30일 연장)</p>
      <p class="small">코드로는 제목과 질문 수만 보여서, 주인공이 코드를 알아도 질문을 미리 볼 수 없어요.</p>
      <div class="field"><label class="label" for="mk-edit">수정 링크 · 나만 보관하세요</label><input id="mk-edit" class="input" readonly value="${esc(editUrl())}"></div>
      <div class="two-btn"><button type="button" class="btn dark" data-act="copy-code">코드 복사</button><button type="button" class="btn" data-act="copy-edit">수정 링크 복사</button></div>
      <button type="button" class="btn ghost" data-act="new">새로 준비하기</button>
    </section>`;
}

function pickedHTML() {
  if (!st.picked.length) return '<p class="sr-empty">아래에서 질문을 고르거나 직접 써 주세요. 10개 안팎이 알맞아요.</p>';
  return `<ol class="sr-picked">${st.picked
    .map((id, i) => {
      const t = byId[id];
      const c = st.custom[id];
      const text = t ? preview(t.text) : (c && c.text.trim()) || '(직접 쓰는 중)';
      const type = (t || c || {}).type;
      return `<li data-k="p-${id}"><span class="no">${i + 1}</span><span class="tx">${esc(text)}${type === 'text' || c ? `<small>${type === 'text' ? '<em>주관식</em>' : ''}${c ? '<em class="mine">직접</em>' : ''}</small>` : ''}</span><button type="button" class="btn sm ghost" data-act="unpick" data-id="${id}" aria-label="빼기">빼기</button></li>`;
    })
    .join('')}</ol>`;
}

function bankHTML() {
  const list = STAR_BANK.filter((x) => (st.occ === 'all' || x.occ === st.occ || (st.occ === 'mix' && x.occ === 'all')) && (st.cat === 'all' || x.cat === st.cat));
  const full = st.picked.length >= STAR_SET_LIMIT;
  return `
    <div class="chips">${[{ id: 'all', label: '전체' }]
      .concat(STAR_PACKS)
      .map((p) => `<button type="button" class="chip" data-act="occ" data-v="${p.id}" aria-pressed="${st.occ === p.id}">${esc(p.id === 'mix' ? '모든 모임' : p.label)}</button>`)
      .join('')}</div>
    <div class="chips sm">${[{ id: 'all', label: '모든 분류' }]
      .concat(STAR_CATS)
      .map((c) => `<button type="button" class="chip" data-act="cat" data-v="${c.id}" aria-pressed="${st.cat === c.id}">${esc(c.label)}</button>`)
      .join('')}</div>
    <ul class="sr-bank">${list
      .map((x) => {
        const on = st.picked.includes(x.id);
        return `<li data-k="${x.id}"><button type="button" class="sr-row" data-act="pick" data-id="${x.id}" aria-pressed="${on}" ${!on && full ? 'disabled' : ''}><span class="box">${on ? '✓' : ''}</span><span class="tx"><b>${esc(preview(x.text))}</b><small>${
          x.type === 'choice' ? esc(x.o.join(' · ')) : `주관식 · 예: ${esc(x.ex.slice(0, 2).join(', '))}`
        }</small></span></button></li>`;
      })
      .join('')}</ul>`;
}

function customHTML() {
  const ids = Object.keys(st.custom);
  if (!ids.length) return '';
  return `<ol class="mk-list">${ids
    .map((id) => {
      const c = st.custom[id];
      const opts =
        c.type === 'choice'
          ? `<div class="mk-opts">${[0, 1, 2, 3]
              .map(
                (k) =>
                  `<div class="mk-opt"><span class="mk-pick o${k}" aria-hidden="true">${shapeSVG(k)}</span><input class="input" data-f="o" data-id="${id}" data-o="${k}" maxlength="20" placeholder="보기 ${k + 1}${k >= 2 ? ' (선택)' : ''}" value="${esc(c.o[k])}" autocomplete="off"></div>`,
              )
              .join('')}</div>`
          : '<p class="mk-hint done">친구들이 한 줄로 적어서 맞히고, 주인공이 정답을 인정해 줘요.</p>';
      return `
        <li class="mk-item" data-k="${id}">
          <div class="mk-item-head"><b>직접 쓴 질문</b><button type="button" class="btn sm ghost" data-act="del" data-id="${id}">삭제</button></div>
          <div class="seg"><button type="button" data-act="ctype" data-id="${id}" data-v="choice" aria-pressed="${c.type === 'choice'}">보기 고르기</button><button type="button" data-act="ctype" data-id="${id}" data-v="text" aria-pressed="${c.type === 'text'}">주관식</button></div>
          <textarea class="input" data-f="text" data-id="${id}" maxlength="60" rows="2" placeholder="예: 민지가 요즘 제일 아끼는 물건은?">${esc(c.text)}</textarea>
          ${opts}
        </li>`;
    })
    .join('')}</ol>`;
}

function render() {
  const n = st.picked.length;
  morph(
    root,
    `
    <section class="mk-head">
      <p class="eyebrow">주인공 퀴즈 준비</p>
      <h1 class="display">주인공 몰래 질문을 골라 두세요</h1>
      <p class="lead">생일·샤워·송별 파티의 주인공에 대한 질문을 ${STAR_SET_MIN}~${STAR_SET_LIMIT}개 골라 저장하면 6자리 코드가 나와요. 파티 날 방장이 코드를 넣으면 주인공은 답만 하고, 친구들은 주인공이라면 뭐라고 했을지 맞혀요.</p>
    </section>
    ${st.note ? `<p class="mk-note">${esc(st.note)}</p>` : ''}
    ${savedHTML()}
    <form class="mk-form" data-form="star" novalidate>
      <div class="field"><label class="label" for="sr-title">제목</label><input id="sr-title" class="input" data-f="title" maxlength="30" placeholder="예: 민지 생일 축하 퀴즈" value="${esc(st.title)}" autocomplete="off"></div>
      <div class="field"><label class="label" for="sr-name">미리 보기용 주인공 이름 (저장 안 함)</label><input id="sr-name" class="input" data-f="name" maxlength="8" placeholder="예: 민지" value="${esc(st.name)}" autocomplete="off"><p class="small">질문 속 (주인공) 자리에 넣어 미리 볼 수 있어요. 파티 날에는 주인공 닉네임이 들어가요.</p></div>
      <section class="sr-sec">
        <div class="sr-head"><h2>고른 질문 <b>${n}</b>/${STAR_SET_LIMIT}</h2>${n ? '<button type="button" class="btn sm ghost" data-act="clear">모두 빼기</button>' : ''}</div>
        ${pickedHTML()}
      </section>
      <section class="sr-sec">
        <div class="sr-head"><h2>준비된 질문에서 고르기</h2><button type="button" class="btn sm" data-act="auto">추천 10개 채우기</button></div>
        ${bankHTML()}
      </section>
      <section class="sr-sec">
        <div class="sr-head"><h2>직접 쓰기</h2><button type="button" class="btn sm" data-act="add" ${n >= STAR_SET_LIMIT ? 'disabled' : ''}>질문 추가</button></div>
        ${customHTML() || '<p class="small">우리끼리만 아는 질문이 있다면 직접 써 보세요. 보기 2~4개를 쓰거나 주관식으로 만들 수 있어요.</p>'}
      </section>
      <p class="err" role="alert">${esc(st.err)}</p>
      <button type="submit" class="btn primary lg block" ${st.busy ? 'disabled' : ''}>${st.busy ? '저장하는 중…' : st.code ? '고친 내용 저장하기' : '저장하고 코드 받기'}</button>
      <p class="small">30일 동안 보관하고 게임에 쓸 때마다 다시 30일로 늘어나요. 이름·전화번호 같은 개인정보와 욕설은 넣을 수 없어요. 지난 연애처럼 지나치게 사적인 질문은 피해 주세요.</p>
    </form>`,
  );
}

root.addEventListener('input', (e) => {
  const t = e.target;
  const f = t.dataset.f;
  if (!f) return;
  if (f === 'title') st.title = t.value;
  else if (f === 'name') {
    st.name = t.value;
    saveDraft();
    render();
    return;
  } else if (f === 'text' && st.custom[t.dataset.id]) st.custom[t.dataset.id].text = t.value;
  else if (f === 'o' && st.custom[t.dataset.id]) st.custom[t.dataset.id].o[Number(t.dataset.o)] = t.value;
  if (st.err) st.err = '';
  saveDraft();
  if (f === 'text') render();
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
  if (!b || b.disabled) return;
  const act = b.dataset.act;
  const id = b.dataset.id;
  if (act === 'occ') st.occ = b.dataset.v;
  else if (act === 'cat') st.cat = b.dataset.v;
  else if (act === 'pick') {
    if (st.picked.includes(id)) st.picked = st.picked.filter((x) => x !== id);
    else if (st.picked.length < STAR_SET_LIMIT) st.picked.push(id);
  } else if (act === 'unpick') {
    st.picked = st.picked.filter((x) => x !== id);
    if (st.custom[id]) delete st.custom[id];
  } else if (act === 'clear') {
    st.picked = [];
    st.custom = {};
  } else if (act === 'auto') {
    // 고른 모임에 맞춰 추천: 그 모임 질문 4개 + 기본 질문, 주관식은 2개까지
    const occ = st.occ === 'all' || st.occ === 'mix' ? 'all' : st.occ;
    const pool = (filter) => STAR_BANK.filter((x) => filter(x) && !st.picked.includes(x.id)).sort(() => Math.random() - 0.5);
    const room = Math.max(0, Math.min(10, STAR_SET_LIMIT) - st.picked.length);
    const take = [];
    if (occ !== 'all') take.push(...pool((x) => x.occ === occ && x.type === 'choice').slice(0, 3), ...pool((x) => x.occ === occ && x.type === 'text').slice(0, 1));
    take.push(...pool((x) => x.occ === 'all' && x.type === 'text').slice(0, Math.max(0, 2 - take.filter((x) => x.type === 'text').length)));
    take.push(...pool((x) => x.occ === 'all' && x.type === 'choice'));
    for (const x of take.slice(0, room)) st.picked.push(x.id);
    if (!room) toast('이미 10개 넘게 골랐어요.');
  } else if (act === 'add') {
    if (st.picked.length >= STAR_SET_LIMIT) return;
    const c = blankCustom();
    st.custom[c.id] = c;
    st.picked.push(c.id);
    render();
    const el = root.querySelector(`textarea[data-id="${c.id}"]`);
    if (el) el.focus();
    saveDraft();
    return;
  } else if (act === 'del') {
    delete st.custom[id];
    st.picked = st.picked.filter((x) => x !== id);
  } else if (act === 'ctype' && st.custom[id]) st.custom[id].type = b.dataset.v;
  else if (act === 'copy-code') return copy(st.saved.code, '코드를 복사했어요.');
  else if (act === 'copy-edit') return copy(editUrl(), '수정 링크를 복사했어요.');
  else if (act === 'new') {
    Object.assign(st, { title: '', picked: [], custom: {}, code: '', key: '', saved: null, note: '', err: '' });
    history.replaceState(null, '', '/star');
    window.scrollTo(0, 0);
  } else return;
  st.err = '';
  saveDraft();
  render();
});

root.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (st.busy) return;
  const body = { title: st.title, items: itemsForSave() };
  const v = validateStarSet(body);
  if (v.err) {
    st.err = v.err;
    render();
    return;
  }
  st.busy = true;
  render();
  try {
    const res = await fetch('/api/star', {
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
      store.set(DRAFT, null);
      history.replaceState(null, '', `/star?code=${encodeURIComponent(data.code)}&key=${encodeURIComponent(data.key)}`);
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
    const res = await fetch(`/api/star/${encodeURIComponent(code)}?key=${encodeURIComponent(key)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      st.note = data.error || '준비한 질문을 찾지 못했어요.';
    } else if (data.editable) {
      st.code = data.code;
      st.key = key;
      st.title = data.title || '';
      st.picked = [];
      st.custom = {};
      const byText = Object.fromEntries(STAR_BANK.map((x) => [x.text, x.id]));
      for (const it of data.items) {
        if (byText[it.text]) st.picked.push(byText[it.text]);
        else {
          const c = blankCustom(it.type === 'text' ? 'text' : 'choice');
          c.text = it.text;
          c.o = [0, 1, 2, 3].map((k) => (it.o && it.o[k]) || '');
          st.custom[c.id] = c;
          st.picked.push(c.id);
        }
      }
      st.saved = { code: data.code, key, count: data.items.length, expires: data.expires };
    } else {
      st.note = `‘${data.title}’(질문 ${data.count}개)는 처음 받은 수정 링크로만 고칠 수 있어요. 게임에는 코드 ${data.code}로 바로 쓸 수 있어요.`;
    }
  } catch {
    st.note = '준비한 질문을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
  }
  render();
}

render();
loadExisting();
