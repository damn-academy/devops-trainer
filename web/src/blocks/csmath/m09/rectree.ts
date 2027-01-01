// csmath.m09.recursion-tree — «Дерево рекурсии» (lesson on divide-and-conquer
// recurrences). The call tree of T(n) = aT(n/b) + f(n) with f(n) = 1, n or n²
// and n = b⁴: level j has aʲ calls on parts of size n/bʲ, and its total work
// is aʲ·f(n/bʲ). The bars on the right compare the levels and show which case
// of the master theorem holds: the work grows towards the leaves, stays the
// same on every level, or sits in the root. The break counts one call per
// level instead of all of them, and every tree seems to put its work in the
// root.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { levelWork, masterCase, type MasterCase } from './logic';
import '../csmath.css';
import './m09.css';

export const LEVELS = 4;

export interface TreeState {
  a: number;
  b: number;
  d: number;
  /** How many levels the frame shows. */
  shown: number;
  work: number[];
  one: boolean;
  kase: MasterCase;
  done: boolean;
}

export function rtParams(p: Params): { a: number; b: number; d: number } {
  const a = Math.max(1, Math.min(4, Math.round(Number(p.a ?? 2))));
  const b = [2, 3, 4].includes(Number(p.b)) ? Number(p.b) : 2;
  const d = [0, 1, 2].includes(Number(p.d ?? 1)) ? Number(p.d ?? 1) : 1;
  return { a, b, d };
}

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).split('').map((c) => SUB[Number(c)]).join('');
const F_NAME = ['1', 'n', 'n²'];
export const fName = (d: number, arg = 'n'): string => (d === 0 ? '1' : d === 1 ? arg : `(${arg})²`);
const dec = (x: number): Bi => bi(x.toFixed(2).replace('.', ','), x.toFixed(2));

/** The answer of the master theorem in words and symbols. */
export function answer(a: number, b: number, d: number): Bi {
  const k = masterCase(a, b, d);
  const e = Math.log(a) / Math.log(b);
  if (k === 'even') return bi(`Θ(${d === 0 ? 'log n' : `${F_NAME[d]} log n`})`, `Θ(${d === 0 ? 'log n' : `${F_NAME[d]} log n`})`);
  if (k === 'root') return bi(`Θ(${F_NAME[d]})`, `Θ(${F_NAME[d]})`);
  const whole = Math.abs(e - Math.round(e)) < 1e-9;
  return whole ? bi(`Θ(n${Math.round(e) === 1 ? '' : Math.round(e) === 2 ? '²' : '³'})`, `Θ(n${Math.round(e) === 1 ? '' : Math.round(e) === 2 ? '²' : '³'})`) : fmt(bi('Θ(n в степени log{b} {a} ≈ {e})', 'Θ(n to the power log{b} {a} ≈ {ee})'), { b: sub(b), a: String(a), e: dec(e).ru, ee: dec(e).en });
}

