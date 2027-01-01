// Module 14, lesson 5 «Как это делают программы». The design problem as an
// optimisation problem; Robert Lang's TreeMaker (facts from its page on
// langorigami.com), the course's own fold.design, and the export of a crease
// pattern in the FOLD format to check it in other programs.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, mcq, note, options, quiz, src, text } from './kit';
import { M14_SOURCES as S } from './sources';

export const TREEMAKER_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m14-longer-tail',
    bi(
      'Программа подобрала упаковку для ящерицы с масштабом 0,2. Вы удлинили хвост в дереве вдвое и снова нажали «Подобрать». Каким станет масштаб?',
      'The program fitted a packing for a lizard at a scale of 0.2. You doubled the tail in the tree and pressed “Fit” again. What will the scale become?',
    ),
    options(
      [bi('Не больше 0,2: пути от хвоста до других листьев стали длиннее, поэтому условие по путям для этих пар стало строже.', 'No more than 0.2: the paths from the tail to the other leaves have grown longer, so the path condition for those pairs has become stricter.'), bi('Масштаб упадёт, если путь к хвосту был среди самых тесных, а если не был, может остаться прежним. Вырасти он не может.', 'The scale drops if a path to the tail was among the tightest; if not, it may stay the same. It cannot grow.')],
      [bi('Вдвое больше: хвост длиннее, значит, и вся база крупнее, и программа может отдать каждой единице длины дерева больше бумаги, чем раньше.', 'Twice as large: the tail is longer, so the whole base is larger, and the program can give every unit of length in the tree more paper than before.'), bi('Масштаб — доля стороны листа на единицу длины дерева. Длинный хвост забирает больше бумаги, и на единицу длины её остаётся не больше, чем было.', 'The scale is the share of the sheet’s side per unit of tree length. A long tail takes more paper, and no more is left per unit of length than before.')],
      [bi('Ровно 0,2: масштаб зависит только от размера листа.', 'Exactly 0.2: the scale depends only on the size of the sheet.'), bi('От размера листа масштаб не зависит вовсе, это доля стороны. Он зависит от дерева и от расстановки кончиков.', 'The scale does not depend on the size of the sheet at all; it is a share of the side. It depends on the tree and on where the tips stand.')],
    ),
    ['origami.scale-of-base'],
  ),
];

