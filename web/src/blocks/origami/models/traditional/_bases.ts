// Shared step sequences of the bases used by the traditional models (package
// P1). Not a model file: it exports no ModelDef. Each model folds its base
// from the flat square, so the model does not depend on the frame of another
// model's last step.
//
// Waterbomb base: both diagonals valley seen from the white side, both middle
// lines valley seen from the coloured side, turned back white side up and
// collapsed along both diagonals and the horizontal middle line. It ends as the triangle (0, 0), (1, 0),
// (0.5, 0.5): the centre of the sheet at the apex, the four edge midpoints
// together at (0.5, 0), the corners tl and bl at (0, 0), tr and br at (1, 0);
// the flaps of the corners tl and tr lie in front.
//
// Preliminary base: middle lines valley seen from the white side, diagonals
// valley seen from the coloured side, collapsed along both middle lines and
// the diagonal br–tl, then turned by −45° so that the open end points down:
// the diamond with the centre at (0.75, 0.604) on top and the four corners
// at (0.75, −0.104); the flap of the corner bl lies in front.

import { collapse, foldUnfold, petal, rotate, turnOver, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import type { StepDef } from '../../../../engine/fold/types';
import { st } from './_kit';

export const MID_H = L.through(P.mid('left'), P.mid('right'));
export const MID_V = L.through(P.mid('bottom'), P.mid('top'));

export function waterbombBase(): StepDef[] {
  return [
    st(
      [foldUnfold({ line: L.diag('a'), moving: P.corner('br') }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl') })],
      ['Положите квадрат белой стороной вверх, сложите его по обеим диагоналям и разверните.', 'Lay the square white side up, fold it along both diagonals and unfold.'],
      ['На листе две линии сгиба крест-накрест, от угла к углу.', 'The sheet has two creases crossing from corner to corner.'],
    ),
    st(turnOver(), ['Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.']),
    st(
      [foldUnfold({ line: MID_H, moving: P.corner('tl') }), foldUnfold({ line: MID_V, moving: P.corner('tl') })],
      ['Сложите лист пополам сверху вниз и слева направо, каждый раз разворачивая.', 'Fold the sheet in half top to bottom and left to right, unfolding each time.'],
      ['К диагоналям добавились две средние линии; с этой стороны они впадины, а диагонали гребни.', 'Two middle lines join the diagonals; from this side they are troughs and the diagonals are ridges.'],
    ),
    st(turnOver(), ['Переверните лист обратно белой стороной вверх.', 'Turn the sheet back, white side up.']),
    st(
      collapse({ creases: [{ line: L.diag('a') }, { line: L.diag('b') }, { line: MID_H }], fixed: P.mid('bottom') }),
      ['Сведите середины левой и правой сторон к середине нижнего края, и лист сложится в треугольник.', 'Bring the middles of the left and right sides down to the middle of the bottom edge, and the sheet collapses into a triangle.'],
      ['Получилась базовая форма «бомбочка»: треугольник с двумя клапанами спереди и двумя сзади, центр листа на вершине.', 'This is the waterbomb base: a triangle with two flaps in front and two behind, the centre of the sheet at the apex.'],
    ),
  ];
}

export function preliminaryBase(): StepDef[] {
  return [
    st(
      [foldUnfold({ line: MID_H, moving: P.corner('tl') }), foldUnfold({ line: MID_V, moving: P.corner('tl') })],
      ['Положите квадрат белой стороной вверх, сложите его пополам сверху вниз и слева направо, каждый раз разворачивая.', 'Lay the square white side up, fold it in half top to bottom and left to right, unfolding each time.'],
      ['На листе две средние линии крест-накрест.', 'The sheet has two middle lines crossing.'],
    ),
    st(turnOver(), ['Переверните лист цветной стороной вверх.', 'Turn the sheet over, coloured side up.']),
    st(
      [foldUnfold({ line: L.diag('a'), moving: P.corner('tl') }), foldUnfold({ line: L.diag('b'), moving: P.corner('tr') })],
      ['Сложите лист по обеим диагоналям и разверните.', 'Fold the sheet along both diagonals and unfold.'],
      ['С этой стороны диагонали впадины, а средние линии гребни.', 'From this side the diagonals are troughs and the middle lines ridges.'],
    ),
    st(
      collapse({ creases: [{ line: MID_H }, { line: MID_V }, { line: L.diag('b') }], fixed: P.corner('bl') }),
      ['Сведите три угла к нижнему левому, и лист сложится в маленький квадрат.', 'Bring three corners together onto the bottom left one, and the sheet collapses into a small square.'],
      ['Получилась предварительная базовая форма: квадрат с двумя клапанами спереди и двумя сзади, все четыре угла листа в одной точке.', 'This is the preliminary base: a square with two flaps in front and two behind, all four corners of the sheet at one point.'],
    ),
    st(rotate({ deg: -45 }), ['Поверните модель так, чтобы открытый конец, где сходятся углы, смотрел на вас.', 'Turn the model so that the open end, where the corners meet, points towards you.']),
  ];
}

const T8 = 0.5 * (Math.SQRT2 - 1);
export const KITE_L = L.through(P.corner('bl'), P.paper(0.5, T8));
export const KITE_R = L.through(P.corner('bl'), P.paper(T8, 0.5));
export const KITE_TOP = L.through(P.paper(0.5, T8), P.paper(T8, 0.5));
export const KITE_L2 = L.through(P.corner('tr'), P.paper(0.5, 1 - T8));
export const KITE_R2 = L.through(P.corner('tr'), P.paper(1 - T8, 0.5));
export const KITE_TOP2 = L.through(P.paper(0.5, 1 - T8), P.paper(1 - T8, 0.5));

export function birdBase(): StepDef[] {
  return [
    ...preliminaryBase(),
    st(
      [foldUnfold({ line: KITE_L, moving: P.paper(0.45, 0.03) }), foldUnfold({ line: KITE_R, moving: P.paper(0.03, 0.45) }), foldUnfold({ line: KITE_TOP, moving: P.paper(0.45, 0.45) })],
      ['Сложите нижние стороны верхнего слоя к средней линии и разверните, затем сложите верхний треугольник вниз по линии, где кончаются эти складки, и тоже разверните.', 'Fold the lower edges of the top layer to the centre line and unfold, then fold the top triangle down along the line where those creases end and unfold it too.'],
      ['На верхнем слое отмечен воздушный змей и горизонтальная складка над ним.', 'The top layer shows a kite and a horizontal crease above it.'],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      [foldUnfold({ line: KITE_L2, moving: P.paper(0.55, 0.97) }), foldUnfold({ line: KITE_R2, moving: P.paper(0.97, 0.55) }), foldUnfold({ line: KITE_TOP2, moving: P.paper(0.55, 0.55) })],
      ['С этой стороны сделайте те же три складки и разверните их.', 'Make the same three creases on this side and unfold them.'],
      ['Обе стороны модели размечены одинаково.', 'Both sides of the model are marked the same way.'],
    ),
    st(turnOver(), ['Переверните модель обратно.', 'Turn the model back over.']),
    st(
      petal({ moving: P.corner('bl'), line: KITE_TOP, sides: [KITE_L, KITE_R] }),
      ['Приподнимите нижний угол верхнего слоя вверх по горизонтальной складке, и его стороны лягут к средней линии по складкам змея.', 'Lift the bottom corner of the top layer up along the horizontal crease, and its sides fold in to the centre line along the kite creases.'],
      ['Получился длинный ромб спереди. Такое сложение называется складкой-лепестком.', 'There is a long diamond in front. This is called a petal fold.'],
      [[[valley({ line: KITE_TOP, moving: P.corner('bl') })], 'Угол перегнут вверх без боковых складок. Стороны должны уйти внутрь к средней линии, иначе лепестка не получится.', 'The corner went up without the side folds. The sides must come in to the centre line, or there is no petal.']],
    ),
    st(turnOver(), ['Переверните модель.', 'Turn the model over.']),
    st(
      petal({ moving: P.corner('tr'), line: KITE_TOP2, sides: [KITE_L2, KITE_R2] }),
      ['С этой стороны тоже сделайте складку-лепесток.', 'Make a petal fold on this side as well.'],
      ['Получилась базовая форма «птица»: длинный ромб с двумя узкими клапанами внизу, которые разделены по средней линии.', 'This is the bird base: a long diamond with two narrow flaps at the bottom, split along the centre line.'],
    ),
  ];
}
