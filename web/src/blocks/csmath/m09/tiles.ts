// csmath.m09.tiles — «Дорожка из плиток» (lesson on recurrences). A path of
// length n is tiled with tiles of length 1 and 2. Every tiling begins either
// with a 1, and then a path of length n − 1 is left, or with a 2, and then a
// path of length n − 2 is left; so the counts obey f(n) = f(n − 1) + f(n − 2).
// The break forgets the tilings that begin with a 2.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { tilingList, tilings } from './logic';
import '../csmath.css';
import './m09.css';

export type TilePhase = 'path' | 'ones' | 'twos' | 'sum';

export interface TileState {
  n: number;
  phase: TilePhase;
  forget: boolean;
  ones: number;
  twos: number;
  total: number;
}

export const tileN = (p: Params): number => Math.max(1, Math.min(10, Math.round(Number(p.n ?? 5))));

export function tileRun(p: Params, broken: Set<string>): Frame<TileState>[] {
  const n = tileN(p), forget = broken.has('forget');
  const ones = tilings(n - 1), twos = n >= 2 ? tilings(n - 2) : 0;
  const total = forget ? ones : ones + twos;
  const st = (phase: TilePhase): TileState => ({ n, phase, forget, ones, twos, total });
  const seq = Array.from({ length: n + 1 }, (_, i) => tilings(i)).slice(1).join(', ');
  return [
    { id: 'path', caption: fmt(bi('Дорожка длины {n}. Её замощают плитками длины 1 и 2 без зазоров; порядок плиток важен. Сколько способов?', 'A path of length {n}. It is tiled with tiles of length 1 and 2 without gaps; the order of tiles matters. How many ways are there?'), { n: String(n) }), focus: 'path', state: st('path') },
    { id: 'ones', caption: fmt(bi('Способы, которые начинаются с плитки 1. После неё остаётся дорожка длины {m}, поэтому таких способов столько же, сколько замощений дорожки длины {m}: {c}.', 'The ways that begin with a tile of length 1. After it a path of length {m} is left, so there are as many such ways as tilings of a path of length {m}: {c}.'), { m: String(n - 1), c: String(ones) }), focus: 'list', state: st('ones') },
    forget
      ? { id: 'twos', caption: bi('Способы, которые начинаются с плитки 2, забыты.', 'The ways that begin with a tile of length 2 are forgotten.'), focus: 'list', state: st('twos') }
      : { id: 'twos', caption: n >= 2 ? fmt(bi('Способы, которые начинаются с плитки 2. После неё остаётся дорожка длины {m}: таких способов {c}.', 'The ways that begin with a tile of length 2. After it a path of length {m} is left: there are {c} such ways.'), { m: String(n - 2), c: String(twos) }) : bi('Плитка 2 не помещается в дорожку длины 1.', 'A tile of length 2 does not fit into a path of length 1.'), focus: 'list', state: st('twos') },
    forget
      ? { id: 'sum', caption: fmt(bi('Счётчик говорит {c}, а на рисунке способов больше: забыты те, что начинаются с плитки 2. Любое замощение начинается либо с 1, либо с 2, и нужно сложить оба случая.', 'The counter says {c}, but the drawing has more ways: those that begin with a tile of length 2 are forgotten. Every tiling begins with either a 1 or a 2, and both cases must be added.'), { c: String(total) }), focus: 'count', state: st('sum') }
      : { id: 'sum', caption: fmt(bi('Каждое замощение начинается либо с 1, либо с 2, поэтому f({n}) = f({a}) + f({b}) = {o} + {w} = {c}. Числа для длин 1, 2, …, {n}: {seq}.', 'Every tiling begins with either a 1 or a 2, so f({n}) = f({a}) + f({b}) = {o} + {w} = {c}. The numbers for lengths 1, 2, …, {n}: {seq}.'), { n: String(n), a: String(n - 1), b: String(Math.max(0, n - 2)), o: String(ones), w: String(twos), c: String(total), seq }), focus: 'count', state: st('sum') },
  ];
}

