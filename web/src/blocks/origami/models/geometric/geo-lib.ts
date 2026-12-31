// Precrease builders of the geometric models of package P8: the triangular
// lattices of the Yoshimura and Kresling patterns, the angle bisections of
// the fan, the diameters of the umbrella, the rays of a single flat vertex,
// the concentric rings of the pleated hyperbolic paraboloids and the scored
// curves of module 11. Each builder records its lines in the RefBook, so the
// collapse that follows can name its points by crease intersections.

import { bi } from '../../../../core/i18n';
import { O3 } from '../../../../engine/fold/axioms';
import { foldUnfold } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { markSegment, precreaseLine, precreaseSegment, scoreArc, type Mv, type RefBook, type Step } from '../tessellations/cp-lib';

type Xy = readonly [number, number];

/** The Yoshimura lattice on a sheet of width 1 and height √3/2: horizontals every quarter of the height, lines at ±60° every quarter of the width. */
export function yoshimuraPrecrease(book: RefBook): Step[] {
  const H = Math.sqrt(3) / 2;
  const hs = [1, 2, 3].map((k) => precreaseLine(book, `h${k}`, [0, (k * H) / 4], [1, (k * H) / 4]));
  const slants = [];
  for (let i = -4; i <= 8; i++) {
    const p: Xy = [i / 4, 0];
    const up: Xy = [i / 4 + 0.5, H];
    const down: Xy = [i / 4 - 0.5, H];
    if (book.crosses(p, up)) slants.push(precreaseLine(book, `p${i}`, p, up, 'mountain'));
    if (book.crosses(p, down)) slants.push(precreaseLine(book, `q${i}`, p, down, 'mountain'));
  }
  return [
    {
      do: hs,
      say: bi(
        'Наметьте три горизонтальных сгиба долиной, которые разделят лист на четыре равные полосы: сначала согните лист пополам, потом каждую половину ещё раз пополам.',
        'Divide the sheet with three horizontal valley creases into four equal strips: first in half, then each half in half.',
      ),
      check: bi('Лист разделён на четыре одинаковые горизонтальные полосы.', 'The sheet is divided into four equal horizontal strips.'),
    } as Step,
    {
      do: slants,
      say: bi(
        'Наметьте горой наклонные сгибы под углом 60° к нижнему краю, в обе стороны, через точки, которые делят нижний край на четыре части. Каждый наклонный сгиб проходит через точки, где горизонтальные сгибы пересекают соседние наклонные, так что лист покрывается равносторонними треугольниками.',
        'Fold the slanted mountain creases at 60° to the bottom edge, both ways, through the points that divide the bottom edge into four. Each slanted crease runs through the crossings of the horizontals with its neighbours, so the sheet is covered with equilateral triangles.',
      ),
      check: bi('Весь лист покрыт одинаковыми равносторонними треугольниками, и в каждом ряду они стоят попеременно вершиной вверх и вниз.', 'The whole sheet is covered with equal equilateral triangles that alternate point up and point down in each row.'),
    } as Step,
  ];
}

/** The Kresling lattice on a 2 : 1 strip: horizontals at thirds of the height and two families of slanted lines. */
export function kreslingPrecrease(book: RefBook): Step[] {
  const hs = [1, 2].map((k) => precreaseLine(book, `h${k}`, [0, k / 6], [1, k / 6], 'mountain'));
  const longs = [];
  const shorts = [];
  for (let i = -12; i <= 12; i++) {
    const p: Xy = [i / 6, 0];
    const a: Xy = [i / 6 + 0.25, 1 / 6];
    const b: Xy = [i / 6 + 1 / 12, 1 / 6];
    if (book.crosses(p, a)) longs.push(precreaseLine(book, `a${i}`, p, a));
    if (book.crosses(p, b)) shorts.push(precreaseLine(book, `b${i}`, p, b, 'mountain'));
  }
  return [
    {
      do: hs,
      say: bi(
        'Наметьте два горизонтальных сгиба горой, которые разделят полосу на три равных яруса будущей башни.',
        'Divide the strip with two horizontal mountain creases into three equal storeys of the future tower.',
      ),
      check: bi('Полоса разделена на три одинаковых яруса.', 'The strip is divided into three equal storeys.'),
    } as Step,
    {
      do: longs,
      say: bi(
        'Наметьте долиной длинные наклонные сгибы: каждый поднимается на один ярус и при этом сдвигается вправо на полторы шестых ширины полосы. Отметьте шестые части на нижнем краю и ведите сгибы через эти отметки.',
        'Fold the long slanted valley creases: each rises one storey while moving right by one and a half sixths of the width. Mark the sixths on the bottom edge and run the creases through them.',
      ),
      check: bi('Длинные наклонные сгибы параллельны друг другу и проходят через отметки шестых частей.', 'The long slanted creases are parallel and pass through the sixth marks.'),
    } as Step,
    {
      do: shorts,
      say: bi(
        'Наметьте горой короткие наклонные сгибы: каждый поднимается на один ярус и сдвигается вправо на половину шестой части. Вместе с длинными сгибами они делят каждый ярус на одинаковые косые треугольники.',
        'Fold the short slanted mountain creases: each rises one storey while moving right by half a sixth. Together with the long ones they divide each storey into equal slanted triangles.',
      ),
      check: bi('Каждый ярус разделён на одинаковые косые треугольники, и в соседних ярусах узор сдвинут.', 'Every storey is divided into equal slanted triangles, and the pattern shifts from storey to storey.'),
    } as Step,
  ];
}

