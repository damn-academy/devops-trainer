import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, rotate } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Jarl Torvind: a viking chieftain from an imaginary northern fjord.
// Recognisable by the steel helmet with a nose guard and two pale horns rising at the sides,
// never by any comic, film or game viking: no braids, no wings, no named helmet.

const c = P.corner;
/** A segment in the frame of the turned triangle: the long fold on top at y = 0.5, the point at (0.5, -0.207). */
const seg = (a: [number, number], b: [number, number]) => L.now(a, b);

/** The helmet: the triangle, its corners folded down, the horns and the brim with the nose guard. */
const helmet = [
  {
    do: [valley({ line: L.diag('b'), moving: c('tr'), layers: 'all' }), rotate({ deg: 45 })],
    say: bi(
      'Положите квадрат охристой стороной вверх и сложите его пополам по диагонали, перенося правый верхний угол на левый нижний. Поверните треугольник длинной складкой вверх, прямым углом вниз.',
      'Lay the square ochre side up and fold it in half along the diagonal, taking the top right corner onto the bottom left one. Turn the triangle with its long fold at the top and the right angle at the bottom.',
    ),
    check: bi('Перед вами серебристый треугольник остриём вниз, а его длинный сгиб лежит сверху горизонтально.', 'You have a silver triangle pointing down, with its long fold lying horizontally at the top.'),
  },
  {
    do: [valley({ line: O1(P.now(0.5, 0.5), P.now(0.146, 0.146)), moving: c('tl'), layers: 'all' })],
    say: bi(
      'Сложите левый угол треугольника вниз, к нижнему острию, всеми слоями. Сгиб пройдёт от середины верхнего края к середине левой стороны.',
      'Fold the left corner of the triangle down to the bottom point through all the layers. The fold runs from the middle of the top edge to the middle of the left side.',
    ),
    check: bi('Левый угол лёг точно на нижнее острие, а слева появился прямой угол.', 'The left corner lies exactly on the bottom point, and a right angle has appeared on the left.'),
  },
  {
    do: [valley({ line: O1(P.now(0.5, 0.5), P.now(0.854, 0.146)), moving: c('br'), layers: 'all' })],
    say: bi('Так же сложите вниз правый угол. Получился квадрат, стоящий на углу.', 'Fold the right corner down in the same way. You now have a square standing on a corner.'),
    check: bi('Два клапана встречаются на вертикальной середине, их кончики лежат на нижнем острие.', 'The two flaps meet on the vertical middle, and their tips lie on the bottom point.'),
  },
  {
    do: [valley({ line: seg([0.5, 0.2], [0.252, 0.04]), moving: c('tl'), layers: { top: 1 } })],
    say: bi(
      'Поднимите кончик левого клапана вверх и наружу косым сгибом. Сгиб начинается на середине чуть ниже уровня боковых углов и уходит вниз влево к середине нижней левой стороны клапана. Кончик выйдет за край шлема и станет левым рогом.',
      'Fold the tip of the left flap up and outwards with a slanting fold. The fold starts on the middle a little below the level of the side corners and runs down to the left, to the middle of the flap\'s lower left side. The tip comes out beyond the edge of the helmet and becomes the left horn.',
    ),
    check: bi('Слева над краем шлема торчит острый рог, направленный вверх и наружу.', 'A sharp horn sticks out above the edge of the helmet on the left, pointing up and outwards.'),
    mistakes: [
      {
        do: [valley({ line: seg([0.5, 0.05], [0.323, -0.031]), moving: c('tl'), layers: { top: 1 } })],
        why: bi(
          'Сгиб начат слишком низко, поэтому кончик клапана остался внутри шлема и рога не видно. Разверните кончик и начните сгиб выше, почти у боковых углов.',
          'The fold starts too low, so the tip of the flap stays inside the helmet and no horn shows. Unfold the tip and start the fold higher, almost level with the side corners.',
        ),
      },
    ],
  },
  {
    do: [valley({ line: seg([0.5, 0.2], [0.748, 0.04]), moving: c('br'), layers: { top: 1 } })],
    say: bi('Так же поднимите кончик правого клапана: получится правый рог.', 'Fold the tip of the right flap up in the same way to make the right horn.'),
    check: bi('Два рога одинаковы и расходятся от шлема в стороны и вверх.', 'The two horns match and spread up and out from the helmet.'),
  },
  {
    do: [valley({ line: seg([0, 0.02], [1, 0.02]), moving: c('tr'), layers: { top: 1 } })],
    say: bi(
      'Поднимите передний слой нижнего острия вверх по горизонтали, проходящей чуть выше нижних углов рогов. Задний слой оставьте висеть внизу: это борода.',
      'Fold the front layer of the bottom point up along a horizontal line just above the lower corners of the horns. Leave the back layer hanging down: this is the beard.',
    ),
    check: bi(
      'Над бородой лежит охристый треугольник остриём вверх, а внизу висит охристая борода.',
      'An ochre triangle pointing up lies above the beard, and the ochre beard hangs below.',
    ),
  },
  {
    do: [valley({ line: seg([0, 0.15], [1, 0.15]), moving: c('tr'), layers: { top: 1 } })],
    say: bi(
      'Отогните кончик этого треугольника обратно вниз так, чтобы он опустился на бороду. Охристая полоса станет краем шлема, а серебристый кончик — наносником.',
      'Fold the tip of this triangle back down so that it drops onto the beard. The ochre band becomes the rim of the helmet, and the silver tip becomes the nose guard.',
    ),
    check: bi(
      'Под охристым краем шлема посередине торчит вниз серебристый наносник, а под ним продолжается борода.',
      'A silver nose guard points down from the middle of the ochre rim, and the beard continues below it.',
    ),
  },
];

