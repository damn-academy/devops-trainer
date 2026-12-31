import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Jarl Torvind: a viking chieftain from an imaginary northern fjord.
// Recognisable by the steel helmet with a nose guard and two pale horns rising at the sides,
// never by any comic, film or game viking: no braids, no wings, no named helmet.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const axis = L.diag('a');
const a = (t: number) => P.on(axis, t);

export const jarlTorvind: ModelDef = {
  id: 'origami.model.jarl-torvind',
  title: bi('Ярл Торвинд: рогатый шлем', 'Jarl Torvind: horned helmet'),
  blurb: bi(
    'Голова викинга в стальном шлеме с наносником, с двумя светлыми рогами и бородой клином: пять шагов из квадрата.',
    'A viking head in a steel helmet with a nose guard, two pale horns and a wedge of beard: five steps from a square.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Модель начинается с треугольника, сложенного пополам по диагонали. Кончик верхнего слоя, отогнутый вниз, открывает серебристую сторону и вместе с вершиной даёт ромб шлема с наносником. Два нижних угла сложены вверх через все слои по линиям из середины основания, поэтому они поднимаются выше шлема светлыми рогами, а их клапаны внизу сходятся клином бороды. Узнаваемость держится на рогах, поднятых по бокам шлема. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The model starts from a triangle folded in half along the diagonal. The tip of the top layer, folded down, shows the silver side and together with the apex forms the diamond of the helmet with its nose guard. The two bottom corners are folded up through all layers along lines from the middle of the base, so they rise above the helmet as pale horns, and their flaps meet below as a wedge of beard. The character is recognised by the horns rising at the sides of the helmet. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['viking', 'helmet', 'horns', 'beard', 'gallery:jarl-torvind'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.silver', back: 'paper.ivory', start: 'colour-up', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [rotate({ deg: 45 })],
      say: bi(
        'Положите квадрат серебристой стороной вверх и поверните его углом к себе. Серебристая сторона станет шлемом, светлая — рогами и бородой.',
        'Lay the square silver side up and turn it so that a corner points towards you. The silver side becomes the helmet, and the pale side becomes the horns and the beard.',
      ),
    },
    {
      do: [valley({ line: L.diag('b'), moving: c('bl') })],
      say: bi(
        'Поднимите нижний угол к верхнему и сложите квадрат пополам по диагонали. Получился треугольник вершиной вверх, спереди он светлый.',
        'Bring the bottom corner up to the top corner and fold the square in half along the diagonal. You now have a triangle pointing up, pale at the front.',
      ),
      check: bi(
        'Два угла сошлись наверху точно один на другом, а основание треугольника лежит горизонтально.',
        'The two corners meet exactly on top of each other at the top, and the base of the triangle lies level.',
      ),
    },
    {
      do: [valley({ line: O2(c('bl'), a(0.625)), moving: c('bl') })],
      say: bi(
        'Отогните вниз только верхний слой вершины так, чтобы угол лёг на середину треугольника на четверть его высоты выше основания. Открылась серебристая сторона: вместе с вершиной она образует ромб шлема, а нижняя половина ромба станет наносником.',
        'Fold only the top layer of the apex down so that its corner lands on the middle of the triangle a quarter of its height above the base. The silver side shows: together with the apex it forms the diamond of the helmet, and the lower half of the diamond becomes the nose guard.',
      ),
      check: bi(
        'В верхней части треугольника серебристый ромб, а нижний его угол смотрит вниз, на середину основания.',
        'A silver diamond sits in the upper part of the triangle, and its lower corner points down towards the middle of the base.',
      ),
      mistakes: [
        {
          do: [valley({ line: O2(c('bl'), a(0.625)), moving: c('bl'), layers: 'all' })],
          why: bi(
            'Вершина сложена вместе с задним слоем, поэтому треугольник стал короче, а шлема не видно. Разверните сгиб и опустите только передний слой.',
            'The apex was folded together with the back layer, so the triangle became shorter and there is no helmet. Undo the fold and bring down only the front layer.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: O1(P.center(), on(c('tl'), c('tr'), 1 / 3)), moving: c('tl'), layers: 'all' })],
      say: bi(
        'Сложите левый нижний угол вверх через все слои по линии от середины основания к точке на левой стороне треугольника, на трети её длины от угла. Угол поднимется выше шлема и станет левым рогом.',
        'Fold the bottom left corner up through all layers along a line from the middle of the base to a point on the left side of the triangle, a third of its length from the corner. The corner rises above the helmet and becomes the left horn.',
      ),
      check: bi(
        'Светлый острый рог торчит вверх слева от шлема, а его нижний край идёт от середины основания.',
        'A pale pointed horn sticks up to the left of the helmet, and its lower edge runs from the middle of the base.',
      ),
    },
    {
      do: [valley({ line: O1(P.center(), on(c('br'), c('tr'), 1 / 3)), moving: c('br'), layers: 'all' })],
      say: bi(
        'Так же сложите правый нижний угол. Два клапана сходятся внизу клином, это борода ярла, а над шлемом стоят два рога. Ярл готов.',
        'Fold the bottom right corner in the same way. The two flaps meet below in a wedge, which is the jarl\'s beard, and two horns stand above the helmet. The jarl is finished.',
      ),
      check: bi(
        'Рога одинаковой высоты, а борода заканчивается острым углом точно под наносником.',
        'The horns are the same height, and the beard ends in a sharp point right below the nose guard.',
      ),
    },
  ],
  alternatives: [
    {
      id: 'origami.model.jarl-torvind.v2',
      title: bi('Ярл Торвинд: шлем с наносником', 'Jarl Torvind: helmet with a nose guard'),
      blurb: bi(
        'Тот же ярл с наносником, у которого кончик отогнут вверх, и с бородой, срезанной ровным краем.',
        'The same jarl with a nose guard whose tip is turned up, and a beard trimmed to a straight edge.',
      ),
      note: bi(
        'Версия посложнее: перед основными сгибами нужна точная диагональная складка, кончик наносника складывается одним верхним слоем, а борода подрезается через все слои.',
        'A harder version: the main folds need an accurate diagonal crease first, the tip of the nose guard is folded in the top layer only, and the beard is trimmed through all layers.',
      ),
      difficulty: 2,
      minutes: 8,
      steps: [
        {
          do: [rotate({ deg: 45 })],
          say: bi(
            'Положите квадрат серебристой стороной вверх и поверните его углом к себе.',
            'Lay the square silver side up and turn it so that a corner points towards you.',
          ),
        },
        {
          do: [foldUnfold({ line: L.diag('b'), moving: c('bl'), layers: 'all', as: 'valley' as const })],
          say: bi(
            'Сложите квадрат пополам по горизонтальной диагонали, совместив нижний и верхний углы, и разверните. Складка поможет точно найти середину основания.',
            'Fold the square in half along the horizontal diagonal, bringing the bottom and top corners together, and unfold. The crease helps you find the middle of the base exactly.',
          ),
          check: bi('Поперёк квадрата от угла до угла идёт одна складка.', 'One crease runs across the square from corner to corner.'),
        },
        {
          do: [valley({ line: L.diag('b'), moving: c('bl') })],
          say: bi(
            'Снова поднимите нижний угол к верхнему и сложите по той же складке. Получился треугольник вершиной вверх.',
            'Bring the bottom corner up to the top corner again and fold along the same crease. You now have a triangle pointing up.',
          ),
          check: bi('Углы сошлись наверху точно один на другом.', 'The corners meet exactly on top of each other at the top.'),
        },
        {
          do: [valley({ line: O2(c('bl'), a(0.625)), moving: c('bl') })],
          say: bi(
            'Отогните вниз только верхний слой вершины так, чтобы угол лёг на середину треугольника на четверть его высоты выше основания. Открылся серебристый ромб шлема.',
            'Fold only the top layer of the apex down so that its corner lands on the middle of the triangle a quarter of its height above the base. The silver diamond of the helmet appears.',
          ),
          check: bi('В верхней части треугольника серебристый ромб.', 'A silver diamond sits in the upper part of the triangle.'),
        },
        {
          do: [valley({ line: O2(c('bl'), a(0.705)), moving: on(c('bl'), c('br'), 0.02) })],
          say: bi(
            'Отогните нижний кончик ромба обратно вверх, примерно на десятую часть его высоты. Под ним открылась светлая сторона, и наносник получил загнутый кончик.',
            'Fold the lower tip of the diamond back up, about a tenth of its height. The pale side shows beneath it, and the nose guard gets a turned-up tip.',
          ),
          check: bi('Нижний угол ромба срезан, а на его месте светлый треугольник.', 'The lower corner of the diamond is cut off, and a pale triangle sits in its place.'),
          mistakes: [
            {
              do: [valley({ line: O2(c('bl'), a(0.705)), moving: on(c('bl'), c('br'), 0.02), layers: 'all' })],
              why: bi(
                'Кончик сложен вместе со всеми слоями под ним, и сгиб прошёл через всю модель. Разверните его и отогните только кончик ромба.',
                'The tip was folded together with all the layers under it, and the fold went through the whole model. Undo it and fold back only the tip of the diamond.',
              ),
            },
          ],
        },
        {
          do: [valley({ line: O1(P.center(), on(c('tl'), c('tr'), 1 / 3)), moving: c('tl'), layers: 'all' })],
          say: bi(
            'Сложите левый нижний угол вверх через все слои по линии от середины основания к точке на левой стороне, на трети её длины от угла. Поднялся левый рог.',
            'Fold the bottom left corner up through all layers along a line from the middle of the base to a point on the left side, a third of its length from the corner. The left horn rises.',
          ),
          check: bi('Слева от шлема торчит вверх светлый рог.', 'A pale horn sticks up to the left of the helmet.'),
        },
        {
          do: [valley({ line: O1(P.center(), on(c('br'), c('tr'), 1 / 3)), moving: c('br'), layers: 'all' })],
          say: bi(
            'Так же сложите правый нижний угол. Клапаны сошлись внизу клином бороды.',
            'Fold the bottom right corner in the same way. The flaps meet below in a wedge of beard.',
          ),
          check: bi('Рога одинаковой высоты, борода заканчивается острым углом.', 'The horns are the same height, and the beard ends in a sharp point.'),
        },
        {
          do: [mountain({ line: O2(P.center(), a(0.56)), moving: on(P.center(), c('tr'), 0.01), layers: 'all' })],
          say: bi(
            'Отогните назад самый кончик бороды через все слои. Борода станет короче и закончится ровным краем, а ярл готов.',
            'Fold the very tip of the beard behind through all layers. The beard becomes shorter and ends in a straight edge, and the jarl is finished.',
          ),
          check: bi('Внизу борода срезана коротким ровным краем.', 'At the bottom the beard ends in a short straight edge.'),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.jarl-torvind.v2 */ [[0.0286, 0.7357], [0.0757, 1.0657], [0.197, 0.9041], [0.5, 1.2071], [0.803, 0.9041], [0.9243, 1.0657], [0.9714, 0.7357], [0.5849, 0.5424], [0.4151, 0.5424]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.jarl-torvind */ [[0.0286, 0.7357], [0.0757, 1.0657], [0.197, 0.9041], [0.5, 1.2071], [0.803, 0.9041], [0.9243, 1.0657], [0.9714, 0.7357], [0.5, 0.5]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const jarlTorvindGallery = {
  slug: 'jarl-torvind',
  name: bi('Ярл Торвинд', 'Jarl Torvind'),
  archetype: bi('викинг в рогатом шлеме с бородой', 'a viking in a horned helmet with a beard'),
  recognisedBy: bi(
    'Викинга узнают по серебристому шлему с наносником и двум светлым рогам, поднятым по бокам.',
    'The viking is recognised by the silver helmet with a nose guard and the two pale horns rising at its sides.',
  ),
  rightsCheck: bi(
    'Шлем с наносником и рогами — общий образ викинга из книжной иллюстрации и театра; у ярла нет кос, крыльев и примет какого-либо героя комиксов, фильмов или игр, а имя придумано для курса.',
    'A helmet with a nose guard and horns is the common image of a viking from book illustration and the stage; the jarl has no braids, no wings and no feature of any comic, film or game hero, and the name was invented for the course.',
  ),
  models: ['origami.model.jarl-torvind', 'origami.model.jarl-torvind.v2'],
};
