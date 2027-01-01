// Lessons of module 1 «Первая программа и что такое вычисление» (plan §5,
// module 1): the first program, the first error, what computation is, the
// course map, the warehouse lab and the module quiz.

import { bi } from '../../../core/i18n';
import type { Lesson, Section, SourceLink } from '../../../core/types';
import { S, both } from '../sources';
import { code, more, quiz, text } from '../shared';
import { AMBIGUOUS, QUIZ_IDS, ROUTE_ORDER } from './quiz';
import { GLUE, GREET, LAB, LEAP, NAME, OWN, QUOTE, RUN } from './tasks';

const src = (title: string, url: string): SourceLink => ({ title, url });
const chmBug = src('Computer History Museum: This Day in History, September 9 (1947, the moth in the Harvard Mark II)', 'https://www.computerhistory.org/tdih/September/9/');
const edisonBug = src('Magoun A. B., Israel P. Did You Know? Edison Coined the Term “Bug” (IEEE Spectrum, 2013)', 'https://spectrum.ieee.org/did-you-know-edison-coined-the-term-bug');
const knuthAlg = src('Knuth D. E. The Art of Computer Programming, vol. 1, §1.1 Algorithms', 'https://www-cs-faculty.stanford.edu/~knuth/taocp.html');


// ── 1.1 ──

const L11: Lesson = {
  id: 'csintro.first-program',
  block: 'csintro',
  title: bi('Первая программа', 'The first program'),
  summary: bi('Вы запускаете первую программу на Python на самой странице, меняете её и учитесь предсказывать, что она напечатает.', 'You run your first Python program right on the page, change it and learn to predict what it will print.'),
  introduces: ['csintro.program', 'csintro.interpreter-run', 'csintro.print'],
  uses: [],
  tier: 'core',
  minutes: 25,
  sources: both(S.pythonIntro, S.pythonTutorial, S.primm),
  sections: [
    text(
      'situation',
      'Склад «Северная пристань» в Брегенце-на-Лете получает за ночь 1 200 заказов, и кладовщица Мила каждое утро два часа раскладывает их по маршрутам вручную. Однажды её брат пишет на телефоне десять строк, которые делают ту же работу за секунду. Этот модуль объясняет, что это за строки и что в них происходит, а начнётся он с того, что вы сами запустите такие строки.',
      'The North Wharf warehouse in Bregenz-on-Lethe receives 1,200 orders overnight, and every morning the storekeeper Mila spends two hours dividing them among the routes by hand. One day her brother writes ten lines on his phone that do the same job in a second. This module explains what those lines are and what happens in them, and it starts with you running such lines yourself.',
      'hook',
    ),
    code('run', RUN, { step: 'hook' }),
    text(
      'what-happened',
      'В редакторе было три строки, и в панели вывода появились три строки. Текст в редакторе называется [[csintro.program|программой]]: он написан по строгим правилам языка Python, и каждая строка говорит, что сделать. Слово `print` означает «напечатай»: всё, что стоит у него в скобках, появляется в панели вывода. Текст в кавычках печатается как есть, а запись `365 * 24 * 60 * 60` стоит без кавычек, поэтому Python сначала вычисляет её и печатает уже результат, то есть число 31536000.\n\nКогда вы нажали «Запустить», программу получил интерпретатор Python. Это тоже программа: она читает текст строку за строкой сверху вниз и сразу выполняет каждую строку, поэтому строки вывода идут в том же порядке, что и строки программы.',
      'The editor had three lines, and three lines appeared in the output panel. The text in the editor is called a [[csintro.program|program]]: it is written by the strict rules of the Python language, and each line says what to do. The word `print` means “print”: whatever is in its brackets appears in the output panel. Text in quotation marks is printed as it is, while Python first works out `365 * 24 * 60 * 60` without quotation marks and prints the result, the number 31536000.\n\nWhen you pressed Run, the program went to the Python interpreter. It is a program too: it reads the text line by line from top to bottom and carries out each line at once, so the lines of output come in the same order as the lines of the program.',
    ),
    text(
      'change-intro',
      'Теперь измените программу сами. Задания ниже идут по нарастанию, и проверка каждого смотрит только на то, что программа напечатала.',
      'Now change the program yourself. The tasks below grow in difficulty, and the check of each looks only at what the program printed.',
      'try',
      bi('Измените программу', 'Change the program'),
    ),
    code('greet', GREET),
    code('leap', LEAP),
    code('own', OWN),
    text(
      'predict-intro',
      'Программист почти всегда заранее знает, что напечатает его программа, а запуск лишь подтверждает это. Попробуйте так же: прочитайте каждую программу ниже, впишите, что она напечатает, и только потом запустите её в редакторе под вопросами.\n\nДля этого нужно знать одно правило Python. Деление знаком `/` всегда даёт число с дробной частью, даже если числа делятся нацело: `10 / 5` печатается как `2.0`, а не как `2`. Умножение Python выполняет раньше сложения и вычитания, как в школьной арифметике.',
      'A programmer almost always knows in advance what the program will print, and the run only confirms it. Try doing the same: read each program below, write down what it will print, and only then run it in the editor under the questions.\n\nOne rule of Python is needed for this. Division with `/` always gives a number with a fractional part, even when the numbers divide evenly: `10 / 5` prints as `2.0`, not `2`. Python does multiplication before addition and subtraction, as in school arithmetic.',
      'try',
      bi('Предскажите вывод', 'Predict the output'),
    ),
    quiz('predict', QUIZ_IDS.l11.slice(2)),
    code('predict-run', {
      id: 'csintro.m01.predict-run',
      trace: false,
      title: bi('Проверьте свои предсказания', 'Check your predictions'),
      prompt: bi('Здесь обе программы из вопросов. Запустите их и сравните вывод со своими ответами.', 'Both programs from the questions are here. Run them and compare the output with your answers.'),
      starter: 'print(60 * 60 * 24)\nprint(1200 / 50)\nprint(1200 - 50 * 20)\n',
    }),
    quiz('exit', QUIZ_IDS.l11.slice(0, 2)),
  ],
};

