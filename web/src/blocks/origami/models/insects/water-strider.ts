// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const waterStrider: ModelDef = {
  id: 'origami.model.water-strider',
  title: bi("Водомерка", "Water strider"),
  blurb: bi("Водомерка, которая стоит на воде на длинных ногах, широко раскинутых в стороны.", "A water strider standing on the water on long legs spread wide to the sides."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "water"], occasions: [],
    sheets: 1, bases: ["origami.base.bird"], techniques: ["origami.inside-reverse", "origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.grey', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 10,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «птица»: нижние клапаны сужаются и выворачиваются в стороны, становясь длинными ногами, а верхние клапаны опускаются вниз. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 6 моделей со словом «water strider» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the bird base: the lower flaps are narrowed and reverse-folded out to the sides as long legs, and the upper flaps are folded down. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 6 models with \"water strider\" in the title, none of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.45), P.on(L.through(P.corner('tr'), P.on(L.through(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.corner('br')), 0.3511533024)), 0.374041)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните правый узкий клапан обратной складкой внутрь, чтобы он смотрел вправо: из него выйдет нога.", "Inside-reverse fold the right narrow flap so it points to the right: it will become the leg."),
      check: bi("Клапан раскрылся между слоями тела и смотрит вправо; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points to the right; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.45), P.on(L.through(P.corner('bl'), P.on(L.through(P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1), P.corner('tl')), 0.3511533024)), 0.374041)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните левый узкий клапан обратной складкой внутрь, чтобы он смотрел влево: из него выйдет нога.", "Inside-reverse fold the left narrow flap so it points to the left: it will become the leg."),
      check: bi("Клапан раскрылся между слоями тела и смотрит влево; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points to the left; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.corner('tl')), 0.3511533024), P.on(L.through(P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1), P.corner('tl')), 0.3511533024)), moving: P.corner('tl') }),
      ],
      say: bi("Сложите переднее крыло вниз долиной по линии, соединяющей два боковых угла ромба.", "Valley-fold the front wing down along the line joining the two side corners of the diamond."),
      check: bi("Переднее крыло лежит поверх тела, а его сгиб проходит горизонтально через боковые углы.", "The front wing lies over the body, and its crease runs horizontally through the side corners."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.corner('br')), 0.3511533024), P.on(L.through(P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1), P.corner('br')), 0.3511533024)), moving: P.corner('br') }),
      ],
      say: bi("Отогните заднее крыло вниз горой по той же линии.", "Mountain-fold the back wing down along the same line."),
      check: bi("Оба крыла опущены и лежат одно за другим, сгибы совпадают.", "Both wings are down, one behind the other, and their creases coincide."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.3841, -0.05057], [0.21422, 0.14314], [0.225, 0.225], [0.14314, 0.21422], [-0.05057, 0.3841], [0.17112, 0.25611], [0.38268, 0.57273], [0.45541, 0.5], [0.5, 0.5], [0.5, 0.45541], [0.57273, 0.38268], [0.25611, 0.17112]], tol: 0.01 },
  },
};
