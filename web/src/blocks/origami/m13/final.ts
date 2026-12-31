// Final lesson of module 13 (origami.m13.final): the module quiz across the
// seven lessons and the way to the module exam origami.exam.m13.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { S13, src13 } from './sources';
import { mcq, opts, txt } from './shared';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m13-which-op',
    kind: 'match',
    prompt: bi('Сопоставьте задачу с самой сильной операцией, без которой её не решить', 'Match each task with the strongest operation it cannot be solved without'),
    pairs: [
      { id: 'thirds', left: bi('разделить сторону на три равные части', 'divide a side into three equal parts'), right: bi('О1–О4 хватает', 'O1–O4 are enough') },
      { id: 'sqrt', left: bi('найти, где окружность пересекает прямую', 'find where a circle meets a line'), right: bi('нужна О5, как циркуль', 'O5 is needed, like the compass') },
      { id: 'cube', left: bi('построить ∛2', 'construct ∛2'), right: bi('нужна О6', 'O6 is needed') },
    ],
    concepts: ['origami.ruler-compass-limits', 'origami.o5', 'origami.o6', 'origami.haga-theorems'],
    explain: bi('Рациональные доли строятся прямыми и их пересечениями, квадратные корни требуют пересечения с окружностью, а кубические — общей касательной двух парабол.', 'Rational fractions come from lines and their crossings, square roots need a crossing with a circle, and cube roots need a common tangent of two parabolas.'),
  },
  mcq(
    'origami.q.m13-star',
    bi('Для звезды с девятью концами нужно разметить угол в 40° от нижнего края квадрата. Угол в 120° вы уже умеете получать складками. Какой путь короче всего ведёт к цели?', 'A nine-pointed star needs a 40° angle marked from the bottom edge of a square. You can already get 120° by folding. Which route leads to the goal most directly?'),
    opts(
      bi('Разделить на три способом Абэ угол в 60°, смежный с углом в 120°, и взять линию, которая отсекает от нижнего края две трети этого угла, то есть 40°', 'Trisect with Abe’s method the 60° angle adjacent to 120°, and take the line that cuts off two thirds of that angle from the bottom edge, that is, 40°'),
      [bi('Разделить сторону на девять частей правилом 1/n → 1/(n + 1) и провести складку в девятую отметку', 'Divide a side into nine parts with the 1/n → 1/(n + 1) rule and fold to the ninth mark'), bi('Отметки на стороне дают углы с рациональным тангенсом, а tg 40° не рационален. Такая складка даст угол около 6°, а не 40°.', 'Marks on a side give angles with rational tangents, and tan 40° is not rational. Such a fold gives about 6°, not 40°.')],
      [bi('Построить 40° операциями О1–О5, как циркулем', 'Construct 40° with O1–O5, as with a compass'), bi('40° — треть от 120°, и циркуль с линейкой его не строят: cos 40° — корень неприводимого кубического уравнения. Значит, О1–О5 тоже не построят.', '40° is a third of 120°, and compass and straightedge cannot construct it: cos 40° is a root of an irreducible cubic. So O1–O5 cannot either.')],
    ),
    ['origami.angle-trisection', 'origami.ruler-compass-limits'],
    bi('Способ Абэ работает для острых углов. Треть от 60° равна 20°, а две трети равны 40°, и вторую линию трисекции даёт биссектриса, как в задаче об угле в 54°.', 'Abe’s method works for acute angles. A third of 60° is 20° and two thirds are 40°, and the second trisecting line comes from a bisector, as in the task with the 54° angle.'),
  ),
  {
    id: 'origami.q.m13-cubic',
    kind: 'multi',
    prompt: bi('Какие задачи модуля сводятся к кубическому уравнению?', 'Which problems of the module come down to a cubic equation?'),
    options: [
      { id: 'a', text: bi('трисекция угла', 'angle trisection'), correct: true },
      { id: 'b', text: bi('удвоение куба', 'doubling the cube'), correct: true },
      { id: 'c', text: bi('правильный семиугольник', 'the regular heptagon'), correct: true },
      { id: 'd', text: bi('деление стороны на пять частей', 'dividing a side into five parts'), why: bi('Деление на пять частей — пересечение двух прямых, то есть линейное уравнение.', 'Dividing into five parts is a crossing of two lines, that is a linear equation.') },
      { id: 'e', text: bi('золотое сечение', 'the golden ratio'), why: bi('Золотое сечение — корень квадратного уравнения x² + x − 1 = 0, его строят и циркуль с линейкой.', 'The golden ratio is a root of the quadratic x² + x − 1 = 0, and compass and straightedge construct it.') },
    ],
    concepts: ['origami.cubic-equation', 'origami.angle-trisection', 'origami.doubling-cube', 'origami.heptagon'],
  },
  mcq(
    'origami.q.m13-pick',
    bi('Вы выполняете складку Белох для уравнения x³ − 3x + 1 = 0, и движок предлагает три складки. Что означает выбор одной из них?', 'You make Beloch’s fold for x³ − 3x + 1 = 0, and the engine offers three folds. What does choosing one of them mean?'),
    opts(
      bi('Выбор одного из трёх вещественных корней уравнения', 'Choosing one of the equation’s three real roots'),
      [bi('Две складки ошибочны, и движок показывает их для проверки внимательности', 'Two folds are wrong, and the engine shows them to test attention'), bi('Все три складки верны: каждая кладёт O на L1 и T на L2, и каждая даёт свой корень.', 'All three folds are right: each lays O on L1 and T on L2, and each gives its own root.')],
      [bi('Выбор масштаба, в котором будет отложен корень', 'Choosing the scale at which the root is laid off'), bi('Масштаб задан путём Лилля до складки; складки различаются корнями, а не масштабом.', 'The scale is fixed by Lill’s path before the fold; the folds differ by root, not by scale.')],
    ),
    ['origami.beloch-fold', 'origami.lill-method'],
  ),
];

