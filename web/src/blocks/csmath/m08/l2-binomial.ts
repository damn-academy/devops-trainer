// Lessons «Бином Ньютона и треугольник Паскаля» and «Шары и перегородки» of
// module 8. The Galton board counts paths only: the course reaches
// probability in module 11, so nothing here speaks of chance.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, options, quiz, task, text } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';

export const BINOMIAL: Lesson = {
  id: 'csmath.binomial',
  block: 'csmath',
  title: bi('Бином Ньютона и треугольник Паскаля', 'The binomial theorem and Pascal’s triangle'),
  summary: bi(
    'Вы смотрите, как на доске с гвоздями число путей к каждому гвоздю складывается из двух чисел над ним, и узнаёте в этих числах C(n, k). Затем вы раскрываете (a + b)ⁿ, выбирая из каждой скобки одно слагаемое, и находите коэффициенты без раскрытия скобок.',
    'You watch the number of paths to each nail of a board add up from the two numbers above it and recognise C(n, k) in those numbers. Then you expand (a + b)ⁿ by choosing one term from each bracket and find coefficients without multiplying the brackets out.',
  ),
  introduces: ['csmath.pascal-triangle', 'csmath.binomial-theorem'],
  uses: ['csmath.binomial-coefficient', 'csmath.product-rule', 'csmath.sum-rule', 'csmath.power-set'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.levin, CO.pascalTraite, CO.yangHui, CO.jiaXian, CO.galton),
  sections: [
    text(
      'hook',
      'Шарик падает сквозь ряды гвоздей и на каждом гвозде отскакивает влево или вправо. Сколько разных путей ведёт к каждому гвоздю? Модель ниже пишет это число прямо на гвоздях.',
      'A ball falls through rows of nails and bounces left or right on every nail. How many different paths lead to each nail? The model below writes that number right on the nails.',
      'hook',
    ),
    model(
      'galton',
      'csmath.m08.galton',
      bi(
        'Модель сама записывает на каждом гвозде число путей к нему, ряд за рядом, а потом рисует все пути к ячейке 1 внизу. Потом сдвиньте отмеченную ручку «Рядов гвоздей» на 5: модель спросит, какие числа появятся в новом ряду. Ручка «Ячейка внизу» выбирает, пути к какой ячейке нарисовать.',
        'The model writes on every nail the number of paths to it, row by row, and then draws every path to cell 1 at the bottom. Then move the marked Rows of nails knob to 5: the model asks which numbers will appear in the new row. The Cell at the bottom knob chooses which cell’s paths to draw.',
      ),
    ),
    text(
      'what',
      'В гвоздь можно попасть только с двух гвоздей над ним, поэтому число путей к нему — сумма двух чисел над ним, а по краям всегда 1. Таблицу, построенную по этому правилу, называют **[[csmath.pascal-triangle|треугольником Паскаля]]**. Ряды и места в ряду удобно нумеровать с нуля.\n\nПочему в треугольнике стоят числа C(n, k)? Путь до места k ряда n — это n поворотов, из которых ровно k вправо. Путь целиком определяется тем, какие k поворотов из n сделаны вправо, поэтому путей столько, сколько способов выбрать k поворотов из n, то есть C(n, k). Значит, правило «сумма двух над ним» — это равенство C(n, k) = C(n − 1, k − 1) + C(n − 1, k). Его докажем в уроке «Доказательства подсчётом», а пока проверьте на ряде 1, 4, 6, 4, 1: 4 + 6 = 10 = C(5, 2).',
      'A nail can be reached only from the two nails above it, so the number of paths to it is the sum of the two numbers above it, and the edges always hold 1. The table built by this rule is called **[[csmath.pascal-triangle|Pascal’s triangle]]**. Rows and places in a row are conveniently numbered from zero.\n\nWhy does the triangle hold the numbers C(n, k)? A path to place k of row n is n turns, exactly k of them to the right. The path is fixed by which k of the n turns go right, so there are as many paths as ways to choose k turns out of n, that is C(n, k). So the rule “the sum of the two above” is the equality C(n, k) = C(n − 1, k − 1) + C(n − 1, k). We prove it in the lesson “Proofs by counting”; for now check it on the row 1, 4, 6, 4, 1: 4 + 6 = 10 = C(5, 2).',
    ),
    text(
      'theorem',
      'Те же числа появляются при раскрытии скобок. (a + b)³ — это произведение трёх скобок (a + b)(a + b)(a + b). Раскрыть его — значит из каждой скобки взять a или b и перемножить, а затем сложить все 2³ = 8 таких произведений. Слагаемое a·b² получается, когда b взято из двух скобок, а a — из оставшейся; выбрать две скобки для b можно C(3, 2) = 3 способами. Поэтому\n\n(a + b)³ = a³ + 3a²b + 3ab² + b³,\n\nи коэффициенты 1, 3, 3, 1 — третий ряд треугольника. В общем виде это **[[csmath.binomial-theorem|бином Ньютона]]**:\n\n(a + b)ⁿ = C(n, 0)·aⁿ + C(n, 1)·aⁿ⁻¹b + … + C(n, k)·aⁿ⁻ᵏbᵏ + … + C(n, n)·bⁿ.\n\nКоэффициент при aⁿ⁻ᵏbᵏ — число способов выбрать k скобок, из которых берётся b.',
      'The same numbers appear when brackets are multiplied out. (a + b)³ is the product of three brackets (a + b)(a + b)(a + b). Multiplying it out means taking a or b from each bracket, multiplying them, and adding up all 2³ = 8 such products. The term a·b² arises when b is taken from two brackets and a from the remaining one; the two brackets for b can be chosen in C(3, 2) = 3 ways. So\n\n(a + b)³ = a³ + 3a²b + 3ab² + b³,\n\nand the coefficients 1, 3, 3, 1 are row three of the triangle. In general this is the **[[csmath.binomial-theorem|binomial theorem]]**:\n\n(a + b)ⁿ = C(n, 0)·aⁿ + C(n, 1)·aⁿ⁻¹b + … + C(n, k)·aⁿ⁻ᵏbᵏ + … + C(n, n)·bⁿ.\n\nThe coefficient of aⁿ⁻ᵏbᵏ is the number of ways to choose the k brackets that b is taken from.',
    ),
    text(
      'example',
      'Найдём коэффициент при x² в (x + 2)⁵. Слагаемое с x² получается, когда x взят из двух скобок, а 2 — из остальных трёх. Выбрать две скобки для x можно C(5, 2) = 10 способами, и каждое такое слагаемое равно x²·2³ = 8x². Поэтому коэффициент\n\nC(5, 2)·2³ = 10·8 = 80.\n\nПроверка через SymPy: `expand((x + 2)**5)` даёт x⁵ + 10x⁴ + 40x³ + 80x² + 80x + 32.',
      'Let us find the coefficient of x² in (x + 2)⁵. A term with x² arises when x is taken from two brackets and 2 from the other three. The two brackets for x can be chosen in C(5, 2) = 10 ways, and each such term equals x²·2³ = 8x². So the coefficient is\n\nC(5, 2)·2³ = 10·8 = 80.\n\nA check with SymPy: `expand((x + 2)**5)` gives x⁵ + 10x⁴ + 40x³ + 80x² + 80x + 32.',
    ),
    check('tries', [
      math('csmath.binomial.s0', bi('Чему равен коэффициент при a²b³ в (a + b)⁵?', 'What is the coefficient of a²b³ in (a + b)⁵?'), { type: 'number', value: '10', exact: true, mistakes: [{ id: 'five', answer: '5', why: bi('5 — это C(5, 1), число способов выбрать одну скобку. Для b³ нужно выбрать три скобки из пяти: C(5, 3) = 10.', '5 is C(5, 1), the number of ways to choose one bracket. For b³ three brackets out of five are chosen: C(5, 3) = 10.') }] }, { concepts: ['csmath.binomial-theorem'] }),
      mcq(
        'csmath.binomial.s1',
        bi('Какой ряд треугольника Паскаля идёт после ряда 1, 5, 10, 10, 5, 1?', 'Which row of Pascal’s triangle follows the row 1, 5, 10, 10, 5, 1?'),
        options(
          bi('1, 6, 15, 20, 15, 6, 1', '1, 6, 15, 20, 15, 6, 1'),
          [bi('1, 6, 11, 11, 6, 1', '1, 6, 11, 11, 6, 1'), bi('Новый ряд на одно число длиннее, и середина — сумма двух десяток: 10 + 10 = 20.', 'The new row is one number longer, and the middle is the sum of the two tens: 10 + 10 = 20.')],
          [bi('1, 6, 16, 20, 16, 6, 1', '1, 6, 16, 20, 16, 6, 1'), bi('5 + 10 = 15, а не 16.', '5 + 10 = 15, not 16.')],
        ),
        { concepts: ['csmath.pascal-triangle'] },
      ),
    ]),
    task({ id: 'coefficient', title: bi('Коэффициент без раскрытия скобок', 'A coefficient without multiplying out'), prompt: bi('Найдите коэффициент при x{kUp} в (x + {c}){nUp}.', 'Find the coefficient of x{kUp} in (x + {c}){nUp}.'), gen: G.coefficient }),
    ...history(
      'history',
      bi('Чей треугольник', 'Whose triangle'),
      bi('Треугольник называют именем Паскаля, но в Китае его знали за шесть веков до него: Ян Хуэй привёл его в книге 1261 года и сослался на Цзя Сяня.', 'The triangle bears Pascal’s name, but it was known in China six centuries before him: Yang Hui gave it in a book of 1261 and credited Jia Xian.'),
      bi(
        'Блез Паскаль написал «Трактат об арифметическом треугольнике», который напечатали в Париже в 1665 году, уже после смерти автора: отпечатанные листы нашли среди его бумаг. Паскаль построил таблицу по правилу «сумма двух соседних» и вывел из неё множество свойств, поэтому в Европе треугольник стали называть его именем. Но сама таблица гораздо старше. Китайский математик Ян Хуэй в 1261 году закончил «Подробный разбор девяти глав» и привёл в ней треугольник до шестого ряда, сказав, что взял его из трактата Цзя Сяня, жившего примерно в 1010–1070 годах. Трактат Цзя Сяня не сохранился, и о его таблице биномиальных коэффициентов мы знаем по книге Ян Хуэя. Правило построения у Цзя Сяня то же: число получается сложением двух чисел над ним.\n\nДоску с гвоздями описал в 1889 году английский учёный Фрэнсис Галтон в книге «Natural Inheritance»: дробь сыплется через ряды булавок, расставленных в шахматном порядке, на каждой булавке отскакивает вправо или влево и собирается в ячейках внизу.',
        'Blaise Pascal wrote the Treatise on the Arithmetical Triangle, printed in Paris in 1665, after the author’s death: the printed sheets were found among his papers. Pascal built the table by the rule “the sum of two neighbours” and derived many properties from it, so in Europe the triangle came to bear his name. But the table itself is much older. The Chinese mathematician Yang Hui finished the Detailed Analysis of the Nine Chapters in 1261 and gave the triangle up to the sixth row in it, saying he had taken it from the treatise of Jia Xian, who lived about 1010–1070. Jia Xian’s treatise is lost, and we know of his table of binomial coefficients from Yang Hui’s book. Jia Xian’s rule of construction is the same: a number is obtained by adding the two numbers above it.\n\nThe board with nails was described in 1889 by the English scientist Francis Galton in the book Natural Inheritance: shot pours through rows of pins set in a staggered pattern, bounces right or left on every pin and collects in the cells at the bottom.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.binomial.exit',
        bi('Чему равна сумма чисел ряда n треугольника Паскаля и почему?', 'What is the sum of the numbers of row n of Pascal’s triangle, and why?'),
        options(
          [bi('2ⁿ: это число всех путей через n рядов', '2ⁿ: it is the number of all paths through n rows'), bi('На каждом из n гвоздей пути шарик выбирает одно из двух направлений, и по правилу произведения путей 2ⁿ; ряд делит их по месту, куда они приходят.', 'On each of the n nails of a path the ball picks one of two directions, and by the product rule there are 2ⁿ paths; the row splits them by where they arrive.')],
          [bi('n + 1: в ряду столько чисел', 'n + 1: the row holds that many numbers'), bi('В ряду n + 1 число, но спрашивают об их сумме.', 'The row holds n + 1 numbers, but the question is about their sum.')],
          [bi('n!: столько перестановок поворотов', 'n!: that many permutations of the turns'), bi('Повороты бывают только двух видов, поэтому их порядок считают через выбор мест, а не через n!.', 'Turns are of only two kinds, so their orders are counted by choosing places, not by n!.')],
        ),
        { concepts: ['csmath.pascal-triangle'] },
      ),
    ]),
  ],
};

