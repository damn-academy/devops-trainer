// Module 14, lesson 3 «Реки». A tree with a body: an inner stick between two
// branchings becomes a band of paper, a river, that separates the circles of
// one group of flaps from the other. Living model: fold.design in mode
// rivers with the four-legged H tree, then a packing task.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, mcq, note, options, quiz, src, text } from './kit';
import { M14_SOURCES as S } from './sources';
import { H, H_CORNERS } from './trees';

export const RIVERS_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m14-river-width',
    bi(
      'У зверя передние ноги растут из плеч, задние из таза, все четыре длиной 1, а туловище между плечами и тазом длиной 2. Насколько далеко на листе должны отстоять кончики левой передней и левой задней ноги при масштабе m?',
      'An animal’s front legs grow from the shoulders and the hind legs from the hips, all four of length 1, and the body between shoulders and hips has length 2. How far apart on the sheet must the tips of the left front and left hind legs be at scale m?',
    ),
    options(
      [bi('Не меньше 4m: радиус одного круга m, река шириной 2m и радиус второго круга m.', 'At least 4m: one circle’s radius m, a river 2m wide and the second circle’s radius m.'), bi('Путь по дереву идёт по ноге, по туловищу и по второй ноге: 1 + 2 + 1 = 4.', 'The path along the tree runs along a leg, the body and the second leg: 1 + 2 + 1 = 4.')],
      [bi('Не меньше 2m: это два клапана длины 1.', 'At least 2m: these are two flaps of length 1.'), bi('Сумма радиусов подходит только для клапанов из одной развилки. Здесь между ними туловище, и путь длиннее на его длину.', 'The sum of the radii only works for flaps from one branching. Here the body lies between them, and the path is longer by its length.')],
      [bi('Не меньше 3m: радиусы двух кругов дают 2m, и ещё m добавляет туловище между плечами и тазом.', 'At least 3m: the radii of the two circles give 2m, and the body between shoulders and hips adds another m.'), bi('Туловище в этом звере длины 2, а не 1, поэтому река вдвое шире радиуса ноги.', 'The body of this animal has length 2, not 1, so the river is twice as wide as a leg’s radius.')],
    ),
    ['origami.river'],
  ),
];

