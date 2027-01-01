// The logic of the graph search model (graphsearch.ts), kept apart from the
// DOM so that tests/csintro-m12-graph.test.ts can check it: the tram map of
// the module, the grid with walls, and the four searches — breadth-first,
// depth-first, Dijkstra and A* — written as one loop over a frontier that
// records every event the model shows: a vertex taken from the frontier and
// expanded, a neighbour put into the frontier, a distance label improved.
// Neighbours are always taken in the order of the vertex list, so every run
// is reproducible and the predict-output tasks can name the order.

export interface GNode { id: string; x: number; y: number; ru: string; en: string }
export interface GEdge { a: string; b: string; w: number }
export interface Graph { nodes: GNode[]; edges: GEdge[]; grid?: { w: number; h: number } }

export type Algo = 'bfs' | 'dfs' | 'dijkstra' | 'astar';
export type Heur = 'zero' | 'straight' | 'over';

/** The tram network of the module's city: 16 stops, weights in minutes. Coordinates in a 100 × 64 field. */
export const TRAM: Graph = {
  nodes: [
    { id: 'A', x: 6, y: 30, ru: 'Вокзал', en: 'Station' },
    { id: 'B', x: 20, y: 12, ru: 'Рынок', en: 'Market' },
    { id: 'C', x: 22, y: 34, ru: 'Почта', en: 'Post Office' },
    { id: 'D', x: 18, y: 54, ru: 'Порт', en: 'Harbour' },
    { id: 'E', x: 36, y: 8, ru: 'Театр', en: 'Theatre' },
    { id: 'F', x: 38, y: 26, ru: 'Ратуша', en: 'Town Hall' },
    { id: 'G', x: 36, y: 46, ru: 'Мост', en: 'Bridge' },
    { id: 'H', x: 52, y: 16, ru: 'Парк', en: 'Park' },
    { id: 'I', x: 54, y: 36, ru: 'Музей', en: 'Museum' },
    { id: 'J', x: 52, y: 56, ru: 'Верфь', en: 'Shipyard' },
    { id: 'K', x: 68, y: 8, ru: 'Университет', en: 'University' },
    { id: 'L', x: 70, y: 28, ru: 'Больница', en: 'Hospital' },
    { id: 'M', x: 70, y: 48, ru: 'Стадион', en: 'Stadium' },
    { id: 'N', x: 84, y: 16, ru: 'Обсерватория', en: 'Observatory' },
    { id: 'O', x: 86, y: 38, ru: 'Склад', en: 'Warehouse' },
    { id: 'P', x: 94, y: 56, ru: 'Аэропорт', en: 'Airport' },
  ],
  edges: [
    { a: 'A', b: 'B', w: 4 }, { a: 'A', b: 'C', w: 3 }, { a: 'A', b: 'D', w: 5 },
    { a: 'B', b: 'E', w: 3 }, { a: 'B', b: 'F', w: 4 }, { a: 'C', b: 'F', w: 3 },
    { a: 'C', b: 'G', w: 4 }, { a: 'D', b: 'G', w: 4 }, { a: 'E', b: 'H', w: 4 },
    { a: 'F', b: 'H', w: 3 }, { a: 'F', b: 'I', w: 4 }, { a: 'G', b: 'I', w: 3 },
    { a: 'G', b: 'J', w: 4 }, { a: 'H', b: 'K', w: 4 }, { a: 'H', b: 'L', w: 5 },
    { a: 'I', b: 'L', w: 4 }, { a: 'I', b: 'M', w: 5 }, { a: 'J', b: 'M', w: 4 },
    { a: 'K', b: 'N', w: 4 }, { a: 'L', b: 'N', w: 4 }, { a: 'L', b: 'O', w: 4 },
    { a: 'M', b: 'O', w: 4 }, { a: 'M', b: 'P', w: 6 }, { a: 'O', b: 'P', w: 5 },
  ],
};

export const GRID_W = 12, GRID_H = 8;

/** A grid of cells "c,r"; walls removed; every step costs 1. */
export function gridGraph(walls: ReadonlySet<string>, w = GRID_W, h = GRID_H): Graph {
  const nodes: GNode[] = [];
  const edges: GEdge[] = [];
  const id = (c: number, r: number) => `${c},${r}`;
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (walls.has(id(c, r))) continue;
    nodes.push({ id: id(c, r), x: c, y: r, ru: id(c, r), en: id(c, r) });
    if (c + 1 < w && !walls.has(id(c + 1, r))) edges.push({ a: id(c, r), b: id(c + 1, r), w: 1 });
    if (r + 1 < h && !walls.has(id(c, r + 1))) edges.push({ a: id(c, r), b: id(c, r + 1), w: 1 });
  }
  return { nodes, edges, grid: { w, h } };
}

const edgeKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export { edgeKey };

