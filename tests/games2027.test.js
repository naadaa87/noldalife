import test from 'node:test';
import assert from 'node:assert/strict';
import { winLine, slide, move2048, manitoPairs } from '../client/site/logic3.js';
import { GAMES, bySlug } from '../content/catalog.mjs';
import { GAMES_2027, SOLO_2027 } from '../content/catalog-2027.mjs';
import { SOLO, fmtScore } from '../content/levels.mjs';
import { CANON } from '../content/canon.mjs';
import { PROVERBS, CAPITALS, EMOJI_QUIZ, FIVE_SEC, TONGUE, IF_TALK, TMI_TALK, YEAR_END } from '../content/data-2027.mjs';
import fs from 'node:fs';

test('오목·사목·틱택토: 이긴 줄 찾기', () => {
  const g = new Array(169).fill(0);
  [0, 1, 2, 3, 4].forEach((i) => (g[5 * 13 + 3 + i] = 1));
  assert.equal(winLine(g, 13, 13, 5, 5, 5).length, 5);
  g[5 * 13 + 5] = 2;
  assert.equal(winLine(g, 13, 13, 5, 4, 5), null);
  const c4 = new Array(42).fill(0);
  [[5, 0], [4, 1], [3, 2], [2, 3]].forEach(([r, c]) => (c4[r * 7 + c] = 2));
  assert.deepEqual(winLine(c4, 6, 7, 3, 2, 4).sort((a, b) => a - b), [17, 23, 29, 35]);
  assert.equal(winLine(c4, 6, 7, 5, 6, 4), null);
  const t = [1, 2, 0, 0, 1, 2, 0, 0, 1];
  assert.equal(winLine(t, 3, 3, 2, 2, 3).length, 3);
  // 줄이 판 끝을 넘어 이어지지 않는다
  const edge = new Array(9).fill(0);
  edge[2] = edge[3] = edge[4] = 1;
  assert.equal(winLine(edge, 3, 3, 1, 0, 3), null);
});
test('2048: 밀기와 합치기', () => {
  assert.deepEqual(slide([2, 2, 2, 2]), [[4, 4, 0, 0], 8]);
  assert.deepEqual(slide([2, 0, 2, 4]), [[4, 4, 0, 0], 4]);
  assert.deepEqual(slide([4, 2, 2, 0]), [[4, 4, 0, 0], 4]);
  assert.deepEqual(slide([2, 4, 8, 16]), [[2, 4, 8, 16], 0]);
  const g = [2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0, 4, 0, 0, 4];
  const l = move2048(g, 0);
  assert.deepEqual(l.grid.slice(0, 4), [4, 0, 0, 0]);
  assert.equal(l.gain, 12);
  assert.deepEqual(move2048(g, 2).grid.slice(12), [0, 0, 0, 8]);
  assert.equal(move2048(g, 3).grid[12], 4);
  assert.equal(move2048(g, 3).grid[8], 2);
  assert.equal(move2048([2, 4, 2, 4, 4, 2, 4, 2, 2, 4, 2, 4, 4, 2, 4, 2], 1).moved, false);
});
test('마니또: 자기 자신이 나오지 않고 모두 한 번씩 받는다', () => {
  const names = ['가', '나', '다', '라', '마'];
  const m = manitoPairs(names);
  for (const n of names) assert.notEqual(m[n], n);
  assert.deepEqual(Object.values(m).sort(), names.slice().sort());
});
test('2027 새 게임: 그림·화면·기록 형식이 모두 있다', () => {
  assert.equal(GAMES_2027.length + SOLO_2027.length, 40);
  for (const g of [...GAMES_2027, ...SOLO_2027]) {
    assert.ok(fs.existsSync(`public/img/nolda/g/${g.slug}.webp`), `그림 없음: ${g.slug}`);
    assert.ok(g.faq.length >= 2 && g.tips.length >= 1 && g.alias.length >= 2, g.slug);
    if (g.play.kind === 'tool' || g.play.kind === 'solo') assert.equal(CANON[g.slug], g.play.href, g.slug);
    if (g.play.kind === 'helper' || g.play.kind === 'cards') assert.ok(fs.existsSync(`public/go/${g.slug}.html`), `화면 없음: ${g.slug}`);
    if (g.play.kind === 'tool') assert.ok(fs.existsSync(`public/tools/${g.slug}.html`), g.slug);
    if (g.play.kind === 'solo') assert.ok(SOLO.find((s) => s.id === g.slug), g.slug);
  }
  assert.ok(GAMES.length >= 100);
  assert.equal(fmtScore('2048', 12345), '12,345점');
  assert.equal(fmtScore('tap10', 88), '88번');
  assert.equal(fmtScore('dodge', 31500), '31.5초');
});
test('2027 새 게임: 설명에 적은 개수가 실제 자료와 같다', () => {
  const has = (slug, text) => assert.ok(JSON.stringify(bySlug[slug].faq).includes(text), `${slug}: ${text}`);
  has('proverb', `${PROVERBS.length}개`);
  has('capital', `${CAPITALS.length}개`);
  has('five-sec', `${FIVE_SEC.length}가지`);
  has('tongue', `${TONGUE.length}개`);
  has('if-talk', `${IF_TALK.length}개`);
  has('tmi-talk', `${TMI_TALK.length}개`);
  assert.equal(YEAR_END.length, 36);
  const n = (p) => EMOJI_QUIZ.filter((x) => x[2] === p).length;
  has('emoji-quiz', `속담 ${n('saying')}개, 음식 ${n('food')}개, 옛이야기·동화 ${n('tale')}개`);
});
