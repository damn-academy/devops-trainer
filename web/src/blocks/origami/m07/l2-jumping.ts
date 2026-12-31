// Lesson origami.jumping «Прыгающая лягушка» (plan §7, М7 п. 2): a pleat as a
// spring; the living model of the spring and a virtual pleat. The reference
// solution of the task was folded in the P3 shim (les7/tasks.ts, task-spring).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { valley } from '../../../engine/fold/ops';
import { O1 } from '../../../engine/fold/axioms';
import { P } from '../../../engine/fold/refs';
import { foldTask, live, mcq, options, player, quiz, text, howto } from '../m05/shared';
import { src7 } from './shared-extra';
import { no, pick, yes } from '../pick-kit';
import type { Pic } from '../pick-kit';
import type { Op } from '../../../engine/fold/types';

// The strip of the spring task, folded three ways for the question after it.
const STRIP = { shape: 'rect', ratio: 2, front: 'paper.green', back: 'paper.white' } as const;
const strip = (list: Op[]): Pic => ({ ops: list, as: 'state', paper: STRIP });
const firstFold = valley({ line: O1(P.frac('bottom', 1, 4), P.frac('top', 1, 4)), moving: P.corner('bl') });

export const JUMPING_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m07-card',
    bi('Лягушка из тонкой бумаги для оригами почти не прыгает. Что изменить в первую очередь?', 'A frog from thin origami paper barely jumps. What should you change first?'),
    options(
      [bi('Сложить лягушку из бумаги плотнее, например из каталожной карточки.', 'Fold the frog from stiffer paper, for example an index card.'), bi('Плотная бумага сильнее сопротивляется сгибу, поэтому сжатая ступенька толкает сильнее.', 'Stiff paper resists bending more, so a pressed pleat pushes harder.')],
      [bi('Сделать ступеньку как можно глубже.', 'Make the pleat as deep as possible.'), bi('Мягкая бумага в глубокой ступеньке не пружинит, а заламывается, и лягушка прыгает ещё хуже.', 'Soft paper in a deep pleat kinks instead of springing, and the frog jumps even worse.')],
      [bi('Прогладить ступеньку ногтем до конца.', 'Press the pleat flat with a fingernail.'), bi('Проглаженная до конца ступенька становится жёстким заломом и перестаёт пружинить.', 'A pleat pressed completely flat turns into a stiff kink and stops springing.')],
    ),
    ['origami.mechanism-hinge'],
  ),
];

