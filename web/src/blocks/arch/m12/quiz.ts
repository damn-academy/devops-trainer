// Questions of module 12: the exit questions of the lessons and the module
// quiz (plan §6, module 12): the order of the microsteps of a load, a bug
// with two dots that clash on the bus, a question on why System/360 used
// microcode, and a prediction of what a microprogram computes. The platform
// item `predict-output` runs shell commands and Python programs only, so
// the prediction by a microprogram is a single-answer item with the
// microprogram in its prompt. Every question comes after the lesson part
// where the learner did what it asks about.

import { bi } from '../../../core/i18n';
import type { BugfindItem, OrderItem, QuizItem } from '../../../core/types';
import { calc, mcq, options } from '../m02/kit';

// ── lesson 1: the multicycle processor ──

export const WHY_STEPS = mcq(
  'arch.m12.q.why-steps',
  bi('Почему «Кроха-8» не может выполнить команду LDA 14 за один такт?', 'Why can Krokha-8 not execute LDA 14 in one clock?'),
  options(
    [bi('Всем передачам нужна одна и та же шина, а за такт по ней проходит один байт', 'All the transfers need the same bus, and one byte passes over it per clock'), bi('Сначала адрес команды идёт из PC в MAR, потом сама команда из памяти в IR, потом адрес 14 из IR в MAR и, наконец, байт из памяти в A. Это четыре передачи по одной шине, и каждой нужен свой такт.', 'First the address of the instruction goes from PC into MAR, then the instruction itself from memory into IR, then the address 14 from IR into MAR and finally the byte from memory into A. These are four transfers over one bus, and each needs its own clock.')],
    [bi('Память слишком медленная', 'The memory is too slow'), bi('В модели память отвечает за один такт. Дело не в скорости памяти, а в том, что все передачи идут по одним проводам.', 'In the model the memory answers within one clock. The point is not the speed of memory but that all transfers use the same wires.')],
    [bi('Аккумулятор записывается только на втором фронте', 'The accumulator is written only on the second edge'), bi('Все регистры «Крохи-8» записывают шину на первом же фронте, когда стоит их сигнал записи.', 'All registers of Krokha-8 store the bus on the very first edge when their write signal is on.')],
  ),
  { concepts: ['arch.multicycle-cpu'], slot: 2 },
);

export const IRON = calc(
  'arch.m12.q.iron',
  bi('Однотактный процессор выполняет каждую команду за один такт длиной 8 нс. Многотактный процессор с той же системой команд работает на такте 2 нс и тратит в среднем 4,5 такта на команду. Сколько микросекунд займёт у многотактного процессора программа из 1000 команд?', 'A single-cycle processor executes every instruction in one clock of 8 ns. A multicycle processor with the same instruction set runs at a clock of 2 ns and spends 4.5 clocks per instruction on average. How many microseconds will a program of 1000 instructions take on the multicycle processor?'),
  9,
  {
    mistakes: [
      { answer: 8, why: bi('8 мкс займёт программа у однотактного процессора: 1000 × 1 × 8 нс. У многотактного такт короче, но тактов на команду больше.', 'The single-cycle processor takes 8 µs: 1000 × 1 × 8 ns. The multicycle one has a shorter clock but more clocks per instruction.') },
      { answer: 2, why: bi('Так было бы, если бы каждая команда занимала один короткий такт. У многотактного процессора команда занимает в среднем 4,5 такта.', 'That would be true if every instruction took one short clock. In the multicycle processor an instruction takes 4.5 clocks on average.') },
    ],
    explain: bi('Время программы равно числу команд, умноженному на такты на команду и на длительность такта: 1000 × 4,5 × 2 нс = 9000 нс = 9 мкс. Однотактному нужно 1000 × 1 × 8 нс = 8 мкс, поэтому здесь он немного быстрее, зато многотактному хватает одной шины и одного АЛУ.', 'The time of a program is the number of instructions times the clocks per instruction times the clock length: 1000 × 4.5 × 2 ns = 9000 ns = 9 µs. The single-cycle one needs 1000 × 1 × 8 ns = 8 µs, so here it is a little faster, but the multicycle one manages with one bus and one ALU.'),
    concepts: ['arch.multicycle-cpu'],
  },
);

// ── lesson 2: the matrix ──

