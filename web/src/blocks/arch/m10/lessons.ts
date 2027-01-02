// Lessons of module 10 «Язык машины: система команд RISC-V» (plan §6,
// module 10): the stored program on a living model of memory and processor,
// the instruction set as a contract and the first program in rvlab, the
// formats of RV32I taken apart bit by bit and three instructions encoded by
// hand, loops on arrays, the stack and the calling convention on recursion,
// real compiler output at -O0 and -O2 with byte order, the lab on strings,
// and the module quiz. Every program task runs the learner's function on 20
// hidden inputs in the rvlab machine (engine/rvlab/ui/lib.ts); on a phone the
// same task is to assemble the function from its given lines.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import { ex, quiz, text } from '../m02/kit';
import { story } from '../shared';
import { ENCODE_LINES } from './fields';
import { DECODE, ENDIAN, FIELDS, FINAL_IDS, LOADSTORE, O0, OFFBY1, PREDICT, SAVED, SELFMOD, WORDADDR } from './quiz';
import { both, M10, S } from './sources';

const CONTRACT_DEMO = ['    la   t0, nums', '    lw   a0, 0(t0)', '    lw   a1, 4(t0)', '    add  a2, a0, a1', '    sw   a2, 8(t0)', '    ebreak', '    .data', 'nums:', '    .word 7, 5, 0'].join('\n');

const program = (id: string, task: string, _title: [string, string]): Section => ({
  id, kind: 'widget', step: 'practice', widget: 'arch.m10.program', props: { task },
});

// ── 10.1 ──

const L1: Lesson = {
  id: 'arch.stored-program',
  block: 'arch',
  title: bi('Машина с хранимой программой', 'The stored-program machine'),
  summary: bi(
    'Вы смотрите, как процессор берёт из памяти слово за словом и выполняет их, заставляете программу переписать собственную команду и считаете, сколько раз процессору пришлось ждать память.',
    'You watch the processor take word after word from memory and carry them out, make a program rewrite its own instruction, and count how many times the processor had to wait for memory.',
  ),
  introduces: ['arch.stored-program', 'arch.von-neumann-bottleneck', 'arch.pc', 'arch.machine-code'],
  uses: ['arch.register', 'arch.rom-ram', 'arch.word-width'],
  tier: 'core',
  minutes: 30,
  sources: both(M10.edvac, M10.baby, M10.digital60, M10.nature, M10.backus, S.pattersonRiscv),
  sections: [
    story(bi(
      'В 1945 году в Пенсильванском университете работал ENIAC, первая большая электронная вычислительная машина, и новую задачу в неё вводили руками: операторы переставляли кабели и переключатели, и на это уходили дни. Летом того же года Джон фон Нейман написал черновик отчёта о следующей машине, EDVAC, где предложил держать программу в той же памяти, что и числа. Первой машиной, которая выполнила программу из собственной электронной памяти, стала малая экспериментальная машина Манчестерского университета, которую там звали Baby: 21 июня 1948 года она за 52 минуты нашла наибольший делитель числа 2¹⁸.',
      'In 1945 the University of Pennsylvania ran ENIAC, the first large electronic computer, and a new problem was put into it by hand: operators re-plugged cables and set switches, and that took days. That summer John von Neumann wrote a first draft of a report on the next machine, EDVAC, in which he proposed keeping the program in the same memory as the numbers. The first machine to run a program from its own electronic memory was the Small-Scale Experimental Machine of the University of Manchester, called the Baby there: on 21 June 1948 it took 52 minutes to find the highest factor of 2¹⁸.',
    )),
    text(
      'idea',
      `В черновике 1945 года фон Нейман перечисляет, что машине нужно помнить: исходные числа, промежуточные результаты и сами указания, что делать дальше. Он замечает, что всё это можно держать в одной памяти, если записать указания тоже числами. Так появилась [[arch.stored-program|машина с хранимой программой]]: программа лежит в памяти рядом с данными, и чтобы поставить машине новую задачу, достаточно записать в память другие числа. Программа в таком виде, как последовательность чисел, каждое из которых процессор понимает как одну команду, называется [[arch.machine-code|машинным кодом]].\n\nЕсли команды и числа выглядят одинаково, процессору нужен способ понять, где команда. Для этого у него есть регистр с адресом следующей команды, [[arch.pc|счётчик команд]], который обозначают pc. Процессор повторяет один и тот же цикл: читает слово по адресу из pc, понимает его как команду, выполняет её и переходит к следующему слову. Модель ниже показывает этот цикл на двенадцати ячейках памяти и уже проходит его сама. Посмотрите, как pc перебирает ячейки, а потом нажмите кнопку «Записать команду в ячейку 16», на которую укажет метка.`,
      `In the 1945 draft von Neumann lists what the machine has to remember: the initial numbers, the intermediate results and the orders saying what to do next. He notes that all of it can be kept in one memory if the orders are written as numbers too. This is how the [[arch.stored-program|stored-program machine]] appeared: the program lies in memory next to the data, and to give the machine a new problem it is enough to write other numbers into memory. A program in this form, a sequence of numbers each of which the processor takes as one instruction, is called [[arch.machine-code|machine code]].\n\nIf instructions and numbers look the same, the processor needs a way to know where an instruction is. For this it has a register with the address of the next instruction, the [[arch.pc|program counter]], written pc. The processor repeats one cycle: it reads the word at the address in pc, takes it as an instruction, carries it out and moves on to the next word. The model below shows this cycle on twelve memory cells and is already running it. Watch pc go through the cells, then press the button “Write an instruction into cell 16” the marker points to.`,
      'hook',
    ),
    ex('model', 'arch.m10.stored', {
      howto: bi('Кнопки «Шаг вперёд» и «Шаг назад» проводят машину по одной выборке или одному исполнению. Кнопка «Записать команду в ячейку 16» меняет две пустые команды программы, а «Вернуть исходную программу» возвращает их. Нажмите на ячейку, регистр или шину, чтобы прочитать, что это.', 'The buttons “Step forward” and “Step back” take the machine through one fetch or one execution. The button “Write an instruction into cell 16” changes the two empty commands of the program, and “Restore the original program” puts them back. Tap a cell, a register or the bus to read what it is.'),
      caption: bi('Каждая ячейка показывает своё слово и как число, и как команду. Какой из смыслов верен, решает только счётчик pc: слово, на которое он указал, процессор выполняет, а слово, которое прочитала команда lw, становится числом.', 'Every cell shows its word both as a number and as an instruction. Which meaning is right is decided only by pc: the word it points at is carried out, and the word read by lw becomes a number.'),
    }),
    quiz('selfmod', [SELFMOD.id], 'try', bi('Почему сработала подмена', 'Why the swap worked')),
    text(
      'bottleneck',
      `Программа, которая переписывает сама себя, получилась потому, что память не отличает команду от числа. Это даёт машине гибкость: компилятор записывает в память новую программу и сразу её запускает, а загрузчик операционной системы кладёт программу с диска в ту же память, где будут её данные. У той же простоты есть цена, и она видна на счётчике «обращений к памяти» в модели. Каждая команда сначала приходит из памяти, а команды lw и sw обращаются к ней ещё раз, и всё это идёт по одному пути.\n\nДжон Бэкус в 1977 году назвал этот путь [[arch.von-neumann-bottleneck|узким местом фон Неймана]]: процессор может считать сколько угодно быстро, но команды и данные приходят к нему по одной шине и по очереди. Память современных компьютеров отвечает в сотни раз медленнее, чем процессор выполняет простую команду, поэтому большая часть устройства процессора, о которой пойдёт речь в следующих модулях, нужна для того, чтобы меньше ждать память.`,
      `A program that rewrites itself works because memory does not tell an instruction from a number. This gives the machine flexibility: a compiler writes a new program into memory and runs it at once, and an operating system puts a program from disk into the same memory where its data will be. The same simplicity has a price, and it shows on the “memory transfers” counter of the model. Every instruction first comes from memory, lw and sw touch memory once more, and all of it travels along one path.\n\nIn 1977 John Backus called this path the [[arch.von-neumann-bottleneck|von Neumann bottleneck]]: the processor can compute as fast as it likes, but instructions and data come to it over one bus and in turn. The memory of today’s computers answers hundreds of times slower than the processor carries out a simple instruction, so a large part of the processor’s design, which later modules describe, is there to wait for memory less.`,
    ),
    quiz('exit', [SELFMOD.id], 'exit', bi('Проверьте себя', 'Check yourself')),
  ],
};

