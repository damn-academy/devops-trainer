// The level check of part 2 «Числа и криптография» (modules 5–7, plan §4.1):
// the gcd, divisors from the factorization, a modular inverse, a power with a
// large exponent, a system of congruences, decrypting textbook RSA, a
// Diffie–Hellman secret and the buckets of a hash table. The key tasks are
// the inverse, the power and the RSA decryption. A learner who passes it may
// skip the lessons of part 2. None of the tasks repeats a lesson task.

import { bi } from '../../../core/i18n';
import type { PlacementTask } from '../../../core/types';
import { math, mcq, options } from '../shared';

const P = (x: string) => `csmath.place.p2.${x}`;

export const M07_PLACEMENT: PlacementTask[] = [
  {
    id: P('gcd'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.gcd', 'csmath.euclid-algorithm'],
    item: math(P('gcd-q'), bi('Найдите НОД(1071, 462).', 'Find gcd(1071, 462).'), { type: 'number', value: '21', exact: true, mistakes: [{ id: 'seven', answer: '7', why: bi('7 — общий делитель, но не наибольший: 1071 = 21·51 и 462 = 21·22.', '7 is a common divisor but not the greatest: 1071 = 21·51 and 462 = 21·22.') }] }),
  },
  {
    id: P('divisors'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.fundamental-theorem-arithmetic'],
    item: math(P('divisors-q'), bi('Сколько натуральных делителей у числа 360?', 'How many natural divisors does 360 have?'), { type: 'number', value: '24', exact: true, mistakes: [{ id: 'exps', answer: '6', why: bi('360 = 2³·3²·5, и делитель выбирает показатель каждого простого независимо: (3 + 1)(2 + 1)(1 + 1) = 24, а не 3 + 2 + 1.', '360 = 2³·3²·5, and a divisor chooses the exponent of each prime independently: (3 + 1)(2 + 1)(1 + 1) = 24, not 3 + 2 + 1.') }] }),
  },
  {
    id: P('inverse'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csmath.modular-inverse', 'csmath.extended-euclid'],
    item: math(P('inverse-q'), bi('Найдите обратный к 17 по модулю 100: число x от 1 до 99, для которого 17·x ≡ 1 (mod 100).', 'Find the inverse of 17 modulo 100: the number x from 1 to 99 with 17·x ≡ 1 (mod 100).'), { type: 'number', value: '53', exact: true, mistakes: [{ id: 'neg', answer: '47', why: bi('17·47 = 799 ≡ 99 ≡ −1. Обратный равен −47 ≡ 53: 17·53 = 901.', '17·47 = 799 ≡ 99 ≡ −1. The inverse is −47 ≡ 53: 17·53 = 901.') }] }, { key: true }),
  },
  {
    id: P('power'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csmath.fermat-little', 'csmath.fast-exponentiation'],
    item: math(P('power-q'), bi('Найдите 3¹⁰⁰⁰ mod 13.', 'Find 3¹⁰⁰⁰ mod 13.'), { type: 'number', value: '3', exact: true, mistakes: [{ id: 'mod13', answer: '1', why: bi('Показатель сокращают по модулю 12, а не 13: 1000 = 12·83 + 4, и 3⁴ = 81 ≡ 3.', 'The exponent is reduced modulo 12, not 13: 1000 = 12·83 + 4, and 3⁴ = 81 ≡ 3.') }] }, { key: true }),
  },
  {
    id: P('crt'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.crt'],
    item: math(P('crt-q'), bi('Найдите наименьшее x ≥ 0, которое даёт остаток 2 при делении на 5 и остаток 3 при делении на 7.', 'Find the smallest x ≥ 0 that leaves the remainder 2 on division by 5 and the remainder 3 on division by 7.'), { type: 'number', value: '17', exact: true, mistakes: [{ id: 'sum', answer: '5', why: bi('5 даёт остаток 0 при делении на 5. Подходят 17, 52, 87, …, и наименьшее из них 17.', '5 leaves the remainder 0 on division by 5. The fitting numbers are 17, 52, 87, …, and the smallest is 17.') }] }),
  },
  {
    id: P('rsa'), kind: 'quiz', level: 'experienced', key: true, concepts: ['csmath.rsa', 'csmath.modular-inverse'],
    item: math(P('rsa-q'), bi('Ключ RSA: p = 7, q = 11, открытый показатель e = 7. Расшифруйте шифротекст c = 47.', 'An RSA key: p = 7, q = 11, public exponent e = 7. Decrypt the ciphertext c = 47.'), { type: 'number', value: '5', exact: true, mistakes: [{ id: 'd', answer: '43', why: bi('43 — закрытый показатель d (7·43 = 301 = 5·60 + 1). Сообщение — 47⁴³ mod 77 = 5.', '43 is the private exponent d (7·43 = 301 = 5·60 + 1). The message is 47⁴³ mod 77 = 5.') }] }, { key: true }),
  },
  {
    id: P('dh'), kind: 'quiz', level: 'experienced', key: false, concepts: ['csmath.diffie-hellman'],
    item: math(P('dh-q'), bi('Обмен Диффи — Хеллмана: p = 11, g = 2. Алиса выбрала a = 3, Боб прислал B = 9. Какой общий секрет получит Алиса?', 'A Diffie–Hellman exchange: p = 11, g = 2. Alice chose a = 3, and Bob sent B = 9. Which shared secret will Alice get?'), { type: 'number', value: '3', exact: true, mistakes: [{ id: 'A', answer: '8', why: bi('8 = 2³ — это A, число Алисы для Боба. Секрет — B³ mod 11 = 729 mod 11 = 3.', '8 = 2³ is A, Alice’s number for Bob. The secret is B³ mod 11 = 729 mod 11 = 3.') }] }),
  },
  {
    id: P('hash'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csmath.hash-modular'],
    item: mcq(P('hash-q'), bi('Все ключи кратны 4, а таблица на 100 корзин раскладывает их по остатку от деления на 100. Сколько корзин займут ключи, если их очень много?', 'All keys are multiples of 4, and a table of 100 buckets sorts them by the remainder on division by 100. How many buckets will the keys take if there are very many of them?'), options(
      [bi('25', '25'), bi('НОД(4, 100) = 4, поэтому заняты только корзины 0, 4, 8, …, 96.', 'gcd(4, 100) = 4, so only the buckets 0, 4, 8, …, 96 are taken.')],
      [bi('100', '100'), bi('Номер корзины 4k − 100q делится на 4, и корзины с другими номерами пустуют.', 'The bucket number 4k − 100q is divisible by 4, and buckets with other numbers stay empty.')],
      [bi('4', '4'), bi('4 — шаг между занятыми корзинами, а не их число.', '4 is the step between the taken buckets, not their number.')],
    )),
  },
];
