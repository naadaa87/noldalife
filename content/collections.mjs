// 질문·제시어·문제 모음 글(/list/…). 게임에 실제로 쓰는 카드와 문제를 읽기 좋게 펼쳐 놓은 페이지다.
// 목록 데이터는 게임 화면과 같은 파일에서 가져오므로, 카드를 고치면 이 페이지도 함께 바뀐다.
import { BALANCE_BANK, BALANCE_PACKS } from '../src/content/balance-bank.js';
import { WHO_BANK, WHO_PACKS } from '../src/content/who-bank.js';
import { CHOSUNG_BANK, CHOSUNG_TOPICS } from '../src/content/chosung-bank.js';
import { GESTURE_BANK, GESTURE_LEVELS } from '../src/content/gesture-bank.js';
import { LIAR_TOPICS, LIAR_WORDS } from '../src/content/liar-bank.js';
import { DECKS } from './decks.mjs';
import { PENALTIES } from './penalties.mjs';
import { COLLECTIONS_2027 } from './collections-2027.mjs';
import { OX_BANK, RIDDLES, BINGO_PROMPTS, FOUR_WORDS, KING_ORDERS, DUO_SYNC } from './more-data.mjs';

const U = '2026-12-26';
const pile = (deck, i = 0, lv = 2) => DECKS[deck].piles[i].items.filter((x) => (x.lv || 1) <= lv).map((x) => x.t);
const packs = (list) => list.filter((p) => p.id !== 'mix');
const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const initials = (s) =>
  [...s].map((c) => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? INITIALS[Math.floor(n / 588)] : c; }).join('');
// 한쪽으로 몰리지 않게 일정한 간격으로 n 개를 고른다(빌드할 때마다 같은 결과)
const spread = (list, n) => (list.length <= n ? list : Array.from({ length: n }, (_, i) => list[Math.floor((i * list.length) / n)]));

