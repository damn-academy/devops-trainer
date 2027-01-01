// Lesson 9.4 «Замер и его ловушки» (csintro.benchmark): timing with
// time.perf_counter() and why browser time is noisy, so the course counts
// operations and shows time as an addition; the hidden cost of `in` on a
// list; the quadratic reconciliation and its linear version with a
// dictionary.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, quiz, text } from '../shared';
import { R } from './refs';
import { MISSING, TIMING } from './tasks';
import { uses } from './uses';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m09.q4-noise', bi('Вы дважды подряд запустили одну и ту же программу, и секундомер показал 31 мс и 18 мс. Что из этого следует?', 'You ran the same program twice in a row, and the stopwatch showed 31 ms and 18 ms. What follows from this?'),
    options(
      [bi('Время одного запуска шумное, поэтому сравнивать алгоритмы надёжнее по числу операций или по нескольким замерам на разных n', 'The time of a single run is noisy, so comparing algorithms is more reliable by operation count or by several measurements at different n'), bi('Да: на время влияют прогрев, сборка мусора и другие программы на машине, а число операций от них не зависит.', 'Yes: the time is affected by warm-up, garbage collection and other programs on the machine, while the operation count does not depend on them.')],
      [bi('Программа работает неправильно', 'The program works incorrectly'), bi('Результат программы от этого не меняется. Меняется только то, сколько времени машина потратила на те же действия.', 'The program’s result does not change. Only the time the machine spent on the same actions changes.')],
      [bi('Второй алгоритм вдвое лучше первого', 'The second algorithm is twice as good as the first'), bi('Алгоритм один и тот же, а разницу во времени вызвали условия запуска.', 'It is the same algorithm; the difference is in the conditions of the run.')],
    ), { concepts: ['csintro.benchmark'] }),
  mcq('csintro.m09.q4-in', bi('В списке `shelf` n кодов, в словаре `seen` те же n кодов как ключи. Сколько элементов в худшем случае просматривает проверка `code in shelf` и сколько — `code in seen`?', 'The list `shelf` holds n codes, and the dictionary `seen` holds the same n codes as keys. In the worst case, how many elements does the check `code in shelf` look at, and how many does `code in seen`?'),
    options(
      [bi('`in` по списку — все n, `in` по словарю — несколько, сколько бы ключей ни было', '`in` on the list looks at all n, `in` on the dictionary at a few, however many keys there are'), bi('Список просматривает элементы по очереди, как линейный поиск, а словарь находит ключ, не перебирая остальные. Как он это делает, разбирает модуль 11.', 'The list looks at the elements one by one, like linear search, while the dictionary finds a key without going through the others. How it does this is the subject of module 11.')],
      [bi('Оба по одному элементу', 'Both look at one element'), bi('Одна строка кода не всегда означает один шаг: проверка `in` по списку выполняет внутри себя цикл.', 'One line of code is not one step: `in` on a list runs a loop inside itself.')],
      [bi('Оба по n элементов', 'Both look at n elements'), bi('Словарь устроен так, чтобы не просматривать ключи подряд, поэтому проверка по нему не растёт вместе с n.', 'A dictionary is built so as not to look through its keys one by one, so a check on it does not grow with n.')],
    ), { concepts: ['csintro.step-count', 'csintro.linear-search'] }),
  mcq('csintro.m09.q4-predict-time', bi('Сверка с порядком роста n² работает 12 секунд на 1000 товаров. Сколько примерно она будет работать на 100 000 товаров?', 'A reconciliation with growth rate n² runs for 12 seconds on 1000 items. About how long will it run on 100,000 items?'),
    options(
      [bi('Больше суток: около 33 часов', 'More than a day: about 33 hours'), bi('n выросло в 100 раз, n² — в 10 000 раз, и 12 с · 10 000 = 120 000 с, а это около 33 часов.', 'n grew 100 times, n² grew 10,000 times, and 12 s · 10,000 = 120,000 s, which is about 33 hours.')],
      [bi('20 минут', '20 minutes'), bi('Так растёт линейная сверка: 12 с · 100 = 1200 с. Время квадратичной сверки растёт как квадрат роста n.', 'This is how a linear reconciliation grows: 12 s · 100 = 1200 s. A quadratic one grows as the square of the growth of n.')],
      [bi('24 секунды', '24 seconds'), bi('Удвоение времени соответствовало бы удвоению n при линейном росте, а n выросло в сто раз.', 'Doubling the time would match doubling n with linear growth, but n grew a hundred times.')],
    ), { concepts: ['csintro.growth-rate', 'csintro.benchmark'] }),
];

