// The exam of module 15 (csintro.exam.m15): the proof of the undecidability
// of the halting problem put in order (critical, 30; two wordings), a
// reduction for a new property of programs (critical, 20), a program that
// fools a planted analyser (20, judged by the layer csintro.halting in the
// mixed exam widget), the diagonal and the busy beaver (20) and a
// recognizable language from the engine's help (beyond, 10), plus the
// "explain" question that asks for the whole proof with its key points.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTask, mcq, options } from '../shared';
import { codeEditor, mixedTab } from '../m14/exam-widget';
import { PROOF_ORDER } from './l2-halting-problem';
import { EX_FOOL_A, EX_FOOL_B } from './tasks';

export const EXAM_QUIZ: QuizItem[] = [
  { ...PROOF_ORDER, id: 'csintro.exam.m15.e-proof-a' },
  {
    id: 'csintro.exam.m15.e-proof-b',
    kind: 'order',
    prompt: bi('Расставьте шаги доказательства того, что никакая машина Тьюринга не решает проблему остановки, в правильном порядке. Через ⟨M⟩ обозначена запись машины M на ленте.', 'Put the steps of the proof that no Turing machine solves the halting problem in the right order. ⟨M⟩ denotes the record of a machine M on the tape.'),
    steps: [
      { id: 'assume', text: bi('Допустим, машина H по паре (⟨M⟩, w) всегда останавливается и отвечает, остановится ли M на входе w', 'Suppose a machine H, given a pair (⟨M⟩, w), always halts and answers whether M halts on input w') },
      { id: 'build', text: bi('Построим машину D: на входе ⟨M⟩ она запускает H на (⟨M⟩, ⟨M⟩) и делает обратное ответу', 'Build a machine D: on input ⟨M⟩ it runs H on (⟨M⟩, ⟨M⟩) and does the opposite of the answer') },
      { id: 'self', text: bi('Подадим машине D её собственную запись ⟨D⟩', 'Give the machine D its own record ⟨D⟩') },
      { id: 'cases', text: bi('Если D останавливается на ⟨D⟩, H ответила «остановится», и D должна была зациклиться; если D не останавливается, то H ответила «нет», и D должна была остановиться', 'If D halts on ⟨D⟩, H answered “halts”, and D should have looped; if it does not halt, H answered “no”, and D should have halted') },
      { id: 'end', text: bi('Оба случая противоречивы, значит, машины H не существует', 'Both cases are contradictory, so the machine H does not exist') },
    ],
    concepts: ['csintro.halting-problem', 'csintro.self-reference', 'csintro.undecidable'],
  } as QuizItem,
  mcq('csintro.exam.m15.e-reduce-a', bi('Нужно доказать, что задача «запишет ли программа хоть что-нибудь в файл» неразрешима. Какое построение подходит?', 'You need to prove that the problem “will the program ever write anything to a file” is undecidable. Which construction fits?'),
    options(
      [bi('По любой программе src построить новую: выполнить src, запретив ей запись в файлы, а затем записать строку в файл', 'From any program src build a new one: run src with writing to files forbidden, then write a line to a file'), bi('Новая программа пишет в файл тогда и только тогда, когда src останавливается, и проверка записи решила бы проблему остановки.', 'The new program writes to a file if and only if src halts, and a check for writing would solve the halting problem.')],
      [bi('По проверке записи построить проверку остановки нельзя, поэтому задача разрешима', 'A halting check cannot be built from a writing check, so the problem is decidable'), bi('Построить проверку остановки из проверки записи можно, и такое построение доказывает неразрешимость.', 'A halting check can be built from a writing check, and that construction is what proves undecidability.')],
      [bi('Прочитать текст программы и найти вызов `open` с режимом записи', 'Read the text of the program and look for a call of `open` with the write mode'), bi('Вызов `open` может никогда не выполниться: наличие вызова — свойство текста, а вопрос задан о поведении программы.', 'The call may never execute: the presence of a call is a property of the text, while the question is about the behaviour of the program.')],
    ), { concepts: ['csintro.reduction-undecidability'] }),
  mcq('csintro.exam.m15.e-reduce-b', bi('Нужно доказать, что задача «эквивалентны ли две программы», то есть дают ли они одинаковый результат на любом входе, неразрешима. Какое рассуждение верно?', 'You need to prove that the problem “are two programs equivalent”, that is, do they give the same result on every input, is undecidable. Which argument is right?'),
    options(
      [bi('По программе src построить программу «выполнить src, затем вернуть 1» и сравнить её с программой «вернуть 1»: они эквивалентны, только если src останавливается', 'From a program src build the program “run src, then return 1” and compare it with the program “return 1”: they are equivalent only if src halts'), bi('Проверка эквивалентности решила бы проблему остановки, поэтому её нет.', 'A check for equivalence would solve the halting problem, so there is none.')],
      [bi('Запустить обе программы на всех входах и сравнить результаты', 'Run both programs on all inputs and compare the results'), bi('Входов бесконечно много, и программы могут зависать, поэтому такой перебор может не закончиться, а значит, алгоритмом не считается.', 'There are infinitely many inputs, and the programs may hang, so such a search may never end and is therefore not an algorithm.')],
      [bi('Сравнить тексты программ строка за строкой', 'Compare the texts of the programs line by line'), bi('Программы с разными текстами могут вычислять одно и то же, потому что эквивалентность — свойство поведения, а не текста.', 'Programs with different texts may compute the same thing, because equivalence is a property of behaviour, not of text.')],
    ), { concepts: ['csintro.reduction-undecidability', 'csintro.rice-theorem'] }),
  mcq('csintro.exam.m15.e-limits-a', bi('Программ на Python счётное число: их можно перенумеровать по текстам. Что из этого и диагонального метода следует о функциях из натуральных чисел в {0, 1}?', 'There are countably many Python programs: they can be numbered by their texts. What follows from this and the diagonal argument about functions from the natural numbers to {0, 1}?'),
    options(
      [bi('Есть функции, которые не вычисляет ни одна программа', 'There are functions that no program computes'), bi('Функций столько же, сколько бесконечных последовательностей из 0 и 1, а их по Кантору больше, чем программ.', 'There are as many functions as infinite sequences of 0 and 1, and by Cantor there are more of those than programs.')],
      [bi('Каждую функцию вычисляет какая-нибудь программа', 'Every function is computed by some program'), bi('Диагональ строит функцию, отличную от функции каждой программы.', 'The diagonal builds a function different from the function of every program.')],
      [bi('Функций конечное число', 'There are finitely many functions'), bi('Функций бесконечно много, и даже больше, чем программ.', 'There are infinitely many functions, even more than programs.')],
    ), { concepts: ['csintro.diagonal-argument', 'csintro.uncomputable-function'] }),
  mcq('csintro.exam.m15.e-limits-b', bi('Почему знание всех значений BB(n) решило бы проблему остановки для машин на пустой ленте?', 'Why would knowing all values of BB(n) solve the halting problem for machines on a blank tape?'),
    options(
      [bi('Машину с n состояниями достаточно запустить на BB(n) шагов: если она не остановилась, то не остановится никогда', 'It is enough to run a machine with n states for BB(n) steps: if it has not halted, it never will'), bi('Иначе машина побила бы рекорд, а BB(n) по определению — наибольшее число шагов.', 'Otherwise the machine would beat the record, and BB(n) is the largest number of steps by definition.')],
      [bi('BB(n) говорит, какие именно машины остановятся', 'BB(n) tells exactly which machines will halt'), bi('Значение BB(n) — одно число, и какие машины остановятся, оно само по себе не говорит. Но оно задаёт предел ожидания, и этого достаточно, чтобы решить задачу.', 'BB(n) is a single number and does not by itself say which machines halt. But it sets a limit for waiting, and that is enough to solve the problem.')],
      [bi('Не решило бы: машины могут работать дольше BB(n) и остановиться', 'It would not: machines may run longer than BB(n) and still halt'), bi('Остановившаяся машина с n состояниями по определению делает не больше BB(n) шагов.', 'A halting machine with n states by definition makes at most BB(n) steps.')],
    ), { concepts: ['csintro.busy-beaver', 'csintro.uncomputable-function'] }),
  mcq('csintro.exam.m15.e-recognizable', bi('Этой темы не было в основной части курса. По справке движка («Turing machine engine: accepting, rejecting and running forever») выберите верное утверждение о распознаваемых языках.', 'This was not in the main part of the course. Using the engine’s help (“Turing machine engine: accepting, rejecting and running forever”), choose the right statement about recognizable languages.'),
    options(
      [bi('Множество машин, которые останавливаются на пустой ленте, распознаваемо, но не разрешимо', 'The set of machines that halt on a blank tape is recognizable but not decidable'), bi('Универсальная машина принимает запись, если описанная машина остановилась, а на остальных может работать бесконечно, и решающей машины для этого множества не существует.', 'The universal machine accepts a record if the described machine halted and may run forever on the others; a deciding machine does not exist.')],
      [bi('Распознаваемый язык всегда разрешим', 'A recognizable language is always decidable'), bi('Наоборот: разрешимый язык распознаваем, а распознающая машина может никогда не ответить «нет».', 'The other way round: a decidable language is recognizable, while a recognizing machine may never answer no.')],
      [bi('Машина распознаёт язык, если на каждом входе останавливается', 'A machine recognizes a language if it halts on every input'), bi('Так определяется решающая машина, а распознающая машина обязана останавливаться только на строках языка.', 'That defines a deciding machine; a recognizing one must halt only on the strings of the language.')],
    ), { concepts: ['csintro.recognizable', 'csintro.halting-problem'] }),
];

