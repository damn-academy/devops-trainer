// The exam of part 5 (csintro.exam.part5), after module 22: the map of
// computer science. The plan gives no table for it, so it follows the rules
// of the other part exams: eight tasks are drawn, one from each pool, in
// situations the module exams did not use. Tracing one line of Python
// through the interpreter, the kernel, the disk or the network (critical,
// 20), a program for the toy computer (critical, 15: a remainder by
// repeated subtraction or a sum up to a zero), what the operating system
// does for a program (10), the network in code (15: the path of a packet
// through routing tables or reading an HTTP response), interpreters and
// compilers (10), a learning step of the perceptron or what a language model
// does (10), a query to the library database (10) and ipaddress from the
// offline page (beyond, 10), plus an "explain" question on what happens when
// a link is clicked. The blocks live in the widget csintro.exam-p5
// (part5-widget.ts): the toy computer, Python editors and the SQL editor.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTask, mcq, options, predict } from '../shared';
import { machineExamTask, machineProps, type MachineSet } from '../m17/machine';
import type { SqlTask } from '../m22/sql-core';
import { codeBlock, p5Tab, sqlBlock, type P5Editor } from './part5-widget';
import { P5_HTTP, P5_PATH, P5_REM, P5_ROUTE, P5_SQL_AUTHORS, P5_SQL_OLD, P5_SUM0 } from './part5-tasks';

interface Asm { set: MachineSet; title: ReturnType<typeof bi>; prompt: ReturnType<typeof bi>; input: number[] }

const REM: Asm = {
  set: P5_REM,
  title: bi('Остаток от деления', 'The remainder of a division'),
  prompt: bi('Напишите программу для игрушечного компьютера, которая читает командой `IN` два числа: a от 0 до 60 и b от 1 до 9, и выводит остаток от деления a на b. Деления у машины нет: вычитайте b из a, пока разность не станет отрицательной. Для 17 и 5 программа выводит 2, для 3 и 7 выводит 3. Программу проверят и на случайных числах.', 'Write a program for the toy computer that reads two numbers with `IN`, a from 0 to 60 and b from 1 to 9, and outputs the remainder of a divided by b. The machine has no division: subtract b from a until the difference would become negative. For 17 and 5 the program outputs 2, for 3 and 7 it outputs 3. The program is also checked on random numbers.'),
  input: [17, 5],
};
const SUM0: Asm = {
  set: P5_SUM0,
  title: bi('Сумма до нуля', 'A sum up to a zero'),
  prompt: bi('Напишите программу для игрушечного компьютера, которая читает числа командой `IN`, пока не придёт 0, и выводит сумму прочитанных чисел. Чисел перед нулём может быть сколько угодно, в том числе ни одного. Для 5, 12, 3, 0 программа выводит 20, а для одного нуля выводит 0. Программу проверят и на случайных числах.', 'Write a program for the toy computer that reads numbers with `IN` until a 0 arrives and outputs the sum of the numbers read. There may be any number of them before the zero, including none. For 5, 12, 3, 0 the program outputs 20, and for a single zero it outputs 0. The program is also checked on random numbers.'),
  input: [5, 12, 3, 0],
};

const machineBlock = (x: Asm): P5Editor => ({ widget: 'machine', props: machineProps(x.set, x) });
const asmTask = (x: Asm): ExamTask => machineExamTask(x.set, x.title, { weight: 15, critical: true, pool: 'toy', prompt: x.prompt, concepts: ['csintro.assembly-language', 'csintro.fetch-decode-execute'] });

const sqlTask = (s: SqlTask): ExamTask => ({
  id: s.id, weight: 10, pool: 'sql', kind: 'real',
  real: {
    prompt: s.prompt,
    concepts: ['csintro.sql-select', 'csintro.query'],
    goals: [{ id: 'pass', on: s.id, label: bi(`Запрос в редакторе «${s.title.ru}» проходит проверку`, `The query in the editor “${s.title.en}” passes the check`), check: { when: `sql.passed has '${s.id}'` } }],
  },
});

const STEP = 'def train_step(w, point, label, rate):\n    x, y = point\n    guess = 1 if w[0] * x + w[1] * y + w[2] > 0 else 0\n    error = label - guess\n    return [w[0] + rate * error * x, w[1] + rate * error * y, w[2] + rate * error]\n\n\nprint(train_step([1, -1, 0], (2, 3), 1, 0.5))\n';