export const riversLesson: Lesson = {
  id: 'origami.rivers',
  block: 'origami',
  title: bi('Реки', 'Rivers'),
  summary: bi(
    'Внутренняя палочка дерева, отрезок тела между двумя развилками, превращается на листе в реку: полосу постоянной ширины, которая огибает круги одной группы клапанов и отделяет их от другой. Ширина реки равна длине отрезка тела в масштабе базы, и условие упаковки по путям дерева учитывает её само.',
    'An inner stick of the tree, a stretch of body between two branchings, becomes a river on the sheet: a band of constant width that winds around the circles of one group of flaps and separates them from another. The width of the river equals the length of that stretch of body at the scale of the base, and the packing condition on tree paths accounts for it by itself.',
  ),
  introduces: ['origami.river'],
  uses: ['origami.tree', 'origami.circle-packing', 'origami.scale-of-base', 'origami.uniaxial-base', 'origami.flap'],
  tier: 'core',
  minutes: 30,
  sources: src([S.ods, S.treemaker, S.algorithm]),
  sections: [
    text(
      'hook',
      'Сложите по прошлому уроку зверя с четырьмя ногами из одной развилки, и выйдет существо, у которого все ноги растут из одной точки, как у морской звезды. Чтобы у зверя появилось туловище, передние и задние ноги должны расти из разных мест базы, а между ними должен лечь кусок бумаги длиной в туловище. Этот урок показывает, где на квадрате берётся бумага на туловище.',
      'Fold a four-legged animal by the last lesson and you get a creature whose legs all grow from one point, like a starfish’s. For the animal to have a body, the front and the hind legs must grow from different places of the base, with a piece of paper as long as the body between them. This lesson shows where on the square the paper for the body comes from.',
      'hook',
    ),
    text(
      'idea',
      'Нарисуйте дерево такого зверя: передние ноги растут из развилки «плечи», задние из развилки «таз», и плечи с тазом соединены внутренней палочкой длины 1. Путь от левой передней ноги до левой задней проходит теперь по ноге, по туловищу и по второй ноге, и его длина 1 + 1 + 1 = 3. По правилу прошлого урока кончики этих ног на листе должны отстоять не меньше чем на 3m.\n\nДва круга радиуса m дают только 2m, а оставшееся расстояние m заполняет полоса бумаги, которая обходит круги передних ног и отделяет их от кругов задних. Эту полосу называют [[origami.river|рекой]]. Её ширина равна длине внутренней палочки в масштабе базы, она одинакова по всей длине реки, а сама река может изгибаться, огибая круги. На сложенной базе река становится отрезком оси между плечами и тазом: вся её бумага уходит в туловище.',
      'Draw the tree of such an animal: the front legs grow from the branching “shoulders”, the hind legs from the branching “hips”, and shoulders and hips are joined by an inner stick of length 1. The path from the left front leg to the left hind leg now runs along a leg, the body and the second leg, and its length is 1 + 1 + 1 = 3. By the rule of the last lesson the tips of these legs must be at least 3m apart on the sheet.\n\nTwo circles of radius m give only 2m, and the remaining distance m is filled by a band of paper that goes around the circles of the front legs and separates them from the circles of the hind legs. This band is called a [[origami.river|river]]. Its width equals the length of the inner stick at the scale of the base, it is the same along the whole river, and the river itself may bend as it winds around the circles. On the folded base the river becomes the stretch of axis between shoulders and hips: all its paper goes into the body.',
    ),
    text(
      'one-rule',
      'Хорошая новость в том, что новое правило не нужно. Условие «расстояние между кончиками не меньше m, умноженного на путь по дереву» уже учитывает реки, потому что длина пути включает все внутренние палочки между двумя листьями. Круги и реки — это наглядная картинка того же условия: глядя на неё, проектировщик сразу видит, где бумаги не хватает, а где она остаётся без дела.',
      'The good news is that no new rule is needed. The condition “the distance between tips is at least m times the path along the tree” already accounts for rivers, because the length of a path includes all inner sticks between two leaves. Circles and rivers are a picture of that same condition: looking at it, the designer sees at once where paper is short and where it sits idle.',
    ),
    ...design(
      'look-h',
      { mode: 'rivers', preset: 'lizard', lockTree: false },
      bi(
        'Перед вами дерево ящерицы из практики модуля: голова и передние ноги растут из плеч, задние ноги и хвост из таза. На листе река туловища отделяет круги головы и передних ног от кругов задних ног и хвоста. Измените длину туловища и посмотрите, как меняются ширина реки и масштаб базы.',
        'This is the lizard tree of the module’s practice: the head and front legs grow from the shoulders, the hind legs and the tail from the hips. On the sheet the river of the body separates the circles of the head and front legs from those of the hind legs and tail. Change the length of the body and watch the width of the river and the scale of the base change.',
      ),
      bi(
        'Слева дерево, справа лист. Перетащите конец внутренней палочки на дереве, чтобы изменить длину туловища; река на листе станет шире или уже. Круги на листе перетаскиваются, как в прошлом уроке, а кнопка «Подобрать» заново ищет лучшую расстановку. Щелчок по реке подсвечивает палочку дерева, которой она соответствует.',
        'The tree is on the left, the sheet on the right. Drag the end of the inner stick on the tree to change the length of the body; the river on the sheet gets wider or narrower. Circles on the sheet are dragged as in the last lesson, and the “Fit” button searches for the best arrangement again. A click on the river highlights the stick of the tree it stands for.',
      ),
    ),
    ...design(
      'try-h',
      {
        mode: 'rivers',
        lockTree: true,
        placement: H_CORNERS,
        task: {
          kind: 'pack',
          id: 'origami.m14.pack-h',
          prompt: bi(
            'Зверь с четырьмя ногами длины 1 и туловищем длины 1 стоит ногами в углах листа, масштаб 0,33. Найдите расстановку с масштабом не меньше 0,34.',
            'An animal with four legs of length 1 and a body of length 1 stands with its legs in the corners of the sheet at scale 0.33. Find an arrangement with a scale of at least 0.34.',
          ),
          tree: H,
          minScale: 0.34,
        },
      },
      bi(
        'Ноги в углах — первое, что приходит в голову, но река туловища здесь проходит поперёк листа, и масштаб получается всего 0,33. Подумайте, нельзя ли повернуть зверя так, чтобы река шла по диагонали, где бумаги больше.',
        'Legs in the corners is the first thing that comes to mind, but the river of the body runs across the sheet here, and the scale is only 0.33. Think whether the animal could be turned so that the river runs along a diagonal, where there is more paper.',
      ),
      bi(
        'Перетаскивайте центры кругов. Задача решена, когда масштаб не меньше 0,34 и круги не перекрываются. Если застряли, сдвиньте пару передних ног вдоль нижнего края навстречу друг другу, а пару задних вдоль верхнего.',
        'Drag the circle centres. The task is solved when the scale is at least 0.34 and no circles overlap. If you are stuck, slide the pair of front legs towards each other along the bottom edge, and the pair of hind legs along the top edge.',
      ),
      'try',
    ),
    text(
      'h-why',
      'Лучшая расстановка, которую находит «Подобрать», ставит передние ноги в два угла нижнего края, но не в соседние, а с одной стороны: одна нога в углу, другая сдвинута по краю, и так же сверху. Река туловища ложится косо, по направлению диагонали, и масштаб вырастает примерно до 0,348. Выигрыш около пяти процентов кажется скромным, но так же растёт каждый [[origami.flap|клапан]] и туловище, а значит, и вся модель: из того же листа выйдет зверь крупнее, с более длинными ногами и туловищем.',
      'The best arrangement “Fit” finds puts the front legs on the bottom edge, one in a corner and the other moved along the edge, and the hind legs the same way at the top. The river of the body then runs at a slant, along the direction of the diagonal, and the scale grows to about 0.348. A gain of about five per cent looks modest, but every [[origami.flap|flap]] and the body grow by as much, and so does the whole model: the same sheet gives a larger animal with longer legs and body.',
    ),
    quiz('quiz', 'origami.q.m14-river-width'),
    note(
      'summary',
      'Внутренняя палочка дерева становится на листе рекой: полосой постоянной ширины, равной длине палочки в масштабе базы, которая огибает круги одной группы клапанов и отделяет их от другой. На сложенной базе река уходит в отрезок оси, то есть в тело модели. Отдельного правила для рек не нужно: условие по путям дерева учитывает их само, а картинка кругов и рек помогает увидеть, где бумаги не хватает.',
      'An inner stick of the tree becomes a river on the sheet: a band of constant width, equal to the stick’s length at the scale of the base, that winds around the circles of one group of flaps and separates them from another. On the folded base the river goes into a stretch of the axis, that is, into the body of the model. Rivers need no rule of their own: the condition on tree paths accounts for them, and the picture of circles and rivers helps to see where paper is short.',
    ),
  ],
};
