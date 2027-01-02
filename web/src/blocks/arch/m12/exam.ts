// The exam of module 12 (plan §6, module 12): write the microprogram of a
// new instruction of Krokha-8 (one of three: SWP, the exchange of A and B;
// SBC, subtraction with the borrow; LDN, the indirect load; critical,
// checked by test programs on the logic engine), read someone else's
// microprogram and find what it does and where it breaks, explain by a
// rubric why microcode helped to build families of machines, and, beyond
// the course, find in Wilkes's paper of 1951 how a conditional
// micro-order picks the next row.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, QuizItem } from '../../../core/types';
import { mcq, options } from '../m02/kit';
import type { McProps } from './widget';

const examEditor = (id: string, task: string, text: Bi): McProps => ({ id, task, text, noDemo: true });

export const SWP_EDITOR = examEditor('arch.m12.x.swp', 'arch.m12.swp', bi(
  'Напишите микропрограмму команды SWP с кодом 9 в строках 36–39: она меняет местами содержимое A и B. Отдельного регистра для временного хранения у машины нет, зато АЛУ умеет складывать и вычитать. Флаг переноса C команда не меняет. Проверка прогоняет три тестовые программы и сверяет A, B, вывод и память с описанием команды.',
  'Write the microprogram of SWP, code 9, in rows 36–39: it swaps the contents of A and B. The machine has no spare register for temporary storage, but the ALU can add and subtract. The instruction leaves the carry flag C unchanged. The check runs three test programs and compares A, B, the output and memory with the definition of the instruction.',
));

export const SBC_EDITOR = examEditor('arch.m12.x.sbc', 'arch.m12.sbc', bi(
  'Напишите микропрограмму команды SBC a с кодом A в строках 40–43: вычитание с заёмом. Она записывает в A разность A − M[a] − (1 − C), где C — флаг переноса после предыдущего вычитания, и обновляет флаг C. Так две команды, SUB для младших байтов и SBC для старших, вычитают 16-битные числа. Проверка прогоняет три тестовые программы.',
  'Write the microprogram of SBC a, code A, in rows 40–43: subtraction with the borrow. It stores into A the difference A − M[a] − (1 − C), where C is the carry flag after the previous subtraction, and updates flag C. This way two instructions, SUB for the low bytes and SBC for the high ones, subtract 16-bit numbers. The check runs three test programs.',
));

export const LDN_EDITOR = examEditor('arch.m12.x.ldn', 'arch.m12.ldn', bi(
  'Напишите микропрограмму команды LDN a с кодом B в строках 44–47: косвенную загрузку. В ячейке a лежит не число, а адрес другой ячейки, и команда записывает в A содержимое той ячейки: A = M[M[a]]. Флаг переноса C команда не меняет. Проверка прогоняет три тестовые программы.',
  'Write the microprogram of LDN a, code B, in rows 44–47: the indirect load. Cell a holds not a number but the address of another cell, and the instruction stores the contents of that cell into A: A = M[M[a]]. The instruction leaves the carry flag C unchanged. The check runs three test programs.',
));

