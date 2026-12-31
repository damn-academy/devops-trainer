// Shark (shark): pass 2 of the animals category. A kite whose wide end is
// narrowed so that one corner crosses the axis and stands out as the dorsal
// fin; folded in half with the axis as the belly, its narrowed end is turned
// up into a tall tail by an inside reverse fold, and the sharp end stays a
// long pointed snout. The L.now segment is in the frame of step 6 (the belly
// runs along y = 0.7758, the tail end on the left, the snout on the right).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';
import { KITE, courseOrigin, designNote2, square } from './_kit';

const TR = P.corner('tr');
// The narrowing creases of the wide end: from the blunt corner at 11.25° to the axis.
const C = Math.cos((33.75 * Math.PI) / 180), S = Math.sin((33.75 * Math.PI) / 180);

export const shark: ModelDef = {
  id: 'origami.model.shark',
  title: bi('Акула', 'Shark'),
  blurb: bi('Акула с острым рылом, треугольным спинным плавником и высоким хвостом.', 'A shark with a pointed snout, a triangular dorsal fin and a tall tail.'),
  origin: courseOrigin('Модель курса damn.academy.', 'A damn.academy course model.'),
  catalog: { category: 'animals', tags: ['shark', 'sea', 'fish'], occasions: ['children'], sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.valley', 'origami.mountain', 'origami.inside-reverse'] },
  paper: square('paper.dark-grey', ['kami'], [15, 25], 'paper.dark-grey'),
  difficulty: 2,
  minutes: 12,
  designNote: designNote2(
    'Модель придумана для курса во втором проходе категории, когда в каталог вернули полные фигуры. Широкий конец воздушного змея сужают так, что угол одного клапана переходит через ось и выступает за край: после складывания пополам он становится спинным плавником. Узкий конец обратной складкой поднимается в высокий хвост, а острый конец остаётся длинным рылом. С дельфином курса модель делит начало, но у акулы нет клюва и хвост выше. Положение каждой линии подобрано на движке курса, пока силуэт не стал похож на акулу, а все шаги не прошли тест складываемости.',
    'Designed for the course in the second pass of the category, when full bodies came back to the catalogue. The wide end of the kite is narrowed so that the corner of one flap crosses the axis and sticks out past the edge: once the model is folded in half, that corner becomes the dorsal fin. A reverse fold raises the narrow end into a tall tail, and the sharp end stays a long snout. The model starts like the course dolphin, but the shark has no beak and a taller tail. The place of every line was tuned on the course engine until the silhouette looked like a shark and every step passed the fold test.',
  ),
  steps: [
    ...KITE,
    {
      do: [
        valley({ line: O1(TR, P.paper(1 - 0.5 * C, 1 - 0.5 * S)), moving: P.paper(0.97, 0.85), layers: 'all' }),
        valley({ line: O1(TR, P.paper(1 - 0.5 * S, 1 - 0.5 * C)), moving: P.paper(0.85, 0.97), layers: 'all' }),
      ],
      say: bi(
        'Сузьте тупой конец змея: сначала сложите правый край вместе со всеми слоями по линии, которая начинается в тупом углу и идёт чуть в стороне от оси. Край перейдёт через ось, и угол клапана выступит за противоположный край. Затем так же сложите левый край к оси.',
        'Narrow the blunt end of the kite: first fold the right edge with every layer along a line that starts at the blunt corner and runs just beside the axis. The edge crosses the axis, and the corner of the flap sticks out past the opposite edge. Then fold the left edge to the axis in the same way.',
      ),
      check: bi('Тупой конец стал острым, а с одной стороны за край выступает небольшой треугольник: это будущий плавник.', 'The blunt end has become sharp, and a small triangle sticks out past the edge on one side: this is the future fin.'),
    },
    {
      do: [mountain({ line: L.diag('a'), moving: P.paper(0.3, 0.6), layers: 'all' }), rotate({ deg: 180 })],
      say: bi(
        'Сложите модель пополам по оси горой и положите её сгибом вниз, суженным концом влево. Сгиб станет брюхом акулы, а выступающий треугольник встанет над спиной плавником.',
        'Mountain-fold the model in half along the axis and lay it with the fold at the bottom and the narrowed end on the left. The fold becomes the shark’s belly, and the triangle that sticks out stands above the back as the fin.',
      ),
      check: bi('Снизу проходит ровный сгиб, а над спиной торчит острый плавник.', 'A straight fold runs along the bottom, and a pointed fin stands above the back.'),
    },
    {
      do: [insideReverse({ line: L.now([-0.05, 0.7758], [-0.1366, 0.8258]), moving: TR })],
      say: bi('Выверните левый конец вверх обратной складкой внутрь: чуть раскройте половины, продавите конец между ними по наклонной линии и снова сложите. Конец встанет высоким хвостом, наклонённым назад.', 'Inside-reverse fold the left end upward: open the halves a little, push the end in between them along the slanted line and close them again. The end stands up as a tall tail leaning back.'),
      check: bi('Хвост поднимается выше плавника и наклонён назад, а его слои спрятаны между половинами тела.', 'The tail rises higher than the fin and leans back, and its layers are hidden between the halves of the body.'),
    },
  ],
  expect: { flat: { silhouette: [[1, 0.7758], [0.5412, 0.9659], [0.2242, 0.9028], [0.127, 1], [-0.1203, 0.8976], [-0.2321, 1.0912], [-0.2022, 0.8637], [-0.0501, 0.7758]] } },
};
