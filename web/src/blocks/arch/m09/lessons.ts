// Lessons of module 9 «От схемы к кремнию: HDL, FPGA, ASIC» (plan §6,
// module 9), an optional module: the circuit as text in Verilog next to its
// drawing and a circuit built from its text; the lookup table, the FPGA die
// and a two-bit adder placed on three tables; the path of a custom chip from
// text to photomasks with timing closure; and the module quiz. The module
// has no exam, later modules do not rely on its concepts, and its lessons
// are not prerequisites of anything (tier «plus»). The circuit tasks are
// checked by the logic engine against specs in logic-specs.ts; on a phone
// the same task is to fill in the truth table. Lessons import only the
// Verilog text of the task (verilog-text.ts), so the course chunk does not
// carry the engine.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { ex, quiz, text } from '../m02/kit';
import { story } from '../shared';
import { AND_ROWS, CLOSURE, FINAL_IDS, SHARED } from './quiz';
import { both, M9 } from './sources';
import { VOTE_VERILOG } from './verilog-text';

const NB = '\u00a0';

const editor = (id: string, props: LogicEditorProps, title?: [string, string]): Section => ({
  id, kind: 'widget', step: 'practice', widget: 'logic.editor', props, ...(title ? { title: bi(...title) } : {}),
});

// ── the editors ──

export const VOTE_EDITOR: LogicEditorProps = {
  id: 'arch.m09.vote',
  demo: 'full-adder',
  spec: 'arch.m09.vote',
  palette: ['and', 'or', 'not'],
  views: ['verilog', 'table'],
  phoneTask: 'table',
  task: bi(
    'Соберите схему по тексту на Verilog, который приведён над редактором: три вентиля И и два вентиля ИЛИ. Входы a, b и c — три датчика, выход y должен быть равен 1, когда единицу выдают хотя бы два датчика. Во вкладке «Verilog» можно сверить текст вашей схемы с образцом.',
    'Build the circuit from the Verilog text shown above the editor: three AND gates and two OR gates. Inputs a, b and c are three sensors, and output y must be 1 when at least two sensors give a one. In the Verilog tab you can compare the text of your circuit with the original.',
  ),
};

export const ADD2_EDITOR: LogicEditorProps = {
  id: 'arch.m09.add2',
  demo: 'arch.m09.add2-demo',
  spec: 'arch.m09.add2',
  palette: ['and', 'or', 'xor', 'not'],
  library: ['HA', 'FA'],
  views: ['fpga', 'table', 'verilog'],
  phoneTask: 'table',
  task: bi(
    'Соберите сумматор двух двухбитных чисел a1 a0 и b1 b0: выходы s1 и s0 — два бита суммы, c — перенос из старшего разряда. Если в вашей библиотеке есть полусумматор HA и полный сумматор FA из модуля 7, они лежат в палитре. Проверка разложит схему по таблицам на четыре входа и примет её, если она пройдёт те же тесты и займёт не больше трёх таблиц.',
    'Build an adder of two two-bit numbers a1 a0 and b1 b0: outputs s1 and s0 are the two bits of the sum, and c is the carry out of the high bit. If your library holds the half adder HA and the full adder FA from module 7, they are in the palette. The check lays the circuit out on four-input tables and accepts it if it passes the same tests and takes at most three tables.',
  ),
};

// ── lesson 1: the circuit as text ──

