// Lesson 12.1 «Графы» (csintro.graphs): the tram network of Bregenz and its
// three questions, vertices and edges, directed and weighted graphs, the
// adjacency list and the adjacency matrix, Euler and the bridges of
// Königsberg (1736) with the walking model on our own scheme, and two tasks:
// building an adjacency list and Euler's rule of odd vertices.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, howto, mcq, options, quiz, text } from '../shared';
import { uses } from '../m09/uses';
import { R } from './refs';
import { ADJACENCY, DEGREES, EULER } from './tasks';

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m12.q1-matrix', bi('В сети 1000 остановок, и у каждой в среднем три соседки. Сколько клеток займёт матрица смежности и сколько записей — список смежности?', 'A network has 1000 stops, and each has three neighbours on average. How many cells will the adjacency matrix take, and how many entries the adjacency list?'),
    options(
      [bi('Матрица займёт миллион клеток, а список около трёх тысяч записей', 'The matrix will take a million cells, and the list about three thousand entries'), bi('Матрица хранит клетку для каждой пары остановок, 1000 × 1000, а список хранит только настоящих соседей, по три на каждую остановку.', 'The matrix keeps a cell for every pair of stops, 1000 × 1000, while the list keeps only real neighbours, three per stop.')],
      [bi('Обе записи займут около трёх тысяч клеток', 'Both will take about three thousand cells'), bi('Матрица хранит и отсутствующие рёбра: в каждой строке тысяча клеток.', 'The matrix keeps the missing edges too: each row has a thousand cells.')],
      [bi('Обе записи займут по миллиону клеток', 'Both will take a million cells'), bi('Список смежности не хранит отсутствующие рёбра, поэтому он намного короче.', 'The adjacency list does not keep missing edges, so it is much shorter.')],
    ), { concepts: ['csintro.adjacency-matrix', 'csintro.adjacency-list'] }),
  mcq('csintro.m12.q1-directed', bi('Какую сеть естественно описать ориентированным графом?', 'Which network is naturally described by a directed graph?'),
    options(
      [bi('Улицы с односторонним движением', 'Streets with one-way traffic'), bi('По улице можно ехать только в одну сторону, поэтому у ребра есть направление.', 'A street can be travelled only one way, so an edge has a direction.')],
      [bi('Трамвайные перегоны, по которым ходят в обе стороны', 'Tram stretches travelled both ways'), bi('Если по ребру можно пройти в обе стороны, направление не нужно.', 'If an edge can be travelled both ways, no direction is needed.')],
      [bi('Знакомства, где знакомство всегда взаимно', 'Acquaintances where an acquaintance is always mutual'), bi('Взаимную связь изображают обычным, неориентированным ребром.', 'A mutual link is drawn as an ordinary, undirected edge.')],
    ), { concepts: ['csintro.directed-graph'] }),
  mcq('csintro.m12.q1-euler', bi('В городе пять частей, и число мостов у них 2, 3, 4, 3 и 2. Можно ли обойти все мосты, пройдя по каждому один раз?', 'A city has five parts, and their numbers of bridges are 2, 3, 4, 3 and 2. Can one walk over all the bridges, crossing each once?'),
    options(
      [bi('Да, если начать в одной из частей с тремя мостами', 'Yes, if one starts in one of the parts with three bridges'), bi('Нечётное число мостов только у двух частей, и прогулка должна начаться в одной из них и закончиться в другой.', 'Only two parts have an odd number of bridges, and the walk must start in one of them and end in the other.')],
      [bi('Нет, потому что есть части с нечётным числом мостов', 'No, because some parts have an odd number of bridges'), bi('Две нечётные части допустимы: в них прогулка начинается и заканчивается.', 'Two odd parts are allowed: the walk starts and ends in them.')],
      [bi('Да, начиная с любой части', 'Yes, starting from any part'), bi('Прогулка, начатая в части с чётным числом мостов, застрянет в одной из нечётных частей.', 'A walk started in a part with an even number of bridges gets stuck in one of the odd parts.')],
    ), { concepts: ['csintro.graph', 'csintro.vertex-edge'] }),
];

