// origami.x.eng-stent — a stent folded from one sheet. Kuribayashi, Tsuchiya,
// You, Tomus and others (Materials Science and Engineering A 419, 2006,
// 131–137) made a stent graft from a single TiNi shape-memory foil with
// mountain and valley folds, which deploys at body temperature, triggered
// thermally or mechanically. Velvaluri and others (Scientific Reports 11,
// 2021, doi:10.1038/s41598-021-90217-3) describe that 2006 graft as a
// waterbomb pattern and explain the mechanism: the high-temperature phase of
// the alloy (austenite) restores the unfolded shape when it warms to body
// temperature, and the waterbomb tube unfolds from a compact crimped state
// into a tube.
//
// The drawing: a narrowed vessel; a catheter brings the crimped stent, a
// tube patterned with waterbomb cells; at body temperature the tube opens
// and pushes the narrowing back. Knob: the temperature around the stent.
// Break: an alloy whose transformation lies above body temperature, so the
// stent stays crimped. The transformation temperature of the model (30 °C)
// is a model value, not a figure from the papers.

import { bi, t } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import type { Ask, Frame, Knob, Params, Scene } from '../../deep/explainers/kit';
import { flat, poly, type P2, engRegister } from './eng-kit';

export const BODY_T = 37;
export const MODEL_AF = 30; // °C: the model's default transformation temperature
export const ROOM_T = 20; // °C: the operating room of the model
export const HOT_AF = 45; // °C: the broken alloy

export interface SState { phase: 'vessel' | 'insert' | 'warm' | 'open' | 'withdraw' | 'stuck'; u: number; temp: number; catheter: number }

/** How open the stent is at a temperature: 0 crimped, 1 a full tube; it opens once the alloy reaches its transformation temperature. */
export function openAt(temp: number, af: number): number {
  return temp >= af ? 1 : 0;
}

export function runStent(p: Params, broken: Set<string>): Frame<SState>[] {
  const af = broken.has('hot') ? HOT_AF : Number(p.af);
  const room = ROOM_T;
  const st = (phase: SState['phase'], u: number, temp: number, catheter: number): SState => ({ phase, u, temp, catheter });
  const fr: Frame<SState>[] = [
    { id: 'vessel', focus: 'plaque', state: st('vessel', 0, BODY_T, 0), caption: bi('Сосуд сужен отложением на стенке, и кровь проходит через узкий просвет. Нужно изнутри раздвинуть стенки и держать их раскрытыми.', 'The vessel is narrowed by a deposit on its wall, and blood passes through a narrow gap. The walls have to be pushed apart from inside and held open.') },
    { id: 'insert', focus: 'stent', state: st('insert', 0, room, 1), caption: bi(`Катетер подводит к сужению стент, сложенный из одного листа сплава никеля и титана. Пока стент снаружи при ${room} °C, он остаётся сложенным в тонкую трубку, потому что сплав ещё не дошёл до температуры превращения.`, `A catheter brings a stent folded from a single sheet of nickel–titanium alloy to the narrowing. While the stent is outside at ${room} °C it stays folded into a thin tube, because the alloy has not reached its transformation temperature.`) },
  ];
  if (af <= room) {
    fr[1] = { id: 'early', focus: 'alloy', state: st('insert', 1, room, 0), caption: bi(`Сплав этого стента превращается уже при ${af} °C, а в операционной ${room} °C. Стент раскрылся на столе, ещё до того, как его вставили в катетер.`, `This stent’s alloy transforms already at ${af} °C, and the operating room is at ${room} °C. The stent has opened on the table, before it was put into the catheter.`),
      stop: { tool: `${room} °C ≥ ${af} °C`, note: bi('Раскрытый стент не проходит по катетеру к сосуду. Температуру превращения выбирают между комнатной и температурой тела, чтобы стент оставался сложенным до места установки.', 'An open stent does not pass through the catheter to the vessel. The transformation temperature is chosen between room and body temperature, so the stent stays folded until it is in place.') } };
    return fr;
  }
  if (af > BODY_T) {
    fr.push({ id: 'stuck', focus: 'alloy', state: st('stuck', 0, BODY_T, 1), caption: bi(`Стент согрелся до температуры тела, ${BODY_T} °C, но этот сплав превращается только при ${af} °C. Высокотемпературная фаза не наступила, и стент остался сложенным.`, `The stent has warmed to body temperature, ${BODY_T} °C, but this alloy transforms only at ${af} °C. The high-temperature phase has not appeared, and the stent stays folded.`),
      stop: { tool: `${BODY_T} °C < ${af} °C`, note: bi('Сплав для такого стента подбирают так, чтобы он превращался ниже температуры тела. Иначе стент придётся раскрывать механически, о чём тоже пишут Курибаяси и соавторы.', 'The alloy for such a stent is chosen to transform below body temperature. Otherwise the stent has to be opened mechanically, which Kuribayashi and colleagues also describe.') } });
    return fr;
  }
  fr.push({ id: 'warm', focus: 'stent', state: st('warm', 0.5, BODY_T, 1), caption: bi(`Кровь согревает стент до ${BODY_T} °C, сплав переходит в высокотемпературную фазу и стремится вернуть форму, которую ему задали до складывания. Складки узора «водяная бомбочка» начинают раскрываться, и трубка расширяется.`, `The blood warms the stent to ${BODY_T} °C, the alloy enters its high-temperature phase and tries to return to the shape it was given before folding. The creases of the waterbomb pattern begin to open, and the tube widens.`) });
  fr.push({ id: 'open', focus: 'wall', state: st('open', 1, BODY_T, 1), caption: bi('Стент раскрылся в трубку и прижал отложение к стенке, просвет сосуда стал широким. Раскрытая трубка жёсткая, потому что её грани держат друг друга через складки.', 'The stent has opened into a tube and pressed the deposit against the wall, and the vessel is wide open again. The open tube is stiff, because its facets hold each other through the creases.') });
  fr.push({ id: 'withdraw', focus: 'catheter', state: st('withdraw', 1, BODY_T, 0), caption: bi('Катетер вынимают, а стент остаётся и держит сосуд открытым. Вся эта трубка сложена из одного листа фольги, и её держат только складки и память формы сплава.', 'The catheter is withdrawn, and the stent stays and holds the vessel open. The whole tube is folded from a single sheet of foil, held only by its creases and the alloy’s shape memory.') });
  return fr;
}

