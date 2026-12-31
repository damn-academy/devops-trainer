// One builder for every crease-pattern model of package P8: precrease steps
// (a grid or the model's own lines), the short segments no precrease covers,
// the collapse along the checked segment list, optional steps after it, and
// the expected flat silhouette from P8's reference folder. Each model file
// gives its texts and data; the builder keeps the order of a real folding
// session and makes every model end in the same well-formed way.

import { bi, type Bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapseSegs, RefBook, segmentsStep, uncovered, type Seg, type SheetFrame, type Step } from './cp-lib';

export interface Mistake {
  do: unknown[];
  why: Bi;
}

export interface CpSpec {
  slug: string;
  title: Bi;
  blurb: Bi;
  origin: ModelDef['origin'];
  catalog: ModelDef['catalog'];
  paper: ModelDef['paper'];
  difficulty: ModelDef['difficulty'];
  minutes: number;
  frame: SheetFrame;
  /** Precrease steps; they record their lines in the book. */
  precrease: (book: RefBook) => Step[];
  /** The collapse pattern: segments with assignments. */
  segs: readonly Seg[];
  /** Text of the step that creases the segments no precrease covers, if any. */
  edges?: { say: Bi; check: Bi };
  /** The flat collapse; absent for models that end in a solver pose (`final.shaping` kind `sim`). */
  collapse?: { say: Bi; check: Bi; mistakes?: (book: RefBook) => Mistake[]; order?: number };
  /** Steps after the collapse (turning over, shaping-free finishing folds). */
  after?: (book: RefBook) => Step[];
  final?: ModelDef['final'];
  silhouette: [number, number][];
  /** Tolerance of the silhouette check, 0.01 unless the outline needs more (a ring drawn with a bridge). */
  tol?: number;
  designNote?: Bi;
  expectExtra?: Record<string, unknown>;
}

export function cpModel(spec: CpSpec): ModelDef {
  const book = new RefBook(spec.frame);
  const steps: Step[] = [...spec.precrease(book)];
  const rest = uncovered(book, spec.segs);
  if (rest.length) {
    if (!spec.edges) throw new Error(`${spec.slug}: ${rest.length} segments are not precreased and the model gives no text for them`);
    steps.push(segmentsStep(book, 'edge', rest, spec.edges.say, spec.edges.check));
  }
  const c = spec.collapse;
  if (c)
    steps.push({
      do: [collapseSegs(book, spec.segs, c.order)],
      say: c.say,
      check: c.check,
      ...(c.mistakes ? { mistakes: c.mistakes(book) } : {}),
    } as Step);
  if (spec.after) steps.push(...spec.after(book));
  const def = {
    id: `origami.model.${spec.slug}`,
    title: spec.title,
    blurb: spec.blurb,
    origin: spec.origin,
    catalog: spec.catalog,
    paper: spec.paper,
    difficulty: spec.difficulty,
    minutes: spec.minutes,
    steps,
    ...(spec.final ? { final: spec.final } : {}),
    ...(spec.designNote ? { designNote: spec.designNote } : {}),
    expect: { flat: { silhouette: spec.silhouette, tol: spec.tol ?? 0.01 }, ...(spec.expectExtra ?? {}) },
  };
  return def as unknown as ModelDef;
}

/** A plain pleat along two full parallel lines: the usual mistake of folding a pleat straight through where the pattern turns it. */
export function plainPleat(book: RefBook, a: Seg, b: Seg, why: Bi): Mistake {
  return { do: [collapseSegs(book, [a, b])], why };
}

/** Shared wording of a twist collapse. */
export const twistWords = {
  collapseSay: (what: Bi): Bi =>
    bi(
      `Сложите лист по намеченным сгибам так, как показывает схема: короткие сгибы вокруг центра сложите долиной, а у каждой ступеньки, которая выходит из угла центральной фигуры, одну линию сложите горой, а соседнюю долиной. Затем прижмите к листу все ступеньки одновременно и поверните ${what.ru} в ту сторону, куда показывают стрелки, и ступеньки лягут веером вокруг центра.`,
      `Fold along the precreases as the diagram shows: the short creases round the centre are valleys, and every pleat leaving a corner of the centre shape has one mountain line and one valley line. Then press all the pleats flat at once and turn ${what.en} the way the arrows point: the pleats fan out round the centre.`,
    ),
  plainWhy: bi(
    'Здесь одна ступенька сложена насквозь через весь лист. Так получается обычная ступенька, и центр не поворачивается, потому что в повороте каждая ступенька кончается у угла центральной фигуры, а дальше её продолжает соседняя ступенька, повёрнутая под углом.',
    'Here one pleat runs straight across the whole sheet. That makes an ordinary pleat, and the centre does not turn: in a twist every pleat ends at a corner of the centre shape and the next pleat, turned, carries on from there.',
  ),
};
