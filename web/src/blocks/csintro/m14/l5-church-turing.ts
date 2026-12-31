// Lesson 14.5 «Тезис Чёрча — Тьюринга» (csintro.church-turing): the
// definitions of computability of 1936 (Turing machines, Church's lambda
// definability, the general recursive functions of Gödel, Herbrand and
// Kleene, Post's model) turn out to be equivalent; the thesis, why it is a
// thesis and not a theorem, and what it does not claim (speed, mind;
// quantum computers, after Deutsch 1985).

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { history, mcq, options, quiz, text } from '../shared';
import { R } from './refs';
import { uses } from './uses';

export const L5_QUIZ: QuizItem[] = [
  mcq('csintro.m14.q5-thesis', bi('Почему утверждение Чёрча и Тьюринга называют тезисом, а не теоремой?', 'Why is the claim of Church and Turing called a thesis rather than a theorem?'),
    options(
      [bi('Оно связывает точное понятие с неформальным: «вычислимо механически» не имеет математического определения, поэтому доказать его нельзя', 'It links a precise notion with an informal one: “computable mechanically” has no mathematical definition, so it cannot be proved'), bi('Да: теорема говорит о формальных понятиях, а одна из сторон тезиса — интуитивное представление о вычислении.', 'Yes: a theorem speaks about formal notions, while one side of the thesis is an intuitive idea of computation.')],
      [bi('Его ещё не успели доказать, но скоро докажут', 'It has not been proved yet, but it soon will be'), bi('Дело не во времени: утверждение о неформальном понятии нельзя доказать в принципе, его можно только подтверждать.', 'It is not a matter of time: a claim about an informal notion cannot be proved in principle, only supported.')],
      [bi('Его опровергли квантовые компьютеры', 'Quantum computers refuted it'), bi('Квантовые компьютеры ускоряют некоторые задачи, но не вычисляют того, чего не может машина Тьюринга.', 'Quantum computers speed up some problems but do not compute anything a Turing machine cannot.')],
    ), { concepts: ['csintro.church-turing-thesis'] }),
  mcq('csintro.m14.q5-speed', bi('Задачу A машина Тьюринга решает за n³ шагов, а ноутбук — за доли секунды. Противоречит ли это тезису Чёрча — Тьюринга?', 'A Turing machine solves problem A in n³ steps, while a laptop does it in a fraction of a second. Does this contradict the Church–Turing thesis?'),
    options(
      [bi('Нет: тезис говорит о том, что можно вычислить, а не о том, как быстро', 'No: the thesis speaks about what can be computed, not about how fast'), bi('Скорость машин различается, но множество вычислимых функций у них одно.', 'Machines differ in speed, but their set of computable functions is the same.')],
      [bi('Да: ноутбук умеет больше, чем машина Тьюринга', 'Yes: a laptop can do more than a Turing machine'), bi('Ноутбук считает быстрее, но не вычисляет ничего, чего не вычислила бы машина Тьюринга.', 'A laptop computes faster but computes nothing a Turing machine could not.')],
      [bi('Да, если n больше миллиона', 'Yes, if n is over a million'), bi('Размер входа здесь ни при чём: тезис вообще не касается числа шагов.', 'The size of the input has nothing to do with it: the thesis does not concern the number of steps at all.')],
    ), { concepts: ['csintro.church-turing-thesis'] }),
  {
    id: 'csintro.m14.q5-match',
    kind: 'match',
    prompt: bi('Сопоставьте автора с определением вычислимости, которое он предложил в 1930-х годах.', 'Match each author with the definition of computability he proposed in the 1930s.'),
    pairs: [
      { id: 'turing', left: bi('Алан Тьюринг', 'Alan Turing'), right: bi('Машина с лентой, головкой и таблицей переходов', 'A machine with a tape, a head and a transition table'), why: bi('Статья «О вычислимых числах», 1936 год.', 'The paper “On Computable Numbers”, 1936.') },
      { id: 'church', left: bi('Алонзо Чёрч', 'Alonzo Church'), right: bi('Функции, определимые в лямбда-исчислении', 'Functions definable in the lambda calculus'), why: bi('Статья в American Journal of Mathematics, апрель 1936 года.', 'A paper in the American Journal of Mathematics, April 1936.') },
      { id: 'kleene', left: bi('Курт Гёдель и Стивен Клини', 'Kurt Gödel and Stephen Kleene'), right: bi('Общерекурсивные функции', 'General recursive functions'), why: bi('Гёдель изложил их в лекциях 1934 года по идее Эрбрана, Клини развил в статье 1936 года.', 'Gödel presented them in his lectures of 1934 after an idea of Herbrand, and Kleene developed them in a paper of 1936.') },
      { id: 'post', left: bi('Эмиль Пост', 'Emil Post'), right: bi('Рабочий, который по инструкции ставит и стирает метки в ряду ящиков', 'A worker who marks and erases boxes in a row by instructions'), why: bi('Заметка в Journal of Symbolic Logic, 1936 год, написанная независимо от Тьюринга.', 'A note in the Journal of Symbolic Logic, 1936, written independently of Turing.') },
    ],
    concepts: ['csintro.church-turing-thesis'],
  } as QuizItem,
];

