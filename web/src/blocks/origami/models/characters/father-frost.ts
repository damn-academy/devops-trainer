import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';
import { chinToTop, flapAcross, triangleInside } from '../animals/_faces';

// Father Frost: the winter gift-bringer of the New Year tree. Recognised by the big white beard
// and the blue hat; the version in the coat adds the blue coat and the white fur trim. A folklore figure.

/** A point of the flat sheet: x from the left edge, y from the bottom edge. */
const pt = (x: number, y: number) => P.paper(x, y);

/** The coat, the beard and the hat: the sides folded in as blue lapels, the top folded down as the hat. */
const figure = [
  {
    do: [valley({ line: L.now([0.24, 0], [0, 1]), moving: pt(0, 0.5), layers: 'all' })],
    say: bi(
      'Положите квадрат белой стороной вверх. Сложите левый край вправо косым сгибом, который идёт от левого верхнего угла к точке на нижнем крае, отстоящей от левого угла примерно на четверть стороны. Синяя створка станет левой полой шубы.',
      'Lay the square white side up. Fold the left edge to the right with a slanting fold that runs from the top left corner to a point on the bottom edge about a quarter of the side from the left corner. The blue flap becomes the left side of the coat.',
    ),
    check: bi('Слева лежит длинный синий клин, широкий вверху и узкий внизу.', 'A long blue wedge lies on the left, wide at the top and narrow at the bottom.'),
  },
  {
    do: [valley({ line: L.now([0.76, 0], [1, 1]), moving: pt(1, 0.5), layers: 'all' })],
    say: bi(
      'Так же сложите правый край. Между двумя синими полами осталась белая полоса, широкая вверху и узкая внизу: это длинная борода.',
      'Fold the right edge in the same way. A white band remains between the two blue sides of the coat, wide at the top and narrow at the bottom: this is the long beard.',
    ),
    check: bi('Белый клин бороды сужается книзу почти в точку.', 'The white wedge of the beard narrows almost to a point at the bottom.'),
  },
  {
    do: [valley({ line: L.now([0, 0.8], [1, 0.8]), moving: P.now(0.5, 0.97), layers: 'all' })],
    say: bi(
      'Сложите верхний край вниз всеми слоями так, чтобы опустилась примерно пятая часть фигуры. Наверху появилась синяя шапка.',
      'Fold the top edge down through all the layers so that about a fifth of the figure comes down. A blue hat appears at the top.',
    ),
    check: bi('Наверху поперёк фигуры лежит широкая синяя полоса шапки.', 'A wide blue band of hat lies across the top of the figure.'),
  },
  {
    do: [valley({ line: L.now([0, 0.63], [1, 0.63]), moving: P.now(0.5, 0.61), layers: { top: 1 } })],
    say: bi(
      'Отогните нижний край шапки обратно вверх на узкую кайму. Открывшаяся белая сторона станет меховой опушкой.',
      'Fold the lower edge of the hat back up by a narrow hem. The white side that appears becomes the fur trim.',
    ),
    check: bi('Под синей шапкой поперёк идёт ровная белая опушка.', 'An even white fur trim runs across under the blue hat.'),
  },
  {
    do: [mountain({ line: L.now([0, 0.1], [1, 0.1]), moving: P.now(0.5, 0.02), layers: 'all' })],
    say: bi(
      'Отогните назад нижний край всеми слоями, чтобы полы шубы внизу закончились ровным краем.',
      'Fold the bottom edge behind through all the layers, so that the coat ends with a straight hem at the bottom.',
    ),
    check: bi('Внизу фигура срезана ровно, а борода доходит почти до края шубы.', 'The figure is cut off straight at the bottom, and the beard reaches almost to the hem of the coat.'),
  },
];

/** The top corners of the hat folded behind: `k` is how far the fold reaches along the edges. */
const hatCorners = (k: number, ru: string, en: string) => ({
  do: [
    mountain({ line: L.now([0.07 - k * 0.15, 0.8 - k * 0.6], [0.07 + k, 0.8]), moving: P.now(0.1, 0.79), layers: 'all' }),
    mountain({ line: L.now([0.93 + k * 0.15, 0.8 - k * 0.6], [0.93 - k, 0.8]), moving: P.now(0.9, 0.79), layers: 'all' }),
  ],
  say: bi(ru, en),
  check: bi(
    'Шапка скруглилась сверху, под ней белая опушка, ниже длинная белая борода между синими полами шубы. Дед Мороз готов.',
    'The hat is rounded on top with the white trim below it, and below that the long white beard between the blue sides of the coat. Father Frost is finished.',
  ),
});

