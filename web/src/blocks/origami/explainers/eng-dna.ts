// origami.x.eng-dna — DNA origami. Paul Rothemund, "Folding DNA to create
// nanoscale shapes and patterns", Nature 440 (2006) 297–302: a long single
// strand (the 7,249-nucleotide genome of the virus M13mp18) is raster-filled
// through the shape row by row, and 200–250 short "staple" strands, each
// complementary to pieces of the scaffold in neighbouring rows, are mixed
// with it in a 100-fold excess and annealed from 95 °C to 20 °C in under two
// hours. The staples pin the scaffold into the shape in one step; the shapes
// are about 100 nm across with a resolution of 6 nm, and staples carrying
// hairpins show as pixels, so words and pictures can be drawn on the
// surface. Among the six shapes was a disk with three holes (the smiley);
// the model draws a disk and puts the face on it as hairpin pixels.
//
// The model: a scaffold of rows inside the target shape, staples that bind
// as the mix cools (each at its own temperature, so binding spreads as the
// temperature falls), and a model clock in minutes. Knob: the shape (disk or
// square). Break: the staples of one region are left out of the mix, and
// that region stays loose, which Rothemund saw as holes in the images.

import { bi, t } from '../../../core/i18n';
import type { Obj } from '../../../engine/scene';
import type { Ask, Frame, Knob, Params, Scene } from '../../deep/explainers/kit';
import { flat, poly, type P2, engRegister } from './eng-kit';

export const ROWS = 12, COLS = 22;

export interface Cell { r: number; c: number }

/** Cells of the target shape on the grid of rows (helices) and columns. */
export function shapeCells(shape: string): boolean[][] {
  const m: boolean[][] = [];
  for (let r = 0; r < ROWS; r++) {
    m.push([]);
    for (let c = 0; c < COLS; c++) {
      if (shape === 'square') m[r].push(c >= 3 && c < COLS - 3);
      else {
        const x = (c + 0.5 - COLS / 2) / (COLS / 2), y = (r + 0.5 - ROWS / 2) / (ROWS / 2);
        m[r].push(x * x + y * y <= 1.0);
      }
    }
  }
  return m;
}

/** The face drawn with hairpin pixels: two eyes and a mouth (cells of the disk). */
export function smileyPixels(): Cell[] {
  const out: Cell[] = [];
  for (const [r, c] of [[3, 7], [3, 8], [4, 7], [4, 8], [3, 13], [3, 14], [4, 13], [4, 14]]) out.push({ r, c });
  for (const c of [6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) out.push({ r: c === 6 || c === 15 ? 7 : c === 7 || c === 14 ? 8 : 9, c });
  return out;
}

export interface Staple { id: string; r: number; c: number; bindT: number; region: boolean }

/** Staples between neighbouring rows, every two columns, each with the temperature at which it binds (deterministic). */
export function staples(mask: boolean[][]): Staple[] {
  const out: Staple[] = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let r = 0; r + 1 < ROWS; r++) for (let c = (r % 2); c + 1 < COLS; c += 2) {
    if (mask[r][c] && mask[r][c + 1] && mask[r + 1][c] && mask[r + 1][c + 1]) {
      // In the model the folding runs along the scaffold, top row first, so the folded part stays one piece and the loose tail hangs below.
      out.push({ id: `s${r}-${c}`, r, c, bindT: 72 - 40 * (r / (ROWS - 2)) + (rnd() - 0.5) * 4, region: r >= 6 && c >= COLS / 2 });
    }
  }
  return out;
}

export interface NState { temp: number; minute: number; phase: 'mix' | 'cool' | 'formed' | 'afm' | 'hole'; missing: boolean }

