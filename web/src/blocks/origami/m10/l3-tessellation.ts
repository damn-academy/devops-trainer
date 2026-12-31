// Module 10, lesson 3 «Как повороты складываются в мозаику» (plan §7,
// module 10, item 3): twists joined by shared pleats; virtual task fold.cp,
// a series of three «complete the corner» tasks (./cp.ts) from one twist to a
// 2×2 grid.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { TESS_SERIES } from './cp';
import { BLOCK, NB, howto, mcq, multi, options, quiz, text, widget } from './kit';
import { M10S, src } from './sources';

export const TESS_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m10-tess-mirror',
    bi(
      'В сетке квадратных поворотов два поворота стоят рядом и соединены двумя ступеньками. Как закручены эти повороты?',
      'In a grid of square twists, two twists stand side by side, joined by two pleats. How do these twists turn?',
    ),
    options(
      [
        bi('В разные стороны: правый — зеркальное отражение левого.', 'Opposite ways: the right one is the mirror image of the left one.'),
        bi('Пара ступенек, которая выходит из одного поворота, должна войти в соседний той же парой, а это получается только у зеркального соседа.', 'The pair of pleats leaving one twist must enter its neighbour as the same pair, and only a mirrored neighbour receives it that way.'),
      ],
      [
        bi('В одну сторону, иначе мозаика не была бы правильной и повторяющейся.', 'The same way, otherwise the mosaic would be neither regular nor repeating.'),
        bi('У поворота, закрученного в ту же сторону, ступенька входила бы со смещением на клетку, и линии двух поворотов разошлись бы.', 'A twist turning the same way would receive the pleat one cell off, and the lines of the two twists would part.'),
      ],
      [
        bi('Как угодно: каждый поворот складывается сам по себе.', 'Either way: each twist folds on its own.'),
        bi('Повороты в мозаике не самостоятельны: ступенька между ними общая, и её складки должны подходить обоим поворотам сразу.', 'The twists of a mosaic are not independent: the pleat between them is shared, and its creases must suit both twists at once.'),
      ],
    ),
    ['origami.tessellation', 'origami.square-twist'],
    bi(
      'Повороты сетки чередуются, как клетки шахматной доски: соседи по стороне закручены в разные стороны, соседи по диагонали — в одну.',
      'The twists of the grid alternate like the squares of a chessboard: neighbours across a side turn opposite ways, diagonal neighbours turn the same way.',
    ),
  ),
  mcq(
    'origami.q.m10-tess-shrink',
    bi(
      'Сетку из четырёх квадратных поворотов сложили из квадрата со стороной 24' + NB + 'см. Какой стороны окажется сложенная мозаика?',
      'A grid of four square twists has been folded from a square with a 24' + NB + 'cm side. What side will the folded mosaic have?',
    ),
    options(
      [bi('12' + NB + 'см, половина стороны.', '12' + NB + 'cm, half the side.'), bi('Через каждую линию проходят ступеньки двух поворотов, и они прячут половину бумаги.', 'Every line carries the pleats of two twists, and they hide half of the paper.')],
      [bi('18' + NB + 'см, как у одного поворота.', '18' + NB + 'cm, as for one twist.'), bi('Три четверти остаются у одного поворота, а у четырёх ступенек на каждой линии вдвое больше.', 'Three quarters remain for one twist, while four twists put twice as many pleats on every line.')],
      [bi('6' + NB + 'см, четверть стороны.', '6' + NB + 'cm, a quarter of the side.'), bi('Каждая ступенька прячет две клетки, а не все клетки подряд, поэтому лист не может уменьшиться вчетверо.', 'Each pleat hides two cells, not all cells in a row, so the sheet cannot shrink fourfold.')],
    ),
    ['origami.tessellation'],
    bi(
      'На сетке 8×8 каждую линию, вдоль которой стоят два поворота, пересекают четыре ступеньки шириной в клетку, и из восьми клеток остаются четыре.',
      'On an 8×8 grid, every line along which two twists stand is crossed by four pleats one cell wide, and four of the eight cells remain.',
    ),
  ),
  multi(
    'origami.q.m10-tess-what',
    bi('Что верно о тесселяции из квадратных поворотов? Отметьте все верные утверждения.', 'What is true of a tessellation of square twists? Mark every true statement.'),
    [
      {
        text: bi('Ступенька между двумя соседними поворотами принадлежит обоим.', 'The pleat between two neighbouring twists belongs to both.'),
        correct: true,
        why: bi('Пара складок выходит из одного поворота и входит в другой, поэтому одна ступенька работает на оба поворота.', 'A pair of creases leaves one twist and enters the other, so one pleat serves both twists.'),
      },
      {
        text: bi('Узор повторяется по сетке: одинаковые повороты стоят через равные промежутки.', 'The pattern repeats along the grid: identical twists stand at equal intervals.'),
        correct: true,
        why: bi('Это и делает узор мозаикой: плитка из двух зеркальных поворотов повторяется в обе стороны.', 'That is what makes the pattern a mosaic: a tile of two mirrored twists repeats in both directions.'),
      },
      {
        text: bi('Каждый поворот складывают отдельно, а потом сдвигают на место.', 'Each twist is folded separately and then moved into place.'),
        why: bi('Повороты связаны общими ступеньками, поэтому тесселяцию складывают по заготовленным складкам вся сразу или поворот за поворотом, не разглаживая уже сложенные.', 'The twists are linked by shared pleats, so the tessellation is collapsed along its prepared creases all at once or twist by twist without flattening the folded ones.'),
      },
      {
        text: bi('Сложенная мозаика больше исходного листа.', 'The folded mosaic is bigger than the original sheet.'),
        why: bi('Каждая ступенька прячет под собой полосу бумаги, поэтому сложенная тесселяция всегда меньше листа.', 'Every pleat hides a strip of paper underneath, so a folded tessellation is always smaller than the sheet.'),
      },
    ],
    ['origami.tessellation', 'origami.twist-fold'],
    bi(
      'Тесселяция — повторяющийся узор, в котором плитки связаны общими ступеньками. Поэтому её складывают как одно целое, и она всегда меньше исходного листа.',
      'A tessellation is a repeating pattern whose tiles are linked by shared pleats. That is why it is folded as one whole, and it is always smaller than the original sheet.',
    ),
  ),
];

