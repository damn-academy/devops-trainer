// Kernel tests of the fold engine: references, Huzita–Justin operations and
// the operations that build the classic bases, each checked by the shape it
// must give (outline area, layer counts, outline vertices).
import { describe, expect, it } from 'vitest';
import { axiom1, axiom2, axiom3, axiom5, axiom6, O1, O2, O3 } from '../src/engine/fold/axioms';
import { bestMotion, checkExpect, polySegs, silhouette } from '../src/engine/fold/check/shape';
import { collisions, convexOverlap, flatPose, reverseSide, rigidPose, type Pose } from '../src/engine/fold/collide';
import { keyframes } from '../src/engine/fold/solver';
import { GAP } from '../src/engine/fold/solver/mesh';
import { area, clipLineToConvex, lineAngle, lineThrough, reflect, side } from '../src/engine/fold/geom';
import { applyOp } from '../src/engine/fold/ops/apply';
import { collapse, crimp, cut, foldUnfold, insideReverse, mountain, outsideReverse, petal, rabbitEar, rotate, squash, tag, turnOver, unfold, use, valley, weave } from '../src/engine/fold/ops';
import { statesEqual } from '../src/engine/fold/check/state-equal';
import { bird } from '../src/blocks/origami/models/bases/bird';
import { blintz } from '../src/blocks/origami/models/bases/blintz';
import { frog } from '../src/blocks/origami/models/bases/frog';
import { kite } from '../src/blocks/origami/models/bases/kite';
import { waterbomb } from '../src/blocks/origami/models/bases/waterbomb';
import { preliminary } from '../src/blocks/origami/models/bases/preliminary';
import { expandSteps, registerModels } from '../src/engine/fold/seq';
import { L, P } from '../src/engine/fold/refs';
import { resolveLine } from '../src/engine/fold/resolve';
import { convexSeams, faceAtPaper, facesAt, foldedToPaper, initialState, interiorPaperOf, isSeam, paperToFolded, pieceAt } from '../src/engine/fold/state';
import { timeline } from '../src/engine/fold/seq';
import { facesOfTag } from '../src/engine/fold/ops/shape';
import { froebelStar } from '../src/blocks/origami/models/new-year/froebel-star';
import { wovenHeart } from '../src/blocks/origami/models/new-year/woven-heart';
import { designWaterStrider } from '../src/blocks/origami/models/design/design-water-strider';
import { paperHat } from '../src/blocks/origami/models/traditional/paper-hat';
import { paperBoat } from '../src/blocks/origami/models/traditional/paper-boat';
import { house } from '../src/blocks/origami/models/traditional/house';
import type { FlatState, Op, PaperDef, Vec2 } from '../src/engine/fold/types';

const PAPER: PaperDef = { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.white' };

function run(ops: Op[], s: FlatState = initialState(PAPER)): FlatState {
  ops.forEach((op, i) => {
    s = applyOp(s, op, s.step + i).state;
  });
  return s;
}

const outlineArea = (s: FlatState) => silhouette(s).loops.reduce((a, l) => a + Math.abs(area(l)), 0);
const layers = (s: FlatState, q: Vec2) => facesAt(s, q).length;
const close = (a: number, b: number, eps = 1e-6) => expect(Math.abs(a - b)).toBeLessThan(eps);

const preliminaryOps = (): Op[] => [
  foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), name: 'mv' }),
  foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl'), name: 'mh' }),
  turnOver(),
  foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'da' }),
  foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), name: 'db' }),
  turnOver(),
  collapse({ creases: [{ line: L.crease('mv') }, { line: L.crease('mh') }, { line: L.crease('da') }] }),
];

describe('fold kernel: axioms', () => {
  it('O1 runs through both points and O2 maps one point onto the other', () => {
    const [l1] = axiom1([0, 0], [1, 1]);
    close(side(l1, [0.5, 0.5]), 0);
    const [l2] = axiom2([0, 0], [1, 0]);
    const r = reflect(l2, [0, 0]);
    close(r[0], 1);
    close(r[1], 0);
  });
  it('O3 gives both bisectors ordered by direction', () => {
    const ls = axiom3(lineThrough([0, 0], [1, 0]), lineThrough([0, 0], [0, 1]));
    expect(ls).toHaveLength(2);
    expect(lineAngle(ls[0])).toBeLessThan(lineAngle(ls[1]));
  });
  it('O5 places the point on the line, and O6 places two points on two lines', () => {
    for (const l of axiom5([0, 1], lineThrough([0, 0], [1, 0]), [0.5, 0.5])) close(reflect(l, [0, 1])[1], 0, 1e-9);
    const l1 = lineThrough([0, 0], [1, 0]);
    const l2 = lineThrough([0, 0], [0, 1]);
    const sols = axiom6([0, 1], l1, [1, 0], l2);
    expect(sols.length).toBeGreaterThan(0);
    for (const l of sols) {
      close(side(l1, reflect(l, [0, 1])), 0, 1e-6);
      close(side(l2, reflect(l, [1, 0])), 0, 1e-6);
    }
  });
});

describe('fold kernel: simple folds', () => {
  it('starts with one flat face', () => {
    const s = initialState(PAPER);
    expect(s.FV).toHaveLength(1);
    close(outlineArea(s), 1);
  });
  it('folds a square in half along the diagonal', () => {
    const s = run([valley({ line: L.diag('a'), moving: P.corner('br') })]);
    expect(s.FV).toHaveLength(2);
    close(outlineArea(s), 0.5);
    expect(layers(s, [0.25, 0.75])).toBe(2);
    expect(layers(s, [0.75, 0.25])).toBe(0);
  });
  it('a valley puts the moving layer on top and a mountain puts it underneath', () => {
    const v = run([valley({ line: L.diag('a'), moving: P.corner('br') })]);
    const m = run([mountain({ line: L.diag('a'), moving: P.corner('br') })]);
    const top = (s: FlatState) => facesAt(s, [0.25, 0.75])[0];
    // The moving corner's face shows the other side after the fold.
    expect(v.up[top(v)]).toBe(false);
    expect(m.up[top(m)]).toBe(true);
  });
  it('a precrease leaves the sheet flat with one crease line', () => {
    const s = run([foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'da' })]);
    expect(s.FV).toHaveLength(2);
    close(outlineArea(s), 1);
    expect(s.tags.da?.kind).toBe('crease');
  });
  it('turning over mirrors the outline and keeps the area', () => {
    const s = run([valley({ line: L.diag('a'), moving: P.corner('br') }), turnOver()]);
    close(outlineArea(s), 0.5);
    expect(layers(s, [0.75, 0.75]) + layers(s, [0.25, 0.75])).toBeGreaterThan(0);
  });
});

