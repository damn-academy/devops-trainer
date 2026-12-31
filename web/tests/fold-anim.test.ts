// The fold player's animation plans and stage geometry (FOLD-ENGINE.md §7):
// frames start and end exactly in the timeline's states, rigid folds lift the
// moving flap toward the viewer for a valley and away for a mountain, and the
// scene buffers carry the glowing creases of the current step.

import { describe, expect, it } from 'vitest';
import { frameAt, restFrame, segments, stepDuration, stepFrame } from '../src/engine/fold/anim';
import { foldUnfold, mountain, rotate, step, turnOver, valley } from '../src/engine/fold/ops';
import { L, P } from '../src/engine/fold/refs';
import { timeline } from '../src/engine/fold/seq';
import type { FlatState, ModelDef, Vec2 } from '../src/engine/fold/types';
import { buildCreaseView, buildScene, stepEdges, triangleCount } from '../src/engine/fold/view3d/scene';
import { sameFold, snapPoints } from '../src/engine/fold/widgets/task';
import { applyOp } from '../src/engine/fold/ops/apply';
import { initialState } from '../src/engine/fold/state';

const say = { ru: 'шаг', en: 'step' };
const paper = { shape: 'square' as const, sizeCm: [15, 15] as [number, number], front: 'paper.red', back: 'paper.white' };

function model(steps: ModelDef['steps']): ModelDef {
  return {
    id: `origami.demo.anim-${Math.random().toString(36).slice(2)}`,
    title: say,
    blurb: say,
    origin: { kind: 'course' } as ModelDef['origin'],
    catalog: { category: 'demo', tags: [], sheets: 1, hidden: true } as ModelDef['catalog'],
    paper,
    difficulty: 1,
    minutes: 1,
    steps,
    expect: { flat: { silhouette: [] } },
  };
}

const paint = { front: [1, 0, 0] as [number, number, number], back: [1, 1, 1] as [number, number, number] };

/** Every 3D point of a frame's first layer, face by face. */
function points(s: FlatState, f: (face: number, q: Vec2) => [number, number, number]): [number, number, number][] {
  const out: [number, number, number][] = [];
  s.FV.forEach((F, face) => F.forEach((v) => out.push(f(face, s.Vf[v]))));
  return out;
}

describe('fold animation', () => {
  const tl = timeline(
    model([
      step(foldUnfold({ line: L.diag('b'), moving: P.corner('bl') }), say),
      step(valley({ line: L.diag('a'), moving: P.corner('br') }), say),
      step(turnOver(), say),
      step(rotate({ deg: 90 }), say),
      step(mountain({ line: L.through(P.corner('br'), P.center()), moving: P.corner('bl') }), say),
    ]),
  );

  it('starts at the flat sheet and ends at the final state', () => {
    const f0 = frameAt(tl, 0);
    expect(f0.layers[0].state).toBe(tl.start);
    const fN = frameAt(tl, tl.steps.length);
    expect(fN.layers[0].state).toBe(tl.final);
    for (const p of points(tl.final, fN.layers[0].point)) expect(Math.abs(p[2])).toBeLessThan(0.1);
  });

  it('keeps the crease of the step just made glowing at rest', () => {
    const f = frameAt(tl, 2);
    expect(f.step).toBe(1);
    expect(stepEdges(f.layers[0].state, 1).length).toBeGreaterThan(0);
  });

  it('lifts a valley flap toward the viewer and returns it to its start at p = 0', () => {
    const st = tl.steps[1];
    const mid = stepFrame(st, 0.5);
    expect(mid.layers).toHaveLength(1);
    const L0 = mid.layers[0];
    const zs = points(L0.state, L0.point).map((p) => p[2]);
    expect(Math.max(...zs)).toBeGreaterThan(0.2);
    expect(Math.min(...zs)).toBeGreaterThan(-0.05);
    // Just after the start the moving corner is still near its place on the flat sheet.
    const early = stepFrame(st, 0.001).layers[0];
    const pts = points(early.state, early.point);
    const nearBr = pts.some((p) => Math.hypot(p[0] - 1, p[1] - 0) < 0.02);
    expect(nearBr).toBe(true);
  });

  it('sends a mountain flap away from the viewer', () => {
    const st = tl.steps[4];
    const L0 = stepFrame(st, 0.5).layers[0];
    expect(st.plans[0].anim.kind).toBe('rigid');
    const zs = points(L0.state, L0.point).map((p) => p[2]);
    expect(Math.min(...zs)).toBeLessThan(-0.1);
  });

  it('folds a precrease there and back', () => {
    const st = tl.steps[0];
    const L0 = stepFrame(st, 0.17).layers[0];
    const zs = points(L0.state, L0.point).map((p) => p[2]);
    expect(Math.max(...zs)).toBeGreaterThan(0.2);
    const end = stepFrame(st, 1).layers[0];
    for (const p of points(end.state, end.point)) expect(Math.abs(p[2])).toBeLessThan(0.01);
  });

  it('turns the model over about the vertical axis', () => {
    const st = tl.steps[2];
    const L0 = stepFrame(st, 0.5).layers[0];
    const xs = points(L0.state, L0.point).map((p) => p[0]);
    // Half-way through the turn the paper stands edge-on: every x is near the centre line.
    const c = (Math.min(...xs) + Math.max(...xs)) / 2;
    for (const x of xs) expect(Math.abs(x - c)).toBeLessThan(0.02);
  });

  it('rotates the model in its plane', () => {
    const st = tl.steps[3];
    const L0 = stepFrame(st, 0.5).layers[0];
    for (const p of points(L0.state, L0.point)) expect(Math.abs(p[2])).toBeLessThan(0.05);
    expect(stepDuration(st)).toBeGreaterThan(0);
  });

  it('splits a step of several operations into one motion per operation', () => {
    const tl2 = timeline(model([step([valley({ line: L.diag('a'), moving: P.corner('br') }), turnOver()], say)]));
    const segs = segments(tl2.steps[0]);
    expect(segs.map((s) => s.plan.anim.kind)).toEqual(['rigid', 'turn']);
    expect(segs[1].after).toBe(tl2.steps[0].after);
  });

  it('builds scene buffers with glowing creases', () => {
    const f = frameAt(tl, 2);
    const b = buildScene(f, { paint });
    expect(triangleCount(b)).toBeGreaterThan(0);
    expect(triangleCount(b)).toBeLessThan(4000);
    expect(b.glow.pos.length).toBeGreaterThan(0);
    expect(b.lines.pos.length % 6).toBe(0);
    const cv = buildCreaseView(tl.final, 4, { paint });
    expect(cv.lines.pos.length).toBeGreaterThan(0);
    expect(restFrame(tl.start).layers[0].alpha).toBe(1);
  });
});

