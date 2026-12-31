import { bi } from '../../../../core/i18n';
import type { ModelDef, StepDef } from '../../../../engine/fold/types';
import { valley, collapse } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// Princess Irlana: a princess of an imaginary mountain kingdom, as a full figure in a long gown.
// Recognisable by the three-pointed golden crown, the golden hair framing the pale face and the wide
// gown, never by any film, comic or game heroine: no tiara of a known design, no emblem, no named dress.
// The neck and the points of the crown are pleats narrowed by corner folds at 45 degrees, so the
// outline pinches in at the neck and between the points of the crown.

type V2 = [number, number];

interface Shape { band: number; hair: number }

/** Neck pleat in paper coordinates of the flat square (y up): the lower fold, depth and corner size. */
const NECK = { at: 0.42, d: 0.12, c: 0.11 };
/** Crown pleats: depth and the distance of each pleat from the middle of the sheet. */
const CROWN = { d: 0.1, off: 0.15 };
const HEIGHT = 1 - 2 * NECK.d;
const WIDTH = 1 - 4 * CROWN.d;
/** The corner of the head at each side, just above the pinch of the neck. */
const HEAD_CORNER = NECK.at - NECK.d / 2 + NECK.c - NECK.d / 2;

function neckCP() {
  const { at: uB, d, c } = NECK;
  const uA = uB + d;
  const out: { a: V2; b: V2; assign: 'U' }[] = [
    { a: [0, uA], b: [1, uA], assign: 'U' },
    { a: [0, uB], b: [1, uB], assign: 'U' },
  ];
  for (const e of [0, 1]) {
    const x = (v: number) => (e === 0 ? v : 1 - v);
    out.push({ a: [x(c), uA], b: [x(0), uA + c], assign: 'U' });
    out.push({ a: [x(c), uA], b: [x(0), uA - c], assign: 'U' });
    out.push({ a: [x(c), uB], b: [x(0), uB + c], assign: 'U' });
    out.push({ a: [x(c), uB], b: [x(0), uB - c], assign: 'U' });
  }
  return out;
}

/** A crease through all layers between two points of the folded model. */
const seg = (a: V2, b: V2) => ({ line: L.now(a, b), from: P.now(a[0], a[1]), to: P.now(b[0], b[1]), layers: 'all' as const });

/** The two crown pleats with their corner folds at the top edge, which is the fold of the crown band. */
function crownCreases(top: number) {
  const { d, off } = CROWN;
  const c = d * 0.95;
  const out = [];
  for (const xm of [0.5 - off, 0.5 + off]) {
    for (const x of [xm - d / 2, xm + d / 2]) {
      out.push(seg([x, -0.01], [x, top + 0.01]));
      out.push(seg([x, top - c], [x + c + 0.001, top + 0.001]));
      out.push(seg([x, top - c], [x - c - 0.001, top + 0.001]));
    }
  }
  return out;
}

