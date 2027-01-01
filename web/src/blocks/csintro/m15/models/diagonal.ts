// csintro.diagonal — «Таблица диагонали» (plan, module 15, lesson 15.3).
// Rows are programs P0…P5, columns are inputs 0…5, and a cell says whether
// program i halts on input j (✓) or runs forever (∞). Step by step the
// diagonal cells light up one at a time, each is flipped into the new row
// D, and then D is laid against every row: it differs from row i in column
// i. The last frame concludes that D is not in the table, so no table of
// programs lists every behaviour; with the predictor it could be built, and
// that is the halting argument once more. The knob switches between two
// tables so the learner sees that the trick does not depend on the table.

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import '../../m14/models/m14.css';
import { el, mover, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export interface DS {
  table: boolean[][];
  /** How many diagonal cells are lit and flipped. */
  lit: number;
  /** The row compared with D, or -1. */
  cmp: number;
  done: boolean;
}

const TABLES: Record<string, boolean[][]> = {
  a: [
    [true, false, true, true, false, true],
    [false, false, true, false, true, true],
    [true, true, true, false, false, false],
    [false, true, false, false, true, true],
    [true, true, false, true, true, false],
    [false, false, false, true, false, true],
  ],
  b: [
    [false, true, true, false, true, false],
    [true, true, false, false, true, true],
    [false, false, false, true, true, false],
    [true, false, true, true, false, false],
    [false, true, true, false, false, true],
    [true, true, false, true, true, true],
  ],
};

/** The row that differs from every row of the table on the diagonal (also used by the test). */
export const flipDiagonal = (tb: boolean[][]) => tb.map((r, i) => !r[i]);

const mark = (b: boolean) => (b ? '✓' : '∞');

export function diagonalRun(p: Params): Frame<DS>[] {
  const table = TABLES[String(p.table ?? 'a')] ?? TABLES.a;
  const n = table.length;
  const frames: Frame<DS>[] = [{ id: 'start', focus: 'table', state: { table, lit: 0, cmp: -1, done: false },
    caption: bi('Строка i таблицы описывает программу Pi, а столбец j соответствует входу номер j. В клетке стоит ✓, если программа Pi на входе j останавливается, и ∞, если она работает бесконечно. Допустим, в таблице перечислены все программы.', 'Row i of the table is program Pi, and column j is input number j. A cell holds ✓ if program Pi halts on input j and ∞ if it runs forever. Suppose the table lists all programs.') }];
  for (let i = 0; i < n; i++)
    frames.push({ id: `flip${i}`, focus: 'diag', state: { table, lit: i + 1, cmp: -1, done: false },
      caption: fmt(bi('В клетке диагонали на пересечении строки {i} и столбца {i} стоит {a}. Поэтому в новую строку D на место {i} записываем обратный знак {b}.', 'The diagonal cell in row {i}, column {i}: {a}. Into place {i} of the new row D we write the opposite: {b}.'), { i, a: mark(table[i][i]), b: mark(!table[i][i]) }) });
  for (let i = 0; i < n; i++)
    frames.push({ id: `cmp${i}`, focus: 'row-d', state: { table, lit: n, cmp: i, done: false },
      caption: fmt(bi('Сравним D со строкой P{i}: в столбце {i} у P{i} стоит {a}, а у D стоит {b}. Значит, строка D не совпадает со строкой программы P{i}.', 'Compare D with row P{i}: in column {i}, P{i} has {a}, and D has {b}. So D is not program P{i}.'), { i, a: mark(table[i][i]), b: mark(!table[i][i]) }) });
  frames.push({ id: 'end', focus: 'row-d', state: { table, lit: n, cmp: -1, done: true },
    caption: bi('Строка D отличается от каждой строки таблицы хотя бы в одной клетке, а именно на диагонали, поэтому её нет в таблице, хотя таблица будто бы перечисляла все программы. Если бы предсказатель существовал, программу с поведением D можно было бы написать, и противоречие показывает, что предсказателя нет.', 'D differs from every row in at least one cell, on the diagonal, so it is not in the table, although the table supposedly listed all programs. If the predictor existed, a program behaving like D could be written, and the contradiction shows that there is no predictor.') });
  return frames;
}

export const diagonalScene: Scene<DS> = {
  id: 'csintro.diagonal',
  title: bi('Таблица диагонали', 'The diagonal table'),
  summary: bi('Строки таблицы соответствуют программам, столбцы соответствуют входам, а в клетках отмечено, остановится ли программа на этом входе. Проведя диагональ и заменив каждую её клетку на обратную, получаем строку, которой нет в таблице.', 'Rows are programs, columns are inputs, and the cells say whether a program halts. Drawing the diagonal and replacing each of its cells with the opposite gives a row that is not in the table.'),
  legend: [
    { cls: 'sw-warn', text: bi('клетка диагонали', 'a cell of the diagonal') },
    { cls: 'sw-ok', text: bi('новая строка D', 'the new row D') },
    { cls: 'sw-err', text: bi('клетка, где D расходится со строкой', 'the cell where D differs from a row') },
  ],
  knobs: [{ id: 'table', label: bi('Таблица', 'Table'), kind: 'choice', default: 'a', options: [{ id: 'a', label: bi('первая', 'first') }, { id: 'b', label: bi('вторая', 'second') }] }],
  asks: [{
    id: 'in-table',
    prompt: bi('Строка D построена. Может ли она совпасть с какой-нибудь строкой таблицы?', 'Row D is built. Can it coincide with some row of the table?'),
    options: [{ id: 'no', text: bi('нет, ни с одной', 'no, with none') }, { id: 'maybe', text: bi('с какой-нибудь, если повезёт', 'with some row, if we are lucky') }, { id: 'last', text: bi('только с последней', 'only with the last one') }],
    trigger: (c) => c.kind === 'frame' && c.id === 'cmp0',
    resolve: () => 'no',
    why: bi('Со строкой i строка D расходится в столбце i, потому что так она построена.', 'Row D differs from row i in column i: that is how it was built.'),
  }],
  cards: {
    table: { title: bi('Таблица поведения', 'The table of behaviour'), what: bi('Каждая строка описывает одну программу: на каких входах она останавливается. Если бы все программы можно было перечислить, таблица продолжалась бы бесконечно вниз и вправо.', 'Each row describes one program: on which inputs it halts. If all programs could be listed, the table would go on forever downwards and to the right.'), who: bi('Таблицу меняет ручка «Таблица».', 'The table is changed by the knob “Table”.'), whoLabel: bi('Что меняет', 'What changes it') },
    diag: { title: bi('Диагональ', 'The diagonal'), what: bi('Диагональ составляют клетки, в которых номер строки равен номеру столбца, то есть поведение программы Pi на входе i.', 'The diagonal is made of the cells where the row number equals the column number, that is, the behaviour of program Pi on input i.'), who: bi('Диагональ загорается по одной клетке за шаг.', 'It lights up one cell per step.'), whoLabel: bi('Как меняется', 'How it changes') },
    'row-d': { title: bi('Строка D', 'Row D'), what: bi('Строка D — это диагональ, в которой каждая клетка заменена на обратную. Поэтому D расходится со строкой i в столбце i.', 'Row D is the diagonal with each cell replaced by the opposite. So D differs from row i in column i.'), who: bi('Строка D строится шаг за шагом.', 'It is built step by step.'), whoLabel: bi('Как меняется', 'How it changes') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 340 } : { w: 860, h: 390 }),
  run: (p) => diagonalRun(p),
  draw(g, f, v) {
    const s = f.state;
    const n = s.table.length;
    const c = v.narrow ? 40 : 46;
    const x0 = v.narrow ? 50 : 140, y0 = 30;
    const head = el('table', diagonalScene, '');
    for (let j = 0; j < n; j++) head.append(text(x0 + j * c + c / 2, y0 - 8, String(j), 'dx-small dx-muted', 0, 'middle'));
    for (let i = 0; i < n; i++) {
      head.append(text(x0 - 10, y0 + i * c + c / 2 + 5, `P${i}`, 'dx-mono dx-small', 0, 'end'));
      for (let j = 0; j < n; j++) {
        const onDiag = i === j && i < s.lit;
        const clash = s.cmp === i && j === i;
        head.append(rect(x0 + j * c, y0 + i * c, c - 4, c - 4, clash ? 'box-err' : onDiag ? 'box-warn' : s.cmp === i ? 'box-proc' : 'box', 3));
        head.append(text(x0 + j * c + (c - 4) / 2, y0 + i * c + c / 2 + 3, mark(s.table[i][j]), 'dx-mono', 0, 'middle'));
      }
    }
    g.append(head);
    const yd = y0 + n * c + 14;
    const d = el('row-d', diagonalScene, '', text(x0 - 10, yd + c / 2 + 3, 'D', 'dx-mono dx-small', 0, 'end'));
    const fresh = s.cmp < 0 && !s.done ? s.lit - 1 : -1;
    for (let j = 0; j < n; j++) {
      const shown = j < s.lit;
      if (!shown || j !== fresh) d.append(rect(x0 + j * c, yd, c - 4, c - 4, shown ? (s.cmp === j ? 'box-err' : 'box-ok') : 'box-zombie', 3));
      if (shown && j !== fresh) d.append(text(x0 + j * c + (c - 4) / 2, yd + c / 2 + 3, mark(!s.table[j][j]), 'dx-mono', 0, 'middle'));
    }
    // The newly flipped cell flies down from the diagonal into its place in D.
    if (fresh >= 0)
      d.append(mover([x0 + fresh * c, y0 + fresh * c], [x0 + fresh * c, yd], v, rect(0, 0, c - 4, c - 4, 'box-ok', 3), text((c - 4) / 2, c / 2 + 3, mark(!s.table[fresh][fresh]), 'dx-mono', 0, 'middle')));
    g.append(d);
    // On a wide screen, D is laid against the row being compared, cell by cell.
    if (!v.narrow && s.cmp >= 0) {
      const px = x0 + n * c + 40, py = y0 + 40, i = s.cmp;
      const cmp = el('row-d', diagonalScene, '', text(px, py - 14, t(bi(`D рядом со строкой P${i}`, `D next to row P${i}`)), 'dx-small dx-muted'));
      for (const [k, row, name] of [[0, s.table[i], `P${i}`], [1, s.table.map((r, j) => !r[j]), 'D']] as const) {
        cmp.append(text(px + 20, py + k * c + c / 2 + 3, name, 'dx-mono dx-small', 0, 'end'));
        row.forEach((b, j) => {
          cmp.append(rect(px + 28 + j * c, py + k * c, c - 4, c - 4, j === i ? 'box-err' : k ? 'box-ok' : 'box', 3));
          cmp.append(text(px + 28 + j * c + (c - 4) / 2, py + k * c + c / 2 + 3, mark(b), 'dx-mono', 0, 'middle'));
        });
      }
      cmp.append(text(px, py + 2 * c + 20, t(bi(`Строки расходятся в столбце ${i}.`, `They differ in column ${i}.`)), 'dx-small'));
      g.append(cmp);
    }
    if (s.done && !v.narrow) g.append(text(x0 + n * c + 40, y0 + 60, t(bi('D нет ни в одной строке', 'D is in no row')), 'dx-big'));
  },
  delta: (_a, _n, c) => (c.kind === 'param' ? bi('Таблицу заменили другой, диагональ строится заново, и приём работает так же.', 'The table has been replaced by another, the diagonal is built anew, and the trick works the same way.') : null),
  done: bi('Переключите таблицу и пройдите построение ещё раз: какой бы ни была таблица, строка D в неё не попадает. Этот приём Кантор применил к бесконечным последовательностям, а Тьюринг применил его к программам.', 'Switch the table and go through the construction again: whatever the table, row D does not get into it. Cantor applied this trick to infinite sequences, and Turing applied it to programs.'),
};
