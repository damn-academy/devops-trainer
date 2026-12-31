// csmath.m02.descent — «Бесконечный спуск квадратов» (lesson 2.2), the
// geometric proof of the irrationality of √2 attributed to Stanley
// Tennenbaum. Suppose √2 = a/b with whole a and b; then a square of side a has
// the area of two squares of side b. Put the two smaller squares into opposite
// corners of the big one: their overlap is a square of side 2b − a, and the
// two uncovered corners are squares of side a − b. The areas balance, so the
// overlap has the area of the two corners: a smaller pair of whole squares
// with the same property. The model repeats the step until a side would be
// shorter than one cell, which whole sides cannot be.
//
// A second mode starts from the near miss 17 and 12 (289 is one more than
// 2 · 144): the step works the same way, but the difference of ±1 survives
// every step, so the descent stops at sides 1 and 1 instead of breaking.

import { bi, fmt, t } from '../../../core/i18n';
import '../../deep/explainers/explainers.css';
import '../csmath.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../deep/explainers/kit';

export interface DState { a: number; b: number; step: number; whole: boolean; phase: 'pair' | 'overlap'; }

/** One step of the descent: the overlap and the corners of the next picture. */
export const descend = (a: number, b: number): [number, number] => [2 * b - a, a - b];

export function descentRun(p: Params): Frame<DState>[] {
  const near = p.start === 'near';
  let a = 17, b = near ? 12 : 17 / Math.SQRT2;
  const frames: Frame<DState>[] = [];
  const fmtN = (x: number) => (near ? String(Math.round(x)) : x.toFixed(2).replace('.', t(bi(',', '.'))));
  frames.push({
    id: 'start',
    caption: near
      ? bi('Почти-решение: квадрат со стороной 17 клеток и два квадрата со стороной 12. Площадь большого 289, а двух маленьких вместе 288, на одну клетку меньше. Посмотрим, что сделает с этой парой тот же шаг.', 'A near miss: a square with side 17 cells and two squares with side 12. The big one has area 289, the two small ones together 288, one cell less. Let us see what the same step does to this pair.')
      : bi('Допустим, √2 = a/b, где a и b целые. Тогда a² = 2b²: квадрат со стороной a клеток равен по площади двум квадратам со стороной b. Возьмём a = 17 клеток; тогда b ≈ 12,02, но по допущению b тоже целое. Посмотрим, к чему это приводит.', 'Suppose √2 = a/b with whole a and b. Then a² = 2b²: a square with side a cells has the area of two squares with side b. Take a = 17 cells; then b ≈ 12.02, but by the assumption b is whole too. Let us see where this leads.'),
    focus: 'big',
    state: { a, b, step: 0, whole: true, phase: 'pair' },
  });
  for (let k = 1; k <= 8; k++) {
    frames.push({
      id: `overlap-${k}`,
      caption: fmt(bi('Кладём два квадрата со стороной {b} в противоположные углы большого. Они перекрываются квадратом со стороной 2b − a = {o}, а два угла со стороной a − b = {c} остаются пустыми. Площадь большого квадрата равна площади двух маленьких, значит, перекрытие, посчитанное дважды, по площади равно двум пустым углам.', 'Put two squares with side {b} into opposite corners of the big one. They overlap in a square with side 2b − a = {o}, and two corners with side a − b = {c} stay empty. The big square has the area of the two small ones, so the overlap, counted twice, has the area of the two empty corners.'), { b: fmtN(b), o: fmtN(2 * b - a), c: fmtN(a - b) }),
      focus: 'overlap',
      state: { a, b, step: k, whole: true, phase: 'overlap' },
    });
    [a, b] = descend(a, b);
    const tooSmall = !near && b < 1;
    if (near && a === b) {
      frames.push({
        id: 'stuck',
        caption: fmt(bi('Пара дошла до сторон {a} и {b}. Разность площадей на каждом шаге оставалась равной одной клетке, только меняла знак: 289 − 288, затем 49 − 50, 9 − 8, 1 − 2. Поэтому спуск остановился не на противоречии, а на квадрате со стороной 1. Почти-решение не обманывает доказательство: спуск ломается только при точном равенстве.', 'The pair has reached sides {a} and {b}. At every step the difference of areas stayed one cell, only changing its sign: 289 − 288, then 49 − 50, 9 − 8, 1 − 2. So the descent stopped not at a contradiction but at a square with side 1. A near miss does not fool the proof: the descent breaks only with exact equality.'), { a: fmtN(a), b: fmtN(b) }),
        focus: 'big',
        state: { a, b, step: k, whole: true, phase: 'pair' },
      });
      break;
    }
    frames.push({
      id: tooSmall ? 'contradiction' : `pair-${k}`,
      caption: tooSmall
        ? fmt(bi('Новая пара: стороны {a} и {b}. Сторона маленького квадрата стала меньше одной клетки, а по допущению все стороны целые и положительные. Целого положительного числа меньше 1 не бывает: допущение привело к противоречию, значит, √2 нельзя записать дробью a/b.', 'The new pair: sides {a} and {b}. The side of the small square is now shorter than one cell, while by the assumption all sides are whole and positive. There is no whole positive number less than 1: the assumption led to a contradiction, so √2 cannot be written as a fraction a/b.'), { a: fmtN(a), b: fmtN(b) })
        : fmt(bi('Перекрытие становится новым большим квадратом со стороной {a}, а пустые углы — новыми маленькими со стороной {b}. Это снова пара, где большой квадрат равен двум маленьким, и стороны снова целые, потому что 2b − a и a − b — разности целых чисел. Но они меньше прежних.', 'The overlap becomes the new big square with side {a}, and the empty corners the new small ones with side {b}. This is again a pair where the big square equals two small ones, and the sides are again whole, because 2b − a and a − b are differences of whole numbers. But they are smaller than before.'), { a: fmtN(a), b: fmtN(b) }),
      focus: tooSmall ? 'small' : 'big',
      state: { a, b, step: k, whole: !tooSmall, phase: 'pair' },
      ...(tooSmall ? { stop: { tool: t(bi('бесконечный спуск', 'infinite descent')), note: bi('Целая сторона меньше одной клетки.', 'A whole side shorter than one cell.') } } : {}),
    });
    if (tooSmall) break;
  }
  return frames;
}