export const ONE_WRITER = mcq(
  'arch.m12.q.one-writer',
  bi('В одной микрокоманде «Крохи-8» стоят точки ОЗУ→, →A и →B. Что произойдёт на фронте такта?', 'One microinstruction of Krokha-8 has the dots RAM→, →A and →B. What happens on the clock edge?'),
  options(
    [bi('И A, и B запишут один и тот же байт из памяти', 'Both A and B store the same byte from memory'), bi('Писать на шину может только один источник, а читать — сколько угодно регистров. Оба регистра видят на шине один байт и записывают его.', 'Only one source may write the bus, but any number of registers may read it. Both registers see the same byte on the bus and store it.')],
    [bi('Движок отметит конфликт на шине', 'The engine reports a bus conflict'), bi('Конфликт бывает, когда на шину пишут двое. Здесь пишет одна память, а двое только читают.', 'A conflict happens when two write the bus. Here only memory writes, and two only read.')],
    [bi('Запишет только A, потому что его столбец левее', 'Only A stores it, because its column is further left'), bi('Порядок столбцов ничего не значит: все сигналы строки действуют в одном такте одновременно.', 'The order of the columns means nothing: all signals of a row act in the same clock at once.')],
  ),
  { concepts: ['arch.microinstruction'], slot: 1 },
);

export const CLASH: BugfindItem = {
  id: 'arch.m12.q.clash',
  kind: 'bugfind',
  prompt: bi('Эта микропрограмма команды ADD должна прибавлять байт из памяти к A, но после неё в A лежит неизвестное значение. Нажмите на строку с ошибкой.', 'This microprogram of ADD should add a byte from memory to A, but after it A holds an unknown value. Tap the line with the mistake.'),
  code: bi(
    'строка 8:  IR→, →MAR\n\nстрока 9:  ОЗУ→, A→, →B\n\nстрока 10: Σ→, →A, →C, КОН',
    'row 8:  IR→, →MAR\n\nrow 9:  RAM→, A→, →B\n\nrow 10: Σ→, →A, →C, END',
  ),
  bug: [2],
  why: {
    1: bi('Адрес операнда из младших битов команды попадает в MAR, это верно.', 'The address of the operand from the low bits of the instruction goes into MAR, which is right.'),
    2: bi('Здесь ошибка: на шину пишут сразу память и аккумулятор. Их байты разные, поэтому движок отмечает конфликт на шине, B записывает неизвестное значение, и сумма в следующей строке тоже неизвестна. Точку A→ надо снять.', 'This is the mistake: memory and the accumulator write the bus at once. Their bytes differ, so the engine reports a bus conflict, B stores an unknown value, and the sum in the next row is unknown too. The A→ dot must be cleared.'),
    3: bi('АЛУ выдаёт A + B на шину, A записывает сумму, флаг C — перенос, а КОН заканчивает команду. Строка верна.', 'The ALU puts A + B on the bus, A stores the sum, flag C the carry, and END finishes the instruction. The line is right.'),
  },
  concepts: ['arch.microinstruction', 'arch.microprogram'],
};

// ── lesson 3: the microsequencer ──

export const JZ_CLOCKS = mcq(
  'arch.m12.q.jz-clocks',
  bi('Сколько тактов вместе с выборкой займёт команда JZ 5, которую вы только что написали, если в A лежит 3?', 'How many clocks, together with the fetch, will the JZ 5 you have just written take if A holds 3?'),
  options(
    [bi('Четыре', 'Four'), bi('Три такта выборки и одна строка с точкой Z?: A не равен нулю, поэтому микропоследователь сразу возвращается к строке 0, и строка с переходом не выполняется.', 'Three clocks of the fetch and one row with the Z? dot: A is not zero, so the microsequencer returns to row 0 at once, and the row with the jump is not executed.')],
    [bi('Пять', 'Five'), bi('Пять тактов займёт JZ, когда в A ноль и переход выполняется.', 'JZ takes five clocks when A holds zero and the jump is taken.')],
    [bi('Три', 'Three'), bi('Три такта уходят на одну выборку, а решение о переходе занимает ещё строку.', 'Three clocks go to the fetch alone, and the decision about the jump takes another row.')],
  ),
  { concepts: ['arch.microsequencer'], slot: 0 },
);

