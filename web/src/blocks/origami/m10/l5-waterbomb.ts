// Module 10, lesson 5 «Бомбочковая тесселяция и шар» (plan §7, module 10,
// item 5): the waterbomb base of module 2 repeated over a grid; fold.sim on the
// models waterbomb-tess and waterbomb-tube with the fold-percent slider (R-P8-6).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, NB, howto, mcq, model, options, order, quiz, text, widget } from './kit';
import { M10S, src } from './sources';

export const WATERBOMB_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m10-wb-cell',
    bi('Какие складки есть в каждой клетке бомбочковой тесселяции?', 'Which creases does every cell of a waterbomb tessellation carry?'),
    options(
      [
        bi('Две диагонали и горизонтальная линия, как в базовой форме «водяная бомбочка».', 'Two diagonals and a horizontal line, as in the waterbomb base.'),
        bi('Каждая клетка складывается как маленькая бомбочка: диагонали долинами, горизонталь горой.', 'Each cell folds as a small waterbomb: the diagonals as valleys, the horizontal as a mountain.'),
      ],
      [
        bi('Две диагонали и обе средние линии, как в предварительной базовой форме.', 'Two diagonals and both middle lines, as in the preliminary base.'),
        bi('Вертикальной линии в клетке нет: с ней клетка сложилась бы в предварительную форму, а не в бомбочку.', 'The cell has no vertical line: with one it would fold into the preliminary base, not a waterbomb.'),
      ],
      [
        bi('Квадратный поворот в центре клетки.', 'A square twist at the centre of the cell.'),
        bi('Поворотов в бомбочковой тесселяции нет: её клетки складываются, а не поворачиваются.', 'A waterbomb tessellation has no twists: its cells collapse, they do not turn.'),
      ],
    ),
    ['origami.waterbomb-tessellation', 'origami.waterbomb-base'],
    bi(
      'Бомбочковая тесселяция — это базовая форма «водяная бомбочка», повторённая по сетке, и соседние клетки делят общие складки.',
      'A waterbomb tessellation is the waterbomb base repeated over a grid, with neighbouring cells sharing creases.',
    ),
  ),
  mcq(
    'origami.q.m10-wb-tube',
    bi(
      'Бомбочковую тесселяцию сложили на полосе и замкнули в трубу. Что будет, если надавить на трубу сбоку и отпустить?',
      'A waterbomb tessellation has been folded on a strip and closed into a tube. What happens if you press the tube from the side and let go?',
    ),
    options(
      [
        bi('Труба сожмётся, а потом расправится обратно.', 'The tube squashes and then springs back.'),
        bi('Бомбочки работают как маленькие пружины: складки поддаются, а потом возвращают трубу в прежнюю форму.', 'The waterbombs act as small springs: the creases give way and then bring the tube back to its shape.'),
      ],
      [
        bi('Труба сомнётся и останется мятой, как бумажный стакан.', 'The tube crumples and stays crumpled, like a paper cup.'),
        bi('Бумажный стакан мнётся вне складок, а у трубы сгибаются сами складки, поэтому она не мнётся.', 'A paper cup crumples away from its creases, while the tube bends at its own creases, so it does not crumple.'),
      ],
      [
        bi('Труба развернётся обратно в плоскую полосу.', 'The tube unrolls back into a flat strip.'),
        bi('Края трубы соединены, и давление сбоку только сжимает бомбочки, а не размыкает трубу.', 'The ends of the tube are joined, and pressing from the side only squashes the waterbombs; it does not open the tube.'),
      ],
    ),
    ['origami.waterbomb-tessellation'],
    bi(
      'Сложенная бомбочковая тесселяция упругая: её клетки сжимаются и расправляются по своим складкам, поэтому из неё получаются пружинящие трубы.',
      'A folded waterbomb tessellation is springy: its cells squash and spread along their creases, so it makes springy tubes.',
    ),
  ),
  order(
    'origami.q.m10-wb-order',
    bi('Расставьте шаги складывания бомбочковой тесселяции по порядку', 'Put the steps of folding a waterbomb tessellation in order'),
    [
      bi('Сложить сетку предварительными складками.', 'Fold the grid as precreases.'),
      bi('Сложить и развернуть диагонали в каждой клетке.', 'Fold and unfold the diagonals of every cell.'),
      bi('Переложить складки: горизонтальные сделать горами, диагональные долинами.', 'Reassign the creases: make the horizontal ones mountains and the diagonal ones valleys.'),
      bi('Сложить нижний ряд клеток в бомбочки одну за другой, затем следующий ряд.', 'Collapse the bottom row of cells into waterbombs one by one, then the next row.'),
    ],
    ['origami.waterbomb-tessellation', 'origami.grid', 'origami.collapse'],
    bi(
      'Как и у поворотов, сначала готовят все складки, потом дают каждой её направление и только потом складывают лист по заготовленным складкам, ряд за рядом.',
      'As with twists, all creases are prepared first, then each gets its direction, and only then is the sheet collapsed along the prepared creases, row by row.',
    ),
  ),
];

