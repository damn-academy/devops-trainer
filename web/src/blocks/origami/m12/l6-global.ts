// Lesson 6 of module 12 «Локально верно, глобально нет»: local and global
// flat-foldability, decisions that travel through shared creases, the
// layer solver with its search counter, and the NP-hardness result of Bern
// and Hayes (1996) on the level of the idea.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { cpWidget, howto, mcq, quiz, simWidget, text, why } from './shared';
import { S12, src } from './sources';
import { GLOBAL_TASKS, miura } from './tasks';

export const GLOBAL_QUIZ: QuizItem[] = [
  mcq(
    'origami.q.global-local',
    bi('Каждая вершина узора прошла все три проверки. Что можно сказать о листе целиком?', 'Every vertex of a pattern passed all three checks. What can be said of the whole sheet?'),
    bi('Пока ничего определённого: лист может не сложиться, если слои далёких вершин мешают друг другу.', 'Nothing definite yet: the sheet may not fold if the layers of distant vertices get in each other’s way.'),
    [
      [bi('Лист сложится: проверки вершин и есть проверка листа, ведь каждая складка начинается и кончается в вершине.', 'The sheet will fold: checking the vertices is checking the sheet, since every crease starts and ends at a vertex.'), bi('Проверки вершин смотрят на маленький кружок вокруг каждой вершины и не видят, как лягут друг на друга слои из разных частей листа.', 'The vertex checks look at a small disc round each vertex and cannot see how layers from different parts of the sheet will stack.')],
      [bi('Лист точно не сложится, если вершин в нём больше десяти, потому что тогда слои всегда мешают друг другу.', 'The sheet certainly will not fold if it has more than ten vertices, because then the layers always get in each other’s way.'), bi('Число вершин само по себе ничего не решает: складка Миуры из сотни вершин складывается целиком.', 'The number of vertices decides nothing by itself: a Miura fold with a hundred vertices folds as a whole.')],
    ],
    ['origami.local-vs-global'],
  ),
  mcq(
    'origami.q.global-search',
    bi('Вы начертили узор на 400 вершин, каждая вершина прошла все три проверки, а решатель слоёв уже десять минут ищет порядок слоёв и не нашёл его. Что из этого следует?', 'You have drawn a pattern of 400 vertices, every vertex has passed all three checks, and the layer solver has been looking for a layer order for ten minutes without finding one. What follows from this?'),
    bi('Пока ничего: в общем случае задача NP-трудна, поэтому поиск порядка слоёв для большого узора может занять часы, а неудача за десять минут не доказывает, что узор не сложится.', 'Nothing yet: the problem is NP-hard in general, so the search for a layer order in a big pattern may take hours, and failing for ten minutes does not prove that the pattern will not fold.'),
    [
      [bi('Узор не сложится: все вершины уже проверены, и если бы порядок слоёв существовал, решатель нашёл бы его за пару секунд, а раз он ищет десять минут, порядка нет совсем.', 'The pattern will not fold: every vertex has already been checked, and if a layer order existed, the solver would find it in a couple of seconds, so ten minutes of searching means that there is no order at all.'), bi('Быстрого способа проверить любой узор, по-видимому, нет: Берн и Хейс доказали, что задача NP-трудна. Долгий поиск говорит о трудности узора, а не о том, что ответа нет.', 'There seems to be no fast way to check any pattern: Bern and Hayes proved that the problem is NP-hard. A long search says that the pattern is hard, not that there is no answer.')],
      [bi('Узор сложится: раз каждая вершина прошла проверки, решатель лишь медленно работает.', 'The pattern will fold: since every vertex passed the checks, the solver is merely slow.'), bi('Проверки вершин смотрят только на кружок вокруг каждой вершины. Слои далёких частей листа всё ещё могут мешать друг другу, и тогда узор не сложится.', 'Vertex checks look only at a disc round each vertex. Layers from distant parts of the sheet may still get in each other’s way, and then the pattern will not fold.')],
    ],
    ['origami.np-hard-flat-folding', 'origami.local-vs-global'],
  ),
];

