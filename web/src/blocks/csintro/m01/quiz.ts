// Quiz items of module 1: the exit questions of each lesson, the module
// quiz of lesson m01.final and the level check of the module.

import { bi } from '../../../core/i18n';
import type { PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict } from '../shared';

const id = (x: string) => `csintro.m01.${x}`;

// ── Lesson 1.1 ──

const Q11: QuizItem[] = [
  mcq(
    id('what-program'),
    bi('Что из этого точнее всего описывает программу?', 'Which of these describes a program most accurately?'),
    options(
      [bi('Текст, написанный по строгим правилам языка, который машина выполняет шаг за шагом', 'A text written by the strict rules of a language, which a machine carries out step by step'), bi('Да: программа — это текст, и у Python есть правила, по которым он этот текст читает и выполняет.', 'Yes: a program is a text, and Python has rules by which it reads and carries out that text.')],
      [bi('Окно с кнопками, которое открывается на экране', 'A window with buttons that opens on the screen'), bi('Окно с кнопками — лишь то, что показывают на экране некоторые программы. Программа из урока не открывала окон, а печатала строки в панель вывода.', 'A window is only what some programs show. The program of this lesson opened no windows; it printed lines into the output panel.')],
      [bi('Устройство внутри компьютера, которое умеет считать', 'A device inside the computer that can count'), bi('Устройство — это то, на чём программа работает. Саму программу вы видели в редакторе, и она состояла из нескольких строк текста.', 'A device is what a program runs on. You saw the program itself in the editor: it is a few lines of text.')],
    ),
    { concepts: ['csintro.program'] },
  ),
  mcq(
    id('who-runs'),
    bi('Вы нажали «Запустить». Что происходит со строками программы?', 'You pressed Run. What happens to the lines of the program?'),
    options(
      [bi('Интерпретатор Python читает их по очереди сверху вниз и сразу выполняет каждую', 'The Python interpreter reads them in turn from top to bottom and carries out each one at once'), bi('Так и есть: поэтому первая строка вывода появилась от первой строки программы.', 'That is right: this is why the first line of output came from the first line of the program.')],
      [bi('Компьютер сначала понимает смысл всей программы, а потом решает, что напечатать', 'The computer first understands the meaning of the whole program and then decides what to print'), bi('Интерпретатор не понимает смысла: он выполняет строки по правилам языка, одну за другой.', 'The interpreter understands no meaning: it carries out the lines one after another by the rules of the language.')],
      [bi('Строки выполняются все одновременно, поэтому порядок неважен', 'All the lines run at the same time, so their order does not matter'), bi('Порядок важен: поменяйте местами две строки с print, и вывод поменяется тоже.', 'The order matters: swap two lines with print, and the output swaps too.')],
    ),
    { concepts: ['csintro.interpreter-run'] },
  ),
  predict(id('p-day'), bi('Что напечатает эта программа?', 'What will this program print?'), 'print(60 * 60 * 24)\n', { concepts: ['csintro.print'] }),
  predict(
    id('p-orders'),
    bi('Что напечатает эта программа? Обратите внимание на деление.', 'What will this program print? Pay attention to the division.'),
    'print(1200 / 50)\nprint(1200 - 50 * 20)\n',
    { concepts: ['csintro.print'], explain: bi('Деление знаком / в Python всегда даёт число с дробной частью, поэтому печатается 24.0, а не 24. Во второй строке умножение выполняется раньше вычитания, как в школьной арифметике.', 'Division with / in Python always gives a number with a fractional part, so it prints 24.0, not 24. In the second line the multiplication comes before the subtraction, as in school arithmetic.') },
  ),
];

// ── Lesson 1.2 ──

