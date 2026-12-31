// The logic of module 21 «Искусственный интеллект», shared by the models,
// the layer csintro.learn and the tests: minimax on a tic-tac-toe endgame,
// the perceptron with its learning rule, the small network of step neurons
// that solves XOR, the one-dimensional network of step neurons whose fit is
// measured on training and on new examples (overfitting), and a seeded
// generator of linearly separable points.

// ── Tic-tac-toe endgame and minimax ──

export type Cell = 'X' | 'O' | '';
export type Board = Cell[];

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export function winner(b: Board): Cell {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return '';
}

export interface GNode {
  id: number;
  board: Board;
  /** The move that led here (cell index), -1 at the root. */
  move: number;
  /** Who moves next in this position. */
  turn: 'X' | 'O';
  children: GNode[];
  /** +1 X wins, 0 draw, -1 O wins. */
  value?: number;
  depth: number;
}

/** The full game tree from a position; X maximises, O minimises. */
export function gameTree(board: Board, turn: 'X' | 'O'): GNode {
  let next = 0;
  const build = (b: Board, t: 'X' | 'O', move: number, depth: number): GNode => {
    const n: GNode = { id: next++, board: b, move, turn: t, children: [], depth };
    if (winner(b) || b.every((c) => c)) return n;
    b.forEach((c, i) => {
      if (!c) {
        const nb = [...b];
        nb[i] = t;
        n.children.push(build(nb, t === 'X' ? 'O' : 'X', i, depth + 1));
      }
    });
    return n;
  };
  return build(board, turn, -1, 0);
}

export const leafValue = (b: Board): number => (winner(b) === 'X' ? 1 : winner(b) === 'O' ? -1 : 0);

/**
 * Minimax values in post-order (the order a recursive search finishes them).
 * With `helping`, the opponent O is assumed to pick the move best for X —
 * the broken assumption of the model.
 */
export function minimax(root: GNode, helping = false): GNode[] {
  const order: GNode[] = [];
  const walk = (n: GNode): number => {
    if (!n.children.length) n.value = leafValue(n.board);
    else {
      const vs = n.children.map(walk);
      n.value = n.turn === 'X' || helping ? Math.max(...vs) : Math.min(...vs);
    }
    order.push(n);
    return n.value;
  };
  walk(root);
  return order;
}

// ── The perceptron ──

export type Pt = [number, number];

export const predict = (w: [number, number, number], p: Pt): 0 | 1 => (w[0] * p[0] + w[1] * p[1] + w[2] > 0 ? 1 : 0);

export interface PStep {
  /** Index of the example shown. */
  i: number;
  before: [number, number, number];
  after: [number, number, number];
  guess: 0 | 1;
  label: 0 | 1;
  epoch: number;
}

/** Rosenblatt's rule: on a mistake every weight moves by rate·(label − guess)·input; the bias has the input 1. */
export function perceptronSteps(points: Pt[], labels: (0 | 1)[], epochs: number, rate: number, start: [number, number, number] = [0, 0, 0]): PStep[] {
  let w: [number, number, number] = [...start];
  const out: PStep[] = [];
  for (let e = 0; e < epochs; e++) {
    for (let i = 0; i < points.length; i++) {
      const g = predict(w, points[i]);
      const d = labels[i] - g;
      const before: [number, number, number] = [...w];
      if (d) w = [w[0] + rate * d * points[i][0], w[1] + rate * d * points[i][1], w[2] + rate * d];
      out.push({ i, before, after: [...w], guess: g, label: labels[i], epoch: e });
    }
  }
  return out;
}

export const accuracy = (w: [number, number, number], points: Pt[], labels: number[]): number => points.filter((p, i) => predict(w, p) === labels[i]).length / Math.max(1, points.length);

// ── The XOR network of step neurons ──

