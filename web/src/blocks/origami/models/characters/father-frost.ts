import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Father Frost: the winter gift-bringer of the New Year tree. Recognised by the tall blue
// flat-topped hat with white fur trim and the long white beard. A folklore figure.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const A = L.diag('a');
const B = L.diag('b');
const a = (t: number) => P.on(A, t);
const b = (t: number) => P.on(B, t);

const turn = {
  do: [rotate({ deg: 45 })],
  say: bi(
    'Положите квадрат синей стороной вверх и поверните его углом к себе, чтобы получился ромб.',
    'Lay the square blue side up and turn it so that a corner points towards you: the sheet becomes a diamond.',
  ),
};
const preA = {
  do: [foldUnfold({ line: A, moving: c('tl'), layers: 'all', as: 'valley' })],
  say: bi(
    'Сложите ромб пополам, совместив левый и правый углы, и разверните. Вертикальная складка поможет держать шапку и бороду симметричными.',
    'Fold the diamond in half, left corner onto right corner, and unfold. The vertical crease keeps the hat and the beard symmetrical.',
  ),
  check: bi('По вертикальной диагонали идёт одна ровная складка.', 'One straight crease runs along the vertical diagonal.'),
};
const preB = {
  do: [foldUnfold({ line: B, moving: c('bl'), layers: 'all', as: 'valley' })],
  say: bi(
    'Сложите ромб пополам, совместив нижний и верхний углы, и разверните. По горизонтальной складке потом пройдёт нижний край опушки.',
    'Fold the diamond in half, bottom corner onto top corner, and unfold. The lower edge of the fur trim will later lie on this horizontal crease.',
  ),
  check: bi('Две складки пересекаются в центре ромба под прямым углом.', 'Two creases cross at right angles in the centre of the diamond.'),
};
const crown = (top: number, ru: string, en: string) => ({
  do: [mountain({ line: O2(c('tr'), a(top)), moving: c('tr') })],
  say: bi(
    `Отогните верхний угол назад, за лист, ${ru}. Шапка получит плоский верх, а синяя сторона останется снаружи.`,
    `Fold the top corner behind the sheet, ${en}. The hat gets a flat top, and the blue side stays outside.`,
  ),
  check: bi(
    'Ромб наверху срезан ровной горизонтальной линией, спереди весь верх синий.',
    'The top of the diamond is cut off by a straight horizontal line, and the whole upper part is blue from the front.',
  ),
  mistakes: [
    {
      do: [valley({ line: O2(c('tr'), a(top)), moving: c('tr') })],
      why: bi(
        'Угол загнули вперёд, и на шапке появился белый треугольник. У Деда Мороза верх шапки синий: угол уходит назад.',
        'The corner was folded to the front, so a white triangle appeared on the hat. Father Frost’s hat is blue on top: the corner goes behind.',
      ),
    },
  ],
});
const faceFlap = {
  do: [valley({ line: O2(c('bl'), a(2 / 3)), moving: c('bl') })],
  say: bi(
    'Поднимите нижний угол вверх по вертикальной диагонали и положите его на две трети её длины, считая снизу. Белый треугольник станет лицом и бородой.',
    'Fold the bottom corner up along the vertical diagonal and lay it two thirds of the way up, counting from the bottom. The white triangle becomes the face and the beard.',
  ),
  check: bi(
    'Белый треугольник остриём вверх лежит на синем, его острие выше середины ромба.',
    'A white triangle lies on the blue paper with its point up, and the point is above the middle of the diamond.',
  ),
};
const roll = {
  do: [valley({ line: B, moving: a(0.4), layers: 'all' })],
  say: bi(
    'Сложите всю нижнюю часть вверх по горизонтальной диагонали, между левым и правым углами. Получится широкая белая опушка шапки.',
    'Fold the whole lower part up along the horizontal diagonal, between the left and right corners. This gives the hat a wide white fur trim.',
  ),
  check: bi(
    'Поперёк листа лежит белая полоса с ровным верхним краем, над ней синяя шапка.',
    'A white band with a straight upper edge lies across the sheet, with the blue hat above it.',
  ),
};
const beard = (ex: number) => [
  {
    do: [valley({ line: O1(b(3 / 4), on(c('tl'), c('tr'), ex)), moving: c('tl'), layers: 'all' })],
    say: bi(
      'Сложите левый угол вниз и к середине по линии от середины левой половины нижнего края к точке на верхнем левом крае, ближе к вершине, чем к углу. Угол повиснет под опушкой и станет левой половиной длинной бороды.',
      'Fold the left corner down and towards the middle along a line from the middle of the left half of the bottom edge to a point on the upper left edge, closer to the top than to the corner. The corner hangs below the trim and becomes the left half of the long beard.',
    ),
    check: bi('Слева висит длинный белый клин, его кончик смотрит вниз.', 'A long white wedge hangs on the left, its tip pointing down.'),
  },
  {
    do: [valley({ line: O1(b(1 / 4), on(c('br'), c('tr'), ex)), moving: c('br'), layers: 'all' })],
    say: bi(
      'Так же сложите правый угол. Две половины бороды сходятся внизу и закрывают бока шапки.',
      'Fold the right corner in the same way. The two halves of the beard meet at the bottom and cover the sides of the hat.',
    ),
    check: bi(
      'Борода симметрична, между её половинами внизу остаётся узкий просвет.',
      'The beard is symmetrical, with a narrow gap between its halves at the bottom.',
    ),
  },
];

