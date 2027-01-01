// The pure graph logic of module 10, shared by the living models, the
// problem generators and the tests: degrees, components, Euler walks,
// Kruskal with a disjoint-set forest, greedy colouring, the bipartite check,
// Gale–Shapley, straight-line crossings and Kahn's topological sort. A graph
// is a number of vertices 0…n − 1 and a list of edges [u, v]; a multigraph
// may repeat an edge.

export type Edge = [number, number];

/** The degree of every vertex: each edge adds one to both of its ends (a loop adds two). */
export function degrees(n: number, edges: Edge[]): number[] {
  const d = Array(n).fill(0);
  for (const [u, v] of edges) { d[u]++; d[v]++; }
  return d;
}

/** The vertices of odd degree. */
export function oddVertices(n: number, edges: Edge[]): number[] {
  return degrees(n, edges).flatMap((d, i) => (d % 2 ? [i] : []));
}

/** Connected components as lists of vertices, each sorted, in order of their smallest vertex. */
export function components(n: number, edges: Edge[]): number[][] {
  const dsu = new Dsu(n);
  for (const [u, v] of edges) dsu.union(u, v);
  const by = new Map<number, number[]>();
  for (let i = 0; i < n; i++) { const r = dsu.find(i); (by.get(r) ?? by.set(r, []).get(r)!).push(i); }
  return [...by.values()].sort((a, b) => a[0] - b[0]);
}

/** A disjoint-set forest with path halving: Kruskal's test «would this edge close a cycle». */
export class Dsu {
  private p: number[];
  constructor(n: number) { this.p = Array.from({ length: n }, (_, i) => i); }
  find(x: number): number { while (this.p[x] !== x) { this.p[x] = this.p[this.p[x]]; x = this.p[x]; } return x; }
  union(a: number, b: number): boolean { const ra = this.find(a), rb = this.find(b); if (ra === rb) return false; this.p[ra] = rb; return true; }
}

/** A path between two vertices in a graph given by edges (BFS), as a list of vertices, or null. */
export function findPath(n: number, edges: Edge[], from: number, to: number): number[] | null {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
  const prev = Array(n).fill(-1);
  prev[from] = from;
  const q = [from];
  while (q.length) {
    const u = q.shift()!;
    if (u === to) break;
    for (const v of adj[u]) if (prev[v] < 0) { prev[v] = u; q.push(v); }
  }
  if (prev[to] < 0) return null;
  const path = [to];
  while (path[path.length - 1] !== from) path.push(prev[path[path.length - 1]]);
  return path.reverse();
}

/** Whether a multigraph has an Euler path (every edge once): connected edges and 0 or 2 odd vertices. */
export function hasEulerPath(n: number, edges: Edge[]): boolean {
  const used = new Set(edges.flat());
  const comps = components(n, edges).filter((c) => c.some((v) => used.has(v)));
  return comps.length <= 1 && [0, 2].includes(oddVertices(n, edges).length);
}

/**
 * A walk that crosses each edge of a multigraph at most once, from `start`.
 * Fleury's rule: never cross an edge whose removal cuts the remaining edges
 * off from where you stand, unless it is the only one. With `blind` the walk
 * takes the first unused edge in list order instead. Returns the edge
 * indices in walking order and the vertices visited.
 */
export function walk(_n: number, edges: Edge[], start: number, blind = false): { order: number[]; at: number[] } {
  const left = new Set(edges.map((_, i) => i));
  const order: number[] = [];
  const at = [start];
  let u = start;
  const reach = (from: number, skip: number): number => {
    const live = [...left].filter((i) => i !== skip).map((i) => edges[i]);
    const seen = new Set([from]);
    const q = [from];
    while (q.length) { const x = q.shift()!; for (const [a, b] of live) { const y = a === x ? b : b === x ? a : -1; if (y >= 0 && !seen.has(y)) { seen.add(y); q.push(y); } } }
    return live.filter(([a]) => seen.has(a)).length;
  };
  for (;;) {
    const here = [...left].filter((i) => edges[i][0] === u || edges[i][1] === u).sort((a, b) => a - b);
    if (!here.length) break;
    let pick = here[0];
    if (!blind && here.length > 1) {
      const total = left.size - 1;
      const safe = here.find((i) => { const v = edges[i][0] === u ? edges[i][1] : edges[i][0]; return reach(v, i) === total; });
      if (safe !== undefined) pick = safe;
    }
    left.delete(pick);
    order.push(pick);
    u = edges[pick][0] === u ? edges[pick][1] : edges[pick][0];
    at.push(u);
  }
  return { order, at };
}