/** Neighbours with weights, in the order of the vertex list; closed edges left out. */
export function adjacency(g: Graph, closed: ReadonlySet<string> = new Set()): Map<string, [string, number][]> {
  const order = new Map(g.nodes.map((n, i) => [n.id, i]));
  const adj = new Map<string, [string, number][]>(g.nodes.map((n) => [n.id, []]));
  for (const e of g.edges) {
    if (closed.has(edgeKey(e.a, e.b))) continue;
    adj.get(e.a)!.push([e.b, e.w]);
    adj.get(e.b)!.push([e.a, e.w]);
  }
  for (const list of adj.values()) list.sort((p, q) => order.get(p[0])! - order.get(q[0])!);
  return adj;
}

/** The factor that turns a straight-line distance into minutes without ever overstating them: the smallest minutes per unit over all edges. */
export function straightFactor(g: Graph): number {
  const pos = new Map(g.nodes.map((n) => [n.id, n]));
  let f = Infinity;
  for (const e of g.edges) {
    const a = pos.get(e.a)!, b = pos.get(e.b)!;
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d > 0) f = Math.min(f, e.w / d);
  }
  return Number.isFinite(f) ? f : 0;
}

export function heuristic(g: Graph, h: Heur): (v: string, goal: string) => number {
  if (h === 'zero') return () => 0;
  const pos = new Map(g.nodes.map((n) => [n.id, n]));
  const k = g.grid ? 1 : straightFactor(g);
  const base = (v: string, goal: string) => {
    const a = pos.get(v)!, b = pos.get(goal)!;
    return g.grid ? Math.abs(a.x - b.x) + Math.abs(a.y - b.y) : k * Math.hypot(a.x - b.x, a.y - b.y);
  };
  return h === 'straight' ? base : (v, goal) => 3 * base(v, goal);
}

export type Ev =
  | { kind: 'start'; v: string }
  | { kind: 'take'; v: string; d: number }
  | { kind: 'push'; v: string; from: string; d: number; pri: number }
  | { kind: 'improve'; v: string; from: string; old: number; d: number; pri: number }
  | { kind: 'skip'; v: string }
  | { kind: 'found'; path: string[]; d: number }
  | { kind: 'none' };

export interface SearchRun {
  events: Ev[];
  path: string[] | null;
  dist: number;
  /** Vertices taken from the frontier and expanded, in order. */
  expanded: string[];
}

/**
 * One loop for the four searches. BFS: a queue, a vertex is marked when it
 * enters the frontier. DFS: a stack, a vertex is marked when it is taken.
 * Dijkstra and A*: a priority queue by d (Dijkstra) or d + h (A*) with lazy
 * deletion; a vertex is settled when it is taken. The search stops when the
 * goal is taken (or, for BFS, discovered).
 */
