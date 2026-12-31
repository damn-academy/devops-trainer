// Lesson origami.box-size «Коробка под предмет» (plan М6 п. 2): the size of a
// masu from the side of its sheet, the inverse formula for a box of a given
// floor and height, and the deep masu. Geometry: a blintz of a square of side
// S is a square of side a = S/√2 (its sides join the midpoints of the sheet's
// edges); walls fold at h from each side, so the floor is b = a − 2h; the
// ordinary masu folds the sides to the centre, h = a/4, b = a/2. Inverse:
// a = b + 2h, S = √2 (b + 2h). The corner flaps reach the floor centre for
// any h, because a corner of the blintz lies a/2 from its side and the path
// over the wall to the centre is h + b/2 = a/2.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { callout, mcq, options, player, quiz, src, text } from '../m05/shared';

export const BOX_SIZE_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.box-15',
    bi('Какая масу получится из квадрата со стороной 15\u00a0см?', 'What masu does a square of side 15 cm make?'),
    options(
      [bi('Дно около 5,3\u00a0см, высота около 2,65\u00a0см.', 'A floor of about 5.3 cm and a height of about 2.65 cm.'), bi('«Блинчик» из листа 15\u00a0см — квадрат со стороной 15/√2 ≈ 10,6\u00a0см; дно равно половине этой стороны, высота — четверти.', 'The blintz of a 15 cm sheet is a square of side 15/√2 ≈ 10.6 cm; the floor is half of that side and the height a quarter.')],
      [bi('Дно 7,5\u00a0см, высота 3,75\u00a0см.', 'A floor of 7.5 cm and a height of 3.75 cm.'), bi('Так вышло бы, если бы стенки складывали из самого листа без «блинчика». «Блинчик» уменьшает сторону в √2 раз.', 'That would be the size if the walls were folded from the sheet itself without a blintz. The blintz shrinks the side by a factor of √2.')],
      [bi('Дно 3,75\u00a0см, высота 1,9\u00a0см.', 'A floor of 3.75 cm and a height of 1.9 cm.'), bi('Это четверть и восьмая часть листа. Дно масу — половина стороны «блинчика», а не четверть стороны листа.', 'These are a quarter and an eighth of the sheet. The floor of a masu is half the side of the blintz, not a quarter of the side of the sheet.')],
    ),
    ['origami.box-size-formula'],
  ),
  mcq(
    'origami.q.box-ring',
    bi(
      'Нужна масу для кольца: дно 5×5\u00a0см, высота 2,5\u00a0см. Квадрат какого размера взять для самой коробки?',
      'You need a masu for a ring: a 5 × 5 cm floor and a height of 2.5 cm. What size of square do you take for the box itself?',
    ),
    options(
      [bi('Около 14,1\u00a0см.', 'About 14.1 cm.'), bi('Сторона «блинчика» равна b + 2h = 5 + 2 · 2,5 = 10\u00a0см, а лист больше её в √2 раз: 10 · 1,414 ≈ 14,1\u00a0см.', 'The side of the blintz is b + 2h = 5 + 2 · 2.5 = 10 cm, and the sheet is √2 times larger: 10 · 1.414 ≈ 14.1 cm.')],
      [bi('20\u00a0см.', '20 cm.'), bi('Здесь сторону «блинчика» умножили на 2 вместо √2. Угол «блинчика» сгибают к центру, а не к противоположной стороне, и сторона уменьшается в √2 раз, а не вдвое.', 'Here the side of the blintz was multiplied by 2 instead of √2. A blintz folds the corner to the centre, not to the opposite side, and the side shrinks by √2, not by half.')],
      [bi('10\u00a0см.', '10 cm.'), bi('10\u00a0см — сторона «блинчика». Лист до складывания углов больше её в √2 раз.', '10 cm is the side of the blintz. The sheet before the corners are folded is √2 times larger.')],
      [bi('7,1\u00a0см.', '7.1 cm.'), bi('Так получится, если умножить на √2 только дно и забыть про стенки. Стенки забирают по 2,5\u00a0см с каждой стороны.', 'That comes from multiplying only the floor by √2 and forgetting the walls. The walls take 2.5 cm on each side.')],
    ),
    ['origami.box-size-formula'],
  ),
  mcq(
    'origami.q.box-deep',
    bi(
      'Нужна высокая масу для чайных пакетиков: дно 4×4\u00a0см и высота тоже 4\u00a0см. Какой лист нужен?',
      'You need a tall masu for tea bags: a 4 × 4 cm floor and a height of 4 cm as well. Which sheet do you need?',
    ),
    options(
      [bi('Около 17\u00a0см.', 'About 17 cm.'), bi('b + 2h = 4 + 8 = 12\u00a0см, и 12 · √2 ≈ 17\u00a0см. Стенки складывают не к центру, а к линиям на 4\u00a0см от сторон «блинчика».', 'b + 2h = 4 + 8 = 12 cm, and 12 · √2 ≈ 17 cm. The walls are folded not to the centre but to lines 4 cm from the sides of the blintz.')],
      [bi('Около 11,3\u00a0см.', 'About 11.3 cm.'), bi('Это лист обычной масу с дном 4\u00a0см, у которой высота всего 2\u00a0см. Формула S = 2√2 · b верна, только когда высота равна половине дна.', 'That is the sheet of an ordinary masu with a 4 cm floor, which is only 2 cm tall. The formula S = 2√2 · b holds only when the height is half the floor.')],
      [bi('24\u00a0см.', '24 cm.'), bi('Сторону «блинчика» умножили на 2 вместо √2.', 'The side of the blintz was multiplied by 2 instead of √2.')],
    ),
    ['origami.box-size-formula'],
  ),
  mcq(
    'origami.q.box-tips',
    bi(
      'В высокой масу стенки выше, а дно уже, чем в обычной. Почему уголки «блинчика», перегнутые через стенку, всё равно доходят до самого центра дна?',
      'In a tall masu the walls are higher and the floor narrower than in an ordinary one. Why do the corners of the blintz, folded over a wall, still reach the very centre of the floor?',
    ),
    options(
      [
        bi('Путь уголка через стенку до центра равен h + b/2, а это половина стороны «блинчика», какой бы ни была высота.', 'The corner’s path over the wall to the centre is h + b/2, which is half the side of the blintz whatever the height.'),
        bi('Уголок «блинчика» лежит в центре, то есть на расстоянии a/2 от стороны. Если сторона a = b + 2h, то a/2 = h + b/2: сколько уголок теряет на стенке, столько дно уступает ему в ширину.', 'A corner of the blintz lies at the centre, a/2 from the side. Since a = b + 2h, a/2 = h + b/2: whatever the corner spends on the wall, the floor gives back in width.'),
      ],
      [bi('Уголки растягиваются, когда их перегибают через стенку.', 'The corners stretch when folded over the wall.'), bi('Бумага при складывании не растягивается; совпадение следует из геометрии.', 'Paper does not stretch when folded; the match follows from the geometry.')],
      [bi('Не доходят: в высокой масу уголки заканчиваются на стенке.', 'They do not: in a tall masu the corners end on the wall.'), bi('Доходят, и это видно из формулы a = b + 2h. Если уголок не дошёл, складки стенок стоят не на одинаковом расстоянии от сторон.', 'They do, as the formula a = b + 2h shows. If a corner falls short, the wall creases are not at the same distance from the sides.')],
    ),
    ['origami.box-size-formula'],
  ),
];

