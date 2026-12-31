// csmath.m06.torus — «Тор остатков» (lesson 6.5). An m × n table; the number
// k stands in the cell (k mod m, k mod n), so a token walks diagonally one
// cell per step and wraps at the edges. When gcd(m, n) = 1 it visits all mn
// cells before it returns to the start — the Chinese remainder theorem made
// visible; with a common divisor some cells stay empty. The break «шаг 2 по
// столбцам» moves the token two columns at a time.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { gcd } from './logic';
import '../csmath.css';

export interface TorusState {
  m: number;
  n: number;
  /** at[r][c] = the step k at which the token visited the cell, or −1. */
  at: number[][];
  k: number;
  visited: number;
  done: boolean;
  double: boolean;
}

function walk(m: number, n: number, double: boolean): [number, number][] {
  const seen = new Set<string>();
  const path: [number, number][] = [];
  for (let k = 0; ; k++) {
    const r = k % m, c = ((double ? 2 : 1) * k) % n, key = `${r},${c}`;
    if (seen.has(key)) break;
    seen.add(key);
    path.push([r, c]);
  }
  return path;
}

export function torusRun(p: Params, broken: Set<string>): Frame<TorusState>[] {
  const m = Math.round(Number(p.m) || 3), n = Math.round(Number(p.n) || 5);
  const double = broken.has('double');
  const path = walk(m, n, double);
  const total = path.length;
  const st = (k: number): TorusState => {
    const at = Array.from({ length: m }, () => new Array<number>(n).fill(-1));
    path.slice(0, k).forEach(([r, c], i) => (at[r][c] = i));
    return { m, n, at, k, visited: k, done: k === total, double };
  };
  const frames: Frame<TorusState>[] = [{ id: 'start', caption: fmt(bi('Таблица {m} × {n}. Число k стоит в клетке (k mod {m}, k mod {n}): строка — остаток от деления на {m}, столбец — на {n}. Фишка начинает с 0 в левом верхнем углу.', 'A {m} × {n} table. The number k stands in the cell (k mod {m}, k mod {n}): the row is its remainder on division by {m}, the column on division by {n}. The token starts with 0 in the top left corner.'), { m: String(m), n: String(n) }), focus: 'grid', state: st(0) }];
  const shown = total <= 16 ? [...Array(total).keys()].map((k) => k + 1) : [1, 2, 3, 4, Math.floor(total / 2), total - 1, total];
  for (const k of shown) {
    const last = k === total;
    frames.push({
      id: `k-${k}`,
      caption: !last
        ? fmt(bi('Шаг {k}: число {k1} даёт остатки {r} и {c}, и фишка в клетке ({r}, {c}).', 'Step {k}: the number {k1} leaves the remainders {r} and {c}, and the token is in the cell ({r}, {c}).'), { k: String(k), k1: String(k - 1), r: String(path[k - 1][0]), c: String(path[k - 1][1]) })
        : double
          ? fmt(bi('Фишка вернулась в начало после {k} {ks} и обошла {k} {kc} из {all}. При шаге 2 по столбцам она попадает только в столбцы, кратные НОД(2, {n}).', 'The token is back at the start after {k} steps and has visited {k} cells of {all}. With a step of 2 columns it reaches only the columns that are multiples of gcd(2, {n}).'), { k: String(k), ks: pluralRu(k, ['шага', 'шагов', 'шагов']), kc: pluralRu(k, ['клетку', 'клетки', 'клеток']), all: String(m * n), n: String(n) })
          : gcd(m, n) === 1
            ? fmt(bi('Фишка вернулась в начало после {k} {ks} и обошла все {k} {kc}. Каждая пара остатков (r, c) встретилась ровно один раз среди чисел от 0 до {k1}: это китайская теорема об остатках.', 'The token is back at the start after {k} steps and has visited all {k} cells. Every pair of remainders (r, c) occurred exactly once among the numbers from 0 to {k1}: this is the Chinese remainder theorem.'), { k: String(k), ks: pluralRu(k, ['шага', 'шагов', 'шагов']), kc: pluralRu(k, ['клетку', 'клетки', 'клеток']), k1: String(k - 1) })
            : fmt(bi('Фишка вернулась в начало уже после {k} {ks} — это НОК({m}, {n}) — и обошла лишь {k} {kc} из {all}. НОД({m}, {n}) = {g}, поэтому у пустых клеток остатки r и c разные при делении на {g}, и такой пары остатков не бывает.', 'The token is back at the start after only {k} steps, which is lcm({m}, {n}), and has visited just {k} cells of {all}. gcd({m}, {n}) = {g}, so the empty cells have r and c that differ on division by {g}, and no number has such a pair of remainders.'), { k: String(k), ks: pluralRu(k, ['шага', 'шагов', 'шагов']), kc: pluralRu(k, ['клетку', 'клетки', 'клеток']), m: String(m), n: String(n), all: String(m * n), g: String(gcd(m, n)) }),
      focus: last ? 'count' : 'token',
      state: st(k),
    });
  }
  return frames;
}

