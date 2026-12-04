// 게임 목록. 새 게임은 여기에 등록한다.
import { quiz, COUNTS } from './quiz.js';
import { who, WHO_COUNTS, MAX_CUSTOM } from './who.js';
import { balance, BAL_COUNTS, BAL_MODES, BAL_MAX_CUSTOM, SIDE_MAX } from './balance.js';
import { star, STAR_COUNTS, STAR_MAX_CUSTOM } from './star.js';
import { liar, LIAR_MODES, LIAR_SAYS, LIAR_ROUNDS, LIAR_MAX, CATCH_POINTS, LIAR_POINTS, PREDICT_POINTS } from './liar.js';
import { TOPICS } from '../content/quiz-bank.js';
import { WHO_PACKS } from '../content/who-bank.js';
import { BALANCE_PACKS } from '../content/balance-bank.js';
import { STAR_PACKS } from '../content/star-bank.js';
import { LIAR_TOPICS, LIAR_GROUPS } from '../content/liar-bank.js';
import { relay, RELAY_MODES, RELAY_STARTS, RELAY_MAX_STEPS, RELAY_MAX_PLAYERS, LIKE_POINTS } from './relay.js';
import { chosungGame, CS_MODES, CS_COUNTS, CS_TEAMS, TEAM_NAMES, RANK_POINTS, BASE_POINTS, HINT_COST, MIN_POINTS, TEAM_POINTS } from './chosung.js';
import { CHOSUNG_TOPICS } from '../content/chosung-bank.js';
import { gesture, GS_LEVELS, GS_MODES, GS_TV, GS_TURN_SECS, GS_ROUNDS, GS_TEAM_OPTS, PASS_MAX, TEAM_NAMES as GS_TEAM_NAMES } from './gesture.js';

export const GAMES = {
  quiz,
  who,
  balance,
  star,
  liar,
  relay,
  chosung: chosungGame,
  gesture,
};

// 홈페이지·대기실에 보여 줄 1차 라인업(제작 순서). ready=true 인 것만 플레이할 수 있다.
export const LINEUP = [
  {
    id: 'quiz',
    no: 'G01',
    name: '놀다 퀴즈쇼',
    desc: '빨리 맞힐수록 점수가 커지는 4지선다 퀴즈',
    people: '1~20명',
    time: '2~6분',
    ready: true,
    opts: {
      topics: TOPICS,
      counts: COUNTS,
      modes: [
        { id: 'speed', label: '속도전', hint: '빨리 맞힐수록 점수가 커져요' },
        { id: 'accuracy', label: '정확도', hint: '맞힌 개수로만 겨뤄요' },
      ],
    },
  },
  {
    id: 'who',
    no: 'G02',
    name: '우리 중에 누가?',
    desc: '서로를 두고 웃는 익명 투표, 연말 시상식 모드',
    people: '4~15명',
    time: '5분 안팎',
    ready: true,
    opts: {
      modes: [
        { id: 'vote', label: '질문 투표', hint: '질문마다 한 명을 고르고, 누가 1등 할지 예측해요.' },
        { id: 'awards', label: '연말 시상식', hint: '부문마다 상 받을 사람을 고른 뒤 시상식처럼 한 명씩 발표해요.' },
      ],
      packs: WHO_PACKS,
      counts: WHO_COUNTS,
      maxCustom: MAX_CUSTOM,
    },
  },
  {
    id: 'balance',
    no: 'G03',
    name: '밸런스 게임',
    desc: '둘 중 하나, 소수파는 해명하기',
    people: '2~20명',
    time: '3~5분',
    ready: true,
    opts: {
      modes: BAL_MODES,
      packs: BALANCE_PACKS,
      counts: BAL_COUNTS,
      maxCustom: BAL_MAX_CUSTOM,
      sideMax: SIDE_MAX,
    },
  },
  {
    id: 'star',
    no: 'G04',
    name: '주인공 퀴즈',
    desc: '주인공을 누가 제일 잘 알까',
    people: '2~15명',
    time: '7~10분',
    ready: true,
    opts: {
      packs: STAR_PACKS,
      counts: STAR_COUNTS,
      maxCustom: STAR_MAX_CUSTOM,
      prep: true,
    },
  },
  {
    id: 'liar',
    no: 'G05',
    name: '라이어 게임',
    desc: '제시어를 모르는 한 사람 찾기',
    people: '3~12명(+관객)',
    time: '7~10분',
    ready: true,
    opts: {
      topics: LIAR_TOPICS,
      groups: LIAR_GROUPS,
      modes: LIAR_MODES,
      says: LIAR_SAYS,
      rounds: LIAR_ROUNDS,
      max: LIAR_MAX,
      points: { catch: CATCH_POINTS, liar: LIAR_POINTS, predict: PREDICT_POINTS },
    },
  },
  {
    id: 'relay',
    no: 'G06',
    name: '그림 릴레이',
    desc: '그림과 문장이 돌고 돌면',
    people: '3~15명',
    time: '8~10분',
    ready: true,
    opts: { modes: RELAY_MODES, starts: RELAY_STARTS, maxSteps: RELAY_MAX_STEPS, max: RELAY_MAX_PLAYERS, likePoints: LIKE_POINTS },
  },
  {
    id: 'chosung',
    no: 'G07',
    name: '초성 퀴즈',
    desc: '초성만 보고 먼저 맞히기',
    people: '1~20명',
    time: '3~5분',
    ready: true,
    opts: {
      topics: CHOSUNG_TOPICS,
      modes: CS_MODES,
      counts: CS_COUNTS,
      teams: CS_TEAMS,
      teamNames: TEAM_NAMES,
      points: { rank: RANK_POINTS, base: BASE_POINTS, hint: HINT_COST, min: MIN_POINTS, team: TEAM_POINTS },
    },
  },
  {
    id: 'gesture',
    no: 'G08',
    name: '몸으로 말해요',
    desc: '말없이 몸짓으로 팀 대결',
    people: '4~20명',
    time: '5~15분',
    ready: true,
    opts: { levels: GS_LEVELS, modes: GS_MODES, tv: GS_TV, secs: GS_TURN_SECS, rounds: GS_ROUNDS, teams: GS_TEAM_OPTS, passMax: PASS_MAX, teamNames: GS_TEAM_NAMES },
  },
];
