// The exam of module 11 (csintro.exam.m11): a structure implemented to a
// specification with hidden tests (critical, 30), the choice of a data
// structure for a load (critical, 20), the behaviour of a stack, a queue or
// a heap (20), the cost of an operation on a structure (20) and the order of
// a dict from the documentation (beyond, 10), plus an "explain" question.
// Every task has alternatives, so a retake draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options, predict } from '../shared';
import { EXAM_DICT_A, EXAM_DICT_B, EXAM_IMPL_A, EXAM_IMPL_B } from './tasks';

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m11.e-choice-a', bi('Сервис проверки купонов получает тысячи запросов в секунду: «есть ли такой код среди пяти миллионов выданных?». Порядок кодов не важен. Какую структуру данных выбрать?', 'A coupon service gets thousands of requests a second: “is this code among the five million issued?”. The order of the codes does not matter. Which data structure should be chosen?'),
    options(
      [bi('Хеш-таблицу, например множество или словарь Python', 'A hash table, such as a Python set or dictionary'), bi('Проверка наличия в хеш-таблице в среднем стоит O(1), а порядок здесь не нужен.', 'A membership check in a hash table costs O(1) on average, and order is not needed here.')],
      [bi('Неупорядоченный список', 'An unsorted list'), bi('Каждая проверка прошла бы в худшем случае все пять миллионов кодов.', 'Each check would walk all five million codes in the worst case.')],
      [bi('Стек', 'A stack'), bi('Стек даёт доступ только к верхнему элементу и не поддерживает поиск.', 'A stack gives access only to the top element and cannot search.')],
    ), { concepts: ['csintro.hash-table', 'csintro.data-structure'] }),
  mcq('csintro.exam.m11.e-choice-b', bi('Диспетчер такси раздаёт вызовы: первым обслуживается вызов с наибольшим приоритетом (вызов скорой помощи важнее обычного), а вызовы приходят постоянно. Какую структуру данных выбрать?', 'A taxi dispatcher hands out calls: the call with the highest priority is served first (an ambulance call matters more than an ordinary one), and calls keep arriving. Which data structure should be chosen?'),
    options(
      [bi('Кучу как очередь с приоритетом', 'A heap as a priority queue'), bi('Вставка и взятие самого важного вызова стоят O(log n).', 'Inserting and taking the most important call cost O(log n).')],
      [bi('Обычную очередь', 'An ordinary queue'), bi('Очередь отдаёт вызовы в порядке прихода, не глядя на приоритет.', 'A queue gives calls out in the order of arrival, without looking at the priority.')],
      [bi('Упорядоченный массив', 'A sorted array'), bi('Самый важный вызов лежит с краю, но каждая вставка сдвигает элементы и стоит O(n).', 'The most important call lies at the edge, but every insertion shifts elements and costs O(n).')],
    ), { concepts: ['csintro.priority-queue', 'csintro.heap', 'csintro.queue'] }),
  predict('csintro.exam.m11.e-behave-a', bi('Что напечатает программа?', 'What will the program print?'),
    'from collections import deque\n\nq = deque([1, 2])\nq.append(3)\nq.appendleft(0)\nprint(q.popleft(), q.pop(), list(q))\n',
    {
      options: options(
        ['0 3 [1, 2]', bi('`appendleft` ставит 0 в начало, `popleft` его и забирает, а `pop` забирает 3 с конца.', '`appendleft` puts 0 at the front, `popleft` takes it, and `pop` takes 3 from the end.')],
        ['1 3 [0, 2]', bi('`appendleft` ставит 0 перед единицей, поэтому из начала первым уходит 0.', '`appendleft` puts 0 before the one, so 0 leaves the front first.')],
        ['0 2 [1, 3]', bi('`pop` без аргумента забирает элемент с правого конца, а там лежит 3.', '`pop` without an argument takes the element from the right end, where 3 lies.')],
      ),
      concepts: ['csintro.queue'],
    }),
  predict('csintro.exam.m11.e-behave-b', bi('Что напечатает программа?', 'What will the program print?'),
    'import heapq\n\nh = []\nfor p, name in [(3, "glue"), (1, "saw"), (2, "nails"), (1, "drill")]:\n    heapq.heappush(h, (p, name))\nprint([heapq.heappop(h)[1] for _ in range(4)])\n',
    {
      options: options(
        ["['drill', 'saw', 'nails', 'glue']", bi('Кортежи сравниваются по приоритету, а при равном приоритете сравниваются названия, поэтому "drill" идёт раньше "saw".', 'The tuples are compared by priority, and with equal priority by name, so "drill" comes before "saw".')],
        ["['saw', 'drill', 'nails', 'glue']", bi('При равном приоритете куча не сохраняет порядок прихода: она сравнивает вторые элементы кортежей.', 'With equal priority the heap does not keep the order of arrival: it compares the second elements of the tuples.')],
        ["['glue', 'saw', 'nails', 'drill']", bi('Такой порядок совпадает с порядком прихода, а куча каждый раз выдаёт наименьший кортеж.', 'That is the order of arrival, while the heap gives out the smallest tuple each time.')],
      ),
      concepts: ['csintro.heap', 'csintro.priority-queue'],
    }),
  mcq('csintro.exam.m11.e-cost-a', bi('В хеш-таблице с цепочками 1024 ячейки, а хеш-функция по ошибке всегда возвращает 7. В таблицу положили 10 000 ключей. Сколько сравнений в среднем сделает поиск ключа, который в таблице есть?', 'A chained hash table has 1024 slots, and by mistake the hash function always returns 7. 10,000 keys were put into the table. How many comparisons will the lookup of a key that is in the table make on average?'),
    options(
      [bi('Около 5000', 'About 5000'), bi('Все ключи лежат в одной цепочке, и искомый ключ в среднем стоит в её середине.', 'All keys lie in one chain, and the one sought stands in its middle on average.')],
      [bi('Около 10', 'About 10'), bi('Так было бы при равномерной хеш-функции: 10 000 / 1024 ≈ 10 ключей на ячейку.', 'That would be so with an even hash function: 10,000 / 1024 ≈ 10 keys per slot.')],
      [bi('Одно', 'One'), bi('Номер ячейки известен сразу, но в ней лежат все 10 000 ключей.', 'The slot number is known at once, but it holds all 10,000 keys.')],
    ), { concepts: ['csintro.hash-function', 'csintro.collision'] }),
  mcq('csintro.exam.m11.e-cost-b', bi('В связном списке из n узлов нужно вставить новый узел перед последним. Сколько это стоит, если известна только ссылка на первый узел?', 'A new node has to be inserted before the last one in a linked list of n nodes. How much does it cost if only the reference to the first node is known?'),
    options(
      [bi('O(n): до места вставки нужно дойти по ссылкам', 'O(n): the place of insertion has to be reached along the references'), bi('Сама вставка меняет две ссылки, но чтобы найти предпоследний узел, нужно пройти почти весь список.', 'The insertion itself changes two references, but finding the node before the last means walking almost the whole list.')],
      [bi('O(1): связный список вставляет без сдвигов', 'O(1): a linked list inserts without shifting'), bi('O(1) стоит вставка, когда узел перед местом вставки уже найден.', 'An insertion costs O(1) when the node before the place has already been found.')],
      [bi('O(log n)', 'O(log n)'), bi('Делить связный список пополам нельзя: к середине тоже приходится идти от начала.', 'A linked list cannot be halved: the middle also has to be reached from the start.')],
    ), { concepts: ['csintro.linked-list'] }),
];

