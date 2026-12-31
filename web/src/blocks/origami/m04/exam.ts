// The exam of module 4, origami.exam.m04 (plan §7 module 4, §10): folding the
// wedge of a pentagon virtually, predicting a snowflake from a cut (critical),
// reading a step of a star diagram and a question on building an angle. Pools give a retake
// after 24 hours another variant. The fold tasks go through the exam board of
// P14 (exams/adapter.ts): the board mounts each `fold.*` widget in exam mode,
// and the task is a `real` task whose goal reads the widget's result. The cut
// predictions ask for the last step of a cut snowflake model, the unfolding.

import { bi, type Bi } from '../../../core/i18n';
import type { ConceptId, Exam } from '../../../core/types';
import { snowflakeCutHexagon } from '../models/new-year/snowflake-cut-hexagon';
import { snowflakeCutSquare } from '../models/new-year/snowflake-cut-square';
import { PENTAGON_START, PENTAGON_WEDGE } from './goals';
import { mcq, options } from './shared';

import { toExam } from '../exams/adapter';
import type { FoldTask } from '../exams/types';

/** A fold task of the exam: the exam board (exams/board.ts) mounts the engine widget in exam mode and reads its `x.fold.result`. */
interface FoldWidgetTask {
  id: string;
  weight: number;
  critical?: boolean;
  pool?: string;
  widget: 'fold.task' | 'fold.predict' | 'fold.assembly';
  props: Record<string, unknown>;
  title: Bi;
  prompt: Bi;
  goal: Bi;
  concepts: ConceptId[];
}
const foldTask = ({ widget, props, critical, pool, ...t }: FoldWidgetTask): FoldTask => ({
  ...t,
  ...(critical ? { critical } : {}),
  ...(pool ? { pool } : {}),
  fold: { widget: 'fold.widget', mount: widget, props },
});

