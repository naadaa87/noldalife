// 게임들이 같이 쓰는 도구: 섞기, 표 세기, 순위 매기기, 문제 뽑기
// 투표 계열 게임(우리 중에 누가?, 밸런스 게임 등)이 이 파일을 함께 쓴다.

export function shuffle(arr, rand) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// 후보별 득표를 세고 순위를 매긴다(같은 표는 같은 순위). 표가 0인 후보는 목록에서 뺀다.
export function tally(votes, candidates) {
  const counts = {};
  for (const c of candidates) counts[c] = 0;
  let total = 0;
  for (const v of votes) {
    if (v && Object.prototype.hasOwnProperty.call(counts, v)) {
      counts[v] += 1;
      total += 1;
    }
  }
  const list = candidates
    .map((pid, idx) => ({ pid, n: counts[pid], idx }))
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n || a.idx - b.idx);
  for (const r of list) r.rank = 1 + list.filter((x) => x.n > r.n).length;
  return { list: list.map(({ pid, n, rank }) => ({ pid, n, rank })), counts, total };
}

// 점수 순위: 점수 → 맞힌 수 → 걸린 시간 → 들어온 순서. 완전히 같으면 같은 순위.
export function scoreRanking(players, scores, hits = {}, time = {}) {
  const list = players.map((pid, idx) => ({ pid, score: scores[pid] || 0, nc: hits[pid] || 0, ct: time[pid] || 0, idx }));
  list.sort((a, b) => b.score - a.score || b.nc - a.nc || a.ct - b.ct || a.idx - b.idx);
  let rank = 0;
  let prev = null;
  list.forEach((r, i) => {
    if (!prev || r.score !== prev.score || r.nc !== prev.nc || r.ct !== prev.ct) rank = i + 1;
    r.rank = rank;
    prev = r;
  });
  return list;
}

// 문제은행에서 이 방에서 아직 안 쓴 것 위주로 뽑는다. 다 쓰면 그 묶음만 다시 섞어 쓴다.
export function pickFresh(ctx, key, pool, count, cap = 400) {
  if (!pool.length || count <= 0) return [];
  const used = ctx.used(key);
  let fresh = pool.filter((x) => !used.includes(x.id));
  if (fresh.length < count) {
    const ids = new Set(pool.map((x) => x.id));
    for (let i = used.length - 1; i >= 0; i--) if (ids.has(used[i])) used.splice(i, 1);
    fresh = pool.slice();
  }
  const picked = shuffle(fresh, ctx.rand).slice(0, count);
  for (const x of picked) used.push(x.id);
  if (used.length > cap) used.splice(0, used.length - cap);
  return picked;
}