export const L4: Lesson = {
  id: 'csintro.benchmark',
  block: 'csintro',
  title: bi('Замер и его ловушки', 'Measuring and its traps'),
  summary: bi(
    'Секундомер в браузере шумит: прогрев, сборка мусора и другие программы меняют время от запуска к запуску. Урок показывает, как замерять время и почему курс считает операции, находит скрытый цикл в `in` по списку и переписывает квадратичную сверку в линейную через словарь.',
    'A stopwatch in the browser is noisy: warm-up, garbage collection and other programs change the time from run to run. The lesson shows how to time code and why the course counts operations, finds the hidden loop in `in` on a list and rewrites a quadratic reconciliation into a linear one with a dictionary.'),
  introduces: ['csintro.benchmark'],
  uses: uses('step-count', 'input-size', 'worst-case', 'growth-rate', 'big-o', 'linear-search', 'for-loop', 'function', 'list', 'dictionary', 'set'),
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.pyPerfCounter, R.pyTimeit, R.pySeqOps, R.pyDict], en: [R.pyPerfCounter, R.pyTimeit, R.pySeqOps, R.pyDict] },
  sections: [
    text('hook',
      'До сих пор вы считали шаги, а не секунды. Но заказчику нужны секунды: он хочет знать, успеет ли сверка до утра. Время можно измерить и прямо, секундомером внутри программы. Такой запуск программы на входах разного размера с подсчётом времени или операций называют **замером**. В этом уроке вы сделаете замер секундомером и увидите, почему ему нельзя верить на слово.',
      'So far you have counted steps, not seconds. But the customer needs seconds: they want to know whether the reconciliation will finish by morning. Time can also be measured directly, with a stopwatch inside the program. Such a run of a program on inputs of different sizes, counting time or operations, is called a **benchmark**. In this lesson you make a benchmark with a stopwatch and see why it cannot be taken at its word.',
      'hook'),
    text('timing-intro',
      'Функция `time.perf_counter()` возвращает показание секундомера в секундах. Само показание ничего не значит, смысл имеет только разница двух показаний: время между ними. Программа ниже сверяет учётную книгу с полкой двумя способами. Медленный способ для каждого кода книги проверяет `code not in shelf`, а быстрый сначала кладёт коды полки в словарь и проверяет книгу по словарю. Запустите программу два-три раза подряд.',
      'The function `time.perf_counter()` returns a stopwatch reading in seconds. The reading itself means nothing; only the difference of two readings makes sense: the time between them. The program below reconciles the ledger with the shelf in two ways. The slow way checks `code not in shelf` for each code of the ledger, and the fast way first puts the codes of the shelf into a dictionary and checks the ledger against the dictionary. Run the program two or three times in a row.',
      'try'),
    code('timing', TIMING),
    text(
      'noise',
      'Время медленной сверки при удвоении n растёт примерно вчетверо, а быстрой — примерно вдвое, хотя в строке медленной сверки всего один цикл. Причина в том, что `code not in shelf` — это тоже цикл: проверка просматривает элементы списка по очереди, пока не найдёт код или не дойдёт до конца, то есть делает линейный поиск. Цикл внутри цикла даёт n · n операций. Словарь находит ключ, не перебирая все ключи подряд, поэтому проверка по нему не растёт вместе с n; как он это делает, вы узнаете в модуле 11.',
      'The time of the slow reconciliation grows about four times when n doubles, and the fast one about twice, although the line of the slow reconciliation has just one loop. The reason is that `code not in shelf` is a loop too: the check looks at the list elements one by one until it finds the code or reaches the end, that is, it does a linear search. A loop inside a loop gives n · n operations. A dictionary finds a key without going through all the keys one by one, so a check on it does not grow with n; how it does this you will learn in module 11.', 'explain',
    ),
    ...more(
      text(
        'noise-more',
        'Заметьте и другое: числа меняются от запуска к запуску, а первый запуск часто медленнее следующих. На время влияет многое, что не относится к алгоритму. Интерпретатор при первом запуске загружает и готовит код. Сборщик мусора время от времени останавливает программу, чтобы освободить память. Браузер и другие программы делят с вашей программой время машины. На другой машине все числа будут другими. Поэтому курс считает операции, которые от этого не зависят, а время показывает как дополнение. Если время всё-таки нужно, его замеряют несколько раз и на нескольких размерах входа и смотрят, как оно растёт, а не на одно число.',
        'Notice something else as well: the numbers change from run to run, and the first run is often slower than the next ones. Many things that have nothing to do with the algorithm affect the time. On the first run the interpreter loads and prepares the code. The garbage collector stops the program now and then to free memory. The browser and other programs share the machine’s time with your program. On another machine all the numbers will be different. That is why the course counts operations, which do not depend on any of this, and shows time as an addition. If time is needed after all, it is measured several times and at several input sizes, and you look at how it grows rather than at one number.',
      ),
    ),
    ...more(
      text('timeit',
        'Для коротких фрагментов в стандартной библиотеке есть модуль `timeit`. Его документация говорит, что он обходит ряд обычных ловушек замера времени: например, на время замера он по умолчанию отключает сборку мусора, чтобы отдельные замеры было легче сравнивать. Там же дан совет: из нескольких повторов смотреть на наименьшее время. Оно показывает, как быстро машина может выполнить фрагмент, а большие значения обычно вызваны не самим Python, а другими процессами, которые мешают замеру.',
        'For short snippets the standard library has the module `timeit`. Its documentation says it avoids a number of common traps of timing: for example, during the timing it turns off garbage collection by default, so that separate timings are easier to compare. It also gives advice: of several repeats, look at the smallest time. It shows how fast the machine can run the snippet, while larger values are usually caused not by Python itself but by other processes interfering with the timing.'),
    ),
    text('task-intro',
      'Теперь сделайте быструю версию сами. Проверка в этом задании считает не секунды, а операции: каждое повторение цикла, каждый вызов функции и каждый элемент, который просмотрела проверка `in` по списку. Так скрытый цикл внутри `in` тоже попадёт в счёт.',
      'Now make the fast version yourself. The check in this task counts not seconds but operations: every repetition of a loop, every call of a function and every element that an `in` check on a list looked at. This way the hidden loop inside `in` also gets counted.',
      'practice'),
    code('missing', MISSING, { step: 'practice' }),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
