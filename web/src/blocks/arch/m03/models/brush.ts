// «Кисть легирования» (arch.m03.brush). A strip of silicon sixteen columns
// long. The learner picks phosphorus or boron and a concentration, marks the
// columns with two handles on the profile plot and paints them. A phosphorus
// atom has a fifth electron that breaks away almost at once (a blue dot next
// to a «+» ion); a boron atom lacks one, and a hole appears next to it (a pink
// ring next to a «−» ion). The plot shows the doping of every column on a
// logarithmic scale, the indicator the conductivity of the marked columns.
// In the diffusion mode the released carriers spread from the painted
// columns into the clean ones with no field; in the drift mode a field
// carries them. The task checks the concentration and the conductivity of
// the marked columns (plane.values), never the way they were painted.

import { bi, lang, t, type Bi } from '../../../../core/i18n';
import type { Frame, Params } from '../../../deep/explainers/kit';
import type { PlaneModel } from '../../../../engine/plane/model';
import type { Obj } from '../../../../engine/scene';
import { carriers, conductivity, count, intrinsic, latticeRun, mobility, type Dopant, type LatticeState } from '../../../../engine/semi/lattice';
import { num, plural, sci, enPl } from './fmt';
import { tickLabels } from './axes';
import './kinds';

export const BCOLS = 16, BROWS = 6;
/** The target of the strip task: conductivity of the marked n-type columns, S/cm. */
export const TARGET = { min: 1.5, max: 2.5, width: 4 };

export interface Cell {
  el: 'P' | 'B';
  lg: number;
}

/** The painted columns from the hidden knob: «P:16» per column, «-» for a clean one. */
export function parsePaint(s: unknown): (Cell | null)[] {
  const parts = String(s ?? '').split(',');
  return Array.from({ length: BCOLS }, (_, i) => {
    const m = /^([PB]):([\d.]+)$/.exec(parts[i] ?? '');
    return m ? { el: m[1] as 'P' | 'B', lg: Number(m[2]) } : null;
  });
}

export const paintString = (cells: (Cell | null)[]): string => cells.map((c) => (c ? `${c.el}:${c.lg}` : '-')).join(',');

/** The columns the handles mark, in order and inside the strip. */
export function selection(p: Params): [number, number] {
  const a = Math.max(1, Math.min(BCOLS, Math.round(Number(p.from)))), b = Math.max(1, Math.min(BCOLS, Math.round(Number(p.to))));
  return a <= b ? [a, b] : [b, a];
}

/** Painting the marked columns with the chosen element and concentration. */
export function paint(p: Params): Params {
  const cells = parsePaint(p.paint);
  const [a, b] = selection(p);
  for (let k = a; k <= b; k++) cells[k - 1] = { el: p.el === 'B' ? 'B' : 'P', lg: Number(p.lg) };
  return { ...p, paint: paintString(cells) };
}

/** Dopant atoms drawn in a column: one more for every tenfold concentration, from 1 at 10¹⁴ to 5 at 10¹⁸ cm⁻³. */
export const atomsFor = (lg: number): number => Math.max(1, Math.min(5, Math.round(lg - 13)));
const ROW_ORDER = [2, 4, 0, 3, 1, 5];

export function dopantsOf(cells: (Cell | null)[]): Dopant[] {
  return cells.flatMap((c, col) => (c ? Array.from({ length: atomsFor(c.lg) }, (_, i) => ({ col, row: ROW_ORDER[(i + col) % BROWS], el: c.el })) : []));
}

export interface ColumnStat {
  Nd: number;
  Na: number;
  n: number;
  p: number;
  sigma: number;
}

export function columnStat(c: Cell | null, T = 300): ColumnStat {
  const Nd = c?.el === 'P' ? 10 ** c.lg : 0, Na = c?.el === 'B' ? 10 ** c.lg : 0;
  const { n, p } = carriers(T, Nd, Na);
  return { Nd, Na, n, p, sigma: conductivity(T, Nd, Na) };
}

export interface BrushState {
  cells: (Cell | null)[];
  sel: [number, number];
  mode: 'still' | 'diffusion' | 'drift';
  lat: LatticeState;
  k: number;
}

