// Lesson 3 of module 1 «Опорные точки и предварительные складки» (plan §7,
// module 1, lesson 3). Why point-to-point folds are accurate; the free sheet
// with landmarks shown (a fold snaps when a corner lands on a landmark); the
// virtual task «two diagonals and two middle lines as precreases»; a square
// from a rectangular sheet.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { BLOCK, howto, mcq, options, quiz, sheet, task, text } from './kit';
import { S1, src } from './sources';

export const LANDMARKS_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.landmark-why',
    bi(
      'Шаг схемы просит сложить квадрат пополам, совместив нижний край с верхним. Почему так получится точнее, чем если сгибать посередине на глаз?',
      'A step asks you to fold a square in half by laying the bottom edge on the top edge. Why is this more accurate than bending it in the middle by eye?',
    ),
    options(
      [bi('Края и углы видно и чувствуется пальцами, и когда они совпали, сгиб сам ложится на середину.', 'Edges and corners can be seen and felt, and once they meet the fold falls on the middle by itself.'), bi('Глаз плохо оценивает середину, но хорошо видит, совпали ли два края. Поэтому складку задают тем, что с чем совместить, а линия сгиба получается сама.', 'The eye judges a middle badly but sees well whether two edges meet. That is why a fold is set by what to lay on what, and the fold line follows by itself.')],
      [bi('Так быстрее, а точность на первых сгибах не важна, потому что неровность всё равно исчезнет на следующих шагах.', 'It is faster, and accuracy does not matter in the first folds, because any unevenness disappears in the later steps anyway.'), bi('Точность важна с первого шага: ошибка на миллиметр в начале к концу сложной модели вырастает в сантиметры.', 'Accuracy matters from the first step: an error of a millimetre at the start grows into centimetres by the end of a complex model.')],
      [bi('Так бумага меньше мнётся.', 'It creases the paper less.'), bi('Бумага мнётся одинаково при любом способе сгибать: число складок то же самое. Выигрыш здесь в точности.', 'The paper creases the same either way: the number of folds is the same. The gain is accuracy.')],
    ),
    ['origami.landmark'],
  ),
  mcq(
    'origami.q.precrease-purpose',
    bi(
      'Модель начинается с того, что лист складывают пополам по обеим диагоналям и обеим средним линиям и каждый раз разворачивают. Зачем это нужно, если форма листа не меняется?',
      'A model starts with folding the sheet in half along both diagonals and both middle lines, unfolding it each time. Why, if the shape of the sheet does not change?',
    ),
    options(
      [bi('Следы размечают лист: центр и середины сторон становятся видны, и по ним потом складывают точно.', 'The creases mark up the sheet: the centre and the middles of the sides become visible, and later folds are made accurately from them.'), bi('Предварительные складки дают опорные точки и линии, а лист по готовым следам потом легко собирается в базовую форму.', 'Precreases give reference points and lines, and the sheet later collapses easily along the ready creases.')],
      [bi('Чтобы размягчить бумагу.', 'To soften the paper.'), bi('Бумага от этого не становится мягче. Следы нужны как разметка: по ним видно, где центр и середины сторон.', 'The paper does not get softer. The creases serve as marks: they show where the centre and the middles of the sides are.')],
      [bi('Ни зачем: это традиция старых японских книг, которую современные схемы сохраняют по привычке, и её вполне можно пропускать.', 'For no reason: it is a tradition of old Japanese books that modern diagrams keep out of habit, so you may safely skip it and save a few minutes on every model.'), bi('Без этих следов следующие шаги придётся делать на глаз, и модель выйдет кривой или не сложится вовсе.', 'Without these creases the following steps have to be done by eye, and the model comes out crooked or does not fold at all.')],
    ),
    ['origami.precrease', 'origami.landmark'],
  ),
  mcq(
    'origami.q.square-from-a4',
    bi(
      'У вас лист офисной бумаги, а модель складывают из квадрата. Как получить квадрат без линейки?',
      'You have a sheet of office paper, and the model is folded from a square. How do you get a square without a ruler?',
    ),
    options(
      [bi('Положить короткий край на длинный, чтобы получился треугольник, а лишнюю полосу отогнуть и отрезать или оторвать по сгибу.', 'Lay the short edge on the long edge so that a triangle forms, then fold the extra strip over and cut or tear it off along the crease.'), bi('Короткая сторона ложится на длинную, и сложенный треугольник отмеряет квадрат со стороной, равной короткому краю.', 'The short side lies on the long one, and the folded triangle measures off a square whose side equals the short edge.')],
      [bi('Сложить лист пополам по длинной стороне.', 'Fold the sheet in half along its long side.'), bi('Половина листа А4 снова получается прямоугольником, а не квадратом.', 'Half an A4 sheet is a rectangle again, not a square.')],
      [bi('Отогнуть уголок, приложить лист к краю стола, чтобы проверить прямой угол, и на глаз отрезать всё лишнее, что выступает за будущий квадрат.', 'Turn down a corner, hold the sheet against the edge of the table to check the right angle, and cut off whatever sticks out beyond the square by eye.'), bi('На глаз квадрат получается неровным, а неровный квадрат портит модель с первых шагов. Короткий край, положенный на длинный, отмеряет квадрат точно.', 'By eye the square comes out uneven, and an uneven square spoils the model from the first steps. The short edge laid on the long one measures off the square exactly.')],
    ),
    ['origami.square-from-rect'],
  ),
];

