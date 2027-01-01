// Questions of module 11: the exit questions of the lessons and the module
// quiz (plan §6, module 11): labelling the control signals on a drawing of
// the datapath, predicting the signals of sw, finding a write-back
// multiplexer wired to the wrong source, and a calculation by the iron law.
// Every question comes after the lesson part where the learner did what it
// asks about.

import { bi } from '../../../core/i18n';
import type { BugfindItem, LabelItem, QuizItem } from '../../../core/types';
import { calc, mcq, options } from '../m02/kit';

// ── lesson 1 ──

export const PC4 = mcq(
  'arch.m11.q.pc4',
  bi('Узел выборки прибавляет к счётчику команд 4, а не 1. Почему?', 'The fetch unit adds 4 to the program counter, not 1. Why?'),
  options(
    [bi('Память адресуется по байтам, а команда RV32I занимает 4 байта', 'Memory is addressed by bytes, and an RV32I instruction takes 4 bytes'), bi('Да: следующая команда начинается через 4 байта, поэтому её адрес PC + 4. В ПЗУ узла выборки слова пронумерованы по порядку, и адрес слова — это PC без двух младших битов.', 'Yes: the next instruction starts 4 bytes later, so its address is PC + 4. In the ROM of the fetch unit the words are numbered in order, and the word number is PC without its two lowest bits.')],
    [bi('Процессор выполняет за такт четыре команды', 'The processor executes four instructions per clock period'), bi('Процессор курса выполняет одну команду за такт, а четвёрка — это размер команды в байтах.', 'The course’s processor executes one instruction per clock period, and the four is the size of an instruction in bytes.')],
    [bi('Так быстрее работает сумматор', 'The adder works faster that way'), bi('Сумматору всё равно, что прибавлять: 1 или 4 проходят через него за одно и то же время.', 'The adder does not care what it adds: 1 or 4 take the same time through it.')],
  ),
  { concepts: ['arch.instruction-memory', 'arch.datapath'], slot: 0 },
);

// ── lesson 2 ──

export const IMM_S = mcq(
  'arch.m11.q.imm-s',
  bi('Команда `sw x5, -12(x6)` записана в формате S. Какое число генератор констант должен выдать на второй вход АЛУ?', 'Instruction `sw x5, -12(x6)` is in format S. Which number must the immediate generator give to the second ALU input?'),
  options(
    [bi('−12, то есть 0xFFFFFFF4: биты 31–25 и 11–7 команды, расширенные знаком', '−12, that is 0xFFFFFFF4: bits 31–25 and 11–7 of the instruction, extended with the sign'), bi('Да. В формате S константа разрезана на две части, потому что на месте rd стоит её младшая часть, а старший бит команды даёт знак для всех 20 верхних битов.', 'Yes. In format S the constant is cut in two, because its low part sits where rd would be, and the top bit of the instruction gives the sign to all 20 upper bits.')],
    [bi('5, номер регистра x5', '5, the number of register x5'), bi('x5 — регистр, слово из которого запишут в память. Его номер стоит в поле rs2 и уходит в регистровый файл, а не в АЛУ.', 'x5 is the register whose word goes to memory. Its number is in field rs2 and goes to the register file, not to the ALU.')],
    [bi('4084, потому что константа без знака', '4084, because the constant is unsigned'), bi('4084 = 0xFF4 — те же 12 бит без расширения знаком. Смещение в RV32I всегда знаковое, иначе нельзя было бы обратиться к адресам ниже базы.', '4084 = 0xFF4 is the same 12 bits without sign extension. An offset in RV32I is always signed, otherwise addresses below the base would be out of reach.')],
  ),
  { concepts: ['arch.immediate-generator'], slot: 0 },
);

// ── lesson 3 ──

