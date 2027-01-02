// Lessons of module 12 «Микропрограммное управление» (plan §6, module 12):
// the multicycle machine Krokha-8 and its comparison with a single-cycle
// processor by the iron law, the microinstruction as a row of control
// signals in a diode matrix with the ADD task, the microsequencer with the
// JZ task and horizontal and vertical microcode, microcode today (the
// compatible family of System/360 and x86 microcode updates), the lab with
// a new instruction and the module quiz. Every microprogram task is checked
// by test programs run on the circuit of the machine in the logic engine
// (machine.ts); the instruction set and the format are in README.md.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { ex, quiz, text } from '../m02/kit';
import { story } from '../shared';
import { FINAL_IDS, IRON, JZ_CLOCKS, ONE_WRITER, RELOAD, S360, SUBI_CLOCKS, VERTICAL, WHY_STEPS } from './quiz';
import { both, M12, S } from './sources';
import type { McProps } from './widget';

const mc = (id: string, props: McProps): Section => ({ id, kind: 'widget', step: 'practice', widget: 'arch.m12.mc', props });

// ── the editors ──

export const ADD_EDITOR: McProps = {
  id: 'arch.m12.e.add',
  task: 'arch.m12.add',
  demo: { insn: 'LDA', program: 'LDA 14; OUT; HLT; 14: .7' },
  text: bi(
    'Напишите микропрограмму команды ADD a с кодом 2 в строках 8–11. Команда прибавляет к A байт из ячейки a, записывает сумму в A, а перенос в флаг C. Регистр B в ней служит вторым входом АЛУ. Проверка прогоняет четыре тестовые программы и после каждой сверяет A, вывод, память и флаг C с описанием команды.',
    'Write the microprogram of ADD a, code 2, in rows 8–11. The instruction adds the byte from cell a to A, stores the sum into A and the carry into flag C. Register B serves as the second input of the ALU. The check runs four test programs and after each compares A, the output, memory and flag C with the definition of the instruction.',
  ),
};

export const JZ_EDITOR: McProps = {
  id: 'arch.m12.e.jz',
  task: 'arch.m12.jz',
  demo: { insn: 'JMP', program: 'LDI 3; JMP 3; OUT; HLT' },
  text: bi(
    'Напишите микропрограмму команды JZ a с кодом 7 в строках 28–31. Если в A ноль, команда переходит по адресу a, а если нет, машина выполняет следующую команду. Флаг C команда не меняет. Проверка прогоняет четыре тестовые программы, в том числе обратный отсчёт в цикле.',
    'Write the microprogram of JZ a, code 7, in rows 28–31. If A holds zero, the instruction jumps to address a; otherwise the machine goes on to the next instruction. The instruction leaves flag C unchanged. The check runs four test programs, including a countdown in a loop.',
  ),
};

export const SUBI_EDITOR: McProps = {
  id: 'arch.m12.e.subi',
  task: 'arch.m12.subi',
  demo: { insn: 'LDI', program: 'LDI 5; OUT; HLT' },
  text: bi(
    'Добавьте в «Кроху-8» новую команду SUBI n с кодом C. Она вычитает из A число n из младших четырёх битов самой команды и записывает перенос в флаг C. Её строки 48–51 сейчас пусты. Проверка прогоняет три тестовые программы, и первая из них — таймер, который отсчитывает 5, 4, 3, 2, 1.',
    'Add a new instruction to Krokha-8: SUBI n, code C. It subtracts from A the number n taken from the low four bits of the instruction itself and stores the carry into flag C. Its rows 48–51 are empty now. The check runs three test programs, and the first of them is a timer that counts 5, 4, 3, 2, 1.',
  ),
};

// ── 12.1 ──

