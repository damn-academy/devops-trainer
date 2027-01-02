// Questions of module 10: the exit questions of the lessons and the module
// quiz (plan §6, module 10): register values after three instructions, a
// machine word to decode into its instruction, an off-by-one loop to find,
// the fields of a format to match with their purpose, and the byte order of
// a word in memory. Every answer that depends on an instruction or a word is
// checked by the module test on the rvlab engine (assembler, disassembler,
// machine), so a question cannot drift from what the processor does.

import { bi } from '../../../core/i18n';
import type { BugfindItem, MatchItem, QuizItem } from '../../../core/types';
import { mcq, options } from '../m02/kit';

// ── lesson 1 ──

export const SELFMOD = mcq(
  'arch.m10.q.selfmod',
  bi('В модели «Машина с хранимой программой» команда sw записала слово из ячейки 44 в ячейку 16, и сложение превратилось в вычитание. Почему процессор выполнил новое слово, а не старое?', 'In the model “The stored-program machine” the instruction sw wrote the word of cell 44 into cell 16, and the addition turned into a subtraction. Why did the processor carry out the new word and not the old one?'),
  options(
    [bi('Процессор читает команду из памяти в тот момент, когда счётчик pc доходит до её ячейки', 'The processor reads an instruction from memory at the moment the counter pc reaches its cell'), bi('Программа не хранится внутри процессора: каждую команду он заново берёт из памяти по адресу из pc, поэтому выполняет то, что лежит в ячейке к этому моменту.', 'The program is not kept inside the processor: it fetches every instruction from memory anew at the address in pc, so it carries out whatever lies in the cell by then.')],
    [bi('Команда sw умеет записывать только команды, а не числа', 'The instruction sw can write only instructions, not numbers'), bi('sw записывает слово, и память не знает, команда это или число. В ячейку 16 ушло то же слово, которое в ячейке 44 показывалось числом.', 'sw writes a word, and memory does not know whether it is an instruction or a number. The same word that showed as a number in cell 44 went into cell 16.')],
    [bi('Процессор заранее прочитал всю программу и заметил изменение', 'The processor read the whole program in advance and noticed the change'), bi('Машина из модели ничего не читает заранее: она берёт по одной команде за раз, и как раз поэтому изменение сработало.', 'The machine of the model reads nothing in advance: it takes one instruction at a time, and that is exactly why the change worked.')],
  ),
  { concepts: ['arch.stored-program', 'arch.pc'], slot: 1 },
);

// ── lesson 2 ──

export const LOADSTORE = mcq(
  'arch.m10.q.load-store',
  bi('Нужно прибавить к числу в памяти по адресу из a0 число из регистра a1 и записать результат обратно. Сколько команд RV32I для этого понадобится?', 'You need to add the number in register a1 to the number in memory at the address in a0 and write the result back. How many RV32I instructions does it take?'),
  options(
    [bi('Три: lw, add и sw', 'Three: lw, add and sw'), bi('В архитектуре загрузки и сохранения add работает только с регистрами, поэтому число сначала загружают командой lw, складывают и записывают командой sw.', 'In a load-store architecture add works only with registers, so the number is first loaded with lw, added and written back with sw.')],
    [bi('Одна: add 0(a0), a1', 'One: add 0(a0), a1'), bi('Такой команды в RV32I нет: операнды add — только регистры, а память читают и пишут отдельные команды.', 'RV32I has no such instruction: the operands of add are registers only, and memory is read and written by separate instructions.')],
    [bi('Две: lw и add', 'Two: lw and add'), bi('После add сумма лежит только в регистре; чтобы она оказалась в памяти, нужна ещё команда sw.', 'After add the sum is only in a register; to get it into memory you need one more instruction, sw.')],
  ),
  { concepts: ['arch.load-store', 'arch.gp-register'], slot: 2 },
);

