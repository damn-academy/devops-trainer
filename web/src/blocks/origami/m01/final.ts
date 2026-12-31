// Lesson 5 of module 1, the final lesson (plan §7, module 1, lesson 5): the
// module quiz (symbol → movement, the order of the cup's steps, the step
// where diagram and model part ways) and the way to the module exam.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, mcq, options, order, quiz, text } from './kit';
import { S1, src } from './sources';

export const M01_FINAL_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m01-symbol-motion',
    bi(
      'На шаге схемы нарисован пунктир с точками от левого верхнего угла к правому нижнему и стрелка с полым наконечником, которая уходит за модель. Что нужно сделать?',
      'A diagram step shows a dash-dot line from the top left corner to the bottom right one and an arrow with a hollow head passing behind the model. What do you do?',
    ),
    options(
      [bi('Сложить лист горой по диагонали: правая верхняя половина уходит назад, за левую нижнюю.', 'Mountain fold the sheet along the diagonal: the top right half goes back, behind the bottom left one.'), bi('Пунктир с точками и полый наконечник оба говорят о горе, а линия идёт по диагонали.', 'The dash-dot line and the hollow head both say mountain, and the line runs along the diagonal.')],
      [bi('Сложить лист долиной по диагонали.', 'Valley fold the sheet along the diagonal.'), bi('Долину рисуют пунктиром без точек и стрелкой с залитым наконечником перед моделью.', 'A valley is drawn as a dashed line without dots and an arrow with a filled head in front of the model.')],
      [bi('Перевернуть лист на другую сторону, а потом сделать предварительную складку по диагонали и сразу развернуть её обратно.', 'Turn the sheet over to its other side, then make a precrease along the diagonal and unfold it straight away.'), bi('Переворот рисуют петлёй, а предварительную складку — стрелкой, которая возвращается назад. Ни того, ни другого на шаге нет.', 'Turning over is drawn as a loop and a precrease as an arrow that comes back. Neither is in this step.')],
    ),
    ['origami.mountain', 'origami.arrow-mountain', 'origami.notation'],
  ),
  order(
    'origami.q.m01-cup-order',
    bi('Расставьте шаги стаканчика по порядку.', 'Put the steps of the cup in order.'),
    [
      bi('Сложить квадрат пополам по диагонали в треугольник, вершиной вверх.', 'Fold the square in half along the diagonal into a triangle, point up.'),
      bi('Перенести правый угол треугольника на левую сторону.', 'Carry the right corner of the triangle across to the left side.'),
      bi('Перенести левый угол на правую сторону поверх первого.', 'Carry the left corner across to the right side over the first one.'),
      bi('Опустить верхний передний клапан вниз, к себе.', 'Fold the top front flap down towards you.'),
      bi('Перевернуть и опустить второй клапан с другой стороны.', 'Turn over and fold the second flap down on the other side.'),
    ],
    ['origami.diagram-step'],
  ),
  mcq(
    'origami.q.m01-where-wrong',
    bi(
      'Вы складываете мордочку кошки. На шаге 3 нужно поднять оба нижних угла треугольника вверх, чтобы получились уши, а на рисунке шага 4 уши торчат выше верхнего края. У вас уши смотрят вниз и не выходят за край. Где ошибка?',
      'You are folding the cat face. Step 3 asks you to raise both bottom corners of the triangle, making the ears, and the drawing of step 4 shows the ears sticking up above the top edge. Your ears point down and stay inside the edge. Where is the mistake?',
    ),
    options(
      [bi('На шаге 3: углы согнули вниз, а нужно было вверх, так что вышла собака, а не кошка.', 'In step 3: the corners were bent down instead of up, which makes the dog, not the cat.'), bi('Результат шага 3 нарисован на шаге 4, и расхождение видно сразу после него. Ошибка почти всегда в только что сделанном шаге.', 'The result of step 3 is drawn in step 4, and the difference appears right after it. The mistake is almost always in the step just made.')],
      [bi('На шаге 1: квадрат сложили не по той диагонали, поэтому треугольник смотрит вершиной вбок и уши выходят неровными.', 'In step 1: the square was folded along the wrong diagonal, so the triangle points sideways and the ears come out uneven.'), bi('Квадрат симметричен, и любая диагональ даёт одинаковый треугольник. Ошибка появилась там, где модель впервые разошлась с рисунком.', 'The square is symmetrical, and either diagonal gives the same triangle. The mistake appeared where the model first differed from the drawing.')],
      [bi('Ошибки нет: уши у мордочек можно сложить как угодно, и любая из этих форм всё равно будет считаться кошкой.', 'There is no mistake: the ears of the faces can go either way, and any of these shapes still counts as the cat.'), bi('Направление ушей и отличает кошку от собаки, поэтому схема задаёт его точно.', 'The direction of the ears is exactly what tells the cat from the dog, so the diagram sets it precisely.')],
    ),
    ['origami.diagram-step'],
  ),
];

export const m01Final: Lesson = {
  id: 'origami.diagrams-final',
  block: BLOCK,
  title: bi('Итог модуля: читаем схему без подсказок', 'Module review: reading a diagram without help'),
  summary: bi(
    'Короткий квиз по всему модулю: связать значок с движением, расставить шаги по порядку и найти шаг, на котором модель разошлась со схемой. После него — экзамен модуля.',
    'A short quiz on the whole module: connect a symbol with its movement, put steps in order and find the step where the model parted from the diagram. The module exam comes after it.',
  ),
  introduces: [],
  uses: ['origami.notation', 'origami.valley', 'origami.mountain', 'origami.arrow-mountain', 'origami.diagram-step'],
  tier: 'core',
  minutes: 15,
  sources: src([S1.yrSystem]),
  sections: [
    text(
      'hook',
      'За модуль вы прошли путь от первой складки до пяти моделей на настоящей бумаге. Теперь проверьте, держится ли в голове то, что вы делали руками: в вопросах ниже нет плеера и нет бумаги, только описание шага, и ответ нужно найти, представив движение.',
      'Over this module you went from the first fold to five models on real paper. Now check whether what your hands did has stayed in your head: the questions below have no player and no paper, only a description of a step, and you find the answer by picturing the movement.',
      'hook',
    ),
    quiz('final-quiz', 'origami.q.m01-symbol-motion', 'origami.q.m01-cup-order', 'origami.q.m01-where-wrong'),
    {
      id: 'to-exam',
      kind: 'callout',
      tone: 'note',
      step: 'exit',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'Экзамен состоит из пяти заданий без бумаги: сложить квадрат по описанию на виртуальном листе, прочитать шаг, предсказать результат и по схеме из трёх шагов получить заданное состояние. Чтобы сдать его, нужно набрать 70\u00a0% и решить последнее задание. Если не получится, через сутки можно пересдать с другими вариантами заданий.',
        'The exam has five tasks without paper: fold a square from a description on the virtual sheet, read a step, predict a result, and reach a given state from a three-step diagram. To pass it you need 70\u00a0% and the last task solved. If it does not work out, you can retake it a day later with other variants of the tasks.',
      ),
      action: { label: bi('Перейти к экзамену', 'Go to the exam'), href: '#/exam/origami.exam.m01' },
    },
  ],
};
