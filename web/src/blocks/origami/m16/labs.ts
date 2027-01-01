// Module 16, practice lessons on real paper: «Один разрез» (a star by the
// catalogue model, a snowflake from a twelfth of a circle, the number 2027
// digit by digit with the creases from the living model) and «Открытка-
// раскладушка» (the catalogue model, then a staircase of one's own design).

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { design, note, player, selfcheck, src, text } from '../m14/kit';
import { M16_SOURCES as S } from './sources';

export const labOneCut: Lesson = {
  id: 'origami.m16.lab-one-cut',
  block: 'origami',
  title: bi('Практика: звезда, снежинка и «2027» одним разрезом', 'Practice: a star, a snowflake and “2027” with one cut'),
  summary: bi(
    'Вы вырезаете одним разрезом восьмилучевую звезду по схеме из каталога, шестилучевую снежинку и цифры года, складки для которых строит модель из урока о теореме.',
    'You cut out with one cut an eight-pointed star by a catalogue diagram, a six-pointed snowflake and the digits of the year, whose creases the model of the theorem lesson builds.',
  ),
  introduces: [],
  uses: ['origami.fold-and-cut-theorem', 'origami.straight-skeleton'],
  tier: 'core',
  minutes: 40,
  sources: src([S.foldcut, S.ddl98], [S.foldcut, S.ddl98]),
  sections: [
    text(
      'intro',
      'Для практики понадобятся несколько листов тонкой бумаги размером 15 на 15\u00a0см, острые ножницы, карандаш и линейка. Тонкая бумага важна: после складывания под ножницами окажется от шести до двенадцати слоёв, и толстый лист сдвинется, а разрез получится неровным. Сначала вы сложите звезду по схеме, где все складки уже найдены, затем снежинку, а в конце цифры года, складки для которых построите сами.',
      'For the practice you will need a few sheets of thin paper 15 by 15\u00a0cm, sharp scissors, a pencil and a ruler. Thin paper matters: after folding, there will be six to twelve layers under the scissors, and a thick sheet would shift and the cut come out ragged. First you will fold the star by a diagram in which all creases are already found, then the snowflake, and at the end the digits of the year, whose creases you will build yourself.',
      'practice',
    ),
    player('star-player', 'origami.model.star-cut'),
    selfcheck('star-check', 'origami.model.star-cut'),
    text(
      'snowflake',
      'Снежинку складывают из той же симметрии, что звезду, только лучей шесть. Сложите квадрат пополам по диагонали, затем треугольник ещё раз пополам, чтобы наметить середину длинной стороны. От этой середины разделите угол 180° на три равные части по 60°: загните сначала правую часть, затем левую поверх неё, выравнивая края на глаз так, чтобы получился острый клин без выступов. Сложите клин ещё раз пополам вдоль его оси, и у вас в руках будет одна двенадцатая круга.\n\nТеперь проведите карандашом одну прямую поперёк клина: от точки на одном краю к точке на другом, не перпендикулярно оси, а под наклоном. Разрежьте по линии и разверните нижнюю часть. Каждая складка клина отразила разрез, как зеркало, поэтому одна прямая превратилась в двенадцать отрезков, и вместе они образуют шестилучевую звезду. Чем сильнее наклон разреза, тем острее лучи.',
      'The snowflake is folded from the same kind of symmetry as the star, only with six points. Fold the square in half along the diagonal, then fold the triangle in half once more to mark the middle of the long side. From that middle, divide the 180° angle into three equal parts of 60°: fold the right part over first, then the left part on top of it, lining the edges up by eye so that you get a sharp wedge with nothing sticking out. Fold the wedge in half once more along its axis, and you hold one twelfth of a circle.\n\nNow draw one straight line across the wedge with the pencil: from a point on one edge to a point on the other, not perpendicular to the axis but at a slant. Cut along the line and unfold the lower part. Every crease of the wedge reflected the cut like a mirror, so one straight line turned into twelve segments, and together they form a six-pointed star. The steeper the slant of the cut, the sharper the points.',
      'practice',
    ),
    text(
      'snow-hex',
      'Квадрат делится на шесть равных углов только на глаз, а у шестиугольного листа все нужные линии уже есть: они проходят через центр и через вершины или середины сторон. Ниже снежинка из шестиугольника из новогоднего модуля, сложенная точно; вырезать шестиугольник из квадрата можно по линейке и транспортиру.',
      'A square divides into six equal angles only by eye, while a hexagonal sheet already has every line you need: they pass through the centre and through the vertices or the side middles. Below is the hexagon snowflake from the New Year module, folded exactly; you can cut a hexagon out of a square with a ruler and a protractor.',
      'practice',
    ),
    player('snow-player', 'origami.model.snowflake-cut-hexagon'),
    ...design(
      'digits',
      { mode: 'cut', shape: 'free', task: { kind: 'cut', id: 'origami.m16.t-cut-digit', prompt: bi('Нарисуйте цифру 2 или 7 одним многоугольником не меньше чем из восьми сторон и постройте её складки.', 'Draw the digit 2 or 7 as one polygon with at least eight sides and build its creases.'), minSides: 8, convex: false } },
      bi(
        'Цифры года несимметричны, и складки для них проще всего построить на модели. Нарисуйте цифру 2 угловатой, из прямых отрезков, как на табло электронных часов, и постройте её скелет и перпендикуляры. Затем перерисуйте узор карандашом на лист той же пропорции, сложите по нему и разрежьте по одной прямой. То же сделайте для цифры 7.',
        'The digits of the year are not symmetric, and their creases are easiest to build on the model. Draw the digit 2 angular, from straight segments, as on the display of a digital clock, and build its skeleton and perpendiculars. Then copy the pattern with a pencil onto a sheet of the same proportions, fold along it and cut along one line. Do the same for the digit 7.',
      ),
      bi(
        'Выберите в списке «Фигура» вариант «Своя» и ставьте вершины цифры щелчками по листу; щелчок по первой вершине замыкает фигуру. Переключатель «Горы и долины» раскрашивает складки так, как их нужно складывать, а переключатель «Сетка» накладывает клетки, по которым удобно переносить узор на бумагу.',
        'Pick “My own” in the “Shape” list and place the digit’s vertices by clicking on the sheet; a click on the first vertex closes the shape. The “Mountains and valleys” switch colours the creases the way they have to be folded, and the “Grid” switch lays squares over the sheet that make it easy to copy the pattern onto paper.',
      ),
      'practice',
    ),
    text(
      'zero',
      'Ноль в виде прямоугольной рамки модель не строит, потому что у рамки есть окно, а модель работает с одной фигурой без дыр. Теорема дыры разрешает, и для рамки складки легко найти рассуждением. Нарисуйте рамку посередине листа и сложите лист пополам по вертикали и по горизонтали, совмещая края рамки: теперь перед вами четверть рамки в форме уголка. Сложите уголок по биссектрисе его угла, чтобы внешний и внутренний углы рамки легли на линию сгиба. Осталась полоска, у которой внешний и внутренний края параллельны. Согните её вдоль средней линии, положив внешний край на внутренний, и разрежьте по этому общему краю: из листа выпадет окно, а рамка отделится от полей одним движением.',
      'The model does not build a zero in the form of a rectangular frame, because the frame has a window, and the model works with one shape without holes. The theorem allows holes, and the creases for the frame are easy to find by reasoning. Draw the frame in the middle of the sheet and fold the sheet in half vertically and horizontally, matching the edges of the frame: now you have a quarter of the frame in the shape of a corner. Fold the corner along the bisector of its angle, so that the outer and the inner corner of the frame lie on the fold. What remains is a strip whose outer and inner edges are parallel. Fold it along its midline, laying the outer edge onto the inner one, and cut along this shared edge: the window falls out of the sheet, and the frame comes away from the margins in one motion.',
      'practice',
    ),
    note(
      'done',
      'Если звезда, снежинка и цифры вышли целыми, вы проверили теорему на практике: для каждой фигуры нашёлся способ сложить лист так, чтобы её стороны легли на одну прямую. Неровные края почти всегда означают, что слои сдвинулись перед разрезом: в следующий раз прижмите сложенный лист скрепкой.',
      'If the star, the snowflake and the digits came out whole, you have tested the theorem in practice: for every shape there was a way to fold the sheet so that its sides lay on one line. Ragged edges almost always mean that the layers shifted before the cut: next time hold the folded sheet with a paper clip.',
      'practice',
    ),
  ],
};

