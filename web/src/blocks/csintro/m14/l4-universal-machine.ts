// Lesson 14.4 «Универсальная машина» (csintro.universal-machine): the
// universal machine of the tm engine with its two levels and the counter of
// universal steps per simulated step, the meaning (one machine runs any
// other given its description as data; the stored program; Python as a
// universal machine) with a Python interpreter of tables, and, for the
// curious, the cellular automaton scene (rule 110 and the Game of Life).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, more, options, quiz, text, type CsTask } from '../shared';
import { R } from './refs';
import { tm } from './tm';
import { uses } from './uses';

export const PY_UTM: CsTask = {
  id: 'csintro-m14-py-utm',
  title: bi('Машина Тьюринга на Python', 'A Turing machine in Python'),
  prompt: bi(
    'Функция `run` получает таблицу любой машины в виде словаря и вход и выполняет машину шаг за шагом, ничего не зная о том, что эта машина делает. Запустите её на машине прибавления единицы, затем поменяйте вход на `111` и, наконец, допишите в словарь `ERASE` таблицу машины, которая стирает ленту, и запустите её той же функцией.',
    'The function `run` gets the table of any machine as a dictionary together with an input and runs the machine step by step, knowing nothing about what this machine does. Run it on the increment machine, then change the input to `111`, and finally fill in the dictionary `ERASE` with the table of a machine that erases the tape and run it with the same function.',
  ),
  starter: {
    ru: '# таблица: (состояние, символ) -> (что записать, сдвиг, новое состояние)\nINCREMENT = {\n    ("scan", "0"): ("0", 1, "scan"),\n    ("scan", "1"): ("1", 1, "scan"),\n    ("scan", " "): (" ", -1, "carry"),\n    ("carry", "1"): ("0", -1, "carry"),\n    ("carry", "0"): ("1", -1, "done"),\n    ("carry", " "): ("1", -1, "done"),\n}\nERASE = {}\n\n\ndef run(table, tape, state, limit=1000):\n    cells = dict(enumerate(tape))\n    head = 0\n    steps = 0\n    while (state, cells.get(head, " ")) in table and steps < limit:\n        write, move, state = table[(state, cells.get(head, " "))]\n        cells[head] = write\n        head = head + move\n        steps = steps + 1\n    text = "".join(cells[i] for i in sorted(cells)).strip()\n    return text, state, steps\n\n\nprint(run(INCREMENT, "1011", "scan"))\n',
    en: '# table: (state, symbol) -> (what to write, move, next state)\nINCREMENT = {\n    ("scan", "0"): ("0", 1, "scan"),\n    ("scan", "1"): ("1", 1, "scan"),\n    ("scan", " "): (" ", -1, "carry"),\n    ("carry", "1"): ("0", -1, "carry"),\n    ("carry", "0"): ("1", -1, "done"),\n    ("carry", " "): ("1", -1, "done"),\n}\nERASE = {}\n\n\ndef run(table, tape, state, limit=1000):\n    cells = dict(enumerate(tape))\n    head = 0\n    steps = 0\n    while (state, cells.get(head, " ")) in table and steps < limit:\n        write, move, state = table[(state, cells.get(head, " "))]\n        cells[head] = write\n        head = head + move\n        steps = steps + 1\n    text = "".join(cells[i] for i in sorted(cells)).strip()\n    return text, state, steps\n\n\nprint(run(INCREMENT, "1011", "scan"))\n',
  },
  trace: false,
};

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m14.q4-idea', bi('Что получает на ленту универсальная машина Тьюринга?', 'What does the universal Turing machine receive on its tape?'),
    options(
      [bi('Запись таблицы другой машины и вход для неё', 'The record of another machine’s table and an input for it'), bi('Верно: таблица превращена в символы на ленте, и универсальная машина выполняет её, как данные.', 'Right: the table is turned into symbols on the tape, and the universal machine executes it as data.')],
      [bi('Только вход, а таблицу других машин она хранит в своих состояниях', 'Only the input, while the tables of other machines are kept in its states'), bi('У универсальной машины конечное число состояний, а машин бесконечно много, поэтому таблица приходит к ней на ленте.', 'The universal machine has a finite number of states, while there are infinitely many machines, so the table comes to it on the tape.')],
      [bi('Ничего: она перебирает все машины по очереди', 'Nothing: it goes through all machines in turn'), bi('Универсальная машина выполняет ту машину, запись которой ей дали, и не перебирает все машины подряд.', 'The universal machine runs the machine whose record it is given and does not go through all machines in turn.')],
    ), { concepts: ['csintro.universal-turing-machine'] }),
  mcq('csintro.m14.q4-cost', bi('Модель показала, что на один шаг машины прибавления единицы универсальная машина тратит сотни своих шагов. Что из этого следует?', 'The model showed that the universal machine spends hundreds of its own steps on one step of the increment machine. What follows from this?'),
    options(
      [bi('Универсальность стоит времени, но не меняет того, что можно вычислить', 'Universality costs time but does not change what can be computed'), bi('Верно: результат тот же, только путь к нему длиннее. Так интерпретатор Python работает медленнее, чем программа, которую компьютер выполняет без посредника, но считает то же самое.', 'Right: the result is the same, only the road to it is longer. In the same way the Python interpreter is slower than a program the computer runs without an intermediary, but computes the same things.')],
      [bi('Универсальная машина может вычислить меньше, чем отдельные машины', 'The universal machine can compute less than the individual machines'), bi('Универсальная машина вычисляет то же, что любая машина, запись которой ей дали.', 'The universal machine computes the same as any machine whose record it is given.')],
      [bi('Моделировать можно только маленькие машины', 'Only small machines can be simulated'), bi('Лента бесконечна, и запись машины любого размера на ней помещается.', 'The tape is infinite, and the record of a machine of any size fits on it.')],
    ), { concepts: ['csintro.universal-turing-machine', 'csintro.turing-completeness'] }),
];