export const PART5_QUIZ: QuizItem[] = [
  {
    id: 'csintro.exam.part5.trace-a',
    kind: 'order',
    prompt: bi('Программа на Python выполняет строку `data = open("report.txt").read()`. Расставьте по порядку, что при этом происходит в компьютере.', 'A Python program runs the line `data = open("report.txt").read()`. Put in order what happens in the computer.'),
    steps: [
      { id: 'bytecode', text: bi('Интерпретатор CPython выполняет команды байт-кода этой строки и доходит до вызова функции `open`', 'The CPython interpreter runs the bytecode commands of the line and reaches the call of the function `open`') },
      { id: 'syscall', text: bi('Библиотека Python делает системный вызов: просит ядро операционной системы открыть файл, а затем прочитать его', 'The Python library makes a system call: it asks the kernel of the operating system to open the file and then to read it') },
      { id: 'fs', text: bi('Процессор переходит к коду ядра, и ядро по файловой системе находит, в каких блоках диска лежит файл', 'The processor switches to the kernel’s code, and the kernel uses the file system to find which blocks of the disk hold the file') },
      { id: 'disk', text: bi('Блоки с диска попадают в память, и ядро копирует их байты в память процесса', 'The blocks from the disk come into memory, and the kernel copies their bytes into the memory of the process') },
      { id: 'back', text: bi('Системный вызов возвращается, Python превращает байты в строку и связывает её с именем `data`', 'The system call returns, Python turns the bytes into a string and binds it to the name `data`') },
    ],
    concepts: ['csintro.system-call', 'csintro.kernel', 'csintro.file-system', 'csintro.bytecode'],
  },
  {
    id: 'csintro.exam.part5.trace-b',
    kind: 'order',
    prompt: bi('Программа на Python выполняет строку `page = urlopen("http://weather.example/today").read()`. Расставьте по порядку, что при этом происходит.', 'A Python program runs the line `page = urlopen("http://weather.example/today").read()`. Put in order what happens.'),
    steps: [
      { id: 'bytecode', text: bi('Интерпретатор CPython выполняет команды байт-кода этой строки и доходит до вызова функции `urlopen`', 'The CPython interpreter runs the bytecode commands of the line and reaches the call of the function `urlopen`') },
      { id: 'dns', text: bi('Библиотека узнаёт у службы DNS, какой IP-адрес у имени weather.example', 'The library asks the DNS for the IP address of the name weather.example') },
      { id: 'tcp', text: bi('Системным вызовом программа просит ядро открыть TCP-соединение с этим адресом', 'With a system call the program asks the kernel to open a TCP connection to that address') },
      { id: 'packets', text: bi('Ядро отправляет запрос `GET /today` пакетами, и маршрутизаторы передают их от сети к сети до сервера', 'The kernel sends the request `GET /today` in packets, and routers pass them from network to network to the server') },
      { id: 'answer', text: bi('Пакеты ответа приходят обратно, ядро собирает их по порядку, и системный вызов чтения отдаёт байты программе', 'The packets of the answer come back, the kernel puts them in order, and a read system call hands the bytes to the program') },
    ],
    concepts: ['csintro.system-call', 'csintro.protocol-layers', 'csintro.routing', 'csintro.http'],
  },
  mcq('csintro.exam.part5.os-a',
    bi('Программа на Python выполняет `print("готово")`, и слово появляется в окне терминала. Кто передаёт эти буквы терминалу?', 'A Python program runs `print("done")`, and the word appears in the terminal window. Who passes these letters to the terminal?'),
    options(
      [bi('Ядро, по системному вызову записи', 'The kernel, on a write system call'), bi('Процесс не обращается к устройствам сам: он просит ядро записать байты, и ядро передаёт их терминалу.', 'A process does not reach devices itself: it asks the kernel to write the bytes, and the kernel passes them to the terminal.')],
      [bi('Интерпретатор Python, который пишет их прямо в память экрана', 'The Python interpreter, which writes them straight into the screen’s memory'), bi('У обычного процесса нет доступа к памяти устройств: это защищает другие программы и саму систему.', 'An ordinary process has no access to device memory: this protects other programs and the system itself.')],
      [bi('Процессор, потому что `print` — его команда', 'The processor, because `print` is one of its commands'), bi('У процессора нет команды `print`: `print` — функция Python, которая превращается во множество машинных команд и в системный вызов.', 'The processor has no `print` command: `print` is a Python function that becomes many machine instructions and a system call.')],
    ), { concepts: ['csintro.system-call', 'csintro.kernel'] }),
  mcq('csintro.exam.part5.os-b',
    bi('Одна программа зациклилась в `while True: pass`, а музыка и текстовый редактор продолжают работать на том же единственном ядре процессора. Почему?', 'One program is stuck in `while True: pass`, while music and a text editor keep working on the same single processor core. Why?'),
    options(
      [bi('Таймер прерывает программу, и планировщик по очереди отдаёт процессор другим процессам', 'A timer interrupts the program, and the scheduler gives the processor to the other processes in turn'), bi('Процесс не может удержать процессор: по прерыванию таймера ядро забирает его и раздаёт кванты времени по кругу.', 'A process cannot keep the processor: on a timer interrupt the kernel takes it back and hands out time slices in turn.')],
      [bi('Python замечает бесконечный цикл и сам приостанавливает программу', 'Python notices the endless loop and pauses the program itself'), bi('Python не ищет бесконечные циклы, а в общем случае распознать их и нельзя: это проблема остановки.', 'Python does not look for endless loops, and in general they cannot be recognised: that is the halting problem.')],
      [bi('Зациклившаяся программа получает процессор, только когда остальные простаивают, и поэтому им не мешает', 'The stuck program gets the processor only when the others are idle, so it does not disturb them'), bi('Зациклившаяся программа никогда не простаивает и получила бы процессор навсегда, если бы ядро не отбирало его по таймеру.', 'The stuck program is never idle and would get the processor for good if the kernel did not take it back on a timer.')],
    ), { concepts: ['csintro.scheduling', 'csintro.process'] }),
  mcq('csintro.exam.part5.lang-a',
    bi('В программе на Python три строки: первая — `print("start")`, а в третьей забыта закрывающая скобка. Что увидит человек, который запустит программу?', 'A Python program has three lines: the first is `print("start")`, and the third is missing a closing bracket. What will the person who runs it see?'),
    options(
      [bi('Только сообщение SyntaxError', 'Only a SyntaxError message'), bi('Перед выполнением CPython переводит весь файл в байт-код, и разбор спотыкается на третьей строке раньше, чем выполняется первая.', 'Before running, CPython translates the whole file into bytecode, and parsing stumbles on the third line before the first one runs.')],
      [bi('Слово start, а после него сообщение SyntaxError', 'The word start, then a SyntaxError message'), bi('Так было бы с ошибкой при выполнении, например с делением на ноль, а синтаксическую ошибку Python находит до запуска.', 'That would happen with an error at run time, such as a division by zero, while Python finds a syntax error before running.')],
      [bi('Слово start без ошибок, потому что до третьей строки дело не дойдёт', 'The word start with no error, because the third line is never reached'), bi('Третья строка выполнялась бы последней, но разбор читает весь файл заранее.', 'The third line would run last, but the parser reads the whole file in advance.')],
    ), { concepts: ['csintro.syntax', 'csintro.bytecode', 'csintro.interpreter'] }),
  mcq('csintro.exam.part5.lang-b',
    bi('Игру на языке C скомпилировали в машинный код для процессора x86, и на телефоне с процессором ARM этот файл не запускается. Программа на Python работает и там, и там. Почему?', 'A game written in C was compiled into machine code for an x86 processor, and the file does not run on a phone with an ARM processor. A Python program works on both. Why?'),
    options(
      [bi('Машинный код пишут под один процессор, а интерпретатор Python есть для обоих', 'Machine code is written for one processor, and there is a Python interpreter for both'), bi('Компилятор переводит программу в команды конкретного процессора заранее, а байт-код Python исполняет виртуальная машина CPython, которую собрали и для x86, и для ARM.', 'A compiler translates a program into one processor’s instructions in advance, while Python bytecode is run by the CPython virtual machine, which is built for both x86 and ARM.')],
      [bi('Программы на C запускаются только на компьютерах, а на телефонах для них нет среды', 'C programs run only on computers, and phones have no environment for them'), bi('Программы на C работают и на телефонах, если скомпилировать их для процессора телефона.', 'C programs run on phones too if they are compiled for the phone’s processor.')],
      [bi('Python быстрее C, поэтому ему хватает слабого процессора', 'Python is faster than C, so a weak processor is enough for it'), bi('Дело не в скорости: обычно программа на Python работает медленнее такой же программы на C.', 'It is not about speed: a Python program usually runs slower than the same program in C.')],
    ), { concepts: ['csintro.compiler', 'csintro.interpreter', 'csintro.machine-code'] }),
  predict('csintro.exam.part5.ai-a', bi('Перцептрон из урока 21.2 получил точку (2, 3) с меткой 1. Что напечатает шаг обучения?', 'The perceptron of lesson 21.2 got the point (2, 3) with label 1. What will the learning step print?'), STEP, {
    options: options(
      ['[2.0, 0.5, 0.5]', bi('1 · 2 − 1 · 3 + 0 = −1, поэтому перцептрон ответил 0, ошибка равна 1, и каждый вес вырос на 0,5 · 1, умноженное на свой вход: на 2, на 3 и на 1.', '1 · 2 − 1 · 3 + 0 = −1, so the perceptron answered 0, the error is 1, and each weight grew by 0.5 · 1 times its input: 2, 3 and 1.')],
      ['[1, -1, 0]', bi('Веса не меняются, только когда ответ верный, а здесь сумма отрицательная и ответ 0 при метке 1.', 'The weights stay the same only when the answer is right, and here the sum is negative, so the answer is 0 with the label 1.')],
      ['[0.0, -2.5, -0.5]', bi('Ошибка равна метке минус ответ, то есть 1 − 0 = 1, поэтому веса растут, а не уменьшаются.', 'The error is the label minus the answer, 1 − 0 = 1, so the weights grow rather than shrink.')],
      ['[2.0, 0.5, 0]', bi('Третий вес, свободный член, тоже меняется: к нему прибавляется шаг, умноженный на ошибку.', 'The third weight, the bias, changes too: the rate times the error is added to it.')],
    ),
    concepts: ['csintro.perceptron', 'csintro.weight'],
  }),
  mcq('csintro.exam.part5.ai-b',
    bi('Чат-бот на языковой модели отвечает на вопрос связным текстом. Что модель делает на каждом шаге, когда пишет ответ?', 'A chatbot built on a language model answers a question with fluent text. What does the model do at each step as it writes the answer?'),
    options(
      [bi('Оценивает вероятности следующего токена по всему тексту до него и выбирает один токен', 'It estimates the probabilities of the next token from all the text before it and picks one token'), bi('Модель обучена предсказывать следующий токен; ответ складывается из таких шагов, и поэтому связный текст может содержать неверные утверждения.', 'The model is trained to predict the next token; the answer is built from such steps, which is why fluent text can contain false statements.')],
      [bi('Находит готовый ответ в базе проверенных фактов', 'It finds a ready answer in a database of checked facts'), bi('Базы проверенных фактов у модели нет: она хранит веса, полученные при обучении на текстах.', 'The model has no database of checked facts: it stores weights learnt from training on texts.')],
      [bi('Составляет предложение по правилам грамматики, которые в неё записали программисты при создании', 'It builds a sentence by the rules of grammar that its programmers wrote into it'), bi('Правил грамматики в модель никто не записывал: закономерности языка она вывела из обучающих текстов.', 'Nobody wrote rules of grammar into the model: it derived the patterns of language from its training texts.')],
    ), { concepts: ['csintro.language-model', 'csintro.next-token-prediction'] }),
];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: PART5_QUIZ.find((q) => q.id === id)! });

