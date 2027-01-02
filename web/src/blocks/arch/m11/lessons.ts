// Lessons of module 11 «Однотактный процессор своими руками» (plan §6,
// module 11): the fetch unit, the 32 × 32 register file from the learner's
// register file of module 8, the immediate generator, the ALU instructions,
// loads and stores, branches and jumps, the control unit from a table, the
// clock period set by the slowest instruction and the iron law, the lab in
// which the processor passes every test program, and the module quiz. The
// processor tasks are checked by co-simulation with the rvlab reference
// (logic-specs.ts, engine/logic/cosim-run.ts); the four processor tasks of
// lessons 2–4 grow one circuit (`carry: 'cpu'`). On a phone a processor task
// is to predict control signals, to step the reference processor and predict
// its jumps, or to choose the faulty wire.

import { bi } from '../../../core/i18n';
import type { Lesson, Section } from '../../../core/types';
import type { SignalsTask } from '../../../engine/logic/editor/cpu-views';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { ex, howto, quiz, text } from '../m02/kit';
import { story } from '../shared';
import { CTRL_REF } from './cpu';
import { CTRL_COLUMNS } from './ctrl-text';
import { CPU_PALETTE_LENT, CPU_PALETTE_OWN, CPU_START, FETCH_START, IMMGEN_PHONE_ROWS, ctrlSpec, fetchSpec } from './logic-specs';
import { BNE_NEXT, FINAL_IDS, IMM_S, IRON, LAB_REPORT, LW_PATH, PC4, SW_SIGNALS } from './quiz';
import { both, M11, S } from './sources';

const editor = (id: string, props: LogicEditorProps, title?: [string, string], levels?: Section['levels']): Section => ({
  id, kind: 'widget', step: 'practice', widget: 'logic.editor', props, ...(title ? { title: bi(...title) } : {}), ...(levels ? { levels } : {}),
});

/** The learner's chips a processor task may take from the library. */
export const CPU_LIBRARY = ['ALU32', 'REGFILE32', 'IMMGEN', 'CTRL', 'MUX2', 'MUX4'];

/** A phone task: the control signals of a few instructions, with the reference values of the control table. */
const signals = (rows: [string, number, string][]): SignalsTask => ({
  columns: CTRL_COLUMNS.filter((c) => ['regwrite', 'immsel', 'asrc', 'bsrc', 'memwrite', 'result'].includes(c.id)).map((c) => ({ id: c.id, label: c.label, options: c.options })),
  rows: rows.map(([text, word, kind]) => ({ text, word, want: Object.fromEntries(['regwrite', 'immsel', 'asrc', 'bsrc', 'memwrite', 'result'].map((k) => [k, CTRL_REF[kind][k]])) })),
});

// ── the editors ──

export const FETCH_EDITOR: LogicEditorProps = {
  id: 'arch.m11.fetch',
  demo: 'arch.m11.fetch-demo',
  spec: 'arch.m11.fetch',
  start: FETCH_START,
  palette: fetchSpec.constraints!.palette!,
  library: ['ALU32'],
  phoneTask: 'sequence',
  task: bi(
    'Соберите узел выборки команд. Память команд с программой уже стоит на месте: это ПЗУ на 16 слов, и его адрес — номер слова. Добавьте регистр PC на 32 бита со сбросом, прибавьте к нему 4 своим ALU32 и подайте на адрес ПЗУ биты PC с 2-го по 5-й. На каждом фронте такта PC должен переходить к следующей команде, а при rst = 1 возвращаться к нулю.',
    'Build the instruction fetch unit. The instruction memory with the program is already in place: a ROM of 16 words whose address is the word number. Add a 32-bit PC register with reset, add 4 to it with your ALU32 and feed bits 2 to 5 of PC to the ROM address. On every clock edge PC must move to the next instruction, and at rst = 1 it must return to zero.',
  ),
};

export const RF8X32_EDITOR: LogicEditorProps = {
  id: 'arch.m11.rf8x32',
  demo: 'arch.m11.rf-demo',
  spec: 'arch.m11.rf8x32',
  palette: ['split', 'merge', 'const'],
  library: ['REGFILE8'],
  phoneTask: 'sequence',
  task: bi(
    'Регистровый файл REGFILE8 из модуля 8 хранит восемь регистров по 8 бит. Соберите из четырёх таких файлов регистровый файл RF8x32 на восемь регистров по 32 бита: каждый REGFILE8 хранит один байт всех восьми регистров, адреса и разрешение записи у всех четырёх общие. Разрежьте wd на четыре байта и соберите qa и qb из четырёх байтов обратно.',
    'Register file REGFILE8 of module 8 holds eight 8-bit registers. Build from four of them a register file RF8x32 of eight 32-bit registers: each REGFILE8 holds one byte of all eight registers, and all four share the addresses and the write enable. Cut wd into four bytes and assemble qa and qb back from four bytes.',
  ),
};

export const RF32_EDITOR: LogicEditorProps = {
  id: 'arch.m11.regfile32',
  demo: 'arch.m11.rf32-demo',
  spec: 'arch.m11.regfile32',
  palette: ['split', 'merge', 'const', 'decoder', 'mux', 'and', 'or', 'not', 'nor'],
  library: ['RF8x32', 'DEC2', 'MUX2', 'MUX4'],
  phoneTask: 'sequence',
  task: bi(
    'Соберите регистровый файл процессора: 32 регистра по 32 бита, адреса ra, rb и wa по 5 бит. Возьмите четыре банка RF8x32: младшие 3 бита адреса выбирают регистр внутри банка, старшие 2 — банк. Дешифратор по старшим битам wa разрешает запись только одному банку, а мультиплексоры по старшим битам ra и rb выбирают, чей выход показать. Регистр x0 по правилам RISC-V всегда равен нулю, поэтому запись в него нужно запретить.',
    'Build the processor’s register file: 32 registers of 32 bits, addresses ra, rb and wa of 5 bits. Take four banks of RF8x32: the low 3 bits of an address choose the register inside a bank, the high 2 bits choose the bank. A decoder on the high bits of wa enables the write of one bank only, and multiplexers on the high bits of ra and rb choose whose output to show. By the rules of RISC-V register x0 is always zero: a write to it must be blocked.',
  ),
};

