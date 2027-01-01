// The exam of module 11 (plan §6, module 11): add to the processor one
// instruction from a pool that the course subset does not have (lh or lhu;
// critical, checked by co-simulation with the rvlab reference), find and
// repair a fault planted in a processor by the co-simulation report,
// calculate a program's time by the iron law, and, beyond the course, find
// the encoding of auipc in the RISC-V specification.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, QuizItem } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { calc, mcq, options } from '../m02/kit';
import { CPU_PALETTE_LENT, faultyCpu } from './logic-specs';
import { CPU_LIBRARY } from './lessons';

const insnEditor = (id: string, spec: string, task: Bi): LogicEditorProps => ({
  id, spec, task, noDemo: true, carry: 'cpu', palette: CPU_PALETTE_LENT, library: CPU_LIBRARY, phoneTask: 'trace', phoneTrace: { program: spec === 'arch.m11.cpu-lh' ? 'half-lh' : 'half-lhu' },
});

export const LH_EDITOR = insnEditor('arch.m11.x.lh', 'arch.m11.cpu-lh', bi(
  'Добавьте в свой процессор команду lh: загрузку полуслова со знаком. Она записана в формате I с кодом операции 0000011 и funct3 = 001 и берёт из памяти два байта по адресу rs1 + смещение; бит 15 полуслова копируется во все старшие 16 битов. Адрес в тестах всегда чётный, а память данных отдаёт четыре байта, начиная с адреса. Редактор открывает процессор, который вы собрали в модуле; проверка прогоняет программу с lh и все программы модуля рядом с эталоном.',
  'Add the instruction lh to your processor: a signed halfword load. It is in format I with opcode 0000011 and funct3 = 001 and takes two bytes from memory at address rs1 + offset; bit 15 of the halfword is copied into all upper 16 bits. The address in the tests is always even, and the data memory gives out four bytes starting at the address. The editor opens the processor you built in the module; the check runs a program with lh and every program of the module next to the reference.',
));

export const LHU_EDITOR = insnEditor('arch.m11.x.lhu', 'arch.m11.cpu-lhu', bi(
  'Добавьте в свой процессор команду lhu: загрузку полуслова без знака. Она записана в формате I с кодом операции 0000011 и funct3 = 101 и берёт из памяти два байта по адресу rs1 + смещение, а старшие 16 битов заполняет нулями. Адрес в тестах всегда чётный, а память данных отдаёт четыре байта, начиная с адреса. Редактор открывает процессор, который вы собрали в модуле; проверка прогоняет программу с lhu и все программы модуля рядом с эталоном.',
  'Add the instruction lhu to your processor: an unsigned halfword load. It is in format I with opcode 0000011 and funct3 = 101 and takes two bytes from memory at address rs1 + offset, filling the upper 16 bits with zeros. The address in the tests is always even, and the data memory gives out four bytes starting at the address. The editor opens the processor you built in the module; the check runs a program with lhu and every program of the module next to the reference.',
));

