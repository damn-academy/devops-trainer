import { bi } from '../../../../core/i18n';
import type { ModelDef, Shaping } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O2 } from '../../../../engine/fold/axioms';
import { P } from '../../../../engine/fold/refs';

// A gift bag with a square bottom from an A4 sheet ([0, 1] × [0, 1/√2],
// landscape). The top edge turns in first as a rim, so it ends inside the bag;
// both short edges fold to the centre and are joined there into a flat tube,
// whose circumference (the sheet's length, 1) gives a bag 1/4 wide and 1/4
// deep. A cross crease a quarter of the tube's width from the bottom marks the
// bottom strip, two lengthwise creases mark the side gussets, and two corner
// creases mark the triangles a paper-bag bottom tucks in. Around the bag the
// sheet runs u = 0 … 1 from the seam: front u ∈ [7/8, 1] ∪ [0, 1/8], one side
// [1/8, 3/8] with the sheet's fold at 1/4, the back [3/8, 5/8], the other side
// [5/8, 7/8] with its fold at 3/4.

const H = 1 / Math.SQRT2;
/** The rim line: the top eighth of the sheet's height turns in. */
const RIM = H - H / 8;
/** The bottom crease: the bottom strip is half the bottom's side (1/8), so the front and back strips meet in the middle. */
const BOT = 1 / 8;
const LEAN = 3;
const SMALL = 180 - LEAN;
const DIAG = -(180 - LEAN);

const seg = (u0: number, v0: number, u1: number, v1: number, angle: number): Shaping => ({ kind: 'fold', crease: { from: P.paper(u0, v0), to: P.paper(u1, v1) }, angle });

/**
 * The bag raised from the flat tube. Seen from the start side, which faced up at step 0 and
 * ends inside the bag, the wall corners and the bottom edge are valleys.
 */
const BAG_RAISED: Shaping[] = [
  // The four wall corners stand at right angles; the sheet's own folds in the middle of the sides open flat.
  ...[1 / 8, 3 / 8, 5 / 8, 7 / 8].map((u) => seg(u, BOT, u, RIM, 90)),
  ...[1 / 4, 3 / 4].map((u) => seg(u, 0, u, RIM, 0)),
  // The rim lies inside the walls, with its own corners.
  ...[1 / 8, 3 / 8, 5 / 8, 7 / 8].map((u) => seg(u, RIM, u, H, -90)),
  ...[1 / 4, 3 / 4].map((u) => seg(u, RIM, u, H, 0)),
  seg(0, RIM, 1, RIM, 180 - LEAN),
  // The bottom: the front and back strips fold flat under the bag and meet in the middle;
  // each side strip tucks in as a triangle above them, and the small triangles beside it fold
  // flat between the triangle and the strips.
  seg(0, BOT, 1 / 8, BOT, 90),
  seg(7 / 8, BOT, 1, BOT, 90),
  seg(3 / 8, BOT, 5 / 8, BOT, 90),
  seg(1 / 8, BOT, 3 / 8, BOT, 90 - LEAN),
  seg(5 / 8, BOT, 7 / 8, BOT, 90 - LEAN),
  ...[1 / 8, 3 / 8, 5 / 8, 7 / 8].map((u) => seg(u, 0, u, BOT, SMALL)),
  seg(1 / 8, BOT, 1 / 4, 0, DIAG),
  seg(3 / 8, BOT, 1 / 4, 0, DIAG),
  seg(5 / 8, BOT, 3 / 4, 0, DIAG),
  seg(7 / 8, BOT, 3 / 4, 0, DIAG),
  // The bag stands on its bottom.
  { kind: 'stand', at: P.paper(0.5, BOT / 2) },
];

