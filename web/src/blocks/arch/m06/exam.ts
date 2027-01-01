// The exam of module 6 (plan §6, module 6): build a circuit from a rule
// written in words (one of three, critical, checked by the logic engine),
// build segment c of the decimal display within three gates (the Karnaugh
// map task), find the critical path of a circuit, and, beyond the course,
// read Shannon's 1938 notation, where a series connection is a sum.

import { bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, QuizItem } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { mcq, options } from '../m02/kit';

const examEditor = (id: string, spec: string, task: ReturnType<typeof bi>): LogicEditorProps => ({
  id, spec, task, noDemo: true, phoneTask: 'table', palette: ['and', 'or', 'not', 'nand', 'nor', 'xor'],
});

export const ALARM_EDITOR = examEditor('arch.m06.x.alarm', 'arch.m06.alarm', bi(
  'Сигнализация склада: сирена siren должна включаться, когда охрана включена (g = 1) и открыта дверь (d = 1) или окно (w = 1), а также всегда, когда нажата тревожная кнопка (p = 1).',
  'A warehouse alarm: siren must turn on when the guard is armed (g = 1) and the door (d = 1) or the window (w = 1) is open, and always when the panic button is pressed (p = 1).',
));

export const MAJORITY_EDITOR = examEditor('arch.m06.x.majority', 'arch.m06.majority', bi(
  'Три датчика давления a, b и c голосуют: выход y должен быть 1, когда единицу показывают хотя бы два датчика из трёх, чтобы один сломанный датчик не решал за всех.',
  'Three pressure sensors a, b and c vote: output y must be 1 when at least two sensors of three show 1, so that one broken sensor does not decide for all.',
));

export const PARITY3_EDITOR = examEditor('arch.m06.x.parity3', 'arch.m06.parity3', bi(
  'Проверка передачи: выход odd должен быть 1, когда среди трёх битов a, b и c нечётное число единиц.',
  'A transmission check: output odd must be 1 when the three bits a, b and c hold an odd number of ones.',
));

export const SEG_C_EDITOR: LogicEditorProps = {
  id: 'arch.m06.x.seg-c',
  spec: 'arch.m06.seg-c',
  noDemo: true,
  phoneTask: 'table',
  palette: ['and', 'or', 'not'],
  task: bi(
    'Соберите схему сегмента c десятичного индикатора, правого нижнего, не больше чем из трёх вентилей с двумя входами. Сегмент c горит на всех цифрах от 0 до 9, кроме 2; коды 10–15 не приходят.',
    'Build the circuit of segment c of the decimal display, the lower right one, from at most three gates of two inputs. Segment c lights on every digit from 0 to 9 except 2; the codes 10–15 never come.',
  ),
};

const RULES: { id: string; editor: LogicEditorProps; label: ReturnType<typeof bi>; solution: ReturnType<typeof bi> }[] = [
  {
    id: 'alarm', editor: ALARM_EDITOR,
    label: bi('Схема сигнализации прошла проверку по всем 16 строкам.', 'The alarm circuit passed the check on all 16 rows.'),
    solution: bi('siren = g·(d + w) + p: вентиль ИЛИ объединяет дверь и окно, вентиль И пропускает их только при включённой охране, а второй вентиль ИЛИ добавляет тревожную кнопку.', 'siren = g·(d + w) + p: an OR gate joins the door and the window, an AND gate passes them only when the guard is armed, and a second OR gate adds the panic button.'),
  },
  {
    id: 'majority', editor: MAJORITY_EDITOR,
    label: bi('Схема голосования прошла проверку по всем 8 строкам.', 'The voting circuit passed the check on all 8 rows.'),
    solution: bi('y = a·b + a·c + b·c: три вентиля И проверяют каждую пару датчиков, вентиль ИЛИ выдаёт 1, если согласна хоть одна пара.', 'y = a·b + a·c + b·c: three AND gates check each pair of sensors, and an OR gate gives 1 if any pair agrees.'),
  },
  {
    id: 'parity3', editor: PARITY3_EDITOR,
    label: bi('Схема чётности прошла проверку по всем 8 строкам.', 'The parity circuit passed the check on all 8 rows.'),
    solution: bi('odd = a ⊕ b ⊕ c: два вентиля исключающего ИЛИ, первый складывает a и b, второй добавляет c.', 'odd = a ⊕ b ⊕ c: two XOR gates, the first combines a and b, the second adds c.'),
  },
];

