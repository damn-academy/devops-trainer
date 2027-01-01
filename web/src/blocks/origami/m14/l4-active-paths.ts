// Module 14, lesson 4 «Активные пути и молекулы». From a packing to a crease
// pattern: touching circles give active paths, the active paths cut the
// square into polygons, and each polygon is filled by a crease molecule —
// the rabbit-ear molecule for a triangle, Lang's universal molecule for more
// sides. Living model: fold.design in mode molecule, the bird base first,
// then the lizard.

import type { Lesson, QuizItem } from '../../../core/types';
import { bi, design, mcq, more, multi, note, options, quiz, src, text } from './kit';
import { M14_SOURCES as S } from './sources';
import { STAR4_CORNERS } from './trees';

export const ACTIVE_QUIZ: QuizItem[] = [
  multi(
    'origami.q.m14-active',
    bi(
      'Четыре клапана длины 1 из одной развилки стоят в углах квадрата, масштаб 0,5. Какие пары клапанов образуют активные пути?',
      'Four flaps of length 1 from one branching stand in the corners of the square, scale 0.5. Which pairs of flaps form active paths?',
    ),
    [
      { id: 'a', text: bi('Каждая пара соседних углов: четыре стороны квадрата.', 'Every pair of neighbouring corners: the four sides of the square.'), correct: true, why: bi('Расстояние 1 равно 0,5 × 2, то есть круги касаются.', 'The distance 1 equals 0.5 × 2, so the circles touch.') },
      { id: 'b', text: bi('Пары противоположных углов: две диагонали квадрата, потому что они длиннее сторон.', 'Pairs of opposite corners: the two diagonals of the square, because they are longer than the sides.'), why: bi('Диагональ ≈ 1,41 больше 0,5 × 2 = 1, круги противоположных углов не касаются, и путь не активен.', 'The diagonal ≈ 1.41 is more than 0.5 × 2 = 1; the circles of opposite corners do not touch, and the path is not active.') },
      { id: 'c', text: bi('Никакие: в углах круги выходят за край листа.', 'None: in the corners the circles overhang the sheet.'), why: bi('Выход круга за край не мешает активности; важно только расстояние между центрами.', 'A circle overhanging the edge does not prevent activity; only the distance between centres matters.') },
    ],
    ['origami.active-path'],
  ),
  mcq(
    'origami.q.m14-rabbit-ear',
    bi(
      'Три клапана образуют активный треугольник. Где в молекуле «заячье ухо» сходятся сгибы-хребты?',
      'Three flaps form an active triangle. Where do the ridge creases of the rabbit-ear molecule meet?',
    ),
    options(
      [bi('В центре вписанной окружности: хребты — биссектрисы углов треугольника.', 'At the centre of the inscribed circle: the ridges are the angle bisectors of the triangle.'), bi('Перпендикуляры из этой точки на стороны попадают в точки касания кругов, поэтому сгибы-шарниры ложатся между клапанами.', 'Perpendiculars from that point to the sides land on the points where the circles touch, so the hinge creases fall between the flaps.')],
      [bi('В центре тяжести треугольника, на пересечении медиан: так каждый клапан получает одинаковую долю бумаги.', 'At the centroid, where the medians cross: that way every flap gets an equal share of the paper.'), bi('Медианы делят стороны пополам, а клапаны разной длины делят стороны неравно; сгибы идут по биссектрисам.', 'Medians cut sides in half, while flaps of different lengths divide sides unequally; the creases run along bisectors.')],
      [bi('В центре описанной окружности.', 'At the centre of the circumscribed circle.'), bi('Эта точка одинаково удалена от вершин, а молекуле нужна точка, одинаково удалённая от сторон.', 'That point is equally far from the vertices, while the molecule needs a point equally far from the sides.')],
    ),
    ['origami.molecule'],
  ),
];

