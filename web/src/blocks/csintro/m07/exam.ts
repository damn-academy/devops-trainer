// The exam of module 7 «Рекурсия» (csintro.exam.m07): a recursive function
// written from its description and checked on hidden tests (critical), the
// output of a tree recursion predicted, functools.lru_cache found in the
// documentation (beyond the course, offline page in docs.ts), and the base
// case explained.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { examTab, examTask } from '../shared';
import { EXAM_PREDICT_A, EXAM_PREDICT_B } from './quiz';
import { EXAM_CACHE, EXAM_REC } from './tasks';

const recPrompt = bi(
  'Напишите рекурсивную функцию по описанию в редакторе этого задания. Проверка вызывает её на скрытых входах, в том числе на самых маленьких, и требует, чтобы функция вызывала саму себя.',
  'Write the recursive function described in this task’s editor. The check calls it on hidden inputs, the smallest ones included, and requires the function to call itself.',
);
const cachePrompt = bi(
  'Декоратор `functools.lru_cache` курс не разбирал. Найдите его в документации Python и решите задачу в редакторе этого задания.',
  'The course has not covered the decorator `functools.lru_cache`. Find it in the Python documentation and solve the task in this task’s editor.',
);

export const M07_EXAM: Exam = {
  id: 'csintro.exam.m07',
  block: 'csintro',
  title: bi('Экзамен модуля 7: рекурсия', 'Module 7 exam: recursion'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы написать рекурсивную функцию по описанию и понимаете ли, в каком порядке идут вызовы древовидной рекурсии. Одно задание требует найти в документации Python то, чего в курсе не было. Задание с рекурсивной функцией обязательное: без него экзамен не засчитывается, даже если остальные задания решены. Документация Python открыта, пользоваться ею можно.',
    'The exam checks whether you can write a recursive function from a description and whether you understand the order of calls in a tree recursion. One task asks you to find in the Python documentation something the course has not covered. The recursive function task is required: without it the exam does not count, even if the other tasks are solved. The Python documentation is open, and you may use it.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  tasks: [
    ...EXAM_REC.map((t) => examTask(t, { weight: 45, critical: true, pool: 'recursive', prompt: recPrompt, concepts: ['csintro.recursion', 'csintro.base-case', 'csintro.recursive-case'] })),
    { id: 'tree-a', weight: 25, pool: 'tree', kind: 'quiz', item: EXAM_PREDICT_A },
    { id: 'tree-b', weight: 25, pool: 'tree', kind: 'quiz', item: EXAM_PREDICT_B },
    ...EXAM_CACHE.map((t) => examTask(t, { weight: 20, beyond: true, pool: 'cache', prompt: cachePrompt, concepts: ['csintro.memoization'], solutionTokens: ['lru_cache', 'cache'] })),
    {
      id: 'base',
      weight: 10,
      kind: 'quiz',
      item: {
        id: 'csintro.m07.exam-base',
        kind: 'mcq',
        prompt: bi('Функция `def f(n): return n * f(n - 1)` должна вычислять факториал. Что произойдёт при вызове `f(3)`?', 'The function `def f(n): return n * f(n - 1)` is meant to compute the factorial. What happens on the call `f(3)`?'),
        options: [
          { id: 'a', correct: true, text: bi('Вызовы f(2), f(1), f(0), f(−1) и дальше пойдут без конца, пока Python не остановит программу ошибкой `RecursionError`', 'The calls f(2), f(1), f(0), f(−1) and on go without end until Python stops the program with a `RecursionError`') },
          { id: 'b', text: bi('Функция вернёт 6', 'The function returns 6'), why: bi('Без базового случая ни один вызов не возвращает значение: каждый вызов ждёт ответа от следующего.', 'Without a base case no call returns a value: each call waits for an answer from the next one.') },
          { id: 'c', text: bi('Функция вернёт 0, потому что дойдёт до f(0)', 'The function returns 0 because it reaches f(0)'), why: bi('При n = 0 функция не останавливается: в ней нет условия, которое вернуло бы ответ без вызова.', 'At n = 0 the function does not stop: it has no condition that returns an answer without a call.') },
        ],
        concepts: ['csintro.base-case', 'csintro.recursion-depth'],
      },
    },
  ],
  inTab: examTab([...EXAM_REC, ...EXAM_CACHE]),
  explain: [
    {
      id: 'base-case',
      prompt: bi(
        'Объясните на примере функции из этого модуля, из каких двух частей состоит рекурсивная функция и почему без одной из них она не работает.',
        'Using a function from this module as an example, explain which two parts a recursive function consists of and why it does not work without one of them.',
      ),
      keyPoints: [
        bi('Базовый случай отвечает сразу, не вызывая функцию снова.', 'The base case answers at once, without calling the function again.'),
        bi('Рекурсивный шаг вызывает функцию для меньшей задачи того же вида и собирает ответ из её ответа.', 'The recursive case calls the function for a smaller task of the same kind and builds the answer from its answer.'),
        bi('Каждый рекурсивный вызов должен приближаться к базовому случаю.', 'Each recursive call must come closer to the base case.'),
        bi('Без базового случая кадры копятся в стеке, пока Python не остановит программу ошибкой RecursionError, когда их наберётся около тысячи.', 'Without a base case frames pile up on the stack until Python stops the program with a RecursionError when there are about a thousand of them.'),
      ],
    },
  ],
};
