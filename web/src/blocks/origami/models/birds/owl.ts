// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { rotate, use, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const owl: ModelDef = {
  id: 'origami.model.owl',
  title: bi("Сова", "Owl"),
  blurb: bi("Сова анфас с ушками-пёрышками и треугольным клювом, сложенная из базовой формы «квадрат».", "A front-facing owl with feather ears and a triangular beak, folded from the preliminary base."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "forest", "night"], occasions: ["children"],
    sheets: 1, bases: ["origami.base.preliminary"], techniques: ["origami.valley"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.brown', back: 'paper.cream', kinds: ["kami"] },
  difficulty: 2,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «квадрат»: ушки и лицо получаются тремя простыми складками верхних углов. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 428 моделей со словом «owl» в названии, из них 5 традиционных. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the preliminary base: the ears and the face come from three simple folds of the upper corners. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 428 models with \"owl\" in the title, 5 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
  steps: [
    use('origami.base.preliminary'),
    {
      do: [
        rotate({ deg: 180 }),
      ],
      say: bi("Поверните базовую форму «квадрат» открытыми углами вверх.", "Turn the preliminary base so its open corners point up."),
    },
    {
      do: [
        valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }),
      ],
      say: bi("Сложите верхний угол переднего слоя вниз до нижнего угла.", "Fold the top corner of the front layer down to the bottom corner."),
      check: bi("Передний слой сложен пополам, сверху открылись углы остальных слоёв.", "The front layer is folded in half, and the corners of the other layers show at the top."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('tr'), P.center()), 0.45), P.on(L.through(P.corner('tr'), P.mid('right')), 0.3)), moving: P.corner('tr') }),
      ],
      say: bi("Отогните правый из верхних углов вниз и наружу, чтобы его кончик выглянул за правый край: это ушко.", "Fold the right one of the top corners down and outwards so its tip shows beyond the right edge: this is an ear."),
      check: bi("Справа над плечом торчит острый кончик ушка.", "The sharp tip of an ear sticks out above the shoulder on the right."),
    },
    {
      do: [
        valley({ line: O1(P.on(L.through(P.corner('bl'), P.center()), 0.45), P.on(L.through(P.corner('bl'), P.mid('bottom')), 0.3)), moving: P.corner('bl') }),
      ],
      say: bi("Отогните так же левый угол: получилось второе ушко.", "Fold the left corner in the same way: this is the second ear."),
      check: bi("Два ушка торчат в стороны симметрично.", "The two ears stick out symmetrically."),
    },
    {
      do: [
        valley({ line: O2(P.corner('tl'), P.on(L.through(P.corner('tl'), P.center()), 0.62)), moving: P.corner('tl') }),
      ],
      say: bi("Сложите оставшийся верхний угол вниз так, чтобы его кончик оказался чуть ниже середины: это лицо и клюв.", "Fold the remaining top corner down so its tip lands slightly below the middle: this is the face and the beak."),
      check: bi("Верх стал плоским, между ушками лежит широкий треугольник, а его острый кончик внизу и есть клюв. Сова готова.", "The top is now flat, a wide triangle lies between the ears, and its sharp tip at the bottom is the beak. The owl is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0, -0.5], [-0.5, -0.5], [-0.5, 0], [-0.25714, 0], [-0.27, 0.09], [-0.15, 0], [-0.19, -0.12], [-0.12, -0.19], [0, -0.15], [0.09, -0.27], [0, -0.25714]], tol: 0.01 },
  },
};