const knobs: Knob[] = [
  { id: 'af', label: bi('Температура превращения сплава', 'Transformation temperature of the alloy'), kind: 'range', default: MODEL_AF, min: 16, max: 44, step: 2, unit: bi('°C', '°C'), group: bi('Сплав', 'Alloy') },
];

const asks: Ask[] = [{
  id: 'why-open',
  prompt: bi('Стент дошёл до сужения. Что заставит его раскрыться?', 'The stent has reached the narrowing. What will make it open?'),
  options: [
    { id: 'heat', text: bi('тепло тела, при котором сплав меняет фазу', 'body heat, at which the alloy changes phase') },
    { id: 'blood', text: bi('давление крови, которое его распирает', 'blood pressure pushing it apart') },
    { id: 'none', text: bi('ничего, его придётся раскрывать вручную', 'nothing; it has to be opened by hand') },
  ],
  trigger: (c) => c.kind === 'frame' && c.id === 'warm',
  resolve: () => 'heat',
  why: bi('Стент сделан из сплава с памятью формы. Когда сплав нагревается до температуры превращения, он переходит в высокотемпературную фазу и возвращает форму, заданную до складывания, а складки позволяют этой форме раскрыться из тонкой трубки.', 'The stent is made of a shape-memory alloy. When the alloy warms to its transformation temperature it enters the high-temperature phase and returns to the shape set before folding, and the creases let that shape open out of a thin tube.'),
}];

