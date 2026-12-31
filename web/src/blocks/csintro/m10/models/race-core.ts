// The logic of the sorting races (plan, module 10, «Гонки сортировок»),
// kept apart from the page so the unit test can run it: the starting rows,
// the built-in sorts as generators of events, a lane that replays events,
// and the explanation after the finish.
//
// Every element of the row has an id (its position in the starting row) and
// a value. A sort is a stream of events, one model tick each:
//   [0, a, b]  comparison of the elements with ids a and b
//   [1, p, id] the element id is written into place p of the row
//   [2, p, id] the element id is written into place p of the second row
//              (the helper list of merge sort and of counting sort)
//   [3, 0, 0]  the second row is cleared
//   [4, id, 0] the element id is read without a comparison (counting sort)
// The learner's sort comes as the same events from the runner layer
// (race-layer.ts): comparisons and writes, with -1 for a value that is not
// an element of the race.

import { bi, type Bi } from '../../../../core/i18n';

export type Ev = [number, number, number];
export type AlgoId = 'selection' | 'insertion' | 'merge' | 'quick' | 'quick-first' | 'counting';
export type OrderId = 'random' | 'nearly' | 'reversed' | 'equal';

export const ALGOS: AlgoId[] = ['selection', 'insertion', 'merge', 'quick', 'quick-first', 'counting'];
export const ORDERS: OrderId[] = ['random', 'nearly', 'reversed', 'equal'];
export const SIZES = [8, 16, 32, 100, 500, 2000];

export const ALGO_NAME: Record<AlgoId | 'mine', Bi> = {
  selection: bi('выбором', 'selection'),
  insertion: bi('вставками', 'insertion'),
  merge: bi('слиянием', 'merge'),
  quick: bi('быстрая, опорный из середины', 'quick, middle pivot'),
  'quick-first': bi('быстрая, опорный — первый элемент', 'quick, first pivot'),
  counting: bi('подсчётом', 'counting'),
  mine: bi('моя сортировка', 'my sort'),
};

export const ORDER_NAME: Record<OrderId, Bi> = {
  random: bi('случайный', 'random'),
  nearly: bi('почти упорядоченный', 'nearly sorted'),
  reversed: bi('обратный', 'reversed'),
  equal: bi('много одинаковых', 'many equal'),
};

/** A small deterministic generator, so the same knobs give the same race. */
export function rng(seed: number): () => number {
  let a = seed >>> 0 || 1;
  return () => {
    a ^= a << 13;
    a ^= a >>> 17;
    a ^= a << 5;
    return (a >>> 0) / 4294967296;
  };
}