export const FAULT_EDITOR: LogicEditorProps = {
  id: 'arch.m11.x.fault',
  spec: 'arch.m11.cpu-fault',
  start: faultyCpu('imm-bit'),
  noDemo: true,
  palette: CPU_PALETTE_LENT,
  library: CPU_LIBRARY,
  phoneTask: 'choice',
  phoneChoice: {
    prompt: bi('Отчёт сверки этого процессора: «Программа «Сложение и вычитание». На 1-м такте команда `addi x1, x0, 5`: ваш процессор записал в x1 значение 0x00000000, а эталон 0x00000005». Где неисправность?', 'The check report of this processor: “Program “Addition and subtraction”. At clock period 1 instruction `addi x1, x0, 5`: your processor wrote 0x00000000 to x1, and the reference 0x00000005”. Where is the fault?'),
    options: [
      { id: 'imm', correct: true, text: bi('Константа не доходит до входа B АЛУ', 'The immediate does not reach input B of the ALU'), why: bi('Да. x0 + 5 должно дать 5, а получился ноль, значит, АЛУ сложило x0 с нулём: вход 1 мультиплексора перед входом B не подключён к генератору констант.', 'Yes. x0 + 5 must give 5, and zero came out, so the ALU added x0 to zero: input 1 of the multiplexer before input B is not connected to the immediate generator.') },
      { id: 'wb', text: bi('Мультиплексор результата выбирает память', 'The result multiplexer chooses memory'), why: bi('Тогда в x1 попало бы слово из памяти по адресу 5, а в тестовой программе там лежит сама программа, а не ноль.', 'Then x1 would get the word from memory at address 5, and in the test program that place holds the program itself, not zero.') },
      { id: 'pc', text: bi('Счётчик команд не прибавляет 4', 'The program counter does not add 4'), why: bi('Отчёт сравнил запись в регистр на первом такте, а адрес следующей команды совпал, иначе отчёт назвал бы адрес.', 'The report compared the register write of the first clock period, and the next address matched, otherwise the report would name the address.') },
    ],
  },
  task: bi(
    'В этот процессор подложена неисправность. Нажмите «Проверить схему», прочитайте отчёт сверки с эталоном, откройте вкладку «Процессор», чтобы пройти программу по командам рядом с эталоном, найдите неисправный провод и почините процессор, не собирая его заново.',
    'A fault is planted in this processor. Press “Check the circuit”, read the report of the check against the reference, open the tab “Processor” to walk the program instruction by instruction next to the reference, find the faulty wire and repair the processor without building it anew.',
  ),
};

const INSNS: { id: string; editor: LogicEditorProps; label: Bi; solution: Bi }[] = [
  {
    id: 'lh', editor: LH_EDITOR,
    label: bi('Процессор с командой lh прошёл все программы сверки.', 'The processor with lh passed every program of the check.'),
    solution: bi('Блок управления для lh не меняется: это та же строка таблицы загрузок, что у lw. Меняется расширение прочитанного слова. Память данных курса отдаёт четыре байта, начиная с адреса команды, поэтому полуслово — это младшие 16 битов dmem_rdata. Мультиплексору загрузки нужен ещё один вход, на котором эти 16 битов, а в старших 16 битах копии бита 15; выбирают его биты funct3 = 001. Сейчас мультиплексор выбирается битами funct3[2] и funct3[1], и код 001 попадает на вход lb, поэтому выбор придётся расширить до трёх битов или добавить бит funct3[0].', 'The control unit does not change for lh: it is the same row of the table as lw. What changes is the extension of the word read. The course’s data memory gives out four bytes starting at the address, so the halfword is the low 16 bits of dmem_rdata. The load multiplexer needs another input with these 16 bits and copies of bit 15 in the upper 16 bits; the funct3 bits 001 choose it. Now the multiplexer is selected by funct3[2] and funct3[1], and code 001 lands on the lb input, so the select has to grow to three bits or take funct3[0] as well.'),
  },
  {
    id: 'lhu', editor: LHU_EDITOR,
    label: bi('Процессор с командой lhu прошёл все программы сверки.', 'The processor with lhu passed every program of the check.'),
    solution: bi('Строка таблицы управления та же, что у lw. Память данных курса отдаёт четыре байта, начиная с адреса, поэтому полуслово — младшие 16 битов dmem_rdata. Мультиплексору загрузки нужен вход с этими 16 битами и нулями в старших 16; его выбирает funct3 = 101. Сейчас код 101 попадает на вход lbu, поэтому выбор придётся расширить битом funct3[0].', 'The row of the control table is the same as lw. The course’s data memory gives out four bytes starting at the address, so the halfword is the low 16 bits of dmem_rdata. The load multiplexer needs an input with these 16 bits and zeros in the upper 16; funct3 = 101 chooses it. Now code 101 lands on the lbu input, so the select has to take funct3[0] as well.'),
  },
];

