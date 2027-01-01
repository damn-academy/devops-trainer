// Lesson 17.4 «Склад и полки» (csintro.memory-hierarchy): registers, cache,
// main memory and disk on one scale where one instruction lasts a second
// (Norvig's approximate timings for a typical PC; Intel's manual gives the
// same order for a recent core), the scene of the shelf that drops the part
// unused longest, the function that counts hits, and the honest correction
// to module 11, where every memory access cost one step.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { code, mcq, more, options, quiz, text } from '../shared';
import { R } from './refs';
import { COUNT_HITS } from './tasks';

export const L4_QUIZ: QuizItem[] = [
  mcq('csintro.m17.q4-loop', bi('Программа снова и снова проходит по кругу по пяти деталям A, B, C, D, E, а полка вмещает четыре детали и убирает ту, которой дольше всех не пользовались. Сколько деталей найдётся на полке за три круга?', 'A program goes round and round five parts A, B, C, D, E, and the shelf holds four parts and removes the one unused longest. How many parts will be found on the shelf in three rounds?'),
    options(
      [bi('Ни одной', 'None'), bi('Как в модели с кругом из четырёх деталей и полкой на три: каждый раз нужна та деталь, которую полка только что убрала.', 'As in the model with a round of four parts and a shelf of three: each time the part needed is the one the shelf has just removed.')],
      [bi('Восемь, все детали второго и третьего круга, кроме одной', 'Eight, all parts of the second and third rounds but one'), bi('Так было бы, если бы полка убирала любую деталь; здесь она убирает самую давнюю, а она-то и нужна следующей.', 'That would be so if the shelf removed any part; here it removes the oldest, which is exactly the one needed next.')],
      [bi('Десять, все детали второго и третьего круга', 'Ten, all parts of the second and third rounds'), bi('Для этого полке нужно пять мест, а у неё четыре.', 'For that the shelf needs five places, and it has four.')],
    ), { concepts: ['csintro.cache', 'csintro.memory-hierarchy'] }),
  mcq('csintro.m17.q4-scale', bi('Если одна команда процессора длится секунду, обращение к оперативной памяти длится около 100 секунд. Сколько в том же масштабе длится поиск нужного места на жёстком диске, который занимает около 8 миллисекунд?', 'If one processor instruction lasts a second, an access to main memory lasts about 100 seconds. How long, on the same scale, does seeking the right place on a hard disk take, which is about 8 milliseconds?'),
    options(
      [bi('Около трёх месяцев', 'About three months'), bi('8 миллисекунд — это 8 000 000 наносекунд, то есть 8 000 000 секунд в нашем масштабе, примерно 93 дня.', '8 milliseconds is 8,000,000 nanoseconds, that is, 8,000,000 seconds on our scale, about 93 days.')],
      [bi('Около восьми минут', 'About eight minutes'), bi('Восемь минут — это 480 секунд, всего в пять раз дольше оперативной памяти; диск медленнее в десятки тысяч раз.', 'Eight minutes is 480 seconds, only five times longer than main memory; the disk is tens of thousands of times slower.')],
      [bi('Около восьми часов', 'About eight hours'), bi('Восемь часов — 28 800 секунд, а нужно 8 000 000.', 'Eight hours is 28,800 seconds, while 8,000,000 are needed.')],
    ), { concepts: ['csintro.memory-hierarchy'] }),
  mcq('csintro.m17.q4-why', bi('Почему между процессором и оперативной памятью ставят кеш, а не делают всю память такой же быстрой?', 'Why is a cache put between the processor and main memory instead of making all memory equally fast?'),
    options(
      [bi('Быстрая память дорога и мала, а программы часто обращаются к одним и тем же ячейкам', 'Fast memory is expensive and small, and programs often access the same cells'), bi('Поэтому небольшой быстрый запас недавно нужных ячеек выигрывает почти столько же, сколько выиграла бы вся быстрая память.', 'So a small fast stock of recently needed cells wins almost as much as fast memory everywhere would.')],
      [bi('Кеш хранит программы, а оперативная память хранит данные', 'The cache keeps programs, while main memory keeps data'), bi('Кеш хранит копии любых ячеек, к которым недавно обращались, будь то команды или данные.', 'The cache keeps copies of any recently accessed cells, whether instructions or data.')],
      [bi('Кеш нужен, только когда память заполнена', 'A cache is needed only when memory is full'), bi('Кеш ускоряет обращения всегда, а не только при нехватке памяти.', 'The cache speeds up accesses all the time, not only when memory runs short.')],
    ), { concepts: ['csintro.cache'] }),
];