const L1: Lesson = {
  id: 'arch.multicycle',
  block: 'arch',
  title: bi('Многотактный процессор', 'The multicycle processor'),
  summary: bi(
    'Вы смотрите, как учебная машина «Кроха-8» выполняет каждую команду за несколько тактов, передавая по одной шине один байт за такт, считаете такты разных команд и сравниваете многотактный процессор с однотактным по времени выполнения программы.',
    'You watch the course machine Krokha-8 execute every instruction in several clocks, passing one byte per clock over its one bus, count the clocks of different instructions and compare the multicycle processor with a single-cycle one by the running time of a program.',
  ),
  introduces: ['arch.multicycle-cpu'],
  uses: ['arch.tri-state', 'arch.register', 'arch.alu', 'arch.clock', 'arch.rom-ram', 'arch.single-cycle-cpu', 'arch.datapath', 'arch.cpi-idea', 'arch.iron-law', 'arch.isa', 'arch.pc'],
  tier: 'core',
  minutes: 30,
  sources: both(M12.wilkes, S.harrisRiscv, S.pattersonRiscv),
  sections: [
    story(bi(
      'В 1951 году на конференции в честь открытия вычислительной машины Манчестерского университета Морис Уилкс из Кембриджа прочитал доклад «The Best Way to Design an Automatic Calculating Machine», то есть «Лучший способ сконструировать автоматическую вычислительную машину». Он предложил собирать устройство управления не из россыпи вентилей, а по упорядоченной таблице. Каждую машинную операцию он разбил на последовательность элементарных шагов и назвал эту последовательность микропрограммой. Шаги хранились в двух матрицах из выпрямителей, то есть диодов. Строка матрицы A включала нужные вентили машины, а матрица B задавала номер следующей строки. По расчёту Уилкса, для всех операций его примерной машины хватало сорока таких шагов. Он заметил и то, что поведение машины можно изменить уже после запуска, перепаяв матрицы. В этом модуле вы построите такое управление для учебной машины курса и узнаете, почему через тринадцать лет на этой идее построили целый ряд машин разной цены.',
      'In 1951, at the inaugural conference of the Manchester University computer, Maurice Wilkes of Cambridge gave the talk “The Best Way to Design an Automatic Calculating Machine”. He proposed building the control unit not from a scatter of gates but after an orderly table. He broke every machine operation into a sequence of elementary steps and called that sequence a micro-programme. The steps were held in two matrices of rectifiers, that is diodes. A row of matrix A turned on the required gates of the machine, and matrix B set the number of the next row. By Wilkes’s count, forty such steps were enough for all operations of his example machine. He also noticed that the behaviour of the machine could be changed after it was put into operation, by rewiring the matrices. In this module you will build such control for the course machine and learn why thirteen years later a whole line of machines of different price was built on this idea.',
    )),
    text(
      'situation',
      `Однотактный процессор выполняет каждую команду за один такт. За это время сигнал должен пройти от счётчика команд через память команд, регистры, АЛУ и память данных до записи результата. Поэтому такт не может быть короче самой медленной команды, а для каждой передачи нужны свои провода: отдельная память команд, отдельная память данных, отдельный сумматор для счётчика команд.\n\nЕсть другой путь. Пусть все блоки машины сидят на одной общей шине из восьми проводов, и за такт по ней проходит один байт. Тогда команда выполняется за несколько коротких тактов, по одной передаче на такт, а проводов и блоков нужно гораздо меньше. Такую машину называют [[arch.multicycle-cpu|многотактным процессором]]. Учебная машина курса «Кроха-8» устроена так: у неё аккумулятор A, регистр B, АЛУ, счётчик команд PC, регистр адреса MAR, память на 16 байт, регистр команды IR и регистр вывода OUT. На шину каждый блок пишет через буфер с третьим состоянием из модуля 6, поэтому в каждый такт писать может только один из них.`,
      `A single-cycle processor executes every instruction in one clock. In that time the signal has to pass from the program counter through the instruction memory, the registers, the ALU and the data memory to the write of the result. So the clock cannot be shorter than the slowest instruction, and every transfer needs its own wires: a separate instruction memory, a separate data memory, a separate adder for the program counter.\n\nThere is another way. Let all the units of the machine sit on one common bus of eight wires, and let one byte pass over it per clock. Then an instruction is executed in several short clocks, one transfer per clock, and far fewer wires and units are needed. Such a machine is called a [[arch.multicycle-cpu|multicycle processor]]. The course machine Krokha-8 is built this way: it has accumulator A, register B, the ALU, the program counter PC, the address register MAR, a 16-byte memory, the instruction register IR and the output register OUT. Every unit writes the bus through a tri-state buffer of module 6, so in every clock only one of them may write.`,
      'hook',
    ),
    ex('model', 'arch.m12.krokha', {
      howto: bi('Модель уже выполняет программу 7 + 5, по одному микрошагу на такт. Оранжевым подсвечен блок, который пишет на шину, зелёным подсвечены блоки, которые записывают байт с шины, а значение на шине написано крупно. Ручка «Программа» выбирает другую программу, а кнопки под рисунком идут по шагам. Нажатие на любой блок открывает карточку с объяснением.', 'The model is already running the program 7 + 5, one microstep per clock. The unit that writes the bus is lit orange, the units that store the byte from the bus are lit green, and the value on the bus is written in large digits. The “Program” knob picks another program, and the buttons under the drawing step through it. A tap on any unit opens a card with an explanation.'),
      caption: bi('Каждая команда начинается с одних и тех же трёх тактов выборки: адрес из PC идёт в MAR, команда из памяти идёт в IR, а устройство управления по коду операции выбирает строку, с которой продолжать. Дальше у каждой команды свои такты.', 'Every instruction starts with the same three clocks of the fetch: the address from PC goes into MAR, the instruction from memory goes into IR, and the control unit picks the row to continue from by the operation code. After that every instruction has its own clocks.'),
    }),
    quiz('why', [WHY_STEPS.id], 'try', bi('Почему тактов несколько', 'Why there are several clocks')),
    text(
      'isa',
      `Вот все команды «Крохи-8». Команда занимает один байт, в котором старшие четыре бита задают код операции, а младшие четыре бита задают адрес ячейки или число. Флаг Z равен единице, когда в A ноль, а флаг C хранит перенос последнего сложения или вычитания.\n\n| Код | Команда | Что делает |\n| --- | --- | --- |\n| 0 | NOP | ничего не делает |\n| 1 | LDA a | A = M[a] |\n| 2 | ADD a | A = A + M[a], перенос в C |\n| 3 | SUB a | A = A − M[a], перенос в C |\n| 4 | STA a | M[a] = A |\n| 5 | LDI n | A = n |\n| 6 | JMP a | переход на a |\n| 7 | JZ a | переход на a, если Z = 1 |\n| 9 | SWP | обмен A и B |\n| A | SBC a | A = A − M[a] − (1 − C) |\n| B | LDN a | A = M[M[a]] |\n| C | SUBI n | A = A − n, перенос в C |\n| E | OUT | OUT = A |\n| F | HLT | останов |\n\nКоманды SWP, SBC, LDN и SUBI появятся в лабораторной и на экзамене, а коды 8 и D остаются свободными.`,
      `Here are all the instructions of Krokha-8. An instruction takes one byte, whose high four bits give the operation code and whose low four bits give a cell address or a number. Flag Z is one when A holds zero, and flag C holds the carry of the last addition or subtraction.\n\n| Code | Instruction | What it does |\n| --- | --- | --- |\n| 0 | NOP | does nothing |\n| 1 | LDA a | A = M[a] |\n| 2 | ADD a | A = A + M[a], carry into C |\n| 3 | SUB a | A = A − M[a], carry into C |\n| 4 | STA a | M[a] = A |\n| 5 | LDI n | A = n |\n| 6 | JMP a | jump to a |\n| 7 | JZ a | jump to a if Z = 1 |\n| 9 | SWP | swap A and B |\n| A | SBC a | A = A − M[a] − (1 − C) |\n| B | LDN a | A = M[M[a]] |\n| C | SUBI n | A = A − n, carry into C |\n| E | OUT | OUT = A |\n| F | HLT | halt |\n\nSWP, SBC, LDN and SUBI appear in the lab and the exam, and codes 8 and D stay free.`,
    ),
    text(
      'iron',
      `Какой процессор быстрее? Время программы равно числу команд, умноженному на среднее число тактов на команду и на длительность такта. У однотактного процессора на команду приходится один такт, но этот такт длинный. У многотактного такт короче, потому что за такт сигнал проходит только одну передачу, зато тактов на команду больше: у «Крохи-8» от трёх до шести. Кто выиграет, зависит от чисел, а выигрыш многотактной машины в том, что ей хватает одной шины, одного АЛУ и одной памяти. Посчитайте сами на примере.`,
      `Which processor is faster? The time of a program equals the number of instructions times the average number of clocks per instruction times the length of a clock. A single-cycle processor spends one clock per instruction, but that clock is long. A multicycle one has a shorter clock, because in one clock the signal passes only one transfer, but more clocks per instruction: from three to six in Krokha-8. Who wins depends on the numbers, and the gain of the multicycle machine is that it manages with one bus, one ALU and one memory. Calculate it yourself on an example.`,
    ),
    quiz('exit', [IRON.id], 'exit'),
  ],
};