export function runDna(p: Params, broken: Set<string>): Frame<NState>[] {
  const miss = broken.has('missing');
  const st = (temp: number, minute: number, phase: NState['phase']): NState => ({ temp, minute, phase, missing: miss });
  const mask = shapeCells(String(p.shape));
  const all = staples(mask);
  const bound = (temp: number) => all.filter((s) => s.bindT >= temp && !(miss && s.region)).length;
  const fr: Frame<NState>[] = [
    { id: 'mix', focus: 'scaffold', state: st(95, 0, 'mix'), caption: bi(`В пробирке длинная одиночная нить ДНК вируса M13mp18, около 7 тысяч нуклеотидов, и короткие нити-скрепки в стократном избытке. При 95 °C ничего ни с чем не связано, и нить свёрнута беспорядочным клубком. В модели ${all.length} скрепок, а в статье Ротмунда их было от 200 до 250.`, `The tube holds a long single DNA strand from the virus M13mp18, about 7 thousand nucleotides, and short staple strands in a hundredfold excess. At 95 °C nothing is bound to anything, and the strand is a random coil. The model has ${all.length} staples; Rothemund’s paper used 200 to 250.`) },
    { id: 'cool1', focus: 'staples', state: st(65, 40, 'cool'), caption: bi(`Смесь медленно остывает. Каждая скрепка составлена так, что её половинки комплементарны двум участкам основной нити в соседних рядах, и при охлаждении скрепки садятся на свои места. Сейчас на месте ${bound(65)} из ${all.length}.`, `The mix slowly cools. Each staple is designed so that its halves match two pieces of the main strand in neighbouring rows, and as the mix cools the staples settle into place. ${bound(65)} of ${all.length} are in place now.`) },
    { id: 'cool2', focus: 'staples', state: st(45, 80, 'cool'), caption: bi(`Каждая севшая скрепка стягивает два ряда основной нити, и нить укладывается змейкой, ряд за рядом. На месте уже ${bound(45)} из ${all.length}.`, `Every staple that binds pulls two rows of the main strand together, and the strand settles as a snake, row after row. ${bound(45)} of ${all.length} are in place.`) },
  ];
  if (miss) {
    fr.push({ id: 'hole', focus: 'hole', state: st(20, 115, 'hole'), caption: bi('Смесь остыла до 20 °C, но скрепок для правого нижнего участка в ней не было. Основная нить в этом месте ничем не закреплена и висит петлями, а форма вышла с дырой.', 'The mix has cooled to 20 °C, but it had no staples for the lower right region. The main strand there is held by nothing and hangs in loops, and the shape has a hole.'),
      stop: { tool: `staples bound: ${bound(20)} / ${all.length}`, note: bi('Форму держат только скрепки, и без них основная нить не знает, куда ложиться. Ротмунд описывает такие дыры на снимках как следы недостающих нитей.', 'Only the staples hold the shape: without them the main strand has no place to go. Rothemund describes such holes in the images as the marks of missing strands.') } });
    return fr;
  }
  fr.push({ id: 'formed', focus: 'shape', state: st(20, 115, 'formed'), caption: bi(`Меньше чем за два часа смесь остыла до 20 °C, и все ${all.length} скрепок на местах. Нить сложилась в заданную форму сама, одной стадией, без пинцета и без машины, которая бы её укладывала. Настоящие фигуры Ротмунда имели около 100 нанометров в поперечнике.`, `In under two hours the mix has cooled to 20 °C, and all ${all.length} staples are in place. The strand has folded into the planned shape by itself, in one step, with no tweezers and no machine to lay it out. Rothemund’s real shapes were about 100 nanometres across.`) });
  fr.push({ id: 'afm', focus: 'pixels', state: st(20, 120, 'afm'), caption: bi('Часть скрепок несёт шпильки, короткие петли, которые торчат над поверхностью и видны в атомно-силовом микроскопе как светлые точки. Каждая скрепка становится пикселем размером около 6 нанометров, и из таких пикселей на фигуре рисуют лицо.', 'Some staples carry hairpins, short loops that stick up from the surface and show in an atomic force microscope as bright dots. Each staple becomes a pixel about 6 nanometres across, and these pixels draw a face on the shape.') });
  return fr;
}

const knobs: Knob[] = [
  { id: 'shape', label: bi('Форма', 'Shape'), kind: 'choice', default: 'disk', group: bi('Проект', 'Design'), options: [{ id: 'disk', label: bi('диск', 'disk') }, { id: 'square', label: bi('прямоугольник', 'rectangle') }] },
];