/**
 * The portrait of the main version (third pass): the triangle with blue outside, the white
 * inside uncovered as the face and the big beard, and the side corners folded behind so that
 * the blue of the back layers frames the face like a hat and a coat collar.
 */
const portrait = [
  triangleInside('белой', 'white'),
  chinToTop(
    'Поднимите подбородок только переднего слоя к середине верхнего края и прогладьте складку поперёк головы. Нижняя половина станет белой: это лицо и большая борода.',
    'Lift the chin of the front layer only to the middle of the top edge and crease across the head. The lower half turns white: this is the face and the big beard.',
    'Вершина белого треугольника лежит точно в середине верхнего края, а белая борода внизу осталась на месте.',
    'The point of the white triangle lies exactly at the middle of the top edge, and the white beard below has stayed where it was.',
  ),
  flapAcross(
    0.38,
    [0.95, 0.03],
    'Отогните самую вершину белого треугольника вниз на шестую часть его высоты. Синий уголок станет краем шапки, надвинутой на лоб.',
    'Fold the very point of the white triangle down by a sixth of its height. The blue corner becomes the edge of the hat pulled down over the forehead.',
    'Над белым лицом синяя шапка спускается на лоб уголком.',
    'Above the white face the blue hat comes down over the forehead in a point.',
  ),
  {
    do: [
      mountain({ line: L.now([0.32, 0.5], [0, 0.22]), moving: P.now(-0.15, 0.48), layers: 'all' }),
      mountain({ line: L.now([0.68, 0.5], [1, 0.22]), moving: P.now(1.15, 0.48), layers: 'all' }),
    ],
    say: bi(
      'Отогните назад оба боковых угла через все слои косыми сгибами от верхнего края, на треть его длины от каждого конца, к боковым сторонам. Синие края задних слоёв обрамят белое лицо, как шапка и воротник шубы.',
      'Fold both side corners behind through all the layers with slanting folds from the top edge, a third of its length in from each end, to the sides. The blue edges of the back layers frame the white face like a hat and a coat collar.',
    ),
    check: bi(
      'Голова сверху скруглилась, белое лицо с бородой окружено синей каймой.',
      'The top of the head is rounded, and the white face with its beard is surrounded by a blue border.',
    ),
  },
  {
    do: [mountain({ line: L.now([0.38, -0.1], [0.62, -0.1]), moving: P.now(0.5, -0.2), layers: 'all' })],
    say: bi(
      'Отогните назад кончик бороды по горизонтали, чтобы борода стала широкой и окладистой. Дед Мороз готов.',
      'Fold the tip of the beard behind along a horizontal line, so that the beard becomes broad and full. Father Frost is finished.',
    ),
    check: bi(
      'Белое лицо с широкой бородой в синей шапке, которая уголком спускается на лоб.',
      'A white face with a broad beard in a blue hat that comes down over the forehead in a point.',
    ),
  },
];