const CRIT_PATH: QuizItem = mcq(
  'arch.m06.x.crit',
  bi(
    'В схеме вход a идёт через вентиль НЕ с задержкой 1 в вентиль И с задержкой 2, вход b идёт прямо в тот же вентиль И, а выход вентиля И вместе со входом c идёт в вентиль ИЛИ с задержкой 2. Через какое время после смены входа выход схемы гарантированно установится?',
    'In a circuit input a goes through a NOT gate with delay 1 into an AND gate with delay 2, input b goes straight into the same AND gate, and the output of the AND gate together with input c goes into an OR gate with delay 2. How long after an input changes is the circuit’s output sure to settle?',
  ),
  options(
    ['5', bi('Критический путь идёт от a через НЕ, И и ИЛИ: 1 + 2 + 2 = 5, а остальные пути короче.', 'The critical path goes from a through NOT, AND and OR: 1 + 2 + 2 = 5, and the other paths are shorter.')],
    ['2', bi('Это только путь от c через один вентиль ИЛИ, а выход ждёт самого медленного пути.', 'That is only the path from c through one OR gate, while the output waits for the slowest path.')],
    ['4', bi('Это путь от b через И и ИЛИ; путь от a длиннее на задержку инвертора.', 'That is the path from b through AND and OR; the path from a is longer by the inverter delay.')],
    ['9', bi('Задержки складываются вдоль одного пути, а не по всем вентилям схемы сразу.', 'Delays add up along one path, not over every gate of the circuit at once.')],
  ),
  { concepts: ['arch.critical-path', 'arch.propagation-delay'], slot: 2 },
);

const HINDRANCE: QuizItem = mcq(
  'arch.m06.x.hindrance',
  bi(
    'Этого не было в курсе. В статье 1938 года «A Symbolic Analysis of Relay and Switching Circuits» Шеннон обозначает каждый контакт не проводимостью, а «сопротивлением» (hindrance): 0 значит замкнутую цепь, 1 разомкнутую. Какой знак он ставит между двумя контактами, соединёнными последовательно?',
    'This was not in the course. In the 1938 paper “A Symbolic Analysis of Relay and Switching Circuits” Shannon denotes each contact not by its conductance but by its hindrance: 0 means a closed circuit, 1 an open one. Which sign does he put between two contacts connected in series?',
  ),
  options(
    [bi('Плюс: X + Y', 'A plus: X + Y'), bi('Последовательная цепь разомкнута, если разомкнут хоть один контакт, то есть её сопротивление равно 1, когда X = 1 или Y = 1. Поэтому у Шеннона последовательное соединение — сумма, а параллельное — произведение.', 'A series circuit is open if at least one contact is open, so its hindrance is 1 when X = 1 or Y = 1. This is why in Shannon a series connection is a sum and a parallel one a product.')],
    [bi('Точку: X·Y', 'A dot: X·Y'), bi('Так обозначают последовательное соединение сегодня, когда 1 значит замкнутую цепь. У Шеннона значения обратные, и знаки меняются местами по закону де Моргана.', 'This is today’s notation, where 1 means a closed circuit. In Shannon the values are reversed, and the signs swap by De Morgan’s law.')],
    [bi('Знак отрицания: ¬X·¬Y', 'A negation: ¬X·¬Y'), bi('Отрицание у Шеннона обозначает размыкающий контакт, а не способ соединения.', 'In Shannon a negation denotes a break contact, not a way of connecting.')],
    [bi('Исключающее ИЛИ: X ⊕ Y', 'XOR: X ⊕ Y'), bi('Последовательная цепь разомкнута и тогда, когда разомкнуты оба контакта, а исключающее ИЛИ дало бы 0.', 'A series circuit is open also when both contacts are open, while XOR would give 0.')],
  ),
  { concepts: ['arch.shannon-thesis', 'arch.de-morgan'], slot: 0 },
);

