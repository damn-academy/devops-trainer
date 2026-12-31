import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

export const eggplant: ModelDef = {
  id: 'origami.model.eggplant',
  title: bi('Баклажан', 'Eggplant'),
  blurb: bi('Вытянутый фиолетовый плод, широкий снизу, с острой зелёной шапочкой.', 'An elongated purple fruit, wide at the bottom, with a pointed green cap.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['vegetable', 'colour-change'], occasions: ['table'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change', 'origami.shaping'],
  },
  paper: { shape: 'rect', ratio: 0.5, sizeCm: [20, 10], front: 'paper.purple', back: 'paper.green', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 6,
  designNote: bi(
    'Баклажан складывается из прямоугольника со сторонами 1 к 2. Два угла на одном коротком крае загибаются к середине и показывают зелёную изнанку: это шапочка с острой плодоножкой. Под шапочкой бока отгибаются назад по косым линиям, поэтому плод сужается кверху, а у другого конца остаётся широким; два маленьких угла внизу скругляют донышко. В конце модель слегка выгибается по двум продольным линиям, и плод становится объёмным. В первом проходе баклажан был ромбом с зелёной верхушкой, и зритель путал его с ягодой; грушевидная форма, широкое донышко и шапочка, которая сидит на узком конце, отличают баклажан от неё. Базу моделей Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; последовательность собрана из стандартных приёмов (смена цвета на углах, горные складки), и сверку по названию «Eggplant» нужно повторить вручную в браузере.',
    'The eggplant is folded from a rectangle with sides in the ratio 1 to 2. Two corners at one short edge are folded to the middle and show the green back of the paper: this is the cap with a pointed stalk. Below the cap the sides are folded behind along slanting lines, so the fruit narrows towards the top and stays wide at the other end; two small corners at the bottom round off the base. At the end the model is bent slightly along two lengthwise lines, and the fruit becomes three-dimensional. In the first pass the eggplant was a diamond with a green top, and viewers mistook it for a berry; the pear-like shape, the wide base and the cap sitting on the narrow end tell the eggplant apart from one. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the sequence is built from standard moves (colour change at the corners, mountain folds), and the comparison by the title «Eggplant» has to be repeated by hand in a browser.',
  ),
  steps: [
    {
      do: [
        valley({ line: L.now([0.75, 0], [1, 0.25]), moving: P.now(0.99, 0.01), layers: 'all' }),
        valley({ line: L.now([0.75, 0.5], [1, 0.25]), moving: P.now(0.99, 0.49), layers: 'all' }),
      ],
      say: bi('Положите прямоугольник фиолетовой стороной вверх, длинной стороной вдоль стола. Загните оба угла на правом крае к средней линии, чтобы этот край стал острым.', 'Lay the rectangle purple side up with its long side along the table. Fold both corners at the right edge to the centre line so that this edge becomes pointed.'),
      check: bi('Правый конец заострён и покрыт зелёным треугольником.', 'The right end is pointed and covered by a green triangle.'),
    },
    {
      do: [
        mountain({ line: L.now([0.5, 0], [0.82, 0.11]), moving: P.now(0.6, 0.01), layers: 'all' }),
        mountain({ line: L.now([0.5, 0.5], [0.82, 0.39]), moving: P.now(0.6, 0.49), layers: 'all' }),
      ],
      say: bi('Отогните назад нижний и верхний края правой половины по косым линиям, которые начинаются на середине длинных сторон и сходятся к шапочке.', 'Mountain-fold the bottom and top edges of the right half behind along slanting lines that start at the middle of the long sides and converge towards the cap.'),
      check: bi('Плод сужается к шапочке, а левая половина осталась широкой.', 'The fruit narrows towards the cap, while the left half stays wide.'),
      mistakes: [{ do: [mountain({ line: L.now([0.3, 0], [0.82, 0.11]), moving: P.now(0.4, 0.01), layers: 'all' }), mountain({ line: L.now([0.3, 0.5], [0.82, 0.39]), moving: P.now(0.4, 0.49), layers: 'all' })], why: bi('Линии начаты левее середины, и плод стал ровным веретеном без широкого донышка. Разверните бока и начните линии на середине длинных сторон.', 'The lines were started to the left of the middle, and the fruit became an even spindle without a wide base. Unfold the sides and start the lines at the middle of the long sides.') }],
    },
    {
      do: [
        mountain({ line: L.now([0, 0.15], [0.15, 0]), moving: P.now(0.01, 0.01), layers: 'all' }),
        mountain({ line: L.now([0, 0.35], [0.15, 0.5]), moving: P.now(0.01, 0.49), layers: 'all' }),
      ],
      say: bi('Отогните назад оба угла на левом крае, чтобы скруглить донышко.', 'Mountain-fold both corners at the left edge behind to round off the base.'),
      check: bi('Донышко плода стало округлым.', 'The base of the fruit is now rounded.'),
    },
    {
      do: [rotate({ deg: 90 })],
      say: bi('Поверните модель так, чтобы шапочка оказалась наверху.', 'Rotate the model so that the cap is at the top.'),
      check: bi('Баклажан стоит широким донышком вниз и зелёной шапочкой вверх.', 'The eggplant stands with its wide base down and the green cap up.'),
    },
  ],
  final: {
    shaping: [
      { kind: 'bend', line: L.now([-0.18, -1], [-0.18, 2]), angle: -30 },
      { kind: 'bend', line: L.now([-0.32, -1], [-0.32, 2]), angle: -30 },
    ],
    view: { yaw: 0, pitch: 15 },
  },
  expect: {
    flat: { silhouette: [[0.2500, 0.2500], [0.3810, 0.6310], [0.5000, 0.7500], [0.6190, 0.6310], [0.7500, 0.2500], [0.7500, -0.1000], [0.6000, -0.2500], [0.4000, -0.2500], [0.2500, -0.1000]], tol: 0.01 },
  },
};
