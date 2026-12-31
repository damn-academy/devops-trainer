// The bar-and-hinge solver (port of Origami Simulator), non-flat shaping and
// modular assembly maps: a hinge reaches its target with valleys rising
// towards the viewer, crease patterns fold without stretching, step keyframes
// start and end in the kernel's states within the time budget, shaping
// leaves the flat state, and assembly maps are collision-free and colourable.

import { describe, expect, it } from 'vitest';
import { Sim } from '../src/engine/fold/solver/core';
import { foldedPose, GAP, stateMesh } from '../src/engine/fold/solver/mesh';
import { collisions } from '../src/engine/fold/collide';
import { keyframes, layerCheck, cpGraph, solvePose } from '../src/engine/fold/solver';
import { shapePose } from '../src/engine/fold/ops/shape';
import { applyOp } from '../src/engine/fold/ops/apply';
import { collapse, foldUnfold, turnOver, valley } from '../src/engine/fold/ops';
import { O2 } from '../src/engine/fold/axioms';
import { L, P } from '../src/engine/fold/refs';
import { initialState } from '../src/engine/fold/state';
import type { FlatState, Op, OpPlan } from '../src/engine/fold/types';
import {
  ASSEMBLIES,
  POLYHEDRA,
  assemblyMap,
  assemblySteps,
  checkColouring,
  compound,
  dihedrals,
  edgesOf,
  findColouring,
  unitCollisions,
} from '../src/engine/fold/polyhedra';
import { centreVertex, scoreCurve, twistCp, vertexReadout } from '../src/engine/fold/widgets/sim';

const paper = { shape: 'square' as const, sizeCm: [15, 15] as [number, number], front: 'paper.red', back: 'paper.white' };

function fold(ops: Op[]): { states: FlatState[]; plans: OpPlan[] } {
  let s = initialState(paper);
  const states = [s];
  const plans: OpPlan[] = [];
  ops.forEach((op, i) => {
    const r = applyOp(s, op, i);
    s = r.state;
    states.push(s);
    plans.push(r.plan);
  });
  return { states, plans };
}

const PRELIMINARY: Op[] = [
  foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mv' }),
  foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl'), name: 'mh' }),
  turnOver(),
  foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'da' }),
  foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), name: 'db' }),
  turnOver(),
  collapse({ creases: [{ line: L.crease('mv') }, { line: L.crease('mh') }, { line: L.crease('da') }] }),
];

describe('bar-and-hinge core', () => {
  const rest = new Float64Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0]);
  const tris = new Uint32Array([0, 1, 2, 0, 2, 3]);

  it('drives a hinge to its target; a valley (negative angle) lifts the paper towards the viewer', () => {
    for (const target of [-Math.PI / 2, Math.PI / 2, -0.95 * Math.PI]) {
      const s = new Sim({ rest, tris, hinges: [{ a: 0, b: 2, target, kind: 'crease' }], fixed: [0, 1, 2] });
      s.run(20000, 1e-5);
      expect(s.angleOf(0)).toBeCloseTo(target, 2);
      expect(Math.sign(s.pos[11])).toBe(target < 0 ? 1 : -1);
      expect(s.strain()).toBeLessThan(1e-3);
    }
  });
});

describe('solvePose', () => {
  it('folds a single valley across the sheet to the asked share of its angle without stretching', () => {
    const pose = solvePose({ vertices: [[0.5, 0], [0.5, 1]], creases: [[0, 1, 'V']] }, { percent: 0.5 });
    expect(pose.strain).toBeLessThan(0.01);
    expect(pose.angleError).toBeLessThan(0.05);
    const zs = Array.from({ length: pose.vertexCount }, (_, i) => pose.positions[3 * i + 2]);
    // Both halves turn by 45° about the crease, so the far edges stand sin 45° × 0.5 above it.
    expect(Math.max(...zs) - Math.min(...zs)).toBeCloseTo(0.5 * Math.SQRT1_2, 1);
  });

  it('folds the preliminary base crease pattern from flat close to its folded shape', () => {
    const { states } = fold(PRELIMINARY);
    const pose = solvePose(states[7], { percent: 0.9 });
    expect(pose.strain).toBeLessThan(0.01);
    expect(pose.angleError).toBeLessThan(0.15);
  });

  it('reads crease patterns given as data and checks their layer order', () => {
    const g = cpGraph({ vertices: [[0.5, 0], [0.5, 1], [0, 0.5], [1, 0.5]], creases: [[0, 1, 'V'], [2, 3, 'M']] });
    expect(g.FV.length).toBe(4);
    expect(layerCheck(g).ok).toBe(false); // two mountains or two valleys are missing: Maekawa fails
    const ok = cpGraph({ vertices: [[0.5, 0], [0.5, 1], [0, 0.5], [0.5, 0.5]], creases: [[0, 1, 'V'], [2, 3, 'M']] });
    expect(ok.FV.length).toBe(3);
  });
});

