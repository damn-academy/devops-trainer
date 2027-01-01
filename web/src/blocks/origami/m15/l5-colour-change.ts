// Module 15, lesson 5 «Смена цвета». Which side of the paper a flap shows is
// the parity of the layers above it; reversing a flap shows the other side;
// a colour change needs spare paper at the edge, often from a graft. Living
// model: fold.design mode colour on the deer tree.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, mcq, note, options, quiz, src, text } from '../m14/kit';
import { M15_SOURCES as S } from './sources';

export const COLOUR_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m15-colour',
    bi(
      'Лист сложен цветной стороной вниз, а у оленя должны выйти белые рога на тёмной голове. Что нужно сделать с клапанами рогов?',
      'The sheet is folded colour side down, and the deer should get white antlers on a dark head. What has to be done with the antler flaps?',
    ),
    options(
      [bi('Вывернуть клапаны рогов, чтобы наружу вышла обратная сторона бумаги, и заложить для этого запас бумаги у их основания.', 'Reverse the antler flaps so that the back of the paper comes outside, and leave spare paper at their base for it.'), bi('Сторона, которую видно на клапане, зависит от того, сколько раз бумагу в этом месте перевернули. Выворот меняет эту чётность, а запас бумаги нужен, чтобы выворот прошёл по краю, не порвав соседние слои.', 'The side that shows on a flap depends on how many times the paper there has been turned over. A reversal changes that parity, and the spare paper lets the reversal run along the edge without tearing the neighbouring layers.')],
      [bi('Перевернуть всю модель: тогда рога станут белыми, а голова останется тёмной.', 'Turn the whole model over: the antlers become white and the head stays dark.'), bi('Переворот меняет сторону, которую видно, у всей модели сразу: голова тоже станет белой.', 'Turning over changes the visible side of the whole model at once: the head turns white too.')],
      [bi('Ничего: рога сами выйдут белыми, потому что они тоньше головы.', 'Nothing: the antlers will come out white by themselves because they are thinner than the head.'), bi('Толщина клапана не меняет того, какой стороной бумага смотрит наружу.', 'The thickness of a flap does not change which side of the paper faces outward.')],
    ),
    ['origami.colour-change'],
  ),
];

export const colourChangeLesson: Lesson = {
  id: 'origami.colour-change',
  block: 'origami',
  title: bi('Смена цвета', 'Colour change'),
  summary: bi(
    'Сторона бумаги, которую видно на клапане, зависит от того, сколько раз бумагу в этом месте перевернули. Чтобы клапан показал обратную сторону, его выворачивают, а запас бумаги под выворот часто добавляют прививкой. Так у двухцветного листа выходят белые клыки, полосы и глаза.',
    'The side of the paper that shows on a flap depends on how many times the paper there has been turned over. To make a flap show the back, it is reversed, and the spare paper the reversal needs is often added by grafting. That is how two-coloured paper gives white fangs, stripes and eyes.',
  ),
  introduces: ['origami.colour-change'],
  uses: ['origami.grafting', 'origami.box-pleating', 'origami.flap', 'origami.crease-pattern', 'origami.layer', 'origami.outside-reverse'],
  tier: 'core',
  minutes: 25,
  sources: src([S.ods2]),
  sections: [
    text(
      'hook',
      'У вас лист, тёмно-коричневый с одной стороны и белый с другой, и вы складываете оленя. Тело и голова выходят коричневыми, и хочется, чтобы рога и хвостик были белыми, как в жизни. Можно раскрасить их фломастером, но в оригами принято другое решение: сложить модель так, чтобы в нужных местах наружу смотрела белая сторона листа.',
      'You have a sheet that is dark brown on one side and white on the other, and you are folding a deer. The body and the head come out brown, and you want the antlers and the tail to be white, as in life. You could colour them with a marker, but origami has another answer: fold the model so that the white side of the sheet faces outward where it is needed.',
      'hook',
    ),
    text(
      'idea',
      'Какой стороной бумага смотрит на нас в данном месте модели, решает чётность: каждый раз, когда [[origami.layer|слой]] в этом месте переворачивается при складывании, видимая сторона меняется. Поэтому [[origami.colour-change|смена цвета]] требует, чтобы [[origami.flap|клапан]] перевернулся один лишний раз относительно соседей. Самый простой способ — вывернуть клапан наружу, как при наружной обратной складке из второго модуля, но выворот возможен только там, где у края клапана есть свободная бумага. В сеточной базе этот запас обычно берут из прививки: полоса шириной в клетку вдоль основания клапана даёт ему кромку, которую и выворачивают.\n\nПри проектировании смену цвета планируют заранее. На чертеже отмечают клапаны, которые должны показать обратную сторону, и проверяют, есть ли у их края запас бумаги. Если запаса нет, вставляют полосу прививки, а если клапан стоит в углу листа, иногда хватает выворота самого угла.',
      'Which side of the paper faces us at a given place of the model is a matter of parity: every time the [[origami.layer|layer]] there is turned over during folding, the visible side changes. So [[origami.colour-change|a colour change]] needs the [[origami.flap|flap]] to turn over one extra time relative to its neighbours. The simplest way is to reverse the flap outward, as in the [[origami.outside-reverse|outside reverse fold]] of module 2, but a reversal is possible only where there is free paper at the flap’s edge. In a grid base that spare paper usually comes from a graft: a strip one cell wide along the base of the flap gives it an edge to reverse.\n\nColour changes are planned at design time. On the drawing you mark the flaps that must show the back and check whether their edges have spare paper. If they do not, you insert a grafted strip, and if the flap stands in a corner of the sheet, reversing the corner itself is sometimes enough.',
    ),
    ...design(
      'look-colour',
      { mode: 'colour', preset: 'deer', grid: 16 },
      bi(
        'Ниже сеточная база оленя, сложенная из двухцветного листа. Каждый клапан закрашен той стороной бумаги, которую он показывает. Попробуйте сделать рога и хвост белыми, а всё остальное оставить тёмным, и посмотрите, каким клапанам для этого не хватает бумаги.',
        'Below is the grid base of a deer folded from two-coloured paper. Each flap is coloured with the side of the paper it shows. Try to make the antlers and the tail white while everything else stays dark, and see which flaps lack paper for it.',
      ),
      bi(
        'Щелчок по клапану выворачивает его, и клапан меняет цвет. Если выворот невозможен, клапан обводится красным, а строка под листом объясняет, где не хватает бумаги. Слева показана [[origami.crease-pattern|схема сгибов]], или развёртка, и в ней подсвечена область листа, которая уходит в выбранный клапан.',
        'Clicking a flap reverses it, and the flap changes colour. If a reversal is impossible, the flap is outlined in red, and the line below the sheet explains where paper is missing. The [[origami.crease-pattern|crease pattern]] is on the left, with the area of the sheet that goes into the chosen flap highlighted.',
      ),
    ),
    quiz('quiz', 'origami.q.m15-colour'),
    note(
      'summary',
      'Видимая сторона бумаги в каждом месте модели определяется тем, сколько раз слой там перевернули. Смена цвета переворачивает клапан один лишний раз, обычно выворотом, и для выворота у края клапана нужен запас бумаги, который чаще всего даёт прививка. Клапаны со сменой цвета отмечают ещё на чертеже.',
      'The visible side of the paper at every place of a model is set by how many times the layer there was turned over. A colour change turns a flap over one extra time, usually by a reversal, and the reversal needs spare paper at the flap’s edge, most often supplied by a graft. Flaps with a colour change are marked on the drawing already.',
    ),
  ],
};
