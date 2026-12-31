// @vitest-environment jsdom
// Checks of the fold engine: crease-pattern theorems (§8.2), constructions
// (§8.3), state equality (§8.1), expected shapes (§9.3) and the
// self-intersection test of 3D poses (§9.2).
import { describe, expect, it } from 'vitest';
import { bigLittleBig, crimpsAway, globalFlat, kawasaki, localFlat, maekawa, vertexFlat } from '../src/engine/fold/check/cp';
import { goalReached, runConstruct, solutions, startBoard } from '../src/engine/fold/check/construct';
import { checkExpect, silhouette } from '../src/engine/fold/check/shape';
import { sheetSymmetries, statesEqual } from '../src/engine/fold/check/state-equal';
import type { ConstructTaskDef, CpAssign, CpDef, Pt } from '../src/engine/fold/check/types';
import { trianglesIntersect, type Vec3 } from '../src/engine/fold/collide';
import { widget as cpWidget } from '../src/engine/fold/widgets/cp';
import { widget as constructWidget } from '../src/engine/fold/widgets/construct';
import type { NewEvent, WidgetCtx } from '../src/core/types';
import { applyOp } from '../src/engine/fold/ops/apply';
import { mountain, rotate, turnOver, valley } from '../src/engine/fold/ops';
import { L, P } from '../src/engine/fold/refs';
import { initialState } from '../src/engine/fold/state';
import type { FlatState, Op, PaperDef } from '../src/engine/fold/types';

