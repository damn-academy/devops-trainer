// Code tasks of module 21 «Искусственный интеллект»: search in a state space
// (the water jugs) and minimax (the matches game), the perceptron — its
// answer, one learning step and training judged on hidden points by the
// layer csintro.learn (learn-layer.ts) — the XOR network of step neurons,
// the bigram language model on the fairy tales of Bregenz-on-Lethe, the
// module exam and the placement check.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';
import type { LearnTest } from './learn-layer';

const LEARN = ['csintro.learn'];

// ── 21.1 ──

export const POURS_REF = `from collections import deque


def fewest_pours(a, b, target):
    start = (0, 0)
    seen = {start}
    queue = deque([(start, 0)])
    while queue:
        (x, y), steps = queue.popleft()
        if x == target or y == target:
            return steps
        pour_ab = min(x, b - y)
        pour_ba = min(y, a - x)
        for state in [(a, y), (x, b), (0, y), (x, 0), (x - pour_ab, y + pour_ab), (x + pour_ba, y - pour_ba)]:
            if state not in seen:
                seen.add(state)
                queue.append((state, steps + 1))
    return None
`;

const POURS_STARTER = {
  ru: "from collections import deque\n\n\ndef fewest_pours(a, b, target):\n    start = (0, 0)              # оба кувшина пусты\n    seen = {start}\n    queue = deque([(start, 0)])  # состояние и число переливаний до него\n    while queue:\n        (x, y), steps = queue.popleft()\n        if x == target or y == target:\n            return steps\n        # перечислите шесть состояний, в которые можно попасть за одно\n        # действие, и поставьте в очередь те, которых ещё не было\n        ...\n    return None\n\n\nprint(fewest_pours(3, 5, 4))\n",
  en: "from collections import deque\n\n\ndef fewest_pours(a, b, target):\n    start = (0, 0)              # both jugs are empty\n    seen = {start}\n    queue = deque([(start, 0)])  # a state and the number of pourings to reach it\n    while queue:\n        (x, y), steps = queue.popleft()\n        if x == target or y == target:\n            return steps\n        # list the six states reachable in one action\n        # and queue the ones not seen before\n        ...\n    return None\n\n\nprint(fewest_pours(3, 5, 4))\n",
};

