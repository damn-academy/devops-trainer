// Module 15, lesson 4 «Прививка». Insert a strip along a grid line into a
// finished crease pattern: both halves shift unchanged, the strip becomes an
// extra pleat. Scales, toes, textures and paper for a colour change come from
// this. Living model with a goal: fold.design mode graft.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, multi, note, quiz, src, text } from '../m14/kit';
import { M15_SOURCES as S } from './sources';

export const GRAFT_QUIZ: QuizItem[] = [
  multi(
    'origami.q.m15-graft',
    bi(
      'В узор сеточной базы ящерицы вставили вертикальную полосу шириной в одну клетку. Что из этого верно?',
      'A vertical strip one cell wide was inserted into the crease pattern of the lizard’s grid base. Which of these are true?',
    ),
    [
      { id: 'a', text: bi('Узор слева и справа от полосы не изменился, он только раздвинулся.', 'The pattern left and right of the strip has not changed; it has only moved apart.'), correct: true, why: bi('Прививка сдвигает обе половины узора целиком.', 'Grafting shifts both halves of the pattern as a whole.') },
      { id: 'b', text: bi('В сложенной базе появилась лишняя складка-ступенька.', 'The folded base has gained an extra pleat.'), correct: true, why: bi('Полоса складывается в ступеньку и прячется в базе.', 'The strip folds into a pleat and hides inside the base.') },
      { id: 'c', text: bi('Лист перестал быть квадратным, если полосу не убрать с другой стороны.', 'The sheet is no longer square unless a strip is taken off elsewhere.'), correct: true, why: bi('Полоса удлиняет лист по одной оси; квадрат возвращают второй полосой поперёк или пересчётом сетки.', 'The strip lengthens the sheet along one axis; the square is restored by a second strip across or by rescaling the grid.') },
      { id: 'd', text: bi('Все клапаны стали длиннее.', 'All flaps have become longer.'), why: bi('Длина клапанов не меняется: лишняя бумага уходит в ступеньку, а не в клапаны.', 'The flap lengths do not change: the extra paper goes into the pleat, not into the flaps.') },
    ],
    ['origami.grafting'],
  ),
];