export const IRON_X: QuizItem = calc('arch.m11.x.iron', bi(
  'Программа сортировки выполняет 3 миллиона команд. Из них 25 % — загрузки lw. Однотактный процессор курса работает с тактом, который задаёт lw: 76 условных единиц, одна единица — 0,1 нс. Сколько миллисекунд займёт программа?',
  'A sorting program executes 3 million instructions, 25% of them lw loads. The course’s single-cycle processor runs with the clock period set by lw: 76 model units, one unit being 0.1 ns. How many milliseconds does the program take?',
), 22.8, {
  rel: 0.01,
  mistakes: [{ answer: 5.7, why: bi('5,7 мс — время одних загрузок. Но у однотактного процессора каждая команда занимает полный такт, а не только lw.', '5.7 ms is the time of the loads alone. But in a single-cycle processor every instruction takes a full clock period, not only lw.') }],
  explain: bi('Такт 76 × 0,1 = 7,6 нс, CPI = 1, поэтому 3·10⁶ × 1 × 7,6 нс = 22,8 мс. Доля загрузок не важна: все команды ждут такт самой медленной.', 'The clock period is 76 × 0.1 = 7.6 ns, CPI = 1, so 3 × 10⁶ × 1 × 7.6 ns = 22.8 ms. The share of loads does not matter: every instruction waits for the clock of the slowest one.'),
  concepts: ['arch.iron-law', 'arch.cpi-idea', 'arch.single-cycle-cpu'],
});

export const AUIPC_X = mcq(
  'arch.m11.x.auipc',
  bi('Этого не было в курсе. Найдите в спецификации RISC-V (том I, глава о базовом наборе RV32I) описание команды auipc и её код операции. Что она делает и почему она нужна позиционно-независимому коду, то есть программе, которую можно загрузить по любому адресу?', 'This was not in the course. Find in the RISC-V specification (volume I, the chapter on the base RV32I set) the description of instruction auipc and its opcode. What does it do, and why does position-independent code, a program that can be loaded at any address, need it?'),
  options(
    [bi('Код операции 0010111, формат U: она прибавляет к адресу самой команды константу со сдвигом на 12 разрядов и кладёт результат в rd, поэтому программа получает адреса своих данных и функций относительно себя', 'Opcode 0010111, format U: it adds a constant shifted by 12 places to the address of the instruction itself and puts the result into rd, so a program gets the addresses of its data and functions relative to itself'), bi('Да. Спецификация пишет, что auipc «forms a 32-bit offset from the U-immediate, filling in the lowest 12 bits with zeros, adds this offset to the address of the AUIPC instruction, then places the result in register rd», а вместе с 12-битной константой jalr или загрузки она достаёт до любого адреса в пределах ±2 ГиБ от PC. Расстояние от команды до её данных не меняется, куда бы программу ни загрузили.', 'Yes. The specification says auipc “forms a 32-bit offset from the U-immediate, filling in the lowest 12 bits with zeros, adds this offset to the address of the AUIPC instruction, then places the result in register rd”, and together with the 12-bit immediate of jalr or a load it reaches any address within ±2 GiB of PC. The distance from the instruction to its data does not change wherever the program is loaded.')],
    [bi('Код операции 0110111: она записывает в старшие 20 битов rd константу, а младшие обнуляет', 'Opcode 0110111: it writes the constant into the upper 20 bits of rd and zeroes the lower ones'), bi('Это lui. Она строит абсолютную константу и от адреса программы не зависит, поэтому для кода, который загружают по разным адресам, не подходит.', 'That is lui. It builds an absolute constant and does not depend on where the program is, so it does not suit code loaded at different addresses.')],
    [bi('Код операции 1101111: она переходит по адресу PC + смещение и сохраняет адрес возврата', 'Opcode 1101111: it jumps to PC + offset and saves the return address'), bi('Это jal. Она тоже считает от PC, но только переходит и достаёт лишь на ±1 МиБ; auipc даёт адрес, которым можно и перейти, и обратиться к данным.', 'That is jal. It also counts from PC, but it only jumps and reaches only ±1 MiB; auipc gives an address that can be used both to jump and to access data.')],
  ),
  { concepts: ['arch.immediate-generator', 'arch.datapath'] },
);

