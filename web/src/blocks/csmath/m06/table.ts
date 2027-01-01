// csmath.m06.table — «Таблица умножения по модулю» (lesson 6.2). The n × n
// table of a·b mod n. A row in which every remainder occurs once is the row
// of an invertible a, and its 1 is marked; the other rows show on the margin
// the common divisor of a and n. For a prime n every row but the zero row is
// invertible. The plan names this model PL (a heat map); the plane engine
// has no heat map, so it is drawn as a scene of cells (build/log-w2-a.md).
// The break «забыли взять остаток» fills the table with plain products, and
// no row has the property any more.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { gcd, inverse } from './logic';
import '../csmath.css';

export interface TableState {
  n: number;
  row: number;
  raw: boolean;
  invertible: number[];
}

export function tableRun(p: Params, broken: Set<string>): Frame<TableState>[] {
  const n = Math.round(Number(p.n) || 12);
  const row = Math.min(Math.max(Math.round(Number(p.row ?? 5)), 0), n - 1);
  const raw = broken.has('raw');
  const invertible = [...Array(n).keys()].filter((a) => gcd(a, n) === 1);
  const inv = inverse(row, n);
  const st: TableState = { n, row, raw, invertible };
  return [
    { id: 'table', caption: fmt(bi('Таблица умножения по модулю {n}: в клетке строки a и столбца b стоит остаток от a·b при делении на {n}. Обратимых строк {k}: {list}.', 'The multiplication table modulo {n}: the cell in row a and column b holds the remainder of a·b divided by {n}. There are {k} invertible rows: {list}.'), { n: String(n), k: String(invertible.length), list: invertible.join(', ') }), focus: 'cells', state: st },
    {
      id: 'row',
      caption: raw
        ? fmt(bi('Без остатка строка {a} — это просто 0, {a}, {a2}, …: числа растут, и единицы в строке нет ни у кого, кроме строки 1. Обратимость видна только тогда, когда произведения сворачиваются по модулю {n}.', 'Without the remainder row {a} is just 0, {a}, {a2}, …: the numbers grow, and no row except row 1 contains a 1. Invertibility shows only when the products wrap modulo {n}.'), { a: String(row), a2: String(2 * row), n: String(n) })
        : inv !== null
          ? fmt(bi('Строка {a}: в ней встречается каждый остаток ровно по разу, в том числе 1 в столбце {i}. Значит, {a}·{i} ≡ 1 (mod {n}), и {i} — обратный к {a}.', 'Row {a}: every remainder occurs in it exactly once, 1 included, in column {i}. So {a}·{i} ≡ 1 (mod {n}), and {i} is the inverse of {a}.'), { a: String(row), i: String(inv), n: String(n) })
          : fmt(bi('Строка {a}: НОД({a}, {n}) = {g}, поэтому все числа в строке кратны {g}, и 1 в ней не встретится. У {a} нет обратного по модулю {n}.', 'Row {a}: gcd({a}, {n}) = {g}, so all numbers in the row are multiples of {g}, and 1 never occurs in it. {a} has no inverse modulo {n}.'), { a: String(row), n: String(n), g: String(gcd(row, n)) }),
      focus: 'row',
      state: st,
    },
  ];
}

