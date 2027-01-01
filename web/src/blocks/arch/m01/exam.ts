// The exam of module 1 (plan §6, module 1): say on which level of the ladder
// a failure happens (one situation of six, with a written explanation
// checked against key points), build OR from two keys in the circuit editor
// (critical), and, beyond the course, find in the Linux kernel documentation
// what the ERR row of /proc/interrupts counts.

import { bi, fmt, t, type Bi } from '../../../core/i18n';
import type { Exam, ExamExplain, ExamTask, QuizItem } from '../../../core/types';
import type { LogicEditorProps } from '../../../engine/logic/editor/widget';
import { mcq, options } from '../../csintro/shared';
import { LEVELS, type LevelId } from './levels';
import { M01_OR_START } from './logic-specs';

const LEVEL_IDS: LevelId[] = ['l5', 'l4', 'l3', 'l2', 'l1', 'l0'];
const name = (id: LevelId): Bi => {
  const l = LEVELS.find((x) => x.id === id)!;
  return fmt(bi('Уровень {n}: {name}', 'Level {n}: {name}'), { n: l.n, name: t(l.name) });
};

interface Situation {
  id: string;
  level: LevelId;
  text: Bi;
  why: Bi;
  keyPoints: Bi[];
}

const SITUATIONS: Situation[] = [
  {
    id: 'typo', level: 'l5',
    text: bi('Программист написал на языке C `totl = total + price;`, и компилятор отказался переводить программу: переменной `totl` нет.', 'A programmer wrote `totl = total + price;` in C, and the compiler refused to translate the program: there is no variable `totl`.'),
    why: bi('Ошибку нашёл компилятор, когда переводил текст уровня 5: до процессора программа не дошла.', 'The compiler found the mistake while translating the level 5 text: the program never reached the processor.'),
    keyPoints: [bi('Ошибка в тексте на языке программирования, уровень 5.', 'The mistake is in the programming language text, level 5.'), bi('Её находит компилятор при трансляции, до запуска программы.', 'The compiler finds it during translation, before the program runs.')],
  },
  {
    id: 'operand', level: 'l4',
    text: bi('В файле на языке ассемблера написано `add a2, a3`, и ассемблер сообщил, что у команды не хватает третьего регистра.', 'A file in assembly language says `add a2, a3`, and the assembler reported that the instruction lacks a third register.'),
    why: bi('Ассемблер не смог перевести строку уровня 4 в машинное слово.', 'The assembler could not translate the level 4 line into a machine word.'),
    keyPoints: [bi('Ошибка в строке языка ассемблера, уровень 4.', 'The mistake is in an assembly language line, level 4.'), bi('Её находит ассемблер при трансляции в машинное слово.', 'The assembler finds it while translating into a machine word.')],
  },
  {
    id: 'file', level: 'l3',
    text: bi('Программа попросила операционную систему открыть файл `prices.txt`, которого нет, и система вернула ей код ошибки.', 'A program asked the operating system to open the file `prices.txt`, which does not exist, and the system returned an error code.'),
    why: bi('Открытие файла — услуга машины операционной системы: команду выполнила сама система и сама же сообщила об ошибке.', 'Opening a file is a service of the operating system machine: the system carried out the command itself and reported the error itself.'),
    keyPoints: [bi('Открытие файла — команда уровня 3, которую исполняет операционная система.', 'Opening a file is a level 3 command that the operating system carries out.'), bi('Процессор и схемы при этом работают правильно.', 'The processor and the circuits work correctly meanwhile.')],
  },
  {
    id: 'opcode', level: 'l2',
    text: bi('Процессор прочитал из памяти 32-битное слово, код операции в котором не соответствует ни одной команде его системы команд, и остановил программу с ошибкой «недопустимая команда».', 'The processor read a 32-bit word from memory whose opcode matches no instruction of its instruction set and stopped the program with an “illegal instruction” error.'),
    why: bi('Процессор не смог исполнить слово уровня 2: такой команды в его языке нет.', 'The processor could not carry out the level 2 word: its language has no such instruction.'),
    keyPoints: [bi('Машинное слово — язык уровня 2, системы команд.', 'The machine word is the language of level 2, the instruction set.'), bi('Процессор не знает такого кода операции и не может его исполнить.', 'The processor does not know this opcode and cannot carry it out.')],
  },
  {
    id: 'pc', level: 'l1',
    text: bi('В схеме управления нового процессора ошибка проекта: после каждой команды счётчик команд прибавляет 2 вместо 4, и процессор читает половины команд.', 'The control circuit of a new processor has a design mistake: after each instruction the instruction counter adds 2 instead of 4, and the processor reads halves of instructions.'),
    why: bi('Шаги внутри процессора, в том числе увеличение счётчика команд, — это уровень 1, микроархитектура.', 'The steps inside the processor, including advancing the instruction counter, are level 1, the microarchitecture.'),
    keyPoints: [bi('Ошибка в шагах, которыми процессор исполняет команды, уровень 1.', 'The mistake is in the steps by which the processor carries out instructions, level 1.'), bi('Программы и машинные слова правильные, неверно их исполнение.', 'The programs and machine words are correct; their execution is wrong.')],
  },
  {
    id: 'carry', level: 'l0',
    text: bi('В одной схеме разряда складывающего блока дефект: она никогда не передаёт перенос в следующий разряд, и 120 + 45 даёт не 165, а другое число.', 'One digit circuit of the adding block has a defect: it never passes a carry into the next digit, and 120 + 45 gives another number instead of 165.'),
    why: bi('Схема разряда собрана из логических элементов: это уровень 0, цифровая логика.', 'A digit circuit is built of logic elements: this is level 0, digital logic.'),
    keyPoints: [bi('Сломана схема из логических элементов, уровень 0.', 'A circuit of logic elements is broken, level 0.'), bi('Все уровни выше получают неверную сумму, хотя сами работают правильно.', 'All the levels above get a wrong sum, although they work correctly themselves.')],
  },
];

