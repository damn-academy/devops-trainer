// «Кристалл» (arch.m03.crystal) and its energy-band view «Этажи энергии»
// (arch.m03.bands). A plane lattice of silicon atoms, each bonded to four
// neighbours by pairs of electrons. The temperature knob shakes the lattice;
// bonds break at random, the electron flies off (a blue dot) and leaves a hole
// (a pink ring) in its bond; an electron that meets a hole fills it and the
// bond is whole again. With the field on, electrons drift towards the plus
// plate and holes towards the minus plate, about three times slower. The
// counter shows the real intrinsic concentration of silicon ni(T), 1·10¹⁰
// cm⁻³ at 300 K, and the plot next to the lattice shows how it grows with
// temperature. The engine is engine/semi/lattice.ts; every simplification is
// named in the text of the lesson.

import { bi, lang, t, type Bi } from '../../../../core/i18n';
import type { Frame, Params } from '../../../deep/explainers/kit';
import type { PlaneModel, PlaneTask } from '../../../../engine/plane/model';
import type { Obj } from '../../../../engine/scene';
import { CELL_CM, STEP_S, count, driftVelocity, intrinsic, latticeRun, mobility, visiblePairs, type LatticeState } from '../../../../engine/semi/lattice';
import { num, plural, sci, enPl } from './fmt';
import { tickLabels } from './axes';
import './kinds';

export const COLS = 14, ROWS = 8;
const FRAMES = 10, STEPS = 2;

export interface CrystalState {
  T: number;
  E: number;
  bands: boolean;
  lat: LatticeState;
  k: number;
  gen: number;
  rec: number;
}

export function crystalRun(p: Params): Frame<CrystalState>[] {
  const T = Number(p.T), E = Number(p.E), bands = p.view === 'bands';
  const o = { w: COLS, h: ROWS, T, E, seed: 20270101 };
  const states = latticeRun(o, FRAMES, STEPS);
  return states.map((lat, k) => {
    const gen = lat.events.filter((e) => e.kind === 'gen').length;
    const rec = lat.events.filter((e) => e.kind === 'rec').length;
    const st: CrystalState = { T, E, bands, lat, k, gen, rec };
    return { id: `t${k}`, caption: caption(st), state: st };
  });
}

const ns = (k: number) => (k * STEPS * STEP_S * 1e9);

function caption(st: CrystalState): Bi {
  const ne = count(st.lat, 'e');
  const ni = intrinsic(st.T);
  const niRu = sci(ni, 'ru'), niEn = sci(ni, 'en');
  if (st.k === 0) {
    if (ne === 0) return bi(
      `Кристалл при ${st.T} K. Атомы дрожат слабо, и на этом кусочке решётки все связи целы. В настоящем кристалле свободные электроны всё же есть, но их мало: ${niRu} в кубическом сантиметре на 5·10²² атомов.`,
      `The crystal at ${st.T} K. The atoms tremble weakly, and on this piece of the lattice every bond is whole. A real crystal still has free electrons, but few of them: ${niEn} per cubic centimetre among 5 × 10²² atoms.`);
    return bi(
      `Кристалл при ${st.T} K. Атомы дрожат, и тепло уже разорвало ${ne} ${plural(ne, 'связь', 'связи', 'связей')}: у каждой разорванной связи электрон улетел синей точкой, а на его месте осталась дырка, розовое кольцо. В настоящем кристалле таких электронов ${niRu} в кубическом сантиметре.`,
      `The crystal at ${st.T} K. The atoms tremble, and heat has already broken ${ne} ${enPl(ne, 'bond', 'bonds')}: from each broken bond an electron has flown off as a blue dot, and a hole, a pink ring, is left in its place. A real crystal has ${niEn} such electrons per cubic centimetre.`);
  }
  const t1 = num(ns(st.k), 1, 'ru'), t1e = num(ns(st.k), 1, 'en');
  const parts: Bi[] = [];
  if (st.gen || st.rec) parts.push(bi(
    `${st.gen ? `Разорвались ещё ${st.gen} ${plural(st.gen, 'связь', 'связи', 'связей')}, и появилось столько же пар «электрон и дырка»` : 'Новых разрывов не было'}${st.rec ? `, а ${st.rec} ${plural(st.rec, 'электрон встретил дырку и заполнил её', 'электрона встретили дырки и заполнили их', 'электронов встретили дырки и заполнили их')}: эта встреча называется рекомбинацией, и связь снова цела` : ''}.`,
    `${st.gen ? `${st.gen} more ${enPl(st.gen, 'bond has', 'bonds have')} broken, giving as many electron-hole pairs` : 'No new bonds have broken'}${st.rec ? `, and ${st.rec} ${enPl(st.rec, 'electron has met a hole and filled it', 'electrons have met holes and filled them')}: this meeting is called recombination, and the bond is whole again` : ''}.`));
  else parts.push(bi('За этот шаг ни одна связь не разорвалась и ни одна дырка не заполнилась: носители только блуждают по кристаллу.', 'In this step no bond has broken and no hole has been filled: the carriers only wander through the crystal.'));
  if (st.E > 0) parts.push(bi(
    `Поле сносит электроны влево, к плюсу, а дырки вправо, к минусу, и через кристалл уже прошло ${Math.max(0, st.lat.crossed)} ${plural(Math.max(0, st.lat.crossed), 'носитель', 'носителя', 'носителей')}.`,
    `The field pushes the electrons to the left, towards the plus, and the holes to the right, towards the minus; ${Math.max(0, st.lat.crossed)} ${enPl(Math.max(0, st.lat.crossed), 'carrier has', 'carriers have')} already passed through the crystal.`));
  return bi(`Прошло ${t1} нс. ${parts.map((x) => x.ru).join(' ')}`, `${t1e} ns have passed. ${parts.map((x) => x.en).join(' ')}`);
}

