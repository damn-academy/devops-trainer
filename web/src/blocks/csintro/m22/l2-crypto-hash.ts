// Lesson 22.2 «Криптографические хеши» (csintro.crypto-hash): the hash
// function of module 11 made hard to invert, SHA-256 and its avalanche
// effect in the model «Лавина», counting flipped bits in code, salted
// password hashes, and what information security protects.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { BIT_DIFF, HASH_PASSWORD } from './tasks';
import { uses } from './uses';

export const L2_QUIZ: QuizItem[] = [
  predict('csintro.m22.q2-len', bi('Что напечатает программа?', 'What will the program print?'),
    "import hashlib\n\nshort = hashlib.sha256('a'.encode()).hexdigest()\nlong = hashlib.sha256(('a' * 1000).encode()).hexdigest()\nprint(len(short), len(long), short == long)\n",
    {
      options: options(
        ['64 64 False', bi('Хеш SHA-256 всегда занимает 256 битов, то есть 64 шестнадцатеричные цифры, какой бы длины ни был вход; входы разные, и хеши разные.', 'A SHA-256 hash always takes 256 bits, that is, 64 hexadecimal digits, whatever the length of the input; the inputs differ, and so do the hashes.')],
        ['64 64000 False', bi('Длина хеша не зависит от длины входа: в этом и смысл хеша как короткого отпечатка.', 'The length of the hash does not depend on the length of the input: that is the point of a hash as a short fingerprint.')],
        ['1 1000 False', bi('`hexdigest()` возвращает хеш, а не сам текст.', '`hexdigest()` returns the hash, not the text itself.')],
      ),
      concepts: ['csintro.cryptographic-hash'],
    }),
  mcq('csintro.m22.q2-salt', bi('Анна и Бруно выбрали один и тот же пароль. Почему в базе данных библиотеки их записи разные?', 'Anna and Bruno chose the same password. Why are their records in the library database different?'),
    options(
      [bi('У каждой записи своя соль, и хешируется соль вместе с паролем', 'Each record has its own salt, and the salt is hashed together with the password'), bi('Поэтому, узнав пароль одного, нельзя по записям найти всех, у кого он такой же, и заранее посчитанная таблица хешей популярных паролей бесполезна.', 'So learning one person’s password does not reveal everyone else who has the same one, and a precomputed table of the hashes of popular passwords is useless.')],
      [bi('SHA-256 каждый раз даёт для одного входа новый хеш', 'SHA-256 gives a new hash for the same input every time'), bi('Хеш-функция для одного и того же входа всегда возвращает один и тот же результат, иначе по нему нельзя было бы проверить пароль.', 'A hash function always returns the same result for the same input, otherwise a password could not be checked against it.')],
      [bi('Пароли зашифрованы разными ключами', 'The passwords are encrypted with different keys'), bi('Пароли не шифруют, а хешируют: восстанавливать их не нужно, достаточно сравнить хеши.', 'Passwords are not encrypted but hashed: they never need to be recovered, comparing the hashes is enough.')],
    ), { concepts: ['csintro.cryptographic-hash', 'csintro.information-security'] }),
];

