// Questions of module 9: one exit question per lesson and the module quiz of
// four questions (plan §6, module 9; the module is optional, so it has no
// exam). Every question comes after the part of the lesson where the
// learner did what it asks about. The answers that depend on a circuit (the
// bug in the Verilog adder, the rows of the lookup table) are checked by the
// module test on the logic engine.

import { bi } from '../../../core/i18n';
import type { BugfindItem, MatchItem, QuizItem } from '../../../core/types';
import { mcq, options } from '../m02/kit';

// ── lesson 1 ──

export const SHARED = mcq(
  'arch.m09.q.shared',
  bi('В тексте на Verilog провод n5 стоит первым в скобках одного вентиля и вторым или третьим в скобках двух других. Что это значит на схеме?', 'In a Verilog text the wire n5 comes first in the parentheses of one gate and second or third in the parentheses of two others. What does that mean on the schematic?'),
  options(
    [bi('Выход одного вентиля подключён ко входам двух других', 'The output of one gate is wired to the inputs of two others'), bi('Первым в скобках вентиля стоит его выход, дальше идут входы, поэтому одно имя в трёх строках означает один провод от одного выхода к двум входам.', 'The first name in a gate’s parentheses is its output, and the inputs follow, so one name in three lines means one wire from one output to two inputs.')],
    [bi('На схеме три разных провода с одинаковым именем', 'The schematic has three different wires with the same name'), bi('Имя в тексте и есть провод: одинаковое имя в разных строках всегда означает одну и ту же линию.', 'A name in the text is the wire itself: the same name in different lines always means one and the same line.')],
    [bi('Три выхода соединены вместе', 'Three outputs are joined together'), bi('Выход вентиля стоит первым в скобках, а n5 стоит первым только в одной строке, так что выход у этого провода один.', 'A gate’s output comes first in the parentheses, and n5 comes first in only one line, so this wire has one output.')],
  ),
  { concepts: ['arch.hdl'], slot: 0 },
);

// ── lesson 2 ──

export const AND_ROWS = mcq(
  'arch.m09.q.and-rows',
  bi('Таблицу соответствия на четыре входа настроили как вентиль И входов i0 и i1, а входы i2 и i3 ни к чему не подключены. В скольких из 16 строк записана единица?', 'A four-input lookup table is set up as an AND gate of inputs i0 and i1, and inputs i2 and i3 are not connected to anything. How many of the 16 rows hold a one?'),
  options(
    [bi('В четырёх', 'Four'), bi('Единица нужна везде, где i0 = 1 и i1 = 1, а i2 и i3 могут быть любыми: это 2·2 = 4 строки, 3, 7, 11 и 15.', 'A one is needed wherever i0 = 1 and i1 = 1, while i2 and i3 may be anything: that is 2·2 = 4 rows, 3, 7, 11 and 15.')],
    [bi('В одной', 'One'), bi('Одна строка была бы у И всех четырёх входов. Неподключённые входы тоже входят в адрес, поэтому ответ повторяется во всех их сочетаниях.', 'One row would be the AND of all four inputs. Unconnected inputs are part of the address too, so the answer repeats in all their combinations.')],
    [bi('В двух', 'Two'), bi('У двух свободных входов четыре сочетания, а не два, и в каждом из них таблица должна выдать единицу.', 'Two free inputs have four combinations, not two, and in each of them the table must put out a one.')],
    [bi('В двенадцати', 'Twelve'), bi('Это число строк с нулём, потому что И выдаёт единицу реже, чем ноль.', 'That is the number of rows with a zero: AND puts out a one less often than a zero.')],
  ),
  { concepts: ['arch.lut', 'arch.truth-table'], slot: 1 },
);

// ── lesson 3 ──

