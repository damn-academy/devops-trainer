// Questions of module 8: the exit questions of the lessons and the module
// quiz (plan §6, module 8): a prediction of a latch's state, a bug where a
// counter was built of latches instead of flip-flops, a calculation of the
// maximum frequency, the order of the steps of one clock of a machine, and
// a question on metastability. Every question comes after the lesson part
// where the learner did what it asks about.

import { bi } from '../../../core/i18n';
import type { BugfindItem, OrderItem, QuizItem } from '../../../core/types';
import { calc, mcq, options } from '../m02/kit';

// ── lesson 1 ──

export const HOLD = mcq(
  'arch.m08.q.hold',
  bi('Защёлка RS хранила 0. На вход S подали короткий импульс, а потом оба входа держат нулями. Что покажет Q через минуту?', 'An SR latch held 0. A short pulse was applied to input S, and then both inputs are kept at 0. What will Q show a minute later?'),
  options(
    [bi('1', '1'), bi('Импульс на S записал единицу, и с тех пор её держит обратная связь: Q = 1 держит выход ¬Q в нуле, а этот ноль держит Q в единице.', 'The pulse on S stored a 1, and since then feedback has held it: Q = 1 keeps output ¬Q at 0, and that 0 keeps Q at 1.')],
    [bi('0', '0'), bi('Ноль был бы, если бы защёлка забывала импульс, но её петля держит записанное значение, пока есть питание.', 'It would be 0 if the latch forgot the pulse, but its loop keeps the stored value while there is power.')],
    [bi('Заранее не сказать', 'It cannot be said in advance'), bi('Случай решает только после одновременного отпускания S и R. Здесь импульс был только на S, и исход однозначен.', 'Chance decides only after S and R are released together. Here the pulse was only on S, and the outcome is certain.')],
  ),
  { concepts: ['arch.sr-latch', 'arch.feedback'], slot: 1 },
);

export const LATCH_E = mcq(
  'arch.m08.q.latch-e',
  bi('Защёлка D хранит 1, вход разрешения e равен 0. Вход d переключили в 0, затем e подняли в 1 и снова опустили в 0, затем d вернули в 1. Что на выходе q?', 'A D latch holds 1, its enable input e is 0. Input d was switched to 0, then e was raised to 1 and lowered to 0 again, then d was returned to 1. What is at output q?'),
  options(
    [bi('0', '0'), bi('Пока e был равен 1, защёлка была прозрачной и взяла d = 0. Когда e опустили, она закрылась и хранит ноль, а позднее изменение d её не касается.', 'While e was 1, the latch was transparent and took d = 0. When e was lowered, it closed and holds the zero, and the later change of d does not reach it.')],
    [bi('1', '1'), bi('Единица была до того, как открыли разрешение. Открытая защёлка взяла d = 0, а последнюю единицу на d она уже не видела.', 'The 1 was there before the enable was opened. The open latch took d = 0, and it no longer saw the last 1 on d.')],
    [bi('То же, что сейчас на d', 'Whatever is on d now'), bi('Так ведёт себя защёлка при e = 1, а сейчас e = 0, и она закрыта.', 'That is how the latch behaves at e = 1, and now e = 0, so it is closed.')],
  ),
  { concepts: ['arch.d-latch'], slot: 0 },
);

// ── lesson 2 ──

export const EDGE = mcq(
  'arch.m08.q.edge',
  bi('Такт поднялся в 1 и держится в единице, и в это время вход D дважды меняется. Чем отличаются выходы защёлки D, у которой разрешение подключено к такту, и триггера D?', 'The clock has risen to 1 and stays at 1, and meanwhile input D changes twice. How do the outputs of a D latch whose enable is wired to the clock and of a D flip-flop differ?'),
  options(
    [bi('Выход защёлки дважды меняется вслед за D, а выход триггера держит то, что было на D в момент фронта', 'The latch’s output changes twice following D, while the flip-flop’s output holds what was on D at the moment of the edge'), bi('Защёлка прозрачна весь высокий уровень такта, а триггер из двух защёлок записывает только на фронте: ведущая защёлка закрыта, пока такт равен 1.', 'The latch is transparent for the whole high level of the clock, while the flip-flop of two latches stores only on the edge: the master latch is closed while the clock is 1.')],
    [bi('Ничем: обе схемы запоминают D, пока такт равен 1', 'Nothing: both circuits remember D while the clock is 1'), bi('Это задание редактора проверяет нарочно: шаг, который меняет D при высоком такте, защёлку не пропускает.', 'The editor task checks exactly this on purpose: the step that changes D while the clock is high does not let a latch pass.')],
    [bi('Выход триггера меняется вслед за D, а защёлка ждёт спада такта', 'The flip-flop’s output follows D, and the latch waits for the clock to fall'), bi('Наоборот: вслед за D идёт открытая защёлка, а триггер ждёт следующего фронта.', 'The other way round: the open latch follows D, and the flip-flop waits for the next edge.')],
  ),
  { concepts: ['arch.d-flip-flop', 'arch.d-latch', 'arch.clock'], slot: 2 },
);