// ── 1.2 ──

const L12: Lesson = {
  id: 'csintro.first-error',
  block: 'csintro',
  title: bi('Как читать сообщения об ошибках', 'How to read error messages'),
  summary: bi('Вы читаете сообщения Python об ошибках, чините три сломанные программы и узнаёте, откуда взялось слово «баг» и что в популярной истории о нём неверно.', 'You read Python’s error messages, fix three broken programs and learn where the word “bug” came from and what the popular story about it gets wrong.'),
  introduces: ['csintro.error-message', 'csintro.bug'],
  uses: ['csintro.program', 'csintro.print'],
  tier: 'core',
  minutes: 20,
  sources: both(S.pythonErrors, S.bugLog, chmBug, edisonBug),
  sections: [
    text(
      'calm',
      'Программы почти никогда не работают с первого раза, даже у тех, кто пишет их много лет. Если Python не может выполнить строку, он останавливается и печатает [[csintro.error-message|сообщение об ошибке]]. Такое сообщение не означает ни наказания, ни поломки компьютера: интерпретатор сообщает, в каком месте он не понял текст и почему. Запустите программу ниже и посмотрите на такое сообщение.',
      'Programs almost never work the first time, even for people who have written them for years. If Python cannot carry out a line, it stops and prints an [[csintro.error-message|error message]]. Such a message means neither a punishment nor a broken computer: the interpreter says where it did not understand the text and why. Run the program below and look at such a message.',
      'hook',
    ),
    code('quote', QUOTE, { step: 'hook' }),
    text(
      'anatomy',
      'Сообщение читается снизу вверх. В последней строке стоит вид ошибки и короткое объяснение: здесь это `SyntaxError`, и такой вид ошибки означает, что Python не разобрал текст по правилам языка, потому что строка в кавычках началась, но не закончилась. Выше указано место: имя файла `main.py` и номер строки, а под самой строкой программы стоит значок `^`, который показывает, на каком месте Python остановился. Под панелью вывода редактор объясняет то же самое простыми словами.\n\nОшибки бывают разных видов, и вид подсказывает, что искать. `NameError` означает, что в программе встретилось имя, которого Python не знает, чаще всего из-за опечатки. `TypeError` означает, что действие не подходит к таким данным, например текст нельзя сложить с числом. Исправьте две программы ниже, пользуясь сообщениями об ошибках.',
      'The message is read from the bottom up. The last line holds the kind of error and a short explanation: here it is `SyntaxError`, meaning Python could not parse the text by the rules of the language, because a string in quotation marks began and never ended. Above it is the place: the file name `main.py` and the line number, and under the program line itself a `^` mark shows the spot where Python stopped. Under the output panel the editor explains the same in plain words.\n\nErrors come in different kinds, and the kind tells you what to look for. `NameError` means the program used a name Python does not know, most often because of a typo. `TypeError` means an action does not fit such data; for example, text cannot be added to a number. Fix the two programs below using their error messages.',
    ),
    code('name', NAME, { step: 'practice' }),
    code('glue', GLUE, { step: 'practice' }),
    text('bug-word', 'Ошибку в программе называют [[csintro.bug|багом]], от английского bug, то есть «жук».', 'A mistake in a program is called a [[csintro.bug|bug]], from the English word for an insect.'),
    ...more(text(
      'bug-story',
      '9 сентября 1947 года в Гарвардском университете испытывали вычислительную машину Mark II, собранную из электромеханических реле. Между контактами реле № 70 на панели F команда нашла застрявшего мотылька. Его вклеили в журнал машины и подписали: «First actual case of bug being found», то есть «первый настоящий случай, когда нашли жука».\n\n![Страница журнала машины Mark II с вклеенным мотыльком и подписью «First actual case of bug being found»](media/csintro/bug-log-1947.jpg "Страница журнала Mark II, 9 сентября 1947 года. Фото: Naval History and Heritage Command, NH 96566-KN, общественное достояние")\n\nВ популярном пересказе из этой истории обычно делают два вывода, и оба неверны. Первый: будто слово «баг» тогда и появилось. Но подпись смешна как раз потому, что слово уже было в ходу: инженеры называли так неполадки задолго до 1947 года, и, например, Томас Эдисон в 1878 году писал в письмах о «bug» в своих изобретениях. Второй вывод: будто мотылька нашла Грейс Хоппер, одна из первых программистов. Хоппер работала в этой команде и потом много раз рассказывала эту историю на лекциях, поэтому находку и стали приписывать ей, но запись в журнале сделал другой член команды.\n\nТак же курс будет разбирать и другие известные истории: сначала он излагает факт, затем называет источник, а затем показывает, что в популярном пересказе неверно.',
      'On 9 September 1947 the Mark II, a calculating machine built from electromechanical relays, was being tested at Harvard University. Between the contacts of relay No. 70 on panel F the team found a trapped moth. They taped it into the machine’s log book with the note “First actual case of bug being found”.\n\n![A page of the Mark II log book with a moth taped in and the note “First actual case of bug being found”](media/csintro/bug-log-1947.jpg "A page of the Mark II log book, 9 September 1947. Photo: Naval History and Heritage Command, NH 96566-KN, public domain")\n\nPopular retellings usually draw two conclusions from this story, and both are wrong. The first is that the word “bug” appeared then. But the note is funny because the word was already in use: engineers had called faults that long before 1947, and Thomas Edison, for example, wrote in his letters of a “bug” in his inventions in 1878. The second is that Grace Hopper, one of the first programmers, found the moth. Hopper worked in that team and later told the story many times in her lectures, which is why people came to credit her with the find, but another member of the team made the log entry.\n\nThe course will treat other famous stories the same way: first the fact, then the source, and then what the popular retelling gets wrong.',
      'explain',
      bi('Откуда слово «баг»', 'Where the word “bug” comes from'),
    )),
    quiz('exit', QUIZ_IDS.l12),
  ],
};