// ── layout ────────────────────────────────────────────────────────────────

const layout = (narrow: boolean) => (narrow
  ? { cell: 22, lx: 26, ly: 28, plate: [6, 338] as const, box: 222, plane: { x: 0, y: 380, w: 360, h: 250 }, size: { w: 360, h: 640 } }
  : { cell: 24, lx: 40, ly: 34, plate: [16, 382] as const, box: 244, plane: { x: 420, y: 10, w: 290, h: 300 }, size: { w: 720, h: 400 } });

function carrierObjs(st: CrystalState, narrow: boolean): Obj[] {
  const L = layout(narrow);
  const c = L.cell;
  const H = ROWS * c;
  return st.lat.carriers.map((q) => {
    const x = L.lx + q.x * c - 6;
    const inBand = q.kind === 'e' ? 0.04 + 0.22 * (q.y / ROWS) : 0.74 + 0.22 * (q.y / ROWS);
    const y = st.bands ? L.ly + inBand * H - 6 : L.ly + q.y * c - 6;
    return { key: `${q.kind}${q.id}`, kind: q.kind === 'e' ? 'si-e' : 'si-h', x, y, card: q.kind === 'e' ? 'electron' : 'hole' };
  });
}

/** Middles of the bonds that hold a hole: the hole sits in the bond nearest to it. */
function brokenBonds(st: CrystalState): [number, number][] {
  return st.lat.carriers.filter((q) => q.kind === 'h').map((q) => {
    const bx = Math.round(q.x), by = Math.round(q.y);
    // A bond middle has one integer and one half-integer coordinate.
    return Math.abs(q.x - bx) < Math.abs(q.y - by) ? [Math.max(1, Math.min(COLS - 1, bx)), Math.floor(q.y) + 0.5] : [Math.floor(q.x) + 0.5, Math.max(1, Math.min(ROWS - 1, by))];
  });
}

const shake = (T: number) => (T < 250 ? 0 : T < 330 ? 1 : T < 420 ? 2 : 3);