export const L1: Lesson = {
  id: 'csintro.graphs',
  block: 'csintro',
  title: bi('Графы', 'Graphs'),
  summary: bi(
    'Трамвайная сеть Брегенца состоит из остановок и перегонов между ними, то есть представляет собой граф. Урок вводит вершины и рёбра, ориентированные и взвешенные графы и две записи графа в программе: список смежности и матрицу смежности. Потом вы попробуете пройти по всем мостам города, как в задаче, с которой Эйлер в 1736 году начал теорию графов, и напишете проверку его правила.',
    'The tram network of Bregenz consists of stops and stretches between them, that is, it is a graph. The lesson introduces vertices and edges, directed and weighted graphs and two ways to store a graph in a program: the adjacency list and the adjacency matrix. Then you will try to walk over all the bridges of a city, as in the problem with which Euler began graph theory in 1736, and write a check of his rule.'),
  introduces: ['csintro.graph', 'csintro.vertex-edge', 'csintro.directed-graph', 'csintro.weighted-graph', 'csintro.adjacency-list', 'csintro.adjacency-matrix'],
  uses: uses('data-structure', 'dictionary', 'list', 'array', 'tree', 'big-o', 'function', 'for-loop'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.euler], en: [R.euler] },
  sections: [
    text('hook',
      'В этом модуле вы работаете в трамвайной службе Брегенца, а начнёте с задачи, с которой в 1736 году началась наука о сетях. Через город течёт река, её рукава делят город на четыре части, и семь мостов соединяют эти части. Попробуйте пройти по всем мостам так, чтобы на каждом побывать ровно один раз: выберите, откуда начать, и переходите мосты щелчком по ним.',
      'In this module you work in the tram service of Bregenz, and you start with the problem with which the science of networks began in 1736. A river flows through the city, its branches divide the city into four parts, and seven bridges connect these parts. Try to walk over all the bridges so as to cross each exactly once: choose where to start and cross the bridges by clicking them.',
      'hook'),
    { id: 'bridges', kind: 'widget', step: 'try', widget: 'csintro.bridges', props: {} },
    howto('bridges-howto',
      'Пройденные мосты становятся жёлтыми, а звёздочка отмечает, где вы стоите. Флажок над схемой достраивает восьмой мост между берегами B и C.',
      'Crossed bridges turn yellow, and a star marks where you stand. The checkbox above the scheme builds an eighth bridge between the banks B and C.'),
    text('bridges-meaning',
      'С семью мостами любая прогулка застревает: все четыре части имеют нечётное число мостов, а начаться и закончиться прогулка может только в двух. Восьмой мост между B и C делает число мостов у этих берегов чётным, нечётными остаются A и D, и прогулка из A или из D проходит по всем мостам. На языке графов части города становятся вершинами, мосты становятся рёбрами, а число рёбер у вершины называют её степенью. Правило Эйлера тогда звучит так: в связном графе обойти все рёбра по одному разу можно, если вершин нечётной степени нет или их ровно две.',
      'With seven bridges every walk gets stuck: all four parts have an odd number of bridges, while a walk can start and end in only two. The eighth bridge between B and C makes the number of bridges of these banks even, A and D remain odd, and a walk from A or from D goes over all the bridges. In the language of graphs the parts of the city are vertices, the bridges are edges, and the number of edges at a vertex is called its degree. Euler’s rule then reads: in a connected graph all edges can be walked once each if there are no vertices of odd degree or exactly two of them.',
      'explain'),
    ...history('history',
      bi('Семь мостов Кёнигсберга', 'The seven bridges of Königsberg'),
      bi(
        'В 1736 году Леонард Эйлер разобрал задачу о семи мостах Кёнигсберга: можно ли пройти по каждому мосту ровно один раз. Он отбросил всё, кроме частей города и мостов между ними, и доказал, что это невозможно, если частей с нечётным числом мостов больше двух. С этого рассуждения начинается теория графов.',
        'In 1736 Leonhard Euler analysed the problem of the seven bridges of Königsberg: can one cross every bridge exactly once? He discarded everything except the parts of the city and the bridges between them and proved that it is impossible if more than two parts have an odd number of bridges. Graph theory begins with this argument.'),
      bi(
        'Через Кёнигсберг течёт река, которая обтекает остров Кнайпхоф и делит город на четыре части. Рукава реки пересекали семь мостов, и задача спрашивала, можно ли пройти по всем мостам, побывав на каждом ровно один раз. Леонард Эйлер написал о ней статью «Решение задачи, относящейся к геометрии положения». Статья вышла в записках Петербургской академии наук, в томе за 1736 год, который был напечатан в 1741 году.\n\nЭйлер заметил, что форма берегов и длина мостов не имеют значения: важно лишь, какие части города соединены и сколькими мостами. Он обозначил части буквами A, B, C, D, а мосты — буквами от a до g и рассуждал так: каждый раз, проходя через часть города, путник тратит два её моста, на вход и на выход. Поэтому часть с нечётным числом мостов может быть только началом или концом прогулки. В двадцатом параграфе статьи Эйлер формулирует правило целиком: если таких частей больше двух, обойти мосты нельзя; если их ровно две, обход возможен, но начинать надо в одной из них; если таких частей нет, начинать можно где угодно. В Кёнигсберге нечётное число мостов было у всех четырёх частей, поэтому прогулки не существовало.\n\nЭйлер не рисовал графов в нынешнем виде и не пользовался этим словом, но выделил в задаче то, что сегодня называют вершинами и рёбрами. Модель ниже изображает те же четыре части и семь мостов; попробуйте пройти по всем мостам, а потом достройте восьмой мост и попробуйте снова.',
        'A river flows through Königsberg, runs round the island of Kneiphof and divides the city into four parts. Seven bridges crossed the branches of the river, and the problem asked whether one could walk over all the bridges, crossing each exactly once. Leonhard Euler wrote a paper on it, “The solution of a problem relating to the geometry of position”. The paper appeared in the proceedings of the St Petersburg Academy of Sciences, in the volume for 1736, which was printed in 1741.\n\nEuler noticed that the shape of the banks and the length of the bridges do not matter: all that matters is which parts of the city are connected and by how many bridges. He labelled the parts A, B, C, D and the bridges a to g and argued like this: each time a walker passes through a part of the city, they use two of its bridges, one in and one out. So a part with an odd number of bridges can only be the start or the end of the walk. In the twentieth section of the paper Euler states the whole rule: if there are more than two such parts, the bridges cannot be walked; if there are exactly two, the walk is possible, but it must start in one of them; if there are none at all, it can start anywhere. In Königsberg all four parts had an odd number of bridges, so the walk did not exist.\n\nEuler did not draw graphs as we do now and did not use the word, but he singled out in the problem exactly what today are called vertices and edges. The model below is our scheme of the same four parts and seven bridges; try to walk over all the bridges, then build an eighth bridge and try again.')),
    text('tram',
      'Вернёмся к трамвайной службе Брегенца. Пассажир хочет доехать с наименьшим числом пересадок, диспетчер ищет самый быстрый путь, а ремонтной службе нужно знать, распадётся ли сеть, если закрыть мост на ремонт. Все три вопроса касаются не конкретных рельсов, а того, какие остановки соединены друг с другом и сколько стоит каждое соединение. Структуры данных модуля 11 хранили ряды и деревья; здесь нужна структура для сети, в которой связи идут в любые стороны и образуют круги.',
      'Back to the tram service of Bregenz. A passenger wants to travel with the fewest transfers, a dispatcher is looking for the fastest way, and the repair crew needs to know whether the network will split if a bridge is closed for repairs. All three questions are not about particular rails but about which stops are connected to each other and what each connection costs. The data structures of module 11 kept rows and trees; here a structure is needed for a network whose links go in any direction and form loops.',
      'explain'),
    text('defs',
      'Такую сеть описывает **граф**: набор вершин и рёбер между ними. **Вершина** — объект сети, например остановка, а **ребро** — связь между двумя вершинами, например перегон. Дерево из модуля 11 — частный случай графа, в котором нет циклов; в трамвайной сети циклы есть, и по кругу можно вернуться туда, откуда выехал.\n\nУ графов бывают уточнения. Если по ребру можно двигаться только в одну сторону, как по улице с односторонним движением, граф называют **ориентированным графом**, а его рёбра рисуют стрелками. Если у каждого ребра есть число, например время в пути в минутах или длина в метрах, граф называют **взвешенным графом**, а это число — весом ребра. Трамвайная сеть Брегенца — неориентированный взвешенный граф: по перегону ходят в обе стороны, и у каждого перегона своё время.',
      'Such a network is described by a **graph**: a set of vertices and edges between them. A **vertex** is an object of the network, such as a stop, and an **edge** is a link between two vertices, such as a stretch of track. The tree of module 11 is a special case of a graph that has no cycles; the tram network has cycles, and one can return round a loop to where one set out.\n\nGraphs come with refinements. If an edge can be travelled only one way, like a one-way street, the graph is called a **directed graph**, and its edges are drawn as arrows. If every edge carries a number, such as the travel time in minutes or the length in metres, the graph is called a **weighted graph**, and this number is the weight of the edge. The tram network of Bregenz is an undirected weighted graph: the trams run both ways along a stretch, and each stretch has its own time.',
      'explain'),
    text('storage',
      'В программе граф чаще всего хранят как **список смежности**: для каждой вершины хранится список её соседей. В Python это словарь списков: `{"Вокзал": ["Рынок", "Почта"], "Рынок": ["Вокзал", "Театр"], …}`. Во взвешенном графе вместо имени соседа хранят пару `[сосед, вес]`. Список смежности занимает память, пропорциональную числу вершин и рёбер, и сразу отвечает на вопрос, который задаёт любой обход: кто соседи этой вершины.\n\nВторая запись графа называется **матрицей смежности**: это таблица n × n, в которой клетка на пересечении строки i и столбца j отмечает, есть ли ребро из i в j, или хранит его вес. Матрица за один шаг отвечает, соединены ли две выбранные вершины, но занимает n² клеток, даже если рёбер мало. В трамвайной сети у остановки два-четыре соседа, и матрица на 1000 остановок была бы почти пустой таблицей из миллиона клеток. Поэтому в этом модуле графы хранятся списками смежности.',
      'In a program a graph is most often kept as an **adjacency list**: for every vertex the list of its neighbours is kept. In Python this is a dictionary of lists: `{"Station": ["Market", "Post Office"], "Market": ["Station", "Theatre"], …}`. In a weighted graph a pair `[neighbour, weight]` is kept instead of the neighbour’s name. An adjacency list takes memory proportional to the number of vertices and edges and answers at once the question every walk asks: who are the neighbours of this vertex.\n\nThe second way is an **adjacency matrix**: an n × n table whose cell in row i and column j marks whether there is an edge from i to j, or holds its weight. The matrix tells in one step whether two given vertices are connected, but it takes n² cells even when edges are few. In the tram network a stop has two to four neighbours, and a matrix for 1000 stops would be an almost empty table of a million cells. So in this module graphs are kept as adjacency lists.',
      'explain'),
    text('adj-intro',
      'Первое задание переводит сеть из списка перегонов, в котором её удобно записывать, в список смежности, с которым удобно работать.',
      'The first task turns the network from a list of stretches, in which it is easy to write down, into an adjacency list, with which it is easy to work.',
      'practice'),
    code('adjacency', ADJACENCY, { step: 'practice' }),
    text('degrees-intro',
      'Чтобы проверить правило Эйлера, сначала нужно посчитать степень каждой части города. В этом редакторе функция почти готова: она уже прибавляет мост к первой части пары, а вам нужно дописать такую же строку для второй части.',
      'To check Euler’s rule, one first has to count the degree of every part of the city. In this editor the function is almost ready: it already adds the bridge to the first part of the pair, and you need to add the same line for the second part.',
      'practice'),
    code('degrees', DEGREES, { step: 'practice' }),
    text('euler-intro',
      'Напишите проверку правила Эйлера. Мосты даны списком пар, и между двумя частями может быть несколько мостов, поэтому степень нужно считать по списку мостов, а не по множеству соседей.',
      'Write a check of Euler’s rule. The bridges are given as a list of pairs, and there may be several bridges between two parts, so the degree has to be counted from the list of bridges, not from the set of neighbours.',
      'practice'),
    code('euler', EULER, { step: 'practice' }),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
