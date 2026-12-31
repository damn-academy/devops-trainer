// Lesson 15.5 «Бобёр-трудяга» (csintro.busy-beaver): Radó's question
// (1962), the busy beaver mode of the tm engine with the champions for two
// to four states and the run of the five-state champion, BB(5) = 47 176 870
// proved by bbchallenge (2 July 2024, Coq, arXiv:2509.12337), the bound on
// BB(6), why the function is uncomputable, the task (a machine with two
// states that makes six steps) and, for the experienced level, recognizable
// languages.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { howto, mcq, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { tm, tmTask } from '../m14/tm';
import { uses } from '../m14/uses';
import { BB2 } from './machines';

export const L5_QUIZ: QuizItem[] = [
  mcq('csintro.m15.q5-why', bi('Почему функцию бобра-трудяги нельзя вычислить никаким алгоритмом?', 'Why can no algorithm compute the busy beaver function?'),
    options(
      [bi('Зная BB(n), можно было бы решить проблему остановки для машин с n состояниями на пустой ленте: запустить машину на BB(n) шагов', 'Knowing BB(n), one could solve the halting problem for machines with n states on a blank tape: run the machine for BB(n) steps'), bi('Машина, которая не остановилась за BB(n) шагов, не остановится никогда, а проблема остановки неразрешима.', 'A machine that has not halted within BB(n) steps never halts, and the halting problem is undecidable.')],
      [bi('Потому что её значения слишком велики для компьютера', 'Because its values are too large for a computer'), bi('Большие числа сами по себе вычислимы; дело в том, что знание BB(n) решило бы неразрешимую задачу.', 'Large numbers are computable in themselves; the point is that knowing BB(n) would solve an undecidable problem.')],
      [bi('Потому что машин с n состояниями бесконечно много', 'Because there are infinitely many machines with n states'), bi('Машин с n состояниями и двумя символами конечное число; трудность в том, чтобы узнать, какие из них остановятся.', 'There are finitely many machines with n states and two symbols; the difficulty is finding out which of them halt.')],
    ), { concepts: ['csintro.busy-beaver', 'csintro.uncomputable-function', 'csintro.halting-problem'] }),
  mcq('csintro.m15.q5-bb5', bi('Как было установлено, что BB(5) = 47 176 870?', 'How was it established that BB(5) = 47,176,870?'),
    options(
      [bi('Участники проекта bbchallenge разобрали все машины с пятью состояниями и проверили доказательство в системе Coq', 'The participants of the bbchallenge project sorted out all machines with five states and checked the proof in the Coq system'), bi('Верно: машину-рекордсмена нашли в 1989 году, а то, что дольше не работает ни одна машина, доказали в 2024 году.', 'Right: the record machine was found in 1989, and that no machine runs longer was proved in 2024.')],
      [bi('Его вычислили по формуле', 'It was calculated by a formula'), bi('Формулы для BB(n) нет и быть не может, ведь функция невычислима; каждое значение требует отдельного доказательства.', 'There is no formula for BB(n) and cannot be, since the function is uncomputable; each value needs a proof of its own.')],
      [bi('Запустили все машины и дождались, пока они остановятся', 'All machines were run until they halted'), bi('Многие машины не останавливаются никогда, и для каждой из них нужно было доказать, что она работает бесконечно.', 'Many machines never halt, and for each of them it had to be proved that it runs forever.')],
    ), { concepts: ['csintro.busy-beaver'] }),
];