/** Seven rays from the bottom-left corner at multiples of 90°/8, each built by bisecting an angle (O3). */
export function fanPrecrease(book: RefBook): Step[] {
  const ray = (k: number): Xy => [Math.cos((k * Math.PI) / 16), Math.sin((k * Math.PI) / 16)];
  const tagOf = (k: number) => (k === 0 ? null : k === 8 ? null : `r${k}`);
  const lineOf = (k: number) => (k === 0 ? L.edge('bottom' as never) : k === 8 ? L.edge('left' as never) : L.crease(tagOf(k) as string));
  const op = (k: number, a: number, b: number) => {
    const o = foldUnfold({ line: O3(lineOf(a), lineOf(b), 0), moving: P.now(0.9 * ray(k + 1)[0], 0.9 * ray(k + 1)[1]), as: k % 2 ? 'valley' : 'mountain', name: `r${k}` } as never);
    book.note(`r${k}`, [0, 0], ray(k));
    return o;
  };
  const diag = foldUnfold({ line: L.through(P.corner('bl' as never), P.corner('tr' as never)), moving: P.corner('br' as never), as: 'mountain', name: 'r4' } as never);
  book.note('r4', [0, 0], [1, 1]);
  return [
    {
      do: [diag],
      say: bi('Сложите лист по диагонали из левого нижнего угла в правый верхний и разверните.', 'Fold the sheet along the diagonal from the bottom-left corner to the top-right one and unfold.'),
      check: bi('Диагональ делит прямой угол в левом нижнем углу пополам.', 'The diagonal halves the right angle at the bottom-left corner.'),
    } as Step,
    {
      do: [op(2, 0, 4), op(6, 4, 8)],
      say: bi(
        'Разделите пополам каждую из двух половин угла: подведите нижний край к диагонали, сложите и разверните, затем подведите левый край к диагонали.',
        'Halve each of the two halves of the angle: bring the bottom edge to the diagonal, fold and unfold, then bring the left edge to the diagonal.',
      ),
      check: bi('Три линии сгиба делят угол на четыре равные части по 22,5°.', 'Three creases divide the angle into four equal parts of 22.5°.'),
    } as Step,
    {
      do: [op(1, 0, 2), op(3, 2, 4), op(5, 4, 6), op(7, 6, 8)],
      say: bi(
        'Ещё раз разделите пополам каждую из четырёх частей, подводя соседние линии сгиба друг к другу. Все сгибы сходятся в левом нижнем углу.',
        'Halve each of the four parts once more by bringing neighbouring creases together. All the creases meet at the bottom-left corner.',
      ),
      check: bi('Семь линий сгиба делят прямой угол на восемь равных частей, и все они выходят из одного угла.', 'Seven creases divide the right angle into eight equal parts, all leaving from one corner.'),
    } as Step,
  ];
}

/** Four diameters of the 32-gon circle sheet (v0 at −95.625°) through vertices v8, v12, v16, v20 and their opposites. */
export function umbrellaPrecrease(book: RefBook): Step[] {
  const at = (k: number): Xy => {
    const a = ((-90 - 180 / 32 + (360 * k) / 32) * Math.PI) / 180;
    return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)];
  };
  const ops = [8, 12, 16, 20].map((k) => precreaseLine(book, `d${k}`, at(k), at(k + 16)));
  return [
    {
      do: ops.slice(0, 1).concat(ops.slice(2, 3)),
      say: bi('Сложите круг пополам и разверните, затем ещё раз пополам поперёк первого сгиба и разверните.', 'Fold the circle in half and unfold, then in half again across the first crease and unfold.'),
      check: bi('Две линии сгиба пересекаются в центре круга под прямым углом.', 'Two creases cross at the centre of the circle at a right angle.'),
    } as Step,
    {
      do: [ops[1], ops[3]],
      say: bi('Разделите пополам каждый из четырёх прямых углов: сложите круг так, чтобы соседние линии сгиба совпали, и разверните.', 'Halve each of the four right angles: fold the circle so that neighbouring creases meet, and unfold.'),
      check: bi('Четыре диаметра делят круг на восемь одинаковых секторов.', 'Four diameters divide the circle into eight equal sectors.'),
    } as Step,
  ];
}

