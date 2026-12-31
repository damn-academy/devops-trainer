// Potted plant, a course design (second pass of the flower catalogue).
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

const POT_L = P.frac('left', 1, 5);
const POT_R = P.frac('right', 1, 5);
const through = (a: [number, number], b: [number, number]) => L.through(P.paper(...a), P.paper(...b));

export const pottedPlant: ModelDef = {
  id: 'origami.model.potted-plant',
  title: bi('Растение в горшке', 'Potted plant'),
  blurb: bi('Зелёный куст в оранжевом горшке, сложенный из двустороннего квадрата за четыре шага.', 'A green bush in an orange pot, folded from a square that is green on one side and orange on the other in four steps.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса damn.academy.', 'Designed for the damn.academy course.'), sources: [] },
  catalog: {
    category: 'flowers', tags: ['plant', 'pot', 'house'], occasions: ['children', 'table'],
    sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.green', back: 'paper.orange', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 5,
  designNote: bi(
    'Горшок получается сменой цвета: нижняя полоса листа загибается вверх и показывает оранжевую изнанку. Нижние углы горшка уходят назад, и он сужается книзу, как настоящий цветочный горшок, а углы зелёной части уходят назад так, что куст становится округлым и отделяется от горшка выемками. В первом проходе на этом месте стоял лист кувшинки, которого на просмотре без подписи не узнали. Сверка с базой Гилада Аарони (giladorigami.com) не проведена: сайт отказывает автоматическим запросам, поэтому её нужно сделать вручную перед выпуском.',
    'The pot comes from a colour change: the bottom strip of the sheet is folded up and shows the orange reverse side. The lower corners of the pot go behind, so it narrows towards the bottom like a real flowerpot, and the corners of the green part go behind so that the bush becomes rounded and is set off from the pot by notches. In the first pass this slot held a lily pad, which viewers did not recognise without a caption. The Gilad Aharoni database (giladorigami.com) has not been checked: the site refuses automated requests, so the check must be made by hand before release.',
  ),
  steps: [
    {
      do: [valley({ line: L.through(POT_L, POT_R), moving: P.corner('bl'), name: 'pot' })],
      say: bi('Положите квадрат зелёной стороной вверх. Загните нижний край вверх полосой в пятую часть высоты листа: появится оранжевая полоса, из которой выйдет горшок.', 'Lay the square green side up. Fold the bottom edge up as a strip one fifth of the height of the sheet: an orange strip appears, and it will become the pot.'),
      check: bi('Внизу лежит оранжевая полоса во всю ширину листа, а выше всё зелёное.', 'An orange strip runs across the whole width at the bottom, and everything above it is green.'),
      mistakes: [{ do: [mountain({ line: L.through(POT_L, POT_R), moving: P.corner('bl') })], why: bi('Полоса загнута назад, и спереди не видно оранжевого. Разверните её и загните вперёд, на зелёную сторону.', 'The strip was folded behind, so no orange shows on the front. Unfold it and fold it forward, onto the green side.') }],
    },
    {
      do: [mountain({ line: through([0.2, 0.2], [0.05, 0.4]), moving: P.now(0.02, 0.25), layers: 'all' }), mountain({ line: through([0.8, 0.2], [0.95, 0.4]), moving: P.now(0.98, 0.25), layers: 'all' })],
      say: bi('Отогните назад оба нижних угла горшка по наклонным линиям. Каждая линия начинается на нижнем крае в пятой части ширины от угла и поднимается к верхнему краю оранжевой полосы почти у самого бока. Горшок сузится книзу.', 'Fold both lower corners of the pot behind along slanted lines. Each line starts on the bottom edge one fifth of the width from the corner and rises to the top of the orange strip almost at the side. The pot becomes narrower at the bottom.'),
      check: bi('Оранжевый горшок стал трапецией: вверху он широкий, внизу узкий.', 'The orange pot is now a trapezoid: wide at the top and narrow at the bottom.'),
    },
    {
      do: [mountain({ line: through([0, 0.7], [0.3, 1]), moving: P.now(0.05, 0.95), layers: 'all' }), mountain({ line: through([1, 0.7], [0.7, 1]), moving: P.now(0.95, 0.95), layers: 'all' })],
      say: bi('Отогните назад оба верхних угла зелёной части. Каждая линия идёт от точки на боку, на трёх десятых ниже верхнего края, к точке на верхнем крае, на трёх десятых от угла. Верх куста станет округлым.', 'Fold both top corners of the green part behind. Each line runs from a point on the side three tenths below the top edge to a point on the top edge three tenths from the corner. The top of the bush becomes rounded.'),
      check: bi('Верхние углы срезаны и ушли назад, и спереди их не видно.', 'The top corners are cut off and have gone behind, so they cannot be seen from the front.'),
    },
    {
      do: [mountain({ line: through([0, 0.55], [0.1, 0.4]), moving: P.now(0.01, 0.42), layers: 'all' }), mountain({ line: through([1, 0.55], [0.9, 0.4]), moving: P.now(0.99, 0.42), layers: 'all' })],
      say: bi('Отогните назад маленькие уголки там, где зелёная часть встречается с горшком, по коротким наклонным линиям. Куст отделится от горшка выемками.', 'Fold behind the small corners where the green part meets the pot, along short slanted lines. Notches now separate the bush from the pot.'),
      check: bi('Растение готово: зелёный округлый куст стоит в оранжевом горшке, который сужается книзу.', 'The plant is finished: a rounded green bush stands in an orange pot that narrows towards the bottom.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: [[0, 0.55], [0, 0.7], [0.3, 1], [0.7, 1], [1, 0.7], [1, 0.55], [0.7667, 0.2], [0.2333, 0.2]], tol: 0.01 },
  },
};
