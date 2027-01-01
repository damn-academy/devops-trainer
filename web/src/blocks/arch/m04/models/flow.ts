// «Поток электронов в транзисторе» in two parts, on the two-dimensional MOSFET
// cross-section of engine/semi/mosfet.ts.
//
// Part 1 (arch.m04.gate, lesson 4.1): the gate alone. The run raises the gate
// from 0 V: holes leave the surface, a depletion region opens, then electrons
// gather under the oxide into a channel. The plot beside it is the electron
// concentration at the surface against the gate voltage, with the line of the
// substrate's hole concentration: where the curve crosses the line is the
// threshold, and the task is to find it with the knob.
//
// Part 2 (arch.m04.drain, lesson 4.2): the drain. The run raises the drain
// voltage: electrons stream along the channel, it thins at the drain and
// pinches off, and the current stops growing. The plot is the drain current
// against the drain voltage; the learner keeps curves for several gate
// voltages, and a switch turns the device into a pMOS.

import { bi, lang, t, type Bi } from '../../../../core/i18n';
import type { Frame, Params } from '../../../deep/explainers/kit';
import type { PlaneModel } from '../../../../engine/plane/model';
import type { Obj, PlaneItem } from '../../../../engine/scene';
import { drainCurrent, mosfetParams, surfacePotential, type MosfetSolution } from '../../../../engine/semi/mosfet';
import { amps, num, sci } from '../../m03/models/fmt';
import { tickLabels } from '../../m03/models/axes';
import { mos, sectionObjs, specOf, surfaceDensity, type Box } from './section';

const lgOf = () => lang() as 'ru' | 'en';
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const sup = (n: number) => String(n).split('').map((d) => SUP[Number(d)]).join('');
const V = (v: number, lg: 'ru' | 'en') => `${v < 0 ? '−' : ''}${num(Math.abs(v), 2, lg)} ${lg === 'ru' ? 'В' : 'V'}`;

/** The threshold of the transistor of the models (nMOS form), V. */
export const VT = mos('n', 0, 0.1).Vt;
/** Holes per cm³ in the substrate. */
export const NA = specOf('n').N;

// ── shared cards ─────────────────────────────────────────────────────────────