export const L4: Lesson = {
  id: 'csintro.memory-hierarchy',
  block: 'csintro',
  title: bi('Склад и полки', 'The warehouse and the shelves'),
  summary: bi(
    'Процессор выполняет команду быстрее, чем успевает получить число из оперативной памяти. Урок показывает, как память выстроена ступенями от регистров до диска и сколько стоит каждая ступень, если растянуть одну команду до секунды. Вы посмотрите, когда полка у стола экономит время, а когда бесполезна, и запишете её правило функцией на Python.',
    'The processor executes an instruction faster than it can get a number from main memory. The lesson shows how memory is arranged in steps from registers to disk and what each step costs if one instruction is stretched to a second. You will see when the shelf by the desk saves time and when it is useless, and write its rule as a Python function.'),
  introduces: ['csintro.memory-hierarchy', 'csintro.cache'],
  uses: ['csintro.register', 'csintro.cpu', 'csintro.memory-address', 'csintro.instruction', 'csintro.array', 'csintro.step-count', 'csintro.list', 'csintro.function', 'csintro.for-loop'],
  tier: 'core',
  minutes: 30,
  sources: { ru: [R.norvig, R.intelOpt], en: [R.norvig, R.intelOpt] },
  sections: [
    text('hook',
      'В прошлых уроках обращение к памяти выглядело мгновенным: команда `LOAD` брала число из ячейки за один шаг. На настоящем компьютере это не так. Процессор успевает выполнить множество команд, пока число идёт к нему из оперативной памяти, и, если бы он каждый раз ждал, большую часть времени он бы простаивал.',
      'In the previous lessons an access to memory looked instant: the instruction `LOAD` took a number from a cell in one step. On a real computer this is not so. The processor manages to execute many instructions while a number travels to it from main memory, and if it waited every time, it would stand idle most of the time.',
      'hook'),
    text('scale',
      'Растянем время так, чтобы одна команда процессора длилась секунду. Питер Норвиг приводит примерные времена для типичного персонального компьютера: команда выполняется за 1 наносекунду, обращение к кешу первого уровня занимает 0,5 наносекунды, к кешу второго уровня — 7 наносекунд, к оперативной памяти — 100 наносекунд, а поиск места на жёстком диске — 8 миллисекунд. В нашем масштабе регистр отвечает сразу, кеш второго уровня отвечает за 7 секунд, оперативная память отвечает за 100 секунд, то есть больше чем за полторы минуты, а диск отвечает примерно через 93 дня. Таблица Норвига приблизительная, но у современных процессоров порядок тот же: по руководству Intel, у ядер Ice Lake кеш первого уровня отвечает за 5 тактов, а второго — за 13.\n\nПоэтому память устроена ступенями, и это называют **иерархией памяти**. Чем ближе ступень к процессору, тем она быстрее, меньше и дороже в расчёте на байт: регистров единицы, кеш измеряется килобайтами и мегабайтами, оперативная память — гигабайтами, диск — терабайтами. **Кеш** — быстрая память рядом с процессором, которая хранит копии недавно прочитанных ячеек оперативной памяти. Если нужное число нашлось в кеше, процессор получает его быстро; если нет, число идёт из оперативной памяти и заодно остаётся в кеше на случай, если понадобится снова.',
      'Let us stretch time so that one processor instruction lasts a second. Peter Norvig gives approximate times for a typical personal computer: an instruction executes in 1 nanosecond, an access to the first-level cache takes 0.5 nanoseconds, to the second-level cache 7 nanoseconds, to main memory 100 nanoseconds, and a seek on a hard disk 8 milliseconds. On our scale a register answers at once, the second-level cache answers in 7 seconds, main memory answers in 100 seconds, more than a minute and a half, and the disk answers in about 93 days. Norvig’s table is approximate, but recent processors have the same order of magnitude: according to Intel’s manual, the first-level cache of Ice Lake cores answers in 5 clock cycles and the second-level cache in 13.\n\nThat is why memory is arranged in steps, and this is called the **memory hierarchy**. The closer a step is to the processor, the faster, smaller and more expensive per byte it is: there are a handful of registers, the cache is measured in kilobytes and megabytes, main memory in gigabytes and the disk in terabytes. A **cache** is fast memory next to the processor that keeps copies of recently read cells of main memory. If the number needed is found in the cache, the processor gets it quickly; if not, the number comes from main memory and also stays in the cache in case it is needed again.',
      'explain'),
    text('shelf-intro',
      'В модели ниже то же самое показано на складе. Рабочий за столом — процессор, полка у стола — кеш, склад в соседнем здании — оперативная память. Модель уже собирает первый заказ: нажимайте «Шаг вперёд» и смотрите, когда деталь находится на полке, а когда за ней приходится идти. Потом поменяйте размер полки и порядок деталей.',
      'The model below shows the same thing as a warehouse. The worker at the desk is the processor, the shelf by the desk is the cache, and the warehouse in the next building is main memory. The model is already assembling the first order: press Step forward and see when a part is on the shelf and when it has to be fetched. Then change the size of the shelf and the order of the parts.',
      'look'),
    { id: 'shelf', kind: 'explainer', step: 'look', explainer: 'csintro.shelf' },
    text('shelf-meaning',
      'Полка помогает, когда одни и те же детали нужны снова и снова, и бесполезна, когда каждая деталь нужна один раз или круг деталей длиннее полки. Программы обычно ведут себя как первый заказ: цикл много раз обращается к одним и тем же переменным и к соседним элементам списка. Поэтому даже небольшой кеш находит нужное число в большинстве обращений.',
      'A shelf helps when the same parts are needed again and again and is useless when each part is needed once or the round of parts is longer than the shelf. Programs usually behave like the first order: a loop accesses the same variables and neighbouring list elements many times. That is why even a small cache finds the number needed in most accesses.',
      'explain'),
    text('task-intro',
      'Запишите правило полки функцией. Она получает порядок деталей и размер полки и считает, сколько деталей нашлось на месте. Проверка сравнит ваш ответ с моделью на заказах из урока и на сотне случайных заказов.',
      'Write the rule of the shelf as a function. It gets the order of the parts and the size of the shelf and counts how many parts were in place. The check compares your answer with the model on the orders of the lesson and on a hundred random orders.',
      'practice'),
    code('hits', COUNT_HITS, { step: 'practice' }),
    text('module11',
      'В модуле 11 мы считали, что прочитать любой элемент массива стоит один шаг, а в модуле 9 сравнивали алгоритмы по числу шагов. Это честное упрощение: порядок роста от кеша не зависит. Но на настоящей машине шаг к кешу и шаг к оперативной памяти различаются в десятки раз, поэтому из двух алгоритмов с одинаковым порядком роста быстрее часто оказывается тот, что обращается к памяти по соседним адресам. Подробно это разбирает курс архитектуры компьютера, а в следующем модуле мы поднимемся на ступень выше и посмотрим на программу, которая делит процессор и память между всеми запущенными программами.',
      'In module 11 we assumed that reading any element of an array costs one step, and in module 9 we compared algorithms by the number of steps. This is an honest simplification: the growth rate does not depend on the cache. But on a real machine a step to the cache and a step to main memory differ by tens of times, so of two algorithms with the same growth rate the faster one is often the one that accesses memory at neighbouring addresses. The course on computer architecture covers this in detail, and in the next module we go one level up and look at the program that shares the processor and memory among all running programs.',
      'explain'),
    ...more(
      text('levels-more',
        'Кешей обычно несколько уровней. Кеш первого уровня самый маленький и быстрый, кеш второго уровня больше и медленнее, а кеш третьего уровня, по руководству Intel для серверных процессоров Skylake, отвечает за 50–70 тактов. У ядер Ice Lake кеш первого уровня вмещает 48 килобайт, а второго — 512 килобайт. Какую ячейку убрать из заполненного кеша, решает правило вытеснения; правило «убрать то, чем дольше всех не пользовались» из модели — один из возможных вариантов.',
        'There are usually several levels of cache. The first-level cache is the smallest and fastest, the second-level cache is larger and slower, and the third-level cache, according to Intel’s manual for Skylake server processors, answers in 50–70 clock cycles. In Ice Lake cores the first-level cache holds 48 kilobytes and the second-level cache 512 kilobytes. Which cell to remove from a full cache is decided by a replacement rule; the rule “remove what has gone unused longest” from the model is one of the possible ones.',
        'explain', bi('Уровни кеша', 'Cache levels'))),
    quiz('exit', L4_QUIZ.map((q) => q.id)),
  ],
};
