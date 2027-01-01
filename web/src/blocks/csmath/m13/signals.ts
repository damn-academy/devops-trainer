// csmath.m13.signals — «Функции как векторы» (lesson 13.5). Two functions f
// and g on the interval [−2; 2] are added and scaled point by point, just as
// lists of numbers are, so a·f + b·g is a function again. The toggle
// «Показать отсчёты» samples the functions at nine points: a function
// becomes a list of nine numbers, a vector. The knob «Какие функции взяты»
// picks the pair from a set: any functions, functions with f(0) = 0, or
// functions with f(0) = 1. The first two sets keep every combination inside;
// the last one does not, because 1 + 1 = 2, so it is not a subspace. The
// break «Складывать с прибавкой 1» replaces addition by f ⊕ g = f + g + 1,
// and then the zero function stops being zero.

import { bi, type Bi } from '../../../core/i18n';
import type { Frame } from '../../deep/explainers/kit';
import type { PlaneModel } from '../../../engine/plane/model';
import type { PlaneItem } from '../../../engine/scene/plane';
import { num } from './logic';
import '../m00/plane-legend.css';

type Fn = (x: number) => number;

interface Family {
  f: Fn;
  g: Fn;
  fTex: string;
  gTex: string;
  name: Bi;
  closed: boolean;
}

export const FAMILIES: Record<string, Family> = {
  any: { f: (x) => x * x - 1, g: (x) => Math.sin((Math.PI * x) / 2), fTex: 'x² − 1', gTex: 'sin(πx/2)', name: bi('любые функции на [−2; 2]', 'any functions on [−2; 2]'), closed: true },
  zero: { f: (x) => x * x, g: (x) => x, fTex: 'x²', gTex: 'x', name: bi('функции с f(0) = 0', 'functions with f(0) = 0'), closed: true },
  one: { f: (x) => 1 + x, g: (x) => 1 - (x * x) / 2, fTex: '1 + x', gTex: '1 − x²/2', name: bi('функции с f(0) = 1', 'functions with f(0) = 1'), closed: false },
};

export const SAMPLES = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];

export interface SignalsState {
  family: string;
  a: number;
  b: number;
  h0: number;
  h1: number;
  samples: number[];
  show: boolean;
  plusOne: boolean;
}

/** The combination a·f + b·g of the family, with the broken addition when asked. */
export function combine(family: string, a: number, b: number, plusOne = false): Fn {
  const F = FAMILIES[family] ?? FAMILIES.any;
  return (x) => a * F.f(x) + b * F.g(x) + (plusOne ? 1 : 0);
}

export function signalsRun(p: Record<string, unknown>, broken: Set<string> = new Set()): Frame<SignalsState>[] {
  const family = FAMILIES[String(p.family)] ? String(p.family) : 'any';
  const a = Number(p.a), b = Number(p.b);
  const plusOne = broken.has('plus-one');
  const h = combine(family, a, b, plusOne);
  const r = (x: number) => Math.round(x * 1e9) / 1e9;
  return [{ id: 'now', caption: bi('Выберите набор функций и коэффициенты a и b: бирюзовая кривая — комбинация a·f + b·g. Красная точка на вертикальной оси показывает её значение при x = 0, и по ней видно, остаётся ли комбинация в выбранном наборе.', 'Choose a set of functions and the coefficients a and b: the teal curve is the combination a·f + b·g. The red point on the vertical axis shows its value at x = 0, and it tells whether the combination stays in the chosen set.'), state: { family, a, b, h0: r(h(0)), h1: r(h(1)), samples: SAMPLES.map((x) => r(h(x))), show: !!p.samples, plusOne } }];
}

const coef = (id: string, ru: string, en: string) => ({ id, label: bi(ru, en), kind: 'range' as const, default: 1, min: -2, max: 2, step: 0.5, group: bi('Коэффициенты', 'Coefficients') });

