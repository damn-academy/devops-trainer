// Lesson 21.3 «Нейросети» (csintro.neural-networks): two layers of
// perceptron-like neurons solve XOR, which one perceptron cannot (Minsky and
// Papert, 1969); the task builds the XOR network from step neurons; the
// model «Маленькая сеть» shows that a bigger network fits the training
// examples better but may answer new ones worse (overfitting), and that only
// examples held back measure generalization.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, history, mcq, options, quiz, text } from '../shared';
import { R } from './refs';
import { XOR_NET } from './tasks';
import { uses } from './uses';

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m21.q3-diagnose', bi('Сеть для оценки цены домов ошибается на обучающих домах в среднем на 1 %, а на новых домах — на 30 %. Что с ней и что делать?', 'A network for valuing houses errs on the training houses by 1% on average and on new houses by 30%. What is wrong with it and what should be done?'),
    options(
      [bi('Сеть переобучилась: нужно больше примеров или сеть поменьше, а выбирать её по ошибке на отложенных домах', 'The network has overfitted: it needs more examples or a smaller size, and it should be chosen by its error on houses held back'), bi('Огромный разрыв между двумя ошибками и есть признак переобучения: сеть запомнила обучающие дома.', 'A huge gap between the two errors is the very sign of overfitting: the network has memorised the training houses.')],
      [bi('Сеть слишком мала, нужно больше нейронов', 'The network is too small, it needs more neurons'), bi('Маленькая сеть ошибалась бы и на обучающих домах; здесь же она почти их запомнила.', 'A small network would err on the training houses too; here it has almost memorised them.')],
      [bi('Сеть в порядке: важна ошибка на обучающих домах', 'The network is fine: the error on the training houses is what matters'), bi('Сеть нужна для новых домов, и именно на них она ошибается на 30 %.', 'The network is needed for new houses, and it is on them that it errs by 30%.')],
    ), { concepts: ['csintro.overfitting', 'csintro.generalization'] }),
  mcq('csintro.m21.q3-layers', bi('Почему сеть из двух слоёв решает «исключающее ИЛИ», а один перцептрон нет?', 'Why does a network of two layers solve “exclusive OR”, while one perceptron does not?'),
    options(
      [bi('Каждый нейрон первого слоя проводит свою прямую, а выходной нейрон объединяет их ответы, и вместе они выделяют полосу между двумя прямыми', 'Each neuron of the first layer draws its own line, and the output neuron combines their answers, so together they pick out the strip between two lines'), bi('В сети из урока нейрон «хотя бы одна единица» и нейрон «обе единицы» проводят две параллельные прямые, а выход отвечает 1 между ними.', 'In the lesson’s network the neuron “at least one 1” and the neuron “both are 1” draw two parallel lines, and the output answers 1 between them.')],
      [bi('У нейронов сети другой порог', 'The network’s neurons have a different threshold'), bi('Нейроны те же ступенчатые; меняется то, что их ответы идут на вход следующему слою.', 'The neurons are the same step neurons; what changes is that their answers go into the next layer.')],
      [bi('Сеть дольше учится', 'The network learns for longer'), bi('Один перцептрон не решит задачу при любом времени обучения: одной прямой эти точки не разделить.', 'One perceptron does not solve the task with any amount of training: one line cannot separate these points.')],
    ), { concepts: ['csintro.neural-network'] }),
];

