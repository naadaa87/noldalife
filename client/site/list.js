// 질문·제시어 모음(/list): 묶음 복사와 정답 가리기
import { $, $$, toast } from './util.js';

const rowText = (li) => {
  const spans = $$('span', li).map((s) => s.textContent);
  if (spans.length < 2) return li.textContent;
  return spans.join(li.querySelector('i') ? ' vs ' : ' → ');
};

export function initList() {
  $$('[data-copy-list]').forEach((b) => {
    b.onclick = async () => {
      const sec = b.closest('section');
      const rows = $$('.ls > li', sec).map((li, i) => `${i + 1}. ${rowText(li)}`);
      const text = [$('h2', sec).textContent, ...rows, '', location.origin + location.pathname].join('\n');
      try {
        await navigator.clipboard.writeText(text);
        toast('복사했어요. 메모장이나 단톡방에 붙여 넣으세요.');
      } catch (e) {
        toast('복사하지 못했어요. 목록을 길게 눌러 복사해 주세요.');
      }
    };
  });
  const btn = $('[data-hide-answers]');
  if (!btn) return;
  const box = $('.lists');
  btn.onclick = () => {
    const on = box.classList.toggle('hide-a');
    btn.setAttribute('aria-pressed', String(on));
    btn.textContent = on ? '정답 모두 보기' : '정답 가리기';
    $$('.open', box).forEach((li) => li.classList.remove('open'));
  };
  box.addEventListener('click', (e) => {
    const li = e.target.closest('.ls > li');
    if (li && box.classList.contains('hide-a')) li.classList.toggle('open');
  });
}