// ── 10.2 ──

const L2: Lesson = {
  id: 'arch.isa-contract',
  block: 'arch',
  title: bi('Система команд как договор', 'The instruction set as a contract'),
  summary: bi(
    'Вы узнаёте, что обещает программе система команд RISC-V: регистры, память с адресом у каждого байта и команды загрузки и записи, и пишете первую функцию в машине rvlab, которая складывает два числа.',
    'You learn what the RISC-V instruction set promises a program: registers, memory with an address for every byte, and load and store instructions, and you write your first function in the rvlab machine, one that adds two numbers.',
  ),
  introduces: ['arch.isa', 'arch.architecture-vs-implementation', 'arch.gp-register', 'arch.byte-addressed-memory', 'arch.load-store', 'arch.rv32i', 'arch.assembly-language'],
  uses: ['arch.stored-program', 'arch.pc', 'arch.machine-code', 'arch.register-file'],
  tier: 'core',
  minutes: 25,
  sources: both(M10.rv32, M10.berkeley, M10.psabi, S.pattersonRiscv),
  sections: [
    story(bi(
      'В 1964 году IBM объявила System/360, семейство машин от маленьких до больших с разной электроникой внутри, и пообещала, что одна и та же программа пойдёт на любой из них. В 2010 году в Калифорнийском университете в Беркли Крсте Асанович с аспирантами Эндрю Уотерманом и Юнсапом Ли начали новую систему команд для учебных и исследовательских процессоров, и через четыре года вместе с Дэвидом Паттерсоном опубликовали отчёт «Системы команд должны быть свободными». Так появилась RISC-V, открытая спецификация, по которой любой может сделать свой процессор.',
      'In 1964 IBM announced System/360, a family of machines from small to large with different electronics inside, and promised that the same program would run on any of them. In 2010 at the University of California, Berkeley, Krste Asanović with graduate students Andrew Waterman and Yunsup Lee started a new instruction set for teaching and research processors, and four years later, together with David Patterson, they published the report “Instruction Sets Should Be Free”. This is how RISC-V appeared, an open specification anyone may build a processor from.',
    )),
    text(
      'contract',
      `Программе, которая лежит в памяти, нужно знать, какие числа процессор поймёт как команды и что он с ними сделает. Этот список — [[arch.isa|система команд]]: какие есть команды и регистры, как устроено обращение к памяти и что делает каждая команда. Система команд работает как договор. Программа обещает пользоваться только тем, что в нём записано, а процессор обещает выполнять каждую записанную команду так, как сказано в спецификации.\n\nКаким способом процессор это делает, договор не говорит. Одну и ту же систему команд выполняет и микросхема за доллар внутри стиральной машины, которая делает одну команду за такт, и серверный процессор, который выполняет по несколько команд одновременно. Это различие называют [[arch.architecture-vs-implementation|архитектурой и реализацией]]: архитектура — то, что видит программа, а реализация — конкретная микросхема. Программа, написанная под архитектуру, идёт на любой её реализации.\n\nМашина rvlab ниже — одна из реализаций RISC-V, написанная для курса. Она выполняет пять команд: берёт адрес чисел, загружает из памяти 7 и 5, складывает их и записывает сумму обратно, и останавливается после трёх шагов. Нажимайте «Шаг вперёд» и смотрите, какие регистры и какие слова памяти меняются.`,
      `A program lying in memory needs to know which numbers the processor takes as instructions and what it does with them. That list is the [[arch.isa|instruction set]]: which instructions and registers exist, how memory is accessed and what each instruction does. The instruction set works as a contract. The program promises to use only what is written in it, and the processor promises to carry out every written instruction the way the specification says.\n\nHow the processor does it, the contract does not say. The same instruction set is carried out by a one-dollar chip inside a washing machine that does one instruction per cycle and by a server processor that runs several instructions at once. This difference is called [[arch.architecture-vs-implementation|architecture versus implementation]]: the architecture is what a program sees, and an implementation is a particular chip. A program written for an architecture runs on any of its implementations.\n\nThe rvlab machine below is one implementation of RISC-V, written for the course. It runs five instructions: it takes the address of the numbers, loads 7 and 5 from memory, adds them and stores the sum back, and it stops after three steps. Press “Step forward” and watch which registers and which memory words change.`,
    ),
    { id: 'contract-demo', kind: 'widget', step: 'look', widget: 'rvlab.view', props: { id: 'arch.m10.contract-demo', source: CONTRACT_DEMO, editable: false, pauseAfter: 3, rows: 9, mem: { at: 'nums', form: 'dec' } } },
    text(
      'rv32i',
      `Курс берёт базовый набор [[arch.rv32i|RV32I]]: в нём 40 команд для 32-битных целых чисел, и к нему добавляются остальные расширения RISC-V. Команды работают с 32 [[arch.gp-register|регистрами общего назначения]] x0–x31 по 32 бита. Регистр x0 всегда равен нулю, а у остальных есть имена из соглашения о том, кто чем пользуется: a0–a7 для аргументов, t0–t6 для временных значений, sp для указателя на память функции.\n\nПамять в RISC-V устроена с [[arch.byte-addressed-memory|байтовой адресацией]]: свой адрес есть у каждого байта, а слово из четырёх байтов занимает четыре соседних адреса, поэтому адрес следующего слова на 4 больше. Складывать и сравнивать умеют только команды над регистрами, а с памятью работают две группы команд: lw загружает слово из памяти в регистр, sw записывает слово из регистра в память. Такое устройство называют [[arch.load-store|архитектурой загрузки и сохранения]].\n\nПисать команды числами неудобно, поэтому их пишут словами: add a0, a0, a1 значит «сложить a0 и a1 и положить результат в a0». Такая запись называется [[arch.assembly-language|языком ассемблера]], а программа-ассемблер переводит её в машинный код строка за строкой.`,
      `The course takes the base set [[arch.rv32i|RV32I]]: it has 40 instructions for 32-bit integers, and the other RISC-V extensions are added on top of it. Instructions work with 32 [[arch.gp-register|general-purpose registers]] x0–x31 of 32 bits each. Register x0 is always zero, and the others have names from an agreement about who uses what: a0–a7 for arguments, t0–t6 for temporary values, sp for the pointer to a function’s memory.\n\nRISC-V memory is [[arch.byte-addressed-memory|byte-addressed]]: every byte has its own address, and a word of four bytes takes four neighbouring addresses, so the next word’s address is 4 higher. Only instructions on registers can add and compare, and two groups of instructions work with memory: lw loads a word from memory into a register, and sw stores a word from a register into memory. Such a design is called a [[arch.load-store|load-store architecture]].\n\nWriting instructions as numbers is awkward, so they are written in words: add a0, a0, a1 means “add a0 and a1 and put the result into a0”. This notation is called [[arch.assembly-language|assembly language]], and an assembler program turns it into machine code line by line.`,
    ),
    quiz('load-store', [LOADSTORE.id, WORDADDR.id], 'try', bi('Регистры и память', 'Registers and memory')),
    text(
      'first',
      `Теперь ваша первая программа. Ниже открыта машина rvlab: слева код с номерами строк, справа регистры, память и вывод последовательного порта. Машина запускает пример, функцию sub2, которая вычитает одно число из другого, и останавливается через несколько шагов. Нажимайте «Шаг вперёд» и смотрите, как меняются регистры, причём изменённый регистр подсвечен. Нажатие на номер строки ставит на ней точку остановки, и кнопка «Запустить» остановится перед этой строкой.\n\nКогда пример станет понятен, нажмите «Писать свою функцию» и напишите add2. Функцию вызывает программа курса: она кладёт числа в a0 и a1, выполняет вашу функцию и печатает то, что окажется в a0. Последняя строка функции, ret, возвращает управление программе курса. Проверка вызовет add2 на двадцати парах чисел.`,
      `Now your first program. Below is the rvlab machine: on the left the code with line numbers, on the right the registers, memory and the serial port output. The machine runs an example, the function sub2, which subtracts one number from another, and stops after a few steps. Press “Step forward” and watch the registers change: a changed register is highlighted. A tap on a line number sets a breakpoint on that line, and “Run” will stop before it.\n\nOnce the example is clear, press “Write your own function” and write add2. The function is called by the course program: it puts the numbers into a0 and a1, runs your function and prints what ends up in a0. The last line of the function, ret, returns control to the course program. The check calls add2 on twenty pairs of numbers.`,
      'practice',
      bi('Первая программа в rvlab', 'The first program in rvlab'),
    ),
    program('add2', 'add2', ['Сложить два числа', 'Add two numbers']),
  ],
};

