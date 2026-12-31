// The final lesson of module 21 (csintro.m21.final): a quiz of five items on
// the whole module, and the placement items of the module (the key one is
// one learning step of the perceptron, solved in an editor).

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, placeCode, predict, quiz, text } from '../shared';
import { R } from './refs';
import { PLACE_TRAIN_STEP } from './tasks';
import { uses } from './uses';

export const TRAIN_BUG: BugfindItem = {
  id: 'csintro.m21.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Перцептрон после обучения по этой функции ошибается на обучающих точках так же часто, как до него, а веса растут без конца. В какой строке ошибка?', 'After training with this function the perceptron errs on the training points as often as before, and the weights grow without end. Which line has the bug?'),
  code: 'def train_step(w, point, label, rate):\n    x, y = point\n    guess = 1 if w[0] * x + w[1] * y + w[2] > 0 else 0\n    error = guess - label\n    return [w[0] + rate * error * x, w[1] + rate * error * y, w[2] + rate * error]\n',
  bug: [4],
  why: {
    4: bi('Ошибка должна быть `label - guess`. С обратным знаком перцептрон при ответе «нет» вместо «да» уменьшает сумму для этой точки, то есть отходит от правильного ответа.', 'The error must be `label - guess`. With the opposite sign, when the perceptron says “no” instead of “yes”, it lowers the sum for this point, that is, moves away from the right answer.'),
    3: bi('Эта строка верна: ответ 1, если взвешенная сумма больше нуля.', 'This line is correct: the answer is 1 if the weighted sum is greater than zero.'),
    5: bi('Эта строка верна при верной ошибке: каждый вес сдвигается на шаг, умноженный на ошибку и свой вход.', 'This line is correct given the right error: each weight moves by the step times the error and its input.'),
  },
  concepts: ['csintro.perceptron', 'csintro.gradient-descent-intuition'],
};

