// Lesson 21.2 «Машинное обучение» (csintro.machine-learning): learning from
// examples with answers instead of written rules, the perceptron as a
// weighted sum and a threshold, the model «Перцептрон» with the XOR break,
// Rosenblatt's rule as small steps that reduce the error (the intuition of
// gradient descent), Samuel's checkers and Rosenblatt's paper, and three
// tasks: the answer, one step and training judged on hidden points.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, options, predict as predictItem, quiz, text } from '../shared';
import { R } from './refs';
import { PREDICT, TRAIN, TRAIN_STEP } from './tasks';
import { uses } from './uses';

export const L2_QUIZ: QuizItem[] = [
  predictItem('csintro.m21.q2-step', bi('Что напечатает программа? Это шаг обучения из урока.', 'What will the program print? This is the learning step of the lesson.'),
    'def train_step(w, point, label, rate):\n    x, y = point\n    guess = 1 if w[0] * x + w[1] * y + w[2] > 0 else 0\n    error = label - guess\n    return [w[0] + rate * error * x, w[1] + rate * error * y, w[2] + rate * error]\n\n\nprint(train_step([1, 1, -5], [2, 1], 1, 1))\n',
    {
      options: options(
        ['[3, 2, -4]', bi('Сумма 2 + 1 − 5 = −2 не больше нуля, ответ 0, а нужно 1. Ошибка +1, и каждый вес растёт на свой вход: 1 + 2, 1 + 1, −5 + 1.', 'The sum 2 + 1 − 5 = −2 is not above zero, so the answer is 0, while 1 is needed. The error is +1, and each weight grows by its input: 1 + 2, 1 + 1, −5 + 1.')],
        ['[1, 1, -5]', bi('Веса не меняются только при верном ответе, а здесь перцептрон ошибся.', 'The weights stay the same only on a right answer, and here the perceptron was wrong.')],
        ['[-1, 0, -6]', bi('Так вышло бы при ошибке −1. Но правильный ответ 1 больше ответа перцептрона 0, поэтому ошибка +1.', 'That would be with the error −1. But the right answer 1 is greater than the perceptron’s answer 0, so the error is +1.')],
      ),
      concepts: ['csintro.perceptron', 'csintro.weight'],
    }),
  mcq('csintro.m21.q2-data', bi('Перцептрон учили сортировать яблоки только на крупных красных и мелких зелёных. На крупных зелёных он ошибается. Что поможет вернее всего?', 'A perceptron was taught to sort apples only on big red and small green ones. On big green ones it makes mistakes. What will help most surely?'),
    options(
      [bi('Добавить в обучающую выборку крупные зелёные яблоки с ответами зеленщика', 'Add big green apples with the greengrocer’s answers to the training data'), bi('Перцептрон знает о яблоках только то, что было в примерах; без крупных зелёных граница могла пройти где угодно между двумя группами.', 'The perceptron knows only what was in the examples about apples; without big green ones the boundary could pass anywhere between the two groups.')],
      [bi('Увеличить шаг обучения', 'Increase the learning step'), bi('Когда обучение начинается с нулевых весов, шаг меняет только масштаб весов, а граница остаётся той же.', 'When training starts from zero weights, the step changes only the scale of the weights, and the boundary stays the same.')],
      [bi('Сделать больше проходов по тем же яблокам', 'Make more passes over the same apples'), bi('На этих яблоках перцептрон уже не ошибается, и новые проходы ничего не изменят.', 'The perceptron already makes no mistakes on these apples, and new passes change nothing.')],
    ), { concepts: ['csintro.training-data'] }),
];