export const step = (s: number): 0 | 1 => (s > 0 ? 1 : 0);
/** Two hidden neurons (OR and AND) and an output neuron «OR and not AND». */
export function xorNet(a: number, b: number): { or: 0 | 1; and: 0 | 1; out: 0 | 1 } {
  const or = step(a + b - 0.5);
  const and = step(a + b - 1.5);
  return { or, and, out: step(or - and - 0.5) };
}

// ── Overfitting: a one-dimensional network of step neurons ──

export interface Fit {
  /** Bin edges: each inner edge is one hidden step neuron. */
  edges: number[];
  /** The output level on each bin. */
  levels: number[];
  train: number;
  test: number;
}

/** Deterministic LCG in [0, 1). */
export function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The true dependence: the price of a pie by its weight at the market of Bregenz-on-Lethe, with noise added to the examples. */
export const truth = (x: number): number => 30 + 100 * x * x;

export function samples(n: number, seed: number, noise = 9): { x: number[]; y: number[] } {
  const r = lcg(seed);
  const x: number[] = [], y: number[] = [];
  for (let i = 0; i < n; i++) {
    const xi = r();
    // Sum of three uniforms: bell-shaped noise with standard deviation `noise`.
    const z = (r() + r() + r() - 1.5) * 2;
    x.push(xi);
    y.push(truth(xi) + noise * z);
  }
  return { x, y };
}

/**
 * Trains a network with `neurons` hidden step neurons on the examples: the
 * neurons split [0, 1] into neurons + 1 equal bins, and the output weight of
 * each bin is the mean of its training examples (the least squares answer).
 * An empty bin takes the level of its left neighbour.
 */
export function fitSteps(neurons: number, train: { x: number[]; y: number[] }, test: { x: number[]; y: number[] }): Fit {
  const bins = neurons + 1;
  const sum = new Array(bins).fill(0), cnt = new Array(bins).fill(0);
  const bin = (x: number) => Math.min(bins - 1, Math.floor(x * bins));
  train.x.forEach((x, i) => {
    sum[bin(x)] += train.y[i];
    cnt[bin(x)]++;
  });
  const mean = train.y.reduce((a, b) => a + b, 0) / Math.max(1, train.y.length);
  const levels: number[] = [];
  for (let k = 0; k < bins; k++) levels.push(cnt[k] ? sum[k] / cnt[k] : k ? levels[k - 1] : mean);
  const f = (x: number) => levels[bin(x)];
  const mse = (d: { x: number[]; y: number[] }) => d.x.reduce((a, x, i) => a + (f(x) - d.y[i]) ** 2, 0) / Math.max(1, d.x.length);
  return { edges: Array.from({ length: bins + 1 }, (_, k) => k / bins), levels, train: Math.sqrt(mse(train)), test: Math.sqrt(mse(test)) };
}

// ── Seeded separable points for the layer ──

export interface Rnd { random(): number }

/**
 * Points in [−10, 10]² labelled by a random line through the middle of the
 * square, with no point closer than `margin` to it; the line is drawn again
 * until each side holds 30–70 % of the points.
 */
export function separable(r: Rnd, n: number, margin = 1): { points: Pt[]; labels: (0 | 1)[]; line: [number, number, number] } {
  for (;;) {
    const ang = r.random() * Math.PI * 2;
    const a = Math.cos(ang), b = Math.sin(ang), c = (r.random() - 0.5) * 4;
    const points: Pt[] = [], labels: (0 | 1)[] = [];
    let guard = 0;
    while (points.length < n && guard++ < n * 50) {
      const p: Pt = [Math.round((r.random() * 20 - 10) * 10) / 10, Math.round((r.random() * 20 - 10) * 10) / 10];
      const s = a * p[0] + b * p[1] + c;
      if (Math.abs(s) < margin) continue;
      points.push(p);
      labels.push(s > 0 ? 1 : 0);
    }
    const share = labels.filter((v) => v === 1).length / Math.max(1, labels.length);
    if (share >= 0.3 && share <= 0.7) return { points, labels, line: [a, b, c] };
  }
}
