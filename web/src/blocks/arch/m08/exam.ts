// The exam of module 8 (plan §6, module 8): build a finite-state machine
// from a description in words (one of three: a code lock, a lift for three
// floors, a recogniser of 1101; critical, checked by the logic engine),
// calculate the maximum frequency of a circuit, repair a counter with a
// planted fault, and, beyond the course, calculate the frequency of two
// SN74HC74 flip-flops at a supply of 2 V from the data sheet.

import { bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, QuizItem } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { calc } from '../m02/kit';
import { BROKEN_COUNTER } from './logic-specs';

const FSM_PALETTE = ['dff', 'and', 'or', 'not', 'nand', 'nor', 'xor', 'mux', 'decoder', 'split', 'merge', 'const'];

const examEditor = (id: string, spec: string, task: ReturnType<typeof bi>): LogicEditorProps => ({
  id, spec, task, noDemo: true, phoneTask: 'sequence', palette: FSM_PALETTE, library: ['DFF', 'REG4', 'MUX2', 'MUX4', 'DEC2'],
});

export const LOCK_EDITOR = examEditor('arch.m08.x.lock', 'arch.m08.x.lock', bi(
  'Кодовый замок с кнопками a и b открывается после нажатий a, b, b подряд: выход open = 1, пока никто не нажимает дальше. Каждый фронт такта автомат читает кнопки. Нажатие a всегда начинает код заново и считается его первой кнопкой; b не по порядку сбрасывает замок в начало; a и b вместе тоже сбрасывают его; такт без нажатий ничего не меняет.',
  'A code lock with buttons a and b opens after the presses a, b, b in a row: output open = 1 while nobody presses further. On every clock edge the machine reads the buttons. A press of a always starts the code over and counts as its first button; b out of order resets the lock to the start; a and b together reset it too; a clock without presses changes nothing.',
));

export const LIFT_EDITOR = examEditor('arch.m08.x.lift', 'arch.m08.x.lift', bi(
  'Лифт на три этажа. Выход f шириной 2 бита — этаж, на котором стоит кабина (0, 1 или 2), up = 1, пока кабина поднимается, down = 1, пока она опускается. Когда кабина стоит, на фронте она принимает вызов с самого нижнего нажатого этажа c0, c1 или c2; пока кабина движется, вызовы не принимаются. Кабина проходит один этаж за такт. После включения кабина стоит на этаже 0.',
  'A lift for three floors. The 2-bit output f is the floor where the car stands (0, 1 or 2), up = 1 while the car moves up, down = 1 while it moves down. When the car stands, on the edge it takes the call from the lowest pressed floor c0, c1 or c2; while it moves, calls are not taken. The car passes one floor per clock. After power-up the car stands on floor 0.',
));

export const SEQ1101_EDITOR = examEditor('arch.m08.x.seq1101', 'arch.m08.x.seq1101', bi(
  'Автомат на каждом фронте такта читает бит со входа x и выдаёт y = 1 на весь следующий период, когда последние четыре прочитанных бита — 1, 1, 0, 1. Последовательности могут перекрываться.',
  'A machine reads a bit from input x on every clock edge and gives y = 1 for the whole next period when the last four bits read are 1, 1, 0, 1. Sequences may overlap.',
));

export const FIX_EDITOR: LogicEditorProps = {
  id: 'arch.m08.x.cnt-fix',
  spec: 'arch.m08.x.cnt-fix',
  start: BROKEN_COUNTER,
  noDemo: true,
  phoneTask: 'sequence',
  palette: ['dff', 'and', 'or', 'not', 'xor', 'const', 'split', 'merge'],
  task: bi(
    'Этот счётчик на 4 бита со сбросом должен прибавлять единицу на каждом фронте такта, но после 2 показывает 7. Пройдите его по тактам кнопкой «Шаг такта», найдите неисправность и почините схему, не собирая её заново.',
    'This 4-bit counter with reset should add one on every clock edge, but after 2 it shows 7. Step through it with the “Clock step” button, find the fault and repair the circuit without building it anew.',
  ),
};

