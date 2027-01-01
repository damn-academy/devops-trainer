// «Переход» (arch.m03.junction). An n region on the left (phosphorus ions
// «+» with free electrons) and a p region on the right (boron ions «−» with
// holes), drawn over a window of 2.4 μm around the border. The run shows the
// moment of contact: the two pieces touch, electrons near the border rush
// into the p side and holes into the n side, they meet and vanish in pairs,
// and bare ions are left behind in a band without carriers, the depletion
// region. Under the strip are the potential barrier for electrons and the
// built-in field along the same axis; both come from the one-dimensional
// Poisson and drift-diffusion solver (engine/semi/junction.ts), and the
// carriers are drawn over its concentrations for clarity. The bias knob goes
// from −3 to +1 V; the learner records points, and the current–voltage
// characteristic is built from them on the right.

import { bi, lang, t, type Bi } from '../../../../core/i18n';
import type { Frame, Params } from '../../../deep/explainers/kit';
import type { PlaneModel } from '../../../../engine/plane/model';
import type { Obj, PlaneItem, PlaneProps } from '../../../../engine/scene';
import { depletionApprox, solveJunction, type JunctionSolution, type JunctionSpec } from '../../../../engine/semi/junction';
import { amps, num } from './fmt';
import { tickLabels } from './axes';
import './kinds';

export const SPEC: JunctionSpec = { Nd: 1e16, Na: 1e16 };
/** Half of the window around the border, μm. */
const HALF = 1.2;
const COLS = 16, ROWS = 3;
const IV_MAX_MA = 10;

const cache = new Map<string, JunctionSolution>();
/** The solution at a bias, computed once per value of the knob. */
export function solution(V: number): JunctionSolution {
  const key = V.toFixed(3);
  let s = cache.get(key);
  if (!s) { s = solveJunction(SPEC, Math.round(V * 1000) / 1000); cache.set(key, s); }
  return s;
}

/** The recorded points from the hidden knob: a comma-separated list of biases. */
export function parsePts(s: unknown): number[] {
  return [...new Set(String(s ?? '').split(',').filter((x) => x.trim() !== '').map(Number).filter((v) => Number.isFinite(v) && v >= -3 && v <= 1))].sort((a, b) => a - b);
}

export interface JunctionState {
  V: number;
  stage: 'apart' | 'contact' | 'meet' | 'now';
  eq: JunctionSolution;
  sol: JunctionSolution;
  pts: number[];
}

export function junctionRun(p: Params): Frame<JunctionState>[] {
  const V = Math.round(Number(p.V) * 100) / 100;
  const eq = solution(0), sol = solution(V);
  const pts = parsePts(p.pts);
  const mk = (stage: JunctionState['stage'], caption: Bi, focus?: string): Frame<JunctionState> => ({ id: stage, caption, state: { V, stage, eq, sol, pts }, ...(focus ? { focus } : {}) });
  const w = num(sol.W * 1e4, 2, 'ru'), we = num(sol.W * 1e4, 2, 'en');
  const d = depletionApprox(SPEC, 0);
  return [
    mk('apart', bi('Два куска кремния ещё не касаются. Слева n-область: ионы фосфора «+» и столько же свободных электронов. Справа p-область: ионы бора «−» и столько же дырок. Каждый кусок в целом не заряжен.', 'Two pieces of silicon do not touch yet. On the left is the n region: phosphorus ions «+» and as many free electrons. On the right is the p region: boron ions «−» and as many holes. Each piece as a whole carries no charge.')),
    mk('contact', bi('Куски соприкоснулись. Справа электронов почти нет, слева почти нет дырок, поэтому электроны у границы бросаются вправо, а дырки влево, как при диффузии в прошлом уроке.', 'The pieces have touched. There are almost no electrons on the right and almost no holes on the left, so the electrons near the border rush to the right and the holes to the left, as in the diffusion of the previous lesson.'), 'border'),
    mk('meet', bi('Электроны и дырки встретились у границы и исчезли парами: каждый электрон заполнил дырку. На их месте остались неподвижные ионы: «+» слева и «−» справа. Полоса без носителей — это обеднённая область.', 'The electrons and holes have met near the border and vanished in pairs: each electron has filled a hole. The fixed ions are left in their place, «+» on the left and «−» on the right. The band without carriers is the depletion region.'), 'dep'),
    mk('now', V === 0
      ? bi(`Ионы создают встроенное поле, и оно толкает электроны обратно влево, а дырки вправо. Поток через границу остановился: по графику видно, что электрону нужно подняться на барьер ${num(d.Vbi, 2, 'ru')} эВ. Ширина обеднённой области ${w} мкм.`, `The ions create a built-in field, and it pushes the electrons back to the left and the holes to the right. The flow across the border has stopped: the plot shows that an electron must climb a barrier of ${num(d.Vbi, 2, 'en')} eV. The depletion region is ${we} μm wide.`)
      : V > 0
        ? bi(`Прямое смещение ${num(V, 2, 'ru')} В: плюс на p-области, минус на n-области. Барьер понизился до ${num(sol.drop, 2, 'ru')} эВ, обеднённая область сузилась до ${w} мкм, и через переход течёт ток ${amps(sol.I, 'ru')}.`, `Forward bias of ${num(V, 2, 'en')} V: plus on the p region, minus on the n region. The barrier has dropped to ${num(sol.drop, 2, 'en')} eV, the depletion region has narrowed to ${we} μm, and a current of ${amps(sol.I, 'en')} flows through the junction.`)
        : bi(`Обратное смещение ${num(V, 2, 'ru')} В: минус на p-области, плюс на n-области. Барьер вырос до ${num(sol.drop, 2, 'ru')} эВ, обеднённая область расширилась до ${w} мкм, и ток почти исчез: ${amps(sol.I, 'ru')}.`, `Reverse bias of ${num(V, 2, 'en')} V: minus on the p region, plus on the n region. The barrier has grown to ${num(sol.drop, 2, 'en')} eV, the depletion region has widened to ${we} μm, and the current has almost vanished: ${amps(sol.I, 'en')}.`),
    'barrier'),
  ];
}

