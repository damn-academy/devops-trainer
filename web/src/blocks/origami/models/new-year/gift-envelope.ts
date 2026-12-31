// Gift envelope, a course design (blintz with a corner lock). Package P2. Checked by the P2 reference simulator.
// The last fold tucks under a flap (`under`, requested from P0 in requests.md item 3).

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, rotate, tag, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

export const giftEnvelope: ModelDef = {
  id: 'origami.model.gift-envelope',
  title: bi('Конверт для подарка', 'Gift envelope'),
  blurb: bi('Конверт с замком для открытки, денег или маленького подарка: четыре угла складываются к центру, а последний заправляется под нижний клапан.', 'An envelope with a lock for a card, money or a small gift: four corners are folded to the centre, and the last one is tucked under the bottom flap.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса на основе блинчика с замком.', 'Designed for the course from a blintz with a lock.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['envelope', 'gift', 'card'],
    occasions: ['new-year', 'birthday', 'gift-wrap', 'wedding'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.precrease', 'origami.lock'],
  },
  paper: { shape: 'square', sizeCm: [20, 30], front: 'paper.red', back: 'paper.white', kinds: ['kami', 'kraft'] },
  difficulty: 1,
  minutes: 4,
  designNote: bi('Конверт сложен как блинчик: три угла доходят до центра, а четвёртый заходит за центр на четверть диагонали и заправляется под нижний клапан, который служит замком. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): конвертов в ней много, включая традиционные, и замок углом под клапан встречается часто. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The envelope is folded like a blintz: three corners reach the centre, and the fourth goes a quarter of the diagonal past it and is tucked under the bottom flap, which acts as the lock. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists many envelopes, traditional ones among them, and a corner tucked under a flap is a common lock. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), as: 'valley' }), foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его по одной диагонали и разверните, потом по другой и тоже разверните.', 'Lay the square white side up. Fold it along one diagonal and unfold it, then along the other and unfold it as well.'),
      check: bi('Две диагонали пересекаются в центре квадрата.', 'The two diagonals cross at the centre of the square.'),
    },
    {
      do: [valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }), valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') })],
      say: bi('Сложите к центру два противоположных угла, левый верхний и правый нижний. Это боковые клапаны конверта.', 'Fold two opposite corners, the upper left and the lower right, to the centre. These are the side flaps of the envelope.'),
      check: bi('Оба угла касаются центра, а их края лежат параллельно друг другу.', 'Both corners touch the centre, and their edges lie parallel to each other.'),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') })],
      say: bi('Сложите к центру левый нижний угол. Это нижний клапан, и он ложится поверх боковых.', 'Fold the lower left corner to the centre. This is the bottom flap, and it lies on top of the side flaps.'),
      check: bi('Три угла сходятся в центре, а открытым остаётся только правый верхний угол.', 'Three corners meet at the centre, and only the upper right corner is left open.'),
    },
    {
      do: [tag('bottom-flap', { flapAt: P.now(0.42, 0.36) }), valley({ line: O2(P.corner('tr'), P.paper(0.25, 0.25)), moving: P.corner('tr'), under: 'bottom-flap' })],
      say: bi('Положите внутрь подарок, например открытку. Потом сложите правый верхний угол вниз так, чтобы он прошёл через центр и дошёл до точки на четверти диагонали, и заправьте его под нижний клапан. Это замок: конверт закрыт без клея.', 'Put the gift inside, for example a card. Then fold the upper right corner down so that it passes the centre and reaches the point a quarter of the way along the diagonal, and tuck it under the bottom flap. This is the lock: the envelope is closed without glue.'),
      check: bi('Кончик верхнего клапана спрятан под нижним клапаном, и конверт не раскрывается, если его потрясти.', 'The tip of the top flap is hidden under the bottom flap, and the envelope does not open when you shake it.'),
      mistakes: [{ do: [valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') })], why: bi('Верхний угол сложен только до центра и лёг поверх остальных клапанов. Замка нет, и конверт раскроется. Сложите угол дальше и заправьте кончик под нижний клапан.', 'The top corner was folded only to the centre and lies on top of the other flaps. There is no lock, and the envelope will open. Fold the corner further and tuck its tip under the bottom flap.') }],
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните конверт на столе так, чтобы его края встали ровно по горизонтали и вертикали.', 'Turn the envelope on the table so that its edges run straight across and straight up.'),
      check: bi('Конверт лежит прямоугольником, как почтовый, и уголок замка виден на лицевой стороне.', 'The envelope lies as a rectangle, like a letter envelope, and the corner of the lock shows on the front.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0, 0.5], [0.375, 0.875], [0.875, 0.375], [0.5, 0]], tol: 0.01 },
    layersAt: [{ at: [0.42, 0.47], count: 3 }],
  },
};
