// The closing lesson of module 10: the module quiz (5 items, three kinds, two
// application items) and the way to the module exam origami.exam.m10
// (./exam.ts). The items mix the lessons: the grid, the twist, the mosaic,
// the Miura fold and the two kinds of tessellation.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, NB, callout, match, mcq, options, order, text } from './kit';
import { M10S, src } from './sources';

export const FINAL_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m10-final-plan',
    bi(
      'Вы собираетесь сложить мозаику из девяти квадратных поворотов на сетке 12×12 и хотите, чтобы повороты сошлись. С чего начать?',
      'You are about to fold a mosaic of nine square twists on a 12×12 grid and want the twists to meet. Where do you start?',
    ),
    options(
      [
        bi('Разделить лист на трети способом Хаги, дальше делить пополам и складывать каждый уровень от готовых складок.', 'Divide the sheet into thirds by the Haga method, then halve, folding each level from finished creases.'),
        bi('Так каждая складка опирается на две готовые, и ошибки не копятся к дальнему краю, а без ровной сетки ступеньки соседних поворотов не совпадут.', 'This way every crease rests on two finished ones and errors do not pile up towards the far edge, and without an even grid the pleats of neighbouring twists will not meet.'),
      ],
      [
        bi('Отмерить линейкой одну клетку и откладывать каждую следующую складку от предыдущей, сверяя каждую с линейкой ещё раз.', 'Measure one cell with a ruler and lay off every next crease from the previous one, checking each against the ruler again.'),
        bi('Ошибка каждой складки перейдёт на все следующие, и последняя полоса заметно разойдётся с остальными.', 'The error of each crease will pass on to all the next ones, and the last strip will noticeably differ from the rest.'),
      ],
      [
        bi('Сразу складывать первый поворот в углу, а сетку дорисовать по нему.', 'Fold the first twist in the corner straight away and add the grid round it.'),
        bi('Повороты опираются на точки сетки, поэтому без готовой сетки ни один из них не встанет на место.', 'The twists rest on grid points, so without a finished grid none of them falls into place.'),
      ],
    ),
    ['origami.grid', 'origami.tessellation'],
    bi(
      'Точность мозаики закладывается на сетке: двенадцать делений получаются из третей и двух уровней деления пополам.',
      'A mosaic’s accuracy is laid down in the grid: twelve divisions come from thirds and two levels of halving.',
    ),
  ),
  mcq(
    'origami.q.m10-final-neighbour',
    bi(
      'В сетке поворотов вы сложили левый нижний поворот по часовой стрелке. Как должен быть закручен поворот, стоящий от него по диагонали?',
      'In a grid of twists you folded the lower left twist clockwise. How must the twist diagonally across from it turn?',
    ),
    options(
      [
        bi('Тоже по часовой стрелке.', 'Clockwise too.'),
        bi('Соседи по стороне закручены в разные стороны, поэтому через одного, по диагонали, направление повторяется, как цвет клеток шахматной доски.', 'Neighbours across a side turn opposite ways, so every other one, across the diagonal, turns the same way, like the colour of chessboard squares.'),
      ],
      [
        bi('Против часовой стрелки.', 'Anticlockwise.'),
        bi('Против часовой закручены соседи по стороне, а сосед по диагонали — сосед соседа и закручен обратно.', 'The neighbours across a side turn anticlockwise, and the diagonal one is a neighbour’s neighbour and turns back again.'),
      ],
      [
        bi('Как угодно, его ступеньки не связаны с левым нижним.', 'Either way; its pleats are not linked to the lower left one.'),
        bi('Он связан с левым нижним через двух общих соседей, и их ступеньки задают его направление.', 'It is linked to the lower left one through two shared neighbours, and their pleats fix its direction.'),
      ],
    ),
    ['origami.tessellation', 'origami.square-twist'],
    bi(
      'Направления поворотов в сетке чередуются в шахматном порядке, потому что ступенька между соседями должна подходить обоим.',
      'The directions of the twists in a grid alternate in a chessboard order, because the pleat between neighbours must suit both.',
    ),
  ),
  match(
    'origami.q.m10-final-match',
    bi('Сопоставьте узор с тем, что в нём главное', 'Match each pattern with what matters most in it'),
    [
      [bi('квадратный поворот', 'the square twist'), bi('наклонные ступеньки поворачивают центр на удвоенный угол наклона', 'slanted pleats turn the centre by twice their slant')],
      [bi('складка Миуры', 'the Miura fold'), bi('зигзаг сцепляет складки, и лист раскрывается одним движением', 'the zigzag links the creases, and the sheet opens in one motion')],
      [bi('бомбочковая тесселяция', 'the waterbomb tessellation'), bi('каждая клетка складывается как маленькая бомбочка, и лист становится упругим', 'every cell folds as a small waterbomb, and the sheet becomes springy')],
      [bi('сетка', 'the grid'), bi('деление пополам не даёт ошибкам копиться', 'halving keeps errors from piling up')],
    ],
    ['origami.square-twist', 'origami.miura-ori', 'origami.waterbomb-tessellation', 'origami.grid'],
    bi(
      'У каждого узора модуля своё главное свойство, и это свойство решает, как узор складывают и что из него делают.',
      'Each pattern of the module has its own key property, and that property decides how the pattern is folded and what it is used for.',
    ),
  ),
  mcq(
    'origami.q.m10-final-lamp',
    bi(
      'Вы хотите сложить абажур, который можно сплющить для хранения и одним движением раскрыть обратно. Какой узор подойдёт?',
      'You want to fold a lampshade that can be flattened for storage and opened again in one motion. Which pattern will do?',
    ),
    options(
      [
        bi('Складка Миуры.', 'The Miura fold.'),
        bi('Объёмная тесселяция, которая раскрывается по своим складкам одним движением, — это то, что нужно абажуру.', 'A 3D tessellation that opens along its creases in one motion is what a lampshade needs.'),
      ],
      [
        bi('Сетка квадратных поворотов.', 'A grid of square twists.'),
        bi('Сетка поворотов ложится плоско, и её слои сцеплены: раскрыть её одним движением не получится.', 'A grid of twists lies flat with interlocking layers: it cannot be opened in one motion.'),
      ],
      [
        bi('Обычная гармошка в двух направлениях.', 'An ordinary accordion in two directions.'),
        bi('Такой лист раскрывается в два приёма, сначала в одном направлении, потом в другом.', 'Such a sheet opens in two goes, first in one direction, then in the other.'),
      ],
    ),
    ['origami.flat-vs-3d-tessellation', 'origami.miura-ori'],
    bi(
      'Плоская тесселяция хороша для панно и открыток, объёмная — для вещей, которые складывают и раскрывают.',
      'A flat tessellation suits panels and cards, a 3D one suits things that are folded and opened.',
    ),
  ),
  order(
    'origami.q.m10-final-order',
    bi('Расставьте этапы складывания любой тесселяции из этого модуля по порядку', 'Put the stages of folding any tessellation of this module in order'),
    [
      bi('Сложить сетку предварительными складками.', 'Fold the grid as precreases.'),
      bi('Добавить складки, которых нет в сетке: стороны центральных ромбов, диагонали или зигзаги.', 'Add the creases the grid lacks: the sides of the centre diamonds, diagonals or zigzags.'),
      bi('Дать каждой складке её направление: гора или долина.', 'Give every crease its direction: mountain or valley.'),
      bi('Сложить лист по заготовленным складкам, часть за частью или весь сразу.', 'Collapse the sheet along the prepared creases, part by part or all at once.'),
    ],
    ['origami.tessellation', 'origami.grid', 'origami.collapse'],
    bi(
      'Тесселяции складывают по заготовленным складкам: сначала все линии, потом направления, потом складывание. Поэтому ошибку сетки или направления видно ещё до того, как лист начал складываться.',
      'Tessellations are collapsed along prepared creases: first all the lines, then the directions, then the folding. That is why a mistake in the grid or a direction shows before the sheet starts to fold.',
    ),
  ),
];