export const SETUP = mcq(
  'arch.m08.q.setup',
  bi('По справочному листу SN74HC74 при 4,5 В время установки равно 20 нс. Данные на входе D меняются за 12 нс до фронта такта. Что можно сказать о записанном бите?', 'By the SN74HC74 data sheet at 4.5 V the setup time is 20 ns. The data at input D changes 12 ns before the clock edge. What can be said about the stored bit?'),
  options(
    [bi('Ничего определённого: требование нарушено, и выход может оказаться любым или задержаться', 'Nothing certain: the requirement is broken, and the output may turn out either way or settle late'), bi('Производитель обещает верную запись, только если данные стоят неподвижно не меньше 20 нс до фронта. Внутри этого окна триггер может записать старое значение, новое или на время застрять между ними.', 'The manufacturer promises a correct store only if the data stays still at least 20 ns before the edge. Inside this window the flip-flop may store the old value, the new one or get stuck between them for a while.')],
    [bi('Запишется новое значение, потому что 12 нс больше времени удержания 0 нс', 'The new value will be stored, because 12 ns is more than the hold time of 0 ns'), bi('Время удержания отсчитывают после фронта, а здесь нарушено время установки до фронта.', 'The hold time is counted after the edge, while here the setup time before the edge is broken.')],
    [bi('Запишется старое значение, и это всегда так', 'The old value will be stored, and always so'), bi('Старое значение возможно, но не гарантировано: в окне установки исход не обещан вообще.', 'The old value is possible but not guaranteed: inside the setup window no outcome is promised at all.')],
  ),
  { concepts: ['arch.setup-hold', 'arch.metastability'], slot: 0 },
);

// ── lesson 3 ──

export const DIVIDER = calc('arch.m08.q.divider', bi(
  'Счётчик на 4 бита работает от такта 8 МГц и считает 0, 1, 2, … Бит q2 меняется, когда счётчик проходит через 4, 8, 12 и 0. С какой частотой в мегагерцах этот бит повторяет свой рисунок из нулей и единиц?',
  'A 4-bit counter runs from an 8 MHz clock and counts 0, 1, 2, … Bit q2 changes when the counter passes 4, 8, 12 and 0. At what frequency in megahertz does this bit repeat its pattern of zeros and ones?',
), 1, {
  hints: [bi('Бит q0 меняется на каждом такте, и его период — два такта. Каждый следующий бит вдвое медленнее предыдущего.', 'Bit q0 changes on every clock, and its period is two clocks. Each next bit is twice as slow as the one before.')],
  mistakes: [{ answer: 2, why: bi('Это частота бита q1: у него период четыре такта. У q2 период восемь тактов.', 'That is the frequency of bit q1: its period is four clocks. Bit q2 has a period of eight clocks.') }, { answer: 4, why: bi('Это частота бита q0: он меняется на каждом такте, и его период два такта.', 'That is the frequency of bit q0: it changes on every clock, and its period is two clocks.') }],
  explain: bi('Бит q2 четыре такта равен 0 и четыре такта равен 1, поэтому его период восемь тактов, и частота 8 / 8 = 1 МГц. Так счётчик работает делителем частоты.', 'Bit q2 is 0 for four clocks and 1 for four clocks, so its period is eight clocks and its frequency 8 / 8 = 1 MHz. This is how a counter works as a frequency divider.'),
  concepts: ['arch.counter', 'arch.clock'],
});

// ── lesson 4 ──

