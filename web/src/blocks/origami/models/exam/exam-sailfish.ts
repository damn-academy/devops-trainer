// Exam model: a sailfish in profile from a kite folded in half, with the tail
// raised by an inside reverse fold and the bill made by a crimp: the folded axis is the belly, so the tail
// can only rise between the two halves of the body. Hidden from the catalogue (R-P14-1); used by
// the final exam, part A (predict three steps in a row, see roles.ts).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { crimp, foldUnfold, insideReverse, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2, O3, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

const R2 = Math.SQRT2;
const AXIS = L.through(P.corner('bl'), P.corner('tr'));
// The tail line goes through the flap tips on the axis, (√2/2, √2/2), and the point
// of the top edge at x = 2√2 − 2, so that it leans at 67.5° and the tail comes out
// pointing straight up.
const TAIL_LINE = O1(P.corner('tl'), P.now(2 * R2 - 2, 1));

export const examSailfish: ModelDef = {
  id: 'origami.model.exam-sailfish',
  title: bi('Рыба-парусник', 'Sailfish'),
  blurb: bi(
    'Рыба показана в профиль: двойная обратная складка превращает острый угол «воздушного змея» в тонкий нос-меч под головой, тело поднимается высоким парусом, а хвост встаёт внутренней обратной складкой.',
    'A fish in profile: a crimp turns the sharp corner of the kite into a thin sword bill under the head, the body rises as a tall sail, and the tail stands up with an inside reverse fold.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для экзамена курса.', 'Designed for the course exam.'), sources: [] },
  designNote: bi(
    'Модель построена от базовой формы «воздушный змей», сложенной пополам по оси: острый угол в 22,5° дал нос, а хвост поднят внутренней обратной складкой по линии под углом 67,5° к оси. Двойная обратная складка выводит нос тонким мечом из-под тупой головы, а после поворота ось ложится горизонтально и тело встаёт парусом. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'Built from the kite base folded in half along its axis: the 22.5° corner gives the bill, and the tail is raised with an inside reverse fold along a line at 67.5° to the axis. A crimp of two parallel reverse folds brings the bill out as a thin sword under a blunt head, and a final turn lays the axis horizontally so that the body stands up like a sail. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
  ),
  catalog: {
    category: 'animals', hidden: true, tags: ['exam', 'fish', 'sea', 'kite'], occasions: ['children'],
    sheets: 1, bases: ['origami.base.kite'], techniques: ['origami.mountain', 'origami.inside-reverse', 'origami.crimp'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 10,
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('tl'), P.corner('br')), moving: P.corner('tl'), as: 'valley' })],
      say: bi(
        'Положите лист белой стороной вверх, сложите его пополам по диагонали, совместив левый верхний угол с правым нижним, и разверните. Сгиб от левого нижнего угла к правому верхнему станет осью рыбы.',
        'Lay the sheet white side up, fold it in half along the diagonal, bringing the top left corner to the bottom right one, and unfold. The crease from the bottom left corner to the top right one becomes the fish’s axis.',
      ),
      check: bi('Через лист проходит один диагональный сгиб долиной.', 'One diagonal valley crease runs across the sheet.'),
    },
    {
      do: [
        valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
        valley({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
      ],
      say: bi(
        'Согните долиной левый и нижний края к диагональному сгибу, чтобы получилась базовая форма «воздушный змей» с острым углом слева внизу.',
        'Valley-fold the left and bottom edges to the diagonal crease to make a kite base with its sharp corner at the bottom left.',
      ),
      check: bi('Края клапанов сошлись на оси без щели, и змей симметричен относительно неё.', 'The edges of the flaps meet on the axis without a gap, and the kite is symmetric about it.'),
      mistakes: [
        {
          do: [valley({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') })],
          why: bi('К оси сложен только левый край. Сложите к оси и нижний край, иначе рыба выйдет кривой.', 'Only the left edge is folded to the axis. Fold the bottom edge to the axis too, or the fish comes out crooked.'),
        },
        {
          do: [
            mountain({ line: O3(L.edge('left'), AXIS), moving: P.corner('tl') }),
            mountain({ line: O3(L.edge('bottom'), AXIS), moving: P.corner('br') }),
          ],
          why: bi('Края согнуты назад, горой. Змей получился той же формы, но цветные клапаны оказались сзади, и следующий сгиб ляжет неправильно.', 'The edges are mountain-folded behind. The kite has the same outline, but the coloured flaps are at the back and the next fold goes wrong.'),
        },
      ],
    },
    {
      do: [mountain({ line: AXIS, moving: P.mid('right') })],
      say: bi(
        'Согните змея пополам по оси горой, убрав нижнюю половину назад. Теперь перед вами рыба в профиль: острый угол стал носом, а верхний край стал спинным плавником.',
        'Mountain-fold the kite in half along its axis, taking the lower half behind. You now see the fish in profile: the sharp corner is the bill, and the top edge is the dorsal fin.',
      ),
      check: bi('Обе половины змея совпали, сложенная ось стала нижним краем рыбы, а над ней виден высокий треугольник плавника.', 'Both halves of the kite coincide, the folded axis is the bottom edge of the fish, and a tall triangle of fin rises above it.'),
      mistakes: [
        {
          do: [mountain({ line: O4(P.center(), AXIS), moving: P.corner('tr') })],
          why: bi('Змей сложен поперёк, а не вдоль оси, и тупой угол лёг на острый. Разверните змея и сложите его по самой оси.', 'The kite is folded across instead of along its axis, and the blunt corner lies on the sharp one. Unfold and fold along the axis itself.'),
        },
      ],
    },
    {
      do: [insideReverse({ line: TAIL_LINE, moving: P.corner('tr') })],
      say: bi(
        'Вогните хвост внутрь обратной складкой по линии, которая идёт под углом от кончиков клапанов на оси к верхнему краю. Сложенная ось хвоста вдавливается между половинами тела, и хвост встаёт вверх, спрятав свои слои между слоями тела.',
        'Inside-reverse-fold the tail along the line that runs at an angle from the tips of the flaps on the axis to the top edge. The folded axis of the tail is pushed in between the halves of the body, and the tail stands straight up with its layers between the layers of the body.',
      ),
      check: bi('Хвост стоит вертикально и поднимается над верхним краем рыбы, а его слои лежат между слоями тела.', 'The tail stands vertically and rises above the top edge of the fish, and its layers lie between the layers of the body.'),
      mistakes: [
        {
          do: [insideReverse({ line: O1(P.corner('tl'), P.now(0.92, 1)), moving: P.corner('tr') })],
          why: bi('Линия хвоста почти поперёк тела, и хвост завалился назад. Линию нужно вести к точке верхнего края, которая отстоит от хвоста дальше.', 'The tail line runs almost across the body, so the tail falls back. Run the line to a point of the top edge further from the tail.'),
        },
        {
          do: [insideReverse({ line: O4(P.corner('tl'), AXIS), moving: P.corner('tr') })],
          why: bi('Линия прошла поперёк оси, и хвост лёг на тело, не поднявшись над ним. Линия хвоста должна идти наклонно, к точке верхнего края ближе к хвосту.', 'The line runs across the axis, and the tail lies on the body without rising above it. The tail line leans: it goes to a point of the top edge closer to the tail.'),
        },
      ],
    },
    {
      do: [crimp({ moving: P.corner('bl'), lineA: L.now([0.30, 0.30], [0.02, 0.62]), lineB: L.now([0.37, 0.37], [0.09, 0.69]) })],
      say: bi(
        'Сложите на переднем конце через все слои двойную обратную складку: сделайте рядом две параллельные обратные складки, первую внутрь, а вторую наружу. Острый конец выходит из-под головы тонким прямым носом-мечом, а голова над ним становится тупой.',
        'Crimp the front end through all layers: make two parallel reverse folds side by side, the first inward and the second outward. The sharp end now comes out from under the head as a thin straight sword bill, and the head above it becomes blunt.',
      ),
      check: bi('Нос лежит вдоль нижнего края и тянется вперёд, а над ним стоит тупой край головы.', 'The bill lies along the bottom edge and points forward, and the blunt edge of the head stands above it.'),
      mistakes: [
        {
          do: [crimp({ moving: P.corner('bl'), lineA: L.now([0.30, 0.30], [0.02, 0.62]), lineB: L.now([0.37, 0.37], [0.02, 0.62]) })],
          why: bi('Линии двойной обратной складки сходятся, и нос загнулся вниз, как клюв. Если вести обе складки параллельно, нос останется прямым.', 'The crimp lines meet, so the bill bends down like a beak. Keep the two folds of the crimp parallel, and the bill stays straight.'),
        },
      ],
    },
    {
      do: [rotate({ deg: -45 })],
      say: bi('Поверните рыбу так, чтобы сложенная ось легла горизонтально: нос смотрит влево, высокий треугольник тела поднимается парусом над спиной, а хвост стоит справа.', 'Turn the fish so that the folded axis lies horizontally: the bill points left, the tall triangle of the body rises like a sail above the back, and the tail stands on the right.'),
    },
  ],
  // The outline after the crimp and the turn, read from the engine and compared with the picture.
  expect: {
    flat: { silhouette: [[0.3229, 0.5287], [0.7007, 0.5287], [0.9935, 0.65], [0.9935, 0.8216], [0.9078, 0.7358], [0.7007, 0.9429], [0.2388, 0.7516], [0.2323, 0.6541], [-0.1022, 0.5156], [0.322, 0.5156]], tol: 0.01 },
  },
};
