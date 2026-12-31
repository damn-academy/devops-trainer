// The code and SQL tasks of module 22: queries to the library of
// Bregenz-on-Lethe (checked in the widget csintro.sql by comparing rows with
// a reference query), counting the bits two hashes differ in, salted
// password hashes, the Caesar cipher in both alphabets of the course,
// breaking it by letter frequencies, RSA keys on small primes, and the exam
// variants.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';
import type { SqlTask } from './sql-core';

// ── lesson 22.1: SQL ──

export const SQL_WHERE: SqlTask = {
  id: 'csintro-m22-sql-where',
  title: bi('Старые книги', 'Old books'),
  prompt: bi('Выберите название и год издания книг, изданных раньше 1900 года. Начальный запрос выбирает все книги; добавьте условие WHERE и оставьте в SELECT только два нужных столбца.', 'Select the title and the year of the books published before 1900. The starting query selects all books; add a WHERE condition and keep only the two needed columns in SELECT.'),
  starter: 'SELECT * FROM books;',
  ref: 'SELECT title, year FROM books WHERE year < 1900',
  fail: ['SELECT title, year FROM books WHERE year <= 1902', 'SELECT title FROM books WHERE year < 1900', 'SELECT * FROM books WHERE year < 1900'],
};

export const SQL_ORDER: SqlTask = {
  id: 'csintro-m22-sql-order',
  title: bi('Самые толстые книги', 'The thickest books'),
  prompt: bi('Выберите название и число страниц трёх самых толстых книг, начиная с самой толстой. Порядок здесь важен, поэтому нужен ORDER BY, а LIMIT 3 оставит три первые строки.', 'Select the title and the number of pages of the three thickest books, starting with the thickest. The order matters here, so ORDER BY is needed, and LIMIT 3 keeps the first three rows.'),
  starter: 'SELECT title, pages FROM books ORDER BY pages;',
  ref: 'SELECT title, pages FROM books ORDER BY pages DESC LIMIT 3',
  fail: ['SELECT title, pages FROM books ORDER BY pages LIMIT 3', 'SELECT title, pages FROM books ORDER BY pages DESC'],
};

export const SQL_COUNT: SqlTask = {
  id: 'csintro-m22-sql-count',
  title: bi('Книги каждого автора', 'Each author’s books'),
  prompt: bi('Для каждого автора выведите его имя и число его книг в библиотеке. GROUP BY author собирает строки одного автора в группу, а COUNT(*) считает строки в каждой группе.', 'For each author show the name and the number of their books in the library. GROUP BY author collects the rows of one author into a group, and COUNT(*) counts the rows in each group.'),
  starter: 'SELECT author, title FROM books;',
  ref: 'SELECT author, COUNT(*) FROM books GROUP BY author',
  fail: ['SELECT author FROM books GROUP BY author', 'SELECT COUNT(*) FROM books'],
};

export const SQL_JOIN: SqlTask = {
  id: 'csintro-m22-sql-join',
  title: bi('Кто сейчас читает', 'Who is reading now'),
  prompt: bi('Выведите название каждой книги, которую ещё не вернули, и имя читателя, который её взял. Начальный запрос уже соединяет выдачи с книгами и отбирает невозвращённые; присоедините таким же способом таблицу readers и добавьте её столбец name.', 'Show the title of every book not yet returned and the name of the reader who took it. The starting query already joins the loans with the books and picks the unreturned ones; join the table readers in the same way and add its column name.'),
  starter: 'SELECT books.title\nFROM loans\nJOIN books ON books.id = loans.book_id\nWHERE loans.returned IS NULL;',
  ref: 'SELECT books.title, readers.name FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.reader_id WHERE loans.returned IS NULL',
  fail: ['SELECT books.title, readers.name FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.reader_id', 'SELECT books.title, readers.name FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.book_id WHERE loans.returned IS NULL'],
};

export const EXAM_SQL_A: SqlTask = {
  id: 'csintro-m22-exam-sql-active',
  title: bi('Самые активные читатели', 'The most active readers'),
  prompt: bi('Для каждого читателя, который хоть раз брал книгу, выведите имя и число выдач. Сначала идут те, у кого выдач больше, а при равном числе — по имени в алфавитном порядке.', 'For each reader who has taken a book at least once, show the name and the number of loans. Those with more loans come first, and with an equal number, by name in alphabetical order.'),
  starter: 'SELECT * FROM loans;',
  ref: 'SELECT readers.name, COUNT(*) FROM loans JOIN readers ON readers.id = loans.reader_id GROUP BY readers.name ORDER BY COUNT(*) DESC, readers.name',
  fail: ['SELECT readers.name, COUNT(*) FROM loans JOIN readers ON readers.id = loans.reader_id GROUP BY readers.name ORDER BY COUNT(*) DESC, readers.name DESC', 'SELECT readers.name, COUNT(*) FROM loans JOIN readers ON readers.id = loans.reader_id GROUP BY readers.name ORDER BY readers.name'],
};

