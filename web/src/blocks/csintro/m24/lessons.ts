// The final project of csintro (plan §7.1): an opening lesson with the four
// projects and how they are graded, then one lesson per project. A learner
// does one of them, so the project lessons are optional each; the opening
// lesson says so. Every project lesson shows its data first, then the
// criteria of a good result, then the project editor whose goals the layer
// csintro.project checks, and ends with the written rationale graded on the
// rubric of its trainer (web/src/trainers/rubrics.*.md, widget `rubric`).

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { text } from '../shared';
import { S } from '../sources';
import { ARCHIVE, ARCHIVE_LOOK, CITY_FILES, projectEditor, ROUTER, ROUTER_LOOK, SEARCH, SEARCH_LOOK, TURING, TURING_LOOK } from './tasks';

const SOURCES = { ru: [S.sedgewick, S.pythonDocs], en: [S.sedgewick, S.pythonDocs] };

const rubric = (trainer: string): Section => ({ id: 'rubric', kind: 'widget', step: 'practice', widget: 'rubric', props: { trainer } });

const RUBRIC_RU = 'Текст оценивают по четырём критериям, и за каждый ставят от 0 до 3 баллов. Первый критерий — выбор подхода: 0 баллов, если подход не назван, 3 балла, если названы алгоритм и структура данных и объяснено, почему они подходят к этой задаче лучше другого способа, который вы тоже рассматривали. Второй критерий — цена: 3 балла, если порядок роста назван для каждой части программы и связан с размером данных проекта. Третий критерий — ограничения: 3 балла, если названо, на каких данных программа ошибётся или замедлится, и сказано, какие крайние случаи вы проверили. Четвёртый критерий — доказательства: 3 балла, если выводы опираются на числа из отчёта проверки или из ваших замеров. Балл выше единицы ставится, только если в тексте есть фраза, которая его подтверждает, и нейросеть приводит эту фразу цитатой. Текст засчитан, если средний балл не ниже двух.';
const RUBRIC_EN = 'The text is graded on four criteria, each scored from 0 to 3. The first criterion is the choice of approach: 0 if no approach is named, 3 if the algorithm and the data structure are named and you explain why they suit this task better than another way you also considered. The second is the cost: 3 if the growth rate is named for every part of the program and tied to the size of the project’s data. The third is the limits: 3 if you name the data on which the program would be wrong or slow and say which edge cases you checked. The fourth is the evidence: 3 if the conclusions rest on numbers from the check report or from your own measurements. A score above one is given only when a sentence of the text supports it, and the AI quotes that sentence. The text counts when the average score is at least two.';

