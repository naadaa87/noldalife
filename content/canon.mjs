// 같은 내용을 두 주소에서 보여 주는 게임의 대표 주소.
// 도구(사다리·룰렛 등)와 혼자 하는 게임은 바로 쓸 수 있는 화면을 대표로 삼는다.
// 윷놀이는 규칙 글(/games/yut)과 윷 던지기 도구(/tools/yut)의 내용이 달라 둘 다 따로 둔다.
export const CANON = {
  ladder: '/tools/ladder', roulette: '/tools/roulette', pick: '/tools/pick', finger: '/tools/finger', bottle: '/tools/bottle', team: '/tools/team', order: '/tools/order', 'lucky-draw': '/tools/draw',
  dice: '/tools/dice', coin: '/tools/coin', race: '/tools/race', crocodile: '/tools/crocodile', manito: '/tools/manito',
  reaction: '/solo/reaction', order25: '/solo/order25', memory: '/solo/memory', timing10: '/solo/timing10', baseball: '/solo/baseball', math: '/solo/math', oddcolor: '/solo/oddcolor', stroop: '/solo/stroop', digits: '/solo/digits', mole: '/solo/mole', 'chosung-solo': '/solo/chosung-solo',
  2048: '/solo/2048', mines: '/solo/mines', aim: '/solo/aim', simon: '/solo/simon', puzzle8: '/solo/puzzle8', tap10: '/solo/tap10', dodge: '/solo/dodge',
};
export const gamePath = (slug) => CANON[slug] || `/games/${slug}`;