export const tableScene: Scene<TableState> = {
  id: 'csmath.m06.table',
  title: bi('Таблица умножения по модулю', 'The multiplication table modulo n'),
  summary: bi(
    'Таблица n × n: в клетке строки a и столбца b стоит остаток от a·b при делении на n. Клетки с единицей зелёные, с нулём — красноватые. Слева у каждой строки её номер: зелёный, если строка обратима, а у необратимых на полях указан общий делитель a и n. Выбранная строка обведена.',
    'An n × n table: the cell in row a and column b holds the remainder of a·b divided by n. Cells with a one are green, and cells with a zero are reddish. On the left each row has its number: green if the row is invertible, while non-invertible rows show the common divisor of a and n in the margin. The chosen row is outlined.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('единица: здесь a·b ≡ 1', 'a one: here a·b ≡ 1') },
    { cls: 'sw-err', text: bi('ноль: здесь a·b ≡ 0', 'a zero: here a·b ≡ 0') },
    { cls: 'sw-idle', text: bi('выбранная строка обведена тёмной рамкой', 'the chosen row is outlined in a dark frame') },
  ],
  knobs: [
    { id: 'n', label: bi('Модуль n', 'Modulus n'), kind: 'range', default: 13, min: 2, max: 17, step: 1 },
    { id: 'row', label: bi('Строка a', 'Row a'), kind: 'range', default: 5, min: 0, max: 16, step: 1 },
  ],
  actions: [
    { id: 'prime', label: bi('Простой модуль: 13', 'A prime modulus: 13'), apply: (p) => ({ ...p, n: 13 }) },
    { id: 'composite', label: bi('Составной модуль: 12', 'A composite modulus: 12'), apply: (p) => ({ ...p, n: 12 }) },
  ],
  breaks: [{ id: 'raw', label: bi('Забыли взять остаток: в клетках простые произведения', 'Forgot the remainder: the cells hold plain products') }],
  breakTitle: bi('Сломайте таблицу', 'Break the table'),
  asks: [
    {
      id: 'twelve',
      prompt: bi('Модуль 12. Сколько строк таблицы, кроме нулевой, содержат единицу?', 'Modulus 12. How many rows of the table, apart from the zero row, contain a one?'),
      options: [{ id: '4', text: bi('Четыре', 'Four') }, { id: '11', text: bi('Одиннадцать', 'Eleven') }, { id: '6', text: bi('Шесть', 'Six') }],
      trigger: (c, _p, broken) => c.kind === 'action' && c.id === 'composite' && !broken?.has('raw'),
      resolve: (f) => String(f[0].state.invertible.length),
      why: bi('Единица есть только в строках 1, 5, 7 и 11 — у чисел без общих делителей с 12. В строке 4, например, только 0, 4 и 8: все кратны НОД(4, 12) = 4.', 'A one appears only in rows 1, 5, 7 and 11, the numbers with no common divisors with 12. Row 4, for example, holds only 0, 4 and 8: all multiples of gcd(4, 12) = 4.'),
    },
  ],
  cards: {
    cells: { title: bi('Клетки таблицы', 'The cells'), what: bi('Остаток a·b при делении на n. Таблица симметрична: a·b = b·a.', 'The remainder of a·b divided by n. The table is symmetric: a·b = b·a.'), who: bi('Ручка «Модуль n».', 'The knob Modulus n.'), whoLabel: bi('Что управляет', 'What controls it') },
    row: { title: bi('Строка a', 'Row a'), what: bi('Все кратные a по модулю n. Если НОД(a, n) = 1, в строке есть каждый остаток и единица в том числе; иначе все числа строки кратны НОД.', 'All multiples of a modulo n. If gcd(a, n) = 1, the row holds every remainder, a one included; otherwise all its numbers are multiples of the gcd.'), who: bi('Ручка «Строка a».', 'The knob Row a.'), whoLabel: bi('Что управляет', 'What controls it') },
  },
  firstTouch: 'act-composite',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 420 } : { w: 760, h: 430 }),
  run: tableRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const avail = nw ? 330 : 380;
    const c = Math.min(28, Math.floor(avail / (s.n + 1)));
    const x0 = nw ? 40 : 60, y0 = 24;
    const cells = el('cells', tableScene, f.focus === 'cells' ? 'dx-focus' : '');
    for (let b = 0; b < s.n; b++) cells.append(text(x0 + b * c + c / 2, y0 - 6, String(b), 'dx-small dx-mono dx-muted', 0, 'middle'));
    for (let a = 0; a < s.n; a++) {
      const okRow = s.invertible.includes(a);
      cells.append(text(x0 - 8, y0 + a * c + c / 2 + 4, String(a), `dx-small dx-mono ${okRow ? '' : 'dx-muted'}`.trim(), 0, 'end'));
      if (!okRow && a > 0 && !nw) cells.append(text(x0 + s.n * c + 8, y0 + a * c + c / 2 + 4, t(bi(`НОД ${gcd(a, s.n)}`, `gcd ${gcd(a, s.n)}`)), 'dx-small dx-muted'));
      for (let b = 0; b < s.n; b++) {
        const val = s.raw ? a * b : (a * b) % s.n;
        const cls = val === 1 ? 'box box-ok' : val === 0 ? 'box box-err' : 'cm-sq-a';
        cells.append(rect(x0 + b * c, y0 + a * c, c - 1, c - 1, cls, 2));
        if (c >= 18) cells.append(text(x0 + b * c + (c - 1) / 2, y0 + a * c + c / 2 + 3, String(val), 'dx-mono dx-small', 0, 'middle'));
      }
    }
    g.append(cells);
    const rx = x0 - 3, ry = y0 + s.row * c - 3, rw = s.n * c + 4, rh = c + 4;
    g.append(el('row', tableScene, f.focus === 'row' ? 'dx-focus' : '', line([rx, ry], [rx + rw, ry], 'wire'), line([rx + rw, ry], [rx + rw, ry + rh], 'wire'), line([rx + rw, ry + rh], [rx, ry + rh], 'wire'), line([rx, ry + rh], [rx, ry], 'wire')));
    const tx = nw ? 20 : x0 + s.n * c + 80, ty = nw ? y0 + s.n * c + 28 : 60;
    g.append(text(tx, ty, t(fmt(bi('обратимых строк: {k} из {n}', 'invertible rows: {k} of {n}'), { k: String(s.invertible.length), n: String(s.n) })), 'dx-big'));
  },
  delta(_p, next, c) {
    const s = next[0]?.state;
    if (!s || (c.kind !== 'param' && c.kind !== 'action')) return null;
    return fmt(bi('Модуль {n}: обратимых строк {k}.', 'Modulus {n}: {k} invertible rows.'), { n: String(s.n), k: String(s.invertible.length) });
  },
  done: bi('Сравните модули 12 и 13: при простом модуле единица есть в каждой строке, кроме нулевой. Потом выберите в модуле 12 строку 4 и найдите на полях её общий делитель с 12.', 'Compare the moduli 12 and 13: with a prime modulus every row but the zero row contains a one. Then choose row 4 in modulus 12 and find its common divisor with 12 in the margin.'),
};
