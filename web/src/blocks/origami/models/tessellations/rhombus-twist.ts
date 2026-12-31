// Model «Ромбический поворот» (Rhombus twist), category `tessellations`, package P8.
// Built by cpModel from the checked crease pattern below; see cp-lib.ts.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cpModel, twistWords } from './build';
import { PAPER, type Seg, hexGrid, hexGridSteps, polygonFrame } from './cp-lib';

// The collapse pattern in hex-lattice coordinates (step 0.5/6): [x1, y1, x2, y2, mountain or valley].
// Checked by P8's reference folder (Maekawa, Kawasaki, big-little-big, layer order).
const RAW = [
  [0, -3, 2, -1, 'V'],
  [0, -3, 0, -6, 'V'],
  [2, -1, 2, -6, 'M'],
  [2, -1, 0, 3, 'V'],
  [2, -1, 6, -5, 'V'],
  [0, 3, 6, -3, 'M'],
  [0, 3, -2, 1, 'V'],
  [0, 3, 0, 6, 'V'],
  [-2, 1, -2, 6, 'M'],
  [-2, 1, 0, -3, 'V'],
  [-2, 1, -6, 5, 'V'],
  [0, -3, -6, 3, 'M'],
] as const;
const SEGS: readonly Seg[] = hexGrid(6, RAW);
// The folded flat silhouette computed by the same folder.
const SILHOUETTE: [number, number][] = [[0.25, 0.067], [0.3333, 0.2113], [0.25, 0.3557], [0.2917, 0.4278], [0.4583, 0.4278], [0.5, 0.5], [1, 0.5], [0.9167, 0.3557], [1, 0.2113], [0.9583, 0.1392], [0.7917, 0.1392], [0.75, 0.067]];

export const rhombusTwist: ModelDef = cpModel({
  slug: 'rhombus-twist',
  title: bi("Ромбический поворот", "Rhombus twist"),
  blurb: bi("В этом повороте центральной фигурой служит ромб с углами 60° и 120°, и ступеньки выходят из его острых и тупых углов по-разному.", "In this twist the centre shape is a rhombus with 60° and 120° corners, and the pleats leave its sharp and blunt corners differently."),
  origin: { kind: 'mathematical', note: bi("Поворот относится к геометрическим узорам: расположение его сгибов следует из геометрии, и автора у него нет. Историк оригами Дэвид Листер считал, что тесселяции из поворотов начал складывать японский учитель математики Сюдзо Фудзимото, который в 1976 году сам издал первую книгу о них.", "A twist is a geometric pattern: its creases follow from geometry, so it has no author. The origami historian David Lister traced twist tessellations to Shuzo Fujimoto, a Japanese mathematics teacher who self-published the first book about them in 1976."), sources: ["huffman-tess", "lang-twists"] },
  catalog: { category: 'tessellations', tags: ["twist", "hexagon", "triangle-grid"], occasions: ["table"], sheets: 1, bases: [], techniques: ["origami.grid", "origami.twist-fold", "origami.pleat"] },
  paper: { shape: 'hexagon', sizeCm: [20, 30], front: PAPER.crimson, back: PAPER.white, kinds: ['kami'] } as ModelDef['paper'],
  difficulty: 4,
  minutes: 50,
  frame: polygonFrame(6, 0, 'hexagon'),
  precrease: (book) => hexGridSteps(book, 6),
  segs: SEGS,
  edges: { say: bi("Наметьте долиной четыре коротких сгиба, которые образуют ромб в центре листа. Две стороны ромба идут вертикально, а две другие под углом 30° к горизонтали, и все четыре вершины лежат на пересечениях сетки.", "Fold and unfold the four short valley creases of the rhombus at the centre of the sheet. Two sides run vertically and two at 30° to the horizontal; all four corners lie on grid intersections."), check: bi("В центре виден ромб с острыми углами 60° сверху и снизу.", "A rhombus with its sharp 60° corners at top and bottom shows at the centre.") },
  collapse: {
    say: twistWords.collapseSay(bi("ромб", "the rhombus")),
    check: bi("Ромб повернулся, четыре ступеньки легли вокруг него, и сложенный лист вытянулся по диагонали ромба.", "The rhombus has turned, four pleats lie round it, and the folded sheet is stretched along the rhombus diagonal."),
  },
  silhouette: SILHOUETTE,
});