export const FINAL_QUIZ: QuizItem[] = [
  TRAIN_BUG,
  predict('csintro.m21.qf-net', bi('Что напечатает программа?', 'What will the program print?'),
    'def neuron(inputs, weights, bias):\n    total = bias\n    for x, w in zip(inputs, weights):\n        total = total + x * w\n    return 1 if total > 0 else 0\n\n\nfor a, b in [(0, 0), (0, 1), (1, 1)]:\n    print(neuron([a, b], [1, 1], -1.5), end=" ")\n',
    {
      options: options(
        ['0 0 1', bi('Сумма больше нуля, только когда оба входа равны 1: 1 + 1 − 1,5 = 0,5. Этот нейрон работает как вентиль И.', 'The sum is above zero only when both inputs are 1: 1 + 1 − 1.5 = 0.5. This neuron works as an AND gate.')],
        ['0 1 1', bi('Так отвечал бы нейрон со сдвигом −0,5, вентиль ИЛИ. Здесь для (0, 1) сумма 1 − 1,5 = −0,5.', 'That is how a neuron with the bias −0.5, an OR gate, would answer. Here for (0, 1) the sum is 1 − 1.5 = −0.5.')],
        ['0 1 0', bi('Это «исключающее ИЛИ», а один нейрон его не вычисляет.', 'That is “exclusive OR”, and one neuron does not compute it.')],
      ),
      concepts: ['csintro.neural-network', 'csintro.weight'],
    }),
  {
    id: 'csintro.m21.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте задачу с подходом, который для неё естественнее всего.', 'Match each problem with the approach most natural for it.'),
    pairs: [
      { id: 'a', left: bi('Найти кратчайшую последовательность ходов в головоломке с переливанием', 'Find the shortest sequence of moves in a pouring puzzle'), right: bi('поиск в пространстве состояний', 'search in a state space'), why: bi('Состояния и действия известны точно, и поиск в ширину найдёт кратчайший путь.', 'The states and actions are known exactly, and breadth-first search finds the shortest path.') },
      { id: 'b', left: bi('Выбрать ход в крестиках-ноликах против сильного соперника', 'Choose a move in tic-tac-toe against a strong opponent'), right: bi('минимакс на дереве игры', 'minimax on a game tree'), why: bi('Соперник мешает, поэтому оценка хода — худший для нас из его ответов.', 'The opponent gets in the way, so the score of a move is the worst of its replies for us.') },
      { id: 'c', left: bi('Отличить спелые яблоки от неспелых по сотне примеров', 'Tell ripe apples from unripe ones by a hundred examples'), right: bi('машинное обучение', 'machine learning'), why: bi('Правило трудно записать, а примеры с ответами есть.', 'The rule is hard to write down, while examples with answers exist.') },
      { id: 'd', left: bi('Подсказать следующее слово при наборе сообщения', 'Suggest the next word while a message is being typed'), right: bi('языковая модель', 'a language model'), why: bi('Модель оценивает, какие продолжения вероятнее.', 'The model estimates which continuations are likelier.') },
    ],
    concepts: ['csintro.search-as-ai', 'csintro.machine-learning', 'csintro.language-model'],
  } as QuizItem,
  mcq('csintro.m21.qf-overfit', bi('Две сети учили угадывать цену пирога. Ошибка первой на обучающих пирогах 2, на отложенных 15; второй — 8 и 9. Какую выбрать для работы на рынке?', 'Two networks were taught to guess the price of a pie. The first errs by 2 on the training pies and by 15 on those held back; the second by 8 and 9. Which should be chosen for work at the market?'),
    options(
      [bi('Вторую: на новых пирогах она ошибается меньше', 'The second: it errs less on new pies'), bi('Для работы важна ошибка на примерах, которых сеть не видела; первая сеть переобучилась.', 'What matters for work is the error on examples the network has not seen; the first network has overfitted.')],
      [bi('Первую: на обучающих пирогах она точнее', 'The first: it is more accurate on the training pies'), bi('Цены обучающих пирогов уже известны; сеть нужна для новых, а на них первая ошибается на 15.', 'The prices of the training pies are already known; the network is needed for new ones, and on them the first errs by 15.')],
      [bi('Любую, ошибки в среднем одинаковые', 'Either, the errors are the same on average'), bi('Среднее двух ошибок смешивает разные вещи: важна только ошибка на отложенных пирогах.', 'Averaging the two errors mixes different things: only the error on the pies held back matters.')],
    ), { concepts: ['csintro.overfitting', 'csintro.generalization'] }),
  mcq('csintro.m21.qf-check', bi('Модель предложила вам функцию на Python для подсчёта пар слов. Что разумно сделать перед тем, как использовать её?', 'A model has suggested a Python function to count pairs of words. What is sensible to do before using it?'),
    options(
      [bi('Запустить её на примере, где ответ известен, и сверить результат', 'Run it on an example with a known answer and compare the result'), bi('Модель выдаёт правдоподобный текст, а верность кода проверяет только запуск.', 'The model produces plausible text, and only running the code checks that it is correct.')],
      [bi('Ничего, модели обучены на огромных текстах', 'Nothing, the models are trained on enormous texts'), bi('Огромные тексты делают ответ правдоподобным, но не гарантируют, что он верен.', 'Enormous texts make the answer plausible but do not guarantee that it is correct.')],
      [bi('Спросить модель, уверена ли она', 'Ask the model whether it is sure'), bi('Ответ на этот вопрос — такое же продолжение текста и ничего не проверяет.', 'The answer to this question is the same kind of text continuation and checks nothing.')],
    ), { concepts: ['csintro.language-model'] }),
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  mcq('csintro.m21.pl-q-xor', bi('Почему один перцептрон не может научиться «исключающему ИЛИ»?', 'Why can one perceptron not learn “exclusive OR”?'),
    options(
      [bi('Он делит точки одной прямой, а точки с ответом 1 лежат в противоположных углах', 'It divides the points by one line, and the points with the answer 1 lie in opposite corners'), bi('Никакая прямая не отделит (0, 1) и (1, 0) от (0, 0) и (1, 1).', 'No line separates (0, 1) and (1, 0) from (0, 0) and (1, 1).')],
      [bi('Ему не хватает проходов обучения', 'It lacks passes of training'), bi('Лишние проходы не помогут: нужных весов не существует.', 'Extra passes do not help: the needed weights do not exist.')],
      [bi('Его шаг обучения слишком велик', 'Its learning step is too big'), bi('Шаг тут ни при чём: ни одна прямая задачу не решает.', 'The step has nothing to do with it: no line solves the problem.')],
    ), { concepts: ['csintro.perceptron'] }),
  mcq('csintro.m21.pl-q-held', bi('Зачем при обучении модели откладывают часть примеров?', 'Why is part of the examples held back when a model is trained?'),
    options(
      [bi('Чтобы проверить её на примерах, которых она не видела, и заметить переобучение', 'To check it on examples it has not seen and notice overfitting'), bi('Ошибка на обучающих примерах может быть почти нулевой и у переобученной модели.', 'The error on the training examples can be almost zero even for an overfitted model.')],
      [bi('Чтобы обучение шло быстрее', 'So that training goes faster'), bi('Скорость тут вторична: главное — честная проверка.', 'Speed is secondary here: the main thing is an honest check.')],
      [bi('Чтобы модель не запомнила ответы', 'So that the model does not memorise the answers'), bi('Запомнить обучающие примеры модель всё равно может; отложенные нужны, чтобы это обнаружить.', 'The model may still memorise the training examples; the held-back ones are needed to detect it.')],
    ), { concepts: ['csintro.generalization'] }),
];

