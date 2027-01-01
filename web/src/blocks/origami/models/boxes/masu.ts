import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping, Vec2 } from '../../../../engine/fold/types';
import { collapse, foldUnfold, unfold, valley } from '../../../../engine/fold/ops';
import { O2, O3 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// The masu box. The sheet lies white side up, so the box comes out coloured
// outside. The four corners go to the centre (the blintz), each edge of the
// blintzed square is creased to the centre line, two opposite corners are
// opened again, and the two remaining sides are folded to the centre: the
// flat state from which the walls are raised. The blintzed square has side
// s = 1/√2; the walls are s/4 high and the bottom is s/2 wide.

/** Folds of the masu up to the last flat state; shared with the masu lid. */
export const MASU_STEPS: ModelDef['steps'] = [
  {
    do: [
      foldUnfold({ line: L.diag('a'), moving: P.corner('tl'), layers: 'all', name: 'diag-a' }),
      foldUnfold({ line: L.diag('b'), moving: P.corner('tr'), layers: 'all', name: 'diag-b' }),
      // The middle lines become the diagonals of the corner gussets when the box is raised.
      foldUnfold({ line: L.through(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), layers: 'all', name: 'mid-v' }),
      foldUnfold({ line: L.through(P.mid('left'), P.mid('right')), moving: P.corner('bl'), layers: 'all', name: 'mid-h' }),
    ],
    say: bi(
      'Положите квадрат белой стороной вверх. Сложите его пополам по одной диагонали, прогладьте и разверните, затем так же по другой диагонали. Точка, где пересекаются линии сгиба, будет центром листа. Затем сложите лист пополам край к краю, прогладьте и разверните, и повторите в другую сторону: по этим линиям сгиба потом сложатся уголки коробки.',
      'Lay the square white side up. Fold it in half along one diagonal, crease and unfold, then do the same along the other diagonal. The point where the creases cross is the centre of the sheet. Then fold the sheet in half edge to edge, crease and unfold, and repeat the other way: the corners of the box will fold along these creases later.',
    ),
    check: bi('На листе видны четыре линии сгиба, две диагонали и две средние линии, и все они пересекаются в центре.', 'The sheet has four creases, two diagonals and two middle lines, and all of them cross at the centre.'),
  },
  {
    do: [
      valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), name: 'e-bl' }),
      valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr'), name: 'e-tr' }),
    ],
    say: bi(
      'Загните левый нижний угол точно в центр листа и прогладьте. Затем загните в центр правый верхний угол.',
      'Fold the bottom left corner exactly to the centre of the sheet and crease. Then fold the top right corner to the centre.',
    ),
    check: bi('Два противоположных угла сошлись остриями в центре, не заходя друг на друга.', 'Two opposite corners meet point to point at the centre without overlapping.'),
    mistakes: [
      {
        do: [valley({ line: O2(P.corner('bl'), P.on(L.diag('a'), 0.55)), moving: P.corner('bl') })],
        why: bi(
          'Угол заведён за центр. Края квадрата получатся неровными, и стенки коробки выйдут разной высоты: разверните угол и совместите его остриё с пересечением диагоналей.',
          'The corner goes past the centre. The edges of the square come out uneven and the walls of the box will differ in height: unfold the corner and put its tip on the crossing of the diagonals.',
        ),
      },
    ],
  },
  {
    do: [
      valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl'), name: 'e-tl' }),
      valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), name: 'e-br' }),
    ],
    say: bi(
      'Загните в центр два оставшихся угла. Получится квадрат поменьше, который стоит на углу, — это базовая форма «блинчик».',
      'Fold the two remaining corners to the centre. You get a smaller square standing on a corner: the blintz base.',
    ),
    check: bi('Все четыре угла сходятся в центре, а края нового квадрата прямые.', 'All four corners meet at the centre, and the edges of the new square are straight.'),
  },
  {
    do: [
      foldUnfold({ line: O3(L.crease('e-tl'), O3(L.crease('e-tl'), L.crease('e-br'))), moving: P.mid('top'), layers: 'all', name: 'w-tl' }),
      foldUnfold({ line: O3(L.crease('e-br'), O3(L.crease('e-tl'), L.crease('e-br'))), moving: P.mid('bottom'), layers: 'all', name: 'w-br' }),
    ],
    say: bi(
      'Поверните квадрат так, чтобы одна из его сторон была вверху. Сложите верхнюю сторону к средней линии квадрата, прогладьте и разверните. Сделайте то же с противоположной стороной.',
      'Turn the square so that one of its sides is at the top. Fold the top side down to the middle line of the square, crease and unfold. Do the same with the opposite side.',
    ),
    check: bi('На квадрате появились две линии сгиба, параллельные сторонам, и вместе со средней линией они делят его на четыре равные полосы.', 'The square has two creases parallel to its sides; with the middle line they divide it into four equal strips.'),
  },
  {
    do: [
      foldUnfold({ line: O3(L.crease('e-bl'), O3(L.crease('e-bl'), L.crease('e-tr'))), moving: P.mid('left'), layers: 'all', name: 'w-bl' }),
      foldUnfold({ line: O3(L.crease('e-tr'), O3(L.crease('e-bl'), L.crease('e-tr'))), moving: P.mid('right'), layers: 'all', name: 'w-tr' }),
    ],
    say: bi(
      'Повторите то же с двумя другими сторонами: каждую сложите к средней линии, прогладьте и разверните.',
      'Repeat with the two other sides: fold each to the middle line, crease and unfold.',
    ),
    check: bi('Линии сгиба расчертили квадрат на сетку три на три клетки разной ширины, а в середине лежит квадрат, вдвое меньший по стороне.', 'Creases divide the square into a three-by-three grid, and the middle square is half the side of the whole.'),
  },
  {
    // Undo the two folds of the previous corner step, last first.
    do: [unfold({ step: 2 })],
    say: bi(
      'Отогните обратно два противоположных угла, которые вы загнули последними, так чтобы они снова торчали наружу.',
      'Unfold the two opposite corners you folded last, so that they stick out again.',
    ),
    check: bi('Лист похож на квадрат с двумя длинными острыми концами.', 'The sheet looks like a square with two long pointed ends.'),
  },
  {
    do: [
      // Both sides fold at once: the second side fold alone tears in the engine at the point where its line
      // meets the unfolded corner crease (see arts/origami/build/requests.md, P3 request on masu).
      collapse({
        creases: [
          { line: O3(L.crease('e-bl'), L.diag('b')), assign: 'V' },
          { line: O3(L.crease('e-tr'), L.diag('b')), assign: 'V' },
        ],
        fixed: P.center(),
      }),
    ],
    say: bi(
      'Сложите к средней линии две стороны с загнутыми углами по намеченным сгибам.',
      'Fold the two sides with the folded corners to the middle line along the creases you already made.',
    ),
    check: bi('Получилась длинная фигура с острыми концами, и две полосы посередине лежат вплотную друг к другу.', 'You have a long shape with pointed ends, and the two strips in the middle lie edge to edge.'),
    mistakes: [
      {
        do: [collapse({ creases: [{ line: L.diag('b'), assign: 'V' }], fixed: P.paper(0.9, 0.9) })],
        why: bi(
          'Сторону сложили по средней линии, а не к ней. Стенка получится вдвое выше, чем нужно, и коробка не соберётся: разверните и сложите по ближней линии сгиба.',
          'The side was folded along the middle line instead of to it. The wall would be twice as high as it should be and the box will not close: unfold and fold along the nearer crease.',
        ),
      },
    ],
  },
];