// ── 10.3 ──

const L3: Lesson = {
  id: 'arch.rv32i-instructions',
  block: 'arch',
  title: bi('Команды RV32I по битам', 'RV32I instructions bit by bit'),
  summary: bi(
    'Вы разбираете 32 бита команды на поля, видите шесть форматов RV32I, собираете три команды вручную из битов и проверяете их в машине, а потом узнаёте, как записать в регистр большую константу.',
    'You take the 32 bits of an instruction apart into fields, see the six formats of RV32I, build three instructions by hand from bits and check them in the machine, and then learn how to put a large constant into a register.',
  ),
  introduces: ['arch.instruction-format', 'arch.immediate'],
  uses: ['arch.rv32i', 'arch.machine-code', 'arch.assembly-language', 'arch.gp-register', 'arch.twos-complement', 'arch.hex'],
  tier: 'core',
  minutes: 40,
  sources: both(M10.rv32, S.riscvSpec, S.harrisRiscv),
  sections: [
    story(bi(
      'Спецификация RISC-V объясняет, зачем её команды разложены таким образом: номера регистров стоят на одних и тех же местах во всех форматах, а знак числа всегда в старшем бите, чтобы простой процессор разбирал команду быстрее. Это видно в любом учебном ядре RISC-V, которое собирают студенты на ПЛИС за один семестр: блок разбора команды там занимает несколько десятков строк.',
      'The RISC-V specification explains why its instructions are laid out the way they are: register numbers stand at the same places in every format, and the sign of a number is always in the top bit, so that a simple processor decodes an instruction faster. You can see this in any teaching RISC-V core students build on an FPGA in one semester: the decoding block there takes a few dozen lines.',
    )),
    text(
      'fields',
      `Команда RV32I занимает ровно 32 бита, и процессор должен по ним понять, что делать. Биты разложены по полям: младшие семь бит — код операции, который говорит, к какой группе относится команда, поля rd, rs1 и rs2 по пять бит несут номера регистров, а поля funct3 и funct7 уточняют действие внутри группы. Такая раскладка называется [[arch.instruction-format|форматом инструкции]], и в RV32I их шесть: R для команд над тремя регистрами, I для команд с числом внутри и для загрузок, S для записей в память, B для переходов по условию, U для старших бит константы и J для переходов с сохранением адреса.\n\nЧисло, записанное прямо в битах команды, называется [[arch.immediate|непосредственным значением]]. В команде addi a0, a0, -5 число −5 лежит в старших двенадцати битах, и процессору не нужно брать его из регистра. Модель ниже разбирает команду по полям шаг за шагом и уже показывает первую. Выберите другую команду в списке, на который укажет метка, и посмотрите, как меняется раскладка.`,
      `An RV32I instruction takes exactly 32 bits, and the processor has to work out from them what to do. The bits are laid out in fields: the lowest seven bits are the opcode, which says which group the instruction belongs to, the fields rd, rs1 and rs2 of five bits carry register numbers, and the fields funct3 and funct7 select the operation inside the group. Such a layout is called an [[arch.instruction-format|instruction format]], and RV32I has six: R for instructions on three registers, I for instructions with a number inside and for loads, S for stores to memory, B for conditional jumps, U for the upper bits of a constant and J for jumps that save an address.\n\nA number written right in the bits of an instruction is called an [[arch.immediate|immediate]]. In addi a0, a0, -5 the number −5 lies in the upper twelve bits, and the processor does not need to take it from a register. The model below takes an instruction apart field by field and is already showing the first one. Pick another instruction in the list the marker points to, and see how the layout changes.`,
      'hook',
    ),
    ex('model', 'arch.m10.decode', {
      howto: bi('Список «Команда» выбирает пример, кнопки шагов проводят по полям. Нажатие на любой бит меняет его, и дизассемблер сразу читает новое слово. В поле под рисунком можно написать свою команду, например addi t0, zero, 100, и нажать «Собрать в биты».', 'The list “Instruction” picks an example, and the step buttons go through the fields. A tap on any bit flips it, and the disassembler reads the new word at once. In the field under the drawing you can write your own instruction, for example addi t0, zero, 100, and press “Assemble into bits”.'),
      caption: bi('Поля rd, rs1 и rs2 стоят на одних и тех же местах во всех форматах, а знак непосредственного значения всегда в бите 31. Поэтому процессор читает номера регистров и расширяет знак, ещё не зная, какая это команда.', 'The fields rd, rs1 and rs2 stand at the same places in every format, and the sign of the immediate is always in bit 31. So the processor reads the register numbers and extends the sign before it knows which instruction it is.'),
    }),
    quiz('fields-quiz', [FIELDS.id], 'try', bi('Поля команды', 'The fields of an instruction')),
    text(
      'encode-intro',
      `Теперь соберите три команды сами: ${ENCODE_LINES.map((l) => l.replace(/\s+/g, ' ')).join(', ')}. Коды операций возьмите из модели выше: у addi код 0010011 и funct3 = 000, у add код 0110011, funct3 = 000 и funct7 = 0000000, у sw код 0100011 и funct3 = 010. Номер регистра пишется пятью битами: zero — это x0, sp — x2, a0 — x10, a2 — x12.\n\nНажимайте на биты, чтобы поменять 0 на 1. Под каждым полем видно, что означают его биты сейчас, а под командой видно, как её прочитает процессор. Когда нажмёте «Проверить слова», задание сравнит каждое слово с тем, что собрал из той же строки ассемблер курса, и назовёт первое поле, которое не совпало. Если все три слова верны, они лягут в память машины rvlab как числа, и процессор их выполнит.`,
      `Now build three instructions yourself: ${ENCODE_LINES.map((l) => l.replace(/\s+/g, ' ')).join(', ')}. Take the opcodes from the model above: addi has the opcode 0010011 and funct3 = 000, add has 0110011, funct3 = 000 and funct7 = 0000000, sw has 0100011 and funct3 = 010. A register number is written in five bits: zero is x0, sp is x2, a0 is x10, a2 is x12.\n\nTap the bits to flip 0 and 1. Under each field you see what its bits mean now, and under the instruction how the processor will read it. When you press “Check the words”, the task compares each word with what the course assembler built from the same line and names the first field that does not match. If all three words are right, they go into the rvlab machine’s memory as numbers, and the processor carries them out.`,
      'practice',
      bi('Три команды вручную', 'Three instructions by hand'),
    ),
    { id: 'encode', kind: 'widget', step: 'practice', widget: 'arch.m10.encode', props: { id: 'arch.m10.encode', lines: ENCODE_LINES } },
    text(
      'lui',
      `Непосредственное значение addi занимает двенадцать бит со знаком, поэтому в него помещаются числа от −2048 до 2047. Большую константу, например 0x12345678, собирают из двух команд. Команда lui формата U кладёт свои двадцать бит в старшую часть регистра и обнуляет младшие двенадцать: lui a0, 0x12345 даёт 0x12345000. Затем addi a0, a0, 0x678 прибавляет младшую часть.\n\nЕсть одна тонкость: addi расширяет знак своего числа. Если младшая часть больше 2047, её старший бит равен 1, и addi прибавит отрицательное число. Тогда старшую часть берут на единицу больше: для 0x12345fff пишут lui a0, 0x12346 и addi a0, a0, -1. Ассемблер курса делает это сам, когда вы пишете li a0, 0x12345fff, а в машине видно обе команды.`,
      `The immediate of addi takes twelve signed bits, so it holds numbers from −2048 to 2047. A large constant, for example 0x12345678, is built from two instructions. The format U instruction lui puts its twenty bits into the upper part of a register and clears the lower twelve: lui a0, 0x12345 gives 0x12345000. Then addi a0, a0, 0x678 adds the lower part.\n\nThere is one subtlety: addi extends the sign of its number. If the lower part is above 2047, its top bit is 1, and addi adds a negative number. Then the upper part is taken one higher: for 0x12345fff you write lui a0, 0x12346 and addi a0, a0, -1. The course assembler does this itself when you write li a0, 0x12345fff, and the machine shows both instructions.`,
    ),
    quiz('exit', [PREDICT.id, DECODE.id], 'exit', bi('Проверьте себя', 'Check yourself')),
  ],
};

