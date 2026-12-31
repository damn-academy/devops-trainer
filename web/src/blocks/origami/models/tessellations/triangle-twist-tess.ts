// Model «Соты из треугольных поворотов» (Triangle twist honeycomb), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi, type Bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, twistWords } from './build';
import { PAPER, type Seg, hexGrid, hexGridSteps, polygonFrame } from './cp-lib';

const plus = (a: Bi, b: Bi): Bi => bi(a.ru + b.ru, a.en + b.en);

// The collapse pattern in hex-lattice coordinates (step 0.5/12): [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 2, -2, 0, 'V'],
  [0, 2, 0, 6, 'V'],
  [-2, 0, -2, 10, 'M'],
  [-2, 0, 2, -2, 'V'],
  [-2, 0, -6, 0, 'V'],
  [2, -2, -8, -2, 'M'],
  [2, -2, 0, 2, 'V'],
  [2, -2, 6, -6, 'V'],
  [0, 2, 10, -8, 'M'],
  [6, -6, 8, -10, 'V'],
  [6, -6, 6, -12, 'M'],
  [8, -10, 8, -12, 'V'],
  [8, -10, 10, -8, 'V'],
  [8, -10, 12, -10, 'M'],
  [10, -8, 12, -8, 'V'],
  [10, -8, 6, -6, 'V'],
  [2, 8, -2, 10, 'V'],
  [2, 8, -2, 12, 'M'],
  [-2, 10, -4, 12, 'V'],
  [-2, 10, 0, 6, 'V'],
  [0, 6, 2, 8, 'V'],
  [0, 6, 6, 6, 'M'],
  [2, 8, 4, 8, 'V'],
  [-8, -2, -6, 0, 'V'],
  [-6, 0, -10, 2, 'V'],
  [-6, 0, -12, 6, 'M'],
  [-10, 2, -12, 4, 'V'],
  [-10, 2, -8, -2, 'V'],
  [-10, 2, -10, -2, 'M'],
  [-8, -2, -8, -4, 'V'],
] as const;
const SEGS: readonly Seg[] = hexGrid(12, RAW);
// The folded flat silhouette computed by the same folder, seen from the side the engine shows (mirrored in x).
const SILHOUETTE: [number, number][] = [[-0.1667, 0.5], [-0.125, 0.4278], [-0.25, 0.2113], [-0.5833, 0.2113], [-0.6667, 0.3557], [-0.75, 0.3557], [-0.875, 0.5722], [-0.7083, 0.8608], [-0.5417, 0.8608], [-0.5, 0.933], [-0.25, 0.933], [-0.0833, 0.6443]];

export const triangleTwistTess: ModelDef = cpModel({
  slug: 'triangle-twist-tess',
  title: bi("Соты из треугольных поворотов", "Triangle twist honeycomb"),
  blurb: bi("На шестиугольнике складывают четыре треугольных поворота: центральный и три соседних, которые вращаются в обратную сторону.", "Four triangle twists are folded on a hexagon: a central one and three neighbours that turn the other way."),
  origin: { kind: 'mathematical', note: bi("Поворот относится к геометрическим узорам: расположение его сгибов следует из геометрии, и автора у него нет. Историк оригами Дэвид Листер считал, что тесселяции из поворотов начал складывать японский учитель математики Сюдзо Фудзимото, который в 1976 году сам издал первую книгу о них.", "A twist is a geometric pattern: its creases follow from geometry, so it has no author. The origami historian David Lister traced twist tessellations to Shuzo Fujimoto, a Japanese mathematics teacher who self-published the first book about them in 1976."), sources: ["huffman-tess", "lang-twists"] },
  catalog: { category: 'tessellations', tags: ["twist", "hexagon", "tessellation", "triangle-grid"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.grid", "origami.twist-fold", "origami.tessellation", "origami.haga-thirds"] },
  paper: { shape: 'hexagon', sizeCm: [30, 40], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 5,
  minutes: 150,
  frame: polygonFrame(6, 0, 'hexagon'),
  precrease: (book) => hexGridSteps(book, 6),
  segs: SEGS,
  edges: { say: bi("Наметьте долиной четыре маленьких треугольника: один в центре вершиной вверх и три вокруг него, каждый в двух шагах сетки от центра и повёрнутый в обратную сторону.", "Fold and unfold four small valley triangles: one at the centre pointing up and three round it, each two grid steps from the centre and turned the other way."), check: bi("Вокруг центрального треугольника на равных расстояниях лежат три треугольника, повёрнутые зеркально к нему.", "Three triangles mirrored to the central one lie round it at equal distances.") },
  collapse: {
    say: plus(twistWords.collapseSay(bi("каждый треугольник", "each triangle")), bi(" Сначала сложите центральный поворот, потом соседей: каждая общая ступенька соединяет центральный треугольник с одним из соседних.", " Fold the central twist first, then the neighbours: each shared pleat joins the central triangle to one neighbour.")),
    check: bi("Все четыре треугольника повернулись, общие ступеньки легли между ними без поперечных заломов, а свободные ступеньки ушли к краям.", "All four triangles have turned, the shared pleats lie between them without cross-creases, and the free pleats run out to the edges."),
  },
  silhouette: SILHOUETTE,
});
