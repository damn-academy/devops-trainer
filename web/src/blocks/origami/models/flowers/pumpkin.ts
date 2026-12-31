import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

export const pumpkin: ModelDef = {
  id: 'origami.model.pumpkin',
  title: bi('Тыква', 'Pumpkin'),
  blurb: bi('Приплюснутая оранжевая тыква с рёбрами и зелёным хвостиком.', 'A squat orange pumpkin with ribs and a green stem.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['vegetable', 'autumn', 'colour-change'], occasions: ['table'],
    sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.colour-change', 'origami.shaping'],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.orange', back: 'paper.green', kinds: ['kami'], start: 'colour-up' },
  difficulty: 2,
  minutes: 10,
  designNote: bi(
    'Тыкву узнают по трём признакам: она шире, чем выше, у неё вертикальные рёбра и короткий зелёный хвостик. Рёбра дают четыре вертикальные складки, которые сгибают и разгибают в начале. Верхний край загибается вниз узкой полосой, показывая зелёную изнанку, а косые горные складки на плечах убирают эту полосу почти целиком, оставляя посередине короткий хвостик. Нижний край и нижние углы отгибаются назад, и плод становится приплюснутым. В конце модель выгибается по крайним рёбрам, и тыква получает объём. В первом проходе тыква была плоским восьмиугольником с крестом складок, и зритель не видел в ней плода; хвостик и рёбра это исправляют. Базу моделей Гилада Аарони (giladorigami.com) автоматически проверить не удалось, потому что сайт отклоняет запросы программ; последовательность собрана из стандартных приёмов (предварительные складки, смена цвета, горные складки), и сверку по названию «Pumpkin» нужно повторить вручную в браузере.',
    'A pumpkin is recognised by three features: it is wider than it is tall, it has vertical ribs, and it has a short green stem. The ribs come from four vertical creases that are folded and unfolded at the start. The top edge is folded down as a narrow band that shows the green back of the paper, and slanting mountain folds at the shoulders remove almost all of that band, leaving a short stem in the middle. The bottom edge and the bottom corners are folded behind, and the fruit becomes squat. At the end the model is bent along the outer ribs, and the pumpkin gains volume. In the first pass the pumpkin was a flat octagon with a cross of creases, and viewers did not see a fruit in it; the stem and the ribs fix that. The Gilad Aharoni database (giladorigami.com) could not be checked automatically, because the site refuses requests from programs; the sequence is built from standard moves (precreases, colour change, mountain folds), and the comparison by the title «Pumpkin» has to be repeated by hand in a browser.',
  ),
  steps: [
    {
      do: [
        foldUnfold({ line: L.now([0.2, 0], [0.2, 1]), moving: P.corner('bl'), as: 'valley' }),
        foldUnfold({ line: L.now([0.4, 0], [0.4, 1]), moving: P.corner('bl'), as: 'valley' }),
        foldUnfold({ line: L.now([0.6, 0], [0.6, 1]), moving: P.corner('br'), as: 'valley' }),
        foldUnfold({ line: L.now([0.8, 0], [0.8, 1]), moving: P.corner('br'), as: 'valley' }),
      ],
      say: bi('Положите квадрат оранжевой стороной вверх. Наметьте четыре вертикальные складки, которые делят лист на пять равных полос: сложите и разверните по каждой линии.', 'Lay the square orange side up. Make four vertical creases that divide the sheet into five equal strips: fold and unfold along each line.'),
      check: bi('На листе видны четыре вертикальные линии на равном расстоянии друг от друга: это будущие рёбра тыквы.', 'Four evenly spaced vertical lines show on the sheet: these are the future ribs of the pumpkin.'),
    },
    {
      do: [valley({ line: L.now([0, 0.86], [1, 0.86]), moving: P.now(0.5, 0.99), layers: 'all' })],
      say: bi('Загните верхний край вниз узкой полосой, примерно на седьмую часть высоты листа.', 'Fold the top edge down as a narrow band, about one seventh of the height of the sheet.'),
      check: bi('Вдоль верхнего края лежит зелёная полоса.', 'A green band lies along the top edge.'),
    },
    {
      do: [mountain({ line: L.now([0, 0.2], [1, 0.2]), moving: P.now(0.5, 0.05), layers: 'all' })],
      say: bi('Отогните назад нижнюю пятую часть листа, чтобы плод стал шире, чем выше.', 'Mountain-fold the bottom fifth of the sheet behind so that the fruit becomes wider than it is tall.'),
      check: bi('Модель стала прямоугольником, который лежит на длинной стороне.', 'The model is now a rectangle lying on its long side.'),
    },
    {
      do: [
        mountain({ line: L.now([0.44, 0.86], [0, 0.6]), moving: P.now(0.05, 0.84), layers: 'all' }),
        mountain({ line: L.now([0.56, 0.86], [1, 0.6]), moving: P.now(0.95, 0.84), layers: 'all' }),
      ],
      say: bi('Отогните назад оба верхних угла по косым линиям, которые начинаются у зелёной полосы чуть в стороне от середины и спускаются к боковым краям.', 'Mountain-fold both top corners behind along slanting lines that start at the green band slightly off the middle and run down to the side edges.'),
      check: bi('От зелёной полосы остался только короткий хвостик посередине, а плечи тыквы стали покатыми.', 'Only a short stem in the middle is left of the green band, and the shoulders of the pumpkin now slope.'),
      mistakes: [{ do: [mountain({ line: L.now([0.3, 0.86], [0, 0.6]), moving: P.now(0.05, 0.84), layers: 'all' }), mountain({ line: L.now([0.7, 0.86], [1, 0.6]), moving: P.now(0.95, 0.84), layers: 'all' })], why: bi('Линии начаты далеко от середины, и хвостик стал широкой крышкой: тыква похожа на кастрюлю. Разверните углы и начните линии ближе к середине.', 'The lines were started far from the middle, and the stem became a wide lid, so the pumpkin looks like a pot. Unfold the corners and start the lines closer to the middle.') }],
    },
    {
      do: [
        mountain({ line: L.now([0, 0.38], [0.18, 0.2]), moving: P.now(0.03, 0.22), layers: 'all' }),
        mountain({ line: L.now([1, 0.38], [0.82, 0.2]), moving: P.now(0.97, 0.22), layers: 'all' }),
      ],
      say: bi('Отогните назад оба нижних угла, чтобы скруглить низ тыквы.', 'Mountain-fold both bottom corners behind to round off the bottom of the pumpkin.'),
      check: bi('Тыква лежит, как на картинке результата: приплюснутый оранжевый плод с рёбрами и зелёным хвостиком.', 'The pumpkin lies as in the result picture: a squat orange fruit with ribs and a green stem.'),
    },
  ],
  final: {
    shaping: [
      { kind: 'bend', line: L.now([0.2, -1], [0.2, 2]), angle: -35 },
      { kind: 'bend', line: L.now([0.8, -1], [0.8, 2]), angle: -35 },
    ],
    view: { yaw: 0, pitch: 15 },
  },
  expect: {
    flat: { silhouette: [[0.0000, 0.6000], [0.4400, 0.8600], [0.5600, 0.8600], [1.0000, 0.6000], [1.0000, 0.3800], [0.8200, 0.2000], [0.1800, 0.2000], [0.0000, 0.3800]], tol: 0.01 },
  },
};
