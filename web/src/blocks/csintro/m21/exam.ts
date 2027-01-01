// The exam of module 21 (csintro.exam.m21): training a perceptron that
// classifies at least 95% of hidden points correctly (critical, 30), the
// behaviour of a search and of minimax (critical, 20), diagnosing
// overfitting from two errors (20), what a bigram model predicts (20) and
// random.choices from the documentation (beyond, 10), plus an "explain"
// question on XOR and two layers. Every task has alternatives, so a retake
// draws another variant.

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { examTab, examTask, mcq, options, predict } from '../shared';
import { BIGRAMS_REF, EXAM_PICK, EXAM_SAMPLE, EXAM_TASKS, EXAM_TRAIN_A, EXAM_TRAIN_B, NEXT_REF, WINS_REF } from './tasks';

export const EXAM_QUIZ: QuizItem[] = [
  predict('csintro.exam.m21.e-search-a', bi('Что напечатает программа? Это минимакс для игры со спичками, где можно взять одну или две спички.', 'What will the program print? This is minimax for the matches game where one or two matches may be taken.'),
    WINS_REF.replace('(1, 2, 3)', '(1, 2)') + '\n\nprint([n for n in range(1, 10) if not wins(n)])\n',
    {
      options: options(
        ['[3, 6, 9]', bi('Из 3 спичек любой ход оставляет сопернику 1 или 2, а оттуда он забирает всё. Каждая следующая проигрышная позиция на 3 дальше.', 'From 3 matches any move leaves the opponent 1 or 2, and from there he takes everything. Each next losing position is 3 further on.')],
        ['[4, 8]', bi('Так было бы, если бы можно было брать до трёх спичек, как в уроке.', 'That would be if up to three matches could be taken, as in the lesson.')],
        ['[2, 4, 6, 8]', bi('Из 2 спичек можно взять обе и выиграть, поэтому 2 — выигрышная позиция.', 'From 2 matches one can take both and win, so 2 is a winning position.')],
      ),
      concepts: ['csintro.search-as-ai', 'csintro.game-tree'],
    }),
  mcq('csintro.exam.m21.e-search-b', bi('Поиск в ширину для кувшинов на 3 и 5 литров вернул 6 для цели 4. Сколько вернёт тот же поиск для цели 3?', 'Breadth-first search for jugs of 3 and 5 litres returned 6 for the target 4. What will the same search return for the target 3?'),
    options(
      [bi('1', '1'), bi('Достаточно одного действия: наполнить трёхлитровый кувшин.', 'One action is enough: fill the three-litre jug.')],
      [bi('6', '6'), bi('Цель другая, и состояние (3, 0) лежит в одном шаге от начала.', 'The target is different, and the state (3, 0) lies one step from the start.')],
      [bi('None', 'None'), bi('Три литра отмерить можно: это объём одного из кувшинов.', 'Three litres can be measured: it is the volume of one of the jugs.')],
    ), { concepts: ['csintro.search-as-ai'] }),
  mcq('csintro.exam.m21.e-overfit-a', bi('Сеть, которая распознаёт рукописные цифры почтовых индексов, на обучающих картинках ошибается в 0,5 % случаев, а на отложенных — в 12 %. Что верно?', 'A network that recognises handwritten digits of postcodes errs on 0.5% of the training pictures and on 12% of those held back. What is true?'),
    options(
      [bi('Сеть переобучилась: помогут больше примеров, сеть поменьше или выбор по ошибке на отложенных картинках', 'The network has overfitted: more examples, a smaller network or choosing by the error on held-back pictures will help'), bi('Большой разрыв между двумя ошибками — признак переобучения.', 'A big gap between the two errors is a sign of overfitting.')],
      [bi('Сеть слишком проста', 'The network is too simple'), bi('Слишком простая сеть ошибалась бы и на обучающих картинках.', 'A network that is too simple would err on the training pictures too.')],
      [bi('Отложенные картинки испорчены', 'The held-back pictures are spoiled'), bi('Нет оснований так думать: разрыв типичен для переобучения.', 'There is no reason to think so: the gap is typical of overfitting.')],
    ), { concepts: ['csintro.overfitting'] }),
  mcq('csintro.exam.m21.e-overfit-b', bi('В модели «Маленькая сеть» самую большую сеть выбрали по ошибке на обучающих пирогах. Чем это плохо?', 'In the model “A small network” the biggest network was chosen by its error on the training pies. What is wrong with that?'),
    options(
      [bi('Эта ошибка почти нулевая у любой достаточно большой сети и ничего не говорит о новых пирогах', 'That error is almost zero for any big enough network and says nothing about new pies'), bi('Только отложенные пироги показывают обобщение.', 'Only held-back pies show generalization.')],
      [bi('Ничем, меньшая ошибка всегда лучше', 'Nothing, a smaller error is always better'), bi('Меньшая ошибка на знакомых примерах не значит меньшую ошибку на новых.', 'A smaller error on familiar examples does not mean a smaller error on new ones.')],
      [bi('Большие сети учатся медленнее', 'Big networks learn more slowly'), bi('Дело не в скорости, а в том, что проверка не видит переобучения.', 'It is not about speed but about the check not seeing overfitting.')],
    ), { concepts: ['csintro.overfitting', 'csintro.generalization'] }),
  predict('csintro.exam.m21.e-lm-a', bi('Что напечатает программа?', 'What will the program print?'),
    `${BIGRAMS_REF}\n${NEXT_REF}\n\ncounts = bigrams('a b a c a b c b'.split())\nprint(predict_next(counts, 'a'), predict_next(counts, 'b'), predict_next(counts, 'c'))\n`,
    {
      options: options(
        ['b a a', bi('После «a» дважды «b» и раз «c»; после «b» по разу «a» и «c», и по алфавиту первое «a»; после «c» по разу «a» и «b», первое «a».', 'After “a” came “b” twice and “c” once; after “b” came “a” and “c” once each, and alphabetically “a” is first; after “c” came “a” and “b” once each, and “a” is first.')],
        ['b c b', bi('При равенстве выбирается первое по алфавиту, а не последнее увиденное.', 'On a tie the first in alphabetical order is chosen, not the last one seen.')],
        ['c a a', bi('«b» шло после «a» дважды, а «c» один раз.', '“b” came after “a” twice, and “c” once.')],
      ),
      concepts: ['csintro.language-model'],
    }),
  predict('csintro.exam.m21.e-lm-b', bi('Что напечатает программа?', 'What will the program print?'),
    `${BIGRAMS_REF}\n\ncounts = bigrams('to be or not to be'.split())\nprint(counts['to'], len(counts))\n`,
    {
      options: options(
        ["{'be': 2} 4", bi('После «to» оба раза шло «be»; записи есть у «to», «be», «or» и «not», а у последнего «be» продолжения нет, но запись у «be» уже есть.', 'After “to” came “be” both times; there are entries for “to”, “be”, “or” and “not”, and the last “be” has no continuation, but “be” already has an entry.')],
        ["{'be': 2} 5", bi('Слов в тексте шесть, но разных первых слов в парах только четыре.', 'The text has six words, but only four different first words in the pairs.')],
        ["{'be': 1} 4", bi('Пара «to be» встретилась дважды.', 'The pair “to be” occurred twice.')],
      ),
      concepts: ['csintro.language-model'],
    }),
];

