// Module exam of module 13 (origami.exam.m13). It runs in the tab: the
// widget fold.exam shows one virtual sheet per task (props.construct, the
// tasks of EXAM_TASKS) and reports, for the machine `fold`, the facts
// `fold[<task id>] = { solved, folds }`. The goals below read them. Tasks
// that share a pool are variants; the critical task is a point in no more
// folds than the reference solution.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, Facts, RealGoal } from '../../../core/types';
import { EXAM_TASKS } from './tasks';

/** The state of one construction as fold.exam reports it. */
export interface FoldFact {
  solved: boolean;
  folds: number;
}

/** The construction facts of a task, whether `check` sees the machine `fold` or all machines. */
export function foldFact(f: Facts, taskId: string): FoldFact | undefined {
  const own = f.fold as Record<string, FoldFact> | undefined;
  const all = (f.machines as Record<string, Facts> | undefined)?.fold?.fold as Record<string, FoldFact> | undefined;
  return (own ?? all)?.[taskId];
}

const byId = (id: string) => {
  const t = EXAM_TASKS.find((x) => x.id === id);
  if (!t) throw new Error(`exam m13: no task ${id}`);
  return t;
};

const solved = (taskId: string, label: Bi): RealGoal => ({
  id: 'solved',
  label,
  on: 'fold',
  check: { when: (f) => foldFact(f, taskId)?.solved === true },
});

const minimal = (taskId: string, label: Bi): RealGoal => {
  const limit = byId(taskId).reference.length;
  return {
    id: 'minimal',
    label,
    on: 'fold',
    check: {
      when: (f) => { const s = foldFact(f, taskId); return !!s && s.solved && s.folds <= limit; },
      fail: [{ if: (f) => { const s = foldFact(f, taskId); return !!s && s.solved && s.folds > limit; }, say: bi(`Точка построена, но складок больше, чем нужно: эталонное решение обходится ${limit} складками.`, `The point is built, but with more folds than needed: the reference solution takes ${limit} folds.`), concept: 'origami.huzita-justin' }],
    },
  };
};

const real = (id: string, weight: number, taskId: string, goals: RealGoal[], extra: Partial<ExamTask> = {}): ExamTask => {
  const t = byId(taskId);
  return { id, weight, kind: 'real', real: { prompt: t.prompt, concepts: t.concepts, goals }, ...extra } as ExamTask;
};

const POINT_GOAL = bi('точка построена', 'the point is built');
const MIN_GOAL = bi('складок не больше, чем в эталонном решении', 'no more folds than in the reference solution');

export const M13_EXAM_TASKS: ExamTask[] = [
  real('quarter-a', 3, 'origami.c.exam-quarter-a', [solved('origami.c.exam-quarter-a', POINT_GOAL), minimal('origami.c.exam-quarter-a', MIN_GOAL)], { critical: true, pool: 'quarter' }),
  real('quarter-b', 3, 'origami.c.exam-quarter-b', [solved('origami.c.exam-quarter-b', POINT_GOAL), minimal('origami.c.exam-quarter-b', MIN_GOAL)], { critical: true, pool: 'quarter' }),
  real('abe-66', 3, 'origami.c.exam-abe-66', [solved('origami.c.exam-abe-66', bi('складка под углом 22° построена', 'the fold at 22° is built'))], { pool: 'abe' }),
  real('abe-48', 3, 'origami.c.exam-abe-48', [solved('origami.c.exam-abe-48', bi('складка под углом 16° построена', 'the fold at 16° is built'))], { pool: 'abe' }),
  real('fifth', 2, 'origami.c.exam-fifth', [solved('origami.c.exam-fifth', bi('точка 1/5 на нижнем крае построена', 'the 1/5 point on the bottom edge is built'))]),
  real('messer', 2, 'origami.c.exam-messer', [solved('origami.c.exam-messer', bi('точка ∛2 : 1 на левом крае построена', 'the ∛2 : 1 point on the left edge is built'))]),
];

