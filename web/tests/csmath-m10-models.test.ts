// The graph logic of module 10 (blocks/csmath/m10/logic.ts) and the runs of
// its living models: what each model shows has to be true, because the
// lesson text and the predictions rest on it. The questions of the models
// come after the learner has acted (rule of 31.12.2026): each trigger is
// checked on the opening state and after a first change of the same kind.

import { describe, expect, it } from 'vitest';
import { M00_LESSONS } from '../src/blocks/csmath/m00';
import { M01_LESSONS } from '../src/blocks/csmath/m01';
import { M02_LESSONS } from '../src/blocks/csmath/m02';
import { M03_LESSONS } from '../src/blocks/csmath/m03';
import { M04_LESSONS } from '../src/blocks/csmath/m04';
import { CSMATH_CONCEPTS, moduleOfLesson } from '../src/blocks/csmath/concepts';
import { PART1, PART1_EDGES } from '../src/blocks/csmath/m10/concept-graph';
import { cgRun, cgScene } from '../src/blocks/csmath/m10/concepts-model';
import { colRun, colScene } from '../src/blocks/csmath/m10/coloring';
import { GRAD_PREFS, gsRun, gsScene, HOSP_PREFS } from '../src/blocks/csmath/m10/gale-shapley';
import { kbRun, kbScene } from '../src/blocks/csmath/m10/konigsberg';
import { krRun, krScene } from '../src/blocks/csmath/m10/kruskal';
import { bipartite, blockingPairs, bruteMst, chromatic, components, countWalks, crossings, degrees, galeShapley, greedyColor, hasEulerPath, isTopoOrder, kahnLayers, kruskal, matMul, adjacency, walk, type Edge } from '../src/blocks/csmath/m10/logic';
import { PAIRS, sandboxRun, sandboxScene, START } from '../src/blocks/csmath/m10/sandbox';
import { bestSwap, GRAPHS, unRun, unScene } from '../src/blocks/csmath/m10/untangle';

const none = new Set<string>();
const last = <T>(xs: T[]) => xs[xs.length - 1];
type AskT = { resolve: (f: never, p: never) => string; trigger: (c: unknown, p: unknown, b?: Set<string>) => boolean };
const ask = (m: { asks?: { id: string }[] }, id: string) => m.asks!.find((a) => a.id === id)! as unknown as AskT;
const bitsOf = (edges: Edge[]) => PAIRS.map(([a, b]) => (edges.some(([u, v]) => (u === a && v === b) || (u === b && v === a)) ? '1' : '0')).join('');

describe('logic', () => {
  it('counts degrees and the handshake lemma on random graphs', () => {
    for (let s = 1; s < 200; s++) {
      const edges = PAIRS.filter((_, k) => ((s * 7919 + k * 104729) % 3) === 0);
      const d = degrees(6, edges);
      expect(d.reduce((a, b) => a + b, 0)).toBe(2 * edges.length);
      expect(d.filter((x) => x % 2).length % 2).toBe(0);
    }
  });
  it('colours greedily, checks bipartiteness and finds odd cycles', () => {
    const c5: Edge[] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]];
    const r = bipartite(5, c5);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.cycle.length % 2).toBe(1);
      for (let k = 0; k < r.cycle.length; k++) { const a = r.cycle[k], b = r.cycle[(k + 1) % r.cycle.length]; expect(c5.some(([u, v]) => (u === a && v === b) || (u === b && v === a))).toBe(true); }
    }
    expect(chromatic(5, c5)).toBe(3);
    expect(bipartite(4, [[0, 1], [1, 2], [2, 3], [3, 0]]).ok).toBe(true);
    expect(greedyColor(3, [[0, 1], [1, 2], [0, 2]], [0, 1, 2])).toEqual([0, 1, 2]);
  });
  it('builds a minimum spanning tree that matches the brute force', () => {
    const edges: Edge[] = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5]];
    for (let s = 0; s < 50; s++) {
      const w = edges.map((_, i) => 1 + ((s * 31 + i * 17) % 9));
      const r = kruskal(6, edges, w);
      expect(r.taken).toHaveLength(5);
      expect(components(6, r.taken.map((i) => edges[i]))).toHaveLength(1);
      expect(r.total).toBe(bruteMst(6, edges, w));
    }
  });
  it('Gale–Shapley gives a stable matching on both sides, and the proposers do no worse', () => {
    const g = galeShapley(GRAD_PREFS, HOSP_PREFS).match;
    expect(blockingPairs(GRAD_PREFS, HOSP_PREFS, g)).toEqual([]);
    const hm = galeShapley(HOSP_PREFS, GRAD_PREFS).match;
    const h = Array(4).fill(-1);
    hm.forEach((i, j) => { h[i] = j; });
    expect(blockingPairs(GRAD_PREFS, HOSP_PREFS, h)).toEqual([]);
    expect(h).not.toEqual(g);
    for (let i = 0; i < 4; i++) expect(GRAD_PREFS[i].indexOf(g[i])).toBeLessThanOrEqual(GRAD_PREFS[i].indexOf(h[i]));
  });
  it('checks topological orders and counts walks with matrix powers', () => {
    const e: Edge[] = [[0, 1], [1, 2], [0, 2], [3, 2]];
    expect(isTopoOrder(4, e, [3, 0, 1, 2])).toBe(true);
    expect(isTopoOrder(4, e, [0, 2, 1, 3])).toBe(false);
    const k = kahnLayers(4, e);
    expect(isTopoOrder(4, e, k.layers.flat())).toBe(true);
    expect(kahnLayers(3, [[0, 1], [1, 2], [2, 0]]).rest).toHaveLength(3);
    const g: Edge[] = [[0, 1], [1, 2], [2, 3], [0, 3], [0, 2]];
    const a = adjacency(4, g);
    const a3 = matMul(matMul(a, a), a);
    for (let u = 0; u < 4; u++) for (let v = 0; v < 4; v++) expect(a3[u][v]).toBe(countWalks(4, g, u, v, 3));
  });
});

