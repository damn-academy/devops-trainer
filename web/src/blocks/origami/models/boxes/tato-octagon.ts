import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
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
    note: bi('Восьмиугольное тато придумано для курса как продолжение квадратного тато: восемь клапанов запирают друг друга по кругу.', 'The octagonal tato was designed for the course as a sequel to the square tato: eight flaps lock each other in a ring.'),
    sources: ['tato-wiki', 'gilad-tato'],
  },
  designNote: bi(
    'Эта модель продолжает наше тато из квадрата. В квадрате линия сгиба идёт из угла к середине противоположной стороны. Для восьмиугольника мы перебрали варианты и выбрали линию к середине третьей по счёту стороны: только при ней восемь линий вырезают в середине правильный восьмиугольник, а все клапаны целиком ложатся внутрь него. Центральный восьмиугольник занимает треть площади листа. Соседний вариант, линия к середине четвёртой стороны, даёт рваный контур, потому что клапаны выходят за край. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): восьмиугольные тато в ней есть у разных авторов, но устроены они иначе, и модели с такой разметкой не нашли.',
    'This model continues our square tato. In the square the fold line runs from a corner to the middle of the opposite side. For the octagon we tried the options and chose the line to the middle of the third side: only with it do the eight lines cut out a regular octagon in the middle and every flap lies wholly inside it. The central octagon takes a third of the sheet’s area. The next option, a line to the middle of the fourth side, gives a ragged outline because the flaps stick out past the edge. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): it lists octagonal tato by several designers, but they are built differently, and no model with this layout was found.',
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
            'Линия сгиба доведена до середины четвёртой стороны. Клапаны выйдут за контур, и вместо ровного восьмиугольника получится рваная звезда: ведите линию сгиба к третьей стороне.',
            'The crease runs to the middle of the fourth side. The flaps would stick out of the outline, and instead of a neat octagon you would get a ragged star: run the crease to the third side.',
          ),
        },
      ],
    },
    {
      do: [blade(1), blade(2), blade(3)],
      say: bi(
        'Сложите лист по следующей такой же линии против часовой стрелки вместе со всеми слоями, которые под неё попадают. Повторите это ещё для двух линий.',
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
    // The purse as it is being opened: the locking flap t7, the one tucked last, is lifted off
    // the stack as the hand lifts it first, and the others keep their ring. A rigid turn
    // (hinge) leaves the locked ring exactly as folded; the earlier staircase of solver lifts
    // did not converge (angle error 0.40). Lifting t0 instead drives it through t1.
    shaping: [
      { kind: 'hinge', crease: 't7', angle: 100 },
      { kind: 'stand', at: P.paper(0.5, 0.5) },
    ],
    view: { yaw: 0, pitch: 35 },
  },
  expect: {
    // Hand check: neighbouring fold lines V(k)–Mid(k+2) and V(k+1)–Mid(k+3)
    // meet 1/(2√3) ≈ 0.2887 from the centre; the eight crossings form a
    // regular octagon of area 2√2·(0.2887)² = 0.2357, a third of the sheet.
    flat: { silhouette: [[0.4362, 0.7815], [0.2558, 0.654], [0.2185, 0.4362], [0.346, 0.2558], [0.5638, 0.2185], [0.7442, 0.346], [0.7815, 0.5638], [0.654, 0.7442]], tol: 0.01 },
  },
};
