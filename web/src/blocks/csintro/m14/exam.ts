// The exam of module 14 (csintro.exam.m14): a Turing machine for a new task
// (critical, 30; pool: copy a string, compare two numbers, unary to binary),
// an automaton for a new language (critical, 20), the tape after k steps
// (20, predicted from a Python model of the machine), a question on the
// models of the module (20) and the two-tape machine from the engine's help
// (beyond, 10), plus an "explain" question on the thesis. The machines are
// solved in the mixed exam widget (exam-widget.ts).

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { mcq, options, predict } from '../shared';
import { mixedTab, type ExamEditor } from './exam-widget';
import { TAPE_PROGRAM } from './final';
import { EX_COMPARE, EX_COPY, EX_DFA11, EX_DFA3, EX_TOBIN, EX_TWO_TAPE, type TmTaskSet } from './machines';
import { engineExamTask, tmProps } from './tm';

interface TmExam {
  set: TmTaskSet;
  title: Bi;
  prompt: Bi;
  inputs: string[];
}

const COPY: TmExam = {
  set: EX_COPY,
  title: bi('Копия строки', 'A copy of the string'),
  prompt: bi('Напишите машину Тьюринга, которая превращает строку w из букв a и b в `w#w`, то есть ставит за исходной строкой знак `#` и копию строки, а затем останавливается в конечном состоянии `done`. Из `ab` должно получиться `ab#ab`, а из пустой строки должна получиться строка `#`. Вспомогательные символы можно писать, но после остановки на ленте должен остаться только ответ.', 'Write a Turing machine that turns a string w of the letters a and b into `w#w`, that is, puts the sign `#` and a copy of the string after the original string, and then halts in the final state `done`. `ab` must become `ab#ab`, and the empty string must become `#`. Auxiliary symbols may be written, but after the halt only the answer may be left on the tape.'),
  inputs: ['ab', 'b', ''],
};
const COMPARE: TmExam = {
  set: EX_COMPARE,
  title: bi('Сравнение двух чисел', 'Comparing two numbers'),
  prompt: bi('На ленте записаны два числа в унарной записи через запятую: `111,11` означает 3 и 2. Напишите машину, которая останавливается в принимающем состоянии `yes`, если первое число не меньше второго, и в любом другом состоянии, если меньше. Лента, на которой стоит одна запятая `,`, означает, что оба числа равны нулю.', 'The tape holds two numbers in unary notation separated by a comma: `111,11` means 3 and 2. Write a machine that halts in the accepting state `yes` if the first number is not less than the second and in any other state if it is less. A tape holding only the comma `,` means that both numbers are zero.'),
  inputs: ['111,11', '1,111', ','],
};
const TOBIN: TmExam = {
  set: EX_TOBIN,
  title: bi('Из унарной записи в двоичную', 'From unary to binary'),
  prompt: bi('На ленте записано число n в унарной записи, то есть n единиц, причём n не меньше 1. Напишите машину, которая оставляет на ленте то же число в двоичной записи без ведущих нулей и останавливается в конечном состоянии `done`: из `11111` должно получиться `101`. Заготовка ставит слева от числа знак `#`, за которым удобно вести двоичный счётчик; в конце знак `#` нужно убрать.', 'The tape holds a number n in unary notation, n ones, with n at least 1. Write a machine that leaves the same number on the tape in binary without leading zeros and halts in the final state `done`: `11111` must become `101`. The starter puts the sign `#` to the left of the number, behind which it is convenient to keep a binary counter; the sign `#` has to be removed at the end.'),
  inputs: ['11111', '11', '1'],
};
const DFA3: TmExam = {
  set: EX_DFA3,
  title: bi('Автомат: число букв a делится на 3', 'Automaton: the number of a’s is divisible by 3'),
  prompt: bi('Постройте конечный автомат над буквами a и b, который принимает строку, если число букв a в ней делится на 3 (нуль тоже делится), и отвергает остальные строки.', 'Build a finite automaton over the letters a and b that accepts a string if its number of letters a is divisible by 3 (zero is divisible too) and rejects the other strings.'),
  inputs: ['babaab', 'abab', ''],
};
const DFA11: TmExam = {
  set: EX_DFA11,
  title: bi('Автомат: нет двух единиц подряд', 'Automaton: no two ones in a row'),
  prompt: bi('Постройте конечный автомат над символами 0 и 1, который принимает строку, если в ней нигде не стоят две единицы подряд, и отвергает остальные строки.', 'Build a finite automaton over the symbols 0 and 1 that accepts a string if it nowhere has two ones in a row and rejects the other strings.'),
  inputs: ['1010', '0110', ''],
};
const TWO: TmExam = {
  set: EX_TWO_TAPE,
  title: bi('Машина с двумя лентами', 'A machine with two tapes'),
  prompt: bi('Машин с двумя лентами в курсе не было. По справке движка о машинах с двумя лентами (справочная страница «Turing machine engine: machines with two tapes») напишите машину с двумя лентами, которая принимает строку вида `w#v` из букв a и b, если w и v совпадают, останавливаясь в принимающем состоянии `yes`, и отвергает её, если не совпадают. Строку без знака `#` машина тоже должна отвергнуть.', 'Machines with two tapes were not covered in the course. Using the engine’s help on machines with two tapes (the help page “Turing machine engine: machines with two tapes”), write a two-tape machine that accepts a string of the form `w#v` of the letters a and b if w and v are equal, halting in the accepting state `yes`, and rejects it if they differ. A string without the sign `#` must be rejected too.'),
  inputs: ['ab#ab', 'ab#ba', '#'],
};