describe('fold kernel: bases', () => {
  it('kite base: two edges onto the diagonal give a kite of four corners', () => {
    const s = run([
      foldUnfold({ line: L.diag('a'), moving: P.corner('br') }),
      valley({ line: L.foldEdgeTo(L.edge('bottom'), L.diag('a')), moving: P.mid('bottom') }),
      valley({ line: L.foldEdgeTo(L.edge('left'), L.diag('a'), 0), moving: P.mid('left') }),
    ]);
    const loops = silhouette(s).loops;
    expect(loops).toHaveLength(1);
    expect(loops[0]).toHaveLength(4);
    // The kite: two triangles with base 1 − tan 22.5° and height 1, area 2 − √2.
    close(outlineArea(s), 2 - Math.SQRT2, 1e-6);
  });
  it('inside reverse fold of the kite folded in half', () => {
    let s = run([
      foldUnfold({ line: L.diag('a'), moving: P.corner('br') }),
      valley({ line: L.foldEdgeTo(L.edge('bottom'), L.diag('a')), moving: P.mid('bottom') }),
      valley({ line: L.foldEdgeTo(L.edge('left'), L.diag('a'), 0), moving: P.mid('left') }),
      mountain({ line: L.diag('a'), moving: P.now(0.3, 0.7), layers: 'all' }),
    ]);
    const before = s.FV.length;
    s = run([insideReverse({ line: O1(P.paper(0.3, 0.3), P.now(0.3, 0.6)), moving: P.corner('bl') })], s);
    expect(s.FV.length).toBeGreaterThan(before);
  });
  it('preliminary base: a square of side ½ with four layers everywhere', () => {
    const s = run(preliminaryOps());
    close(outlineArea(s), 0.25);
    expect(layers(s, [0.3, 0.1])).toBe(4);
    expect(layers(s, [0.1, 0.3])).toBe(4);
  });
  it('fish base by collapse of the rabbit-ear creases', () => {
    const X = P.intersect(L.crease('k1'), L.crease('k3'));
    const X2 = P.intersect(L.crease('k2'), L.crease('k4'));
    const C = P.center();
    const bl = P.corner('bl');
    const tr = P.corner('tr');
    const seg = (a: typeof C, b: typeof C) => ({ line: L.through(a, b), from: a, to: b });
    const s = run([
      foldUnfold({ line: L.diag('a'), moving: P.corner('br'), name: 'da' }),
      foldUnfold({ line: L.foldEdgeTo(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br'), name: 'k1' }),
      foldUnfold({ line: L.foldEdgeTo(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl'), name: 'k2' }),
      foldUnfold({ line: L.foldEdgeTo(L.edge('right'), L.diag('a'), 0), moving: P.corner('br'), name: 'k3' }),
      foldUnfold({ line: L.foldEdgeTo(L.edge('top'), L.diag('a'), 0), moving: P.corner('tl'), name: 'k4' }),
      collapse({
        creases: [seg(bl, X), seg(tr, X), seg(X, P.corner('br')), seg(X, C), seg(bl, X2), seg(tr, X2), seg(X2, P.corner('tl')), seg(X2, C)],
        fixed: P.paper(0.3, 0.1),
      }),
    ]);
    expect(s.FV).toHaveLength(12);
    // Every face folded: the outline is smaller than the sheet and has no holes.
    expect(silhouette(s).loops).toHaveLength(1);
    expect(outlineArea(s)).toBeLessThan(0.5);
  });
  it('squash of one flap of the preliminary base (frog base, first squash)', () => {
    const T = P.center();
    const s = run([
      ...preliminaryOps(),
      squash({ moving: P.on(L.through(T, P.mid('right')), 0.5), line: O3(L.through(T, P.mid('right')), L.through(T, P.corner('br')), 0) }),
    ]);
    expect(s.FV).toHaveLength(10);
    expect(flatPose(s) && collisions(flatPose(s))).toHaveLength(0);
  });
  it('petal fold of a squashed flap face (frog base): the layers behind are creased where the vertex folds flat', () => {
    const T = P.center();
    const k = 1 - Math.SQRT1_2;
    const sq = (m: [number, number], e: [number, number]) => squash({ moving: P.paper(...m), line: O1(T, P.paper(...e)) });
    const before = run([...preliminaryOps(), sq([0.75, 0.5], [1, k]), sq([0.5, 0.25], [k, 0]), turnOver(), sq([0.25, 0.5], [0, k]), sq([0.5, 0.75], [k, 1]), turnOver()]);
    // The face around corner tr is on top; its side corners are where the squash creases meet the edges.
    const B = P.corner('tr');
    const A1 = P.paper(1 - k, 1);
    const A2 = P.paper(1, 1 - k);
    const X1 = P.on(L.through(A1, T), k);
    const X2 = P.on(L.through(A2, T), k);
    const s = run([petal({ moving: P.on(L.through(B, T), 0.05), line: O1(X1, X2), sides: [O1(B, X1), O1(B, X2)] })], before);
    // The corner rises from the bottom point to the top point (the hinge is halfway between them).
    const tr = s.V.findIndex((p) => Math.hypot(p[0] - 1, p[1] - 1) < 1e-9);
    expect(s.Vf[tr][1]).toBeCloseTo(Math.max(...before.Vf.map((p) => p[1])), 6);
    expect(collisions(flatPose(s))).toHaveLength(0);
  });
  it("book fold with layers 'page' turns every layer over the page, so the page swings free", () => {
    const T = P.center();
    const k = 1 - Math.SQRT1_2;
    const top = (Math.SQRT2 + 1) / 4;
    const low = (Math.SQRT2 - 1) / 4;
    const ax2 = (Math.SQRT2 - 1) / 4;
    const sq = (m: [number, number], e: [number, number]) => squash({ moving: P.paper(...m), line: O1(T, P.paper(...e)) });
    const book = (ax: number, dx: number, layers?: 'page') => valley({ line: O1(P.now(ax, top), P.now(ax, -low)), moving: P.now(ax + dx, low), ...(layers ? { layers } : {}) });
    const petalAt = (c: 'bl' | 'tr', a1: [number, number], a2: [number, number]) => {
      const B = P.corner(c);
      const X1 = P.on(L.through(P.paper(...a1), T), k);
      const X2 = P.on(L.through(P.paper(...a2), T), k);
      return petal({ moving: P.on(L.through(B, T), 0.05), line: O1(X1, X2), sides: [O1(B, X1), O1(B, X2)] });
    };
    // The frog base (from the preliminary base, turned to stand on a corner) after two
    // petal folds: two squashed diamonds are still hidden inside.
    registerModels([preliminary]);
    const s = run([
      ...expandSteps(preliminary.steps).flatMap((x) => x.def.do),
      sq([0.75, 0.5], [1, k]), turnOver(), sq([0.5, 0.75], [k, 1]), book(0.25, 0.08, 'page'),
      sq([0.25, 0.5], [0, k]), turnOver(), book(ax2, 0.08, 'page'), sq([0.5, 0.25], [k, 0]),
      petalAt('bl', [k, 0], [0, k]), turnOver(), petalAt('tr', [1 - k, 1], [1, 1 - k]),
    ]);
    const r = applyOp(s, book(ax2, -0.08, 'page'), s.step);
    const hits = (x: typeof r) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].some((i) => collisions(rigidPose(x.state, x.plan.anim, i / 16, undefined, 'common'), undefined, 1).length > 0);
    // Turning only the layers hinged to the top face either does not fold flat or drags
    // them through the layers that cover them.
    let plain: typeof r | null = null;
    try {
      plain = applyOp(s, book(ax2, -0.08), s.step);
    } catch {
      plain = null;
    }
    expect(plain === null || hits(plain)).toBe(true);
    // The page turns about the spine without passing through any layer.
    expect(hits(r)).toBe(false);
  });
  it('petal fold of the preliminary base (bird base, front)', () => {
    const T = P.center();
    const Lp = P.mid('bottom');
    const R = P.mid('right');
    const B = P.corner('br');
    const s = run([
      ...preliminaryOps(),
      foldUnfold({ line: L.foldEdgeTo(L.through(B, Lp), L.through(B, T), 0), moving: P.on(L.through(B, Lp), 0.6), name: 'kite-l' }),
      foldUnfold({ line: L.foldEdgeTo(L.through(B, R), L.through(B, T), 0), moving: P.on(L.through(B, R), 0.6), name: 'kite-r' }),
      foldUnfold({
        line: O1(P.intersect(L.crease('kite-l'), L.through(T, Lp)), P.intersect(L.crease('kite-r'), L.through(T, R))),
        moving: P.on(L.through(B, T), 0.95),
        name: 'top',
      }),
      petal({ moving: P.on(L.through(B, T), 0.05), line: L.crease('top'), sides: [L.crease('kite-l'), L.crease('kite-r')] }),
    ]);
    expect(s.FV).toHaveLength(20);
    // The lifted flap reaches beyond the preliminary base's square.
    const xs = s.Vf.map((p) => p[0] + p[1]);
    expect(Math.max(...xs)).toBeGreaterThan(1.2);
  });
});

describe('fold kernel: poses', () => {
  it('a flat state has no self-intersection, and neither has any moment of a rigid fold', () => {
    const s0 = initialState(PAPER);
    const r = applyOp(s0, valley({ line: L.diag('a'), moving: P.corner('br') }), 0);
    expect(collisions(flatPose(r.state))).toHaveLength(0);
    for (let k = 0; k <= 16; k++) expect(collisions(rigidPose(r.state, r.plan.anim, k / 16))).toHaveLength(0);
  });
  it('the rigid pose starts unfolded and ends folded', () => {
    const r = applyOp(initialState(PAPER), valley({ line: L.diag('a'), moving: P.corner('br') }), 0);
    const start = rigidPose(r.state, r.plan.anim, 0);
    const end = rigidPose(r.state, r.plan.anim, 1);
    const maxX = (p: typeof start) => Math.max(...p.pos.map((q) => q[0] - q[1]));
    // Before the fold the corner br (x − y = 1) is in place; after it no paper lies below the diagonal.
    close(maxX(start), 1, 1e-6);
    expect(maxX(end)).toBeLessThan(1e-6);
  });
});

describe('fold kernel: requests of the model packages', () => {
  it('an inside reverse puts the moved pieces between the layers, the front piece above the back piece', () => {
    const s1 = applyOp(initialState(PAPER), valley({ line: L.diag('b'), moving: P.corner('tr') }), 0).state;
    const r = applyOp(s1, insideReverse({ line: O1(P.paper(0.6, 0), P.paper(0.6, 0.4)), moving: P.corner('br') }), 1);
    const s = r.state;
    const at = (x: number, y: number) => s.FV.findIndex((F) => {
      const poly = F.map((v) => s.V[v]);
      return area(poly) !== 0 && poly.every((p, i) => side(lineThrough(p, poly[(i + 1) % poly.length]), [x, y]) * Math.sign(area(poly)) >= 0);
    });
    const front = at(0.3, 0.9);
    const back = at(0.3, 0.3);
    const frontPiece = at(0.95, 0.3);
    const backPiece = at(0.75, 0.1);
    expect(s.z[front]).toBeGreaterThan(s.z[frontPiece]);
    expect(s.z[frontPiece]).toBeGreaterThan(s.z[backPiece]);
    expect(s.z[backPiece]).toBeGreaterThan(s.z[back]);
    expect(reverseSide(s, r.plan.anim.moving!)).toBe('inside');
  });
  it('faces that only touch do not overlap; the hinge ignores stationary faces the moving body never covers', () => {
    const a: Vec2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    expect(convexOverlap(a, [[1, 0], [2, 0], [2, 1], [1, 1]])).toBe(false);
    expect(convexOverlap(a, [[1, 1], [2, 1], [2, 2]])).toBe(false);
    expect(convexOverlap(a, [[0.5, 0.5], [2, 0.5], [2, 2]])).toBe(true);
  });
  it('a tuck under a flap animates with the solver, not as a rigid turn', () => {
    let s = initialState(PAPER);
    const c = P.center();
    s = applyOp(s, valley({ line: O2(P.corner('bl'), c), moving: P.corner('bl') }), 0).state;
    s = applyOp(s, tag('first', { flapAt: P.corner('bl') }), 0).state;
    for (const k of ['br', 'tr'] as const) s = applyOp(s, valley({ line: O2(P.corner(k), c), moving: P.corner(k) }), 1).state;
    const r = applyOp(s, valley({ line: O2(P.corner('tl'), c), moving: P.corner('tl'), under: 'first' }), 2);
    expect(r.plan.anim.kind).toBe('solver');
  });
  it('a squash opens the hinge of the lower layer of a flap whose layers hang on different layers', () => {
    let s = initialState(PAPER);
    for (const op of [
      valley({ line: L.diag('b'), moving: P.corner('tr') }),
      valley({ line: O2(P.corner('br'), P.corner('bl')), moving: P.corner('br') }),
      valley({ line: O2(P.corner('tl'), P.corner('bl')), moving: P.corner('tl') }),
      squash({ moving: P.now(0.2, 0.05), line: O1(P.now(0.5, 0.5), P.now(1 - Math.SQRT1_2, 0)) }),
    ])
      s = applyOp(s, op, 0).state;
    // A kite symmetric about x = 0.5 with its tip at (0.5, 0.5 − √½).
    close(Math.min(...s.Vf.map((p) => p[1])), 0.5 - Math.SQRT1_2, 1e-6);
  });
  it('folding a flap back along its folded crease opens the crease (a page turned like a book)', () => {
    const s1 = applyOp(initialState(PAPER), valley({ line: L.diag('a'), moving: P.corner('br') }), 0).state;
    const s2 = applyOp(s1, valley({ line: L.diag('a'), moving: P.now(0.3, 0.6) }), 1).state;
    const xs = s2.Vf.map((p) => p[0] - p[1]);
    expect(Math.max(...xs)).toBeGreaterThan(0.99);
  });
});

describe('fold kernel: rabbit ear (P3)', () => {
  const r2 = Math.SQRT2;
  const I: Vec2 = [(r2 + 1) / (2 + r2), 1 / (2 + r2)];
  const ear = (moving: Parameters<typeof rabbitEar>[0]['moving']) =>
    rabbitEar({ moving, lines: [L.through(P.paper(0, 0), P.paper(...I)), L.through(P.paper(1, 0), P.paper(...I)), L.through(P.paper(1, 1), P.paper(...I))] });
  const cornerMoved = (s: FlatState, c: Vec2) => {
    const v = s.V.findIndex((p) => Math.hypot(p[0] - c[0], p[1] - c[1]) < 1e-6);
    return Math.hypot(s.Vf[v][0] - c[0], s.Vf[v][1] - c[1]) > 0.1;
  };
  it('folds a single-layer triangle: the corner nearest the moving point becomes the ear', () => {
    const s0 = initialState({ shape: 'custom', polygon: [[0, 0], [1, 0], [1, 1]], sizeCm: [15, 15], front: 'paper.red', back: 'paper.white' });
    const s = applyOp(s0, ear(P.now(0.9, 0.3)), 0).state;
    expect(cornerMoved(s, [1, 0])).toBe(true);
    expect(cornerMoved(s, [0, 0])).toBe(false);
    expect(cornerMoved(s, [1, 1])).toBe(false);
  });
  it('folds a square folded along its diagonal (two layers)', () => {
    let s = applyOp(initialState(PAPER), valley({ line: L.diag('a'), moving: P.corner('tl') }), 0).state;
    s = applyOp(s, ear(P.now(0.9, 0.3)), 1).state;
    expect(s.FV.length).toBe(8);
    expect(cornerMoved(s, [1, 0])).toBe(true);
  });
});

describe('fold kernel: squash of front and back flaps (P3)', () => {
  const t = 0.5 - 0.5 * Math.tan(Math.PI / 8);
  const sq = (layers?: { bottom: number }) => squash({ moving: P.now(0.1, 0.45), line: O1(P.now(0.5, 0.5), P.now(0, t)), ...(layers ? { layers } : {}) });
  const kite = (s: FlatState) => s.FV.map((_, f) => f).filter((f) => s.FV[f].some((v) => Math.hypot(s.Vf[v][0] - 0.146, s.Vf[v][1] - 0.146) < 2e-3));
  it('the front flap opens along its spine: both halves of the kite face the same way', () => {
    const s = run([...preliminaryOps(), sq()]);
    const k = kite(s);
    expect(k.length).toBeGreaterThanOrEqual(2);
    const top = [...k].sort((a, b) => s.z[b] - s.z[a]).slice(0, 2);
    expect(s.up[top[0]]).toBe(s.up[top[1]]);
    expect(Math.max(...top.map((f) => s.z[f]))).toBe(Math.max(...s.z));
  });
  it('{ bottom: 1 } squashes the back flap and presses it flat behind the model', () => {
    const s = run([...preliminaryOps(), sq({ bottom: 1 })]);
    const k = kite(s);
    const low = [...k].sort((a, b) => s.z[a] - s.z[b]).slice(0, 2);
    expect(Math.min(...low.map((f) => s.z[f]))).toBe(0);
    expect(s.up[low[0]]).toBe(s.up[low[1]]);
  });
});

describe('fold kernel: cuts, holes and outline matching (P2, P8)', () => {
  it('a piece cut away at the centre stays a hole after unfolding, and expect.flat.holes checks it', () => {
    const s = run(
      [
        valley({ line: O2(P.corner('tl'), P.corner('bl')), moving: P.corner('tl') }),
        valley({ line: O2(P.corner('br'), P.corner('bl')), moving: P.corner('br'), layers: 'all' }),
        valley({ line: L.through(P.corner('bl'), P.center()), moving: P.now(0.1, 0.45), layers: 'all' }),
        cut({ line: O1(P.now(0.15, 0), P.now(0, 0.15)), keep: P.now(0.3, 0.1) }),
        cut({ line: O1(P.now(0.5, 0.35), P.now(0.35, 0.5)), keep: P.now(0.3, 0.1) }),
        unfold({ all: true }),
      ],
      initialState({ ...PAPER, cuts: true }),
    );
    const outer: Vec2[] = [[0.15, 0], [0.85, 0], [1, 0.15], [1, 0.85], [0.85, 1], [0.15, 1], [0, 0.85], [0, 0.15]];
    const hole: Vec2[] = [[0.5, 0.35], [0.65, 0.5], [0.5, 0.65], [0.35, 0.5]];
    expect(checkExpect(s, { flat: { silhouette: outer, holes: [hole] } }).failures).toEqual([]);
    expect(checkExpect(s, { flat: { silhouette: outer } }).ok).toBe(false);
  });
  it('finds the rotation when the engine splits edges into short pieces (R-P8-9)', () => {
    const pieces: [Vec2, Vec2][] = [];
    const sq: Vec2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 3; k++) {
        const [a, b] = [sq[i], sq[(i + 1) % 4]];
        const p = (t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        pieces.push([p(k / 3), p((k + 1) / 3)]);
      }
    const t = Math.PI / 6;
    const rot = sq.map(([x, y]): Vec2 => [0.5 + (x - 0.5) * Math.cos(t) - (y - 0.5) * Math.sin(t), 0.5 + (x - 0.5) * Math.sin(t) + (y - 0.5) * Math.cos(t)]);
    expect(bestMotion(pieces, polySegs(rot)).distance).toBeLessThan(1e-6);
  });
});

describe('fold kernel: bird base legs and kite ends', () => {
  registerModels([preliminary, bird, kite]);
  const birdBase = (): FlatState => run(expandSteps([{ use: 'origami.base.bird' }]).flatMap((x) => x.def.do));
  // The bird base folded from these corners has the legs bl and tr at the bottom. The front
  // layers of the right leg come from the paper round the point where the creases of tr and
  // tl meet the midline, (0.5, 0.793); its back layers come from round (0.793, 0.5).
  const k = Math.SQRT2 - 1;
  const narrowRight = (front: boolean) =>
    valley({
      line: O2(P.on(L.through(P.mid('top'), P.center()), k), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))),
      moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid(front ? 'top' : 'right'), P.center()), k)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2),
    });
  const narrowLeft = () =>
    valley({
      line: O2(P.on(L.through(P.mid('left'), P.center()), k), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))),
      moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), k)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2),
    });
  const hasPaperVertex = (s: FlatState, f: number, q: Vec2) => s.FV[f].some((v) => Math.hypot(s.V[v][0] - q[0], s.V[v][1] - q[1]) < 1e-6);

  it('narrowing the front of a leg moves the paper round its own vertex, a sliver of the wing included, and leaves the back of the leg', () => {
    const s0 = birdBase();
    const r = applyOp(s0, narrowRight(true), s0.step);
    const moved = r.plan.anim.moving!;
    expect(moved.length).toBeGreaterThan(0);
    // Every moved face lies in the paper of the front group (round (0.5, 0.793)), none in the back group.
    const inFront = (f: number) => r.state.FV[f].every((v) => r.state.V[v][1] >= r.state.V[v][0] - 1e-9);
    expect(moved.every(inFront)).toBe(true);
    // The back layers of the leg still reach the side corner of the base.
    const side: Vec2 = [0.457107, 0.396447];
    const backAtCorner = r.state.FV.some((F, f) => !inFront(f) && F.some((v) => Math.hypot(r.state.Vf[v][0] - side[0], r.state.Vf[v][1] - side[1]) < 1e-3));
    expect(backAtCorner).toBe(true);
    // The moved part reaches above the hinge of the wings: the crease runs on through the front wing to its edge.
    const top = Math.max(...moved.flatMap((f) => r.state.FV[f].map((v) => r.state.Vf[v][1])));
    expect(top).toBeGreaterThan(0.396447 + 0.1);
  });

  it('a valley of the back layers of a leg, under its front layers, cannot turn without passing through them', () => {
    const s0 = birdBase();
    const r = applyOp(s0, narrowRight(false), s0.step);
    // The moved layers end between other layers, so the engine animates the fold with the solver (R-NYF-5) ...
    expect(r.plan.anim.kind).toBe('solver');
    // ... because a rigid turn would pass through the front layers.
    const rigid = { ...r.plan.anim, kind: 'rigid' as const };
    const free = (hinges: 'common' | 'layers') => {
      for (let t = 1; t < 16; t++) if (collisions(rigidPose(r.state, rigid, t / 16, undefined, hinges), undefined, 1).length) return false;
      return true;
    };
    expect(free('common') || free('layers')).toBe(false);
  });

  it('two legs narrowed to their shared tip: each layer bends at its own crease and passes clear of the first leg', () => {
    const s0 = birdBase();
    const s1 = applyOp(s0, narrowRight(true), s0.step).state;
    const r = applyOp(s1, narrowLeft(), s1.step);
    let free = true;
    for (let t = 1; t < 16; t++) if (collisions(rigidPose(r.state, r.plan.anim, t / 16, undefined, 'layers'), undefined, 1).length) free = false;
    expect(free).toBe(true);
    // At the end of the motion both poses agree with the flat state.
    const end = rigidPose(r.state, r.plan.anim, 1, undefined, 'layers');
    const flat = flatPose(r.state);
    expect(Math.max(...end.pos.map((p, i) => Math.hypot(p[0] - flat.pos[i][0], p[1] - flat.pos[i][1], p[2] - flat.pos[i][2])))).toBeLessThan(1e-9);
  });

  it('a reverse fold at one end of the folded kite takes only its own end; the flap reversed at the other end stays', () => {
    const halved = run([...expandSteps(kite.steps).flatMap((x) => x.def.do), mountain({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' })]);
    const s1 = applyOp(halved, insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.6), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), k)), 0.4)), moving: P.corner('bl') }), halved.step).state;
    const where = (s: FlatState) => {
      const out = new Map<string, string>();
      s.FV.forEach((F, f) => {
        if (!hasPaperVertex(s, f, [0, 0])) return;
        const c = F.map((v) => s.Vf[v]).reduce((a, p) => [a[0] + p[0] / F.length, a[1] + p[1] / F.length], [0, 0]);
        const pc = F.map((v) => s.V[v]).reduce((a, p) => [a[0] + p[0] / F.length, a[1] + p[1] / F.length], [0, 0]);
        out.set(pc.map((x) => x.toFixed(3)).join(','), c.map((x) => x.toFixed(4)).join(','));
      });
      return out;
    };
    const before = where(s1);
    // The line at the far end is steep enough that only an outside reverse fits there (an inside reverse is refused).
    const farLine = O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.15), P.on(L.through(P.corner('tr'), P.corner('br')), 0.4));
    expect(() => applyOp(s1, insideReverse({ line: farLine, moving: P.corner('tr') }), s1.step)).toThrow(/not an inside reverse fold/);
    const r = applyOp(s1, outsideReverse({ line: farLine, moving: P.corner('tr') }), s1.step);
    expect(before.size).toBeGreaterThan(0);
    expect(where(r.state)).toEqual(before);
    expect(r.plan.anim.moving!.every((f) => !hasPaperVertex(r.state, f, [0, 0]))).toBe(true);
  });
});

