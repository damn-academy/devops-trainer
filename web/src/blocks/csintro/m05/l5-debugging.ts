// Lesson 5.5 «Ошибки на единицу и отладка» (csintro.debugging): the depot
// program of the module's situation with its two mistakes.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, howto, mcq, options, quiz, text, type CsTask } from '../shared';
import { S, both } from '../sources';
import { shownCases } from './gen';

const tripsRef = (l: string[]) => { let c = 0; for (let t = Number(l[0]); t <= Number(l[1]); t++) if (t % 10 !== 0) c++; return String(c); };

export const SUM_BUG_CODE = 'n = int(input())\ntotal = 0\ni = 1\nwhile i < n:\n    total = total + i\n    i = i + 1\nprint(total)\n';

export const L5_QUIZ: QuizItem[] = [
  {
    id: 'csintro.m05.bug-sum',
    kind: 'bugfind',
    lang: 'python',
    concepts: ['csintro.off-by-one'],
    prompt: bi('Программа должна печатать сумму чисел от 1 до n включительно, но на входе 4 печатает 6 вместо 10. В какой строке ошибка?', 'The program should print the sum of the numbers from 1 to n inclusive, but for the input 4 it prints 6 instead of 10. Which line has the mistake?'),
    code: SUM_BUG_CODE,
    bug: [4],
    why: {
      1: bi('Строка читает n и превращает его в число, здесь всё верно.', 'The line reads n and turns it into a number; this is correct.'),
      2: bi('Сумма начинается с нуля, как и должно быть перед сложением.', 'The sum starts at zero, as it should.'),
      3: bi('Счётчик начинается с единицы, то есть с первого слагаемого.', 'The counter starts at one, the first number to add.'),
      4: bi('Условие `i < n` ложно уже тогда, когда `i` равно n, поэтому последнее слагаемое n не прибавляется. Нужно `i <= n`.', 'The condition `i < n` is already false when `i` equals n, so the last number n is never added. It should be `i <= n`.'),
      5: bi('Строка прибавляет текущее число к сумме, это верно.', 'The line adds the current number to the sum; this is correct.'),
      6: bi('Счётчик растёт на единицу на каждом проходе, поэтому цикл кончается.', 'The counter grows by one on every pass, so the loop ends.'),
      7: bi('Печать стоит после цикла и выполняется один раз, как и нужно.', 'The print comes after the loop and runs once, as it should.'),
    },
    explain: bi('Цикл с `i < n` выполняется n − 1 раз, и последнее слагаемое в сумму не попадает. Такая ошибка называется ошибкой на единицу.', 'A loop with `i < n` runs n − 1 times, and the last term never gets into the sum. This is called an off-by-one error.'),
  },
  mcq('csintro.m05.bisect', bi('Программа из 40 строк печатает неверный итог. Вы вставили `print` после строки 20, и напечатанное там значение уже неверное. Где искать ошибку дальше?', 'A program of 40 lines prints a wrong total. You inserted a `print` after line 20, and the value printed there is already wrong. Where do you look for the mistake next?'),
    options(
      bi('В строках с 1-й по 20-ю, и следующий `print` стоит вставить после строки 10', 'In lines 1 to 20, and the next `print` should go after line 10'),
      [bi('В строках с 21-й по 40-ю, потому что итог печатается в конце', 'In lines 21 to 40, because the total is printed at the end'), bi('К строке 20 значение уже испортилось, значит, ошибка случилась раньше. Строки после 20-й получают уже неверное значение.', 'The value was already spoiled by line 20, so the mistake happened earlier. The lines after 20 only receive a value that is already wrong.')],
      [bi('Переписать программу целиком заново', 'Rewrite the whole program from scratch'), bi('Одна проверка уже сузила поиск вдвое. Ещё четыре таких проверки укажут на одну-две строки, а переписанная программа может повторить ту же ошибку.', 'One check has already halved the search. Four more such checks point to one or two lines, while a rewritten program may repeat the same mistake.')]),
    { concepts: ['csintro.trace'], explain: bi('Каждая вставленная печать делит подозрительный участок пополам, поэтому на 40 строк хватает шести проверок.', 'Each inserted print halves the suspicious part, so six checks are enough for 40 lines.') }),
];

