// The pure mathematics behind the living models and generators of module 5:
// division with a remainder for any sign, the steps of the Euclidean
// algorithm and of its extended version, the states of the jug puzzle, the
// sieve of Eratosthenes and the table of π(x). tests/csmath-m05-models.test.ts
// checks every function against brute force.

/** a = b·q + r with 0 ≤ r < b, for b > 0 and any integer a. */
export function divmod(a: number, b: number): { q: number; r: number } {
  const q = Math.floor(a / b);
  return { q, r: a - b * q };
}

export function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;

/** One division of the Euclidean algorithm: a = q·b + r. */
export interface EuclidStep {
  a: number;
  b: number;
  q: number;
  r: number;
}

/** The divisions of the Euclidean algorithm on (a, b), a ≥ b > 0, until the remainder is 0. */
export function euclidSteps(a: number, b: number): EuclidStep[] {
  if (a < b) [a, b] = [b, a];
  const out: EuclidStep[] = [];
  while (b > 0) {
    const q = Math.floor(a / b), r = a % b;
    out.push({ a, b, q, r });
    [a, b] = [b, r];
  }
  return out;
}

/** Fibonacci numbers 1, 1, 2, 3, 5, … up to the limit. */
export function fibonacci(limit: number): number[] {
  const f = [1, 1];
  while (f[f.length - 1] + f[f.length - 2] <= limit) f.push(f[f.length - 1] + f[f.length - 2]);
  return f;
}

/** The pair (a, b), 1 ≤ b ≤ a ≤ limit, that takes the most divisions (the first such pair found from above). */
export function slowestPair(limit: number): { a: number; b: number; steps: number } {
  let best = { a: 1, b: 1, steps: 1 };
  for (let a = limit; a >= 1; a--)
    for (let b = a; b >= 1; b--) {
      const s = euclidSteps(a, b).length;
      if (s > best.steps) best = { a, b, steps: s };
    }
  return best;
}

/** A row of the extended Euclidean table: r = a·x + b·y, and q is the quotient that produces the next row. */
export interface EgcdRow {
  r: number;
  x: number;
  y: number;
  q: number | null;
}

/** The table of the extended algorithm: rows (r, x, y) with r = a·x + b·y; the last nonzero r is gcd(a, b). */
export function egcdTable(a: number, b: number): EgcdRow[] {
  const rows: EgcdRow[] = [{ r: a, x: 1, y: 0, q: null }, { r: b, x: 0, y: 1, q: null }];
  while (rows[rows.length - 1].r !== 0) {
    const p = rows[rows.length - 2], c = rows[rows.length - 1];
    const q = Math.floor(p.r / c.r);
    c.q = q;
    rows.push({ r: p.r - q * c.r, x: p.x - q * c.x, y: p.y - q * c.y, q: null });
  }
  return rows;
}

/** gcd(a, b) and Bézout coefficients x, y with a·x + b·y = gcd(a, b). */
export function egcd(a: number, b: number): { g: number; x: number; y: number } {
  const rows = egcdTable(a, b);
  const last = rows[rows.length - 2];
  return { g: last.r, x: last.x, y: last.y };
}

// ── jugs ──

export type JugMove = 'fillA' | 'fillB' | 'emptyA' | 'emptyB' | 'pourAB' | 'pourBA';

/** One move of the jug puzzle; with `leak`, jug B loses one litre after every move if it is not empty. */
export function jugMove([x, y]: [number, number], m: JugMove, A: number, B: number, leak = false): [number, number] {
  let s: [number, number];
  switch (m) {
    case 'fillA': s = [A, y]; break;
    case 'fillB': s = [x, B]; break;
    case 'emptyA': s = [0, y]; break;
    case 'emptyB': s = [x, 0]; break;
    case 'pourAB': { const t = Math.min(x, B - y); s = [x - t, y + t]; break; }
    case 'pourBA': { const t = Math.min(y, A - x); s = [x + t, y - t]; break; }
  }
  if (leak && s[1] > 0) s = [s[0], s[1] - 1];
  return s;
}

/** Every amount that can stand in one of the jugs after some moves. */
export function reachableAmounts(A: number, B: number, leak = false): Set<number> {
  const seen = new Set<string>(['0,0']);
  const queue: [number, number][] = [[0, 0]];
  const amounts = new Set<number>([0]);
  const moves: JugMove[] = ['fillA', 'fillB', 'emptyA', 'emptyB', 'pourAB', 'pourBA'];
  while (queue.length) {
    const s = queue.shift()!;
    for (const m of moves) {
      const n = jugMove(s, m, A, B, leak);
      const k = n.join(',');
      if (seen.has(k)) continue;
      seen.add(k);
      amounts.add(n[0]).add(n[1]);
      queue.push(n);
    }
  }
  return amounts;
}