describe('fold kernel: tolerances (P1 items 17 and 18, P11 R-P11-3)', () => {
  const at = (s: FlatState, p: Vec2): Vec2 => s.Vf[s.V.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6)];
  it('keeps two vertices 0.02 apart distinct (the flaps of a narrow anchor stay symmetric)', () => {
    const D = 0.01;
    const s = run([
      rotate({ deg: 45 }),
      valley({ line: L.diag('b'), moving: P.corner('tr') }),
      valley({ line: L.now([0, D], [1, 1 + D]), moving: P.corner('tl') }),
      valley({ line: L.now([1, D], [0, 1 + D]), moving: P.corner('br') }),
    ]);
    const tl = at(s, [0, 1]);
    const br = at(s, [1, 0]);
    expect(br[1]).toBeCloseTo(tl[1], 6);
    expect(br[0] - 0.5).toBeCloseTo(0.5 - tl[0], 6);
    expect(s.V.length).toBe(10);
  });
  it('folds along a line given by rounded coordinates that misses a flap tip by a few millionths', () => {
    const k = Math.SQRT2 - 1;
    const kite = [
      foldUnfold({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('br'), as: 'valley' }),
      valley({ line: O3(L.edge('bottom'), L.diag('a'), 0), moving: P.corner('br') }),
      valley({ line: O3(L.edge('left'), L.diag('a'), 0), moving: P.corner('tl') }),
    ];
    const exact = run([...kite, valley({ line: L.now([k, 1], [1, k]), moving: P.corner('tr') })]);
    const rounded = run([...kite, valley({ line: L.now([0.41421, 1], [1, 0.41421]), moving: P.corner('tr') })]);
    expect(at(rounded, [1, 1])[0]).toBeCloseTo(at(exact, [1, 1])[0], 4);
    expect(at(rounded, [1, 1])[1]).toBeCloseTo(at(exact, [1, 1])[1], 4);
  });
  it('bevels the crown of the snowman hat at every width (no false tear)', () => {
    const c = P.corner;
    const on = (p: Parameters<typeof L.through>[0], q: Parameters<typeof L.through>[0], t: number) => P.on(L.through(p, q), t);
    const bt = (t: number) => on(c('bl'), c('br'), t);
    const tp = (t: number) => on(c('tl'), c('tr'), t);
    const lf = (t: number) => on(c('bl'), c('tl'), t);
    const rt = (t: number) => on(c('br'), c('tr'), t);
    const L1 = (t: number) => on(bt(0.22), tp(0.22), t);
    const R1 = (t: number) => on(bt(0.78), tp(0.78), t);
    for (const crown of [0.35, 0.4, 0.42, 0.45]) {
      expect(() =>
        run([
          foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: c('br'), layers: 'all', as: 'valley' }),
          valley({ line: O2(c('tl'), lf(0.5)), moving: c('tl'), layers: 'all' }),
          valley({ line: O2(c('bl'), lf(0.25)), moving: c('bl'), layers: 'all' }),
          mountain({ line: L.through(bt(0.22), tp(0.22)), moving: lf(0.5), layers: 'all' }),
          mountain({ line: L.through(bt(0.78), tp(0.78)), moving: rt(0.5), layers: 'all' }),
          mountain({ line: O1(L1(0.62), on(L1(0.75), R1(0.75), crown)), moving: L1(0.75), layers: 'all' }),
          mountain({ line: O1(R1(0.55), on(R1(0.75), L1(0.75), 0.2)), moving: R1(0.75), layers: 'all' }),
        ]),
      ).not.toThrow();
    }
  });
});