// ── 10.4 ──

const L4: Lesson = {
  id: 'arch.branches-loops',
  block: 'arch',
  title: bi('Переходы и циклы', 'Branches and loops'),
  summary: bi(
    'Вы разбираете в машине готовый цикл, который складывает элементы массива, пишете с подсказками поиск наибольшего элемента и без подсказок подсчёт единичных битов слова.',
    'You go through a ready loop in the machine that adds up the elements of an array, write a search for the largest element with hints, and count the one bits of a word without hints.',
  ),
  introduces: ['arch.branch-jump'],
  uses: ['arch.pc', 'arch.instruction-format', 'arch.immediate', 'arch.load-store', 'arch.byte-addressed-memory'],
  tier: 'core',
  minutes: 35,
  sources: both(M10.rv32, S.pattersonRiscv, S.harrisRiscv),
  sections: [
    story(bi(
      'У манчестерской Baby 1948 года было всего семь команд, и среди них одна умела пропустить следующую команду, если число в накопителе отрицательное. Из этой единственной проверки и перехода первая программа собрала цикл, который 52 минуты перебирал делители числа.',
      'The Manchester Baby of 1948 had only seven instructions, and one of them could skip the next instruction if the number in the accumulator was negative. From that single test and jump the first program built a loop that went through the divisors of a number for 52 minutes.',
    )),
    text(
      'branches',
      `До сих пор счётчик pc после каждой команды увеличивался на 4, и программа шла сверху вниз. Чтобы повторить кусок программы или выбрать одну из двух дорог, нужны команды, которые записывают в pc другой адрес. Такая команда — [[arch.branch-jump|условный переход]]: beq a0, a1, метка переходит на метку, если a0 = a1, а иначе программа идёт дальше. Рядом с ней стоят bne (не равно), blt и bge (меньше и не меньше для чисел со знаком), bltu и bgeu для чисел без знака. Безусловный переход j метка переходит всегда.\n\nАдрес перехода хранится в команде как смещение от её собственного адреса, в полях формата B, которые вы видели в модели разбора. Из переходов строят цикл: в начале проверка «не пора ли выйти», в конце прыжок назад к проверке. Машина ниже выполняет готовый пример, функцию sum, и останавливается через несколько шагов. Поставьте точку остановки на строку с lw, нажав на её номер, и нажимайте «Запустить»: машина будет останавливаться на каждом новом элементе массива.`,
      `So far pc grew by 4 after each instruction, and the program went from top to bottom. To repeat a piece of the program or choose one of two ways, you need instructions that write another address into pc. Such an instruction is a [[arch.branch-jump|conditional branch]]: beq a0, a1, label goes to the label if a0 = a1, and otherwise the program goes on. Next to it are bne (not equal), blt and bge (less and not less for signed numbers), and bltu and bgeu for unsigned ones. The unconditional jump j label always jumps.\n\nThe target is kept in the instruction as an offset from its own address, in the fields of format B you saw in the decoding model. Loops are built from branches: a test “is it time to leave” at the start, a jump back to the test at the end. The machine below runs a ready example, the function sum, and stops after a few steps. Set a breakpoint on the line with lw by tapping its number, and press “Run”: the machine will stop at every new element of the array.`,
      'hook',
    ),
    program('max', 'max', ['Наибольший элемент массива', 'The largest element of an array']),
    quiz('off-by-one', [OFFBY1.id], 'try', bi('Лишний шаг цикла', 'One step too many')),
    text(
      'popcount-intro',
      `В задании выше цикл шёл по массиву в памяти. Цикл может идти и по битам одного слова: команда andi t1, a0, 1 оставляет только младший бит, а srli a0, a0, 1 сдвигает слово вправо и заполняет освободившийся старший бит нулём. Следующая функция popcount считает, сколько единичных битов в слове. Подсказок здесь нет, но проверка назовёт первый вход, на котором ответ не совпал, и покажет его в памяти машины.`,
      `In the task above the loop went through an array in memory. A loop can also go through the bits of one word: andi t1, a0, 1 keeps only the lowest bit, and srli a0, a0, 1 shifts the word right and fills the vacated top bit with zero. The next function, popcount, counts how many one bits a word has. There are no hints here, but the check names the first input on which the answer did not match and shows it in the machine’s memory.`,
      'practice',
    ),
    program('popcount', 'popcount', ['Единичные биты слова', 'The one bits of a word']),
    quiz('exit', [OFFBY1.id], 'exit', bi('Проверьте себя', 'Check yourself')),
  ],
};

