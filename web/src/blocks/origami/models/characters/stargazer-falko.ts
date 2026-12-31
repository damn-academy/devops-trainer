import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { O1, O2, O3 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Falko the Stargazer: an old wizard from an imaginary observatory town.
// Recognisable by the tall pointed hat with a crooked tip and the white pointed beard,
// never by any book or film wizard: no staff, no robe pattern, no scar, no named hat.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const axis = L.diag('a'); // from the bottom corner to the top corner once the square stands on a corner
const a = (t: number) => P.on(axis, t);
// where the kite creases meet the lower edges of the square
const kiteL = on(c('tl'), c('bl'), Math.SQRT2 - 1);
const kiteR = on(c('br'), c('bl'), Math.SQRT2 - 1);
// the kite folded from the bottom corner (second version)
const lowKiteL = on(c('tl'), c('tr'), Math.SQRT2 - 1);
const lowKiteR = on(c('br'), c('tr'), Math.SQRT2 - 1);
const hatL = on(lowKiteL, lowKiteR, 0.3);
const hatR = on(lowKiteR, lowKiteL, 0.3);
const kiteSteps = [
  {
    do: [rotate({ deg: 45 })],
    say: bi(
      'Положите квадрат белой стороной вверх и поверните его так, чтобы один угол смотрел на вас, а противоположный от вас. Белая сторона станет бородой, цветная — колпаком.',
      'Lay the square white side up and turn it so that one corner points towards you and the opposite corner away from you. The white side becomes the beard and the coloured side the hat.',
    ),
  },
  {
    do: [foldUnfold({ line: axis, moving: c('br'), layers: 'all', as: 'valley' as const })],
    say: bi(
      'Сложите квадрат пополам по диагонали, совместив левый и правый углы, и разверните. Складка от нижнего угла к верхнему — средняя линия волшебника.',
      'Fold the square in half along the diagonal, bringing the left and right corners together, and unfold. The crease from the bottom corner to the top corner is the centre line of the wizard.',
    ),
    check: bi(
      'От нижнего угла к верхнему идёт одна прямая складка, лист снова лежит плоско.',
      'One straight crease runs from the bottom corner to the top corner, and the sheet lies flat again.',
    ),
  },
  {
    do: [valley({ line: O3(L.through(c('tr'), c('tl')), axis), moving: c('tl') })],
    say: bi(
      'Сложите левую верхнюю сторону квадрата к средней складке так, чтобы край лёг на неё вплотную от верхнего угла. Цветной треугольник станет левой половиной колпака.',
      'Fold the upper left side of the square to the centre crease so that the edge lies right along it from the top corner. The coloured triangle becomes the left half of the hat.',
    ),
    check: bi(
      'Край бумаги лежит на средней складке по всей длине, а левый угол квадрата касается её.',
      'The edge of the paper lies on the centre crease along its whole length, and the left corner of the square touches it.',
    ),
  },
  {
    do: [valley({ line: O3(L.through(c('tr'), c('br')), axis, 1), moving: c('br') })],
    say: bi(
      'Так же сложите правую верхнюю сторону к средней складке. Получился высокий острый колпак, а ниже него осталась белая борода.',
      'Fold the upper right side to the centre crease in the same way. You now have a tall pointed hat with the white beard left below it.',
    ),
    check: bi(
      'Две цветные половины встречаются на средней складке, а нижний край колпака идёт поперёк листа одной прямой линией.',
      'The two coloured halves meet on the centre crease, and the lower edge of the hat runs across the sheet in one straight line.',
    ),
  },
];

export const stargazerFalko: ModelDef = {
  id: 'origami.model.stargazer-falko',
  title: bi('Звездочёт Фалько: портрет', 'Falko the Stargazer: portrait'),
  blurb: bi(
    'Старый волшебник в высоком колпаке с заломленным кончиком и с белой острой бородой: шесть шагов из одного квадрата.',
    'An old wizard in a tall hat with a crooked tip and a white pointed beard: six steps from one square.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Портрет сложен из воздушного змея, повёрнутого узким концом вверх: два клапана змея дают цветной колпак, а открытый белый треугольник внизу — бороду. Заломленный кончик колпака сложен через все слои, поэтому он остаётся цветным. Узнаваемость держится на пропорции высокого острого колпака и короткой белой бороды. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The portrait starts from a kite turned with its narrow end up: the two kite flaps make the coloured hat and the white triangle left open below makes the beard. The crooked tip is folded through all layers, so it stays coloured. The character is recognised by the proportion of the tall pointed hat to the short white beard. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    category: 'characters',
    tags: ['wizard', 'hat', 'beard', 'kite', 'gallery:stargazer-falko'],
    occasions: ['children', 'party', 'new-year'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley-fold', 'origami.mountain-fold', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.purple', back: 'paper.white', kinds: ['kami'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    ...kiteSteps,
    {
      do: [valley({ line: O1(on(c('tr'), kiteL, 0.35), on(c('tr'), kiteR, 0.18)), moving: c('tr'), layers: 'all' })],
      say: bi(
        'Заломите кончик колпака вниз и вправо через все слои. Сгиб начинается на левом краю колпака, на трети пути от вершины к нижнему краю, и идёт наискосок к правому краю, вдвое ближе к вершине.',
        'Bend the tip of the hat down and to the right through all layers. The fold starts on the left side of the hat, a third of the way from the point to the lower edge, and runs at a slant to the right side, half as far from the point.',
      ),
      check: bi(
        'Кончик колпака свешивается вправо и вниз и остаётся цветным, потому что сложены все слои вместе.',
        'The tip of the hat hangs down to the right and stays coloured, because all the layers were folded together.',
      ),
      mistakes: [
        {
          do: [valley({ line: O1(on(c('tr'), kiteL, 0.35), on(c('tr'), kiteR, 0.18)), moving: c('tr'), layers: { top: 1 } })],
          why: bi(
            'Сложен только верхний слой, и на кончике открылась белая изнанка клапана. Разверните сгиб и заломите кончик вместе со всеми слоями под ним.',
            'Only the top layer was folded, and the white back of the flap shows at the tip. Undo the fold and bend the tip together with all the layers under it.',
          ),
        },
      ],
    },
    {
      do: [mountain({ line: O2(c('bl'), a(0.12)), moving: c('bl'), layers: 'all' })],
      say: bi(
        'Отогните назад самый кончик бороды, примерно на пятую часть её длины. Борода станет короче и тупее, а волшебник готов.',
        'Fold the very tip of the beard behind, about a fifth of its length. The beard becomes shorter and blunter, and the wizard is finished.',
      ),
      check: bi(
        'Внизу борода срезана коротким ровным краем, а отогнутый кончик спрятан сзади.',
        'At the bottom the beard ends in a short straight edge, and the folded tip is hidden at the back.',
      ),
    },
  ],
  alternatives: [
    {
      id: 'origami.model.stargazer-falko.v2',
      title: bi('Звездочёт Фалько: борода до пояса', 'Falko the Stargazer: waist-long beard'),
      blurb: bi(
        'Тот же волшебник с маленьким острым колпаком и длинной белой бородой клином, сложенный из воздушного змея наоборот.',
        'The same wizard with a small pointed hat and a long white wedge of beard, folded from a kite turned the other way.',
      ),
      note: bi(
        'Версия посложнее: змей складывается от нижнего угла, поэтому его длинная часть становится бородой, а колпак и борода сужаются складками назад через все слои.',
        'A harder version: the kite is folded from the bottom corner, so its long part becomes the beard, and the hat and the beard are narrowed by folds behind through all layers.',
      ),
      paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.purple', back: 'paper.white', start: 'colour-up', kinds: ['kami'] },
      difficulty: 2,
      minutes: 10,
      steps: [
        {
          do: [rotate({ deg: 45 })],
          say: bi(
            'Положите квадрат цветной стороной вверх и поверните его углом к себе. На этот раз цветная сторона даст колпак, а белая — бороду.',
            'Lay the square coloured side up and turn it so that a corner points towards you. This time the coloured side gives the hat and the white side the beard.',
          ),
        },
        {
          do: [foldUnfold({ line: axis, moving: c('br'), layers: 'all', as: 'valley' as const })],
          say: bi(
            'Сложите квадрат пополам по диагонали, совместив левый и правый углы, и разверните.',
            'Fold the square in half along the diagonal, bringing the left and right corners together, and unfold.',
          ),
          check: bi('От нижнего угла к верхнему идёт одна складка.', 'One crease runs from the bottom corner to the top corner.'),
        },
        {
          do: [valley({ line: O3(L.through(c('bl'), c('tl')), axis, 1), moving: c('tl') })],
          say: bi(
            'Сложите левую нижнюю сторону квадрата к средней складке так, чтобы край лёг на неё вплотную от нижнего угла. Открылась белая изнанка: это левая половина бороды.',
            'Fold the lower left side of the square to the centre crease so that the edge lies right along it from the bottom corner. The white back shows: this is the left half of the beard.',
          ),
          check: bi('Край лежит на средней складке, а белый клапан сужается к нижнему углу.', 'The edge lies on the centre crease, and the white flap narrows towards the bottom corner.'),
        },
        {
          do: [valley({ line: O3(L.through(c('bl'), c('br')), axis), moving: c('br') })],
          say: bi(
            'Так же сложите правую нижнюю сторону. Получился воздушный змей: внизу длинная белая борода, наверху короткий цветной треугольник.',
            'Fold the lower right side in the same way. You now have a kite: a long white beard below and a short coloured triangle on top.',
          ),
          check: bi('Два белых клапана встречаются на средней складке по всей длине.', 'The two white flaps meet on the centre crease along their whole length.'),
        },
        {
          do: [mountain({ line: L.through(c('tr'), hatL), moving: lowKiteL, layers: 'all' })],
          say: bi(
            'Отогните назад левый угол змея через все слои по линии от верхнего угла к точке на горизонтальной границе цветов, примерно на трети пути от левого угла к правому. Колпак сузится слева.',
            'Fold the left corner of the kite behind through all layers along a line from the top corner to a point on the horizontal colour boundary, about a third of the way from the left corner to the right. The hat becomes narrower on the left.',
          ),
          check: bi('Левая сторона колпака стала круче, а отогнутый угол спрятан сзади.', 'The left side of the hat is steeper, and the folded corner is hidden at the back.'),
        },
        {
          do: [mountain({ line: L.through(c('tr'), hatR), moving: lowKiteR, layers: 'all' })],
          say: bi(
            'Так же отогните назад правый угол. Колпак стал узким и высоким.',
            'Fold the right corner behind in the same way. The hat is now tall and narrow.',
          ),
          check: bi('Колпак одинаково сужен с обеих сторон.', 'The hat is narrowed equally on both sides.'),
        },
        {
          do: [mountain({ line: L.through(hatL, c('bl')), moving: on(c('bl'), lowKiteL, 0.6), layers: 'all' })],
          say: bi(
            'Отогните назад левый край бороды по линии от левого нижнего угла колпака к нижнему кончику бороды.',
            'Fold the left edge of the beard behind along a line from the bottom left corner of the hat to the lower tip of the beard.',
          ),
          check: bi('Левый край бороды идёт одной прямой от колпака до кончика.', 'The left edge of the beard runs in one straight line from the hat to the tip.'),
        },
        {
          do: [mountain({ line: L.through(hatR, c('bl')), moving: on(c('bl'), lowKiteR, 0.6), layers: 'all' })],
          say: bi(
            'Так же отогните назад правый край бороды. Борода стала длинным узким клином.',
            'Fold the right edge of the beard behind in the same way. The beard is now a long narrow wedge.',
          ),
          check: bi('Борода сужается книзу одинаково с обеих сторон.', 'The beard narrows evenly on both sides towards the bottom.'),
        },
        {
          do: [mountain({ line: O2(c('bl'), a(0.4)), moving: c('bl'), layers: 'all' })],
          say: bi(
            'Отогните назад нижний конец бороды, примерно на четверть её длины. Борода станет короче и закончится ровным краем.',
            'Fold the lower end of the beard behind, about a quarter of its length. The beard becomes shorter and ends in a straight edge.',
          ),
          check: bi('Внизу борода срезана ровным коротким краем.', 'At the bottom the beard ends in a short straight edge.'),
        },
        {
          do: [valley({ line: O1(on(c('tr'), hatL, 0.5), on(c('tr'), hatR, 0.3)), moving: c('tr'), layers: 'all' })],
          say: bi(
            'Заломите кончик колпака вниз и вправо через все слои. Сгиб идёт от середины левой стороны колпака наискосок к правой стороне, ближе к вершине. Волшебник готов.',
            'Bend the tip of the hat down and to the right through all layers. The fold runs from the middle of the left side of the hat at a slant to the right side, closer to the point. The wizard is finished.',
          ),
          check: bi('Кончик колпака свешивается вправо и остаётся цветным.', 'The tip of the hat hangs to the right and stays coloured.'),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.stargazer-falko.v2 */ [[0.3343, 0.7929], [0.4172, 1.0], [0.5497, 1.0828], [0.6396, 0.9837], [0.5878, 0.9875], [0.6657, 0.7929], [0.5469, 0.0757], [0.4531, 0.0757]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.stargazer-falko */ [[0.0858, 0.2071], [0.355, 0.8571], [0.5746, 1.0271], [0.7302, 0.9099], [0.629, 0.8956], [0.9142, 0.2071], [0.5849, -0.1223], [0.4151, -0.1223]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const stargazerFalkoGallery = {
  slug: 'stargazer-falko',
  name: bi('Звездочёт Фалько', 'Falko the Stargazer'),
  archetype: bi('волшебник в остроконечной шляпе', 'a wizard in a pointed hat'),
  recognisedBy: bi(
    'Волшебника узнают по высокому острому колпаку с заломленным кончиком и белой острой бороде под ним.',
    'The wizard is recognised by the tall pointed hat with a crooked tip and the white pointed beard below it.',
  ),
  rightsCheck: bi(
    'Колпак без полей, звёзд и узоров и простая белая борода не повторяют ни одного книжного или киношного волшебника, а имя придумано для курса.',
    'A hat without a brim, stars or patterns and a plain white beard copy no wizard from a book or a film, and the name was invented for the course.',
  ),
  models: ['origami.model.stargazer-falko', 'origami.model.stargazer-falko.v2'],
};