export const MOORE = mcq(
  'arch.m08.q.moore',
  bi('В распознавателе 1011 выход y подключён только к регистру состояния. Когда y становится единицей?', 'In the recogniser of 1011, output y is connected only to the state register. When does y become 1?'),
  options(
    [bi('После фронта такта, на котором автомат прочитал последнюю единицу', 'After the clock edge on which the machine read the last 1'), bi('Это автомат Мура: выход зависит только от состояния, а состояние меняется на фронте. Поэтому y загорается после фронта и горит весь следующий период.', 'This is a Moore machine: the output depends only on the state, and the state changes on the edge. So y lights up after the edge and stays lit for the whole next period.')],
    [bi('Сразу, как только на входе x появилась последняя единица, ещё до фронта', 'At once, as soon as the last 1 appears at input x, before the edge'), bi('Так работал бы автомат Мили, у которого выход зависит и от входа. Здесь выход видит только регистр.', 'A Mealy machine would work this way, with an output that depends on the input too. Here the output sees only the register.')],
    [bi('Через четыре такта после последней единицы', 'Four clocks after the last 1'), bi('Четыре такта нужны, чтобы прочитать все четыре бита, а после последнего бита хватает одного фронта.', 'Four clocks are needed to read all four bits, but after the last bit one edge is enough.')],
  ),
  { concepts: ['arch.fsm', 'arch.state-diagram'], slot: 1 },
);

// ── lesson 5 ──

export const PORTS = mcq(
  'arch.m08.q.ports',
  bi('Процессор выполняет команду x5 = x6 + x7 за один такт. Зачем его регистровому файлу два порта чтения?', 'A processor carries out the instruction x5 = x6 + x7 in one clock. Why does its register file need two read ports?'),
  options(
    [bi('Чтобы в одном такте выдать сумматору оба слагаемых, x6 и x7', 'To give the adder both operands, x6 and x7, in one clock'), bi('Каждый порт чтения — отдельный мультиплексор со своим адресом, поэтому два регистра читаются одновременно, а результат в x5 записывается на фронте через порт записи.', 'Each read port is a separate multiplexer with its own address, so two registers are read at once, and the result goes into x5 on the edge through the write port.')],
    [bi('Чтобы записать результат в два регистра сразу', 'To write the result into two registers at once'), bi('Запись идёт через порт записи: дешифратор выбирает один регистр, x5.', 'Writing goes through the write port: the decoder picks one register, x5.')],
    [bi('Чтобы читать быстрее, поделив каждый регистр на две половины', 'To read faster by splitting each register into two halves'), bi('Оба порта читают слово целиком, каждый из своего регистра.', 'Both ports read a whole word, each from its own register.')],
  ),
  { concepts: ['arch.register-file', 'arch.register'], slot: 2 },
);

export const ROMRAM = mcq(
  'arch.m08.q.rom-ram',
  bi('Таблицу следующих состояний светофора в демонстрации хранит ПЗУ. Почему для неё годится постоянная память, а для регистров — нет?', 'The table of next states of the traffic light in the demo is held in a ROM. Why does read-only memory suit it, while it does not suit registers?'),
  options(
    [bi('Таблица переходов не меняется во время работы, а регистры перезаписываются на каждом такте', 'The transition table does not change while the circuit works, while registers are rewritten on every clock'), bi('ПЗУ только отдаёт слово по адресу, и для неизменной таблицы этого хватает. Регистрам и ОЗУ нужна запись.', 'A ROM only gives out a word by address, and for a fixed table that is enough. Registers and RAM need writing.')],
    [bi('ПЗУ быстрее любых триггеров', 'A ROM is faster than any flip-flop'), bi('Дело не в скорости: ПЗУ нельзя записать во время работы, а регистры пишут на каждом такте.', 'Speed is not the point: a ROM cannot be written while the circuit works, and registers are written on every clock.')],
    [bi('Постоянная память хранит больше битов на ячейку', 'Read-only memory holds more bits per cell'), bi('Ёмкость ячейки здесь ни при чём: выбор решает, нужна ли запись.', 'Cell capacity has nothing to do with it: the choice depends on whether writing is needed.')],
  ),
  { concepts: ['arch.rom-ram'], slot: 0 },
);

// ── lesson 6 ──

export const STRONG = mcq(
  'arch.m08.q.strong',
  bi('Почему ключи доступа ячейки SRAM делают сильнее транзисторов её инверторов?', 'Why are the access switches of an SRAM cell made stronger than the transistors of its inverters?'),
  options(
    [bi('Чтобы при записи линии бита перебили кольцо, которое держит старое значение', 'So that during a write the bit lines overpower the ring that holds the old value'), bi('Кольцо инверторов сопротивляется изменению: один транзистор тянет узел к старому значению. Запись проходит, только если ключ доступа тянет сильнее.', 'The ring of inverters resists a change: one transistor pulls the node towards the old value. A write succeeds only if the access switch pulls harder.')],
    [bi('Чтобы ячейка меньше грелась', 'So that the cell heats up less'), bi('Сильный транзистор шире, и потребление от этого не падает; его ставят ради записи.', 'A strong transistor is wider, and power does not drop because of it; it is there for writing.')],
    [bi('Чтобы ячейка не забывала бит без питания', 'So that the cell does not forget the bit without power'), bi('Без питания ячейка SRAM забывает бит при любых транзисторах: кольцо держит значение, только пока его питают.', 'Without power an SRAM cell forgets the bit with any transistors: the ring holds the value only while it is powered.')],
  ),
  { concepts: ['arch.sram-cell'], slot: 1 },
);