export const labPopup: Lesson = {
  id: 'origami.m16.lab-popup',
  block: 'origami',
  title: bi('Практика: открытка-раскладушка', 'Practice: a pop-up card'),
  summary: bi(
    'Вы складываете осьминога из надрезов и складок, делаете открытку-раскладушку с одной ступенькой, а затем проектируете на модели свою лестницу из ступенек и делаете её из бумаги.',
    'You fold a paper octopus from slits and folds, make a pop-up card with one step, then design a staircase of steps of your own on the model and make it from paper.',
  ),
  introduces: [],
  uses: ['origami.kirigami'],
  tier: 'core',
  minutes: 35,
  sources: src([S.kirigamiWiki, S.origamicArch], [S.kirigamiRuWiki, S.origamicArch]),
  sections: [
    text(
      'intro',
      'Для открытки возьмите лист плотной бумаги формата A5 или половину листа A4: тонкая бумага не удержит ступеньки, и они просядут. Понадобятся ножницы или макетный нож, линейка и карандаш. Сначала сделайте открытку с одной ступенькой, чтобы руки запомнили, как выдавливается ступенька, а потом спроектируйте свою.',
      'For the card take a sheet of thick paper of size A5 or half a sheet of A4: thin paper will not hold the steps, and they will sag. You will need scissors or a craft knife, a ruler and a pencil. First make a card with one step so that your hands learn how a step is pushed out, then design your own.',
      'practice',
    ),
    text(
      'octopus',
      'Разминка перед открыткой — осьминог из каталога, в котором разрезы и складки работают вместе, как в любом киригами. Квадрат складывают пополам, у сгиба скругляют голову, отогнув углы назад, а нижнюю половину надрезают через оба слоя семью разрезами до середины высоты. Получаются восемь полосок, и каждую отгибают в свою сторону ногой. Ножницы здесь не вырезают фигуру, а делят лист на части, которые потом складываются по отдельности.',
      'A warm-up before the card is the octopus from the catalogue, in which cuts and folds work together, as in any kirigami. The square is folded in half, the head is rounded at the fold by folding the corners behind, and the lower half is slit through both layers with seven cuts up to half its height. That gives eight strips, and each is folded out to its own side as a leg. The scissors here do not cut out a shape: they divide the sheet into parts that are then folded one by one.',
      'practice',
    ),
    player('octopus-player', 'origami.model.octopus', 'build'),
    text(
      'one-step',
      'Начните с одной ступеньки. Сложите лист пополам поперёк и, не разворачивая, сделайте от сгиба два параллельных надреза длиной 3\u00a0см на расстоянии 4\u00a0см друг от друга. Отогните полоску между надрезами вперёд и назад по линии, соединяющей концы надрезов, чтобы наметить складку, и разверните открытку до прямого угла. Продавите полоску внутрь: её середина уйдёт от сгиба, и полоска встанет ступенькой из двух граней, вертикальной и горизонтальной. Закройте открытку и прогладьте: ступенька должна сложиться внутрь без заломов. Глубина ступеньки равна месту второго сгиба, а высота — длине надреза минус эта глубина, и в живой модели ниже это видно на ползунках.',
      'Start with one step. Fold the sheet in half crosswise and, without unfolding it, make two parallel cuts 3\u00a0cm long from the fold, 4\u00a0cm apart. Fold the strip between the cuts forwards and back along the line joining the ends of the cuts to crease it, and open the card to a right angle. Push the strip inwards: its middle moves away from the fold, and the strip stands up as a step of two faces, a vertical and a horizontal one. Close the card and press it: the step must fold inside without creasing. The depth of the step equals where the second fold is, and its height equals the cut length minus that depth, and the living model below shows this on its sliders.',
      'practice',
    ),
    ...design(
      'own-stairs',
      { mode: 'kirigami', scene: 'popup-steps' },
      bi(
        'Теперь спроектируйте лестницу из трёх ступенек, каждая из которых опирается на предыдущую. На модели видно, что каждая новая пара надрезов делается на полоске предыдущей ступеньки и что высота и глубина каждой ступеньки вместе равны длине её надреза. Подберите размеры так, чтобы лестница помещалась в закрытую открытку и не выступала за её край.',
        'Now design a staircase of three steps, each resting on the one before. The model shows that each new pair of cuts is made on the strip of the previous step and that each step’s height and depth together equal the length of its cut. Choose the sizes so that the staircase fits in the closed card and does not stick out beyond its edge.',
      ),
      bi(
        'Ползунок «Раскрытие» открывает открытку. Кнопка «Добавить ступеньку» ставит новую пару надрезов на верхнюю ступеньку, а ползунки на каждой ступеньке меняют длину надреза и место сгиба. Если открытка не закрывается, ступенька, которая упирается в край, подсвечивается красным.',
        'The “Opening” slider opens the card. The “Add a step” button puts a new pair of cuts on the top step, and the sliders on each step change the cut length and the bend position. If the card does not close, the step that hits the edge is highlighted in red.',
      ),
      'practice',
    ),
    note(
      'done',
      'Перенесите размеры с модели на бумагу: отметьте надрезы карандашом на развёрнутой открытке, разрежьте, а затем выдавите ступеньки по очереди, начиная с нижней. Если ступенька перекашивается, значит, надрезы вышли не параллельными; проверьте их линейкой.',
      'Transfer the sizes from the model to paper: mark the cuts with a pencil on the unfolded card, cut them, then push the steps out one by one, starting with the lowest. If a step skews, the cuts came out not parallel; check them with a ruler.',
      'practice',
    ),
  ],
};