export const IMMGEN_EDITOR: LogicEditorProps = {
  id: 'arch.m11.immgen',
  demo: 'arch.m11.immgen-demo',
  spec: 'arch.m11.immgen',
  palette: ['split', 'merge', 'mux', 'const'],
  library: ['MUX2', 'MUX4'],
  phoneTask: 'table',
  phoneRows: IMMGEN_PHONE_ROWS,
  task: bi(
    'Соберите генератор констант. Вход insn — слово команды, вход sel выбирает формат: 0 — I, 1 — S, 2 — B, 3 — U, 4 — J. Выход imm — константа на 32 бита, расширенная знаком по биту 31 команды. Разрежьте команду на поля, соберите из них пять констант по таблице форматов и выберите одну мультиплексором.',
    'Build the immediate generator. Input insn is the instruction word, input sel chooses the format: 0 is I, 1 S, 2 B, 3 U, 4 J. Output imm is the 32-bit constant extended with the sign from bit 31 of the instruction. Cut the instruction into fields, assemble five constants from them by the format table and choose one with a multiplexer.',
  ),
};

const cpuEditor = (id: string, spec: string, task: [string, string], more: Partial<LogicEditorProps>): LogicEditorProps => ({
  id, spec, start: CPU_START, carry: 'cpu', palette: CPU_PALETTE_LENT, library: CPU_LIBRARY, task: bi(...task), ...more,
});

export const CPU_ALU_EDITOR = cpuEditor('arch.m11.cpu-alu', 'arch.m11.cpu-alu', [
  'Соберите первую версию процессора: счётчик команд с сумматором +4, регистровый файл REGFILE32, генератор констант IMMGEN, ALU32 и схему управления курса CTRL0. Мультиплексор перед входом A выбирает rs1, PC или ноль, мультиплексор перед входом B — rs2 или константу, а мультиплексор результата — выход АЛУ или PC + 4. Процессор показывает наружу адрес команды imem_addr и порт записи регистрового файла rf_we, rf_wa, rf_wd. Проверка запускает программы с командами АЛУ, lui и auipc рядом с эталоном.',
  'Build the first version of the processor: the program counter with the +4 adder, register file REGFILE32, immediate generator IMMGEN, ALU32 and the course’s control circuit CTRL0. The multiplexer before input A chooses rs1, PC or zero, the one before input B rs2 or the immediate, and the result multiplexer the ALU output or PC + 4. The processor shows the instruction address imem_addr and the write port of the register file rf_we, rf_wa, rf_wd to the outside. The check runs programs with ALU instructions, lui and auipc next to the reference.',
], {
  demo: 'arch.m11.cpu-demo',
  phoneTask: 'signals',
  phoneSignals: signals([['add x5, x6, x7', 0x007302b3, 'op'], ['addi x5, x6, -1', 0xfff30293, 'opimm'], ['lui x5, 0x12345', 0x123452b7, 'lui'], ['auipc x5, 1', 0x00001297, 'auipc']]),
});

export const CPU_MEM_EDITOR = cpuEditor('arch.m11.cpu-mem', 'arch.m11.cpu-mem', [
  'Добавьте в процессор память данных. Адрес dmem_addr — выход АЛУ, данные для записи dmem_wdata — второй выход регистрового файла, разрешение записи dmem_we — сигнал memwrite схемы CTRL0, размер dmem_size — младшие два бита funct3. Слово из памяти dmem_rdata приходит на мультиплексор результата; для lb и lbu возьмите младший байт и расширьте его знаком или нулями. Проверка добавляет программы с lw, sw, lb, lbu и sb.',
  'Add the data memory to the processor. The address dmem_addr is the ALU output, the write data dmem_wdata the second output of the register file, the write enable dmem_we signal memwrite of CTRL0, the size dmem_size the low two bits of funct3. The word from memory dmem_rdata comes to the result multiplexer; for lb and lbu take the low byte and extend it with the sign or with zeros. The check adds programs with lw, sw, lb, lbu and sb.',
], {
  phoneTask: 'signals',
  phoneSignals: signals([['lw x5, 4(x6)', 0x00432283, 'load'], ['sw x5, 4(x6)', 0x00532223, 'store'], ['lbu x5, 0(x6)', 0x00034283, 'load']]),
});

export const CPU_BRANCH_EDITOR = cpuEditor('arch.m11.cpu-branch', 'arch.m11.cpu-branch', [
  'Научите процессор переходам. Отдельный ALU32 складывает PC и константу и даёт адрес перехода. Условные переходы сравнивают регистры в основном АЛУ: beq и bne смотрят на выход zero после вычитания, blt, bge, bltu и bgeu — на младший бит результата slt или sltu, а бит 0 funct3 переворачивает условие. jal переходит всегда, jalr переходит на выход АЛУ с обнулённым младшим битом, и обе команды записывают в rd адрес возврата PC + 4.',
  'Teach the processor to branch. A separate ALU32 adds PC and the immediate and gives the branch target. Conditional branches compare the registers in the main ALU: beq and bne look at output zero after a subtraction, blt, bge, bltu and bgeu at the lowest bit of the result of slt or sltu, and bit 0 of funct3 inverts the condition. jal always jumps, jalr jumps to the ALU output with its lowest bit cleared, and both write the return address PC + 4 to rd.',
], {
  phoneTask: 'trace',
  phoneTrace: { program: 'branch' },
});

export const CTRL_HAND_EDITOR: LogicEditorProps = {
  id: 'arch.m11.ctrl-hand',
  demo: 'arch.m11.ctrl-demo',
  spec: 'arch.m11.ctrl',
  palette: ctrlSpec.constraints!.palette!,
  library: ['MUX2', 'MUX4', 'DEC2', 'AND', 'OR', 'NOT', 'XOR'],
  phoneTask: 'table',
  phoneRows: [{ op: 0b0110011, f3: 0, b30: 1 }, { op: 0b0000011, f3: 2, b30: 0 }, { op: 0b0100011, f3: 2, b30: 0 }, { op: 0b1100011, f3: 6, b30: 0 }, { op: 0b1101111, f3: 0, b30: 0 }],
  task: bi(
    'Соберите блок управления сами, без таблицы: из кода операции op, funct3 и бита 30 получите все управляющие сигналы и код операции АЛУ aluop. Проверка перебирает все 2048 сочетаний входов; для кода операции, которого нет в подмножестве курса, и для сигналов, которые команде не нужны, блок должен выдавать нули.',
    'Build the control unit yourself, without the table: from opcode op, funct3 and bit 30 derive every control signal and the ALU operation code aluop. The check tries all 2,048 combinations of inputs; for an opcode outside the course subset, and for the signals an instruction does not need, the unit must give out zeros.',
  ),
};