const editor = (x: TmExam): ExamEditor => ({ widget: 'tm', props: tmProps(x.set, x) });
const machineTask = (x: TmExam, o: { weight: number; critical?: boolean; beyond?: boolean; pool?: string; concepts: string[] }): ExamTask =>
  engineExamTask('tm', x.set.task.id, x.title, { ...o, prompt: x.prompt });

export const EXAM_QUIZ: QuizItem[] = [
  predict('csintro.exam.m14.e-tape-a', bi('Программа выполняет машину прибавления единицы на входе `1011`, но не больше семи шагов, и печатает ленту и состояние. Что она напечатает?', 'The program runs the increment machine on the input `1011`, but for at most seven steps, and prints the tape and the state. What will it print?'),
    TAPE_PROGRAM('1011', 7),
    { options: options(
      ['1000 carry', bi('Четыре шага уходят на проход по числу, пятый шаг переводит машину в `carry`, а шестой и седьмой превращают две последние единицы в нули. До нуля во второй цифре числа машина ещё не дошла.', 'Four steps go to passing over the number, the fifth step moves the machine into `carry`, and the sixth and seventh turn the two last ones into zeros. The machine has not yet reached the zero in the second digit.')],
      ['1100 done', bi('Такой ответ появится на ленте только после восьми шагов, а программа останавливает машину после седьмого.', 'This answer appears on the tape only after eight steps, while the program stops the machine after the seventh.')],
      ['1010 carry', bi('За два шага `carry` превращает в нули обе последние единицы, а не одну.', 'In two steps `carry` turns both last ones into zeros, not one.')],
    ), concepts: ['csintro.turing-machine', 'csintro.configuration'] }),
  predict('csintro.exam.m14.e-tape-b', bi('Программа выполняет машину прибавления единицы на входе `110`, но не больше шести шагов, и печатает ленту и состояние. Что она напечатает?', 'The program runs the increment machine on the input `110`, but for at most six steps, and prints the tape and the state. What will it print?'),
    TAPE_PROGRAM('110', 6),
    { options: options(
      ['111 done', bi('Три шага проходят по числу, четвёртый переводит машину в `carry`, пятый пишет единицу на место нуля и переводит машину в `done`. На шестом шаге правила нет, и цикл прерывается.', 'Three steps pass over the number, the fourth moves the machine into `carry`, the fifth writes a one in place of the zero and moves the machine into `done`. On the sixth step there is no rule, and the loop breaks off.')],
      ['1000 done', bi('Так было бы на входе `111`; здесь последняя цифра нуль, и переноса нет.', 'That would happen on the input `111`; here the last digit is zero, and there is no carry.')],
      ['110 carry', bi('В состоянии `carry` на нуле машина сразу пишет единицу и заканчивает работу.', 'In the state `carry` on a zero the machine writes a one at once and finishes.')],
    ), concepts: ['csintro.turing-machine', 'csintro.halt'] }),
  mcq('csintro.exam.m14.e-model-a', bi('Нужно проверять, что в строке из `(` и `)` скобки сбалансированы, а строки могут быть любой длины. Какая модель из модуля для этого достаточна и самая простая?', 'You need to check that the brackets in a string of `(` and `)` are balanced, and the strings may be of any length. Which model of the module is sufficient and the simplest for this?'),
    options(
      [bi('Машина Тьюринга', 'A Turing machine'), bi('Для проверки нужна память, которая растёт вместе со входом: у автомата такой памяти нет, а у машины Тьюринга её даёт лента.', 'The check needs memory that grows with the input: an automaton has no such memory, and the tape gives it to a Turing machine.')],
      [bi('Конечный автомат с большим числом состояний', 'A finite automaton with many states'), bi('Любой автомат с k состояниями ошибается на строках с больше чем k открытыми скобками.', 'Any automaton with k states is wrong on strings with more than k open brackets.')],
      [bi('Только универсальная машина Тьюринга', 'Only the universal Turing machine'), bi('Хватит обычной машины Тьюринга с подходящей таблицей.', 'An ordinary Turing machine with a suitable table is enough.')],
    ), { concepts: ['csintro.finite-automaton', 'csintro.turing-machine'] }),
  mcq('csintro.exam.m14.e-model-b', bi('Универсальная машина тратит сотни шагов на один шаг моделируемой машины. Что это говорит о полноте по Тьюрингу языка Python, интерпретатор которого тоже медленнее программы, выполняемой без посредника?', 'The universal machine spends hundreds of steps on one step of the simulated machine. What does this say about the Turing completeness of Python, whose interpreter is also slower than a program run without an intermediary?'),
    options(
      [bi('Ничего не отнимает: полнота говорит о том, что можно вычислить, а не о скорости', 'It takes nothing away: completeness is about what can be computed, not about speed'), bi('Верно: медленный посредник вычисляет то же самое, что и программа без посредника.', 'Right: a slow intermediary computes the same things as a program without one.')],
      [bi('Python не полон по Тьюрингу, раз он медленнее', 'Python is not Turing complete, since it is slower'), bi('Скорость к полноте по Тьюрингу не относится: медленный язык вычисляет всё то же, что и быстрый.', 'Speed has nothing to do with Turing completeness: a slow language computes everything a fast one does.')],
      [bi('Полнота зависит от того, насколько быстрый процессор', 'Completeness depends on how fast the processor is'), bi('Полнота по Тьюрингу описывает, что система может выполнить при неограниченной памяти, и от быстродействия процессора не зависит.', 'Turing completeness describes what a system can run given unlimited memory, and it does not depend on the speed of the processor.')],
    ), { concepts: ['csintro.universal-turing-machine', 'csintro.turing-completeness'] }),
];

