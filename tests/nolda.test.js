import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceOf } from '../src/nolda.js';
import { altOf } from '../content/i18n-core.mjs';
import { GAMES_I18N } from '../content/i18n.mjs';
import { I18N_SLUGS } from '../content/i18n-core.mjs';

test('유입 경로: 검색엔진·SNS·캠페인·직접 방문을 나눈다', () => {
  assert.equal(sourceOf('https://m.search.naver.com/search.naver?q=술게임', '', 'nolda.test'), 'naver');
  assert.equal(sourceOf('https://www.google.co.kr/', '', 'nolda.test'), 'google');
  assert.equal(sourceOf('https://search.daum.net/', '', 'nolda.test'), 'daum·kakao');
  assert.equal(sourceOf('https://chatgpt.com/', '', 'nolda.test'), 'chatgpt');
  assert.equal(sourceOf('https://nolda.test/games', '', 'nolda.test'), 'direct');
  assert.equal(sourceOf('', 'Insta_Story', 'nolda.test'), 'utm:insta_story');
  assert.equal(sourceOf('not a url', '', 'nolda.test'), 'direct');
});
test('다국어 짝 페이지와 번역 데이터가 서로 맞다', () => {
  assert.deepEqual(altOf('/games/369'), { ko: '/games/369', en: '/en/games/369', zh: '/zh/games/369', ja: '/ja/games/369' });
  assert.equal(altOf('/en/'), altOf('/'));
  for (const s of I18N_SLUGS) for (const l of ['en', 'zh', 'ja']) {
    const t = GAMES_I18N[s] && GAMES_I18N[s][l];
    assert.ok(t && t[0] && t[2] && t[3].length >= 3, `${s} ${l}`);
  }
});
