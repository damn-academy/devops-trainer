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
// The folded flat silhouette computed by the reference folder, moved rigidly into the engine's frame and split at the points where the engine splits its outline.
const SILHOUETTE: [number, number][] = [[0.75, 0.933013], [0.708333, 0.860844], [0.666667, 0.788675], [0.583333, 0.788675], [0.5, 0.788675], [0.458333, 0.716506], [0.416667, 0.644338], [0.375, 0.572169], [0.333333, 0.5], [0.291667, 0.427831], [0.25, 0.355662], [0.333333, 0.355662], [0.416667, 0.355662], [0.458333, 0.283494], [0.5, 0.211325], [0.583333, 0.211325], [0.666667, 0.211325], [0.75, 0.211325], [0.833333, 0.211325], [0.916667, 0.211325], [1.0, 0.211325], [0.958333, 0.283494], [0.916667, 0.355662], [0.958333, 0.427831], [1.0, 0.5], [0.958333, 0.572169], [0.916667, 0.644338], [0.875, 0.716506], [0.833333, 0.788675], [0.791667, 0.860844]];

export const triangleTwist: ModelDef = cpModel({
  slug: 'triangle-twist',
  title: bi("Треугольный поворот", "Triangle twist"),
  blurb: bi("Треугольник в центре шестиугольника поворачивается, и три ступеньки расходятся от него под углом 120°.", "A triangle at the centre of a hexagon turns, and three pleats leave it at 120° to each other."),
  origin: { kind: 'mathematical', note: bi("Поворот относится к геометрическим узорам: расположение его сгибов следует из геометрии, и автора у него нет. Историк оригами Дэвид Листер считал, что тесселяции из поворотов начал складывать японский учитель математики Сюдзо Фудзимото, который в 1976 году сам издал первую книгу о них.", "A twist is a geometric pattern: its creases follow from geometry, so it has no author. The origami historian David Lister traced twist tessellations to Shuzo Fujimoto, a Japanese mathematics teacher who self-published the first book about them in 1976."), sources: ["huffman-tess", "lang-twists"] },
  catalog: { category: 'tessellations', tags: ["twist", "hexagon", "triangle-grid"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.grid", "origami.twist-fold", "origami.pleat", "origami.hexagon-from-square"] },
  paper: { shape: 'hexagon', sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 45,
  frame: polygonFrame(6, 0, 'hexagon'),
  precrease: (book) => hexGridSteps(book, 6),
  segs: SEGS,
  edges: { say: bi("Наметьте долиной три коротких сгиба вокруг центра: они образуют правильный треугольник, вершины которого лежат на пересечениях сетки в двух шагах от центра. Проглаживайте сгибы только между этими точками.", "Fold and unfold three short valley creases round the centre: they form an equilateral triangle whose corners lie on grid intersections two steps from the centre. Crease only between these points."), check: bi("В центре шестиугольника виден треугольник, повёрнутый относительно сетки.", "A triangle turned against the grid shows at the centre of the hexagon.") },
  collapse: {
    say: twistWords.collapseSay(bi("треугольник", "the triangle")),
    check: bi("Треугольник повернулся, три ступеньки легли вокруг него, и шестиугольник превратился в фигуру с тремя выступами.", "The triangle has turned, three pleats lie round it, and the hexagon has become a shape with three lobes."),
  },
  silhouette: SILHOUETTE,
});
