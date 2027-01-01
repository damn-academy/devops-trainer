// Living models on the coordinate scene `plane` (engine/scene/plane.ts). A
// model is a scene of the living-model kit (blocks/deep/explainers/kit.ts),
// so knobs, "Break it" switches, predictions, cards, the step bar, the phone
// layout and reduced motion come with it; this file adds what is particular to
// mathematics:
//
// - the drawing is one `plane` object plus a `plane-pt` object for every point
//   the learner drags; a drag lands on a grid node and sets both coordinate
//   knobs of the point at once, arrow keys move the point by one node, and the
//   coordinate knobs remain as the keyboard control that does the same;
// - a 3D model can be rotated by dragging the drawing (yaw and pitch knobs);
// - under the drawing a sentence describes the state for a screen reader;
// - a model may set tasks as conditions on its own state: each task is a
//   `Check` over the facts in dt.facts/v1 (`plane.values.det = 0`), checked
//   after every change; the section counts once every task has held.
//
// The facts of a model (scope `plane`):
//
//   plane.model                  the model id
//   plane.frame                  the id of the frame on screen
//   plane.params.<knob>          the knob values
//   plane.points.<key>           [x, y] of every draggable point
//   plane.values.<name>          what the model measures (det, slope, loss…)
//   plane.tasks[id=…].pass       whether a task holds now
//   plane.passed                 ids of tasks that have held at least once

