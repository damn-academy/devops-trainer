// Santa's hat, a course design. Pass 2 replaced the flat Santa figure, which repeated
// the Santa of the character gallery, with the hat alone: a red cone with a white fur
// brim and a white pompom on a tip that flops to the side.

import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, mountain, rotate, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

export const santaClaus: ModelDef = {
  id: 'origami.model.santa-claus',
  title: bi('Колпак Санты', 'Santa hat'),
  blurb: bi(
    'Красный колпак с белой меховой опушкой и белым помпоном на кончике, который свешивается набок. Опушка и помпон получаются из белой изнанки квадрата.',
    'A red hat with a white fur brim and a white pompom on a tip that flops to the side. The brim and the pompom come from the white back of the square.',
  ),
  origin: {
    kind: 'course',
    note: bi('Модель придумана для курса: опушка и помпон получаются сменой цвета, а не отдельными деталями.', 'Designed for the course: the brim and the pompom come from a colour change, not from separate pieces.'),
    sources: [],
  },
  catalog: {
    category: 'new-year',
    tags: ['santa', 'hat', 'christmas', 'colour-change'],
    occasions: ['new-year', 'children', 'gift-wrap'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.precrease', 'origami.rotate'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 6,
  designNote: bi(
    'Колпак сложен из «воздушного змея»: боковые края уходят назад к диагонали, и квадрат становится высоким треугольником. Опушка получается из нижнего угла, который поднимают белой стороной наружу, а его кончик убирают внутрь, так что остаётся ровная белая полоса. Помпон даёт верхний угол, отогнутый вперёд ещё до складок змея: на этом месте изнанку колпака ничто не закрывает, и когда кончик свешивают набок, на нём показывается белый край. Каждая складка ложится по опорной линии: по диагонали, по складкам змея или по линии, которую отмечает угол, сложенный к центру. Перед выпуском проверена база моделей Гилада Аарони (giladorigami.com): колпаки Санты в ней есть у разных авторов, но база даёт названия и источники, а не схемы, поэтому сверка шла по названиям; ход с белым помпоном на свешенном кончике придуман для курса.',
    'The hat is folded from a kite: the side edges go behind to the diagonal, and the square becomes a tall triangle. The brim comes from the bottom corner, lifted white side out, with its tip tucked inside so that a straight white band is left. The pompom comes from the top corner, folded forward before the kite folds: nothing covers the back of the hat at that spot, so when the tip flops to the side a white edge shows on it. Every fold lands on a reference line: the diagonal, the kite creases, or the line marked by a corner folded to the centre. Before release the Gilad Aharoni database (giladorigami.com) was checked: it lists Santa hats by several designers, but it gives titles and sources rather than diagrams, so the comparison was made by title; the white pompom on the flopped tip was designed for the course.',
  ),
  steps: [
    {
      do: [
        foldUnfold({ line: L.diag('a'), moving: P.corner('br'), as: 'valley', name: 'diag' }),
        foldUnfold({ line: L.foldEdgeTo(L.edge('top'), L.diag('a'), 0), moving: P.corner('tl'), as: 'valley', name: 'kite-top' }),
        foldUnfold({ line: L.foldEdgeTo(L.edge('right'), L.diag('a'), 0), moving: P.corner('br'), as: 'valley', name: 'kite-right' }),
      ],
      say: bi(
        'Положите квадрат красной стороной вверх. Сложите его по диагонали от левого нижнего угла к правому верхнему и разверните. Потом положите на эту диагональ верхний край, прогладьте и разверните, и так же сделайте с правым краем.',
        'Lay the square red side up. Fold it along the diagonal from the lower left corner to the upper right corner and unfold. Then lay the top edge on this diagonal, crease and unfold, and do the same with the right edge.',
      ),
      check: bi(
        'Из правого верхнего угла выходят три складки: диагональ и две складки «воздушного змея», которые доходят до левого и нижнего краёв.',
        'Three creases leave the upper right corner: the diagonal and the two kite creases, which reach the left edge and the bottom edge.',
      ),
    },
    {
      do: [
        foldUnfold({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr'), as: 'valley', name: 'tip-mark', from: P.paper(0.71, 0.79), to: P.paper(0.79, 0.71) }),
        valley({ line: O2(P.corner('tr'), P.paper(0.75, 0.75)), moving: P.corner('tr') }),
      ],
      say: bi(
        'Сложите правый верхний угол к центру квадрата, но прогладьте сгиб только на диагонали, чтобы осталась короткая метка, и разверните. Затем сложите этот угол только до метки: на красном листе появится маленький белый треугольник, из которого выйдет помпон.',
        'Fold the upper right corner to the centre of the square, but pinch the fold only at the diagonal so that a short mark is left, and unfold. Then fold the same corner only as far as the mark: a small white triangle appears on the red sheet, and it will become the pompom.',
      ),
      check: bi(
        'Кончик белого треугольника лежит на диагонали, на метке посередине между центром и углом.',
        'The tip of the white triangle lies on the diagonal, on the mark halfway between the centre and the corner.',
      ),
    },
    {
      do: [foldUnfold({ line: O1(P.intersect(L.crease('kite-top'), L.edge('left')), P.intersect(L.crease('kite-right'), L.edge('bottom'))), moving: P.corner('bl'), as: 'valley', name: 'brim' })],
      say: bi(
        'Найдите, где складки змея выходят на левый и нижний края, и сложите левый нижний угол вверх по линии, которая соединяет эти две точки. Прогладьте и разверните.',
        'Find where the kite creases reach the left and bottom edges, and fold the lower left corner up along the line joining these two points. Crease and unfold.',
      ),
      check: bi(
        'Поперёк диагонали прошла складка, которая соединяет концы складок змея.',
        'A crease now runs across the diagonal and joins the ends of the kite creases.',
      ),
    },
    {
      do: [valley({ line: O2(P.corner('bl'), P.paper(1 - Math.SQRT1_2, 1 - Math.SQRT1_2)), moving: P.corner('bl') })],
      say: bi(
        'Сложите левый нижний угол к точке, где новая складка пересекает диагональ. Получится маленький белый треугольник.',
        'Fold the lower left corner to the point where the new crease crosses the diagonal. A small white triangle appears.',
      ),
      check: bi(
        'Кончик белого треугольника лежит на диагонали, ровно на поперечной складке.',
        'The tip of the white triangle lies on the diagonal, exactly on the cross crease.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') })],
          why: bi(
            'Угол сложен до центра квадрата, и треугольник вышел вдвое больше. Опушка получится слишком широкой и закроет половину колпака. Разверните угол и сложите его только до поперечной складки.',
            'The corner was folded to the centre of the square, so the triangle is twice too big. The brim would be too wide and cover half of the hat. Unfold the corner and fold it only as far as the cross crease.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: L.now([0, 2 - Math.SQRT2], [2 - Math.SQRT2, 0]), moving: P.paper(0.05, 0.4) })],
      say: bi(
        'Сложите нижний угол вверх по поперечной складке вместе с белым треугольником. Треугольник уйдёт под сгиб, а снаружи окажется ровная белая полоса.',
        'Fold the bottom corner up along the cross crease together with the white triangle. The triangle goes under the fold, and a straight white band ends up on the outside.',
      ),
      check: bi(
        'Поперёк диагонали лежит белая полоса с прямыми краями: это опушка колпака.',
        'A white band with straight edges lies across the diagonal: this is the brim of the hat.',
      ),
      mistakes: [
        {
          do: [mountain({ line: L.now([0, 2 - Math.SQRT2], [2 - Math.SQRT2, 0]), moving: P.paper(0.05, 0.4) })],
          why: bi(
            'Угол отогнут назад, и опушка оказалась сзади. Разверните его и сложите вперёд.',
            'The corner was folded behind, so the brim ended up at the back. Unfold it and fold it to the front.',
          ),
        },
      ],
    },
    {
      do: [
        mountain({ line: L.now([0, 2 - Math.SQRT2], [1, 1]), moving: P.corner('tl'), layers: 'all' }),
        mountain({ line: L.now([2 - Math.SQRT2, 0], [1, 1]), moving: P.corner('br'), layers: 'all' }),
      ],
      say: bi(
        'Отогните левый и правый края назад по складкам змея вместе с концами опушки. Сзади края сойдутся на диагонали, а спереди останется высокий красный треугольник.',
        'Fold the left and right edges behind along the kite creases, together with the ends of the brim. At the back the edges meet on the diagonal, and a tall red triangle is left at the front.',
      ),
      check: bi(
        'Спереди виден треугольник: внизу белая опушка во всю ширину, наверху маленький белый кончик.',
        'The front shows a triangle with the white brim across its whole width at the bottom and a small white tip at the top.',
      ),
      mistakes: [
        {
          do: [
            valley({ line: L.now([0, 2 - Math.SQRT2], [1, 1]), moving: P.corner('tl'), layers: 'all' }),
            valley({ line: L.now([2 - Math.SQRT2, 0], [1, 1]), moving: P.corner('br'), layers: 'all' }),
          ],
          why: bi(
            'Края сложены вперёд, и спереди на колпаке видны их белые изнанки. Разверните края и отогните их назад горой.',
            'The edges were folded to the front, so their white backs show on the hat. Unfold the edges and fold them behind as mountains.',
          ),
        },
      ],
    },
    {
      do: [rotate({ deg: 45 })],
      say: bi('Поверните колпак так, чтобы опушка оказалась внизу, а кончик смотрел вверх.', 'Turn the hat so that the brim is at the bottom and the tip points up.'),
    },
    {
      do: [valley({ line: L.now([0.29, 0.69], [0.62, 0.93]), moving: P.now(0.5, 1.0), layers: 'all' })],
      say: bi(
        'Сложите верхушку колпака вперёд и вправо по косой линии, которая начинается на левой стороне чуть выше середины колпака и поднимается к правой стороне. Кончик свесится набок, и на нём покажется белый помпон.',
        'Fold the top of the hat forward and to the right along a slanted line that starts on the left side a little above the middle of the hat and rises to the right side. The tip flops to the side, and a white pompom shows on it.',
      ),
      check: bi(
        'Кончик колпака свешивается вправо и выходит за правую сторону, а на его конце белеет помпон.',
        'The tip of the hat hangs to the right beyond the right side, and a white pompom shows at its end.',
      ),
      mistakes: [
        {
          do: [mountain({ line: L.now([0.29, 0.69], [0.62, 0.93]), moving: P.now(0.5, 1.0), layers: 'all' })],
          why: bi(
            'Верхушка отогнута назад, и помпон оказался сзади. Верните верхушку и сложите её вперёд.',
            'The top was folded behind, so the pompom ended up at the back. Bring the top back and fold it to the front.',
          ),
        },
      ],
    },
  ],
  expect: { flat: { silhouette: [[0.2226, 0.641], [0.5927, 0.9101], [0.7042, 0.8151], [0.6725, 0.7174], [0.8776, 0.2223], [0.0492, 0.2223]], tol: 0.01 } },
};
