// The final lesson of module 14 (csintro.m14.final): a quiz of five items on
// the whole module, and the placement tasks of the module, whose key task is
// a new Turing machine written in the tm widget (swap a and b).

import { bi } from '../../../core/i18n';
import type { Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeWidget, predict, quiz, text } from '../shared';
import { PL_SWAP } from './machines';
import { R } from './refs';
import { tmProps } from './tm';
import { uses } from './uses';

/** A machine of the lesson as a Python dictionary: the programs of the tape items run it for k steps. */
export const TAPE_PROGRAM = (tape: string, k: number) =>
  `T = {\n    ("scan", "0"): ("0", 1, "scan"),\n    ("scan", "1"): ("1", 1, "scan"),\n    ("scan", " "): (" ", -1, "carry"),\n    ("carry", "1"): ("0", -1, "carry"),\n    ("carry", "0"): ("1", -1, "done"),\n    ("carry", " "): ("1", -1, "done"),\n}\ncells = dict(enumerate("${tape}"))\nhead, state = 0, "scan"\nfor _ in range(${k}):\n    key = (state, cells.get(head, " "))\n    if key not in T:\n        break\n    write, move, state = T[key]\n    cells[head] = write\n    head = head + move\nprint("".join(cells[i] for i in sorted(cells)).strip(), state)\n`;

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m14.qf-tape', bi('Программа выполняет машину прибавления единицы из урока 14.2 на входе `0111`, но не больше шести шагов, и печатает ленту и состояние. Что она напечатает?', 'The program runs the increment machine of lesson 14.2 on the input `0111`, but for at most six steps, and prints the tape and the state. What will it print?'),
    TAPE_PROGRAM('0111', 6),
    {
      options: options(
        ['0110 carry', bi('Четыре шага `scan` проходит по числу, пятый шаг на пустой клетке переводит машину в `carry`, а шестой превращает последнюю единицу в нуль. Перенос ещё не закончен.', 'In four steps `scan` passes over the number, the fifth step on the blank cell moves the machine into `carry`, and the sixth turns the last one into a zero. The carry is not finished yet.')],
        ['1000 done', bi('Так выглядит ответ после всех девяти шагов, а программа останавливает машину после шестого.', 'This is the answer after all nine steps, while the program stops the machine after the sixth.')],
        ['0111 carry', bi('Пятый шаг только сдвигает головку на последнюю цифру, а шестой уже пишет в неё нуль.', 'The fifth step only moves the head onto the last digit, and the sixth writes a zero into it.')],
      ),
      concepts: ['csintro.turing-machine', 'csintro.configuration'],
    }),
  mcq('csintro.m14.qf-power', bi('Какую из задач может решить машина Тьюринга, но не может решить никакой конечный автомат?', 'Which of these problems can a Turing machine solve but no finite automaton?'),
    options(
      [bi('Принять строки вида aⁿbⁿ', 'Accept the strings of the form aⁿbⁿ'), bi('Для этого нужно сравнить два числа любой величины, а у автомата конечная память. Машина Тьюринга вычёркивает буквы парами на ленте.', 'This needs comparing two numbers of any size, while an automaton has finite memory. A Turing machine crosses out the letters in pairs on the tape.')],
      [bi('Принять строки с чётным числом единиц', 'Accept the strings with an even number of ones'), bi('С этим справляется автомат из двух состояний.', 'An automaton with two states copes with this.')],
      [bi('Принять строки, которые оканчиваются на 01', 'Accept the strings that end in 01'), bi('Эту задачу решает автомат с тремя состояниями из урока 14.1.', 'The automaton with three states from lesson 14.1 solves this problem.')],
    ), { concepts: ['csintro.finite-automaton', 'csintro.turing-machine'] }),
  mcq('csintro.m14.qf-utm', bi('Интерпретатор Python выполняет любую программу, которую ему дали текстом. Какому понятию модуля это соответствует?', 'The Python interpreter runs any program given to it as text. Which notion of the module does this correspond to?'),
    options(
      [bi('Универсальной машине Тьюринга', 'The universal Turing machine'), bi('Верно: описание программы приходит к интерпретатору как данные, а выполняет любое описание одна и та же машина.', 'Right: the description of the program comes to the interpreter as data, and one and the same machine runs any description.')],
      [bi('Конечному автомату', 'A finite automaton'), bi('Автомат только читает строку и не выполняет описаний других машин.', 'An automaton only reads a string and does not run descriptions of other machines.')],
      [bi('Тезису Чёрча — Тьюринга', 'The Church–Turing thesis'), bi('Тезис говорит о границах вычислимого в целом, а не о машине, выполняющей другие машины.', 'The thesis speaks about the limits of the computable in general, not about a machine that runs other machines.')],
    ), { concepts: ['csintro.universal-turing-machine', 'csintro.turing-completeness'] }),
  mcq('csintro.m14.qf-thesis', bi('Какое утверждение входит в тезис Чёрча — Тьюринга?', 'Which statement belongs to the Church–Turing thesis?'),
    options(
      [bi('Всё, что вычислимо по точным правилам, вычисляет машина Тьюринга', 'Everything computable by precise rules is computed by a Turing machine'), bi('Верно: тезис отождествляет интуитивную вычислимость с вычислимостью на машине Тьюринга.', 'Right: the thesis identifies intuitive computability with computability by a Turing machine.')],
      [bi('Машина Тьюринга работает не медленнее любого компьютера', 'A Turing machine is no slower than any computer'), bi('Тезис ничего не говорит о скорости: он касается только того, что можно вычислить.', 'The thesis says nothing about speed: it concerns only what can be computed.')],
      [bi('Любое мышление можно описать машиной Тьюринга', 'Any thinking can be described by a Turing machine'), bi('Тезис говорит о механических процедурах, а не о разуме.', 'The thesis speaks about mechanical procedures, not about the mind.')],
    ), { concepts: ['csintro.church-turing-thesis'] }),
  {
    id: 'csintro.m14.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте часть машины Тьюринга с тем, что она делает.', 'Match each part of a Turing machine with what it does.'),
    pairs: [
      { id: 'tape', left: bi('Лента', 'The tape'), right: bi('Хранит данные, и места на ней сколько угодно', 'Holds the data, with as much room as needed') },
      { id: 'head', left: bi('Головка', 'The head'), right: bi('Читает и пишет символ в одной клетке и сдвигается', 'Reads and writes the symbol in one cell and moves') },
      { id: 'table', left: bi('Таблица переходов', 'The transition table'), right: bi('Говорит, что делать при каждом состоянии и символе', 'Says what to do for each state and symbol') },
      { id: 'state', left: bi('Состояние', 'The state'), right: bi('Помнит, на каком шаге своего плана находится машина', 'Remembers which step of its plan the machine is at') },
    ],
    concepts: ['csintro.tape', 'csintro.head', 'csintro.transition-table', 'csintro.state'],
  } as QuizItem,
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  { ...FINAL_QUIZ[0], id: 'csintro.m14.pl-tape-q' },
  { ...FINAL_QUIZ[1], id: 'csintro.m14.pl-power-q' },
  { ...FINAL_QUIZ[3], id: 'csintro.m14.pl-thesis-q' },
];