export const CPU_OWN_EDITOR = cpuEditor('arch.m11.cpu-own', 'arch.m11.cpu-own', [
  'Замените в процессоре блок управления курса CTRL0 своим блоком CTRL, который движок построил по вашей таблице или который вы собрали сами. Блок CTRL0 из палитры этого задания убран. Проверка прогоняет все программы модуля рядом с эталоном, а вкладка «Процессор» показывает обе машины команда за командой.',
  'Replace the course’s control unit CTRL0 in the processor with your own CTRL, which the engine built from your table or which you built yourself. CTRL0 is removed from the palette of this task. The check runs every program of the module next to the reference, and the tab “Processor” shows both machines instruction by instruction.',
], {
  palette: CPU_PALETTE_OWN,
  phoneTask: 'trace',
  phoneTrace: { program: 'jump' },
});

export const CPU_LAB_EDITOR = cpuEditor('arch.m11.cpu-lab', 'arch.m11.cpu-lab', [
  'Процессор должен пройти все тестовые программы модуля: арифметику, логику, сдвиги, сравнения, lui и auipc, загрузки и записи слов и байтов, все шесть условных переходов, jal и jalr, сумму, числа Фибоначчи, сортировку и вызов функции со стеком. Проверка прогоняет их в другом порядке, чем в уроках, и после каждой команды сравнивает ваш процессор с эталоном rvlab.',
  'The processor must pass every test program of the module: arithmetic, logic, shifts, comparisons, lui and auipc, loads and stores of words and bytes, all six conditional branches, jal and jalr, a sum, Fibonacci numbers, a sort and a function call with a stack. The check runs them in a different order than in the lessons and compares your processor with the rvlab reference after every instruction.',
], {
  palette: CPU_PALETTE_OWN,
  phoneTask: 'choice',
  phoneChoice: {
    prompt: bi('Процессор однокурсника проходит программы с загрузками, но в программе «Сложение и вычитание» отчёт говорит: «На 1-м такте команда `addi x1, x0, 5`: ваш процессор записал в x1 значение 0xB3FFD001, а эталон 0x00000005». Какой провод подключён неверно?', 'A fellow learner’s processor passes the load programs, but in the program “Addition and subtraction” the report says: “At clock period 1 instruction `addi x1, x0, 5`: your processor wrote 0xB3FFD001 to x1, and the reference 0x00000005”. Which wire is connected wrongly?'),
    options: [
      { id: 'wb', correct: true, text: bi('Вход «АЛУ» мультиплексора результата подключён к выходу памяти данных', 'The “ALU” input of the result multiplexer is connected to the data memory output'), why: bi('Да. АЛУ посчитало 5, но в регистр ушло слово, которое память отдала по адресу 5, то есть кусок самой программы. Загрузки работают, потому что для них мультиплексор и должен выбирать память.', 'Yes. The ALU computed 5, but the register got the word the memory gave out at address 5, a piece of the program itself. Loads work, because for them the multiplexer is meant to choose the memory.') },
      { id: 'imm', text: bi('Генератор констант не подключён ко входу B', 'The immediate generator is not connected to input B'), why: bi('Тогда АЛУ сложило бы x0 с нулём и записало 0x00000000, а не случайное на вид слово.', 'Then the ALU would add x0 to zero and write 0x00000000, not a random-looking word.') },
      { id: 'pc', text: bi('Счётчик команд не сбрасывается', 'The program counter is not reset'), why: bi('Отчёт нашёл расхождение в значении регистра, а адрес первой команды совпал с эталоном.', 'The report found a difference in the register value, while the address of the first instruction matched the reference.') },
    ],
  },
});

// ── 11.1 ──

