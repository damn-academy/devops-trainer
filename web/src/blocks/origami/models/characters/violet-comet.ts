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
        'Положите квадрат фиолетовой стороной вверх. Выше середины сложите поперёк листа складку-молнию: согните верхнюю часть вниз, а потом снова вверх, так чтобы ступенька между двумя сгибами была шириной в восьмую часть стороны. Пока складка не прижата, сузьте её с обоих краёв: на каждом краю загните уголки складки под углом 45 градусов так, чтобы сгибы начинались почти от её внутреннего края. Передние уголки ложатся на лицевую сторону и открывают золотую изнанку, задние уголки уходят назад, а средний слой складки поворачивается между ними. Теперь прижмите всю складку. Контур сузится, и получится шея, ниже которой лежит туловище, а выше голова.',
        'Lay the square violet side up. Above the middle, fold a pleat across the sheet: fold the upper part down and then back up, so that the step between the two folds is an eighth of a side wide. Before you press the pleat flat, narrow it at both edges: at each edge, fold the corners of the pleat in at 45 degrees, with the folds starting almost at its inner edge. The front corners lie on the front and show the gold, the back corners go behind, and the middle layer of the pleat swivels between them. Now press the whole pleat flat. The outline pinches in to form the neck, with the body below it and the head above.',
      ),
      check: bi(
        'У шеи контур сужается с обеих сторон, и у краёв видны золотые треугольники, похожие на наплечники.',
        'The outline pinches in on both sides at the neck, and golden triangles that look like shoulder pieces show at the edges.',
      ),
    },
    {
      do: [valley({ line: L.now([0, TOP], [1, TOP]), moving: P.now(0.5, HEIGHT - 0.005), layers: 'all' })],
      say: bi(
        'Согните верхний край листа вниз узкой полосой. Золотая полоса, которая появится на голове, станет маской героя.',
        'Fold the top edge of the sheet down as a narrow band. The golden band on the head becomes the hero’s mask.',
      ),
      check: bi('Наверху головы лежит золотая полоса во всю её ширину.', 'A golden band the full width of the head lies at the top.'),
    },
    {
      do: [valley({ line: L.now([0, BOOTS], [1, BOOTS]), moving: P.now(0.5, 0.005), layers: 'all' })],
      say: bi(
        'Согните нижний край листа вверх такой же узкой полосой. Внизу появится золотая полоса, и она станет сапогами.',
        'Fold the bottom edge up as an equally narrow band. A golden band appears at the bottom, and it becomes the boots.',
      ),
      check: bi('Внизу лежит золотая полоса во всю ширину фигуры.', 'A golden band the full width of the figure lies at the bottom.'),
    },
    {
      do: [collapse({ creases: legCreases(), fixed: P.now(0.05, 0.3) })],
      say: bi(
        'Посередине фигуры сложите сверху вниз через все слои вторую складку-молнию шириной в пятую часть стороны. Так же, как у шеи, сузьте её у нижнего края, загнув уголки под углом 45 градусов. Между уголками внизу откроется вырез, и фигура встанет на две ноги в золотых сапогах.',
        'In the middle of the figure, fold a second pleat a fifth of a side wide from top to bottom through all the layers. As at the neck, narrow it at the bottom edge by folding the corners in at 45 degrees. A gap opens between the corners at the bottom, and the figure stands on two legs in gold boots.',
      ),
      check: bi(
        'Внизу между ногами открылся треугольный вырез, а по середине фигуры сверху вниз идёт складка-молния.',
        'A triangular gap has opened between the legs at the bottom, and a pleat runs down the middle of the figure.',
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
      check: bi('Слева вдоль туловища лежит золотой клин, который расширяется книзу.', 'A golden wedge, wide at the bottom, lies along the left of the body.'),
    },
    {
      do: [valley({ line: L.now([WIDTH, SHOULDER - 0.005], [WIDTH - s.cape, BOOTS]), moving: P.now(WIDTH - 0.002, 0.3), layers: 'all' })],
      say: bi(
        'Так же сложите вперёд правый край туловища. Теперь туловище сужается книзу, а плащ виден с обеих сторон.',
        'Fold the right side in the same way. The body narrows towards the bottom, and the cape shows on both sides.',
      ),
      check: bi('Золотые края плаща слева и справа одинаковы по ширине.', 'The golden edges of the cape are the same on the left and on the right.'),
    },
    {
      do: [mountain({ line: L.now([0, HEAD_CORNER + 0.005], [s.head, TOP]), moving: P.now(0.002, TOP - 0.01), layers: 'all' })],
      say: bi(
        'Отогните назад левый верхний угол головы по косой линии от угла головы у шеи к верхнему краю.',
        'Fold the upper left corner of the head behind along a slanted line from the corner of the head at the neck to the top edge.',
      ),
      check: bi('Левая сторона головы теперь скошена кверху.', 'The head slopes inwards on the left towards the top.'),
    },
    {
      do: [mountain({ line: L.now([WIDTH, HEAD_CORNER + 0.005], [WIDTH - s.head, TOP]), moving: P.now(WIDTH - 0.002, TOP - 0.01), layers: 'all' })],
      say: bi(
        'Так же отогните назад правый верхний угол. Герой в золотой маске, с плащом за спиной и в золотых сапогах готов.',
        'Fold the upper right corner behind in the same way. The hero in a gold mask, with a cape behind and gold boots, is finished.',
      ),
      check: bi(
        'Сверху видна голова в золотой маске, у шеи лежат золотые наплечники, вдоль туловища идут золотые края плаща, а внизу стоят две ноги в золотых сапогах.',
        'The head in a gold mask is on top, golden shoulder pieces are at the neck, golden cape edges run along the body, and two legs in gold boots are at the bottom.',
      ),
    },
  ];
}

