// csintro.pixels — «Пиксельная лупа» (plan, module 3, lessons 3.3 and 3.5).
// Our own drawing of a Bregenz tram, 32 × 32 pixels, built in code from
// rectangles of a small palette. The loupe enlarges the picture down to single
// pixels; the chosen pixel shows its three bytes R, G, B as lamps. The knob
// «bits per channel» keeps only the top bits of every byte, so the picture
// posterises and the caption recomputes the size without compression. In
// lesson 3.5 the same picture shows the runs of equal pixels of one row, on
// the tram and on a picture of noise.

import { bi, fmt, pluralRu, t } from '../../../../core/i18n';
import '../../../deep/explainers/explainers.css';
import { el, rect, text, type Frame, type Params, type Scene } from '../../../deep/explainers/kit';

export type RGB = [number, number, number];

const PAL: Record<string, RGB> = {
  s: [135, 196, 235], w: [244, 246, 250], p: [70, 70, 78], c: [226, 216, 196], r: [196, 40, 44],
  g: [52, 84, 130], k: [32, 32, 36], y: [240, 196, 40], o: [128, 128, 132], G: [86, 158, 66],
};

export const SIZE = 32;

function tramGrid(): string[][] {
  const g: string[][] = Array.from({ length: SIZE }, () => Array(SIZE).fill('s'));
  const fill = (r0: number, r1: number, c0: number, c1: number, ch: string) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r][c] = ch; };
  fill(4, 5, 21, 27, 'w'); fill(3, 3, 23, 25, 'w');
  fill(2, 2, 0, 31, 'p');
  for (let k = 0; k < 4; k++) { g[3 + k][14 + k] = 'p'; g[3 + k][19 - k] = 'p'; }
  fill(7, 8, 4, 27, 'c');
  fill(9, 21, 3, 28, 'r');
  for (const c0 of [5, 10, 19, 24]) fill(11, 15, c0, c0 + 3, 'g');
  fill(11, 21, 15, 16, 'k');
  fill(17, 18, 3, 28, 'y');
  g[19][28] = 'w'; g[19][3] = 'w';
  fill(22, 24, 6, 9, 'k'); fill(22, 24, 22, 25, 'k');
  fill(25, 25, 0, 31, 'o');
  fill(26, 31, 0, 31, 'G');
  fill(27, 27, 0, 31, 'o');
  return g;
}

const TRAM: RGB[][] = tramGrid().map((row) => row.map((ch) => PAL[ch]));

/** Seeded noise: every pixel its own colour. */
function noise(): RGB[][] {
  let s = 20261231;
  const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s >>> 24; };
  return Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => [r(), r(), r()] as RGB));
}
const NOISE = noise();

/** Keep the top `bits` bits of a byte and spread the levels back over 0–255. */
export function posterize(v: number, bits: number): number {
  if (bits >= 8) return v;
  const levels = (1 << bits) - 1;
  return Math.round((Math.round((v * levels) / 255) * 255) / levels);
}

export function picture(p: Params): RGB[][] {
  const src = p.picture === 'noise' ? NOISE : TRAM;
  const b = Number(p.bits ?? 8);
  return src.map((row) => row.map((c) => c.map((v) => posterize(v, b)) as RGB));
}

/** Runs of equal pixels in one row: [colour, length]. */
export function runs(row: RGB[]): [RGB, number][] {
  const out: [RGB, number][] = [];
  for (const c of row) {
    const last = out[out.length - 1];
    if (last && last[0].every((v, i) => v === c[i])) last[1]++;
    else out.push([c, 1]);
  }
  return out;
}

/** Bytes of the picture without compression. */
export const rawBytes = (bits: number) => (SIZE * SIZE * 3 * bits) / 8;

export interface PS {
  img: RGB[][];
  stage: 'whole' | 'zoom' | 'pixel' | 'size' | 'runs';
}

const css = ([r, g, b]: RGB) => `rgb(${r},${g},${b})`;
const h2 = (v: number) => v.toString(16).toUpperCase().padStart(2, '0');

