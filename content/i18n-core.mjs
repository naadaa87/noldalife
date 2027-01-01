// 다국어 공통: 언어 목록과 한국어 ↔ 외국어 짝 페이지 표. layout·빌드·서버 사이트맵이 같이 쓴다.
export const LANGS = {
  ko: { label: '한국어', short: 'KO', home: '/', html: 'ko', og: 'ko_KR' },
  en: { label: 'English', short: 'EN', home: '/en/', html: 'en', og: 'en_US' },
  zh: { label: '简体中文', short: '中文', home: '/zh/', html: 'zh-Hans', og: 'zh_CN' },
  ja: { label: '日本語', short: '日本語', home: '/ja/', html: 'ja', og: 'ja_JP' },
};
export const FOREIGN = ['en', 'zh', 'ja'];
// 외국어 상세 페이지가 있는 게임(외국인에게 많이 찾는 한국 모임 게임 + 말이 필요 없는 게임)
export const I18N_SLUGS = ['369', 'br31', 'bunny', 'strawberry', 'apt', 'subway', 'death', 'zero', 'nunchi', 'fold', 'king', 'truth-or-mission', 'never', 'balance', 'liar', 'mafia', 'yut', 'rps-king', 'ladder', 'roulette', 'bottle', 'pick', 'reaction', 'order25', 'memory', 'timing10', 'oddcolor', 'mukjjippa', '007bang', 'cham', 'dice', 'coin', 'race', 'crocodile', 'omok', 'connect4', '2048', 'mines'];
import { gamePath } from './canon.mjs';
// 페이지 짝: [한국어, 외국어 경로(언어 코드 없이)]
const PAIRS = [
  ['/', '/'],
  ['/games', '/games'],
  ['/about', '/about'],
  ['/guide/drinking-games-list', '/korean-drinking-games'],
  ['/tools', '/tools'],
  ['/solo', '/solo'],
  ...I18N_SLUGS.map((s) => [gamePath(s), `/games/${s}`]),
];
const MAP = {};
for (const [ko, f] of PAIRS) {
  const set = { ko };
  for (const l of FOREIGN) set[l] = `/${l}${f === '/' ? '/' : f}`;
  for (const p of Object.values(set)) MAP[p] = set;
}
export const altOf = (path) => MAP[path] || null;
export const ALL_ALTS = () => Object.values(MAP).filter((v, i, a) => a.indexOf(v) === i);
