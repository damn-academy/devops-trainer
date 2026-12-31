// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, outsideReverse, rotate, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const hummingbird: ModelDef = {
  id: 'origami.model.hummingbird',
  title: bi("Колибри", "Hummingbird"),
  blurb: bi("Колибри зависла в воздухе: крылья подняты, длинный тонкий клюв тянется к цветку.", "A hummingbird hovers with raised wings, reaching for a flower with its long thin beak."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "tropical", "flying"], occasions: [],
    sheets: 1, bases: ["origami.base.bird"], techniques: ["origami.inside-reverse", "origami.outside-reverse", "origami.valley", "origami.mountain", "origami.rotate"],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.green', back: 'paper.white', kinds: ["kami"] },
  difficulty: 3,
  minutes: 15,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «птица». Во второй проход по каталогу мы поменяли роли клапанов, потому что прежняя колибри на слепой проверке читалась как ящерица: длинный нижний клапан теперь стал головой с тонким клювом, который отделяет наружная обратная складка, короткий клапан стал хвостом с изломом, а последний поворот наклоняет птицу так, что клюв смотрит вперёд, а крылья поднимаются назад, как у колибри, которая зависла у цветка. Все шаги сложены движком курса без разрывов и проверкой сторон обратных складок. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 137 моделей со словом «hummingbird» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the bird base. In the second pass over the catalogue we swapped the roles of the flaps, because the earlier hummingbird was read as a lizard in the blind check: the long lower flap is now the head with a thin beak, separated by an outside reverse fold, the short flap is the tail with a kink, and the last turn tilts the bird so that the beak points forward and the wings rise up and back, like a hummingbird hovering at a flower. Every step was folded by the course engine without tearing and with the side check of the reverse folds. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 137 models with \"hummingbird\" in the title, none of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
  steps: [
    use('origami.base.bird'),
    {
      do: [
        valley({ line: O2(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2) }),
        valley({ line: O2(P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2) }),
      ],
      say: bi("Сложите нижние края двух передних слоёв к средней линии: сначала правый край, затем левый.", "Fold the lower edges of the two front layers to the centre line, first the right edge, then the left."),
      check: bi("Нижняя половина модели спереди стала вдвое уже, а верхний ромб остался прежним.", "The lower half is now half as wide at the front, and the upper diamond has not changed."),
      mistakes: [
        {
          do: [valley({ line: O2(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), layers: 'all' })],
          why: bi("Вместе с передним слоем сложились и задние, и сзади края уже не сложить отдельно. Разверните и захватите только два передних слоя.", "The back layers have been folded together with the front one, so the back edges can no longer be folded on their own. Unfold and take only the two front layers."),
        },
      ],
    },
    {
      do: [
        turnOver({ axis: 'vertical' }),
      ],
      say: bi("Переверните модель.", "Turn the model over."),
    },
    {
      do: [
        valley({ line: O2(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('tr'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('tr'), P.center()), 0.3)), 0.2) }),
        valley({ line: O2(P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1), P.on(L.through(P.corner('bl'), P.center()), Math.sqrt(2 - Math.SQRT2))), moving: P.on(L.through(P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1)), 0.6), P.on(L.through(P.corner('bl'), P.center()), 0.3)), 0.2) }),
      ],
      say: bi("Сложите так же нижние края слоёв этой стороны к средней линии.", "Fold the lower edges of the layers on this side to the centre line in the same way."),
      check: bi("Нижняя половина стала узкой с обеих сторон, а модель похожа на воздушного змея с ромбом наверху.", "The lower half is narrow on both sides, and the model looks like a kite with a diamond on top."),
    },
    {
      do: [
        turnOver({ axis: 'vertical' }),
      ],
      say: bi("Переверните модель обратно.", "Turn the model back over."),
    },
    {
      do: [
        insideReverse({ line: L.now([0.15, 0.2614], [0.35, 0.1786]), moving: P.corner('tr') }),
      ],
      say: bi("Выверните правый узкий клапан внутренней обратной складкой по линии, которая идёт чуть наискосок у основания клапана, чтобы он смотрел вправо и вверх: из него выйдет хвост.", "Inside-reverse fold the right narrow flap along a line that runs at a slight slant near its base, so that it points up and to the right: it will become the tail."),
      check: bi("Клапан раскрылся между слоями тела и торчит вправо и вверх за край крыльев; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and sticks out up and to the right beyond the edge of the wings; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.6), P.on(L.through(P.corner('bl'), P.on(L.through(P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1), P.corner('tl')), 0.3511533024)), 0.360434)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните левый узкий клапан внутренней обратной складкой, чтобы он смотрел влево и вниз: из него выйдут голова и длинный клюв.", "Inside-reverse fold the left narrow flap so that it points down and to the left: it will become the head and the long beak."),
      check: bi("Клапан раскрылся между слоями тела и смотрит влево и вниз; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points down and to the left; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: L.now([0.3, 0.276], [0.42, 0.3245]), moving: P.corner('tr') }),
      ],
      say: bi("Загните конец хвоста внутренней обратной складкой, чтобы он смотрел вправо: хвост получит излом, как у птицы, которая зависла в воздухе.", "Bend the end of the tail with an inside reverse fold so that it points to the right: the tail gets a kink, like that of a bird hovering in the air."),
      check: bi("Конец хвоста вытянут вправо почти горизонтально.", "The end of the tail stretches to the right almost horizontally."),
    },
    {
      do: [outsideReverse({ line: L.now([0.12, 0.0986], [0.2, 0.1814]), moving: P.corner('bl') })],
      say: bi("Отделите клюв от головы наружной обратной складкой. Недалеко от основания левого клапана раскройте слои и выверните его конец чуть вверх, чтобы он обхватил клапан снаружи.", "Separate the beak from the head with an outside reverse fold. Not far from the base of the left flap, open the layers and turn its end slightly upwards so that it wraps around the outside of the flap."),
      check: bi("У основания клапана появился излом: короткая голова и длинный тонкий клюв, который смотрит влево.", "A kink has appeared near the base of the flap: a short head and a long thin beak pointing left."),
    },
    {
      do: [rotate({ deg: -40 })],
      say: bi("Поверните колибри по часовой стрелке так, чтобы клюв смотрел вперёд почти горизонтально, крылья поднимались назад и вверх, а хвост опустился.", "Turn the hummingbird clockwise so that the beak points forward almost horizontally, the wings rise up and back, and the tail drops."),
      check: bi("Колибри зависла в воздухе: крылья подняты, длинный клюв тянется вперёд, к цветку. Модель готова.", "The hummingbird hovers in the air: the wings are raised and the long beak reaches forward to a flower. The model is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.5375, 0.8014], [0.226, 0.6392], [0.0494, 0.3174], [0.0209, 0.307], [0.0079, 0.3125], [-0.24, 0.2986], [-0.0687, 0.2744], [0.0647, 0.2884], [0.1674, 0.3603], [0.1027, 0.2832], [0.1324, 0.2261], [0.229, 0.2543], [0.3673, 0.134], [0.2659, 0.2651], [0.2054, 0.2847], [0.4319, 0.4665]], tol: 0.01 },
  },
};
