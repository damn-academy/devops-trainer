// The exam of module 6 «Функции и абстракция» (csintro.exam.m06): a function
// written from its description and checked on hidden tests (critical), the
// call stack labelled at a moment of the run, tests that catch a wrong
// implementation, `sorted` with `key` or `reverse` found in the
// documentation (beyond the course), and abstraction explained.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { examTab, examTask } from '../shared';
import { EXAM_ABSTRACTION, STACK_LABEL_EXAM, STACK_LABEL_EXAM2 } from './quiz';
import { EXAM_FN, EXAM_MUT, EXAM_SORTED } from './tasks';

const fnPrompt = bi(
  'Напишите функцию по описанию в редакторе этого задания. Проверка вызывает её на скрытых входах, в том числе на границах, поэтому прежде чем нажать «Проверить», испытайте функцию сами на крайних значениях.',
  'Write the function described in this task’s editor. The check calls it on hidden inputs, including the edges, so before you press Check, try the extreme values yourself.',
);
const mutPrompt = bi(
  'Напишите тестовую функцию в редакторе этого задания. Проверка запустит её на верной реализации и на нескольких неверных: верную она должна пропустить, а каждую неверную поймать.',
  'Write the test function in this task’s editor. The check runs it on the correct implementation and on several wrong ones: it must let the correct one pass and catch every wrong one.',
);
const sortedPrompt = bi(
  'Этой возможности функции `sorted` в курсе не было. Найдите её в документации Python и решите задачу в редакторе этого задания.',
  'The course has not covered this feature of the function `sorted`. Find it in the Python documentation and solve the task in this task’s editor.',
);

export const M06_EXAM: Exam = {
  id: 'csintro.exam.m06',
  block: 'csintro',
  title: bi('Экзамен модуля 6: функции и абстракция', 'Module 6 exam: functions and abstraction'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы написать функцию по описанию, понимаете ли, что происходит со стеком вызовов во время работы программы, и умеете ли писать тесты, которые ловят ошибки. Одно задание требует найти в документации Python то, чего в курсе не было. Задание с функцией обязательное: без него экзамен не засчитывается, даже если остальные решены. Во время экзамена можно пользоваться встроенной справкой `help()` и документацией Python.',
    'The exam checks whether you can write a function from a description, whether you understand what happens to the call stack while a program runs, and whether you can write tests that catch mistakes. One task asks you to find in the Python documentation something the course has not covered. The function task is required: without it the exam does not count, even if the others are solved. During the exam you may use the built-in `help()` and the Python documentation.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  tasks: [
    ...EXAM_FN.map((t) => examTask(t, { weight: 35, critical: true, pool: 'function', prompt: fnPrompt, concepts: ['csintro.function', 'csintro.return-value'] })),
    { id: 'stack-a', weight: 20, pool: 'stack', kind: 'quiz', item: STACK_LABEL_EXAM },
    { id: 'stack-b', weight: 20, pool: 'stack', kind: 'quiz', item: STACK_LABEL_EXAM2 },
    ...EXAM_MUT.map((t) => examTask(t, { weight: 20, pool: 'tests', prompt: mutPrompt, concepts: ['csintro.assert', 'csintro.test-case'] })),
    ...EXAM_SORTED.map((t) => examTask(t, { weight: 15, beyond: true, pool: 'sorted', prompt: sortedPrompt, concepts: ['csintro.higher-order-function'], solutionTokens: ['key=len', 'reverse=True'] })),
    { id: 'abstraction', weight: 10, kind: 'quiz', item: EXAM_ABSTRACTION },
  ],
  inTab: examTab([...EXAM_FN, ...EXAM_MUT, ...EXAM_SORTED]),
  explain: [
    {
      id: 'abstraction',
      prompt: bi(
        'Объясните на примере функции из этого модуля, что такое абстракция и зачем она нужна программисту.',
        'Using a function from this module as an example, explain what abstraction is and why a programmer needs it.',
      ),
      keyPoints: [
        bi('Функцией пользуются, зная, что она получает и что возвращает, и не читая её тело.', 'A function is used by knowing what it takes and what it returns, without reading its body.'),
        bi('Это описание записывают в строку документации, и его показывает `help()`.', 'This description is written in the docstring, and `help()` shows it.'),
        bi('Тело функции можно переписать, и места вызова этого не заметят, если функция делает то же самое.', 'The body of the function can be rewritten, and the calling places will not notice as long as the function does the same thing.'),
        bi('Например, `clock(t)` превращает минуты от полуночи в запись 7:05, и табло неважно, как функция это считает.', 'For example, `clock(t)` turns minutes since midnight into the text 7:05, and the screen does not care how it computes that.'),
      ],
    },
  ],
};
