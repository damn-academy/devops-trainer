// The cicada (semi): a triangle, its side corners folded up to the top, the
// flaps folded down as wings, two layers of the top corner folded down as the
// head and the sides folded behind. The earliest known source is Gui Shaole's
// book of 1914 (Public Paperfolding History Project).
//
// Frame after the 45° turn: the triangle's fold is along y = 0.5 and its top
// at (0.5, 1.2071). The side corners fold along y = 0.98 − x and
// y = x − 0.02 and stop 0.02 short of the top, so the flaps lie with a hairline
// gap at x = 0.48 and x = 0.52. The wings fold along the lines from
// (0.48, 0.88) to (0.27, 0.977) and from (0.52, 0.88) to (0.73, 0.977). The
// head layers fold at y = 1.05 and y = 1.12, and the sides go behind at
// x = 0.22 and x = 0.78.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { mountain, rotate, valley } from '../../../../engine/fold/ops';
import { L, P } from '../../../../engine/fold/refs';
import { st, traditional } from './_kit';

const WL = L.now([0.48, 0.88], [0.27, 0.977]);
const WR = L.now([0.52, 0.88], [0.73, 0.977]);

export const cicada: ModelDef = {
  id: 'origami.model.cicada',
  title: bi('Цикада', 'Cicada'),
  blurb: bi('Цикада с широко расставленными крыльями и маленькой головой, одна из первых моделей, которую складывают японские дети.', 'A cicada with spread wings and a small head, one of the first models Japanese children fold.'),
  origin: traditional(
    'Самый ранний известный источник с цикадой — книга Гуй Шаоле 1914 года. Модель давно складывают в Японии и Китае, и её автор неизвестен.',
    'The earliest known source showing the cicada is Gui Shaole’s book of 1914. The model has long been folded in Japan and China, and its author is unknown.',
    ['pphp-cicada'],
  ),
  catalog: { category: 'traditional', tags: ['cicada', 'insect', 'animal', 'japan'], occasions: ['children'], sheets: 1, techniques: ['origami.valley', 'origami.mountain'] },
  paper: { shape: 'square', sizeCm: [15, 15], front: 'paper.white', back: 'paper.brown', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    st(rotate({ deg: 45 }), ['Положите квадрат белой стороной вверх и поверните его углом к себе.', 'Lay the square white side up and turn it with a corner towards you.']),
    st(
      valley({ line: L.diag('b'), moving: P.corner('bl') }),
      ['Сложите лист пополам от нижнего угла к верхнему, чтобы получился треугольник.', 'Fold the sheet in half, bottom corner to top corner, to make a triangle.'],
      ['Сгиб проходит внизу, а прямой угол смотрит вверх.', 'The fold runs along the bottom, and the right angle points up.'],
    ),
    st(
      [valley({ line: L.now([0, 0.98], [1, -0.02]), moving: P.corner('tl') }), valley({ line: L.now([0, -0.02], [1, 0.98]), moving: P.corner('br') })],
      ['Поднимите левый и правый углы к верхнему углу так, чтобы между краями клапанов осталась тонкая щель.', 'Fold the left and right corners up to the top corner, leaving a thin gap between the edges of the flaps.'],
      ['Получился квадрат, поставленный на угол, и спереди на нём лежат два клапана.', 'The result is a square standing on a corner with two flaps lying on its front.'],
    ),
    st(
      [valley({ line: WL, moving: P.now(0.47, 1.15), layers: { top: 2 } }), valley({ line: WR, moving: P.now(0.53, 1.15), layers: { top: 2 } })],
      ['Опустите верхние кончики клапанов вниз и немного в стороны, чтобы они выглянули за нижние края модели. Это крылья.', 'Fold the top points of the flaps down and slightly outwards so that they peek out past the lower edges of the model. These are the wings.'],
      ['Крылья смотрят вниз и в стороны, а вверху снова виден верхний угол.', 'The wings point down and outwards, and the top corner shows again above them.'],
    ),
    st(
      valley({ line: L.now([0, 1.05], [1, 1.05]), moving: P.now(0.5, 1.2), layers: { top: 1 } }),
      ['Сложите вниз только передний слой верхнего угла, чтобы его кончик лёг между крыльями.', 'Fold down the front layer of the top corner only so that its point lies between the wings.'],
      ['Передний слой опущен, а задний слой ещё торчит вверху треугольником.', 'The front layer is down, and the back layer still sticks up at the top as a triangle.'],
      [[valley({ line: L.now([0, 1.05], [1, 1.05]), moving: P.now(0.5, 1.2), layers: 'all' }), 'Вниз сложились оба слоя сразу, и у цикады не будет второй полоски на голове. Сначала опускают только передний слой.', 'Both layers went down at once, and the cicada will lack the second stripe on its head. Only the front layer goes down first.']],
    ),
    st(
      valley({ line: L.now([0, 1.12], [1, 1.12]), moving: P.now(0.5, 1.2), layers: { top: 1 } }),
      ['Сложите вниз второй слой чуть выше первого, чтобы на голове осталась полоска.', 'Fold down the second layer a little above the first so that a stripe remains on the head.'],
      ['Голова стала ровной сверху, и на ней видны две полосы.', 'The head is flat on top, and two stripes show on it.'],
    ),
    st(
      [mountain({ line: L.now([0.22, 0], [0.22, 1]), moving: P.now(0.15, 0.8), layers: 'all' }), mountain({ line: L.now([0.78, 0], [0.78, 1]), moving: P.now(0.85, 0.8), layers: 'all' })],
      ['Отогните левый и правый края назад горой, чтобы тело цикады стало уже.', 'Mountain fold the left and right edges behind to make the cicada’s body narrower.'],
      ['Бока ушли назад, и спереди видны тело, крылья и голова.', 'The sides have gone behind, and the body, wings and head show on the front.'],
    ),
  ],
  final: { view: { yaw: 0, pitch: 20 } },
  expect: {
    flat: { silhouette: [[0.22, 0.76], [0.22, 0.9271], [0.4129, 1.12], [0.5871, 1.12], [0.78, 0.9271], [0.78, 0.76], [0.7499, 0.7299], [0.7538, 0.6809], [0.7252, 0.7052], [0.52, 0.5], [0.48, 0.5], [0.2748, 0.7052], [0.2462, 0.6809], [0.2501, 0.7299]], tol: 0.01 },
  },
};
