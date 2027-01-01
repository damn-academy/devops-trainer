// Model «Четыре поворота» (Four twists), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi, type Bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, plainPleat, twistWords } from './build';
import { PAPER, type Seg, grid, squareFrame, squareGridSteps } from './cp-lib';

const plus = (a: Bi, b: Bi): Bi => bi(a.ru + b.ru, a.en + b.en);

// The collapse pattern in grid units of 1/8: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [2, 1, 3, 2, 'V'],
  [2, 1, 2, 0, 'V'],
  [3, 2, 3, 0, 'M'],
  [3, 2, 2, 3, 'V'],
  [3, 2, 5, 2, 'V'],
  [2, 3, 6, 3, 'M'],
  [2, 3, 1, 2, 'V'],
  [2, 3, 2, 5, 'V'],
  [1, 2, 1, 6, 'M'],
  [1, 2, 2, 1, 'V'],
  [1, 2, 0, 2, 'V'],
  [2, 1, 0, 1, 'M'],
  [2, 5, 3, 6, 'V'],
  [2, 5, 6, 5, 'M'],
  [3, 6, 5, 6, 'V'],
  [3, 6, 2, 7, 'V'],
  [3, 6, 3, 8, 'M'],
  [2, 7, 2, 8, 'V'],
  [2, 7, 1, 6, 'V'],
  [2, 7, 0, 7, 'M'],
  [1, 6, 0, 6, 'V'],
  [1, 6, 2, 5, 'V'],
  [6, 1, 7, 2, 'V'],
  [6, 1, 8, 1, 'M'],
  [7, 2, 8, 2, 'V'],
  [7, 2, 6, 3, 'V'],
  [7, 2, 7, 6, 'M'],
  [6, 3, 6, 5, 'V'],
  [6, 3, 5, 2, 'V'],
  [5, 2, 6, 1, 'V'],
  [5, 2, 5, 0, 'M'],
  [6, 1, 6, 0, 'V'],
  [6, 5, 7, 6, 'V'],
  [7, 6, 6, 7, 'V'],
  [7, 6, 8, 6, 'V'],
  [6, 7, 8, 7, 'M'],
  [6, 7, 5, 6, 'V'],
  [6, 7, 6, 8, 'V'],
  [5, 6, 5, 8, 'M'],
  [5, 6, 6, 5, 'V'],
] as const;
const SEGS: readonly Seg[] = grid(8, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0], [0, 0.5], [0.5, 0.5], [0.5, 0]];

export const squareTwist2x2: ModelDef = cpModel({
  slug: 'square-twist-2x2',
  title: bi("Четыре поворота", "Four twists"),
  blurb: bi("На одном листе складывают четыре квадратных поворота, и соседние повороты вращаются в разные стороны, деля между собой ступеньки.", "Four square twists are folded on one sheet; neighbouring twists turn opposite ways and share their pleats."),
  origin: { kind: 'mathematical', note: bi("Поворот относится к геометрическим узорам: расположение его сгибов следует из геометрии, и автора у него нет. Историк оригами Дэвид Листер считал, что тесселяции из поворотов начал складывать японский учитель математики Сюдзо Фудзимото, который в 1976 году сам издал первую книгу о них.", "A twist is a geometric pattern: its creases follow from geometry, so it has no author. The origami historian David Lister traced twist tessellations to Shuzo Fujimoto, a Japanese mathematics teacher who self-published the first book about them in 1976."), sources: ["huffman-tess", "lang-twists"] },
  catalog: { category: 'tessellations', tags: ["twist", "grid", "tessellation"], occasions: ["table", "gift-wrap"], sheets: 1, bases: [], techniques: ["origami.grid", "origami.square-twist", "origami.tessellation", "origami.pleat"] },
  paper: { shape: 'square', sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 4,
  minutes: 60,
  frame: squareFrame(),
  precrease: (book) => squareGridSteps(book, 8),
  segs: SEGS,
  edges: { say: bi("Наметьте долиной четыре маленьких ромба, по одному в центре каждой четверти листа. Стороны каждого ромба соединяют середины сторон квадрата из четырёх клеток, и проглаживать сгибы нужно только между этими точками.", "Fold and unfold four small valley diamonds, one at the centre of each quarter of the sheet. The sides of each diamond join the midpoints of the sides of a four-cell square; crease only between these points."), check: bi("В каждой четверти листа виден ромб, и все четыре ромба одинаковые.", "Each quarter of the sheet shows a diamond, and all four diamonds are the same.") },
  collapse: {
    say: plus(twistWords.collapseSay(bi("каждый ромб", "each diamond")), bi(" Начните с одного поворота, затем сложите соседний: он повернётся в обратную сторону, и общая ступенька между ними ляжет сама.", " Start with one twist, then fold its neighbour: it turns the opposite way, and the pleat they share settles by itself.")),
    check: bi("Четыре ромба повернулись, причём соседние в разные стороны, ступеньки между ними легли без поперечных заломов, а каждая сторона листа стала вдвое короче.", "The four diamonds have turned, neighbours in opposite directions, the pleats between them lie without cross-creases, and the sheet has shrunk to half its side."),
    mistakes: (book) => [plainPleat(book, [0.25, 0, 0.25, 1, 'V'], [0.375, 0, 0.375, 1, 'M'], twistWords.plainWhy)],
  },
  silhouette: SILHOUETTE,
});
