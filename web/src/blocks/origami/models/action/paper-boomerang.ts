import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';

// Paper boomerang from a strip 1 × 1/4. The strip is folded in half lengthwise
// for stiffness, then its right half is folded across a line at 35° to the
// strip, so it turns by 70° and the arms meet at 110°, the angle of a classic
// two-arm boomerang. In 3D the arm tips bend up a little, as they are bent
// by hand before a throw.

const H = 1 / 4; // strip width
const M = 3 / 16; // centre line of the folded strip
const T = (35 * Math.PI) / 180;
// A point on the right arm, after the elbow fold, 0.38 from the elbow: the tip bend crosses the arm there.
const TIP = [0.5 + 0.38 * Math.cos(2 * T), M + 0.38 * Math.sin(2 * T)];

export const paperBoomerang: ModelDef = {
  id: 'origami.model.paper-boomerang',
  title: bi('Бумажный бумеранг', 'Paper boomerang'),
  blurb: bi(
    'Бумеранг из сложенной вдвое полоски: если бросить его плашмя с наклоном, он описывает в воздухе дугу и летит назад.',
    'A boomerang from a strip folded in two: throw it with a tilt, and it curves through the air and comes back.',
  ),
  origin: {
    kind: 'course',
    note: bi('Последовательность складок для этой полоски составлена для курса.', 'The folding sequence for this strip was worked out for the course.'),
    sources: ['gilad-db'],
  },
  designNote: bi(
    'Бумеранг возвращается потому, что вращается в полёте: плечо, которое в этот момент движется вперёд, встречает воздух быстрее, чем плечо, которое движется назад, и подъёмная сила с одной стороны больше, чем с другой. Из-за этого бумеранг кренится и поворачивает по дуге. Два плеча под углом 110\u00a0градусов — привычная форма бумеранга, а сложенная вдвое полоска держит её и не мнётся при броске. Слегка подогнутые вверх концы плеч помогают бумерангу лечь на дугу. В первой версии курса на этом месте был волчок из двойного «блинчика», но в слепой проверке его не узнали: без оси-зубочистки восьмиугольник читается как плоская фигура. Последовательность складок составлена для курса. Перед выпуском модель сравнивают по названию предмета с базой моделей Гилада Аарони (https://www.giladorigami.com); автоматический доступ к базе закрыт, поэтому сверку делает рецензент прав.',
    'A boomerang comes back because it spins in flight: the arm that is moving forwards at a given moment meets the air faster than the arm that is moving backwards, so there is more lift on one side than on the other. The boomerang therefore banks and turns along a curve. Two arms at 110 degrees are the familiar shape of a boomerang, and the strip folded in two holds that shape and does not crumple when thrown. Bending the tips of the arms up slightly helps the boomerang settle onto its curve. In the course’s first version this place held a spinning top from a double blintz, but in the blind check nobody recognised it: without its toothpick axle the octagon reads as a flat shape. The folding sequence was worked out for the course. Before release the model is compared by subject name with the Gilad Aharoni origami database (https://www.giladorigami.com); the database refuses automated access, so the rights reviewer does the comparison.',
  ),
  catalog: { category: 'action', tags: ['boomerang', 'flying', 'throwing', 'physics', 'toy'], occasions: ['children', 'party'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.action-model'] },
  paper: { shape: 'rect', ratio: 4, sizeCm: [7.5, 30], front: 'paper.ochre', back: 'paper.ochre', kinds: ['printer', 'card'] },
  difficulty: 1,
  minutes: 3,
  steps: [
    {
      do: [valley({ line: L.now([0, H / 2], [1, H / 2]), moving: P.corner('bl'), layers: 'all', name: 'long' })],
      say: bi(
        'Положите полоску горизонтально и сложите её пополам вдоль, нижний край к верхнему. Хорошо прогладьте сгиб: двойная полоска будет жёсткой.',
        'Lay the strip landscape and fold it in half lengthwise, bottom edge to top edge. Crease the fold well: the doubled strip will be stiff.',
      ),
      check: bi('Получилась длинная узкая двойная полоска, внизу у неё прямой сгиб.', 'You have a long, narrow double strip with a straight fold along the bottom.'),
    },
    {
      do: [valley({ line: L.now([0.5, M], [0.5 + Math.cos(T), M + Math.sin(T)]), moving: P.now(0.9, M), layers: 'all', name: 'elbow' })],
      say: bi(
        'Загните правую половину полоски вверх и влево по линии, которая проходит через середину полоски под углом 35\u00a0градусов к её краю. Правое плечо повернётся и встанет под углом 110\u00a0градусов к левому.',
        'Fold the right half of the strip up and to the left along a line through the middle of the strip at 35 degrees to its edge. The right arm turns and stands at 110 degrees to the left arm.',
      ),
      check: bi(
        'Полоска стала бумерангом из двух плеч, и угол между ними чуть больше прямого. Чтобы бросить его, слегка подогните концы плеч вверх, возьмите бумеранг за конец плеча, держа его почти вертикально, и резко бросьте вперёд, подкрутив кистью.',
        'The strip has become a boomerang with two arms, and the angle between them is a little more than a right angle. To throw it, bend the tips of the arms up slightly, hold the boomerang by the end of an arm, nearly upright, and throw it forwards sharply with a flick of the wrist.',
      ),
    },
  ],
  final: {
    // Before the throw: the tips of both arms are bent up by 20°, and the boomerang is seen from above at a slant.
    shaping: [
      { kind: 'bend', line: L.now([0.12, 0], [0.12, 1]), angle: 20 },
      { kind: 'bend', line: L.now([TIP[0] - 0.2 * Math.sin(2 * T), TIP[1] + 0.2 * Math.cos(2 * T)], [TIP[0] + 0.2 * Math.sin(2 * T), TIP[1] - 0.2 * Math.cos(2 * T)]), angle: 20 },
    ],
    view: { yaw: 45, pitch: 55 },
    action: { kind: 'fly', frames: [] },
  },
  expect: {
    // Hand check: folded lengthwise, the strip is [0, 1] × [1/8, 1/4]. The elbow line through
    // (0.5, 3/16) at 35° meets the edges at x = 0.5 ∓ (1/16)/tan 35° = 0.4107 and 0.5893; the right
    // arm turns by 70°, so its end centre (1, 3/16) lands at (0.671, 0.657), with its corners
    // 1/8 apart at (0.7297, 0.636) and (0.6123, 0.6787).
    flat: { silhouette: [[0.5893, 0.25], [0.7297, 0.636], [0.6123, 0.6787], [0.4562, 0.25], [0, 0.25], [0, 0.125], [0.4107, 0.125]], tol: 0.01 },
  },
};