describe('keyframes of a step', () => {
  it('start in the state before, end in the state after, and run within the budget', () => {
    const { states, plans } = fold(PRELIMINARY);
    const t0 = performance.now();
    const anim = keyframes(states[6], states[7], plans[6].anim, 16);
    expect(performance.now() - t0).toBeLessThan(1500);
    expect(anim.frames.length).toBe(17);
    const mesh = stateMesh(states[7]);
    const start = foldedPose(states[6], mesh);
    const end = foldedPose(states[7], mesh);
    for (let i = 0; i < start.length; i++) {
      expect(anim.frames[0][i]).toBeCloseTo(start[i], 4);
      expect(anim.frames[16][i]).toBeCloseTo(end[i], 4);
    }
    // In the middle the collapse stands up out of the plane.
    const mid = anim.frames[8];
    let zmax = 0;
    for (let i = 2; i < mid.length; i += 3) zmax = Math.max(zmax, Math.abs(mid[i]));
    expect(zmax).toBeGreaterThan(0.1);
    expect(anim.at(0.5).length).toBe(mid.length);
  });

  it('a fold-and-unfold goes to its precrease and back', () => {
    const { states } = fold(PRELIMINARY.slice(0, 1));
    const anim = keyframes(states[0], states[1], { kind: 'solver', back: true }, 16);
    const zmax = (f: Float32Array) => Math.max(...Array.from({ length: f.length / 3 }, (_, i) => Math.abs(f[3 * i + 2])));
    expect(zmax(anim.frames[4])).toBeGreaterThan(0.3);
    expect(zmax(anim.frames[16])).toBeLessThan(0.01);
  });
});

describe('shaping', () => {
  it('bends the flat sheet along a line and folds a pattern with sim', () => {
    const s = initialState(paper);
    const bent = shapePose(s, [{ kind: 'bend', line: L.diag('a'), angle: 90 }]);
    let zmax = 0;
    for (let i = 2; i < bent.positions.length; i += 3) zmax = Math.max(zmax, bent.positions[i]);
    expect(zmax).toBeGreaterThan(0.2);
    expect(bent.strain).toBeLessThan(0.01);
    const { states } = fold(PRELIMINARY.slice(0, 2));
    const simmed = shapePose(states[2], [{ kind: 'sim', creases: 'all', percent: 0.4 }]);
    expect(simmed.steps).toBeGreaterThan(0);
  });

  it('keeps a stack of layers apart in its pose and when it is bent (P3: masu, wallet)', () => {
    // A blintz folded in half: corners tucked between layers of the stack.
    const c = P.center();
    const { states } = fold([
      valley({ line: O2(P.corner('bl'), c), moving: P.corner('bl') }),
      valley({ line: O2(P.corner('br'), c), moving: P.corner('br') }),
      valley({ line: O2(P.corner('tr'), c), moving: P.corner('tr') }),
      valley({ line: O2(P.corner('tl'), c), moving: P.corner('tl') }),
      valley({ line: L.through(P.mid('left'), P.mid('right')), moving: P.mid('top'), layers: 'all' }),
    ]);
    const s = states[states.length - 1];
    const asPose = (p: ReturnType<typeof shapePose>) => {
      const ids = new Map<string, number>();
      return {
        pos: Array.from({ length: p.positions.length / 3 }, (_, i) => [p.positions[3 * i], p.positions[3 * i + 1], p.positions[3 * i + 2]] as [number, number, number]),
        tris: Array.from({ length: p.tris.length / 3 }, (_, t) => [p.tris[3 * t], p.tris[3 * t + 1], p.tris[3 * t + 2]] as [number, number, number]),
        face: Array.from(p.faceOf),
        paper: p.paper.map((q) => {
          const k = `${Math.round(q[0] * 1e7)},${Math.round(q[1] * 1e7)}`;
          if (!ids.has(k)) ids.set(k, ids.size);
          return ids.get(k)!;
        }),
      };
    };
    // Folds no shaping changes keep their angle: the stack stays as it lay.
    expect(collisions(asPose(shapePose(s, [])), undefined, 1, 3 * GAP)).toHaveLength(0);
    for (const angle of [20, 60]) {
      const bent = shapePose(s, [{ kind: 'bend', line: L.through(P.now(0.5, 0), P.now(0.5, 1)), angle }]);
      expect(bent.angleError).toBeLessThan(0.1);
      expect(collisions(asPose(bent), undefined, 1, 3 * GAP)).toHaveLength(0);
    }
  });

  it('opens a flat fold with inflate', () => {
    const { states } = fold([valley({ line: L.diag('a'), moving: P.corner('br') })]);
    const pose = shapePose(states[1], [{ kind: 'inflate' }]);
    let zmax = 0;
    for (let i = 2; i < pose.positions.length; i += 3) zmax = Math.max(zmax, Math.abs(pose.positions[i]));
    expect(zmax).toBeGreaterThan(0.1);
  });
});

