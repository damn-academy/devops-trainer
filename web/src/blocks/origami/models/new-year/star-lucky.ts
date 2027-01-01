// Lucky star, traditional (sources lucky-star-gross, lucky-stars-dirk).
// The strip is about 1 : 25; every wrap is a fold along an edge of the pentagon at 72 degrees to the strip, and the
// knot of the usual start is replaced by a slanted fold of the short end. Final shaping: puff, which swells the
// wrapped pentagon in place and dents its sides, as pressing each side with a fingernail does.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

export const starLucky: ModelDef = {
  id: 'origami.model.star-lucky',
  title: bi('Звёздочка счастья', 'Lucky star'),
  blurb: bi('Традиционная звёздочка из полоски: полоска оборачивается вокруг пятиугольника, а затем стороны вдавливаются внутрь, и получается объёмная звезда.', 'A traditional star from a strip: the strip is wrapped round a pentagon, then the sides are pressed in, and a puffy star forms.'),
  origin: { kind: 'traditional', note: bi('Традиционная модель, которую в Китае и Японии складывают из длинных бумажных полосок; в базе Гилада Аарони она отмечена как традиционная, например в книге Гэй Меррилл Гросс «Origami — Easy-to-Make Paper Creations» (с. 92). Обычно начало полоски завязывают узлом; здесь узел заменён косым загибом короткого конца, потому что дальше всё держат обёртки.', 'A traditional model folded in China and Japan from long paper strips; Gilad Aharoni’s database marks it as traditional, for example in Gay Merrill Gross’s book “Origami — Easy-to-Make Paper Creations” (p. 92). The start of the strip is usually tied in a knot; here the knot is replaced by a slanted fold of the short end, because the wraps hold everything afterwards.'), sources: ['lucky-star-gross', 'lucky-stars-dirk'] },
  catalog: {
    category: 'new-year',
    tags: ['star', 'strip', 'decoration', 'jar'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.strip-folding', 'origami.inflate'],
  },
  paper: { shape: 'strip', ratio: 25.0998, sizeCm: [25, 30], front: 'paper.gold', back: 'paper.gold', kinds: ['printer', 'kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: L.through(P.paper(0.012945113924, 0.000000000000), P.paper(0.000000000000, 0.039840964012)), moving: P.paper(0.003236278481, 0.009960241003) })],
      say: bi('Положите полоску лицевой стороной вверх, длинной стороной к себе. Загните левый конец вверх по косой линии, которая идёт от нижнего края к левому верхнему углу, так чтобы получился маленький треугольник.', 'Lay the strip face up with a long edge towards you. Fold the left end over along a slanting line that runs from the bottom edge to the upper left corner, so that a small triangle forms.'),
      check: bi('Конец полоски стал косым, верхний левый угол заострился, а загнутый треугольник лежит внутри полоски и не выступает за её края.', 'The end of the strip is now slanted: the upper left corner is sharp, and the folded triangle lies inside the strip without sticking out past its edges.'),
    },
    {
      do: [mountain({ line: L.through(P.paper(0.054836382560, 0.000000000000), P.paper(0.067781496484, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) })],
      say: bi('Отогните длинную часть полоски назад, за начало, по косой линии, которая идёт от нижнего края вверх и вправо под тем же наклоном, что и первый сгиб, но в другую сторону. Сгиб начинается на нижнем крае на расстоянии, равном длине косого края.', 'Fold the long part of the strip back, behind the start, along a slanting line that runs up and to the right from the bottom edge at the same slope as the first fold but the other way. The fold starts on the bottom edge at a distance equal to the length of the slanted edge.'),
      check: bi('Начало полоски стало трапецией с коротким основанием внизу, а длинная часть полоски уходит за неё вверх и влево.', 'The start of the strip is now a trapezoid with its short base at the bottom, and the long part of the strip goes up and to the left behind it.'),
      mistakes: [{ do: [mountain({ line: L.through(P.paper(0.054836382560, 0.000000000000), P.paper(0.054836382560, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) })], why: bi('Полоску сложили строго поперёк, и начало получилось не трапецией: длинная часть легла назад вдоль самой себя, а не ушла вверх и влево. Звезда соберётся, только если каждый сгиб идёт косо по краю пятиугольника, под углом 72° к краю полоски.', 'The strip was folded straight across, so the start is a rectangle instead of a trapezoid. The star forms only if every fold runs along an edge of the pentagon, at a slant of 72° to the edge of the strip.') }],
    },
    {
      do: [mountain({ line: L.through(P.paper(0.122617879044, 0.000000000000), P.paper(0.109672765120, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) })],
      say: bi('Снова отогните длинную часть назад, по краю уже сложенной фигуры. Полоска обходит фигуру, и её край ложится точно по краю пятиугольника.', 'Again fold the long part back, along the edge of the shape you have folded. The strip goes round the shape, and its edge lies exactly along an edge of the pentagon.'),
      check: bi('Сложенная часть стала правильным пятиугольником, а полоска выходит из-под него по одной стороне.', 'The folded part is now a regular pentagon, and the strip comes out from under it along one side.'),
    },
    {
      do: [mountain({ line: L.through(P.paper(0.164509147679, 0.000000000000), P.paper(0.177454261604, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.232290644163, 0.000000000000), P.paper(0.219345530239, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.274181912799, 0.000000000000), P.paper(0.287127026723, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.341963409283, 0.000000000000), P.paper(0.329018295359, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.383854677918, 0.000000000000), P.paper(0.396799791843, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.451636174402, 0.000000000000), P.paper(0.438691060478, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.493527443038, 0.000000000000), P.paper(0.506472556962, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.561308939522, 0.000000000000), P.paper(0.548363825598, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.603200208157, 0.000000000000), P.paper(0.616145322082, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.670981704641, 0.000000000000), P.paper(0.658036590717, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.712872973277, 0.000000000000), P.paper(0.725818087201, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.780654469761, 0.000000000000), P.paper(0.767709355837, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.822545738396, 0.000000000000), P.paper(0.835490852321, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.890327234880, 0.000000000000), P.paper(0.877382120956, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) }), mountain({ line: L.through(P.paper(0.932218503516, 0.000000000000), P.paper(0.945163617440, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) })],
      say: bi('Продолжайте оборачивать полоску вокруг пятиугольника: каждый раз отгибайте её назад по ближайшему краю, не перекручивая и не натягивая слишком туго. Обёрток понадобится около пятнадцати.', 'Keep wrapping the strip round the pentagon: each time fold it back along the nearest edge, without twisting it or pulling it too tight. You will need about fifteen wraps.'),
      check: bi('Пятиугольник стал толще, его стороны ровные, а от полоски остался короткий хвостик.', 'The pentagon has grown thicker, its sides are even, and only a short tail of the strip is left.'),
    },
    {
      do: [mountain({ line: L.through(P.paper(1.000000000000, 0.000000000000), P.paper(0.987054886076, 0.039840964012)), moving: P.paper(0.998000000000, 0.031872771209) })],
      say: bi('Загните хвостик по последнему краю и заправьте его кончик под ближайший слой, чтобы он не торчал.', 'Fold the tail along the last edge and tuck its tip under the nearest layer, so that it does not stick out.'),
      check: bi('Получился плотный ровный пятиугольник, из которого не выступает ни один конец. Чтобы он стал звездой, надавите ногтем на середину каждой стороны по очереди: стороны вдавятся внутрь, а углы превратятся в пять объёмных лучей.', 'The result is a firm, even pentagon with no ends sticking out. To turn it into a star, press the middle of each side with a fingernail in turn: the sides dent inwards, and the corners become five puffy points.'),
    },
  ],
  final: { shaping: [{ kind: 'puff', height: 0.6, dent: 0.3 }], view: { yaw: 20, pitch: 35 } },
  expect: {
    flat: { silhouette: [[0, 0.0398], [0.0339, 0.0645], [0.0678, 0.0398], [0.0548, 0], [0.0129, 0]], tol: 0.01 },
  },
};
