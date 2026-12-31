import { bi } from '../../../../core/i18n';
import type { ModelDef, StepDef } from '../../../../engine/fold/types';
import { valley, mountain, collapse } from '../../../../engine/fold/ops';
import { P, L } from '../../../../engine/fold/refs';

// Violet Comet: a caped superhero of our own, as a full figure.
// Recognisable by the violet suit, the gold cape edges widening down behind the body, the gold mask band
// on the head, the gold shoulder pieces and the legs in gold boots; no letter, bat or red-blue-yellow scheme.
// The neck and the gap between the legs are pleats narrowed by corner folds at 45 degrees.

type V2 = [number, number];

interface Shape { cape: number; head: number }

const NECK = { at: 0.6, d: 0.12, c: 0.11 };
const LEGS = { d: 0.2 };
const HEIGHT = 1 - 2 * NECK.d;
const WIDTH = 1 - 2 * LEGS.d;
const TOP = 0.71;
const BOOTS = 0.06;
const PINCH = NECK.at - NECK.d / 2;
const HEAD_CORNER = PINCH + NECK.c - NECK.d / 2;
const SHOULDER = PINCH - (NECK.c - NECK.d / 2);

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

const seg = (a: V2, b: V2) => ({ line: L.now(a, b), from: P.now(a[0], a[1]), to: P.now(b[0], b[1]), layers: 'all' as const });

/** The pleat between the legs, narrowed at the bottom edge, which is the fold of the boots. */
function legCreases() {
  const d = LEGS.d;
  const c = d * 0.95;
  const out = [];
  for (const x of [0.5 - d / 2, 0.5 + d / 2]) {
    out.push(seg([x, BOOTS - 0.01], [x, TOP + 0.01]));
    out.push(seg([x, BOOTS + c], [x + c + 0.001, BOOTS - 0.001]));
    out.push(seg([x, BOOTS + c], [x - c - 0.001, BOOTS - 0.001]));
  }
  return out;
}

