// The exam of module 7 (plan §5, module 7). Critical: decrypting textbook RSA
// from p, q and e (25) and an attack on textbook RSA from a pool of two (20).
// Then the Diffie–Hellman exchange (15), a proof in steps (pool of two, 20),
// adding curve points (10) and the beyond task, close p and q factored by
// Fermat's method near √n (10). Every task is tagged with its course goal
// (plan §9) in M07_EXAM_GOALS.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask } from '../../../core/types';
import { HANDBOOK } from '../handbook';
import { examTab, math, mathTask, proofTask } from '../shared';
import * as G from './problems/gen';
import * as X from './problems/exam-gen';
import { BROADCAST, RSA_ANY } from './proofs';

const E = (x: string) => `csmath.exam.m07.${x}`;

const DECRYPT = mathTask(E('decrypt'), math(E('decrypt-q'), bi('Ключ RSA построен из простых p = {p} и q = {q} с открытым показателем e = {e}. Перехвачен шифротекст c = {c}. Найдите сообщение m.', 'An RSA key is built from the primes p = {p} and q = {q} with the public exponent e = {e}. The ciphertext c = {c} was intercepted. Find the message m.'), X.rsaDecExam, { concepts: ['csmath.rsa', 'csmath.modular-inverse'] }), { weight: 25, critical: true });

const ATTACK: ExamTask[] = [
  mathTask(E('small-modulus'), math(E('small-modulus-q'), bi('Открытый ключ: n = {n}, e = {e}, модуль мал. Перехвачен шифротекст c = {c}. Разложите n, найдите закрытый показатель и прочтите сообщение.', 'The public key is n = {n}, e = {e}, and the modulus is small. The ciphertext c = {c} was intercepted. Factor n, find the private exponent and read the message.'), X.smallModExam, { concepts: ['csmath.textbook-rsa-attacks', 'csmath.rsa'] }), { weight: 20, critical: true, pool: 'attack' }),
  mathTask(E('common-modulus'), math(E('common-modulus-q'), bi('Двум сотрудникам выдан один модуль n = {n} с показателями e₁ = {e1} и e₂ = {e2}. Одно и то же сообщение зашифровано для обоих: c₁ = {c1}, c₂ = {c2}. Найдите сообщение, не раскладывая n.', 'Two employees were given one modulus n = {n} with the exponents e₁ = {e1} and e₂ = {e2}. One and the same message was encrypted for both: c₁ = {c1}, c₂ = {c2}. Find the message without factoring n.'), X.commonModExam, { concepts: ['csmath.textbook-rsa-attacks', 'csmath.extended-euclid'] }), { weight: 20, critical: true, pool: 'attack' }),
];

const DH = mathTask(E('dh'), math(E('dh-q'), bi('Обмен Диффи — Хеллмана: p = {p}, g = {g}. Тайное число Алисы a = {a}, от Боба пришло B = {B}. Какой общий секрет получит Алиса?', 'A Diffie–Hellman exchange: p = {p}, g = {g}. Alice’s secret number is a = {a}, and Bob sent B = {B}. Which shared secret will Alice get?'), X.dhExam, { concepts: ['csmath.diffie-hellman'] }), { weight: 15 });

const PROOF = [
  proofTask(E('proof-rsa'), RSA_ANY.steps, bi('RSA для любого m', 'RSA for every m'), bi('В редакторе «RSA для любого m» докажите, что mᵉᵈ ≡ m (mod n) для любого целого m, даже кратного p. Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “RSA for every m”, prove that mᵉᵈ ≡ m (mod n) for every integer m, even a multiple of p. Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.rsa', 'csmath.fermat-little', 'csmath.crt'] }),
  proofTask(E('proof-broadcast'), BROADCAST.steps, bi('Три получателя', 'Three recipients'), bi('В редакторе «Три получателя» докажите, что решение системы x ≡ cᵢ (mod nᵢ) от 0 до n₁n₂n₃ − 1 равно m³, если cᵢ ≡ m³ (mod nᵢ) и m меньше каждого nᵢ. Запишите доказательство шагами; у каждого шага выберите обоснование и шаги, на которые он опирается.', 'In the editor “Three recipients”, prove that the solution of the system x ≡ cᵢ (mod nᵢ) from 0 to n₁n₂n₃ − 1 equals m³ if cᵢ ≡ m³ (mod nᵢ) and m is smaller than each nᵢ. Write the proof in steps; for every step choose the justification and the steps it rests on.'), { weight: 20, pool: 'proof', concepts: ['csmath.textbook-rsa-attacks', 'csmath.crt'] }),
];

const CURVE = mathTask(E('curve'), math(E('curve-q'), bi('Кривая y² = x³ + 2x + 2 над полем из 17 элементов. Найдите P + Q для P = ({px}, {py}) и Q = ({qx}, {qy}). Ответ запишите парой (x, y).', 'The curve y² = x³ + 2x + 2 over the field of 17 elements. Find P + Q for P = ({px}, {py}) and Q = ({qx}, {qy}). Write the answer as a pair (x, y).'), G.ecAdd, { concepts: ['csmath.elliptic-curve'] }), { weight: 10 });

