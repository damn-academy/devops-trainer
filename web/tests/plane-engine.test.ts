// @vitest-environment jsdom
// The coordinate scene `plane` (engine/scene/plane.ts, plane-math.ts) and the
// living models on it (engine/plane/model.ts): the mathematics of drawing
// (mapping, graphs with breaks, level lines, the 3D painter), every kind of
// item drawn without throwing, dragging a point on the grid by mouse and by
// keyboard, tasks checked as conditions on the model's state with facts in
// dt.facts/v1, and the showcase block.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLang } from '../src/core/i18n';
import { KINDS, Stage, gridTargets, dropOnGrid, parseXY, place, stepTarget, type Obj, type PlaneItem } from '../src/engine/scene';
import { contour, fromPx, niceStep, project, sampleFn, surfaceQuads, toPx, ticks, type V2 } from '../src/engine/scene/plane-math';
import { checkPlaneTasks, planeFacts, planeObjects, planeScene, mountPlane, type PlaneModel } from '../src/engine/plane/model';
import { dragWithoutControl } from '../src/blocks/deep/explainers/kit';
import { detModel, gradModel, poleModel, surfaceModel, PLANE_DEMO_MODELS } from '../src/blocks/plane-demo/models';
import planeDemo from '../src/blocks/plane-demo';
import { evaluateCheck } from '../src/core/check';

describe('plane mathematics', () => {
  it('maps mathematical points to pixels and back', () => {
    const f = { x: [-5, 5] as V2, y: [-2, 2] as V2, w: 400, h: 200 };
    expect(toPx(f, [0, 0])).toEqual([200, 100]);
    expect(toPx(f, [5, 2])).toEqual([400, 0]);
    const q = fromPx(f, toPx(f, [1.25, -0.5]));
    expect(q[0]).toBeCloseTo(1.25);
    expect(q[1]).toBeCloseTo(-0.5);
    expect(niceStep(10, 10)).toBe(1);
    expect(niceStep(0.3, 6)).toBe(0.05);
    expect(ticks(-1, 1, 0.5)).toEqual([-1, -0.5, 0, 0.5, 1]);
  });

  it('samples a graph adaptively and breaks it at a pole', () => {
    const lines = sampleFn((x) => 1 / (x - 0.3), -5, 5, { tol: 0.005, jump: 8 });
    expect(lines.length).toBe(2);
    // No segment of the drawing crosses the pole.
    for (const ln of lines) for (let i = 1; i < ln.length; i++) expect(Math.sign(ln[i][0] - 0.3)).toBe(Math.sign(ln[i - 1][0] - 0.3));
    // A smooth function stays one line, and curved parts get more points than straight ones.
    expect(sampleFn((x) => x * x, -3, 3).length).toBe(1);
    const straight = sampleFn((x) => 2 * x + 1, -3, 3)[0].length;
    const curved = sampleFn((x) => Math.sin(5 * x), -3, 3)[0].length;
    expect(curved).toBeGreaterThan(straight);
    // Where the function is undefined the line breaks too.
    expect(sampleFn((x) => Math.sqrt(1 - x * x), -3, 3).length).toBe(1);
  });

  it('draws level lines by marching squares', () => {
    const segs = contour((x, y) => x * x + y * y, [-3, 3], [-3, 3], 4, 40);
    expect(segs.length).toBeGreaterThan(40);
    for (const [a, b] of segs) {
      expect(Math.hypot(a[0], a[1])).toBeCloseTo(2, 1);
      expect(Math.hypot(b[0], b[1])).toBeCloseTo(2, 1);
    }
  });

  it('projects 3D, sorts faces far to near and caps the mesh at 60 × 60', () => {
    const v = { yaw: 0, pitch: 0, radius: 2 };
    expect(project(v, [0, 0, 0], 200, 200).at).toEqual([100, 100]);
    const top = project(v, [0, 0, 1], 200, 200).at;
    expect(top[1]).toBeLessThan(100);
    const quads = surfaceQuads((x, y) => x * x - y * y, { yaw: 30, pitch: 30, radius: 2 }, 300, 300, 100);
    expect(quads.length).toBe(60 * 60);
    for (let i = 1; i < quads.length; i++) expect(quads[i].depth).toBeGreaterThanOrEqual(quads[i - 1].depth);
  });

  it('redraws a 40 × 40 surface within the budget', () => {
    const t0 = performance.now();
    for (let i = 0; i < 5; i++) surfaceQuads((x, y) => Math.sin(x) * Math.cos(y), { yaw: 30 + i, pitch: 30, radius: 3 }, 400, 400, 40);
    // The design budget is 16 ms per redraw on a phone; the test box allows a margin.
    expect((performance.now() - t0) / 5).toBeLessThan(40);
  });
});