describe('fold.task helpers', () => {
  const sheet = initialState(paper);

  it('offers corners and edge middles as snap points on the flat sheet', () => {
    const pts = snapPoints(sheet);
    for (const q of [
      [0, 0],
      [1, 1],
      [0.5, 0],
      [1, 0.5],
    ] as Vec2[])
      expect(pts.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9)).toBe(true);
  });

  it('accepts either diagonal fold as the same fold and rejects a book fold', () => {
    const a = applyOp(sheet, valley({ line: L.diag('a'), moving: P.corner('br') }), 0).state;
    const b = applyOp(sheet, valley({ line: L.diag('b'), moving: P.corner('bl') }), 0).state;
    const book = applyOp(sheet, valley({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('br') }), 0).state;
    expect(sameFold(a, b)).toBe(true);
    expect(sameFold(a, a)).toBe(true);
    expect(sameFold(a, book)).toBe(false);
    expect(sameFold(sheet, a)).toBe(false);
  });
});

describe('fold animation of a real base', () => {
  it('animates every step of the bird base with finite points and within the triangle budget', async () => {
    const { bird } = await import('../src/blocks/origami/models/bases/bird');
    const { preliminary } = await import('../src/blocks/origami/models/bases/preliminary');
    const { registerModels } = await import('../src/engine/fold/seq');
    registerModels([preliminary, bird]);
    const tl = timeline(bird);
    const N = tl.steps.length;
    for (let t = 0; t <= N; t += 0.25) {
      const f = frameAt(tl, t);
      for (const layer of f.layers)
        for (const p of points(layer.state, layer.point)) for (const c of p) expect(Number.isFinite(c)).toBe(true);
      expect(triangleCount(buildScene(f, { paint }))).toBeLessThan(4000);
    }
  });
});

describe('fold player: deep stacks are drawn low', () => {
  // Models of up to 277 layers: at the full layer step their top flaps floated half a sheet
  // above the rest. Every state of their timelines is drawn at most MAX_STACK tall.
  it('keeps the drawn stack of the deepest models within MAX_STACK in every frame', async () => {
    const { loadAllModels } = await import('../src/engine/fold/models');
    const { registerModels } = await import('../src/engine/fold/seq');
    const { MAX_STACK } = await import('../src/engine/fold/anim');
    const all = await loadAllModels();
    registerModels(all);
    for (const id of ['origami.model.frog-traditional', 'origami.model.sheep', 'origami.model.square-twist-steep']) {
      const m = all.find((x) => x.id === id);
      expect(m, id).toBeDefined();
      const tl = timeline(m!);
      const deepest = Math.max(...tl.steps.map((st) => Math.max(...st.after.z)));
      expect(deepest, `${id} is a deep model`).toBeGreaterThan(MAX_STACK / 0.002);
      for (let t = 0; t <= tl.steps.length; t++) {
        for (const layer of frameAt(tl, t).layers) {
          // Height of every face, at its first vertex, above the lowest face.
          const zs = layer.state.FV.map((F, k) => layer.point(k, layer.state.Vf[F[0]])[2]);
          expect(Math.max(...zs) - Math.min(...zs), `${id} after step ${t}`).toBeLessThanOrEqual(MAX_STACK + 1e-9);
        }
      }
    }
  }, 120000);
});