// ── 12.2 ──

const L2: Lesson = {
  id: 'arch.microcode-matrix',
  block: 'arch',
  title: bi('Микрокоманда как строка сигналов', 'The microinstruction as a row of signals'),
  summary: bi(
    'Вы открываете устройство управления «Крохи-8» и находите в нём таблицу, где строки соответствуют тактам команды, а столбцы управляющим сигналам. Вы ставите точки в диодной матрице, видите, как две точки записи на шину в одной строке дают конфликт, и пишете микропрограмму команды ADD.',
    'You open the control unit of Krokha-8 and find a table in it, whose rows are the clocks of an instruction and whose columns are control signals. You set dots in a diode matrix, see how two bus-write dots in one row give a conflict, and write the microprogram of ADD.',
  ),
  introduces: ['arch.microinstruction', 'arch.microprogram', 'arch.control-store'],
  uses: ['arch.multicycle-cpu', 'arch.tri-state', 'arch.rom-ram', 'arch.register', 'arch.control-unit', 'arch.control-signals'],
  tier: 'core',
  minutes: 35,
  sources: both(M12.wilkes, S.harrisRiscv),
  sections: [
    text(
      'situation',
      `В прошлом уроке устройство управления «Крохи-8» было закрытой коробкой с номером строки. Внутри него лежит таблица. Каждый такт оно берёт одну строку, и каждый бит строки управляет одним проводом машины: открыть буфер PC на шину, записать шину в MAR, прибавить единицу к PC. Такую строку называют [[arch.microinstruction|микрокомандой]]. У «Крохи-8» в микрокоманде 21 бит, и они делятся на четыре группы.\n\n| Группа | Сигналы |\n| --- | --- |\n| пишут на шину | PC→, ОЗУ→, IR→, A→, B→, Σ→ |\n| читают с шины | →MAR, →ОЗУ, →IR, →A, →B, →PC, →OUT |\n| АЛУ, PC и останов | PC+1, −, +C, →C, СТОП |\n| следующая строка | ДШ, КОН, Z? |\n\nВсе строки вместе лежат в [[arch.control-store|памяти микропрограмм]], где адрес служит номером строки, а слово содержит микрокоманду. У Уилкса это была матрица диодов, в которой точка в пересечении строки и столбца означает, что сигнал включён. Так же устроена и модель ниже.`,
      `In the previous lesson the control unit of Krokha-8 was a closed box with a row number. Inside it is a table. Every clock it takes one row, and every bit of the row controls one wire of the machine: open the PC buffer onto the bus, store the bus into MAR, add one to PC. Such a row is called a [[arch.microinstruction|microinstruction]]. A microinstruction of Krokha-8 has 21 bits, and they fall into four groups.\n\n| Group | Signals |\n| --- | --- |\n| write the bus | PC→, RAM→, IR→, A→, B→, Σ→ |\n| read the bus | →MAR, →RAM, →IR, →A, →B, →PC, →OUT |\n| ALU, PC and halt | PC+1, −, +C, →C, HALT |\n| next row | DISP, END, Z? |\n\nAll the rows together sit in the [[arch.control-store|control store]], whose address is the row number and whose word is a microinstruction. In Wilkes’s design it was a matrix of diodes, where a dot at the crossing of a row and a column means that the signal is on. The model below is built the same way.`,
      'hook',
    ),
    ex('model', 'arch.m12.matrix', {
      howto: bi('Матрица уже выполняет программу 7 + 5: курсор ▶ идёт по строкам, а внизу загораются блоки, которые включили точки текущей строки. Ручка «Матрица» ставит лишнюю точку или убирает нужную. Нажатие на пересечение ставит или снимает точку, и движок сразу прогоняет программу заново с вашей матрицей.', 'The matrix is already running the program 7 + 5: the cursor ▶ moves down the rows, and at the bottom the units turned on by the dots of the current row light up. The “Matrix” knob sets an extra dot or removes a needed one. A tap on a crossing sets or clears a dot, and the engine at once runs the program again with your matrix.'),
      caption: bi('Строки 0–2 общие для всех команд и выполняют выборку. Строка 2 с точкой ДШ отправляет курсор в строки команды, которая лежит в IR, а точка КОН в последней строке команды возвращает его в строку 0.', 'Rows 0–2 are shared by all instructions and perform the fetch. Row 2 with the DISP dot sends the cursor to the rows of the instruction in IR, and the END dot in the last row of the instruction returns it to row 0.'),
    }),
    text(
      'microprogram',
      `Последовательность микрокоманд, которая выполняет одну команду процессора, называют [[arch.microprogram|микропрограммой]]. Микропрограмма LDA занимает строки 4 и 5. В строке 4 регистр команды выдаёт адрес на шину, а MAR его записывает. В строке 5 память выдаёт байт по этому адресу, A его записывает, а точка КОН заканчивает команду.\n\nУ матрицы есть одно правило. В строке может стоять сколько угодно точек в группе «читают с шины», потому что один байт могут читать сразу несколько регистров. А в группе «пишут на шину» точка может быть только одна: если два буфера откроются на одни провода с разными байтами, движок схем отметит конфликт на шине, и значение станет неизвестным.`,
      `The sequence of microinstructions that executes one processor instruction is called a [[arch.microprogram|microprogram]]. The microprogram of LDA takes rows 4 and 5. In row 4 the instruction register puts the address on the bus and MAR stores it. In row 5 memory puts the byte at that address on the bus, A stores it, and the END dot finishes the instruction.\n\nThe matrix has one rule. A row may have any number of dots in the group “read the bus”, because several registers may read one byte at once. But in the group “write the bus” there may be only one dot: if two buffers open onto the same wires with different bytes, the circuit engine reports a bus conflict, and the value becomes unknown.`,
    ),
    text(
      'task-intro',
      `Теперь напишите микропрограмму сами. Редактор сначала показывает готовую микропрограмму LDA на программе загрузки: пройдите её кнопкой «Шаг вперёд» и посмотрите, кто пишет на шину и кто читает на каждом шаге. Потом нажмите «Написать ADD самому» и в строках 8–11 ставьте точки нажатием на клетку. На телефоне таблица прокручивается вбок, а номер строки остаётся на месте.\n\nВторое слагаемое сначала надо принести из памяти в регистр B, потому что АЛУ складывает A и B.`,
      `Now write a microprogram yourself. The editor first shows the ready microprogram of LDA on a load program: step through it with the “Step forward” button and see who writes the bus and who reads it at every step. Then press “Write ADD yourself” and set dots in rows 8–11 by tapping a cell. On a phone the table scrolls sideways while the row number stays in place.\n\nThe second addend must first be brought from memory into register B, because the ALU adds A and B.`,
      'practice',
      bi('Микропрограмма ADD', 'The microprogram of ADD'),
    ),
    mc('add', ADD_EDITOR),
    quiz('exit', [ONE_WRITER.id], 'exit'),
  ],
};

