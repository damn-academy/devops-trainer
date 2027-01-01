// Imoseyama (妹背山), one of the simplest connected cranes of Hiden senbazuru orikata
// (Kyoto, 1797). The plate (Met 2013.824, image 9) draws a sheet twice as long
// as it is wide with one cut along its middle line from a long side to the
// centre, and two cranes that stay joined by the uncut half of that line.
//
// Geometry. The sheet lies along x, 1 × 0.5: the left square A is
// [0, 0.5] × [0, 0.5], the right square B is its mirror image. The slit runs
// up the middle line from the bottom edge to the centre (0.5, 0.25), so the
// squares stay joined along J = (0.5, 0.25)–(0.5, 0.5). In the crane of
// crane.ts that half edge runs from a wing tip to the middle of the edge, and
// the petal fold tucks it under the wing. Each square folds the crane of
// crane.ts stage by stage (_connected.ts); B is the mirror image of A folded
// from the other side, and J folds as a valley, so B's crane lies on A's and
// the two cranes share the wing whose edge is J. A flat model cannot open the
// pair: the cranes coincide in every flat state, and the engine's 3D solver
// does not converge on a slit sheet (checked 31.12.2026), so the model ends
// flat with the two cranes on top of each other.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, rotate, turnOver } from '../../../../engine/fold/ops';
import { P } from '../../../../engine/fold/refs';
import { collapseStage, diagonals, middles, square, type Slit, type CraneSquare } from './_connected';
import { st, traditional } from './_kit';

const A = square([0, 0], 0.5);
const B = square([0.5, 0], 0.5, 0, true);
const BOTH: CraneSquare[] = [A, { map: B, flip: true }];
const J = [{ a: [0.5, 0.25] as [number, number], b: [0.5, 0.5] as [number, number], assign: 'V' as const }];
const FIX: [number, number] = [0.02, 0.01];
const SLITS: Slit[] = [[[0.5, -0.01], [0.5, 0.25]]];