export interface KruskalStep { edge: number; taken: boolean; cycle: number[] | null }

/** Kruskal: edges in order of weight (ties by index); an edge whose ends are already joined is refused with the cycle it would close. */
export function kruskal(n: number, edges: Edge[], w: number[], checkCycles = true): { steps: KruskalStep[]; taken: number[]; total: number } {
  const order = edges.map((_, i) => i).sort((a, b) => w[a] - w[b] || a - b);
  const dsu = new Dsu(n);
  const steps: KruskalStep[] = [];
  const taken: number[] = [];
  for (const i of order) {
    if (taken.length === n - 1) break;
    const [u, v] = edges[i];
    if (checkCycles && dsu.find(u) === dsu.find(v)) {
      steps.push({ edge: i, taken: false, cycle: findPath(n, taken.map((j) => edges[j]), u, v) });
      continue;
    }
    dsu.union(u, v);
    taken.push(i);
    steps.push({ edge: i, taken: true, cycle: null });
  }
  return { steps, taken, total: taken.reduce((s, i) => s + w[i], 0) };
}

/** The cheapest spanning tree by trying every set of n − 1 edges (small graphs only): the optimum the model compares with. */
export function bruteMst(n: number, edges: Edge[], w: number[]): number {
  let best = Infinity;
  const pick: number[] = [];
  const go = (from: number) => {
    if (pick.length === n - 1) {
      const dsu = new Dsu(n);
      if (pick.every((i) => dsu.union(edges[i][0], edges[i][1]))) best = Math.min(best, pick.reduce((s, i) => s + w[i], 0));
      return;
    }
    for (let i = from; i < edges.length; i++) { pick.push(i); go(i + 1); pick.pop(); }
  };
  go(0);
  return best;
}

/** Greedy colouring in a given order: each vertex takes the smallest colour none of its coloured neighbours has. With `onlyPrev` it looks only at the vertex coloured just before it. */
export function greedyColor(n: number, edges: Edge[], order: number[], onlyPrev = false): number[] {
  const col = Array(n).fill(-1);
  const adj: Set<number>[] = Array.from({ length: n }, () => new Set());
  for (const [u, v] of edges) { adj[u].add(v); adj[v].add(u); }
  order.forEach((v, k) => {
    const taken = new Set<number>();
    for (const u of adj[v]) if (col[u] >= 0 && (!onlyPrev || u === order[k - 1])) taken.add(col[u]);
    let c = 0;
    while (taken.has(c)) c++;
    col[v] = c;
  });
  return col;
}

/** Edges whose ends have the same colour. */
export function conflicts(edges: Edge[], col: number[]): number[] {
  return edges.flatMap(([u, v], i) => (col[u] >= 0 && col[u] === col[v] ? [i] : []));
}

/** The chromatic number by trying k = 1, 2, … colours (small graphs only). */
export function chromatic(n: number, edges: Edge[]): number {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
  for (let k = 1; k <= n; k++) {
    const col = Array(n).fill(-1);
    const go = (v: number): boolean => {
      if (v === n) return true;
      for (let c = 0; c < k; c++) if (adj[v].every((u) => col[u] !== c)) { col[v] = c; if (go(v + 1)) return true; col[v] = -1; }
      return false;
    };
    if (go(0)) return k;
  }
  return n;
}

