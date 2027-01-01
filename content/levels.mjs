// 놀다 회원 제도 — 포인트 규칙, 등급, 뱃지, 오늘의 미션, 게시판 목록.
// 서버(점수 계산)와 화면(안내 페이지)이 같은 파일을 봅니다. 숫자를 고치면 양쪽에 함께 반영돼요.

// 등급: 누적 포인트로만 오릅니다. 포인트는 쓰거나 바꿀 수 없고, 돈·상품과 무관합니다.
export const LEVELS = [
  { lv: 1, name: '구경꾼', min: 0, desc: '막 자리에 앉은 사람' },
  { lv: 2, name: '새내기 놀이꾼', min: 100, desc: '게임 몇 판 해 본 사람' },
  { lv: 3, name: '단골', min: 300, desc: '자주 들르는 사람' },
  { lv: 4, name: '분위기 메이커', min: 800, desc: '판을 살리는 사람' },
  { lv: 5, name: '진행자', min: 1800, desc: '모임에서 마이크를 잡는 사람' },
  { lv: 6, name: '놀이 고수', min: 3500, desc: '웬만한 게임은 다 아는 사람' },
  { lv: 7, name: '놀이 장인', min: 6500, desc: '규칙을 새로 만드는 사람' },
  { lv: 8, name: '전설의 놀이꾼', min: 12000, desc: '이름만 들어도 놀 맛이 나는 사람' },
];

export function levelOf(points) {
  let cur = LEVELS[0];
  for (const l of LEVELS) if (points >= l.min) cur = l;
  const next = LEVELS.find((l) => l.lv === cur.lv + 1) || null;
  return { lv: cur.lv, name: cur.name, min: cur.min, next: next ? { lv: next.lv, name: next.name, min: next.min } : null };
}

// 포인트 규칙. cap = 하루에 포인트를 받는 횟수 한도(0이면 한도 없음).
export const RULES = {
  join: { pts: 50, cap: 0, label: '가입 축하', how: '처음 가입했을 때 한 번' },
  attend: { pts: 10, cap: 1, label: '출석', how: '하루 한 번, 로그인한 채로 들어오면 자동으로' },
  streak7: { pts: 30, cap: 0, label: '7일 연속 출석', how: '연속 출석이 7일, 14일, 21일…이 될 때마다' },
  play: { pts: 5, cap: 8, label: '게임 하기', how: '게임·도구를 열 때. 같은 게임은 하루 한 번만 계산' },
  solo: { pts: 3, cap: 10, label: '혼자 게임 기록', how: '혼자 하는 게임을 끝까지 해서 기록을 남길 때' },
  best: { pts: 10, cap: 3, label: '내 최고 기록 경신', how: '혼자 하는 게임에서 내 기록을 새로 세울 때' },
  vote: { pts: 3, cap: 1, label: '오늘의 밸런스', how: '오늘의 밸런스 질문에 답할 때' },
  post: { pts: 10, cap: 2, label: '글 쓰기', how: '커뮤니티에 글을 쓸 때' },
  comment: { pts: 3, cap: 5, label: '댓글 쓰기', how: '댓글을 달 때' },
  liked: { pts: 2, cap: 10, label: '좋아요 받기', how: '내 글에 좋아요가 달릴 때' },
  mission: { pts: 10, cap: 3, label: '오늘의 미션', how: '미션 하나를 끝낼 때마다' },
  mission_all: { pts: 15, cap: 1, label: '미션 올클리어', how: '오늘의 미션 세 개를 모두 끝냈을 때' },
};

// 오늘의 미션: 첫 칸은 늘 출석, 나머지 두 칸은 날짜에 따라 바뀝니다.
export const MISSIONS = {
  attend: { label: '출석하기', kind: 'attend', need: 1 },
  play2: { label: '서로 다른 게임 2가지 열어 보기', kind: 'play', need: 2, href: '/games' },
  play3: { label: '서로 다른 게임 3가지 열어 보기', kind: 'play', need: 3, href: '/games' },
  solo1: { label: '혼자 하는 게임 기록 1번 남기기', kind: 'solo', need: 1, href: '/solo' },
  solo3: { label: '혼자 하는 게임 기록 3번 남기기', kind: 'solo', need: 3, href: '/solo' },
  vote: { label: '오늘의 밸런스 고르기', kind: 'vote', need: 1, href: '/#today' },
  comment1: { label: '댓글 1개 남기기', kind: 'comment', need: 1, href: '/community' },
  like1: { label: '마음에 드는 글에 좋아요 누르기', kind: 'like', need: 1, href: '/community' },
  tool1: { label: '랜덤 도구 하나 써 보기', kind: 'tool', need: 1, href: '/tools' },
};
const ROTATE = ['play2', 'solo1', 'vote', 'comment1', 'tool1', 'like1', 'play3', 'solo3'];
export function missionsOf(day) {
  const n = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000);
  const a = ROTATE[n % ROTATE.length];
  let b = ROTATE[(n * 3 + 2) % ROTATE.length];
  if (b === a || MISSIONS[b].kind === MISSIONS[a].kind) b = ROTATE[(ROTATE.indexOf(a) + 3) % ROTATE.length];
  return ['attend', a, b];
}

