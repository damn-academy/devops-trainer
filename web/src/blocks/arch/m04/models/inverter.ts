// «Инвертор» (arch.m04.inverter): a pMOS above an nMOS between the supply
// and ground, their gates joined to the input and their drains to the output,
// with the load capacitance drawn as a bucket. The output voltage for each
// input is found from the two transistors of engine/semi/mosfet.ts: the
// current the nMOS pulls down equals the current the pMOS pushes up. The plot
// is the transfer characteristic built from these points; the run opens with
// the input switching low → high → low, the bucket draining through the nMOS
// and filling through the pMOS. «Быстрый вход» sweeps the input across and
// shows the short current through both transistors in the middle.

import { bi, lang, t, type Bi } from '../../../../core/i18n';
import type { Frame, Params } from '../../../deep/explainers/kit';
import type { PlaneModel } from '../../../../engine/plane/model';
import type { Obj, PlaneItem } from '../../../../engine/scene';
import { MOSFET_N, MOSFET_P, drainCurrent, mosfetParams, type MosfetSpec } from '../../../../engine/semi/mosfet';
import { amps, num } from '../../m03/models/fmt';
import { tickLabels } from '../../m03/models/axes';
import './kinds';

/** Supply voltage of the inverter, V. */
export const VDD = 1.5;
/** The pMOS is wider than the nMOS by the ratio of mobilities, so both push equally hard. */
export const WP = MOSFET_N.W * (mosfetParams(MOSFET_N).mu / mosfetParams(MOSFET_P).mu);
const NSPEC: MosfetSpec = MOSFET_N;
const PSPEC: MosfetSpec = { ...MOSFET_P, W: WP };

const In = (vin: number, vout: number) => drainCurrent(NSPEC, vin, vout);
const Ip = (vin: number, vout: number) => drainCurrent(PSPEC, VDD - vin, VDD - vout);

const cache = new Map<number, { vout: number; i: number }>();
/** The output voltage and the current through the pair at a steady input, V and A. */
export function operating(vin: number): { vout: number; i: number } {
  const key = Math.round(vin * 4000);
  const hit = cache.get(key);
  if (hit) return hit;
  let lo = 0, hi = VDD;
  for (let k = 0; k < 60; k++) {
    const m = (lo + hi) / 2;
    if (In(vin, m) < Ip(vin, m)) lo = m; else hi = m;
  }
  const vout = (lo + hi) / 2;
  const r = { vout, i: In(vin, vout) };
  cache.set(key, r);
  return r;
}

/** The switching threshold: the input at which the output equals the input, V. */
export function switchingThreshold(): number {
  let lo = 0, hi = VDD;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2;
    if (operating(m).vout > m) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}
export const VM = switchingThreshold();
/** The largest current through both transistors while the input crosses, A. */
export const PEAK = Math.max(...Array.from({ length: 61 }, (_, k) => operating((k / 60) * VDD).i));

export interface InvState { vin: number; vout: number; i: number; mode: 'still' | 'fill' | 'drain' | 'sweep' }

const layout = (narrow: boolean) => (narrow
  ? { fig: { x: 40, y: 20, w: 280, h: 300 }, plot: { x: 0, y: 380, w: 360, h: 320 }, meter: { x: 12, y: 316, w: 336, h: 56 }, size: { w: 360, h: 710 } }
  : { fig: { x: 30, y: 20, w: 330, h: 330 }, plot: { x: 400, y: 20, w: 370, h: 330 }, meter: { x: 30, y: 356, w: 740, h: 50 }, size: { w: 780, h: 416 } });

const lgOf = () => lang() as 'ru' | 'en';
const V = (v: number, lg: 'ru' | 'en') => `${num(v, 2, lg)} ${lg === 'ru' ? 'В' : 'V'}`;