function princessSteps(s: Shape, tall: boolean): StepDef[] {
  const top = HEIGHT - s.band;
  return [
    {
      do: [collapse({ cp: { creases: neckCP() }, fixed: P.paper(0.5, 0.05) })],
      say: bi(
        'Положите квадрат светлой стороной вверх. Немного ниже середины сложите поперёк листа гармошку: согните верхнюю часть вниз и снова вверх, чтобы ступенька между сгибами была шириной в восьмую часть стороны. Не прижимая гармошку, сузьте её с обоих краёв: на каждом краю загните уголки гармошки под углом 45 градусов так, чтобы сгибы начинались почти от её внутреннего края. Передние уголки ложатся на лицевую сторону и открывают золото, задние уходят назад, а средний слой гармошки поворачивается между ними. Прижмите всё: контур сузился, получилась шея, ниже неё платье, а выше голова.',
        'Lay the square pale side up. A little below the middle fold a pleat across the sheet: bend the upper part down and up again, so that the step between the folds is an eighth of a side wide. Without pressing the pleat flat, narrow it at both edges: at each edge fold the corners of the pleat in at 45 degrees, with the folds starting almost at its inner edge. The front corners lie on the front and show the gold, the back corners go behind, and the middle layer of the pleat swivels between them. Press everything flat: the outline has pinched in, which is the neck, with the gown below it and the head above.',
      ),
      check: bi(
        'У шеи контур сужается с обеих сторон, и у краёв видны золотые треугольники: нижние станут воротником, верхние концами прядей.',
        'The outline pinches in on both sides at the neck, and golden triangles show at the edges: the lower ones become the collar and the upper ones the ends of the hair.',
      ),
    },
    {
      do: [valley({ line: L.now([0, top], [1, top]), moving: P.now(0.5, HEIGHT - 0.005), layers: 'all' })],
      say: tall
        ? bi(
            'Сложите верхний край вниз широкой полосой, почти в шестую часть высоты фигуры. Золотая полоса станет высокой короной.',
            'Fold the top edge down as a wide band, almost a sixth of the height of the figure. The golden band becomes a tall crown.',
          )
        : bi(
            'Сложите верхний край вниз полосой примерно в седьмую часть высоты фигуры. Золотая полоса станет короной.',
            'Fold the top edge down as a band about a seventh of the height of the figure. The golden band becomes the crown.',
          ),
      check: bi('Наверху лежит золотая полоса во всю ширину.', 'A golden band the full width of the figure lies at the top.'),
    },
    {
      do: [collapse({ creases: crownCreases(top), fixed: P.now(0.05, 0.1) })],
      say: bi(
        'Сложите сверху вниз через всю фигуру две узкие гармошки, по одной слева и справа от середины, и так же, как у шеи, сузьте каждую у верхнего края уголками под 45 градусов. Между гармошками и по краям корона поднимается тремя зубцами, а гармошки внизу ложатся складками платья.',
        'Fold two narrow pleats from top to bottom through the whole figure, one to the left and one to the right of the middle, and narrow each at the top edge with corners at 45 degrees, as at the neck. The crown rises in three points between and beside the pleats, and the pleats lie as folds of the gown at the bottom.',
      ),
      check: bi(
        'Верх короны зубчатый: три острия разделены двумя вырезами, а по платью сверху вниз идут две складки.',
        'The top of the crown is jagged: three points are separated by two notches, and two folds run down the gown.',
      ),
    },
    {
      do: [valley({ line: L.now([0, HEAD_CORNER], [s.hair, top]), moving: P.now(0.002, top - 0.02), layers: 'all' })],
      say: bi(
        'Сложите левый край головы вперёд по косой линии от угла головы у шеи к верхнему краю короны, почти до левого выреза. Золотая полоса ляжет вдоль лица прядью волос.',
        'Fold the left side of the head forwards along a slanted line from the corner of the head at the neck to the top edge of the crown, almost to the left notch. The golden strip lies along the face as a lock of hair.',
      ),
      check: bi('Слева вдоль лица лежит золотая прядь, широкая у короны и узкая у шеи.', 'A golden lock lies along the left of the face, wide at the crown and narrow at the neck.'),
    },
    {
      do: [valley({ line: L.now([WIDTH, HEAD_CORNER], [WIDTH - s.hair, top]), moving: P.now(WIDTH - 0.002, top - 0.02), layers: 'all' })],
      say: bi(
        'Так же сложите правый край головы. Принцесса в зубчатой короне, со светлым лицом в рамке золотых волос и в длинном платье готова.',
        'Fold the right side of the head in the same way. The princess in a pointed crown, with a pale face framed by golden hair and a long gown, is finished.',
      ),
      check: bi(
        'Сверху корона с тремя зубцами, под ней светлое лицо между золотыми прядями, ниже шеи широкое светлое платье с золотым воротником.',
        'The three-pointed crown is on top, the pale face between golden locks is below it, and under the neck is the wide pale gown with a golden collar.',
      ),
    },
  ];
}