export const violetComet: ModelDef = {
  id: 'origami.model.violet-comet',
  title: bi('Фиолетовая Комета', 'Violet Comet'),
  blurb: bi(
    'Супергерой стоит во весь рост: на нём фиолетовый костюм, золотая маска и золотые наплечники, за спиной видны края плаща, а на ногах золотые сапоги.',
    'A full-length superhero: a violet suit, a gold mask, gold shoulder pieces, the edges of a cape behind and legs in gold boots.',
  ),
  origin: {
    kind: 'course',
    note: bi('Персонаж и схема придуманы для курса damn.academy.', 'The character and the diagram were designed for the damn.academy course.'),
    sources: [],
  },
  designNote: bi(
    'Фигура построена на двух складках-молниях, суженных уголками под углом 45 градусов. Поперечная складка даёт шею, а продольная складка даёт вырез между ногами. Передние уголки у шеи открывают золото и становятся наплечниками, верхний и нижний края, сложенные полосами, дают маску и сапоги, а боковые края туловища, сложенные вперёд по косой, показывают золотые края плаща, который шире внизу. Рук у фигуры нет, и героя узнают по плащу, маске и сапогам. Модели других авторов на ту же тему можно найти в базе Гилада Аарони (giladorigami.com).',
    'The figure rests on two pleats narrowed with corners at 45 degrees: the one across gives the neck, and the one along gives the gap between the legs. The front corners at the neck show the gold and become shoulder pieces, the top and bottom edges folded as bands give the mask and the boots, and the sides of the body folded forwards at a slant show the golden edges of a cape that is wider at the bottom. The figure has no arms, so the hero is recognised by the cape, the mask and the boots. Models of the same subject by other designers are listed in Gilad Aharoni’s origami database (giladorigami.com).',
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
        'Тот же герой, но края плаща у него шире, а голова круглее. Туловище сильнее сужается к ногам, поэтому плащ занимает больше места.',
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
    'Плащ и маска принадлежат к общим чертам жанра, а у Кометы фиолетово-золотой костюм без букв, летучих мышей и красно-сине-жёлтой гаммы, а имя придумано для курса.',
    'A cape and a mask are common features of the genre; the Comet wears a violet and gold suit with no letters, bats or red-blue-yellow scheme, and the name was invented for the course.',
  ),
  models: ['origami.model.violet-comet', 'origami.model.violet-comet.v2'],
};
