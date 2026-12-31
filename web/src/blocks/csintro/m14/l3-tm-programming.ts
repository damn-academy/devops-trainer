// Lesson 14.3 «Программирование машины Тьюринга» (csintro.tm-programming):
// practice with fading support. A worked example with subgoals (the
// palindrome of a and b), binary addition with hints and balanced brackets
// without hints, the problem the automaton of lesson 14.1 could not solve.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, options, quiz, text } from '../shared';
import { BIN_ADD, BRACKETS, PALINDROME, PALINDROME_TASK } from './machines';
import { R } from './refs';
import { tm, tmTask } from './tm';
import { uses } from './uses';

export const L3_QUIZ: QuizItem[] = [
  {
    id: 'csintro.m14.q3-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку подцели одного прохода машины, которая проверяет палиндром.', 'Put in order the subgoals of one pass of the machine that checks a palindrome.'),
    steps: [
      { id: 'remember', text: bi('Стереть первый символ и запомнить его состоянием', 'Erase the first symbol and remember it in the state') },
      { id: 'run', text: bi('Добежать вправо до конца слова', 'Run right to the end of the word') },
      { id: 'compare', text: bi('Сравнить последний символ с запомненным', 'Compare the last symbol with the remembered one') },
      { id: 'erase', text: bi('Стереть последний символ, если он совпал', 'Erase the last symbol if it matched') },
      { id: 'back', text: bi('Вернуться влево к началу оставшегося слова', 'Go back left to the start of the remaining word') },
    ],
    concepts: ['csintro.turing-machine', 'csintro.state'],
  },
  mcq('csintro.m14.q3-states', bi('Почему у машины-палиндрома два похожих состояния `have_a` и `have_b`, которые делают одно и то же, то есть бегут вправо?', 'Why does the palindrome machine have two similar states `have_a` and `have_b` that do the same thing, running right?'),
    options(
      [bi('Состояние — единственное место, где машина может помнить стёртый символ, пока головка далеко от него', 'The state is the only place where the machine can remember the erased symbol while the head is far from it'), bi('Верно: символ стёрт с ленты, и сравнить его в конце слова можно, только если он «зашит» в состояние.', 'Right: the symbol is erased from the tape, and it can be compared at the end of the word only if it is built into the state.')],
      [bi('Так быстрее: два состояния делают по шагу каждый', 'It is faster: two states each make a step'), bi('Машина в каждый момент находится только в одном состоянии, поэтому второе состояние ничего не ускоряет, а служит памятью о стёртой букве.', 'The machine is in one state at any moment, so the second state speeds nothing up; it serves as memory of the erased letter.')],
      [bi('Без второго состояния машина не остановится', 'Without the second state the machine would not halt'), bi('Машина останавливается в состояниях `yes` и `no`, а состояния `have_a` и `have_b` к остановке отношения не имеют.', 'The machine halts in the states `yes` and `no`, and the states `have_a` and `have_b` have nothing to do with the halt.')],
    ), { concepts: ['csintro.state', 'csintro.transition-table'] }),
];

