// «Затвор в трёх измерениях» (arch.m04.gate3d): four shapes of a transistor
// drawn in perspective and turned by dragging: the planar transistor with the
// gate on one side of the channel, the FinFET with the gate on three sides of
// a fin, the gate-all-around transistor with the gate around stacked
// nanosheets, and the CFET with nMOS sheets stacked over pMOS sheets. The
// gate-length knob shortens the channel; the drops under the drawing are the
// leakage of a closed transistor, which grows as the channel shortens and
// falls with each side of the channel the gate covers. The drops are a
// qualitative picture, not a computation: the model says so in its card.

import { bi, lang, t, type Bi } from '../../../../core/i18n';
import type { Frame, Params } from '../../../deep/explainers/kit';
import type { PlaneModel } from '../../../../engine/plane/model';
import type { Obj } from '../../../../engine/scene';
import type { Poly3 } from './kinds';
import './kinds';

export type Shape = 'planar' | 'finfet' | 'gaa' | 'cfet';
export const SIDES: Record<Shape, number> = { planar: 1, finfet: 3, gaa: 4, cfet: 4 };

/** Drops of leakage (0–10) for a shape and a gate length in nm: a qualitative rule, fewer with each covered side. */
export function leakDrops(shape: Shape, Lg: number): number {
  const lambda = 4 * (5 - SIDES[shape]);
  return Math.max(0, Math.min(10, Math.round(20 * Math.exp(-Lg / lambda))));
}

type V3 = [number, number, number];
interface Box3 { at: V3; size: V3; cls: string }

function faces(b: Box3, yaw: number, pitch: number, S: number, cx: number, cy: number): (Poly3 & { d: number })[] {
  const [x0, y0, z0] = b.at, [dx, dy, dz] = b.size;
  const cy_ = Math.cos(yaw), sy_ = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const P = (x: number, y: number, z: number): { p: [number, number]; d: number } => {
    const x1 = x * cy_ + z * sy_;
    const z1 = -x * sy_ + z * cy_;
    const y2 = y * cp + z1 * sp;
    const d = z1 * cp - y * sp; // distance from the camera, which looks down from the front
    return { p: [cx + S * x1, cy - S * y2], d };
  };
  const v = [
    P(x0, y0, z0), P(x0 + dx, y0, z0), P(x0 + dx, y0 + dy, z0), P(x0, y0 + dy, z0),
    P(x0, y0, z0 + dz), P(x0 + dx, y0, z0 + dz), P(x0 + dx, y0 + dy, z0 + dz), P(x0, y0 + dy, z0 + dz),
  ];
  const quads: [number[], string][] = [[[0, 1, 2, 3], ''], [[4, 5, 6, 7], ''], [[3, 2, 6, 7], ''], [[0, 1, 5, 4], ' f3-dark'], [[0, 3, 7, 4], ' f3-shade'], [[1, 2, 6, 5], ' f3-shade']];
  return quads
    .map(([q, sh]) => ({ pts: q.map((i) => v[i].p), cls: b.cls + sh, d: q.reduce((a, i) => a + v[i].d, 0) / 4 }))
    .sort((a, b2) => b2.d - a.d);
}

