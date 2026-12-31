import { bi } from '../../../../core/i18n';
import type { ModelDef } from '../../../../engine/fold/types';
import { foldUnfold, valley } from '../../../../engine/fold/ops';
import { O1, O4 } from '../../../../engine/fold/axioms';
import { L, P } from '../../../../engine/fold/refs';

// A phone stand from an A4 sheet ([0, √2] × [0, 1], landscape). The sheet is
// folded lengthwise into a stiff four-layer strip; three cross creases split
// the strip into a lip (1/8 of the length), a base (3/8), a back (2/8) and a
// leaning face (2/8). Bent into a triangle, the strip leans the phone back at
// about 41° from the table, and the lip stops it from sliding.

export const phoneStand: ModelDef = {
  id: 'origami.model.phone-stand',
  title: bi('Подставка для телефона', 'Phone stand'),
  blurb: bi(
    'Треугольная подставка из листа A4, которая держит телефон под удобным для просмотра углом и складывается за пять минут.',
    'A triangular stand from an A4 sheet that holds a phone at a comfortable viewing angle and takes five minutes to fold.',
  ),
  origin: { kind: 'course', note: bi('Модель придумана для курса.', 'Designed for the course.') },
  designNote: bi(
    'Подставка рассчитана как треугольник из трёх отрезков полосы: основание в три восьмых длины листа и две грани по две восьмых. По теореме косинусов грань, на которую опирается телефон, отходит от стола примерно на 41°. Четыре слоя бумаги делают полосу жёсткой, а короткая губа на конце основания упирается в нижний край телефона. Все деления получаются складыванием пополам, поэтому линейка не нужна. Поиск по сети показал много треугольных подставок из листа A4, сложенного вдоль; той же разбивки полосы среди найденных описаний нет.',
    'The stand is a triangle made of three segments of the strip: a base three eighths of the sheet’s length and two faces of two eighths each. By the law of cosines, the face the phone leans on rises from the table at about 41°. Four layers of paper make the strip stiff, and a short lip at the end of the base catches the bottom edge of the phone. Every division comes from folding in half, so no ruler is needed. A web search showed many triangular stands from an A4 sheet folded lengthwise; none of the descriptions found uses the same division of the strip.',
  ),
  catalog: { category: 'boxes', tags: ['useful', 'desk', 'phone'], occasions: ['table'], sheets: 1, bases: [], techniques: ['origami.valley', 'origami.precrease'] },
  paper: { shape: 'rect', ratio: Math.SQRT2, sizeCm: [21, 30], front: 'paper.white', back: 'paper.white', kinds: ['printer', 'cardstock'] },
  difficulty: 1,
  minutes: 5,
  steps: [
    {
      do: [valley({ line: O1(P.mid('left'), P.mid('right')), moving: P.corner('tl'), layers: 'all', name: 'half' })],
      say: bi(
        'Положите лист горизонтально и сложите его пополам вдоль, опустив верхний край на нижний. Хорошо прогладьте сгиб.',
        'Lay the sheet landscape and fold it in half lengthwise, bringing the top edge down to the bottom edge. Crease the fold well.',
      ),
      check: bi('Получилась полоса в половину высоты листа, сгиб сверху, края снизу.', 'You have a strip half the sheet’s height, with the fold on top and the edges at the bottom.'),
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
        'Сделайте три поперечные складки через все слои и каждую разверните. Первая отделяет губу длиной в восьмую часть полосы от левого конца. Вторая проходит ровно посередине полосы. Третья делит пополам правую половину. Найти эти места проще всего, складывая полосу концом к концу. Затем поднимите губу вертикально, согните полосу по двум другим складкам в треугольник и заправьте правый конец под губу: телефон встанет на губу и обопрётся на наклонную грань.',
        'Make three cross creases through all the layers and unfold each one. The first separates a lip one eighth of the strip long at the left end. The second runs across the very middle of the strip. The third halves the right half. The easiest way to find these places is to fold the strip end to end. Then raise the lip upright, bend the strip at the other two creases into a triangle and tuck the right end under the lip: the phone stands on the lip and leans on the slanted face.',
      ),
      check: bi(
        'Поперечные складки делят полосу слева направо на части в одну, три, две и две восьмых длины.',
        'From left to right, the cross creases divide the strip into parts one, three, two and two eighths long.',
      ),
    },
  ],
  final: {
    shaping: [
      { kind: 'bend', line: 'lip', angle: 90 },
      { kind: 'bend', line: 'base-end', angle: 139 },
      { kind: 'bend', line: 'apex', angle: 83 },
    ],
    view: { yaw: 35, pitch: 15 },
  },
  expect: {
    // Hand check: two lengthwise halvings leave a strip √2 long and 1/4 high;
    // the cross creases do not change the outline.
    flat: { silhouette: [[1, 0.1768], [0, 0.1768], [0, 0.3536], [1, 0.3536]], tol: 0.01 },
  },
};