export const tileScene: Scene<TileState> = {
  id: 'csmath.m09.tiles',
  title: bi('Дорожка из плиток', 'A path of tiles'),
  summary: bi(
    'Вверху дорожка длины n, ниже все её замощения плитками длины 1 и 2. Зелёные плитки — короткие, жёлтые — длинные. Замощения разложены на две группы по первой плитке.',
    'At the top is a path of length n, and below are all its tilings with tiles of length 1 and 2. Green tiles are short, and yellow ones are long. The tilings are split into two groups by their first tile.',
  ),
  legend: [
    { cls: 'm9-t1', text: bi('плитка длины 1', 'a tile of length 1') },
    { cls: 'm9-t2', text: bi('плитка длины 2', 'a tile of length 2') },
  ],
  knobs: [{ id: 'n', label: bi('Длина дорожки n', 'Length of the path n'), kind: 'range', default: 5, min: 1, max: 10, step: 1 }],
  breaks: [{ id: 'forget', label: bi('Забыть способы, которые начинаются с плитки 2', 'Forget the ways that begin with a tile of length 2') }],
  breakTitle: bi('Сломайте счёт', 'Break the count'),
  asks: [
    {
      id: 'six',
      prompt: bi('Дорожку длины 4 можно замостить 5 способами, длины 5 — 8 способами. Сколько способов для дорожки длины 6?', 'A path of length 4 can be tiled in 5 ways, and one of length 5 in 8 ways. How many ways are there for a path of length 6?'),
      options: [{ id: '13', text: bi('13', '13') }, { id: '11', text: bi('11', '11') }, { id: '16', text: bi('16 = 2·8', '16 = 2·8') }],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'n' && Number(c.value) === 6 && tileN(p) === 5 && !broken?.has('forget'),
      resolve: (f) => String(f[f.length - 1].state.total),
      why: bi('Замощение длины 6 начинается с плитки 1, и тогда остаётся длина 5 (8 способов), или с плитки 2, и тогда остаётся длина 4 (5 способов): 8 + 5 = 13.', 'A tiling of length 6 begins with a 1, leaving length 5 (8 ways), or with a 2, leaving length 4 (5 ways): 8 + 5 = 13.'),
    },
  ],
  cards: {
    path: { title: bi('Дорожка', 'The path'), what: bi('Клетки дорожки, которые нужно закрыть плитками без зазоров и наложений.', 'The cells of the path, to be covered by tiles with no gaps or overlaps.'), who: bi('Ручка «Длина дорожки n».', 'The Length of the path n knob.'), whoLabel: bi('Что управляет', 'What controls it') },
    list: { title: bi('Все замощения', 'All tilings'), what: bi('Каждая строка — одно замощение. Левая группа начинается с плитки 1, правая — с плитки 2.', 'Each row is one tiling. The left group begins with a tile of length 1, and the right group begins with a tile of length 2.'), who: bi('Строит модель.', 'The model builds it.'), whoLabel: bi('Кто строит', 'Who builds it') },
    count: { title: bi('Счётчик', 'The counter'), what: bi('f(n) = f(n − 1) + f(n − 2): число замощений длины n равно сумме чисел для двух меньших длин.', 'f(n) = f(n − 1) + f(n − 2): the number of tilings of length n is the sum of the numbers for the two smaller lengths.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'knob-n',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 460 } : { w: 760, h: 400 }),
  run: tileRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const W = nw ? 380 : 760, H = nw ? 460 : 400;
    const u = Math.min(40, Math.floor((W - 40) / (s.n + 1)));
    const path = el('path', tileScene, f.focus === 'path' ? 'dx-focus' : '');
    for (let i = 0; i < s.n; i++) path.append(rect(20 + i * u, 16, u - 2, 18, 'cm-sq-a', 2));
    g.append(path);
    if (s.phase === 'path') return;
    const all = tilingList(s.n);
    const groupA = all.filter((x) => x[0] === 1), groupB = all.filter((x) => x[0] === 2);
    const list = el('list', tileScene, f.focus === 'list' ? 'dx-focus' : '');
    const su = Math.max(5, Math.min(30, Math.floor(((nw ? W : W / 2) - 40) / s.n)));
    const rowH = nw ? 16 : 20, top = 56, maxRows = Math.floor((H - top - 60) / rowH);
    const drawGroup = (rows: number[][], x0: number, y0: number, title: string, rowsAllowed: number) => {
      list.append(text(x0, y0 - 6, title, 'dx-small'));
      rows.slice(0, rowsAllowed).forEach((tl, r) => {
        let x = x0;
        for (const len of tl) { list.append(rect(x, y0 + r * rowH, len * su - 1, rowH - 2, len === 1 ? 'm9-t1' : 'm9-t2', 1)); x += len * su; }
      });
      if (rows.length > rowsAllowed) list.append(text(x0, y0 + rowsAllowed * rowH + 10, t(fmt(bi('и ещё {m}', 'and {m} more'), { m: String(rows.length - rowsAllowed) })), 'dx-small dx-muted'));
    };
    const half = nw ? Math.floor(maxRows / 2) - 2 : maxRows;
    drawGroup(groupA, 20, top + 10, t(fmt(bi('начало 1: {c}', 'starting with 1: {c}'), { c: String(s.ones) })), half);
    if (s.phase !== 'ones' && !s.forget && groupB.length) {
      const bx = nw ? 20 : W / 2 + 10, by = nw ? top + 10 + (half + 3) * rowH : top + 10;
      drawGroup(groupB, bx, by, t(fmt(bi('начало 2: {c}', 'starting with 2: {c}'), { c: String(s.twos) })), half);
    }
    g.append(list);
    if (s.phase === 'sum') {
      const count = el('count', tileScene, f.focus === 'count' ? 'dx-focus' : '');
      count.append(text(20, H - 14, t(fmt(bi('способов: {c}', 'ways: {c}'), { c: String(s.total) })), s.forget ? 'dx-big dx-errt' : 'dx-big'));
      g.append(count);
    }
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Теперь длина {n}, и способов {c}: {o} с плиткой 1 в начале и {w} с плиткой 2 в начале.', 'Now the length is {n}: {o} ways begin with 1 and {w} with 2, {c} in all.'), { n: String(s.n), o: String(s.ones), w: String(s.twos), c: String(s.total) });
  },
  done: bi('Пройдите длины от 1 до 10 и выпишите числа способов: 1, 2, 3, 5, 8, … Каждое следующее — сумма двух предыдущих. Затем включите поломку и посмотрите, какие замощения пропадают.', 'Go through the lengths from 1 to 10 and write down the numbers of ways: 1, 2, 3, 5, 8, … Each next one is the sum of the two before it. Then turn the break on and see which tilings disappear.'),
};