const FRAMES = 8, STEPS = 3;

export function brushRun(p: Params): Frame<BrushState>[] {
  const cells = parsePaint(p.paint);
  const sel = selection(p);
  const mode = (p.mode === 'drift' || p.mode === 'diffusion' ? p.mode : 'still') as BrushState['mode'];
  const o = { w: BCOLS, h: BROWS, T: 300, E: mode === 'drift' ? 1500 : 0, seed: 314, dopants: dopantsOf(cells), thermal: false, wrap: mode === 'drift', doping: 1e15 };
  const states = mode === 'still' ? latticeRun(o, 0) : latticeRun(o, FRAMES, STEPS);
  return states.map((lat, k) => {
    const st: BrushState = { cells, sel, mode, lat, k };
    return { id: `b${k}`, caption: caption(st, k === states.length - 1), state: st };
  });
}

function caption(st: BrushState, last: boolean): Bi {
  const nP = st.cells.filter((c) => c?.el === 'P').length, nB = st.cells.filter((c) => c?.el === 'B').length;
  const ne = count(st.lat, 'e'), nh = count(st.lat, 'h');
  if (!nP && !nB) return bi('Полоса чистого кремния: при комнатной температуре свободных носителей в ней так мало, что на этом кусочке нет ни одного. Выберите элемент и закрасьте столбцы.', 'A strip of pure silicon: at room temperature it has so few free carriers that this piece has none at all. Choose an element and paint some columns.');
  if (st.k === 0) {
    const ru: string[] = [], en: string[] = [];
    if (nP) { ru.push(`Фосфором ${plural(nP, 'закрашен', 'закрашены', 'закрашены')} ${nP} ${plural(nP, 'столбец', 'столбца', 'столбцов')}, и у каждого атома фосфора пятый электрон уже оторвался: атом стал ионом «+», а рядом с ним бродит свободный электрон.`); en.push(`${nP} ${enPl(nP, 'column is', 'columns are')} painted with phosphorus, and each phosphorus atom has already lost its fifth electron: the atom has become a «+» ion, and a free electron wanders next to it.`); }
    if (nB) { ru.push(`Бором ${plural(nB, 'закрашен', 'закрашены', 'закрашены')} ${nB} ${plural(nB, 'столбец', 'столбца', 'столбцов')}, и рядом с каждым атомом бора появилась дырка: атом взял электрон соседней связи и стал ионом «−».`); en.push(`${nB} ${enPl(nB, 'column is', 'columns are')} painted with boron, and next to each boron atom a hole has appeared: the atom has taken the electron of a neighbouring bond and become a «−» ion.`); }
    return bi(ru.join(' '), en.join(' '));
  }
  if (st.mode === 'diffusion') return last
    ? bi(`Поля нет, но носители расползлись из закрашенных столбцов в чистые: их стало меньше там, где было густо, и больше там, где было пусто. Это диффузия. Ионы остались на местах, потому что они часть решётки.`, `There is no field, yet the carriers have spread from the painted columns into the clean ones: fewer are left where they were dense and more have come where there were none. This is diffusion. The ions have stayed in place, because they are part of the lattice.`)
    : bi(`Носители блуждают без поля, и каждый случайный шаг из густой области чаще уводит наружу, чем обратно: ${ne} ${plural(ne, 'электрон', 'электрона', 'электронов')}${nh ? ` и ${nh} ${plural(nh, 'дырка', 'дырки', 'дырок')}` : ''} расходятся по полосе.`, `The carriers wander with no field, and a random step out of a dense region leads outward more often than back: ${ne} ${enPl(ne, 'electron', 'electrons')}${nh ? ` and ${nh} ${enPl(nh, 'hole', 'holes')}` : ''} spread along the strip.`);
  return bi(
    `Поле 1500 В/см сносит электроны влево, а дырки вправо, и носители движутся через всю полосу: это дрейф. Ионы стоят на местах, поэтому ток несут только свободные электроны и дырки.`,
    `A field of 1500 V/cm carries the electrons to the left and the holes to the right, and the carriers move along the whole strip: this is drift. The ions stay in place, so the current is carried only by free electrons and holes.`);
}

// ── layout ────────────────────────────────────────────────────────────────

