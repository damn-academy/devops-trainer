// The bar-and-hinge solver (port of Origami Simulator), non-flat shaping and
// modular assembly maps: a hinge reaches its target with valleys rising
// towards the viewer, crease patterns fold without stretching, step keyframes
// start and end in the kernel's states within the time budget, shaping
// leaves the flat state, and assembly maps are collision-free and colourable.

import { describe, expect, it } from 'vitest';
import { Sim, weldMap } from '../src/engine/fold/solver/core';
import { foldedPose, GAP, stateMesh } from '../src/engine/fold/solver/mesh';
import { collisions } from '../src/engine/fold/collide';
import { keyframes, layerCheck, cpGraph, solvePose } from '../src/engine/fold/solver';
import { shapePose } from '../src/engine/fold/ops/shape';
import { applyOp } from '../src/engine/fold/ops/apply';
import { collapse, foldUnfold, tag, turnOver, valley } from '../src/engine/fold/ops';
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

  it('folds a crease to a set angle: a flat precrease either way, a folded crease part open (fold)', () => {
    const { states } = fold([foldUnfold({ line: L.diag('a'), moving: P.corner('br'), layers: 'all', name: 'd' })]);
    const flat = states[1];
    const zs = (p: ReturnType<typeof shapePose>) => {
      let lo = Infinity, hi = -Infinity;
      for (let i = 2; i < p.positions.length; i += 3) { lo = Math.min(lo, p.positions[i]); hi = Math.max(hi, p.positions[i]); }
      return [lo, hi];
    };
    // By tag and by paper segment the same hinges fold; valley and mountain go to opposite sides.
    const byTag = shapePose(flat, [{ kind: 'fold', crease: 'd', angle: 90 }]);
    const bySeg = shapePose(flat, [{ kind: 'fold', crease: { from: P.corner('bl'), to: P.corner('tr') }, angle: 90 }]);
    const mountain = shapePose(flat, [{ kind: 'fold', crease: 'd', angle: -90 }]);
    for (const p of [byTag, bySeg, mountain]) {
      expect(p.angleError).toBeLessThan(0.05);
      expect(p.strain).toBeLessThan(0.01);
    }
    // The signed dihedral between the halves, with normals taken on the paper's front side.
    const dihedral = (p: ReturnType<typeof shapePose>) => {
      const vtx = (q: [number, number]) => p.paper.findIndex((r) => Math.abs(r[0] - q[0]) < 1e-9 && Math.abs(r[1] - q[1]) < 1e-9);
      const at = (i: number) => [p.positions[3 * i], p.positions[3 * i + 1], p.positions[3 * i + 2]];
      const sub = (u: number[], v: number[]) => u.map((x, k) => x - v[k]);
      const cross = (u: number[], v: number[]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const dot = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
      const [bl, tr, br, tl] = ([[0, 0], [1, 1], [1, 0], [0, 1]] as [number, number][]).map((q) => at(vtx(q)));
      const e = sub(tr, bl);
      // Counter-clockwise in paper coordinates on both sides: bl → br → tr and bl → tr → tl.
      const n1 = cross(sub(br, bl), sub(tr, bl));
      const n2 = cross(sub(tr, bl), sub(tl, bl));
      return (Math.atan2(dot(cross(n1, n2), e) / Math.hypot(...e), dot(n1, n2)) * 180) / Math.PI;
    };
    expect(Math.abs(Math.abs(dihedral(byTag)) - 90)).toBeLessThan(3);
    expect(dihedral(bySeg)).toBeCloseTo(dihedral(byTag), 1);
    expect(Math.sign(dihedral(mountain))).toBe(-Math.sign(dihedral(byTag)));
    expect(Math.max(...zs(byTag).map(Math.abs))).toBeGreaterThan(0.2);
    // A folded crease keeps its direction: 90 opens the folded half to a right angle.
    const { states: f } = fold([valley({ line: L.diag('a'), moving: P.corner('br'), name: 'd' })]);
    const half = shapePose(f[1], [{ kind: 'fold', crease: 'd', angle: 90 }]);
    expect(half.angleError).toBeLessThan(0.05);
    // Positive is the crease pattern's valley: the folded crease bends the way its assignment says.
    const assigned = f[1].creases.find((c) => c.tag === 'd')!.as;
    expect(Math.sign(dihedral(half))).toBe(assigned === 'V' ? Math.sign(dihedral(byTag)) : -Math.sign(dihedral(byTag)));
    expect(Math.max(...zs(half).map(Math.abs))).toBeGreaterThan(0.2);
    expect(() => shapePose(flat, [{ kind: 'fold', crease: { from: P.paper(0, 0.3), to: P.paper(1, 0.3) }, angle: 90 }])).toThrow();
  });

  it('keeps the tag of a crease that a later fold creases again (R-P3C-3)', () => {
    // A precrease named 'pre', then a valley fold named 'wing' along the same line: the edge
    // carries both names, and a shaping by the older name still finds the crease.
    const { states: f } = fold([
      foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'pre' }),
      valley({ line: L.diag('a'), moving: P.corner('br'), name: 'wing' }),
    ]);
    const s = f[f.length - 1];
    const both = s.creases.filter((c) => c.tag === 'wing');
    expect(both.length).toBeGreaterThan(0);
    for (const c of both) expect(c.tags).toEqual(['pre']);
    const byOld = shapePose(s, [{ kind: 'fold', crease: 'pre', angle: 90 }]);
    const byNew = shapePose(s, [{ kind: 'fold', crease: 'wing', angle: 90 }]);
    expect(byOld.angleError).toBeLessThan(0.05);
    expect(Array.from(byOld.positions)).toEqual(Array.from(byNew.positions));
  });

  it('folds a precrease through a two-layer stack together with sense viewer', () => {
    // A book fold, then a precrease through both layers: the layers face opposite ways,
    // so the crease-pattern sense would fold them apart, and the viewer's sense folds them together.
    const { states } = fold([
      valley({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl') }),
      foldUnfold({ line: L.through(P.paper(0.5, 0.5), P.paper(1, 0.5)), moving: P.corner('br'), layers: 'all', name: 'h' }),
    ]);
    const s = states[2];
    const asPose = (p: ReturnType<typeof shapePose>) => ({
      pos: Array.from({ length: p.positions.length / 3 }, (_, i) => [p.positions[3 * i], p.positions[3 * i + 1], p.positions[3 * i + 2]] as [number, number, number]),
      tris: Array.from({ length: p.tris.length / 3 }, (_, t) => [p.tris[3 * t], p.tris[3 * t + 1], p.tris[3 * t + 2]] as [number, number, number]),
      face: Array.from(p.faceOf),
      paper: p.paper.map((_, i) => i),
    });
    const together = shapePose(s, [{ kind: 'fold', crease: 'h', angle: 80, sense: 'viewer' }]);
    expect(together.angleError).toBeLessThan(0.05);
    expect(collisions(asPose(together), undefined, 1, 3 * GAP)).toHaveLength(0);
    const apart = shapePose(s, [{ kind: 'fold', crease: 'h', angle: 80 }]);
    expect(apart.angleError > 0.3 || collisions(asPose(apart), undefined, 1, 3 * GAP).length > 0).toBe(true);
  });

  it('bends only the faces of a region or flap (bend with region)', () => {
    // The sheet is creased down the middle, so its left half is a face of its own.
    const { states } = fold([
      foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), layers: 'all' }),
      tag('left', { region: [[0, 0], [0.5, 0], [0.5, 1], [0, 1]] }),
    ]);
    const s = states[2];
    const bent = shapePose(s, [{ kind: 'bend', line: L.through(P.paper(0, 0.5), P.paper(1, 0.5)), angle: 30, region: 'left' }]);
    const added = bent.state.EV.filter(([a, b]) => Math.abs(bent.state.V[a][1] - 0.5) < 1e-9 && Math.abs(bent.state.V[b][1] - 0.5) < 1e-9);
    expect(added.length).toBeGreaterThan(0);
    for (const [a, b] of added) expect(Math.max(bent.state.V[a][0], bent.state.V[b][0])).toBeLessThanOrEqual(0.5 + 1e-9);
  });

  it('stands a shaped model on a face (stand)', () => {
    const { states } = fold([foldUnfold({ line: L.diag('a'), moving: P.corner('br'), layers: 'all', name: 'd' })]);
    const at = P.paper(0.2, 0.8);
    const stood = shapePose(states[1], [{ kind: 'fold', crease: 'd', angle: 90 }, { kind: 'stand', at }]);
    // The half with the corner tl lies on the ground, the other half rises above it.
    let zmin = Infinity, zmax = -Infinity;
    for (let i = 0; i < stood.paper.length; i++) {
      const z = stood.positions[3 * i + 2];
      zmin = Math.min(zmin, z);
      zmax = Math.max(zmax, z);
      // The tl half of the diagonal bl–tr is the triangle y ≥ x.
      if (stood.paper[i][1] > stood.paper[i][0] - 1e-6) expect(Math.abs(z)).toBeLessThan(0.01);
    }
    expect(zmin).toBeGreaterThan(-0.01);
    expect(zmax).toBeGreaterThan(0.2);
  });

  it('stands a shaped model on three paper points or with a segment upright (stand on, stand up; R-B3D-1)', () => {
    const { states } = fold([foldUnfold({ line: L.diag('a'), moving: P.corner('br'), layers: 'all', name: 'd' })]);
    const corner = (pose: ReturnType<typeof shapePose>, x: number, y: number) => {
      const i = pose.paper.findIndex((p) => Math.abs(p[0] - x) < 1e-9 && Math.abs(p[1] - y) < 1e-9);
      return [pose.positions[3 * i], pose.positions[3 * i + 1], pose.positions[3 * i + 2]];
    };
    const zs = (pose: ReturnType<typeof shapePose>) => Array.from({ length: pose.paper.length }, (_, i) => pose.positions[3 * i + 2]);
    // A tent: the two halves stand at 90° on their tips tl and br and on the hinge end bl.
    const tent = shapePose(states[1], [{ kind: 'fold', crease: 'd', angle: 90 }, { kind: 'stand', on: [P.corner('tl'), P.corner('br'), P.corner('bl')] }]);
    for (const [x, y] of [[0, 1], [1, 0], [0, 0]]) expect(Math.abs(corner(tent, x, y)[2])).toBeLessThan(1e-6);
    expect(Math.min(...zs(tent))).toBeGreaterThan(-1e-6);
    expect(corner(tent, 1, 1)[2]).toBeGreaterThan(0.3);
    // The hinge upright: bl at the bottom on the ground, tr straight above it.
    const up = shapePose(states[1], [{ kind: 'fold', crease: 'd', angle: 90 }, { kind: 'stand', up: { from: P.corner('bl'), to: P.corner('tr') } }]);
    const [b, t] = [corner(up, 0, 0), corner(up, 1, 1)];
    expect(Math.hypot(t[0] - b[0], t[1] - b[1])).toBeLessThan(1e-6);
    expect(t[2] - b[2]).toBeCloseTo(Math.SQRT2, 3);
    expect(Math.min(...zs(up))).toBeCloseTo(0, 9);
    expect(() => shapePose(states[1], [{ kind: 'stand', on: [P.corner('tl'), P.corner('tl'), P.corner('bl')] }])).toThrow(/do not fix a direction/);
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

describe('shaping keeps folded layers on their side', () => {
  it('raises the deep masu with every wall coloured outside (R-B3D-2)', async () => {
    const { timeline } = await import('../src/engine/fold/seq');
    const { masuDeep } = await import('../src/blocks/origami/models/boxes/masu-deep');
    const end = timeline(masuDeep).final;
    const p = shapePose(end, masuDeep.final!.shaping as Parameters<typeof shapePose>[1]);
    const n = p.positions.length / 3;
    const c = [0, 1, 2].map((k) => {
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) { lo = Math.min(lo, p.positions[3 * i + k]); hi = Math.max(hi, p.positions[3 * i + k]); }
      return (lo + hi) / 2;
    });
    // For each wall (by its outward direction), the outermost triangle's outer side.
    const outer = new Map<number, { off: number; start: boolean }>();
    for (let t = 0; t < p.tris.length / 3; t++) {
      const v = [0, 1, 2].map((k) => { const i = 3 * p.tris[3 * t + k]; return [p.positions[i], p.positions[i + 1], p.positions[i + 2]]; });
      const e1 = v[1].map((x, k) => x - v[0][k]), e2 = v[2].map((x, k) => x - v[0][k]);
      const nrm = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const len = Math.hypot(...nrm);
      if (len < 1e-9 || Math.abs(nrm[2] / len) > 0.3) continue;
      const g = [0, 1, 2].map((k) => (v[0][k] + v[1][k] + v[2][k]) / 3 - c[k]);
      const dot = (nrm[0] * g[0] + nrm[1] * g[1] + nrm[2] * g[2]) / len;
      const off = Math.abs(dot);
      const out = dot > 0 ? nrm.map((x) => x / len) : nrm.map((x) => -x / len);
      const dir = Math.round(Math.atan2(out[1], out[0]) / (Math.PI / 2)) & 3;
      // The triangle's counter-clockwise side (in paper coordinates) shows the starting side.
      const Q = [0, 1, 2].map((k) => p.paper[p.tris[3 * t + k]]);
      const paperCcw = (Q[1][0] - Q[0][0]) * (Q[2][1] - Q[0][1]) - (Q[1][1] - Q[0][1]) * (Q[2][0] - Q[0][0]) > 0;
      const startOut = paperCcw === dot > 0;
      const cur = outer.get(dir);
      if (!cur || off > cur.off) outer.set(dir, { off, start: startOut });
    }
    expect(outer.size).toBe(4);
    // The white side faced up at step 0 and ends inside the box, so every wall shows the other side outside.
    const sides = [...outer.values()].map((o) => o.start);
    expect(new Set(sides).size).toBe(1);
  });
});

describe('shaping places the sheets of a multi-sheet model', () => {
  it('slides the drawer into its sleeve and keeps the drawer where it stood', async () => {
    const { timeline } = await import('../src/engine/fold/seq');
    const { drawerBox } = await import('../src/blocks/origami/models/boxes/drawer-box');
    const end = timeline(drawerBox).final;
    const shaping = drawerBox.final!.shaping as Parameters<typeof shapePose>[1];
    const box = (p: ReturnType<typeof shapePose>, k: number) => {
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < p.paper.length; i++) {
        if ((p.paper[i][0] > 1.5 ? 1 : 0) !== k) continue;
        for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], p.positions[3 * i + a]); hi[a] = Math.max(hi[a], p.positions[3 * i + a]); }
      }
      return { lo, hi };
    };
    const placed = shapePose(end, shaping);
    const unplaced = shapePose(end, shaping.filter((x) => x.kind !== 'place'));
    const drawer = box(placed, 0), sleeve = box(placed, 1);
    // The drawer does not move: only the sheet `place` names does.
    expect(box(unplaced, 0)).toEqual(drawer);
    // Without the placement the sleeve stands apart; with it the sleeve wraps the drawer's
    // cross-section and leaves the drawer half pulled out.
    expect(box(unplaced, 1).lo[1]).toBeGreaterThan(drawer.hi[1]);
    expect(sleeve.lo[1]).toBeLessThan(drawer.lo[1]);
    expect(sleeve.hi[1]).toBeGreaterThan(drawer.hi[1]);
    expect(sleeve.lo[2]).toBeLessThan(drawer.lo[2] + 1e-6);
    expect(sleeve.hi[2]).toBeGreaterThan(drawer.hi[2]);
    expect(sleeve.lo[0]).toBeGreaterThan(drawer.lo[0] + 0.2);
    expect(sleeve.lo[0]).toBeLessThan(drawer.hi[0]);
  });
});

