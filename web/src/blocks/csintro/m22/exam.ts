// The exam of module 22 (csintro.exam.m22): a query to the library database
// (critical, 30), reading a Caesar ciphertext without the key (critical,
// 20), hashes and salt (20), key exchange and public keys (20), and
// hmac.compare_digest or secrets.token_hex from the documentation (beyond,
// 10), plus an "explain" question on storing passwords. Every task has
// alternatives, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTask, mcq, options, predict } from '../shared';
import { codeEditor, m22Tab, sqlEditor } from './exam-widget';
import type { SqlTask } from './sql-core';
import { EXAM_COMPARE, EXAM_DECRYPT, EXAM_SALT, EXAM_SQL_A, EXAM_SQL_B, EXAM_WORDS, HASH_REF } from './tasks';

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m22.e-hash-a', bi('Пароли «лета2026» и «лета2027» отличаются одной цифрой. Сколько битов из 256 отличается у их хешей SHA-256?', 'The passwords “lethe2026” and “lethe2027” differ in one digit. How many of the 256 bits differ between their SHA-256 hashes?'),
    options(
      [bi('около 128', 'about 128'), bi('Лавинный эффект: малое изменение входа меняет около половины битов хеша.', 'The avalanche effect: a small change of the input changes about half the bits of the hash.')],
      [bi('один или несколько последних', 'one or a few of the last ones'), bi('Так ведёт себя слабый хеш вроде суммы кодов, а не SHA-256.', 'That is how a weak hash like the sum of codes behaves, not SHA-256.')],
      [bi('все 256', 'all 256'), bi('Если бы менялись все биты, второй хеш получался бы из первого простым переворотом, и связь входов была бы видна.', 'If all bits changed, the second hash would be the first one flipped, and the link between the inputs would be visible.')],
    ), { concepts: ['csintro.cryptographic-hash'] }),
  predict('csintro.exam.m22.e-hash-b', bi('Что напечатает программа?', 'What will the program print?'),
    `${HASH_REF}\nprint(hash_password('lethe', 'a1') == hash_password('lethe', 'b2'), check_password(hash_password('lethe', 'a1'), 'lethe'))\n`,
    {
      options: options(
        ['False True', bi('С разными солями записи одного пароля различаются, а проверка берёт соль из записи и потому проходит.', 'With different salts the records of one password differ, and the check takes the salt from the record and so passes.')],
        ['True True', bi('Соль хешируется вместе с паролем, поэтому разные соли дают разные хеши.', 'The salt is hashed together with the password, so different salts give different hashes.')],
        ['False False', bi('`check_password` достаёт из записи ту же соль `a1`, с которой запись была сделана.', '`check_password` takes from the record the same salt `a1` it was made with.')],
      ),
      concepts: ['csintro.cryptographic-hash'],
    }),
  predict('csintro.exam.m22.e-pk-a', bi('Обмен из модели «Смешивание красок» с общими числами 5 и 23 и секретами 4 и 3. Что напечатает программа?', 'The exchange of the model “Mixing paints” with the common numbers 5 and 23 and the secrets 4 and 3. What will the program print?'),
    'g, p = 5, 23\na, b = 4, 3\nA = pow(g, a, p)\nB = pow(g, b, p)\nprint(A, B, pow(B, a, p), pow(A, b, p))\n',
    {
      options: options(
        ['4 10 18 18', bi('5⁴ = 625 даёт остаток 4, 5³ = 125 даёт остаток 10, и обе стороны получают одно и то же число 18.', '5⁴ = 625 leaves the remainder 4, 5³ = 125 leaves the remainder 10, and both sides get the same number 18.')],
        ['4 10 18 8', bi('Обе стороны всегда получают одно число: в нём те же два секрета.', 'Both sides always get the same number: it holds the same two secrets.')],
        ['625 125 18 18', bi('`pow(g, a, p)` берёт остаток от деления на 23.', '`pow(g, a, p)` takes the remainder of division by 23.')],
      ),
      concepts: ['csintro.public-key'],
    }),
  mcq('csintro.exam.m22.e-pk-b', bi('Читатель хочет отправить библиотеке письмо, которое никто не прочитает по дороге. Каким ключом ему шифровать?', 'A reader wants to send the library a letter that nobody can read on the way. Which key should they encrypt with?'),
    options(
      [bi('открытым ключом библиотеки', 'the library’s public key'), bi('Его знают все, а расшифровать письмо сможет только библиотека своим закрытым ключом.', 'Everyone knows it, and only the library can decrypt the letter with its private key.')],
      [bi('закрытым ключом библиотеки', 'the library’s private key'), bi('Закрытый ключ есть только у библиотеки; у читателя его нет.', 'Only the library has its private key; the reader does not.')],
      [bi('своим открытым ключом', 'their own public key'), bi('Тогда расшифровать письмо сможет только сам читатель, а не библиотека.', 'Then only the reader, not the library, could decrypt the letter.')],
    ), { concepts: ['csintro.public-key'] }),
];

