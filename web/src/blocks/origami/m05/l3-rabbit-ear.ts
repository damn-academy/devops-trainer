// Lesson «Заячье ухо» (plan §7, М5 п. 3): the three angle bisectors of a
// triangle meet in one point, and the rabbit ear folds along them; the fish
// base is two rabbit ears on a kite.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { foldUnfold, rabbitEar, tag, valley } from '../../../engine/fold/ops';
import { O1, O3 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';

// The incentre of the right isosceles triangle br–tr–tl: the inradius is (2 − √2)/2 from the right angle at tr.
const INC = 1 - (2 - Math.SQRT2) / 2;
import { callout, foldTask, mcq, options, player, quiz, src, text } from './shared';

export const RABBIT_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m05-rabbit-why',
    bi(
      'Почему у заячьего уха три складки-долины сходятся в одной точке, а не образуют маленький треугольник?',
      'Why do the three valley folds of a rabbit ear meet in one point instead of forming a small triangle?',
    ),
    options(
      [bi('Это биссектрисы углов треугольника, а три биссектрисы любого треугольника пересекаются в одной точке.', 'They are the bisectors of the triangle’s angles, and the three bisectors of any triangle cross at one point.'), bi('Каждая складка кладёт одну сторону угла на другую, поэтому проходит по биссектрисе, а биссектрисы встречаются в центре вписанной окружности.', 'Each fold lays one side of an angle on the other, so it runs along the bisector, and the bisectors meet at the centre of the inscribed circle.')],
      [bi('Так получается только у прямоугольного треугольника.', 'This only works for a right triangle.'), bi('Биссектрисы пересекаются в одной точке у любого треугольника, поэтому заячье ухо складывают и на остроугольных клапанах.', 'Bisectors meet at one point in any triangle, so rabbit ears are folded on acute flaps too.')],
      [bi('Складки сводят в одну точку на глаз, и при аккуратной работе зазор незаметен.', 'The folds are brought together by eye, and with careful work the gap is invisible.'), bi('Глаз здесь не нужен: каждая складка построена от сторон угла, и точка пересечения следует из геометрии.', 'The eye is not needed: each fold is built from the sides of an angle, and the crossing point follows from geometry.')],
    ),
    ['origami.rabbit-ear'],
  ),
  {
    id: 'origami.q.m05-rabbit-order',
    kind: 'order',
    prompt: bi('Расставьте шаги заячьего уха на треугольном клапане по порядку', 'Put the steps of a rabbit ear on a triangular flap in order'),
    steps: [
      { id: 'b1', text: bi('Сложите и разверните биссектрису первого угла, положив одну его сторону на другую.', 'Fold and unfold the bisector of the first angle by laying one of its sides on the other.') },
      { id: 'b2', text: bi('Так же сложите и разверните биссектрису второго угла.', 'Fold and unfold the bisector of the second angle in the same way.') },
      { id: 'pinch', text: bi('Сведите обе стороны к биссектрисам одновременно, чтобы в точке пересечения поднялся клапан.', 'Bring both sides to the bisectors at once, so that a flap rises at the crossing point.') },
      { id: 'flat', text: bi('Положите поднявшийся клапан набок по третьей биссектрисе и прогладьте.', 'Lay the risen flap to one side along the third bisector and crease.') },
    ],
    concepts: ['origami.rabbit-ear'],
  },
];