export const L3: Lesson = {
  id: 'csintro.neural-networks',
  block: 'csintro',
  title: bi('Нейросети', 'Neural networks'),
  summary: bi(
    'Один перцептрон проводит одну прямую и не решает «исключающее ИЛИ». Если соединить несколько таких элементов в слои, получится нейросеть, которая справляется и с этой задачей. Вы соберёте такую сеть из трёх нейронов, а на модели «Маленькая сеть» увидите, что большая сеть может запомнить примеры и при этом плохо отвечать на новых.',
    'One perceptron draws one line and does not solve “exclusive OR”. If several such elements are joined in layers, the result is a neural network that copes with this problem too. You will build such a network from three neurons, and on the model “A small network” you will see that a big network can memorise its examples and still answer badly on new ones.'),
  introduces: ['csintro.neural-network', 'csintro.generalization', 'csintro.overfitting'],
  uses: uses('perceptron', 'weight', 'machine-learning', 'training-data', 'xor', 'logic-gate', 'function', 'list'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.minskyPapert, R.aima], en: [R.minskyPapert, R.aima] },
  sections: [
    text('hook',
      'В прошлом уроке перцептрон не смог разложить яблоки, когда нужные лежали в противоположных углах. Это «исключающее ИЛИ» из модуля 4: ответ 1, когда ровно один из двух признаков равен 1. В модуле 4 «исключающее ИЛИ» собиралось из простых вентилей И, ИЛИ и НЕ. Нельзя ли так же собрать его из перцептронов?',
      'In the last lesson the perceptron could not sort the apples when the wanted ones lay in opposite corners. This is the “exclusive OR” of module 4: the answer is 1 when exactly one of two features is 1. In module 4 “exclusive OR” was built from the simple gates AND, OR and NOT. Can it be built from perceptrons in the same way?',
      'hook'),
    text('network',
      'Можно. Нейрон с весами 1 и 1 и сдвигом −0,5 срабатывает, когда есть хотя бы одна единица, то есть работает как вентиль ИЛИ. Нейрон со сдвигом −1,5 срабатывает, только когда единицы обе, как вентиль И. Третий нейрон получает их ответы и срабатывает, когда первый сказал 1, а второй 0. Каждый из первых двух нейронов проводит свою прямую, а третий выделяет полосу между ними, где и лежат точки с ответом 1.\n\nМодель из слоёв таких элементов, где выходы одного слоя идут на вход следующему, называется **нейросетью**. Название пришло из сравнения с нервными клетками, но работает она так же, как в задаче ниже: умножает, складывает и сравнивает с порогом. Соберите сеть сами.',
      'It can. A neuron with the weights 1 and 1 and the bias −0.5 fires when there is at least one 1, that is, it works as an OR gate. A neuron with the bias −1.5 fires only when both are 1, like an AND gate. A third neuron gets their answers and fires when the first said 1 and the second said 0. Each of the first two neurons draws its own line, and the third picks out the strip between them, where the points with the answer 1 lie.\n\nA model made of layers of such elements, where the outputs of one layer go into the next, is called a **neural network**. The name comes from a comparison with nerve cells, but it works as in the task below: it multiplies, adds and compares with a threshold. Build the network yourself.',
      'practice'),
    code('xor', XOR_NET, { step: 'practice' }),
    text('training',
      'Веса этой сети вы подобрали сами. В настоящих сетях тысячи и миллионы весов, и их подбирают обучением, тем же движением маленькими шагами к меньшей ошибке, что и у перцептрона. Чем больше нейронов, тем сложнее зависимости, которые сеть может выучить, но в этом и опасность. Модель ниже её показывает: сеть учится угадывать цену пирога по весу, а число нейронов растёт.',
      'You chose the weights of this network yourself. Real networks have thousands and millions of weights, and they are chosen by training, by the same movement in small steps towards a smaller error as with the perceptron. The more neurons, the more complex the dependences a network can learn, but that is also the danger. The model below shows it: a network learns to guess the price of a pie from its weight while the number of neurons grows.',
      'look'),
    { id: 'overfit', kind: 'explainer', step: 'look', explainer: 'csintro.overfit' },
    text('overfit-meaning',
      'Сеть с одним нейроном слишком проста и ошибается везде. С ростом числа нейронов ошибка на обучающих пирогах падает почти до нуля, а ошибка на новых пирогах сначала падает, а потом растёт: большая сеть начинает повторять случайный разброс цен, которого у новых пирогов не будет. Это **переобучение**. Способность модели верно отвечать на примерах, которых она не видела, называется **обобщением**, и только она имеет смысл на практике: сеть нужна для новых пирогов, а цены старых зеленщик и так знает.\n\nОтсюда главное правило проверки моделей: часть примеров с ответами откладывают и не показывают модели при обучении, а потом сравнивают её ответы на них с правильными. Поломка в модели показала, что будет, если нарушить это правило: проверка выбрала самую большую сеть, а на новых пирогах эта сеть ошиблась сильнее средней.',
      'A network with one neuron is too simple and errs everywhere. As the number of neurons grows, the error on the training pies falls almost to zero, while the error on new pies first falls and then rises: a big network starts repeating the random scatter of prices that new pies will not have. This is **overfitting**. A model’s ability to answer correctly on examples it has not seen is called **generalization**, and only it matters in practice: the network is needed for new pies, and the greengrocer already knows the prices of the old ones.\n\nHence the main rule of checking models: part of the examples with answers is held back and not shown to the model during training, and then its answers on them are compared with the right ones. The break in the model showed what happens if this rule is broken: the check picked the biggest network, and on new pies that network erred more than a medium one.',
      'explain'),
    ...history('history',
      bi('Книга «Перцептроны»', 'The book “Perceptrons”'),
      bi(
        'В 1969 году Марвин Минский и Сеймур Пейперт выпустили книгу «Перцептроны» и доказали в ней, какие задачи не под силу перцептрону; частный случай их теоремы о чётности — «исключающее ИЛИ» от двух входов.',
        'In 1969 Marvin Minsky and Seymour Papert published the book “Perceptrons” and proved in it which problems a perceptron cannot do; a special case of their theorem on parity is “exclusive OR” of two inputs.'),
      bi(
        'Марвин Минский и Сеймур Пейперт выпустили в 1969 году книгу «Перцептроны». Они строго доказали, какие свойства картинки перцептрон может распознать, а какие нет. Одна из теорем книги говорит о чётности: чтобы узнать, чётно ли число закрашенных точек, перцептрону нужен элемент, который видит все точки сразу. «Исключающее ИЛИ» от двух входов и есть чётность двух точек, поэтому перцептрон, в котором каждый элемент смотрит на один вход, его не вычислит. Это мы и видели на яблоках.',
        'Marvin Minsky and Seymour Papert published the book “Perceptrons” in 1969. They proved rigorously which properties of a picture a perceptron can recognise and which it cannot. One of the book’s theorems concerns parity: to tell whether the number of filled points is even, a perceptron needs an element that sees all the points at once. “Exclusive OR” of two inputs is the parity of two points, so a perceptron in which every element looks at one input cannot compute it. That is what we saw with the apples.')),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