const Q12: QuizItem[] = [
  mcq(
    id('read-error'),
    bi(
      'Программа остановилась с таким сообщением:\n\n```\nTraceback (most recent call last):\n  File "main.py", line 3, in <module>\n    print(total)\nNameError: name \'total\' is not defined\n```\n\nЧто случилось?',
      'The program stopped with this message:\n\n```\nTraceback (most recent call last):\n  File "main.py", line 3, in <module>\n    print(total)\nNameError: name \'total\' is not defined\n```\n\nWhat happened?',
    ),
    options(
      [bi('В строке 3 используется имя total, которого Python не знает', 'Line 3 uses the name total, which Python does not know'), bi('Да: последняя строка сообщения называет вид ошибки и объясняет его, а строка с File указывает место.', 'Yes: the last line of the message names the kind of error and explains it, and the line with File points to the place.')],
      [bi('Ошибка в первой строке программы, потому что сообщение начинается с Traceback', 'The error is in the first line of the program, because the message starts with Traceback'), bi('Traceback — это только заголовок сообщения. Номер строки с ошибкой стоит после слова line.', 'Traceback is only the heading of the message. The number of the faulty line comes after the word line.')],
      [bi('Python сломался, и программу нужно запустить ещё раз', 'Python broke down, and the program needs to be run again'), bi('Python исправен: он точно сообщил, что ему непонятно. Повторный запуск даст то же сообщение, пока текст программы не исправлен.', 'Python is fine: it reported exactly what it did not understand. Running again gives the same message until the program text is fixed.')],
    ),
    { concepts: ['csintro.error-message'] },
  ),
  mcq(
    id('moth'),
    bi('Что из этого верно об истории с мотыльком в журнале машины Mark II?', 'Which of these is true about the story of the moth in the Mark II log book?'),
    options(
      [bi('Слово «bug» для неисправности инженеры употребляли и до 1947 года, поэтому запись в журнале — шутка', 'Engineers used the word “bug” for a fault before 1947 too, which is why the log entry is a joke'), bi('Да: Эдисон называл этим словом неполадки своих изобретений ещё в 1878 году, а операторы Mark II обыграли знакомое слово, найдя настоящее насекомое.', 'Yes: Edison used the word for the faults of his inventions back in 1878, and the Mark II operators played on a familiar word when they found a real insect.')],
      [bi('Слово «баг» придумали в 1947 году, когда нашли мотылька', 'The word “bug” was invented in 1947, when the moth was found'), bi('Подпись «First actual case of bug being found», то есть «первый настоящий случай, когда нашли жука», смешна как раз потому, что слово уже было в ходу.', 'The note “First actual case of bug being found” is funny because the word was already in use.')],
      [bi('Мотылька нашла и вклеила в журнал сама Грейс Хоппер', 'Grace Hopper herself found the moth and taped it into the log book'), bi('Запись в журнале сделала не Хоппер, а другой член команды. Хоппер работала в этой команде и потом много раз рассказывала эту историю на лекциях, поэтому находку и стали приписывать ей.', 'Another member of the team, not Hopper, made the entry. Hopper worked in that team and later told the story many times in her lectures, which is why people came to credit her with the find.')],
    ),
    { concepts: ['csintro.bug'] },
  ),
  {
    id: id('find-typo'),
    kind: 'bugfind',
    prompt: bi('Программа должна напечатать, сколько коробок на трёх палетах, но останавливается с ошибкой NameError. В какой строке ошибка?', 'The program should print how many boxes are on three pallets, but it stops with a NameError. Which line has the error?'),
    code: 'boxes = 40\npallets = 3\nprint(boxes * palets)\n',
    lang: 'python',
    bug: [3],
    why: {
      1: bi('Эта строка связывает имя boxes с числом 40, и с ней всё в порядке.', 'This line binds the name boxes to the number 40, and it is fine.'),
      2: bi('Эта строка связывает имя pallets с числом 3. Посмотрите внимательно, как это имя написано здесь и в следующей строке.', 'This line binds the name pallets to the number 3. Look carefully at how the name is spelled here and in the next line.'),
      3: bi('В этой строке написано palets с одной буквой l, а такого имени в программе нет, поэтому Python сообщает NameError.', 'Here it says palets with one letter l, and the program has no such name, so Python reports a NameError.'),
    },
    concepts: ['csintro.error-message'],
  },
];

// ── Lesson 1.3 ──

