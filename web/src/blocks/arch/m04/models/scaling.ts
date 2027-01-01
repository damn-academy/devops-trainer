// «Масштабирование» (arch.m04.scaling): Dennard's table as a living chip.
// Each step of the knob shrinks the transistor by κ = 1.4 in length, width
// and oxide thickness. Under Dennard's rules the voltage shrinks by the same
// factor, the chip holds κ² more transistors on the same area, each switches
// κ times faster, and the power per square millimetre stays the same: the
// heat map keeps its colour. The switch «напряжение больше не снижается»
// holds the voltage, as happened from the mid-2000s: the heat map reddens,
// and the learner has to lower the frequency or switch off part of the chip
// to bring the power density back. The power is the dynamic power αCV²f of
// lesson 4.5 with the activity factor fixed; leakage is shown as drops that
// grow as the threshold is lowered, a qualitative picture.

import { bi, lang, t, type Bi } from '../../../../core/i18n';
import type { Frame, Params } from '../../../deep/explainers/kit';
import type { PlaneModel } from '../../../../engine/plane/model';
import type { Obj, PlaneItem } from '../../../../engine/scene';
import { num } from '../../m03/models/fmt';
import './kinds';

/** The scale factor of one step, as in Dennard's table with κ = 1.4 (the length halves in two steps). */
export const K1 = 1.4;

export interface ScaleState {
  gen: number; kappa: number; fixedV: boolean;
  /** Relative to the starting chip. */
  L: number; V: number; C: number; f: number; fMax: number; per: number; n: number; active: number; density: number; leak: number;
}

/** The chip after `gen` steps; f is the chosen frequency relative to the start, off the share of the chip switched off. */
export function scaleState(gen: number, fixedV: boolean, f: number, off: number): ScaleState {
  const kappa = K1 ** gen;
  const L = 1 / kappa;
  const V = fixedV ? 1 : 1 / kappa;
  const C = 1 / kappa;
  const fMax = kappa;
  const ff = Math.min(fMax, Math.max(0.5, f));
  const per = C * V * V * ff; // power of one transistor, αCV²f with α fixed
  const n = kappa * kappa; // transistors per unit area
  const active = 1 - Math.max(0, Math.min(0.9, off));
  const density = per * n * active;
  const leak = fixedV ? Math.min(gen, 3) : gen; // the threshold goes down with the voltage; once the voltage is held, so is the threshold
  return { gen, kappa, fixedV, L, V, C, f: ff, fMax, per, n, active, density, leak };
}

const lgOf = () => lang() as 'ru' | 'en';
const times = (x: number, lg: 'ru' | 'en') => `${num(x, x >= 10 ? 0 : x >= 1 ? 2 : 2, lg)}`;

const knobsOf = (p: Params) => ({ gen: Math.round(Number(p.gen)), fixedV: p.fixedV === true || p.fixedV === 'true', f: Number(p.f), off: Number(p.off) / 100 });

/** The frequency the knob means: «as fast as the step allows» is the top of its range. */
const fOf = (gen: number, f: number) => Math.min(K1 ** gen, f);

