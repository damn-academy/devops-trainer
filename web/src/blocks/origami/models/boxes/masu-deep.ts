import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping, Vec2 } from '../../../../engine/fold/types';
import { collapse, foldUnfold, unfold, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { aroundBox, MASU_STEPS } from './masu';

// A deep masu, as tall as it is wide: the same blintz, but the walls are a
// third of the blintz side high instead of a quarter. With the blintz side
// s = 1/√2 the walls are s/3 high and the bottom is s/3 wide, so the box is a
// cube without a lid. The blintz flaps still reach the centre of the bottom:
// s/2 = s/3 (the wall) + s/6 (half the bottom), which is the formula
// a = b + 2h of the lesson on box sizes.
//
// A masu lock cannot be taller than half its width with all four corner
// gussets on the end walls: each gusset, folded in half, is a triangle as wide
// as the wall is high, and two of them on one end wall would cross. Here two
// opposite corners put their gussets on the end walls and the other two on
// the long walls, so every wall carries one gusset, as wide as the wall.

/** The line through two paper points of the sheet. */
const through = (a: Vec2, b: Vec2) => L.through(P.paper(...a), P.paper(...b));

/**
 * `fold` shapings for a crease piece of the bottom-left quarter and its copies: `which`
 * picks the symmetries of masu.ts (aroundBox: 0 itself, 1 the main diagonal, 2 the half
 * turn, 3 the other diagonal).
 */
function foldsAt(a: Vec2, b: Vec2, angle: number, which = [0, 1, 2, 3]): Shaping[] {
  const all = aroundBox(a, b);
  return which.map((k) => ({ kind: 'fold', crease: { from: P.paper(...all[k][0]), to: P.paper(...all[k][1]) }, angle }));
}

const T = 1 / 3;
const H = 1 / 6;
const LEAN = 3;

/**
 * The deep masu raised from its last flat state, in the pattern of the masu's ending
 * (masu.ts, MASU_RAISED): the floor corner of the bottom-left quarter is at (1/3, 1/2),
 * the long walls rise on x + y = 5/6, the end walls on y − x = 1/6, and the tip of each
 * opened corner bends onto the floor on y − x = 5/6.
 */
const MASU_DEEP_RAISED: Shaping[] = [
  // The long walls rise off the floor; the tip of the corner folded inside them follows.
  ...foldsAt([T, 0.5], [0.5, T], 90),
  // The corner folded inside each long wall leans in by a few degrees, as in the masu, so a
  // sheet without thickness does not lie in the wall's own plane.
  ...foldsAt([H, T], [T, H], 180 - LEAN),
  ...foldsAt([0, H], [H, 0], 90 - LEAN),
  // The end walls rise, the opened corner wraps over their top edge and down inside, and its tip lies on the floor.
  ...foldsAt([T, 0.5], [0.5, 2 * T], 90),
  ...foldsAt([0, 0.5], [0.5, 1], 180 - LEAN),
  ...foldsAt([0, 5 / 6], [H, 1], -(90 - LEAN)),
  // Every corner gusset folds in half along the middle line of the sheet.
  ...foldsAt([0, 0.5], [T, 0.5], -178),
  // Two opposite gussets lie flat against the end walls, under the wrapped corners.
  ...foldsAt([T, 0.5], [H, 2 * T], 178, [0, 2]),
  ...foldsAt([H, 2 * T], [0, 5 / 6], -178, [0, 2]),
  ...foldsAt([H, T], [T, 0.5], 90, [0, 2]),
  ...foldsAt([0, H], [H, T], -90, [0, 2]),
  // The other two lie flat against the long walls.
  ...foldsAt([T, 0.5], [H, 2 * T], 90, [1, 3]),
  ...foldsAt([H, 2 * T], [0, 5 / 6], -90, [1, 3]),
  ...foldsAt([H, T], [T, 0.5], 178, [1, 3]),
  ...foldsAt([0, H], [H, T], -178, [1, 3]),
  // The box stands on its floor.
  { kind: 'stand', at: P.center() },
];

export const masuDeep: ModelDef = {
  id: 'origami.model.masu-deep',
  title: bi('Высокая масу', 'Deep masu box'),
  blurb: bi(
    'Масу, которая высотой равна ширине, словно кубик без крышки: в неё удобно ставить карандаши, кисти, чайные пакетики или свёрнутые записки.',
    'A masu as tall as it is wide, like a cube without a lid: it holds pencils, brushes, tea bags or rolled-up notes.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Высокую масу придумали для этого курса: она повторяет последовательность традиционной масу и меняет только положение складок, по которым поднимаются стенки.',
      'The deep masu was designed for this course: it follows the sequence of the traditional masu and changes only where the creases that raise the walls lie.',
    ),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Высокая масу складывается так же, как традиционная, до разметки стенок. Сторону «блинчика» делят не на четыре полосы, а на три, поэтому стенка поднимается на треть стороны «блинчика», дно занимает среднюю треть, и коробка выходит такой же высоты, как ширины. Расчёт подтверждается тем, что клапаны «блинчика» по-прежнему доходят до центра дна. В обычной масу все четыре уголка ложатся на торцевые стенки, но в коробке выше половины своей ширины два уголка на одной торцевой стенке перекрестились бы. Поэтому здесь два противоположных уголка ложатся на торцевые стенки, а два других на длинные стенки. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): в ней десятки вариаций масу, высокие встречаются среди них как общий приём, а отдельной авторской модели с такой разметкой не нашли.',
    'The tall masu is folded like the traditional one until the walls are marked. The blintz side is divided into three strips instead of four, so the wall rises a third of the blintz side, the bottom takes the middle third, and the box comes out as tall as it is wide. The proportions check out because the blintz flaps still reach the centre of the bottom. In the ordinary masu all four corner flaps lie on the end walls, but in a box taller than half its width two corner flaps on one end wall would cross. So here two opposite corner flaps lie on the end walls and the other two on the long walls. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): it lists dozens of masu variations, tall ones among them as a common technique, but no authored model with this layout was found.',
  ),
  catalog: { category: 'boxes', tags: ['box', 'masu', 'tall', 'desk'], occasions: ['table', 'gift-wrap'], sheets: 1, bases: ['origami.base.blintz'], techniques: ['origami.precrease', 'origami.blintz-base', 'origami.masu', 'origami.box-size-formula'] },
  paper: { shape: 'square', sizeCm: [20, 35], front: 'paper.navy', back: 'paper.white', kinds: ['kami', 'tant', 'kraft'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    ...MASU_STEPS.slice(0, 3),
    {
      do: [
        foldUnfold({ line: through([0, 5 / 6], [5 / 6, 0]), moving: P.paper(0.2, 0.2), layers: 'all', name: 'w-bl' }),
        foldUnfold({ line: through([1, H], [H, 1]), moving: P.paper(0.8, 0.8), layers: 'all', name: 'w-tr' }),
      ],
      say: bi(
        'Поверните квадрат так, чтобы одна из его сторон была вверху. Разделите его на три равные полосы, как письмо в конверт: загните верхнюю сторону вниз, а нижнюю поверх неё, и подвигайте слои, пока сгибы не лягут точно на края. Прогладьте оба сгиба и разверните.',
        'Turn the square so that one of its sides is at the top. Divide it into three equal strips the way you fold a letter: fold the top side down and the bottom side up over it, and shift the layers until each fold lies exactly on an edge. Crease both folds and unfold.',
      ),
      check: bi('Две линии сгиба делят квадрат на три полосы одинаковой ширины.', 'Two creases divide the square into three strips of the same width.'),
      mistakes: [
        {
          do: [valley({ line: through([0, 0.75], [0.75, 0]), moving: P.paper(0.2, 0.2), layers: 'all' })],
          why: bi(
            'Сторону сложили к средней линии, как в обычной масу. Так получится низкая коробка: разделите квадрат на три полосы, а не на четыре.',
            'The side was folded to the middle line, as in the ordinary masu. That gives a low box: divide the square into three strips, not four.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: through([0, H], [5 / 6, 1]), moving: P.paper(0.2, 0.8), layers: 'all', name: 'w-tl' }),
        foldUnfold({ line: through([H, 0], [1, 5 / 6]), moving: P.paper(0.8, 0.2), layers: 'all', name: 'w-br' }),
      ],
      say: bi(
        'Поверните квадрат на четверть оборота и так же разделите его на три полосы в другую сторону. Прогладьте и разверните.',
        'Turn the square a quarter turn and divide it into three strips the other way in the same manner. Crease and unfold.',
      ),
      check: bi('Линии сгиба расчертили квадрат на девять равных клеток, и средняя клетка станет дном коробки.', 'The creases divide the square into nine equal cells, and the middle cell will become the bottom of the box.'),
    },
    {
      // Undo the corner folds of the third step (tl and br).
      do: [unfold({ step: 2 })],
      say: bi(
        'Отогните обратно два противоположных угла, загнутых последними, чтобы они снова торчали наружу.',
        'Unfold the two opposite corners you folded last, so that they stick out again.',
      ),
      check: bi('Лист снова похож на квадрат с двумя острыми концами.', 'The sheet looks like a square with two pointed ends again.'),
    },
    {
      // Both sides fold in one collapse, as in the masu: folded one after the other, the second
      // side turns the first side's blintz corner outside it, and the raised wall would show its
      // white side outside.
      do: [collapse({ creases: [{ line: L.crease('w-bl'), assign: 'V' }, { line: L.crease('w-tr'), assign: 'V' }], fixed: P.center() })],
      say: bi(
        'Сложите к середине обе стороны с загнутыми уголками, каждую по ближней линии сгиба: сначала одну, потом вторую поверх неё. Уголки блинчика остаются внутри, между сложенной стороной и средней полосой. Теперь поднимите две длинные стенки и разведите торцы: острый конец каждого торца заведите через край внутрь и прижмите ко дну. В двух противоположных углах уголок ложится на торец, а в двух других на длинную стенку, иначе в высокой коробке уголки упрутся друг в друга.',
        'Fold both sides with the folded corners to the middle, each along its nearer crease: first one, then the other on top of it. The blintz corners stay inside, between each folded side and the middle strip. Now raise the two long walls and open out the ends: bring the pointed end of each over the rim into the box and press it onto the bottom. In two opposite corners the corner flap lies against the end wall, and in the other two against the long wall; otherwise the corner flaps of a tall box would run into each other.',
      ),
      check: bi('Коробка стоит ровно, её высота равна ширине, а острые концы лежат на дне и сходятся в центре.', 'The box stands level, its height equals its width, and the pointed ends lie on the bottom and meet at the centre.'),
    },
  ],
  final: {
    shaping: MASU_DEEP_RAISED,
    view: { yaw: 35, pitch: 30 },
  },
  expect: {
    // Hand check: the opened corners tl and br stay at (0, 1) and (1, 0); the
    // two folded sides end on the lines x + y = 5/6 and x + y = 7/6, a third of
    // the blintz side apart, and each covers the middle strip exactly.
    flat: { silhouette: [[0, 5 / 6], [0, 1], [1 / 6, 1], [1, 1 / 6], [1, 0], [5 / 6, 0]], tol: 0.01 },
    // The raised box: a floor s/3 = 0.236 square and walls s/3 = 0.236 high. A square
    // floor has no preferred axis, so the principal extents run along its diagonals
    // (0.236 · √2 = 0.333).
    pose: { bbox: [0.333, 0.333, 0.236], tol: 0.02 },
  },
};
