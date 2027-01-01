// csmath.m03.diagonal — «Диагональ Кантора» (lesson 3.4). A table of endless
// strings of zeros and ones (12 × 12 visible), as if it listed every such
// string. The learner walks down the diagonal and turns each bit over; the
// model shows that the new string differs from row k in place k, so it is
// nowhere in the list. The action «Поставить новую строку в начало списка»
// does not help: the diagonal is built again and gives yet another string.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { antiDiagonal, bitList, firstDifference } from './logic';

export const SIZE = 12;

export interface DS {
  rows: string[];
  /** How many diagonal bits are turned over so far. */
  k: number;
  /** The new string built so far. */
  built: string;
  /** Strings put at the head of the list by the learner. */
  added: number;
  compare: boolean;
}

/** The list the model shows: the learner's added strings first, then the base list. */
export function diagonalRows(p: Params): string[] {
  let rows = bitList(String(p.list ?? 'mixed') === 'counting' ? 'counting' : 'mixed', SIZE);
  const added = Number(p.added ?? 0);
  for (let i = 0; i < added; i++) rows = [antiDiagonal(rows), ...rows].slice(0, SIZE);
  return rows;
}

export function diagonalRun(p: Params): Frame<DS>[] {
  const rows = diagonalRows(p);
  const added = Number(p.added ?? 0);
  const full = antiDiagonal(rows);
  const base: DS = { rows, k: 0, built: '', added, compare: false };
  const frames: Frame<DS>[] = [
    {
      id: 'list',
      caption: added
        ? fmt(bi('В начало списка поставлена строка, которую диагональ построила в прошлый раз (добавлено строк: {n}). Теперь она первая, а все остальные строки сдвинулись на одну вниз. Диагональ придётся строить заново по новому списку.', 'The string the diagonal built last time is now at the head of the list (strings added: {n}). It is first, and all the other rows moved one place down. The diagonal has to be built again from the new list.'), { n: added })
        : bi('Каждая строка таблицы изображает бесконечную последовательность нулей и единиц, и на схеме видны первые 12 разрядов. Допустим, кто-то утверждает, что в этом списке, который продолжается вниз без конца, есть все такие последовательности: строка 1, строка 2, строка 3 и так далее.', 'Each row of the table is an endless sequence of zeros and ones, and the first 12 places are visible. Suppose someone claims that this list, which goes on downwards without end, contains every such sequence: row 1, row 2, row 3 and so on.'),
      focus: 'table',
      state: base,
    },
  ];
  for (let k = 1; k <= SIZE; k++) {
    const bit = rows[k - 1][k - 1];
    frames.push({
      id: `flip-${k}`,
      caption: fmt(bi('В строке {k} разряд {k} содержит цифру {b}. В разряд {k} новой строки модель пишет противоположную цифру {c}, поэтому новая строка заведомо не совпадает со строкой {k}.', 'In row {k}, place {k} holds {b}. In place {k} of the new string the model writes the opposite digit {c}, so the new string can no longer equal row {k}.'), { k, b: bit, c: bit === '1' ? '0' : '1' }),
      focus: 'diag',
      state: { ...base, k, built: full.slice(0, k) },
    });
  }
  frames.push({
    id: 'compare',
    caption: bi('Новая строка готова, и её разряды можно продолжать вниз по диагонали сколько угодно. С каждой строкой списка она расходится хотя бы в одном месте: с k-й строкой она расходится в k-м разряде, и этот разряд выделен красным. Значит, новой строки в списке нет, хотя список обещал содержать все строки. Так устроен диагональный аргумент: какой бы список ни дали, по нему строится строка вне списка.', 'The new string is ready, and its places can be continued down the diagonal as far as you like. It differs from every row of the list in at least one place: from row k in place k, shown in red. So this string is not in the list, although the list promised to contain every string. This is how the diagonal argument works: whatever list you are given, it yields a string outside the list.'),
    focus: 'new',
    state: { ...base, k: SIZE, built: full, compare: true },
  });
  return frames;
}