describe('fold kernel: a corner as the moving point with { top: n } (P11, R-P11-1)', () => {
  it('folds the same layers as an interior point of that flap (the cat ninja ear)', async () => {
    const { duskCatNinja: m } = await import('../src/blocks/origami/models/characters/dusk-cat-ninja');
    const { statesEqual } = await import('../src/engine/fold/check/state-equal');
    // The ear fold lives in version 2 since pass3 (the main model became a head); two marking folds come first.
    const v2 = m.alternatives![0];
    const paper = { ...m.paper, ...v2.paper };
    const ops = expandSteps(v2.steps!).flatMap((x) => x.def.do);
    const ear = ops[6] as Extract<Op, { op: 'valley' }>;
    expect(ear.layers).toEqual({ top: 2 });
    const viaInterior = run(ops.slice(0, 7), initialState(paper));
    const viaCorner = run([...ops.slice(0, 6), { ...ear, moving: P.corner('br') }], initialState(paper));
    expect(statesEqual(viaCorner, viaInterior).equal).toBe(true);
  });
});

describe('fold kernel: flaps that only touch do not collide (P1 item 16)', () => {
  it('folds the second kabuto horn past the first, whose point touches it, without a collision', () => {
    const YD = 0.5 - Math.SQRT1_2;
    const Y1 = (0.5 + YD) / 2;
    const BASE = L.now([0, Y1], [1, Y1]);
    let s = run([
      rotate({ deg: 45 }),
      valley({ line: L.diag('b'), moving: P.corner('tr') }),
      valley({ line: L.now([0, 0], [1, 1]), moving: P.corner('tl') }),
      valley({ line: L.now([1, 0], [0, 1]), moving: P.corner('br') }),
      valley({ line: BASE, moving: P.now(0.4, 0), layers: { top: 2 } }),
      valley({ line: BASE, moving: P.now(0.6, 0), layers: { top: 2 } }),
      valley({ line: L.now([0.5, Y1 + 0.02], [0.4, 0.4]), moving: P.now(0.465, 0.45), layers: { top: 2 } }),
    ]);
    const r = applyOp(s, valley({ line: L.now([0.5, Y1 + 0.02], [0.6, 0.4]), moving: P.now(0.535, 0.45), layers: { top: 2 } }), s.step);
    s = r.state;
    expect(r.plan.anim.kind).toBe('rigid');
    for (let k = 1; k < 16; k++) expect(collisions(rigidPose(s, r.plan.anim, k / 16), undefined, 1)).toEqual([]);
  });
});

describe('fold kernel: precreases, segments, pockets and slits (P1, P2, P3, P11)', () => {
  const SPLIT = 1 - Math.SQRT1_2;
  const petalBase: Op[] = [
    valley({ line: L.diag('b'), moving: P.corner('tr') }),
    valley({ line: O2(P.corner('br'), P.corner('bl')), moving: P.corner('br') }),
    valley({ line: O2(P.corner('tl'), P.corner('bl')), moving: P.corner('tl') }),
  ];
  const petalLine = () => O1(P.now(0.5, 0.5), P.now(SPLIT, 0));

  it('a squash along a precreased line folds as it does without the precrease (P2 item 28)', () => {
    const sq = squash({ moving: P.now(0.2, 0.05), line: petalLine() });
    const plain = run([...petalBase, sq]);
    const pre = run([...petalBase, foldUnfold({ line: petalLine(), moving: P.now(0.2, 0.05) }), sq]);
    expect(statesEqual(plain, pre).equal).toBe(true);
    // The precrease stays where the squash left the paper flat.
    expect(pre.creases.filter((c) => c.as === 'F').length).toBeGreaterThan(plain.creases.filter((c) => c.as === 'F').length - 1);
  });

  it('after a precrease through all layers, a reverse fold behaves as without it (R-P11-4)', () => {
    const tri = run([valley({ line: L.diag('b'), moving: P.corner('tr') })]);
    const line = L.now([0.6, 0], [0.8, 0.4]);
    const marked = run([foldUnfold({ line, moving: P.corner('br'), layers: 'all' })], tri);
    const inside = run([insideReverse({ line, moving: P.corner('br') })], marked);
    expect(statesEqual(inside, run([insideReverse({ line, moving: P.corner('br') })], tri)).equal).toBe(true);
    // The outside reverse is not possible on this line; the precrease must not turn it into
    // a copy of the inside reverse, so it is refused with and without the precrease.
    expect(() => run([outsideReverse({ line, moving: P.corner('br') })], tri)).toThrow(/not an outside reverse/);
    expect(() => run([outsideReverse({ line, moving: P.corner('br') })], marked)).toThrow(/not an outside reverse/);
  });

  it('a fold-and-unfold from the edge of the sheet creases only the segment (P3 item 5)', () => {
    const s = run([foldUnfold({ line: L.now([0.5, 0], [0.5, 1]), moving: P.corner('bl'), from: P.mid('bottom'), to: P.paper(0.5, 0.05) })]);
    const marks = s.creases.filter((c) => c.as === 'F');
    expect(marks.length).toBe(1);
    expect(Math.max(marks[0].a[1], marks[0].b[1])).toBeCloseTo(0.05, 9);
    expect(s.FV.length).toBe(1);
  });

  it('a pocket opens one layer at a time: flatten along a folded edge with { top: 1 }, or a paper segment as F (P1 item 15)', () => {
    const book = run([valley({ line: L.now([0.5, 0], [0.5, 1]), moving: P.now(0.2, 0.5) }), valley({ line: L.now([0.75, 0], [0.75, 1]), moving: P.now(0.9, 0.5), layers: 'all' })]);
    expect(layers(book, [0.6, 0.5])).toBe(4);
    const top = run([collapse({ flatten: [{ line: L.now([0.75, 0], [0.75, 1]), layers: { top: 1 } }], fixed: P.now(0.6, 0.5) })], book);
    const both = run([collapse({ flatten: [{ line: L.now([0.75, 0], [0.75, 1]) }], fixed: P.now(0.6, 0.5) })], book);
    const cp = run([collapse({ cp: { creases: [{ a: [0.75, 0], b: [0.75, 1], assign: 'F' }] }, fixed: P.now(0.6, 0.5) })], book);
    // One page turned back: three layers stay near the spine and one reaches out to the edge.
    expect(layers(top, [0.6, 0.5])).toBe(3);
    expect(layers(top, [0.9, 0.5])).toBe(1);
    expect(layers(both, [0.6, 0.5])).toBe(2);
    expect(layers(both, [0.9, 0.5])).toBe(2);
    expect(statesEqual(top, cp).equal).toBe(true);
  });

  it('a slit lets the paper on one side fold alone, and a slit inside the sheet keeps it whole (P1 item 19)', () => {
    const where = (s: FlatState, p: Vec2) => s.Vf[s.V.findIndex((v) => Math.hypot(v[0] - p[0], v[1] - p[1]) < 1e-6)];
    const slit = run([cut({ from: P.now(-0.1, 0.5), to: P.now(0.6, 0.5) })]);
    const s = run([valley({ line: L.now([0.3, 0], [0.3, 1]), moving: P.now(0.1, 0.8) })], slit);
    expect(where(s, [0, 1])[0]).toBeCloseTo(0.6, 9);
    expect(where(s, [0, 0])[0]).toBeCloseTo(0, 9);
    const inner = run([cut({ from: P.now(0.3, 0.5), to: P.now(0.7, 0.5) })]);
    // The sheet keeps its outline, with a hole as wide as the kerf.
    const loops = silhouette(inner).loops.map((l) => area(l)).sort((a, b) => b - a);
    expect(loops.length).toBe(2);
    expect(Math.abs(loops[0])).toBeCloseTo(1, 9);
    expect(Math.abs(loops[1])).toBeLessThan(1e-3);
    expect(layers(inner, [0.5, 0.5])).toBe(0);
    expect(layers(inner, [0.2, 0.5])).toBe(1);
  });

  it("layers: 'stack' folds a strip cut free by slits through both its layers and leaves the strips beside it", () => {
    const where = (s: FlatState, p: Vec2) => s.Vf[s.V.findIndex((v) => Math.hypot(v[0] - p[0], v[1] - p[1]) < 1e-6)];
    // The sheet folded in half, then slit from the open edge upward into strips 0.25 wide.
    const half = run([valley({ line: L.now([0, 0.5], [1, 0.5]), moving: P.corner('tl'), layers: 'all' })]);
    const strips = run([0.25, 0.5, 0.75].map((x) => cut({ from: P.now(x, -0.05), to: P.now(x, 0.25) })), half);
    const leg = valley({ line: L.now([0.25, 0.25], [0, 0]), moving: P.now(0.05, 0.02), layers: 'stack' });
    const s = applyOp(strips, leg, 9).state;
    // Both layers of the first strip turn about the line y = x: the corners on the line stay, the strip's lower edge stands up along x = 0.
    expect(where(s, [0, 0])).toEqual([expect.closeTo(0, 9), expect.closeTo(0, 9)]);
    expect(where(s, [0, 1])[0]).toBeCloseTo(0, 9);
    expect(where(s, [0.25 - 5e-4, 0])[0]).toBeCloseTo(0, 6);
    expect(where(s, [0.25 - 5e-4, 0])[1]).toBeCloseTo(0.25 - 5e-4, 6);
    expect(where(s, [0.25 - 5e-4, 1])[1]).toBeCloseTo(0.25 - 5e-4, 6);
    // The next strip has not moved.
    expect(where(s, [0.5 - 5e-4, 0])).toEqual([expect.closeTo(0.5 - 5e-4, 9), expect.closeTo(0, 9)]);
  });
});

