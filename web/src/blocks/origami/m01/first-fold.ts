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
  title: bi('Первая модель: сгибы долиной и горой', 'The first model: valley and mountain folds'),
  summary: bi(
    'В этом уроке вы сложите бумажный стаканчик. Лист на экране показывает каждое движение, а вы повторяете его на своём листе. По пути вы узнаете два сгиба, из которых состоит любая модель: сгиб долиной, когда часть листа кладут поверх листа, и сгиб горой, когда её убирают под лист.',
    'In this lesson you fold a paper cup. The sheet on the screen shows every movement, and you repeat it on your own sheet. On the way you learn the two folds every model is made of: the valley fold, when part of the sheet is laid over it, and the mountain fold, when it is taken under it.',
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
      'В оригами складывают двумя способами. Если край или угол листа кладут поверх листа, сгиб уходит вниз впадиной, и это [[origami.valley|сгиб долиной]]. Если край уводят назад, под лист, сгиб встаёт гребнем, и это [[origami.mountain|сгиб горой]]. Ниже оба листа сгибаются у вас на глазах: на листе «Долина» сгиб проваливается буквой V, а на листе «Гора» поднимается буквой Λ. Под каждым листом нарисовано, как этот сгиб показывает схема. Нажмите «Перевернуть оба листа», и вы увидите, что сгиб долиной с обратной стороны выглядит сгибом горой, а сгиб горой выглядит сгибом долиной.',
      'Origami folds paper in two ways. When an edge or a corner is laid over the sheet, the fold sinks into a trough, and that is a [[origami.valley|valley fold]]. When the edge is taken back, under the sheet, the fold rises into a ridge, and that is a [[origami.mountain|mountain fold]]. Below, both sheets bend in front of you: on the “Valley” sheet the fold sinks into a V, and on the “Mountain” sheet it rises into a Λ. Under each sheet is the way a diagram draws the fold. Press “Turn both sheets over”, and you will see that a valley fold seen from the back looks like a mountain fold, and a mountain fold looks like a valley fold.',
      'look',
    ),
    w('valley-mountain', 'fold.vm', {}, 'look'),
    text(
      'try-intro',
      `Теперь сложите стаканчик сами. Положите квадрат перед собой белой стороной вверх. У листа на экране одна сторона синяя, а другая белая, чтобы было видно, какая сторона оказалась сверху; если ваша бумага белая с обеих сторон, сверяйте с экраном форму. Лист на экране ведёт вас по шагам: мигающая точка показывает, за что взяться, вторая точка показывает, куда это положить, а потом вы выбираете, положить эту часть поверх листа или убрать под лист. Каждое движение повторяйте на своём листе, а каждый сгиб проглаживайте ногтем: на бумаге останется [[origami.crease|линия сгиба]], и по ней лист потом легко сложится снова. В конце встретится слово «клапан»: так называют свободный уголок бумаги, который можно отогнуть, а передний клапан лежит ближе к вам.`,
      `Now fold the cup yourself. Lay the square in front of you white side up. The sheet on the screen is blue on one side and white on the other, so you can see which side ends up on top; if your paper is white on both sides, compare the shape with the screen. The sheet on the screen takes you step by step: a blinking point shows what to take hold of, a second point shows where to put it, and then you choose whether that part goes over the sheet or under it. Repeat every movement on your own sheet and run a fingernail along every fold: the paper keeps a [[origami.crease|crease]], and the sheet folds along it easily again later. Near the end you will meet the word “flap”: it is a free corner of paper that you can fold back, and the front flap is the one nearer to you.`,
      'try',
    ),
    w('fold-cup', 'fold.task', { id: 'origami.first-fold.cup', start: 'square', goal: { model: CUP, step: 'last' } }, 'try'),
    text(
      'after-cup',
      'Сожмите свой бумажный стаканчик пальцами с боков, и между передней и задней стенками откроется место для воды. Все сгибы стаканчика были сгибами долиной, поэтому на схеме каждый из них нарисован пунктиром. Сгиб горой тоже стоит один раз сделать руками. Возьмите ещё один квадрат или разверните стаканчик и разгладьте лист, а затем сложите квадрат горой по диагонали. На столе сгиб горой удобно делать так: переверните лист, сложите его долиной и переверните обратно.',
      'Squeeze your paper cup at the sides with your fingers, and a space for water opens between its front and back walls. Every fold of the cup was a valley fold, so the diagram draws each of them as a dashed line. A mountain fold is worth making by hand once too. Take another square, or open the cup out and smooth the sheet, and then fold the square as a mountain along the diagonal. On a table a mountain fold is easiest like this: turn the sheet over, fold it as a valley and turn it back.',
      'exit',
    ),
    w('fold-mountain', 'fold.task', { id: 'origami.first-fold.mountain', prompt: bi('Положите квадрат белой стороной вверх и сложите его по диагонали горой: угол уходит назад, под лист, и ложится на противоположный угол. Мигающая точка покажет, какой угол взять.', 'Lay the square white side up and fold it along the diagonal as a mountain: a corner goes back, under the sheet, and lands on the opposite corner. A blinking point shows which corner to take.'), start: 'square', goal: { ops: [mountain({ line: DIAG, moving: P.paper(0.1, 0.1) })] } }, 'exit'),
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
            why: bi('Линия из штрихов с двумя точками и стрелка с полым наконечником, которая уходит за лист, — это сгиб горой.', 'A line of dashes with two dots and an arrow with a hollow head going behind the sheet mean a mountain fold.'),
          },
          {
            pic: { ops: [valley({ line: MID, moving: P.paper(0.5, 0.1) })], as: 'diagram' },
            why: bi('Здесь линия из одинаковых штрихов и стрелка с залитым наконечником: нижняя половина ложится поверх листа. Это сгиб долиной.', 'Here the line is of equal dashes and the arrow has a filled head: the bottom half is laid over the sheet. That is a valley fold.'),
          },
          {
            pic: { ops: [valley({ line: DIAG, moving: P.paper(0.1, 0.1) })], as: 'diagram' },
            why: bi('Здесь тоже сгиб долиной, только по диагонали: линия из одинаковых штрихов и залитый наконечник стрелки.', 'This is a valley fold too, only along the diagonal: a line of equal dashes and a filled arrowhead.'),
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
            why: bi('Цветной треугольник получается при сгибе долиной: угол ложится сверху и показывает цветную обратную сторону.', 'A coloured triangle comes from a valley fold: the corner comes over the top and shows the coloured back.'),
          },
          {
            pic: { ops: [foldUnfold({ line: DIAG, moving: P.paper(0.1, 0.1) })], as: 'state' },
            why: bi('Это квадрат, который сложили и развернули: на нём осталась только линия сгиба.', 'This is a square that was folded and unfolded: only the crease is left on it.'),
          },
        ],
      },
      'exit',
    ),
    w(
      'pick-flip',
      'fold.pick',
      {
        id: 'origami.q.ff-flip',
        prompt: bi('Лист согнули долиной и развернули обратно. Потом лист перевернули. Какой сгиб вы теперь видите сверху?', 'A sheet was valley-folded and opened out again. Then the sheet was turned over. Which fold do you see from above now?'),
        options: [
          { text: bi('Сгиб горой: он стоит гребнем', 'A mountain fold: it stands as a ridge'), correct: true, why: bi('С обратной стороны впадина сгиба долиной выглядит гребнем, поэтому тот же сгиб становится сгибом горой.', 'From the back, the trough of a valley fold looks like a ridge, so the same fold becomes a mountain fold.') },
          { text: bi('Сгиб долиной: он остаётся впадиной', 'A valley fold: it stays a trough'), why: bi('Впадиной сгиб виден только с той стороны, с которой его складывали. Вспомните листы «Долина» и «Гора» после переворота.', 'The fold looks like a trough only from the side it was folded on. Remember the “Valley” and “Mountain” sheets after turning them over.') },
          { text: bi('Ровный лист: сгиб пропадает', 'A flat sheet: the fold disappears'), why: bi('Линия сгиба остаётся на бумаге с обеих сторон, переворот её не стирает.', 'A crease stays in the paper on both sides; turning over does not erase it.') },
        ],
      },
      'exit',
    ),
    text(
      'exit',
      'Вы сложили первую модель и знаете два сгиба, из которых состоит любая другая. Следующий урок учит читать схему без подсказок: как на ней показывают переворот и поворот листа и что означает каждая стрелка.',
      'You have folded your first model and know the two folds every other model is made of. The next lesson teaches you to read a diagram without guidance: how it shows turning the sheet over and rotating it, and what each arrow means.',
      'exit',
    ),
  ],
};
