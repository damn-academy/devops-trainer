// Lesson 15.4 «Сведение и теорема Райса» (csintro.reductions): reduction
// from the halting problem (does a program print hello, are two programs
// equivalent), the hello playground, Rice's theorem (1953) for the curious,
// and the practical conclusion: analysers of code work approximately and
// choose which way to err.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { uses } from '../m14/uses';
import { REDUCE } from './tasks';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m15.q4-direction', bi('Нужно доказать, что задача X неразрешима. В какую сторону строится сведение?', 'You need to prove that problem X is undecidable. Which way does the reduction go?'),
    options(
      [bi('Показать, что алгоритм для X дал бы алгоритм для проблемы остановки', 'Show that an algorithm for X would give an algorithm for the halting problem'), bi('Верно: тогда алгоритма для X нет, иначе проблема остановки была бы разрешима.', 'Right: then there is no algorithm for X, otherwise the halting problem would be decidable.')],
      [bi('Показать, что алгоритм для проблемы остановки дал бы алгоритм для X', 'Show that an algorithm for the halting problem would give an algorithm for X'), bi('Такое сведение ничего не доказывает: алгоритма для проблемы остановки и так нет, а из ложной посылки следует что угодно.', 'This proves nothing: there is no algorithm for the halting problem anyway, and anything follows from a false premise.')],
      [bi('Запустить X на всех программах и посмотреть, не зависнет ли', 'Run X on all programs and see whether it hangs'), bi('Программ бесконечно много, и перебор ничего не доказывает.', 'There are infinitely many programs, and trying them proves nothing.')],
    ), { concepts: ['csintro.reduction-undecidability'] }),
  mcq('csintro.m15.q4-tools', bi('Анализатор кода предупреждает о возможном делении на нуль. Что из модуля следует о любом таком анализаторе?', 'A code analyser warns about a possible division by zero. What follows from the module about any such analyser?'),
    options(
      [bi('Он либо иногда пропускает настоящие ошибки, либо иногда поднимает ложную тревогу, либо отвечает «не знаю»', 'It either sometimes misses real errors, or sometimes raises false alarms, or answers “I don’t know”'), bi('Поведение программы в общем случае неразрешимо, поэтому точного анализатора нет, и авторы выбирают, в какую сторону ошибаться.', 'Program behaviour is undecidable in general, so there is no exact analyser, and the authors choose which way to err.')],
      [bi('Хороший анализатор находит все ошибки и никогда не ошибается', 'A good analyser finds all errors and is never wrong'), bi('Такой анализатор решил бы и проблему остановки: деление на нуль можно поставить после любой программы.', 'Such an analyser would also solve the halting problem: a division by zero can be placed after any program.')],
      [bi('Анализаторы бесполезны', 'Analysers are useless'), bi('Приближённый ответ приносит много пользы, а невозможен только точный ответ на всех программах.', 'An approximate answer is of great use; only an exact answer on all programs is impossible.')],
    ), { concepts: ['csintro.reduction-undecidability', 'csintro.rice-theorem'] }),
];