describe('sandbox', () => {
  it('shows 2E and an even number of odd vertices; the break makes the count impossible', () => {
    const f = sandboxRun({}, none);
    expect(f.map((x) => x.id)).toEqual(['graph', 'sum', 'odd']);
    expect(f[1].state.sum).toBe(10);
    expect(f[2].state.odd).toEqual([2, 4]);
    const b = sandboxRun({}, new Set(['one-end']));
    expect(b[1].state.sum).toBe(5);
    expect(b[2].state.odd.length % 2).toBe(1);
    expect(b[2].stop).toBeDefined();
  });
  it('colours components and finds a path from A to F in the parts view', () => {
    const f = sandboxRun({ view: 'parts' }, none);
    expect(f[0].state.parts).toHaveLength(2);
    expect(last(f).state.path).toBeNull();
    const g = sandboxRun({ view: 'parts', g: bitsOf([[0, 1], [1, 2], [0, 2], [3, 4], [4, 5], [2, 3]]) }, none);
    expect(last(g).state.path).toEqual([0, 2, 3, 4, 5]);
  });
  it('asks only from the second added edge on', () => {
    const a = ask(sandboxScene, 'sum-step');
    const c = { kind: 'param', id: 'g', value: START.degrees };
    expect(a.trigger(c, { view: 'degrees', moves: 1, op: 'add' })).toBe(false);
    expect(a.trigger(c, { view: 'degrees', moves: 2, op: 'add' })).toBe(true);
    expect(a.resolve(sandboxRun({ g: '111111111111111' }, none) as never, {} as never)).toBe('two');
  });
});