describe('fold kernel: collapse of an unassigned box-pleated lattice (P10 item 8)', () => {
  // The layer search is synchronous and cannot be interrupted inside the test process, so each
  // collapse runs in its own node process, bundled with Vite, and is stopped after its limit.
  const runLattice = async (n: number, limitMs: number) => {
    const { build } = await import('vite');
    const { spawnSync } = await import('node:child_process');
    const { mkdirSync, writeFileSync } = await import('node:fs');
    const { join } = await import('node:path');
    const root = join(__dirname, '..');
    const res = (await build({
      configFile: false,
      root,
      logLevel: 'silent',
      ssr: { noExternal: true },
      build: { ssr: join(__dirname, 'fold-lattice.run.ts'), write: false, minify: false },
    })) as { output: { type: string; code?: string }[] } | { output: { type: string; code?: string }[] }[];
    const chunk = (Array.isArray(res) ? res[0] : res).output.find((o) => o.type === 'chunk');
    const dir = join(root, 'test-results', 'fold-lattice');
    mkdirSync(dir, { recursive: true });
    const file = join(dir, `run-${n}.mjs`);
    writeFileSync(file, chunk?.code ?? '');
    const run = spawnSync(process.execPath, [file, String(n)], { encoding: 'utf8', timeout: limitMs });
    expect(run.signal, `the collapse did not finish within ${limitMs / 1000} s`).toBeNull();
    expect(run.status, run.stderr).toBe(0);
    return JSON.parse(run.stdout.trim().split('\n').pop() ?? '{}') as { ms: number; faces: number; unassigned: number; w: number; h: number };
  };

  it('collapses the 5 × 5 lattice with every crease unassigned in a few seconds', async () => {
    const r = await runLattice(5, 60000);
    // About 0.5 s in the build pod; the bound leaves room for slower CI runners.
    expect(r.ms).toBeLessThan(10000);
    expect(r.faces).toBe(128);
    // Every crease folds: the solved layer order assigned each one mountain or valley.
    expect(r.unassigned).toBe(0);
    expect(r.w).toBeCloseTo(0.125, 6);
    expect(r.h).toBeCloseTo(0.125, 6);
  }, 90000);

  it('collapses the 7 × 7 lattice with every crease unassigned', async () => {
    const r = await runLattice(7, 120000);
    // About 8 s in the build pod (26 s before the search kept its neighbours in typed arrays).
    expect(r.ms).toBeLessThan(40000);
    expect(r.faces).toBe(288);
    expect(r.unassigned).toBe(0);
    expect(r.w).toBeCloseTo(1 / 12, 6);
    expect(r.h).toBeCloseTo(1 / 12, 6);
  }, 180000);
});

describe('several sheets and weaving', () => {
  const w = 1 / 16;
  const strips: PaperDef = {
    shape: 'strip', sizeCm: [40, 2.5], front: 'paper.red', back: 'paper.red',
    sheets: [
      { shape: 'strip', ratio: 16, front: 'paper.red', back: 'paper.red' },
      { shape: 'strip', ratio: 16, front: 'paper.blue', back: 'paper.blue', at: [0, 0.3] },
    ],
  };
  const half = (k: number) => valley({ line: L.through(P.sheet(k, 0.5, 0), P.sheet(k, 0.5, w)), moving: P.sheet(k, 0.9, w / 2) });
  const run = (s: FlatState, ops: Op[]) => ops.reduce((st, op, i) => applyOp(st, op, i).state, s);
  /** The sheets at a folded point, from the top layer down. */
  const sheetsAt = (s: FlatState, q: Vec2) => facesAt(s, q).sort((a, b) => s.z[b] - s.z[a]).map((f) => pieceAt(s, interiorPaperOf(s, f)));

  it('starts with every sheet in its place, each with its own outline', () => {
    const s = initialState(strips);
    expect(s.pieces?.length).toBe(2);
    expect(s.FV.length).toBe(2);
    expect(s.orders).toEqual([]);
    expect(sheetsAt(s, [0.5, 0.3 + w / 2])).toEqual([1]);
    expect(pieceAt(s, interiorPaperOf(s, 1))).toBe(1);
  });

  it('folds one sheet and leaves the other where it lies', () => {
    const s = run(initialState(strips), [half(1)]);
    expect(sheetsAt(s, [0.25, w / 2])).toEqual([0]);
    expect(sheetsAt(s, [0.25, 0.3 + w / 2])).toEqual([1, 1]);
    expect(facesAt(s, [0.75, 0.3 + w / 2]).length).toBe(0);
  });

  it('weaves one folded strip between the layers of another as the stacks say', () => {
    const top = (k: number, d: number) => P.sheet(k, 0.5 + d, w / 2);
    const bot = (k: number, d: number) => P.sheet(k, 0.5 - d, w / 2);
    const s = run(initialState(strips), [half(0), half(1), weave({ piece: P.sheet(1, 0.5, 0), rotate: 90, to: P.now(0.5, 2 * w), stacks: [[top(0, w / 2), top(1, 1.5 * w), bot(1, 1.5 * w), bot(0, w / 2)]] })]);
    // Red holds blue: red, blue, blue, red at the crossing; blue alone below it.
    expect(sheetsAt(s, [0.5 - w / 2, w / 2])).toEqual([0, 1, 1, 0]);
    expect(sheetsAt(s, [0.5 - w / 2, -0.2])).toEqual([1, 1]);
  });

  it('draws a ring of four woven strips, each on top in its own cell', () => {
    const s = timeline(froebelStar).steps[3].after;
    const fw = 1 / 25;
    const cells: Vec2[] = [[0.5 - fw / 2, fw / 2], [0.5 - (3 * fw) / 2, fw / 2], [0.5 - (3 * fw) / 2, (3 * fw) / 2], [0.5 - fw / 2, (3 * fw) / 2]];
    const tops = cells.map((q) => sheetsAt(s, q)[0]);
    expect(new Set(tops).size).toBe(4);
    for (const q of cells) expect(sheetsAt(s, q).length).toBe(4);
  });

  it('threads a folded strip under a fold of another sheet as the stacks of a fold say, and keeps the woven cycle', () => {
    // The second square of the Fröbel star: four strip ends are folded over the knot, the last
    // one under the first. In every cell the strip folded last over it is on top, and the one
    // folded before it lies next: red over green, blue over red, yellow over blue and green
    // over yellow, a cycle that one stacking rank per face could not draw.
    const s = timeline(froebelStar).steps[7].after;
    const fw = 1 / 25;
    const x0 = 0.5 - 2 * fw;
    const at = (i: number, j: number): Vec2 => [x0 + (i + 0.5) * fw, (j + 0.5) * fw];
    expect(sheetsAt(s, at(0, 0)).slice(0, 2)).toEqual([0, 3]);
    expect(sheetsAt(s, at(1, 0)).slice(0, 2)).toEqual([1, 0]);
    expect(sheetsAt(s, at(1, 1)).slice(0, 2)).toEqual([2, 1]);
    expect(sheetsAt(s, at(0, 1)).slice(0, 2)).toEqual([3, 2]);
    for (const q of [at(0, 0), at(1, 0), at(1, 1), at(0, 1)]) expect(sheetsAt(s, q).length).toBe(6);
  });

  it('refuses stacks that name a point off the paper', () => {
    const s = run(initialState(strips), [half(0), half(1)]);
    const op = valley({ line: L.now([0.3, 0], [0.3, 1]), moving: P.now(0.1, w / 2), layers: { top: 1 }, stacks: [[P.sheet(0, 0.2, 0.5), P.sheet(1, 0.2, w / 2)]] });
    expect(() => applyOp(s, op, 2)).toThrow(/stacks/);
  });

  it('folds the eight flat points of the star and winds its eight cones on both faces', async () => {
    const tl = timeline(froebelStar);
    const s = tl.final;
    // Every point step folds a strip and slides it between the layers its stacks name.
    expect(tl.steps.length).toBe(froebelStar.steps.length);
    const { shapePose } = await import('../src/engine/fold/ops/shape');
    const pose = shapePose(s, froebelStar.final!.shaping!);
    let up = 0;
    let down = 0;
    for (let i = 2; i < pose.positions.length; i += 3) {
      if (pose.positions[i] > 0.05) up++;
      if (pose.positions[i] < -0.05) down++;
    }
    expect(up).toBeGreaterThan(20);
    expect(down).toBeGreaterThan(20);
  });

  it('keeps both sheets through slits and weaves a heart with one outline', () => {
    const s = timeline(wovenHeart).final;
    expect(s.pieces?.length).toBe(2);
    const loops = silhouette(s).loops;
    expect(loops.length).toBe(1);
  });
});

describe('fold kernel: cone shaping', () => {
  const strip: PaperDef = { shape: 'strip', ratio: 10, sizeCm: [20, 2], front: 'paper.red', back: 'paper.red' };
  const w = 1 / 10;

  it('winds a strip end into a cone that rises from the start line and keeps the rest flat', async () => {
    const s = run([tag('end', { region: [[0.3, -0.01], [1.01, -0.01], [1.01, w + 0.01], [0.3, w + 0.01]] })], initialState(strip));
    const { shapePose } = await import('../src/engine/fold/ops/shape');
    const pose = shapePose(s, [{ kind: 'cone', region: 'end', line: L.now([0.3, 0], [0.3, w]), turns: 2 }]);
    const n = pose.positions.length / 3;
    const pos = (i: number): [number, number, number] => [pose.positions[3 * i], pose.positions[3 * i + 1], pose.positions[3 * i + 2]];
    let top = 0;
    for (let i = 0; i < n; i++) {
      const [x, , z] = pos(i);
      const px = pose.paper[i][0];
      if (px < 0.3 - 1e-9) {
        // The part before the start line stays where it lay (positions are 32-bit floats).
        close(z, 0, 1e-6);
        close(x, px, 1e-6);
      }
      top = Math.max(top, z);
    }
    expect(top).toBeGreaterThan(2 * w);
    // The cone stays near the start line: its turns are no wider than the strip's length allows.
    for (let i = 0; i < n; i++) if (pose.paper[i][0] > 0.3) expect(Math.hypot(pos(i)[0] - 0.3, pos(i)[1] - w / 2)).toBeLessThan(0.7 / Math.PI + w);
    // The wound strip does not pass through itself.
    const tris: [number, number, number][] = [];
    const face: number[] = [];
    for (let t = 0; t < pose.tris.length / 3; t++) {
      tris.push([pose.tris[3 * t], pose.tris[3 * t + 1], pose.tris[3 * t + 2]]);
      face.push(pose.faceOf[t]);
    }
    const ids = new Map<string, number>();
    const paper = pose.paper.map((q) => {
      const k = `${Math.round(q[0] * 1e7)},${Math.round(q[1] * 1e7)}`;
      if (!ids.has(k)) ids.set(k, ids.size);
      return ids.get(k)!;
    });
    const all = Array.from({ length: n }, (_, i) => pos(i));
    expect(collisions({ pos: all, paper, tris, face }, undefined, 1)).toEqual([]);
  });

  it('needs the line where the cone starts', async () => {
    const s = run([tag('end', { region: [[0.3, -0.01], [1.01, -0.01], [1.01, w + 0.01], [0.3, w + 0.01]] })], initialState(strip));
    const { shapePose } = await import('../src/engine/fold/ops/shape');
    expect(() => shapePose(s, [{ kind: 'cone', region: 'end' }])).toThrow(/line/);
  });
});

