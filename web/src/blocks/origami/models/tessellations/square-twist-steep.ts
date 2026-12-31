// Model «Наклонный квадратный поворот» (Steep square twist), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, plainPleat, twistWords } from './build';
import { PAPER, type Seg, grid, squareFrame, squareGridSteps } from './cp-lib';

// The collapse pattern in grid units of 1/16: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [5, 7, 9, 5, 'V'],
  [5, 7, 0, 7, 'V'],
  [9, 5, 0, 5, 'M'],
  [9, 5, 11, 9, 'V'],
  [9, 5, 9, 0, 'V'],
  [11, 9, 11, 0, 'M'],
  [11, 9, 7, 11, 'V'],
  [11, 9, 16, 9, 'V'],
  [7, 11, 16, 11, 'M'],
  [7, 11, 5, 7, 'V'],
  [7, 11, 7, 16, 'V'],
  [5, 7, 5, 16, 'M'],
] as const;
const SEGS: readonly Seg[] = grid(16, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0, 0.625], [0.75, 0.625], [0.75, -0.125], [0, -0.125]];

export const squareTwistSteep: ModelDef = cpModel({
  slug: 'square-twist-steep',
  title: bi("Наклонный квадратный поворот", "Steep square twist"),
  blurb: bi("Квадрат в центре повёрнут на угол, тангенс которого равен половине, поэтому ступеньки выходят из него под другим углом и получаются шире.", "The centre square is turned by the angle whose tangent is one half, so the pleats leave it at another angle and are wider."),
  origin: { kind: 'mathematical', note: bi("Поворот относится к геометрическим узорам: расположение его сгибов следует из геометрии, и автора у него нет. Историк оригами Дэвид Листер считал, что тесселяции из поворотов начал складывать японский учитель математики Сюдзо Фудзимото, который в 1976 году сам издал первую книгу о них.", "A twist is a geometric pattern: its creases follow from geometry, so it has no author. The origami historian David Lister traced twist tessellations to Shuzo Fujimoto, a Japanese mathematics teacher who self-published the first book about them in 1976."), sources: ["huffman-tess", "lang-twists"] },
  catalog: { category: 'tessellations', tags: ["twist", "grid"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.grid", "origami.twist-fold", "origami.square-twist", "origami.pleat"] },
  paper: { shape: 'square', sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 35,
  frame: squareFrame(),
  precrease: (book) => squareGridSteps(book, 16),
  segs: SEGS,
  edges: { say: bi("Наметьте долиной четыре коротких сгиба: каждый идёт по диагонали прямоугольника из 4 × 2 клеток, и вместе они образуют наклонный квадрат в центре листа. Проглаживайте сгибы только между отмеченными пересечениями сетки.", "Fold and unfold four short valley creases: each runs along the diagonal of a 4 × 2 cell rectangle, and together they form a tilted square at the centre of the sheet. Crease only between the marked grid intersections."), check: bi("В центре виден квадрат, наклонённый к сетке, и каждая его вершина лежит на пересечении линий сетки.", "A square tilted to the grid shows at the centre, and each of its corners lies on a grid intersection.") },
  collapse: {
    say: twistWords.collapseSay(bi("наклонный квадрат", "the tilted square")),
    check: bi("Наклонный квадрат повернулся больше чем на четверть оборота, четыре широкие ступеньки легли вокруг него, а лист уменьшился до трёх четвертей стороны.", "The tilted square has turned by more than a quarter of a revolution, four wide pleats lie round it, and the sheet has shrunk to three quarters of its side."),
    mistakes: (book) => [plainPleat(book, [0, 0.3125, 1, 0.3125, 'M'], [0, 0.4375, 1, 0.4375, 'V'], twistWords.plainWhy)],
  },
  silhouette: SILHOUETTE,
});
