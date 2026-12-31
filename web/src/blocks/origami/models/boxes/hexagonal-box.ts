import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping, Vec2 } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// An open hexagonal box from a hexagon without cuts. The regular hexagon has
// circumradius r = 1/2 and centre (1/2, 1/2); its corners V0…V5 lie at 0°,
// 60°, … 300° and its apothem is a = √3/4. Folding each side to the centre
// creases a guide halfway to the centre, and folding each side to its guide
// creases the floor: a hexagon with three quarters of the apothem, its corners
// G0…G5 on the corner-to-corner creases 3r/4 from the centre. The
// six walls rise along the floor's edges. At each corner of the sheet the paper
// beyond both walls (a 120° wedge between the two wall creases running on past
// the floor's corner) has nowhere to go: it folds along the corner-to-corner
// crease into a fin that stands out of the corner of the box.
//
// The pose is rigid. With the walls upright, the wall creases running on past
// G meet the walls at 60° to the floor edge, and two rays at 60° to the floor
// in neighbouring walls are 51.3° apart; the fin's 60° + 60° spans them with its
// fold opened to 120°, and the creases between the walls and the fin open to
// 40.2° as mountains (worked out for the vertex at G, see the pass3 log).

const R3 = Math.sqrt(3);
const DEG = Math.PI / 180;
/** Corner k of the hexagon, in the paper frame (valid: the model never turns over). */
const V = (k: number) => { const i = ((k % 6) + 6) % 6; return P.now(0.5 + 0.5 * Math.cos((Math.PI / 3) * i), 0.5 + 0.5 * Math.sin((Math.PI / 3) * i)); };
/** Midpoint of the side from corner k to corner k + 1. */
const M = (k: number) => P.now(0.5 + (R3 / 4) * Math.cos((Math.PI / 3) * k + Math.PI / 6), 0.5 + (R3 / 4) * Math.sin((Math.PI / 3) * k + Math.PI / 6));
/** Corner k of the floor, in paper coordinates. */
const G = (k: number): Vec2 => [0.5 + 0.375 * Math.cos((Math.PI / 3) * k), 0.5 + 0.375 * Math.sin((Math.PI / 3) * k)];
/** The crease of step 2 for side k: halfway between the side and the centre. */
const HALF = (k: number) => O2(M(k), P.center());
/** The ends of the short pinch on the guide crease of side k, a tenth of the side either way of its middle. */
const PINCH = (k: number, sgn: number) => { const t = (Math.PI / 3) * k + Math.PI / 6; return P.now(0.5 + (R3 / 8) * Math.cos(t) - sgn * 0.05 * Math.sin(t), 0.5 + (R3 / 8) * Math.sin(t) + sgn * 0.05 * Math.cos(t)); };
/** The point of the guide crease of side k halfway between the middle of the side and the centre. */
const H = (k: number) => P.now(0.5 + (R3 / 8) * Math.cos((Math.PI / 3) * k + Math.PI / 6), 0.5 + (R3 / 8) * Math.sin((Math.PI / 3) * k + Math.PI / 6));
/** Where the ray from p along d leaves the sheet (the hexagon of apothem √3/4). */
function toEdge(p: Vec2, d: Vec2): Vec2 {
  let t = Infinity;
  for (let i = 0; i < 6; i++) {
    const n: Vec2 = [Math.cos((Math.PI / 3) * i + Math.PI / 6), Math.sin((Math.PI / 3) * i + Math.PI / 6)];
    const dn = d[0] * n[0] + d[1] * n[1];
    if (dn > 1e-9) t = Math.min(t, (R3 / 4 - ((p[0] - 0.5) * n[0] + (p[1] - 0.5) * n[1])) / dn);
  }
  return [p[0] + d[0] * t, p[1] + d[1] * t];
}
const seg = (a: Vec2, b: Vec2, angle: number): Shaping => ({ kind: 'fold', crease: { from: P.paper(...a), to: P.paper(...b) }, angle });
/** The open dihedral of the creases between a wall and the fin (mountain), and of the fin's own fold (valley). */
const WALL_FIN = 40.2;
const FIN = 120;