const cards: Scene<SState>['cards'] = {
  wall: { title: bi('Стенка сосуда', 'The vessel wall'), what: bi('Стенка, которую стент должен изнутри раздвинуть и удерживать.', 'The wall the stent has to push apart from inside and hold.'), whoLabel: bi('Что видно', 'What you see'), who: bi('Когда стент раскрыт, просвет между стенками снова широкий.', 'Once the stent is open, the gap between the walls is wide again.') },
  plaque: { title: bi('Сужение', 'The narrowing'), what: bi('Отложение на стенке, которое сузило просвет сосуда.', 'A deposit on the wall that narrowed the vessel.'), whoLabel: bi('Что с ним делает стент', 'What the stent does to it'), who: bi('Прижимает к стенке и держит просвет открытым.', 'Presses it against the wall and keeps the vessel open.') },
  stent: { title: bi('Стент из одного листа', 'A stent from one sheet'), what: bi('Трубка из фольги сплава никеля и титана с узором складок «водяная бомбочка». Сложенной она тонкая, раскрытой держит сосуд.', 'A tube of nickel–titanium foil with the waterbomb crease pattern. Folded it is thin; open it holds the vessel.'), whoLabel: bi('Кто сделал', 'Who made it'), who: bi('Курибаяси, Цутия, Ю, Томус и соавторы, Materials Science and Engineering A, 2006.', 'Kuribayashi, Tsuchiya, You, Tomus and colleagues, Materials Science and Engineering A, 2006.') },
  cells: { title: bi('Ячейки «водяной бомбочки»', 'Waterbomb cells'), what: bi('Повторяющийся узор: квадрат с двумя диагоналями и средней линией, как у базовой формы «водяная бомбочка» из модуля 2. Ячейки складываются так, что трубка становится тонкой.', 'A repeating pattern: a square with two diagonals and a middle line, like the waterbomb base of module 2. The cells fold so that the tube becomes thin.'), whoLabel: bi('Источник', 'Source'), who: bi('Велвалури и соавторы, Scientific Reports, 2021.', 'Velvaluri and colleagues, Scientific Reports, 2021.') },
  catheter: { title: bi('Катетер', 'The catheter'), what: bi('Тонкая трубка, по которой сложенный стент доставляют к месту установки.', 'A thin tube that carries the folded stent to where it is placed.'), whoLabel: bi('Когда уходит', 'When it leaves'), who: bi('После того как стент раскрылся.', 'After the stent has opened.') },
  alloy: { title: bi('Сплав с памятью формы', 'Shape-memory alloy'), what: bi('Сплав никеля и титана помнит форму, заданную до складывания, и возвращает её, когда нагревается до температуры превращения.', 'The nickel–titanium alloy remembers the shape it was given before folding and returns to it when it warms to its transformation temperature.'), whoLabel: bi('В модели', 'In the model'), who: bi('Температуру превращения задаёт ручка, и её значения в модели условные, а не взяты из статей. Важно лишь, чтобы она была выше комнатной и ниже температуры тела.', 'The knob sets the transformation temperature, and its values in the model are illustrative, not taken from the papers. What matters is that it lies above room temperature and below body temperature.') },
  temp: { title: bi('Температура стента', 'Stent temperature'), what: bi('Температура вокруг стента: в операционной она ниже температуры превращения, в сосуде равна температуре тела.', 'The temperature around the stent: in the operating room it is below the transformation temperature, in the vessel it is body temperature.'), whoLabel: bi('Что задаёт', 'What sets it'), who: bi('Её задаёт шаг рассказа, потому что в операционной модели 20 °C, а в сосуде 37 °C.', 'The step of the story: the model’s operating room is at 20 °C, the vessel at 37 °C.') },
};

/** The stent as a side view of a tube of waterbomb cells: rings along the axis, cells round each ring. */
export function stentPaths(cx: number, cy: number, length: number, r: number, rings = 6, cellsPerRing = 8): { id: string; d: string; cls: string }[] {
  const out: { id: string; d: string; cls: string }[] = [];
  const x0 = cx - length / 2, w = length / rings;
  const y = (a: number) => cy - r * Math.sin(a);
  const front = (a: number) => Math.cos(a) >= -1e-9;
  out.push({ id: 'shell', d: poly([[x0, cy - r], [x0 + length, cy - r], [x0 + length, cy + r], [x0, cy + r]], true), cls: 'eng-face eng-metal eng-front eng-sh-1' });
  for (let i = 0; i < rings; i++) {
    const off = i % 2 ? Math.PI / cellsPerRing : 0;
    for (let j = 0; j < cellsPerRing; j++) {
      const a0 = (2 * Math.PI * j) / cellsPerRing + off - Math.PI / 2;
      const a1 = a0 + (2 * Math.PI) / cellsPerRing;
      const vis = front((a0 + a1) / 2);
      const xa = x0 + i * w, xb = xa + w, xm = xa + w / 2;
      const ya = y(a0), yb = y(a1), ym = y((a0 + a1) / 2);
      // two diagonals and the middle line of a waterbomb cell
      out.push({ id: `c${i}-${j}`, d: `M${xa.toFixed(1)} ${ya.toFixed(1)}L${xb.toFixed(1)} ${yb.toFixed(1)}M${xa.toFixed(1)} ${yb.toFixed(1)}L${xb.toFixed(1)} ${ya.toFixed(1)}M${xa.toFixed(1)} ${ym.toFixed(1)}L${xm.toFixed(1)} ${ym.toFixed(1)}`, cls: vis ? 'eng-val' : 'eng-hidden-line' });
    }
  }
  return out;
}

