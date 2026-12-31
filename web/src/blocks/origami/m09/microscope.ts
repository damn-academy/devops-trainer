// origami.paper-microscope — the living model «Под микроскопом» of module 9.
//
// A patch of the sheet is seen as a mat of cellulose fibres, most of them
// lying along the grain. A fold line is laid along or across the grain; the
// fibres that cross it are the ones the fold has to bend, and the drawing
// shows each of them bending or breaking. Thicker paper has more fibres and
// they break sooner; damp paper lets them bend and set in the new shape as it
// dries, and soaked paper comes apart at the fold. The same scene serves the
// lesson on paper (dry) and the lesson on wet folding (the water knob shown).

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { ExplainerReg } from '../../../core/types';
import { el, line, mountScene, path, rect, text, type Frame, type Params, type Pt, type Scene } from '../../deep/explainers/kit';
import '../../deep/explainers/explainers.css';
import './m09.css';

export type Dir = 'along' | 'across';
export type PaperKind = 'kami' | 'tant' | 'elephant';
export type Water = 'dry' | 'damp' | 'soaked';

interface Fibre { a: Pt; b: Pt; ang: number }

/** The paper of each choice: fibres in the patch, a stiffness that makes fibres break, and its weight for the label. */
export const PAPER: Record<PaperKind, { fibres: number; brittle: number; gsm: number; name: Bi }> = {
  kami: { fibres: 60, brittle: 0.3, gsm: 60, name: bi('ками', 'kami') },
  tant: { fibres: 80, brittle: 0.45, gsm: 75, name: bi('тант', 'tant') },
  elephant: { fibres: 120, brittle: 0.85, gsm: 110, name: bi('слоновья кожа', 'elephant hide') },
};

const W = 480, H = 260;

/** A seeded generator, so every learner sees the same mat. */
function rng(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13; x >>>= 0;
    x ^= x >> 17;
    x ^= x << 5; x >>>= 0;
    return x / 4294967296;
  };
}

/** The fibres of the patch: centres spread over the patch, directions close to the grain (horizontal). */
export function fibres(kind: PaperKind): Fibre[] {
  const r = rng(9001 + PAPER[kind].fibres);
  const out: Fibre[] = [];
  for (let i = 0; i < PAPER[kind].fibres; i++) {
    const cx = 20 + r() * (W - 40), cy = 20 + r() * (H - 40);
    const len = 90 + r() * 50;
    // Mostly along the grain: the sum of three uniforms is close to a bell curve.
    const ang = ((r() + r() + r() - 1.5) * 26 * Math.PI) / 180;
    const dx = (Math.cos(ang) * len) / 2, dy = (Math.sin(ang) * len) / 2;
    out.push({ a: [cx - dx, cy - dy], b: [cx + dx, cy + dy], ang });
  }
  return out;
}

/** Does a fibre cross the fold line (horizontal at the middle for 'along', vertical for 'across')? */
export const crosses = (f: Fibre, dir: Dir) => (dir === 'along' ? (f.a[1] - H / 2) * (f.b[1] - H / 2) < 0 : (f.a[0] - W / 2) * (f.b[0] - W / 2) < 0);

/**
 * What the fold does to one crossing fibre. The strain grows with how
 * squarely the fibre meets the line; dry fibres of stiff paper break, damp
 * fibres bend, and in soaked paper the bonds between fibres let go.
 */
export function fate(f: Fibre, i: number, dir: Dir, kind: PaperKind, water: Water): 'bent' | 'broken' | 'loose' {
  if (water === 'soaked') return 'loose';
  const square = dir === 'along' ? Math.abs(Math.sin(f.ang)) : Math.abs(Math.cos(f.ang));
  const brittle = PAPER[kind].brittle * (water === 'damp' ? 0.08 : 1);
  const h = ((i * 2654435761) >>> 0) / 4294967296;
  return h < brittle * square ? 'broken' : 'bent';
}

export interface Outcome { total: number; crossing: number; broken: number; verdict: 'crisp' | 'cracked' | 'soft-set' | 'torn' }

/** The counts the readout shows and the verdict the last frame states. */
export function outcome(p: Params): Outcome {
  const dir = p.dir as Dir, kind = p.paper as PaperKind, water = (p.wet ? p.water : 'dry') as Water;
  const fs = fibres(kind);
  let crossing = 0, broken = 0;
  fs.forEach((f, i) => {
    if (!crosses(f, dir)) return;
    crossing++;
    if (fate(f, i, dir, kind, water) === 'broken') broken++;
  });
  const verdict = water === 'soaked' ? 'torn' : water === 'damp' ? 'soft-set' : broken >= 8 ? 'cracked' : 'crisp';
  return { total: fs.length, crossing, broken, verdict };
}