const layout = (narrow: boolean) => (narrow
  ? { cell: 21, lx: 12, ly: 30, plane: { x: 0, y: 300, w: 360, h: 230 }, meter: { x: 12, y: 190 }, size: { w: 360, h: 540 } }
  : { cell: 24, lx: 24, ly: 30, plane: { x: 430, y: 10, w: 290, h: 260 }, meter: { x: 24, y: 200 }, size: { w: 720, h: 300 } });

function stats(cells: (Cell | null)[], sel: [number, number]) {
  const cols = cells.slice(sel[0] - 1, sel[1]).map((c) => columnStat(c));
  const sig = cols.map((c) => c.sigma);
  const net = cols.map((c) => c.Nd - c.Na);
  return {
    width: sel[1] - sel[0] + 1,
    ntype: cols.every((c) => c.Nd > c.Na) ? 1 : 0,
    ptype: cols.every((c) => c.Na > c.Nd) ? 1 : 0,
    sigma: sig.reduce((a, b) => a + b, 0) / sig.length,
    sigmaMin: Math.min(...sig),
    sigmaMax: Math.max(...sig),
    net: net.reduce((a, b) => a + b, 0) / net.length,
    n: cols.reduce((a, c) => a + c.n, 0) / cols.length,
    p: cols.reduce((a, c) => a + c.p, 0) / cols.length,
  };
}

function extra(f: Frame<BrushState>, narrow: boolean): Obj[] {
  const st = f.state;
  const L = layout(narrow);
  const c = L.cell;
  const lg = lang() as 'ru' | 'en';
  const s = stats(st.cells, st.sel);
  const objs: Obj[] = [{
    key: 'strip', kind: 'si-lattice', x: L.lx, y: L.ly, w: BCOLS * c, h: BROWS * c, card: 'strip',
    props: {
      cols: BCOLS, rows: BROWS, cell: c, sel: st.sel, shake: 1,
      dopants: dopantsOf(st.cells).map((d) => ({ ...d, ion: true })),
      tint: st.cells.map((x) => (x ? { el: x.el, k: (x.lg - 14) / 4 } : null)),
    },
    bg: { kind: 'pulse', period: 2, note: bi('Атомы решётки дрожат от тепла комнатной температуры.', 'The atoms of the lattice tremble with the heat of room temperature.') },
  }];
  for (const q of st.lat.carriers) objs.push({ key: `${q.kind}${q.id}`, kind: q.kind === 'e' ? 'si-e' : 'si-h', x: L.lx + q.x * c - 6, y: L.ly + q.y * c - 6, card: q.kind === 'e' ? 'electron' : 'hole' });
  const typeRu = s.ntype ? 'n-тип' : s.ptype ? 'p-тип' : 'смешанная или чистая', typeEn = s.ntype ? 'n-type' : s.ptype ? 'p-type' : 'mixed or pure';
  objs.push(
    { key: 'sel-tag', kind: 'text', x: L.lx + (st.sel[0] - 1) * c, y: L.ly - 20, w: 220, h: 16, card: 'selection', label: t(bi(`выделены столбцы ${st.sel[0]}–${st.sel[1]}`, `columns ${st.sel[0]}–${st.sel[1]} marked`)), props: { size: 'small' } },
    { key: 'meter', kind: 'box', x: L.meter.x, y: L.meter.y, w: narrow ? 336 : 384, h: 64, card: 'meter', props: { fam: s.ntype ? 'node' : s.ptype ? 'obj' : 'neutral' },
      label: t(bi(`Проводимость выделенного: ${num(s.sigma, s.sigma >= 10 ? 0 : s.sigma >= 0.1 ? 2 : 4, 'ru')} См/см`, `Conductivity of the marked part: ${num(s.sigma, s.sigma >= 10 ? 0 : s.sigma >= 0.1 ? 2 : 4, 'en')} S/cm`)),
      sub: lg === 'ru' ? `${typeRu}; электронов ${sci(s.n, 'ru')}, дырок ${sci(s.p, 'ru')} в 1 см³; у чистого кремния ${num(columnStat(null).sigma * 1e6, 1, 'ru')}·10⁻⁶ См/см` : `${typeEn}; electrons ${sci(s.n, 'en')}, holes ${sci(s.p, 'en')} per cm³; pure silicon has ${num(columnStat(null).sigma * 1e6, 1, 'en')} × 10⁻⁶ S/cm` },
    { key: 'plot-tag', kind: 'text', x: L.plane.x + 40, y: L.plane.y + 2, w: 240, h: 16, card: 'profile', label: t(bi('Легирование по столбцам', 'Doping by column')), props: { size: 'small' } },
  );
  return objs;
}