export const diagonalScene: Scene<DS> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m03.diagonal',
  title: bi('Диагональ Кантора', 'Cantor’s diagonal'),
  summary: bi(
    'Таблица содержит бесконечные строки из нулей и единиц, на схеме видно 12 строк по 12 разрядов, и будто бы в таблице перечислены все такие строки. Модель идёт по диагонали, где номер строки совпадает с номером разряда, и переворачивает каждую цифру: так собирается новая строка под таблицей. Жёлтые клетки образуют диагональ, зелёные клетки содержат разряды новой строки, а красные отмечают место, где новая строка расходится со строкой списка.',
    'The table holds endless strings of zeros and ones, 12 rows of 12 places are visible, and the table supposedly lists every such string. The model walks down the diagonal, where the row number equals the place number, and turns each digit over: this builds a new string under the table. Yellow cells form the diagonal, green cells hold the places of the new string, and red cells mark the place where the new string differs from a row of the list.',
  ),
  legend: [
    { cls: 'sw-m3-diag', text: bi('диагональ: разряд k строки k', 'the diagonal: place k of row k') },
    { cls: 'sw-m3-new', text: bi('разряд новой строки', 'a place of the new string') },
    { cls: 'sw-m3-bad', text: bi('место, где новая строка расходится со строкой списка', 'where the new string differs from a row of the list') },
  ],
  knobs: [
    {
      id: 'list',
      label: bi('Какой список нам предъявили', 'Which list we were shown'),
      kind: 'choice',
      default: 'mixed',
      options: [
        { id: 'mixed', label: bi('Узоры: все нули, все единицы, чередования', 'Patterns: all zeros, all ones, alternations') },
        { id: 'counting', label: bi('Двоичные записи чисел 1, 2, 3, … задом наперёд', 'Binary forms of 1, 2, 3, … written backwards') },
      ],
    },
    { id: 'added', label: bi('Сколько строк поставлено в начало', 'How many strings were put at the head'), kind: 'range', default: 0, min: 0, max: 5, hidden: true },
  ],
  actions: [{ id: 'prepend', label: bi('Поставить новую строку в начало списка', 'Put the new string at the head of the list'), when: (p) => Number(p.added ?? 0) < 5, apply: (p) => ({ ...p, added: Number(p.added ?? 0) + 1 }) }],
  asks: [
    {
      id: 'flip',
      prompt: bi('Модель подходит к разряду k строки k. Какую цифру она поставит в разряд k новой строки?', 'The model reaches place k of row k. Which digit will it put in place k of the new string?'),
      options: [
        { id: 'opposite', text: bi('Противоположную той, что стоит в строке k', 'The opposite of the one in row k') },
        { id: 'same', text: bi('Ту же, что стоит в строке k', 'The same as in row k') },
        { id: 'any', text: bi('Любую, это не важно', 'Any, it does not matter') },
      ],
      trigger: (c) => c.kind === 'frame' && c.id === 'flip-3',
      resolve: () => 'opposite',
      why: bi('Цифра переворачивается, чтобы новая строка заведомо отличалась от строки k хотя бы в одном месте. Если бы цифра совпадала, новая строка могла бы оказаться самой строкой k.', 'The digit is turned over so that the new string is sure to differ from row k in at least one place. If the digit were the same, the new string might turn out to be row k itself.'),
    },
    {
      id: 'prepend',
      prompt: bi('Найденную строку ставят в начало списка, и диагональ строят заново. Окажется ли новая диагональная строка где-нибудь в обновлённом списке?', 'The string found is put at the head of the list, and the diagonal is built again. Will the new diagonal string be anywhere in the updated list?'),
      options: [
        { id: 'no', text: bi('Нет, она снова расходится с каждой строкой', 'No, it again differs from every row') },
        { id: 'yes', text: bi('Да, теперь список полный', 'Yes, the list is complete now') },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'prepend',
      resolve: (f) => {
        const last = f[f.length - 1].state;
        return firstDifference(last.rows, last.built).every((d) => d >= 0) ? 'no' : 'yes';
      },
      why: bi('Рассуждение не зависит от того, какой список дан: по любому списку диагональ строит строку, которая отличается от k-й строки в k-м разряде. Добавленная строка стала первой, и новая диагональная строка отличается уже от неё в первом разряде.', 'The argument does not depend on which list is given: from any list the diagonal builds a string that differs from row k in place k. The added string became the first row, and the new diagonal differs from it in place 1.'),
    },
  ],
  cards: {
    table: { title: bi('Список строк', 'The list of strings'), what: bi('Таблица изображает предполагаемую нумерацию всех бесконечных строк из нулей и единиц: строка 1, строка 2 и так далее. Если бы такая нумерация существовала, множество строк было бы счётным.', 'A supposed numbering of all endless strings of zeros and ones: row 1, row 2 and so on. If such a numbering existed, the set of strings would be countable.'), who: bi('Список предъявляет тот, кто утверждает, что занумеровал все строки; ручка «Какой список нам предъявили» меняет его.', 'The person who claims to have numbered all strings presents the list; the knob “Which list we were shown” changes it.') },
    diag: { title: bi('Диагональ', 'The diagonal'), what: bi('Диагональ состоит из клеток, где номер строки совпадает с номером разряда. Из каждой строки диагональ берёт ровно одну цифру, и поэтому новая строка расходится с каждой строкой списка.', 'The cells where the row number equals the place number. The diagonal takes exactly one digit from each row, which is why the new string disagrees with every row of the list.'), who: bi('Диагональ проходит модель, по шагу на строку.', 'The model walks the diagonal, one step per row.') },
    new: { title: bi('Новая строка', 'The new string'), what: bi('У новой строки k-я цифра противоположна k-й цифре строки k, поэтому новая строка отличается от каждой строки списка и в списке её нет.', 'The string whose k-th digit is the opposite of the k-th digit of row k. It differs from every row of the list, so it is not in the list.'), who: bi('Строку собирает модель из перевёрнутых цифр диагонали.', 'The model assembles it from the turned-over digits of the diagonal.') },
  },
  size: (n) => (n ? { w: 380, h: 470 } : { w: 860, h: 470 }),
  run: (p) => diagonalRun(p),
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const c = n ? 24 : 28;
    const x0 = n ? 50 : 120, y0 = 40;
    const table = el('table', diagonalScene, f.focus === 'table' ? 'dx-focus' : '');
    g.append(table);
    const diff = st.compare ? firstDifference(st.rows, st.built) : [];
    for (let r = 0; r < SIZE; r++) {
      table.append(text(x0 - 8, y0 + r * c + c / 2 + 4, String(r + 1), 'dx-small dx-muted', 0, 'end'));
      for (let k = 0; k < SIZE; k++) {
        const isDiag = r === k;
        const cls = st.compare && diff[r] === k ? 'm3-cell-diff' : isDiag && st.k > r ? 'm3-cell-diag' : st.rows[r][k] === '1' ? 'm3-cell-1' : 'm3-cell';
        table.append(rect(x0 + k * c, y0 + r * c, c - 2, c - 2, cls, 2));
        table.append(text(x0 + k * c + (c - 2) / 2, y0 + r * c + c / 2 + 3, st.rows[r][k], 'dx-small dx-mono', 0, 'middle'));
      }
      table.append(text(x0 + SIZE * c + 4, y0 + r * c + c / 2 + 4, '…', 'dx-small dx-muted'));
    }
    table.append(text(x0 + (SIZE * c) / 2, y0 + SIZE * c + 10, '⋮', 'dx-small dx-muted', 0, 'middle'));
    for (let k = 0; k < SIZE; k++) table.append(text(x0 + k * c + (c - 2) / 2, y0 - 8, String(k + 1), 'dx-small dx-muted', 0, 'middle'));
    const ny = y0 + SIZE * c + 26;
    const nw = el('new', diagonalScene, f.focus === 'new' ? 'dx-focus' : '');
    nw.append(text(x0 - 8, ny + c / 2 + 4, t(bi('новая', 'new')), 'dx-small', 0, 'end'));
    for (let k = 0; k < SIZE; k++) {
      const ch = st.built[k];
      nw.append(rect(x0 + k * c, ny, c - 2, c - 2, ch ? 'm3-cell-new' : 'm3-cell', 2));
      if (ch) nw.append(text(x0 + k * c + (c - 2) / 2, ny + c / 2 + 3, ch, 'dx-small dx-mono', 0, 'middle'));
    }
    g.append(nw);
    if (!n) {
      const px = x0 + SIZE * c + 40;
      g.append(rect(px, y0, 300, 150, 'box', 6));
      g.append(text(px + 12, y0 + 22, t(bi('Чем новая строка отличается', 'How the new string differs')), 'dx-small dx-muted'));
      const lines = st.compare
        ? st.rows.slice(0, 6).map((_, r) => t(fmt(bi('от строки {r} — в разряде {k}', 'from row {r} — in place {k}'), { r: r + 1, k: diff[r] + 1 })))
        : [t(fmt(bi('построено разрядов: {k} из 12', 'places built: {k} of 12'), { k: st.k }))];
      lines.forEach((l, i) => g.append(text(px + 12, y0 + 44 + i * 17, l, 'dx-small')));
      if (st.compare) g.append(text(px + 12, y0 + 44 + 6 * 17, '…', 'dx-small'));
      if (st.added) g.append(text(px + 12, y0 + 190, t(fmt(bi('строк поставлено в начало: {n}', 'strings put at the head: {n}'), { n: st.added })), 'dx-small dx-muted'));
    }
  },
  delta(_prev, next, c) {
    if (c.kind === 'action') return fmt(bi('Строка встала первой, список сдвинулся вниз, и диагональ проходит по другим клеткам. Новая диагональная строка начинается с {s}…, и её снова нет в списке.', 'The string became the first row, the list moved down, and the diagonal runs through other cells. The new diagonal string starts with {s}…, and again it is not in the list.'), { s: next[next.length - 1].state.built });
    if (c.kind === 'param' && c.id === 'list') return bi('Нам предъявили другой список, и диагональ построила по нему другую строку, которой в этом списке тоже нет.', 'We were shown another list, and the diagonal built another string from it, which is not in this list either.');
    return null;
  },
  done: bi('Нажмите «Поставить новую строку в начало списка» несколько раз и каждый раз проверьте, совпадает ли новая диагональная строка с какой-нибудь строкой таблицы.', 'Press “Put the new string at the head of the list” several times and check each time whether the new diagonal string equals any row of the table.'),
};
