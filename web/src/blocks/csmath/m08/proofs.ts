// Proofs of module 8: the division rule for combinations (the lesson on
// permutations and combinations), Pascal's identity and the row sum 2ⁿ by
// counting one set in two ways (the lesson on combinatorial proofs), two
// pigeonhole proofs (two subsets with equal sums; no lossless compressor
// shortens every file), and three «find the error» problems: the doubled
// count of «at least one», stars and bars with distinct bars and the
// pigeonhole principle used the wrong way round.

import { bi } from '../../../core/i18n';
import type { FindErrorProblem } from '../../../engine/proofsteps/finderror';
import type { ProofCase } from '../shared';
import { both } from '../m05/prove';

const P = (x: string) => `csmath-m08-${x}`;

const PRODUCT = { id: 'product', text: bi('правило произведения: если выбор идёт по шагам и число вариантов шага не зависит от прошлых шагов, числа вариантов перемножаются', 'the product rule: if a choice goes in steps and the number of options of a step does not depend on earlier steps, the numbers of options multiply') };
const SUM = { id: 'sum', text: bi('правило суммы: если множество разбито на непересекающиеся части, его размер равен сумме их размеров', 'the sum rule: if a set is split into disjoint parts, its size is the sum of their sizes') };
const PIGEON = { id: 'pigeon', text: bi('принцип Дирихле: если предметов больше, чем ящиков, в каком-то ящике окажутся хотя бы два предмета', 'the pigeonhole principle: if there are more objects than boxes, some box holds at least two objects') };
const BINOM = { id: 'binom', text: bi('C(n, k) — число k-элементных подмножеств n-элементного множества', 'C(n, k) is the number of k-element subsets of an n-element set') };
const TWO_WAYS = { id: 'two-ways', text: bi('если одно и то же множество посчитано двумя способами, результаты равны', 'if the same set is counted in two ways, the results are equal') };

// ── the division rule: k! · C(n, k) = n·(n − 1)·…·(n − k + 1) ──

export const DIVISION = both(P('division'), bi('Число комитетов из k человек, выбранных из n, равно n·(n − 1)·…·(n − k + 1) / k!.', 'The number of committees of k people chosen out of n is n·(n − 1)·…·(n − k + 1) / k!.'), [
  { id: 'seat', text: bi('Посчитаем рассадки k из n человек по k пронумерованным креслам.', 'Count the seatings of k out of n people on k numbered chairs.') },
  { id: 'direct', text: bi('Кресло 1 занимает любой из n, кресло 2 — любой из n − 1 оставшихся, и так далее: рассадок n·(n − 1)·…·(n − k + 1).', 'Chair 1 takes any of n, chair 2 any of the n − 1 remaining, and so on: there are n·(n − 1)·…·(n − k + 1) seatings.'), need: ['seat'], by: 'rule', ref: 'product' },
  { id: 'via', text: bi('Иначе: сначала выбрать комитет из k человек, затем рассадить его по креслам. Комитет рассаживается k·(k − 1)·…·1 = k! способами.', 'Another way: first choose a committee of k people, then seat it on the chairs. A committee can be seated in k·(k − 1)·…·1 = k! ways.'), need: ['seat'], by: 'rule', ref: 'product' },
  { id: 'eq', text: bi('Значит, рассадок (число комитетов)·k!.', 'So there are (the number of committees)·k! seatings.'), need: ['via'], by: 'rule', ref: 'product' },
  { id: 'g', text: bi('Оба способа считают одни и те же рассадки, поэтому число комитетов равно n·(n − 1)·…·(n − k + 1) / k!.', 'Both ways count the same seatings, so the number of committees is n·(n − 1)·…·(n − k + 1) / k!.'), need: ['direct', 'eq'], by: 'rule', ref: 'two-ways' },
], [
  { id: 'x-k', text: bi('Каждый комитет встречается среди рассадок k раз, по разу на каждое кресло.', 'Every committee appears among the seatings k times, once for every chair.'), why: bi('у k человек k! порядков, а не k: уже у троих их 6.', 'k people have k! orders, not k: three people already have 6.') },
], { rules: [PRODUCT, TWO_WAYS] });

// ── Pascal's identity by double counting ──

