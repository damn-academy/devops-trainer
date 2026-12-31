import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { valley, mountain } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { P, L } from '../../../../engine/fold/refs';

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

export const captainSoot: ModelDef = {
  id: 'origami.model.captain-soot',
  title: bi('Капитан Сажа: портрет', 'Captain Soot: portrait'),
  blurb: bi(
    'Пиратский капитан в чёрной шляпе, сбитой набок, с чёрной повязкой на глазу и узкой чёрной бородой клином: шесть шагов.',
    'A pirate captain in a black hat cocked to one side, with a black patch over one eye and a narrow black wedge of beard: six steps.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Портрет делится на три полосы: два нижних угла, сложенных к середине, дают чёрную бороду клином, которую два отгиба назад делают уже лица, верхний край, опущенный всеми слоями, даёт чёрную шляпу, а между ними остаётся белая полоса лица. Левый угол шляпы складывается вниз через все слои, поэтому на лицо ложится чёрная сторона бумаги: это повязка на глазу, а шляпа заодно садится набок. Правый угол отогнут назад, и шляпа сужается кверху. Первая версия, по словам слепого зрителя, походила на заснеженную гору или пингвина, поэтому во втором проходе лицо, шляпа и борода разведены по отдельным полосам, а повязка получила собственный сгиб; в третьем проходе лицо стало шире, повязка крупнее, а борода уже; результат проверен рендером настоящего движка. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The portrait is split into three bands: the two bottom corners folded to the middle make a black wedge of beard, which two folds behind make narrower than the face, the top edge folded down through all the layers makes the black hat, and a white band of face remains between them. The left corner of the hat is folded down through all the layers, so the black side of the paper lands on the face: this is the eye patch, and the hat comes to sit askew at the same time. The right corner is folded behind, and the hat narrows towards the top. A blind viewer said the first version looked like a snowy mountain or a penguin, so the second pass gives the face, the hat and the beard separate bands and the eye patch a fold of its own; the third pass made the face wider, the eye patch larger and the beard narrower; the result was checked on a render of the real engine. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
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
  difficulty: 1,
  minutes: 5,
  steps: portrait,
  alternatives: [
    {
      id: 'origami.model.captain-soot.v2',
      title: bi('Капитан Сажа: с подстриженной бородой', 'Captain Soot: with a trimmed beard'),
      blurb: bi(
        'Тот же капитан, у которого кончик бороды отогнут назад, поэтому борода короче и шире.',
        'The same captain with the tip of the beard folded behind, so the beard is shorter and broader.',
      ),
      note: bi(
        'Семь шагов: к портрету добавляется сгиб назад через все слои бороды, и он должен пройти точно по горизонтали.',
        'Seven steps: the portrait gains a fold behind through all the layers of the beard, and it must run exactly horizontally.',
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
    flat: { silhouette: /* sil:origami.model.captain-soot */ [[0.5, 0], [0.6933, 0.1933], [1, 0.6082], [1, 0.72], [0.7, 0.88], [0.28, 0.88], [0.0334, 0.563], [0.3067, 0.1933]], tol: 0.01 },
  },
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const captainSootGallery = {
  slug: 'captain-soot',
  name: bi('Капитан Сажа', 'Captain Soot'),
  archetype: bi('пират в треуголке с повязкой на глазу', 'a pirate in a cocked hat with an eye patch'),
  recognisedBy: bi(
    'Пирата узнают по чёрной шляпе, сбитой набок, по чёрной повязке на глазу и по чёрной бороде под белым лицом.',
    'The pirate is recognised by the black hat cocked to one side, the black patch over one eye and the black beard under the white face.',
  ),
  rightsCheck: bi(
    'У капитана нет черепа с костями, попугая, названного корабля и узнаваемого костюма какого-либо киношного или книжного пирата, а имя придумано для курса.',
    'The captain has no skull and bones, no parrot, no named ship and no recognisable costume of any film or book pirate, and the name was invented for the course.',
  ),
  models: ['origami.model.captain-soot', 'origami.model.captain-soot.v2'],
};