/** The values of the starting row: index = element id. */
export function startValues(n: number, order: OrderId, seed = 7): number[] {
  const r = rng(seed * 7919 + n);
  const xs = Array.from({ length: n }, (_, i) => i + 1);
  if (order === 'reversed') return xs.reverse();
  if (order === 'equal') return xs.map(() => 1 + Math.floor(r() * 5));
  if (order === 'nearly') {
    const swaps = Math.max(1, Math.round(n / 20));
    for (let k = 0; k < swaps; k++) {
      const i = Math.floor(r() * (n - 1));
      const j = Math.min(n - 1, i + 1 + Math.floor(r() * 3));
      [xs[i], xs[j]] = [xs[j], xs[i]];
    }
    return xs;
  }
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

// ── the built-in sorts ──

function* selection(v: number[]): Generator<Ev> {
  const a = v.map((_, i) => i);
  for (let i = 0; i < a.length - 1; i++) {
    let m = i;
    for (let j = i + 1; j < a.length; j++) {
      yield [0, a[j], a[m]];
      if (v[a[j]] < v[a[m]]) m = j;
    }
    if (m !== i) {
      const x = a[i];
      a[i] = a[m];
      a[m] = x;
      yield [1, i, a[i]];
      yield [1, m, a[m]];
    }
  }
}

function* insertion(v: number[]): Generator<Ev> {
  const a = v.map((_, i) => i);
  for (let i = 1; i < a.length; i++) {
    const x = a[i];
    let j = i - 1;
    while (j >= 0) {
      yield [0, x, a[j]];
      if (!(v[x] < v[a[j]])) break;
      a[j + 1] = a[j];
      yield [1, j + 1, a[j]];
      j--;
    }
    if (j + 1 !== i) {
      a[j + 1] = x;
      yield [1, j + 1, x];
    }
  }
}

function* merge(v: number[]): Generator<Ev> {
  const a = v.map((_, i) => i);
  const aux = new Array<number>(a.length);
  function* rec(lo: number, hi: number): Generator<Ev> {
    if (hi - lo <= 1) return;
    const mid = (lo + hi) >> 1;
    yield* rec(lo, mid);
    yield* rec(mid, hi);
    for (let k = lo; k < hi; k++) {
      aux[k] = a[k];
      yield [2, k, a[k]];
    }
    let i = lo, j = mid;
    for (let k = lo; k < hi; k++) {
      let take: number;
      if (i >= mid) take = aux[j++];
      else if (j >= hi) take = aux[i++];
      else {
        yield [0, aux[j], aux[i]];
        take = v[aux[j]] < v[aux[i]] ? aux[j++] : aux[i++];
      }
      a[k] = take;
      yield [1, k, take];
    }
    yield [3, 0, 0];
  }
  yield* rec(0, a.length);
}

function* quick(v: number[]): Generator<Ev> {
  const a = v.map((_, i) => i);
  function* swap(i: number, j: number): Generator<Ev> {
    const x = a[i];
    a[i] = a[j];
    a[j] = x;
    yield [1, i, a[i]];
    yield [1, j, a[j]];
  }
  function* rec(lo: number, hi: number): Generator<Ev> {
    if (lo >= hi) return;
    const p = a[(lo + hi) >> 1];
    let i = lo, j = hi;
    while (i <= j) {
      for (;;) {
        yield [0, a[i], p];
        if (v[a[i]] < v[p]) i++;
        else break;
      }
      for (;;) {
        yield [0, p, a[j]];
        if (v[p] < v[a[j]]) j--;
        else break;
      }
      if (i <= j) {
        if (i !== j) yield* swap(i, j);
        i++;
        j--;
      }
    }
    yield* rec(lo, j);
    yield* rec(i, hi);
  }
  yield* rec(0, a.length - 1);
}

function* quickFirst(v: number[]): Generator<Ev> {
  const a = v.map((_, i) => i);
  function* swap(i: number, j: number): Generator<Ev> {
    if (i === j) return;
    const x = a[i];
    a[i] = a[j];
    a[j] = x;
    yield [1, i, a[i]];
    yield [1, j, a[j]];
  }
  // An explicit stack: on a sorted row the recursion would be n deep.
  const stack: [number, number][] = [[0, a.length - 1]];
  while (stack.length) {
    const [lo, hi] = stack.pop()!;
    if (lo >= hi) continue;
    const p = a[lo];
    let store = lo + 1;
    for (let k = lo + 1; k <= hi; k++) {
      yield [0, a[k], p];
      if (v[a[k]] < v[p]) {
        yield* swap(store, k);
        store++;
      }
    }
    yield* swap(lo, store - 1);
    stack.push([store, hi], [lo, store - 2]);
  }
}

function* counting(v: number[]): Generator<Ev> {
  const n = v.length;
  const lo = Math.min(...v), hi = Math.max(...v);
  const count = new Array<number>(hi - lo + 2).fill(0);
  for (let id = 0; id < n; id++) {
    count[v[id] - lo + 1]++;
    yield [4, id, 0];
  }
  for (let k = 1; k < count.length; k++) count[k] += count[k - 1];
  const out = new Array<number>(n);
  for (let id = 0; id < n; id++) {
    const p = count[v[id] - lo]++;
    out[p] = id;
    yield [2, p, id];
  }
  for (let p = 0; p < n; p++) yield [1, p, out[p]];
  yield [3, 0, 0];
}

export function events(algo: AlgoId, v: number[]): Generator<Ev> {
  switch (algo) {
    case 'selection': return selection(v);
    case 'insertion': return insertion(v);
    case 'merge': return merge(v);
    case 'quick': return quick(v);
    case 'quick-first': return quickFirst(v);
    case 'counting': return counting(v);
  }
}

/** Comparisons and other operations of a whole run (for the tests and the explanation). */
export function totals(algo: AlgoId, v: number[]): { cmp: number; mov: number; ops: number } {
  let cmp = 0, mov = 0, ops = 0;
  for (const e of events(algo, v)) {
    ops++;
    if (e[0] === 0) cmp++;
    else if (e[0] === 1 || e[0] === 2) mov++;
  }
  return { cmp, mov, ops };
}

// ── a lane ──

export interface LaneSource {
  id: AlgoId | 'mine';
  /** Events from a generator (built-in) or a ready list (the learner's log as triples). */
  gen?: Iterator<Ev>;
  list?: number[];
}

export interface Lane {
  id: AlgoId | 'mine';
  values: number[];
  row: Int32Array;
  aux: Int32Array;
  posOf: Int32Array;
  cmp: number;
  mov: number;
  ticks: number;
  done: boolean;
  /** Positions touched by the last event, for the highlight. */
  hot: number[];
  hotKind: number;
  /** The last event, for the caption. */
  last: Ev | null;
  src: LaneSource;
  at: number;
  /** Events read ahead (to recognise a swap). */
  buf: Ev[];
}

export function makeLane(src: LaneSource, values: number[]): Lane {
  const n = values.length;
  const row = new Int32Array(n);
  const posOf = new Int32Array(n);
  for (let i = 0; i < n; i++) row[i] = posOf[i] = i;
  return { id: src.id, values, row, aux: new Int32Array(n).fill(-2), posOf, cmp: 0, mov: 0, ticks: 0, done: false, hot: [], hotKind: -1, last: null, src, at: 0, buf: [] };
}

function pull(l: Lane): Ev | null {
  if (l.src.gen) {
    const r = l.src.gen.next();
    return r.done ? null : r.value;
  }
  const xs = l.src.list!;
  if (l.at + 3 > xs.length) return null;
  const e: Ev = [xs[l.at], xs[l.at + 1], xs[l.at + 2]];
  l.at += 3;
  return e;
}

function next(l: Lane): Ev | null {
  return l.buf.length ? l.buf.shift()! : pull(l);
}

/** Applies one event; returns false when the lane has finished. */
export function stepLane(l: Lane): boolean {
  if (l.done) return false;
  const e = next(l);
  if (!e) {
    l.done = true;
    l.hot = [];
    l.last = null;
    return false;
  }
  l.ticks++;
  l.last = e;
  l.hotKind = e[0];
  const n = l.row.length;
  switch (e[0]) {
    case 0:
      l.cmp++;
      l.hot = [e[1], e[2]].filter((id) => id >= 0 && id < n).map((id) => l.posOf[id]);
      break;
    case 1: {
      l.mov++;
      const [, p, id] = e;
      if (p >= 0 && p < n) {
        l.row[p] = id;
        if (id >= 0 && id < n) l.posOf[id] = p;
      }
      l.hot = [p];
      break;
    }
    case 2:
      l.mov++;
      if (e[1] >= 0 && e[1] < n) l.aux[e[1]] = e[2];
      l.hot = [];
      break;
    case 3:
      l.aux.fill(-2);
      l.hot = [];
      break;
    case 4:
      l.hot = e[1] >= 0 && e[1] < n ? [l.posOf[e[1]]] : [];
      break;
  }
  return true;
}

/** The places of the next two events when they make a swap (for the arc), or null. */
export function peekSwap(l: Lane): [number, number] | null {
  while (l.buf.length < 2) {
    const e = pull(l);
    if (!e) break;
    l.buf.push(e);
  }
  if (l.buf.length < 2) return null;
  const [e1, e2] = l.buf;
  if (e1[0] !== 1 || e2[0] !== 1) return null;
  const [, p, a] = e1;
  const [, q, b] = e2;
  return p !== q && p >= 0 && q >= 0 && p < l.row.length && q < l.row.length && l.row[p] === b && l.row[q] === a ? [p, q] : null;
}

export function sortedNow(l: Lane): boolean {
  for (let i = 1; i < l.row.length; i++) {
    const a = l.row[i - 1], b = l.row[i];
    if (a < 0 || b < 0 || l.values[a] > l.values[b]) return false;
  }
  return true;
}

// ── the explanation after the finish ──

const WHY: Record<AlgoId | 'mine', (o: OrderId) => Bi> = {
  selection: () => bi('Сортировка выбором на любом входе делает n(n − 1)/2 сравнений: чтобы найти наименьший из оставшихся, она всякий раз просматривает их все.', 'Selection sort makes n(n − 1)/2 comparisons on any input: to find the smallest of the rest, it looks at all of them every time.'),
  insertion: (o) =>
    o === 'nearly'
      ? bi('Сортировке вставками почти нечего сдвигать: каждый элемент уже стоит рядом со своим местом, поэтому на каждый элемент уходит одно-два сравнения, а на весь ряд около n сравнений.', 'Insertion sort has almost nothing to shift: each element already stands near its place, so it costs one or two comparisons, and the whole row about n.')
      : o === 'reversed'
        ? bi('На обратном порядке сортировке вставками приходится сдвигать каждый элемент через всю упорядоченную часть: получается n(n − 1)/2 сравнений, и это её худший случай.', 'On reversed order insertion sort has to shift each element through the whole sorted part: that is n(n − 1)/2 comparisons, its worst case.')
        : bi('Сортировка вставками сдвигает каждый элемент влево, пока он не встанет на место; на случайном порядке это в среднем около n²/4 сравнений.', 'Insertion sort shifts each element left until it is in place; on random order that is on average about n²/4 comparisons.'),
  merge: () => bi('Сортировка слиянием делит ряд пополам до одиночных элементов и сливает половины; уровней деления около log₂ n, и на каждом не больше n сравнений, поэтому на любом входе сравнений не больше n·log₂ n.', 'Merge sort splits the row in half down to single elements and merges the halves; there are about log₂ n levels of splitting, with at most n comparisons on each, so on any input it takes at most n·log₂ n.'),
  quick: () => bi('Быстрая сортировка с опорным элементом из середины делит ряд на части примерно поровну, поэтому ей хватает порядка n·log₂ n сравнений, а переставляет элементы она реже, чем сортировка слиянием.', 'Quicksort with the middle pivot splits the row into roughly equal parts, so on the order of n·log₂ n comparisons are enough, and it moves fewer elements than merge sort.'),
  'quick-first': (o) =>
    o === 'nearly' || o === 'reversed'
      ? bi('Быстрая сортировка с первым элементом в качестве опорного на упорядоченном или обратном ряду всякий раз берёт крайний элемент, поэтому одна из частей оказывается пустой, и сравнений набирается около n²/2.', 'Quicksort with the first pivot on a sorted or reversed row takes an end element every time, and one of the parts is empty: about n²/2 comparisons.')
      : bi('Быстрая сортировка с первым элементом в качестве опорного на случайном ряду делит его примерно поровну и делает порядка n·log₂ n сравнений.', 'Quicksort with the first pivot on a random row splits it roughly evenly and makes on the order of n·log₂ n comparisons.'),
  counting: () => bi('Сортировка подсчётом ни разу не сравнивает элементы: она считает, сколько раз встречается каждое значение, и сразу ставит элементы на места. На небольших целых ключах это около 3n операций.', 'Counting sort does not compare elements at all: it counts how often each value occurs and puts the elements straight into place. On small integer keys that is about 3n operations.'),
  mine: () => bi('Ваша сортировка прошла по такой же дорожке, что и сортировки, встроенные в модель: модель воспроизвела журнал её сравнений и записей.', 'Your sort ran on the same kind of lane as the sorts built into the model: the model replayed the log of its comparisons and writes.'),
};

export function explain(winner: AlgoId | 'mine', loser: AlgoId | 'mine' | null, order: OrderId): Bi {
  const w = WHY[winner](order);
  if (!loser || loser === winner) return w;
  const l = WHY[loser](order);
  return bi(`${w.ru} Последней пришла дорожка «${ALGO_NAME[loser].ru}». ${l.ru}`, `${w.en} The last to arrive was the lane “${ALGO_NAME[loser].en}”. ${l.en}`);
}