describe('shaping on a sheet with slits', () => {
  // The strip a slit cuts away is a thousandth of the sheet wide: its sides leave edges a few
  // ten-thousandths long and sliver triangles. The solve welds them, so a pose that changes no
  // fold stays where the flat state put it (before the weld the strain reached 40 and the angle
  // error 63 radians on this model).
  it('keeps the connected cranes of Imoseyama together when no fold changes', async () => {
    const { imoseyama } = await import('../src/blocks/origami/models/traditional/imoseyama');
    const { timeline } = await import('../src/engine/fold/seq');
    const s = timeline(imoseyama).final;
    expect(s.removed?.length).toBeGreaterThan(0);
    const tagged: FlatState = { ...s, tags: { ...s.tags, R: { kind: 'region', polys: [[[0.5, 0], [1, 0], [1, 0.5], [0.5, 0.5]]] } } };
    const pose = shapePose(tagged, [{ kind: 'spread', region: 'R', angle: 0 }]);
    expect(pose.strain).toBeLessThan(0.1);
    expect(pose.angleError).toBeLessThan(1.5);
  });

  it('welds the vertices on the sides of a slit and leaves the rest of the sheet alone', () => {
    // Two triangles side by side; vertices 1 and 2 are 0.0004 apart on a slit's side.
    const rest = Float64Array.from([0, 0, 0, 0.5, 0, 0, 0.5, 0.0004, 0, 0, 0.5, 0, 0.5004, 0.5, 0]);
    const tris = Uint32Array.from([0, 1, 3, 1, 2, 3, 2, 4, 3]);
    expect(Array.from(weldMap(rest, tris, 1.5e-3))).toEqual([0, 1, 2, 3, 4]);
    expect(Array.from(weldMap(rest, tris, 1.5e-3, [0, 1, 1, 0, 0]))).toEqual([0, 1, 1, 3, 4]);
  });
});

