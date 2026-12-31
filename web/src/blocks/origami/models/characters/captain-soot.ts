import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';
import { chinToTop, flapAcross, triangleInside } from '../animals/_faces';

// Captain Soot: a pirate captain of an imaginary harbour town.
// Recognisable by the black hat cocked to one side with its front point over one eye and the black beard,
// never by any film or book pirate: no skull and bones, no parrot, no named ship or coat.

const c = P.corner;
/** A point of the flat sheet: x from the left edge, y from the bottom edge. */
const pt = (x: number, y: number) => P.paper(x, y);

/** The portrait: the beard from the bottom corners, the hat from the top edge, one hat corner over the eye. */
const portrait = [
  {
    do: [valley({ line: O1(pt(0.5, 0), pt(0, 0.5)), moving: c('bl') })],
    say: bi(
      'Положите квадрат белой стороной вверх. Поднимите левый нижний угол так, чтобы нижний край встал вертикально точно по середине листа.',
      'Lay the square white side up. Fold the bottom left corner up so that the bottom edge stands upright exactly along the middle of the sheet.',
    ),
    check: bi('Слева внизу лежит чёрный треугольник, его вертикальный край проходит по середине листа.', 'A black triangle lies at the bottom left, and its upright edge runs along the middle of the sheet.'),
  },
  {
    do: [valley({ line: O1(pt(0.5, 0), pt(1, 0.5)), moving: c('br') })],
    say: bi(
      'Так же поднимите правый нижний угол. Два треугольника сошлись посередине и стали чёрной бородой клином.',
      'Fold the bottom right corner up in the same way. The two triangles meet in the middle and become a black wedge of beard.',
    ),
    check: bi('Нижняя половина листа превратилась в чёрный клин остриём вниз.', 'The bottom half of the sheet has become a black wedge pointing down.'),
  },
  {
    do: [
      mountain({ line: L.now([0.08, 0.5], [0.42, 0.04]), moving: P.now(0.04, 0.48), layers: 'all' }),
      mountain({ line: L.now([0.92, 0.5], [0.58, 0.04]), moving: P.now(0.96, 0.48), layers: 'all' }),
    ],
    say: bi(
      'Отогните назад края бороды косыми сгибами, которые идут от нижних углов белой части к точкам у острия. Борода станет уже лица и острее.',
      'Fold the sides of the beard behind with slanting folds that run from the bottom corners of the white part to points near the tip. The beard becomes narrower than the face and more pointed.',
    ),
    check: bi('Под белой частью висит узкая чёрная борода клином.', 'A narrow black wedge of beard hangs below the white part.'),
  },
  {
    do: [valley({ line: O1(pt(0, 0.88), pt(1, 0.88)), moving: pt(0.5, 1), layers: 'all' })],
    say: bi(
      'Сложите верхний край вниз всеми слоями так, чтобы над бородой осталась белая полоса шириной примерно в четверть листа. Чёрная полоса станет шляпой, а белая — лицом.',
      'Fold the top edge down through all the layers so that a white band about a quarter of the sheet wide remains above the beard. The black band becomes the hat, and the white band becomes the face.',
    ),
    check: bi('Сверху лежит чёрная полоса шляпы, под ней белое лицо, а под лицом чёрная борода.', 'The black band of the hat lies at the top, the white face below it and the black beard below the face.'),
  },
  {
    do: [valley({ line: L.now([0, 0.52], [0.28, 0.88]), moving: P.now(0.01, 0.87), layers: 'all' })],
    say: bi(
      'Сдвиньте шляпу набок: сложите её левый верхний угол вниз всеми слоями косым сгибом, который идёт от левого края у нижней границы лица к верхнему краю шляпы. Угол ляжет на лицо острым чёрным треугольником и закроет левый глаз, как повязка.',
      'Cock the hat: fold its top left corner down through all the layers with a slanting fold that runs from the left side at the lower border of the face to the top edge of the hat. The corner lands on the face as a sharp black triangle and covers the left eye like an eye patch.',
    ),
    check: bi('На левой половине лица лежит чёрный треугольник, а левый край шляпы стал косым.', 'A black triangle lies on the left half of the face, and the left side of the hat now slopes.'),
  },
  {
    do: [mountain({ line: L.now([1, 0.72], [0.7, 0.88]), moving: P.now(0.99, 0.87), layers: 'all' })],
    say: bi(
      'Отогните назад правый верхний угол шляпы, чтобы она сужалась кверху, как треуголка.',
      'Fold the top right corner of the hat behind, so that the hat narrows towards the top like a cocked hat.',
    ),
    check: bi(
      'Чёрная шляпа сужается кверху, левый глаз закрыт чёрной повязкой, а под белым лицом торчит чёрная борода. Портрет пирата готов.',
      'The black hat narrows towards the top, a black patch covers the left eye, and a black beard juts out under the white face. The pirate\'s portrait is finished.',
    ),
  },
];