// ── 12.3 ──

const L3: Lesson = {
  id: 'arch.microsequencer',
  block: 'arch',
  title: bi('Микропоследователь и условный переход', 'The microsequencer and the conditional jump'),
  summary: bi(
    'Вы разбираете, как устройство управления выбирает следующую микрокоманду: по порядку, по коду операции или по флагу. Вы пишете микропрограмму условного перехода JZ и сравниваете горизонтальный микрокод с вертикальным.',
    'You work out how the control unit picks the next microinstruction: in order, by the operation code or by a flag. You write the microprogram of the conditional jump JZ and compare horizontal microcode with vertical.',
  ),
  introduces: ['arch.microsequencer', 'arch.horizontal-vertical-microcode'],
  uses: ['arch.microinstruction', 'arch.microprogram', 'arch.control-store', 'arch.decoder', 'arch.flags', 'arch.control-signals', 'arch.branch-jump'],
  tier: 'core',
  minutes: 30,
  sources: both(M12.wilkes, S.harrisRiscv),
  sections: [
    text(
      'situation',
      `Номер текущей строки хранит регистр из шести триггеров, который называют счётчиком микрокоманд. На каждом фронте такта в него записывается номер следующей строки, а выбирает этот номер схема, которую называют [[arch.microsequencer|микропоследователем]]. У «Крохи-8» микропоследователь знает четыре правила, и три из них задают последние столбцы матрицы.\n\nЕсли в строке нет ни одной точки перехода, следующей будет строка с номером на единицу больше. Точка ДШ велит взять номер из кода операции в регистре IR: первая строка команды равна коду, умноженному на четыре, поэтому у каждой команды есть четыре строки. Точка КОН возвращает курсор к строке 0, то есть к выборке следующей команды. Точка Z? делает строку условной: если A не равен нулю, следующей будет строка 0, а если равен, следующей будет строка ниже.\n\nУилкс описал условный переход похоже. В его схеме провод от триггера знака аккумулятора решал, по какой из двух строк второй матрицы пройдёт импульс, и от этого зависел номер следующего шага.`,
      `The number of the current row is held by a register of six flip-flops called the microinstruction counter. On every clock edge the number of the next row is stored into it, and that number is picked by a circuit called the [[arch.microsequencer|microsequencer]]. In Krokha-8 the microsequencer knows four rules, and three of them are set by the last columns of the matrix.\n\nIf a row has no next-row dot, the next row is the one whose number is one higher. The DISP dot tells it to take the number from the operation code in register IR: the first row of an instruction equals the code times four, so every instruction has four rows. The END dot returns the cursor to row 0, that is to the fetch of the next instruction. The Z? dot makes the row conditional: if A is not zero, the next row is row 0, and if it is zero, the next row is the one below.\n\nWilkes described the conditional jump in a similar way. In his design a wire from the sign flip-flop of the accumulator decided which of two rows of the second matrix the pulse passed through, and the number of the next step depended on that.`,
      'hook',
    ),
    text(
      'task-intro',
      `Напишите микропрограмму JZ. Редактор сначала показывает готовую микропрограмму безусловного перехода JMP, которая в одной строке выдаёт адрес из IR на шину и записывает его в PC. Вашей команде нужно то же самое, но только тогда, когда в A ноль. Подумайте, в какой строке поставить точку Z? и что должно стоять в строке под ней.`,
      `Write the microprogram of JZ. The editor first shows the ready microprogram of the unconditional jump JMP, which in one row puts the address from IR on the bus and stores it into PC. Your instruction needs the same, but only when A holds zero. Think about which row gets the Z? dot and what must stand in the row below it.`,
      'practice',
      bi('Микропрограмма JZ', 'The microprogram of JZ'),
    ),
    mc('jz', JZ_EDITOR),
    quiz('clocks', [JZ_CLOCKS.id], 'try', bi('Сколько тактов у JZ', 'How many clocks JZ takes')),
    text(
      'format',
      `В микрокоманде «Крохи-8» каждый сигнал занимает отдельный бит. Такой формат называют горизонтальным: строки широкие, и в одном такте можно включить любое сочетание сигналов. Обратная сторона в том, что бит на сигнал расходует много памяти и позволяет записать бессмысленное сочетание, например две точки записи на шину.\n\nВ вертикальном формате сигналы, которые не бывают включены вместе, сворачивают в поле с номером. Шесть источников шины и вариант «никто не пишет» умещаются в поле из трёх битов, а дешифратор из модуля 6 превращает номер обратно в шесть проводов. Строки становятся узкими, и конфликт на шине записать уже нельзя, но каждое поле добавляет дешифратор, а за такт удаётся сделать меньше разных действий. В этом и состоит выбор между [[arch.horizontal-vertical-microcode|горизонтальным и вертикальным микрокодом]].`,
      `In a microinstruction of Krokha-8 every signal takes a separate bit. This format is called horizontal: the rows are wide, and any combination of signals can be turned on in one clock. Its downside is that a bit per signal takes a lot of memory and allows a meaningless combination to be written, for example two bus-write dots.\n\nIn the vertical format, signals that are never on together are folded into a field with a number. Six bus sources and the choice “nobody writes” fit in a field of three bits, and a decoder of module 6 turns the number back into six wires. The rows become narrow, and a bus conflict can no longer be written, but every field adds a decoder, and fewer different actions fit in a clock. This is the choice between [[arch.horizontal-vertical-microcode|horizontal and vertical microcode]].`,
    ),
    quiz('exit', [VERTICAL.id], 'exit'),
  ],
};

