// Concepts of module 10 «Тесселяции» (plan §6, line М10). Each is introduced
// in exactly one lesson of this module; P0 appends the list to the course's
// concepts.ts. Everyday words («сетка», «поворот») would trip the route-wide
// text scan in earlier modules, so the scan is off for them and the order is
// kept by the [[links]] and the lessons' introduces/uses.

import { bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], o: { forms?: Concept['forms']; scan?: boolean } = {}): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn,
  ...(o.forms ? { forms: o.forms } : {}),
  ...(o.scan === false ? { scan: false } : {}),
});

export const M10_CONCEPTS: Concept[] = [
  c(
    'origami.grid',
    'origami.grid',
    ['сетка', 'grid'],
    [
      'Сетка — это предварительные складки, которые делят лист на равные клетки, обычно 8, 16, 32 или 64 по каждой стороне. Её складывают делением пополам: сначала лист пополам, потом края к средней складке, потом каждую полосу снова пополам, поэтому ошибка одной складки не переходит на следующие. По линиям сетки потом складывают тесселяции.',
      'A grid is a set of precreases that divides the sheet into equal cells, usually 8, 16, 32 or 64 along each side. It is folded by halving: first the sheet in half, then the edges to the middle crease, then every strip in half again, so that the error of one crease does not pass on to the next ones. Tessellations are then folded along the grid lines.',
    ],
    { scan: false },
  ),
  c(
    'origami.twist-fold',
    'origami.twist',
    ['поворот', 'twist fold'],
    [
      'Поворот — приём, при котором многоугольник в середине листа поворачивается относительно остального листа, а вокруг него ложатся складки-ступеньки, по одной от каждой стороны. Ступеньки отходят от сторон многоугольника не под прямым углом, и именно этот наклон заставляет центр повернуться, когда лист складывают.',
      'A twist fold is a move in which a polygon in the middle of the sheet turns relative to the rest of the sheet while pleats lie round it, one from each side. The pleats leave the sides of the polygon at a slant, not at a right angle, and this slant is what makes the centre turn when the sheet is folded.',
    ],
    { scan: false, forms: { ru: ['поворота', 'повороту', 'поворотом', 'повороте', 'повороты', 'поворотов', 'поворотами', 'поворотах'], en: ['twist folds', 'twist'] } },
  ),
  c(
    'origami.square-twist',
    'origami.twist',
    ['квадратный поворот', 'square twist'],
    [
      'Квадратный поворот — поворот с квадратом в центре и четырьмя ступеньками вокруг него. В классическом варианте на сетке квадрат стоит на углу, а ступеньки отходят от его сторон под углом 45°; когда поворот складывают, квадрат поворачивается на четверть оборота относительно внешнего листа, а сам лист уменьшается: на сетке 8×8 его сторона сокращается до трёх четвертей.',
      'A square twist is a twist with a square at the centre and four pleats round it. In the classic version on a grid the square stands on a corner and the pleats leave its sides at 45°; when the twist is folded, the square turns a quarter turn relative to the outer sheet, and the sheet itself gets smaller: on an 8×8 grid its side shrinks to three quarters.',
    ],
    { forms: { ru: ['квадратного поворота', 'квадратному повороту', 'квадратным поворотом', 'квадратном повороте', 'квадратные повороты', 'квадратных поворотов'], en: ['square twists'] } },
  ),
  c(
    'origami.tessellation',
    'origami.tessellation',
    ['тесселяция', 'tessellation'],
    [
      'Тесселяция в оригами — узор из повторяющихся складок, который покрывает лист как мозаика: одинаковые повороты или вершины соединены ступеньками и повторяются по сетке. Сложенная тесселяция бывает плоской, как сетка квадратных поворотов, или объёмной, как складка Миуры.',
      'An origami tessellation is a pattern of repeating folds that covers the sheet like a mosaic: identical twists or vertices are joined by pleats and repeat along a grid. A folded tessellation can be flat, like a grid of square twists, or three-dimensional, like the Miura fold.',
    ],
    { forms: { ru: ['тесселяции', 'тесселяцию', 'тесселяцией', 'тесселяций', 'тесселяциями', 'тесселяциях'], en: ['tessellations'] } },
  ),
  c(
    'origami.miura-ori',
    'origami.miura',
    ['складка Миуры', 'Miura fold'],
    [
      'Складка Миуры — узор из одинаковых параллелограммов, придуманный японским астрофизиком Корё Миурой. Складки одного направления прямые, складки другого идут зигзагом, и поэтому весь лист складывается и раскрывается одним движением, если потянуть за противоположные края, а каждый параллелограмм при этом остаётся плоским.',
      'The Miura fold is a pattern of identical parallelograms devised by the Japanese astrophysicist Koryo Miura. The creases of one direction are straight, those of the other zigzag, and so the whole sheet folds and opens in one motion when you pull its opposite ends, while every parallelogram stays flat.',
    ],
    { forms: { ru: ['складки Миуры', 'складку Миуры', 'складкой Миуры', 'Миура-ори'], en: ['Miura-ori'] } },
  ),
  c(
    'origami.waterbomb-tessellation',
    'origami.waterbomb-tess',
    ['бомбочковая тесселяция', 'waterbomb tessellation'],
    [
      'Бомбочковая тесселяция — узор, который повторяет по сетке базовую форму «водяная бомбочка»: в каждой клетке две диагонали и горизонтальная линия, и каждая клетка складывается как маленькая бомбочка, а соседние клетки связаны общими складками. Сложенный лист сжимается сразу по длине и по ширине и становится упругим, а полоса с таким узором, свёрнутая в трубу, сжимается и пружинит.',
      'A waterbomb tessellation is a pattern that repeats the waterbomb base over a grid: every cell carries two diagonals and a horizontal line, each cell folds as a small waterbomb, and neighbouring cells are joined by shared creases. The folded sheet shrinks lengthwise and crosswise at once and becomes springy, and a strip with this pattern rolled into a tube squashes and springs back.',
    ],
    { forms: { ru: ['бомбочковой тесселяции', 'бомбочковую тесселяцию', 'бомбочковой тесселяцией'], en: ['waterbomb tessellations'] } },
  ),
  c(
    'origami.flat-vs-3d-tessellation',
    'origami.tess-3d',
    ['плоская и объёмная тесселяция', 'flat and 3D tessellation'],
    [
      'Плоская тесселяция после складывания ложится в плоскость, и её слои сцеплены так, что лист не расправить, не согнув его вне складок. Объёмная тесселяция остаётся рельефом: её грани стоят под углом друг к другу, и многие такие узоры, как складка Миуры, раскрываются обратно в плоский лист одним движением.',
      'A flat tessellation lies in a plane once folded, and its layers interlock so that the sheet cannot be spread out again without bending it away from the creases. A 3D tessellation stays a relief: its faces stand at angles to each other, and many such patterns, like the Miura fold, open back into a flat sheet in one motion.',
    ],
    { forms: { ru: ['плоская тесселяция', 'объёмная тесселяция', 'плоские тесселяции', 'объёмные тесселяции', 'плоской тесселяции', 'объёмной тесселяции'], en: ['flat tessellation', '3D tessellation'] } },
  ),
];