export function rtRun(p: Params, broken: Set<string>): Frame<TreeState>[] {
  const { a, b, d } = rtParams(p);
  const one = broken.has('one');
  const n = b ** LEVELS;
  const work = one ? Array.from({ length: LEVELS + 1 }, (_, j) => (n / b ** j) ** d) : levelWork(a, b, d, LEVELS);
  const kase = masterCase(a, b, d);
  const st = (shown: number, done = false): TreeState => ({ a, b, d, shown, work, one, kase, done });
  const frames: Frame<TreeState>[] = [];
  for (let j = 0; j <= LEVELS; j++) {
    const calls = a ** j, size = n / b ** j;
    frames.push({
      id: `level-${j}`,
      caption: j === 0
        ? fmt(bi('Корень: один вызов на всех n = {n} элементах. Сам вызов, не считая вложенных, делает f(n) = {f} работы: {w}.', 'The root: one call on all n = {n} items. The call itself, not counting nested ones, does f(n) = {f} work: {w}.'), { n: String(n), f: F_NAME[d], w: String(work[0]) })
        : one
          ? fmt(bi('Уровень {j}: счётчик взял работу одного вызова на части размера {s}, {w}, и забыл, что вызовов на уровне {c}.', 'Level {j}: the counter took the work of one call on a part of size {s}, {w}, and forgot that the level has {c} calls.'), { j: String(j), s: String(size), w: String(work[j]), c: String(calls) })
          : fmt(bi('Уровень {j}: вызовов {c} = {a}{sup}, каждый на части размера {s} = n/{b}{sup} и делает f({s}) = {fs}. Вместе уровень делает {w}.', 'Level {j}: there are {c} = {a}{sup} calls, each on a part of size {s} = n/{b}{sup}, doing f({s}) = {fs}. Together the level does {w}.'), { j: String(j), c: String(calls), a: String(a), b: String(b), sup: ['⁰', '¹', '²', '³', '⁴'][j], s: String(size), fs: String(size ** d), w: String(work[j]) }),
      focus: 'tree',
      state: st(j + 1),
    });
  }
  const ratio = a / b ** d;
  const caseText: Record<MasterCase, Bi> = {
    leaves: fmt(bi('Каждый уровень делает в a/bᵈ = {r} раза больше работы, чем предыдущий: работа растёт к листьям, и почти вся она в листьях. Листьев n в степени log{b} {a}, поэтому T(n) = {ans}.', 'Each level does a/bᵈ = {re} times the work of the one before: the work grows towards the leaves, and almost all of it is in the leaves. There are n to the power log{b} {a} leaves, so T(n) = {ansEn}.'), { r: dec(ratio).ru, re: dec(ratio).en, b: sub(b), a: String(a), ans: answer(a, b, d).ru, ansEn: answer(a, b, d).en }),
    even: fmt(bi('a/bᵈ = 1: каждый уровень делает одну и ту же работу, f(n) = {f}. Уровней около log{b} n, поэтому T(n) = {ans}.', 'a/bᵈ = 1: every level does the same work, f(n) = {f}. There are about log{b} n levels, so T(n) = {ansEn}.'), { f: F_NAME[d], b: sub(b), ans: answer(a, b, d).ru, ansEn: answer(a, b, d).en }),
    root: fmt(bi('Каждый уровень делает в a/bᵈ = {r} от работы предыдущего: работа убывает, и больше всего её в корне. Сумма уровней — геометрическая прогрессия, которую ограничивает первый член, поэтому T(n) = {ans}.', 'Each level does a/bᵈ = {re} of the work of the one before: the work shrinks, and most of it is in the root. The sum of the levels is a geometric series bounded by its first term, so T(n) = {ansEn}.'), { r: dec(ratio).ru, re: dec(ratio).en, ans: answer(a, b, d).ru, ansEn: answer(a, b, d).en }),
  };
  frames.push({
    id: 'case',
    caption: one ? bi('Счётчик видит, что работа одного вызова убывает к листьям, и решает, что вся работа в корне. Но на каждом уровне вызовов в a раз больше, и это нужно умножить: так считать нельзя.', 'The counter sees that the work of one call shrinks towards the leaves and decides that all the work is in the root. But each level has a times more calls, and that must be multiplied in: this way of counting is wrong.') : caseText[kase],
    focus: 'work',
    state: st(LEVELS + 1, true),
  });
  return frames;
}