const quizTask = (id: string, pool: string | undefined, weight: number, o: { critical?: boolean; beyond?: boolean } = {}): ExamTask => ({ id, weight, ...(pool ? { pool } : {}), kind: 'quiz', ...(o.critical ? { critical: true } : {}), ...(o.beyond ? { beyond: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_TASKS = [EX_FOOL_A, EX_FOOL_B];

export const EXAM_M15: Exam = {
  id: 'csintro.exam.m15',
  block: 'csintro',
  title: bi('Экзамен модуля 15', 'Module 15 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы доказать неразрешимость проблемы остановки, перенести её на новый вопрос о программах сведением, построить программу, на которой ошибается анализатор, и рассуждать с помощью диагонали и бобра-трудяги. Код пишется в редакторе над списком заданий, и проверка запускает анализатор на вашей программе. Одно задание выходит за пределы курса: его нужно решить по справке движка. Доказательство и сведение обязательны: без них экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can prove the undecidability of the halting problem, carry it over to a new question about programs by reduction, build a program on which an analyser is wrong, and reason with the diagonal and the busy beaver. Code is written in the editor above the list of tasks, and the check runs the analyser on your program. One task goes beyond the course: you solve it from the engine’s help. The proof and the reduction are required: without them the exam does not count, even if the other tasks are solved. To pass you need 70 points out of 100.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['damn.academy'],
  inTab: mixedTab(Object.fromEntries(EXAM_TASKS.map((t) => [t.id, codeEditor(t)])), [bi('Встроенная справка Python открывается в самом редакторе: вызов `help(ANALYSERS[0])` печатает правило анализатора.', 'Python’s built-in help opens in the editor itself: `help(ANALYSERS[0])` prints the rule of an analyser.')]),
  tasks: [
    quizTask('csintro.exam.m15.e-proof-a', 'proof', 30, { critical: true }),
    quizTask('csintro.exam.m15.e-proof-b', 'proof', 30, { critical: true }),
    quizTask('csintro.exam.m15.e-reduce-a', 'reduce', 20, { critical: true }),
    quizTask('csintro.exam.m15.e-reduce-b', 'reduce', 20, { critical: true }),
    examTask(EX_FOOL_A, { weight: 20, pool: 'fool', prompt: EX_FOOL_A.prompt, concepts: ['csintro.halting-problem', 'csintro.self-reference'] }),
    examTask(EX_FOOL_B, { weight: 20, pool: 'fool', prompt: EX_FOOL_B.prompt, concepts: ['csintro.halting-problem', 'csintro.self-reference'] }),
    quizTask('csintro.exam.m15.e-limits-a', 'limits', 20),
    quizTask('csintro.exam.m15.e-limits-b', 'limits', 20),
    quizTask('csintro.exam.m15.e-recognizable', undefined, 10, { beyond: true }),
  ],
  explain: [
    {
      id: 'csintro.m15.x-proof',
      prompt: bi('Запишите своими словами доказательство того, что программу, которая по любой программе и её входу верно говорит, остановится ли программа, написать нельзя.', 'Write down in your own words the proof that a program which tells correctly for any program and its input whether the program halts cannot be written.'),
      keyPoints: [
        bi('Предположение: допустим, такая функция `halts(p, d)` существует и всегда останавливается с верным ответом.', 'The supposition: suppose such a function `halts(p, d)` exists and always halts with the right answer.'),
        bi('Построение: программа `trouble(p)` спрашивает `halts(p, p)` и поступает наоборот: на ответ «остановится» она зацикливается, а на ответ «зависнет» останавливается.', 'The construction: the program `trouble(p)` asks `halts(p, p)` and does the opposite: on “halts” it loops, on “runs forever” it halts.'),
        bi('Два случая для `trouble(trouble)`: если `halts` говорит «остановится», программа зависает, а если говорит «зависнет», программа останавливается, так что ответ неверен в обоих случаях.', 'Two cases for `trouble(trouble)`: if `halts` says “halts”, the program hangs; if it says “runs forever”, the program halts; the answer is wrong in both.'),
        bi('Вывод: предположение ложно, такой функции нет, и проблема остановки неразрешима.', 'The conclusion: the supposition is false, there is no such function, and the halting problem is undecidable.'),
      ],
    },
  ],
};
