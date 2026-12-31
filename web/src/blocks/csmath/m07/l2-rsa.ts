// Lessons 7.3 «RSA и электронная подпись» and 7.4 «Как ломают учебный RSA».
// The working problem of the module (one message, three recipients, e = 3)
// is solved in 7.4 with the Chinese remainder theorem.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, mcq, model, options, proof, quiz, task, text } from '../shared';
import { CR } from './kit';
import * as G from './problems/gen';
import { BROADCAST, RSA_ANY, RSA_COPRIME } from './proofs';

export const RSA_LESSON: Lesson = {
  id: 'csmath.rsa-lesson',
  block: 'csmath',
  title: bi('RSA и электронная подпись', 'RSA and the digital signature'),
  summary: bi(
    'Вы строите ключ RSA из двух простых чисел, шифруете и расшифровываете число на верстаке и доказываете, почему расшифрование возвращает сообщение. Затем тот же ключ, применённый в обратном порядке, даёт подпись, которую любой может проверить и никто, кроме владельца, не может подделать.',
    'You build an RSA key from two primes, encrypt and decrypt a number on the workbench and prove why decryption returns the message. Then the same key used in the reverse order gives a signature anyone can check and no one but the owner can forge.',
  ),
  introduces: ['csmath.rsa', 'csmath.digital-signature'],
  uses: ['csmath.diffie-hellman', 'csmath.modular-inverse', 'csmath.extended-euclid', 'csmath.euler-phi', 'csmath.euler-theorem', 'csmath.fermat-little', 'csmath.crt', 'csmath.fast-exponentiation', 'csmath.hash-modular'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(CR.rsa78, CR.schneierGchq, S.mcs),
  sections: [
    text(
      'hook',
      'Обмен Диффи — Хеллмана даёт общий секрет, но требует, чтобы обе стороны были в сети одновременно и обменялись числами. Хотелось бы другого: опубликовать один раз число, по которому любой человек сможет зашифровать вам письмо, но прочесть его сможете только вы. Нужен замок, который защёлкивает любой, а открывает только владелец ключа. В 1977 году такой замок построили из двух больших простых чисел и теоремы Эйлера из урока 6.3.',
      'The Diffie–Hellman exchange gives a shared secret, but it needs both sides to be online at the same time and to exchange numbers. One would like something else: publish a number once, so that anyone can use it to encrypt a letter to you, but only you can read it. What is needed is a lock that anyone can snap shut and only the owner of the key can open. In 1977 such a lock was built from two large primes and Euler’s theorem of lesson 6.3.',
      'hook',
    ),
    text(
      'what',
      'Ключ **[[csmath.rsa|RSA]]** строят так. Возьмите два разных простых числа p и q и перемножьте: n = p·q. По уроку 6.3 φ(n) = (p − 1)(q − 1). Выберите показатель e, взаимно простой с φ(n), и найдите d — обратный к e по модулю φ(n) расширенным алгоритмом Евклида из урока 5.3. Пара (n, e) — **открытый ключ**, его публикуют. Число d — **закрытый ключ**, его хранят в тайне, а p и q после этого больше не нужны.\n\nЗашифровать число m от 0 до n − 1 значит вычислить c = mᵉ mod n. Расшифровать — вычислить cᵈ mod n. Чтобы найти d, нужно знать φ(n), а для этого — разложить n на множители. Перемножить два простых числа из 1024 битов компьютер успевает за микросекунды, а разложить их произведение не умеет никто: этим RSA и держится.',
      'An **[[csmath.rsa|RSA]]** key is built like this. Take two different primes p and q and multiply them: n = p·q. By lesson 6.3, φ(n) = (p − 1)(q − 1). Choose an exponent e coprime to φ(n) and find d, the inverse of e modulo φ(n), with the extended Euclidean algorithm of lesson 5.3. The pair (n, e) is the **public key** and is published. The number d is the **private key** and is kept secret, and p and q are no longer needed after this.\n\nTo encrypt a number m from 0 to n − 1 means to compute c = mᵉ mod n. To decrypt means to compute cᵈ mod n. To find d one needs to know φ(n), and for that one has to factor n. A computer multiplies two primes of 1024 bits in microseconds, and nobody knows how to factor their product: this is what RSA rests on.',
    ),
    model(
      'bench',
      'csmath.m07.rsa-bench',
      bi(
        'Слева направо стоят ящики ключа: p, q, n = p·q, φ(n), e и d. Пунктирные ящики секретны, их видит только владелец ключа. Ручки «Простое p», «Простое q» и «Открытый показатель e» меняют ключ, ручка «Сообщение m» — число, которое шифруют. Кнопки шагов заполняют ящики по порядку, а затем гонят m по циферблату из n делений: каждый прыжок — умножение на m по модулю n. Смотрите, где стрелка остановится после e прыжков (это шифротекст c) и куда она вернётся после ещё d прыжков от c. Поломка «p = q» берёт одно простое число дважды. Когда вы поставите p = 11, q = 17, e = 5, модель спросит, получится ли ключ.',
        'Left to right stand the boxes of the key: p, q, n = p·q, φ(n), e and d. Dashed boxes are secret, only the owner of the key sees them. The Prime p, Prime q and Public exponent e knobs change the key, and the Message m knob sets the number being encrypted. The step buttons fill the boxes in order and then drive m around a dial of n marks: every jump is a multiplication by m modulo n. Watch where the hand stops after e jumps (this is the ciphertext c) and where it returns after d more jumps from c. The p = q break takes one prime twice. When you set p = 11, q = 17, e = 5, the model asks whether the key will work.',
      ),
    ),
    text(
      'example',
      'Пример с верстака: p = 11, q = 17, n = 187, φ(n) = 10·16 = 160. Показатель e = 3 подходит, потому что НОД(3, 160) = 1. Расширенный алгоритм Евклида даёт 160 = 3·53 + 1, то есть 1 = 160 − 3·53, и обратный к 3 равен −53 ≡ 107 (mod 160). Проверка: 3·107 = 321 = 2·160 + 1. Зашифруем m = 12: c = 12³ mod 187 = 1728 mod 187 = 45. Расшифруем: 45¹⁰⁷ mod 187 = 12. Проверка в Python: `pow(45, 107, 187)` даёт 12, а `pow(3, -1, 160)` даёт 107.',
      'An example from the workbench: p = 11, q = 17, n = 187, φ(n) = 10·16 = 160. The exponent e = 3 works, because gcd(3, 160) = 1. The extended Euclidean algorithm gives 160 = 3·53 + 1, that is, 1 = 160 − 3·53, and the inverse of 3 is −53 ≡ 107 (mod 160). Check: 3·107 = 321 = 2·160 + 1. Encrypt m = 12: c = 12³ mod 187 = 1728 mod 187 = 45. Decrypt: 45¹⁰⁷ mod 187 = 12. A check in Python: `pow(45, 107, 187)` gives 12, and `pow(3, -1, 160)` gives 107.',
    ),
    task({ id: 'rsa-phi', title: bi('φ(n) для ключа', 'φ(n) for a key'), prompt: bi('p = {p}, q = {q}. Найдите φ(n) для n = p·q.', 'p = {p}, q = {q}. Find φ(n) for n = p·q.'), gen: G.rsaPhi }),
    task({ id: 'rsa-d', title: bi('Закрытый показатель', 'The private exponent'), prompt: bi('p = {p}, q = {q}, e = {e}. Найдите закрытый показатель d: число от 1 до φ(n) − 1, для которого e·d ≡ 1 (mod φ(n)).', 'p = {p}, q = {q}, e = {e}. Find the private exponent d: the number from 1 to φ(n) − 1 with e·d ≡ 1 (mod φ(n)).'), gen: G.rsaD }),
    task({ id: 'rsa-enc', title: bi('Зашифровать', 'Encrypt'), prompt: bi('Открытый ключ: n = {n}, e = 3. Зашифруйте m = {m}.', 'The public key is n = {n}, e = 3. Encrypt m = {m}.'), gen: G.rsaEnc }),
    task({ id: 'rsa-dec', title: bi('Расшифровать', 'Decrypt'), prompt: bi('p = {p}, q = {q}, e = 3. Расшифруйте c = {c}.', 'p = {p}, q = {q}, e = 3. Decrypt c = {c}.'), gen: G.rsaDec }),
    text(
      'proof',
      'Почему cᵈ возвращает m? По построению e·d = 1 + k·φ(n) для некоторого целого k, поэтому cᵈ ≡ mᵉᵈ = m·(m^φ(n))ᵏ. Если m взаимно просто с n, теорема Эйлера даёт m^φ(n) ≡ 1, и остаётся m. Это первое доказательство ниже.\n\nНо m может делиться на p, и тогда теорема Эйлера неприменима. Второе доказательство обходит это иначе: оно проверяет сравнение отдельно по модулю p и по модулю q, пользуясь малой теоремой Ферма, а затем склеивает два результата китайской теоремой из урока 6.5. Так RSA работает для любого m от 0 до n − 1.',
      'Why does cᵈ return m? By construction e·d = 1 + k·φ(n) for some integer k, so cᵈ ≡ mᵉᵈ = m·(m^φ(n))ᵏ. If m is coprime to n, Euler’s theorem gives m^φ(n) ≡ 1, and m remains. This is the first proof below.\n\nBut m may be divisible by p, and then Euler’s theorem does not apply. The second proof gets around this differently: it checks the congruence separately modulo p and modulo q using Fermat’s little theorem and then glues the two results together with the Chinese theorem of lesson 6.5. So RSA works for every m from 0 to n − 1.',
    ),
    proof('prove-rsa', RSA_COPRIME.blocks, bi('RSA для m, взаимно простого с n', 'RSA for m coprime to n'), bi('Соберите из блоков доказательство того, что при НОД(m, n) = 1 расшифрование возвращает m.', 'Assemble from the blocks a proof that decryption returns m when gcd(m, n) = 1.')),
    proof('prove-rsa-any', RSA_ANY.blocks, bi('RSA для любого m', 'RSA for every m'), bi('Соберите из блоков доказательство того, что mᵉᵈ ≡ m (mod n) для любого m, даже кратного p.', 'Assemble from the blocks a proof that mᵉᵈ ≡ m (mod n) for every m, even a multiple of p.')),
    text(
      'sign',
      'Теперь применим ключ в обратном порядке. Владелец берёт число h, которое получают из документа хеш-функцией (как в уроке 6.6, только гораздо более длинной), и вычисляет s = hᵈ mod n закрытым ключом. Это и есть **[[csmath.digital-signature|электронная подпись]]**. Проверить её может любой: он вычисляет sᵉ mod n открытым ключом и сравнивает с h. Совпадение означает, что подпись сделана тем, кто знает d, потому что без d такое s найти не умеют.\n\nПодпись закрывает дыру из урока 7.2: если Алиса подписывает своё число A для обмена Диффи — Хеллмана, Мэллори не может подменить его своим, не подделав подпись. Так устроено защищённое соединение в браузере: сайт подписывает свою часть обмена, а браузер проверяет подпись открытым ключом сайта.',
      'Now let us use the key in the reverse order. The owner takes a number h obtained from a document by a hash function (as in lesson 6.6, only much longer) and computes s = hᵈ mod n with the private key. This is the **[[csmath.digital-signature|digital signature]]**. Anyone can check it: they compute sᵉ mod n with the public key and compare it with h. A match means the signature was made by someone who knows d, because without d nobody knows how to find such an s.\n\nThe signature closes the hole of lesson 7.2: if Alice signs her number A for the Diffie–Hellman exchange, Mallory cannot swap it for her own without forging the signature. This is how a protected connection in a browser works: the site signs its part of the exchange, and the browser checks the signature with the site’s public key.',
    ),
    task({ id: 'rsa-sign', title: bi('Подписать', 'Sign'), prompt: bi('Закрытый ключ: n = {n}, d = {d}. Подпишите хеш h = {h}.', 'The private key is n = {n}, d = {d}. Sign the hash h = {h}.'), gen: G.rsaSign }),
    task({ id: 'rsa-verify', title: bi('Проверить подпись', 'Check a signature'), prompt: bi('Открытый ключ: n = {n}, e = 3. Пришла подпись s = {s}. Какой хеш h должен быть у документа, чтобы подпись оказалась верной?', 'The public key is n = {n}, e = 3. A signature s = {s} arrived. Which hash h must the document have for the signature to be valid?'), gen: G.rsaVerify }),
    ...history(
      'history',
      bi('Ривест, Шамир, Адлеман и Кокс', 'Rivest, Shamir, Adleman and Cocks'),
      bi('Шифр RSA назван по фамилиям Рональда Ривеста, Ади Шамира и Леонарда Адлемана, которые придумали его в 1977 году; британский математик Клиффорд Кокс пришёл к той же схеме в 1973 году, но его работа оставалась секретной.', 'The RSA cipher is named after Ronald Rivest, Adi Shamir and Leonard Adleman, who devised it in 1977; the British mathematician Clifford Cocks arrived at the same scheme in 1973, but his work stayed secret.'),
      bi(
        'Прочитав статью Диффи и Хеллмана, трое сотрудников Массачусетского технологического института стали искать функцию, которую легко вычислить и трудно обратить без секрета. По рассказам самих авторов, Шамир и Ривест предлагали варианты, а Адлеман их ломал, и так продолжалось, пока в апреле 1977 года не появилась схема со степенями по модулю произведения двух простых. Статья «Метод получения цифровых подписей и криптосистем с открытым ключом» вышла в журнале Communications of the ACM в феврале 1978 года. В британском центре правительственной связи Клиффорд Кокс, прочитав отчёт Эллиса, в 1973 году придумал ту же конструкцию, но её рассекретили только в 1997 году.',
        'After reading the paper by Diffie and Hellman, three researchers at the Massachusetts Institute of Technology set out to find a function that is easy to compute and hard to invert without a secret. As the authors tell it, Shamir and Rivest proposed variants and Adleman broke them, and so it went until April 1977, when a scheme with powers modulo a product of two primes appeared. The paper “A Method for Obtaining Digital Signatures and Public-Key Cryptosystems” appeared in Communications of the ACM in February 1978. At the British Government Communications Headquarters, Clifford Cocks, after reading Ellis’s report, devised the same construction in 1973, but it was declassified only in 1997.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.rsa-lesson.exit',
        bi('Почему d ищут как обратный к e по модулю φ(n), а не по модулю n?', 'Why is d sought as the inverse of e modulo φ(n) rather than modulo n?'),
        options(
          [bi('Показатели степеней по модулю n можно сокращать на φ(n)', 'Exponents modulo n can be reduced by φ(n)'), bi('По теореме Эйлера m^φ(n) ≡ 1, поэтому mᵉᵈ ≡ m ровно тогда, когда e·d ≡ 1 по модулю φ(n).', 'By Euler’s theorem m^φ(n) ≡ 1, so mᵉᵈ ≡ m exactly when e·d ≡ 1 modulo φ(n).')],
          [bi('Обратного по модулю n у e никогда не бывает', 'e never has an inverse modulo n'), bi('Бывает часто: например, у 3 по модулю 187 обратный 125. Но этот обратный расшифрованию не помогает.', 'It often does: 3 has the inverse 125 modulo 187, for example. But that inverse does not help decryption.')],
          [bi('Так d получается меньше', 'This makes d smaller'), bi('Размер d здесь ни при чём: обратный по модулю n просто не даёт правильного расшифрования.', 'The size of d is beside the point: the inverse modulo n simply does not decrypt correctly.')],
        ),
        { concepts: ['csmath.rsa'] },
      ),
    ]),
  ],
};