export const boxSize: Lesson = {
  id: 'origami.box-size',
  block: 'origami',
  title: bi('Коробка под предмет: какой лист нужен', 'A box for an object: which sheet you need'),
  summary: bi(
    'Масу с дном b и высотой h складывают из квадрата со стороной √2 · (b + 2h). Обычная масу из листа S имеет дно S / (2√2) и высоту вдвое меньше; высокую масу получают, сгибая стороны «блинчика» не к центру, а к линиям на высоте стенки.',
    'A masu with floor b and height h is folded from a square of side √2 · (b + 2h). An ordinary masu from a sheet S has a floor of S / (2√2) and half that height; a tall masu comes from folding the sides of the blintz not to the centre but to lines at the height of the wall.',
  ),
  introduces: ['origami.box-size-formula'],
  uses: ['origami.masu', 'origami.blintz-base', 'origami.box-lid-scaling'],
  tier: 'core',
  minutes: 25,
  sources: src(['math-paper-folding', 'gilad-db']),
  sections: [
    text(
      'hook',
      'Вы купили кольцо в подарок, а коробочки к нему не дали. Кольцо помещается в квадрат 5×5\u00a0см, и стенки высотой 2,5\u00a0см его закроют. Можно складывать масу из разных листов, пока одна не подойдёт, а можно один раз вывести, как размер коробки зависит от листа, и сразу отрезать нужный квадрат. На это уйдёт несколько минут и немного школьной геометрии.',
      'You have bought a ring as a present, and it came without a box. The ring fits into a 5 × 5 cm square, and walls 2.5 cm high will cover it. You could fold masu boxes from different sheets until one fits, or you could work out once how the size of the box depends on the sheet and cut the right square straight away. It takes a few minutes and a little school geometry.',
      'hook',
    ),
    text(
      'blintz',
      'Начнём с «блинчика». Когда угол квадрата сгибают к центру, линия сгиба проходит через середины двух соседних сторон листа. Новая сторона «блинчика» — это отрезок между серединами соседних сторон, то есть гипотенуза прямоугольного треугольника с катетами S/2. Её длина равна S/√2, или примерно 0,71 · S. Значит, «блинчик» из листа 15\u00a0см — квадрат со стороной около 10,6\u00a0см.\n\nДальше стороны «блинчика» сгибают к центру. Каждая такая складка отстоит от стороны на четверть «блинчика», и по этим складкам стенки встают вертикально. Стенка выходит высотой в четверть стороны «блинчика», а между двумя противоположными стенками остаётся дно шириной в половину стороны. Если сторону листа обозначить S, получается:\n\n- дно масу равно S / (2√2), то есть примерно 0,354 · S;\n- высота масу равна S / (4√2), то есть примерно 0,177 · S, половине дна.\n\nИз листа 15\u00a0см выходит коробка с дном 5,3\u00a0см и высотой 2,65\u00a0см. Это и есть [[origami.box-size-formula|формула размера масу]] в прямую сторону: от листа к коробке.',
      'Let’s start with the blintz. When a corner of the square is folded to the centre, the fold line passes through the midpoints of two neighbouring sides of the sheet. The new side of the blintz is the segment between those midpoints, that is, the hypotenuse of a right triangle with legs S/2. Its length is S/√2, about 0.71 · S. So the blintz of a 15 cm sheet is a square of side about 10.6 cm.\n\nNext, the sides of the blintz are folded to the centre. Each such crease lies a quarter of the blintz away from the side, and the walls stand up along these creases. A wall comes out a quarter of the blintz side high, and between two opposite walls a floor half the side wide is left. Writing S for the side of the sheet:\n\n- the floor of the masu is S / (2√2), about 0.354 · S;\n- the height of the masu is S / (4√2), about 0.177 · S, exactly half the floor.\n\nA 15 cm sheet gives a box with a 5.3 cm floor and a height of 2.65 cm. This is the [[origami.box-size-formula|masu size formula]] in the forward direction, from the sheet to the box.',
    ),
    quiz('quiz-15', 'origami.q.box-15'),
    text(
      'inverse',
      'Для кольца нужна обратная задача: дно и высота известны, а лист нужно найти. Посмотрите на «блинчик» в разрезе. От одной его стороны до другой укладываются стенка, дно и ещё одна стенка, поэтому сторона «блинчика» равна b + 2h, где b — ширина дна, h — высота стенок. Лист больше «блинчика» в √2 раз, и получается\n\nS = √2 · (b + 2h).\n\nДля кольца b = 5\u00a0см и h = 2,5\u00a0см, так что сторона «блинчика» равна 10\u00a0см, а лист — 10 · 1,414 ≈ 14,1\u00a0см. Высота здесь равна половине дна, поэтому подходит обычная масу: стороны «блинчика» сгибают к центру, как в прошлом уроке. Лист для крышки берут на несколько миллиметров больше, и насколько больше, вы уже умеете подбирать на модели крышки из прошлого урока.',
      'The ring needs the inverse problem: the floor and the height are known, and the sheet has to be found. Look at the blintz in cross-section. From one of its sides to the other lie a wall, the floor and another wall, so the side of the blintz is b + 2h, where b is the width of the floor and h the height of the walls. The sheet is √2 times larger than the blintz, which gives\n\nS = √2 · (b + 2h).\n\nFor the ring, b = 5 cm and h = 2.5 cm, so the side of the blintz is 10 cm and the sheet is 10 · 1.414 ≈ 14.1 cm. Here the height is half the floor, so the ordinary masu fits: the sides of the blintz are folded to the centre as in the previous lesson. The sheet for the lid is a few millimetres larger, and you already know how to choose the amount with the lid model of the previous lesson.',
    ),
    quiz('quiz-ring', 'origami.q.box-ring'),
    text(
      'deep',
      'Формула S = √2 · (b + 2h) работает и тогда, когда высота не равна половине дна. Предположим, нужна высокая коробка для чайных пакетиков с дном 4×4\u00a0см и высотой 4\u00a0см. Сторона «блинчика» равна 4 + 2 · 4 = 12\u00a0см, лист — около 17\u00a0см. Стороны «блинчика» теперь сгибают не к центру, а к линии, которая отстоит от стороны на высоту стенки, здесь на 4\u00a0см, то есть на треть стороны «блинчика». Остальные шаги масу не меняются.\n\nВ высокой масу есть одна приятная особенность. Казалось бы, уголки «блинчика», перегнутые через более высокую стенку, не должны доставать до центра дна. Но уголок лежит в центре «блинчика», на расстоянии a/2 от его стороны, а путь через стенку до центра дна равен h + b/2. Поскольку a = b + 2h, эти два расстояния равны при любой высоте: сколько уголок тратит на подъём по стенке, столько дно уступает ему в ширину. Поэтому замок масу сходится и в высокой коробке, если складки стенок стоят на одинаковом расстоянии от всех четырёх сторон.',
      'The formula S = √2 · (b + 2h) also works when the height is not half the floor. Suppose you need a tall box for tea bags with a 4 × 4 cm floor and a height of 4 cm. The side of the blintz is 4 + 2 · 4 = 12 cm, the sheet about 17 cm. The sides of the blintz are now folded not to the centre but to a line one wall height away from the side, here 4 cm, a third of the blintz side. The other steps of the masu do not change.\n\nThe tall masu has one pleasant property. You might expect the corners of the blintz, folded over a higher wall, to fall short of the floor centre. But a corner lies at the centre of the blintz, a/2 from its side, and its path over the wall to the floor centre is h + b/2. Since a = b + 2h, the two distances are equal for any height: whatever the corner spends climbing the wall, the floor gives back in width. That is why the masu lock closes in a tall box too, as long as the wall creases are equally far from all four sides.',
    ),
    player('player-deep', 'origami.model.masu-deep'),
    quiz('quiz-deep', 'origami.q.box-deep', 'origami.q.box-tips'),
    callout(
      'summary',
      'note',
      'Сторона «блинчика» в √2 раз меньше стороны листа, а стенки и дно делят её на h + b + h. Отсюда лист для масу с дном b и высотой h равен √2 · (b + 2h), а обычная масу из листа S имеет дно S / (2√2) и высоту вдвое меньше. Для коробки 5×5×2,5\u00a0см нужен квадрат около 14,1\u00a0см, для крышки к ней — на несколько миллиметров больше.',
      'The side of the blintz is √2 times smaller than the side of the sheet, and the walls and the floor divide it into h + b + h. So the sheet for a masu with floor b and height h is √2 · (b + 2h), and an ordinary masu from a sheet S has a floor of S / (2√2) and half that height. A 5 × 5 × 2.5 cm box needs a square of about 14.1 cm, and its lid a few millimetres more.',
      undefined,
      'review',
    ),
  ],
};