export const POURS: CsTask = {
  id: 'csintro-m21-pours',
  title: bi('Кувшины молочника', 'The milkman’s jugs'),
  prompt: bi(
    'У молочника кувшины на `a` и `b` литров и бочка молока, а покупатель просит ровно `target` литров. За одно действие можно наполнить кувшин доверху из бочки, вылить кувшин в бочку или переливать из одного кувшина в другой, пока первый не опустеет или второй не наполнится. Напишите `fewest_pours(a, b, target)`: наименьшее число действий, после которого в одном из кувшинов окажется `target` литров, или `None`, если это невозможно. Состояние — пара `(x, y)`, сколько литров в каждом кувшине, и поиск в ширину из модуля 12 находит кратчайший путь по таким состояниям.',
    'A milkman has jugs of `a` and `b` litres and a barrel of milk, and a customer asks for exactly `target` litres. In one action one can fill a jug to the top from the barrel, pour a jug back into the barrel, or pour from one jug into the other until the first is empty or the second is full. Write `fewest_pours(a, b, target)`: the smallest number of actions after which one of the jugs holds `target` litres, or `None` if that is impossible. A state is a pair `(x, y)`, how many litres are in each jug, and the breadth-first search of module 12 finds the shortest path through such states.'),
  starter: POURS_STARTER,
  tests: [
    { kind: 'values', id: 'example', fn: 'fewest_pours', cases: [{ args: [3, 5, 4], expect: 6 }, { args: [2, 4, 3], expect: null }, { args: [4, 9, 6], expect: 8 }, { args: [3, 5, 0], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'fewest_pours', ref: POURS_REF, gen: 'def gen(rng, i):\n    a = rng.randint(1, 9)\n    b = rng.randint(a, 13)\n    return [a, b, rng.randint(1, b)]\n', count: 60 },
  ],
  pass: [POURS_REF],
  fail: [
    POURS_REF.replace('(x - pour_ab, y + pour_ab), (x + pour_ba, y - pour_ba)', '(0, y + x), (x + y, 0)'),
    POURS_REF.replace('queue.popleft()', 'queue.pop()'),
  ],
};

export const WINS_REF = 'def wins(n):\n    if n == 0:\n        return False\n    for take in (1, 2, 3):\n        if take <= n and not wins(n - take):\n            return True\n    return False\n';

export const WINS: CsTask = {
  id: 'csintro-m21-wins',
  title: bi('Игра со спичками', 'The matches game'),
  prompt: bi(
    'На столе `n` спичек, двое по очереди берут одну, две или три, и проигрывает тот, кому нечего взять. Напишите `wins(n)`: `True`, если тот, кто ходит сейчас, может выиграть при любой игре соперника. Позиция выигрышная, если есть ход в позицию, проигрышную для соперника; это минимакс из модели «Дерево игры», только оценок две.',
    'There are `n` matches on the table, two players take one, two or three in turn, and the one with nothing to take loses. Write `wins(n)`: `True` if the player to move can win however the opponent plays. A position is winning if there is a move into a position losing for the opponent; this is the minimax of the model “The game tree”, only with two scores.'),
  starter: 'def wins(n):\n    if n == 0:\n        return False\n    ...\n\n\nprint([n for n in range(1, 13) if not wins(n)])\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'wins', cases: [{ args: [0], expect: false }, { args: [1], expect: true }, { args: [4], expect: false }, { args: [7], expect: true }, { args: [12], expect: false }] },
    { kind: 'property', id: 'random', fn: 'wins', ref: WINS_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 18)]\n', count: 30 },
  ],
  pass: [WINS_REF, 'def wins(n):\n    return n % 4 != 0\n'],
  fail: ['def wins(n):\n    if n == 0:\n        return False\n    for take in (1, 2, 3):\n        if take <= n and wins(n - take):\n            return True\n    return False\n', 'def wins(n):\n    return n % 2 == 1\n'],
};

// ── 21.2 ──

export const PREDICT_REF = 'def predict(w, point):\n    x, y = point\n    if w[0] * x + w[1] * y + w[2] > 0:\n        return 1\n    return 0\n';
export const STEP_REF = 'def train_step(w, point, label, rate):\n    x, y = point\n    guess = 1 if w[0] * x + w[1] * y + w[2] > 0 else 0\n    error = label - guess\n    return [w[0] + rate * error * x, w[1] + rate * error * y, w[2] + rate * error]\n';

export const PREDICT: CsTask = {
  id: 'csintro-m21-predict',
  title: bi('Ответ перцептрона', 'The perceptron’s answer'),
  prompt: bi(
    'Напишите `predict(w, point)`: перцептрон с весами `w = [w1, w2, b]` получает точку `[x, y]` и возвращает 1, если взвешенная сумма `w1·x + w2·y + b` больше нуля, и 0 в остальных случаях.',
    'Write `predict(w, point)`: a perceptron with the weights `w = [w1, w2, b]` gets the point `[x, y]` and returns 1 if the weighted sum `w1·x + w2·y + b` is greater than zero, and 0 otherwise.'),
  starter: 'def predict(w, point):\n    x, y = point\n    ...\n\n\nprint(predict([1, 1, -10], [8, 7]), predict([1, 1, -10], [2, 3]))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'predict', cases: [{ args: [[1, 1, -10], [8, 7]], expect: 1 }, { args: [[1, 1, -10], [2, 3]], expect: 0 }, { args: [[1, 1, -10], [4, 6]], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'predict', ref: PREDICT_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(-5, 5), rng.randint(-5, 5), rng.randint(-20, 20)], [rng.randint(0, 10), rng.randint(0, 10)]]\n', count: 60 },
  ],
  pass: [PREDICT_REF],
  fail: ['def predict(w, point):\n    x, y = point\n    if w[0] * x + w[1] * y + w[2] >= 0:\n        return 1\n    return 0\n', 'def predict(w, point):\n    x, y = point\n    if w[0] * x + w[1] * y > 0:\n        return 1\n    return 0\n'],
};