export const BREAKING_RSA: Lesson = {
  id: 'csmath.breaking-rsa',
  block: 'csmath',
  title: bi('Как ломают учебный RSA', 'How textbook RSA is broken'),
  summary: bi(
    'Четыре атаки на RSA без дополнения: маленький модуль раскладывают перебором, одно сообщение трём получателям с e = 3 собирают китайской теоремой, общий модуль выдаёт сообщение без закрытого ключа, а умножение шифротекста на 2ᵉ подменяет сообщение. Рабочая задача модуля решается целиком, а в конце вы узнаёте, как дополнение OAEP закрывает все четыре дыры.',
    'Four attacks on RSA without padding: a small modulus is factored by trial division, one message to three recipients with e = 3 is assembled with the Chinese theorem, a common modulus gives the message away without the private key, and multiplying the ciphertext by 2ᵉ swaps the message. The working problem of the module is solved in full, and at the end you learn how OAEP padding closes all four holes.',
  ),
  introduces: ['csmath.textbook-rsa-attacks'],
  uses: ['csmath.rsa', 'csmath.crt', 'csmath.extended-euclid', 'csmath.bezout', 'csmath.modular-inverse', 'csmath.sieve', 'csmath.root'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(CR.hastad, CR.oaep, CR.rfc8017, S.mcs),
  sections: [
    text(
      'hook',
      'Формулы урока 7.3 верны, и всё же шифр, построенный по ним буквально, ломается. Такой RSA без всяких добавок называют **[[csmath.textbook-rsa-attacks|учебным]]**: он годится для доски, но не для сети. Атаки на него не раскладывают большое n и не ищут дискретных логарифмов. Они пользуются тем, что шифрование учебного RSA детерминировано, сохраняет умножение и ничего не знает о том, кому ещё отправлено то же сообщение. В этом уроке вы выполните четыре такие атаки на верстаке и решите рабочую задачу модуля.',
      'The formulas of lesson 7.3 are correct, and still a cipher built from them literally breaks. Such RSA with no additions is called **[[csmath.textbook-rsa-attacks|textbook RSA]]**: it is fine on a blackboard but not on a network. Attacks on it do not factor a large n and do not look for discrete logarithms. They use the fact that textbook RSA encryption is deterministic, preserves multiplication and knows nothing about who else received the same message. In this lesson you carry out four such attacks on the workbench and solve the working problem of the module.',
      'hook',
    ),
    model(
      'bench',
      'csmath.m07.rsa-bench',
      bi(
        'Это тот же верстак, что в уроке 7.3, но ручка «Сценарий» включает режим атаки. Справа появляется блокнот Евы: в нём записано всё, что она знает, и каждый шаг дописывает туда новую строку. Пройдите четыре сценария по порядку: «маленький модуль», «три получателя, e = 3», «общий модуль» и «умножить шифротекст». В каждом сценарии смотрите, какое число Ева получает на последнем шаге, и сравните его с сообщением m, которое задаёт ручка «Сообщение m».',
        'This is the same workbench as in lesson 7.3, but the Scenario knob turns on an attack mode. Eve’s notebook appears on the right: it holds everything she knows, and every step adds a new line to it. Go through the four scenarios in order: small modulus, three recipients with e = 3, common modulus and multiply the ciphertext. In each scenario watch which number Eve gets at the last step and compare it with the message m set by the Message m knob.',
      ),
      undefined,
      { params: { scenario: 'small' } },
    ),
    text(
      'small',
      '**Маленький модуль.** Если n мало, Ева раскладывает его перебором делителей до √n, как решето Эратосфена из урока 5.4, затем считает φ(n) и d так же, как владелец ключа. Для n из 64 битов перебор до 2³² занимает секунды; число RSA-155 из 512 битов группа исследователей разложила в 1999 году. Сегодня минимум — 2048 битов.',
      '**Small modulus.** If n is small, Eve factors it by trying divisors up to √n, as with the sieve of Eratosthenes of lesson 5.4, then computes φ(n) and d just as the key owner does. For an n of 64 bits trying divisors up to 2³² takes seconds; the 512-bit number RSA-155 was factored by a team of researchers in 1999. Today the minimum is 2048 bits.',
    ),
    task({ id: 'small-mod', title: bi('Разложить и прочесть', 'Factor and read'), prompt: bi('Открытый ключ: n = {n}, e = 3. Перехвачен шифротекст c = {c}. Разложите n, найдите d и расшифруйте c.', 'The public key is n = {n}, e = 3. The ciphertext c = {c} was intercepted. Factor n, find d and decrypt c.'), gen: G.smallModulus }),
    text(
      'hastad',
      '**Три получателя и e = 3.** Это рабочая задача модуля. Служба отправила одно m трём получателям с модулями n₁, n₂, n₃ и показателем 3. Ева видит c₁ = m³ mod n₁, c₂ = m³ mod n₂ и c₃ = m³ mod n₃. Модули попарно взаимно просты (иначе НОД двух из них сразу выдал бы общий простой множитель), поэтому китайская теорема из урока 6.5 даёт единственное x от 0 до n₁n₂n₃ − 1 с x ≡ cᵢ (mod nᵢ). Но m меньше каждого nᵢ, поэтому m³ < n₁n₂n₃, и само m³ — такое решение. Значит, x = m³ как обычное целое число, и m = ∛x считается без всякого модуля.\n\nПример с верстака: n₁ = 253, n₂ = 493, n₃ = 1927, шифротексты 140, 89 и 1023. Китайская теорема даёт x = 8 000 000 по модулю 253·493·1927 = 240 352 783, и ∛8 000 000 = 200. Это и есть сообщение.',
      '**Three recipients and e = 3.** This is the working problem of the module. The service sent one m to three recipients with moduli n₁, n₂, n₃ and exponent 3. Eve sees c₁ = m³ mod n₁, c₂ = m³ mod n₂ and c₃ = m³ mod n₃. The moduli are pairwise coprime (otherwise the gcd of two of them would give away a shared prime factor at once), so the Chinese theorem of lesson 6.5 gives a unique x from 0 to n₁n₂n₃ − 1 with x ≡ cᵢ (mod nᵢ). But m is smaller than each nᵢ, so m³ < n₁n₂n₃, and m³ itself is such a solution. Hence x = m³ as an ordinary whole number, and m = ∛x is computed with no modulus at all.\n\nAn example from the workbench: n₁ = 253, n₂ = 493, n₃ = 1927, the ciphertexts 140, 89 and 1023. The Chinese theorem gives x = 8,000,000 modulo 253·493·1927 = 240,352,783, and ∛8,000,000 = 200. That is the message.',
    ),
    proof('prove-broadcast', BROADCAST.blocks, bi('Почему склеенное число равно m³', 'Why the glued number equals m³'), bi('Соберите из блоков доказательство того, что решение системы по китайской теореме равно m³ как целое число.', 'Assemble from the blocks a proof that the solution of the system by the Chinese theorem equals m³ as a whole number.')),
    task({ id: 'broadcast-task', title: bi('Одно сообщение трём получателям', 'One message to three recipients'), prompt: bi('Одно сообщение m зашифровано с e = 3 для трёх получателей: n₁ = {n1}, n₂ = {n2}, n₃ = {n3}, шифротексты c₁ = {c1}, c₂ = {c2}, c₃ = {c3}. Найдите m.', 'One message m is encrypted with e = 3 for three recipients: n₁ = {n1}, n₂ = {n2}, n₃ = {n3}, ciphertexts c₁ = {c1}, c₂ = {c2}, c₃ = {c3}. Find m.'), gen: G.broadcast }),
    text(
      'common',
      '**Общий модуль.** Пусть администратор выдал двум сотрудникам один модуль n с разными показателями e₁ и e₂, взаимно простыми между собой, и кто-то отправил обоим одно m. Ева видит c₁ = m^e₁ и c₂ = m^e₂. Расширенный алгоритм Евклида даёт целые s и t с s·e₁ + t·e₂ = 1, и тогда c₁ˢ·c₂ᵗ ≡ m^(s·e₁ + t·e₂) = m (mod n). Одно из чисел s, t отрицательно, и соответствующий шифротекст заменяют его обратным по модулю n. Закрытый ключ Еве не понадобился вовсе.',
      '**Common modulus.** Suppose an administrator gave two employees one modulus n with different exponents e₁ and e₂, coprime to each other, and someone sent one m to both. Eve sees c₁ = m^e₁ and c₂ = m^e₂. The extended Euclidean algorithm gives integers s and t with s·e₁ + t·e₂ = 1, and then c₁ˢ·c₂ᵗ ≡ m^(s·e₁ + t·e₂) = m (mod n). One of s, t is negative, and the corresponding ciphertext is replaced by its inverse modulo n. Eve did not need the private key at all.',
    ),
    text(
      'malleable',
      '**Умножение шифротекста.** Учебный RSA сохраняет умножение: (2m)ᵉ = 2ᵉ·mᵉ, поэтому c·2ᵉ mod n — шифротекст сообщения 2m. Пусть сервер расшифровывает любые присланные ему шифротексты, кроме перехваченного c. Ева присылает c·2ᵉ, получает 2m и делит на 2 по модулю n. Если m — сумма перевода, Ева может, не зная m, удвоить её в чужом шифротексте.',
      '**Multiplying the ciphertext.** Textbook RSA preserves multiplication: (2m)ᵉ = 2ᵉ·mᵉ, so c·2ᵉ mod n is the ciphertext of the message 2m. Suppose a server decrypts any ciphertext sent to it except the intercepted c. Eve sends c·2ᵉ, gets 2m and divides by 2 modulo n. If m is the amount of a transfer, Eve can double it in someone else’s ciphertext without knowing m.',
    ),
    task({ id: 'malleable-task', title: bi('Подменённый шифротекст', 'A swapped ciphertext'), prompt: bi('Открытый ключ: n = {n}, e = 3. Ева умножила шифротекст сообщения m = {m} на 2³ = 8 по модулю n. Какое число получит получатель после расшифрования?', 'The public key is n = {n}, e = 3. Eve multiplied the ciphertext of the message m = {m} by 2³ = 8 modulo n. Which number will the recipient get after decryption?'), gen: G.malleable }),
    check('tries', [
      mcq(
        'csmath.breaking-rsa.s0',
        bi('Почему атака на трёх получателей не работает, если перед шифрованием к сообщению для каждого получателя дописать свои случайные байты?', 'Why does the three-recipient attack fail if each recipient’s copy of the message gets its own random bytes appended before encryption?'),
        options(
          [bi('Тогда три шифротекста — кубы разных чисел', 'Then the three ciphertexts are cubes of different numbers'), bi('Китайская теорема склеивает остатки одного числа. У разных m₁, m₂, m₃ общего куба нет, и склеенное x ничего не означает.', 'The Chinese theorem glues remainders of one number. Different m₁, m₂, m₃ have no common cube, and the glued x means nothing.')],
          [bi('Сообщение становится длиннее n', 'The message becomes longer than n'), bi('Дополнение подбирают так, чтобы результат оставался меньше n: иначе расшифровать его было бы нельзя.', 'Padding is chosen so that the result stays below n: otherwise it could not be decrypted.')],
          [bi('Случайные байты меняют e', 'Random bytes change e'), bi('Показатель e — часть открытого ключа, дополнение его не трогает.', 'The exponent e is part of the public key, and padding does not touch it.')],
        ),
        { concepts: ['csmath.textbook-rsa-attacks'] },
      ),
    ]),
    text(
      'oaep',
      'Все четыре атаки лечатся не подбором чисел, а дополнением сообщения перед шифрованием. Схема OAEP, которую предложили Михир Беллар и Филлип Рогауэй в 1994 году, дописывает к m случайные байты и перемешивает результат двумя хеш-функциями. Одно и то же m каждый раз шифруется по-новому, поэтому три получателя видят кубы разных чисел. Умножение на 2ᵉ разрушает внутреннюю структуру дополнения, и получатель отвергает такой шифротекст. Сегодня OAEP входит в стандарт PKCS #1 версии 2.2, опубликованный как RFC 8017. Маленький модуль и общий модуль дополнение не лечит: их запрещают правила выдачи ключей, по которым каждому владельцу полагается своё n не короче 2048 битов.',
      'All four attacks are cured not by picking numbers but by padding the message before encryption. The OAEP scheme, proposed by Mihir Bellare and Phillip Rogaway in 1994, appends random bytes to m and mixes the result with two hash functions. The same m is encrypted differently every time, so the three recipients see cubes of different numbers. Multiplying by 2ᵉ destroys the internal structure of the padding, and the recipient rejects such a ciphertext. Today OAEP is part of the PKCS #1 standard version 2.2, published as RFC 8017. Padding does not cure the small modulus or the common modulus: those are forbidden by the rules for issuing keys, under which each owner gets their own n of at least 2048 bits.',
    ),
    ...history(
      'history',
      bi('Атака Хостада', 'Håstad’s attack'),
      bi('Атаку на одно сообщение нескольким получателям с маленьким показателем описал шведский математик Юхан Хостад; его статья вышла в 1988 году и разбирала даже случай, когда сообщения слегка различаются.', 'The attack on one message to several recipients with a small exponent was described by the Swedish mathematician Johan Håstad; his paper appeared in 1988 and covered even the case where the messages differ slightly.'),
      bi(
        'Простой случай, который вы разобрали в этом уроке, — одно и то же m и столько получателей, каков показатель, — был известен как упражнение. Хостад в статье «Решение систем модулярных уравнений малой степени» (SIAM Journal on Computing, 1988) показал больше: если к сообщению дописывать известные заранее добавки вроде номера получателя, атака всё равно проходит, когда получателей достаточно много. Поэтому дополнение должно быть случайным, а не просто разным, и именно так устроен OAEP.',
        'The simple case you studied in this lesson, one and the same m and as many recipients as the exponent, was known as an exercise. In the paper “Solving Simultaneous Modular Equations of Low Degree” (SIAM Journal on Computing, 1988) Håstad showed more: if the message gets known additions such as the recipient’s number, the attack still goes through when there are enough recipients. This is why padding has to be random and not merely different, and this is how OAEP is built.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.breaking-rsa.exit',
        bi('В атаке на трёх получателей Ева извлекает обычный кубический корень из склеенного x. Что позволяет обойтись без корня по модулю?', 'In the three-recipient attack Eve takes an ordinary cube root of the glued x. What lets her do without a modular root?'),
        options(
          [bi('m³ меньше n₁n₂n₃, поэтому x равно m³ как целое число', 'm³ is smaller than n₁n₂n₃, so x equals m³ as a whole number'), bi('m < nᵢ для каждого i, поэтому m³ < n₁n₂n₃, и единственное решение системы в этом промежутке — само m³.', 'm < nᵢ for each i, so m³ < n₁n₂n₃, and the unique solution of the system in that range is m³ itself.')],
          [bi('Кубический корень по модулю легко извлечь всегда', 'A cube root modulo n is always easy to take'), bi('Без разложения n кубический корень по модулю n извлекать не умеют: это и есть стойкость RSA с e = 3.', 'Without factoring n nobody knows how to take a cube root modulo n: that is the very security of RSA with e = 3.')],
          [bi('Ева знает разложение одного из модулей', 'Eve knows the factorization of one of the moduli'), bi('Атака не раскладывает ни одного модуля: ей хватает китайской теоремы.', 'The attack factors none of the moduli: the Chinese theorem is enough.')],
        ),
        { concepts: ['csmath.textbook-rsa-attacks', 'csmath.crt'] },
      ),
    ]),
  ],
};
