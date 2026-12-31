// Model «Шестиугольный поворот» (Hexagon twist), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, twistWords } from './build';
import { PAPER, type Seg, hexGrid, hexGridSteps, polygonFrame } from './cp-lib';

// The collapse pattern in hex-lattice coordinates (step 0.5/6): [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [2, 0, 0, 2, 'V'],
  [2, 0, 6, 0, 'V'],
  [0, 2, 4, 2, 'M'],
  [0, 2, -2, 2, 'V'],
  [0, 2, 0, 6, 'V'],
  [-2, 2, -2, 6, 'M'],
  [-2, 2, -2, 0, 'V'],
  [-2, 2, -6, 6, 'V'],
  [-2, 0, -6, 4, 'M'],
  [-2, 0, 0, -2, 'V'],
  [-2, 0, -6, 0, 'V'],
  [0, -2, -4, -2, 'M'],
  [0, -2, 2, -2, 'V'],
  [0, -2, 0, -6, 'V'],
  [2, -2, 2, -6, 'M'],
  [2, -2, 2, 0, 'V'],
  [2, -2, 6, -6, 'V'],
  [2, 0, 6, -4, 'M'],
] as const;
const SEGS: readonly Seg[] = hexGrid(6, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0.5, 0.7887], [0.6667, 0.7887], [0.75, 0.933], [0.8333, 0.7887], [1, 0.7887], [0.9167, 0.6443], [1, 0.5], [0.8333, 0.5], [0.75, 0.3557], [0.6667, 0.5], [0.5, 0.5], [0.5833, 0.6443]];

export const hexagonTwist: ModelDef = cpModel({
  slug: 'hexagon-twist',
  title: bi("Шестиугольный поворот", "Hexagon twist"),
  blurb: bi("Шестиугольник в центре листа поворачивается, а шесть ступенек ложатся вокруг него звездой.", "A hexagon at the centre of the sheet turns, and six pleats lie round it like a star."),
  origin: { kind: 'mathematical', note: bi("Поворот относится к геометрическим узорам: расположение его сгибов следует из геометрии, и автора у него нет. Историк оригами Дэвид Листер считал, что тесселяции из поворотов начал складывать японский учитель математики Сюдзо Фудзимото, который в 1976 году сам издал первую книгу о них.", "A twist is a geometric pattern: its creases follow from geometry, so it has no author. The origami historian David Lister traced twist tessellations to Shuzo Fujimoto, a Japanese mathematics teacher who self-published the first book about them in 1976."), sources: ["huffman-tess", "lang-twists"] },
  catalog: { category: 'tessellations', tags: ["twist", "hexagon", "triangle-grid", "star"], occasions: ["table", "new-year"], sheets: 1, bases: [], techniques: ["origami.grid", "origami.twist-fold", "origami.pleat", "origami.hexagon-from-square"] },
  paper: { shape: 'hexagon', sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 3,
  minutes: 45,
  frame: polygonFrame(6, 0, 'hexagon'),
  precrease: (book) => hexGridSteps(book, 6),
  segs: SEGS,
  collapse: {
    say: twistWords.collapseSay(bi("центральный шестиугольник", "the central hexagon")),
    check: bi("Центральный шестиугольник повернулся, шесть ступенек легли вокруг него лучами, и лист уменьшился примерно вдвое.", "The central hexagon has turned, six pleats lie round it like rays, and the sheet has shrunk to about half."),
  },
  silhouette: SILHOUETTE,
});