describe('shaping puff', () => {
  // inflate and bend run the bar-and-hinge solve, which unwinds a wrapped stack (R-NYF-3); puff
  // swells the stack in place and dents the sides of its outline.
  it('swells the wrapped pentagon of the lucky star into a five-pointed star without moving its layers', async () => {
    const { starLucky } = await import('../src/blocks/origami/models/new-year/star-lucky');
    const { timeline } = await import('../src/engine/fold/seq');
    const s = timeline(starLucky).final;
    const pose = shapePose(s, starLucky.final!.shaping!);
    expect(pose.state).toBe(s);
    const P = pose.positions;
    let zlo = Infinity, zhi = -Infinity, xlo = Infinity, xhi = -Infinity;
    for (let i = 0; i < P.length; i += 3) {
      expect(Number.isFinite(P[i] + P[i + 1] + P[i + 2])).toBe(true);
      zlo = Math.min(zlo, P[i + 2]); zhi = Math.max(zhi, P[i + 2]);
      xlo = Math.min(xlo, P[i]); xhi = Math.max(xhi, P[i]);
    }
    // Puffy: the star is at least a third as thick as it is wide.
    expect((zhi - zlo) / (xhi - xlo)).toBeGreaterThan(0.33);
    // A corner of the pentagon stays where it was (the dent moves only the middles of the sides;
    // it is drawn on the lattice of the swelling, so a corner between lattice points moves a little).
    const { faceAffines } = await import('../src/engine/fold/state');
    const { applyA } = await import('../src/engine/fold/geom');
    let cx = 0, cy = 0;
    for (const q of s.Vf) { cx += q[0] / s.Vf.length; cy += q[1] / s.Vf.length; }
    const corner = s.Vf.reduce((a, q) => (Math.hypot(q[0] - cx, q[1] - cy) > Math.hypot(a[0] - cx, a[1] - cy) ? q : a));
    const far = Math.hypot(corner[0] - cx, corner[1] - cy);
    const A = faceAffines(s);
    let checked = 0;
    for (let t = 0; t < pose.faceOf.length; t++)
      for (let k = 0; k < 3; k++) {
        const v = pose.tris[3 * t + k];
        const q = applyA(A[pose.faceOf[t]], pose.paper[v]);
        if (Math.hypot(q[0] - corner[0], q[1] - corner[1]) > 1e-7) continue;
        checked++;
        expect(Math.hypot(P[3 * v] - corner[0], P[3 * v + 1] - corner[1])).toBeLessThan(0.06 * far);
      }
    expect(checked).toBeGreaterThan(0);
  });

  it('keeps the outer layers of an inflated waterbomb outside (R-P3C-2)', async () => {
    const { waterbomb } = await import('../src/blocks/origami/models/traditional/waterbomb');
    const { timeline } = await import('../src/engine/fold/seq');
    const { shapedFrame } = await import('../src/engine/fold/solver/player');
    const { facesAt } = await import('../src/engine/fold/state');
    const s = timeline(waterbomb).final;
    const pose = shapePose(s, waterbomb.final!.shaping!);
    const layer = shapedFrame(pose).layers[0];
    // Sample the inner two thirds of the outline (the hexagon about (0.5, 0.25)): over each point
    // the top face of the flat stack stays above every other face and the bottom face below, so
    // no inner layer shows through the outside of the balloon.
    let points = 0, crossed = 0, lift = 0;
    for (let i = 1; i < 30; i++)
      for (let j = 1; j < 30; j++) {
        const q: [number, number] = [0.5 + (i / 30 - 0.5) * 0.25 * 0.67 * 2, 0.25 + (j / 30 - 0.5) * 0.5 * 0.67];
        const fs = facesAt(s, q);
        if (fs.length < 2) continue;
        points++;
        const z = fs.map((f) => layer.point(f, q)[2]);
        lift = Math.max(lift, z[0] - z[z.length - 1]);
        if (Math.max(...z) > z[0] + 1e-4 || Math.min(...z) < z[z.length - 1] - 1e-4) crossed++;
      }
    expect(points).toBeGreaterThan(300);
    // The balloon is blown up: front and back stand apart by more than a third of its width.
    expect(lift).toBeGreaterThan(0.25 * 0.33);
    // The global-rank rise this replaces crossed at 615 of the 643 points.
    expect(crossed).toBeLessThan(0.02 * points);
  });

  it('reaches the screen: the player frame draws the swollen mesh, not the flat face corners (R-P3C-1)', async () => {
    const { starLucky } = await import('../src/blocks/origami/models/new-year/star-lucky');
    const { timeline } = await import('../src/engine/fold/seq');
    const { shapedFrame } = await import('../src/engine/fold/solver/player');
    const { buildScene, triangleCount } = await import('../src/engine/fold/view3d/scene');
    const s = timeline(starLucky).final;
    const pose = shapePose(s, starLucky.final!.shaping!);
    const paint = { front: [1, 0.8, 0.2] as [number, number, number], back: [1, 1, 1] as [number, number, number] };
    const b = buildScene(shapedFrame(pose), { paint });
    // Every triangle of the pose is drawn, within the player's budget of 4000.
    expect(triangleCount(b)).toBe(pose.tris.length / 3);
    expect(triangleCount(b)).toBeLessThanOrEqual(4000);
    // The drawn star is as thick as the pose, not a flat stack of faces.
    let zlo = Infinity, zhi = -Infinity;
    for (let i = 0; i < pose.positions.length; i += 3) { zlo = Math.min(zlo, pose.positions[i + 2]); zhi = Math.max(zhi, pose.positions[i + 2]); }
    expect(b.max[2] - b.min[2]).toBeCloseTo(zhi - zlo, 5);
    // Halfway through the shaping the star is thinner than at the end and thicker than flat.
    const half = buildScene(shapedFrame(pose, 0.5), { paint });
    expect(half.max[2] - half.min[2]).toBeLessThan(b.max[2] - b.min[2]);
    expect(half.max[2] - half.min[2]).toBeGreaterThan(0.2 * (zhi - zlo));
    // Edge lines follow the surface: each face edge is cut into pieces.
    expect(b.lines.pos.length / 6).toBeGreaterThan(4 * s.EV.length);
  });
});