export const L4: Lesson = {
  id: 'csintro.reductions',
  block: 'csintro',
  title: bi('Сведение и теорема Райса', 'Reduction and Rice’s theorem'),
  summary: bi(
    'Проблема остановки — не единственная неразрешимая задача, а первая из длинного ряда таких задач. Урок показывает приём, которым доказывают неразрешимость других задач, на примере вопроса «напечатает ли программа слово hello», рассказывает о теореме Райса и объясняет, почему все анализаторы кода и антивирусы работают приближённо.',
    'The halting problem is not the only undecidable problem but the first of very many. The lesson shows the trick used to prove other problems undecidable on the example of the question “will the program print the word hello”, tells about Rice’s theorem and explains why all code analysers and antivirus programs work approximately.'),
  introduces: ['csintro.reduction-undecidability', 'csintro.rice-theorem'],
  uses: uses('halting-problem', 'undecidable', 'decidable', 'decision-problem', 'reduction', 'diagonal-argument', 'function', 'print'),
  tier: 'core',
  minutes: 35,
  sources: { ru: [R.rice1953, R.sepTuring], en: [R.rice1953, R.sepTuring] },
  sections: [
    text('hook',
      'Руководитель из урока 15.1 узнал, что проверяльщика зависаний не будет, и решил скромнее: пусть программа хотя бы проверяет, не печатает ли новая версия расписания на табло отладочное слово `hello`. Руководителю кажется, что это другой вопрос, но он ошибается: если бы такую проверку можно было написать для любой программы, из неё получился бы проверяльщик зависаний.',
      'The manager of lesson 15.1 learned that there will be no checker for hanging and decided to be more modest: let a program at least check that the new version of the timetable does not print the debugging word `hello` on the displays. The manager thinks this is a different question, but he is wrong: if such a check could be written for any program, a checker for hanging would come out of it.',
      'hook'),
    text('reduction',
      'Приём называется **сведением проблемы остановки**. Вы уже встречали сведение в модуле 13: там быстрое преобразование одной задачи в другую показывало, что вторая не легче первой. Здесь сведение устроено так же, только скорость преобразования уже не важна. Допустим, есть функция `prints_hello(src)`, которая по тексту любой программы верно отвечает, напечатает ли та слово `hello`. Возьмём любую программу `src` и построим из неё новую: сначала выключим в ней обычную печать, затем выполним `src`, а в самом конце напечатаем `hello`. Новая программа печатает `hello` тогда и только тогда, когда `src` останавливается. Значит, `prints_hello` от новой программы отвечает на вопрос, остановится ли `src`, а такого ответа, как мы знаем, никто дать не может. Следовательно, функции `prints_hello` не существует.\n\nОбратите внимание на направление: мы показали, что алгоритм для новой задачи дал бы алгоритм для проблемы остановки, а обратное направление ничего бы не доказало. Так же доказывается неразрешимость вопроса, эквивалентны ли две программы, то есть дают ли они одинаковый результат на любом входе: если бы его можно было решить, можно было бы сравнить новую программу с программой, которая только печатает `hello`.',
      'The trick is called **reduction from the halting problem**. You met reduction in module 13: there a fast transformation of one problem into another showed that the second is no easier than the first. Here it is the same, without the requirement of speed. Suppose there is a function `prints_hello(src)` that tells correctly from the text of any program whether it prints the word `hello`. Take any program `src` and build a new one from it: first turn off its ordinary printing, then run `src`, and at the very end print `hello`. The new program prints `hello` if and only if `src` halts. So `prints_hello` applied to the new program answers whether `src` halts, and nobody can give that answer, as we know. Therefore the function `prints_hello` does not exist.\n\nNote the direction: we showed that an algorithm for the new problem would give an algorithm for the halting problem. The opposite direction proves nothing. In the same way one proves undecidable the question whether two programs are equivalent, that is, whether they give the same result on every input: if it could be decided, the new program could be compared with a program that only prints `hello`.',
      'explain'),
    text('play-intro',
      'Посмотрите на построение в коде. Функция `wrap` строит новую программу, а `exec` её выполняет с выключенной обычной печатью, так что слово `hello` появляется, только если исходная программа дошла до конца.',
      'Look at the construction in code. The function `wrap` builds the new program, and `exec` runs it with ordinary printing turned off, so the word `hello` appears only if the original program reached its end.',
      'practice'),
    code('hello', REDUCE),
    ...more(
      text('rice',
        'В 1953 году Генри Гордон Райс обобщил все такие доказательства сразу. **Теорема Райса** утверждает: любое нетривиальное свойство поведения программ неразрешимо. Свойство поведения — это свойство функции, которую вычисляет программа, а не её текста: «печатает ли hello», «возвращает ли когда-нибудь нуль», «вычисляет ли сортировку». Нетривиальным свойство называют тогда, когда у одних программ оно есть, а у других нет. Свойства текста, например «длиннее ли программа ста строк», теорема не затрагивает: их проверить легко.',
        'In 1953 Henry Gordon Rice generalised all such proofs at once. **Rice’s theorem** states: every non-trivial property of the behaviour of programs is undecidable. A property of behaviour is a property of the function a program computes, not of its text: “does it print hello”, “does it ever return zero”, “does it compute a sort”. Non-trivial means that some programs have it and others do not. Properties of the text, such as “is the program longer than a hundred lines”, are not covered by the theorem: they are easy to check.'),
    ),
    text('practice',
      'Из этого следует вывод для повседневной работы. Анализаторы кода, которые ищут возможное деление на нуль или утечку памяти, проверка типов, антивирусы, которые решают, вредна ли программа, задают вопросы о поведении программ, а на такие вопросы точного ответа для всех программ нет. Поэтому любой такой инструмент работает приближённо и сознательно выбирает, в какую сторону ошибаться. Можно иногда поднимать ложную тревогу, зато ничего не пропускать, как делают строгие проверки типов, отвергающие и некоторые правильные программы. Можно не тревожить зря, но иногда пропускать настоящую ошибку. Можно отвечать «не знаю», когда уверенности нет. В лабораторной вы напишете такой анализатор сами, а потом обманете чужой.',
      'A conclusion for everyday work follows from this. Code analysers looking for a possible division by zero or a memory leak, type checkers, antivirus programs deciding whether a program is harmful all ask questions about the behaviour of programs, and such questions have no exact answer for all programs. So every such tool works approximately and deliberately chooses which way to err. It can sometimes raise a false alarm but miss nothing, as strict type checkers do when they reject some correct programs too. It can avoid needless alarms but sometimes miss a real error. It can answer “I don’t know” when it is not sure. In the lab you will write such an analyser yourself and then fool someone else’s.',
      'explain'),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