export const EXAM_PART5: Exam = {
  id: 'csintro.exam.part5',
  block: 'csintro',
  title: bi('Экзамен части 5: карта информатики', 'Part 5 exam: the map of computer science'),
  intro: bi(
    'Экзамен подводит итог модулям 17–22. Он проверяет, умеете ли вы проследить строку Python через интерпретатор, ядро и диск или сеть, написать программу для игрушечного компьютера, объяснить, что операционная система делает для программы, решить сетевую задачу в коде, отличить интерпретатор от компилятора, рассказать, как учится перцептрон и как пишет языковая модель, и получить нужные строки из базы данных. Программы и запросы пишутся в блоках над списком заданий и проверяются на скрытых данных. В одном задании понадобится справка Python о модуле, которого в курсе не было.',
    'The exam sums up modules 17–22. It checks whether you can trace a line of Python through the interpreter, the kernel and the disk or the network, write a program for the toy computer, explain what the operating system does for a program, solve a network problem in code, tell an interpreter from a compiler, say how a perceptron learns and how a language model writes, and get the needed rows from a database. Programs and queries are written in the blocks above the list of tasks and checked on hidden data. One task needs Python documentation on a module the course did not cover.'),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: p5Tab({
    [P5_REM.task.id]: machineBlock(REM),
    [P5_SUM0.task.id]: machineBlock(SUM0),
    [P5_PATH.id]: codeBlock(P5_PATH),
    [P5_HTTP.id]: codeBlock(P5_HTTP),
    [P5_SQL_AUTHORS.id]: sqlBlock(P5_SQL_AUTHORS),
    [P5_SQL_OLD.id]: sqlBlock(P5_SQL_OLD),
    [P5_ROUTE.id]: codeBlock(P5_ROUTE),
  }),
  tasks: [
    quizTask('csintro.exam.part5.trace-a', 'trace', 20, true),
    quizTask('csintro.exam.part5.trace-b', 'trace', 20, true),
    asmTask(REM),
    asmTask(SUM0),
    quizTask('csintro.exam.part5.os-a', 'os', 10),
    quizTask('csintro.exam.part5.os-b', 'os', 10),
    examTask(P5_PATH, { weight: 15, pool: 'net', prompt: P5_PATH.prompt, concepts: ['csintro.routing', 'csintro.ip-address'] }),
    examTask(P5_HTTP, { weight: 15, pool: 'net', prompt: P5_HTTP.prompt, concepts: ['csintro.http', 'csintro.protocol'] }),
    quizTask('csintro.exam.part5.lang-a', 'lang', 10),
    quizTask('csintro.exam.part5.lang-b', 'lang', 10),
    quizTask('csintro.exam.part5.ai-a', 'ai', 10),
    quizTask('csintro.exam.part5.ai-b', 'ai', 10),
    sqlTask(P5_SQL_AUTHORS),
    sqlTask(P5_SQL_OLD),
    examTask(P5_ROUTE, { weight: 10, beyond: true, prompt: P5_ROUTE.prompt, solutionTokens: ['ip_network', 'prefixlen'] }),
  ],
  explain: [
    {
      id: 'csintro.part5.x-click',
      prompt: bi(
        'Вы нажали в браузере ссылку, и через полсекунды открылась страница. Расскажите, что за эти полсекунды сделали процессор, операционная система и сеть, чтобы страница появилась.',
        'You clicked a link in a browser, and half a second later the page opened. Tell what the processor, the operating system and the network did in that half second to make the page appear.'),
      keyPoints: [
        bi('Браузер — процесс, код которого процессор выполняет машинными командами в цикле выборки и исполнения; к сети и экрану процесс обращается только через системные вызовы ядра.', 'The browser is a process whose code the processor runs as machine instructions in the fetch-execute cycle; the process reaches the network and the screen only through system calls to the kernel.'),
        bi('Имя сайта превращается в IP-адрес через DNS, затем ядро открывает TCP-соединение с сервером и отправляет HTTP-запрос.', 'The site name becomes an IP address through DNS, then the kernel opens a TCP connection to the server and sends an HTTP request.'),
        bi('Данные идут пакетами, и каждый маршрутизатор по своей таблице решает, кому передать пакет дальше; TCP подтверждает пакеты, отправляет потерянные заново и собирает их по порядку.', 'The data travels in packets, and each router decides from its table whom to pass a packet to next; TCP acknowledges the packets, resends lost ones and puts them in order.'),
        bi('Пока браузер ждёт ответа, планировщик отдаёт процессор другим процессам, а когда ответ пришёл, браузер разбирает полученный текст страницы и рисует её.', 'While the browser waits for the answer, the scheduler gives the processor to other processes, and when the answer arrives, the browser parses the received text of the page and draws it.'),
      ],
    },
  ],
};
