// The exam of module 23 (csintro.exam.m23): the first computer by a new
// definition (critical, 30; two wordings), a mechanism behind a step of the
// line of ideas (25), a news sentence judged with the ideas of the course
// (critical, 25), a missing arrow of the map (10) and, beyond the course,
// a question answered from the announcement of WebAssembly 3.0 (10), plus
// the written task of lesson 23.2: which idea of the course is needed to
// understand one of the current directions (key points instead of a free
// rubric, as in the exams of modules 14–16).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';

export const EXAM_QUIZ: QuizItem[] = [
  mcq('csintro.exam.m23.e-define-a', bi('Определение: «первый компьютер — первая работающая машина, которая была одновременно цифровой, программируемой и электронной, даже если служила одной задаче». Какую машину оно называет?', 'A definition: “the first computer is the first working machine that was digital, programmable and electronic at once, even if it served one task.” Which machine does it name?'),
    options(
      [bi('Colossus', 'Colossus'), bi('Colossus заработал в начале февраля 1944 года и был электронным и программируемым; то, что он служил взлому одного шифра, это определение разрешает.', 'Colossus started working in early February 1944 and was electronic and programmable; this definition allows it to have served the breaking of one cipher.')],
      [bi('ENIAC', 'ENIAC'), bi('ENIAC тоже был электронным, но его достроили только в 1945 году, позже Colossus.', 'ENIAC was electronic too, but it was finished only in 1945, later than Colossus.')],
      [bi('Z3', 'The Z3'), bi('Z3 был релейным, а определение требует электронной машины.', 'The Z3 was built of relays, and the definition requires an electronic machine.')],
      [bi('Аналитическая машина Бэббиджа', 'Babbage’s Analytical Engine'), bi('Аналитическую машину так и не построили, а определение требует работающей машины.', 'The Analytical Engine was never built, and the definition requires a working machine.')],
    ), { concepts: ['csintro.stored-program'] }),
  mcq('csintro.exam.m23.e-define-b', bi('Определение: «первый компьютер — первая машина, в памяти которой программа хранилась вместе с данными и выполнялась оттуда, из чего бы машина ни была построена». Какую машину оно называет?', 'A definition: “the first computer is the first machine in whose memory the program was kept together with the data and run from there, whatever the machine was built of.” Which machine does it name?'),
    options(
      [bi('«Бэби»', 'The Baby'), bi('«Бэби» 21 июня 1948 года выполнила программу Килберна из той же памяти, где лежали данные.', 'On 21 June 1948 the Baby ran Kilburn’s program from the same memory that held the data.')],
      [bi('Z3', 'The Z3'), bi('Z3 читал программу с перфорированной ленты, а не из памяти.', 'The Z3 read its program from a punched tape, not from memory.')],
      [bi('EDVAC', 'EDVAC'), bi('Отчёт об EDVAC описал такую машину, но первой программу так выполнила «Бэби».', 'The EDVAC report described such a machine, but the Baby was the first to run a program that way.')],
      [bi('Аналитическая машина Бэббиджа', 'Babbage’s Analytical Engine'), bi('Её так и не построили, а программа в ней шла бы с перфокарт, отдельно от «склада» с числами.', 'It was never built, and its program would have come from punched cards, apart from the store that held the numbers.')],
    ), { concepts: ['csintro.stored-program', 'csintro.von-neumann-architecture'] }),
  mcq('csintro.exam.m23.e-mech-a', bi('Тьюринг пишет в статье 1936 года, что если бы теорема Гёделя была неверна, проблема разрешения решалась бы сразу. Почему?', 'Turing writes in his 1936 paper that if Gödel’s theorem were false, the decision problem would be solved at once. Why?'),
    options(
      [bi('Тогда для каждой формулы была бы доказуема она сама или её отрицание, и машина, перебирая доказательства, нашла бы одно из двух', 'Then for every formula either it or its negation would be provable, and a machine listing proofs would find one of the two'), bi('Неполнота и мешает такому перебору: есть формулы, для которых он не найдёт ни того, ни другого.', 'Incompleteness is exactly what stops such a search: there are formulas for which it finds neither.')],
      [bi('Тогда машину Тьюринга можно было бы построить из реле, и перебор формул на ней шёл бы так быстро, что ответ находился бы за разумное время', 'Then a Turing machine could be built of relays, and going through the formulas on it would be so fast that the answer would be found in reasonable time'), bi('Устройство машины к вопросу о доказуемости отношения не имеет.', 'How a machine is built has nothing to do with the question of provability.')],
      [bi('Тогда все формулы были бы истинными', 'Then all formulas would be true'), bi('Речь о том, что доказуема формула или её отрицание, а не о том, что все формулы истинны.', 'The point is that either a formula or its negation is provable, not that all formulas are true.')],
    ), { concepts: ['csintro.godel-incompleteness', 'csintro.halting-problem'] }),
  mcq('csintro.exam.m23.e-mech-b', bi('Почему от ENIAC перешли к машинам с хранимой программой?', 'Why did people move from ENIAC to machines with a stored program?'),
    options(
      [bi('Программу ENIAC меняли проводами много дней, а программу в памяти можно сменить, записав другие числа', 'ENIAC’s program was changed with wires over many days, while a program in memory can be changed by writing other numbers'), bi('Это и есть идея хранимой программы, которую вы трогали на игрушечном компьютере модуля 17.', 'That is the very idea of the stored program, which you touched on the toy computer of module 17.')],
      [bi('ENIAC считал неточно, и для точных расчётов понадобились машины, которые хранят числа с гораздо большим числом знаков', 'ENIAC computed inaccurately, and precise calculations needed machines that keep numbers with many more digits'), bi('Дело было не в точности, а в том, как долго машину перенастраивали на новую задачу.', 'The problem was not accuracy but how long it took to set the machine up for a new task.')],
      [bi('ENIAC не умел складывать', 'ENIAC could not add'), bi('ENIAC складывал и умножал; трудной была смена программы.', 'ENIAC added and multiplied; what was hard was changing the program.')],
    ), { concepts: ['csintro.stored-program'] }),
  mcq('csintro.exam.m23.e-news-a', bi('Новость: «Нейроморфный процессор из миллиарда нейронов вычисляет функции, которые не может вычислить обычный компьютер». Как оценить это утверждение?', 'A news item: “A neuromorphic processor of a billion neurons computes functions that an ordinary computer cannot compute.” How should this claim be judged?'),
    options(
      [bi('Как неверное: сеть нейронов можно смоделировать программой на обычной машине, так что выигрыш бывает только в скорости и энергии', 'As false: a network of neurons can be simulated by a program on an ordinary machine, so the gain can only be in speed and energy'), bi('Вы сами моделировали нейроны программой в модуле 21, а тезис Чёрча — Тьюринга говорит, что устройство машины меняет скорость, а не класс вычислимого.', 'You simulated neurons with a program yourself in module 21, and the Church–Turing thesis says that the design of a machine changes speed, not the class of the computable.')],
      [bi('Как верное: в сети из миллиарда нейронов связей больше, чем ячеек памяти у любого обычного компьютера, и поэтому такая сеть умеет больше, чем любой компьютер', 'As true: a network of a billion neurons has more connections than any ordinary computer has memory cells, and so such a network can do more than any computer'), bi('Размер не меняет класса вычислимого: большую сеть обычная машина моделирует медленнее, но моделирует.', 'Size does not change the class of the computable: an ordinary machine simulates a large network more slowly, but it simulates it.')],
      [bi('Проверить нельзя, пока процессор не продают', 'It cannot be checked until the processor is sold'), bi('Проверить можно рассуждением: всё, что делает такая сеть, можно описать программой.', 'It can be checked by reasoning: everything such a network does can be described by a program.')],
    ), { concepts: ['csintro.church-turing-thesis', 'csintro.neural-network'] }),
  mcq('csintro.exam.m23.e-news-b', bi('Новость: «Математики проверили доказательство на компьютере, значит, скоро компьютер сам найдёт значение BB(n) для любого n». Что в этом выводе неверно?', 'A news item: “Mathematicians checked a proof by computer, so soon a computer will find the value of BB(n) for any n by itself.” What is wrong with this conclusion?'),
    options(
      [bi('Программа может проверить готовое доказательство, но функция BB невычислима, и никакая программа не найдёт её значения для всех n', 'A program can check a finished proof, but the function BB is uncomputable, and no program will find its values for all n'), bi('Каждое значение BB требует своего доказательства, и для BB(5) его писали люди, а Coq его проверял.', 'Each value of BB needs a proof of its own, and for BB(5) people wrote it while Coq checked it.')],
      [bi('Ничего: проверка и поиск — одно и то же', 'Nothing: checking and finding are the same thing'), bi('Как и в модуле 13, проверить готовое решение бывает намного легче, чем найти; а здесь найти в общем случае невозможно.', 'As in module 13, checking a finished solution can be much easier than finding it; and here finding it in general is impossible.')],
      [bi('Неверно только слово «скоро»: чтобы перебрать все машины с n состояниями, нужно дождаться компьютеров в тысячи раз быстрее нынешних', 'Only the word “soon” is wrong: to go through all machines with n states one has to wait for computers thousands of times faster than today’s'), bi('Невычислимость не зависит от скорости машины.', 'Uncomputability does not depend on the speed of the machine.')],
    ), { concepts: ['csintro.busy-beaver', 'csintro.uncomputable-function'] }),
  {
    id: 'csintro.exam.m23.e-links',
    kind: 'match',
    prompt: bi('Соедините каждую стрелку карты идей с тем, что по ней перешло.', 'Match each arrow of the map of ideas with what passed along it.'),
    pairs: [
      { id: 'godel', left: bi('Гёдель → Тьюринг', 'Gödel → Turing'), right: bi('Тьюринг объяснил, чем его вывод отличается от неполноты и как они связаны', 'Turing explained how his result differs from incompleteness and how the two are connected') },
      { id: 'hamming', left: bi('Хэмминг → Шеннон', 'Hamming → Shannon'), right: bi('Код, исправляющий ошибки, появился в статье о теории информации', 'An error-correcting code appeared in the paper on information theory') },
      { id: 'shannon', left: bi('Шеннон → Дартмут', 'Shannon → Dartmouth'), right: bi('Один из авторов заявки на исследование искусственного интеллекта', 'One of the authors of the proposal for a study of artificial intelligence') },
      { id: 'turing', left: bi('Тьюринг → BB(5)', 'Turing → BB(5)'), right: bi('Вопрос о том, сколько шагов делает остановившаяся машина Тьюринга', 'The question of how many steps a halting Turing machine makes') },
    ],
    concepts: ['csintro.godel-incompleteness', 'csintro.hamming-code', 'csintro.busy-beaver'],
  } as QuizItem,
  mcq('csintro.exam.m23.e-wasm', bi('Этого не было в основной части курса. Функция, которая последним действием вызывает саму себя, на глубине в десятки тысяч вызовов переполняет стопку кадров, как вы видели в модуле 7. Какое нововведение WebAssembly 3.0, по анонсу на сайте webassembly.org, позволяет такому последнему вызову не занимать новое место на стеке?', 'This was not in the main part of the course. A function whose last action is a call to itself overflows the stack of frames at a depth of tens of thousands of calls, as you saw in module 7. Which new feature of WebAssembly 3.0, according to the announcement on webassembly.org, lets such a last call take up no new stack space?'),
    options(
      [bi('Хвостовые вызовы (tail calls)', 'Tail calls'), bi('В анонсе сказано, что хвостовой вызов сразу выходит из текущей функции и поэтому не занимает дополнительного места на стеке.', 'The announcement says that a tail call immediately exits the current function and thereby avoids taking up additional stack space.')],
      [bi('64-битное адресное пространство', 'The 64-bit address space'), bi('Оно увеличивает доступную память, но каждый вызов по-прежнему занимал бы место на стеке.', 'It enlarges the available memory, but each call would still take up stack space.')],
      [bi('Обработка исключений', 'Exception handling'), bi('Исключения прерывают выполнение и ловятся обработчиком, а глубину стопки вызовов не уменьшают.', 'Exceptions abort execution and are caught by a handler, but they do not reduce the depth of the stack of calls.')],
    ), { concepts: ['csintro.recursion-depth'] }),
];