const L1: Lesson = {
  id: 'arch.hdl-intro',
  block: 'arch',
  title: bi('Схема как текст', 'The circuit as text'),
  summary: bi(
    'Вы видите полный сумматор и рядом его текст на языке Verilog, нажимаете на вентили и строки и находите, какая строка описывает какую деталь, сравниваете пять строк вентилей с одной строкой описания поведением и собираете схему голосования по её тексту.',
    'You see a full adder next to its text in the Verilog language, tap gates and lines to find which line describes which part, compare five gate lines with one line of behavioural description, and build a vote circuit from its text.',
  ),
  introduces: ['arch.hdl', 'arch.synthesis'],
  uses: ['arch.not-and-or', 'arch.truth-table', 'arch.full-adder'],
  tier: 'plus',
  minutes: 30,
  sources: both(M9.mpc, M9.verilog),
  sections: [
    story(bi(
      `В августе 1977 года Карвер Мид из Калифорнийского технологического института и Линн Конвей из исследовательского центра Xerox в Пало-Альто начали писать учебник о проектировании больших интегральных схем. Осенью 1978 года Конвей прочитала в MIT по черновику этой книги первый курс, на котором студенты сами проектировали микросхемы. Проекты всех студентов собрали в один общий кристалл, чтобы разделить стоимость фотошаблонов и пластин на всех, и готовые чипы вернулись к авторам примерно через шесть недель после конца курса. Так студент впервые прошёл весь путь от идеи до работающего кристалла за один семестр. Книга Мида и Конвей «Введение в системы СБИС» вышла в 1980${NB}году.`,
      'In August 1977 Carver Mead of the California Institute of Technology and Lynn Conway of the Xerox research center in Palo Alto began writing a textbook on the design of large integrated circuits. In the autumn of 1978 Conway taught at MIT, from a draft of that book, the first course in which students designed chips themselves. The projects of all the students were merged into one shared die, so that the cost of the photomasks and wafers was split among them, and the finished chips came back to their authors about six weeks after the end of the course. For the first time a student went the whole way from an idea to a working die in one semester. Mead and Conway’s book Introduction to VLSI Systems came out in 1980.',
    )),
    text(
      'situation',
      `В модулях 6 и 7 вы собирали схемы мышью: ставили вентиль, тянули провод к выводу, проверяли таблицу. Для схемы из пяти вентилей так удобно, но в процессоре вентилей миллионы, и нарисовать их мышью никто не сможет. Кроме того, рисунок трудно сравнить с прошлой версией, найти в нём нужное место и передать программе, которая проверит его или превратит в кристалл.\n\nПоэтому схемы записывают текстом на [[arch.hdl|языке описания аппаратуры]]. Самый распространённый такой язык называется Verilog, его описывает стандарт IEEE${NB}1364. В тексте на Verilog у каждой детали схемы своя строка, а у каждого провода своё имя, и текст можно читать, сравнивать и хранить так же, как программу.\n\nМодель ниже показывает полный сумматор из пяти вентилей и рядом его текст, который движок курса построил из самой схемы. Сначала модель проходит текст строка за строкой и подсвечивает вентиль вместе с его строкой. Потом нажмите кнопку «Выделить следующий вентиль», на которую укажет метка, а затем нажимайте на вентили и на строки сами.`,
      `In modules 6 and 7 you built circuits with the mouse: you placed a gate, dragged a wire to a pin, checked the table. That is handy for a circuit of five gates, but a processor has millions of gates, and nobody can draw them with a mouse. Besides, a drawing is hard to compare with its previous version, hard to search, and hard to hand to a program that will check it or turn it into a die.\n\nSo circuits are written as text in a [[arch.hdl|hardware description language]]. The most widely used such language is called Verilog, and the IEEE 1364 standard describes it. In a Verilog text each part of the circuit has its own line and each wire its own name, and the text can be read, compared and kept the same way as a program.\n\nThe model below shows a full adder of five gates next to its text, which the course engine built from the circuit itself. First the model goes through the text line by line and lights each gate together with its line. Then press the button “Select the next gate” the marker points to, and after that tap gates and lines yourself.`,
      'hook',
    ),
    ex('model', 'arch.m09.text', {
      howto: bi('Кнопка «Выделить следующий вентиль» переходит к следующему вентилю схемы. Нажатие на вентиль подсвечивает его строку в тексте, а нажатие на строку подсвечивает деталь или провод, о котором она говорит. Переключатели над схемой меняют входы a, b и cin, а выбор «Текст» показывает описание поведением.', 'The button “Select the next gate” moves to the next gate of the circuit. Tapping a gate lights its line in the text, and tapping a line lights the part or wire it speaks of. The switches above the drawing change inputs a, b and cin, and the “Text” choice shows the behavioural description.'),
      caption: bi('Каждая строка вентиля устроена одинаково: тип вентиля, имя детали и в скобках сначала провод выхода, потом провода входов. Когда вы переключаете входы, значения на проводах меняются, а текст остаётся прежним, потому что он описывает устройство схемы.', 'Every gate line is built the same way: the gate type, the part name and, in the parentheses, first the output wire, then the input wires. When you switch the inputs the values on the wires change, and the text stays the same, because it describes how the circuit is built.'),
    }),
    quiz('shared', [SHARED.id], 'try', bi('Один провод в нескольких строках', 'One wire in several lines')),
    text(
      'behaviour',
      `Текст в модели описывает сумматор вентиль за вентилем, и такое описание называется структурным. Verilog позволяет написать и по-другому: одной строкой assign {cout, s} = a + b + cin сказать, что должно получиться, и ничего не сказать о вентилях. Выберите в модели «Одна строка», и вы увидите такое описание поведением.\n\nИз описания поведением вентили получает программа, и её работа называется [[arch.synthesis|логическим синтезом]]. Синтезатор знает, из каких вентилей складывают сумму, сравнивают числа и выбирают один сигнал из нескольких, и подбирает их так, чтобы схема была небольшой и быстрой. Его результат проверяют так же, как вашу схему в редакторе: перебирают входы и сравнивают выходы с тем, что требует описание. Инженер процессора пишет в основном описания поведением, а структурный текст, как в модели, выдаёт синтезатор.`,
      `The text in the model describes the adder gate by gate, and such a description is called structural. Verilog also lets you write it another way: one line, assign {cout, s} = a + b + cin, says what must come out and says nothing about gates. Choose “One line” in the model, and you will see such a behavioural description.\n\nA program gets the gates from a behavioural description, and its work is called [[arch.synthesis|logic synthesis]]. The synthesis tool knows which gates make up a sum, a comparison of numbers or a choice of one signal out of several, and picks them so that the circuit is small and fast. Its result is checked the same way as your circuit in the editor: the inputs are gone through and the outputs compared with what the description demands. A processor engineer mostly writes behavioural descriptions, and structural text like the one in the model comes out of the synthesis tool.`,
    ),
    text(
      'task-intro',
      `Теперь пройдите путь в обратную сторону и соберите схему по её тексту. Вот описание схемы голосования: три датчика a, b и c, а выход y равен 1, когда единицу выдают хотя бы два из них.\n\n\`\`\`verilog\n${VOTE_VERILOG}\n\`\`\`\n\nРедактор сначала покажет работающий полный сумматор. Нажмите «Собрать самому», поставьте вентили из текста и соедините их так, как сказано в скобках. Во вкладке «Verilog» справа движок пишет текст вашей схемы, и его удобно сверять с образцом построчно. На телефоне задание другое, и там нужно заполнить выход y в таблице истинности.`,
      `Now go the other way and build a circuit from its text. Here is the description of a vote circuit: three sensors a, b and c, and output y is 1 when at least two of them give a one.\n\n\`\`\`verilog\n${VOTE_VERILOG}\n\`\`\`\n\nThe editor first shows a working full adder. Press “Build it yourself”, place the gates from the text and connect them the way the parentheses say. In the Verilog tab on the right the engine writes the text of your circuit, and it is handy to compare it with the original line by line. On a phone the task is different: fill in output y in the truth table.`,
      'practice',
      bi('Схема по тексту', 'A circuit from its text'),
    ),
    editor('vote', VOTE_EDITOR),
  ],
};

