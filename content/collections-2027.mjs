// 2027.01 새 게임의 문제·질문 모음 글(/list/…). 게임 화면과 같은 자료를 읽기 좋게 펼친다.
import { PROVERBS, CAPITALS, EMOJI_QUIZ, FIVE_SEC, TONGUE, IF_TALK, TMI_TALK, YEAR_END, SECRET_MISSIONS, BOMB_TOPICS } from './data-2027.mjs';

const U = '2027-01-01';
const qa = (list, pack) => list.filter((x) => x[2] === pack).map((x) => [x[0], x[1]]);
const t = (deck) => deck.map((x) => x.t);
const BOMB_ONLY = BOMB_TOPICS.filter((x) => !FIVE_SEC.includes(x));

export const COLLECTIONS_2027 = [
  {
    slug: 'proverb-quiz', game: 'proverb', name: '속담 퀴즈 모음', updated: U, unit: '문제', kind: 'qa',
    title: `속담 퀴즈 ${PROVERBS.length}개 — 이어 말하기 문제와 정답`,
    desc: `앞부분만 듣고 뒷말을 맞히는 속담 이어 말하기 문제 ${PROVERBS.length}개를 쉬운 속담과 어려운 속담으로 나눠 정답과 함께 정리했어요. 명절 가족 모임, 어르신 레크리에이션, 교실 놀이에 바로 쓸 수 있어요.`,
    short: '속담 퀴즈는 진행자가 속담의 앞부분을 읽고 참가자가 뒷부분을 먼저 말하는 게임이에요. 아이나 외국인 친구와 할 때는 쉬운 속담부터, 어른들끼리는 어려운 속담으로 시작하면 수준이 맞아요.',
    how: ['진행자가 앞부분을 또박또박 읽어요. “가는 말이 고와야…”', '먼저 손을 든 사람이 뒷부분을 말해요. 맞히면 1점이에요.', '뒷말을 맞힌 뒤 뜻까지 설명하면 1점을 더 주면 어른과 아이가 함께 하기 좋아요.'],
    sections: [
      { h: '쉬운 속담 이어 말하기', p: '초등 교과서에 나오는 속담 위주예요.', items: qa(PROVERBS, 'easy').map(([q, a]) => [`${q} …`, a]) },
      { h: '어려운 속담 이어 말하기', p: '어른들도 뒷말이 바로 안 나오는 속담이에요.', items: qa(PROVERBS, 'hard').map(([q, a]) => [`${q} …`, a]) },
    ],
    faq: [
      { q: '속담 퀴즈는 몇 명이서 하나요?', a: '두 명부터 할 수 있고, 팀을 나누면 서른 명도 함께 할 수 있어요. 가족 모임에서는 세대를 섞어 팀을 짜면 공평해요.' },
      { q: '문제를 화면에 하나씩 띄울 수 있나요?', a: '네. 놀다 속담 이어 말하기를 열면 앞부분이 한 장씩 나오고 버튼을 눌러 정답을 확인해요.' },
    ],
    related: ['nonsense-quiz', 'ox-quiz-questions', 'chosung-quiz'],
  },
  {
    slug: 'capital-quiz', game: 'capital', name: '세계 수도 퀴즈 모음', updated: U, unit: '문제', kind: 'qa',
    title: `세계 수도 퀴즈 ${CAPITALS.length}개 — 나라별 수도 문제와 정답`,
    desc: `나라 이름을 듣고 수도를 맞히는 퀴즈 ${CAPITALS.length}개를 많이 아는 나라와 헷갈리는 나라로 나눠 정답과 함께 정리했어요. 호주, 캐나다, 튀르키예처럼 자주 틀리는 나라도 들어 있어요.`,
    short: '수도 퀴즈는 “○○의 수도는?”을 듣고 먼저 답하는 상식 퀴즈예요. 가장 유명한 도시가 수도가 아닌 나라(호주, 캐나다, 브라질, 튀르키예)에서 승부가 갈려요.',
    how: ['진행자가 문제를 읽어요.', '먼저 손을 든 사람이 수도 이름을 말해요. 틀리면 다음 문제는 쉬어요.', '정답이 나온 나라에 가 본 사람이 있으면 한마디씩 들으면 대화가 이어져요.'],
    sections: [
      { h: '많이 아는 나라의 수도', items: qa(CAPITALS, 'easy') },
      { h: '헷갈리는 나라의 수도', items: qa(CAPITALS, 'hard') },
    ],
    faq: [
      { q: '호주의 수도는 시드니가 아닌가요?', a: '아니에요. 호주의 수도는 캔버라예요. 시드니와 멜버른이 수도 자리를 두고 경쟁하다가 두 도시 사이에 새 수도를 세웠어요.' },
      { q: '정답 표기는 무엇을 따랐나요?', a: '우리나라에서 흔히 쓰는 표기를 따랐어요. 수도가 여럿이거나 옮기는 중인 나라는 문제에서 뺐어요.' },
    ],
    related: ['ox-quiz-questions', 'proverb-quiz', 'nonsense-quiz'],
  },
  {
    slug: 'emoji-quiz-questions', game: 'emoji-quiz', name: '이모지 퀴즈 문제 모음', updated: U, unit: '문제', kind: 'qa',
    title: `이모지 퀴즈 ${EMOJI_QUIZ.length}개 — 속담·음식·동화 맞히기 문제와 정답`,
    desc: `이모지만 보고 속담, 음식, 옛이야기·동화를 맞히는 퀴즈 ${EMOJI_QUIZ.length}개를 정답과 함께 정리했어요. 단톡방에 그대로 붙여 넣어 문제를 내거나 모임에서 큰 화면에 띄워 쓸 수 있어요.`,
    short: '이모지 퀴즈는 그림 글자 몇 개를 보고 무엇을 뜻하는지 맞히는 게임이에요. 글을 읽지 않아도 돼서 아이와 어른이 함께 풀 수 있고, 속담 문제가 가장 어렵고 동화 문제가 가장 쉬워요.',
    how: ['문제를 화면에 띄우거나 단톡방에 이모지만 올려요.', '먼저 답을 말하거나 올린 사람이 1점을 얻어요.', '아무도 못 맞히면 글자 수를 힌트로 알려 줘요.'],
    sections: [
      { h: '이모지로 속담 맞히기', items: qa(EMOJI_QUIZ, 'saying') },
      { h: '이모지로 음식 맞히기', items: qa(EMOJI_QUIZ, 'food') },
      { h: '이모지로 옛이야기·동화 맞히기', items: qa(EMOJI_QUIZ, 'tale') },
    ],
    faq: [
      { q: '이모지가 기기마다 다르게 보여요.', a: '휴대폰 회사마다 이모지 그림이 조금씩 달라요. 잘 안 보이는 그림은 진행자가 “원숭이, 나무, 아래 화살표”처럼 말로 풀어 주세요.' },
      { q: '문제를 직접 만들려면요?', a: '속담이나 제목을 낱말로 쪼개고 낱말마다 이모지를 하나씩 고르면 돼요. 세 개에서 다섯 개가 풀기에 적당해요.' },
    ],
    related: ['proverb-quiz', 'chosung-quiz', 'nonsense-quiz'],
  },
  {
    slug: 'five-second-game-topics', game: 'five-sec', name: '5초 게임 주제 모음', updated: U, unit: '개', kind: 'list',
    title: `5초 게임 주제 ${FIVE_SEC.length + BOMB_ONLY.length}개 — 5초 안에 세 가지 말하기`,
    desc: `5초 안에 세 가지를 말하는 5초 게임 주제 ${FIVE_SEC.length}개와, 돌아가며 하나씩 말하는 이름 대기·주제 폭탄용 주제 ${BOMB_ONLY.length}개를 정리했어요. 술자리, 차 안, 캠핑에서 준비물 없이 쓸 수 있어요.`,
    short: '5초 게임은 주제를 듣자마자 5초 안에 맞는 것 세 가지를 말하는 게임이에요. 쉬운 주제일수록 오히려 머리가 하얘져서 웃음이 나요. 아이들과 할 때는 7초로 늘려 주세요.',
    how: ['진행자가 주제를 읽는 순간부터 다 같이 5초를 세요.', '차례인 사람이 세 가지를 말하면 성공, 못 채우면 실패예요.', '실패가 가장 많은 사람이 벌칙을 받아요.'],
    sections: [
      { h: '5초 안에 세 가지 말하기 주제', p: '앞에 “세 가지!”를 붙여 읽으면 돼요.', items: FIVE_SEC },
      { h: '돌아가며 하나씩 말하기 주제', p: '주제 폭탄이나 이름 대기 게임에 쓰는 주제예요. 이미 나온 말은 다시 쓸 수 없어요.', items: BOMB_ONLY },
    ],
    faq: [
      { q: '5초가 너무 짧지 않나요?', a: '짧아서 재미있는 게임이에요. 처음 하는 사람이나 아이와 할 때는 7초로 해 보세요. 놀다 5초 게임에서 5초와 7초를 고를 수 있어요.' },
      { q: '애매한 답은 어떻게 판정하나요?', a: '나머지 사람들의 다수결로 정해요. 판정 시비도 게임의 재미예요.' },
    ],
    related: ['speed-quiz-words', 'four-letter-words', 'party-penalties'],
  },
  {
    slug: 'tongue-twisters', game: 'tongue', name: '잰말놀이 문장 모음', updated: U, unit: '개', kind: 'list',
    title: `잰말놀이 문장 ${TONGUE.length}개 — 간장 공장 공장장부터 발음 어려운 문장`,
    desc: `간장 공장 공장장, 경찰청 철창살처럼 발음이 꼬이는 잰말놀이 문장 ${TONGUE.length}개를 모았어요. 발음 연습, 술자리 벌칙, 아나운서 놀이에 쓸 수 있어요.`,
    short: '잰말놀이는 발음하기 어려운 문장을 틀리지 않고 빠르게 읽는 말놀이예요. 비슷한 소리가 되풀이되는 문장일수록 어렵고, 천천히 정확하게 한 번 읽은 뒤 속도를 올리는 것이 요령이에요.',
    how: ['문장을 눈으로 한 번 읽어요.', '15초 안에 소리 내어 끝까지 읽어요. 한 글자라도 꼬이면 실패예요.', '성공하면 같은 문장을 세 번 연속으로 읽는 것에 도전해요.'],
    sections: [{ h: '잰말놀이 문장', items: t(TONGUE) }],
    faq: [
      { q: '잰말놀이는 어떤 효과가 있나요?', a: '입술과 혀를 크게 움직이게 돼서 발표나 방송 전에 입을 푸는 연습으로 많이 써요.' },
      { q: '게임으로 하려면요?', a: '놀다 잰말놀이를 열면 문장이 한 장씩 나오고 15초 타이머가 함께 돌아가요.' },
    ],
    related: ['party-penalties', 'four-letter-words', 'five-second-game-topics'],
  },
  {
    slug: 'if-questions', game: 'if-talk', name: '만약에 질문 모음', updated: U, unit: '개', kind: 'list',
    title: `만약에 질문 ${IF_TALK.length + TMI_TALK.length}개 — 만약에 게임·TMI 질문 모음`,
    desc: `“하루 동안 투명 인간이 된다면?” 같은 만약에 질문 ${IF_TALK.length}개와 가볍게 답하는 TMI 질문 ${TMI_TALK.length}개를 모았어요. 처음 만난 자리, 소개팅, 회식, 가족 식사에서 대화를 여는 데 쓸 수 있어요.`,
    short: '만약에 질문은 정답이 없고 개인사를 캐묻지 않아서 처음 만난 사이에도 부담 없이 쓸 수 있는 대화 주제예요. 어색한 자리에서는 TMI 질문으로 먼저 말을 트고, 분위기가 풀리면 만약에 질문으로 넘어가세요.',
    how: ['한 사람이 질문을 읽고 먼저 답해요.', '오른쪽으로 돌아가며 답하되 이유를 한마디씩 붙여요.', '답하기 어려우면 패스하고 다음 질문에서 먼저 답해요.'],
    sections: [
      { h: '만약에 질문', p: '상상으로 답하는 질문이에요.', items: t(IF_TALK) },
      { h: 'TMI 질문', p: '한 줄로 짧게 답하는 사소한 질문이에요.', items: t(TMI_TALK) },
    ],
    faq: [
      { q: '소개팅에서 쓰기 좋은 질문은요?', a: 'TMI 질문으로 시작해 “어디든 갈 수 있는 문이 있다면?”처럼 취향이 드러나는 만약에 질문으로 넘어가면 자연스러워요.' },
      { q: '질문을 카드처럼 뽑을 수 있나요?', a: '놀다 만약에 토크와 TMI 토크를 열면 질문이 한 장씩 나와요.' },
    ],
    related: ['icebreaking-questions', 'balance-game-questions', 'couple-questions'],
  },
  {
    slug: 'year-end-questions', game: 'year-end', name: '연말 회고 질문 모음', updated: U, unit: '개', kind: 'list',
    title: `연말 회고 질문 ${YEAR_END.length}개 — 송년회·신년회 대화 주제`,
    desc: `“올해 가장 잘한 선택은?”처럼 한 해를 함께 돌아보는 질문 ${YEAR_END.length}개를 모았어요. 송년회, 신년회, 가족 연말 모임, 팀 회고 자리에서 그대로 읽어 쓸 수 있어요.`,
    short: '연말 회고 질문은 게임 사이에 넣는 차분한 순서로 좋아요. 올해 질문으로 시작해 내년 질문으로 끝내면 자리가 따뜻하게 마무리돼요. 인원이 많으면 네다섯 명씩 나눠 앉아 하세요.',
    how: ['한 사람이 질문을 뽑아 먼저 답해요.', '돌아가며 답하되 패스해도 괜찮아요.', '마지막 한 바퀴는 “내년에” 질문으로 돌아요.'],
    sections: [
      { h: '올해를 돌아보는 질문', items: t(YEAR_END).filter((q) => !q.startsWith('내년') && !q.startsWith('다 같이')) },
      { h: '내년을 이야기하는 질문', items: t(YEAR_END).filter((q) => q.startsWith('내년') || q.startsWith('다 같이')) },
    ],
    faq: [
      { q: '회사 송년회에서 써도 되나요?', a: '네. 업무 평가나 개인사를 묻는 질문은 없어요. 팀별로 나눠 앉아 세 장씩만 해도 충분해요.' },
      { q: '신년회에는 어떻게 쓰나요?', a: '“올해”를 “지난해”로 바꿔 읽고, 내년 질문은 새해 다짐으로 바꿔 쓰면 돼요.' },
    ],
    related: ['icebreaking-questions', 'if-questions', 'balance-game-questions'],
  },
  {
    slug: 'secret-missions', game: 'secret-mission', name: '비밀 미션 모음', updated: U, unit: '개', kind: 'list',
    title: `비밀 미션 ${SECRET_MISSIONS.length}개 — 모임·MT·파티 몰래 미션 게임`,
    desc: `모임 내내 들키지 않고 해내는 비밀 미션 ${SECRET_MISSIONS.length}개를 모았어요. MT, 생일 파티, 워크숍, 가족 모임에서 쪽지로 나눠 주거나 휴대폰으로 돌려 보며 쓸 수 있어요.`,
    short: '비밀 미션 게임은 모임을 시작할 때 각자 미션을 하나씩 받고 끝날 때까지 몰래 해내는 게임이에요. 칭찬하기, 맞장구치기처럼 분위기를 좋게 만드는 미션이라 따로 시간을 내지 않아도 자리가 즐거워져요.',
    how: ['모임을 시작할 때 각자 미션을 하나씩 몰래 받아요.', '밥 먹고 이야기하면서 틈틈이 미션을 해요. 수상하면 “미션이지?” 하고 지목할 수 있어요.', '끝날 때 한 명씩 미션과 성공 여부를 밝혀요.'],
    sections: [{ h: '비밀 미션', items: SECRET_MISSIONS }],
    faq: [
      { q: '미션을 쪽지 없이 나눠 줄 수 있나요?', a: '놀다 비밀 미션을 열고 폰을 한 사람씩 돌리면 돼요. 화면을 누르고 있는 동안만 미션이 보여요.' },
      { q: '몇 명부터 할 수 있나요?', a: '세 명부터 할 수 있고, 여섯 명이 넘으면 누가 무슨 미션인지 헷갈려서 더 재미있어요.' },
    ],
    related: ['party-penalties', 'icebreaking-questions', 'people-bingo-prompts'],
  },
];
