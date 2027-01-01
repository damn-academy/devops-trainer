// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const magpie: ModelDef = {
  id: 'origami.model.magpie',
  title: bi("Сорока", "Magpie"),
  blurb: bi("Сорока с длинным прямым хвостом и маленькой головой.", "A magpie with a long straight tail and a small head."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "forest"], occasions: [],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей». Змея складывают пополам, а длинный хвост, голову и клюв делают тремя обратными складками на его концах. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В базе 25 моделей со словом «magpie» в названии, традиционных среди них нет.", "Designed for the course and folded from the kite base. The kite is folded in half, and the long tail, the head and the beak are three reverse folds at its ends. Before publication the model was checked against Gilad Aharoni's origami database (giladorigami.com). The database lists 25 models with \"magpie\" in the title, none of them traditional."),
  steps: [
    use('origami.base.kite'),
    {
      do: [
        mountain({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' }),
      ],
      say: bi("Сложите воздушного змея пополам горой вдоль длинной диагонали, то есть отогните одну половину назад, чтобы цветные клапаны остались снаружи.", "Mountain-fold the kite in half along its long diagonal, that is, fold one half back, so that the coloured flaps stay outside."),
      check: bi("Получился узкий треугольник, а цветные клапаны видны с обеих сторон.", "You have a narrow triangle, and the coloured flaps show on both sides."),
      mistakes: [
        {
          do: [valley({ line: O1(P.corner('bl'), P.corner('tr')), moving: P.on(L.through(P.corner('tl'), P.corner('tr')), 0.7), layers: 'all' })],
          why: bi("Если сложить змея долиной, то есть одну половину поверх другой, цветные клапаны окажутся внутри, и спинка птицы выйдет белой. Разверните лист и сложите его горой.", "If the kite is valley-folded, one half over the top of the other, the coloured flaps end up inside and the bird's back comes out white. Unfold it and fold it as a mountain."),
        },
      ],
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.55), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), Math.SQRT2 - 1)), 0.271168)), moving: P.corner('bl') }),
      ],
      say: bi("Вогните острый правый угол внутрь обратной складкой, чтобы он чуть приподнялся. Так получится длинный хвост.", "Inside-reverse fold the sharp right corner so it lifts slightly. This makes the long tail."),
      check: bi("Длинный хвост смотрит вправо и немного вверх.", "The long tail points to the right and slightly up."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.3), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), Math.SQRT2 - 1), P.corner('tr')), 0.578171)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните левый угол внутрь обратной складкой, чтобы он поднялся вверх. Так получится голова.", "Inside-reverse fold the left corner so it rises up. This makes the head."),
      check: bi("Голова поднята над левым концом тела.", "The head is raised above the left end of the body."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.1), P.on(L.through(P.on(L.through(P.corner('br'), P.corner('tr')), Math.SQRT2 - 1), P.corner('tr')), 0.30378)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните кончик головы внутрь обратной складкой, чтобы он смотрел влево. Так получится клюв.", "Inside-reverse fold the tip of the head so it points to the left. This makes the beak."),
      check: bi("Клюв смотрит влево. Сорока готова.", "The beak points to the left, and the magpie is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[1, 0.59216], [1, 0.41421], [0.41192, 0.17062], [0.28397, -0.18091], [0.27117, 0.11232], [0.55, 0.55], [0.70711, 0.70711], [0.71208, 0.70213], [1, 0.7529], [1.02636, 0.68047], [1.03746, 0.69631], [1.0533, 0.60645]], tol: 0.01 },
  },
};
