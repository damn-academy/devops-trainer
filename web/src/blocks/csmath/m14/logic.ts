// The arithmetic behind the models of module 14: 2 × 2 matrices as maps of
// the plane, the row operations of Gaussian elimination on a 3 × 4 augmented
// matrix, the rank and the null space. The models and their tests use only
// these functions, so what a model draws and what the test checks agree.

export type V2 = [number, number];
/** A 2 × 2 matrix by rows: [a, b, c, d] is ((a, b), (c, d)); its columns are (a, c) and (b, d). */
export type M2 = [number, number, number, number];

export const EPS = 1e-9;
export const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;

export const apply = (m: M2, v: V2): V2 => [m[0] * v[0] + m[1] * v[1], m[2] * v[0] + m[3] * v[1]];
/** AB: first B, then A. */
export const mul = (a: M2, b: M2): M2 => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3]];
export const det = (m: M2) => m[0] * m[3] - m[1] * m[2];
export const inv = (m: M2): M2 | null => {
  const d = det(m);
  if (Math.abs(d) < EPS) return null;
  return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d];
};
export const same = (a: number[], b: number[]) => a.length === b.length && a.every((x, i) => near(x, b[i]));

/** A number as text: a decimal comma in Russian, a real minus sign, at most two decimals. */
export function num(x: number, lang: 'ru' | 'en' = 'ru'): string {
  const r = Math.round(x * 100) / 100;
  const s = String(Object.is(r, -0) ? 0 : r).replace('-', '−');
  return lang === 'ru' ? s.replace('.', ',') : s;
}
export const vec = (v: number[], lang: 'ru' | 'en' = 'ru') => `(${v.map((x) => num(x, lang)).join(lang === 'ru' ? '; ' : ', ')})`;
/** A 2 × 2 matrix in one line: [2 1; 0 1]. */
export const mat = (m: M2, lang: 'ru' | 'en' = 'ru') => `[${num(m[0], lang)} ${num(m[1], lang)}; ${num(m[2], lang)} ${num(m[3], lang)}]`;

// ── rows and elimination ──

export type Row = number[];

/** The rank of a matrix given by rows, by elimination with partial pivoting. */
export function rank(rows: Row[]): number {
  const a = rows.map((r) => [...r]);
  const m = a.length, n = a[0]?.length ?? 0;
  let r = 0;
  for (let c = 0; c < n && r < m; c++) {
    let p = r;
    for (let i = r + 1; i < m; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
    if (Math.abs(a[p][c]) < EPS) continue;
    [a[r], a[p]] = [a[p], a[r]];
    for (let i = r + 1; i < m; i++) {
      const k = a[i][c] / a[r][c];
      for (let j = c; j < n; j++) a[i][j] -= k * a[r][j];
    }
    r++;
  }
  return r;
}

/** The kind of the solution set of an augmented system [A | b]: one solution, none or infinitely many. */
export function kind(aug: Row[]): 'one' | 'none' | 'many' {
  const ra = rank(aug.map((r) => r.slice(0, -1)));
  const rb = rank(aug);
  if (rb > ra) return 'none';
  return ra === aug[0].length - 1 ? 'one' : 'many';
}

/** The solution of a square system with one solution (Gaussian elimination with partial pivoting). */
export function solve(aug: Row[]): number[] | null {
  if (kind(aug) !== 'one') return null;
  const a = aug.map((r) => [...r]);
  const n = a.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
    [a[c], a[p]] = [a[p], a[c]];
    for (let i = 0; i < n; i++) {
      if (i === c) continue;
      const k = a[i][c] / a[c][c];
      for (let j = c; j <= n; j++) a[i][j] -= k * a[c][j];
    }
  }
  return a.map((r, i) => r[n] / r[i]);
}

/** A row with all coefficients zero and a nonzero right side: the equation 0 = b. */
export const contradiction = (r: Row) => r.slice(0, -1).every((x) => Math.abs(x) < EPS) && Math.abs(r[r.length - 1]) > EPS;
export const zeroRow = (r: Row) => r.every((x) => Math.abs(x) < EPS);

