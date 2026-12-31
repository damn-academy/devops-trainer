// Chick seen from the front: a pleat across the diamond lowers its top corner
// behind the body, so a narrower head stands on a wider body with shoulders
// between them. The top corner folded down shows the orange side as a beak, and
// the bottom corner folded up and back down shows it again as two feet.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, pleat, rotate, valley } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

export const chick: ModelDef = {
  id: 'origami.model.chick',
  title: bi('Цыплёнок', 'Chick'),
  blurb: bi(
    'Жёлтый цыплёнок смотрит на вас: у него круглая голова с оранжевым клювиком, широкое тело и две оранжевые лапки.',
    'A yellow chick looks at you: it has a round head with a little orange beak, a wide body and two orange feet.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  designNote: bi(
    'Модель придумана для курса во второй проход по каталогу. Первый цыплёнок читался как жёлтый треугольник, а второй, восьмиугольник с клювом, — как конверт, потому что у него не было отдельной головы. В третьей версии голову отделяет складка-ступенька поперёк ромба: верхний угол уходит за тело и опускается, и там, где голова встречается с телом, его края уже не совпадают с краями тела, поэтому по бокам появляются плечи. Верхний угол головы, сложенный вниз, показывает оранжевую сторону листа клювом, а нижний угол, поднятый и снова опущенный кончиком, показывает её двумя лапками с выемкой между ними. Складки горой скругляют голову и срезают боковые углы тела. Все шаги сложены движком курса без разрывов, а вид спереди и объёмный вид мы сверили на отрисовке. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 180 моделей со словом «chick» в названии, из них 3 традиционные. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.',
    'Designed for the course in the second pass over the catalogue. The first chick was read as a yellow triangle and the second, an octagon with a beak, as an envelope, because it had no separate head. In the third version a pleat across the diamond separates the head: the top corner goes behind the body and moves down, and where the head meets the body its edges no longer line up with the edges of the body, so shoulders appear at the sides. The top corner of the head folded down shows the orange side of the sheet as a beak, and the bottom corner, folded up and then folded back down at its tip, shows it as two feet with a notch between them. Mountain folds round the head and cut off the side corners of the body. Every step was folded by the course engine without tearing, and we checked the front view and the 3D view on the render. On 31 December 2026 we checked the model against Gilad Aharoni\'s origami database. It lists 180 models with "chick" in the title, 3 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way.',
  ),
  catalog: {
    category: 'birds', tags: ['bird', 'spring', 'simple'], occasions: ['children'],
    sheets: 1, bases: [], techniques: ['origami.rotate', 'origami.pleat', 'origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.yellow', back: 'paper.orange', kinds: ['kami'], start: 'colour-up' },
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [rotate({ deg: 45 })],
      say: bi(
        'Положите лист жёлтой стороной вверх и поверните его ромбом, одним углом к себе.',
        'Lay the sheet yellow side up and turn it into a diamond, with one corner pointing towards you.',
      ),
      check: bi('Перед вами жёлтый ромб, один угол смотрит вверх, другой вниз.', 'You have a yellow diamond with one corner pointing up and one pointing down.'),
    },
    {
      do: [pleat({ moving: P.now(0.5, 1.15), lineA: L.now([0, 0.74], [1, 0.74]), lineB: L.now([0, 0.62], [1, 0.62]) })],
      say: bi(
        'Сделайте поперёк ромба складку-ступеньку. Отогните верхнюю часть назад по горизонтальной линии чуть выше середины, а затем снова поднимите её вверх по линии, которая проходит выше первой на десятую часть высоты ромба. За телом спрячется узкая полоска, и верхний угол опустится.',
        'Make a pleat across the diamond. Fold the upper part back along a horizontal line a little above the middle, then bring it up again along a line that runs above the first one by a tenth of the height of the diamond. A narrow strip hides behind the body, and the top corner moves down.',
      ),
      check: bi(
        'Над широким телом поднимается более узкий треугольник головы, а по бокам, где голова встречается с телом, видны ступеньки плеч.',
        'A narrower triangle of the head rises above the wide body, and at the sides, where the head meets the body, you can see the steps of the shoulders.',
      ),
      mistakes: [
        {
          do: [pleat({ moving: P.now(0.5, 1.15), lineA: L.now([0, 0.62], [1, 0.62]), lineB: L.now([0, 0.74], [1, 0.74]) })],
          why: bi(
            'Если сложить ступеньку вперёд, полоска ляжет поверх тела и покажет оранжевые уголки у плеч. Разверните её и отогните верхнюю часть назад.',
            'If the pleat is folded forwards, the strip lies on top of the body and shows orange corners at the shoulders. Unfold it and fold the upper part back.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: L.now([0, 0.85], [1, 0.85]), moving: P.now(0.5, 0.95), layers: { top: 1 } })],
      say: bi(
        'Сложите вниз самый кончик верхнего угла головы, примерно на восьмую часть её высоты. Оранжевая сторона листа покажется клювиком.',
        'Fold the very tip of the top corner of the head down, by about an eighth of its height. The orange side of the sheet shows as a little beak.',
      ),
      check: bi('Вверху головы появился маленький оранжевый треугольник, направленный вниз.', 'A small orange triangle pointing down has appeared at the top of the head.'),
    },
    {
      do: [mountain({ line: L.now([0.31, 0.777], [0.46, 0.85]), moving: P.now(0.38, 0.84), layers: 'all' })],
      say: bi(
        'Скруглите голову: отогните назад левый верхний уголок головы рядом с клювом.',
        'Round the head: fold back the top left corner of the head next to the beak.',
      ),
      check: bi('Левый верх головы стал покатым.', 'The top left of the head now slopes.'),
    },
    {
      do: [mountain({ line: L.now([0.69, 0.777], [0.54, 0.85]), moving: P.now(0.62, 0.84), layers: 'all' })],
      say: bi('Так же отогните назад правый верхний уголок головы.', 'Fold back the top right corner of the head in the same way.'),
      check: bi('Голова стала круглой сверху, а клювик остался посередине.', 'The head is now round on top, and the beak stays in the middle.'),
    },
    {
      do: [valley({ line: L.now([0, -0.02], [1, -0.02]), moving: P.now(0.5, -0.15), layers: 'all' })],
      say: bi(
        'Поднимите нижний угол тела вверх, примерно на седьмую часть высоты тела. Он тоже станет оранжевым.',
        'Fold the bottom corner of the body up, by about a seventh of the height of the body. It turns orange as well.',
      ),
      check: bi('Внизу тела появился оранжевый треугольник, направленный вверх.', 'An orange triangle pointing up has appeared at the bottom of the body.'),
    },
    {
      do: [valley({ line: L.now([0, 0.1], [1, 0.1]), moving: P.now(0.5, 0.16), layers: { top: 1 } })],
      say: bi(
        'Сложите кончик оранжевого треугольника обратно вниз, так чтобы он лёг на сам треугольник.',
        'Fold the tip of the orange triangle back down so that it lies on the triangle itself.',
      ),
      check: bi(
        'Оранжевый треугольник превратился в две лапки с жёлтой выемкой между ними.',
        'The orange triangle has turned into two feet with a yellow notch between them.',
      ),
    },
    {
      do: [mountain({ line: L.now([0, 0.3], [0, 0.7]), moving: P.now(-0.15, 0.5), layers: 'all' })],
      say: bi(
        'Отогните назад левый угол тела по вертикальной линии, чтобы бок стал прямым.',
        'Fold the left corner of the body back along a vertical line so that the side becomes straight.',
      ),
      check: bi('Левый бок тела прямой и стоит вертикально.', 'The left side of the body is straight and upright.'),
    },
    {
      do: [mountain({ line: L.now([1, 0.3], [1, 0.7]), moving: P.now(1.15, 0.5), layers: 'all' })],
      say: bi('Так же отогните назад правый угол тела.', 'Fold back the right corner of the body in the same way.'),
      check: bi(
        'Под круглой головой с клювиком стоит широкое тело на двух оранжевых лапках. Цыплёнок готов.',
        'A wide body on two orange feet stands below the round head with its beak. The chick is finished.',
      ),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.6871, -0.02], [1, 0.2929], [1, 0.62], [0.8471, 0.62], [0.6902, 0.7769], [0.54, 0.85], [0.46, 0.85], [0.3098, 0.7769], [0.1529, 0.62], [0, 0.62], [0, 0.2929], [0.3129, -0.02]], tol: 0.01 },
  },
};
