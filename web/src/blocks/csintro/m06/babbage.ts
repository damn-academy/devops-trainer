// Lesson 6.5 «Откуда это взялось: Бэббидж и Лавлейс» (plan §5, module 6).
// The facts are checked against the sources listed in the lesson
// (foundations/intro/build/log-w1a.md): the Computer History Museum pages on
// the Babbage engines and on Ada Lovelace, the text of the Sketch with
// Lovelace's notes (fourmilab) and Stephen Wolfram's 2015 essay. Wolfram
// says only that line 4 of the Note G table has its fraction upside down,
// so the lesson names no variables of that line.

import { bi } from '../../../core/i18n';
import type { ExplainerReg, Lesson, QuizItem, SourceLink } from '../../../core/types';
import { S, both } from '../sources';
import type { CsTask } from '../shared';
import { code, history, mcq, options, predict, quiz, scene, text } from '../shared';
import { engineScene } from './engine';

const src = (title: string, url: string): SourceLink => ({ title, url });
const chmHistory = src('Computer History Museum: The Babbage Engine — A Brief History', 'https://www.computerhistory.org/babbage/history/');
const chmHow = src('Computer History Museum: The Babbage Engine — How it works', 'https://www.computerhistory.org/babbage/howitworks/');
const chmSequel = src('Computer History Museum: The Babbage Engine — The modern sequel', 'https://www.computerhistory.org/babbage/modernsequel/');
const fractionsDoc = src('Python documentation: fractions — Rational numbers', 'https://docs.python.org/3/library/fractions.html');

export const TABULATE: CsTask = {
  id: 'csintro.m06.tabulate',
  title: bi('Разностная машина на Python', 'The difference engine in Python'),
  prompt: bi(
    'Напишите функцию `tabulate(value, d1, d2, n)`, которая делает то же, что разностная машина: `n` раз прибавляет к значению первую разность, а к первой разности вторую, и возвращает значение после `n` поворотов. Умножать и возводить в степень нельзя, как и у Бэббиджа: проверка смотрит, что в функции есть повторение и нет знаков `*` и `**`.',
    'Write a function `tabulate(value, d1, d2, n)` that does what the difference engine does: `n` times it adds the first difference to the value and the second difference to the first, and it returns the value after `n` turns. Multiplying and raising to a power are not allowed, just as on Babbage’s engine: the check looks for a repetition in the function and for no `*` or `**` signs.',
  ),
  starter: bi(
    'def tabulate(value, d1, d2, n):\n    # n поворотов ручки, только сложение\n    ...\n\n\n# x² + x + 41 при x = 3: колонки 41, 2, 2 и три поворота\nprint(tabulate(41, 2, 2, 3))\n',
    'def tabulate(value, d1, d2, n):\n    # n turns of the crank, addition only\n    ...\n\n\n# x² + x + 41 at x = 3: columns 41, 2, 2 and three turns\nprint(tabulate(41, 2, 2, 3))\n',
  ),
  tests: [
    { kind: 'values', id: 'euler', fn: 'tabulate', cases: [{ args: [41, 2, 2, 0], expect: 41 }, { args: [41, 2, 2, 3], expect: 53 }, { args: [41, 2, 2, 39], expect: 1601 }, { args: [0, 1, 2, 10], expect: 100 }] },
    {
      kind: 'property',
      id: 'any',
      fn: 'tabulate',
      ref: { lang: 'python', src: 'def tabulate(value, d1, d2, n):\n    return value + n * d1 + d2 * n * (n - 1) // 2\n' },
      gen: { lang: 'python', src: 'def gen(rng, i):\n    return [rng.randint(-50, 50), rng.randint(-20, 20), rng.randint(-5, 5), rng.randint(0, 30)]\n' },
      count: 40,
    },
    { kind: 'structure', id: 'adds', rules: [{ rule: 'loop' }, { rule: { node: 'Mult' }, must: false }, { rule: { node: 'Pow' }, must: false }] },
  ],
  pass: [
    'def tabulate(value, d1, d2, n):\n    for _ in range(n):\n        value = value + d1\n        d1 = d1 + d2\n    return value\n',
    'def tabulate(value, d1, d2, n):\n    k = 0\n    while k < n:\n        value += d1\n        d1 += d2\n        k += 1\n    return value\n',
  ],
  fail: [
    'def tabulate(value, d1, d2, n):\n    return value + n * d1 + d2 * n * (n - 1) // 2\n',
    'def tabulate(value, d1, d2, n):\n    for _ in range(n):\n        d1 = d1 + d2\n        value = value + d1\n    return value\n',
    'def tabulate(value, d1, d2, n):\n    for _ in range(n):\n        value = value + d1\n    return value\n',
  ],
};