export const LW_PATH = mcq(
  'arch.m11.q.lw-path',
  bi('Через какие блоки проходит сигнал команды `lw x8, 16(x0)` от фронта такта до записи в регистр?', 'Which blocks does the signal of instruction `lw x8, 16(x0)` pass from the clock edge to the register write?'),
  options(
    [bi('Память команд, регистровый файл, АЛУ, память данных, мультиплексор результата', 'The instruction memory, the register file, the ALU, the data memory, the result multiplexer'), bi('Да. Адрес нельзя подать в память данных, пока АЛУ его не сложило, а АЛУ ждёт регистр, поэтому все эти блоки стоят один за другим. Это самый длинный путь процессора.', 'Yes. The address cannot go to the data memory until the ALU has added it, and the ALU waits for the register, so all these blocks stand one after another. This is the longest path of the processor.')],
    [bi('Память команд, АЛУ, регистровый файл', 'The instruction memory, the ALU, the register file'), bi('Так идёт add. Команда загрузки между АЛУ и записью ещё обращается к памяти данных.', 'That is the path of add. A load also accesses the data memory between the ALU and the write.')],
    [bi('Память команд и память данных, АЛУ не нужно', 'The instruction memory and the data memory, the ALU is not needed'), bi('Адрес 16(x0) — это сумма x0 и 16, и её считает АЛУ, даже когда регистр равен нулю.', 'Address 16(x0) is the sum of x0 and 16, and the ALU computes it even when the register is zero.')],
  ),
  { concepts: ['arch.data-memory', 'arch.datapath'], slot: 0 },
);

// ── lesson 4 ──

export const BNE_NEXT = mcq(
  'arch.m11.q.bne',
  bi('Команда `bne x5, x6, -8` стоит по адресу 0x20, x5 = 3, x6 = 3. Какой адрес процессор запишет в PC на фронте такта?', 'Instruction `bne x5, x6, -8` is at address 0x20, x5 = 3, x6 = 3. Which address does the processor store into PC on the clock edge?'),
  options(
    [bi('0x24', '0x24'), bi('Да. Регистры равны, АЛУ выдаёт zero = 1, а bne переходит только при неравенстве, поэтому мультиплексор следующего адреса выбирает PC + 4.', 'Yes. The registers are equal, the ALU gives zero = 1, and bne jumps only when they differ, so the next-address multiplexer chooses PC + 4.')],
    [bi('0x18', '0x18'), bi('0x20 − 8 = 0x18 — адрес перехода. Так было бы при x5 ≠ x6.', '0x20 − 8 = 0x18 is the jump target. That would happen if x5 ≠ x6.')],
    [bi('0x1C', '0x1C'), bi('Смещение перехода считается от адреса самой команды перехода, а не от следующей.', 'The branch offset is counted from the address of the branch itself, not from the next instruction.')],
  ),
  { concepts: ['arch.datapath', 'arch.control-signals'], slot: 0 },
);

// ── lesson 5 ──

export const SW_SIGNALS = mcq(
  'arch.m11.q.sw-signals',
  bi('Предскажите управляющие сигналы для команды `sw x5, 16(x0)`. Какой набор выдаст блок управления?', 'Predict the control signals for instruction `sw x5, 16(x0)`. Which set does the control unit give out?'),
  options(
    [bi('запись в регистр 0, формат S, вход B — константа, операция АЛУ — сложение, запись в память 1', 'register write 0, format S, input B the immediate, ALU operation add, memory write 1'), bi('Да. Команда записи складывает базу и смещение в АЛУ, пишет в память и ничего не пишет в регистры, поэтому источник результата для неё безразличен.', 'Yes. A store adds the base and the offset in the ALU, writes memory and writes no register, so the result source does not matter for it.')],
    [bi('запись в регистр 1, формат I, вход B — константа, запись в память 1', 'register write 1, format I, input B the immediate, memory write 1'), bi('sw ничего не пишет в регистры: поле на месте rd занято младшими битами смещения. Если разрешить запись, процессор испортит регистр с номером 16.', 'sw writes no register: the field in the place of rd holds the low bits of the offset. With the write enabled, the processor would spoil the register numbered 16.')],
    [bi('запись в регистр 0, формат S, вход B — rs2, запись в память 1', 'register write 0, format S, input B rs2, memory write 1'), bi('rs2 уходит на вход данных памяти, а на вход B АЛУ должна прийти константа: иначе АЛУ сложит базу со словом, а не со смещением.', 'rs2 goes to the data input of the memory, while input B of the ALU must get the immediate: otherwise the ALU would add the base to the word, not to the offset.')],
  ),
  { concepts: ['arch.control-signals', 'arch.control-unit'], slot: 0 },
);

