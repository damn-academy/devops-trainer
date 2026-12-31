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
  blurb: bi('Летучая мышь с широко раскинутыми крыльями, острыми выступами на изломах крыльев и коротким телом.', 'A bat with its wings spread wide, sharp points at the wrists of the wings and a short body.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['bat', 'night', 'halloween'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.waterbomb-base', 'origami.valley', 'origami.mountain'] },
  paper: square('paper.black', ['kami'], [15, 25], 'paper.black'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Летучую мышь узнают по широко раскинутым крыльям, поэтому модель показывает её целиком. Крыльями становятся два нижних угла базовой формы «двойной треугольник», передние клапаны подняты к верхнему краю и стали выступами на изломах крыльев, а вершина базовой формы отогнута назад и вниз и стала коротким телом.',
    'A bat is recognised by its wide-spread wings, so the model shows the whole animal. The wings are the two bottom corners of the waterbomb base, the front flaps are lifted to the top edge and become the points at the wrists of the wings, and the point of the base is folded behind and down into a short body.',
  ),
  steps: [
    use('origami.base.waterbomb'),
    {
      do: [valley({ line: LEFT_WRIST, moving: P.now(-0.2, 0.26), layers: { top: 1 } })],
      say: bi('Согните левый угол переднего слоя вверх долиной. Линия сгиба начинается на нижнем крае недалеко от середины и идёт вверх и влево. Угол ляжет на треугольник и станет острым выступом.', 'Valley-fold the left corner of the front layer upward. The crease starts on the bottom edge not far from the middle and runs up and to the left. The corner lands on the triangle and stands up as a sharp point.'),
      check: bi('Кончик угла смотрит вверх и чуть влево, а задний слой по-прежнему кончается острым крылом слева.', 'The tip of the corner points up and slightly to the left, and the back layer still ends in a sharp wing on the left.'),
    },
    {
      do: [valley({ line: RIGHT_WRIST, moving: P.now(0.7, 0.26), layers: { top: 1 } })],
      say: bi('Так же согните вверх правый угол переднего слоя по зеркальной линии.', 'Fold the right corner of the front layer up in the same way, along the mirrored line.'),
      check: bi('Два поднятых угла стоят симметрично по обе стороны от вершины.', 'The two lifted corners stand symmetrically on both sides of the point.'),
    },
    {
      do: [mountain({ line: BODY, moving: P.now(0.25, 0.74), layers: { bottom: 2 } })],
      say: bi('Отогните вершину треугольника назад горой по горизонтальной линии чуть ниже поднятых углов, захватив только два задних слоя. Вершина выйдет снизу между крыльями и станет телом, а поднятые углы останутся торчать над верхним краем.', 'Mountain-fold the point of the triangle behind along a horizontal line just below the lifted corners, taking only the two back layers. The point comes out at the bottom between the wings and becomes the body, while the lifted corners still stick up above the top edge.'),
      check: bi('Верхний край модели прямой, над ним торчат два острых выступа, а снизу посередине видно короткое тело.', 'The top edge of the model is straight, two sharp points stick up above it, and a short body shows at the bottom in the middle.'),
      mistakes: [{ do: [valley({ line: BODY, moving: P.now(0.25, 0.74), layers: 'all' })], why: bi('Вершину согнули вперёд через все слои, поэтому поднятые углы ушли вниз вместе с ней. Отгибайте назад только два задних слоя.', 'The point was folded forward through every layer, so the lifted corners went down with it. Fold only the two back layers, and fold them behind.') }],
    },
  ],
  expect: { flat: { silhouette: [[0.13, 0.25], [0.25, 0.13], [0.37, 0.25], [0.75, 0.25], [0.56, 0.44], [0.5368, 0.44], [0.4207, 0.5134], [0.4373, 0.44], [0.0628, 0.44], [0.0793, 0.5134], [-0.0368, 0.44], [-0.06, 0.44], [-0.25, 0.25]] } },
};