export const giftBag: ModelDef = {
  id: 'origami.model.gift-bag',
  title: bi('Подарочный пакет', 'Gift bag'),
  blurb: bi(
    'Пакет с квадратным дном и складками по бокам, как у магазинного, из одного листа A4: в него помещается небольшой подарок или открытка.',
    'A bag with a square bottom and side gussets like a shop bag, from one A4 sheet: it holds a small gift or a card.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: [],
  },
  designNote: bi(
    'Размеры пакета выведены из листа: стороны листа складываются к середине, поэтому окружность трубки равна длине листа, а боковые складки глубиной в восьмую часть длины делают дно квадратным, 7,5 на 7,5\u00a0см. Полоса дна высотой в половину стороны дна даёт обычное дно бумажного пакета: полосы боковых стенок заправляются внутрь треугольниками с вершиной в центре дна, а передняя и задняя полосы ложатся на них и сходятся посередине, где их закрепляют клеем. Кромку загибают до того, как сложить трубку, и поэтому она по всему краю оказывается внутри. Шов посередине пакета соединяют полоской клея или скотча: без этого трубка расходится. Поиск по сети показал, что такое устройство пакета с клеевым швом и квадратным дном общеизвестно и описано во многих инструкциях; наш вариант рассчитан для листа A4.',
    'The bag’s dimensions follow from the sheet: the sides of the sheet fold to the middle, so the tube’s circumference equals the sheet’s length, and side gussets one eighth of the length deep make the bottom square, 7.5 by 7.5\u00a0cm. A bottom strip half as high as the bottom is wide gives the usual paper-bag bottom: the strips of the side walls tuck in as triangles with their tips at the centre of the bottom, and the front and back strips lie over them and meet in the middle, where they are glued. The rim is turned in before the tube is folded, so it ends up inside all the way round. The seam down the middle of the bag is joined with a strip of glue or tape: without it the tube comes apart. A web search showed that this bag construction, with a glued seam and a square bottom, is well known and described in many tutorials; our version is worked out for an A4 sheet.',
  ),
  catalog: { category: 'boxes', tags: ['bag', 'gift', 'wrap'], occasions: ['gift-wrap', 'birthday', 'new-year'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.mountain', 'origami.precrease'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.kraft', back: 'paper.kraft', kinds: ['kraft', 'printer'] },
  difficulty: 3,
  minutes: 15,
  steps: [
    {
      do: [foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('tl'), name: 'v' })],
      say: bi(
        'Положите лист горизонтально. Сложите его пополам, совместив левый край с правым, и разверните: вертикальная линия сгиба отметит середину листа.',
        'Lay the sheet landscape. Fold it in half, bringing the left edge onto the right edge, and unfold: the vertical crease marks the middle.',
      ),
      check: bi('Вертикальная линия сгиба делит лист на две равные половины.', 'The vertical crease divides the sheet into two equal halves.'),
    },
    {
      do: [valley({ line: O1(P.paper(0, RIM), P.paper(1, RIM)), moving: P.mid('top'), name: 'rim' })],
      say: bi(
        'Загните верхний край листа поверх листа на восьмую часть высоты листа и хорошо прогладьте. Эта двойная кромка окажется внутри пакета и сделает его край прочным.',
        'Fold the top edge of the sheet over the top by an eighth of the sheet’s height and crease it well. This double rim will end up inside the bag and make its edge strong.',
      ),
      check: bi('Вдоль верхнего края лежит ровная загнутая полоса.', 'A straight folded strip runs along the top edge.'),
    },
    {
      do: [
        valley({ line: O2(P.mid('right'), P.center()), moving: P.mid('right'), name: 'side-r' }),
        valley({ line: O2(P.mid('left'), P.center()), moving: P.mid('left'), name: 'side-l' }),
      ],
      say: bi(
        'Загните правый край к средней линии сгиба, затем левый край туда же, вместе с кромкой. Края встречаются встык: соедините их по всей высоте полоской клея-карандаша или скотча. Получилась плоская трубка.',
        'Fold the right edge to the centre crease, then the left edge to the same place, rim and all. The edges meet end to end: join them along the whole height with a strip of glue stick or tape. You now have a flat tube.',
      ),
      check: bi('Края листа сходятся на средней линии сгиба, и трубка вдвое уже листа.', 'The edges of the sheet meet on the centre crease, and the tube is half as wide as the sheet.'),
      mistakes: [
        {
          do: [valley({ line: O2(P.mid('right'), P.frac('bottom', 3, 8)), moving: P.mid('right') })],
          why: bi(
            'Правый край завели далеко за середину. Трубка выйдет кривой и узкой, а боковые складки не совпадут с краями: разверните край и остановите его на средней линии сгиба.',
            'The right edge went far past the middle. The tube comes out crooked and narrow, and the side gussets will not match the edges: unfold the edge and stop it at the centre crease.',
          ),
        },
      ],
    },
    {
      do: [foldUnfold({ line: O1(P.now(0.25, BOT), P.now(0.75, BOT)), moving: P.mid('bottom'), layers: 'all', name: 'bottom' })],
      say: bi(
        'Поднимите нижний край трубки вверх на четверть её ширины, хорошо прогладьте через все слои и разверните. Эта полоса станет дном.',
        'Fold the bottom edge of the tube up by a quarter of its width, crease well through all the layers and unfold. This strip will become the bottom.',
      ),
      check: bi('Поперёк трубки внизу проходит линия сгиба, и полоса под ней вчетверо уже трубки.', 'A crease runs across the bottom of the tube, and the strip below it is a quarter as tall as the tube is wide.'),
    },
    {
      do: [
        foldUnfold({ line: O2(P.frac('bottom', 1, 4), P.mid('bottom')), moving: P.frac('bottom', 1, 4), layers: 'all', name: 'gusset-l' }),
        foldUnfold({ line: O2(P.frac('bottom', 3, 4), P.mid('bottom')), moving: P.frac('bottom', 3, 4), layers: 'all', name: 'gusset-r' }),
      ],
      say: bi(
        'Сложите левый сгиб трубки к шву посередине и разверните, затем так же правый сгиб. Эти линии сгиба станут рёбрами пакета, а сгибы трубки окажутся посередине его боковых стенок.',
        'Fold the left edge of the tube to the seam in the middle and unfold, then do the same with the right edge. These creases become the corners of the bag, and the edges of the tube end up in the middle of its side walls.',
      ),
      check: bi('Каждая половина трубки разделена продольной линией сгиба пополам.', 'Each half of the tube is divided in two by a lengthwise crease.'),
    },
    {
      do: [
        foldUnfold({ line: O1(P.now(0.25, 0), P.now(0.375, BOT)), moving: P.now(0.37, 0.02), layers: 'all', from: P.now(0.25, 0), to: P.now(0.375, BOT), name: 'tuck-l' }),
        foldUnfold({ line: O1(P.now(0.75, 0), P.now(0.625, BOT)), moving: P.now(0.63, 0.02), layers: 'all', from: P.now(0.75, 0), to: P.now(0.625, BOT), name: 'tuck-r' }),
      ],
      say: bi(
        'Наметьте уголки дна: сложите полосу дна по линии от нижнего угла трубки к точке, где линия сгиба дна пересекает ближнюю продольную линию сгиба, прогладьте через все слои и разверните; то же сделайте с другим углом. Теперь раскройте пакет, вдавив его сгибы внутрь, чтобы получились четыре стенки. Заправьте внутрь полосы боковых стенок: каждая ложится треугольником с вершиной в середине дна, а маленькие треугольники по бокам от него ложатся на переднюю и заднюю полосы. Прижмите переднюю и заднюю полосы ко дну поверх треугольников, они встретятся посередине, и закрепите их клеем.',
        'Mark the corners of the bottom: fold the bottom strip along the line from the bottom corner of the tube to the point where the bottom crease meets the nearer lengthwise crease, crease through all the layers and unfold; do the same at the other corner. Now open the bag out, pushing its edges inwards so that it has four walls. Tuck in the strips of the side walls: each lies as a triangle with its tip at the middle of the bottom, and the small triangles beside it fold flat onto the front and back strips. Press the front and back strips onto the bottom over the triangles, where they meet in the middle, and glue them.',
      ),
      check: bi(
        'Пакет стоит на квадратном дне, его стенки ровные, а кромка лежит внутри по всему краю.',
        'The bag stands on its square bottom, its walls are flat, and the rim lies inside all the way round.',
      ),
    },
  ],
  final: {
    shaping: BAG_RAISED,
    view: { yaw: 30, pitch: 20 },
  },
  expect: {
    // The raised bag: walls 0.6187 − 1/8 = 0.494 high on a square bottom 1/4 on a side (a tall
    // box, so the principal extents run along its sides).
    pose: { bbox: [0.494, 0.25, 0.25], tol: 0.03 },
    // Hand check: the sides fold to the centre x = 1/2, leaving a tube [1/4, 3/4]
    // wide; the rim turns the top eighth of the height 1/√2 in, leaving 0.6187.
    flat: { silhouette: [[0.2500, 0], [0.2500, 0.6187], [0.7500, 0.6187], [0.7500, 0]], tol: 0.01 },
  },
};