// ── lesson 6 ──

export const IRON = calc('arch.m11.q.iron', bi(
  'Программа выполняет 2 000 000 команд на однотактном процессоре с тактом 12 нс. Сколько миллисекунд она работает?',
  'A program executes 2,000,000 instructions on a single-cycle processor with a 12 ns clock period. How many milliseconds does it run?',
), 24, {
  hints: [bi('У однотактного процессора CPI = 1, и время равно числу команд, умноженному на CPI и на длительность такта.', 'A single-cycle processor has CPI = 1, and the time is the number of instructions times CPI times the clock period.')],
  mistakes: [{ answer: 24000, why: bi('24 000 — это микросекунды. В миллисекунде тысяча микросекунд.', '24,000 is in microseconds. A millisecond has a thousand microseconds.') }],
  explain: bi('2 000 000 × 1 × 12 нс = 24 000 000 нс = 24 мс.', '2,000,000 × 1 × 12 ns = 24,000,000 ns = 24 ms.'),
  concepts: ['arch.iron-law', 'arch.cpi-idea'],
});

// ── the lab ──

export const LAB_REPORT = mcq(
  'arch.m11.q.lab-report',
  bi('Отчёт сверки говорит: «На 9-м такте команда `slli x3, x1, 4`: ваш процессор записал в x3 значение 0x00000000, а эталон 0x00000010». В x1 была единица. Что проверить первым?', 'The check report says: “At clock period 9 instruction `slli x3, x1, 4`: your processor wrote 0x00000000 to x3, and the reference 0x00000010”. x1 held one. What do you check first?'),
  options(
    [bi('Какой код операции получает АЛУ для slli и приходит ли на вход B константа 4', 'Which operation code the ALU gets for slli and whether input B receives the constant 4'), bi('Да. 1 << 4 = 16 = 0x10, а ноль получается, если АЛУ сдвинуло на ноль разрядов чего-то другого или выполнило другую операцию. Смотрят вход B и код операции.', 'Yes. 1 << 4 = 16 = 0x10, and a zero comes out if the ALU shifted something else or did another operation. Look at input B and the operation code.')],
    [bi('Память данных', 'The data memory'), bi('slli не обращается к памяти: её результат идёт из АЛУ прямо в регистр.', 'slli does not access memory: its result goes from the ALU straight to the register.')],
    [bi('Сумматор адреса перехода', 'The branch-target adder'), bi('Адрес следующей команды совпал, иначе отчёт назвал бы адрес. Расхождение в значении регистра.', 'The next address matched, otherwise the report would name the address. The difference is in the register value.')],
  ),
  { concepts: ['arch.cosimulation'], slot: 0 },
);

// ── the module quiz ──