// ── lesson 7 ──

export const FMAX = calc('arch.m08.q.fmax', bi(
  'В процессоре время от такта до выхода триггера 0,10 нс, критический путь логики между регистрами 0,70 нс, время установки принимающего триггера 0,05 нс. Какая предельная частота такта в мегагерцах?',
  'In a processor the flip-flop’s clock-to-output time is 0.10 ns, the critical path of the logic between registers 0.70 ns, and the setup time of the receiving flip-flop 0.05 ns. What is the maximum clock frequency in megahertz?',
), 1000 / 0.85, {
  hints: [bi('Сложите три времени, это самый короткий допустимый период. Частота в мегагерцах равна 1000, делённой на период в наносекундах.', 'Add the three times: that is the shortest allowed period. The frequency in megahertz is 1000 divided by the period in nanoseconds.')],
  mistakes: [{ answer: 1000 / 0.7, why: bi('Это частота по одному критическому пути. Период должен покрыть ещё время от такта до выхода и время установки.', 'That is the frequency from the critical path alone. The period must also cover the clock-to-output time and the setup time.') }, { answer: 1000 / 0.8, why: bi('Время установки принимающего триггера тоже входит в период.', 'The setup time of the receiving flip-flop is part of the period too.') }],
  explain: bi('Период не короче 0,10 + 0,70 + 0,05 = 0,85 нс, поэтому частота не выше 1000 / 0,85 ≈ 1176 МГц, примерно 1,18 ГГц.', 'The period is at least 0.10 + 0.70 + 0.05 = 0.85 ns, so the frequency is at most 1000 / 0.85 ≈ 1176 MHz, about 1.18 GHz.'),
  concepts: ['arch.max-frequency', 'arch.setup-hold'],
  key: true,
});

export const SKEW = mcq(
  'arch.m08.q.skew',
  bi('В модели «Разгон» перекос такта R2 довели до 4 нс, и ошибки появились на любом периоде, даже на самом длинном. Почему длинный период не помогает?', 'In the model “Overclocking” the skew of R2’s clock was raised to 4 ns, and errors appeared at every period, even the longest. Why does a long period not help?'),
  options(
    [bi('Новое значение R1 успевает пробежать по самому короткому пути к R2 раньше, чем до R2 доходит тот же фронт', 'R1’s new value manages to run along the shortest path to R2 before the same edge reaches R2'), bi('Время от такта до выхода R1, самый короткий путь через сумматор и задержка перед R2 вместе занимают 4 нс. Если фронт приходит к R2 позже, R2 записывает значение уже следующего периода, и длина периода тут ничего не меняет: это нарушение времени удержания.', 'R1’s clock-to-output time, the shortest path through the adder and the delay in front of R2 together take 4 ns. If the edge reaches R2 later, R2 stores the value of the next period, and the length of the period changes nothing here: this is a hold violation.')],
    [bi('Сумматор перегревается на больших перекосах', 'The adder overheats at large skews'), bi('В модели нет тепла: ошибка получается из времени сигналов.', 'The model has no heat: the error comes from signal timing.')],
    [bi('Такт R2 с перекосом пропускает каждый второй фронт', 'R2’s skewed clock skips every second edge'), bi('Фронты доходят до R2 все, только позже, и в этом дело.', 'Every edge reaches R2, only later, and that is the point.')],
  ),
  { concepts: ['arch.clock-skew', 'arch.setup-hold'], slot: 0 },
);

// ── the lab ──

