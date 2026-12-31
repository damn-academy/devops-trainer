// Lesson 22.3 «Шифры и открытый ключ» (csintro.public-key): the Caesar
// cipher as a symmetric cipher and its breaking by letter frequencies, the
// problem of agreeing on a key, the Diffie–Hellman exchange in the model
// «Смешивание красок», RSA on small numbers in code, digital signatures for
// the plus tier, and the history: Diffie and Hellman 1976, Rivest, Shamir
// and Adleman 1977–1978, and GCHQ's earlier, secret work as GCHQ itself
// describes it.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, more, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { CAESAR, CRACK, RSA } from './tasks';
import { uses } from './uses';

export const L3_QUIZ: QuizItem[] = [
  predict('csintro.m22.q3-rsa', bi('Ключи RSA из простых чисел 3 и 11: открытый ключ `(33, 3)`, закрытый показатель 7. Что напечатает программа?', 'RSA keys from the primes 3 and 11: the public key is `(33, 3)`, the private exponent is 7. What will the program print?'),
    'n, e, d = 33, 3, 7\nc = pow(4, e, n)\nprint(c, pow(c, d, n))\n',
    {
      options: options(
        ['31 4', bi('4 в кубе — 64, остаток от деления на 33 равен 31; закрытый показатель возвращает исходное число 4.', '4 cubed is 64, and the remainder of division by 33 is 31; the private exponent brings back the original number 4.')],
        ['64 4', bi('`pow(4, 3, 33)` берёт остаток от деления на 33, поэтому шифровка меньше 33.', '`pow(4, 3, 33)` takes the remainder of division by 33, so the ciphertext is less than 33.')],
        ['31 31', bi('Возведение в степень 7 по модулю 33 обращает возведение в куб, потому что 3 · 7 = 21 даёт остаток 1 при делении на (3 − 1) · (11 − 1) = 20.', 'Raising to the power 7 modulo 33 undoes cubing, because 3 · 7 = 21 leaves the remainder 1 when divided by (3 − 1) · (11 − 1) = 20.')],
      ),
      concepts: ['csintro.public-key'],
    }),
  mcq('csintro.m22.q3-caesar', bi('Почему шифр Цезаря можно взломать, даже не используя частоты букв?', 'Why can the Caesar cipher be broken even without letter frequencies?'),
    options(
      [bi('Ключей всего 33 или 26, и все их можно перебрать за мгновение', 'There are only 33 or 26 keys, and all of them can be tried in an instant'), bi('Полный перебор ключей годится, когда ключей мало; у современных шифров ключей больше, чем можно перебрать за время существования Вселенной.', 'Brute force over keys works when there are few keys; modern ciphers have more keys than could be tried in the lifetime of the universe.')],
      [bi('Шифровка длиннее исходного текста', 'The ciphertext is longer than the original text'), bi('Шифр Цезаря заменяет букву буквой, и длина не меняется.', 'The Caesar cipher replaces a letter with a letter, and the length does not change.')],
      [bi('Ключ написан в начале шифровки', 'The key is written at the start of the ciphertext'), bi('Ключ передают отдельно; слабость шифра в том, что ключей мало.', 'The key is passed separately; the weakness of the cipher is that there are few keys.')],
    ), { concepts: ['csintro.symmetric-cipher'] }),
];

