// origami.x.eng-disk — a big disk that wraps around the spacecraft. A
// starshade or a large flat array is split into petals joined to a central
// hub; for launch the petals wrap around the hub, and in orbit they unwind
// into a flat disk. NASA describes a starshade with an inner disk whose
// petals are unfurled by a separate subsystem (NASA's starshade technology
// page: the inner disk, the Petal Launch and Unfurl Subsystem, the "wrapped
// architecture"; the JPL news story of 22 September 2017 gives a diameter of
// about 26 m). The model is a drawing of the principle, not the
// real crease pattern (that is the designers' own work).
//
// The stowed size comes from conserving the cross-section of the wrapped
// petals: n petals of length Lp and pack thickness t wound round a hub of
// radius R fill an annulus, so the stowed radius is √(R² + n·Lp·t/π). The
// thickness knob shows what Brian Trease of JPL said about the BYU/JPL
// array of 2013: the thickness that accumulates with each bend forces the
// design to change (JPL news «Solar power, origami-style», 2014). Break: the material is thicker than the design assumed, and the
// stowed bundle no longer fits the fairing.

import { bi, t } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import type { Ask, Frame, Knob, Params, Scene } from '../../deep/explainers/kit';
import { flat, poly, type P2, engRegister } from './eng-kit';

export const HUB_R = 1.25; // m, a spacecraft 2.5 m across
export const FAIRING_D = 5; // m, the imaginary fairing of the model

/** Stowed radius of n petals of length lp (m) and pack thickness tCm (cm) wrapped round the hub. */
export function stowedRadius(n: number, lp: number, tCm: number, R = HUB_R): number {
  return Math.sqrt(R * R + (n * lp * (tCm / 100)) / Math.PI);
}

export interface DState { u: number; phase: string; thick: boolean }

export function runDisk(p: Params, broken: Set<string>): Frame<DState>[] {
  const D = Number(p.diameter), n = Number(p.petals), tc = Number(p.thickness) * (broken.has('thick') ? 5 : 1);
  const lp = D / 2 - HUB_R;
  const rs = stowedRadius(n, lp, tc);
  const ds = 2 * rs;
  const f1 = (x: number) => ({ ru: x.toLocaleString('ru-RU', { maximumFractionDigits: 1 }), en: x.toLocaleString('en-US', { maximumFractionDigits: 1 }) });
  const fit = ds <= FAIRING_D;
  const st = (u: number, phase: string): DState => ({ u, phase, thick: broken.has('thick') });
  const fr: Frame<DState>[] = [
    { id: 'stowed', focus: 'petals', state: st(0, 'stowed'), caption: bi(
      `Диск диаметром ${f1(D).ru} м разрезан на ${n} лепестков, прикреплённых к корпусу аппарата. Для запуска лепестки намотаны на корпус, и свёрток диаметром ${f1(ds).ru} м ${fit ? 'помещается' : 'не помещается'} в обтекатель диаметром ${FAIRING_D} м.`,
      `A disk ${f1(D).en} m across is cut into ${n} petals fixed to the spacecraft’s body. For launch the petals are wound round the body, and the bundle ${f1(ds).en} m across ${fit ? 'fits' : 'does not fit'} into a fairing ${FAIRING_D} m across.`) },
  ];
  if (!fit) {
    fr.push({ id: 'nofit', focus: 'bundle', state: st(0, 'nofit'), caption: bi(
      `Каждый виток лепестков добавляет к свёртку толщину материала, и при толщине пакета ${f1(tc).ru} см она набирается до ${f1(ds).ru} м. Об этом говорил инженер JPL Брайан Триз, рассказывая о складной солнечной батарее 2013 года: толщину, которая накапливается с каждым изгибом, приходится закладывать в конструкцию с самого начала.`,
      `Every turn of the petals adds the thickness of the material to the bundle, and with a ${f1(tc).en} cm pack it grows to ${f1(ds).en} m. The JPL engineer Brian Trease said as much about the 2013 folding solar array: the thickness that accumulates with each bend has to be designed in from the start.`),
      stop: { tool: `⌀ ${ds.toFixed(1)} m > ${FAIRING_D} m`, note: bi('Свёрток шире обтекателя, и аппарат не запустить. Нужен более тонкий материал, меньше лепестков или диск поменьше.', 'The bundle is wider than the fairing, and the spacecraft cannot be launched. It needs a thinner material, fewer petals or a smaller disk.') } });
    return fr;
  }
  fr.push({ id: 'free', focus: 'petals', state: st(0.25, 'unwind'), caption: bi('На орбите обтекатель сброшен, и лепестки начинают разматываться. Каждый лепесток сходит с корпуса по спирали, а его основание остаётся на месте.', 'In orbit the fairing is gone, and the petals begin to unwind. Each petal leaves the body along a spiral while its base stays in place.') });
  fr.push({ id: 'half', focus: 'petals', state: st(0.6, 'unwind'), caption: bi('Лепестки размотаны больше чем наполовину. Все они движутся одинаково и одновременно, поэтому диск раскрывается симметрично и не раскачивает аппарат.', 'The petals are more than half unwound. They all move the same way at the same time, so the disk opens symmetrically and does not rock the spacecraft.') });
  fr.push({ id: 'open', focus: 'size', state: st(1, 'open'), caption: bi(
    `Диск раскрыт: ${f1(D).ru} м в поперечнике из свёртка в ${f1(ds).ru} м, то есть в ${f1(D / ds).ru} раза больше. Экран такого размера закрывает свет звезды, и телескоп, стоящий далеко за ним, видит её тусклые планеты.`,
    `The disk is open: ${f1(D).en} m across from a ${f1(ds).en} m bundle, ${f1(D / ds).en} times larger. A shade this size blocks a star’s light, and a telescope far behind it can see the star’s faint planets.`) });
  fr.push({ id: 'thick', focus: 'bundle', state: st(0, 'restow'), caption: bi(
    `Свернём диск обратно и посмотрим на свёрток. Его диаметр задают корпус, число и длина лепестков и толщина пакета: при ${f1(tc).ru} см она добавляет к корпусу ${f1(ds - 2 * HUB_R).ru} м. Сделайте пакет толще и посмотрите, как растёт свёрток.`,
    `Let us wrap the disk back and look at the bundle. Its diameter depends on the body, the number and length of the petals and the pack thickness: at ${f1(tc).en} cm it adds ${f1(ds - 2 * HUB_R).en} m to the body. Make the pack thicker and watch the bundle grow.`) });
  return fr;
}