export const m13Final: Lesson = {
  id: 'origami.m13.final',
  block: 'origami',
  title: bi('Итоги модуля 13: проверка и экзамен', 'Module 13 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка по модулю показывает, понимаете ли вы, где проходит граница между операциями складывания и что лежит за ней, а экзамен — умеете ли вы строить складками точки, доли и углы без подсказок.',
    'The module quiz checks whether you understand where the border between the folding operations runs and what lies beyond it, and the exam checks that you can construct points, fractions and angles by folding without hints.',
  ),
  introduces: [],
  uses: ['origami.huzita-justin', 'origami.o5', 'origami.o6', 'origami.haga-theorems', 'origami.ruler-compass-limits', 'origami.angle-trisection', 'origami.doubling-cube', 'origami.beloch-fold', 'origami.lill-method', 'origami.cubic-equation', 'origami.heptagon'],
  tier: 'core',
  minutes: 10,
  sources: src13([S13.hhAxioms, S13.mathFolding, S13.hull], [S13.ruMathFolding, S13.ruHuzita, S13.hull]),
  sections: [
    txt(
      'intro',
      'Модуль о построениях складыванием пройден. Проверка ниже состоит из четырёх заданий. Она спрашивает не о каком-то одном уроке, а о том, как уроки связаны: какая операция нужна для какой задачи, почему циркуля не хватает для угла в 40° и что значит выбор между решениями складки О6.',
      'The module on constructions by folding is done. The quiz below has four items. It checks not a single lesson but how the lessons connect: which operation each task needs, why the compass is not enough for a 40° angle and what choosing between the solutions of an O6 fold means.',
      'hook',
    ),
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Проверка по модулю', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      step: 'review',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На [экзамене модуля](#/exam/origami.exam.m13) четыре задачи на виртуальном листе в этой вкладке: отметить точку не длиннее эталонного решения, разделить угол на три, отложить пятую часть стороны и построить отрезок для удвоения куба. Подсказок нет, а число складок записывается в протокол. На экзамен отведено 30 минут; если вы не уложитесь, экзамен не прервётся, а время только запишется в протокол. Экзамен засчитан, если набрано 70 баллов из 100 и решена обязательная задача на точку за минимальное число складок. Если экзамен не сдан, через сутки откроется пересдача с другим вариантом задач.',
        'The [module exam](#/exam/origami.exam.m13) has four tasks on a virtual sheet in this tab: mark a point in no more folds than the reference solution, trisect an angle, lay off a fifth of a side and construct the length for doubling the cube. There are no hints, and the fold count goes into the record. The exam takes 30 minutes; if you run over, it is not cut off, and the time only goes into the record. It passes with 70 points of 100 and the required task of marking a point in the minimal number of folds solved. A retake with another variant opens after a day.',
      ),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/origami.exam.m13' },
    },
  ],
};