export const L3: Lesson = {
  id: 'csintro.public-key',
  block: 'csintro',
  title: bi('Шифры и открытый ключ', 'Ciphers and the public key'),
  summary: bi(
    'Шифр Цезаря прячет текст сдвигом букв, но ломается подсчётом частот, а главное, требует заранее тайно договориться о ключе. Вы напишете шифр и его взлом, на модели «Смешивание красок» увидите, как двое договариваются о тайном числе на виду у всех, и посчитаете ключи RSA, с которыми шифровать может любой, а расшифровать только владелец.',
    'The Caesar cipher hides a text by shifting letters, but it breaks under a count of frequencies and, above all, needs a key agreed in secret beforehand. You will write the cipher and its breaking, see on the model “Mixing paints” how two people agree on a secret number in plain sight, and compute RSA keys with which anyone can encrypt and only the owner can decrypt.'),
  introduces: ['csintro.symmetric-cipher', 'csintro.public-key', 'csintro.digital-signature'],
  uses: uses('cryptographic-hash', 'information-security', 'brute-force', 'string', 'dictionary', 'function', 'exponential-growth'),
  tier: 'core',
  minutes: 50,
  sources: { ru: [R.suetonius, R.dh1976, R.rsa1978, R.gchqEllis, R.gchqWilliamson], en: [R.suetonius, R.dh1976, R.rsa1978, R.gchqEllis, R.gchqWilliamson] },
  sections: [
    text('hook',
      'Светоний пишет, что Юлий Цезарь, когда нужно было передать что-то тайно, заменял в письмах каждую букву той, что стоит на три места дальше по алфавиту: вместо A писал D и так далее. Получатель, знавший правило, сдвигал буквы обратно.',
      'Suetonius writes that Julius Caesar, when something had to be passed on in secret, replaced each letter in his letters with the one three places further along the alphabet: he wrote D instead of A, and so on. The recipient, who knew the rule, shifted the letters back.',
      'hook'),
    text('symmetric',
      'Сдвиг на три — это ключ шифра. Шифр, в котором один и тот же ключ шифрует и расшифровывает, называется **симметричным шифром**: обеим сторонам нужно знать ключ, а всем остальным — нет. Напишите шифр Цезаря для латинского и русского алфавитов.',
      'The shift by three is the key of the cipher. A cipher in which the same key encrypts and decrypts is called a **symmetric cipher**: both sides need to know the key, and nobody else must. Write the Caesar cipher for the Latin and the Russian alphabets.',
      'practice'),
    code('caesar', CAESAR, { step: 'practice' }),
    text('crack-intro',
      'Шифр Цезаря заменяет каждую букву всегда одной и той же, поэтому частоты букв сохраняются. В русском тексте чаще всего встречается «о», в английском «e»: самая частая буква шифровки, скорее всего, и есть сдвинутая «о» или «e». Взломайте шифр, не зная ключа.',
      'The Caesar cipher always replaces each letter with the same one, so the frequencies of the letters are preserved. In English text the most frequent letter is “e”, in Russian «о»: the most frequent letter of the ciphertext is most likely the shifted “e” or «о». Break the cipher without knowing the key.',
      'practice'),
    code('crack', CRACK, { step: 'practice' }),
    text('exchange',
      'Современные симметричные шифры так не ломаются, но у всех них остаётся вопрос: как договориться о ключе с тем, с кем вы никогда не встречались? Любое сообщение о ключе может прочитать посторонний. Модель ниже показывает способ договориться о тайном числе, разговаривая только вслух.',
      'Modern symmetric ciphers do not break like this, but all of them share one question: how do you agree on a key with someone you have never met? Any message about the key can be read by an outsider. The model below shows a way to agree on a secret number while talking only aloud.',
      'look'),
    { id: 'paint', kind: 'explainer', step: 'look', explainer: 'csintro.paint' },
    text('public',
      'Обмен из модели позволяет договориться о ключе, но не зашифровать письмо человеку, который сейчас не на связи. Это решает **шифрование с открытым ключом**. У владельца два ключа: открытый ключ он публикует, и любой может зашифровать им сообщение, а закрытый ключ хранит у себя, и только он может это сообщение расшифровать. В схеме RSA открытый ключ — пара чисел `(n, e)`, где `n` — произведение двух больших простых чисел, а закрытый показатель `d` вычисляют, зная эти простые множители. Разложить `n` на множители, когда в нём сотни цифр, никто не умеет за разумное время, поэтому `d` остаётся тайной. Посчитайте ключи RSA на маленьких числах.',
      'The exchange in the model lets two people agree on a key, but not encrypt a letter to someone who is not online right now. That is solved by **public-key cryptography**. The owner has two keys: the public key is published, and anyone can encrypt a message with it, while the private key is kept by the owner, and only the owner can decrypt that message. In the RSA scheme the public key is a pair of numbers `(n, e)`, where `n` is the product of two large primes, and the private exponent `d` is computed from these prime factors. Nobody knows how to factor `n` in reasonable time when it has hundreds of digits, so `d` stays secret. Compute RSA keys on small numbers.',
      'practice'),
    code('rsa', RSA, { step: 'practice' }),
    ...more(text('signature',
      'Ключи RSA можно применить и в обратную сторону. Владелец возводит хеш сообщения в степень `d` по модулю `n` и прикладывает результат к сообщению; любой возводит его в степень `e` и сравнивает с хешем сообщения. Совпадение доказывает, что сообщение подписал владелец закрытого ключа и что после подписи его не меняли. Это **электронная подпись**; ею подписывают обновления программ и открытые числа в обмене из модели, чтобы Ева не могла их подменить.',
      'RSA keys can also be used the other way round. The owner raises the hash of a message to the power `d` modulo `n` and attaches the result to the message; anyone raises it to the power `e` and compares it with the hash of the message. A match proves that the owner of the private key signed the message and that it has not been changed since. This is a **digital signature**; software updates and the public numbers of the exchange in the model are signed with it, so that Eva cannot swap them.',
      'explain', bi('Электронная подпись', 'Digital signatures'))),
    ...history('history',
      bi('Открытая и секретная история', 'The open and the secret history'),
      bi('Обмен ключами опубликовали Уитфилд Диффи и Мартин Хеллман в 1976 году, схему RSA — Рональд Ривест, Ади Шамир и Леонард Адлеман в 1977–1978 годах; в британском центре правительственной связи GCHQ похожие идеи нашли раньше, но рассекретили только в 1997 году.', 'The key exchange was published by Whitfield Diffie and Martin Hellman in 1976, the RSA scheme by Ronald Rivest, Adi Shamir and Leonard Adleman in 1977–1978; at the British signals intelligence agency GCHQ similar ideas were found earlier, but declassified only in 1997.'),
      bi(
        'В ноябре 1976 года Уитфилд Диффи и Мартин Хеллман опубликовали в журнале IEEE Transactions on Information Theory статью «Новые направления в криптографии», которая начинается словами «Мы стоим на пороге революции в криптографии». В ней описан обмен из модели «Смешивание красок». В апреле 1977 года Рональд Ривест, Ади Шамир и Леонард Адлеман из MIT выпустили технический отчёт со схемой, названной по их фамилиям RSA, а в феврале 1978 года напечатали её в Communications of the ACM под названием «Метод получения электронных подписей и криптосистем с открытым ключом». По сведениям самого GCHQ, британского ведомства радиоразведки и защиты связи, его сотрудник Джеймс Эллис придумал «несекретное шифрование», Клиффорд Кокс построил систему, известную теперь как RSA, а Малкольм Уильямсон — способ обмена ключами, который теперь называют обменом Диффи — Хеллмана. Работа оставалась секретной, и GCHQ объявил о ней только в декабре 1997 года, через месяц после смерти Эллиса.',
        'In November 1976 Whitfield Diffie and Martin Hellman published the paper “New Directions in Cryptography” in IEEE Transactions on Information Theory, which opens with the words “We stand today on the brink of a revolution in cryptography.” It describes the exchange of the model “Mixing paints”. In April 1977 Ronald Rivest, Adi Shamir and Leonard Adleman of MIT issued a technical memo with the scheme named RSA after their surnames, and in February 1978 they printed it in Communications of the ACM as “A Method for Obtaining Digital Signatures and Public-Key Cryptosystems”. According to GCHQ itself, the British signals intelligence agency, its staff member James Ellis conceived “non-secret encryption”, Clifford Cocks devised the system now known as RSA, and Malcolm Williamson a method of key exchange now known as the Diffie–Hellman exchange. The work remained classified, and GCHQ announced it only in December 1997, a month after Ellis died.')),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