export const jarlTorvind: ModelDef = {
  id: 'origami.model.jarl-torvind',
  title: bi('Ярл Торвинд: рогатый шлем', 'Jarl Torvind: horned helmet'),
  blurb: bi(
    'Голова викинга в остроконечном серебристом шлеме с наносником, с двумя рогами и рыжей бородой клином: девять шагов из квадрата.',
    'A viking head in a pointed silver helmet with a nose guard, two horns and a wedge of ginger beard: nine steps from a square.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Модель начинается с треугольника, сложенного пополам по диагонали; боковые углы опускаются к нижнему острию, как в традиционном бумажном шлеме кабуто. Дальше последовательность своя. Кончики клапанов отгибаются вверх и наружу так, что выходят за край шлема рогами. Передний слой нижнего острия поднимается и отгибается обратно: охристая полоса становится краем шлема, а серебристый кончик наносником. Задний слой остаётся висеть внизу охристым клином бороды, поэтому голова читается как викинг, а не как самурай. Первая версия, по словам слепого зрителя, походила на тюльпан, поэтому во втором проходе модель переделана; результат проверен рендером настоящего движка. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The model starts from a triangle folded in half along the diagonal, and the side corners go down to the bottom point, as in the traditional paper kabuto helmet. From there the sequence is our own. The tips of the flaps are folded up and outwards so that they come out beyond the edge of the helmet as horns. The front layer of the bottom point is folded up and back down: the ochre band becomes the rim of the helmet, and the silver tip becomes the nose guard. The back layer stays hanging below as an ochre wedge of beard, so the head reads as a viking rather than a samurai. A blind viewer said the first version looked like a tulip, so the second pass redesigned the model; the result was checked on a render of the real engine. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['viking', 'helmet', 'horns', 'beard', 'gallery:jarl-torvind'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.silver', back: 'paper.ochre', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 8,
  steps: [
    ...helmet,
    {
      do: [mountain({ line: seg([0.146, 0.26], [0.26, 0.146]), moving: P.now(0.15, 0.146), layers: 'all' })],
      say: bi(
        'Отогните назад левый боковой угол шлема, который выглядывает из-под рога, чтобы край шлема стал ровным.',
        'Fold behind the left side corner of the helmet that peeks out under the horn, so that the edge of the helmet is even.',
      ),
      check: bi('Слева под рогом больше не торчит угол шлема.', 'The corner of the helmet no longer sticks out under the horn on the left.'),
    },
    {
      do: [mountain({ line: seg([0.854, 0.26], [0.74, 0.146]), moving: P.now(0.85, 0.146), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый боковой угол. Остроконечный шлем, как у древних северных воинов, готов.',
        'Fold the right side corner behind in the same way. The pointed helmet of the ancient northern warriors is finished.',
      ),
      check: bi(
        'Шлем остроконечный, рога расходятся из-под его краёв, а под наносником висит борода.',
        'The helmet is pointed, the horns spread from under its edges, and the beard hangs below the nose guard.',
      ),
    },
  ],
  alternatives: [
    {
      id: 'origami.model.jarl-torvind.v2',
      title: bi('Ярл Торвинд: шлем с плоским куполом', 'Jarl Torvind: helmet with a flat dome'),
      blurb: bi(
        'Тот же ярл, у которого острая макушка шлема отогнута назад, поэтому купол становится плоским, а боковые углы шлема видны из-под рогов.',
        'The same jarl with the sharp top of the helmet folded behind, so the dome is flat, and the side corners of the helmet show under the horns.',
      ),
      note: bi(
        'Восемь шагов: вместо подгибания боковых углов макушка отгибается назад через все слои, и сгиб должен пройти точно по горизонтали.',
        'Eight steps: instead of tucking the side corners, the top is folded behind through all the layers, and the fold must run exactly horizontally.',
      ),
      difficulty: 2,
      minutes: 8,
      steps: [
        ...helmet,
        {
          do: [mountain({ line: seg([0.36, 0.4], [0.64, 0.4]), moving: P.now(0.5, 0.49), layers: 'all' })],
          say: bi(
            'Отогните острую макушку шлема назад по горизонтали. Купол станет плоским сверху, и шлем викинга готов.',
            'Fold the sharp top of the helmet behind along a horizontal line. The dome becomes flat on top, and the viking\'s helmet is finished.',
          ),
          check: bi(
            'Серебристый шлем с плоским верхом и двумя рогами сидит над охристой бородой, а посередине вниз смотрит наносник.',
            'The silver helmet with a flat top and two horns sits above the ochre beard, and the nose guard points down in the middle.',
          ),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.jarl-torvind.v2 */ [[0.5, -0.2071], [0.8536, 0.1464], [0.8056, 0.1944], [0.8709, 0.3678], [0.7066, 0.2934], [0.6, 0.4], [0.4, 0.4], [0.2934, 0.2934], [0.1291, 0.3678], [0.1944, 0.1944], [0.1464, 0.1464]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.jarl-torvind */ [[0.5, -0.094], [0.8159, 0.2219], [0.8709, 0.3678], [0.7066, 0.2934], [0.5, 0.5], [0.2934, 0.2934], [0.1291, 0.3678], [0.1841, 0.2219]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const jarlTorvindGallery = {
  slug: 'jarl-torvind',
  name: bi('Ярл Торвинд', 'Jarl Torvind'),
  archetype: bi('викинг в рогатом шлеме с бородой', 'a viking in a horned helmet with a beard'),
  recognisedBy: bi(
    'Викинга узнают по серебристому шлему с наносником, по двум рогам, которые расходятся из-под его краёв, и по рыжей бороде клином.',
    'The viking is recognised by the silver helmet with a nose guard, the two horns spreading from under its edges and the wedge of ginger beard.',
  ),
  rightsCheck: bi(
    'Шлем с наносником и рогами — общий образ викинга из книжной иллюстрации и театра; у ярла нет кос, крыльев и примет какого-либо героя комиксов, фильмов или игр, а имя придумано для курса.',
    'A helmet with a nose guard and horns is the common image of a viking from book illustration and the stage; the jarl has no braids, no wings and no feature of any comic, film or game hero, and the name was invented for the course.',
  ),
  models: ['origami.model.jarl-torvind', 'origami.model.jarl-torvind.v2'],
};
