// Lesson 22.1 «Базы данных» (csintro.databases): why a program with lists
// and files stops being enough when many people read and change the same
// data, the library of Bregenz-on-Lethe as three tables, SELECT with WHERE,
// ORDER BY, GROUP BY and JOIN written in the widget csintro.sql (a real
// Postgres in the tab), the database index for the plus tier, and Codd's
// relational model of 1970.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { history, mcq, more, options, quiz, text } from '../shared';
import { R } from './refs';
import { SQL_COUNT, SQL_JOIN, SQL_ORDER, SQL_WHERE } from './tasks';
import { uses } from './uses';

const sql = (id: string, task: unknown, step: 'practice' | 'try' = 'practice') => ({ id, kind: 'widget' as const, step, widget: 'csintro.sql', props: { task } });

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m22.q1-order', bi('Запрос `SELECT title FROM books WHERE year > 1950` вчера вернул книги в одном порядке, а сегодня в другом. Что это значит?', 'The query `SELECT title FROM books WHERE year > 1950` returned the books in one order yesterday and in another today. What does this mean?'),
    options(
      [bi('Ничего страшного: без ORDER BY база данных может отдавать строки в любом порядке', 'Nothing bad: without ORDER BY a database may return the rows in any order'), bi('Если порядок нужен, его задают в запросе через ORDER BY; иначе база данных отдаёт строки так, как ей удобнее.', 'If the order matters, it is set in the query with ORDER BY; otherwise the database returns the rows as it finds convenient.')],
      [bi('База данных повреждена', 'The database is damaged'), bi('Строки те же, изменился только порядок, а его запрос не задавал.', 'The rows are the same; only the order changed, and the query did not set it.')],
      [bi('Кто-то изменил годы издания', 'Someone changed the years of publication'), bi('Тогда изменился бы набор строк, а не только их порядок.', 'Then the set of rows would change, not just their order.')],
    ), { concepts: ['csintro.sql-select'] }),
  mcq('csintro.m22.q1-join', bi('Запрос соединяет `loans` с `readers` условием `readers.id = loans.book_id`. Что будет в ответе?', 'A query joins `loans` with `readers` by the condition `readers.id = loans.book_id`. What will the answer contain?'),
    options(
      [bi('Читатели, чей номер случайно совпал с номером книги, то есть неверные пары', 'Readers whose number happens to match the number of the book, that is, wrong pairs'), bi('Читателя выдачи хранит столбец `reader_id`; номер книги к номеру читателя отношения не имеет, и запрос выполнится без ошибки, но с неверным ответом.', 'The loan’s reader is stored in the column `reader_id`; the book’s number has nothing to do with the reader’s, and the query runs without an error but gives a wrong answer.')],
      [bi('Ошибка: столбцы называются по-разному', 'An error: the columns have different names'), bi('Сравнивать можно любые столбцы одного типа, поэтому база данных ошибки не заметит.', 'Any columns of the same type may be compared, so the database will not notice the mistake.')],
      [bi('Правильные пары «книга — читатель»', 'The correct “book — reader” pairs'), bi('Для правильных пар нужно условие `readers.id = loans.reader_id`.', 'Correct pairs need the condition `readers.id = loans.reader_id`.')],
    ), { concepts: ['csintro.query', 'csintro.table-relation'] }),
];