describe('the plane kind', () => {
  beforeEach(() => setLang('en'));
  afterEach(() => { setLang('ru'); document.body.innerHTML = ''; });

  const all: PlaneItem[] = [
    { t: 'point', at: [1, 1], label: 'A' },
    { t: 'vector', to: [2, 1], label: 'u' },
    { t: 'segment', a: [0, 0], b: [1, 2] },
    { t: 'line', a: [0, 0], b: [1, 1], dash: true, label: 'y = x' },
    { t: 'polygon', pts: [[0, 0], [1, 0], [1, 1]] },
    { t: 'region', f: (x) => x * x, a: -1, b: 1 },
    { t: 'fn', f: (x) => Math.tan(x), label: 'tan' },
    { t: 'param', f: (t) => [Math.cos(t), Math.sin(t)], t0: 0, t1: 6.3 },
    { t: 'implicit', f: (x, y) => x * x + y * y - 4 },
    { t: 'contour', f: (x, y) => x * y, levels: [-1, 1] },
    { t: 'field', f: (x, y) => [-y, x] },
    { t: 'bars', bars: [{ x: 0, h: 2 }, { x: 1, h: -1, label: 'b' }] },
    { t: 'cloud', pts: Array.from({ length: 300 }, (_, i) => [Math.cos(i), Math.sin(i * 0.7)] as V2) },
    { t: 'label', at: [-4, 4], text: 'f(x)' },
  ];

  it('draws every kind of item, 2D and 3D, and survives malformed props', () => {
    const st = new Stage({ cardLabel: (id) => id, onPick: () => {}, reduced: () => true });
    document.body.append(st.el);
    const objs: Obj[] = [
      { key: 'p2', kind: 'plane', x: 0, y: 0, w: 300, h: 300, props: { items: all, matrix: [1, 1, 0, 1] } },
      { key: 'p3', kind: 'plane', x: 320, y: 0, w: 300, h: 300, props: { d3: { yaw: 40, pitch: 20 }, items: [{ t: 'surface', f: (x: number, y: number) => x * y, n: 20 }, { t: 'cloud3', pts: [[1, 1, 1], [0, 1, 0]] }, { t: 'vector3', to: [1, 2, 1], label: 'w' }, { t: 'plane3', normal: [0, 0, 1], d: 0.5 }] } },
      { key: 'bad', kind: 'plane', x: 0, y: 320, props: { x: 'nope', items: [{ t: 'fn' }, { t: 'vector', to: [NaN, 1] }, null, { t: 'unknown' }] } },
    ];
    st.show(objs, { size: { w: 700, h: 700 }, animate: false });
    const p2 = st.el.querySelector('[data-key="p2"]')!;
    expect(p2.querySelectorAll('.pl-curve').length).toBeGreaterThan(2);
    expect(p2.querySelector('.pl-grid-m')).not.toBeNull();
    expect(st.el.querySelector('[data-key="p3"]')!.querySelectorAll('.pl-face').length).toBe(400);
    expect(st.el.querySelectorAll('.sc-obj').length).toBe(3);
    st.dispose();
  });

  it('places points by anchors xy:<x>,<y> and drops them on grid nodes', () => {
    const placed = place([{ key: 'pl', kind: 'plane', x: 10, y: 20, w: 200, h: 200 }, { key: 'A', kind: 'plane-pt', at: 'pl/xy:1,-2' }], KINDS);
    // Window −5…5 in 200 px: 20 px per unit; (1, −2) is 6 units from the left and 7 from the top.
    expect(placed.get('A')!.x).toBe(10 + 120);
    expect(placed.get('A')!.y).toBe(20 + 140);
    const targets = gridTargets(placed.get('pl')!, 1, { x: [-2, 2], y: [-2, 2] });
    expect(targets.length).toBe(25);
    expect(parseXY('xy:-2,1.5')).toEqual([-2, 1.5]);
    expect(dropOnGrid('xy:3,-1', 'ax', 'ay')).toBe('knob:ax=3;ay=-1');
    const a: Obj = { key: 'A', kind: 'plane-pt', at: 'pl/xy:1,-2', drag: { alt: 'knob:ax', targets } };
    const withDrag = place([{ key: 'pl', kind: 'plane', x: 10, y: 20, w: 200, h: 200 }, a], KINDS).get('A')!;
    // An arrow key moves to the neighbouring node in that direction.
    expect(stepTarget(withDrag, [1, 0])).toBe('xy:2,-2');
    expect(stepTarget(withDrag, [0, -1])).toBe('xy:1,-1');
  });
});

