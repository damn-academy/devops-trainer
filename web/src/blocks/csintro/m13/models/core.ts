// Pure logic of the module 13 models: change-making (greedy and the fewest
// coins by dynamic programming), the knapsack table with the two cells each
// entry comes from, courier routes (length, brute force over all orders,
// nearest neighbour, 2-opt), the three-colouring check and the reduction of
// a colouring to a formula in conjunctive normal form.

// ── change ──

/** Greedy change: always the largest coin that still fits. Null when it gets stuck. */
export function greedyChange(coins: readonly number[], amount: number): number[] | null {
  const sorted = [...coins].sort((a, b) => b - a);
  const out: number[] = [];
  let left = amount;
  for (const c of sorted) while (left >= c) { out.push(c); left -= c; }
  return left === 0 ? out : null;
}

/** The fewest coins, by dynamic programming over amounts 0..amount. Null when the amount cannot be made. */
export function bestChange(coins: readonly number[], amount: number): number[] | null {
  const best: (number[] | null)[] = [[]];
  for (let s = 1; s <= amount; s++) {
    let pick: number[] | null = null;
    for (const c of coins) {
      const prev = s >= c ? best[s - c] : null;
      if (prev && (!pick || prev.length + 1 < pick.length)) pick = [...prev, c];
    }
    best.push(pick);
  }
  const r = best[amount];
  return r ? [...r].sort((a, b) => b - a) : null;
}

// ── knapsack ──

export interface Item { name: string; weight: number; value: number }

export interface KnapCell { value: number; take: boolean }

/** table[i][w]: the best value from the first i items with capacity w. */
export function knapsackTable(items: readonly Item[], cap: number): KnapCell[][] {
  const t: KnapCell[][] = [Array.from({ length: cap + 1 }, () => ({ value: 0, take: false }))];
  items.forEach((it, k) => {
    const prev = t[k];
    t.push(prev.map((c, w) => {
      const withIt = w >= it.weight ? prev[w - it.weight].value + it.value : -1;
      return withIt > c.value ? { value: withIt, take: true } : { value: c.value, take: false };
    }));
  });
  return t;
}

/** The two cells an entry is computed from: the one above (item not taken) and, if it fits, the one above and weight to the left. */
export function knapsackSources(items: readonly Item[], i: number, w: number): { skip: [number, number]; take: [number, number] | null } | null {
  if (i === 0) return null;
  const it = items[i - 1];
  return { skip: [i - 1, w], take: w >= it.weight ? [i - 1, w - it.weight] : null };
}

/** The items of an optimal load, read back from the table. */
export function knapsackPick(items: readonly Item[], t: KnapCell[][]): number[] {
  const out: number[] = [];
  let w = t[0].length - 1;
  for (let i = items.length; i > 0; i--) if (t[i][w].take) { out.push(i - 1); w -= items[i - 1].weight; }
  return out.reverse();
}

// ── routes ──

export type Pt = [number, number];

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Length of the closed route that visits the points in the given order and returns to the first. */
export function tourLength(pts: readonly Pt[], order: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < order.length; i++) s += dist(pts[order[i]], pts[order[(i + 1) % order.length]]);
  return s;
}

/** Distinct closed routes through n addresses: (n − 1)!/2 for n ≥ 3. */
export function routeCount(n: number): number {
  if (n < 3) return 1;
  let f = 1;
  for (let k = 2; k < n; k++) f *= k;
  return f / 2;
}

/**
 * The best closed route by trying every order: the first address is fixed and
 * of each order and its mirror image only one is measured, so exactly
 * (n − 1)!/2 routes are tried, as the lesson counts them.
 */
export function bruteForce(pts: readonly Pt[]): { order: number[]; length: number; tried: number } {
  const n = pts.length;
  if (n <= 3) { const o = pts.map((_, i) => i); return { order: o, length: tourLength(pts, o), tried: 1 }; }
  let best = Infinity, bestOrder: number[] = [];
  let tried = 0;
  const used = new Array(n).fill(false);
  const cur = [0];
  used[0] = true;
  const go = (len: number) => {
    if (cur.length === n) {
      if (cur[1] > cur[n - 1]) return;
      tried++;
      const total = len + dist(pts[cur[n - 1]], pts[0]);
      if (total < best) { best = total; bestOrder = [...cur]; }
      return;
    }
    for (let j = 1; j < n; j++) {
      if (used[j]) continue;
      used[j] = true; cur.push(j);
      go(len + dist(pts[cur[cur.length - 2]], pts[j]));
      cur.pop(); used[j] = false;
    }
  };
  go(0);
  return { order: bestOrder, length: best, tried };
}