function heroSteps(s: Shape, wide: boolean): StepDef[] {
  return [
    {
      do: [collapse({ cp: { creases: neckCP() }, fixed: P.paper(0.5, 0.05) })],
      say: bi(
        'Положите квадрат фиолетовой стороной вверх. Выше середины сложите поперёк листа гармошку: согните верхнюю часть вниз и снова вверх, чтобы ступенька между сгибами была шириной в восьмую часть стороны. Не прижимая гармошку, сузьте её с обоих краёв: на каждом краю загните уголки гармошки под углом 45 градусов так, чтобы сгибы начинались почти от её внутреннего края. Передние уголки ложатся на лицевую сторону и открывают золото, задние уходят назад, а средний слой гармошки поворачивается между ними. Прижмите всё: контур сузился, получилась шея, ниже неё туловище, выше голова.',
        'Lay the square violet side up. Above the middle fold a pleat across the sheet: bend the upper part down and up again, so that the step between the folds is an eighth of a side wide. Without pressing the pleat flat, narrow it at both edges: at each edge fold the corners of the pleat in at 45 degrees, with the folds starting almost at its inner edge. The front corners lie on the front and show the gold, the back corners go behind, and the middle layer of the pleat swivels between them. Press everything flat: the outline has pinched in, which is the neck, with the body below it and the head above.',
      ),
      check: bi(
        'У шеи контур сужается с обеих сторон, и у краёв видны золотые треугольники, похожие на наплечники.',
        'The outline pinches in on both sides at the neck, and golden triangles that look like shoulder pieces show at the edges.',
      ),
    },
    {
      do: [valley({ line: L.now([0, TOP], [1, TOP]), moving: P.now(0.5, HEIGHT - 0.005), layers: 'all' })],
      say: bi(
        'Сложите верхний край вниз узкой полосой. Золотая полоса на голове станет маской героя.',
        'Fold the top edge down as a narrow band. The golden band on the head becomes the hero’s mask.',
      ),
      check: bi('Наверху головы лежит золотая полоса во всю ширину.', 'A golden band the full width of the head lies at the top.'),
    },
    {
      do: [valley({ line: L.now([0, BOOTS], [1, BOOTS]), moving: P.now(0.5, 0.005), layers: 'all' })],
      say: bi(
        'Сложите нижний край вверх такой же узкой полосой. Внизу появится золото: это сапоги.',
        'Fold the bottom edge up as an equally narrow band. Gold appears at the bottom: these are the boots.',
      ),
      check: bi('Внизу лежит золотая полоса во всю ширину.', 'A golden band the full width of the figure lies at the bottom.'),
    },
    {
      do: [collapse({ creases: legCreases(), fixed: P.now(0.05, 0.3) })],
      say: bi(
        'Посередине сложите сверху вниз через всю фигуру гармошку шириной в пятую часть стороны и так же, как у шеи, сузьте её у нижнего края уголками под 45 градусов. Между уголками внизу открывается вырез, и фигура встаёт на две ноги в золотых сапогах.',
        'In the middle, fold a pleat a fifth of a side wide from top to bottom through the whole figure, and narrow it at the bottom edge with corners at 45 degrees, as at the neck. A gap opens between the corners at the bottom, and the figure stands on two legs in gold boots.',
      ),
      check: bi(
        'Внизу между ногами треугольный вырез, а по середине фигуры сверху вниз идёт складка.',
        'There is a triangular gap between the legs at the bottom, and a fold runs down the middle of the figure.',
      ),
    },
    {
      do: [valley({ line: L.now([0, SHOULDER - 0.005], [s.cape, BOOTS]), moving: P.now(0.002, 0.3), layers: 'all' })],
      say: wide
        ? bi(
            'Сложите левый край туловища вперёд по косой линии от плеча к нижнему краю, отступив от угла почти на шестую часть ширины. Широкая золотая полоса станет краем плаща, который развевается за героем.',
            'Fold the left side of the body forwards along a slanted line from the shoulder to the bottom edge, almost a sixth of the width in from the corner. The wide golden strip becomes the edge of the cape streaming behind the hero.',
          )
        : bi(
            'Сложите левый край туловища вперёд по косой линии от плеча к нижнему краю, отступив от угла на шестую часть ширины. Золотая полоса, широкая внизу и узкая у плеча, станет краем плаща за спиной героя.',
            'Fold the left side of the body forwards along a slanted line from the shoulder to the bottom edge, a sixth of the width in from the corner. The golden strip, wide at the bottom and narrow at the shoulder, becomes the edge of the cape behind the hero.',
          ),
      check: bi('Слева вдоль туловища лежит золотой клин, широкий внизу.', 'A golden wedge, wide at the bottom, lies along the left of the body.'),
    },
    {
      do: [valley({ line: L.now([WIDTH, SHOULDER - 0.005], [WIDTH - s.cape, BOOTS]), moving: P.now(WIDTH - 0.002, 0.3), layers: 'all' })],
      say: bi(
        'Так же сложите правый край. Туловище сужается книзу, а плащ виден с обеих сторон.',
        'Fold the right side in the same way. The body narrows towards the bottom, and the cape shows on both sides.',
      ),
      check: bi('Золотые края плаща одинаковы слева и справа.', 'The golden edges of the cape are the same on the left and on the right.'),
    },
    {
      do: [mountain({ line: L.now([0, HEAD_CORNER + 0.005], [s.head, TOP]), moving: P.now(0.002, TOP - 0.01), layers: 'all' })],
      say: bi(
        'Отогните назад левый верхний угол головы по косой линии от угла головы у шеи к верхнему краю.',
        'Fold the upper left corner of the head behind along a slanted line from the corner of the head at the neck to the top edge.',
      ),
      check: bi('Голова слева скошена кверху.', 'The head slopes inwards on the left towards the top.'),
    },
    {
      do: [mountain({ line: L.now([WIDTH, HEAD_CORNER + 0.005], [WIDTH - s.head, TOP]), moving: P.now(WIDTH - 0.002, TOP - 0.01), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый верхний угол. Герой в золотой маске, с плащом за спиной и в золотых сапогах готов.',
        'Fold the upper right corner behind in the same way. The hero in a gold mask, with a cape behind and gold boots, is finished.',
      ),
      check: bi(
        'Сверху голова в золотой маске, у шеи золотые наплечники, вдоль туловища золотые края плаща, внизу две ноги в золотых сапогах.',
        'The head in a gold mask is on top, golden shoulder pieces are at the neck, golden cape edges run along the body, and two legs in gold boots are at the bottom.',
      ),
    },
  ];
}

export const violetComet: ModelDef = {
  id: 'origami.model.violet-comet',
  title: bi('Фиолетовая Комета', 'Violet Comet'),
  blurb: bi(
    'Супергерой во весь рост: фиолетовый костюм, золотая маска, золотые наплечники, края плаща за спиной и ноги в золотых сапогах.',
    'A full-length superhero: a violet suit, a gold mask, gold shoulder pieces, the edges of a cape behind and legs in gold boots.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Схему придумали для курса и проверили складыванием на движке: каждый шаг ложится плоско, а итоговый силуэт сверен с картинкой. Фигура держится на двух гармошках, суженных уголками под 45 градусов: поперечная даёт шею, продольная даёт вырез между ногами. Передние уголки у шеи открывают золото и становятся наплечниками, верхний и нижний края, сложенные полосами, дают маску и сапоги, а боковые края туловища, сложенные вперёд по косой, показывают золотые края плаща, который шире внизу. Рук у фигуры нет: героя узнают по плащу, маске и сапогам. Сверку с базой Гилада Аарони (giladorigami.com) на совпадение проводит рецензент прав перед выпуском.',
    'The diagram was designed for the course and checked by folding it on the engine: every step lies flat, and the final silhouette was compared with the picture. The figure rests on two pleats narrowed with corners at 45 degrees: the one across gives the neck, and the one along gives the gap between the legs. The front corners at the neck show the gold and become shoulder pieces, the top and bottom edges folded as bands give the mask and the boots, and the sides of the body folded forwards at a slant show the golden edges of a cape that is wider at the bottom. The figure has no arms: the hero is recognised by the cape, the mask and the boots. The rights reviewer compares the design with the Gilad Aharoni database (giladorigami.com) before release.',
  ),
  catalog: {
    hidden: true,
    category: 'characters',
    tags: ['superhero', 'cape', 'mask', 'colour-change', 'gallery:violet-comet'],
    occasions: ['children', 'party'],
    sheets: 1,
    bases: [],
    techniques: ['origami.valley', 'origami.mountain', 'origami.pleat', 'origami.swivel', 'origami.colour-change'],
  },
  paper: { shape: 'square', sizeCm: [15, 20], front: 'paper.purple', back: 'paper.gold', kinds: ['kami'], start: 'colour-up' },
  difficulty: 3,
  minutes: 15,
  steps: heroSteps({ cape: 0.1, head: 0.17 }, false),
  final: { view: { yaw: 0, pitch: 15 } },
  expect: { flat: { silhouette: /* sil:origami.model.violet-comet */ [[0.39, 0.06], [0.5, 0.06], [0.6, 0.485], [0.6, 0.49], [0.55, 0.54], [0.6, 0.59], [0.6, 0.595], [0.43, 0.71], [0.17, 0.71], [0, 0.595], [0, 0.59], [0.05, 0.54], [0, 0.49], [0, 0.485], [0.1, 0.06], [0.21, 0.06], [0.3, 0.15]], tol: 0.01 } },
  alternatives: [
    {
      id: 'origami.model.violet-comet.v2',
      title: bi('Фиолетовая Комета в широком плаще', 'Violet Comet in a wide cape'),
      difficulty: 3,
      minutes: 15,
      note: bi(
        'Тот же герой, но края плаща шире, а голова круглее: туловище сильнее сужается к ногам, и плащ занимает больше места.',
        'The same hero, but the cape edges are wider and the head is rounder: the body narrows more towards the legs, and the cape takes up more room.',
      ),
      steps: heroSteps({ cape: 0.14, head: 0.13 }, true),
      final: { view: { yaw: 0, pitch: 15 } },
      expect: { flat: { silhouette: /* sil:origami.model.violet-comet.v2 */ [[0.39, 0.06], [0.46, 0.06], [0.6, 0.485], [0.6, 0.49], [0.55, 0.54], [0.6, 0.59], [0.6, 0.595], [0.47, 0.71], [0.13, 0.71], [0, 0.595], [0, 0.59], [0.05, 0.54], [0, 0.49], [0, 0.485], [0.14, 0.06], [0.21, 0.06], [0.3, 0.15]], tol: 0.01 } },
    },
  ],
};

/** Gallery card: read by blocks/origami/gallery.ts. */
export const violetCometGallery = {
  slug: 'violet-comet',
  name: bi('Фиолетовая Комета', 'Violet Comet'),
  archetype: bi('супергерой в плаще', 'a caped superhero'),
  recognisedBy: bi(
    'Героя узнают по золотым краям плаща за спиной, золотой маске и золотым сапогам на фиолетовом костюме.',
    'The hero is recognised by the golden edges of the cape behind the body and by the gold mask and gold boots on the violet suit.',
  ),
  rightsCheck: bi(
    'Плащ и маска — общие черты жанра; у Кометы фиолетово-золотой костюм без букв, летучих мышей и красно-сине-жёлтой гаммы, а имя придумано для курса.',
    'A cape and a mask are common features of the genre; the Comet wears a violet and gold suit with no letters, bats or red-blue-yellow scheme, and the name was invented for the course.',
  ),
  models: ['origami.model.violet-comet', 'origami.model.violet-comet.v2'],
};
