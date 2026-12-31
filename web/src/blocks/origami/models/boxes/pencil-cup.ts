import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A desk organiser from an A4 sheet ([0, √2] × [0, 1], landscape): the sheet
// is folded in half lengthwise, the folded edge is turned down as a rim, and
// three cross creases split the strip into quarters. Three quarters become
// the walls of a triangular tube; the fourth slides into the pocket between
// the two layers of the first quarter and locks the tube without glue. Pens
// stand on the desk inside the tube.

// The sheet is [0, 1] × [0, 1/√2]. Halved at y = 1/(2√2) and with the rim folded at 3/8
// of the half height, a vertical line crosses four bands of paper: upright, reversed by the
// rim, upright again (reversed twice) and reversed by the halving.
const H = Math.SQRT1_2;
const RIM = (3 / 8) * H;
const BANDS: [number, number, number][] = [[0, RIM, 1], [RIM, H / 2, -1], [H / 2, H - RIM, 1], [H - RIM, H, -1]];

export const pencilCup: ModelDef = {
  id: 'origami.model.pencil-cup',
  title: bi('Стаканчик-органайзер', 'Pencil cup'),
  blurb: bi(
    'Треугольный стаканчик для ручек и карандашей из листа A4, который держится без клея: конец полосы вставляется в карман её начала.',
    'A triangular holder for pens and pencils from an A4 sheet that holds together without glue: the end of the strip slides into a pocket at its start.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: [],
  },
  designNote: bi(
    'Треугольник выбран потому, что это единственный многоугольник, который не перекашивается без дна: три стенки по 7,5\u00a0см держат форму сами. Полоса сложена вдвое, поэтому на каждом её конце есть карман между слоями, и четвёртая четверть уходит в этот карман целиком. Загнутый край сверху делает кромку жёсткой и прячет срез бумаги. Поиск по сети показал стаканчики из треугольных призм, склеенных из нескольких листов, но стаканчика из одной полосы с концом, вставленным в карман, среди найденных нет.',
    'A triangle was chosen because it is the only polygon that does not skew without a bottom: three walls of 7.5\u00a0cm keep their shape by themselves. The strip is doubled, so each end has a pocket between the layers, and the fourth quarter goes into that pocket entirely. The edge turned down at the top makes the rim stiff and hides the cut edge of the paper. A web search showed cups made of triangular prisms glued from several sheets, but none from a single strip with its end slipped into a pocket.',
  ),
  catalog: { category: 'boxes', tags: ['useful', 'desk', 'organiser'], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.precrease', 'origami.lock'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.green', back: 'paper.white', kinds: ['printer', 'card'], start: 'colour-up' },
  difficulty: 2,
  minutes: 8,
  steps: [
    {
      do: [valley({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), layers: 'all' })],
      say: bi(
        'Положите лист горизонтально цветной стороной вверх и сложите пополам вдоль, опустив верхний край на нижний.',
        'Lay the sheet landscape, coloured side up, and fold it in half lengthwise, bringing the top edge down to the bottom edge.',
      ),
      check: bi('Перед вами полоса в половину высоты листа, сгиб наверху.', 'You see a strip half the sheet’s height with the fold at the top.'),
    },
    {
      do: [valley({ line: O1(P.frac('left', 3, 8), P.frac('right', 3, 8)), moving: P.now(0.495, 0.3182), layers: 'all', name: 'rim' })],
      say: bi(
        'Отогните верхний сгиб вниз на четверть высоты полосы через все слои. Это кромка стаканчика: она делает верх жёстким.',
        'Fold the top fold down by a quarter of the strip’s height through all the layers. This is the rim of the cup, and it makes the top stiff.',
      ),
      check: bi('Вдоль верха полосы идёт ровная загнутая кромка одинаковой ширины.', 'A straight folded rim of even width runs along the top of the strip.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('left', 3, 8), P.frac('right', 7, 16)), moving: P.now(0.495, 0.3323), layers: 'all' })],
          why: bi(
            'Кромку загнули с перекосом, и с одного конца она шире, чем с другого. Стаканчик будет стоять криво: разверните и проведите сгиб параллельно краю.',
            'The rim was folded askew and is wider at one end than at the other. The cup will stand crooked: unfold and run the fold parallel to the edge.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O4(P.frac('bottom', 1, 4), L.edge('bottom')), moving: P.corner('bl'), layers: 'all', name: 'w1' }),
        foldUnfold({ line: O4(P.frac('bottom', 1, 2), L.edge('bottom')), moving: P.corner('bl'), layers: 'all', name: 'w2' }),
        foldUnfold({ line: O4(P.frac('bottom', 3, 4), L.edge('bottom')), moving: P.corner('br'), layers: 'all', name: 'w3' }),
      ],
      say: bi(
        'Сложите полосу пополам концом к концу и разверните, затем сложите каждый конец к средней складке и тоже разверните. Три поперечные складки делят полосу на четыре равные части. Сверните полосу в треугольную трубку по этим складкам и вставьте последнюю часть в карман между слоями первой до упора.',
        'Fold the strip in half end to end and unfold, then fold each end to the middle crease and unfold as well. Three cross creases divide the strip into four equal parts. Roll the strip into a triangular tube along these creases and push the last part all the way into the pocket between the layers of the first part.',
      ),
      check: bi(
        'Поперечные складки делят полосу на четыре равные части, а в собранном виде трубка стоит на столе равносторонним треугольником.',
        'The cross creases divide the strip into four equal parts, and when assembled the tube stands on the table as an equilateral triangle.',
      ),
    },
  ],
  final: {
    // The three cross creases fold the strip into a triangular tube; the fourth quarter
    // lies outside the first. The strip is two layers with a rim, so each crease is named
    // band by band, and in the bands that lie reversed the same turn has the other sign.
    // The tube stands on the raw edges of the sheet, so the rim is at the top.
    shaping: [
      ...[0.25, 0.5, 0.75].flatMap((x, i) =>
        BANDS.map(([y0, y1, sign]): Shaping => ({ kind: 'fold', crease: { from: P.paper(x, y0), to: P.paper(x, y1) }, angle: sign * [-118, -118, -128][i] })),
      ),
      { kind: 'stand', on: [P.paper(0.125, 0), P.paper(0.375, 0), P.paper(0.625, 0)] },
    ],
    view: { yaw: 90, pitch: 25 },
  },
  expect: {
    // Hand check: the lengthwise half leaves [0, √2] × [0, 0.5]; the rim folds
    // the top quarter of it (0.125) down, leaving the outline [0, √2] × [0, 0.375].
    flat: { silhouette: [[0, 0.2652], [1, 0.2652], [1, 0], [0, 0]], tol: 0.01 },
  },
};
