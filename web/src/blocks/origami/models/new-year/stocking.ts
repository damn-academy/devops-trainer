// Christmas stocking, a course design. Package P2. Checked by the P2 reference simulator.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const stocking: ModelDef = {
  id: 'origami.model.stocking',
  title: bi('Рождественский носок', 'Christmas stocking'),
  blurb: bi('Носок для подарков из узкой полосы, которую поворачивают под прямым углом одной наклонной складкой.', 'A stocking for gifts from a narrow strip, turned through a right angle by one slanted fold.'),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'), sources: [] },
  catalog: {
    category: 'new-year',
    tags: ['stocking', 'christmas', 'ornament'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.precrease', 'origami.rotate'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 4,
  designNote: bi('Носок сложен из полосы в четверть квадрата: клапаны встык, затем пополам вдоль, а наклонная складка под сорок пять градусов поворачивает конец полосы под прямым углом и делает из него ступню. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): в ней есть рождественские носки Тосиэ Такахамы, Эйдзи Цутито, Дэвида Чана, Макото Ямагути, Аниты Барбур, Джона Монтролла и традиционный носок. База даёт названия и источники, а не схемы, поэтому совпадение сверялось по названиям, авторам и материалу.', 'The stocking is folded from a strip a quarter of the square wide: flaps edge to edge, then in half lengthwise, and a slanted fold at forty-five degrees turns the end of the strip through a right angle and makes it the foot. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists Christmas stockings by Toshie Takahama, Eiji Tsuchito, David Chan, Makoto Yamaguchi, Anita F. Barbour and John Montroll, and a traditional one. The database gives titles and sources rather than diagrams, so the comparison was made by title, designer and paper.'),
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
      say: bi('Сложите полосу пополам вдоль, положив правую половину на левую. Полоса станет вдвое уже.', 'Fold the strip in half lengthwise, laying the right half on the left one. The strip becomes half as wide.'),
      check: bi('Узкая полоса шириной в четверть квадрата, открытые края справа.', 'A narrow strip a quarter of the square wide, with the open edges on the right.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.25, 0.55), P.now(0.5, 0.8)), moving: P.now(0.4, 0.95) })],
      say: bi('Сложите верхний конец полосы вправо по наклонной линии под углом сорок пять градусов: она идёт от левой стороны чуть выше середины к правой стороне на четверть ширины квадрата выше. Конец ляжет горизонтально и станет ступнёй носка.', 'Fold the top end of the strip to the right along a slanted line at forty-five degrees: it runs from the left side a little above the middle up to the right side, a quarter of the square higher. The end lies horizontally and becomes the foot of the stocking.'),
      check: bi('Полоса повернула под прямым углом: вертикальная часть стала голенищем, а горизонтальная — ступнёй.', 'The strip turns through a right angle: the vertical part becomes the leg and the horizontal part becomes the foot.'),
      mistakes: [{ do: [mountain({ line: L.through(P.now(0.25, 0.55), P.now(0.5, 0.8)), moving: P.now(0.4, 0.95) })], why: bi('Конец загнут назад, и ступня смотрит в другую сторону за голенищем. Разверните и сложите конец вперёд.', 'The end was folded behind, so the foot sits behind the leg. Unfold it and fold the end to the front.') }],
    },
    {
      do: [rotate({ deg: 180 })],
      say: bi('Поверните носок так, чтобы ступня оказалась внизу.', 'Turn the stocking so that the foot is at the bottom.'),
      check: bi('Ступня внизу и смотрит влево, а голенище уходит вверх.', 'The foot is at the bottom and points to the left, and the leg goes up.'),
    },
    {
      do: [valley({ line: L.through(P.now(0.46, 0.7), P.now(0.69, 0.7)), moving: P.now(0.57, 0.78) })],
      say: bi('Сложите верхний край голенища вниз на узкую полоску. Это отворот носка, за который его вешают.', 'Fold the top edge of the leg down by a narrow strip. This is the cuff of the stocking, from which it hangs.'),
      check: bi('Наверху голенища лежит узкий отворот во всю ширину.', 'A narrow cuff lies across the full width at the top of the leg.'),
    },
  ],
  expect: {
    flat: { silhouette: [[0.25, 0], [0.25, 0.25], [0.45, 0.25], [0.45, 0.7], [0.7, 0.7], [0.7, 0.25], [0.45, 0]], tol: 0.01 },
  },
};