export const LAB_PRESS = mcq(
  'arch.m08.q.lab-press',
  bi('В светофоре лабораторной кнопку нажали один раз, на втором такте жёлтого, и больше не нажимали. Что будет после того, как кончится зелёный для пешеходов, который уже был назначен?', 'In the lab’s traffic light the button was pressed once, on the second clock of yellow, and never again. What happens after the walk phase that was already scheduled ends?'),
  options(
    [bi('Машинам загорится зелёный и останется гореть, пока кто-нибудь не нажмёт кнопку снова', 'The cars get green, and it stays on until someone presses the button again'), bi('Во время жёлтого и перехода кнопку не слушают, бит запроса остаётся нулём, поэтому нажатие пропало, и новый цикл не начнётся сам.', 'During yellow and walk the button is not listened to, the request bit stays 0, so the press is gone, and a new cycle does not start on its own.')],
    [bi('Через три такта зелёного снова загорится жёлтый', 'After three clocks of green yellow comes on again'), bi('Так было бы, если бы автомат запоминал нажатия во время жёлтого, а по условию он их не запоминает.', 'That would happen if the machine remembered presses during yellow, and by the rule it does not.')],
    [bi('Пешеходам сразу дадут второй зелёный', 'The pedestrians get a second walk at once'), bi('Из состояния «пешеходы» автомат всегда переходит в зелёный для машин.', 'From the state “walk” the machine always goes to green for the cars.')],
  ),
  { concepts: ['arch.fsm', 'arch.state-diagram'], slot: 0 },
);

// ── the module quiz ──

export const F_PREDICT = mcq(
  'arch.m08.f.predict',
  bi('На вход защёлки RS из двух вентилей НЕ-ИЛИ подают по шагам: S = 1, R = 0; затем S = 0, R = 0; затем S = 0, R = 1; затем S = 0, R = 0; затем S = 1, R = 0; затем S = 0, R = 0. Что хранит защёлка в конце?', 'An SR latch of two NOR gates gets, step by step: S = 1, R = 0; then S = 0, R = 0; then S = 0, R = 1; then S = 0, R = 0; then S = 1, R = 0; then S = 0, R = 0. What does the latch hold at the end?'),
  options(
    [bi('1', '1'), bi('Последний импульс пришёл на S и записал единицу, а потом оба входа в нуле, и петля держит её.', 'The last pulse came on S and stored a 1, and then both inputs are 0, and the loop holds it.')],
    [bi('0', '0'), bi('Ноль записал импульс на R, но после него был ещё импульс на S.', 'The pulse on R stored a 0, but after it came another pulse on S.')],
    [bi('Заранее не сказать', 'It cannot be said in advance'), bi('Неопределённость возникает, только когда S и R отпускают одновременно из состояния S = R = 1, а здесь такого шага нет.', 'Uncertainty arises only when S and R are released together from S = R = 1, and there is no such step here.')],
  ),
  { concepts: ['arch.sr-latch'], slot: 2 },
);

export const F_BUG: BugfindItem = {
  id: 'arch.m08.f.bug',
  kind: 'bugfind',
  prompt: bi('Этот счётчик на 4 бита должен прибавлять единицу на каждом фронте такта, но в симуляции его значение пробегает несколько чисел за один период и останавливается на случайном. Нажмите на строку с ошибкой.', 'This 4-bit counter should add one on every clock edge, but in simulation its value runs through several numbers in one period and stops on a random one. Tap the line with the mistake.'),
  code: bi(
    'sum = СУММАТОР4(q, 1)\nn   = И(sum, НЕ(rst))\nq   = ЗАЩЁЛКА_D(d = n, e = clk)\nвыход = q',
    'sum = ADD4(q, 1)\nn   = AND(sum, NOT(rst))\nq   = D_LATCH(d = n, e = clk)\nout = q',
  ),
  bug: [3],
  why: {
    1: bi('Сумматор прибавляет единицу к текущему значению, так и должно быть.', 'The adder adds one to the current value, as it should.'),
    2: bi('Сброс обнуляет следующее значение, когда rst = 1; эта строка верна.', 'The reset zeroes the next value when rst = 1; this line is correct.'),
    3: bi('Здесь ошибка: защёлка прозрачна весь высокий уровень такта, и новое значение сразу проходит на выход, снова попадает в сумматор и снова прибавляется. Нужен триггер D, который записывает только на фронте.', 'This is the mistake: the latch is transparent for the whole high level of the clock, and the new value passes straight to the output, goes back into the adder and is added to again. A D flip-flop is needed, which stores only on the edge.'),
    4: bi('Выход просто показывает регистр, ошибки здесь нет.', 'The output just shows the register; there is no mistake here.'),
  },
  concepts: ['arch.d-flip-flop', 'arch.counter', 'arch.d-latch'],
};