export const L2: Lesson = {
  id: 'csintro.crypto-hash',
  block: 'csintro',
  title: bi('Криптографические хеши', 'Cryptographic hashes'),
  summary: bi(
    'Библиотеке не нужно знать пароли читателей: достаточно уметь их проверять. Для этого хранят хеш пароля, причём хеш-функция должна быть такой, чтобы по результату нельзя было подобрать вход. Вы увидите на модели, как SHA-256 меняет половину битов от изменения одной буквы, проверите это кодом и напишете хранение паролей с солью.',
    'The library does not need to know the readers’ passwords: it is enough to be able to check them. For that a hash of the password is stored, and the hash function must be such that the input cannot be guessed from the result. You will see on a model how SHA-256 changes half of the bits when one letter changes, check this with code and write the storage of passwords with a salt.'),
  introduces: ['csintro.cryptographic-hash', 'csintro.information-security'],
  uses: uses('hash-function', 'collision', 'bit', 'bitwise-ops', 'brute-force', 'string', 'function', 'database'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.fips180, R.pyHashlib], en: [R.fips180, R.pyHashlib] },
  sections: [
    text('hook',
      'Сайт библиотеки Брегенца-на-Лете проверяет пароли читателей. Если хранить сами пароли, то любой, кто получит копию базы данных, войдёт под любым читателем, а заодно узнает пароли, которые люди повторяют на других сайтах.',
      'The website of the Bregenz-on-Lethe library checks the readers’ passwords. If the passwords themselves are stored, anyone who gets a copy of the database can log in as any reader and also learns the passwords people reuse on other sites.',
      'hook'),
    text('hash',
      'Поэтому хранят хеш пароля. Хеш-функции из модуля 11 для этого не годятся: по ним легко подобрать вход с нужным результатом. **Криптографическая хеш-функция** устроена так, что по результату практически невозможно подобрать вход или найти два входа с одинаковым результатом. Самая распространённая из них, SHA-256, превращает любой текст в 256 битов. Модель ниже показывает биты хеша пароля и то, что с ними происходит, когда пароль немного меняется.',
      'That is why a hash of the password is stored. The hash functions of module 11 do not suit this: with them it is easy to find an input with a given result. A **cryptographic hash function** is built so that it is practically impossible to find an input from the result or to find two inputs with the same result. The most widespread of them, SHA-256, turns any text into 256 bits. The model below shows the bits of a password’s hash and what happens to them when the password changes slightly.',
      'look'),
    { id: 'avalanche', kind: 'explainer', step: 'look', explainer: 'csintro.avalanche' },
    text('count-intro',
      'Проверьте лавину сами: напишите функцию, которая считает, в скольких битах отличаются два хеша, и сравните хеши двух почти одинаковых паролей.',
      'Check the avalanche yourself: write a function that counts how many bits two hashes differ in, and compare the hashes of two nearly identical passwords.',
      'practice'),
    code('bit-diff', BIT_DIFF, { step: 'practice' }),
    text('salt',
      'Одного хеша мало. Многие выбирают одинаковые пароли, и злоумышленник может заранее посчитать хеши миллиона популярных паролей, а потом искать их в украденной базе данных. Поэтому к каждому паролю добавляют соль: случайную строку, свою у каждого читателя, которая хранится рядом с хешем открыто. Хешируется соль вместе с паролем, и заранее посчитанная таблица становится бесполезной, ведь для каждой соли её пришлось бы считать заново.',
      'One hash is not enough. Many people choose the same passwords, and an attacker can compute the hashes of a million popular passwords in advance and then look for them in a stolen database. That is why a salt is added to every password: a random string, different for each reader, stored openly next to the hash. The salt is hashed together with the password, and a precomputed table becomes useless, because it would have to be computed anew for every salt.',
      'practice'),
    code('hash-password', HASH_PASSWORD, { step: 'practice' }),
    text('security',
      'Хранение паролей — одна из задач **информационной безопасности**, то есть защиты данных от того, чтобы их прочитали, изменили или сделали недоступными те, кому это не разрешено. Хеш помогает и со вторым: опубликовав хеш файла, автор позволяет любому проверить, что скачанная копия не изменена. Но хеш нельзя обратить, поэтому спрятать текст так, чтобы адресат смог его прочитать, он не помогает. Для этого нужны шифры, о которых следующий урок.',
      'Storing passwords is one of the tasks of **information security**, that is, protecting data from being read, changed or made unavailable by those who are not allowed to. A hash also helps with the second of these: by publishing the hash of a file, its author lets anyone check that a downloaded copy has not been changed. But a hash cannot be reversed, so it does not help to hide a text so that the recipient can read it. That needs ciphers, the subject of the next lesson.',
      'explain'),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