const knobs: Knob[] = [
  { id: 'diameter', label: bi('Диаметр диска', 'Disk diameter'), kind: 'range', default: 26, min: 10, max: 34, step: 2, unit: bi('м', 'm'), group: bi('Диск', 'Disk') },
  { id: 'petals', label: bi('Число лепестков', 'Number of petals'), kind: 'choice', default: '16', group: bi('Диск', 'Disk'), options: [{ id: '8', label: bi('8', '8') }, { id: '16', label: bi('16', '16') }, { id: '24', label: bi('24', '24') }] },
  { id: 'thickness', label: bi('Толщина пакета лепестка', 'Petal pack thickness'), kind: 'range', default: 2, min: 1, max: 5, step: 1, unit: bi('см', 'cm'), group: bi('Материал', 'Material') },
];

const asks: Ask[] = [{
  id: 'thicker',
  prompt: bi('Пакет лепестка сделали вдвое толще. Что станет со свёртком?', 'The petal pack is made twice as thick. What happens to the bundle?'),
  options: [
    { id: 'grow', text: bi('станет шире, потому что каждый виток толще', 'it gets wider, because every turn is thicker') },
    { id: 'same', text: bi('не изменится, ведь длина лепестков та же', 'it stays the same, since the petals are as long as before') },
    { id: 'shrink', text: bi('станет уже, потому что лепестки жёстче', 'it gets narrower, because the petals are stiffer') },
  ],
  trigger: (c) => c.kind === 'param' && c.id === 'thickness',
  resolve: () => 'grow',
  why: bi('Свёрток собран из витков, и каждый виток добавляет к радиусу толщину пакета. Площадь кольца, которое занимают витки, равна суммарному сечению всех лепестков, поэтому более толстый пакет даёт более широкий свёрток.', 'The bundle is made of turns, and every turn adds the pack thickness to the radius. The ring the turns occupy has the same area as the total cross-section of the petals, so a thicker pack gives a wider bundle.'),
}];