export const fatherFrost: ModelDef = {
  id: 'origami.model.father-frost',
  title: bi('Дед Мороз: портрет', 'Father Frost: portrait'),
  blurb: bi(
    'Голова Деда Мороза в синей шапке с большой белой бородой, сложенная из треугольника за пять шагов.',
    'The head of Father Frost in a blue hat with a big white beard, folded from a triangle in five steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж фольклорный, схема придумана для курса damn.academy.', 'The character is from folklore; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'В третьем проходе основной стала голова, потому что слепой зритель принял фигуру в шубе за чашку или стол: у неё не было лица. Голова складывается из треугольника синей стороной наружу, как головы зверей этого курса. Подбородок переднего слоя поднимается и открывает белую изнанку, а белый задний подбородок внизу становится большой бородой. Вершина белого треугольника отгибается обратно синим уголком шапки на лбу. Боковые углы отгибаются назад, и синие края задних слоёв обрамляют белое лицо, как шапка и воротник шубы. Узнаваемость проверена рендером настоящего движка в том виде, в каком его показывает каталог. Фигура в шубе осталась версией. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'In the third pass the head became the main version, because a blind viewer took the figure in the coat for a cup or a table: it had no face. The head is folded from a triangle with the blue side outside, like the animal heads of this course. The chin of the front layer is lifted to show the white reverse side, and the white back chin below becomes the big beard. The point of the white triangle is folded back as a blue corner of the hat on the forehead. The side corners are folded behind, and the blue edges of the back layers frame the white face like a hat and a coat collar. Recognisability was checked on a render of the real engine as the catalogue shows it. The figure in the coat remains as a version. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['father-frost', 'new-year', 'beard', 'hat', 'colour-change', 'gallery:father-frost'],
    occasions: ['new-year', 'children'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.blue', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 6,
  steps: portrait,
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.father-frost */ [[0.9611,0.254],[0.68,0.5],[0.32,0.5],[0.0389,0.254],[0.25,-0.0224],[0.2577,0.0351],[0.3929,-0.1],[0.6071,-0.1],[0.7423,0.0351],[0.75,-0.0224]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.father-frost.v3',
      title: bi('Дед Мороз: в шубе', 'Father Frost: in his coat'),
      difficulty: 1,
      minutes: 5,
      note: bi(
        'Дед Мороз в полный рост: синяя шуба, длинная белая борода клином и круглая шапка с белой опушкой. Эта последовательность была основной до третьего прохода.',
        'Father Frost at full length: a blue coat, a long white wedge of beard and a round hat with white fur trim. This sequence was the main one before the third pass.',
      ),
      steps: [
        ...figure,
        hatCorners(0.11, 'Отогните назад верхние углы шапки небольшими косыми сгибами, чтобы она скруглилась сверху.', 'Fold the top corners of the hat behind with small slanting folds, so that it becomes rounded on top.'),
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.father-frost.v3 */ [[0.216, 0.1], [0.784, 0.1], [0.9112, 0.63], [0.9928, 0.63], [1, 0.66], [0.9856, 0.66], [0.9709, 0.7213], [0.82, 0.8], [0.18, 0.8], [0.0291, 0.7213], [0.0144, 0.66], [0, 0.66], [0.0072, 0.63], [0.0888, 0.63]], tol: 0.01 } },
    },
    {
      id: 'origami.model.father-frost.v2',
      title: bi('Дед Мороз: шапка-боярка', 'Father Frost: round boyar hat'),
      difficulty: 1,
      minutes: 5,
      note: bi(
        'Углы шапки отогнуты назад глубже, почти до опушки, поэтому шапка становится низкой и круглой, как боярская, а шуба и борода остаются теми же.',
        'The corners of the hat are folded behind further, almost down to the trim, so the hat becomes low and round like a boyar hat, while the coat and the beard stay the same.',
      ),
      steps: [
        ...figure,
        hatCorners(0.2, 'Отогните назад верхние углы шапки большими косыми сгибами, почти до опушки. Шапка станет круглой и низкой, как боярская.', 'Fold the top corners of the hat behind with large slanting folds, almost down to the trim. The hat becomes low and round, like a boyar hat.'),
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.father-frost.v2 */ [[0.216, 0.1], [0.784, 0.1], [0.9112, 0.63], [0.9928, 0.63], [0.9998, 0.6592], [0.9983, 0.66], [0.9856, 0.66], [0.9838, 0.6676], [0.73, 0.8], [0.27, 0.8], [0.0162, 0.6676], [0.0144, 0.66], [0.0017, 0.66], [0.0002, 0.6592], [0.0072, 0.63], [0.0888, 0.63]], tol: 0.01 },
      },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const fatherFrostGallery = {
  slug: 'father-frost',
  name: bi('Дед Мороз', 'Father Frost'),
  archetype: bi('новогодний зимний дед', 'the New Year winter grandfather'),
  recognisedBy: bi(
    'Деда Мороза узнают по большой белой бороде и синей шапке: в портрете шапка спускается уголком на лоб и обрамляет лицо, в фигуре в шубе она круглая, с белой опушкой; от Санты его отличают цвет и форма шапки.',
    'Father Frost is recognised by the big white beard and the blue hat: in the portrait the hat comes down over the forehead in a point and frames the face, in the figure in the coat it is round, with white fur trim; the colour and shape of the hat set him apart from Santa.',
  ),
  rightsCheck: bi(
    'Дед Мороз — фольклорный персонаж; силуэт собран из общих примет образа и не повторяет ни одного мультипликационного или рекламного варианта.',
    'Father Frost is a folklore figure; the silhouette is built from the shared traits of the figure and copies no cartoon or advertising version.',
  ),
  models: ['origami.model.father-frost', 'origami.model.father-frost.v2', 'origami.model.father-frost.v3'],
};