// 뱃지. tier: 1 동 · 2 은 · 3 금. icon 은 사이트 아이콘 이름.
export const BADGES = [
  { id: 'hello', name: '첫 판', desc: '놀다에 가입했어요', pts: 20, tier: 1, icon: 'cards', group: '시작' },
  { id: 'profile', name: '자기소개', desc: '한 줄 소개를 적었어요', pts: 10, tier: 1, icon: 'user', group: '시작' },
  { id: 'streak3', name: '사흘 개근', desc: '3일 연속 출석', pts: 20, tier: 1, icon: 'flame', group: '출석' },
  { id: 'streak7', name: '일주일 개근', desc: '7일 연속 출석', pts: 50, tier: 2, icon: 'flame', group: '출석' },
  { id: 'streak30', name: '한 달 개근', desc: '30일 연속 출석', pts: 200, tier: 3, icon: 'flame', group: '출석' },
  { id: 'try5', name: '맛보기', desc: '게임 5가지를 해 봤어요', pts: 20, tier: 1, icon: 'grid', group: '게임' },
  { id: 'try20', name: '두루두루', desc: '게임 20가지를 해 봤어요', pts: 60, tier: 2, icon: 'grid', group: '게임' },
  { id: 'try50', name: '놀이 백과', desc: '게임 50가지를 해 봤어요', pts: 200, tier: 3, icon: 'grid', group: '게임' },
  { id: 'aud4', name: '올라운더', desc: '단체·소모임·둘이서·혼자 게임을 모두 해 봤어요', pts: 50, tier: 2, icon: 'team', group: '게임' },
  { id: 'tool5', name: '공정 위원', desc: '랜덤 도구 5가지를 써 봤어요', pts: 30, tier: 1, icon: 'dice', group: '게임' },
  { id: 'room1', name: '방장', desc: '방 게임을 직접 열었어요', pts: 30, tier: 1, icon: 'tv', group: '게임' },
  { id: 'night', name: '올빼미', desc: '자정부터 새벽 4시 사이에 게임을 했어요', pts: 20, tier: 1, icon: 'moon', group: '게임' },
  { id: 'solo1', name: '첫 기록', desc: '혼자 하는 게임에 첫 기록을 남겼어요', pts: 10, tier: 1, icon: 'timer', group: '기록' },
  { id: 'solo8', name: '기록 수집가', desc: '혼자 하는 게임 8가지에 기록을 남겼어요', pts: 80, tier: 2, icon: 'timer', group: '기록' },
  { id: 'react220', name: '번개 손', desc: '반응속도 평균 220ms 이하', pts: 60, tier: 2, icon: 'bolt', group: '기록' },
  { id: 'order20', name: '눈보다 빠른 손', desc: '1부터 25까지 20초 안에 터치', pts: 60, tier: 2, icon: 'order', group: '기록' },
  { id: 'top10', name: '순위권', desc: '게임별 랭킹 10위 안에 들었어요(참가자 20명 이상)', pts: 100, tier: 3, icon: 'score', group: '기록' },
  { id: 'post1', name: '첫 글', desc: '커뮤니티에 첫 글을 썼어요', pts: 20, tier: 1, icon: 'pen', group: '커뮤니티' },
  { id: 'post10', name: '이야기꾼', desc: '글 10개를 썼어요', pts: 60, tier: 2, icon: 'pen', group: '커뮤니티' },
  { id: 'cmt10', name: '맞장구', desc: '댓글 10개를 달았어요', pts: 30, tier: 1, icon: 'chat', group: '커뮤니티' },
  { id: 'cmt50', name: '리액션 장인', desc: '댓글 50개를 달았어요', pts: 100, tier: 2, icon: 'chat', group: '커뮤니티' },
  { id: 'liked10', name: '공감 받는 사람', desc: '좋아요를 10번 받았어요', pts: 50, tier: 2, icon: 'heart', group: '커뮤니티' },
  { id: 'liked50', name: '인기 글쟁이', desc: '좋아요를 50번 받았어요', pts: 150, tier: 3, icon: 'heart', group: '커뮤니티' },
  { id: 'vote7', name: '오늘의 선택', desc: '오늘의 밸런스에 7번 답했어요', pts: 30, tier: 1, icon: 'sliders', group: '활동' },
  { id: 'mission10', name: '미션 클리어', desc: '오늘의 미션을 10번 올클리어했어요', pts: 80, tier: 2, icon: 'star', group: '활동' },
];
export const badgeById = Object.fromEntries(BADGES.map((b) => [b.id, b]));