const NEW: { id: string; editor: McProps; label: Bi; solution: Bi }[] = [
  {
    id: 'swp', editor: SWP_EDITOR,
    label: bi('Микропрограмма SWP прошла все тестовые программы.', 'The microprogram of SWP passed every test program.'),
    solution: bi('Обмен делается тремя строками через АЛУ, как обмен двух переменных сложением и вычитанием. Строка 36 записывает в A сумму A + B, строка 37 записывает в B разность (A + B) − B, то есть старое A, а строка 38 записывает в A разность (A + B) − A, то есть старое B, и ставит КОН. Точки →C нет ни в одной строке, потому что флаг C команда не меняет.', 'The swap takes three rows through the ALU, like swapping two variables with an addition and subtractions. Row 36 stores the sum A + B into A, row 37 stores the difference (A + B) − B, the old A, into B, and row 38 stores the difference (A + B) − A, the old B, into A and sets END. No row has the →C dot, because the instruction leaves flag C unchanged.'),
  },
  {
    id: 'sbc', editor: SBC_EDITOR,
    label: bi('Микропрограмма SBC прошла все тестовые программы.', 'The microprogram of SBC passed every test program.'),
    solution: bi('Первые две строки такие же, как у SUB: адрес из IR в MAR и байт из памяти в B. Третья строка выдаёт на шину результат АЛУ с сигналом −, но вместо единицы переноса на вход АЛУ подаётся флаг C по точке «+C». Получается A + ¬B + C, то есть A − B − (1 − C). Та же строка записывает результат в A, обновляет флаг C и ставит КОН.', 'The first two rows are the same as in SUB: the address from IR into MAR and the byte from memory into B. The third row puts the ALU result with the − signal on the bus, but instead of a carry of one the ALU takes flag C through the “+C” dot. This gives A + ¬B + C, that is A − B − (1 − C). The same row stores the result into A, updates flag C and sets END.'),
  },
  {
    id: 'ldn', editor: LDN_EDITOR,
    label: bi('Микропрограмма LDN прошла все тестовые программы.', 'The microprogram of LDN passed every test program.'),
    solution: bi('Косвенной загрузке нужно два чтения памяти подряд. Строка 44 переносит адрес a из IR в MAR, строка 45 выдаёт на шину содержимое ячейки a и записывает его снова в MAR, а строка 46 выдаёт на шину содержимое найденной ячейки, записывает его в A и ставит КОН.', 'An indirect load needs two memory reads in a row. Row 44 moves the address a from IR into MAR, row 45 puts the contents of cell a on the bus and stores it into MAR again, and row 46 puts the contents of the cell found on the bus, stores it into A and sets END.'),
  },
];

export const READ_X: QuizItem = mcq(
  'arch.m12.x.read',
  bi('Коллега записал в свободные строки 32–34 «Крохи-8» микропрограмму новой команды с кодом 8:\n\nстрока 32: IR→, →MAR\n\nстрока 33: A→, →B\n\nстрока 34: ОЗУ→, →A, КОН\n\nЧто делает эта команда с адресом a?', 'A colleague has written into the free rows 32–34 of Krokha-8 the microprogram of a new instruction with code 8:\n\nrow 32: IR→, →MAR\n\nrow 33: A→, →B\n\nrow 34: RAM→, →A, END\n\nWhat does this instruction with address a do?'),
  options(
    [bi('Копирует A в B, а затем загружает в A байт из ячейки a', 'It copies A into B and then loads the byte from cell a into A'), bi('Строка 32 ставит адрес a в MAR, строка 33 переносит старое значение A в B, а строка 34 записывает в A байт из ячейки a. После команды прежнее A лежит в B, и его можно сложить с новым.', 'Row 32 puts the address a into MAR, row 33 moves the old value of A into B, and row 34 stores the byte from cell a into A. After the instruction the former A sits in B, where it can be added to the new one.')],
    [bi('Записывает A в ячейку a', 'It stores A into cell a'), bi('Для записи в память нужна точка →ОЗУ, а её нет ни в одной строке. Строка 34 читает память, а не пишет в неё.', 'A store needs the →RAM dot, and no row has it. Row 34 reads memory rather than writing it.')],
    [bi('Меняет местами A и ячейку a', 'It swaps A and cell a'), bi('Чтобы обменять, надо записать старое A в память, а в этой микропрограмме нет точки →ОЗУ.', 'To swap, the old A must be written into memory, and this microprogram has no →RAM dot.')],
  ),
  { concepts: ['arch.microprogram', 'arch.microinstruction'] },
);

