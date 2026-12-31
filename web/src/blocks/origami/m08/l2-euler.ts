// Lesson origami.euler «Формула Эйлера» (plan §7, module 8, lesson 2). The
// learner checks V − E + F = 2 on solids in the live model, uses it to find
// the number of edge units from the faces alone, derives the twelve pentagons
// of a football, and sees on the business-card Menger sponge where the
// formula stops working.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, more, options, quiz, solids, text } from './shared';
import { src } from './sources';

export const L2_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.m08-euler-units',
    bi(
      'У выпуклого многогранника 16 треугольных граней и 10 вершин. Вы хотите собрать на нём звезду из модулей Сонобе, по модулю на ребро. Сколько модулей нужно?',
      'A convex polyhedron has 16 triangular faces and 10 vertices. You want to build a Sonobe star on it, one unit per edge. How many units do you need?',
    ),
    options(
      bi('24', '24'),
      [bi('26', '26'), bi('26 — это сумма граней и вершин. По формуле Эйлера рёбер на два меньше: E = V + F − 2 = 10 + 16 − 2 = 24.', '26 is the sum of faces and vertices. By Euler\'s formula there are two fewer edges: E = V + F − 2 = 10 + 16 − 2 = 24.')],
      [bi('48', '48'), bi('48 — это стороны всех треугольников вместе, 16 × 3. Но каждое ребро принадлежит двум граням и посчитано дважды, поэтому рёбер вдвое меньше, 24.', '48 is all the sides of the triangles together, 16 × 3. But each edge belongs to two faces and was counted twice, so there are half as many edges, 24.')],
      [bi('16', '16'), bi('16 — число граней. Модуль Сонобе ложится на ребро, а рёбер у тела из треугольников в полтора раза больше, чем граней.', '16 is the number of faces. A Sonobe unit lies along an edge, and a solid of triangles has one and a half times as many edges as faces.')],
    ),
    ['origami.euler-formula'],
    bi('Это скрученная бипирамида, седьмой из восьми выпуклых дельтаэдров; её модель из 24 модулей есть в каталоге.', 'This is the gyroelongated square bipyramid, the seventh of the eight convex deltahedra; its 24-unit model is in the catalogue.'),
  ),
  mcq(
    'origami.q.m08-euler-sponge',
    bi(
      'У поверхности губки Менгера первого уровня, собранной из 20 кубов, V − E + F = −8. Что это говорит о формуле Эйлера?',
      'For the surface of a level-1 Menger sponge built of 20 cubes, V − E + F = −8. What does this say about Euler\'s formula?',
    ),
    options(
      bi('Формула V − E + F = 2 верна для тел без сквозных дыр; каждая «ручка», которую поверхности добавляют туннели, уменьшает сумму на два.', 'The formula V − E + F = 2 holds for solids without through holes; each handle the tunnels add to the surface lowers the sum by two.'),
      [bi('В подсчёт вкралась ошибка: формула верна для любого многогранника.', 'An error crept into the count: the formula holds for every polyhedron.'), bi('Подсчёт верен. Формула Эйлера с правой частью 2 описывает тела, которые можно раздуть в шар; у губки туннели, и раздуть её в шар без разрывов нельзя.', 'The count is right. Euler\'s formula with 2 on the right describes solids that can be inflated into a ball; the sponge has tunnels, and it cannot be inflated into a ball without tearing.')],
      [bi('Формула работает только для правильных многогранников.', 'The formula works only for regular polyhedra.'), bi('Формула верна для любого выпуклого тела, в том числе для дельтаэдров, кубооктаэдра и «мяча»: в живой модели вы проверили это на нескольких телах.', 'The formula holds for every convex solid, including the deltahedra, the cuboctahedron and the football: you checked it on several solids in the live model.')],
    ),
    ['origami.euler-formula'],
  ),
];