const quizTask = (id: string, pool: string | undefined, weight: number, o: { critical?: boolean; beyond?: boolean } = {}): ExamTask => ({ id, weight, ...(pool ? { pool } : {}), kind: 'quiz', ...(o.critical ? { critical: true } : {}), ...(o.beyond ? { beyond: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M23: Exam = {
  id: 'csintro.exam.m23',
  block: 'csintro',
  title: bi('Экзамен модуля 23', 'Module 23 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы применить определение к спору о первом компьютере, объяснить, что сделало возможным следующий шаг в линии идей, и проверить новость идеями курса. Дат в заданиях нет. Одно задание выходит за пределы курса: его нужно решить по анонсу WebAssembly 3.0 во встроенной справке. Определение и проверка новости обязательны: без них экзамен не засчитывается, даже если остальные задания решены. Для зачёта нужно набрать 70 баллов из 100.',
    'The exam checks whether you can apply a definition to the dispute about the first computer, explain what made the next step in the line of ideas possible and check a news item with the ideas of the course. The tasks have no dates. One task goes beyond the course: you solve it from the announcement of WebAssembly 3.0 in the built-in help. The definition and the news check are required: without them the exam does not count, even if the other tasks are solved. To pass you need 70 points out of 100.'),
  minutes: 30,
  pass: 0.7,
  allowedDocs: ['webassembly.org'],
  tasks: [
    quizTask('csintro.exam.m23.e-define-a', 'define', 30, { critical: true }),
    quizTask('csintro.exam.m23.e-define-b', 'define', 30, { critical: true }),
    quizTask('csintro.exam.m23.e-mech-a', 'mech', 25),
    quizTask('csintro.exam.m23.e-mech-b', 'mech', 25),
    quizTask('csintro.exam.m23.e-news-a', 'news', 25, { critical: true }),
    quizTask('csintro.exam.m23.e-news-b', 'news', 25, { critical: true }),
    quizTask('csintro.exam.m23.e-links', undefined, 10),
    quizTask('csintro.exam.m23.e-wasm', undefined, 10, { beyond: true }),
  ],
  explain: [
    {
      id: 'csintro.m23.x-direction',
      prompt: bi('Выберите одно из направлений урока 23.2 и напишите текст на 150–250 слов: какая идея курса нужна, чтобы понять это направление, и почему.', 'Choose one of the directions of lesson 23.2 and write a text of 150–250 words: which idea of the course is needed to understand this direction, and why.'),
      keyPoints: [
        bi('Связь верна: названная идея курса действительно объясняет, что делает направление (например, тезис Чёрча — Тьюринга для квантовых машин, набор команд для RISC-V, байт-код и виртуальная машина для WebAssembly).', 'The connection is right: the idea of the course that is named really explains what the direction does (for example, the Church–Turing thesis for quantum machines, the instruction set for RISC-V, bytecode and the virtual machine for WebAssembly).'),
        bi('Указан урок или модуль курса, где эта идея изучалась, и что в нём делал ученик.', 'The lesson or module of the course where the idea was studied is named, together with what the learner did there.'),
        bi('Утверждения о направлении точны и не выходят за источник: нет прогнозов и обещаний, которых нет в источнике.', 'The claims about the direction are accurate and stay within the source: there are no forecasts or promises the source does not make.'),
      ],
    },
  ],
};