// ── lesson 2: the FPGA ──

const L2: Lesson = {
  id: 'arch.fpga-lut',
  block: 'arch',
  title: bi('ПЛИС: схема, которую можно перезаписать', 'The FPGA: a circuit you can rewrite'),
  summary: bi(
    'Вы смотрите, как движок раскладывает сумматор по таблицам на четыре входа и ставит их на сетку кристалла, переносите таблицу вручную и видите, насколько длиннее стали провода, а потом собираете двухбитный сумматор, который должен уместиться в три таблицы.',
    'You watch the engine lay an adder out on four-input tables and put them on the grid of a die, move a table by hand and see how much longer the wires became, and then build a two-bit adder that must fit into three tables.',
  ),
  introduces: ['arch.lut', 'arch.fpga', 'arch.place-route'],
  uses: ['arch.truth-table', 'arch.full-adder', 'arch.rom-ram', 'arch.hdl', 'arch.synthesis', 'arch.critical-path'],
  tier: 'plus',
  minutes: 35,
  sources: both(M9.ice40, M9.verilog),
  sections: [
    text(
      'situation',
      `Заказную микросхему делают месяцами, и если в ней нашлась ошибка, исправить её можно только новым кристаллом. Для первой партии прибора, для проверки новой идеи или для устройства, которое выпускают сотнями штук, такой путь слишком долог и дорог. Инженерам нужна микросхема, в которую схему можно записать после изготовления, а потом перезаписать.\n\nТакую микросхему строят из памяти. Вспомните таблицу истинности: у схемы с четырьмя входами и одним выходом в ней 16 строк, и в каждой записан ответ. Если взять память на 16 однобитных слов и подать входы схемы на её адрес, память будет выдавать тот же ответ, что и схема. Такая маленькая память называется [[arch.lut|таблицей соответствия]]. В паспорте семейства Lattice iCE40 сказано, что таблица на четыре входа строит любую комбинационную функцию до четырёх входов и работает как ПЗУ на 16 слов по одному биту, а для функций с большим числом входов таблицы соединяют друг с другом.\n\nМикросхема из сетки одинаковых блоков с такими таблицами и сети переключателей между ними называется [[arch.fpga|ПЛИС]], программируемой логической интегральной схемой. Модель ниже ставит на кристалл ПЛИС полный сумматор: сначала она показывает пустую сетку, потом таблицы с записанными строками и, наконец, провода. Когда проигрыш закончится, включите «Мои ручные правки», на которые укажет метка.`,
      `A custom chip takes months to make, and if a mistake is found in it, it can be fixed only with a new die. For the first batch of a device, for trying out a new idea or for a product made in hundreds, that path is too long and too costly. Engineers need a chip into which a circuit can be written after manufacture and later rewritten.\n\nSuch a chip is built from memory. Recall the truth table: a circuit with four inputs and one output has 16 rows in it, and each holds an answer. If you take a memory of 16 one-bit words and feed the circuit’s inputs to its address, the memory gives the same answer as the circuit. Such a small memory is called a [[arch.lut|lookup table]]. The data sheet of the Lattice iCE40 family says that a four-input table builds any combinational function of up to four inputs and works as a ROM of 16 one-bit words, and that tables are joined together for functions with more inputs.\n\nA chip made of a grid of identical blocks with such tables and a network of switches between them is called an [[arch.fpga|FPGA]], a field-programmable gate array. The model below puts a full adder on an FPGA die: first it shows the empty grid, then the tables with their rows written, and finally the wires. When the playback ends, turn on “My manual edits”, which the marker points to.`,
      'hook',
    ),
    ex('model', 'arch.m09.fpga', {
      howto: bi('Выбор «Схема» ставит на кристалл полный, двухбитный или четырёхбитный сумматор. Переключатель «Мои ручные правки» разрешает переносить таблицы: нажмите на занятую таблицу, а потом на другой блок. Кнопка «Вернуть размещение движка» отменяет перестановки. Щёлкните по любой детали, чтобы прочитать, что она делает.', 'The “Circuit” choice puts a full, two-bit or four-bit adder on the die. The switch “My manual edits” lets you move tables: tap an occupied table, then another block. The button “Restore the engine’s placement” undoes the moves. Tap any part to read what it does.'),
      caption: bi('Таблицы и их строки посчитал движок курса: он разложил вентили сумматора по таблицам на четыре входа и для каждой таблицы перебрал все 16 адресов. Подсвеченные переключатели — те, через которые прошли провода; чем их больше, тем дольше идёт сигнал.', 'The course engine computed the tables and their rows: it laid the adder’s gates out on four-input tables and went through all 16 addresses of each. The lit switch boxes are the ones the wires pass; the more of them, the longer the signal takes.'),
    }),
    quiz('and-rows', [AND_ROWS.id], 'try', bi('Строки таблицы', 'The rows of a table')),
    text(
      'place-route',
      `Вы видели два шага, которые идут после синтеза, и вместе их называют [[arch.place-route|размещением и трассировкой]]. Размещение решает, в каком блоке кристалла окажется каждая таблица, а трассировка выбирает, через какие переключатели пройдёт каждый провод. Когда вы отнесли таблицу в дальний угол, провода к ней стали длиннее, сигнал стал проходить больше переключателей, и самый длинный путь схемы, её критический путь, удлинился. Поэтому программа размещения ставит связанные таблицы рядом.\n\nМодель упрощает настоящий маршрут. В ней каждая таблица стоит в отдельном блоке, а провод идёт сначала вдоль ряда, потом вдоль столбца. В настоящей ПЛИС в одном блоке несколько таблиц (у iCE40 их восемь), провода бывают короткими и длинными, через несколько блоков, и программа размещения учитывает, хватит ли проводов в каждом канале.`,
      `You have seen two steps that come after synthesis, and together they are called [[arch.place-route|placement and routing]]. Placement decides which block of the die each table goes to, and routing picks the switch boxes each wire passes. When you carried a table into a far corner, the wires to it grew longer, the signal passed more switch boxes, and the longest path of the circuit, its critical path, became longer. That is why a placement program puts connected tables next to each other.\n\nThe model simplifies the real flow. In it every table sits in a block of its own, and a wire runs first along a row, then along a column. In a real FPGA one block holds several tables (eight in the iCE40), wires come short and long, spanning several blocks, and the placement program takes into account whether each channel has enough wires.`,
    ),
    text(
      'task-intro',
      `Теперь соберите схему, которая должна уместиться в заданное число таблиц. Двухбитный сумматор складывает числа a1 a0 и b1 b0 и выдаёт сумму s1 s0 и перенос c. Каждый из трёх выходов зависит не больше чем от четырёх входов, поэтому любую верную схему можно уложить в три таблицы на четыре входа. Редактор сначала покажет такую схему из трёх таблиц, в которой нет ни одного вентиля.\n\nНажмите «Собрать самому» и соберите сумматор из вентилей или из полусумматора и полного сумматора, если они есть в вашей библиотеке. Вкладка «ПЛИС» показывает, на какие таблицы движок разложил вашу схему и что записано в каждой. На телефоне задание другое: заполнить выходы s1, s0 и c в таблице истинности, и это те же три столбца, которые движок записывает в три таблицы.`,
      `Now build a circuit that has to fit into a given number of tables. The two-bit adder adds the numbers a1 a0 and b1 b0 and gives the sum s1 s0 and the carry c. Each of the three outputs depends on at most four inputs, so any correct circuit can be laid out on three four-input tables. The editor first shows such a circuit: three tables and not a single gate.\n\nPress “Build it yourself” and build the adder from gates, or from the half adder and the full adder if your library has them. The FPGA tab shows which tables the engine laid your circuit out on and what is written in each. On a phone the task is different: fill in outputs s1, s0 and c in the truth table, and these are the same three columns the engine writes into the three tables.`,
      'practice',
      bi('Сумматор на трёх таблицах', 'An adder on three tables'),
    ),
    editor('add2', ADD2_EDITOR),
  ],
};

