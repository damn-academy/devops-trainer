// origami.x.eng-kresling — the Kresling tower and its two stable states. A
// cylinder twisted until it buckles forms a pattern of triangles (Hunt and
// Ario, "Twist buckling and the foldable cylinder: an exercise in origami",
// Int. J. Non-Linear Mech. 40, 2005); a paper tower folded on the pattern
// has two stable heights, open and folded, and snaps from one to the other
// (Cai, Deng, Zhou, Feng and Tu, "Bistable behavior of the cylindrical origami
// structure with Kresling pattern", J. Mech. Des. 137, 2015). The facets
// cannot stay flat on the way between the two states: they must bend or
// stretch, and that is where the energy barrier comes from (Kaufmann and Li,
// arXiv:2008.07421). Stacked cells give a column with several stable
// heights, used for multistable structures and soft robotic arms.
//
// The model is the usual bar model: n bottom vertices B_i at angles 2πi/n,
// n top vertices T_i rotated by φ at height h. Each panel is two triangles
// with creases a = B_i–T_i and b = B_{i+1}–T_i. Both states keep a and b:
// φ₁ = π + α − φ₀ and h₁² = h₀² + 2R²(cos φ₁ − cos φ₀), with α = 2π/n. On the
// way between them the model holds a and lets b change length, and the energy is
// proportional to (b − b₀)². The numbers are relative, not a measurement.

import { bi, t } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import type { Ask, Frame, Knob, Params, Scene } from '../../deep/explainers/kit';
import { faces2, flat, geo, poly, rad, type Cam, type Face3, type P2, type V3, engRegister } from './eng-kit';

export const R = 1;
export const H1 = 0.42;

export interface KGeom { n: number; alpha: number; phi0: number; phi1: number; h0: number; h1: number; a: number; b0: number }

export function kgeom(n: number): KGeom {
  const alpha = (2 * Math.PI) / n;
  const phi0 = alpha / 2 + rad(40);
  const phi1 = Math.PI + alpha - phi0;
  const h1 = H1;
  const h0 = Math.sqrt(h1 * h1 - 2 * R * R * (Math.cos(phi1) - Math.cos(phi0)));
  const a = Math.sqrt(h0 * h0 + 2 * R * R * (1 - Math.cos(phi0)));
  const b0 = Math.sqrt(h0 * h0 + 2 * R * R * (1 - Math.cos(phi0 - alpha)));
  return { n, alpha, phi0, phi1, h0, h1, a, b0 };
}

/** The state at progress s (0 open, 1 folded): twist, height, how far crease b departs from its length, and the energy. */
export function kstate(g: KGeom, s: number): { phi: number; h: number; strain: number; e: number } {
  const phi = g.phi0 + (g.phi1 - g.phi0) * s;
  const h = Math.sqrt(Math.max(0, g.a * g.a - 2 * R * R * (1 - Math.cos(phi))));
  const b = Math.sqrt(h * h + 2 * R * R * (1 - Math.cos(phi - g.alpha)));
  const strain = Math.abs(b - g.b0) / g.b0;
  return { phi, h, strain, e: strain * strain };
}

/** Progress of the barrier top (the maximum of the energy). */
export function barrier(g: KGeom): number {
  let best = 0, bs = 0.5;
  for (let i = 1; i < 100; i++) { const e = kstate(g, i / 100).e; if (e > best) { best = e; bs = i / 100; } }
  return bs;
}

export interface KState { s: number[]; force: number; phase: string; rigid: boolean }