export const BREAK_X: QuizItem = mcq(
  'arch.m12.x.break',
  bi('Другой коллега ускорил команду LDA, сократив её микропрограмму до одной строки: «строка 4: IR→, →MAR, ОЗУ→, →A, КОН». Что покажет движок, когда программа выполнит LDA 14?', 'Another colleague sped up LDA by cutting its microprogram to one row: “row 4: IR→, →MAR, RAM→, →A, END”. What will the engine show when the program executes LDA 14?'),
  options(
    [bi('Конфликт на шине в строке 4', 'A bus conflict in row 4'), bi('В одной строке на шину пишут сразу IR и память, и их байты разные, поэтому движок отмечает конфликт. Кроме того, память читает по адресу, который лежит в MAR до фронта, а новый адрес попадёт в MAR только на фронте этого же такта. Передач две, и строк нужно две.', 'In one row both IR and memory write the bus, and their bytes differ, so the engine reports a conflict. Besides, memory reads at the address that is in MAR before the edge, while the new address reaches MAR only on the edge of this same clock. There are two transfers, and two rows are needed.')],
    [bi('A получит байт из ячейки 14 на такт раньше', 'A gets the byte from cell 14 one clock earlier'), bi('Так было бы, если бы шина могла нести два байта за такт. По одной шине за такт проходит один байт.', 'That would be true if the bus could carry two bytes per clock. One bus carries one byte per clock.')],
    [bi('A получит номер 14', 'A gets the number 14'), bi('Число 14 на шину выставляет IR, но одновременно пишет и память, и значение на шине становится неизвестным.', 'IR puts the number 14 on the bus, but memory writes at the same time, and the value on the bus becomes unknown.')],
  ),
  { concepts: ['arch.microinstruction', 'arch.multicycle-cpu'] },
);

export const WILKES_X: QuizItem = mcq(
  'arch.m12.x.wilkes',
  bi('Этого не было в курсе. Откройте доклад Мориса Уилкса «The Best Way to Design an Automatic Calculating Machine» 1951 года и найдите, как в его схеме условная микрокоманда выбирает следующую строку. Какое описание верно?', 'This was not in the course. Open Maurice Wilkes’s talk of 1951 “The Best Way to Design an Automatic Calculating Machine” and find how a conditional micro-order picks the next row in his design. Which description is right?'),
  options(
    [bi('Импульс с выхода дерева дешифрации раздваивается перед матрицей B, и потенциал провода из другой части машины, например с триггера знака аккумулятора, решает, по какой ветви он пойдёт', 'The pulse from the output of the decoding tree branches before matrix B, and the potential on a wire from another part of the machine, for example from the sign flip-flop of the accumulator, decides which branch it takes'), bi('Так написано в докладе: выход дерева дешифрации раздваивается перед матрицей B, и направление импульса задаёт потенциал провода, который может идти, например, от триггера знака аккумулятора. Две ветви проходят через разные строки матрицы B, и от этого зависит номер следующей микрокоманды.', 'This is what the talk says: the output of the decoding tree branches before it enters matrix B, and the direction of the pulse is controlled by the potential on a wire that might come, for example, from the sign flip-flop of the accumulator. The two branches pass through different rows of matrix B, and the number of the next micro-order depends on that.')],
    [bi('Матрица A выдаёт сразу два адреса, и сумматор выбирает больший', 'Matrix A puts out two addresses at once, and the adder picks the larger one'), bi('Матрица A у Уилкса включает управляющие сигналы, а номер следующей микрокоманды задаёт матрица B.', 'In Wilkes’s design matrix A turns on the control signals, while matrix B sets the number of the next micro-order.')],
    [bi('Условная микрокоманда прибавляет к регистру номера строки единицу или двойку', 'A conditional micro-order adds one or two to the register of the row number'), bi('В докладе нет прибавления к номеру строки: следующий номер целиком приходит из матрицы B, а условие меняет только строку B, через которую пройдёт импульс.', 'The talk has no addition to the row number: the next number comes whole from matrix B, and the condition changes only which row of B the pulse passes through.')],
  ),
  { concepts: ['arch.microsequencer', 'arch.control-store'] },
);

