import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { cut, mountain, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// Paper helicopter (whirlybird) from a strip 1 × 1/4, lying on its side: the
// rotor is on the right, the body on the left. A slit along the middle splits
// the right part into two blades; two short cuts from the long edges free the
// sides of the body, which fold in; the left end folds up as the weight; the
// blades fold to opposite sides. In 3D the blades stand out level and the
// helicopter hangs upright, as it falls spinning.

const W = 0.25; // strip width
const R = 0.55; // blade root
const B = 0.45; // top of the body

export const paperHelicopter: ModelDef = {
  id: 'origami.model.paper-helicopter',
  title: bi('Бумажный вертолётик', 'Paper helicopter'),
  blurb: bi(
    'Полоска бумаги с двумя лопастями: если подбросить её повыше, она падает, быстро вращаясь, как кленовое крылатое семечко.',
    'A paper strip with two blades: toss it up high, and it falls spinning fast, like a maple seed.',
  ),
  origin: {
    kind: 'course',
    note: bi(
      'Последовательность складок для этой полоски составлена для курса.',
      'The folding sequence for this strip was worked out for the course.',
    ),
    sources: ['gilad-db', 'nasa-cg'],
  },
  designNote: bi(
    'Лопасти расходятся в разные стороны, поэтому встречный воздух при падении давит на них с разных сторон оси и закручивает игрушку. Утяжелённый низ держит центр тяжести под лопастями, и вертолётик не кувыркается, а падает ровно. Подогнутые бока делают корпус уже и жёстче. Последовательность из одного разреза вдоль, двух коротких надрезов и трёх сгибов составлена для курса. Перед выпуском модель сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав. В первой версии курса на этом месте был тритетрафлексагон, но в слепой проверке его не узнали ни в одном положении: квадрат из четырёх квадратиков читается как сложенная открытка. Вертолётик тоже вращается сам и узнаётся по силуэту.',
    'The blades turn out to opposite sides, so the air rushing past as the toy falls pushes on them on opposite sides of the axis and spins it. The weighted bottom keeps the centre of gravity under the blades, so the helicopter falls steadily instead of tumbling. The folded-in sides make the body narrower and stiffer. The sequence of one slit along the middle, two short cuts and three folds was worked out for the course. Before release the model is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison. In the course’s first version this place held the tritetraflexagon, but in the blind check nobody recognised it in any position: a square of four small squares reads as a folded card. The helicopter also moves by itself and is recognised by its outline.',
  ),
  catalog: { category: 'action', tags: ['helicopter', 'flying', 'spinning', 'physics', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.action-model'] },
  paper: { shape: 'rect', ratio: 4, sizeCm: [5, 20], front: 'paper.orange', back: 'paper.sky', kinds: ['printer', 'kami'], cuts: true },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [cut({ from: P.now(1.01, W / 2), to: P.paper(R, W / 2) })],
      say: bi(
        'Положите полоску горизонтально. Разрежьте её правую часть ровно посередине ширины, от правого края почти до середины длины: разрез кончается на 55 сотых длины от левого края. Две половинки справа станут лопастями.',
        'Lay the strip landscape. Cut its right part along the middle of its width, from the right edge almost to the middle of its length: the cut ends 55 hundredths of the length from the left edge. The two halves on the right become the blades.',
      ),
      check: bi('Справа полоска разделена разрезом на две одинаковые лопасти.', 'On the right the strip is split by the cut into two equal blades.'),
    },
    {
      do: [
        cut({ from: P.now(B, -0.01), to: P.paper(B, W / 4) }),
        cut({ from: P.now(B, W + 0.01), to: P.paper(B, (3 * W) / 4) }),
      ],
      say: bi(
        'Чуть левее конца разреза, на 45 сотых длины от левого края, сделайте два коротких надреза поперёк полоски, с нижнего и с верхнего края, каждый на четверть ширины.',
        'A little to the left of the end of the cut, 45 hundredths of the length from the left edge, make two short cuts across the strip, from the bottom edge and from the top edge, each a quarter of the width long.',
      ),
      check: bi('Между двумя надрезами остаётся целая перемычка шириной в половину полоски.', 'A bridge half the width of the strip stays uncut between the two short cuts.'),
    },
    {
      do: [
        valley({ line: L.now([0, W / 4], [1, W / 4]), moving: P.now(B / 2, 0.005), layers: 'stack' }),
        valley({ line: L.now([0, (3 * W) / 4], [1, (3 * W) / 4]), moving: P.now(B / 2, W - 0.005), layers: 'stack' }),
      ],
      say: bi(
        'Загните к середине нижнюю и верхнюю полоски корпуса, которые отделились надрезами: каждую по линии от конца её надреза до левого края.',
        'Fold the bottom and top strips of the body, which the short cuts have freed, in towards the middle: each along the line from the end of its cut to the left edge.',
      ),
      check: bi('Корпус слева стал вдвое уже лопастей, а края подогнутых полосок встретились посередине.', 'The body on the left is now half as wide as the blades, and the edges of the folded strips meet in the middle.'),
    },
    {
      do: [valley({ line: L.now([0.1, 0], [0.1, W]), moving: P.now(0.02, W / 2), layers: 'all' })],
      say: bi(
        'Загните левый конец корпуса вправо на десятую часть длины полоски. Этот толстый край станет грузиком внизу вертолётика.',
        'Fold the left end of the body to the right by a tenth of the strip’s length. This thick end becomes the weight at the bottom of the helicopter.',
      ),
      check: bi('Левый конец корпуса стал толстым и ровным.', 'The left end of the body is now thick and straight.'),
    },
    {
      do: [
        valley({ line: L.now([R, W / 2], [R, W]), moving: P.now(0.9, (3 * W) / 4), layers: 'stack', name: 'blade-a' }),
        mountain({ line: L.now([R, 0], [R, W / 2]), moving: P.now(0.9, W / 4), layers: 'stack', name: 'blade-b' }),
      ],
      say: bi(
        'Загните верхнюю лопасть к себе, а нижнюю от себя, обе по линии через конец разреза. Чтобы вертолётик полетел, раскройте лопасти под прямым углом к корпусу, поднимите его за грузик повыше и отпустите: он закружится и плавно опустится на пол.',
        'Fold the top blade towards you and the bottom blade away from you, both along the line through the end of the cut. To fly the helicopter, open the blades at a right angle to the body, hold it up high by the weight and let go: it spins and drifts gently to the floor.',
      ),
      check: bi('Лопасти лежат по разные стороны корпуса, и их концы доходят до грузика.', 'The blades lie on opposite sides of the body, and their ends reach the weight.'),
    },
  ],
  final: {
    // The moment of flight: both blades stand level, out to opposite sides, and the body hangs below them.
    shaping: [
      { kind: 'hinge', crease: 'blade-a', angle: 90 },
      { kind: 'hinge', crease: 'blade-b', angle: 90 },
      { kind: 'stand', up: { from: P.paper(0.2, W / 2), to: P.paper(0.4, W / 2) } },
    ],
    view: { yaw: 30, pitch: 70 },
    action: { kind: 'spin', frames: [] },
  },
  expect: {
    // Hand check: the body is x 0.1 to 0.55 after the weight folds up; the blades, each half
    // the strip wide and 0.45 long, fold about x = 0.55 onto the body and reach x = 0.1, so
    // the outline is [0.1, 0.55] × [0, 1/4].
    flat: { silhouette: [[0.1, 0], [0.55, 0], [0.55, 0.25], [0.1, 0.25]], tol: 0.01 },
  },
};
