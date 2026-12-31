// Mitten with a white cuff and a thumb, a course design of package P2 (module 4).
// The cuff is a colour change from the first fold; the thumb is the corner of the
// right flap folded out past the side edge. Checked with the fold kernel.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, turnOver, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const mitten: ModelDef = {
  id: 'origami.model.mitten',
  title: bi('Варежка', 'Mitten'),
  blurb: bi(
    'Синяя варежка с белой манжетой и большим пальцем из одного квадрата; пару таких варежек вешают на ёлку или наклеивают на открытку.',
    'A blue mitten with a white cuff and a thumb from one square; a pair of them goes on the tree or on a card.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Модель придумана для курса: манжета получается сменой цвета на первом сгибе, а большой палец получается из угла клапана.',
      'Designed for the course: the cuff comes from a colour change on the first fold, and the thumb from the corner of a flap.',
    ),
    sources: [],
  },
  designNote: bi(
    'Первым сгибом узкая полоса верхнего края уходит назад, и белая изнанка ложится на синюю сторону; после переворота сверху вниз эта полоса становится манжетой. Боковые края складываются к средней линии, и угол правого клапана отгибается наружу через боковой край: так появляется большой палец, который торчит в сторону у манжеты. Верх варежки укорачивается сгибом горой, чтобы её высота была в полтора раза больше ширины, а два маленьких сгиба горой скругляют верхние углы. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'The first fold takes a narrow strip of the top edge behind, so the white back lies on the blue side; once the model is turned over top to bottom, this strip becomes the cuff. The side edges are folded to the centre line, and the corner of the right flap is folded out past the side edge: this gives a thumb that sticks out sideways next to the cuff. A mountain fold shortens the top so that the mitten is one and a half times as tall as it is wide, and two small mountain folds round off the top corners. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    category: 'new-year',
    tags: ['mitten', 'winter', 'ornament'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.turn-over', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    { do: [mountain({ line: L.through(P.paper(0, 0.88), P.paper(1, 0.88)), moving: P.mid('top') })], say: bi('Положите квадрат белой стороной вверх. Отогните узкую полосу верхнего края горой назад, примерно на восьмую часть высоты листа.', 'Lay the square white side up. Mountain-fold a narrow strip of the top edge behind, about an eighth of the height of the sheet.'), check: bi('Спереди лист стал чуть ниже, а сзади вдоль верхнего края лежит белая полоса на синей стороне.', 'The sheet is slightly shorter at the front, and at the back a white strip lies along the top edge on the blue side.') },
    { do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' })], say: bi('Сложите лист пополам, совместив левый край с правым, и разверните.', 'Fold the sheet in half bringing the left edge to the right one, and unfold it.'), check: bi('Посередине листа сверху вниз проходит линия сгиба.', 'One crease runs down the middle of the sheet.') },
    { do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), layers: 'all' }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), layers: 'all' })], say: bi('Сложите левый и правый края к средней линии сгиба вместе с полосой.', 'Fold the left and right edges to the middle crease, together with the strip.'), check: bi('Получилась узкая полоса с двумя клапанами, края которых сходятся на средней линии без зазора.', 'The result is a narrow strip with two flaps whose edges meet on the middle line with no gap.') },
    { do: [valley({ line: L.now([0.74, 0.88], [0.5, 0.35]), moving: P.paper(0.98, 0.7), layers: 'top' })], say: bi('Отогните правый клапан наружу по линии, которая идёт от его верхнего правого угла к точке на средней линии примерно на трети высоты от нижнего края. Сложите только этот клапан, а слой под ним оставьте на месте.', 'Fold the right flap outwards along the line from its upper right corner to a point on the middle line about a third of the way up from the bottom edge. Fold only this flap and leave the layer under it in place.'), check: bi('Справа за край модели вышел острый угол: из него получится большой палец.', 'A sharp corner now sticks out past the right edge of the model: it will become the thumb.') },
    { do: [turnOver({ axis: 'horizontal' })], say: bi('Переверните модель, перекинув её сверху вниз, а не слева направо.', 'Turn the model over top to bottom, not left to right.') },
    { do: [mountain({ line: L.now([0, 0.74], [1, 0.74]), moving: P.now(0.5, 0.85), layers: 'all' })], say: bi('Отогните верхний край горой назад так, чтобы высота модели стала в полтора раза больше её ширины.', 'Mountain-fold the top edge behind so that the model becomes one and a half times as tall as it is wide.'), check: bi('Внизу лежит белая манжета, справа от неё в сторону торчит большой палец, а сверху край стал ровным.', 'The white cuff lies at the bottom, the thumb sticks out to the right next to it, and the top edge is now straight.') },
    { do: [mountain({ line: L.now([0.25, 0.6], [0.39, 0.74]), moving: P.now(0.27, 0.73), layers: 'all' }), mountain({ line: L.now([0.75, 0.6], [0.61, 0.74]), moving: P.now(0.73, 0.73), layers: 'all' })], say: bi('Отогните оба верхних угла горой назад небольшими треугольниками, отступив от каждого угла примерно на четверть ширины варежки.', 'Mountain-fold both top corners behind as small triangles, each about a quarter of the mitten’s width from the corner.'), check: bi('Верх варежки скруглился, и теперь в модели без подписи узнаётся синяя варежка с белой манжетой и большим пальцем.', 'The top of the mitten is rounded, and anyone can now tell it is a blue mitten with a white cuff and a thumb.') },
  ],
  expect: {
    flat: { silhouette: [[0.61, 0.74], [0.39, 0.74], [0.25, 0.6], [0.25, 0], [0.75, 0], [0.75, 0.0114], [0.8983, 0.1804], [0.75, 0.3106], [0.75, 0.6]], tol: 0.01 },
  },
};
designNote: bi(
    'Первым сгибом узкая полоса верхнего края уходит назад, и белая изнанка ложится на синюю сторону; после переворота сверху вниз эта полоса становится манжетой. Боковые края складываются к средней линии, и угол правого клапана отгибается наружу через боковой край: так появляется большой палец, который торчит в сторону у манжеты. Верх варежки укорачивается сгибом горой, чтобы её высота была в полтора раза больше ширины, а два маленьких сгиба горой скругляют верхние углы. На проверке предыдущий вариант выглядел как квадрат с выступом, потому что у него не было ни манжеты, ни скруглённого верха. Перед выпуском модель сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент по правам.',
    'The first fold takes a narrow strip of the top edge behind, so the white back lies on the blue side; once the model is turned over top to bottom, this strip becomes the cuff. The side edges are folded to the centre line, and the corner of the right flap is folded out past the side edge: this gives a thumb that sticks out sideways next to the cuff. A mountain fold shortens the top so that the mitten is one and a half times as tall as it is wide, and two small mountain folds round off the top corners. The previous version read as a square with a tab in review, because it had neither a cuff nor a rounded top. Before release the model is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: {
    category: 'new-year',
    tags: ['mitten', 'winter', 'ornament'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.turn-over', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    { do: [mountain({ line: L.through(P.paper(0, 0.88), P.paper(1, 0.88)), moving: P.mid('top') })], say: bi('Положите квадрат белой стороной вверх. Отогните узкую полосу верхнего края горой назад, примерно на восьмую часть высоты листа.', 'Lay the square white side up. Mountain-fold a narrow strip of the top edge behind, about an eighth of the height of the sheet.'), check: bi('Спереди лист стал чуть ниже, а сзади вдоль верхнего края лежит белая полоса на синей стороне.', 'The sheet is slightly shorter at the front, and at the back a white strip lies along the top edge on the blue side.') },
    { do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' })], say: bi('Сложите лист пополам, совместив левый край с правым, и разверните.', 'Fold the sheet in half bringing the left edge to the right one, and unfold it.'), check: bi('Посередине листа сверху вниз проходит линия сгиба.', 'One crease runs down the middle of the sheet.') },
    { do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), layers: 'all' }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), layers: 'all' })], say: bi('Сложите левый и правый края к средней линии сгиба вместе с полосой.', 'Fold the left and right edges to the middle crease, together with the strip.'), check: bi('Получилась узкая полоса с двумя клапанами, края которых сходятся на средней линии без зазора.', 'The result is a narrow strip with two flaps whose edges meet on the middle line with no gap.') },
    { do: [valley({ line: L.now([0.74, 0.88], [0.5, 0.35]), moving: P.paper(0.98, 0.7), layers: 'top' })], say: bi('Отогните правый клапан наружу по линии, которая идёт от его верхнего правого угла к точке на средней линии примерно на трети высоты от нижнего края. Сложите только этот клапан, а слой под ним оставьте на месте.', 'Fold the right flap outwards along the line from its upper right corner to a point on the middle line about a third of the way up from the bottom edge. Fold only this flap and leave the layer under it in place.'), check: bi('Справа за край модели вышел острый угол: из него получится большой палец.', 'A sharp corner now sticks out past the right edge of the model: it will become the thumb.') },
    { do: [turnOver({ axis: 'horizontal' })], say: bi('Переверните модель, перекинув её сверху вниз, а не слева направо.', 'Turn the model over top to bottom, not left to right.') },
    { do: [mountain({ line: L.now([0, 0.74], [1, 0.74]), moving: P.now(0.5, 0.85), layers: 'all' })], say: bi('Отогните верхний край горой назад так, чтобы высота модели стала в полтора раза больше её ширины.', 'Mountain-fold the top edge behind so that the model becomes one and a half times as tall as it is wide.'), check: bi('Внизу лежит белая манжета, справа от неё в сторону торчит большой палец, а сверху край стал ровным.', 'The white cuff lies at the bottom, the thumb sticks out to the right next to it, and the top edge is now straight.') },
    { do: [mountain({ line: L.now([0.25, 0.6], [0.39, 0.74]), moving: P.now(0.27, 0.73), layers: 'all' }), mountain({ line: L.now([0.75, 0.6], [0.61, 0.74]), moving: P.now(0.73, 0.73), layers: 'all' })], say: bi('Отогните оба верхних угла горой назад небольшими треугольниками, отступив от каждого угла примерно на четверть ширины варежки.', 'Mountain-fold both top corners behind as small triangles, each about a quarter of the mitten’s width from the corner.'), check: bi('Верх варежки скруглился, и теперь в модели без подписи узнаётся синяя варежка с белой манжетой и большим пальцем.', 'The top of the mitten is rounded, and anyone can now tell it is a blue mitten with a white cuff and a thumb.') },
  ],
  expect: {
    flat: { silhouette: [[0.61, 0.74], [0.39, 0.74], [0.25, 0.6], [0.25, 0], [0.75, 0], [0.75, 0.0114], [0.8983, 0.1804], [0.75, 0.3106], [0.75, 0.6]], tol: 0.01 },
  },
};