const cards: PlaneModel<unknown>['cards'] = {
  gate: { title: bi('Затвор', 'The gate'), what: bi('Проводящий электрод над каналом. Ток через него не идёт: он отделён от кремния оксидом и действует на носители только полем, как обкладка конденсатора.', 'A conducting electrode over the channel. No current flows through it: the oxide separates it from the silicon, and it acts on the carriers only by its field, like a capacitor plate.'), who: bi('Ручка «Напряжение затвора».', 'The knob Gate voltage.'), whoLabel: bi('Как изменить', 'How to change it') },
  oxide: { title: bi('Подзатворный оксид', 'The gate oxide'), what: bi('Слой изолятора толщиной 4 нм между затвором и кремнием. Ток через него не идёт, а поле затвора проходит насквозь. Чем тоньше оксид, тем сильнее затвор действует на кремний.', 'A layer of insulator 4 nm thick between the gate and the silicon. No current flows through it, while the field of the gate passes straight through. The thinner the oxide, the stronger the gate acts on the silicon.'), who: bi('В модели толщина задана; на рисунке слой утолщён, иначе его не было бы видно.', 'In the model the thickness is fixed; in the drawing the layer is thickened, or it would not be visible.'), whoLabel: bi('Масштаб', 'Scale') },
  source: { title: bi('Исток', 'The source'), what: bi('Область кремния, густо легированная донорами (n⁺): в ней много свободных электронов. Отсюда электроны входят в канал. Все напряжения модели отсчитываются от истока.', 'A region of silicon heavily doped with donors (n⁺): it holds many free electrons. Electrons enter the channel from here. Every voltage of the model is measured from the source.'), who: bi('Подключён к земле.', 'It is connected to ground.'), whoLabel: bi('Подключение', 'Connection') },
  drain: { title: bi('Сток', 'The drain'), what: bi('Такая же область n⁺, как исток, на другом конце канала. Плюс на стоке тянет электроны из канала к себе.', 'An n⁺ region like the source, at the other end of the channel. A plus on the drain pulls the electrons of the channel towards itself.'), who: bi('Ручка «Напряжение стока».', 'The knob Drain voltage.'), whoLabel: bi('Как изменить', 'How to change it') },
  sub: { title: bi('Подложка', 'The substrate'), what: bi('Кремний p-типа, 3·10¹⁷ атомов бора в кубическом сантиметре: основные носители здесь дырки. Между истоком и стоком стоят два p-n-перехода навстречу друг другу, поэтому без канала ток между ними не идёт.', 'p-type silicon with 3 × 10¹⁷ boron atoms per cubic centimetre: the majority carriers here are holes. Two p-n junctions stand back to back between the source and the drain, so without a channel no current flows between them.'), who: bi('Подключена к земле, как исток.', 'It is connected to ground, like the source.'), whoLabel: bi('Подключение', 'Connection') },
  channel: { title: bi('Карта концентраций', 'The concentration map'), what: bi('Каждая клетка под затвором окрашена по концентрации, которую посчитал решатель: тёмно-синий — много электронов, бледно-розовый — дырки подложки. Глубина показана в растянутом масштабе у поверхности: канал толщиной в несколько нанометров иначе был бы невидим.', 'Each cell under the gate is coloured by the concentration the solver computed: dark blue means many electrons, pale pink the holes of the substrate. Depth is stretched near the surface: a channel a few nanometres thick would otherwise be invisible.'), who: bi('Решатель считает каждый столбец заново при каждом движении ручки.', 'The solver recomputes every column at each move of a knob.'), whoLabel: bi('Кто считает', 'Who computes it') },
  depl: { title: bi('Граница обеднённой области', 'The edge of the depletion region'), what: bi('Выше этой линии дырок меньше половины от числа атомов бора: плюс на затворе оттолкнул их вглубь, и остались неподвижные ионы бора «−». Это та же обеднённая область, что у p-n-перехода.', 'Above this line there are fewer holes than half the number of boron atoms: the plus on the gate has pushed them deeper, and the fixed boron ions «−» are left. It is the same depletion region as at a p-n junction.'), who: bi('Чем выше напряжение затвора, тем глубже граница, пока не появится канал.', 'The higher the gate voltage, the deeper the edge, until a channel appears.'), whoLabel: bi('Как изменить', 'How to change it') },
  subcar: { title: bi('Дырки подложки', 'The holes of the substrate'), what: bi('Основные носители подложки p-типа. Плюс на затворе отталкивает их от поверхности, и они уходят ниже границы обеднённой области.', 'The majority carriers of the p-type substrate. A plus on the gate repels them from the surface, and they move below the edge of the depletion region.'), who: bi('Их положение следует за границей, которую посчитал решатель.', 'Their position follows the edge the solver computed.'), whoLabel: bi('Кто считает', 'Who computes it') },
  sdcar: { title: bi('Электроны истока и стока', 'The electrons of the source and drain'), what: bi('Свободные электроны областей n⁺. Их много всегда, независимо от затвора.', 'The free electrons of the n⁺ regions. There are always many of them, whatever the gate does.'), who: bi('Их дали атомы донора при легировании.', 'The donor atoms gave them at doping.'), whoLabel: bi('Откуда берутся', 'Where they come from') },
  chcar: { title: bi('Электроны канала', 'The electrons of the channel'), what: bi('Электроны, которых затвор собрал под оксидом. Точек тем больше, чем больше заряд канала, а бегут они тем быстрее, чем тоньше канал в этом месте: ток один и тот же по всей длине, поэтому в узком месте электроны летят быстрее.', 'The electrons the gate gathered under the oxide. The more charge in the channel, the more dots, and they run faster where the channel is thinner: the current is the same along the whole length, so in a narrow place the electrons fly faster.'), who: bi('Число точек растёт с напряжением затвора, скорость — с напряжением стока.', 'The number of dots grows with the gate voltage, their speed with the drain voltage.'), whoLabel: bi('Как изменить', 'How to change it') },
  'sub-p': { title: bi('Подложка pMOS', 'The pMOS substrate'), what: bi('Кремний n-типа: основные носители здесь электроны. pMOS — зеркальный близнец nMOS, в котором поменялись местами доноры и акцепторы, электроны и дырки, плюс и минус.', 'n-type silicon: the majority carriers here are electrons. A pMOS is the mirror twin of the nMOS with donors and acceptors, electrons and holes, plus and minus swapped.'), who: bi('Подключена к истоку.', 'It is connected to the source.'), whoLabel: bi('Подключение', 'Connection') },
  'source-p': { title: bi('Исток pMOS', 'The pMOS source'), what: bi('Область p⁺ с множеством дырок. Отсюда дырки входят в канал. Напряжения отсчитываются от истока, поэтому затвор и сток pMOS открывают его минусом.', 'A p⁺ region with many holes. Holes enter the channel from here. Voltages are measured from the source, so the gate and drain of a pMOS turn it on with a minus.'), who: bi('В схемах исток pMOS обычно соединён с питанием.', 'In circuits the pMOS source is usually tied to the supply.'), whoLabel: bi('Подключение', 'Connection') },
  'drain-p': { title: bi('Сток pMOS', 'The pMOS drain'), what: bi('Область p⁺ на другом конце канала. Минус на стоке относительно истока тянет к себе дырки канала.', 'A p⁺ region at the other end of the channel. A minus on the drain relative to the source pulls the holes of the channel towards itself.'), who: bi('Ручка «Насколько сток ниже истока».', 'The knob How far the drain is below the source.'), whoLabel: bi('Как изменить', 'How to change it') },
  'subcar-p': { title: bi('Электроны подложки', 'The electrons of the substrate'), what: bi('Основные носители подложки n-типа. Минус на затворе отталкивает их от поверхности, и они уходят ниже границы обеднённой области.', 'The majority carriers of the n-type substrate. A minus on the gate repels them from the surface, and they move below the edge of the depletion region.'), who: bi('Их положение следует за границей, которую посчитал решатель.', 'Their position follows the edge the solver computed.'), whoLabel: bi('Кто считает', 'Who computes it') },
  'sdcar-p': { title: bi('Дырки истока и стока', 'The holes of the source and drain'), what: bi('Дырки областей p⁺. Их много всегда, независимо от затвора.', 'The holes of the p⁺ regions. There are always many of them, whatever the gate does.'), who: bi('Их дали атомы акцептора при легировании.', 'The acceptor atoms gave them at doping.'), whoLabel: bi('Откуда берутся', 'Where they come from') },
  'chcar-p': { title: bi('Дырки канала', 'The holes of the channel'), what: bi('Дырки, которых минус на затворе собрал под оксидом. Подвижность дырок примерно втрое меньше подвижности электронов, поэтому при тех же напряжениях ток pMOS меньше, чем у nMOS такой же ширины.', 'Holes gathered under the oxide by the minus on the gate. The mobility of holes is about three times lower than that of electrons, so at the same voltages a pMOS carries less current than an nMOS of the same width.'), who: bi('Число точек растёт с напряжением затвора, скорость — с напряжением стока.', 'The number of dots grows with the gate voltage, their speed with the drain voltage.'), whoLabel: bi('Как изменить', 'How to change it') },
  plot: { title: bi('График', 'The plot'), what: bi('График строит решатель по тем же формулам, что и разрез слева.', 'The solver draws the plot from the same equations as the cross-section on the left.'), who: bi('Текущая точка следует за ручками.', 'The current point follows the knobs.'), whoLabel: bi('Как изменить', 'How to change it') },
  meter: { title: bi('Показания', 'The readings'), what: bi('Ток стока и режим транзистора при текущих напряжениях, по расчёту решателя для транзистора длиной 1 мкм и шириной 10 мкм.', 'The drain current and the region of the transistor at the present voltages, as the solver computes them for a transistor 1 μm long and 10 μm wide.'), who: bi('Ручки напряжений.', 'The voltage knobs.'), whoLabel: bi('Как изменить', 'How to change it') },
};