export const WORDADDR = mcq(
  'arch.m10.q.word-addr',
  bi('Массив слов начинается по адресу 0x80000100. По какому адресу лежит элемент с номером 3, если нумерация начинается с нуля?', 'An array of words starts at address 0x80000100. At which address is the element with index 3, counting from zero?'),
  options(
    [bi('0x8000010c', '0x8000010c'), bi('Каждое слово занимает четыре байта, а адрес есть у каждого байта, поэтому элемент 3 лежит на 3 × 4 = 12 = 0xc байтов дальше начала.', 'Every word takes four bytes, and every byte has an address, so element 3 is 3 × 4 = 12 = 0xc bytes past the start.')],
    [bi('0x80000103', '0x80000103'), bi('Это адрес четвёртого байта, а не четвёртого слова, потому что память RISC-V нумерует байты.', 'That is the address of the fourth byte, not of the fourth word: RISC-V memory numbers bytes.')],
    [bi('0x80000130', '0x80000130'), bi('Смещение равно 12 в десятичной записи, то есть 0xc, а не 0x30.', 'The offset is 12 in decimal, that is 0xc, not 0x30.')],
    [bi('0x80000118', '0x80000118'), bi('Так получилось бы для восьмибайтовых элементов; слово RV32I занимает четыре байта.', 'That would be for eight-byte elements; an RV32I word takes four bytes.')],
  ),
  { concepts: ['arch.byte-addressed-memory'], slot: 0 },
);

// ── lesson 3 ──

/** The program of PREDICT; the module test runs it on rvlab and checks that a2 = −4. */
export const PREDICT_SRC = 'li   a0, 5\naddi a1, a0, -7\nslli a2, a1, 1';

export const PREDICT = mcq(
  'arch.m10.q.predict',
  bi(`Какое число окажется в регистре a2 после этих трёх команд?\n\n\`\`\`\n${PREDICT_SRC}\n\`\`\``, `Which number will register a2 hold after these three instructions?\n\n\`\`\`\n${PREDICT_SRC}\n\`\`\``),
  options(
    [bi('−4', '−4'), bi('a1 = 5 − 7 = −2, потому что непосредственное значение addi со знаком, а сдвиг влево на один разряд удваивает число: −4.', 'a1 = 5 − 7 = −2, because the immediate of addi is signed, and a shift left by one bit doubles the number: −4.')],
    [bi('4', '4'), bi('Знак не пропадает, потому что сдвиг влево удваивает и отрицательное число, и −2 становится −4.', 'The sign does not disappear: a shift left doubles a negative number too, −2 becomes −4.')],
    [bi('24', '24'), bi('Это 5 + 7, удвоенное: но −7 в addi — вычитание, а не сложение.', 'That is 5 + 7, doubled: but −7 in addi is a subtraction, not an addition.')],
    [bi('−1', '−1'), bi('Так было бы при сдвиге вправо; slli сдвигает влево и удваивает.', 'That would be a shift right; slli shifts left and doubles.')],
  ),
  { concepts: ['arch.immediate', 'arch.gp-register'], slot: 3 },
);

/** The word of DECODE; the module test checks it with the disassembler. */
export const DECODE_WORD = 0xfe010113;

export const DECODE = mcq(
  'arch.m10.q.decode',
  bi('Машинное слово 0xfe010113. Младшие семь бит 0010011 — код операций формата I с непосредственным значением, funct3 = 000 — это addi. Какая это команда целиком?', 'The machine word 0xfe010113. The lowest seven bits 0010011 are the opcode of format I instructions with an immediate, and funct3 = 000 is addi. What is the whole instruction?'),
  options(
    [bi('addi sp, sp, -32', 'addi sp, sp, -32'), bi('rd = биты 11–7 = 00010 = x2 = sp, rs1 = биты 19–15 = 00010 = sp, а биты 31–20 = 0xfe0 — это −32 в 12-битной записи со знаком.', 'rd = bits 11–7 = 00010 = x2 = sp, rs1 = bits 19–15 = 00010 = sp, and bits 31–20 = 0xfe0 is −32 as a signed 12-bit number.')],
    [bi('addi sp, sp, 4064', 'addi sp, sp, 4064'), bi('0xfe0 = 4064 без знака, но непосредственное значение addi со знаком: бит 31 равен 1, значит, число отрицательное, −32.', '0xfe0 is 4064 unsigned, but the immediate of addi is signed: bit 31 is 1, so the number is negative, −32.')],
    [bi('addi ra, ra, -32', 'addi ra, ra, -32'), bi('ra — это x1, а в полях rd и rs1 записано 00010, то есть x2, sp.', 'ra is x1, and the fields rd and rs1 hold 00010, that is x2, sp.')],
    [bi('add sp, sp, s0', 'add sp, sp, s0'), bi('add имеет формат R с кодом операции 0110011, а здесь 0010011, формат I.', 'add is format R with the opcode 0110011, while here it is 0010011, format I.')],
  ),
  { concepts: ['arch.instruction-format', 'arch.machine-code', 'arch.immediate'], slot: 0 },
);