export function runKresling(p: Params, broken: Set<string>): Frame<KState>[] {
  const n = Number(p.sides), cells = Number(p.cells);
  const g = kgeom(n);
  const top = barrier(g);
  const zeros = Array(cells).fill(0);
  const ones = (k: number) => Array.from({ length: cells }, (_, i) => (i >= cells - k ? 1 : 0));
  const one = (v: number, k = 0) => Array.from({ length: cells }, (_, i) => (i === cells - 1 - k ? v : i > cells - 1 - k ? 1 : 0));
  const st = (s: number[], force: number, phase: string): KState => ({ s, force, phase, rigid: broken.has('rigid') });
  const pct = (x: number) => Math.round(x * 100);
  const maxStrain = pct(kstate(g, top).strain);
  const fr: Frame<KState>[] = [
    { id: 'open', focus: 'tower', state: st(zeros, 0, 'open'), caption: bi(`Перед нами башенка, сложенная по узору Креслинга: ${n} панелей по кругу, каждая разделена диагональной складкой на два треугольника. Башенка стоит в раскрытом состоянии, и шарик на графике энергии лежит в левой ямке.`, `This is a tower folded on the Kresling pattern: ${n} panels round the circle, each split into two triangles by a diagonal crease. The tower stands open, and the ball on the energy plot lies in the left well.`) },
  ];
  if (broken.has('rigid')) {
    fr.push({ id: 'rigid', focus: 'facets', state: st(one(0.04), 1, 'rigid'), caption: bi('Пусть грани будут абсолютно жёсткими, как металлические пластины на петлях. Тогда башенка не сжимается вовсе: чтобы сложиться, диагональным складкам нужно на время изменить длину, а жёсткие треугольники этого не позволяют.', 'Let the facets be perfectly rigid, like metal plates on hinges. Then the tower does not compress at all: to fold, the diagonal creases have to change length for a while, and rigid triangles do not allow it.'),
      stop: { tool: `rigid facets: crease b must change length by ${maxStrain}%`, note: bi('Узор Креслинга не складывается жёстко. Бистабильность появляется потому, что бумага на полпути изгибается и деформируется, а потом возвращает форму.', 'The Kresling pattern is not rigidly foldable. Its bistability comes from the paper bending and deforming halfway and then recovering its shape.') } });
    return fr;
  }
  const s1 = Math.max(0.05, top * 0.55);
  fr.push({ id: 'push1', focus: 'ball', state: st(one(s1), 1, 'push'), caption: bi(`Нажмём на верх башенки. Она проворачивается и оседает, а грани прогибаются, потому что длина диагональных складок должна измениться, сейчас на ${pct(kstate(g, s1).strain)}%. Шарик на графике поднимается по склону ямки.`, `Press on the top of the tower. It twists and sinks, and the facets bend, because the diagonal creases have to change length, by ${pct(kstate(g, s1).strain)}% now. The ball on the plot climbs the side of the well.`) });
  fr.push({ id: 'back', focus: 'ball', state: st(zeros, 0, 'release'), caption: bi('Отпустим, не дойдя до вершины барьера. Грани распрямляются, башенка возвращается в раскрытое состояние, и шарик скатывается обратно в левую ямку.', 'Let go before the top of the barrier. The facets straighten, the tower returns to its open state, and the ball rolls back into the left well.') });
  fr.push({ id: 'push2', focus: 'barrier', state: st(one(Math.min(0.95, top + 0.08)), 1, 'push'), caption: bi(`Теперь нажмём сильнее и перевалим через барьер, где длина складок отклоняется от исходной больше всего, на ${maxStrain}%. Дальше грани сами тянут башенку вниз.`, `Now press harder and push past the barrier, where the crease length departs most from its rest value, by ${maxStrain}%. From here the facets pull the tower down by themselves.`) });
  fr.push({ id: 'snap', focus: 'tower', state: st(ones(1), 0, 'snap'), caption: bi(`Башенка защёлкнулась в сложенное состояние: она стала ниже в ${(g.h0 / g.h1).toFixed(1).replace('.', ',')} раза и провернулась на ${Math.round(((g.phi1 - g.phi0) * 180) / Math.PI)}°. Грани снова плоские, и шарик лежит в правой ямке. Держать башенку больше не нужно.`, `The tower has snapped into its folded state: it is ${(g.h0 / g.h1).toFixed(1)} times lower and has turned by ${Math.round(((g.phi1 - g.phi0) * 180) / Math.PI)}°. The facets are flat again, and the ball lies in the right well. The tower no longer needs holding.`) });
  for (let k = 2; k <= cells; k++) {
    fr.push({ id: `snap${k}`, focus: 'stack', state: st(ones(k), 0, 'snap'), caption: bi(`Ещё одно нажатие перещёлкивает следующую ячейку. Сложены ${k} из ${cells}, и каждое такое положение устойчиво, поэтому колонна из ${cells} ячеек имеет ${cells + 1} устойчивых высоты.`, `One more press snaps the next cell. ${k} of ${cells} are folded, and each of these positions is stable, so a column of ${cells} cells has ${cells + 1} stable heights.`) });
  }
  fr.push({ id: 'pull', focus: 'tower', state: st(zeros, 0, 'open'), caption: bi('Потянем башенку вверх с обратным поворотом. Она снова переваливает через барьер и раскрывается, и всё можно повторить. Такие ячейки служат механической памятью и звеньями мягких роботов-манипуляторов.', 'Pull the tower up with a reverse twist. It passes the barrier again and opens, and the whole cycle can be repeated. Cells like this serve as mechanical memory and as links of soft robotic arms.') });
  return fr;
}