export const PASCAL = both(P('pascal'), bi('C(n, k) = C(n − 1, k − 1) + C(n − 1, k) для 1 ≤ k ≤ n − 1.', 'C(n, k) = C(n − 1, k − 1) + C(n − 1, k) for 1 ≤ k ≤ n − 1.'), [
  { id: 'set', text: bi('Возьмём n человек, среди них Аню, и посчитаем комитеты из k человек.', 'Take n people, Anna among them, and count the committees of k people.') },
  { id: 'left', text: bi('Всего таких комитетов C(n, k).', 'There are C(n, k) such committees in all.'), need: ['set'], by: 'def', ref: 'binom' },
  { id: 'with', text: bi('Комитеты с Аней: остальных k − 1 членов выбирают из n − 1 человек, таких комитетов C(n − 1, k − 1).', 'The committees with Anna: the other k − 1 members are chosen out of n − 1 people, so there are C(n − 1, k − 1) of them.'), need: ['set'], by: 'def', ref: 'binom' },
  { id: 'without', text: bi('Комитеты без Ани: все k членов выбирают из n − 1 человек, таких комитетов C(n − 1, k).', 'The committees without Anna: all k members are chosen out of n − 1 people, so there are C(n − 1, k) of them.'), need: ['set'], by: 'def', ref: 'binom' },
  { id: 'split', text: bi('Каждый комитет либо содержит Аню, либо нет, поэтому комитетов C(n − 1, k − 1) + C(n − 1, k).', 'Every committee either contains Anna or not, so there are C(n − 1, k − 1) + C(n − 1, k) committees.'), need: ['with', 'without'], by: 'rule', ref: 'sum' },
  { id: 'g', text: bi('Оба числа считают одни и те же комитеты, поэтому C(n, k) = C(n − 1, k − 1) + C(n − 1, k).', 'Both numbers count the same committees, so C(n, k) = C(n − 1, k − 1) + C(n − 1, k).'), need: ['left', 'split'], by: 'rule', ref: 'two-ways' },
], [
  { id: 'x-mul', text: bi('Комитетов с Аней и без неё C(n − 1, k − 1)·C(n − 1, k).', 'There are C(n − 1, k − 1)·C(n − 1, k) committees with and without Anna.'), why: bi('комитет либо с Аней, либо без неё: части не пересекаются, и их размеры складываются, а не перемножаются.', 'a committee is either with Anna or without her: the parts do not overlap, and their sizes add instead of multiplying.') },
], { defs: [BINOM], rules: [SUM, TWO_WAYS] });

// ── the row sum: C(n, 0) + … + C(n, n) = 2ⁿ ──

export const ROW_SUM = both(P('row-sum'), bi('C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ.', 'C(n, 0) + C(n, 1) + … + C(n, n) = 2ⁿ.'), [
  { id: 'set', text: bi('Посчитаем все подмножества множества из n элементов.', 'Count all subsets of a set of n elements.') },
  { id: 'bits', text: bi('Для каждого элемента есть два варианта, взять его или нет, поэтому подмножеств 2ⁿ.', 'Each element has two options, in or out, so there are 2ⁿ subsets.'), need: ['set'], by: 'rule', ref: 'product' },
  { id: 'sizes', text: bi('По размеру подмножества делятся на непересекающиеся группы размеров 0, 1, …, n; в группе размера k их C(n, k).', 'By size the subsets fall into disjoint groups of sizes 0, 1, …, n; the group of size k holds C(n, k).'), need: ['set'], by: 'def', ref: 'binom' },
  { id: 'add', text: bi('Значит, подмножеств C(n, 0) + C(n, 1) + … + C(n, n).', 'So there are C(n, 0) + C(n, 1) + … + C(n, n) subsets.'), need: ['sizes'], by: 'rule', ref: 'sum' },
  { id: 'g', text: bi('Оба числа считают одни и те же подмножества, поэтому C(n, 0) + … + C(n, n) = 2ⁿ.', 'Both numbers count the same subsets, so C(n, 0) + … + C(n, n) = 2ⁿ.'), need: ['bits', 'add'], by: 'rule', ref: 'two-ways' },
], [
  { id: 'x-n', text: bi('Каждый элемент либо в подмножестве, либо нет, поэтому подмножеств 2·n.', 'Each element is either in the subset or not, so there are 2·n subsets.'), why: bi('выборы для разных элементов делаются одновременно и перемножаются: 2·2·…·2 = 2ⁿ.', 'the choices for different elements are made together and multiply: 2·2·…·2 = 2ⁿ.') },
], { defs: [BINOM], rules: [PRODUCT, SUM, TWO_WAYS] });