export const CLOSURE = mcq(
  'arch.m09.q.closure',
  bi('Проверка по времени показала, что самый медленный путь схемы занимает 14 единиц задержки, а период такта 12. Частоту менять нельзя. Что из этого и есть закрытие по времени?', 'The timing check has shown that the slowest path of a circuit takes 14 delay units, and the clock period is 12. The frequency must not change. Which of these is timing closure?'),
  options(
    [bi('Переставить ячейки этого пути ближе друг к другу или заменить их более быстрыми, пока путь не станет короче 12', 'Move the cells of this path closer together or replace them with faster ones until the path is shorter than 12'), bi('Так и закрывают время: укорачивают провода и ускоряют вентили самого медленного пути, не меняя, что схема делает.', 'That is how timing is closed: the wires of the slowest path are shortened and its gates made faster, without changing what the circuit does.')],
    [bi('Сократить период такта до 10', 'Cut the clock period to 10'), bi('Короткий период оставляет сигналу меньше времени: путь в 14 единиц опоздает ещё сильнее.', 'A shorter period leaves the signal less time: a 14-unit path would be even later.')],
    [bi('Передать схему в производство и проверить готовые чипы', 'Tape the circuit out and test the finished chips'), bi('Ошибку, найденную на готовых чипах, исправляют только новыми фотошаблонами, поэтому время закрывают до передачи в производство.', 'A mistake found on finished chips is fixed only with new photomasks, so timing is closed before tape-out.')],
  ),
  { concepts: ['arch.timing-closure'], slot: 0 },
);

// ── the module quiz ──

export const F_BUG: BugfindItem = {
  id: 'arch.m09.q.final-bug',
  kind: 'bugfind',
  prompt: bi('Этот полный сумматор на Verilog при a = 0, b = 1, cin = 1 выдаёт cout = 0, хотя 0 + 1 + 1 = 2 и перенос должен быть 1. Нажмите на строку с ошибкой.', 'This full adder in Verilog gives cout = 0 at a = 0, b = 1, cin = 1, although 0 + 1 + 1 = 2 and the carry must be 1. Tap the line with the mistake.'),
  code: bi(
    'module fa (input a, b, cin, output s, cout);\n  wire x1_y, a1_y, a2_y;\n  xor x1 (x1_y, a, b);\n  xor x2 (s, x1_y, cin);\n  and a1 (a1_y, a, b);\n  and a2 (a2_y, x1_y, a);\n  or o1 (cout, a1_y, a2_y);\nendmodule',
    'module fa (input a, b, cin, output s, cout);\n  wire x1_y, a1_y, a2_y;\n  xor x1 (x1_y, a, b);\n  xor x2 (s, x1_y, cin);\n  and a1 (a1_y, a, b);\n  and a2 (a2_y, x1_y, a);\n  or o1 (cout, a1_y, a2_y);\nendmodule',
  ),
  bug: [6],
  why: {
    1: bi('Заголовок объявляет три входа и два выхода, как и положено полному сумматору.', 'The header declares three inputs and two outputs, as a full adder should have.'),
    2: bi('Провода объявлены верно, и каждый из трёх внутренних выходов получил имя.', 'The wires are declared correctly: each of the three inner outputs has a name.'),
    3: bi('x1 даёт исключающее ИЛИ a и b, здесь всё верно.', 'x1 gives the XOR of a and b, and this is correct.'),
    4: bi('x2 складывает x1_y с cin и даёт сумму, и при этих входах s = 0 верно.', 'x2 adds x1_y to cin and gives the sum, and s = 0 is correct for these inputs.'),
    5: bi('a1 даёт перенос, когда a = b = 1, и подключён верно.', 'a1 gives a carry when a = b = 1, and it is wired correctly.'),
    6: bi('Здесь ошибка: второй перенос должен возникать, когда x1_y = 1 и cin = 1, а вентиль получает a вместо cin. При a = 0 он всегда выдаёт 0, и перенос теряется.', 'This is the mistake: the second carry must appear when x1_y = 1 and cin = 1, and the gate gets a instead of cin. With a = 0 it always gives 0, and the carry is lost.'),
    7: bi('o1 собирает оба переноса, и его подключение верно.', 'o1 joins the two carries, and it is wired correctly.'),
    8: bi('Строка закрывает модуль.', 'The line closes the module.'),
  },
  concepts: ['arch.hdl'],
};

