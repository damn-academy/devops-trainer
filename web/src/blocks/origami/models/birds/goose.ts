// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const goose: ModelDef = {
  id: 'origami.model.goose',
  title: bi("Гусь", "Goose"),
  blurb: bi("Гусь вытянул длинную шею вперёд и вверх, будто гогочет на весь двор.", "A goose stretches its long neck forward and up, as if honking at the whole yard."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "farm"], occasions: [],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.outside-reverse", "origami.crimp"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.grey', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 10,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей». Змея складывают пополам, а шею, голову и хвост делают обратными складками на его концах. Перед публикацией модель сверили с базой моделей Гилада Аарони (giladorigami.com). В базе 160 моделей со словом «goose» в названии, из них 3 традиционные.", "Designed for the course and folded from the kite base. The kite is folded in half, and the neck, the head and the tail are reverse folds at its ends. Before publication the model was checked against Gilad Aharoni's origami database (giladorigami.com). The database lists 160 models with \"goose\" in the title, 3 of them traditional."),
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
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.5), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.411722)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол наружной обратной складкой, чтобы он поднялся вперёд и вверх. Так получится длинная шея.", "Outside-reverse fold the sharp right corner so it rises forward and up. This makes the long neck."),
      check: bi("Длинная шея наклонена вправо и вверх.", "The long neck leans up and to the right."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.16), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.146949)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните конец шеи наружной обратной складкой, чтобы голова смотрела вперёд и немного вниз.", "Outside-reverse fold the end of the neck so the head looks forward and slightly down."),
      check: bi("Голова с клювом смотрит вправо и немного вниз.", "The head with the beak looks to the right and slightly down."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.18), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214), P.corner('tr')), 0.836007)), moving: P.corner('tr') }),
      ],
      say: bi("Вогните левый угол внутрь обратной складкой, чтобы хвост поднялся.", "Inside-reverse fold the left corner so the tail rises."),
      check: bi("Хвост поднят под углом, а гусь стоит, вытянув шею.", "The tail is raised at an angle, and the goose stands with its neck stretched out."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.42849, -0.07759], [0.54881, -0.00812], [0.41172, 0.17054], [0.5, 0.5], [0.82, 0.82], [1, 0.90394], [1.07359, 0.84219], [1, 0.83575], [1, 0.41421], [0.57064, 0.23637], [0.62445, 0.03555], [0.58619, -0.05682]], tol: 0.01 },
  },
};
