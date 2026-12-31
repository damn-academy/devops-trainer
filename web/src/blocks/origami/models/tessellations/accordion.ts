// Model «Гармошка» (Accordion pleats), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, plainPleat } from './build';
import { PAPER, type Seg, grid, squareFrame, squareGridSteps } from './cp-lib';

// The collapse pattern in grid units of 1/8: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 1, 8, 1, 'V'],
  [0, 2, 8, 2, 'M'],
  [0, 3, 8, 3, 'V'],
  [0, 4, 8, 4, 'M'],
  [0, 5, 8, 5, 'V'],
  [0, 6, 8, 6, 'M'],
  [0, 7, 8, 7, 'V'],
] as const;
const SEGS: readonly Seg[] = grid(8, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0], [0, 0.125], [1, 0.125], [1, 0]];

export const accordion: ModelDef = cpModel({
  slug: 'accordion',
  title: bi("Гармошка", "Accordion pleats"),
  blurb: bi("Лист складывают в восемь полос попеременно горой и долиной, и с этой тесселяции начинается любая другая.", "The sheet is folded into eight strips, alternately mountain and valley, and every other tessellation starts from this one."),
  origin: { kind: 'mathematical', note: bi("Гармошка — простейший повторяющийся узор из параллельных сгибов, у которых горы и долины чередуются.", "Accordion pleats are the simplest repeating pattern: parallel creases with alternating mountains and valleys."), sources: ["lang-twists"] },
  catalog: { category: 'tessellations', tags: ["pleat", "grid", "beginner"], occasions: ["children", "party"], sheets: 1, bases: [], techniques: ["origami.pleat", "origami.grid"] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 1,
  minutes: 10,
  frame: squareFrame(),
  precrease: (book) => squareGridSteps(book, 8, 'horizontal'),
  segs: SEGS,
  collapse: {
    say: bi("Сложите лист по намеченным сгибам так, чтобы горы и долины чередовались: нижний сгиб сложите долиной, следующий горой и так до верха. Сожмите лист снизу вверх, и полосы сложатся одна на другую, как мехи гармони.", "Fold along the precreases so that mountains and valleys alternate: the bottom crease as a valley, the next as a mountain and so on to the top. Squeeze the sheet from the bottom up, and the strips stack one on another like the bellows of an accordion."),
    check: bi("Лист превратился в узкую полосу шириной в одну восьмую стороны, и все восемь слоёв аккуратно лежат друг на друге.", "The sheet has become a narrow strip one eighth of the side wide, and all eight layers lie in a neat stack."),
    mistakes: (book) => [plainPleat(book, [0, 0.125, 1, 0.125, 'V'], [0, 0.25, 1, 0.25, 'V'], bi('Здесь два соседних сгиба сложены долиной. Полосы тогда не ложатся гармошкой, а закручиваются рулоном, и каждая следующая полоса оборачивает предыдущие.', 'Here two neighbouring creases are both valleys. The strips then roll up instead of pleating, and each strip wraps round the ones before it.'))],
  },
  silhouette: SILHOUETTE,
});