const L1: Lesson = {
  id: 'arch.datapath-fetch',
  block: 'arch',
  title: bi('Выборка команды', 'Fetching an instruction'),
  summary: bi(
    'Вы видите, как процессор курса выполняет программу такт за тактом, собираете из регистров модуля 8 регистровый файл на 32 регистра по 32 бита и узел выборки, который достаёт из памяти команду за командой.',
    'You see how the course’s processor runs a program clock period by clock period, build from the registers of module 8 a register file of 32 registers of 32 bits, and build the fetch unit that takes instruction after instruction from memory.',
  ),
  introduces: ['arch.datapath', 'arch.instruction-memory'],
  uses: ['arch.register-file', 'arch.rom-ram', 'arch.register', 'arch.alu', 'arch.clock', 'arch.pc', 'arch.machine-code', 'arch.instruction-format', 'arch.rv32i'],
  tier: 'core',
  minutes: 40,
  sources: both(M11.ph, M11.hh, M11.rv32),
  sections: [
    story(bi(
      'Два самых известных учебника по устройству компьютера, «Computer Organization and Design» Паттерсона и Хеннесси и «Digital Design and Computer Architecture» Сары и Дэвида Харрисов, в издании для RISC-V строят один и тот же процессор: однотактный, который выполняет каждую команду целиком за один такт. У Паттерсона и Хеннесси это глава 4 «The RISC-V Processor» второго издания 2020 года, у Харрисов — глава 7 «Microarchitecture» издания 2021 года. В этом модуле вы пройдёте их путь, но соберёте процессор из деталей, которые сделали сами: из своего АЛУ, своего регистрового файла и своих мультиплексоров.',
      'The two best-known textbooks on computer organization, “Computer Organization and Design” by Patterson and Hennessy and “Digital Design and Computer Architecture” by Sarah and David Harris, in their RISC-V editions build the same processor: a single-cycle one, which executes each instruction whole in one clock period. In Patterson and Hennessy it is chapter 4 “The RISC-V Processor” of the second edition of 2020, in the Harrises chapter 7 “Microarchitecture” of the 2021 edition. In this module you follow their path, but build the processor from parts you made yourself: your ALU, your register file and your multiplexers.',
    )),
    text(
      'situation',
      'В модуле 10 вы писали программы для RISC-V, и они работали в эмуляторе rvlab. Эмулятор — программа, которая читает команду и делает то, что в ней написано. Теперь вы построите машину, которая делает то же самое проводами и вентилями. Она должна взять из памяти команду, прочитать регистры, посчитать, при необходимости обратиться к памяти и записать результат, и всё это за один такт. Путь, по которому при этом идут данные, называется [[arch.datapath|трактом данных]]. Ниже он уже работает: процессор курса выполняет программу, которая складывает числа от 1 до n.',
      'In module 10 you wrote programs for RISC-V, and they ran in the rvlab emulator. An emulator is a program that reads an instruction and does what it says. Now you build a machine that does the same with wires and gates. It must take an instruction from memory, read registers, compute, access memory if needed and write the result, all within one clock period. The path the data takes on the way is called the [[arch.datapath|datapath]]. Below it is already working: the course’s processor runs a program that adds the numbers from 1 to n.',
      'hook',
    ),
    ex('model', 'arch.m11.datapath', {
      howto: bi('Модель сама проходит программу по тактам. Кнопки шагов возвращают к любому такту, ручка меняет число повторений цикла, а щелчок по блоку открывает его описание. Следите за тем, какие провода горят у разных команд.', 'The model steps through the program by itself. The step buttons take you back to any clock period, the knob changes the number of passes of the loop, and a click on a block opens its description. Watch which wires light up for different instructions.'),
      caption: bi('Каждый такт одна команда проходит весь тракт: счётчик команд даёт адрес, память команд отдаёт слово, поля слова расходятся по блокам, и к следующему фронту результат уже готов.', 'In every clock period one instruction passes the whole datapath: the program counter gives the address, the instruction memory gives out the word, the fields of the word go to their blocks, and by the next edge the result is ready.'),
    }),
    text(
      'fetch',
      'Начинается всё с выборки. Счётчик команд PC — регистр из модуля 8 на 32 бита — хранит адрес текущей команды. Его выход идёт на адрес [[arch.instruction-memory|памяти команд]], и она отдаёт слово команды. Одновременно сумматор прибавляет к PC четвёрку: память адресуется по байтам, а команда RV32I занимает четыре байта, поэтому следующая команда лежит по адресу PC + 4. На фронте такта PC записывает эту сумму, и всё повторяется.\n\nВ процессоре курса для команд отведена своя память, отдельная от той, где лежат данные программы. Так за один такт можно и прочитать команду, и обратиться к данным, и ни одно обращение не ждёт другого.',
      'It all starts with the fetch. The program counter PC, a 32-bit register of module 8, holds the address of the current instruction. Its output goes to the address of the [[arch.instruction-memory|instruction memory]], and the memory gives out the instruction word. At the same time an adder adds four to PC: memory is addressed by bytes, and an RV32I instruction takes four bytes, so the next instruction is at address PC + 4. On the clock edge PC stores this sum, and it all repeats.\n\nIn the course’s processor instructions have a memory of their own, separate from the one that holds the program’s data. This way one clock period can both read the instruction and access data, and neither access waits for the other.',
    ),
    text(
      'fetch-task',
      'Соберите узел выборки в редакторе. Сначала посмотрите, как он работает: PC растёт на четыре, а из ПЗУ выходят слова программы. Потом нажмите «Собрать самому». Для сумматора возьмите свой ALU32 из модуля 7 с кодом операции 0000, то есть сложение.',
      'Build the fetch unit in the editor. First watch it work: PC grows by four, and the words of the program come out of the ROM. Then press “Build it yourself”. For the adder take your ALU32 of module 7 with operation code 0000, that is addition.',
      'practice',
      bi('Узел выборки', 'The fetch unit'),
    ),
    editor('fetch-editor', FETCH_EDITOR),
    quiz('pc4', [PC4.id], 'try', bi('Почему четыре', 'Why four')),
    text(
      'rf',
      'Команда RISC-V называет три регистра из 32, и процессору нужен регистровый файл на 32 регистра по 32 бита с двумя портами чтения и одним портом записи. В модуле 8 вы собрали REGFILE8 на восемь регистров по 8 бит. Из него можно получить большой файл в два шага. Четыре REGFILE8 рядом, с общими адресами, хранят по одному байту восьми регистров и вместе дают восемь регистров по 32 бита. Четыре таких банка дают 32 регистра, и старшие два бита адреса выбирают банк.\n\nУ регистра x0 особая роль: он всегда равен нулю, поэтому команда может записать в него результат, который не нужен, а читать из него удобно как ноль. Регистровый файл должен запретить запись, когда адрес записи равен нулю.',
      'A RISC-V instruction names three registers out of 32, and the processor needs a register file of 32 registers of 32 bits with two read ports and one write port. In module 8 you built REGFILE8 with eight 8-bit registers. A large file can be made from it in two steps. Four REGFILE8 side by side with shared addresses hold one byte each of eight registers and together give eight registers of 32 bits. Four such banks give 32 registers: the high two bits of the address choose the bank.\n\nRegister x0 has a special role: it is always zero, so an instruction can write an unneeded result to it, and it is handy to read it as zero. The register file must block the write when the write address is zero.',
      'practice',
      bi('Регистровый файл 32 × 32', 'The 32 × 32 register file'),
    ),
    editor('rf8x32', RF8X32_EDITOR),
    editor('regfile32', RF32_EDITOR),
    quiz('exit', [PC4.id], 'exit'),
  ],
};

// ── 11.2 ──

