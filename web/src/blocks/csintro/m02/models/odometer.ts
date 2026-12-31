// csintro.odometer — «Одометр» (plan, module 2, lessons 2.2 and 2.3). A
// counter of digit wheels like the mileage counter of a car. The base knob
// changes the wheels from ten digits to two, eight or sixteen; each wheel
// carries its weight (1, 2, 4, 8… in base two). A press of «+1» turns the
// lowest wheel, and when a wheel passes its last digit it goes back to 0 and
// catches the next wheel: the steps show the carry travelling to the left.
// The same number keeps its value when the base changes, so the learner sees
// one number written in four ways. In base sixteen a switch shows the four
// lamps under each wheel: one hexadecimal digit is exactly four bits.

import { bi, fmt, type Bi } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';
import { bitsOf, lamp } from './draw';
import './models.css';

export const MAX = 255;
const DIG = '0123456789ABCDEF';
/** Wheels for each base: enough to show every number from 0 to 255. */
export const WHEELS: Record<number, number> = { 2: 8, 8: 3, 10: 3, 16: 2 };

export const digitsOf = (v: number, base: number): number[] => {
  const n = WHEELS[base];
  return Array.from({ length: n }, (_, k) => Math.floor(v / base ** (n - 1 - k)) % base);
};
export const written = (v: number, base: number): string => digitsOf(v, base).map((d) => DIG[d]).join('');

export interface OS {
  base: number;
  value: number;
  /** Digits shown by the wheels in this frame (during a carry some wheels have turned and others not yet). */
  shown: number[];
  /** Index of the wheel turning in this frame, counted from the right (0 is the lowest), or -1. */
  turning: number;
  /** A carry chip on its way to the wheel with this index (from the right), or -1. */
  carryTo: number;
  group: boolean;
}

function sumLine(v: number, base: number): string {
  const d = digitsOf(v, base);
  const n = d.length;
  return d.map((x, k) => `${x}·${base ** (n - 1 - k)}`).join(' + ') + ` = ${v}`;
}

export function odometerRun(p: Params): Frame<OS>[] {
  const base = Number(p.base ?? 10);
  const value = Math.max(0, Math.min(MAX, Number(p.value ?? 0)));
  const prev = Math.max(0, Math.min(MAX, Number(p.prev ?? value)));
  const group = base === 16 && p.group === true;
  const base0: Omit<OS, 'shown' | 'turning' | 'carryTo'> = { base, value, group };
  const show = (v: number): Frame<OS> => ({
    id: 'show',
    caption: fmt(bi('Счётчик показывает {w}. Каждое колесо умножают на его вес и складывают: {s}.', 'The counter shows {w}. Each wheel is multiplied by its weight and the results are added: {s}.'), { w: written(v, base), s: sumLine(v, base) }),
    focus: 'wheels',
    state: { ...base0, value: v, shown: digitsOf(v, base), turning: -1, carryTo: -1 },
  });
  if (prev === value || value !== prev + 1) return [show(value)];
  // One press of +1: the lowest wheel turns; each wheel that passes its last digit returns to 0 and carries one to the next.
  const n = WHEELS[base];
  const before = digitsOf(prev, base);
  const frames: Frame<OS>[] = [show(prev)];
  const cur = [...before];
  let k = 0;
  for (;;) {
    const idx = n - 1 - k;
    if (cur[idx] === base - 1) {
      cur[idx] = 0;
      frames.push({
        id: `wrap-${k}`,
        caption: fmt(bi('Колесо веса {w} стояло на последней цифре {d}. Дальше цифр на колесе нет, поэтому оно возвращается к 0 и цепляет соседнее колесо слева: в следующий разряд уходит перенос, одна единица.', 'The wheel of weight {w} stood at its last digit {d}. There are no more digits on the wheel, so it goes back to 0 and catches the neighbouring wheel on the left: a carry of one goes into the next place.'), { w: base ** k, d: DIG[base - 1] }),
        focus: 'wheels',
        state: { ...base0, value: prev, shown: [...cur], turning: k, carryTo: k + 1 },
      });
      k++;
    } else {
      cur[idx] += 1;
      frames.push({
        id: `turn-${k}`,
        caption: k === 0
          ? fmt(bi('Младшее колесо, веса 1, поворачивается на одну цифру: {a} → {b}. Остальные колёса стоят.', 'The lowest wheel, of weight 1, turns by one digit: {a} → {b}. The other wheels stay still.'), { a: DIG[before[idx]], b: DIG[cur[idx]] })
          : fmt(bi('Перенос доходит до колеса веса {w}, и оно поворачивается на одну цифру: {a} → {b}. Нового переноса это колесо не даёт, и прибавление закончено.', 'The carry reaches the wheel of weight {w}, and it turns by one digit: {a} → {b}. This wheel gives no new carry, and the addition is done.'), { w: base ** k, a: DIG[before[idx]], b: DIG[cur[idx]] }),
        focus: 'wheels',
        state: { ...base0, value: prev, shown: [...cur], turning: k, carryTo: -1 },
      });
      break;
    }
  }
  frames.push({ ...show(value), id: 'done' });
  return frames;
}