export const L2: Lesson = {
  id: 'origami.euler',
  block: 'origami',
  title: bi('Формула Эйлера: сколько модулей нужно телу', 'Euler\'s formula: how many units a solid needs'),
  summary: bi(
    'У любого выпуклого многогранника вершины минус рёбра плюс грани дают два. По этой формуле число модулей можно найти по одной фотографии тела, и из неё же следует, что у футбольного мяча всегда двенадцать пятиугольников.',
    'For any convex polyhedron, vertices minus edges plus faces make two. This formula gives the number of units from a single photograph of a solid, and it also explains why a football always has twelve pentagons.',
  ),
  introduces: ['origami.euler-formula'],
  uses: ['origami.platonic-solids', 'origami.sonobe-unit', 'origami.polyhedron-edge-vertex-face'],
  tier: 'core',
  minutes: 25,
  sections: [
    text(
      'hook',
      'В книге по модульному оригами вам попалась фотография красивого шара из треугольных пирамидок, и под ней написано только, что граней у основы шестнадцать. Считать рёбра на фотографии бесполезно: половина тела не видна. Тем не менее число модулей находится за минуту, если знать одно соотношение между вершинами, рёбрами и гранями, которое выполняется для любого выпуклого многогранника. Урок показывает такое соотношение на живых телах, учит считать по нему модули и объясняет, почему оно ломается на губке Менгера из визиток.',
      'In a book on modular origami you came across a photograph of a beautiful ball of triangular pyramids, and the caption says only that its base has sixteen faces. Counting edges on the photograph is useless: half of the solid is out of sight. Yet the number of units can be found in a minute if you know one relation between vertices, edges and faces that holds for every convex polyhedron. This lesson shows that relation on live solids, teaches you to count units with it and explains why it breaks on the business-card Menger sponge.',
      'hook',
    ),
    text(
      'formula',
      'В прошлом уроке вы сосчитали вершины, рёбра и грани пяти правильных тел. Если у каждого тела из числа вершин вычесть число рёбер и прибавить число граней, всякий раз получится два: у куба 8 − 12 + 6 = 2, у икосаэдра 12 − 30 + 20 = 2. Это соотношение V − E + F = 2 называют формулой Эйлера, буквы V, E и F взяты из английских слов vertices, edges и faces. Леонард Эйлер опубликовал его в 1758 году, хотя для правильных тел его записал ещё Франческо Мавролико в рукописи 1537 года, которая осталась неизданной; сам Эйлер её строго не доказал, а одно из классических доказательств дал Огюстен Коши в 1811 году. Формула верна не только для правильных многогранников, но и для любого выпуклого тела, и живая модель ниже позволяет проверить это на телах, которые вы будете складывать в этом модуле.',
      'In the previous lesson you counted the vertices, edges and faces of the five regular solids. If for each solid you subtract the number of edges from the number of vertices and add the number of faces, you get two every time: for the cube 8 − 12 + 6 = 2, for the icosahedron 12 − 30 + 20 = 2. This relation, V − E + F = 2, is called Euler\'s formula, with V, E and F for vertices, edges and faces. Leonhard Euler published it in 1758, although for the regular solids Francesco Maurolico had written it down in a manuscript of 1537 that stayed unpublished; Euler himself did not prove it rigorously, and a classic proof was given by Augustin Cauchy in 1811. The formula holds not only for the regular polyhedra but for every convex solid, and the live model below lets you check this on the solids you will fold in this module.',
    ),
    text(
      'look-intro',
      'В живой модели выберите по очереди несколько тел из списка: куб, кубооктаэдр, скрученную бипирамиду, «мяч». Под телом модель показывает V, E, F и значение V − E + F. Смотрите на последнее число: у выпуклых тел оно не меняется, как бы ни менялись остальные. Последней в списке стоит губка Менгера первого уровня; её поверхность модель тоже считает, и результат вас удивит.',
      'In the live model pick several solids from the list in turn: the cube, the cuboctahedron, the gyroelongated bipyramid, the football. Under the solid the model shows V, E, F and the value of V − E + F. Watch the last number: for convex solids it does not change, however much the others change. The last item in the list is the level-1 Menger sponge; the model counts its surface too, and the result will surprise you.',
      'look',
    ),
    howto(
      'look-howto',
      'Выберите тело в списке над холстом; тяните тело мышью или пальцем, чтобы повернуть его. Под холстом показаны числа вершин (V), рёбер (E), граней (F) и сумма V − E + F.',
      'Pick a solid in the list above the canvas; drag it with the mouse or a finger to turn it. Under the canvas you see the numbers of vertices (V), edges (E) and faces (F) and the sum V − E + F.',
    ),
    solids('look', { mode: 'table', solids: ['cube', 'cuboctahedron', 'gyroelongatedBipyramid', 'truncatedIcosahedron', 'dodecahedron', 'menger1'] }),
    text(
      'count-edges',
      'Для складывания формулу удобно читать так: рёбер столько, сколько вершин и граней вместе, минус два. Часто можно обойтись даже без числа вершин. Если все грани тела — треугольники, то у F граней 3F сторон, а каждое ребро — сторона ровно двух граней, поэтому рёбер вдвое меньше: E = 3F / 2. У шара с фотографии шестнадцать треугольных граней, значит, рёбер 24, и модулей Сонобе нужно двадцать четыре; формула Эйлера сразу добавляет, что вершин у него V = E − F + 2 = 10. Так же считают тела из квадратов, пятиугольников и смешанных граней: стороны всех граней складывают и делят пополам.',
      'For folding it is handy to read the formula like this: there are as many edges as vertices and faces together, minus two. Often you do not even need the vertices. If all faces of a solid are triangles, F faces have 3F sides, and every edge is a side of exactly two faces, so there are half as many edges: E = 3F / 2. The ball in the photograph has sixteen triangular faces, so it has 24 edges and needs twenty-four Sonobe units; Euler\'s formula adds at once that it has V = E − F + 2 = 10 vertices. Solids of squares, pentagons and mixed faces are counted the same way: add up the sides of all faces and halve the sum.',
    ),
    text(
      'football',
      'Из той же формулы следует факт, который легко проверить на футбольном мяче. Пусть тело склеено из p пятиугольников и h шестиугольников и в каждой его вершине сходятся три грани, как у мяча. Сторон у граней 5p + 6h, поэтому рёбер вдвое меньше, (5p + 6h) / 2, а вершин втрое меньше, (5p + 6h) / 3, потому что каждая вершина — угол трёх граней. Подставьте это в V − E + F = 2, и шестиугольники сократятся: остаётся p / 6 = 2, то есть пятиугольников всегда ровно двенадцать, а шестиугольников может быть сколько угодно. У «мяча» из каталога, усечённого икосаэдра, двенадцать пятиугольников и двадцать шестиугольников; те же двенадцать пятиугольников есть в каждой молекуле фуллерена, в которой атомы углерода образуют такие же пятиугольники и шестиугольники.',
      'The same formula yields a fact you can check on a football. Let a solid be made of p pentagons and h hexagons, with three faces meeting at every vertex, as on a football. The faces have 5p + 6h sides, so there are half as many edges, (5p + 6h) / 2, and a third as many vertices, (5p + 6h) / 3, because every vertex is a corner of three faces. Put this into V − E + F = 2, and the hexagons cancel out: what remains is p / 6 = 2, so there are always exactly twelve pentagons, while there may be any number of hexagons. The football in the catalogue, the truncated icosahedron, has twelve pentagons and twenty hexagons; the same twelve pentagons are in every fullerene molecule, whose carbon atoms form the same kind of faces.',
    ),
    text(
      'sponge',
      'Губка Менгера в живой модели дала −8. Подсчёт верен, и дело в туннелях: формула Эйлера с двойкой справа описывает тела, которые можно раздуть в шар, не разрывая поверхность, а губку со сквозными туннелями так раздуть нельзя. Каждая сквозная «ручка» уменьшает сумму на два. Туннелей у губки первого уровня три, но они пересекаются в центре, и поверхность губки устроена как каркас из двенадцати рёбер куба, у которого пять независимых сквозных петель; поэтому ручек пять, отсюда 2 − 10 = −8. Поэтому, считая модули для тела с дырами, рёбра нужно пересчитать по одному, а формулу Эйлера применять в общем виде, о котором подробнее рассказывает раздел ниже.',
      'The Menger sponge in the live model gave −8. The count is right, and the tunnels are the reason: Euler\'s formula with two on the right describes solids that can be inflated into a ball without tearing the surface, and a sponge with through tunnels cannot be inflated like that. Every through "handle" lowers the sum by two. The level-1 sponge has three tunnels, but they cross in the centre, and its surface is shaped like a frame of the cube\'s twelve edges, which has five independent loops; so there are five handles, hence 2 − 10 = −8. So when you count units for a solid with holes, count the edges directly and use Euler\'s formula in its general form, described in the section below.',
    ),
    ...more(
      text(
        'genus',
        'В общем виде формула выглядит как V − E + F = 2 − 2g, где g — число ручек поверхности, которое математики называют родом. У шара и любого выпуклого многогранника g = 0, у бублика g = 1 и сумма равна нулю, у поверхности губки Менгера первого уровня g = 5. Число V − E + F называют эйлеровой характеристикой поверхности: оно не зависит от того, как поверхность разбита на грани, поэтому одно и то же тело, нарезанное мелко или крупно, даёт одну и ту же сумму.',
        'In its general form the formula reads V − E + F = 2 − 2g, where g is the number of handles of the surface, which mathematicians call its genus. A ball and every convex polyhedron have g = 0, a ring doughnut has g = 1 and the sum is zero, and the surface of the level-1 Menger sponge has g = 5. The number V − E + F is called the Euler characteristic of the surface: it does not depend on how the surface is divided into faces, so the same solid cut finely or coarsely gives the same sum.',
      ),
    ),
    quiz('exit', ...L2_QUIZ.map((q) => q.id)),
  ],
  sources: src(['wiki-euler-char', 'wiki-fullerene', 'wiki-deltahedron', 'wiki-menger'], ['ru-euler', 'ru-menger']),
};
