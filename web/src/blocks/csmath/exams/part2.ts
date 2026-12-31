// The exam of part 2 «Числа и криптография» (modules 5–7, plan §7). Each task
// joins skills of several modules. Critical: decrypting RSA through the
// Chinese theorem (25) and two keys with a shared prime found by the gcd
// (20). Then a Diffie–Hellman power with a huge exponent (15), a proof in
// steps from a pool of two (20), a table size coprime to the key step (10)
// and the beyond task, a square root of 1 modulo p·q other than ±1 (10).

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, proofTask } from '../shared';
import { INV_IFF } from '../m06/proofs';
import { RSA_COPRIME } from '../m07/proofs';
import * as X from './problems/part2';

const E = (x: string) => `csmath.exam.part2.${x}`;

const RSA_CRT = mathTask(E('rsa-crt'), math(E('rsa-crt-q'), bi('Ключ RSA: p = {p}, q = {q}, закрытый показатель d = {d}. Перехвачен шифротекст c = {c}. Найдите сообщение m. Так расшифровывают настоящие программы: сначала считают c^d mod p и c^d mod q (показатели можно сократить до {dp} и {dq}), затем склеивают два остатка китайской теоремой.', 'An RSA key: p = {p}, q = {q}, private exponent d = {d}. The ciphertext c = {c} was intercepted. Find the message m. This is how real programs decrypt: first compute c^d mod p and c^d mod q (the exponents can be reduced to {dp} and {dq}), then glue the two remainders with the Chinese theorem.'), X.rsaCrt, { concepts: ['csmath.rsa', 'csmath.crt', 'csmath.fermat-little'] }), { weight: 25, critical: true });

const SHARED = mathTask(E('shared-prime'), math(E('shared-prime-q'), bi('Генератор ключей на складском сканере выдал два модуля RSA, n₁ = {n1} и n₂ = {n2}, и случайно взял для обоих одно простое число. Найдите это общее простое число.', 'The key generator of a warehouse scanner produced two RSA moduli, n₁ = {n1} and n₂ = {n2}, and by accident took one prime for both. Find this shared prime.'), X.sharedPrime, { concepts: ['csmath.gcd', 'csmath.euclid-algorithm', 'csmath.textbook-rsa-attacks'] }), { weight: 20, critical: true });

const DH_HUGE = mathTask(E('dh-huge'), math(E('dh-huge-q'), bi('В обмене Диффи — Хеллмана p = {p} и g = {g}, а тайное число Алисы a = {a}. Какое число A = gᵃ mod p она отправит?', 'In a Diffie–Hellman exchange p = {p} and g = {g}, and Alice’s secret number is a = {a}. Which number A = gᵃ mod p will she send?'), X.dhHuge, { concepts: ['csmath.diffie-hellman', 'csmath.fermat-little'] }), { weight: 15 });

const PROOF = [
  proofTask(E('proof-inverse'), INV_IFF.steps, bi('Когда существует обратный', 'When the inverse exists'), bi('В редакторе «Когда существует обратный» докажите, что у a есть обратный по модулю n тогда и только тогда, когда НОД(a, n) = 1. Именно поэтому открытый показатель e выбирают взаимно простым с φ(n). Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “When the inverse exists”, prove that a has an inverse modulo n if and only if gcd(a, n) = 1. This is exactly why the public exponent e is chosen coprime to φ(n). Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.modular-inverse', 'csmath.bezout'] }),
  proofTask(E('proof-rsa'), RSA_COPRIME.steps, bi('RSA через теорему Эйлера', 'RSA through Euler’s theorem'), bi('В редакторе «RSA через теорему Эйлера» докажите, что при НОД(m, n) = 1 из c ≡ mᵉ (mod n) следует cᵈ ≡ m (mod n). Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “RSA through Euler’s theorem”, prove that when gcd(m, n) = 1, c ≡ mᵉ (mod n) implies cᵈ ≡ m (mod n). Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.rsa', 'csmath.euler-theorem'] }),
];

