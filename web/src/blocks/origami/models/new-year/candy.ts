// Candy cane, a course design (slug candy). Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const candy: ModelDef = {
  id: 'origami.model.candy',
  title: bi('Леденец-трость', 'Candy cane'),
  blurb: bi('Новогодний леденец в форме трости: тонкую палочку из квадрата дважды поворачивают складками под сорок пять градусов.', 'A Christmas candy cane: a thin stick made from a square is turned twice with folds at forty-five degrees.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['candy', 'candy-cane', 'sweets', 'ornament'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.precrease', 'origami.strip-folding'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 4,
  designNote: bi('Трость сложена из палочки в восьмую часть квадрата: клапаны встык и два сложения пополам вдоль, потом две складки под сорок пять градусов поворачивают конец сначала вправо, а затем вниз. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): леденца-трости в ней не нашлось, есть только венок из тростей Майкла Лафосса. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The cane is folded from a stick an eighth of the square wide: flaps edge to edge and two lengthwise folds in half, then two folds at forty-five degrees turn the end first to the right and then down. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists no candy cane, only a candy cane wreath by Michael G. LaFosse. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
  steps: [
    {
      do: [foldUnfold({ line: O2(P.corner('bl'), P.corner('br')), moving: P.corner('bl'), as: 'valley' })],
      say: bi('Положите квадрат белой стороной вверх. Сложите его пополам, совместив левый край с правым, и разверните.', 'Lay the square white side up. Fold it in half, bringing the left edge to the right edge, and unfold it.'),
      check: bi('Посередине квадрата осталась вертикальная складка.', 'A vertical crease is left down the middle of the square.'),
    },
    {
      do: [valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left') }), valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right') })],
      say: bi('Сложите левый и правый края к средней линии.', 'Fold the left and right edges to the centre crease.'),
      check: bi('Получилась цветная вертикальная полоса, клапаны которой встречаются посередине.', 'You have a coloured vertical strip whose flaps meet in the middle.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.5, 0.2), P.now(0.5, 0.8)), moving: P.now(0.7, 0.5) })],
      say: bi('Сложите полосу пополам вдоль, положив правую половину на левую.', 'Fold the strip in half lengthwise, laying the right half on the left one.'),
      check: bi('Полоса стала вдвое уже, её ширина теперь четверть квадрата.', 'The strip is half as wide, a quarter of the square.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.375, 0.2), P.now(0.375, 0.8)), moving: P.now(0.45, 0.5), layers: 'all' })],
      say: bi('Ещё раз сложите полосу пополам вдоль и хорошо прогладьте сгиб: чем плотнее полоса, тем ровнее выйдет трость.', 'Fold the strip in half lengthwise once more and crease it firmly: the tighter the strip, the neater the cane.'),
      check: bi('Получилась тонкая палочка шириной в восьмую часть квадрата.', 'You have a thin stick an eighth of the square wide.'),
      mistakes: [{ do: [valley({ line: L.through(P.now(0.42, 0.2), P.now(0.42, 0.8)), moving: P.now(0.45, 0.5), layers: 'all' })], why: bi('Полоса сложена не пополам, и край торчит в сторону. Разверните её и совместите края точно.', 'The strip was not folded in half, and an edge sticks out to the side. Unfold it and match the edges exactly.') }],
    },
    {
      do: [valley({ line: L.through(P.now(0.27, 0.62), P.now(0.35, 0.7)), moving: P.now(0.3, 0.95) })],
      say: bi('Сложите верхний конец палочки вправо по линии под углом сорок пять градусов на высоте чуть больше половины. Конец ляжет горизонтально.', 'Fold the top end of the stick to the right along a line at forty-five degrees, a little above half the height. The end lies horizontally.'),
      check: bi('Палочка повернула под прямым углом вправо.', 'The stick turns right through a right angle.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.42, 0.705), P.now(0.5, 0.625)), moving: P.now(0.6, 0.66) })],
      say: bi('Теперь сложите конец вниз, тоже под углом сорок пять градусов, отступив от вертикальной части на ширину палочки. Конец ляжет вертикально рядом с основной палочкой, и получится крючок.', 'Now fold the end down, also at forty-five degrees, leaving the width of the stick after the vertical part. The end lies vertically next to the main stick, and you get a hook.'),
      check: bi('Верх трости загнут крючком, а между крючком и палочкой остался узкий просвет.', 'The top of the cane is bent into a hook, with a narrow gap between the hook and the stick.'),
      mistakes: [{ do: [mountain({ line: L.through(P.now(0.42, 0.705), P.now(0.5, 0.625)), moving: P.now(0.6, 0.66) })], why: bi('Конец загнут назад, и крючок ушёл за трость. Разверните его и сложите вперёд.', 'The end was folded behind, and the hook went behind the cane. Unfold it and fold it to the front.') }],
    },
  ],
  expect: {
    flat: { silhouette: [[0.25, 0.6], [0.375, 0.725], [0.4, 0.725], [0.525, 0.6], [0.525, 0.475], [0.4, 0.475], [0.4, 0.6], [0.375, 0.6], [0.375, 0], [0.25, 0]], tol: 0.01 },
  },
};