// ── layout ────────────────────────────────────────────────────────────────

interface Box { x: number; y: number; w: number; h: number }
const layout = (narrow: boolean): { strip: Box; ec: Box; ef: Box; iv: Box; meter: Box; size: { w: number; h: number } } => (narrow
  ? { strip: { x: 24, y: 34, w: 312, h: 76 }, ec: { x: 0, y: 150, w: 360, h: 170 }, ef: { x: 0, y: 330, w: 360, h: 170 }, meter: { x: 12, y: 512, w: 336, h: 58 }, iv: { x: 0, y: 590, w: 360, h: 330 }, size: { w: 360, h: 930 } }
  : { strip: { x: 40, y: 36, w: 420, h: 76 }, ec: { x: 10, y: 150, w: 470, h: 180 }, ef: { x: 10, y: 350, w: 470, h: 180 }, meter: { x: 500, y: 30, w: 250, h: 70 }, iv: { x: 490, y: 150, w: 270, h: 380 }, size: { w: 770, h: 540 } });

/** Linear interpolation of a solution array at x (μm from the border). */
function at(sol: JunctionSolution, arr: number[], xUm: number): number {
  const L = sol.x[sol.x.length - 1];
  const x = L / 2 + xUm * 1e-4;
  const h = sol.x[1];
  const i = Math.max(0, Math.min(sol.x.length - 2, Math.floor(x / h)));
  const f = (x - sol.x[i]) / h;
  return arr[i] * (1 - f) + arr[i + 1] * f;
}

const colX = (i: number) => -HALF + ((i + 0.5) * 2 * HALF) / COLS;