export const stentScene: Scene<SState> = {
  id: 'origami.x.eng-stent',
  title: bi('Стент из одного листа', 'A stent from one sheet'),
  summary: bi('Сложенный стент из фольги с памятью формы доставляют к сужению сосуда, и при температуре тела он раскрывается в трубку.', 'A folded stent of shape-memory foil is brought to a narrowed vessel and opens into a tube at body temperature.'),
  knobs,
  breaks: [{ id: 'hot', label: bi('Сплав превращается выше температуры тела', 'The alloy transforms above body temperature') }],
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 360, h: 420 } : { w: 760, h: 420 }),
  run: runStent,
  objects(f, v) {
    const W = v.narrow ? 360 : 760;
    const cy = v.narrow ? 180 : 200;
    const k = v.narrow ? 0.46 : 1;
    const R = 72 * k + (v.narrow ? 10 : 0), x0 = 20, x1 = W - 20;
    const st = f.state;
    const pl0 = W / 2 - 90 * k, pl1 = W / 2 + 90 * k;
    const openR = R - 6;
    const sr = 12 * k + 2 + (openR - 12 * k - 2) * st.u;
    const plaqueDepth = st.phase === 'open' || st.phase === 'withdraw' ? Math.max(4, R - sr - 2) : R * 0.62;
    const out: Obj[] = [];
    const wall = (sign: number) => poly([[x0, cy + sign * R], [x1, cy + sign * R], [x1, cy + sign * (R + 16)], [x0, cy + sign * (R + 16)]], true);
    out.push(flat('wall', [{ id: 'top', d: wall(-1), cls: 'eng-wall' }, { id: 'bot', d: wall(1), cls: 'eng-wall' }], { card: 'wall' }));
    const bump = (sign: number): string => {
      const pts: P2[] = [];
      for (let i = 0; i <= 16; i++) {
        const x = pl0 + ((pl1 - pl0) * i) / 16;
        const h = plaqueDepth * Math.sin((Math.PI * i) / 16);
        pts.push([x, cy + sign * (R - h)]);
      }
      pts.push([pl1, cy + sign * R], [pl0, cy + sign * R]);
      return poly(pts, true);
    };
    out.push(flat('plaque', [{ id: 'top', d: bump(-1), cls: 'eng-plaque' }, { id: 'bot', d: bump(1), cls: 'eng-plaque' }], { card: 'plaque' }));
    if (st.phase !== 'vessel') {
      const len = 180 * k;
      out.push(flat('stent', stentPaths(W / 2, cy, len, sr), { card: 'stent' }));
      if (st.catheter) out.push(flat('catheter', [{ id: 'c', d: poly([[x0 - 4, cy - 6 * k - 3], [W / 2 - len / 2, cy - 6 * k - 3], [W / 2 - len / 2, cy + 6 * k + 3], [x0 - 4, cy + 6 * k + 3]], true), cls: 'eng-catheter' }], { card: 'catheter' }));
      out.push({ key: 'lab-cells', kind: 'chip', x: W / 2 - 60, y: cy + R + 26, w: 120, h: 24, label: t(bi('ячейки бомбочки', 'waterbomb cells')), card: 'cells', props: { fam: 'cp' } });
    }
    out.push({ key: 'temp', kind: 'counter', x: 20, y: v.narrow ? 330 : 340, w: 150, h: 40, label: t(bi('температура стента', 'stent temperature')), card: 'temp', props: { n: st.phase === 'vessel' ? BODY_T : st.temp, suffix: ' °C' } });
    out.push({ key: 'alloy', kind: 'chip', x: v.narrow ? 190 : 200, y: v.narrow ? 345 : 352, w: v.narrow ? 150 : 220, h: 26, label: st.u > 0 ? t(bi('сплав в горячей фазе', 'alloy in hot phase')) : t(bi('сплав в холодной фазе', 'alloy in cold phase')), state: st.phase === 'stuck' ? 'err' : undefined, card: 'alloy', props: { fam: st.u > 0 ? 'node' : 'neutral' } });
    return out;
  },
  done: bi('Просмотр завершён. Включите поломку и посмотрите, что случится со сплавом, который превращается выше температуры тела.', 'Walkthrough complete. Turn the break on and see what happens to an alloy that transforms above body temperature.'),
};

export const stentExplainer = engRegister(stentScene, ['origami.stent']);
