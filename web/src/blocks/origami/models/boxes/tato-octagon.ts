import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// An eight-flap pinwheel tato from a regular octagon (circumradius r = 1/2,
// centre (1/2, 1/2), corners V0…V7 at 22.5° + 45°k, counter-clockwise). Fold
// k runs from corner Vk to the middle of side k + 2 (the side from V(k+2) to
// V(k+3)), the third side counted counter-clockwise from the corner, and
// carries corners V(k+1) and V(k+2) inwards. The eight lines cut out a
// central regular octagon with circumradius 1/(2√3) ≈ 0.2887 and a third of
// the sheet's area; every flap ends inside it, so the outline is clean.

const ang = (k: number) => (Math.PI / 4) * (((k % 8) + 8) % 8) + Math.PI / 8;
/** Corner k of the octagon in the paper frame (valid: the model never turns over). */
const V = (k: number) => P.now(0.5 + 0.5 * Math.cos(ang(k)), 0.5 + 0.5 * Math.sin(ang(k)));
/** Middle of side k, from corner k to corner k + 1. */
const Mid = (k: number) => P.now(0.5 + 0.25 * (Math.cos(ang(k)) + Math.cos(ang(k + 1))), 0.5 + 0.25 * (Math.sin(ang(k)) + Math.sin(ang(k + 1))));
/** A point near corner k, inside the sheet. */
const N = (k: number) => P.now(0.5 + 0.47 * Math.cos(ang(k)), 0.5 + 0.47 * Math.sin(ang(k)));
/** A point on the diameter through the middle of side k, a short pinch in from the edge. */
const Near = (k: number) => P.now(0.5 + 0.38 * (Math.cos(ang(k)) + Math.cos(ang(k + 1))) / 2 / Math.cos(Math.PI / 8), 0.5 + 0.38 * (Math.sin(ang(k)) + Math.sin(ang(k + 1))) / 2 / Math.cos(Math.PI / 8));
const blade = (k: number) => valley({ line: L.through(V(k), Mid(k + 2)), moving: N(k + 1), layers: 'all', name: `t${k}` });