export function pixelsRun(p: Params): Frame<PS>[] {
  const img = picture(p);
  const x = Number(p.x ?? 6), y = Number(p.y ?? 13);
  const bits = Number(p.bits ?? 8);
  const [R, G, B] = img[y][x];
  const frames: Frame<PS>[] = [
    { id: 'whole', focus: 'image', caption: p.picture === 'noise'
      ? bi('Вместо трамвая на картинке шум: у каждой из 1024 точек свой случайный цвет. Издали шум выглядит серой рябью, но устроена картинка так же, как любая другая: 32 строки по 32 точки.', 'Instead of the tram the picture shows noise: each of the 1024 dots has its own random colour. From afar the noise looks like a grey ripple, but the picture is built like any other: 32 rows of 32 dots.')
      : bi('Издали на картинке виден трамвай Брегенца под проводом. Но картинка состоит из квадратных точек, и каждая точка закрашена одним цветом: 32 строки по 32 точки, всего 1024.', 'From afar the picture shows a Bregenz tram under its wire. But the picture is made of square dots of one colour each: 32 rows of 32 dots, 1024 in all.'), state: { img, stage: 'whole' } },
    { id: 'zoom', focus: 'image', caption: fmt(bi('Под лупой видно, что каждая точка оказывается пикселем, то есть квадратом одного цвета без переходов внутри. Рамкой отмечен пиксель в столбце {x} и строке {y} (столбцы и строки считаются с нуля).', 'Under the loupe each dot turns out to be a pixel, a square of one colour with no shading inside. The frame marks the pixel in column {x} and row {y} (counting from zero).'), { x, y }), state: { img, stage: 'zoom' } },
    { id: 'pixel', focus: 'rgb', caption: fmt(bi('Цвет этого пикселя записан тремя числами: яркость красного {r}, зелёного {g} и синего {b}. Каждое число занимает байт, восемь ламп, поэтому у каждого канала 256 ступеней яркости.', 'The colour of this pixel is written as three numbers: red brightness {r}, green {g} and blue {b}. Each number takes a byte, eight lamps, so every channel has 256 steps of brightness.'), { r: R, g: G, b: B }), state: { img, stage: 'pixel' } },
  ];
  const size = rawBytes(bits);
  frames.push({
    id: 'size', focus: 'size', state: { img, stage: 'size' },
    caption: bits === 8
      ? fmt(bi('Без сжатия картинка занимает 32 × 32 пикселя × 3 байта = {s} {sw}. Фотография с телефона в 4000 × 3000 пикселей заняла бы так же 36 миллионов байтов.', 'Without compression the picture takes 32 × 32 pixels × 3 bytes = {s} bytes. A phone photo of 4000 × 3000 pixels would likewise take 36 million bytes.'), { s: size, sw: pluralRu(size, ['байт', 'байта', 'байтов']) })
      : fmt(bi('Когда на канал отводится {b} {bw}, от каждого байта остаются только старшие биты, {b} из восьми. У канала теперь {l} {lw} яркости вместо 256, и плавные переходы превратились в пятна. Зато картинка занимает 32 × 32 × 3 × {b} / 8 = {s} {sw}.', 'With {b} {bwe} per channel, only the top {b} of the eight bits of each byte are left: the channel has {l} steps of brightness instead of 256, and smooth transitions turn into patches. In exchange the picture takes 32 × 32 × 3 × {b} / 8 = {s} bytes.'), { b: bits, bw: pluralRu(bits, ['бит', 'бита', 'бит']), bwe: bits === 1 ? 'bit' : 'bits', l: 1 << bits, lw: pluralRu(1 << bits, ['ступень', 'ступени', 'ступеней']), s: size, sw: pluralRu(size, ['байт', 'байта', 'байтов']) }),
  });
  if (p.rle) {
    const rs = runs(img[y]);
    frames.push({
      id: 'runs', focus: 'runs', state: { img, stage: 'runs' },
      caption: rs.length <= 8
        ? fmt(bi('Строка {y} состоит из {n} {rw} одинаковых пикселей. Вместо 32 цветов можно записать {n} {pw} «сколько раз — какой цвет», и запись станет короче.', 'Row {y} consists of {n} {rwe} of equal pixels. Instead of 32 colours one can write {n} {pwe} “how many times, which colour”, and the record gets shorter.'), { y, n: rs.length, rw: pluralRu(rs.length, ['серии', 'серий', 'серий']), pw: pluralRu(rs.length, ['пару', 'пары', 'пар']), rwe: rs.length === 1 ? 'run' : 'runs', pwe: rs.length === 1 ? 'pair' : 'pairs' })
        : fmt(bi('В строке {y} целых {n} {rw}, потому что почти каждый пиксель отличается от соседа. Пар «сколько раз — какой цвет» выходит почти столько же, сколько пикселей, а каждая пара длиннее одного цвета, поэтому такая запись получается длиннее исходной.', 'Row {y} has {n} runs: almost every pixel differs from its neighbour. There are almost as many pairs “how many times, which colour” as pixels, and each pair is longer than one colour, so the record comes out longer than the original.'), { y, n: rs.length, rw: pluralRu(rs.length, ['серия', 'серии', 'серий']) }),
    });
  }
  return frames.map((f) => ({ ...f, state: { ...f.state, stage: (f.id as PS['stage']) } }));
}