export const INTRO: Lesson = {
  id: 'csintro.project',
  block: 'csintro',
  title: bi('Итоговый проект: четыре задачи на выбор', 'The final project: four tasks to choose from'),
  summary: bi('Итоговый проект — одна большая программа, которую вы проектируете сами. Урок описывает четыре проекта, объясняет, как проверяется каждый, и помогает выбрать один из них.', 'The final project is one large program that you design yourself. The lesson describes the four projects, explains how each is checked and helps you choose one of them.'),
  introduces: [],
  uses: ['csintro.algorithm', 'csintro.big-o', 'csintro.data-structure', 'csintro.test-case'],
  tier: 'core',
  minutes: 20,
  sources: SOURCES,
  sections: [
    text('what',
      'В уроках курса каждая задача занимала один редактор, а подход к ней подсказывал сам урок: после урока о поиске в ширину вы писали поиск в ширину. В итоговом проекте подсказки нет. Вы получаете задачу из жизни, данные и требования к результату, а алгоритм и структуру данных выбираете сами, как выбирает их программист на работе. Проект связывает несколько частей курса, и на него уйдёт от шести до десяти часов.\n\nПроект проверяется в два слоя. Сначала программу проверяют скрытые тесты и замеры: они запускают ваши функции на данных, которых вы не видели, сверяют ответы с эталоном, засекают время, измеряют размер или считают операции. Каждая цель проекта засчитывается своей проверкой, и по отчёту видно, какая цель уже достигнута. Затем вы пишете короткий текст о том, что выбрали, почему, сколько это стоит и где ваша программа перестанет работать, и этот текст оценивают по рубрике. Все критерии показаны в уроке проекта до того, как вы начнёте писать код.',
      'In the lessons of the course every task took one editor, and the lesson itself suggested the approach: after the lesson on breadth-first search you wrote a breadth-first search. The final project gives no such hint. You get a task from life, the data and the requirements for the result, and you choose the algorithm and the data structure yourself, as a programmer at work does. The project ties together several parts of the course and takes six to ten hours.\n\nThe project is checked in two layers. First, hidden tests and measurements check the program: they run your functions on data you have not seen, compare the answers with a reference, time the calls, measure the size or count the operations. Every goal of the project counts by its own check, and the report shows which goals are already reached. Then you write a short text about what you chose, why, what it costs and where your program stops working, and this text is graded on a rubric. All the criteria are shown in the lesson of the project before you start writing code.',
      'hook'),
    text('projects',
      'Выберите один проект из четырёх. Каждый урок проекта открыт, и любой из них засчитывает итоговый проект, поэтому остальные три можно пропустить или сделать потом.\n\n- **Маршрутизатор по городу.** Программа читает карту города из файла и отвечает на три вопроса: как доехать быстрее всего, как проехать через меньше всего перекрёстков и как объехать закрытую улицу. Проект опирается на модули 8, 9, 11 и 12, то есть на словари, цену алгоритма, кучу и поиск на графе.\n- **Архиватор.** Программа сжимает текст кодом Хаффмана, распаковывает его обратно и замечает повреждённый архив. Проект опирается на модули 3, 8, 11 и 13: кодирование и контрольную сумму, байты, кучу и жадный алгоритм.\n- **Своя машина Тьюринга.** Вы пишете на Python интерпретатор машин Тьюринга и три машины для него. Проект опирается на модули 6–8, 14 и 15.\n- **Поисковик по библиотеке.** Программа строит индекс каталога из 2 000 книг, находит книги по нескольким словам, упорядочивает их и подсказывает слово при опечатке. Проект опирается на модули 8, 9, 11 и 13, в том числе на динамическое программирование.\n\n' + RUBRIC_RU + ' Рубрику и запрос к нейросети вы увидите в конце урока проекта, а без нейросети текст можно оценить самому по той же рубрике.',
      'Choose one project of the four. Every project lesson is open, and any of them counts as the final project, so the other three can be skipped or done later.\n\n- **A router for the city.** The program reads the map of a town from a file and answers three questions: how to get somewhere fastest, how to pass through the fewest crossings and how to get round a closed street. The project rests on modules 8, 9, 11 and 12: dictionaries, the cost of an algorithm, the heap and graph search.\n- **An archiver.** The program compresses text with a Huffman code, unpacks it back and notices a damaged archive. The project rests on modules 3, 8, 11 and 13: encoding and the checksum, bytes, the heap and the greedy algorithm.\n- **Your own Turing machine.** You write an interpreter of Turing machines in Python and three machines for it. The project rests on modules 6–8, 14 and 15.\n- **A search engine for the library.** The program builds an index of a catalogue of 2,000 books, finds books by several words, ranks them and suggests a word for a typo. The project rests on modules 8, 9, 11 and 13, including dynamic programming.\n\n' + RUBRIC_EN + ' You will see the rubric and the request for the AI at the end of the project lesson, and without an AI you can grade the text yourself on the same rubric.'),
  ],
};

function projectLesson(o: { slug: string; title: ReturnType<typeof bi>; summary: ReturnType<typeof bi>; uses: string[]; sections: Section[] }): Lesson {
  return { id: `csintro.${o.slug}`, block: 'csintro', title: o.title, summary: o.summary, introduces: [], uses: o.uses, tier: 'plus', minutes: 600, sources: SOURCES, sections: o.sections };
}