function extra(f: Frame<CrystalState>, narrow: boolean): Obj[] {
  const st = f.state;
  const L = layout(narrow);
  const lg = lang();
  const c = L.cell;
  const ni = intrinsic(st.T);
  const objs: Obj[] = [
    {
      key: 'lattice', kind: 'si-lattice', x: L.lx, y: L.ly, w: COLS * c, h: ROWS * c, card: st.bands ? 'bands' : 'lattice',
      props: { cols: COLS, rows: ROWS, cell: c, broken: st.bands ? [] : brokenBonds(st), shake: st.bands ? 0 : shake(st.T), bands: st.bands },
      bg: { kind: 'pulse', period: 2, note: bi('Атомы решётки всё время дрожат, и чем выше температура, тем сильнее.', 'The atoms of the lattice tremble all the time, and the higher the temperature, the harder they shake.') },
    },
    ...carrierObjs(st, narrow),
  ];
  if (st.bands) {
    objs.push(
      { key: 'lbl-c', kind: 'text', x: L.lx + 6, y: L.ly + 4, w: 200, h: 16, label: t(bi('зона проводимости: свободные электроны', 'conduction band: free electrons')), props: { size: 'small' }, card: 'cband' },
      { key: 'lbl-g', kind: 'text', x: L.lx + 6, y: L.ly + ROWS * c * 0.5 - 8, w: 240, h: 16, label: t(bi('запрещённая зона: 1,12 эВ, здесь электрону стоять негде', 'band gap: 1.12 eV, no place for an electron here')), props: { size: 'small' }, card: 'gap' },
      { key: 'lbl-v', kind: 'text', x: L.lx + 6, y: L.ly + ROWS * c - 18, w: 200, h: 16, label: t(bi('валентная зона: электроны связей и дырки', 'valence band: bond electrons and holes')), props: { size: 'small' }, card: 'vband' },
    );
  }
  if (st.E > 0) {
    objs.push(
      { key: 'plate-plus', kind: 'si-plate', x: L.plate[0], y: L.ly, w: 14, h: ROWS * c, props: { sign: '+' }, card: 'plate' },
      { key: 'plate-minus', kind: 'si-plate', x: L.plate[1], y: L.ly, w: 14, h: ROWS * c, props: { sign: '−' }, card: 'plate' },
    );
  }
  const by = L.ly + ROWS * c + 16;
  objs.push(
    { key: 'meter-ni', kind: 'box', x: L.lx - (narrow ? 20 : 24), y: by, w: narrow ? 170 : 180, h: 52, card: 'counter',
      label: t(bi('В 1 см³ кристалла', 'Per cm³ of crystal')), sub: lg === 'ru' ? `${sci(ni, 'ru')} электронов` : `${sci(ni, 'en')} electrons`, props: { fam: 'store' } },
    { key: 'meter-pic', kind: 'box', x: L.lx + (narrow ? 154 : 164), y: by, w: narrow ? 164 : 180, h: 52, card: 'pairs',
      label: t(bi('На рисунке', 'On the drawing')), sub: t(bi(`${count(st.lat, 'e')} эл. и ${count(st.lat, 'h')} дыр.`, `${count(st.lat, 'e')} e⁻ and ${count(st.lat, 'h')} holes`)), props: { fam: 'neutral' } },
  );
  if (st.E > 0) {
    objs.push({ key: 'meter-drift', kind: 'box', x: L.lx - (narrow ? 20 : 24), y: by + 60, w: narrow ? 338 : 368, h: 52, card: 'drift',
      label: t(bi(`Дрейф в поле ${num(st.E, 0, 'ru')} В/см`, `Drift in a field of ${num(st.E, 0, 'en')} V/cm`)),
      sub: t(bi(`электроны ${sci(Math.abs(driftVelocity('e', st.E, st.T)), 'ru')} см/с, дырки ${sci(driftVelocity('h', st.E, st.T), 'ru')} см/с`, `electrons ${sci(Math.abs(driftVelocity('e', st.E, st.T)), 'en')} cm/s, holes ${sci(driftVelocity('h', st.E, st.T), 'en')} cm/s`)), props: { fam: 'flow' } });
  }
  objs.push({ key: 'plot-tag', kind: 'text', x: L.plane.x + 40, y: L.plane.y + 2, w: 240, h: 16, card: 'plot', label: t(bi('Как ni растёт с температурой', 'How ni grows with temperature')), props: { size: 'small' } });
  return objs;
}

