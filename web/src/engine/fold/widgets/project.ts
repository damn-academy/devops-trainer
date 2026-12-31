// The final project's record of module 19, as the fold widgets see it
// (request R-P14-6 b): props carry `project`, the localStorage key of the
// record; `record.model` is the ModelDef text of the step editor, and the
// player writes back whether every step folds. The record's full shape lives
// in blocks/origami/m19/project.ts; the engine reads and writes only these
// fields and keeps the rest.

import { bi, type Bi } from '../../../core/i18n';
import { applyOp } from '../ops/apply';
import { P } from '../refs';
import { resolveLine } from '../resolve';
import { expandSteps } from '../seq';
import { facesAt, initialState } from '../state';
import type { FlatState, ModelDef, Op, Vec2 } from '../types';
import { parseModelText } from './model-text';

interface ProjectChecks {
  steps?: boolean;
  failedStep?: number;
}

export function readProject(key: string): { model?: string; checks?: ProjectChecks } & Record<string, unknown> {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? '{}') as { model?: string; checks?: ProjectChecks }) ?? {};
  } catch {
    return {};
  }
}

/** Writes the fold test's result into the record, keeping everything else. */
export function writeProjectChecks(key: string, steps: boolean, failedStep?: number): void {
  try {
    const rec = readProject(key);
    const checks: ProjectChecks = { ...(rec.checks ?? {}), steps };
    if (failedStep === undefined) delete checks.failedStep;
    else checks.failedStep = failedStep;
    localStorage.setItem(key, JSON.stringify({ ...rec, checks }));
  } catch {
    /* private mode: nothing to keep */
  }
}

const FOLDS = new Set(['valley', 'mountain', 'foldUnfold']);

/**
 * A point on the side of the line that moves, for a fold the step editor wrote
 * without one: the editor names only the fold line. The smaller part moves (the
 * side whose farthest point is nearer the line); on a tie, the side to the left
 * of the line's direction. The point lies a little inside the paper, so that it
 * is on a layer and not on an edge.
 */
export function movingPoint(s: FlatState, op: Op): Vec2 | undefined {
  const line = (op as { line?: Parameters<typeof resolveLine>[1] }).line;
  if (!line) return undefined;
  const r = resolveLine(s, line);
  const n: Vec2 = [-r.d[1], r.d[0]];
  const dist = (q: Vec2) => (q[0] - r.p[0]) * n[0] + (q[1] - r.p[1]) * n[1];
  const pos = s.Vf.filter((q) => dist(q) > 1e-6);
  const neg = s.Vf.filter((q) => dist(q) < -1e-6);
  const far = (qs: Vec2[]) => qs.reduce<Vec2 | null>((b, q) => (!b || Math.abs(dist(q)) > Math.abs(dist(b)) ? q : b), null);
  const fp = far(pos);
  const fn = far(neg);
  const pick = !fn ? fp : !fp ? fn : Math.abs(dist(fp)) < Math.abs(dist(fn)) - 1e-6 ? fp : fn;
  if (!pick) return undefined;
  // Step from the vertex towards the line until the point lies inside a face.
  for (const t of [0.05, 0.15, 0.3, 0.5]) {
    const d = dist(pick);
    const q: Vec2 = [pick[0] - n[0] * d * t, pick[1] - n[1] * d * t];
    const c = s.Vf.reduce<Vec2>((a, v) => [a[0] + v[0] / s.Vf.length, a[1] + v[1] / s.Vf.length], [0, 0]);
    const qq: Vec2 = [q[0] + (c[0] - q[0]) * 0.02, q[1] + (c[1] - q[1]) * 0.02];
    if (Math.sign(dist(qq)) === Math.sign(d) && facesAt(s, qq).length) return qq;
  }
  return undefined;
}

/** The model with a moving point added to every fold that has none, found by folding the model step by step. */
export function withMovingPoints(m: ModelDef): ModelDef {
  let s = initialState(m.paper);
  let k = 0;
  const steps = expandSteps(m.steps).map(({ def }) => ({
    ...def,
    do: def.do.map((op) => {
      let o = op;
      if (FOLDS.has(op.op) && !(op as { moving?: unknown }).moving) {
        let q: Vec2 | undefined;
        try {
          q = movingPoint(s, op);
        } catch {
          q = undefined;
        }
        if (q) o = { ...op, moving: P.now(q[0], q[1]) } as Op;
      }
      try {
        s = applyOp(s, o, k).state;
      } catch {
        /* the timeline reports the failing step with its number */
      }
      k++;
      return o;
    }),
  }));
  return { ...m, steps };
}

/** The model the record holds, or null while the learner has written no steps. */
export async function projectModel(key: string): Promise<ModelDef | null> {
  const text = readProject(key).model;
  return text ? withMovingPoints(await parseModelText(text)) : null;
}

export const PROJECT_TEXT = {
  empty: bi(
    'В проекте пока нет шагов. Запишите их в редакторе шагов на уроке «Шаги складывания и схема», и здесь появятся схема и сборка вашей модели.',
    'The project has no steps yet. Write them in the step editor of the lesson «Folding steps and the diagram», and the diagram and the build of your model appear here.',
  ),
  failed: (n: number, why: string): Bi =>
    bi(`Шаг ${n} вашей модели не складывается: ${why} Исправьте его в редакторе шагов.`, `Step ${n} of your model does not fold: ${why} Fix it in the step editor.`),
};