export const L5: Lesson = {
  id: 'csintro.church-turing',
  block: 'csintro',
  title: bi('Тезис Чёрча — Тьюринга', 'The Church–Turing thesis'),
  summary: bi(
    'В 1936 году несколько математиков независимо друг от друга дали определения вычислимого, и все определения оказались равносильными. Урок рассказывает, как из этого родился тезис Чёрча — Тьюринга, почему он тезис, а не теорема, и чего он не утверждает: ничего о скорости, ничего о разуме и ничего, что опровергли бы квантовые компьютеры.',
    'In 1936 several mathematicians independently gave definitions of the computable, and all the definitions turned out to be equivalent. The lesson tells how the Church–Turing thesis grew out of this, why it is a thesis and not a theorem, and what it does not claim: nothing about speed, nothing about the mind and nothing that quantum computers would refute.'),
  introduces: ['csintro.church-turing-thesis'],
  uses: uses('turing-machine', 'universal-turing-machine', 'turing-completeness', 'formal-model', 'algorithm', 'computation'),
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.sepChurchTuring, R.turing1936, R.church1936a, R.kleene1936, R.kleeneDuke, R.post1936, R.postMacTutor, R.sepRecursive, R.deutsch1985], en: [R.sepChurchTuring, R.turing1936, R.church1936a, R.kleene1936, R.kleeneDuke, R.post1936, R.postMacTutor, R.sepRecursive, R.deutsch1985] },
  sections: [
    text('hook',
      'Машина Тьюринга появилась как ответ на вопрос «что такое механическая процедура». Но кто сказал, что ответ верный? Может быть, бывают процедуры, которые человек выполнит по правилам, а машина с лентой нет. Убедительнее всего на это ответила сама история: в те же месяцы того же 1936 года на тот же вопрос ответили ещё несколько человек, совсем другими способами.',
      'The Turing machine appeared as an answer to the question of what a mechanical procedure is. But who says the answer is right? Perhaps there are procedures a person can carry out by rules but a machine with a tape cannot. The most convincing reply came from history itself: in the same months of the same year 1936 several other people answered the same question in quite different ways.',
      'hook'),
    ...history('history',
      bi('Четыре определения одного понятия', 'Four definitions of one notion'),
      bi(
        'В 1936 году Алонзо Чёрч определил вычислимые функции через лямбда-исчисление, Стивен Клини развил общерекурсивные функции Гёделя и Эрбрана, Эмиль Пост описал рабочего с ящиками и метками, а Тьюринг — свою машину. Все определения оказались равносильными, и равносильность машин Тьюринга и лямбда-исчисления Тьюринг доказал сам в приложении к статье.',
        'In 1936 Alonzo Church defined the computable functions through the lambda calculus, Stephen Kleene developed the general recursive functions of Gödel and Herbrand, Emil Post described a worker with boxes and marks, and Turing described his machine. All the definitions turned out to be equivalent, and Turing himself proved the equivalence of his machines and the lambda calculus in an appendix to his paper.'),
      bi(
        'Алонзо Чёрч, преподававший в Принстонском университете, с начала 1930-х годов строил основание логики на функциях. Из этой работы выросло лямбда-исчисление, о котором будет модуль 16, а в апреле 1936 года в American Journal of Mathematics вышла статья Чёрча, где вычислимые функции отождествлялись с функциями, определимыми в лямбда-исчислении. Рядом шла другая линия. В 1934 году Курт Гёдель, читая лекции в Принстоне, по идее Жака Эрбрана определил общерекурсивные функции, то есть функции, которые задаются системами уравнений, а Стивен Клини, ученик Чёрча, развил это определение в статье 1936 года, а в другой статье того же года доказал, что общерекурсивные функции — те же, что определимые в лямбда-исчислении.\n\nСтатья Тьюринга пришла в журнал в мае 1936 года, и в августе он добавил к ней приложение «Вычислимость и эффективная вычислимость», где доказал, что функции, вычислимые его машинами, — это в точности функции, определимые в лямбда-исчислении. Осенью того же года нью-йоркский математик Эмиль Пост опубликовал в Journal of Symbolic Logic короткую заметку о рабочем, который по списку инструкций ходит вдоль ряда ящиков, ставит и стирает в них метки. Пост пришёл к своей модели независимо от Тьюринга, а она оказалась почти той же машиной.',
        'Alonzo Church, who taught at Princeton University, had been building a foundation of logic on functions since the early 1930s. The lambda calculus, the subject of module 16, grew out of this work, and in April 1936 the American Journal of Mathematics published a paper by Church that identified the computable functions with the functions definable in the lambda calculus. Another line ran alongside. In 1934 Kurt Gödel, lecturing at Princeton, defined the general recursive functions after an idea of Jacques Herbrand, that is, functions given by systems of equations, and Stephen Kleene, a student of Church, developed this definition in a paper of 1936 and in another paper of the same year proved that the general recursive functions are the same as those definable in the lambda calculus.\n\nTuring’s paper reached the journal in May 1936, and in August he added an appendix, “Computability and effective calculability”, in which he proved that the functions computable by his machines are exactly the functions definable in the lambda calculus. In the autumn of the same year the New York mathematician Emil Post published in the Journal of Symbolic Logic a short note about a worker who follows a list of instructions, walking along a row of boxes and marking and erasing them. Post arrived at his model independently of Turing, and it turned out to be almost the same machine.')),
    text('thesis',
      'Когда четыре совершенно разных определения, придуманных разными людьми из разных соображений, дают одно и то же множество функций, трудно поверить в совпадение. Отсюда вырос **тезис Чёрча — Тьюринга**: всё, что можно вычислить механически, то есть по точным правилам, без догадок и озарений, может вычислить машина Тьюринга. С тех пор никто не придумал механической процедуры, которую машина Тьюринга не могла бы выполнить, хотя моделей вычислений придумали ещё много.\n\nЭто тезис, а не теорема, и дело не в том, что его ещё не успели доказать. Теорема говорит о точных понятиях, а «вычислимо механически» — понятие интуитивное, у него нет математического определения. Тезис утверждает, что точное определение верно передаёт интуитивное, и такое утверждение можно подтверждать примерами и доводами, но доказать нельзя. Именно поэтому Тьюринг в статье так подробно разбирал человека с карандашом: он доказывал не теорему, а убеждал читателя, что ничего важного не упустил.',
      'When four completely different definitions, devised by different people for different reasons, give the same set of functions, it is hard to believe in a coincidence. Out of this grew the **Church–Turing thesis**: everything that can be computed mechanically, that is, by precise rules without guesses and flashes of insight, can be computed by a Turing machine. Since then nobody has devised a mechanical procedure that a Turing machine could not carry out, although many more models of computation have been invented.\n\nThis is a thesis rather than a theorem, and not because nobody has got round to proving it yet. A theorem speaks about precise notions, while “computable mechanically” is an intuitive notion without a mathematical definition. The thesis claims that the precise definition correctly captures the intuitive one, and such a claim can be supported by examples and arguments but cannot be proved. This is why Turing analysed the person with a pencil in such detail in his paper: he was not proving a theorem but convincing the reader that he had left out nothing important.',
      'explain'),
    text('not',
      'Важно и то, чего тезис не утверждает. Он ничего не говорит о скорости: машина Тьюринга может делать в миллион раз больше шагов, чем ноутбук, и тезису это не противоречит, потому что он говорит только о том, что можно вычислить в принципе. Скоростью займутся курсы алгоритмов и сложности, а модуль 9 вы уже видели. Он ничего не говорит о разуме: тезис касается процедур, которые выполняются по правилам, а мышление ли это — другой вопрос, к которому курс ещё вернётся.\n\nИ квантовые компьютеры не опровергают тезис. Они быстрее обычных решают некоторые задачи, например разложение больших чисел на множители, но любую их работу можно промоделировать на машине Тьюринга, только очень медленно. Дэвид Дойч, описав в 1985 году универсальный квантовый компьютер, прямо отметил, что вычисление нерекурсивных функций, то есть функций, которые не вычисляет машина Тьюринга, в его возможности не входит. Это упрощённая картина, но для нашего курса её достаточно: квантовые машины меняют цену вычислений, а не их границы.',
      'What the thesis does not claim matters too. It says nothing about speed: a Turing machine may make a million times more steps than a laptop, and this does not contradict the thesis, because the thesis speaks only about what can be computed in principle. Speed is the business of courses on algorithms and complexity, and you have already seen module 9. It says nothing about the mind: the thesis concerns procedures carried out by rules, and whether that is thinking is another question, to which the course will return.\n\nNor do quantum computers refute the thesis. They solve some problems faster than ordinary ones, such as factoring large numbers, but any of their work can be simulated on a Turing machine, only very slowly. David Deutsch, describing a universal quantum computer in 1985, noted plainly that the computation of non-recursive functions, that is, functions no Turing machine computes, is not among its abilities. This is a simplified picture, but it is enough for our course: quantum machines change the cost of computation, not its limits.',
      'explain'),
    quiz('exit', L5_QUIZ.map((q) => q.id)),
  ],
};