const tasks: ExamTask[] = [
  ...INSNS.map((m): ExamTask => ({
    id: `insn-${m.id}`,
    weight: 45,
    critical: true,
    pool: 'insn',
    kind: 'real',
    real: {
      prompt: m.editor.task!,
      concepts: ['arch.single-cycle-cpu', 'arch.datapath', 'arch.cosimulation'],
      goals: [{ id: m.id, label: m.label, on: m.editor.id, check: { when: `logic.passed has '${m.editor.spec}'` } }],
      solution: m.solution,
    },
  })),
  {
    id: 'fault',
    weight: 25,
    kind: 'real',
    real: {
      prompt: FAULT_EDITOR.task!,
      concepts: ['arch.cosimulation', 'arch.datapath'],
      goals: [{ id: 'fault', label: bi('Починенный процессор прошёл все программы сверки.', 'The repaired processor passed every program of the check.'), on: FAULT_EDITOR.id, check: { when: "logic.passed has 'arch.m11.cpu-fault'" } }],
      solution: bi('Отчёт показывает, что addi x1, x0, 5 записала ноль: АЛУ сложило x0 не с константой. Вход d1 мультиплексора bmux подключён к константе zero, а должен — к выходу imm генератора констант. Переподключите провод, и процессор пройдёт сверку.', 'The report shows that addi x1, x0, 5 wrote zero: the ALU added x0 to something other than the immediate. Input d1 of multiplexer bmux is wired to the constant zero instead of output imm of the immediate generator. Rewire it, and the processor passes the check.'),
    },
  },
  { id: 'iron', weight: 20, kind: 'quiz', item: IRON_X },
  { id: 'auipc', weight: 10, beyond: true, kind: 'quiz', item: AUIPC_X },
];

const explain: ExamExplain[] = [
  {
    id: 'arch.m11.x-explain-single',
    prompt: bi('Объясните, почему у однотактного процессора CPI равно единице, а программа на нём всё равно может идти медленнее, чем на процессоре, который тратит на команду несколько коротких тактов.', 'Explain why a single-cycle processor has CPI equal to one, and yet a program may run slower on it than on a processor that spends several short clock periods per instruction.'),
    keyPoints: [
      bi('Каждая команда целиком проходит тракт данных от одного фронта до следующего, поэтому на команду уходит ровно один такт.', 'Every instruction passes the whole datapath from one edge to the next, so each instruction takes exactly one clock period.'),
      bi('Такт один на все команды и должен покрыть самую медленную, lw, поэтому быстрые команды ждут зря, и время программы — число команд, умноженное на длинный такт.', 'The clock period is the same for all instructions and must cover the slowest one, lw, so fast instructions wait for nothing, and the program time is the number of instructions times a long clock period.'),
    ],
  },
  {
    id: 'arch.m11.x-explain-cosim',
    prompt: bi('Объясните, как совместное моделирование помогает найти неисправность в процессоре.', 'Explain how co-simulation helps find a fault in a processor.'),
    keyPoints: [
      bi('Процессор и эталон выполняют одну программу, и после каждой выполненной команды сравниваются адрес следующей команды, запись в регистр и запись в память.', 'The processor and the reference run the same program, and after every executed instruction the next address, the register write and the memory write are compared.'),
      bi('Первое расхождение называет команду и то, что разошлось; по виду команды видно, какой блок тракта её обслуживал.', 'The first difference names the instruction and what differed; the kind of the instruction shows which block of the datapath served it.'),
    ],
  },
];

export const EXAM_M11: Exam = {
  id: 'arch.exam.m11',
  block: 'arch',
  title: bi('Экзамен модуля 11', 'Module 11 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы расширять и чинить однотактный процессор. Первое задание даёт одну команду из двух, lh или lhu, и её нужно добавить в процессор, который вы собрали в модуле; это задание обязательное, и без него экзамен не засчитывается. Во втором задании вы чините процессор с подложенной неисправностью по отчёту сверки. Третье — расчёт по основному уравнению производительности, а последний вопрос выходит за пределы курса: ответ нужно найти в спецификации RISC-V.',
    'The exam checks whether you can extend and repair a single-cycle processor. The first task gives one instruction out of two, lh or lhu, and you add it to the processor you built in the module; this task is required, and without it the exam does not count. In the second task you repair a processor with a planted fault by the check report. The third is a calculation by the iron law of performance, and the last question goes beyond the course: its answer is in the RISC-V specification.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'riscv.org', 'github.com/riscv'],
  inTab: {
    widget: 'logic.exam',
    props: { editors: { ...Object.fromEntries(INSNS.map((m) => [`insn-${m.id}`, m.editor])), fault: FAULT_EDITOR } },
  },
  tasks,
  explain,
};

export const M11_EXAMS: Exam[] = [EXAM_M11];
export { INSNS };
