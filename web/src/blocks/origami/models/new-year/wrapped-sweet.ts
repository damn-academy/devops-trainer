// Wrapped sweet, a course design of pass 2. It replaces the flat snowman, which repeated
// the snowman of the character gallery and read without its caption as a bottle or a jar.
// A 2 : 1 rectangle is folded into quarters, the quarter is folded once more at the neck
// of the wrapper, and one straight cut gives both the rounded sweet and the flaring ends.
// The cut line is given by P.now points of the folded stack (no landmark exists for a free cut).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, unfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const wrappedSweet: ModelDef = {
  id: 'origami.model.wrapped-sweet',
  title: bi('Конфета в фантике', 'Wrapped sweet'),
  blurb: bi(
    'Красная конфета с перетянутым фантиком: посередине сама конфета, по бокам расходятся концы обёртки. Прямоугольник складывают в стопку, и один прямой рез даёт весь силуэт.',
    'A red sweet in a twisted wrapper: the sweet in the middle and the ends of the wrapper flaring out on both sides. The rectangle is folded into a stack, and one straight cut gives the whole outline.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса: перетяжки фантика получаются одним резом по листу, сложенному так, что концы обёртки ложатся на саму конфету.', 'Designed for the course: the twists of the wrapper come from one cut through a sheet folded so that the ends of the wrapper lie on the sweet itself.'),
    sources: [],
  },
  catalog: {
    category: 'new-year',
    tags: ['sweet', 'candy', 'cut', 'tree-decoration'],
    occasions: ['new-year', 'children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.fold-and-cut-practice', 'origami.valley', 'origami.landmark'],
  },
  paper: { shape: 'rect', ratio: 0.5, sizeCm: [15, 20], front: 'paper.red', back: 'paper.gold', kinds: ['kami', 'printer', 'foil'], cuts: true, start: 'colour-up' },
  difficulty: 1,
  minutes: 8,
  designNote: bi(
    'Первый проход каталога давал на этом месте плоского снеговика, который повторял снеговика галереи и без подписи читался как бутылка или банка. Конфета взята вместо него, потому что её узнают по силуэту: выпуклая середина и два расходящихся конца с узкими перетяжками. Такой силуэт вогнутый, и одним резом по четверти листа его не получить. Поэтому четверть складывают ещё раз по линии перетяжки: конец обёртки ложится на половину конфеты, и один прямой рез срезает угол и конфеты, и обёртки. После развёртки срезанный угол конфеты закругляет её бок, а срезанный угол обёртки делает её конец расходящимся. Приём реза по сложенному листу тот же, что у снежинок урока о снежинках. Конфеты в базе моделей Гилада Аарони (giladorigami.com) нужно сверить вручную, потому что сайт закрыт для автоматических запросов; автоматически сверка не проводилась.',
    'In the first pass of the catalogue this slot held a flat snowman, which repeated the snowman of the gallery and read without its caption as a bottle or a jar. The sweet replaces it because it is recognised by its outline: a rounded middle and two flaring ends with narrow twists. That outline is concave, and one cut through a quarter of the sheet cannot give it. So the quarter is folded once more along the line of the twist: the end of the wrapper lies on half of the sweet, and one straight cut takes off a corner of both the sweet and the wrapper. Once the sheet is opened, the cut corner of the sweet rounds its side, and the cut corner of the wrapper makes its end flare. Cutting through a folded sheet is the same technique as for the snowflakes of the snowflake lesson. Sweets in the Gilad Aharoni database (giladorigami.com) need to be compared by hand, because the site refuses automated requests; no automated comparison was made.',
  ),
  steps: [
    {
      do: [valley({ line: O2(P.corner('br'), P.corner('bl')), moving: P.corner('br') })],
      say: bi('Положите прямоугольник красной стороной вверх, длинной стороной вдоль стола. Сложите его пополам, совместив правый край с левым.', 'Lay the rectangle red side up with its long side along the table. Fold it in half, bringing the right edge to the left edge.'),
      check: bi('Получился квадрат в два слоя, сгиб справа.', 'You have a square in two layers, with the fold on the right.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('bl'), layers: 'all' })],
      say: bi('Сложите квадрат пополам снизу вверх через оба слоя. Правый нижний угол стопки, где сходятся оба сгиба, — середина будущей конфеты.', 'Fold the square in half from bottom to top through both layers. The lower right corner of the stack, where both folds meet, is the middle of the future sweet.'),
      check: bi('Прямоугольник в четыре слоя, вдвое шире своей высоты, со сгибами снизу и справа.', 'A rectangle in four layers, twice as wide as it is tall, with folds at the bottom and on the right.'),
    },
    {
      do: [valley({ line: L.now([0.25, 0], [0.25, 1]), moving: P.now(0.1, 0.4), layers: 'all' })],
      say: bi('Сложите левую половину стопки направо, на правую, через все слои. Новый сгиб станет перетяжкой фантика: левее него лежал конец обёртки, правее — сама конфета.', 'Fold the left half of the stack over to the right through all the layers. The new fold will become the twist of the wrapper: left of it lay the end of the wrapper, right of it the sweet itself.'),
      check: bi('Квадратная стопка в восемь слоёв, сгибы слева, справа и снизу.', 'A square stack in eight layers, with folds on the left, on the right and at the bottom.'),
    },
    {
      do: [cut({ line: O1(P.now(0.25, 0.31), P.now(0.42, 0.5)), keep: P.now(0.45, 0.27) })],
      say: bi('Срежьте ножницами левый верхний угол стопки по прямой: начните на левом сгибе, на четверти его высоты от нижнего края, и ведите рез к верхнему краю, не доходя до правого края примерно на треть ширины.', 'With scissors cut off the upper left corner of the stack in a straight line: start on the left fold a quarter of its height from the bottom edge and run the cut to the top edge, stopping about a third of the width short of the right edge.'),
      check: bi('Левый верхний угол срезан наискосок через все восемь слоёв, и на левом сгибе осталась только нижняя четверть.', 'The upper left corner is cut off at a slant through all eight layers, and only the lower quarter of the left fold is left.'),
      mistakes: [
        {
          do: [cut({ line: O1(P.now(0.25, 0.27), P.now(0.42, 0.5)), keep: P.now(0.45, 0.26) })],
          why: bi('Рез начат у самого нижнего края, и от перетяжки почти ничего не осталось: после развёртки концы обёртки едва держатся на конфете. Начинайте рез на четверти высоты левого сгиба.', 'The cut starts right at the bottom edge, and almost nothing is left of the twist: once opened, the ends of the wrapper hardly hold on to the sweet. Start the cut a quarter of the way up the left fold.'),
        },
      ],
    },
    {
      do: [unfold({ all: true })],
      say: bi('Осторожно разверните все слои.', 'Carefully unfold all the layers.'),
      check: bi('Посередине лежит шестиугольная конфета, по бокам от неё узкие перетяжки, а за ними концы фантика расходятся до полной высоты листа.', 'A hexagonal sweet lies in the middle, with narrow twists on either side, and beyond them the ends of the wrapper flare out to the full height of the sheet.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0], [0.08, 0], [0.25, 0.19], [0.42, 0], [0.58, 0], [0.75, 0.19], [0.92, 0], [1, 0], [1, 0.5], [0.92, 0.5], [0.75, 0.31], [0.58, 0.5], [0.42, 0.5], [0.25, 0.31], [0.08, 0.5], [0, 0.5]], tol: 0.01 },
  },
};
