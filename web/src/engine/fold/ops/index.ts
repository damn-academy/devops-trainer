// Step constructors for model files (contract §3, §5). Every constructor
// returns data; ops/apply.ts folds it.

import type { Bi } from '../../../core/i18n';
import type { CollapseCP, CollapsePull, CollapseStack, CreaseSpec, CurveDef, FoldArgs, LayerSel, LineRef, Op, PointRef, StepDef, TagSelector, UseStep, WeaveArgs } from '../types';

/** Use the steps of a base or another model (`use('origami.base.bird')`). */
export const use = (id: string, upTo?: number): UseStep => (upTo === undefined ? { use: id } : { use: id, upTo });

/** A step: operations, the instruction, and what to check (the shape model files mostly write inline). */
export const step = (d: Op | Op[], say: Bi, check?: Bi, extra?: Partial<StepDef>): StepDef => ({ do: Array.isArray(d) ? d : [d], say, check, ...extra });

export const valley = (a: FoldArgs): Op => ({ op: 'valley', ...a });
export const mountain = (a: FoldArgs): Op => ({ op: 'mountain', ...a });
/** Fold and unfold: a precrease. `as` is the fold that makes it (valley by default). */
export const foldUnfold = (a: FoldArgs & { as?: 'valley' | 'mountain' }): Op => ({ op: 'foldUnfold', ...a });
/** Unfold the folds of a step (default: the last fold). */
/** Undo the last fold (or the fold of `step`); `all: true` opens every fold. */
export const unfold = (a: { step?: number; layers?: LayerSel; all?: boolean } = {}): Op => ({ op: 'unfold', ...a });
export const turnOver = (a: { axis?: 'vertical' | 'horizontal' } = {}): Op => ({ op: 'turnOver', ...a });
export const rotate = (a: { deg: number }): Op => ({ op: 'rotate', deg: a.deg });
export const tag = (name: string, sel: TagSelector): Op => ({ op: 'tag', name, sel });

export const insideReverse = (a: { flap?: string; line: LineRef; moving: PointRef; name?: string }): Op => ({ op: 'insideReverse', ...a });
export const outsideReverse = (a: { flap?: string; line: LineRef; moving: PointRef; name?: string }): Op => ({ op: 'outsideReverse', ...a });
/** Open a flap and press it flat; `line` is where both of its layers are creased (the squash line). */
export const squash = (a: { moving: PointRef; line: LineRef; hinge?: LineRef; spine?: LineRef; name?: string; layers?: LayerSel }): Op => ({ op: 'squash', ...a });
/** Lift the top layer along `line`; its sides fold in along `sides` (precreased). */
export const petal = (a: { moving: PointRef; line: LineRef; sides: [LineRef, LineRef]; name?: string }): Op => ({ op: 'petal', ...a });
/** Three creases to one point (give each as L.through(a, b) with its two ends); the flap they free stands up and is flattened. */
export const rabbitEar = (a: { moving: PointRef; lines: [LineRef, LineRef, LineRef]; layers?: LayerSel }): Op => ({ op: 'rabbitEar', ...a });
export const sink = (a: { moving: PointRef; line: LineRef; mode: 'open' | 'closed' }): Op => ({ op: 'sink', ...a });
export const crimp = (a: { moving: PointRef; lineA: LineRef; lineB: LineRef; flap?: string }): Op => ({ op: 'crimp', ...a });
export const pleat = (a: { moving: PointRef; lineA: LineRef; lineB: LineRef; layers?: LayerSel }): Op => ({ op: 'pleat', ...a });
export const swivel = (a: { moving: PointRef; pivot: PointRef; lineFrom: LineRef; lineTo: LineRef }): Op => ({ op: 'swivel', ...a });
export const openOut = (region: string): Op => ({ op: 'openOut', region });
export const spreadSquash = (region: string): Op => ({ op: 'spreadSquash', region });
/** Fold along the given creases at once (or every precrease, `'all-existing'`); `fixed` stays in place. */
/** Collapse along named creases, along every precrease ('all-existing'), or along a crease pattern in paper coordinates (`cp`). */
export const collapse = (a: { creases?: CreaseSpec[] | 'all-existing'; cp?: CollapseCP; fixed?: PointRef; order?: number; flatten?: CreaseSpec[]; pull?: CollapsePull[]; stack?: CollapseStack[] }): Op => ({ op: 'collapse', ...a });
/** A straight cut through every layer along `line`; the paper on the side of `keep` stays. */
/**
 * A cut through every layer. With `line` and `keep`: a straight cut across the whole model, and the
 * side holding `keep` stays. With `from` and `to`: a slit between the two points (the line through
 * them unless `line` is given), through every layer it crosses; nothing falls off.
 */
export const cut = (a: { line: LineRef; keep: PointRef } | { from: PointRef; to: PointRef; line?: LineRef }): Op =>
  'keep' in a ? { op: 'cut', ...a } : { op: 'cut', line: a.line ?? { k: 'O1', p: a.from, q: a.to }, from: a.from, to: a.to };
/** Score a curve on the flat sheet (curved-crease lessons); the sheet stays flat. */
export const score = (a: { curve: CurveDef; as: 'valley' | 'mountain'; name?: string }): Op => ({ op: 'score', ...a });
/** The repeat symbol: the step's folds are drawn once and marked to be repeated (the folds themselves are still written). */
export const repeat = (a: { times?: number; behind?: boolean; note?: Bi } = {}): Op => ({ op: 'repeat', ...a });

/** Moves one sheet of a multi-sheet model and threads it through the others (see WeaveArgs). */
export const weave = (a: WeaveArgs): Op => ({ op: 'weave', ...a });
