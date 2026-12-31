// Practice lesson of module 13 (origami.m13.practice): a series of six
// constructions that mix the moves of the module without saying which
// lesson each comes from. The learner picks the operations; the engine
// accepts any route and compares the fold count with the reference.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S13, src13 } from './sources';
import { construct, howto, txt } from './shared';
import { PRACTICE_TASKS } from './tasks';

export const m13Practice: Lesson = {
  id: 'origami.m13.practice',
  block: 'origami',
  title: bi('Практика: построения складыванием', 'Practice: constructions by folding'),
  summary: bi(
    'Шесть задач, в которых приёмы модуля перемешаны: центр квадрата, вершина равностороннего треугольника, угол в 15°, срез восьмиугольника и доли сторон. Какой приём нужен, решаете вы сами.',
    'Six tasks in which the moves of the module are mixed: the centre of the square, the apex of an equilateral triangle, a 15° angle, the octagon’s corner cut and fractions of sides. You decide which move each needs.',
  ),
  introduces: [],
  uses: ['origami.huzita-justin', 'origami.o1', 'origami.o2', 'origami.o3', 'origami.o4', 'origami.o5', 'origami.haga-theorems', 'origami.ruler-compass-limits'],
  tier: 'core',
  minutes: 25,
  sources: src13([S13.hhAxioms, S13.hull, S13.mathFolding], [S13.ruMathFolding, S13.hhAxioms, S13.hull]),
  sections: [
    txt(
      'hook',
      'Мастер, который размечает лист для новой модели, не думает о номерах операций: он видит, что нужна треть стороны, угол в 15° или срез под восьмиугольник, и выбирает складку, которая это даст. В уроках модуля каждая задача стояла рядом с приёмом, которому она учила. Здесь подсказки урока нет, и задачи перемешаны так, как они встречаются на настоящем листе.',
      'A folder marking a sheet for a new model does not think in operation numbers: they see that a third of a side, a 15° angle or an octagon’s corner cut is needed and choose the fold that gives it. In the lessons of the module each task stood next to the move it taught. Here the lesson gives no hint, and the tasks are mixed the way they come up on a real sheet.',
      'hook',
    ),
    howto(
      'howto',
      'Задачи идут по одной, и следующая открывается, когда решена предыдущая. Цель показана бледным контуром, и к ней подходит любой путь. После решения движок показывает, сколько складок потратили вы и сколько нужно эталонному решению: если у вас вышло больше, попробуйте найти путь короче: так вы научитесь видеть, какая операция даёт сразу две нужные линии. Подсказки открываются по одной.',
      'The tasks come one at a time, and the next opens when the previous one is solved. The goal is shown as a pale outline, and any route to it counts. After solving, the engine shows how many folds you used and how many the reference solution needs: if you used more, try to find a shorter route: this teaches you to see which operation gives two of the lines you need at once. Hints open one at a time.',
    ),
    construct('series', PRACTICE_TASKS),
    txt(
      'next',
      'Если все шесть задач решены, переходите к итоговому уроку модуля: в нём короткое повторение по всем семи урокам и рассказ о том, чем займётся следующий модуль.',
      'If all six tasks are solved, go on to the final lesson of the module: it has a short review of all seven lessons and tells you what the next module is about.',
      'exit',
    ),
  ],
};
