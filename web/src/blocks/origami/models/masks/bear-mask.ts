// Bear mask (bear-mask), pass 2: a bear face held over the face. Folded like
// the cat mask, but the ears are blunted into short round-looking ears, and the
// ochre muzzle on brown paper makes the bear.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const bearMask: ModelDef = {
  id: 'origami.model.bear-mask',
  title: bi('Маска медведя', 'Bear mask'),
  blurb: bi('Медвежья морда: широкий лоб, короткие тупые уши и светлая мордочка внизу.', 'A bear face: a broad forehead, short blunt ears and a light muzzle at the bottom.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'masks', tags: ['animal', 'bear', 'face'], occasions: ['party', 'children'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.brown', back: 'paper.ochre', kinds: ['kami'] },
  difficulty: 1,
  minutes: 6,
  designNote: bi(
    'Модель придумана для курса во втором проходе по маскам и складывается так же, как маска кошки, но кончики ушей отгибаются назад, и уши становятся короткими и тупыми, как у медведя. Охристая изнанка на загнутом подбородке даёт светлую медвежью морду. Положение каждой складки подобрано на движке курса и проверено тестом складываемости.',
    'Designed for the course in the second pass over the masks and folded like the cat mask, but the tips of the ears are folded behind, so the ears become short and blunt like a bear’s. The ochre back on the folded-up chin gives the bear its light muzzle. Every fold was placed on the course engine and checked by the fold test.',
  ),
  steps: [
    {
      do: [valley({ line: O2(P.corner('tr'), P.corner('bl')), moving: P.corner('tr') })],
      say: bi('Сложите квадрат по диагонали, опустив правый верхний угол на левый нижний.', 'Fold the square along the diagonal, bringing the top right corner down onto the bottom left one.'),
      check: bi('Получился треугольник, его длинная сторона проходит от левого верхнего угла к правому нижнему.', 'You have a triangle whose long side runs from the top left corner to the bottom right one.'),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('tl'), P.corner('br')), 0.12), P.on(L.through(P.corner('tl'), P.corner('bl')), 0.4)), moving: P.corner('tl') }),
        valley({ line: O1(P.on(L.through(P.corner('br'), P.corner('tl')), 0.12), P.on(L.through(P.corner('br'), P.corner('bl')), 0.4)), moving: P.corner('br') }),
      ],
      say: bi('Поднимите оба острых угла треугольника вверх по крутым линиям, которые начинаются у самых концов длинной стороны: получатся уши.', 'Raise both sharp corners of the triangle along steep lines that start close to the ends of the long side: these are the ears.'),
      check: bi('Оба уха поднимаются почти вертикально над длинной стороной и одинаковы по высоте.', 'Both ears rise almost vertically above the long side and are the same height.'),
    },
    {
      do: [
        mountain({ line: L.through(P.paper(0.06, 0.94), P.paper(0, 0.916)), moving: P.corner('tl'), layers: { top: 2 } }),
        mountain({ line: L.through(P.paper(0.94, 0.06), P.paper(0.916, 0)), moving: P.corner('br'), layers: { top: 2 } }),
      ],
      say: bi('Отогните назад кончики обоих ушей, чтобы уши стали короткими и тупыми.', 'Fold the tips of both ears behind, so that the ears become short and blunt.'),
      check: bi('Уши стали вдвое ниже, а их верх ровный, без острых кончиков.', 'The ears are now half as tall, and their tops are flat, without sharp tips.'),
    },
    {
      do: [valley({ line: L.foldCornerTo(P.corner('tr'), P.on(L.through(P.corner('tr'), P.center()), 0.45)), moving: P.corner('tr'), layers: { top: 1 } })],
      say: bi('Загните вверх только верхний слой прямого угла треугольника, чтобы показалась охристую изнанка.', 'Fold up only the top layer of the right-angled corner of the triangle, so that the ochre back shows.'),
      check: bi('В нижней части морды появился светлый ромб, это мордочка.', 'A light diamond has appeared in the lower part of the face; this is the muzzle.'),
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните модель так, чтобы уши смотрели вверх, а подбородок вниз.', 'Rotate the model so that the ears point up and the chin points down.'),
      check: bi('Модель стоит так, как на картинке результата.', 'The model stands as in the result picture.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.44,-0.1823],[0.8643,0.242],[0.9774,0.5249],[0.916,0.5834],[0.8566,0.5579],[0.8574,0.5249],[0.0226,0.5249],[0.0234,0.5579],[-0.036,0.5834],[-0.0974,0.5249],[0.0157,0.242]] } },
};
