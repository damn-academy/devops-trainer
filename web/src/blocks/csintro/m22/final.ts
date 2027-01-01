// The final lesson of module 22 (csintro.m22.final): a quiz of five items on
// the whole module, and the placement items of the module (the key one is a
// query to the library database, solved in the SQL widget).

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeWidget, predict, quiz, text } from '../shared';
import { R } from './refs';
import { PLACE_SQL } from './tasks';
import { uses } from './uses';

export const CHECK_BUG: BugfindItem = {
  id: 'csintro.m22.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Записи паролей хранятся как `соль$хеш`, где хеш посчитан от соли вместе с паролем. Эта проверка отвергает даже верные пароли. В какой строке ошибка?', 'Password records are stored as `salt$hash`, where the hash is computed from the salt together with the password. This check rejects even correct passwords. Which line has the bug?'),
  code: "import hashlib\n\n\ndef check_password(stored, password):\n    salt, digest = stored.split('$')\n    candidate = hashlib.sha256(password.encode()).hexdigest()\n    return candidate == digest\n",
  bug: [6],
  why: {
    6: bi('Хеш нужно считать от соли вместе с паролем, `(salt + password).encode()`, так же как при сохранении записи; без соли получается другой хеш.', 'The hash must be computed from the salt together with the password, `(salt + password).encode()`, just as when the record was saved; without the salt the hash is different.'),
    5: bi('Эта строка верна: она делит запись на соль и хеш.', 'This line is correct: it splits the record into the salt and the hash.'),
    7: bi('Эта строка верна при верном хеше: она сравнивает посчитанный хеш с сохранённым.', 'This line is correct given the right hash: it compares the computed hash with the stored one.'),
  },
  concepts: ['csintro.cryptographic-hash'],
};