interface MState { phase: 'mat' | 'line' | 'fold' | 'after'; }

function run(p: Params): Frame<MState>[] {
  const o = outcome(p);
  const dir = p.dir as Dir, kind = p.paper as PaperKind, water = (p.wet ? p.water : 'dry') as Water;
  const name = PAPER[kind].name;
  const frames: Frame<MState>[] = [];
  frames.push({ id: 'mat', focus: 'fibres', state: { phase: 'mat' }, caption: fmt(bi(
    'Под микроскопом лист бумаги ({paper}, {gsm} г/м²) оказывается сеткой из {n} волокон целлюлозы, которые держатся друг за друга водородными связями. Большая часть волокон лежит слева направо: это направление волокон, которое задала машина, когда бумажная масса ехала по сетке.',
    'Under a microscope the sheet ({paper}, {gsm} g/m²) turns out to be a mat of {n} cellulose fibres held to one another by hydrogen bonds. Most fibres lie from left to right: this is the grain, set by the machine as the pulp travelled along its wire.'),
  { paper: t(name), gsm: String(PAPER[kind].gsm), n: String(o.total) }) });
  frames.push({ id: 'line', focus: 'fold', state: { phase: 'line' }, caption: dir === 'along'
    ? fmt(bi('Линию складки кладут вдоль волокон. Её пересекают только {c} волокон из {n}, те немногие, что легли наискосок, и только их складке придётся гнуть.', 'The fold line is laid along the grain. Only {c} of the {n} fibres cross it, the few that lie at a slant, and only these the fold has to bend.'), { c: String(o.crossing), n: String(o.total) })
    : fmt(bi('Линию складки кладут поперёк волокон. Её пересекают {c} волокон из {n}, и почти все встречают её под прямым углом, так что складке придётся согнуть каждое из них пополам.', 'The fold line is laid across the grain. {c} of the {n} fibres cross it, nearly all of them squarely, so the fold has to bend each of them in half.'), { c: String(o.crossing), n: String(o.total) }) });
  const foldCaption: Bi = water === 'soaked'
    ? bi('Лист промок насквозь: вода разорвала водородные связи, и волокна больше не держатся друг за друга. На сгибе, где напряжение больше всего, они расходятся, и бумага рвётся.', 'The sheet is soaked through: water has broken the hydrogen bonds, and the fibres no longer hold on to one another. At the fold, where the stress is highest, they part, and the paper tears.')
    : water === 'damp'
      ? fmt(bi('Влажный лист: вода ослабила связи между волокнами и размягчила проклейку. Волокна на линии сгибаются, а не ломаются: сломалось {b} из {c}.', 'A damp sheet: water has loosened the bonds between fibres and softened the sizing. The fibres on the line bend instead of breaking: {b} of {c} broke.'), { b: String(o.broken), c: String(o.crossing) })
      : fmt(bi('Сухой лист сгибают. Волокна, которые пересекают линию, сгибаются или ломаются: сломалось {b} из {c}. Чем толще бумага и чем прямее волокно встречает линию, тем скорее оно ломается.', 'The dry sheet is folded. The fibres that cross the line bend or break: {b} of {c} broke. The thicker the paper and the more squarely a fibre meets the line, the sooner it breaks.'), { b: String(o.broken), c: String(o.crossing) });
  frames.push({ id: 'fold', focus: 'fold', state: { phase: 'fold' }, caption: foldCaption, ...(water === 'soaked' ? { stop: { tool: '', note: bi('Так выглядит лишняя вода в мокром складывании: края лохматятся, а лист расходится там, где складка сильнее всего тянет волокна. Лист нужно увлажнять, а не мочить.', 'This is what too much water does in wet folding: the edges fray, and the sheet splits where the fold pulls hardest on the fibres. The sheet should be damp, not wet.') } } : {}) });
  if (water === 'soaked') return frames;
  const afterCaption: Bi = o.verdict === 'soft-set'
    ? bi('Лист сохнет. Вода уходит, водородные связи возникают заново, уже между согнутыми волокнами, а проклейка схватывается. Изгиб, который вы придали влажному листу, остаётся в бумаге и после высыхания: на этом стоит мокрое складывание.', 'The sheet dries. The water leaves, the hydrogen bonds form again, now between the bent fibres, and the sizing sets. The curve you gave the damp sheet stays in the paper after it dries: wet folding rests on this.')
    : o.verdict === 'cracked'
      ? fmt(bi('Складку разворачивают. На ней {b} сломанных волокон: с наружной стороны сгиба видна белая трещина, а сама линия получилась рыхлой. Поперёк волокон толстую бумагу лучше не складывать или складывать по заранее продавленной линии.', 'The fold is opened. It has {b} broken fibres: a white crack shows on the outside of the fold, and the line itself is ragged. Thick paper is best not folded across the grain, or folded along a scored line.'), { b: String(o.broken) })
      : bi('Складку разворачивают. Сломанных волокон почти нет, и след получился ровным и острым: по нему бумага снова согнётся легко и точно.', 'The fold is opened. Hardly any fibres broke, and the crease is even and sharp: the paper will bend along it again easily and accurately.');
  frames.push({ id: 'after', focus: o.verdict === 'cracked' ? 'cracks' : 'fold', state: { phase: 'after' }, caption: afterCaption });
  return frames;
}

