// Counting functions of module 8 «Комбинаторика», shared by the models,
// the generators and the tests. Exact values use BigInt where they can grow
// past 2^53 (the password count of the working problem).

/** n! as a number (exact up to 18!). */
export function fact(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** C(n, k), exact for the sizes the course uses. */
export function binom(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/** C(n, k) as a BigInt. */
export function binomBig(n: number, k: number): bigint {
  if (k < 0 || k > n) return 0n;
  k = Math.min(k, n - k);
  let r = 1n;
  for (let i = 1; i <= k; i++) r = (r * BigInt(n - k + i)) / BigInt(i);
  return r;
}

/** The number of ordered choices of k out of n: n·(n − 1)·…·(n − k + 1). */
export function arrangements(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r *= n - i;
  return r;
}

/** Ways to put n identical balls into k boxes: C(n + k − 1, k − 1). */
export function starsBars(n: number, k: number): number {
  return n < 0 ? 0 : binom(n + k - 1, k - 1);
}

/** The same with at least `low` balls in every box. */
export function starsBarsAtLeast(n: number, k: number, low: number): number {
  return starsBars(n - k * low, k);
}

/** Derangements D(n): permutations without a fixed point. */
export function derangements(n: number): number {
  if (n === 0) return 1;
  let a = 1, b = 0; // D(0), D(1)
  for (let i = 2; i <= n; i++) [a, b] = [b, (i - 1) * (a + b)];
  return n === 1 ? 0 : b;
}

/** Onto maps from an n-set onto a k-set, by inclusion–exclusion. */
export function surjections(n: number, k: number): number {
  let s = 0;
  for (let j = 0; j <= k; j++) s += (j % 2 ? -1 : 1) * binom(k, j) * (k - j) ** n;
  return s;
}

/** The passwords of the working problem: length L over 94 symbols with at least one digit and at least one sign. */
export function passwords(L: number, letters = 52, digits = 10, signs = 32): bigint {
  const all = BigInt(letters + digits + signs);
  const p = (b: bigint) => b ** BigInt(L);
  return p(all) - p(all - BigInt(digits)) - p(all - BigInt(signs)) + p(BigInt(letters));
}

/** Every subset of {0, …, n − 1} of size k, in lexicographic order. */
export function combinations(n: number, k: number): number[][] {
  const out: number[][] = [];
  const rec = (start: number, acc: number[]) => {
    if (acc.length === k) return void out.push(acc.slice());
    for (let i = start; i < n; i++) { acc.push(i); rec(i + 1, acc); acc.pop(); }
  };
  rec(0, []);
  return out;
}

/** Every ordered choice of k distinct elements of {0, …, n − 1}. */
export function orderings(n: number, k: number): number[][] {
  const out: number[][] = [];
  const rec = (acc: number[]) => {
    if (acc.length === k) return void out.push(acc.slice());
    for (let i = 0; i < n; i++) if (!acc.includes(i)) { acc.push(i); rec(acc); acc.pop(); }
  };
  rec([]);
  return out;
}

/** Every distribution of n identical balls into k boxes, as box counts, in the order the bars move. */
export function distributions(n: number, k: number): number[][] {
  if (k === 1) return [[n]];
  const out: number[][] = [];
  for (let first = n; first >= 0; first--) for (const rest of distributions(n - first, k - 1)) out.push([first, ...rest]);
  return out;
}

/** Number of paths from the top to every nail of a Galton board with `rows` rows (row r has r + 1 nails). */
export function galtonCounts(rows: number, straight = false): number[][] {
  const out: number[][] = [[1]];
  for (let r = 1; r <= rows; r++) {
    const prev = out[r - 1];
    const width = straight ? 2 * r + 1 : r + 1;
    const row = new Array<number>(width).fill(0);
    prev.forEach((v, i) => {
      if (straight) { row[i] += v; row[i + 1] += v; row[i + 2] += v; }
      else { row[i] += v; row[i + 1] += v; }
    });
    out.push(row);
  }
  return out;
}

/** Leaves of a choice tree: equal branches multiply; «not below the last choice» gives non-decreasing sequences. */
export function treeLeaves(counts: number[], dependent: boolean): number {
  if (!dependent) return counts.reduce((a, b) => a * b, 1);
  const n = counts[0];
  return binom(n + counts.length - 1, counts.length);
}

/** |A ∪ B ∪ C| from the sizes of the seven regions of a Venn diagram (a, b, c, ab, ac, bc, abc). */
export function unionOfThree(r: { a: number; b: number; c: number; ab: number; ac: number; bc: number; abc: number }): number {
  return r.a + r.b + r.c + r.ab + r.ac + r.bc + r.abc;
}