const levelQuestion = (s: Situation): QuizItem => {
  const others = LEVEL_IDS.filter((l) => l !== s.level);
  return mcq(
    `arch.m01.x.${s.id}`,
    fmt(bi('{s} На каком уровне лестницы случился сбой?', '{s} On which level of the ladder did the failure happen?'), { s: t(s.text) }),
    options([name(s.level), s.why], ...others.map((l) => [name(l), s.why] as [Bi, Bi])),
    { concepts: ['arch.tanenbaum-levels', 'arch.abstraction-level'] },
  );
};

export const OR_EXAM_EDITOR: LogicEditorProps = {
  id: 'arch.m01.or-exam',
  spec: 'arch.m01.or-keys',
  start: M01_OR_START,
  look: 'keys',
  noDemo: true,
  task: bi('Поставьте между батареей и лампой два ключа так, чтобы лампа горела, если нажата хотя бы одна из кнопок A и B.', 'Place two keys between the battery and the lamp so that the lamp lights when at least one of the buttons A and B is pressed.'),
};

const ERR: QuizItem = mcq(
  'arch.m01.x.err',
  bi('Этого не было в курсе. В таблице `/proc/interrupts` есть строка `ERR`. Что она считает, по документации ядра Linux, раздел «The /proc Filesystem»?', 'This was not in the course. The `/proc/interrupts` table has an `ERR` line. What does it count, according to the Linux kernel documentation, section “The /proc Filesystem”?'),
  options(
    [bi('Ошибки на шине IO-APIC, которая соединяет процессоры многопроцессорной системы', 'Errors on the IO-APIC bus, which connects the CPUs of a multiprocessor system'), bi('Так и написано в разделе 1.2 «Kernel data».', 'That is what section 1.2 “Kernel data” says.')],
    [bi('Неверно набранные команды в терминале', 'Mistyped commands in the terminal'), bi('Ошибки набора ядро не считает: оно не знает, какую команду вы хотели набрать.', 'The kernel does not count typing mistakes: it does not know which command you meant to type.')],
    [bi('Прерывания, которые процессор не успел обработать', 'Interrupts the processor did not manage to handle'), bi('Документация говорит о другом: об ошибках на шине, по которой идут прерывания.', 'The documentation says something else: errors on the bus interrupts travel along.')],
    [bi('Программы, завершившиеся с ошибкой', 'Programs that ended with an error'), bi('Таблица прерываний не считает завершения программ.', 'The interrupt table does not count how programs end.')],
  ),
  { concepts: ['arch.interrupt-idea'] },
);

const tasks: ExamTask[] = [
  ...SITUATIONS.map((s): ExamTask => ({ id: `level-${s.id}`, weight: 50, pool: 'level', kind: 'quiz', item: levelQuestion(s) })),
  {
    id: 'or-keys',
    weight: 40,
    critical: true,
    kind: 'real',
    real: {
      prompt: OR_EXAM_EDITOR.task!,
      concepts: ['arch.switch', 'arch.gate-idea'],
      goals: [{ id: 'or-keys', label: bi('Схема прошла проверку по спецификации «лампа горит, если нажата любая кнопка».', 'The circuit passed the check against the spec “the lamp lights when either button is pressed”.'), on: OR_EXAM_EDITOR.id, check: { when: "logic.passed has 'arch.m01.or-keys'" } }],
      solution: bi('Два ключа ставятся рядом: контакты обоих соединяют батарею с лампой, кнопка A управляет первым ключом, кнопка B вторым. Ток доходит до лампы через любой замкнутый ключ.', 'The two keys are placed side by side: the contacts of both join the battery to the lamp, button A controls the first key and button B the second. Current reaches the lamp through either closed key.'),
    },
  },
  { id: 'err', weight: 10, beyond: true, kind: 'quiz', item: ERR },
];

const explain: ExamExplain[] = SITUATIONS.map((s) => ({
  id: `arch.m01.x-explain-${s.id}`,
  pool: 'level',
  prompt: fmt(bi('{s} Объясните, на каком уровне случился сбой и почему уровни выше и ниже в нём не виноваты.', '{s} Explain on which level the failure happened and why the levels above and below are not to blame.'), { s: t(s.text) }),
  keyPoints: s.keyPoints,
}));

export const EXAM_M01: Exam = {
  id: 'arch.exam.m01',
  block: 'arch',
  title: bi('Экзамен модуля 1', 'Module 1 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы найти уровень, на котором случился сбой, и собрать логический элемент из ключей. Первое задание даёт одну ситуацию из шести: выберите уровень, а в конце объясните свой выбор своими словами. Во втором задании вы собираете схему в редакторе, и оно обязательно: без него экзамен не засчитывается. Третье задание выходит за пределы курса, его вы решаете по документации ядра Linux. Чтобы сдать, нужно набрать 70 баллов из 100.',
    'The exam checks whether you can find the level on which a failure happened and build a logic element from keys. The first task gives one situation of six: choose the level, and at the end explain your choice in your own words. In the second task you build a circuit in the editor, and it is required: without it the exam does not count. The third task goes beyond the course, and you solve it from the Linux kernel documentation. To pass you need 70 points out of 100.',
  ),
  minutes: 30,
  pass: 0.7,
  allowedDocs: ['damn.academy', 'docs.kernel.org'],
  inTab: { widget: 'logic.exam', props: { editors: { 'or-keys': OR_EXAM_EDITOR } } },
  tasks,
  explain,
};

export const M01_EXAMS: Exam[] = [EXAM_M01];
export { SITUATIONS };
