// Hanamiguruma (花見車), "the flower-viewing carriage", from Hiden senbazuru
// orikata (Kyoto, 1797): a big crane with a small crane at each wing. The
// plate (Met 2013.824, image 8) and the step-by-step page of the Kuwana no
// Senbazuru preservation society give the sheet: a 5 × 3 rectangle from which
// two 1 × 2 corners are cut away, leaving a 3 × 3 square for the parent crane
// and a 1 × 1 square at two opposite corners for the young ones. A slit along
// the side each small square shares with the big one stops 2–3 mm short of
// the edge of the sheet (the plate marks the joint ツギ there), so each small
// square stays joined to the big one corner to corner, and the small crane's
// beak is the corner left joined there.
//
// Geometry. The sheet lies along x, 1 × 0.6 (one unit of the plate is 0.2).
// The parent square is [0.2, 0.8] × [0, 0.6]: its beak is the corner (0.2, 0)
// marked on the plate, its wings are the corners (0.2, 0.6) and (0.8, 0), and
// the joints are those wing tips, so the young cranes hang from the tips of
// the parent's wings as in the picture of the plate. Each small square is
// folded with its beak at the joint.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, cut, turnOver } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { collapseStage, diagonals, middles, square, type CraneSquare, type Slit } from './_connected';
import { st, traditional } from './_kit';

const U = 0.2;
const G = 0.04 * U;
// The parent: the unit crane turned a quarter turn clockwise, so that its beak (unit corner (1, 0)) is the paper corner (0.2, 0).
const PARENT = square([0.2, 0], 3 * U, 3);
// A quarter turn puts the unit beak (1, 0) at the small square's corner on the joint.
const LEFT = square([0, 2 * U], U, 1);
const RIGHT = square([0.8, 0], U, 3);
const ALL: CraneSquare[] = [PARENT, LEFT, RIGHT];
// Each slit runs half a kerf inside the small square, so the big square keeps its whole edge,
// and starts outside the sheet in the notch beside the small square.
const K = 0.0005;
const SLITS: Slit[] = [
  [[0.2 - K, 2 * U - 0.01], [0.2 - K, 0.6 - G]],
  [[0.8 + K, U + 0.01], [0.8 + K, G]],
];
// The precreases of a small square stop short of the strip its slit cuts away.
const E = 0.012;
const FIX: [number, number] = [0.5, 0.3];