export const EXAM_SQL_B: SqlTask = {
  id: 'csintro-m22-exam-sql-december',
  title: bi('Выдачи в декабре', 'Loans in December'),
  prompt: bi('Выведите название книги и имя читателя для каждой выдачи с 1 декабря 2026 года включительно, в том порядке, в котором книги брали. Дату в условии пишут в кавычках: `\'2026-12-01\'`.', 'Show the title of the book and the name of the reader for every loan from 1 December 2026 inclusive, in the order in which the books were taken. A date in a condition is written in quotes: `\'2026-12-01\'`.'),
  starter: 'SELECT * FROM loans;',
  ref: "SELECT books.title, readers.name FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.reader_id WHERE loans.taken >= '2026-12-01' ORDER BY loans.taken",
  fail: ["SELECT books.title, readers.name FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.reader_id WHERE loans.taken > '2026-12-01' ORDER BY loans.taken", "SELECT books.title, readers.name FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.reader_id WHERE loans.taken >= '2026-12-01' ORDER BY loans.taken DESC"],
};

export const PLACE_SQL: SqlTask = {
  id: 'csintro-m22-place-sql',
  title: bi('Книги второй половины века', 'Books of the second half of the century'),
  prompt: bi('Выберите названия книг, изданных после 1950 года, в алфавитном порядке.', 'Select the titles of the books published after 1950, in alphabetical order.'),
  starter: 'SELECT * FROM books;',
  ref: 'SELECT title FROM books WHERE year > 1950 ORDER BY title',
  fail: ['SELECT title FROM books WHERE year > 1950', 'SELECT title FROM books WHERE year > 1950 ORDER BY title DESC'],
};

export const SQL_TASKS: SqlTask[] = [SQL_WHERE, SQL_ORDER, SQL_COUNT, SQL_JOIN, EXAM_SQL_A, EXAM_SQL_B, PLACE_SQL];

// ── lesson 22.2: hashes ──

export const BIT_DIFF_REF = `def bit_diff(a, b):
    return bin(int(a, 16) ^ int(b, 16)).count('1')
`;
const BIT_DIFF_ALT = `def bit_diff(a, b):
    count = 0
    for x, y in zip(a, b):
        count += bin(int(x, 16) ^ int(y, 16)).count('1')
    return count
`;
export const BIT_DIFF: CsTask = {
  id: 'csintro-m22-bit-diff',
  title: bi('Сколько битов изменилось', 'How many bits changed'),
  prompt: bi(
    'Хеш SHA-256 записывают 64 шестнадцатеричными цифрами. Напишите `bit_diff(a, b)`: сколько битов отличается у двух таких записей. `int(a, 16)` превращает запись в число, операция `^` из модуля 2 оставляет единицы там, где биты различаются, а `bin(n).count(\'1\')` считает единицы. Потом запустите программу и проверьте, что у хешей двух почти одинаковых паролей отличается около половины из 256 битов.',
    'A SHA-256 hash is written as 64 hexadecimal digits. Write `bit_diff(a, b)`: how many bits differ between two such strings. `int(a, 16)` turns a string into a number, the operation `^` of module 2 leaves ones where the bits differ, and `bin(n).count(\'1\')` counts the ones. Then run the program and check that the hashes of two nearly identical passwords differ in about half of the 256 bits.'),
  starter: {
    ru: "import hashlib\n\n\ndef bit_diff(a, b):\n    ...\n\n\nh1 = hashlib.sha256('мельник1'.encode()).hexdigest()\nh2 = hashlib.sha256('мельник2'.encode()).hexdigest()\nprint(h1)\nprint(h2)\nprint(bit_diff(h1, h2), 'битов из 256')\n",
    en: "import hashlib\n\n\ndef bit_diff(a, b):\n    ...\n\n\nh1 = hashlib.sha256('miller1'.encode()).hexdigest()\nh2 = hashlib.sha256('miller2'.encode()).hexdigest()\nprint(h1)\nprint(h2)\nprint(bit_diff(h1, h2), 'bits of 256')\n",
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'bit_diff', cases: [{ args: ['0f', '00'], expect: 4 }, { args: ['ff', 'ff'], expect: 0 }, { args: ['a0', '50'], expect: 4 }, { args: ['8000', '0001'], expect: 2 }] },
    { kind: 'property', id: 'random', fn: 'bit_diff', ref: BIT_DIFF_REF, gen: "def gen(rng, i):\n    n = rng.randint(1, 64)\n    return [''.join(rng.choice('0123456789abcdef') for _ in range(n)), ''.join(rng.choice('0123456789abcdef') for _ in range(n))]\n", count: 60 },
  ],
  pass: [BIT_DIFF_REF, BIT_DIFF_ALT],
  fail: ["def bit_diff(a, b):\n    return sum(1 for x, y in zip(a, b) if x != y)\n", "def bit_diff(a, b):\n    return bin(int(a, 16) & int(b, 16)).count('1')\n"],
};

