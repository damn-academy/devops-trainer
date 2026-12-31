// csintro.ruler — «Линейка индексов» (lesson 8.1). The characters of a
// warehouse code stand in cells, and the ruler marks the boundaries between
// them: 0 before the first character, len(s) after the last, and negative
// marks counted from the end. In index mode s[a] takes the character right
// of mark a; in slice mode s[a:b:step] takes the characters between two
// marks, following Python's own rules (slice.indices), including a missing
// bound and a step of −1. The break takes an index past the end: s[a] stops
// with IndexError, while a slice with the same bound is cut to the string.

import { bi, fmt, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import './m08-models.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export const WORD = 'BRG-0042';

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
  mode: 'index' | 'slice';
  a: number | null;
  b: number | null;
  step: number;
  picked: number[];
  result: string | null;
  error: boolean;
  expr: string;
}

const num = (p: Params, k: string, none: string): number | null => (p[none] ? null : Number(p[k]));

export function rulerRun(p: Params, broken: ReadonlySet<string>): Frame<RState>[] {
  const s = WORD;
  const n = s.length;
  const mode = (p.mode as RState['mode']) ?? 'index';
  const far = broken.has('far');
  const a = far ? n + 2 : num(p, 'a', mode === 'slice' ? 'aNone' : '__');
  const b = far && mode === 'slice' ? n + 4 : num(p, 'b', 'bNone');
  const step = Number(p.step ?? 1);
  const fr: Frame<RState>[] = [];
  const base = { mode, a, b, step };
  if (mode === 'index') {
    const expr = `s[${a}]`;
    fr.push({ id: 'r-0', focus: 'ruler', caption: fmt(bi('Строка `s` хранит код товара «{s}», в нём {n} символов. Метки линейки стоят между символами: метка 0 стоит перед первым символом, метка {n} — после последнего, а отрицательные метки отсчитываются от конца. Запись `{e}` просит символ, который стоит справа от метки {a}.', 'The string `s` holds the item code “{s}”, which has {n} characters. The ruler’s marks stand between characters: 0 before the first, {n} after the last, and negative marks count from the end. `{e}` asks for the character standing right of mark {a}.'), { s, n, e: expr, a: String(a) }), state: { ...base, picked: [], result: null, error: false, expr } });
    const i = a! < 0 ? a! + n : a!;
    if (i < 0 || i >= n) {
      fr.push({ id: 'r-1', focus: 'ruler', caption: fmt(bi('Справа от метки {a} символа нет: последний символ стоит перед меткой {n}. Python не может вернуть то, чего нет, и останавливает программу.', 'There is no character right of mark {a}: the last character stands before mark {n}. Python cannot return what is not there, and it stops the program.'), { a: String(a), n }), state: { ...base, picked: [], result: null, error: true, expr }, stop: { tool: 'IndexError: string index out of range', note: bi('Индекс должен быть от −len(s) до len(s) − 1. Срез с той же границей ошибки не даёт: его границы обрезаются по строке.', 'An index must lie from −len(s) to len(s) − 1. A slice with the same bound gives no error: its bounds are cut to the string.') } });
    } else {
      const caption = fmt(a! < 0
        ? bi('Отрицательная метка {a} отсчитана от конца строки: это та же граница, что и метка {i}. Справа от неё стоит «{c}», поэтому `{e}` равно `\'{c}\'`.', 'The negative mark {a} is counted from the end of the string: it is the same boundary as mark {i}. Right of it stands “{c}”, so `{e}` is `\'{c}\'`.')
        : bi('Справа от метки {a} стоит символ «{c}», поэтому `{e}` равно `\'{c}\'`. Нумерация начинается с нуля, и первый символ строки — `s[0]`.', 'Right of mark {a} stands the character “{c}”, so `{e}` is `\'{c}\'`. Numbering starts at zero, and the first character of the string is `s[0]`.'), { a: String(a), i, c: s[i], e: expr });
      fr.push({ id: 'r-1', focus: 'result', caption, state: { ...base, picked: [i], result: `'${s[i]}'`, error: false, expr } });
    }
    return fr;
  }
  const show = (v: number | null) => (v === null ? '' : String(v));
  const expr = `s[${show(a)}:${show(b)}${step === 1 ? '' : `:${step}`}]`;
  const picked = slicePositions(n, a, b, step);
  const result = `'${picked.map((i) => s[i]).join('')}'`;
  fr.push({
    id: 'r-0',
    focus: 'ruler',
    caption: fmt(step > 0
      ? bi('Срез `{e}` берёт символы между двумя метками: от метки {from} до метки {to}{gap}. Пропущенное начало значит «с начала строки», пропущенный конец — «до конца строки».', 'The slice `{e}` takes the characters between two marks: from mark {from} to mark {to}{gap}. A missing start means “from the start of the string”, a missing end means “to the end of the string”.')
      : bi('Срез `{e}` идёт с шагом −1, то есть справа налево. Без границ он начинает с последнего символа и проходит всю строку до первого.', 'The slice `{e}` goes with a step of −1, that is, right to left. Without bounds it starts at the last character and goes through the whole string to the first.'),
    { e: expr, from: a === null ? '0' : String(a), to: b === null ? String(n) : String(b), gap: step === 2 ? t(bi(', через один символ', ', every other character')) : '' }),
    state: { ...base, picked: [], result: null, error: false, expr },
  });
  const cut = (a !== null && (a > n || a < -n)) || (b !== null && (b > n || b < -n));
  fr.push({
    id: 'r-1',
    focus: 'result',
    caption: cut
      ? fmt(bi('Граница среза уходит за конец строки, но ошибки нет: Python обрезает границы по строке и берёт то, что есть. Срез `{e}` равен `{r}`. Индекс с той же границей завершился бы ошибкой `IndexError`.', 'A bound of the slice goes past the end of the string, but there is no error: Python cuts the bounds to the string and takes what is there. The slice `{e}` is `{r}`. An index with the same bound would end with an `IndexError`.'), { e: expr, r: result })
      : picked.length === 0
        ? fmt(bi('Между метками нет ни одного символа, и срез `{e}` равен пустой строке `\'\'`. Ошибки при этом нет.', 'There is no character between the marks, and the slice `{e}` is the empty string `\'\'`. There is no error.'), { e: expr })
        : fmt(bi('Срез `{e}` собрал из выбранных символов новую строку `{r}`. Строка `s` при этом не изменилась: срез всегда создаёт новую строку.', 'The slice `{e}` has built a new string `{r}` from the chosen characters. The string `s` has not changed: a slice always makes a new string.'), { e: expr, r: result }),
    state: { ...base, picked, result, error: false, expr },
  });
  return fr;
}

