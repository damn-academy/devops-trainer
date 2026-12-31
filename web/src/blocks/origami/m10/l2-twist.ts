// Module 10, lesson 2 «Поворот» (plan §7, module 10, item 2): the square
// twist, a geometric pattern whose pioneer was Shuzo Fujimoto; living model
// fold.sim with a regenerated twist pattern and an angle slider (R-P8-6).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, NB, howto, mcq, match, options, quiz, text, widget } from './kit';
import { M10S, src } from './sources';

export const TWIST_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m10-twist-why-turns',
    bi(
      'Четыре ступеньки сложены вокруг квадрата в центре листа. Почему квадрат при этом поворачивается, а не остаётся на месте?',
      'Four pleats are folded round a square at the centre of the sheet. Why does the square turn instead of staying put?',
    ),
    options(
      [
        bi('Ступеньки отходят от его сторон наискосок, и каждая, ложась, тянет свою сторону вбок.', 'The pleats leave its sides at a slant, and each one, as it lies down, pulls its side sideways.'),
        bi('Наклонная ступенька сдвигает бумагу не только к центру, но и вдоль стороны квадрата, а четыре таких сдвига по кругу дают поворот.', 'A slanted pleat moves the paper not only towards the centre but also along the side of the square, and four such shifts round the circle add up to a turn.'),
      ],
      [
        bi('Квадрат поворачивают рукой, а ступеньки только удерживают его в новом положении.', 'The square is turned by hand, and the pleats only hold it in its new place.'),
        bi('Поворот получается сам, когда складывают все ступеньки сразу: рука лишь помогает слоям лечь, а направление и угол задают складки.', 'The turn comes by itself when all the pleats are folded at once: the hand only helps the layers settle, while the creases fix the direction and the angle.'),
      ],
      [
        bi('Ступеньки перпендикулярны сторонам квадрата и толкают их к центру, отчего квадрат проворачивается.', 'The pleats are perpendicular to the sides of the square and push them towards the centre, which makes the square turn.'),
        bi('Перпендикулярные ступеньки толкают стороны прямо к центру и не сдвигают бумагу вдоль сторон, поэтому поворачиваться квадрату не с чего.', 'Perpendicular pleats push the sides straight at the centre and do not move the paper along the sides, so the square has no reason to turn.'),
      ],
    ),
    ['origami.twist-fold'],
    bi(
      'Поворот задаёт наклон ступенек к сторонам центрального многоугольника. Чем сильнее наклон, тем на больший угол поворачивается центр: он поворачивается на удвоенный угол между ступенькой и перпендикуляром к стороне.',
      'The turn comes from the slant of the pleats against the sides of the centre polygon. The stronger the slant, the larger the turn of the centre: it turns by twice the angle between a pleat and the perpendicular to the side.',
    ),
  ),
  mcq(
    'origami.q.m10-twist-angle',
    bi(
      'В классическом квадратном повороте на сетке ступеньки отходят от сторон центрального квадрата под углом 45° к перпендикуляру. На какой угол повернётся центральный квадрат относительно внешнего листа?',
      'In the classic square twist on a grid, the pleats leave the sides of the centre square at 45° to the perpendicular. By what angle does the centre square turn relative to the outer sheet?',
    ),
    options(
      [bi('На 90°, то есть на четверть оборота.', 'By 90°, a quarter turn.'), bi('Центр поворачивается на удвоенный угол наклона ступенек, 2 × 45° = 90°, и ромб снова ложится ромбом.', 'The centre turns by twice the slant of the pleats, 2 × 45° = 90°, and the diamond lies as a diamond again.')],
      [bi('На 45°.', 'By 45°.'), bi('45° — это наклон ступенек, а поворот центра вдвое больше.', '45° is the slant of the pleats, and the turn of the centre is twice as large.')],
      [bi('На 180°.', 'By 180°.'), bi('Полоборота дал бы наклон в 90°, но тогда ступеньки шли бы вдоль сторон квадрата и не сложились бы.', 'Half a turn would need a 90° slant, but then the pleats would run along the sides of the square and could not fold.')],
    ),
    ['origami.square-twist'],
    bi(
      'Из-за поворота на четверть оборота сложенный классический поворот выглядит почти так же, как начерченный: ромб в центре остаётся ромбом, но его вершины смотрят на соседние стороны листа.',
      'Because of the quarter turn, the folded classic twist looks almost like the drawn one: the diamond at the centre stays a diamond, but its corners now point at the neighbouring sides of the sheet.',
    ),
  ),
  match(
    'origami.q.m10-twist-parts',
    bi('Сопоставьте часть квадратного поворота с тем, что она делает при складывании', 'Match each part of a square twist with what it does during folding'),
    [
      [bi('стороны центрального квадрата', 'the sides of the centre square'), bi('складываются все четыре одинаково и окаймляют поворачивающийся центр', 'all four fold the same way and frame the turning centre')],
      [bi('пара параллельных складок у каждой стороны', 'the pair of parallel creases at each side'), bi('образует ступеньку: одна складка — гора, другая — долина', 'makes a pleat: one crease a mountain, the other a valley')],
      [bi('наклон ступенек к сторонам квадрата', 'the slant of the pleats against the sides of the square'), bi('задаёт, на какой угол повернётся центр', 'sets how far the centre turns')],
      [bi('внешний лист', 'the outer sheet'), bi('становится меньше, потому что ступеньки забирают его ширину', 'gets smaller, because the pleats take up its width')],
    ],
    ['origami.square-twist', 'origami.pleat'],
    bi(
      'Квадратный поворот состоит из центрального квадрата, четырёх ступенек и внешнего листа. Ступеньки работают как в пятом модуле, но наклонены к сторонам квадрата, и этот наклон превращает четыре отдельные ступеньки в поворот.',
      'A square twist consists of the centre square, four pleats and the outer sheet. The pleats work as in module 5, but they are slanted against the sides of the square, and that slant turns four separate pleats into a twist.',
    ),
  ),
  mcq(
    'origami.q.m10-twist-shrink',
    bi(
      'Квадратный поворот сложили на сетке 8×8 из квадрата со стороной 24' + NB + 'см. Какой стороны окажется сложенный лист?',
      'A square twist has been folded on an 8×8 grid from a square with a 24' + NB + 'cm side. What side will the folded sheet have?',
    ),
    options(
      [bi('18' + NB + 'см.', '18' + NB + 'cm.'), bi('Лист сокращается до трёх четвертей стороны: две ступеньки шириной в клетку забирают по две клетки из восьми с каждой стороны.', 'The sheet shrinks to three quarters of its side: two pleats one cell wide take two of the eight cells on each side.')],
      [bi('24' + NB + 'см, лист не меняется.', '24' + NB + 'cm; the sheet does not change.'), bi('Каждая ступенька прячет под собой полосу бумаги, поэтому лист обязательно уменьшается.', 'Every pleat hides a strip of paper underneath, so the sheet must get smaller.')],
      [bi('12' + NB + 'см.', '12' + NB + 'cm.'), bi('Половина стороны получается у сетки из четырёх поворотов, где ступенек на каждой линии вдвое больше.', 'Half the side is what a grid of four twists gives, where every line carries twice as many pleats.')],
    ),
    ['origami.square-twist', 'origami.grid'],
    bi(
      'Ступенька шириной в одну клетку прячет две клетки бумаги. Через каждую сторону классического поворота проходят две ступеньки, поэтому из восьми клеток остаётся шесть, то есть три четверти.',
      'A pleat one cell wide hides two cells of paper. Two pleats cross every side of the classic twist, so six of the eight cells remain, which is three quarters.',
    ),
  ),
];