export const BALLS: Lesson = {
  id: 'csmath.balls-bars',
  block: 'csmath',
  title: bi('Шары и перегородки', 'Stars and bars'),
  summary: bi(
    'Вы двигаете перегородки между одинаковыми шарами и видите, что каждая расстановка — одно распределение шаров по коробкам. Затем вы считаете такие распределения одной формулой, решаете задачи с нижними границами и узнаёте, когда метод неприменим.',
    'You move bars between identical balls and see that every arrangement is one distribution of the balls over boxes. Then you count such distributions with one formula, solve problems with lower bounds and learn when the method does not apply.',
  ),
  introduces: ['csmath.stars-and-bars'],
  uses: ['csmath.binomial-coefficient', 'csmath.product-rule', 'csmath.permutation'],
  tier: 'core',
  minutes: 30,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'hook',
      'Пять одинаковых заданий нужно распределить между тремя рабочими машинами, и машина может остаться без заданий. Задания одинаковые, поэтому важно только, сколько их у каждой машины. Сколько всего распределений? В модели задания — шары, а машины — коробки.',
      'Five identical jobs must be distributed among three worker machines, and a machine may get no jobs. The jobs are identical, so all that matters is how many each machine gets. How many distributions are there? In the model the jobs are balls and the machines are boxes.',
      'hook',
    ),
    model(
      'stars',
      'csmath.m08.stars',
      bi(
        'Модель сама выкладывает пять шаров, ставит две перегородки и показывает все 21 расстановку. Нажмите отмеченную кнопку «Перегородку 1 вправо» и посмотрите, как меняется число шаров в коробках. Потом поставьте ручку «Коробок k» на 4: модель спросит, сколько станет способов.',
        'The model lays out five balls, places two bars and shows all 21 arrangements. Press the marked Bar 1 to the right button and see how the numbers of balls in the boxes change. Then set the Boxes k knob to 4: the model asks how many ways there will be.',
      ),
    ),
    text(
      'what',
      'Распределение n одинаковых шаров по k коробкам записывается рядом из n шаров и k − 1 перегородок: шары до первой перегородки идут в первую коробку, между первой и второй — во вторую, и так далее. Две перегородки рядом означают пустую коробку. Каждому распределению соответствует ровно один такой ряд, и каждому ряду — одно распределение. Ряд занимает n + k − 1 мест и определяется тем, на каких k − 1 из них стоят перегородки. Отсюда метод **[[csmath.stars-and-bars|шаров и перегородок]]**: распределений\n\nC(n + k − 1, k − 1).\n\nДля пяти заданий и трёх машин это C(7, 2) = 21, как и показала модель. То же число считает решения уравнения x₁ + x₂ + x₃ = 5 в целых неотрицательных числах: xᵢ — число шаров в коробке i.\n\nМетод работает, только когда шары одинаковые, а коробки разные. Если задания разные, каждое выбирает машину отдельно, и по правилу произведения распределений 3⁵ = 243.',
      'A distribution of n identical balls over k boxes is written as a row of n balls and k − 1 bars: the balls before the first bar go into the first box, those between the first and second bars into the second, and so on. Two bars side by side mean an empty box. Every distribution matches exactly one such row, and every row one distribution. The row takes n + k − 1 places and is fixed by which k − 1 of them hold the bars. This gives the **[[csmath.stars-and-bars|stars and bars]]** method: there are\n\nC(n + k − 1, k − 1)\n\ndistributions. For five jobs and three machines that is C(7, 2) = 21, as the model showed. The same number counts the solutions of x₁ + x₂ + x₃ = 5 in non-negative integers: xᵢ is the number of balls in box i.\n\nThe method works only when the balls are identical and the boxes are different. If the jobs are different, each picks its machine separately, and by the product rule there are 3⁵ = 243 distributions.',
    ),
    text(
      'example',
      'Теперь каждая машина должна получить хотя бы одно задание, а заданий 9. Ограничение снизу снимают так: сначала дают каждой машине по одному заданию, и остаётся 9 − 3 = 6 заданий, которые раскладывают уже без ограничений. Распределений\n\nC(6 + 3 − 1, 3 − 1) = C(8, 2) = 28.\n\nТак же поступают с любыми нижними границами: если в коробке i должно быть не меньше mᵢ шаров, заранее кладут туда mᵢ, а оставшиеся n − m₁ − … − mₖ шаров раскладывают по формуле.',
      'Now every machine must get at least one job, and there are 9 jobs. A lower bound is removed like this: first give every machine one job, and 9 − 3 = 6 jobs remain, which are distributed without limits. There are\n\nC(6 + 3 − 1, 3 − 1) = C(8, 2) = 28\n\ndistributions. Any lower bounds are handled the same way: if box i must hold at least mᵢ balls, put mᵢ there in advance and distribute the remaining n − m₁ − … − mₖ balls by the formula.',
    ),
    check('tries', [
      math('csmath.balls-bars.s0', bi('Сколько решений в целых неотрицательных числах у уравнения x₁ + x₂ + x₃ + x₄ = 6?', 'How many solutions in non-negative integers does x₁ + x₂ + x₃ + x₄ = 6 have?'), { type: 'number', value: '84', exact: true, mistakes: [{ id: 'c64', answer: '15', why: bi('15 = C(6, 4). Шаров 6, перегородок 3, мест в ряду 9: C(9, 3) = 84.', '15 = C(6, 4). There are 6 balls, 3 bars and 9 places in the row: C(9, 3) = 84.') }, { id: 'c94', answer: '126', why: bi('Перегородок на одну меньше, чем переменных: 3, а не 4. C(9, 3) = 84.', 'There is one bar fewer than variables: 3, not 4. C(9, 3) = 84.') }] }, { concepts: ['csmath.stars-and-bars'] }),
    ]),
    task({ id: 'candies', title: bi('Конфеты', 'Candies'), prompt: bi('{n} одинаковых конфет раздают {k} детям, и ребёнок может остаться без конфет. Сколькими способами это можно сделать?', '{n} identical candies are given to {k} children, and a child may get none. In how many ways can this be done?'), gen: G.candies }),
    task({ id: 'candies-low', title: bi('Конфеты с нижней границей', 'Candies with a lower bound'), prompt: bi('{n} одинаковых конфет раздают {k} детям так, чтобы каждый получил не меньше {m}. Сколькими способами это можно сделать?', '{n} identical candies are given to {k} children so that each gets at least {m}. In how many ways can this be done?'), gen: G.candiesAtLeast }),
    quiz('exit', [
      mcq(
        'csmath.balls-bars.exit',
        bi('В какой задаче метод шаров и перегородок даёт верный ответ?', 'In which problem does stars and bars give the right answer?'),
        options(
          [bi('Сколько способов купить 10 пирожков четырёх видов', 'How many ways to buy 10 pastries of four kinds'), bi('Пирожки одного вида неразличимы, а виды разные: 10 шаров по 4 коробкам, C(13, 3) = 286.', 'Pastries of one kind are indistinguishable, and the kinds differ: 10 balls in 4 boxes, C(13, 3) = 286.')],
          [bi('Сколько способов раздать 10 разных книг четверым', 'How many ways to give 10 different books to four people'), bi('Книги разные, поэтому каждая выбирает человека отдельно: 4¹⁰.', 'The books differ, so each picks a person separately: 4¹⁰.')],
          [bi('Сколько способов рассадить 10 человек на 4 кресла', 'How many ways to seat 10 people on 4 chairs'), bi('Это рассадка с порядком: 10·9·8·7.', 'This is a seating with order: 10·9·8·7.')],
        ),
        { concepts: ['csmath.stars-and-bars'] },
      ),
    ]),
  ],
};