// ── pigeonhole: ten numbers below 100 have two disjoint subsets with equal sums ──

export const EQUAL_SUMS = both(P('equal-sums'), bi('Среди любых десяти различных натуральных чисел от 1 до 99 найдутся два непересекающихся непустых набора с одинаковой суммой.', 'Among any ten different natural numbers from 1 to 99 there are two disjoint non-empty groups with the same sum.'), [
  { id: 'subs', text: bi('У десяти чисел 2¹⁰ = 1024 подмножества, из них 1023 непустых.', 'Ten numbers have 2¹⁰ = 1024 subsets, 1023 of them non-empty.'), by: 'rule', ref: 'product' },
  { id: 'range', text: bi('Сумма непустого подмножества не меньше 1 и не больше 90 + 91 + … + 99 = 945, то есть возможных сумм не больше 945.', 'The sum of a non-empty subset is at least 1 and at most 90 + 91 + … + 99 = 945, so there are at most 945 possible sums.') },
  { id: 'two', text: bi('Подмножеств 1023, а сумм не больше 945, поэтому у двух разных подмножеств A и B одинаковые суммы.', 'There are 1023 subsets and at most 945 sums, so two different subsets A and B have equal sums.'), need: ['subs', 'range'], by: 'rule', ref: 'pigeon' },
  { id: 'cut', text: bi('Уберём из A и из B их общие числа: суммы уменьшатся на одно и то же, и останутся равными.', 'Remove the common numbers from A and from B: both sums drop by the same amount and stay equal.'), need: ['two'], by: 'algebra' },
  { id: 'g', text: bi('Остатки не пересекаются и не пусты, ведь A ≠ B и ни одно из них не содержит другое при равных суммах: это и есть два искомых набора.', 'The remainders are disjoint and non-empty, since A ≠ B and neither contains the other when the sums are equal: these are the two groups sought.'), need: ['cut'], by: 'step' },
], [
  { id: 'x-sum', text: bi('Сумм не больше 99, поэтому уже среди 100 подмножеств две суммы совпадут.', 'There are at most 99 sums, so already among 100 subsets two sums coincide.'), why: bi('сумма подмножества может быть больше 99: она складывается из нескольких чисел, до 945.', 'a subset’s sum can exceed 99: it adds several numbers, up to 945.') },
], { rules: [PRODUCT, PIGEON] });

// ── pigeonhole: no lossless compressor shortens every file ──

export const COMPRESSION = both(P('compression'), bi('Никакая программа сжатия без потерь не может сделать короче каждый файл длины n бит.', 'No lossless compression program can make every file of n bits shorter.'), [
  { id: 'assume', text: bi('Предположим, программа делает короче каждый файл длины n бит.', 'Suppose a program makes every file of n bits shorter.') },
  { id: 'files', text: bi('Файлов длины n бит 2ⁿ.', 'There are 2ⁿ files of n bits.'), by: 'rule', ref: 'product' },
  { id: 'short', text: bi('Файлов короче n бит 1 + 2 + 4 + … + 2ⁿ⁻¹ = 2ⁿ − 1, считая пустой.', 'There are 1 + 2 + 4 + … + 2ⁿ⁻¹ = 2ⁿ − 1 files shorter than n bits, the empty one included.'), by: 'rule', ref: 'sum' },
  { id: 'clash', text: bi('2ⁿ файлов переходят в 2ⁿ − 1 более коротких, поэтому два разных файла сжимаются в один и тот же.', '2ⁿ files go to 2ⁿ − 1 shorter ones, so two different files compress to the same one.'), need: ['assume', 'files', 'short'], by: 'rule', ref: 'pigeon' },
  { id: 'g', text: bi('Распаковка не может вернуть из одного сжатого файла оба исходных, поэтому сжатие с потерями. Противоречие: такой программы нет.', 'Decompression cannot recover both originals from one compressed file, so the compression loses data. A contradiction: no such program exists.'), need: ['clash'], by: 'step' },
], [
  { id: 'x-zip', text: bi('Архиватор делает короче текстовые файлы, поэтому делает короче и любой файл.', 'An archiver makes text files shorter, so it makes any file shorter.'), why: bi('тексты сжимаются, потому что в них много повторов; файлы без повторов архиватор делает чуть длиннее.', 'texts compress because they repeat a lot; files without repetitions come out slightly longer from an archiver.') },
], { rules: [PRODUCT, SUM, PIGEON] });