/**
 * The head of the main version (third pass): the triangle with black outside; the white inside
 * is uncovered as the face, the point of the white triangle folds back at a slant as the strap
 * and the patch over one eye, and the back chin comes forward as the black beard.
 */
const head = [
  triangleInside('белой', 'white'),
  chinToTop(
    'Поднимите подбородок только переднего слоя к середине верхнего края и прогладьте складку поперёк головы. Под чёрной шляпой появится белое лицо.',
    'Lift the chin of the front layer only to the middle of the top edge and crease across the head. A white face appears under the black hat.',
    'Вершина белого треугольника лежит точно в середине верхнего края, а задний слой внизу остался на месте.',
    'The point of the white triangle lies exactly at the middle of the top edge, and the back layer below has stayed where it was.',
  ),
  {
    do: [valley({ line: L.now([0.42, 0.38], [0.75, 0.24]), moving: P.paper(0.95, 0.03), layers: { top: 1 } })],
    say: bi(
      'Отогните вершину белого треугольника вниз и вправо косым сгибом, который идёт от точки чуть левее середины вниз к правой стороне лица. Чёрный уголок ляжет на правый глаз: это повязка с ремешком.',
      'Fold the point of the white triangle down and to the right with a slanting fold that runs from a point just left of the middle down to the right side of the face. The black corner lies over the right eye: this is the patch with its strap.',
    ),
    check: bi(
      'Через лицо наискосок идёт чёрный клин, он закрывает правый глаз, а левая половина лица осталась белой.',
      'A black wedge runs across the face at a slant and covers the right eye, while the left half of the face is still white.',
    ),
  },
  flapAcross(
    -0.05,
    [0.01, 0.985],
    'Поднимите подбородок заднего слоя вперёд так, чтобы его вершина остановилась на трети высоты лица. Он покажет чёрную сторону и станет бородой.',
    'Lift the chin of the back layer to the front so that its point stops a third of the way up the face. It shows its black side and becomes the beard.',
    'Внизу лица торчит вверх чёрный треугольник бороды, а по бокам от него белеют щёки.',
    'A black triangle of beard points up at the bottom of the face, with the white cheeks on either side of it.',
  ),
  {
    do: [
      mountain({ line: L.now([0.25, 0.5], [0, 0.25]), moving: P.now(-0.15, 0.48), layers: 'all' }),
      mountain({ line: L.now([0.75, 0.5], [1, 0.25]), moving: P.now(1.15, 0.48), layers: 'all' }),
    ],
    say: bi(
      'Отогните назад оба боковых угла через все слои косыми сгибами от верхнего края, на четверть его длины от каждого конца, к боковым сторонам. Чёрная шляпа станет треуголкой со скошенными полями. Капитан Сажа готов.',
      'Fold both side corners behind through all the layers with slanting folds from the top edge, a quarter of its length in from each end, to the sides. The black hat becomes a cocked hat with slanting brims. Captain Soot is finished.',
    ),
    check: bi(
      'Чёрная треуголка, под ней белое лицо с чёрной повязкой на правом глазу и чёрной бородой.',
      'A black cocked hat, and under it a white face with a black patch over the right eye and a black beard.',
    ),
  },
];