export const L4: Lesson = {
  id: 'csintro.universal-machine',
  block: 'csintro',
  title: bi('Универсальная машина', 'The universal machine'),
  summary: bi(
    'Таблицу машины Тьюринга можно записать на ленту, как данные. Урок показывает машину, которая читает такую запись и выполняет записанную машину, и связывает эту идею с программой, хранимой в памяти компьютера, и с интерпретатором Python. Для любопытных в уроке есть рассказ о простых клеточных автоматах, которые тоже оказываются универсальными.',
    'The table of a Turing machine can be written on a tape as data. The lesson shows a machine that reads such a record and runs the recorded machine, and links this idea to the program stored in a computer’s memory and to the Python interpreter. For the curious, there is a section on simple cellular automata that turn out to be universal too.'),
  introduces: ['csintro.universal-turing-machine', 'csintro.turing-completeness', 'csintro.cellular-automaton'],
  uses: uses('turing-machine', 'tape', 'head', 'transition-table', 'configuration', 'state', 'dictionary', 'function', 'interpreter-run'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.turing1936, R.sepTuring, R.sepComputingHistory, R.wolfram1983, R.mathworldEca, R.cook2004, R.gardner1970], en: [R.turing1936, R.sepTuring, R.sepComputingHistory, R.wolfram1983, R.mathworldEca, R.cook2004, R.gardner1970] },
  sections: [
    text('hook',
      'До сих пор каждая задача требовала своей машины: одна прибавляла единицу, другая проверяла скобки. Ноутбук устроен иначе: одна и та же машина сегодня показывает фильм, а завтра считает налоги, потому что программу ей дают как данные. Тьюринг понял это уже в 1936 году и в той же статье построил машину, которая выполняет любую другую.',
      'So far each task needed a machine of its own: one added one, another checked brackets. A laptop works differently: the same machine shows a film today and computes taxes tomorrow, because the program is given to it as data. Turing understood this already in 1936 and in the same paper built a machine that runs any other.',
      'hook'),
    text('idea',
      'Таблица машины состоит из конечного числа правил, а значит, её можно записать символами на ленту, если пронумеровать состояния и выписать правила подряд. **Универсальная машина Тьюринга** получает на ленте такую запись и вход для записанной машины. Она находит на ленте клетку, где стоит головка моделируемой машины, ищет в записи таблицы правило для её состояния и символа, исполняет его, переписывая данные, и возвращается за следующим правилом. Сама универсальная машина одна, её таблица не меняется, а что она делает, решает запись на ленте.',
      'The table of a machine is a finite list of rules, which means it can be written in symbols on a tape by numbering the states and writing out the rules one after another. The **universal Turing machine** receives such a record on its tape together with an input for the recorded machine. It finds the cell where the head of the simulated machine stands, looks up in the record of the table the rule for its state and symbol, carries it out by rewriting the data and returns for the next rule. The universal machine itself is one, its table never changes, and what it does is decided by the record on the tape.',
      'explain'),
    text('utm-intro',
      'Модель ниже показывает два уровня. Внизу показана настоящая лента универсальной машины: слева на ней записана таблица, справа лежат данные, и головка бегает между ними. Вверху показана та же картина глазами моделируемой машины: её лента и её состояние, восстановленные из данных. Сделайте несколько шагов моделируемой машины прибавления единицы и следите за счётчиком: сколько шагов универсальной машины уходит на один шаг моделируемой?',
      'The model below shows two levels. At the bottom is the real tape of the universal machine: the record of the table on the left, the data on the right, and the head running between them. At the top is the same picture as the simulated machine sees it: its tape and its state, read back from the data. Make a few steps of the simulated increment machine and watch the counter: how many steps of the universal machine does one step of the simulated one take?',
      'look'),
    howto('utm-howto',
      'Выберите машину, которую будет выполнять универсальная машина. Кнопка «Шаг моделируемой машины» выполняет столько шагов универсальной машины, сколько нужно для одного шага моделируемой, а кнопка «Шаг» показывает по одному шагу универсальной машины. В записи правила каждого состояния собраны в группу, правило задаёт символ, сдвиг и номер следующего состояния, записанный единицами, а клетка под головкой моделируемой машины помечена заглавной буквой.',
      'Choose the machine the universal one will run. The button “Step of the simulated machine” executes as many steps of the universal machine as one step of the simulated machine takes, and Step shows one step of the universal machine at a time. In the record, the rules of each state form a group, a rule gives the symbol, the move and the number of the next state written in ones, and the cell under the head of the simulated machine is marked with a capital letter.'),
    tm('utm', { mode: 'utm', simulate: ['increment', 'bb2', 'turing-1936'], title: bi('Машина, читающая машину', 'A machine that reads a machine') }),
    text('utm-meaning',
      'Прибавление единицы к числу 1011 занимает у самой машины восемь шагов, а у универсальной машины 2259 шагов, то есть от двухсот до почти пятисот шагов на каждый шаг моделируемой машины, смотря как далеко бежать по ленте. Универсальность стоит времени, но не меняет того, что можно вычислить: результат на верхней ленте тот же, что и без посредника.\n\nТа же мысль лежит в основе каждого компьютера. Программа хранится в памяти вместе с данными, и машина читает её команду за командой, как универсальная машина читает запись таблицы. Инженеры пришли к такой схеме в 1945 году, в проекте компьютера EDVAC, и об этом расскажет модуль 17. Интерпретатор Python, которым вы пользуетесь с первого урока, тоже работает как универсальная машина: он получает текст любой программы как данные и выполняет её.\n\nСистему, которая может выполнить любую машину Тьюринга, если не ограничивать ей память, называют полной по Тьюрингу. **Полнота по Тьюрингу** есть у Python, у JavaScript и у любого другого обычного языка, на котором пишут программы. Это значит, что по тому, что можно вычислить, все они равны, а различаются удобством и скоростью.',
      'Adding one to the number 1011 takes the machine itself eight steps and the universal machine 2259, that is, from two hundred to almost five hundred steps for each step of the simulated machine, depending on how far it has to run along the tape. Universality costs time but does not change what can be computed: the result on the upper tape is the same as without the intermediary.\n\nThe same thought underlies every computer. The program is kept in memory together with the data, and the machine reads it instruction by instruction, as the universal machine reads the record of a table. Engineers arrived at this design in 1945, in the project of the EDVAC computer, and module 17 tells that story. And the Python interpreter you have used since the first lesson is a universal machine too: it gets the text of any program as data and runs it.\n\nA system that can run any Turing machine, if its memory is not limited, is called Turing complete. **Turing completeness** belongs to Python, to JavaScript and to any other ordinary language in which programs are written. It means that in what they can compute all of them are equal, and they differ in convenience and speed.',
      'explain'),
    text('py-intro',
      'Убедитесь сами, что универсальная машина устроена просто: на Python она занимает десяток строк. Функция ниже ничего не знает о прибавлении единицы, она лишь ищет в словаре правило для пары «состояние и символ» и исполняет его.',
      'See for yourself that a universal machine is simple: in Python it takes a dozen lines. The function below knows nothing about adding one; it only looks up the rule for the pair of state and symbol in a dictionary and carries it out.',
      'practice'),
    code('py-utm', PY_UTM),
    ...more(
      text('ca',
        'Универсальность встречается в удивительно простых системах. **Клеточный автомат** — это ряд клеток, каждая из которых белая или чёрная, и на каждом шаге все клетки одновременно меняют цвет по одному правилу, глядя только на себя и двух соседей. Таких правил для ряда всего 256, в 1983 году их пронумеровал Стивен Вольфрам: номер правила, записанный в двоичной системе, и есть его таблица из восьми клеток. В 2004 году Мэтью Кук опубликовал доказательство, что правило 110 универсально: подходящим начальным рядом можно заставить его выполнить любую машину Тьюринга. Похожим свойством обладает «Жизнь» Джона Конвея, клеточный автомат на плоскости, о котором Мартин Гарднер рассказал читателям Scientific American в октябре 1970 года. Модель ниже рисует ряд за рядом сверху вниз: попробуйте правило 110 и сравните его с правилами 30 и 90.',
        'Universality turns up in surprisingly simple systems. A **cellular automaton** is a row of cells, each white or black, and at each step all cells change colour at once by one rule, looking only at themselves and their two neighbours. There are only 256 such rules for a row, and in 1983 Stephen Wolfram numbered them: the number of a rule, written in binary, is its table of eight cells. In 2004 Matthew Cook published a proof that rule 110 is universal: with a suitable starting row it can be made to run any Turing machine. A similar property belongs to John Conway’s Game of Life, a cellular automaton on a plane that Martin Gardner described to the readers of Scientific American in October 1970. The model below draws row after row from top to bottom: try rule 110 and compare it with rules 30 and 90.'),
      { id: 'ca-model', kind: 'explainer', step: 'look', explainer: 'csintro.cellular',
        howto: bi('Ручка «Правило» выбирает правило клеточного автомата, а ручка «Начальный ряд» задаёт, с чего начать: с одной чёрной клетки или со случайного ряда. Кнопка «Шаг вперёд» добавляет следующий ряд, а щелчок по клетке открывает карточку, в которой сказано, по какой тройке соседей клетка получила свой цвет.', 'The knob “Rule” picks the rule of the cellular automaton, and the knob “Starting row” picks a single black cell or a random row. The “Step forward” button adds the next row; a click on a cell opens a card telling by which triple of neighbours it got its colour.') },
    ),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