const PAPER: PaperDef = { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.white' };
const run = (ops: Op[]): FlatState => ops.reduce((s, op, i) => applyOp(s, op, i).state, initialState(PAPER));

/** One interior vertex at the centre with creases to the border in the given directions (degrees). */
function radial(degs: number[], as: string, c: Pt = [0.5, 0.5]): CpDef {
  const ray = (d: number): Pt => {
    const dx = Math.cos((d * Math.PI) / 180);
    const dy = Math.sin((d * Math.PI) / 180);
    let t = Infinity;
    if (dx > 1e-12) t = Math.min(t, (1 - c[0]) / dx);
    if (dx < -1e-12) t = Math.min(t, -c[0] / dx);
    if (dy > 1e-12) t = Math.min(t, (1 - c[1]) / dy);
    if (dy < -1e-12) t = Math.min(t, -c[1] / dy);
    const r = (x: number) => Math.min(1, Math.max(0, Math.abs(x) < 1e-12 ? 0 : Math.abs(x - 1) < 1e-12 ? 1 : x));
    return [r(c[0] + t * dx), r(c[1] + t * dy)];
  };
  return { vertices: [c, ...degs.map(ray)], creases: degs.map((_, i) => [0, i + 1, as[i] as CpAssign]) };
}

describe('crease patterns (§8.2)', () => {
  it('Maekawa: three mountains and one valley pass, two and two fail', () => {
    expect(maekawa(radial([0, 90, 180, 270], 'MVMM'), 0).ok).toBe(true);
    expect(maekawa(radial([0, 90, 180, 270], 'MMVV'), 0).ok).toBe(false);
    // With unassigned creases the check asks whether some assignment can still work.
    expect(maekawa(radial([0, 90, 180, 270], 'MMUU'), 0).ok).toBe(true);
    expect(maekawa(radial([0, 90, 180, 270], 'MMVV'), 1).ok).toBe(true);
  });
  it('Kawasaki: alternate sectors must each sum to 180°', () => {
    expect(kawasaki(radial([0, 90, 135, 225], 'MMVM'), 0).ok).toBe(true);
    const bad = kawasaki(radial([0, 60, 180, 240], 'MMVM'), 0);
    expect(bad.ok).toBe(false);
    expect(bad.deviation).toBeGreaterThan(1);
    expect(kawasaki(radial([0, 120, 240], 'MMV'), 0).ok).toBe(false);
  });
  it('big–little–big: the narrow sector between two wider ones needs a mountain and a valley', () => {
    expect(bigLittleBig(radial([0, 90, 135, 225], 'MMVM'), 0).ok).toBe(true);
    const r = bigLittleBig(radial([0, 90, 135, 225], 'VMMM'), 0);
    expect(r.ok).toBe(false);
    expect(r.bad).toEqual([1]);
  });
  it('one vertex: the crimp test decides, and fills in unassigned creases', () => {
    expect(vertexFlat(radial([0, 90, 135, 225], 'MMVM'), 0).ok).toBe(true);
    const blb = vertexFlat(radial([0, 90, 135, 225], 'VMMM'), 0);
    expect(blb.ok).toBe(false);
    expect(blb.theorem).toBe('big-little-big');
    const free = vertexFlat(radial([0, 90, 135, 225], 'UUUU'), 0);
    expect(free.ok).toBe(true);
    expect(free.assignment).toHaveLength(4);
    expect(vertexFlat(radial([0, 60, 180, 240], 'MMVM'), 0).theorem).toBe('kawasaki');
    expect(crimpsAway([Math.PI, Math.PI], ['M', 'M'])).toBe(true);
    expect(crimpsAway([Math.PI, Math.PI], ['M', 'V'])).toBe(false);
  });
  it('local and global flat-foldability of whole patterns', () => {
    expect(localFlat(radial([0, 90, 180, 270], 'MVMM')).ok).toBe(true);
    const loc = localFlat(radial([0, 60, 180, 240], 'MMVM'));
    expect(loc.ok).toBe(false);
    expect(loc.failures[0].theorem).toBe('kawasaki');
    expect(loc.failures[0].message?.ru).toContain('Кавасаки');
    const ok = globalFlat(radial([0, 90, 180, 270], 'MVMM'));
    expect(ok.ok).toBe(true);
    const diag: CpDef = { vertices: [[0, 0], [1, 1]], creases: [[0, 1, 'V']] };
    expect(globalFlat(diag).ok).toBe(true);
    expect(globalFlat(radial([0, 90, 180, 270], 'MMVV')).ok).toBe(false);
    // Too many creases for the time budget: unknown, never «wrong».
    const many: CpDef = { vertices: [], creases: [] };
    for (let i = 0; i < 401; i++) {
      many.vertices.push([i / 401, 0], [i / 401, 1]);
      many.creases.push([2 * i, 2 * i + 1, 'V']);
    }
    expect(globalFlat(many).ok).toBe(null);
  });
});

describe('constructions (§8.3)', () => {
  const task = (goal: ConstructTaskDef['goal'], reference: ConstructTaskDef['reference']): ConstructTaskDef => ({
    id: 't',
    title: { ru: 'т', en: 't' },
    prompt: { ru: 'т', en: 't' },
    explain: { ru: 'т', en: 't' },
    concepts: [],
    level: 1,
    goal,
    reference,
  });
  it('the centre is the crossing of the two diagonals', () => {
    const t = task({ kind: 'point', at: [0.5, 0.5], label: { ru: 'центр', en: 'centre' } }, [
      { op: 'O1', args: ['bl', 'tr'] },
      { op: 'O1', args: ['br', 'tl'] },
    ]);
    const r = runConstruct(t);
    expect(r.error).toBeUndefined();
    expect(r.reached).toBe(true);
    expect(r.folds).toBe(2);
    expect(runConstruct(t, [{ op: 'O1', args: ['bl', 'tr'] }]).reached).toBe(false);
  });
  it('the corner onto the midpoint of the top edge creases the right edge at 5/8', () => {
    const t = task({ kind: 'point', at: [1, 5 / 8], label: { ru: 'точка', en: 'point' } }, [
      { op: 'O2', args: ['tl', 'tr'], name: 'mid' },
      { op: 'O2', args: ['br', 'x(mid,top)'], name: 'haga' },
    ]);
    const r = runConstruct(t);
    expect(r.error).toBeUndefined();
    expect(r.lines).toHaveLength(2);
    expect(r.reached).toBe(true);
  });
  it('a line goal and the pick order of O3 solutions', () => {
    const b = startBoard({});
    const sols = solutions(b, 'O3', [b.lines[0].line, b.lines[3].line]);
    // Bottom and left edges meet at the corner: only the diagonal crosses the sheet.
    expect(sols).toHaveLength(1);
    const t = task({ kind: 'line', through: [[0, 0], [1, 1]], label: { ru: 'диагональ', en: 'diagonal' } }, [{ op: 'O3', args: ['bottom', 'left'] }]);
    expect(runConstruct(t).reached).toBe(true);
    expect(goalReached(startBoard({}), t.goal)).toBe(false);
    const bad = runConstruct(t, [{ op: 'O3', args: ['bottom', 'nowhere'] }]);
    expect(bad.error?.reason).toContain('nowhere');
  });
});

describe('state equality (§8.1)', () => {
  const vA = () => run([valley({ line: L.diag('a'), moving: P.corner('br') })]);
  const vB = () => run([valley({ line: L.diag('b'), moving: P.corner('bl') })]);
  it('a state equals itself and its rotation', () => {
    expect(statesEqual(vA(), vA()).equal).toBe(true);
    expect(statesEqual(vA(), run([valley({ line: L.diag('a'), moving: P.corner('br') }), rotate({ deg: 90 })])).equal).toBe(true);
  });
  it('the other diagonal is the same fold because the corners cannot be told apart', () => {
    expect(sheetSymmetries(initialState(PAPER).sheet)).toHaveLength(8);
    expect(statesEqual(vA(), vB()).equal).toBe(true);
    const strict = statesEqual(vA(), vB(), { paperSymmetry: false });
    expect(strict.equal).toBe(false);
    expect(strict.failed).toBe('faces');
  });
  it('turning over is allowed unless forbidden; a mountain fold is not a valley fold', () => {
    const kite: Op[] = [
      valley({ line: L.foldEdgeTo(L.edge('bottom'), L.diag('a'), 0), moving: P.mid('bottom') }),
      valley({ line: L.foldEdgeTo(L.edge('left'), L.diag('a'), 0), moving: P.mid('left') }),
    ];
    const over = run([...kite, turnOver()]);
    expect(statesEqual(run(kite), over).equal).toBe(true);
    expect(statesEqual(run(kite), over, { turnOver: false }).equal).toBe(false);
    // A triangle folded in half looks the same from both sides, so even without turning over it matches.
    expect(statesEqual(vA(), run([valley({ line: L.diag('a'), moving: P.corner('br') }), turnOver()]), { turnOver: false }).equal).toBe(true);
    const m = run([mountain({ line: L.diag('a'), moving: P.corner('br') })]);
    expect(statesEqual(vA(), m).equal).toBe(false);
  });
  it('a different outline fails on the silhouette', () => {
    const r = statesEqual(vA(), initialState(PAPER));
    expect(r.equal).toBe(false);
    expect(r.failed).toBe('silhouette');
    expect(r.message?.ru).toBeTruthy();
  });
});

describe('expected shape (§9.3)', () => {
  it('matches the declared silhouette after the best motion, mirror included', () => {
    const s = run([valley({ line: L.diag('a'), moving: P.corner('br') })]);
    expect(silhouette(s).loops).toHaveLength(1);
    const tri = checkExpect(s, { flat: { silhouette: [[0, 0], [1, 1], [0, 1]] }, points: { br: [0, 1] }, layersAt: [{ at: [0.25, 0.75], count: 2 }] });
    expect(tri.failures).toEqual([]);
    const moved = checkExpect(s, { flat: { silhouette: [[2, 0], [3, 0], [3, 1]] } });
    expect(moved.ok).toBe(true);
    const wrong = checkExpect(s, { flat: { silhouette: [[0, 0], [1, 0], [1, 1], [0, 1]] } });
    expect(wrong.ok).toBe(false);
    expect(wrong.failures[0]).toContain('silhouette');
    const pts = checkExpect(s, { flat: { silhouette: [[0, 0], [1, 1], [0, 1]] }, points: { br: [1, 0] } });
    expect(pts.ok).toBe(false);
  });
  it('checks the extents of a 3D pose', () => {
    const s = initialState(PAPER);
    const pose = { positions: [[0, 0, 0], [1, 0, 0], [1, 1, 0.5], [0, 1, 0.5]] as [number, number, number][] };
    expect(checkExpect(s, { flat: { silhouette: s.sheet }, pose: { bbox: [1, 1.118, 0], tol: 0.01 } }, pose).ok).toBe(true);
    expect(checkExpect(s, { flat: { silhouette: s.sheet }, pose: { bbox: [1, 1, 1] } }, pose).ok).toBe(false);
    expect(checkExpect(s, { flat: { silhouette: s.sheet }, pose: { bbox: [1, 1, 1] } }).ok).toBe(false);
  });
});

describe('self-intersection (§9.2)', () => {
  const T = (a: Vec3, b: Vec3, c: Vec3): [Vec3, Vec3, Vec3] => [a, b, c];
  it('crossing triangles intersect, separated and touching ones do not', () => {
    const A = T([0, 0, 0], [1, 0, 0], [0, 1, 0]);
    expect(trianglesIntersect(A, T([0.2, 0.2, -1], [0.2, 0.2, 1], [0.3, 0.3, 1]))).not.toBeNull();
    expect(trianglesIntersect(A, T([0, 0, 0.01], [1, 0, 0.01], [0, 1, 0.01]))).toBeNull();
    expect(trianglesIntersect(A, T([1, 0, 0], [2, 0, 0], [1, 1, 0]))).toBeNull();
    // Coplanar overlap is an intersection.
    expect(trianglesIntersect(A, T([0.1, 0.1, 0], [0.5, 0.1, 0], [0.1, 0.5, 0]))).not.toBeNull();
  });
});

describe('widgets fold.cp and fold.construct', () => {
  const ctxOf = (events: NewEvent[]): WidgetCtx => ({ level: 'intermediate', complete: () => undefined, record: (e) => events.push(e), openDoc: () => undefined });
  const base = { title: { ru: 'т', en: 't' }, prompt: { ru: 'т', en: 't' }, explain: { ru: 'объяснение', en: 'explanation' }, concepts: [], level: 1 as const };
  it('assign: clicking the creases and checking reports the result', () => {
    const events: NewEvent[] = [];
    const el = document.createElement('div');
    const m = cpWidget.mount(el, { id: 'cp-1', task: { ...base, id: 'a1', kind: 'assign', scope: 'vertex', cp: radial([0, 90, 180, 270], 'MUUU'), reference: ['M', 'V', 'M', 'M'] } }, ctxOf(events));
    const hits = () => [...el.querySelectorAll('.fold-cpw-hit')] as SVGElement[];
    // U → V for the second crease, U → V → M for the other two.
    hits()[0].dispatchEvent(new MouseEvent('click'));
    hits()[1].dispatchEvent(new MouseEvent('click'));
    hits()[1].dispatchEvent(new MouseEvent('click'));
    hits()[2].dispatchEvent(new MouseEvent('click'));
    hits()[2].dispatchEvent(new MouseEvent('click'));
    (el.querySelector('.btn.primary') as HTMLButtonElement).click();
    expect(events.at(-1)).toMatchObject({ kind: 'x.fold.result', id: 'cp-1', solved: true, score: 1 });
    m.dispose();
  });
  it('construct: two O1 folds through opposite corners reach the centre', () => {
    const events: NewEvent[] = [];
    const el = document.createElement('div');
    const task: ConstructTaskDef = { ...base, id: 'c1', goal: { kind: 'point', at: [0.5, 0.5], label: { ru: 'центр', en: 'centre' } }, reference: [{ op: 'O1', args: ['bl', 'tr'] }, { op: 'O1', args: ['br', 'tl'] }] };
    const m = constructWidget.mount(el, { task }, ctxOf(events));
    const opBtn = () => [...el.querySelectorAll('.fold-cpw-tools .btn')].find((b) => b.textContent === 'O1') as HTMLButtonElement;
    const point = (label: string) => [...el.querySelectorAll('.fold-cpw-pt')].find((c) => c.getAttribute('aria-label')?.includes(label)) as SVGElement;
    const fold = (a: string, b: string) => {
      opBtn().click();
      point(a).dispatchEvent(new MouseEvent('click'));
      point(b).dispatchEvent(new MouseEvent('click'));
    };
    fold('нижний левый', 'верхний правый');
    expect(events.at(-1)).toMatchObject({ kind: 'x.fold.result', id: 'c1', solved: false, folds: 1 });
    fold('нижний правый', 'верхний левый');
    expect(events.at(-1)).toMatchObject({ kind: 'x.fold.result', id: 'c1', solved: true, folds: 2 });
    m.dispose();
  });
});