const asks: Ask[] = [{
  id: 'who-folds',
  prompt: bi('Кто укладывает основную нить в нужную форму?', 'What lays the main strand into the right shape?'),
  options: [
    { id: 'staples', text: bi('скрепки, каждая из которых садится только на свои два участка', 'the staples, each of which binds only to its own two pieces') },
    { id: 'heat', text: bi('нагрев, который сам вытягивает нить в форму', 'the heat, which pulls the strand into the shape by itself') },
    { id: 'tool', text: bi('микроскоп, которым нить раскладывают по рядам', 'the microscope, used to lay the strand in rows') },
  ],
  trigger: (c) => c.kind === 'frame' && c.id === 'cool2',
  resolve: () => 'staples',
  why: bi('Последовательность каждой скрепки комплементарна двум заранее выбранным участкам основной нити. Садясь на место, скрепка сводит эти участки вместе, и сотни таких скрепок задают всю форму. Охлаждение лишь даёт им возможность связаться.', 'Each staple’s sequence matches two chosen pieces of the main strand. As it binds, the staple brings those pieces together, and hundreds of such staples set the whole shape. Cooling only lets them bind.'),
}];

const cards: Scene<NState>['cards'] = {
  scaffold: { title: bi('Основная нить', 'The scaffold strand'), what: bi('Длинная одиночная нить ДНК вируса M13mp18 длиной 7249 нуклеотидов. В проекте её проводят по всей фигуре змейкой, ряд за рядом.', 'The long single DNA strand of the virus M13mp18, 7,249 nucleotides long. The design runs it through the whole shape as a snake, row after row.'), whoLabel: bi('Источник', 'Source'), who: bi('Ротмунд, Nature, 2006.', 'Rothemund, Nature, 2006.') },
  staples: { title: bi('Скрепки', 'Staples'), what: bi('Короткие нити ДНК, половинки которых комплементарны двум участкам основной нити в соседних рядах. Садясь на место, скрепка стягивает эти ряды.', 'Short DNA strands whose halves match two pieces of the main strand in neighbouring rows. As a staple binds, it pulls those rows together.'), whoLabel: bi('Сколько их', 'How many'), who: bi('В статье от 200 до 250 на фигуру, в модели меньше, чтобы рисунок оставался читаемым.', 'In the paper 200 to 250 per shape; the model uses fewer so the drawing stays readable.') },
  shape: { title: bi('Заданная форма', 'The planned shape'), what: bi('Пунктир показывает форму, которую задал проектировщик. Основная нить и скрепки заполняют её целиком.', 'The dotted line is the shape the designer planned. The main strand and the staples fill it completely.'), whoLabel: bi('Размер', 'Size'), who: bi('Около 100 нанометров в поперечнике.', 'About 100 nanometres across.') },
  pixels: { title: bi('Пиксели из шпилек', 'Hairpin pixels'), what: bi('Скрепки со шпильками торчат над поверхностью и видны в микроскопе как точки размером около 6 нанометров.', 'Staples with hairpins stick up from the surface and show in the microscope as dots about 6 nanometres across.'), whoLabel: bi('Что ими рисуют', 'What they draw'), who: bi('Слова и картинки на поверхности фигуры.', 'Words and pictures on the surface of the shape.') },
  temp: { title: bi('Температура смеси', 'Mix temperature'), what: bi('Смесь нагревают до 95 °C и медленно остужают до 20 °C, и при охлаждении скрепки связываются со своими местами.', 'The mix is heated to 95 °C and slowly cooled to 20 °C, and as it cools the staples bind to their places.'), whoLabel: bi('Сколько длится', 'How long'), who: bi('Меньше двух часов.', 'Under two hours.') },
  hole: { title: bi('Дыра', 'The hole'), what: bi('Участок, для которого в смеси не было скрепок. Основная нить висит там петлями.', 'A region the mix had no staples for. The main strand hangs there in loops.'), whoLabel: bi('Что моделирует', 'What it models'), who: bi('Недостающие нити, которые Ротмунд видел на снимках как дыры.', 'Missing strands, which Rothemund saw in the images as holes.') },
  clock: { title: bi('Часы модели', 'The model clock'), what: bi('Сколько минут прошло с начала охлаждения смеси.', 'How many minutes have passed since the mix began to cool.'), whoLabel: bi('В статье', 'In the paper'), who: bi('Охлаждение с 95 °C до 20 °C заняло меньше двух часов.', 'Cooling from 95 °C to 20 °C took under two hours.') },
  bound: { title: bi('Скрепок на месте', 'Staples in place'), what: bi('Сколько скрепок уже связалось со своими местами на основной нити.', 'How many staples have already bound to their places on the main strand.'), whoLabel: bi('Когда растёт', 'When it grows'), who: bi('По мере остывания смеси.', 'As the mix cools.') },
};