const lampsRow = (g: SVGGElement, x: number, y: number, v: number, w: number) => {
  for (let q = 0; q < 8; q++) g.append(rect(x + q * (w + 3), y, w, w, (v >> (7 - q)) & 1 ? 'box-warn' : 'box', 2));
};

export const pixelsScene: Scene<PS> = {
  id: 'csintro.pixels',
  title: bi('Пиксельная лупа', 'The pixel loupe'),
  summary: bi(
    'Рисунок трамвая из 32 × 32 пикселей. Лупа увеличивает его до отдельных пикселей, выбранный пиксель показывает свои три байта яркости, а ручка «Битов на канал» отрезает младшие биты каждого байта и пересчитывает размер картинки.',
    'A drawing of a tram made of 32 × 32 pixels. The loupe enlarges it down to single pixels, the chosen pixel shows its three brightness bytes, and the knob “Bits per channel” cuts off the low bits of each byte and recomputes the size of the picture.'),
  legend: [
    { cls: 'sw-warn', text: bi('горящая лампа означает бит 1', 'a lit lamp is the bit 1') },
    { cls: 'sw-err', text: bi('рамка выбранного пикселя', 'the frame of the chosen pixel') },
  ],
  knobs: [
    { id: 'picture', label: bi('Картинка', 'Picture'), kind: 'choice', default: 'tram', options: [{ id: 'tram', label: bi('трамвай', 'tram') }, { id: 'noise', label: bi('шум', 'noise') }] },
    { id: 'zoom', label: bi('Увеличение лупы', 'Loupe magnification'), kind: 'range', default: 1, min: 1, max: 4, step: 1, format: (v) => `×${2 ** (v - 1)}` },
    { id: 'x', label: bi('Столбец пикселя', 'Pixel column'), kind: 'range', default: 6, min: 0, max: 31, step: 1, group: bi('Выбранный пиксель', 'Chosen pixel') },
    { id: 'y', label: bi('Строка пикселя', 'Pixel row'), kind: 'range', default: 13, min: 0, max: 31, step: 1, group: bi('Выбранный пиксель', 'Chosen pixel') },
    { id: 'bits', label: bi('Битов на канал (сколько старших битов байта оставить)', 'Bits per channel (how many top bits of each byte to keep)'), kind: 'range', default: 8, min: 1, max: 8, step: 1 },
    { id: 'rle', label: bi('Показать серии одинаковых пикселей в строке', 'Show the runs of equal pixels in the row'), kind: 'toggle', default: false },
  ],
  asks: [
    {
      id: 'bits',
      prompt: bi('Оставим на канал 4 бита вместо 8. Во сколько раз уменьшится размер картинки без сжатия?', 'Keep 4 bits per channel instead of 8. How many times smaller does the uncompressed picture get?'),
      options: [{ id: '2', text: bi('Вдвое', 'Twice') }, { id: '16', text: bi('В 16 раз', '16 times') }, { id: '4', text: bi('Вчетверо', 'Four times') }],
      trigger: (c) => c.kind === 'param' && c.id === 'bits' && Number(c.value) === 4,
      resolve: (_f, p) => String(rawBytes(8) / rawBytes(Number(p.bits))),
      why: bi('Размер пропорционален числу битов, поэтому 4 бита вместо 8 дают вдвое меньший размер. А вот ступеней яркости становится в 16 раз меньше, 16 вместо 256.', 'The size is proportional to the number of bits: 4 bits instead of 8 is half. The steps of brightness, though, become 16 times fewer: 16 instead of 256.'),
    },
  ],
  cards: {
    image: { title: bi('Картинка', 'The picture'), what: bi('Растровая картинка устроена как прямоугольная сетка пикселей. У этой картинки 32 столбца и 32 строки. Рисунок сделан для курса и нарисован в коде самой модели.', 'A raster picture is a rectangular grid of pixels. This one has 32 columns and 32 rows. The drawing was made for the course, in the code of the model itself.'), who: bi('Ручка «Увеличение лупы» приближает картинку к выбранному пикселю.', 'The knob “Loupe magnification” zooms in on the chosen pixel.'), whoLabel: bi('Как рассмотреть', 'How to look closer') },
    pixel: { title: bi('Выбранный пиксель', 'The chosen pixel'), what: bi('Пиксель занимает одну клетку сетки, и внутри клетки цвет не меняется: всё, что мы видим как контуры и переходы, складывается из таких клеток.', 'A pixel takes one cell of the grid, and its colour does not change inside the cell: everything we see as outlines and transitions is made of such cells.'), who: bi('Пиксель выбирают ручками «Столбец пикселя» и «Строка пикселя».', 'The pixel is chosen with the knobs “Pixel column” and “Pixel row”.'), whoLabel: bi('Как выбрать', 'How to choose it') },
    rgb: { title: bi('Три байта цвета', 'The three colour bytes'), what: bi('Три байта хранят яркость красного, зелёного и синего цвета от 0 до 255. Экран светит в каждой точке тремя крошечными огоньками этих цветов, и глаз складывает их в один цвет: числа 255, 255, 255 дают белый цвет, а 0, 0, 0 дают чёрный.', 'Three bytes hold the brightness of red, green and blue from 0 to 255. The screen lights three tiny lights of these colours at every point, and the eye adds them into one colour: 255, 255, 255 gives white, and 0, 0, 0 gives black.'), who: bi('Байты цвета записаны в файле подряд, по три байта на пиксель.', 'They are stored in the file one after another, three bytes per pixel.'), whoLabel: bi('Где хранятся', 'Where they are kept') },
    size: { title: bi('Размер без сжатия', 'Size without compression'), what: bi('Размер считают по формуле: ширина × высота × число каналов × биты на канал / 8. Так считается размер любой несжатой картинки.', 'The size is computed by the formula width × height × number of channels × bits per channel / 8. This is how the size of any uncompressed picture is computed.'), who: bi('Размер меняется вместе с ручкой «Битов на канал».', 'The size changes with the knob “Bits per channel”.'), whoLabel: bi('От чего зависит', 'What it depends on') },
    runs: { title: bi('Серии строки', 'The runs of the row'), what: bi('Серией называют подряд идущие пиксели одного цвета. Чем длиннее серии, тем короче запись «сколько раз — какой цвет».', 'A run is a sequence of consecutive pixels of one colour. The longer the runs, the shorter the record “how many times, which colour”.'), who: bi('Серии включаются переключателем «Показать серии одинаковых пикселей в строке».', 'The runs are turned on with the switch “Show the runs of equal pixels in the row”.'), whoLabel: bi('Как увидеть', 'How to see them') },
  },
  size: (n) => (n ? { w: 380, h: 560 } : { w: 860, h: 380 }),
  run: (p) => pixelsRun(p),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const zoom = f.id === 'whole' ? 1 : Math.max(1, Number(v.p.zoom ?? 1));
    const x = Number(v.p.x ?? 6), y = Number(v.p.y ?? 13);
    const span = SIZE / 2 ** (zoom - 1);
    const x0 = Math.max(0, Math.min(SIZE - span, x - Math.floor(span / 2)));
    const y0 = Math.max(0, Math.min(SIZE - span, y - Math.floor(span / 2)));
    const box = 320, ox = 20, oy = 20, cell = box / span;
    const img = el('image', pixelsScene, '');
    for (let r = y0; r < y0 + span; r++) for (let c = x0; c < x0 + span; c++) {
      const sq = rect(ox + (c - x0) * cell, oy + (r - y0) * cell, cell + 0.4, cell + 0.4, '', 0);
      sq.setAttribute('style', `fill:${css(st.img[r][c])}`);
      img.append(sq);
    }
    if (cell >= 20) for (let k = 0; k <= span; k++) {
      const a = rect(ox + k * cell, oy, 0.6, box, 'box', 0), b = rect(ox, oy + k * cell, box, 0.6, 'box', 0);
      img.append(a, b);
    }
    g.append(img);
    if (f.id !== 'whole') g.append(el('pixel', pixelsScene, '', rect(ox + (x - x0) * cell - 1, oy + (y - y0) * cell - 1, cell + 2, cell + 2, 'box-err', 1)));
    const [R, G, B] = st.img[y][x];
    const ix = n ? 20 : 380, iy = n ? 356 : 30;
    if (st.stage !== 'whole' && st.stage !== 'zoom') {
      const sw = rect(ix, iy, 40, 40, '', 4);
      sw.setAttribute('style', `fill:${css([R, G, B])};stroke:var(--line-2)`);
      const info = el('rgb', pixelsScene, '', sw, text(ix + 52, iy + 24, t(fmt(bi('пиксель ({x}, {y})', 'pixel ({x}, {y})'), { x, y })), 'dx-small dx-muted'));
      ([['R', R], ['G', G], ['B', B]] as [string, number][]).forEach(([name, val], k) => {
        const yy = iy + 58 + k * 30;
        info.append(text(ix, yy + 12, name, 'dx-mono'));
        lampsRow(info, ix + 22, yy, val, n ? 14 : 16);
        info.append(text(ix + 22 + 8 * (n ? 17 : 19) + 8, yy + 12, `${val} = ${h2(val)}`, 'dx-mono dx-small'));
      });
      g.append(info);
    }
    if (st.stage === 'size' || st.stage === 'runs') {
      const b = Number(v.p.bits ?? 8);
      g.append(el('size', pixelsScene, '', text(ix, iy + 168, t(fmt(bi('размер без сжатия: {s} {sw}', 'size without compression: {s} bytes'), { s: rawBytes(b), sw: pluralRu(rawBytes(b), ['байт', 'байта', 'байтов']) })), 'dx-small')));
    }
    if (st.stage === 'runs') {
      const rs = runs(st.img[y]);
      const grp = el('runs', pixelsScene, '', text(ix, iy + 194, t(fmt(bi('строка {y}: {n} {rw}', 'row {y}: {n} runs'), { y, n: rs.length, rw: pluralRu(rs.length, ['серия', 'серии', 'серий']) })), 'dx-small'));
      let cx = ix;
      const scale = (n ? 340 : 460) / SIZE;
      for (const [c, len] of rs) {
        const sq = rect(cx, iy + 204, len * scale, 22, '', 0);
        sq.setAttribute('style', `fill:${css(c)};stroke:var(--ink-2);stroke-width:0.6`);
        grp.append(sq);
        if (len * scale > 14) grp.append(text(cx + (len * scale) / 2, iy + 240, String(len), 'dx-mono dx-small', 0, 'middle'));
        cx += len * scale;
      }
      g.append(grp);
    }
  },
  delta(_prev, next, c) {
    if (c.kind !== 'param') return null;
    if (c.id === 'bits') return fmt(bi('Теперь у каждого канала {l} {lw} яркости, а картинка занимает {s} {sw} без сжатия.', 'Now each channel has {l} steps of brightness, and the picture takes {s} bytes without compression.'), { l: 1 << Number(c.value), lw: pluralRu(1 << Number(c.value), ['ступень', 'ступени', 'ступеней']), s: rawBytes(Number(c.value)), sw: pluralRu(rawBytes(Number(c.value)), ['байт', 'байта', 'байтов']) });
    if (c.id === 'x' || c.id === 'y') return bi('Рамка перешла на другой пиксель, и лампы показывают его байты.', 'The frame moved to another pixel, and the lamps show its bytes.');
    if (c.id === 'picture') return c.value === 'noise' ? bi('Теперь вместо трамвая шум: соседние пиксели почти никогда не совпадают.', 'Now there is noise instead of the tram: neighbouring pixels almost never match.') : bi('На картинку вернулся трамвай: небо и трава состоят из длинных полос одного цвета.', 'The tram is back: the sky and the grass have long stretches of one colour.');
    void next;
    return null;
  },
  jump: (c, frames) => (c.kind === 'param' && (c.id === 'bits') ? frames.findIndex((f) => f.id === 'size') : c.kind === 'param' && (c.id === 'x' || c.id === 'y') ? frames.findIndex((f) => f.id === 'pixel') : c.kind === 'param' && (c.id === 'rle' || c.id === 'picture') && frames.some((f) => f.id === 'runs') ? frames.length - 1 : undefined),
  done: bi('Уменьшите число битов на канал до 2 и посмотрите на небо и рельсы, а потом выберите пиксель окна и сравните его байты при 8 и при 2 битах.', 'Bring the bits per channel down to 2 and look at the sky and the rails, then choose a pixel of a window and compare its bytes at 8 and at 2 bits.'),
};
