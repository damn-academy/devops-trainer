// Lesson 15.1 «Задачи с ответом „да“ или „нет“» (csintro.decision-problems):
// the situation of the module (a checker of programs promised by spring),
// decision problems and decidable problems, machines of module 14 as
// deciders, and a decider written in Python.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, options, quiz, text } from '../shared';
import { R } from '../m14/refs';
import { uses } from '../m14/uses';
import { DECIDE } from './tasks';

export const L1_QUIZ: QuizItem[] = [
  mcq('csintro.m15.q1-what', bi('Какая из этих задач относится к задачам распознавания?', 'Which of these problems is a decision problem?'),
    options(
      [bi('Есть ли в списке два одинаковых числа', 'Does the list contain two equal numbers'), bi('На вопрос о любом списке эта задача отвечает только «да» или «нет».', 'For each list the answer is yes or no.')],
      [bi('Найти наибольшее число в списке', 'Find the largest number in the list'), bi('Ответом здесь служит число, а не «да» или «нет», поэтому это задача вычисления.', 'The answer here is a number, not yes or no.')],
      [bi('Упорядочить список по возрастанию', 'Sort the list in ascending order'), bi('Ответом здесь служит новый список, поэтому это задача вычисления, а не распознавания.', 'The answer is a new list, so this is a computation problem, not a decision problem.')],
    ), { concepts: ['csintro.decision-problem'] }),
  mcq('csintro.m15.q1-decidable', bi('Программа отвечает на вопрос «простое ли число n» верно для всех n, но на некоторых n работает несколько лет. Разрешима ли задача?', 'A program answers the question “is the number n prime” correctly for every n, but on some n it runs for several years. Is the problem decidable?'),
    options(
      [bi('Да: программа на любом входе останавливается с верным ответом', 'Yes: the program halts with the right answer on every input'), bi('Разрешимость говорит только о том, что ответ будет получен за конечное время; сколько это времени, изучает уже теория сложности.', 'Decidability says only that the answer comes in finite time; how long it takes is a matter of complexity.')],
      [bi('Нет: несколько лет — слишком долго', 'No: several years is too long'), bi('Для разрешимости важно, что программа останавливается, а не то, как быстро она это делает.', 'For decidability what matters is that the program halts, not how fast it does so.')],
      [bi('Только если программа написана на Python', 'Only if the program is written in Python'), bi('По тезису Чёрча — Тьюринга выбор языка не важен, потому что разрешимость — свойство задачи, а не языка.', 'By the Church–Turing thesis the language does not matter: decidability is a property of the problem, not of the language.')],
    ), { concepts: ['csintro.decidable', 'csintro.church-turing-thesis'] }),
];

