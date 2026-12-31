// Rabbit (rabbit): package P5, pass 2. A rabbit's head seen from the front,
// folded from the bird base like the horse and the horned heads (shared steps
// in _horned.ts): the narrow lower flaps stand up as long ears close together,
// whose inner side shows the pink back of the paper, and the wide flaps hang
// down as a short face with its lower corners folded behind.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, use } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { NARROW_LOWER, TURN_HEAD, hornsStep, muzzleStep } from './_horned';
import { courseOrigin, designNote2, square } from './_kit';

export const rabbit: ModelDef = {
  id: 'origami.model.rabbit',
  title: bi('Кролик', 'Rabbit'),
  blurb: bi('Голова кролика анфас: два длинных уха с розовой внутренней стороной и короткая округлая мордочка.', 'A rabbit’s head seen from the front: two long ears with a pink inner side and a short rounded face.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['rabbit', 'face', 'ears'], occasions: ['children'], sheets: 1, bases: ['origami.base.bird'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse'] },
  paper: square('paper.white', ['kami'], [15, 25], 'paper.pink'),
  difficulty: 3,
  minutes: 15,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе, когда в категорию вернули кролика, выпавшего из первого прохода: тогда уши, сложенные из треугольника, ложились друг на друга. Теперь голова складывается из базовой формы «птица», как голова лошади: узкие клапаны выворачиваются вверх обратными складками и становятся длинными ушами, которые показывают розовую сторону бумаги, а широкие клапаны дают короткую мордочку, у которой кончик и нижние углы отогнуты назад. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the second pass, when the rabbit dropped in the first pass came back to the category: then its ears, folded from a triangle, overlapped each other. The head now folds from the bird base, like the horse’s head: the narrow flaps are reverse-folded upward into long ears that show the pink side of the paper, and the wide flaps give a short face whose tip and lower corners are folded behind. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    use('origami.base.bird'),
    ...NARROW_LOWER,
    hornsStep(
      0.4,
      0.78,
      bi('Выверните оба узких клапана вверх обратной складкой внутрь: раскройте клапан, продавите его по линии между слоями и снова сложите. Клапаны встанут почти вертикально, это будущие уши, и с внутренней стороны у них покажется розовый цвет.', 'Inside-reverse fold both narrow flaps upward: open each flap, push it between its layers along the line and close it again. The flaps stand almost upright; they will be the ears, and their inner side shows pink.'),
      bi('Оба уха одинаковой длины, стоят рядом и расходятся под небольшим углом.', 'Both ears are the same length, stand close together and spread at a small angle.'),
    ),
    {
      ...TURN_HEAD,
      say: bi('Поверните модель вверх ногами: уши окажутся наверху, а широкие клапаны повиснут вниз и станут мордочкой.', 'Turn the model upside down: the ears go to the top, and the wide flaps hang down and become the face.'),
      check: bi('Длинные уши торчат вверху, а мордочка висит под ними.', 'The long ears stick up at the top, and the face hangs below them.'),
    },
    {
      ...muzzleStep(0.7),
      say: bi('Отогните нижнюю треть мордочки назад через все слои: мордочка станет короткой, как у кролика.', 'Fold the lower third of the face behind through every layer: the face becomes short, like a rabbit’s.'),
      check: bi('Внизу мордочки вместо острого угла теперь прямой край.', 'A straight edge now replaces the sharp point at the bottom of the face.'),
    },
    {
      do: [
        mountain({ line: L.now([0.125, 0.37], [0.175, 0.232]), moving: P.now(0.12, 0.31), layers: 'all' }),
        mountain({ line: L.now([0.375, 0.37], [0.325, 0.232]), moving: P.now(0.38, 0.31), layers: 'all' }),
      ],
      say: bi('Отогните назад оба нижних угла мордочки через все слои, чтобы она стала округлой.', 'Fold both lower corners of the face behind through every layer, so that it becomes rounded.'),
      check: bi('У мордочки нет острых нижних углов, и обе стороны одинаковые.', 'The face has no sharp lower corners, and both sides match.'),
    },
  ],
  expect: { flat: { silhouette: [[0.325, 0.232], [0.3732, 0.3651], [0.3548, 0.4576], [0.2755, 0.6422], [0.4551, 0.8964], [0.25, 0.7017], [0.0449, 0.8964], [0.2245, 0.6422], [0.1452, 0.4576], [0.1268, 0.3651], [0.175, 0.232]] } },
};
