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
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: шея, голова и хвост получаются обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 160 моделей со словом «goose» в названии, из них 3 традиционные. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the neck, the head and the tail come from reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 160 models with \"goose\" in the title, 3 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.5), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.411722)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол наружу обратной складкой, чтобы он поднялся вперёд и вверх: это длинная шея.", "Outside-reverse fold the sharp right corner so it rises forward and up: this is the long neck."),
      check: bi("Длинная шея наклонена вправо и вверх.", "The long neck leans up and to the right."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.16), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.146949)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните конец шеи наружу обратной складкой, чтобы голова смотрела вперёд и немного вниз.", "Outside-reverse fold the end of the neck so the head looks forward and slightly down."),
      check: bi("Голова с клювом смотрит вправо и немного вниз.", "The head with the beak looks to the right and slightly down."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.18), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214), P.corner('tr')), 0.836007)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните левый угол внутрь обратной складкой, чтобы хвост поднялся.", "Inside-reverse fold the left corner so the tail rises."),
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
