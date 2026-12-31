// The exam of module 3, origami.exam.m03 (plan §7 module 3, §10): an
// assembly map, a colouring, reading a step of the unit and, critical, the
// virtual assembly of the cube of six units. Pools give a retake after 24
// hours another variant. The fold tasks go through the exam board of P14
// (exams/adapter.ts): the board mounts each `fold.*` widget in exam mode, and
// the task is a `real` task whose goal reads the widget's result.

import { bi, type Bi } from '../../../core/i18n';
import type { ConceptId, Exam } from '../../../core/types';
import { mcq, options } from './shared';

import { toExam } from '../exams/adapter';
import type { FoldTask } from '../exams/types';

/** A fold task of the exam: the exam board (exams/board.ts) mounts the engine widget in exam mode and reads its `x.fold.result`. */
interface FoldWidgetTask {
  id: string;
  weight: number;
  critical?: boolean;
  pool?: string;
  widget: 'fold.task' | 'fold.predict' | 'fold.assembly';
  props: Record<string, unknown>;
  title: Bi;
  prompt: Bi;
  goal: Bi;
  concepts: ConceptId[];
}
const foldTask = ({ widget, props, critical, pool, ...t }: FoldWidgetTask): FoldTask => ({
  ...t,
  ...(critical ? { critical } : {}),
  ...(pool ? { pool } : {}),
  fold: { widget: 'fold.widget', mount: widget, props },
});

