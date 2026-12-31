import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// Father Frost: the winter gift-bringer of the New Year tree. Recognised by the round blue
// hat with white fur trim, the blue coat and the long white beard. A folklore figure.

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

export const fatherFrost: ModelDef = {
  id: 'origami.model.father-frost',
  title: bi('Дед Мороз: в шубе', 'Father Frost: in his coat'),
  blurb: bi(
    'Дед Мороз в круглой синей шапке с белой опушкой и синей шубе, с длинной белой бородой клином, сложенный за шесть шагов.',
    'Father Frost in a round blue hat with white fur trim and a blue coat, with a long white wedge of beard, folded in six steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж фольклорный, схема придумана для курса damn.academy.', 'The character is from folklore; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Полы шубы получаются из двух боковых краёв, сложенных косыми сгибами от верхних углов к точкам на нижнем крае: синие створки широки вверху и сходятся книзу, а между ними остаётся белый клин бороды, широкий у лица и острый внизу. Верхний край, опущенный всеми слоями, даёт синюю шапку, нижний край шапки, отогнутый обратно, открывает белую сторону и становится меховой опушкой, а верхние углы шапки, отогнутые назад, скругляют её. Шапка остаётся синей и круглой, без колпака и помпона, и этим Дед Мороз отличается от Санты. Первая версия, собранная из ромба, по словам слепого зрителя, походила на корону или кристалл, вторая, из горизонтальных полос, на щит или флаг, поэтому в третьем проходе борода легла между синими полами шубы; результат проверен рендером настоящего движка. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The sides of the coat come from the two side edges folded with slanting folds from the top corners to points on the bottom edge: the blue flaps are wide at the top and come together towards the bottom, and between them a white wedge of beard remains, wide at the face and pointed at the bottom. The top edge folded down through all the layers makes the blue hat, the lower edge of the hat folded back shows the white side and becomes the fur trim, and the top corners of the hat folded behind round it off. The hat stays blue and round, with no pointed cap and no pompom, which sets Father Frost apart from Santa. A blind viewer said the first version, folded from a diamond, looked like a crown or a crystal, and the second, made of horizontal bands, like a shield or a flag, so the third pass lays the beard between the blue sides of the coat; the result was checked on a render of the real engine. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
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
  difficulty: 1,
  minutes: 5,
  steps: [
    ...figure,
    hatCorners(0.11, 'Отогните назад верхние углы шапки небольшими косыми сгибами, чтобы она скруглилась сверху.', 'Fold the top corners of the hat behind with small slanting folds, so that it becomes rounded on top.'),
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.father-frost */ [[0.216, 0.1], [0.784, 0.1], [0.9112, 0.63], [0.9928, 0.63], [1, 0.66], [0.9856, 0.66], [0.9709, 0.7213], [0.82, 0.8], [0.18, 0.8], [0.0291, 0.7213], [0.0144, 0.66], [0, 0.66], [0.0072, 0.63], [0.0888, 0.63]], tol: 0.01 } },
  alternatives: [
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
    'Деда Мороза узнают по круглой синей шапке с белой опушкой, синей шубе и длинной белой бороде клином; от Санты его отличают цвет и форма шапки.',
    'Father Frost is recognised by the round blue hat with white fur trim, the blue coat and the long white wedge of beard; the colour and shape of the hat set him apart from Santa.',
  ),
  rightsCheck: bi(
    'Дед Мороз — фольклорный персонаж; силуэт собран из общих примет образа и не повторяет ни одного мультипликационного или рекламного варианта.',
    'Father Frost is a folklore figure; the silhouette is built from the shared traits of the figure and copies no cartoon or advertising version.',
  ),
  models: ['origami.model.father-frost', 'origami.model.father-frost.v2'],
};