/** The four copies of a paper segment under the symmetries of the raised masu (both diagonals and the half turn). */
export function aroundBox(a: Vec2, b: Vec2): [Vec2, Vec2][] {
  const maps = [(p: Vec2): Vec2 => p, (p: Vec2): Vec2 => [p[1], p[0]], (p: Vec2): Vec2 => [1 - p[0], 1 - p[1]], (p: Vec2): Vec2 => [1 - p[1], 1 - p[0]]];
  return maps.map((m) => [m(a), m(b)]);
}

/** `fold` shapings for a crease piece and its copies in the other three corners or walls. */
export function folds(a: Vec2, b: Vec2, angle: number): Shaping[] {
  return aroundBox(a, b).map(([p, q]) => ({ kind: 'fold', crease: { from: P.paper(...p), to: P.paper(...q) }, angle }));
}

/**
 * The masu raised from its last flat state, named by paper segments of the bottom-left
 * quarter (unit square, the floor corner at (1/4, 1/2)). Angles follow the `fold` shaping:
 * a folded crease keeps its direction and stays folded by the angle, a flat crease folds
 * as a valley (positive) or mountain (negative) seen from the white side, which faced up
 * at step 0: the walls rise towards it, so it ends inside the box.
 */
// The flaps inside the walls are exactly as tall as the walls, so their lower crease meets the
// wall's bottom crease. They lean in by a few degrees: a sheet without thickness would
// otherwise lie in the wall's own plane and show through it in the picture.
const LEAN = 3;