export function scaleRun(p: Params): Frame<ScaleState>[] {
  const k = knobsOf(p);
  const now = scaleState(k.gen, k.fixedV, fOf(k.gen, k.f), k.off);
  const d = (g: number) => scaleState(g, false, K1 ** g, 0);
  const lg2 = (x: number) => `${times(x, 'ru')}`;
  return [
    { id: 's0', state: d(0), caption: bi('Исходный кристалл. Цвет каждой клетки — мощность, которая выделяется на квадратном миллиметре; голубой означает исходную плотность мощности.', 'The starting chip. The colour of each cell is the power released on a square millimetre; light blue means the starting power density.') },
    { id: 's1', state: d(1), caption: bi('Один шаг по Деннарду: длина, ширина и толщина оксида уменьшились в 1,4 раза, напряжение тоже. На той же площади теперь вдвое больше транзисторов, каждый переключается в 1,4 раза быстрее, а цвет тот же: плотность мощности не изменилась.', 'One step by Dennard: length, width and oxide thickness have shrunk 1.4 times, and so has the voltage. The same area now holds twice as many transistors, each switches 1.4 times faster, and the colour is the same: the power density has not changed.'), focus: 'chip' },
    { id: 's3', state: d(3), caption: bi(`Три шага: транзисторов на той же площади в ${lg2(d(3).n)} раза больше, частота выше в ${lg2(d(3).fMax)} раза, а кристалл по-прежнему голубой. Так масштабирование шло до середины 2000-х.`, `Three steps: ${times(d(3).n, 'en')} times as many transistors on the same area, a frequency ${times(d(3).fMax, 'en')} times higher, and the chip is still light blue. Scaling went like this until the mid-2000s.`), focus: 'chip' },
    { id: 'now', state: now, caption: now.fixedV
      ? bi(`Напряжение больше не снижается. После ${now.gen} шагов плотность мощности в ${times(now.density, 'ru')} раза выше исходной. ${now.density > 1.05 ? 'Чтобы вернуть цвет, снизьте частоту или выключите часть кристалла.' : 'Плотность мощности вернулась к исходной, но ценой частоты или выключенной части кристалла.'}`, `The voltage no longer shrinks. After ${now.gen} steps the power density is ${times(now.density, 'en')} times the starting one. ${now.density > 1.05 ? 'To bring the colour back, lower the frequency or switch off part of the chip.' : 'The power density is back at the start, at the cost of frequency or of the part of the chip that is switched off.'}`)
      : bi(`${now.gen} шагов по Деннарду: транзисторов в ${times(now.n, 'ru')} раза больше, частота в ${times(now.f, 'ru')} раза выше, плотность мощности ${times(now.density, 'ru')} от исходной.`, `${now.gen} steps by Dennard: ${times(now.n, 'en')} times as many transistors, a frequency ${times(now.f, 'en')} times higher, a power density of ${times(now.density, 'en')} of the start.`) },
  ];
}

const cards: PlaneModel<ScaleState>['cards'] = {
  chip: { title: bi('Кристалл сверху', 'The chip from above'), what: bi('Каждая клетка — участок кристалла. Её цвет показывает плотность мощности, то есть сколько ватт выделяется на квадратном миллиметре: голубой — как у исходного кристалла, красный — в несколько раз больше. Серые клетки выключены.', 'Each cell is a part of the chip. Its colour shows the power density, that is, how many watts are released per square millimetre: light blue is like the starting chip, red is several times more. Grey cells are switched off.'), who: bi('Ручки шага масштабирования, частоты и выключенной доли.', 'The knobs of the scaling step, the frequency and the share switched off.'), whoLabel: bi('Как изменить', 'How to change it') },
  leak: { title: bi('Утечка', 'Leakage'), what: bi('Капли — ток утечки через закрытые транзисторы и тонкий оксид. Чтобы транзистор при меньшем напряжении открывался так же уверенно, вместе с напряжением снижали порог, а при низком пороге закрытый транзистор пропускает больше тока. Это качественная картина: число капель растёт с каждым шагом, в котором снижали порог.', 'The drops are the leakage current through transistors that are off and through the thin oxide. So that a transistor at a lower voltage would turn on as firmly, the threshold was lowered together with the voltage, and with a low threshold a transistor that is off lets more current through. This is a qualitative picture: the number of drops grows with every step in which the threshold was lowered.'), who: bi('Растёт с числом шагов, пока напряжение снижается.', 'It grows with the number of steps while the voltage shrinks.'), whoLabel: bi('Как изменить', 'How to change it') },
  table: { title: bi('Таблица шага', 'The table of the step'), what: bi('Во сколько раз изменились величины по сравнению с исходным кристаллом. Мощность одного транзистора равна ёмкости, умноженной на квадрат напряжения и на частоту; плотность мощности — эта величина, умноженная на число транзисторов на единицу площади и на долю включённой части.', 'How many times each quantity has changed compared with the starting chip. The power of one transistor is the capacitance times the square of the voltage times the frequency; the power density is that times the number of transistors per unit area and the share that is switched on.'), who: bi('Таблица I статьи Деннарда и соавторов 1974 года.', 'Table I of the 1974 paper by Dennard and co-authors.'), whoLabel: bi('Источник', 'Source') },
  plot: { title: bi('Плотность мощности по шагам', 'Power density by step'), what: bi('Ось вверх — во сколько раз плотность мощности больше исходной, в логарифмическом масштабе. Горизонтальная линия — масштабирование по Деннарду, растущая — с замершим напряжением и частотой, которая растёт в 1,4 раза за шаг.', 'The vertical axis is how many times the power density exceeds the start, on a logarithmic scale. The flat line is scaling by Dennard; the rising one has the voltage held and the frequency growing 1.4 times per step.'), who: bi('Точка показывает текущий кристалл.', 'The point shows the present chip.'), whoLabel: bi('Как читать', 'How to read it') },
};