export const ROUTE_ORDER: QuizItem = {
  id: id('route-order'),
  kind: 'order',
  prompt: bi('Мила раскладывает ночные заказы по маршрутам. Расставьте шаги так, чтобы их мог выполнить человек, который видит склад впервые.', 'Mila divides the night orders among the routes. Put the steps in an order that someone who sees the warehouse for the first time could follow.'),
  steps: [
    { id: 'take', text: bi('Возьмите верхний заказ из стопки', 'Take the top order from the pile') },
    { id: 'read', text: bi('Прочитайте на нём район доставки', 'Read the delivery district on it') },
    { id: 'look', text: bi('Найдите этот район в таблице маршрутов и посмотрите номер маршрута', 'Find that district in the table of routes and look up the route number') },
    { id: 'put', text: bi('Положите заказ в ящик с этим номером', 'Put the order into the box with that number') },
    { id: 'again', text: bi('Если в стопке остались заказы, вернитесь к первому шагу, иначе закончите', 'If orders are left in the pile, go back to the first step; otherwise stop') },
  ],
  concepts: ['csintro.algorithm'],
};

export const AMBIGUOUS: QuizItem = mcq(
  id('ambiguous'),
  bi('Какая из этих инструкций для сборщика неоднозначна, то есть два исполнителя могут выполнить её по-разному?', 'Which of these instructions for a picker is ambiguous, meaning two people could carry it out differently?'),
  options(
    [bi('Положите в коробку немного упаковочной бумаги', 'Put a little packing paper into the box'), bi('«Немного» каждый понимает по-своему: один положит лист, другой полкоробки. Однозначной инструкцию сделает точная мера, например два листа.', '“A little” means something different to everyone: one person puts in a sheet, another half a box. An exact measure such as two sheets would make the instruction unambiguous.')],
    [bi('Возьмите со стеллажа 14 коробку с самым маленьким номером заказа, отнесите её к воротам 2 и положите на ленту этикеткой вверх', 'Take the box with the smallest order number from rack 14, carry it to loading dock 2 and put it on the belt label up'), bi('Инструкция длинная, но каждый её шаг понятен одинаково любому исполнителю. Длина не делает инструкцию неоднозначной.', 'The instruction is long, but every step of it means the same to anyone. Length does not make an instruction ambiguous.')],
    [bi('Отнесите коробку к воротам 3', 'Carry the box to loading dock 3'), bi('Короткая инструкция тоже может быть однозначной: ворота 3 одни, и ошибиться тут негде.', 'A short instruction can be unambiguous too: there is only one loading dock 3, and nothing here can be misread.')],
    [bi('Если на этикетке написано «хрупкое», положите коробку на верхнюю полку тележки, иначе на нижнюю', 'If the label says “fragile”, put the box on the top shelf of the trolley, otherwise on the bottom one'), bi('Любой исполнитель проверит это условие одинаково: надпись либо есть, либо её нет, и для обоих случаев сказано, что делать.', 'The condition is checked the same way by everyone: the word is either there or not, and both cases say what to do.')],
  ),
  { concepts: ['csintro.algorithm'] },
);