const cards: PlaneModel<CrystalState>['cards'] = {
  lattice: { title: bi('Кристаллическая решётка кремния', 'The crystal lattice of silicon'), what: bi('Атомы кремния стоят в строгом порядке, и каждый держится за четырёх соседей. На рисунке решётка плоская, а в настоящем кристалле соседи стоят в вершинах тетраэдра вокруг атома, и решётка объёмная.', 'Silicon atoms stand in a strict order, and each holds on to four neighbours. On the drawing the lattice is flat, while in a real crystal the neighbours sit at the corners of a tetrahedron around the atom, and the lattice is three-dimensional.'), who: bi('Ручка «Температура» трясёт решётку; ручка «Поле» включает напряжение между пластинами.', 'The knob Temperature shakes the lattice; the knob Field puts a voltage between the plates.'), whoLabel: bi('Как изменить', 'How to change it') },
  bands: { title: bi('Этажи энергии', 'The floors of energy'), what: bi('Та же решётка, нарисованная по энергии. Электроны связей занимают нижний этаж, валентную зону. Чтобы стать свободным, электрон должен подняться на верхний этаж, в зону проводимости, а между этажами лежит запрещённая зона шириной 1,12 эВ.', 'The same lattice drawn by energy. The electrons of the bonds occupy the lower floor, the valence band. To become free, an electron must climb to the upper floor, the conduction band, and between the floors lies the band gap, 1.12 eV wide.'), who: bi('Ручка «Как показать» переключает рисунок между решёткой и этажами.', 'The knob Show as switches the drawing between the lattice and the floors.'), whoLabel: bi('Как изменить', 'How to change it') },
  cband: { title: bi('Зона проводимости', 'The conduction band'), what: bi('Верхний этаж энергии. Электрон на нём не привязан к связи и может двигаться по всему кристаллу, поэтому проводит ток.', 'The upper floor of energy. An electron on it is not tied to a bond and can move through the whole crystal, so it carries current.'), who: bi('Электрон попадает сюда, когда тепло разрывает его связь.', 'An electron gets here when heat breaks its bond.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  gap: { title: bi('Запрещённая зона', 'The band gap'), what: bi('Промежуток энергии, в котором у электрона в чистом кремнии нет разрешённых состояний. Его ширина 1,12 эВ при 300 K. Чем шире запрещённая зона, тем реже тепло перебрасывает электрон наверх.', 'A range of energy in which an electron in pure silicon has no allowed states. It is 1.12 eV wide at 300 K. The wider the gap, the more rarely heat throws an electron up.'), who: bi('Ширина зоны — свойство вещества: у германия 0,66 эВ, у кремния 1,12 эВ.', 'The width is a property of the material: 0.66 eV for germanium, 1.12 eV for silicon.'), whoLabel: bi('От чего зависит', 'What it depends on') },
  vband: { title: bi('Валентная зона', 'The valence band'), what: bi('Нижний этаж энергии: здесь электроны, которые держат связи между атомами. Пока этаж заполнен, ток по нему не течёт, а когда один электрон ушёл наверх, на этаже осталось пустое место, дырка.', 'The lower floor of energy: the electrons holding the bonds between atoms are here. While the floor is full, no current flows along it, and when one electron has gone up, an empty place is left on the floor, a hole.'), who: bi('Этаж заполнен электронами связей самого кристалла.', 'The floor is filled by the bond electrons of the crystal itself.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  electron: { title: bi('Свободный электрон', 'A free electron'), what: bi('Электрон, который тепло выбило из связи. Он блуждает по кристаллу, а в поле дрейфует к плюсу. Такие электроны и переносят ток.', 'An electron that heat has knocked out of its bond. It wanders through the crystal and, in a field, drifts towards the plus. Such electrons carry current.'), who: bi('Рождается вместе с дыркой, когда рвётся связь; исчезает, когда заполняет какую-нибудь дырку.', 'It is born together with a hole when a bond breaks, and disappears when it fills some hole.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  hole: { title: bi('Дырка', 'A hole'), what: bi('Связь, в которой не хватает одного электрона. Электрон соседней связи может перескочить в неё, и тогда пустое место оказывается у соседа: дырка движется как положительный заряд. Это не частица и не позитрон, а отсутствие электрона в заполненной связи.', 'A bond that lacks one electron. An electron of a neighbouring bond can jump into it, and then the empty place is at the neighbour: the hole moves like a positive charge. It is not a particle and not a positron, but the absence of an electron in a filled bond.'), who: bi('Остаётся на месте электрона, которого тепло выбило из связи.', 'It is left in the place of an electron that heat knocked out of a bond.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  plate: { title: bi('Пластины поля', 'The field plates'), what: bi('Между пластинами приложено напряжение, и в кристалле появляется электрическое поле. Электроны дрейфуют к плюсу, дырки к минусу.', 'A voltage is applied between the plates, and an electric field appears in the crystal. Electrons drift towards the plus and holes towards the minus.'), who: bi('Ручка «Поле».', 'The knob Field.'), whoLabel: bi('Как изменить', 'How to change it') },
  counter: { title: bi('Счётчик собственной концентрации', 'The intrinsic concentration counter'), what: bi('Сколько свободных электронов приходится на кубический сантиметр чистого кремния при этой температуре: 1·10¹⁰ при 300 K. Дырок столько же, потому что каждая разорванная связь даёт одну пару.', 'How many free electrons there are per cubic centimetre of pure silicon at this temperature: 1 × 10¹⁰ at 300 K. There are as many holes, because each broken bond gives one pair.'), who: bi('Считается по формуле ni ∝ T^1,5·exp(−Eg/2kT) с шириной запрещённой зоны Eg, которая сама слегка уменьшается при нагреве.', 'It is computed from ni ∝ T^1.5·exp(−Eg/2kT) with the band gap Eg, which itself shrinks slightly when the crystal is heated.'), whoLabel: bi('Как считается', 'How it is computed') },
  pairs: { title: bi('Пары на рисунке', 'Pairs on the drawing'), what: bi('Кусочек решётки на рисунке слишком мал, чтобы показать настоящее число носителей. Поэтому каждая новая пара на рисунке означает, что носителей в настоящем кристалле стало втрое больше.', 'The piece of lattice on the drawing is too small to show the real number of carriers. So each extra pair on the drawing means three times more carriers in the real crystal.'), who: bi('Модель держит в среднем это число пар: новые пары рождаются, а встречи электронов с дырками убирают их.', 'The model keeps this number of pairs on average: new pairs are born, and meetings of electrons with holes remove them.'), whoLabel: bi('Как держится', 'How it is kept') },
  drift: { title: bi('Скорость дрейфа', 'The drift speed'), what: bi('Средняя скорость, с которой поле сносит носители: подвижность, умноженная на поле. У электрона в кремнии подвижность 1400 см²/(В·с), у дырки 450, поэтому электроны дрейфуют примерно втрое быстрее.', 'The average speed at which the field carries the carriers: the mobility times the field. An electron in silicon has a mobility of 1400 cm²/(V·s) and a hole 450, so electrons drift about three times faster.'), who: bi('Ручка «Поле».', 'The knob Field.'), whoLabel: bi('Как изменить', 'How to change it') },
  plot: { title: bi('График собственной концентрации', 'The plot of the intrinsic concentration'), what: bi('По горизонтали температура, по вертикали десятичный логарифм ni: деление вверх означает в десять раз больше электронов. Точка стоит на текущей температуре.', 'Temperature runs along the horizontal axis and the decimal logarithm of ni up the vertical one: one division up means ten times more electrons. The dot sits at the current temperature.'), who: bi('Ручка «Температура» двигает точку по кривой.', 'The knob Temperature moves the dot along the curve.'), whoLabel: bi('Как изменить', 'How to change it') },
};

const heatAsk = {
  id: 'heat',
  prompt: bi('Вы нагреваете кристалл с комнатной температуры на 50 K, то есть примерно на 17 %. Как изменится число свободных электронов в настоящем кристалле?', 'You heat the crystal 50 K above room temperature, that is, by about 17 %. How will the number of free electrons in a real crystal change?'),
  options: [
    { id: 'many', text: bi('Вырастет в десятки раз: разрывов становится больше по экспоненте', 'It will grow tens of times: the breaks become more frequent exponentially') },
    { id: 'prop', text: bi('Вырастет примерно на 17 %, как и температура', 'It will grow by about 17 %, like the temperature') },
    { id: 'same', text: bi('Не изменится: число электронов в кристалле постоянно', 'It will not change: the number of electrons in a crystal is constant') },
  ],
  trigger: (c: { kind: string; id?: string; value?: unknown }, p: Params) => c.kind === 'param' && c.id === 'T' && Number(p.T) <= 300 && Number(c.value) >= 340 && Number(c.value) <= 380,
  resolve: (f: Frame<CrystalState>[]) => (intrinsic(f[0].state.T) / intrinsic(300) > 10 ? 'many' : 'prop'),
  why: bi('Связь рвётся, когда тепловой толчок превышает ширину запрещённой зоны, а доля таких толчков растёт как exp(−Eg/2kT). При 350 K собственная концентрация в 35 раз больше, чем при 300 K.', 'A bond breaks when a thermal kick exceeds the band gap, and the share of such kicks grows as exp(−Eg/2kT). At 350 K the intrinsic concentration is 35 times higher than at 300 K.'),
};

const fieldAsk = {
  id: 'field',
  prompt: bi('Вы включаете поле: плюс на левой пластине, минус на правой. Куда поплывут свободные электроны и дырки?', 'You turn the field on: plus on the left plate, minus on the right one. Where will the free electrons and the holes go?'),
  options: [
    { id: 'opp', text: bi('Электроны влево, к плюсу, а дырки вправо, к минусу', 'Electrons to the left, towards the plus, and holes to the right, towards the minus') },
    { id: 'same', text: bi('И электроны, и дырки влево, к плюсу', 'Both electrons and holes to the left, towards the plus') },
    { id: 'none', text: bi('Никуда: дырка — пустое место и двигаться не может', 'Nowhere: a hole is an empty place and cannot move') },
  ],
  trigger: (c: { kind: string; id?: string; value?: unknown }, p: Params) => c.kind === 'param' && c.id === 'E' && Number(p.E) === 0 && Number(c.value) > 0,
  resolve: (f: Frame<CrystalState>[]) => (driftVelocity('e', f[0].state.E) < 0 && driftVelocity('h', f[0].state.E) > 0 ? 'opp' : 'same'),
  why: bi('Электрон заряжен отрицательно и тянется к плюсу. Дырка движется, когда в неё перескакивает электрон соседней связи, то есть электроны связей шагают к плюсу, а пустое место шагает навстречу, к минусу.', 'An electron is negative and is pulled towards the plus. A hole moves when an electron of a neighbouring bond jumps into it, so the bond electrons step towards the plus and the empty place steps the other way, towards the minus.'),
};

function model(variant: 'crystal' | 'bands'): PlaneModel<CrystalState> {
  const tasks: PlaneTask[] = variant === 'crystal'
    ? [
      { id: 'heat', label: bi('Нагрейте кристалл до 400 K или выше и посмотрите на счётчик.', 'Heat the crystal to 400 K or above and look at the counter.'), check: { when: 'plane.values.T >= 400' }, hint: bi('Передвиньте ручку «Температура» вправо.', 'Move the knob Temperature to the right.') },
      { id: 'cool', label: bi('Охладите кристалл до 250 K или ниже: свободных носителей на рисунке не останется.', 'Cool the crystal to 250 K or below: no free carriers will be left on the drawing.'), check: { when: 'plane.values.T <= 250' }, hint: bi('Передвиньте ручку «Температура» влево.', 'Move the knob Temperature to the left.') },
      { id: 'field', label: bi('Включите поле не слабее 1000 В/см и посмотрите, куда дрейфуют электроны и дырки.', 'Turn the field on at 1000 V/cm or more and see where the electrons and the holes drift.'), check: { when: 'plane.values.E >= 1000' }, hint: bi('Передвиньте ручку «Поле между пластинами» вправо.', 'Move the knob Field between the plates to the right.') },
    ]
    : [
      { id: 'bands-heat', label: bi('Нагрейте кристалл до 450 K и посмотрите, сколько электронов поднялось на верхний этаж.', 'Heat the crystal to 450 K and see how many electrons have climbed to the upper floor.'), check: { when: 'plane.values.T >= 450 && plane.values.bands = 1' }, hint: bi('Ручка «Температура» вправо, а ручка «Как показать» — на «этажи энергии».', 'The knob Temperature to the right, and the knob Show as on the floors of energy.') },
    ];
  return {
    id: variant === 'crystal' ? 'arch.m03.crystal' : 'arch.m03.bands',
    block: 'arch',
    title: variant === 'crystal' ? bi('Кристалл', 'The crystal') : bi('Этажи энергии', 'The floors of energy'),
    summary: variant === 'crystal'
      ? bi('Плоская решётка атомов кремния: серые круги — атомы, двойные чёрточки — связи из пары электронов. Синяя точка — свободный электрон, розовое кольцо — дырка, пунктир — связь без электрона. Справа график собственной концентрации, под решёткой её счётчик.', 'A flat lattice of silicon atoms: grey circles are atoms, double strokes are bonds made of an electron pair. A blue dot is a free electron, a pink ring is a hole, and a dashed stroke is a bond without its electron. On the right is a plot of the intrinsic concentration, and its counter is under the lattice.')
      : bi('Тот же кристалл, нарисованный по энергии: внизу валентная зона с электронами связей, вверху зона проводимости, между ними запрещённая зона. Синие точки — электроны, поднявшиеся наверх, розовые кольца — дырки, оставшиеся внизу.', 'The same crystal drawn by energy: the valence band with the bond electrons below, the conduction band above and the band gap between them. Blue dots are electrons that have climbed up, pink rings are the holes left below.'),
    concepts: variant === 'crystal' ? ['arch.crystal-lattice', 'arch.covalent-bond', 'arch.electron-hole', 'arch.recombination', 'arch.drift'] : ['arch.energy-band'],
    knobs: [
      { id: 'T', label: bi('Температура кристалла', 'Temperature of the crystal'), kind: 'range', default: 300, min: 200, max: 500, step: 10, unit: bi('K', 'K'), group: bi('Кристалл', 'The crystal') },
      { id: 'E', label: bi('Поле между пластинами', 'Field between the plates'), kind: 'range', default: 0, min: 0, max: 2000, step: 250, unit: bi('В/см', 'V/cm'), group: bi('Кристалл', 'The crystal') },
      { id: 'view', label: bi('Как показать', 'Show as'), kind: 'choice', default: variant === 'bands' ? 'bands' : 'lattice', options: [{ id: 'lattice', label: bi('решётка', 'lattice') }, { id: 'bands', label: bi('этажи энергии', 'floors of energy') }], group: bi('Рисунок', 'The drawing') },
    ],
    cards,
    asks: variant === 'crystal' ? [heatAsk, fieldAsk] : [],
    autoplay: true,
    firstTouch: 'knob-T',
    firstTouchLabel: bi('Измените температуру', 'Change the temperature'),
    size: (n) => layout(n).size,
    run: (p) => crystalRun(p),
    plane: (f, _p, narrow) => {
      const T = f.state.T;
      return {
        props: {
          x: [200, 500], y: [4, 15], grid: false, numbers: false, xLabel: 'T, K', yLabel: 'lg nᵢ',
          items: [
            ...tickLabels([200, 500], [4, 15], [250, 300, 350, 400, 450], [6, 8, 10, 12]),
            { t: 'fn', f: (x: number) => Math.log10(intrinsic(x)), a: 200, b: 500, fam: 'model', sig: 'ni' },
            { t: 'point', at: [T, Math.log10(intrinsic(T))], fam: 'accent' },
          ],
        },
        box: layout(narrow).plane,
      };
    },
    extra: (f, v) => extra(f, v.narrow),
    values: (f) => {
      const st = f.state;
      return { T: st.T, E: st.E, bands: st.bands ? 1 : 0, ni: intrinsic(st.T), pairs: visiblePairs(st.T), electrons: count(st.lat, 'e'), holes: count(st.lat, 'h'), crossed: st.lat.crossed, ve: Math.abs(driftVelocity('e', st.E, st.T)), vh: driftVelocity('h', st.E, st.T), ratio: mobility('e', st.T) / mobility('h', st.T), cellUm: CELL_CM * 1e4 };
    },
    describe: (f) => {
      const st = f.state;
      const ni = intrinsic(st.T);
      return bi(
        `Кристалл при ${st.T} K${st.E ? `, поле ${num(st.E, 0, 'ru')} В/см` : ', поля нет'}. Свободных электронов в настоящем кристалле ${sci(ni, 'ru')} в кубическом сантиметре, на рисунке ${count(st.lat, 'e')} ${plural(count(st.lat, 'e'), 'электрон', 'электрона', 'электронов')} и ${count(st.lat, 'h')} ${plural(count(st.lat, 'h'), 'дырка', 'дырки', 'дырок')}.`,
        `The crystal at ${st.T} K${st.E ? `, field ${num(st.E, 0, 'en')} V/cm` : ', no field'}. A real crystal has ${sci(ni, 'en')} free electrons per cubic centimetre; the drawing shows ${count(st.lat, 'e')} ${enPl(count(st.lat, 'e'), 'electron', 'electrons')} and ${count(st.lat, 'h')} ${enPl(count(st.lat, 'h'), 'hole', 'holes')}.`);
    },
    delta: (_a, next, c, p0, p1) => {
      if (c.kind !== 'param') return null;
      if (c.id === 'T') {
        const a = intrinsic(Number(p0.T)), b = intrinsic(Number(p1.T));
        const k = b / a;
        const times = k >= 1 ? k : 1 / k;
        const kr = times >= 10 ? num(times, 0, 'ru') : num(times, 1, 'ru'), ke = times >= 10 ? num(times, 0, 'en') : num(times, 1, 'en');
        return bi(
          `Температура изменилась с ${p0.T} до ${p1.T} K, и свободных электронов в настоящем кристалле стало в ${kr} раза ${k >= 1 ? 'больше' : 'меньше'}: ${sci(b, 'ru')} см⁻³ вместо ${sci(a, 'ru')}.`,
          `The temperature changed from ${p0.T} to ${p1.T} K, and a real crystal now has ${ke} times ${k >= 1 ? 'more' : 'fewer'} free electrons: ${sci(b, 'en')} cm⁻³ instead of ${sci(a, 'en')}.`);
      }
      if (c.id === 'E') {
        const E = Number(p1.E);
        if (!E) return bi('Поле выключено: носители снова блуждают без общего направления.', 'The field is off: the carriers wander again without a common direction.');
        const T = Number(p1.T);
        return bi(`Поле ${num(E, 0, 'ru')} В/см: электроны дрейфуют к плюсу со скоростью ${sci(Math.abs(driftVelocity('e', E, T)), 'ru')} см/с, дырки к минусу примерно втрое медленнее.`, `Field ${num(E, 0, 'en')} V/cm: electrons drift towards the plus at ${sci(Math.abs(driftVelocity('e', E, T)), 'en')} cm/s, and holes towards the minus about three times slower.`);
      }
      if (c.id === 'view') return next[0]?.state.bands ? bi('Рисунок показывает этажи энергии: те же электроны и дырки переехали на свои этажи.', 'The drawing shows the floors of energy: the same electrons and holes have moved to their floors.') : bi('Рисунок снова показывает решётку.', 'The drawing shows the lattice again.');
      return null;
    },
    tasks,
    done: variant === 'crystal'
      ? bi('Сравните счётчик при 250, 300 и 400 K: при нагреве на треть свободных электронов становится в сотни раз больше.', 'Compare the counter at 250, 300 and 400 K: heating by a third gives hundreds of times more free electrons.')
      : bi('Сравните этажи при 300 и 450 K: на верхнем этаже электронов становится больше, а внизу столько же дырок.', 'Compare the floors at 300 and 450 K: there are more electrons on the upper floor and as many holes below.'),
  };
}

export const crystalModel = model('crystal');
export const bandsModel = model('bands');