export const L2: Lesson = {
  id: 'csintro.machine-learning',
  block: 'csintro',
  title: bi('Машинное обучение', 'Machine learning'),
  summary: bi(
    'Правила для многих задач трудно записать, зато легко собрать примеры с ответами. В машинном обучении программа подбирает свои числа по таким примерам. Вы посмотрите, как перцептрон учится раскладывать яблоки, и сломаете его задачей, которую он решить не может, а потом напишете перцептрон и обучите его так, чтобы он верно отвечал на точках, которых не видел.',
    'Rules for many problems are hard to write down, but examples with answers are easy to collect. In machine learning a program chooses its numbers from such examples. You will watch a perceptron learn to sort apples and break it with a problem it cannot solve, and then write a perceptron and train it so that it answers correctly on points it has not seen.'),
  introduces: ['csintro.machine-learning', 'csintro.training-data', 'csintro.perceptron', 'csintro.weight', 'csintro.gradient-descent-intuition'],
  uses: uses('artificial-intelligence', 'function', 'list', 'for-loop', 'xor', 'boolean-value'),
  tier: 'core',
  minutes: 45,
  sources: { ru: [R.rosenblatt1958, R.samuel1959, R.aima], en: [R.rosenblatt1958, R.samuel1959, R.aima] },
  sections: [
    text('hook',
      'Зеленщик рынка Брегенца-на-Лете каждое утро разбирает яблоки: крупные и румяные идут на прилавок, остальные на сок. Он делает это не задумываясь, но если попросить его записать правило, выйдет что-то вроде «крупное и довольно румяное, хотя очень румяное можно и помельче». Перевести такое правило в условия `if` трудно. Зато зеленщик легко покажет сотню разобранных яблок. Может ли программа научиться по ним сама?',
      'Every morning the greengrocer of the Bregenz-on-Lethe market sorts his apples: big and rosy ones go to the stall, the rest to juice. He does it without thinking, but if asked to write down the rule, he will produce something like “big and fairly rosy, though a very rosy one may be smaller”. Turning such a rule into `if` conditions is hard. The greengrocer, however, will easily show a hundred sorted apples. Can a program learn from them by itself?',
      'hook'),
    text('ml',
      'Подход, при котором программа не получает правила от человека, а подбирает их по примерам, называется **машинным обучением**. Примеры с известными ответами называются **обучающей выборкой**: здесь это яблоки, у каждого из которых записаны размер, румяность и решение зеленщика.\n\nСамая простая обучаемая модель — **перцептрон**. Он умножает каждый признак яблока на своё число, складывает произведения с ещё одним числом-сдвигом и отвечает «на прилавок», если сумма больше нуля. Эти числа называются **весами**: большой вес у румяности значит, что румяность сильно влияет на ответ. Точки, где взвешенная сумма равна нулю, лежат на прямой, и эта прямая делит яблоки на две части. Обучить перцептрон — значит подобрать веса так, чтобы прямая отделила яблоки для прилавка от остальных. Модель показывает, как это происходит.',
      'The approach in which a program does not get rules from a person but chooses them from examples is called **machine learning**. Examples with known answers are called **training data**: here these are apples, each with its size, redness and the greengrocer’s decision recorded.\n\nThe simplest trainable model is the **perceptron**. It multiplies each feature of an apple by its own number, adds the products and one more number, the bias, and answers “to the stall” if the sum is greater than zero. These numbers are called **weights**: a big weight on redness means that redness strongly affects the answer. The points where the weighted sum is zero lie on a line, and this line divides the apples into two parts. Training a perceptron means choosing the weights so that the line separates the apples for the stall from the rest. The model shows how this happens.',
      'explain'),
    { id: 'perceptron', kind: 'explainer', step: 'look', explainer: 'csintro.perceptron' },
    text('rule',
      'Правило, по которому перцептрон менял веса, предложил Фрэнк Розенблатт. Если ответ верный, веса не трогают. Если перцептрон сказал «на сок», а нужно «на прилавок», каждый вес немного увеличивают на свой вход, и сумма для этого яблока растёт; при обратной ошибке веса уменьшают. Каждый шаг маленький и исправляет ошибку на одном примере, а много таких шагов постепенно уменьшают число ошибок на всей выборке. Обучение маленькими шагами в сторону меньшей ошибки называют **градиентным спуском**; его точная математика нам не понадобится, важна сама мысль: модель не знает ответа заранее, а двигается к нему, исправляясь на каждой ошибке.\n\nПоломка показала предел перцептрона. Яблоки, которые нужно отправить на прилавок, лежали в противоположных углах, это «исключающее ИЛИ» из модуля 4, и никакая прямая их не разделяет. Как обойти этот предел, покажет следующий урок.',
      'The rule by which the perceptron changed its weights was proposed by Frank Rosenblatt. If the answer is right, the weights are left alone. If the perceptron said “to juice” where “to the stall” was needed, each weight is increased a little by its input, and the sum for this apple grows; on the opposite mistake the weights are decreased. Each step is small and fixes the mistake on one example, and many such steps gradually reduce the number of mistakes on the whole data. Learning by small steps towards a smaller error is called **gradient descent**; we will not need its exact mathematics, only the idea itself: the model does not know the answer in advance but moves towards it, correcting itself on every mistake.\n\nThe break showed the limit of the perceptron. The apples to be sent to the stall lay in opposite corners, which is the “exclusive OR” of module 4, and no line separates them. The next lesson shows how to get past this limit.',
      'explain'),
    text('predict-intro',
      'Напишите перцептрон по частям. Сначала его ответ для одной точки.',
      'Write the perceptron in parts. First its answer for one point.',
      'practice'),
    code('predict', PREDICT, { step: 'practice' }),
    text('step-intro',
      'Теперь один шаг обучения по правилу Розенблатта: тот, что вы видели в подписи модели, где веса «были» и «стали».',
      'Now one learning step by Rosenblatt’s rule: the one you saw in the model’s caption, where the weights “were” and “are now”.',
      'practice'),
    code('step', TRAIN_STEP, { step: 'practice' }),
    text('train-intro',
      'Осталось само обучение. Обратите внимание, как его проверяют: не на тех точках, на которых перцептрон учился, а на других, которых ваша функция не увидит. Только так можно узнать, научилась ли модель правилу или только подогнала прямую под знакомые примеры.',
      'What remains is the training itself. Note how it is checked: not on the points the perceptron learned from but on others that your function will not see. Only this way can one find out whether the model has learned the rule or merely fitted a line to familiar examples.',
      'practice'),
    code('train', TRAIN, { step: 'practice' }),
    ...history('history',
      bi('Шашки Сэмюэла и перцептрон Розенблатта', 'Samuel’s checkers and Rosenblatt’s perceptron'),
      bi(
        'Выражение «машинное обучение» есть в статье Артура Сэмюэла 1959 года о программе, которая училась играть в шашки. Перцептрон Фрэнк Розенблатт описал в 1958 году и построил машину Mark I, которая училась распознавать изображения.',
        'The phrase “machine learning” appears in Arthur Samuel’s 1959 paper on a program that learned to play checkers. Frank Rosenblatt described the perceptron in 1958 and built the Mark I machine, which learned to recognise images.'),
      bi(
        'Артур Сэмюэл из IBM в 1959 году опубликовал в журнале IBM Journal of Research and Development статью «Некоторые исследования машинного обучения на игре в шашки». Его программа улучшала свою игру по сыгранным партиям, и Сэмюэл писал, что проверенные на шашках принципы машинного обучения применимы и во многих других случаях.\n\nГодом раньше психолог Фрэнк Розенблатт из Корнеллской авиационной лаборатории опубликовал в журнале Psychological Review статью «Перцептрон: вероятностная модель хранения и организации информации в мозге». Он построил и машину, перцептрон Mark I, который учился распознавать изображения; по данным Корнеллского университета, она хранится в Смитсоновском институте.',
        'Arthur Samuel of IBM published the paper “Some Studies in Machine Learning Using the Game of Checkers” in the IBM Journal of Research and Development in 1959. His program improved its play from the games it had played, and Samuel wrote that the principles of machine learning verified on checkers were applicable to many other situations.\n\nA year earlier the psychologist Frank Rosenblatt of the Cornell Aeronautical Laboratory published the paper “The perceptron: A probabilistic model for information storage and organization in the brain” in the journal Psychological Review. He also built a machine, the Mark I perceptron, which learned to recognise images; according to Cornell University, it is kept at the Smithsonian Institution.')),
    quiz('exit', L2_QUIZ.map((q) => q.id)),
  ],
};