export const tessellationLesson: Lesson = {
  id: 'origami.tessellation',
  block: BLOCK,
  title: bi('Как повороты складываются в мозаику', 'How twists add up to a mosaic'),
  summary: bi(
    'Один поворот можно сложить где угодно на листе, а несколько поворотов должны договориться друг с другом: ступенька, которая выходит из одного, входит в другой. Урок показывает, почему соседние повороты закручиваются в разные стороны, а в виртуальном задании вы сами продолжите узор от одного поворота до сетки из четырёх.',
    'One twist can be folded anywhere on the sheet, but several twists must agree with each other: a pleat that leaves one enters the next. The lesson shows why neighbouring twists turn opposite ways, and in a virtual task you will continue the pattern yourself from one twist to a grid of four.',
  ),
  introduces: [],
  uses: ['origami.tessellation', 'origami.twist-fold', 'origami.square-twist', 'origami.grid', 'origami.pleat', 'origami.collapse', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 35,
  sources: src([M10S.origami, M10S.huffmanTess, M10S.langTwists]),
  sections: [
    text(
      'hook',
      'hook',
      'Вы сложили квадратный поворот и хотите второй рядом с ним, чтобы получилась полоска, а потом и целая мозаика, которую можно положить под стекло или обернуть вокруг подарка. Но второй поворот нельзя поставить куда попало: ступеньки первого уже ушли к краям листа, и второй должен подхватить их. Если начертить его не той стороной, ступеньки разойдутся на клетку, и бумага между поворотами вздуется.\n\nВ этом уроке вы узнаете правило, по которому повороты соединяются, и проверите его в виртуальном задании: будете дочерчивать недостающие складки, сначала у одного поворота, потом у пары, потом у сетки из четырёх. К концу урока вы сможете продолжить такую мозаику на сетке любого размера.',
      'You have folded a square twist and want a second one beside it to make a strip, and then a whole mosaic to put under glass or wrap round a present. But the second twist cannot go just anywhere: the pleats of the first already run to the edges of the sheet, and the second must pick them up. Draw it the wrong way round, and the pleats will be a cell apart, and the paper between the twists will bulge.\n\nIn this lesson you will learn the rule by which twists join, and check it in a virtual task: you will draw the missing creases, first on one twist, then on a pair, then on a grid of four. By the end of the lesson you will be able to continue such a mosaic on a grid of any size.',
    ),
    text(
      'rule',
      'explain',
      'Посмотрите, что выходит из квадратного поворота на сетке. От каждого угла центрального ромба отходят две складки, долина и гора, и две такие складки соседних углов, параллельные и отстоящие на одну клетку, образуют ступеньку. Из поворота во все четыре стороны выходит по ступеньке, и каждая уходит к краю листа. Если на пути ступеньки поставить второй поворот, та же пара складок должна стать одной из его ступенек: та же долина, та же гора, на тех же двух линиях сетки.\n\nПопробуйте поставить второй поворот, закрученный в ту же сторону, что и первый. Его левая ступенька лежит на клетку ниже, чем правая ступенька первого, и складки не совпадают. Совпадут они только у зеркального отражения первого поворота, то есть у поворота, закрученного в обратную сторону. Отсюда правило: соседние повороты по стороне закручены в разные стороны, а соседи по диагонали — в одну, как клетки шахматной доски одного цвета.\n\nКогда повороты соединены так по всей сетке, получается [[origami.tessellation|тесселяция]]: узор из повторяющихся складок, который покрывает лист, как мозаика. Плитка этой мозаики состоит из двух зеркальных поворотов, и она повторяется по сетке в обе стороны. Каждая ступенька прячет под собой бумагу, поэтому мозаика из четырёх поворотов на сетке 8×8 сокращает сторону листа вдвое, а не на четверть, как один поворот.',
      'Look at what comes out of a square twist on a grid. Two creases, a valley and a mountain, leave every corner of the centre diamond, and two such creases from neighbouring corners, parallel and one cell apart, make a pleat. One pleat leaves the twist in each of the four directions, and each runs to the edge of the sheet. Put a second twist in the way of a pleat, and the same pair of creases must become one of its pleats: the same valley, the same mountain, on the same two grid lines.\n\nTry placing a second twist that turns the same way as the first. Its left pleat lies one cell lower than the right pleat of the first, and the creases do not meet. They meet only for the mirror image of the first twist, that is, for a twist that turns the opposite way. Hence the rule: neighbours across a side turn opposite ways, diagonal neighbours turn the same way, like the squares of one colour on a chessboard.\n\nWhen twists are joined like this across the whole grid, the result is a [[origami.tessellation|tessellation]]: a pattern of repeating folds that covers the sheet like a mosaic. A tile of this mosaic consists of two mirrored twists, and it repeats along the grid both ways. Every pleat hides paper underneath, so a mosaic of four twists on an 8×8 grid halves the side of the sheet instead of taking off a quarter, as one twist does.',
    ),
    text(
      'look-intro',
      'look',
      'Задание ниже показывает лист с начерченными складками так, как их видно на развёрнутой бумаге: горы одним цветом, долины другим, а у одного угла центрального квадрата складок не хватает, и этот угол отмечен. Задание идёт в три шага. Сначала у одного поворота нет правого угла. Потом рядом с готовым поворотом стоит второй, закрученный в другую сторону, и у его правого угла складок нет. Наконец, на листе сетка из четырёх поворотов, и недостаёт складок у верхнего угла правого верхнего. Каждый раз нужно провести от отмеченного угла две складки и назначить им гору или долину.',
      'The task below shows the sheet with its creases drawn as they appear on the unfolded paper: mountains in one colour, valleys in another, while one corner of a centre square lacks its creases and is marked. The task comes in three steps. First one twist lacks its right corner. Then a second twist, turning the other way, stands beside a finished one, and its right corner has no creases. Last, the sheet carries a grid of four twists, and the top corner of the upper right one lacks its creases. Each time, draw two creases from the marked corner and make them mountains or valleys.',
    ),
    howto(
      'howto',
      'Проведите складку от отмеченного угла: она прилипает к направлениям через каждые 45° и к точкам, которые уже есть на листе. Потом щёлкните по новой складке, чтобы сделать её горой или долиной. Задание проверяет, складывается ли угол, и сразу говорит, если нет; верным считается любое решение, при котором он складывается, а после верного ответа открывается объяснение и следующий шаг. Если застряли, откройте подсказку, они открываются по одной.',
      'Draw a crease from the marked corner: it snaps to directions every 45° and to points already on the sheet. Then click the new crease to make it a mountain or a valley. The task checks whether the corner folds and tells you at once if it does not; any solution that makes it fold counts, and after a right answer the explanation and the next step open. If you are stuck, open a hint; they open one at a time.',
    ),
    widget('cp-series', 'try', 'fold.cp', { tasks: TESS_SERIES, series: true }),
    text(
      'look-after',
      'explain',
      'Во всех трёх заданиях правило было одно: долина продолжает направление от центра поворота на угол, а гора отходит вбок, к соседнему углу, и вместе с его складкой образует ступеньку. Менялось только то, в какую сторону отходит гора, и это определяет, куда закручен поворот. Задание проверяло каждый угол отдельно, поэтому оно приняло бы и другие направления, при которых угол складывается сам по себе. Но мозаика держится только на тех направлениях, которые идут по линиям сетки и подхватывают ступеньки соседей: другие складки не встретились бы со складками соседних поворотов.\n\nТак же продолжают тесселяцию на настоящем листе. Перед тем как складывать, полезно начертить на сетке карандашом центральные ромбы и отметить, в какую сторону закручен каждый поворот: шахматный порядок сразу покажет ошибку. В практическом уроке модуля вы сложите сетку из четырёх поворотов, а потом и из девяти.',
      'In all three tasks the rule was the same: the valley continues the direction from the centre of the twist to the corner, and the mountain turns aside towards the neighbouring corner and makes a pleat with that corner’s crease. Only the side the mountain turns to changed, and that decides which way the twist turns. The task checked each corner on its own, so it would also accept other directions that let the corner fold by itself. But the mosaic holds only with the directions that run along the grid lines and pick up the neighbours’ pleats: other creases would not meet the creases of the neighbouring twists.\n\nA tessellation on real paper is continued the same way. Before folding, it helps to draw the centre diamonds on the grid in pencil and mark which way each twist turns: the chessboard order shows a mistake at once. In the practice lesson of the module you will fold a grid of four twists, and then one of nine.',
    ),
    quiz('quiz', TESS_QUIZ),
    text(
      'exit',
      'exit',
      'Повороты дают плоскую мозаику, которая ложится на стол. Следующий урок разбирает тесселяцию другого рода: в ней нет ни одного поворота, а весь лист складывается и раскрывается одним движением.',
      'Twists give a flat mosaic that lies on the table. The next lesson takes up a tessellation of another kind: it has no twists at all, and the whole sheet folds and opens in one motion.',
    ),
  ],
};
