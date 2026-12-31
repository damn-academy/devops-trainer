// The exam of module 1 (plan §5, module 1): fix a program (critical, 35),
// write a program with a computation (30), predict the output (20) and a
// beyond task, abs() or max() from the built-in help (15). Every task is a
// pool of four variants, so a retake gives another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { examTab, examTask, predict } from '../shared';
import { BEYOND, CALC, FIX } from './tasks';

const PREDICT: ExamTask[] = [
  ['a', 'print(7 * 8)\nprint(100 / 8)\n'],
  ['b', 'print(2 + 3 * 4)\nprint(60 / 4)\n'],
  ['c', 'print(24 * 7, 1200 - 1)\n'],
  ['d', 'print(5 * 5 * 5)\nprint(9 / 3)\n'],
].map(([k, src]) => ({
  id: `csintro.exam.m01.predict-${k}`,
  weight: 20,
  pool: 'predict',
  kind: 'quiz',
  item: predict(`csintro.exam.m01.predict-${k}-q`, bi('Что напечатает эта программа? Впишите вывод так, как он появится в панели, строку за строкой.', 'What will this program print? Write the output line by line, exactly as it will appear in the panel.'), src, { concepts: ['csintro.print'] }),
}));

export const M01_EXAM: Exam = {
  id: 'csintro.exam.m01',
  block: 'csintro',
  title: bi('Экзамен модуля 1', 'Module 1 exam'),
  intro: bi(
    'В экзамене четыре задания: исправить сломанную программу, написать программу с расчётом, предсказать вывод и разобраться со встроенной функцией Python по её справке. Программы пишутся в редакторах над списком заданий, и запускать их можно сколько угодно раз. Задание на исправление программы обязательное: без него экзамен не засчитывается, даже если остальные задания решены.',
    'The exam has four tasks: fix a broken program, write a program with a calculation, predict an output and work out a built-in Python function from its help. Programs are written in the editors above the list of tasks, and you can run them as many times as you like. The task of fixing a program is required: without it the exam does not count, even if all the other tasks are solved.',
  ),
  minutes: 30,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab([...FIX, ...CALC, ...BEYOND]),
  tasks: [
    ...FIX.map((t) => examTask(t, { weight: 35, critical: true, pool: 'fix', concepts: ['csintro.error-message'], prompt: t.prompt })),
    ...CALC.map((t) => examTask(t, { weight: 30, pool: 'calc', concepts: ['csintro.program'], prompt: t.prompt })),
    ...PREDICT,
    ...BEYOND.map((t) => examTask(t, { weight: 15, beyond: true, pool: 'beyond', concepts: ['csintro.program'], prompt: t.prompt })),
  ],
  explain: [
    {
      id: 'csintro.exam.m01.explain-computation',
      prompt: bi('Объясните, почему про программу, которая раскладывает заказы по маршрутам, нельзя сказать, что она понимает, что такое заказ.', 'Explain why a program that divides orders among routes cannot be said to understand what an order is.'),
      keyPoints: [
        bi('Вычисление — это преобразование символов по правилам.', 'Computation is transforming symbols by rules.'),
        bi('Машина сверяет символы с правилами и не нуждается в их смысле.', 'The machine matches symbols against rules and does not need their meaning.'),
        bi('Смысл символам придаёт человек, который составил правила.', 'The person who made the rules gives the symbols their meaning.'),
      ],
    },
  ],
};

export const M01_EXAMS: Exam[] = [M01_EXAM];