const MACHINES: { id: string; editor: LogicEditorProps; label: ReturnType<typeof bi>; solution: ReturnType<typeof bi> }[] = [
  {
    id: 'lock', editor: LOCK_EDITOR,
    label: bi('Кодовый замок прошёл проверку по всем последовательностям.', 'The code lock passed the check on every sequence.'),
    solution: bi('Автомату нужны четыре состояния, начало, «было a», «было a, b» и «открыто», и для них хватает двух триггеров. Нажатие a ведёт в «было a» из любого состояния, b ведёт из «было a» в «было a, b», из «было a, b» в «открыто», а из остальных в начало; a и b вместе ведут в начало; без нажатий состояние не меняется. Выход open = 1 в состоянии «открыто».', 'Four states: start, “had a”, “had a, b”, “open”; two flip-flops are enough. A press of a leads to “had a” from any state, b leads from “had a” to “had a, b”, from “had a, b” to “open”, and from the others to start; a and b together lead to start; without presses the state does not change. Output open = 1 in the state “open”.'),
  },
  {
    id: 'lift', editor: LIFT_EDITOR,
    label: bi('Лифт прошёл проверку по всем последовательностям.', 'The lift passed the check on every sequence.'),
    solution: bi('Состояние — текущий этаж f и целевой этаж g, по два бита. Когда f = g, на фронте g берёт номер самого нижнего нажатого вызова; иначе f прибавляет или вычитает единицу в сторону g. Выходы: up = 1, когда f < g, down = 1, когда f > g; для трёх этажей сравнение собирается из нескольких вентилей.', 'The state is the current floor f and the target floor g, two bits each. When f = g, on the edge g takes the number of the lowest pressed call; otherwise f adds or subtracts one towards g. The outputs: up = 1 when f < g, down = 1 when f > g; for three floors the comparison takes a few gates.'),
  },
  {
    id: 'seq1101', editor: SEQ1101_EDITOR,
    label: bi('Распознаватель 1101 прошёл проверку по всем последовательностям.', 'The recogniser of 1101 passed the check on every sequence.'),
    solution: bi('Регистр сдвига из четырёх триггеров хранит последние четыре бита, а вентиль И с одним инвертированным входом выдаёт y = q3·q2·¬q1·q0. Можно и через диаграмму из пяти состояний с учётом перекрытий.', 'A shift register of four flip-flops keeps the last four bits, and an AND gate with one inverted input gives y = q3·q2·¬q1·q0. A diagram of five states that accounts for overlaps works too.'),
  },
];

export const FMAX_X: QuizItem = calc('arch.m08.x.fmax', bi(
  'Регистр на триггерах со временем от такта до выхода 0,3 нс передаёт слово через сумматор с критическим путём 2,4 нс и мультиплексор с задержкой 0,5 нс в регистр со временем установки 0,3 нс. Перекоса такта нет. Какая предельная частота такта в мегагерцах?',
  'A register of flip-flops with a clock-to-output time of 0.3 ns passes a word through an adder with a critical path of 2.4 ns and a multiplexer with a delay of 0.5 ns into a register with a setup time of 0.3 ns. There is no clock skew. What is the maximum clock frequency in megahertz?',
), 1000 / 3.5, {
  mistakes: [{ answer: 1000 / 2.9, why: bi('Мультиплексор стоит на том же пути, что и сумматор, и его задержка тоже входит в период.', 'The multiplexer sits on the same path as the adder, and its delay is part of the period too.') }, { answer: 1000 / 3.2, why: bi('Не забыто ли время установки принимающего регистра?', 'Has the setup time of the receiving register been left out?') }],
  explain: bi('Период не короче 0,3 + 2,4 + 0,5 + 0,3 = 3,5 нс, частота не выше 1000 / 3,5 ≈ 286 МГц.', 'The period is at least 0.3 + 2.4 + 0.5 + 0.3 = 3.5 ns, and the frequency at most 1000 / 3.5 ≈ 286 MHz.'),
  concepts: ['arch.max-frequency', 'arch.critical-path'],
});

export const HC74_2V: QuizItem = calc('arch.m08.x.hc74-2v', bi(
  'Этого не было в курсе. Выход одного триггера SN74HC74 подключён прямо ко входу D другого, и оба работают от одного такта при напряжении питания 2 В и температуре 25 °C. Найдите в справочном листе Texas Instruments SCLS094F наибольшую задержку от такта до выхода и время установки данных при 2 В и посчитайте предельную частоту такта в мегагерцах.',
  'This was not in the course. The output of one SN74HC74 flip-flop is wired straight to input D of another, and both run from one clock at a supply voltage of 2 V and 25 °C. Find in the Texas Instruments data sheet SCLS094F the largest clock-to-output delay and the data setup time at 2 V and calculate the maximum clock frequency in megahertz.',
), 1000 / 275, {
  rel: 0.03,
  mistakes: [{ answer: 1000 / 55, why: bi('Это числа для 4,5 В: 35 нс и 20 нс. При 2 В микросхема намного медленнее.', 'These are the figures for 4.5 V: 35 ns and 20 ns. At 2 V the chip is much slower.') }, { answer: 6, why: bi('6 МГц — частота такта из таблицы требований. Задача просит посчитать период из задержки и времени установки.', '6 MHz is the clock frequency from the table of requirements. The task asks to calculate the period from the delay and the setup time.') }],
  explain: bi('При 2 В и 25 °C задержка от такта до выхода не больше 175 нс, а время установки данных 100 нс. Период не короче 275 нс, частота не выше 1000 / 275 ≈ 3,6 МГц.', 'At 2 V and 25 °C the clock-to-output delay is at most 175 ns, and the data setup time is 100 ns. The period is at least 275 ns, and the frequency at most 1000 / 275 ≈ 3.6 MHz.'),
  concepts: ['arch.setup-hold', 'arch.max-frequency'],
});

