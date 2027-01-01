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
      ? bi('Начнём с почти-решения: возьмём квадрат со стороной 17 клеток и два квадрата со стороной 12 клеток. Большой квадрат занимает 289 клеток, а два маленьких квадрата вместе занимают 288 клеток, на одну меньше. Посмотрим, что сделает с этой парой тот же шаг спуска.', 'Start from a near miss: take a square with side 17 cells and two squares with side 12 cells. The big square covers 289 cells, and the two small squares together cover 288, one cell fewer. Let us see what the same step of the descent does to this pair.')
      : bi('Допустим, √2 = a/b, где a и b целые. Тогда a² = 2b²: квадрат со стороной a клеток равен по площади двум квадратам со стороной b. Возьмём a = 17 клеток; тогда b ≈ 12,02, но по допущению b тоже целое. Посмотрим, к чему это приводит.', 'Suppose √2 = a/b with whole a and b. Then a² = 2b²: a square with side a cells has the area of two squares with side b. Take a = 17 cells; then b ≈ 12.02, but by the assumption b is whole too. Let us see where this leads.'),
    focus: 'big',
    state: { a, b, step: 0, whole: true, phase: 'pair' },
  });
  for (let k = 1; k <= 8; k++) {
    frames.push({
      id: `overlap-${k}`,
      caption: fmt(bi('Кладём два квадрата со стороной {b} в противоположные углы большого квадрата. Они перекрываются по квадрату со стороной 2b − a = {o}, а два угловых квадрата со стороной a − b = {c} остаются пустыми. Перекрытие маленькие квадраты покрывают дважды, а пустые углы не покрывают вовсе. Так как общая площадь маленьких квадратов равна площади большого, площадь перекрытия равна площади двух пустых углов.', 'Put two squares with side {b} into opposite corners of the big square. They overlap in a square with side 2b − a = {o}, and two corner squares with side a − b = {c} stay empty. The small squares cover the overlap twice and leave the empty corners uncovered. Since the total area of the small squares equals the area of the big one, the overlap has the same area as the two empty corners.'), { b: fmtN(b), o: fmtN(2 * b - a), c: fmtN(a - b) }),
      focus: 'overlap',
      state: { a, b, step: k, whole: true, phase: 'overlap' },
    });
    [a, b] = descend(a, b);
    const tooSmall = !near && b < 1;
    if (near && a === b) {
      frames.push({
        id: 'stuck',
        caption: fmt(bi('Спуск дошёл до пары со сторонами {a} и {b}. Разность площадей на каждом шаге оставалась равной одной клетке и только меняла знак: 289 − 288, затем 49 − 50, 9 − 8 и 1 − 2. Поэтому спуск остановился не на противоречии, а на квадрате со стороной 1. Значит, почти-решение доказательству не мешает: к противоречию спуск приводит только при точном равенстве a² = 2b².', 'The descent has reached a pair with sides {a} and {b}. At every step the difference of areas stayed one cell and only changed its sign: 289 − 288, then 49 − 50, 9 − 8 and 1 − 2. So the descent stopped at a square with side 1 rather than at a contradiction. A near miss therefore does not undermine the proof: the descent leads to a contradiction only under the exact equality a² = 2b².'), { a: fmtN(a), b: fmtN(b) }),
        focus: 'big',
        state: { a, b, step: k, whole: true, phase: 'pair' },
      });
      break;
    }
    frames.push({
      id: tooSmall ? 'contradiction' : `pair-${k}`,
      caption: tooSmall
        ? fmt(bi('У новой пары стороны {a} и {b}. Сторона маленького квадрата стала меньше одной клетки, а по допущению все стороны целые и положительные. Целого положительного числа меньше 1 не бывает, поэтому допущение привело к противоречию, и √2 нельзя записать дробью a/b с целыми a и b.', 'The new pair has sides {a} and {b}. The side of the small square is now shorter than one cell, while by the assumption all sides are whole and positive. There is no whole positive number less than 1, so the assumption has led to a contradiction, and √2 cannot be written as a fraction a/b with whole a and b.'), { a: fmtN(a), b: fmtN(b) })
        : fmt(bi('Перекрытие становится новым большим квадратом со стороной {a}, а пустые углы становятся новыми маленькими квадратами со стороной {b}. Снова получилась пара, в которой большой квадрат равен по площади двум маленьким. Стороны новой пары тоже целые, потому что 2b − a и a − b получены вычитанием целых чисел, но они меньше прежних сторон.', 'The overlap becomes the new big square with side {a}, and the empty corners become the new small squares with side {b}. Again we have a pair in which the big square has the area of two small ones. The sides of the new pair are whole too, because 2b − a and a − b are differences of whole numbers, but they are smaller than the old sides.'), { a: fmtN(a), b: fmtN(b) }),
      focus: tooSmall ? 'small' : 'big',
      state: { a, b, step: k, whole: !tooSmall, phase: 'pair' },
      ...(tooSmall ? { stop: { tool: t(bi('бесконечный спуск', 'infinite descent')), note: bi('Сторона, которая по допущению целая, оказалась меньше одной клетки.', 'A side that the assumption makes whole turned out shorter than one cell.') } } : {}),
    });
    if (tooSmall) break;
  }
  return frames;
}