export const L5_TASKS: CsTask[] = [
  {
    id: 'csintro.m05.trips',
    title: bi('Программа Янека', 'Janek’s program'),
    prompt: bi('Программа получает номер первого и номер последнего рейса за смену и печатает, сколько среди них пассажирских. Рейсы с номером, который оканчивается на 0, служебные, и их считать не нужно, а первый и последний рейсы входят в подсчёт. На входе 1 и 5 программа печатает 4 вместо 5, а на входе 8 и 12 зависает. Найдите обе ошибки трассировщиком и печатью промежуточных значений и исправьте их.', 'The program gets the number of the first and of the last trip of a shift and prints how many of them are passenger trips. Trips whose number ends in 0 are service trips and are not counted, while the first and the last trips are included. For the input 1 and 5 the program prints 4 instead of 5, and for the input 8 and 12 it hangs. Find both mistakes with the tracer and by printing intermediate values, and fix them.'),
    starter: 'first = int(input())\nlast = int(input())\ncount = 0\ntrip = first\nwhile trip < last:\n    if trip % 10 != 0:\n        count = count + 1\n        trip = trip + 1\nprint(count)\n',
    stdin: ['1', '5'],
    tests: [{ kind: 'io', id: 'out', cases: [...shownCases([['1', '5'], ['8', '12'], ['3', '3'], ['10', '10']], tripsRef), ...shownCases([['1', '30'], ['15', '22'], ['95', '105']], tripsRef).map((c) => ({ ...c, hidden: true }))] }],
    pass: [
      'first = int(input())\nlast = int(input())\ncount = 0\ntrip = first\nwhile trip <= last:\n    if trip % 10 != 0:\n        count = count + 1\n    trip = trip + 1\nprint(count)\n',
      'first = int(input())\nlast = int(input())\ncount = 0\nfor trip in range(first, last + 1):\n    if trip % 10 != 0:\n        count += 1\nprint(count)\n',
    ],
    fail: [
      'first = int(input())\nlast = int(input())\ncount = 0\ntrip = first\nwhile trip < last:\n    if trip % 10 != 0:\n        count = count + 1\n    trip = trip + 1\nprint(count)\n',
      'first = int(input())\nlast = int(input())\ncount = 0\nfor trip in range(first, last):\n    if trip % 10 != 0:\n        count += 1\nprint(count)\n',
    ],
  },
];

const [trips] = L5_TASKS;

