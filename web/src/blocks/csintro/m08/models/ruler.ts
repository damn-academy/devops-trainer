// csintro.ruler — «Линейка индексов» (lesson 8.1). The characters of a
// warehouse code stand in cells. Above each cell its index is written (0 for
// the first character), and under the cells a ruler marks the boundaries
// between them: 0 before the first character, len(s) after the last, and
// negative marks counted from the end. Three modes keep at most three
// controls on screen: an index s[a] (one slider), a slice s[a:b] (two
// sliders) and a slice with a step s[::step] (one choice). Each setting is
// one frame that already shows the result, following Python's own rules
// (slice.indices). The break takes a bound past the end: s[a] stops with
// IndexError, while a slice with the same bound is cut to the string.

import { s as svgEl } from '../../../../core/dom';
import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m08-models.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export const WORD = 'BRG-0042-K';

/** Python's slice.indices for a sequence of length n, then the chosen positions in order. */
export function slicePositions(n: number, a: number | null, b: number | null, step: number): number[] {
  const clamp = (v: number | null, dflt: number, lo: number, hi: number) => {
    if (v === null) return dflt;
    let x = v < 0 ? v + n : v;
    if (x < lo) x = lo;
    if (x > hi) x = hi;
    return x;
  };
  const start = step > 0 ? clamp(a, 0, 0, n) : clamp(a, n - 1, -1, n - 1);
  const stop = step > 0 ? clamp(b, n, 0, n) : clamp(b, -1, -1, n - 1);
  const out: number[] = [];
  if (step > 0) for (let i = start; i < stop; i += step) out.push(i);
  else for (let i = start; i > stop; i += step) out.push(i);
  return out;
}

export interface RState {
  mode: 'index' | 'slice' | 'step';
  a: number | null;
  b: number | null;
  step: number;
  picked: number[];
  result: string | null;
  error: boolean;
  expr: string;
}