describe('plane models and their tasks', () => {
  it('checks task conditions on the state of the model', () => {
    // Default: u = (2, 1), v = (−1, 2), det = 5.
    expect(checkPlaneTasks(detModel, {}).map((r) => r.pass)).toEqual([false, false]);
    expect(checkPlaneTasks(detModel, { ux: 2, uy: 1, vx: 4, vy: 2 }).find((r) => r.id === 'zero')!.pass).toBe(true);
    expect(checkPlaneTasks(detModel, { ux: 1, uy: 0, vx: 0, vy: -1 }).find((r) => r.id === 'flip')!.pass).toBe(true);
    expect(checkPlaneTasks(gradModel, { px: 1, py: -1 })[0].pass).toBe(true);
    expect(checkPlaneTasks(gradModel, { px: 1, py: 0 })[0].pass).toBe(false);
    expect(checkPlaneTasks(poleModel, { a: -2, b: 2 })[0].pass).toBe(true);
    expect(checkPlaneTasks(poleModel, { a: 2, b: 2 })[0].pass).toBe(false);
  });

  it('reports facts in dt.facts/v1 with points, values and tasks', () => {
    const f = planeFacts(detModel, { vx: 4, vy: 2 });
    expect(f.schema).toBe('dt.facts/v1');
    expect(f.env.kind).toBe('plane');
    const pl = f.plane as { points: Record<string, number[]>; values: Record<string, number>; tasks: { id: string; pass: boolean }[]; passed: string[] };
    expect(pl.points.v).toEqual([4, 2]);
    expect(pl.values.det).toBe(0);
    expect(pl.passed).toEqual(['zero']);
    expect(evaluateCheck({ when: "plane.tasks[id=zero].pass = true && plane.points.u has 2" }, f).pass).toBe(true);
  });

  it('every draggable point names its knob, and a drop sets both coordinates', () => {
    for (const m of PLANE_DEMO_MODELS) {
      const sc = planeScene(m);
      const p = Object.fromEntries(m.knobs.map((k) => [k.id, k.default]));
      for (const fr of sc.run(p, new Set())) {
        expect(dragWithoutControl(sc, fr, p), m.id).toEqual([]);
        expect(dragWithoutControl(sc, fr, p, true), m.id).toEqual([]);
      }
    }
    const sc = planeScene(detModel);
    expect(sc.drop!('v', 'xy:4,2', { ux: 2, uy: 1, vx: -1, vy: 2 })).toBe('knob:vx=4;vy=2');
    expect(planeScene(surfaceModel).drop!('pl', 'rot:60,45', {})).toBe('knob:yaw=60;pitch=45');
  });

  it('a mounted model moves a point with the arrow keys, checks its tasks and completes when they hold', () => {
    setLang('en');
    (Element.prototype as unknown as { animate: unknown }).animate = () => ({ pause() {}, play() {}, cancel() {}, playbackRate: 1, onfinish: null });
    const host = document.createElement('div');
    document.body.append(host);
    const facts: unknown[] = [];
    const onComplete = vi.fn();
    const m: PlaneModel<unknown> = { ...detModel, tasks: detModel.tasks!.slice(0, 1) } as PlaneModel<unknown>;
    mountPlane(m, host, { level: 'beginner', params: { ux: 2, uy: 1, vx: 3, vy: 2 }, onComplete, record: () => {}, openDoc: () => {}, reportFacts: (x) => facts.push(x) });
    expect(host.querySelector('.pl-summary')!.textContent).toContain('the determinant is 1');
    expect(onComplete).not.toHaveBeenCalled();
    const v = host.querySelector('[data-key="v"]') as SVGElement;
    expect(v.getAttribute('aria-label')).toContain('Vector v: x');
    v.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(host.querySelector('.pl-summary')!.textContent).toContain('lie on one line');
    expect(host.querySelector('[data-task="zero"]')!.classList.contains('done')).toBe(true);
    const last = facts[facts.length - 1] as Record<string, { plane: { values: { det: number }; passed: string[] } }>;
    expect(last['plane-demo.det'].plane.values.det).toBe(0);
    expect(last['plane-demo.det'].plane.passed).toEqual(['zero']);
    return new Promise<void>((r) => queueMicrotask(() => { expect(onComplete).toHaveBeenCalledTimes(1); delete (Element.prototype as unknown as { animate?: unknown }).animate; r(); }));
  });

  it('500 objects of a 2D scene place and draw quickly', () => {
    const items: PlaneItem[] = Array.from({ length: 500 }, (_, i) => ({ t: 'point', at: [Math.cos(i) * 4, Math.sin(i * 1.3) * 4] }));
    const st = new Stage({ cardLabel: (id) => id, onPick: () => {}, reduced: () => true });
    document.body.append(st.el);
    const t0 = performance.now();
    st.show([{ key: 'pl', kind: 'plane', x: 0, y: 0, w: 400, h: 400, props: { items } }], { size: { w: 400, h: 400 }, animate: false });
    expect(performance.now() - t0).toBeLessThan(500);
    expect(st.el.querySelectorAll('.pl-dot').length).toBe(500);
    st.dispose();
  });

  it('the objects of a frame are the plane, its points and nothing that sticks out', () => {
    const sc = planeScene(detModel);
    const fr = sc.run({ ux: 2, uy: 1, vx: -1, vy: 2 }, new Set())[0];
    const objs = planeObjects(detModel, fr, { narrow: true, p: { ux: 2, uy: 1, vx: -1, vy: 2 }, animate: false });
    expect(objs.map((o) => o.kind)).toEqual(['plane', 'plane-pt', 'plane-pt']);
  });
});

const both = (b: unknown) => !!b && typeof b === 'object' && !!(b as { ru?: string }).ru && !!(b as { en?: string }).en;

describe('plane-demo block', () => {
  it('is hidden, its explainers exist, and every text is in both languages', () => {
    const block = planeDemo.blocks?.[0];
    expect(block?.hidden).toBe(true);
    const lesson = planeDemo.lessons?.[0];
    const ids = new Set(planeDemo.explainers?.map((e) => e.id));
    for (const s of lesson?.sections ?? []) {
      if (s.kind === 'text') expect(both(s.body), s.id).toBe(true);
      if (s.kind === 'explainer') {
        expect(ids.has(s.explainer), s.id).toBe(true);
        expect(both(s.howto), s.id).toBe(true);
      }
    }
    for (const m of PLANE_DEMO_MODELS) {
      const p = Object.fromEntries(m.knobs.map((k) => [k.id, k.default]));
      const fr = m.run(p, new Set())[0];
      expect(both(m.describe(fr, p)), m.id).toBe(true);
      for (const tk of m.tasks ?? []) expect(both(tk.label), `${m.id}/${tk.id}`).toBe(true);
    }
  });
});