// ── lesson 3: the path of a custom chip ──

const L3: Lesson = {
  id: 'arch.asic-flow',
  block: 'arch',
  title: bi('Путь заказного чипа', 'The path of a custom chip'),
  summary: bi(
    'Вы проходите с полным сумматором шесть этапов пути заказной микросхемы, от текста до фотошаблонов, видите на проверке времени, что самый медленный путь не укладывается в такт, и переставляете ячейки, пока он не уложится.',
    'You take a full adder through the six stages of a custom chip’s path, from text to photomasks, see at the timing check that the slowest path does not fit into the clock period, and move the cells until it does.',
  ),
  introduces: ['arch.asic-flow', 'arch.timing-closure', 'arch.tape-out'],
  uses: ['arch.hdl', 'arch.full-adder', 'arch.rom-ram', 'arch.clock', 'arch.synthesis', 'arch.place-route', 'arch.critical-path', 'arch.propagation-delay'],
  tier: 'plus',
  minutes: 25,
  sources: both(M9.mpc, M9.openroad),
  sections: [
    story(bi(
      'Осенью 1979 года курс Мида и Конвей читали уже примерно в дюжине университетов, и проекты всех студентов собрали в один заказ, который назвали MPC79. Программы центра Xerox объединили 82 проекта от 124 авторов в 12 типов кристаллов на двух наборах фотошаблонов. Шаблоны сделала фирма Micro-Mask, пластины изготовила лаборатория Hewlett-Packard, и через 29 дней после срока сдачи проектов готовые чипы в корпусах отправили всем авторам. Среди этих проектов был первый прототип Geometry Engine Джима Кларка из Стэнфорда, быстрой системы для построения изображений в компьютерной графике.',
      'In the autumn of 1979 the Mead–Conway course was taught at about a dozen universities, and the projects of all the students were merged into one order, called MPC79. Xerox’s programs combined 82 projects from 124 designers into 12 die types on two sets of photomasks. The masks were made by Micro-Mask, the wafers by a Hewlett-Packard laboratory, and 29 days after the project deadline the finished chips, already packaged, were shipped to all the designers. Among those projects was the first prototype of the Geometry Engine by Jim Clark of Stanford, a fast system for generating computer graphics images.',
    )),
    text(
      'situation',
      `Авторы MPC79 отдали на фабрику описание своих схем и получили готовые кристаллы. Между этими событиями схема проходит цепочку этапов, и каждый выполняет своя программа: это [[arch.asic-flow|маршрут проектирования]] заказной микросхемы, по-английски ASIC. Открытый маршрут OpenROAD, например, ведёт схему от описания на Verilog до чертежей слоёв без участия человека: он планирует кристалл, размещает ячейки, строит дерево тактового сигнала, прокладывает провода и в конце проверяет время.\n\nМодель ниже проводит по этому пути полный сумматор. Вверху шесть этапов, внизу то, что этап получает, и то, что он выдаёт. Когда проигрыш закончится, нажмите «Открыть проверку времени», на которую укажет метка, и посмотрите, укладывается ли самый медленный путь в такт.`,
      `The designers of MPC79 gave the foundry a description of their circuits and got finished dies back. Between these two events a circuit goes through a chain of stages, each run by its own program: this is the [[arch.asic-flow|design flow]] of a custom chip, an ASIC. The open OpenROAD flow, for example, takes a circuit from a Verilog description to the drawings of the layers without a person: it plans the die, places the cells, builds the clock tree, lays the wires and at the end checks the timing.\n\nThe model below takes a full adder along this path. At the top are the six stages, below them what a stage takes in and what it gives out. When the playback ends, press “Open the timing check”, which the marker points to, and see whether the slowest path fits into the clock period.`,
      'hook',
    ),
    ex('model', 'arch.m09.flow', {
      howto: bi('Нажатие на этап показывает, что он получает и что выдаёт; кнопка «Следующий этап» идёт по порядку. На проверке времени ползунок меняет период такта, а переключатель «Переставить ячейки ближе» передвигает ячейки самого медленного пути. Щёлкните по любой детали, чтобы прочитать, что она делает.', 'Tapping a stage shows what it takes in and gives out; the button “The next stage” goes in order. At the timing check the slider changes the clock period, and the switch “Move the cells closer” moves the cells of the slowest path. Tap any part to read what it does.'),
      caption: bi('В модели вентиль добавляет 2 единицы задержки, а каждый шаг провода между ячейками добавляет 1. Эти единицы условные, но правило у них настоящее: путь складывается из задержек вентилей и проводов, и длинный провод делает путь медленнее.', 'In the model a gate adds 2 delay units, and each step of wire between cells adds 1. These units are made up, but their rule is real: a path adds up the delays of its gates and wires, and a long wire makes the path slower.'),
    }),
    text(
      'closure',
      `На проверке времени программа сложила задержки вентилей и проводов на каждом пути от входа к выходу и сравнила самый медленный с периодом такта. Когда период 14, а путь занимает 17 единиц, сигнал не успевает до следующего такта, и чип будет ошибаться. Можно сделать такт длиннее, но тогда чип станет медленнее. Поэтому инженеры переставляют ячейки этого пути ближе друг к другу, ставят более быстрые вентили или меняют схему узла, пока путь не уложится в такт. Эта работа называется [[arch.timing-closure|закрытием по времени]], и на больших чипах она занимает недели.\n\nКогда все проверки пройдены, наступает [[arch.tape-out|передача в производство]]: чертежи всех слоёв уходят на фабрику, и по ним делают фотошаблоны. Ошибку, найденную после этого, исправляют только новым набором шаблонов и новыми пластинами, поэтому всё, что можно проверить, проверяют до передачи.`,
      `At the timing check the program added up the delays of the gates and wires on every path from an input to an output and compared the slowest one with the clock period. When the period is 14 and the path takes 17 units, the signal does not make it before the next clock edge, and the chip will make mistakes. The clock could be made longer, but then the chip would be slower. So engineers move the cells of that path closer together, put in faster gates or change the circuit of the block until the path fits into the clock period. This work is called [[arch.timing-closure|timing closure]], and on large chips it takes weeks.\n\nWhen every check has passed, [[arch.tape-out|tape-out]] comes: the drawings of all the layers go to the foundry, and photomasks are made from them. A mistake found after that is fixed only with a new set of masks and new wafers, so everything that can be checked is checked before tape-out.`,
    ),
    quiz('closure-q', [CLOSURE.id], 'exit', bi('Путь не успевает', 'The path is late')),
  ],
};

