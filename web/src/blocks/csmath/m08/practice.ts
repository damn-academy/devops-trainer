// Practice lessons of module 8: the problems book (csmath.m08.problems:
// twenty-seven generated tasks mixed together and three «find the error»),
// the proof workshop (csmath.m08.proofs), the lab «Перебор и формула»
// (csmath.m08.lab-count) and the final lesson, where the working problem
// about passwords is gathered in one place.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';
import { COMPRESSION, DIVISION, EQUAL_SUMS, FIND_BARS_CASE, FIND_DOUBLE_CASE, FIND_PIGEON_CASE, PASCAL, ROW_SUM } from './proofs';
import { LAB_COUNT_BEGINNER, LAB_COUNT_EXPERIENCED } from './tasks';

// ── problems book ──

const g = (id: string, prompt: Bi, gen: MathGenerator, title: Bi): Section => task({ id, title, prompt, gen });
const P = (n: number, ru: string, en: string) => bi(`Задача ${n}. ${ru}`, `Problem ${n}. ${en}`);

const PROBLEMS: Section[] = [
  g('p01', bi('Сколько существует кодов из {L} цифр, в которых все цифры разные?', 'How many codes of {L} digits have all digits different?'), G.distinctDigits, P(1, 'Цифры без повторов', 'Digits without repeats')),
  g('p02', bi('Сколько подмножеств размера {k} у множества из {n} элементов содержат заранее выбранный элемент?', 'How many subsets of size {k} of a set of {n} elements contain an element chosen in advance?'), G.subsetsWith, P(2, 'Подмножества с данным элементом', 'Subsets with a given element')),
  g('p03', bi('{n} одинаковых конфет раздают {k} детям, и ребёнок может остаться без конфет. Сколькими способами это можно сделать?', '{n} identical candies are given to {k} children, and a child may get none. In how many ways can this be done?'), G.candies, P(3, 'Конфеты', 'Candies')),
  g('p04', bi('На встречу пришли люди, всего их {n}, и каждый пожал руку каждому другому один раз. Сколько было рукопожатий?', '{n} people met, and each shook hands with each other person once. How many handshakes were there?'), G.handshakes, P(4, 'Рукопожатия', 'Handshakes')),
  g('p05', bi('Сколько строк из нулей и единиц длины {n} содержат ровно {k} единиц?', 'How many strings of zeros and ones of length {n} contain exactly {k} ones?'), G.onesExactly, P(5, 'Ровно k единиц', 'Exactly k ones')),
  g('p06', bi('Сколько чисел от 1 до {N} делятся на {a} или на {b}?', 'How many numbers from 1 to {N} are divisible by {a} or by {b}?'), G.unionTwo, P(6, 'Делится на одно из двух', 'Divisible by one of two')),
  g('p07', bi('В забеге {n} бегунов. Сколькими способами могут распределиться золотая, серебряная и бронзовая медали?', 'A race has {n} runners. In how many ways can the gold, silver and bronze medals be distributed?'), G.medals, P(7, 'Медали', 'Medals')),
  g('p08', bi('Найдите коэффициент при x{kUp} в (x + {c}){nUp}.', 'Find the coefficient of x{kUp} in (x + {c}){nUp}.'), G.coefficient, P(8, 'Коэффициент', 'A coefficient')),
  g('p09', bi('В ящике носки {k} цветов, по многу носков каждого цвета. Сколько носков нужно достать не глядя, чтобы среди них наверняка нашлись два одного цвета?', 'A drawer holds socks of {k} colours, many of each colour. How many socks must be taken out without looking so that two of them surely have the same colour?'), G.socks, P(9, 'Носки', 'Socks')),
  g('p10', bi('Сколько диагоналей у выпуклого многоугольника с {n} вершинами?', 'How many diagonals does a convex polygon with {n} vertices have?'), G.diagonals, P(10, 'Диагонали', 'Diagonals')),
  g('p11', bi('Сколько решений в целых положительных числах у уравнения {eq} = {n}?', 'How many solutions in positive integers does {eq} = {n} have?'), G.positiveSolutions, P(11, 'Положительные решения', 'Positive solutions')),
  g('p12', bi('{n} писем разложены по {n} конвертам с адресами. Сколькими способами можно это сделать так, чтобы ни одно письмо не оказалось в своём конверте?', '{n} letters are put into {n} addressed envelopes. In how many ways can this be done so that no letter is in its own envelope?'), G.derange, P(12, 'Письма не в своих конвертах', 'Letters not in their envelopes')),
  g('p13', bi('Из {n} человек выбирают комитет из {k} человек и в нём председателя. Сколькими способами это можно сделать?', 'A committee of {k} people and its chair are chosen out of {n} people. In how many ways can this be done?'), G.committeeChair, P(13, 'Комитет с председателем', 'A committee with a chair')),
  g('p14', bi('Сколько разных чисел можно составить, переставляя цифры {digits}?', 'How many different numbers can be made by rearranging the digits {digits}?'), G.digitWords, P(14, 'Повторяющиеся цифры', 'Repeated digits')),
  g('p15', bi('В шкафу лежат рубашки, брюки и обувь: рубашек {a}, пар брюк {b}, пар обуви {c}. Сколько разных комплектов «рубашка, брюки, обувь» можно собрать?', 'A wardrobe holds {a} shirts, {b} pairs of trousers and {c} pairs of shoes. How many different outfits “shirt, trousers, shoes” can be put together?'), G.outfits, P(15, 'Комплекты одежды', 'Outfits')),
  g('p16', bi('Сколько чисел от 1 до {N} не делятся ни на {a}, ни на {b}, ни на {c}?', 'How many numbers from 1 to {N} are divisible by none of {a}, {b} and {c}?'), G.noneOfThree, P(16, 'Ни на одно из трёх', 'By none of three')),
  g('p17', bi('Из левого нижнего угла сетки в правый верхний нужно дойти шагами вправо и вверх в любом порядке; шагов вправо нужно сделать {a}, шагов вверх {b}. Сколько таких путей?', 'From the bottom left corner of a grid to the top right one needs {a} steps right and {b} steps up in any order. How many such paths are there?'), G.gridPaths, P(17, 'Пути по сетке', 'Grid paths')),
  g('p18', bi('За круглый стол садятся люди, всего их {n}. Рассадки, которые отличаются только поворотом всех по кругу, считаются одинаковыми. Сколько разных рассадок?', '{n} people sit at a round table. Seatings that differ only by turning everyone around the table count as the same. How many different seatings are there?'), G.roundTable, P(18, 'Круглый стол', 'A round table')),
  g('p19', bi('Код состоит из {l1} или из {l2} символов, и каждый символ — одна из {q} кнопок. Сколько всего разных кодов?', 'A code has {l1} or {l2} characters, and each character is one of {q} buttons. How many different codes are there?'), G.pinLengths, P(19, 'Коды разной длины', 'Codes of different lengths')),
  g('p20', bi('{n} одинаковых конфет раздают {k} детям так, чтобы каждый получил не меньше {m}. Сколькими способами это можно сделать?', '{n} identical candies are given to {k} children so that each gets at least {m}. In how many ways can this be done?'), G.candiesAtLeast, P(20, 'Конфеты с нижней границей', 'Candies with a lower bound')),
  g('p21', bi('Чему равна сумма всех чисел ряда {n} треугольника Паскаля (ряды нумеруются с нуля)?', 'What is the sum of all numbers of row {n} of Pascal’s triangle (rows are numbered from zero)?'), G.rowSum, P(21, 'Сумма ряда', 'The sum of a row')),
  g('p22', bi('Строка длины {L} составлена из {q} разных символов, среди которых есть символ #. Сколько строк содержат # хотя бы один раз?', 'A string of length {L} is made of {q} different symbols, # among them. How many strings contain # at least once?'), G.atLeastOnce, P(22, 'Хотя бы один раз', 'At least once')),
  g('p23', bi('В коробку кладут пирожки, выбирая из {k} видов, всего пирожков {n}; пирожки одного вида одинаковые. Сколько разных коробок можно собрать?', 'A box is filled with {n} pastries chosen from {k} kinds; pastries of one kind are identical. How many different boxes can be filled?'), G.pastries, P(23, 'Коробка пирожков', 'A box of pastries')),
  g('p24', bi('Сколькими способами из {n} человек можно выбрать комитет из {k} человек, если все члены комитета равны?', 'In how many ways can a committee of {k} people be chosen out of {n} if all members are equal?'), G.committee, P(24, 'Комитет', 'A committee')),
  g('p25', bi('{n} писем разложены по {n} конвертам с адресами. Сколькими способами можно это сделать так, чтобы ровно одно письмо оказалось в своём конверте?', '{n} letters are put into {n} addressed envelopes. In how many ways can this be done so that exactly one letter is in its own envelope?'), G.oneFixed, P(25, 'Ровно одно на месте', 'Exactly one in place')),
  g('p26', bi('Ящики — {n} {boxRu}. Какое наименьшее число предметов гарантирует, что в каком-то ящике окажется хотя бы {r}?', 'The boxes are the {n} {boxEn}. What is the smallest number of objects that guarantees at least {r} in some box?'), G.pigeonGuarantee, P(26, 'Сколько нужно предметов', 'How many objects are needed')),
  g('p27', bi('Сколько подмножеств у множества из {n} элементов, считая пустое и само множество?', 'How many subsets does a set of {n} elements have, counting the empty set and the set itself?'), G.subsets, P(27, 'Подмножества', 'Subsets')),
];

