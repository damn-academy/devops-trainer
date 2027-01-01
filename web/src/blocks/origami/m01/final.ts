// Lesson 5 of module 1, the final lesson (plan §7, module 1, lesson 5): the
// module review with engine pictures (a step and the paper it gives, the
// next step of the cup, a step of the cat face with its usual mistake) and
// the way to the module exam.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem, WidgetSection } from '../../../core/types';
import { foldUnfold, mountain, valley } from '../../../engine/fold/ops';
import { L, P } from '../../../engine/fold/refs';
import { BLOCK, text } from './kit';
import { S1, src } from './sources';

/** The module review asks with engine pictures (fold.pick, fold.predict). */
export const M01_FINAL_QUIZ: QuizItem[] = [];

const CUP = 'origami.model.cup';
const DIAG = L.through(P.paper(0, 1), P.paper(1, 0));
const w = (id: string, widget: string, props: unknown, step: WidgetSection['step']): WidgetSection => ({ id, kind: 'widget', widget, step, props });

export const m01Final: Lesson = {
  id: 'origami.diagrams-final',
  block: BLOCK,
  title: bi('Итог модуля: читаем схему без подсказок', 'Module review: reading a diagram without help'),
  summary: bi(
    'Короткая проверка по всему модулю на рисунках: прочитать шаг, выбрать следующий шаг стаканчика и предсказать шаг мордочки кошки. После него — экзамен модуля.',
    'A short picture check on the whole module: read a step, choose the next step of the cup and predict a step of the cat face. The module exam comes after it.',
  ),
  introduces: [],
  uses: ['origami.notation', 'origami.valley', 'origami.mountain', 'origami.arrow-mountain', 'origami.diagram-step'],
  tier: 'core',
  minutes: 15,
  sources: src([S1.yrSystem]),
  sections: [
    text(
      'hook',
      'За модуль вы прошли путь от первого сгиба до семи моделей на настоящей бумаге. Теперь проверьте, читаете ли вы схему без подсказок: в каждом вопросе ниже нарисован шаг или модель, и нужно выбрать рисунок, который получится, если сложить по схеме.',
      'Over this module you went from the first fold to seven models on real paper. Now check that you read a diagram without guidance: each question below shows a step or a model, and you pick the picture you get by folding as the diagram says.',
      'hook',
    ),
    w(
      'pick-symbol-result',
      'fold.pick',
      {
        id: 'origami.q.m01f-symbol-result',
        prompt: bi('Квадрат лежит белой стороной вверх. Какой станет бумага после этого шага?', 'A square lies white side up. What does the paper look like after this step?'),
        figure: { ops: [mountain({ line: DIAG, moving: P.corner('tr') })], as: 'diagram' },
        options: [
          { pic: { ops: [mountain({ line: DIAG, moving: P.corner('tr') })], as: 'state' }, correct: true, why: bi('Штрих с двумя точками и полый наконечник: правый верхний угол ушёл назад, сверху остался белый треугольник.', 'A dash and two dots and a hollow head: the top right corner went behind, leaving a white triangle on top.') },
          { pic: { ops: [valley({ line: DIAG, moving: P.corner('tr') })], as: 'state' }, why: bi('Цветной треугольник получается при сгибе долиной, когда угол ложится сверху.', 'A coloured triangle comes from a valley fold, when the corner comes over the top.') },
          { pic: { ops: [foldUnfold({ line: DIAG, moving: P.corner('tr') })], as: 'state' }, why: bi('Развёрнутый лист с линией сгиба получается, когда стрелка просит сложить и развернуть.', 'An opened sheet with a crease comes when the arrow asks you to fold and unfold.') },
        ],
      },
      'exit',
    ),
    w(
      'pick-cup-next',
      'fold.pick',
      {
        id: 'origami.q.m01f-cup-next',
        prompt: bi('Так выглядит стаканчик после третьего шага. Какой шаг схемы делают следующим?', 'This is the cup after step 3. Which diagram step comes next?'),
        figure: { model: CUP, step: 3, as: 'state' },
        options: [
          { pic: { model: CUP, step: 4, as: 'diagram' }, correct: true, why: bi('Правый угол уже лежит на левой стороне, теперь так же переносят левый угол.', 'The right corner already lies on the left side; now the left corner is carried across in the same way.') },
          { pic: { model: CUP, step: 5, as: 'diagram' }, why: bi('Клапан опускают, когда перенесены оба угла, а левый угол ещё на месте.', 'The flap is folded down once both corners are across, and the left corner is still in place.') },
          { pic: { model: CUP, step: 3, as: 'diagram' }, why: bi('Этот шаг уже сделан: правый угол лежит на левой стороне.', 'This step is done already: the right corner lies on the left side.') },
        ],
      },
      'exit',
    ),
    w('predict-cat', 'fold.predict', { id: 'origami.q.m01f-predict-cat', model: 'origami.model.cat-face', step: 2, prompt: bi('Вот третий шаг мордочки кошки. Какой станет модель после него?', 'Here is the third step of the cat face. What will the model look like after it?') }, 'exit'),
    {
      id: 'to-exam',
      kind: 'callout',
      tone: 'note',
      step: 'exit',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'Экзамен состоит из четырёх заданий: прочитать шаг и выбрать, какой станет бумага, найти шаг с нужным движением, предсказать шаг модели и сложить первые шаги модели на виртуальном листе без подсказок. Чтобы сдать его, нужно набрать 70\u00a0% и выполнить последнее задание. Если не получится, через сутки можно пересдать с другими вариантами заданий.',
        'The exam has four tasks: read a step and pick what the paper becomes, find the step with a given movement, predict a step of a model and fold the first steps of a model on the virtual sheet without guidance. To pass it you need 70\u00a0% and the last task done. If it does not work out, you can retake it a day later with other variants of the tasks.',
      ),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/origami.exam.m01' },
    },
  ],
};