// ── 10.5 ──

const L5: Lesson = {
  id: 'arch.stack-calls',
  block: 'arch',
  title: bi('Стек и вызовы функций', 'The stack and function calls'),
  summary: bi(
    'Вы смотрите, как рекурсивная функция строит кадры в стеке, ломаете её, забыв сохранить адрес возврата, узнаёте соглашение о вызовах RISC-V и пишете рекурсивный факториал.',
    'You watch a recursive function build frames on the stack, break it by forgetting to save the return address, learn the RISC-V calling convention and write a recursive factorial.',
  ),
  introduces: ['arch.stack', 'arch.calling-convention'],
  uses: ['arch.branch-jump', 'arch.gp-register', 'arch.load-store', 'arch.pc'],
  tier: 'core',
  minutes: 40,
  sources: both(M10.psabi, M10.rv32, S.pattersonRiscv),
  sections: [
    story(bi(
      'Каждая программа на телефоне вызывает тысячи функций в секунду, и все они написаны разными людьми на разных языках. Работают они вместе потому, что все компиляторы для RISC-V соблюдают один документ, psABI: он говорит, в каких регистрах лежат аргументы, где ответ и какие регистры функция обязана вернуть нетронутыми.',
      'Every program on a phone calls thousands of functions a second, and they were written by different people in different languages. They work together because every compiler for RISC-V follows one document, the psABI: it says which registers hold the arguments, where the answer goes and which registers a function must return untouched.',
    )),
    text(
      'call',
      `Функция — кусок программы, который можно вызвать из разных мест и который потом возвращается туда, откуда его вызвали. Для этого команда call f делает две вещи: записывает адрес следующей за ней команды в регистр ra и переходит на f. Команда ret в конце функции переходит по адресу из ra. Пока функция никого не вызывает, этого достаточно.\n\nЕсли функция сама вызывает другую функцию, её call затрёт ra новым адресом, и старый адрес возврата пропадёт. Значит, его надо куда-то сохранить, и для этого у программы есть [[arch.stack|стек]], область памяти, которая растёт вниз. Регистр sp указывает на её вершину. Функция в начале отодвигает sp вниз, например на 16 байт, и кладёт в освободившееся место ra и те регистры, которые собирается менять, а перед ret всё восстанавливает и возвращает sp обратно. Этот кусок стека называют кадром функции. Модель ниже показывает кадры рекурсивной функции sumto и уже прошла её; нажмите кнопку «Забыли сохранить ra», на которую укажет метка.`,
      `A function is a piece of a program that can be called from different places and then returns to where it was called from. For this the instruction call f does two things: it writes the address of the instruction after it into register ra and jumps to f. The instruction ret at the end of the function jumps to the address in ra. As long as the function calls no one, this is enough.\n\nIf the function itself calls another function, its call overwrites ra with a new address, and the old return address is gone. So it has to be saved somewhere, and for this the program has a [[arch.stack|stack]], an area of memory that grows down. Register sp points at its top. At the start a function moves sp down, for example by 16 bytes, and puts ra and the registers it is going to change into the freed space, and before ret it restores everything and moves sp back. This piece of the stack is called the function’s frame. The model below shows the frames of the recursive function sumto and has already run it; press the button “Forgot to save ra” the marker points to.`,
      'hook',
    ),
    ex('model', 'arch.m10.stack', {
      howto: bi('Кнопки шагов проводят от вызова к вызову и от возврата к возврату. Ручка «Аргумент n» меняет число, с которого начинается рекурсия, а переключатель «Забыли сохранить ra» убирает из функции две строки, которые сохраняют и восстанавливают ra. Нажмите на код, стек или регистр, чтобы прочитать, что это.', 'The step buttons go from call to call and from return to return. The knob “The argument n” changes the number the recursion starts from, and the switch “Forgot to save ra” removes the two lines that save and restore ra. Tap the code, the stack or a register to read what it is.'),
      caption: bi('Каждый вызов кладёт в стек кадр с адресом возврата и сохранённым s0, а каждый возврат его снимает. Без сохранённого ra внешний вызов возвращается не в _start, а в середину sumto, и модель показывает, на какую строку попал процессор.', 'Every call puts a frame with the return address and the saved s0 on the stack, and every return takes it off. Without the saved ra the outer call returns not to _start but into the middle of sumto, and the model shows the line the processor landed on.'),
    }),
    text(
      'convention',
      `Чтобы функции, которые писали разные люди, не портили друг другу регистры, все компиляторы RISC-V соблюдают одно [[arch.calling-convention|соглашение о вызовах]] из документа psABI. Первые восемь аргументов идут в регистрах a0–a7, ответ возвращается в a0 (и в a1, если он длиннее слова), адрес возврата лежит в ra. Регистры s0–s11 и sp вызываемая функция обязана вернуть такими, какими получила, поэтому, если она их меняет, то сохраняет в своём кадре. Регистры t0–t6 и a0–a7 любая функция может испортить, и вызывающая, если ей нужны их значения после вызова, сохраняет их сама.\n\nСтек растёт в сторону меньших адресов, а sp при входе в функцию выровнен по 16 байтам, поэтому кадры в модели и в заданиях занимают по 16 байт, даже если нужно меньше. Проверка заданий курса соблюдение соглашения проверяет: перед вызовом она кладёт метки в s0–s11, а после него сравнивает их и sp с тем, что было.`,
      `So that functions written by different people do not spoil each other’s registers, every RISC-V compiler follows one [[arch.calling-convention|calling convention]] from the psABI document. The first eight arguments go in registers a0–a7, the answer comes back in a0 (and in a1 if it is longer than a word), and the return address lies in ra. The registers s0–s11 and sp the called function must return as it got them, so if it changes them, it saves them in its frame. The registers t0–t6 and a0–a7 any function may spoil, and a caller that needs their values after the call saves them itself.\n\nThe stack grows towards lower addresses, and sp is aligned to 16 bytes on entry to a function, so the frames in the model and in the tasks take 16 bytes each even when less is needed. The course’s check enforces the convention: before the call it puts marks into s0–s11, and after it compares them and sp with what they were.`,
    ),
    quiz('saved', [SAVED.id], 'try', bi('Чьи это регистры', 'Whose registers these are')),
    program('fact', 'fact', ['Рекурсивный факториал', 'A recursive factorial']),
    quiz('exit', [SAVED.id], 'exit', bi('Проверьте себя', 'Check yourself')),
  ],
};

