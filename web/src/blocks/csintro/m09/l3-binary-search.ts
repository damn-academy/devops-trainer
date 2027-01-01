// Lesson 9.3 «Логарифм и двоичный поиск» (csintro.binary-search): back to the
// guessing game of module 5, the base-2 logarithm as the number of halvings
// (closing the simplification of lesson 3.7), linear search named, binary
// search on an ordered shelf with its precondition, the shelf model with
// its break, the invariant (plus) and the binary search task checked on 500
// random shelves with a cap on the boxes looked at.

import { bi } from '../../../core/i18n';
import type { BugfindItem, Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, predict, quiz, text } from '../shared';
import { R } from './refs';
import { BINARY_SEARCH } from './tasks';
import { uses } from './uses';

export const BS_BUG: BugfindItem = {
  id: 'csintro.m09.q3-bug',
  kind: 'bugfind',
  lang: 'python',
  prompt: bi('Функция должна искать код на упорядоченной полке двоичным поиском, но на полке `[7]` не находит код 7 и возвращает -1. В какой строке ошибка?', 'The function should look for a code on an ordered shelf by binary search, but on the shelf `[7]` it does not find the code 7 and returns -1. Which line has the bug?'),
  code: 'def find(shelf, code):\n    lo = 0\n    hi = len(shelf) - 1\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if shelf[mid] == code:\n            return mid\n        if shelf[mid] < code:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1',
  bug: [4],
  why: {
    4: bi('Когда на отрезке осталась одна коробка, lo равно hi, и условие `lo < hi` ложно: цикл заканчивается, так и не открыв её. Нужно `lo <= hi`.', 'When one box is left in the range, lo equals hi, and the condition `lo < hi` is false: the loop ends without opening it. It must be `lo <= hi`.'),
    3: bi('Эта строка верна: последняя коробка стоит под номером `len(shelf) - 1`.', 'This line is correct: the last box has the position `len(shelf) - 1`.'),
    9: bi('Эта строка верна: середина уже открыта и меньше искомого, поэтому её тоже отбрасывают.', 'This line is correct: the middle has already been opened and is less than the code, so it is thrown away too.'),
  },
  concepts: ['csintro.binary-search'],
};

export const L3_QUIZ: QuizItem[] = [
  mcq('csintro.m09.q3-million', bi('Игрок задумал число от 1 до 1 000 000. Сколько вопросов «больше или меньше» хватит, чтобы угадать его в любом случае, если каждый раз спрашивать середину?', 'A player thinks of a number from 1 to 1,000,000. How many “greater or smaller” questions are always enough to guess it, if you ask about the middle each time?'),
    options(
      [bi('20', '20'), bi('2²⁰ = 1 048 576, а это больше миллиона: за 20 делений пополам миллион чисел сокращается до одного. Девятнадцати мало, потому что 2¹⁹ = 524 288.', '2²⁰ = 1,048,576, which is more than a million: 20 halvings shrink a million numbers to one. Nineteen is not enough, because 2¹⁹ = 524,288.')],
      [bi('1000', '1000'), bi('Тысяча — это квадратный корень из миллиона. Деление пополам сокращает числа гораздо быстрее.', 'A thousand is the square root of a million. Halving shrinks the numbers much faster.')],
      [bi('500 000', '500,000'), bi('Столько вопросов понадобилось бы в среднем, если перебирать числа по одному. Вопрос о середине сразу отбрасывает половину чисел.', 'That many questions would be needed on average if you tried the numbers one by one. A question about the middle throws away half at once.')],
    ), { concepts: ['csintro.logarithm', 'csintro.binary-search'] }),
  predict('csintro.m09.q3-trace', bi('Функция печатает номер каждой середины, которую открывает. Что напечатает программа?', 'The function prints the position of every middle it opens. What will the program print?'),
    'def find(shelf, code):\n    lo = 0\n    hi = len(shelf) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        print(mid)\n        if shelf[mid] == code:\n            return mid\n        if shelf[mid] < code:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n\n\nshelf = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120, 130, 140, 150, 160]\nfind(shelf, 130)\n',
    {
      options: options(
        ['7\n11\n13\n12', bi('Первая середина (0 + 15) // 2 = 7, там 80 < 130, и lo = 8. Затем (8 + 15) // 2 = 11, там 120 < 130, и lo = 12. Затем (12 + 15) // 2 = 13, там 140 > 130, и hi = 12. Последняя середина 12, там 130.', 'The first middle is (0 + 15) // 2 = 7, holding 80 < 130, so lo = 8. Then (8 + 15) // 2 = 11, holding 120 < 130, so lo = 12. Then (12 + 15) // 2 = 13, holding 140 > 130, so hi = 12. The last middle is 12, holding 130.')],
        ['8\n12', bi('Середина считается делением с отбрасыванием остатка: (0 + 15) // 2 = 7, а не 8.', 'The middle is computed by division that drops the remainder: (0 + 15) // 2 = 7, not 8.')],
        ['7\n11\n12', bi('После середины 11 отрезок идёт от 12 до 15, и его середина (12 + 15) // 2 = 13, а не 12.', 'After the middle 11 the range runs from 12 to 15, and its middle is (12 + 15) // 2 = 13, not 12.')],
      ),
      concepts: ['csintro.binary-search'],
    }),
  BS_BUG,
  mcq('csintro.m09.q3-sorted', bi('Почему двоичный поиск нельзя применить к полке, где коды стоят как попало?', 'Why can binary search not be used on a shelf where the codes stand in any order?'),
    options(
      [bi('Правило «искомое меньше середины — значит, оно левее» верно только на упорядоченной полке', 'The rule “the code is less than the middle, so it is further left” holds only on an ordered shelf'), bi('Да: на перемешанной полке поиск отбрасывает половину, где искомое может лежать, и промахивается.', 'Yes: on a shuffled shelf the search throws away a half where the code may lie, and misses.')],
      [bi('Поиск зациклится', 'The search will loop forever'), bi('Каждый шаг всё равно сокращает отрезок, поэтому цикл заканчивается. Беда в том, что он заканчивается с неверным ответом.', 'Each step still shrinks the range, so the loop ends. The trouble is that it ends with a wrong answer.')],
      [bi('Поиск станет медленнее, но ответ будет верным', 'The search becomes slower, but the answer is right'), bi('Наоборот: число шагов останется маленьким, а ответ может оказаться неверным.', 'On the contrary: the step count stays small, while the answer may be wrong.')],
    ), { concepts: ['csintro.binary-search'] }),
];