export const ROUTER_LESSON = projectLesson({
  slug: 'project-router',
  title: bi('Проект: маршрутизатор по городу', 'Project: a router for the city'),
  summary: bi('Программа читает карту города из файла и находит самый быстрый путь, путь через меньше всего перекрёстков и объезд закрытой улицы, причём на карте из 2 000 перекрёстков каждый ответ приходит быстрее чем за десятую долю секунды.', 'The program reads the map of a town from a file and finds the fastest route, the route through the fewest crossings and the detour round a closed street, and on a map of 2,000 crossings every answer comes in less than a tenth of a second.'),
  uses: ['csintro.graph', 'csintro.weighted-graph', 'csintro.adjacency-list', 'csintro.shortest-path', 'csintro.dijkstra', 'csintro.bfs', 'csintro.priority-queue', 'csintro.big-o', 'csintro.dictionary', 'csintro.file-io'],
  sections: [
    text('situation',
      'Диспетчерская такси вымышленного города Веретеева переходит с бумажной карты на программу, и программу поручили вам. Диспетчеру нужны ответы на три вопроса. Первый вопрос — как быстрее всего доехать от одного перекрёстка до другого. Второй вопрос задают водители грузовиков, которым трудно поворачивать: как проехать через меньше всего перекрёстков, даже если дорога займёт больше времени. Третий вопрос возникает каждое утро, потому что какую-нибудь улицу закрывают на ремонт: как объехать её быстрее всего. Карта хранится в файле, и сначала посмотрите, как она записана.',
      'The taxi office of the invented town of Veretee is moving from a paper map to a program, and the program has been given to you. The dispatcher needs answers to three questions. The first is how to get from one crossing to another fastest. The second comes from lorry drivers, who find turns hard: how to pass through the fewest crossings, even if the trip takes longer. The third comes up every morning, because some street is closed for repairs: how to get round it fastest. The map is kept in a file, so first look at how it is written.',
      'hook'),
    projectEditor('look', ROUTER_LOOK, 'look', CITY_FILES),
    text('criteria',
      'Вот что значит «сделано хорошо» в этом проекте. Первая цель засчитывается, когда на 100 скрытых запросах к картам других городов, из 300 и из 800 перекрёстков, каждая функция возвращает путь, который существует на карте, начинается и кончается где нужно и имеет лучшую возможную длину. Если путей лучшей длины несколько, подходит любой из них. Вторая цель засчитывается, когда на карте из 2 000 перекрёстков каждый из девяти запросов отвечает меньше чем за 0,1 секунды. Подумайте заранее, какой из алгоритмов модуля 12 отвечает на каждый из трёх вопросов и что в нём станет узким местом на 2 000 перекрёстков: модули 9 и 11 помогут это оценить.\n\n' + RUBRIC_RU,
      'Here is what “done well” means in this project. The first goal counts when, on 100 hidden queries to the maps of other towns with 300 and 800 crossings, every function returns a route that exists on the map, starts and ends where it should and has the best possible length. If several routes have the best length, any of them will do. The second goal counts when, on a map of 2,000 crossings, each of nine queries answers in less than 0.1 seconds. Think in advance which algorithm of module 12 answers each of the three questions and what in it will become the bottleneck on 2,000 crossings: modules 9 and 11 help to estimate this.\n\n' + RUBRIC_EN),
    projectEditor('project', ROUTER, 'practice', CITY_FILES),
    text('writeup',
      'Когда обе цели засчитаны, опишите свою программу в поле ниже, в 300–600 словах. Расскажите, какой алгоритм отвечает на каждый из трёх вопросов и почему вы выбрали его, какую структуру данных вы выбрали для графа и для очереди перекрёстков, каков порядок роста каждой функции в зависимости от числа перекрёстков и улиц, сколько времени занял самый долгий запрос в отчёте проверки и на какой карте ваша программа дала бы неверный ответ или стала бы медленной. Например, подумайте, что случилось бы, если бы у некоторых улиц время проезда было отрицательным.',
      'When both goals count, describe your program in the field below in 300–600 words. Say which algorithm answers each of the three questions and why that one, which data structure you chose for the graph and for the queue of crossings, what the growth rate of each function is in terms of the number of crossings and streets, how long the slowest query in the check report took and on what map your program would give a wrong answer or become slow. For example, think about what would happen if some streets had a negative driving time.',
      'practice'),
    rubric('csintro.project-router'),
  ],
});