import { evaluateCheck } from '../../core/check';
import { h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import type { BlockId, Check, ConceptId, ExplainerCtx, ExplainerReg, Facts } from '../../core/types';
import { mountScene, type Act, type Ask, type Brk, type Card, type Frame, type Knob, type Params, type Scene, type View } from '../../blocks/deep/explainers/kit';
import { dropOnGrid, gridTargets, place, KINDS, type Obj, type PlaneFam, type PlaneProps } from '../scene';
import { round, type V2 } from '../scene/plane-math';
import '../../blocks/deep/explainers/explainers.css';
import './plane.css';

export interface PlaneTask {
  id: string;
  /** The task as the learner reads it: «Place the vectors so that the determinant is zero». */
  label: Bi;
  /** A condition over the facts of the model. */
  check: Check;
  /** Shown while the task does not hold. */
  hint?: Bi;
}

export interface PlanePoint {
  /** The object key and the name in the facts (`plane.points.A`). */
  key: string;
  label: string;
  at: V2;
  /** The knobs that hold the coordinates; both must be range knobs of the model. */
  kx: string;
  ky: string;
  card: string;
  /** Grid step of the drag (1 by default). */
  step?: number;
  /** Where the point may go (the window by default). */
  within?: { x?: V2; y?: V2 };
  fam?: PlaneFam;
  /** Show the coordinates next to the label. */
  coords?: boolean;
}

export interface PlaneModel<S> {
  id: string;
  block: BlockId;
  title: Bi;
  summary: Bi;
  concepts?: ConceptId[];
  knobs: Knob[];
  cards: Record<string, Card>;
  legend?: { cls: string; text: Bi }[];
  breaks?: Brk[];
  breakTitle?: Bi;
  actions?: Act[];
  asks?: Ask[];
  done?: Bi;
  /** The drawing size; a square 420 × 420 by default (360 × 360 on a phone). */
  size?(narrow: boolean): { w: number; h: number };
  /** The frames of a run; a model that is a single picture returns one frame. */
  run(p: Params, broken: Set<string>): Frame<S>[];
  /** The coordinate scene of a frame, and where it sits in the drawing (the whole drawing by default). */
  plane(f: Frame<S>, p: Params, narrow: boolean): { props: PlaneProps; box?: { x: number; y: number; w: number; h: number } };
  points?(f: Frame<S>, p: Params): PlanePoint[];
  /** More objects of the living-model library around the plane (a counter, a caption). */
  extra?(f: Frame<S>, v: View): Obj[];
  /** What the model measures, for the facts, the tasks and the summary. */
  values(f: Frame<S>, p: Params): Record<string, number | boolean | string>;
  /** One or two sentences about the state, read by a screen reader and shown under the drawing. */
  describe(f: Frame<S>, p: Params): Bi;
  tasks?: PlaneTask[];
  /** A 3D model: dragging the drawing turns the camera; these knobs hold the angles (degrees). */
  rotate?: { yaw: string; pitch: string; step?: number };
  delta?: Scene<S>['delta'];
  /** Where a change of a knob, a break or an action lands in the new run (Scene.jump; default: the frame with the same id). */
  jump?: Scene<S>['jump'];
  /** Play the run once when the model comes into view (see Scene.autoplay). */
  autoplay?: boolean;
  /** The guided first touch of the scene kit (Scene.firstTouch): a mark on one control until it is first pressed. */
  firstTouch?: Scene<S>['firstTouch'];
  firstTouchLabel?: Bi;
}

const T = {
  tasks: bi('Задачи модели', 'Tasks of the model'),
  allDone: bi('Все задачи модели выполнены.', 'All tasks of the model are done.'),
  now: bi('Сейчас', 'Now'),
  state: bi('Состояние модели', 'State of the model'),
};

export const PLANE_KEY = 'pl';

/** Parameters with the knob defaults filled in. */
export function planeParams<S>(m: PlaneModel<S>, p: Params = {}): Params {
  return { ...Object.fromEntries(m.knobs.map((k) => [k.id, k.default])), ...p };
}

/** The facts of a model in a state, in dt.facts/v1. */
export function planeFacts<S>(m: PlaneModel<S>, params: Params, frame?: Frame<S>, passed: Iterable<string> = []): Facts {
  const p = planeParams(m, params);
  const f = frame ?? m.run(p, new Set()).slice(-1)[0];
  const values = Object.fromEntries(Object.entries(m.values(f, p)).map(([k, v]) => [k, typeof v === 'number' ? round(v, 9) : v]));
  const points = Object.fromEntries((m.points?.(f, p) ?? []).map((q) => [q.key, [round(q.at[0]), round(q.at[1])]]));
  const base: Facts = {
    schema: 'dt.facts/v1',
    env: { kind: 'plane', machine: m.id, kernel: 'plane', at: new Date().toISOString() },
    user: { name: 'learner', uid: 1000, gid: 1000 },
    cwd: '/',
    hostname: m.id,
    vars: {},
    procs: [],
    files: {},
    term: {},
  };
  const plane = { model: m.id, frame: f.id, params: { ...p }, points, values, tasks: [] as { id: string; pass: boolean }[], passed: [...passed] };
  const facts: Facts = { ...base, plane };
  plane.tasks = (m.tasks ?? []).map((tk) => ({ id: tk.id, pass: evaluateCheck(tk.check, facts).pass }));
  for (const tk of plane.tasks) if (tk.pass && !plane.passed.includes(tk.id)) plane.passed.push(tk.id);
  return facts;
}

/** Checks the tasks of a model on a state: which hold, and the explanation of a failing one. */
export function checkPlaneTasks<S>(m: PlaneModel<S>, params: Params, frame?: Frame<S>): { id: string; pass: boolean; say?: Bi }[] {
  const facts = planeFacts(m, params, frame);
  return (m.tasks ?? []).map((tk) => {
    const r = evaluateCheck(tk.check, facts);
    return { id: tk.id, pass: r.pass, say: r.say };
  });
}

/** The objects of a frame: the plane, its draggable points and the extras. */
export function planeObjects<S>(m: PlaneModel<S>, f: Frame<S>, v: View): Obj[] {
  const size = (m.size ?? defaultSize)(v.narrow);
  const { props, box } = m.plane(f, v.p, v.narrow);
  const b = box ?? { x: 0, y: 0, w: size.w, h: size.h };
  const rot = m.rotate;
  const planeObj: Obj = {
    key: PLANE_KEY, kind: 'plane', x: b.x, y: b.y, w: b.w, h: b.h, props: props as Record<string, unknown>,
    ...(rot ? { card: 'plane', drag: { alt: `knob:${rot.yaw}`, still: true, quiet: true, targets: rotTargets(b, v.p, rot) } } : {}),
  };
  const placed = place([planeObj], KINDS).get(PLANE_KEY)!;
  const pts: Obj[] = (m.points?.(f, v.p) ?? []).map((q) => ({
    key: q.key, kind: 'plane-pt', at: `${PLANE_KEY}/xy:${round(q.at[0])},${round(q.at[1])}`, label: q.label, card: q.card,
    props: { fam: q.fam ?? 'accent', coords: q.coords, xy: q.at },
    drag: { alt: `knob:${q.kx}`, quiet: true, targets: gridTargets(placed, q.step ?? 1, q.within) },
  }));
  return [planeObj, ...pts, ...(m.extra?.(f, v) ?? [])];
}

function defaultSize(narrow: boolean) {
  return narrow ? { w: 360, h: 360 } : { w: 420, h: 420 };
}

/**
 * Targets for turning a 3D view by dragging: a lattice of angles around the
 * current ones, laid out so that a drag of 1 px turns the camera by half a degree.
 */
function rotTargets(b: { x: number; y: number; w: number; h: number }, p: Params, rot: NonNullable<PlaneModel<unknown>['rotate']>) {
  const step = rot.step ?? 15;
  const yaw = Number(p[rot.yaw]) || 0;
  const pitch = Number(p[rot.pitch]) || 0;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const px = 2; // pixels per degree
  const out: { id: string; x: number; y: number; r: number }[] = [];
  for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) {
    const pv = pitch + j * step;
    if (pv < -10 || pv > 90) continue;
    out.push({ id: `rot:${(((yaw + i * step) % 360) + 360) % 360},${pv}`, x: cx + i * step * px, y: cy + j * step * px, r: (step * px) / 2 + 0.5 });
  }
  return out;
}

