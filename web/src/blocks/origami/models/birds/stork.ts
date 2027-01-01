// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, turnOver, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const stork: ModelDef = {
  id: 'origami.model.stork',
  title: bi("Аист", "Stork"),
  blurb: bi("Аист стоит, вытянув шею вверх, и опускает длинный клюв к земле.", "A stork stands with its neck stretched up and lowers its long beak to the ground."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "long-neck", "water"], occasions: [],
    sheets: 1, bases: ["origami.base.bird"], techniques: ["origami.inside-reverse", "origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.white', back: 'paper.white', kinds: ["kami"] },
  difficulty: 3,
  minutes: 15,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «птица». Два нижних клапана сужают и вгибают внутренними обратными складками, и из них получаются шея и хвост, а голову делают ещё одной обратной складкой, как у журавля, но под другими углами. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В базе 46 моделей со словом «stork» в названии, традиционных среди них нет.", "Designed for the course and folded from the bird base. The two lower flaps are narrowed and inside-reverse folded into the neck and the tail, and the head is one more reverse fold, as in the crane but at different angles. Before publication the model was checked against Gilad Aharoni's origami database (giladorigami.com). The database lists 46 models with \"stork\" in the title, none of them traditional."),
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
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.62), P.on(L.through(P.corner('tr'), P.on(L.through(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.corner('br')), 0.3511533024)), 0.622341)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните правый узкий клапан внутрь обратной складкой, чтобы он смотрел вправо и вверх. Из этого клапана получится шея.", "Inside-reverse fold the right narrow flap so it points up and to the right. This flap becomes the neck."),
      check: bi("Клапан оказался между слоями тела и смотрит вправо и вверх, а линия сгиба у его основания одинакова спереди и сзади.", "The flap now lies between the layers of the body and points up and to the right, and the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.55), P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('bottom'), P.center()), Math.tan((3 * Math.PI) / 16))), 0.565085)), moving: P.corner('bl') }),
      ],
      say: bi("Вогните левый узкий клапан внутрь обратной складкой, чтобы он смотрел влево. Из этого клапана получится хвост.", "Inside-reverse fold the left narrow flap so it points to the left. This flap becomes the tail."),
      check: bi("Клапан оказался между слоями тела и смотрит влево, а линия сгиба у его основания одинакова спереди и сзади.", "The flap now lies between the layers of the body and points to the left, and the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.22), P.on(L.through(P.corner('tr'), P.on(L.through(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.corner('br')), 0.3511533024)), 0.192891)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните верхнюю часть шеи внутрь обратной складкой, чтобы она наклонилась вперёд и вниз. Так получатся голова и клюв.", "Inside-reverse fold the top part of the neck so it leans forward and down. This makes the head and the beak."),
      check: bi("Клюв смотрит вправо и вниз, а шея ниже сгиба осталась прямой.", "The beak points down and to the right, and the neck below the crease stays straight."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.on(L.through(P.mid('top'), P.center()), Math.SQRT2 - 1), P.corner('tl')), 0.3511533024), P.on(L.through(P.on(L.through(P.mid('left'), P.center()), Math.SQRT2 - 1), P.corner('tl')), 0.3511533024)), moving: P.corner('tl') }),
      ],
      say: bi("Согните переднее крыло вниз долиной, то есть поверх модели, по линии, которая соединяет два боковых угла ромба.", "Valley-fold the front wing down over the top of the model, along the line joining the two side corners of the diamond."),
      check: bi("Переднее крыло лежит поверх тела, а его сгиб проходит горизонтально через боковые углы.", "The front wing lies over the body, and its crease runs horizontally through the side corners."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.on(L.through(P.mid('right'), P.center()), Math.SQRT2 - 1), P.corner('br')), 0.3511533024), P.on(L.through(P.on(L.through(P.mid('bottom'), P.center()), Math.SQRT2 - 1), P.corner('br')), 0.3511533024)), moving: P.corner('br') }),
      ],
      say: bi("Отогните заднее крыло вниз горой, то есть назад, за модель, по той же линии.", "Mountain-fold the back wing down behind the model, along the same line."),
      check: bi("Оба крыла опущены и лежат одно за другим, а их сгибы совпадают.", "Both wings are down, one behind the other, and their creases coincide."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.05193, 0.59358], [0.22831, 0.34169], [0.38268, 0.57273], [0.45541, 0.5], [0.5, 0.5], [0.5, 0.45541], [0.55325, 0.40216], [0.5745, 0.41021], [0.60729, 0.39491], [0.62578, 0.26334], [0.58476, 0.38083], [0.35643, 0.23816], [0.32843, 0.28149], [0.2483, 0.2483], [0.25991, 0.27632], [0.18879, 0.28254]], tol: 0.01 },
  },
};
