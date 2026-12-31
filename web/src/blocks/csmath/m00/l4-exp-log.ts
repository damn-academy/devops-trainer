// Lessons 0.4а «Экспонента и логарифм» (csmath.exp-log) and 0.4б «Число e и
// натуральный логарифм» (csmath.e-ln). 0.4а: the working problem of the
// module, the race of doubling and adding, the logarithm as the inverse of
// raising to a power, the slide rule, and the history portion of the module
// (Napier, Bürgi, Briggs, Gunter, Oughtred; sources in log-w1-a.md). 0.4б:
// compound interest approaching 2.718…, the number e, ln, and the marked
// preview ln(1 + x) ≈ x for small x on the function machine.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { history, math, mcq, model, only, options, quiz, task, text } from '../shared';
import { check, M0 } from './kit';

export const EXP_LOG: Lesson = {
  id: 'csmath.exp-log',
  block: 'csmath',
  title: bi('Экспонента и логарифм', 'Exponential and logarithm'),
  summary: bi(
    'Рост, при котором величина каждый месяц умножается на одно и то же число, обгоняет любой рост прибавлением. Логарифм отвечает на обратный вопрос: сколько раз нужно умножить, чтобы получить данное число. Урок заканчивается рабочей задачей модуля, решённой одной строкой.',
    'Growth in which a quantity is multiplied by the same number every month overtakes any growth by adding. The logarithm answers the reverse question: how many times you must multiply to get a given number. The lesson ends with the working problem of the module solved in one line.',
  ),
  introduces: ['csmath.exponent-growth', 'csmath.logarithm'],
  uses: ['csmath.power', 'csmath.root', 'csmath.function', 'csmath.graph-of-function', 'csmath.linear-function'],
  tier: 'core',
  minutes: 40,
  math: true,
  sources: both(M0.napier, M0.burgi, M0.oughtred, S.pythonMath),
  sections: [
    text(
      'hook',
      'Вернёмся к рабочей задаче модуля. Фотографий каждый месяц становится на 8\u00a0% больше, сейчас занято 1,2\u00a0ТБ из 10\u00a0ТБ. Через месяц будет 1,2·1,08 ≈ 1,30\u00a0ТБ, через два 1,2·1,08² ≈ 1,40\u00a0ТБ, и так дальше: каждый месяц объём умножается на 1,08. Можно перебирать месяцы, пока объём не превысит 10\u00a0ТБ, но сначала посмотрим, чем такой рост отличается от привычного.\n\nВ модели ниже две полосы клеток. К первой каждый день прибавляют одну клетку, вторую каждый день умножают на 2. Подвигайте ручку «Сколько дней прошло» до 10, потом до 30, и сравните полосы. Затем включите переключатель «Логарифмическая шкала по вертикали».',
      'Back to the working problem of the module. Every month there are 8\u00a0% more photos, and 1.2\u00a0TB of 10\u00a0TB is used now. In a month it will be 1.2·1.08 ≈ 1.30\u00a0TB, in two 1.2·1.08² ≈ 1.40\u00a0TB, and so on: every month the volume is multiplied by 1.08. You could go through the months until it passes 10, but first let us see how such growth differs from the usual kind.\n\nIn the model below there are two strips of cells. The first gets one cell a day, the second is multiplied by 2 every day. Move the knob How many days have passed to 10, then to 30, and compare the strips. Then turn on the switch Logarithmic vertical scale.',
      'hook',
    ),
    model(
      'doubling',
      'csmath.m00.doubling',
      bi(
        'Ручка «Сколько дней прошло» двигает время, ручка «Во сколько раз растёт вторая полоса за день» меняет множитель, а переключатель «Логарифмическая шкала по вертикали» меняет масштаб вертикальной оси. Подпись под графиком говорит, сколько клеток в каждой полосе сейчас. Перед тем как шкала переключится, модель спросит, как лягут точки.',
        'The knob How many days have passed moves time, the knob How many times the second strip grows in a day changes the factor, and the switch Logarithmic vertical scale changes the axis. The caption under the plot says how many cells each strip has now. Before the scale switches, the model asks how the points will lie.',
      ),
    ),
    text(
      'exponent',
      'К тридцатому дню прибавление дало 31 клетку, а удвоение дало больше миллиарда клеток. Рост, при котором за равные промежутки величина умножается на одно и то же число, называется [[csmath.exponent-growth|экспоненциальным ростом]], а функция $f(x) = a^x$ с основанием a > 0 — показательной функцией, или экспонентой. При a > 1 она обгоняет любую линейную функцию, сколько бы та ни прибавляла за шаг: даже полоса с множителем 1,08 обгоняет прибавление по клетке на 52-й день, хотя на модели с её 40 днями этого ещё не видно.\n\nНа логарифмической шкале точки удвоения легли на прямую. На такой шкале равные шаги вверх означают не прибавление, а умножение на 10, а удвоение каждый день и есть умножение на одно и то же число. Высота точки на этой шкале — это ответ на вопрос «в какую степень надо возвести 10, чтобы получить число клеток». У такого показателя есть своё название, и о нём рассказывает следующий раздел.',
      'By day thirty adding gave 31 cells and doubling more than a billion. Growth in which a quantity is multiplied by the same number over equal intervals is called [[csmath.exponent-growth|exponential growth]], and the function $f(x) = a^x$ with base a > 0 is called the exponential function. For a > 1 it overtakes any linear function, however much that function adds per step: even the strip with the factor 1.08 overtakes adding a cell a day on day 52, although the model with its 40 days does not show it yet.\n\nOn the logarithmic scale the doubling points lay on a line. On such a scale equal steps up mean not adding but multiplying by 10, and doubling every day is multiplying by the same number. The height of a point on this scale answers the question “to what power must 10 be raised to get the number of cells”. Such an exponent has a name of its own, and the next section is about it.',
    ),
    task({
      id: 'overtake',
      title: bi('Кто впереди', 'Who is ahead'),
      prompt: bi('Полоса A каждый день получает 100 клеток, начиная со 100. Полоса B каждый день удваивается, начиная с 1. На какой день B впервые станет больше A? В день 0 у A 100 клеток, а у B одна клетка.', 'Strip A gets 100 cells a day, starting from 100. Strip B doubles every day, starting from 1. On which day does B first become larger than A? On day 0 A has 100 cells and B has one.'),
      spec: {
        type: 'number',
        value: '11',
        exact: true,
        mistakes: [{ id: 'ten', answer: '10', why: bi('На десятый день у B 2¹⁰ = 1024 клетки, а у A 100 + 10·100 = 1100: B ещё позади.', 'On day ten B has 2¹⁰ = 1024 cells and A has 100 + 10·100 = 1100: B is still behind.') }, { id: 'seven', answer: '7', why: bi('На седьмой день у B 2⁷ = 128 клеток, а у A уже 100 + 7·100 = 800.', 'On day seven B has 2⁷ = 128 cells, while A already has 100 + 7·100 = 800.') }],
        hints: [bi('Сравните 2ⁿ и 100 + 100n для n = 9, 10, 11.', 'Compare 2ⁿ with 100 + 100n for n = 9, 10, 11.')],
      },
    }),
    text(
      'log',
      '[[csmath.logarithm|Логарифм]] числа x по основанию b, $\\log_b x$, — это показатель, в который нужно возвести b, чтобы получить x. Эта запись читается так: «логарифм икс по основанию бэ». Например, $\\log_2 8 = 3$, потому что 2³ = 8, а $\\log_{10} 0{,}01 = -2$, потому что 10⁻² = 1/100. Логарифм отменяет возведение в степень, как вычитание отменяет сложение: $\\log_b (b^x) = x$ и $b^{\\log_b x} = x$. Определён он только для x > 0, потому что положительное основание в любой степени даёт положительное число.\n\nИз правил степеней получаются правила логарифмов. Раз при умножении степеней показатели складываются, логарифм произведения равен сумме логарифмов: $\\log_b (xy) = \\log_b x + \\log_b y$. Раз при возведении в степень показатели умножаются, $\\log_b (x^n) = n \\log_b x$. На этих двух правилах держится логарифмическая линейка, с которой инженеры считали больше трёхсот лет.',
      'The [[csmath.logarithm|logarithm]] of a number x to base b, $\\log_b x$, is the exponent to which b must be raised to get x. It is read “log of x to base b”. For example, $\\log_2 8 = 3$ because 2³ = 8, and $\\log_{10} 0.01 = -2$ because 10⁻² = 1/100. The logarithm undoes raising to a power, as subtraction undoes addition: $\\log_b (b^x) = x$ and $b^{\\log_b x} = x$. It is defined only for x > 0, because a positive base raised to any power gives a positive number.\n\nThe rules of logarithms come from the power rules. Since exponents add when powers are multiplied, the logarithm of a product is the sum of the logarithms: $\\log_b (xy) = \\log_b x + \\log_b y$. Since exponents multiply when a power is raised to a power, $\\log_b (x^n) = n \\log_b x$. These two rules are what the slide rule rests on, the tool engineers computed with for more than three hundred years.',
    ),
    model(
      'slide-rule',
      'csmath.m00.slide-rule',
      bi(
        'Выберите множители ручками «Первый множитель a» и «Второй множитель b» и нажимайте «Шаг вперёд»: сначала сдвинется верхняя шкала, потом встанет визир. В разделе «Сломайте линейку» есть поломка «Равномерная шкала»: включите её и повторите то же умножение.',
        'Choose the factors with the knobs First factor a and Second factor b and press Step forward: first the upper scale slides, then the cursor is set. Under Break the slide rule there is the break Even scale: turn it on and repeat the same multiplication.',
      ),
    ),
    text(
      'worked',
      'Теперь решим рабочую задачу модуля. Нужно найти n, при котором 1,2·1,08ⁿ = 10, то есть 1,08ⁿ = 10/1,2 ≈ 8,333. Возьмём логарифм по основанию 10 от обеих частей; по второму правилу логарифм степени — это показатель, умноженный на логарифм основания: n·log 1,08 = log 8,333. Отсюда n = log 8,333 / log 1,08 ≈ 0,9208 / 0,03342 ≈ 27,6. Хранилище заполнится в течение 28-го месяца. Ту же формулу можно записать для любого основания: $\\log_b x = \\log_{10} x / \\log_{10} b$, и калькулятор считает так любой логарифм.',
      'Now let us solve the working problem of the module. We need n with 1.2·1.08ⁿ = 10, that is 1.08ⁿ = 10/1.2 ≈ 8.333. Take the base-10 logarithm of both sides; by the second rule the logarithm of a power is the exponent times the logarithm of the base: n·log 1.08 = log 8.333. Hence n = log 8.333 / log 1.08 ≈ 0.9208 / 0.03342 ≈ 27.6. The storage fills up during month 28. The same formula works for any base: $\\log_b x = \\log_{10} x / \\log_{10} b$, and this is how a calculator computes any logarithm.',
    ),
    check('why-log', [
      mcq(
        'csmath.exp-log.why-bring-down',
        bi('В решении из n·log 1,08 = log 8,333 показатель n «спустился» вниз. Какое правило это разрешило?', 'In the solution the exponent n “came down” in n·log 1.08 = log 8.333. Which rule allowed it?'),
        options(
          [bi('Логарифм степени', 'The logarithm of a power'), bi('Логарифм степени равен показателю, умноженному на логарифм основания.', 'The logarithm of a power equals the exponent times the logarithm of the base.')],
          [bi('Логарифм произведения равен сумме логарифмов', 'The logarithm of a product is the sum of the logarithms'), bi('Это правило относится к произведению двух чисел, а здесь одно число 1,08 в степени n.', 'That rule is about a product of two different numbers, while here there is one number 1.08 to the power n.')],
          [bi('Логарифм можно сократить с обеих сторон', 'The logarithm can be cancelled on both sides'), bi('Логарифм не множитель, и сокращать его нельзя: log 8,333 ≠ 8,333·log.', 'The logarithm is not a factor and cannot be cancelled: log 8.333 is not 8.333·log.')],
        ),
        { concepts: ['csmath.logarithm'] },
      ),
    ]),
    task({
      id: 'log2',
      title: bi('Логарифм по основанию 2', 'A base-2 logarithm'),
      prompt: bi('Вычислите $\\log_2 64$.', 'Compute $\\log_2 64$.'),
      spec: { type: 'number', value: '6', exact: true, mistakes: [{ id: 'half', answer: '32', why: bi('Логарифм — показатель, а не частное: 2⁶ = 64, поэтому ответ 6.', 'The logarithm is an exponent, not a quotient: 2⁶ = 64, so the answer is 6.') }] },
    }),
    task({
      id: 'log10',
      title: bi('Логарифм дроби', 'The logarithm of a fraction'),
      prompt: bi('Вычислите $\\log_{10} 0{,}001$.', 'Compute $\\log_{10} 0.001$.'),
      spec: { type: 'number', value: '-3', exact: true, mistakes: [{ id: 'positive', answer: '3', why: bi('0,001 = 10⁻³: чтобы получить число меньше 1, показатель должен быть отрицательным.', '0.001 = 10⁻³: to get a number below 1, the exponent must be negative.') }] },
    }),
    task({
      id: 'solve-exp',
      title: bi('Показательное уравнение', 'An exponential equation'),
      prompt: bi('Решите уравнение $3^x = 50$. Ответ дайте с точностью до сотых.', 'Solve $3^x = 50$. Give the answer to two decimal places.'),
      spec: {
        type: 'number',
        value: 'log(50)/log(3)',
        tol: { abs: 0.01 },
        mistakes: [{ id: 'divide', answer: '50/3', why: bi('Показатель нельзя найти делением: число 3^(50/3) огромно. Возьмите логарифм: x = log 50 / log 3.', 'An exponent is not found by division: 3^(50/3) is huge. Take the logarithm: x = log 50 / log 3.') }],
        hints: [bi('Возьмите логарифм по основанию 10 от обеих частей и вынесите показатель вперёд как множитель.', 'Take the base-10 logarithm of both sides and bring the exponent down.')],
      },
    }),
    ...history(
      'history',
      bi('Откуда взялись логарифмы', 'Where logarithms came from'),
      bi(
        'Логарифмы придумали ради умножения больших чисел: Джон Непер опубликовал свои таблицы в 1614 году, Йост Бюрги нашёл их независимо, а Эдмунд Гантер и Уильям Отред превратили их в линейку.',
        'Logarithms were invented to multiply large numbers: John Napier published his tables in 1614, Jost Bürgi found them independently, and Edmund Gunter and William Oughtred turned them into a rule.',
      ),
      bi(
        'В конце XVI века астрономы и мореплаватели тратили недели на умножение многозначных чисел. Шотландский землевладелец Джон Непер двадцать лет искал способ заменить умножение сложением и в 1614 году опубликовал книгу *Mirifici logarithmorum canonis descriptio* («Описание удивительной таблицы логарифмов»). Цель он называл сам: облегчить умножения, деления и извлечение корней из больших чисел. Швейцарский часовщик Йост Бюрги пришёл к той же идее независимо, по мнению большинства историков около 1588 года, но напечатал свои таблицы только в 1620 году, когда его уговорил Кеплер.\n\nЛондонский профессор Генри Бриггс прочитал книгу Непера, в 1615 году приехал к нему в Эдинбург, и они договорились о логарифмах по основанию 10, у которых log 1 = 0; таблицы по этому основанию составил Бриггс. В 1620 году Эдмунд Гантер нанёс логарифмическую шкалу на линейку длиной два фута: длины на ней складывали циркулем. Уильям Отред около 1630 года догадался приложить друг к другу две такие шкалы и обойтись без циркуля, а в 1632 году описание его круговой линейки вышло в книге *Circles of Proportion*. Эту идею и показывает модель выше.',
        'At the end of the sixteenth century astronomers and navigators spent weeks multiplying many-digit numbers. The Scottish landowner John Napier searched for twenty years for a way to replace multiplication by addition, and in 1614 he published the book *Mirifici logarithmorum canonis descriptio* (“A description of the wonderful table of logarithms”). He named the aim himself: to ease the multiplications, divisions and root extractions of large numbers. The Swiss clockmaker Jost Bürgi reached the same idea independently, most historians believe around 1588, but printed his tables only in 1620, when Kepler persuaded him.\n\nThe London professor Henry Briggs read Napier’s book, visited him in Edinburgh in 1615, and they agreed on logarithms to base 10 with log 1 = 0; Briggs computed the tables for this base. In 1620 Edmund Gunter put a logarithmic scale on a two-foot rule: lengths on it were added with compasses. Around 1630 William Oughtred thought of placing two such scales against each other and doing without compasses, and in 1632 the description of his circular slide rule appeared in the book *Circles of Proportion*. The model above shows this idea.',
      ),
    ),
    ...only(
      ['experienced'],
      text(
        'experienced',
        'Если логарифмы для вас привычны, проверьте одну тонкость: на графике с логарифмической шкалой экспонента $a^x$ — прямая с наклоном $\\log_{10} a$, а степенная функция $x^k$ становится прямой только на графике, где обе оси логарифмические. По этому признаку на практике отличают экспоненциальный рост данных от степенного.',
        'If logarithms are familiar to you, check one subtlety: on a plot with a logarithmic vertical scale the exponential $a^x$ is a line with slope $\\log_{10} a$, while the power function $x^k$ becomes a line only on a plot where both axes are logarithmic. In practice this is how exponential growth of data is told from power-law growth.',
      ),
    ),
    quiz('exit', [
      math(
        'csmath.exp-log.exit-months',
        bi('Объём данных растёт на 10\u00a0% в месяц и сейчас равен 2\u00a0ТБ. Через сколько полных месяцев он впервые превысит 8\u00a0ТБ?', 'A data volume grows by 10\u00a0% a month and is 2\u00a0TB now. After how many whole months does it first exceed 8\u00a0TB?'),
        { type: 'number', value: '15', exact: true, mistakes: [{ id: 'linear', answer: '30', why: bi('30 месяцев вышло бы, если бы каждый месяц прибавлялось по 10\u00a0% от начальных 2\u00a0ТБ. Но объём растёт умножением, поэтому нужно решить 1,1ⁿ > 4, откуда n > log 4 / log 1,1 ≈ 14,5.', '30 months would come out if each month added 10\u00a0% of the initial 2\u00a0TB. Growth is by multiplying: 1.1ⁿ > 4, n > log 4 / log 1.1 ≈ 14.5.') }] },
        { concepts: ['csmath.logarithm', 'csmath.exponent-growth'] },
      ),
      mcq(
        'csmath.exp-log.exit-next',
        bi('Следующий урок спросит: что будет с вкладом под 100\u00a0% годовых, если проценты начислять не раз в год, а каждый день? Как вы думаете?', 'The next lesson asks: what happens to a deposit at 100\u00a0% a year if interest is added not once a year but every day? What do you think?'),
        options(
          [bi('Сумма вырастет, но не больше чем примерно в 2,72 раза', 'The sum will grow, but by no more than about 2.72 times'), bi('Верно: за год вклад вырастет в (1 + 1/365)³⁶⁵ ≈ 2,71 раза, и сколько ни дроби начисления, рост останется меньше примерно 2,72 раза. Следующий урок разбирает, откуда берётся это число.', 'Right: in a year the deposit grows (1 + 1/365) to the 365th power, about 2.71 times, and however finely the additions are split, the growth stays below about 2.72 times. The next lesson shows where this number comes from.')],
          [bi('Сумма станет бесконечной', 'The sum will become infinite'), bi('Каждое начисление крошечное, и за год вклад вырастет в (1 + 1/365)³⁶⁵ ≈ 2,71 раза.', 'Each addition is tiny: (1 + 1/365) to the 365th power, which is about 2.71.')],
          [bi('Сумма удвоится, как и при начислении раз в год', 'The sum doubles, as with a yearly addition'), bi('Частые начисления дают проценты на проценты, поэтому сумма вырастет больше чем вдвое.', 'Frequent additions give interest on interest, so it comes out above two.')],
        ),
      ),
    ]),
  ],
};