/** Two-colouring by BFS: either the sides (0 or 1 for every vertex) or an odd cycle as a list of vertices. */
export function bipartite(n: number, edges: Edge[]): { ok: true; side: number[] } | { ok: false; cycle: number[] } {
  const adj: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) { adj[u].push(v); adj[v].push(u); }
  const side = Array(n).fill(-1), parent = Array(n).fill(-1);
  for (let s = 0; s < n; s++) {
    if (side[s] >= 0) continue;
    side[s] = 0;
    const q = [s];
    while (q.length) {
      const u = q.shift()!;
      for (const v of adj[u]) {
        if (side[v] < 0) { side[v] = 1 - side[u]; parent[v] = u; q.push(v); continue; }
        if (side[v] !== side[u]) continue;
        // Climb from both ends to the common ancestor: the two tree paths and the edge form an odd cycle.
        const up = (x: number) => { const p = [x]; while (parent[p[p.length - 1]] >= 0) p.push(parent[p[p.length - 1]]); return p; };
        const a = up(u), b = up(v);
        const inB = new Set(b);
        const lca = a.find((x) => inB.has(x))!;
        return { ok: false, cycle: [...a.slice(0, a.indexOf(lca) + 1), ...b.slice(0, b.indexOf(lca)).reverse()] };
      }
    }
  }
  return { ok: true, side };
}

export interface GsRound { offers: [number, number][]; held: (number | null)[]; rejected: [number, number][] }

/**
 * Gale–Shapley with proposers 0…n − 1 and receivers 0…n − 1. `pp[i]` is the
 * list of receivers in proposer i's order of preference, `rp[j]` the list of
 * proposers in receiver j's order. In each round every free proposer offers
 * to the best receiver who has not refused him; a receiver holds the best
 * offer so far and refuses the rest. With `firstCome` a receiver keeps the
 * first offer forever (the break). Returns the rounds and the matching as
 * the receiver of every proposer.
 */
export function galeShapley(pp: number[][], rp: number[][], firstCome = false): { rounds: GsRound[]; match: number[] } {
  const n = pp.length;
  const next = Array(n).fill(0);
  const held: (number | null)[] = Array(n).fill(null);
  const rank = rp.map((list) => { const r = Array(n).fill(0); list.forEach((x, k) => { r[x] = k; }); return r; });
  const rounds: GsRound[] = [];
  for (let guard = 0; guard < n * n + 1; guard++) {
    const free = Array.from({ length: n }, (_, i) => i).filter((i) => !held.includes(i) && next[i] < n);
    if (!free.length) break;
    const offers: [number, number][] = free.map((i) => [i, pp[i][next[i]++]]);
    const rejected: [number, number][] = [];
    for (let j = 0; j < n; j++) {
      const here = offers.filter(([, r]) => r === j).map(([i]) => i);
      if (!here.length) continue;
      const pool = held[j] === null ? here : [held[j]!, ...here];
      const best = firstCome && held[j] !== null ? held[j]! : firstCome ? here[0] : pool.reduce((a, b) => (rank[j][a] <= rank[j][b] ? a : b));
      for (const i of pool) if (i !== best) rejected.push([i, j]);
      held[j] = best;
    }
    rounds.push({ offers, held: [...held], rejected });
  }
  const match = Array(n).fill(-1);
  held.forEach((i, j) => { if (i !== null) match[i] = j; });
  return { rounds, match };
}

/** Blocking pairs of a matching (proposer i → receiver match[i]): a proposer and a receiver who both prefer each other to their partners. */
export function blockingPairs(pp: number[][], rp: number[][], match: number[]): [number, number][] {
  const n = pp.length;
  const partner = Array(n).fill(-1);
  match.forEach((j, i) => { if (j >= 0) partner[j] = i; });
  const out: [number, number][] = [];
  for (let i = 0; i < n; i++) for (const j of pp[i]) {
    if (j === match[i]) break;
    const cur = partner[j];
    if (cur < 0 || rp[j].indexOf(i) < rp[j].indexOf(cur)) out.push([i, j]);
  }
  return out;
}