export function invRun(p: Params): Frame<InvState>[] {
  const vin = Math.round(Number(p.vin) * 100) / 100;
  const st = (v: number, mode: InvState['mode']): InvState => ({ vin: v, ...operating(v), mode });
  if (p.fast === true || p.fast === 'true') {
    const steps = [0, 0.4, VM - 0.08, VM, VM + 0.08, 1.1, VDD];
    return steps.map((v, k) => {
      const s = st(Math.round(v * 100) / 100, 'sweep');
      const both = s.i > PEAK * 0.05;
      return {
        id: `f${k}`, state: s,
        caption: both
          ? bi(`Вход ${V(s.vin, 'ru')}: оба транзистора приоткрыты, и от питания прямо в землю течёт сквозной ток ${amps(s.i, 'ru')}. Пока вход проходит середину, инвертор тратит энергию на этот ток.`, `Input ${V(s.vin, 'en')}: both transistors are partly on, and a short current of ${amps(s.i, 'en')} flows straight from the supply to ground. While the input crosses the middle, the inverter spends energy on this current.`)
          : bi(`Вход ${V(s.vin, 'ru')}: открыт только ${s.vin < VM ? 'pMOS' : 'nMOS'}, выход ${V(s.vout, 'ru')}, а ток через пару ничтожен: ${amps(s.i, 'ru')}.`, `Input ${V(s.vin, 'en')}: only the ${s.vin < VM ? 'pMOS' : 'nMOS'} is on, the output is ${V(s.vout, 'en')}, and the current through the pair is tiny: ${amps(s.i, 'en')}.`),
        focus: both ? 'nmos' : undefined,
      };
    });
  }
  const now = st(vin, 'still');
  return [
    { id: 'lo', state: st(0, 'still'), caption: bi(`На входе 0 В. Затвор pMOS на 1,5 В ниже его истока, и pMOS открыт; nMOS закрыт. Выход соединён с питанием, ведро нагрузки полное: на выходе ${V(operating(0).vout, 'ru')}.`, `The input is at 0 V. The pMOS gate is 1.5 V below its source, so the pMOS is on; the nMOS is off. The output is joined to the supply, and the load bucket is full: the output is at ${V(operating(0).vout, 'en')}.`), focus: 'pmos' },
    { id: 'drain', state: { ...st(VDD, 'drain'), vout: VDD / 2 }, caption: bi('Вход поднялся до 1,5 В. nMOS открылся, pMOS закрылся, и заряд ведра стекает через nMOS в землю.', 'The input has risen to 1.5 V. The nMOS has turned on, the pMOS has turned off, and the bucket’s charge drains through the nMOS to ground.'), focus: 'nmos' },
    { id: 'hi', state: st(VDD, 'still'), caption: bi(`Ведро пустое: на выходе ${V(operating(VDD).vout, 'ru')}. Открыт только nMOS, и от питания к земле пути нет, поэтому ток через пару почти нулевой.`, `The bucket is empty: the output is at ${V(operating(VDD).vout, 'en')}. Only the nMOS is on, and there is no path from the supply to ground, so almost no current flows through the pair.`), focus: 'bucket' },
    { id: 'fill', state: { ...st(0, 'fill'), vout: VDD / 2 }, caption: bi('Вход снова упал до 0 В. pMOS открылся и наливает ведро зарядом от питания, nMOS закрыт.', 'The input has dropped to 0 V again. The pMOS has turned on and fills the bucket with charge from the supply, and the nMOS is off.'), focus: 'pmos' },
    { id: 'now', state: now, caption: bi(`Вход ${V(vin, 'ru')}, выход ${V(now.vout, 'ru')}. ${now.i > PEAK * 0.05 ? `Оба транзистора приоткрыты, и через них течёт сквозной ток ${amps(now.i, 'ru')}.` : `Открыт ${vin < VM ? 'pMOS' : 'nMOS'}, ток через пару ${amps(now.i, 'ru')}.`}`, `Input ${V(vin, 'en')}, output ${V(now.vout, 'en')}. ${now.i > PEAK * 0.05 ? `Both transistors are partly on, and a short current of ${amps(now.i, 'en')} flows through them.` : `The ${vin < VM ? 'pMOS' : 'nMOS'} is on, and the current through the pair is ${amps(now.i, 'en')}.`}`) },
  ];
}