const knobs: Knob[] = [
  { id: 'sides', label: bi('Число сторон', 'Number of sides'), kind: 'choice', default: '6', group: bi('Узор', 'Pattern'), options: [{ id: '5', label: bi('5', '5') }, { id: '6', label: bi('6', '6') }, { id: '8', label: bi('8', '8') }] },
  { id: 'cells', label: bi('Ячеек в колонне', 'Cells in the column'), kind: 'choice', default: '1', group: bi('Узор', 'Pattern'), options: [{ id: '1', label: bi('1', '1') }, { id: '3', label: bi('3', '3') }] },
];

const asks: Ask[] = [{
  id: 'release',
  prompt: bi('Башенку отпустили, не дожав до вершины барьера. Что она сделает?', 'The tower is released before the top of the barrier. What will it do?'),
  options: [
    { id: 'back', text: bi('вернётся в раскрытое состояние', 'return to the open state') },
    { id: 'stay', text: bi('останется там, где её отпустили', 'stay where it was released') },
    { id: 'fold', text: bi('сложится до конца', 'fold all the way') },
  ],
  trigger: (c) => c.kind === 'frame' && c.id === 'back',
  resolve: () => 'back',
  why: bi('До вершины барьера деформированные грани возвращают башенку назад, в ближнюю ямку. Устойчивых положений всего два, на дне ямок, а на склоне башенка остаться не может.', 'Before the top of the barrier the strained facets push the tower back into the nearer well. There are only two stable positions, at the bottoms of the wells, and the tower cannot stay on the slope.'),
}];

const cards: Scene<KState>['cards'] = {
  tower: { title: bi('Башенка Креслинга', 'The Kresling tower'), what: bi('Цилиндр из треугольных граней. Нижний многоугольник неподвижен, верхний при складывании поворачивается и опускается.', 'A cylinder of triangular facets. The bottom polygon stays put; the top one turns and sinks as the tower folds.'), whoLabel: bi('Откуда узор', 'Where the pattern comes from'), who: bi('Его описала Бирута Креслинг, изучая складчатые структуры в природе; такой же узор возникает, когда тонкий цилиндр закручивают до потери устойчивости.', 'Biruta Kresling described it while studying folded structures in nature; the same pattern appears when a thin cylinder is twisted until it buckles.') },
  facets: { title: bi('Грани и складки', 'Facets and creases'), what: bi('Красный штрихпунктир на рисунке обозначает горы, а синий пунктир обозначает долины. Диагональ каждой панели служит долиной, длина которой на полпути должна измениться.', 'Red dash-dot lines are mountains, blue dashed lines valleys. Each panel’s diagonal is a valley whose length has to change halfway.'), whoLabel: bi('Почему не жёстко', 'Why not rigid'), who: bi('Узор не складывается жёстко: грани должны деформироваться, и из этого получаются два устойчивых состояния.', 'The pattern is not rigidly foldable: the facets must deform, and that gives two stable states.') },
  ball: { title: bi('Шарик на графике', 'The ball on the plot'), what: bi('Шарик показывает текущее состояние башенки на кривой энергии, где слева раскрытая башенка, а справа сложенная.', 'Shows the tower’s current state on the energy curve: open on the left, folded on the right.'), whoLabel: bi('Как читать', 'How to read it'), who: bi('Шарик стремится скатиться в ближайшую ямку.', 'The ball tends to roll into the nearest well.') },
  energy: { title: bi('Энергия деформации', 'Strain energy'), what: bi('Сколько энергии запасено в деформированных гранях при данной степени складывания. Две ямки — два устойчивых состояния, горб между ними — барьер.', 'How much energy is stored in the strained facets at a given degree of folding. The two wells are the two stable states, the hump between them the barrier.'), whoLabel: bi('Единицы', 'Units'), who: bi('Единицы относительные, потому что модель показывает форму кривой, а не измерение.', 'Relative: the model shows the shape of the curve, not a measurement.') },
  barrier: { title: bi('Барьер', 'The barrier'), what: bi('Положение, где длина диагональных складок отклоняется от исходной больше всего. До него башенка возвращается, после него защёлкивается.', 'The position where the length of the diagonal creases departs most from its rest value. Before it the tower springs back; past it the tower snaps.'), whoLabel: bi('Что задаёт', 'What sets it'), who: bi('Его задают число сторон узора и угол закручивания.', 'The geometry of the pattern: the number of sides and the twist angle.') },
  stack: { title: bi('Колонна из ячеек', 'A column of cells'), what: bi('Ячейки Креслинга, поставленные друг на друга. Каждая переключается отдельно, поэтому у колонны больше двух устойчивых высот.', 'Kresling cells stacked on each other. Each switches on its own, so the column has more than two stable heights.'), whoLabel: bi('Где применяют', 'Where it is used'), who: bi('В многостабильных конструкциях и звеньях мягких манипуляторов.', 'In multistable structures and links of soft robotic arms.') },
  force: { title: bi('Сила', 'The force'), what: bi('Стрелка показывает, что на башенку сейчас давят. Без стрелки башенка стоит сама.', 'The arrow shows that the tower is being pressed now. Without the arrow the tower stands by itself.'), whoLabel: bi('Главное', 'The key point'), who: bi('В обоих устойчивых состояниях сила не нужна.', 'Neither stable state needs any force.') },
};