export function search(g: Graph, algo: Algo, start: string, goal: string, o: { closed?: ReadonlySet<string>; heur?: Heur } = {}): SearchRun {
  const adj = adjacency(g, o.closed);
  const h = heuristic(g, algo === 'astar' ? o.heur ?? 'straight' : 'zero');
  const events: Ev[] = [{ kind: 'start', v: start }];
  const dist = new Map<string, number>([[start, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  const expanded: string[] = [];
  const pathTo = (v: string) => { const p = [v]; while (prev.has(p[0])) p.unshift(prev.get(p[0])!); return p; };
  const finish = (v: string): SearchRun => {
    const path = pathTo(v);
    events.push({ kind: 'found', path, d: dist.get(v)! });
    return { events, path, dist: dist.get(v)!, expanded };
  };
  if (algo === 'bfs') {
    const q: string[] = [start];
    const seen = new Set([start]);
    if (start === goal) return finish(start);
    while (q.length) {
      const v = q.shift()!;
      events.push({ kind: 'take', v, d: dist.get(v)! });
      expanded.push(v);
      for (const [u] of adj.get(v)!) {
        if (seen.has(u)) continue;
        seen.add(u);
        dist.set(u, dist.get(v)! + 1);
        prev.set(u, v);
        q.push(u);
        events.push({ kind: 'push', v: u, from: v, d: dist.get(u)!, pri: dist.get(u)! });
        if (u === goal) return finish(u);
      }
    }
    events.push({ kind: 'none' });
    return { events, path: null, dist: Infinity, expanded };
  }
  if (algo === 'dfs') {
    const st: string[] = [start];
    while (st.length) {
      const v = st.pop()!;
      if (done.has(v)) { events.push({ kind: 'skip', v }); continue; }
      done.add(v);
      events.push({ kind: 'take', v, d: dist.get(v)! });
      expanded.push(v);
      if (v === goal) return finish(v);
      const ns = adj.get(v)!.filter(([u]) => !done.has(u));
      for (let i = ns.length - 1; i >= 0; i--) {
        const u = ns[i][0];
        prev.set(u, v);
        dist.set(u, dist.get(v)! + 1);
        st.push(u);
        events.push({ kind: 'push', v: u, from: v, d: dist.get(u)!, pri: st.length });
      }
    }
    events.push({ kind: 'none' });
    return { events, path: null, dist: Infinity, expanded };
  }
  const pq: [number, number, string][] = [[h(start, goal), 0, start]];
  let tie = 1;
  while (pq.length) {
    pq.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const [, , v] = pq.shift()!;
    if (done.has(v)) { events.push({ kind: 'skip', v }); continue; }
    done.add(v);
    events.push({ kind: 'take', v, d: dist.get(v)! });
    expanded.push(v);
    if (v === goal) return finish(v);
    for (const [u, w] of adj.get(v)!) {
      if (done.has(u)) continue;
      const nd = dist.get(v)! + w;
      const old = dist.get(u);
      if (old !== undefined && nd >= old) continue;
      dist.set(u, nd);
      prev.set(u, v);
      const pri = nd + h(u, goal);
      pq.push([pri, tie++, u]);
      events.push(old === undefined ? { kind: 'push', v: u, from: v, d: nd, pri } : { kind: 'improve', v: u, from: v, old, d: nd, pri });
    }
  }
  events.push({ kind: 'none' });
  return { events, path: null, dist: Infinity, expanded };
}

/** What the model draws after the first k events of a run. */
export interface View {
  /** Vertices in the frontier, in the order the structure would give them out (front first). */
  frontier: string[];
  done: Set<string>;
  current: string | null;
  /** Distance labels: the current one and the struck-through older ones. */
  labels: Map<string, { d: number; old: number[] }>;
  path: string[] | null;
  expanded: number;
}

export function viewAt(run: SearchRun, algo: Algo, k: number): View {
  const frontier: { v: string; pri: number; seq: number }[] = [];
  const done = new Set<string>();
  const labels = new Map<string, { d: number; old: number[] }>();
  let current: string | null = null;
  let path: string[] | null = null;
  let seq = 0, expanded = 0;
  for (const e of run.events.slice(0, k)) {
    if (e.kind === 'start') { frontier.push({ v: e.v, pri: 0, seq: seq++ }); labels.set(e.v, { d: 0, old: [] }); }
    else if (e.kind === 'take' || e.kind === 'skip') {
      const i = algo === 'dfs' ? frontier.map((f) => f.v).lastIndexOf(e.v) : frontier.findIndex((f) => f.v === e.v);
      if (i >= 0) frontier.splice(i, 1);
      if (e.kind === 'take') { if (current) done.add(current); current = e.v; expanded++; }
    } else if (e.kind === 'push') { frontier.push({ v: e.v, pri: e.pri, seq: seq++ }); labels.set(e.v, { d: e.d, old: labels.get(e.v) && algo === 'dfs' ? [...labels.get(e.v)!.old, labels.get(e.v)!.d] : [] }); }
    else if (e.kind === 'improve') {
      const l = labels.get(e.v)!;
      labels.set(e.v, { d: e.d, old: [...l.old, l.d] });
      frontier.push({ v: e.v, pri: e.pri, seq: seq++ });
    } else if (e.kind === 'found') { path = e.path; if (current) done.add(current); }
  }
  let order: string[];
  if (algo === 'bfs') order = frontier.map((f) => f.v);
  else if (algo === 'dfs') order = frontier.map((f) => f.v).reverse();
  else {
    const best = new Map<string, { pri: number; seq: number }>();
    for (const f of frontier) if (!done.has(f.v) && f.v !== current && (!best.has(f.v) || f.pri < best.get(f.v)!.pri)) best.set(f.v, f);
    order = [...best.entries()].sort((a, b) => a[1].pri - b[1].pri || a[1].seq - b[1].seq).map(([v]) => v);
  }
  const seen = new Set<string>();
  order = order.filter((v) => (seen.has(v) ? false : (seen.add(v), true)));
  return { frontier: order, done, current, labels, path, expanded };
}

/** Connectivity: the vertices reachable from start (lesson 12.3: does the network split when an edge is closed?). */
export function reachable(g: Graph, start: string, closed: ReadonlySet<string> = new Set()): Set<string> {
  const adj = adjacency(g, closed);
  const seen = new Set([start]);
  const st = [start];
  while (st.length) for (const [u] of adj.get(st.pop()!)!) if (!seen.has(u)) { seen.add(u); st.push(u); }
  return seen;
}

/** Vertex degrees (lesson 12.1, Euler's bridges). */
export function degrees(g: Graph): Map<string, number> {
  const d = new Map(g.nodes.map((n) => [n.id, 0]));
  for (const e of g.edges) { d.set(e.a, d.get(e.a)! + 1); d.set(e.b, d.get(e.b)! + 1); }
  return d;
}