/** The boxes of a shape, grouped into the parts that carry cards, in drawing order. */
export function shapeParts(shape: Shape, Lg: number): { key: string; card: string; boxes: Box3[] }[] {
  const L = Math.max(8, Math.min(40, Lg));
  const half = L / 2;
  const sdL = 22, W = 30;
  const xA = -half - sdL, xB = half;
  const sub: Box3 = { at: [xA - 4, -14, -W / 2 - 6], size: [2 * (half + sdL) + 8, 10, W + 12], cls: 'f3-sub' };
  const parts: { key: string; card: string; boxes: Box3[] }[] = [{ key: 'sub', card: 'sub', boxes: [sub] }];
  const chan = (y: number, h: number, z: number, w: number, cls = 'f3-ch-n'): Box3 => ({ at: [-half, y, z], size: [L, h, w], cls });
  const sd = (y: number, h: number, z: number, w: number, cls = 'f3-sd'): Box3[] => [{ at: [xA, y, z], size: [sdL, h, w], cls }, { at: [xB, y, z], size: [sdL, h, w], cls }];
  if (shape === 'planar') {
    parts.push({ key: 'sd', card: 'sd', boxes: sd(-4, 4, -W / 2, W) });
    parts.push({ key: 'ch', card: 'channel', boxes: [chan(-4, 4, -W / 2, W)] });
    parts.push({ key: 'gate', card: 'gate', boxes: [{ at: [-half, 0, -W / 2], size: [L, 12, W], cls: 'f3-gate' }] });
  } else if (shape === 'finfet') {
    parts.push({ key: 'sd', card: 'sd', boxes: sd(-4, 34, -4, 8) });
    parts.push({ key: 'ch', card: 'channel', boxes: [chan(-4, 34, -4, 8)] });
    parts.push({ key: 'gate', card: 'gate', boxes: [{ at: [-half, -4, -W / 2], size: [L, 44, W], cls: 'f3-gate' }] });
  } else if (shape === 'gaa') {
    const sheets = [0, 11, 22].map((y) => chan(y, 5, -W / 2 + 4, W - 8));
    parts.push({ key: 'sd', card: 'sd', boxes: sd(-4, 31, -W / 2 + 4, W - 8) });
    parts.push({ key: 'ch', card: 'channel', boxes: sheets });
    parts.push({ key: 'gate', card: 'gate', boxes: [{ at: [-half, -4, -W / 2], size: [L, 38, W], cls: 'f3-gate' }] });
  } else {
    const p = [0, 10].map((y) => chan(y, 5, -W / 2 + 4, W - 8, 'f3-ch-p'));
    const n = [28, 38].map((y) => chan(y, 5, -W / 2 + 4, W - 8, 'f3-ch-n'));
    parts.push({ key: 'sdp', card: 'sdp', boxes: sd(-4, 20, -W / 2 + 4, W - 8, 'f3-sd-p') });
    parts.push({ key: 'sd', card: 'sd', boxes: sd(24, 20, -W / 2 + 4, W - 8) });
    parts.push({ key: 'chp', card: 'channelp', boxes: p });
    parts.push({ key: 'ch', card: 'channel', boxes: n });
    parts.push({ key: 'gate', card: 'gate', boxes: [{ at: [-half, -4, -W / 2], size: [L, 52, W], cls: 'f3-gate' }] });
  }
  return parts;
}

export interface G3State { shape: Shape; Lg: number; drops: number; yaw: number; pitch: number }

const NAME: Record<Shape, Bi> = {
  planar: bi('планарный транзистор', 'planar transistor'),
  finfet: bi('FinFET', 'FinFET'),
  gaa: bi('транзистор с затвором со всех сторон (GAA)', 'gate-all-around transistor (GAA)'),
  cfet: bi('CFET: nMOS над pMOS', 'CFET: nMOS over pMOS'),
};
const SIDE_TXT: Record<Shape, Bi> = {
  planar: bi('затвор касается канала с одной стороны, сверху', 'the gate touches the channel on one side, from above'),
  finfet: bi('затвор обнимает ребро с трёх сторон', 'the gate wraps the fin on three sides'),
  gaa: bi('затвор окружает каждый нанолист со всех четырёх сторон', 'the gate surrounds each nanosheet on all four sides'),
  cfet: bi('затвор окружает нанолисты со всех сторон, а nMOS стоит прямо над pMOS', 'the gate surrounds the nanosheets on all sides, and the nMOS stands right above the pMOS'),
};

const knobsOf = (p: Params) => ({ shape: (['planar', 'finfet', 'gaa', 'cfet'].includes(String(p.shape)) ? p.shape : 'planar') as Shape, Lg: Number(p.Lg), yaw: Number(p.yaw), pitch: Number(p.pitch) });

export function g3Run(p: Params): Frame<G3State>[] {
  const k = knobsOf(p);
  const st = (shape: Shape, Lg: number): G3State => ({ shape, Lg, drops: leakDrops(shape, Lg), yaw: k.yaw, pitch: k.pitch });
  return [
    { id: 'planar', state: st('planar', k.Lg), caption: bi('Планарный транзистор, как в разрезе из урока 4.1: затвор лежит на канале сверху. Чем короче канал, тем сильнее сток тянет электроны под закрытым затвором, и капли утечки растут.', 'A planar transistor, as in the cross-section of lesson 4.1: the gate lies on the channel from above. The shorter the channel, the harder the drain pulls electrons under a closed gate, and the drops of leakage grow.'), focus: 'gate' },
    { id: 'finfet', state: st('finfet', k.Lg), caption: bi('FinFET: канал поставлен на ребро, и затвор обнимает его с трёх сторон. При той же длине канала утечки меньше, потому что затвор держит канал с большего числа сторон.', 'A FinFET: the channel is stood on its edge, and the gate wraps it on three sides. At the same channel length there is less leakage, because the gate holds the channel from more sides.'), focus: 'gate' },
    { id: 'gaa', state: st('gaa', k.Lg), caption: bi('Затвор со всех сторон: канал разрезан на тонкие нанолисты, сложенные стопкой, и затвор окружает каждый. Такие транзисторы у TSMC N2 и Intel 18A, которые пошли в массовое производство в 2025 году.', 'Gate all around: the channel is cut into thin nanosheets stacked one above another, and the gate surrounds each one. TSMC N2 and Intel 18A use such transistors, which went into volume production in 2025.'), focus: 'gate' },
    { id: 'now', state: st(k.shape, k.Lg), caption: bi(`${NAME[k.shape].ru}: ${SIDE_TXT[k.shape].ru}. Длина затвора ${k.Lg} нм.`, `${NAME[k.shape].en}: ${SIDE_TXT[k.shape].en}. Gate length ${k.Lg} nm.`) },
  ];
}