export const PROBLEMS_LESSON: Lesson = {
  id: 'csmath.m08.problems',
  block: 'csmath',
  title: bi('Задачник модуля 8', 'Problems of module 8'),
  summary: bi('Двадцать семь задач на весь модуль вперемешку: правила суммы и произведения, перестановки и сочетания, бином Ньютона, шары и перегородки, принцип Дирихле и формула включений и исключений, — и три чужих доказательства с ошибкой. Ответ — число; его можно записать и выражением, например C(10, 3) или 2^10 − 1 (знак ^ означает степень).', 'Twenty-seven problems on the whole module, mixed: the sum and product rules, permutations and combinations, the binomial theorem, stars and bars, the pigeonhole principle and inclusion–exclusion, and three proofs by someone else with an error. The answer is a number; it may also be written as an expression, such as C(10, 3) or 2^10 − 1 (the sign ^ means a power).'),
  introduces: [],
  uses: ['csmath.sum-rule', 'csmath.product-rule', 'csmath.permutation', 'csmath.binomial-coefficient', 'csmath.binomial-theorem', 'csmath.pascal-triangle', 'csmath.stars-and-bars', 'csmath.pigeonhole', 'csmath.inclusion-exclusion', 'csmath.combinatorial-proof'],
  tier: 'core',
  minutes: 75,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'intro',
      'Задачи идут вперемешку, и главный вопрос в каждой — что именно считают. Важен ли порядок? Можно ли повторять? Одинаковы ли предметы? Есть ли слова «хотя бы» или «ни одного»? Ответы на эти вопросы выбирают приём: правило произведения, деление на число порядков, шары и перегородки, дополнение или формулу включений и исключений. Если задача не выходит, кнопка «Другой вариант» даст ту же задачу с другими числами.',
      'The problems are mixed, and the main question in each is what exactly is being counted. Does order matter? Are repeats allowed? Are the objects identical? Do the words “at least” or “none” appear? The answers choose the method: the product rule, division by the number of orders, stars and bars, the complement or inclusion–exclusion. If a problem does not work out, the Another variant button gives the same problem with other numbers.',
      'try',
    ),
    ...PROBLEMS,
    text(
      'find-intro',
      'Последние три задачи — чужие доказательства. В каждом выберите первый неверный шаг и причину, по которой он неверен: из списка или своими словами.',
      'The last three problems are proofs by someone else. In each, choose the first wrong step and the reason it is wrong: from the list or in your own words.',
      'explain',
    ),
    proof('f1', FIND_DOUBLE_CASE, bi('Задача 28. Найдите ошибку', 'Problem 28. Find the error')),
    proof('f2', FIND_BARS_CASE, bi('Задача 29. Найдите ошибку', 'Problem 29. Find the error')),
    proof('f3', FIND_PIGEON_CASE, bi('Задача 30. Найдите ошибку', 'Problem 30. Find the error')),
  ],
};