export function rulerRun(p: Params, broken: ReadonlySet<string>): Frame<RState>[] {
  const s = WORD;
  const n = s.length;
  const mode = (p.mode as RState['mode']) ?? 'index';
  const far = broken.has('far') && mode !== 'step';
  // The slice has its own two sliders, set to the item number s[4:8], so switching to it never opens on an empty slice.
  const a = mode === 'step' ? null : mode === 'slice' ? Number(p.sa ?? 4) : far ? n + 2 : Number(p.a ?? 0);
  const b = mode === 'slice' ? (far ? n + 2 : Number(p.sb ?? 8)) : null;
  const step = mode === 'step' ? Number(p.step ?? 2) : 1;
  const base = { mode, a, b, step };
  if (mode === 'index') {
    const expr = `s[${a}]`;
    const i = a! < 0 ? a! + n : a!;
    if (i < 0 || i >= n) {
      return [{ id: 'r-0', focus: 'ruler', caption: fmt(bi('Запись `{e}` просит символ с индексом {a}, но такого символа нет: у последнего символа индекс {last}. Python не может вернуть то, чего нет, и останавливает программу с ошибкой.', '`{e}` asks for the character with index {a}, but there is no such character: the last one has index {last}. Python cannot return what is not there, and it stops the program with an error.'), { e: expr, a: String(a), last: n - 1 }), state: { ...base, picked: [], result: null, error: true, expr }, stop: { tool: 'IndexError: string index out of range', note: bi('Индекс должен быть от −len(s) до len(s) − 1. Срез с той же границей ошибки не даёт: его границы обрезаются по строке.', 'An index must lie from −len(s) to len(s) − 1. A slice with the same bound gives no error: its bounds are cut to the string.') } }];
    }
    const caption = fmt(a! < 0
      ? bi('Отрицательный индекс {a} отсчитывается от конца строки: `s[-1]` — последний символ. Индекс {a} указывает на ту же клетку, что и индекс {i}, где стоит «{c}», поэтому `{e}` равно `\'{c}\'`.', 'A negative index {a} counts from the end of the string: `s[-1]` is the last character. Index {a} points to the same cell as index {i}, which holds “{c}”, so `{e}` is `\'{c}\'`.')
      : bi('В клетке с индексом {a} стоит символ «{c}», поэтому `{e}` равно `\'{c}\'`. Нумерация начинается с нуля: первый символ строки — `s[0]`.', 'The cell with index {a} holds the character “{c}”, so `{e}` is `\'{c}\'`. Numbering starts at zero: the first character of the string is `s[0]`.'), { a: String(a), i, c: s[i], e: expr });
    return [{ id: 'r-0', focus: 'result', caption, state: { ...base, picked: [i], result: `'${s[i]}'`, error: false, expr } }];
  }
  const expr = mode === 'step' ? `s[::${step}]` : `s[${a}:${b}]`;
  const picked = slicePositions(n, a, b, step);
  const result = `'${picked.map((i) => s[i]).join('')}'`;
  const cut = (a !== null && (a > n || a < -n)) || (b !== null && (b > n || b < -n));
  const caption = mode === 'step'
    ? (step === -1
      ? fmt(bi('Срез `{e}` идёт с шагом −1, то есть справа налево: он начинает с последнего символа и проходит всю строку до первого. Получилась строка задом наперёд, `{r}`.', 'The slice `{e}` goes with a step of −1, that is, right to left: it starts at the last character and goes through the whole string to the first. The result is the string backwards, `{r}`.'), { e: expr, r: result })
      : step === 2
        ? fmt(bi('Срез `{e}` проходит всю строку слева направо и берёт каждый второй символ: с индексами 0, 2, 4, 6 и 8. Получилась строка `{r}`.', 'The slice `{e}` goes through the whole string left to right and takes every other character: those with indices 0, 2, 4, 6 and 8. The result is `{r}`.'), { e: expr, r: result })
        : fmt(bi('Срез `{e}` проходит всю строку слева направо и берёт каждый символ, поэтому получается копия строки, `{r}`.', 'The slice `{e}` goes through the whole string left to right and takes every character, so the result is a copy of the string, `{r}`.'), { e: expr, r: result }))
    : cut
      ? fmt(bi('Граница среза уходит за конец строки, но ошибки нет: Python обрезает границы по строке и берёт то, что есть. Срез `{e}` равен `{r}`. Индекс с той же границей завершился бы ошибкой `IndexError`.', 'A bound of the slice goes past the end of the string, but there is no error: Python cuts the bounds to the string and takes what is there. The slice `{e}` is `{r}`. An index with the same bound would end with an `IndexError`.'), { e: expr, r: result })
      : picked.length === 0
        ? fmt(bi('Между метками {a} и {b} нет ни одного символа, поэтому срез `{e}` равен пустой строке `\'\'`. Ошибки при этом нет.', 'There is no character between marks {a} and {b}, so the slice `{e}` is the empty string `\'\'`. There is no error.'), { e: expr, a: String(a), b: String(b) })
        : fmt(bi('Срез `{e}` берёт символы между метками {a} и {b} на линейке: символ с индексом {a} входит в срез, а символ с индексом {b} уже нет. Получилась новая строка `{r}`, а сама строка `s` не изменилась.', 'The slice `{e}` takes the characters between marks {a} and {b} on the ruler: the character with index {a} is in the slice, and the one with index {b} is not. The result is a new string `{r}`, and `s` itself has not changed.'), { e: expr, a: String(a), b: String(b), r: result });
  return [{ id: 'r-0', focus: 'result', caption, state: { ...base, picked, result, error: false, expr } }];
}