export const M21_PLACEMENT: PlacementTask[] = [
  placeCode(PLACE_TRAIN_STEP, { id: 'csintro.m21.pl-train-step', level: 'intermediate', key: true, concepts: ['csintro.perceptron', 'csintro.weight'] }),
  { id: 'csintro.m21.pl-xor', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.perceptron'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m21.pl-held', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.generalization'], item: PLACEMENT_QUIZ[1] },
];

export const FINAL: Lesson = {
  id: 'csintro.m21.final',
  block: 'csintro',
  title: bi('Итог модуля 21', 'Module 21 summary'),
  summary: bi('Квиз по всему модулю: найти ошибку в шаге обучения перцептрона, предсказать ответы нейрона, подобрать подход к задаче, выбрать сеть по ошибкам и решить, что делать с кодом, который предложила модель.', 'A quiz on the whole module: find the bug in a perceptron’s learning step, predict a neuron’s answers, match an approach to a problem, choose a network by its errors and decide what to do with code a model has suggested.'),
  introduces: [],
  uses: uses('artificial-intelligence', 'search-as-ai', 'machine-learning', 'training-data', 'perceptron', 'weight', 'gradient-descent-intuition', 'neural-network', 'generalization', 'overfitting', 'language-model', 'next-token-prediction'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.aima], en: [R.aima] },
  sections: [
    text('recap',
      'В этом модуле вы прошли три способа строить разумно ведущие себя программы. Поиск перебирает состояния задачи и находит путь к цели, а в играх минимакс учитывает, что соперник мешает. Машинное обучение подбирает веса модели по примерам с ответами: перцептрон проводит одну прямую, а нейросеть из нескольких слоёв справляется и с «исключающим ИЛИ». Языковая модель угадывает следующее слово, поэтому пишет правдоподобно, но не обязательно верно. Качество любой обученной модели измеряют на примерах, которых она не видела.',
      'In this module you went through three ways of building programs that behave intelligently. Search goes through the states of a problem and finds a path to the goal, and in games minimax takes into account that the opponent gets in the way. Machine learning chooses a model’s weights from examples with answers: a perceptron draws one line, and a neural network of several layers copes with “exclusive OR” too. A language model guesses the next word, so it writes plausibly but not necessarily correctly. The quality of any trained model is measured on examples it has not seen.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
