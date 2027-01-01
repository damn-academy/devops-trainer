import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, tag, valley } from '../../../../engine/fold/ops';
import { O1 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A four-flap pinwheel tato. Each fold line runs from a corner of the square
// to the midpoint of the side opposite the next corner: bl → top middle,
// br → left middle, tr → bottom middle, tl → right middle. The four lines
// cut out the classic inner square of area 1/5 with corners (0.2, 0.4),
// (0.6, 0.2), (0.8, 0.6), (0.4, 0.8), and the free corner of every flap lands
// on one of these corners: (0, 1) reflected in y = 2x is (0.8, 0.6). The
// flaps overlap like a pinwheel, and the last one slides under the first.

const f1 = () => L.through(P.corner('bl'), P.mid('top'));
const f2 = () => L.through(P.corner('br'), P.mid('left'));
const f3 = () => L.through(P.corner('tr'), P.mid('bottom'));
const f4 = () => L.through(P.corner('tl'), P.mid('right'));
// The same four lines in the folded frame. The middle square never moves, so
// each line stays where it was on the flat sheet even after the corners and
// midpoints that defined it have been folded away.
const g1 = () => L.now([0, 0], [0.5, 1]);
const g2 = () => L.now([1, 0], [0, 0.5]);
const g3 = () => L.now([1, 1], [0.5, 0]);
const g4 = () => L.now([0, 1], [1, 0.5]);

export const tato: ModelDef = {
  id: 'origami.model.tato',
  title: bi('Тато', 'Tato'),
  blurb: bi(
    'Японский плоский кошелёк-вертушка из одного квадрата: четыре клапана заходят друг за друга по кругу и держат внутри нитки, монеты или записку.',
    'A flat Japanese pinwheel purse from one square: four flaps overlap one another in a ring and hold thread, coins or a note inside.',
  ),
  origin: {
    kind: 'course',
    note: bi('Тато из квадрата придумано для курса в традиции японских тато, плоских кошельков с замком из клапанов по кругу.', 'The square tato was designed for the course in the tradition of Japanese tato, flat purses closed by a ring of flaps.'),
    sources: ['tato-wiki', 'gilad-tato'],
  },
  designNote: bi(
    'Модель продолжает традицию японских тато. Традиционные тато складывают по-разному, и открытого источника с точной последовательностью мы не нашли, поэтому разметка своя: каждая линия сгиба идёт из угла квадрата в середину стороны. Четыре такие линии вырезают в середине квадрат площадью в пятую часть листа, а свободный угол каждого клапана ложится точно в вершину этого квадрата, так что внутри не остаётся ни щелей, ни торчащих концов. На этой модели удобно показать, как из одних середин сторон получается квадрат площадью 1/5. Замок традиционный: последний клапан заводится под первый.',
    'The model follows the tradition of Japanese tato. Traditional tato are folded in many ways, and we found no open source with an exact sequence, so the layout is our own: every fold line runs from a corner of the square to the middle of a side. Four such lines cut out a central square a fifth of the sheet in area, and the free corner of every flap lands exactly on a corner of that square, so no gaps or loose ends remain. The model is a neat way to show how the midpoints alone produce a square of area 1/5. The lock is traditional: the last flap goes under the first.',
  ),
  catalog: { category: 'boxes', tags: ['tato', 'purse', 'pinwheel', 'wrapper'], occasions: ['gift-wrap', 'new-year', 'birthday'], sheets: 1, bases: [], techniques: ['origami.reference-point', 'origami.tato', 'origami.lock'] },
  paper: { shape: 'square', sizeCm: [15, 30], front: 'paper.crimson', back: 'paper.white', kinds: ['kami', 'washi'] },
  difficulty: 3,
  minutes: 10,
  steps: [
    {
      do: [
        foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), layers: 'all', from: P.mid('bottom'), to: P.paper(0.5, 0.05) }),
        foldUnfold({ line: O1(P.mid('bottom'), P.mid('top')), moving: P.corner('bl'), layers: 'all', from: P.paper(0.5, 0.95), to: P.mid('top') }),
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('bl'), layers: 'all', from: P.mid('left'), to: P.paper(0.05, 0.5) }),
        foldUnfold({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('bl'), layers: 'all', from: P.paper(0.95, 0.5), to: P.mid('right') }),
      ],
      say: bi(
        'Положите квадрат белой стороной вверх. Сложите его пополам, прижмите сгиб только у краёв и разверните, затем так же в другую сторону. Короткие отметки на краях показывают середины всех четырёх сторон.',
        'Lay the square white side up. Fold it in half, pinch the fold only at the edges and unfold, then do the same the other way. The short pinch marks at the edges show the middles of all four sides.',
      ),
      check: bi('На каждой стороне квадрата есть отметка посередине.', 'Each side of the square has a mark at its middle.'),
    },
    {
      do: [
        foldUnfold({ line: f1(), moving: P.now(0.05, 0.9), layers: 'all', name: 'p1' }),
        foldUnfold({ line: f2(), moving: P.now(0.1, 0.05), layers: 'all', name: 'p2' }),
        foldUnfold({ line: f3(), moving: P.now(0.95, 0.1), layers: 'all', name: 'p3' }),
        foldUnfold({ line: f4(), moving: P.now(0.9, 0.97), layers: 'all', name: 'p4' }),
      ],
      say: bi(
        'Наметьте четыре линии вертушки. Сложите лист по линии от левого нижнего угла к отметке на середине верхней стороны, прогладьте и разверните. Так же наметьте линии от правого нижнего угла к середине левой стороны, от правого верхнего угла к середине нижней и от левого верхнего угла к середине правой. Пока лист развёрнут, все отметки видны, а после первых сгибов часть из них уйдёт под клапаны.',
        'Mark the four pinwheel lines. Fold the sheet along the line from the bottom left corner to the mark in the middle of the top side, crease and unfold. Mark the lines from the bottom right corner to the middle of the left side, from the top right corner to the middle of the bottom side and from the top left corner to the middle of the right side in the same way. While the sheet is open all the marks are visible; after the first folds some of them disappear under the flaps.',
      ),
      check: bi('Четыре линии сгиба очерчивают в середине наклонный квадрат.', 'Four creases outline a tilted square in the middle.'),
      mistakes: [
        {
          do: [valley({ line: L.diag('a'), moving: P.now(0.05, 0.9), layers: 'all' })],
          why: bi(
            'Линия сгиба прошла по диагонали, из угла в угол. Клапаны вертушки тогда сойдутся в одной точке и не перекроют друг друга: ведите линию сгиба от угла к середине стороны.',
            'The crease runs along the diagonal, from corner to corner. The pinwheel flaps would then meet at one point and not overlap: run the crease from the corner to the middle of a side.',
          ),
        },
      ],
    },
    {
      do: [valley({ line: g1(), moving: P.now(0.05, 0.9), layers: 'all', name: 't1' })],
      say: bi(
        'Сложите левую часть листа вправо по первому намеченному сгибу, от левого нижнего угла к середине верхней стороны. Левый верхний угол ляжет точно в вершину квадрата, очерченного линиями сгиба.',
        'Fold the left part of the sheet to the right along the first marked crease, from the bottom left corner to the middle of the top side. The top left corner lands exactly on a corner of the square outlined by the creases.',
      ),
      check: bi('Сгиб соединяет угол с серединой противоположной стороны, а сложенный клапан похож на треугольник.', 'The fold joins the corner to the middle of the opposite side, and the folded flap looks like a triangle.'),
    },
    {
      do: [valley({ line: g2(), moving: P.now(0.1, 0.05), layers: 'all', name: 't2' })],
      say: bi(
        'Повторите то же у следующего угла: сложите нижнюю часть вверх по сгибу, который идёт от правого нижнего угла. Новый клапан ляжет поверх края первого.',
        'Repeat at the next corner: fold the bottom part up along the crease that starts at the bottom right corner. The new flap lies over the edge of the first.',
      ),
      check: bi('Два клапана лежат друг на друге одним краем, как лопасти вертушки.', 'Two flaps overlap along one edge, like the blades of a pinwheel.'),
    },
    {
      do: [valley({ line: g3(), moving: P.now(0.95, 0.1), layers: 'all', name: 't3' })],
      say: bi(
        'Сложите третью часть так же, по линии от правого верхнего угла, вместе со всеми слоями, которые попадают под сгиб.',
        'Make the third fold the same way, along the crease from the top right corner, together with all the layers caught by the fold.',
      ),
      check: bi('Открытой осталась только одна сторона, верхняя.', 'Only one side, the top one, is still open.'),
    },
    {
      do: [tag('first-flap', { flapAt: P.paper(0.05, 0.7) }), valley({ line: g4(), moving: P.now(0.9, 0.97), layers: 'all', under: 'first-flap', name: 't4' })],
      say: bi(
        'Вложите в середину то, что хотите хранить. Сложите последнюю часть по сгибу от левого верхнего угла, но перед тем как прогладить, приподнимите край первого клапана и заведите под него конец последнего. Так все четыре клапана сцепятся по кругу.',
        'Put whatever you want to keep in the middle. Fold the last part along the crease from the top left corner, but before you crease it, lift the edge of the first flap and slide the end of the last one under it. Now all four flaps lock in a ring.',
      ),
      check: bi('Получился наклонный квадрат с вертушкой сверху, и ни один клапан не отходит.', 'You have a tilted square with a pinwheel on top, and no flap springs open.'),
      mistakes: [
        {
          do: [valley({ line: g4(), moving: P.now(0.9, 0.97), layers: { top: 1 } })],
          why: bi(
            'Последний клапан положили поверх первого. Тато выглядит так же, но раскроется, как только его возьмут в руки: приподнимите первый клапан и заведите последний под него.',
            'The last flap was laid on top of the first. The tato looks the same but opens as soon as someone picks it up: lift the first flap and slide the last one under it.',
          ),
        },
      ],
    },
  ],
  final: {
    // The purse as it is being opened: the third flap is lifted a little off the stack, so the
    // closed pinwheel still shows and the white inside of the flap shows under its edge. The
    // third flap is the one whose rigid turn passes no other flap (the harness collision check);
    // the flaps lie in a ring, so lifting the locked fourth flap or the first would need the paper
    // to bend. Contents (a second sheet inside) cannot be shown: a rigid turn (hinge) takes the
    // smallest loose part of the paper as its flap, and that would be the contents.
    shaping: [
      { kind: 'hinge', crease: 't3', angle: 145 },
      { kind: 'stand', at: P.paper(0.5, 0.5) },
    ],
    view: { yaw: 0, pitch: 35 },
  },
  expect: {
    // Hand check: the lines y = 2x, y = (1 − x)/2, y = 2x − 1 and y = 1 − x/2
    // meet at (0.2, 0.4), (0.6, 0.2), (0.8, 0.6) and (0.4, 0.8); the inner
    // square has side 1/√5 and area 1/5, and every reflected flap lies inside it.
    flat: { silhouette: [[0.2, 0.4], [0.6, 0.2], [0.8, 0.6], [0.4, 0.8]], tol: 0.01 },
  },
};
