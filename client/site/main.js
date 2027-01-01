// 놀다 사이트 묶음(site.js) 시작점
import { $$, log } from './util.js';
import { initMode } from './mode.js';
import { initHome, initGames, initRoom, initDetail, initPartner, initFeedback } from './pages.js';
import { initTool } from './tools.js';
import { PLAYERS } from './go.js';
import { PLAYERS2, TOOLS2 } from './go2.js';
import { PLAYERS3, TOOLS3 } from './go3.js';
import { SOLO2 } from './solo2.js';
import { GAMES as SOLO_ENGINES } from './solo.js';
import { TOOLS } from './tools.js';
import { initMember } from './api.js';
import { initLogin, initJoin, initReset, initMe, initRank, initLevel } from './account.js';
import { initCommunity, initPost, initWrite, flushPostReward } from './community.js';
import { initSolo, initSoloIndex } from './solo.js';
import { initHomeMember, initDetailMember } from './home2.js';
import { initList } from './list.js';
import { initTrack, initFav, initSearch, initBook, initPlanner, initMeExtra, initLangNote } from './nolda.js';

Object.assign(PLAYERS, PLAYERS2, PLAYERS3);
Object.assign(TOOLS, TOOLS2, TOOLS3);
Object.assign(SOLO_ENGINES, SOLO2);
const PAGES = { search: initSearch, book: initBook, planner: initPlanner, login: initLogin, join: initJoin, reset: initReset, me: initMe, rank: initRank, level: initLevel, community: initCommunity, 'com-post': initPost, 'com-write': initWrite, solo: initSolo, 'solo-index': initSoloIndex };

function boot() {
  initMode();
  initFeedback();
  initMember();
  initTrack();
  initFav();
  initLangNote();
  if (document.body.dataset.app === 'me') initMeExtra();
  $$('[data-log]').forEach((a) => a.addEventListener('click', () => log(a.dataset.log)));
  const app = document.body.dataset.app || '';
  try {
    if (PAGES[app]) PAGES[app]();
    else if (app === 'home') {
      initHome();
      initHomeMember();
    }
    else if (app === 'list') initList();
    else if (app === 'games') initGames();
    else if (app === 'room') initRoom();
    else if (app === 'detail') {
      initDetail();
      initDetailMember();
    }
    else if (app === 'partner') initPartner();
    else if (app.startsWith('tool-')) initTool();
    else if (PLAYERS[app]) PLAYERS[app]();
    if (app === 'com-post') flushPostReward();
  } catch (e) {
    console.error(e);
  }
  // 공간 QR로 들어온 경우 표시
  const src = new URLSearchParams(location.search).get('src');
  if (src && /^[a-z0-9-]{1,20}$/.test(src)) log(`src:${src}`);
  // 오프라인에서도 열리게
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