// ── 1.3 ──


const L13: Lesson = {
  id: 'csintro.what-is-computation',
  block: 'csintro',
  title: bi('Что такое вычисление', 'What computation is'),
  summary: bi('На машине из трёх правил вы видите, что вычисление — это преобразование символов по правилам без понимания их смысла, и узнаёте, что делает набор шагов алгоритмом.', 'On a machine of three rules you see that computation is transforming symbols by rules without understanding what they mean, and you learn what makes a set of steps an algorithm.'),
  introduces: ['csintro.computation', 'csintro.algorithm'],
  uses: ['csintro.program'],
  tier: 'core',
  minutes: 30,
  sources: both(knuthAlg, S.sicp, S.sedgewick),
  sections: [
    text(
      'question',
      'Вернёмся к брату Милы, чьи десять строк раскладывают заказы за секунду. Понимают ли эти строки, что такое заказ, маршрут или склад? Чтобы ответить, посмотрите на машину, которая устроена гораздо проще любого компьютера, но работает по тому же принципу. У неё есть лента из клеток с нулями и единицами, указатель над одной клеткой, карточка режима и таблица из трёх строк.',
      'Let us return to Mila’s brother, whose ten lines divide the orders among the routes in a second. Do those lines understand what an order, a route or a warehouse is? To answer, look at a machine that is far simpler than any computer but works on the same principle. It has a tape of cells with zeros and ones, a pointer over one cell, a mode card and a table of three rows.',
      'hook',
    ),
    { id: 'machine', kind: 'explainer', step: 'look', explainer: 'csintro.rule-machine' },
    text(
      'computation',
      'Машина прибавила к числу единицу, хотя в её таблице нет ни слова о числах и сложении: она лишь сверяла режим и символ под указателем со строками таблицы. Это и есть [[csintro.computation|вычисление]] в том смысле, в каком его понимает информатика: преобразование символов по заданным правилам, которое можно выполнять механически, не понимая, что символы значат. Десять строк брата Милы тоже ничего не «думают» о заказах, а переставляют символы по правилам языка.',
      'The machine added one to the number, although its table says nothing about numbers or addition: it only matched the mode and the symbol under the pointer against the rows of the table. This is [[csintro.computation|computation]] in the sense computer science gives the word: transforming symbols by given rules, which can be done mechanically without understanding what the symbols mean. Mila’s brother’s ten lines do not “think” about orders either; they rearrange symbols by the rules of the language.',
    ),
    text(
      'algorithm',
      'Набор правил, который можно выполнить механически, называют [[csintro.algorithm|алгоритмом]]. Неформально алгоритм — это конечный набор однозначных шагов, который решает задачу для любых допустимых исходных данных. Однозначность означает, что любой исполнитель, человек или машина, выполнит каждый шаг одинаково, а конечность означает, что работа когда-нибудь заканчивается. Рецепт борща похож на алгоритм, но шаг «посолить по вкусу» один повар выполнит щепоткой, другой ложкой, а машина не выполнит вовсе, поэтому в строгом смысле рецепт алгоритмом не является.',
      'A set of rules that can be carried out mechanically is called an [[csintro.algorithm|algorithm]]. Informally, an algorithm is a finite set of unambiguous steps that solves a problem for any allowed input. Unambiguous means that anyone carrying it out, a person or a machine, does each step the same way, and finite means that the work ends at some point. A borscht recipe looks like an algorithm, but one cook does the step “salt to taste” with a pinch, another with a spoonful, and a machine cannot do it at all, so in the strict sense the recipe is not an algorithm.',
    ),
    { id: 'route-order', kind: 'quiz', step: 'practice', items: [ROUTE_ORDER.id] } satisfies Section,
    { id: 'ambiguous', kind: 'quiz', step: 'practice', items: [AMBIGUOUS.id] } satisfies Section,
    quiz('exit', QUIZ_IDS.l13),
  ],
};