export const microscopeScene: Scene<MState> = {
  id: 'origami.paper-microscope',
  title: bi('Под микроскопом: волокна и складка', 'Under the microscope: fibres and the fold'),
  summary: bi(
    'Участок листа при большом увеличении: каждая чёрточка — волокно целлюлозы. Пунктир — линия будущей складки. Волокна, которые её пересекают, подсвечены: только их складке придётся гнуть. После сгиба целые волокна синие, сломанные красные.',
    'A patch of the sheet at high magnification: every stroke is a cellulose fibre. The dashed line is where the fold will go. The fibres that cross it are highlighted: only these the fold has to bend. After folding the whole fibres are blue and the broken ones red.'),
  titleFor: (p) => (p.wet ? bi('Под микроскопом: вода в бумаге', 'Under the microscope: water in the paper') : undefined),
  legend: [
    { cls: 'om-sw-cross', text: bi('волокно пересекает линию складки', 'the fibre crosses the fold line') },
    { cls: 'om-sw-broken', text: bi('волокно сломалось', 'the fibre broke') },
  ],
  knobs: [
    { id: 'dir', label: bi('Линия складки', 'Fold line'), kind: 'choice', default: 'along', options: [{ id: 'along', label: bi('вдоль волокон', 'along the grain') }, { id: 'across', label: bi('поперёк волокон', 'across the grain') }] },
    { id: 'paper', label: bi('Бумага', 'Paper'), kind: 'choice', default: 'kami', options: [{ id: 'kami', label: bi('ками, 60 г/м²', 'kami, 60 g/m²') }, { id: 'tant', label: bi('тант, 75 г/м²', 'tant, 75 g/m²') }, { id: 'elephant', label: bi('слоновья кожа, 110 г/м²', 'elephant hide, 110 g/m²') }] },
    { id: 'water', label: bi('Влажность листа', 'Moisture of the sheet'), kind: 'choice', default: 'damp', when: (p) => !!p.wet, options: [{ id: 'dry', label: bi('сухой', 'dry') }, { id: 'damp', label: bi('влажный', 'damp') }, { id: 'soaked', label: bi('промокший', 'soaked') }] },
    { id: 'wet', label: bi('Вода', 'Water'), kind: 'toggle', default: false, hidden: true },
  ],
  asks: [{
    id: 'thick-across',
    prompt: bi('Слоновью кожу складывают сухой поперёк волокон. Что останется на сгибе?', 'Elephant hide is folded dry across the grain. What is left at the fold?'),
    options: [
      { id: 'cracked', text: bi('Белая трещина и рыхлая линия', 'A white crack and a ragged line') },
      { id: 'crisp', text: bi('Ровный острый след', 'An even, sharp crease') },
      { id: 'torn', text: bi('Лист разорвётся пополам', 'The sheet tears in two') },
    ],
    trigger: (c, p) => c.kind === 'param' && ((c.id === 'paper' && c.value === 'elephant' && p.dir === 'across') || (c.id === 'dir' && c.value === 'across' && p.paper === 'elephant')) && (!p.wet || p.water === 'dry'),
    resolve: (_f, p) => outcome(p).verdict,
    why: bi('Волокна толстой бумаги жёсткие, а поперёк волокон линия встречает почти каждое из них под прямым углом. Многие ломаются, и на наружной стороне сгиба проступает белая трещина.', 'The fibres of thick paper are stiff, and across the grain the line meets almost every one of them squarely. Many break, and a white crack shows on the outside of the fold.'),
  }],
  cards: {
    fibres: { title: bi('Волокна и направление волокон', 'Fibres and the grain'), what: bi('Бумага — это сетка из волокон целлюлозы, скреплённых водородными связями. В машинной бумаге волокна ложатся вдоль хода машины, и это направление называют направлением волокон.', 'Paper is a mat of cellulose fibres held together by hydrogen bonds. In machine-made paper the fibres line up with the travel of the machine, and that direction is called the grain.'), who: bi('Направление задаёт бумагоделательная машина; в ручной бумаге его почти нет.', 'The paper machine sets it; handmade paper has almost none.'), whoLabel: bi('Откуда берётся', 'Where it comes from') },
    fold: { title: bi('Линия складки', 'The fold line'), what: bi('Складка гнёт только те волокна, которые её пересекают. Вдоль волокон их мало, поперёк — почти все.', 'A fold bends only the fibres that cross it. Along the grain there are few of them, across the grain almost all.'), who: bi('Её кладёт тот, кто складывает: направление волокон стоит проверить заранее.', 'The folder lays it: the grain is worth checking beforehand.'), whoLabel: bi('Кто решает', 'Who decides') },
    cracks: { title: bi('Трещина на сгибе', 'A crack at the fold'), what: bi('Сломанные волокна на наружной стороне сгиба: на цветной бумаге они видны белой полосой, потому что краска лежит на поверхности, а внутри волокна светлые.', 'Broken fibres on the outside of the fold: on coloured paper they show as a white streak, because the colour sits on the surface and the fibres inside are pale.'), who: bi('Её получают, когда толстую бумагу складывают сухой поперёк волокон.', 'You get one when thick paper is folded dry across the grain.'), whoLabel: bi('Когда появляется', 'When it appears') },
  },
  size: (n) => (n ? { w: 380, h: 470 } : { w: 860, h: 300 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const n = v.narrow;
    const p = v.p;
    const dir = p.dir as Dir, kind = p.paper as PaperKind, water = (p.wet ? p.water : 'dry') as Water;
    const sx = n ? 360 / W : 1, ox = 10, oy = 20;
    const P = (q: Pt): Pt => [ox + q[0] * sx, oy + q[1] * sx];
    const fs = fibres(kind);
    const phase = f.state.phase;
    const mat = el('fibres', microscopeScene, '', rect(ox, oy, W * sx, H * sx, 'om-sheet', 4));
    let crossing = 0, broken = 0;
    fs.forEach((fb, i) => {
      const cr = phase !== 'mat' && crosses(fb, dir);
      if (!cr) { mat.append(line(P(fb.a), P(fb.b), 'om-fibre')); return; }
      crossing++;
      if (phase === 'line') { mat.append(line(P(fb.a), P(fb.b), 'om-cross')); return; }
      const fateNow = fate(fb, i, dir, kind, water);
      if (fateNow === 'broken') broken++;
      // Split the fibre at the fold line; broken halves stand apart, loose ones drift.
      const t0 = dir === 'along' ? (H / 2 - fb.a[1]) / (fb.b[1] - fb.a[1]) : (W / 2 - fb.a[0]) / (fb.b[0] - fb.a[0]);
      const m: Pt = [fb.a[0] + (fb.b[0] - fb.a[0]) * t0, fb.a[1] + (fb.b[1] - fb.a[1]) * t0];
      const gap = fateNow === 'bent' ? 0 : fateNow === 'broken' ? 5 : 12;
      const off = (q: Pt, s: number): Pt => (dir === 'along' ? [q[0], q[1] + s * gap] : [q[0] + s * gap, q[1]]);
      const sa = dir === 'along' ? Math.sign(fb.a[1] - H / 2) : Math.sign(fb.a[0] - W / 2);
      const cls = fateNow === 'bent' ? (phase === 'after' && water === 'damp' ? 'om-set' : 'om-bent') : fateNow === 'broken' ? 'om-broken' : 'om-loose';
      mat.append(line(P(off(fb.a, sa)), P(off(m, sa)), cls), line(P(off(m, -sa)), P(off(fb.b, -sa)), cls));
    });
    g.append(mat);
    if (phase !== 'mat') {
      const a: Pt = dir === 'along' ? [0, H / 2] : [W / 2, 0];
      const b: Pt = dir === 'along' ? [W, H / 2] : [W / 2, H];
      g.append(el('fold', microscopeScene, '', path(`M${P(a)[0]} ${P(a)[1]} L${P(b)[0]} ${P(b)[1]}`, water === 'soaked' && phase === 'fold' ? 'om-tear' : 'om-fold')));
    }
    if (phase === 'after' && broken >= 8) {
      const a: Pt = dir === 'along' ? [W * 0.1, H / 2] : [W / 2, H * 0.1];
      const b: Pt = dir === 'along' ? [W * 0.9, H / 2] : [W / 2, H * 0.9];
      g.append(el('cracks', microscopeScene, '', path(`M${P(a)[0]} ${P(a)[1]} L${P(b)[0]} ${P(b)[1]}`, 'om-crack')));
    }
    // The readout: how many fibres the fold meets and how many it breaks.
    const rx = n ? 10 : 520, ry = n ? oy + H * sx + 20 : 30, bw = n ? 360 : 320;
    const total = fs.length;
    const bar = (y: number, label: string, val: number, cls: string) => [
      text(rx, y, label, 'dx-small'),
      rect(rx, y + 6, bw, 14, 'om-track', 3),
      rect(rx, y + 6, Math.max(2, (bw * val) / total), 14, cls, 3),
      text(rx + bw, y, String(val), 'dx-mono dx-small', 0, 'end'),
    ];
    g.append(el('fibres', microscopeScene, '', text(rx, ry, t(fmt(bi('Волокон на участке: {n}', 'Fibres in the patch: {n}'), { n: String(total) })), 'dx-small dx-muted')));
    if (phase !== 'mat') g.append(el('fold', microscopeScene, '', ...bar(ry + 26, t(bi('пересекают линию складки', 'cross the fold line')), crossing, 'om-bar-cross')));
    if (phase === 'fold' || phase === 'after') g.append(el('cracks', microscopeScene, '', ...bar(ry + 70, t(water === 'soaked' ? bi('разошлись на сгибе', 'parted at the fold') : bi('сломались', 'broke')), water === 'soaked' ? crossing : broken, 'om-bar-broken')));
    if (p.wet) g.append(text(rx, ry + 124, t(water === 'dry' ? bi('Лист сухой: волокна жёсткие.', 'The sheet is dry: the fibres are stiff.') : water === 'damp' ? bi('Лист влажный: связи ослабли, проклейка размягчилась.', 'The sheet is damp: the bonds are loose, the sizing soft.') : bi('Лист промок: связи между волокнами разорваны.', 'The sheet is soaked: the bonds between fibres are broken.')), 'dx-small', n ? 52 : 46));
  },
  delta(_a, _next, c, _p0, p1) {
    if (c.kind !== 'param') return null;
    const o = outcome(p1);
    if (c.id === 'dir') return c.value === 'across'
      ? fmt(bi('Линия легла поперёк волокон: теперь её пересекают {c} волокон вместо горстки.', 'The line now lies across the grain: {c} fibres cross it instead of a handful.'), { c: String(o.crossing) })
      : fmt(bi('Линия легла вдоль волокон: её пересекают всего {c} волокон.', 'The line now lies along the grain: only {c} fibres cross it.'), { c: String(o.crossing) });
    if (c.id === 'paper') return fmt(bi('Другая бумага: на участке {n} волокон, и на сгибе сломалось {b}.', 'Another paper: the patch has {n} fibres, and {b} broke at the fold.'), { n: String(o.total), b: String(o.broken) });
    if (c.id === 'water') return c.value === 'soaked'
      ? bi('Лист промок: волокна расходятся, и складка рвёт бумагу.', 'The sheet is soaked: the fibres part, and the fold tears the paper.')
      : c.value === 'damp'
        ? bi('Лист влажный: волокна гнутся, не ломаясь, и после высыхания держат изгиб.', 'The sheet is damp: the fibres bend without breaking and keep the curve once dry.')
        : bi('Лист сухой: жёсткие волокна на сгибе ломаются.', 'The sheet is dry: stiff fibres break at the fold.');
    return null;
  },
  done: bi('Попробуйте все три бумаги поперёк волокон: толще бумага — больше сломанных волокон.', 'Try all three papers across the grain: the thicker the paper, the more fibres break.'),
};

export const M09_EXPLAINERS: ExplainerReg[] = [{
  id: microscopeScene.id,
  title: microscopeScene.title,
  block: 'origami',
  summary: microscopeScene.summary,
  concepts: ['origami.paper-grain', 'origami.wet-folding'],
  mount: (root, ctx) => mountScene(microscopeScene, root, ctx),
}];
