// Lesson «Как разделить сторону на три части без линейки» (plan §7, М5 п. 6):
// Haga's practical way; why it is right is proven in module 13.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { unfold, valley } from '../../../engine/fold/ops';
import { O2, O4 } from '../../../engine/fold/axioms';
import { L, P } from '../../../engine/fold/refs';
import { callout, foldTask, mcq, options, quiz, src, text } from './shared';

export const HAGA_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m05-haga',
    bi(
      'Левый нижний угол квадрата положили на середину верхней стороны и прогладили. Где загнутый нижний край пересекает правую сторону?',
      'The bottom left corner of a square was laid on the midpoint of the top side and creased. Where does the folded bottom edge cross the right side?',
    ),
    options(
      [bi('На трети высоты от нижнего угла.', 'A third of the way up from the bottom corner.'), bi('Это первая теорема Хаги: точка делит правую сторону на две трети сверху и одну треть снизу.', 'This is Haga’s first theorem: the point divides the right side into two thirds above and one third below.')],
      [bi('Посередине правой стороны.', 'At the middle of the right side.'), bi('Середину стороны даёт складка пополам. Здесь угол уходит наискосок, и край пересекает сторону ниже середины.', 'The middle of a side comes from folding in half. Here the corner goes diagonally, and the edge crosses the side below the middle.')],
      [bi('На четверти высоты от нижнего угла.', 'A quarter of the way up from the bottom corner.'), bi('Четверть получилась бы делением пополам дважды. Измерьте на листе: точка лежит выше, на одной трети.', 'A quarter would come from halving twice. Measure on the sheet: the point lies higher, at one third.')],
    ),
    ['origami.haga-thirds'],
  ),
  mcq(
    'origami.q.m05-thirds-why',
    bi(
      'Зачем делить сторону на трети складыванием, если можно отмерить линейкой?',
      'Why divide a side into thirds by folding if you can measure with a ruler?',
    ),
    options(
      [bi('Складка проходит через опорные точки самого листа, поэтому она точна для любого размера и не добавляет ошибки разметки.', 'The fold passes through reference points of the sheet itself, so it is accurate for any size and adds no marking error.'), bi('Сторона 15\u00a0см делится на трети по 5\u00a0см, а сторона 17,3\u00a0см линейкой делится уже с ошибкой, складке же размер безразличен.', 'A 15\u00a0cm side divides into 5\u00a0cm thirds, but a 17.3\u00a0cm side is divided with a ruler only approximately, while the fold does not care about the size.')],
      [bi('Линейка запрещена правилами оригами.', 'Rulers are forbidden by the rules of origami.'), bi('Правил, запрещающих линейку, нет. Складками пользуются потому, что они точнее и быстрее на бумаге любого размера.', 'There are no rules forbidding a ruler. Folds are used because they are more accurate and faster on paper of any size.')],
      [bi('Карандашная линия портит бумагу.', 'A pencil line spoils the paper.'), bi('Линию можно и не рисовать, а ставить точку. Главное отличие в точности: складка опирается на углы и середины листа.', 'You need not draw a line, a dot is enough. The main difference is accuracy: the fold rests on the corners and midpoints of the sheet.')],
    ),
    ['origami.haga-thirds', 'origami.reference-point'],
  ),
];