export const L3: Lesson = {
  id: 'csintro.binary-search',
  block: 'csintro',
  title: bi('Логарифм и двоичный поиск', 'The logarithm and binary search'),
  summary: bi(
    'Игра «Угадай число» из модуля 5 угадывает число от 1 до 100 за семь вопросов, потому что каждый вопрос делит отрезок пополам. Урок называет число делений логарифмом, превращает игру в двоичный поиск по упорядоченной полке, показывает, почему поиск промахивается на неупорядоченной, и предлагает написать его так, чтобы он открывал не больше ⌈log₂(n + 1)⌉ коробок.',
    'The guessing game of module 5 guesses a number from 1 to 100 in seven questions, because each question halves the range. The lesson names the number of halvings the logarithm, turns the game into binary search on an ordered shelf, shows why the search misses on a shelf that is not ordered, and has you write it so that it opens no more than ⌈log₂(n + 1)⌉ boxes.'),
  introduces: ['csintro.logarithm', 'csintro.linear-search', 'csintro.binary-search', 'csintro.invariant'],
  uses: uses('step-count', 'input-size', 'worst-case', 'growth-rate', 'big-o', 'while-loop', 'condition', 'off-by-one', 'function', 'list', 'index'),
  tier: 'core',
  minutes: 40,
  sources: { ru: [R.pyBisect], en: [R.pyBisect] },
  sections: [
    text('hook',
      'В лабораторной модуля 5 программа угадывала число от 1 до 100 за семь вопросов, потому что каждый ответ отбрасывал половину отрезка. Для миллиона чисел хватит двадцати вопросов, и этот же приём ищет код на упорядоченной полке.',
      'In the lab of module 5 the program guessed a number from 1 to 100 in seven questions, because each answer threw away half of the range. For a million numbers twenty questions are enough, and the same trick finds a code on a sorted shelf.', 'hook'),
    ...more(text('hook-more',
      'В лабораторной модуля 5 ваша программа угадывала число от 1 до 100 не больше чем за семь вопросов. Она спрашивала о середине отрезка, и каждый ответ отбрасывал его половину: из 100 чисел оставалось не больше 50, потом 25, 12, 6, 3 и одно. Там же остался открытым вопрос, сколько вопросов понадобится для миллиона чисел. Ответ — двадцать. Число делений растёт гораздо медленнее, чем само число, и в этом уроке вы увидите, как этим пользоваться при поиске.',
      'In the lab of module 5 your program guessed a number from 1 to 100 in at most seven questions. It asked about the middle of the range, and every answer threw away half of it: of 100 numbers no more than 50 were left, then 25, 12, 6, 3 and one. A question was left open there as well: how many questions does a million numbers need? The answer is twenty. The number of halvings grows far more slowly than the number itself, and in this lesson you will see how to use this in a search.')),
    text('log',
      'Сколько раз n можно разделить пополам, пока не останется единица, показывает **логарифм** по основанию 2, log₂ n: log₂ 8 = 3, а log₂ 1024 = 10. Когда n удваивается, log₂ n растёт всего на единицу.',
      'How many times n can be halved before one is left is shown by the **logarithm** to base 2, log₂ n: log₂ 8 = 3, and log₂ 1024 = 10. When n doubles, log₂ n grows by only one.', 'explain'),
    ...more(text('log-more',
      'В уроке 3.7 число вопросов было записано как log₂ n, а объяснение отложено до этого модуля. **Логарифм** по основанию 2 от n — это степень, в которую нужно возвести двойку, чтобы получить n: log₂ 8 = 3, потому что 2³ = 8, и log₂ 1024 = 10. Для поиска удобнее другое прочтение того же числа: log₂ n показывает, сколько раз n можно разделить пополам, пока не останется единица. Для чисел, которые не равны степени двойки, логарифм дробный: log₂ 100 ≈ 6,64, поэтому шести вопросов на сотню не хватает, а семи хватает всегда.\n\nЛогарифм растёт медленно. Когда n удваивается, log₂ n увеличивается всего на единицу; когда n растёт в тысячу раз, log₂ n прибавляет около десяти. Поэтому алгоритм, которому достаточно O(log n) шагов, на миллионе элементов делает около двадцати шагов, а на миллиарде — около тридцати.',
      'In lesson 3.7 the number of questions was written as log₂ n, and the explanation was put off until this module. The base-2 **logarithm** of n is the power to which two must be raised to give n: log₂ 8 = 3, because 2³ = 8, and log₂ 1024 = 10. For searching, another reading of the same number is handier: log₂ n tells how many times n can be halved until one is left. For numbers that are not powers of two the logarithm is fractional: log₂ 100 ≈ 6.64, so six questions are not enough for a hundred, while seven always are.\n\nThe logarithm grows slowly. When n doubles, log₂ n grows by just one; when n grows a thousand times, log₂ n adds about ten. That is why an algorithm that needs O(log n) steps takes about twenty steps on a million elements and about thirty on a billion.')),
    text('search',
      'Поиск из урока 9.1 открывает коробки по очереди и называется **линейным поиском**. Если коды стоят по возрастанию, **двоичный поиск** открывает середину отрезка и по её коду отбрасывает половину. Поэтому на полке из n коробок ему хватает около log₂ n открытых коробок: на миллионе — двадцати. Полку для этого нужно упорядочить заранее.',
      'The search from lesson 9.1 opens the boxes one by one and is called **linear search**. If the codes stand in ascending order, **binary search** opens the middle of the range and throws away half of it by its code. So on a shelf of n boxes it needs about log₂ n boxes: twenty on a million. The shelf has to be sorted in advance for this.', 'explain'),
    ...more(text('search-more',
      'Поиск из урока 9.1, который открывает коробки по очереди с первой, называют **линейным поиском**: в худшем случае он делает n шагов. Быстрее на произвольной полке не получится, ведь искомый код может оказаться в любой коробке, которую мы ещё не открыли. Но если коды на полке стоят по возрастанию, одна открытая коробка говорит гораздо больше, чем «здесь нет». Если в середине лежит код меньше искомого, искомый может быть только правее, и всю левую половину можно не смотреть.\n\nНа этом построен **двоичный поиск**. Он хранит два указателя, lo и hi, которые отмечают края отрезка, где ещё может лежать искомый код. Он открывает середину отрезка, сравнивает её код с искомым и сдвигает lo за середину или hi перед ней. Каждое сравнение оставляет не больше половины отрезка, поэтому на полке из n коробок двоичному поиску никогда не нужно открывать больше ⌈log₂(n + 1)⌉ коробок: на полке из 16 коробок это 5, на миллионе — 20. За такую скорость приходится платить одним условием: полку нужно упорядочить заранее.',
      'The search from lesson 9.1, which opens the boxes one by one from the first, is called **linear search**: in the worst case it takes n steps. On an arbitrary shelf you cannot do better, since the wanted code may be in any box we have not opened yet. But if the codes on the shelf stand in ascending order, one opened box tells far more than “not here”. If the middle holds a code less than the wanted one, the wanted code can only be further right, and the whole left half need not be looked at.\n\nThis is what **binary search** is built on. It keeps two pointers, lo and hi, the ends of the range where the wanted code may still lie. It opens the middle of the range, compares its code with the wanted one and moves lo past the middle or hi before it. Each comparison leaves at most half the range, so on a shelf of n boxes binary search never needs to open more than ⌈log₂(n + 1)⌉ boxes: on a shelf of 16 boxes that is 5, on a million it is 20. The speed comes with one condition: the shelf has to be ordered beforehand.')),
    text('shelf-intro',
      'Модель ниже ищет код на полке из 16 коробок. Пройдите поиск, а затем включите поломку, которая перемешивает полку.',
      'The model below looks for a code on a shelf of 16 boxes. Walk through the search, then turn on the break that shuffles the shelf.', 'look'),
    { id: 'shelf', kind: 'explainer', step: 'look', explainer: 'csintro.shelf' },
    text('shelf-meaning',
      'На упорядоченной полке поиск приходит к коду за четыре-пять открытых коробок, а если кода нет, указатель lo обгоняет hi, и отрезок становится пустым. На перемешанной полке правило «меньше середины — значит левее» больше не верно, и поиск отбрасывает половину вместе с искомым кодом. Такое условие, без которого алгоритм не работает, называют предусловием: двоичный поиск требует упорядоченных данных, и проверять это должен тот, кто его вызывает.',
      'On an ordered shelf the search reaches the code after opening four or five boxes, and if the code is missing, the pointer lo passes hi and the range becomes empty. On a shuffled shelf the rule “less than the middle means further left” no longer holds, and the search throws away a half together with the wanted code. Such a condition, without which an algorithm does not work, is called a precondition: binary search requires ordered data, and checking this is up to whoever calls it.',
      'explain'),
    ...more(
      text('invariant',
        'Как убедиться, что двоичный поиск написан верно, не перебирая все полки? Для этого формулируют **инвариант** — утверждение, которое верно перед каждым повторением цикла: «если искомый код есть на полке, он лежит между lo и hi включительно». Перед первым повторением lo = 0 и hi = n − 1, и утверждение верно. Если середина меньше искомого, искомый правее середины, и после `lo = mid + 1` утверждение по-прежнему верно; то же рассуждение подходит и для hi. Отрезок каждый раз сокращается, поэтому цикл заканчивается. Если он закончился, потому что lo > hi, отрезок пуст, и по инварианту кода на полке нет. Ошибки на единицу в двоичном поиске обычно ломают инвариант: `hi = len(shelf)` выводит hi за край полки, а `lo = mid` при `lo < hi` может навсегда оставить отрезок прежним.',
        'How can you be sure binary search is written correctly without trying every shelf? For this one states an **invariant**, a statement that holds before every repetition of the loop: “if the wanted code is on the shelf, it lies between lo and hi inclusive.” Before the first repetition lo = 0 and hi = n − 1, and the statement holds. If the middle is less than the wanted code, the code is to the right of the middle, and after `lo = mid + 1` the statement still holds; likewise for hi. The range shrinks every time, so the loop ends. If it ended because lo > hi, the range is empty, and by the invariant the code is not on the shelf. Off-by-one errors in binary search usually break this invariant: `hi = len(shelf)` puts hi past the end of the shelf, and `lo = mid` with `lo < hi` can leave the range unchanged forever.'),
    ),
    text('task-intro',
      'Теперь напишите двоичный поиск сами. В нём легко ошибиться на единицу, поэтому проверка не ограничивается примерами: она прогонит функцию на 500 случайных упорядоченных полках, включая пустую и полку из одной коробки, и на каждой посчитает, сколько коробок функция открыла.',
      'Now write binary search yourself. It is easy to be off by one in it, so the check does not stop at examples: it runs the function on 500 random ordered shelves, including the empty one and a shelf of one box, and on each counts how many boxes the function opened.',
      'practice'),
    code('binary-search', BINARY_SEARCH, { step: 'practice' }),
    text('binary-search-check',
      'Открытой коробкой проверка считает каждое сравнение с элементом полки, номер которого отличается от номера предыдущего: если вы сравниваете середину с искомым кодом дважды, коробка всё равно считается одна. Если функция ошиблась, отчёт покажет вызов, на котором это случилось, что она вернула и что нужно было вернуть.',
      'The check counts as an opened box every comparison with a shelf element whose position differs from the previous one: if you compare the middle with the wanted code twice, it still counts as one box. If the function is wrong, the report shows the call on which this happened, what it returned and what it should have returned.',
      'explain'),
    quiz('exit', L3_QUIZ.map((q) => q.id)),
  ],
};