/** Rows in echelon form: every row starts further right than the one above (zero rows last). */
export function echelon(rows: Row[]): boolean {
  let last = -1;
  for (const r of rows) {
    const lead = r.slice(0, -1).findIndex((x) => Math.abs(x) > EPS);
    if (lead === -1) { last = Infinity; continue; }
    if (lead <= last) return false;
    last = lead;
  }
  return true;
}

/** One row operation: subtract k times row j from row i, or swap rows i and j (rows counted from 0). */
export type Op = { t: 'sub'; i: number; j: number; k: number } | { t: 'swap'; i: number; j: number };

/** Applies an operation; `noRhs` models the bug of forgetting the right-hand side. */
export function applyOp(rows: Row[], op: Op, noRhs = false): Row[] {
  const a = rows.map((r) => [...r]);
  if (op.t === 'swap') {
    [a[op.i], a[op.j]] = [a[op.j], a[op.i]];
    return a;
  }
  const n = a[op.i].length;
  for (let c = 0; c < n; c++) {
    if (noRhs && c === n - 1) continue;
    a[op.i][c] = a[op.i][c] - op.k * a[op.j][c];
  }
  return a;
}

/** The next step of elimination without pivot choice beyond a swap when the pivot is zero, or null when done. */
export function nextOp(rows: Row[]): Op | null {
  const m = rows.length, n = rows[0].length - 1;
  let r = 0;
  for (let c = 0; c < n && r < m; c++) {
    let p = -1;
    for (let i = r; i < m; i++) if (Math.abs(rows[i][c]) > EPS) { p = i; break; }
    if (p === -1) continue;
    if (p !== r) return { t: 'swap', i: r, j: p };
    for (let i = r + 1; i < m; i++) if (Math.abs(rows[i][c]) > EPS) return { t: 'sub', i, j: r, k: rows[i][c] / rows[r][c] };
    r++;
  }
  return null;
}

/** Encodes and decodes the list of operations a model keeps in a hidden parameter: «s1,0,2;w0,2». */
export function encodeOps(ops: Op[]): string {
  return ops.map((o) => (o.t === 'swap' ? `w${o.i},${o.j}` : `s${o.i},${o.j},${o.k}`)).join(';');
}
export function decodeOps(s: string): Op[] {
  if (!s) return [];
  return s.split(';').flatMap((part): Op[] => {
    const nums = part.slice(1).split(',').map(Number);
    if (part[0] === 'w' && nums.length === 2 && nums.every(Number.isInteger)) return [{ t: 'swap', i: nums[0], j: nums[1] }];
    if (part[0] === 's' && nums.length === 3 && nums.every(Number.isFinite)) return [{ t: 'sub', i: nums[0], j: nums[1], k: nums[2] }];
    return [];
  });
}

/** A basis of the null space of a matrix given by rows (reduced row echelon form). */
export function nullBasis(rows: Row[]): number[][] {
  const a = rows.map((r) => [...r]);
  const m = a.length, n = a[0].length;
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < m; c++) {
    let p = r;
    for (let i = r + 1; i < m; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
    if (Math.abs(a[p][c]) < EPS) continue;
    [a[r], a[p]] = [a[p], a[r]];
    const lead = a[r][c];
    for (let j = 0; j < n; j++) a[r][j] /= lead;
    for (let i = 0; i < m; i++) {
      if (i === r) continue;
      const k = a[i][c];
      for (let j = 0; j < n; j++) a[i][j] -= k * a[r][j];
    }
    pivots.push(c);
    r++;
  }
  const free = Array.from({ length: n }, (_, j) => j).filter((j) => !pivots.includes(j));
  return free.map((f) => {
    const v = new Array(n).fill(0);
    v[f] = 1;
    pivots.forEach((pc, i) => { v[pc] = -a[i][f]; });
    return v;
  });
}