// ── 1.4 ──


const L14: Lesson = {
  id: 'csintro.course-map',
  block: 'csintro',
  title: bi('Карта курса', 'The course map'),
  summary: bi('Карта показывает шесть частей курса как районы города, и в каждом районе вас ждут главный вопрос части и маленькая модель, которую можно потрогать уже сейчас.', 'The map shows the six parts of the course as districts of a city, and each district holds the main question of its part and a small model you can try right now.'),
  introduces: [],
  uses: ['csintro.computation', 'csintro.algorithm'],
  tier: 'core',
  minutes: 15,
  sources: both(S.cs50, S.mit6100, S.acm2023),
  sections: [
    text(
      'why-map',
      'Вы уже запустили программу, прочитали сообщение об ошибке и посмотрели, как машина вычисляет, не понимая смысла. Весь остальной курс отвечает на три вопроса, которые из этого вырастают: что такое информация и как машина её хранит, что такое алгоритм и сколько он стоит, и что в принципе можно вычислить. Курс разбит на шесть частей, и на карте ниже они нарисованы как районы Брегенца-на-Лете.',
      'You have already run a program, read an error message and watched a machine compute without understanding meaning. The rest of the course answers three questions that grow out of this: what information is and how a machine stores it, what an algorithm is and what it costs, and what can be computed at all. The course is split into six parts, and the map below draws them as districts of Bregenz-on-Lethe.',
      'hook',
    ),
    { id: 'map', kind: 'explainer', step: 'look', explainer: 'csintro.course-map' },
    text(
      'levels',
      'Пройти курс можно на одном из трёх уровней подачи, и уровень меняет только то, насколько подробно объясняется материал, а не задания и проверки. На уровне «Новичок» каждая идея объясняется с нуля. На уровне «Средний» короче объясняется то, что программист обычно уже знает из практики, а истории идей показаны в свёрнутом виде. На уровне «Опытный» остаются в основном модели, задания и первоисточники. Уровень можно поменять в любой момент, и пройденные уроки при этом останутся засчитанными.\n\nЕсли вы уже писали программы, в начале каждой части есть проверка «Покажи, что уже умеешь»: сданная проверка засчитывает уроки части, и можно сразу перейти к новому материалу.',
      'You can take the course at one of three levels of presentation, and the level changes only how much the material is explained, not the tasks or the checks. At the Beginner level every idea is explained from scratch. At the Intermediate level what a programmer usually knows from practice is explained more briefly, and the stories behind the ideas are collapsed. At the Experienced level mostly the models, the tasks and the original sources remain. You can change the level at any moment, and the lessons you have finished stay counted.\n\nIf you have written programs before, each part opens with a “Show what you already know” check: passing it counts the part’s lessons, and you can go straight on to the new material.',
      'explain',
    ),
  ],
};

