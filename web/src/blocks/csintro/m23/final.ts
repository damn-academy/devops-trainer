// The final lesson of module 23 (csintro.m23.final): a quiz of five items on
// the module that checks history where it explains a mechanism (plan §6.2:
// dates are not asked), and the placement items of the module, whose key
// item applies a definition of «the first computer».

import { bi } from '../../../core/i18n';
import type { Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { uses } from './uses';

export const FINAL_QUIZ: QuizItem[] = [
  mcq('csintro.m23.qf-relay', bi('Почему Шеннону удалось записывать релейные схемы алгеброй Буля?', 'Why could Shannon write relay circuits in Boole’s algebra?'),
    options(
      [bi('Контакт реле, как и переменная Буля, имеет два значения, а последовательное и параллельное соединения работают как «и» и «или»', 'A relay contact, like Boole’s variable, has two values, and series and parallel connections work like “and” and “or”'), bi('Вы собирали это в модуле 4: два контакта подряд пропускают ток, только если замкнуты оба.', 'You built this in module 4: two contacts in a row pass current only if both are closed.')],
      [bi('Буль сам проектировал телеграфные реле и описал их своей алгеброй в книге 1854 года, так что Шеннону оставалось только перевести его записи', 'Boole designed telegraph relays himself and described them with his algebra in his book of 1854, so Shannon only had to translate his notes'), bi('Буль о релейных схемах не писал: связь между его алгеброй и реле нашёл Шеннон в 1937 году.', 'Boole did not write about relay circuits: Shannon found the connection between his algebra and relays in 1937.')],
      [bi('Реле умеют складывать десятичные числа', 'Relays can add decimal numbers'), bi('Реле знает только два состояния, и именно поэтому подходит двузначная алгебра.', 'A relay knows only two states, and that is exactly why a two-valued algebra fits.')],
    ), { concepts: ['csintro.relay-switching', 'csintro.boolean-algebra-laws'] }),
  mcq('csintro.m23.qf-hamming', bi('Какую задачу решал Хэмминг, когда придумал коды, исправляющие ошибки?', 'What problem was Hamming solving when he invented error-correcting codes?'),
    options(
      [bi('Машина, заметив ошибку, бросала его задачу, а он хотел, чтобы машина исправляла ошибку сама', 'On noticing an error the machine dropped his job, and he wanted the machine to correct the error itself'), bi('Эту историю Хэмминг рассказывал сам, и вы читали её в модуле 3.', 'Hamming told this story himself, and you read it in module 3.')],
      [bi('Он сжимал тексты для передачи по телеграфу, чтобы каждое сообщение занимало как можно меньше бит и меньше времени на линии', 'He was compressing texts sent by telegraph so that each message took as few bits and as little time on the line as possible'), bi('Это задача Хаффмана; код Хэмминга, наоборот, добавляет проверочные биты.', 'That is Huffman’s problem; Hamming’s code, on the contrary, adds check bits.')],
      [bi('Он шифровал сообщения', 'He was encrypting messages'), bi('Код Хэмминга ничего не скрывает: он защищает данные от случайных искажений.', 'Hamming’s code hides nothing: it protects data from accidental damage.')],
    ), { concepts: ['csintro.hamming-code'] }),
  mcq('csintro.m23.qf-hilbert', bi('Что спрашивала проблема разрешения, на которую в 1936 году ответили Чёрч и Тьюринг?', 'What did the decision problem ask, which Church and Turing answered in 1936?'),
    options(
      [bi('Есть ли механический способ по любой формуле логики узнать, верна ли она всегда', 'Whether there is a mechanical method that tells for any formula of logic whether it is always true'), bi('Чтобы ответить «нет», нужно было точно определить, что такое механический способ, и так появились машина Тьюринга и лямбда-исчисление.', 'To answer no, one had to define exactly what a mechanical method is, and that is how the Turing machine and the lambda calculus appeared.')],
      [bi('Можно ли построить электронную машину, которая считала бы быстрее любого человека-вычислителя с арифмометром', 'Whether an electronic machine can be built that would compute faster than any human computer working with a desk calculator'), bi('Это вопрос инженеров 1940-х годов, а проблема разрешения — вопрос логики.', 'That is a question of the engineers of the 1940s, while the decision problem is a question of logic.')],
      [bi('Сколько шагов делает самая долгая машина с пятью состояниями', 'How many steps the longest-running machine with five states makes'), bi('Это вопрос Радо о бобре-трудяге, заданный в 1962 году.', 'That is Radó’s busy beaver question, asked in 1962.')],
    ), { concepts: ['csintro.halting-problem', 'csintro.turing-machine'] }),
  predict('csintro.m23.qf-turing', bi('Первая машина из статьи Тьюринга 1936 года по очереди проходит четыре состояния и печатает 0 и 1 через клетку. Эта программа повторяет её таблицу, а пустую клетку печатает знаком `_`. Что она напечатает?', 'The first machine of Turing’s 1936 paper goes through four states in turn and prints 0 and 1 in every other cell. This program repeats its table and prints a blank cell as `_`. What will it print?'),
    'rules = {"b": ("0", "c"), "c": ("_", "e"), "e": ("1", "f"), "f": ("_", "b")}\ntape, state = "", "b"\nfor step in range(6):\n    symbol, state = rules[state]\n    tape += symbol\nprint(tape, state)',
    {
      options: options(
        [bi('0_1_0_ e', '0_1_0_ e'), bi('Шесть шагов проходят состояния b, c, e, f, b, c и печатают 0, пусто, 1, пусто, 0, пусто, а после шестого шага машина оказывается в состоянии e.', 'Six steps go through the states b, c, e, f, b, c and print 0, blank, 1, blank, 0, blank, and after the sixth step the machine is in state e.')],
        [bi('0_1_0_ c', '0_1_0_ c'), bi('Состояние c было на шестом шаге, а печатается состояние после него, то есть e.', 'State c was the one on the sixth step, and what is printed is the state after it, that is e.')],
        [bi('010101 b', '010101 b'), bi('Между цифрами машина оставляет пустые клетки, и программа печатает их знаком `_`.', 'The machine leaves blank cells between the digits, and the program prints them as `_`.')],
      ),
      concepts: ['csintro.turing-machine', 'csintro.transition-table'],
    }),
  mcq('csintro.m23.qf-colossus', bi('Музей, где хранится реконструкция Colossus, называет его первой цифровой, программируемой и электронной машиной. Почему это не противоречит тому, что первой хранимую программу выполнила «Бэби»?', 'The museum that keeps the rebuilt Colossus calls it the first digital, programmable and electronic machine. Why does this not contradict the fact that the Baby was the first to run a stored program?'),
    options(
      [bi('Это разные определения: Colossus подходит под «электронная и программируемая», а «Бэби» под «программа в собственной памяти»', 'These are different definitions: Colossus fits “electronic and programmable”, and the Baby fits “the program in its own memory”'), bi('Каждое «первый» верно для своего определения, поэтому спор о первом компьютере без определения не имеет ответа.', 'Each “first” is right for its own definition, so the dispute about the first computer has no answer without a definition.')],
      [bi('Музей ошибается: Colossus был релейным, как Z3, а первой электронной машиной на самом деле был ENIAC, который достроили позже', 'The museum is wrong: Colossus was built of relays like the Z3, and the first electronic machine was in fact ENIAC, which was finished later'), bi('Colossus был электронным; релейным был Z3.', 'Colossus was electronic; the Z3 was the one built of relays.')],
      [bi('«Бэби» появилась раньше Colossus', 'The Baby came before Colossus'), bi('Colossus заработал в 1944 году, а «Бэби» выполнила программу в 1948 году.', 'Colossus started working in 1944, and the Baby ran its program in 1948.')],
    ), { concepts: ['csintro.stored-program'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  { ...FINAL_QUIZ[4], id: 'csintro.m23.pl-define-q', key: true },
  { ...FINAL_QUIZ[0], id: 'csintro.m23.pl-relay-q' },
  { ...FINAL_QUIZ[2], id: 'csintro.m23.pl-hilbert-q' },
];

export const M23_PLACEMENT: PlacementTask[] = [
  { id: 'csintro.m23.pl-define', kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.stored-program'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m23.pl-relay', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.relay-switching'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m23.pl-hilbert', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.halting-problem'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m23.final',
  block: 'csintro',
  title: bi('Итог модуля 23', 'Module 23 summary'),
  summary: bi('Квиз по всему модулю: объяснить, что позволило перейти от одной идеи к другой, и применить определение, чтобы ответить на вопрос о первом компьютере.', 'A quiz on the whole module: explain what made it possible to go from one idea to another, and apply a definition to answer the question of the first computer.'),
  introduces: [],
  uses: uses('relay-switching', 'boolean-algebra-laws', 'hamming-code', 'halting-problem', 'turing-machine', 'transition-table', 'stored-program'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.shannon1937, R.hamming1950, R.sepDecision, R.turing1936, R.tnmocColossus, R.chmBaby], en: [R.shannon1937, R.hamming1950, R.sepDecision, R.turing1936, R.tnmocColossus, R.chmBaby] },
  sections: [
    text('recap',
      'В этом модуле вы положили историю курса на одну ось и увидели, как идеи передавались: алгебра Буля стала языком схем, вопрос Гильберта породил машину Тьюринга, а отчёт об EDVAC описал машину, которую первой воплотила «Бэби». Курс проверяет историю там, где она объясняет устройство, поэтому в пяти вопросах ниже нет дат: в них нужно объяснить, что сделало следующий шаг возможным.',
      'In this module you laid the history of the course on one line and saw how ideas were handed on: Boole’s algebra became the language of circuits, Hilbert’s question gave rise to the Turing machine, and the EDVAC report described a machine that the Baby was the first to realise. The course checks history where it explains how things work, so the five questions below have no dates: they ask you to explain what made the next step possible.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