const Q13: QuizItem[] = [
  mcq(
    id('no-rule'),
    bi('Машина из правил дошла до клетки, для которой в таблице нет строки с её режимом и символом. Что она сделает?', 'The rule machine has reached a cell for which the table has no row with its mode and symbol. What will it do?'),
    options(
      [bi('Остановится там, где стоит, потому что не знает, что делать дальше', 'It will stop where it stands, because it does not know what to do next'), bi('Да: машина ничего не придумывает сама, она умеет только находить строку в таблице и выполнять её.', 'Yes: the machine invents nothing; all it can do is find a row in the table and carry it out.')],
      [bi('Выберет строку, которая подходит лучше остальных', 'It will pick the row that fits better than the others'), bi('«Лучше» машина оценить не может: строка либо совпадает по режиму и символу, либо нет.', 'The machine cannot judge “better”: a row either matches the mode and the symbol or it does not.')],
      [bi('Сдвинется вправо и попробует следующую клетку', 'It will move right and try the next cell'), bi('Сдвиг тоже записан в строке таблицы. Без подходящей строки машине неоткуда узнать, куда сдвигаться.', 'A move is also written in a row of the table. Without a matching row the machine has no way to know where to move.')],
    ),
    { concepts: ['csintro.computation'] },
  ),
  {
    id: id('which-algorithms'),
    kind: 'multi',
    prompt: bi('Какие из этих описаний — алгоритмы в строгом смысле, то есть конечный набор однозначных шагов, которые можно выполнить механически? Отметьте все.', 'Which of these descriptions are algorithms in the strict sense, a finite set of unambiguous steps that can be carried out mechanically? Mark all of them.'),
    options: [
      { id: 'a', text: bi('Правила машины, которая прибавляет единицу к числу на ленте', 'The rules of the machine that adds one to the number on the tape'), correct: true, why: bi('Каждая строка таблицы однозначна, и для чисел на ленте машина всегда останавливается.', 'Every row of the table is unambiguous, and for the numbers on the tape the machine always stops.') },
      { id: 'b', text: bi('Раскладка заказов: взять заказ, найти район в таблице, положить в ящик, повторять, пока стопка не опустеет', 'Dividing orders among routes: take an order, find the district in the table, put it in a box, repeat until the pile is empty'), correct: true, why: bi('Каждый шаг выполняется одинаково, а стопка конечна, поэтому работа закончится.', 'Every step is carried out the same way, and the pile is finite, so the work will end.') },
      { id: 'c', text: bi('Рецепт борща со словами «посолить по вкусу»', 'A borscht recipe with the words “salt to taste”'), why: bi('«По вкусу» требует решения человека, и два повара посолят по-разному. Для человека такой рецепт хорош, но алгоритмом в строгом смысле его назвать нельзя.', '“To taste” calls for a person’s judgement, and two cooks will salt differently. The recipe is good for a person, but not an algorithm in the strict sense.') },
      { id: 'd', text: bi('Совет «разберитесь с заказами как можно быстрее»', 'The advice “deal with the orders as fast as you can”'), why: bi('В этом совете нет ни одного шага: он говорит, чего хотят добиться, но не говорит, что делать.', 'The advice contains no steps at all: it says what is wanted but not what to do.') },
    ],
    concepts: ['csintro.algorithm'],
  },
];

// ── Module quiz (m01.final) ──