export function nearestNeighbour(pts: readonly Pt[], start = 0): number[] {
  const left = new Set(pts.map((_, i) => i));
  left.delete(start);
  const order = [start];
  while (left.size) {
    const here = pts[order[order.length - 1]];
    let bj = -1, bd = Infinity;
    for (const j of left) { const d = dist(here, pts[j]); if (d < bd) { bd = d; bj = j; } }
    left.delete(bj);
    order.push(bj);
  }
  return order;
}

/** One improving 2-opt move (reversing order[i+1..j]), or null at a local optimum. */
export function twoOptMove(pts: readonly Pt[], order: readonly number[]): { i: number; j: number; gain: number } | null {
  const n = order.length;
  for (let i = 0; i < n - 1; i++)
    for (let j = i + 2; j < (i > 0 ? n : n - 1); j++) {
      const a = pts[order[i]], b = pts[order[i + 1]], c = pts[order[j]], d = pts[order[(j + 1) % n]];
      const gain = dist(a, b) + dist(c, d) - dist(a, c) - dist(b, d);
      if (gain > 1e-9) return { i, j, gain };
    }
  return null;
}

export function applyTwoOpt(order: readonly number[], i: number, j: number): number[] {
  return [...order.slice(0, i + 1), ...order.slice(i + 1, j + 1).reverse(), ...order.slice(j + 1)];
}

export function twoOpt(pts: readonly Pt[], order: readonly number[]): number[] {
  let o = [...order];
  for (let m = twoOptMove(pts, o); m; m = twoOptMove(pts, o)) o = applyTwoOpt(o, m.i, m.j);
  return o;
}

/** Whether segments p1p2 and p3p4 cross in their interiors (shared endpoints do not count). */
export function crosses(p1: Pt, p2: Pt, p3: Pt, p4: Pt): boolean {
  const o = (a: Pt, b: Pt, c: Pt) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  const same = (a: Pt, b: Pt) => a[0] === b[0] && a[1] === b[1];
  if (same(p1, p3) || same(p1, p4) || same(p2, p3) || same(p2, p4)) return false;
  return o(p1, p2, p3) * o(p1, p2, p4) < 0 && o(p3, p4, p1) * o(p3, p4, p2) < 0;
}

/** Pairs of route legs that cross each other. */
export function crossings(pts: readonly Pt[], order: readonly number[]): [number, number][] {
  const n = order.length, out: [number, number][] = [];
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (crosses(pts[order[i]], pts[order[i + 1]], pts[order[j]], pts[order[(j + 1) % n]])) out.push([i, j]);
    }
  return out;
}

// ── colouring and its formula ──

export interface MapGraph { regions: string[]; borders: [number, number][] }

/** Borders whose two regions have the same colour (−1 is "not coloured"; uncoloured regions do not clash). */
export function clashes(g: MapGraph, colours: readonly number[]): [number, number][] {
  return g.borders.filter(([a, b]) => colours[a] >= 0 && colours[a] === colours[b]);
}

/** A proper colouring in k colours by trying assignments in order; counts the full and partial assignments tried. */
export function findColouring(g: MapGraph, k: number): { colours: number[] | null; tried: number } {
  const n = g.regions.length;
  const adj = g.regions.map((_, v) => g.borders.flatMap(([a, b]) => (a === v ? [b] : b === v ? [a] : [])));
  const c = new Array(n).fill(-1);
  let tried = 0;
  const go = (v: number): boolean => {
    if (v === n) return true;
    for (let x = 0; x < k; x++) {
      tried++;
      if (adj[v].every((u) => c[u] !== x)) { c[v] = x; if (go(v + 1)) return true; c[v] = -1; }
    }
    return false;
  };
  return go(0) ? { colours: [...c], tried } : { colours: null, tried };
}

/** A literal: variable "v·c" (region v has colour c), possibly negated. */
export interface Lit { v: number; c: number; neg: boolean }
export interface Clause { kind: 'some' | 'one' | 'edge'; lits: Lit[] }

/** The formula of k-colouring: every region gets a colour, at most one, and bordering regions differ. */
export function colouringFormula(g: MapGraph, k: number): Clause[] {
  const out: Clause[] = [];
  g.regions.forEach((_, v) => {
    out.push({ kind: 'some', lits: Array.from({ length: k }, (_, c) => ({ v, c, neg: false })) });
    for (let a = 0; a < k; a++) for (let b = a + 1; b < k; b++) out.push({ kind: 'one', lits: [{ v, c: a, neg: true }, { v, c: b, neg: true }] });
  });
  for (const [a, b] of g.borders) for (let c = 0; c < k; c++) out.push({ kind: 'edge', lits: [{ v: a, c, neg: true }, { v: b, c, neg: true }] });
  return out;
}

/** Whether a clause is true when region v has colour colours[v] (−1: no colour, every variable of v false). */
export function clauseTrue(cl: Clause, colours: readonly number[]): boolean {
  return cl.lits.some((l) => (colours[l.v] === l.c) !== l.neg);
}