export const jumping: Lesson = {
  id: 'origami.jumping',
  block: 'origami',
  title: bi('Прыгающая лягушка: пружина из складки', 'The jumping frog: a spring made of a fold'),
  summary: bi(
    'Ступенька под спиной лягушки работает пружиной: палец сжимает её, а распрямляясь, она подбрасывает лягушку. Высота прыжка зависит от плотности бумаги и глубины ступеньки.',
    'The pleat under the frog’s back works as a spring: a finger presses it, and as it straightens it throws the frog up. How high the frog jumps depends on the stiffness of the paper and the depth of the pleat.',
  ),
  introduces: [],
  uses: ['origami.action-model', 'origami.mechanism-hinge', 'origami.pleat', 'origami.waterbomb-base', 'origami.valley', 'origami.mountain'],
  tier: 'core',
  minutes: 25,
  sources: src7(['action-origami-wiki'], ['action-origami-wiki', 'ru-origami-wiki']),
  sections: [
    text(
      'hook',
      'Лягушка из бумаги сидит на краю стола. Вы нажимаете пальцем ей на спину, палец соскальзывает, и лягушка взлетает на полметра и переворачивается в воздухе. Ни резинки, ни пружины внутри нет: прыжок делает одна складка под спиной лягушки. В этом уроке вы разберётесь, как складка превращается в пружину, и подберёте бумагу, на которой лягушка прыгает дальше всего.',
      'A paper frog sits at the edge of the table. You press its back with a finger, the finger slides off, and the frog flies half a metre up and turns over in the air. There is no rubber band and no spring inside: one fold under the frog’s back makes the jump. In this lesson you will see how a fold turns into a spring and choose the paper on which the frog jumps farthest.',
      'hook',
    ),
    text(
      'spring',
      'В пятом модуле вы складывали ступеньку: долину и гору рядом друг с другом, так что полоса бумаги ложится зигзагом. У прыгающей лягушки такая ступенька сложена под спиной, между передней частью с лапами и задней частью. Когда вы нажимаете на спину, ступенька сжимается и слои бумаги в ней изгибаются. Бумага сопротивляется изгибу и стремится распрямиться, поэтому, когда палец соскальзывает, ступенька резко раскрывается, отталкивается от стола и подбрасывает лягушку.\n\nСтупенька здесь работает так же, как шарнир машущей птицы, только движение делает не рука, а сама бумага. Поэтому складки ступеньки сгибают чётко, но не проглаживают до плоского залома: залом не пружинит.\n\nСила такой пружины зависит от двух вещей. Чем плотнее бумага, тем сильнее она сопротивляется изгибу и тем сильнее толкает. Чем глубже ступенька, тем дальше её можно сжать. Но у обеих есть предел: тяжёлая лягушка из картона поднимается невысоко, хотя толкает сильно, а мягкая бумага в слишком глубокой ступеньке не пружинит, а заламывается.',
      'In module 5 you folded a pleat: a valley and a mountain next to each other, so that a band of paper lies in a zig-zag. A jumping frog has such a pleat under its back, between the front part with the legs and the back part. When you press the back, the pleat squeezes together and the layers of paper in it bend. Paper resists bending and tries to straighten, so when the finger slides off, the pleat opens sharply, pushes against the table and throws the frog up.\n\nThe pleat works here like the hinge of the flapping bird, except that the paper itself makes the movement instead of your hand. That is why the folds of the pleat are made cleanly but not pressed into a flat kink: a kink does not spring.\n\nThe strength of such a spring depends on two things. The stiffer the paper, the more it resists bending and the harder it pushes. The deeper the pleat, the farther it can be pressed. Both have a limit, though: a heavy cardboard frog rises only a little although it pushes hard, and soft paper in a pleat that is too deep kinks instead of springing.',
    ),
    howto(
      'spring-howto',
      'В модели ниже задайте глубину ступеньки ползунком и выберите бумагу в списке, затем нажмите «Нажать и отпустить». Пунктир показывает путь лягушки, а подпись под рисунком говорит, как высоко она прыгнула и почему. Модель качественная: она показывает, в какую сторону меняется прыжок, но не обещает точных сантиметров. Поэтому после модели проверьте её на двух лягушках из разной бумаги.',
      'In the model below set the depth of the pleat with the slider and choose the paper in the list, then press «Press and release». The dashed line shows the frog’s path, and the caption under the picture says how high it jumped and why. The model is qualitative: it shows which way the jump changes but promises no exact centimetres. So after the model, check it with two frogs from different paper.',
    ),
    live('frog-spring', 'origami.m07.frog-spring', bi('Меняйте глубину ступеньки и бумагу и нажимайте «Нажать и отпустить».', 'Change the pleat depth and the paper and press «Press and release».')),
    text(
      'try-pleat-intro',
      'Теперь сложите пружину сами на виртуальном листе. Перед вами полоска, вдвое длиннее своей ширины. Задача — сложить на её левом конце ступеньку глубиной в восьмую часть длины. Засчитывается любой порядок складок, который даёт такую ступеньку.',
      'Now fold the spring yourself on a virtual sheet. You have a strip twice as long as it is wide. The task is to fold a pleat at its left end one eighth of the length deep. Any order of folds that gives this pleat is accepted.',
      'try',
    ),
    foldTask('task-spring', {
      id: 'origami.m07.task-spring',
      prompt: bi(
        'Загните левую четверть полоски вправо, а затем отогните загнутый край назад влево по линии на трёх восьмых длины, чтобы получилась ступенька.',
        'Fold the left quarter of the strip over to the right, then fold the folded edge back to the left along the line at three eighths of the length to make a pleat.',
      ),
      paper: { shape: 'rect', ratio: 2, front: 'paper.green', back: 'paper.white' },
      goal: {
        ops: [
          valley({ line: O1(P.frac('bottom', 1, 4), P.frac('top', 1, 4)), moving: P.corner('bl') }),
          valley({ line: O1(P.frac('bottom', 3, 8), P.frac('top', 3, 8)), moving: P.now(0.45, 0.25), layers: { top: 1 } }),
        ],
      },
      hints: [
        bi('Первая складка проходит через точки на четверти длины верхнего и нижнего краёв.', 'The first fold passes through the points a quarter of the way along the top and bottom edges.'),
        bi('Вторую складку делайте только на верхнем слое: загнутая полоса возвращается назад, а основной лист остаётся на месте.', 'Make the second fold on the top layer only: the folded band goes back, and the main sheet stays in place.'),
      ],
    }),
    text(
      'look-models',
      'Лягушек две. Первая складывается из прямоугольника с отношением сторон один к двум, например из половины каталожной карточки, и прыгает лучше всех: карточка плотная и при этом лёгкая. Вторая складывается из квадрата и подойдёт, когда под рукой только бумага для оригами. Сложите обе и сравните, какая прыгает выше.',
      'There are two frogs. The first is folded from a rectangle with sides in the ratio one to two, for example half an index card, and jumps best of all: a card is stiff and yet light. The second is folded from a square and suits you when you only have origami paper. Fold both and compare which jumps higher.',
      'practice',
    ),
    player('frog', 'origami.model.jumping-frog'),
    player('frog-square', 'origami.model.jumping-frog-square', { mode: 'diagram' }),
    text(
      'experiment',
      'Проверьте модель на бумаге. Сложите одну лягушку из офисной бумаги, а другую из каталожной карточки того же размера, поставьте их рядом на край стола и заставьте прыгнуть по пять раз. Запишите, какая улетела дальше. Если карточка не прыгает, посмотрите на ступеньку: скорее всего, вы проутюжили её до залома, и её нужно расправить и сложить заново, не нажимая ногтем.',
      'Check the model on paper. Fold one frog from office paper and another from an index card of the same size, put them side by side at the edge of the table and make each jump five times. Note which flew farther. If the card frog does not jump, look at the pleat: most likely you pressed it into a kink, and it needs to be opened out and folded again without your fingernail.',
      'practice',
    ),
    quiz('quiz-jumping', 'origami.q.m07-card'),
    pick('exit-spring', {
      prompt: bi('На какой картинке полоска сложена так, что на её левом конце получилась пружина-ступенька, как в задании выше?', 'In which picture is the strip folded so that its left end carries the spring pleat from the task above?'),
      options: [
        yes({ pic: strip([firstFold, valley({ line: O1(P.frac('bottom', 3, 8), P.frac('top', 3, 8)), moving: P.now(0.45, 0.25), layers: { top: 1 } })]) }, bi('Левая четверть загнута вправо, а её край отогнут назад влево: два сгиба лежат рядом зигзагом, и это ступенька, которая пружинит.', 'The left quarter is folded to the right and its edge folded back to the left: the two folds lie next to each other in a zig-zag, and that is a pleat that springs.')),
        no({ pic: strip([firstFold]) }, bi('Здесь сделан только первый сгиб: левая четверть лежит на полоске. Без второго сгиба зигзага нет, и сжимать нечего.', 'Only the first fold is made here: the left quarter lies on the strip. Without the second fold there is no zig-zag and nothing to press.')),
        no({ pic: strip([valley({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('bl') })]) }, bi('Полоску сложили пополам. Это один сгиб, а не зигзаг из двух, поэтому пружины нет, а лягушка из такой заготовки будет вдвое короче.', 'The strip has been folded in half. That is one fold, not a zig-zag of two, so there is no spring, and a frog from such a blank would be half as long.')),
      ],
    }),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Ступенька под спиной лягушки — пружина: сжатая бумага стремится распрямиться и подбрасывает модель. Лягушка прыгает лучше, если бумага плотная, но лёгкая, а ступенька достаточно глубокая и не проглажена до залома.',
        'The pleat under the frog’s back is a spring: pressed paper tries to straighten and throws the model up. The frog jumps better when the paper is stiff but light and the pleat is deep enough and not pressed into a kink.',
      ),
    },
  ],
};