export const L3: Lesson = {
  id: 'csintro.tm-programming',
  block: 'csintro',
  title: bi('Программирование машины Тьюринга', 'Programming the Turing machine'),
  summary: bi(
    'Таблицу машины Тьюринга пишут так же, как программу: разбивают задачу на подцели и собирают из них состояния. Урок разбирает готовую машину, которая проверяет палиндром, затем предлагает с подсказками сложить два двоичных числа, а без подсказок проверить скобки, с чем не справился конечный автомат.',
    'The table of a Turing machine is written like a program: the task is split into subgoals, and the states are built from them. The lesson takes apart a ready machine that checks a palindrome, then gives binary addition with hints and, without hints, the bracket check the finite automaton could not do.'),
  introduces: [],
  uses: uses('turing-machine', 'tape', 'head', 'transition-table', 'halt', 'state', 'accept-reject', 'finite-automaton', 'decomposition', 'binary-addition', 'carry'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.sepTuring, R.turing1936], en: [R.sepTuring, R.turing1936] },
  sections: [
    text('hook',
      'В Python вы пишете `if`, циклы и функции, а у машины Тьюринга есть только строки таблицы. Тем не менее программировать её можно тем же приёмом, что и на Python: разбить задачу на шаги, которые легко описать, и каждому шагу отвести одно или несколько состояний. Посмотрим, как это делается, на машине, которая проверяет, читается ли слово из букв a и b одинаково слева направо и справа налево.',
      'In Python you write `if`, loops and functions, while a Turing machine has nothing but the rows of its table. Even so, it can be programmed by the same method as Python: split the task into steps that are easy to describe and give each step one or more states. Let us see how this is done on a machine that checks whether a word of the letters a and b reads the same left to right and right to left.',
      'hook'),
    text('plan',
      'Машина сравнивает крайние буквы и стирает их, пока слово не кончится. Один проход состоит из пяти подцелей. Сначала машина стирает первую букву и запоминает её, переходя в состояние `have_a` или `have_b`: стёртую букву больше негде хранить, кроме как в самом состоянии. Затем она бежит вправо до пустой клетки за концом слова. Шаг влево приводит её к последней букве, и в состоянии `check_a` или `check_b` она сравнивает её с запомненной. Если буквы совпали, машина стирает и последнюю букву, а состояние `back` ведёт головку влево до пустой клетки перед словом, откуда начинается следующий проход. Если буквы не совпали, машина переходит в `no` и останавливается; если стирать больше нечего, она переходит в принимающее состояние `yes`.',
      'The machine compares the outermost letters and erases them until the word runs out. One pass consists of five subgoals. First the machine erases the first letter and remembers it by entering the state `have_a` or `have_b`: there is nowhere else to keep the erased letter than in the state itself. Then it runs right to the blank cell after the end of the word. A step left brings it to the last letter, and in the state `check_a` or `check_b` it compares that letter with the remembered one. If the letters match, the machine erases the last one too, and the state `back` takes the head left to the blank cell before the word, where the next pass begins. If the letters do not match, the machine enters `no` and halts; if there is nothing left to erase, it enters the accepting state `yes`.',
      'explain'),
    text('palindrome-intro',
      'Прогоните машину на слове `abba` по шагам и найдите в таблице каждую из пяти подцелей. Затем подайте `abab` и предскажите, в каком состоянии и на каком проходе машина остановится. Кнопка «Проверить» прогонит эту машину на случайных словах: разобранный пример проходит проверку, и вы увидите, как выглядит засчитанное задание.',
      'Run the machine step by step on the word `abba` and find each of the five subgoals in the table. Then give it `abab` and predict in which state and on which pass the machine will halt. The Check button runs this machine on random words: the worked example passes the check, and you will see what a passed task looks like.',
      'look'),
    tm('palindrome', { source: PALINDROME, inputs: ['abba', 'abab', 'aba', ''], task: PALINDROME_TASK, machineId: PALINDROME_TASK.id, title: bi('Разобранный пример: палиндром из a и b', 'Worked example: a palindrome of a and b') }),
    text('palindrome-meaning',
      'На слове `abab` машина стирает первую `a`, добегает до конца и видит `b`: в состоянии `check_a` на букве `b` она переходит в `no` уже на первом проходе. Обратите внимание, сколько ходьбы требует даже простая проверка: на слове длины n машина делает порядка n² шагов, потому что на каждом проходе пробегает остаток слова дважды. Машина Тьюринга нужна не для скорости, а для того, чтобы точно сказать, что в принципе можно вычислить.',
      'On the word `abab` the machine erases the first `a`, runs to the end and sees `b`: in the state `check_a` on the letter `b` it enters `no` already on the first pass. Notice how much walking even a simple check takes: on a word of length n the machine makes on the order of n² steps, because on each pass it runs over the rest of the word twice. The Turing machine is not meant for speed but for saying precisely what can be computed at all.',
      'explain'),
    text('add-intro',
      'Теперь машина должна сложить два двоичных числа, записанных через плюс: из `101+11` должно получиться `1000`. Удобный план — переносить второе число в первое по единице: пока второе число не нуль, вычесть из него единицу и прибавить единицу к первому. Вычитание единицы устроено зеркально прибавлению из урока 14.2: машина идёт от правого края второго числа влево и превращает нули в единицы, пока не найдёт единицу, а её превращает в нуль. Если вместо единицы машина дошла до плюса, второе число было нулём, и сложение закончено: остаётся стереть плюс и то, что справа от него.',
      'Now the machine must add two binary numbers written with a plus between them: `101+11` must become `1000`. A convenient plan is to move the second number into the first one unit at a time: while the second number is not zero, subtract one from it and add one to the first. Subtracting one mirrors the addition of lesson 14.2: the machine goes left from the right end of the second number, turning zeros into ones until it finds a one, which it turns into a zero. If the machine reaches the plus instead of a one, the second number was zero, and the addition is over: what remains is to erase the plus and everything to its right.',
      'practice'),
    howto('add-howto',
      'В заготовке уже есть состояния `right` (бежать к правому краю) и `dec` (вычесть единицу). Пустые состояния `to_plus` и `inc` ждут правил: первое ведёт головку влево до плюса, второе прибавляет единицу к первому числу и отправляет машину снова в `right`. Не забудьте случай, когда `dec` встречает плюс, и уборку ленты перед `done`.',
      'The starter already has the states `right` (run to the right end) and `dec` (subtract one). The empty states `to_plus` and `inc` are waiting for rules: the first takes the head left to the plus, the second adds one to the first number and sends the machine back to `right`. Do not forget the case when `dec` meets the plus, and the clean-up of the tape before `done`.'),
    tmTask('add', BIN_ADD, {
      title: bi('Задача: сложить два двоичных числа', 'Task: add two binary numbers'),
      prompt: bi('Допишите машину так, чтобы из `a+b` на ленте осталась сумма a + b в двоичной записи без лишних символов, а машина остановилась в состоянии `done`. Проверка подаёт числа от 0 до 31.', 'Complete the machine so that `a+b` leaves the sum a + b in binary on the tape with no other symbols, and the machine halts in the state `done`. The check gives it numbers from 0 to 31.'),
      inputs: ['11+1', '101+11', '0+0'],
    }),
    text('brackets-intro',
      'В последней задаче урока нужно проверить, сбалансированы ли скобки, то есть решить задачу, с которой не справился конечный автомат. Подсказок к ней нет, есть только одна мысль: машине Тьюринга не нужен счётчик, потому что она может переписывать символы на ленте. Если найти пару из открывающей и закрывающей скобки, которые соответствуют друг другу, и заменить обе каким-нибудь другим символом, задача станет меньше.',
      'The last task of the lesson is to check whether the brackets are balanced, the problem the finite automaton could not solve. There are no hints, only one idea: a Turing machine needs no counter, because it can overwrite the symbols on the tape. If you find a pair of an opening and a closing bracket that match each other and replace both with some other symbol, the task gets smaller.',
      'practice'),
    tmTask('brackets', BRACKETS, {
      title: bi('Задача: сбалансированные скобки', 'Task: balanced brackets'),
      prompt: bi('Напишите машину, которая останавливается в принимающем состоянии `yes`, если скобки на ленте сбалансированы, и в любом другом состоянии, если нет. Пустая строка сбалансирована.', 'Write a machine that halts in the accepting state `yes` if the brackets on the tape are balanced and in any other state if they are not. The empty string is balanced.'),
      inputs: ['(())', '()()', '(()', ')('],
    }),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
