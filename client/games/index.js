// 게임 화면 목록. 서버의 src/games/index.js 와 같은 id 를 쓴다.
import { quizUI } from './quiz-ui.js';
import { whoUI } from './who-ui.js';
import { balanceUI } from './balance-ui.js';
import { starUI } from './star-ui.js';
import { liarUI } from './liar-ui.js';
import { relayUI } from './relay-ui.js';
import { chosungUI } from './chosung-ui.js';
import { gestureUI } from './gesture-ui.js';

export const GAME_UI = {
  quiz: quizUI,
  who: whoUI,
  balance: balanceUI,
  star: starUI,
  liar: liarUI,
  relay: relayUI,
  chosung: chosungUI,
  gesture: gestureUI,
};