export const finalM10: Lesson = {
  id: 'origami.m10.final',
  block: BLOCK,
  title: bi('Итоги модуля 10: проверка и экзамен', 'Module 10 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка по модулю связывает сетку, поворот, мозаику из поворотов, складку Миуры и два рода тесселяций, а экзамен показывает, умеете ли вы продолжить тесселяцию и расставить горы и долины поворота.',
    'The module quiz ties together the grid, the twist, the mosaic of twists, the Miura fold and the two kinds of tessellation, and the exam checks that you can continue a tessellation and assign the mountains and valleys of a twist.',
  ),
  introduces: [],
  uses: ['origami.grid', 'origami.square-twist', 'origami.tessellation', 'origami.miura-ori', 'origami.waterbomb-tessellation', 'origami.flat-vs-3d-tessellation', 'origami.collapse', 'origami.haga-thirds'],
  tier: 'core',
  minutes: 10,
  sources: src([M10S.langTwists, M10S.miuraWiki]),
  sections: [
    text(
      'intro',
      'hook',
      'Проверка ниже состоит из пяти заданий и занимает около десяти минут. Она охватывает не отдельный урок, а то, как части модуля работают вместе: как начать большую мозаику, куда закручен поворот через одного, какое свойство у каждого узора главное, какой узор выбрать для вещи, которую складывают и раскрывают, и в каком порядке складывают любую тесселяцию.',
      'The quiz below has five items and takes about ten minutes. It checks not a single lesson but how the parts of the module work together: how to start a large mosaic, which way the next-but-one twist turns, what the key property of each pattern is, which pattern to choose for a thing that is folded and opened, and in what order any tessellation is folded.',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      ...callout(
        'exam',
        'note',
        bi('Экзамен модуля', 'The module exam'),
        bi(
          'На экзамене модуля вы работаете с бумагой на экране. Главное задание — продолжить сетку квадратных поворотов, дочертив недостающие складки у одного угла, и без него экзамен не засчитывается. Кроме него, нужно расставить горы и долины квадратного поворота, предсказать, что получится на шаге сборки сетки из четырёх поворотов, и ответить на два вопроса о сетке и складке Миуры. Экзамен засчитан, если набрано 70 баллов из 100 и решено главное задание; подсказок нет, а пересдача с другим вариантом открывается через сутки. На экзамен отведено около 30' + NB + 'минут, но время только записывается в протокол.',
          'In the module exam you work with paper on the screen. The main task is to continue a grid of square twists by drawing the missing creases at one corner, and the exam does not pass without it. Besides it, you assign the mountains and valleys of a square twist, predict what comes out of a step in folding the grid of four twists, and answer two questions about the grid and the Miura fold. The exam passes with 70 points of 100 and the main task solved; there are no hints, and a retake with another variant opens after a day. The exam takes about 30' + NB + 'minutes, but the time only goes into the record.',
        ),
        'review',
      ),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/origami.exam.m10' },
    },
  ],
};
