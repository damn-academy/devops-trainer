// Lab 14.L «Конструктор машин» (csintro.m14.lab-tm): three machines checked
// by the tm engine on the tape and the state after the halt, so any table
// that does the job counts. Goal 1: add one to a binary number on 50 tapes
// (4 fixed, 46 drawn from the seed), halting in the accepting state `done`
// within 10 000 steps. Goal 2: recognise aⁿbⁿ. Goal 3: multiply two unary
// numbers.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { howto, text } from '../shared';
import { LAB_ANBN, LAB_INC, LAB_MUL } from './machines';
import { R } from './refs';
import { tmTask } from './tm';
import { uses } from './uses';

export const LAB: Lesson = {
  id: 'csintro.m14.lab-tm',
  block: 'csintro',
  title: bi('Лабораторная: конструктор машин', 'Lab: the machine builder'),
  summary: bi('В лабораторной вы строите три машины Тьюринга, и проверка прогоняет каждую на многих лентах: первая машина прибавляет единицу к двоичному числу, вторая распознаёт строки вида aⁿbⁿ, третья умножает два числа в унарной записи. Засчитывается любая таблица, которая оставляет на ленте верный ответ.', 'In this lab you build three Turing machines, and the check runs each of them on many tapes: the first adds one to a binary number, the second recognises strings of the form aⁿbⁿ, and the third multiplies two numbers in unary notation. Any table that leaves the right answer on the tape counts.'),
  introduces: [],
  uses: uses('turing-machine', 'tape', 'head', 'transition-table', 'halt', 'configuration', 'state', 'accept-reject', 'finite-automaton', 'binary-addition', 'carry'),
  tier: 'core',
  minutes: 60,
  sources: { ru: [R.sepTuring, R.turing1936], en: [R.sepTuring, R.turing1936] },
  sections: [
    text('situation',
      'Вы собрали машину прибавления единицы вместе с уроком и написали несколько машин сами. Теперь три машины нужно построить без заготовленного плана. Проверка смотрит только на ленту и состояние после остановки, поэтому подойдёт любая таблица: число состояний, вспомогательные символы и маршрут головки выбирайте сами.',
      'You assembled the increment machine together with the lesson and wrote a few machines yourself. Now three machines have to be built without a prepared plan. The check looks only at the tape and the state after the halt, so any table will do: choose the number of states, the auxiliary symbols and the route of the head yourself.',
      'hook'),
    howto('goals',
      'В лабораторной три цели, по одной на машину. Первая засчитывается, когда машина прибавляет единицу к двоичному числу на 50 лентах, из которых 46 выбраны случайно, и каждый раз останавливается в принимающем состоянии `done` не позже чем за 10 000 шагов, оставив на ленте верное число. Вторая засчитывается, когда машина принимает строки вида aⁿbⁿ, то есть n букв a и за ними n букв b, включая пустую строку, и отвергает все остальные строки из a и b. Третья засчитывается, когда машина из записи `11*111` оставляет на ленте произведение `111111` и останавливается в конечном состоянии.',
      'The lab has three goals, one per machine. The first counts when the machine adds one to a binary number on 50 tapes, 46 of them chosen at random, and each time halts in the accepting state `done` within 10,000 steps, leaving the right number on the tape. The second counts when the machine accepts strings of the form aⁿbⁿ, that is, n letters a followed by n letters b, the empty string included, and rejects every other string of a and b. The third counts when the machine turns the record `11*111` into the product `111111` on the tape and halts in a final state.'),
    tmTask('inc', LAB_INC, {
      title: bi('Цель 1. Прибавить единицу', 'Goal 1. Add one'),
      prompt: bi('Допишите машину так, чтобы она прибавляла единицу к двоичному числу и останавливалась в принимающем состоянии `done`, оставив на ленте ответ. Не забудьте о числах из одних единиц: у их суммы с единицей слева появляется новая цифра.', 'Complete the machine so that it adds one to a binary number and halts in the accepting state `done` with the answer on the tape. Do not forget numbers made only of ones: when one is added to them, the answer gets a new digit on the left.'),
      inputs: ['1011', '111', '0'],
      goal: bi('Цель 1: машина верно прибавляет единицу на 50 лентах и укладывается в 10 000 шагов', 'Goal 1: the machine adds one correctly on 50 tapes and stays within 10,000 steps'),
    }),
    text('anbn-intro',
      'Вторая машина делает то, чего не может сделать конечный автомат: проверяет, что букв b ровно столько же, сколько букв a, и что все a стоят перед всеми b. Довод из урока 14.1 о скобках годится и здесь: автомату пришлось бы считать a, а считать без конца он не умеет.',
      'The second machine does what a finite automaton cannot: it checks that there are exactly as many letters b as letters a and that all the a’s come before all the b’s. The argument of lesson 14.1 about brackets works here too: an automaton would have to count the a’s, and it cannot count without end.',
      'practice'),
    tmTask('anbn', LAB_ANBN, {
      title: bi('Цель 2. Строки вида aⁿbⁿ', 'Goal 2. Strings of the form aⁿbⁿ'),
      prompt: bi('Напишите машину, которая останавливается в принимающем состоянии `yes` на строках вида aⁿbⁿ и в любом другом состоянии на остальных строках из a и b.', 'Write a machine that halts in the accepting state `yes` on strings of the form aⁿbⁿ and in any other state on the other strings of a and b.'),
      inputs: ['aabb', 'aab', 'ba', ''],
      goal: bi('Цель 2: машина принимает ровно строки вида aⁿbⁿ', 'Goal 2: the machine accepts exactly the strings of the form aⁿbⁿ'),
    }),
    text('mul-intro',
      'Третья машина умножает два числа. Число n записано n единицами, а множители разделены звёздочкой, так что `11*111` означает 2 × 3. Умножение сводится к повторённому сложению: для каждой единицы первого множителя нужно один раз переписать второй множитель в ответ. Заготовка уже ставит знак `=` за вторым множителем, и ответ удобно строить справа от него, а в конце стереть всё, кроме ответа.',
      'The third machine multiplies two numbers. The number n is written as n ones, and the factors are separated by an asterisk, so `11*111` means 2 × 3. Multiplication is repeated addition: for each one of the first factor the second factor has to be copied into the answer once. The starter already puts the sign `=` after the second factor, and it is convenient to build the answer to its right and at the end erase everything except the answer.',
      'practice'),
    tmTask('mul', LAB_MUL, {
      title: bi('Цель 3. Умножить два унарных числа', 'Goal 3. Multiply two unary numbers'),
      prompt: bi('Допишите машину так, чтобы из `a*b` в унарной записи на ленте осталось только произведение a × b единицами, а машина остановилась в конечном состоянии `done`. Если один из множителей пуст, произведение равно нулю, и лента после остановки должна остаться пустой.', 'Complete the machine so that `a*b` in unary notation leaves only the product a × b in ones on the tape, and the machine halts in the final state `done`. If one of the factors is empty, the product is zero, and the tape must be blank after the halt.'),
      inputs: ['11*111', '1*1', '*11'],
      goal: bi('Цель 3: на ленте остаётся произведение двух унарных чисел', 'Goal 3: the product of two unary numbers is left on the tape'),
    }),
  ],
};