const Q: QuizItem[] = [
  predict(
    'csintro.m06.fraction',
    bi('Что напечатает эта программа? `Fraction` хранит дробь точно, в виде числителя и знаменателя.', 'What will this program print? `Fraction` keeps a fraction exactly, as a numerator and a denominator.'),
    'from fractions import Fraction\nprint(Fraction(1, 6) + Fraction(1, 3))\nprint(Fraction(1, 10) * 3)\n',
    { concepts: ['csintro.function'] },
  ),
  mcq(
    'csintro.m06.note-g-number',
    bi('Таблица в примечании G вычисляет число Бернулли, которое Лавлейс называет B7. Почему в современных книгах это же число называется B8?', 'The table in Note G computes the Bernoulli number Lovelace calls B7. Why do modern books call the same number B8?'),
    options(
      [bi('Нумерация чисел Бернулли с тех пор изменилась: Лавлейс нумеровала только ненулевые числа с нечётными номерами, а сегодня нумеруют все подряд', 'The numbering of the Bernoulli numbers has changed since then: Lovelace numbered only the nonzero ones, giving them odd numbers, while today they are all numbered in a row'), bi('Да: у Лавлейс есть B1, B3, B5, B7, а в современной записи то же число стоит восьмым и равно −1/30.', 'Yes: Lovelace has B1, B3, B5, B7, and in modern notation the same number is the eighth and equals −1/30.')],
      [bi('Лавлейс ошиблась и посчитала не то число', 'Lovelace made a mistake and computed the wrong number'), bi('Число то же самое, −1/30; различается только номер, который ему дают.', 'The number is the same, −1/30; only the number it is given differs.')],
      [bi('Машина Бэббиджа не умела работать с восьмым числом', 'Babbage’s engine could not handle the eighth number'), bi('Номер числа к устройству машины отношения не имеет: это договорённость о том, как называть числа.', 'The number it bears has nothing to do with how the machine is built: it is an agreement on how to name the numbers.')],
    ),
  ),
  mcq(
    'csintro.m06.originate',
    bi('Лавлейс написала в примечании G: «The Analytical Engine has no pretensions whatever to originate anything». Что она имела в виду?', 'Lovelace wrote in Note G: “The Analytical Engine has no pretensions whatever to originate anything.” What did she mean?'),
    options(
      [bi('Машина делает только то, что ей велели, и сама ничего не придумывает', 'The machine does only what it is ordered to do and invents nothing by itself'), bi('Да, и следующее предложение у неё так и звучит: «It can do whatever we know how to order it to perform». Это та же мысль, что в уроке 1.3 о машине из правил.', 'Yes, and her next sentence says exactly that: “It can do whatever we know how to order it to perform.” It is the same idea as in lesson 1.3 about the rule machine.')],
      [bi('Машина никогда не сможет считать быстрее человека', 'The machine will never compute faster than a person'), bi('О скорости в этой фразе ничего нет, а ради скорости и точности машину и строили.', 'The sentence says nothing about speed, and the machine was built for speed and accuracy.')],
      [bi('Машина может решать только задачи с числами Бернулли', 'The machine can solve only problems with Bernoulli numbers'), bi('Числа Бернулли были лишь примером. Лавлейс писала, что числа в машине могут обозначать не только количества, но и буквы или ноты.', 'The Bernoulli numbers were only an example. Lovelace wrote that numbers in the machine could stand for more than quantities, for letters or musical notes.')],
    ),
  ),
];

export const BABBAGE_QUIZ = Q;