function stripObjs(st: JunctionState, narrow: boolean): Obj[] {
  const L = layout(narrow).strip;
  const px = (um: number) => L.x + ((um + HALF) / (2 * HALF)) * L.w;
  const rowY = (r: number) => L.y + 8 + r * ((L.h - 16) / (ROWS - 1)) - 6;
  const apart = st.stage === 'apart';
  const shift = (left: boolean) => (apart ? (left ? -16 : 16) : 0);
  const sol = st.stage === 'now' ? st.sol : st.eq;
  const dep = st.stage === 'meet' || st.stage === 'now';
  const objs: Obj[] = [
    { key: 'reg-n', kind: 'si-region', x: L.x + shift(true), y: L.y, w: L.w / 2, h: L.h, label: t(bi('n-область', 'n region')), props: { k: 'n' }, card: 'nregion' },
    { key: 'reg-p', kind: 'si-region', x: L.x + L.w / 2 + shift(false), y: L.y, w: L.w / 2, h: L.h, label: t(bi('p-область', 'p region')), props: { k: 'p' }, card: 'pregion' },
  ];
  objs.push({ key: 'border', kind: 'text', x: px(0) - 40, y: L.y - (narrow ? 34 : 20), w: 80, h: 16, card: 'border', label: t(bi('граница ↓', 'border ↓')), props: { size: 'small' } });
  if (dep) {
    const a = px(-sol.xn * 1e4), b = px(sol.xp * 1e4);
    objs.push({ key: 'dep', kind: 'si-region', x: a, y: L.y, w: Math.max(4, b - a), h: L.h, label: t(bi(`обеднённая область, ${num(sol.W * 1e4, 2, 'ru')} мкм`, `depletion region, ${num(sol.W * 1e4, 2, 'en')} μm`)), props: { k: 'dep' }, card: 'dep' });
  }
  // Carriers that cross the border at the moment of contact: those of the sites inside the equilibrium depletion region.
  const inEqDep = (x: number) => x < 0 ? at(st.eq, st.eq.n, x) < SPEC.Nd / 2 : at(st.eq, st.eq.p, x) < SPEC.Na / 2;
  for (let i = 0; i < COLS; i++) {
    const x = colX(i);
    const left = x < 0;
    for (let r = 0; r < ROWS; r++) {
      const ix = px(x) - 6 + shift(left);
      const bare = dep && (left ? at(sol, sol.n, x) < SPEC.Nd / 2 : at(sol, sol.p, x) < SPEC.Na / 2);
      objs.push({ key: `ion-${i}-${r}`, kind: 'si-ion', x: ix, y: rowY(r), state: bare ? 'bare' : undefined, props: { el: left ? 'P' : 'B' }, card: left ? 'donor' : 'acceptor' });
      const key = `${left ? 'e' : 'h'}-${i}-${r}`;
      const dx = ((i * 7 + r * 3) % 5) - 2, dy = r % 2 ? 7 : -7;
      const cx = ix + 7 + dx, cy = rowY(r) + dy * 0.6;
      const kind = left ? 'si-e' : 'si-h';
      const card = left ? 'electron' : 'hole';
      if (st.stage === 'apart') { objs.push({ key, kind, x: cx, y: cy, card }); continue; }
      if (st.stage === 'contact') {
        if (inEqDep(x)) {
          // It rushes across the border to the mirror place on the other side.
          objs.push({ key, kind, x: px(-x * 0.5) - 6 + dx, y: cy, card });
        } else objs.push({ key, kind, x: cx, y: cy, card });
        continue;
      }
      if (st.stage === 'meet' && inEqDep(x)) continue;
      const here = left ? at(sol, sol.n, x) >= SPEC.Nd / 2 : at(sol, sol.p, x) >= SPEC.Na / 2;
      if (here) objs.push({ key, kind, x: cx, y: cy, card });
    }
  }
  if (st.stage === 'now' && st.V !== 0) {
    const fwd = st.V > 0;
    objs.push(
      { key: 'plate-n', kind: 'si-plate', x: L.x - 18, y: L.y, w: 14, h: L.h, props: { sign: fwd ? '−' : '+' }, card: 'plate' },
      { key: 'plate-p', kind: 'si-plate', x: L.x + L.w + 4, y: L.y, w: 14, h: L.h, props: { sign: fwd ? '+' : '−' }, card: 'plate' },
    );
  }
  return objs;
}

function interp(sol: JunctionSolution, arr: number[], scale: number): (x: number) => number {
  return (xUm: number) => at(sol, arr, xUm) * scale;
}