const regionName = (r: MosfetSolution['region']): Bi => (r === 'cutoff' ? bi('отсечка', 'cutoff') : r === 'linear' ? bi('линейная область', 'linear region') : bi('насыщение', 'saturation'));

// ── part 1: the gate ─────────────────────────────────────────────────────────

export interface GateState { Vg: number; sol: MosfetSolution; step: number }

const GATE_VD = 0.1;
const gateLayout = (narrow: boolean): { sec: Box; plot: Box; meter: Box; size: { w: number; h: number } } => (narrow
  ? { sec: { x: 20, y: 30, w: 320, h: 250 }, meter: { x: 12, y: 300, w: 336, h: 58 }, plot: { x: 0, y: 372, w: 360, h: 320 }, size: { w: 360, h: 700 } }
  : { sec: { x: 20, y: 34, w: 440, h: 270 }, meter: { x: 20, y: 330, w: 440, h: 58 }, plot: { x: 480, y: 30, w: 290, h: 370 }, size: { w: 780, h: 410 } });

const KN = mosfetParams(specOf('n'));
/** lg of the surface electron concentration at the source end, straight from the surface potential (cheap enough for the plot). */
const lgN = (Vg: number) => Math.log10(Math.max(1, ((KN.ni * KN.ni) / NA) * Math.exp(surfacePotential(specOf('n'), Vg, 0, KN) / KN.Vt)));

export function gateRun(p: Params): Frame<GateState>[] {
  const Vg = Math.round(Number(p.Vg) * 100) / 100;
  const at = (v: number, step: number) => ({ Vg: v, sol: mos('n', v, GATE_VD), step });
  const d = (v: number) => num(mos('n', v, GATE_VD).depl[20] * 1e7, 0, 'ru');
  const de = (v: number) => num(mos('n', v, GATE_VD).depl[20] * 1e7, 0, 'en');
  const now = mos('n', Vg, GATE_VD);
  const ns = surfaceDensity(now);
  return [
    { id: 'g0', caption: bi('Затвор под нулём. Дырки подложки стоят у самой поверхности, электронов под оксидом почти нет, и между истоком и стоком нет пути для тока.', 'The gate is at zero. The holes of the substrate sit right at the surface, there are almost no electrons under the oxide, and there is no path for current between the source and the drain.'), state: at(0, 0) },
    { id: 'g1', caption: bi(`На затвор подали +0,25 В. Плюс оттолкнул дырки вглубь: под оксидом открылась обеднённая область глубиной около ${d(0.25)} нм, где остались только ионы бора «−». Канала ещё нет.`, `The gate is at +0.25 V. The plus has pushed the holes deeper: a depletion region about ${de(0.25)} nm deep has opened under the oxide, where only the boron ions «−» are left. There is no channel yet.`), state: at(0.25, 1), focus: 'edge' },
    { id: 'g2', caption: bi(`Затвор на +${num(VT, 2, 'ru')} В, на пороге. Граница обеднённой области почти перестала опускаться, а у поверхности собралось столько же электронов, сколько дырок в подложке: 3·10¹⁷ в кубическом сантиметре. Кремний у поверхности стал n-типа.`, `The gate is at +${num(VT, 2, 'en')} V, at the threshold. The edge of the depletion region has almost stopped going down, and as many electrons have gathered at the surface as the substrate has holes: 3 × 10¹⁷ per cubic centimetre. At the surface the silicon has turned n-type.`), state: at(Math.round(VT * 100) / 100, 2), focus: 'grid' },
    { id: 'now', caption: bi(`Затвор на ${V(Vg, 'ru')}. ${ns >= NA ? `Под оксидом тёмно-синий слой электронов, ${sci(ns, 'ru')} см⁻³ у поверхности: это канал, и он соединил исток со стоком. При 0,1 В на стоке течёт ${amps(now.Id, 'ru')}.` : `Электронов у поверхности ${sci(ns, 'ru')} см⁻³, меньше, чем дырок в подложке, и канала нет: ток стока всего ${amps(now.Id, 'ru')}.`}`, `The gate is at ${V(Vg, 'en')}. ${ns >= NA ? `Under the oxide there is a dark blue layer of electrons, ${sci(ns, 'en')} cm⁻³ at the surface: this is the channel, and it has joined the source to the drain. With 0.1 V on the drain, ${amps(now.Id, 'en')} flows.` : `There are ${sci(ns, 'en')} electrons per cm³ at the surface, fewer than the holes of the substrate, and there is no channel: the drain current is only ${amps(now.Id, 'en')}.`}`), state: at(Vg, 3), focus: 'flow' },
  ];
}