export const treemakerLesson: Lesson = {
  id: 'origami.treemaker',
  block: 'origami',
  title: bi('Как это делают программы', 'How programs do it'),
  summary: bi(
    'Поиск лучшей упаковки — задача оптимизации: увеличить масштаб базы, не нарушив ни одного условия между парами листьев. Роберт Ланг начал писать программу TreeMaker в начале 1990-х годов, а пятая версия 2005 года строит полную схему сгибов базы с горами и долинами. Модель курса решает ту же задачу проще и умеет выгружать схему в формате FOLD для проверки в других программах.',
    'Finding the best packing is an optimisation problem: make the scale of the base as large as possible without breaking any condition between pairs of leaves. Robert Lang began writing the program TreeMaker in the early 1990s, and its fifth version of 2005 builds the full crease pattern of a base with mountains and valleys. The course’s model solves the same problem more simply and can export a pattern in the FOLD format for checking in other programs.',
  ),
  introduces: [],
  uses: ['origami.tree', 'origami.circle-packing', 'origami.scale-of-base', 'origami.active-path', 'origami.molecule', 'origami.crease-pattern'],
  tier: 'plus',
  minutes: 25,
  sources: src([S.treemaker, S.algorithm, S.mathFolding, S.ods]),
  sections: [
    text(
      'hook',
      'Вы расставили круги ящерицы руками и получили масштаб 0,24, а кнопка «Подобрать» за секунду нашла 0,26. Откуда она знает, куда двигать круги, и можно ли довериться ей в модели, где клапанов двадцать? Этот урок рассказывает, как программы решают задачу проектирования, где они сильнее человека и что всё равно остаётся на вас.',
      'You placed the lizard’s circles by hand and got a scale of 0.24, and the “Fit” button found 0.26 within a second. How does it know where to move the circles, and can you trust it with a model of twenty flaps? This lesson tells how programs solve the design problem, where they beat a person and what is still left to you.',
      'hook',
    ),
    text(
      'problem',
      'Сформулируем задачу так, как её видит компьютер. Неизвестных у неё по две на каждый лист, координаты кончика на квадрате, и ещё одно, масштаб m. Цель — сделать m как можно больше. Ограничения двух видов: каждый кончик лежит внутри квадрата, и для каждой пары листьев расстояние между кончиками не меньше m, умноженного на путь по дереву. У жука с девятью клапанами таких пар 36, у модели с двадцатью клапанами уже 190.\n\nЗадачи такого вида называют задачами нелинейной оптимизации, и для них есть общие численные методы: программа начинает с какой-нибудь расстановки, на каждом шаге немного сдвигает кончики так, чтобы масштаб рос, а нарушенные условия выправлялись, и останавливается, когда улучшать больше некуда. Найденная расстановка хорошая, но не обязательно лучшая из возможных: у задачи бывает много локальных вершин, и программа останавливается на ближайшей. Поэтому опытный проектировщик пробует несколько начальных расстановок и сравнивает результаты.',
      'Let us state the problem the way a computer sees it. It has two unknowns for every leaf, the coordinates of the tip on the square, and one more, the scale m. The goal is to make m as large as possible. The constraints are of two kinds: every tip lies inside the square, and for every pair of leaves the distance between the tips is at least m times the path along the tree. A beetle with nine flaps has 36 such pairs; a model with twenty flaps already has 190.\n\nProblems of this kind are called nonlinear optimisation problems, and there are general numerical methods for them: the program starts from some arrangement, at each step moves the tips a little so that the scale grows and broken conditions get mended, and stops when there is nothing left to improve. The arrangement it finds is good but not necessarily the best possible: the problem often has many local peaks, and the program stops at the nearest one. That is why an experienced designer tries several starting arrangements and compares the results.',
    ),
    text(
      'treemaker',
      'Первую программу для такого расчёта написал Роберт Ланг в начале 1990-х годов и назвал её TreeMaker. Версия 4.0 1998 года подбирала упаковку с помощью готовой библиотеки нелинейной оптимизации CFSQP. В пятой версии, алгоритм которой Ланг закончил в конце 2005 года, программа стала строить полную [[origami.crease-pattern|схему сгибов]], или развёртку, для широкого круга баз, включая раскладку гор и долин. TreeMaker бесплатна, её исходный код открыт под лицензией GNU GPL, сборки есть для macOS, Linux и Windows, но развивать её дальше автор не собирается.\n\nНа той же странице Ланг пишет, что сам метод кругов и рек открыли и привели в систему несколько складывателей независимо друг от друга, среди них он сам и японский мастер Тосиюки Мэгуро. Программа лишь взяла на себя ту часть работы, которую человек делает медленно и с ошибками: подбор расстановки и построение молекул.',
      'The first program for this computation was written by Robert Lang in the early 1990s, and he called it TreeMaker. Version 4.0 of 1998 fitted packings with a ready-made nonlinear optimisation library, CFSQP. In the fifth version, whose algorithm Lang finished in late 2005, the program came to build the full [[origami.crease-pattern|crease pattern]] for a wide range of bases, including the assignment of mountains and valleys. TreeMaker is free, its source code is open under the GNU GPL, builds exist for macOS, Linux and Windows, but its author does not plan to develop it further.\n\nOn the same page Lang writes that the circle and river method itself was discovered and systematised by several folders independently, among them himself and the Japanese folder Toshiyuki Meguro. The program merely took over the part of the work that a person does slowly and with mistakes: fitting the arrangement and building the molecules.',
    ),
    ...design(
      'look-fit',
      { mode: 'circles', preset: 'beetle' },
      bi(
        'Модель курса решает ту же задачу проще, чем TreeMaker: она двигает кончики маленькими шагами, пока масштаб растёт. Начните с жука из первого урока, нажмите «Подобрать» несколько раз из разных начальных расстановок и сравните масштабы, которые получаются.',
        'The course’s model solves the same problem more simply than TreeMaker: it moves the tips in small steps while the scale grows. Start with the beetle from the first lesson, press “Fit” several times from different starting arrangements and compare the scales you get.',
      ),
      bi(
        'Кнопка «Перемешать» ставит кончики случайно, кнопка «Подобрать» запускает поиск, и на экране видно, как круги расталкивают друг друга. Число «Масштаб» показывает текущее значение, а журнал под листом — результаты прошлых попыток. Кнопка «Скачать FOLD» сохраняет схему сгибов в файл, который открывают Origami Simulator и Flat-Folder.',
        'The “Shuffle” button places the tips at random, the “Fit” button starts the search, and you can watch the circles push each other apart. The “Scale” number shows the current value, and the log under the sheet keeps the results of earlier tries. The “Download FOLD” button saves the crease pattern to a file that Origami Simulator and Flat-Folder open.',
      ),
    ),
    text(
      'after',
      'Разные попытки дали разные масштабы, и это нормально: так выглядят локальные вершины задачи. Но обратите внимание и на то, чего программа не решает. Она не знает, что жуку удобнее, когда ноги растут симметрично, а брюшко выходит из середины края; не знает, какие клапаны придётся истончать и куда уйдут лишние слои. Эти решения остаются за проектировщиком, и поэтому мастера часто начинают с расстановки, подобранной программой, а затем двигают круги руками ради симметрии, жертвуя процентом масштаба.',
      'Different tries gave different scales, and that is normal: these are the local peaks of the problem. But notice also what the program does not decide. It does not know that a beetle is easier when the legs grow symmetrically and the abdomen comes out of the middle of an edge; it does not know which flaps will have to be thinned or where the extra layers will go. These decisions stay with the designer, and so folders often start from an arrangement the program fitted and then move circles by hand for symmetry, giving up a per cent of scale.',
    ),
    quiz('quiz', 'origami.q.m14-longer-tail'),
    note(
      'summary',
      'Подбор упаковки — задача нелинейной оптимизации: две координаты на каждый лист, масштаб как цель и ограничение на каждую пару листьев. Численные методы находят хорошую, но не всегда лучшую расстановку, поэтому полезно пробовать несколько начальных. TreeMaker Роберта Ланга с пятой версии 2005 года строит полный узор базы с горами и долинами; модель курса решает задачу проще и выгружает узор в формате FOLD. Симметрию, удобство складывания и лепки программа не учитывает, это работа проектировщика.',
      'Fitting a packing is a nonlinear optimisation problem: two coordinates per leaf, the scale as the goal and a constraint for every pair of leaves. Numerical methods find a good but not always the best arrangement, so it pays to try several starting ones. Robert Lang’s TreeMaker builds the full crease pattern of a base with mountains and valleys since its fifth version of 2005; the course’s model solves the problem more simply and exports the pattern in the FOLD format. Symmetry, ease of folding and shaping are not the program’s concern; they are the designer’s work.',
    ),
  ],
};
