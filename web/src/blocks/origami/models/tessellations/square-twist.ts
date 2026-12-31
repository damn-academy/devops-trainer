// Model «Квадратный поворот» (Square twist), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, plainPleat, twistWords } from './build';
import { PAPER, type Seg, grid, squareFrame, squareGridSteps } from './cp-lib';

// The collapse pattern in grid units of 1/8: [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [4, 3, 5, 4, 'V'],
  [4, 3, 4, 0, 'V'],
  [5, 4, 5, 0, 'M'],
  [5, 4, 4, 5, 'V'],
  [5, 4, 8, 4, 'V'],
  [4, 5, 8, 5, 'M'],
  [4, 5, 3, 4, 'V'],
  [4, 5, 4, 8, 'V'],
  [3, 4, 3, 8, 'M'],
  [3, 4, 4, 3, 'V'],
  [3, 4, 0, 4, 'V'],
  [4, 3, 0, 3, 'M'],
] as const;
const SEGS: readonly Seg[] = grid(8, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0.25, 0], [0.25, 0.75], [1, 0.75], [1, 0]];

export const squareTwist: ModelDef = cpModel({
  slug: 'square-twist',
  title: bi("Квадратный поворот", "Square twist"),
  blurb: bi("Ромб в центре листа поворачивается на четверть оборота, а четыре ступеньки ложатся вокруг него вертушкой.", "A diamond at the centre of the sheet turns a quarter of a revolution, and four pleats lie round it like a pinwheel."),
  origin: { kind: 'mathematical', note: bi("Поворот относится к геометрическим узорам: расположение его сгибов следует из геометрии, и автора у него нет. Историк оригами Дэвид Листер считал, что тесселяции из поворотов начал складывать японский учитель математики Сюдзо Фудзимото, который в 1976 году сам издал первую книгу о них.", "A twist is a geometric pattern: its creases follow from geometry, so it has no author. The origami historian David Lister traced twist tessellations to Shuzo Fujimoto, a Japanese mathematics teacher who self-published the first book about them in 1976."), sources: ["huffman-tess", "lang-twists"] },
  catalog: { category: 'tessellations', tags: ["twist", "grid", "classic"], occasions: ["table", "gift-wrap"], sheets: 1, bases: [], techniques: ["origami.grid", "origami.twist-fold", "origami.square-twist", "origami.pleat"] },
  paper: { shape: 'square', sizeCm: [15, 25], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 30,
  frame: squareFrame(),
  precrease: (book) => squareGridSteps(book, 8),
  segs: SEGS,
  edges: { say: bi("Наметьте долиной четыре коротких сгиба: они соединяют середины сторон центрального квадрата из четырёх клеток и образуют ромб, повёрнутый на 45°. Проглаживайте сгибы только между отмеченными точками и не продолжайте их дальше.", "Fold and unfold four short valley creases joining the midpoints of the sides of the central four-cell square; together they make a diamond turned by 45°. Crease only between the marked points and do not run the crease further."), check: bi("В центре сетки виден ромб из четырёх коротких сгибов, и каждая его вершина лежит на пересечении линий сетки.", "A diamond of four short creases shows at the centre of the grid, and each of its corners lies on a grid intersection.") },
  collapse: {
    say: twistWords.collapseSay(bi("центральный ромб", "the central diamond")),
    check: bi("Центральный ромб повернулся на четверть оборота и снова лежит ромбом, четыре ступеньки легли вокруг него вертушкой, а весь лист уменьшился до трёх четвертей стороны.", "The central diamond has turned a quarter of a revolution and lies as a diamond again, four pleats lie round it like a pinwheel, and the whole sheet has shrunk to three quarters of its side."),
    mistakes: (book) => [plainPleat(book, [0.5, 0, 0.5, 1, 'V'], [0.625, 0, 0.625, 1, 'M'], twistWords.plainWhy)],
  },
  silhouette: SILHOUETTE,
});