const cards: Scene<DState>['cards'] = {
  hub: { title: bi('Корпус аппарата', 'The spacecraft body'), what: bi('Центральная часть, к которой крепятся основания лепестков. На ней лепестки и наматываются для запуска.', 'The central part that holds the bases of the petals. The petals are wound round it for launch.'), whoLabel: bi('В модели', 'In the model'), who: bi('Диаметр корпуса 2,5 м.', 'The body is 2.5 m across.') },
  petals: { title: bi('Лепестки', 'The petals'), what: bi('Части диска, которые сворачиваются вокруг корпуса и разматываются на орбите. У проекта звёздного экрана NASA тоже есть центральный диск и лепестки, которые разворачивает отдельная система.', 'The parts of the disk that wrap round the body and unwind in orbit. NASA’s starshade design also has an inner disk and petals that a separate subsystem unfurls.'), whoLabel: bi('Оговорка', 'A caveat'), who: bi('Рисунок показывает принцип, а не настоящий чертёж экрана: узор складок настоящего экрана принадлежит его авторам.', 'The drawing shows the principle, not the real design of the shade: the crease pattern of a real shade belongs to its designers.') },
  bundle: { title: bi('Свёрток', 'The bundle'), what: bi('Корпус с намотанными лепестками. Его радиус равен √(R² + n·L·t/π), где R — радиус корпуса, n — число лепестков, L — их длина, t — толщина пакета.', 'The body with the petals wound round it. Its radius is √(R² + n·L·t/π), where R is the body radius, n the number of petals, L their length and t the pack thickness.'), whoLabel: bi('Откуда формула', 'Where the formula comes from'), who: bi('Площадь кольца из витков равна суммарному сечению лепестков.', 'The ring of turns has the same area as the total cross-section of the petals.') },
  fairing: { title: bi('Обтекатель', 'The fairing'), what: bi('Круг показывает сечение обтекателя ракеты, под которым аппарат проходит атмосферу.', 'The circle is the cross-section of the rocket fairing that shields the spacecraft through the atmosphere.'), whoLabel: bi('В модели', 'In the model'), who: bi('Обтекатель условный, его диаметр 5 м.', 'The fairing is imaginary, 5 m across.') },
  scale: { title: bi('Масштаб', 'Scale'), what: bi('Отрезок показывает 5 м в текущем масштабе рисунка. Пока диск свёрнут, рисунок показан крупно, а при раскрытии масштаб уменьшается, чтобы диск поместился.', 'The bar shows 5 m at the current scale of the drawing. While the disk is wound the drawing is close up, and as it opens the scale shrinks so the disk fits.'), whoLabel: bi('Зачем', 'Why'), who: bi('Свёрток и раскрытый диск различаются в несколько раз, и в одном масштабе свёрток был бы точкой.', 'The bundle and the open disk differ several times over, and at one scale the bundle would be a dot.') },
  size: { title: bi('Размеры', 'Sizes'), what: bi('Диаметр раскрытого диска и диаметр свёртка, во сколько раз первый больше второго.', 'The diameter of the open disk and of the bundle, and how many times larger the first is.'), whoLabel: bi('Для сравнения', 'For comparison'), who: bi('Солнечная батарея BYU и JPL 2013 года должна была раскрываться с 2,7 до 25 м.', 'The 2013 BYU and JPL solar array was designed to open from 2.7 to 25 m.') },
};

/** The centreline of petal k at deployment u (0 wound, 1 open), as points in metres. */
export function petalLine(k: number, n: number, lp: number, u: number, tCm: number, pts = 14): P2[] {
  const phi0 = (2 * Math.PI * k) / n;
  const out: P2[] = [];
  for (let i = 0; i <= pts; i++) {
    const sArc = (lp * i) / pts;
    // wound: a spiral round the hub that grows by the stack of petals
    const rw = Math.sqrt(HUB_R * HUB_R + (n * sArc * (tCm / 100)) / Math.PI) + 0.02;
    let ang = 0;
    // integrate the wound angle: ds / r
    const steps = 6;
    for (let q = 0; q < steps; q++) { const s0 = (sArc * (q + 0.5)) / steps; ang += sArc / steps / Math.sqrt(HUB_R * HUB_R + (n * s0 * (tCm / 100)) / Math.PI); }
    const wx = rw * Math.cos(phi0 + ang), wy = rw * Math.sin(phi0 + ang);
    const ox = (HUB_R + sArc) * Math.cos(phi0), oy = (HUB_R + sArc) * Math.sin(phi0);
    // the base unwinds first: the part within u·lp of the hub is already straight
    const k2 = Math.max(0, Math.min(1, u * 1.15 - (i / pts) * 0.15));
    out.push([wx + (ox - wx) * k2, wy + (oy - wy) * k2]);
  }
  return out;
}