const L2: Lesson = {
  id: 'arch.datapath-alu-ops',
  block: 'arch',
  title: bi('Команды АЛУ: регистры и непосредственные значения', 'ALU instructions: registers and immediates'),
  summary: bi(
    'Вы собираете генератор констант для форматов I, S, B, U и J, подключаете к счётчику команд регистровый файл и АЛУ и получаете процессор, который выполняет add, addi, сдвиги, сравнения, lui и auipc.',
    'You build the immediate generator for formats I, S, B, U and J, connect the register file and the ALU to the program counter, and get a processor that executes add, addi, shifts, comparisons, lui and auipc.',
  ),
  introduces: ['arch.immediate-generator', 'arch.cosimulation'],
  uses: ['arch.datapath', 'arch.instruction-memory', 'arch.alu', 'arch.register-file', 'arch.mux', 'arch.instruction-format', 'arch.immediate', 'arch.gp-register'],
  tier: 'core',
  minutes: 45,
  sources: both(M11.rv32, M11.ph, M11.hh),
  sections: [
    text(
      'why',
      'Команда `addi x5, x6, -1` несёт число −1 внутри себя: 12 битов в самом верху слова. Команда `sw x5, -12(x6)` тоже несёт смещение, но его биты разрезаны на две части, потому что на месте rd у записи лежат младшие биты смещения. Форматы RISC-V устроены так, чтобы номера регистров всегда стояли на одних и тех же местах, а биты констант приходилось собирать по кусочкам. Собирает их [[arch.immediate-generator|генератор констант]].',
      'Instruction `addi x5, x6, -1` carries the number −1 inside itself: 12 bits at the very top of the word. Instruction `sw x5, -12(x6)` carries an offset too, but its bits are cut in two, because in a store the place of rd holds the low bits of the offset. The RISC-V formats are arranged so that the register numbers always stand in the same places, and the bits of constants have to be collected piece by piece. The [[arch.immediate-generator|immediate generator]] collects them.',
      'hook',
    ),
    text(
      'formats',
      'В формате I константу дают биты 31–20 команды, в формате S её дают биты 31–25 и 11–7. В формате B это смещение перехода: биты 31, 7, 30–25 и 11–8, а младший бит всегда ноль, потому что команды лежат по чётным адресам. В формате U биты 31–12 становятся старшими 20 битами числа, а младшие 12 — нулями. В формате J биты 31, 19–12, 20 и 30–21 дают смещение jal, тоже с нулём в младшем бите. Во всех форматах, кроме U, знак берут из бита 31 команды и копируют во все старшие биты. Спецификация RISC-V держит знак в одном и том же бите нарочно: расширение знаком можно начинать, ещё не зная формата.',
      'In format I the constant is bits 31–20 of the instruction. In format S it is bits 31–25 and 11–7. In format B it is the branch offset: bits 31, 7, 30–25 and 11–8, and the lowest bit is always zero, because instructions sit at even addresses. In format U bits 31–12 become the upper 20 bits of the number, and the lower 12 are zeros. In format J bits 31, 19–12, 20 and 30–21 give the offset of jal, also with zero in the lowest bit. In every format but U the sign is taken from bit 31 of the instruction and copied into all upper bits. The RISC-V specification keeps the sign in the same bit on purpose: sign extension can start before the format is known.',
      'explain',
      bi('Пять форматов константы', 'Five immediate formats'),
    ),
    editor('immgen', IMMGEN_EDITOR, ['Генератор констант', 'The immediate generator']),
    quiz('imm-s', [IMM_S.id], 'try'),
    text(
      'cpu-intro',
      'Теперь соберите из деталей процессор. Схему, которая по команде решает, какие мультиплексоры куда переключить, вы построите в уроке 5, а до тех пор курс даёт свою: CTRL0 уже стоит в файле задания. Процессор собирается в одной схеме на четыре урока: задание этого урока начинает её, а задания следующих уроков открывают то, что вы собрали.\n\nПроверка устроена как [[arch.cosimulation|совместное моделирование]]. Движок подключает ваш процессор к памяти, загружает тестовую программу и выполняет её одновременно на вашем процессоре и на эталоне rvlab. После каждой выполненной команды он сравнивает адрес следующей команды, запись в регистр и запись в память. При первом расхождении вы увидите предложение о том, на каком такте и после какой команды машины разошлись, а вкладка «Процессор» покажет обе машины рядом.',
      'Now build the processor from parts. The circuit that decides from the instruction which multiplexers to switch where you build in lesson 5; until then the course lends its own: CTRL0 is already in the task file. The processor is built in one circuit over four lessons: the task of this lesson starts it, and the tasks of the next lessons open what you built.\n\nThe check works as [[arch.cosimulation|co-simulation]]. The engine connects your processor to memory, loads a test program and runs it at the same time on your processor and on the rvlab reference. After every executed instruction it compares the next address, the register write and the memory write. At the first difference you see a sentence saying at which clock period and after which instruction the machines parted, and the tab “Processor” shows both machines side by side.',
      'practice',
      bi('Процессор выполняет команды АЛУ', 'The processor runs ALU instructions'),
    ),
    editor('cpu-alu', CPU_ALU_EDITOR),
    quiz('exit', [IMM_S.id], 'exit'),
  ],
};

// ── 11.3 ──