export const E_LN: Lesson = {
  id: 'csmath.e-ln',
  block: 'csmath',
  title: bi('Число e и натуральный логарифм', 'The number e and the natural logarithm'),
  summary: bi(
    'Вклад под 100\u00a0% годовых при всё более частом начислении процентов приближается к 2,718… Это число e, и логарифм по его основанию, ln, оказывается самым удобным логарифмом: при малых x значение ln(1 + x) почти равно x.',
    'A deposit at 100\u00a0% a year with interest added ever more often approaches 2.718… This is the number e, and the logarithm to its base, ln, turns out to be the most convenient logarithm: for small x the value of ln(1 + x) is almost x.',
  ),
  introduces: ['csmath.euler-number', 'csmath.natural-log'],
  uses: ['csmath.exponent-growth', 'csmath.logarithm', 'csmath.function', 'csmath.domain', 'csmath.graph-of-function'],
  previews: ['csmath.linear-approximation'],
  tier: 'core',
  minutes: 25,
  math: true,
  sources: both(M0.e, S.pythonMath),
  sections: [
    text(
      'hook',
      'Банк обещает 100\u00a0% годовых: если положить 1 монету, через год на счету будет 2. А если проценты начисляют дважды в год, по 50\u00a0%? Через полгода на счету будет 1,5 монеты, ещё через полгода 1,5·1,5 = 2,25: проценты начислили и на проценты. Чем чаще начисляют проценты, тем больше получается в итоге. Растёт ли сумма без предела? Переключите модель на начисление 4, 12, 52 и 365 раз в год и следите за последней ступенькой лестницы.',
      'A bank promises 100\u00a0% a year: you put in 1 coin and get 2 a year later. And if interest is added twice a year, 50\u00a0% each time? After half a year 1.5, after another half 1.5·1.5 = 2.25: interest was paid on interest too. The more often interest is added, the more comes out. Does the sum grow without bound? Switch the model to adding 4, 12, 52 and 365 times a year and watch the last step of the staircase.',
      'hook',
    ),
    model(
      'interest',
      'csmath.m00.doubling',
      bi(
        'Ручка «Сколько раз в год начисляют проценты» задаёт n. Каждая ступенька лестницы соответствует одному начислению, при котором вклад умножается на (1 + 1/n). Пунктир отмечает уровень 2,718. Когда n впервые дойдёт до 12, модель спросит, что будет дальше.',
        'The knob How many times a year interest is added sets n. Each step of the staircase is one addition, at which the deposit is multiplied by (1 + 1/n). The dashed line marks the level 2.718. When n first reaches 12, the model asks what happens next.',
      ),
      undefined,
      { params: { mode: 'interest', n: '1' } },
    ),
    text(
      'e',
      'При n начислениях в год вклад к концу года равен $(1 + 1/n)^n$: 2 при n = 1, 2,6130 при n = 12, 2,7146 при n = 365. Чем больше n, тем меньше прибавка, и значения подходят к числу 2,71828… Это [[csmath.euler-number|число e]]. Его открыли так: в 1683 году Якоб Бернулли разбирал задачу о сложных процентах и показал, что этот предел лежит между 2 и 3, а буквой e его обозначил Эйлер.\n\nЛогарифм по основанию e называется [[csmath.natural-log|натуральным логарифмом]] и пишется ln: $\\ln x = \\log_e x$. Значит, $\\ln e = 1$, $\\ln 1 = 0$, $e^{\\ln x} = x$, и все правила логарифмов из прошлого урока для ln верны. В Python функция `math.log(x)` с одним аргументом считает натуральный логарифм, а не десятичный.',
      'With n additions a year the deposit at the end of the year is $(1 + 1/n)^n$: 2 for n = 1, 2.6130 for n = 12, 2.7146 for n = 365. The larger n, the smaller the gain, and the values approach the number 2.71828… This is the [[csmath.euler-number|number e]]. It was discovered exactly this way: in 1683 Jacob Bernoulli studied the problem of compound interest and showed that this limit lies between 2 and 3, and Euler named it with the letter e.\n\nThe logarithm to base e is called the [[csmath.natural-log|natural logarithm]] and is written ln: $\\ln x = \\log_e x$. So $\\ln e = 1$, $\\ln 1 = 0$, $e^{\\ln x} = x$, and all the rules of logarithms from the previous lesson hold for ln. In Python the function `math.log(x)` with one argument computes the natural logarithm.',
    ),
    task({
      id: 'ln-rules',
      title: bi('Правила для ln', 'Rules for ln'),
      prompt: bi('Вычислите $\\ln\\left(e^5 \\cdot e^{-2}\\right)$.', 'Compute $\\ln\\left(e^5 \\cdot e^{-2}\\right)$.'),
      spec: { type: 'number', value: '3', exact: true, mistakes: [{ id: 'mult', answer: '-10', why: bi('При умножении степеней показатели складываются: 5 + (−2) = 3.', 'When powers are multiplied, the exponents add: 5 + (−2) = 3.') }] },
    }),
    task({
      id: 'solve-e',
      title: bi('Уравнение с e', 'An equation with e'),
      prompt: bi('Решите уравнение $e^{2x} = 20$. Ответ дайте с точностью до сотых.', 'Solve $e^{2x} = 20$. Give the answer to two decimal places.'),
      spec: {
        type: 'number',
        value: 'log(20)/2',
        tol: { abs: 0.01 },
        mistakes: [{ id: 'no-half', answer: 'log(20)', why: bi('ln 20 — это 2x, а не x: осталось разделить на 2.', 'ln 20 is 2x, not x: it remains to divide by 2.') }],
        hints: [bi('Возьмите ln от обеих частей: ln(e^(2x)) = 2x.', 'Take ln of both sides: ln(e^(2x)) = 2x.')],
      },
    }),
    text(
      'preview',
      'Почему основанием выбрали e? Одна причина видна на машине из урока «Функция как машина и её график». Ниже на ящике правило ln(1 + x), а рядом с его следом проведена прямая y = x. Бросьте шарики 0,1, −0,1 и 0,5 и сравните выход со входом.\n\n**Предварительная встреча.** То, что вы увидите, называется линейным приближением: при малых x выполняется ln(1 + x) ≈ x. Доказательство появится в модуле 17; здесь это только наблюдение по графику, и в задачах модуля 0 оно служит только для прикидки.',
      'Why was e chosen as the base and not some other number? One reason is visible on the machine from the lesson “The function as a machine and its graph”. Below the box has the rule ln(1 + x), and the line y = x is drawn beside its trace. Drop the balls 0.1, −0.1 and 0.5 and compare the output with the input.\n\n**A preliminary meeting.** What you will see is called a linear approximation: for small x, ln(1 + x) ≈ x. The proof comes in module 17; here it is an observation on the graph, and in the tasks of module 0 it serves only for estimates.',
    ),
    model(
      'ln-machine',
      'csmath.m00.machine',
      bi(
        'Выберите число на шарике и нажмите «Бросить шарик»; жёлтая пунктирная прямая изображает y = x. Шарики −1 и −1,5 застрянут: ln определён только для положительного 1 + x.',
        'Choose the number on the ball and press Drop the ball; the yellow dashed line is y = x. The balls −1 and −1.5 will get stuck: ln is defined only for a positive 1 + x.',
      ),
      undefined,
      { params: { set: 'ln', rule: 'ln1p', diag: true, trace: true } },
    ),
    task({
      id: 'estimate',
      title: bi('Прикидка', 'An estimate'),
      prompt: bi('Не считая на калькуляторе, оцените $\\ln 1{,}03$ с точностью до тысячных.', 'Without a calculator, estimate $\\ln 1.03$ to three decimal places.'),
      spec: {
        type: 'number',
        value: '0.03',
        tol: { abs: 0.001 },
        mistakes: [{ id: 'one', answer: '1.03', why: bi('ln 1,03 мало, потому что 1,03 близко к 1, а ln 1 = 0. Прикидка ln(1 + x) ≈ x даёт 0,03.', 'ln 1.03 is small because 1.03 is close to 1 and ln 1 = 0. The estimate ln(1 + x) ≈ x gives 0.03.') }],
      },
    }),
    ...only(
      ['experienced'],
      text(
        'experienced',
        'Ещё одна причина, по которой выбирают e: только у функции $e^x$ скорость роста в каждой точке равна её значению. Это свойство разберёт модуль 17; оттуда же придёт и доказательство ln(1 + x) ≈ x.',
        'One more reason to choose e: only the function $e^x$ grows at every point at a rate equal to its value. Module 17 covers this property, and the proof of ln(1 + x) ≈ x comes from there too.',
      ),
    ),
    quiz('exit', [
      math(
        'csmath.e-ln.exit-ln',
        bi('Вычислите $\\ln \\sqrt{e}$.', 'Compute $\\ln \\sqrt{e}$.'),
        { type: 'number', value: '1/2', mistakes: [{ id: 'root', answer: 'sqrt(1)', why: bi('$\\sqrt{e} = e^{1/2}$, поэтому ln даёт показатель 1/2.', '$\\sqrt{e} = e^{1/2}$, so ln gives the exponent 1/2.') }] },
        { concepts: ['csmath.natural-log'] },
      ),
      mcq(
        'csmath.e-ln.exit-next',
        bi('Следующий урок научит коротко записывать длинные суммы. Сколько слагаемых в сумме 1 + 2 + 3 + … + 100?', 'The next lesson teaches you to write long sums briefly. How many terms are in the sum 1 + 2 + 3 + … + 100?'),
        options('100', ['99', bi('Слагаемые — это числа от 1 до 100, и каждое входит в сумму один раз, поэтому слагаемых сто.', 'The terms are the numbers from 1 to 100, each once: there are a hundred.')], ['5050', bi('5050 — это значение суммы, а не число слагаемых.', '5050 is the value of the sum, not the number of terms.')]),
      ),
    ]),
  ],
};