// ── workshop ──

const BLOCKS_HOWTO = howto(
  'blocks-howto',
  'Строки доказательства перемешаны, и среди них есть лишние. Кнопка «Добавить в доказательство» переносит строку вниз, а стрелки ↑ и ↓ меняют её место. «Проверить» показывает первую строку, которая стоит не на месте или не годится. Годится любой порядок, в котором каждая строка стоит после тех, на которые опирается.',
  'The lines of the proof are shuffled, and some are extra. The Add to the proof button moves a line down, and the arrows ↑ and ↓ change its place. Check shows the first line that is out of place or does not fit. Any order in which every line stands after the lines it rests on is accepted.',
);
const STEPS_HOWTO = howto(
  'steps-howto',
  'В пошаговом режиме для каждого шага выберите утверждение, обоснование и номера шагов, на которые он опирается. Обоснование «по определению», «по лемме» или «по правилу» требует выбрать, какое именно определение, лемма или правило имеется в виду; их список стоит над полем доказательства.',
  'In the step mode, for every step choose the statement, the justification and the numbers of the steps it rests on. The justification “by definition”, “by a lemma” or “by a rule” requires choosing which definition, lemma or rule is meant; their list stands above the proof field.',
);

export const PROOFS_LESSON: Lesson = {
  id: 'csmath.m08.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 8', 'Proof workshop of module 8'),
  summary: bi('Пять доказательств подсчётом: формула числа комитетов, правило треугольника Паскаля, сумма ряда треугольника, наборы с равными суммами по принципу Дирихле и невозможность сжать каждый файл. Сначала из блоков, затем шагами с обоснованиями.', 'Five proofs by counting: the formula for the number of committees, the rule of Pascal’s triangle, the sum of a row of the triangle, groups with equal sums by the pigeonhole principle and the impossibility of compressing every file. First from blocks, then in steps with justifications.'),
  introduces: [],
  uses: ['csmath.product-rule', 'csmath.sum-rule', 'csmath.binomial-coefficient', 'csmath.pascal-triangle', 'csmath.pigeonhole', 'csmath.combinatorial-proof', 'csmath.contradiction-proof', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, S.proofBlocks),
  sections: [
    text(
      'intro',
      'Каждое доказательство здесь держится на одной идее. Число комитетов получается, если посчитать рассадки двумя путями. Правило треугольника — если разделить комитеты на те, где есть Аня, и те, где её нет. Сумма ряда — если посчитать подмножества по размеру и по выбору «взять или нет». Два последних доказательства опираются на принцип Дирихле: предметов больше, чем ящиков. Назовите себе идею, прежде чем собирать строки.',
      'Every proof here rests on one idea. The number of committees comes from counting the seatings along two paths. The rule of the triangle comes from splitting the committees into those with Anna and those without her. The sum of a row comes from counting the subsets by size and by the choice “in or out”. The last two proofs rest on the pigeonhole principle: there are more objects than boxes. Name the idea to yourself before assembling the lines.',
      'explain',
    ),
    BLOCKS_HOWTO,
    proof('w1', ROW_SUM.blocks, bi('Доказательство 1. Сумма ряда', 'Proof 1. The sum of a row'), bi('Соберите из блоков доказательство равенства C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ. Один блок лишний.', 'Assemble from blocks the proof of C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ. One block is extra.')),
    proof('w2', EQUAL_SUMS.blocks, bi('Доказательство 2. Наборы с равными суммами', 'Proof 2. Groups with equal sums'), bi('Соберите из блоков доказательство того, что среди любых десяти различных чисел от 1 до 99 найдутся два непересекающихся набора с одинаковой суммой. Один блок лишний.', 'Assemble from blocks the proof that among any ten different numbers from 1 to 99 there are two disjoint groups with the same sum. One block is extra.')),
    STEPS_HOWTO,
    proof('w3', DIVISION.steps, bi('Доказательство 3. Число комитетов', 'Proof 3. The number of committees'), bi('Запишите шагами доказательство того, что комитетов из k человек, выбранных из n, ровно n·(n − 1)·…·(n − k + 1) / k!.', 'Write in steps the proof that there are exactly n·(n − 1)·…·(n − k + 1) / k! committees of k people chosen out of n.')),
    proof('w4', PASCAL.steps, bi('Доказательство 4. Правило треугольника Паскаля', 'Proof 4. The rule of Pascal’s triangle'), bi('Запишите шагами доказательство равенства C(n, k) = C(n − 1, k − 1) + C(n − 1, k).', 'Write in steps the proof of C(n, k) = C(n − 1, k − 1) + C(n − 1, k).')),
    proof('w5', COMPRESSION.steps, bi('Доказательство 5. Сжатие не укорачивает всё', 'Proof 5. Compression does not shorten everything'), bi('Запишите шагами доказательство того, что никакая программа сжатия без потерь не делает короче каждый файл длины n бит.', 'Write in steps the proof that no lossless compression program makes every file of n bits shorter.')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m08.lab-count',
  block: 'csmath',
  title: bi('Лабораторная: перебор и формула', 'Lab: search and formula'),
  summary: bi('Вы пишете на Python перебор, который считает пароли с цифрой и знаком на маленьких алфавитах, и формулу включений и исключений для того же числа. Проверка сравнивает обе функции с эталоном, вызывает формулу для пароля из рабочей задачи и убеждается, что она не растёт с алфавитом так, как перебор.', 'You write in Python a search that counts passwords with a digit and a sign over small alphabets, and the inclusion–exclusion formula for the same number. The check compares both functions with a reference, calls the formula for the password of the working problem and makes sure it does not grow with the alphabet the way a search does.'),
  introduces: [],
  uses: ['csmath.inclusion-exclusion', 'csmath.product-rule', 'csmath.python-calc'],
  tier: 'core',
  minutes: 45,
  sources: both(S.pythonTutorial, CO.pythonItertools),
  sections: [
    text(
      'task',
      'Формулу легко записать неверно: забыть прибавить пароли из одних букв или посчитать «хотя бы одну цифру», закрепив её на одном месте. Перебор на маленьких случаях ловит такие ошибки: строк из трёх символов длины 4 всего 81, и их можно просто пересчитать. Поэтому вы напишете обе функции и сравните их. `brute` перебирает строки через `itertools.product`, а `count` считает по формуле: все строки минус строки без цифр, минус строки без знаков, плюс строки без того и другого.',
      'A formula is easy to get wrong: forget to add back the letters-only passwords, or count “at least one digit” by pinning it to one place. A search on small cases catches such mistakes: there are only 81 strings of length 4 over three symbols, and they can simply be counted. So you will write both functions and compare them. `brute` goes through the strings with `itertools.product`, and `count` uses the formula: all strings minus the strings without digits, minus the strings without signs, plus the strings with neither.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, «Проверить» запускает все проверки: правило о цикле в `brute`, примеры, сравнение `brute` с эталоном на 60 маленьких случаях, сравнение `count` с эталоном на 200 случаях, включая пароль из рабочей задачи, и замер того, как растёт время `count` с размером алфавита. Если проверка нашла входные данные, на которых функция ошибается, она покажет их.',
      'The Run button runs the code, and Check runs every check: the rule about a loop in `brute`, examples, a comparison of `brute` with a reference on 60 small cases, a comparison of `count` with a reference on 200 cases, the password of the working problem among them, and a measurement of how the time of `count` grows with the size of the alphabet. If the check finds inputs on which a function is wrong, it shows them.',
    ),
    code('lab-b', LAB_COUNT_BEGINNER, { levels: ['beginner'] }),
    code('lab-x', LAB_COUNT_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Вызовите `count(10, 52, 10, 32)`: получится 35676644272972595200, то же число, что в уроке о формуле включений и исключений. Перебору для этого понадобилось бы пройти 94¹⁰ строк, то есть те самые 171 год при 10¹⁰ строк в секунду. Формула отвечает мгновенно, а перебор на маленьких случаях подтверждает, что формула верна.',
      'Call `count(10, 52, 10, 32)`: you get 35676644272972595200, the same number as in the lesson on inclusion–exclusion. A search would need to go through 94¹⁰ strings for it, the very 171 years at 10¹⁰ strings per second. The formula answers at once, and the search on small cases confirms that the formula is right.',
      'review',
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m08.final',
  block: 'csmath',
  title: bi('Итог модуля 8', 'Module 8 summary'),
  summary: bi('Рабочая задача о паролях собрана целиком. Затем пять вопросов о том, какой приём подсчёта выбрать.', 'The working problem about passwords is put together in full. Then five questions about which counting method to choose.'),
  introduces: [],
  uses: ['csmath.product-rule', 'csmath.sum-rule', 'csmath.binomial-coefficient', 'csmath.stars-and-bars', 'csmath.pigeonhole', 'csmath.inclusion-exclusion'],
  tier: 'core',
  minutes: 20,
  math: true,
  sources: both(S.mcs, S.levin),
  sections: [
    text(
      'recap',
      'Вернёмся к рабочей задаче. Пароль из 10 символов, 94 разрешённых символа: 52 буквы, 10 цифр и 32 знака. Без ограничений паролей 94¹⁰ по правилу произведения, и их перебор при 10¹⁰ попыток в секунду занимает около 171 года. Ограничение «хотя бы одна цифра» нельзя считать, закрепив цифру на одном месте: пароль с несколькими цифрами посчитается несколько раз. Его считают через дополнение: 94¹⁰ − 84¹⁰. Ограничение «хотя бы одна цифра и хотя бы один знак» требует формулы включений и исключений, потому что пароли без цифр и пароли без знаков пересекаются:\n\n94¹⁰ − 84¹⁰ − 62¹⁰ + 52¹⁰ = 35 676 644 272 972 595 200 ≈ 3,57·10¹⁹.\n\nПеребор таких паролей занимает около 113 лет. Правило про цифру и знак отняло у перебора лишь треть паролей; длина пароля важнее: каждый лишний символ умножает работу на 94.',
      'Let us return to the working problem. A password of 10 characters over 94 allowed characters: 52 letters, 10 digits and 32 signs. Without restrictions there are 94¹⁰ passwords by the product rule, and searching them at 10¹⁰ attempts per second takes about 171 years. The restriction “at least one digit” cannot be counted by pinning a digit to one place: a password with several digits would be counted several times. It is counted through the complement: 94¹⁰ − 84¹⁰. The restriction “at least one digit and at least one sign” needs inclusion–exclusion, because the passwords without digits and those without signs overlap:\n\n94¹⁰ − 84¹⁰ − 62¹⁰ + 52¹⁰ = 35 676 644 272 972 595 200 ≈ 3.57·10¹⁹.\n\nA search of such passwords takes about 113 years. The rule about a digit and a sign took only a third of the passwords away from a search; length matters more: every extra character multiplies the work by 94.',
      'review',
    ),
    quiz('final-quiz', [
      math('csmath.m08.final-committee', bi('Сколькими способами из 12 человек выбрать комитет из 4 человек?', 'In how many ways can a committee of 4 be chosen out of 12 people?'), { type: 'number', value: '495', exact: true, mistakes: [{ id: 'ord', answer: '11880', why: bi('11880 = 12·11·10·9 — это рассадки по четырём креслам. Каждый комитет посчитан 4! = 24 раза: 11880 / 24 = 495.', '11880 = 12·11·10·9 is the seatings on four chairs. Every committee is counted 4! = 24 times: 11880 / 24 = 495.') }] }, { concepts: ['csmath.binomial-coefficient'] }),
      math('csmath.m08.final-stars', bi('Сколько решений в целых неотрицательных числах у уравнения x₁ + x₂ + x₃ = 10?', 'How many solutions in non-negative integers does x₁ + x₂ + x₃ = 10 have?'), { type: 'number', value: '66', exact: true, mistakes: [{ id: 'c103', answer: '120', why: bi('Перегородок две, а мест в ряду 12: C(12, 2) = 66.', 'There are two bars and 12 places in the row: C(12, 2) = 66.') }] }, { concepts: ['csmath.stars-and-bars'] }),
      mcq(
        'csmath.m08.final-pigeon',
        bi('В сервисе 100 000 пользователей и 4 цифры в ПИН-коде. Что можно утверждать?', 'A service has 100 000 users and 4-digit PINs. What can be claimed?'),
        options(
          [bi('У каких-то 10 пользователей один и тот же ПИН', 'Some 10 users share the same PIN'), bi('ПИН-кодов 10⁴ = 10 000, а пользователей 100 000 > 9·10 000, поэтому в каком-то «ящике» хотя бы 10 пользователей.', 'There are 10⁴ = 10 000 PINs and 100 000 > 9·10 000 users, so some “box” holds at least 10 users.')],
          [bi('Каждый ПИН-код кем-то занят', 'Every PIN is taken by someone'), bi('Принцип Дирихле не обещает, что пустых ящиков нет: все могли выбрать 1234.', 'The pigeonhole principle does not promise there are no empty boxes: everyone may have chosen 1234.')],
          [bi('У каких-то 11 пользователей один и тот же ПИН', 'Some 11 users share the same PIN'), bi('Для 11 нужно больше 10·10 000 = 100 000 пользователей, а их ровно столько.', 'For 11 one needs more than 10·10 000 = 100 000 users, and there are exactly that many.')],
        ),
        { concepts: ['csmath.pigeonhole'] },
      ),
      mcq(
        'csmath.m08.final-method',
        bi('Какой приём нужен, чтобы посчитать трёхбуквенные слова из 26 букв, где есть хотя бы одна гласная (гласных 6)?', 'Which method counts three-letter words over 26 letters with at least one vowel (there are 6 vowels)?'),
        options(
          [bi('Дополнение: 26³ − 20³', 'The complement: 26³ − 20³'), bi('Слова без гласных считаются просто, и их вычитают из всех слов.', 'Words without vowels are easy to count, and they are subtracted from all words.')],
          [bi('Закрепить гласную на одном из трёх мест: 3·6·26²', 'Pin a vowel to one of three places: 3·6·26²'), bi('Слово с двумя гласными посчитается дважды.', 'A word with two vowels is counted twice.')],
          [bi('Шары и перегородки', 'Stars and bars'), bi('Буквы в слове упорядочены и различимы: это не раскладка одинаковых шаров.', 'The letters of a word are ordered and distinguishable: this is not a distribution of identical balls.')],
        ),
        { concepts: ['csmath.inclusion-exclusion', 'csmath.product-rule'] },
      ),
      mcq(
        'csmath.m08.final-order',
        bi('Пароль из 4 разных цифр и замок из 4 разных цифр, где важен только набор нажатых кнопок. Во сколько раз паролей больше?', 'A password of 4 different digits and a lock of 4 different digits where only the set of pressed buttons matters. How many times more passwords are there?'),
        options(
          [bi('В 24 раза', '24 times'), bi('Каждый набор из 4 цифр даёт 4! = 24 пароля.', 'Every set of 4 digits gives 4! = 24 passwords.')],
          [bi('В 4 раза', '4 times'), bi('У четырёх цифр 4! = 24 порядка, а не 4.', 'Four digits have 4! = 24 orders, not 4.')],
          [bi('Одинаково', 'The same'), bi('Для пароля порядок важен, для замка нет.', 'Order matters for the password, not for the lock.')],
        ),
        { concepts: ['csmath.permutation', 'csmath.binomial-coefficient'] },
      ),
    ]),
    toExam('to-exam', 'csmath.exam.m08', 'В экзамене модуля шесть заданий: подсчёт «хотя бы одного» формулой включений и исключений в новой ситуации, шары и перегородки с нижними границами, комитет с условием, пути через точку, доказательство шагами и задание за пределами уроков. Первые два задания критические. Справочник курса открыт всё время экзамена.', 'The module exam has six tasks: an “at least one” count by inclusion–exclusion in a new situation, stars and bars with lower bounds, a committee with a condition, paths through a point, a proof in steps and a task beyond the lessons. The first two tasks are critical. The course handbook is open for the whole exam.'),
  ],
};