// ── 12.4 ──

const L4: Lesson = {
  id: 'arch.microcode-today',
  block: 'arch',
  title: bi('Микрокод: семейства машин и обновления', 'Microcode: families of machines and updates'),
  summary: bi(
    'Вы узнаёте, как память микропрограмм позволила выпустить ряд машин разной цены с одной системой команд и как сегодня производители процессоров x86 исправляют ошибки в уже проданных кристаллах обновлением микрокода, которое Linux загружает при каждом запуске.',
    'You learn how the control store made it possible to release a line of machines of different price with one instruction set, and how x86 processor vendors today fix mistakes in chips already sold with a microcode update that Linux loads at every start.',
  ),
  introduces: ['arch.compatibility-family', 'arch.microcode-update'],
  uses: ['arch.control-store', 'arch.microprogram', 'arch.isa', 'arch.architecture-vs-implementation', 'arch.datapath'],
  tier: 'core',
  minutes: 25,
  sources: both(M12.s360, M12.linux, M12.intel),
  sections: [
    story(bi(
      'В апреле 1964 года в IBM Journal of Research and Development вышла статья Джина Амдала, Геррита Блау и Фредерика Брукса «Architecture of the IBM System/360». Она описывала ряд из шести моделей, которые отличались по производительности в 50 раз, от уровня IBM 1401 до машины мощнее IBM 7030 Stretch, и при этом были строго совместимы по машинному языку вверх и вниз. Авторы объясняли, что это стало возможным, когда инженеры явно разделили логическую структуру, которую видит программист, и физическую структуру, которую видит инженер. В таблице устройства моделей у пяти младших, от модели 30 до модели 62, управление записано как постоянная память микропрограмм, и только у старшей модели 70 оно собрано из обычных схем. Тракт данных у модели 30 был шириной 8 битов, у модели 70 шириной 64 бита, а программа на обеих работала одинаково.',
      'In April 1964 the IBM Journal of Research and Development published the paper of Gene Amdahl, Gerrit Blaauw and Frederick Brooks “Architecture of the IBM System/360”. It described a line of six models whose performance differed by a factor of 50, from the level of the IBM 1401 to beyond the IBM 7030 Stretch, and which were still strictly compatible in machine language upward and downward. The authors explained that this became possible when engineers explicitly separated the logical structure seen by the programmer from the physical structure seen by the engineer. In the table of the models’ structure, the control of the five smaller ones, from model 30 to model 62, is given as a read-only store of microprograms, and only the largest model 70 has it built from conventional circuits. The data path of model 30 was 8 bits wide, that of model 70 64 bits wide, and a program ran the same on both.',
    )),
    text(
      'family',
      `Ряд машин разной цены и скорости с одной системой команд называют [[arch.compatibility-family|семейством совместимых машин]]. Программа, написанная для одной модели, без изменений работает на всех остальных, и покупатель может перейти на модель побольше, не переписывая программы.\n\nЗдесь и пригодилась память микропрограмм. Вы уже видели на «Крохе-8», что одна команда выполняется последовательностью микрокоманд, и длина этой последовательности зависит от тракта данных машины. Дешёвая модель с узким трактом выполняет широкую команду за много микрошагов, а дорогая модель с широким трактом выполняет её за немногие, и программист видит одну и ту же команду. Разработчику дешёвой модели не нужно заново проектировать сложную схему управления, потому что достаточно написать для своего тракта другие микропрограммы.`,
      `A line of machines of different price and speed with one instruction set is called a [[arch.compatibility-family|family of compatible machines]]. A program written for one model runs unchanged on all the others, and a customer can move to a larger model without rewriting programs.\n\nThis is where the control store came in. You have already seen on Krokha-8 that one instruction is executed by a sequence of microinstructions, and the length of that sequence depends on the data path of the machine. A cheap model with a narrow path executes a wide instruction in many microsteps, while an expensive model with a wide path executes it in a few, and the programmer sees the same instruction. The designer of a cheap model does not need to design a complex control circuit anew, because it is enough to write other microprograms for that data path.`,
    ),
    quiz('s360', [S360.id], 'try', bi('Зачем System/360 микропрограммы', 'Why System/360 used microprograms')),
    text(
      'update',
      `Микрокод есть и в современных процессорах x86. В README пакета микрокода для Linux компания Intel пишет, что микрокод отвечает за сложное поведение процессора, например за так называемые assists, а механизм его обновления позволяет выпускать исправления по бюллетеням безопасности и по ошибкам кристалла (errata). Такое исправление называют [[arch.microcode-update|обновлением микрокода]].\n\nОбновление не переписывает постоянную память на кристалле. По словам Intel, состояние микрокода сбрасывается при выключении питания, поэтому обновление надо загружать при каждой загрузке системы. В Linux файлы обновлений лежат в каталогах /lib/firmware/intel-ucode и /lib/firmware/amd-ucode, и ядро загружает их на раннем этапе из initrd. Согласно документации ядра, позднюю загрузку на работающей системе с версии 5.19 по умолчанию отключили. Какая версия микрокода работает сейчас, видно в /proc/cpuinfo. Вот что показала машина, на которой проверялся этот курс:\n\n\`\`\`\n$ grep -m1 microcode /proc/cpuinfo\nmicrocode\t: 0xa101158\n\`\`\``,
      `Modern x86 processors have microcode too. In the README of its microcode package for Linux, Intel writes that microcode implements complex processor behaviour, such as the so-called assists, and that the mechanism of its updates makes it possible to release fixes for security advisories and for chip errata. Such a fix is called a [[arch.microcode-update|microcode update]].\n\nThe update does not rewrite the read-only store on the chip. According to Intel, the microcode state is reset on a power reset, so the update must be loaded at every boot. In Linux the update files sit in the directories /lib/firmware/intel-ucode and /lib/firmware/amd-ucode, and the kernel loads them early from the initrd. According to the kernel documentation, late loading on a running system has been disabled by default since version 5.19. Which microcode version is running now can be seen in /proc/cpuinfo. Here is what the machine on which this course was checked showed:\n\n\`\`\`\n$ grep -m1 microcode /proc/cpuinfo\nmicrocode\t: 0xa101158\n\`\`\``,
    ),
    quiz('exit', [RELOAD.id], 'exit'),
  ],
};

