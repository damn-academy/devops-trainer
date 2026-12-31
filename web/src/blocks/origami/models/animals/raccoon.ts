// Raccoon (raccoon): a two-colour head from a triangle, pass 2 of the animals
// category. The black mask and the nose are the inside of the paper, uncovered
// by folding the chins of the two layers up and back; the ears are folded last.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { courseOrigin, designNote2, square } from './_kit';
import { valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { chinToTop, flapAcross, triangleInside } from './_faces';

export const raccoon: ModelDef = {
  id: 'origami.model.raccoon',
  title: bi('Енот', 'Raccoon'),
  blurb: bi(
    'Серая морда енота с чёрной маской вокруг глаз, серой полоской на переносице, острыми ушами и чёрным носом.',
    'A grey raccoon face with a black mask around the eyes, a grey stripe down the nose, pointed ears and a black nose.',
  ),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['raccoon', 'face', 'forest'], occasions: ['children'], sheets: 1, techniques: ['origami.valley'] },
  paper: square('paper.grey', ['kami'], [15, 25], 'paper.black'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote2(
    'Енота узнают по чёрной маске вокруг глаз, поэтому маску даёт чёрная изнанка, которая выходит наружу: подбородок переднего слоя поднимают к макушке, его вершину отгибают вниз, и серый треугольник делит чёрное на два пятна с полоской на переносице, как у енота. Серую мордочку и чёрный нос даёт подбородок заднего слоя, а острые уши складывают последними. Так же устроена панда, но у енота другие цвета и острые серые уши вместо чёрных.',
    'A raccoon is recognised by the black mask round its eyes, so the mask is the black back of the paper: the chin of the front layer is lifted to the top of the head, its point is folded back down, and the grey triangle splits the black into two patches with a stripe down the nose, as a raccoon has. The chin of the back layer gives the grey muzzle and the black nose, and the pointed ears are folded last. The panda is built the same way, but the raccoon has other colours and pointed grey ears instead of black ones.',
    true,
  ),
  steps: [
    triangleInside('чёрной', 'black'),
    chinToTop(
      'Поднимите подбородок только переднего слоя к середине макушки и прогладьте сгиб поперёк морды. После этого нижняя половина морды станет чёрной.',
      'Lift the chin of the front layer only to the middle of the top edge and crease across the face. The lower half of the face turns black.',
      'Вершина переднего слоя лежит точно в середине макушки, а задний слой внизу остался на месте.',
      'The point of the front layer lies exactly at the middle of the top edge, and the back layer below has stayed where it was.',
    ),
    flapAcross(
      0.3,
      [0.95, 0.03],
      'Отогните вершину чёрного треугольника вниз так, чтобы она легла чуть ниже его основания. Серый треугольник встанет посередине, и чёрная часть морды станет маской вокруг глаз с серой полоской на переносице.',
      'Fold the point of the black triangle down so that it lies a little below the triangle’s base. A grey triangle sits in the middle, and the black becomes a mask around the eyes with a grey stripe down the nose.',
      'По бокам от серого треугольника видны две одинаковые половины маски, а его вершина смотрит вниз.',
      'The two matching halves of the mask show on either side of the grey triangle, and its point faces down.',
    ),
    flapAcross(
      -0.03,
      [0.01, 0.985],
      'Поднимите подбородок заднего слоя так, чтобы его вершина коснулась серого треугольника, и подбородок станет серой мордочкой.',
      'Lift the chin of the back layer so that its point touches the grey triangle. The chin becomes a grey muzzle.',
      'Низ головы стал прямым, а мордочка встречается с серой полоской на переносице.',
      'The bottom of the head is now straight, and the muzzle meets the grey stripe down the nose.',
    ),
    flapAcross(
      0.1,
      [0.01, 0.985],
      'Отогните самый кончик мордочки вниз, и под ним покажется чёрный треугольник изнанки, который станет носом.',
      'Fold the very tip of the muzzle down, and a black triangle of the back of the paper shows under it as the nose.',
      'Под маской виден маленький чёрный нос, направленный вниз.',
      'A small black nose pointing down shows under the mask.',
    ),
    {
      do: [valley({ line: L.now([-0.06, 0.5], [0.09, 0.203]), moving: P.corner('tr') }), valley({ line: L.now([1.06, 0.5], [0.91, 0.203]), moving: P.corner('bl') })],
      say: bi(
        'Согните оба верхних угла через все слои вверх долиной по линии от верхнего края к боковому, и углы встанут над макушкой острыми серыми ушами.',
        'Valley-fold both top corners up through all the layers along the line from the top edge to the side edge, and the corners stand above the top of the head as pointed grey ears.',
      ),
      check: bi('Над макушкой стоят два одинаковых острых уха, наклонённых к середине.', 'Two matching pointed ears stand above the top of the head, leaning towards the middle.'),
    },
  ],
  expect: { flat: { silhouette: [[0.9548, 0.5], [0.0452, 0.5], [0.0273, 0.6184], [-0.06, 0.5], [0.0901, 0.2028], [0.3229, -0.03], [0.6771, -0.03], [0.9099, 0.2028], [1.06, 0.5], [0.9727, 0.6184]] } },
};