export const VERTICAL = mcq(
  'arch.m12.q.vertical',
  bi('В вертикальном варианте «Крохи-8» шесть столбцов «пишут на шину» заменяют одним полем с номером источника, и одно значение поля значит «никто не пишет». Сколько битов нужно этому полю?', 'In a vertical variant of Krokha-8 the six columns of “write the bus” are replaced by one field with the number of the source, and one value of the field means “nobody writes”. How many bits does this field need?'),
  options(
    [bi('Три', 'Three'), bi('Нужно семь значений: шесть источников и «никто». Три бита дают восемь значений, а два бита только четыре. Заодно поле делает конфликт на шине невозможным: в нём помещается только один номер.', 'Seven values are needed: six sources and “nobody”. Three bits give eight values, while two bits give only four. The field also makes a bus conflict impossible: it holds only one number.')],
    [bi('Шесть', 'Six'), bi('Шесть битов — это горизонтальный формат, по биту на столбец.', 'Six bits is the horizontal format, a bit per column.')],
    [bi('Семь', 'Seven'), bi('Семь — это число значений поля, а битов для них нужно меньше: 2³ = 8 ≥ 7.', 'Seven is the number of values of the field; fewer bits are needed for them: 2³ = 8 ≥ 7.')],
  ),
  { concepts: ['arch.horizontal-vertical-microcode'], slot: 2 },
);

// ── lesson 4: microcode today ──

export const RELOAD = mcq(
  'arch.m12.q.reload',
  bi('Почему Linux загружает обновление микрокода в процессор при каждом запуске, а не один раз навсегда?', 'Why does Linux load the microcode update into the processor at every start rather than once for good?'),
  options(
    [bi('Исправления лежат в памяти процессора, которая очищается при выключении питания', 'The fixes live in processor memory that loses its contents without power'), bi('Intel пишет об этом прямо: состояние микрокода сбрасывается при выключении питания, поэтому обновление надо загружать при каждой загрузке системы. Постоянную память микропрограмм на кристалле обновление не переписывает.', 'Intel says so directly: the microcode state is reset on a power reset, so the update must be loaded at every boot. The update does not rewrite the read-only control store on the chip.')],
    [bi('Каждый раз выходит новая версия', 'A new version comes out every time'), bi('Загружается тот же файл из каталога /lib/firmware, пока его не заменит пакет обновлений.', 'The same file from the /lib/firmware directory is loaded until an update package replaces it.')],
    [bi('Так требует лицензия', 'The licence requires it'), bi('Причина техническая, а не юридическая: без питания исправления пропадают.', 'The reason is technical, not legal: without power the fixes are lost.')],
  ),
  { concepts: ['arch.microcode-update'], slot: 1 },
);

export const S360 = mcq(
  'arch.m12.q.s360',
  bi('Почему инженеры System/360 делали младшие модели с памятью микропрограмм, а не с обычной схемой управления?', 'Why did the engineers of System/360 build the smaller models with a control store rather than with ordinary control circuits?'),
  options(
    [bi('Так дешёвая машина с узким трактом данных могла выполнять ту же систему команд, что и дорогая', 'So that a cheap machine with a narrow data path could execute the same instruction set as an expensive one'), bi('У модели 30 тракт данных шириной 8 битов, у модели 70 — 64 бита, а регистры общего назначения у всех моделей по 32 бита. Поэтому модель 30 обрабатывает 32-битное число по частям, это делает её микропрограмма, а программа видит ту же команду. Самая быстрая модель 70 обходилась обычной схемой.', 'Model 30 has a data path 8 bits wide, model 70 one of 64 bits, and the general registers of every model have 32 bits. So model 30 processes a 32-bit number in parts; its microprogram does this, and the program sees the same instruction. The fastest model 70 made do with ordinary circuits.')],
    [bi('Память микропрограмм быстрее вентилей', 'A control store is faster than gates'), bi('Наоборот: самая быстрая модель 70 была сделана на обычных схемах, а микропрограммы стояли в младших моделях.', 'The opposite: the fastest model 70 was built from ordinary circuits, and the microprograms sat in the smaller models.')],
    [bi('Чтобы программы можно было менять после покупки', 'So that programs could be changed after purchase'), bi('Программы пользователя менять можно было всегда. Микропрограммы решали другую задачу — одну систему команд на машинах разной цены.', 'The user’s programs could always be changed. Microprograms solved another problem: one instruction set on machines of different price.')],
  ),
  { concepts: ['arch.compatibility-family', 'arch.control-store'], slot: 0 },
);

// ── the lab ──