export const fatherFrost: ModelDef = {
  id: 'origami.model.father-frost',
  title: bi('Дед Мороз: голова', 'Father Frost: head'),
  blurb: bi(
    'Дед Мороз в высокой синей шапке с белой опушкой и длинной бородой до пояса, сложенный за шесть шагов.',
    'Father Frost in a tall blue hat with white fur trim and a long beard down to his waist, folded in six steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж фольклорный, схема придумана для курса damn.academy.', 'The character is from folklore; the diagram was designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схема родственна Санте из того же курса, и разница между персонажами держится на двух решениях: верхний угол уходит назад, поэтому шапка получает плоский синий верх вместо колпака с помпоном, а боковые углы опускаются ниже и дают длинную бороду. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram is a relative of Santa from the same course, and two decisions tell the characters apart: the top corner goes behind, so the hat gets a flat blue top instead of a pointed cap with a pompom, and the side corners come down further to give a long beard. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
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
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.blue', back: 'paper.white', kinds: ['kami'], start: 'colour-up' },
  difficulty: 1,
  minutes: 5,
  steps: [
    turn,
    crown(0.8, 'чтобы вершина легла на складку в пятой части вертикальной диагонали от верха', 'so that the top lands one fifth of the vertical diagonal down from the top'),
    faceFlap,
    roll,
    ...beard(0.75),
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.father-frost */ [[0.1464, 0.5], [0.3232, 1.0303], [0.3586, 1.0657], [0.6414, 1.0657], [0.6768, 1.0303], [0.8536, 0.5], [0.5707, 0.2879], [0.601, 0.5], [0.399, 0.5], [0.4293, 0.2879]], tol: 0.01 },
  },
  alternatives: [
    {
      id: 'origami.model.father-frost.v2',
      title: bi('Дед Мороз: шапка-боярка', 'Father Frost: round boyar hat'),
      difficulty: 2,
      minutes: 7,
      note: bi(
        'Шапка ниже и шире, со скошенными плечами, как у боярской шапки, а борода короче; разметка начинается с двух опорных складок.',
        'The hat is lower and wider, with sloping shoulders like a boyar hat, and the beard is shorter; the layout starts with two reference creases.',
      ),
      steps: [
        turn,
        preA,
        preB,
        crown(0.85, 'совсем немного, на седьмую часть вертикальной диагонали', 'only a little, by one seventh of the vertical diagonal'),
        { ...faceFlap, do: [valley({ line: O2(c('bl'), a(0.6)), moving: c('bl') })], say: bi(
          'Поднимите нижний угол вверх по вертикальной диагонали и положите его чуть выше середины ромба. Белый треугольник станет лицом и бородой.',
          'Fold the bottom corner up along the vertical diagonal and lay it a little above the middle of the diamond. The white triangle becomes the face and the beard.',
        ) },
        roll,
        ...beard(0.7),
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.father-frost.v2 */ [[0.1464, 0.5], [0.2879, 0.995], [0.3939, 1.101], [0.6061, 1.101], [0.7121, 0.995], [0.8536, 0.5], [0.5534, 0.3132], [0.5969, 0.5], [0.4031, 0.5], [0.4466, 0.3132]], tol: 0.01 },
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
    'Деда Мороза узнают по высокой синей шапке с плоским верхом, белой опушке и длинной бороде; от Санты его отличают цвет и форма шапки.',
    'Father Frost is recognised by the tall blue flat-topped hat, the white fur trim and the long beard; the colour and shape of the hat set him apart from Santa.',
  ),
  rightsCheck: bi(
    'Дед Мороз — фольклорный персонаж; силуэт собран из общих примет образа и не повторяет ни одного мультипликационного или рекламного варианта.',
    'Father Frost is a folklore figure; the silhouette is built from the shared traits of the figure and copies no cartoon or advertising version.',
  ),
  models: ['origami.model.father-frost', 'origami.model.father-frost.v2'],
};