export const landmarks: Lesson = {
  id: 'origami.landmarks',
  block: BLOCK,
  title: bi('Опорные точки и предварительные складки', 'Reference points and precreases'),
  summary: bi(
    'Точная складка получается тогда, когда её задают опорными точками: углами, краями, серединами сторон и следами прежних складок. Предварительные складки размечают лист такими точками, а квадрат из прямоугольного листа отмеряется одной складкой короткого края на длинный.',
    'A fold is accurate when it is set by reference points: corners, edges, the middles of sides and the creases of earlier folds. Precreases mark the sheet with such points, and a square is measured off a rectangular sheet with one fold of the short edge onto the long one.',
  ),
  introduces: ['origami.landmark', 'origami.square-from-rect'],
  uses: ['origami.precrease', 'origami.valley', 'origami.crease', 'origami.notation'],
  tier: 'core',
  minutes: 25,
  sources: src([S1.yrSystem, S1.langAxioms, S1.huzitaAxioms], [S1.ruOrigami, S1.langAxioms]),
  sections: [
    text(
      'hook',
      'Сложите журавля из квадрата, у которого первая складка ушла на два миллиметра в сторону, и к двадцатому шагу клювы и крылья разъедутся, а последние складки не захотят ложиться. Ошибки в оригами не исчезают, а накапливаются, потому что каждая следующая складка строится по предыдущим. Поэтому опытные мастера складывают медленно в начале и почти никогда не сгибают на глаз.\n\nВ этом уроке вы узнаете, как задавать складку так, чтобы она получалась точной сама: совмещать угол с углом, край с краем, угол со следом. А в конце научитесь делать квадрат из обычного офисного листа, чтобы складывать модели курса из любой бумаги.',
      'Fold a crane from a square whose first fold went two millimetres astray, and by step twenty the beak and the wings will drift apart and the last folds will refuse to lie flat. In origami, errors do not vanish but add up: every fold is built on the ones before it. That is why experienced folders go slowly at the start and almost never fold by eye.\n\nIn this lesson you will learn to set a fold so that it comes out accurate by itself: by laying a corner on a corner, an edge on an edge, a corner on a crease. At the end you will learn to make a square from an ordinary office sheet, so that you can fold the course models from any paper.',
      'hook',
    ),
    text(
      'points',
      'Хорошая схема никогда не говорит «согните здесь». Она говорит, что с чем совместить: нижний угол с верхним, левый край со средней линией, угол с точкой, где пересекаются два следа. Такие точки и линии называют [[origami.landmark|опорными]]. Опорные точки — это углы листа, середины сторон, центр, а также точки, где следы складок пересекаются друг с другом или с краем. Опорными линиями служат края листа и следы прежних складок.\n\nЗадавать складку опорными точками выгодно, потому что глаз плохо оценивает расстояния, зато точно видит, совпали ли два угла или легли ли рядом два края. Совместите угол с углом, прижмите их пальцем и только потом проглаживайте сгиб от этого места к краям: линия сгиба сама окажется там, где нужно. На схемах опорную точку часто отмечают кружком, а стрелка складки ведёт точно к ней.\n\nМатематики описали, какие складки можно сделать, совмещая точки и линии, и насчитали семь таких операций. Их называют аксиомами Хузиты — Жюстина, и все схемы этого курса построены из них. Подробно о них пойдёт речь в модуле о построениях, а пока достаточно знать, что любая складка курса задаётся опорными точками, а не на глаз.',
      'A good diagram never says “fold here”. It says what to lay on what: the bottom corner on the top one, the left edge on the middle line, a corner on the point where two creases cross. Such points and lines are called [[origami.landmark|reference]] points and lines. Reference points are the corners of the sheet, the middles of the sides, the centre, and the points where creases cross each other or an edge. Reference lines are the edges and the creases.\n\nSetting a fold by reference points pays off because the eye judges distances badly but sees exactly whether two corners meet or two edges lie side by side. Lay a corner on a corner, hold them with a finger and only then crease the fold from that spot out to the edges: the fold line will end up where it should by itself. Diagrams often mark a reference point with a small circle, and the arrow of the fold leads exactly to it.\n\nMathematicians have described which folds can be made by laying points and lines on each other and counted seven such operations. They are called the Huzita–Justin axioms, and every diagram of this course is built from them. The module on constructions covers them in detail; for now it is enough to know that every fold of the course is set by reference points, not by eye.',
    ),
    text(
      'precreases',
      'Где взять опорные точки в середине листа, если там нет ни углов, ни краёв? Их создают заранее [[origami.precrease|предварительными складками]], которые делают и сразу разворачивают. Сложите квадрат пополам по одной диагонали и разверните, потом по другой: в центре листа следы пересекутся, и это пересечение станет опорной точкой. Сложите пополам «книжкой», совместив нижний край с верхним, и разверните, потом совместите левый край с правым: появятся две средние линии, а на краях отметятся их середины.\n\nЭти четыре следа, две диагонали и две средние линии, — самая частая разметка в оригами. С неё начинается половина базовых форм следующего модуля, и каждый раз они складываются тем легче, чем точнее сделаны следы.',
      'Where do reference points in the middle of the sheet come from, if there are no corners or edges there? They are made in advance with [[origami.precrease|precreases]], which you fold and unfold straight away. Fold the square in half along one diagonal and unfold, then along the other: the creases cross in the centre of the sheet, and the crossing becomes a reference point. Fold the sheet in half like a book, bottom edge to top edge, and unfold, then left edge to right edge: two middle lines appear, and their ends mark the middles of the sides.\n\nThese four creases, two diagonals and two middle lines, are the most common marking in origami. Half the bases of the next module start from it, and each of them collapses the more easily, the more accurately the creases were made.',
    ),
    text(
      'look-intro',
      'На виртуальном листе ниже видны опорные точки: углы, середины сторон и центр, если он уже отмечен следами. Попробуйте сложить лист так, чтобы угол лёг точно на одну из них. Когда угол подходит к опорной точке, лист «прилипает» к ней, и линия сгиба подсвечивается: так движок показывает складку, заданную опорными точками. Если отпустить угол в стороне от точек, складка тоже получится, но линия ляжет где придётся, и это хорошо видно на развёрнутом листе.',
      'The virtual sheet below shows reference points: the corners, the middles of the sides and the centre, once creases have marked it. Try folding the sheet so that a corner lands exactly on one of them. When a corner comes near a reference point, the sheet snaps to it and the fold line lights up: this is how the engine shows a fold set by reference points. If you let go of the corner away from the points, the fold still happens, but the line falls anywhere, and the opened sheet shows it clearly.',
      'look',
    ),
    howto(
      'look-howto',
      'Тяните угол или край листа и следите за кружками опорных точек: когда угол оказывается рядом с кружком, кружок загорается и угол притягивается к нему. Кнопка «Развернуть» показывает все следы на листе, «Сначала» возвращает чистый лист.',
      'Drag a corner or an edge of the sheet and watch the circles of the reference points: when the corner comes near a circle, the circle lights up and the corner is drawn to it. The “Unfold” button shows every crease on the sheet, “Start over” gives a clean sheet back.',
    ),
    sheet('landmarks-sheet', { start: 'square', free: true, show: ['landmarks', 'crease'] }),
    text(
      'try-intro',
      'Теперь разметьте лист сами. Задание засчитывается, когда на развёрнутом квадрате есть четыре следа: обе диагонали и обе средние линии. Порядок складок и направление, долиной или горой, проверка не учитывает.',
      'Now mark the sheet yourself. The task counts as done when the opened square carries four creases: both diagonals and both middle lines. The check ignores the order of the folds and whether each was a valley or a mountain.',
      'try',
    ),
    task('try-precreases', {
      start: 'square',
      goal: { creases: ['any:diag-a', 'any:diag-b', 'any:mid-h', 'any:mid-v'] },
      prompt: bi('Сделайте предварительные складки по обеим диагоналям и обеим средним линиям.', 'Precrease both diagonals and both middle lines.'),
      hints: [
        bi('Начните с диагонали: угол к противоположному углу, сгиб, развернуть.', 'Start with a diagonal: corner to the opposite corner, crease, unfold.'),
        bi('Средняя линия получается, когда край кладут на противоположный край. Не забудьте развернуть лист после каждой складки.', 'A middle line forms when an edge is laid on the opposite edge. Remember to unfold the sheet after each fold.'),
      ],
    }),
    text(
      'rect',
      'Бумагу для оригами продают квадратами, но дома чаще есть офисная бумага формата А4. Квадрат из неё получается одной складкой. Положите лист вертикально и опустите верхний край на левый, так чтобы верхний правый угол лёг на левый край: сложенная часть станет прямоугольным треугольником, а снизу останется полоска. Отогните полоску по нижнему краю треугольника, проведите по сгибу ногтем несколько раз в обе стороны и аккуратно оторвите её или отрежьте ножницами. Разверните треугольник, и у вас [[origami.square-from-rect|квадрат]] со стороной, равной короткому краю листа, уже со следом одной диагонали.\n\nИз листа А4 так получается квадрат со стороной 21' + '\u00a0' + 'см. Для первых моделей это удобный размер, а офисная бумага плотнее бумаги для оригами, поэтому каждую складку на ней проглаживайте с нажимом.',
      'Origami paper is sold in squares, but at home office paper is more common, A4 or Letter. A square is made from it with one fold. Hold the sheet upright and bring the top edge down onto the left edge, so that the top right corner lands on the left edge: the folded part becomes a right triangle, and a strip remains below it. Fold the strip over along the bottom edge of the triangle, run a fingernail along the fold several times in both directions, and tear the strip off carefully or cut it with scissors. Open the triangle, and you have a [[origami.square-from-rect|square]] whose side equals the short edge of the sheet, already carrying the crease of one diagonal.\n\nFrom an A4 sheet this gives a square with a side of 21' + '\u00a0' + 'cm, and from a Letter sheet 21.6' + '\u00a0' + 'cm. It is a convenient size for the first models; office paper is heavier than origami paper, so crease every fold firmly.',
    ),
    text(
      'exit-intro',
      'Теперь у вас есть всё, чтобы сложить первые модели: вы знаете две складки, читаете значки схемы, задаёте складку опорными точками, размечаете лист следами и можете сделать квадрат из любого прямоугольного листа. Следующий урок — практика: стаканчик, шапка и кораблик, тюльпан, мордочки собаки и кошки на настоящей бумаге.',
      'You now have everything you need for the first models: you know the two folds, read diagram symbols, set a fold by reference points, mark a sheet with creases and can make a square from any rectangular sheet. The next lesson is practice: a cup, a hat and a boat, a tulip, and the faces of a dog and a cat on real paper.',
      'exit',
    ),
    quiz('exit-quiz', 'origami.q.landmark-why', 'origami.q.precrease-purpose', 'origami.q.square-from-a4'),
  ],
};
