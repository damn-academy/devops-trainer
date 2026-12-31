// The fan: a half circle is cut from a 2 : 1 rectangle, it is creased into eight equal wedges that radiate from the
// middle of the bottom edge, the wedges are collapsed into an accordion that
// pleats towards that point, and the point is pinched while the pleats are
// spread into a fan. Traditional (Gilad database, "Fan").
//
// The rays leave the hub H = (0.5, 0) at k · 22.5°, k = 1..7, and end on the
// round top, radius 0.5 about the hub (eight straight cuts make the top).
// Odd rays are valleys and even rays mountains seen from the white side; the
// wedge between the bottom edge and the first ray stays in place. A hub on the
// edge of the paper has no flat-foldability condition, so the pleats also open
// rigidly: the 3D ending opens every pleat partway and stands the fan upright.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { collapse, cut, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

/** Where ray k (k · 22.5° from the bottom edge, about the hub) meets the round top edge. */
const END: [number, number][] = Array.from({ length: 9 }, (_, k) => [0.5 + 0.5 * Math.cos((k * Math.PI) / 8), 0.5 * Math.sin((k * Math.PI) / 8)] as [number, number]);
/** The round top: eight straight cuts between the ends of the rays leave a half-polygon of radius 0.5 about the hub. */
const roundTop = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => cut({ line: L.through(P.paper(END[k][0], END[k][1]), P.paper(END[k + 1][0], END[k + 1][1])), keep: P.paper(0.5, 0.1) }));
const ray = (k: number) => L.through(P.paper(0.5, 0), P.paper(END[k][0], END[k][1]));
const pre = (k: number) => foldUnfold({ line: ray(k), moving: P.corner(k <= 4 ? 'br' : 'bl') });
const accordion = collapse({
  cp: { creases: [1, 2, 3, 4, 5, 6, 7].map((k) => ({ a: [0.5, 0] as [number, number], b: END[k], assign: (k % 2 ? 'V' : 'M') as 'V' | 'M' })) },
  fixed: P.paper(0.95, 0.05),
});

export const fan: ModelDef = {
  id: 'origami.model.fan',
  title: bi('Веер', 'Fan'),
  blurb: bi('Полукруг складывают гармошкой из восьми клиньев, которые расходятся от середины нижнего края, а потом зажимают этот край пальцами и раскрывают складки веером.', 'A half circle is pleated into eight wedges that radiate from the middle of its bottom edge; that point is pinched and the pleats are spread into a fan.'),
  origin: traditional('Традиционная модель без известного автора.', 'A traditional model with no known author.', []),
  catalog: { category: 'traditional', tags: ['fan', 'accordion', 'summer', 'useful'], occasions: ['children', 'party'], sheets: 1, techniques: ['origami.precrease', 'origami.pleat', 'origami.valley', 'origami.shaping'] },
  paper: { shape: 'rect', ratio: 2, sizeCm: [30, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'printer'], cuts: true },
  difficulty: 1,
  minutes: 12,
  steps: [
    st(
      roundTop,
      ['Положите прямоугольник длинной стороной к себе, цветной стороной вниз. Вырежьте из него полукруг, центр которого лежит в середине нижнего края: срежьте ножницами оба верхних угла несколькими короткими прямыми резами.', 'Lay the rectangle with a long side towards you, coloured side down. Cut a half circle out of it, centred on the middle of the bottom edge: trim both top corners with a few short straight cuts.'],
      ['Остался полукруг, у которого нижний край прямой, а верх закруглён.', 'A half circle is left: the bottom edge is straight and the top is rounded.'],
    ),
    st(
      pre(4),
      ['Сложите полукруг пополам слева направо и разверните.', 'Fold the half circle in half from left to right and unfold it.'],
      ['Вертикальная складка делит лист пополам, а её нижний конец, середина нижнего края, станет ручкой веера.', 'A vertical crease halves the sheet, and its lower end, the middle of the bottom edge, will become the handle of the fan.'],
    ),
    st(
      [pre(2), pre(6)],
      ['Поднимите правую половину нижнего края на среднюю складку, не сдвигая середину края, и разверните. Так же сложите и разверните левую половину.', 'Fold the right half of the bottom edge up onto the middle crease, keeping the middle of the edge in place, and unfold. Fold and unfold the left half in the same way.'],
      ['Из середины нижнего края расходятся три складки, и они делят полукруг на четыре равных клина.', 'Three creases radiate from the middle of the bottom edge and divide the half circle into four equal wedges.'],
    ),
    st(
      [pre(1), pre(3), pre(5), pre(7)],
      ['Разделите каждый клин пополам: кладите одну его сторону на другую, всегда сгибая лист через середину нижнего края, и разворачивайте.', 'Halve each wedge: lay one of its sides on the other, always folding through the middle of the bottom edge, and unfold.'],
      ['Семь складок расходятся лучами из одной точки и делят полукруг на восемь одинаковых клиньев.', 'Seven creases radiate from one point and divide the half circle into eight equal wedges.'],
    ),
    st(
      [accordion, rotate({ deg: 78.75 })],
      ['Сложите лист гармошкой по лучам, чтобы долины и горы чередовались, и крепко сожмите пальцами нижнюю точку, где сходятся все складки.', 'Fold the sheet into an accordion along the rays so that valleys and mountains alternate, and pinch the bottom point where all the creases meet.'],
      ['Получился узкий клин: все складки сходятся внизу в одну точку, а сверху лежит закруглённый край. Держа точку, разведите складки, и они раскроются веером.', 'You have a narrow wedge: all the creases meet in one point at the bottom, and the rounded edge lies at the top. Holding the point, spread the pleats, and they open into a fan.'],
    ),
  ],
  final: { shaping: [{ kind: 'open', angle: 110 }, { kind: 'stand', up: { from: P.paper(0.5, 0), to: P.paper(0.5, 0.4) } }], view: { yaw: 259, pitch: 70 } },
  expect: {
    flat: { silhouette: [[0.7951, -0.1682], [0.8926, 0.3222], [0.6975, 0.3222]], tol: 0.01 },
  },
};
