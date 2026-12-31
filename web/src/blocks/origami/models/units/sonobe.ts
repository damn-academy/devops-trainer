// The Sonobe unit (credited to Mitsunobu Sonobe, Origami no. 2, 1968), in free circulation and credited by name.
// Package P2. Checked by the P2 reference simulator; the fold test of the engine is the gate.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, insideReverse, mountain, tag, turnOver, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const sonobeUnit: ModelDef = {
  id: 'origami.unit.sonobe',
  title: bi('Модуль Сонобе', 'Sonobe unit'),
  blurb: bi('Параллелограмм с двумя клапанами и двумя карманами, из которого без клея собирают кубы, звёзды и шары.', 'A parallelogram with two tabs and two pockets, from which cubes, stars and balls are assembled without glue.'),
  origin: { kind: 'traditional', note: bi('Самое раннее известное появление модуля — куб, подписанный именем Мицунобу Сонобэ, во втором номере журнала «Оригами» группы «Сосаку оригами гуруп 67» (1968). Кто придумал сам модуль, точно не известно: его приписывают также Тосиэ Такахаме из той же группы. Сообщество оригами свободно распространяет и рисует модуль, а курс отрисовывает его своим движком и называет автора.', 'The earliest known appearance of the unit is a cube credited to Mitsunobu Sonobe in issue 2 of the magazine Origami of the group Sōsaku Origami Gurūpu \'67 (1968). Who devised the unit itself is not known for certain: it is also attributed to Toshie Takahama of the same group. The origami community circulates and diagrams the unit freely, and the course draws it with its own engine and credits the author.'), sources: ['sonobe-unit'] },
  catalog: {
    category: 'modular',
    tags: ['unit', 'sonobe', 'modular'],
    occasions: ['new-year', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.inside-reverse', 'origami.tab-pocket'],
  },
  paper: { shape: 'square', sizeCm: [7.5, 15], front: 'paper.crimson', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 4,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам, совместив левый край с правым, и разверните: посередине останется вертикальная линия сгиба.', 'Lay the square white side up. Fold it in half, bringing the left edge to the right edge, and unfold it: a vertical crease is left down the middle.'),
      check: bi('Вертикальная линия делит квадрат на две равные половины и идёт от середины нижнего края к середине верхнего.', 'The vertical crease divides the square into two equal halves and runs from the middle of the bottom edge to the middle of the top edge.'),
    },
    {
      do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right') })],
      say: bi('Сложите левый край к средней линии, а потом правый край к ней же. Края встречаются посередине и не заходят друг на друга, а квадрат становится вертикальной полосой.', 'Fold the left edge to the centre crease, then the right edge to it as well. The edges meet in the middle without overlapping, and the square becomes a vertical strip.'),
      check: bi('Полоса вдвое уже квадрата, а два клапана сходятся встык по средней линии.', 'The strip is half as wide as the square, and the two flaps meet edge to edge along the centre crease.'),
      mistakes: [{ do: [valley({ line: O2(P.mid('left'), P.mid('right')), moving: P.mid('left') })], why: bi('Левый край сложен не к средней линии, а до правого края: так получается сложенный пополам квадрат, а у модуля должно быть два клапана, которые встречаются посередине. Разверните складку и сложите край только до средней линии.', 'The left edge was folded all the way to the right edge instead of to the centre crease: that gives a square folded in half, while the unit needs two flaps meeting in the middle. Unfold it and fold the edge only to the centre crease.') }],
    },
    {
      do: [tag('br', { flapAt: P.now(0.7, 0.03) }), insideReverse({ flap: 'br', line: O3(L.through(P.on(L.edge('bottom'), 0.25), P.mid('bottom')), L.through(P.mid('bottom'), P.mid('top')), 0) }), tag('tl', { flapAt: P.now(0.3, 0.97) }), insideReverse({ flap: 'tl', line: O3(L.through(P.on(L.edge('top'), 0.25), P.mid('top')), L.through(P.mid('bottom'), P.mid('top')), 0) })],
      say: bi('Правый нижний угол полосы вогните внутрь обратной складкой так, чтобы нижний край лёг вдоль средней линии; угол прячется между клапаном и основой. Так же вогните левый верхний угол.', 'Inside-reverse fold the lower right corner of the strip so that the bottom edge lies along the centre crease; the corner disappears between the flap and the layer under it. Do the same with the upper left corner.'),
      check: bi('Правый нижний и левый верхний углы срезаны под 45°, а маленькие треугольники спрятаны под клапанами и снаружи не видны.', 'The lower right and upper left corners are cut off at 45°, and the small triangles are hidden under the flaps, out of sight.'),
    },
    {
      do: [tag('left-flap', { flapAt: P.now(0.4, 0.75) }), mountain({ line: O3(L.through(P.on(L.edge('bottom'), 0.25), P.mid('bottom')), L.through(P.on(L.edge('bottom'), 0.25), P.on(L.through(P.mid('left'), P.mid('right')), 0.25)), 0), moving: P.now(0.45, 0.02), under: 'left-flap' }), valley({ line: O3(L.through(P.on(L.edge('bottom'), 0.25), P.mid('bottom')), L.through(P.on(L.edge('bottom'), 0.25), P.on(L.through(P.mid('left'), P.mid('right')), 0.25)), 0), moving: P.now(0.7, 0.3), under: 'left-flap' })],
      say: bi('Поднимите правый нижний конец полосы вверх так, чтобы нижний край лёг на левый край полосы, и заправьте получившийся угол под левый клапан.', 'Lift the lower right end of the strip so that the bottom edge lies on the left edge of the strip, and tuck the resulting point under the left flap.'),
      check: bi('Внизу полоса заканчивается острым углом слева, а заправленный треугольник лежит под левым клапаном и держится в нём.', 'At the bottom the strip ends in a sharp point on the left, and the tucked triangle lies under the left flap and stays there.'),
      mistakes: [{ do: [valley({ line: O3(L.through(P.on(L.edge('bottom'), 0.25), P.mid('bottom')), L.through(P.on(L.edge('bottom'), 0.25), P.on(L.through(P.mid('left'), P.mid('right')), 0.25)), 0), moving: P.now(0.7, 0.3), layers: 'all' })], why: bi('Треугольник сложен через все слои поверх левого клапана, а не заправлен под него. Такой модуль развалится при сборке: замок держится только тогда, когда угол сидит под клапаном, а уголок клапана подвёрнут внутрь.', 'The triangle was folded through all layers on top of the left flap instead of being tucked under it. Such a unit falls apart in assembly: the lock holds only when the point sits under the flap and the flap’s corner is turned under.') }],
    },
    {
      do: [tag('right-flap', { flapAt: P.now(0.6, 0.8) }), mountain({ line: O3(L.through(P.on(L.edge('top'), 0.25), P.mid('top')), L.through(P.on(L.through(P.mid('left'), P.mid('right')), 0.75), P.on(L.edge('top'), 0.25)), 0), moving: P.now(0.55, 0.98), under: 'right-flap' }), valley({ line: O3(L.through(P.on(L.edge('top'), 0.25), P.mid('top')), L.through(P.on(L.through(P.mid('left'), P.mid('right')), 0.75), P.on(L.edge('top'), 0.25)), 0), moving: P.now(0.3, 0.7), under: 'right-flap' })],
      say: bi('Повторите то же наверху: опустите левый верхний конец так, чтобы верхний край лёг на правый край полосы, и заправьте угол под правый клапан.', 'Repeat this at the top: bring the upper left end down so that the top edge lies on the right edge of the strip, and tuck the point under the right flap.'),
      check: bi('Модуль стал параллелограммом с острыми углами слева внизу и справа вверху, и оба треугольника заправлены под клапаны.', 'The unit has become a parallelogram with sharp corners at the lower left and the upper right, and both triangles are tucked under the flaps.'),
    },
    {
      do: [turnOver({ axis: 'vertical' })],
      say: bi('Переверните модуль.', 'Turn the unit over.'),
      check: bi('С этой стороны модуль гладкий, без клапанов и щелей.', 'This side of the unit is smooth, with no flaps or slits.'),
    },
    {
      do: [foldUnfold({ line: O2(P.on(L.edge('bottom'), 0.25), P.on(L.through(P.mid('left'), P.mid('right')), 0.75)), moving: P.on(L.edge('bottom'), 0.25), layers: 'all', as: 'valley' }), foldUnfold({ line: O2(P.on(L.edge('top'), 0.25), P.on(L.through(P.mid('left'), P.mid('right')), 0.25)), moving: P.on(L.edge('top'), 0.25), layers: 'all', as: 'valley' })],
      say: bi('Сложите нижний острый угол к противоположному тупому углу и разверните, потом так же сложите и разверните верхний острый угол. Две складки отделяют в середине квадрат, а по краям остаются треугольные клапаны.', 'Fold the lower sharp corner to the opposite blunt corner and unfold it, then fold and unfold the upper sharp corner in the same way. The two creases mark off a square in the middle, with a triangular tab at each end.'),
      check: bi('Посередине модуля виден квадрат, поставленный на угол, а по бокам от него лежат два одинаковых треугольника; это клапаны, которые потом войдут в карманы соседних модулей.', 'A square standing on its corner is visible in the middle of the unit, with two equal triangles beside it; these are the tabs that will go into the pockets of neighbouring units.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.25, 1], [0.75, 0.5], [0.75, 0], [0.25, 0.5]], tol: 0.01 },
    layersAt: [{ at: [0.5, 0.5], count: 0 }],
  },
};