describe('shaping puff with a flat underside', () => {
  it('domes the turtle\'s shell and keeps its belly flat (under: 0)', async () => {
    const { turtle } = await import('../src/blocks/origami/models/animals/turtle');
    const { waterbomb } = await import('../src/blocks/origami/models/bases/waterbomb');
    const { registerModels, timeline } = await import('../src/engine/fold/seq');
    registerModels([waterbomb, turtle]);
    const s = timeline(turtle).final;
    const shaping = turtle.final!.shaping!;
    const pose = shapePose(s, shaping);
    const both = shapePose(s, shaping.map((x) => ({ ...x, under: 1 })));
    const range = (p: { positions: ArrayLike<number> }) => {
      let lo = Infinity, hi = -Infinity;
      for (let i = 2; i < p.positions.length; i += 3) { lo = Math.min(lo, p.positions[i]); hi = Math.max(hi, p.positions[i]); }
      return [lo, hi];
    };
    const [lo, hi] = range(pose);
    const [lo2, hi2] = range(both);
    // The shell rises as high as a puff that sinks its lower half too, but nothing sinks below the belly's layers.
    expect(hi).toBeCloseTo(hi2, 6);
    expect(hi - lo).toBeGreaterThan(0.1);
    expect(lo).toBeGreaterThan(lo2 + 0.05);
  });
});