describe('non-convex sheets', () => {
  // The tritetraflexagon net: two rows of three squares, the lower row shifted right by two.
  const zigzag: PaperDef = { shape: 'custom', polygon: [[0, 0.2], [0.4, 0.2], [0.4, 0], [1, 0], [1, 0.2], [0.6, 0.2], [0.6, 0.4], [0, 0.4]], sizeCm: [5, 25], front: 'paper.yellow', back: 'paper.purple' };

  it('cuts a non-convex sheet into convex faces along its rows with a seam that is not drawn', () => {
    const s = initialState(zigzag);
    expect(s.FV.length).toBe(2);
    expect(s.FV.map((F) => Math.round(Math.abs(area(F.map((v) => s.V[v]))) * 1e4) / 1e4).sort()).toEqual([0.12, 0.12]);
    const seams = s.EV.map((_, e) => e).filter((e) => isSeam(s, e));
    expect(seams.length).toBe(1);
    expect(s.EV[seams[0]].map((v) => s.V[v][1])).toEqual([0.2, 0.2]);
    // An L (one reflex corner) and a convex sheet.
    expect(convexSeams([[0, 0], [1, 0], [1, 0.5], [0.5, 0.5], [0.5, 1], [0, 1]])).toHaveLength(1);
    expect(convexSeams([[0, 0], [1, 0], [1, 1], [0, 1]])).toHaveLength(0);
  });

  it('folds the zigzag into the tetraflexagon square', () => {
    const s = run(
      [
        foldUnfold({ line: L.through(P.paper(0.2, 0.2), P.paper(0.2, 0.4)), moving: P.paper(0.1, 0.3), name: 'x1' }),
        foldUnfold({ line: L.through(P.paper(0.4, 0.2), P.paper(0.4, 0.4)), moving: P.paper(0.1, 0.3), name: 'x2' }),
        foldUnfold({ line: L.through(P.paper(0.6, 0), P.paper(0.6, 0.2)), moving: P.paper(0.9, 0.1), name: 'x3' }),
        foldUnfold({ line: L.through(P.paper(0.8, 0), P.paper(0.8, 0.2)), moving: P.paper(0.9, 0.1), name: 'x4' }),
        mountain({ line: L.crease('x2'), moving: P.paper(0.1, 0.3) }),
        valley({ line: L.crease('x4'), moving: P.paper(0.9, 0.1) }),
      ],
      initialState(zigzag),
    );
    const rep = checkExpect(s, { flat: { silhouette: [[0.4, 0], [0.8, 0], [0.8, 0.4], [0.4, 0.4]], tol: 0.01 } });
    expect(rep.failures).toEqual([]);
  });
});

describe('fold kernel: frog base petals (R-NYF-1)', () => {
  registerModels([preliminary, frog]);
  const SP = 0.25 + (1 - Math.SQRT1_2) / 2; // the spine of the finished base
  const HINGE = 0.25; // the height of the side corners, where the petal flaps are hinged
  const frogState = () => run(expandSteps([use('origami.base.frog')]).flatMap((x) => x.def.do));
  const corners = ['bl', 'br', 'tl', 'tr'] as const;
  const tipY = (s: FlatState, c: (typeof corners)[number]) => paperToFolded(s, [c.endsWith('l') ? 1e-4 : 1 - 1e-4, c.startsWith('b') ? 1e-4 : 1 - 1e-4])[1];
  const downCount = (s: FlatState) => corners.filter((c) => tipY(s, c) < HINGE).length;
  // Fold the front petal flap down along the line through the side corners.
  const down = valley({ line: L.now([-1, HINGE], [2, HINGE]), moving: P.now(SP + 0.004, 0.45) });
  // Turn one page from left to right about the spine.
  const page = valley({ line: L.now([SP, -2], [SP, 2]), moving: P.now(SP - 0.05, 0.3), layers: 'page' });

  it('tags one petal of the lily as a flap limited by its hinge, though all the tips meet at one point', async () => {
    const { lily, tagPetals } = await import('../src/blocks/origami/models/traditional/lily');
    registerModels([lily]);
    const s = timeline(lily).final;
    // The tips lie on the outline of their faces: the tag starts from the faces that hold the corner.
    const sets = tagPetals().map((op) => op.op === 'tag' && op.name).map((name) => facesOfTag(s, name as string));
    for (const f of sets) expect(f.size).toBeGreaterThan(0);
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) for (const f of sets[i]) expect(sets[j].has(f)).toBe(false);
    expect(sets.reduce((n, f) => n + f.size, 0)).toBeLessThan(s.FV.length / 2);
  });

  it('curls two stacked petals in opposite directions, each by its own bends', async () => {
    const { lily } = await import('../src/blocks/origami/models/traditional/lily');
    const { shapePose } = await import('../src/engine/fold/ops/shape');
    registerModels([lily]);
    const s = timeline(lily).final;
    // The petals lie on one another, so their bend lines coincide: each bend must stay in its own petal.
    const p = shapePose(s, [{ kind: 'curl', flap: 'petal.tl', radius: 0.07 }, { kind: 'curl', flap: 'petal.br', radius: -0.07 }]);
    expect([...p.positions].every(Number.isFinite)).toBe(true);
    const tipZ = (c: Vec2) => {
      const i = p.paper.findIndex((q) => Math.hypot(q[0] - c[0], q[1] - c[1]) < 1e-7);
      return p.positions[3 * i + 2];
    };
    expect(Math.abs(tipZ([0, 1]) - tipZ([1, 0]))).toBeGreaterThan(0.1);
  }, 60000);

  it('starts the shaped pose of the 70-layer lily without faces passing through each other', async () => {
    const { lily } = await import('../src/blocks/origami/models/traditional/lily');
    const { shapePose } = await import('../src/engine/fold/ops/shape');
    const { collisions } = await import('../src/engine/fold/collide');
    const { GAP } = await import('../src/engine/fold/solver/mesh');
    registerModels([lily]);
    const s = timeline(lily).final;
    const p = shapePose(s, [{ kind: 'bend', flap: 'petal.tl', line: L.now([-1, 0], [2, 0]), angle: 1 }]);
    const pos: [number, number, number][] = [];
    for (let i = 0; i < p.positions.length / 3; i++) pos.push([p.positions[3 * i], p.positions[3 * i + 1], p.positions[3 * i + 2]]);
    const tris: [number, number, number][] = [];
    for (let t = 0; t < p.tris.length / 3; t++) tris.push([p.tris[3 * t], p.tris[3 * t + 1], p.tris[3 * t + 2]]);
    const ids = new Map<string, number>();
    const paper = p.paper.map((q) => {
      const k = `${Math.round(q[0] * 1e7)},${Math.round(q[1] * 1e7)}`;
      if (!ids.has(k)) ids.set(k, ids.size);
      return ids.get(k)!;
    });
    expect(collisions({ pos, paper, tris, face: Array.from(p.faceOf) }, undefined, 1, 3 * GAP)).toEqual([]);
  }, 60000);

  it('solves the deep stack of the narrowed lily incrementally to the same layer order as the full solve', async () => {
    const { lily, SP, H } = await import('../src/blocks/origami/models/traditional/lily');
    const { INCREMENTAL } = await import('../src/engine/fold/state');
    registerModels([lily]);
    const tl = timeline(lily);
    const before = tl.steps[tl.steps.length - 2].after;
    // A further narrowing of every layer: the moved half of the 144-face stack turns over, the rest stays.
    const tip = H - ((Math.SQRT2 + 1) / 4 - H);
    const tn = Math.tan(Math.PI / 32);
    const op = valley({ line: L.now([SP, tip], [SP - tn * (H - tip), H]), moving: P.now(SP - 0.05, H - 0.02), layers: 'all' });
    const inc = applyOp(before, op, 90).state;
    INCREMENTAL.on = false;
    let full: FlatState;
    try {
      full = applyOp(before, op, 90).state;
    } finally {
      INCREMENTAL.on = true;
    }
    expect(inc.FV.length).toBe(full.FV.length);
    expect(inc.orders).toEqual(full.orders);
    expect(inc.EA).toEqual(full.EA);
  }, 60000);

  it('keeps an edge that runs along the line from cutting the segment', () => {
    // A face edge on the line, a hair off parallel after rounding, bounds nothing.
    const poly: Vec2[] = [[0.1, 0], [0.3, 0], [0.3, 1], [0.1 + 1e-12, 1]];
    const seg = clipLineToConvex(lineThrough([0.1, -1], [0.1, 2]), poly);
    expect(seg).not.toBeNull();
    expect(Math.abs(seg![0][1] - seg![1][1])).toBeCloseTo(1, 9);
  });

  it('splits the faces of a tagged flap along its hinge with a seam that moves nothing', async () => {
    const { flapFaces } = await import('../src/engine/fold/resolve');
    const s = frogState();
    const hinge = L.now([-1, HINGE], [2, HINGE]);
    const plain = applyOp(s, tag('leg', { flapAt: P.corner('tl'), hinge }), 60).state;
    const split = applyOp(s, tag('leg', { flapAt: P.corner('tl'), hinge, split: true }), 60).state;
    expect(plain.FV.length).toBe(s.FV.length);
    expect(split.FV.length).toBeGreaterThan(s.FV.length);
    // Every face of the split flap lies wholly on the tip's side of the hinge.
    const leg = flapFaces(split, 'leg');
    expect(leg.length).toBeGreaterThan(0);
    for (const f of leg) for (const v of split.FV[f]) expect(split.Vf[v][1]).toBeGreaterThan(HINGE - 1e-7);
    // The seam is flat and not drawn: every paper point stays where it was.
    for (const c of corners) expect(tipY(split, c)).toBeCloseTo(tipY(s, c), 9);
    expect(split.creases.filter((c) => c.seam).length).toBeGreaterThan(0);
  });

  // The diagonal of corner c, from the corner to the centre: the assignment of every edge on it, and
  // whether the faces on its two sides show the same side of the paper.
  const diagonal = (s: FlatState, c: (typeof corners)[number]) => {
    const k: Vec2 = [c.endsWith('l') ? 0 : 1, c.startsWith('b') ? 0 : 1];
    const onIt = (p: Vec2) => Math.abs((p[0] - k[0]) * (0.5 - k[1]) - (p[1] - k[1]) * (0.5 - k[0])) < 1e-9 && Math.hypot(p[0] - k[0], p[1] - k[1]) <= Math.SQRT1_2 + 1e-9 && Math.hypot(p[0] - 0.5, p[1] - 0.5) <= Math.SQRT1_2 + 1e-9;
    const edges = s.EV.map((_, e) => e).filter((e) => onIt(s.V[s.EV[e][0]]) && onIt(s.V[s.EV[e][1]]));
    return { as: edges.map((e) => s.EA[e]), oneFace: edges.every((e) => s.EF[e].length === 2 && s.up[s.EF[e][0]] === s.up[s.EF[e][1]]) };
  };

  it('leaves the front and back petals flat and the inner two folded in half like pages', () => {
    // The four petals lie on four faces around the spine. Every petal is flat when it is folded,
    // but the page turns that reach the next face fold the petal on top in half along its diagonal.
    // So the finished base shows the br petal whole in front and the bl petal whole at the back,
    // while tr and tl lie folded as pages: two pages turned from left to right bring tr whole to
    // the top, and after turning the model over, two pages turned from right to left bring tl.
    const s = frogState();
    for (const c of ['bl', 'br'] as const) {
      const d = diagonal(s, c);
      expect(d.as.length).toBeGreaterThan(0);
      expect(d.as.every((a) => a === 'F')).toBe(true);
      expect(d.oneFace).toBe(true);
    }
    for (const c of ['tl', 'tr'] as const) expect(diagonal(s, c).as.some((a) => a === 'M' || a === 'V')).toBe(true);
    const pageLeft = valley({ line: L.now([SP, -2], [SP, 2]), moving: P.now(SP + 0.05, 0.3), layers: 'page' });
    const tr = run([page, page], s);
    expect(diagonal(tr, 'tr').as.every((a) => a === 'F')).toBe(true);
    const tl = run([turnOver(), pageLeft, pageLeft], s);
    expect(diagonal(tl, 'tl').as.every((a) => a === 'F')).toBe(true);
  });

  it('ends as a narrow diamond with all four corners at the top point', () => {
    const s = frogState();
    for (const c of corners) expect(tipY(s, c)).toBeCloseTo((Math.SQRT2 + 1) / 4, 3);
  });

  it('folds the four petal flaps down one at a time, turning two pages between them', () => {
    let s = frogState();
    const plan: Op[] = [down, page, page, down, turnOver(), down, page, page, down];
    let expected = 0;
    plan.forEach((op, i) => {
      s = applyOp(s, op, 100 + i).state;
      if (op === down) expect(downCount(s)).toBe(++expected);
    });
    expect(expected).toBe(4);
  });

  it('narrows the four petal flaps page by page after a half turn (R-TRAD2-C1)', () => {
    // After the half turn the petal flaps hang from the side corners to the bottom point.
    const yTip = (Math.SQRT2 - 1) / 4;
    const ySide = Math.SQRT1_2 - HINGE;
    const tn = Math.tan(Math.PI / 16);
    // Fold a lower edge of the front petal flap to the spine (the line halves the 22.5° at the tip).
    const narrow = (sg: -1 | 1, reach: number) =>
      valley({ line: L.now([SP, yTip], [SP + sg * tn * (ySide - yTip), ySide]), moving: P.now(SP + sg * reach, ySide - 0.02), layers: { top: 1 } });
    const pageTo = (dx: number) => valley({ line: L.now([SP, -2], [SP, 2]), moving: P.now(SP + dx, 0.5), layers: 'page' });
    let s = run([rotate({ deg: 180 })], frogState());
    const width = (t: FlatState) => Math.max(...t.Vf.map((v) => v[0])) - Math.min(...t.Vf.map((v) => v[0]));
    const w0 = width(s);
    const plan: Op[] = [narrow(-1, 0.12), narrow(1, 0.12), pageTo(0.05), pageTo(0.05), narrow(-1, 0.12), narrow(1, 0.12), turnOver(), narrow(-1, 0.12), narrow(1, 0.12), pageTo(-0.05), pageTo(-0.05), narrow(-1, 0.12), narrow(1, 0.078)];
    plan.forEach((op, i) => {
      s = applyOp(s, op, 200 + i).state;
    });
    // With all four flaps narrowed on both sides, the outline is narrower on both sides of the spine.
    expect(width(s)).toBeLessThan(w0 - 0.1);
    expect(Math.min(...s.Vf.map((v) => v[0]))).toBeGreaterThan(SP - 0.1);
    expect(Math.max(...s.Vf.map((v) => v[0]))).toBeLessThan(SP + 0.1);
  });
});