export const TRAIN_STEP: CsTask = {
  id: 'csintro-m21-train-step',
  title: bi('Один шаг обучения', 'One learning step'),
  prompt: bi(
    'Напишите `train_step(w, point, label, rate)` по правилу Розенблатта, которое вы видели в модели. Перцептрон отвечает на точку; ошибка равна `label - ответ`, то есть 0, 1 или −1. Каждый вес сдвигается на `rate · ошибка · вход`: у `w1` вход `x`, у `w2` вход `y`, а у сдвига `b` вход всегда 1. Верните новый список весов, не меняя старый.',
    'Write `train_step(w, point, label, rate)` by Rosenblatt’s rule, which you saw in the model. The perceptron answers the point; the error is `label - answer`, that is, 0, 1 or −1. Each weight moves by `rate · error · input`: the input of `w1` is `x`, of `w2` it is `y`, and the input of the bias `b` is always 1. Return a new list of weights without changing the old one.'),
  starter: 'def train_step(w, point, label, rate):\n    x, y = point\n    guess = 1 if w[0] * x + w[1] * y + w[2] > 0 else 0\n    ...\n\n\nprint(train_step([0, 0, 0], [8, 7], 1, 0.1))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'train_step', cases: [{ args: [[0, 0, 0], [8, 7], 1, 0.5], expect: [4, 3.5, 0.5] }, { args: [[1, 1, 0], [2, 3], 0, 1], expect: [-1, -2, -1] }, { args: [[1, 1, 0], [2, 3], 1, 1], expect: [1, 1, 0] }], compare: { close: { rel: 1e-9, abs: 1e-9 } } },
    { kind: 'property', id: 'random', fn: 'train_step', ref: STEP_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(-3, 3), rng.randint(-3, 3), rng.randint(-5, 5)], [rng.randint(0, 10), rng.randint(0, 10)], rng.randint(0, 1), rng.choice([0.1, 0.5, 1])]\n', count: 60, compare: { close: { rel: 1e-9, abs: 1e-9 } } },
  ],
  pass: [STEP_REF],
  fail: [STEP_REF.replace('w[2] + rate * error]', 'w[2]]'), STEP_REF.replace('error = label - guess', 'error = guess - label')],
};

const TRAIN_REF = `${STEP_REF}

def train(points, labels):
    w = [0, 0, 0]
    for epoch in range(50):
        for point, label in zip(points, labels):
            w = train_step(w, point, label, 0.1)
    return w
`;

const TRAIN_STARTER = {
  ru: `${STEP_REF}

def train(points, labels):
    w = [0, 0, 0]
    # пройдите по всем точкам несколько раз и после каждой
    # вызовите train_step
    ...
    return w


print(train([[8, 7], [2, 3], [7, 9], [3, 1]], [1, 0, 1, 0]))
`,
  en: `${STEP_REF}

def train(points, labels):
    w = [0, 0, 0]
    # go over all the points several times and
    # call train_step after each one
    ...
    return w


print(train([[8, 7], [2, 3], [7, 9], [3, 1]], [1, 0, 1, 0]))
`,
};

export const learnTest = (id: string, train: number, hidden: number): LearnTest => ({ kind: 'layer:csintro.learn.accuracy', id, sets: 3, train, hidden, need: 0.95 });