const SWAP_PROMPT = bi('Напишите машину Тьюринга, которая в строке из букв a и b заменяет каждую a на b и каждую b на a и останавливается в конечном состоянии `done`: из `aab` должно получиться `bba`.', 'Write a Turing machine that replaces each a with b and each b with a in a string of the letters a and b and halts in the final state `done`: `aab` must become `bba`.');

export const M14_PLACEMENT: PlacementTask[] = [
  placeWidget('csintro.m14.pl-swap', 'tm', tmProps(PL_SWAP, { title: bi('Поменять буквы местами', 'Swap the letters'), prompt: SWAP_PROMPT, inputs: ['aab', 'b'] }), SWAP_PROMPT, { level: 'intermediate', key: true, concepts: ['csintro.turing-machine', 'csintro.transition-table'] }),
  { id: 'csintro.m14.pl-tape', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.turing-machine'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m14.pl-power', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.finite-automaton'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m14.pl-thesis', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.church-turing-thesis'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m14.final',
  block: 'csintro',
  title: bi('Итог модуля 14', 'Module 14 summary'),
  summary: bi('Квиз по всему модулю проверяет, умеете ли вы предсказать ленту машины после нескольких шагов, отличить задачу для автомата от задачи для машины Тьюринга, узнать универсальную машину в интерпретаторе, отличить тезис Чёрча — Тьюринга от того, что ему приписывают, и сопоставить части машины с их работой.', 'A quiz on the whole module checks whether you can predict a machine’s tape after a few steps, tell a problem for an automaton from a problem for a Turing machine, recognise the universal machine in an interpreter, tell the Church–Turing thesis from what is attributed to it, and match the parts of the machine with their work.'),
  introduces: [],
  uses: uses('finite-automaton', 'turing-machine', 'tape', 'head', 'transition-table', 'state', 'configuration', 'universal-turing-machine', 'turing-completeness', 'church-turing-thesis'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.sepTuring, R.sepChurchTuring], en: [R.sepTuring, R.sepChurchTuring] },
  sections: [
    text('recap',
      'В этом модуле вы прошли путь от турникета до универсальной машины. Конечный автомат помнит только своё состояние и поэтому не может считать без предела. Машина Тьюринга получила ленту и стала способна на всё, что вычисляет компьютер, а универсальная машина показала, что одна машина может выполнять любую другую, если получит её описание. Тезис Чёрча — Тьюринга связал эту модель с интуитивным понятием вычисления. Пять вопросов ниже проверяют всё это вместе.',
      'In this module you went from a turnstile to the universal machine. A finite automaton remembers only its state and therefore cannot count without limit. The Turing machine got a tape and became capable of everything a computer computes, and the universal machine showed that one machine can run any other if it gets its description. The Church–Turing thesis linked this model with the intuitive notion of computation. The five questions below check all of this together.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