export const M04_EXAM: Exam = toExam({
  id: 'origami.exam.m04',
  block: 'origami',
  title: bi('Экзамен модуля 4: многоугольники, звёзды и снежинки', 'Module 4 exam: polygons, stars and snowflakes'),
  intro: bi(
    'Экзамен состоит из четырёх заданий и занимает около 30 минут. Вы сложите на виртуальном листе клин для пятиугольника, предскажете по разрезу, какая фигура получится после развёртывания, прочитаете шаг схемы звезды и ответите на вопрос о построении угла. Предсказание фигуры по разрезу обязательно, а экзамен засчитан, если оно верно и набрано не меньше 70 процентов. Пересдать можно через сутки, и вариант будет другим.',
    'The exam has four tasks and takes about 30 minutes. You fold the wedge for a pentagon on a virtual sheet, predict from a cut which shape appears after unfolding, read a step of a star diagram and answer a question on building an angle. The prediction from a cut is mandatory, and the exam is passed when it is right and the total reaches 70 percent. It can be retaken after a day, with another variant.',
  ),
  story: bi(
    'Друзья готовят новогоднюю ярмарку, и вам поручили стол с бумажными украшениями: пятиугольники для звёзд, вырезанные снежинки и схемы для тех, кто захочет сложить звезду сам.',
    'Friends are preparing a New Year fair, and you are in charge of the table with paper decorations: pentagons for stars, cut snowflakes and diagrams for anyone who wants to fold a star themselves.',
  ),
  minutes: 30,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    foldTask({
      id: 'pentagon-wedge',
      title: bi('Клин для пятиугольника', 'The wedge for a pentagon'),
      goal: bi('Лист свёрнут в клин в 36° и лежит так же, как в образце.', 'The sheet is rolled into a 36° wedge and lies as in the reference.'),
      concepts: ['origami.pentagon-from-square'],
      weight: 30,
      widget: 'fold.task',
      props: {
        start: { sheet: 'square', ops: PENTAGON_START },
        goal: { ops: PENTAGON_WEDGE },
        prompt: bi('Квадрат сложен пополам, и у середины сгиба уже намечены четыре луча под 36°. Сверните лист по лучам в один клин, чтобы все слои легли друг на друга.', 'The square is folded in half, and four rays at 36° are already creased at the middle of the fold. Roll the sheet along the rays into one wedge so that all the layers lie on top of one another.'),
        hints: [bi('Каждая складка идёт по одному из намеченных лучей и захватывает все слои сразу.', 'Each fold runs along one of the creased rays and takes all the layers at once.')],
      },
      prompt: bi('Сверните половину квадрата в клин в 36° по намеченным лучам. Задание засчитано, когда лист лежит так же, как в образце.', 'Roll half the square into a 36° wedge along the creased rays. The task counts when the sheet lies as in the reference.'),
    }),
    foldTask({
      id: 'cut-hexagon',
      title: bi('Снежинка из шестиугольника', 'A snowflake from a hexagon'),
      goal: bi('Выбрана снежинка, которая получится после развёртывания.', 'The snowflake that appears after unfolding is chosen.'),
      concepts: ['origami.fold-and-cut-practice', 'origami.hexagon-from-square'],
      weight: 30,
      critical: true,
      pool: 'cut',
      widget: 'fold.predict',
      props: { model: 'origami.model.snowflake-cut-hexagon', step: snowflakeCutHexagon.steps.length - 1, cut: 'described' },
      prompt: bi('Шестиугольник сложен в клин в 30°, и на клине нарисован разрез. Выберите снежинку, которая получится, когда лист развернут.', 'A hexagon is folded into a 30° wedge, and a cut is drawn on the wedge. Choose the snowflake that appears when the sheet is unfolded.'),
    }),
    foldTask({
      id: 'cut-pentagon',
      title: bi('Снежинка из квадрата', 'A snowflake from a square'),
      goal: bi('Выбрана снежинка, которая получится после развёртывания.', 'The snowflake that appears after unfolding is chosen.'),
      concepts: ['origami.fold-and-cut-practice'],
      weight: 30,
      critical: true,
      pool: 'cut',
      widget: 'fold.predict',
      props: { model: 'origami.model.snowflake-cut-square', step: snowflakeCutSquare.steps.length - 1, cut: 'described' },
      prompt: bi('Квадрат сложен в клин в 30°, и клин разрезан одним косым резом. Выберите снежинку, которая получится, когда лист развернут.', 'A square is folded into a 30° wedge, and the wedge is cut with one slanting cut. Choose the snowflake that appears when the sheet is unfolded.'),
    }),
    foldTask({
      id: 'star-diagram',
      title: bi('Последний шаг звезды', 'The last step of the star'),
      goal: bi('Выбран рисунок, который показывает модель после шага.', 'The picture showing the model after the step is chosen.'),
      concepts: ['origami.pentagon-from-square'],
      weight: 25,
      widget: 'fold.predict',
      props: { model: 'origami.model.star-five', step: 5 },
      prompt: bi('Перед вами последний шаг схемы пятиконечной звезды: вершину каждого треугольника отгибают наружу по отмеченной линии. Выберите, как будет выглядеть модель после этого шага.', 'Here is the last step of the five-point star diagram: the tip of each triangle is turned outwards along the marked line. Choose what the model will look like after this step.'),
    }),
    {
      id: 'sixty',
      weight: 15,
      pool: 'angle',
      kind: 'quiz',
      item: mcq(
        'origami.q.m04-exam-sixty',
        bi('Посетитель ярмарки складывает шестилучевую снежинку и делит развёрнутый угол у середины сгиба на три части на глаз. Какой способ получить угол в 60° точно вы ему покажете?', 'A visitor to the fair is folding a six-armed snowflake and divides the straight angle at the middle of the fold into three by eye. Which way of getting an exact 60° angle will you show them?'),
        options(
          [bi('Положить угол квадрата на вертикальную среднюю линию так, чтобы складка прошла через соседний угол: получится равносторонний треугольник.', 'Lay a corner of the square on the vertical centre crease so that the fold passes through the neighbouring corner: this makes an equilateral triangle.'), bi('Точка на средней линии оказывается на расстоянии стороны квадрата от обоих нижних углов, поэтому все углы треугольника по 60°.', 'The point on the centre crease ends up a side of the square away from both lower corners, so all the angles of the triangle are 60°.')],
          [bi('Сложить квадрат по диагонали и ещё раз пополам.', 'Fold the square along the diagonal and in half again.'), bi('Сгибы пополам от прямого угла дают 45° и 22,5°, но не 60°.', 'Halving from a right angle gives 45° and 22.5°, but not 60°.')],
          [bi('Сложить первую часть на глаз, а остальные две приложить к ней.', 'Fold the first part by eye and lay the other two against it.'), bi('Скопированные углы повторяют ошибку первого, и последний угол возьмёт на себя всю накопленную ошибку.', 'Copied angles repeat the error of the first, and the last angle takes all the accumulated error.')],
        ),
        ['origami.hexagon-from-square'],
      ),
    },
    {
      id: 'golden',
      weight: 15,
      pool: 'angle',
      kind: 'quiz',
      item: mcq(
        'origami.q.m04-exam-golden',
        bi('Чтобы построить угол в 36° из квадрата, на краю откладывают длину 0,809. Откуда берётся это число?', 'To build a 36° angle from a square, a length of 0.809 is marked on an edge. Where does this number come from?'),
        options(
          [bi('Это половина золотого сечения φ и одновременно косинус 36°; на листе её получают из диагонали прямоугольника 1 × ½.', 'It is half the golden ratio φ and also the cosine of 36°; on the sheet it comes from the diagonal of a 1 × ½ rectangle.'), bi('Диагональ прямоугольника 1 × ½ равна √5 / 2, от неё отнимают ½ и получают 0,618; середина между этой отметкой и концом стороны лежит на 0,809.', 'The diagonal of a 1 × ½ rectangle is √5 / 2; subtracting ½ gives 0.618, and the middle between this mark and the end of the side lies at 0.809.')],
          [bi('Это приближение, подобранное на глаз.', 'It is an approximation chosen by eye.'), bi('Число получено построением, а не на глаз: оно точно равно φ / 2.', 'The number comes from a construction, not by eye: it equals φ / 2 exactly.')],
          [bi('Это треть стороны квадрата с запасом.', 'It is a third of the square’s side with some margin.'), bi('Треть стороны — 0,333; 0,809 больше трёх четвертей стороны и связано с золотым сечением.', 'A third of the side is 0.333; 0.809 is more than three quarters of the side and is tied to the golden ratio.')],
        ),
        ['origami.pentagon-from-square'],
      ),
    },
  ],
});