// ── the lab ──

const LAB: Lesson = {
  id: 'arch.m12.lab-new-instruction',
  block: 'arch',
  title: bi('Лабораторная: новая команда для «Крохи-8»', 'Lab: a new instruction for Krokha-8'),
  summary: bi(
    'Вы добавляете в систему команд «Крохи-8» команду SUBI, которая вычитает из A число прямо из команды, пишете её микропрограмму и запускаете на ней таймер обратного отсчёта.',
    'You add the instruction SUBI to the instruction set of Krokha-8, which subtracts a number taken straight from the instruction from A, write its microprogram and run a countdown timer on it.',
  ),
  introduces: [],
  uses: ['arch.microprogram', 'arch.microinstruction', 'arch.microsequencer', 'arch.isa', 'arch.immediate'],
  tier: 'core',
  minutes: 35,
  sources: both(M12.wilkes, S.harrisRiscv),
  sections: [
    text(
      'lab',
      `Памятью микропрограмм можно не только исправлять команды, но и добавлять новые, не трогая схему машины. Таймеру обратного отсчёта на «Крохе-8» приходится держать в памяти ячейку с единицей, потому что команда SUB берёт второй операнд только из памяти. Добавьте команду SUBI n с кодом C, которая вычитает число n из младших четырёх битов самой команды.\n\nПеред тем как ставить точки, выпишите на бумаге передачи по шине, которые нужны команде: откуда берётся число, в какой регистр оно должно попасть, чтобы его увидело АЛУ, и куда идёт результат. Потом сравните их с микропрограммами SUB и LDI, которые уже есть в машине.`,
      `The control store can be used not only to fix instructions but also to add new ones without touching the circuit of the machine. A countdown timer on Krokha-8 has to keep a cell with a one in memory, because SUB takes its second operand only from memory. Add the instruction SUBI n, code C, which subtracts the number n from the low four bits of the instruction itself.\n\nBefore setting dots, write down on paper the bus transfers the instruction needs: where the number comes from, which register it must reach so that the ALU sees it, and where the result goes. Then compare them with the microprograms of SUB and LDI that the machine already has.`,
      'practice',
      bi('Команда SUBI', 'The SUBI instruction'),
    ),
    text(
      'check',
      `Редактор показывает готовую микропрограмму LDI на короткой программе: в ней регистр команды выдаёт на шину число, а A его записывает. Нажмите «Написать SUBI самому» и заполните строки 48–51. Проверка прогоняет таймер, который должен вывести 5, 4, 3, 2, 1 и остановиться, вычитание с заёмом и отсчёт шагом 3, а после каждой программы сверяет регистры, вывод и память. Если что-то не сошлось, редактор загрузит упавшую программу и остановится на шаге с ошибкой.`,
      `The editor shows the ready microprogram of LDI on a short program: in it the instruction register puts a number on the bus and A stores it. Press “Write SUBI yourself” and fill in rows 48–51. The check runs the timer, which must output 5, 4, 3, 2, 1 and stop, a subtraction with a borrow and a countdown by 3, and after every program compares the registers, the output and memory. If something does not match, the editor loads the failed program and stops at the step with the mistake.`,
      'practice',
    ),
    mc('subi', SUBI_EDITOR),
    quiz('exit', [SUBI_CLOCKS.id], 'exit'),
  ],
};

