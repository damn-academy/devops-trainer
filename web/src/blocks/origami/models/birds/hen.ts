// Generated from the P6 reference description; the 2D diagram and the 3D fold come from these steps.
import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, outsideReverse, use, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

export const hen: ModelDef = {
  id: 'origami.model.hen',
  title: bi("Курица", "Hen"),
  blurb: bi("Деревенская курица с высоким хвостом и короткой шеей.", "A farmyard hen with a high tail and a short neck."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'birds', tags: ["bird", "farm", "simple"], occasions: ["children"],
    sheets: 1, bases: ["origami.base.kite"], techniques: ["origami.mountain", "origami.inside-reverse", "origami.outside-reverse"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.orange', back: 'paper.white', kinds: ["kami"] },
  difficulty: 2,
  minutes: 8,
  designNote: bi("Модель придумана для курса и складывается из базовой формы «воздушный змей»: шея, голова и хвост получаются обратными складками у концов сложенного пополам змея. Углы и места складок подбирались на эталонном симуляторе курса, пока силуэт не стал узнаваемым, а все шаги не сложились без разрывов. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 109 моделей со словом «hen» в названии, из них 4 традиционные. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course and folded from the kite base: the neck, the head and the tail come from reverse folds at the ends of the kite folded in half. The angles and positions of the folds were tuned on the course's reference simulator until the silhouette was recognisable and every step folded without tearing. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 109 models with \"hen\" in the title, 4 of them traditional. The database lists titles, designers and books but not diagrams, so the check shows how many models on this subject already exist and cannot prove that none of them folds the same way."),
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
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.3), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.292186)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните острый правый угол наружу обратной складкой, чтобы он встал вертикально: это шея.", "Outside-reverse fold the sharp right corner so it stands upright: this is the neck."),
      check: bi("Короткая шея стоит вертикально у правого конца тела.", "A short neck stands upright at the right end of the body."),
    },
    {
      do: [
        outsideReverse({ line: O1(P.on(L.through(P.corner('bl'), P.corner('tr')), 0.1), P.on(L.through(P.corner('bl'), P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214)), 0.102512)), moving: P.corner('bl') }),
      ],
      say: bi("Выверните верхушку шеи наружу обратной складкой, чтобы она смотрела вперёд: это голова с клювом.", "Outside-reverse fold the top of the neck so it points forward: this is the head with the beak."),
      check: bi("Голова смотрит вправо и чуть вниз.", "The head faces right and slightly down."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.32), P.on(L.through(P.on(L.through(P.corner('tl'), P.corner('tr')), 0.414214), P.corner('tr')), 0.574832)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните левый угол внутрь обратной складкой, чтобы хвост поднялся высоко вверх.", "Inside-reverse fold the left corner so the tail rises high."),
      check: bi("Хвост стоит почти вертикально над спиной.", "The tail stands almost upright above the back."),
    },
    {
      do: [
        insideReverse({ line: O1(P.on(L.through(P.corner('tr'), P.corner('bl')), 0.12), P.on(L.through(P.on(L.through(P.corner('br'), P.corner('tr')), 0.414214), P.corner('tr')), 0.317765)), moving: P.corner('tr') }),
      ],
      say: bi("Выверните кончик хвоста внутрь обратной складкой, чтобы он отогнулся назад.", "Inside-reverse fold the tip of the tail so it bends backwards."),
      check: bi("Конец хвоста загнут назад, и курица готова.", "The end of the tail bends backwards, and the hen is finished."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.48181, 0.08333], [0.47429, 0.02623], [0.36596, 0.00221], [0.43183, 0.04833], [0.29219, 0.12103], [0.3, 0.3], [0.70711, 0.70711], [0.72438, 0.68984], [1, 0.75094], [1.02526, 0.69677], [1.04312, 0.72228], [1.06122, 0.61966], [1, 0.60036], [1, 0.41421], [0.40943, 0.16959]], tol: 0.01 },
  },
};