const L3: Lesson = {
  id: 'arch.datapath-memory',
  block: 'arch',
  title: bi('Загрузка и запись', 'Loads and stores'),
  summary: bi(
    'Вы подключаете к процессору память данных с адресом из АЛУ, и он начинает выполнять lw, sw, lb, lbu и sb; на модели видно, что загрузка проходит через все блоки тракта подряд.',
    'You connect the data memory to the processor with the address from the ALU, and it starts executing lw, sw, lb, lbu and sb; the model shows that a load passes through every block of the datapath in a row.',
  ),
  introduces: ['arch.data-memory'],
  uses: ['arch.datapath', 'arch.immediate-generator', 'arch.cosimulation', 'arch.rom-ram', 'arch.load-store', 'arch.byte-addressed-memory'],
  tier: 'core',
  minutes: 30,
  sources: both(M11.rv32, M11.ph, M11.hh),
  sections: [
    text(
      'why',
      'Программа суммы из первого урока хранит промежуточную сумму в памяти: команда `sw x5, 16(x0)` записывает её, а `lw x8, 16(x0)` в конце читает обратно. Адрес в обеих командах равен сумме регистра и смещения. Считать эту сумму будет то же АЛУ, которое выполняет add: у команд загрузки и записи оно свободно, потому что больше ничего не вычисляет.',
      'The sum program of the first lesson keeps the running sum in memory: instruction `sw x5, 16(x0)` writes it, and `lw x8, 16(x0)` reads it back at the end. The address in both is a register plus an offset. The same ALU that executes add computes this sum: in loads and stores it is free, because it computes nothing else.',
      'hook',
    ),
    text(
      'dmem',
      'Выход АЛУ становится адресом [[arch.data-memory|памяти данных]]. Команда записи подаёт на вход данных памяти второй регистр rs2 и включает разрешение записи, и память записывает слово на фронте такта. Команда загрузки ничего не пишет в память: слово, которое память отдала по адресу, проходит через мультиплексор результата в регистр rd. Память данных курса отдаёт четыре байта, начиная с адреса, поэтому для lb и lbu процессор берёт младший байт прочитанного слова и расширяет его знаком или нулями, а размер записи sb или sw память узнаёт по младшим битам funct3.',
      'The ALU output becomes the address of the [[arch.data-memory|data memory]]. A store feeds the second register rs2 to the data input of the memory and turns on the write enable, and the memory stores the word on the clock edge. A load writes nothing to memory: the word the memory gives out at the address passes through the result multiplexer to register rd. The course’s data memory gives out four bytes starting at the address, so for lb and lbu the processor takes the low byte of the word read and extends it with the sign or with zeros, and the memory learns the size of a store, sb or sw, from the low bits of funct3.',
    ),
    ex('model', 'arch.m11.datapath', {
      caption: bi('Дойдите до команд sw и lw. У sw серый мультиплексор результата, а у lw заняты все блоки от памяти команд до записи в регистр.', 'Step to the instructions sw and lw. For sw the result multiplexer is grey, while lw uses every block from the instruction memory to the register write.'),
    }),
    editor('cpu-mem', CPU_MEM_EDITOR, ['Память данных в процессоре', 'The data memory in the processor']),
    quiz('lw-path', [LW_PATH.id], 'try', bi('Путь загрузки', 'The path of a load')),
    quiz('exit', [LW_PATH.id], 'exit'),
  ],
};

// ── 11.4 ──

const L4: Lesson = {
  id: 'arch.datapath-branches',
  block: 'arch',
  title: bi('Переходы', 'Branches and jumps'),
  summary: bi(
    'Вы добавляете в процессор сумматор адреса перехода и мультиплексор следующего адреса, и он выполняет шесть условных переходов, jal и jalr: теперь на нём идут циклы и вызовы функций.',
    'You add a branch-target adder and a next-address multiplexer to the processor, and it executes the six conditional branches, jal and jalr: loops and function calls now run on it.',
  ),
  introduces: [],
  uses: ['arch.datapath', 'arch.immediate-generator', 'arch.cosimulation', 'arch.alu', 'arch.branch-jump', 'arch.pc'],
  tier: 'core',
  minutes: 35,
  sources: both(M11.rv32, M11.ph, M11.hh),
  sections: [
    text(
      'why',
      'Пока процессор умеет только идти вперёд: PC растёт на четыре, и цикл суммы из первого урока на нём не работает. Команда `bge x7, x6, loop` должна вернуть PC назад, если x7 ≥ x6, а `jal x1, f` должна перейти к функции и запомнить, куда вернуться.',
      'So far the processor can only go forward: PC grows by four, and the sum loop of the first lesson does not work on it. Instruction `bge x7, x6, loop` must send PC back if x7 ≥ x6, and `jal x1, f` must jump to a function and remember where to return.',
      'hook',
    ),
    text(
      'next-pc',
      'Следующий адрес выбирает мультиплексор из трёх кандидатов: PC + 4, PC плюс смещение из команды и выход АЛУ. Второй кандидат считает отдельный сумматор, потому что основное АЛУ в это время занято сравнением. Условный переход вычитает регистры или выполняет над ними slt либо sltu; beq и bne смотрят на выход zero, остальные четыре — на младший бит результата сравнения, а младший бит funct3 переворачивает условие, превращая beq в bne, а blt в bge. jal переходит всегда, а jalr берёт адрес из АЛУ, где он равен сумме регистра и константы, и обнуляет у него младший бит. Обе команды перехода с возвратом пишут в rd адрес следующей команды PC + 4.',
      'The next address is chosen by a multiplexer from three candidates: PC + 4, PC plus the offset of the instruction, and the ALU output. The second candidate is computed by a separate adder: the main ALU is busy comparing meanwhile. A conditional branch subtracts the registers or does slt or sltu on them; beq and bne look at output zero, the other four at the lowest bit of the comparison result, and the lowest bit of funct3 inverts the condition, turning beq into bne and blt into bge. jal always jumps, while jalr takes the address from the ALU, where it is a register plus a constant, and clears its lowest bit. Both jump-and-link instructions write the address of the next instruction, PC + 4, to rd.',
    ),
    editor('cpu-branch', CPU_BRANCH_EDITOR, ['Переходы в процессоре', 'Branches in the processor']),
    quiz('bne', [BNE_NEXT.id], 'try', bi('Куда пойдёт процессор', 'Where the processor goes')),
    quiz('exit', [BNE_NEXT.id], 'exit'),
  ],
};

// ── 11.5 ──

