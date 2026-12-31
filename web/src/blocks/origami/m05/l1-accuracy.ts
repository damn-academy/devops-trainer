// Lesson «Точность и опорные точки» (plan §7, М5 п. 1). The living model
// origami.m05.accuracy compares a chain of folds with folds by halving; the
// virtual task folds the blintz from landmarks only.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { foldUnfold, valley } from '../../../engine/fold/ops';
import { O2 } from '../../../engine/fold/axioms';
import { P } from '../../../engine/fold/refs';
import { callout, foldTask, live, mcq, options, quiz, src, text } from './shared';

export const ACCURACY_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m05-chain',
    bi(
      'Полоску длиной 15\u00a0см делят на восемь равных частей. Первую часть отмерили на 1\u00a0мм шире, а каждую следующую складку клали на предыдущую. Насколько короче остальных выйдет последняя часть?',
      'A 15\u00a0cm strip is divided into eight equal parts. The first part was measured 1\u00a0mm too wide, and each next fold was laid onto the previous one. How much shorter than the others will the last part be?',
    ),
    options(
      [bi('На 7\u00a0мм.', 'By 7\u00a0mm.'), bi('Семь частей повторили лишний миллиметр первой, и вся эта лишняя ширина отнята у последней, восьмой части.', 'Seven parts repeated the extra millimetre of the first one, and all that extra width is taken from the last, eighth part.')],
      [bi('На 1\u00a0мм.', 'By 1\u00a0mm.'), bi('Так было бы, если бы ошибся только первый отрезок. Но каждая следующая складка скопировала ширину неточного отрезка, и ошибка сложилась семь раз.', 'That would be so if only the first part were wrong. But each next fold copied the width of the inaccurate part, and the error added up seven times.')],
      [bi('Ни на сколько: ошибка распределится по всем частям.', 'Not at all: the error spreads over all the parts.'), bi('Ошибка распределяется, когда складку кладут между двумя готовыми линиями, как при делении пополам. В цепочке её не с чем усреднить.', 'An error is shared out when a fold goes between two finished lines, as in halving. In a chain there is nothing to average it with.')],
    ),
    ['origami.accuracy'],
  ),
  mcq(
    'origami.q.m05-reference',
    bi(
      'Какая из двух складок точнее: «загните угол примерно на треть» или «загните угол к центру, найденному пересечением диагоналей»?',
      'Which of two folds is more accurate: “fold the corner about a third of the way” or “fold the corner to the centre found where the diagonals cross”?',
    ),
    options(
      [bi('Вторая.', 'The second.'), bi('У неё есть опорная точка, которую видно на бумаге: угол кладут на пересечение складок, и рука не гадает.', 'It has a reference point you can see on the paper: the corner goes onto the crossing of creases, and the hand does not have to guess.')],
      [bi('Обе одинаковы, если складывать аккуратно.', 'Both are the same if you fold carefully.'), bi('Аккуратность не заменяет ориентира. Без точки, к которой кладут угол, каждый человек и каждый раз сложит немного по-своему.', 'Care does not replace a landmark. Without a point to put the corner on, every person, every time, folds a little differently.')],
      [bi('Первая, потому что в ней меньше действий.', 'The first, because it has fewer actions.'), bi('Число действий не говорит о точности. Диагонали складывают один раз, и потом от них строят много точных складок.', 'The number of actions says nothing about accuracy. The diagonals are folded once, and many accurate folds are then built from them.')],
    ),
    ['origami.reference-point'],
  ),
];