export const captainSoot: ModelDef = {
  id: 'origami.model.captain-soot',
  title: bi('Капитан Сажа: портрет', 'Captain Soot: portrait'),
  blurb: bi(
    'Голова пиратского капитана в чёрной треуголке, с чёрной повязкой на глазу и чёрной бородой: пять шагов из треугольника.',
    'The head of a pirate captain in a black cocked hat, with a black patch over one eye and a black beard: five steps from a triangle.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'В третьем проходе основная версия переделана, потому что слепой зритель принял прежний портрет за чёрно-белый драгоценный камень или морду панды. Теперь голова складывается из треугольника чёрной стороной наружу, как головы зверей этого курса. Подбородок переднего слоя поднимается и открывает белое лицо под чёрной шляпой. Вершина белого треугольника отгибается обратно не прямо, а наискосок, поэтому чёрный клин ложится только на один глаз и читается как повязка с ремешком; у панды пятна симметричны, а у капитана повязка одна. Задний подбородок поднимается вперёд чёрной стороной и становится бородой, а боковые углы, отогнутые назад, превращают шляпу в треуголку. Узнаваемость проверена рендером настоящего движка в том виде, в каком его показывает каталог. Прежний портрет из трёх полос остался версией с подстриженной бородой. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'In the third pass the main version was redesigned, because a blind viewer took the earlier portrait for a black and white gem or a panda\'s face. The head is now folded from a triangle with the black side outside, like the animal heads of this course. The chin of the front layer is lifted to show a white face under the black hat. The point of the white triangle is folded back at a slant rather than straight, so the black wedge lies over one eye only and reads as a patch with its strap; a panda has symmetrical patches, the captain has one. The back chin is lifted to the front with its black side out and becomes the beard, and the side corners folded behind turn the hat into a cocked hat. Recognisability was checked on a render of the real engine as the catalogue shows it. The earlier portrait in three bands remains as the version with a trimmed beard. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['pirate', 'hat', 'beard', 'colour-change', 'gallery:captain-soot'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.black', back: 'paper.white', kinds: ['kami'] },
  difficulty: 2,
  minutes: 6,
  steps: head,
  alternatives: [
    {
      id: 'origami.model.captain-soot.v2',
      title: bi('Капитан Сажа: с подстриженной бородой', 'Captain Soot: with a trimmed beard'),
      blurb: bi(
        'Тот же капитан, у которого кончик бороды отогнут назад, поэтому борода короче и шире.',
        'The same captain with the tip of the beard folded behind, so the beard is shorter and broader.',
      ),
      note: bi(
        'Прежний портрет из трёх полос в семь шагов: шляпа из верхнего края, борода из нижних углов и сгиб назад через все слои бороды, который должен пройти точно по горизонтали.',
        'The earlier portrait in three bands, in seven steps: the hat from the top edge, the beard from the bottom corners, and a fold behind through all the layers of the beard, which must run exactly horizontally.',
      ),
      difficulty: 1,
      minutes: 7,
      steps: [
        ...portrait,
        {
          do: [mountain({ line: L.now([0.35, 0.15], [0.65, 0.15]), moving: P.now(0.5, 0.02), layers: 'all' })],
          say: bi(
            'Подрежьте бороду: отогните её кончик назад по горизонтали. Борода станет короче и шире, как у старого морского волка.',
            'Trim the beard: fold its tip behind along a horizontal line. The beard becomes shorter and broader, like an old sea dog\'s.',
          ),
          check: bi('Борода снизу срезана ровным краем.', 'The beard is cut off with a straight edge at the bottom.'),
        },
      ],
      final: { view: { yaw: 0, pitch: 15 } },
      expect: {
        flat: { silhouette: /* sil:origami.model.captain-soot.v2 */ [[0.35, 0.15], [0.65, 0.15], [0.6933, 0.1933], [1, 0.6082], [1, 0.72], [0.7, 0.88], [0.28, 0.88], [0.0334, 0.563], [0.3067, 0.1933]], tol: 0.01 },
      },
    },
  ],
  final: { view: { yaw: 0, pitch: 15 } },
  expect: {
    flat: { silhouette: /* sil:origami.model.captain-soot */ [[0.9786,0.2714],[0.75,0.5],[0.25,0.5],[0.0214,0.2714],[0.3429,-0.05],[0.6571,-0.05]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const captainSootGallery = {
  slug: 'captain-soot',
  name: bi('Капитан Сажа', 'Captain Soot'),
  archetype: bi('пират в треуголке с повязкой на глазу', 'a pirate in a cocked hat with an eye patch'),
  recognisedBy: bi(
    'Пирата узнают по чёрной треуголке, по чёрной повязке на одном глазу и по чёрной бороде под белым лицом.',
    'The pirate is recognised by the black cocked hat, the black patch over one eye and the black beard under the white face.',
  ),
  rightsCheck: bi(
    'У капитана нет черепа с костями, попугая, названного корабля и узнаваемого костюма какого-либо киношного или книжного пирата, а имя придумано для курса.',
    'The captain has no skull and bones, no parrot, no named ship and no recognisable costume of any film or book pirate, and the name was invented for the course.',
  ),
  models: ['origami.model.captain-soot', 'origami.model.captain-soot.v2'],
};