const L5: Lesson = {
  id: 'arch.control-unit',
  block: 'arch',
  title: bi('Блок управления', 'The control unit'),
  summary: bi(
    'Вы заполняете таблицу управляющих сигналов для девяти видов команд, движок строит по ней блок управления, и вы ставите его в процессор вместо блока курса; на уровне «Опытный» блок собирают из вентилей.',
    'You fill in the table of control signals for nine kinds of instructions, the engine builds a control unit from it, and you put it into the processor in place of the course’s unit; at the level “Experienced” the unit is built from gates.',
  ),
  introduces: ['arch.control-unit', 'arch.control-signals'],
  uses: ['arch.datapath', 'arch.cosimulation', 'arch.immediate-generator', 'arch.data-memory', 'arch.rom-ram', 'arch.instruction-format', 'arch.rv32i'],
  tier: 'core',
  minutes: 45,
  sources: both(M11.rv32, M11.ph, M11.hh),
  sections: [
    text(
      'why',
      'Четыре урока процессор работал с блоком управления курса, и вы видели, как у add горят одни провода, а у sw другие. Решает это [[arch.control-unit|блок управления]]: по коду операции, funct3 и биту 30 он выдаёт [[arch.control-signals|управляющие сигналы]], то есть провода к мультиплексорам и разрешениям записи. Таких сигналов десять, и для каждой команды их значения можно выписать в таблицу.',
      'For four lessons the processor worked with the course’s control unit, and you saw how add lights one set of wires and sw another. The [[arch.control-unit|control unit]] decides it: from the opcode, funct3 and bit 30 it gives out the [[arch.control-signals|control signals]], the wires to the multiplexers and the write enables. There are ten such signals, and their values for every instruction can be written in a table.',
      'hook',
    ),
    text(
      'table',
      'Команды делятся на девять видов по коду операции: lui, auipc, jal, jalr, условные переходы, загрузки, записи, команды АЛУ с константой и команды АЛУ с регистрами. Внутри вида команды различаются только полем funct3, а его блок управления передаёт дальше: в АЛУ, в логику перехода и в память. Поэтому одной строки таблицы на вид хватает. Если сигнал команде не нужен, как источник результата у sw, его значение безразлично, и в таблице такая ячейка серая.\n\nИз заполненной таблицы движок построит блок управления CTRL: ПЗУ на 32 слова, адресом которого служат биты 6–2 кода операции, и за ним дешифратор операции АЛУ. Так строили блоки управления и в настоящих процессорах, когда таблица большая, а логика на вентилях получилась бы запутанной.',
      'Instructions fall into nine kinds by opcode: lui, auipc, jal, jalr, conditional branches, loads, stores, ALU instructions with a constant and ALU instructions with registers. Within a kind instructions differ only by field funct3, and the control unit passes it on: to the ALU, to the branch logic and to the memory. So one row of the table per kind is enough. If an instruction does not need a signal, like the result source of sw, its value does not matter, and such a cell of the table is grey.\n\nFrom the filled table the engine builds the control unit CTRL: a ROM of 32 words addressed by bits 6–2 of the opcode, followed by a decoder of the ALU operation. Control units of real processors were built like this too, where the table was large and gate logic would come out tangled.',
      'practice',
      bi('Таблица управляющих сигналов', 'The table of control signals'),
    ),
    { id: 'ctrl-table', kind: 'widget', step: 'practice', widget: 'arch.m11.ctrl-table', props: { id: 'arch.m11.ctrl-table' }, levels: ['beginner', 'intermediate'] },
    text(
      'hand',
      'На уровне «Опытный» вы собираете блок управления сами. Сначала посмотрите, как работает блок курса, потом постройте свой из вентилей, мультиплексоров и дешифраторов или из ПЗУ, которое заполните сами. Проверка перебирает все сочетания входов.',
      'At the level “Experienced” you build the control unit yourself. First watch the course’s unit work, then build your own from gates, multiplexers and decoders, or from a ROM you fill in yourself. The check tries every combination of inputs.',
      'practice',
      bi('Блок управления своими руками', 'The control unit by hand'),
    ),
    editor('ctrl-hand', CTRL_HAND_EDITOR, undefined, ['experienced']),
    quiz('sw-signals', [SW_SIGNALS.id], 'try', bi('Сигналы команды записи', 'The signals of a store')),
    text(
      'own',
      'Теперь замените в процессоре CTRL0 своим блоком CTRL. Если таблица верна, процессор пройдёт те же программы, что и с блоком курса. Откройте вкладку «Процессор»: там ваш процессор и эталон выполняют выбранную программу рядом, и после каждой команды видно, что сделала каждая машина.',
      'Now replace CTRL0 in the processor with your own CTRL. If the table is right, the processor passes the same programs as with the course’s unit. Open the tab “Processor”: there your processor and the reference run the chosen program side by side, and after every instruction you see what each machine did.',
      'practice',
      bi('Процессор со своим блоком управления', 'The processor with your own control unit'),
    ),
    editor('cpu-own', CPU_OWN_EDITOR),
    quiz('exit', [SW_SIGNALS.id], 'exit'),
  ],
};

// ── 11.6 ──

const L6: Lesson = {
  id: 'arch.cycle-time',
  block: 'arch',
  title: bi('Какая команда задаёт такт', 'Which instruction sets the clock'),
  summary: bi(
    'На модели «Самый длинный путь» движок измеряет время пяти команд в режиме задержек, и вы видите, что длительность такта задаёт загрузка lw; затем вы считаете время программы по основному уравнению производительности.',
    'On the model “The longest path” the engine measures the time of five instructions in delay mode, and you see that the clock period is set by the load lw; then you compute a program’s time by the iron law of performance.',
  ),
  introduces: ['arch.single-cycle-cpu', 'arch.cpi-idea', 'arch.iron-law'],
  uses: ['arch.datapath', 'arch.data-memory', 'arch.critical-path', 'arch.max-frequency', 'arch.propagation-delay', 'arch.load-store'],
  tier: 'core',
  minutes: 30,
  sources: both(M11.ph, M11.hh, S.hennessyQa),
  sections: [
    text(
      'why',
      'Процессор, который вы собрали, — [[arch.single-cycle-cpu|однотактный процессор]]: каждая команда проходит весь тракт от одного фронта такта до следующего. В модуле 8 вы считали предельную частоту схемы: период такта должен покрыть самый длинный путь между регистрами. У процессора путь зависит от команды. Модель ниже измеряет его для пяти команд.',
      'The processor you built is a [[arch.single-cycle-cpu|single-cycle processor]]: every instruction passes the whole datapath from one clock edge to the next. In module 8 you computed the maximum frequency of a circuit: the clock period must cover the longest path between registers. In a processor the path depends on the instruction. The model below measures it for five instructions.',
      'hook',
    ),
    ex('model', 'arch.m11.longest', {
      howto: bi('Модель по очереди показывает пять команд. Ручка меняет задержку памяти данных, и движок заново прогоняет все пять путей; щелчок по полосе или по черте периода открывает объяснение.', 'The model shows the five instructions in turn. The knob changes the delay of the data memory, and the engine runs all five paths again; a click on a bar or on the period line opens an explanation.'),
      caption: bi('Длительность такта однотактного процессора задаёт самая медленная команда, поэтому быстрые команды ждут зря.', 'The clock period of a single-cycle processor is set by the slowest instruction, so fast instructions wait for nothing.'),
    }),
    text(
      'law',
      'Однотактный процессор тратит на каждую команду ровно один такт: среднее число [[arch.cpi-idea|тактов на инструкцию]], CPI, у него равно единице. Время программы складывается из трёх множителей: время = число выполненных команд × CPI × длительность такта. Это [[arch.iron-law|основное уравнение производительности]], которое ещё называют железным законом. Ускорить программу можно, уменьшив любой множитель, но они тянут друг друга: однотактный процессор держит CPI = 1 ценой такта, который задаёт lw. Процессоры модулей 12 и 14, которые делят команду на несколько коротких тактов или выполняют команды конвейером, делают такт короче, а платят за это другими множителями.',
      'A single-cycle processor spends exactly one clock period on every instruction: its average number of [[arch.cpi-idea|cycles per instruction]], CPI, is one. The time of a program is a product of three factors: time = instructions executed × CPI × clock period. This is the [[arch.iron-law|iron law of performance]]. A program can be sped up by reducing any factor, but they pull against each other: a single-cycle processor keeps CPI = 1 at the price of a clock period set by lw. The processors of modules 12 and 14, which split an instruction into several short clock periods or pipeline instructions, make the period shorter and pay with the other factors.',
      'explain',
      bi('Основное уравнение производительности', 'The iron law of performance'),
    ),
    quiz('iron', [IRON.id], 'try', bi('Время программы', 'The time of a program')),
    quiz('exit', [IRON.id], 'exit'),
  ],
};