export const FIELDS: MatchItem = {
  id: 'arch.m10.q.fields',
  kind: 'match',
  prompt: bi('Сопоставьте поле команды RV32I с тем, для чего оно нужно.', 'Match each field of an RV32I instruction with what it is for.'),
  pairs: [
    { id: 'opcode', left: 'opcode', right: bi('говорит, какой это формат и группа команд', 'says which format and group of instructions this is') },
    { id: 'rd', left: 'rd', right: bi('номер регистра, куда пойдёт результат', 'the number of the register the result goes to') },
    { id: 'rs1', left: 'rs1', right: bi('номер регистра с первым операндом', 'the number of the register with the first operand') },
    { id: 'funct3', left: 'funct3', right: bi('уточняет действие внутри группы: add или sub, lw или lb', 'selects the operation inside the group: add or sub, lw or lb') },
    { id: 'imm', left: 'imm', right: bi('число, записанное прямо в команде', 'a number written right in the instruction') },
  ],
  concepts: ['arch.instruction-format', 'arch.immediate'],
  explain: bi('Номера регистров стоят на одних и тех же местах во всех форматах, поэтому процессор читает их, ещё не зная, какая это команда.', 'The register numbers stand at the same places in every format, so the processor reads them before it knows which instruction it is.'),
};

// ── lesson 4 ──

export const OFFBY1: BugfindItem = {
  id: 'arch.m10.q.off-by-one',
  kind: 'bugfind',
  prompt: bi('Функция должна сложить a1 элементов массива по адресу a0, но прибавляет ещё одно слово, которое лежит сразу за массивом. Нажмите на строку с ошибкой.', 'The function must add up a1 elements of the array at a0, but it also adds one more word that lies right after the array. Tap the line with the mistake.'),
  code: 'sum:\n    li   t0, 0\n    li   t1, 0\nloop:\n    bgt  t1, a1, done\n    slli t2, t1, 2\n    add  t2, a0, t2\n    lw   t3, 0(t2)\n    add  t0, t0, t3\n    addi t1, t1, 1\n    j    loop\ndone:\n    mv   a0, t0\n    ret',
  lang: 'asm',
  bug: [5],
  why: {
    2: bi('Сумма начинается с нуля, это верно.', 'The sum starts at zero, which is right.'),
    3: bi('Номер элемента начинается с нуля, это верно.', 'The index starts at zero, which is right.'),
    5: bi('Здесь ошибка: bgt выходит из цикла, только когда t1 > a1, и при t1 = a1 цикл ещё раз читает слово за концом массива. Нужно bge t1, a1, done.', 'This is the mistake: bgt leaves the loop only when t1 > a1, so at t1 = a1 the loop reads one more word past the end of the array. It must be bge t1, a1, done.'),
    6: bi('Смещение элемента — номер, умноженный на 4, и это умножение делает сдвиг на 2 разряда.', 'The offset of an element is its index times 4, and a shift by 2 bits does exactly that.'),
    8: bi('lw читает слово по вычисленному адресу, это верно.', 'lw reads the word at the computed address, which is right.'),
    10: bi('Номер растёт на один элемент, а не на четыре байта, потому что байты учитывает сдвиг.', 'The index grows by one element, not by four bytes, because the shift accounts for the bytes.'),
  },
  concepts: ['arch.branch-jump'],
};

// ── lesson 5 ──