describe('shaping the whole model (R-NYF-2)', () => {
  const zRange = (p: { positions: ArrayLike<number> }) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 2; i < p.positions.length; i += 3) {
      lo = Math.min(lo, p.positions[i]);
      hi = Math.max(hi, p.positions[i]);
    }
    return hi - lo;
  };

  it('curls the whole sheet when no flap or region is named, the bends parallel to the given line', () => {
    const s = initialState(paper);
    const curled = shapePose(s, [{ kind: 'curl', radius: 0.3, line: L.now([0.5, 0], [0.5, 1]) }]);
    expect(zRange(curled)).toBeGreaterThan(0.2);
    expect(curled.strain).toBeLessThan(0.01);
    // The bends run vertically: every point keeps its height on the sheet.
    const xs: number[] = [];
    for (let i = 0; i < curled.positions.length; i += 3) xs.push(curled.positions[i]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(0.95);
  });

  it('opens every fold of the model when open names no region', () => {
    const s = applyOp(initialState(paper), valley({ line: L.diag('a'), moving: P.corner('tl') }), 0).state;
    const opened = shapePose(s, [{ kind: 'open', angle: 60 }]);
    expect(zRange(opened)).toBeGreaterThan(0.2);
  });
});

describe('shaping hinge: a flap turns rigidly about a crease', () => {
  it('turns the flap beyond the crease to the given angle and leaves the rest flat', () => {
    const s = applyOp(initialState(paper), valley({ line: L.diag('a'), moving: P.corner('tl'), name: 'h' }), 0).state;
    const p = shapePose(s, [{ kind: 'hinge', crease: 'h', angle: 90 }]);
    // The flap (half the square) stands up: its far corner rises by the distance to the diagonal.
    let zmax = -Infinity;
    let zmin = Infinity;
    for (let i = 2; i < p.positions.length; i += 3) {
      zmax = Math.max(zmax, p.positions[i]);
      zmin = Math.min(zmin, p.positions[i]);
    }
    expect(zmax - zmin).toBeGreaterThan(0.65);
    expect(zmax - zmin).toBeLessThan(0.75);
    expect(p.strain).toBe(0);
    // Faces of the flat stack are not tested against each other; the turned flap is.
    expect(p.apart).toBeDefined();
  });

  it('refuses to mix with solver shapings', () => {
    const s = applyOp(initialState(paper), valley({ line: L.diag('a'), moving: P.corner('tl'), name: 'h' }), 0).state;
    expect(() => shapePose(s, [{ kind: 'hinge', crease: 'h', angle: 90 }, { kind: 'open', angle: 30 }])).toThrow(/hinge/);
  });
});