const cards: PlaneModel<BrushState>['cards'] = {
  strip: { title: bi('Полоса кремния', 'The strip of silicon'), what: bi('Решётка кремния из шестнадцати столбцов. Закрашенный столбец содержит атомы примеси: фосфора (P) или бора (B). Цветная подложка показывает концентрацию: чем гуще цвет, тем больше примеси.', 'A silicon lattice of sixteen columns. A painted column contains impurity atoms, phosphorus (P) or boron (B). The coloured background shows the concentration: the denser the colour, the more impurity.'), who: bi('Кнопка «Закрасить выделенные столбцы» кладёт примесь в столбцы между ручками «от» и «до» на графике.', 'The button Paint the marked columns puts the impurity into the columns between the handles “from” and “to” on the plot.'), whoLabel: bi('Как изменить', 'How to change it') },
  electron: { title: bi('Электрон от донора', 'An electron from a donor'), what: bi('У фосфора пять внешних электронов, а связей с соседями четыре. Пятый электрон держится слабо, 0,045 эВ, и при комнатной температуре отрывается почти сразу, поэтому фосфор называют донором.', 'Phosphorus has five outer electrons but only four bonds with its neighbours. The fifth electron is held weakly, by 0.045 eV, and at room temperature breaks away almost at once, which is why phosphorus is called a donor.'), who: bi('Появляется, когда столбец закрашивают фосфором.', 'It appears when a column is painted with phosphorus.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  hole: { title: bi('Дырка от акцептора', 'A hole from an acceptor'), what: bi('У бора три внешних электрона, и одной из четырёх связей не хватает электрона. Электрон соседней связи перескакивает в неё, и рядом с бором появляется дырка, поэтому бор называют акцептором.', 'Boron has three outer electrons, so one of its four bonds lacks an electron. An electron of a neighbouring bond jumps into it, and a hole appears next to the boron atom, which is why boron is called an acceptor.'), who: bi('Появляется, когда столбец закрашивают бором.', 'It appears when a column is painted with boron.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
  selection: { title: bi('Выделенные столбцы', 'The marked columns'), what: bi('Столбцы между ручками «от» и «до». Их закрашивает кнопка, и для них считается проводимость под полосой.', 'The columns between the handles “from” and “to”. The button paints them, and the conductivity under the strip is computed for them.'), who: bi('Перетащите ручки «от» и «до» на графике или передвиньте ручки «Начало выделения» и «Конец выделения».', 'Drag the handles “from” and “to” on the plot or move the knobs Start of marking and End of marking.'), whoLabel: bi('Как изменить', 'How to change it') },
  meter: { title: bi('Индикатор проводимости', 'The conductivity indicator'), what: bi('Проводимость выделенных столбцов: σ = q(n·μn + p·μp). Чем больше свободных носителей и чем они подвижнее, тем лучше полоса проводит ток. Подвижность падает при сильном легировании, потому что ионы примеси мешают электронам.', 'The conductivity of the marked columns: σ = q(n·μn + p·μp). The more free carriers there are and the more mobile they are, the better the strip conducts. Mobility falls at heavy doping, because the impurity ions get in the electrons’ way.'), who: bi('Меняется, когда вы закрашиваете столбцы или двигаете выделение.', 'It changes when you paint columns or move the marking.'), whoLabel: bi('Когда меняется', 'When it changes') },
  profile: { title: bi('Профиль легирования', 'The doping profile'), what: bi('Столбик над номером столбца показывает концентрацию примеси в логарифмическом масштабе: деление вверх означает в десять раз больше атомов. Коричневый столбик — фосфор, бирюзовый — бор. Две ручки отмечают выделение и задают концентрацию кисти.', 'The bar over a column number shows the impurity concentration on a logarithmic scale: one division up means ten times more atoms. A brown bar is phosphorus and a teal one is boron. The two handles mark the selection and set the concentration of the brush.'), who: bi('Ручки «от» и «до» перетаскиваются мышью или пальцем; то же делают ручки над схемой.', 'The handles “from” and “to” are dragged with a mouse or a finger; the knobs above the diagram do the same.'), whoLabel: bi('Как изменить', 'How to change it') },
  from: { title: bi('Ручка «от»', 'The handle “from”'), what: bi('Первый столбец выделения и концентрация кисти по высоте.', 'The first column of the selection, and the concentration of the brush by height.'), who: bi('Перетащите её или передвиньте ручки «Начало выделения» и «Концентрация примеси».', 'Drag it or move the knobs Start of marking and Impurity concentration.'), whoLabel: bi('Как изменить', 'How to change it') },
  to: { title: bi('Ручка «до»', 'The handle “to”'), what: bi('Последний столбец выделения и та же концентрация кисти.', 'The last column of the selection, and the same concentration of the brush.'), who: bi('Перетащите её или передвиньте ручки «Конец выделения» и «Концентрация примеси».', 'Drag it or move the knobs End of marking and Impurity concentration.'), whoLabel: bi('Как изменить', 'How to change it') },
};

export const BRUSH_DEFAULT_PAINT = paintString(Array.from({ length: BCOLS }, (_, i) => (i < 5 ? { el: 'P' as const, lg: 15 } : null)));

export const brushModel: PlaneModel<BrushState> = {
  id: 'arch.m03.brush',
  block: 'arch',
  title: bi('Кисть легирования', 'The doping brush'),
  summary: bi('Полоса кремния из шестнадцати столбцов. Атом P — фосфор, рядом с ним ион «+» и свободный электрон (синяя точка); атом B — бор, рядом ион «−» и дырка (розовое кольцо). Справа профиль легирования по столбцам с двумя ручками выделения, под полосой индикатор проводимости выделенных столбцов.', 'A strip of silicon sixteen columns long. An atom marked P is phosphorus, with a «+» ion and a free electron (a blue dot); an atom marked B is boron, with a «−» ion and a hole (a pink ring). On the right is the doping profile by column with two handles of the selection, and under the strip is the conductivity indicator of the marked columns.'),
  concepts: ['arch.doping', 'arch.n-type', 'arch.p-type', 'arch.majority-carrier', 'arch.diffusion'],
  knobs: [
    { id: 'el', label: bi('Чем закрашивать', 'What to paint with'), kind: 'choice', default: 'P', options: [{ id: 'P', label: bi('фосфор (донор)', 'phosphorus (donor)') }, { id: 'B', label: bi('бор (акцептор)', 'boron (acceptor)') }], group: bi('Кисть', 'The brush') },
    { id: 'lg', label: bi('Концентрация примеси', 'Impurity concentration'), kind: 'range', default: 15, min: 14, max: 18, step: 0.25, format: (v) => sci(10 ** v, lang() as 'ru' | 'en'), unit: bi('см⁻³', 'cm⁻³'), group: bi('Кисть', 'The brush') },
    { id: 'from', label: bi('Начало выделения', 'Start of marking'), kind: 'range', default: 1, min: 1, max: BCOLS, step: 1, group: bi('Кисть', 'The brush') },
    { id: 'to', label: bi('Конец выделения', 'End of marking'), kind: 'range', default: 5, min: 1, max: BCOLS, step: 1, group: bi('Кисть', 'The brush') },
    { id: 'mode', label: bi('Что происходит с носителями', 'What the carriers do'), kind: 'choice', default: 'diffusion', options: [{ id: 'still', label: bi('стоп-кадр', 'still') }, { id: 'diffusion', label: bi('диффузия без поля', 'diffusion, no field') }, { id: 'drift', label: bi('дрейф в поле', 'drift in a field') }], group: bi('Движение', 'Motion') },
    { id: 'paint', label: bi('Закрашенные столбцы', 'Painted columns'), kind: 'choice', default: BRUSH_DEFAULT_PAINT, hidden: true },
  ],
  actions: [
    { id: 'paint', label: bi('Закрасить выделенные столбцы', 'Paint the marked columns'), apply: (p) => paint(p) },
    { id: 'wipe', label: bi('Стереть всю примесь', 'Wipe all the impurity'), apply: (p) => ({ ...p, paint: paintString(Array.from({ length: BCOLS }, () => null)) }) },
  ],
  cards,
  autoplay: true,
  firstTouch: 'act-paint',
  firstTouchLabel: bi('Закрасьте выделенное', 'Paint the marked part'),
  size: (n) => layout(n).size,
  run: (p) => brushRun(p),
  plane: (f, _p, narrow) => {
    const st = f.state;
    const items = st.cells.flatMap((c, i) => (c ? [{ t: 'polygon' as const, pts: [[i + 0.6, 13], [i + 1.4, 13], [i + 1.4, c.lg], [i + 0.6, c.lg]] as [number, number][], fam: (c.el === 'P' ? 'accent' : 'model') as 'accent' | 'model' }] : []));
    return { props: { x: [0.5, BCOLS + 0.5], y: [12.3, 18.5], grid: 1, numbers: false, xLabel: t(bi('столбец', 'column')), yLabel: 'lg N', items: [...tickLabels([0.5, BCOLS + 0.5], [12.3, 18.5], [1, 4, 8, 12, 16], [14, 15, 16, 17, 18]), ...items] }, box: layout(narrow).plane };
  },
  points: (f, p) => {
    const lgv = Number(p.lg);
    return [
      { key: 'from', label: t(bi('от', 'from')), at: [f.state.sel[0], lgv], kx: 'from', ky: 'lg', card: 'from', step: 0.25, within: { x: [1, BCOLS], y: [14, 18] }, fam: 'model' },
      { key: 'to', label: t(bi('до', 'to')), at: [f.state.sel[1], lgv], kx: 'to', ky: 'lg', card: 'to', step: 0.25, within: { x: [1, BCOLS], y: [14, 18] }, fam: 'model' },
    ];
  },
  extra: (f, v) => extra(f, v.narrow),
  values: (f) => {
    const st = f.state;
    const s = stats(st.cells, st.sel);
    return {
      from: st.sel[0], to: st.sel[1], width: s.width, ntype: s.ntype, ptype: s.ptype, sigma: s.sigma, sigmaMin: s.sigmaMin, sigmaMax: s.sigmaMax, net: s.net,
      boron: st.cells.filter((c) => c?.el === 'B').length, phosphorus: st.cells.filter((c) => c?.el === 'P').length,
      mode: st.mode === 'still' ? 0 : st.mode === 'diffusion' ? 1 : 2, ni: intrinsic(300), mu: mobility('e', 300, Math.abs(s.net)),
    };
  },
  describe: (f) => {
    const st = f.state;
    const s = stats(st.cells, st.sel);
    return bi(
      `Выделены столбцы ${st.sel[0]}–${st.sel[1]}: ${s.ntype ? 'n-тип' : s.ptype ? 'p-тип' : 'не одного типа или чистый кремний'}, проводимость ${num(s.sigma, s.sigma >= 0.1 ? 2 : 5, 'ru')} См/см.`,
      `Columns ${st.sel[0]}–${st.sel[1]} are marked: ${s.ntype ? 'n-type' : s.ptype ? 'p-type' : 'not of one type, or pure silicon'}, conductivity ${num(s.sigma, s.sigma >= 0.1 ? 2 : 5, 'en')} S/cm.`);
  },
  delta: (_a, next, c, p0, p1) => {
    const st = next[0]?.state;
    if (!st) return null;
    if (c.kind === 'action' && c.id === 'paint') {
      const [a, b] = selection(p1);
      const stat = columnStat({ el: p1.el === 'B' ? 'B' : 'P', lg: Number(p1.lg) });
      return bi(
        `Столбцы ${a}–${b} закрашены ${p1.el === 'B' ? 'бором' : 'фосфором'} с концентрацией ${sci(10 ** Number(p1.lg), 'ru')} см⁻³. В каждом таком столбце ${p1.el === 'B' ? `дырок ${sci(stat.p, 'ru')}, а электронов всего ${sci(stat.n, 'ru')}` : `электронов ${sci(stat.n, 'ru')}, а дырок всего ${sci(stat.p, 'ru')}`} в кубическом сантиметре, и проводимость ${num(stat.sigma, 3, 'ru')} См/см.`,
        `Columns ${a}–${b} are painted with ${p1.el === 'B' ? 'boron' : 'phosphorus'} at ${sci(10 ** Number(p1.lg), 'en')} cm⁻³. Each such column has ${p1.el === 'B' ? `${sci(stat.p, 'en')} holes and only ${sci(stat.n, 'en')} electrons` : `${sci(stat.n, 'en')} electrons and only ${sci(stat.p, 'en')} holes`} per cubic centimetre, and a conductivity of ${num(stat.sigma, 3, 'en')} S/cm.`);
    }
    if (c.kind === 'action' && c.id === 'wipe') return bi('Вся примесь стёрта: полоса снова из чистого кремния.', 'All the impurity is wiped: the strip is pure silicon again.');
    if (c.kind === 'param' && c.id === 'mode') return st.mode === 'drift' ? bi('Включено поле: носители дрейфуют, электроны влево, дырки вправо.', 'A field is on: the carriers drift, electrons to the left and holes to the right.') : st.mode === 'diffusion' ? bi('Поле выключено: носители расползаются из густых мест в пустые.', 'The field is off: the carriers spread from dense places into empty ones.') : bi('Стоп-кадр: носители стоят рядом со своими атомами.', 'A still frame: the carriers stand next to their atoms.');
    if (c.kind === 'param' && (c.id === 'from' || c.id === 'to' || c.id === 'lg')) {
      const [a, b] = selection(p1);
      return c.id === 'lg'
        ? bi(`Кисть готова класть ${sci(10 ** Number(p1.lg), 'ru')} атомов примеси на кубический сантиметр; столбцы изменятся, когда вы нажмёте «Закрасить выделенные столбцы».`, `The brush is ready to put ${sci(10 ** Number(p1.lg), 'en')} impurity atoms per cubic centimetre; the columns change when you press Paint the marked columns.`)
        : bi(`Выделены столбцы ${a}–${b}.`, `Columns ${a}–${b} are marked.`);
    }
    void p0;
    return null;
  },
  tasks: [
    { id: 'boron', label: bi('Закрасьте хотя бы один столбец бором и найдите дырку рядом с атомом B.', 'Paint at least one column with boron and find the hole next to an atom marked B.'), check: { when: 'plane.values.boron >= 1' }, hint: bi('Выберите «бор (акцептор)», выделите столбцы справа и нажмите «Закрасить выделенные столбцы».', 'Choose boron (acceptor), mark some columns on the right and press Paint the marked columns.') },
    { id: 'drift', label: bi('Включите дрейф в поле и посмотрите, куда уходят электроны и дырки.', 'Turn on drift in a field and see where the electrons and the holes go.'), check: { when: 'plane.values.mode = 2' }, hint: bi('Ручка «Что происходит с носителями» — «дрейф в поле».', 'The knob What the carriers do — drift in a field.') },
    { id: 'strip', label: bi(`Получите полосу n-типа не короче ${TARGET.width} столбцов с проводимостью от 1,5 до 2,5 См/см и выделите её.`, `Make an n-type strip at least ${TARGET.width} columns long with a conductivity from 1.5 to 2.5 S/cm, and mark it.`), check: { when: `plane.values.ntype = 1 && plane.values.width >= ${TARGET.width} && plane.values.sigmaMin >= ${TARGET.min} && plane.values.sigmaMax <= ${TARGET.max}` }, hint: bi('Проводимость растёт вместе с концентрацией фосфора: подбирайте концентрацию, закрашивайте и смотрите на индикатор.', 'The conductivity grows with the phosphorus concentration: pick a concentration, paint, and watch the indicator.') },
  ],
  done: bi('Закрасьте одну половину полосы фосфором, а другую бором: на границе двух половин и начнётся следующий урок.', 'Paint one half of the strip with phosphorus and the other with boron: the next lesson begins at the border of the two halves.'),
};