export const F_LABEL: LabelItem = {
  id: 'arch.m11.f.label',
  kind: 'label',
  prompt: bi('Подпишите управляющие сигналы на схеме тракта данных: перетащите подписи на пустые места у блоков, которыми эти сигналы управляют.', 'Label the control signals on the drawing of the datapath: drag the labels onto the empty places at the blocks these signals control.'),
  diagram: {
    width: 420,
    height: 250,
    slots: [
      { id: 'regwrite', x: 14, y: 20, w: 120, h: 34, answer: 'regwrite', family: 'store' },
      { id: 'bsrc', x: 150, y: 110, w: 120, h: 34, answer: 'bsrc', family: 'cp' },
      { id: 'memwrite', x: 286, y: 20, w: 120, h: 34, answer: 'memwrite', family: 'store' },
      { id: 'result', x: 286, y: 196, w: 120, h: 34, answer: 'result', family: 'neutral' },
      { id: 'immsel', x: 14, y: 196, w: 120, h: 34, answer: 'immsel', family: 'obj' },
    ],
    edges: [{ from: 'regwrite', to: 'bsrc' }, { from: 'immsel', to: 'bsrc' }, { from: 'bsrc', to: 'memwrite' }, { from: 'memwrite', to: 'result' }],
  },
  labels: [
    { id: 'regwrite', text: bi('запись в регистр (у регистрового файла)', 'register write (at the register file)'), why: bi('Разрешает регистровому файлу записать результат в rd на фронте такта.', 'Lets the register file store the result into rd on the clock edge.') },
    { id: 'bsrc', text: bi('вход B АЛУ (у мультиплексора перед АЛУ)', 'ALU input B (at the multiplexer before the ALU)'), why: bi('Выбирает для второго входа АЛУ регистр rs2 или константу.', 'Chooses register rs2 or the immediate for the second ALU input.') },
    { id: 'memwrite', text: bi('запись в память (у памяти данных)', 'memory write (at the data memory)'), why: bi('Разрешает памяти данных записать слово на фронте такта; его включает только команда записи.', 'Lets the data memory store a word on the clock edge; only a store turns it on.') },
    { id: 'result', text: bi('что пишем в rd (у мультиплексора результата)', 'what goes to rd (at the result multiplexer)'), why: bi('Выбирает результат: выход АЛУ, слово из памяти или PC + 4.', 'Chooses the result: the ALU output, the word from memory or PC + 4.') },
    { id: 'immsel', text: bi('формат константы (у генератора констант)', 'immediate format (at the immediate generator)'), why: bi('Говорит генератору констант, в каких битах команды лежит константа.', 'Tells the immediate generator which bits of the instruction hold the constant.') },
  ],
  concepts: ['arch.control-signals', 'arch.datapath'],
};

export const F_SW = mcq(
  'arch.m11.f.sw',
  bi('Блок управления получил код операции 0100011 (sw). Какое значение должен иметь сигнал «запись в регистр» и почему?', 'The control unit got opcode 0100011 (sw). Which value must the signal “register write” have, and why?'),
  options(
    [bi('0: команда записи ничего не записывает в регистры', '0: a store writes no register'), bi('Да. Биты 11–7 команды sw — младшая часть смещения, и если разрешить запись, процессор запишет мусор в регистр с этим номером.', 'Yes. Bits 11–7 of sw are the low part of the offset, and with the write enabled the processor would write garbage into the register with that number.')],
    [bi('1: результат АЛУ нужно сохранить', '1: the ALU result must be kept'), bi('Результат АЛУ у sw — адрес, он уходит в память данных и больше не нужен.', 'The ALU result of sw is an address; it goes to the data memory and is not needed afterwards.')],
    [bi('Любое: сигнал безразличен для sw', 'Anything: the signal does not matter for sw'), bi('Безразличен у sw источник результата, а разрешение записи в регистр обязано быть нулём.', 'For sw the result source does not matter, but the register write enable must be zero.')],
  ),
  { concepts: ['arch.control-signals'], slot: 0 },
);

export const F_BUG: BugfindItem = {
  id: 'arch.m11.f.bug',
  kind: 'bugfind',
  prompt: bi('В этом процессоре команды lw работают, а add и addi записывают в регистр мусор. Найдите строку с ошибкой.', 'In this processor lw works, while add and addi write garbage into the register. Find the line with the mistake.'),
  code: bi(
    'a   = МУЛЬТИПЛЕКСОР(asrc; rs1, PC, 0)\nb   = МУЛЬТИПЛЕКСОР(bsrc; rs2, константа)\ny   = АЛУ(a, b, aluop)\nrd  = МУЛЬТИПЛЕКСОР(result; ПАМЯТЬ[y], ПАМЯТЬ[y], PC + 4)\nрегистры[rd_номер] = rd, если regwrite',
    'a   = MUX(asrc; rs1, PC, 0)\nb   = MUX(bsrc; rs2, immediate)\ny   = ALU(a, b, aluop)\nrd  = MUX(result; MEM[y], MEM[y], PC + 4)\nregs[rd_number] = rd if regwrite',
  ),
  bug: [4],
  why: {
    1: bi('Вход A выбирает между rs1, PC и нулём, так и должно быть.', 'Input A chooses between rs1, PC and zero, as it should.'),
    2: bi('Вход B выбирает регистр или константу; эта строка верна.', 'Input B chooses the register or the immediate; this line is correct.'),
    3: bi('АЛУ получает оба входа и код операции, ошибки нет.', 'The ALU gets both inputs and the operation code; there is no mistake.'),
    4: bi('Здесь ошибка: вход 0 мультиплексора результата должен получать выход АЛУ y, а получает слово из памяти. Поэтому lw работает, а команды АЛУ записывают то, что лежит в памяти по адресу, равному их результату.', 'Here is the mistake: input 0 of the result multiplexer must get the ALU output y, but it gets the word from memory. So lw works, while ALU instructions write whatever memory holds at the address equal to their result.'),
    5: bi('Запись в регистр по сигналу regwrite верна.', 'The register write by signal regwrite is correct.'),
  },
  concepts: ['arch.datapath', 'arch.control-signals'],
};

