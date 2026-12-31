// Badger (badger): a two-colour head from a triangle, pass 2 of the animals
// category. The black outside of the paper gives the stripes through the eyes;
// the white inside gives the middle stripe, the cheeks and the ear tips.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { courseOrigin, designNote2, square } from './_kit';
import { chinToTop, flapAcross, reverseEars, triangleInside } from './_faces';

export const badger: ModelDef = {
  id: 'origami.model.badger',
  title: bi('Барсук', 'Badger'),
  blurb: bi(
    'Полосатая морда барсука: белая полоса посередине, чёрные полосы через глаза, белые щёки, белые кончики ушей и чёрный нос.',
    'A striped badger face: a white stripe down the middle, black stripes through the eyes, white cheeks, white ear tips and a black nose.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['badger', 'face', 'forest'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.outside-reverse'] },
  paper: square('paper.black', ['kami'], [15, 25], 'paper.white'),
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе по категории: первая голова барсука была серой и читалась как морда собаки или мыши, потому что у неё не было полос. Теперь бумага сложена чёрной стороной наружу, и белая изнанка выходит там, где у барсука светлая шерсть: подбородок переднего слоя, поднятый к макушке, становится белой полосой посередине, задний слой под ним даёт белые щёки, наружные обратные складки ушей показывают белые кончики, а кончик заднего подбородка, поднятый вверх, становится чёрным носом. Чёрные полосы через глаза остаются от наружной стороны листа. Каждая линия проверена складыванием на движке курса.',
    'Designed for the course in the second pass over the category: the first badger head was grey and read as a dog’s or a mouse’s face because it had no stripes. Now the paper is folded black side out, and the white back comes out where a badger has light fur: the chin of the front layer, lifted to the top of the head, becomes the white middle stripe, the back layer under it gives the white cheeks, the outside reverse folds of the ears show white tips, and the tip of the back chin, lifted up, becomes the black nose. The black stripes through the eyes are what remains of the outside of the sheet. Every line was checked by folding on the course engine.',
    true,
  ),
  steps: [
    triangleInside('белой', 'white'),
    reverseEars(
      -0.05,
      [0.057, 0.236],
      'Сделайте из каждого верхнего угла маленькое ухо наружной обратной складкой: чуть раскройте слои угла, выверните его вверх по линии от верхнего края к боковому и оберните вокруг головы. Ухо встанет над макушкой белой изнанкой наружу.',
      'Make each top corner into a small ear with an outside reverse fold: open the layers of the corner a little, turn it up along the line from the top edge to the side edge and wrap it around the head. The ear stands above the top of the head with its white inside showing.',
      'Над макушкой стоят два одинаковых белых уха, а слои каждого уха обнимают голову спереди и сзади.',
      'Two matching white ears stand above the top of the head, and the layers of each ear wrap around the head at the front and at the back.',
    ),
    chinToTop(
      'Поднимите подбородок только переднего слоя к середине макушки. Его белая изнанка ляжет полосой посередине морды, а под ней откроются белые щёки заднего слоя; чёрными останутся только две полосы через глаза.',
      'Lift the chin of the front layer only to the middle of the top edge. Its white inside lies as a stripe down the middle of the face, and the white cheeks of the back layer show below it; only two stripes through the eyes stay black.',
      'Белый треугольник касается вершиной середины макушки, а по обе стороны от него от ушей вниз идут одинаковые чёрные полосы.',
      'The white triangle touches the middle of the top edge with its point, and matching black stripes run down from the ears on either side of it.',
    ),
    flapAcross(
      -0.1,
      [0.03, 0.95],
      'Поднимите самый кончик заднего подбородка вверх: он покажет чёрную наружную сторону и станет носом.',
      'Lift the very tip of the back chin up: it shows the black outside and becomes the nose.',
      'Внизу морды виден чёрный нос, а низ головы стал коротким прямым краем.',
      'A black nose shows at the bottom of the face, and the bottom of the head is now a short straight edge.',
    ),
  ],
  expect: { flat: { silhouette: [[0.9389, 0.5], [0.0611, 0.5], [0.0628, 0.6094], [-0.05, 0.5], [0.0571, 0.2358], [0.3929, -0.1], [0.6071, -0.1], [0.9429, 0.2358], [1.05, 0.5], [0.9372, 0.6094]] } },
};