export const hanamiguruma: ModelDef = {
  id: 'origami.model.hanamiguruma',
  title: bi('Ханамигурума', 'Hanamiguruma'),
  blurb: bi('Большой журавль и два журавлёнка на концах его крыльев из одного листа с надрезами: модель книги 1797 года о тысяче журавлей.', 'A big crane with a young crane at the tip of each wing, from one slit sheet: a model of the 1797 book of a thousand cranes.'),
  origin: traditional(
    'Модель «Ханамигурума» (花見車, «повозка для любования цветами») из книги «Хидэн сэмбадзуру ориката», вышедшей в Киото в 1797 году. Разметку листа и порядок складывания показывает и общество сохранения «журавлей Куваны».',
    'The Hanamiguruma model (花見車, “the flower-viewing carriage”) from Hiden senbazuru orikata, published in Kyoto in 1797. The Kuwana no Senbazuru preservation society also shows the layout of the sheet and the order of folding.',
    ['met-senbazuru-1797', 'kuwana-challenge', 'kuwana-city', 'pphp-connected-cranes'],
  ),
  catalog: {
    category: 'traditional',
    tags: ['crane', 'connected cranes', 'senbazuru', 'japan', 'cut', 'rokoan'],
    occasions: ['birthday'],
    sheets: 1,
    bases: ['origami.base.preliminary', 'origami.base.bird'],
    techniques: ['origami.precrease', 'origami.petal-fold', 'origami.inside-reverse'],
  },
  paper: {
    shape: 'custom',
    polygon: [[0.2, 0], [1, 0], [1, U], [0.8, U], [0.8, 0.6], [0, 0.6], [0, 2 * U], [0.2, 2 * U]],
    sizeCm: [25, 40],
    front: 'paper.red',
    back: 'paper.white',
    kinds: ['washi', 'kami'],
    cuts: true,
  },
  difficulty: 4,
  minutes: 40,
  steps: [
    st(
      [
        // The sheet is not convex: two flat creases along the lines to be cut split it into three convex squares first.
        collapse({ cp: { creases: [{ a: [0.2, 2 * U], b: [0.2, 0.6], assign: 'F' }, { a: [0.8, 0], b: [0.8, U], assign: 'F' }] }, fixed: P.paper(0.5, 0.3) }),
        cut({ from: P.now(SLITS[0][0][0], SLITS[0][0][1]), to: P.paper(SLITS[0][1][0], SLITS[0][1][1]) }), cut({ from: P.now(SLITS[1][0][0], SLITS[1][0][1]), to: P.paper(SLITS[1][1][0], SLITS[1][1][1]) })],
      ['Положите лист белой стороной вверх. Надрежьте его по границе каждого маленького квадрата с большим, не доходя 2–3 мм до края листа.', 'Lay the sheet white side up. Cut along the border between each small square and the big one, stopping 2–3 mm short of the edge of the sheet.'],
      ['Каждый маленький квадрат держится за угол большого квадрата узкой перемычкой у своего угла.', 'Each small square hangs on a corner of the big square by a narrow bridge at its own corner.'],
    ),
    st(
      [...middles(PARENT, [0.5, 0.9], [0.9, 0.5]), ...middles(LEFT, [0.5, 0.9], undefined, E), ...middles(RIGHT, [0.5, 0.9], undefined, E)],
      ['Сложите каждый квадрат пополам вдоль и поперёк и разверните. Маленький квадрат, соединённый со сгибаемой половиной, поворачивается вместе с ней.', 'Fold each square in half both ways and unfold. A small square that hangs on the half you fold simply turns with it.'],
      ['На каждом из трёх квадратов две средние линии.', 'Each of the three squares shows two middle lines.'],
    ),
    st(turnOver(), ['Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.']),
    st(
      [...diagonals(PARENT), ...diagonals(LEFT, undefined, undefined, E), ...diagonals(RIGHT, undefined, undefined, E)],
      ['Сложите каждый квадрат по обеим диагоналям и разверните.', 'Fold each square along both diagonals and unfold.'],
      ['На каждом квадрате диагонали лежат впадинами, а средние линии гребнями.', 'On each square the diagonals are troughs and the middle lines are ridges.'],
    ),
    st(turnOver(), ['Переверните лист белой стороной вверх.', 'Turn the sheet white side up.']),
    st(collapseStage(1, ALL, FIX, SLITS), ['Сложите из каждого квадрата предварительную базовую форму.', 'Collapse each square into the preliminary base.'], ['Три предварительные базовые формы, большая и две маленькие, соединены перемычками.', 'Three preliminary bases, a big one and two small ones, are joined by the bridges.']),
    st(collapseStage(2, ALL, FIX, SLITS), ['Сделайте из каждой формы базу «птица».', 'Turn each base into the bird base.'], ['Маленькие базы держатся за концы лепестков большой базы и лежат на её верхнем углу.', 'The small bases hang on the tips of the big base\'s petals and lie over its top corner.']),
    st(collapseStage(3, ALL, FIX, SLITS), ['Сузьте нижние ноги всех трёх баз.', 'Narrow the lower legs of all three bases.'], ['У каждой базы две узкие ноги.', 'Each base has two narrow legs.']),
    st(collapseStage(4, ALL, FIX, SLITS), ['Поднимите ноги внутренними обратными складками, чтобы получились шеи и хвосты.', 'Raise the legs with inside reverse folds to make the necks and tails.'], ['У всех трёх журавлей поднялись шея и хвост.', 'All three cranes have raised their necks and tails.']),
    st(collapseStage(5, ALL, FIX, SLITS), ['Сделайте головы внутренними обратными складками. У журавлят клюв остаётся у перемычки.', 'Make the heads with inside reverse folds. On the young cranes the beak stays at the bridge.'], ['У трёх журавлей есть головы.', 'The three cranes have heads.']),
    st(collapseStage(6, ALL, FIX, SLITS), ['Опустите крылья всех трёх журавлей.', 'Fold down the wings of all three cranes.'], ['Большой журавль держит двух журавлят на концах крыльев.', 'The big crane holds two young cranes at the tips of its wings.']),
  ],
  final: { view: { yaw: 20, pitch: 25 } },
  expect: { flat: { silhouette: [[0.4485,0.2486], [0.4554,0.2318], [0.5421,0.1724], [0.5421,0.1712], [0.4386,0.1712], [0.4306,0.1592], [0.4457,0.136], [0.4585,0.1232], [0.4446,0.1566], [0.5454,0.1378], [0.5762,0.1179], [0.5877,0.1294], [0.5906,0.1294], [0.61,0.1258], [0.6288,0.1712], [0.6742,0.19], [0.6706,0.2094], [0.6706,0.2123], [0.6821,0.2238], [0.6622,0.2546], [0.6357,0.3967], [0.6288,0.4133], [0.6288,0.2579], [0.6276,0.2579], [0.5682,0.3446], [0.5514,0.3515]], tol: 0.01 } },
};