export const ARCHIVE_LESSON = projectLesson({
  slug: 'project-archive',
  title: bi('Проект: архиватор', 'Project: an archiver'),
  summary: bi('Программа сжимает каталог библиотеки кодом Хаффмана так, что архив занимает не больше 0,6 исходного размера, возвращает при распаковке исходный текст и замечает повреждённый архив.', 'The program compresses the library catalogue with a Huffman code so that the archive takes at most 0.6 of the original size, returns the original text when unpacking and notices a damaged archive.'),
  uses: ['csintro.huffman-code', 'csintro.utf8', 'csintro.compression', 'csintro.checksum', 'csintro.byte', 'csintro.priority-queue', 'csintro.greedy', 'csintro.dictionary', 'csintro.big-o'],
  sections: [
    text('situation',
      'Городская библиотека каждую ночь отправляет свой каталог в областной архив по медленному каналу, и чем меньше файл, тем быстрее идёт отправка. Иногда при передаче портится бит, и тогда архив должен сказать, что файл повреждён, а не выдать каталог с ошибками, которые никто не заметит. Вам поручили написать архиватор. Сначала посмотрите на каталог и на то, насколько по-разному часто встречаются в нём знаки.',
      'The town library sends its catalogue to the regional archive every night over a slow line, and the smaller the file, the faster it goes. Sometimes a bit gets corrupted on the way, and then the archive has to say that the file is damaged instead of giving a catalogue with mistakes nobody would notice. You have been asked to write the archiver. First look at the catalogue and at how unevenly often its characters occur.',
      'hook'),
    projectEditor('look', ARCHIVE_LOOK, 'look'),
    text('criteria',
      'Вот что значит «сделано хорошо» в этом проекте. Первая цель засчитывается, когда на 30 скрытых текстах, среди которых пустой текст, текст из одного знака, тексты с кириллицей и эмодзи и длинные повторы, распаковка архива возвращает в точности исходный текст. Вторая цель засчитывается, когда архив эталонного каталога, русского и английского, занимает не больше 0,6 его размера в кодировке UTF-8. Третья цель засчитывается, когда `decompress` завершается ошибкой на архиве, в котором изменили один бит или отрезали последний байт. Вспомните, что из модуля 3 хранится рядом с данными, чтобы замечать такие повреждения, и подумайте, как записать в архив таблицу кодов так, чтобы она занимала мало места.\n\n' + RUBRIC_RU,
      'Here is what “done well” means in this project. The first goal counts when, on 30 hidden texts, including the empty text, a one-character text, texts with Cyrillic letters and emoji and long repeats, unpacking the archive returns exactly the original text. The second goal counts when the archive of the reference catalogue, Russian and English, takes at most 0.6 of its size in UTF-8. The third goal counts when `decompress` ends with an error on an archive in which one bit was changed or the last byte was cut off. Recall what module 3 keeps next to the data to notice such damage, and think about how to write the code table into the archive so that it takes little space.\n\n' + RUBRIC_EN),
    projectEditor('project', ARCHIVE, 'practice'),
    text('writeup',
      'Когда все цели засчитаны, опишите свою программу в поле ниже, в 300–600 словах. Расскажите, что вы кодируете — знаки строки или байты UTF-8 — и почему, как устроен архив от первого байта до последнего, как вы строите код Хаффмана и сколько это стоит в зависимости от длины текста и числа разных знаков, какую долю исходного размера занял архив в отчёте проверки, какие повреждения ваша проверка заметит наверняка и какие пропустит, и на каких текстах ваш архив окажется больше исходного.',
      'When all goals count, describe your program in the field below in 300–600 words. Say what you encode, the characters of the string or the bytes of UTF-8, and why, how the archive is laid out from the first byte to the last, how you build the Huffman code and what it costs in terms of the length of the text and the number of different characters, what share of the original size the archive took in the check report, which damage your check is sure to notice and which it would miss, and on which texts your archive would be larger than the original.',
      'practice'),
    rubric('csintro.project-archive'),
  ],
});