export const global: Lesson = {
  id: 'origami.global',
  block: 'origami',
  title: bi('Локально верно, глобально нет', 'Locally right, globally wrong'),
  summary: bi(
    'Узор, в котором складывается каждая вершина, ещё может не сложиться целиком. Урок показывает, как решения передаются по общим складкам от вершины к вершине и почему в общем случае задача о складываемости NP-трудна.',
    'A pattern in which every vertex folds may still fail to fold as a whole. The lesson shows how decisions pass through shared creases from vertex to vertex and why flat-foldability is NP-hard in general.',
  ),
  introduces: ['origami.local-vs-global', 'origami.np-hard-flat-folding'],
  uses: ['origami.single-vertex', 'origami.maekawa', 'origami.kawasaki', 'origami.big-little-big', 'origami.layer-order', 'origami.miura-ori'],
  tier: 'core',
  minutes: 35,
  sources: src([S12.kawasaki, S12.mathFolding, S12.bernHayes, S12.gfa, S12.mapFolding, S12.flatFolder, S12.mit6849], [S12.ruMathFolding, S12.kawasaki, S12.bernHayes, S12.gfa, S12.mapFolding, S12.flatFolder]),
  sections: [
    text(
      'hook',
      'hook',
      'Компьютер проверяет одну вершину по трём правилам быстрее, чем вы моргнёте, а узор из тысячи вершин — за долю секунды. Казалось бы, вопрос «сложится ли узор» решён. Но бывают узоры, в которых каждая вершина складывается, а весь лист нет, а для произвольного узора быстрый способ проверки не известен. В этом уроке вы увидите, откуда берётся эта трудность, проследите, как решение одной вершины передаётся соседним, и узнаете, что доказали о складывании математики в 1996 году.',
      'A computer checks one vertex by the three rules faster than you can blink, and a pattern of a thousand vertices in a fraction of a second. The question “will the pattern fold” might seem settled. But there are patterns in which every vertex folds while the whole sheet does not, and for an arbitrary pattern no fast way to check is known. In this lesson you see where the difficulty comes from, follow how one vertex’s solution passes to its neighbours, and learn what mathematicians proved about folding in 1996.',
    ),
    text(
      'local-global',
      'explain',
      'Узор называют [[origami.local-vs-global|локально складываемым]], если плоско складывается каждая его вершина по отдельности, и глобально складываемым, если плоско складывается весь лист сразу. Из глобальной складываемости следует локальная, потому что кружок вокруг вершины — часть листа. Обратное неверно: существуют узоры, в которых каждая вершина проходит все проверки, а для всего листа порядка слоёв нет.\n\nДаже когда вершины складываются, у каждой есть выбор: какая складка станет единственной, какой слой ляжет сверху. Соседние вершины делят складки, поэтому выбор одной ограничивает выбор другой. Так решение распространяется по узору, как сигнал по проводу. А слои вдобавок связывают и далёкие части листа: клапан, который вырос в одном углу, в сложенной модели может лечь на клапан из противоположного угла, и тогда их порядок зависит от решений в обоих местах.',
      'A pattern is called locally flat-foldable if each of its vertices folds flat on its own, and globally flat-foldable if the whole sheet folds flat at once. Global flat-foldability implies local, because the disc round a vertex is part of the sheet. The converse is false: there are patterns in which every vertex passes every check while the whole sheet has no layer order.\n\nEven when the vertices fold, each has a choice: which crease becomes the odd one, which layer lies on top. Neighbouring vertices share creases, so one vertex’s choice limits the other’s. In this way a decision spreads through the pattern like a signal along a wire. Layers moreover tie distant parts of the sheet together: a flap grown in one corner may land, in the folded model, on a flap from the opposite corner, and then their order depends on decisions in both places.',
      ['Каждая вершина и весь лист', 'Each vertex and the whole sheet'],
    ),
    text(
      'try-intro',
      'try',
      'Начните с двух небольших узоров, где выбор одной вершины решает за другую. В первом задании ничего не назначено, и подходят несколько решений, но общая складка связывает обе вершины. Во втором у правой вершины уже назначены две складки, и решение приходит к левой вершине через общую складку.',
      'Start with two small patterns where the choice at one vertex decides for the other. In the first task nothing is assigned and several solutions work, but the shared crease ties both vertices. In the second, two creases of the right vertex are given, and the decision reaches the left vertex through the shared crease.',
    ),
    howto(
      'try-howto',
      'Щелчок по складке переключает её: гора, долина, не назначена. Заблокированные складки назначены заранее. После «Проверить» движок проверяет вершины и ищет порядок слоёв для всего листа.',
      'A click on a crease switches it: mountain, valley, unassigned. Locked creases are given in advance. After “Check” the engine checks the vertices and searches for a layer order of the whole sheet.',
    ),
    cpWidget('try-tasks', GLOBAL_TASKS),
    text(
      'look-intro',
      'look',
      'Ниже фрагмент складки Миуры, и движок ищет для него порядок слоёв на ваших глазах. Счётчик под моделью показывает, сколько вариантов он перебрал. Если переключить одну складку, нарушив узор, проверка вершин сразу найдёт нарушение теоремы Маэкавы на обоих концах этой складки, и до поиска слоёв дело не дойдёт.',
      'Below is a Miura fragment, and the engine searches for its layer order before your eyes. The counter under the model shows how many variants it has tried. If you switch one crease to break the pattern, the vertex check at once finds Maekawa’s theorem broken at both ends of that crease, and the layer search is never reached.',
    ),
    howto(
      'look-howto',
      'Кнопка «Искать порядок слоёв» запускает решатель, счётчик под моделью показывает число перебранных вариантов. Щелчок по складке переключает её. Если поиск занял больше двух секунд, движок останавливается и пишет, что проверить за отведённое время не удалось.',
      'The “Find a layer order” button starts the solver, and the counter under the model shows the number of variants tried. A click on a crease switches it. If the search takes longer than two seconds, the engine stops and says it could not check in the time allowed.',
    ),
    simWidget('look-solver', { cp: miura('MMMMVVVVMMMM', 'VMVMMVMVVMVM'), edit: 'mv', readout: ['solver'] }),
    text(
      'np',
      'explain',
      'В 1996 году Маршалл Берн и Барри Хейс доказали, что в общем случае задача о плоской складываемости узора [[origami.np-hard-flat-folding|NP-трудна]]. Чтобы понять, что это значит, нужен один образ из информатики. Есть большой класс задач, ответ которых легко проверить, если он подсказан, но трудно найти: например, раскрасить карту из тысячи стран в три цвета. Проверить готовую раскраску легко, а быстрого способа найти её никто не знает, и большинство учёных уверено, что его нет. NP-трудная задача не легче самой трудной задачи этого класса: если бы её научились решать быстро, быстро решались бы и все остальные.\n\nБерн и Хейс показали, как из складок собрать узор, который складывается плоско тогда и только тогда, когда решается заранее выбранная трудная логическая задача. Их узоры похожи на электрические схемы: полосы-складки передают сигнал «гора или долина», как провода, а особые узлы складок работают как логические элементы. Значит, общего быстрого способа проверить любой узор, скорее всего, нет, и решателю в общем случае, по-видимому, приходится перебирать варианты.\n\nЭто не значит, что большие модели не складываются: оригамисты каждый день складывают узоры из сотен вершин. Трудность касается гарантии для любого узора, а у хорошо устроенных узоров, вроде квадратного поворота и складки Миуры, порядок слоёв находится быстро. А если складки идут по прямоугольной сетке и складывать разрешено только по одной прямой за раз, как складывают карту, задача решается быстро; это показали Аркин, Бендер, Демейн и их соавторы в 2004 году.',
      'In 1996 Marshall Bern and Barry Hayes proved that deciding whether a crease pattern folds flat is [[origami.np-hard-flat-folding|NP-hard]] in general. To see what that means takes one image from computer science. There is a large class of problems whose answer is easy to check when someone hands it to you but hard to find: colouring a map of a thousand countries in three colours, for example. Checking a finished colouring is easy, while nobody knows a fast way to find one, and most researchers believe there is none. An NP-hard problem is no easier than the hardest problem of that class: if it could be solved fast, all the others could be too.\n\nBern and Hayes showed how to build from creases a pattern that folds flat if and only if a chosen hard logic problem has a solution. Their patterns resemble electrical circuits: strips of pleats carry the signal “mountain or valley” like wires, and special crease gadgets act as logic gates. So a general fast way to check any pattern most likely does not exist, and a solver in general seems to have no choice but to try variants.\n\nThis does not mean that large models fail to fold: folders fold patterns of hundreds of vertices every day. The difficulty concerns a guarantee for every pattern, while well-structured patterns, like the square twist and the Miura fold, get a layer order quickly. And if the creases follow a rectangular grid and only one straight fold at a time is allowed, the way a map is folded, the problem is solved fast; Arkin, Bender, Demaine and their co-authors showed it in 2004.',
      ['Почему проверка бывает трудной', 'Why checking can be hard'],
    ),
    why(
      'demaine',
      'Вопросами о том, какие узоры складываются и как быстро это проверить, занимается вычислительная геометрия складывания. Подробнее всего она изложена в открытых лекциях курса MIT 6.849 Эрика Демейна и в книге Демейна и О’Рурка «Geometric Folding Algorithms», где плоской складываемости посвящено несколько глав.',
      'Which patterns fold and how fast that can be checked are the questions of computational folding geometry. It is set out most fully in the open lectures of Erik Demaine’s course MIT 6.849 and in the book by Demaine and O’Rourke, Geometric Folding Algorithms, where several chapters are devoted to flat foldability.',
      ['Где читать дальше', 'Where to read on'],
    ),
    text(
      'after',
      'practice',
      'В модуле вы прошли путь от одной складки до границ вычислимости: три правила решают любую вершину, раскраска и порядок слоёв связывают вершины в лист, а для всего листа в общем случае быстрого ответа нет. Дальше практика: двадцать задач по возрастанию трудности и три модели, которые нужно сложить по узору, без единого шага.',
      'In this module you went from one crease to the limits of computation: three rules settle any vertex, the colouring and the layer order tie vertices into a sheet, and for the whole sheet there is in general no fast answer. Next comes practice: twenty tasks of growing difficulty and three models to fold from their patterns, without a single step.',
    ),
    quiz('exit', GLOBAL_QUIZ, ['Проверьте себя', 'Check yourself']),
  ],
};