const TABLE = mathTask(E('table-size'), math(E('table-size-q'), bi('Все ключи кратны {s}, а номер корзины — остаток от деления ключа на размер таблицы. Найдите наименьший размер таблицы не меньше {N}, при котором ключи займут все корзины.', 'All keys are multiples of {s}, and the bucket number is the remainder of the key divided by the table size. Find the smallest table size of at least {N} at which the keys take all buckets.'), X.tableSize, { concepts: ['csmath.hash-modular', 'csmath.gcd'] }), { weight: 10 });

const BEYOND = mathTask(E('beyond'), math(E('beyond-q'), bi('В уроках такого не было. n = {n} — произведение двух разных простых чисел. Найдите наименьшее x, для которого 1 < x < n − 1 и x² ≡ 1 (mod n). Подсказка: x² ≡ 1 по простому модулю означает x ≡ 1 или x ≡ −1; разложите n и соберите x китайской теоремой из разных знаков.', 'The lessons had no such task. n = {n} is a product of two different primes. Find the smallest x with 1 < x < n − 1 and x² ≡ 1 (mod n). Hint: x² ≡ 1 modulo a prime means x ≡ 1 or x ≡ −1; factor n and assemble x with the Chinese theorem from different signs.'), X.sqrtOne, { concepts: ['csmath.crt', 'csmath.field-zp'] }), { weight: 10, beyond: true });

export const PART2_EXAM: Exam = {
  id: 'csmath.exam.part2',
  block: 'csmath',
  title: bi('Экзамен части 2. Числа и криптография', 'Part 2 exam. Numbers and cryptography'),
  intro: bi(
    'Экзамен проверяет часть 2 целиком, модули 5–7, и каждое задание соединяет навыки нескольких модулей. Два задания критические, и без них экзамен не засчитывается даже при высоком балле: расшифрование RSA через китайскую теорему и поиск общего простого числа двух ключей. Остальные задания — обмен Диффи — Хеллмана с огромным показателем, доказательство шагами, размер хеш-таблицы и задание, которого не было в уроках. Считать удобно в Python, справочник курса открыт.',
    'The exam checks part 2 as a whole, modules 5–7, and every task joins skills of several modules. Two tasks are critical, and without them the exam does not count even with a high score: RSA decryption through the Chinese theorem and finding the shared prime of two keys. The other tasks are a Diffie–Hellman exchange with a huge exponent, a proof in steps, the size of a hash table and a task the lessons did not have. It is convenient to compute in Python, and the course handbook is open.',
  ),
  minutes: 75,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(PROOF),
  tasks: [RSA_CRT, SHARED, DH_HUGE, ...PROOF.map((w) => w.task), TABLE, BEYOND],
  explain: [
    {
      id: E('explain-chain'),
      prompt: bi('Проследите, на какие результаты модулей 5 и 6 опирается RSA: где нужен алгоритм Евклида, где теорема Эйлера или Ферма и где китайская теорема.', 'Trace which results of modules 5 and 6 RSA rests on: where the Euclidean algorithm is needed, where Euler’s or Fermat’s theorem and where the Chinese theorem.'),
      keyPoints: [
        bi('Расширенный алгоритм Евклида находит d — обратный к e по модулю φ(n); он существует, только если НОД(e, φ(n)) = 1.', 'The extended Euclidean algorithm finds d, the inverse of e modulo φ(n); it exists only if gcd(e, φ(n)) = 1.'),
        bi('Теорема Эйлера (или Ферма по модулю p и q) объясняет, почему mᵉᵈ ≡ m.', 'Euler’s theorem (or Fermat’s modulo p and q) explains why mᵉᵈ ≡ m.'),
        bi('Китайская теорема склеивает результаты по p и q и ускоряет расшифрование; она же стоит за атакой на трёх получателей.', 'The Chinese theorem glues the results modulo p and q and speeds decryption up; it is also behind the three-recipient attack.'),
      ],
    },
  ],
};

export const PART2_GOALS: Record<string, number> = {
  [E('rsa-crt')]: 5,
  [E('shared-prime')]: 5,
  [E('dh-huge')]: 5,
  [E('proof-inverse')]: 2,
  [E('proof-rsa')]: 2,
  [E('table-size')]: 4,
  [E('beyond')]: 4,
};

export const PART2_EXAMS: Exam[] = [PART2_EXAM];