export const SAVED = mcq(
  'arch.m10.q.saved',
  bi('Функция f использует регистры t0, s1 и a2 и вызывает другую функцию. Какие из них f обязана вернуть вызвавшему такими, какими получила?', 'The function f uses registers t0, s1 and a2 and calls another function. Which of them must f return to its caller as it got them?'),
  options(
    [bi('Только s1', 'Only s1'), bi('По соглашению о вызовах регистры s0–s11 сохраняет вызываемая функция, а t0–t6 и a0–a7 вызывающая не ждёт обратно.', 'By the calling convention the callee saves s0–s11, and the caller does not expect t0–t6 and a0–a7 back.')],
    [bi('t0, s1 и a2', 't0, s1 and a2'), bi('Регистры t и a можно портить: вызывающая функция, если ей нужны их значения, сохраняет их сама.', 'Registers t and a may be spoiled: a caller that needs their values saves them itself.')],
    [bi('Только t0', 'Only t0'), bi('Буква t означает temporary, то есть временный, и такой регистр как раз можно не восстанавливать.', 't stands for temporary: this is the one that need not be restored.')],
    [bi('Ни один', 'None of them'), bi('s1 относится к сохраняемым регистрам: функция, которая его меняет, должна сохранить его в стеке и восстановить перед ret.', 's1 is a saved register: a function that changes it must keep it on the stack and restore it before ret.')],
  ),
  { concepts: ['arch.calling-convention', 'arch.stack'], slot: 2 },
);

// ── lesson 6 ──

export const ENDIAN = mcq(
  'arch.m10.q.endian',
  bi('Команда sw записала слово 0x12345678 по адресу 0x80000200. Какой байт лежит по адресу 0x80000200?', 'The instruction sw wrote the word 0x12345678 to address 0x80000200. Which byte lies at address 0x80000200?'),
  options(
    [bi('0x78', '0x78'), bi('RISC-V кладёт первым младший байт слова, поэтому по младшему адресу лежит 0x78, а 0x12 лежит по адресу 0x80000203.', 'RISC-V puts the lowest byte of the word first, so the lowest address holds 0x78, and 0x12 lies at 0x80000203.')],
    [bi('0x12', '0x12'), bi('Так было бы в памяти со старшим байтом впереди (big-endian); базовая архитектура RISC-V устроена наоборот.', 'That would be in memory with the highest byte first (big-endian); the base RISC-V architecture is the other way round.')],
    [bi('0x56', '0x56'), bi('0x56 — второй байт с младшего конца, он лежит по адресу 0x80000201.', '0x56 is the second byte from the low end; it lies at 0x80000201.')],
  ),
  { concepts: ['arch.endianness'], slot: 1 },
);

export const O0 = mcq(
  'arch.m10.q.o0',
  bi('При -O0 функция sum занимает 33 команды, а при -O2 десять. Откуда при -O0 берутся лишние команды внутри цикла?', 'At -O0 the function sum takes 33 instructions, and at -O2 ten. Where do the extra instructions inside the loop come from at -O0?'),
  options(
    [bi('Компилятор после каждой строки C записывает s и i в стек и читает их обратно', 'After every line of C the compiler writes s and i to the stack and reads them back'), bi('Без оптимизаций каждая переменная хранится в памяти кадра, поэтому каждое её чтение — lw, а каждое изменение — sw. При -O2 s и i хранятся в регистрах a2 и a0.', 'Without optimizations every variable is kept in the frame’s memory, so every read of it is an lw and every change an sw. At -O2 s and i are kept in registers a2 and a0.')],
    [bi('При -O0 компилятор проверяет выход за границы массива', 'At -O0 the compiler checks for going past the end of the array'), bi('Таких проверок в листинге нет: лишние команды — это lw и sw с адресами вида -0x18(s0), то есть обращения к переменным в стеке.', 'The listing has no such checks: the extra instructions are lw and sw with addresses like -0x18(s0), that is accesses to variables on the stack.')],
    [bi('При -O2 компилятор выбросил часть цикла, и функция считает не все элементы', 'At -O2 the compiler dropped part of the loop, and the function does not add all the elements'), bi('Сборка -O2 складывает все пять чисел, и в машине в a0 остаётся 14. Оптимизация убрала обращения к памяти, а не работу.', 'The -O2 build adds all five numbers: in the machine a0 ends up holding 14. The optimization removed memory accesses, not work.')],
  ),
  { concepts: ['arch.compiler-output', 'arch.stack'], slot: 2 },
);

// ── the module quiz ──

export const F_PREDICT_SRC = 'li   a0, -1\nsrli a1, a0, 28\nadd  a2, a1, a0';

