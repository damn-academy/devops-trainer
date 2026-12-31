// Butterfly (butterfly): pass 3 of the insects category. A butterfly seen from
// above. The square is folded in half along the body, both layers are shaped
// together (each layer folded on its own, the near one forward, the far one
// back), and the sheet is opened again, so both wings come out the same.
import { bi } from '../../../../core/i18n';
import type { ModelDef, Op } from '../../../../engine/fold/types';
import { cut, mountain, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { courseOrigin, designNote2 } from '../animals/_kit';

/** One corner of the folded half cut off along a–b: the near layer forward, the far layer back. */
const near = (a: [number, number], b: [number, number], m: [number, number]): Op => valley({ line: L.now(a, b), moving: P.now(m[0], m[1]), layers: { top: 1 } });
const far = (a: [number, number], b: [number, number], m: [number, number]): Op => mountain({ line: L.now(a, b), moving: P.now(m[0], m[1]), layers: { bottom: 1 } });
const CORNERS: [[number, number], [number, number], [number, number]][] = [
  [[0, 0.6], [0.24, 0.44], [0.01, 0.45]],
  [[0, 0.34], [0.24, 0.44], [0.01, 0.43]],
  [[0, 0.22], [0.22, 0], [0.01, 0.01]],
];

export const butterfly: ModelDef = {
  id: 'origami.model.butterfly',
  title: bi('Бабочка', 'Butterfly'),
  blurb: bi('Оранжевая бабочка сверху: широкие передние крылья с чёрными кончиками, задние крылья поменьше и вырез между ними.', 'An orange butterfly seen from above: wide forewings with black tips, smaller hindwings and a notch between them.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'insects', tags: ['insect', 'summer', 'garden'], occasions: [], sheets: 1, techniques: ['origami.valley', 'origami.mountain', 'origami.kirigami'] },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.orange', kinds: ['kami'], cuts: true },
  difficulty: 2,
  minutes: 10,
  designNote: designNote2(
    'Модель придумана для курса в третьем проходе по категории. Прежняя бабочка из базовой формы «водяная бомбочка» на слепой проверке читалась как летучая мышь или птица с раскрытыми крыльями, потому что у неё не было главного признака бабочки: выреза, который отделяет большое переднее крыло от меньшего заднего. Новая бабочка складывается из квадрата, сложенного пополам по линии тела. Разрез от внешнего края намечает вырез между крыльями, оба слоя подгибаются вместе, ближний слой вперёд, а дальний назад, и лист раскрывается обратно, так что оба крыла выходят одинаковыми. Короткие разрезы по средней линии отделяют голову и хвостик, а кончики передних крыльев отгибаются и показывают чёрную изнанку.',
    'Designed for the course in the third pass over the category. The earlier butterfly from the waterbomb base read as a bat or a bird with spread wings in the blind check, because it lacked the main feature of a butterfly: the notch that separates the large forewing from the smaller hindwing. The new butterfly is folded from a square doubled along the line of the body. A cut from the outer edge marks the notch between the wings, both layers are folded together, the near layer forward and the far layer back, and the sheet is opened again, so both wings come out the same. Short cuts along the middle line set off the head and the tail end, and the tips of the forewings are folded over to show the black back.',
  ),
  steps: [
    { do: [valley({ line: O1(P.paper(0.5, 0), P.paper(0.5, 1)), moving: P.corner('br'), layers: 'all' })], say: bi('Положите квадрат оранжевой стороной вверх и сложите его пополам справа налево. Сгиб справа станет телом бабочки.', 'Lay the square orange side up and fold it in half from right to left. The fold on the right becomes the butterfly’s body.'), check: bi('Получился вертикальный прямоугольник со сгибом по правому краю.', 'The result is an upright rectangle with the fold along its right edge.') },
    { do: [cut({ from: P.now(-0.05, 0.44), to: P.now(0.24, 0.44) })], say: bi('Сделайте через оба слоя разрез от левого края немного ниже середины высоты, примерно на половину ширины.', 'Make a cut through both layers from the left edge a little below half the height, about half the width long.'), check: bi('Левый край разделился на верхнюю часть, переднее крыло, и нижнюю, заднее крыло.', 'The left edge is divided into an upper part, the forewing, and a lower part, the hindwing.') },
    { do: CORNERS.map(([a, b, m]) => near(a, b, m)), say: bi('Сложите вперёд только передний слой по трём наклонным линиям: нижний угол переднего крыла у разреза, верхний угол заднего крыла у разреза и нижний внешний угол заднего крыла.', 'Fold only the front layer forward along three slanted lines: the lower corner of the forewing by the cut, the upper corner of the hindwing by the cut and the lower outer corner of the hindwing.'), check: bi('У разреза на переднем слое появился вырез галочкой, а заднее крыло стало меньше.', 'A chevron notch has appeared by the cut on the front layer, and the hindwing has become smaller.') },
    { do: CORNERS.map(([a, b, m]) => far(a, b, m)), say: bi('Отогните назад задний слой по тем же трём линиям.', 'Fold the back layer backwards along the same three lines.'), check: bi('Оба слоя имеют одинаковый вырез и одинаковые срезанные углы.', 'Both layers have the same notch and the same cut-off corners.') },
    { do: [valley({ line: L.now([0.5, 0], [0.5, 1]), moving: P.now(0.3, 0.7), layers: { top: 1 } })], say: bi('Раскройте модель: отведите передний слой вправо по линии тела.', 'Open the model: swing the front layer to the right along the line of the body.'), check: bi('Лист раскрыт, и оба крыла одинаковые.', 'The sheet is open, and both wings are the same.') },
    { do: [cut({ from: P.now(0.5, 1.05), to: P.now(0.5, 0.88) }), cut({ from: P.now(0.5, -0.05), to: P.now(0.5, 0.1) })], say: bi('Сделайте два коротких разреза по средней линии: сверху у головы и снизу у хвостика.', 'Make two short cuts along the middle line: at the top by the head and at the bottom by the tail end.'), check: bi('Сверху и снизу посередине появились короткие разрезы.', 'Short cuts have appeared in the middle at the top and at the bottom.') },
    { do: [
      mountain({ line: L.now([0.4, 1], [0.5, 0.88]), moving: P.now(0.49, 0.99), layers: 'stack' }),
      mountain({ line: L.now([0.6, 1], [0.5, 0.88]), moving: P.now(0.51, 0.99), layers: 'stack' }),
      mountain({ line: L.now([0.42, 0], [0.5, 0.1]), moving: P.now(0.49, 0.01), layers: 'stack' }),
      mountain({ line: L.now([0.58, 0], [0.5, 0.1]), moving: P.now(0.51, 0.01), layers: 'stack' }),
    ], say: bi('Отогните назад горой маленькие углы по обе стороны каждого разреза.', 'Mountain-fold the small corners on both sides of each cut backwards.'), check: bi('Между крыльями сверху и снизу появились вырезы, и крылья разошлись от тела.', 'Notches have appeared between the wings at the top and at the bottom, and the wings now spread from the body.') },
    { do: [
      valley({ line: L.now([0, 0.84], [0.16, 1]), moving: P.now(0.01, 0.99), layers: 'stack' }),
      valley({ line: L.now([1, 0.84], [0.84, 1]), moving: P.now(0.99, 0.99), layers: 'stack' }),
    ], say: bi('Отогните вперёд верхние внешние кончики передних крыльев.', 'Fold the upper outer tips of the forewings forward.'), check: bi('Кончики передних крыльев стали чёрными. Бабочка готова.', 'The tips of the forewings are now black. The butterfly is finished.') },
  ],
  expect: { flat: { silhouette: [[0.2392, 0.4405], [0.24, 0.4405], [0.24, 0.4395], [0.2388, 0.4395], [0, 0.34], [0, 0.22], [0.22, 0], [0.42, 0], [0.4995, 0.0994], [0.4995, 0.1], [0.5005, 0.1], [0.5005, 0.0994], [0.58, 0], [0.78, 0], [1, 0.22], [1, 0.34], [0.7612, 0.4395], [0.76, 0.4395], [0.76, 0.4405], [0.7608, 0.4405], [1, 0.6], [1, 0.84], [0.84, 1], [0.6, 1], [0.5005, 0.8806], [0.5005, 0.88], [0.4995, 0.88], [0.4995, 0.8806], [0.4, 1], [0.16, 1], [0, 0.84], [0, 0.6]] } },
};