export const M03_EXAM: Exam = toExam({
  id: 'origami.exam.m03',
  block: 'origami',
  title: bi('Экзамен модуля 3: модули, многогранники и раскраска', 'Module 3 exam: units, polyhedra and colouring'),
  intro: bi(
    'Экзамен состоит из пяти заданий и занимает около 30 минут. Вы посчитаете модули по многограннику, разберётесь со сборочной картой и раскраской, прочитаете шаг модуля Сонобе и соберёте куб из шести модулей в 3D. Сборка куба обязательна, а экзамен засчитан, если она выполнена и набрано не меньше 70 процентов. Пересдать можно через сутки, и вариант будет другим.',
    'The exam has five tasks and takes about 30 minutes. You count units by the polyhedron, work through an assembly map and a colouring, read a step of the Sonobe unit and assemble a cube of six units in 3D. The cube is mandatory, and the exam is passed when it is done and the total reaches 70 percent. It can be retaken after a day, with another variant.',
  ),
  minutes: 30,
  pass: 0.7,
  allowedDocs: [],
  tasks: [
    {
      id: 'count-octa',
      weight: 15,
      pool: 'count',
      kind: 'quiz',
      item: mcq(
        'origami.q.m03-exam-count-octa',
        bi('Звезду собирают из модулей Сонобе на октаэдре, ставя пирамиду на каждую грань. У октаэдра шесть вершин, двенадцать рёбер и восемь граней. Сколько модулей нужно?', 'A star of Sonobe units is built on an octahedron, with a pyramid on every face. An octahedron has six vertices, twelve edges and eight faces. How many units are needed?'),
        options(
          [bi('Двенадцать.', 'Twelve.'), bi('Каждый модуль лежит на одном ребре, рёбер двенадцать.', 'Each unit lies on one edge, and there are twelve edges.')],
          [bi('Восемь.', 'Eight.'), bi('Восемь — число пирамид. В каждой три модуля, и каждый модуль служит двум пирамидам: 8 × 3 : 2 = 12.', 'Eight is the number of pyramids. Each has three units, and each unit serves two pyramids: 8 × 3 / 2 = 12.')],
          [bi('Двадцать четыре.', 'Twenty-four.'), bi('Двадцать четыре — число треугольников на поверхности звезды. Каждый модуль даёт два таких треугольника.', 'Twenty-four is the number of triangles on the star’s surface. Each unit gives two of them.')],
        ),
        ['origami.polyhedron-edge-vertex-face', 'origami.assembly-map'],
      ),
    },
    {
      id: 'count-tetra',
      weight: 15,
      pool: 'count',
      kind: 'quiz',
      item: mcq(
        'origami.q.m03-exam-count-tetra',
        bi('Звезду собирают из модулей Сонобе на тетраэдре, ставя пирамиду на каждую грань. У тетраэдра четыре вершины, шесть рёбер и четыре грани. Сколько модулей нужно?', 'A star of Sonobe units is built on a tetrahedron, with a pyramid on every face. A tetrahedron has four vertices, six edges and four faces. How many units are needed?'),
        options(
          [bi('Шесть.', 'Six.'), bi('Каждый модуль лежит на одном ребре, рёбер шесть.', 'Each unit lies on one edge, and there are six edges.')],
          [bi('Четыре.', 'Four.'), bi('Четыре — число пирамид. В каждой три модуля, и каждый модуль служит двум пирамидам: 4 × 3 : 2 = 6.', 'Four is the number of pyramids. Each has three units, and each unit serves two pyramids: 4 × 3 / 2 = 6.')],
          [bi('Двенадцать.', 'Twelve.'), bi('Двенадцать — число треугольников на поверхности звезды. Каждый модуль даёт два таких треугольника.', 'Twelve is the number of triangles on the star’s surface. Each unit gives two of them.')],
        ),
        ['origami.polyhedron-edge-vertex-face', 'origami.assembly-map'],
      ),
    },
    {
      id: 'map',
      weight: 15,
      kind: 'quiz',
      item: mcq(
        'origami.q.m03-exam-map',
        bi('На сборочной карте куба из шести модулей Сонобе квадрат посередине модуля 1 лежит на верхней грани. Куда уходят два клапана этого модуля?', 'On the assembly map of the cube of six Sonobe units the middle square of unit 1 lies on the top face. Where do the two tabs of this unit go?'),
        options(
          [bi('В карманы модулей двух соседних боковых граней, по одному клапану в каждый.', 'Into the pockets of the units of two neighbouring side faces, one tab into each.'), bi('В кубе квадрат модуля даёт грань, а треугольные клапаны загибаются за рёбра и входят в карманы соседних граней.', 'In the cube a unit’s square gives a face, and its triangular tabs bend round the edges into the pockets of the neighbouring faces.')],
          [bi('Оба клапана входят в карман модуля нижней грани.', 'Both tabs go into the pocket of the unit on the bottom face.'), bi('Нижняя грань противоположна верхней и не касается её, поэтому клапаны до неё не достают.', 'The bottom face is opposite the top one and does not touch it, so the tabs cannot reach it.')],
          [bi('Клапаны остаются снаружи и прижимаются к соседним граням, удерживая их трением.', 'The tabs stay outside and press against the neighbouring faces, holding them by friction.'), bi('Клапан, который не вошёл в карман, ничего не держит, и куб развалится. В собранном кубе снаружи видны только гладкие квадраты.', 'A tab that has not gone into a pocket holds nothing, and the cube falls apart. On an assembled cube only the smooth squares are visible from outside.')],
        ),
        ['origami.assembly-map', 'origami.tab-pocket'],
      ),
    },
    {
      id: 'colour-cube',
      weight: 15,
      pool: 'colour',
      kind: 'quiz',
      item: mcq(
        'origami.q.m03-exam-colour-cube',
        bi('Куб из шести модулей собирают из трёх цветов, по два модуля каждого, так, чтобы в каждой вершине сходились три разных цвета. Красный модуль уже стоит на передней грани. Где должен стоять второй красный модуль?', 'A cube of six units is made from three colours, two units of each, so that three different colours meet at every vertex. A red unit already stands on the front face. Where must the second red unit go?'),
        options(
          [bi('На задней грани.', 'On the back face.'), bi('Задняя грань противоположна передней и не сходится с ней ни в одной вершине.', 'The back face is opposite the front one and meets it at no vertex.')],
          [bi('На верхней грани.', 'On the top face.'), bi('Верхняя грань сходится с передней в двух вершинах, и в них красный встретится дважды.', 'The top face meets the front one at two vertices, and red would appear twice at them.')],
          [bi('На любой боковой грани.', 'On any side face.'), bi('Боковые грани соседствуют с передней, и правило нарушится в двух вершинах.', 'The side faces are neighbours of the front one, and the rule would break at two vertices.')],
        ),
        ['origami.colouring-rule'],
      ),
    },
    {
      id: 'colour-star',
      weight: 15,
      pool: 'colour',
      kind: 'quiz',
      item: mcq(
        'origami.q.m03-exam-colour-star',
        bi('В звезде из двенадцати модулей трёх цветов каждая пирамида должна показывать три разных цвета. Вы поставили четыре зелёных модуля так, что они обходят октаэдр по кругу, как экватор. Что делать с остальными восемью модулями?', 'In the star of twelve units in three colours every pyramid must show three different colours. You placed four green units so that they run round the octahedron like an equator. What should be done with the other eight units?'),
        options(
          [bi('Разделить их на два пояса по четыре модуля и покрасить каждый пояс своим цветом.', 'Split them into two belts of four units and give each belt its own colour.'), bi('Оставшиеся восемь рёбер октаэдра образуют ещё два пояса, и каждая грань касается каждого пояса одним ребром.', 'The remaining eight edges of the octahedron form two more belts, and every face touches each belt with one edge.')],
          [bi('Чередовать два цвета через один на всех восьми рёбрах.', 'Alternate two colours on all eight edges.'), bi('При чередовании некоторые пирамиды получат два модуля одного цвета, потому что рёбра одной грани не идут по кругу подряд.', 'With alternation some pyramids get two units of the same colour, because the edges of one face do not follow one another round a circle.')],
          [bi('Покрасить все восемь в один цвет.', 'Make all eight one colour.'), bi('Тогда в каждой грани будет два модуля этого цвета, и правило нарушится во всех пирамидах.', 'Then every face has two units of that colour, and the rule breaks in every pyramid.')],
        ),
        ['origami.colouring-rule'],
      ),
    },
    foldTask({
      id: 'read-tuck',
      title: bi('Шаг модуля Сонобе', 'A step of the Sonobe unit'),
      goal: bi('Выбран рисунок, который показывает результат шага.', 'The picture showing the result of the step is chosen.'),
      concepts: ['origami.sonobe-unit'],
      weight: 20,
      pool: 'read',
      widget: 'fold.predict',
      props: { model: 'origami.unit.sonobe', step: 4 },
      prompt: bi('Перед вами модуль Сонобе после третьего шага и значки четвёртого шага. Выберите картинку с результатом шага.', 'Here is the Sonobe unit after step 3 together with the symbols of step 4. Choose the picture of the step’s result.'),
    }),
    foldTask({
      id: 'read-corners',
      title: bi('Шаг модуля Сонобе', 'A step of the Sonobe unit'),
      goal: bi('Выбран рисунок, который показывает результат шага.', 'The picture showing the result of the step is chosen.'),
      concepts: ['origami.sonobe-unit'],
      weight: 20,
      pool: 'read',
      widget: 'fold.predict',
      props: { model: 'origami.unit.sonobe', step: 3 },
      prompt: bi('Перед вами модуль Сонобе после второго шага и значки третьего шага. Выберите картинку с результатом шага.', 'Here is the Sonobe unit after step 2 together with the symbols of step 3. Choose the picture of the step’s result.'),
    }),
    foldTask({
      id: 'cube',
      title: bi('Куб из шести модулей', 'The cube of six units'),
      goal: bi('Все двенадцать клапанов сидят в карманах соседних модулей.', 'All twelve tabs sit in the pockets of neighbouring units.'),
      concepts: ['origami.sonobe-unit', 'origami.tab-pocket', 'origami.assembly-map'],
      weight: 35,
      critical: true,
      widget: 'fold.assembly',
      props: { model: 'origami.model.sonobe-cube-6', mode: 'task' },
      prompt: bi('Соберите куб из шести модулей Сонобе в 3D: поставьте каждый модуль на его грань и вставьте каждый клапан в карман соседа. Задание засчитано, когда все двенадцать клапанов сидят в карманах.', 'Assemble the cube of six Sonobe units in 3D: put each unit on its face and push every tab into a neighbour’s pocket. The task counts when all twelve tabs sit in pockets.'),
    }),
  ],
  explain: [
    {
      id: 'why-holds',
      prompt: bi('Объясните, почему куб из модулей Сонобе держится без клея.', 'Explain why a cube of Sonobe units holds without glue.'),
      keyPoints: [
        bi('клапан каждого модуля входит в карман соседа и держится трением', 'each unit’s tab goes into a neighbour’s pocket and is held by friction'),
        bi('каждый модуль одновременно держит соседей и держится ими', 'each unit holds its neighbours and is held by them at the same time'),
        bi('замки замыкаются в кольцо, и вынуть один модуль, не разжав соседние, нельзя', 'the locks close into a ring, and one unit cannot be taken out without opening its neighbours'),
      ],
    },
  ],
});