export const SUBI_CLOCKS = mcq(
  'arch.m12.q.subi',
  bi('Таймер из лабораторной отсчитал 5, 4, 3, 2, 1. Почему без команды SUBI программисту пришлось бы держать в памяти ячейку с единицей?', 'The timer of the lab counted 5, 4, 3, 2, 1. Why would a programmer without SUBI have to keep a cell with a one in memory?'),
  options(
    [bi('Команда SUB вычитает только байт из памяти', 'SUB subtracts only a byte from memory'), bi('SUB берёт второй операнд по адресу, поэтому единицу пришлось бы заранее положить в память и потратить на неё ячейку из шестнадцати. SUBI берёт число прямо из команды через IR→.', 'SUB takes its second operand from an address, so the one would have to be put into memory beforehand, spending one cell of sixteen. SUBI takes the number straight from the instruction through IR→.')],
    [bi('АЛУ не умеет вычитать', 'The ALU cannot subtract'), bi('Умеет: сигнал − превращает сложение в A + ¬B + 1.', 'It can: the − signal turns the addition into A + ¬B + 1.')],
    [bi('Регистр B нельзя записать с шины', 'Register B cannot be written from the bus'), bi('Можно: сигнал →B записывает в него любой байт с шины.', 'It can: the →B signal stores any byte from the bus into it.')],
  ),
  { concepts: ['arch.microprogram'], slot: 2 },
);

// ── the module quiz ──

export const LOAD_ORDER: OrderItem = {
  id: 'arch.m12.q.load-order',
  kind: 'order',
  prompt: bi('Расставьте по порядку микрошаги команды LDA 14 на «Крохе-8», начиная с выборки.', 'Put in order the microsteps of LDA 14 on Krokha-8, starting with the fetch.'),
  steps: [
    { id: 'pc', text: bi('PC→ и →MAR: адрес команды идёт в регистр адреса', 'PC→ and →MAR: the address of the instruction goes into the address register') },
    { id: 'ir', text: bi('ОЗУ→, →IR и PC+1: команда идёт в регистр команды', 'RAM→, →IR and PC+1: the instruction goes into the instruction register') },
    { id: 'disp', text: bi('ДШ: выбор первой строки по коду операции', 'DISP: the choice of the first row by the operation code') },
    { id: 'mar', text: bi('IR→ и →MAR: адрес 14 идёт в регистр адреса', 'IR→ and →MAR: the address 14 goes into the address register') },
    { id: 'a', text: bi('ОЗУ→, →A и КОН: байт из ячейки 14 идёт в аккумулятор', 'RAM→, →A and END: the byte from cell 14 goes into the accumulator') },
  ],
  concepts: ['arch.microprogram', 'arch.microsequencer'],
};

export const PREDICT = mcq(
  'arch.m12.q.predict',
  bi('Кто-то записал в свободные строки 52–54 «Крохи-8» микропрограмму команды с кодом D:\n\nстрока 52: IR→, →MAR\n\nстрока 53: ОЗУ→, →B\n\nстрока 54: Σ→, −, →A, КОН\n\nВ A лежит 10, в ячейке 6 лежит 3. Что будет в A после команды D6?', 'Someone has written a microprogram for the instruction with code D into the free rows 52–54 of Krokha-8:\n\nrow 52: IR→, →MAR\n\nrow 53: RAM→, →B\n\nrow 54: Σ→, −, →A, END\n\nA holds 10 and cell 6 holds 3. What will A hold after the instruction D6?'),
  options(
    [bi('7', '7'), bi('Строка 52 кладёт адрес 6 в MAR, строка 53 переносит 3 из памяти в B, строка 54 записывает в A разность 10 − 3. Это вычитание, как SUB, только без точки →C, поэтому флаг C не меняется.', 'Row 52 puts the address 6 into MAR, row 53 moves 3 from memory into B, row 54 stores the difference 10 − 3 into A. This is a subtraction like SUB, only without the →C dot, so flag C does not change.')],
    [bi('13', '13'), bi('13 получилось бы без сигнала −. Он превращает сложение в вычитание.', '13 would come out without the − signal. It turns the addition into a subtraction.')],
    [bi('3', '3'), bi('3 попадает в B, а в A записывается результат АЛУ.', '3 goes into B, and A stores the result of the ALU.')],
  ),
  { concepts: ['arch.microprogram', 'arch.microinstruction'], slot: 1 },
);

export const FINAL_IDS = [LOAD_ORDER.id, CLASH.id, S360.id, PREDICT.id, IRON.id];

export const M12_QUIZ: QuizItem[] = [WHY_STEPS, IRON, ONE_WRITER, CLASH, JZ_CLOCKS, VERTICAL, RELOAD, S360, SUBI_CLOCKS, LOAD_ORDER, PREDICT];