export const L1: Lesson = {
  id: 'csintro.databases',
  block: 'csintro',
  title: bi('Базы данных', 'Databases'),
  summary: bi(
    'Когда одни и те же данные читают и меняют многие люди сразу, их хранят в базе данных. Вы зададите вопросы базе данных библиотеки Брегенца-на-Лете на языке SQL: выберете книги по условию, упорядочите их, посчитаете книги каждого автора и соедините три таблицы, чтобы узнать, кто какую книгу сейчас читает.',
    'When the same data is read and changed by many people at once, it is kept in a database. You will ask questions of the database of the Bregenz-on-Lethe library in SQL: select books by a condition, order them, count each author’s books and join three tables to find out who is reading which book now.'),
  introduces: ['csintro.database', 'csintro.table-relation', 'csintro.query', 'csintro.sql-select', 'csintro.index-db'],
  uses: uses('list', 'dictionary', 'file-io', 'binary-search', 'tree', 'key-value'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.codd1970, R.ibmRelational, R.postgres, R.pglite], en: [R.codd1970, R.ibmRelational, R.postgres, R.pglite] },
  sections: [
    text('hook',
      'Библиотека Брегенца-на-Лете долго вела учёт в списках и словарях одной программы на Python, которая хранила их в файле. Потом читателей стало больше, книги начали выдавать в трёх залах сразу, и однажды две выдачи записались одна поверх другой: одну и ту же книгу выдали двоим. Нужно хранилище, которое само следит за порядком.',
      'The Bregenz-on-Lethe library kept its records for a long time in the lists and dictionaries of one Python program, which saved them in a file. Then there were more readers, books began to be lent in three halls at once, and one day two loans were written one over the other: the same book was lent to two people. A store is needed that keeps order by itself.',
      'hook'),
    text('db',
      '**База данных** — это такое хранилище вместе с программой, которая его обслуживает: она отвечает на вопросы, сохраняет изменения многих людей сразу и не даёт им противоречить друг другу. Данные в ней лежат в таблицах. **Таблица базы данных** — это набор строк с одинаковыми столбцами: у библиотеки есть таблицы `readers` (читатели), `books` (книги) и `loans` (выдачи).\n\nВопрос к базе данных называют **запросом** и пишут на языке SQL. Запрос **SELECT** перечисляет нужные столбцы, после FROM называет таблицу, а после WHERE ставит условие на строки. Ниже работает настоящая база данных: начальный запрос уже выполнен, и его ответ виден под редактором.',
      'A **database** is such a store together with the program that serves it: it answers questions, saves the changes of many people at once and keeps them from contradicting each other. The data in it lies in tables. A **database table** is a set of rows with the same columns: the library has the tables `readers`, `books` and `loans`.\n\nA question to a database is called a **query** and is written in the language SQL. The query **SELECT** lists the needed columns, names the table after FROM and puts a condition on the rows after WHERE. A real database works below: the starting query has already run, and its answer is shown under the editor.',
      'practice'),
    sql('where', SQL_WHERE),
    text('order-intro',
      'Без ORDER BY база данных отдаёт строки в том порядке, в котором ей удобнее, и завтра порядок может стать другим. Когда порядок важен, его задают: `ORDER BY pages DESC` упорядочивает по числу страниц от большего к меньшему, а `LIMIT 3` оставляет первые три строки.',
      'Without ORDER BY a database returns the rows in whatever order is convenient for it, and tomorrow the order may be different. When the order matters, it is set: `ORDER BY pages DESC` orders by the number of pages from largest to smallest, and `LIMIT 3` keeps the first three rows.',
      'practice'),
    sql('order', SQL_ORDER),
    text('count-intro',
      'Запрос может не только выбирать строки, но и считать их. GROUP BY собирает строки с одинаковым значением столбца в группы, а COUNT(*) возвращает для каждой группы число её строк, так же как словарь-счётчик из модуля 8, только без цикла.',
      'A query can not only select rows but also count them. GROUP BY collects rows with the same value of a column into groups, and COUNT(*) returns the number of rows in each group, like the counter dictionary of module 8, only without a loop.',
      'practice'),
    sql('count', SQL_COUNT),
    text('join-intro',
      'В таблице выдач нет ни названий книг, ни имён читателей, только их номера: `book_id` и `reader_id`. Так каждое название хранится в одном месте, и если его исправить, исправление сразу видно во всех выдачах. Чтобы получить названия, таблицы соединяют: `JOIN books ON books.id = loans.book_id` приставляет к каждой выдаче строку книги с тем же номером. Пустое значение, например у ещё не возвращённой книги, проверяют условием `IS NULL`.',
      'The loans table holds neither the titles of books nor the names of readers, only their numbers: `book_id` and `reader_id`. This way each title is stored in one place, and if it is corrected, the correction is seen at once in all loans. To get the titles, the tables are joined: `JOIN books ON books.id = loans.book_id` attaches to each loan the row of the book with the same number. An empty value, such as that of a book not yet returned, is tested with the condition `IS NULL`.',
      'practice'),
    sql('join', SQL_JOIN),
    ...more(text('index',
      'Чтобы найти выдачи одного читателя, база данных может просмотреть всю таблицу выдач. Пока строк одиннадцать, это незаметно, а в городской библиотеке их миллионы. Поэтому для часто проверяемых столбцов строят **индекс базы данных**: дополнительное упорядоченное дерево значений столбца со ссылками на строки. По нему нужная строка находится за число шагов порядка логарифма от числа строк, как при двоичном поиске из модуля 9. Платой служат место на диске и время на обновление индекса при каждой новой записи.',
      'To find the loans of one reader, the database may scan the whole loans table. With eleven rows this goes unnoticed, while a city library has millions of them. That is why a **database index** is built for frequently tested columns: an extra ordered tree of the column’s values with links to the rows. With it the needed row is found in a number of steps of the order of the logarithm of the number of rows, as in the binary search of module 9. The price is disk space and the time to update the index on every new record.',
      'explain', bi('Индексы', 'Indexes'))),
    ...history('history',
      bi('Реляционная модель', 'The relational model'),
      bi('В 1970 году Эдгар Кодд из исследовательской лаборатории IBM в Сан-Хосе предложил хранить данные в таблицах и связывать их по значениям столбцов; язык SQL придумали в IBM Дональд Чемберлин и Рэймонд Бойс.', 'In 1970 Edgar Codd of the IBM research laboratory in San Jose proposed keeping data in tables and linking them by the values of columns; the language SQL was devised at IBM by Donald Chamberlin and Raymond Boyce.'),
      bi(
        'В 1970 году математик Эдгар Кодд, работавший в исследовательской лаборатории IBM в Сан-Хосе, опубликовал в журнале Communications of the ACM статью «Реляционная модель данных для больших общих банков данных». До неё программы находили записи, переходя по ссылкам от одной записи к другой, и меняли эти переходы при каждом изменении устройства хранилища. Кодд предложил хранить данные в таблицах, которые в математике называют отношениями, и связывать их по значениям столбцов, как мы связали выдачи с книгами по номеру. Чтобы проверить идею на практике, в IBM с 1973 года вели проект System R; в его команду входили Дональд Чемберлин и Рэймонд Бойс, которых IBM называет соавторами языка SQL.',
        'In 1970 the mathematician Edgar Codd, who worked at the IBM research laboratory in San Jose, published the paper “A Relational Model of Data for Large Shared Data Banks” in Communications of the ACM. Before it, programs found records by following links from one record to another and changed those paths whenever the layout of the store changed. Codd proposed keeping data in tables, which mathematics calls relations, and linking them by the values of columns, as we linked loans with books by number. To test the idea in practice, IBM ran the System R project from 1973; its team included Donald Chamberlin and Raymond Boyce, whom IBM calls the co-inventors of SQL.')),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