export const TURING_LESSON = projectLesson({
  slug: 'project-turing',
  title: bi('Проект: своя машина Тьюринга', 'Project: your own Turing machine'),
  summary: bi('Вы пишете на Python интерпретатор машин Тьюринга, который выдаёт те же конфигурации, что и движок курса, и три машины для него: двоичное сложение, распознавание aⁿbⁿcⁿ и машину по своему выбору.', 'You write an interpreter of Turing machines in Python that gives the same configurations as the course engine, and three machines for it: binary addition, recognising aⁿbⁿcⁿ and a machine of your choice.'),
  uses: ['csintro.turing-machine', 'csintro.transition-table', 'csintro.configuration', 'csintro.halt', 'csintro.finite-automaton', 'csintro.universal-turing-machine', 'csintro.dictionary', 'csintro.tuple', 'csintro.function'],
  sections: [
    text('situation',
      'В модуле 14 машины Тьюринга выполнял движок курса, а вы писали для него таблицы. В этом проекте вы напишете такой движок сами, на Python, и тем самым повторите главную идею универсальной машины: программа, которая читает описание другой машины и выполняет его. Сначала посмотрите, как в проекте записывается машина и как выглядят её первые шаги.',
      'In module 14 the course engine ran Turing machines, and you wrote tables for it. In this project you write such an engine yourself, in Python, and so repeat the main idea of the universal machine: a program that reads the description of another machine and carries it out. First look at how the project writes a machine and what its first steps look like.',
      'hook'),
    projectEditor('look', TURING_LOOK, 'look'),
    text('criteria',
      'Вот что значит «сделано хорошо» в этом проекте. Первая цель засчитывается, когда ваша функция `run` на 20 скрытых машинах выдаёт тот же список конфигураций, что и движок машин Тьюринга этого курса: то же состояние, ту же клетку под головкой и те же непустые клетки после каждого шага. Машины проверки берутся случайно, поэтому они часто ходят влево от клетки 0, пишут пустой символ и останавливаются, когда правила нет. Вторая цель засчитывается, когда `ADD` на 12 лентах вида `1011+110` оставляет на ленте только двоичную сумму. Третья цель засчитывается, когда `ABC` на 15 лентах останавливается в верном состоянии, `yes` или `no`. Четвёртая цель засчитывается, когда ваша машина `MINE` останавливается на каждой ленте из `MINE_TAPES`; что она делает, вы объясните в тексте.\n\n' + RUBRIC_RU + ' В этом проекте текст обязательно должен объяснить, почему язык aⁿbⁿcⁿ не распознаёт ни один конечный автомат.',
      'Here is what “done well” means in this project. The first goal counts when your function `run` gives, on 20 hidden machines, the same list of configurations as the Turing machine engine of this course: the same state, the same cell under the head and the same non-blank cells after every step. The machines of the check are random, so they often move left of cell 0, write the blank symbol and halt when there is no rule. The second goal counts when `ADD` leaves only the binary sum on the tape on 12 tapes like `1011+110`. The third goal counts when `ABC` halts in the right state, `yes` or `no`, on 15 tapes. The fourth goal counts when your machine `MINE` halts on every tape of `MINE_TAPES`; what it does you explain in the text.\n\n' + RUBRIC_EN + ' In this project the text must explain why no finite automaton recognises the language aⁿbⁿcⁿ.'),
    projectEditor('project', TURING, 'practice'),
    text('writeup',
      'Когда все цели засчитаны, опишите свою работу в поле ниже, в 300–600 словах. Расскажите, как ваш интерпретатор хранит ленту и почему так удобнее, чем строкой, сколько стоит один шаг машины, как устроены машины `ADD` и `ABC` и сколько шагов им нужно в зависимости от длины ленты, что делает машина `MINE` и почему она всегда останавливается на своих лентах. Объясните, почему язык aⁿbⁿcⁿ не распознаёт ни один конечный автомат, и назовите то, что ваш интерпретатор не умеет проверить заранее ни для какой машины.',
      'When all goals count, describe your work in the field below in 300–600 words. Say how your interpreter keeps the tape and why this is more convenient than a string, what one step of a machine costs, how the machines `ADD` and `ABC` work and how many steps they need in terms of the length of the tape, what the machine `MINE` does and why it always halts on its tapes. Explain why no finite automaton recognises the language aⁿbⁿcⁿ, and name what your interpreter cannot check in advance for every machine.',
      'practice'),
    rubric('csintro.project-turing'),
  ],
});