export const MASU_RAISED: Shaping[] = [
  // The long walls rise off the floor; the corner folded inside them leans on the wall and
  // its tip lies on the floor.
  ...folds([0.25, 0.5], [0.5, 0.25], 90),
  ...folds([0.125, 0.375], [0.375, 0.125], 180 - LEAN),
  ...folds([0, 0.25], [0.25, 0], 90 - LEAN),
  // The end walls rise along the precrease, the opened corner wraps over their top edge
  // and into the box, and its tip lies on the floor.
  ...folds([0.25, 0.5], [0.5, 0.75], 90),
  ...folds([0, 0.5], [0.5, 1], 180 - LEAN),
  ...folds([0, 0.75], [0.25, 1], -(90 - LEAN)),
  // The corner gusset folds in half along the middle line and lies flat against the end
  // wall, under the wrapped corner; the long wall turns to it at a right angle.
  ...folds([0, 0.5], [0.25, 0.5], -178),
  ...folds([0.25, 0.5], [0.125, 0.625], 178),
  ...folds([0.125, 0.625], [0, 0.75], -178),
  ...folds([0.125, 0.375], [0.25, 0.5], 90),
  ...folds([0, 0.25], [0.125, 0.375], -90),
  // The box stands on its floor.
  { kind: 'stand', at: P.center() },
];

export const masu: ModelDef = {
  id: 'origami.model.masu',
  title: bi('Масу', 'Masu box'),
  blurb: bi(
    'Японская квадратная коробочка из одного листа без клея: крепкая, ровная и с двойными стенками, которые держат её форму.',
    'A square Japanese box from one sheet without glue: sturdy, even, and with double walls that hold its shape.',
  ),
  origin: {
    kind: 'traditional',
    note: bi(
      'Масу названа по деревянной японской мере для риса. Бумажную масу передают от мастера к мастеру как традиционную модель, и база Гилада Аарони отмечает её как традиционную.',
      'The masu is named after the Japanese wooden measure for rice. The paper masu is handed down from folder to folder as a traditional model, and Gilad Aharoni’s database lists it as traditional.',
    ),
    sources: ['gilad-masu', 'kasahara-omnibus-1988'],
  },
  catalog: { category: 'boxes', tags: ['box', 'masu', 'classic', 'useful'], occasions: ['gift-wrap', 'table', 'new-year'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.precrease', 'origami.blintz-base', 'origami.masu'] },
  paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.crimson', back: 'paper.white', kinds: ['kami', 'washi', 'printer'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    ...MASU_STEPS,
  ],
  final: {
    shaping: MASU_RAISED,
    // Looking at a wall from above and a little to the side (the walls run diagonally on the sheet).
    view: { yaw: -30, pitch: 55 },
  },
  expect: {
    // Hand check: the opened corners tl and br stay at (0, 1) and (1, 0); the
    // two folded sides end on the lines x + y = 3/4 and x + y = 5/4, a quarter
    // of the blintz side (s/4 = 1/(4√2) across) from the diagonal x + y = 1.
    flat: { silhouette: [[0, 0.75], [0, 1], [0.25, 1], [1, 0.25], [1, 0], [0.75, 0]], tol: 0.01 },
    // The raised box: a floor s/2 = 0.354 square and walls s/4 = 0.177 high.
    pose: { bbox: [0.354, 0.354, 0.177], tol: 0.02 },
  },
};