const HEX_RAISED: Shaping[] = [0, 1, 2, 3, 4, 5].flatMap((k) => {
  const g0 = G(k), g1 = G(k + 1);
  const d: Vec2 = [g1[0] - g0[0], g1[1] - g0[1]];
  const corner: Vec2 = [0.5 + 0.5 * Math.cos(k * 60 * DEG), 0.5 + 0.5 * Math.sin(k * 60 * DEG)];
  return [
    // The wall along floor edge k rises (valley seen from the white side, which ends inside).
    seg(g0, g1, 90),
    // The wall crease runs on past both corners of the floor between a wall and a fin.
    seg(g1, toEdge(g1, d), -WALL_FIN),
    seg(g0, toEdge(g0, [-d[0], -d[1]]), -WALL_FIN),
    // The fin at corner k folds along the corner-to-corner crease.
    seg(g0, corner, FIN),
  ];
});

export const hexagonalBox: ModelDef = {
  id: 'origami.model.hexagonal-box',
  title: bi('Шестиугольная коробка', 'Hexagonal box'),
  blurb: bi(
    'Открытая шестиугольная коробка из одного шестиугольного листа без надрезов: шесть стенок поднимаются вокруг дна, а лишняя бумага в углах складывается в шесть рёбер снаружи.',
    'An open hexagonal box from one hexagonal sheet without cuts: six walls rise round the floor, and the spare paper at the corners folds into six fins outside.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Шестиугольную коробку придумали для этого курса: дно и стенки размечены сгибами сторон к центру, а углы листа сами складываются в рёбра.',
      'The hexagonal box was designed for this course: the floor and walls are marked by folding the sides to the centre, and the corners of the sheet fold into fins by themselves.',
    ),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Модель курса. Защип на полпути от середины стороны к центру служит меткой, а сторона, сложенная к этой метке, оставляет складку на четверти расстояния до центра; шесть таких складок очерчивают дно, стенки поднимаются по ним, а угол листа между двумя стенками складывается по складке от угла к углу в ребро, которое стоит снаружи. Положение жёсткое: мы рассчитали углы в вершине у угла дна, и решатель сходится к ним без растяжения бумаги. Прежний вариант повторял масу с шестью клапанами к центру, но его клапаны лежат поверх углов и не имеют там складок, поэтому коробку из него нельзя поднять без новых складок, и в объёме она оставалась плоской. В базе Гилада Аарони есть шестиугольные коробки разных авторов, чаще из квадрата, из модулей или с замком из клапанов; открытой коробки из шестиугольника с рёбрами в углах мы там не нашли.',
    'A course model. A pinch halfway from the middle of a side to the centre serves as a mark, and the side folded to that mark leaves a crease a quarter of the way to the centre; the six creases outline the floor, the walls rise along them, and the corner of the sheet between two walls folds along the corner-to-corner crease into a fin that stands outside. The pose is rigid: we worked out the angles at the vertex by the floor corner, and the solver reaches them without stretching the paper. The earlier design followed the masu with six flaps to the centre, but its flaps lie over the corners and have no creases there, so the box cannot be raised from it without new creases, and it stayed flat in 3D. Gilad Aharoni’s database lists hexagonal boxes by several authors, usually from a square, from units or with a lock of flaps; we found no open box from a hexagon with fins at the corners there.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'hexagon', 'honeycomb', 'tray'], occasions: ['gift-wrap', 'table', 'new-year'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.hexagon-from-square'] },
  paper: { shape: 'hexagon', sizeCm: [16, 30], front: 'paper.gold', back: 'paper.white', kinds: ['kami', 'tant', 'washi'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [0, 1, 2].map((k) => foldUnfold({ line: O1(V(k), V(k + 3)), moving: V(k + 1), layers: 'all', name: `d${k}` })),
      say: bi(
        'Положите шестиугольник белой стороной вверх. Сложите его пополам так, чтобы линия сгиба прошла через два противоположных угла, прогладьте и разверните. Повторите для двух других пар противоположных углов.',
        'Lay the hexagon white side up. Fold it in half so that the fold runs through two opposite corners, crease and unfold. Repeat for the two other pairs of opposite corners.',
      ),
      check: bi('Три складки от угла к углу пересекаются в одной точке, в центре листа.', 'Three corner-to-corner creases cross at one point, the centre of the sheet.'),
      mistakes: [
        {
          do: [valley({ line: O1(V(0), V(2)), moving: V(1), layers: 'all' })],
          why: bi(
            'Складка соединила углы через один, а не противоположные, и прошла мимо центра. Разверните и найдите угол, который лежит напротив.',
            'The crease joins corners one apart instead of opposite ones and misses the centre. Unfold and find the corner that lies opposite.',
          ),
        },
      ],
    },
    {
      do: [0, 1, 2, 3, 4, 5].map((k) => foldUnfold({ line: HALF(k), moving: M(k), layers: 'all', name: `c${k}`, from: PINCH(k, -1), to: PINCH(k, 1) })),
      say: bi(
        'Согните одну сторону шестиугольника так, чтобы её середина легла точно в центр листа, и прогладьте сгиб только посередине, коротким защипом, а затем разверните. Так же отметьте защипом середину для остальных пяти сторон. Эти метки служат разметкой для следующего шага.',
        'Bend one side of the hexagon so that its middle lands exactly on the centre of the sheet, crease only in the middle with a short pinch, and unfold. Mark the other five sides with a pinch in the same way. These marks are guides for the next step.',
      ),
      check: bi('Против середины каждой стороны, на полпути к центру, видна короткая метка.', 'Opposite the middle of each side, halfway to the centre, a short mark shows.'),
    },
    {
      do: [0, 1, 2, 3, 4, 5].map((k) => foldUnfold({ line: O2(M(k), H(k)), moving: M(k), layers: 'all', name: `w${k}` })),
      say: bi(
        'Сложите каждую сторону так, чтобы её край лёг на метку напротив, прогладьте по всей длине и разверните. Новые складки очертят шестиугольное дно. Поднимите по ним все шесть стенок белой стороной внутрь: бумага в каждом углу листа сама сложится по складке от угла к углу, и угол встанет снаружи коробки ребром.',
        'Fold each side so that its edge lies on the mark opposite it, crease along the whole length and unfold. The new creases outline a hexagonal floor. Raise all six walls along them with the white side inside: the paper at each corner of the sheet folds along the corner-to-corner crease by itself, and the corner stands outside the box as a fin.',
      ),
      check: bi('Коробка стоит на шестиугольном дне, её стенки ровные и невысокие, а в каждом углу снаружи торчит небольшое ребро.', 'The box stands on its hexagonal floor, its walls are even and low, and a small fin stands out at each corner.'),
      mistakes: [
        {
          do: [valley({ line: HALF(1), moving: M(1), layers: 'all' })],
          why: bi(
            'Сторону сложили до центра, а не до метки: стенки выйдут вдвое выше, а рёбра в углах станут больше самих стенок. Разверните и положите край стороны на метку.',
            'The side was folded to the centre instead of to the mark: the walls come out twice as high, and the fins at the corners grow larger than the walls. Unfold and lay the edge of the side on the mark.',
          ),
        },
      ],
    },
  ],
  final: {
    shaping: [...HEX_RAISED, { kind: 'stand', at: P.center() }],
    view: { yaw: 20, pitch: 65 },
  },
  expect: {
    // Hand check: nothing stays folded, so the outline is the sheet itself, the hexagon
    // of circumradius 1/2 round (1/2, 1/2) with its corners at 0°, 60°, … 300°.
    flat: { silhouette: [[1, 0.5], [0.75, 0.933], [0.25, 0.933], [0, 0.5], [0.25, 0.067], [0.75, 0.067]], tol: 0.01 },
  },
};
