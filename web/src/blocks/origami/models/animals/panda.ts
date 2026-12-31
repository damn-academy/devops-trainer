// Panda (panda): a two-colour head from a triangle, pass 2 of the animals
// category. The ears, the eye patches and the nose are the black inside of the
// paper, uncovered by outside reverse folds and by folding the chins of the
// two layers up and back.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { courseOrigin, designNote2, square } from './_kit';
import { chinToTop, flapAcross, reverseEars, triangleInside } from './_faces';

export const panda: ModelDef = {
  id: 'origami.model.panda',
  title: bi('Панда', 'Panda'),
  blurb: bi(
    'Белая морда панды с чёрными ушами, чёрными пятнами вокруг глаз и чёрным носом: все метки дают изнанка двухцветной бумаги.',
    'A white panda face with black ears, black eye patches and a black nose: every marking is the back of two-colour paper.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['panda', 'face', 'bear'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.outside-reverse'] },
  paper: square('paper.white', ['kami'], [15, 25], 'paper.black'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первая голова панды из треугольника читалась как морда собаки, потому что у неё не было пятен вокруг глаз. Теперь чёрная изнанка выходит наружу в четырёх местах: уши получаются наружными обратными складками верхних углов, пятна вокруг глаз появляются, когда подбородок переднего слоя поднимают к макушке и отгибают его вершину вниз, а белая морда и чёрный нос получаются из подбородка заднего слоя. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first panda head from a triangle read as a dog’s face because it had no eye patches. Now the black back of the paper comes out in four places: the ears are outside reverse folds of the top corners, the eye patches appear when the chin of the front layer is lifted to the top of the head and its point is folded back down, and the white muzzle and the black nose come from the chin of the back layer. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('чёрной', 'black'),
    reverseEars(
      -0.03,
      [0.09, 0.203],
      'Сделайте из каждого верхнего угла ухо наружной обратной складкой: чуть раскройте слои угла, выверните угол вверх по линии от верхнего края к боковому и оберните его вокруг головы. Угол встанет над макушкой чёрной изнанкой наружу.',
      'Make each top corner into an ear with an outside reverse fold: open the layers of the corner a little, turn the corner up along the line from the top edge to the side edge and wrap it around the head. The corner stands above the top of the head with its black inside showing.',
      'Над макушкой стоят два одинаковых чёрных уха, а слои каждого уха обнимают голову спереди и сзади.',
      'Two matching black ears stand above the top of the head, and the layers of each ear wrap around the head at the front and at the back.',
    ),
    chinToTop(
      'Поднимите подбородок только переднего слоя к середине макушки и прогладьте складку поперёк морды. Нижняя половина морды станет чёрной.',
      'Lift the chin of the front layer only to the middle of the top edge and crease across the face. The lower half of the face turns black.',
      'Вершина переднего слоя лежит точно в середине макушки, а задний слой внизу остался на месте.',
      'The point of the front layer lies exactly at the middle of the top edge, and the back layer below has stayed where it was.',
    ),
    flapAcross(
      0.3,
      [0.95, 0.03],
      'Отогните вершину чёрного треугольника вниз так, чтобы она легла чуть ниже его основания. Белый треугольник встанет посередине и разделит чёрное на два пятна вокруг глаз.',
      'Fold the point of the black triangle down so that it lies a little below the triangle’s base. A white triangle sits in the middle and splits the black into two eye patches.',
      'По бокам от белого треугольника видны два одинаковых чёрных пятна, а его вершина смотрит вниз.',
      'Two matching black patches show on either side of the white triangle, and its point faces down.',
    ),
    flapAcross(
      -0.03,
      [0.01, 0.985],
      'Поднимите подбородок заднего слоя, чтобы его вершина коснулась белого треугольника. Подбородок станет белой мордочкой.',
      'Lift the chin of the back layer so that its point touches the white triangle. The chin becomes a white muzzle.',
      'Низ головы стал прямым, а белая мордочка встречается с белым треугольником между пятнами.',
      'The bottom of the head is now straight, and the white muzzle meets the white triangle between the patches.',
    ),
    flapAcross(
      0.1,
      [0.01, 0.985],
      'Отогните самый кончик мордочки вниз: под ним покажется чёрный изнаночный треугольник, это нос.',
      'Fold the very tip of the muzzle down: a black triangle of the back of the paper shows under it, and this is the nose.',
      'Между пятнами внизу виден маленький чёрный нос, направленный вниз.',
      'A small black nose pointing down shows between the patches at the bottom.',
    ),
  ],
  expect: { flat: { silhouette: [[0.9047, 0.5], [0.0953, 0.5], [0.0974, 0.623], [-0.03, 0.5], [0.0901, 0.2028], [0.3229, -0.03], [0.6771, -0.03], [0.9099, 0.2028], [1.03, 0.5], [0.9026, 0.623]] } },
};