export const accuracy: Lesson = {
  id: 'origami.accuracy',
  block: 'origami',
  title: bi('Точность и опорные точки', 'Accuracy and reference points'),
  summary: bi(
    'Ошибка первой складки переходит во все складки, которые от неё строятся, поэтому точная модель начинается с опорных точек и с порядка, в котором их находят.',
    'The error of the first fold passes into every fold built from it, so an accurate model starts with reference points and with the order in which they are found.',
  ),
  introduces: ['origami.reference-point', 'origami.accuracy'],
  uses: ['origami.landmark', 'origami.precrease', 'origami.valley'],
  tier: 'core',
  minutes: 25,
  sources: src(['lang-ods-2011', 'kasahara-omnibus-1988', 'math-paper-folding'], ['lang-ods-2011', 'kasahara-omnibus-1988', 'ru-origami-wiki']),
  sections: [
    text(
      'hook',
      'Лилия получилась кривой, хотя каждый шаг выполнен «как на картинке». Лепестки разной длины, середина съехала вбок, и непонятно, на каком шаге что-то пошло не так. Чаще всего виноваты два миллиметра на третьем шаге: складка, от которой отмеряли все следующие, легла чуть мимо, и к двадцатому шагу эти два миллиметра превратились в сантиметр.\n\nВ этом модуле модели становятся длиннее, а приёмы сложнее, и точность из приятного бонуса превращается в условие, без которого модель не сложится. Поэтому модуль начинается не с нового приёма, а с вопроса, откуда берётся ошибка и как не дать ей вырасти.',
      'The lily came out crooked, although every step was done “like in the picture”. The petals are of different lengths, the middle has slid to one side, and it is unclear where exactly something went wrong. Most often the culprit is two millimetres at step three: the fold from which all the next ones were measured landed slightly off, and by step twenty those two millimetres had become a centimetre.\n\nIn this module models get longer and moves get harder, and accuracy stops being a nice extra and becomes a condition without which the model will not fold. So the module starts not with a new move but with the question of where an error comes from and how to keep it from growing.',
      'hook',
    ),
    text(
      'chain',
      'Вспомните [[origami.landmark|опорные точки]] из первого модуля: угол, середину стороны, пересечение двух складок. Почти каждая складка в схеме кладёт одну такую точку на другую или край на линию. Важно, что эти точки и линии часто созданы предыдущими складками. Если предыдущая складка легла неточно, следующая наследует её ошибку, потому что опирается на неё как на ориентир.\n\nОт того, как складки опираются друг на друга, зависит, растёт ошибка или нет. Если каждая новая складка повторяет ширину предыдущей, как в гармошке, отмеренной от первой полосы, ошибка первой полосы повторяется в каждой следующей и складывается. Если же новая складка ложится посередине между двумя уже готовыми линиями, ошибка делится между соседями и не растёт. Поэтому хорошие схемы находят нужные точки делением пополам и от краёв листа, а не цепочкой от случайной первой складки. Такой набор точек, связанных между собой, мы будем называть [[origami.reference-point|системой опорных точек]]: в нём каждая точка получена из уже точных.',
      'Recall the [[origami.landmark|landmarks]] of the first module: a corner, the midpoint of a side, the crossing of two creases. Almost every fold in a diagram puts one such point onto another or an edge onto a line. What matters is that these points and lines are often created by earlier folds. If an earlier fold landed inaccurately, the next one inherits its error, because it uses that fold as a landmark.\n\nWhether the error grows depends on how the folds rest on each other. If each new fold repeats the width of the previous one, as in an accordion measured from the first strip, the error of the first strip repeats in every next one and adds up. If a new fold goes halfway between two lines that are already there, the error is shared between the neighbours and does not grow. That is why good diagrams find the points they need by halving and from the edges of the sheet, not by a chain from a chance first fold. We will call such a set of linked points a [[origami.reference-point|reference point system]]: in it, every point is derived from points that are already accurate.',
    ),
    text(
      'look-intro',
      'Схема ниже показывает одну полоску длиной 15\u00a0см, то есть сторону обычного квадратика для оригами, которую делят на равные части двумя способами. В верхнем ряду каждую следующую складку кладут на предыдущую, в нижнем каждую новую складку кладут посередине между двумя готовыми. Серые риски отмечают, где складки должны быть, а пунктир показывает, где они оказались. Подпись под полосками называет, насколько ушли складки в каждом способе.',
      'The diagram below shows one strip 15\u00a0cm long, the side of an ordinary origami square, divided into equal parts in two ways. In the top row each next fold is laid onto the previous one; in the bottom row each new fold goes halfway between two finished ones. Grey ticks mark where the folds should be, and dashes show where they ended up. The caption under the strips says how far the folds went off in each way.',
      'look',
    ),
    live('live-accuracy', 'origami.m05.accuracy', bi(
      'Сдвиньте ползунок «Смещение первой складки» на 1\u00a0мм и сравните пунктир с серыми рисками в двух рядах. Затем выберите 16 частей и снова подвиньте ползунок: в верхнем ряду ошибка растёт с числом частей, а в нижнем остаётся не больше первой. При смещении в 3\u00a0мм и 16 частях посмотрите, хватит ли полоски на все части.',
      'Move the slider “Shift of the first fold” to 1\u00a0mm and compare the dashes with the grey ticks in both rows. Then choose 16 parts and move the slider again: in the top row the error grows with the number of parts, while in the bottom row it stays no larger than the first. With a 3\u00a0mm shift and 16 parts, see whether the strip is long enough for all the parts.',
    )),
    quiz('quiz-chain', 'origami.q.m05-chain'),
    text(
      'hands',
      'Кроме порядка складок, точность зависит от рук. Сначала совместите опорные точки и придержите их пальцем, и только потом проглаживайте складку, начиная от прижатого места к краям. Если проглаживать раньше, чем точки совпали, бумага сдвинется под пальцем. Складку, которая понадобится как ориентир, сделайте чёткой, проведя по ней ногтем: размытая складка даёт размытую точку пересечения.\n\nВторой источник ошибки — толщина бумаги. Когда клапан складывают несколько раз, каждый слой огибает предыдущий, и край чуть-чуть не доходит до линии, на которую его кладут. Для тонкой бумаги это доли миллиметра, а для плотной и для моделей с десятком слоёв это уже заметно. Поэтому в многослойных местах край кладут не вплотную к линии, а оставляют совсем маленький зазор на толщину слоёв, а для сложных моделей выбирают тонкую бумагу.',
      'Besides the order of folds, accuracy depends on the hands. First line up the reference points and hold them with a finger, and only then crease, starting from the held spot and working outwards. If you crease before the points meet, the paper slides under your finger. A crease that will serve as a landmark should be sharp, run along it with a fingernail: a blurred crease gives a blurred crossing point.\n\nThe second source of error is the thickness of the paper. When a flap is folded several times, each layer wraps around the previous one, and the edge falls slightly short of the line it is laid on. With thin paper this is a fraction of a millimetre, but with thick paper and in models with a dozen layers it becomes visible. So in places with many layers the edge is laid not tight against the line but with a very small gap for the thickness of the layers, and thin paper is chosen for complex models.',
    ),
    foldTask('task-blintz', {
      id: 'origami.task.m05-blintz',
      prompt: bi(
        'Сложите блинчик только по опорным точкам: сначала сделайте предварительные складки по обеим диагоналям, затем загните все четыре угла к точке, где диагонали пересекаются.',
        'Fold the blintz from reference points only: first precrease both diagonals, then fold all four corners to the point where the diagonals cross.',
      ),
      paper: { shape: 'square', front: 'paper.crimson', back: 'paper.white' },
      goal: {
        ops: [
          foldUnfold({ line: O2(P.corner('bl'), P.corner('tr')), moving: P.corner('bl'), name: 'diag-a' }),
          foldUnfold({ line: O2(P.corner('br'), P.corner('tl')), moving: P.corner('br'), name: 'diag-b' }),
          valley({ line: O2(P.corner('bl'), P.center()), moving: P.corner('bl') }),
          valley({ line: O2(P.corner('br'), P.center()), moving: P.corner('br') }),
          valley({ line: O2(P.corner('tr'), P.center()), moving: P.corner('tr') }),
          valley({ line: O2(P.corner('tl'), P.center()), moving: P.corner('tl') }),
        ],
      },
      hints: [
        bi('Центр квадрата не нужно искать на глаз: он там, где пересекаются две диагональные складки.', 'You do not need to find the centre of the square by eye: it is where the two diagonal creases cross.'),
        bi('Чтобы загнуть угол к центру, перетащите угол на точку пересечения диагоналей; движок сам построит линию сгиба посередине между ними.', 'To fold a corner to the centre, drag the corner onto the crossing of the diagonals; the engine builds the fold line halfway between them.'),
      ],
    }),
    callout(
      'summary',
      'note',
      'Ошибка первой складки переходит в каждую складку, которая на неё опирается. Если складки повторяют друг друга цепочкой, ошибка складывается, а если каждая новая ложится между двумя готовыми линиями, ошибка не растёт. Поэтому точную модель строят от системы опорных точек, совмещают точки до того, как прогладить складку, и учитывают толщину слоёв.',
      'The error of the first fold passes into every fold that rests on it. If folds repeat each other in a chain, the error adds up; if each new fold goes between two finished lines, the error does not grow. So an accurate model is built from a reference point system, the points are lined up before the crease is made, and the thickness of the layers is taken into account.',
      undefined,
      'review',
    ),
    quiz('quiz-reference', 'origami.q.m05-reference'),
  ],
};