// ── find the error ──

export const FIND_DOUBLE: FindErrorProblem = {
  id: P('find-double'),
  claim: bi('«Теорема»: четырёхзначных кодов из цифр 0–9 хотя бы с одной семёркой 4·10³ = 4000. «Доказательство».', '“Theorem”: there are 4·10³ = 4000 four-digit codes of digits 0–9 with at least one seven. “Proof”.'),
  steps: [
    bi('Выберем, на каком из четырёх мест стоит семёрка: 4 способа.', 'Choose which of the four places holds the seven: 4 ways.'),
    bi('Остальные три места заполним любыми цифрами: 10³ способов.', 'Fill the other three places with any digits: 10³ ways.'),
    bi('Каждый код с семёркой получается одним таким выбором, поэтому кодов 4·10³ = 4000.', 'Every code with a seven arises from one such choice, so there are 4·10³ = 4000 codes.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'twice', text: bi('Код с двумя семёрками, например 7707, получается несколькими выборами места, поэтому он посчитан несколько раз. Верный ответ: 10⁴ − 9⁴ = 3439.', 'A code with two sevens, such as 7707, arises from several choices of the place, so it is counted several times. The right answer: 10⁴ − 9⁴ = 3439.'), correct: true },
    { id: 'places', text: bi('Место для семёрки выбирается не 4 способами.', 'The place of the seven is not chosen in 4 ways.'), why: bi('мест четыре, и любое годится: здесь ошибки нет.', 'there are four places, and any will do: there is no error here.') },
    { id: 'rest', text: bi('Остальные места нельзя заполнять семёрками.', 'The other places cannot be filled with sevens.'), why: bi('можно: в коде может быть несколько семёрок. Ошибка в том, что такой код посчитан несколько раз.', 'they can: a code may have several sevens. The error is that such a code is counted several times.') },
  ],
  keys: { ru: [['дважды'], ['несколько', 'раз'], ['две', 'семёрк'], ['3439']], en: [['twice'], ['several', 'times'], ['two', 'sevens'], ['3439']] },
  explain: bi('Шаг 3 утверждает, что каждый код получается одним выбором, но код 7707 получается тремя: семёрку можно «назначить» на место 1, 2 или 4. Проще считать через дополнение: всех кодов 10⁴, без семёрок 9⁴, с семёркой 10⁴ − 9⁴ = 3439.', 'Step 3 claims every code arises from one choice, but the code 7707 arises from three: the seven can be “assigned” to place 1, 2 or 4. The complement is simpler: there are 10⁴ codes in all, 9⁴ without a seven, and 10⁴ − 9⁴ = 3439 with one.'),
};
export const FIND_DOUBLE_CASE: ProofCase = { mode: 'finderror', problem: FIND_DOUBLE, right: [{ step: 2, reason: 'twice' }, { step: 2, text: 'код 7707 посчитан несколько раз' }], wrong: [{ step: 0, reason: 'places' }, { step: 1, reason: 'rest' }] };

export const FIND_BARS: FindErrorProblem = {
  id: P('find-bars'),
  claim: bi('«Теорема»: 5 одинаковых яблок можно разложить по 3 корзинам 42 способами. «Доказательство».', '“Theorem”: 5 identical apples can be put into 3 baskets in 42 ways. “Proof”.'),
  steps: [
    bi('Выложим 5 яблок и 2 перегородки в ряд из 7 мест.', 'Lay out 5 apples and 2 bars in a row of 7 places.'),
    bi('Места для перегородок выбираются C(7, 2) = 21 способом.', 'The places of the bars are chosen in C(7, 2) = 21 ways.'),
    bi('Перегородки можно поменять местами, поэтому каждую расстановку считаем дважды: 2·21 = 42.', 'The bars can be swapped, so every arrangement counts twice: 2·21 = 42.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'same', text: bi('Перегородки одинаковые: если поменять их местами, получится та же расстановка и то же распределение яблок. Ответ 21.', 'The bars are identical: swapping them gives the same arrangement and the same distribution of apples. The answer is 21.'), correct: true },
    { id: 'seven', text: bi('Мест в ряду не 7.', 'The row does not have 7 places.'), why: bi('5 яблок и 2 перегородки занимают ровно 7 мест.', '5 apples and 2 bars take exactly 7 places.') },
    { id: 'c72', text: bi('C(7, 2) не равно 21.', 'C(7, 2) is not 21.'), why: bi('C(7, 2) = 7·6 / 2 = 21.', 'C(7, 2) = 7·6 / 2 = 21.') },
  ],
  keys: { ru: [['одинаков'], ['та же', 'расстановк'], ['21']], en: [['identical'], ['same', 'arrangement'], ['21']] },
  explain: bi('Перегородка — только граница между корзинами, у неё нет имени. Если поменять две перегородки местами, ряд не изменится, поэтому множить на 2 нельзя. Ответ C(7, 2) = 21.', 'A bar is only a boundary between baskets and has no name. Swapping two bars leaves the row unchanged, so multiplying by 2 is wrong. The answer is C(7, 2) = 21.'),
};
export const FIND_BARS_CASE: ProofCase = { mode: 'finderror', problem: FIND_BARS, right: [{ step: 2, reason: 'same' }, { step: 2, text: 'перегородки одинаковые, ответ 21' }], wrong: [{ step: 0, reason: 'seven' }, { step: 1, reason: 'c72' }] };

export const FIND_PIGEON: FindErrorProblem = {
  id: P('find-pigeon'),
  claim: bi('«Теорема»: в группе из 13 человек у каждого месяца есть хотя бы один именинник. «Доказательство».', '“Theorem”: in a group of 13 people every month has at least one birthday. “Proof”.'),
  steps: [
    bi('Месяцев 12, а людей 13.', 'There are 12 months and 13 people.'),
    bi('По принципу Дирихле в каком-то месяце родились хотя бы двое.', 'By the pigeonhole principle at least two were born in some month.'),
    bi('Людей больше, чем месяцев, поэтому в каждом месяце родился хотя бы один.', 'There are more people than months, so at least one was born in every month.'),
  ],
  wrong: 2,
  reasons: [
    { id: 'converse', text: bi('Принцип Дирихле говорит, что в каком-то ящике хотя бы два предмета, но не говорит, что пустых ящиков нет. Все 13 человек могут родиться в январе.', 'The pigeonhole principle says some box holds at least two objects, but not that no box is empty. All 13 people may be born in January.'), correct: true },
    { id: 'count', text: bi('Месяцев не 12.', 'There are not 12 months.'), why: bi('месяцев 12, ошибка не в подсчёте.', 'there are 12 months; the error is not in the count.') },
    { id: 'rule', text: bi('Принцип Дирихле здесь не применим.', 'The pigeonhole principle does not apply here.'), why: bi('применим: 13 предметов в 12 ящиках, и шаг 2 верен.', 'it applies: 13 objects in 12 boxes, and step 2 is right.') },
  ],
  keys: { ru: [['январ'], ['пуст'], ['все', '13']], en: [['january'], ['empty'], ['all', '13']] },
  explain: bi('Шаг 3 не следует из принципа Дирихле: он гарантирует переполненный ящик, а не отсутствие пустых. Контрпример: все 13 человек родились в январе.', 'Step 3 does not follow from the pigeonhole principle: it guarantees an overfull box, not the absence of empty ones. A counterexample: all 13 people were born in January.'),
};
export const FIND_PIGEON_CASE: ProofCase = { mode: 'finderror', problem: FIND_PIGEON, right: [{ step: 2, reason: 'converse' }, { step: 2, text: 'все 13 могут родиться в январе' }], wrong: [{ step: 0, reason: 'count' }, { step: 1, reason: 'rule' }] };

export const M08_PROOFS: ProofCase[] = [
  DIVISION.blocks, DIVISION.steps, PASCAL.blocks, PASCAL.steps, ROW_SUM.blocks, ROW_SUM.steps, EQUAL_SUMS.blocks, EQUAL_SUMS.steps, COMPRESSION.blocks, COMPRESSION.steps,
  FIND_DOUBLE_CASE, FIND_BARS_CASE, FIND_PIGEON_CASE,
];
