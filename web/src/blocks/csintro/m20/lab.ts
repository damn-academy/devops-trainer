// Lab 20.L «Калькулятор и компилятор» (csintro.m20.lab-calc): the learner's
// calculator — tokenizer, parser and interpreter — matches Python's eval on
// 100 random expressions (goal 1), and the compiler with brackets writes
// programs for the toy computer of module 17 that give the right value in the
// cell result on 30 random expressions, run on the machine engine by the
// layer csintro.toycpu (goal 2).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, text } from '../shared';
import { R } from './refs';
import { LAB_CALC, LAB_COMPILE } from './tasks';
import { uses } from './uses';

export const LAB: Lesson = {
  id: 'csintro.m20.lab-calc',
  block: 'csintro',
  title: bi('Лабораторная: калькулятор и компилятор', 'Lab: a calculator and a compiler'),
  summary: bi(
    'Бухгалтерии рынка нужен калькулятор, который считает строки с числами, знаками и скобками так же, как Python, и компилятор, который переводит такие строки в программы для игрушечного компьютера. Калькулятор сверяется с функцией `eval` на ста случайных выражениях, а программы компилятора запускаются на игрушечном компьютере.',
    'The market’s accounts office needs a calculator that computes strings of numbers, signs and brackets the same way Python does, and a compiler that translates such strings into programs for the toy computer. The calculator is compared with the function `eval` on a hundred random expressions, and the compiler’s programs are run on the toy computer.'),
  introduces: [],
  uses: uses('tokenizer', 'grammar', 'parse-tree', 'interpreter', 'compiler', 'recursion', 'assembly-language', 'instruction'),
  tier: 'core',
  minutes: 60,
  sources: { ru: [R.dragon], en: [R.dragon] },
  sections: [
    text('situation',
      'Бухгалтерия рынка Брегенца-на-Лете сводит счета торговцев, и в таблицах у неё строки вроде `120 * 3 + 40 * (5 - 1)`. Вам поручили две программы. Первая — калькулятор, который считает такие строки и ни в одной не расходится с Python. Вторая — компилятор для старого счётного автомата рынка, который устроен как игрушечный компьютер модуля 17: он умеет только складывать и вычитать, поэтому в его выражениях нет умножения и деления, зато есть скобки.',
      'The accounts office of the Bregenz-on-Lethe market settles the traders’ accounts, and its tables hold strings like `120 * 3 + 40 * (5 - 1)`. You have been given two programs to write. The first is a calculator that computes such strings and never disagrees with Python. The second is a compiler for the market’s old counting machine, which works like the toy computer of module 17: it can only add and subtract, so its expressions have no multiplication or division, but they do have brackets.',
      'hook'),
    text('calc-intro',
      'Соберите калькулятор из функций уроков 20.2 и 20.3. Проверка сравнит его с `eval` на ста случайных выражениях, и среди них будут такие, где важны старшинство знаков, скобки и порядок одинаковых знаков, как в `20 / 4 / 5`.',
      'Assemble the calculator from the functions of lessons 20.2 and 20.3. The check compares it with `eval` on a hundred random expressions, and among them there will be some where the priority of signs, brackets and the order of equal signs matter, as in `20 / 4 / 5`.',
      'practice'),
    code('calc', LAB_CALC, { step: 'practice' }),
    text('compile-intro',
      'Теперь компилятор. В уроке 20.3 правая часть узла всегда была числом, а теперь это может быть целое поддерево. Вспомните программу для `50 - (20 - 5)`, которую вы выполняли на машине в уроке: правая часть вычисляется первой и сохраняется во временной ячейке. Если внутри правой части снова скобки, ей самой нужна ещё одна временная ячейка, поэтому `gen` получает номер первой свободной.',
      'Now the compiler. In lesson 20.3 the right part of a node was always a number, and now it may be a whole subtree. Recall the program for `50 - (20 - 5)` that you ran on the machine in the lesson: the right part is computed first and saved in a temporary cell. If the right part has brackets inside again, it needs one more temporary cell of its own, so `gen` receives the number of the first free one.',
      'practice'),
    code('compile', LAB_COMPILE, { step: 'practice' }),
  ],
};