/** The four rays of one vertex at angles 0°, 60°, 160°, 280° from a point. */
export function vertexPrecrease(book: RefBook, v: Xy, rays: readonly (readonly [number, number, number, number, Mv])[]): Step[] {
  void v;
  return [
    {
      do: rays.map((r, i) => markSegment(book, `ray${i}`, r)),
      say: bi(
        'Наметьте четыре сгиба, которые выходят из одной точки к краям листа: вправо, вверх под углом 60°, влево под углом 160° и вниз под углом 280°. Каждый сгиб проглаживайте только от общей точки до края.',
        'Fold and unfold four creases leaving one point for the edges: right, up at 60°, left at 160° and down at 280°. Crease each only from the common point to the edge.',
      ),
      check: bi(
        'Четыре линии сгиба выходят из одной точки, и углы между соседними линиями равны 60°, 100°, 120° и 80°, так что углы, взятые через один, в сумме дают по 180°.',
        'Four creases leave one point, and the angles between neighbours are 60°, 100°, 120° and 80°: the sums of every other angle are 180° each.',
      ),
    } as Step,
  ];
}

/**
 * Concentric rings of a pleated hyperbolic paraboloid on a regular polygon
 * sheet of circumradius R (0.5 for the polygons, √2/2 for the square): the
 * radii (valleys) and rings at k/8 of the radius, alternately mountain and
 * valley from the outside in. Returns three steps.
 */
export function ringSteps(book: RefBook, n: number, a0: number, kind: { ru: string; acc: string; en: string }, R = 0.5): Step[] {
  const c: Xy = [0.5, 0.5];
  const vtx = (k: number, r = R): Xy => {
    const a = ((a0 + (360 * k) / n) * Math.PI) / 180;
    return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
  };
  // An even polygon has its radii in pairs on full diagonals, which fold edge to edge; an odd one needs each radius on its own.
  const even = n % 2 === 0;
  const radii = even
    ? Array.from({ length: n / 2 }, (_, k) => precreaseLine(book, `rad${k}`, vtx(k), vtx(k + n / 2)))
    : Array.from({ length: n }, (_, k) => markSegment(book, `rad${k}`, [c[0], c[1], ...vtx(k), 'V'] as const));
  const ring = (k: number, mv: Mv) =>
    Array.from({ length: n }, (_, i) => {
      const r = (R * k) / 8;
      return (even ? precreaseSegment : markSegment)(book, `ring${k}-${i}`, [...vtx(i, r), ...vtx(i + 1, r), mv] as const);
    });
  const mountains = [7, 5, 3, 1].flatMap((k) => ring(k, 'M'));
  const valleys = [6, 4, 2].flatMap((k) => ring(k, 'V'));
  return [
    {
      do: radii,
      say: even
        ? bi(
            `Согните ${kind.acc} долиной пополам через каждую пару противоположных вершин и разогните. Все линии сгиба пересекутся в центре.`,
            `Fold the ${kind.en} in half through each pair of opposite corners with a valley fold and unfold. All the creases cross at the centre.`,
          )
        : bi(
        `Наметьте долиной сгибы от центра ${kind.ru} к каждой вершине: подведите сторону к соседней стороне так, чтобы сгиб прошёл через вершину и центр, и проглаживайте его только до центра.`,
        `Fold valley creases from the centre of the ${kind.en} to every corner: bring an edge onto the next edge so that the crease passes through the corner and the centre, and crease only as far as the centre.`,
      ),
      check: bi(`Из центра ${kind.ru} к каждой вершине идёт сгиб долиной.`, `A valley crease runs from the centre of the ${kind.en} to every corner.`),
    } as Step,
    {
      do: mountains,
      say: bi(
        'Разделите каждый отрезок от центра до вершины на восемь частей и наметьте горой четыре кольца через нечётные отметки, считая от центра: первую, третью, пятую и седьмую. Каждое кольцо параллельно краю листа, и сгибать его нужно только между соседними радиальными сгибами.',
        'Divide every segment from the centre to a corner into eight and fold four mountain rings through the odd marks counted from the centre: the first, third, fifth and seventh. Each ring is parallel to the edge of the sheet, and you crease it only between neighbouring radius creases.',
      ),
      check: bi('На листе четыре кольца-горы, вложенные одно в другое и параллельные краю.', 'The sheet has four mountain rings nested one in another and parallel to the edge.'),
    } as Step,
    {
      do: valleys,
      say: bi('Наметьте долиной три кольца через чётные отметки: вторую, четвёртую и шестую. Теперь горы и долины чередуются от края до центра.', 'Fold three valley rings through the even marks: the second, fourth and sixth. Mountains and valleys now alternate from the edge to the centre.'),
      check: bi('Кольца-горы и кольца-долины чередуются, и между соседними кольцами одинаковое расстояние.', 'Mountain and valley rings alternate with equal spacing between neighbours.'),
    } as Step,
  ];
}

/** Concentric scored circles or arcs about a centre, alternately mountain and valley, radii k·step. */
export function scoredRings(book: RefBook, centre: Xy, step: number, count: number, from: number, to: number): unknown[] {
  return Array.from({ length: count }, (_, i) => scoreArc(book, `arc${i + 1}`, centre, step * (i + 1), from, to, i % 2 ? 'M' : 'V'));
}