export const signalsModel: PlaneModel<SignalsState> = {
  id: 'csmath.m13.signals',
  block: 'csmath',
  title: bi('Функции как векторы', 'Functions as vectors'),
  summary: bi(
    'Две функции f и g на отрезке от −2 до 2 нарисованы коричневым, их комбинация a·f + b·g — бирюзовым. Функции складывают и умножают на число в каждой точке отдельно, как координаты списка, поэтому комбинация — снова функция. Переключатель «Показать отсчёты» берёт значения в девяти точках, и функция становится списком из девяти чисел. Красная точка на вертикальной оси — значение комбинации при x = 0: по ней видно, остаётся ли комбинация в выбранном наборе функций.',
    'Two functions f and g on the interval from −2 to 2 are drawn in brown, their combination a·f + b·g in teal. Functions are added and multiplied by a number at each point separately, like the coordinates of a list, so the combination is a function again. The toggle Show samples takes the values at nine points, and the function becomes a list of nine numbers. The red point on the vertical axis is the value of the combination at x = 0: it shows whether the combination stays in the chosen set of functions.',
  ),
  concepts: ['csmath.vector-space', 'csmath.subspace'],
  knobs: [
    { id: 'family', label: bi('Какие функции взяты', 'Which functions are taken'), kind: 'choice', default: 'any', options: [{ id: 'any', label: bi('любые: f = x² − 1, g = sin(πx/2)', 'any: f = x² − 1, g = sin(πx/2)') }, { id: 'zero', label: bi('с условием f(0) = 0: f = x², g = x', 'with f(0) = 0: f = x², g = x') }, { id: 'one', label: bi('с условием f(0) = 1: f = 1 + x, g = 1 − x²/2', 'with f(0) = 1: f = 1 + x, g = 1 − x²/2') }] },
    coef('a', 'Коэффициент a при f', 'Coefficient a of f'),
    coef('b', 'Коэффициент b при g', 'Coefficient b of g'),
    { id: 'samples', label: bi('Показать отсчёты: значения в девяти точках', 'Show samples: the values at nine points'), kind: 'toggle', default: false },
  ],
  breaks: [{ id: 'plus-one', label: bi('Складывать функции с прибавкой 1: f ⊕ g = f + g + 1', 'Add functions with an extra 1: f ⊕ g = f + g + 1') }],
  breakTitle: bi('Сломать сложение', 'Break the addition'),
  cards: {},
  legend: [
    { cls: 'pl-fam-accent', text: bi('функции f и g', 'the functions f and g') },
    { cls: 'pl-fam-model', text: bi('комбинация a·f + b·g', 'the combination a·f + b·g') },
    { cls: 'pl-fam-error', text: bi('значение комбинации при x = 0', 'the value of the combination at x = 0') },
  ],
  asks: [
    {
      id: 'one-plus-one',
      prompt: bi('Вы видели, что у функций с f(0) = 0 комбинация тоже проходит через ноль. Теперь вы выбираете набор функций с условием f(0) = 1, а коэффициенты равны a = 1 и b = 1. Красная точка на вертикальной оси покажет значение суммы f + g при x = 0. На какой высоте она окажется и останется ли сумма в наборе?', 'You saw that for functions with f(0) = 0 the combination also passes through zero. Now you choose the set of functions with f(0) = 1, and the coefficients are a = 1 and b = 1. The red point on the vertical axis will show the value of the sum f + g at x = 0. At what height will it be, and will the sum stay in the set?'),
      options: [
        { id: 'two', text: bi('На высоте 2: значения складываются, и сумма выпадает из набора', 'At height 2: the values add up, and the sum falls out of the set') },
        { id: 'one', text: bi('На высоте 1: сумма функций набора остаётся в наборе', 'At height 1: the sum of functions of the set stays in the set') },
        { id: 'zero', text: bi('В нуле: единицы взаимно уничтожаются', 'At zero: the ones cancel out') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'family' && c.value === 'one' && p.family === 'zero' && Number(p.a) === 1 && Number(p.b) === 1,
      resolve: (f) => {
        const h = f[f.length - 1].state.h0;
        return h === 2 ? 'two' : h === 1 ? 'one' : 'zero';
      },
      why: bi('Функции складывают в каждой точке: (f + g)(0) = f(0) + g(0) = 1 + 1 = 2. Сумма двух функций набора выпала из набора, поэтому функции с f(0) = 1 не образуют подпространства. Набор с условием f(0) = 0 таким недостатком не страдает: 0 + 0 = 0.', 'Functions are added at each point: (f + g)(0) = f(0) + g(0) = 1 + 1 = 2. The sum of two functions of the set fell out of the set, so the functions with f(0) = 1 do not form a subspace. The set with f(0) = 0 has no such flaw: 0 + 0 = 0.'),
    },
  ],
  tasks: [
    { id: 'stay', label: bi('Возьмите функции с f(0) = 1 и подберите a и b так, чтобы комбинация тоже прошла через точку (0; 1).', 'Take the functions with f(0) = 1 and choose a and b so that the combination also passes through (0; 1).'), check: { when: "plane.values.family = 'one' && plane.values.h0 = 1" }, hint: bi('При x = 0 комбинация равна a + b.', 'At x = 0 the combination equals a + b.') },
    { id: 'kill', label: bi('Возьмите функции с f(0) = 0 и подберите a и b, не оба нулевые, чтобы комбинация обратилась в ноль при x = 1.', 'Take the functions with f(0) = 0 and choose a and b, not both zero, so that the combination vanishes at x = 1.'), check: { when: "plane.values.family = 'zero' && plane.values.h1 = 0 && plane.values.nonzero = true" }, hint: bi('f(1) = 1 и g(1) = 1, поэтому нужно a + b = 0.', 'f(1) = 1 and g(1) = 1, so you need a + b = 0.') },
  ],
  firstTouch: 'knob-family',
  firstTouchLabel: bi('Выберите функции с f(0) = 0', 'Choose the functions with f(0) = 0'),
  run: (p, broken) => signalsRun(p, broken),
  size: (n) => (n ? { w: 360, h: 300 } : { w: 520, h: 360 }),
  plane: (f) => {
    const s = f.state;
    const F = FAMILIES[s.family];
    const h = combine(s.family, s.a, s.b, s.plusOne);
    const items: PlaneItem[] = [
      { t: 'fn', f: F.f, a: -2, b: 2, fam: 'accent', sig: `f${s.family}` },
      { t: 'fn', f: F.g, a: -2, b: 2, fam: 'accent', dash: true, sig: `g${s.family}` },
      { t: 'label', at: [-2.3, 3.6], text: `f = ${F.fTex}`, fam: 'accent' },
      { t: 'label', at: [-2.3, 3.1], text: `g = ${F.gTex} (- - -)`, fam: 'accent' },
      { t: 'fn', f: h, a: -2, b: 2, fam: 'model', sig: `h${s.family}${s.a}${s.b}${s.plusOne}` },
      { t: 'point', at: [0, s.h0], fam: 'error', label: `${num(s.h0, 'en')}` },
    ];
    if (s.show) {
      SAMPLES.forEach((x, i) => items.push({ t: 'segment', a: [x, 0], b: [x, s.samples[i]], fam: 'model' }));
      items.push({ t: 'cloud', pts: SAMPLES.map((x, i) => [x, s.samples[i]] as [number, number]), fam: 'model', r: 3 });
    }
    return { props: { x: [-2.4, 2.4], y: [-4, 4], grid: 0.5, numbers: true, items } };
  },
  values: (f) => ({ family: f.state.family, h0: f.state.h0, h1: f.state.h1, nonzero: f.state.a !== 0 || f.state.b !== 0, a: f.state.a, b: f.state.b }),
  describe: (f) => {
    const s = f.state;
    const F = FAMILIES[s.family];
    const listRu = s.show ? ` Отсчёты комбинации в точках −2, −1,5, …, 2: (${s.samples.map((x) => num(x, 'ru')).join('; ')}).` : '';
    const listEn = s.show ? ` The samples of the combination at −2, −1.5, …, 2: (${s.samples.map((x) => num(x, 'en')).join('; ')}).` : '';
    const inSetRu = s.family === 'any' ? '' : s.family === 'zero' ? (s.h0 === 0 ? ' Комбинация осталась в наборе: при x = 0 она равна нулю.' : ' Комбинация вышла из набора.') : s.h0 === 1 ? ' Комбинация осталась в наборе: при x = 0 она равна 1.' : ` Комбинация вышла из набора: при x = 0 она равна ${num(s.h0, 'ru')}, а не 1.`;
    const inSetEn = s.family === 'any' ? '' : s.family === 'zero' ? (s.h0 === 0 ? ' The combination stayed in the set: at x = 0 it is zero.' : ' The combination left the set.') : s.h0 === 1 ? ' The combination stayed in the set: at x = 0 it is 1.' : ` The combination left the set: at x = 0 it is ${num(s.h0, 'en')}, not 1.`;
    const brRu = s.plusOne ? ' Сложение сломано: к каждой сумме прибавляется 1, поэтому даже 0·f + 0·g — не нулевая функция, а постоянная 1.' : '';
    const brEn = s.plusOne ? ' The addition is broken: 1 is added to every sum, so even 0·f + 0·g is not the zero function but the constant 1.' : '';
    return bi(
      `Взяты ${F.name.ru}: f = ${F.fTex}, g = ${F.gTex}; комбинация ${num(s.a, 'ru')}·f + ${num(s.b, 'ru')}·g равна ${num(s.h0, 'ru')} при x = 0 и ${num(s.h1, 'ru')} при x = 1.${inSetRu}${listRu}${brRu}`,
      `Taken are ${F.name.en}: f = ${F.fTex}, g = ${F.gTex}; the combination ${num(s.a, 'en')}·f + ${num(s.b, 'en')}·g is ${num(s.h0, 'en')} at x = 0 and ${num(s.h1, 'en')} at x = 1.${inSetEn}${listEn}${brEn}`,
    );
  },
  delta: (prev, next, c) => {
    const a = prev[0]?.state, b = next[0]?.state;
    if (!a || !b) return null;
    if (c.kind === 'break') return b.plusOne ? bi('Теперь «сложение» прибавляет к сумме единицу. Нулевая функция перестала работать нулём: 0 ⊕ f = f + 1, а не f. С такой операцией функции уже не векторное пространство.', 'Now the “addition” adds one to the sum. The zero function no longer acts as zero: 0 ⊕ f = f + 1, not f. With this operation the functions are no longer a vector space.') : bi('Сложение снова обычное.', 'The addition is ordinary again.');
    if (c.kind !== 'param') return null;
    if (c.id === 'samples') return b.show ? bi('Модель взяла значения комбинации в девяти точках. Это список из девяти чисел, и складывать такие списки можно покоординатно, как векторы.', 'The model took the values of the combination at nine points. This is a list of nine numbers, and such lists add coordinate by coordinate, like vectors.') : bi('Отсчёты убраны.', 'The samples are hidden.');
    return bi(`Комбинация теперь равна ${num(b.h0, 'ru')} при x = 0.`, `The combination is now ${num(b.h0, 'en')} at x = 0.`);
  },
  done: bi('Включите отсчёты и меняйте a и b: каждый отсчёт комбинации равен a, умноженному на отсчёт f, плюс b, умноженному на отсчёт g.', 'Turn on the samples and change a and b: every sample of the combination is a times the sample of f plus b times the sample of g.'),
};
