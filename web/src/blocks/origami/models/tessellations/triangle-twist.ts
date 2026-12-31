// Model «Треугольный поворот» (Triangle twist), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, twistWords } from './build';
import { PAPER, type Seg, hexGrid, hexGridSteps, polygonFrame } from './cp-lib';

// The collapse pattern in hex-lattice coordinates (step 0.5/6): [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, 2, -2, 0, 'V'],
  [0, 2, 0, 6, 'V'],
  [-2, 0, -2, 6, 'M'],
  [-2, 0, 2, -2, 'V'],
  [-2, 0, -6, 0, 'V'],
  [2, -2, -4, -2, 'M'],
  [2, -2, 0, 2, 'V'],
  [2, -2, 6, -6, 'V'],
  [0, 2, 6, -4, 'M'],
] as const;
const SEGS: readonly Seg[] = hexGrid(6, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0.7887], [0.1667, 0.7887], [0.25, 0.933], [0.75, 0.933], [0.6667, 0.7887], [0.75, 0.6443], [0.5, 0.2113], [0.4167, 0.3557], [0.25, 0.3557]];

export const triangleTwist: ModelDef = cpModel({
  slug: 'triangle-twist',
  title: bi("Треугольный поворот", "Triangle twist"),
  blurb: bi("Треугольник в центре шестиугольника поворачивается, и три ступеньки расходятся от него под углом 120°.", "A triangle at the centre of a hexagon turns, and three pleats leave it at 120° to each other."),
  origin: { kind: 'mathematical', note: bi("Поворот — геометрический узор: его складки задаёт сама геометрия, а не автор. Историк оригами Дэвид Листер считал, что тесселяции из поворотов начал складывать японский учитель математики Сюдзо Фудзимото, который в 1976 году сам издал первую книгу о них.", "A twist is a geometric pattern: geometry fixes its creases, not an author. The origami historian David Lister traced twist tessellations to Shuzo Fujimoto, a Japanese mathematics teacher who self-published the first book about them in 1976."), sources: ["huffman-tess", "lang-twists"] },
  catalog: { category: 'tessellations', tags: ["twist", "hexagon", "triangle-grid"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.grid", "origami.twist-fold", "origami.pleat", "origami.hexagon-from-square"] },
  paper: { shape: 'hexagon', sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 45,
  frame: polygonFrame(6, 0, 'hexagon'),
  precrease: (book) => hexGridSteps(book, 6),
  segs: SEGS,
  edges: { say: bi("Сложите и разверните долинами три короткие складки вокруг центра: они образуют правильный треугольник, вершины которого лежат на пересечениях сетки в двух шагах от центра. Сгибайте только между этими точками.", "Fold and unfold three short valley creases round the centre: they form an equilateral triangle whose corners lie on grid intersections two steps from the centre. Crease only between these points."), check: bi("В центре шестиугольника виден треугольник, повёрнутый относительно сетки.", "A triangle turned against the grid shows at the centre of the hexagon.") },
  collapse: {
    say: twistWords.collapseSay(bi("треугольник", "the triangle")),
    check: bi("Треугольник повернулся, три ступеньки легли вокруг него, и шестиугольник превратился в фигуру с тремя выступами.", "The triangle has turned, three pleats lie round it, and the hexagon has become a shape with three lobes."),
  },
  silhouette: SILHOUETTE,
});
