import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, tag, valley } from '../../../../engine/fold/ops';
import { O1, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A phone stand from an A4 sheet ([0, √2] × [0, 1], landscape). The sheet is
// folded lengthwise into a stiff four-layer strip; three cross creases split
// the strip into a lip (1/8 of the length), a base (3/8), a back (2/8) and a
// leaning face (2/8). Bent into a triangle, the strip leans the phone back at
// about 41° from the table, and the lip stops it from sliding.

// Sheet 1 is not folded: a phone, a dark card PW by PL against the unit width of the sheet,
// leaning on the stand at the end. Its bottom strip FOOT long bends flat so that the phone can
// stand on it at the angle of the leaning face, and the foot sits in the lip's corner.
const PW = 0.2;
const PL = 0.4;
const FOOT = 0.02;
// The leaning face rises at 38.5° in the solved pose (measured on the pose: 0.156 up over
// 0.196 along), so the phone bends by the same angle and lies parallel to it, 0.012 above it
// (0.062 up at its bottom edge), with its foot just inside the lip. `stand` leaves the phone
// turned at random about the vertical; the turn of −59° lines its width up with the strip.
const BEND = 38.5;
const TURN = -59;
const OFF: [number, number, number] = [0.011, 0, 0.062];
const PH = (x: number, y: number) => P.sheet(1, x, y);

export const phoneStand: ModelDef = {
  id: 'origami.model.phone-stand',
  title: bi('Подставка для телефона', 'Phone stand'),
  blurb: bi(
    'Треугольная подставка из листа A4, которая держит телефон под удобным для просмотра углом и складывается за пять минут.',
    'A triangular stand from an A4 sheet that holds a phone at a comfortable viewing angle and takes five minutes to fold.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.'),
    sources: [],
  },
  designNote: bi(
    'Подставка рассчитана как треугольник из трёх отрезков полосы: основание в три восьмых длины листа и две грани по две восьмых. По теореме косинусов грань, на которую опирается телефон, отходит от стола примерно на 41°. Четыре слоя бумаги делают полосу жёсткой, а короткая губа на конце основания упирается в нижний край телефона. Все деления получаются складыванием пополам, поэтому линейка не нужна. Поиск по сети показал много треугольных подставок из листа A4, сложенного вдоль; той же разбивки полосы среди найденных описаний нет. На объёмной картинке на наклонной грани подставки стоит телефон.',
    'The stand is a triangle made of three segments of the strip: a base three eighths of the sheet’s length and two faces of two eighths each. By the law of cosines, the face the phone leans on rises from the table at about 41°. Four layers of paper make the strip stiff, and a short lip at the end of the base catches the bottom edge of the phone. Every division comes from folding in half, so no ruler is needed. A web search showed many triangular stands from an A4 sheet folded lengthwise; none of the descriptions found uses the same division of the strip. The 3D picture shows the stand with a phone on its slanted face.',
  ),
  catalog: { category: 'boxes', tags: ['useful', 'desk', 'phone'], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.precrease'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer', 'card'],
    sheets: [{ shape: 'rect', ratio: Math.SQRT2 }, { shape: 'custom', polygon: [[0, 0], [PW, 0], [PW, PL], [0, PL]], front: 'paper.navy', back: 'paper.navy', at: [1.2, -0.9] }],
  },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [tag('phone', { flapAt: PH(PW / 2, PL / 2) }), valley({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), layers: 'all', name: 'half' })],
      say: bi(
        'Положите лист горизонтально и сложите его пополам вдоль, опустив верхний край на нижний. Хорошо прогладьте сгиб.',
        'Lay the sheet landscape and fold it in half lengthwise, bringing the top edge down to the bottom edge. Crease the fold well.',
      ),
      check: bi('Получилась полоса в половину высоты листа: сгиб находится сверху, а края снизу.', 'You have a strip half the sheet’s height, with the fold on top and the edges at the bottom.'),
    },
    {
      do: [valley({ line: O1(P.frac('left', 1, 4), P.frac('right', 1, 4)), moving: P.mid('bottom'), layers: 'all' })],
      say: bi(
        'Сложите полосу пополам ещё раз: поднимите нижние края к верхнему сгибу. Теперь в полосе четыре слоя, и она стала жёсткой.',
        'Fold the strip in half once more: bring the bottom edges up to the top fold. The strip now has four layers and has become stiff.',
      ),
      check: bi('Полоса стала вдвое уже, края бумаги спрятаны внутри сгиба.', 'The strip is half as wide, and the paper edges are hidden inside the fold.'),
      mistakes: [
        {
          do: [valley({ line: O1(P.frac('left', 3, 16), P.frac('right', 3, 16)), moving: P.mid('bottom'), layers: 'all' })],
          why: bi(
            'Края не дошли до верхнего сгиба, и снизу торчат свободные слои. Подставка будет гнуться в этом месте: разверните и совместите края со сгибом.',
            'The edges stop short of the top fold, and loose layers stick out at the bottom. The stand will bend there: unfold and align the edges with the fold.',
          ),
        },
      ],
    },
    {
      do: [
        foldUnfold({ line: O4(P.frac('bottom', 1, 8), L.crease('half')), moving: P.corner('bl'), layers: 'all', name: 'lip' }),
        foldUnfold({ line: O4(P.frac('bottom', 1, 2), L.crease('half')), moving: P.corner('bl'), layers: 'all', name: 'base-end' }),
        foldUnfold({ line: O4(P.frac('bottom', 3, 4), L.crease('half')), moving: P.corner('br'), layers: 'all', name: 'apex' }),
      ],
      say: bi(
        'Наметьте три поперечных сгиба через все слои: каждый раз сложите полосу и разверните. Первый сгиб отделяет от левого конца губу длиной в восьмую часть полосы. Второй сгиб проходит посередине полосы. Третий сгиб делит пополам её правую половину. Найти эти места проще всего, складывая полосу концом к концу. Затем поднимите губу вертикально, согните полосу по двум другим сгибам в треугольник и заправьте правый конец под губу: телефон встанет на губу и обопрётся на наклонную грань.',
        'Make three cross creases through all the layers and unfold each one. The first separates a lip one eighth of the strip long at the left end. The second runs across the very middle of the strip. The third halves the right half. The easiest way to find these places is to fold the strip end to end. Then raise the lip upright, bend the strip at the other two creases into a triangle and tuck the right end under the lip: the phone stands on the lip and leans on the slanted face.',
      ),
      check: bi(
        'Поперечные линии сгиба делят полосу слева направо на части в одну, три, две и две восьмых длины.',
        'From left to right, the cross creases divide the strip into parts one, three, two and two eighths long.',
      ),
    },
  ],
  final: {
    shaping: [
      { kind: 'fold', crease: 'lip', angle: 90, sense: 'viewer' },
      { kind: 'fold', crease: 'base-end', angle: 138, sense: 'viewer' },
      { kind: 'fold', crease: 'apex', angle: 83, sense: 'viewer' },
      { kind: 'stand', at: P.paper(0.3, 0.3) },
      { kind: 'bend', line: L.through(PH(0, FOOT), PH(PW, FOOT)), region: 'phone', angle: BEND },
      { kind: 'stand', sheet: 1, at: PH(PW / 2, FOOT / 2) },
      { kind: 'place', sheet: 1, move: { from: PH(PW / 2, 0), to: P.paper(0.125, 0.265), offset: OFF, turn: TURN } },
    ],
    view: { yaw: -35, pitch: 72 },
  },
  expect: {
    // Hand check: two lengthwise halvings leave a strip √2 long and 1/4 high;
    // the cross creases do not change the outline.
    flat: {
      silhouette: [[1, 0.1768], [0, 0.1768], [0, 0.3536], [1, 0.3536]],
      // The phone is not folded and stays where it lay.
      others: [[[1.2, -0.9], [1.2 + PW, -0.9], [1.2 + PW, -0.9 + PL], [1.2, -0.9 + PL]]],
      tol: 0.01,
    },
  },
};
