// Pure logic of the living models of module 4: falling dominoes, the
// recursive tromino tiling, the diagonal robot, the 15 puzzle and its
// parity, the 3-and-5 coin change and the binary search tracer. Tested in
// tests/csmath-m04-models.test.ts.

// ── Dominoes ──────────────────────────────────────────────────────────────

/** How many of n dominoes fall: none without the base; the chain stops at the first gap after which the step fails. */
export function fallen(n: number, base: boolean, stepAll: boolean, gapAt: number | null): number {
  if (!base) return 0;
  if (!stepAll) return 1;
  if (gapAt !== null && gapAt < n) return gapAt;
  return n;
}

// ── Tromino tiling (Golomb's proof) ───────────────────────────────────────

export interface Tromino {
  /** The three cells, as [row, col]. */
  cells: [number, number][];
  /** Recursion depth at which it was placed: 0 is the centre of the whole board. */
  depth: number;
  /** Order of placement in a depth-first run. */
  order: number;
}

/**
 * Tiles a 2ⁿ × 2ⁿ board with one missing cell by L-trominoes: split into four
 * quarters, put one tromino in the centre covering a cell of each of the
 * three quarters without the hole, and tile each quarter recursively.
 */
export function tile(n: number, hole: [number, number]): Tromino[] {
  const out: Tromino[] = [];
  const go = (r0: number, c0: number, size: number, hr: number, hc: number, depth: number) => {
    if (size === 1) return;
    const h = size / 2;
    const quarter = (r: number, c: number) => (r < r0 + h ? 0 : 2) + (c < c0 + h ? 0 : 1);
    const q = quarter(hr, hc);
    const centre: [number, number][] = [
      [r0 + h - 1, c0 + h - 1],
      [r0 + h - 1, c0 + h],
      [r0 + h, c0 + h - 1],
      [r0 + h, c0 + h],
    ];
    const cells = centre.filter((_, i) => i !== q);
    out.push({ cells, depth, order: out.length });
    centre.forEach(([r, c], i) => {
      const [qr, qc] = [i < 2 ? r0 : r0 + h, i % 2 === 0 ? c0 : c0 + h];
      if (i === q) go(qr, qc, h, hr, hc, depth + 1);
      else go(qr, qc, h, r, c, depth + 1);
    });
  };
  go(0, 0, 2 ** n, hole[0], hole[1], 0);
  return out;
}

/** Checks a tiling: every cell but the hole covered once, every piece an L inside a 2 × 2 square. */
export function validTiling(n: number, hole: [number, number], ts: Tromino[]): boolean {
  const size = 2 ** n;
  const seen = new Set<string>([`${hole[0]},${hole[1]}`]);
  for (const t of ts) {
    if (t.cells.length !== 3) return false;
    const rs = t.cells.map((c) => c[0]), cs = t.cells.map((c) => c[1]);
    if (Math.max(...rs) - Math.min(...rs) !== 1 || Math.max(...cs) - Math.min(...cs) !== 1) return false;
    for (const [r, c] of t.cells) {
      const k = `${r},${c}`;
      if (r < 0 || c < 0 || r >= size || c >= size || seen.has(k)) return false;
      seen.add(k);
    }
  }
  return seen.size === size * size;
}

// ── Diagonal robot (MCS, chapter on state machines) ───────────────────────

export type Diag = 'ne' | 'nw' | 'se' | 'sw';
export const DIAG: Record<Diag, [number, number]> = { ne: [1, 1], nw: [-1, 1], se: [1, -1], sw: [-1, -1] };

/** One diagonal move on a board of the given size; null when it would leave the board. */
export function robotMove([x, y]: [number, number], d: Diag, size: number): [number, number] | null {
  const [dx, dy] = DIAG[d];
  const nx = x + dx, ny = y + dy;
  return nx < 0 || ny < 0 || nx >= size || ny >= size ? null : [nx, ny];
}

/** Every square the robot can reach from (0, 0): exactly those with an even coordinate sum. */
export function reachable(size: number): Set<string> {
  const seen = new Set<string>(['0,0']);
  const queue: [number, number][] = [[0, 0]];
  while (queue.length) {
    const p = queue.shift()!;
    for (const d of Object.keys(DIAG) as Diag[]) {
      const q = robotMove(p, d, size);
      if (q && !seen.has(`${q[0]},${q[1]}`)) {
        seen.add(`${q[0]},${q[1]}`);
        queue.push(q);
      }
    }
  }
  return seen;
}

// ── The 15 puzzle ─────────────────────────────────────────────────────────