export const HASH_REF = `import hashlib


def hash_password(password, salt):
    digest = hashlib.sha256((salt + password).encode()).hexdigest()
    return salt + '$' + digest


def check_password(stored, password):
    salt, digest = stored.split('$')
    return hash_password(password, salt) == stored
`;
const HASH_STARTER = {
  ru: "import hashlib\n\n\ndef hash_password(password, salt):\n    # хеш SHA-256 от соли, к которой приписан пароль,\n    # и запись «соль$хеш»\n    ...\n\n\ndef check_password(stored, password):\n    # достаньте соль из записи и посчитайте запись заново\n    ...\n\n\nrecord = hash_password('мельник1', 'a1b2')\nprint(record)\nprint(check_password(record, 'мельник1'), check_password(record, 'мельник2'))\n",
  en: "import hashlib\n\n\ndef hash_password(password, salt):\n    # the SHA-256 hash of the salt with the password appended,\n    # and the record “salt$hash”\n    ...\n\n\ndef check_password(stored, password):\n    # take the salt out of the record and compute the record again\n    ...\n\n\nrecord = hash_password('miller1', 'a1b2')\nprint(record)\nprint(check_password(record, 'miller1'), check_password(record, 'miller2'))\n",
};
export const HASH_PASSWORD: CsTask = {
  id: 'csintro-m22-hash-password',
  title: bi('Пароли с солью', 'Salted passwords'),
  prompt: bi(
    'Напишите `hash_password(password, salt)`: она возвращает строку `соль$хеш`, где хеш — шестнадцатеричная запись SHA-256 от соли, к которой приписан пароль, `hashlib.sha256((salt + password).encode()).hexdigest()`. Затем напишите `check_password(stored, password)`: она достаёт соль из сохранённой записи, считает запись для введённого пароля с той же солью и сравнивает.',
    'Write `hash_password(password, salt)`: it returns the string `salt$hash`, where the hash is the hexadecimal SHA-256 of the salt with the password appended, `hashlib.sha256((salt + password).encode()).hexdigest()`. Then write `check_password(stored, password)`: it takes the salt out of the stored record, computes the record for the entered password with the same salt and compares.'),
  starter: HASH_STARTER,
  tests: [
    { kind: 'values', id: 'hash', fn: 'hash_password', cases: [
      { args: ['abc', ''], expect: '$ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' },
      { args: ['bc', 'a'], expect: 'a$ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' },
      { args: ['pass', 'x9'], expect: 'x9$91d3355eceedb1481de66a65d90832b98ee806e775f77e0b66579470ab763057' },
    ] },
    { kind: 'values', id: 'check', fn: 'check_password', cases: [
      { args: ['a$ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'bc'], expect: true },
      { args: ['a$ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'bd'], expect: false },
      { args: ['b$ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'bc'], expect: false },
    ] },
  ],
  pass: [HASH_REF, HASH_REF.replace("    salt, digest = stored.split('$')\n    return hash_password(password, salt) == stored", "    salt = stored[:stored.index('$')]\n    digest = stored[stored.index('$') + 1:]\n    return hashlib.sha256((salt + password).encode()).hexdigest() == digest")],
  fail: [
    HASH_REF.replace('(salt + password)', '(password + salt)'),
    HASH_REF.replace('(salt + password).encode()', 'password.encode()'),
    HASH_REF.replace("    return hash_password(password, salt) == stored", "    return digest == hashlib.sha256(password.encode()).hexdigest()"),
  ],
};

// ── lesson 22.3: ciphers ──

export const CAESAR_REF = `LATIN = 'abcdefghijklmnopqrstuvwxyz'
CYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'


def shift_letter(ch, shift):
    for alphabet in (LATIN, CYRILLIC):
        low = ch.lower()
        if low in alphabet:
            new = alphabet[(alphabet.index(low) + shift) % len(alphabet)]
            return new if ch == low else new.upper()
    return ch


def caesar(text, shift):
    return ''.join(shift_letter(ch, shift) for ch in text)
`;
const CAESAR_STARTER = {
  ru: "LATIN = 'abcdefghijklmnopqrstuvwxyz'\nCYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'\n\n\ndef shift_letter(ch, shift):\n    # 1. найдите алфавит, в котором есть ch.lower()\n    # 2. сдвиньте букву на shift мест с переходом через конец алфавита (% len)\n    # 3. верните заглавную букву, если ch была заглавной\n    # 4. символ не из алфавитов верните без изменений\n    ...\n\n\ndef caesar(text, shift):\n    return ''.join(shift_letter(ch, shift) for ch in text)\n\n\nprint(caesar('Яблоко, Zebra!', 3))\n",
  en: "LATIN = 'abcdefghijklmnopqrstuvwxyz'\nCYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'\n\n\ndef shift_letter(ch, shift):\n    # 1. find the alphabet that contains ch.lower()\n    # 2. move the letter shift places, wrapping past the end of the alphabet (% len)\n    # 3. return a capital letter if ch was a capital\n    # 4. return a character from neither alphabet unchanged\n    ...\n\n\ndef caesar(text, shift):\n    return ''.join(shift_letter(ch, shift) for ch in text)\n\n\nprint(caesar('Zebra, Яблоко!', 3))\n",
};
export const CAESAR: CsTask = {
  id: 'csintro-m22-caesar',
  title: bi('Шифр Цезаря', 'The Caesar cipher'),
  prompt: bi(
    'Допишите `shift_letter(ch, shift)`, и `caesar(text, shift)` заработает: каждая буква латинского или русского алфавита сдвигается на `shift` мест вперёд, за последней буквой снова идёт первая, заглавные остаются заглавными, а пробелы, цифры и знаки препинания не меняются. Отрицательный сдвиг расшифровывает: `caesar(caesar(t, 3), -3) == t`.',
    'Finish `shift_letter(ch, shift)`, and `caesar(text, shift)` will work: each letter of the Latin or the Russian alphabet moves `shift` places forward, the first letter comes again after the last, capitals stay capitals, and spaces, digits and punctuation do not change. A negative shift decrypts: `caesar(caesar(t, 3), -3) == t`.'),
  starter: CAESAR_STARTER,
  tests: [
    { kind: 'values', id: 'example', fn: 'caesar', cases: [
      { args: ['abc', 1], expect: 'bcd' }, { args: ['xyz', 3], expect: 'abc' }, { args: ['Hello, World!', 3], expect: 'Khoor, Zruog!' },
      { args: ['ёж', 1], expect: 'жз' }, { args: ['Яблоко', 1], expect: 'Авмплп' }, { args: ['дом 12', -1], expect: 'гнл 12' },
    ] },
    { kind: 'property', id: 'random', fn: 'caesar', ref: CAESAR_REF, gen: "def gen(rng, i):\n    chars = 'abcxyzABCXYZабвёжяАБЁЯ ,.!1'\n    return [''.join(rng.choice(chars) for _ in range(rng.randint(0, 20))), rng.randint(-40, 40)]\n", count: 60 },
  ],
  pass: [CAESAR_REF],
  fail: [
    CAESAR_REF.replace("CYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'", "CYRILLIC = 'абвгдежзийклмнопрстуфхцчшщъыьэюя'"),
    CAESAR_REF.replace('return new if ch == low else new.upper()', 'return new'),
    CAESAR_REF.replace(' % len(alphabet)]', ' % 26]'),
  ],
};

export const CRACK_REF = `LATIN = 'abcdefghijklmnopqrstuvwxyz'
CYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'


def crack(cipher, common):
    counts = {}
    for ch in cipher.lower():
        if ch in LATIN or ch in CYRILLIC:
            counts[ch] = counts.get(ch, 0) + 1
    top = max(counts, key=counts.get)
    alphabet = LATIN if top in LATIN else CYRILLIC
    return (alphabet.index(top) - alphabet.index(common)) % len(alphabet)
`;
export const TEXTS = {
  ru: ['Мельник из Брегенца-на-Лете отвёз на ярмарку мешок муки, а обратно привёз сто золотых монет и новое колесо для мельницы.', 'Осенью паром через Лету ходит только до полудня, потому что после обеда над водой стоит густой холодный туман.', 'Старый часовщик с площади говорит, что городские часы опаздывают ровно настолько, насколько опаздывает весь город.'],
  en: ['The miller of Bregenz-on-Lethe took a sack of flour to the fair and brought back three gold coins and a new wheel for the mill.', 'Every evening the ferry over the Lethe leaves the eastern bank when the bell of the cathedral strikes seven.', 'The greengrocer keeps the freshest cheese and the sweetest berries hidden under the tree behind the market.'],
};
/** The texts above encrypted with these shifts; the model test re-encrypts and compares. */
export const CRACK_SHIFTS = { ru: [3, 17, 30], en: [3, 11, 24] };
export const CIPHERS: { ru: string[]; en: string[] } = { ru: ['Пзоярлн лк Дузёзрщг-рг-Озхз схеик рг вупгунц пзысн пцнл, г сдугхрс тулеик фхс ксосхюш псрзх л рсесз нсозфс жов пзоярлщю.', 'Явхюмо арбяэ зхбхш Ьхгд ёяфщг гяьмыя фя аяьдфюп, аягяэд згя аявьх ясхфр юрф тяфяъ вгящг удвгяъ ёяьяфюлъ гдэрю.', 'Опэншж фэоляцёз о милцэбё алялнёп, фпл алнлбозёв фэош лмэебшяэып нлякл кэоплищзл, кэозлищзл лмэебшяэвп явощ алнлб.'], en: ['Wkh ploohu ri Euhjhqc-rq-Ohwkh wrrn d vdfn ri iorxu wr wkh idlu dqg eurxjkw edfn wkuhh jrog frlqv dqg d qhz zkhho iru wkh ploo.', 'Pgpcj pgpytyr esp qpccj zgpc esp Wpesp wplgpd esp pldepcy mlyv hspy esp mpww zq esp nlespoclw dectvpd dpgpy.', 'Rfc epcclepmacp iccnq rfc dpcqfcqr afccqc ylb rfc quccrcqr zcppgcq fgbbcl slbcp rfc rpcc zcfglb rfc kypicr.'] };

export const CRACK: CsTask = {
  id: 'csintro-m22-crack',
  title: bi('Взлом по частотам', 'Breaking by frequencies'),
  prompt: bi(
    'Напишите `crack(cipher, common)`: она находит сдвиг шифра Цезаря, не зная ключа. В русском тексте чаще всего встречается буква «о», в английском — «e», и эту букву передают в `common`. Посчитайте в шифровке буквы (без учёта регистра, только буквы алфавитов), найдите самую частую и верните, на сколько мест она сдвинута относительно `common` в своём алфавите.',
    'Write `crack(cipher, common)`: it finds the shift of a Caesar cipher without knowing the key. In English text the most frequent letter is “e”, in Russian it is «о», and that letter is passed as `common`. Count the letters of the ciphertext (ignoring case, only letters of the alphabets), find the most frequent one and return how many places it is shifted from `common` in its alphabet.'),
  starter: {
    ru: "LATIN = 'abcdefghijklmnopqrstuvwxyz'\nCYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'\n\n\ndef crack(cipher, common):\n    counts = {}\n    # посчитайте буквы в словаре counts\n    ...\n    top = max(counts, key=counts.get)   # самая частая буква\n    # верните её сдвиг относительно common в её алфавите\n    ...\n\n\nprint(crack('Пзоярлн лк Дузёзрщг-рг-Озхз схеик рг вупгунц пзысн пцнл, г сдугхрс тулеик фхс ксосхюш псрзх л рсесз нсозфс жов пзоярлщю.', 'о'))\n",
    en: "LATIN = 'abcdefghijklmnopqrstuvwxyz'\nCYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'\n\n\ndef crack(cipher, common):\n    counts = {}\n    # count the letters in the dictionary counts\n    ...\n    top = max(counts, key=counts.get)   # the most frequent letter\n    # return its shift from common in its alphabet\n    ...\n\n\nprint(crack('Wkh ploohu ri Euhjhqc-rq-Ohwkh wrrn d vdfn ri iorxu wr wkh idlu dqg eurxjkw edfn wkuhh jrog frlqv dqg d qhz zkhho iru wkh ploo.', 'e'))\n",
  },
  tests: [{ kind: 'values', id: 'texts', fn: 'crack', cases: [
    { args: ['Пзоярлн лк Дузёзрщг-рг-Озхз схеик рг вупгунц пзысн пцнл, г сдугхрс тулеик фхс ксосхюш псрзх л рсесз нсозфс жов пзоярлщю.', 'о'], expect: 3 }, { args: ['Wkh ploohu ri Euhjhqc-rq-Ohwkh wrrn d vdfn ri iorxu wr wkh idlu dqg eurxjkw edfn wkuhh jrog frlqv dqg d qhz zkhho iru wkh ploo.', 'e'], expect: 3 },
    { args: ['Явхюмо арбяэ зхбхш Ьхгд ёяфщг гяьмыя фя аяьдфюп, аягяэд згя аявьх ясхфр юрф тяфяъ вгящг удвгяъ ёяьяфюлъ гдэрю.', 'о'], expect: 17, hidden: true }, { args: ['Pgpcj pgpytyr esp qpccj zgpc esp Wpesp wplgpd esp pldepcy mlyv hspy esp mpww zq esp nlespoclw dectvpd dpgpy.', 'e'], expect: 11, hidden: true },
    { args: ['Опэншж фэоляцёз о милцэбё алялнёп, фпл алнлбозёв фэош лмэебшяэып нлякл кэоплищзл, кэозлищзл лмэебшяэвп явощ алнлб.', 'о'], expect: 30, hidden: true }, { args: ['Rfc epcclepmacp iccnq rfc dpcqfcqr afccqc ylb rfc quccrcqr zcppgcq fgbbcl slbcp rfc rpcc zcfglb rfc kypicr.', 'e'], expect: 24, hidden: true },
  ] }],
  pass: [CRACK_REF],
  fail: [CRACK_REF.replace('% len(alphabet)', '% 26'), CRACK_REF.replace('(alphabet.index(top) - alphabet.index(common))', '(alphabet.index(common) - alphabet.index(top))'), CRACK_REF.replace('for ch in cipher.lower():', 'for ch in cipher:')],
};

export const RSA_REF = `def rsa_keys(p, q, e):
    n = p * q
    phi = (p - 1) * (q - 1)
    d = pow(e, -1, phi)
    return (n, d)
`;
export const RSA: CsTask = {
  id: 'csintro-m22-rsa',
  title: bi('Ключи RSA', 'RSA keys'),
  prompt: bi(
    'Напишите `rsa_keys(p, q, e)` для простых чисел `p`, `q` и открытого показателя `e`: она возвращает пару `(n, d)`, где `n = p * q`, а `d` — закрытый показатель, такой что `e * d` даёт остаток 1 при делении на `(p - 1) * (q - 1)`. Такое `d` в Python вычисляет `pow(e, -1, phi)`. Потом запустите программу: она зашифрует число открытым ключом и расшифрует закрытым.',
    'Write `rsa_keys(p, q, e)` for the primes `p`, `q` and the public exponent `e`: it returns the pair `(n, d)`, where `n = p * q` and `d` is the private exponent such that `e * d` leaves the remainder 1 when divided by `(p - 1) * (q - 1)`. In Python such a `d` is computed by `pow(e, -1, phi)`. Then run the program: it encrypts a number with the public key and decrypts it with the private one.'),
  starter: {
    ru: "def rsa_keys(p, q, e):\n    ...\n\n\nn, d = rsa_keys(61, 53, 17)\nprint('открытый ключ:', (n, 17), 'закрытый показатель:', d)\nsecret = pow(1871, 17, n)        # шифрует любой, кто знает открытый ключ\nprint('шифровка:', secret)\nprint('расшифровка:', pow(secret, d, n))   # расшифровать может только владелец d\n",
    en: "def rsa_keys(p, q, e):\n    ...\n\n\nn, d = rsa_keys(61, 53, 17)\nprint('public key:', (n, 17), 'private exponent:', d)\nsecret = pow(1871, 17, n)        # anyone who knows the public key encrypts\nprint('ciphertext:', secret)\nprint('decrypted:', pow(secret, d, n))   # only the owner of d can decrypt\n",
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'rsa_keys', cases: [{ args: [61, 53, 17], expect: { $tuple: [3233, 2753] } }, { args: [11, 13, 7], expect: { $tuple: [143, 103] } }] },
    { kind: 'property', id: 'random', fn: 'rsa_keys', ref: RSA_REF, gen: "def gen(rng, i):\n    primes = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71]\n    p, q = rng.sample(primes, 2)\n    phi = (p - 1) * (q - 1)\n    e = rng.choice([x for x in (3, 5, 7, 11, 13, 17, 19, 23) if phi % x != 0])\n    return [p, q, e]\n", count: 40 },
  ],
  pass: [RSA_REF, "def rsa_keys(p, q, e):\n    phi = (p - 1) * (q - 1)\n    d = 1\n    while (e * d) % phi != 1:\n        d += 1\n    return (p * q, d)\n"],
  fail: ["def rsa_keys(p, q, e):\n    n = p * q\n    d = pow(e, -1, n - 1)\n    return (n, d)\n", "def rsa_keys(p, q, e):\n    n = p * q\n    phi = (p - 1) * (q - 1)\n    return (n, pow(e, -1, n))\n"],
};

// ── exam ──

export const DECRYPT_REF = CRACK_REF + `

def shift_letter(ch, shift):
    for alphabet in (LATIN, CYRILLIC):
        low = ch.lower()
        if low in alphabet:
            new = alphabet[(alphabet.index(low) + shift) % len(alphabet)]
            return new if ch == low else new.upper()
    return ch


def decrypt(cipher, common):
    shift = crack(cipher, common)
    return ''.join(shift_letter(ch, -shift) for ch in cipher)
`;
export const EXAM_DECRYPT: CsTask = {
  id: 'csintro-m22-exam-decrypt',
  title: bi('Прочитать перехваченное письмо', 'Read an intercepted letter'),
  prompt: bi(
    'Напишите `decrypt(cipher, common)`: она расшифровывает текст, зашифрованный шифром Цезаря с неизвестным сдвигом, и возвращает исходный текст. Сдвиг находят по самой частой букве, которая в исходном тексте была буквой `common`; регистр и знаки препинания сохраняются. Функция `shift_letter` уже написана.',
    'Write `decrypt(cipher, common)`: it decrypts a text encrypted by a Caesar cipher with an unknown shift and returns the original text. The shift is found from the most frequent letter, which was the letter `common` in the original text; case and punctuation are kept. The function `shift_letter` is already written.'),
  starter: "LATIN = 'abcdefghijklmnopqrstuvwxyz'\nCYRILLIC = 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'\n\n\ndef shift_letter(ch, shift):\n    for alphabet in (LATIN, CYRILLIC):\n        low = ch.lower()\n        if low in alphabet:\n            new = alphabet[(alphabet.index(low) + shift) % len(alphabet)]\n            return new if ch == low else new.upper()\n    return ch\n\n\ndef decrypt(cipher, common):\n    ...\n",
  tests: [{ kind: 'values', id: 'texts', fn: 'decrypt', cases: [
    { args: ['Явхюмо арбяэ зхбхш Ьхгд ёяфщг гяьмыя фя аяьдфюп, аягяэд згя аявьх ясхфр юрф тяфяъ вгящг удвгяъ ёяьяфюлъ гдэрю.', 'о'], expect: 'Осенью паром через Лету ходит только до полудня, потому что после обеда над водой стоит густой холодный туман.' }, { args: ['Pgpcj pgpytyr esp qpccj zgpc esp Wpesp wplgpd esp pldepcy mlyv hspy esp mpww zq esp nlespoclw dectvpd dpgpy.', 'e'], expect: 'Every evening the ferry over the Lethe leaves the eastern bank when the bell of the cathedral strikes seven.' },
    { args: ['Опэншж фэоляцёз о милцэбё алялнёп, фпл алнлбозёв фэош лмэебшяэып нлякл кэоплищзл, кэозлищзл лмэебшяэвп явощ алнлб.', 'о'], expect: 'Старый часовщик с площади говорит, что городские часы опаздывают ровно настолько, насколько опаздывает весь город.', hidden: true }, { args: ['Rfc epcclepmacp iccnq rfc dpcqfcqr afccqc ylb rfc quccrcqr zcppgcq fgbbcl slbcp rfc rpcc zcfglb rfc kypicr.', 'e'], expect: 'The greengrocer keeps the freshest cheese and the sweetest berries hidden under the tree behind the market.', hidden: true },
  ] }],
  pass: [DECRYPT_REF],
  fail: [DECRYPT_REF.replace('shift_letter(ch, -shift)', 'shift_letter(ch, shift)'), DECRYPT_REF.replace('for ch in cipher.lower():', 'for ch in cipher:')],
};

export const WORDS_REF = `def shift_text(text, shift, alphabet):
    out = ''
    for ch in text:
        if ch in alphabet:
            out += alphabet[(alphabet.index(ch) + shift) % len(alphabet)]
        else:
            out += ch
    return out


def crack_by_words(cipher, words, alphabet):
    best, best_hits = 0, -1
    for shift in range(len(alphabet)):
        plain = shift_text(cipher, -shift, alphabet)
        hits = sum(1 for w in plain.split() if w in words)
        if hits > best_hits:
            best, best_hits = shift, hits
    return best
`;
export const EXAM_WORDS: CsTask = {
  id: 'csintro-m22-exam-words',
  title: bi('Перебор ключей по словарю', 'Trying keys with a dictionary'),
  prompt: bi(
    'Короткую шифровку частоты букв не выдают, поэтому сдвиг ищут перебором. Напишите `crack_by_words(cipher, words, alphabet)`: шифровка состоит из строчных букв `alphabet` и пробелов; для каждого сдвига от 0 до `len(alphabet) - 1` расшифруйте её функцией `shift_text` со сдвигом `-shift`, посчитайте, сколько слов расшифровки есть в множестве `words`, и верните сдвиг с наибольшим числом таких слов (при равенстве — меньший сдвиг).',
    'A short ciphertext does not give away its letter frequencies, so the shift is found by trying. Write `crack_by_words(cipher, words, alphabet)`: the ciphertext consists of lowercase letters of `alphabet` and spaces; for each shift from 0 to `len(alphabet) - 1` decrypt it with the function `shift_text` and the shift `-shift`, count how many words of the result are in the set `words`, and return the shift with the most such words (on a tie, the smaller shift).'),
  starter: "def shift_text(text, shift, alphabet):\n    out = ''\n    for ch in text:\n        if ch in alphabet:\n            out += alphabet[(alphabet.index(ch) + shift) % len(alphabet)]\n        else:\n            out += ch\n    return out\n\n\ndef crack_by_words(cipher, words, alphabet):\n    ...\n",
  tests: [
    { kind: 'values', id: 'example', fn: 'crack_by_words', cases: [
      { args: ['wkh ihuub', ['the', 'ferry', 'mill'], 'abcdefghijklmnopqrstuvwxyz'], expect: 3 },
      { args: ['ыуъкьчщ', ['мельник', 'мост'], 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'], expect: 15 },
    ] },
    { kind: 'property', id: 'random', fn: 'crack_by_words', ref: WORDS_REF, gen: "def gen(rng, i):\n    alphabet = rng.choice(['abcdefghijklmnopqrstuvwxyz', 'абвгдеёжзийклмнопрстуфхцчшщъыьэюя'])\n    vocab = [''.join(rng.choice(alphabet) for _ in range(rng.randint(2, 6))) for _ in range(8)]\n    plain = ' '.join(rng.choice(vocab) for _ in range(rng.randint(1, 5)))\n    s = rng.randrange(len(alphabet))\n    cipher = ''.join(alphabet[(alphabet.index(c) + s) % len(alphabet)] if c in alphabet else c for c in plain)\n    return [cipher, vocab[:5], alphabet]\n", count: 50 },
  ],
  pass: [WORDS_REF],
  fail: [WORDS_REF.replace('if hits > best_hits:', 'if hits >= best_hits:'), WORDS_REF.replace('for shift in range(len(alphabet)):', 'for shift in range(26):')],
};

export const COMPARE_REF = `import hashlib
import hmac


def check_password(stored, password):
    salt, digest = stored.split('$')
    candidate = hashlib.sha256((salt + password).encode()).hexdigest()
    return hmac.compare_digest(candidate, digest)
`;
export const EXAM_COMPARE: CsTask = {
  id: 'csintro-m22-exam-compare',
  title: bi('Сравнение без утечки времени', 'A comparison that leaks no timing'),
  prompt: bi(
    'Обычное сравнение строк `==` останавливается на первом несовпадающем символе, и по времени ответа можно узнать, сколько символов совпало. Прочитайте в справке Python описание `hmac.compare_digest`, которого в уроках не было, и перепишите `check_password(stored, password)` из урока для записей `соль$хеш` так, чтобы хеши сравнивала эта функция.',
    'An ordinary string comparison `==` stops at the first mismatching character, and the response time can reveal how many characters matched. Read the description of `hmac.compare_digest` in the Python documentation; the lessons did not cover it. Rewrite `check_password(stored, password)` from the lesson for `salt$hash` records so that this function compares the hashes.'),
  starter: "import hashlib\nimport hmac\n\n\ndef check_password(stored, password):\n    ...\n",
  tests: [
    { kind: 'structure', id: 'compare', rules: [{ rule: { call: 'compare_digest' }, say: bi('Хеши должна сравнивать функция `hmac.compare_digest`.', 'The hashes must be compared by the function `hmac.compare_digest`.') }] },
    { kind: 'values', id: 'check', fn: 'check_password', cases: [
      { args: ['a$ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'bc'], expect: true },
      { args: ['a$ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'bd'], expect: false },
      { args: ['$ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'abc'], expect: true },
    ] },
  ],
  pass: [COMPARE_REF],
  fail: [COMPARE_REF.replace('return hmac.compare_digest(candidate, digest)', 'return candidate == digest'), COMPARE_REF.replace('(salt + password)', '(password)')],
};

const SALT_CHECK = "def check(args, got, expected):\n    import hashlib\n    if not isinstance(got, str) or got.count('$') != 1:\n        return False\n    salt, digest = got.split('$')\n    if len(salt) != 16 or any(c not in '0123456789abcdef' for c in salt):\n        return False\n    return digest == hashlib.sha256((salt + args[0]).encode()).hexdigest()\n";
export const SALT_REF = `import hashlib
import secrets


def new_record(password):
    salt = secrets.token_hex(8)
    return salt + '$' + hashlib.sha256((salt + password).encode()).hexdigest()
`;
export const EXAM_SALT: CsTask = {
  id: 'csintro-m22-exam-salt',
  title: bi('Случайная соль', 'A random salt'),
  prompt: bi(
    'Соль должна быть случайной и своей у каждого пароля, а модуль `random` для этого не годится: его числа можно предсказать. Прочитайте в справке Python описание `secrets.token_hex`, которого в уроках не было, и напишите `new_record(password)`: она берёт соль из 8 случайных байтов, то есть из 16 шестнадцатеричных цифр, и возвращает запись `соль$хеш`, как в уроке.',
    'A salt must be random and different for every password, and the module `random` does not suit this: its numbers can be predicted. Read the description of `secrets.token_hex` in the Python documentation; the lessons did not cover it. Write `new_record(password)`: it takes a salt of 8 random bytes, that is, of 16 hexadecimal digits, and returns the record `salt$hash`, as in the lesson.'),
  starter: "import hashlib\nimport secrets\n\n\ndef new_record(password):\n    ...\n",
  tests: [
    { kind: 'structure', id: 'secrets', rules: [{ rule: { call: 'token_hex' }, say: bi('Соль должна давать функция `secrets.token_hex`.', 'The salt must come from the function `secrets.token_hex`.') }] },
    { kind: 'values', id: 'record', fn: 'new_record', compare: { checker: SALT_CHECK }, cases: [{ args: ['abc'], expect: null }, { args: ['мельник1'], expect: null }, { args: [''], expect: null }] },
  ],
  pass: [SALT_REF],
  fail: [SALT_REF.replace('secrets.token_hex(8)', 'secrets.token_hex(16)'), SALT_REF.replace("return salt + '$' + hashlib.sha256((salt + password).encode()).hexdigest()", "x = secrets.token_hex(8)\n    return salt + '$' + hashlib.sha256((x + password).encode()).hexdigest()")],
};

export const PLACE_CAESAR = CAESAR;

export const EXAM_TASKS: CsTask[] = [EXAM_DECRYPT, EXAM_WORDS, EXAM_COMPARE, EXAM_SALT];
export const M22_TASK_LIST: CsTask[] = [BIT_DIFF, HASH_PASSWORD, CAESAR, CRACK, RSA, ...EXAM_TASKS];
