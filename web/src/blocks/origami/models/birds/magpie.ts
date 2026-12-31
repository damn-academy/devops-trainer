// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const magpie: ModelDef = {
  id: 'origami.model.magpie',
  title: bi("Сорока", "Magpie"),
  blurb: bi("Сорока с длинным прямым хвостом и маленькой головой.", "A magpie with a long straight tail and a small head."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "forest"], occasions: [],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse", "origami.outside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: длинный хвост, голова и клюв получаются тремя обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 25 моделей со словом «magpie» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the long tail, the head and the beak come from three reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 25 models with \"magpie\" in the title, none of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
  steps: [
    use('origami.base.kite'),
    {
      do: [
        mountain({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' }),
      ],
      say: bi("Сложите воздушного змея пополам горой вдоль длинной диагонали, чтобы цветные клапаны остались снаружи.", "Mountain-fold the kite in half along its long diagonal so the coloured flaps stay outside."),
      check: bi("Получился узкий треугольник, а цветные клапаны видны с обеих сторон.", "You have a narrow triangle, and the coloured flaps show on both sides."),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' })],
          why: bi("Сложенный долиной змей прячет цветные клапаны внутрь, и спинка выйдет белой. Разверните лист и сложите его горой.", "Folded as a valley, the kite hides its coloured flaps inside and the back comes out white. Unfold it and fold it as a mountain."),
        },
      ],
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.55), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.271168)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол внутрь обратной складкой, чтобы он чуть приподнялся: это длинный хвост.", "Inside-reverse fold the sharp right corner so it lifts slightly: this is the long tail."),
      check: bi("Длинный хвост смотрит вправо и немного вверх.", "The long tail points to the right and slightly up."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.3), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214), P.corner('tr')), 0.578171)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните левый угол наружу обратной складкой, чтобы он поднялся вверх: это голова.", "Outside-reverse fold the left corner so it rises up: this is the head."),
      check: bi("Голова поднята над левым концом тела.", "The head is raised above the left end of the body."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.1), P.on(L.through(P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214), P.corner('tr')), 0.30378)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните кончик головы внутрь обратной складкой, чтобы он смотрел влево: это клюв.", "Inside-reverse fold the tip of the head so it points to the left: this is the beak."),
      check: bi("Клюв смотрит влево, сорока готова.", "The beak points to the left, and the magpie is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[1, 0.59216], [1, 0.41421], [0.41192, 0.17062], [0.28397, -0.18091], [0.27117, 0.11232], [0.55, 0.55], [0.70711, 0.70711], [0.71208, 0.70213], [1, 0.7529], [1.02636, 0.68047], [1.03746, 0.69631], [1.0533, 0.60645]], tol: 0.01 },
  },
};