const HISTORY = history(
  'engines',
  bi('Машины Бэббиджа', 'Babbage’s engines'),
  bi(
    'Чарльз Бэббидж в 1821 году начал строить разностную машину, которая считала таблицы многочленов одними сложениями, но построена была только её седьмая часть. С 1834 года он проектировал аналитическую машину с отдельными «складом» и «мельницей» и программой на перфокартах. Разностную машину № 2 по его чертежам собрали в Лондоне в 1991 году, и она работает.',
    'In 1821 Charles Babbage began building a difference engine that computed tables of polynomials with additions alone, but only a seventh of it was built. From 1834 he designed the Analytical Engine with a separate “store” and “mill” and a program on punched cards. Difference Engine No. 2 was assembled from his drawings in London in 1991, and it works.',
  ),
  bi(
    'В начале XIX века всякий, кому нужно было посчитать что-то сложнее простейших действий, пользовался напечатанными таблицами чисел. Таблицы считали, переписывали, проверяли и набирали вручную, в них находили ошибку за ошибкой, и многие опасались, что незамеченные ошибки однажды приведут к беде. Чарльз Бэббидж, английский математик, задумал машину, которая будет считать такие таблицы сама и сама же печатать их.\n\nВ 1821 году он начал работу над разностной машиной № 1. В основе машины лежит метод конечных разностей: у многочлена степени n разности n-го порядка постоянны, поэтому, выставив значение и разности один раз, дальше все значения можно получать одними сложениями, как в модели выше. Машину строил инженер Джозеф Клемент. В 1832 году он собрал демонстрационную часть, примерно седьмую долю вычислительного механизма из двух тысяч деталей, и она работает до сих пор. В 1833 году после спора об оплате Клемент остановил работу и уволил рабочих, а в 1842 году правительство окончательно прекратило финансирование.\n\nК тому времени Бэббидж уже думал о большем. С 1834 года он проектировал аналитическую машину: в ней числа хранились в одной части, которую он называл складом (store), а арифметические действия выполнялись в другой, в мельнице (mill). Программу машина получала на перфокартах; эту идею Бэббидж взял у ткацкого станка Жаккара, где карты с отверстиями задавали узор ткани. Аналитическую машину не построили ни тогда, ни потом.\n\nВ 1847–1849 годах Бэббидж закончил чертежи разностной машины № 2, более простой и совершенной. Через полтора века, к двухсотлетию Бэббиджа, Музей науки в Лондоне под руководством куратора Дорона Суэйда собрал по этим чертежам её вычислительную часть: работа шла с 1985 года и закончилась в 1991-м, а печатающее устройство достроили в 2002 году. В машине около восьми тысяч деталей, и она считает так, как задумал Бэббидж.',
    'In the early nineteenth century anyone who needed more than trivial calculations relied on printed tables of numbers. The tables were calculated, copied, checked and typeset by hand, people kept finding error after error in them, and many feared that undetected errors were disasters waiting to happen. Charles Babbage, an English mathematician, conceived a machine that would compute such tables itself and print them too.\n\nIn 1821 he began work on Difference Engine No. 1. Its idea is the method of finite differences: for a polynomial of degree n the differences of order n are constant, so once the value and the differences are set, all further values can be obtained with additions alone, as in the model above. The engine was built by the engineer Joseph Clement. In 1832 he assembled a demonstration piece, about a seventh of the calculating mechanism, of two thousand parts, and it still works. In 1833, after a dispute over payment, Clement stopped the work and dismissed his workmen, and in 1842 the government finally ended its funding.\n\nBy then Babbage was thinking of something bigger. From 1834 he designed the Analytical Engine: in it numbers were kept in one part, which he called the store, and arithmetic was done in another, the mill. The machine received its program on punched cards, an idea Babbage took from the Jacquard loom, where cards with holes set the pattern of the cloth. The Analytical Engine was never built, then or later.\n\nIn 1847–1849 Babbage completed the drawings of Difference Engine No. 2, simpler and more refined. A century and a half later, for Babbage’s bicentenary, the Science Museum in London, led by the curator Doron Swade, built its calculating section from those drawings: the work began in 1985 and was finished in 1991, and the printing apparatus was completed in 2002. The engine has about eight thousand parts, and it computes as Babbage intended.',
  ),
);

