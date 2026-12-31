// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, rotate, turnOver, use, valley } from '../../../../engine/fold/ops';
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
  designNote: bi("Модель придумана для курса и складывается из базовой формы «птица». Два нижних клапана сужают и внутренними обратными складками разводят в стороны, и они становятся крыльями, а верхний ромб становится брюшком. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В базе 201 модель со словом «dragonfly» в названии, из них 7 традиционных.", "Designed for the course and folded from the bird base. The two lower flaps are narrowed and inside-reverse folded out to the sides as wings, and the upper diamond becomes the abdomen. Before publication the model was checked against Gilad Aharoni's origami database (giladorigami.com). The database lists 201 models with \"dragonfly\" in the title, 7 of them traditional."),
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
          why: bi("Вместе с передними слоями согнулись и задние, и теперь края на обороте модели не согнуть отдельно. Разверните модель и захватите только два передних слоя.", "The back layers have been folded together with the front ones, so the edges on the back of the model can no longer be folded on their own. Unfold the model and take only the two front layers."),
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
      say: bi("Так же сложите к средней линии нижние края слоёв на этой стороне.", "Fold the lower edges of the layers on this side to the centre line in the same way."),
      check: bi("Нижняя половина модели стала узкой с обеих сторон, и модель похожа на воздушного змея с ромбом наверху.", "The lower half is narrow on both sides, and the model looks like a kite with a diamond on top."),
    },
    {
      do: [
        turnOver({ axis: 'vertical' }),
      ],
      say: bi("Переверните модель обратно.", "Turn the model back over."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.5), P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('top'), P.center()), Math.tan((3 * Math.PI) / 16))), 0.513714)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните правый узкий клапан внутрь обратной складкой, чтобы он смотрел вправо. Из этого клапана получится крыло.", "Inside-reverse fold the right narrow flap so it points to the right. This flap becomes the wing."),
      check: bi("Клапан оказался между слоями тела и смотрит вправо, а линия сгиба у его основания одинакова спереди и сзади.", "The flap now lies between the layers of the body and points to the right, and the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.5), P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('bottom'), P.center()), Math.tan((3 * Math.PI) / 16))), 0.513714)), moving: P.corner('bl') }),
      ],
      say: bi("Вогните левый узкий клапан внутрь обратной складкой, чтобы он смотрел влево. Из этого клапана получится крыло.", "Inside-reverse fold the left narrow flap so it points to the left. This flap becomes the wing."),
      check: bi("Клапан оказался между слоями тела и смотрит влево, а линия сгиба у его основания одинакова спереди и сзади.", "The flap now lies between the layers of the body and points to the left, and the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        rotate({ deg: 180 }),
      ],
      say: bi("Поверните модель так, чтобы верхний ромб стал брюшком, а крылья оказались у головы. Стрекоза готова.", "Turn the model round so that the upper diamond becomes the abdomen and the wings are by the head. The dragonfly is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[-0.20755, -0.31062], [-0.38268, -0.57273], [-0.70711, -0.70711], [-0.57273, -0.38268], [-0.31062, -0.20755], [-0.53961, -0.04721], [-0.25686, -0.17163], [-0.25, -0.25], [-0.17163, -0.25686], [-0.04721, -0.53961]], tol: 0.01 },
  },
};
