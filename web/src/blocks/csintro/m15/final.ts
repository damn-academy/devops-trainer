// The final lesson of module 15 (csintro.m15.final): a quiz of five items on
// the whole module, and the placement items of the module, whose key item
// is the proof of the undecidability of the halting problem put in order.

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, PlacementTask, QuizItem } from '../../../core/types';
import { mcq, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { uses } from '../m14/uses';
import { PROOF_ORDER } from './l2-halting-problem';

export const TROUBLE_BUG: BugfindItem = {
  id: 'csintro.m15.qf-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Эта версия `trouble` должна поступать наперекор предсказателю, но на самом деле во всём с ним соглашается, и доказательство с ней не работает. В какой строке ошибка?', 'This version of `trouble` should go against the predictor, but it actually agrees with it in everything, and the proof does not work with it. Which line has the bug?'),
  code: 'def trouble(p):\n    answer = halts(p, p)\n    if answer == False:\n        while True:\n            pass\n    return "stopped"',
  bug: [3],
  why: {
    3: bi('На ответ «зависнет» (`False`) программа уходит в цикл, то есть делает то, что предсказано. Чтобы поступить наперекор предсказателю, программа должна уходить в цикл на ответ `True`.', 'On the answer “runs forever” (`False`) the program enters the loop, that is, it does what was predicted. To go against the predictor it must enter the loop on the answer `True`.'),
    2: bi('Эта строка верна: программа спрашивает предсказателя о самой себе на собственном тексте.', 'This line is correct: the program asks the predictor about itself on its own text.'),
    6: bi('Эта строка верна: в одном из случаев программа должна остановиться.', 'This line is correct: in one of the cases the program must halt.'),
  },
  concepts: ['csintro.halting-problem', 'csintro.self-reference'],
};

export const FINAL_QUIZ: QuizItem[] = [
  TROUBLE_BUG,
  mcq('csintro.m15.qf-zero', bi('Нужно узнать, вернёт ли функция когда-нибудь нуль хотя бы на одном входе. Что можно сказать об этой задаче для всех функций Python?', 'You need to find out whether a function ever returns zero on at least one input. What can be said about this problem for all Python functions?'),
    options(
      [bi('Она неразрешима: это нетривиальное свойство поведения, и к нему сводится проблема остановки', 'It is undecidable: this is a non-trivial property of behaviour, and the halting problem reduces to it'), bi('Возьмём любую программу и допишем после неё `return 0`: функция вернёт нуль, только если программа остановится.', 'Take any program and append `return 0` after it: the function returns zero only if the program halts.')],
      [bi('Она разрешима: достаточно перебрать входы', 'It is decidable: it is enough to try the inputs'), bi('Входов бесконечно много, и на некоторых функция может работать бесконечно.', 'There are infinitely many inputs, and on some of them the function may run forever.')],
      [bi('Она разрешима, если прочитать текст функции и найти `return 0`', 'It is decidable if you read the text of the function and look for `return 0`'), bi('`return 0` может не выполниться никогда, а нуль может получиться и из выражения.', '`return 0` may never execute, and zero may also come out of an expression.')],
    ), { concepts: ['csintro.reduction-undecidability', 'csintro.rice-theorem'] }),
  mcq('csintro.m15.qf-diag', bi('Таблица перечисляет бесконечные последовательности из 0 и 1. Как построить последовательность, которой в таблице нет?', 'A table lists infinite sequences of 0 and 1. How do you build a sequence that is not in the table?'),
    options(
      [bi('Взять n-й символ n-й последовательности и заменить его на противоположный', 'Take the n-th symbol of the n-th sequence and replace it with the opposite'), bi('Новая последовательность отличается от n-й в n-м месте, поэтому совпасть ни с одной из них не может.', 'The new sequence differs from the n-th one in the n-th place, so it cannot coincide with any of them.')],
      [bi('Сложить все последовательности', 'Add up all the sequences'), bi('Сумма может совпасть с одной из последовательностей, и это ничего не доказывает.', 'The sum may coincide with one of the sequences, and that proves nothing.')],
      [bi('Взять первую последовательность и заменить в ней все символы', 'Take the first sequence and replace all its symbols'), bi('Так получится последовательность, отличная от первой, но, возможно, совпадающая со второй.', 'This gives a sequence different from the first, but possibly equal to the second.')],
    ), { concepts: ['csintro.diagonal-argument'] }),
  mcq('csintro.m15.qf-beaver', bi('Машина с двумя состояниями работает на пустой ленте уже 7 шагов. Что можно сказать, зная, что BB(2) = 6?', 'A machine with two states has run on a blank tape for 7 steps. What can be said, knowing that BB(2) = 6?'),
    options(
      [bi('Она не остановится никогда', 'It will never halt'), bi('Ни одна остановившаяся машина с двумя состояниями не делает больше шести шагов.', 'No halting machine with two states makes more than six steps.')],
      [bi('Она остановится на восьмом шаге', 'It will halt on the eighth step'), bi('Если бы машина остановилась на восьмом шаге, она побила бы рекорд BB(2) = 6.', 'If the machine halted on the eighth step, it would beat the record BB(2) = 6.')],
      [bi('Ничего нельзя сказать', 'Nothing can be said'), bi('Ответ даёт известное значение BB(2): машина с двумя состояниями, которая сделала больше шести шагов и не остановилась, не остановится никогда.', 'The known value of BB(2) gives the answer: a machine with two states that has made more than six steps without halting will never halt.')],
    ), { concepts: ['csintro.busy-beaver', 'csintro.halting-problem'] }),
  {
    id: 'csintro.m15.qf-match',
    kind: 'match',
    prompt: bi('Сопоставьте задачу с тем, что о ней известно.', 'Match each problem with what is known about it.'),
    pairs: [
      { id: 'dup', left: bi('Есть ли в списке повторы', 'Does a list have repeats'), right: bi('Разрешима: алгоритм всегда останавливается с ответом', 'Decidable: an algorithm always halts with the answer') },
      { id: 'halt', left: bi('Остановится ли программа на входе', 'Does a program halt on an input'), right: bi('Неразрешима, и это доказал Тьюринг в 1936 году', 'Undecidable: Turing proved it in 1936') },
      { id: 'hello', left: bi('Напечатает ли программа hello', 'Does a program print hello'), right: bi('Неразрешима: к ней сводится проблема остановки', 'Undecidable: the halting problem reduces to it') },
      { id: 'len', left: bi('Длиннее ли текст программы ста строк', 'Is the text of a program longer than a hundred lines'), right: bi('Разрешима: это свойство текста, а не поведения', 'Decidable: this is a property of the text, not of the behaviour') },
    ],
    concepts: ['csintro.decidable', 'csintro.undecidable', 'csintro.reduction-undecidability'],
  } as QuizItem,
];