export const graftingLesson: Lesson = {
  id: 'origami.grafting',
  block: 'origami',
  title: bi('Прививка', 'Grafting'),
  summary: bi(
    'Прививка вставляет в готовую схему сгибов полосу бумаги вдоль линии сетки. Обе половины схемы сдвигаются без изменений, а полоса складывается в лишнюю ступеньку. Так на модели появляются чешуя, пальцы и узоры, а также запас бумаги для смены цвета, и проект для этого не нужно придумывать заново.',
    'Grafting inserts a strip of paper into a finished crease pattern along a grid line. Both halves of the pattern shift unchanged, and the strip folds into an extra pleat. That is how scales, toes and textures appear on a model, as well as spare paper for a colour change, without inventing the design anew.',
  ),
  introduces: ['origami.grafting'],
  uses: ['origami.box-pleating', 'origami.pleat-flap', 'origami.flap', 'origami.crease-pattern', 'origami.pleat'],
  tier: 'core',
  minutes: 25,
  sources: src([S.ods2]),
  sections: [
    text(
      'hook',
      'Ящерица из прошлого урока складывается, но выглядит гладкой, как резиновая игрушка. Хочется, чтобы по спине шёл ряд чешуек, а на каждой лапе было по три пальца. Перепроектировать модель ради этого жалко: раскладка клапанов уже удачная. Прививка позволяет добавить такие детали, не трогая того, что уже работает.',
      'The lizard of the previous lesson folds, but it looks smooth, like a rubber toy. You want a row of scales along its back and three toes on each foot. Redesigning the model for that would be a pity: the [[origami.flap|flap]] layout is already good. Grafting lets you add such details without touching what already works.',
      'hook',
    ),
    text(
      'idea',
      'Представьте, что [[origami.crease-pattern|схема сгибов]], или развёртка, нарисована на листе, и вы разрезали лист по одной линии сетки, раздвинули половины и вклеили между ними полосу новой бумаги. Узор слева и справа остался прежним, а на полосе нужно провести сгибы так, чтобы она сложилась в ступеньку и спряталась в базе. Если полоса пересекает [[origami.flap|клапан]], клапан получает лишнюю пару слоёв, из которой потом складывают палец или шип; если полоса проходит вдоль спины, [[origami.pleat|ступенька]] выходит наружу рядом с другими и превращается в чешую.\n\nНастоящую бумагу при этом, конечно, не режут: [[origami.grafting|прививку]] делают на чертеже, а складывают уже увеличенный лист с новым узором. Роберт Ланг описывает этот приём в «Origami Design Secrets» как способ добавлять в базу детали поверхности. Сетка здесь особенно удобна: полоса шириной в целое число клеток сохраняет все остальные сгибы на линиях сетки.',
      'Imagine the [[origami.crease-pattern|crease pattern]] drawn on a sheet: you cut the sheet along one grid line, move the halves apart and glue a strip of new paper between them. The pattern on the left and on the right stays as it was, and on the strip you draw creases so that it folds into a [[origami.pleat|pleat]] and hides in the base. If the strip crosses a flap, the flap gains an extra pair of layers from which a toe or a spike is folded later; if the strip runs along the back, the pleat comes out beside the others and becomes a scale.\n\nReal paper is not cut, of course: [[origami.grafting|grafting]] is done on the drawing, and the enlarged sheet with the new pattern is what gets folded. Robert Lang describes the technique in “Origami Design Secrets” as a way to add surface detail to a base. The grid is especially convenient here: a strip a whole number of cells wide keeps every other crease on the grid lines.',
    ),
    text(
      'cost',
      'У прививки есть цена. Полоса удлиняет лист по одной оси, и если модель складывается из квадрата, вторую полосу вставляют поперёк или пересчитывают сетку, а значит, масштаб базы немного уменьшается. Каждая ступенька также добавляет слои, поэтому полосы делают узкими, в одну-две клетки, и ставят только там, где деталь видна.',
      'Grafting has a price. The strip lengthens the sheet along one axis, and if the model is folded from a square, a second strip is inserted across or the grid is rescaled, so the scale of the base shrinks a little. Every pleat also adds layers, so strips are kept narrow, one or two cells, and placed only where the detail shows.',
    ),
    ...design(
      'try-graft',
      {
        mode: 'graft',
        preset: 'lizard',
        grid: 16,
        task: {
          kind: 'graft',
          id: 'origami.m15.t-graft-scales',
          prompt: bi('Вставьте в узор ящерицы две полосы шириной в одну клетку так, чтобы на спине появились две чешуйки.', 'Insert two strips one cell wide into the lizard’s pattern so that two scales appear on its back.'),
          strips: 2,
          width: 1,
        },
      },
      bi(
        'Ниже узор сеточной базы ящерицы. Вставьте в него две полосы шириной в одну клетку поперёк спины и посмотрите, как сдвигается узор и где в сложенной базе появляются новые ступеньки. Сравните размер листа до прививки и после.',
        'Below is the crease pattern of the lizard’s grid base. Insert two strips one cell wide across the back and watch how the pattern shifts and where new pleats appear in the folded base. Compare the size of the sheet before and after grafting.',
      ),
      bi(
        'Щёлкните по линии сетки, чтобы вставить по ней полосу; ширина полосы задаётся ползунком. Новые сгибы полосы подсвечены. Справа показана сложенная база, и в ней выделены ступеньки, которые дала каждая полоса. Повторный щелчок по полосе убирает её.',
        'Click a grid line to insert a strip along it; the slider sets the strip width. The strip’s new creases are highlighted. The folded base is shown on the right, with the pleats each strip produced marked. Clicking a strip again removes it.',
      ),
      'try',
    ),
    quiz('quiz', 'origami.q.m15-graft'),
    note(
      'summary',
      'Прививка вставляет в узор полосу вдоль линии сетки: обе половины узора сдвигаются без изменений, а полоса складывается в лишнюю ступеньку. Полоса поперёк клапана даёт ему лишние слои для пальцев и шипов, полоса вдоль спины — чешую. Цена прививки — удлинённый лист, немного меньший масштаб и лишние слои.',
      'Grafting inserts a strip into the pattern along a grid line: both halves of the pattern shift unchanged, and the strip folds into an extra pleat. A strip across a flap gives it extra layers for toes and spikes, a strip along the back gives scales. The price is a longer sheet, a slightly smaller scale and extra layers.',
    ),
  ],
};