export const TRAIN: CsTask = {
  id: 'csintro-m21-train',
  title: bi('Обучение перцептрона', 'Training the perceptron'),
  prompt: bi(
    'Напишите `train(points, labels)`: начните с нулевых весов, несколько раз пройдите по всем обучающим точкам и после каждой вызовите `train_step` с шагом 0,1. Проверка возьмёт три случайные прямые, по 300 точек с ответами для обучения и по 300 других точек, которых ваша функция не увидит. Перцептрон должен верно разложить не меньше 95 % этих новых точек.',
    'Write `train(points, labels)`: start with zero weights, go over all the training points several times and call `train_step` with the step 0.1 after each one. The check takes three random lines, 300 points with answers for training and 300 other points that your function will not see. The perceptron has to classify at least 95% of these new points correctly.'),
  starter: TRAIN_STARTER,
  tests: [learnTest('hidden', 300, 300)],
  layers: LEARN,
  pass: [TRAIN_REF],
  fail: [
    TRAIN_REF.replace('for epoch in range(50):', 'for epoch in range(0):'),
    TRAIN_REF.replace('            w = train_step(w, point, label, 0.1)', '            w = train_step(w, point, 1 - label, 0.1)'),
  ],
};

// ── 21.3 ──

const NEURON = "def neuron(inputs, weights, bias):\n    total = bias\n    for x, w in zip(inputs, weights):\n        total = total + x * w\n    return 1 if total > 0 else 0\n";
const XOR_REF = `${NEURON}

def xor(a, b):
    either = neuron([a, b], [1, 1], -0.5)
    both = neuron([a, b], [1, 1], -1.5)
    return neuron([either, both], [1, -1], -0.5)
`;

export const XOR_NET: CsTask = {
  id: 'csintro-m21-xor',
  title: bi('Сеть для «исключающего ИЛИ»', 'A network for “exclusive OR”'),
  prompt: bi(
    'Функция `neuron(inputs, weights, bias)` — один ступенчатый нейрон: 1, если взвешенная сумма входов плюс сдвиг больше нуля, иначе 0. Соберите из таких нейронов сеть `xor(a, b)` для чисел 0 и 1: первый слой из двух нейронов, которые отвечают на вопросы «есть ли хотя бы одна единица» и «обе ли единицы», и выходной нейрон, который объединяет их ответы. Подберите веса и сдвиги сами; обычные `!=`, `^` и `if` проверка не примет, потому что задача — построить сеть.',
    'The function `neuron(inputs, weights, bias)` is one step neuron: 1 if the weighted sum of the inputs plus the bias is greater than zero, otherwise 0. Build from such neurons the network `xor(a, b)` for the numbers 0 and 1: a first layer of two neurons that answer the questions “is there at least one 1” and “are both 1”, and an output neuron that combines their answers. Choose the weights and biases yourself; the check does not accept the ordinary `!=`, `^` and `if`, because the task is to build a network.'),
  starter: `${NEURON}

def xor(a, b):
    either = neuron([a, b], [1, 1], ...)
    both = neuron([a, b], [1, 1], ...)
    return neuron([either, both], ..., ...)


for a in (0, 1):
    for b in (0, 1):
        print(a, b, xor(a, b))
`,
  tests: [
    { kind: 'structure', id: 'network', rules: [
      { rule: { call: 'neuron' }, fn: 'xor', say: bi('Функция `xor` должна вызывать `neuron`: ответ должна дать сеть нейронов.', 'The function `xor` has to call `neuron`: the answer has to come from a network of neurons.') },
      { rule: { node: 'NotEq' }, must: false, fn: 'xor', say: bi('Сравнение `!=` решает задачу в обход сети. Ответ должен дать выходной нейрон.', 'The comparison `!=` solves the task around the network. The answer has to come from the output neuron.') },
      { rule: { node: 'BitXor' }, must: false, fn: 'xor', say: bi('Знак `^` уже вычисляет «исключающее ИЛИ». Ответ должен дать выходной нейрон.', 'The sign `^` already computes “exclusive OR”. The answer has to come from the output neuron.') },
      { rule: { node: 'If' }, must: false, fn: 'xor', say: bi('Условия `if` здесь не нужны: решение принимает выходной нейрон.', 'No `if` is needed here: the output neuron makes the decision.') },
      { rule: { node: 'IfExp' }, must: false, fn: 'xor', say: bi('Условное выражение здесь не нужно: решение принимает выходной нейрон.', 'No conditional expression is needed here: the output neuron makes the decision.') },
    ] },
    { kind: 'values', id: 'table', fn: 'xor', cases: [{ args: [0, 0], expect: 0 }, { args: [0, 1], expect: 1 }, { args: [1, 0], expect: 1 }, { args: [1, 1], expect: 0 }] },
  ],
  pass: [XOR_REF, XOR_REF.replace("    return neuron([either, both], [1, -1], -0.5)", "    return neuron([either, both], [2, -3], -1)")],
  fail: [
    XOR_REF.replace("both = neuron([a, b], [1, 1], -1.5)", "both = neuron([a, b], [1, 1], -0.5)"),
    `${NEURON}\n\ndef xor(a, b):\n    neuron([a, b], [1, 1], 0)\n    return int(a != b)\n`,
  ],
};

