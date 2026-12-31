// Lessons 7.1 «Шифры и одноразовый блокнот» and 7.2 «Обмен ключами Диффи —
// Хеллмана». The working problem (one message, three recipients, e = 3) is
// told in 7.1 as a preview of lessons 7.3 and 7.4; words of later lessons
// (signatures, curves, lattices) are not used before their lessons.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, options, proof, quiz, task, text } from '../shared';
import { CR } from './kit';
import * as G from './problems/gen';
import { DH_CORRECT, OTP } from './proofs';

export const CIPHERS: Lesson = {
  id: 'csmath.ciphers-otp',
  block: 'csmath',
  title: bi('Шифры и одноразовый блокнот', 'Ciphers and the one-time pad'),
  summary: bi(
    'Вы шифруете слово и картинку, складывая их биты со случайным ключом по XOR, и видите, что без ключа шифротекст ничего не выдаёт. Затем вы шифруете тем же ключом вторую картинку и видите, как обе картинки проступают сквозь шум.',
    'You encrypt a word and a picture by adding their bits to a random key with XOR and see that without the key the ciphertext gives nothing away. Then you encrypt a second picture with the same key and watch both pictures show through the noise.',
  ),
  introduces: ['csmath.cipher', 'csmath.one-time-pad', 'csmath.xor'],
  uses: ['csmath.binary', 'csmath.connective', 'csmath.truth-table', 'csmath.modular-arithmetic', 'csmath.bijection', 'csmath.direct-proof'],
  previews: ['csmath.rsa'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(CR.vernamPatent, CR.shannon, CR.bellovin, S.levin),
  sections: [
    text(
      'hook',
      'Рабочая задача модуля такая. Служба уведомлений рассылает одно и то же короткое сообщение трём получателям и шифрует его для каждого шифром RSA. У каждого получателя свой открытый ключ RSA, то есть своё число n, а показатель у всех троих одинаковый и равен 3. Злоумышленница Ева перехватила все три шифротекста. Ни одного ключа она не взломала, и всё же сообщение прочла. Как ей это удалось и что служба должна была сделать иначе? Чтобы ответить, нужно понять, как вообще устроены шифры, как два человека договариваются о ключе по открытому каналу и как устроен RSA. До урока 7.4 мы дойдём шаг за шагом, а начнём с шифра, который нельзя взломать вовсе.',
      'The working problem of the module is this. A notification service sends one and the same short message to three recipients and encrypts it for each with the RSA cipher. Each recipient has their own RSA public key, that is, their own number n, while the exponent is the same for all three and equals 3. An attacker, Eve, intercepted all three ciphertexts. She broke none of the keys, and still she read the message. How did she do it, and what should the service have done differently? To answer, we need to understand how ciphers work at all, how two people agree on a key over an open channel and how RSA works. We will reach lesson 7.4 step by step and start with a cipher that cannot be broken at all.',
      'hook',
    ),
    text(
      'what',
      '**[[csmath.cipher|Шифр]]** — это пара алгоритмов, зашифрования и расшифрования, которые зависят от общего секрета, ключа. Отправитель превращает сообщение m в шифротекст c, получатель с тем же ключом превращает c обратно в m, а тот, у кого ключа нет, видит только c.\n\nСамый простой способ смешать сообщение с ключом — побитовое **[[csmath.xor|исключающее «или»]]**, XOR, со знаком ⊕. Это связка из модуля 1: x ⊕ y истинно, когда истинен ровно один из двух аргументов. На битах это сложение по модулю 2 без переноса: 0 ⊕ 0 = 0, 0 ⊕ 1 = 1, 1 ⊕ 0 = 1, 1 ⊕ 1 = 0. Числа складывают по XOR столбцами, как в двоичной записи из модуля 0, только перенос в соседний столбец не делают: 1100 ⊕ 1010 = 0110.\n\nУ XOR два свойства, на которых держится весь урок. Во-первых, x ⊕ x = 0 и x ⊕ 0 = x. Во-вторых, порядок и скобки не важны. Поэтому если c = m ⊕ k, то c ⊕ k = m ⊕ k ⊕ k = m: второе сложение с ключом отменяет первое.',
      'A **[[csmath.cipher|cipher]]** is a pair of algorithms, encryption and decryption, that depend on a shared secret, the key. The sender turns the message m into the ciphertext c, the recipient with the same key turns c back into m, and whoever has no key sees only c.\n\nThe simplest way to mix a message with a key is the bitwise **[[csmath.xor|exclusive or]]**, XOR, written ⊕. It is a connective from module 1: x ⊕ y is true when exactly one of the two arguments is true. On bits it is addition modulo 2 with no carry: 0 ⊕ 0 = 0, 0 ⊕ 1 = 1, 1 ⊕ 0 = 1, 1 ⊕ 1 = 0. Numbers are added by XOR column by column, as in the binary notation of module 0, only without carrying into the next column: 1100 ⊕ 1010 = 0110.\n\nXOR has two properties the whole lesson rests on. First, x ⊕ x = 0 and x ⊕ 0 = x. Second, order and brackets do not matter. So if c = m ⊕ k, then c ⊕ k = m ⊕ k ⊕ k = m: the second addition of the key undoes the first.',
    ),
    model(
      'xor',
      'csmath.m07.xor',
      bi(
        'Модель показывает четыре ленты по 32 бита: сообщение «KEY!», ключ, шифротекст и результат расшифрования. Чёрная клетка — бит 1, белая — бит 0. Кнопки шагов добавляют ленты по одной. Ручка «Перевернуть бит ключа в столбце» меняет один бит ключа: посмотрите, что при этом происходит в том же столбце шифротекста и с соседними столбцами. Ручка «Что шифруем» переключает модель на картинку 32 × 32 пикселя и на два сообщения с одним ключом. Поломка «Короткий ключ» повторяет одну строку ключа на всю картинку. Когда вы выберете «два сообщения одним ключом», модель спросит, что Ева увидит, сложив два шифротекста.',
        'The model shows four tapes of 32 bits: the message “KEY!”, the key, the ciphertext and the result of decryption. A black cell is the bit 1, a white one the bit 0. The step buttons add the tapes one at a time. The Flip the key bit in column knob changes one bit of the key: watch what happens in the same column of the ciphertext and in the neighbouring columns. The What we encrypt knob switches the model to a picture of 32 × 32 pixels and to two messages with one key. The Short key break repeats one row of the key over the whole picture. When you choose two messages with one key, the model asks what Eve will see after adding the two ciphertexts.',
      ),
    ),
    text(
      'otp',
      'Если ключ случаен, той же длины, что и сообщение, и используется один раз, получается **[[csmath.one-time-pad|одноразовый блокнот]]**. Название пришло от бумажных блокнотов, страницы которых шифровальщик вырывал и уничтожал после каждого сообщения.\n\nПочему его нельзя взломать? Возьмём шифротекст c из 32 битов и любое сообщение m той же длины. Ключ k = c ⊕ m переводит m ровно в c, и такой ключ ровно один. Значит, каждый шифротекст одинаково хорошо подходит к любому сообщению из 32 битов: к «KEY!», к «NO!!» и к любому другому. Перебрать все ключи можно, но перебор выдаст все сообщения сразу, и выбрать среди них настоящее нельзя. На модели это видно, когда вы переворачиваете бит ключа: меняется ровно один бит шифротекста, и никакой связи с соседними битами нет.\n\nЦена этой стойкости — ключ длиной с всю переписку, который нужно заранее и тайно доставить получателю. Для сети, где люди не встречались, это неприемлемо, и урок 7.2 решает как раз эту задачу.',
      'If the key is random, as long as the message and used once, the result is a **[[csmath.one-time-pad|one-time pad]]**. The name comes from paper pads whose pages a cipher clerk tore out and destroyed after every message.\n\nWhy can it not be broken? Take a ciphertext c of 32 bits and any message m of the same length. The key k = c ⊕ m turns m exactly into c, and there is exactly one such key. So every ciphertext fits any 32-bit message equally well: “KEY!”, “NO!!” and any other. One can try all keys, but trying them yields all messages at once, and the real one cannot be picked out. On the model this shows when you flip a key bit: exactly one bit of the ciphertext changes, with no link to the neighbouring bits.\n\nThe price of this security is a key as long as the whole correspondence, which has to be delivered to the recipient secretly and in advance. For a network where people have never met this is unacceptable, and lesson 7.2 solves exactly this problem.',
    ),
    proof('prove-otp', OTP.blocks, bi('Расшифрование возвращает сообщение', 'Decryption returns the message'), bi('Соберите из блоков доказательство того, что из c = m ⊕ k следует c ⊕ k = m.', 'Assemble from the blocks a proof that c = m ⊕ k implies c ⊕ k = m.')),
    check('tries', [
      math('csmath.ciphers-otp.s0', bi('Найдите 1011 ⊕ 0110 и запишите результат десятичным числом.', 'Find 1011 ⊕ 0110 and write the result as a decimal number.'), { type: 'number', value: '13', exact: true, mistakes: [{ id: 'or', answer: '15', why: bi('1111 — это «или». В первом столбце обе единицы, и XOR даёт там 0: ответ 1101, то есть 13.', '1111 is OR. In the first column both bits are 1, and XOR gives 0 there: the answer is 1101, that is, 13.') }, { id: 'sum', answer: '17', why: bi('Это обычная сумма 11 + 6 с переносами. XOR складывает столбцы без переноса: 1101, то есть 13.', 'This is the ordinary sum 11 + 6 with carries. XOR adds columns with no carry: 1101, that is, 13.') }] }, { concepts: ['csmath.xor'] }),
      mcq(
        'csmath.ciphers-otp.s1',
        bi('Шифротекст одноразового блокнота — 0110. Какие сообщения из четырёх битов могли его дать?', 'A one-time pad ciphertext is 0110. Which four-bit messages could have produced it?'),
        options(
          [bi('Любое из 16', 'Any of the 16'), bi('Для каждого m ключ m ⊕ 0110 переводит его в 0110.', 'For every m the key m ⊕ 0110 turns it into 0110.')],
          [bi('Только 0110', 'Only 0110'), bi('0110 получится из 0110 лишь с ключом 0000; другие ключи дают его из других сообщений.', '0110 comes from 0110 only with the key 0000; other keys produce it from other messages.')],
          [bi('Только сообщения с двумя единицами', 'Only messages with two ones'), bi('Число единиц в сообщении не связано с шифротекстом: ключ может перевернуть любые биты.', 'The number of ones in the message is unrelated to the ciphertext: the key can flip any bits.')],
        ),
        { concepts: ['csmath.one-time-pad'] },
      ),
    ]),
    task({ id: 'xor-byte', title: bi('XOR двух байтов', 'XOR of two bytes'), prompt: bi('Сложите по XOR байты {a} и {b} и запишите результат десятичным числом.', 'XOR the bytes {a} and {b} and write the result as a decimal number.'), gen: G.xorByte }),
    text(
      'reuse',
      'Теперь нарушим правило и зашифруем одним ключом два сообщения. Переключите модель на «два сообщения одним ключом». Каждый шифротекст по отдельности выглядит шумом. Но Ева складывает их: (m₁ ⊕ k) ⊕ (m₂ ⊕ k) = m₁ ⊕ m₂, ключ сокращается, и в результате проступают обе картинки сразу. Из m₁ ⊕ m₂ уже можно восстановить оба текста: достаточно угадать кусок одного из них, например обычное приветствие в начале письма.\n\nТак было на самом деле. Часть страниц одноразовых блокнотов разведки одной из стран в годы Второй мировой войны была напечатана в двух экземплярах, и американские криптоаналитики в проекте «Венона» прочли часть переписки, которую считали нераскрываемой. Шифр был безупречен, ошибкой был повтор ключа.',
      'Now let us break the rule and encrypt two messages with one key. Switch the model to two messages with one key. Each ciphertext on its own looks like noise. But Eve adds them: (m₁ ⊕ k) ⊕ (m₂ ⊕ k) = m₁ ⊕ m₂, the key cancels, and both pictures show through at once. From m₁ ⊕ m₂ both texts can already be recovered: it is enough to guess a piece of one of them, such as the usual greeting at the start of a letter.\n\nThis happened for real. Some pages of the one-time pads of one country’s intelligence service during the Second World War were printed twice, and American cryptanalysts in the Venona project read part of correspondence that had been considered unbreakable. The cipher was flawless; the mistake was the reused key.',
    ),
    task({ id: 'otp-reuse', title: bi('Два сообщения одним ключом', 'Two messages with one key'), prompt: bi('Два однобайтовых сообщения зашифрованы одним ключом: c₁ = {c1}, c₂ = {c2}. Ева знает, что первое сообщение — буква с кодом {m1}. Найдите код второго сообщения.', 'Two one-byte messages are encrypted with one key: c₁ = {c1}, c₂ = {c2}. Eve knows the first message is the letter with code {m1}. Find the code of the second message.'), gen: G.otpReuse }),
    ...history(
      'history',
      bi('Вернам, Мауборн и Шеннон', 'Vernam, Mauborgne and Shannon'),
      bi('Шифр со сложением битов придумали для телетайпа в 1917–1919 годах Гилберт Вернам и Джозеф Мауборн; через тридцать лет Клод Шеннон доказал, что при одноразовом случайном ключе он нераскрываем.', 'The cipher that adds bits was devised for the teleprinter in 1917–1919 by Gilbert Vernam and Joseph Mauborgne; thirty years later Claude Shannon proved that with a random key used once it cannot be broken.'),
      bi(
        'Гилберт Вернам, инженер американской телеграфной компании AT&T, в 1918 году подал заявку на патент «Секретная сигнальная система», выданный в 1919 году. Телетайп передавал буквы пятью отверстиями на перфоленте, и Вернам предложил складывать их с отверстиями второй, ключевой ленты по тому правилу, которое мы теперь называем XOR. В его варианте ключевая лента была склеена в кольцо и повторялась. Офицер связи армии США Джозеф Мауборн понял, что повтор и есть слабость, и потребовал, чтобы ключ был случаен и не повторялся ни разу. Кто из них первым сформулировал правило одноразового ключа, историки спорят до сих пор. В 1949 году Клод Шеннон опубликовал статью «Теория связи в секретных системах» и доказал то, что вы увидели в этом уроке: если ключ случаен, длиной с сообщение и не повторяется, шифротекст ничего не говорит о сообщении, а более короткий ключ такой стойкости не даёт.',
        'Gilbert Vernam, an engineer at the American telegraph company AT&T, filed in 1918 a patent application for a “Secret Signaling System”, granted in 1919. A teleprinter sent letters as five holes on a paper tape, and Vernam proposed adding them to the holes of a second, key tape by the rule we now call XOR. In his version the key tape was glued into a loop and repeated. Joseph Mauborgne, a US Army Signal Corps officer, saw that the repetition was the weakness and required the key to be random and never repeated. Historians still argue over which of them first stated the rule of the one-time key. In 1949 Claude Shannon published the paper “Communication Theory of Secrecy Systems” and proved what you saw in this lesson: if the key is random, as long as the message and never reused, the ciphertext says nothing about the message, and a shorter key cannot give such security.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.ciphers-otp.exit',
        bi('Почему одним ключом одноразового блокнота нельзя шифровать два сообщения?', 'Why must one one-time pad key never encrypt two messages?'),
        options(
          [bi('Ключ сокращается: c₁ ⊕ c₂ = m₁ ⊕ m₂', 'The key cancels: c₁ ⊕ c₂ = m₁ ⊕ m₂'), bi('Сумма двух шифротекстов от ключа не зависит, и по куску одного текста восстанавливается другой.', 'The sum of the two ciphertexts does not depend on the key, and a piece of one text gives away the other.')],
          [bi('Второй шифротекст получится длиннее', 'The second ciphertext will be longer'), bi('XOR не меняет длину: шифротекст всегда той же длины, что сообщение.', 'XOR does not change length: the ciphertext is always as long as the message.')],
          [bi('Ключ после первого раза портится', 'The key wears out after the first use'), bi('Ключ — просто строка битов, он не меняется. Опасна не порча ключа, а то, что он входит в оба шифротекста.', 'The key is just a string of bits and does not change. The danger is not wear but that it enters both ciphertexts.')],
        ),
        { concepts: ['csmath.one-time-pad', 'csmath.xor'] },
      ),
    ]),
  ],
};

