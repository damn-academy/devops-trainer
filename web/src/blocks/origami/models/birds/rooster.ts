// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const rooster: ModelDef = {
  id: 'origami.model.rooster',
  title: bi("Петух", "Rooster"),
  blurb: bi("Гордый петух с высоко поднятым хвостом и выпяченной грудью.", "A proud rooster with its tail held high and its chest thrust out."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "farm"], occasions: ["children"],
    sheets: 1, bases: ["origami.base.bird"], techniques: ["origami.inside-reverse", "origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.red', back: 'paper.white', kinds: ["kami"] },
  difficulty: 3,
  minutes: 15,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «птица»: нижние клапаны сужаются и обратными складками становятся шеей и хвостом, а голова получается ещё одной обратной складкой, как у журавля, но с другими углами. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 191 модель со словом «rooster» в названии, из них 4 традиционные. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the bird base: the lower flaps are narrowed and reverse-folded into the neck and the tail, and the head is one more reverse fold, as in the crane but at other angles. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 191 models with \"rooster\" in the title, 4 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.55), P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), 0.668179)), 0.648123)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните правый узкий клапан обратной складкой внутрь, чтобы он смотрел вверх: из него выйдет шея.", "Inside-reverse fold the right narrow flap so it points upwards: it will become the neck."),
      check: bi("Клапан раскрылся между слоями тела и смотрит вверх; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points upwards; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.7), P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), 0.668179)), 0.796772)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните левый узкий клапан обратной складкой внутрь, чтобы он смотрел влево и вверх: из него выйдет хвост.", "Inside-reverse fold the left narrow flap so it points up and to the left: it will become the tail."),
      check: bi("Клапан раскрылся между слоями тела и смотрит влево и вверх; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points up and to the left; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.16), P.on(L.through(P.corner('tr'), P.on(L.through(P.mid('right'), P.center()), 0.668179)), 0.155067)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните кончик шеи обратной складкой внутрь, чтобы он смотрел вперёд: это голова с клювом.", "Inside-reverse fold the tip of the neck so it points forward: this is the head with the beak."),
      check: bi("Голова смотрит вправо над прямой шеей.", "The head faces right above the straight neck."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.25), P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), 0.668179)), 0.45727)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните верхнюю часть хвоста обратной складкой внутрь, чтобы она отогнулась вперёд, как перо петушиного хвоста.", "Inside-reverse fold the upper part of the tail so it bends forward like a feather of a rooster's tail."),
      check: bi("Хвост поднят высоко, а его конец изогнут вперёд.", "The tail is held high, and its end curves forward."),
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
    flat: { silhouette: [[0.26619, 0.39839], [0.35649, 0.58149], [0.43236, 0.65736], [0.60311, 0.70311], [0.42048, 0.61305], [0.40397, 0.55143], [0.45541, 0.5], [0.5, 0.5], [0.5, 0.45541], [0.52428, 0.43113], [0.52909, 0.43071], [0.53794, 0.41747], [0.57273, 0.38268], [0.56475, 0.37735], [0.5809, 0.35318], [0.55994, 0.37414], [0.32406, 0.21653], [0.28474, 0.26339], [0.2483, 0.2483], [0.30192, 0.37776]], tol: 0.01 },
  },
};