export const F_SUM_ROWS = mcq(
  'arch.m09.q.final-sum-rows',
  bi('Таблица соответствия выдаёт сумму s полного сумматора. Её вход i0 подключён к a, i1 к b, i2 к cin, а номер строки равен a + 2·b + 4·cin. В каких строках из первых восьми, с 0 по 7, записана единица?', 'A lookup table gives the sum s of a full adder. Its input i0 is wired to a, i1 to b, i2 to cin, and the row number is a + 2·b + 4·cin. Which of the first eight rows, 0 to 7, hold a one?'),
  options(
    [bi('1, 2, 4 и 7', '1, 2, 4 and 7'), bi('Сумма равна 1, когда единиц на входах нечётное число: одна (строки 1, 2, 4) или три (строка 7).', 'The sum is 1 when the inputs hold an odd number of ones: one (rows 1, 2, 4) or three (row 7).')],
    [bi('3, 5, 6 и 7', '3, 5, 6 and 7'), bi('Это строки переноса cout: в них единиц на входах две или три.', 'These are the rows of the carry cout: their inputs hold two or three ones.')],
    [bi('1, 3, 5 и 7', '1, 3, 5 and 7'), bi('Это строки, где a = 1, то есть таблица, которая только повторяет вход a.', 'These are the rows where a = 1, that is, a table that only repeats input a.')],
    [bi('4, 5, 6 и 7', '4, 5, 6 and 7'), bi('Это строки, где cin = 1: сумма зависит от всех трёх входов, а не от одного.', 'These are the rows where cin = 1: the sum depends on all three inputs, not on one.')],
  ),
  { concepts: ['arch.lut', 'arch.fpga'], slot: 2 },
);

export const F_FLOW: MatchItem = {
  id: 'arch.m09.q.final-flow',
  kind: 'match',
  prompt: bi('Сопоставьте этап маршрута проектирования с тем, что он выдаёт следующему этапу.', 'Match each stage of the design flow with what it passes to the next stage.'),
  pairs: [
    { id: 'synth', left: bi('Синтез', 'Synthesis'), right: bi('список вентилей из библиотеки ячеек и проводов между ними', 'a list of gates from the cell library and the wires between them') },
    { id: 'place', left: bi('Размещение', 'Placement'), right: bi('место каждой ячейки в рядах кристалла', 'the spot of every cell in the rows of the die') },
    { id: 'route', left: bi('Трассировка', 'Routing'), right: bi('провода между ячейками на слоях металла', 'the wires between the cells on the metal layers') },
    { id: 'tape', left: bi('Передача в производство', 'Tape-out'), right: bi('чертежи всех слоёв, по которым фабрика делает фотошаблоны', 'the drawings of all layers, from which the foundry makes photomasks') },
  ],
  concepts: ['arch.asic-flow', 'arch.synthesis', 'arch.place-route', 'arch.tape-out'],
  explain: bi('Каждый этап получает схему от предыдущего и добавляет к ней одно решение: из каких ячеек она состоит, где они стоят, как их соединить и какими будут слои кристалла.', 'Each stage takes the circuit from the previous one and adds one decision to it: which cells it is made of, where they stand, how they are wired and what the layers of the die will be.'),
};

export const F_FIX = mcq(
  'arch.m09.q.final-fix',
  bi('Одну и ту же схему записали в ПЛИС и передали в производство как заказной чип, а потом нашли в ней ошибку. Что придётся сделать в каждом случае?', 'The same circuit was written into an FPGA and taped out as a custom chip, and then a mistake was found in it. What has to be done in each case?'),
  options(
    [bi('ПЛИС перезаписать новым содержимым таблиц и переключателей, а для заказного чипа сделать новые фотошаблоны и новые пластины', 'Rewrite the FPGA with new contents of its tables and switch boxes, and make new photomasks and new wafers for the custom chip'), bi('Схему ПЛИС задаёт то, что записано в её таблицы и переключатели, а у заказного чипа схема вытравлена в кремнии по фотошаблонам.', 'An FPGA’s circuit is set by what is written into its tables and switch boxes, while a custom chip’s circuit is etched into silicon through its photomasks.')],
    [bi('В обоих случаях перезаписать микросхему', 'Rewrite the chip in both cases'), bi('Заказной чип не хранит свою схему в памяти: вентили и провода в нём сделаны из слоёв кристалла.', 'A custom chip does not keep its circuit in memory: its gates and wires are made of the layers of the die.')],
    [bi('В обоих случаях заказать новые фотошаблоны', 'Order new photomasks in both cases'), bi('ПЛИС уже изготовлена, и её кристалл одинаков для любой схемы, поэтому новые шаблоны ей не нужны.', 'The FPGA is already made, and its die is the same for any circuit, so it needs no new masks.')],
  ),
  { concepts: ['arch.fpga', 'arch.tape-out'], slot: 0 },
);

export const FINAL_IDS = [F_BUG.id, F_SUM_ROWS.id, F_FLOW.id, F_FIX.id];

export const M09_QUIZ: QuizItem[] = [SHARED, AND_ROWS, CLOSURE, F_BUG, F_SUM_ROWS, F_FLOW, F_FIX];
