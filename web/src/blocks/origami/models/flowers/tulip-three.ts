import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const tulipThree: ModelDef = {
  id: 'origami.model.tulip-three',
  title: bi('Тюльпан с тремя лепестками', 'Three-petal tulip'),
  blurb: bi('Головка тюльпана из одного квадрата за пять сгибов: два угла треугольника поднимаются вверх и становятся крайними лепестками.', 'A tulip head from one square in five folds: two corners of a triangle are raised and become the outer petals.'),
  origin: { kind: 'course', note: bi('Тюльпан из треугольника с поднятыми углами складывают в детских кружках повсюду, но первоисточник этой последовательности установить не удалось, поэтому модель помечена как составленная для курса.', 'The tulip from a triangle with raised corners is folded in children’s clubs everywhere, but the source of this exact sequence could not be established, so the model is marked as composed for the course.'), sources: [] },
  catalog: { category: 'flowers', tags: ['flower', 'tulip', 'children', 'spring'], occasions: ['children'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'printer'] },
  designNote: bi('Квадрат складывается в треугольник, и его нижние углы поднимаются по линиям, которые идут из середины сгиба чуть круче диагонали. Поэтому кончики углов расходятся по сторонам от вершины и вместе с ней дают три лепестка, а выступы по бокам и нижний кончик убираются назад, чтобы головка стала округлой. Похожий «очень простой тюльпан» Мивакити опубликовал в 1964 году. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).', 'The square is folded into a triangle, and its bottom corners are raised along lines that run from the middle of the fold slightly steeper than the diagonal. The tips of the corners therefore stand apart on both sides of the top point and together with it form three petals, while the side points and the bottom tip are folded behind so the head becomes rounded. A similar “very simple tulip” was published by Miyawaki in 1964. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).'),
  difficulty: 1,
  minutes: 5,
  steps: [
    { do: [valley({ line: L.diag('b'), moving: P.corner('tr') })], say: bi('Сложите квадрат пополам по диагонали красной стороной наружу, чтобы получился треугольник.', 'Fold the square in half along the diagonal, red side out, to make a triangle.'), check: bi('Перед вами красный треугольник, и все его углы точно совпали.', 'You have a red triangle, and its corners meet exactly.') },
    { do: [rotate({ deg: -135 })], say: bi('Поверните треугольник длинным сгибом вниз, прямым углом вверх.', 'Turn the triangle so the long fold is at the bottom and the right angle points up.') },
    { do: [valley({ line: O1(P.center(), P.paper(0, 0.6)), moving: P.corner('tl'), layers: 'all' }), valley({ line: O1(P.center(), P.paper(0.6, 0)), moving: P.corner('br'), layers: 'all' })], say: bi('Поднимите левый нижний угол вверх по линии, которая начинается в середине нижнего сгиба и идёт чуть круче диагонали, а затем так же поднимите правый угол.', 'Raise the bottom left corner along a line that starts at the middle of the bottom fold and runs slightly steeper than the diagonal, then raise the right corner the same way.'), check: bi('Кончики поднятых углов торчат по сторонам от верхней вершины, и вместе с ней получились три лепестка.', 'The tips of the raised corners stick out on both sides of the top point, and together with it they make three petals.') },
    { do: [mountain({ line: L.now([0.14, 0.6], [0.14, 1.0]), moving: P.now(0.09, 0.78), layers: 'all' }), mountain({ line: L.now([0.86, 0.6], [0.86, 1.0]), moving: P.now(0.91, 0.78), layers: 'all' })], say: bi('Отогните назад выступы, которые остались по бокам головки, по вертикальным линиям.', 'Fold the points left at the sides of the head behind along vertical lines.'), check: bi('Бока головки стали прямыми, а лепестки наверху остались на месте.', 'The sides of the head are now straight, and the petals at the top stay in place.') },
    { do: [mountain({ line: L.now([0.3, 0.6], [0.7, 0.6]), moving: P.now(0.5, 0.53), layers: 'all' })], say: bi('Отогните нижний кончик назад по горизонтальной линии, чтобы низ головки стал плоским.', 'Fold the bottom tip behind along a horizontal line so the bottom of the head becomes flat.'), check: bi('Головка тюльпана готова: три красных лепестка вверху и ровный низ.', 'The tulip head is finished: three red petals at the top and a flat bottom.') },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: [[0.14, 0.74], [0.35, 0.6], [0.65, 0.6], [0.86, 0.74], [0.86, 0.9389], [0.772, 1.1527], [0.708, 0.9991], [0.5, 1.2071], [0.292, 0.9991], [0.228, 1.1527], [0.14, 0.9389]], tol: 0.01 } },
};