// ── 21.4 ──

export const BIGRAMS_REF = 'def bigrams(words):\n    counts = {}\n    for first, second in zip(words, words[1:]):\n        if first not in counts:\n            counts[first] = {}\n        counts[first][second] = counts[first].get(second, 0) + 1\n    return counts\n';
export const NEXT_REF = 'def predict_next(counts, word):\n    if word not in counts:\n        return None\n    after = counts[word]\n    return min(after, key=lambda w: (-after[w], w))\n';

const TALE = {
  ru: 'жил в брегенце старый мельник и было у мельника три сына старший сын пошёл на ярмарку и купил там козу средний сын пошёл на ярмарку и купил там гуся а младший сын пошёл на реку и поймал там щуку щука сказала отпусти меня и я исполню твоё желание младший сын отпустил щуку и пошёл домой',
  en: 'there lived in bregenz an old miller and the miller had three sons the eldest son went to the fair and bought a goat there the middle son went to the fair and bought a goose there and the youngest son went to the river and caught a pike there the pike said let me go and i will grant your wish the youngest son let the pike go and went home',
};

export const BIGRAMS: CsTask = {
  id: 'csintro-m21-bigrams',
  title: bi('Счётчик пар слов', 'A counter of word pairs'),
  prompt: bi(
    'Напишите `bigrams(words)`: по списку слов верните словарь, где для каждого слова записано, какие слова и сколько раз шли сразу после него. Для `[\'сын\', \'пошёл\', \'на\', \'ярмарку\', \'сын\', \'пошёл\']` ответ `{\'сын\': {\'пошёл\': 2}, \'пошёл\': {\'на\': 1}, \'на\': {\'ярмарку\': 1}, \'ярмарку\': {\'сын\': 1}}`. У последнего слова продолжения нет, и отдельной записи для него не нужно, если оно не встречалось раньше.',
    'Write `bigrams(words)`: from a list of words return a dictionary that records, for each word, which words came right after it and how many times. For `[\'son\', \'went\', \'to\', \'fair\', \'son\', \'went\']` the answer is `{\'son\': {\'went\': 2}, \'went\': {\'to\': 1}, \'to\': {\'fair\': 1}, \'fair\': {\'son\': 1}}`. The last word has no continuation, and it needs no entry of its own unless it occurred earlier.'),
  starter: {
    ru: `def bigrams(words):\n    counts = {}\n    ...\n    return counts\n\n\ntale = '${TALE.ru}'.split()\nprint(bigrams(tale)['сын'])\n`,
    en: `def bigrams(words):\n    counts = {}\n    ...\n    return counts\n\n\ntale = '${TALE.en}'.split()\nprint(bigrams(tale)['son'])\n`,
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'bigrams', cases: [{ args: [['son', 'went', 'to', 'fair', 'son', 'went']], expect: { son: { went: 2 }, went: { to: 1 }, to: { fair: 1 }, fair: { son: 1 } } }, { args: [['one']], expect: {} }] },
    { kind: 'property', id: 'random', fn: 'bigrams', ref: BIGRAMS_REF, gen: "def gen(rng, i):\n    vocab = ['a', 'b', 'c', 'd', 'e']\n    return [[rng.choice(vocab) for _ in range(rng.randint(0, 25))]]\n", count: 50 },
  ],
  pass: [BIGRAMS_REF],
  fail: [BIGRAMS_REF.replace('zip(words, words[1:])', 'zip(words[1:], words)'), BIGRAMS_REF.replace('counts[first].get(second, 0) + 1', '1')],
};