export const imoseyama: ModelDef = {
  id: 'origami.model.imoseyama',
  title: bi('Имосеяма', 'Imoseyama'),
  blurb: bi('Два журавля из одного листа с надрезом, которые делят одно крыло: одна из самых простых моделей книги 1797 года о тысяче журавлей. Журавли стоят спинами друг к другу, и спереди пара похожа на одного журавля с двумя шеями и двумя хвостами.', 'Two cranes from one slit sheet that share a wing: one of the simplest models of the 1797 book of a thousand cranes. The cranes stand back to back, and from the front the pair looks like one crane with two necks and two tails.'),
  origin: traditional(
    'Модель «Имосеяма» (妹背山) из книги «Хидэн сэмбадзуру ориката», вышедшей в Киото в 1797 году. На её странице нарисованы лист вдвое длиннее своей ширины с одним надрезом и два журавля. Модели книги придумал Гидо Итиэн, настоятель храма Тёэн-дзи в Кувана.',
    'The Imoseyama model (妹背山) from Hiden senbazuru orikata, published in Kyoto in 1797. Its page shows a sheet twice as long as it is wide with one cut, and two cranes. The models of the book were designed by Gidō Ichien, abbot of the Chōen-ji temple in Kuwana.',
    ['met-senbazuru-1797', 'pphp-connected-cranes', 'kuwana-city'],
  ),
  designNote: bi(
    'Книга рисует два журавля спинами друг к другу, поэтому спереди они выглядят как один журавль с двумя шеями и двумя хвостами. Схема складывает журавлей так же: перемычка спрятана в общем крыле, и второй журавль ложится на первый. Готовую пару слегка разводят руками, чтобы стали видны обе шеи и оба хвоста, как на рисунке книги.',
    'The book draws the two cranes back to back, so that from the front they look like one crane with two necks and two tails. The diagram folds the cranes the same way: the bridge is hidden in the shared wing, and the second crane lies on the first. The finished pair is eased apart by hand so that both necks and both tails show, as in the book\'s drawing.',
  ),
  catalog: {
    category: 'traditional',
    tags: ['crane', 'connected cranes', 'senbazuru', 'japan', 'cut', 'rokoan'],
    occasions: ['wedding'],
    sheets: 1,
    bases: ['origami.base.preliminary', 'origami.base.bird'],
    techniques: ['origami.precrease', 'origami.petal-fold', 'origami.inside-reverse'],
  },
  paper: { shape: 'rect', ratio: 2, sizeCm: [15, 30], front: 'paper.red', back: 'paper.white', kinds: ['washi', 'kami'], cuts: true },
  difficulty: 4,
  minutes: 30,
  steps: [
    st(
      cut({ from: P.now(0.5, -0.01), to: P.paper(0.5, 0.25) }),
      ['Положите лист белой стороной вверх, длинной стороной к себе. Разрежьте его посередине от нижнего края ровно до центра листа.', 'Lay the sheet white side up, long side towards you. Cut it along the middle from the bottom edge exactly to the centre of the sheet.'],
      ['Лист разделён на два квадрата, которые соединены только верхней половиной общей стороны.', 'The sheet is split into two squares that are joined only by the upper half of their common side.'],
    ),
    st(
      [...middles(A), ...middles(B)],
      ['Сложите каждый квадрат пополам по горизонтали и по вертикали и разверните. Складывайте квадраты по одному и сгибайте ту половину квадрата, которая не держится за перемычку.', 'Fold each square in half across and up and unfold. Fold the squares one at a time, and each time fold the half of the square that is not joined to the bridge.'],
      ['На каждом квадрате две средние линии, а перемычка осталась ровной.', 'Each square shows two middle lines, and the bridge is still flat.'],
    ),
    st(turnOver(), ['Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.']),
    st(
      [...diagonals(A), ...diagonals(B)],
      ['Сложите каждый квадрат по обеим диагоналям и разверните.', 'Fold each square along both diagonals and unfold.'],
      ['На каждом квадрате диагонали лежат впадинами, а средние линии гребнями.', 'On each square the diagonals are troughs and the middle lines are ridges.'],
    ),
    st(turnOver(), ['Переверните лист белой стороной вверх.', 'Turn the sheet white side up.']),
    st(
      collapseStage(1, BOTH, FIX, SLITS, J),
      ['Сложите из каждого квадрата предварительную базовую форму, как в начале журавля, и перегните перемычку долиной: правая форма ляжет на левую.', 'Collapse each square into the preliminary base, as at the start of the crane, and valley fold the bridge: the right base comes to lie on the left one.'],
      ['Две предварительные базовые формы лежат одна на другой, и перемычка стала сгибом по их общему краю.', 'Two preliminary bases lie one on the other, and the bridge has become a fold along their common edge.'],
    ),
    st(
      collapseStage(2, BOTH, FIX, SLITS),
      ['Сделайте из каждой формы базу «птица»: наметьте линии-змей и поднимите лепесток спереди и сзади. Лепесток на том клапане, к краю которого идёт перемычка, подворачивает её внутрь, поэтому на этом клапане делайте лепесток у обеих форм одновременно.', 'Turn each base into the bird base: crease the kite lines and lift the petal at the front and at the back. The petal on the flap whose edge carries the bridge tucks the bridge inside, so make that petal on both bases at once.'],
      ['Две базы «птица» лежат одна на другой, а перемычка спряталась под лепестками одного клапана.', 'Two bird bases lie one on the other, and the bridge is hidden under the petals of one flap.'],
    ),
    st(
      collapseStage(3, BOTH, FIX, SLITS),
      ['Сузьте нижние ноги обеих баз с обеих сторон, как в журавле.', 'Narrow the lower legs of both bases on both sides, as in the crane.'],
      ['У каждой базы две узкие ноги.', 'Each base has two narrow legs.'],
    ),
    st(
      collapseStage(4, BOTH, FIX, SLITS),
      ['Поднимите ноги внутренними обратными складками. У каждого журавля одна нога станет шеей, а другая хвостом.', 'Raise the legs with inside reverse folds: on each crane one becomes the neck and the other the tail.'],
      ['У обоих журавлей шея и хвост поднялись между слоями тела.', 'On both cranes the neck and the tail rise between the layers of the body.'],
    ),
    st(
      collapseStage(5, BOTH, FIX, SLITS),
      ['Отогните кончики шей внутренними обратными складками, чтобы получились головы.', 'Bend the tips of the necks with inside reverse folds to make the heads.'],
      ['Обе головы смотрят вниз и вперёд.', 'Both heads point down and forwards.'],
    ),
    st(
      collapseStage(6, BOTH, FIX, SLITS),
      ['Опустите крылья обоих журавлей. Крылья с перемычкой лежат одно на другом, поэтому их опускают вместе.', 'Fold down the wings of both cranes. The wings that carry the bridge lie on each other, so they go down together.'],
      ['Два журавля лежат один на другом и соединены перемычкой внутри общего крыла.', 'Two cranes lie one on the other, joined by the bridge inside their shared wing.'],
    ),
    st(rotate({ deg: 45 }), ['Поверните пару крыльями вверх.', 'Turn the pair wings up.']),
  ],
  final: { view: { yaw: 20, pitch: 25 } },
  expect: {
    flat: {
      silhouette: [[0.0115, 0.1267], [0.0058, 0.1128], [0.0221, 0.025], [-0.0705, 0.1176], [-0.0648, 0.1037], [0.0344, -0.0407], [0.0722, -0.0251], [0.11, -0.0407], [0.1893, 0.0748], [0.2006, 0.0475], [0.2008, 0.0475], [0.2008, 0.062], [0.196, 0.0847], [0.1843, 0.087], [0.1223, 0.025], [0.1386, 0.1128], [0.1328, 0.1267]],
      tol: 0.01,
    },
  },
};