// ── the module quiz ──

const FINAL: Lesson = {
  id: 'arch.m09.final',
  block: 'arch',
  title: bi('Итоговый тест модуля 9', 'Module 9 quiz'),
  summary: bi(
    'Четыре вопроса по модулю: найти ошибку в сумматоре на Verilog, заполнить таблицу соответствия для суммы, сопоставить этапы маршрута проектирования с их результатами и решить, как исправлять ошибку в ПЛИС и в заказном чипе.',
    'Four questions on the module: find the mistake in an adder written in Verilog, fill in a lookup table for the sum, match the stages of the design flow with their results, and decide how a mistake is fixed in an FPGA and in a custom chip.',
  ),
  introduces: [],
  uses: ['arch.hdl', 'arch.lut', 'arch.fpga', 'arch.asic-flow', 'arch.tape-out'],
  tier: 'plus',
  minutes: 15,
  sources: both(M9.mpc, M9.ice40, M9.openroad),
  sections: [
    text(
      'intro',
      'Тест проверяет, умеете ли вы пользоваться тем, что видели в модуле: читать схему по тексту на Verilog, понимать, что записано в таблице соответствия, и знать, что происходит со схемой на пути к кристаллу. Модуль необязательный, и экзамена у него нет, а после каждого ответа вы увидите, почему верный вариант верен и чем ошибочны остальные.',
      'The quiz checks whether you can use what you saw in the module: read a circuit from its Verilog text, understand what is written in a lookup table, and know what happens to a circuit on its way to a die. The module is optional and has no exam, and after each answer you will see why the right option is right and what is wrong with the others.',
      'exit',
    ),
    quiz('final', FINAL_IDS, 'exit', bi('Итоговый тест', 'The module quiz')),
  ],
};

export const M09_LESSONS: Lesson[] = [L1, L2, L3, FINAL];
