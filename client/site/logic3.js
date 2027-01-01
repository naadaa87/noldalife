// 2027.01 게임의 규칙 계산(화면과 테스트가 같이 쓴다)

// 이긴 줄 찾기: (r, c)에 막 놓은 돌을 지나는 네 방향을 센다. need 개 이상 이어지면 그 칸 번호들을 돌려준다.
export function winLine(grid, rows, cols, r, c, need) {
  const me = grid[r * cols + c];
  if (!me) return null;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const line = [r * cols + c];
    for (const s of [1, -1]) {
      let y = r + dr * s;
      let x = c + dc * s;
      while (y >= 0 && y < rows && x >= 0 && x < cols && grid[y * cols + x] === me) {
        line.push(y * cols + x);
        y += dr * s;
        x += dc * s;
      }
    }
    if (line.length >= need) return line;
  }
  return null;
}

// 2048: 한 줄을 왼쪽으로 밀어 합친다. [새 줄, 얻은 점수]
export function slide(row) {
  const a = row.filter(Boolean);
  let gain = 0;
  for (let i = 0; i < a.length - 1; i++) {
    if (a[i] === a[i + 1]) {
      a[i] *= 2;
      gain += a[i];
      a.splice(i + 1, 1);
    }
  }
  while (a.length < row.length) a.push(0);
  return [a, gain];
}
// dir: 0 왼쪽, 1 위, 2 오른쪽, 3 아래. g 는 길이 16 배열
export function move2048(g, dir) {
  const out = g.slice();
  let gain = 0;
  for (let k = 0; k < 4; k++) {
    const idx = [0, 1, 2, 3].map((j) => (dir === 0 ? k * 4 + j : dir === 2 ? k * 4 + 3 - j : dir === 1 ? j * 4 + k : (3 - j) * 4 + k));
    const [line, s] = slide(idx.map((i) => g[i]));
    gain += s;
    idx.forEach((i, j) => (out[i] = line[j]));
  }
  return { grid: out, gain, moved: out.some((v, i) => v !== g[i]) };
}

// 마니또: 섞은 순서대로 한 줄로 세우고 각자 다음 사람을 맡는다(자기 자신이 나올 수 없다).
export function manitoPairs(order) {
  return Object.fromEntries(order.map((n, i) => [n, order[(i + 1) % order.length]]));
}
