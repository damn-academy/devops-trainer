// Lesson «Складывание по заготовленным сгибам» (plan §7, М5 п. 7): all the
// creases first, then the whole sheet at once; fold.sim with a fold-percent
// slider shows the waterbomb base collapsing.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { collapse, foldUnfold, valley } from '../../../engine/fold/ops';
import { O1, O2 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';

/** The three creases of the collapse task: both diagonals and the horizontal middle line. */
const CREASES = [
  foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), name: 'diag-a' }),
  foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), name: 'diag-b' }),
  foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('bl'), name: 'middle' }),
];
const RED = { front: 'paper.red', back: 'paper.white' };
import { callout, foldSim, foldTask, mcq, options, quiz, src, text } from './shared';
import { after, no, ops, pick, yes } from '../pick-kit';

export const COLLAPSE_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m05-collapse-why',
    bi(
      'Почему некоторые модели складывают, сначала сделав все сгибы, а не шаг за шагом?',
      'Why are some models folded by making all the creases first rather than step by step?',
    ),
    options(
      [bi('В них многие грани должны прийти на место одновременно, и последовательностью простых сгибов туда не попасть.', 'Many of their faces must reach their places at the same time, and no sequence of simple folds gets them there.'), bi('Каждый простой сгиб двигает одну часть листа, а здесь согласованно движутся все части сразу, поэтому сгибы готовят заранее и складывают их вместе.', 'Each simple fold moves one part of the sheet, while here all the parts move together, so the creases are prepared in advance and folded at once.')],
      [bi('Так быстрее, а результат одинаковый.', 'It is faster, and the result is the same.'), bi('Дело не в скорости: для многих таких моделей пошагового пути из простых сгибов нет вовсе.', 'It is not about speed: for many such models there is no step-by-step path of simple folds at all.')],
      [bi('Так делают только с мокрой бумагой.', 'This is done only with wet paper.'), bi('Сухая бумага подходит: заранее сделанные сгибы и задают, куда бумага пойдёт.', 'Dry paper works: the creases made in advance are what tell the paper where to go.')],
    ),
    ['origami.collapse'],
  ),
];