const cards: PlaneModel<G3State>['cards'] = {
  gate: { title: bi('Затвор', 'The gate'), what: bi('Полупрозрачный блок — затвор вместе с подзатворным изолятором. Чем с большего числа сторон он охватывает канал, тем лучше держит его закрытым, когда напряжения на затворе нет.', 'The translucent block is the gate together with the gate insulator. The more sides of the channel it covers, the better it keeps the channel closed when there is no voltage on the gate.'), who: bi('Ручка «Форма транзистора».', 'The knob Transistor shape.'), whoLabel: bi('Как изменить', 'How to change it') },
  channel: { title: bi('Канал nMOS', 'The nMOS channel'), what: bi('Кремний, по которому течёт ток от истока к стоку. В планарном транзисторе это тонкий слой у поверхности, в FinFET — ребро, в GAA — нанолисты.', 'The silicon along which the current flows from the source to the drain. In a planar transistor it is a thin layer at the surface, in a FinFET a fin, in a GAA transistor nanosheets.'), who: bi('Ручка «Длина затвора» меняет его длину.', 'The knob Gate length changes its length.'), whoLabel: bi('Как изменить', 'How to change it') },
  channelp: { title: bi('Канал pMOS', 'The pMOS channel'), what: bi('В CFET нанолисты pMOS лежат внизу, а nMOS прямо над ними, под общим затвором. Пара транзисторов инвертора занимает площадь одного.', 'In a CFET the pMOS nanosheets lie at the bottom and the nMOS ones right above them, under a shared gate. The pair of transistors of an inverter takes the area of one.'), who: bi('imec показал работающий CFET в 2024 году.', 'imec showed a working CFET in 2024.'), whoLabel: bi('Где это есть', 'Where it exists') },
  sd: { title: bi('Исток и сток nMOS', 'The nMOS source and drain'), what: bi('Области n⁺ по концам канала, как в разрезе из урока 4.1.', 'n⁺ regions at the ends of the channel, as in the cross-section of lesson 4.1.'), who: bi('Их положение задано формой транзистора.', 'The shape of the transistor sets their position.'), whoLabel: bi('Как изменить', 'How to change it') },
  sdp: { title: bi('Исток и сток pMOS', 'The pMOS source and drain'), what: bi('Области p⁺ нижнего транзистора CFET.', 'The p⁺ regions of the lower transistor of a CFET.'), who: bi('Есть только у CFET.', 'Only the CFET has them.'), whoLabel: bi('Где это есть', 'Where it exists') },
  sub: { title: bi('Подложка', 'The substrate'), what: bi('Кремниевая пластина, на которой стоит транзистор.', 'The silicon wafer the transistor stands on.'), who: bi('Общая для всех транзисторов кристалла.', 'It is shared by all the transistors of the chip.'), whoLabel: bi('Роль', 'Role') },
  leak: { title: bi('Утечка закрытого транзистора', 'Leakage of a closed transistor'), what: bi('Капли показывают, как меняется ток утечки: он растёт, когда канал короче, и падает, когда затвор охватывает канал с большего числа сторон. Это качественная картина для сравнения форм, а не расчёт: настоящие токи утечки зависят от материалов и размеров конкретного производства.', 'The drops show how the leakage current changes: it grows as the channel gets shorter and falls as the gate covers the channel from more sides. This is a qualitative picture for comparing the shapes, not a computation: real leakage currents depend on the materials and dimensions of the particular process.'), who: bi('Ручки «Форма транзистора» и «Длина затвора».', 'The knobs Transistor shape and Gate length.'), whoLabel: bi('Как изменить', 'How to change it') },
};

const layout = (narrow: boolean) => (narrow
  ? { cx: 180, cy: 270, S: 3.2, leak: { x: 40, y: 420, w: 160, h: 40 }, size: { w: 360, h: 490 } }
  : { cx: 390, cy: 280, S: 4.4, leak: { x: 40, y: 390, w: 180, h: 40 }, size: { w: 780, h: 460 } });