export const twistLesson: Lesson = {
  id: 'origami.twist',
  block: BLOCK,
  title: bi('Поворот', 'The twist'),
  summary: bi(
    'Четыре ступеньки вокруг квадрата в центре листа заставляют его повернуться. Урок объясняет, откуда берётся поворот, на какой угол поворачивается центр и при каких наклонах ступеньки складываются, а живая модель даёт подвигать этот наклон и посмотреть, как складывается лист.',
    'Four pleats round a square at the centre of the sheet make it turn. The lesson explains where the turn comes from, how far the centre turns and which slants of the pleats fold at all, and a living model lets you move that slant and watch the sheet fold.',
  ),
  introduces: ['origami.twist-fold', 'origami.square-twist', 'origami.tessellation'],
  uses: ['origami.grid', 'origami.pleat', 'origami.collapse', 'origami.precrease', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 35,
  sources: src([M10S.origami, M10S.huffmanTess, M10S.langTwists]),
  sections: [
    text(
      'hook',
      'hook',
      'Возьмите сложенную сетку 8×8 и найдите в её середине квадрат из четырёх клеток. Если провести внутри него четыре короткие складки, соединяющие середины его сторон, получится ромб, а от каждого угла ромба пустить по сетке две складки к краям листа, то лист можно сложить так, что ромб в центре провернётся, а вокруг него вертушкой лягут четыре ступеньки. Этот приём складывают на любой бумаге за полчаса, и с него начинаются почти все узоры из складок, которые после складывания ложатся плоско.\n\nВ этом уроке вы разберёте, почему центр поворачивается, на какой угол и при каких наклонах ступенек лист складывается. На живой модели вы сами будете менять наклон и смотреть, как бумага отвечает, а в практическом уроке модуля сложите квадратный поворот на бумаге.',
      'Take a folded 8×8 grid and find the square of four cells at its centre. Draw four short creases inside it joining the midpoints of its sides, and you get a diamond; send two creases from each corner of the diamond along the grid to the edges, and the sheet can be folded so that the diamond at the centre turns while four pleats lie round it like a pinwheel. This move folds on any paper in half an hour, and almost every fold pattern that lies flat once folded starts with it.\n\nIn this lesson you will work out why the centre turns, by what angle, and at which slants of the pleats the sheet folds at all. On a living model you will change the slant yourself and watch how the paper responds, and in the practice lesson of the module you will fold a square twist on paper.',
    ),
    text(
      'pleats',
      'explain',
      'Вспомните ступеньку из пятого модуля: две параллельные складки, гора и долина, прячут под собой полосу бумаги, и лист становится короче на её ширину. Если сложить ступеньку поперёк листа, она только укорачивает его. Теперь представьте четыре ступеньки, каждая из которых начинается у своей стороны квадрата в середине листа. Если бы они отходили от сторон под прямым углом, каждая ступенька толкала бы свою сторону прямо к центру, и квадрату было бы не с чего поворачиваться.\n\nПоэтому ступеньки пускают наискосок: каждая отходит от своей стороны квадрата под углом, и все четыре наклонены в одну сторону, как лопасти вертушки. Когда все складки складывают одновременно, как при складывании по заготовленным складкам в пятом модуле, каждая ступенька, ложась, сдвигает бумагу не только к центру, но и вдоль стороны квадрата. Четыре таких сдвига по кругу поворачивают центральный квадрат относительно внешнего листа. Такой приём называют [[origami.twist-fold|поворотом]]: многоугольник в центре поворачивается, а вокруг него ложатся ступеньки, по одной от каждой стороны.\n\nЕсли в центре квадрат, это [[origami.square-twist|квадратный поворот]]. В классическом квадратном повороте на сетке квадрат стоит на углу, как ромб, его стороны идут по диагоналям клеток, а ступеньки по линиям сетки, так что каждая ступенька отходит от стороны под углом 45° к перпендикуляру. Центр поворачивается на удвоенный угол наклона, то есть на 90°, и после складывания ромб снова лежит ромбом, только его вершины смотрят на соседние стороны листа.',
      'Recall the pleat from module 5: two parallel creases, a mountain and a valley, hide a strip of paper underneath, and the sheet gets shorter by its width. A pleat folded across the sheet only shortens it. Now imagine four pleats, each starting at its own side of a square in the middle of the sheet. If they left the sides at right angles, each pleat would push its side straight at the centre, and the square would have no reason to turn.\n\nSo the pleats are sent off at a slant: each leaves its side of the square at an angle, and all four lean the same way, like the blades of a pinwheel. When all the creases are folded at once, as in collapsing along prepared creases in module 5, each pleat, as it lies down, moves the paper not only towards the centre but also along the side of the square. Four such shifts round the circle turn the centre square relative to the outer sheet. This move is called a [[origami.twist-fold|twist fold]]: the polygon at the centre turns, and pleats lie round it, one from each side.\n\nWith a square at the centre it is a [[origami.square-twist|square twist]]. In the classic square twist on a grid the square stands on a corner like a diamond, its sides run along the diagonals of the cells and the pleats along the grid lines, so every pleat leaves its side at 45° to the perpendicular. The centre turns by twice the slant, that is by 90°, and after folding the diamond lies as a diamond again, only its corners now point at the neighbouring sides of the sheet.',
    ),
    text(
      'history',
      'explain',
      'Поворот — геометрический узор: его складки задаёт сама геометрия, а не автор, поэтому его складывают и публикуют все. Если повторять повороты по сетке и соединять соседние общими ступеньками, получается мозаика из складок, покрывающая весь лист; такие узоры называют [[origami.tessellation|тесселяциями]]. Первым систематически исследовать тесселяции из поворотов начал в 1960-х годах японский школьный учитель математики Сюдзо Фудзимото, и он придумал десятки таких узоров. Историк оригами Дэвид Листер называл его родоначальником оригами-тесселяций, а свою книгу Twist Origami («Оригами из поворотов») Фудзимото в 1976 году издал сам; это была первая книга о тесселяциях. Самый полный современный справочник по математике поворотов и тесселяций — книга Роберта Ланга Twists, Tilings, and Tessellations («Повороты, разбиения и тесселяции»).',
      'The twist is a geometric pattern: geometry fixes its creases, not an author, so everyone folds and publishes it. Twists repeated along a grid, with neighbours joined by shared pleats, make a mosaic of folds that covers the whole sheet; such patterns are called [[origami.tessellation|tessellations]]. The first to explore twist fold tessellations systematically, in the 1960s, was Shuzo Fujimoto, a Japanese schoolteacher of mathematics, who devised dozens of such patterns. The origami historian David Lister considered him the originator of origami tessellations, and Fujimoto self-published his book Twist Origami in 1976; it was the first book on tessellations. The most complete modern reference on the mathematics of twists and tessellations is Robert Lang’s book Twists, Tilings, and Tessellations.',
    ),
    text(
      'look-intro',
      'look',
      'Живая модель ниже показывает лист с квадратным поворотом в центре и складывает его так, как складывалась бы настоящая бумага. Посередине листа виден центральный квадрат, от каждого его угла идут две складки к краям листа, горы нарисованы одним цветом, долины другим, а легенда под листом говорит каким. Под листом есть ползунок угла, под которым ступеньки отходят от сторон квадрата: когда вы его двигаете, модель заново чертит все складки и пробует сложить лист с новым наклоном.\n\nСмотрите на две вещи: насколько повернулся центральный квадрат относительно краёв листа и сложился ли лист целиком. Если при каком-то наклоне лист не складывается, модель об этом скажет.',
      'The living model below shows a sheet with a square twist at its centre and folds it the way real paper would fold. The centre square sits in the middle of the sheet, two creases run from each of its corners to the edges, mountains are drawn in one colour and valleys in another, and the legend under the sheet says which. Under the sheet there is a slider for the angle at which the pleats leave the sides of the square: as you move it, the model redraws all the creases and tries to fold the sheet with the new slant.\n\nWatch two things: how far the centre square has turned relative to the edges of the sheet, and whether the sheet has folded as a whole. If the sheet does not fold at some slant, the model says so.',
    ),
    howto(
      'howto',
      'Сначала оставьте наклон 45°, с которым модель открывается, и посмотрите, как складывается классический поворот: центр поворачивается на четверть оборота. Потом медленно уменьшайте угол к нулю и следите, как уменьшается поворот центра, а затем увеличивайте его почти до 90° и следите, как ступеньки ложатся всё ближе к сторонам квадрата. Доведите ползунок до самых краёв и посмотрите, что остаётся от поворота, а потом проверьте наклон около 63°: это наклонный поворот, который тоже ложится на сетку.',
      'First keep the 45° slant the model opens with and watch the classic twist fold: the centre turns a quarter turn. Then slowly reduce the angle towards zero and watch the turn of the centre shrink, and then raise it almost to 90° and watch the pleats lie ever closer to the sides of the square. Push the slider to its very ends and see what is left of the twist, then try a slant of about 63°: that is the steep twist, which also fits a grid.',
    ),
    widget('twist-sim', 'look', 'fold.sim', { twist: { sides: 4, angle: 45 }, slider: 'angle' }),
    text(
      'look-after',
      'explain',
      'Поворот складывается при наклонах между нулём и прямым углом, а на самих краях его нет. При нулевом наклоне ступеньки перпендикулярны сторонам и центр не поворачивается вовсе, а при прямом угле ступенька идёт вдоль стороны квадрата и сливается с ней. Чем больше наклон, тем сильнее поворачивается центр: при 45° на 90°, а при наклоне около 63,4°, тангенс которого равен двум, примерно на 126,9°. Почему складываются такие узоры и как это проверить, не складывая бумагу, объяснит модуль о плоской складываемости, а пока достаточно наблюдения.\n\nНа сетке удобны только те наклоны, при которых все углы центрального квадрата попадают в точки пересечения линий. Наклон 45° даёт классический поворот, а наклон с тангенсом два даёт наклонный поворот, для которого нужна сетка 16×16. Оба поворота есть в каталоге, и классический вы сложите в практическом уроке модуля.',
      'The twist folds at slants between zero and a right angle, and at the limits themselves there is none. At zero slant the pleats are perpendicular to the sides and the centre does not turn at all, and at a right angle a pleat runs along the side of the square and merges with it. The bigger the slant, the more the centre turns: by 90° at 45°, and by about 126.9° at a slant of about 63.4°, whose tangent is two. Why exactly such patterns fold, and how to check it without folding paper, is explained in the module on flat foldability; for now the observation is enough.\n\nOn a grid only the slants that put every corner of the centre square on a crossing of grid lines are convenient. A 45° slant gives the classic twist, and the slant whose tangent is two gives the steep twist, which needs a 16×16 grid. Both twists are in the catalogue, and you will fold the classic one in the practice lesson of the module.',
    ),
    quiz('quiz', TWIST_QUIZ),
    text(
      'exit',
      'exit',
      'Один поворот — это плитка. Следующий урок кладёт такие плитки рядом и показывает, почему соседние повороты закручиваются в разные стороны и как узор из них продолжается по всей сетке.',
      'One twist is a tile. The next lesson lays such tiles side by side and shows why neighbouring twists turn opposite ways and how a pattern of them continues across the whole grid.',
    ),
  ],
};