const quizTask = (id: string, pool: string, weight: number): ExamTask => ({ id, weight, pool, kind: 'quiz', item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M14: Exam = {
  id: 'csintro.exam.m14',
  block: 'csintro',
  title: bi('Экзамен модуля 14', 'Module 14 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы написать машину Тьюринга и конечный автомат для новой задачи, проследить работу машины по шагам и отличить, что может каждая модель. Машины строятся в блоках над списком заданий, а проверка прогоняет их на скрытых лентах, часть которых выбрана случайно, поэтому машина, подогнанная под пример, не пройдёт. Одно задание выходит за пределы курса: его нужно решить по справке движка. Машина Тьюринга и автомат обязательны: без них экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can write a Turing machine and a finite automaton for a new task, follow a machine step by step and tell what each model can do. The machines are built in the blocks above the list of tasks, and the check runs them on hidden tapes, some of them chosen at random, so a machine fitted to an example will not pass. One task goes beyond the course: you solve it from the engine’s help. The Turing machine and the automaton are required: without them the exam does not count, even if the other tasks are solved. To pass you need 70 points out of 100.'),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['damn.academy'],
  inTab: mixedTab(Object.fromEntries([COPY, COMPARE, TOBIN, DFA3, DFA11, TWO].map((x) => [x.set.task.id, editor(x)]))),
  tasks: [
    machineTask(COPY, { weight: 30, critical: true, pool: 'machine', concepts: ['csintro.turing-machine'] }),
    machineTask(COMPARE, { weight: 30, critical: true, pool: 'machine', concepts: ['csintro.turing-machine'] }),
    machineTask(TOBIN, { weight: 30, critical: true, pool: 'machine', concepts: ['csintro.turing-machine'] }),
    machineTask(DFA3, { weight: 20, critical: true, pool: 'automaton', concepts: ['csintro.finite-automaton'] }),
    machineTask(DFA11, { weight: 20, critical: true, pool: 'automaton', concepts: ['csintro.finite-automaton'] }),
    quizTask('csintro.exam.m14.e-tape-a', 'tape', 20),
    quizTask('csintro.exam.m14.e-tape-b', 'tape', 20),
    quizTask('csintro.exam.m14.e-model-a', 'model', 20),
    quizTask('csintro.exam.m14.e-model-b', 'model', 20),
    machineTask(TWO, { weight: 10, beyond: true, concepts: ['csintro.turing-machine'] }),
  ],
  explain: [
    {
      id: 'csintro.m14.x-thesis',
      prompt: bi('Коллега говорит: «Тезис Чёрча — Тьюринга давно пора доказать, а квантовые компьютеры его вообще опровергли». Объясните, что утверждает тезис, почему его нельзя доказать и опровергают ли его квантовые компьютеры.', 'A colleague says: “It is high time the Church–Turing thesis was proved, and quantum computers have refuted it anyway.” Explain what the thesis claims, why it cannot be proved and whether quantum computers refute it.'),
      keyPoints: [
        bi('Тезис утверждает, что всё, что можно вычислить механически, по точным правилам, вычисляет машина Тьюринга.', 'The thesis claims that everything that can be computed mechanically, by precise rules, is computed by a Turing machine.'),
        bi('Его нельзя доказать, потому что понятие «вычислимо механически» интуитивное и математического определения не имеет; тезис подтверждают равносильность определений 1936 года и отсутствие контрпримеров.', 'It cannot be proved because “computable mechanically” is an intuitive notion without a mathematical definition; the thesis is supported by the equivalence of the definitions of 1936 and the absence of counterexamples.'),
        bi('Тезис ничего не говорит о скорости вычислений.', 'The thesis says nothing about the speed of computation.'),
        bi('Квантовые компьютеры ускоряют некоторые задачи, но не вычисляют функций, которых не вычисляет машина Тьюринга, поэтому тезис не опровергают.', 'Quantum computers speed up some problems but compute no functions a Turing machine does not compute, so they do not refute the thesis.'),
      ],
    },
  ],
};