export const F_FMAX = calc('arch.m08.f.fmax', bi(
  'Между двумя регистрами стоит логика с критическим путём 3,2 нс. Время от такта до выхода триггера 0,4 нс, время установки 0,4 нс. Какая предельная частота такта в мегагерцах?',
  'Between two registers there is logic with a critical path of 3.2 ns. The flip-flop’s clock-to-output time is 0.4 ns and the setup time 0.4 ns. What is the maximum clock frequency in megahertz?',
), 250, {
  mistakes: [{ answer: 312.5, why: bi('Это 1000 / 3,2: по одному критическому пути. В период входят ещё 0,4 + 0,4 нс.', 'That is 1000 / 3.2, from the critical path alone. The period also includes 0.4 + 0.4 ns.') }],
  explain: bi('Период не короче 0,4 + 3,2 + 0,4 = 4,0 нс, а частота не выше 1000 / 4 = 250 МГц.', 'The period is at least 0.4 + 3.2 + 0.4 = 4.0 ns, and the frequency at most 1000 / 4 = 250 MHz.'),
  concepts: ['arch.max-frequency'],
});

export const F_ORDER: OrderItem = {
  id: 'arch.m08.f.order',
  kind: 'order',
  prompt: bi('Расставьте по порядку, что происходит в светофоре за один такт, начиная с момента сразу после фронта.', 'Put in order what happens in the traffic light during one clock, starting right after an edge.'),
  steps: [
    { id: 'out', text: bi('Регистр состояния выдаёт новое состояние, и лампы меняются', 'The state register gives out the new state, and the lamps change') },
    { id: 'btn', text: bi('Пешеход нажимает кнопку, и её сигнал приходит на вход логики', 'A pedestrian presses the button, and its signal reaches the input of the logic') },
    { id: 'logic', text: bi('Логика перехода считает следующее состояние из текущего и кнопки', 'The next-state logic computes the next state from the current one and the button') },
    { id: 'setup', text: bi('Следующее состояние стоит на входах триггеров не меньше времени установки', 'The next state sits at the flip-flops’ inputs for at least the setup time') },
    { id: 'edge', text: bi('Приходит фронт такта, и регистр записывает следующее состояние', 'The clock edge arrives, and the register stores the next state') },
  ],
  concepts: ['arch.fsm', 'arch.setup-hold', 'arch.clock'],
};

export const F_META = mcq(
  'arch.m08.f.meta',
  bi('Кнопка пешехода нажимается в любой момент, независимо от такта светофора. Что может случиться с триггером, который записывает кнопку?', 'The pedestrian button is pressed at any moment, independently of the traffic light’s clock. What can happen to the flip-flop that stores the button?'),
  options(
    [bi('Если нажатие попадёт в окно установки, триггер может на время застрять между 0 и 1, и сколько это продлится, заранее не сказать', 'If the press falls into the setup window, the flip-flop may get stuck between 0 and 1 for a while, and how long it lasts cannot be said in advance'), bi('Это метастабильность: защёлка внутри триггера оказывается в равновесии, как защёлка RS при одновременном отпускании кнопок. Поэтому асинхронный вход пропускают через два триггера подряд, чтобы у первого было время успокоиться.', 'This is metastability: the latch inside the flip-flop ends up in balance, like the SR latch when both buttons are released together. This is why an asynchronous input is passed through two flip-flops in a row, giving the first time to settle.')],
    [bi('Ничего: триггер записывает только на фронте, поэтому время нажатия не важно', 'Nothing: the flip-flop stores only on the edge, so the moment of the press does not matter'), bi('Важно: если вход меняется у самого фронта, требование времени установки нарушено, и исход не обещан.', 'It matters: if the input changes right at the edge, the setup time requirement is broken, and no outcome is promised.')],
    [bi('Триггер сгорит от слишком частых нажатий', 'The flip-flop burns out from presses that are too frequent'), bi('Частота нажатий человеком ничтожна по сравнению с тактом; опасен момент нажатия, а не их число.', 'A person’s press rate is negligible compared with the clock; the danger is the moment of a press, not their number.')],
  ),
  { concepts: ['arch.metastability', 'arch.setup-hold'], slot: 1 },
);

export const FINAL_IDS = [F_PREDICT.id, F_BUG.id, F_FMAX.id, F_ORDER.id, F_META.id];

export const M08_QUIZ: QuizItem[] = [HOLD, LATCH_E, EDGE, SETUP, DIVIDER, MOORE, PORTS, ROMRAM, STRONG, FMAX, SKEW, LAB_PRESS, F_PREDICT, F_BUG, F_FMAX, F_ORDER, F_META];