function plots(st: JunctionState, narrow: boolean): Obj[] {
  const Lo = layout(narrow);
  if (st.stage === 'apart' || st.stage === 'contact') return [{ key: 'tag-wait', kind: 'text', x: Lo.ec.x + 20, y: Lo.ec.y + 60, w: Lo.ec.w - 40, h: 40, card: 'barrier', label: t(bi('Графики барьера и поля появятся, когда переход сложится.', 'The plots of the barrier and the field appear once the junction has formed.')), props: { size: 'small', wrap: 40 } }];
  const sol = st.stage === 'now' ? st.sol : st.eq;
  const edges = (y: [number, number]): PlaneItem[] => [
    { t: 'segment', a: [-sol.xn * 1e4, y[0]], b: [-sol.xn * 1e4, y[1]], fam: 'muted', dash: true },
    { t: 'segment', a: [sol.xp * 1e4, y[0]], b: [sol.xp * 1e4, y[1]], fam: 'muted', dash: true },
  ];
  const ecY: [number, number] = [-0.4, 4.2];
  const efY: [number, number] = [0, 80];
  const ec: PlaneProps = {
    x: [-HALF, HALF], y: ecY, grid: false, xLabel: t(bi('x, мкм', 'x, μm')), yLabel: t(bi('энергия электрона, эВ', 'electron energy, eV')),
    items: [...edges(ecY), { t: 'fn', f: interp(sol, sol.Ec, 1), a: -HALF, b: HALF, fam: 'model', sig: `ec${st.V}` }, { t: 'label', at: [0.15, Math.min(3.9, sol.drop + 0.35)], text: t(bi(`барьер ${num(sol.drop, 2, 'ru')} эВ`, `barrier ${num(sol.drop, 2, 'en')} eV`)), fam: 'model' }],
  };
  const ef: PlaneProps = {
    x: [-HALF, HALF], y: efY, grid: false, numbers: false, xLabel: t(bi('x, мкм', 'x, μm')), yLabel: t(bi('поле, кВ/см', 'field, kV/cm')),
    items: [...tickLabels([-HALF, HALF], efY, [-1, -0.5, 0.5], [], 1), ...tickLabels([-HALF, HALF], efY, [], [20, 40, 60]), ...edges(efY), { t: 'region', f: interp(sol, sol.E, 1e-3), a: -HALF, b: HALF, fam: 'error', sig: `ef${st.V}` }, { t: 'label', at: [0.15, Math.min(74, sol.Emax * 1e-3 + 6)], text: t(bi(`до ${num(sol.Emax * 1e-3, 0, 'ru')} кВ/см`, `up to ${num(sol.Emax * 1e-3, 0, 'en')} kV/cm`)), fam: 'error' }],
  };
  return [
    { key: 'pl-ec', kind: 'plane', ...Lo.ec, props: ec as Record<string, unknown> },
    { key: 'pl-ef', kind: 'plane', ...Lo.ef, props: ef as Record<string, unknown> },
    { key: 'tag-ec', kind: 'text', x: Lo.ec.x + 10, y: Lo.ec.y + 2, w: 300, h: 16, card: 'barrier', label: t(bi('Барьер для электрона', 'Barrier for an electron')), props: { size: 'small' } },
    { key: 'tag-ef', kind: 'text', x: Lo.ef.x + 10, y: Lo.ef.y + 2, w: 300, h: 16, card: 'field', label: t(bi('Встроенное поле', 'Built-in field')), props: { size: 'small' } },
  ];
}

const ma = (I: number) => I * 1e3;

function extra(f: Frame<JunctionState>, narrow: boolean): Obj[] {
  const st = f.state;
  const Lo = layout(narrow);
  const lg = lang() as 'ru' | 'en';
  const out = [...stripObjs(st, narrow), ...plots(st, narrow)];
  out.push({
    key: 'meter', kind: 'box', ...Lo.meter, card: 'meter', props: { fam: st.stage === 'now' && st.V > 0 ? 'node' : 'neutral' },
    label: st.stage === 'now' ? t(bi(`Смещение ${num(st.V, 2, 'ru')} В, ток ${amps(st.sol.I, 'ru')}`, `Bias ${num(st.V, 2, 'en')} V, current ${amps(st.sol.I, 'en')}`)) : t(bi('Переход ещё складывается', 'The junction is still forming')),
    sub: st.stage === 'now' ? (lg === 'ru' ? `точек в характеристике: ${st.pts.length}` : `points in the characteristic: ${st.pts.length}`) : (lg === 'ru' ? 'смотрите на полосу над графиками' : 'watch the strip above the plots'),
  });
  out.push({ key: 'tag-iv', kind: 'text', x: Lo.iv.x + 10, y: Lo.iv.y + 4, w: 120, h: 16, card: 'iv', label: t(bi('Ваши точки', 'Your points')), props: { size: 'small' } });
  return out;
}

