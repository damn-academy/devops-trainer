// From the course's exam data to the platform's Exam. Fold tasks go through
// the existing in-tab mechanism (Exam.inTab, used by the lab exams): the exam
// board (exams/board.ts) shows the drawn fold tasks with the engine's widgets
// and reports, as facts of one «machine» `paper`, which of them are solved;
// each fold task becomes a task of kind `real` whose single goal reads that
// fact. When the platform gets a widget kind of exam task (request R-P14-3),
// only this file changes.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts } from '../../../core/types';
import { BOARD_WIDGET, type BoardItem, type BoardFacts } from './board-types';
import { isFoldTask, type FoldTask, type OrigamiExamDef } from './types';

/** The paper's facts as the exam page passes them to a goal without `on`: `{ machines: { paper } }`. */
export function solvedIn(f: Facts, id: string): boolean {
  const all = f as unknown as { machines?: Record<string, BoardFacts | undefined> } & Partial<BoardFacts>;
  const paper = all.machines?.paper ?? (all.fold ? (all as BoardFacts) : undefined);
  return !!paper?.fold?.[id]?.solved;
}

const HOW: Bi[] = [
  bi(
    'Каждое задание со складыванием находится на доске заданий над списком: там его условие, лист и кнопки движка. Складывайте, отменяйте и начинайте заново сколько угодно раз.',
    'Every folding task is on the task board above the list: its statement, the sheet and the engine’s controls. Fold, undo and start again as often as you like.',
  ),
  bi(
    'Засчитывается состояние бумаги, а не последовательность действий: любой путь, который приводит к нужному состоянию, засчитан. Как только состояние достигнуто, в карточке задания ниже появляется отметка.',
    'The state of the paper counts, not the sequence of moves: any path that reaches the required state is accepted. As soon as the state is reached, the task’s card below is marked.',
  ),
  bi(
    'В задании «предскажите шаги» засчитывается первый выбранный ответ на каждом шаге, поэтому выбирайте, когда уверены.',
    'In a «predict the steps» task the first answer chosen at each step counts, so choose when you are sure.',
  ),
];

function realTask(t: FoldTask): ExamTask {
  const { id, weight, critical, beyond, pool } = t;
  return {
    id,
    weight,
    ...(critical ? { critical } : {}),
    ...(beyond ? { beyond } : {}),
    ...(pool ? { pool } : {}),
    kind: 'real',
    real: {
      prompt: bi(`«${t.title.ru}». Это задание выполняется на доске заданий выше, в карточке с тем же названием.`, `“${t.title.en}”. This task is done on the task board above, in the card of the same name.`),
      concepts: t.concepts,
      goals: [{ id: 'solved', label: t.goal, check: { when: (f: Facts) => solvedIn(f, id) } }],
    },
  };
}

export function boardItem(t: FoldTask): BoardItem {
  return { id: t.id, title: t.title, prompt: t.prompt, fold: t.fold };
}

/** The platform's Exam for a course exam: fold tasks become `real` tasks judged on the board's facts. */
export function toExam(def: OrigamiExamDef): Exam {
  const folds = def.tasks.filter(isFoldTask);
  const tasks = def.tasks.map((t) => (isFoldTask(t) ? realTask(t) : t));
  return {
    ...def,
    tasks,
    ...(folds.length ? { inTab: { widget: BOARD_WIDGET, props: { items: folds.map(boardItem) }, how: HOW } } : {}),
  };
}
