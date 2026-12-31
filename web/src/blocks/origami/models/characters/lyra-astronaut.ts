import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain, foldUnfold, rotate } from '../../../../engine/fold/ops';
import { O2, O4 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

// Lyra the Astronaut: a helmet portrait of our own astronaut.
// Recognisable by the round white helmet and the large gold visor across the face;
// no agency logos, flags or mission patches.

const c = P.corner;
type Pt = Parameters<typeof L.through>[0];
const on = (p: Pt, q: Pt, t: number) => P.on(L.through(p, q), t);
const X = P.center();
/** A point of a corner flap right next to its corner: selects that flap alone. */
const tip = (k: 'bl' | 'br' | 'tl' | 'tr') => on(c(k), X, 0.02);
/** The fold line across the half-diagonal from the centre towards `q`, at fraction `s` of it. */
const across = (q: Pt, s: number) => O4(on(X, q, s), L.through(X, on(X, q, 0.3)));
const diagonal = L.through(c('bl'), c('tr'));

const blintz = [
  {
    do: [foldUnfold({ line: diagonal, moving: c('br'), layers: 'all', as: 'valley' })],
    say: bi(
      'Положите квадрат золотой стороной вверх, сложите его пополам по диагонали и разверните. Складка отметит центр листа.',
      'Lay the square gold side up, fold it in half along a diagonal and unfold. The crease marks the centre of the sheet.',
    ),
    check: bi('Через лист от угла до угла идёт одна складка.', 'One crease runs across the sheet from corner to corner.'),
  },
  {
    do: [valley({ line: O2(c('tl'), X), moving: c('tl') })],
    say: bi('Сложите левый верхний угол точно в центр листа.', 'Fold the top left corner exactly to the centre of the sheet.'),
    check: bi('Кончик угла лежит на складке посередине листа.', 'The tip of the corner lies on the crease in the middle of the sheet.'),
  },
  {
    do: [valley({ line: O2(c('tr'), X), moving: c('tr') })],
    say: bi('Так же сложите в центр правый верхний угол.', 'Fold the top right corner to the centre in the same way.'),
    check: bi('Два белых треугольника встречаются в центре вершинами.', 'Two white triangles meet with their tips at the centre.'),
  },
  {
    do: [valley({ line: O2(c('br'), X), moving: c('br') })],
    say: bi('Сложите в центр правый нижний угол.', 'Fold the bottom right corner to the centre.'),
    check: bi('Три угла сошлись в центре.', 'Three corners meet at the centre.'),
  },
  {
    do: [valley({ line: O2(c('bl'), X), moving: c('bl') })],
    say: bi(
      'Сложите в центр последний угол. Получился белый квадрат вдвое меньше, в центре которого сходятся четыре клапана.',
      'Fold the last corner to the centre. You now have a white square half the size, with four flaps meeting at its centre.',
    ),
    check: bi('Спереди квадрат целиком белый, и все четыре угла сошлись в центре.', 'The front of the square is all white, and all four corners meet at the centre.'),
  },
  {
    do: [rotate({ deg: 45 })],
    say: bi('Поверните квадрат так, чтобы он стоял на стороне.', 'Turn the square so that it stands on a side.'),
  },
];

const visor = [
  {
    do: [valley({ line: across(c('tl'), 0.23), moving: tip('tl') })],
    say: bi(
      'Отогните кончик левого клапана обратно к краю, но не до конца: сгиб пройдёт примерно на четверти пути от центра. В центре откроется золото.',
      'Fold the tip of the left flap back towards the edge, but not all the way: the fold runs about a quarter of the way out from the centre. Gold appears at the centre.',
    ),
    check: bi('Слева от центра виден золотой участок, а кончик клапана лежит у левого края.', 'A patch of gold shows left of the centre, and the tip of the flap lies near the left edge.'),
    mistakes: [
      {
        do: [valley({ line: across(c('tl'), 0.23), moving: tip('tl'), layers: 'all' })],
        why: bi(
          'Сложены все слои, и вместе с клапаном перегнулся весь шлем. Разверните сгиб и отогните только верхний клапан.',
          'All the layers were folded, so the whole helmet bent together with the flap. Undo the fold and fold only the top flap.',
        ),
      },
    ],
  },
  {
    do: [valley({ line: across(c('br'), 0.23), moving: tip('br') })],
    say: bi('Так же отогните правый клапан.', 'Fold back the right flap in the same way.'),
    check: bi('Золотой участок в центре стал шире и симметричен.', 'The gold patch at the centre is wider now and symmetrical.'),
  },
  {
    do: [valley({ line: across(c('tr'), 0.13), moving: tip('tr') })],
    say: bi('Отогните кончик верхнего клапана совсем немного, на одну восьмую пути от центра.', 'Fold back the tip of the top flap only a little, an eighth of the way out from the centre.'),
    check: bi('Сверху золотой участок закрыт белым чуть плотнее, чем по бокам.', 'At the top the gold patch is covered by white a little more than at the sides.'),
  },
  {
    do: [valley({ line: across(c('bl'), 0.13), moving: tip('bl') })],
    say: bi(
      'Так же отогните кончик нижнего клапана. В белом шлеме появилось широкое золотое забрало.',
      'Fold back the tip of the bottom flap in the same way. A wide gold visor now sits in the white helmet.',
    ),
    check: bi('Золотое забрало шире, чем выше, и стоит посередине шлема.', 'The gold visor is wider than it is tall and sits in the middle of the helmet.'),
  },
];

const round = (top: number, bottom: number) => [
  {
    do: [mountain({ line: across(P.mid('top'), top), moving: P.mid('top'), layers: 'all' })],
    say: bi('Отогните назад левый верхний угол шлема, чтобы он стал круглее.', 'Fold the top left corner of the helmet behind to make it rounder.'),
    check: bi('Левый верхний угол срезан наискосок.', 'The top left corner is cut off at an angle.'),
  },
  {
    do: [mountain({ line: across(P.mid('right'), top), moving: P.mid('right'), layers: 'all' })],
    say: bi('Так же отогните назад правый верхний угол.', 'Fold the top right corner behind in the same way.'),
    check: bi('Верх шлема срезан с обеих сторон одинаково.', 'The top of the helmet is cut off evenly on both sides.'),
  },
  {
    do: [mountain({ line: across(P.mid('left'), bottom), moving: P.mid('left'), layers: 'all' })],
    say: bi('Отогните назад левый нижний угол.', 'Fold the bottom left corner behind.'),
    check: bi('Левый нижний угол срезан.', 'The bottom left corner is cut off.'),
  },
  {
    do: [mountain({ line: across(P.mid('bottom'), bottom), moving: P.mid('bottom'), layers: 'all' })],
    say: bi('Отогните назад правый нижний угол. Шлем космонавтки готов.', 'Fold the bottom right corner behind. The astronaut’s helmet is finished.'),
    check: bi('Шлем скруглён со всех сторон, а золотое забрало осталось посередине.', 'The helmet is rounded on all sides, and the gold visor is still in the middle.'),
  },
];

export const lyraAstronaut: ModelDef = {
  id: 'origami.model.lyra-astronaut',
  title: bi('Космонавтка Лира', 'Lyra the Astronaut'),
  blurb: bi(
    'Белый шлем космонавтки с широким золотым забралом, сложенный из двухцветного квадрата за четырнадцать шагов.',
    'An astronaut’s white helmet with a wide gold visor, folded from a two-coloured square in fourteen steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Шлем сложен из «конвертика»: четыре угла сложены в центр белой стороной наружу, а потом кончики клапанов отогнуты обратно, и между ними открывается золотая изнанка. Боковые клапаны отогнуты сильнее верхнего и нижнего, поэтому забрало получается широким, как у скафандра. Углы отогнуты назад, чтобы шлем стал круглым. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The helmet starts from a blintz: the four corners go to the centre with the white side out, then the tips of the flaps are folded back, and the gold reverse side shows between them. The side flaps are folded back further than the top and bottom ones, so the visor comes out wide, as on a spacesuit. The corners are folded behind to round the helmet. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['astronaut', 'space', 'helmet', 'colour-change', 'gallery:lyra-astronaut'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.white', back: 'paper.gold', kinds: ['kami', 'foil'] },
  difficulty: 1,
  minutes: 10,
  steps: [...blintz, ...visor, ...round(0.7, 0.8)],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.lyra-astronaut */ [[0.1464, 0.6414], [0.3586, 0.8536], [0.6414, 0.8536], [0.8536, 0.6414], [0.8536, 0.2879], [0.7121, 0.1464], [0.2879, 0.1464], [0.1464, 0.2879]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.lyra-astronaut.v2',
      title: bi('Космонавтка Лира: шлем с бликами', 'Lyra the Astronaut: helmet with highlights'),
      difficulty: 2,
      minutes: 15,
      note: bi(
        'К тому же шлему добавлены два белых блика на забрале и более глубокое скругление: шестнадцать шагов.',
        'The same helmet gains two white highlights on the visor and deeper rounding: sixteen steps.',
      ),
      steps: [
        ...blintz,
        ...visor,
        {
          do: [valley({ line: O2(tip('tl'), on(X, c('tl'), 0.3)), moving: tip('tl') })],
          say: bi(
            'Загните кончик левого клапана обратно к центру так, чтобы он лёг на край забрала белым уголком. Это блик на стекле.',
            'Fold the tip of the left flap back towards the centre, so that it lands on the edge of the visor as a white corner. This is a highlight on the glass.',
          ),
          check: bi('На левом краю забрала лежит маленький белый уголок.', 'A small white corner lies on the left edge of the visor.'),
        },
        {
          do: [valley({ line: O2(tip('br'), on(X, c('br'), 0.3)), moving: tip('br') })],
          say: bi('Так же сделайте блик справа.', 'Make the highlight on the right in the same way.'),
          check: bi('На забрале два одинаковых белых уголка, слева и справа.', 'The visor has two matching white corners, on the left and on the right.'),
        },
        ...round(0.6, 0.6),
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.lyra-astronaut.v2 */ [[0.1464, 0.5707], [0.4293, 0.8536], [0.5707, 0.8536], [0.8536, 0.5707], [0.8536, 0.4293], [0.5707, 0.1464], [0.4293, 0.1464], [0.1464, 0.4293]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const lyraAstronautGallery = {
  slug: 'lyra-astronaut',
  name: bi('Космонавтка Лира', 'Lyra the Astronaut'),
  archetype: bi('космонавт в белом шлеме с золотым забралом', 'an astronaut in a white helmet with a gold visor'),
  recognisedBy: bi(
    'Космонавтку узнают по круглому белому шлему и широкому золотому забралу, в котором не видно лица.',
    'The astronaut is recognised by the round white helmet and the wide gold visor that hides the face.',
  ),
  rightsCheck: bi(
    'Белый скафандр с золотым забралом — общий облик космонавтов, а не чей-то персонаж; на шлеме нет эмблем агентств, флагов и нашивок, имя придумано для курса.',
    'A white suit with a gold visor is the common look of astronauts rather than anyone’s character; the helmet carries no agency logos, flags or patches, and the name was invented for the course.',
  ),
  models: ['origami.model.lyra-astronaut', 'origami.model.lyra-astronaut.v2'],
};
