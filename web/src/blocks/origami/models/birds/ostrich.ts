// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const ostrich: ModelDef = {
  id: 'origami.model.ostrich',
  title: bi("Страус", "Ostrich"),
  blurb: bi("Страус с прямой высокой шеей, маленькой головой и пышным хвостом.", "An ostrich with a tall straight neck, a small head and a bushy tail."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "long-neck", "africa"], occasions: [],
    sheets: 1, bases: ["origami.base.bird"], techniques: ["origami.inside-reverse", "origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.black', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 12,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «птица»: нижние клапаны сужаются и обратными складками становятся шеей и хвостом, а голова получается ещё одной обратной складкой, как у журавля, но с другими углами. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 82 модели со словом «ostrich» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the bird base: the lower flaps are narrowed and reverse-folded into the neck and the tail, and the head is one more reverse fold, as in the crane but at other angles. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 82 models with \"ostrich\" in the title, none of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.66), P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), 0.668179)), 0.794039)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните правый узкий клапан обратной складкой внутрь, чтобы он смотрел вверх: из него выйдет шея.", "Inside-reverse fold the right narrow flap so it points upwards: it will become the neck."),
      check: bi("Клапан раскрылся между слоями тела и смотрит вверх; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points upwards; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.35), P.on(L.through(P.corner('bl'), P.on(L.through(P.on(L.through(P.mid('left'), P.center()), 0.414214), P.corner('tl')), 0.351153)), 0.328598)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните левый узкий клапан обратной складкой внутрь, чтобы он смотрел влево и вверх: из него выйдет хвост.", "Inside-reverse fold the left narrow flap so it points up and to the left: it will become the tail."),
      check: bi("Клапан раскрылся между слоями тела и смотрит влево и вверх; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points up and to the left; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.1), P.on(L.through(P.corner('tr'), P.on(L.through(P.on(L.through(P.mid('right'), P.center()), 0.414214), P.corner('br')), 0.351153)), 0.085177)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните кончик шеи обратной складкой внутрь, чтобы он смотрел вперёд: это маленькая голова страуса.", "Inside-reverse fold the tip of the neck so it points forward: this is the ostrich's small head."),
      check: bi("Маленькая голова смотрит вправо на конце прямой шеи.", "The small head points to the right at the end of the straight neck."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.on(L.through(P.mid('right'), P.center()), 0.414214), P.corner('br')), 0.351153), P.on(L.through(P.on(L.through(P.mid('bottom'), P.center()), 0.414214), P.corner('br')), 0.351153)), moving: P.corner('br') }),
      ],
      say: bi("Сложите переднее крыло вниз долиной по линии, соединяющей два боковых угла ромба.", "Valley-fold the front wing down along the line joining the two side corners of the diamond."),
      check: bi("Переднее крыло лежит поверх тела, а его сгиб проходит горизонтально через боковые углы.", "The front wing lies over the body, and its crease runs horizontally through the side corners."),
    },
    {
      do: [
        mountain({ line: O1(P.on(L.through(P.on(L.through(P.mid('top'), P.center()), 0.414214), P.corner('tl')), 0.351153), P.on(L.through(P.on(L.through(P.mid('left'), P.center()), 0.414214), P.corner('tl')), 0.351153)), moving: P.corner('tl') }),
      ],
      say: bi("Отогните заднее крыло вниз горой по той же линии.", "Mountain-fold the back wing down along the same line."),
      check: bi("Оба крыла опущены и лежат одно за другим, сгибы совпадают.", "Both wings are down, one behind the other, and their creases coincide."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.12575, 0.1882], [0.11094, 0.41405], [0.15838, 0.23703], [0.38268, 0.57273], [0.45541, 0.5], [0.48853, 0.5], [0.60006, 0.6196], [0.61741, 0.62143], [0.65798, 0.57904], [0.61138, 0.61168], [0.50907, 0.44634], [0.57273, 0.38268], [0.39702, 0.26528], [0.36468, 0.29651], [0.2483, 0.2483], [0.175, 0.175]], tol: 0.01 },
  },
};