export const rulerScene: Scene<RState> = {
  id: 'csintro.ruler',
  title: bi('Линейка индексов', 'The index ruler'),
  summary: bi(
    'В клетках стоят символы кода товара. Над каждой клеткой написан её индекс, а под клетками лежит линейка, метки которой стоят на границах между символами: верхний ряд меток считает от начала строки, нижний — от конца. Символы, которые берёт выражение, подсвечены, а под линейкой написано само выражение и его значение.',
    'The cells hold the characters of an item code. Above each cell its index is written, and under the cells lies a ruler whose marks stand on the boundaries between characters: the upper row of marks counts from the start of the string, the lower row from the end. The characters the expression takes are highlighted, and the expression with its value is written under the ruler.',
  ),
  legend: [{ cls: 'cs-pick', text: bi('символ, который берёт выражение', 'a character the expression takes') }],
  // A tap on a cell writes its index (s[i]); a tap on a boundary mark moves the nearer bound of the slice there.
  tap: (id, p) => {
    const cell = /^cell-(\d+)$/.exec(id), mark = /^mark-(\d+)$/.exec(id);
    if (cell && (p.mode ?? 'index') === 'index') return `knob:a=${cell[1]}`;
    if (mark && p.mode === 'slice') {
      const k = Number(mark[1]), n = WORD.length;
      const at = (v: unknown) => { const x = Number(v); return x < 0 ? x + n : x; };
      return Math.abs(at(p.sa) - k) <= Math.abs(at(p.sb) - k) ? `knob:sa=${k}` : `knob:sb=${k}`;
    }
    return null;
  },
  knobs: [
    { id: 'mode', label: bi('Что записать', 'What to write'), kind: 'choice', default: 'index', options: [{ id: 'index', label: bi('индекс s[a]', 'an index s[a]') }, { id: 'slice', label: bi('срез s[a:b]', 'a slice s[a:b]') }, { id: 'step', label: bi('срез с шагом s[::шаг]', 'a slice with a step s[::step]') }] },
    { id: 'a', label: bi('Число a', 'The number a'), kind: 'range', default: 0, min: -10, max: 9, step: 1, when: (p) => p.mode === 'index' },
    { id: 'sa', label: bi('Число a', 'The number a'), kind: 'range', default: 4, min: -10, max: 10, step: 1, when: (p) => p.mode === 'slice' },
    { id: 'sb', label: bi('Число b', 'The number b'), kind: 'range', default: 8, min: -10, max: 10, step: 1, when: (p) => p.mode === 'slice' },
    { id: 'step', label: bi('Шаг', 'Step'), kind: 'choice', default: '2', options: [{ id: '1', label: bi('1', '1') }, { id: '2', label: bi('2', '2') }, { id: '-1', label: bi('−1', '−1') }], when: (p) => p.mode === 'step' },
  ],
  breaks: [{ id: 'far', label: bi('Взять границу за концом строки: 12', 'Take a bound past the end of the string: 12'), when: (p) => p.mode !== 'step' }],
  asks: [
    {
      id: 'reverse',
      prompt: bi('Шаг равен −1, а границы не записаны, поэтому получился срез `s[::-1]`. Что он даст?', 'The step is −1 and the bounds are left out, so the slice is `s[::-1]`. What will it give?'),
      options: [
        { id: 'rev', text: bi('Строку задом наперёд: \'K-2400-GRB\'', 'The string backwards: \'K-2400-GRB\'') },
        { id: 'same', text: bi('Ту же строку \'BRG-0042-K\'', 'The same string \'BRG-0042-K\'') },
        { id: 'empty', text: bi('Пустую строку: начало стоит левее конца', 'An empty string: the start is left of the end') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'step' && c.value === '-1' && p.mode === 'step',
      resolve: (f) => (f[f.length - 1].state.result === "'K-2400-GRB'" ? 'rev' : 'same'),
      why: bi('С отрицательным шагом пропущенное начало значит «с последнего символа», а пропущенный конец — «до первого включительно», поэтому срез проходит всю строку справа налево.', 'With a negative step a missing start means “from the last character” and a missing end means “to the first one inclusive”, so the slice goes through the whole string right to left.'),
    },
  ],
  cards: {
    cell: { title: bi('Клетка с символом', 'A cell with a character'), what: bi('В каждой клетке стоит один символ строки, а число над клеткой — его индекс. Подсвечены клетки, которые берёт выражение под линейкой.', 'Each cell holds one character of the string, and the number above the cell is its index. The cells the expression under the ruler takes are highlighted.'), who: bi('Выберите режим над схемой и сдвиньте ползунок «Число a»: подсветка перейдёт на другие клетки.', 'Choose a mode above the diagram and move the slider “The number a”: the highlight moves to other cells.'), whoLabel: bi('Как выбрать другую клетку', 'How to choose another cell') },
    ruler: { title: bi('Линейка меток', 'The ruler of marks'), what: bi('Метки стоят между символами. Индекс a берёт символ справа от метки a, а срез a:b берёт все символы между метками a и b.', 'The marks stand between characters. An index a takes the character right of mark a, and a slice a:b takes all characters between marks a and b.'), who: bi('Python считает метки сам: 0 — перед первым символом, len(s) — после последнего, −1 — перед последним символом.', 'Python counts the marks itself: 0 is before the first character, len(s) after the last, −1 before the last character.'), whoLabel: bi('Кто ставит метки', 'Who sets the marks') },
    result: { title: bi('Значение выражения', 'The value of the expression'), what: bi('Индекс даёт строку из одного символа, а срез даёт новую строку из выбранных символов. Исходная строка при этом не меняется.', 'An index gives a string of one character, and a slice gives a new string of the chosen characters. The original string does not change.'), who: bi('Значение вычисляет Python по выражению, записанному в строке под линейкой.', 'Python computes the value from the expression written in the line under the ruler.'), whoLabel: bi('Откуда оно берётся', 'Where it comes from') },
  },
  done: bi('Выберите другое число или другой режим: схема сразу покажет новое выражение и его значение.', 'Choose another number or another mode: the diagram shows the new expression and its value at once.'),
  size: (narrow) => (narrow ? { w: 360, h: 280 } : { w: 860, h: 280 }),
  run: (p, broken) => rulerRun(p, broken),
  draw(g, f, v) {
    const st = f.state;
    const narrow = v.narrow;
    const n = WORD.length;
    const cw = narrow ? 32 : 60;
    const x0 = narrow ? 20 : 150;
    const y0 = narrow ? 44 : 50;
    const ch = narrow ? 44 : 56;
    const ruler = el('ruler', rulerScene, '');
    // Row names: at the left on a wide screen, above the row on a phone.
    const rowName = (y: number, ru: string, en: string) => ruler.append(narrow ? text(4, y, t(bi(ru, en)), 'dx-small dx-muted') : text(x0 - 14, y, t(bi(ru, en)), 'dx-small dx-muted', 0, 'end'));
    if (narrow) rowName(14, 'индексы клеток', 'cell indices');
    else rowName(y0 - 10, 'индекс', 'index');
    for (let i = 0; i < n; i++) {
      const on = st.picked.includes(i);
      const cell = el('cell', rulerScene, '',
        text(x0 + i * cw + cw / 2, y0 - 10, String(i), on ? 'dx-mono cs-mark-num cs-mark-hot' : 'dx-mono cs-mark-num', 0, 'middle'),
        rect(x0 + i * cw, y0, cw, ch, on ? 'cs-cell cs-pick' : 'cs-cell', 3),
        text(x0 + i * cw + cw / 2, y0 + ch / 2 + 7, WORD[i], 'dx-mono cs-char', 0, 'middle'),
      );
      cell.setAttribute('data-tap', `cell-${i}`);
      g.append(cell);
    }
    const marks = st.mode === 'slice' ? [st.a, st.b].filter((m): m is number => m !== null).map((m) => (m < 0 ? m + n : m)) : [];
    if (!narrow) {
      rowName(y0 + ch + 32, 'метка', 'mark');
      rowName(y0 + ch + 52, 'от конца', 'from the end');
    }
    for (let k = 0; k <= n; k++) {
      const x = x0 + k * cw;
      const hot = marks.includes(k);
      // Each boundary mark answers a tap; a transparent strip around it makes a finger-sized target.
      const mark = svgEl('g', { 'data-tap': `mark-${k}` });
      mark.append(rect(x - cw / 2, y0 + ch, cw, 56, 'cs-hit', 0), line([x, y0 + ch], [x, y0 + ch + 16], hot ? 'cs-mark cs-mark-hot' : 'cs-mark'), text(x, y0 + ch + 32, String(k), hot ? 'dx-mono cs-mark-num cs-mark-hot' : 'dx-mono cs-mark-num', 0, 'middle'), text(x, y0 + ch + 52, k === n ? '' : String(k - n), 'dx-mono dx-small dx-muted', 0, 'middle'));
      ruler.append(mark);
    }
    if (narrow) ruler.append(text(4, y0 + ch + 70, t(bi('метки границ: сверху от начала, снизу от конца', 'boundary marks: from the start above, from the end below')), 'dx-small dx-muted'));
    g.append(ruler);
    const ry = y0 + ch + (narrow ? 110 : 100);
    g.append(el('result', rulerScene, '', rect(narrow ? 4 : x0, ry - 22, narrow ? 352 : 600, 34, st.error ? 'box-err' : st.result ? 'box-ok' : 'box', 5), text(narrow ? 14 : x0 + 12, ry, `${st.expr}  →  ${st.result ?? (st.error ? 'IndexError' : '…')}`, 'dx-mono')));
  },
};