// ── 10.6 ──

const L6: Lesson = {
  id: 'arch.compiler-output',
  block: 'arch',
  title: bi('Что делает компилятор', 'What the compiler makes'),
  summary: bi(
    'Вы читаете настоящий вывод компилятора clang для функции на C при -O0 и -O2, находите, в какие команды превратились строки исходника, и по байтам из xxd узнаёте, в каком порядке RISC-V хранит слово в памяти.',
    'You read the real output of the clang compiler for a C function at -O0 and -O2, find which instructions the lines of the source became, and learn from the bytes in xxd in which order RISC-V keeps a word in memory.',
  ),
  introduces: ['arch.compiler-output', 'arch.endianness'],
  uses: ['arch.assembly-language', 'arch.machine-code', 'arch.stack', 'arch.calling-convention', 'arch.branch-jump', 'arch.hex', 'arch.translation'],
  tier: 'core',
  minutes: 35,
  sources: both(M10.objdump, M10.colophon, M10.rv32, M10.psabi),
  sections: [
    story(bi(
      'Почти весь машинный код, который выполняют процессоры RISC-V, написал не человек, а компилятор: GCC и LLVM умеют собирать программы для RISC-V, и из них собирают ядро Linux, браузеры и прошивки микроконтроллеров. Чтобы понять, что на самом деле выполняет процессор, инженеры читают то, что сделал компилятор, программой objdump.',
      'Almost all the machine code RISC-V processors run was written not by a person but by a compiler: GCC and LLVM can build programs for RISC-V, and the Linux kernel, browsers and microcontroller firmware are built with them. To see what the processor really runs, engineers read what the compiler made with the program objdump.',
    )),
    text(
      'compile',
      `Функция sum на C складывает n элементов массива. Курс собрал её компилятором clang 18 для RV32I дважды: с ключом -O0, без оптимизаций, и с ключом -O2, с обычными оптимизациями, и добавил маленькую функцию _start, которая вызывает sum для пяти чисел и останавливает машину. Всё, что вы увидите ниже, — настоящий [[arch.compiler-output|вывод компилятора]]: листинги llvm-objdump -d и байты файла из xxd, снятые с этих сборок без правок, а вкладка «Команды сборки» показывает, как их получили.\n\nВ листинге objdump каждая строка — одна команда: слева адрес, затем четыре байта команды в том порядке, в каком они лежат в памяти, затем сама команда на языке ассемблера. Сравните две сборки. При -O0 компилятор держит переменные s и i в стеке и после каждой строки C записывает их туда и читает обратно, поэтому функция длинная. При -O2 переменные хранятся в регистрах, цикл идёт по адресам элементов, а от функции остаётся десять команд.`,
      `The C function sum adds up n elements of an array. The course built it with the clang 18 compiler for RV32I twice: with the flag -O0, without optimizations, and with -O2, with the usual optimizations, and added a small function _start that calls sum on five numbers and stops the machine. Everything you see below is real [[arch.compiler-output|compiler output]]: the listings of llvm-objdump -d and the bytes of the file from xxd, taken from these builds unedited, and the tab “The build commands” shows how they were made.\n\nIn an objdump listing each line is one instruction: on the left the address, then the four bytes of the instruction in the order they lie in memory, then the instruction itself in assembly. Compare the two builds. At -O0 the compiler keeps the variables s and i on the stack and after every line of C writes them there and reads them back, so the function is long. At -O2 the variables stay in registers, the loop walks the addresses of the elements, and the function is ten instructions long.`,
      'hook',
    ),
    quiz('o0', [O0.id], 'try', bi('Две сборки', 'Two builds')),
    text(
      'endian',
      `Посмотрите на команду add a2, a3, a2 в сборке -O2. objdump показывает её байты как 33 86 c6 00, а дизассемблер читает из них слово 0x00c68633. Байты идут в обратном порядке, потому что RISC-V кладёт слово в память, начиная с младшего байта: по меньшему адресу лежит 0x33, по следующему 0x86 и так далее. Это свойство называется [[arch.endianness|порядком байтов]], и базовая архитектура RISC-V выбрала порядок от младшего байта (little-endian), как x86 и большинство процессоров ARM. Машины с обратным порядком (big-endian) кладут первым старший байт, и то же слово лежало бы у них как 00 c6 86 33.\n\nОтветьте ниже на три вопроса по листингам. Проверка сравнивает ваш ответ с тем же листингом llvm-objdump, а не с числом, записанным в уроке. Сборка -O2 открыта и в машине rvlab: её можно пройти по шагам и увидеть, что в a0 остаётся 14, сумма 3 + 1 + 4 + 1 + 5.`,
      `Look at the instruction add a2, a3, a2 in the -O2 build. objdump shows its bytes as 33 86 c6 00, and the disassembler reads the word 0x00c68633 from them. The bytes come in reverse order because RISC-V puts a word into memory starting with the lowest byte: the lower address holds 0x33, the next one 0x86, and so on. This property is called [[arch.endianness|byte order]], and the base RISC-V architecture chose the lowest byte first (little-endian), like x86 and most ARM processors. Machines with the opposite order (big-endian) put the highest byte first, and the same word would lie there as 00 c6 86 33.\n\nAnswer the three questions on the listings below. The check compares your answer with the same llvm-objdump listing, not with a number written in the lesson. The -O2 build is also open in the rvlab machine: you can step through it and see that a0 ends up holding 14, the sum 3 + 1 + 4 + 1 + 5.`,
      'practice',
      bi('Листинги и байты', 'Listings and bytes'),
    ),
    { id: 'objdump', kind: 'widget', step: 'practice', widget: 'arch.m10.objdump', props: { id: 'arch.m10.objdump' } },
    quiz('exit', [ENDIAN.id], 'exit', bi('Проверьте себя', 'Check yourself')),
  ],
};