describe('Königsberg', () => {
  it('gets stuck with seven bridges from every land and four odd lands', () => {
    for (const start of ['0', '1', '2', '3']) {
      const f = kbRun({ start }, none);
      expect(last(f).state.all).toBe(false);
      expect(f.find((x) => x.id === 'end')!.stop).toBeDefined();
    }
    expect(degrees(4, kbRun({}, none)[0].state.edges)).toEqual([3, 3, 5, 3]);
    expect(last(kbRun({}, none)).state.crossed).toHaveLength(5);
  });
  it('crosses all eight bridges from the island or the east, and not from a bank', () => {
    expect(last(kbRun({ bridge: true, start: '2' }, none)).state.all).toBe(true);
    expect(last(kbRun({ bridge: true, start: '3' }, none)).state.all).toBe(true);
    expect(last(kbRun({ bridge: true, start: '0' }, none)).state.all).toBe(false);
    expect(last(kbRun({ bridge: true, start: '1' }, none)).state.all).toBe(false);
    expect(hasEulerPath(4, kbRun({ bridge: true }, none)[0].state.edges)).toBe(true);
  });
  it('the blind walk gets stuck from the island even with eight bridges', () => {
    expect(last(kbRun({ bridge: true, start: '2' }, new Set(['blind']))).state.all).toBe(false);
  });
  it('asks about the start only after the bridge is built', () => {
    const a = ask(kbScene, 'start');
    expect(a.trigger({ kind: 'param', id: 'start', value: '0' }, { bridge: false })).toBe(false);
    expect(a.trigger({ kind: 'param', id: 'start', value: '0' }, { bridge: true })).toBe(true);
    expect(a.resolve(kbRun({ bridge: true, start: '0' }, none) as never, {} as never)).toBe('no');
  });
  it('Fleury walks every Euler graph from an odd vertex', () => {
    const e: Edge[] = [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4], [4, 2], [1, 3]];
    expect(walk(5, e, 1).order).toHaveLength(e.length);
  });
});

describe('Kruskal', () => {
  it('skips one road, totals 14 and matches the optimum', () => {
    const f = krRun({}, none);
    const end = last(f).state;
    expect(end.total).toBe(14);
    expect(end.best).toBe(14);
    expect(end.steps.filter((s) => !s.taken)).toHaveLength(1);
    expect(end.taken).not.toContain(3);
  });
  it('takes road B–D below price 4 only', () => {
    for (let w = 1; w <= 9; w++) expect(last(krRun({ bd: w }, none)).state.taken.includes(3)).toBe(w < 4);
    for (let w = 1; w <= 9; w++) { const s = last(krRun({ bd: w }, none)).state; expect(s.total).toBe(s.best); }
  });
  it('the break leaves a village without cable', () => {
    const f = krRun({}, new Set(['nocycle']));
    expect(last(f).state.parts).toBe(2);
    expect(last(f).stop).toBeDefined();
  });
  it('asks from the second price change on', () => {
    const a = ask(krScene, 'bd');
    expect(a.trigger({ kind: 'param', id: 'bd', value: 3 }, { bd: 7 })).toBe(false);
    expect(a.trigger({ kind: 'param', id: 'bd', value: 5 }, { bd: 3 })).toBe(true);
  });
});

describe('exam timetable', () => {
  it('needs 4 days by number, 2 by rows, 3 with the extra student', () => {
    expect(last(colRun({ order: 'numbers' }, none)).state.days).toBe(4);
    expect(last(colRun({ order: 'rows' }, none)).state.days).toBe(2);
    const x = last(colRun({ order: 'rows', extra: true }, none)).state;
    expect(x.days).toBe(3);
    expect(x.best).toBe(3);
    expect(x.cycle!.length % 2).toBe(1);
    expect(last(colRun({ order: 'rows' }, none)).state.best).toBe(2);
  });
  it('the break puts linked exams on one day', () => {
    const f = colRun({ order: 'numbers' }, new Set(['prev']));
    expect(last(f).state.bad.length).toBeGreaterThan(0);
    expect(last(f).stop).toBeDefined();
  });
  it('asks about the extra student only after the order was changed', () => {
    const a = ask(colScene, 'extra');
    expect(a.trigger({ kind: 'param', id: 'extra', value: true }, { order: 'numbers' })).toBe(false);
    expect(a.trigger({ kind: 'param', id: 'extra', value: true }, { order: 'rows' })).toBe(true);
    expect(a.resolve(colRun({ order: 'rows', extra: true }, none) as never, {} as never)).toBe('3');
  });
});

describe('Gale–Shapley', () => {
  it('ends stable; the first-come break leaves a blocking pair', () => {
    const f = gsRun({}, none);
    expect(last(f).state.blocking).toEqual([]);
    expect(f.length).toBeGreaterThanOrEqual(5);
    const b = gsRun({}, new Set(['first']));
    expect(last(b).state.blocking.length).toBeGreaterThan(0);
  });
  it('of the four neighbour swaps exactly one is stable, on both sides', () => {
    for (const who of ['grads', 'hospitals']) {
      const stable = [1, 2, 3, 4].filter((sw) => last(gsRun({ who, sw }, none)).state.blocking.length === 0);
      expect(stable, who).toHaveLength(1);
    }
    expect(last(gsRun({ sw: 2 }, none)).state.blocking.length).toBeGreaterThan(0);
  });
  it('asks from the second improvement on', () => {
    const a = ask(gsScene, 'improve');
    expect(a.trigger({ kind: 'action', id: 'improve' }, { sw: 1 })).toBe(false);
    expect(a.trigger({ kind: 'action', id: 'improve' }, { sw: 2 })).toBe(true);
  });
});

