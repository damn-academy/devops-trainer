// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, rotate, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const dragonfly: ModelDef = {
  id: 'origami.model.dragonfly',
  title: bi("Стрекоза", "Dragonfly"),
  blurb: bi("Стрекоза из базовой формы «птица» с длинными прямыми крыльями.", "A dragonfly from the bird base with long straight wings."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "water", "summer"], occasions: [],
    sheets: 1, bases: ["origami.base.bird"], techniques: ["origami.inside-reverse", "origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.blue', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 10,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «птица»: нижние клапаны сужаются и выворачиваются в стороны, становясь крыльями, а верхний ромб становится брюшком. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 201 модель со словом «dragonfly» в названии, из них 7 традиционных. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the bird base: the lower flaps are narrowed and reverse-folded out to the sides as wings, and the upper diamond becomes the abdomen. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 201 models with \"dragonfly\" in the title, 7 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
  steps: [
    use('origami.base.bird'),
    {
      do: [
        valley({ line: O2(P.on(L.through(P.mid('right'), P.center()), 0.414214), P.on(L.through(P.corner('tr'), P.center()), 0.765367)), moving: P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), 0.414214)), 0.5) }),
        valley({ line: O2(P.on(L.through(P.mid('bottom'), P.center()), 0.414214), P.on(L.through(P.corner('bl'), P.center()), 0.765367)), moving: P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('bottom'), P.center()), 0.414214)), 0.5) }),
      ],
      say: bi("Сложите нижние края двух передних слоёв к средней линии: сначала правый край, затем левый.", "Fold the lower edges of the two front layers to the centre line, first the right edge, then the left."),
      check: bi("Нижняя половина модели спереди стала вдвое уже, а верхний ромб остался прежним.", "The lower half is now half as wide at the front, and the upper diamond has not changed."),
      mistakes: [
        {
          do: [valley({ line: O2(P.on(L.through(P.mid('right'), P.center()), 0.414214), P.on(L.through(P.corner('tr'), P.center()), 0.765367)), moving: P.on(L.through(P.mid('right'), P.center()), 0.414214), layers: 'all' })],
          why: bi("Вместе с передним слоем сложились и задние, и сзади края уже не сложить отдельно. Разверните и захватите только два передних слоя.", "The back layers have been folded together with the front one, so the back edges can no longer be folded on their own. Unfold and take only the two front layers."),
        },
      ],
    },
    {
      do: [
        mountain({ line: O2(P.on(L.through(P.mid('top'), P.center()), 0.414214), P.on(L.through(P.corner('tr'), P.center()), 0.765367)), moving: P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('top'), P.center()), 0.414214)), 0.5) }),
        mountain({ line: O2(P.on(L.through(P.mid('left'), P.center()), 0.414214), P.on(L.through(P.corner('bl'), P.center()), 0.765367)), moving: P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), 0.414214)), 0.5) }),
      ],
      say: bi("Сложите так же нижние края задних слоёв к средней линии, отгибая их назад горой.", "Fold the lower edges of the back layers to the centre line in the same way, bending them backwards as mountain folds."),
      check: bi("Нижняя половина стала узкой и спереди, и сзади, а модель похожа на воздушного змея с ромбом наверху.", "The lower half is narrow at the front and at the back, and the model looks like a kite with a diamond on top."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.5), P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), 0.668179)), 0.513714)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните правый узкий клапан обратной складкой внутрь, чтобы он смотрел вправо: из него выйдет крыло.", "Inside-reverse fold the right narrow flap so it points to the right: it will become the wing."),
      check: bi("Клапан раскрылся между слоями тела и смотрит вправо; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points to the right; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.5), P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), 0.668179)), 0.513714)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните левый узкий клапан обратной складкой внутрь, чтобы он смотрел влево: из него выйдет крыло.", "Inside-reverse fold the left narrow flap so it points to the left: it will become the wing."),
      check: bi("Клапан раскрылся между слоями тела и смотрит влево; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points to the left; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        rotate({ deg: 180 }),
      ],
      say: bi("Поверните модель: верхний ромб станет брюшком, а крылья окажутся у головы. Стрекоза готова.", "Turn the model round: the upper diamond becomes the abdomen, and the wings end up by the head. The dragonfly is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[-0.70711, -0.70711], [-0.57273, -0.38268], [-0.31062, -0.20755], [-0.53962, -0.04721], [-0.25686, -0.17163], [-0.25, -0.25], [-0.17163, -0.25686], [-0.04721, -0.53962], [-0.20755, -0.31062], [-0.38268, -0.57273]], tol: 0.01 },
  },
};
