// The final lesson of module 17 (csintro.m17.final): a quiz of five items on
// the whole module, among them a Python model of the toy computer whose
// output the learner predicts, and the placement tasks of the module, whose
// key task is a new program on the toy computer.

import { bi } from '../../../core/i18n';
import type { Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeWidget, predict, quiz, text } from '../shared';
import { PL_MIN, machineProps } from './machine';
import { R } from './refs';

/** The toy computer as a Python program: a list of cells and the fetch–execute loop. */
export const TOY_PY = (cells: string) =>
  `mem = ${cells}\npc, a = 0, 0\nwhile True:\n    op, x = mem[pc]\n    pc = pc + 1\n    if op == "LOAD":\n        a = mem[x]\n    elif op == "ADD":\n        a = a + mem[x]\n    elif op == "SUB":\n        a = a - mem[x]\n    elif op == "OUT":\n        print(a)\n    elif op == "HALT":\n        break\n`;

export const FINAL_QUIZ: QuizItem[] = [
  predict('csintro.m17.qf-toy', bi('Программа на Python моделирует игрушечный компьютер: список `mem` — его память, а цикл `while` выполняет команды по одной. Что она напечатает?', 'The Python program models the toy computer: the list `mem` is its memory, and the `while` loop executes the instructions one by one. What will it print?'),
    TOY_PY('[("LOAD", 6), ("SUB", 7), ("OUT", 0), ("ADD", 7), ("OUT", 0), ("HALT", 0), 9, 4]'),
    { options: options(
      ['5\n9', bi('`LOAD 6` берёт 9, `SUB 7` даёт 9 − 4 = 5, первая `OUT` печатает 5, `ADD 7` возвращает 9, вторая `OUT` печатает 9, а `HALT` в ячейке 5 останавливает цикл.', '`LOAD 6` takes 9, `SUB 7` gives 9 − 4 = 5, the first `OUT` prints 5, `ADD 7` brings back 9, the second `OUT` prints 9, and `HALT` in cell 5 stops the loop.')],
      ['5', bi('После первой `OUT` выполнение продолжается: в ячейке 3 лежит следующая команда, а не остановка.', 'After the first `OUT` the run goes on: cell 3 holds the next instruction, not a halt.')],
      ['5\n13', bi('`ADD 7` прибавляет 4 к тому, что сейчас в аккумуляторе, то есть к 5, а не к 9.', '`ADD 7` adds 4 to what is in the accumulator now, that is, to 5, not to 9.')],
    ), concepts: ['csintro.fetch-decode-execute', 'csintro.stored-program'] }),
  mcq('csintro.m17.qf-order', bi('Расположите память по скорости ответа процессору, от самой быстрой к самой медленной.', 'Arrange memory by how fast it answers the processor, from the fastest to the slowest.'),
    options(
      [bi('Регистры, кеш, оперативная память, диск', 'Registers, cache, main memory, disk'), bi('Чем ближе к процессору, тем быстрее и меньше: регистры внутри процессора, кеш рядом с ним, оперативная память дальше, диск дальше всего.', 'The closer to the processor, the faster and smaller: registers inside the processor, the cache next to it, main memory further away and the disk furthest.')],
      [bi('Кеш, регистры, диск, оперативная память', 'Cache, registers, disk, main memory'), bi('Регистры быстрее кеша, потому что находятся внутри процессора, а диск медленнее оперативной памяти в десятки тысяч раз.', 'Registers are faster than the cache because they are inside the processor, and the disk is tens of thousands of times slower than main memory.')],
      [bi('Оперативная память, кеш, регистры, диск', 'Main memory, cache, registers, disk'), bi('Кеш ставят между процессором и оперативной памятью именно потому, что он быстрее неё.', 'A cache is put between the processor and main memory precisely because it is faster.')],
    ), { concepts: ['csintro.memory-hierarchy', 'csintro.register', 'csintro.cache'] }),
  mcq('csintro.m17.qf-asm', bi('Чем текст `ADD n` в поле под машиной отличается от числа в ячейке памяти?', 'How does the text `ADD n` in the box under the machine differ from the number in a memory cell?'),
    options(
      [bi('Это запись той же команды на языке ассемблера; при сборке метка n заменяется адресом, и в ячейку попадает машинный код', 'It is the same instruction written in assembly language; on assembly the label n is replaced with an address, and machine code goes into the cell'), bi('Процессор выполняет только числа, а текст нужен человеку.', 'The processor executes only numbers, while the text is for people.')],
      [bi('Процессор выполняет текст, а число в ячейке — его копия', 'The processor executes the text, and the number in the cell is its copy'), bi('Процессор не умеет читать текст: он выполняет число из ячейки.', 'The processor cannot read text: it executes the number from the cell.')],
      [bi('Ничем: в ячейке хранятся буквы `ADD n`', 'Nothing: the cell holds the letters `ADD n`'), bi('В восьмибитной ячейке помещается одно число, а не пять букв.', 'An eight-bit cell holds one number, not five letters.')],
    ), { concepts: ['csintro.assembly-language', 'csintro.machine-code'] }),
  {
    id: 'csintro.m17.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте часть игрушечного компьютера с тем, что она делает.', 'Match each part of the toy computer with what it does.'),
    pairs: [
      { id: 'pc', left: bi('Счётчик команд PC', 'The program counter PC'), right: bi('Хранит адрес следующей команды', 'Holds the address of the next instruction') },
      { id: 'ir', left: bi('Регистр команд IR', 'The instruction register IR'), right: bi('Хранит команду, которая выполняется сейчас', 'Holds the instruction being executed now') },
      { id: 'alu', left: bi('АЛУ', 'The ALU'), right: bi('Складывает и вычитает числа', 'Adds and subtracts numbers') },
      { id: 'mem', left: bi('Память', 'Memory'), right: bi('Хранит и команды, и данные', 'Holds both instructions and data') },
    ],
    concepts: ['csintro.register', 'csintro.alu', 'csintro.stored-program'],
  } as QuizItem,
  mcq('csintro.m17.qf-cache', bi('Программа складывает элементы списка из миллиона чисел и проходит по нему один раз. Поможет ли ей большой кеш?', 'A program adds up the elements of a list of a million numbers and goes over it once. Will a large cache help it?'),
    options(
      [bi('Почти нет: каждое число нужно один раз, и вернуться за ним из кеша программе не придётся', 'Hardly: each number is needed once, and the program will never come back to it in the cache'), bi('Это заказ «каждая деталь один раз» из модели: полка не успевает пригодиться.', 'This is the order “each part once” from the model: the shelf never gets a chance to help.')],
      [bi('Да, весь список окажется в кеше и сложится мгновенно', 'Yes, the whole list ends up in the cache and is added instantly'), bi('Числа всё равно впервые приходят из оперативной памяти, а повторных обращений нет.', 'The numbers still come from main memory the first time, and there are no repeated accesses.')],
      [bi('Да, если кеш больше списка', 'Yes, if the cache is larger than the list'), bi('Размер кеша не помогает, когда к каждому числу обращаются один раз.', 'The size of the cache does not help when each number is accessed once.')],
    ), { concepts: ['csintro.cache'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  { ...FINAL_QUIZ[0], id: 'csintro.m17.pl-toy-q' },
  { ...FINAL_QUIZ[1], id: 'csintro.m17.pl-order-q' },
  { ...FINAL_QUIZ[2], id: 'csintro.m17.pl-asm-q' },
];

const MIN_PROMPT = bi('Напишите программу для игрушечного компьютера, которая читает два числа командой `IN` и выводит меньшее из них. Проверка подаст разные пары чисел от 0 до 60.', 'Write a program for the toy computer that reads two numbers with `IN` and outputs the smaller one. The check gives it different pairs of numbers from 0 to 60.');

export const M17_PLACEMENT: PlacementTask[] = [
  placeWidget('csintro.m17.pl-min', 'machine', machineProps(PL_MIN, { title: bi('Меньшее из двух чисел', 'The smaller of two numbers'), prompt: MIN_PROMPT, input: [7, 30] }), MIN_PROMPT, { level: 'intermediate', key: true, concepts: ['csintro.assembly-language', 'csintro.fetch-decode-execute'] }),
  { id: 'csintro.m17.pl-toy', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.fetch-decode-execute'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m17.pl-order', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.memory-hierarchy'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m17.pl-asm', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.assembly-language'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m17.final',
  block: 'csintro',
  title: bi('Итог модуля 17', 'Module 17 summary'),
  summary: bi('Квиз по всему модулю: предсказать, что напечатает модель игрушечного компьютера на Python, расположить память по скорости, отличить язык ассемблера от машинного кода, назвать части процессора и решить, поможет ли кеш программе.', 'A quiz on the whole module: predict what a Python model of the toy computer prints, arrange memory by speed, tell assembly language from machine code, name the parts of the processor and decide whether a cache helps a program.'),
  introduces: [],
  uses: ['csintro.stored-program', 'csintro.fetch-decode-execute', 'csintro.register', 'csintro.alu', 'csintro.assembly-language', 'csintro.machine-code', 'csintro.memory-hierarchy', 'csintro.cache', 'csintro.cpu'],
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.sepComputingHistory, R.norvig], en: [R.sepComputingHistory, R.norvig] },
  sections: [
    text('recap',
      'В этом модуле вы собрали компьютер из того, что знали раньше. Программа лежит в памяти рядом с данными, и поэтому одна машина выполняет любую программу. Процессор повторяет цикл выборки и исполнения, складывает числа сумматором из модуля 4 и прыгает по командам перехода, из которых получаются циклы. CPython раскладывает ваш код на простые команды и выполняет их тем же циклом. А чтобы процессор не простаивал, память выстроена ступенями от регистров до диска.',
      'In this module you built a computer out of what you knew before. The program lies in memory next to the data, and that is why one machine runs any program. The processor repeats the fetch–decode–execute cycle, adds numbers with the adder of module 4 and jumps along jump instructions, which make loops. CPython breaks your code into simple commands and runs them with the same cycle. And so that the processor does not stand idle, memory is arranged in steps from registers to disk.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