export const L5: Lesson = {
  id: 'csintro.busy-beaver',
  block: 'csintro',
  title: bi('Бобёр-трудяга', 'The busy beaver'),
  summary: bi(
    'Сколько шагов может сделать машина Тьюринга с n состояниями, прежде чем остановиться? Урок показывает чемпионов для двух, трёх, четырёх и пяти состояний, рассказывает, как сообщество bbchallenge доказало значение для пяти состояний, и объясняет, почему эту функцию нельзя вычислить. В задании вы найдёте чемпиона для двух состояний сами.',
    'How many steps can a Turing machine with n states make before it halts? The lesson shows the champions for two, three, four and five states, tells how the bbchallenge community proved the value for five states and explains why this function cannot be computed. In the task you will find the champion for two states yourself.'),
  introduces: ['csintro.busy-beaver', 'csintro.uncomputable-function', 'csintro.recognizable'],
  uses: uses('halting-problem', 'undecidable', 'decidable', 'turing-machine', 'transition-table', 'halt', 'state', 'universal-turing-machine', 'growth-rate', 'exponential-growth'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.rado1962, R.bbChampions, R.bb5Announce, R.bb5Paper, R.bb6], en: [R.rado1962, R.bbChampions, R.bb5Announce, R.bb5Paper, R.bb6] },
  sections: [
    text('hook',
      'Проблема остановки неразрешима в общем случае. А если взять крошечные машины, скажем, с двумя состояниями и двумя символами, 0 и 1? Таких машин конечное число, и про каждую можно попробовать узнать, остановится ли она, если запустить её на ленте из одних нулей. В 1962 году венгерско-американский математик Тибор Радо задал вопрос: какое наибольшее число шагов может сделать такая машина с n состояниями, прежде чем остановиться? Машину-рекордсмена он назвал бобром-трудягой.',
      'The halting problem is undecidable in general. But what if we take very small machines, say with two states and two symbols, 0 and 1? There are finitely many such machines, and for each one we can try to find out whether it halts when started on a tape of all zeros. In 1962 the Hungarian-American mathematician Tibor Radó asked: what is the largest number of steps such a machine with n states can make before it halts? He called the record-holding machine a busy beaver.',
      'hook'),
    text('champions',
      'Функцию BB(n), наибольшее число шагов остановившейся машины с n состояниями на пустой ленте, называют **функцией бобра-трудяги**. Чемпион среди машин с двумя состояниями делает 6 шагов, чемпион с тремя состояниями делает 21 шаг, а чемпион с четырьмя состояниями делает 107 шагов. Для пяти состояний рекорд установила машина, которую в 1989 году нашли Хайнер Марксен и Юрген Бунтрок: она останавливается после 47 176 870 шагов. Запустите чемпионов в модели и посмотрите, что они оставляют на ленте.',
      'The function BB(n), the largest number of steps a halting machine with n states makes on a blank tape, is called the **busy beaver** function. The champion with two states makes 6 steps, the champion with three states makes 21, and the champion with four states makes 107. For five states the record belongs to a machine that Heiner Marxen and Jürgen Buntrock found in 1989: it halts after 47,176,870 steps. Run the champions in the model and see what they leave on the tape.',
      'look'),
    howto('beaver-howto',
      'Список «Чемпион» сверху выбирает чемпиона для двух, трёх, четырёх или пяти состояний; состояние остановки у чемпионов называется `Z`. Первых трёх чемпионов удобно проходить по шагам или с анимацией. Чемпион для пяти состояний работает слишком долго для анимации, поэтому кнопка «До остановки» прогоняет его в отдельном потоке и показывает статистику: число шагов, число единиц на ленте и сколько клеток прошла головка.',
      'The list “Champion” at the top chooses the champion for two, three, four or five states; the champions call their halting state `Z`. The first three are easy to follow step by step or with the animation. The champion for five states runs too long for the animation, so the “Run to halt” button runs it in a separate thread and shows the statistics: the number of steps, the number of ones on the tape and how many cells the head has covered.'),
    tm('beaver', { mode: 'beaver', title: bi('Чемпионы-бобры', 'The busy beaver champions') }),
    text('uncomputable',
      'Функция растёт чудовищно быстро, быстрее любой функции, которую можно вычислить, и сама вычислить её нельзя. Убедиться в этом нетрудно. Допустим, у нас есть программа, которая по n выдаёт BB(n). Тогда проблему остановки для машин с n состояниями на пустой ленте можно было бы решить: запустить машину на BB(n) шагов, и если она за это время не остановилась, то не остановится никогда, ведь иначе она побила бы рекорд. Но проблема остановки неразрешима и в этом частном виде, поэтому такой программы нет. Функцию, значения которой не может вычислить ни один алгоритм, называют **невычислимой**, и бобёр-трудяга — её самый наглядный пример.\n\nНевычислимость не мешает узнавать отдельные значения, но каждое требует своего доказательства: нужно разобрать все машины с n состояниями и для каждой, которая не останавливается, доказать, что она работает бесконечно. Для пяти состояний это заняло больше шестидесяти лет после вопроса Радо.',
      'The function grows monstrously fast, faster than any function that can be computed, and it cannot be computed itself. This is easy to see. Suppose we have a program that, given n, outputs BB(n). Then the halting problem for machines with n states on a blank tape could be solved: run the machine for BB(n) steps, and if it has not halted by then, it never will, since otherwise it would beat the record. But the halting problem is undecidable in this special form too, so there is no such program. A function whose values no algorithm can compute is called **uncomputable**, and the busy beaver is its most vivid example.\n\nUncomputability does not prevent us from learning individual values, but each one needs a proof of its own: all machines with n states have to be sorted out, and for each one that does not halt it has to be proved that it runs forever. For five states this took more than sixty years after Radó’s question.',
      'explain'),
    text('bbchallenge',
      'Последний шаг сделало сообщество bbchallenge, которое само называет себя массовым совместным исследовательским проектом. Большинство его участников не связаны с университетами: это программисты и студенты, которые писали программы, разбирающие машины по типам поведения, и доказывали, что каждый тип работает бесконечно. 2 июля 2024 года участники объявили, что BB(5) = 47 176 870: ни одна машина с пятью состояниями не работает дольше чемпиона 1989 года. Доказательство проверено в системе Coq, которая проверяет математические доказательства на компьютере, и описано в статье «Determination of the fifth Busy Beaver value». BB(5) стало первым значением функции бобра-трудяги, которое проверили таким способом. Для шести состояний известно только, что BB(6) больше 10↑↑10↑↑10↑↑8, где 10↑↑k — башня из k десяток, возведённых друг в друга; эту оценку участник проекта под ником mxdys получил в июне 2025 года.',
      'The last step was taken by the bbchallenge community, which calls itself a massively collaborative research project. Most of its participants have no academic affiliation: they are programmers and students who wrote programs that sort machines by types of behaviour and proved that each type runs forever. On 2 July 2024 the participants announced that BB(5) = 47,176,870: no machine with five states runs longer than the champion of 1989. The proof is checked in the Coq system, which checks mathematical proofs on a computer, and described in the paper “Determination of the fifth Busy Beaver value”. This is the first value of the busy beaver function verified this way. For six states it is known only that BB(6) is greater than 10↑↑10↑↑10↑↑8, where 10↑↑k is a tower of k tens raised to each other; a project member under the name mxdys obtained this bound in June 2025.',
      'explain'),
    text('task-intro',
      'Найдите чемпиона для двух состояний сами. Машина работает с символами 0 и 1 на ленте из нулей, у неё два рабочих состояния и состояние остановки `H` без правил. Проверка запускает вашу таблицу на пустой ленте и считает шаги, включая последний переход в `H`.',
      'Find the champion for two states yourself. The machine works with the symbols 0 and 1 on a tape of zeros, and it has two working states and the halting state `H` without rules. The check runs your table on a blank tape and counts the steps, including the last move into `H`.',
      'practice'),
    tmTask('bb2', BB2, {
      title: bi('Задача: шесть шагов на двух состояниях', 'Task: six steps on two states'),
      prompt: bi('Допишите таблицу машины с двумя рабочими состояниями A и B так, чтобы на пустой ленте она остановилась ровно через 6 шагов.', 'Complete the table of a machine with two working states A and B so that on a blank tape it halts after exactly 6 steps.'),
      inputs: [''],
    }),
    { id: 'recognizable', kind: 'text', step: 'explain', levels: ['experienced'], title: bi('Распознаваемые задачи', 'Recognizable problems'),
      body: bi(
        'Проблема остановки неразрешима, но у неё есть половина решения: универсальная машина запускает программу и отвечает «да», если та остановилась. На программах, которые не останавливаются, она работает бесконечно. Множество входов, для которого есть машина, останавливающаяся с ответом «да» на входах из множества и, возможно, работающая бесконечно на остальных, называют **распознаваемым языком**. Каждый разрешимый язык распознаваем, а множество остановившихся программ — пример распознаваемого, но не разрешимого языка. Язык разрешим тогда и только тогда, когда распознаваемы и он сам, и его дополнение: две машины можно запускать по шагу поочерёдно, и одна из них обязательно ответит. Отсюда следует, что множество программ, которые не останавливаются, не распознаваемо: иначе проблема остановки оказалась бы разрешимой.',
        'The halting problem is undecidable, but it has half a solution: the universal machine runs the program and answers yes if it halts. On programs that do not halt it runs forever. A set of inputs for which there is a machine that halts with yes on inputs in the set and may run forever on the others is called a **recognizable language**. Every decidable language is recognizable, and the set of halting programs is an example of a recognizable but undecidable language. A language is decidable exactly when both it and its complement are recognizable: the two machines can be run one step at a time in turns, and one of them is sure to answer. It follows that the set of programs that do not halt is not recognizable: otherwise the halting problem would be decidable.') },
    quiz('exit', L5_QUIZ.map((q) => q.id)),
  ],
};
