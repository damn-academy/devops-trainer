// Practice lessons of module 7: the problems book (csmath.m07.problems:
// sixteen generated tasks mixed together and three «find the error»), the
// proof workshop (csmath.m07.proofs), the lab «Учебный RSA и четыре атаки»
// (csmath.m07.lab-rsa) and the final lesson, where the working problem about
// one message to three recipients returns.

import { bi, type Bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { MathGenerator } from '../../../engine/mathcheck/gen';
import { S, both } from '../sources';
import { code, howto, math, mcq, options, proof, quiz, task, text, toExam } from '../shared';
import { CR } from './kit';
import * as G from './problems/gen';
import { BROADCAST, CHORD, DH_CORRECT, FIND_E_CASE, FIND_EVE_CASE, FIND_REUSE_CASE, OTP, RSA_ANY, RSA_COPRIME } from './proofs';
import { LAB_RSA_BEGINNER, LAB_RSA_EXPERIENCED } from './tasks';

// ── problems book ──

const g = (id: string, prompt: Bi, gen: MathGenerator, title: Bi): Section => task({ id, title, prompt, gen });

const PROBLEMS: Section[] = [
  g('p01', bi('Сложите по XOR байты {a} и {b} и запишите результат десятичным числом.', 'XOR the bytes {a} and {b} and write the result as a decimal number.'), G.xorByte, bi('Задача 1. XOR двух байтов', 'Problem 1. XOR of two bytes')),
  g('p02', bi('p = {p}, q = {q}, e = {e}. Найдите закрытый показатель d: число от 1 до φ(n) − 1, для которого e·d ≡ 1 (mod φ(n)).', 'p = {p}, q = {q}, e = {e}. Find the private exponent d: the number from 1 to φ(n) − 1 with e·d ≡ 1 (mod φ(n)).'), G.rsaD, bi('Задача 2. Закрытый показатель', 'Problem 2. The private exponent')),
  g('p03', bi('p = {p}, g = {g}. Тайное число Алисы a = {a}, от Боба пришло B = {B}. Какой общий секрет получит Алиса?', 'p = {p}, g = {g}. Alice’s secret number is a = {a}, and Bob sent B = {B}. Which shared secret will Alice get?'), G.dhShared, bi('Задача 3. Общий секрет', 'Problem 3. The shared secret')),
  g('p04', bi('Открытый ключ: n = {n}, e = 3. Зашифруйте m = {m}.', 'The public key is n = {n}, e = 3. Encrypt m = {m}.'), G.rsaEnc, bi('Задача 4. Зашифровать', 'Problem 4. Encrypt')),
  g('p05', bi('Кривая y² = x³ + 2x + 2 над полем из 17 элементов. Найдите P + Q для P = ({px}, {py}) и Q = ({qx}, {qy}). Ответ запишите парой (x, y).', 'The curve y² = x³ + 2x + 2 over the field of 17 elements. Find P + Q for P = ({px}, {py}) and Q = ({qx}, {qy}). Write the answer as a pair (x, y).'), G.ecAdd, bi('Задача 5. Сложение точек', 'Problem 5. Adding points')),
  g('p06', bi('Найдите наименьшее x ≥ 1, для которого {g}ˣ ≡ {h} (mod {p}).', 'Find the smallest x ≥ 1 with {g}ˣ ≡ {h} (mod {p}).'), G.dlogSmall, bi('Задача 6. Дискретный логарифм', 'Problem 6. A discrete logarithm')),
  g('p07', bi('p = {p}, q = {q}, e = 3. Расшифруйте c = {c}.', 'p = {p}, q = {q}, e = 3. Decrypt c = {c}.'), G.rsaDec, bi('Задача 7. Расшифровать', 'Problem 7. Decrypt')),
  g('p08', bi('Два однобайтовых сообщения зашифрованы одним ключом: c₁ = {c1}, c₂ = {c2}. Ева знает, что первое сообщение — буква с кодом {m1}. Найдите код второго сообщения.', 'Two one-byte messages are encrypted with one key: c₁ = {c1}, c₂ = {c2}. Eve knows the first message is the letter with code {m1}. Find the code of the second message.'), G.otpReuse, bi('Задача 8. Повтор ключа', 'Problem 8. A reused key')),
  g('p09', bi('Закрытый ключ: n = {n}, d = {d}. Подпишите хеш h = {h}.', 'The private key is n = {n}, d = {d}. Sign the hash h = {h}.'), G.rsaSign, bi('Задача 9. Подпись', 'Problem 9. A signature')),
  g('p10', bi('Открытый ключ: n = {n}, e = 3. Перехвачен шифротекст c = {c}. Разложите n, найдите d и расшифруйте c.', 'The public key is n = {n}, e = 3. The ciphertext c = {c} was intercepted. Factor n, find d and decrypt c.'), G.smallModulus, bi('Задача 10. Маленький модуль', 'Problem 10. A small modulus')),
  g('p11', bi('p = {p}, g = {g}, тайное число Алисы a = {a}. Какое число A = gᵃ mod p Алиса отправит Бобу?', 'p = {p}, g = {g}, Alice’s secret number is a = {a}. Which number A = gᵃ mod p will Alice send to Bob?'), G.dhPublic, bi('Задача 11. Открытое число', 'Problem 11. The public number')),
  g('p12', bi('Кривая y² = x³ + 2x + 2 над полем из 17 элементов. Найдите 2P для P = ({px}, {py}). Ответ запишите парой (x, y).', 'The curve y² = x³ + 2x + 2 over the field of 17 elements. Find 2P for P = ({px}, {py}). Write the answer as a pair (x, y).'), G.ecDouble, bi('Задача 12. Удвоение точки', 'Problem 12. Doubling a point')),
  g('p13', bi('Одно сообщение m зашифровано с e = 3 для трёх получателей: n₁ = {n1}, n₂ = {n2}, n₃ = {n3}, шифротексты c₁ = {c1}, c₂ = {c2}, c₃ = {c3}. Найдите m.', 'One message m is encrypted with e = 3 for three recipients: n₁ = {n1}, n₂ = {n2}, n₃ = {n3}, ciphertexts c₁ = {c1}, c₂ = {c2}, c₃ = {c3}. Find m.'), G.broadcast, bi('Задача 13. Три получателя', 'Problem 13. Three recipients')),
  g('p14', bi('p = {p}, q = {q}. Найдите φ(n) для n = p·q.', 'p = {p}, q = {q}. Find φ(n) for n = p·q.'), G.rsaPhi, bi('Задача 14. φ(n)', 'Problem 14. φ(n)')),
  g('p15', bi('Открытый ключ: n = {n}, e = 3. Пришла подпись s = {s}. Какой хеш h должен быть у документа, чтобы подпись оказалась верной?', 'The public key is n = {n}, e = 3. A signature s = {s} arrived. Which hash h must the document have for the signature to be valid?'), G.rsaVerify, bi('Задача 15. Проверка подписи', 'Problem 15. Checking a signature')),
  g('p16', bi('Открытый ключ: n = {n}, e = 3. Ева умножила шифротекст сообщения m = {m} на 2³ = 8 по модулю n. Какое число получит получатель после расшифрования?', 'The public key is n = {n}, e = 3. Eve multiplied the ciphertext of the message m = {m} by 2³ = 8 modulo n. Which number will the recipient get after decryption?'), G.malleable, bi('Задача 16. Подмена шифротекста', 'Problem 16. A swapped ciphertext')),
];

export const PROBLEMS_LESSON: Lesson = {
  id: 'csmath.m07.problems',
  block: 'csmath',
  title: bi('Задачник модуля 7', 'Problems of module 7'),
  summary: bi('Шестнадцать задач на весь модуль вперемешку: XOR и повтор ключа, обмен Диффи — Хеллмана и дискретный логарифм, ключи, шифрование и подпись RSA, атаки на учебный RSA и сложение точек кривой. В конце три чужих доказательства с ошибкой.', 'Sixteen problems on the whole module, mixed: XOR and a reused key, the Diffie–Hellman exchange and the discrete logarithm, RSA keys, encryption and signatures, attacks on textbook RSA and adding curve points. At the end, three proofs by someone else with an error.'),
  introduces: [],
  uses: ['csmath.xor', 'csmath.one-time-pad', 'csmath.diffie-hellman', 'csmath.discrete-log', 'csmath.rsa', 'csmath.digital-signature', 'csmath.textbook-rsa-attacks', 'csmath.elliptic-curve', 'csmath.crt', 'csmath.modular-inverse'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, CR.rsa78),
  sections: [
    text(
      'intro',
      'Задачи идут вперемешку, и по условию приходится решать, какой приём нужен: сложить по XOR, возвести в степень по модулю, найти обратный расширенным алгоритмом Евклида, склеить остатки китайской теоремой или посчитать наклон прямой в поле вычетов. Числа маленькие, их можно считать на бумаге, но проверять себя в Python полезно: `pow(c, d, n)` и `pow(e, -1, phi)` делают ровно то, что делаете вы.',
      'The problems are mixed, and the statement tells you which method is needed: add with XOR, raise to a power modulo n, find an inverse with the extended Euclidean algorithm, glue remainders with the Chinese theorem or compute the slope of a line in the field of remainders. The numbers are small enough for paper, but checking yourself in Python is useful: `pow(c, d, n)` and `pow(e, -1, phi)` do exactly what you do.',
      'try',
    ),
    ...PROBLEMS,
    text(
      'find-intro',
      'Последние три задачи — чужие доказательства. В каждом выберите первый неверный шаг и причину, по которой он неверен: из списка или своими словами.',
      'The last three problems are proofs by someone else. In each, choose the first wrong step and the reason it is wrong: from the list or in your own words.',
      'explain',
    ),
    proof('f1', FIND_REUSE_CASE, bi('Задача 17. Найдите ошибку', 'Problem 17. Find the error')),
    proof('f2', FIND_EVE_CASE, bi('Задача 18. Найдите ошибку', 'Problem 18. Find the error')),
    proof('f3', FIND_E_CASE, bi('Задача 19. Найдите ошибку', 'Problem 19. Find the error')),
  ],
};

// ── workshop ──

const BLOCKS_HOWTO = howto(
  'blocks-howto',
  'Строки доказательства перемешаны, и среди них есть лишние. Кнопка «Добавить в доказательство» переносит строку вниз, а стрелки ↑ и ↓ меняют её место. «Проверить» показывает первую строку, которая стоит не на месте или не подходит. Засчитывается любой порядок, в котором каждая строка стоит после тех, на которые опирается.',
  'The lines of the proof are shuffled, and some are extra. The Add to the proof button moves a line down, and the arrows ↑ and ↓ change its place. Check shows the first line that is out of place or does not fit. Any order in which every line stands after the lines it rests on is accepted.',
);
const STEPS_HOWTO = howto(
  'steps-howto',
  'В пошаговом режиме для каждого шага выберите утверждение, обоснование и номера шагов, на которые он опирается. Обоснование «по определению», «по лемме» или «по правилу» требует выбрать, какое определение, лемма или правило имеется в виду; их список стоит над полем доказательства.',
  'In the step mode, for every step choose the statement, the justification and the numbers of the steps it rests on. The justification “by definition”, “by a lemma” or “by a rule” requires choosing which definition, lemma or rule is meant; their list stands above the proof field.',
);

export const PROOFS_LESSON: Lesson = {
  id: 'csmath.m07.proofs',
  block: 'csmath',
  title: bi('Мастерская доказательств модуля 7', 'Proof workshop of module 7'),
  summary: bi('Шесть доказательств о шифрах: одноразовый блокнот расшифровывается, обмен Диффи — Хеллмана даёт один секрет, RSA возвращает сообщение сначала для m, взаимно простого с n, потом для любого m, атака на трёх получателей восстанавливает m³ и прямая через две точки кривой пересекает её в третьей.', 'Six proofs about ciphers: the one-time pad decrypts, the Diffie–Hellman exchange gives one secret, RSA returns the message first for m coprime to n and then for every m, the three-recipient attack recovers m³, and the line through two points of a curve meets it at a third.'),
  introduces: [],
  uses: ['csmath.xor', 'csmath.diffie-hellman', 'csmath.rsa', 'csmath.euler-theorem', 'csmath.fermat-little', 'csmath.crt', 'csmath.textbook-rsa-attacks', 'csmath.elliptic-curve', 'csmath.proof-writing'],
  tier: 'core',
  minutes: 60,
  math: true,
  sources: both(S.mcs, CR.rsa78, S.proofBlocks),
  sections: [
    text(
      'intro',
      'В каждом доказательстве одна главная идея, и её стоит назвать себе до того, как собирать строки: ключ, сложенный с собой по XOR, исчезает; (gᵃ)ᵇ = (gᵇ)ᵃ; показатель e·d на единицу больше кратного φ(n); если теорема Эйлера неприменима, сравнение проверяют по модулю p и по модулю q отдельно; маленькое m³ не успевает «обернуться» вокруг n₁n₂n₃; сумма корней кубического уравнения известна заранее.',
      'Each proof has one main idea, and it is worth naming it to yourself before assembling the lines: a key added to itself with XOR disappears; (gᵃ)ᵇ = (gᵇ)ᵃ; the exponent e·d is one more than a multiple of φ(n); when Euler’s theorem does not apply, the congruence is checked modulo p and modulo q separately; a small m³ never “wraps around” n₁n₂n₃; the sum of the roots of a cubic equation is known in advance.',
      'explain',
    ),
    BLOCKS_HOWTO,
    proof('w1', RSA_ANY.blocks, bi('Доказательство 1. RSA для любого m', 'Proof 1. RSA for every m'), bi('Соберите из блоков доказательство того, что mᵉᵈ ≡ m (mod n) для любого целого m.', 'Assemble from the blocks a proof that mᵉᵈ ≡ m (mod n) for every integer m.')),
    proof('w2', BROADCAST.blocks, bi('Доказательство 2. Три получателя', 'Proof 2. Three recipients'), bi('Соберите из блоков доказательство того, что решение системы по китайской теореме равно m³ как целое число.', 'Assemble from the blocks a proof that the solution of the system by the Chinese theorem equals m³ as a whole number.')),
    proof('w3', CHORD.blocks, bi('Доказательство 3. Третья точка прямой', 'Proof 3. The third point of a line'), bi('Соберите из блоков доказательство того, что прямая через две точки кривой пересекает её ещё в одной точке.', 'Assemble from the blocks a proof that the line through two points of a curve meets it at one more point.')),
    STEPS_HOWTO,
    proof('w4', OTP.steps, bi('Доказательство 4. Одноразовый блокнот', 'Proof 4. The one-time pad'), bi('Запишите шагами доказательство того, что из c = m ⊕ k следует c ⊕ k = m.', 'Write in steps a proof that c = m ⊕ k implies c ⊕ k = m.')),
    proof('w5', DH_CORRECT.steps, bi('Доказательство 5. Один секрет на двоих', 'Proof 5. One secret for two'), bi('Запишите шагами доказательство того, что Алиса и Боб получают одно и то же число gᵃᵇ mod p.', 'Write in steps a proof that Alice and Bob get one and the same number gᵃᵇ mod p.')),
    proof('w6', RSA_COPRIME.steps, bi('Доказательство 6. RSA через теорему Эйлера', 'Proof 6. RSA through Euler’s theorem'), bi('Запишите шагами доказательство того, что при НОД(m, n) = 1 расшифрование возвращает m.', 'Write in steps a proof that decryption returns m when gcd(m, n) = 1.')),
  ],
};

// ── lab ──

export const LAB_LESSON: Lesson = {
  id: 'csmath.m07.lab-rsa',
  block: 'csmath',
  title: bi('Лабораторная: учебный RSA и четыре атаки', 'Lab: textbook RSA and four attacks'),
  summary: bi('Вы пишете на Python поиск простых чисел, построение ключа RSA, шифрование, расшифрование, подпись и её проверку, а затем четыре атаки урока «Как ломают учебный RSA». Проверка запускает ваши функции на скрытых ключах и сверяет восстановленные сообщения.', 'You write in Python a prime search, building an RSA key, encryption, decryption, a signature and its check, and then the four attacks of the lesson “How textbook RSA is broken”. The check runs your functions on hidden keys and compares the recovered messages.'),
  introduces: [],
  uses: ['csmath.rsa', 'csmath.digital-signature', 'csmath.textbook-rsa-attacks', 'csmath.crt', 'csmath.extended-euclid', 'csmath.fast-exponentiation', 'csmath.python-calc'],
  tier: 'core',
  minutes: 60,
  sources: both(S.pythonTutorial, CR.rfc8017),
  sections: [
    text(
      'task',
      'В уроках «RSA и электронная подпись» и «Как ломают учебный RSA» вы строили ключи и выполняли атаки на верстаке с маленькими числами. Теперь числа вырастут до 10⁹, а в атаке на трёх получателей — до 10³⁹, и перебор в уме станет невозможен, а программа справится за доли секунды. Тест простоты Миллера — Рабина уже написан: он проверяет число с помощью первых двенадцати простых чисел и для чисел меньше 3·10²³ не ошибается. Встроенную функцию `pow(x, k, n)` пользоваться можно, и `pow(e, -1, phi)` даёт обратный по модулю. Для атаки на трёх получателей понадобится целый кубический корень: напишите его двоичным поиском, потому что `x ** (1/3)` считает в числах с плавающей точкой и для чисел такого размера ошибается на много единиц.',
      'In the lessons “RSA and the digital signature” and “How textbook RSA is broken” you built keys and carried out attacks on the workbench with small numbers. Now the numbers grow to 10⁹, and in the three-recipient attack to 10³⁹, and searching in your head becomes impossible, while a program manages in a fraction of a second. The Miller–Rabin primality test is already written: it checks a number with the first twelve primes as test numbers and never errs for numbers below 3·10²³. You may use the built-in `pow(x, k, n)`, and `pow(e, -1, phi)` gives the inverse modulo phi. The three-recipient attack needs an integer cube root: write it by binary search, because `x ** (1/3)` computes in floating point and is off by many units for numbers of this size.',
      'try',
    ),
    howto(
      'editor-howto',
      'Кнопка «Запустить» выполняет код, «Проверить» запускает все проверки: правила оформления кода, примеры для каждой функции, 30 случайных ключей для `make_key`, по 20 скрытых ключей для каждой атаки. Если проверка найдёт входные данные, на которых ваша функция ошибается, она покажет их и ожидаемый ответ.',
      'The Run button runs the code, and Check runs every check: the rules on the shape of the code, examples for every function, 30 random keys for `make_key` and 20 hidden keys for each attack. If the check finds inputs on which your function goes wrong, it shows them and the expected answer.',
    ),
    code('lab-b', LAB_RSA_BEGINNER, { levels: ['beginner'] }),
    code('lab-x', LAB_RSA_EXPERIENCED, { levels: ['intermediate', 'experienced'] }),
    text(
      'after',
      'Попробуйте `make_key(next_prime(10**150), next_prime(10**151), 65537)`: ключ из чисел в 150 цифр строится мгновенно, потому что тест Миллера — Рабина и `pow` работают за число шагов, пропорциональное длине числа. А `attack_small` на таком n не закончится никогда: перебор делителей до √n займёт больше лет, чем существует Вселенная. Эта пропасть между построением ключа и его взломом и есть RSA.',
      'Try `make_key(next_prime(10**150), next_prime(10**151), 65537)`: a key from 150-digit numbers is built instantly, because the Miller–Rabin test and `pow` take a number of steps proportional to the length of the number. But `attack_small` on such an n will never finish: trying divisors up to √n would take more years than the universe has existed. This gulf between building a key and breaking it is what RSA is.',
      'review',
    ),
  ],
};

// ── final ──

export const FINAL_LESSON: Lesson = {
  id: 'csmath.m07.final',
  block: 'csmath',
  title: bi('Итог модуля 7', 'Module 7 summary'),
  summary: bi('Рабочая задача о трёх получателях решается целиком, вместе с тем, что служба должна была сделать иначе. Затем пять вопросов об одноразовом блокноте, обмене ключами, RSA, атаках и кривых и переход к экзамену модуля 7.', 'The working problem about three recipients is solved in full, together with what the service should have done differently. Then five questions on the one-time pad, key exchange, RSA, attacks and curves, and the way to the module 7 exam.'),
  introduces: [],
  uses: ['csmath.one-time-pad', 'csmath.diffie-hellman', 'csmath.rsa', 'csmath.textbook-rsa-attacks', 'csmath.elliptic-curve', 'csmath.crt', 'csmath.post-quantum'],
  tier: 'core',
  minutes: 20,
  math: true,
  sources: both(S.mcs, CR.hastad, CR.oaep),
  sections: [
    text(
      'recap',
      'Вернёмся к рабочей задаче. Служба отправила одно сообщение m трём получателям с модулями n₁, n₂, n₃ и общим показателем 3, без дополнения. Ева перехватила c₁, c₂, c₃. Модули попарно взаимно просты, поэтому китайская теорема склеивает три остатка в одно x по модулю n₁n₂n₃. Сообщение меньше каждого модуля, значит m³ < n₁n₂n₃, и x равно m³ как целое число. Остаётся извлечь обычный кубический корень, и Ева читает m, не взломав ни одного ключа.\n\nСлужба должна была дополнять сообщение по схеме OAEP: тогда каждый получатель получил бы куб своего, отличного от других числа, и склеенное x ничего бы не значило. Большой показатель e = 65537 тоже мешает атаке, потому что для неё понадобилось бы 65537 получателей, но лечит её именно дополнение. А если позволяет протокол, лучше вовсе не шифровать сообщение RSA, а договориться о ключе обменом на кривой X25519 и шифровать обычным шифром.',
      'Let us return to the working problem. The service sent one message m to three recipients with moduli n₁, n₂, n₃ and the shared exponent 3, without padding. Eve intercepted c₁, c₂, c₃. The moduli are pairwise coprime, so the Chinese theorem glues the three remainders into one x modulo n₁n₂n₃. The message is smaller than each modulus, so m³ < n₁n₂n₃, and x equals m³ as a whole number. It remains to take an ordinary cube root, and Eve reads m without breaking a single key.\n\nThe service should have padded the message with OAEP: then each recipient would have received the cube of a different number, and the glued x would have meant nothing. A large exponent e = 65537 also hinders the attack, because it would need 65537 recipients, but the cure is the padding. And if the protocol allows it, it is better not to encrypt the message with RSA at all but to agree on a key with an exchange on the X25519 curve and encrypt with an ordinary cipher.',
      'review',
    ),
    quiz('final-quiz', [
      math('csmath.m07.final-d', bi('p = 5, q = 11, e = 3. Найдите закрытый показатель d от 1 до φ(n) − 1.', 'p = 5, q = 11, e = 3. Find the private exponent d from 1 to φ(n) − 1.'), { type: 'number', value: '27', exact: true, mistakes: [{ id: 'modn', answer: '37', why: bi('37 — обратный к 3 по модулю n = 55. Нужен обратный по модулю φ(n) = 4·10 = 40: 3·27 = 81 = 2·40 + 1.', '37 is the inverse of 3 modulo n = 55. The inverse modulo φ(n) = 4·10 = 40 is needed: 3·27 = 81 = 2·40 + 1.') }] }, { concepts: ['csmath.rsa'] }),
      math('csmath.m07.final-dh', bi('p = 23, g = 5. Алиса выбрала a = 6, Боб прислал B = 19. Какой общий секрет получит Алиса?', 'p = 23, g = 5. Alice chose a = 6, and Bob sent B = 19. Which shared secret will Alice get?'), { type: 'number', value: '2', exact: true, mistakes: [{ id: 'A', answer: '8', why: bi('8 = 5⁶ mod 23 — это A, число, которое Алиса отправляет Бобу. Секрет — B⁶ mod 23 = 2.', '8 = 5⁶ mod 23 is A, the number Alice sends to Bob. The secret is B⁶ mod 23 = 2.') }] }, { concepts: ['csmath.diffie-hellman'] }),
      mcq(
        'csmath.m07.final-otp',
        bi('Что делает одноразовый блокнот нераскрываемым?', 'What makes the one-time pad unbreakable?'),
        options(
          [bi('Для каждого сообщения той же длины есть ровно один ключ, дающий этот шифротекст', 'For every message of the same length exactly one key gives this ciphertext'), bi('Поэтому шифротекст одинаково хорошо подходит к любому сообщению, и перебор ключей выдаёт все сообщения сразу.', 'So the ciphertext fits every message equally well, and trying keys yields all messages at once.')],
          [bi('Операция XOR очень сложна', 'The XOR operation is very complex'), bi('XOR — простейшая операция над битами. Стойкость даёт ключ, а не сложность операции.', 'XOR is the simplest bit operation. Security comes from the key, not from the complexity of the operation.')],
          [bi('Ключ хранится только у получателя', 'Only the recipient holds the key'), bi('Ключ есть у обоих, отправителя и получателя; это и делает его доставку трудной.', 'Both sender and recipient hold the key; that is what makes delivering it hard.')],
        ),
        { concepts: ['csmath.one-time-pad'] },
      ),
      mcq(
        'csmath.m07.final-sign',
        bi('Каким ключом делают подпись RSA и каким её проверяют?', 'Which key makes an RSA signature and which one checks it?'),
        options(
          [bi('Делают закрытым, проверяют открытым', 'Made with the private key, checked with the public one'), bi('s = hᵈ mod n умеет вычислить только владелец d, а sᵉ mod n может посчитать любой.', 's = hᵈ mod n can be computed only by the owner of d, while anyone can compute sᵉ mod n.')],
          [bi('Делают открытым, проверяют закрытым', 'Made with the public key, checked with the private one'), bi('Так подпись мог бы сделать кто угодно, а проверить — только владелец; это шифрование, а не подпись.', 'Then anyone could make the signature and only the owner could check it; that is encryption, not a signature.')],
          [bi('И делают, и проверяют закрытым', 'Both made and checked with the private key'), bi('Тогда проверить подпись мог бы только владелец ключа, и смысл подписи пропал бы.', 'Then only the key owner could check the signature, and the point of a signature would be lost.')],
        ),
        { concepts: ['csmath.digital-signature'] },
      ),
      mcq(
        'csmath.m07.final-pq',
        bi('Почему RSA и кривые заменяют решёточными шифрами уже сейчас, хотя большого квантового компьютера ещё нет?', 'Why are RSA and curves being replaced by lattice ciphers already, although no large quantum computer exists yet?'),
        options(
          [bi('Перехваченное сегодня можно сохранить и прочесть потом', 'What is intercepted today can be stored and read later'), bi('Алгоритм Шора сломает RSA и кривые, как только появится достаточно большой квантовый компьютер, а записанные шифротексты подождут.', 'Shor’s algorithm will break RSA and curves as soon as a large enough quantum computer appears, and recorded ciphertexts can wait.')],
          [bi('Решёточные шифры короче', 'Lattice ciphers are shorter'), bi('Наоборот, открытые ключи ML-KEM длиннее ключей X25519 в 25–37 раз; переходят ради стойкости.', 'On the contrary, ML-KEM public keys are 25 to 37 times longer than X25519 keys; the switch is made for strength.')],
          [bi('RSA уже взломан обычными компьютерами', 'RSA has already been broken by ordinary computers'), bi('RSA с модулем из 2048 битов и дополнением OAEP обычные компьютеры не взламывают.', 'Ordinary computers do not break RSA with a 2048-bit modulus and OAEP padding.')],
        ),
        { concepts: ['csmath.post-quantum'] },
      ),
    ]),
    toExam('to-exam', 'csmath.exam.m07', 'В экзамене модуля шесть заданий: расшифрование RSA по p, q и e, атака на учебный RSA из пула, обмен Диффи — Хеллмана, доказательство шагами, сложение точек кривой и задание за пределами уроков. Первые два задания критические.', 'The module exam has six tasks: RSA decryption from p, q and e, an attack on textbook RSA from a pool, the Diffie–Hellman exchange, a proof in steps, adding curve points and a task beyond the lessons. The first two tasks are critical.'),
    {
      id: 'to-part-exam',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен части 2', 'The part 2 exam'),
      body: bi(
        'Модуль 7 завершает часть 2 «Числа и шифры». Экзамен части проверяет модули 5–7 вместе: в каждом его задании соединяются навыки нескольких модулей, например расшифрование RSA через китайскую теорему об остатках или поиск общего простого числа двух ключей алгоритмом Евклида.',
        'Module 7 completes part 2, “Numbers and ciphers”. The part exam checks modules 5–7 together: each of its tasks joins skills of several modules, for example RSA decryption through the Chinese remainder theorem or finding the shared prime of two keys with Euclid’s algorithm.',
      ),
      action: { label: bi('Перейти к экзамену части', 'Go to the part exam'), href: '#/exam/csmath.exam.part2' },
    },
  ],
};
