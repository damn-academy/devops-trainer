// The final lesson of module 4, origami.m04.final: the module quiz (plan §10:
// 4–6 items of at least two kinds, at least one application item) and the
// link to the module exam (exam.ts).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { M, src } from './sources';
import { mcq, options, text } from './shared';

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'origami.q.m04-final-match',
    kind: 'match',
    prompt: bi('Сопоставьте модель модуля с приёмом, на котором она держится.', 'Match each model of the module with the technique it rests on.'),
    pairs: [
      { id: 'lucky', left: bi('звезда удачи', 'the lucky star'), right: bi('полоска, завязанная в пятиугольник', 'a strip knotted into a pentagon') },
      { id: 'four', left: bi('четырёхлучевая звезда', 'the four-point star'), right: bi('углы квадрата к центру, кончики наружу', 'the square’s corners to the centre, tips out') },
      { id: 'cut', left: bi('вырезанная снежинка', 'the cut snowflake'), right: bi('клин в 30° и прямые разрезы сквозь все слои', 'a 30° wedge and straight cuts through all layers') },
      { id: 'envelope', left: bi('конверт для подарка', 'the gift envelope'), right: bi('угол, заправленный под клапан', 'a corner tucked under a flap') },
    ],
    concepts: ['origami.strip-folding', 'origami.hexagon-from-square', 'origami.fold-and-cut-practice', 'origami.lock'],
  },
  {
    id: 'origami.q.m04-final-hexagon-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги, которые дают из квадрата клин для шестилучевой снежинки.', 'Put in order the steps that turn a square into the wedge of a six-armed snowflake.'),
    steps: [
      { id: 'halve', text: bi('сложить квадрат пополам', 'fold the square in half') },
      { id: 'sixty', text: bi('построить у середины сгиба два луча под 60° от опорных точек', 'build two rays at 60° from the middle of the fold, using landmarks') },
      { id: 'roll', text: bi('свернуть лист по лучам в клин в 60°', 'roll the sheet along the rays into a 60° wedge') },
      { id: 'again', text: bi('сложить клин пополам, чтобы получился клин в 30°', 'fold the wedge in half to get a 30° wedge') },
      { id: 'cut', text: bi('сделать разрез и развернуть', 'make the cut and unfold') },
    ],
    concepts: ['origami.hexagon-from-square', 'origami.fold-and-cut-practice'],
  },
  mcq(
    'origami.q.m04-final-apply',
    bi('Нужно вырезать снежинку с восемью одинаковыми частями: четыре луча, у каждого две зеркальные половины. Каким должен быть клин?', 'You need to cut a snowflake with eight identical parts: four arms, each with two mirrored halves. What wedge do you need?'),
    options(
      [bi('Клин в 45°: квадрат складывают пополам, ещё раз пополам и по диагонали.', 'A 45° wedge: the square is folded in half, in half again and along the diagonal.'), bi('Восемь частей укладываются в полный оборот, если каждая занимает 360° / 8 = 45°. Такой клин получается из квадрата одними сгибами пополам, без построения углов.', 'Eight parts fit into a full turn if each takes 360° / 8 = 45°. Such a wedge comes from a square by halving alone, without building angles.')],
      [bi('Клин в 30°, как для обычной снежинки.', 'A 30° wedge, as for an ordinary snowflake.'), bi('Клин в 30° укладывается в оборот двенадцать раз и даёт двенадцать частей, то есть шесть лучей.', 'A 30° wedge fits into a full turn twelve times and gives twelve parts, that is, six arms.')],
      [bi('Клин в 36°, как для пятиугольника.', 'A 36° wedge, as for the pentagon.'), bi('Клин в 36° укладывается в оборот десять раз и даёт десять частей, пятилучевую фигуру.', 'A 36° wedge fits into a full turn ten times and gives ten parts, a five-armed figure.')],
    ),
    ['origami.fold-and-cut-practice'],
  ),
  mcq(
    'origami.q.m04-final-bend',
    bi('Вертикальную бумажную палочку, как у леденца-трости, перегнули по линии под 45° к её краю. Куда теперь смотрит конец палочки?', 'A vertical paper stick, like that of the candy cane, was bent along a line at 45° to its edge. Where does the end of the stick point now?'),
    options(
      [bi('Вбок: перегиб под 45° поворачивает полоску на прямой угол.', 'Sideways: a 45° bend turns the strip through a right angle.'), bi('Край полоски отражается в линии сгиба, а угол между ними 45°, поэтому после сгиба край уходит на 2 × 45° = 90°. Второй такой перегиб разворачивает конец вниз, и получается крючок трости.', 'The edge of the strip is reflected in the fold line, and the angle between them is 45°, so after the fold the edge turns by 2 × 45° = 90°. A second such bend turns the end downwards, giving the hook of the cane.')],
      [bi('Вниз: перегиб разворачивает полоску обратно.', 'Down: the bend turns the strip back.'), bi('Обратно полоску разворачивает перегиб поперёк, под прямым углом к краю. Перегиб под 45° поворачивает её только на прямой угол.', 'A strip is turned back by a bend straight across, at a right angle to the edge. A 45° bend turns it only through a right angle.')],
      [bi('Под 45° вверх: полоска поворачивается ровно на угол перегиба, на 45°.', 'Up at 45°: the strip turns by exactly the angle of the bend, 45°.'), bi('Полоска поворачивается на удвоенный угол между краем и линией сгиба, то есть на 90°, а не на 45°.', 'The strip turns by twice the angle between the edge and the fold line, that is, by 90°, not 45°.')],
    ),
    ['origami.strip-folding'],
  ),
  mcq(
    'origami.q.m04-final-pentagon',
    bi('Почему в пятиугольнике из квадрата каждый луч в 36° строят от опорных точек листа, а не прикладывают к предыдущей складке?', 'Why, in the pentagon from a square, is each 36° ray built from the landmarks of the sheet rather than laid against the previous fold?'),
    options(
      [bi('Скопированный угол переносит ошибку предыдущего, и ошибки складываются: при четырёх углах по 37° пятый выйдет 32°.', 'A copied angle carries over the error of the previous one, and the errors add up: with four angles of 37° the fifth comes out 32°.'), bi('Опорные точки не зависят от предыдущих складок, поэтому ошибка одного луча не переходит на следующий.', 'Landmarks do not depend on earlier folds, so the error of one ray does not pass on to the next.')],
      [bi('Так быстрее.', 'It is quicker.'), bi('Строить от опорных точек дольше, чем прикладывать к предыдущей складке. Так делают ради точности, а не ради скорости.', 'Building from landmarks takes longer than laying against the previous fold. It is done for accuracy, not speed.')],
      [bi('Предыдущая складка мешает сложить следующую.', 'The previous fold gets in the way of the next.'), bi('Складка не мешает; беда в том, что угол, снятый с неё, повторяет её ошибку.', 'The fold does not get in the way; the trouble is that an angle taken from it repeats its error.')],
    ),
    ['origami.pentagon-from-square'],
  ),
];