// ── the module quiz ──

const FINAL: Lesson = {
  id: 'arch.m12.final',
  block: 'arch',
  title: bi('Итоговый тест модуля 12', 'Module 12 quiz'),
  summary: bi(
    'Пять вопросов по модулю: расставить по порядку микрошаги загрузки, найти конфликт на шине в микропрограмме, объяснить, зачем System/360 нужен был микрокод, предсказать результат чужой микропрограммы и посчитать время программы на многотактном процессоре.',
    'Five questions on the module: put in order the microsteps of a load, find a bus conflict in a microprogram, explain why System/360 needed microcode, predict the result of someone else’s microprogram and calculate the time of a program on a multicycle processor.',
  ),
  introduces: [],
  uses: ['arch.multicycle-cpu', 'arch.microinstruction', 'arch.microprogram', 'arch.control-store', 'arch.microsequencer', 'arch.compatibility-family', 'arch.iron-law', 'arch.control-signals'],
  tier: 'core',
  minutes: 15,
  sources: both(M12.s360, S.harrisRiscv),
  sections: [
    text(
      'intro',
      'Тест проверяет, умеете ли вы читать и писать микропрограммы «Крохи-8» и понимаете ли, зачем их придумали. Каждый вопрос построен на новой микропрограмме или новых числах, и после ответа вы увидите, почему верный вариант верен и что не так с остальными.',
      'The quiz checks whether you can read and write microprograms of Krokha-8 and understand why they were invented. Each question is built on a new microprogram or new numbers, and after you answer you will see why the right option is right and what is wrong with the others.',
      'exit',
    ),
    quiz('final', FINAL_IDS, 'exit', bi('Итоговый тест', 'The module quiz')),
    {
      id: 'exam-link',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене вы напишете микропрограмму одной новой команды «Крохи-8» из трёх: обмена A и B, вычитания с заёмом или косвенной загрузки. Потом вы прочитаете две чужие микропрограммы, а последний вопрос выходит за пределы курса: ответ на него есть в докладе Уилкса 1951 года. Проходной балл 70 из 100, и микропрограмму проверяют тестовые программы на движке схем.',
        'In the exam you write the microprogram of one new instruction of Krokha-8 out of three: a swap of A and B, a subtraction with the borrow or an indirect load. Then you read two microprograms written by others, and the last question goes beyond the course: its answer is in Wilkes’s talk of 1951. The pass mark is 70 out of 100, and the microprogram is checked by test programs on the circuit engine.',
      ),
      action: { label: bi('Открыть экзамен', 'Open the exam'), href: '#/exam/arch.exam.m12' },
    },
  ],
};

export const M12_LESSONS: Lesson[] = [L1, L2, L3, L4, LAB, FINAL];