/** The shortest list of moves after which one jug holds `target` litres, or null. */
export function jugPlan(A: number, B: number, target: number): JugMove[] | null {
  const prev = new Map<string, [string, JugMove] | null>([['0,0', null]]);
  const queue: [number, number][] = [[0, 0]];
  const moves: JugMove[] = ['fillA', 'fillB', 'emptyA', 'emptyB', 'pourAB', 'pourBA'];
  while (queue.length) {
    const s = queue.shift()!;
    if (s[0] === target || s[1] === target) {
      const plan: JugMove[] = [];
      let k = s.join(',');
      while (prev.get(k)) {
        const [p, m] = prev.get(k)!;
        plan.unshift(m);
        k = p;
      }
      return plan;
    }
    for (const m of moves) {
      const n = jugMove(s, m, A, B);
      const k = n.join(',');
      if (prev.has(k)) continue;
      prev.set(k, [s.join(','), m]);
      queue.push(n);
    }
  }
  return null;
}

// ── primes ──

/** isPrime[n] for 0 ≤ n ≤ N. */
export function sieve(N: number): boolean[] {
  const s = new Array<boolean>(N + 1).fill(true);
  s[0] = false;
  if (N >= 1) s[1] = false;
  for (let i = 2; i * i <= N; i++) if (s[i]) for (let j = i * i; j <= N; j += i) s[j] = false;
  return s;
}

export const primesUpTo = (N: number): number[] => sieve(N).flatMap((p, i) => (p ? [i] : []));

/**
 * The sieve as the model runs it: the primes taken in turn, and for each the
 * numbers it crosses out for the first time among its multiples 2p, 3p, … ≤ N.
 * `skip` leaves one prime's multiples uncrossed (the break of the model).
 */
export function sieveWaves(N: number, skip?: number): { p: number; fresh: number[] }[] {
  const crossed = new Array<boolean>(N + 1).fill(false);
  const out: { p: number; fresh: number[] }[] = [];
  for (let p = 2; p <= N; p++) {
    if (crossed[p]) continue;
    const fresh: number[] = [];
    if (p !== skip) for (let m = 2 * p; m <= N; m += p) if (!crossed[m]) { crossed[m] = true; fresh.push(m); }
    out.push({ p, fresh });
  }
  return out;
}

/** The prime factorization as [prime, exponent] pairs. */
export function factorize(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let p = 2; p * p <= n; p++) {
    let e = 0;
    while (n % p === 0) { n /= p; e++; }
    if (e) out.push([p, e]);
  }
  if (n > 1) out.push([n, 1]);
  return out;
}

export function isPrime(n: number): boolean {
  if (n < 2) return false;
  for (let p = 2; p * p <= n; p++) if (n % p === 0) return false;
  return true;
}

/**
 * π(x) at x = X·k/40, k = 0…40, for X = 10⁴, 10⁵, 10⁶ and 10⁷, computed once
 * with a sieve up to 10⁷ (build/log-w2-a.md); smaller x are counted live.
 */
export const PI_TABLE: Record<number, number[]> = {
  4: [0, 53, 95, 132, 168, 204, 239, 272, 303, 334, 367, 401, 430, 457, 489, 522, 550, 582, 610, 639, 669, 697, 725, 757, 783, 812, 842, 869, 900, 927, 950, 982, 1007, 1035, 1059, 1091, 1117, 1146, 1177, 1203, 1229],
  5: [0, 367, 669, 950, 1229, 1492, 1754, 2014, 2262, 2515, 2762, 3004, 3245, 3487, 3732, 3968, 4203, 4447, 4675, 4895, 5133, 5359, 5590, 5827, 6057, 6275, 6493, 6725, 6935, 7172, 7393, 7613, 7837, 8065, 8277, 8492, 8713, 8935, 9157, 9375, 9592],
  6: [0, 2762, 5133, 7393, 9592, 11734, 13848, 15916, 17984, 20020, 22044, 24038, 25997, 28006, 29977, 31904, 33860, 35779, 37706, 39619, 41538, 43442, 45322, 47203, 49098, 50986, 52831, 54686, 56543, 58418, 60238, 62103, 63951, 65796, 67617, 69448, 71274, 73107, 74907, 76726, 78498],
  7: [0, 22044, 41538, 60238, 78498, 96469, 114155, 131608, 148933, 166081, 183072, 199993, 216816, 233577, 250150, 266717, 283146, 299583, 315948, 332219, 348513, 364685, 380800, 396826, 412849, 428816, 444757, 460707, 476648, 492494, 508261, 524026, 539777, 555479, 571119, 586850, 602489, 618057, 633578, 649175, 664579],
};

/** π(x) for x ≤ 10⁷: counted live up to 10⁴, read from the table at its sample points above. */
export function primeCount(x: number): number {
  if (x <= 10_000) return primesUpTo(Math.floor(x)).length;
  for (const j of [5, 6, 7, 4]) {
    const X = 10 ** j;
    const k = (x * 40) / X;
    if (Number.isInteger(k) && k <= 40) return PI_TABLE[j][k];
  }
  throw new Error(`π(${x}) is not in the table`);
}
