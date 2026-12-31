// The exam of module 1 (plan §7, module 1, lesson 5; §10 for module exams):
// four tasks, weights sum to 100, the last one critical, pass mark 70%,
// every task in a pool of two variants so a retake after 24 hours gets the
// other one. Every task is done on the exam board with engine pictures and
// the virtual sheet: read a step and pick the paper it gives, pick the step
// that asks for a movement, predict a step of a model, and fold a model's
// first steps on the sheet without guidance.

import { bi, type Bi } from '../../../core/i18n';
import type { ConceptId, Exam } from '../../../core/types';
import { foldUnfold, mountain, rotate, turnOver, valley } from '../../../engine/fold/ops';
import { L, P } from '../../../engine/fold/refs';
import { toExam } from '../exams/adapter';
import type { FoldItem, FoldTask } from '../exams/types';
import { BLOCK } from './kit';

const HALF_V = L.through(P.paper(0.5, 0), P.paper(0.5, 1));
const DIAG = L.through(P.paper(0, 1), P.paper(1, 0));
const PICK_GOAL = bi('Выбран верный рисунок.', 'The right picture is chosen.');

interface Def {
  id: string;
  weight: number;
  pool: string;
  critical?: boolean;
  /** A step the lessons never asked about: the share of transfer the exam linter wants. */
  beyond?: boolean;
  title: Bi;
  prompt: Bi;
  goal: Bi;
  concepts: ConceptId[];
  fold: FoldItem;
}
const task = ({ critical, beyond, ...t }: Def): FoldTask => ({ ...t, ...(critical ? { critical } : {}), ...(beyond ? { beyond } : {}) });
const pick = (props: Record<string, unknown>): FoldItem => ({ widget: 'fold.widget', mount: 'fold.pick', props });