export const PREDICT_NEXT: CsTask = {
  id: 'csintro-m21-predict-next',
  title: bi('Предсказатель следующего слова', 'A next-word predictor'),
  prompt: bi(
    'Напишите `predict_next(counts, word)`: по словарю из `bigrams` верните слово, которое чаще всего шло после `word`. Если таких слов несколько, верните первое по алфавиту, а если `word` в словаре нет, верните `None`.',
    'Write `predict_next(counts, word)`: from the dictionary of `bigrams` return the word that most often came after `word`. If there are several such words, return the first in alphabetical order, and if `word` is not in the dictionary, return `None`.'),
  starter: `${BIGRAMS_REF}\n\ndef predict_next(counts, word):\n    ...\n\n\ncounts = bigrams('a b a c a b d'.split())\nprint(predict_next(counts, 'a'), predict_next(counts, 'b'), predict_next(counts, 'z'))\n`,
  tests: [
    { kind: 'values', id: 'example', fn: 'predict_next', cases: [{ args: [{ a: { b: 2, c: 1 }, b: { a: 1, d: 1 } }, 'a'], expect: 'b' }, { args: [{ a: { b: 2, c: 1 }, b: { a: 1, d: 1 } }, 'b'], expect: 'a' }, { args: [{ a: { b: 2 } }, 'z'], expect: null }] },
    { kind: 'property', id: 'random', fn: 'predict_next', ref: NEXT_REF, gen: "def gen(rng, i):\n    vocab = ['a', 'b', 'c', 'd', 'e', 'f']\n    counts = {}\n    for w in vocab[:rng.randint(1, 6)]:\n        counts[w] = {v: rng.randint(1, 3) for v in rng.sample(vocab, rng.randint(1, 4))}\n    return [counts, rng.choice(vocab)]\n", count: 60 },
  ],
  pass: [NEXT_REF, 'def predict_next(counts, word):\n    if word not in counts:\n        return None\n    best = None\n    for w in sorted(counts[word]):\n        if best is None or counts[word][w] > counts[word][best]:\n            best = w\n    return best\n'],
  fail: ['def predict_next(counts, word):\n    if word not in counts:\n        return None\n    after = counts[word]\n    return max(after, key=after.get)\n', 'def predict_next(counts, word):\n    after = counts.get(word, {})\n    return min(after, key=lambda w: (-after[w], w)) if after else ""\n'],
};