const layout = (narrow: boolean) => (narrow
  ? { chip: { x: 80, y: 30, w: 200, h: 200 }, leak: { x: 120, y: 262, w: 120, h: 40 }, table: { x: 12, y: 308, w: 336, h: 86 }, plot: { x: 0, y: 404, w: 360, h: 290 }, size: { w: 360, h: 700 } }
  : { chip: { x: 40, y: 34, w: 230, h: 230 }, leak: { x: 95, y: 300, w: 120, h: 40 }, table: { x: 300, y: 300, w: 470, h: 86 }, plot: { x: 300, y: 10, w: 470, h: 280 }, size: { w: 780, h: 400 } });

export const scalingModel: PlaneModel<ScaleState> = {
  id: 'arch.m04.scaling',
  block: 'arch',
  title: bi('Масштабирование', 'Scaling'),
  summary: bi('Слева кристалл сверху: цвет клеток — плотность мощности, голубой — как у исходного кристалла, красный — больше. Под ним капли утечки. Справа плотность мощности по шагам масштабирования и таблица, во сколько раз изменились размеры, напряжение, частота и мощность.', 'On the left is the chip from above: the colour of the cells is the power density, light blue like the starting chip, red more. Under it are the drops of leakage. On the right are the power density by scaling step and a table of how many times the size, voltage, frequency and power have changed.'),
  concepts: ['arch.dennard-scaling', 'arch.dynamic-power', 'arch.static-power'],
  knobs: [
    { id: 'gen', label: bi('Шагов масштабирования (каждый уменьшает размеры в 1,4 раза)', 'Scaling steps (each shrinks the size 1.4 times)'), kind: 'range', default: 3, min: 0, max: 6, step: 1, group: bi('Технология', 'Technology') },
    { id: 'fixedV', label: bi('Напряжение больше не снижается (как с середины 2000-х)', 'The voltage no longer shrinks (as from the mid-2000s)'), kind: 'toggle', default: false, group: bi('Технология', 'Technology') },
    { id: 'f', label: bi('Частота относительно исходной', 'Frequency relative to the start'), kind: 'range', default: 8, min: 0.5, max: 8, step: 0.1, format: (v) => `×${num(v, 1, lang() as 'ru' | 'en')}`, group: bi('Решения конструктора', 'The designer’s choices') },
    { id: 'off', label: bi('Выключенная часть кристалла', 'Part of the chip switched off'), kind: 'range', default: 0, min: 0, max: 90, step: 5, unit: bi('%', '%'), group: bi('Решения конструктора', 'The designer’s choices') },
  ],
  cards,
  asks: [{
    id: 'hold',
    prompt: bi('Вы оставляете напряжение прежним, а размеры и частоту продолжаете масштабировать. Что станет с цветом кристалла?', 'You keep the voltage as it is and go on scaling the size and the frequency. What will happen to the colour of the chip?'),
    options: [
      { id: 'red', text: bi('Покраснеет: мощность на квадратный миллиметр вырастет', 'It will redden: the power per square millimetre will grow') },
      { id: 'same', text: bi('Останется голубым, как при масштабировании по Деннарду', 'It will stay light blue, as with scaling by Dennard') },
      { id: 'cool', text: bi('Станет холоднее, потому что транзисторы меньше', 'It will get cooler, because the transistors are smaller') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'fixedV' && c.value === true && Number(p.gen) >= 2,
    resolve: (f) => (f[f.length - 1].state.density > 1.05 ? 'red' : 'same'),
    why: bi('Мощность одного транзистора пропорциональна квадрату напряжения. Пока напряжение снижалось в κ раз, это съедало рост числа транзисторов и частоты. Когда напряжение застыло, число транзисторов на площади растёт в κ² раз, а ёмкость падает только в κ раз, и плотность мощности растёт с каждым шагом.', 'The power of one transistor is proportional to the square of the voltage. While the voltage shrank κ times, this ate up the growth in the number of transistors and in frequency. Once the voltage is held, the number of transistors per area grows κ² times while the capacitance falls only κ times, and the power density grows with every step.'),
  }],
  jump: (_c, frames) => frames.length - 1,
  autoplay: true,
  firstTouch: 'knob-fixedV',
  firstTouchLabel: bi('Включите: напряжение больше не снижается', 'Switch on: the voltage no longer shrinks'),
  size: (n) => layout(n).size,
  run: (p) => scaleRun(p),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const items: PlaneItem[] = [
      ...[1, 2, 3, 4, 5, 6].map((g) => ({ t: 'label' as const, at: [g - 0.1, -0.7] as [number, number], text: String(g), fam: 'muted' as const })),
      ...[0, 2, 4].map((y) => ({ t: 'label' as const, at: [-0.7, y] as [number, number], text: `×${2 ** y}`, fam: 'muted' as const })),
      { t: 'fn', f: () => 0, a: 0, b: 6, fam: 'model' },
      { t: 'fn', f: (g) => Math.log2(K1 ** (2 * g)), a: 0, b: 6, fam: 'error', dash: true },
      { t: 'label', at: [3.6, 0.4], text: t(bi('по Деннарду', 'by Dennard')), fam: 'model' },
      { t: 'label', at: [0.3, 3.2], text: t(bi('напряжение застыло', 'voltage held')), fam: 'error' },
      { t: 'point', at: [s.gen, Math.log2(Math.max(0.25, s.density))], fam: 'accent' },
    ];
    return { props: { x: [-0.8, 6.3], y: [-1, 6], grid: false, numbers: false, xLabel: t(bi('шаг масштабирования', 'scaling step')), yLabel: t(bi('плотность мощности, во сколько раз', 'power density, times')), items }, box: layout(narrow).plot };
  },
  extra: (f, v) => {
    const L = layout(v.narrow), s = f.state, lg = lgOf();
    const x = (q: number) => `×${times(q, lg)}`;
    const row = lg === 'ru'
      ? `размер ${x(s.L)} · напряжение ${x(s.V)} · частота ${x(s.f)}`
      : `size ${x(s.L)} · voltage ${x(s.V)} · frequency ${x(s.f)}`;
    const row2 = lg === 'ru'
      ? `транзисторов на мм² ${x(s.n)} · включено ${Math.round(s.active * 100)} % · плотность мощности ${x(s.density)}`
      : `transistors per mm² ${x(s.n)} · switched on ${Math.round(s.active * 100)}% · power density ${x(s.density)}`;
    const objs: Obj[] = [
      { key: 'chip', kind: 'scale-chip', ...L.chip, props: { heat: s.density, off: 1 - s.active, cells: Math.min(12, Math.round(3 * Math.sqrt(s.n))) }, state: s.density > 1.05 ? 'err' : undefined, label: t(bi('кристалл той же площади', 'a chip of the same area')), sub: lg === 'ru' ? `${x(s.n)} транзисторов` : `${x(s.n)} transistors`, card: 'chip' },
      { key: 'leak', kind: 'scale-leak', ...L.leak, props: { drops: s.leak * 2 }, label: t(bi('утечка', 'leakage')), card: 'leak' },
      { key: 'leak-t', kind: 'text', x: L.leak.x - 30, y: L.leak.y + L.leak.h + 2, w: 180, h: 16, label: t(bi('капли — ток утечки', 'drops are leakage current')), props: { size: 'small' }, card: 'leak' },
      { key: 'table', kind: 'box', ...L.table, props: { fam: s.density > 1.05 ? 'store' : 'neutral' }, label: row, sub: row2, card: 'table' },
    ];
    return objs;
  },
  values: (f) => {
    const s = f.state;
    return { gen: s.gen, fixedV: s.fixedV, density: s.density, f: s.f, active: s.active, restored: s.fixedV && s.gen >= 3 && s.density <= 1.05, hot: s.fixedV && s.gen >= 3 && s.density >= 4 };
  },
  describe: (f) => {
    const s = f.state;
    return bi(`После ${s.gen} шагов${s.fixedV ? ' с застывшим напряжением' : ' по Деннарду'}: частота ×${num(s.f, 2, 'ru')}, транзисторов ×${num(s.n, 2, 'ru')}, включено ${Math.round(s.active * 100)} % кристалла, плотность мощности ×${num(s.density, 2, 'ru')}.`, `After ${s.gen} steps${s.fixedV ? ' with the voltage held' : ' by Dennard'}: frequency ×${num(s.f, 2, 'en')}, transistors ×${num(s.n, 2, 'en')}, ${Math.round(s.active * 100)}% of the chip switched on, power density ×${num(s.density, 2, 'en')}.`);
  },
  delta: (prev, next, c): Bi | null => {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (!a || !b || c.kind !== 'param') return null;
    return bi(`Плотность мощности была ×${num(a.density, 2, 'ru')}, стала ×${num(b.density, 2, 'ru')}.`, `The power density was ×${num(a.density, 2, 'en')} and is now ×${num(b.density, 2, 'en')}.`);
  },
  tasks: [
    { id: 'hot', label: bi('Включите «напряжение больше не снижается» и дойдите до трёх шагов или больше при наибольшей частоте: кристалл должен покраснеть.', 'Switch on “The voltage no longer shrinks” and go to three steps or more at the highest frequency: the chip must redden.'), check: { when: 'plane.values.hot = true' } },
    { id: 'restore', label: bi('Не выключая застывшего напряжения и не меньше чем через три шага, верните плотность мощности к исходной: снизьте частоту или выключите часть кристалла.', 'Keeping the voltage held and at three steps or more, bring the power density back to the start: lower the frequency or switch off part of the chip.'), check: { when: 'plane.values.restored = true' }, hint: bi('Плотность мощности — произведение частоты, числа транзисторов на площади, ёмкости и включённой доли. Посмотрите в таблице, какой множитель можно уменьшить.', 'The power density is the product of the frequency, the number of transistors per area, the capacitance and the share switched on. Look in the table for a factor you can lower.') },
  ],
  done: bi('Вы сделали выбор, который делают конструкторы процессоров с середины 2000-х: при застывшем напряжении каждый новый шаг даёт больше транзисторов, но не даёт поднять частоту, если не выключать часть кристалла.', 'You have made the choice processor designers have made since the mid-2000s: with the voltage held, each new step gives more transistors but does not let the frequency rise unless part of the chip is switched off.'),
};