export const M01_EXAM: Exam = toExam({
  id: 'origami.exam.m01',
  block: BLOCK,
  title: bi('Экзамен модуля 1: язык схем', 'Module 1 exam: the language of diagrams'),
  intro: bi(
    'Четыре задания проверяют, как вы читаете схемы оригами и складываете по ним: по шагу схемы нужно выбрать, какой станет бумага, найти шаг, который просит нужное движение, предсказать шаг модели и сложить первые шаги модели на виртуальном листе без подсказок. Квадрат под рукой поможет проверить себя. Чтобы сдать экзамен, нужно набрать 70\u00a0% и выполнить последнее задание.',
    'Four tasks check how you read origami diagrams and fold from them: from a diagram step you pick what the paper becomes, find the step that asks for a given movement, predict a step of a model and fold the first steps of a model on the virtual sheet without guidance. A square at hand helps you check yourself. To pass you need 70\u00a0% and the last task done.',
  ),
  minutes: 20,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    task({
      id: 'fold-a',
      weight: 20,
      pool: 'fold',
      title: bi('Что даст шаг', 'What the step gives'),
      prompt: bi('Квадрат лежит белой стороной вверх. Прочитайте шаг схемы и выберите, какой станет бумага.', 'A square lies white side up. Read the diagram step and choose what the paper becomes.'),
      goal: PICK_GOAL,
      concepts: ['origami.valley', 'origami.notation'],
      fold: pick({
        prompt: bi('Какой станет бумага после этого шага?', 'What does the paper look like after this step?'),
        figure: { ops: [valley({ line: HALF_V, moving: P.paper(0.1, 0.5) })], as: 'diagram' },
        options: [
          { pic: { ops: [valley({ line: HALF_V, moving: P.paper(0.1, 0.5) })], as: 'state' }, correct: true, why: bi('Левая половина легла сверху и показала цветную сторону.', 'The left half came over the top and showed the coloured side.') },
          { pic: { ops: [mountain({ line: HALF_V, moving: P.paper(0.1, 0.5) })], as: 'state' }, why: bi('Так выглядит сгиб горой: половина ушла назад, и сверху осталась белая сторона.', 'That is a mountain fold: the half went behind, and the white side stayed on top.') },
          { pic: { ops: [foldUnfold({ line: HALF_V, moving: P.paper(0.1, 0.5) })], as: 'state' }, why: bi('Так выглядит лист, сложенный и развёрнутый обратно.', 'That is a sheet folded and opened out again.') },
        ],
      }),
    }),
    task({
      id: 'fold-b',
      weight: 20,
      pool: 'fold',
      title: bi('Что даст шаг', 'What the step gives'),
      prompt: bi('Квадрат лежит белой стороной вверх. Прочитайте шаг схемы и выберите, какой станет бумага.', 'A square lies white side up. Read the diagram step and choose what the paper becomes.'),
      goal: PICK_GOAL,
      concepts: ['origami.mountain', 'origami.notation'],
      fold: pick({
        prompt: bi('Какой станет бумага после этого шага?', 'What does the paper look like after this step?'),
        figure: { ops: [mountain({ line: DIAG, moving: P.corner('tr') })], as: 'diagram' },
        options: [
          { pic: { ops: [mountain({ line: DIAG, moving: P.corner('tr') })], as: 'state' }, correct: true, why: bi('Угол ушёл назад, и сверху остался белый треугольник.', 'The corner went behind, leaving a white triangle on top.') },
          { pic: { ops: [valley({ line: DIAG, moving: P.corner('tr') })], as: 'state' }, why: bi('Так выглядит сгиб долиной: угол лёг сверху цветной стороной.', 'That is a valley fold: the corner came over the top coloured side up.') },
          { pic: { ops: [mountain({ line: DIAG, moving: P.corner('bl') })], as: 'state' }, why: bi('Здесь назад ушёл другой угол, левый нижний, а стрелка начинается у правого верхнего.', 'Here the other corner, the bottom left one, went behind, but the arrow starts at the top right one.') },
        ],
      }),
    }),
    task({
      id: 'read-a',
      weight: 20,
      pool: 'read',
      title: bi('Какой шаг', 'Which step'),
      prompt: bi('Найдите шаг схемы, который просит сложить лист и сразу развернуть его.', 'Find the diagram step that asks you to fold the sheet and unfold it at once.'),
      goal: PICK_GOAL,
      concepts: ['origami.precrease', 'origami.notation'],
      fold: pick({
        prompt: bi('Какой шаг просит сложить и сразу развернуть?', 'Which step asks you to fold and unfold at once?'),
        options: [
          { pic: { ops: [foldUnfold({ line: DIAG, moving: P.corner('tr') })], as: 'diagram' }, correct: true, why: bi('Стрелка с двумя наконечниками: сложить и вернуть обратно.', 'An arrow with two heads: fold and bring back.') },
          { pic: { ops: [valley({ line: DIAG, moving: P.corner('tr') })], as: 'diagram' }, why: bi('Стрелка с одним залитым наконечником: сгиб долиной, лист остаётся сложенным.', 'An arrow with one filled head: a valley fold, the sheet stays folded.') },
          { pic: { ops: [mountain({ line: DIAG, moving: P.corner('tr') })], as: 'diagram' }, why: bi('Полый наконечник: сгиб горой, лист остаётся сложенным.', 'A hollow head: a mountain fold, the sheet stays folded.') },
        ],
      }),
    }),
    task({
      id: 'read-b',
      weight: 20,
      pool: 'read',
      title: bi('Какой шаг', 'Which step'),
      prompt: bi('Найдите шаг схемы, который просит перевернуть модель.', 'Find the diagram step that asks you to turn the model over.'),
      goal: PICK_GOAL,
      concepts: ['origami.turn-over', 'origami.notation'],
      fold: pick({
        prompt: bi('Какой шаг просит перевернуть модель?', 'Which step asks you to turn the model over?'),
        options: [
          { pic: { ops: [valley({ line: HALF_V, moving: P.paper(0.1, 0.5) }), turnOver()], as: 'diagram' }, correct: true, why: bi('Петля со стрелкой означает переворот.', 'A looped arrow means turning over.') },
          { pic: { ops: [valley({ line: HALF_V, moving: P.paper(0.1, 0.5) }), rotate({ deg: 90 })], as: 'diagram' }, why: bi('Круговая стрелка с градусами означает поворот на столе.', 'A circular arrow with degrees means rotating on the table.') },
          { pic: { ops: [valley({ line: HALF_V, moving: P.paper(0.1, 0.5) }), mountain({ line: L.through(P.paper(0.5, 0.5), P.paper(1, 0.5)), moving: P.paper(0.75, 0.9) })], as: 'diagram' }, why: bi('Это сгиб горой: часть модели уходит назад, но модель не переворачивают.', 'That is a mountain fold: part of the model goes behind, but the model is not turned over.') },
        ],
      }),
    }),
    task({
      id: 'predict-a',
      weight: 20,
      pool: 'predict',
      beyond: true,
      title: bi('Шаг стаканчика', 'A step of the cup'),
      prompt: bi('Перед вами шаг схемы стаканчика. Выберите рисунок с его результатом.', 'Here is a step of the cup diagram. Choose the picture of its result.'),
      goal: PICK_GOAL,
      concepts: ['origami.diagram-step'],
      fold: { widget: 'fold.predict', model: 'origami.model.cup', step: 4, count: 1 },
    }),
    task({
      id: 'predict-b',
      weight: 20,
      pool: 'predict',
      beyond: true,
      title: bi('Шаг тюльпана', 'A step of the tulip'),
      prompt: bi('Перед вами шаг схемы тюльпана. Выберите рисунок с его результатом.', 'Here is a step of the tulip diagram. Choose the picture of its result.'),
      goal: PICK_GOAL,
      concepts: ['origami.diagram-step'],
      fold: { widget: 'fold.predict', model: 'origami.model.tulip', step: 2, count: 1 },
    }),
    task({
      id: 'three-a',
      weight: 40,
      pool: 'three',
      critical: true,
      title: bi('Первые шаги стаканчика', 'The first steps of the cup'),
      prompt: bi('Сложите на виртуальном листе первые три шага стаканчика: поверните квадрат углом к себе, сложите его по диагонали в треугольник и перенесите правый угол на левую сторону. Подсказок нет, засчитывается состояние бумаги.', 'Fold the first three steps of the cup on the virtual sheet: turn the square corner towards you, fold it along the diagonal into a triangle and carry the right corner across to the left side. There is no guidance; the state of the paper counts.'),
      goal: bi('Бумага сложена как стаканчик после третьего шага.', 'The paper is folded like the cup after step 3.'),
      concepts: ['origami.valley', 'origami.landmark'],
      fold: { widget: 'fold.task', start: 'square', goal: { model: 'origami.model.cup', step: 3 }, reference: 'origami.model.cup steps 1–3' },
    }),
    task({
      id: 'three-b',
      weight: 40,
      pool: 'three',
      critical: true,
      title: bi('Первые шаги мордочки собаки', 'The first steps of the dog face'),
      prompt: bi('Сложите на виртуальном листе первые три шага мордочки собаки: поверните квадрат углом к себе, сложите его по диагонали в треугольник вершиной вниз и опустите левый угол ухом. Подсказок нет, засчитывается состояние бумаги.', 'Fold the first three steps of the dog face on the virtual sheet: turn the square corner towards you, fold it along the diagonal into a triangle pointing down and bring the left corner down as an ear. There is no guidance; the state of the paper counts.'),
      goal: bi('Бумага сложена как мордочка собаки после третьего шага.', 'The paper is folded like the dog face after step 3.'),
      concepts: ['origami.valley', 'origami.landmark'],
      fold: { widget: 'fold.task', start: 'square', goal: { model: 'origami.model.dog-face', step: 3 }, reference: 'origami.model.dog-face steps 1–3' },
    }),
  ],
});