function dropRot(target: string, rot: NonNullable<PlaneModel<unknown>['rotate']>): string | null {
  const m = /^rot:(-?[\d.]+),(-?[\d.]+)$/.exec(target);
  return m ? `knob:${rot.yaw}=${m[1]};${rot.pitch}=${m[2]}` : null;
}

/** The kit scene of a model; `onState` hears every state shown. */
export function planeScene<S>(m: PlaneModel<S>, onState?: (f: Frame<S>, p: Params) => HTMLElement | null): Scene<S> {
  return {
    id: m.id,
    title: m.title,
    summary: m.summary,
    legend: m.legend,
    knobs: m.knobs,
    breaks: m.breaks,
    breakTitle: m.breakTitle,
    actions: m.actions,
    asks: m.asks,
    cards: m.cards,
    done: m.done,
    ...(m.firstTouch ? { firstTouch: m.firstTouch, firstTouchLabel: m.firstTouchLabel } : {}),
    delta: m.delta,
    ...(m.jump ? { jump: m.jump } : {}),
    autoplay: m.autoplay,
    cardUnderStage: true,
    size: m.size ?? defaultSize,
    run: (p, broken) => m.run(p, broken),
    objects: (f, v) => planeObjects(m, f, v),
    drop(key, target, p) {
      if (key === PLANE_KEY && m.rotate) return dropRot(target, m.rotate);
      const f = m.run(p, new Set()).slice(-1)[0];
      const q = m.points?.(f, p).find((x) => x.key === key);
      return q ? dropOnGrid(target, q.kx, q.ky) : null;
    },
    below: (f, p) => onState?.(f, p) ?? null,
  };
}

/** Registers a model as an explainer: a lesson shows it with `{ kind: 'explainer', explainer: id }`. */
export function planeExplainer<S>(m: PlaneModel<S>): ExplainerReg {
  return {
    id: m.id,
    title: m.title,
    block: m.block,
    summary: m.summary,
    concepts: m.concepts,
    mount: (el, ctx) => mountPlane(m, el, ctx),
  };
}

export function mountPlane<S>(m: PlaneModel<S>, el: HTMLElement, ctx: ExplainerCtx) {
  const passed = new Set<string>();
  const hasTasks = !!m.tasks?.length;
  let completed = false;
  const complete = () => {
    if (completed) return;
    completed = true;
    ctx.onComplete();
  };
  const onState = (f: Frame<S>, p: Params): HTMLElement => {
    const facts = planeFacts(m, p, f, passed);
    const pl = facts.plane as { tasks: { id: string; pass: boolean }[] };
    for (const tk of pl.tasks) {
      if (tk.pass && !passed.has(tk.id)) {
        passed.add(tk.id);
        ctx.record({ kind: 'x.plane.task', model: m.id, task: tk.id });
      }
    }
    // The facts carry the tasks passed so far, including the one that has just held.
    (facts.plane as { passed: string[] }).passed = [...passed];
    ctx.reportFacts?.({ [m.id]: facts });
    const out = h('div.pl-below', {}, h('p.pl-summary', { 'aria-live': 'polite', role: 'status' }, h('span.pl-summary-k', {}, `${t(T.now)}: `), t(m.describe(f, p))));
    if (hasTasks) {
      const now = new Map(pl.tasks.map((x) => [x.id, x.pass]));
      out.append(h('div.pl-tasks', {},
        h('h4', {}, t(T.tasks)),
        h('ul', {}, ...m.tasks!.map((tk) => {
          const done = passed.has(tk.id);
          return h('li', { class: done ? 'done' : '', 'data-task': tk.id },
            h('span.pl-mark', { 'aria-hidden': 'true' }, done ? '✓' : '○'), ' ', t(tk.label),
            !done && !now.get(tk.id) && tk.hint ? h('span.pl-hint', {}, ` ${t(tk.hint)}`) : null);
        })),
        m.tasks!.every((tk) => passed.has(tk.id)) ? h('p.pl-ok', {}, t(T.allDone)) : null));
      if (m.tasks!.every((tk) => passed.has(tk.id))) queueMicrotask(complete);
    }
    return out;
  };
  return mountScene(planeScene(m, onState), el, {
    ...ctx,
    // A model with tasks counts when its tasks are done, not when its frames are seen.
    onComplete: () => { if (!hasTasks) complete(); },
  });
}
