import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { insideReverse, mountain, rotate } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';
import { dragonfly } from './dragonfly';

// The bird base with both lower flaps narrowed, shared with the dragonfly (its first five steps).
const NARROW_BIRD = dragonfly.steps.slice(0, 5);

export const stagBeetle: ModelDef = {
  id: 'origami.model.stag-beetle',
  title: bi("Жук-олень", "Stag beetle"),
  blurb: bi("Коричневый жук-олень с длинным телом и двумя изогнутыми челюстями, которые сходятся клещами.", "A brown stag beetle with a long body and two curved jaws closing like pincers."),
  origin: { kind: 'course', note: bi("Модель придумана для курса.", "Designed for the course."), sources: [] },
  catalog: {
    category: 'insects', tags: ["insect", "forest"], occasions: [],
    sheets: 1, bases: ['origami.base.bird'], techniques: ["origami.inside-reverse", "origami.valley", "origami.mountain"],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.brown', back: 'paper.black', kinds: ["kami"] },
  difficulty: 3,
  minutes: 20,
  designNote: bi("Модель придумана для курса второго прохода и складывается из базовой формы «птица», как стрекоза курса: нижние клапаны сужаются и становятся длинными узкими лучами. Каждый луч дважды выворачивается обратной складкой внутрь: сначала наружу, потом кончиком внутрь, поэтому два луча расходятся и снова сходятся, как челюсти жука-оленя. Верхний ромб базовой формы становится телом. Каждую складку проверили настоящим движком курса: модель складывается без разрывов и без пересечения слоёв. 31 декабря 2026 года мы сверили модель с базой оригами Гилада Ахарони. В ней 72 модели со словом «stag beetle» в названии, традиционных среди них нет. База хранит названия, авторов и книги, но не схемы, поэтому сверка показывает, сколько моделей на эту тему уже придумано, и не может доказать, что ни одна из них не складывается так же.", "Designed for the course in its second pass and folded from the bird base, like the course's dragonfly: the lower flaps are narrowed into long thin points. Each point is inside-reverse folded twice, first outwards and then with its tip inwards, so the two points spread apart and close again like a stag beetle's jaws. The upper diamond of the base becomes the body. Every fold was checked with the course's real engine: the model folds without tearing and without layers passing through each other. On 31 December 2026 we checked the model against Gilad Aharoni's origami database. It lists 72 models with \\"),
  steps: [
    ...NARROW_BIRD,
    {
      do: [insideReverse({ line: L.now([0.25, 0.3], [0.315, 0.0071]), moving: P.corner('tr') })],
      say: bi("Выверните правый узкий луч обратной складкой внутрь так, чтобы он отошёл от средней линии вправо примерно на четверть прямого угла. Сгиб начинается на средней линии чуть ниже середины фигуры.", "Inside-reverse fold the right thin point so that it moves away from the centre line to the right by about a quarter of a right angle. The fold starts on the centre line a little below the middle of the figure."),
      check: bi("Правый луч отходит от средней линии вниз и вправо.", "The right point leaves the centre line downwards and to the right."),
    },
    {
      do: [insideReverse({ line: L.now([0.25, 0.3], [0.185, 0.0071]), moving: P.corner('bl') })],
      say: bi("Так же выверните левый луч влево, симметрично правому.", "Inside-reverse fold the left point to the left in the same way, symmetrically to the right one."),
      check: bi("Два луча расходятся книзу, как буква «Л».", "The two points spread downwards like an upside-down V."),
    },
    {
      do: [insideReverse({ line: L.now([0.352, 0.081], [0.352, -0.2]), moving: P.corner('tr') })],
      say: bi("Выверните кончик правого луча обратной складкой внутрь по вертикальной линии примерно на трёх пятых его длины, чтобы кончик повернул к середине. Получилась изогнутая челюсть.", "Inside-reverse fold the tip of the right point along a vertical line about three fifths of the way along it, so that the tip turns towards the middle. This makes a curved jaw."),
      check: bi("Кончик правого луча смотрит вниз и к средней линии.", "The tip of the right point looks down and towards the centre line."),
    },
    {
      do: [insideReverse({ line: L.now([0.148, 0.081], [0.148, -0.2]), moving: P.corner('bl') })],
      say: bi("Так же поверните к середине кончик левого луча.", "Turn the tip of the left point towards the middle in the same way."),
      check: bi("Кончики двух челюстей сходятся друг к другу, как клещи.", "The tips of the two jaws point towards each other like pincers."),
    },
    {
      do: [mountain({ line: L.now([0, 0.82], [1, 0.82]), moving: P.now(0.25, 0.87), layers: 'all' })],
      say: bi("Отогните назад горой верхний острый кончик ромба, чтобы конец брюшка стал тупым.", "Mountain-fold the sharp top tip of the diamond behind so that the end of the abdomen becomes blunt."),
      check: bi("Верх ромба срезан коротким прямым краем.", "The top of the diamond is cut off by a short straight edge."),
    },
    {
      do: [rotate({ deg: 180 })],
      say: bi("Поверните жука челюстями вверх: ромб стал телом, а изогнутые лучи стали большими челюстями. Жук-олень готов.", "Turn the beetle round with its jaws at the top: the diamond has become the body, and the curved points the big jaws. The stag beetle is finished."),
      check: bi("Наверху две изогнутые челюсти сходятся клещами, под ними длинное тело.", "At the top two curved jaws close like pincers, with the long body below them."),
    },
  ],
  final: {
    view: { yaw: 0, pitch: 0 },
  },
  expect: {
    flat: { silhouette: [[0.3063, 0.5749], [0.352, 0.6728], [0.352, 0.7264], [0.2833, 0.82], [0.3367, 0.7056], [0.2923, 0.6451], [0.25, 0.4543], [0.2077, 0.6451], [0.1633, 0.7056], [0.2167, 0.82], [0.148, 0.7264], [0.148, 0.6728], [0.1937, 0.5749], [0.1156, 0.1823], [0.2183, -0.0657], [0.2817, -0.0657], [0.3844, 0.1823]], tol: 0.01 },
  },
};