describe('polyhedra and assemblies', () => {
  it('builds the named polyhedra with the right counts', () => {
    const counts: Record<string, [number, number, number]> = {
      tetrahedron: [4, 6, 4],
      cube: [8, 12, 6],
      octahedron: [6, 12, 8],
      icosahedron: [12, 30, 20],
      dodecahedron: [20, 30, 12],
      'pentakis-dodecahedron': [32, 90, 60],
    };
    for (const [n, [v, e, f]] of Object.entries(counts)) {
      const p = POLYHEDRA[n]();
      expect([p.vertices.length, edgesOf(p).length, p.faces.length]).toEqual([v, e, f]);
    }
    const d = dihedrals(POLYHEDRA.cube());
    for (const a of d.values()) expect(a).toBeCloseTo(Math.PI / 2, 6);
  });

  it('assembles every named Sonobe and kusudama map without collisions and colours it', () => {
    for (const [name, a] of Object.entries(ASSEMBLIES)) {
      const map = assemblyMap({ polyhedron: name });
      expect(map.slots.length).toBe(a.units);
      expect(unitCollisions(map)).toEqual([]);
      expect(assemblySteps(map).length).toBe(a.units);
      const rule = a.scheme === 'edge' ? 'three-colour' : a.scheme === 'sonobe-cube' ? 'faces-distinct' : 'neighbours-distinct';
      const col = findColouring(map, rule, 3);
      expect(col).not.toBeNull();
      expect(checkColouring(map, col!, rule).ok).toBe(true);
    }
  });

  it('catches a colouring that breaks the rule', () => {
    const map = assemblyMap({ polyhedron: 'sonobe-12' });
    const r = checkColouring(map, map.slots.map(() => 0), 'faces-distinct');
    expect(r.ok).toBe(false);
    expect(r.clashes.length).toBeGreaterThan(0);
  });

  it('accepts a polyhedron object, face-clip and card compounds', () => {
    const fc = assemblyMap({ polyhedron: { name: 'box', vertices: POLYHEDRA.cube().vertices, faces: POLYHEDRA.cube().faces }, scheme: 'face-clip' });
    expect(fc.slots.filter((s) => s.role === 'face').length).toBe(6);
    expect(fc.slots.filter((s) => s.role === 'clip').length).toBe(12);
    const two = compound({ parts: [{ polyhedron: 'cube', offset: [0, 0, 0] }, { polyhedron: 'cube', offset: [1, 0, 0] }] });
    expect(two.faces.length).toBe(10);
    const cards = assemblyMap({ polyhedron: 'cube', scheme: 'card-cube', cells: [[0, 0, 0], [1, 0, 0]] });
    expect(cards.slots.filter((s) => s.role === 'cube').length).toBe(12);
    // One joint strip per plane where both cubes of a seam have outer faces: 4 on a pair.
    expect(cards.slots.filter((s) => s.role === 'joint').length).toBe(4);
    expect(cards.slots.filter((s) => s.role === 'cover').length).toBe(0);
  });

  it('places card-compound joints per coplanar pair of outer faces and covers on outer faces (R-P4-8)', () => {
    const count = (cells: [number, number, number][], covered = false) => {
      const m = assemblyMap({ polyhedron: 'cube', scheme: 'card-cube', cells, covered });
      const by = (r: string) => m.slots.filter((s) => s.role === r).length;
      return { cube: by('cube'), joint: by('joint'), cover: by('cover') };
    };
    expect(count([[0, 0, 0]], true)).toEqual({ cube: 6, joint: 0, cover: 6 });
    expect(count([[0, 0, 0], [1, 0, 0]], true)).toEqual({ cube: 12, joint: 4, cover: 10 });
    // A corner of three cubes: the seams' strips stop where the third cube covers a plane.
    expect(count([[0, 0, 0], [1, 0, 0], [0, 1, 0]])).toEqual({ cube: 18, joint: 6, cover: 0 });
    // Level-1 Menger sponge: 20 cubes, 24 seams, 48 strips, 72 outer faces.
    const menger: [number, number, number][] = [];
    for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) for (let z = 0; z < 3; z++) if ([x, y, z].filter((v) => v === 1).length < 2) menger.push([x, y, z]);
    expect(count(menger, true)).toEqual({ cube: 120, joint: 48, cover: 72 });
  });
});

describe('fold.sim helpers', () => {
  it('generates twists that satisfy Maekawa and Kawasaki at the polygon corners', () => {
    for (const [n, a] of [[4, 20], [3, 10], [6, 15]] as [number, number][]) {
      const cp = twistCp(n, a);
      const r = vertexReadout(cp, 0);
      expect(r.maekawa).toBe(true);
      expect(r.kawasaki).toBe(true);
    }
  });

  it('reads a single vertex and scores drawn curves', () => {
    const cp = { vertices: [[0.5, 0.5], [1, 0.5], [0.5, 1], [0, 0.5], [0.5, 0]] as [number, number][], creases: [[0, 1, 'M'], [0, 2, 'M'], [0, 3, 'M'], [0, 4, 'V']] as [number, number, 'M' | 'V'][] };
    expect(centreVertex(cp)).toBe(0);
    const r = vertexReadout(cp, 0);
    expect([r.m, r.v, r.maekawa, r.kawasaki]).toEqual([3, 1, true, true]);
    expect(scoreCurve([[0, 0.2], [0.3, 0.35], [0.6, 0.45], [1, 0.5]]).score).toBe(1);
    expect(scoreCurve([[0.3, 0.3], [0.5, 0.5]]).score).toBe(0);
  });
});