export const waterbombLesson: Lesson = {
  id: 'origami.waterbomb-tess',
  block: BLOCK,
  title: bi('Бомбочковая тесселяция и шар', 'The waterbomb tessellation and the ball'),
  summary: bi(
    'Базовая форма «водяная бомбочка», повторённая по сетке, превращает лист в упругую ткань из маленьких пирамидок, а полосу — в трубу, которая сжимается и пружинит. Урок показывает, как устроен этот узор, и даёт посмотреть на решателе, как складывается лист и труба.',
    'The waterbomb base repeated over a grid turns the sheet into a springy fabric of small pyramids, and a strip into a tube that squashes and springs back. The lesson shows how this pattern is built and lets you watch on the solver how the sheet and the tube fold.',
  ),
  introduces: ['origami.waterbomb-tessellation'],
  uses: ['origami.waterbomb-base', 'origami.tessellation', 'origami.grid', 'origami.collapse', 'origami.precrease', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 30,
  sources: src([M10S.langTwists, M10S.huffmanTess]),
  sections: [
    text(
      'hook',
      'hook',
      'Во втором модуле вы складывали базовую форму «водяная бомбочка»: две диагонали долинами, средняя линия горой, и квадрат сам собирается в треугольник. Если повторить эту форму на каждой клетке сетки, лист превращается в упругую ткань из маленьких пирамидок, а полоса с таким узором, свёрнутая в трубу, сжимается под пальцами и пружинит обратно. Из такого узора складывают шары и трубы, которые можно мять, не боясь их испортить.\n\nВ этом уроке вы увидите, из каких складок состоит бомбочковая тесселяция, посмотрите на решателе, как складывается плоский лист и как полоса замыкается в трубу, и узнаете, как складывать такой узор на бумаге. Сам лист вы сложите в практическом уроке модуля.',
      'In module 2 you folded the waterbomb base: two diagonals as valleys, the middle line as a mountain, and the square gathers itself into a triangle. Repeat this base on every cell of a grid, and the sheet becomes a springy fabric of small pyramids, while a strip with this pattern rolled into a tube squashes under your fingers and springs back. Balls and tubes that you can squeeze without fear of spoiling them are folded from this pattern.\n\nIn this lesson you will see which creases make up a waterbomb tessellation, watch on the solver how the flat sheet folds and how a strip closes into a tube, and learn how to fold such a pattern on paper. You will fold the sheet itself in the practice lesson of the module.',
    ),
    text(
      'pattern',
      'explain',
      'Начертите на сетке в каждой клетке обе диагонали, а горизонтальные линии сетки оставьте как есть. Каждая клетка теперь устроена как квадрат базовой формы «водяная бомбочка»: две диагонали и средняя линия. Если сделать горизонтальные складки горами, а диагональные долинами, каждая клетка сложится в маленькую бомбочку, но клетки не самостоятельны: соседние делят общие складки, поэтому, когда складывается одна, она тянет за собой соседей. Такой узор называют [[origami.waterbomb-tessellation|бомбочковой тесселяцией]].\n\nСкладывают его так же, как повороты: сначала сетку, потом диагонали, потом каждой складке дают её направление, а затем складывают лист по заготовленным складкам, ряд за рядом снизу вверх. Сложенный лист сжимается сразу по длине и по ширине и становится упругим, потому что каждая бомбочка может немного раскрыться и снова сложиться.',
      'Draw both diagonals in every cell of a grid and leave the horizontal grid lines as they are. Every cell is now built like the square of the waterbomb base: two diagonals and a middle line. Make the horizontal creases mountains and the diagonal ones valleys, and every cell will fold into a small waterbomb; but the cells are not independent: neighbours share creases, so as one folds, it pulls its neighbours along. This pattern is called a [[origami.waterbomb-tessellation|waterbomb tessellation]].\n\nIt is folded like the twists: first the grid, then the diagonals, then each crease gets its direction, and then the sheet is collapsed along the prepared creases, row by row from the bottom up. The folded sheet shrinks lengthwise and crosswise at once and becomes springy, because every waterbomb can open a little and fold again.',
    ),
    text(
      'look-intro',
      'look',
      'Ниже решатель показывает бомбочковую тесселяцию из каталога: лист из шестнадцати клеток со всеми складками. Горы и долины нарисованы разными цветами, а легенда под листом говорит какими. Ползунок задаёт, насколько сложены складки, от плоского листа до полностью сложенного, и решатель на каждом положении ищет форму бумаги, при которой ни одна грань не растягивается.',
      'Below, the solver shows the waterbomb tessellation from the catalogue: a sheet of sixteen cells with all its creases. Mountains and valleys are drawn in different colours, and the legend under the sheet says which. The slider sets how far the creases are folded, from the flat sheet to fully folded, and at every position the solver finds the shape of the paper in which no face stretches.',
    ),
    howto(
      'howto-sheet',
      'Медленно двигайте ползунок от нуля и смотрите на край листа: он подтягивается сразу с двух сторон. Поверните лист, чтобы увидеть его сбоку, и найдите момент, когда клетки встают пирамидками.',
      'Move the slider slowly from zero and watch the edge of the sheet: it draws in from two sides at once. Turn the sheet to see it from the side, and find the moment when the cells stand up as pyramids.',
    ),
    widget('sim-sheet', 'look', 'fold.sim', { model: model('waterbomb-tess'), slider: true }),
    text(
      'tube-intro',
      'look',
      'Тот же узор на полосе вдвое длиннее, чем шире, — это бомбочковый цилиндр из каталога. Его складывают так же, ряд за рядом, а потом раскрывают наполовину и сводят короткие края: бомбочки встают пирамидками по кругу, и полоса замыкается в трубу. Второй решатель показывает эту полосу.',
      'The same pattern on a strip twice as long as it is wide is the waterbomb tube from the catalogue. It is folded the same way, row by row, then opened halfway and its short ends brought together: the waterbombs stand up as pyramids round the circle, and the strip closes into a tube. The second solver shows this strip.',
    ),
    howto(
      'howto-tube',
      'Двигайте ползунок так же, от нуля к концу, и следите, как бомбочки встают пирамидками и полоса изгибается.',
      'Move the slider the same way, from zero to the end, and watch the waterbombs stand up as pyramids and the strip curve.',
    ),
    widget('sim-tube', 'look', 'fold.sim', { model: model('waterbomb-tube'), slider: true }),
    text(
      'look-after',
      'explain',
      'Плоский лист сжимался в обоих направлениях сразу, а на полосе бомбочки, раскрытые наполовину, вставали пирамидками и выгибали её. Остаётся свести короткие края полосы и вставить крайний ряд пирамидок в соседний, и труба держится без клея. Если на готовую трубу надавить, бомбочки сожмутся, а потом расправятся, и труба вернётся к прежней форме. Если сжать края трубы, бомбочки у краёв сходятся теснее, и труба округляется к концам, напоминая шар; так из бомбочковой тесселяции получаются гибкие шары.\n\nНа бумаге этот узор требует терпения: в каждой клетке три складки, и все их нужно заготовить заранее. Берите лист не меньше 20' + NB + 'см и тонкую бумагу, потому что в сложенной бомбочке сходятся несколько слоёв.',
      'The flat sheet shrank in both directions at once, while on the strip the half-opened waterbombs stood up as pyramids and bent it. All that is left is to bring the short ends of the strip together and tuck the end row of pyramids into the next, and the tube holds without glue. Press the finished tube, and the waterbombs squash and then spread, and the tube returns to its shape. Squeeze the ends of the tube, and the waterbombs at the ends draw closer, so the tube rounds off towards its ends like a ball; this is how flexible balls come out of a waterbomb tessellation.\n\nOn paper this pattern takes patience: every cell has three creases, and all of them must be prepared in advance. Use a sheet of at least 20' + NB + 'cm and thin paper, because several layers meet in a folded waterbomb.',
    ),
    quiz('quiz', WATERBOMB_QUIZ),
    text(
      'exit',
      'exit',
      'Сетка поворотов ложится плоско, а складка Миуры и бомбочковая тесселяция остаются объёмными. Последний урок теории сравнивает эти два рода тесселяций и рассказывает о художниках, которые довели каждый из них до искусства.',
      'A grid of twists lies flat, while the Miura fold and the waterbomb tessellation stay three-dimensional. The last theory lesson compares these two kinds of tessellation and tells about the artists who brought each to an art.',
    ),
  ],
};