export const princessIrlana: ModelDef = {
  id: 'origami.model.princess-irlana',
  title: bi('Принцесса Ирлана', 'Princess Irlana'),
  blurb: bi(
    'Принцесса во весь рост: золотая корона с тремя зубцами, светлое лицо в рамке золотых волос и длинное платье с золотым воротником.',
    'A full-length princess: a golden crown with three points, a pale face framed by golden hair and a long gown with a golden collar.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схему придумали для курса и проверили складыванием на движке: каждый шаг ложится плоско, а итоговый силуэт сверен с картинкой. Принцессу узнают по короне с отдельными зубцами, поэтому зубцы здесь вырезаны в самом контуре. Шея и вырезы короны устроены одинаково: гармошку сужают по краю уголками под 45 градусов, и контур в этом месте уходит внутрь. Передние уголки у шеи открывают золото и становятся воротником и концами прядей, верхний край, сложенный вниз, даёт золотую корону, а боковые края головы, сложенные вперёд, ложатся вдоль лица золотыми волосами. Гармошки короны проходят через всю фигуру и на платье выглядят складками. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram was designed for the course and checked by folding it on the engine: every step lies flat, and the final silhouette was compared with the picture. A princess is recognised by a crown with separate points, so the points are cut into the outline itself. The neck and the notches of the crown work the same way: a pleat is narrowed at its edge with corners at 45 degrees, and the outline goes inwards there. The front corners at the neck show the gold and become the collar and the ends of the hair, the top edge folded down gives the golden crown, and the sides of the head folded forwards lie along the face as golden hair. The crown pleats run through the whole figure and look like folds of the gown. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['princess', 'crown', 'hair', 'gown', 'colour-change', 'gallery:princess-irlana'],
    occasions: ['children', 'party', 'birthday'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.pleat', 'origami.swivel', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.gold', back: 'paper.ivory', kinds: ['kami', 'foil'] },
  difficulty: 3,
  minutes: 15,
  steps: princessSteps({ band: 0.1, hair: 0.2 }, false),
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.princess-irlana */ [[0, 0], [0.6, 0], [0.6, 0.31], [0.55, 0.36], [0.6, 0.41], [0.4, 0.66], [0.395, 0.66], [0.35, 0.615], [0.305, 0.66], [0.295, 0.66], [0.25, 0.615], [0.205, 0.66], [0.2, 0.66], [0, 0.41], [0.05, 0.36], [0, 0.31]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.princess-irlana.v2',
      title: bi('Принцесса Ирлана в высокой короне', 'Princess Irlana in a tall crown'),
      difficulty: 3,
      minutes: 15,
      note: bi(
        'Та же принцесса, но полоса короны шире, поэтому корона выше, а пряди уже и оставляют больше места лицу.',
        'The same princess, but the crown band is wider, so the crown is taller, and the locks are narrower and leave more room for the face.',
      ),
      steps: princessSteps({ band: 0.13, hair: 0.14 }, true),
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.princess-irlana.v2 */ [[0, 0], [0.6, 0], [0.6, 0.31], [0.55, 0.36], [0.6, 0.41], [0.46, 0.63], [0.395, 0.63], [0.35, 0.585], [0.305, 0.63], [0.295, 0.63], [0.25, 0.585], [0.205, 0.63], [0.14, 0.63], [0, 0.41], [0.05, 0.36], [0, 0.31]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const princessIrlanaGallery = {
  slug: 'princess-irlana',
  name: bi('Принцесса Ирлана', 'Princess Irlana'),
  archetype: bi('принцесса в короне', 'a princess in a crown'),
  recognisedBy: bi(
    'Принцессу узнают по золотой короне с тремя зубцами, светлому лицу в рамке золотых волос и длинному платью.',
    'The princess is recognised by the golden crown with three points, the pale face framed by golden hair and the long gown.',
  ),
  rightsCheck: bi(
    'Простая зубчатая корона, прямые пряди и платье без украшений не повторяют ни одной героини фильмов, комиксов и игр, а имя придумано для курса.',
    'A plain pointed crown, straight locks and an unadorned gown copy no heroine of films, comics or games, and the name was invented for the course.',
  ),
  models: ['origami.model.princess-irlana', 'origami.model.princess-irlana.v2'],
};
