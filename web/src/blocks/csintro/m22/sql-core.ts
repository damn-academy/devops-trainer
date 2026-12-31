// The library of Bregenz-on-Lethe for the SQL practice of lesson 22.1: three
// tables (readers, books, loans), seeded in the language of the page, and
// the check of a learner's query. The check runs the learner's query and the
// reference query on the same database and compares the rows: as a multiset
// when the reference has no ORDER BY, and in order when it has one, because
// without ORDER BY a database may return rows in any order. Column names are
// not compared, so `COUNT(*)` and `COUNT(*) AS n` are equally right.

import { bi, type Bi, type Lang } from '../../../core/i18n';

export interface SqlTask {
  id: string;
  title: Bi;
  prompt: Bi;
  /** The query shown in the editor at the start; it runs as soon as the widget opens. */
  starter: string;
  /** The reference query. */
  ref: string;
  /** Wrong queries the course test runs to make sure the check rejects them. */
  fail?: string[];
}

const BOOKS: [number, string, string, string, string, number, number][] = [
  [1, 'Мельник и три сына', 'The Miller and His Three Sons', 'Грета Лойтнер', 'Greta Leitner', 1871, 120],
  [2, 'Мост через Лету', 'The Bridge over the Lethe', 'Йозеф Альбер', 'Josef Alber', 1902, 340],
  [3, 'Ярмарочные сказки', 'Fair Tales', 'Грета Лойтнер', 'Greta Leitner', 1885, 210],
  [4, 'Часовщик с площади', 'The Clockmaker of the Square', 'Марта Винклер', 'Marta Winkler', 1956, 280],
  [5, 'Рыбаки нижней Леты', 'Fishermen of the Lower Lethe', 'Йозеф Альбер', 'Josef Alber', 1913, 190],
  [6, 'Пекарня на углу', 'The Bakery on the Corner', 'Марта Винклер', 'Marta Winkler', 1961, 150],
  [7, 'Зима в горах', 'Winter in the Mountains', 'Лукас Брандт', 'Lukas Brandt', 1998, 410],
  [8, 'Карта старого города', 'The Map of the Old Town', 'Лукас Брандт', 'Lukas Brandt', 2004, 96],
  [9, 'Сто задач зеленщика', 'A Hundred Problems of the Greengrocer', 'Ида Ферер', 'Ida Fehrer', 2011, 230],
  [10, 'Ночной паром', 'The Night Ferry', 'Ида Ферер', 'Ida Fehrer', 2019, 320],
];
const READERS: [number, string, string, number][] = [
  [1, 'Анна', 'Anna', 1990], [2, 'Бруно', 'Bruno', 1975], [3, 'Вера', 'Vera', 2004], [4, 'Густав', 'Gustav', 1958], [5, 'Дора', 'Dora', 1983], [6, 'Эрик', 'Erik', 2001],
];
const LOANS: [number, number, number, string, string | null][] = [
  [1, 1, 1, '2026-09-02', '2026-09-20'], [2, 1, 4, '2026-10-01', null], [3, 2, 2, '2026-09-15', '2026-10-10'], [4, 2, 7, '2026-11-03', null],
  [5, 3, 1, '2026-10-05', '2026-10-19'], [6, 3, 9, '2026-11-20', null], [7, 4, 3, '2026-08-11', '2026-08-30'], [8, 4, 1, '2026-11-25', null],
  [9, 5, 10, '2026-12-01', null], [10, 4, 6, '2026-12-05', '2026-12-20'], [11, 2, 5, '2026-12-10', null],
];

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

/** The SQL that creates and fills the library in the given language. */
export function librarySql(lang: Lang): string {
  const ru = lang === 'ru';
  return [
    'CREATE TABLE readers (id integer PRIMARY KEY, name text NOT NULL, born integer NOT NULL);',
    'CREATE TABLE books (id integer PRIMARY KEY, title text NOT NULL, author text NOT NULL, year integer NOT NULL, pages integer NOT NULL);',
    'CREATE TABLE loans (id integer PRIMARY KEY, reader_id integer NOT NULL REFERENCES readers(id), book_id integer NOT NULL REFERENCES books(id), taken date NOT NULL, returned date);',
    `INSERT INTO readers VALUES ${READERS.map(([id, r, e, b]) => `(${id}, ${q(ru ? r : e)}, ${b})`).join(', ')};`,
    `INSERT INTO books VALUES ${BOOKS.map(([id, tr, te, ar, ae, y, p]) => `(${id}, ${q(ru ? tr : te)}, ${q(ru ? ar : ae)}, ${y}, ${p})`).join(', ')};`,
    `INSERT INTO loans VALUES ${LOANS.map(([id, r, b, tk, rt]) => `(${id}, ${r}, ${b}, ${q(tk)}, ${rt ? q(rt) : 'NULL'})`).join(', ')};`,
  ].join('\n');
}

export const TABLES: { name: string; about: Bi; columns: string[] }[] = [
  { name: 'readers', about: bi('читатели библиотеки', 'the library’s readers'), columns: ['id', 'name', 'born'] },
  { name: 'books', about: bi('книги', 'books'), columns: ['id', 'title', 'author', 'year', 'pages'] },
  { name: 'loans', about: bi('выдачи: кто, какую книгу, когда взял и когда вернул (пусто, если ещё не вернул)', 'loans: who took which book, when, and when it was returned (empty if not yet returned)'), columns: ['id', 'reader_id', 'book_id', 'taken', 'returned'] },
];

export interface Rows { columns: string[]; rows: unknown[][] }

/** A cell as text, so that 3, 3n and '3' compare equal and dates print as in psql. */
export function cell(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  return String(v);
}

export const ordered = (ref: string) => /\border\s+by\b/i.test(ref);

/** null when the learner's rows match the reference rows, otherwise a sentence about the first difference. */
export function compareRows(got: Rows, want: Rows, inOrder: boolean): Bi | null {
  if (got.columns.length !== want.columns.length)
    return bi(`В ответе ${got.columns.length} столбц${got.columns.length === 1 ? '' : got.columns.length < 5 ? 'а' : 'ов'}, а нужно ${want.columns.length}. Проверьте список после SELECT.`, `The answer has ${got.columns.length} column${got.columns.length === 1 ? '' : 's'}, and ${want.columns.length} are needed. Check the list after SELECT.`);
  const g = got.rows.map((r) => r.map(cell).join(' | '));
  const w = want.rows.map((r) => r.map(cell).join(' | '));
  if (g.length !== w.length)
    return bi(`Запрос вернул строк: ${g.length}, а нужно ${w.length}. Проверьте условие WHERE и соединения таблиц.`, `The query returned ${g.length} rows, and ${w.length} are needed. Check the WHERE condition and the joins of the tables.`);
  const gs = [...g].sort(), ws = [...w].sort();
  for (let i = 0; i < ws.length; i++) {
    if (gs[i] !== ws[i]) {
      const missing = ws.find((x) => !gs.includes(x));
      return missing
        ? bi(`В ответе нет нужной строки «${missing}». Проверьте условие и порядок столбцов.`, `The answer lacks the needed row “${missing}”. Check the condition and the order of the columns.`)
        : bi('Строки похожи на нужные, но некоторые повторяются не столько раз, сколько нужно.', 'The rows look like the needed ones, but some repeat a different number of times.');
    }
  }
  if (inOrder && g.some((x, i) => x !== w[i]))
    return bi('Строки те, что нужно, но идут не в том порядке. Проверьте ORDER BY.', 'The rows are the needed ones, but in the wrong order. Check ORDER BY.');
  return null;
}
