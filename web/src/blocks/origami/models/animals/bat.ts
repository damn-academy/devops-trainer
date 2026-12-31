// Bat (bat): a full bat with spread wings from the waterbomb base, package
// pass2-animals. Lines are given in the frame of the folded model (L.now): the
// waterbomb base lies with its point up at (0.25, 0.75) and its base from
// (−0.25, 0.25) to (0.75, 0.25).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, use, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2, square } from './_kit';

const LEFT_WRIST = L.now([0.02, 0.25], [-0.1, 0.4]);
const RIGHT_WRIST = L.now([0.48, 0.25], [0.6, 0.4]);
const BODY = L.now([0, 0.44], [0.5, 0.44]);

export const bat: ModelDef = {
  id: 'origami.model.bat',
  title: bi('Летучая мышь', 'Bat'),
  blurb: bi('Летучая мышь с широко раскинутыми крыльями, острыми выступами на сгибах крыльев и коротким телом.', 'A bat with its wings spread wide, sharp points at the wrists of the wings and a short body.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['bat', 'night', 'halloween'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.waterbomb-base', 'origami.valley', 'origami.mountain'] },
  paper: square('paper.black', ['kami'], [15, 25], 'paper.black'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе, когда голова летучей мыши из треугольника не узнавалась без подписи: зритель видел в ней кошачью мордочку. Теперь это вся летучая мышь: крылья дают два нижних угла базовой формы «водяная бомбочка», передние клапаны подняты к верхнему краю и стали выступами на сгибах крыльев, а вершина базовой формы отогнута назад и вниз и стала коротким телом. Каждая линия проверена тестом складываемости на движке курса.',
    'Designed for the course in the second pass, when the bat’s head from a triangle was not recognised without its caption: viewers took it for a cat’s face. It is now the whole bat: the wings are the two bottom corners of the waterbomb base, the front flaps are lifted to the top edge and become the points at the wrists of the wings, and the point of the base is folded behind and down into a short body. Every line is checked by the fold test on the course engine.',
  ),
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [valley({ line: LEFT_WRIST, moving: P.now(-0.2, 0.26), layers: { top: 1 } })],
      say: bi('Поднимите левый угол переднего слоя вверх: складка-долина начинается на нижнем крае недалеко от середины и идёт вверх и влево. Угол ляжет на треугольник и встанет острым выступом.', 'Lift the left corner of the front layer up: the valley crease starts on the bottom edge not far from the middle and runs up and to the left. The corner lands on the triangle and stands up as a sharp point.'),
      check: bi('Кончик угла смотрит вверх и чуть влево, а задний слой по-прежнему кончается острым крылом слева.', 'The tip of the corner points up and slightly to the left, and the back layer still ends in a sharp wing on the left.'),
    },
    {
      do: [valley({ line: RIGHT_WRIST, moving: P.now(0.7, 0.26), layers: { top: 1 } })],
      say: bi('Так же поднимите правый угол переднего слоя, по зеркальной линии.', 'Lift the right corner of the front layer in the same way, along the mirrored line.'),
      check: bi('Два поднятых угла стоят симметрично по обе стороны от вершины.', 'The two lifted corners stand symmetrically on both sides of the point.'),
    },
    {
      do: [mountain({ line: BODY, moving: P.now(0.25, 0.74), layers: { bottom: 2 } })],
      say: bi('Отогните вершину треугольника назад горой по горизонтальной линии чуть ниже поднятых углов, захватив только два задних слоя. Вершина выйдет снизу между крыльями и станет телом, а поднятые углы останутся торчать над верхним краем.', 'Mountain-fold the point of the triangle behind along a horizontal line just below the lifted corners, taking only the two back layers. The point comes out at the bottom between the wings and becomes the body, while the lifted corners still stick up above the top edge.'),
      check: bi('Верхний край модели прямой, над ним торчат два острых выступа, а снизу посередине видно короткое тело.', 'The top edge of the model is straight, two sharp points stick up above it, and a short body shows at the bottom in the middle.'),
      mistakes: [{ do: [valley({ line: BODY, moving: P.now(0.25, 0.74), layers: 'all' })], why: bi('Вершина сложена вперёд вместе со всеми слоями, и поднятые углы ушли вниз вместе с ней. Отгибайте назад только задние слои.', 'The point was folded forward with every layer, and the lifted corners went down with it. Fold only the back layers, and fold them behind.') }],
    },
  ],
  expect: { flat: { silhouette: [[0.13, 0.25], [0.25, 0.13], [0.37, 0.25], [0.75, 0.25], [0.56, 0.44], [0.5368, 0.44], [0.4207, 0.5134], [0.4373, 0.44], [0.0628, 0.44], [0.0793, 0.5134], [-0.0368, 0.44], [-0.06, 0.44], [-0.25, 0.25]] } },
};