export const descentScene: Scene<DState> = {
  id: 'csmath.m02.descent',
  title: bi('Бесконечный спуск квадратов', 'The infinite descent of squares'),
  summary: bi(
    'Геометрическое доказательство иррациональности √2, которое приписывают Стэнли Тенненбауму. Если бы квадрат с целой стороной a был равен по площади двум квадратам с целой стороной b, то два меньших квадрата, положенные в противоположные углы большого, дали бы меньшую пару с тем же свойством. Шаг повторяется, пока сторона не станет меньше одной клетки, а для целых сторон это невозможно.',
    'A geometric proof of the irrationality of √2 attributed to Stanley Tennenbaum. If a square with a whole side a had the area of two squares with a whole side b, then the two smaller squares, laid into opposite corners of the big one, would give a smaller pair with the same property. The step repeats until a side becomes shorter than one cell, which is impossible for whole sides.',
  ),
  legend: [
    { cls: 'sw-warn', text: bi('перекрытие двух маленьких квадратов', 'the overlap of the two small squares') },
    { cls: 'sw-ok', text: bi('пустые углы большого квадрата', 'the empty corners of the big square') },
  ],
  knobs: [
    { id: 'start', label: bi('С чего начать', 'Where to start'), kind: 'choice', default: 'assume', options: [{ id: 'assume', label: bi('Допущение: √2 = a/b с целыми a и b', 'The assumption: √2 = a/b with whole a and b') }, { id: 'near', label: bi('Почти-решение 17 и 12', 'The near miss 17 and 12') }] },
  ],
  asks: [
    {
      id: 'next',
      prompt: bi('Большой квадрат со стороной a, маленькие со стороной b. Какой стороны получится перекрытие двух маленьких квадратов?', 'A big square with side a, small ones with side b. What will the side of the overlap of the two small squares be?'),
      options: [{ id: 'o', text: bi('2b − a', '2b − a') }, { id: 'c', text: bi('a − b', 'a − b') }, { id: 'h', text: bi('a/2', 'a/2') }],
      trigger: (c) => c.kind === 'frame' && c.id === 'overlap-1',
      resolve: () => 'o',
      why: bi('Два квадрата со стороной b вместе покрывают по стороне 2b клеток, а сторона большого квадрата a. Лишнее, 2b − a, приходится на перекрытие. Пустой угол имеет сторону a − b: это то, что остаётся от стороны a за маленьким квадратом.', 'Together the two squares with side b cover 2b cells along a side, and the side of the big square is a. The excess, 2b − a, falls into the overlap. An empty corner has side a − b: what remains of the side a beyond a small square.'),
    },
  ],
  cards: {
    big: { title: bi('Большой квадрат', 'The big square'), what: bi('Квадрат со стороной a. По допущению его площадь a² равна 2b², то есть площади двух маленьких квадратов.', 'The square with side a. By the assumption its area a² equals 2b², the area of the two small squares.'), who: bi('На каждом шаге им становится перекрытие предыдущего шага.', 'At each step the overlap of the previous step becomes it.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
    small: { title: bi('Маленькие квадраты', 'The small squares'), what: bi('Два квадрата со стороной b, положенные в противоположные углы большого.', 'Two squares with side b laid into opposite corners of the big one.'), who: bi('На каждом шаге ими становятся пустые углы предыдущего шага.', 'At each step the empty corners of the previous step become them.'), whoLabel: bi('Откуда берутся', 'Where they come from') },
    overlap: { title: bi('Перекрытие и пустые углы', 'The overlap and the empty corners'), what: bi('Маленькие квадраты накрывают перекрытие дважды и не накрывают два угла. Раз их общая площадь равна площади большого, перекрытие по площади равно двум углам: (2b − a)² = 2(a − b)².', 'The small squares cover the overlap twice and leave two corners uncovered. Since their total area equals that of the big one, the overlap has the area of the two corners: (2b − a)² = 2(a − b)².'), who: bi('Их строит модель на каждом шаге.', 'The model builds them at each step.'), whoLabel: bi('Кто строит', 'Who builds them') },
  },
  size: (n) => (n ? { w: 380, h: 440 } : { w: 860, h: 380 }),
  run: (p) => descentRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const { a, b, phase } = f.state;
    const box = n ? 300 : 320;
    const s = box / Math.max(a, 1);
    const x0 = n ? 40 : 60, y0 = n ? 30 : 30;
    g.append(el('big', descentScene, '', rect(x0, y0, a * s, a * s, 'box', 2)));
    // a cell grid hint along the edge
    for (let k = 0; k <= Math.floor(a); k++) g.append(rect(x0 + k * s - 0.5, y0 + a * s + 4, 1, 6, 'box-kernel', 0));
    if (phase === 'overlap') {
      const sm = el('small', descentScene, '');
      sm.append(rect(x0, y0, b * s, b * s, 'box-proc', 2));
      sm.append(rect(x0 + (a - b) * s, y0 + (a - b) * s, b * s, b * s, 'box-proc', 2));
      g.append(sm);
      const ov = el('overlap', descentScene, 'dx-pop');
      ov.append(rect(x0 + (a - b) * s, y0 + (a - b) * s, (2 * b - a) * s, (2 * b - a) * s, 'box-warn', 2));
      ov.append(rect(x0 + b * s, y0, (a - b) * s, (a - b) * s, 'box-ok', 2));
      ov.append(rect(x0, y0 + b * s, (a - b) * s, (a - b) * s, 'box-ok', 2));
      ov.append(text(x0 + (a - b + (2 * b - a) / 2) * s, y0 + (a - b + (2 * b - a) / 2) * s + 4, '2b − a', 'dx-small', 0, 'middle'));
      ov.append(text(x0 + (b + (a - b) / 2) * s, y0 + ((a - b) / 2) * s + 4, 'a − b', 'dx-small', 0, 'middle'));
      ov.append(text(x0 + ((a - b) / 2) * s, y0 + (b + (a - b) / 2) * s + 4, 'a − b', 'dx-small', 0, 'middle'));
      g.append(ov);
    }
    const tx = n ? 40 : 440, ty = n ? 380 : 60;
    const num = (x: number) => (Number.isInteger(x) ? String(x) : x.toFixed(2));
    g.append(text(tx, ty, `a = ${num(a)}, b = ${num(b)}`, 'dx-big dx-mono'));
    g.append(text(tx, ty + 26, `${t(bi('шаг', 'step'))} ${f.state.step}`, 'dx-small dx-muted'));
    if (!n) g.append(text(tx, ty + 60, t(bi('a² − 2b² = ', 'a² − 2b² = ')) + num(Math.round((a * a - 2 * b * b) * 100) / 100), 'dx-small dx-mono'));
  },
  done: bi('Сравните два режима. При допущении о целых сторонах спуск ломается на противоречии, а почти-решение 17 и 12 спускается до квадрата со стороной 1, сохраняя разность в одну клетку.', 'Compare the two modes. Under the assumption of whole sides the descent breaks on a contradiction, while the near miss 17 and 12 descends to a square with side 1, keeping a difference of one cell.'),
};
