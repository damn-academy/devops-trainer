// Lesson 1 of module 1 «Первая модель: долина и гора» (plan §7, module 1,
// lesson 1). The learner sees the cup they will fold today, watches a valley
// and a mountain bend on two small sheets, and folds the whole cup at once in
// the guided mode of fold.task with a real square in hand. The questions come
// after the cup and are pictures drawn by the engine: which diagram asks for a
// mountain, what a step gives, which sheet was folded as a mountain.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, WidgetSection } from '../../../core/types';
import { mountain, valley, foldUnfold } from '../../../engine/fold/ops';
import { L, P } from '../../../engine/fold/refs';
import { BLOCK, NB, text } from './kit';
import { S1, src } from './sources';

/** Lesson 1 asks its questions with engine pictures (fold.pick, fold.predict), not as text items. */
export const FIRST_FOLD_QUIZ: QuizItem[] = [];

const CUP = 'origami.model.cup';
const MID = L.through(P.paper(0, 0.5), P.paper(1, 0.5));
const DIAG = L.through(P.paper(1, 0), P.paper(0, 1));
const w = (id: string, widget: string, props: unknown, step: WidgetSection['step']): WidgetSection => ({ id, kind: 'widget', widget, step, props });

export const firstFold: Lesson = {
  id: 'origami.first-fold',
  block: BLOCK,
  title: bi('Первая модель: долина и гора', 'The first model: valley and mountain'),
  summary: bi(
    'В этом уроке вы сложите бумажный стаканчик. Лист на экране показывает каждое движение, а вы повторяете его на своём листе. По пути вы узнаете две складки, из которых состоит любая модель: долину, когда бумагу сгибают к себе, и гору, когда её сгибают от себя.',
    'In this lesson you fold a paper cup. The sheet on the screen shows every movement, and you repeat it on your own sheet. On the way you learn the two folds every model is made of: the valley, when the paper bends towards you, and the mountain, when it bends away from you.',
  ),
  introduces: ['origami.sheet', 'origami.valley', 'origami.mountain', 'origami.crease'],
  uses: [],
  tier: 'core',
  minutes: 15,
  sources: src([S1.yrSystem, S1.historyOrigami], [S1.ruOrigami, S1.yrSystem]),
  sections: [
    text(
      'hook',
      `К концу урока у вас в руках будет бумажный стаканчик, который держит форму и стоит на столе. Ниже он складывается из квадрата от начала до конца. Пока он складывается, приготовьте квадратный [[origami.sheet|лист]] бумаги со стороной 15–20${NB}см. Лучше всего подходит бумага для оригами, цветная с одной стороны и белая с другой, но подойдёт и квадрат, вырезанный из офисного листа.`,
      `By the end of the lesson you will be holding a paper cup that keeps its shape and stands on the table. Below it folds from a square from start to finish. While it folds, get a square [[origami.sheet|sheet]] of paper 15–20${NB}cm on a side. Origami paper, coloured on one side and white on the other, works best, but a square cut from an office sheet will do.`,
      'hook',
    ),
    w('cup-loop', 'fold.player', { model: CUP, mode: 'loop' }, 'hook'),
    text(
      'two-folds',
      'Весь стаканчик складывается движениями двух видов. Край или угол листа можно согнуть к себе, и тогда складку называют [[origami.valley|долиной]], а можно согнуть от себя, и тогда это [[origami.mountain|гора]]. Посмотрите на два листа ниже: левый прогибается к вам впадиной, а правый встаёт гребнем. Под каждым листом нарисовано, как ту же складку показывает схема. Если перевернуть оба листа кнопкой под ними, станет видно, что долина и гора — одна и та же складка, на которую смотрят с разных сторон.',
      'The whole cup is folded with movements of two kinds. You can bend an edge or a corner of the sheet towards you, and then the fold is called a [[origami.valley|valley]], or away from you, and then it is a [[origami.mountain|mountain]]. Look at the two sheets below: the left one dips towards you into a trough, and the right one rises into a ridge. Under each sheet is the way a diagram draws the same fold. If you turn both sheets over with the button under them, you will see that a valley and a mountain are the same fold looked at from different sides.',
      'look',
    ),
    w('valley-mountain', 'fold.vm', {}, 'look'),
    text(
      'try-intro',
      `Теперь сложите стаканчик сами. Положите квадрат перед собой белой стороной вверх. Лист на экране ведёт вас по шагам: мигающая точка показывает, за что взяться, вторая точка показывает, куда это положить, а потом вы выбираете, сгибать к себе или от себя. Каждое движение повторяйте на своём листе и проглаживайте сгиб ногтем: на бумаге останется [[origami.crease|линия сгиба]], и по ней лист потом легко сложится снова.`,
      `Now fold the cup yourself. Lay the square in front of you white side up. The sheet on the screen takes you step by step: a blinking point shows what to take hold of, a second point shows where to put it, and then you choose whether to bend towards you or away from you. Repeat every movement on your own sheet and crease the fold with a fingernail: the paper keeps a [[origami.crease|crease]], and the sheet folds along it easily again later.`,
      'try',
    ),
    w('fold-cup', 'fold.task', { id: 'origami.first-fold.cup', start: 'square', goal: { model: CUP, step: 'last' } }, 'try'),
    text(
      'after-cup',
      'Нажмите на боковые края своего стаканчика, и между слоями откроется место для воды. Все складки стаканчика были долинами, поэтому на схеме каждая из них нарисована пунктиром. Гора встретится в следующих моделях, а пока проверьте по рисункам, отличаете ли вы её от долины.',
      'Press the side edges of your cup, and a space for water opens between the layers. Every fold of the cup was a valley, so the diagram draws each of them as a dashed line. You will meet the mountain in the next models; for now, check on the pictures that you can tell it from a valley.',
      'exit',
    ),
    w(
      'pick-mountain-symbol',
      'fold.pick',
      {
        id: 'origami.q.ff-mountain-symbol',
        prompt: bi('Какой из этих шагов схемы просит сложить лист горой?', 'Which of these diagram steps asks you to fold the sheet as a mountain?'),
        options: [
          {
            pic: { ops: [mountain({ line: MID, moving: P.paper(0.5, 0.1) })], as: 'diagram' },
            correct: true,
            why: bi('Линия из штрихов с двумя точками и стрелка с полым наконечником, которая уходит за лист, — это гора.', 'A line of dashes with two dots and an arrow with a hollow head going behind the sheet mean a mountain.'),
          },
          {
            pic: { ops: [valley({ line: MID, moving: P.paper(0.5, 0.1) })], as: 'diagram' },
            why: bi('Здесь линия из одинаковых штрихов и стрелка с залитым наконечником: нижняя половина ложится сверху, к вам. Это долина.', 'Here the line is of equal dashes and the arrow has a filled head: the bottom half comes over the top, towards you. That is a valley.'),
          },
          {
            pic: { ops: [foldUnfold({ line: MID, moving: P.paper(0.5, 0.1) })], as: 'diagram' },
            why: bi('Стрелка с двумя наконечниками просит сложить лист и сразу развернуть его, чтобы осталась только линия сгиба.', 'An arrow with two heads asks you to fold the sheet and unfold it at once, so that only the crease remains.'),
          },
        ],
      },
      'exit',
    ),
    w('predict-cup-first', 'fold.predict', { id: 'origami.q.ff-predict-cup', model: CUP, step: 1, prompt: bi('Вот второй шаг стаканчика на схеме. Какой станет бумага после него?', 'Here is the second step of the cup in a diagram. What will the paper look like after it?') }, 'exit'),
    w(
      'pick-mountain-result',
      'fold.pick',
      {
        id: 'origami.q.ff-mountain-result',
        prompt: bi('Квадрат лежал белой стороной вверх, и его сложили пополам по диагонали горой. Какой лист вы увидите сверху?', 'A square lay white side up and was folded in half along the diagonal as a mountain. Which sheet will you see from above?'),
        options: [
          {
            pic: { ops: [mountain({ line: DIAG, moving: P.paper(0.1, 0.1) })], as: 'state' },
            correct: true,
            why: bi('Угол ушёл назад, за лист, и сверху осталась белая сторона: получился белый треугольник.', 'The corner went back, behind the sheet, and the white side stayed on top: a white triangle.'),
          },
          {
            pic: { ops: [valley({ line: DIAG, moving: P.paper(0.1, 0.1) })], as: 'state' },
            why: bi('Цветной треугольник получается при долине: угол ложится сверху и показывает цветную обратную сторону.', 'A coloured triangle comes from a valley: the corner comes over the top and shows the coloured back.'),
          },
          {
            pic: { ops: [foldUnfold({ line: DIAG, moving: P.paper(0.1, 0.1) })], as: 'state' },
            why: bi('Это квадрат, который сложили и развернули: на нём осталась только линия сгиба.', 'This is a square that was folded and unfolded: only the crease is left on it.'),
          },
        ],
      },
      'exit',
    ),
    text(
      'exit',
      'Вы сложили первую модель и знаете две складки, из которых состоит любая другая. Следующий урок учит читать схему без подсказок: как на ней показывают переворот и поворот листа и что означает каждая стрелка.',
      'You have folded your first model and know the two folds every other model is made of. The next lesson teaches you to read a diagram without guidance: how it shows turning the sheet over and rotating it, and what each arrow means.',
      'exit',
    ),
  ],
};