/** A 4 × 4 position, row by row; 0 is the blank. */
export type Board15 = number[];

export const SOLVED: Board15 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];
/** Loyd's position: 14 and 15 swapped. */
export const LOYD: Board15 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0];

/** Pairs of tiles out of order, reading the board row by row and skipping the blank. */
export function inversions(b: Board15): number {
  const t = b.filter((v) => v !== 0);
  let n = 0;
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (t[i] > t[j]) n++;
  return n;
}

/** The row of the blank, counted from 1 at the top. */
export const blankRow = (b: Board15): number => Math.floor(b.indexOf(0) / 4) + 1;

/** The invariant: (inversions + blank row) mod 2. Every move keeps it, and the solved board has 0. */
export const parity15 = (b: Board15): number => (inversions(b) + blankRow(b)) % 2;

/** The tiles that may slide into the blank. */
export function movable(b: Board15): number[] {
  const z = b.indexOf(0), r = Math.floor(z / 4), c = z % 4;
  const out: number[] = [];
  for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const rr = r + dr, cc = c + dc;
    if (rr >= 0 && rr < 4 && cc >= 0 && cc < 4) out.push(b[rr * 4 + cc]);
  }
  return out;
}

/** Slides a tile next to the blank into it; the board is unchanged when the tile is not next to the blank. */
export function slide(b: Board15, tile: number): Board15 {
  if (!movable(b).includes(tile)) return b;
  const out = b.slice();
  const i = b.indexOf(tile), z = b.indexOf(0);
  [out[i], out[z]] = [out[z], out[i]];
  return out;
}

// ── Change with coins of 3 and 5 ─────────────────────────────────────────

/** A way to pay n with coins of 3 and 5, or null; built as the course builds it: from n − 3. */
export function change(n: number): { threes: number; fives: number } | null {
  if (n < 0) return null;
  if (n === 0) return { threes: 0, fives: 0 };
  for (let f = Math.floor(n / 5); f >= 0; f--) if ((n - 5 * f) % 3 === 0) return { threes: (n - 5 * f) / 3, fives: f };
  return null;
}

// ── Binary search tracer ──────────────────────────────────────────────────

export interface SearchStep {
  lo: number;
  hi: number;
  mid: number | null;
  /** The invariant «x, if it is in the array, lies in a[lo:hi]». */
  inv: boolean;
  /** hi − lo, the decreasing measure. */
  measure: number;
  note: 'start' | 'right' | 'left' | 'found' | 'empty' | 'stuck';
}

/**
 * Binary search on a half-open range [lo, hi). With `lo = mid` instead of
 * `lo = mid + 1` (the broken version) the range can stop shrinking: the run
 * ends with a 'stuck' step when hi − lo does not decrease.
 */
export function searchTrace(a: number[], x: number, broken = false, maxSteps = 40): { steps: SearchStep[]; result: number } {
  const has = a.includes(x);
  const inv = (lo: number, hi: number) => !has || a.slice(lo, hi).includes(x);
  let lo = 0, hi = a.length;
  const steps: SearchStep[] = [{ lo, hi, mid: null, inv: inv(lo, hi), measure: hi - lo, note: 'start' }];
  while (lo < hi && steps.length < maxSteps) {
    const mid = Math.floor((lo + hi) / 2);
    if (a[mid] === x) {
      steps.push({ lo, hi, mid, inv: inv(lo, hi), measure: hi - lo, note: 'found' });
      return { steps, result: mid };
    }
    const before = hi - lo;
    if (a[mid] < x) lo = broken ? mid : mid + 1;
    else hi = mid;
    const stuck = hi - lo >= before;
    steps.push({ lo, hi, mid, inv: inv(lo, hi), measure: hi - lo, note: stuck ? 'stuck' : a[mid] < x ? 'right' : 'left' });
    if (stuck) return { steps, result: -2 };
  }
  steps.push({ lo, hi, mid: null, inv: inv(lo, hi), measure: hi - lo, note: 'empty' });
  return { steps, result: -1 };
}

// ── Sequences given by recursion ──────────────────────────────────────────

/** The terms a₀ … a_n of a(k) = p·a(k−1) + q·a(k−2) + r with given first terms. */
export function recurrence(first: number[], p: number, q: number, r: number, n: number): number[] {
  const out = first.slice();
  while (out.length <= n) {
    const k = out.length;
    out.push(p * out[k - 1] + (first.length > 1 ? q * out[k - 2] : 0) + r);
  }
  return out.slice(0, n + 1);
}