const FINAL: QuizItem[] = [
  predict(
    id('f-pallets'),
    bi('Что напечатает эта программа?', 'What will this program print?'),
    'print(6 * 2, 12 / 4)\n',
    {
      options: [
        { id: 'a', text: '12 3.0', correct: true, why: bi('print печатает свои значения через пробел, а деление знаком / даёт число с дробной частью.', 'print shows its values separated by a space, and division with / gives a number with a fractional part.') },
        { id: 'b', text: '6 * 2 12 / 4', why: bi('Записи 6 * 2 и 12 / 4 стоят вне кавычек, поэтому Python вычисляет их и печатает результаты.', 'The pieces 6 * 2 and 12 / 4 are outside quotation marks, so Python works them out and prints the results.') },
        { id: 'c', text: '12 3', why: bi('Результат деления знаком / всегда печатается с дробной частью, даже когда она нулевая: 3.0.', 'The result of division with / always prints with a fractional part, even when it is zero: 3.0.') },
      ],
      concepts: ['csintro.print'],
    },
  ),
  {
    id: id('f-glue'),
    kind: 'bugfind',
    prompt: bi('Программа должна напечатать «360!», но останавливается с ошибкой TypeError. В какой строке ошибка?', 'The program should print “360!”, but it stops with a TypeError. Which line has the error?'),
    code: 'boxes = 9\nper_box = 40\ntotal = boxes * per_box\nprint(total + "!")\n',
    lang: 'python',
    bug: [4],
    why: {
      1: bi('Эта строка связывает имя boxes с числом 9, и ошибки в ней нет.', 'This line binds the name boxes to the number 9, and it has no error.'),
      2: bi('Эта строка связывает имя per_box с числом 40, и ошибки в ней нет.', 'This line binds the name per_box to the number 40, and it has no error.'),
      3: bi('Умножение двух чисел даёт число 360, и это правильно.', 'Multiplying two numbers gives the number 360, which is right.'),
      4: bi('Текст нельзя сложить с числом знаком +. Нужно передать print два значения через запятую или превратить число в текст записью str(total).', 'Text cannot be added to a number with +. Pass print two values separated by a comma, or turn the number into text with str(total).'),
    },
    concepts: ['csintro.error-message'],
  },
  mcq(
    id('f-algorithm'),
    bi('Брат Милы говорит: «Моя программа — алгоритм, потому что работает быстро». Почему этот довод неверен?', 'Mila’s brother says: “My program is an algorithm because it runs fast.” Why is he wrong?'),
    options(
      [bi('Алгоритм определяют однозначность и конечность шагов, а не скорость', 'An algorithm is defined by unambiguous, finite steps, not by speed'), bi('Да: медленный, но однозначный и конечный набор шагов тоже алгоритм, а быстрая программа с шагом «по вкусу» алгоритмом не была бы.', 'Yes: a slow but unambiguous and finite set of steps is still an algorithm, and a fast program with a “to taste” step would not be one.')],
      [bi('Алгоритмом может быть только программа на Python', 'Only a Python program can be an algorithm'), bi('Раскладка заказов по таблице — алгоритм, хотя её выполняет человек, а не Python.', 'Dividing orders among routes with a table is an algorithm, although a person carries it out rather than Python.')],
      [bi('Алгоритм обязан работать медленно, чтобы человек мог за ним уследить', 'An algorithm must run slowly so that a person can follow it'), bi('Скорость не входит в определение алгоритма: набор шагов не становится алгоритмом ни оттого, что выполняется быстро, ни оттого, что выполняется медленно.', 'Speed is not part of the definition of an algorithm: a set of steps does not become an algorithm by running either fast or slowly.')],
    ),
    { concepts: ['csintro.algorithm'] },
  ),
  {
    id: id('f-machine-step'),
    kind: 'order',
    prompt: bi('Расставьте по порядку, что делает машина из правил за один шаг.', 'Put in order what the rule machine does in one step.'),
    steps: [
      { id: 'look', text: bi('Смотрит на свой режим и на символ под указателем', 'Looks at its mode and at the symbol under the pointer') },
      { id: 'find', text: bi('Находит в таблице строку с этим режимом и этим символом', 'Finds the row of the table with that mode and that symbol') },
      { id: 'write', text: bi('Записывает в клетку символ из этой строки', 'Writes the symbol from that row into the cell') },
      { id: 'move', text: bi('Сдвигает указатель или оставляет его на месте', 'Moves the pointer or leaves it in place') },
      { id: 'mode', text: bi('Переходит в режим, указанный в строке', 'Goes into the mode given in the row') },
    ],
    concepts: ['csintro.computation'],
  },
];

export const M01_QUIZ: QuizItem[] = [...Q11, ...Q12, ROUTE_ORDER, AMBIGUOUS, ...Q13, ...FINAL];
export const QUIZ_IDS = {
  l11: Q11.map((q) => q.id),
  l12: Q12.map((q) => q.id),
  l13: Q13.map((q) => q.id),
  final: FINAL.map((q) => q.id),
};

// ── The level check of module 1: three questions and one program ──

export const M01_PLACEMENT: PlacementTask[] = [
  { id: id('pl-print'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.print'], item: predict(id('pl-print-q'), bi('Что напечатает эта программа?', 'What will this program print?'), 'print(2 * 3, 7 / 2)\nprint(10 - 4)\n', { key: true }) },
  { id: id('pl-error'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.error-message'], item: Q12[0] },
  { id: id('pl-algorithm'), kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.algorithm'], item: { ...AMBIGUOUS, id: id('pl-ambiguous'), key: true } },
  { id: id('pl-machine'), kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.computation'], item: { ...Q13[0], id: id('pl-no-rule') } },
];