export const collapseLesson: Lesson = {
  id: 'origami.collapse',
  block: 'origami',
  title: bi('Складывание по заготовленным сгибам', 'Collapsing along prepared creases'),
  summary: bi(
    'Когда многие грани должны прийти на место одновременно, все сгибы делают заранее, задают каждому направление и складывают лист по ним разом.',
    'When many faces must reach their places at the same time, all the creases are made in advance, each is given its direction, and the sheet is folded along them at once.',
  ),
  introduces: ['origami.collapse'],
  uses: ['origami.precrease', 'origami.waterbomb-base', 'origami.preliminary-base', 'origami.mountain', 'origami.valley'],
  tier: 'core',
  minutes: 30,
  sources: src(['lang-ods-2011', 'demaine-orourke-2007', 'hull-origametry-2020'], ['lang-ods-2011', 'demaine-orourke-2007', 'hull-origametry-2020']),
  sections: [
    text(
      'hook',
      'Иногда схема на одном шаге показывает лист, расчерченный десятком линий, и стрелки, которые смотрят во все стороны сразу, с подписью «сложите по готовым сгибам». Ни одна из этих линий по отдельности ничего не делает, а вместе они складывают лист в нужную форму за одно движение. Так устроены базовые формы, многие коробки и все мозаики из повторяющихся сгибов, к которым мы придём позже, поэтому приём стоит освоить на простом примере.',
      'Sometimes a diagram shows, in one step, a sheet ruled with a dozen lines and arrows pointing every way at once, labelled “collapse along the creases”. None of these lines does anything alone, but together they fold the sheet into the shape in one motion. Bases, many boxes and all the mosaics of repeating folds we will come to later work this way, so the move is worth learning on a simple example.',
      'hook',
    ),
    text(
      'idea',
      'Вспомните бомбочку из второго модуля. Её можно сложить шагами: пополам по диагонали, ещё раз по диагонали, раскрыть и расплющить. Но можно и по-другому: положить лист белой стороной вверх, наметить сгибы по обеим диагоналям горой и по одной средней линии долиной, а потом свести лист так, чтобы все сгибы легли одновременно. Это и есть [[origami.collapse|складывание по заготовленным сгибам]].\n\nВажно, что каждому сгибу заранее задано направление. Те же линии, сложенные с другим распределением гор и долин, дают предварительную базовую форму, а не бомбочку. Поэтому при подготовке сгибов проглаживайте каждый в ту сторону, в какую он пойдёт, а если линию удобнее сложить с другой стороны, продавите её потом в обратную сторону: бумага запоминает последнее направление.',
      'Recall the waterbomb base from the second module. It can be folded in steps: in half along a diagonal, along the other diagonal, then opened and squashed. But it can also be done differently: lay the sheet white side up, precrease both diagonals as mountains and one centre line as a valley, then bring the sheet together so that all the creases fold at once. This is [[origami.collapse|collapsing along prepared creases]].\n\nWhat matters is that every crease is given its direction in advance. The same lines folded with a different arrangement of mountains and valleys give the preliminary base, not the waterbomb. So while preparing the creases, crease each one the way it will go, and if a line is easier to fold from the other side, work it the opposite way afterwards: the paper remembers the last direction.',
    ),
    text(
      'look-intro',
      'Ниже лист с уже сделанными сгибами бомбочки. Ползунок задаёт, на сколько процентов сложены все сгибы одновременно: на нуле лист плоский, на ста процентах это готовая бомбочка. Обратите внимание, что все грани движутся сразу, а не по очереди.',
      'Below is a sheet with the waterbomb’s creases already made. The slider sets how far, in percent, all the creases are folded at once: at zero the sheet is flat, at a hundred percent it is the finished waterbomb base. Notice that all the faces move at once, not one after another.',
      'look',
    ),
    foldSim('sim-waterbomb', {
      model: 'origami.base.waterbomb',
      caption: bi(
        'Ведите ползунок медленно от нуля: сначала лист чуть прогибается по всем сгибам, затем средние линии сходятся внутрь, и при ста процентах получается треугольник бомбочки. Тот же приём вы увидите в коробках следующего модуля, где стенки поднимаются по заготовленным сгибам.',
        'Move the slider slowly from zero: first the sheet bends slightly along every crease, then the centre lines meet inside, and at a hundred percent the waterbomb triangle appears. You will see the same move in the boxes of the next module, where the walls rise along prepared creases.',
      ),
    }),
    foldTask('task-collapse', {
      id: 'origami.task.m05-collapse',
      prompt: bi(
        'Наметьте сгибы бомбочки, обе диагонали и горизонтальную среднюю линию, и сложите по ним лист разом.',
        'Make the waterbomb’s precreases, both diagonals and the horizontal centre line, and collapse the sheet along them at once.',
      ),
      paper: { shape: 'square', front: 'paper.red', back: 'paper.white' },
      goal: {
        ops: [
          foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), name: 'diag-a' }),
          foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), name: 'diag-b' }),
          foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('bl'), name: 'middle' }),
          collapse({ creases: [{ line: L.diag('a') }, { line: L.diag('b') }, { line: L.through(P.mid('left'), P.mid('right')) }] }),
        ],
      },
      hints: [
        bi('Диагонали сложите горой, то есть с обратной стороны листа, а среднюю линию долиной.', 'Fold the diagonals as mountains, that is from the back of the sheet, and the centre line as a valley.'),
        bi('Лист складывается сразу по всем трём линиям: сведите их одновременно, а не по одной.', 'The sheet folds along all three lines at once: bring them together at the same time, not one by one.'),
      ],
    }),
    callout(
      'summary',
      'note',
      'Складывание по заготовленным сгибам нужно, когда многие грани приходят на место одновременно. Все сгибы делают заранее и каждому задают направление, горой или долиной, а потом складывают лист разом. Одни и те же линии с разными направлениями дают разные формы, как бомбочка и предварительная базовая форма.',
      'Collapsing is needed when many faces reach their places at the same time. All the creases are made in advance, each is given its direction, mountain or valley, and then the sheet is folded at once. The same lines with different directions give different forms, like the waterbomb and the preliminary base.',
      undefined,
      'review',
    ),
    pick('quiz-pick-collapse', {
      prompt: bi('Лист размечен так, как в задании: обе диагонали и горизонтальная средняя линия. Что получится, если сложить его сразу по всем трём сгибам?', 'The sheet is creased as in the task: both diagonals and the horizontal middle line. What do you get if you fold it along all three creases at once?'),
      figure: ops(CREASES, 'state', RED),
      options: [
        yes({ pic: ops([...CREASES, collapse({ creases: [{ line: L.diag('a') }, { line: L.diag('b') }, { line: L.through(P.mid('left'), P.mid('right')) }] })], 'state', RED) }, bi('Средняя линия складывается внутрь, диагонали ложатся рёбрами, и лист собирается в треугольник: это бомбочка.', 'The middle line folds inside, the diagonals become the edges, and the sheet collapses into a triangle: this is the waterbomb base.')),
        no({ pic: ops([...CREASES, valley({ line: L.crease('middle'), moving: P.corner('bl') })], 'state', RED) }, bi('Здесь лист сложили только по средней линии, а диагонали остались незадействованными.', 'Here the sheet is folded only along the middle line, and the diagonals are left unused.')),
        no({ pic: after('origami.base.preliminary', 'last') }, bi('Для предварительной базовой формы нужны обе средние линии, а в этом листе намечена только одна.', 'The preliminary base needs both middle lines, and this sheet has only one.')),
      ],
    }),
    quiz('quiz-collapse', 'origami.q.m05-collapse-why'),
  ],
};