describe('untangle', () => {
  it('the cube starts tangled and untangles; K₅ and K₃,₃ never reach zero', () => {
    expect(unRun({}, none)[0].state.cross.length).toBeGreaterThan(0);
    expect(unRun({ perm: '01234567' }, none)[0].state.cross).toEqual([]);
    const perms = (n: number): number[][] => (n === 0 ? [[]] : perms(n - 1).flatMap((p) => Array.from({ length: n }, (_, k) => [...p.slice(0, k), n - 1, ...p.slice(k)])));
    for (const kind of ['k5', 'k33'] as const) {
      const g = GRAPHS[kind];
      const counts = perms(g.start.length).map((p) => crossings(g.edges, p.map((k) => g.slots[k])).length);
      expect(Math.min(...counts), kind).toBe(1);
    }
    expect(unRun({ graph: 'k33' }, none)[0].state.cross.length).toBe(3);
  });
  it('the hint swaps reach zero on the cube', () => {
    let p: Record<string, string | number> = {};
    for (let k = 0; k < 6; k++) p = { perm: bestSwap(p).join('') };
    expect(unRun(p, none)[0].state.cross).toEqual([]);
  });
  it('the weak check stops on K₃,₃; the question comes from the second swap', () => {
    expect(last(unRun({ graph: 'k33' }, new Set(['weak']))).stop).toBeDefined();
    const a = ask(unScene, 'planar');
    expect(a.trigger({ kind: 'param', id: 'perm', value: '10234567' }, { swaps: 1 })).toBe(false);
    expect(a.trigger({ kind: 'param', id: 'perm', value: '10234567' }, { swaps: 2 })).toBe(true);
  });
});

describe('concept graph', () => {
  it('is the graph of the lessons of modules 0–4', () => {
    const mod = new Map(CSMATH_CONCEPTS.map((c) => [c.id, moduleOfLesson(c.introducedIn)]));
    const ids = CSMATH_CONCEPTS.filter((c) => (mod.get(c.id) ?? 99) <= 4).map((c) => c.id.slice(7));
    expect(PART1.map((c) => c[0])).toEqual(ids);
    const at = new Map(ids.map((x, i) => [`csmath.${x}`, i]));
    const edges = new Set<string>();
    for (const l of [...M00_LESSONS, ...M01_LESSONS, ...M02_LESSONS, ...M03_LESSONS, ...M04_LESSONS]) {
      for (const x of l.introduces ?? []) for (const y of l.uses ?? []) if (at.has(y) && at.has(x)) edges.add(`${at.get(y)}-${at.get(x)}`);
    }
    expect(new Set(PART1_EDGES.map(([a, b]) => `${a}-${b}`))).toEqual(edges);
    for (const c of PART1) expect(CSMATH_CONCEPTS.find((x) => x.id === `csmath.${c[0]}`)!.term.ru).toBe(c[1]);
  });
  it('sorts into a topological order; the course order is one too; the break stops on a cycle', () => {
    const f = cgRun({}, none);
    const s = last(f).state;
    expect(s.rest).toEqual([]);
    expect(isTopoOrder(s.ids.length, s.edges, s.layers.flat())).toBe(true);
    expect(isTopoOrder(PART1.length, PART1_EDGES, PART1.map((_, i) => i))).toBe(true);
    const b = last(cgRun({}, new Set(['loop']))).state;
    expect(b.rest.length).toBeGreaterThan(0);
    expect(b.cycle.length).toBeGreaterThan(1);
    const m1 = last(cgRun({ scope: 'm1' }, none)).state;
    expect(m1.ids).toHaveLength(13);
    expect(last(cgRun({ scope: 'm1' }, new Set(['loop']))).state.rest.length).toBeGreaterThan(0);
    expect(ask(cgScene, 'loop').trigger({ kind: 'break', id: 'loop', on: true }, {})).toBe(true);
  });
});