export const rabbitEarLesson: Lesson = {
  id: 'origami.rabbit-ear',
  block: 'origami',
  title: bi('Заячье ухо', 'The rabbit ear'),
  summary: bi(
    'Заячье ухо складывает треугольник по биссектрисам его углов, которые сходятся в одной точке, и поднимает из треугольника узкий клапан; два заячьих уха на «воздушном змее» дают базовую форму «рыба».',
    'The rabbit ear folds a triangle along the bisectors of its angles, which meet at one point, and raises a narrow flap out of it; two rabbit ears on a kite base give the fish base.',
  ),
  introduces: ['origami.rabbit-ear'],
  uses: ['origami.kite-base', 'origami.fish-base', 'origami.flap', 'origami.precrease', 'origami.reference-point'],
  tier: 'core',
  minutes: 20,
  sources: src(['lang-ods-2011', 'kasahara-omnibus-1988', 'yoshizawa-randlett'], ['lang-ods-2011', 'kasahara-omnibus-1988', 'yoshizawa-randlett']),
  sections: [
    text(
      'hook',
      'Чтобы у бумажной рыбы появились плавники, а у зверя — четыре лапы, из гладкого треугольника нужно вытянуть узкий острый клапан. Для этого есть приём с забавным названием «заячье ухо»: три складки сходятся в одной точке, и клапан встаёт из треугольника, как ухо из головы зайца. В этом уроке вы поймёте, почему складки сходятся в точку, и сложите приём сначала на отдельном треугольнике, а потом внутри базовой формы «рыба».',
      'To give a paper fish its fins or an animal its four legs, a narrow sharp flap has to be drawn out of a plain triangle. There is a move with a funny name for this, the rabbit ear: three folds meet at one point, and the flap stands up from the triangle like an ear from a rabbit’s head. In this lesson you will see why the folds meet at a point, and fold the move first on a separate triangle and then inside the fish base.',
      'hook',
    ),
    text(
      'geometry',
      'Возьмите треугольник и сложите одну его сторону на соседнюю так, чтобы они легли друг на друга. Складка пройдёт через вершину угла и разделит этот угол пополам, то есть ляжет по биссектрисе. Сделайте то же с другим углом. Две складки пересекутся внутри треугольника, и третья биссектриса пройдёт через ту же точку: это теорема школьной геометрии, и поэтому заячье ухо всегда сходится, если каждая складка точно кладёт сторону на сторону.\n\nТеперь сведите обе стороны треугольника к биссектрисам одновременно. Бумага между ними поднимется узким клапаном, основание которого лежит на третьей биссектрисе. Положите клапан набок, и [[origami.rabbit-ear|заячье ухо]] готово: на месте гладкого треугольника лежит треугольник поменьше с острым клапаном, который можно превратить в лапу, плавник или ухо.',
      'Take a triangle and fold one of its sides onto the neighbouring side so that they lie on each other. The crease passes through the corner and divides that angle in half, that is, it runs along the bisector. Do the same with another angle. The two creases cross inside the triangle, and the third bisector passes through the same point: this is a theorem of school geometry, and that is why a rabbit ear always meets at a point if each fold lays side on side exactly.\n\nNow bring both sides of the triangle to the bisectors at once. The paper between them rises as a narrow flap whose base lies on the third bisector. Lay the flap to one side, and the [[origami.rabbit-ear|rabbit ear]] is done: instead of a plain triangle there is a smaller triangle with a sharp flap that can become a leg, a fin or an ear.',
    ),
    foldTask('task-rabbit', {
      id: 'origami.task.m05-rabbit-ear',
      prompt: bi(
        'Квадрат уже сложен пополам по диагонали. Сделайте предварительные складки по биссектрисам двух острых углов треугольника, а затем сложите заячье ухо так, чтобы клапан лёг к прямому углу.',
        'The square is already folded in half along a diagonal. Precrease the bisectors of the triangle’s two acute angles, then fold the rabbit ear so that the flap lies towards the right angle.',
      ),
      paper: { shape: 'square', front: 'paper.green', back: 'paper.white' },
      start: { ops: [valley({ line: O1(P.corner('br'), P.corner('tl')), moving: P.corner('bl') })] },
      goal: {
        ops: [
          foldUnfold({ line: O3(L.edge('right'), L.diag('b'), 1), moving: P.corner('tr'), layers: 'all', name: 'bis-br' }),
          foldUnfold({ line: O3(L.edge('top'), L.diag('b'), 1), moving: P.corner('tr'), layers: 'all', name: 'bis-tl' }),
          tag('ear', { flapAt: P.corner('tr') }),
          rabbitEar({ moving: P.now(0.85, 0.75), lines: [L.through(P.corner('br'), P.paper(INC, INC)), L.through(P.corner('tl'), P.paper(INC, INC)), L.through(P.corner('tr'), P.paper(INC, INC))] }),
        ],
      },
      hints: [
        bi('Биссектриса угла получается, когда одну сторону угла кладут на другую: перетащите правый край на диагональ.', 'The bisector of an angle appears when one side of the angle is laid on the other: drag the right edge onto the diagonal.'),
        bi('Третья складка заячьего уха идёт от прямого угла к точке, где пересеклись две первые.', 'The third fold of the rabbit ear runs from the right angle to the point where the first two crossed.'),
      ],
    }),
    text(
      'fish',
      'В базовой форме «рыба» из второго модуля вы уже складывали два заячьих уха, не называя их так. Сначала лист складывают [[origami.kite-base|воздушным змеем]] с одной стороны, затем с другой, и на каждой половине получается треугольник, из которого поднимают клапан. Посмотрите сборку рыбы ещё раз и найдите в ней три сходящиеся складки каждого уха.',
      'In the fish base of the second module you have already folded two rabbit ears without calling them that. First the sheet is folded into a [[origami.kite-base|kite]] on one side, then on the other, and each half gives a triangle out of which a flap is raised. Watch the fish fold once more and find the three meeting folds of each ear.',
    ),
    player('player-fish', 'origami.base.fish', { mode: 'build' }),
    callout(
      'summary',
      'note',
      'Заячье ухо складывает треугольник по трём биссектрисам его углов. Каждая биссектриса получается, когда одну сторону угла кладут на другую, и три биссектрисы любого треугольника пересекаются в одной точке. В этой точке поднимается узкий клапан, который кладут набок по третьей складке. Два заячьих уха на воздушном змее дают базовую форму «рыба».',
      'The rabbit ear folds a triangle along the three bisectors of its angles. Each bisector appears when one side of an angle is laid on the other, and the three bisectors of any triangle cross at one point. A narrow flap rises at that point and is laid to one side along the third fold. Two rabbit ears on a kite base give the fish base.',
      undefined,
      'review',
    ),
    quiz('quiz-rabbit', 'origami.q.m05-rabbit-why', 'origami.q.m05-rabbit-order'),
  ],
};