const LOVELACE = history(
  'lovelace',
  bi('Ада Лавлейс и примечание G', 'Ada Lovelace and Note G'),
  bi(
    'В 1843 году Ада Лавлейс перевела статью Менабреа об аналитической машине и добавила примечания A–G, втрое длиннее самой статьи. В примечании G есть таблица шагов, по которой машина вычислила бы число Бернулли; в строке 4 этой таблицы дробь перевёрнута.',
    'In 1843 Ada Lovelace translated Menabrea’s article on the Analytical Engine and added notes A–G, three times as long as the article itself. Note G holds a table of steps by which the machine would compute a Bernoulli number; in line 4 of that table a fraction is upside down.',
  ),
  bi(
    'Об аналитической машине Бэббидж рассказывал в Турине, и итальянский инженер Луиджи Менабреа описал её по-французски в статье, вышедшей в октябре 1842 года в женевском журнале Bibliothèque Universelle de Genève. В 1843 году Ада Лавлейс, математик и дочь поэта Байрона, перевела статью на английский и добавила к ней свои примечания, обозначенные буквами от A до G. Примечания вышли втрое длиннее самой статьи.\n\nВ последнем примечании, G, Лавлейс разобрала задачу целиком: как машина вычислит одно из чисел Бернулли, чисел из математического анализа. Она расписала таблицу шагов: какая операция выполняется на каждом шаге, из каких ячеек машина берёт числа и в какие кладёт результат. Такая таблица и есть программа, и поэтому Лавлейс часто называют первым программистом. Стивен Вольфрам в 2015 году сравнил её таблицу с сохранившимися заметками Бэббиджа. У Бэббиджа в 1837–1838 годах были свои программы, например исключение неизвестного из двух уравнений и умножение многочленов, но, по выводу Вольфрама, ничего столь же сложного и стройного, как вычисление чисел Бернулли у Лавлейс; Бэббидж помогал ей советами, а ведущей в этой работе была она.\n\nВ таблице есть и ошибка. Вольфрам пишет, что в строке 4 напечатанной таблицы дробь перевёрнута, то есть деление выполнено в обратную сторону, а если это исправить, таблица даёт верный результат. Число, которое Лавлейс называет B7, в современной нумерации называется B8 и равно −1/30: тогда нумеровали только ненулевые числа с нечётными номерами. В том же примечании Лавлейс написала фразу, к которой информатика возвращается до сих пор: «The Analytical Engine has no pretensions whatever to originate anything. It can do whatever we know how to order it to perform», то есть машина ничего не создаёт сама, но может выполнить всё, что мы умеем ей приказать.',
    'Babbage spoke about the Analytical Engine in Turin, and the Italian engineer Luigi Menabrea described it in French in an article published in October 1842 in the Geneva journal Bibliothèque Universelle de Genève. In 1843 Ada Lovelace, a mathematician and the daughter of the poet Byron, translated the article into English and added her own notes, labelled A to G. The notes came out three times as long as the article itself.\n\nIn the last of them, Note G, Lovelace worked through a whole problem: how the machine would compute one of the Bernoulli numbers, numbers from mathematical analysis. She laid out a table of steps: which operation runs at each step, which cells the machine takes the numbers from and where it puts the result. In effect this is a program, which is why Lovelace is often called the first programmer. In 2015 Stephen Wolfram compared her table with Babbage’s surviving notes. Babbage had programs of his own in 1837–1838, such as eliminating an unknown between two equations and multiplying polynomials, but in Wolfram’s judgement nothing as sophisticated and clean as Lovelace’s computation of the Bernoulli numbers; Babbage helped her with advice, and she was the driver of this work.\n\nThe table also has a bug. Wolfram writes that in line 4 of the printed table the fraction is upside down, so the division goes the wrong way round, and once this is fixed the table gives the right result. The number Lovelace calls B7 is called B8 in modern numbering and equals −1/30: at the time only the nonzero numbers were counted, and they were given odd numbers. In the same note Lovelace wrote a sentence computer science still returns to: “The Analytical Engine has no pretensions whatever to originate anything. It can do whatever we know how to order it to perform.”',
  ),
);