const tasks: ExamTask[] = [
  ...RULES.map((r): ExamTask => ({
    id: `rule-${r.id}`,
    weight: 45,
    critical: true,
    pool: 'rule',
    kind: 'real',
    real: {
      prompt: r.editor.task!,
      concepts: ['arch.truth-table', 'arch.not-and-or', 'arch.sum-of-products'],
      goals: [{ id: r.id, label: r.label, on: r.editor.id, check: { when: `logic.passed has '${r.editor.spec}'` } }],
      solution: r.solution,
    },
  })),
  {
    id: 'seg-c',
    weight: 25,
    kind: 'real',
    real: {
      prompt: SEG_C_EDITOR.task!,
      concepts: ['arch.karnaugh-map', 'arch.boolean-algebra'],
      goals: [{ id: 'seg-c', label: bi('Схема сегмента c прошла проверку по кодам 0–9 и уложилась в три вентиля.', 'The circuit of segment c passed the check on the codes 0–9 and fits in three gates.'), on: SEG_C_EDITOR.id, check: { when: "logic.passed has 'arch.m06.seg-c'" } }],
      solution: bi('На карте Карно единицы вместе с клетками × кодов 10–15 складываются в три большие группы: столбцы с b0 = 1, строки с b2 = 1 и столбцы с b1 = 0. Отсюда c = b0 + ¬b1 + b2: один вентиль НЕ и два вентиля ИЛИ.', 'On the Karnaugh map the ones together with the × cells of the codes 10–15 form three large groups: the columns with b0 = 1, the rows with b2 = 1 and the columns with b1 = 0. Hence c = b0 + ¬b1 + b2: one NOT gate and two OR gates.'),
    },
  },
  { id: 'crit', weight: 20, kind: 'quiz', item: CRIT_PATH },
  { id: 'hindrance', weight: 10, beyond: true, kind: 'quiz', item: HINDRANCE },
];

const explain: ExamExplain[] = [
  {
    id: 'arch.m06.x-explain-nand',
    prompt: bi('Объясните, почему из одних вентилей НЕ-И можно собрать любую логическую схему.', 'Explain why any logic circuit can be built from NAND gates alone.'),
    keyPoints: [
      bi('Любую таблицу истинности можно записать суммой произведений из НЕ, И и ИЛИ.', 'Any truth table can be written as a sum of products of NOT, AND and OR.'),
      bi('НЕ получается из НЕ-И с соединёнными входами, И — из НЕ-И и НЕ, а ИЛИ — по закону де Моргана из НЕ-И с отрицаниями на входах.', 'NOT comes from a NAND with joined inputs, AND from a NAND and a NOT, and OR by De Morgan’s law from a NAND with negated inputs.'),
    ],
  },
  {
    id: 'arch.m06.x-explain-glitch',
    prompt: bi('Схема y = A·B + ¬A·C при B = C = 1 иногда выдаёт короткий ноль, хотя по таблице выход всегда равен единице. Объясните, откуда он берётся и как от него избавиться.', 'The circuit y = A·B + ¬A·C with B = C = 1 sometimes gives a short 0, although by the table the output is always 1. Explain where it comes from and how to get rid of it.'),
    keyPoints: [
      bi('Путь через инвертор длиннее: когда A падает, слагаемое A·B гаснет раньше, чем ¬A·C успевает загореться.', 'The path through the inverter is longer: when A falls, the product A·B goes to 0 before ¬A·C manages to become 1.'),
      bi('Лишнее слагаемое B·C не меняет таблицу и держит выход в единице во время перехода.', 'The redundant product B·C does not change the table and holds the output at 1 during the transition.'),
    ],
  },
];

export const EXAM_M06: Exam = {
  id: 'arch.exam.m06',
  block: 'arch',
  title: bi('Экзамен модуля 6', 'Module 6 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы превращать правило в схему и делать схему короче и быстрее. Первое задание даёт одно правило из трёх, записанное словами, и его схему вы собираете в редакторе; это задание обязательно, без него экзамен не засчитывается. Во втором задании вы упрощаете сегмент индикатора по карте Карно, в третьем находите критический путь, а четвёртое выходит за пределы курса, и ответ на него есть в статье Шеннона 1938 года. В конце вы объясните два вывода модуля своими словами. Чтобы сдать, нужно набрать 70 баллов из 100.',
    'The exam checks whether you can turn a rule into a circuit and make a circuit smaller and faster. The first task gives one rule of three written in words, and you build its circuit in the editor; this task is required, and without it the exam does not count. In the second task you simplify a display segment with a Karnaugh map, in the third you find the critical path, and the fourth goes beyond the course, with its answer in Shannon’s 1938 paper. At the end you explain two conclusions of the module in your own words. To pass you need 70 points out of 100.',
  ),
  minutes: 40,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'archive.org', 'cs.virginia.edu', 'dspace.mit.edu'],
  inTab: {
    widget: 'logic.exam',
    props: { editors: { ...Object.fromEntries(RULES.map((r) => [`rule-${r.id}`, r.editor])), 'seg-c': SEG_C_EDITOR } },
  },
  tasks,
  explain,
};

export const M06_EXAMS: Exam[] = [EXAM_M06];
export { CRIT_PATH, HINDRANCE, RULES };