export const L5: Lesson = {
  id: 'csintro.debugging',
  block: 'csintro',
  title: bi('Ошибки на единицу и отладка', 'Off-by-one errors and debugging'),
  summary: bi('Урок разбирает, почему программа депо недосчитывается одного рейса и зависает, объясняет ошибки на границе цикла и показывает три способа найти ошибку: трассировщик, печать промежуточных значений и деление программы пополам.', 'The lesson works out why the depot program misses one trip and hangs, explains mistakes at the boundary of a loop and shows three ways to find a mistake: the tracer, printing intermediate values and splitting the program in half.'),
  introduces: ['csintro.off-by-one'],
  uses: ['csintro.while-loop', 'csintro.for-loop', 'csintro.range', 'csintro.infinite-loop', 'csintro.if-else', 'csintro.trace', 'csintro.program-state', 'csintro.error-message', 'csintro.bug'],
  tier: 'core',
  minutes: 30,
  sources: both(S.pythonErrors, S.pythonControl, S.guo),
  sections: [
    text('hook',
      'Пора вернуться к программе Янека, с которой начался модуль. Она получает номера первого и последнего рейса за смену и считает пассажирские рейсы, пропуская служебные, у которых номер оканчивается на 0. На одних данных программа печатает на один рейс меньше, чем было, а на других зависает. Теперь у вас есть всё, чтобы понять почему: модель состояния, трассировщик и знание того, как устроен цикл.',
      'Time to come back to Janek’s program, the one the module started with. It gets the numbers of the first and the last trip of a shift and counts the passenger trips, skipping the service trips whose number ends in 0. On some data the program prints one trip fewer than there were, and on other data it hangs. Now you have everything you need to understand why: the model of the state, the tracer and the knowledge of how a loop works.',
      'hook'),
    text('off-by-one',
      'Представьте забор длиной 10 метров со столбом через каждый метр. Сколько нужно столбов? Первое, что приходит в голову, — десять, но верный ответ одиннадцать, потому что столб стоит и в начале, и в конце. Программы ошибаются так же: цикл проходит на один шаг больше или меньше, чем нужно, потому что автор перепутал `<` и `<=`, начал счётчик не с того числа или забыл, что `range(1, n)` не включает n. Такую ошибку называют ошибкой на единицу. Она встречается настолько часто, что границы любого цикла стоит проверять отдельно: что будет на первом проходе, что на последнем и что при пустых данных.',
      'Imagine a fence 10 metres long with a post every metre. How many posts are needed? The first answer that comes to mind is ten, but the right answer is eleven, because there is a post both at the start and at the end. Programs go wrong in the same way: a loop makes one step too many or one too few, because the author mixed up `<` and `<=`, started the counter at the wrong number or forgot that `range(1, n)` does not include n. Such a mistake is called an off-by-one error. It is so common that the boundaries of every loop deserve a check of their own: what happens on the first pass, what on the last, and what with empty data.'),
    text('methods',
      'Найти ошибку помогают три приёма. Первый приём — трассировщик: пройдите программу по шагам на тех данных, где она ошибается, и на каждом шаге сравнивайте значения в кадре с тем, что должно быть. Строка, после которой значение впервые расходится с ожидаемым, и есть место ошибки, а таблица повторений сразу покажет строки, которые выполняются слишком часто или не выполняются вовсе.\n\nВторой приём — печать промежуточных значений. Вставьте в подозрительное место строку вроде `print(\'trip =\', trip, \'count =\', count)` и запустите программу: вывод покажет, как меняются значения. Печать работает так же, как трассировка, только вы сами выбираете, на что смотреть, и так можно проверить программу, которая выполняет тысячи шагов.\n\nТретий приём — деление пополам. Если программа длинная и непонятно, где ошибка, проверьте значения ровно в середине. Если они уже неверные, ошибка в первой половине, а если верные, то во второй. Каждая такая проверка вдвое сужает поиск, поэтому даже в программе из сотни строк ошибка находится за семь проверок. И читайте сообщение об ошибке с конца: последняя строка называет тип ошибки, а строкой выше указано, в какой строке программы она случилась.',
      'Three techniques help to find a mistake. The first is the tracer: walk through the program step by step on the data where it goes wrong, and at every step compare the values in the frame with what they should be. The line after which a value first differs from what you expect is the place of the mistake, and the table of repetitions immediately shows lines that run too often or not at all.\n\nThe second technique is printing intermediate values. Insert a line like `print(\'trip =\', trip, \'count =\', count)` at a suspicious place and run the program: the output shows how the values change. It is the same as a trace, except that you choose what to look at, and in this way you can check a program that runs thousands of steps.\n\nThe third technique is splitting in half. If the program is long and it is not clear where the mistake is, check the values right in the middle. If they are already wrong, the mistake is in the first half; if they are right, it is in the second. Each such check halves the search, so even in a program of a hundred lines the mistake is found in seven checks. And read an error message from the end: the last line names the type of the error, and the line above it says on which line of the program it happened.'),
    howto('howto-debug',
      'В поле ввода под редактором уже стоят числа 1 и 5, на которых программа ошибается. Запустите её «По шагам» и следите за значениями `trip` и `count` в кадре. Потом замените числа на 8 и 12: обычный запуск через пять секунд остановит ограничение времени, а запись по шагам оборвётся, и таблица покажет, какие строки повторялись.',
      'The input field under the editor already holds the numbers 1 and 5, on which the program goes wrong. Run it with Step by step and watch the values of `trip` and `count` in the frame. Then change the numbers to 8 and 12: a normal run will be stopped by the time limit after five seconds, and the step-by-step recording will break off, with the table showing which lines repeated.'),
    code('trips', trips, { step: 'practice' }),
    text('after',
      'В программе Янека было две ошибки. Условие `trip < last` не пропускало последний рейс, и это ошибка на единицу. Строка `trip = trip + 1` стояла внутри `if`, поэтому на служебном рейсе счётчик переставал расти, условие цикла оставалось истинным, и цикл становился бесконечным. Обе ошибки видны не по тексту программы, а по её состояниям, и поэтому трассировка стала первым инструментом этого модуля.',
      'Janek’s program had two mistakes. The condition `trip < last` left out the last trip, and that is an off-by-one error. The line `trip = trip + 1` stood inside the `if`, so on a service trip the counter stopped growing, the loop condition stayed true, and the loop became infinite. Both mistakes show up not in the text of the program but in its states, and that is why tracing became the first tool of this module.'),
    quiz('exit', ['csintro.m05.bug-sum', 'csintro.m05.bisect'], bi('Проверьте себя', 'Check yourself')),
  ],
};