export const dnaScene: Scene<NState> = {
  id: 'origami.x.eng-dna',
  title: bi('ДНК-оригами: нить и скрепки', 'DNA origami: the strand and the staples'),
  summary: bi('Длинная нить ДНК при остывании укладывается змейкой в заданную форму, потому что короткие скрепки стягивают её ряды.', 'As the mix cools, a long DNA strand settles as a snake into a planned shape, because short staples pull its rows together.'),
  knobs,
  breaks: [{ id: 'missing', label: bi('Забыть скрепки одного участка', 'Leave out the staples of one region') }],
  asks,
  cards,
  size: (narrow) => (narrow ? { w: 360, h: 430 } : { w: 760, h: 420 }),
  run: runDna,
  time: (f) => f.state.minute * 60,
  timeLabel: (s) => `${t(bi('t = ', 't = '))}${Math.round(s / 60)} ${t(bi('мин', 'min'))}`,
  idleRate: 30,
  clockCard: 'clock',
  clockAt: (sz) => [sz.w - 110, sz.h - 22],
  objects(f, v) {
    const st = f.state;
    const shape = String(v.p.shape);
    const mask = shapeCells(shape);
    const all = staples(mask);
    const cw = v.narrow ? 14.5 : 22, rh = v.narrow ? 17 : 22;
    const ox = v.narrow ? 20 : 30, oy = v.narrow ? 60 : 70;
    const P = (r: number, c: number): P2 => [ox + c * cw + cw / 2, oy + r * rh + rh / 2];
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const holeCell = (r: number, c: number) => st.missing && r >= 6 && c >= COLS / 2;
    // formed position of the scaffold: a snake through the rows; loose position: a coil
    const ptsFormed: P2[] = [], ptsLoose: P2[] = [];
    const kForm = Math.max(0, Math.min(1, (95 - st.temp) / 75));
    for (let r = 0; r < ROWS; r++) {
      const cols = [...Array(COLS).keys()].filter((c) => mask[r][c]);
      if (r % 2) cols.reverse();
      for (const c of cols) {
        const [x, y] = P(r, c);
        ptsFormed.push([x, y]);
        const a = rnd() * Math.PI * 2, rr = (0.3 + rnd() * 0.7) * (v.narrow ? 120 : 150);
        // a region left without staples hangs in loops near its own place, the rest of the loose strand in the coil
        if (holeCell(r, c) && st.temp < 60) ptsLoose.push([x + (rnd() - 0.5) * cw * 2.2, y + (rnd() - 0.5) * rh * 2.2]);
        else ptsLoose.push([ox + (COLS * cw) / 2 + Math.cos(a) * rr * 0.8, oy + ROWS * rh * 0.68 + Math.sin(a) * rr * 0.4]);
      }
    }
    // A cell of the scaffold snaps into place once the staples around it have bound; until then it hangs in the coil.
    const isOn = (sp: Staple) => sp.bindT >= st.temp && !(st.missing && sp.region);
    const around = (r: number, c: number) => all.filter((sp) => (sp.r === r || sp.r + 1 === r) && (!holeCell(r, c) || sp.region) && (holeCell(r, c) || !sp.region || !st.missing));
    const scaff: P2[] = [];
    let idx = 0;
    for (let r = 0; r < ROWS; r++) {
      const cols = [...Array(COLS).keys()].filter((c) => mask[r][c]);
      if (r % 2) cols.reverse();
      for (const c of cols) {
        const near = around(r, c);
        const k = near.length ? (near.filter(isOn).length * 2 >= near.length ? 1 : 0) : kForm;
        const f0 = ptsFormed[idx], l0 = ptsLoose[idx];
        const kk = holeCell(r, c) && st.temp < 60 ? 0 : k;
        scaff.push([l0[0] + (f0[0] - l0[0]) * kk, l0[1] + (f0[1] - l0[1]) * kk]);
        idx++;
      }
    }
    const out: Obj[] = [];
    // target outline
    const outline: P2[] = [];
    if (shape === 'square') { const a = P(0, 3), b = P(ROWS - 1, COLS - 4); outline.push([a[0] - cw / 2, a[1] - rh / 2], [b[0] + cw / 2, a[1] - rh / 2], [b[0] + cw / 2, b[1] + rh / 2], [a[0] - cw / 2, b[1] + rh / 2]); }
    else for (let i = 0; i < 48; i++) { const a = (i / 48) * 2 * Math.PI; outline.push([ox + (COLS * cw) / 2 + Math.cos(a) * (COLS * cw) / 2, oy + (ROWS * rh) / 2 + Math.sin(a) * (ROWS * rh) / 2]); }
    out.push(flat('shape', [{ id: 'o', d: poly(outline, true), cls: 'eng-target' }], { card: 'shape' }));
    out.push(flat('scaffold', [{ id: 's', d: poly(scaff), cls: kForm > 0.9 ? 'eng-scaffold' : 'eng-scaffold-loose' }], { card: 'scaffold' }));
    // staples: bound ones sit as brackets across two rows; free ones float above the drawing
    const stp = all.map((sp, i) => {
      const on = sp.bindT >= st.temp && !(st.missing && sp.region);
      let d: string;
      if (on) { const a = P(sp.r, sp.c), b = P(sp.r, sp.c + 1), c2 = P(sp.r + 1, sp.c + 1), d2 = P(sp.r + 1, sp.c); d = poly([[a[0] + 2, a[1]], [b[0] - 2, b[1]], [c2[0] - 2, c2[1]], [d2[0] + 2, d2[1]]]); }
      else if (st.missing && sp.region) d = poly([[0, 0], [0, 0], [0, 0], [0, 0]].map((_, j) => [ (v.narrow ? 300 : 690) + (j % 2) * 3, 20 + j]));
      else { const x = (v.narrow ? 20 : 30) + ((i * 37) % (v.narrow ? 320 : 480)), y = v.narrow ? 24 + ((i * 13) % 26) : 20 + ((i * 13) % 34); d = poly([[x, y], [x + 8, y], [x + 8, y + 6], [x, y + 6]]); }
      return { id: sp.id, d, cls: on ? 'eng-staple' : 'eng-staple-free', on };
    });
    out.push(flat('staples', stp.filter((q) => !(st.missing && all.find((s) => s.id === q.id)!.region)).map(({ id, d, cls }) => ({ id, d, cls })), { card: 'staples' }));
    if (st.phase === 'afm' && shape === 'disk') {
      const px = smileyPixels().map((q, i) => { const [x, y] = P(q.r, q.c); return { id: `p${i}`, d: poly([[x - 4, y - 4], [x + 4, y - 4], [x + 4, y + 4], [x - 4, y + 4]], true), cls: 'eng-pixel' }; });
      out.push(flat('pixels', px, { card: 'pixels' }));
    }
    if (st.phase === 'hole') { const a = P(8, 15); out.push({ key: 'hole-l', kind: 'chip', x: a[0] - 50, y: a[1] + 40 > (v.narrow ? 400 : 390) ? a[1] - 60 : a[1] + 40, w: 100, h: 24, label: t(bi('дыра', 'hole')), state: 'err', card: 'hole', props: { fam: 'neutral' } }); }
    const bx = v.narrow ? 20 : 560, by = v.narrow ? 330 : 120;
    const nb = all.filter((sp) => sp.bindT >= st.temp && !(st.missing && sp.region)).length;
    out.push({ key: 'c-temp', kind: 'counter', x: bx, y: by, w: 150, h: 40, label: t(bi('температура', 'temperature')), card: 'temp', props: { n: st.temp, suffix: ' °C' } });
    out.push({ key: 'c-bound', kind: 'counter', x: v.narrow ? 190 : bx, y: v.narrow ? by : by + 60, w: 150, h: 40, label: t(bi('скрепок на месте', 'staples in place')), card: 'bound', props: { n: nb, suffix: ` / ${all.length}` } });
    out.push({ key: 'size', kind: 'text', x: v.narrow ? 20 : bx, y: v.narrow ? by + 56 : by + 130, w: 200, h: 16, label: t(bi('поперечник около 100 нм', 'about 100 nm across')), card: 'shape', props: { size: 'small' } });
    return out;
  },
  done: bi('Просмотр завершён. Включите поломку и посмотрите, что станет с формой, если забыть скрепки одного участка.', 'Walkthrough complete. Turn the break on and see what happens to the shape when the staples of one region are left out.'),
};

export const dnaExplainer = engRegister(dnaScene, ['origami.dna-origami']);
