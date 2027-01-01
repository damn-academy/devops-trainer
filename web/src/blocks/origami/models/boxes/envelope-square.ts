import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, rotate, tag, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A square envelope that closes without glue, with a lock in a ring. Three
// corners go to the centre one after another (bl, br, tr); the fourth (tl) is
// the flap: it folds a tenth of the way past the centre and its tip is tucked
// under the first flap, so the first flap lies over the fourth and the fourth
// over the third. The 3D picture shows the envelope open, the white flap
// raised over the blue pocket.

export const envelopeSquare: ModelDef = {
  id: 'origami.model.envelope-square',
  title: bi('Квадратный конверт', 'Square-sheet envelope'),
  blurb: bi(
    'Конверт из квадрата, который закрывается без клея: четыре угла сходятся к центру, а последний заправляется под первый и замыкает замок по кругу.',
    'An envelope from a square that closes without glue: four corners meet at the centre, and the last one is tucked under the first and closes the lock in a ring.',
  ),
  origin: {
    kind: 'course',
    note: bi('Квадратный конверт собран для курса из простых приёмов традиционных конвертов: углы к центру и замок по кругу.', 'The square envelope was put together for the course from simple moves of traditional envelopes: corners to the centre and a lock in a ring.'),
    sources: ['gilad-envelope'],
  },
  designNote: bi(
    'Три угла доходят до центра, а четвёртый угол, клапан, заходит за центр на десятую часть диагонали и заправляется под первый угол. Первый клапан лежит поверх четвёртого, четвёртый поверх третьего, и замок держится по кругу, как у тато. Конверты из четырёх углов, сложенных к центру, традиционны. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com): таких конвертов в ней много, но модели с таким заходом клапана не нашли. Сам приём замка общий, и похожий замок есть у конверта для подарка в этом курсе, где кончик заправляется под нижний клапан глубже. На объёмной картинке конверт показан открытым, с откинутым белым клапаном, каким он бывает, когда в него вкладывают письмо.',
    'Three corners reach the centre, and the fourth corner, the flap, goes a tenth of the diagonal past the centre and is tucked under the first corner. The first flap lies over the fourth, the fourth over the third, and the lock holds in a ring, as in a tato. Envelopes from four corners folded to the centre are traditional. Before publication the model was checked against Gilad Aharoni’s origami database (giladorigami.com): it lists many such envelopes, but no model with this overlap of the flap was found. The lock itself is a common technique, and the gift envelope of this course has a similar lock with its tip tucked deeper under the bottom flap. In 3D the envelope is shown open, its white flap thrown back, as it is when a letter goes in.',
  ),
  catalog: { category: 'boxes', tags: ['envelope', 'letter', 'card'], occasions: ['birthday', 'valentine', 'new-year', 'gift-wrap'], sheets: 1, bases: [], techniques: ['origami.precrease', 'origami.valley', 'origami.mountain', 'origami.lock'] },
  paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.blue', back: 'paper.white', kinds: ['kami', 'printer', 'kraft'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [foldUnfold({ line: L.diag('a'), moving: P.corner('tl'), layers: 'all', name: 'diag-a' }), foldUnfold({ line: L.diag('b'), moving: P.corner('bl'), layers: 'all', name: 'diag-b' })],
      say: bi(
        'Положите квадрат белой стороной вверх. Сложите его пополам по одной диагонали, прогладьте и разверните, затем так же по другой. Диагонали пересекутся в центре листа.',
        'Lay the square white side up. Fold it in half along one diagonal, crease and unfold, then do the same along the other. The diagonals cross at the centre of the sheet.',
      ),
      check: bi('Через лист крестом проходят две диагональные линии сгиба.', 'Two diagonal creases cross the sheet.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl'), name: 'e-bl' })],
      say: bi(
        'Загните левый нижний угол так, чтобы его кончик лёг точно в центр. Загнутый угол станет первым клапаном, и под него потом заправится последний угол.',
        'Fold the bottom left corner so that its tip lands exactly on the centre. This is the first flap, and the last corner will be tucked under it.',
      ),
      check: bi('Кончик угла лежит в точке, где пересекаются диагонали.', 'The tip of the corner lies where the diagonals cross.'),
    },
    {
      do: [
        valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br'), name: 'e-br' }),
        valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr'), name: 'e-tr' }),
      ],
      say: bi(
        'Так же загните в центр правый нижний угол, а за ним правый верхний. Каждый клапан ложится рядом с предыдущим, и их кончики сходятся в центре.',
        'Fold the bottom right corner to the centre in the same way, then the top right one. Each flap lies next to the previous one, and their tips meet at the centre.',
      ),
      check: bi('Три угла сходятся в центре, а левый верхний угол остаётся открытым, и из него получится клапан конверта.', 'Three corners meet at the centre, and the top left corner stays open: this is the flap of the envelope.'),
    },
    {
      do: [
        tag('first-flap', { flapAt: P.now(0.3, 0.4) }),
        valley({ line: O2(P.corner('tl'), P.paper(0.55, 0.45)), moving: P.corner('tl'), layers: 'all', under: 'first-flap', name: 'lid' }),
      ],
      say: bi(
        'Вложите письмо или открытку. Опустите клапан, левый верхний угол, так, чтобы его кончик зашёл за центр на десятую часть пути до противоположного угла, и заправьте кончик под первый клапан. Первый клапан теперь лежит поверх четвёртого, а четвёртый поверх третьего, и замок замкнулся по кругу.',
        'Put in the letter or card. Bring the flap, the top left corner, down so that its tip goes past the centre by a tenth of the way to the opposite corner, and tuck the tip under the first flap. The first flap now lies over the fourth, and the fourth over the third, so the lock closes in a ring.',
      ),
      check: bi('Кончик клапана спрятан под первым клапаном, и конверт не раскрывается, если его потрясти.', 'The tip of the flap is hidden under the first flap, and the envelope does not open when you shake it.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('tl'), P.paper(0.3, 0.7)), moving: P.corner('tl') })],
          why: bi(
            'Клапан загнули слишком мало, и его кончик не дошёл до первого клапана: заправить его некуда, и конверт раскроется. Разверните угол, опустите его за центр и заправьте кончик под первый клапан.',
            'The flap was folded too little, and its tip does not reach the first flap: there is nothing to tuck it under, and the envelope will open. Unfold the corner, bring it past the centre and tuck the tip under the first flap.',
          ),
        },
      ],
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните конверт на столе так, чтобы его края встали ровно по горизонтали и вертикали.', 'Turn the envelope on the table so that its edges run straight across and straight up.'),
      check: bi('Конверт лежит прямоугольником, как почтовый, а его клапаны сходятся крестом.', 'The envelope lies as a rectangle, like a letter envelope, and its flaps meet in a cross.'),
    },
  ],
  final: {
    // The 3D picture shows the envelope open, as it is when the letter goes in: the flap
    // swings back about its fold and lies almost flat, white side up, over the blue pocket.
    shaping: [{ kind: 'hinge', crease: 'lid', angle: 20 }],
    view: { yaw: 90, pitch: 30 },
  },
  expect: {
    // Hand check: three flaps end on the lines x + y = 1/2, x − y = 1/2 and
    // x + y = 3/2, and the flap's fold is y − x = 0.45: a rectangle 0.95/√2 ≈
    // 0.6718 by √2/2 around (0.5125, 0.4875). The last turn of 45° about that
    // point lays it flat: x ∈ [0.1766, 0.8484], y ∈ [0.1339, 0.8411].
    flat: { silhouette: [[0.1766, 0.1339], [0.8484, 0.1339], [0.8484, 0.8411], [0.1766, 0.8411]], tol: 0.01 },
  },
};