export const PLACEMENT_QUIZ: QuizItem[] = [
  { ...PROOF_ORDER, id: 'csintro.m15.pl-proof-q', key: true },
  { ...FINAL_QUIZ[1], id: 'csintro.m15.pl-zero-q' },
  { ...FINAL_QUIZ[3], id: 'csintro.m15.pl-beaver-q' },
];

export const M15_PLACEMENT: PlacementTask[] = [
  { id: 'csintro.m15.pl-proof', kind: 'quiz', level: 'intermediate', key: true, concepts: ['csintro.halting-problem', 'csintro.undecidable'], item: PLACEMENT_QUIZ[0] },
  { id: 'csintro.m15.pl-zero', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.reduction-undecidability'], item: PLACEMENT_QUIZ[1] },
  { id: 'csintro.m15.pl-beaver', kind: 'quiz', level: 'intermediate', key: false, concepts: ['csintro.busy-beaver'], item: PLACEMENT_QUIZ[2] },
];

export const FINAL: Lesson = {
  id: 'csintro.m15.final',
  block: 'csintro',
  title: bi('Итог модуля 15', 'Module 15 summary'),
  summary: bi('В квизе по всему модулю вы найдёте ошибку в программе-спорщике, примените сведение к новому свойству программ, построите диагональ, рассудите с помощью значения бобра-трудяги и отличите разрешимые задачи от неразрешимых.', 'In the quiz on the whole module you will find the bug in the arguing program, apply reduction to a new property of programs, build a diagonal, reason with a value of the busy beaver and tell decidable problems from undecidable ones.'),
  introduces: [],
  uses: uses('decision-problem', 'decidable', 'halting-problem', 'self-reference', 'undecidable', 'diagonal-argument', 'reduction-undecidability', 'rice-theorem', 'busy-beaver', 'uncomputable-function'),
  tier: 'core',
  minutes: 15,
  sources: { ru: [R.turing1936, R.rice1953, R.bbChampions], en: [R.turing1936, R.rice1953, R.bbChampions] },
  sections: [
    text('recap',
      'В этом модуле вы доказали, что обещание руководителя невыполнимо. Проблема остановки неразрешима, и доказательство сводится к программе, которая спрашивает предсказателя о себе и поступает наоборот, или, что то же самое, к диагонали Кантора. Сведением неразрешимость переходит на множество других вопросов о поведении программ, а бобёр-трудяга показал функцию, которую нельзя вычислить, хотя отдельные её значения доказывают годами. Пять вопросов ниже проверяют всё это вместе.',
      'In this module you proved that the manager’s promise cannot be kept. The halting problem is undecidable, and the proof comes down to a program that asks the predictor about itself and does the opposite, or, which is the same, to Cantor’s diagonal. By reduction, undecidability passes on to many other questions about the behaviour of programs, and the busy beaver showed a function that cannot be computed, although its individual values are proved over years. The five questions below check all of this together.',
      'look'),
    quiz('quiz', FINAL_QUIZ.map((q) => q.id), bi('Квиз модуля', 'Module quiz')),
  ],
};