describe('a single flap of a collapsed base', () => {
  // The water strider's base: four leg flaps from the corners stacked on one axis, tips at (1, 0).
  // The collapse stacks the bottom-left leg around the other flaps.
  const base = () => timeline(designWaterStrider).steps[2].after;
  const tips = (s: FlatState) => (['bl', 'br', 'tl', 'tr'] as const).map((c) => paperToFolded(s, { bl: [0, 0], br: [1, 0], tl: [0, 1], tr: [1, 1] }[c] as Vec2));
  const knee = L.now([0.8, -1], [0.8, 1]);

  it('a fold of the top layer takes every flap held between the leg\'s layers', () => {
    const r = applyOp(base(), valley({ line: knee, moving: P.corner('bl'), layers: { top: 1 } }), 9);
    for (const t of tips(r.state)) expect(t[0]).toBeCloseTo(0.6, 6);
  });

  it("layers: 'flap' folds that leg alone: the other flaps move aside and keep their places", () => {
    const s = base();
    const r = applyOp(s, valley({ line: knee, moving: P.corner('bl'), layers: 'flap' }), 9);
    const [bl, br, tl, tr] = tips(r.state);
    expect(bl[0]).toBeCloseTo(0.6, 6);
    for (const t of [br, tl, tr]) expect(t[0]).toBeCloseTo(1, 6);
    // The leg's layers held the other flaps, so it cannot turn rigidly: the solver animates the swing.
    expect(r.plan.anim.kind).toBe('solver');
    // Only the leg's faces moved, and the crease lines of the base did not change.
    expect(r.plan.anim.moving?.length).toBe(4);
    expect(r.state.FV.length).toBe(s.FV.length + 4);
  });

  it("layers: 'flap' turns a leg over its hinge like a page, then folds it again on its own", () => {
    let s = base();
    s = applyOp(s, valley({ line: L.now([0.5, -1], [0.5, 1]), moving: P.corner('bl'), layers: 'flap' }), 9).state;
    expect(tips(s)[0][0]).toBeCloseTo(0, 6);
    s = applyOp(s, valley({ line: L.now([0.3, 0], [0.2, 0.0414]), moving: P.corner('bl'), layers: 'flap' }), 10).state;
    const [bl, br, tl, tr] = tips(s);
    expect(bl[1]).toBeGreaterThan(0.05);
    for (const t of [br, tl, tr]) expect(t).toEqual([expect.closeTo(1, 6), expect.closeTo(0, 6)]);
  });

  it('a leg whose layers lie free folds rigidly', () => {
    let s = base();
    s = applyOp(s, valley({ line: L.now([0.5, -1], [0.5, 1]), moving: P.corner('bl'), layers: 'flap' }), 9).state;
    const r = applyOp(s, valley({ line: L.now([0.2, -1], [0.2, 1]), moving: P.corner('bl'), layers: 'flap' }), 10);
    expect(r.plan.anim.kind).toBe('rigid');
    expect(tips(r.state)[0][0]).toBeCloseTo(0.4, 6);
  });
});

describe('collapse that the hands make by pulling (paper boat)', () => {
  it('opens the second square into the same flat boat as a reverse fold of the right-angle corner, with two open arrows', () => {
    registerModels([paperHat, paperBoat]);
    const steps = expandSteps(paperBoat.steps);
    const ops = steps.flatMap((x) => x.def.do);
    const pullAt = ops.findIndex((o) => o.op === 'collapse' && !!o.pull);
    expect(pullAt).toBeGreaterThan(0);
    let s = initialState(paperBoat.paper);
    let tri = s;
    let plan: ReturnType<typeof applyOp>['plan'] | undefined;
    ops.slice(0, pullAt + 1).forEach((op, i) => {
      if (i === pullAt - 2) tri = s;
      const r = applyOp(s, op, i);
      if (i === pullAt) plan = r.plan;
      s = r.state;
    });
    expect(plan!.marks.filter((m) => m.symbol === 'arrow-open')).toHaveLength(2);
    // The triangle before the second square, with its right-angle corner pushed in at 2/3 of the altitude.
    const W = Math.SQRT1_2;
    const S = 0.5 - W / 2;
    const k = 2 / 3;
    const RX = S + k * (W / 4);
    const RY = W / 2 - k * (W / 4);
    const reversed = applyOp(tri, insideReverse({ line: L.now([RX, RY], [RX + 0.1, RY + 0.1]), moving: P.now(S + 0.015, W / 2 - 0.015) }), pullAt - 2).state;
    expect(statesEqual(s, reversed).equal).toBe(true);
  });
});