// ── the lab ──

const LAB: Lesson = {
  id: 'arch.m11.lab-cpu',
  block: 'arch',
  title: bi('Лабораторная: процессор проходит тесты', 'Lab: the processor passes the tests'),
  summary: bi(
    'Ваш процессор со своим блоком управления проходит все тестовые программы модуля: арифметику, память, переходы, числа Фибоначчи, сортировку и вызов функции, и каждая команда сверяется с эталоном.',
    'Your processor with your own control unit passes every test program of the module: arithmetic, memory, branches, Fibonacci numbers, a sort and a function call, with every instruction checked against the reference.',
  ),
  introduces: [],
  uses: ['arch.single-cycle-cpu', 'arch.cosimulation', 'arch.control-unit', 'arch.datapath', 'arch.cpi-idea', 'arch.rv32i', 'arch.assembly-language'],
  tier: 'core',
  minutes: 40,
  sources: both(M11.riscvTests, M11.rv32, M11.ph),
  sections: [
    text(
      'situation',
      'Процессор принимают так же, как настоящие процессоры проверяют разработчики: набором маленьких программ, каждая из которых проверяет свою часть системы команд, и сверкой с эталонной моделью после каждой команды. Программы лабораторной написаны в духе набора rv32ui из репозитория riscv-tests и переписаны под подмножество курса. Засчитывается любой процессор, который проходит все программы, как бы он ни был устроен внутри.',
      'The processor is accepted the way developers test real processors: with a set of small programs, each checking its own part of the instruction set, and with a comparison with a reference model after every instruction. The programs of the lab follow the rv32ui suite of the riscv-tests repository, rewritten for the course subset. Any processor that passes all the programs counts, however it is built inside.',
      'hook',
    ),
    howto('report', 'Если проверка нашла расхождение, прочитайте предложение отчёта: такт, команда, что записал ваш процессор и что эталон. Потом откройте вкладку «Процессор», выберите ту же программу и дойдите до этой команды: там видны поля команды и значения обеих машин.', 'If the check finds a difference, read the sentence of the report: the clock period, the instruction, what your processor wrote and what the reference wrote. Then open the tab “Processor”, choose the same program and step to that instruction: you will see the fields of the instruction and the values of both machines.'),
    editor('cpu-lab', CPU_LAB_EDITOR, ['Процессор проходит все тесты', 'The processor passes every test']),
    quiz('exit', [LAB_REPORT.id], 'exit', bi('Как читать отчёт', 'How to read the report')),
  ],
};

// ── the module quiz ──

const FINAL: Lesson = {
  id: 'arch.m11.final',
  block: 'arch',
  title: bi('Итоговый тест модуля 11', 'Module 11 quiz'),
  summary: bi(
    'Пять вопросов по модулю: подписать управляющие сигналы на схеме, предсказать сигнал команды записи, найти мультиплексор результата на неверном источнике, посчитать время по основному уравнению производительности и объяснить смысл сверки.',
    'Five questions on the module: label the control signals on a drawing, predict a signal of a store, find a result multiplexer on the wrong source, compute a time by the iron law of performance and explain the point of the check.',
  ),
  introduces: [],
  uses: ['arch.control-signals', 'arch.datapath', 'arch.iron-law', 'arch.cpi-idea', 'arch.cosimulation', 'arch.single-cycle-cpu', 'arch.isa', 'arch.architecture-vs-implementation'],
  tier: 'core',
  minutes: 15,
  sources: both(M11.ph, M11.hh),
  sections: [
    text(
      'intro',
      'Тест проверяет, умеете ли вы пользоваться тем, что собрали в модуле: трактом данных, блоком управления, сверкой с эталоном и расчётом времени программы. После ответа вы увидите, почему верен правильный вариант и чем ошибочны остальные.',
      'The quiz checks whether you can use what you built in the module: the datapath, the control unit, the check against the reference and the calculation of a program’s time. After you answer you see why the right option is right.',
      'exit',
    ),
    quiz('final', FINAL_IDS, 'exit', bi('Итоговый тест', 'The module quiz')),
    {
      id: 'exam-link',
      kind: 'callout',
      tone: 'note',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        'На экзамене вы добавите в свой процессор команду, которой нет в подмножестве курса, почините процессор с подложенной неисправностью по отчёту сверки и посчитаете время программы, а последний вопрос выходит за пределы курса: его ответ есть в спецификации RISC-V.',
        'In the exam you add to your processor an instruction outside the course subset, repair a processor with a planted fault by the check report and compute a program’s time, and the last question goes beyond the course: its answer is in the RISC-V specification.',
      ),
      action: { label: bi('Открыть экзамен', 'Open the exam'), href: '#/exam/arch.exam.m11' },
    },
  ],
};

export const M11_LESSONS: Lesson[] = [L1, L2, L3, L4, L5, L6, LAB, FINAL];