export const F_PREDICT = mcq(
  'arch.m10.q.final-predict',
  bi(`Какое число окажется в регистре a2 после этих трёх команд?\n\n\`\`\`\n${F_PREDICT_SRC}\n\`\`\``, `Which number will register a2 hold after these three instructions?\n\n\`\`\`\n${F_PREDICT_SRC}\n\`\`\``),
  options(
    [bi('14', '14'), bi('−1 — это 32 единицы, srli сдвигает вправо с заполнением нулями и оставляет четыре единицы, 15, а 15 + (−1) = 14.', '−1 is 32 ones; srli shifts right filling with zeros and leaves four ones, 15, and 15 + (−1) = 14.')],
    [bi('−2', '−2'), bi('Так было бы при сдвиге srai, который копирует знак, и тогда a1 = −1. srli заполняет освободившиеся разряды нулями.', 'That would be with srai, which copies the sign: then a1 = −1. srli fills the vacated bits with zeros.')],
    [bi('15', '15'), bi('15 лежит в a1; в a2 к нему прибавили a0 = −1.', '15 is in a1; a2 adds a0 = −1 to it.')],
    [bi('27', '27'), bi('Сдвиг на 28 разрядов не вычитает 28: он оставляет старшие 4 бита из 32.', 'A shift by 28 bits does not subtract 28: it keeps the upper 4 bits of 32.')],
  ),
  { concepts: ['arch.gp-register', 'arch.immediate'], slot: 2 },
);

export const F_DECODE_WORD = 0x00b50463;

export const F_DECODE = mcq(
  'arch.m10.q.final-decode',
  bi('Машинное слово 0x00b50463 лежит по адресу 0x80000010. Код операции 1100011 — это формат B, funct3 = 000 — это beq. Какая это команда?', 'The machine word 0x00b50463 lies at address 0x80000010. The opcode 1100011 is format B, and funct3 = 000 is beq. Which instruction is it?'),
  options(
    [bi('beq a0, a1, 0x80000018', 'beq a0, a1, 0x80000018'), bi('rs1 = 01010 = a0, rs2 = 01011 = a1, а кусочки смещения дают 8: бит 3 смещения лежит в бите 10 команды (поле imm[4:1] в битах 11–8). Цель 0x80000010 + 8 = 0x80000018.', 'rs1 = 01010 = a0, rs2 = 01011 = a1, and the pieces of the offset give 8: bit 3 of the offset lies in bit 10 of the instruction (the field imm[4:1] in bits 11–8). The target is 0x80000010 + 8 = 0x80000018.')],
    [bi('beq a0, a1, 0x80000014', 'beq a0, a1, 0x80000014'), bi('Смещение равно 8, а не 4: поле imm[4:1] начинается с бита 1 смещения, поэтому значение поля 0100 надо удвоить.', 'The offset is 8, not 4: the field imm[4:1] starts at bit 1 of the offset, so the field value 0100 has to be doubled.')],
    [bi('beq a1, a0, 0x80000018', 'beq a1, a0, 0x80000018'), bi('Регистры перепутаны: rs1 в битах 19–15 равен a0, а rs2 в битах 24–20 равен a1.', 'The registers are swapped: rs1 in bits 19–15 is a0, and rs2 in bits 24–20 is a1.')],
    [bi('bne a0, a1, 0x80000018', 'bne a0, a1, 0x80000018'), bi('У bne funct3 = 001, а здесь 000.', 'bne has funct3 = 001, and here it is 000.')],
  ),
  { concepts: ['arch.instruction-format', 'arch.branch-jump', 'arch.machine-code'], slot: 1 },
);

