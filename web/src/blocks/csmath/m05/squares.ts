// csmath.m05.squares — «Прямоугольник, нарезанный квадратами» (lesson 5.2).
// A rectangle a × b; every step cuts off the largest squares that fit (one
// division of the Euclidean algorithm: a = q·b + r cuts q squares of side b
// and leaves a b × r strip). The last square, which fills what is left with
// nothing to spare, has side gcd(a, b). The step counter shows that
// neighbouring Fibonacci numbers take the most steps. The break «по одному
// квадрату» is the algorithm by subtraction: one square per step, so 89 × 1
// takes 89 steps instead of one.

import { bi, fmt, pluralRu, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';
import { euclidSteps, gcd } from './logic';
import '../csmath.css';

export interface Sq { x: number; y: number; s: number; step: number }

export interface SquaresState {
  a: number;
  b: number;
  squares: Sq[];
  steps: number;
  g: number;
  done: boolean;
  slow: boolean;
}

/** All the squares in cutting order, each with the step that cuts it (one division, or one subtraction in the slow version). */
export function cutSquares(a: number, b: number, slow: boolean): Sq[] {
  let x = 0, y = 0, w = Math.max(a, b), h = Math.min(a, b);
  const squares: Sq[] = [];
  let step = 0;
  while (w > 0 && h > 0) {
    const s = Math.min(w, h), q = Math.floor(Math.max(w, h) / s);
    for (let i = 0; i < q; i++) {
      if (slow || i === 0) step++;
      squares.push({ x, y, s, step });
      if (w >= h) { x += s; w -= s; } else { y += s; h -= s; }
    }
  }
  return squares;
}

export function squaresRun(p: Params, broken: Set<string>): Frame<SquaresState>[] {
  const a = Math.round(Number(p.a) || 78), b = Math.round(Number(p.b) || 30);
  const slow = broken.has('slow');
  const g = gcd(a, b);
  const squares = cutSquares(a, b, slow);
  const total = squares[squares.length - 1].step;
  const st = (k: number): SquaresState => ({ a, b, squares: squares.filter((q) => q.step <= k), steps: k, g, done: k === total, slow });
  const frames: Frame<SquaresState>[] = [{ id: 'start', caption: fmt(bi('Прямоугольник {a} × {b}. Каждый шаг отрезает от него самые большие квадраты, какие помещаются.', 'A {a} × {b} rectangle. Every step cuts off the largest squares that fit.'), { a: String(Math.max(a, b)), b: String(Math.min(a, b)) }), focus: 'rect', state: st(0) }];
  const divs = euclidSteps(a, b);
  const shown = total <= 14 ? [...Array(total).keys()].map((k) => k + 1) : [1, 2, 3, 4, total - 2, total - 1, total];
  for (const k of shown) {
    const d = divs[Math.min(k, divs.length) - 1];
    const cap = slow
      ? fmt(bi('Шаг {k}: отрезан один квадрат. В медленном варианте каждый шаг вычитает меньшую сторону из большей один раз, поэтому на квадраты одного размера уходит столько шагов, сколько этих квадратов.', 'Step {k}: one square is cut off. In the slow version every step subtracts the shorter side from the longer one once, so squares of one size take as many steps as there are such squares.'), { k: String(k) })
      : d.r > 0
        ? fmt(bi('Шаг {k}: {a} = {q}·{b} + {r}. Отрезано квадратов {b} × {b}: {q}, и остался прямоугольник {b} × {r}. Каждый общий делитель чисел {a} и {b} делит и {r}, поэтому НОД не изменился.', 'Step {k}: {a} = {q}·{b} + {r}. {q} squares of {b} × {b} are cut off, and a {b} × {r} rectangle is left. Every common divisor of {a} and {b} divides {r} as well, so the gcd has not changed.'), { k: String(k), a: String(d.a), b: String(d.b), q: String(d.q), r: String(d.r) })
        : fmt(bi('Шаг {k}: {a} = {q}·{b}, и остаток целиком разрезан на квадраты {b} × {b}. Сторона последнего квадрата и есть НОД({x}, {y}) = {g}.', 'Step {k}: {a} = {q}·{b}, and what is left is cut wholly into squares of {b} × {b}. The side of the last square is gcd({x}, {y}) = {g}.'), { k: String(k), a: String(d.a), b: String(d.b), q: String(d.q), x: String(a), y: String(b), g: String(g) });
    frames.push({ id: `step-${k}`, caption: cap, focus: k === total ? 'last' : 'rect', state: st(k) });
  }
  if (slow) frames[frames.length - 1].caption = fmt(bi('Последний квадрат имеет сторону {g}, как и в обычном варианте, но на это ушло {k} {kn} вместо {d}. Деление с остатком отрезает все одинаковые квадраты за один шаг.', 'The last square has side {g}, as in the usual version, but it took {k} steps instead of {d}. Division with a remainder cuts all equal squares in one step.'), { g: String(g), k: String(total), kn: pluralRu(total, ['шаг', 'шага', 'шагов']), d: String(divs.length) });
  return frames;
}

const pairAct = (id: string, a: number, b: number, ru: string, en: string) => ({ id, label: bi(ru, en), apply: (p: Params) => ({ ...p, a, b }) });

export const squaresScene: Scene<SquaresState> = {
  id: 'csmath.m05.squares',
  title: bi('Прямоугольник, нарезанный квадратами', 'A rectangle cut into squares'),
  summary: bi(
    'Прямоугольник со сторонами a и b. Цвет квадрата говорит, на каком шаге он отрезан: зелёные отрезаны на нечётных шагах, синие на чётных; серая область ещё не разрезана. Последний квадрат обведён красным: его сторона делит обе стороны прямоугольника. Рядом счётчик шагов.',
    'A rectangle with sides a and b. The colour of a square tells at which step it was cut: green ones on odd steps, blue ones on even steps; the grey area is not cut yet. The last square is outlined in red: its side divides both sides of the rectangle. Next to it is the step counter.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('квадраты нечётных шагов', 'squares of odd steps') },
    { cls: 'sw-run', text: bi('квадраты чётных шагов', 'squares of even steps') },
    { cls: 'sw-idle', text: bi('ещё не разрезано', 'not cut yet') },
    { cls: 'sw-err', text: bi('последний квадрат: его сторона — НОД', 'the last square: its side is the gcd') },
  ],
  knobs: [
    { id: 'a', label: bi('Сторона a', 'Side a'), kind: 'range', default: 78, min: 1, max: 89, step: 1 },
    { id: 'b', label: bi('Сторона b', 'Side b'), kind: 'range', default: 30, min: 1, max: 89, step: 1 },
  ],
  actions: [pairAct('fib', 89, 55, 'Соседние числа Фибоначчи: 89 и 55', 'Neighbouring Fibonacci numbers: 89 and 55'), pairAct('round', 80, 50, 'Круглые числа: 80 и 50', 'Round numbers: 80 and 50')],
  breaks: [{ id: 'slow', label: bi('Медленный вариант: по одному квадрату за шаг (вычитание вместо деления)', 'Slow version: one square per step (subtraction instead of division)') }],
  breakTitle: bi('Сломайте алгоритм', 'Break the algorithm'),
  asks: [
    {
      id: 'fib',
      prompt: bi('Стороны 89 и 55. Сколько шагов понадобится, если каждый шаг отрезает все одинаковые квадраты сразу?', 'Sides 89 and 55. How many steps will it take if every step cuts all equal squares at once?'),
      options: [
        { id: 'few', text: bi('Два или три', 'Two or three') },
        { id: 'nine', text: bi('Девять', 'Nine') },
        { id: 'many', text: bi('Больше тридцати', 'More than thirty') },
      ],
      trigger: (c, _p, broken) => c.kind === 'action' && c.id === 'fib' && !broken?.has('slow'),
      resolve: (f) => { const s = f[f.length - 1].state.steps; return s === 9 ? 'nine' : s < 4 ? 'few' : 'many'; },
      why: bi('У соседних чисел Фибоначчи каждый шаг отрезает один квадрат: 89 = 1·55 + 34, 55 = 1·34 + 21, и так до 2 = 2·1. Остатки убывают медленнее всего, поэтому среди чисел до 89 эта пара требует больше всего шагов — девять.', 'With neighbouring Fibonacci numbers every step cuts one square: 89 = 1·55 + 34, 55 = 1·34 + 21, and so on down to 2 = 2·1. The remainders shrink as slowly as possible, so among numbers up to 89 this pair takes the most steps: nine.'),
    },
  ],
  cards: {
    rect: { title: bi('Прямоугольник a × b', 'The a × b rectangle'), what: bi('Стороны — два числа, у которых ищут НОД. Квадрат со стороной d замостит прямоугольник тогда и только тогда, когда d делит обе стороны. Серая часть ещё не разрезана: после шага a = q·b + r остаётся прямоугольник b × r с теми же общими делителями.', 'The sides are the two numbers whose gcd is sought. A square of side d tiles the rectangle if and only if d divides both sides. The grey part is not cut yet: after the step a = q·b + r a b × r rectangle is left, with the same common divisors.'), who: bi('Ручки «Сторона a» и «Сторона b».', 'The knobs Side a and Side b.'), whoLabel: bi('Что управляет', 'What controls it') },
    last: { title: bi('Последний квадрат', 'The last square'), what: bi('Его сторона делит предыдущую сторону без остатка, а значит, и все стороны выше. Это наибольший общий делитель a и b.', 'Its side divides the previous side with nothing left over, and so all the sides above it. It is the greatest common divisor of a and b.'), who: bi('Последний шаг алгоритма.', 'The last step of the algorithm.'), whoLabel: bi('Откуда', 'Where from') },
    steps: { title: bi('Счётчик шагов', 'The step counter'), what: bi('Число делений с остатком. Оно растёт пропорционально числу цифр меньшей стороны, а хуже всего соседние числа Фибоначчи.', 'The number of divisions with a remainder. It grows in proportion to the number of digits of the smaller side, and neighbouring Fibonacci numbers are the worst case.'), who: bi('Считает модель.', 'The model counts.'), whoLabel: bi('Кто считает', 'Who counts') },
  },
  firstTouch: 'act-fib',
  autoplay: true,
  size: (n) => (n ? { w: 380, h: 262 } : { w: 760, h: 330 }),
  run: squaresRun,
  draw(g, f, v) {
    const n = v.narrow, s = f.state;
    const W = Math.max(s.a, s.b), H = Math.min(s.a, s.b);
    const boxW = n ? 340 : 560, boxH = n ? 190 : 290;
    const k = Math.min(boxW / W, boxH / H);
    const x0 = 20, y0 = 14;
    const rc = el('rect', squaresScene, f.focus === 'rect' ? 'dx-focus' : '', rect(x0, y0, W * k, H * k, 'cm-sq-b', 0), text(x0, y0 + H * k + 16, `${W} × ${H}`, 'dx-small dx-mono dx-muted'));
    s.squares.forEach((q) => {
      rc.append(rect(x0 + q.x * k, y0 + q.y * k, q.s * k, q.s * k, q.step % 2 ? 'box box-ok' : 'box box-proc', 0));
      if (q.s * k > 22) rc.append(text(x0 + (q.x + q.s / 2) * k, y0 + (q.y + q.s / 2) * k + 4, String(q.s), 'dx-small dx-mono', 0, 'middle'));
    });
    g.append(rc);
    if (s.done) {
      const q = s.squares[s.squares.length - 1];
      g.append(el('last', squaresScene, f.focus === 'last' ? 'dx-focus' : '', rect(x0 + q.x * k, y0 + q.y * k, Math.max(q.s * k, 3), Math.max(q.s * k, 3), 'box box-err', 0)));
    }
    // Narrow: the counters sit on one line right under the rectangle, so no empty band is left below it.
    const tx = n ? x0 : x0 + boxW + 30, ty = n ? y0 + H * k + 40 : y0 + 30;
    g.append(el('steps', squaresScene, '', text(tx, ty, t(fmt(bi('шагов: {k}', 'steps: {k}'), { k: String(s.steps) })), 'dx-big')));
    if (s.done) g.append(n ? text(tx + 150, ty, t(fmt(bi('НОД = {g}', 'gcd = {g}'), { g: String(s.g) })), 'dx-big dx-mono') : text(tx, ty + 26, t(fmt(bi('НОД = {g}', 'gcd = {g}'), { g: String(s.g) })), 'dx-big dx-mono'));
  },
  delta(_prev, next, c) {
    const b = next[next.length - 1]?.state;
    if (!b || (c.kind !== 'param' && c.kind !== 'action')) return null;
    return fmt(bi('Стороны теперь {a} и {b}: НОД равен {g}, и алгоритм делает {k} {kn}.', 'The sides are now {a} and {b}: the gcd is {g}, and the algorithm makes {k} steps.'), { a: String(b.a), b: String(b.b), g: String(b.g), k: String(b.steps), kn: pluralRu(b.steps, ['шаг', 'шага', 'шагов']) });
  },
  done: bi('Нажмите «Соседние числа Фибоначчи», а потом «Круглые числа» и сравните счётчики. Затем включите медленный вариант и поставьте стороны 89 и 1.', 'Press Neighbouring Fibonacci numbers, then Round numbers, and compare the counters. Then turn on the slow version and set the sides to 89 and 1.'),
};
