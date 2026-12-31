// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const bullfinch: ModelDef = {
  id: 'origami.model.bullfinch',
  title: bi("Снегирь", "Bullfinch"),
  blurb: bi("Круглый зимний снегирь с короткой шеей и коротким хвостом: украшение для новогодней ветки.", "A round winter bullfinch with a short neck and a short tail: a decoration for a New Year branch."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "winter", "simple"], occasions: ["new-year", "children"],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse", "origami.outside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.red', back: 'paper.grey', kinds: ["kami"] },
  difficulty: 1,
  minutes: 6,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: шея, голова и хвост получаются обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 2 модели со словом «bullfinch» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the neck, the head and the tail come from reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 2 models with \"bullfinch\" in the title, none of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.28), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), Math.SQRT2 - 1)), 0.230564)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол наружу обратной складкой, чтобы он смотрел вверх и вперёд: это голова.", "Outside-reverse fold the sharp right corner so it points up and forward: this is the head."),
      check: bi("Короткая голова поднята вправо и вверх над круглой грудкой.", "The short head is raised up and to the right above the round breast."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.08), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), Math.SQRT2 - 1)), 0.075746)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните кончик головы наружу обратной складкой, чтобы получился короткий клюв.", "Outside-reverse fold the tip of the head to make a short beak."),
      check: bi("Короткий клюв смотрит вправо и чуть вниз.", "The short beak points to the right and slightly down."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.22), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), Math.SQRT2 - 1), P.corner('tr')), 0.887409)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните левый угол внутрь обратной складкой, чтобы короткий хвост чуть приподнялся.", "Inside-reverse fold the left corner so the short tail lifts slightly."),
      check: bi("Хвост чуть приподнят, и снегирь сидит, нахохлившись.", "The tail lifts a little, and the bullfinch sits all puffed up."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.23056, 0.0955], [0.28, 0.28], [0.78, 0.78], [1, 0.93405], [1.06198, 0.91149], [1, 0.88259], [1, 0.41421], [0.31956, 0.13237], [0.3532, 0.00679], [0.33258, -0.03744], [0.25067, -0.04102], [0.31301, -0.01195]], tol: 0.01 },
  },
};