export const F_IRON = calc('arch.m11.f.iron', bi(
  'Программа выполняет 5 миллионов команд. Однотактный процессор работает с тактом 10 нс. Другой процессор того же семейства делит каждую команду на несколько коротких тактов: он работает с тактом 3 нс и в среднем тратит на команду 4 такта. Во сколько раз однотактный процессор быстрее на этой программе? Ответ дайте числом, например 1,2.',
  'A program executes 5 million instructions. A single-cycle processor runs with a 10 ns clock period. Another processor of the same family splits every instruction into several short clock periods: it runs with a 3 ns clock period and spends 4 clock periods per instruction on average. How many times faster is the single-cycle processor on this program? Give a number, such as 1.2.',
), 1.2, {
  mistakes: [{ answer: 0.3, why: bi('0,3 — отношение тактов, 3 / 10. Но у второго процессора CPI = 4, и его время на команду 12 нс.', '0.3 is the ratio of the clock periods, 3 / 10. But the second processor has CPI = 4, and its time per instruction is 12 ns.') }],
  explain: bi('Однотактный: 5·10⁶ × 1 × 10 нс = 50 мс. Второй процессор: 5·10⁶ × 4 × 3 нс = 60 мс. 60 / 50 = 1,2 раза.', 'Single-cycle: 5 × 10⁶ × 1 × 10 ns = 50 ms. The second processor: 5 × 10⁶ × 4 × 3 ns = 60 ms. 60 / 50 = 1.2 times.'),
  concepts: ['arch.iron-law', 'arch.cpi-idea'],
});

export const F_COSIM = mcq(
  'arch.m11.f.cosim',
  bi('Зачем сверка сравнивает процессор с эталоном после каждой выполненной команды, а не только итоговые регистры в конце программы?', 'Why does the check compare the processor with the reference after every executed instruction, not only the final registers at the end of the program?'),
  options(
    [bi('Первое расхождение показывает, какая команда и какой блок ошиблись', 'The first difference shows which instruction and which block went wrong'), bi('Да. Ошибка в конце программы — след множества команд, а расхождение на конкретном такте указывает на одну команду и блок, который её обслуживает.', 'Yes. An error at the end of a program is the trace of many instructions, while a difference at one clock period points to one instruction and the block that serves it.')],
    [bi('Так сверка работает быстрее', 'The check runs faster that way'), bi('Сравнение после каждой команды стоит дополнительной работы, но её окупает точный адрес ошибки.', 'Comparing after every instruction costs extra work, but the exact place of the error pays for it.')],
    [bi('Эталон не умеет выполнять программу целиком', 'The reference cannot run a whole program'), bi('Эталон rvlab выполняет программы целиком: на нём работает эмулятор модуля 10.', 'The rvlab reference runs whole programs: the emulator of module 10 runs on it.')],
  ),
  { concepts: ['arch.cosimulation'], slot: 0 },
);

export const FINAL_IDS = [F_LABEL.id, F_SW.id, F_BUG.id, F_IRON.id, F_COSIM.id];

export const M11_QUIZ: QuizItem[] = [PC4, IMM_S, LW_PATH, BNE_NEXT, SW_SIGNALS, IRON, LAB_REPORT, F_LABEL, F_SW, F_BUG, F_IRON, F_COSIM];