// 게시판
export const BOARDS = [
  { id: 'notice', name: '공지', desc: '놀다 소식과 업데이트', admin: true },
  { id: 'free', name: '자유 수다', desc: '모임 이야기, 웃긴 일, 아무 이야기나' },
  { id: 'review', name: '게임 후기·추천', desc: '해 보니 어땠는지, 어떤 모임에 맞는지' },
  { id: 'rules', name: '우리 모임 룰·벌칙', desc: '우리끼리 쓰는 변형 규칙과 벌칙 아이디어' },
  { id: 'tips', name: '모임 준비·진행 팁', desc: 'MT·회식·생일파티를 준비하며 알게 된 것' },
  { id: 'ask', name: '질문·건의', desc: '규칙이 헷갈릴 때, 놀다에 바라는 점' },
];
export const boardById = Object.fromEntries(BOARDS.map((b) => [b.id, b]));

// 혼자 하는 게임(기록이 남는 게임). better: low = 낮을수록 좋음, high = 높을수록 좋음.
export const SOLO = [
  { id: 'reaction', name: '반응속도 테스트', unit: 'ms', better: 'low', min: 100, max: 2000, fmt: 'ms' },
  { id: 'order25', name: '1부터 25까지', unit: '초', better: 'low', min: 5000, max: 300000, fmt: 'sec2' },
  { id: 'memory', name: '카드 짝 맞추기', unit: '초', better: 'low', min: 5000, max: 600000, fmt: 'sec1' },
  { id: 'timing10', name: '10초 맞추기', unit: '초 차이', better: 'low', min: 0, max: 10000, fmt: 'sec3' },
  { id: 'baseball', name: '숫자 야구', unit: '번', better: 'low', min: 1, max: 30, fmt: 'tries' },
  { id: 'math', name: '암산 60초', unit: '개', better: 'high', min: 0, max: 120, fmt: 'count' },
  { id: 'oddcolor', name: '다른 색 찾기', unit: '단계', better: 'high', min: 0, max: 150, fmt: 'stage' },
  { id: 'stroop', name: '색깔 글자', unit: '개', better: 'high', min: 0, max: 120, fmt: 'count' },
  { id: 'digits', name: '숫자 기억', unit: '자리', better: 'high', min: 0, max: 30, fmt: 'digits' },
  { id: 'mole', name: '두더지 잡기', unit: '마리', better: 'high', min: 0, max: 120, fmt: 'mole' },
  { id: 'chosung-solo', name: '초성 타임어택', unit: '개', better: 'high', min: 0, max: 80, fmt: 'count' },
  { id: '2048', name: '2048', unit: '점', better: 'high', min: 0, max: 400000, fmt: 'score' },
  { id: 'mines', name: '지뢰찾기', unit: '초', better: 'low', min: 3000, max: 3600000, fmt: 'sec1' },
  { id: 'aim', name: '과녁 맞히기', unit: '초', better: 'low', min: 5000, max: 300000, fmt: 'sec2' },
  { id: 'simon', name: '순서 기억', unit: '단계', better: 'high', min: 0, max: 100, fmt: 'stage' },
  { id: 'puzzle8', name: '숫자 퍼즐', unit: '초', better: 'low', min: 2000, max: 1800000, fmt: 'sec1' },
  { id: 'tap10', name: '10초 연타', unit: '번', better: 'high', min: 0, max: 250, fmt: 'taps' },
  { id: 'dodge', name: '피하기 게임', unit: '초', better: 'high', min: 0, max: 1800000, fmt: 'sec1' },
];
export const soloById = Object.fromEntries(SOLO.map((s) => [s.id, s]));
export function fmtScore(id, v) {
  const s = soloById[id];
  if (!s || v == null) return '-';
  switch (s.fmt) {
    case 'ms': return `${v}ms`;
    case 'sec1': return `${(v / 1000).toFixed(1)}초`;
    case 'sec2': return `${(v / 1000).toFixed(2)}초`;
    case 'sec3': return `${(v / 1000).toFixed(3)}초 차이`;
    case 'tries': return `${v}번 만에`;
    case 'stage': return `${v}단계`;
    case 'digits': return `${v}자리`;
    case 'mole': return `${v}마리`;
    case 'score': return `${Number(v).toLocaleString('ko-KR')}점`;
    case 'taps': return `${v}번`;
    default: return `${v}개`;
  }
}

// 프로필 색(아바타)
export const AV_COLORS = ['#ee5a36', '#23262b', '#f2a102', '#2d6cdf', '#1e9e6a', '#8a5cf6', '#e0457b', '#0ea5b7', '#6b7079', '#b45309', '#0f766e', '#7c3aed'];