const tasks: ExamTask[] = [
  ...MACHINES.map((m): ExamTask => ({
    id: `fsm-${m.id}`,
    weight: 45,
    critical: true,
    pool: 'fsm',
    kind: 'real',
    real: {
      prompt: m.editor.task!,
      concepts: ['arch.fsm', 'arch.state-diagram', 'arch.d-flip-flop'],
      goals: [{ id: m.id, label: m.label, on: m.editor.id, check: { when: `logic.passed has '${m.editor.spec}'` } }],
      solution: m.solution,
    },
  })),
  {
    id: 'fix',
    weight: 25,
    kind: 'real',
    real: {
      prompt: FIX_EDITOR.task!,
      concepts: ['arch.counter', 'arch.register'],
      goals: [{ id: 'fix', label: bi('Починенный счётчик прошёл проверку по всем последовательностям.', 'The repaired counter passed the check on every sequence.'), on: FIX_EDITOR.id, check: { when: "logic.passed has 'arch.m08.x.cnt-fix'" } }],
      solution: bi('После 0010 счётчик прыгает в 0111, значит, бит 2 переключился, хотя q0 = 0. Его вентиль исключающего ИЛИ получает q1, а должен получать q1·q0 с выхода вентиля И a1. Достаточно перенести один провод.', 'After 0010 the counter jumps to 0111, so bit 2 toggled although q0 = 0. Its XOR gate gets q1, while it should get q1·q0 from the output of AND gate a1. Moving one wire is enough.'),
    },
  },
  { id: 'fmax', weight: 20, kind: 'quiz', item: FMAX_X },
  { id: 'hc74', weight: 10, beyond: true, kind: 'quiz', item: HC74_2V },
];

const explain: ExamExplain[] = [
  {
    id: 'arch.m08.x-explain-edge',
    prompt: bi('Объясните, почему счётчик нельзя собрать на защёлках D, а на триггерах D можно.', 'Explain why a counter cannot be built from D latches, while it can be built from D flip-flops.'),
    keyPoints: [
      bi('Защёлка прозрачна весь высокий уровень такта, и новое значение успевает пройти через сумматор и снова попасть в защёлку несколько раз.', 'A latch is transparent for the whole high level of the clock, and the new value manages to pass through the adder and back into the latch several times.'),
      bi('Триггер из двух защёлок записывает вход только на фронте: ведущая защёлка закрыта, пока ведомая открыта, поэтому за период счётчик делает один шаг.', 'A flip-flop of two latches stores its input only on the edge: the master latch is closed while the slave is open, so the counter makes one step per period.'),
    ],
  },
  {
    id: 'arch.m08.x-explain-meta',
    prompt: bi('Кнопка приходит в схему в случайный момент относительно такта. Объясните, что может случиться с триггером, который её записывает, и почему.', 'A button enters a circuit at a random moment relative to the clock. Explain what can happen to the flip-flop that stores it, and why.'),
    keyPoints: [
      bi('Если вход меняется внутри окна установки и удержания, защёлка внутри триггера может оказаться в равновесии между 0 и 1.', 'If the input changes inside the setup and hold window, the latch inside the flip-flop may end up in balance between 0 and 1.'),
      bi('Из метастабильного состояния её выводит случайный шум, и сколько это займёт, заранее не сказать; поэтому асинхронный вход пропускают через два триггера подряд.', 'Random noise moves it out of the metastable state, and how long this takes cannot be said in advance; this is why an asynchronous input is passed through two flip-flops in a row.'),
    ],
  },
];

export const EXAM_M08: Exam = {
  id: 'arch.exam.m08',
  block: 'arch',
  title: bi('Экзамен модуля 8', 'Module 8 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы строить схемы с памятью и рассчитывать их такт. Первое задание даёт одно описание автомата из трёх, и его схему вы собираете в редакторе; это задание обязательно, без него экзамен не засчитывается. Во втором задании вы чините сломанный счётчик, в третьем считаете предельную частоту, а четвёртое выходит за пределы курса, и ответ на него есть в справочном листе SN74HC74. В конце вы объясните два вывода модуля своими словами. Чтобы сдать, нужно набрать 70 баллов из 100.',
    'The exam checks whether you can build circuits with memory and calculate their clock. The first task gives one description of a machine out of three, and you build its circuit in the editor; this task is required, and without it the exam does not count. In the second task you repair a broken counter, in the third you calculate the maximum frequency, and the fourth goes beyond the course, with its answer in the SN74HC74 data sheet. At the end you explain two conclusions of the module in your own words. To pass you need 70 points out of 100.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'ti.com'],
  inTab: {
    widget: 'logic.exam',
    props: { editors: { ...Object.fromEntries(MACHINES.map((m) => [`fsm-${m.id}`, m.editor])), fix: FIX_EDITOR } },
  },
  tasks,
  explain,
};

export const M08_EXAMS: Exam[] = [EXAM_M08];
export { MACHINES };
