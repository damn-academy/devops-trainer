// Kernel tests of the fold engine: references, Huzita–Justin operations and
// the operations that build the classic bases, each checked by the shape it
// must give (outline area, layer counts, outline vertices).
import { describe, expect, it } from 'vitest';
import { axiom1, axiom2, axiom3, axiom5, axiom6, O1, O2, O3 } from '../src/engine/fold/axioms';
import { silhouette } from '../src/engine/fold/check/shape';
import { collisions, convexOverlap, flatPose, reverseSide, rigidPose } from '../src/engine/fold/collide';
import { area, lineAngle, lineThrough, reflect, side } from '../src/engine/fold/geom';
import { applyOp } from '../src/engine/fold/ops/apply';
import { collapse, foldUnfold, insideReverse, mountain, petal, squash, tag, turnOver, valley } from '../src/engine/fold/ops';
import { bird } from '../src/blocks/origami/models/bases/bird';
import { kite } from '../src/blocks/origami/models/bases/kite';
import { preliminary } from '../src/blocks/origami/models/bases/preliminary';
import { expandSteps, registerModels } from '../src/engine/fold/seq';
import { L, P } from '../src/engine/fold/refs';
import { facesAt, initialState } from '../src/engine/fold/state';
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
    const free = (hinges: 'common' | 'layers') => {
      for (let t = 1; t < 16; t++) if (collisions(rigidPose(r.state, r.plan.anim, t / 16, undefined, hinges), undefined, 1).length) return false;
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
    const r = applyOp(s1, insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.15), P.on(L.through(P.corner('tr'), P.corner('br')), 0.4)), moving: P.corner('tr') }), s1.step);
    expect(before.size).toBeGreaterThan(0);
    expect(where(r.state)).toEqual(before);
    expect(r.plan.anim.moving!.every((f) => !hasPaperVertex(r.state, f, [0, 0]))).toBe(true);
  });
});