export const BABBAGE_LESSON: Lesson = {
  id: 'csintro.babbage-lovelace',
  block: 'csintro',
  title: bi('Откуда это взялось: Бэббидж и Лавлейс', 'Where it came from: Babbage and Lovelace'),
  summary: bi('Разностная машина считает таблицы одними сложениями, аналитическая машина впервые разделяет хранение чисел и действия над ними, а примечание G Ады Лавлейс оказывается программой с настоящим багом.', 'The difference engine computes tables with additions alone, the Analytical Engine first separates keeping numbers from working on them, and Ada Lovelace’s Note G turns out to be a program with a real bug.'),
  introduces: [],
  uses: ['csintro.function', 'csintro.parameter', 'csintro.return-value', 'csintro.for-loop', 'csintro.algorithm', 'csintro.bug'],
  tier: 'core',
  minutes: 35,
  sources: both(S.chmBabbage, chmHistory, chmHow, chmSequel, S.chmAda, S.sketch, S.wolframAda, fractionsDoc),
  sections: [
    text(
      'hook',
      'Функции, которые вы писали в этом модуле, позволяют дать имя повторяемой работе и не думать каждый раз, как она устроена. Эта мысль старше компьютеров почти на полтора века. В 1820-х годах английский математик Чарльз Бэббидж задумал машину, которая сама считает и печатает таблицы, а через двадцать лет Ада Лавлейс расписала для его следующей машины первую подробную программу. Начнём с машины, которую можно потрогать.',
      'The functions you wrote in this module are a way to give repeated work a name and not think every time about how it is done. The idea is almost a century and a half older than computers. In the 1820s the English mathematician Charles Babbage conceived a machine that computes and prints tables by itself, and twenty years later Ada Lovelace laid out the first detailed program for his next machine. Let us start with the machine you can touch.',
      'hook',
    ),
    { id: 'engine', kind: 'explainer', step: 'look', explainer: 'csintro.difference-engine', howto: bi('Нажимайте «Повернуть ручку» и следите, какая колонка меняется в каждой половине поворота и что машина печатает в таблицу справа. Ручка «Многочлен» выставляет колонки для другого многочлена, а переключатель «Сломать» выставляет первую разность с ошибкой. Щелчок по колонке или по таблице открывает карточку с объяснением.', 'Press Turn the crank and watch which column changes in each half of the turn and what the machine prints into the table on the right. The Polynomial knob sets the columns for another polynomial, and the Break it switch sets the first difference with a mistake. Clicking a column or the table opens a card that explains it.') },
    text(
      'differences',
      'Посмотрите на столбец значений многочлена x² + x + 41: 41, 43, 47, 53, 61. Разности соседних значений равны 2, 4, 6, 8, а разности этих разностей всегда равны 2. Так устроен любой многочлен второй степени: его вторая разность постоянна. Поэтому машине не нужно умножение. Достаточно один раз выставить значение, первую разность и вторую разность, а дальше на каждом повороте прибавлять первую разность к значению и вторую разность к первой. Получается алгоритм из одних сложений, и его легко записать функцией.',
      'Look at the column of values of the polynomial x² + x + 41: 41, 43, 47, 53, 61. The differences between neighbouring values are 2, 4, 6, 8, and the differences of those differences are always 2. Every polynomial of degree two works like this: its second difference is constant. That is why the machine needs no multiplication. It is enough to set the value, the first difference and the second difference once, and then at every turn add the first difference to the value and the second difference to the first. This is an algorithm of additions alone, and it is easy to write as a function.',
    ),
    code('tabulate', TABULATE, { step: 'practice' }),
    ...HISTORY,
    ...LOVELACE,
    text(
      'fractions',
      'Числа Бернулли представляют собой дроби, и при вычислении на компьютере их удобно хранить точно, а не приближённо. В Python для этого есть `Fraction` из стандартной библиотеки `fractions`: такое число помнит числитель и знаменатель, и сложение двух дробей даёт ровно ту дробь, которая получилась бы на бумаге. Ошибку вроде перевёрнутой дроби в строке 4 такая запись не исправит, но сделает её видимой: результат выйдет другой дробью, а не числом, которое отличается в десятом знаке.',
      'Bernoulli numbers are fractions, and when computing them it is convenient to keep them exact rather than approximate. Python has `Fraction` from the standard library `fractions` for this: such a number remembers its numerator and denominator, and adding two fractions gives exactly the fraction you would get on paper. Such a record will not fix a mistake like the upside-down fraction in line 4, but it makes it visible: the result comes out as a different fraction rather than a number that differs in the tenth digit.',
      'explain',
    ),
    quiz('exit', Q.map((q) => q.id)),
  ],
};

export const BABBAGE_TASKS: CsTask[] = [TABULATE];
export const BABBAGE_EXPLAINERS: ExplainerReg[] = [scene(engineScene, ['csintro.algorithm'])];