export const F_BUG: BugfindItem = {
  id: 'arch.m10.q.final-ra',
  kind: 'bugfind',
  prompt: bi('Функция twice вызывает double и должна вернуться к тому, кто её вызвал, но вместо этого ходит по кругу. Нажмите на строку, после которой не хватает сохранения ra.', 'The function twice calls double and should return to its caller, but instead it goes round in circles. Tap the line after which saving ra is missing.'),
  code: 'twice:\n    addi sp, sp, -16\n    sw   s0, 8(sp)\n    mv   s0, a0\n    call double\n    add  a0, a0, s0\n    lw   s0, 8(sp)\n    addi sp, sp, 16\n    ret',
  lang: 'asm',
  bug: [2, 3],
  action: bi('Нажмите на строку, после которой нужно сохранить ra.', 'Tap the line after which ra must be saved.'),
  why: {
    2: bi('Сюда нужно добавить sw ra, 12(sp): кадр уже выделен, а call на строке 5 затрёт ra адресом строки 6. Без копии в стеке ret вернётся на строку 6, а не к вызвавшему.', 'This is where sw ra, 12(sp) belongs: the frame is already made, and call on line 5 will overwrite ra with the address of line 6. Without a copy on the stack ret returns to line 6 rather than to the caller.'),
    3: bi('Подходит и это место: после sw s0 кадр уже готов, и строка sw ra, 12(sp) здесь успеет сохранить ra до вызова на строке 5.', 'This place works too: after sw s0 the frame is ready, and the line sw ra, 12(sp) here saves ra in time, before the call on line 5.'),
    5: bi('Сам вызов верный, но он записывает в ra новый адрес возврата, поэтому старый нужно сохранить до него.', 'The call itself is right, but it writes a new return address into ra, so the old one must be saved before it.'),
    9: bi('ret переходит по адресу из ra; ошибка в том, что ra к этому моменту испорчен.', 'ret jumps to the address in ra; the trouble is that ra is spoiled by then.'),
  },
  concepts: ['arch.calling-convention', 'arch.stack'],
};

export const F_MATCH: MatchItem = {
  id: 'arch.m10.q.final-regs',
  kind: 'match',
  prompt: bi('Сопоставьте регистры с их ролью в соглашении о вызовах RISC-V.', 'Match the registers with their role in the RISC-V calling convention.'),
  pairs: [
    { id: 'a0', left: 'a0–a1', right: bi('первые аргументы и ответ функции', 'the first arguments and the answer of a function') },
    { id: 'ra', left: 'ra', right: bi('адрес, куда вернуться', 'the address to return to') },
    { id: 'sp', left: 'sp', right: bi('вершина стека', 'the top of the stack') },
    { id: 's', left: 's0–s11', right: bi('вызываемая функция обязана вернуть их без изменений', 'the callee must return them unchanged') },
    { id: 't', left: 't0–t6', right: bi('временные, любая функция может их испортить', 'temporaries any function may spoil') },
  ],
  concepts: ['arch.calling-convention'],
  explain: bi('Так записано в таблице регистров psABI RISC-V: x1 ra — адрес возврата, x2 sp — указатель стека, x10–x17 a0–a7 — аргументы, s0–s11 сохраняет вызываемая функция.', 'This is the register table of the RISC-V psABI: x1 ra is the return address, x2 sp the stack pointer, x10–x17 a0–a7 the arguments, and the callee saves s0–s11.'),
};

export const F_ENDIAN = mcq(
  'arch.m10.q.final-endian',
  bi('xxd показывает в файле программы RISC-V байты 13 05 a0 00 подряд. Это одна команда. Каким словом её прочитает процессор?', 'xxd shows the bytes 13 05 a0 00 in a row in the file of a RISC-V program. This is one instruction. Which word will the processor read?'),
  options(
    [bi('0x00a00513', '0x00a00513'), bi('Первый байт в памяти — младший байт слова, поэтому байты читают с конца: 00 a0 05 13. Это li a0, 10.', 'The first byte in memory is the lowest byte of the word, so the bytes are read from the end: 00 a0 05 13. This is li a0, 10.')],
    [bi('0x1305a000', '0x1305a000'), bi('Так байты прочитала бы машина со старшим байтом впереди; RISC-V кладёт первым младший.', 'That is how a machine with the highest byte first would read them; RISC-V puts the lowest first.')],
    [bi('0x0513a000', '0x0513a000'), bi('Переставлять нужно байты целиком, а не пары байтов.', 'It is whole bytes that are reversed, not pairs of bytes.')],
  ),
  { concepts: ['arch.endianness', 'arch.compiler-output'], slot: 0 },
);

export const FINAL_IDS = [F_PREDICT.id, F_DECODE.id, F_BUG.id, F_MATCH.id, F_ENDIAN.id];

export const M10_QUIZ: QuizItem[] = [SELFMOD, LOADSTORE, WORDADDR, PREDICT, DECODE, FIELDS, OFFBY1, SAVED, ENDIAN, O0, F_PREDICT, F_DECODE, F_BUG, F_MATCH, F_ENDIAN];