export const gate3dModel: PlaneModel<G3State> = {
  id: 'arch.m04.gate3d',
  block: 'arch',
  title: bi('Затвор в трёх измерениях', 'The gate in three dimensions'),
  summary: bi('Транзистор в перспективе: серая подложка, по краям исток и сток, между ними канал (синий у nMOS, розовый у pMOS), поверх канала полупрозрачный жёлтый затвор. Чтобы повернуть транзистор, перетаскивайте свободное поле вокруг него или двигайте ручку «Поворот». Капли внизу — утечка закрытого транзистора.', 'A transistor in perspective: the grey substrate, the source and drain at the ends, the channel between them (blue for an nMOS, pink for a pMOS), and the translucent yellow gate over the channel. To turn the transistor, drag the empty space around it or move the Turn knob. The drops at the bottom are the leakage of a closed transistor.'),
  concepts: ['arch.short-channel', 'arch.finfet', 'arch.gaa', 'arch.cfet'],
  knobs: [
    { id: 'shape', label: bi('Форма транзистора', 'Transistor shape'), kind: 'choice', default: 'planar', options: [{ id: 'planar', label: bi('планарный', 'planar') }, { id: 'finfet', label: bi('FinFET', 'FinFET') }, { id: 'gaa', label: bi('GAA', 'GAA') }, { id: 'cfet', label: bi('CFET', 'CFET') }], group: bi('Транзистор', 'The transistor') },
    { id: 'Lg', label: bi('Длина затвора', 'Gate length'), kind: 'range', default: 30, min: 10, max: 40, step: 2, unit: bi('нм', 'nm'), group: bi('Транзистор', 'The transistor') },
    { id: 'yaw', label: bi('Поворот', 'Turn'), kind: 'range', default: 30, min: 0, max: 345, step: 15, unit: bi('°', '°'), group: bi('Вид', 'View') },
    { id: 'pitch', label: bi('Наклон', 'Tilt'), kind: 'range', default: 25, min: -5, max: 85, step: 15, unit: bi('°', '°'), group: bi('Вид', 'View') },
  ],
  rotate: { yaw: 'yaw', pitch: 'pitch', step: 15 },
  cards,
  asks: [{
    id: 'short',
    prompt: bi('Затвор планарного транзистора короткий, и утечка велика. Вы меняете форму на FinFET при той же длине затвора. Что будет с утечкой?', 'The planar transistor has a short gate, and the leakage is large. You change the shape to a FinFET at the same gate length. What will happen to the leakage?'),
    options: [
      { id: 'less', text: bi('Станет меньше: затвор держит канал с трёх сторон', 'It will get smaller: the gate holds the channel from three sides') },
      { id: 'same', text: bi('Не изменится: длина затвора та же', 'It will not change: the gate length is the same') },
      { id: 'more', text: bi('Станет больше: ребро выше и проводит больше', 'It will get larger: the fin is taller and conducts more') },
    ],
    trigger: (c, p) => c.kind === 'param' && c.id === 'shape' && c.value === 'finfet' && p.shape === 'planar' && Number(p.Lg) <= 20,
    resolve: (f) => { const s = f[f.length - 1].state as G3State; return s.drops < leakDrops('planar', s.Lg) ? 'less' : s.drops > leakDrops('planar', s.Lg) ? 'more' : 'same'; },
    why: bi('Утечка короткого канала возникает потому, что сток своим полем открывает часть канала вместо затвора. Чем с большего числа сторон затвор охватывает канал, тем меньше у стока возможности вмешаться, поэтому FinFET держит короткий канал закрытым лучше планарного транзистора.', 'Short-channel leakage arises because the drain opens part of the channel with its field instead of the gate. The more sides of the channel the gate covers, the less chance the drain has to interfere, so a FinFET keeps a short channel closed better than a planar transistor.'),
  }],
  jump: (_c, frames) => frames.length - 1,
  autoplay: true,
  firstTouch: 'knob-Lg',
  firstTouchLabel: bi('Укоротите затвор', 'Shorten the gate'),
  size: (n) => layout(n).size,
  run: (p) => g3Run(p),
  // The plane draws nothing (no axes, no grid) and only spans the drawing, so that dragging anywhere turns the transistor.
  plane: (_f, _p, narrow) => ({ props: { x: [0, 1], y: [0, 1], grid: false, axes: false, numbers: false, items: [] }, box: { x: 0, y: 60, w: layout(narrow).size.w, h: layout(narrow).size.h - 120 } }),
  extra: (f, v) => {
    const L = layout(v.narrow), s = f.state, lg = lang() as 'ru' | 'en';
    const yaw = (s.yaw * Math.PI) / 180, pitch = (s.pitch * Math.PI) / 180;
    // Each part is drawn whole, farthest part first, so the view stays right from any side.
    const parts = shapeParts(s.shape, s.Lg).map((part, i) => {
      const fs = part.boxes.flatMap((b) => faces(b, yaw, pitch, L.S, L.cx, L.cy));
      return { part, fs, d: i === 0 ? Infinity : fs.reduce((a, q) => a + q.d, 0) / fs.length };
    }).sort((a, b) => b.d - a.d);
    const objs: Obj[] = parts.map(({ part, fs }) => ({
      key: `f3-${part.key}`, kind: 'fet3d', x: 0, y: 0, w: L.size.w, h: L.size.h, card: part.card,
      props: { faces: fs.map(({ pts, cls }) => ({ pts, cls })) },
    }));
    objs.push({ key: 'name', kind: 'text', x: 14, y: 10, w: L.size.w - 28, h: 20, label: t(NAME[s.shape]), props: { size: 'large' }, card: 'gate' });
    objs.push({ key: 'sides', kind: 'text', x: 14, y: 34, w: L.size.w - 28, h: 18, label: t(SIDE_TXT[s.shape]), props: { size: 'small', wrap: v.narrow ? 50 : 90 }, card: 'gate' });
    objs.push({ key: 'leak', kind: 'scale-leak', ...L.leak, props: { drops: s.drops }, card: 'leak' });
    objs.push({ key: 'leak-t', kind: 'text', x: L.leak.x, y: L.leak.y + L.leak.h + 2, w: 320, h: 16, label: lg === 'ru' ? `утечка закрытого транзистора: ${s.drops} из 10 капель` : `leakage of a closed transistor: ${s.drops} of 10 drops`, props: { size: 'small' }, card: 'leak' });
    return objs;
  },
  values: (f) => {
    const s = f.state;
    return { shape: s.shape, Lg: s.Lg, drops: s.drops, sides: SIDES[s.shape], shortTight: s.Lg <= 14 && s.drops <= 1, stacked: s.shape === 'cfet' && s.yaw !== 30 };
  },
  describe: (f) => {
    const s = f.state;
    return bi(`${NAME[s.shape].ru}, длина затвора ${s.Lg} нм: ${SIDE_TXT[s.shape].ru}. Утечка ${s.drops} из 10 капель.`, `${NAME[s.shape].en}, gate length ${s.Lg} nm: ${SIDE_TXT[s.shape].en}. Leakage ${s.drops} of 10 drops.`);
  },
  delta: (prev, next, c): Bi | null => {
    const a = prev[prev.length - 1]?.state, b = next[next.length - 1]?.state;
    if (!a || !b || c.kind !== 'param' || (c.id !== 'shape' && c.id !== 'Lg')) return null;
    return bi(`Утечка была ${a.drops} из 10 капель, стала ${b.drops}.`, `The leakage was ${a.drops} of 10 drops and is now ${b.drops}.`);
  },
  tasks: [
    { id: 'tight', label: bi('Укоротите затвор до 14 нм или меньше и подберите форму, при которой утечка не больше одной капли.', 'Shorten the gate to 14 nm or less and pick the shape at which the leakage is no more than one drop.'), check: { when: 'plane.values.shortTight = true' }, hint: bi('Пробуйте формы по очереди: чем с большего числа сторон затвор охватывает канал, тем меньше капель.', 'Try the shapes one by one: the more sides of the channel the gate covers, the fewer drops.') },
    { id: 'cfet', label: bi('Откройте CFET и поверните его, перетаскивая свободное поле вокруг или двигая ручку «Поворот», чтобы увидеть, что синие нанолисты nMOS лежат над розовыми нанолистами pMOS.', 'Open the CFET and turn it, by dragging the empty space around it or moving the Turn knob, to see that the blue nMOS nanosheets lie above the pink pMOS nanosheets.'), check: { when: 'plane.values.stacked = true' } },
  ],
  done: bi('Чем короче затвор, тем с большего числа сторон ему нужно охватывать канал: сначала сверху, потом с трёх сторон ребра, теперь со всех сторон каждого нанолиста. Следующий шаг — поставить nMOS и pMOS друг на друга.', 'The shorter the gate, the more sides of the channel it has to cover: first from above, then from three sides of a fin, now from all sides of each nanosheet. The next step is to stack the nMOS and the pMOS on top of each other.'),
};
