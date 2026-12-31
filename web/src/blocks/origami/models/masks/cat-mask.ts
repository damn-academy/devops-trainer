// Cat mask (cat-mask), pass 2: a cat face held over the face. A triangle
// gives the wide forehead and the pointed chin, two tall ears rise from its
// sharp corners, and the folded-up chin shows the white muzzle.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const catMask: ModelDef = {
  id: 'origami.model.cat-mask',
  title: bi('Маска кошки', 'Cat mask'),
  blurb: bi('Кошачья морда: широкий лоб, высокие острые уши и белая мордочка внизу.', 'A cat face: a broad forehead, tall pointed ears and a white muzzle at the bottom.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'masks', tags: ['animal', 'cat', 'face'], occasions: ['party', 'children'],
    sheets: 1, bases: [], techniques: ['origami.valley'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.grey', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  designNote: bi(
    'Модель придумана для этого курса. Квадрат складывается в треугольник, острые углы которого поднимаются почти вертикально и становятся высокими ушами, а прямой угол загибается вверх и показывает белую изнанку, как светлую мордочку кошки.',
    'Designed for the course. The square is folded into a triangle whose sharp corners are raised almost vertically and become tall ears, while the right-angled corner is folded up and shows the white back as the cat’s light muzzle.',
  ),
  steps: [
    {
      do: [valley({ line: O2(P.corner('tr'), P.corner('bl')), moving: P.corner('tr') })],
      say: bi('Сложите квадрат по диагонали, опустив правый верхний угол на левый нижний.', 'Fold the square along the diagonal, bringing the top right corner down onto the bottom left one.'),
      check: bi('Получился треугольник, длинная сторона которого проходит от левого верхнего угла к правому нижнему.', 'You have a triangle whose long side runs from the top left corner to the bottom right one.'),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('tl'), P.corner('br')), 0.12), P.on(L.through(P.corner('tl'), P.corner('bl')), 0.4)), moving: P.corner('tl') }),
        valley({ line: O1(P.on(L.through(P.corner('br'), P.corner('tl')), 0.12), P.on(L.through(P.corner('br'), P.corner('bl')), 0.4)), moving: P.corner('br') }),
      ],
      say: bi('Согните оба острых угла треугольника вверх по крутым линиям, которые начинаются недалеко от концов длинной стороны: из этих углов получатся уши.', 'Raise both sharp corners of the triangle along steep lines that start close to the ends of the long side: these are the ears.'),
      check: bi('Оба уха поднимаются почти вертикально над длинной стороной и одинаковы по высоте.', 'Both ears rise almost vertically above the long side and are the same height.'),
    },
    {
      do: [valley({ line: L.foldCornerTo(P.corner('tr'), P.on(L.through(P.corner('tr'), P.center()), 0.45)), moving: P.corner('tr'), layers: { top: 1 } })],
      say: bi('Согните вверх только передний слой прямого угла треугольника, чтобы показалась белая изнанка.', 'Fold up only the top layer of the right-angled corner of the triangle, so that the white back shows.'),
      check: bi('В нижней части морды появился светлый ромб, и он станет мордочкой кошки.', 'A light diamond has appeared in the lower part of the face; this is the muzzle.'),
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните модель так, чтобы уши смотрели вверх, а подбородок вниз.', 'Rotate the model so that the ears point up and the chin points down.'),
      check: bi('Модель повёрнута так же, как на картинке с готовой маской.', 'The model is turned as in the picture of the finished mask.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.44,-0.1823],[0.8643,0.242],[0.9774,0.5249],[0.8545,0.6419],[0.8574,0.5249],[0.0226,0.5249],[0.0255,0.6419],[-0.0974,0.5249],[0.0157,0.242]] } },
};