export const odometerScene: Scene<OS> = {
  id: 'csintro.odometer',
  title: bi('Одометр', 'The odometer'),
  summary: bi(
    'Счётчик из колёс с цифрами, как счётчик пробега в машине. Каждое колесо, пройдя последнюю цифру, возвращается к нулю и поворачивает соседнее. Ручка основания меняет число цифр на колесе, и одно и то же число оказывается записано по-разному.',
    'A counter made of digit wheels, like the mileage counter of a car. Each wheel, having passed its last digit, goes back to zero and turns its neighbour. The base knob changes the number of digits on a wheel, and one and the same number is written in different ways.',
  ),
  legend: [
    { cls: 'sw-env', text: bi('колесо, которое поворачивается на этом шаге', 'the wheel that turns at this step') },
    { cls: 'sw-chip', text: bi('перенос: единица, которая уходит в следующий разряд', 'the carry: a one that goes into the next place') },
  ],
  knobs: [
    { id: 'base', label: bi('Основание: сколько цифр на колесе', 'Base: how many digits a wheel has'), kind: 'choice', default: '10', options: [{ id: '2', label: bi('2 цифры', '2 digits') }, { id: '8', label: bi('8 цифр', '8 digits') }, { id: '10', label: bi('10 цифр', '10 digits') }, { id: '16', label: bi('16 цифр', '16 digits') }] },
    { id: 'group', label: bi('Показать четыре лампы под каждой шестнадцатеричной цифрой', 'Show four lamps under each hexadecimal digit'), kind: 'toggle', default: false, when: (p) => String(p.base) === '16' },
    { id: 'value', label: bi('Число на счётчике', 'The number on the counter'), kind: 'range', default: 0, min: 0, max: MAX, step: 1 },
    { id: 'prev', label: bi('Число до прибавления', 'The number before the addition'), kind: 'range', default: 0, hidden: true },
  ],
  actions: [
    { id: 'inc', label: bi('Прибавить 1', 'Add 1'), apply: (p) => ({ ...p, prev: Number(p.value ?? 0), value: Number(p.value ?? 0) + 1 }), when: (p) => Number(p.value ?? 0) < MAX },
    { id: 'reset', label: bi('Сбросить в 0', 'Reset to 0'), apply: (p) => ({ ...p, prev: 0, value: 0 }) },
  ],
  asks: [
    {
      id: 'after-0111',
      prompt: bi('Двоичный счётчик показывает 00000111. Что он покажет, если прибавить единицу?', 'The binary counter shows 00000111. What will it show after adding one?'),
      options: [
        { id: '00001000', text: bi('00001000', '00001000') },
        { id: '00000112', text: bi('00000112', '00000112') },
        { id: '00001111', text: bi('00001111', '00001111') },
        { id: '00000110', text: bi('00000110', '00000110') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'inc' && String(p.base) === '2' && Number(p.prev) === 7,
      resolve: (f) => written((f[f.length - 1].state as OS).value, 2),
      why: bi('Три младших колеса стоят на последней цифре 1. Каждое возвращается к 0 и передаёт перенос дальше, пока перенос не дойдёт до колеса с нулём, и это колесо становится единицей. Цифры 2 на двоичном колесе нет.', 'The three lowest wheels stand at the last digit 1. Each goes back to 0 and passes the carry on, until the carry reaches a wheel with a zero, and that wheel becomes 1. There is no digit 2 on a binary wheel.'),
    },
  ],
  cards: {
    wheels: { title: bi('Колёса', 'The wheels'), what: bi('Каждое колесо — один разряд числа. На колесе столько цифр, сколько говорит основание: две в двоичной записи, десять в десятичной, шестнадцать в шестнадцатеричной, где после 9 идут буквы A, B, C, D, E и F.', 'Each wheel is one place of the number. A wheel has as many digits as the base says: two in binary, ten in decimal, sixteen in hexadecimal, where 9 is followed by the letters A, B, C, D, E and F.'), who: bi('Кнопка «Прибавить 1» поворачивает младшее колесо, а старшие поворачивает перенос.', 'The Add 1 button turns the lowest wheel, and the carry turns the higher ones.'), whoLabel: bi('Что их поворачивает', 'What turns them') },
    weights: { title: bi('Веса разрядов', 'The weights of the places'), what: bi('Под каждым колесом написано, сколько стоит одна его единица. Вес каждого колеса в основание раз больше веса соседа справа: 1, 2, 4, 8 в двоичной записи и 1, 10, 100 в десятичной.', 'Under each wheel is what one unit of it is worth. Each wheel weighs the base times more than its right neighbour: 1, 2, 4, 8 in binary and 1, 10, 100 in decimal.'), who: bi('Веса зависят только от основания и от места колеса.', 'The weights depend only on the base and on the place of the wheel.'), whoLabel: bi('От чего зависят', 'What they depend on') },
    sum: { title: bi('Сумма весов', 'The sum of the weights'), what: bi('Значение числа получается так: цифру каждого колеса умножают на его вес, а произведения складывают. Так любая запись переводится в десятичную.', 'The value of the number is found by multiplying the digit of each wheel by its weight and adding up the products. This turns any notation into decimal.'), who: bi('Сумма пересчитывается после каждого поворота колёс.', 'The sum is recomputed after every turn of the wheels.'), whoLabel: bi('Когда меняется', 'When it changes') },
    chip: { title: bi('Перенос', 'The carry'), what: bi('Перенос — это единица, которая уходит в следующий разряд, когда колесо проходит свою последнюю цифру. Десять единиц младшего разряда десятичного счётчика стоят одну единицу следующего разряда, а в двоичном счётчике для этого хватает двух единиц.', 'The carry is a one that goes into the next place when a wheel passes its last digit. Ten units of the lowest place of a decimal counter are worth one unit of the next place, and in a binary counter two units are enough.'), who: bi('Перенос отдаёт колесо, которое вернулось к нулю.', 'The carry is given by the wheel that went back to zero.'), whoLabel: bi('Кто его отдаёт', 'Who gives it') },
    nibbles: { title: bi('Четыре лампы на цифру', 'Four lamps per digit'), what: bi('Шестнадцать цифр колеса — это все комбинации четырёх ламп. Поэтому каждая шестнадцатеричная цифра записывает четыре бита, а две цифры записывают байт.', 'The sixteen digits of a wheel are all the combinations of four lamps. So each hexadecimal digit writes four bits, and two digits write a byte.'), who: bi('Лампы включает переключатель над схемой, который появляется при основании 16.', 'The lamps are turned on by the switch above the diagram, which appears in base 16.'), whoLabel: bi('Как включить', 'How to turn it on') },
  },
  size: (narrow) => (narrow ? { w: 380, h: 420 } : { w: 860, h: 340 }),
  run: (p) => odometerRun(p),
  draw(g, f, v) {
    const st = f.state;
    const n = st.shown.length;
    const ww = v.narrow ? (n > 4 ? 40 : 70) : n > 4 ? 78 : 110;
    const gap = v.narrow ? 4 : 12;
    const total = n * ww + (n - 1) * gap;
    const x0 = ((v.narrow ? 380 : 860) - total) / 2;
    const y0 = 40;
    const hgt = v.narrow ? 70 : 90;
    const wheels = el('wheels', odometerScene, '');
    const weights = el('weights', odometerScene, '');
    st.shown.forEach((d, i) => {
      const k = n - 1 - i;
      const x = x0 + i * (ww + gap);
      const turning = st.turning === k;
      wheels.append(rect(x, y0, ww, hgt, turning ? 'box-warn' : 'box-proc', 10));
      // the neighbours of the digit on the wheel, faded above and below
      wheels.append(text(x + ww / 2, y0 + 16, DIG[(d + st.base - 1) % st.base], 'dx-small dx-muted dx-mono', 0, 'middle'));
      wheels.append(text(x + ww / 2, y0 + hgt / 2 + 9, DIG[d], `dx-mono ${turning ? 'dx-pop' : ''}`, 0, 'middle'));
      wheels.append(text(x + ww / 2, y0 + hgt - 8, DIG[(d + 1) % st.base], 'dx-small dx-muted dx-mono', 0, 'middle'));
      weights.append(text(x + ww / 2, y0 + hgt + 22, `×${st.base ** k}`, 'dx-small dx-mono', 0, 'middle'));
    });
    // the big digit: scale the font by setting a class on the middle text
    wheels.querySelectorAll('text:not(.dx-small)').forEach((tx) => tx.setAttribute('style', `font-size:${v.narrow ? (n > 4 ? 20 : 28) : 34}px;font-weight:650`));
    g.append(wheels, weights);
    if (st.carryTo >= 0 && st.carryTo < n) {
      const i = n - 1 - st.carryTo;
      const xFrom = x0 + (i + 1) * (ww + gap) + ww / 2, xTo = x0 + i * (ww + gap) + ww / 2;
      g.append(el('chip', odometerScene, '', line([xFrom, y0 - 12], [xTo, y0 - 12], 'wire-dash'), rect(xTo - 11, y0 - 24, 22, 22, 'cs-chip', 11), text(xTo, y0 - 8, '1', 'dx-small dx-mono', 0, 'middle')));
    } else if (st.carryTo >= n) {
      g.append(el('chip', odometerScene, '', rect(x0 - 30, y0 - 24, 22, 22, 'cs-chip-lost', 11), text(x0 - 19, y0 - 8, '1', 'dx-small dx-mono dx-white', 0, 'middle')));
    }
    const sy = y0 + hgt + 56;
    if (st.group) {
      const nib = el('nibbles', odometerScene, '');
      st.shown.forEach((d, i) => {
        const x = x0 + i * (ww + gap);
        bitsOf(d, 4).forEach((b, j) => nib.append(...lamp(x + 14 + j * ((ww - 28) / 3), sy, b === 1, 9), text(x + 14 + j * ((ww - 28) / 3), sy + 24, String(b), 'dx-small dx-mono', 0, 'middle')));
      });
      g.append(nib);
    }
    const ly = st.group ? sy + 60 : sy;
    const sumTxt = sumLine(st.value, st.base);
    g.append(el('sum', odometerScene, '', text(v.narrow ? 16 : x0, ly, sumTxt, 'dx-small dx-mono', v.narrow ? 46 : 0)));
  },
  delta(prev, next, c, p0, p1) {
    if (c.kind === 'param' && c.id === 'base') {
      const val = next[next.length - 1].state.value;
      return fmt(bi('Число осталось тем же, {v}, но теперь на колёсах по {b} цифр, и оно записано как {w}.', 'The number is still {v}, but the wheels now have {b} digits each, and it is written as {w}.'), { v: val, b: String(p1.base), w: written(val, Number(p1.base)) });
    }
    if (c.kind === 'param' && c.id === 'value') return fmt(bi('На счётчике число {v}, и в этой записи оно выглядит как {w}.', 'The counter shows {v}, which in this notation is written as {w}.'), { v: String(p1.value), w: written(Number(p1.value), Number(p1.base)) });
    void prev; void p0;
    return null;
  },
  done: bi('Переключите основание на 2 и прибавляйте по единице от 0 до 16: перенос уходит влево каждый раз, когда колесо проходит единицу, и после 1111 счётчик показывает 10000.', 'Switch the base to 2 and add one at a time from 0 to 16: the carry goes left every time a wheel passes its 1, and after 1111 the counter shows 10000.'),
};

export type { Bi };
