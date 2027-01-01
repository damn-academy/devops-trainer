// csintro.sql — the SQL practice of module 22. The widget opens with the
// library of Bregenz-on-Lethe in PGlite (Postgres in WebAssembly, loaded
// only when the widget mounts), the starter query already run and its rows
// shown, so the learner sees a working query before writing one. «Выполнить
// запрос» shows the rows of the learner's query; «Проверить» runs the
// reference query on the same database and compares the rows (sql-core.ts).
// A passing check completes the section and reports the facts
// `sql.passed` (ids of passed tasks) for exams and placement.

import { h } from '../../../core/dom';
import { bi, lang, t, type Bi } from '../../../core/i18n';
import type { Facts, Mounted, WidgetCtx } from '../../../core/types';
import { pgliteOptions } from '../../../engine/cozystack-kw/pglite-options';
import { lazyWidget } from '../../../engine/v86/lazy';
import { cell, compareRows, librarySql, ordered, TABLES, type Rows, type SqlTask } from './sql-core';
import './m22.css';

export interface SqlWidgetProps {
  task: SqlTask;
  /** The machine id of the facts; the task id by default. */
  machine?: string;
}

interface Db { query(sql: string): Promise<{ rows: Record<string, unknown>[]; fields: { name: string }[] }>; exec(sql: string): Promise<unknown>; close(): Promise<void> }

const T = {
  run: bi('Выполнить запрос', 'Run the query'),
  check: bi('Проверить', 'Check'),
  reset: bi('Вернуть начальный запрос', 'Restore the starting query'),
  tables: bi('Таблицы библиотеки:', 'The library’s tables:'),
  rows: bi('Строк в ответе: {n}', 'Rows in the answer: {n}'),
  empty: bi('Запрос выполнен, но строк в ответе нет.', 'The query ran, but the answer has no rows.'),
  first: bi('Это ответ на начальный запрос. Измените запрос по заданию и нажмите «Выполнить запрос», а когда ответ будет похож на нужный, нажмите «Проверить».', 'This is the answer to the starting query. Change the query as the task asks and press “Run the query”, and when the answer looks right, press “Check”.'),
  ok: bi('Верно: ответ совпал с ответом проверочного запроса.', 'Correct: the answer matches the answer of the reference query.'),
  error: bi('База данных не выполнила запрос: {msg}', 'The database did not run the query: {msg}'),
  loading: bi('Открываю базу данных библиотеки…', 'Opening the library database…'),
};

const say = (b: Bi, vars: Record<string, string | number> = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), t(b));

async function openLibrary(): Promise<Db> {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = await PGlite.create(await pgliteOptions());
  await db.exec(librarySql(lang()));
  return db as unknown as Db;
}

export async function runQuery(db: Db, sql: string): Promise<Rows> {
  const r = await db.query(sql);
  return { columns: r.fields.map((f) => f.name), rows: r.rows.map((row) => r.fields.map((f) => row[f.name])) };
}

function table(rows: Rows): HTMLElement {
  if (!rows.rows.length) return h('p.m22-status', {}, t(T.empty));
  return h('table', {},
    h('caption', {}, say(T.rows, { n: rows.rows.length })),
    h('thead', {}, h('tr', {}, ...rows.columns.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, ...rows.rows.slice(0, 50).map((r) => h('tr', {}, ...r.map((v) => h('td', {}, cell(v)))))));
}

export function mountSql(el: HTMLElement, p: SqlWidgetProps, ctx: WidgetCtx): Mounted {
  const task = p.task;
  const machine = p.machine ?? task.id;
  let db: Db | null = null;
  let checks = 0, runs = 0, passed = false;
  const editor = h('textarea.m22-editor', { spellcheck: 'false', 'aria-label': t(bi('Запрос к базе данных', 'The query to the database')), rows: 5 }) as HTMLTextAreaElement;
  editor.value = task.starter;
  const status = h('p.m22-status', { role: 'status', 'aria-live': 'polite' }, t(T.loading));
  const result = h('div.m22-result');
  const btnRun = h('button.btn', { type: 'button', disabled: true, onclick: () => void run() }, t(T.run)) as HTMLButtonElement;
  const btnCheck = h('button.btn.btn-primary', { type: 'button', disabled: true, onclick: () => void check() }, t(T.check)) as HTMLButtonElement;
  const btnReset = h('button.btn.btn-ghost', { type: 'button', onclick: () => { editor.value = task.starter; void run(); } }, t(T.reset));
  el.append(h('div.m22-sql', { 'data-task': task.id },
    h('h4', {}, t(task.title)),
    h('p.m22-prompt', {}, t(task.prompt)),
    h('p.m22-tables', {}, t(T.tables), ' ', ...TABLES.flatMap((tb, i) => [i ? '; ' : '', h('code', {}, `${tb.name}(${tb.columns.join(', ')})`), ` — ${t(tb.about)}`]), '.'),
    editor,
    h('div.m22-row', {}, btnRun, btnCheck, btnReset),
    status,
    result));

  const report = () => {
    const facts: Facts = {
      schema: 'dt.facts/v1', env: { kind: 'code', machine, kernel: 'sql', at: new Date().toISOString() }, user: { name: 'learner', uid: 1000, gid: 1000 },
      cwd: '/', hostname: machine, vars: {}, procs: [], files: {}, term: {},
      sql: { runs, checks, passed: passed ? [task.id] : [] },
    };
    ctx.reportFacts?.({ [machine]: facts });
  };

  async function run(): Promise<Rows | null> {
    if (!db) return null;
    runs++;
    try {
      const rows = await runQuery(db, editor.value);
      result.replaceChildren(table(rows));
      status.className = 'm22-status';
      status.textContent = '';
      return rows;
    } catch (e) {
      result.replaceChildren();
      status.className = 'm22-status is-bad';
      status.textContent = say(T.error, { msg: (e as Error).message });
      return null;
    }
  }

  async function check() {
    if (!db) return;
    checks++;
    const got = await run();
    if (!got) { report(); return; }
    const want = await runQuery(db, task.ref);
    const diff = compareRows(got, want, ordered(task.ref));
    status.className = diff ? 'm22-status is-bad' : 'm22-status is-ok';
    status.textContent = diff ? t(diff) : t(T.ok);
    if (!diff && !passed) {
      passed = true;
      ctx.record({ kind: 'x.csintro.sql.passed', task: task.id } as never);
      ctx.complete();
    }
    report();
  }

  let disposed = false;
  openLibrary().then(async (d) => {
    if (disposed) { void d.close(); return; }
    db = d;
    btnRun.disabled = false;
    btnCheck.disabled = false;
    await run();
    runs = 0;
    status.className = 'm22-status';
    status.textContent = t(T.first);
    ctx.ready?.();
    report();
  }, (e: Error) => { status.className = 'm22-status is-bad'; status.textContent = say(T.error, { msg: e.message }); });

  return {
    dispose() { disposed = true; void db?.close(); },
    describe: () => `SQL task ${task.id}: ${passed ? 'passed' : 'not passed'}\n${editor.value}`,
  };
}

export const sqlWidget = { ...lazyWidget('csintro.sql', async () => (el, props, ctx) => mountSql(el, props as SqlWidgetProps, ctx)), reportsReady: true };
