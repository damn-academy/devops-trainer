// The exam of module 8 «Данные: строки, списки, словари и ссылки»
// (csintro.exam.m08): the state of memory after a program with references,
// labelled name by name (critical), the trainee's forecast fixed so that it
// leaves its input alone, collections.Counter found in the documentation
// (beyond the course, offline page in docs.ts), and aliasing explained.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { examTab, examTask, type CsTask } from '../shared';
import { MEM_B, MEM_C, SHARE_PREDICT, FINAL_ALIAS } from './quiz';
import { EXAM_COUNTER, FORECAST, WORD_COUNTS } from './tasks';

const counterPrompt = bi(
  'Этот инструмент в курсе не разбирали, поэтому найдите класс `collections.Counter` в документации Python и решите задачу в редакторе этого задания.',
  'The course has not covered this tool, so find the class `collections.Counter` in the Python documentation and solve the task in this task’s editor.',
);
const codePrompt = bi(
  'Решите задачу в редакторе этого задания. Проверка вызывает функцию на скрытых данных.',
  'Solve the task in this task’s editor. The check calls the function on hidden data.',
);

/** The exam variants of two lesson tasks, under their own ids so that the exam keeps its own editors. */
const asExam = (t: CsTask, id: string): CsTask => ({ ...t, id });
export const EXAM_CODE: CsTask[] = [asExam(FORECAST, 'csintro-m08-exam-forecast'), asExam({ ...WORD_COUNTS, tests: WORD_COUNTS.tests!.filter((x) => x.kind !== 'structure') }, 'csintro-m08-exam-words')];

export const M08_EXAM: Exam = {
  id: 'csintro.exam.m08',
  block: 'csintro',
  title: bi('Экзамен модуля 8: данные и ссылки', 'Module 8 exam: data and references'),
  intro: bi(
    'Экзамен проверяет, понимаете ли вы, куда ведут ссылки после программы со списками, умеете ли писать функции, которые не портят чужие данные, и умеете ли работать со словарями. Одно задание требует найти в документации Python то, чего в курсе не было. Задание о состоянии памяти обязательное: без него экзамен не засчитывается, даже если остальные задания решены. Документация Python открыта, пользоваться ею можно.',
    'The exam checks whether you understand where references lead after a program with lists, whether you can write functions that do not spoil someone else’s data, and whether you can work with dictionaries. One task asks you to find in the Python documentation something the course has not covered. The memory task is required: without it the exam does not count, even if the others are solved. The Python documentation is open, and you may use it.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  tasks: [
    { id: 'memory-b', weight: 35, critical: true, pool: 'memory', kind: 'quiz', item: MEM_B },
    { id: 'memory-c', weight: 35, critical: true, pool: 'memory', kind: 'quiz', item: MEM_C },
    { id: 'predict-a', weight: 15, pool: 'predict', kind: 'quiz', item: SHARE_PREDICT },
    { id: 'predict-b', weight: 15, pool: 'predict', kind: 'quiz', item: FINAL_ALIAS },
    ...EXAM_CODE.map((t) => examTask(t, { weight: 25, pool: 'code', prompt: codePrompt, concepts: ['csintro.list', 'csintro.dictionary'] })),
    ...EXAM_COUNTER.map((t) => examTask(t, { weight: 15, beyond: true, pool: 'counter', prompt: counterPrompt, concepts: ['csintro.dictionary'], solutionTokens: ['Counter'] })),
    {
      id: 'eq-is',
      weight: 10,
      kind: 'quiz',
      item: {
        id: 'csintro.m08.exam-eq-is',
        kind: 'mcq',
        prompt: bi('Функция получила список `items` и должна проверить, не передали ли ей тот самый список `stock`, а не его копию. Какое условие это проверяет?', 'A function got a list `items` and must check whether it was given the very list `stock` rather than a copy of it. Which condition checks this?'),
        options: [
          { id: 'a', correct: true, text: bi('`items is stock`', '`items is stock`') },
          { id: 'b', text: bi('`items == stock`', '`items == stock`'), why: bi('Выражение `items == stock` истинно и для копии с тем же содержимым, поэтому копию оно от самого списка не отличит.', 'The expression `items == stock` is true for a copy with the same contents too, so it cannot tell a copy from the list itself.') },
          { id: 'c', text: bi('`len(items) == len(stock)`', '`len(items) == len(stock)`'), why: bi('Длина ничего не говорит о том, один ли это объект.', 'The length says nothing about whether it is one object.') },
        ],
        concepts: ['csintro.reference'],
      },
    },
  ],
  inTab: examTab([...EXAM_CODE, ...EXAM_COUNTER]),
  explain: [
    {
      id: 'aliasing',
      prompt: bi(
        'Объясните на примере ошибки стажёра из этого модуля, почему изменился исходный список и как это исправить.',
        'Using the trainee’s bug from this module as an example, explain why the original list changed and how to fix it.',
      ),
      keyPoints: [
        bi('Имя хранит ссылку на объект, а присваивание `plan = counts` копирует ссылку, а не список.', 'A name holds a reference to an object, and the assignment `plan = counts` copies the reference, not the list.'),
        bi('После такого присваивания у одного списка два имени, и изменение через `plan` видно через `counts`.', 'After this assignment one list has two names, and a change through `plan` shows through `counts`.'),
        bi('Чтобы исправить ошибку, нужно создать отдельный список: вызвать `counts.copy()`, взять срез `counts[:]` или собрать новый список в цикле.', 'The fix is a separate list: `counts.copy()`, the slice `counts[:]` or a new list built in a loop.'),
        bi('Если внутри лежат списки или словари, поверхностной копии мало: их тоже нужно копировать.', 'If lists or dictionaries lie inside, a shallow copy is not enough: they need copying too.'),
      ],
    },
  ],
};