export const GENERATE_PLAY: CsTask = {
  id: 'csintro-m21-generate',
  title: bi('Сказочник из пар слов', 'A storyteller of word pairs'),
  prompt: bi(
    'Программа учит модель на сказке и продолжает текст, каждый раз выбирая следующее слово случайно, но с учётом того, как часто оно шло после текущего. Запустите её несколько раз, поменяйте первое слово и число `seed` и посмотрите, где текст звучит связно, а где теряет смысл.',
    'The program trains the model on a tale and continues the text, each time choosing the next word at random but in proportion to how often it came after the current one. Run it several times, change the first word and the number `seed`, and see where the text sounds coherent and where it loses its meaning.'),
  starter: {
    ru: `import random\n\n${BIGRAMS_REF}\ntale = '${TALE.ru}'.split()\ncounts = bigrams(tale)\n\nseed = 1\nrng = random.Random(seed)\nword = 'младший'\ntext = [word]\nfor _ in range(15):\n    if word not in counts:\n        break\n    after = counts[word]\n    word = rng.choices(list(after), weights=list(after.values()))[0]\n    text.append(word)\nprint(' '.join(text))\n`,
    en: `import random\n\n${BIGRAMS_REF}\ntale = '${TALE.en}'.split()\ncounts = bigrams(tale)\n\nseed = 1\nrng = random.Random(seed)\nword = 'youngest'\ntext = [word]\nfor _ in range(15):\n    if word not in counts:\n        break\n    after = counts[word]\n    word = rng.choices(list(after), weights=list(after.values()))[0]\n    text.append(word)\nprint(' '.join(text))\n`,
  },
};

// ── Exam ──

export const EXAM_TRAIN_A: CsTask = {
  ...TRAIN,
  id: 'csintro-m21-exam-train-a',
  prompt: bi(
    'Датчик на мельнице Брегенца-на-Лете отправляет мешки по двум показаниям: на склад или на повторный помол. Напишите `train(points, labels)`, которая обучает перцептрон по точкам `[x, y]` с ответами 0 и 1 и возвращает веса `[w1, w2, b]`. Проверка возьмёт три случайные прямые, обучит вашу функцию на 300 точках и проверит её на 300 скрытых точках: верно нужно разложить не меньше 95 %.',
    'A sensor at the Bregenz-on-Lethe mill sends sacks by two readings either to the store or to be ground again. Write `train(points, labels)`, which trains a perceptron on the points `[x, y]` with the answers 0 and 1 and returns the weights `[w1, w2, b]`. The check takes three random lines, trains your function on 300 points and checks it on 300 hidden points: at least 95% have to be right.'),
  starter: 'def train(points, labels):\n    w = [0, 0, 0]\n    ...\n    return w\n',
  tests: [learnTest('hidden', 300, 300)],
};

export const EXAM_TRAIN_B: CsTask = {
  ...TRAIN,
  id: 'csintro-m21-exam-train-b',
  prompt: bi(
    'Почта Брегенца-на-Лете сортирует письма по весу и размеру конверта на две корзины. Напишите `train(points, labels)`, которая обучает перцептрон по точкам `[x, y]` с ответами 0 и 1 и возвращает веса `[w1, w2, b]`. Проверка возьмёт три случайные прямые, обучит вашу функцию на 300 точках и проверит её на 300 других скрытых точках: верно нужно разложить не меньше 95 %.',
    'The Bregenz-on-Lethe post office sorts letters by the weight and size of the envelope into two baskets. Write `train(points, labels)`, which trains a perceptron on the points `[x, y]` with the answers 0 and 1 and returns the weights `[w1, w2, b]`. The check takes three random lines, trains your function on 300 points and checks it on 300 other hidden points: at least 95% have to be right.'),
  starter: 'def train(points, labels):\n    w = [0, 0, 0]\n    ...\n    return w\n',
  tests: [learnTest('hidden', 300, 300)],
};

const PICK_REF = 'import random\n\n\ndef pick_next(counts, word, seed):\n    after = counts[word]\n    rng = random.Random(seed)\n    return rng.choices(list(after), weights=list(after.values()))[0]\n';
const SAMPLE_REF = 'import random\n\n\ndef sample_words(words, weights, k, seed):\n    return random.Random(seed).choices(words, weights=weights, k=k)\n';