export const gateModel: PlaneModel<GateState> = {
  id: 'arch.m04.gate',
  block: 'arch',
  title: bi('Поток электронов в транзисторе: затвор', 'The flow of electrons in a transistor: the gate'),
  summary: bi('Слева поперечный разрез МОП-транзистора: сверху затвор и тонкий оксид, по краям исток и сток n⁺, внизу подложка p-типа. Синие точки — электроны, розовые кольца — дырки, цвет клеток — концентрация, которую посчитал решатель. Справа концентрация электронов у поверхности в зависимости от напряжения затвора.', 'On the left is a cross-section of a MOS transistor: the gate and the thin oxide on top, the n⁺ source and drain at the sides, the p-type substrate below. Blue dots are electrons, pink rings are holes, and the colour of the cells is the concentration the solver computed. On the right is the electron concentration at the surface against the gate voltage.'),
  concepts: ['arch.mos-capacitor', 'arch.gate-oxide', 'arch.inversion-channel', 'arch.threshold-voltage'],
  knobs: [{ id: 'Vg', label: bi('Напряжение затвора относительно истока', 'Gate voltage relative to the source'), kind: 'range', default: 1.2, min: 0, max: 2, step: 0.05, format: (v) => num(v, 2, lang() as 'ru' | 'en'), unit: bi('В', 'V'), group: bi('Затвор', 'The gate') }],
  cards: cards as PlaneModel<GateState>['cards'],
  asks: [{
    id: 'down',
    prompt: bi('Вы опускаете напряжение затвора до 0,2 В. Что станет с тёмно-синим слоем под оксидом?', 'You lower the gate voltage to 0.2 V. What will happen to the dark blue layer under the oxide?'),
    options: [
      { id: 'gone', text: bi('Слой исчезнет: электронов у поверхности станет меньше, чем дырок в подложке, и канала не будет', 'The layer will vanish: there will be fewer electrons at the surface than holes in the substrate, and no channel') },
      { id: 'stay', text: bi('Слой останется: электроны уже собрались и никуда не денутся', 'The layer will stay: the electrons have gathered and will not go anywhere') },
      { id: 'thick', text: bi('Слой станет толще, потому что дырки вернутся к поверхности', 'The layer will become thicker, because the holes will come back to the surface') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'Vg' && Number(p.Vg) >= 0.6 && Number(c.value) <= 0.25,
    resolve: (f) => (surfaceDensity(f[f.length - 1].state.sol) < NA ? 'gone' : 'stay'),
    why: bi('Канал существует, только пока затвор держит напряжение выше порога. Электроны канала пришли из истока и стока; когда поле затвора ослабло, они ушли обратно, и у поверхности снова только обеднённая область.', 'The channel exists only while the gate holds a voltage above the threshold. The electrons of the channel came from the source and the drain; when the gate’s field weakened, they went back, and only the depletion region is left at the surface.'),
  }],
  jump: (_c, frames) => frames.length - 1,
  autoplay: true,
  firstTouch: 'knob-Vg',
  firstTouchLabel: bi('Меняйте напряжение затвора', 'Change the gate voltage'),
  size: (n) => gateLayout(n).size,
  run: (p) => gateRun(p),
  plane: (f, _p, narrow) => {
    const Vg = f.state.Vg;
    const items: PlaneItem[] = [
      ...[0.5, 1, 1.5].map((x) => ({ t: 'label' as const, at: [x - 0.06, 5] as [number, number], text: num(x, 1, lgOf()), fam: 'muted' as const })),
      ...[8, 12, 16, 20].map((y) => ({ t: 'label' as const, at: [0.03, y] as [number, number], text: `10${sup(y)}`, fam: 'muted' as const })),
      { t: 'line', a: [0, Math.log10(NA)], b: [2, Math.log10(NA)], fam: 'muted', dash: true, label: t(bi('дырок в подложке', 'holes in the substrate')) },
      { t: 'fn', f: lgN, a: 0, b: 2, fam: 'data', sig: 'lgn' },
      { t: 'point', at: [Vg, lgN(Vg)], fam: 'accent' },
    ];
    return { props: { x: [0, 2], y: [4, 21.5], grid: false, numbers: false, xLabel: t(bi('Vзатв, В', 'Vgate, V')), yLabel: t(bi('электронов у поверхности, см⁻³', 'electrons at the surface, cm⁻³')), items }, box: gateLayout(narrow).plot };
  },
  extra: (f, v) => {
    const L = gateLayout(v.narrow);
    const st = f.state, lg = lgOf();
    const ns = surfaceDensity(st.sol);
    const objs: Obj[] = sectionObjs(st.sol, L.sec, { showDrain: true });
    objs.push({ key: 'meter', kind: 'box', ...L.meter, card: 'meter', props: { fam: ns >= NA ? 'node' : 'neutral' },
      label: lg === 'ru' ? `Электронов у поверхности ${sci(ns, 'ru')} в см³` : `Electrons at the surface: ${sci(ns, 'en')} per cm³`,
      sub: lg === 'ru' ? `дырок в подложке ${sci(NA, 'ru')} в см³; ток стока ${amps(st.sol.Id, 'ru')}` : `holes in the substrate: ${sci(NA, 'en')} per cm³; drain current ${amps(st.sol.Id, 'en')}` });
    return objs;
  },
  values: (f) => {
    const st = f.state;
    return { Vg: st.Vg, ns: surfaceDensity(st.sol), Id: st.sol.Id, Vt: VT, channel: surfaceDensity(st.sol) >= NA, nearT: surfaceDensity(st.sol) >= NA && st.Vg <= VT + 0.1 + 1e-9 };
  },
  describe: (f) => {
    const st = f.state, ns = surfaceDensity(st.sol);
    return bi(`Напряжение затвора ${V(st.Vg, 'ru')}. Электронов у поверхности ${sci(ns, 'ru')} см⁻³, дырок в подложке ${sci(NA, 'ru')} см⁻³; канал ${ns >= NA ? 'есть' : 'не образовался'}. Ток стока при 0,1 В: ${amps(st.sol.Id, 'ru')}.`, `Gate voltage ${V(st.Vg, 'en')}. Electrons at the surface ${sci(ns, 'en')} cm⁻³, holes in the substrate ${sci(NA, 'en')} cm⁻³; ${ns >= NA ? 'there is a channel' : 'no channel has formed'}. Drain current at 0.1 V: ${amps(st.sol.Id, 'en')}.`);
  },
  delta: (prev, next, c, p0, p1) => {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (!a || !b || c.kind !== 'param') return null;
    const k = b.sol.Id / Math.max(1e-18, a.sol.Id);
    return bi(`Затвор изменился с ${V(Number(p0.Vg), 'ru')} до ${V(Number(p1.Vg), 'ru')}. Электронов у поверхности стало ${sci(surfaceDensity(b.sol), 'ru')} см⁻³, а ток стока изменился в ${num(k >= 1 ? k : 1 / k, k > 10 || k < 0.1 ? 0 : 1, 'ru')} раза.`, `The gate changed from ${V(Number(p0.Vg), 'en')} to ${V(Number(p1.Vg), 'en')}. The surface now holds ${sci(surfaceDensity(b.sol), 'en')} electrons per cm³, and the drain current changed ${num(k >= 1 ? k : 1 / k, k > 10 || k < 0.1 ? 0 : 1, 'en')} times.`);
  },
  tasks: [
    { id: 'threshold', label: bi('Найдите порог: самое низкое напряжение затвора, при котором электронов у поверхности не меньше, чем дырок в подложке (с точностью до 0,1 В).', 'Find the threshold: the lowest gate voltage at which the surface holds at least as many electrons as the substrate holds holes (to within 0.1 V).'), check: { when: 'plane.values.nearT = true' }, hint: bi('Опускайте напряжение, следя за точкой на графике: порог там, где кривая пересекает пунктир. Шаг ручки 0,05 В.', 'Lower the voltage while watching the point on the plot: the threshold is where the curve crosses the dashes. The knob moves in steps of 0.05 V.') },
  ],
  done: bi(`Порог этого транзистора около ${num(VT, 2, 'ru')} В. Ниже него под оксидом только обеднённая область, выше — канал, и ток стока растёт с каждым десятым вольта.`, `The threshold of this transistor is about ${num(VT, 2, 'en')} V. Below it there is only the depletion region under the oxide; above it there is a channel, and the drain current grows with every tenth of a volt.`),
};

// ── part 2: the drain ────────────────────────────────────────────────────────

export interface DrainState { type: 'n' | 'p'; Vg: number; Vd: number; sol: MosfetSolution; fam: number[] }

const drainLayout = gateLayout;
const IMAX = (type: 'n' | 'p') => (type === 'n' ? 3.5 : 1.5);

export const parseFam = (s: unknown): number[] => [...new Set(String(s ?? '').split(',').filter((x) => x.trim() !== '').map(Number).filter((v) => Number.isFinite(v) && v >= 0 && v <= 2))].sort((a, b) => a - b).slice(-6);

const knobsOf = (p: Params) => {
  const type = p.type === 'p' ? 'p' : 'n';
  // Magnitudes: a pMOS gets the same numbers below its source.
  const Vg = Math.round((type === 'n' ? Number(p.Vg) : Number(p.Vgp)) * 100) / 100;
  const Vd = Math.round((type === 'n' ? Number(p.Vd) : Number(p.Vdp)) * 100) / 100;
  return { type: type as 'n' | 'p', Vg, Vd };
};

export function drainRun(p: Params): Frame<DrainState>[] {
  const { type, Vg, Vd } = knobsOf(p);
  const sg = type === 'n' ? 1 : -1;
  const fam = parseFam(p.fam);
  const at = (vd: number): DrainState => ({ type, Vg: sg * Vg, Vd: sg * vd, sol: mos(type, sg * Vg, sg * vd), fam });
  const s0 = mos(type, sg * Vg, 0.05 * sg);
  const sat = Math.abs(s0.Vdsat);
  const now = at(Vd);
  const carrier = type === 'n' ? bi('электроны', 'electrons') : bi('дырки', 'holes');
  return [
    { id: 'd0', caption: bi(`Затвор держит канал, а сток почти под тем же напряжением, что исток: ${t(carrier)} почти стоят в канале, и ток небольшой, ${amps(s0.Id, 'ru')}.`, `The gate holds the channel, and the drain is at nearly the same voltage as the source: the ${carrier.en} barely move in the channel, and the current is small, ${amps(s0.Id, 'en')}.`), state: at(0.05) },
    { id: 'd1', caption: bi(`Сток поднят до ${num(sat / 2, 2, 'ru')} В. Поле вдоль канала погнало носители от истока к стоку, и канал у стока стал тоньше: там электроны бегут быстрее. Ток вырос до ${amps(mos(type, sg * Vg, sg * sat / 2).Id, 'ru')}: это линейная область.`, `The drain is raised to ${num(sat / 2, 2, 'en')} V. The field along the channel drives the carriers from the source to the drain, and the channel has thinned at the drain, where they run faster. The current has grown to ${amps(mos(type, sg * Vg, sg * sat / 2).Id, 'en')}: this is the linear region.`), state: at(sat / 2), focus: 'flow' },
    { id: 'd2', caption: bi(`Сток на ${num(Math.min(2, sat * 1.6), 2, 'ru')} В, выше ${num(sat, 2, 'ru')} В. Канал у стока пережат: носители проскакивают узкое место в сильном поле, а ток почти перестал расти, ${amps(mos(type, sg * Vg, sg * Math.min(2, sat * 1.6)).Id, 'ru')}. Это насыщение.`, `The drain is at ${num(Math.min(2, sat * 1.6), 2, 'en')} V, above ${num(sat, 2, 'en')} V. The channel is pinched off at the drain: the carriers race through the narrow place in a strong field, and the current has almost stopped growing, ${amps(mos(type, sg * Vg, sg * Math.min(2, sat * 1.6)).Id, 'en')}. This is saturation.`), state: at(Math.min(2, sat * 1.6)), focus: 'flow' },
    { id: 'now', caption: bi(`Затвор ${V(sg * Vg, 'ru')}, сток ${V(sg * Vd, 'ru')}: ${t(regionName(now.sol.region))}, ток ${amps(Math.abs(now.sol.Id), 'ru')}.`, `Gate ${V(sg * Vg, 'en')}, drain ${V(sg * Vd, 'en')}: ${regionName(now.sol.region).en}, current ${amps(Math.abs(now.sol.Id), 'en')}.`), state: now },
  ];
}

const addFam = (p: Params): Params => {
  const { type, Vg } = knobsOf(p);
  return type === 'n' ? { ...p, fam: parseFam(`${p.fam ?? ''},${Vg}`).join(',') } : { ...p, famp: parseFam(`${p.famp ?? ''},${Vg}`).join(',') };
};

export const drainModel: PlaneModel<DrainState> = {
  id: 'arch.m04.drain',
  block: 'arch',
  title: bi('Поток электронов в транзисторе: сток', 'The flow of electrons in a transistor: the drain'),
  summary: bi('Тот же разрез nMOS, теперь с напряжением на стоке. Электроны текут по каналу от истока к стоку, и по скорости точек видно, где канал тонкий. Справа ток стока в зависимости от напряжения стока; кривые для разных напряжений затвора вы оставляете на графике сами. Переключатель делает из транзистора pMOS.', 'The same cross-section of an nMOS, now with a voltage on the drain. Electrons flow along the channel from the source to the drain, and the speed of the dots shows where the channel is thin. On the right is the drain current against the drain voltage; you keep curves for different gate voltages on the plot yourself. A switch turns the transistor into a pMOS.'),
  concepts: ['arch.mosfet-regions', 'arch.nmos', 'arch.pmos'],
  knobs: [
    { id: 'type', label: bi('Транзистор', 'Transistor'), kind: 'choice', default: 'n', options: [{ id: 'n', label: bi('nMOS', 'nMOS') }, { id: 'p', label: bi('pMOS', 'pMOS') }], group: bi('Устройство', 'The device') },
    { id: 'Vg', label: bi('Напряжение затвора относительно истока', 'Gate voltage relative to the source'), kind: 'range', default: 1.2, min: 0, max: 2, step: 0.05, format: (v) => num(v, 2, lang() as 'ru' | 'en'), unit: bi('В', 'V'), group: bi('Затвор и сток', 'Gate and drain'), when: (p) => p.type !== 'p' },
    { id: 'Vd', label: bi('Напряжение стока относительно истока', 'Drain voltage relative to the source'), kind: 'range', default: 1.5, min: 0, max: 2, step: 0.05, format: (v) => num(v, 2, lang() as 'ru' | 'en'), unit: bi('В', 'V'), group: bi('Затвор и сток', 'Gate and drain'), when: (p) => p.type !== 'p' },
    { id: 'Vgp', label: bi('Насколько затвор ниже истока', 'How far the gate is below the source'), kind: 'range', default: 1.2, min: 0, max: 2, step: 0.05, format: (v) => `−${num(v, 2, lang() as 'ru' | 'en')}`, unit: bi('В', 'V'), group: bi('Затвор и сток', 'Gate and drain'), when: (p) => p.type === 'p' },
    { id: 'Vdp', label: bi('Насколько сток ниже истока', 'How far the drain is below the source'), kind: 'range', default: 1.5, min: 0, max: 2, step: 0.05, format: (v) => `−${num(v, 2, lang() as 'ru' | 'en')}`, unit: bi('В', 'V'), group: bi('Затвор и сток', 'Gate and drain'), when: (p) => p.type === 'p' },
    { id: 'fam', label: bi('Оставленные кривые nMOS', 'Kept nMOS curves'), kind: 'choice', default: '', hidden: true },
    { id: 'famp', label: bi('Оставленные кривые pMOS', 'Kept pMOS curves'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    { id: 'keep', label: bi('Оставить кривую на графике', 'Keep the curve on the plot'), apply: addFam },
    { id: 'wipe', label: bi('Стереть кривые', 'Clear the curves'), apply: (p) => ({ ...p, fam: '', famp: '' }) },
  ],
  cards: cards as PlaneModel<DrainState>['cards'],
  asks: [{
    id: 'sat',
    prompt: bi('Сток уже выше точки пережатия канала. Вы поднимаете его ещё на полвольта. Что будет с током?', 'The drain is already above the point where the channel pinches off. You raise it by another half volt. What will happen to the current?'),
    options: [
      { id: 'flat', text: bi('Почти не изменится: канал у стока уже пережат', 'It will hardly change: the channel is already pinched off at the drain') },
      { id: 'lin', text: bi('Вырастет пропорционально напряжению, как в резисторе', 'It will grow in proportion to the voltage, as in a resistor') },
      { id: 'zero', text: bi('Упадёт до нуля, потому что канал пережат', 'It will drop to zero, because the channel is pinched off') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'Vd' && p.type !== 'p' && Number(p.Vd) >= Math.abs(mos('n', Number(p.Vg), 0.05).Vdsat) + 0.05 && Number(c.value) >= Number(p.Vd) + 0.45,
    resolve: (f) => { const s = f[f.length - 1].state; const a = mos('n', s.Vg, Math.max(0, s.Vd - 0.5)).Id; return Math.abs(s.sol.Id / a - 1) < 0.05 ? 'flat' : s.sol.Id > a ? 'lin' : 'zero'; },
    why: bi('В насыщении канал у стока пережат, и почти всё добавочное напряжение ложится на узкое место у стока, а не на канал. Число электронов, которые исток отдаёт в канал за секунду, задаёт затвор, поэтому ток почти не растёт. В настоящем транзисторе он всё же немного растёт, потому что узкое место сдвигается к истоку, а модель этого не учитывает.', 'In saturation the channel is pinched off at the drain, and almost all the extra voltage falls across the narrow place at the drain, not along the channel. The number of electrons the source sends into the channel per second is set by the gate, so the current hardly grows. In a real transistor it still grows a little, because the narrow place moves towards the source, and the model leaves this out.'),
  }],
  jump: (_c, frames) => frames.length - 1,
  autoplay: true,
  firstTouch: 'knob-Vd',
  firstTouchLabel: bi('Меняйте напряжение стока', 'Change the drain voltage'),
  size: (n) => drainLayout(n).size,
  run: (p) => drainRun(p),
  plane: (f, p, narrow) => {
    const st = f.state;
    const type = st.type;
    const sp = specOf(type);
    const fam = parseFam(type === 'n' ? p.fam : p.famp);
    const mA = (vg: number) => (vd: number) => drainCurrent(sp, vg, vd) * 1e3;
    const y1 = IMAX(type);
    const items: PlaneItem[] = [...tickLabels([0, 2], [0, y1], [0.5, 1, 1.5], type === 'n' ? [1, 2, 3] : [0.5, 1], 1)];
    for (const vg of fam) items.push({ t: 'fn', f: mA(vg), a: 0, b: 2, fam: 'muted', sig: `${type}${vg}`, label: `${type === 'n' ? '' : '−'}${num(vg, 2, lgOf())}` });
    const g = Math.abs(st.Vg);
    items.push({ t: 'fn', f: mA(g), a: 0, b: 2, fam: 'data', sig: `${type}cur${g}` });
    items.push({ t: 'point', at: [Math.abs(st.Vd), Math.abs(st.sol.Id) * 1e3], fam: 'accent' });
    const sat = Math.abs(st.sol.Vdsat);
    if (g > Math.abs(st.sol.Vt) && sat < 2) items.push({ t: 'segment', a: [sat, 0], b: [sat, y1], fam: 'muted', dash: true, label: t(bi('пережатие', 'pinch-off')) });
    return { props: { x: [0, 2], y: [0, y1], grid: false, numbers: false, xLabel: t(type === 'n' ? bi('Vсток, В', 'Vdrain, V') : bi('|Vсток|, В', '|Vdrain|, V')), yLabel: t(type === 'n' ? bi('Iсток, мА', 'Idrain, mA') : bi('|Iсток|, мА', '|Idrain|, mA')), items }, box: drainLayout(narrow).plot };
  },
  extra: (f, v) => {
    const L = drainLayout(v.narrow);
    const st = f.state, lg = lgOf();
    const objs: Obj[] = sectionObjs(st.sol, L.sec, { showDrain: true });
    objs.push({ key: 'meter', kind: 'box', ...L.meter, card: 'meter', props: { fam: st.sol.region === 'saturation' ? 'store' : st.sol.region === 'linear' ? 'node' : 'neutral' },
      label: `${t(regionName(st.sol.region))}: ${lg === 'ru' ? 'ток' : 'current'} ${amps(Math.abs(st.sol.Id), lg)}`,
      sub: lg === 'ru' ? `пережатие канала при |Vсток| = ${num(Math.abs(st.sol.Vdsat), 2, 'ru')} В` : `the channel pinches off at |Vdrain| = ${num(Math.abs(st.sol.Vdsat), 2, 'en')} V` });
    return objs;
  },
  values: (f, p) => {
    const st = f.state;
    return { type: st.type, Vg: st.Vg, Vd: st.Vd, Id: st.sol.Id, region: st.sol.region, sat: st.sol.region === 'saturation' && Math.abs(st.Vg) >= 1, nfam: parseFam(p.fam).length, pOn: st.type === 'p' && Math.abs(st.sol.Id) > 1e-4 };
  },
  describe: (f) => {
    const st = f.state;
    return bi(`${st.type === 'n' ? 'nMOS' : 'pMOS'}: затвор ${V(st.Vg, 'ru')}, сток ${V(st.Vd, 'ru')}. Режим: ${regionName(st.sol.region).ru}, ток стока ${amps(Math.abs(st.sol.Id), 'ru')}, канал пережимается при |Vсток| = ${num(Math.abs(st.sol.Vdsat), 2, 'ru')} В.`, `${st.type === 'n' ? 'nMOS' : 'pMOS'}: gate ${V(st.Vg, 'en')}, drain ${V(st.Vd, 'en')}. Region: ${regionName(st.sol.region).en}, drain current ${amps(Math.abs(st.sol.Id), 'en')}, the channel pinches off at |Vdrain| = ${num(Math.abs(st.sol.Vdsat), 2, 'en')} V.`);
  },
  delta: (prev, next, c) => {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (!a || !b) return null;
    if (c.kind === 'action' && c.id === 'keep') return bi(`Кривая для затвора ${V(b.Vg, 'ru')} осталась на графике серым цветом. Сдвиньте затвор и оставьте ещё одну, чтобы сравнить.`, `The curve for the gate at ${V(b.Vg, 'en')} stays on the plot in grey. Move the gate and keep another one to compare.`);
    if (c.kind === 'param' && c.id === 'type') return b.type === 'p'
      ? bi('Теперь это pMOS: подложка n-типа, исток и сток p⁺, ток несут дырки, а затвор и сток открывают его минусом относительно истока.', 'Now it is a pMOS: an n-type substrate, a p⁺ source and drain; holes carry the current, and the gate and drain turn it on with a minus relative to the source.')
      : bi('Снова nMOS: ток несут электроны, и затвор открывает его плюсом.', 'Back to the nMOS: electrons carry the current, and a plus on the gate turns it on.');
    if (c.kind === 'param') return bi(`Режим: ${regionName(b.sol.region).ru}, ток стока ${amps(Math.abs(a.sol.Id), 'ru')} → ${amps(Math.abs(b.sol.Id), 'ru')}.`, `Region: ${regionName(b.sol.region).en}, drain current ${amps(Math.abs(a.sol.Id), 'en')} → ${amps(Math.abs(b.sol.Id), 'en')}.`);
    return null;
  },
  tasks: [
    { id: 'sat', label: bi('Приведите nMOS в насыщение при затворе не ниже 1 В.', 'Bring the nMOS into saturation with the gate at 1 V or more.'), check: { when: "plane.values.sat = true" }, hint: bi('Поставьте затвор на 1,2 В и поднимайте сток, пока на графике точка не перейдёт за пунктир пережатия.', 'Set the gate to 1.2 V and raise the drain until the point on the plot passes the pinch-off dashes.') },
    { id: 'family', label: bi('Оставьте на графике кривые nMOS для трёх разных напряжений затвора.', 'Keep nMOS curves for three different gate voltages on the plot.'), check: { when: 'plane.values.nfam >= 3' }, hint: bi('Меняйте затвор и каждый раз нажимайте «Оставить кривую на графике».', 'Change the gate and press Keep the curve on the plot each time.') },
    { id: 'pmos', label: bi('Переключите транзистор на pMOS и откройте его так, чтобы ток был больше 0,1 мА.', 'Switch the transistor to pMOS and turn it on so that the current is above 0.1 mA.'), check: { when: 'plane.values.pOn = true' }, hint: bi('У pMOS затвор и сток должны быть ниже истока: передвиньте обе ручки вправо, к большему минусу.', 'A pMOS needs the gate and drain below the source: move both knobs to the right, towards a larger minus.') },
  ],
  done: bi('Три режима одного транзистора у вас на графике: отсечка ниже порога, линейная область, где ток растёт со стоком, и насыщение, где канал пережат и ток держит затвор. В следующем уроке два таких транзистора, nMOS и pMOS, встанут друг над другом и станут инвертором.', 'The three regions of one transistor are on your plot: cutoff below the threshold, the linear region where the current grows with the drain, and saturation, where the channel is pinched off and the gate holds the current. In the next lesson two such transistors, an nMOS and a pMOS, stand one above the other and become an inverter.'),
};

