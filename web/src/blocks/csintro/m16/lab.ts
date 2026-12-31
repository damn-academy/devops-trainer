// Lab 16.L «Арифметика Чёрча» (csintro.m16.lab-church): goal 1, MULT and
// ISZERO from SUCC and PLUS checked on the numbers 0 to 4; goal 2, PRED
// with the pair trick, checked on 0 to 5; goal 3, a factorial in Python
// built with Z, judged by the layer csintro.noself and by its values.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { code, howto, more, text } from '../shared';
import { R } from '../m14/refs';
import { lamTask } from '../m14/tm';
import { uses } from '../m14/uses';
import { LAB_MULT, LAB_PRED } from './defs';
import { LAB_ZFACT } from './tasks';

export const LAB: Lesson = {
  id: 'csintro.m16.lab-church',
  block: 'csintro',
  title: bi('Лабораторная: арифметика Чёрча', 'Lab: Church arithmetic'),
  summary: bi('Вы построите умножение, проверку на нуль и вычитание единицы из одних функций, а затем перенесёте рекурсию без имён в Python и посчитаете факториал через комбинатор Z.', 'You will build multiplication, a test for zero and subtracting one from nothing but functions, and then carry recursion without names over to Python and compute a factorial with the combinator Z.'),
  introduces: [],
  uses: uses('church-numeral', 'church-boolean', 'currying', 'beta-reduction', 'normal-form', 'fixed-point-combinator', 'evaluation-order', 'function', 'recursion'),
  tier: 'core',
  minutes: 50,
  sources: { ru: [R.sepLambda], en: [R.sepLambda] },
  sections: [
    text('situation',
      'В уроке 16.3 библиотека давала готовые PLUS и MULT. Теперь библиотеку урезали: из арифметики остались только SUCC и PLUS, а остальное вам предстоит построить самостоятельно. Проверка вычисляет ваши определения на числах от 0 до 4 или 5 и сравнивает нормальные формы с эталонными с точностью до переименования связанных переменных.',
      'In lesson 16.3 the library gave ready-made PLUS and MULT. Now the library has been cut down: only SUCC and PLUS are left of the arithmetic, and the rest has to be built by you. The check computes your definitions on the numbers from 0 to 4 or 5 and compares the normal forms with the reference ones up to renaming of bound variables.',
      'hook'),
    howto('goals',
      'В лабораторной три цели. Первые две решаются в редукторе: впишите определения в поле «Ваши определения», по одному в строке, и нажмите «Проверить». Можно заводить вспомогательные определения, например STEP, если они не ссылаются сами на себя. Третья цель решается в редакторе Python.',
      'The lab has three goals. The first two are solved in the reducer: type the definitions into the field “Your definitions”, one per line, and press “Check”. You may add helper definitions, such as STEP, as long as they do not refer to themselves. The third goal is solved in the Python editor.'),
    lamTask('mult', LAB_MULT, {
      title: bi('Цель 1. Умножение и проверка на нуль', 'Goal 1. Multiplication and the test for zero'),
      prompt: bi('Определите MULT, чтобы `MULT m n` давало m × n, и ISZERO, чтобы `ISZERO n` давало TRUE для 0 и FALSE для остальных чисел. Из библиотеки доступны TRUE, FALSE, SUCC и PLUS. Подсказка для ISZERO: число n применяет функцию n раз, и функция, которая на любой аргумент отвечает FALSE, после хотя бы одного применения даст FALSE.', 'Define MULT so that `MULT m n` gives m × n, and ISZERO so that `ISZERO n` gives TRUE for 0 and FALSE for other numbers. TRUE, FALSE, SUCC and PLUS are available from the library. A hint for ISZERO: the numeral n applies a function n times, and a function that answers FALSE to any argument gives FALSE after at least one application.'),
      term: 'MULT 2 3',
      goal: bi('Цель 1: MULT и ISZERO верны на числах от 0 до 4', 'Goal 1: MULT and ISZERO are correct on the numbers 0 to 4'),
    }),
    text('pred-intro',
      'Вычесть единицу заметно труднее, чем прибавить: число может только применить функцию n раз, а «применить на один раз меньше» оно не может. Приём состоит в том, чтобы начать с пары (0, 0) и на каждом шаге превращать пару (a, b) в (b, b + 1). После n шагов получится пара (n − 1, n), и её первый элемент даёт ответ. Пары тоже строятся из функций: PAIR = `λx.λy.λf.f x y`, FST = `λp.p TRUE`, SND = `λp.p FALSE`, и все три есть в библиотеке.',
      'Subtracting one is noticeably harder than adding one: a numeral can only apply a function n times, and it cannot “apply one time fewer”. The trick is to start from the pair (0, 0) and at each step turn the pair (a, b) into (b, b + 1). After n steps you get the pair (n − 1, n), and its first element is the answer. Pairs are built from functions too: PAIR = `λx.λy.λf.f x y`, FST = `λp.p TRUE`, SND = `λp.p FALSE`, and all three are in the library.',
      'practice'),
    lamTask('pred', LAB_PRED, {
      title: bi('Цель 2. Вычитание единицы', 'Goal 2. Subtracting one'),
      prompt: bi('Определите PRED: `PRED n` даёт n − 1 для n ≥ 1 и 0 для n = 0. Из библиотеки доступны TRUE, FALSE, SUCC, PAIR, FST и SND.', 'Define PRED: `PRED n` gives n − 1 for n ≥ 1 and 0 for n = 0. TRUE, FALSE, SUCC, PAIR, FST and SND are available from the library.'),
      term: 'PRED 3',
      goal: bi('Цель 2: PRED верен на числах от 0 до 5', 'Goal 2: PRED is correct on the numbers 0 to 5'),
    }),
    ...more(
      text('pred-hint',
        'Если застряли, запишите шаг отдельным определением: `STEP = λp.PAIR (SND p) (SUCC (SND p))`. Тогда PRED применяет STEP n раз к паре `PAIR 0 0` и берёт первый элемент.',
        'If you are stuck, write the step as a separate definition: `STEP = λp.PAIR (SND p) (SUCC (SND p))`. Then PRED applies STEP n times to the pair `PAIR 0 0` and takes the first element.'),
    ),
    text('z-intro',
      'Последняя цель переносит урок 16.4 в Python. Python вычисляет аргументы до вызова, то есть работает в аппликативном порядке, поэтому вместо Y здесь нужен Z.',
      'The last goal carries lesson 16.4 over to Python. Python computes arguments before a call, that is, it works in applicative order, so Z is needed here instead of Y.',
      'practice'),
    code('zfact', LAB_ZFACT, { step: 'practice' }),
  ],
};