const quizTask = (id: string, pool: string, weight: number, critical = false): ExamTask => ({ id, weight, pool, kind: 'quiz', ...(critical ? { critical: true } : {}), item: EXAM_QUIZ.find((q) => q.id === id)! });

export const EXAM_M21: Exam = {
  id: 'csintro.exam.m21',
  block: 'csintro',
  title: bi('Экзамен модуля 21', 'Module 21 exam'),
  intro: bi(
    'Экзамен проверяет, умеете ли вы обучить перцептрон так, чтобы он верно отвечал на точках, которых не видел, предсказать поведение поиска и минимакса, распознать переобучение по двум ошибкам и предсказать ответ модели пар слов. Код пишется в редакторах выше, а одно задание потребует прочитать справку Python, которой в уроках не было.',
    'The exam checks whether you can train a perceptron so that it answers correctly on points it has not seen, predict how a search and minimax behave, recognise overfitting from two errors and predict the answer of a word-pair model. Code is written in the editors above, and one task will require reading Python documentation that the lessons did not cover.'),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['docs.python.org'],
  inTab: examTab(EXAM_TASKS),
  tasks: [
    examTask(EXAM_TRAIN_A, { weight: 30, critical: true, pool: 'train', prompt: EXAM_TRAIN_A.prompt, concepts: ['csintro.perceptron', 'csintro.machine-learning'] }),
    examTask(EXAM_TRAIN_B, { weight: 30, critical: true, pool: 'train', prompt: EXAM_TRAIN_B.prompt, concepts: ['csintro.perceptron', 'csintro.machine-learning'] }),
    quizTask('csintro.exam.m21.e-search-a', 'search', 20, true),
    quizTask('csintro.exam.m21.e-search-b', 'search', 20, true),
    quizTask('csintro.exam.m21.e-overfit-a', 'overfit', 20),
    quizTask('csintro.exam.m21.e-overfit-b', 'overfit', 20),
    quizTask('csintro.exam.m21.e-lm-a', 'lm', 20),
    quizTask('csintro.exam.m21.e-lm-b', 'lm', 20),
    examTask(EXAM_PICK, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_PICK.prompt, solutionTokens: ['random.Random', 'choices', 'weights'] }),
    examTask(EXAM_SAMPLE, { weight: 10, beyond: true, pool: 'beyond', prompt: EXAM_SAMPLE.prompt, solutionTokens: ['random.Random', 'choices', 'k='] }),
  ],
  explain: [
    {
      id: 'csintro.m21.x-xor',
      prompt: bi('Перцептрон не может научиться «исключающему ИЛИ», а сеть из трёх таких же нейронов может. Объясните почему и как устроена эта сеть.', 'A perceptron cannot learn “exclusive OR”, while a network of three such neurons can. Explain why and how this network is built.'),
      keyPoints: [
        bi('Перцептрон отвечает по знаку взвешенной суммы, то есть делит точки одной прямой.', 'A perceptron answers by the sign of a weighted sum, that is, it divides the points by one line.'),
        bi('Точки (0, 1) и (1, 0) с ответом 1 лежат в противоположных углах, и никакая прямая не отделит их от (0, 0) и (1, 1); дольше учить бесполезно.', 'The points (0, 1) and (1, 0) with the answer 1 lie in opposite corners, and no line separates them from (0, 0) and (1, 1); training longer is useless.'),
        bi('В сети первый слой из двух нейронов проводит две прямые, например «хотя бы одна единица» (ИЛИ) и «обе единицы» (И).', 'In the network the first layer of two neurons draws two lines, for example “at least one 1” (OR) and “both are 1” (AND).'),
        bi('Выходной нейрон получает их ответы и срабатывает, когда первый сказал 1, а второй 0, выделяя полосу между прямыми.', 'The output neuron gets their answers and fires when the first said 1 and the second said 0, picking out the strip between the lines.'),
      ],
    },
  ],
};