function camFor(narrow: boolean): Cam {
  return narrow ? { yaw: 20, pitch: 22, scale: 58, cx: 180, cy: 440 } : { yaw: 20, pitch: 22, scale: 70, cx: 200, cy: 250 };
}

export const kreslingScene: Scene<KState> = {
  id: 'origami.x.eng-kresling',
  title: bi('Башенка Креслинга и два устойчивых состояния', 'The Kresling tower and its two stable states'),
  summary: bi('Башенка из треугольных граней защёлкивается между раскрытым и сложенным состоянием, потому что на полпути её грани деформируются.', 'A tower of triangular facets snaps between its open and folded states, because its facets deform halfway.'),
  knobs,
  breaks: [{ id: 'rigid', label: bi('Сделать грани абсолютно жёсткими', 'Make the facets perfectly rigid') }],
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 360, h: 620 } : { w: 760, h: 440 }),
  run: runKresling,
  objects(f, v) {
    const n = Number(v.p.sides), cells = Number(v.p.cells);
    const g = kgeom(n);
    const cam = camFor(v.narrow);
    const st = f.state;
    const scaleTower = cells === 3 ? 0.55 : 1;
    const faces: Face3[] = [];
    let z = 0, rot0 = 0;
    for (let k = 0; k < cells; k++) {
      const ks = kstate(g, st.s[k]);
      const B = (i: number): V3 => [R * Math.cos(rot0 + i * g.alpha) * scaleTower, R * Math.sin(rot0 + i * g.alpha) * scaleTower, z];
      const T = (i: number): V3 => [R * Math.cos(rot0 + ks.phi + i * g.alpha) * scaleTower, R * Math.sin(rot0 + ks.phi + i * g.alpha) * scaleTower, z + ks.h * scaleTower];
      for (let i = 0; i < n; i++) {
        faces.push({ id: `c${k}a${i}`, pts: [B(i), B(i + 1), T(i)], edges: [{ id: `c${k}m${i}`, a: B(i), b: T(i), cls: 'eng-mtn' }, { id: `c${k}v${i}`, a: B(i + 1), b: T(i), cls: 'eng-val' }] });
        faces.push({ id: `c${k}b${i}`, pts: [T(i), B(i + 1), T(i + 1)] });
      }
      z += ks.h * scaleTower; rot0 += ks.phi;
    }
    const zc = (g.h0 * scaleTower * cells) / 2;
    const fs = faces.map((q) => ({ ...q, pts: q.pts.map((p) => [p[0], p[1], p[2] - zc] as V3), edges: q.edges?.map((e) => ({ ...e, a: [e.a[0], e.a[1], e.a[2] - zc] as V3, b: [e.b[0], e.b[1], e.b[2] - zc] as V3 })) }));
    const out: Obj[] = [];
    out.push(geo('tower', faces2(fs, cam), [], { card: cells > 1 ? 'stack' : 'facets' }));
    // the force arrow over the tower
    const topY = cam.cy - (z - zc) * cam.scale * Math.cos(rad(cam.pitch)) - 30;
    if (st.force) out.push(flat('force', [{ id: 'a', d: `M${cam.cx} ${(topY - 50).toFixed(1)}L${cam.cx} ${topY.toFixed(1)}M${cam.cx - 8} ${(topY - 12).toFixed(1)}L${cam.cx} ${topY.toFixed(1)}L${cam.cx + 8} ${(topY - 12).toFixed(1)}`, cls: 'eng-force' }], { card: 'force' }));
    // the energy plot
    const px = v.narrow ? 30 : 420, py = v.narrow ? 40 : 80, pw = v.narrow ? 300 : 310, ph = v.narrow ? 130 : 200;
    const emax = Math.max(...Array.from({ length: 41 }, (_, i) => kstate(g, i / 40).e)) * 1.15;
    const curve: P2[] = Array.from({ length: 61 }, (_, i) => { const s = i / 60; return [px + s * pw, py + ph - (kstate(g, s).e / emax) * ph]; });
    out.push(flat('energy', [{ id: 'ax', d: `M${px} ${py}L${px} ${py + ph}L${px + pw} ${py + ph}`, cls: 'eng-axis' }, { id: 'c', d: poly(curve), cls: 'eng-curve' }], { card: 'energy' }));
    const cur = st.s.find((x) => x > 0 && x < 1) ?? (st.s.some((x) => x === 1) ? 1 : 0);
    const bx = px + cur * pw, by = py + ph - (kstate(g, cur).e / emax) * ph - 8;
    out.push(flat('ball', [{ id: 'b', d: poly(Array.from({ length: 16 }, (_, i) => [bx + 8 * Math.cos((i / 16) * 2 * Math.PI), by + 8 * Math.sin((i / 16) * 2 * Math.PI)] as P2), true), cls: `eng-ball${st.rigid ? ' eng-bad' : ''}` }], { card: 'ball' }));
    const lbl = (key: string, x: number, txt: string, card: string) => out.push({ key, kind: 'text', x: x - txt.length * 3.4, y: py + ph + 8, w: txt.length * 7 + 4, h: 16, label: txt, card, props: { size: 'small' } });
    lbl('l-open', px + 50, t(bi('раскрыта', 'open')), 'tower');
    lbl('l-top', px + barrier(g) * pw, t(bi('барьер', 'barrier')), 'barrier');
    lbl('l-fold', px + pw - 50, t(bi('сложена', 'folded')), 'tower');
    out.push({ key: 'l-energy', kind: 'text', x: px, y: py - 24, w: 200, h: 16, label: t(bi('энергия деформации', 'strain energy')), card: 'energy', props: { size: 'small' } });
    const h = st.s.reduce((acc, s) => acc + kstate(g, s).h, 0);
    out.push({ key: 'c-h', kind: 'counter', x: px, y: py + ph + 40, w: 160, h: 40, label: t(bi('высота башенки', 'tower height')), card: 'tower', props: { n: Math.round((h / (g.h0 * cells)) * 100), suffix: '%' } });
    const strain = Math.max(...st.s.map((s) => kstate(g, s).strain));
    out.push({ key: 'c-strain', kind: 'counter', x: px + 170, y: py + ph + 40, w: 160, h: 40, label: t(bi('деформация складки', 'crease strain')), card: 'facets', props: { n: Math.round(Math.max(0, strain) * 100), suffix: '%' } });
    return out;
  },
  done: bi('Просмотр завершён. Поставьте колонну из трёх ячеек и посчитайте, сколько у неё устойчивых высот.', 'Walkthrough complete. Switch to a column of three cells and count how many stable heights it has.'),
};

export const kreslingExplainer = engRegister(kreslingScene, ['origami.kresling', 'origami.metamaterial']);