// ── 10.7 the lab ──

const LAB: Lesson = {
  id: 'arch.m10.lab-strings',
  block: 'arch',
  title: bi('Лабораторная: строки в памяти', 'Lab: strings in memory'),
  summary: bi(
    'Вы разбираете функцию длины строки, которая идёт по памяти байт за байтом до нулевого байта, а потом пишете две свои: перевод строки в заглавные буквы на месте и подсчёт символа.',
    'You go through a string length function that walks memory byte by byte to the zero byte, and then write two of your own: turning a string into capitals in place and counting a character.',
  ),
  introduces: [],
  uses: ['arch.byte-addressed-memory', 'arch.branch-jump', 'arch.load-store', 'arch.calling-convention'],
  tier: 'core',
  minutes: 40,
  sources: both(M10.rv32, M10.psabi, S.pattersonRiscv),
  sections: [
    story(bi(
      'Язык C, на котором написано ядро Linux, хранит строку как байты символов подряд с нулевым байтом в конце, и такой же договор соблюдает программа курса print_str. Каждый символ латиницы занимает один байт, код буквы a равен 97, а код заглавной A на 32 меньше.',
      'The C language, in which the Linux kernel is written, keeps a string as the bytes of its characters in a row with a zero byte at the end, and the course’s print_str follows the same agreement. Each Latin character takes one byte, the code of the letter a is 97, and the code of the capital A is 32 less.',
    )),
    text(
      'bytes',
      `Строка лежит в памяти байт за байтом, поэтому её читают не командой lw, а командой lbu, которая загружает один байт и дополняет его нулями до слова, и записывают командой sb, которая кладёт в память младший байт регистра. Адрес следующего символа на единицу больше, и цикл идёт до нулевого байта, который отмечает конец строки.\n\nЗадание ниже открывается примером, функцией strlen: она считает символы до нулевого байта. Пройдите её по шагам и посмотрите в панели памяти на форму «ASCII», где байты показаны символами. Затем напишите функцию upper, которая переводит строчные латинские буквы в заглавные на месте, в той же памяти.`,
      `A string lies in memory byte by byte, so it is read not with lw but with lbu, which loads one byte and pads it with zeros to a word, and written with sb, which stores the lowest byte of a register. The next character’s address is one higher, and the loop runs to the zero byte that marks the end of the string.\n\nThe task below opens with an example, the function strlen: it counts the characters up to the zero byte. Step through it and switch the memory panel to the form “ASCII”, which shows bytes as characters. Then write the function upper, which turns lower-case Latin letters into capitals in place, in the same memory.`,
      'practice',
    ),
    program('upper', 'upper', ['Строка заглавными буквами', 'The string in capitals']),
    text(
      'count-intro',
      `Вторая функция лаборатории, count, получает адрес строки в a0 и код символа в a1 и возвращает, сколько раз символ встречается в строке. Проверка вызывает её на двадцати строках из символов a, b, c и пробела, среди них есть пустая строка и строка без нужного символа.`,
      `The second function of the lab, count, gets the address of a string in a0 and the code of a character in a1 and returns how many times the character occurs in the string. The check calls it on twenty strings of the characters a, b, c and space, including an empty string and a string without the character.`,
      'practice',
    ),
    program('count', 'count', ['Подсчёт символа', 'Counting a character']),
  ],
};