export const SEARCH_LESSON = projectLesson({
  slug: 'project-search',
  title: bi('Проект: поисковик по библиотеке', 'Project: a search engine for the library'),
  summary: bi('Программа строит индекс каталога из 2 000 книг, находит и упорядочивает книги по нескольким словам хотя бы в 20 раз быстрее полного перебора и подсказывает слово при опечатке.', 'The program builds an index of a catalogue of 2,000 books, finds and ranks books by several words at least 20 times faster than a full scan and suggests a word for a typo.'),
  uses: ['csintro.dictionary', 'csintro.set', 'csintro.hash-table', 'csintro.linear-search', 'csintro.big-o', 'csintro.sorting', 'csintro.dynamic-programming', 'csintro.string'],
  sections: [
    text('situation',
      'Читатели городской библиотеки ищут книги по словам: «маяк капитан», «война письмо». Сейчас поиск просматривает весь каталог на каждый запрос, и в часы, когда читателей много, он не успевает. Вам поручили написать поисковик, который заранее готовит индекс, отвечает на запрос, не читая весь каталог, ставит наверх самые подходящие книги и подсказывает слово, если читатель ошибся в нём одной буквой. Сначала посмотрите, как устроен каталог и как работает поиск сейчас.',
      'Readers of the town library look for books by words: “lighthouse captain”, “war letter”. Now the search reads the whole catalogue for every query, and at busy hours it cannot keep up. You have been asked to write a search engine that prepares an index in advance, answers a query without reading the whole catalogue, puts the most fitting books on top and suggests a word if a reader got one letter of it wrong. First look at how the catalogue is arranged and how the search works now.',
      'hook'),
    projectEditor('look', SEARCH_LOOK, 'look'),
    text('criteria',
      'Вот что значит «сделано хорошо» в этом проекте. Первая цель засчитывается, когда на 50 скрытых запросах к каталогам на двух языках функция `search` возвращает те же номера книг в том же порядке, что и эталон; среди запросов есть слова с заглавной буквы и знаками препинания и слова, которых нет в каталоге. Вторая цель засчитывается, когда на 10 запросах ваша `search` выполняет хотя бы в 20 раз меньше строк Python, чем полный перебор каталога: проверка считает выполненные строки обеих функций. Построение индекса в этот счёт не входит. Третья цель засчитывается, когда на 12 словах с одной опечаткой `suggest` возвращает слово каталога на расстоянии 1. Вспомните, какая структура данных из модулей 8 и 11 отвечает на вопрос «где встречается слово» за постоянное в среднем время, а расстояние между словами считает динамическое программирование из модуля 13.\n\n' + RUBRIC_RU,
      'Here is what “done well” means in this project. The first goal counts when, on 50 hidden queries to catalogues in two languages, the function `search` returns the same book numbers in the same order as the reference; the queries include words with a capital letter and punctuation and words that are not in the catalogue. The second goal counts when, on 10 queries, your `search` executes at least 20 times fewer lines of Python than a full scan of the catalogue: the check counts the executed lines of both functions. Building the index is not part of this count. The third goal counts when, on 12 words with one typo, `suggest` returns a catalogue word at distance 1. Recall which data structure of modules 8 and 11 answers the question “where does a word occur” in constant time on average, and remember that the distance between words is computed by the dynamic programming of module 13.\n\n' + RUBRIC_EN),
    projectEditor('project', SEARCH, 'practice'),
    text('writeup',
      'Когда все цели засчитаны, опишите свою программу в поле ниже, в 300–600 словах. Расскажите, как устроен ваш индекс и сколько памяти он занимает по сравнению с каталогом, как `search` находит книги, в которых есть все слова запроса, и почему это быстрее перебора, каков порядок роста построения индекса, поиска и подсказки, во сколько раз ваш поиск оказался быстрее перебора в отчёте проверки, и на каких запросах это преимущество исчезает. Объясните, как вы ищете слово на расстоянии 1 и что станет с подсказкой, если в каталоге будет миллион разных слов.',
      'When all goals count, describe your program in the field below in 300–600 words. Say how your index is built and how much memory it takes compared with the catalogue, how `search` finds the books that contain every word of the query and why this is faster than a scan, what the growth rate of building the index, of the search and of the suggestion is, how many times faster than a scan your search was in the check report, and on which queries this advantage disappears. Explain how you look for a word at distance 1 and what would happen to the suggestion if the catalogue had a million different words.',
      'practice'),
    rubric('csintro.project-search'),
  ],
});

export const M24_LESSON_LIST: Lesson[] = [INTRO, ROUTER_LESSON, ARCHIVE_LESSON, TURING_LESSON, SEARCH_LESSON];