export const activePathsLesson: Lesson = {
  id: 'origami.active-paths',
  block: 'origami',
  title: bi('Активные пути и молекулы', 'Active paths and molecules'),
  summary: bi(
    'Пары кругов, которые касаются, дают активные пути: на сложенной базе бумага вдоль них ложится на ось. Активные пути делят квадрат на многоугольники, и каждый многоугольник заполняет готовый узор сгибов, молекула: для треугольника «заячье ухо», для многоугольников с большим числом сторон — универсальная молекула Роберта Ланга. Из молекул и складывается узор всей базы.',
    'Pairs of touching circles give active paths: on the folded base the paper along them lands on the axis. The active paths cut the square into polygons, and each polygon is filled by a ready-made crease pattern, a molecule: the rabbit ear for a triangle, Robert Lang’s universal molecule for polygons with more sides. The molecules together make the crease pattern of the whole base.',
  ),
  introduces: ['origami.active-path', 'origami.molecule'],
  uses: ['origami.circle-packing', 'origami.river', 'origami.scale-of-base', 'origami.uniaxial-base', 'origami.flap', 'origami.crease-pattern', 'origami.rabbit-ear'],
  tier: 'core',
  minutes: 35,
  sources: src([S.ods, S.algorithm, S.gfa]),
  sections: [
    text(
      'hook',
      'Упаковка кругов говорит, где на листе кончики клапанов, но складывать по кругам нельзя: бумаге нужны прямые сгибы. Между хорошей упаковкой и готовой базой лежит ещё один шаг, и раньше его каждый мастер делал на глаз. В этом уроке вы увидите, как из упаковки получается [[origami.crease-pattern|схема сгибов]], или развёртка, и почему после этого шага базу можно не придумывать, а строить.',
      'A circle packing tells where on the sheet the tips of the flaps are, but you cannot fold along circles: paper needs straight creases. Between a good packing and a finished base lies one more step, and masters used to take it by eye. In this lesson you will see how a packing turns into a [[origami.crease-pattern|crease pattern]] and why after this step a base is built rather than invented.',
      'hook',
    ),
    text(
      'active',
      'Посмотрите на пары кругов, которые касаются друг друга или разделены рекой без зазора. Для них расстояние на листе в точности равно масштабу, умноженному на путь по дереву, то есть условие упаковки выполнено со знаком равенства. Такую пару называют [[origami.active-path|активным путём]]. У активного пути нет никакого запаса: чтобы кончики разошлись на базе на всю длину пути, бумага вдоль отрезка между центрами должна целиком лечь на ось базы. Поэтому отрезки активных путей становятся сгибами оси.\n\nСоедините центры отрезками по всем активным путям, и квадрат разобьётся на многоугольники с вершинами в кончиках клапанов. В хорошей упаковке эти многоугольники выпуклые и вместе покрывают почти весь лист; за их границей остаются разве что уголки бумаги, которые уйдут в базу лишними слоями.',
      'Look at the pairs of circles that touch each other or are separated by a river with no gap. For them the distance on the sheet equals exactly the scale times the path along the tree; the packing condition holds with an equals sign. Such a pair is called an [[origami.active-path|active path]]. An active path has no slack at all: for the tips to spread apart on the base by the whole length of the path, the paper along the segment between the centres must land entirely on the axis of the base. That is why the segments of active paths become axial creases.\n\nJoin the centres with segments along all active paths and the square breaks into polygons whose vertices are the tips of flaps. In a good packing these polygons are convex and together cover almost the whole sheet; outside them only small corners of paper remain, which will go into the base as extra layers.',
    ),
    text(
      'molecules',
      'Каждый многоугольник складывается отдельно, и для этого есть готовые узоры сгибов, которые называют [[origami.molecule|молекулами]]: молекула — небольшой узор сгибов, который складывает один участок модели. Самая простая молекула заполняет треугольник: это знакомое вам «[[origami.rabbit-ear|заячье ухо]]». Три биссектрисы углов треугольника встречаются в центре вписанной окружности и становятся сгибами-хребтами, а из этого центра на каждую сторону опущен перпендикуляр, сгиб-шарнир. Шарниры попадают в точки касания кругов, и это не совпадение: у активного треугольника стороны равны m(L₁ + L₂), m(L₂ + L₃) и m(L₁ + L₃), а вписанная окружность делит стороны как раз на отрезки mL₁, mL₂ и mL₃.\n\nДля четырёхугольника и многоугольников с большим числом сторон Роберт Ланг в 1996 году описал универсальную молекулу. Все стороны многоугольника одновременно сдвигают внутрь на одно и то же расстояние, и вершины ползут по биссектрисам углов, оставляя за собой сгибы-хребты. Длины путей между вершинами при этом уменьшаются, и рано или поздно случается одно из двух. Либо многоугольник стягивается в точку или отрезок, и молекула готова. Либо путь между двумя несоседними вершинами становится активным, и тогда многоугольник распадается по нему на два меньших, каждый из которых сжимают дальше тем же способом. Квадрат четырёх одинаковых клапанов в углах стягивается в точку: его биссектрисы — диагонали, а шарниры идут из центра в середины сторон.',
      'Each polygon is folded on its own, and there are ready-made patterns for that, called [[origami.molecule|crease molecules]]. The simplest molecule fills a triangle: it is the [[origami.rabbit-ear|rabbit ear]] you know. The three angle bisectors of the triangle meet at the centre of the inscribed circle and become ridge creases, and from that centre a perpendicular, a hinge crease, is dropped to each side. The hinges land on the points where the circles touch, and that is no coincidence: an active triangle has sides m(L₁ + L₂), m(L₂ + L₃) and m(L₁ + L₃), and the inscribed circle divides the sides into exactly mL₁, mL₂ and mL₃.\n\nFor quadrilaterals and polygons with more sides Robert Lang described the universal molecule in 1996. All sides of the polygon are moved inward at once by the same distance, and the vertices crawl along the angle bisectors, leaving ridge creases behind. The path lengths between vertices shrink meanwhile, and sooner or later one of two things happens. Either the polygon shrinks to a point or a segment, and the molecule is done. Or the path between two non-neighbouring vertices becomes active, and then the polygon splits along it into two smaller ones, each of which is shrunk further the same way. The square of four equal flaps in the corners shrinks to a point: its bisectors are the diagonals, and the hinges run from the centre to the middles of the sides.',
    ),
    ...design(
      'look-bird',
      { mode: 'molecule', preset: 'star4', placement: STAR4_CORNERS },
      bi(
        'Начнём снова с четырёх клапанов в углах. Модель проводит активные пути, находит многоугольник, сжимает его шаг за шагом и рисует сгибы. Посмотрите, узнаёте ли вы в получившемся узоре сгибы журавлиной базы, а затем включите предпросмотр сложенной базы.',
        'Start again with four flaps in the corners. The model draws the active paths, finds the polygon, shrinks it step by step and draws the creases. See whether you recognise the creases of the crane’s base in the pattern, then switch on the preview of the folded base.',
      ),
      bi(
        'Кнопка ▶ делает следующий шаг построения: активные пути, многоугольники, сжатие, сгибы. Ползунок «Сдвиг сторон» показывает сжатие многоугольника непрерывно. Цвета сгибов: ось — чёрная, хребты — красные, шарниры — синие, расщепления — зелёные. Переключатель «Сложить» показывает тень сложенной базы рядом с деревом. Щелчок по сгибу открывает карточку с его ролью.',
        'The ▶ button takes the next step of the construction: active paths, polygons, shrinking, creases. The “Move the sides” slider shows the shrinking of a polygon continuously. Crease colours: axial black, ridges red, hinges blue, splits green. The “Fold” switch shows the shadow of the folded base next to the tree. A click on a crease opens a card with its role.',
      ),
    ),
    ...design(
      'try-lizard',
      { mode: 'molecule', preset: 'lizard' },
      bi(
        'Теперь ящерица. Сначала нажмите «Подобрать», чтобы получить хорошую упаковку, затем пройдите построение по шагам. Обратите внимание, какие многоугольники получились треугольниками, а какие четырёхугольниками, и где четырёхугольник распался на два.',
        'Now the lizard. First press “Fit” to get a good packing, then go through the construction step by step. Notice which polygons are triangles and which are quadrilaterals, and where a quadrilateral split in two.',
      ),
      bi(
        'Те же кнопки. Если сдвинуть круг после построения, модель перестроит активные пути и сгибы заново; так видно, как от одной упаковки зависит весь узор.',
        'The same buttons. If you move a circle after the construction, the model rebuilds the active paths and creases; this shows how the whole pattern depends on one packing.',
      ),
      'try',
    ),
    text(
      'assign',
      'Остаётся решить, какие сгибы — горы, а какие — долины. Для одноосной базы ответ подсказывает её форма: сгибы оси лежат на одной линии на дне базы, хребты выходят на её края, а шарниры чередуются так, чтобы клапаны можно было поворачивать вокруг оси, как страницы книги. Получившийся узор обязан выполнять теоремы Маэкавы и Кавасаки в каждой вершине, и проверка узоров курса делает это автоматически. Как программа подбирает раскладку гор и долин в общем случае, разбирает следующий урок.',
      'What remains is to decide which creases are mountains and which valleys. For a uniaxial base its shape suggests the answer: axial creases lie on one line along the bottom of the base, ridges come out on its edges, and hinges alternate so that the flaps can be turned around the axis like the pages of a book. The resulting pattern must satisfy the Maekawa and Kawasaki theorems at every vertex, and the course’s pattern check verifies this automatically. How a program chooses mountains and valleys in general is the subject of the next lesson.',
    ),
    ...more(
      text(
        'more-gusset',
        'Когда четырёхугольник распадается по пути между несоседними вершинами, этот путь становится новым сгибом оси внутри многоугольника. В книге Ланга такие сгибы называются гассетами (gusset), по слову, которым портные называют клинья-вставки. Бывает и так, что упаковка оставляет между активными путями непокрытую площадку; тогда к дереву добавляют короткий [[origami.flap|клапан]], круг которого заполняет дыру, или принимают дыру как лишнюю бумагу (Lang, Origami Design Secrets).',
        'When a quadrilateral splits along the path between non-neighbouring vertices, that path becomes a new axial crease inside the polygon. Lang’s book calls such creases gussets, after the tailors’ word for an inserted wedge of cloth. A packing may also leave an uncovered patch between active paths; then a short [[origami.flap|flap]] is added to the tree so that its circle fills the hole, or the hole is accepted as extra paper (Lang, Origami Design Secrets).',
      ),
    ),
    quiz('quiz', 'origami.q.m14-active', 'origami.q.m14-rabbit-ear'),
    note(
      'summary',
      'Касающиеся круги дают активные пути, и бумага вдоль них ложится на ось базы. Активные пути делят квадрат на выпуклые многоугольники, а каждый многоугольник заполняет молекула: треугольник — «заячье ухо» с биссектрисами, сходящимися в центре вписанной окружности, многоугольник с большим числом сторон — универсальная молекула Ланга, в которой стороны сдвигают внутрь, пока многоугольник не стянется или не распадётся. Горы и долины расставляют по форме одноосной базы и проверяют теоремами Маэкавы и Кавасаки.',
      'Touching circles give active paths, and the paper along them lands on the axis of the base. Active paths cut the square into convex polygons, and each polygon is filled by a molecule: a triangle by the rabbit ear, whose bisectors meet at the centre of the inscribed circle, a polygon with more sides by Lang’s universal molecule, where the sides move inward until the polygon shrinks away or splits. Mountains and valleys follow the shape of the uniaxial base and are checked with the Maekawa and Kawasaki theorems.',
    ),
  ],
};