const BEYOND = mathTask(E('beyond'), math(E('beyond-q'), bi('В уроках такого не было. Модуль n = {n} построен из двух простых чисел, которые отличаются меньше чем на 150. Найдите меньшее из них. Подсказка: если p и q близки, то n = a² − b², где a = (p + q)/2 чуть больше √n, а b = (q − p)/2 мало; перебирайте a от ⌈√n⌉ вверх, пока a² − n не станет точным квадратом.', 'The lessons had no such task. The modulus n = {n} is built from two primes that differ by less than 150. Find the smaller of them. Hint: if p and q are close, then n = a² − b², where a = (p + q)/2 is slightly larger than √n and b = (q − p)/2 is small; try a from ⌈√n⌉ upwards until a² − n is a perfect square.'), X.fermatClose, { concepts: ['csmath.textbook-rsa-attacks', 'csmath.root'] }), { weight: 10, beyond: true });

export const M07_EXAM: Exam = {
  id: 'csmath.exam.m07',
  block: 'csmath',
  title: bi('Экзамен модуля 7', 'Module 7 exam'),
  intro: bi(
    'В экзамене шесть заданий. Два из них критические, и без них экзамен не засчитывается даже при высоком балле: расшифрование RSA по p, q и e и атака на учебный RSA. Остальные задания — обмен Диффи — Хеллмана, доказательство шагами, сложение точек кривой и задание, которого не было в уроках. Числа здесь больше, чем в задачнике, поэтому считать удобно в Python: `pow(c, d, n)` и `pow(e, -1, phi)` разрешены. Справочник курса открыт.',
    'The exam has six tasks. Two of them are critical, and without them the exam does not count even with a high score: RSA decryption from p, q and e and an attack on textbook RSA. The other tasks are the Diffie–Hellman exchange, a proof in steps, adding curve points and a task the lessons did not have. The numbers are larger than in the problems book, so it is convenient to compute in Python: `pow(c, d, n)` and `pow(e, -1, phi)` are allowed. The course handbook is open.',
  ),
  minutes: 50,
  pass: 0.7,
  allowedDocs: [HANDBOOK],
  inTab: examTab(PROOF),
  tasks: [DECRYPT, ...ATTACK, DH, ...PROOF.map((w) => w.task), CURVE, BEYOND],
  explain: [
    {
      id: E('explain-broadcast'),
      prompt: bi('Служба отправила одно сообщение трём получателям учебным RSA с e = 3. Объясните, как Ева прочтёт его и что служба должна была сделать иначе.', 'A service sent one message to three recipients with textbook RSA and e = 3. Explain how Eve will read it and what the service should have done differently.'),
      keyPoints: [
        bi('Китайская теорема склеивает c₁, c₂, c₃ в одно x по модулю n₁n₂n₃.', 'The Chinese theorem glues c₁, c₂, c₃ into one x modulo n₁n₂n₃.'),
        bi('m меньше каждого nᵢ, поэтому m³ < n₁n₂n₃, и x = m³ как целое число; m — обычный кубический корень.', 'm is smaller than each nᵢ, so m³ < n₁n₂n₃, and x = m³ as a whole number; m is an ordinary cube root.'),
        bi('Дополнение OAEP со случайными байтами делает три шифротекста кубами разных чисел, и атака теряет смысл.', 'OAEP padding with random bytes makes the three ciphertexts cubes of different numbers, and the attack loses its meaning.'),
      ],
    },
    {
      id: E('explain-mitm'),
      prompt: bi('Почему обмен Диффи — Хеллмана защищает от Евы, которая только слушает, но не от Мэллори, которая подменяет сообщения, и что это исправляет?', 'Why does the Diffie–Hellman exchange protect against Eve, who only listens, but not against Mallory, who swaps messages, and what fixes this?'),
      keyPoints: [
        bi('Ева видит gᵃ и gᵇ, а для gᵃᵇ ей нужен дискретный логарифм.', 'Eve sees gᵃ and gᵇ, and for gᵃᵇ she needs a discrete logarithm.'),
        bi('Мэллори подставляет своё gᵐ и получает общий секрет с каждой стороной отдельно.', 'Mallory substitutes her own gᵐ and gets a shared secret with each side separately.'),
        bi('Подпись открытых чисел закрытым ключом не даёт их подменить: подделать подпись без d нельзя.', 'Signing the public numbers with a private key prevents swapping them: the signature cannot be forged without d.'),
      ],
    },
  ],
};

export const M07_EXAMS: Exam[] = [M07_EXAM];

/** The course goal (plan §9) of every exam task: 5 — RSA and Diffie–Hellman, 2 — proofs. */
export const M07_EXAM_GOALS: Record<string, number> = {
  [E('decrypt')]: 5,
  [E('small-modulus')]: 5,
  [E('common-modulus')]: 5,
  [E('dh')]: 5,
  [E('proof-rsa')]: 2,
  [E('proof-broadcast')]: 2,
  [E('curve')]: 5,
  [E('beyond')]: 5,
};
