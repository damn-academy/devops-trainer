import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, pleat, turnOver, valley } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

export const chiliPepper: ModelDef = {
  id: 'origami.model.chili-pepper',
  title: bi('Перец чили', 'Chili pepper'),
  blurb: bi('Длинный изогнутый красный стручок с зелёной плодоножкой.', 'A long curved red pod with a green stalk.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['vegetable', 'colour-change'], occasions: ['table'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.pleat', 'origami.colour-change'],
  },
  paper: { shape: 'strip', ratio: 0.25, sizeCm: [30, 7.5], front: 'paper.red', back: 'paper.green', kinds: ['kami'], start: 'colour-up' },
  difficulty: 2,
  minutes: 8,
  designNote: bi(
    'Перец складывается из полоски со сторонами 1 к 4. Два угла на одном конце загибаются к средней линии и показывают зелёную изнанку, из которой выходит плодоножка. Полоска складывается вдоль пополам, а косая горная складка сужает стручок к другому концу. Чили узнаётся по изгибу, поэтому в середине стручка закладывается косая ступенька, которая поворачивает узкий конец вниз. В первом проходе перец был прямым ромбом, и зритель видел в нём морковку; изгиб и узкая зелёная плодоножка отличают его от неё. Базу моделей Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; последовательность собрана из стандартных приёмов (смена цвета на углах, складка пополам, ступенька), и сверку по названию «Chili pepper» нужно повторить вручную в браузере.',
    'The pepper is folded from a strip with sides in the ratio 1 to 4. Two corners at one end are folded to the centre line and show the green back of the paper, which becomes the stalk. The strip is folded in half lengthwise, and a slanting mountain fold narrows the pod towards the other end. A chili is recognised by its curve, so a slanting pleat in the middle of the pod turns the narrow end downwards. In the first pass the pepper was a straight diamond, and viewers saw a carrot in it; the curve and the narrow green stalk tell it apart from one. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the sequence is built from standard moves (colour change at the corners, folding in half, a pleat), and the comparison by the title «Chili pepper» has to be repeated by hand in a browser.',
  ),
  steps: [
    {
      do: [
        valley({ line: L.now([0.875, 0], [1, 0.125]), moving: P.now(0.99, 0.01), layers: 'all' }),
        valley({ line: L.now([0.875, 0.25], [1, 0.125]), moving: P.now(0.99, 0.24), layers: 'all' }),
      ],
      say: bi('Положите полоску красной стороной вверх и вдоль стола. Загните оба угла на правом конце к средней линии полоски, чтобы этот конец стал острым.', 'Lay the strip red side up and along the table. Fold both corners at the right end to the centre line of the strip so that this end becomes pointed.'),
      check: bi('Правый конец заострён, и на нём видны два зелёных треугольника.', 'The right end is pointed, and two green triangles show on it.'),
    },
    {
      do: [mountain({ line: L.now([0, 0.125], [1, 0.125]), moving: P.now(0.5, 0.2), layers: 'all' })],
      say: bi('Отогните верхнюю половину полоски назад по средней линии, чтобы полоска стала вдвое уже.', 'Mountain-fold the top half of the strip behind along the centre line so that the strip becomes half as wide.'),
      check: bi('Полоска стала узкой, а зелёный треугольник остался на правом конце.', 'The strip is now narrow, and a green triangle stays at the right end.'),
    },
    {
      do: [mountain({ line: L.now([0, 0.12], [0.7, 0]), moving: P.now(0.02, 0.02), layers: 'all' })],
      say: bi('Отогните назад нижний край по косой линии, которая идёт от верхнего угла на левом конце к нижнему краю ближе к правому концу, чтобы стручок сузился к левому концу.', 'Mountain-fold the bottom edge behind along a slanting line that runs from the top corner at the left end to the bottom edge closer to the right end, so that the pod narrows towards the left end.'),
      check: bi('Левый конец стал острым, а у правого конца стручок остался широким.', 'The left end is now pointed, while the pod stays wide near the right end.'),
      mistakes: [{ do: [valley({ line: L.now([0, 0.12], [0.7, 0]), moving: P.now(0.02, 0.02), layers: 'all' })], why: bi('Край загнут вперёд, и вдоль стручка легла зелёная полоса изнанки. Разверните его и отогните назад.', 'The edge was folded forward, and a green strip of the back lies along the pod. Unfold it and fold it behind.') }],
    },
    {
      do: [pleat({ moving: P.now(0.1, 0.115), lineA: L.now([0.36, -0.2], [0.42, 0.3]), lineB: L.now([0.38, -0.2], [0.48, 0.3]), layers: 'all' })],
      say: bi('Заложите на левой трети стручка косую ступеньку через все слои: долину и сразу за ней гору, чтобы узкий конец отклонился вниз.', 'Make a slanting pleat through all layers on the left third of the pod, a valley fold with a mountain fold right after it, so that the narrow end bends downwards.'),
      check: bi('Стручок изогнулся, и его острый конец смотрит вниз.', 'The pod is bent, and its pointed end faces downwards.'),
    },
    {
      do: [turnOver({ axis: 'horizontal' })],
      say: bi('Переверните модель сверху вниз.', 'Turn the model over from top to bottom.'),
      check: bi('Перец лежит, как на картинке результата: красный изогнутый стручок и зелёная плодоножка на широком конце.', 'The pepper lies as in the result picture: a curved red pod with a green stalk at the wide end.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0.0925, 0.1056], [0.4301, 0.2196], [0.4293, 0.2235], [0.4678, 0.2323], [0.4684, 0.2302], [0.7000, 0.2699], [0.8750, 0.2699], [1.0000, 0.1449], [0.4450, 0.1449], [0.4429, 0.1556], [0.4352, 0.1544], [0.1496, 0.0000], [0.0950, 0.1009], [0.0933, 0.1006]], tol: 0.01 },
  },
};