describe('house roof: one layer swings about a hinge while the corner of both layers turns inside (P1 item 14)', () => {
  // Weaver 1893, p. 8: the stacks after the barn collapse, top first, as paper points of each layer.
  const stackAt = (s: FlatState, q: Vec2): string[] =>
    facesAt(s, q).map((f) => foldedToPaper(s, f, q)).map((p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`);
  it('folds the barn and then the house with the layer order of the 1893 diagram', () => {
    const steps = expandSteps(house.steps);
    const ops = steps.flatMap((x) => x.def.do);
    const barnAt = ops.findIndex((o) => o.op === 'collapse');
    let s = initialState(house.paper);
    ops.slice(0, barnAt + 1).forEach((op, i) => {
      s = applyOp(s, op, i).state;
    });
    // Left half of the roof: front corner, front lower-left triangle, front column 3, back column 3.
    expect(stackAt(s, [0.7, 0.3])).toEqual(['0.95,0.55', '0.80,0.70', '0.70,0.70', '0.70,0.30']);
    // Right half of the roof: back corner over the back lower-left triangle.
    expect(stackAt(s, [0.8, 0.3])).toEqual(['0.95,0.45', '0.80,0.30']);
    // The walls: the front lower-right square turned over onto column 3; the back alone on the right.
    expect(stackAt(s, [0.6, 0.1])).toEqual(['0.90,0.90', '0.60,0.90', '0.60,0.10']);
    expect(stackAt(s, [0.9, 0.1])).toEqual(['0.90,0.10']);
    ops.slice(barnAt + 1).forEach((op, i) => {
      s = applyOp(s, op, barnAt + 1 + i).state;
    });
    // The left corner reversed inside: front, front corner, back corner, back.
    expect(stackAt(s, [0.1, 0.3])).toEqual(['0.10,0.70', '0.05,0.65', '0.05,0.35', '0.10,0.30']);
    expect(checkExpect(s, house.expect!).failures).toEqual([]);
  });
});

describe('squash by hand: the layers move as the hand moves them', () => {
  // The hand ways to the two square bases: fold the square in half twice, squash the top flap,
  // turn over and squash the other one. The diagonal fold twice gives the preliminary base; the
  // edge-to-edge fold twice gives the waterbomb base.
  const preliminaryByHand = (): Op[] => [
    valley({ line: L.diag('a'), moving: P.corner('br') }),
    valley({ line: L.now([0, 1], [0.5, 0.5]), moving: P.corner('bl') }),
    squash({ moving: P.now(0.7, 0.9), line: L.now([0.5, 0.5], [0.5, 1]) }),
    turnOver(),
    squash({ moving: P.now(0.3, 0.9), line: L.now([0.5, 0.5], [0.5, 1]) }),
  ];
  const waterbombByHand = (): Op[] => [
    valley({ line: L.now([0, 0.5], [1, 0.5]), moving: P.now(0.5, 0.1) }),
    valley({ line: L.now([0.5, 0.5], [0.5, 1]), moving: P.now(0.1, 0.75) }),
    squash({ moving: P.now(0.9, 0.6), line: L.now([0.5, 0.5], [1, 1]) }),
    turnOver(),
    squash({ moving: P.now(0.1, 0.6), line: L.now([0.5, 0.5], [0, 1]) }),
  ];
  const finalOf = (m: typeof preliminary) => {
    registerModels([m]);
    return timeline(m).steps.at(-1)!.after;
  };

  it('the hand way gives the same preliminary base as the collapse', () => {
    const s = run(preliminaryByHand());
    expect(statesEqual(s, finalOf(preliminary), { mirror: true }).equal).toBe(true);
    // After the first squash only one side is done, and the state is not yet the base.
    const one = run(preliminaryByHand().slice(0, 3));
    expect(statesEqual(one, finalOf(preliminary), { mirror: true }).equal).toBe(false);
  });

  it('the hand way gives the same waterbomb base as the collapse', () => {
    const s = run(waterbombByHand());
    expect(statesEqual(s, finalOf(waterbomb), { mirror: true }).equal).toBe(true);
  });

  it('the hand versions in the catalogue end in their bases, turned the same way', () => {
    for (const [m, id] of [[preliminary, 'origami.base.preliminary.by-hand'], [waterbomb, 'origami.base.waterbomb.by-hand']] as const) {
      registerModels([m]);
      const alt = timeline(m, id).steps.at(-1)!.after;
      expect(statesEqual(alt, finalOf(m), { mirror: true }).equal, id).toBe(true);
      // The closed point (the centre of the sheet) is at the top, as in the collapsed base.
      const top = Math.max(...alt.Vf.map((p) => p[1]));
      expect(paperToFolded(alt, [0.5, 0.5])[1], id).toBeCloseTo(top, 6);
    }
  });

  // Each squash moves through space: the solver drives every fold angle from its value before the
  // step to its value after, and no two faces pass through each other on the way.
  const posesOf = (ops: Op[], at: number) => {
    let s = initialState(PAPER);
    for (let i = 0; i < at; i++) s = applyOp(s, ops[i], i).state;
    const r = applyOp(s, ops[at], at);
    expect(r.plan.anim.kind).toBe('solver');
    const anim = keyframes(s, r.state, r.plan.anim, 16);
    const tris: [number, number, number][] = [];
    for (let t = 0; t < anim.tris.length; t += 3) tris.push([anim.tris[t], anim.tris[t + 1], anim.tris[t + 2]]);
    return anim.frames.map((fr): Pose => ({
      pos: Array.from({ length: fr.length / 3 }, (_, v) => [fr[3 * v], fr[3 * v + 1], fr[3 * v + 2]] as [number, number, number]),
      paper: Array.from({ length: fr.length / 3 }, (_, v) => v),
      tris,
      face: Array.from(anim.faceOf),
    }));
  };
  const height = (p: Pose) => Math.max(...p.pos.map((q) => Math.abs(q[2])));

  for (const [name, ops] of [['preliminary', preliminaryByHand], ['waterbomb', waterbombByHand]] as const) {
    for (const at of [2, 4]) {
      it(`the ${name} base by hand: squash ${at === 2 ? 'one' : 'two'} rises out of the plane and folds flat without the paper passing through itself`, () => {
        const poses = posesOf(ops(), at);
        expect(height(poses[8])).toBeGreaterThan(0.05);
        // Solver poses keep stacked layers a gap apart only approximately (their hinges have no
        // thickness), so the check passes a few layer gaps, as the catalogue test does.
        for (let k = 1; k < poses.length - 1; k++) expect(collisions(poses[k], undefined, 1, 3 * GAP), `frame ${k}`).toEqual([]);
      });
    }
  }
});

describe('L.crease on a crease whose ends fold onto one point (a diagonal of a blintzed sheet)', () => {
  // All four corners of the blintzed sheet lie at its centre, so both ends of the diagonal 'diag-a'
  // land on one point. The line must run along the folded diagonal and not fall back to an arbitrary direction.
  registerModels([blintz]);
  const precreased = (): FlatState =>
    run([foldUnfold({ line: O1(P.now(0.5, 0), P.now(0.5, 1)), moving: P.now(0.8, 0.5), layers: 'all', name: 'axis' })], run([...expandSteps([{ use: 'origami.base.blintz' }]).flatMap((x) => x.def.do), turnOver()]));
  it('finds the diagonal where the folded sheet holds it', () => {
    const s = precreased();
    for (const tag of ['diag-a', 'diag-b']) {
      const ln = resolveLine(s, L.crease(tag));
      const [a, b] = ln.seg!;
      close(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.SQRT1_2);
      close(Math.abs(ln.d[0] * ln.d[1]), 0.5);
      close(side(ln, [0.5, 0.5]), 0);
    }
  });
  it('collapses the blintzed sheet into a square base along both diagonals and one axis', () => {
    const base = run([collapse({ creases: [{ line: L.crease('diag-a'), assign: 'V' }, { line: L.crease('diag-b'), assign: 'V' }, { line: L.crease('axis'), assign: 'M' }] })], precreased());
    // A square with half the blintzed sheet's side: a quarter of its area, every point under eight layers.
    const loops = silhouette(base).loops;
    expect(loops.length).toBe(1);
    expect(loops[0].length).toBe(4);
    close(outlineArea(base), 0.125);
    const [lo, hi] = [0, 1].map((k) => loops[0].reduce((m, p) => (k ? Math.max(m, p[0]) : Math.min(m, p[0])), k ? -Infinity : Infinity));
    const [ylo, yhi] = [0, 1].map((k) => loops[0].reduce((m, p) => (k ? Math.max(m, p[1]) : Math.min(m, p[1])), k ? -Infinity : Infinity));
    expect(layers(base, [(lo + hi) / 2 + 0.01, (ylo + yhi) / 2 + 0.02])).toBe(8);
    // Folding both diagonals the same way as the axis breaks Maekawa's rule at the centre.
    expect(() => run([collapse({ creases: [{ line: L.crease('diag-a'), assign: 'V' }, { line: L.crease('diag-b'), assign: 'V' }, { line: L.crease('axis'), assign: 'V' }] })], precreased())).toThrow();
  });
});

describe('collapse with a preferred layer order (stack)', () => {
  // A blintzed sheet collapsed flaps outside into a square base (as for the sanbo): the crease
  // pattern allows two blintz flaps either against their own faces or wrapped round the outside.
  registerModels([blintz]);
  const precreased = (): FlatState =>
    run([foldUnfold({ line: O1(P.now(0.5, 0), P.now(0.5, 1)), moving: P.now(0.8, 0.5), layers: 'all', name: 'axis' })], run(expandSteps([{ use: 'origami.base.blintz' }]).flatMap((x) => x.def.do)));
  const creases = [{ line: L.crease('diag-a'), assign: 'M' as const }, { line: L.crease('diag-b'), assign: 'M' as const }, { line: L.crease('axis'), assign: 'V' as const }];
  // Flap halves (corners (1, 0) and (1, 1)) and the sheet faces they are hinged to.
  const pairs: [Vec2, Vec2][] = [[[0.75, 0.08], [0.58, 0.25]], [[0.75, 0.92], [0.58, 0.75]]];
  /** How many layers lie between a flap and its own face where the flap is. */
  const between = (s: FlatState, flap: Vec2, own: Vec2): number => {
    const f = faceAtPaper(s, flap), g = faceAtPaper(s, own);
    const at = facesAt(s, paperToFolded(s, flap));
    expect(at).toContain(g);
    const [lo, hi] = [Math.min(s.z[f], s.z[g]), Math.max(s.z[f], s.z[g])];
    return at.filter((h) => s.z[h] > lo && s.z[h] < hi).length;
  };
  it('wraps a flap round the other layers when nothing says otherwise', () => {
    const s = run([collapse({ creases })], precreased());
    expect(pairs.some(([a, b]) => between(s, a, b) > 0)).toBe(true);
  });
  it('keeps each flap against its own face when stack asks for it', () => {
    const inner: Vec2[][] = [[[0.25, 0.25], [0.5, 0.5], [0.25, 0.75], [0, 0.5]], [[0, 0], [0.5, 0], [0, 0.5]], [[0.5, 0], [0.5, 0.5], [0.25, 0.25]], [[0, 0.5], [0.5, 1], [0, 1]], [[0.5, 0.5], [0.5, 1], [0.25, 0.75]]];
    const stack = [
      { above: inner.slice(0, 3), below: [[[0.5, 0], [1, 0], [0.75, 0.25]] as Vec2[]] },
      { above: [inner[0], ...inner.slice(3)], below: [[[0.75, 0.75], [1, 1], [0.5, 1]] as Vec2[]] },
    ];
    const s = run([collapse({ creases, stack })], precreased());
    for (const [a, b] of pairs) expect(between(s, a, b)).toBe(0);
    close(outlineArea(s), 0.125);
  });
});

describe('fold kernel: two-layer tips (R-NYF-6)', () => {
  const half = valley({ line: L.diag('a'), moving: P.corner('tl') });
  const tipLine = O1(P.paper(0.75, 0), P.paper(1, 0.25));
  const sidesAt = (s: FlatState, p: Vec2) => facesAt(s, paperToFolded(s, p)).map((f) => (s.up[f] ? 'F' : 'B')).join('');

  it('an outside reverse named by a paper point turns both layers of a doubled tip inside out', () => {
    const byPaper = run([half, outsideReverse({ line: tipLine, moving: P.corner('br') })]);
    const byPlace = run([half, outsideReverse({ line: tipLine, moving: P.now(0.97, 0.03) })]);
    // Four layers at the tip: the two turned tip layers wrap the two layers of the flap, so the
    // inner colour shows on both faces (the berry or the nose).
    expect(sidesAt(byPaper, [0.97, 0.02])).toBe('FBFB');
    expect(sidesAt(byPaper, [0.97, 0.02])).toBe(sidesAt(byPlace, [0.97, 0.02]));
  });

  it('an inside reverse named by a paper point turns both layers in between', () => {
    const s = run([half, insideReverse({ line: tipLine, moving: P.corner('br') })]);
    expect(sidesAt(s, [0.97, 0.02])).toBe('BFBF');
  });

  it('a crimp across a strip folded in half steps both layers symmetrically', () => {
    const strip = valley({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl') });
    const s = run([strip, crimp({ moving: P.corner('br'), lineA: O1(P.paper(0.6, 0), P.paper(0.65, 0.5)), lineB: O1(P.paper(0.7, 0), P.paper(0.8, 0.5)) })]);
    const q = paperToFolded(s, [0.65, 0.1]);
    const st = facesAt(s, q).map((f) => s.up[f]);
    expect(st).toHaveLength(6);
    // The lower half is the mirror image of the upper half: same layers in reverse order, sides flipped.
    expect(st.slice(3)).toEqual(st.slice(0, 3).reverse().map((u) => !u));
  });
});

describe('fold kernel: tucks and bevels (R-NYF-5, R-NYF-4)', () => {
  it('a mountain fold of the top layer behind itself is a tuck and is animated by the solver', () => {
    const half = run([valley({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl') })]);
    const r = applyOp(half, mountain({ line: O1(P.paper(0.7, 0), P.paper(1, 0.3)), moving: P.corner('br'), layers: { top: 1 } }), half.step);
    expect(r.plan.anim.kind).toBe('solver');
    // The tucked corner of the top layer (paper corner tr) lies between the two layers.
    const q = paperToFolded(r.state, [0.97, 0.97]);
    const at = facesAt(r.state, q);
    expect(at).toHaveLength(3);
    expect(reverseSide(r.state, r.plan.anim.moving!)).toBe('inside');
  });

  it('two bevels meet at one point of the edge, and the second folds the first one where it crosses it', () => {
    const b1 = mountain({ line: O1(P.paper(0, 0.4), P.paper(0.3, 0)), moving: P.corner('bl') });
    const s1 = run([b1]);
    const r = applyOp(s1, mountain({ line: O1(P.paper(0, 0.4), P.paper(0.5, 0.15)), moving: P.paper(0.02, 0.3) }), s1.step);
    // Only the sheet below the second line and the part of the first bevel there move.
    expect(r.plan.anim.moving).toHaveLength(2);
    const out = silhouette(r.state).loops[0];
    expect(out.some((p) => Math.hypot(p[0], p[1] - 0.4) < 1e-6)).toBe(true);
    expect(outlineArea(r.state)).toBeGreaterThan(0.75);
  });
});