const tasks: ExamTask[] = [
  ...NEW.map((m): ExamTask => ({
    id: `new-${m.id}`,
    weight: 45,
    critical: true,
    pool: 'new',
    kind: 'real',
    real: {
      prompt: m.editor.text!,
      concepts: ['arch.microprogram', 'arch.microinstruction'],
      goals: [{ id: m.id, label: m.label, on: m.editor.id, check: { when: `logic.passed has '${m.editor.task}'` } }],
      solution: m.solution,
    },
  })),
  { id: 'read', weight: 25, kind: 'quiz', item: READ_X },
  { id: 'break', weight: 20, kind: 'quiz', item: BREAK_X },
  { id: 'wilkes', weight: 10, beyond: true, kind: 'quiz', item: WILKES_X },
];

const explain: ExamExplain[] = [
  {
    id: 'arch.m12.x-explain-family',
    prompt: bi('Объясните, почему память микропрограмм помогла сделать ряд машин разной цены с одной системой команд.', 'Explain why the control store helped to build a line of machines of different price with one instruction set.'),
    keyPoints: [
      bi('Система команд, которую видит программист, отделена от устройства тракта данных: одну и ту же команду можно выполнить разной последовательностью микрокоманд.', 'The instruction set the programmer sees is separated from the structure of the data path: the same instruction can be executed by different sequences of microinstructions.'),
      bi('Дешёвая модель с узким трактом данных выполняет широкую команду за много микрошагов, дорогая — за немногие, а программа получает один и тот же результат.', 'A cheap model with a narrow data path executes a wide instruction in many microsteps, an expensive one in a few, and the program gets the same result.'),
      bi('Поменять поведение или исправить ошибку можно, переписав память микропрограмм, а не переделывая схему.', 'Behaviour can be changed or a mistake fixed by rewriting the control store rather than redesigning the circuit.'),
    ],
  },
  {
    id: 'arch.m12.x-explain-seq',
    prompt: bi('Объясните, как «Кроха-8» после выборки попадает в строки нужной команды и как команда JZ решает, выполнять ли переход.', 'Explain how Krokha-8 gets to the rows of the right instruction after the fetch and how JZ decides whether to take the jump.'),
    keyPoints: [
      bi('Точка ДШ велит микропоследователю взять номер строки из кода операции в IR: код, умноженный на четыре.', 'The DISP dot tells the microsequencer to take the row number from the operation code in IR: the code times four.'),
      bi('Точка Z? велит вернуться к строке 0, если флаг Z равен нулю, иначе перейти к следующей строке, где стоит сам переход IR→, →PC.', 'The Z? dot tells it to return to row 0 if flag Z is zero, and otherwise to go on to the next row, which holds the jump itself, IR→, →PC.'),
    ],
  },
];

export const EXAM_M12: Exam = {
  id: 'arch.exam.m12',
  block: 'arch',
  title: bi('Экзамен модуля 12', 'Module 12 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы писать и читать микропрограммы. Первое задание даёт одну новую команду «Крохи-8» из трёх, и её микропрограмму вы пишете в редакторе; это задание обязательное, и без него экзамен не засчитывается. Во втором и третьем заданиях вы читаете чужие микропрограммы, а последний вопрос выходит за пределы курса: ответ на него есть в докладе Уилкса 1951 года. Проходной балл 70 из 100.',
    'The exam checks whether you can write and read microprograms. The first task gives one new instruction of Krokha-8 out of three, and you write its microprogram in the editor; this task is required, and without it the exam does not count. In the second and third tasks you read someone else’s microprograms, and the last question goes beyond the course: its answer is in Wilkes’s talk of 1951. The pass mark is 70 out of 100.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'cs.princeton.edu'],
  inTab: {
    widget: 'arch.m12.exam',
    props: { editors: Object.fromEntries(NEW.map((m) => [`new-${m.id}`, m.editor])) },
  },
  tasks,
  explain,
};

export const M12_EXAMS: Exam[] = [EXAM_M12];
export { NEW };