const cards: PlaneModel<InvState>['cards'] = {
  pmos: { title: bi('pMOS, верхний транзистор', 'The pMOS, the upper transistor'), what: bi('Его исток соединён с питанием. Он открыт, когда вход ниже питания больше чем на порог, то есть когда на входе 0, и тогда соединяет выход с питанием. Он примерно втрое шире nMOS, потому что подвижность дырок во столько же раз меньше подвижности электронов.', 'Its source is tied to the supply. It is on when the input is more than a threshold below the supply, that is, when the input is 0, and then it joins the output to the supply. It is about three times wider than the nMOS, because the mobility of holes is that many times lower than that of electrons.'), who: bi('Ручка «Напряжение на входе».', 'The knob Input voltage.'), whoLabel: bi('Кто управляет', 'What controls it') },
  nmos: { title: bi('nMOS, нижний транзистор', 'The nMOS, the lower transistor'), what: bi('Его исток соединён с землёй. Он открыт, когда вход выше порога, то есть когда на входе 1, и тогда соединяет выход с землёй.', 'Its source is tied to ground. It is on when the input is above the threshold, that is, when the input is 1, and then it joins the output to ground.'), who: bi('Ручка «Напряжение на входе».', 'The knob Input voltage.'), whoLabel: bi('Кто управляет', 'What controls it') },
  bucket: { title: bi('Ёмкость нагрузки', 'The load capacitance'), what: bi('Входы следующих вентилей и провода к ним вместе образуют конденсатор. Чтобы выход поднялся до единицы, pMOS должен наполнить его зарядом, а чтобы опустился до нуля, nMOS должен этот заряд слить в землю.', 'The inputs of the next gates and the wires to them together form a capacitor. For the output to rise to 1, the pMOS must fill it with charge, and for it to fall to 0, the nMOS must drain that charge to ground.'), who: bi('Уровень в ведре — напряжение выхода, делённое на напряжение питания.', 'The level in the bucket is the output voltage divided by the supply voltage.'), whoLabel: bi('Как читать', 'How to read it') },
  vdd: { title: bi('Питание, 1,5 В', 'The supply, 1.5 V'), what: bi('Верхняя шина, к которой подключён исток pMOS.', 'The upper rail, to which the pMOS source is tied.'), who: bi('Напряжение питания в модели постоянно.', 'The supply voltage of the model is fixed.'), whoLabel: bi('Как изменить', 'How to change it') },
  gnd: { title: bi('Земля, 0 В', 'Ground, 0 V'), what: bi('Нижняя шина, к которой подключён исток nMOS.', 'The lower rail, to which the nMOS source is tied.'), who: bi('От неё отсчитываются все напряжения.', 'Every voltage is measured from it.'), whoLabel: bi('Роль', 'Role') },
  input: { title: bi('Вход', 'The input'), what: bi('Провод, соединённый с затворами обоих транзисторов. Ток в него не течёт: затворы отделены оксидом.', 'The wire joined to the gates of both transistors. No current flows into it: the oxide separates the gates.'), who: bi('Ручка «Напряжение на входе».', 'The knob Input voltage.'), whoLabel: bi('Как изменить', 'How to change it') },
  output: { title: bi('Выход', 'The output'), what: bi('Провод между стоками двух транзисторов. Его тянет к питанию pMOS и к земле nMOS.', 'The wire between the drains of the two transistors. The pMOS pulls it towards the supply and the nMOS towards ground.'), who: bi('Напряжение выхода решатель находит из равенства токов обоих транзисторов.', 'The solver finds the output voltage from the equality of the currents of the two transistors.'), whoLabel: bi('Кто считает', 'Who computes it') },
  plot: { title: bi('Передаточная характеристика', 'The transfer characteristic'), what: bi('Напряжение выхода в зависимости от напряжения входа. Она почти ступенька: пока вход ниже середины, выход у питания, после середины — у земли. Точка, где выход равен входу, — порог переключения; на графике её показывает пересечение с пунктирной диагональю.', 'The output voltage against the input voltage. It is almost a step: while the input is below the middle, the output sits at the supply, and after the middle at ground. The point where the output equals the input is the switching threshold; on the plot it is where the curve crosses the dashed diagonal.'), who: bi('Кривую строит решатель транзисторов.', 'The transistor solver draws the curve.'), whoLabel: bi('Кто считает', 'Who computes it') },
  meter: { title: bi('Сквозной ток', 'The short current'), what: bi('Ток, который идёт от питания в землю через оба транзистора сразу. В покое он ничтожен, а когда вход проходит середину, оба транзистора приоткрыты, и ток становится заметным.', 'The current that flows from the supply to ground through both transistors at once. At rest it is tiny, and when the input crosses the middle both transistors are partly on, and the current becomes noticeable.'), who: bi('Переключатель «Быстрый вход» проводит вход через середину.', 'The switch Fast input sweeps the input across the middle.'), whoLabel: bi('Как увидеть', 'How to see it') },
};

