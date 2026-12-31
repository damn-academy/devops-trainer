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
    'Схема лягушки с головой из «водяной бомбочки» на одном конце прямоугольника и пружиной из складки-гармошки впервые напечатана в книге Шари Льюис и Лиллиан Оппенгеймер «Folding Paper Toys» (1963). Наш вариант для курса проще: боковые края тела не подгибаются, а пружина складывается одной операцией из ровно отмеренных четвертей листа, поэтому лягушку можно сложить за пять шагов из листа 1\u00a0:\u00a02. Мы проверили базу Гилада Аарони: прыгающих лягушек из прямоугольника там много, и наша опирается на ту же схему, поэтому мы указываем её источник.',
    'The frog with a waterbomb head at one end of a rectangle and a zigzag spring first appeared in Shari Lewis and Lillian Oppenheimer’s Folding Paper Toys (1963). Our course version is simpler: the long edges of the body are not folded in, and the spring is made in a single operation from accurately measured quarters of the sheet, so the frog takes five steps from a 1\u00a0:\u00a02 sheet. We checked Gilad Aharoni’s database: it lists many jumping frogs from rectangles, and ours follows the same scheme, so we name its source.',
  ),
  catalog: { category: 'action', tags: ['frog', 'animal', 'jumping', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: ['origami.base.waterbomb'], techniques: ['origami.precrease', 'origami.collapse', 'origami.valley', 'origami.pleat', 'origami.action-model'] },
  paper: { shape: 'rect', ratio: 2, sizeCm: [7.5, 15], front: 'paper.green', back: 'paper.white', kinds: ['printer', 'card'] },
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.frac('bottom', 1, 2), P.corner('tr')), moving: P.corner('br'), name: 'head-diag-a' }),
        foldUnfold({ line: O1(P.frac('top', 1, 2), P.corner('br')), moving: P.corner('tr'), name: 'head-diag-b' }),
        foldUnfold({ line: O1(P.frac('bottom', 3, 4), P.frac('top', 3, 4)), moving: P.corner('br'), name: 'head-mid', as: 'mountain' }),
      ],
      say: bi(
        'Положите лист горизонтально цветной стороной вверх. Правая половина листа — квадрат, из него получится голова. Наметьте обе диагонали этого квадрата: сложите лист так, чтобы правый край лёг на верхний, разверните, затем так, чтобы правый край лёг на нижний, и снова разверните. Потом наметьте горой вертикальную линию через точку, где пересеклись диагонали.',
        'Lay the sheet landscape, coloured side up. The right half of the sheet is a square, and it will become the head. Crease both diagonals of this square: fold the sheet so that the right edge lies on the top edge, unfold, then fold it so that the right edge lies on the bottom edge and unfold again. Then crease a vertical mountain line through the point where the diagonals cross.',
      ),
      check: bi('На правом квадрате видна буква X, а через её центр сверху вниз идёт складка-гора.', 'An X shows on the right square, and a mountain crease runs from top to bottom through its centre.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.corner('br') })],
          why: bi(
            'Лист сложили по диагонали всего листа, а не правого квадрата. Голова из такой складки получится косой: диагонали головы должны начинаться в середине верхнего и нижнего краёв. Разверните лист и сложите правый край на верхний.',
            'The sheet was folded along the diagonal of the whole sheet, not of the right square. A head from this crease comes out skewed: the diagonals of the head must start at the middle of the top and bottom edges. Unfold the sheet and lay the right edge on the top edge.',
          ),
        },
      ],
    },
    {
      do: [collapse({ creases: [{ line: L.crease('head-diag-a') }, { line: L.crease('head-diag-b') }, { line: L.crease('head-mid') }], fixed: P.corner('bl') })],
      say: bi(
        'Сложите голову: надавите на середину вертикальной складки сверху и снизу, чтобы её концы ушли внутрь, и уложите правый край на линию, где начинается квадрат. Это базовая форма «водяная бомбочка» на конце листа.',
        'Collapse the head: push the middle of the vertical crease in from the top and the bottom so that its ends go inside, and lay the right edge on the line where the square begins. This is a waterbomb base at the end of the sheet.',
      ),
      check: bi('Лист стал похож на домик: квадратное тело и треугольная голова, острие которой смотрит вправо.', 'The sheet looks like a little house: a square body and a triangular head pointing to the right.'),
    },
    {
      do: [
        valley({ line: O2(P.corner('br'), apex), moving: P.corner('br') }),
        valley({ line: O2(P.corner('tr'), apex), moving: P.corner('tr') }),
      ],
      say: bi(
        'Сделайте передние лапки: загните нижний угол верхнего треугольника к острию головы, затем так же загните верхний угол. Сгибайте только верхний слой с вложенным под него клапаном, тело не трогайте.',
        'Make the front feet: fold the lower corner of the top triangle up to the point of the head, then fold the upper corner the same way. Fold only the top layer with the flap tucked under it, and leave the body alone.',
      ),
      check: bi('На голове лежат два маленьких треугольника, сходящихся остриями у кончика головы.', 'Two small triangles lie on the head, their points meeting at the tip of the head.'),
    },
    {
      do: [turnOver({ axis: 'horizontal' })],
      say: bi('Переверните лягушку на спину, чтобы тело было сверху гладкой стороной.', 'Turn the frog onto its back so that the smooth side of the body faces up.'),
      check: bi('Лапок теперь не видно, тело лежит сверху.', 'The feet are now hidden, and the body is on top.'),
    },
    {
      do: [
        valley({ line: O1(P.frac('bottom', 1, 4), P.frac('top', 1, 4)), moving: P.corner('bl'), name: 'spring-a' }),
        valley({ line: O1(P.frac('bottom', 3, 8), P.frac('top', 3, 8)), moving: P.corner('bl'), name: 'spring-b' }),
      ],
      say: bi(
        'Сделайте пружину. Сложите тело пополам, положив задний край на линию, где начинается голова, а затем отогните половину этого слоя обратно, так чтобы задний край вернулся к сгибу. Получится складка-гармошка в виде буквы Z.',
        'Make the spring. Fold the body in half by laying the back edge on the line where the head begins, then fold half of that layer back so that the back edge returns to the fold. This makes a zigzag pleat shaped like the letter Z.',
      ),
      check: bi('Тело стало вдвое короче, и сбоку видна гармошка из трёх слоёв.', 'The body is half as long, and from the side you can see a zigzag of three layers.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('bottom', 1, 4), P.frac('top', 1, 4)), moving: P.corner('bl') })],
          why: bi(
            'Тело сложено пополам, но второй сгиб не сделан. Без гармошки лягушке не от чего оттолкнуться, и она будет только скользить: отогните половину слоя назад.',
            'The body is folded in half, but the second fold is missing. Without the zigzag the frog has nothing to push off from and will only slide: fold half of the layer back.',
          ),
        },
      ],
    },
    {
      do: [turnOver({ axis: 'horizontal' })],
      say: bi('Переверните лягушку обратно, головой вверх. Она готова к прыжку.', 'Turn the frog back over, head up. It is ready to jump.'),
      check: bi('Лягушка стоит на гармошке, лапки снова сверху.', 'The frog stands on its zigzag, and the feet are on top again.'),
    },
  ],
  final: {
    shaping: [{ kind: 'inflate' }],
    view: { yaw: -40, pitch: 30 },
    action: { kind: 'jump', frames: [[{ kind: 'open', region: 'model', angle: 60 }], [{ kind: 'inflate' }]] },
  },
  expect: {
    // Hand check (sheet [0, 1] × [0, 0.5]): the waterbomb turns the right square
    // into a triangle with its base on x = 0.5 and its point at (0.75, 0.25); the
    // zigzag pleat at x = 0.25 and x = 0.375 shortens the body to [0.25, 0.5] × [0, 0.5].
    flat: { silhouette: [[0.2500, 0.5000], [0.5000, 0.5000], [0.7500, 0.2500], [0.5000, 0], [0.2500, 0]], tol: 0.01 },
  },
};