const quizTask = (id: string, pool: string, weight: number): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)! });

const sqlTask = (s: SqlTask, o: { weight: number; critical?: boolean; pool: string }): ExamTask => ({
  id: s.id, weight: o.weight, pool: o.pool, ...(o.critical ? { critical: true } : {}), kind: 'real',
  real: {
    prompt: s.prompt,
    concepts: ['csintro.sql-select', 'csintro.query'],
    goals: [{ id: 'pass', on: s.id, label: bi(`Запрос в редакторе «${s.title.ru}» проходит проверку`, `The query in the editor “${s.title.en}” passes the check`), check: { when: `sql.passed has '${s.id}'` } }],
  },
});

export const EXAM_M22: Exam = {
  id: 'csintro.exam.m22',
  block: 'csintro',
  title: bi('Экзамен модуля 22', 'Module 22 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы получить нужные строки из базы данных библиотеки, прочитать шифровку Цезаря без ключа, объяснить, как работают хеши с солью и обмен ключами, и предсказать результат таких программ. Одно задание потребует прочитать справку Python, которой в уроках не было.',
    'The exam checks whether you can get the needed rows from the library database, read a Caesar ciphertext without the key, explain how salted hashes and key exchange work, and predict the result of such programs. One task will require reading Python documentation that the lessons did not cover.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: m22Tab({
    [EXAM_SQL_A.id]: sqlEditor(EXAM_SQL_A),
    [EXAM_SQL_B.id]: sqlEditor(EXAM_SQL_B),
    ...Object.fromEntries([EXAM_DECRYPT, EXAM_WORDS, EXAM_COMPARE, EXAM_SALT].map((x) => [x.id, codeEditor(x)])),
  }),
  tasks: [
    sqlTask(EXAM_SQL_A, { weight: 30, critical: true, pool: 'sql' }),
    sqlTask(EXAM_SQL_B, { weight: 30, critical: true, pool: 'sql' }),
    examTask(EXAM_DECRYPT, { weight: 20, critical: true, pool: 'crack', prompt: EXAM_DECRYPT.prompt, concepts: ['csintro.symmetric-cipher'] }),
    examTask(EXAM_WORDS, { weight: 20, critical: true, pool: 'crack', prompt: EXAM_WORDS.prompt, concepts: ['csintro.symmetric-cipher', 'csintro.brute-force'] }),
    quizTask('csintro.exam.m22.e-hash-a', 'hash', 20),
    quizTask('csintro.exam.m22.e-hash-b', 'hash', 20),
    quizTask('csintro.exam.m22.e-pk-a', 'pk', 20),
    quizTask('csintro.exam.m22.e-pk-b', 'pk', 20),
    examTask(EXAM_COMPARE, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_COMPARE.prompt, solutionTokens: ['hmac.compare_digest'] }),
    examTask(EXAM_SALT, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_SALT.prompt, solutionTokens: ['secrets.token_hex'] }),
  ],
  explain: [
    {
      id: 'csintro.m22.x-passwords',
      prompt: bi('Почему сайт хранит не пароли, а хеши SHA-256 с солью, и как он тогда проверяет пароль при входе?', 'Why does a website store salted SHA-256 hashes instead of passwords, and how does it then check a password at login?'),
      keyPoints: [
        bi('Если базу данных украдут, сами пароли не попадут к злоумышленнику: криптографический хеш нельзя обратить.', 'If the database is stolen, the passwords themselves do not reach the attacker: a cryptographic hash cannot be reversed.'),
        bi('Соль — случайная строка, своя у каждой записи; она хранится открыто рядом с хешем.', 'A salt is a random string, different for each record; it is stored openly next to the hash.'),
        bi('Из-за соли одинаковые пароли дают разные записи, а заранее посчитанные таблицы хешей популярных паролей бесполезны.', 'Because of the salt, identical passwords give different records, and precomputed tables of hashes of popular passwords are useless.'),
        bi('При входе сайт берёт соль из записи, хеширует её вместе с введённым паролем и сравнивает результат с сохранённым хешем.', 'At login the site takes the salt from the record, hashes it together with the entered password and compares the result with the stored hash.'),
      ],
    },
  ],
};