// kind: list(문장), chips(낱말), qa(문제+답), vs(둘 중 하나)
export const COLLECTIONS = [
  {
    slug: 'balance-game-questions', game: 'balance', name: '밸런스게임 질문 모음', updated: U, unit: '개', kind: 'vs',
    title: '밸런스게임 질문 모음 300개 — 음식·연애·직장·여행·상상',
    desc: '바로 읽어 주기만 하면 되는 밸런스게임 질문 300개를 음식, 연애, 직장, 여행, 상상, 파티 여섯 갈래로 나눠 정리했어요. 회식이나 첫 모임에서 쓸 때 고르는 요령도 있어요.',
    short: '밸런스게임은 두 가지 중 하나를 고르고 왜 골랐는지 이야기하는 게임이에요. 처음 만난 자리라면 음식이나 여행 질문으로 시작하고, 친해진 뒤에 상상이나 연애 질문으로 넘어가면 대화가 오래 이어져요.',
    how: ['질문을 읽고 “하나, 둘, 셋”에 맞춰 모두 동시에 손가락으로 답해요. 1번이면 하나, 2번이면 둘을 펴요.', '적게 나온 쪽부터 이유를 들어요. 소수파가 다수파를 설득하면 재미가 커져요.', '질문 하나에 2분을 넘기지 말고 다음으로 넘어가세요. 열 문제면 20분이 금방 가요.'],
    sections: packs(BALANCE_PACKS).map((p) => ({ h: `${p.label} 밸런스게임 질문`, p: p.hint, items: BALANCE_BANK.filter((b) => b.t === p.id).map((b) => [b.a, b.b]) })),
    faq: [
      { q: '밸런스게임은 몇 문제가 적당한가요?', a: '한자리에서 열 문제 안팎이면 충분해요. 질문 하나에 1~2분씩 이야기하면 15~20분 정도 걸려요.' },
      { q: '회사에서 하기 좋은 밸런스게임 질문은요?', a: '직장 묶음과 음식 묶음이 무난해요. 연애 질문은 회사 모임에서는 빼는 편이 좋아요.' },
      { q: '질문을 화면에 하나씩 띄울 수 있나요?', a: '네. 놀다 밸런스게임을 열면 묶음을 골라 질문이 한 장씩 나와요. TV와 각자 폰으로 투표하는 방 게임 버전도 있어요.' },
    ],
    related: ['who-is-game-questions', 'icebreaking-questions', 'couple-questions'],
  },
  {
    slug: 'liar-game-words', game: 'liar', name: '라이어 게임 제시어 모음', updated: U, unit: '개', kind: 'chips',
    title: '라이어 게임 제시어 모음 900개 — 주제 30가지',
    desc: '라이어 게임에 바로 쓸 수 있는 제시어 900개를 음식, 장소, 직업, 동물, 학교, 회사 등 30개 주제로 나눠 정리했어요. 난이도 조절법과 진행 요령도 함께 볼 수 있어요.',
    short: '라이어 게임 제시어는 모두가 아는 낱말이고 한 문장으로 설명할 수 있어야 좋아요. 처음이라면 한식이나 동물처럼 설명할 거리가 많은 주제로, 익숙해지면 생활용품이나 날씨처럼 서로 비슷한 낱말이 많은 주제로 바꿔 보세요.',
    how: ['진행자가 주제를 알려 주고, 라이어 한 명을 뺀 모두에게 같은 제시어를 몰래 보여 줘요.', '한 사람씩 제시어를 한 문장으로 설명해요. 너무 쉽게 말하면 라이어가 눈치채요.', '투표로 라이어를 찾고, 걸린 라이어가 제시어를 맞히면 역전이에요.'],
    sections: LIAR_TOPICS.map((t) => ({ h: `${t.label} 제시어`, items: LIAR_WORDS.filter((w) => w.topic === t.id).map((w) => w.word) })),
    faq: [
      { q: '제시어를 진행자 없이 나눠 줄 수 있나요?', a: '놀다 라이어 게임을 열고 폰을 한 명씩 돌려 보면 돼요. 화면을 누르고 있는 동안만 제시어가 보이고, 라이어에게는 라이어라고만 나와요. 진행자도 함께 놀 수 있어요.' },
      { q: '바보 라이어에는 어떤 제시어가 좋나요?', a: '바보 라이어는 라이어에게 비슷한 다른 낱말을 주는 방식이라, 같은 주제 안에서 닮은 낱말 두 개를 고르면 돼요. 김치찌개와 된장찌개처럼 설명이 겹칠수록 어려워져요.' },
      { q: '몇 명일 때 가장 재미있나요?', a: '세 명부터 할 수 있지만 다섯에서 여덟 명일 때 추리하는 재미가 가장 커요.' },
    ],
    related: ['speed-quiz-words', 'chosung-quiz', 'four-letter-words'],
  },
  {
    slug: 'chosung-quiz', game: 'chosung', name: '초성 퀴즈 문제 모음', updated: U, unit: '문제', kind: 'qa', hide: true,
    title: '초성 퀴즈 문제 모음 300개 — 음식·동물·영화·노래 정답 포함',
    desc: '초성만 보고 맞히는 초성 퀴즈 문제 300개를 음식, 동물, 영화, 노래 제목, 속담, 지하철역, 나라·도시, 직업, 물건, 파티 열 가지 주제로 정리했어요. 정답은 가리고 볼 수 있어요.',
    short: '초성 퀴즈는 ㄸㅂㅇ처럼 첫소리만 보고 떡볶이를 맞히는 게임이에요. 음식이나 동물은 쉽고, 속담과 노래 제목은 어려워요. 진행자가 초성을 읽어 주고 먼저 외친 사람에게 1점을 주면 바로 시작할 수 있어요.',
    how: ['주제를 먼저 알려 주고 초성을 읽거나 적어서 보여 줘요.', '먼저 답을 외친 사람이 1점을 가져가요. 10초가 지나면 첫 글자를 힌트로 주세요.', '팀으로 할 때는 팀마다 돌아가며 한 문제씩 풀면 목소리 큰 사람만 맞히는 일이 없어요.'],
    sections: CHOSUNG_TOPICS.map((t) => ({ h: `${t.label} 초성 퀴즈`, items: spread(CHOSUNG_BANK.filter((c) => c.t === t.id), 30).map((c) => [initials(c.a).replace(/\s+/g, ' '), c.a]) })),
    faq: [
      { q: '초성이 같은 다른 단어를 말하면 정답인가요?', a: '주제에 맞고 초성이 같으면 정답으로 쳐 주는 편이 재미있어요. 시작하기 전에 어떻게 할지만 정해 두세요.' },
      { q: '문제가 더 필요하면 어디서 보나요?', a: '놀다 초성 게임에는 주제마다 150개씩 모두 1,500문제가 들어 있어요. 화면에 하나씩 나와서 진행자도 같이 맞힐 수 있어요.' },
      { q: '혼자서도 할 수 있나요?', a: '초성 타임어택에서 혼자 풀고 기록을 남길 수 있어요.' },
    ],
    related: ['nonsense-quiz', 'ox-quiz-questions', 'speed-quiz-words'],
  },
  {
    slug: 'nonsense-quiz', game: 'riddle', name: '넌센스 퀴즈 모음', updated: U, unit: '문제', kind: 'qa', hide: true,
    title: '넌센스 퀴즈 모음 — 웃긴 말장난 문제와 수수께끼 정답까지',
    desc: '“왕이 넘어지면?” 같은 말장난 넌센스 퀴즈와 아이도 풀 수 있는 옛 수수께끼를 정답과 함께 정리했어요. 정답을 가리고 볼 수 있어서 문제 내기 편해요.',
    short: '넌센스 퀴즈는 상식보다 말장난으로 푸는 문제예요. 어른끼리는 말장난 문제가, 아이와 함께라면 수수께끼가 잘 맞아요. 다섯 문제에 한 번씩 섞어 내면 퀴즈 시간이 지루하지 않아요.',
    how: ['정답 가리기를 켜고 문제를 소리 내어 읽어 주세요.', '10초쯤 기다렸다가 아무도 못 맞히면 글자 수나 첫 글자를 힌트로 줘요.', '정답이 나오면 바로 다음 문제로 넘어가세요. 넌센스는 속도가 생명이에요.'],
    sections: [
      { h: '말장난 넌센스 퀴즈', p: '글자를 쪼개거나 소리가 비슷한 말을 떠올리면 풀리는 문제예요.', items: RIDDLES.filter((r) => r[2] === 'pun').map((r) => [r[0], r[1]]) },
      { h: '아이와 풀기 좋은 수수께끼', p: '사물의 특징으로 맞히는 문제라 초등학생도 함께 풀 수 있어요.', items: RIDDLES.filter((r) => r[2] !== 'pun').map((r) => [r[0], r[1]]) },
    ],
    faq: [
      { q: '넌센스 퀴즈는 몇 문제가 적당한가요?', a: '한 번에 열 문제쯤이 좋아요. 더 하고 싶으면 상식이나 OX 퀴즈와 번갈아 내세요.' },
      { q: '회식에서 써도 괜찮을까요?', a: '사람을 놀리거나 민망한 문제는 넣지 않아서 회사 모임에서도 쓸 수 있어요.' },
    ],
    related: ['ox-quiz-questions', 'chosung-quiz', 'family-questions'],
  },
  {
    slug: 'ox-quiz-questions', game: 'ox-quiz', name: 'OX 퀴즈 문제 모음', updated: U, unit: '문제', kind: 'qa', hide: true,
    title: 'OX 퀴즈 문제와 정답 모음 — 상식 문제 해설 포함',
    desc: '단체 레크리에이션과 교실에서 쓰기 좋은 상식 OX 퀴즈를 정답, 해설과 함께 정리했어요. 쉬운 문제와 헷갈리는 문제를 나눠 두어 순서를 짜기 편해요.',
    short: 'OX 퀴즈는 문제를 듣고 O와 X 중 한쪽으로 움직이는 단체 게임이에요. 처음 두세 문제는 쉬운 걸로 모두를 살려 두고, 중간부터 헷갈리는 문제를 내면 마지막까지 긴장이 이어져요.',
    how: ['바닥이나 벽에 O 자리와 X 자리를 나눠요. 공간이 좁으면 팔로 O와 X를 만들어요.', '문제를 두 번 읽고 5초를 세요. 5초가 지나면 자리를 바꿀 수 없어요.', '정답과 해설을 함께 읽어 주세요. 해설이 있어야 틀린 사람도 고개를 끄덕여요.', '모두 탈락하면 바로 앞 문제에서 살아 있던 사람을 다시 살려 이어 가요.'],
    sections: [
      { h: '쉬운 OX 퀴즈', p: '초등학생부터 어른까지 함께 풀 수 있는 문제예요. 첫 순서에 두세 개 쓰세요.', items: OX_BANK.filter((q) => q[3]).map((q) => [q[0], `${q[1] ? 'O' : 'X'} — ${q[2]}`]) },
      { h: '헷갈리는 OX 퀴즈', p: '알 것 같은데 틀리기 쉬운 문제예요. 인원이 줄지 않을 때 꺼내세요.', items: OX_BANK.filter((q) => !q[3]).map((q) => [q[0], `${q[1] ? 'O' : 'X'} — ${q[2]}`]) },
    ],
    faq: [
      { q: 'OX 퀴즈는 몇 문제를 준비해야 하나요?', a: '50명이면 열다섯 문제쯤 준비하세요. 보통 일고여덟 문제에서 승부가 나지만, 많이 살아남을 때를 대비해 여유 있게 두는 게 좋아요.' },
      { q: '화면에 띄워서 진행할 수 있나요?', a: '놀다 OX 퀴즈를 큰 화면에 열면 문제와 정답, 해설이 차례로 나와요. 진행자는 버튼만 누르면 돼요.' },
      { q: '각자 휴대폰으로도 할 수 있나요?', a: '놀다 퀴즈쇼로 방을 열면 한 방에 20명까지 각자 폰으로 문제를 풀 수 있어요.' },
    ],
    related: ['nonsense-quiz', 'chosung-quiz', 'speed-quiz-words'],
  },
  {
    slug: 'party-penalties', href: '/penalty', hrefLabel: '벌칙 룰렛 돌리기', name: '벌칙 모음', updated: U, unit: '가지', kind: 'list',
    title: '재미있는 벌칙 모음 — 술 없이도 웃긴 게임 벌칙 47가지',
    desc: '노래 한 소절부터 즉석 광고까지, 술 없이도 분위기가 사는 게임 벌칙을 가벼운 것과 조금 용기가 필요한 것으로 나눠 정리했어요. 벌칙을 정할 때 지킬 점도 있어요.',
    short: '좋은 벌칙은 30초 안에 끝나고, 하는 사람과 보는 사람이 같이 웃는 벌칙이에요. 처음 만난 자리에서는 노래 한 소절이나 칭찬 세 가지처럼 가벼운 것만 쓰고, 친한 사이라면 즉석 광고나 말끝에 ‘냥’ 붙이기로 수위를 올려 보세요.',
    how: ['벌칙은 게임을 시작하기 전에 정하고 모두에게 알려 줘요.', '한 사람에게 패스권을 두 장씩 줘요. 쓴 사람에게 이유를 묻지 않아요.', '사진이나 영상으로 남길 때는 먼저 물어보세요.'],
    sections: [
      { h: '누구나 할 수 있는 가벼운 벌칙', p: '첫 모임이나 회사 모임에서도 부담 없는 벌칙이에요.', items: PENALTIES.filter((p) => p.lv === 1).map((p) => p.t) },
      { h: '조금 용기가 필요한 벌칙', p: '서로 편한 사이일 때 쓰세요.', items: PENALTIES.filter((p) => p.lv === 2).map((p) => p.t) },
    ],
    faq: [
      { q: '술을 안 마시는 사람에게는 어떤 벌칙이 좋나요?', a: '이 목록은 모두 술이 없는 벌칙이에요. 처음부터 벌칙을 술 대신 미션으로 정해 두면 따로 배려할 일이 없어져요.' },
      { q: '피해야 할 벌칙은 무엇인가요?', a: '몸에 손을 대는 벌칙, 외모를 평가하는 벌칙, 한 사람만 계속 놀리는 벌칙, 연달아 술을 마시게 하는 벌칙이에요. 놀다 벌칙 룰렛에는 이런 벌칙을 넣지 않았어요.' },
      { q: '벌칙을 무작위로 뽑으려면요?', a: '놀다 벌칙 룰렛을 돌리면 수위에 맞는 벌칙이 하나씩 나와요. 패스권 장수도 화면에서 관리할 수 있어요.' },
    ],
    related: ['king-game-orders', 'truth-game-questions', 'balance-game-questions'],
  },
  {
    slug: 'icebreaking-questions', game: 'first-meet', name: '아이스브레이킹 질문 모음', updated: U, unit: '개', kind: 'list',
    title: '아이스브레이킹 질문 모음 — 처음 만난 자리에서 어색하지 않은 질문',
    desc: '첫 모임, 워크숍, 신입 환영회, 스터디에서 쓰기 좋은 아이스브레이킹 질문을 정리했어요. 한 문장으로 답할 수 있고 사생활을 캐묻지 않는 질문만 골랐어요.',
    short: '좋은 아이스브레이킹 질문은 정답이 없고, 10초 안에 답할 수 있고, 듣는 사람이 한마디 거들 수 있는 질문이에요. 나이·직업·연애를 묻는 대신 요즘 먹은 음식이나 주말을 물으면 누구도 불편하지 않아요.',
    how: ['종이에 적거나 화면에 띄워 한 사람이 하나씩 뽑아 답해요.', '답을 들은 사람 중 한 명이 “저도요” 또는 “저는 달라요”로 한마디를 붙여요.', '사람이 여덟 명을 넘으면 네다섯 명씩 나눠서 하세요. 기다리는 시간이 길어지면 다시 어색해져요.'],
    sections: [{ h: '처음 만난 사람에게 묻기 좋은 질문', items: pile('first-meet') }, { h: '조끼리 공통점을 찾는 주제', p: '질문 대신 주제를 주고 “우리 조 모두에게 해당하는 것”을 3분 안에 찾게 해 보세요.', items: pile('common-ground') }],
    faq: [
      { q: '아이스브레이킹은 몇 분이 적당한가요?', a: '열 명 안팎이면 10~15분이면 충분해요. 본 행사가 따로 있다면 10분을 넘기지 않는 편이 좋아요.' },
      { q: '회사 워크숍에서 피해야 할 질문은요?', a: '나이, 결혼과 연애, 학교, 고향, 종교, 정치처럼 사람을 나누는 질문은 빼세요.' },
      { q: '질문만으로 어색하면요?', a: '사람 빙고나 밸런스게임처럼 몸을 움직이거나 동시에 답하는 게임으로 시작하면 말수가 적은 사람도 끼기 쉬워요.' },
    ],
    related: ['people-bingo-prompts', 'balance-game-questions', 'telepathy-topics'],
  },
  {
    slug: 'couple-questions', game: 'couple', name: '커플 질문 모음', updated: U, unit: '개', kind: 'list',
    title: '커플 질문 모음 — 서로를 더 알게 되는 연인 문답',
    desc: '연인끼리 서로의 답을 맞혀 보는 커플 질문을 가볍게 시작하는 질문, 추억을 떠올리는 질문, 나를 맞혀 보라는 질문으로 나눠 정리했어요.',
    short: '커플 문답은 한 사람이 질문을 읽고 상대가 답을 맞히는 방식이 가장 재미있어요. 좋아하는 음식 같은 가벼운 질문 다섯 개로 시작해 첫 데이트 이야기로 넘어가면 이야기가 자연스럽게 길어져요.',
    how: ['질문을 읽고 상대가 먼저 답을 예상해요. 그다음 본인이 진짜 답을 말해요.', '맞히면 1점. 열 문제를 풀고 점수가 낮은 쪽이 다음 데이트 코스를 짜요.', '답하기 싫은 질문은 그냥 넘겨요. 넘긴 이유는 묻지 않아요.'],
    sections: [
      { h: '가볍게 시작하는 커플 질문', items: DECKS.couple.piles[0].items.filter((x) => x.lv === 1).map((x) => x.t) },
      { h: '우리 이야기를 꺼내는 질문', items: DECKS.couple.piles[0].items.filter((x) => x.lv === 2).map((x) => x.t) },
      { h: '나를 얼마나 아는지 맞혀 보는 질문', p: '친구 사이에서도 그대로 쓸 수 있어요.', items: pile('know-me') },
    ],
    faq: [
      { q: '사귄 지 얼마 안 됐는데 해도 될까요?', a: '가볍게 시작하는 질문만 쓰세요. 틀려도 “이번에 알았네” 하고 넘어갈 수 있는 질문들이에요.' },
      { q: '같은 답을 고르는지 보는 게임도 있나요?', a: '텔레파시 테스트가 있어요. 두 가지 중 하나를 동시에 골라 열 문제 중 몇 개가 통했는지 알려 줘요.' },
    ],
    related: ['telepathy-topics', 'balance-game-questions', 'truth-game-questions'],
  },
  {
    slug: 'truth-game-questions', game: 'truth-or-mission', name: '진실게임 질문 모음', updated: U, unit: '개', kind: 'list',
    title: '진실게임 질문과 미션 모음 — 불편하지 않은 진실 혹은 도전',
    desc: '친구 모임과 MT에서 쓰기 좋은 진실게임 질문과 미션을 가벼운 것부터 솔직한 것까지 정리했어요. 난처한 질문을 피하는 규칙도 함께 볼 수 있어요.',
    short: '진실게임은 뽑힌 사람이 질문에 솔직히 답하거나, 답하기 싫으면 미션을 하는 게임이에요. 가벼운 질문을 두 바퀴 돌린 뒤 솔직한 질문으로 넘어가고, 패스권을 두 장씩 나눠 주면 서로 얼굴 붉힐 일이 없어요.',
    how: ['병 돌리기나 손가락 뽑기로 답할 사람을 정해요.', '뽑힌 사람이 진실과 미션 중 하나를 골라요. 진실을 고르면 질문에, 미션을 고르면 행동으로 답해요.', '여기서 나온 이야기는 밖에서 꺼내지 않기로 먼저 약속해요.'],
    sections: [
      { h: '가벼운 진실게임 질문', items: pile('truth-or-mission', 0, 1) },
      { h: '조금 더 솔직한 질문', items: DECKS['truth-or-mission'].piles[0].items.filter((x) => x.lv === 2).map((x) => x.t) },
      { h: '진실 대신 고르는 미션', items: pile('truth-or-mission', 1, 1) },
    ],
    faq: [
      { q: '처음 만난 사이에 진실게임을 해도 되나요?', a: '첫 만남에는 아이스브레이킹 질문이 더 편해요. 꼭 하고 싶다면 가벼운 질문만 쓰세요.' },
      { q: '대답하기 싫은 질문이 나오면요?', a: '미션으로 바꾸거나 패스권을 쓰면 돼요. 이유를 캐묻지 않는 게 규칙이에요.' },
    ],
    related: ['never-have-i-ever', 'party-penalties', 'who-is-game-questions'],
  },
  {
    slug: 'speed-quiz-words', game: 'gesture', name: '스피드 퀴즈 제시어 모음', updated: U, unit: '개', kind: 'chips',
    title: '스피드 퀴즈·몸으로 말해요 제시어 모음 400개 — 난이도별',
    desc: '몸짓이나 말로 설명해 맞히는 스피드 퀴즈 제시어 400개를 쉬움, 보통, 어려움, 어린이용으로 나눠 정리했어요. 팀 대결 진행 방법과 시간 배분도 함께 볼 수 있어요.',
    short: '스피드 퀴즈는 제시어 난이도가 재미를 좌우해요. 첫 판은 쉬운 낱말로 60초에 다섯 개쯤 맞히게 하고, 둘째 판부터 보통과 어려움을 섞으세요. 아이가 있으면 어린이용 제시어만 써도 어른까지 즐거워요.',
    how: ['팀을 나누고 팀마다 설명할 사람을 한 명 정해요.', '60~90초 동안 제시어를 말이나 몸짓으로 설명해요. 제시어에 들어간 글자는 말할 수 없어요.', '모르는 낱말은 두 번까지 넘길 수 있게 해 주세요.', '모든 팀이 끝나면 맞힌 개수를 더해 순위를 정해요.'],
    sections: GESTURE_LEVELS.map((l) => ({ h: `${l.id === 'kids' ? '어린이용' : `${l.label} 단계`} 스피드 퀴즈 제시어`, items: spread(GESTURE_BANK.filter((w) => w.lv === l.id), 100).map((w) => w.w) })),
    faq: [
      { q: '스피드 퀴즈 제한 시간은 몇 초가 좋나요?', a: '몸짓으로 하면 90초, 말로 설명하면 60초가 알맞아요. 어린이와 할 때는 30초를 더 주세요.' },
      { q: '제시어를 종이에 일일이 적어야 하나요?', a: '놀다 몸짓 스피드 퀴즈를 열면 제시어 1,000개가 화면에 하나씩 나오고 시간과 점수도 알아서 세어 줘요.' },
    ],
    related: ['four-letter-words', 'chosung-quiz', 'liar-game-words'],
  },
  {
    slug: 'who-is-game-questions', game: 'image', name: '이미지 게임 질문 모음', updated: U, unit: '개', kind: 'list',
    title: '이미지 게임 질문 모음 210개 — 우리 중에 제일 ~할 것 같은 사람은?',
    desc: '“우리 중에 제일 ~할 것 같은 사람은?”으로 시작하는 이미지 게임 질문 210개를 추억, 성격, 일상, 연애, 미래, 회사로 나눠 정리했어요.',
    short: '이미지 게임은 질문을 듣고 어울리는 사람을 동시에 가리키는 게임이에요. 많이 지목된 사람이 짧게 소감을 말하고 다음 질문을 내요. 외모나 약점을 건드리지 않는 질문을 고르면 지목된 사람도 같이 웃어요.',
    how: ['질문을 읽고 셋을 세면 모두 동시에 한 사람을 가리켜요.', '가장 많이 지목된 사람은 “억울하다” 또는 “인정한다”로 한마디해요.', '그 사람이 다음 질문을 골라요.'],
    sections: packs(WHO_PACKS).map((p) => ({ h: `${p.label} 이미지 게임 질문`, p: p.hint, items: WHO_BANK.filter((w) => w.t === p.id).map((w) => w.text) })),
    faq: [
      { q: '한 사람만 계속 지목되면 어떻게 하나요?', a: '세 번 지목된 사람은 다음 두 질문 동안 지목할 수 없게 하세요. 질문 묶음을 바꾸는 것도 방법이에요.' },
      { q: '누가 골랐는지 숨길 수 있나요?', a: '놀다 방 게임 ‘우리 중에 누가?’는 각자 폰으로 투표하고 표 수만 보여 줘요.' },
    ],
    related: ['balance-game-questions', 'never-have-i-ever', 'truth-game-questions'],
  },
  {
    slug: 'never-have-i-ever', game: 'fold', name: '손가락 접기 게임 질문 모음', updated: U, unit: '개', kind: 'list',
    title: '손병호 게임 질문 모음 — 손가락 접기 게임에 바로 쓰는 문장',
    desc: '손병호 게임으로 더 많이 알려진 손가락 접기 게임의 질문을 모았어요. “알람을 끄고 다시 잠들어 지각한 적 있다”처럼 모두가 공감하는 문장부터 솔직한 문장까지 있어요.',
    short: '손가락 접기 게임은 “~해 본 사람 접어!”라고 말해 해당하는 사람이 손가락을 하나씩 접고, 다섯 손가락을 먼저 다 접은 사람이 지는 게임이에요. 옷이나 외모보다 겪은 일을 말하는 문장이 훨씬 재미있고 이야기도 이어져요.',
    how: ['다섯 손가락을 펴고 시작해요. 한 사람씩 돌아가며 문장을 하나씩 말해요.', '해당하는 사람은 손가락을 하나 접어요. 거짓말은 안 돼요.', '다섯 개를 다 접은 사람이 벌칙을 받거나, 마지막까지 남은 사람이 이겨요.'],
    sections: [
      { h: '모두가 공감하는 가벼운 문장', items: DECKS.fold.piles[0].items.filter((x) => x.lv === 1).map((x) => x.t) },
      { h: '사연이 궁금해지는 문장', items: DECKS.fold.piles[0].items.filter((x) => x.lv === 2).map((x) => x.t) },
    ],
    faq: [
      { q: '손병호 게임과 손가락 접기 게임은 같은 게임인가요?', a: '네. 방송에서 유명해지면서 손병호 게임이라고 많이 불러요. 규칙은 다섯 손가락 접기와 같아요.' },
      { q: '한 사람을 노리고 문장을 만들어도 되나요?', a: '친한 사이라면 재미있지만, 외모나 사생활을 콕 집는 문장은 피하세요. 카드에 있는 문장을 쓰면 그런 걱정이 없어요.' },
      { q: '몇 명이 좋나요?', a: '네 명에서 여덟 명이 알맞아요. 사람이 너무 많으면 차례가 늦게 돌아와요.' },
    ],
    related: ['truth-game-questions', 'who-is-game-questions', 'balance-game-questions'],
  },
  {
    slug: 'four-letter-words', game: 'four-shout', name: '이구동성 게임 문제 모음', updated: U, unit: '개', kind: 'chips',
    title: '이구동성 게임 문제 모음 — 네 글자 단어 바로 쓰기',
    desc: '네 명이 한 글자씩 동시에 외치는 이구동성 게임에 쓸 네 글자 단어를 정리했어요. 사자성어, 음식, 놀이, 장소가 섞여 있어 난이도를 고르기 쉬워요.',
    short: '이구동성은 네 사람이 네 글자 단어를 한 글자씩 나눠 동시에 외치고, 다른 팀이 무슨 단어인지 맞히는 게임이에요. 받침이 많은 단어일수록 알아듣기 어려워서, 쉬운 단어 두 개 뒤에 어려운 단어 하나를 섞으면 알맞아요.',
    how: ['한 팀에서 네 명이 나와 각자 한 글자씩 맡아요.', '“하나, 둘, 셋”에 맞춰 동시에 자기 글자만 크게 외쳐요.', '맞히는 팀은 세 번 안에 답해야 해요. 첫 번째에 바로 맞히면 점수를 더 주세요.'],
    sections: [{ h: '네 글자 단어', items: FOUR_WORDS }],
    faq: [
      { q: '다섯 명이면 어떻게 하나요?', a: '한 명은 손동작으로 박자를 맞추는 지휘자를 맡으면 돼요. 다섯 글자 단어로 바꿔도 좋아요.' },
      { q: '제시어를 몰래 보여 주는 방법이 있나요?', a: '놀다 이구동성을 열면 화면을 누르고 있는 동안만 제시어가 보여요. 외치는 팀만 확인하고 시작하면 돼요.' },
    ],
    related: ['speed-quiz-words', 'chosung-quiz', 'liar-game-words'],
  },
  {
    slug: 'family-questions', game: 'family-talk', name: '가족 대화 질문 모음', updated: U, unit: '개', kind: 'list',
    title: '가족 대화 질문 모음 — 명절에 부모님·아이와 나누기 좋은 질문',
    desc: '설과 추석, 가족 여행에서 부모님과 아이가 함께 답할 수 있는 가족 대화 질문을 정리했어요. 취업, 결혼, 성적 이야기를 꺼내지 않아도 이야기가 이어지는 질문들이에요.',
    short: '명절에 대화가 끊기는 건 안부를 묻는 질문이 금방 바닥나기 때문이에요. “어릴 때 살던 동네에서 가장 기억나는 곳은 어디예요?”처럼 부모님의 옛날을 여쭙는 질문을 하나 꺼내면 이야기가 길게 이어져요.',
    how: ['식사가 끝나고 과일을 먹을 때 한 사람이 하나씩 뽑아 답해요.', '아이가 질문을 읽고 어른이 답하게 하면 분위기가 부드러워져요.', '답하기 어려운 질문은 다음 사람에게 넘겨도 돼요.'],
    sections: [{ h: '세대가 함께 답할 수 있는 질문', items: pile('family-talk') }],
    faq: [
      { q: '명절에 꺼내지 않는 게 좋은 이야기는요?', a: '취업, 결혼, 출산, 성적, 연봉처럼 비교가 되는 이야기예요. 이 목록에는 넣지 않았어요.' },
      { q: '아이가 어려도 할 수 있나요?', a: '글을 읽을 수 있으면 질문을 읽어 주는 역할을 맡겨 보세요. 답은 짧아도 괜찮아요.' },
    ],
    related: ['nonsense-quiz', 'couple-questions', 'telepathy-topics'],
  },
  {
    slug: 'telepathy-topics', game: 'telepathy', name: '텔레파시 게임 문제 모음', updated: U, unit: '개', kind: 'list',
    title: '텔레파시 게임 문제 모음 — 이심전심 주제와 둘 중 하나 질문',
    desc: '같은 답을 떠올려야 점수를 얻는 텔레파시 게임 주제와, 둘이서 동시에 고르는 이심전심 질문을 정리했어요. 커플, 친구, 처음 만난 팀 모두 쓸 수 있어요.',
    short: '텔레파시 게임은 “빨간색 과일 하나”처럼 주제를 듣고 동시에 답해, 같은 답을 말한 사람끼리 점수를 얻는 게임이에요. 내 취향보다 모두가 떠올릴 만한 답을 고르는 게 요령이에요.',
    how: ['주제를 읽고 10초 동안 생각해요. 폰 메모에 적으면 눈치 보기를 막을 수 있어요.', '셋을 세고 동시에 답을 보여 줘요.', '가장 많이 나온 답을 고른 사람이 1점씩 받아요. 열 주제쯤 하고 점수를 비교하세요.'],
    sections: [
      { h: '여럿이 하는 텔레파시 주제', items: pile('telepathy') },
      { h: '둘이서 고르는 이심전심 질문', p: '두 가지 중 하나를 동시에 고르세요.', items: DUO_SYNC.map((s) => { const [q, a, b] = s.split('|'); return `${q} ${a} / ${b}`; }) },
    ],
    faq: [
      { q: '이심전심 게임과 같은 건가요?', a: '네. 같은 답을 맞히면 점수를 얻는 방식이라 이심전심이라고도 불러요.' },
      { q: '몇 명부터 할 수 있나요?', a: '여럿이 하는 주제는 세 명부터, 둘 중 하나 질문은 두 명이서 하기 좋아요.' },
    ],
    related: ['couple-questions', 'icebreaking-questions', 'balance-game-questions'],
  },
  {
    slug: 'king-game-orders', game: 'king', name: '왕게임 명령 모음', updated: U, unit: '개', kind: 'list',
    title: '왕게임 명령 모음 — 신체 접촉 없이도 재미있는 명령',
    desc: '왕게임에서 바로 쓸 수 있는 명령을 정리했어요. 몸에 닿거나 민망한 명령은 빼고, 성대모사와 즉석 광고처럼 모두가 웃을 수 있는 것만 골랐어요.',
    short: '왕게임은 왕을 뽑은 사람이 번호로 명령을 내리는 게임이에요. 좋은 명령은 1분 안에 끝나고, 시키는 사람도 할 수 있는 명령이에요. “2번과 5번이 즉석 광고 찍기”처럼 둘이 함께하는 명령이 반응이 가장 좋아요.',
    how: ['사람 수만큼 번호 제비를 만들고 하나는 왕으로 정해요.', '왕은 자기 신분만 밝히고 번호로 명령해요. 번호 주인은 명령이 끝난 뒤에 손을 들어요.', '거절할 수 있는 패스권을 한 장씩 나눠 주고 시작하세요.'],
    sections: [{ h: '번호만 바꿔 쓰는 왕게임 명령', p: '번호는 그때그때 바꿔 부르세요.', items: KING_ORDERS.map((o) => o.replace('{a}', '1').replace('{b}', '4')) }],
    faq: [
      { q: '왕게임에서 하면 안 되는 명령은요?', a: '몸에 닿는 명령, 옷과 관련된 명령, 억지로 술을 마시게 하는 명령이에요. 시작하기 전에 안 되는 것부터 정하세요.' },
      { q: '제비를 만들기 귀찮아요.', a: '놀다 왕 게임을 열고 폰을 돌리면 각자 번호와 왕을 몰래 확인할 수 있어요. 명령 카드도 함께 나와요.' },
    ],
    related: ['party-penalties', 'truth-game-questions', 'never-have-i-ever'],
  },
  {
    slug: 'people-bingo-prompts', game: 'people-bingo', name: '사람 빙고 문구 모음', updated: U, unit: '개', kind: 'list',
    title: '사람 빙고 질문 모음 — 워크숍·신입 환영회 빙고판 문구',
    desc: '돌아다니며 조건에 맞는 사람을 찾는 사람 빙고(인간 빙고)에 넣을 문구와, 자리 바꾸기 게임에 쓸 조건을 정리했어요. 16칸 빙고판 짜는 요령도 있어요.',
    short: '사람 빙고판은 16칸이 알맞고, 쉬운 문구 열 개에 드문 문구 여섯 개를 섞으면 10분 안에 끝나요. “왼손잡이인 사람”처럼 물어봐야만 알 수 있는 문구를 넣어야 서로 말을 걸게 돼요.',
    how: ['4×4 칸에 문구를 하나씩 적어 나눠 줘요.', '10분 동안 돌아다니며 조건에 맞는 사람을 찾아 이름을 적어요. 같은 사람은 한 번만 쓸 수 있어요.', '줄을 가장 많이 채운 사람이 이겨요. 채운 칸의 사연을 두세 개 들으며 마무리하세요.'],
    sections: [
      { h: '사람 빙고 문구', items: BINGO_PROMPTS },
      { h: '자리 바꾸기 게임 조건', p: '의자를 하나 빼고 둘러앉아 조건에 맞는 사람만 자리를 옮기는 게임에 쓰세요.', items: pile('seat-swap') },
    ],
    faq: [
      { q: '사람 빙고는 몇 명부터 할 수 있나요?', a: '여덟 명쯤부터 재미있어요. 스무 명이 넘으면 가장 잘 어울려요.' },
      { q: '빙고판을 인쇄해야 하나요?', a: '놀다 사람 빙고를 각자 폰으로 열면 사람마다 다른 빙고판이 나와서 인쇄하지 않아도 돼요.' },
    ],
    related: ['icebreaking-questions', 'balance-game-questions', 'ox-quiz-questions'],
  },
  ...COLLECTIONS_2027,
];
export const colBySlug = Object.fromEntries(COLLECTIONS.map((c) => [c.slug, c]));
export const countOf = (c) => c.sections.reduce((n, s) => n + s.items.length, 0);
// 게임 → 모음 글
export const colOfGame = (slug) => COLLECTIONS.find((c) => c.game === slug)
  || colBySlug[{ 'speed-quiz': 'speed-quiz-words', forehead: 'speed-quiz-words', 'quiz-show': 'ox-quiz-questions', 'duo-sync': 'telepathy-topics', 'know-me': 'couple-questions', never: 'never-have-i-ever', 'seat-swap': 'people-bingo-prompts', 'common-ground': 'icebreaking-questions', 'song-chosung': 'chosung-quiz', 'chosung-solo': 'chosung-quiz', bottle: 'truth-game-questions', finger: 'party-penalties', 369: 'party-penalties', br31: 'party-penalties' }[slug]] || null;
