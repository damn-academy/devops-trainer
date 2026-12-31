// Froglet (frog): a sitting frog seen from the front, from the waterbomb base,
// package pass2-animals. Lines are given in the frame of the folded model
// (L.now): the waterbomb base lies with its point up at (0.25, 0.75) and its
// base from (−0.25, 0.25) to (0.75, 0.25).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';

const EYE_L = L.now([0.04, 0.25], [-0.08, 0.4]);
const EYE_R = L.now([0.46, 0.25], [0.58, 0.4]);
const FOOT_L = L.now([-0.14, 0.25], [-0.1, 0.4]);
const FOOT_R = L.now([0.64, 0.25], [0.6, 0.4]);
const HEAD = L.now([0, 0.42], [0.5, 0.42]);
const CHIN = L.now([0.1, 0.25], [0.4, 0.25]);
const LID_L = L.now([0, 0.47], [0.2, 0.495]);
const LID_R = L.now([0.5, 0.47], [0.3, 0.495]);

export const frog: ModelDef = {
  id: 'origami.model.frog',
  title: bi('Лягушонок', 'Froglet'),
  blurb: bi('Лягушонок сидит и смотрит на нас: широкое плоское тело, два круглых глаза на макушке и лапки, расставленные внизу.', 'A froglet sits and looks at us: a wide flat body, two round eyes on top and its feet set apart at the bottom.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['frog', 'pond'], occasions: ['children'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.waterbomb-base', 'origami.valley', 'origami.mountain'] },
  paper: square('paper.green', ['kami'], [15, 25], 'paper.green'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе: прежняя голова лягушонка из треугольника без подписи читалась как лодочка. Теперь это весь лягушонок спереди: передние клапаны базовой формы «водяная бомбочка» подняты и стали глазами, их кончики загнуты назад, чтобы глаза были круглыми, нижние углы отогнуты назад и выглядывают снизу лапками, а вершина спрятана за телом. Каждая линия проверена тестом складываемости на движке курса.',
    'Designed for the course in the second pass: the earlier froglet’s head from a triangle read as a little boat without its caption. It is now the whole froglet seen from the front: the front flaps of the waterbomb base are lifted to become the eyes, their tips are folded behind so that the eyes are round, the bottom corners are folded behind and peep out below as feet, and the point is hidden behind the body. Every line is checked by the fold test on the course engine.',
  ),
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [valley({ line: EYE_L, moving: P.now(-0.2, 0.26), layers: { top: 1 } }), valley({ line: EYE_R, moving: P.now(0.7, 0.26), layers: { top: 1 } })],
      say: bi('Поднимите оба угла переднего слоя вверх: каждая складка-долина начинается на нижнем крае недалеко от середины и идёт вверх и наружу. Кончики углов встанут у верхних краёв треугольника.', 'Lift both corners of the front layer up: each valley crease starts on the bottom edge not far from the middle and runs up and outwards. The tips of the corners stand up near the upper edges of the triangle.'),
      check: bi('Два поднятых угла стоят симметрично, а задние углы по-прежнему торчат в стороны.', 'The two lifted corners stand symmetrically, and the back corners still stick out to the sides.'),
    },
    {
      do: [mountain({ line: FOOT_L, moving: P.now(-0.24, 0.255), layers: 'all' }), mountain({ line: FOOT_R, moving: P.now(0.74, 0.255), layers: 'all' })],
      say: bi('Отогните назад горой оба боковых угла через все слои, по почти вертикальным линиям у самых краёв. Углы уйдут за модель, а их кончики выглянут снизу.', 'Mountain-fold both side corners behind through every layer, along nearly vertical lines close to the edges. The corners go behind the model, and their tips peep out at the bottom.'),
      check: bi('Бока модели стали крутыми, а внизу по краям видны два маленьких острых уголка: это лапки.', 'The sides of the model have become steep, and two small sharp corners show at the bottom on both sides: these are the feet.'),
    },
    {
      do: [mountain({ line: HEAD, moving: P.now(0.25, 0.74), layers: { bottom: 2 } })],
      say: bi('Отогните вершину назад горой по горизонтальной линии ниже поднятых углов, захватив только два задних слоя. Над прямым верхним краем останутся торчать два поднятых угла.', 'Mountain-fold the point behind along a horizontal line below the lifted corners, taking only the two back layers. Two lifted corners stay sticking up above the straight top edge.'),
      check: bi('Верхний край прямой, над ним видны два кончика, а вершина свисает снизу посередине.', 'The top edge is straight, two tips show above it, and the point hangs down at the bottom in the middle.'),
    },
    {
      do: [valley({ line: CHIN, moving: P.now(0.25, 0.12), layers: { bottom: 2 } })],
      say: bi('Поднимите свисающую вершину вверх по нижнему краю модели: она ляжет на тело посередине.', 'Fold the hanging point up along the bottom edge of the model: it lands on the middle of the body.'),
      check: bi('Нижний край модели снова прямой от одной лапки до другой.', 'The bottom edge of the model is straight again from one foot to the other.'),
    },
    {
      do: [mountain({ line: LID_L, moving: P.now(0.1, 0.52), layers: { top: 1 } }), mountain({ line: LID_R, moving: P.now(0.4, 0.52), layers: { top: 1 } })],
      say: bi('Загните назад горой самые кончики обоих поднятых углов. Острые кончики исчезнут, и глаза станут круглыми бугорками.', 'Mountain-fold the very tips of both lifted corners behind. The sharp tips disappear, and the eyes become round bumps.'),
      check: bi('Над верхним краем по бокам видны два тупых бугорка одинаковой высоты.', 'Two blunt bumps of the same height show above the top edge on both sides.'),
    },
  ],
  expect: { flat: { silhouette: [[0.58, 0.42], [0.5748, 0.42], [0.4948, 0.4707], [0.4079, 0.4815], [0.384, 0.4345], [0.4161, 0.445], [0.4217, 0.42], [0.0782, 0.42], [0.0839, 0.445], [0.116, 0.4345], [0.0921, 0.4815], [0.0052, 0.4707], [-0.0748, 0.42], [-0.08, 0.42], [-0.1, 0.4], [-0.14, 0.25], [-0.0446, 0.1952], [-0.0594, 0.25], [0.5594, 0.25], [0.5446, 0.1952], [0.64, 0.25], [0.6, 0.4]] } },
};