export const diskScene: Scene<DState> = {
  id: 'origami.x.eng-disk',
  title: bi('Большой диск вокруг маленького аппарата', 'A big disk round a small spacecraft'),
  summary: bi('Лепестки диска наматываются на корпус для запуска и разматываются на орбите, а толщина материала задаёт размер свёртка.', 'The petals of a disk wind round the body for launch and unwind in orbit, and the thickness of the material sets the size of the bundle.'),
  knobs,
  breaks: [{ id: 'thick', label: bi('Материал в пять раз толще расчётного', 'Material five times thicker than designed') }],
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 360, h: 560 } : { w: 760, h: 460 }),
  run: runDisk,
  objects(f, v) {
    const D = Number(v.p.diameter), n = Number(v.p.petals), tc = Number(v.p.thickness) * (f.state.thick ? 5 : 1);
    const lp = D / 2 - HUB_R;
    const cx = v.narrow ? 180 : 250, cy = v.narrow ? 200 : 230;
    // Pixels per metre: close up while the disk is wound, pulled back as it opens; the scale bar shows 5 m.
    const kOpen = (v.narrow ? 160 : 200) / (34 / 2), kClose = (v.narrow ? 120 : 170) / (FAIRING_D / 2 + 0.6);
    const kpx = kOpen + (kClose - kOpen) * (1 - f.state.u) ** 2;
    const P = (q: P2): P2 => [cx + q[0] * kpx, cy + q[1] * kpx];
    const out: Obj[] = [];
    const u = f.state.u;
    const fair = (FAIRING_D / 2) * kpx;
    if (u === 0) out.push(flat('fairing', [{ id: 'c', d: circle(cx, cy, fair), cls: 'eng-outline' }], { card: 'fairing' }));
    const petals = Array.from({ length: n }, (_, k) => ({ id: `p${k}`, d: poly(petalLine(k, n, lp, u, tc).map(P)), cls: 'eng-petal' }));
    out.push(flat('petals', petals, { card: 'petals' }));
    out.push(flat('hub', [{ id: 'h', d: circle(cx, cy, HUB_R * kpx), cls: 'eng-fairing' }], { card: 'hub' }));
    if (u > 0) out.push(flat('outline', [{ id: 'o', d: circle(cx, cy, (D / 2) * kpx * Math.min(1, u * 1.15)), cls: 'eng-outline' }], { card: 'size' }));
    const bar = 5 * kpx;
    const bx = v.narrow ? 20 : 30, by = v.narrow ? 380 : 430;
    out.push(flat('scale', [{ id: 'b', d: `M${bx} ${by}L${(bx + bar).toFixed(1)} ${by}M${bx} ${by - 5}L${bx} ${by + 5}M${(bx + bar).toFixed(1)} ${by - 5}L${(bx + bar).toFixed(1)} ${by + 5}`, cls: 'eng-dim' }], { card: 'scale' }));
    out.push({ key: 'scale-l', kind: 'text', x: bx, y: by - 22, w: 60, h: 16, label: `5 ${t(bi('м', 'm'))}`, card: 'scale', props: { size: 'small' } });
    const rs = stowedRadius(n, lp, tc);
    const x0 = v.narrow ? 16 : 520, y0 = v.narrow ? 400 : 70;
    const num = (x: number) => x.toLocaleString(t(bi('ru-RU', 'en-US')), { maximumFractionDigits: 1 });
    out.push({ key: 'c-open', kind: 'text', x: x0, y: y0, w: 220, h: 16, label: `${t(bi('раскрытый диск', 'open disk'))}: ${num(D)} ${t(bi('м', 'm'))}`, card: 'size', props: { mono: true } });
    out.push({ key: 'c-stowed', kind: 'text', x: x0, y: y0 + 28, w: 220, h: 16, label: `${t(bi('свёрток', 'bundle'))}: ${num(2 * rs)} ${t(bi('м', 'm'))}`, card: 'bundle', state: 2 * rs > FAIRING_D ? 'err' : undefined, props: { mono: true } });
    out.push({ key: 'c-fair', kind: 'text', x: x0, y: y0 + 56, w: 220, h: 16, label: `${t(bi('обтекатель', 'fairing'))}: ${FAIRING_D} ${t(bi('м', 'm'))}`, card: 'fairing', props: { mono: true } });
    out.push({ key: 'c-ratio', kind: 'counter', x: x0, y: y0 + 84, w: 200, h: 40, label: t(bi('во сколько раз больше', 'times larger')), card: 'size', props: { n: Math.round((D / (2 * rs)) * 10) / 10 > 0 ? Math.round(D / (2 * rs)) : 0, suffix: '×' } });
    return out;
  },
  done: bi('Просмотр завершён. Поменяйте толщину пакета и число лепестков и посмотрите, когда свёрток перестаёт помещаться в обтекатель.', 'Walkthrough complete. Change the pack thickness and the number of petals and see when the bundle stops fitting the fairing.'),
};

function circle(cx: number, cy: number, r: number): string {
  const pts: P2[] = Array.from({ length: 48 }, (_, i) => [cx + r * Math.cos((i / 48) * 2 * Math.PI), cy + r * Math.sin((i / 48) * 2 * Math.PI)]);
  return poly(pts, true);
}

export const diskExplainer = engRegister(diskScene, ['origami.deployable-structure']);