const cards: PlaneModel<JunctionState>['cards'] = {
  nregion: { title: bi('n-область', 'The n region'), what: bi('Кремний с фосфором, 10¹⁶ атомов на кубический сантиметр. Основные носители здесь электроны: их столько же, сколько ионов «+».', 'Silicon with phosphorus, 10¹⁶ atoms per cubic centimetre. The majority carriers here are electrons: there are as many of them as «+» ions.'), who: bi('Её сделала кисть легирования из прошлого урока: столбцы, закрашенные фосфором.', 'The doping brush of the previous lesson made it: columns painted with phosphorus.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  pregion: { title: bi('p-область', 'The p region'), what: bi('Кремний с бором, 10¹⁶ атомов на кубический сантиметр. Основные носители здесь дырки.', 'Silicon with boron, 10¹⁶ atoms per cubic centimetre. The majority carriers here are holes.'), who: bi('Столбцы, закрашенные бором.', 'Columns painted with boron.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  border: { title: bi('Граница', 'The border'), what: bi('Место, где n-область переходит в p-область. В настоящем кристалле это не склейка двух кусков: примесь вводят в один кристалл, и граница проходит внутри него.', 'The place where the n region turns into the p region. In a real crystal it is not two pieces glued together: the impurities are put into one crystal, and the border runs inside it.'), who: bi('Появляется, когда одну часть кристалла легируют донорами, а соседнюю акцепторами.', 'It appears when one part of a crystal is doped with donors and the neighbouring part with acceptors.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  donor: { title: bi('Ион фосфора «+»', 'A phosphorus ion «+»'), what: bi('Атом фосфора отдал свой пятый электрон и стал положительным ионом. Он встроен в решётку и двигаться не может.', 'A phosphorus atom that gave away its fifth electron and became a positive ion. It is built into the lattice and cannot move.'), who: bi('Его заряд не виден, пока рядом бродит свой электрон; в обеднённой области электрона нет, и заряд иона остаётся открытым.', 'Its charge does not show while its electron wanders nearby; in the depletion region there is no electron, and the ion’s charge stays bare.'), whoLabel: bi('Когда заметен', 'When it shows') },
  acceptor: { title: bi('Ион бора «−»', 'A boron ion «−»'), what: bi('Атом бора взял электрон у соседней связи и стал отрицательным ионом, а в связи осталась дырка. Ион стоит на месте.', 'A boron atom that took an electron from a neighbouring bond and became a negative ion, leaving a hole in that bond. The ion stays in place.'), who: bi('В обеднённой области дырки рядом нет, и отрицательный заряд иона открыт.', 'In the depletion region there is no hole nearby, and the negative charge of the ion is bare.'), whoLabel: bi('Когда заметен', 'When it shows') },
  electron: { title: bi('Свободный электрон', 'A free electron'), what: bi('Основной носитель n-области. Точки нарисованы по концентрации, которую посчитал решатель: там, где электронов меньше половины от числа ионов, точки нет.', 'The majority carrier of the n region. The dots are drawn from the concentration the solver computed: where there are fewer electrons than half the number of ions, there is no dot.'), who: bi('Их число задаёт решатель уравнений дрейфа и диффузии.', 'The solver of the drift and diffusion equations sets their number.'), whoLabel: bi('Кто считает', 'Who computes it') },
  hole: { title: bi('Дырка', 'A hole'), what: bi('Основной носитель p-области, нарисованный по концентрации из решателя.', 'The majority carrier of the p region, drawn from the concentration the solver computed.'), who: bi('Их число задаёт решатель.', 'The solver sets their number.'), whoLabel: bi('Кто считает', 'Who computes it') },
  dep: { title: bi('Обеднённая область', 'The depletion region'), what: bi('Полоса у границы, где свободных носителей почти нет и остались только неподвижные ионы: «+» слева и «−» справа. Она плохо проводит ток, а её ширина зависит от внешнего напряжения.', 'A band at the border where there are almost no free carriers and only the fixed ions are left, «+» on the left and «−» on the right. It conducts poorly, and its width depends on the external voltage.'), who: bi('Ручка «Напряжение на p-области» сужает её плюсом и расширяет минусом.', 'The knob Voltage on the p region narrows it with a plus and widens it with a minus.'), whoLabel: bi('Как изменить', 'How to change it') },
  barrier: { title: bi('Потенциальный барьер', 'The potential barrier'), what: bi('Энергия электрона вдоль кристалла. В p-области она выше на высоту барьера: 0,71 эВ без внешнего напряжения. Электрон из n-области переходит вправо, только если у него хватает энергии подняться на барьер.', 'The energy of an electron along the crystal. In the p region it is higher by the height of the barrier: 0.71 eV with no external voltage. An electron from the n region crosses to the right only if it has enough energy to climb the barrier.'), who: bi('Прямое напряжение понижает барьер, обратное повышает.', 'A forward voltage lowers the barrier, a reverse one raises it.'), whoLabel: bi('Как изменить', 'How to change it') },
  field: { title: bi('Встроенное поле', 'The built-in field'), what: bi('Поле между открытыми ионами: от «+» к «−», то есть слева направо. Оно есть только в обеднённой области, сильнее всего у самой границы, и толкает электроны обратно в n-область, а дырки в p-область.', 'The field between the bare ions: from «+» to «−», that is, from left to right. It exists only in the depletion region, is strongest right at the border, and pushes the electrons back into the n region and the holes into the p region.'), who: bi('Его создают ионы; площадь под графиком поля равна высоте барьера.', 'The ions create it; the area under the field plot equals the height of the barrier.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  iv: { title: bi('Вольт-амперная характеристика', 'The current–voltage characteristic'), what: bi('Зависимость тока через переход от напряжения на нём, собранная из точек, которые вы записали. При обратном напряжении точки лежат на нуле, а при прямом ток растёт по экспоненте после 0,5–0,6 В.', 'The dependence of the current through the junction on the voltage across it, built from the points you recorded. At a reverse voltage the points lie at zero, and at a forward one the current grows exponentially beyond 0.5–0.6 V.'), who: bi('Кнопка «Записать точку» добавляет точку при текущем напряжении.', 'The button Record a point adds a point at the current voltage.'), whoLabel: bi('Как добавить точку', 'How to add a point') },
  meter: { title: bi('Амперметр', 'The ammeter'), what: bi('Ток через переход площадью 100 × 100 мкм при текущем напряжении, по расчёту решателя.', 'The current through a junction 100 × 100 μm in area at the current voltage, as the solver computes it.'), who: bi('Ручка «Напряжение на p-области».', 'The knob Voltage on the p region.'), whoLabel: bi('Как изменить', 'How to change it') },
  plate: { title: bi('Контакты источника', 'The contacts of the source'), what: bi('Источник напряжения подключён к краям кристалла. Плюс на p-области — прямое смещение, минус на p-области — обратное.', 'The voltage source is connected to the ends of the crystal. Plus on the p region is forward bias, minus on the p region is reverse bias.'), who: bi('Ручка «Напряжение на p-области».', 'The knob Voltage on the p region.'), whoLabel: bi('Как изменить', 'How to change it') },
};

const addPt = (p: Params): Params => ({ ...p, pts: parsePts(`${p.pts ?? ''},${Math.round(Number(p.V) * 100) / 100}`).join(',') });

export const junctionModel: PlaneModel<JunctionState> = {
  id: 'arch.m03.junction',
  block: 'arch',
  title: bi('Переход', 'The junction'),
  summary: bi('Сверху полоса кремния: слева n-область (ионы «+» и электроны — синие точки), справа p-область (ионы «−» и дырки — розовые кольца), жёлтая пунктирная полоса — обеднённая область. Под ней на той же оси барьер для электрона и встроенное поле. Справа вольт-амперная характеристика из записанных вами точек.', 'At the top is a strip of silicon: the n region on the left («+» ions and electrons, blue dots), the p region on the right («−» ions and holes, pink rings), and the yellow dashed band is the depletion region. Under it, on the same axis, are the barrier for an electron and the built-in field. On the right is the current–voltage characteristic built from the points you record.'),
  concepts: ['arch.pn-junction', 'arch.depletion-region', 'arch.built-in-field', 'arch.bias', 'arch.iv-curve'],
  knobs: [
    { id: 'V', label: bi('Напряжение на p-области относительно n-области', 'Voltage on the p region relative to the n region'), kind: 'range', default: 0, min: -3, max: 1, step: 0.05, format: (v) => (v > 0 ? `+${num(v, 2, lang() as 'ru' | 'en')}` : num(v, 2, lang() as 'ru' | 'en').replace('-', '−')), unit: bi('В', 'V'), group: bi('Источник', 'The source') },
    { id: 'pts', label: bi('Записанные точки', 'Recorded points'), kind: 'choice', default: '', hidden: true },
  ],
  actions: [
    { id: 'rec', label: bi('Записать точку', 'Record a point'), apply: addPt },
    { id: 'wipe', label: bi('Стереть точки', 'Clear the points'), apply: (p) => ({ ...p, pts: '' }) },
  ],
  cards,
  asks: [
    {
      id: 'reverse',
      prompt: bi('Вы подаёте на p-область минус, а на n-область плюс, больше вольта. Что станет с обеднённой областью и с током?', 'You put a minus on the p region and a plus on the n region, more than a volt. What will happen to the depletion region and to the current?'),
      options: [
        { id: 'wide', text: bi('Область станет шире, а ток почти исчезнет', 'The region will widen, and the current will almost vanish') },
        { id: 'narrow', text: bi('Область станет уже, и ток вырастет', 'The region will narrow, and the current will grow') },
        { id: 'same', text: bi('Область не изменится, а ток потечёт в обратную сторону такой же силы', 'The region will not change, and an equally strong current will flow the other way') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'V' && Number(p.V) >= 0 && Number(c.value) <= -1,
      resolve: (f) => { const s = f[f.length - 1].state; return s.sol.W > s.eq.W && Math.abs(s.sol.I) < 1e-9 ? 'wide' : 'narrow'; },
      why: bi('Внешний минус на p-области добавляется к полю ионов: барьер растёт, носители отходят от границы ещё дальше, и открытых ионов становится больше. Через высокий барьер основные носители не проходят, и остаётся крошечный ток неосновных носителей, пикоамперы.', 'An external minus on the p region adds to the field of the ions: the barrier grows, the carriers move even further from the border, and more ions are left bare. The majority carriers cannot cross the high barrier, and only a tiny current of minority carriers is left, picoamperes.'),
    },
    {
      id: 'forward',
      prompt: bi('Прямое напряжение растёт и проходит 0,55 В. Во сколько раз вырастает ток, когда к напряжению прибавляется 0,1 В?', 'The forward voltage grows past 0.55 V. By how many times does the current grow when 0.1 V is added to the voltage?'),
      options: [
        { id: 'x50', text: bi('Примерно в 50 раз', 'About 50 times') },
        { id: 'x1', text: bi('Примерно на 20 %, как напряжение', 'By about 20 %, like the voltage') },
        { id: 'x2', text: bi('Примерно вдвое', 'About twice') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'V' && Number(p.V) < 0.55 && Number(c.value) >= 0.55 && Number(c.value) <= 0.8,
      resolve: (f) => { const V = f[f.length - 1].state.V; const k = solution(V).I / solution(Math.round((V - 0.1) * 100) / 100).I; return k > 20 ? 'x50' : k > 1.6 ? 'x2' : 'x1'; },
      why: bi('Число электронов, которые могут подняться на барьер, растёт как exp(qV/kT). При kT/q = 0,026 В прибавка 0,1 В даёт exp(3,9), то есть примерно в 50 раз больше тока. Поэтому кремниевый p-n-переход почти не проводит до 0,5 В и резко открывается около 0,6–0,7 В.', 'The number of electrons able to climb the barrier grows as exp(qV/kT). With kT/q = 0.026 V, an extra 0.1 V gives exp(3.9), about 50 times more current. That is why a silicon p-n junction hardly conducts below 0.5 V and opens sharply around 0.6–0.7 V.'),
    },
  ],
  autoplay: true,
  firstTouch: 'knob-V',
  firstTouchLabel: bi('Подайте напряжение', 'Apply a voltage'),
  size: (n) => layout(n).size,
  run: (p) => junctionRun(p),
  plane: (f, _p, narrow) => {
    const st = f.state;
    const pts = st.pts.map((v) => [v, Math.min(IV_MAX_MA, ma(solution(v).I))] as [number, number]);
    const items: PlaneItem[] = [...tickLabels([-3, 1], [-1, IV_MAX_MA], [-2, -1], [2, 4, 6, 8])];
    for (let i = 1; i < pts.length; i++) items.push({ t: 'segment', a: pts[i - 1], b: pts[i], fam: 'data' });
    for (const q of pts) items.push({ t: 'point', at: q, fam: 'data' });
    if (st.stage === 'now') items.push({ t: 'point', at: [st.V, Math.min(IV_MAX_MA, ma(st.sol.I))], fam: 'accent' });
    return { props: { x: [-3, 1], y: [-1, IV_MAX_MA], grid: false, numbers: false, xLabel: t(bi('V, В', 'V, V')), yLabel: t(bi('I, мА', 'I, mA')), items }, box: layout(narrow).iv };
  },
  extra: (f, v) => extra(f, v.narrow),
  values: (f) => {
    const st = f.state;
    const I = st.pts.map((v) => solution(v).I);
    return {
      V: st.V, I: st.sol.I, W: st.sol.W * 1e4, drop: st.sol.drop, Emax: st.sol.Emax, npts: st.pts.length,
      maxI: I.length ? Math.max(...I) : 0, minV: st.pts.length ? Math.min(...st.pts) : 0, maxV: st.pts.length ? Math.max(...st.pts) : 0,
      nfwd: st.pts.filter((v) => v > 0).length, nrev: st.pts.filter((v) => v < 0).length, stage: st.stage,
    };
  },
  describe: (f) => {
    const st = f.state;
    if (st.stage !== 'now') return bi('Переход складывается: смотрите, как носители пересекают границу и исчезают парами.', 'The junction is forming: watch the carriers cross the border and vanish in pairs.');
    return bi(
      `Напряжение на p-области ${num(st.V, 2, 'ru')} В. Обеднённая область ${num(st.sol.W * 1e4, 2, 'ru')} мкм, барьер ${num(st.sol.drop, 2, 'ru')} эВ, поле у границы ${num(st.sol.Emax * 1e-3, 0, 'ru')} кВ/см, ток ${amps(st.sol.I, 'ru')}. Записано точек: ${st.pts.length}.`,
      `Voltage on the p region ${num(st.V, 2, 'en')} V. The depletion region is ${num(st.sol.W * 1e4, 2, 'en')} μm, the barrier ${num(st.sol.drop, 2, 'en')} eV, the field at the border ${num(st.sol.Emax * 1e-3, 0, 'en')} kV/cm, the current ${amps(st.sol.I, 'en')}. Points recorded: ${st.pts.length}.`);
  },
  delta: (prev, next, c, p0, p1) => {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (!a || !b) return null;
    if (c.kind === 'param' && c.id === 'V') return bi(
      `Напряжение изменилось с ${num(Number(p0.V), 2, 'ru')} до ${num(Number(p1.V), 2, 'ru')} В. Обеднённая область ${b.sol.W > a.sol.W ? 'расширилась' : 'сузилась'} с ${num(a.sol.W * 1e4, 2, 'ru')} до ${num(b.sol.W * 1e4, 2, 'ru')} мкм, а ток стал ${amps(b.sol.I, 'ru')}.`,
      `The voltage changed from ${num(Number(p0.V), 2, 'en')} to ${num(Number(p1.V), 2, 'en')} V. The depletion region ${b.sol.W > a.sol.W ? 'widened' : 'narrowed'} from ${num(a.sol.W * 1e4, 2, 'en')} to ${num(b.sol.W * 1e4, 2, 'en')} μm, and the current is now ${amps(b.sol.I, 'en')}.`);
    if (c.kind === 'action' && c.id === 'rec') return bi(`Записана точка: ${num(b.V, 2, 'ru')} В и ${amps(b.sol.I, 'ru')}. Всего точек ${b.pts.length}.`, `A point is recorded: ${num(b.V, 2, 'en')} V and ${amps(b.sol.I, 'en')}. ${b.pts.length} points in all.`);
    if (c.kind === 'action' && c.id === 'wipe') return bi('Точки стёрты, характеристику можно собрать заново.', 'The points are cleared; the characteristic can be built again.');
    return null;
  },
  tasks: [
    { id: 'forward', label: bi('Подайте прямое напряжение и запишите точку, где ток больше 1 мА.', 'Apply a forward voltage and record a point where the current is above 1 mA.'), check: { when: 'plane.values.maxI >= 0.001' }, hint: bi('Передвиньте ручку напряжения к +0,65 В и нажмите «Записать точку».', 'Move the voltage knob to +0.65 V and press Record a point.') },
    { id: 'reverse', label: bi('Запишите точку при обратном напряжении −2 В или ниже.', 'Record a point at a reverse voltage of −2 V or below.'), check: { when: 'plane.values.minV <= -2' }, hint: bi('Передвиньте ручку напряжения влево и нажмите «Записать точку».', 'Move the voltage knob to the left and press Record a point.') },
    { id: 'five', label: bi('Соберите характеристику не меньше чем из пяти точек.', 'Build the characteristic from at least five points.'), check: { when: 'plane.values.npts >= 5' }, hint: bi('Записывайте точки при разных напряжениях, больше всего их нужно между 0,4 и 0,7 В.', 'Record points at different voltages; most are needed between 0.4 and 0.7 V.') },
  ],
  done: bi('Посмотрите на точки справа: слева от нуля ток лежит на оси, а после 0,6 В взлетает. Так выглядит вольт-амперная характеристика p-n-перехода, и в следующем уроке этот переход станет деталью цепи.', 'Look at the points on the right: to the left of zero the current lies on the axis, and beyond 0.6 V it shoots up. This is what the current–voltage characteristic of a p-n junction looks like, and in the next lesson the junction becomes a part of a circuit.'),
};
