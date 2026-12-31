// Christmas bauble, a course design. Pass 2 redesign: the flat red octagon read as an
// apple, so the ball now carries a gold cap that stands above it, made by a colour
// change and a step fold. Pass 3: steeper shoulders and larger bottom corners make the ball
// rounder and the cap narrower.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const bauble: ModelDef = {
  id: 'origami.model.bauble',
  title: bi('Ёлочный шар', 'Christmas bauble'),
  blurb: bi(
    'Красный ёлочный шар с золотым колпачком, за который его вешают на ветку. Колпачок получается из золотой изнанки листа и ступеньки, которая поднимает его над шаром.',
    'A red Christmas bauble with a gold cap by which it hangs on a branch. The cap comes from the gold back of the sheet and a step fold that lifts it above the ball.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса: колпачок получается сменой цвета и ступенькой.', 'Designed for the course: the cap comes from a colour change and a step fold.'),
    sources: [],
  },
  catalog: {
    category: 'new-year',
    tags: ['bauble', 'ornament', 'christmas-tree', 'colour-change'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.pleat'],
  },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.gold', kinds: ['kami', 'foil'], start: 'colour-up' },
  difficulty: 2,
  minutes: 8,
  designNote: bi(
    'Шар сложен из квадрата без базовой формы. Верхний край складывается вниз узкой полосой, и золотая изнанка даёт колпачок. Бока уходят назад на восьмую часть стороны, а косые складки срезают верхние углы так, что колпачок выходит уже шара. Ступенька из двух складок прячет полосу бумаги под колпачком и поднимает его над шаром, поэтому у шара появляются плечи, а колпачок стоит на нём отдельной деталью. В конце нижние углы отгибаются назад, и шар округляется. Опорные линии — средняя линия, четверти и восьмые доли стороны. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней много ёлочных игрушек, но это модульные и объёмные шары, например шар Паоло Баскетты из тридцати модулей. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу; плоский шар с колпачком из ступеньки придуман для курса.',
    'The ball is folded from a square without a base. The top edge is folded down as a narrow band, and the gold back of the sheet gives the cap. The sides go behind by an eighth of the side, and slanted folds cut off the top corners so that the cap comes out narrower than the ball. A step of two folds hides a strip of paper under the cap and lifts the cap above the ball, so the ball gets shoulders and the cap sits on it as a separate part. At the end the bottom corners are folded behind, and the ball becomes rounder. The reference lines are the centre line, the quarters and the eighths of the side. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists many Christmas ornaments, but they are modular or three-dimensional balls, such as the thirty-unit ball by Paolo Bascetta. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper; the flat ball with a cap lifted by a step fold was designed for the course.',
  ),
  steps: [
    {
      do: [
        foldUnfold({ line: O2(P.corner('bl'), P.corner('tl')), moving: P.corner('tl'), as: 'valley', from: P.paper(0, 0.5), to: P.paper(0.06, 0.5) }),
        foldUnfold({ line: O2(P.mid('top'), P.center()), moving: P.mid('top'), as: 'valley', from: P.paper(0, 0.75), to: P.paper(0.06, 0.75) }),
        foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('br'), as: 'valley', from: P.paper(0.5, 0), to: P.paper(0.5, 0.06) }),
        foldUnfold({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), as: 'valley', from: P.paper(0.25, 0), to: P.paper(0.25, 0.06) }),
        foldUnfold({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), as: 'valley', from: P.paper(0.75, 0), to: P.paper(0.75, 0.06) }),
      ],
      say: bi(
        'Положите квадрат красной стороной вверх. Сложите его пополам снизу вверх и прижмите сгиб только у левого края, чтобы осталась короткая отметка, а потом разверните. Так же отметьте у левого края линию на четверти от верха. Затем сложите квадрат пополам слева направо, затем левый и правый края к середине и каждый раз прижимайте сгиб только у нижнего края.',
        'Lay the square red side up. Fold it in half from bottom to top, pinch the fold only at the left edge so that a short mark remains, and unfold. Mark the line a quarter of the way down from the top at the left edge in the same way. Then fold the square in half from left to right, and then the left and right edges to the middle, each time pinching the fold only at the bottom edge.',
      ),
      check: bi(
        'У левого края видны две короткие отметки, середины и четверти от верха, а у нижнего края три отметки делят его на четыре равные части.',
        'Two short marks show at the left edge, the middle and a quarter from the top, and three marks divide the bottom edge into four equal parts.',
      ),
    },
    {
      do: [valley({ line: L.now([0, 0.875], [1, 0.875]), moving: P.mid('top') })],
      say: bi(
        'Сложите верхний край вниз до отметки на четверти от верха. Вдоль верха ляжет узкая золотая полоса: из неё выйдет колпачок.',
        'Fold the top edge down to the mark a quarter of the way down. A narrow gold band lies along the top: the cap will come from it.',
      ),
      check: bi('Золотая полоса занимает восьмую часть высоты листа и лежит под верхним сгибом.', 'The gold band takes an eighth of the height of the sheet and lies below the top fold.'),
      mistakes: [
        {
          do: [mountain({ line: L.now([0, 0.875], [1, 0.875]), moving: P.mid('top') })],
          why: bi('Полоса отогнута назад, и золота спереди не видно. Разверните её и сложите вперёд.', 'The band was folded behind, so no gold shows at the front. Unfold it and fold it to the front.'),
        },
      ],
    },
    {
      do: [
        mountain({ line: L.now([0.125, 0], [0.125, 1]), moving: P.now(0.05, 0.5), layers: 'all' }),
        mountain({ line: L.now([0.875, 0], [0.875, 1]), moving: P.now(0.95, 0.5), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад левый край так, чтобы сгиб прошёл посередине между краем и ближней отметкой на нижнем крае, а потом так же правый край.',
        'Fold the left edge behind so that the fold runs halfway between the edge and the nearest mark on the bottom edge, then do the same with the right edge.',
      ),
      check: bi('Лист стал уже на четверть, и края спрятались сзади.', 'The sheet is a quarter narrower, and the edges are hidden at the back.'),
    },
    {
      do: [
        mountain({ line: L.now([0.125, 0.4375], [0.375, 0.8125]), moving: P.now(0.15, 0.84), layers: 'all' }),
        mountain({ line: L.now([0.875, 0.4375], [0.625, 0.8125]), moving: P.now(0.85, 0.84), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад верхние углы. Каждая линия сгиба идёт от середины золотой полосы по высоте, прямо над отметкой четверти, вниз к боковому краю, чуть ниже середины его высоты.',
        'Fold the top corners behind. Each fold line runs from the middle of the gold band’s height, straight above the quarter mark, down to the side edge, a little below the middle of its height.',
      ),
      check: bi(
        'Бока заготовки сходятся наверху косыми плечами, а от золотой полосы осталась узкая трапеция посередине.',
        'The sides of the piece now meet at the top in slanted shoulders, and only a narrow trapezoid of the gold band is left in the middle.',
      ),
    },
    {
      do: [mountain({ line: L.now([0, 0.625], [1, 0.625]), moving: P.now(0.5, 0.8), layers: 'all' })],
      say: bi(
        'Отогните назад весь верх по линии посередине между верхним краем заготовки и серединой высоты листа. Золотая полоса уйдёт за шар.',
        'Fold the whole top behind along the line halfway between the top edge of the piece and the middle of the height of the sheet. The gold band goes behind the ball.',
      ),
      check: bi('Спереди виден только красный шар с ровным верхом, а золота не видно.', 'Only the red ball with a straight top shows at the front, and no gold can be seen.'),
    },
    {
      do: [mountain({ line: L.now([0, 0.5625], [1, 0.5625]), moving: P.now(0.5, 0.45), layers: { bottom: 2 } })],
      say: bi(
        'Сзади поднимите отогнутую часть обратно вверх, но не до конца: сгиб сделайте чуть ниже верха шара, так чтобы над шаром вышла только золотая полоса. Между шаром и колпачком останется спрятанная ступенька.',
        'At the back bring the folded part back up, but not all the way: make the fold a little below the top of the ball, so that only the gold band comes out above the ball. A hidden step is left between the ball and the cap.',
      ),
      check: bi(
        'Над серединой шара стоит золотой колпачок, а по бокам от него остались красные плечи шара.',
        'A gold cap stands above the middle of the ball, and the red shoulders of the ball are left on either side of it.',
      ),
      mistakes: [
        {
          do: [mountain({ line: L.now([0, 0.6], [1, 0.6]), moving: P.now(0.5, 0.45), layers: { bottom: 2 } })],
          why: bi(
            'Сгиб сделан у самого верха шара, и под колпачком показалась красная полоса, так что колпачок висит на шее. Опустите сгиб, чтобы колпачок сел прямо на шар.',
            'The fold was made right at the top of the ball, so a red strip shows under the cap and the cap hangs on a neck. Lower the fold so that the cap sits right on the ball.',
          ),
        },
      ],
    },
    {
      do: [
        mountain({ line: L.now([0.125, 0.25], [0.3125, 0]), moving: P.now(0.14, 0.02), layers: 'all' }),
        mountain({ line: L.now([0.875, 0.25], [0.6875, 0]), moving: P.now(0.86, 0.02), layers: 'all' }),
      ],
      say: bi(
        'Отогните назад нижние углы шара, примерно на четверть его ширины с каждой стороны. Шар станет круглее.',
        'Fold the bottom corners of the ball behind, by about a quarter of its width on each side. The ball becomes rounder.',
      ),
      check: bi(
        'Шар готов: красный восьмиугольник с плечами и золотой колпачок наверху.',
        'The bauble is finished: a red octagon with shoulders and a gold cap on top.',
      ),
    },
  ],
  expect: { flat: { silhouette: [[0.3125, 0], [0.6875, 0], [0.875, 0.25], [0.875, 0.4375], [0.75, 0.625], [0.6667, 0.625], [0.5833, 0.75], [0.4167, 0.75], [0.3333, 0.625], [0.25, 0.625], [0.125, 0.4375], [0.125, 0.25]], tol: 0.01 } },
};
