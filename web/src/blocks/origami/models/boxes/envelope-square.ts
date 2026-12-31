import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O2, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A square envelope that closes without glue. Two opposite corners (tl, br)
// go to the centre and make the sides, the corner bl goes to the centre and
// makes the bottom, the top half folds down along the other diagonal, and its
// tip, which hangs below the bottom edge, wraps round that edge to the back.
// The wrap holds the envelope shut. The result is a 2 : 1 rectangle,
// √2/2 by √2/4 of the sheet side.

export const envelopeSquare: ModelDef = {
  id: 'origami.model.envelope-square',
  title: bi('Квадратный конверт', 'Square-sheet envelope'),
  blurb: bi(
    'Конверт из квадрата, который закрывается без клея: кончик клапана обхватывает нижний край и держит его.',
    'An envelope from a square that closes without glue: the tip of the flap wraps round the bottom edge and holds it.',
  ),
  origin: {
    kind: 'course',
    note: bi('Квадратный конверт собран для курса из простых приёмов традиционных конвертов, но модели с такой последовательностью сгибов в базе Гилада Аарони нет.', 'The square envelope was put together for the course from simple moves of traditional envelopes; Gilad Aharoni’s database has no model with this sequence.'),
    sources: ['gilad-envelope'],
  },
  designNote: bi(
    'Модель курса. Мы собрали её из самых простых приёмов: три угла в центр, сгиб пополам по второй диагонали и обхват нижнего края кончиком верхнего клапана, который заменяет клей. В базе Гилада Аарони много традиционных конвертов из квадрата, и эти приёмы встречаются в них по отдельности; модели с тем же порядком складок мы там не нашли, поэтому называем конверт своим.',
    'A course model. We built it from the simplest moves: three corners to the centre, a fold in half along the other diagonal, and the tip of the top flap wrapped round the bottom edge in place of glue. Gilad Aharoni’s database has many traditional envelopes from a square and these moves appear in them separately; we found no model with the same sequence there, so we call this envelope our own.',
  ),
  catalog: { category: 'boxes', tags: ['envelope', 'letter', 'card'], occasions: ['birthday', 'valentine', 'new-year', 'gift-wrap'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.lock'] },
  paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.blue', back: 'paper.white', kinds: ['kami', 'printer', 'kraft'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('tl'), layers: 'all', name: 'diag-a' })],
      say: bi(
        'Положите квадрат белой стороной вверх. Сложите его пополам по диагонали, соединив левый нижний угол с правым верхним, прогладьте и разверните.',
        'Lay the square white side up. Fold it in half along the diagonal that joins the bottom left corner to the top right one, crease and unfold.',
      ),
      check: bi('Через лист от угла к углу идёт одна диагональная складка.', 'One diagonal crease runs across the sheet from corner to corner.'),
    },
    {
      do: [
        valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl'), name: 'e-tl' }),
        valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), name: 'e-br' }),
      ],
      say: bi(
        'Загните в центр листа два угла, через которые складка не проходит. Это боковые стенки конверта.',
        'Fold to the centre of the sheet the two corners the crease does not pass through. These are the sides of the envelope.',
      ),
      check: bi('Острия двух углов встретились в центре на диагональной складке.', 'The tips of the two corners meet at the centre on the diagonal crease.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), name: 'e-bl' })],
      say: bi(
        'Загните в центр нижний угол, который лежит на диагональной складке. Это дно конверта.',
        'Fold to the centre the bottom corner that lies on the diagonal crease. This is the bottom of the envelope.',
      ),
      check: bi('Три угла сходятся в центре, а четвёртый, верхний, остаётся открытым.', 'Three corners meet at the centre, and the fourth, the top one, stays open.'),
    },
    {
      do: [valley({ line: O4(P.center(), L.crease('diag-a')), moving: P.corner('tr') })],
      say: bi(
        'Вложите письмо или открытку. Сложите верхнюю половину вниз по линии, которая проходит через центр поперёк диагональной складки: верхний угол опустится ниже нижнего края конверта.',
        'Put in the letter or card. Fold the top half down along the line that passes through the centre across the diagonal crease: the top corner drops below the bottom edge of the envelope.',
      ),
      check: bi('Из-под нижнего края торчит треугольный кончик верхнего клапана.', 'The triangular tip of the top flap sticks out below the bottom edge.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })],
          why: bi(
            'Верхний угол загнули только до центра, как остальные. Конверт выглядит закрытым, но ничего его не держит: разверните угол и сложите всю верхнюю половину по линии через центр.',
            'The top corner was folded only to the centre, like the others. The envelope looks closed but nothing holds it: unfold the corner and fold the whole top half along the line through the centre.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: L.crease('e-bl'), moving: P.corner('tr'), layers: 'all' }), rotate({ deg: 45 })],
      say: bi(
        'Загните торчащий кончик горой назад, вокруг нижнего края конверта, и плотно прогладьте. Кончик обхватывает край и держит конверт закрытым. Поверните конверт так, чтобы длинные стороны были сверху и снизу.',
        'Mountain-fold the protruding tip back round the bottom edge of the envelope and crease it firmly. The tip wraps the edge and keeps the envelope shut. Turn the envelope so that its long sides are at the top and bottom.',
      ),
      check: bi('Спереди получился ровный прямоугольник, вдвое длиннее своей высоты, а кончик клапана лежит на обороте.', 'The front is a neat rectangle twice as long as it is high, and the tip of the flap lies on the back.'),
    },
  ],
  final: { view: { yaw: 0, pitch: 0 } },
  expect: {
    // Hand check: the sides end on the lines y − x = ±1/2, the bottom on
    // x + y = 1/2 and the top on the fold x + y = 1: a rectangle with corners
    // (0, 1/2), (1/2, 0), (3/4, 1/4), (1/4, 3/4), sides √2/2 and √2/4. The last
    // turn of 45° about (3/8, 3/8) lays it flat: x ∈ [0.0214, 0.7286],
    // y ∈ [0.1982, 0.5518].
    flat: { silhouette: [[0.0214, 0.1982], [0.7286, 0.1982], [0.7286, 0.5518], [0.0214, 0.5518]], tol: 0.01 },
  },
};