export const torusScene: Scene<TorusState> = {
  id: 'csmath.m06.torus',
  title: bi('Тор остатков', 'The torus of remainders'),
  summary: bi(
    'Таблица m строк на n столбцов. Число k стоит в клетке, где строка — остаток k при делении на m, а столбец — при делении на n; поэтому фишка ходит по диагонали и, дойдя до края, появляется с другой стороны. В посещённых клетках записано число, пустые клетки серые, клетка с фишкой выделена.',
    'A table of m rows and n columns. The number k stands in the cell whose row is the remainder of k on division by m and whose column is the remainder on division by n; so the token walks diagonally and, reaching an edge, reappears on the other side. Visited cells show their number, empty cells are grey, and the token’s cell is highlighted.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('клетка, где побывала фишка', 'a cell the token has visited') },
    { cls: 'sw-warn', text: bi('фишка сейчас', 'the token now') },
    { cls: 'sw-idle', text: bi('пустая клетка', 'an empty cell') },
  ],
  knobs: [
    { id: 'm', label: bi('Строк m', 'Rows m'), kind: 'range', default: 3, min: 2, max: 9, step: 1 },
    { id: 'n', label: bi('Столбцов n', 'Columns n'), kind: 'range', default: 5, min: 2, max: 10, step: 1 },
  ],
  actions: [
    { id: 'coprime', label: bi('3 × 5: общих делителей нет', '3 × 5: no common divisors'), apply: (p) => ({ ...p, m: 3, n: 5 }) },
    { id: 'shared', label: bi('4 × 6: общий делитель 2', '4 × 6: common divisor 2'), apply: (p) => ({ ...p, m: 4, n: 6 }) },
  ],
  breaks: [{ id: 'double', label: bi('Фишка шагает на два столбца вместо одного', 'The token steps two columns instead of one') }],
  breakTitle: bi('Сломайте ход фишки', 'Break the token’s move'),
  asks: [
    {
      id: 'shared',
      prompt: bi('Таблица 4 × 6, в ней 24 клетки. Сколько из них обойдёт фишка, прежде чем вернётся в начало?', 'A 4 × 6 table has 24 cells. How many of them will the token visit before it returns to the start?'),
      options: [{ id: '24', text: bi('Все 24', 'All 24') }, { id: '12', text: bi('12', '12') }, { id: '6', text: bi('6', '6') }],
      trigger: (c, _p, broken) => c.kind === 'action' && c.id === 'shared' && !broken?.has('double'),
      resolve: (f) => String(f[f.length - 1].state.visited),
      why: bi('Фишка возвращается в (0, 0), когда k делится и на 4, и на 6, то есть впервые при k = НОК(4, 6) = 12. Значит, она обойдёт 12 клеток, а клетки, где остатки по 4 и по 6 разной чётности, останутся пустыми.', 'The token returns to (0, 0) when k is divisible by both 4 and 6, that is, first at k = lcm(4, 6) = 12. So it visits 12 cells, and the cells whose remainders by 4 and by 6 have different parity stay empty.'),
    },
  ],
  cards: {
    grid: { title: bi('Таблица остатков', 'The table of remainders'), what: bi('Каждая клетка — пара остатков (r, c). Вопрос китайской теоремы: есть ли число с такой парой остатков?', 'Every cell is a pair of remainders (r, c). The question of the Chinese theorem: is there a number with this pair of remainders?'), who: bi('Ручки «Строк m» и «Столбцов n».', 'The knobs Rows m and Columns n.'), whoLabel: bi('Что управляет', 'What controls it') },
    token: { title: bi('Фишка', 'The token'), what: bi('Число k. Шаг вперёд прибавляет 1 к обоим остаткам, а край таблицы — это переход через m или n.', 'The number k. A step forward adds 1 to both remainders, and an edge of the table is passing m or n.'), who: bi('Кнопки шагов.', 'The step buttons.'), whoLabel: bi('Что управляет', 'What controls it') },
    count: { title: bi('Посещённые клетки', 'Visited cells'), what: bi('Фишка возвращается в начало через НОК(m, n) шагов. Все m·n клеток она обходит, только когда НОК = m·n, то есть НОД(m, n) = 1.', 'The token returns to the start after lcm(m, n) steps. It visits all m·n cells only when lcm = m·n, that is, gcd(m, n) = 1.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'act-shared',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 350 } : { w: 760, h: 380 }),
  run: torusRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    // Narrow: cells grow to fill the width, so a small table is not lost in an empty canvas.
    const c = Math.min(nw ? 62 : 40, Math.floor((nw ? 330 : 420) / s.n), Math.floor((nw ? 260 : 300) / s.m));
    const x0 = 34, y0 = 26;
    const grid = el('grid', torusScene, f.focus === 'grid' ? 'dx-focus' : '');
    for (let j = 0; j < s.n; j++) grid.append(text(x0 + j * c + c / 2, y0 - 8, String(j), 'dx-small dx-mono dx-muted', 0, 'middle'));
    for (let i = 0; i < s.m; i++) grid.append(text(x0 - 10, y0 + i * c + c / 2 + 4, String(i), 'dx-small dx-mono dx-muted', 0, 'end'));
    let cur: [number, number] | null = null;
    for (let i = 0; i < s.m; i++)
      for (let j = 0; j < s.n; j++) {
        const k = s.at[i][j];
        if (k === s.k - 1 && k >= 0) cur = [i, j];
        grid.append(rect(x0 + j * c, y0 + i * c, c - 2, c - 2, k >= 0 ? 'box box-ok' : 'cm-sq-a', 3));
        if (k >= 0) grid.append(text(x0 + j * c + (c - 2) / 2, y0 + i * c + c / 2 + 3, String(k), 'dx-small dx-mono', 0, 'middle'));
      }
    g.append(grid);
    if (cur) g.append(el('token', torusScene, f.focus === 'token' ? 'dx-focus' : '', rect(x0 + cur[1] * c - 2, y0 + cur[0] * c - 2, c + 2, c + 2, 'box box-warn', 5), text(x0 + cur[1] * c + (c - 2) / 2, y0 + cur[0] * c + c / 2 + 3, String(s.k - 1), 'dx-small dx-mono', 0, 'middle')));
    const tx = nw ? 20 : x0 + s.n * c + 40, ty = nw ? y0 + s.m * c + 30 : 60;
    g.append(el('count', torusScene, f.focus === 'count' ? 'dx-focus' : '', text(tx, ty, t(fmt(bi('посещено: {v} из {all}', 'visited: {v} of {all}'), { v: String(s.visited), all: String(s.m * s.n) })), 'dx-big')));
    g.append(text(tx, ty + 28, t(fmt(bi('НОД({m}, {n}) = {g}', 'gcd({m}, {n}) = {g}'), { m: String(s.m), n: String(s.n), g: String(gcd(s.m, s.n)) })), 'dx-small dx-mono'));
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || (c.kind !== 'param' && c.kind !== 'action')) return null;
    return fmt(bi('Таблица {m} × {n}: фишка обходит {v} {vn} из {all}.', 'A {m} × {n} table: the token visits {v} cells of {all}.'), { m: String(s.m), n: String(s.n), v: String(s.visited), vn: pluralRu(s.visited, ['клетку', 'клетки', 'клеток']), all: String(s.m * s.n) });
  },
  done: bi('Сравните таблицы 3 × 5 и 4 × 6. Потом найдите в таблице 3 × 5 клетку (2, 3): число в ней — ответ на систему «остаток 2 при делении на 3 и остаток 3 при делении на 5».', 'Compare the 3 × 5 and 4 × 6 tables. Then find the cell (2, 3) in the 3 × 5 table: the number in it answers the system “remainder 2 on division by 3 and remainder 3 on division by 5”.'),
};