export const descentScene: Scene<DState> = {
  // Show first, act later: the walk plays by itself when the model comes into view (UX round of 31.12.2026).
  autoplay: true,
  id: 'csmath.m02.descent',
  title: bi('Бесконечный спуск квадратов', 'The infinite descent of squares'),
  summary: bi(
    'Модель показывает геометрическое доказательство иррациональности √2, которое приписывают Стэнли Тенненбауму. Если бы квадрат с целой стороной a был равен по площади двум квадратам с целой стороной b, то два меньших квадрата, положенные в противоположные углы большого, дали бы меньшую пару с тем же свойством. Шаг повторяется, пока сторона не станет меньше одной клетки, а для целых сторон это невозможно.',
    'The model shows a geometric proof of the irrationality of √2 attributed to Stanley Tennenbaum. If a square with a whole side a had the area of two squares with a whole side b, then the two smaller squares, laid into opposite corners of the big one, would give a smaller pair with the same property. The step repeats until a side becomes shorter than one cell, which is impossible for whole sides.',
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
      prompt: bi('У большого квадрата сторона a, у маленьких квадратов сторона b. Какая сторона получится у перекрытия двух маленьких квадратов?', 'The big square has side a, and the small squares have side b. What side will the overlap of the two small squares have?'),
      options: [{ id: 'o', text: bi('2b − a', '2b − a') }, { id: 'c', text: bi('a − b', 'a − b') }, { id: 'h', text: bi('a/2', 'a/2') }],
      trigger: (c) => c.kind === 'frame' && c.id === 'overlap-1',
      resolve: () => 'o',
      why: bi('Два квадрата со стороной b вместе покрывают по стороне 2b клеток, а сторона большого квадрата a. Лишние 2b − a клеток приходятся на перекрытие. У пустого угла сторона a − b: столько клеток остаётся от стороны a за маленьким квадратом.', 'Together the two squares with side b cover 2b cells along a side, and the side of the big square is a. The excess of 2b − a cells falls into the overlap. An empty corner has side a − b, which is what remains of the side a beyond a small square.'),
    },
  ],
  cards: {
    big: { title: bi('Большой квадрат', 'The big square'), what: bi('Сторона большого квадрата равна a, и по допущению его площадь a² равна 2b², то есть площади двух маленьких квадратов.', 'The big square has side a, and by the assumption its area a² equals 2b², the area of the two small squares.'), who: bi('На каждом шаге большим квадратом становится перекрытие с предыдущего шага.', 'At each step the overlap from the previous step becomes the big square.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
    small: { title: bi('Маленькие квадраты', 'The small squares'), what: bi('Два квадрата со стороной b модель кладёт в противоположные углы большого квадрата.', 'The model lays two squares with side b into opposite corners of the big square.'), who: bi('На каждом шаге маленькими квадратами становятся пустые углы с предыдущего шага.', 'At each step the empty corners from the previous step become the small squares.'), whoLabel: bi('Откуда берутся', 'Where they come from') },
    overlap: { title: bi('Перекрытие и пустые углы', 'The overlap and the empty corners'), what: bi('Маленькие квадраты накрывают перекрытие дважды и не накрывают два угла. Раз общая площадь маленьких квадратов равна площади большого квадрата, перекрытие по площади равно двум пустым углам: (2b − a)² = 2(a − b)².', 'The small squares cover the overlap twice and leave two corners uncovered. Since their total area equals that of the big one, the overlap has the area of the two corners: (2b − a)² = 2(a − b)².'), who: bi('Перекрытие и пустые углы модель строит на каждом шаге.', 'The model builds the overlap and the empty corners at each step.'), whoLabel: bi('Кто строит', 'Who builds them') },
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