export type Pt = [number, number];

/** Whether the open segments ab and cd cross (segments sharing an end do not count). */
export function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const same = (p: Pt, q: Pt) => p[0] === q[0] && p[1] === q[1];
  if (same(a, c) || same(a, d) || same(b, c) || same(b, d)) return false;
  const o = (p: Pt, q: Pt, r: Pt) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

/** The pairs of edges that cross when vertex i is drawn at pos[i]. */
export function crossings(edges: Edge[], pos: Pt[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
    if (crosses(pos[edges[i][0]], pos[edges[i][1]], pos[edges[j][0]], pos[edges[j][1]])) out.push([i, j]);
  }
  return out;
}

/** Kahn's algorithm by layers: each layer is the vertices with no incoming edge left. `rest` is what remains when a cycle stops it. */
export function kahnLayers(n: number, edges: Edge[]): { layers: number[][]; rest: number[] } {
  const indeg = Array(n).fill(0);
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) { out[u].push(v); indeg[v]++; }
  const layers: number[][] = [];
  let cur = Array.from({ length: n }, (_, i) => i).filter((i) => indeg[i] === 0);
  const done = new Set<number>();
  while (cur.length) {
    layers.push(cur);
    cur.forEach((u) => done.add(u));
    const nxt: number[] = [];
    for (const u of cur) for (const v of out[u]) if (--indeg[v] === 0) nxt.push(v);
    cur = nxt.sort((a, b) => a - b);
  }
  return { layers, rest: Array.from({ length: n }, (_, i) => i).filter((i) => !done.has(i)) };
}

/** A directed cycle through the vertices of `rest` (where Kahn stopped), as a list of vertices. */
export function findCycle(n: number, edges: Edge[], rest: number[]): number[] {
  const inRest = new Set(rest);
  const out: number[][] = Array.from({ length: n }, () => []);
  for (const [u, v] of edges) if (inRest.has(u) && inRest.has(v)) out[u].push(v);
  // Every vertex of `rest` has an incoming edge from `rest`, so walking backwards never stops; walking forward from a vertex on a cycle returns.
  const back: number[][] = Array.from({ length: n }, () => []);
  for (let u = 0; u < n; u++) for (const v of out[u]) back[v].push(u);
  let x = rest[0];
  const seen = new Map<number, number>();
  const trail: number[] = [];
  while (!seen.has(x)) { seen.set(x, trail.length); trail.push(x); x = back[x][0]; }
  return trail.slice(seen.get(x)!).reverse();
}

/** Whether a sequence is a topological order: every vertex once and every edge forward. */
export function isTopoOrder(n: number, edges: Edge[], order: number[]): boolean {
  if (order.length !== n || new Set(order).size !== n) return false;
  const at = Array(n).fill(-1);
  order.forEach((v, k) => { at[v] = k; });
  return edges.every(([u, v]) => at[u] >= 0 && at[u] < at[v]);
}

/** The product of square matrices (for powers of the adjacency matrix). */
export function matMul(a: number[][], b: number[][]): number[][] {
  return a.map((row) => b[0].map((_, j) => row.reduce((s, x, k) => s + x * b[k][j], 0)));
}

/** The adjacency matrix of an undirected (or, with `directed`, directed) graph. */
export function adjacency(n: number, edges: Edge[], directed = false): number[][] {
  const m = Array.from({ length: n }, () => Array(n).fill(0));
  for (const [u, v] of edges) { m[u][v]++; if (!directed) m[v][u]++; }
  return m;
}

/** The number of walks of length k from u to v, by listing them (a check of the matrix power). */
export function countWalks(n: number, edges: Edge[], u: number, v: number, k: number, directed = false): number {
  const m = adjacency(n, edges, directed);
  const go = (x: number, left: number): number => (left === 0 ? (x === v ? 1 : 0) : m[x].reduce((s, c, y) => s + c * go(y, left - 1), 0));
  return go(u, k);
}
