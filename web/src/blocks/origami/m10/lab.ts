// Module 10, practice on real paper (plan §7, module 10, item 7): square twist,
// four twists, hexagon twist, Miura map, waterbomb tessellation, pleat steps
// and, under «Подробнее», nine twists (120 minutes, so it does not count
// towards finishing the lesson). Each model: fold.player in learn mode with
// the self-check after each step, the self-check of the result and the photo
// check. The lesson's minutes are the sum of the required models' minutes
// from their cards: 30 + 60 + 45 + 50 + 60 + 15 = 260.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { BLOCK, NB, paperModel, text } from './kit';
import { M10S, src } from './sources';

export const labTessellations: Lesson = {
  id: 'origami.m10.lab-tessellations',
  block: BLOCK,
  title: bi('Практика: тесселяции на бумаге', 'Practice: tessellations on paper'),
  summary: bi(
    'Шесть тесселяций на настоящей бумаге, от ступенек до бомбочковой тесселяции, и сетка из девяти поворотов для тех, у кого есть два свободных часа. Каждую модель можно смотреть по шагам в трёх измерениях, сверять с эталоном после каждого шага и в конце сфотографировать.',
    'Six tessellations on real paper, from pleat steps to the waterbomb tessellation, and a grid of nine twists for those with two free hours. Each model can be watched step by step in three dimensions, checked against the reference after every step and photographed at the end.',
  ),
  introduces: [],
  uses: ['origami.grid', 'origami.twist-fold', 'origami.square-twist', 'origami.tessellation', 'origami.miura-ori', 'origami.waterbomb-tessellation', 'origami.pleat', 'origami.collapse', 'origami.precrease'],
  tier: 'core',
  minutes: 260,
  sources: src([M10S.langTwists, M10S.miuraWiki]),
  sections: [
    text(
      'hook',
      'hook',
      'Возьмите тонкую бумагу, которая хорошо держит складку: обычную бумагу для оригами, кальку или тонкую упаковочную бумагу. Для первых моделей хватит квадратов со стороной 15–25' + NB + 'см, для сеток из нескольких поворотов нужен лист не меньше 25' + NB + 'см, а для карты Миуры — лист в пропорции А4. Все модели этого урока — геометрические узоры, и все начинаются с сетки, поэтому первые десять минут каждой модели уйдут на то, чтобы наметить сгибы, а настоящее складывание начнётся потом.\n\nУ каждой модели есть плеер. Он ведёт вас по шагам и после каждого шага спрашивает, похожа ли ваша бумага на эталон, а если нет, показывает ошибки, которые на этом шаге делают чаще всего. Когда модель готова, сверьте её с эталоном ещё раз и, если хотите, сфотографируйте: камера телефона покажет поверх снимка контур эталона. Модели идут по возрастанию сложности, и проходить их лучше по порядку.',
      'Take thin paper that holds a crease well: ordinary origami paper, tracing paper or thin wrapping paper. For the first models squares with a 15–25' + NB + 'cm side will do, grids of several twists need a sheet of at least 25' + NB + 'cm, and the Miura map needs a sheet in A4 proportions. All the models of this lesson are geometric patterns, and all of them start with a grid, so the first ten minutes of each model go into precreases, and the real folding starts after that.\n\nEach model has a player. It takes you through the steps and after each one asks whether your paper looks like the reference and, if not, shows the mistakes most often made at that step. When the model is finished, check it against the reference once more and, if you like, photograph it: the phone camera lays the reference outline over the picture. The models go from simpler to harder, and it is best to take them in order.',
    ),
    text(
      'steps',
      'practice',
      'Начните со ступенек. Это гармошка из первого урока модуля, у которой между узкими складками оставлены широкие гладкие полосы, и лист становится рельефной лестницей. На этой модели рука привыкает складывать ступеньку так, чтобы узкая полоса ложилась точно под широкую, а без этого не сложится ни один поворот.',
      'Start with the pleat steps. This is the accordion from the first lesson of the module with wide flat bands left between narrow pleats, and the sheet becomes a relief staircase. This model trains your hand to fold a pleat so that the narrow strip lies exactly under the wide one, and without that no twist will fold.',
    ),
    ...paperModel('pleat-steps', 'pleat-steps'),
    text(
      'twist',
      'practice',
      'Квадратный поворот складывают на сетке 8×8. После сетки нужно провести четыре короткие складки вокруг центра, которые образуют ромб, а потом сложить все складки сразу: ромб повернётся на четверть оборота, а четыре ступеньки лягут вокруг него вертушкой. Если ромб не поворачивается, проверьте, что каждая ступенька начинается точно у угла ромба, а не у соседней точки сетки.',
      'The square twist is folded on an 8×8 grid. After the grid come four short creases round the centre that make a diamond, and then all creases are folded at once: the diamond turns a quarter turn, and four pleats lie round it like a pinwheel. If the diamond does not turn, check that every pleat starts exactly at a corner of the diamond, not at the neighbouring grid point.',
    ),
    ...paperModel('square-twist', 'square-twist'),
    text(
      'four',
      'practice',
      'Сетка из четырёх поворотов — тесселяция из третьего урока. Перед складыванием отметьте карандашом центры четырёх поворотов и стрелками направление каждого: соседи по стороне закручены в разные стороны, соседи по диагонали — в одну. Складывайте повороты по одному, начиная с угла, и не разглаживайте уже сложенные: сложенная мозаика уменьшится до половины стороны листа.',
      'The grid of four twists is the tessellation of the third lesson. Before folding, mark the centres of the four twists in pencil and the direction of each with an arrow: neighbours across a side turn opposite ways, diagonal neighbours turn the same way. Fold the twists one at a time, starting from a corner, and do not flatten the ones already folded: the folded mosaic will shrink to half the side of the sheet.',
    ),
    ...paperModel('square-twist-2x2', 'square-twist-2x2'),
    text(
      'hexagon',
      'practice',
      'Шестиугольный поворот складывают на шестиугольном листе с треугольной сеткой. Устроен он так же, как квадратный: шесть ступенек отходят от сторон шестиугольника в центре наискосок, и когда их складывают вместе, шестиугольник поворачивается, а ступеньки ложатся вокруг него звездой. Треугольную сетку складывать дольше, чем квадратную, потому что складки идут в трёх направлениях.',
      'The hexagon twist is folded on a hexagonal sheet with a triangular grid. It works like the square one: six pleats leave the sides of the hexagon at the centre at a slant, and when they are folded together, the hexagon turns and the pleats lie round it like a star. A triangular grid takes longer to fold than a square one, because its creases run in three directions.',
    ),
    ...paperModel('hexagon-twist', 'hexagon-twist'),
    text(
      'miura',
      'practice',
      'Карту Миуры складывают из листа в пропорции А4, например из обычного листа офисной бумаги. Сначала лист делят поперёк на равные полосы, потом вдоль листа складывают зигзаги, которые на каждой поперечной складке меняют направление, а затем сжимают лист сразу вдоль и поперёк. Чтобы раскрыть готовую карту, потяните за два противоположных угла, а чтобы сложить, сведите их обратно.',
      'The Miura map is folded from a sheet in A4 proportions, an ordinary sheet of office paper for example. First the sheet is divided across into equal strips, then zigzags that change direction at every cross crease are folded along the sheet, and then the sheet is squeezed lengthwise and crosswise at once. To open the finished map, pull two opposite corners, and to fold it, bring them back together.',
    ),
    ...paperModel('miura-map', 'miura-map'),
    text(
      'waterbomb',
      'practice',
      'Бомбочковая тесселяция вместе с сеткой из четырёх поворотов — самые долгие из обязательных моделей урока, по часу на каждую. После сетки в каждой клетке складывают обе диагонали, потом горизонтальные складки делают горами, а диагональные долинами, и складывают лист ряд за рядом, начиная с нижнего. Каждая клетка становится маленькой бомбочкой, и в конце лист сжимается в упругую ткань из пирамидок.',
      'The waterbomb tessellation and the grid of four twists are the longest of the required models, an hour each. After the grid, both diagonals of every cell are folded, then the horizontal creases are made mountains and the diagonal ones valleys, and the sheet is collapsed row by row, starting from the bottom. Every cell becomes a small waterbomb, and in the end the sheet shrinks into a springy fabric of pyramids.',
    ),
    ...paperModel('waterbomb-tess', 'waterbomb-tess'),
    {
      ...text(
        'nine',
        'practice',
        'Сетка из девяти поворотов на сетке 12×12 — самая трудная модель модуля, на неё уходит около двух часов. Двенадцать делений начинаются с деления на трети способом Хаги, а дальше лист делят пополам. Девять поворотов чередуются, как клетки шахматной доски, и складывать их лучше по одному, начиная с угла, следя, чтобы соседние вращались в разные стороны, как шестерёнки.',
        'The grid of nine twists on a 12×12 grid is the hardest model of the module and takes about two hours. Twelve divisions start with thirds by the Haga method, and then the sheet is halved. The nine twists alternate like the squares of a chessboard, and they are best folded one at a time, starting from a corner, making sure neighbours turn opposite ways, like gears.',
      ),
      detail: true,
    },
    ...paperModel('nine', 'square-twist-3x3', true),
    text(
      'more',
      'exit',
      'Если хочется ещё, в каталоге тесселяций есть модели, которые продолжают этот урок. Треугольный поворот складывают на шестиугольном листе, и в центре у него поворачивается треугольник. Ромбический поворот показывает, что центром поворота может быть и ромб. Ёлочка — один столбец вершин складки Миуры, самый короткий путь к её зигзагу, а гармошка из первого урока и квадратная складка Миуры на 4 на 8 параллелограммов помогут набить руку перед картой. Итоговый урок модуля идёт следующим.',
      'If you want more, the tessellations section of the catalogue has models that continue this lesson. The triangle twist is folded on a hexagonal sheet, and a triangle turns at its centre. The rhombus twist shows that a rhombus can be the centre of a twist too. The chevron is one column of Miura vertices, the shortest way to its zigzag, and the accordion from the first lesson and the square Miura fold of 4 by 8 parallelograms will train your hand before the map. The closing lesson of the module comes next.',
    ),
  ],
};