export const hagaThirds: Lesson = {
  id: 'origami.haga-thirds',
  block: 'origami',
  title: bi('Как разделить сторону на три части без линейки', 'How to divide a side into thirds without a ruler'),
  summary: bi(
    'Если положить угол квадрата на середину противоположной стороны, загнутый край отметит на соседней стороне точку одной трети; от неё сторону делят на три равные части.',
    'If a corner of a square is laid on the midpoint of the opposite side, the folded edge marks the one-third point on the neighbouring side; from it the side is divided into three equal parts.',
  ),
  introduces: ['origami.haga-thirds'],
  uses: ['origami.reference-point', 'origami.landmark', 'origami.valley', 'origami.precrease'],
  tier: 'core',
  minutes: 20,
  sources: src(['haga-theorem', 'math-paper-folding', 'hull-origametry-2020'], ['haga-theorem', 'math-paper-folding', 'hull-origametry-2020']),
  sections: [
    text(
      'hook',
      'Схема начинается словами «разделите лист на три равные полосы», а под рукой нет линейки, да и сторона квадрата не делится на три ровно. Пополам лист делится одной складкой, на четыре части — двумя, а с третями так не выйдет: на глаз полосы получатся разными, и к концу модели это станет заметно. Есть способ найти треть стороны одной складкой, и он точен для листа любого размера.',
      'A diagram starts with the words “divide the sheet into three equal strips”, there is no ruler at hand, and the side of the square does not divide evenly by three anyway. A sheet divides in half with one fold and into quarters with two, but thirds do not work that way: by eye the strips come out different, and by the end of the model it shows. There is a way to find a third of a side with one fold, and it is exact for a sheet of any size.',
      'hook',
    ),
    text(
      'method',
      'Сложите квадрат пополам и сделайте лёгкую отметку посередине верхней стороны, не проглаживая складку целиком. Затем положите левый нижний угол на эту отметку и прогладьте. Нижний край листа теперь идёт наискосок и пересекает правую сторону квадрата. Точка пересечения лежит на высоте одной трети от нижнего правого угла: это первая теорема Хаги. Её назвали по имени японского биохимика Кадзуо Хаги, профессора Университета Цукубы, который много лет изучал математику оригами и придумал для этой области слово «оригамика».\n\nЗащипните правую сторону в этой точке, разверните лист и сложите нижний край к отметке: получится полоса в треть листа. Оставшиеся две трети сложите пополам, и сторона разделена на три равные части. Этот способ мы будем называть [[origami.haga-thirds|делением на трети по Хаге]]. Почему точка оказывается ровно на трети, мы докажем в модуле о построениях складыванием, а пока проверьте на листе: три полосы совпадут, если сложить их стопкой.',
      'Fold the square in half and make a light mark at the middle of the top side without creasing the whole fold. Then lay the bottom left corner on this mark and crease. The bottom edge of the sheet now runs diagonally and crosses the right side of the square. The crossing point lies a third of the way up from the bottom right corner: this is Haga’s first theorem. It is named after Kazuo Haga, a Japanese biochemist and professor at the University of Tsukuba, who studied the mathematics of origami for many years and coined the word “origamics” for the field.\n\nPinch the right side at this point, unfold the sheet and fold the bottom edge up to the mark: this gives a strip a third of the sheet wide. Fold the remaining two thirds in half, and the side is divided into three equal parts. We will call this way [[origami.haga-thirds|Haga thirds]]. Why the point is exactly at a third we will prove in the module on folding constructions; for now check it on the sheet: the three strips match when stacked.',
    ),
    foldTask('task-haga', {
      id: 'origami.task.m05-haga',
      prompt: bi(
        'Найдите треть стороны способом Хаги и загните нижнюю треть листа вверх. В результате лист должен стать прямоугольником высотой в две трети стороны.',
        'Find a third of the side by Haga’s way and fold the bottom third of the sheet up. The result must be a rectangle two thirds of the side high.',
      ),
      paper: { shape: 'square', front: 'paper.purple', back: 'paper.white' },
      goal: {
        ops: [
          valley({ line: O2(P.corner('bl'), P.mid('top')), moving: P.corner('bl') }),
          unfold(),
          valley({ line: O4(P.frac('right', 1, 3), L.edge('right')), moving: P.corner('bl') }),
        ],
      },
      hints: [
        bi('Перетащите левый нижний угол на середину верхней стороны.', 'Drag the bottom left corner onto the midpoint of the top side.'),
        bi('Запомните, где загнутый нижний край пересёк правую сторону, разверните лист и сложите горизонтальную складку через эту точку.', 'Remember where the folded bottom edge crossed the right side, unfold the sheet and fold a horizontal crease through that point.'),
      ],
    }),
    callout(
      'summary',
      'note',
      'Чтобы найти треть стороны, положите угол квадрата на середину противоположной стороны: загнутый край пересечёт соседнюю сторону на трети её длины от нижнего угла. От этой точки сторону делят на три равные полосы. Способ опирается только на углы и середины листа, поэтому точен для бумаги любого размера.',
      'To find a third of a side, lay a corner of the square on the midpoint of the opposite side: the folded edge crosses the neighbouring side a third of its length from the bottom corner. From this point the side is divided into three equal strips. The way rests only on the corners and midpoints of the sheet, so it is exact for paper of any size.',
      undefined,
      'review',
    ),
    quiz('quiz-haga', 'origami.q.m05-haga', 'origami.q.m05-thirds-why'),
  ],
};