// ── Lab 1.L ──

const LAB_LESSON: Lesson = {
  id: 'csintro.m01.lab-warehouse',
  block: 'csintro',
  title: bi('Лабораторная: калькулятор склада', 'Lab: the warehouse calculator'),
  summary: bi('Программа по числу заказов и скорости сборщика считает, сколько часов займёт работа и сколько сборщиков нужно на шестичасовую смену.', 'A program uses the number of orders and a picker’s speed to work out how many hours the job takes and how many pickers a six-hour shift needs.'),
  introduces: [],
  uses: ['csintro.program', 'csintro.print', 'csintro.error-message', 'csintro.algorithm'],
  tier: 'core',
  minutes: 20,
  sources: both(S.pythonIntro),
  sections: [
    text(
      'task',
      'Мила хочет каждую ночь знать две вещи: сколько часов займёт сборка всех заказов у одного сборщика и сколько сборщиков нужно вызвать, чтобы уложиться в смену из шести часов. Для этого хватит короткой программы, которую вы напишете сами.\n\nСтроки `orders = 1200` и `speed = 50` в программе уже написаны. Каждая из них даёт числу имя, и дальше в программе можно писать `orders` вместо 1200, а Python подставит число сам. Это объяснение пока упрощённое, а что в точности происходит при такой записи, курс разберёт в модуле 5. Вам нужно дописать расчёт, причём программа должна вычислять ответ из этих имён, а не печатать готовое число: проверка подставит в эти строки другие числа и посмотрит, верен ли вывод и для них.',
      'Every night Mila wants to know two things: how many hours it will take one picker to pick all the orders, and how many pickers to call in to finish within a six-hour shift. A short program that you write yourself is enough for this.\n\nThe lines `orders = 1200` and `speed = 50` are already written in the program. Each of them gives a number a name, and further on you can write `orders` instead of 1200, and Python fills in the number itself. This explanation is simplified for now; module 5 shows exactly what happens in such a line. Your job is to write the calculation, and the program must compute the answer from these names rather than print a ready number: the check will put other numbers into these lines and see whether the output is right for them too.',
      'practice',
    ),
    code('lab', LAB, { step: 'practice' }),
    text(
      'after',
      'Округлять вверх приходится потому, что неполного сборщика вызвать нельзя. Если по расчёту выходит примерно 4.17 сборщика, обычное округление дало бы четверых, и четверо не успели бы собрать за смену все заказы. Поэтому `ceil` превращает 4.17 в пятерых, а ровно 4.0 оставляет четверыми.',
      'Rounding up is needed because you cannot call in part of a picker. If the calculation gives about 4.17 pickers, ordinary rounding would give four, and four would not manage to pick all the orders in a shift. So `ceil` turns 4.17 into five people and leaves exactly 4.0 as four.',
      'explain',
    ),
  ],
};

// ── Final ──

const FINAL_LESSON: Lesson = {
  id: 'csintro.m01.final',
  block: 'csintro',
  title: bi('Итоги модуля 1', 'Module 1 review'),
  summary: bi('Четыре вопроса по всему модулю: что напечатает программа, где в ней ошибка, что такое алгоритм и как машина делает один шаг.', 'Four questions on the whole module: what a program prints, where its error is, what an algorithm is and how the machine takes one step.'),
  introduces: [],
  uses: ['csintro.program', 'csintro.print', 'csintro.error-message', 'csintro.computation', 'csintro.algorithm'],
  tier: 'core',
  minutes: 10,
  sources: both(S.pythonTutorial),
  sections: [
    text(
      'recap',
      'В этом модуле вы запустили первую программу и узнали, что интерпретатор выполняет её строки по очереди и в точности так, как они написаны. Вы научились читать сообщение об ошибке снизу вверх и увидели, что вычисление — это преобразование символов по правилам, для которого понимать смысл символов не нужно. Четыре вопроса ниже проверяют всё это вместе, а после них откроется экзамен модуля.',
      'In this module you ran your first program and learned that the interpreter carries out its lines one after another and exactly as written. You learned to read an error message from the bottom up and saw that computation is transforming symbols by rules, which needs no understanding of what the symbols mean. The four questions below check all of this together, and after them the module exam opens.',
    ),
    quiz('final', QUIZ_IDS.final),
  ],
};

export const M01_LESSONS: Lesson[] = [L11, L12, L13, L14, LAB_LESSON, FINAL_LESSON];