export const rulerScene: Scene<RState> = {
  id: 'csintro.ruler',
  title: bi('Линейка индексов', 'The index ruler'),
  summary: bi(
    'В клетках стоят символы кода товара, а под ними лежит линейка. Её метки стоят на границах между символами: в верхнем ряду подписаны положительные номера, в нижнем — отрицательные. Символы, которые берёт выражение, подсвечены, а под линейкой выводится само выражение и его значение.',
    'The cells hold the characters of an item code, and under them lies a ruler. Its marks stand on the boundaries between characters: the upper row shows the positive numbers and the lower row the negative ones. The characters the expression takes are highlighted, and the expression with its value is shown under the ruler.',
  ),
  legend: [{ cls: 'cs-pick', text: bi('символ, который берёт выражение', 'a character the expression takes') }],
  knobs: [
    { id: 'mode', label: bi('Что записать', 'What to write'), kind: 'choice', default: 'index', options: [{ id: 'index', label: bi('индекс s[a]', 'an index s[a]') }, { id: 'slice', label: bi('срез s[a:b]', 'a slice s[a:b]') }] },
    { id: 'a', label: bi('Метка a', 'Mark a'), kind: 'range', default: 0, min: -8, max: 8, step: 1 },
    { id: 'aNone', label: bi('Не писать a: с начала строки', 'Leave a out: from the start of the string'), kind: 'toggle', default: false, when: (p) => p.mode === 'slice' },
    { id: 'b', label: bi('Метка b', 'Mark b'), kind: 'range', default: 3, min: -8, max: 8, step: 1, when: (p) => p.mode === 'slice' },
    { id: 'bNone', label: bi('Не писать b: до конца строки', 'Leave b out: to the end of the string'), kind: 'toggle', default: false, when: (p) => p.mode === 'slice' },
    { id: 'step', label: bi('Шаг среза', 'The slice step'), kind: 'choice', default: '1', options: [{ id: '1', label: bi('1', '1') }, { id: '2', label: bi('2', '2') }, { id: '-1', label: bi('−1', '−1') }], when: (p) => p.mode === 'slice' },
  ],
  breaks: [{ id: 'far', label: bi('Взять границу за концом строки: метку 10', 'Take a bound past the end of the string: mark 10') }],
  asks: [
    {
      id: 'reverse',
      prompt: bi('Обе границы не записаны, а шаг равен −1, поэтому получился срез `s[::-1]`. Что он даст?', 'Both bounds are left out and the step is −1, so the slice is `s[::-1]`. What will it give?'),
      options: [
        { id: 'rev', text: bi('Строку задом наперёд: \'2400-GRB\'', 'The string backwards: \'2400-GRB\'') },
        { id: 'same', text: bi('Ту же строку \'BRG-0042\'', 'The same string \'BRG-0042\'') },
        { id: 'empty', text: bi('Пустую строку: начало стоит левее конца', 'An empty string: the start is left of the end') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'step' && c.value === '-1' && p.mode === 'slice' && !!p.aNone && !!p.bNone,
      resolve: (f) => (f[f.length - 1].state.result === "'2400-GRB'" ? 'rev' : 'same'),
      why: bi('С отрицательным шагом пропущенное начало значит «с последнего символа», а пропущенный конец — «до первого включительно», поэтому срез проходит всю строку справа налево.', 'With a negative step a missing start means “from the last character” and a missing end means “to the first one inclusive”, so the slice goes through the whole string right to left.'),
    },
  ],
  cards: {
    ruler: { title: bi('Линейка меток', 'The ruler of marks'), what: bi('Метки стоят между символами. Индекс a берёт символ справа от метки a, а срез a:b берёт все символы между метками a и b.', 'The marks stand between characters. An index a takes the character right of mark a, and a slice a:b takes all characters between marks a and b.'), who: bi('Python считает метки сам: 0 — перед первым символом, len(s) — после последнего, −1 — перед последним символом.', 'Python counts the marks itself: 0 is before the first character, len(s) after the last, −1 before the last character.'), whoLabel: bi('Кто ставит метки', 'Who sets the marks') },
    result: { title: bi('Значение выражения', 'The value of the expression'), what: bi('Индекс даёт строку из одного символа, а срез даёт новую строку из выбранных символов. Исходная строка при этом не меняется.', 'An index gives a string of one character, and a slice gives a new string of the chosen characters. The original string does not change.'), who: bi('Значение вычисляет Python по выражению, записанному в строке под линейкой.', 'Python computes the value from the expression written in the line under the ruler.'), whoLabel: bi('Откуда оно берётся', 'Where it comes from') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 250 } : { w: 860, h: 260 }),
  run: (p, broken) => rulerRun(p, broken),
  draw(g, f, v) {
    const st = f.state;
    const narrow = v.narrow;
    const n = WORD.length;
    const cw = narrow ? 40 : 70;
    const x0 = narrow ? 30 : 150;
    const y0 = narrow ? 40 : 50;
    const ch = narrow ? 44 : 56;
    const ruler = el('ruler', rulerScene, '');
    for (let i = 0; i < n; i++) {
      const on = st.picked.includes(i);
      ruler.append(rect(x0 + i * cw, y0, cw, ch, on ? 'cs-cell cs-pick' : 'cs-cell', 3), text(x0 + i * cw + cw / 2, y0 + ch / 2 + 7, WORD[i], 'dx-mono cs-char', 0, 'middle'));
      if (on && st.mode === 'slice') ruler.append(text(x0 + i * cw + cw / 2, y0 - 8, String(st.picked.indexOf(i) + 1), 'dx-small dx-muted', 0, 'middle'));
    }
    const marks = [st.a, st.mode === 'slice' ? st.b : null].filter((m): m is number => m !== null).map((m) => (m < 0 ? m + n : m));
    for (let k = 0; k <= n; k++) {
      const x = x0 + k * cw;
      const hot = marks.includes(k) || (st.a !== null && st.a > n && k === n && st.mode === 'index');
      ruler.append(line([x, y0 + ch], [x, y0 + ch + 16], hot ? 'cs-mark cs-mark-hot' : 'cs-mark'), text(x, y0 + ch + 32, String(k), hot ? 'dx-mono cs-mark-num cs-mark-hot' : 'dx-mono cs-mark-num', 0, 'middle'), text(x, y0 + ch + 52, k === n ? '' : String(k - n), 'dx-mono dx-small dx-muted', 0, 'middle'));
    }
    if (st.a !== null && (st.a >= n + 1 || st.a < -n)) {
      const x = x0 + n * cw + (narrow ? 14 : 30);
      ruler.append(text(Math.min(x, narrow ? 370 : 840), y0 + ch + 32, String(st.a), 'dx-mono cs-mark-num cs-mark-hot', 0, 'middle'));
    }
    g.append(ruler);
    const ry = y0 + ch + (narrow ? 90 : 100);
    g.append(el('result', rulerScene, '', rect(x0, ry - 22, narrow ? 320 : 560, 34, st.error ? 'box-err' : st.result ? 'box-ok' : 'box', 5), text(x0 + 12, ry, `${st.expr}${st.result !== null ? `  →  ${st.result}` : st.error ? '  →  IndexError' : '  →  …'}`, 'dx-mono')));
  },
};
