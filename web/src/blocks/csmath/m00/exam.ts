// The exam of module 0 (plan §5, module 0). Critical: solve an exponential
// equation with a logarithm (pool of two, 20) and compute a sum written with
// ∑ (pool of two, 20). Then a domain (pool, 15), a value of a logarithm or a
// power (pool, 15), a short Python function (15) and the beyond task, a
// number in hexadecimal notation (15). All numbers come from generators, so
// a retake gets other numbers as well as other pool members.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { codeTask, examTab, math, mathTask } from '../shared';
import * as X from './problems/exam-gen';
import { fromHex } from './problems/gen';
import { EXAM_BITS } from './tasks';

const SOLVE = bi('Решите уравнение {eq}. Ответ дайте с точностью до сотых.', 'Solve {eq}. Give the answer to two decimal places.');
const SUM = bi('Вычислите {sum}.', 'Compute {sum}.');
const DOMAIN = bi('Найдите область определения функции {f}. Запишите её промежутком, например (1, inf).', 'Find the domain of the function {f}. Write it as an interval, for example (1, inf).');
const VALUE = bi('Вычислите {expr}. Если ответ дробный, запишите его дробью.', 'Compute {expr}. If the answer is a fraction, write it as one.');

const BITS = codeTask('csmath.exam.m00.bits', EXAM_BITS, EXAM_BITS.prompt, { weight: 15, concepts: ['csmath.binary', 'csmath.python-calc'] });

export const M00_EXAM: Exam = {
  id: 'csmath.exam.m00',
  block: 'csmath',
  title: bi('Экзамен модуля 0', 'Module 0 exam'),
  intro: bi(
    'В экзамене шесть заданий. Решить показательное уравнение логарифмом и посчитать сумму по знаку ∑ обязательно: без них экзамен не засчитывается даже при высоком балле. Остальные задания просят найти область определения, вычислить значение логарифма или степени, написать короткую функцию на Python в редакторе над списком заданий и перевести в десятичную запись число из шестнадцатеричной записи, которой в уроках не было: позиции в ней весят степени шестнадцати, а цифры после 9 обозначают буквами A–F (A = 10, …, F = 15). Справочник курса открыт всё время экзамена.',
    'The exam has six tasks. Solving an exponential equation with a logarithm and computing a sum by the ∑ sign are required: without them the exam does not count even with a high score. The other tasks are a domain, a value of a logarithm or a power, a short Python function in the editor above the list of tasks, and a number in hexadecimal notation, which the lessons did not cover: its positions weigh powers of sixteen, and the digits after 9 are written as the letters A–F (A = 10, …, F = 15). The course handbook is open for the whole exam.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab([BITS]),
  tasks: [
    mathTask('csmath.exam.m00.exp-coef', math('csmath.exam.m00.exp-coef-q', SOLVE, X.expCoef, { concepts: ['csmath.logarithm'] }), { weight: 20, critical: true, pool: 'exp' }),
    mathTask('csmath.exam.m00.exp-shift', math('csmath.exam.m00.exp-shift-q', SOLVE, X.expShift, { concepts: ['csmath.logarithm'] }), { weight: 20, critical: true, pool: 'exp' }),
    mathTask('csmath.exam.m00.sum-squares', math('csmath.exam.m00.sum-squares-q', SUM, X.sumSquaresShift, { concepts: ['csmath.sum-notation'] }), { weight: 20, critical: true, pool: 'sum' }),
    mathTask('csmath.exam.m00.sum-alt', math('csmath.exam.m00.sum-alt-q', SUM, X.sumAlternating, { concepts: ['csmath.sum-notation'] }), { weight: 20, critical: true, pool: 'sum' }),
    mathTask('csmath.exam.m00.domain-ln', math('csmath.exam.m00.domain-ln-q', DOMAIN, X.domainLn, { concepts: ['csmath.domain', 'csmath.natural-log'] }), { weight: 15, pool: 'domain' }),
    mathTask('csmath.exam.m00.domain-root', math('csmath.exam.m00.domain-root-q', DOMAIN, X.domainRootFrac, { concepts: ['csmath.domain', 'csmath.root'] }), { weight: 15, pool: 'domain' }),
    mathTask('csmath.exam.m00.log-base', math('csmath.exam.m00.log-base-q', VALUE, X.logPowerBase, { concepts: ['csmath.logarithm'] }), { weight: 15, pool: 'value' }),
    mathTask('csmath.exam.m00.powers', math('csmath.exam.m00.powers-q', VALUE, X.powersOfTwo, { concepts: ['csmath.power'] }), { weight: 15, pool: 'value' }),
    BITS.task,
    mathTask('csmath.exam.m00.hex', math('csmath.exam.m00.hex-q', bi('Какое число записано в шестнадцатеричной записи как {h}? Ответ дайте в обычной десятичной записи.', 'Which number is written in hexadecimal notation as {h}? Give the answer in ordinary decimal notation.'), fromHex, { concepts: ['csmath.binary', 'csmath.power'] }), { weight: 15, beyond: true }),
  ],
  explain: [
    {
      id: 'csmath.exam.m00.explain-log',
      prompt: bi('Объясните, почему логарифм превращает умножение в сложение и как на этом работала логарифмическая линейка.', 'Explain why the logarithm turns multiplication into addition and how the slide rule worked on this.'),
      keyPoints: [
        bi('Логарифм — показатель степени, а при умножении степеней с одним основанием показатели складываются: log(xy) = log x + log y.', 'The logarithm is an exponent, and when powers with one base are multiplied, the exponents add: log(xy) = log x + log y.'),
        bi('На шкалах линейки расстояние от 1 до числа равно его логарифму.', 'On the scales of the slide rule the distance from 1 to a number equals its logarithm.'),
        bi('Сдвиг одной шкалы относительно другой складывает расстояния, то есть логарифмы, и под визиром читается произведение.', 'Sliding one scale along the other adds distances, that is logarithms, and the product is read under the cursor.'),
      ],
    },
    {
      id: 'csmath.exam.m00.explain-float',
      prompt: bi('Объясните, почему в Python 0.1 + 0.2 не равно 0.3 и как правильно сравнивать такие числа.', 'Explain why 0.1 + 0.2 is not equal to 0.3 in Python and how such numbers should be compared.'),
      keyPoints: [
        bi('1/10 не записывается конечной двоичной дробью, поэтому 0,1 и 0,2 хранятся с округлением.', '1/10 has no finite binary expansion, so 0.1 and 0.2 are stored rounded.'),
        bi('Ошибки округления складываются, и сумма попадает не на то представимое число, на которое попадает 0,3.', 'The rounding errors add up, and the sum lands on a different representable number than 0.3.'),
        bi('Числа с плавающей точкой сравнивают с допуском: abs(a − b) < ε.', 'Floating-point numbers are compared with a tolerance: abs(a − b) < ε.'),
      ],
    },
  ],
};

export const M00_EXAMS: Exam[] = [M00_EXAM];
