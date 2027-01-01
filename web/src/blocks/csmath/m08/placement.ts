// The level check of part 3 «Дискретная математика», built so far from
// modules 8 and 9 (module 10 adds its tasks when it is built): the product
// rule, arrangements, combinations, a binomial coefficient, stars and bars,
// the pigeonhole principle, inclusion–exclusion, a geometric sum and a linear
// recurrence. The key tasks are the committee, the equation in non-negative
// integers, the count of multiples and the linear recurrence. None of the
// tasks repeats a lesson task.

import { bi } from '../../../core/i18n';
import type { PlacementTask } from '../../../core/types';
import { math } from '../shared';

const P = (x: string) => `csmath.place.p3.${x}`;

export const M08_PLACEMENT: PlacementTask[] = [
  {
    id: P('plates'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.product-rule'],
    item: math(P('plates-q'), bi('Номер склада состоит из двух латинских букв (их 26) и трёх цифр, например AB-042. Буквы и цифры могут повторяться. Сколько существует таких номеров?', 'A warehouse code is two Latin letters (there are 26) followed by three digits, for example AB-042. Letters and digits may repeat. How many such codes are there?'), { type: 'number', value: '676000', exact: true, mistakes: [{ id: 'norep', answer: '468000', why: bi('Так считают номера без повторов: 26·25·10·9·8. По условию повторять можно, и на каждом месте выбор полный: 26·26·10·10·10 = 676 000.', 'This counts codes without repeats: 26·25·10·9·8. Repeats are allowed, so every place has the full choice: 26·26·10·10·10 = 676,000.') }] }),
  },
  {
    id: P('podium'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.permutation'],
    item: math(P('podium-q'), bi('В забеге 8 бегунов. Сколькими способами можно распределить золото, серебро и бронзу?', 'Eight runners take part in a race. In how many ways can the gold, silver and bronze be awarded?'), { type: 'number', value: '336', exact: true, mistakes: [{ id: 'comb', answer: '56', why: bi('56 — число троек призёров без учёта мест. Медали разные, поэтому каждая тройка даёт 3! = 6 распределений: 8·7·6 = 336.', '56 is the number of trios of winners regardless of places. The medals differ, so every trio gives 3! = 6 awards: 8·7·6 = 336.') }] }),
  },
  {
    id: P('committee'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csmath.combination'],
    item: math(P('committee-q'), bi('Из 10 сотрудников выбирают рабочую группу из 4 человек, роли в группе одинаковые. Сколько существует таких групп?', 'A working group of 4 people is chosen from 10 employees, and all roles in the group are the same. How many such groups are there?'), { type: 'number', value: '210', exact: true, mistakes: [{ id: 'perm', answer: '5040', why: bi('5040 = 10·9·8·7 считает упорядоченные четвёрки. Каждая группа встречается среди них 4! = 24 раза: 5040 / 24 = 210.', '5040 = 10·9·8·7 counts ordered foursomes. Each group appears among them 4! = 24 times: 5040 / 24 = 210.') }] }),
  },
  {
    id: P('coefficient'), kind: 'quiz', level: 'experienced', key: false, concepts: ['csmath.binomial-theorem'],
    item: math(P('coefficient-q'), bi('Найдите коэффициент при x² в разложении (2 + x)⁵.', 'Find the coefficient of x² in the expansion of (2 + x)⁵.'), { type: 'number', value: '80', exact: true, mistakes: [{ id: 'nopow', answer: '10', why: bi('10 = C(5, 2) — только число способов выбрать два множителя x. Остальные три множителя дают по 2, поэтому коэффициент 10·2³ = 80.', '10 = C(5, 2) is only the number of ways to pick two factors x. The other three factors give 2 each, so the coefficient is 10·2³ = 80.') }] }),
  },
  {
    id: P('equation'), kind: 'quiz', level: 'experienced', key: true, concepts: ['csmath.stars-and-bars'],
    item: math(P('equation-q'), bi('Сколько решений в целых неотрицательных числах у уравнения x + y + z = 10?', 'How many solutions in non-negative integers does the equation x + y + z = 10 have?'), { type: 'number', value: '66', exact: true, mistakes: [{ id: 'positive', answer: '36', why: bi('36 = C(9, 2) — число решений в положительных числах. Нули разрешены, поэтому 10 шаров и 2 перегородки занимают 12 мест: C(12, 2) = 66.', '36 = C(9, 2) is the number of solutions in positive integers. Zeros are allowed, so 10 balls and 2 bars take 12 places: C(12, 2) = 66.') }] }),
  },
  {
    id: P('remainders'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.pigeonhole'],
    item: math(P('remainders-q'), bi('Какое наименьшее количество целых чисел нужно взять, чтобы среди них наверняка нашлись два с одинаковым остатком от деления на 9?', 'What is the smallest number of integers you must take to be sure that two of them leave the same remainder on division by 9?'), { type: 'number', value: '10', exact: true, mistakes: [{ id: 'nine', answer: '9', why: bi('Девять чисел могут дать девять разных остатков, от 0 до 8. Десятое число обязательно повторит один из них: десять чисел в девяти ящиках-остатках.', 'Nine numbers may leave nine different remainders, from 0 to 8. The tenth must repeat one of them: ten numbers in nine remainder boxes.') }] }),
  },
  {
    id: P('multiples'), kind: 'quiz', level: 'experienced', key: true, concepts: ['csmath.inclusion-exclusion'],
    item: math(P('multiples-q'), bi('Сколько чисел от 1 до 1000 делятся на 3 или на 7?', 'How many numbers from 1 to 1000 are divisible by 3 or by 7?'), { type: 'number', value: '428', exact: true, mistakes: [{ id: 'twice', answer: '475', why: bi('333 + 142 = 475 считает дважды 47 чисел, кратных 21. Их нужно вычесть: 475 − 47 = 428.', '333 + 142 = 475 counts the 47 multiples of 21 twice. They must be subtracted: 475 − 47 = 428.') }] }),
  },
  {
    id: P('powers'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.geometric-series'],
    item: math(P('powers-q'), bi('Найдите сумму 1 + 2 + 4 + 8 + … + 2¹².', 'Find the sum 1 + 2 + 4 + 8 + … + 2¹².'), { type: 'number', value: '8191', exact: true, mistakes: [{ id: 'top', answer: '8192', why: bi('8192 = 2¹³ на единицу больше суммы: 1 + 2 + … + 2¹² = 2¹³ − 1.', '8192 = 2¹³ is one more than the sum: 1 + 2 + … + 2¹² = 2¹³ − 1.') }, { id: 'last', answer: '4096', why: bi('4096 = 2¹² — только последнее слагаемое.', '4096 = 2¹² is only the last term.') }] }, { concepts: ['csmath.geometric-series'] }),
  },
  {
    id: P('recurrence'), kind: 'quiz', level: 'experienced', key: true, concepts: ['csmath.linear-recurrence'],
    item: math(P('recurrence-q'), bi('Последовательность задана так: a₀ = 1, a₁ = 4 и aₙ = 4aₙ₋₁ − 4aₙ₋₂ при n ≥ 2. Найдите формулу для aₙ. Степень можно записать знаком «^», например 2^n.', 'A sequence is given by a₀ = 1, a₁ = 4 and aₙ = 4aₙ₋₁ − 4aₙ₋₂ for n ≥ 2. Find a formula for aₙ. A power may be written with the sign ^, for example 2^n.'), { type: 'expr', value: '(n + 1)*2^n', vars: { n: { min: 0, max: 12, int: true } }, mistakes: [{ id: 'pow', answer: '2^n', why: bi('2ⁿ даёт a₁ = 2, а a₁ = 4. Корень характеристического уравнения r² = 4r − 4 двойной, r = 2, поэтому решение ищут в виде (A + B·n)·2ⁿ: A = 1, B = 1.', '2ⁿ gives a₁ = 2, but a₁ = 4. The characteristic equation r² = 4r − 4 has the double root r = 2, so the solution is sought as (A + B·n)·2ⁿ: A = 1, B = 1.') }, { id: 'four', answer: '4^n', why: bi('4ⁿ даёт a₂ = 16, а по правилу a₂ = 4·4 − 4·1 = 12.', '4ⁿ gives a₂ = 16, but the rule gives a₂ = 4·4 − 4·1 = 12.') }] }, { concepts: ['csmath.linear-recurrence'] }),
  },
  {
    id: P('handshake'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csmath.handshake-lemma'],
    item: {
      id: P('handshake-q'), kind: 'order', key: true, concepts: ['csmath.handshake-lemma'],
      prompt: bi('Расставьте шаги доказательства того, что в любом графе вершин нечётной степени чётное число.', 'Put in order the steps of the proof that every graph has an even number of vertices of odd degree.'),
      steps: [
        { id: 's1', text: bi('Посчитаем пары «вершина и ребро, у которого она конец».', 'Count the pairs “a vertex and an edge it is an end of”.') },
        { id: 's2', text: bi('Посчитаем их по вершинам: у вершины v ровно deg(v) таких пар, и всего пар столько, сколько сумма степеней.', 'Count them by vertices: a vertex v has exactly deg(v) such pairs, and the total is the sum of the degrees.') },
        { id: 's3', text: bi('Посчитаем те же пары по рёбрам: у каждого ребра два конца, поэтому их 2E.', 'Count the same pairs by edges: every edge has two ends, so there are 2E of them.') },
        { id: 's4', text: bi('Значит, сумма степеней равна 2E и чётна.', 'So the sum of the degrees equals 2E and is even.') },
        { id: 's5', text: bi('Если бы нечётных слагаемых было нечётное число, сумма была бы нечётной, поэтому вершин нечётной степени чётное число.', 'If there were an odd number of odd terms, the sum would be odd, so the number of vertices of odd degree is even.') },
      ],
    },
  },
];