export const final: Lesson = {
  id: 'origami.m04.final',
  block: 'origami',
  title: bi('Итоги модуля 4: проверка и экзамен', 'Module 4 wrap-up: quiz and exam'),
  summary: bi(
    'Проверка из пяти вопросов занимает около десяти минут и повторяет главное в модуле: углы в 36° и 60° из квадрата, приёмы, из которых складываются звёзды, замок, клин для вырезанной снежинки и перегиб полоски. После проверки урок ведёт к экзамену модуля.',
    'A five-question quiz of about ten minutes that goes over the main points of the module: the 36° and 60° angles from a square, the techniques the stars are folded with, the lock, the wedge of a cut snowflake and the bend of a strip. After the quiz the lesson leads to the module exam.',
  ),
  introduces: [],
  uses: ['origami.pentagon-from-square', 'origami.hexagon-from-square', 'origami.strip-folding', 'origami.lock', 'origami.fold-and-cut-practice', 'origami.garland'],
  tier: 'core',
  minutes: 15,
  sources: src([M.pentagon, M.foldCut, M.snowflake], [M.ruPentagon, M.ruSnowflake]),
  sections: [
    { id: 'quiz', kind: 'quiz', step: 'exit', items: FINAL_QUIZ.map((q) => q.id) },
    text(
      'exam',
      'Когда проверка пройдена, переходите к [экзамену модуля](#/exam/origami.exam.m04). Экзамен рассчитан на 30 минут и состоит из четырёх заданий: вы сложите виртуально клин для пятиугольника, предскажете снежинку по разрезу, прочитаете шаг схемы звезды и ответите на вопрос о построении угла. Предсказание снежинки обязательно, а весь экзамен засчитан, если оно верно и набрано не меньше 70 процентов. Пересдать экзамен можно через сутки, и вариант будет другим.',
      'Once the quiz is passed, go on to the [module exam](#/exam/origami.exam.m04). The exam takes 30 minutes and has four tasks: you fold the wedge for a pentagon virtually, predict a snowflake from a cut, read a step of a star diagram and answer a question on building an angle. The snowflake prediction is mandatory, and the exam is passed when it is right and the total reaches 70 percent. The exam can be retaken after a day, with another variant.',
      'review',
    ),
  ],
};