export const EXAM_PICK: CsTask = {
  id: 'csintro-m21-exam-pick',
  title: bi('Случайный выбор с весами', 'A weighted random choice'),
  prompt: bi(
    'Прочитайте в справке Python описание `random.choices` и класса `random.Random`, которых в уроках не было. Напишите `pick_next(counts, word, seed)`: создайте генератор `random.Random(seed)` и одним вызовом его метода `choices` выберите слово после `word`, где весом каждого слова служит число из `counts[word]`. Слова и веса передайте в порядке словаря.',
    'Read the description of `random.choices` and of the class `random.Random` in the Python documentation; the lessons did not cover them. Write `pick_next(counts, word, seed)`: create the generator `random.Random(seed)` and with one call of its method `choices` pick the word after `word`, where the weight of each word is its number in `counts[word]`. Pass the words and the weights in the order of the dictionary.'),
  starter: 'import random\n\n\ndef pick_next(counts, word, seed):\n    ...\n\n\nprint(pick_next({\'a\': {\'b\': 3, \'c\': 1}}, \'a\', 1))\n',
  tests: [{ kind: 'property', id: 'random', fn: 'pick_next', ref: PICK_REF, gen: "def gen(rng, i):\n    after = {w: rng.randint(1, 9) for w in rng.sample(['a', 'b', 'c', 'd', 'e'], rng.randint(1, 5))}\n    return [{'x': after}, 'x', rng.randint(0, 10 ** 6)]\n", count: 40 }],
  pass: [PICK_REF],
  fail: ['import random\n\n\ndef pick_next(counts, word, seed):\n    after = counts[word]\n    return random.Random(seed).choice(list(after))\n', 'import random\n\n\ndef pick_next(counts, word, seed):\n    after = counts[word]\n    return max(after, key=after.get)\n'],
};

export const EXAM_SAMPLE: CsTask = {
  id: 'csintro-m21-exam-sample',
  title: bi('Выборка слов с весами', 'A weighted sample of words'),
  prompt: bi(
    'Прочитайте в справке Python описание `random.choices` и класса `random.Random`, которых в уроках не было. Напишите `sample_words(words, weights, k, seed)`: одним вызовом метода `choices` генератора `random.Random(seed)` верните список из `k` слов, выбранных с возвращением с весами `weights`.',
    'Read the description of `random.choices` and of the class `random.Random` in the Python documentation; the lessons did not cover them. Write `sample_words(words, weights, k, seed)`: with one call of the method `choices` of the generator `random.Random(seed)` return a list of `k` words chosen with replacement with the weights `weights`.'),
  starter: 'import random\n\n\ndef sample_words(words, weights, k, seed):\n    ...\n\n\nprint(sample_words([\'a\', \'b\'], [3, 1], 5, 1))\n',
  tests: [{ kind: 'property', id: 'random', fn: 'sample_words', ref: SAMPLE_REF, gen: "def gen(rng, i):\n    words = rng.sample(['a', 'b', 'c', 'd', 'e'], rng.randint(1, 5))\n    return [words, [rng.randint(1, 9) for _ in words], rng.randint(1, 12), rng.randint(0, 10 ** 6)]\n", count: 40 }],
  pass: [SAMPLE_REF],
  fail: ['import random\n\n\ndef sample_words(words, weights, k, seed):\n    rng = random.Random(seed)\n    return [rng.choice(words) for _ in range(k)]\n'],
};

export const PLACE_TRAIN_STEP: CsTask = { ...TRAIN_STEP, id: 'csintro-m21-pl-train-step' };

export const EXAM_TASKS: CsTask[] = [EXAM_TRAIN_A, EXAM_TRAIN_B, EXAM_PICK, EXAM_SAMPLE];

export const M21_TASK_LIST: CsTask[] = [POURS, WINS, PREDICT, TRAIN_STEP, TRAIN, XOR_NET, BIGRAMS, PREDICT_NEXT, GENERATE_PLAY, ...EXAM_TASKS, PLACE_TRAIN_STEP];
