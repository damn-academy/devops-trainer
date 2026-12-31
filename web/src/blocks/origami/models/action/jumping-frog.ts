import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, foldUnfold, turnOver, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// Jumping frog from a 1 : 2 rectangle lying landscape ([0, 1] × [0, 0.5]).
// The right square becomes the head (a waterbomb collapse), the left square
// becomes the body, and a Z-pleat under the body is the spring.

// After the collapse every crease of the head lies on top of another one, so
// the point of the head is given by its position: the body never moves, and
// the head triangle has its base on x = 0.5 and its point at (0.75, 0.25).
const apex = P.now(0.75, 0.25);

export const jumpingFrog: ModelDef = {
  id: 'origami.model.jumping-frog',
  title: bi('Прыгающая лягушка', 'Jumping frog'),
  blurb: bi(
    'Лягушка из прямоугольного листа или старой визитки: проведите пальцем по её спине и отпустите, и она подпрыгнет.',
    'A frog from a rectangular sheet or an old business card: slide your finger down its back and let go, and it jumps.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Это упрощённый для курса вариант прыгающей лягушки из прямоугольника. По данным историка оригами Дэвида Митчелла, эта лягушка впервые появилась в книге Шари Льюис и Лиллиан Оппенгеймер «Folding Paper Toys» 1963 года.',
      'This is a version of the rectangle jumping frog simplified for the course. According to the origami historian David Mitchell, this frog first appeared in Shari Lewis and Lillian Oppenheimer’s Folding Paper Toys of 1963.',
    ),
    sources: ['pphp-jumping-frog', 'action-origami-wiki'],
  },
  designNote: bi(
    'Схема лягушки с головой из базовой формы «двойной треугольник» на одном конце прямоугольника и пружиной из складки-гармошки впервые напечатана в книге Шари Льюис и Лиллиан Оппенгеймер «Folding Paper Toys» (1963). Наш вариант для курса следует той же схеме: голова, суженное тело и пружина из четвертей листа. Передние лапы мы выворачиваем наружу из клапанов головы, а задние отгибаем из подогнутых краёв тела, чтобы лягушка узнавалась по силуэту с четырьмя лапами. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В ней много прыгающих лягушек из прямоугольника, и наша опирается на ту же схему, поэтому мы указываем её источник.',
    'The frog with a waterbomb head at one end of a rectangle and a zigzag spring first appeared in Shari Lewis and Lillian Oppenheimer’s Folding Paper Toys (1963). Our course version follows the same scheme: the head, the narrowed body and a spring measured in quarters of the sheet. We turn the front legs out of the flaps of the head and fold the back legs out of the narrowed edges of the body, so that the frog reads by its outline with four legs. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com). It lists many jumping frogs from rectangles, and ours follows the same scheme, so we name its source.',
  ),
  catalog: { category: 'action', tags: ['frog', 'animal', 'jumping', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.precrease', 'origami.collapse', 'origami.valley', 'origami.pleat', 'origami.action-model'] },
  paper: { shape: 'rect', ratio: 2, sizeCm: [7.5, 15], front: 'paper.green', back: 'paper.white', kinds: ['printer', 'card'] },
  difficulty: 2,
  minutes: 12,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.frac('bottom', 1, 2), P.corner('tr')), moving: P.corner('br'), name: 'head-diag-a' }),
        foldUnfold({ line: O1(P.frac('top', 1, 2), P.corner('br')), moving: P.corner('tr'), name: 'head-diag-b' }),
        foldUnfold({ line: O1(P.frac('bottom', 3, 4), P.frac('top', 3, 4)), moving: P.corner('br'), name: 'head-mid', as: 'mountain' }),
      ],
      say: bi(
        'Положите лист горизонтально белой стороной вверх. Правая половина листа — квадрат, из него получится голова. Наметьте обе диагонали этого квадрата: сложите лист так, чтобы правый край лёг на верхний, разверните, затем так, чтобы правый край лёг на нижний, и снова разверните. Потом наметьте горой вертикальную линию через точку, где пересеклись диагонали.',
        'Lay the sheet landscape, white side up. The right half of the sheet is a square, and it will become the head. Crease both diagonals of this square: fold the sheet so that the right edge lies on the top edge, unfold, then fold it so that the right edge lies on the bottom edge and unfold again. Then crease a vertical mountain line through the point where the diagonals cross.',
      ),
      check: bi('На правом квадрате видна буква X, а через её центр сверху вниз проходит сгиб горой.', 'An X shows on the right square, and a mountain crease runs from top to bottom through its centre.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('br') })],
          why: bi(
            'Лист сложили по диагонали всего листа, а не правого квадрата. Голова с таким сгибом получится косой: диагонали головы должны начинаться в середине верхнего и нижнего краёв. Разверните лист и сложите правый край на верхний.',
            'The sheet was folded along the diagonal of the whole sheet, not of the right square. A head from this crease comes out skewed: the diagonals of the head must start at the middle of the top and bottom edges. Unfold the sheet and lay the right edge on the top edge.',
          ),
        },
      ],
    },
    {
      do: [collapse({ creases: [{ line: L.crease('head-diag-a') }, { line: L.crease('head-diag-b') }, { line: L.crease('head-mid') }], fixed: P.corner('bl') })],
      say: bi(
        'Сложите голову: надавите на середину вертикального сгиба сверху и снизу, чтобы её концы ушли внутрь, и уложите правый край на линию, где начинается квадрат. На конце листа получится базовая форма «двойной треугольник».',
        'Collapse the head: push the middle of the vertical crease in from the top and the bottom so that its ends go inside, and lay the right edge on the line where the square begins. This is a waterbomb base at the end of the sheet.',
      ),
      check: bi('Лист стал похож на домик с квадратным телом и треугольной головой, острие которой смотрит вправо.', 'The sheet looks like a little house: a square body and a triangular head pointing to the right.'),
    },
    {
      do: [
        valley({ line: O2(P.corner('br'), apex), moving: P.corner('br') }),
        valley({ line: O2(P.corner('tr'), apex), moving: P.corner('tr') }),
      ],
      say: bi(
        'Подготовьте передние лапы: загните нижний угол верхнего треугольника к острию головы, затем так же загните верхний угол. Сгибайте только верхний слой с вложенным под него клапаном, тело не трогайте.',
        'Start the front legs: fold the lower corner of the top triangle up to the point of the head, then fold the upper corner the same way. Fold only the top layer with the flap tucked under it, and leave the body alone.',
      ),
      check: bi('На голове лежат два маленьких треугольника, сходящихся остриями у кончика головы.', 'Two small triangles lie on the head, their points meeting at the tip of the head.'),
    },
    {
      do: [
        valley({ line: L.now([0, 0.125], [1, 0.125]), moving: P.corner('bl') }),
        valley({ line: L.now([0, 0.375], [1, 0.375]), moving: P.corner('tl') }),
      ],
      say: bi(
        'Сузьте тело. Загните нижний длинный край к средней линии листа, а затем так же загните верхний край. Сгибы проходят вдоль всей модели, и края головы подгибаются вместе с телом.',
        'Narrow the body. Fold the lower long edge to the middle line of the sheet, then fold the upper edge the same way. The folds run along the whole model, and the edges of the head fold in together with the body.',
      ),
      check: bi('Тело стало вдвое уже, его края сошлись на средней линии, а острие головы по-прежнему смотрит вперёд.', 'The body is half as wide, its edges meet on the middle line, and the point of the head still looks forwards.'),
    },
    {
      do: [
        valley({ line: L.now([0.5, 0.25], [0.65, 0.15]), moving: P.corner('br') }),
        valley({ line: L.now([0.5, 0.25], [0.65, 0.35]), moving: P.corner('tr') }),
      ],
      say: bi(
        'Выверните передние лапы наружу. Нижний маленький треугольник на голове отогните вниз по линии от середины основания головы к точке на его нижней стороне, отстоящей от угла на пятую часть её длины: кончик треугольника выйдет за край тела. Так же отогните вверх верхний треугольник.',
        'Turn the front legs out. Fold the lower small triangle on the head down along a line from the middle of the base of the head to a point on its lower side a fifth of the way from the corner, so that the tip of the triangle sticks out past the edge of the body. Fold the upper triangle up the same way.',
      ),
      check: bi('По бокам головы торчат две острые передние лапы.', 'Two pointed front legs stick out on both sides of the head.'),
    },
    {
      do: [
        valley({ line: L.now([0, 0.14], [0.36, 0.25]), moving: P.corner('bl') }),
      ],
      say: bi(
        'Сделайте задние лапы. У заднего конца тела отогните наружу нижний подогнутый край: сложите только этот слой по линии от точки на заднем крае чуть выше нижнего сгиба к средней линии, немного дальше трети длины листа от заднего края. Уголок слоя выйдет за нижний край тела.',
        'Make the back legs. At the back end of the body, fold the lower folded-in edge outwards: fold only this layer along a line from a point on the back edge just above the lower fold to the middle line, a little more than a third of the sheet’s length from the back edge. The corner of the layer comes out past the lower edge of the body.',
      ),
      check: bi('Снизу у заднего конца тела торчит острая задняя лапа белой стороной вверх.', 'A pointed back leg, white side up, sticks out below the back end of the body.'),
    },
    {
      do: [
        valley({ line: L.now([0, 0.36], [0.3, 0.25]), moving: P.corner('tl') }),
      ],
      say: bi(
        'Так же отогните наружу верхний подогнутый край. Линия идёт от точки на заднем крае чуть ниже верхнего сгиба к средней линии, на три десятых длины листа от заднего края, то есть чуть ближе первой, чтобы лапы не цеплялись друг за друга.',
        'Fold the upper folded-in edge outwards in the same way. The line runs from a point on the back edge just below the upper fold to the middle line, three tenths of the sheet’s length from the back edge, a little nearer than the first one, so that the legs do not catch on each other.',
      ),
      check: bi('Обе задние лапы торчат в стороны у заднего конца тела.', 'Both back legs stick out sideways at the back end of the body.'),
    },
    {
      do: [turnOver({ axis: 'horizontal' })],
      say: bi('Переверните лягушку на спину, чтобы тело было сверху гладкой стороной.', 'Turn the frog onto its back so that the smooth side of the body faces up.'),
      check: bi('Лапок теперь не видно, и сверху лежит гладкая сторона тела.', 'The feet are now hidden, and the body is on top.'),
    },
    {
      do: [
        valley({ line: L.now([0.25, 0], [0.25, 0.5]), moving: P.mid('left'), name: 'spring-a' }),
        valley({ line: L.now([0.375, 0], [0.375, 0.5]), moving: P.mid('left'), name: 'spring-b' }),
      ],
      say: bi(
        'Сделайте пружину. Сложите тело пополам, положив задний край на линию, где начинается голова, а затем отогните половину этого слоя обратно, так чтобы задний край вернулся к сгибу. Получится гармошка из двух сгибов в виде буквы Z.',
        'Make the spring. Fold the body in half by laying the back edge on the line where the head begins, then fold half of that layer back so that the back edge returns to the fold. This makes a zigzag pleat shaped like the letter Z.',
      ),
      check: bi('Тело стало вдвое короче, и сбоку видна гармошка из трёх слоёв.', 'The body is half as long, and from the side you can see a zigzag of three layers.'),
      mistakes: [
        {
          do: [valley({ line: L.now([0.25, 0], [0.25, 0.5]), moving: P.mid('left') })],
          why: bi(
            'Тело сложено пополам, но второй сгиб не сделан. Без гармошки лягушке не от чего оттолкнуться, и она будет только скользить. Отогните половину слоя назад.',
            'The body is folded in half, but the second fold is missing. Without the zigzag the frog has nothing to push off from and will only slide. Fold half of the layer back.',
          ),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'horizontal' })],
      say: bi('Переверните лягушку обратно, головой вверх. Теперь лягушка готова к прыжку.', 'Turn the frog back over, head up. It is ready to jump.'),
      check: bi('Лягушка стоит на гармошке, и лапки снова видны сверху.', 'The frog stands on its zigzag, and the feet are on top again.'),
    },
  ],
  final: {
    view: { yaw: -40, pitch: 30 },
    action: { kind: 'jump', frames: [] },
  },
  expect: {
    // Hand check (sheet [0, 1] × [0, 0.5]): the waterbomb turns the right square
    // into a triangle with its point at (0.75, 0.25); the narrowing folds at
    // y = 0.125 and 0.375 leave a body 0.25 wide; the front legs, folded about
    // lines from (0.5, 0.25), reach (0.596, 0.019) and (0.596, 0.481); the
    // zigzag pleat at x = 0.25 and x = 0.375 shortens the body to [0.25, 0.5],
    // and the back legs stick out below and above it near x = 0.31.
    flat: { silhouette: [[0.2500, 0.1250], [0.2500, 0.3750], [0.2627, 0.3750], [0.3211, 0.4439], [0.3750, 0.3983], [0.3750, 0.3750], [0.5521, 0.3750], [0.5962, 0.4808], [0.6500, 0.3500], [0.7500, 0.2500], [0.6500, 0.1500], [0.5962, 0.0192], [0.5521, 0.1250], [0.3750, 0.1250], [0.3750, 0.0916], [0.3115, 0.0488], [0.2601, 0.1250]], tol: 0.01 },
  },
};