export const M13_EXAM_EXPLAIN: ExamExplain[] = [
  {
    id: 'why-o6',
    pool: 'why-o6',
    prompt: bi('Объясните коллеге, почему складыванием можно разделить угол на три равные части, а циркулем и линейкой нельзя.', 'Explain to a colleague why folding can divide an angle into three equal parts while compass and straightedge cannot.'),
    keyPoints: [
      bi('Циркуль и линейка решают только линейные и квадратные уравнения, поэтому строят лишь числа из квадратных корней.', 'Compass and straightedge solve only linear and quadratic equations, so they construct only numbers made of square roots.'),
      bi('cos 20° — корень неприводимого уравнения 8x³ − 6x − 1 = 0, и квадратными корнями его не записать (Ванцель, 1837).', 'cos 20° is a root of the irreducible equation 8x³ − 6x − 1 = 0 and cannot be written with square roots (Wantzel, 1837).'),
      bi('Операция О6 кладёт две точки на две линии сразу, её условие — кубическое уравнение, поэтому она находит такие корни.', 'Operation O6 lays two points on two lines at once; its condition is a cubic equation, so it finds such roots.'),
    ],
  },
  {
    id: 'why-o6-parabolas',
    pool: 'why-o6',
    prompt: bi('Объясните, почему у операции О6 бывает до трёх решений и как это связано с тем, что она сильнее циркуля.', 'Explain why operation O6 can have up to three solutions and how this relates to it being stronger than the compass.'),
    keyPoints: [
      bi('Складки, которые кладут точку на линию, касаются параболы с этой точкой в фокусе и линией в директрисе.', 'The folds that lay a point on a line are tangent to the parabola with that point as focus and that line as directrix.'),
      bi('О6 ищет общую касательную двух парабол, а таких касательных до трёх: это корни кубического уравнения.', 'O6 looks for a common tangent of two parabolas, and there are up to three: these are the roots of a cubic equation.'),
      bi('Циркуль даёт пересечение окружности с прямой, то есть квадратное уравнение с двумя корнями, и кубические корни ему недоступны.', 'The compass gives a circle meeting a line, a quadratic with two roots, and cube roots are beyond it.'),
    ],
  },
  {
    id: 'cube-vs-circle',
    prompt: bi('Удвоение куба бумага решает, а квадратуру круга нет. Объясните разницу.', 'Paper solves doubling the cube but not squaring the circle. Explain the difference.'),
    keyPoints: [
      bi('Ребро удвоенного куба — корень уравнения x³ − 2 = 0, а кубические уравнения решает складка О6.', 'The edge of the doubled cube is a root of x³ − 2 = 0, and the O6 fold solves cubics.'),
      bi('Число π не служит корнем ни одного многочлена с рациональными коэффициентами, и ни одна из семи операций его не строит.', 'π is not a root of any polynomial with rational coefficients, and none of the seven operations constructs it.'),
    ],
  },
];

export const M13_EXAM: Exam = {
  id: 'origami.exam.m13',
  block: 'origami',
  title: bi('Экзамен модуля 13: построения складыванием', 'Module 13 exam: constructions by folding'),
  intro: bi(
    'Четыре задачи на виртуальном листе в этой вкладке. У каждой задачи свой лист и своя цель; засчитывается построенная цель, а в первой задаче ещё и число складок, которое не должно превышать эталонное. Подсказок на экзамене нет, и задачи решаются только складками на листе. Экзамен засчитан, если набрано 70 баллов из 100 и решена первая задача за минимальное число складок. В конце три вопроса «объясните», они не влияют на оценку и показывают, готовы ли вы рассказать о предмете на собеседовании.',
    'Four tasks on a virtual sheet in this tab. Each task has its own sheet and its own goal; the goal built counts, and in the first task so does the fold count, which must not exceed the reference. The exam gives no hints, and the tasks are solved only by folding on the sheet. The exam passes with 70 points of 100 and the first task solved in the minimal number of folds. At the end come three «explain» questions; they do not affect the mark and show whether you are ready to talk about the subject in an interview.',
  ),
  minutes: 30,
  pass: 0.7,
  allowedDocs: [],
  tasks: M13_EXAM_TASKS,
  explain: M13_EXAM_EXPLAIN,
  inTab: {
    widget: 'fold.exam',
    props: { construct: EXAM_TASKS },
    how: [
      bi('Над задачами открыт лист той задачи, которую вы выбрали; переключайтесь между задачами вкладками над листом.', 'Above the tasks is the sheet of the task you selected; switch between tasks with the tabs above the sheet.'),
      bi('Складывайте, как в уроках: выберите операцию и щёлкните точки и линии. Кнопка «Отменить» убирает последнюю складку, и в задаче на минимальное решение считаются складки, которые остались на листе.', 'Fold as in the lessons: choose an operation and click points and lines. «Undo» removes the last fold, and the minimal-solution task counts the folds left on the sheet.'),
      bi('Задача засчитывается, как только цель появилась на листе; кнопка «Сдать экзамен» внизу фиксирует результат.', 'A task counts as soon as its goal appears on the sheet; the «Submit the exam» button at the bottom records the result.'),
    ],
  },
};
