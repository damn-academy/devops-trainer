// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const pigeon: ModelDef = {
  id: 'origami.model.pigeon',
  title: bi("Голубь", "Pigeon"),
  blurb: bi("Сизый городской голубь с короткой шеей, круглой головой и длинным хвостом.", "A grey city pigeon with a short neck, a round head and a long tail."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "city"], occasions: [],
    sheets: 1, bases: ["origami.base.bird"], techniques: ["origami.inside-reverse", "origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 25], front: 'paper.grey', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 12,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «птица»: нижние клапаны сужаются и обратными складками становятся шеей и хвостом, а голова получается ещё одной обратной складкой, как у журавля, но с другими углами. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 105 моделей со словом «pigeon» в названии, из них 11 традиционных. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the bird base: the lower flaps are narrowed and reverse-folded into the neck and the tail, and the head is one more reverse fold, as in the crane but at other angles. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 105 models with \"pigeon\" in the title, 11 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.4), P.on(L.through(P.corner('tr'), P.on(L.through(P.on(L.through(P.mid('right'), P.center()), 0.414214), P.corner('br')), 0.351153)), 0.383132)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните правый узкий клапан обратной складкой внутрь, чтобы он смотрел вправо и вверх: из него выйдет шея.", "Inside-reverse fold the right narrow flap so it points up and to the right: it will become the neck."),
      check: bi("Клапан раскрылся между слоями тела и смотрит вправо и вверх; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points up and to the right; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.6), P.on(L.through(P.corner('bl'), P.on(L.through(P.mid('left'), P.center()), 0.668179)), 0.571261)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните левый узкий клапан обратной складкой внутрь, чтобы он смотрел влево: из него выйдет хвост.", "Inside-reverse fold the left narrow flap so it points to the left: it will become the tail."),
      check: bi("Клапан раскрылся между слоями тела и смотрит влево; складка у его основания одинакова спереди и сзади.", "The flap has opened between the layers of the body and points to the left; the crease at its base is the same at the front and at the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.17), P.on(L.through(P.corner('tr'), P.on(L.through(P.on(L.through(P.mid('right'), P.center()), 0.414214), P.corner('br')), 0.351153)), 0.12473)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните кончик шеи обратной складкой внутрь, чтобы он смотрел вперёд: получилась голова с коротким клювом.", "Inside-reverse fold the tip of the neck so it points forward: this makes the head with a short beak."),
      check: bi("Голова смотрит вправо, клюв короткий и чуть опущен.", "The head faces right, and the short beak points slightly down."),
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
    flat: { silhouette: [[0.2483, 0.2483], [0.26797, 0.29578], [0.19085, 0.28563], [-0.06742, 0.51213], [0.22817, 0.34147], [0.38268, 0.57273], [0.45541, 0.5], [0.5, 0.5], [0.5, 0.45541], [0.57273, 0.38268], [0.28782, 0.19232], [0.36202, 0.18583], [0.39636, 0.166], [0.43096, 0.08736], [0.37736, 0.16392], [0.21943, 0.14662], [0.2, 0.2]], tol: 0.01 },
  },
};