export const FINAL_QUIZ: QuizItem[] = [
  CHECK_BUG,
  predict('csintro.m22.qf-caesar', bi('Что напечатает программа? Функция `caesar` — из урока о шифрах.', 'What will the program print? The function `caesar` is from the lesson on ciphers.'),
    "LATIN = 'abcdefghijklmnopqrstuvwxyz'\n\n\ndef caesar(text, shift):\n    out = ''\n    for ch in text:\n        if ch in LATIN:\n            out += LATIN[(LATIN.index(ch) + shift) % 26]\n        else:\n            out += ch\n    return out\n\n\nprint(caesar('zoo 7', 2), caesar(caesar('mill', 5), -5))\n",
    {
      options: options(
        ['bqq 7 mill', bi('«z» со сдвигом 2 переходит через конец алфавита в «b», цифра и пробел не меняются, а сдвиг на −5 отменяет сдвиг на 5.', '“z” with the shift 2 wraps past the end of the alphabet to “b”, the digit and the space do not change, and the shift −5 undoes the shift 5.')],
        ['|qq 7 mill', bi('Остаток `% 26` возвращает индекс в алфавит, поэтому после «z» снова идёт «a».', 'The remainder `% 26` brings the index back into the alphabet, so “a” comes again after “z”.')],
        ['bqq 9 mill', bi('Цифр нет в `LATIN`, поэтому они остаются как есть.', 'Digits are not in `LATIN`, so they stay as they are.')],
      ),
      concepts: ['csintro.symmetric-cipher'],
    }),
  {
    id: 'csintro.m22.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте задачу библиотеки со средством, которое её решает.', 'Match each task of the library with the tool that solves it.'),
    pairs: [
      { id: 'a', left: bi('Найти всех, кто не вернул книги', 'Find everyone who has not returned their books'), right: bi('запрос к базе данных', 'a database query'), why: bi('SELECT с JOIN и условием `returned IS NULL` отвечает на этот вопрос.', 'SELECT with JOIN and the condition `returned IS NULL` answers this question.') },
      { id: 'b', left: bi('Хранить пароли читателей', 'Store the readers’ passwords'), right: bi('хеш с солью', 'a salted hash'), why: bi('Пароль не нужно восстанавливать, достаточно проверить.', 'A password never needs to be recovered, only checked.') },
      { id: 'c', left: bi('Получить письмо от незнакомого автора так, чтобы его никто не прочитал по дороге', 'Receive a letter from an unknown author so that nobody reads it on the way'), right: bi('шифрование с открытым ключом', 'public-key cryptography'), why: bi('Автор шифрует открытым ключом библиотеки, а расшифровать может только она.', 'The author encrypts with the library’s public key, and only the library can decrypt.') },
      { id: 'd', left: bi('Убедиться, что скачанный каталог не испорчен', 'Make sure a downloaded catalogue is not damaged'), right: bi('сравнение хеша файла с опубликованным', 'comparing the file’s hash with the published one'), why: bi('Любое изменение файла меняет примерно половину битов хеша.', 'Any change of the file changes about half the bits of the hash.') },
    ],
    concepts: ['csintro.query', 'csintro.cryptographic-hash', 'csintro.public-key'],
  } as QuizItem,
  mcq('csintro.m22.qf-mitm', bi('Анна и Бруно договорились о ключе обменом из модели «Смешивание красок», но Ева подменила смеси посреди площади. Что могло бы её остановить?', 'Anna and Bruno agreed on a key with the exchange of the model “Mixing paints”, but Eva swapped the mixtures in the middle of the square. What could have stopped her?'),
    options(
      [bi('Проверка, что смесь пришла от собеседника, например по его электронной подписи', 'A check that the mixture came from the other person, for example by their digital signature'), bi('Ева не может подписать свою смесь закрытым ключом Бруно, и подмена обнаружится.', 'Eva cannot sign her mixture with Bruno’s private key, and the swap is detected.')],
      [bi('Более длинный модуль', 'A longer modulus'), bi('Длинный модуль мешает Еве, которая только слушает, но не мешает подменять смеси.', 'A long modulus hinders an Eva who only listens, but not one who swaps the mixtures.')],
      [bi('Хранить секретные числа в базе данных', 'Store the secret numbers in a database'), bi('Секретные числа Ева и так не знает; она подменила то, что проходило через площадь.', 'Eva does not know the secret numbers anyway; she swapped what passed across the square.')],
    ), { concepts: ['csintro.public-key'] }),
  mcq('csintro.m22.qf-order', bi('Отчёт должен перечислять выдачи от новых к старым. Чего не хватает запросу `SELECT * FROM loans`?', 'A report must list the loans from newest to oldest. What does the query `SELECT * FROM loans` lack?'),
    options(
      [bi('ORDER BY taken DESC', 'ORDER BY taken DESC'), bi('Без ORDER BY порядок строк не определён; DESC упорядочивает от больших дат к меньшим.', 'Without ORDER BY the order of rows is undefined; DESC orders from later dates to earlier ones.')],
      [bi('WHERE taken DESC', 'WHERE taken DESC'), bi('WHERE отбирает строки по условию, а не упорядочивает их.', 'WHERE selects rows by a condition; it does not order them.')],
      [bi('Ничего: строки и так хранятся по порядку', 'Nothing: the rows are stored in order anyway'), bi('Порядок хранения не гарантирует порядок ответа.', 'The order of storage does not guarantee the order of the answer.')],
    ), { concepts: ['csintro.sql-select'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  mcq('csintro.m22.pl-q-hash', bi('Почему пароли хранят в виде хеша, а не шифруют?', 'Why are passwords stored as hashes rather than encrypted?'),
    options(
      [bi('Пароль никогда не нужно восстанавливать, а хеш нельзя обратить даже тому, кто украл базу данных', 'A password never needs to be recovered, and a hash cannot be reversed even by someone who stole the database'), bi('Зашифрованный пароль расшифрует любой, кто получит ключ вместе с базой данных.', 'An encrypted password can be decrypted by anyone who gets the key along with the database.')],
      [bi('Хеш короче пароля', 'A hash is shorter than a password'), bi('Хеш SHA-256 обычно длиннее пароля: 64 цифры.', 'A SHA-256 hash is usually longer than a password: 64 digits.')],
      [bi('Шифровать пароли запрещено', 'Encrypting passwords is forbidden'), bi('Дело не в запрете, а в том, что хеш нельзя обратить.', 'It is not about a ban but about a hash being irreversible.')],
    ), { concepts: ['csintro.cryptographic-hash'] }),
  mcq('csintro.m22.pl-q-public', bi('Что можно сделать, зная только открытый ключ RSA?', 'What can be done knowing only an RSA public key?'),
    options(
      [bi('Зашифровать сообщение владельцу ключа', 'Encrypt a message to the key’s owner'), bi('Расшифровать его сможет только владелец закрытого ключа.', 'Only the owner of the private key can decrypt it.')],
      [bi('Расшифровать сообщения владельцу ключа', 'Decrypt messages to the key’s owner'), bi('Для этого нужен закрытый ключ.', 'That needs the private key.')],
      [bi('Подписать сообщение от имени владельца', 'Sign a message on the owner’s behalf'), bi('Подписывают закрытым ключом, а открытым подпись только проверяют.', 'Signing uses the private key; the public key only verifies the signature.')],
    ), { concepts: ['csintro.public-key'] }),
];

export const M22_PLACEMENT: PlacementTask[] = [
  placeWidget('csintro.m22.pl-sql', 'csintro.sql', { task: PLACE_SQL }, PLACE_SQL.prompt, { level: 'intermediate', key: true, concepts: ['csintro.sql-select', 'csintro.query'] }),
  { id: 'csintro.m22.pl-hash', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.cryptographic-hash'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m22.pl-public', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.public-key'], item: PLACEMENT_QUIZ[1] },
];

export const FINAL: Lesson = {
  id: 'csintro.m22.final',
  block: 'csintro',
  title: bi('Итог модуля 22', 'Module 22 summary'),
  summary: bi('Квиз по всему модулю: найти ошибку в проверке пароля, предсказать вывод шифра Цезаря, подобрать средство к задаче, остановить подмену в обмене ключами и упорядочить ответ запроса.', 'A quiz on the whole module: find the bug in a password check, predict the output of the Caesar cipher, match a tool to a task, stop a swap in the key exchange and order the answer of a query.'),
  introduces: [],
  uses: uses('database', 'table-relation', 'query', 'sql-select', 'cryptographic-hash', 'information-security', 'symmetric-cipher', 'public-key'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.codd1970, R.fips180, R.dh1976, R.rsa1978], en: [R.codd1970, R.fips180, R.dh1976, R.rsa1978] },
  sections: [
    text('recap',
      'В этом модуле данные библиотеки Брегенца-на-Лете переехали в базу данных, и вы задавали ей вопросы на SQL: отбирали строки по условию, упорядочивали, считали группы и соединяли таблицы по номерам. Пароли читателей библиотека хранит как хеши SHA-256 с солью, потому что хеш нельзя обратить, а малое изменение пароля меняет половину битов хеша. Чтобы прятать тексты, нужны шифры: симметричному шифру нужен общий тайный ключ, обмен Диффи — Хеллмана позволяет договориться о нём вслух, а шифрование с открытым ключом позволяет писать тому, с кем вы ни о чём не договаривались.',
      'In this module the data of the Bregenz-on-Lethe library moved into a database, and you asked it questions in SQL: selected rows by a condition, ordered them, counted groups and joined tables by number. The library stores the readers’ passwords as salted SHA-256 hashes, because a hash cannot be reversed and a small change of the password changes half the bits of the hash. To hide texts, ciphers are needed: a symmetric cipher needs a shared secret key, the Diffie–Hellman exchange lets two people agree on it aloud, and public-key cryptography lets you write to someone you have agreed nothing with.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