export const rtScene: Scene<TreeState> = {
  id: 'csmath.m09.recursion-tree',
  title: bi('Дерево рекурсии', 'The recursion tree'),
  summary: bi(
    'Дерево вызовов T(n) = aT(n/b) + f(n) при n = b⁴. Каждый кружок — вызов, число в нём — размер его части. Справа полосы сравнивают работу уровней: длина полосы — сколько работы делают все вызовы уровня.',
    'The call tree of T(n) = aT(n/b) + f(n) with n = b⁴. Each circle is a call, and the number in it is the size of its part. On the right, bars compare the work of the levels: the length of a bar is how much work all calls of the level do.',
  ),
  legend: [
    { cls: 'm9-node', text: bi('вызов и размер его части', 'a call and the size of its part') },
    { cls: 'm9-heavy', text: bi('самый тяжёлый уровень', 'the heaviest level') },
  ],
  knobs: [
    { id: 'a', label: bi('Вызовов на каждом шаге a', 'Calls at each step a'), kind: 'range', default: 2, min: 1, max: 4, step: 1 },
    { id: 'b', label: bi('Во сколько раз уменьшается часть b', 'How many times smaller the part is b'), kind: 'choice', default: '2', options: [{ id: '2', label: bi('2', '2') }, { id: '3', label: bi('3', '3') }, { id: '4', label: bi('4', '4') }] },
    { id: 'd', label: bi('Работа вызова f(n)', 'Work of a call f(n)'), kind: 'choice', default: '1', options: [{ id: '0', label: bi('1', '1') }, { id: '1', label: bi('n', 'n') }, { id: '2', label: bi('n²', 'n²') }] },
  ],
  breaks: [{ id: 'one', label: bi('Считать на уровне работу одного вызова, а не всех', 'Count the work of one call per level, not of all calls') }],
  breakTitle: bi('Сломайте подсчёт', 'Break the count'),
  asks: [
    {
      id: 'four',
      prompt: bi('Сортировка слиянием: два вызова на половинах и работа n, поэтому все уровни равны. Что будет, если вызовов станет четыре, а части останутся половинами?', 'Merge sort: two calls on halves and work n, so all levels are equal. What happens if there are four calls while the parts stay halves?'),
      options: [{ id: 'leaves', text: bi('Работа будет расти к листьям', 'The work will grow towards the leaves') }, { id: 'even', text: bi('Уровни останутся равными', 'The levels will stay equal') }, { id: 'root', text: bi('Работа сосредоточится в корне', 'The work will sit in the root') }],
      trigger: (c, p, broken) => c.kind === 'param' && c.id === 'a' && Number(c.value) === 4 && rtParams(p).a === 2 && rtParams(p).b === 2 && rtParams(p).d === 1 && !broken?.has('one'),
      resolve: (f) => f[f.length - 1].state.kase,
      why: bi('На каждом уровне вызовов вчетверо больше, а каждый делает вдвое меньше работы: уровень делает вдвое больше предыдущего. Листьев 4 в степени log₂ n, то есть n², и T(n) = Θ(n²).', 'Each level has four times the calls, and each call does half the work: a level does twice the work of the one before. There are 4 to the power log₂ n, that is n², leaves, and T(n) = Θ(n²).'),
    },
  ],
  cards: {
    tree: { title: bi('Вызовы', 'The calls'), what: bi('На уровне j вызовов aʲ, каждый на части размера n/bʲ. У листьев части размера 1.', 'Level j has aʲ calls, each on a part of size n/bʲ. At the leaves the parts have size 1.'), who: bi('Ручки a и b.', 'The a and b knobs.'), whoLabel: bi('Что управляет', 'What controls it') },
    work: { title: bi('Работа уровней', 'The work of the levels'), what: bi('Уровень j делает aʲ·f(n/bʲ). Соседние уровни отличаются в a/bᵈ раз: больше 1 — растёт к листьям, равно 1 — поровну, меньше 1 — сосредоточено в корне.', 'Level j does aʲ·f(n/bʲ). Neighbouring levels differ by a factor of a/bᵈ: above 1 the work grows towards the leaves, equal to 1 it is spread evenly, below 1 it sits in the root.'), who: bi('Ручка «Работа вызова f(n)».', 'The Work of a call f(n) knob.'), whoLabel: bi('Что управляет', 'What controls it') },
  },
  firstTouch: 'knob-a',
  autoplay: true,
  size: (nw) => (nw ? { w: 380, h: 470 } : { w: 760, h: 380 }),
  run: rtRun,
  draw(g, f, v) {
    const s = f.state, nw = v.narrow;
    const W = nw ? 380 : 760;
    const treeW = nw ? 360 : 470, rowH = nw ? 52 : 62, y0 = 26;
    const n = s.b ** LEVELS;
    const tree = el('tree', rtScene, f.focus === 'tree' ? 'dx-focus' : '');
    let prev: number[] = [];
    for (let j = 0; j < s.shown && j <= LEVELS; j++) {
      const count = s.a ** j, y = y0 + j * rowH;
      const drawn = Math.min(count, 32);
      const xs: number[] = [];
      for (let i = 0; i < drawn; i++) xs.push(10 + ((i + 0.5) * (treeW - 20)) / drawn);
      const r = Math.max(3, Math.min(13, (treeW - 20) / drawn / 2 - 1));
      if (j > 0 && count <= 32) xs.forEach((x, i) => tree.append(line([prev[Math.floor(i / s.a)] ?? x, y - rowH + r], [x, y - r], 'wire-thin')));
      xs.forEach((x) => tree.append(rect(x - r, y - r, 2 * r, 2 * r, 'm9-node', r)));
      if (r >= 9) xs.forEach((x) => tree.append(text(x, y + 4, String(n / s.b ** j), 'dx-small dx-mono', 0, 'middle')));
      if (count > 32) tree.append(text(treeW / 2, y + r + 12, t(fmt(bi('вызовов {c}, каждый на части {s}', '{c} calls, each on a part of {s}'), { c: String(count), s: String(n / s.b ** j) })), 'dx-small dx-muted', 0, 'middle'));
      prev = xs;
    }
    g.append(tree);
    const workG = el('work', rtScene, f.focus === 'work' ? 'dx-focus' : '');
    const max = Math.max(...s.work);
    const heavy = s.work.indexOf(max);
    const bx = nw ? 10 : treeW + 30, bw = nw ? 200 : W - treeW - 60;
    const by = nw ? y0 + (LEVELS + 1) * rowH - 10 : y0 - 10;
    const bh = nw ? 24 : rowH;
    for (let j = 0; j < s.shown && j <= LEVELS; j++) {
      const y = by + j * bh;
      const len = Math.max(2, (bw * s.work[j]) / max);
      const cls = s.done && j === heavy && s.kase !== 'even' && !s.one ? 'm9-heavy' : 'box box-proc';
      const label = t(fmt(bi('уровень {j}: {w}', 'level {j}: {w}'), { j: String(j), w: String(s.work[j]) }));
      if (nw) {
        workG.append(rect(bx, y + 4, len, 14, cls, 3));
        workG.append(text(bx + bw + 10, y + 15, label, 'dx-small dx-mono'));
      } else {
        workG.append(rect(bx, y + 4, len, 18, cls, 3));
        workG.append(text(bx, y + 36, label, 'dx-small dx-mono'));
      }
    }
    if (s.done) workG.append(text(bx, by + (LEVELS + 1) * bh + (nw ? 18 : 10), s.one ? t(bi('подсчёт неверен', 'the count is wrong')) : `T(n) = ${t(answer(s.a, s.b, s.d))}`, s.one ? 'dx-big dx-errt' : 'dx-big dx-mono', nw ? 360 : bw));
    g.append(workG);
  },
  delta(_p, next, c) {
    const s = next[next.length - 1]?.state;
    if (!s || c.kind !== 'param') return null;
    return fmt(bi('Теперь T(n) = {a}T(n/{b}) + {f}, и работа уровней: {w}.', 'Now T(n) = {a}T(n/{b}) + {f}, and the work of the levels is {w}.'), { a: String(s.a), b: String(s.b), f: F_NAME[s.d], w: s.work.join(', ') });
  },
  done: bi('Поставьте a = 1, b = 2, f(n) = 1: это двоичный поиск, и уровни равны. Затем a = 3, b = 2, f(n) = n: работа растёт к листьям медленнее, чем при a = 4. Включите поломку и посмотрите, почему вызовы уровня нужно считать все.', 'Set a = 1, b = 2, f(n) = 1: this is binary search, and the levels are equal. Then a = 3, b = 2, f(n) = n: the work grows towards the leaves more slowly than with a = 4. Turn the break on and see why all the calls of a level must be counted.'),
};