export const KEY_EXCHANGE: Lesson = {
  id: 'csmath.key-exchange',
  block: 'csmath',
  title: bi('Обмен ключами Диффи — Хеллмана', 'The Diffie–Hellman key exchange'),
  summary: bi(
    'Алиса и Боб, ни разу не встречавшись, получают общий секрет, хотя Ева слышит каждое их слово. Сначала вы смешиваете краски, потом повторяете то же со степенями по простому модулю и видите, на какой трудной задаче держится обмен и как его ломает Мэллори посередине.',
    'Alice and Bob, who have never met, obtain a shared secret although Eve hears every word they say. First you mix paints, then repeat the same with powers modulo a prime and see which hard problem the exchange rests on and how Mallory in the middle breaks it.',
  ),
  introduces: ['csmath.discrete-log', 'csmath.diffie-hellman'],
  uses: ['csmath.cipher', 'csmath.one-time-pad', 'csmath.modular-arithmetic', 'csmath.fermat-little', 'csmath.fast-exponentiation', 'csmath.field-zp', 'csmath.logarithm'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(CR.dh76, CR.ellis, S.mcs),
  sections: [
    text(
      'hook',
      'Одноразовый блокнот безупречен, но ключ к нему нужно доставить тайно. Банк не может отправить курьера к каждому покупателю, а браузер устанавливает новое защищённое соединение с незнакомым сайтом за доли секунды. Можно ли договориться о секретном ключе, разговаривая только по открытому каналу, где каждое слово слышит Ева? Кажется, что нет: всё, что знает Боб, услышала и Ева. Этот урок показывает, что можно, если опереться на операцию, которую легко сделать и трудно отменить.',
      'The one-time pad is flawless, but its key has to be delivered secretly. A bank cannot send a courier to every customer, and a browser sets up a new protected connection with an unfamiliar site in a fraction of a second. Can two people agree on a secret key while talking only over an open channel where Eve hears every word? It seems not: whatever Bob knows, Eve heard too. This lesson shows that it can be done by relying on an operation that is easy to do and hard to undo.',
      'hook',
    ),
    model(
      'paint',
      'csmath.m07.paint',
      bi(
        'Слева Алиса, справа Боб, посередине Ева, которая видит всё, что идёт по проводу. Горшки с краской — это числа: жёлтый общий цвет известен всем, красный и синий — тайные цвета Алисы и Боба. Кнопки шагов ведут обмен: каждый смешивает общий цвет со своим, отправляет смесь по проводу и добавляет к полученной смеси свой тайный цвет. Смотрите на нижнюю строку: после последнего шага у Алисы и Боба один и тот же цвет. Ручка «Чем считаем» заменяет краски числами по модулю 29, и тогда ручки a и b задают тайные числа. Поломка «Мэллори посередине» подменяет смеси на проводе. На шаге, где Ева пробует смешать две перехваченные смеси, модель спросит, что у неё получится.',
        'Alice is on the left, Bob on the right, and Eve in the middle sees everything that goes over the wire. The paint pots are numbers: the yellow shared colour is known to all, red and blue are the secret colours of Alice and Bob. The step buttons drive the exchange: each mixes the shared colour with their own, sends the mixture over the wire and adds their secret colour to the mixture they receive. Watch the bottom row: after the last step Alice and Bob have one and the same colour. The Paints or numbers knob replaces paints by numbers modulo 29, and then the a and b knobs set the secret numbers. The Mallory in the middle break swaps the mixtures on the wire. At the step where Eve tries mixing the two intercepted mixtures, the model asks what she will get.',
      ),
    ),
    text(
      'what',
      'Краски смешать легко, а разделить смесь обратно на исходные цвета трудно. В числах ту же роль играет возведение в степень по простому модулю. Алиса и Боб открыто выбирают простое число p и число g, степени которого дают все остатки от 1 до p − 1. Алиса тайно выбирает a и отправляет A = gᵃ mod p, Боб тайно выбирает b и отправляет B = gᵇ mod p. Затем Алиса считает Bᵃ mod p, а Боб считает Aᵇ mod p, и оба получают gᵃᵇ mod p, потому что (gᵇ)ᵃ = gᵃᵇ = (gᵃ)ᵇ. Это и есть **[[csmath.diffie-hellman|обмен ключами Диффи — Хеллмана]]**. Получившееся число становится ключом обычного шифра.\n\nЕва видит p, g, A и B. Чтобы найти секрет, ей нужно по A = gᵃ mod p восстановить a. Это задача **[[csmath.discrete-log|дискретного логарифма]]**: обычный логарифм из модуля 0 отвечает на вопрос «в какую степень возвести g», а дискретный задаёт тот же вопрос для остатков. Возвести в степень быстро умеете и вы: быстрое возведение из урока 6.4 тратит около 2·log₂ a умножений. А для дискретного логарифма по модулю простого числа в 2048 битов неизвестно алгоритма, который справился бы за разумное время на обычном компьютере.',
      'Paints are easy to mix, and a mixture is hard to separate back into the original colours. With numbers the same role is played by raising to a power modulo a prime. Alice and Bob openly choose a prime p and a number g whose powers give all remainders from 1 to p − 1. Alice secretly chooses a and sends A = gᵃ mod p; Bob secretly chooses b and sends B = gᵇ mod p. Then Alice computes Bᵃ mod p, Bob computes Aᵇ mod p, and both get gᵃᵇ mod p, because (gᵇ)ᵃ = gᵃᵇ = (gᵃ)ᵇ. This is the **[[csmath.diffie-hellman|Diffie–Hellman key exchange]]**. The resulting number becomes the key of an ordinary cipher.\n\nEve sees p, g, A and B. To find the secret she has to recover a from A = gᵃ mod p. This is the **[[csmath.discrete-log|discrete logarithm]]** problem: the ordinary logarithm of module 0 answers the question “to what power must g be raised”, and the discrete one asks the same question for remainders. You can raise to a power fast yourself: the fast exponentiation of lesson 6.4 spends about 2·log₂ a multiplications. But for the discrete logarithm modulo a prime of 2048 bits no algorithm is known that would finish in reasonable time on an ordinary computer.',
    ),
    text(
      'example',
      'Пример с маленькими числами, как в модели: p = 29, g = 2. Алиса выбрала a = 5 и отправила A = 2⁵ mod 29 = 32 − 29 = 3. Боб выбрал b = 11 и отправил B = 2¹¹ mod 29 = 2048 mod 29 = 18. Алиса считает 18⁵ mod 29, Боб считает 3¹¹ mod 29, и у обоих получается 15. Проверка в Python: `pow(18, 5, 29)` и `pow(3, 11, 29)` дают 15.\n\nЕва могла бы перебрать все a от 1 до 28 и найти то, при котором 2ᵃ mod 29 = 3. Для p = 29 это 28 попыток. Для p из 2048 битов попыток понадобится больше, чем атомов в видимой Вселенной, а более хитрые алгоритмы сокращают перебор, но не настолько, чтобы задача стала выполнимой.',
      'An example with small numbers, as in the model: p = 29, g = 2. Alice chose a = 5 and sent A = 2⁵ mod 29 = 32 − 29 = 3. Bob chose b = 11 and sent B = 2¹¹ mod 29 = 2048 mod 29 = 18. Alice computes 18⁵ mod 29, Bob computes 3¹¹ mod 29, and both get 15. A check in Python: `pow(18, 5, 29)` and `pow(3, 11, 29)` give 15.\n\nEve could try every a from 1 to 28 and find the one with 2ᵃ mod 29 = 3. For p = 29 that is 28 attempts. For a p of 2048 bits it would take more attempts than there are atoms in the visible universe, and cleverer algorithms shorten the search, but not enough to make the problem feasible.',
    ),
    task({ id: 'dh-public', title: bi('Открытое число Алисы', 'Alice’s public number'), prompt: bi('p = {p}, g = {g}, тайное число Алисы a = {a}. Какое число A = gᵃ mod p Алиса отправит Бобу?', 'p = {p}, g = {g}, Alice’s secret number is a = {a}. Which number A = gᵃ mod p will Alice send to Bob?'), gen: G.dhPublic }),
    task({ id: 'dh-shared', title: bi('Общий секрет', 'The shared secret'), prompt: bi('p = {p}, g = {g}. Тайное число Алисы a = {a}, от Боба пришло B = {B}. Какой общий секрет получит Алиса?', 'p = {p}, g = {g}. Alice’s secret number is a = {a}, and Bob sent B = {B}. Which shared secret will Alice get?'), gen: G.dhShared }),
    proof('prove-dh', DH_CORRECT.blocks, bi('У Алисы и Боба один секрет', 'Alice and Bob have one secret'), bi('Соберите из блоков доказательство того, что Bᵃ и Aᵇ дают одно и то же число по модулю p.', 'Assemble from the blocks a proof that Bᵃ and Aᵇ give one and the same number modulo p.')),
    task({ id: 'dlog', title: bi('Дискретный логарифм перебором', 'A discrete logarithm by search'), prompt: bi('Найдите наименьшее x ≥ 1, для которого {g}ˣ ≡ {h} (mod {p}).', 'Find the smallest x ≥ 1 with {g}ˣ ≡ {h} (mod {p}).'), gen: G.dlogSmall }),
    text(
      'mitm',
      'Обмен защищает от Евы, которая только слушает, но не от Мэллори, которая может подменять сообщения. Включите поломку «Мэллори посередине». Мэллори перехватывает A, отправляет Бобу своё число M = gᵐ и так же подменяет B на пути к Алисе. В итоге Алиса делит один секрет с Мэллори, Боб делит другой секрет с Мэллори, и каждый уверен, что говорит с собеседником. Мэллори расшифровывает сообщения Алисы, читает их, шифрует заново и пересылает Бобу.\n\nСама математика обмена здесь не нарушена: каждая пара получила общий секрет. Не хватает другого — способа убедиться, что число A прислала именно Алиса. Такой способ даёт подпись, и до неё мы дойдём в уроке 7.3.',
      'The exchange protects against Eve, who only listens, but not against Mallory, who can swap messages. Turn on the Mallory in the middle break. Mallory intercepts A, sends Bob her own number M = gᵐ and likewise swaps B on its way to Alice. In the end Alice shares one secret with Mallory, Bob shares another secret with Mallory, and each is sure of talking to the other. Mallory decrypts Alice’s messages, reads them, encrypts them again and forwards them to Bob.\n\nThe mathematics of the exchange is not broken here: each pair did get a shared secret. Something else is missing: a way to make sure that A was sent by Alice. Such a way is given by a signature, and we will reach it in lesson 7.3.',
    ),
    ...history(
      'history',
      bi('«Новые направления в криптографии»', '“New Directions in Cryptography”'),
      bi('Уитфилд Диффи и Мартин Хеллман опубликовали обмен ключами в 1976 году; позже выяснилось, что в британской службе связи о шифровании без общего ключа думали несколькими годами раньше и держали это в секрете.', 'Whitfield Diffie and Martin Hellman published the key exchange in 1976; it later turned out that the British signals service had thought about encryption without a shared key a few years earlier and kept it secret.'),
      bi(
        'Статья Диффи и Хеллмана «Новые направления в криптографии» вышла в ноябре 1976 года в журнале IEEE Transactions on Information Theory. Она начиналась словами о том, что криптография стоит на пороге революции, и предлагала разделить ключ на две части: одну можно публиковать, а другую держать в тайне. Обмен, который вы разобрали в этом уроке, был первым работающим примером такой идеи, а шифра с открытым ключом в статье ещё не было: его через год придумали Ривест, Шамир и Адлеман. В британском центре правительственной связи Джеймс Эллис ещё в 1970 году написал отчёт о возможности «несекретного шифрования», то есть шифрования без заранее общего ключа. Эти работы рассекретили только в конце 1990-х годов.',
        'The paper by Diffie and Hellman, “New Directions in Cryptography”, appeared in November 1976 in IEEE Transactions on Information Theory. It began by saying that cryptography stood on the brink of a revolution and proposed splitting the key into two parts: one may be published, and the other is kept secret. The exchange you studied in this lesson was the first working example of the idea, while a public-key cipher was not yet in the paper: Rivest, Shamir and Adleman devised one a year later. At the British Government Communications Headquarters, James Ellis wrote a report as early as 1970 on the possibility of “non-secret encryption”, that is, encryption without a key shared in advance. This work was declassified only in the late 1990s.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.key-exchange.exit',
        bi('Ева видит p, g, A = gᵃ mod p и B = gᵇ mod p. Почему она не может просто посчитать A·B mod p и получить секрет?', 'Eve sees p, g, A = gᵃ mod p and B = gᵇ mod p. Why can she not simply compute A·B mod p and get the secret?'),
        options(
          [bi('A·B ≡ gᵃ⁺ᵇ, а секрет равен gᵃᵇ', 'A·B ≡ gᵃ⁺ᵇ, while the secret is gᵃᵇ'), bi('При умножении степеней показатели складываются. Чтобы получить gᵃᵇ, нужно знать a или b, то есть решить задачу дискретного логарифма.', 'Multiplying powers adds the exponents. To get gᵃᵇ one needs to know a or b, that is, solve the discrete logarithm problem.')],
          [bi('A и B передаются зашифрованными', 'A and B are sent encrypted'), bi('Нет, A и B идут по открытому каналу: обмен как раз и нужен, чтобы шифровать было ещё нечем.', 'No, A and B travel over the open channel: the exchange is needed precisely because there is nothing to encrypt with yet.')],
          [bi('Произведение больше p', 'The product is larger than p'), bi('Ева берёт остаток по модулю p, так что размер произведения ничего не меняет.', 'Eve takes the remainder modulo p, so the size of the product changes nothing.')],
        ),
        { concepts: ['csmath.diffie-hellman', 'csmath.discrete-log'] },
      ),
    ]),
  ],
};
