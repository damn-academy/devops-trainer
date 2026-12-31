// csmath.m00.floats — «Плотность чисел с плавающей точкой» (lesson 0.7). A
// line with a mark at every non-negative number a toy floating-point format
// can store: zero and (1 + f/2ᵐ)·2ᴱ, with m mantissa bits and e exponent
// bits. The marks crowd near zero and thin out further away, because each
// power of two holds the same number of marks. The learner chooses a number
// to store (0.1, 0.2, 0.3 or 0.7) and sees the mark it lands on and the
// error; the mode «0,1 + 0,2» stores both numbers, adds the stored values,
// stores the sum and compares it with the stored 0.3.

import { bi, pluralRu, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { floatValues, gapAt, nearestFloat } from './logic';
import './plane-legend.css';

export interface FloatState {
  m: number;
  e: number;
  values: number[];
  x: number;
  stored: number;
  err: number;
  sum: boolean;
  /** In the sum mode: stored 0.1, stored 0.2, their sum stored again, and stored 0.3. */
  a: number;
  b: number;
  ab: number;
  c: number;
  zoom: boolean;
}

const r = (v: number, d = 5) => Math.round(v * 10 ** d) / 10 ** d;
const ru = (v: number, d = 5) => String(r(v, d)).replace('.', ',');
const en = (v: number, d = 5) => String(r(v, d));

export function floatRun(p: Record<string, unknown>): Frame<FloatState>[] {
  const m = Math.round(Number(p.m) || 2);
  const e = Math.round(Number(p.e) || 3);
  const values = floatValues(m, e);
  const x = Number(p.x) || 0.1;
  const near = (v: number) => nearestFloat(values, v).v;
  const s = nearestFloat(values, x);
  const a = near(0.1), b = near(0.2), c = near(0.3);
  const ab = near(a + b);
  return [{ id: 'now', caption: bi('Модель в текущем состоянии.', 'The model in its current state.'), state: { m, e, values, x, stored: s.v, err: s.err, sum: p.mode === 'sum', a, b, ab, c, zoom: !!p.zoom } }];
}

export const floatsModel: PlaneModel<FloatState> = {
  id: 'csmath.m00.floats',
  block: 'csmath',
  title: bi('Плотность чисел с плавающей точкой', 'How dense floating-point numbers are'),
  summary: bi(
    'Модель показывает прямую от 0 до 4, а серые чёрточки на ней отмечают все неотрицательные числа, которые можно записать в маленьком формате с плавающей точкой. Число в таком формате равно (1 + f/2ᵐ)·2ᴱ, где m — число битов мантиссы, а показатель E берётся из небольшого диапазона, который задают биты порядка. Коричневая точка обозначает число, которое вы хотите сохранить, а красная чёрточка показывает отметку, в которую оно попадёт на самом деле. В режиме «Складывает 0,1 и 0,2» модель складывает два сохранённых числа и сравнивает сумму с сохранённым 0,3.',
    'A line from 0 to 4 with grey ticks on it: all the non-negative numbers a small floating-point format can write. A number in this format equals (1 + f/2ᵐ)·2ᴱ, where m is the number of mantissa bits and the exponent E comes from a small range set by the exponent bits. The brown point is the number you want to store, and the red tick is the mark it actually lands on. In the mode Adds 0.1 and 0.2 the model adds the two stored numbers and compares the sum with the stored 0.3.',
  ),
  concepts: ['csmath.floating-point', 'csmath.binary'],
  knobs: [
    { id: 'mode', label: bi('Что делает модель', 'What the model does'), kind: 'choice', default: 'one', options: [{ id: 'one', label: bi('Сохраняет одно число', 'Stores one number') }, { id: 'sum', label: bi('Складывает 0,1 и 0,2', 'Adds 0.1 and 0.2') }] },
    { id: 'm', label: bi('Битов мантиссы m', 'Mantissa bits m'), kind: 'range', default: 2, min: 1, max: 6, step: 1 },
    { id: 'e', label: bi('Битов порядка', 'Exponent bits'), kind: 'range', default: 3, min: 2, max: 3, step: 1 },
    { id: 'x', label: bi('Какое число сохранить', 'Which number to store'), kind: 'choice', default: '0.1', options: ['0.1', '0.2', '0.3', '0.7', '0.75', '3.3'].map((v) => ({ id: v, label: bi(v.replace('.', ','), v) })), when: (p) => p.mode !== 'sum' },
    { id: 'zoom', label: bi('Показать только отрезок от 0 до 0,5', 'Show only the piece from 0 to 0.5'), kind: 'toggle', default: false },
  ],
  cards: {
    pl: {
      title: bi('Прямая с отметками формата', 'The line with the marks of the format'),
      what: bi('Между соседними степенями двойки (от 1/4 до 1/2, от 1/2 до 1, от 1 до 2…) у формата одинаковое число отметок, 2^m. Отрезки удваиваются, а отметок в них столько же, поэтому вдали от нуля отметки редеют.', 'Between neighbouring powers of two (from 1/4 to 1/2, from 1/2 to 1, from 1 to 2…) the format has the same number of marks, 2^m. The pieces double while the number of marks stays the same, so the marks thin out away from zero.'),
      who: bi('Число отметок задают ручки «Битов мантиссы» и «Битов порядка».', 'The knobs Mantissa bits and Exponent bits set the marks.'),
      whoLabel: bi('Что меняет отметки', 'What changes the marks'),
    },
  },
  legend: [
    { cls: 'pl-fam-muted', text: bi('числа, которые формат может записать', 'the numbers the format can write') },
    { cls: 'pl-fam-accent', text: bi('число, которое вы хотите сохранить', 'the number you want to store') },
    { cls: 'pl-fam-error', text: bi('отметка, в которую число попадёт', 'the mark the number lands on') },
  ],
  asks: [
    {
      id: 'sum',
      prompt: bi('В формате с двумя битами мантиссы и тремя битами порядка модель сохраняет 0,1 и 0,2, складывает сохранённые числа и сохраняет сумму. Совпадёт ли результат с сохранённым 0,3?', 'In a format with two mantissa bits and three exponent bits the model stores 0.1 and 0.2, adds the stored numbers and stores the sum. Will the result match the stored 0.3?'),
      options: [
        { id: 'no', text: bi('Нет: сумма попадёт в соседнюю отметку', 'No: the sum lands on a neighbouring mark') },
        { id: 'yes', text: bi('Да: 0,1 + 0,2 = 0,3, значит, и отметки совпадут', 'Yes: 0.1 + 0.2 = 0.3, so the marks will match') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'mode' && c.value === 'sum' && Number(p.m) === 2 && Number(p.e) === 3,
      resolve: (f) => (f[0].state.ab === f[0].state.c ? 'yes' : 'no'),
      why: bi('Ни 0,1, ни 0,2 не лежат на отметках: 0,1 сохраняется как 0,09375, а 0,2 как 0,1875. Их сумма 0,28125 стоит посередине между отметками 0,25 и 0,3125, и по правилу округления к чётной мантиссе округляется к 0,25, а само 0,3 округляется к 0,3125. С 53 битами мантиссы, как в Python, отметки стоят в миллионы миллиардов раз гуще, но картина та же: 0.1 + 0.2 даёт 0.30000000000000004.', 'Neither 0.1 nor 0.2 lies on a mark: 0.1 is stored as 0.09375 and 0.2 as 0.1875. Their sum 0.28125 sits halfway between the marks 0.25 and 0.3125, and the rule of rounding to an even mantissa sends it to 0.25, while 0.3 itself rounds to 0.3125. With 53 mantissa bits, as in Python, the marks are millions of billions of times denser, but the picture is the same: 0.1 + 0.2 gives 0.30000000000000004.'),
    },
  ],
  tasks: [
    { id: 'exact', label: bi('Найдите число из списка, которое формат хранит без ошибки при любых ручках.', 'Find the number in the list that the format stores without error whatever the knobs.'), check: { when: 'plane.values.err = 0 && plane.values.sum = 0' }, hint: bi('Без ошибки хранятся только суммы степеней двойки, которые помещаются в мантиссу.', 'Only sums of powers of two that fit into the mantissa are stored without error.') },
    { id: 'dense', label: bi('Добейтесь, чтобы 0,1 хранилось с ошибкой меньше 0,002.', 'Make 0.1 be stored with an error below 0.002.'), check: { when: 'plane.values.x = 0.1 && plane.values.err < 0.002 && plane.values.sum = 0' }, hint: bi('Увеличьте число битов мантиссы ручкой «Битов мантиссы m».', 'Raise the number of mantissa bits with the Mantissa bits m knob.') },
  ],
  run: (p) => floatRun(p),
  size: (n) => (n ? { w: 360, h: 220 } : { w: 680, h: 240 }),
  plane: (f) => {
    const s = f.state;
    const hi = s.zoom ? 0.5 : 4;
    const vals = s.values.filter((v) => v <= hi + 1e-9);
    const items: PlaneItem[] = [
      { t: 'segment', a: [0, 0], b: [hi, 0], fam: 'muted' },
      ...vals.map((v): PlaneItem => ({ t: 'segment', a: [v, -0.25], b: [v, 0.25], fam: 'muted' })),
    ];
    if (s.sum) {
      items.push({ t: 'segment', a: [s.ab, -0.6], b: [s.ab, 0.6], fam: 'error', label: `0.1+0.2 → ${en(s.ab)}` });
      items.push({ t: 'segment', a: [s.c, -0.45], b: [s.c, 0.45], fam: 'model', label: `0,3 → ${en(s.c)}` });
      items.push({ t: 'point', at: [0.3, 0], fam: 'accent', label: '0.3' });
    } else {
      items.push({ t: 'segment', a: [s.stored, -0.55], b: [s.stored, 0.55], fam: 'error', label: en(s.stored) });
      items.push({ t: 'point', at: [s.x, 0], fam: 'accent', label: String(s.x) });
    }
    return { props: { x: [-hi * 0.03, hi * 1.03], y: [-1, 1], grid: false, axes: false, numbers: false, items: [...items, ...[0, hi / 4, hi / 2, (3 * hi) / 4, hi].map((v): PlaneItem => ({ t: 'label', at: [v, -0.8], text: en(v, 3), fam: 'muted' }))] } };
  },
  values: (f) => {
    const s = f.state;
    return { count: s.values.length, x: s.x, stored: s.stored, err: s.err < 1e-12 ? 0 : s.err, gap: gapAt(s.values, s.sum ? 0.3 : s.x), sum: s.sum ? 1 : 0, match: s.ab === s.c ? 1 : 0 };
  },
  describe: (f) => {
    const s = f.state;
    if (s.sum)
      return bi(
        `Число 0,1 хранится как ${ru(s.a)}, число 0,2 хранится как ${ru(s.b)}, их сумма сохраняется как ${ru(s.ab)}, а число 0,3 сохраняется как ${ru(s.c)}. ${s.ab === s.c ? 'Отметки суммы и числа 0,3 совпали.' : 'Отметки суммы и числа 0,3 разные, поэтому сравнение на равенство даст ответ «нет».'}`,
        `0.1 is stored as ${en(s.a)}, 0.2 as ${en(s.b)}; their sum is stored as ${en(s.ab)}, and 0.3 as ${en(s.c)}. ${s.ab === s.c ? 'The marks match.' : 'The marks differ, so a comparison for equality says no.'}`,
      );
    const tail: Bi = s.err < 1e-12 ? bi('без ошибки', 'without error') : bi(`с ошибкой ${ru(s.err)}`, `with an error of ${en(s.err)}`);
    return bi(
      `В формате ${s.m} ${pluralRu(s.m, ['бит', 'бита', 'битов'])} мантиссы и ${s.e} ${pluralRu(s.e, ['бит', 'бита', 'битов'])} порядка, и он записывает ${s.values.length} ${pluralRu(s.values.length, ['неотрицательное число', 'неотрицательных числа', 'неотрицательных чисел'])}. Число ${ru(s.x)} сохраняется как ${ru(s.stored)}, ${tail.ru}.`,
      `A format with ${s.m} mantissa bits and ${s.e} exponent bits writes ${s.values.length} non-negative numbers. The number ${en(s.x)} is stored as ${en(s.stored)}, ${tail.en}.`,
    );
  },
  delta: (prev, next, c) => {
    if (c.kind !== 'param') return null;
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.id === 'm') return bi(`Число битов мантиссы изменилось с ${a.m} на ${b.m}: между соседними степенями двойки теперь ${2 ** b.m} ${pluralRu(2 ** b.m, ['отметка', 'отметки', 'отметок'])} вместо ${2 ** a.m}, и ошибка хранения изменилась с ${ru(a.err)} на ${ru(b.err)}.`, `There are now ${b.m} mantissa bits instead of ${a.m}: between neighbouring powers of two there are now ${2 ** b.m} marks instead of ${2 ** a.m}, and the storage error changed from ${en(a.err)} to ${en(b.err)}.`);
    if (c.id === 'e') return bi(`Число битов порядка стало равно ${b.e}. ${b.e > a.e ? 'Теперь формат дотягивается до чисел, которые лежат ближе к нулю' : 'Теперь формат не дотягивается до чисел так близко к нулю, как раньше'}, и всего на прямой ${b.values.length} ${pluralRu(b.values.length, ['отметка', 'отметки', 'отметок'])}.`, `There are now ${b.e} exponent bits: the format ${b.e > a.e ? 'reaches closer to zero' : 'no longer reaches as close to zero'}, with ${b.values.length} marks in all.`);
    if (c.id === 'zoom') return b.zoom ? bi('Видна только часть прямой от 0 до 0,5: здесь отметки стоят гуще всего.', 'Only the piece from 0 to 0.5 is visible: here the marks stand densest.') : bi('Снова видна вся прямая от 0 до 4.', 'The whole line from 0 to 4 is visible again.');
    return null;
  },
  done: bi('Поставьте 1 бит мантиссы и включите отрезок от 0 до 0,5, а потом увеличивайте число битов мантиссы: отметки становятся гуще, и 0,1 подбирается к ближайшей из них, но никогда не попадает на неё, потому что 1/10 не записывается конечной двоичной дробью.', 'Set 1 mantissa bit and show the piece from 0 to 0.5, then raise the bits: the marks get denser, and 0.1 creeps up to the nearest of them but never lands on one, because 1/10 has no finite binary expansion.'),
};