export const inverterModel: PlaneModel<InvState> = {
  id: 'arch.m04.inverter',
  block: 'arch',
  title: bi('Инвертор', 'The inverter'),
  summary: bi('Слева pMOS над nMOS между питанием и землёй; открытый транзистор светится зелёным, приоткрытый жёлтым. Справа от выхода ведро — ёмкость нагрузки: уровень в нём равен напряжению выхода. Справа передаточная характеристика, посчитанная по токам обоих транзисторов.', 'On the left is a pMOS above an nMOS between the supply and ground; a transistor that is on glows green, one that is partly on yellow. To the right of the output is a bucket, the load capacitance: its level equals the output voltage. On the right is the transfer characteristic computed from the currents of both transistors.'),
  concepts: ['arch.cmos-inverter', 'arch.transfer-curve'],
  knobs: [
    { id: 'vin', label: bi('Напряжение на входе', 'Input voltage'), kind: 'range', default: 0.3, min: 0, max: VDD, step: 0.05, format: (v) => num(v, 2, lang() as 'ru' | 'en'), unit: bi('В', 'V'), group: bi('Вход', 'The input') },
    { id: 'fast', label: bi('Быстрый вход: провести вход от 0 до 1,5 В', 'Fast input: sweep the input from 0 to 1.5 V'), kind: 'toggle', default: false, group: bi('Вход', 'The input') },
  ],
  cards,
  asks: [{
    id: 'mid',
    prompt: bi('Вы ставите вход ровно посередине переключения. Что происходит с транзисторами?', 'You set the input right in the middle of the switching. What happens to the transistors?'),
    options: [
      { id: 'both', text: bi('Оба приоткрыты, и от питания в землю течёт сквозной ток', 'Both are partly on, and a short current flows from the supply to ground') },
      { id: 'none', text: bi('Оба закрыты, и выход висит', 'Both are off, and the output floats') },
      { id: 'one', text: bi('Открыт ровно один, как всегда', 'Exactly one is on, as always') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'vin' && Math.abs(Number(p.vin) - VM) > 0.2 && Math.abs(Number(c.value) - VM) < 0.06,
    resolve: (f) => (f[f.length - 1].state.i > PEAK * 0.05 ? 'both' : 'one'),
    why: bi('Правило «открыт ровно один» верно только у краёв. В середине затвор каждого транзистора выше порога относительно его истока, оба проводят, и через них течёт сквозной ток. Поэтому вход вентиля должен проходить середину быстро.', 'The rule “exactly one is on” holds only near the ends. In the middle each transistor’s gate is above its threshold relative to its source, both conduct, and a short current flows through them. That is why a gate’s input must cross the middle quickly.'),
  }],
  // A knob shows its effect at once; the fast input starts its sweep from the beginning.
  jump: (c, frames) => (c.kind === 'param' && c.id === 'fast' && c.value === true ? 0 : frames.length - 1),
  autoplay: true,
  firstTouch: 'knob-vin',
  firstTouchLabel: bi('Меняйте напряжение на входе', 'Change the input voltage'),
  size: (n) => layout(n).size,
  run: (p) => invRun(p),
  plane: (f, _p, narrow) => {
    const s = f.state;
    const items: PlaneItem[] = [
      ...tickLabels([0, VDD], [0, VDD], [0.5, 1], [0.5, 1], 1),
      { t: 'segment', a: [0, 0], b: [VDD, VDD], fam: 'muted', dash: true, label: t(bi('выход = вход', 'output = input')) },
      { t: 'fn', f: (v) => operating(Math.round(v * 400) / 400).vout, a: 0, b: VDD, fam: 'data', sig: 'vtc' },
      { t: 'point', at: [s.vin, s.vout], fam: 'accent' },
    ];
    return { props: { x: [0, VDD], y: [0, VDD], grid: false, numbers: false, xLabel: t(bi('Vвх, В', 'Vin, V')), yLabel: t(bi('Vвых, В', 'Vout, V')), items }, box: layout(narrow).plot };
  },
  extra: (f, v) => {
    const L = layout(v.narrow).fig;
    const s = f.state, lg = lgOf();
    const cx = L.x + L.w * 0.42;
    const yT = L.y + 20, yB = L.y + L.h - 20, yM = (yT + yB) / 2;
    const pOn = s.mode === 'fill' ? 1 : s.mode === 'drain' ? 0 : Math.min(1, Ip(s.vin, Math.max(0, s.vout - 0.2)) / (PEAK * 4));
    const nOn = s.mode === 'drain' ? 1 : s.mode === 'fill' ? 0 : Math.min(1, In(s.vin, Math.min(VDD, s.vout + 0.2)) / (PEAK * 4));
    const shortI = s.i > PEAK * 0.05;
    const objs: Obj[] = [
      { key: 'vdd', kind: 'text', x: cx - 60, y: yT - 18, w: 120, h: 16, label: `${t(bi('питание', 'supply'))} 1,5 ${lg === 'ru' ? 'В' : 'V'}`.replace('1,5', num(VDD, 1, lg)), props: { size: 'small' }, card: 'vdd' },
      { key: 'w-vdd', kind: 'inv-wire', props: { pts: [[cx - 50, yT], [cx + 50, yT]], flow: 0 }, card: 'vdd' },
      { key: 'pmos', kind: 'inv-fet', x: cx - 35, y: yT, w: 70, h: yM - yT - 10, props: { p: true, on: pOn }, label: 'pMOS', sub: t(pOn > 0.5 ? bi('открыт', 'on') : pOn > 0.02 ? bi('приоткрыт', 'partly on') : bi('закрыт', 'off')), card: 'pmos' },
      { key: 'nmos', kind: 'inv-fet', x: cx - 35, y: yM + 10, w: 70, h: yB - yM - 10, props: { p: false, on: nOn }, label: 'nMOS', sub: t(nOn > 0.5 ? bi('открыт', 'on') : nOn > 0.02 ? bi('приоткрыт', 'partly on') : bi('закрыт', 'off')), card: 'nmos' },
      { key: 'w-gnd', kind: 'inv-wire', props: { pts: [[cx - 50, yB], [cx + 50, yB]], flow: 0 }, card: 'gnd' },
      { key: 'gnd', kind: 'text', x: cx - 60, y: yB + 4, w: 120, h: 16, label: `${t(bi('земля', 'ground'))} 0 ${lg === 'ru' ? 'В' : 'V'}`, props: { size: 'small' }, card: 'gnd' },
      { key: 'w-in', kind: 'inv-wire', props: { pts: [[L.x, yM], [cx - 35, yM]] }, card: 'input' },
      { key: 'w-g', kind: 'inv-wire', props: { pts: [[cx - 35, yT + (yM - 10 - yT) / 2], [cx - 35, yM + 10 + (yB - yM - 10) / 2]] }, card: 'input' },
      { key: 'in-t', kind: 'text', x: L.x - 6, y: yM - 22, w: 90, h: 16, label: `${t(bi('вход', 'in'))} ${V(s.vin, lg)}`, props: { size: 'small' }, card: 'input' },
      { key: 'w-out', kind: 'inv-wire', props: { pts: [[cx, yM - 10], [cx, yM + 10], [cx, yM], [L.x + L.w - 40, yM]], flow: s.mode === 'fill' || s.mode === 'drain' ? 1 : 0 }, card: 'output' },
      { key: 'out-t', kind: 'text', x: cx + 8, y: yM - 20, w: 90, h: 16, label: `${t(bi('выход', 'out'))} ${V(s.vout, lg)}`, props: { size: 'small' }, card: 'output' },
      { key: 'bucket', kind: 'inv-bucket', x: L.x + L.w - 60, y: yM - 10, w: 50, h: 60, value: s.vout / VDD, label: t(bi('нагрузка', 'load')), card: 'bucket' },
    ];
    // The paths of current: filling through the pMOS, draining through the nMOS, or straight through both.
    if (s.mode === 'fill') objs.push({ key: 'fl-p', kind: 'inv-wire', props: { pts: [[cx + 4, yT + 4], [cx + 4, yM - 4], [L.x + L.w - 40, yM - 4]], flow: 1 }, card: 'pmos' });
    if (s.mode === 'drain') objs.push({ key: 'fl-n', kind: 'inv-wire', props: { pts: [[L.x + L.w - 40, yM + 4], [cx + 4, yM + 4], [cx + 4, yB - 4]], flow: 1 }, card: 'nmos' });
    if (shortI && s.mode !== 'fill' && s.mode !== 'drain') objs.push({ key: 'fl-s', kind: 'inv-wire', props: { pts: [[cx + 4, yT + 4], [cx + 4, yB - 4]], flow: 1 }, state: 'short', card: 'meter' });
    const M = layout(v.narrow).meter;
    objs.push({ key: 'meter', kind: 'box', ...M, card: 'meter', state: shortI ? 'err' : undefined, props: { fam: 'neutral' }, label: lg === 'ru' ? `Сквозной ток через пару: ${amps(s.i, 'ru')}` : `Short current through the pair: ${amps(s.i, 'en')}`, sub: lg === 'ru' ? `порог переключения ${num(VM, 2, 'ru')} В, наибольший сквозной ток ${amps(PEAK, 'ru')}` : `switching threshold ${num(VM, 2, 'en')} V, largest short current ${amps(PEAK, 'en')}` });
    return objs;
  },
  values: (f, p) => {
    const s = f.state;
    return { vin: s.vin, vout: s.vout, i: s.i, fast: p.fast === true || p.fast === 'true', atVM: s.mode === 'still' && Math.abs(s.vout - s.vin) < 0.1, high: s.mode === 'still' && s.vin <= 0.3 && s.vout > VDD - 0.05, low: s.mode === 'still' && s.vin >= VDD - 0.3 && s.vout < 0.05 };
  },
  describe: (f) => {
    const s = f.state;
    return bi(`Вход ${V(s.vin, 'ru')}, выход ${V(s.vout, 'ru')}, ток через пару ${amps(s.i, 'ru')}. Порог переключения ${num(VM, 2, 'ru')} В.`, `Input ${V(s.vin, 'en')}, output ${V(s.vout, 'en')}, current through the pair ${amps(s.i, 'en')}. Switching threshold ${num(VM, 2, 'en')} V.`);
  },
  delta: (_prev, next, c, p0, p1): Bi | null => {
    const b = next[next.length - 1]?.state;
    if (!b || c.kind !== 'param' || c.id !== 'vin') return null;
    return bi(`Вход изменился с ${V(Number(p0.vin), 'ru')} до ${V(Number(p1.vin), 'ru')}, и выход стал ${V(b.vout, 'ru')}.`, `The input changed from ${V(Number(p0.vin), 'en')} to ${V(Number(p1.vin), 'en')}, and the output is now ${V(b.vout, 'en')}.`);
  },
  tasks: [
    { id: 'high', label: bi('Подайте на вход логический ноль (не выше 0,3 В) и убедитесь, что выход у питания.', 'Give the input a logic 0 (0.3 V or less) and make sure the output is at the supply.'), check: { when: 'plane.values.high = true' } },
    { id: 'low', label: bi('Подайте на вход логическую единицу (не ниже 1,2 В) и убедитесь, что выход у земли.', 'Give the input a logic 1 (1.2 V or more) and make sure the output is at ground.'), check: { when: 'plane.values.low = true' } },
    { id: 'vm', label: bi('Найдите порог переключения: вход, при котором выход равен входу (с точностью до 0,1 В).', 'Find the switching threshold: the input at which the output equals the input (to within 0.1 V).'), check: { when: 'plane.values.atVM = true' }, hint: bi('Точка на графике должна лечь на пунктирную диагональ.', 'The point on the plot must land on the dashed diagonal.') },
  ],
  done: bi(`Порог переключения этого инвертора ${num(VM, 2, 'ru')} В, почти половина питания: pMOS сделан шире, чтобы тянуть вверх так же сильно, как nMOS тянет вниз.`, `The switching threshold of this inverter is ${num(VM, 2, 'en')} V, almost half the supply: the pMOS is made wider so that it pulls up as hard as the nMOS pulls down.`),
};