// ── the module quiz ──

const FINAL: Lesson = {
  id: 'arch.m10.final',
  block: 'arch',
  title: bi('Итоговый тест модуля 10', 'Module 10 quiz'),
  summary: bi(
    'Пять вопросов по модулю: предсказать регистр после трёх команд, прочитать машинное слово, найти пропущенное сохранение ra, сопоставить регистры с их ролями и прочитать байты команды.',
    'Five questions on the module: predict a register after three instructions, read a machine word, find a missing save of ra, match registers with their roles and read the bytes of an instruction.',
  ),
  introduces: [],
  uses: ['arch.instruction-format', 'arch.branch-jump', 'arch.calling-convention', 'arch.endianness'],
  tier: 'core',
  minutes: 15,
  sources: both(M10.rv32, M10.psabi),
  sections: [
    text(
      'intro',
      'Тест проверяет, умеете ли вы читать и предсказывать то, что делает процессор RISC-V: значения регистров, поля команды, кадры стека и байты в памяти. Каждый вопрос построен на новой команде или новой функции, а ответы на них проверены в машине rvlab. После ответа вы увидите, почему верный вариант верен и чем ошибочны остальные.',
      'The quiz checks whether you can read and predict what a RISC-V processor does: register values, the fields of an instruction, stack frames and bytes in memory. Each question is built on a new instruction or a new function, and the answers were checked in the rvlab machine. After you answer you will see why the right option is right and what is wrong with the others.',
      'exit',
    ),
    quiz('final', FINAL_IDS, 'exit', bi('Итоговый тест', 'The module quiz')),
    {
      id: 'exam-link',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене вы напишете одну функцию на языке ассемблера из четырёх возможных, и она пройдёт ту же проверку на двадцати скрытых входах, что в уроках; это задание обязательно. Потом вы прочитаете машинный код, ответите на вопрос о соглашении о вызовах, а последний вопрос выходит за пределы курса: его ответ есть в спецификации RISC-V. Проходной балл 70 из 100.',
        'In the exam you write one assembly function of four possible ones, and it goes through the same check on twenty hidden inputs as in the lessons; this task is required. Then you read machine code and answer a question on the calling convention, and the last question goes beyond the course: its answer is in the RISC-V specification. The pass mark is 70 out of 100.',
      ),
      action: { label: bi('Открыть экзамен', 'Open the exam'), href: '#/exam/arch.exam.m10' },
    },
  ],
};

export const M10_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, L6, LAB, FINAL];