export const tatoOctagon: ModelDef = {
  id: 'origami.model.tato-octagon',
  title: bi('Восьмиугольное тато', 'Octagonal tato'),
  blurb: bi(
    'Тато из восьмиугольника: восемь клапанов закручиваются вертушкой вокруг середины, и получается плоский кошелёк, похожий на цветок.',
    'A tato from an octagon: eight flaps twist like a pinwheel round the middle and make a flat purse that looks like a flower.',
  ),
  origin: {
    kind: 'course',
    note: bi('Восьмиугольный тато придуман для курса как продолжение квадратного тато: восемь клапанов запирают друг друга по кругу.', 'The octagonal tato was designed for the course as a sequel to the square tato: eight flaps lock each other in a ring.'),
    sources: ['tato-wiki', 'gilad-tato'],
  },
  designNote: bi(
    'Модель курса, восьмиугольное продолжение нашего тато из квадрата. В квадрате сгиб идёт из угла к середине противоположной стороны, а в восьмиугольнике мы перебрали варианты в симуляторе и выбрали сгиб к середине третьей по счёту стороны: только при нём восемь линий вырезают правильный восьмиугольник, а все клапаны целиком ложатся внутрь него. Центральный восьмиугольник занимает треть площади листа. Соседний вариант, к середине четвёртой стороны, даёт рваный контур, потому что клапаны выходят за край. Восьмиугольные тато в базе Гилада Аарони есть у разных авторов, но устроены иначе; модели с такой разметкой мы там не нашли.',
    'A course model, the octagonal sequel to our square tato. In the square the fold runs from a corner to the middle of the opposite side; for the octagon we tried the options in the simulator and chose the fold to the middle of the third side: only with it do the eight lines cut out a regular octagon and every flap lies wholly inside it. The central octagon takes a third of the sheet’s area. The next option, to the middle of the fourth side, gives a ragged outline because the flaps stick out past the edge. Gilad Aharoni’s database lists octagonal tato by several authors built differently; we found no model with this layout there.',
  ),
  catalog: { category: 'boxes', tags: ['tato', 'purse', 'pinwheel', 'octagon', 'flower'], occasions: ['gift-wrap', 'new-year', 'birthday'], sheets: 1, bases: [], techniques: ['origami.reference-point', 'origami.landmark', 'origami.tato', 'origami.lock'] },
  paper: { shape: 'octagon', sizeCm: [18, 30], front: 'paper.green', back: 'paper.gold', kinds: ['kami', 'washi'] },
  difficulty: 4,
  minutes: 20,
  steps: [
    {
      do: [0, 1, 2, 3, 4, 5, 6, 7].map((k) => foldUnfold({ line: O1(Mid(k), Mid(k + 4)), moving: N(k + 1), layers: 'all', from: Mid(k), to: Near(k) })),
      say: bi(
        'Положите восьмиугольник белой стороной вверх. Сложите его пополам так, чтобы одна сторона легла на противоположную, прижмите сгиб только у краёв и разверните. Повторите для трёх других пар сторон: теперь отмечены середины всех восьми сторон.',
        'Lay the octagon white side up. Fold it in half so that one side lies on the opposite side, pinch the fold only at the edges and unfold. Repeat for the three other pairs of sides: the middles of all eight sides are now marked.',
      ),
      check: bi('На каждой из восьми сторон есть отметка посередине.', 'Each of the eight sides has a mark at its middle.'),
    },
    {
      do: [blade(0)],
      say: bi(
        'Выберите любой угол и отсчитайте от него стороны против часовой стрелки: первая, вторая, третья. Сложите лист по линии от этого угла к отметке на середине третьей стороны, так чтобы два угла, которые линия отсекает, легли внутрь.',
        'Pick any corner and count the sides from it counter-clockwise: first, second, third. Fold the sheet along the line from this corner to the mark in the middle of the third side, so that the two corners the line cuts off go inwards.',
      ),
      check: bi('Сложенный клапан закрывает два угла, а сгиб упирается в середину стороны.', 'The folded flap covers two corners, and the fold ends at the middle of a side.'),
      mistakes: [
        {
          do: [valley({ line: L.through(V(0), Mid(3)), moving: N(1), layers: 'all' })],
          why: bi(
            'Складка доведена до середины четвёртой стороны. Клапаны выйдут за контур, и вместо ровного восьмиугольника получится рваная звезда: ведите складку к третьей стороне.',
            'The crease runs to the middle of the fourth side. The flaps would stick out of the outline, and instead of a neat octagon you would get a ragged star: run the crease to the third side.',
          ),
        },
      ],
    },
    {
      do: [blade(1), blade(2), blade(3)],
      say: bi(
        'Сложите лист по следующей складке против часовой стрелки вместе со всеми слоями, которые под неё попадают. Повторите ещё для двух складок.',
        'Fold along the next crease counter-clockwise together with all the layers it catches. Repeat for two more creases.',
      ),
      check: bi('Четыре клапана лежат вертушкой, каждый следующий поверх края предыдущего.', 'Four flaps lie like a pinwheel, each one over the edge of the one before.'),
    },
    {
      do: [blade(4), blade(5), blade(6)],
      say: bi(
        'Продолжайте по кругу: сложите таким же способом ещё три клапана.',
        'Carry on round the sheet: fold three more flaps the same way.',
      ),
      check: bi('Открытым остался только один участок края.', 'Only one stretch of the edge is still open.'),
    },
    {
      do: [blade(7)],
      say: bi(
        'Вложите в середину монету, нитки или записку. Сложите последний клапан, но перед тем как прогладить, приподнимите край первого клапана и заведите под него конец последнего. Вертушка сомкнётся и будет держаться сама.',
        'Put a coin, thread or a note in the middle. Fold the last flap, but before you crease it, lift the edge of the first flap and slide the end of the last one under it. The pinwheel closes and holds by itself.',
      ),
      check: bi('Получился ровный восьмиугольник втрое меньше листа по площади, и все восемь клапанов сцеплены по кругу.', 'You have a neat octagon a third of the sheet in area, and all eight flaps lock in a ring.'),
    },
  ],
  final: {
    // The flaps open a little off the centre, as when the tato is pressed at its edges. They lock
    // in a ring, so no flap lies on top of all the others, and an equal lift drives the flaps through
    // one another (trial solves: 4 to 13 crossings for lifts of 10° to 60°). A staircase solves
    // clean: the locking flap t7 opens most, and t0, t1, …, t6 in turn each open 3° less than the one before.
    shaping: [
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((k): Shaping => ({ kind: 'fold', crease: `t${k}`, angle: 180 - 3 * (8 - ((k + 1) % 8)) })),
      { kind: 'stand', at: P.paper(0.5, 0.5) },
    ],
    view: { yaw: 0, pitch: 30 },
  },
  expect: {
    // Hand check: neighbouring fold lines V(k)–Mid(k+2) and V(k+1)–Mid(k+3)
    // meet 1/(2√3) ≈ 0.2887 from the centre; the eight crossings form a
    // regular octagon of area 2√2·(0.2887)² = 0.2357, a third of the sheet.
    flat: { silhouette: [[0.4362, 0.7815], [0.2558, 0.654], [0.2185, 0.4362], [0.346, 0.2558], [0.5638, 0.2185], [0.7442, 0.346], [0.7815, 0.5638], [0.654, 0.7442]], tol: 0.01 },
  },
};