export const L1: Lesson = {
  id: 'csintro.decision-problems',
  block: 'csintro',
  title: bi('Задачи с ответом «да» или «нет»', 'Problems with a yes-or-no answer'),
  summary: bi(
    'Модуль начинается с обещания, которое нельзя выполнить: руководитель обещает к весне программу, которая по любой программе скажет, зависнет ли она. Чтобы понять, почему такой программы не будет, урок вводит задачи с ответом «да» или «нет» и разрешимые задачи, для которых есть алгоритм, всегда останавливающийся с верным ответом.',
    'The module begins with a promise that cannot be kept: a manager promises a program, ready by spring, that will tell for any program whether it hangs. To understand why there will be no such program, the lesson introduces problems with a yes-or-no answer and decidable problems, for which there is an algorithm that always halts with the right answer.'),
  introduces: ['csintro.decision-problem', 'csintro.decidable'],
  uses: uses('algorithm', 'turing-machine', 'halt', 'accept-reject', 'church-turing-thesis', 'function', 'list', 'infinite-loop', 'while-loop'),
  tier: 'core',
  minutes: 25,
  sources: { ru: [R.sepTuring, R.sepChurchTuring], en: [R.sepTuring, R.sepChurchTuring] },
  sections: [
    text('hook',
      'В компании, которая пишет программы для городского транспорта Брегенца-на-Лете, ночная выкладка снова сорвалась: новая версия расписания ушла в бесконечный цикл и подвесила табло на всех остановках. Руководитель разработки собрал команду и пообещал к весне программу-проверяльщика: её запускают на любой программе с любыми данными, и она отвечает, остановится программа или зависнет. Тогда ни одна зависающая версия больше не попадёт на табло.\n\nЭтот модуль докажет, что такую программу нельзя написать ни к весне, ни позже, причём не из-за нехватки времени или мощности, а в принципе, и покажет, что отсюда следует для повседневной работы. Но сначала нужно точно сказать, что значит «решить» такую задачу.',
      'At the company that writes software for the public transport of Bregenz-on-Lethe, the night release failed again: the new version of the timetable entered an endless loop and froze the displays at every stop. The head of development gathered the team and promised them a checker program by spring: you run it on any program with any data, and it answers whether the program will halt or hang. Then no hanging version will ever reach the displays again.\n\nThis module will prove that such a program cannot be written, not by spring and not later, and not for lack of time or power but in principle, and it will show what follows from this for everyday work. But first we need to say precisely what it means to “solve” such a problem.',
      'hook'),
    text('decision',
      'Проверяльщик отвечает одним словом: остановится или зависнет. Задачу, на каждый вход которой ответ — «да» или «нет», называют **задачей распознавания**. Вы уже встречали такие задачи: автоматы и машины модуля 14 принимали или отвергали строку, то есть отвечали «да» или «нет» на вопросы «чётно ли число единиц» или «сбалансированы ли скобки». Вопросы о том, простое ли число, есть ли в списке повторы и есть ли путь между двумя городами, тоже относятся к задачам распознавания.\n\nЗадачу распознавания называют **разрешимой**, если есть алгоритм, который на любом входе останавливается и даёт верный ответ. Важны оба условия сразу. Алгоритм, который иногда ошибается, задачу не решает. Алгоритм, который на некоторых входах работает бесконечно, тоже её не решает, даже если, когда останавливается, всегда прав. Зато время не ограничено: если ответ приходит через миллион лет, задача всё равно разрешима, а сколько придётся ждать, изучает теория сложности, с которой вы встречались в модулях 9 и 13.',
      'The checker answers with one word: halts or hangs. A problem whose answer for each input is yes or no is called a **decision problem**. You have met such problems already: the automata and machines of module 14 accepted or rejected a string, that is, answered yes or no to questions like “is the number of ones even” or “are the brackets balanced”. Whether a number is prime, whether a list has repeats, whether there is a path between two cities are decision problems too.\n\nA decision problem is called **decidable** if there is an algorithm that halts on every input and gives the right answer. Both conditions matter at once. An algorithm that is sometimes wrong does not solve the problem. An algorithm that runs forever on some inputs does not solve it either, even if it is always right when it does halt. On the other hand, time is not limited: if the answer comes after a million years, the problem is still decidable, and how long one has to wait is studied by complexity theory, which you met in modules 9 and 13.',
      'explain'),
    text('task-intro',
      'Напишите алгоритм для одной разрешимой задачи сами. Важно не только ответить верно, но и остановиться на любом списке, поэтому подумайте, что ваша функция сделает с пустым списком.',
      'Write an algorithm for one decidable problem yourself. It matters not only to answer correctly but also to halt on every list, so think about what your function does with an empty list.',
      'practice'),
    code('decide', DECIDE),
    text('checker',
      'Ваша функция просматривает каждый элемент один раз и обязательно останавливается, потому что список конечен. С проверяльщиком так не выйдет. Он не может узнать, остановится ли программа, просмотрев её работу от начала до конца, ведь программа может работать сколь угодно долго. В следующем уроке мы допустим, что проверяльщик всё-таки написан, и посмотрим, что из этого получится.',
      'Your function looks at each element once and is sure to halt, because the list is finite. That will not work for the checker: to learn whether a program halts, you cannot “look it over” from start to end, since a program may run for any length of time. In the next lesson we will suppose the checker has been written after all and see what comes of it.',
      'explain'),
    quiz('exit', L1_QUIZ.map((q) => q.id)),
  ],
};