export const EXAM_TASKS = [EXAM_IMPL_A, EXAM_IMPL_B, EXAM_DICT_A, EXAM_DICT_B];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M11: Exam = {
  id: 'csintro.exam.m11',
  block: 'csintro',
  title: bi('Экзамен модуля 11', 'Module 11 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы построить структуру данных по описанию, выбрать структуру под нагрузку, предсказать поведение стека, очереди и кучи и оценить стоимость операций. Код пишется в редакторах над списком заданий; проверка запускает его на скрытых тестах, поэтому решение, подогнанное под пример, не пройдёт. Одно задание выходит за пределы курса: его нужно решить по документации Python. Два задания, структура по описанию и выбор структуры данных, обязательны: без них экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can build a data structure from a description, choose a structure for a load, predict the behaviour of a stack, a queue and a heap and estimate the cost of operations. Code is written in the editors above the list of tasks; the check runs it on hidden tests, so a solution fitted to an example will not pass. One task goes beyond the course: you solve it from the Python documentation. Two tasks are required, the structure from a description and the choice of a data structure: without them the exam does not count, even if the rest are solved. To pass you need 70 points out of 100.'),
  minutes: 50,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    examTask(EXAM_IMPL_A, { weight: 30, critical: true, pool: 'impl', prompt: EXAM_IMPL_A.prompt, concepts: ['csintro.stack'] }),
    examTask(EXAM_IMPL_B, { weight: 30, critical: true, pool: 'impl', prompt: EXAM_IMPL_B.prompt, concepts: ['csintro.binary-search-tree'] }),
    quizTask('csintro.exam.m11.e-choice-a', 'choice', 20, true),
    quizTask('csintro.exam.m11.e-choice-b', 'choice', 20, true),
    quizTask('csintro.exam.m11.e-behave-a', 'behave', 20),
    quizTask('csintro.exam.m11.e-behave-b', 'behave', 20),
    quizTask('csintro.exam.m11.e-cost-a', 'cost', 20),
    quizTask('csintro.exam.m11.e-cost-b', 'cost', 20),
    examTask(EXAM_DICT_A, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_DICT_A.prompt, solutionTokens: ['dict', '{'] }),
    examTask(EXAM_DICT_B, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_DICT_B.prompt, solutionTokens: ['dict', '{'] }),
  ],
  explain: [
    {
      id: 'csintro.m11.x-hash',
      prompt: bi('Поиск в словаре Python по ключу в среднем стоит постоянное время, сколько бы ключей ни было, а поиск в списке растёт с его длиной. Объясните, за счёт чего словарь так быстр и при каком условии эта скорость пропадает.', 'A lookup in a Python dictionary by key costs constant time on average, however many keys there are, while a lookup in a list grows with its length. Explain what makes the dictionary so fast and under what condition this speed is lost.'),
      keyPoints: [
        bi('Словарь устроен как хеш-таблица: хеш-функция по ключу вычисляет номер ячейки, и поиск смотрит только в неё, а не во все.', 'A dictionary is a hash table: the hash function computes a slot number from the key, and the lookup looks only into that slot, not into all of them.'),
        bi('Разным ключам может достаться одна ячейка (коллизия), и тогда поиск сравнивает ключи внутри ячейки.', 'Different keys may get the same slot (a collision), and then the lookup compares the keys within the slot.'),
        bi('Таблица расширяется, когда ключей становится много по сравнению с ячейками, поэтому в среднем в ячейке мало ключей.', 'The table expands when there get to be many keys compared with slots, so on average a slot holds few keys.'),
        bi('Скорость пропадает, если хеш-функция кладёт многие ключи в одну ячейку: тогда поиск идёт по длинной цепочке, в худшем случае за O(n).', 'The speed is lost if the hash function puts many keys into one slot: then the lookup walks a long chain, in O(n) in the worst case.'),
      ],
    },
  ],
};
