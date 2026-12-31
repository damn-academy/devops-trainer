// The iris: the lily's folds with a different finish. PPHP ("The Lily / Iris")
// describes the lily and the iris as one design whose petal count follows the
// starting shape, and notes that the names are used loosely: a Japanese print
// of 1935 titled "ayame" (iris) shows the four-petal flower from a square. Here
// the petals are bent back sharply from a third of their length instead of
// being curled around a pencil, which gives the open, flat-petalled flower.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, use } from '../../../../engine/fold/ops';
import { st, traditional } from './_kit';
import { petalsDownSteps, tagPetals } from './lily';

export const iris: ModelDef = {
  id: 'origami.model.iris',
  title: bi('Ирис', 'Iris'),
  blurb: bi(
    'Ирис из квадрата: его складывают из лягушки так же, как лилию, но лепестки не закручивают, а резко отгибают наружу.',
    'An iris from a square: it is folded from the frog base like the lily, but the petals are bent sharply outward instead of curled.',
  ),
  origin: traditional(
    'Традиционная японская модель, близкая родственница лилии. Дэвид Митчелл пишет, что лилию и ирис складывают одним способом, а число лепестков зависит от исходной фигуры: квадрат даёт четыре лепестка, шестиугольник или треугольник даёт три. Названия цветов при этом путают: на японской гравюре 1935 года с подписью «аямэ» («ирис») изображена четырёхлепестковая лилия. Здесь ирис отличается от лилии отделкой, потому что его лепестки резко отгибают, а не закручивают.',
    'A traditional Japanese model, a close relative of the lily. David Mitchell writes that the lily and the iris are folded by one method and that the number of petals follows the starting shape: a square gives four petals, a hexagon or a triangle gives three. The names of the flowers are used loosely: a Japanese print of 1935 titled “ayame” (iris) shows the four-petal lily. Here the iris differs from the lily in the finish, because its petals are bent back sharply instead of curled.',
    ['pphp-lily'],
  ),
  catalog: { category: 'traditional', tags: ['flower', 'iris', 'frog-base'], occasions: ['birthday', 'table'], sheets: 1, bases: ['origami.base.frog'], techniques: ['origami.valley', 'origami.turn-over', 'origami.rotate', 'origami.shaping'] },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.violet', back: 'paper.yellow', kinds: ['kami'] },
  difficulty: 3,
  minutes: 25,
  steps: [
    use('origami.base.frog'),
    ...petalsDownSteps(),
    st(
      [rotate({ deg: 180 }), ...tagPetals()],
      [
        'Поверните модель узким концом вверх. Отведите каждый лепесток от середины и резко отогните его наружу и вниз на трети его длины от основания, проведя ногтем по сгибу: у ириса лепестки не закручивают, а отгибают.',
        'Turn the model with the narrow end up. Pull each petal away from the middle and bend it sharply outward and down a third of the way from its base, running a fingernail along the fold: the petals of an iris are bent back, not curled.',
      ],
      ['Четыре лепестка отогнуты наружу на одной высоте, а внизу остался короткий острый конец.', 'The four petals are bent outward at the same height, and a short sharp point stays at the bottom.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 20 } },
  expect: { flat: { silhouette: [[0.3964, 0.2791], [0.3261, -0.0744], [0.3964, -0.1036], [0.4668, -0.0744]], tol: 0.01 } },
};
