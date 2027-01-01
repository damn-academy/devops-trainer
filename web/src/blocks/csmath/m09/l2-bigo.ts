// Lesson «O, Ω и Θ» of module 9. The race of six growth rates against a
// budget of one second opens the lesson; the switch with a factor of 1000
// shows that a factor only moves the crossing point. Then the definitions
// with a constant and a threshold, and the working problem: from n = 336 the
// second sort wins, and with a thousand times more data the gap becomes
// years against minutes.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { S, both } from '../sources';
import { check } from '../m05/kit';
import { history, math, mcq, model, options, quiz, task, text } from '../shared';
import { CO } from './kit';
import * as G from './problems/gen';

export const BIGO: Lesson = {
  id: 'csmath.big-o-family',
  block: 'csmath',
  title: bi('O, Ω и Θ: сравнение роста', 'O, Ω and Θ: comparing growth'),
  summary: bi(
    'Вы устраиваете гонку шести функций роста с бюджетом в одну секунду и видите, что множитель перед функцией лишь сдвигает момент обгона. Затем вы определяете O, Ω и Θ через константу и порог и решаете первую половину рабочей задачи о двух сортировках.',
    'You race six growth rates against a budget of one second and see that a factor in front of a function only moves the moment of overtaking. Then you define O, Ω and Θ through a constant and a threshold and solve the first half of the working problem about two sorts.',
  ),
  introduces: ['csmath.asymptotic-notation'],
  uses: ['csmath.logarithm', 'csmath.exponent-growth', 'csmath.closed-form-sum', 'csmath.harmonic-number', 'csmath.python-calc'],
  tier: 'core',
  minutes: 35,
  math: true,
  sources: both(S.mcs, S.levin, CO.knuthBigO),
  sections: [
    text(
      'hook',
      'Компьютер делает около 10⁹ простых шагов в секунду. Сколько элементов успеет обработать за секунду алгоритм, которому нужно n шагов, а сколько — алгоритм, которому нужно n² или 2ⁿ шагов? Модель ниже запускает шесть алгоритмов наперегонки.',
      'A computer does about 10⁹ simple steps a second. How many items can an algorithm that needs n steps process in a second, and how many can one that needs n² or 2ⁿ steps? The model below races six algorithms.',
      'hook',
    ),
    model(
      'race',
      'csmath.m09.race',
      bi(
        'Модель сама рисует по очереди полосы шести алгоритмов при n = 1000 и пишет, сколько шагов и времени нужно каждому. Потом включите отмеченный переключатель «Константа 1000 у меньшего роста»: линейный алгоритм станет делать 1000·n шагов, и модель спросит, с какого n квадратичный станет медленнее. Ручка «Число элементов n» меняет размер входа от 10 до 10⁹.',
        'The model draws the bars of six algorithms one by one at n = 1000 and writes how many steps and how much time each needs. Then turn on the marked switch A constant of 1000 on the slower growth: the linear algorithm will do 1000·n steps, and the model asks from which n the quadratic one becomes slower. The Number of items n knob changes the input size from 10 to 10⁹.',
      ),
    ),
    text(
      'what',
      'Модель показала две вещи. Первая: порядок полос не зависит от n, а разрыв между ними огромен. За секунду алгоритм из n шагов обрабатывает 10⁹ элементов, из n·log₂ n шагов около 40 миллионов, из n² шагов около 31 600, из n³ шагов 1000, а алгоритм из 2ⁿ шагов только 29 элементов. Вторая: множитель перед функцией не меняет этого порядка. 1000·n при n ≤ 1000 не меньше n², но с n = 1001 квадрат обгоняет, и дальше отрыв только растёт.\n\nПоэтому рост сравнивают с точностью до постоянного множителя и только при больших n. Это записывают так. Пусть f и g — функции от n с положительными значениями.\n\n• f = **[[csmath.asymptotic-notation|O(g)]]**, читается «f есть O-большое от g», если есть константа c > 0 и порог n₀, такие что f(n) ≤ c·g(n) при всех n ≥ n₀. Это оценка сверху: f растёт не быстрее g.\n• f = Ω(g), «омега от g», если есть c > 0 и n₀, такие что f(n) ≥ c·g(n) при всех n ≥ n₀. Это оценка снизу.\n• f = Θ(g), «тета от g», если верно и то и другое: f растёт так же, как g.\n\nЗнак «=» здесь означает «принадлежит классу», а не равенство: из n = O(n²) не следует n² = O(n).',
      'The model showed two things. The first: the order of the bars does not depend on n, and the gaps between them are huge. In a second an algorithm of n steps processes 10⁹ items, one of n·log₂ n steps about 40 million, one of n² steps about 31 600, one of n³ steps 1000, and one of 2ⁿ steps only 29 items. The second: a factor in front of a function does not change this order. 1000·n is no smaller than n² for n ≤ 1000, but from n = 1001 on the square overtakes, and the lead only grows.\n\nThis is why growth is compared up to a constant factor and only for large n. It is written like this. Let f and g be functions of n with positive values.\n\n• f = **[[csmath.asymptotic-notation|O(g)]]**, read “f is big O of g”, if there are a constant c > 0 and a threshold n₀ such that f(n) ≤ c·g(n) for all n ≥ n₀. This is an upper bound: f grows no faster than g.\n• f = Ω(g), “omega of g”, if there are c > 0 and n₀ such that f(n) ≥ c·g(n) for all n ≥ n₀. This is a lower bound.\n• f = Θ(g), “theta of g”, if both hold: f grows like g.\n\nThe sign “=” here means “belongs to the class”, not equality: n = O(n²) does not imply n² = O(n).',
    ),
    text(
      'example',
      'Докажем, что 3n² + 10n = Θ(n²). Оценка снизу простая: 3n² + 10n ≥ 3n² при всех n ≥ 1, поэтому подходят c = 3 и n₀ = 1. Для оценки сверху возьмём c = 4. Неравенство\n\n3n² + 10n ≤ 4n²\n\nравносильно 10n ≤ n², то есть n ≥ 10. Значит, подходят c = 4 и n₀ = 10. Младшее слагаемое 10n при больших n поглощается частью старшего, поэтому в оценке остаётся только n².\n\nТак же из прошлого урока: 1 + 2 + … + n = n(n + 1)/2 = Θ(n²), гармоническое число Hₙ = Θ(log n), а 1 + 2 + 4 + … + 2ⁿ = 2ⁿ⁺¹ − 1 = Θ(2ⁿ). Основание логарифма в оценке не пишут: log₂ n = ln n / ln 2, и разные основания отличаются постоянным множителем.',
      'Let us prove that 3n² + 10n = Θ(n²). The lower bound is easy: 3n² + 10n ≥ 3n² for all n ≥ 1, so c = 3 and n₀ = 1 will do. For the upper bound take c = 4. The inequality\n\n3n² + 10n ≤ 4n²\n\nis equivalent to 10n ≤ n², that is n ≥ 10. So c = 4 and n₀ = 10 will do. For large n the lower term 10n is absorbed by part of the leading term, so only n² remains in the bound.\n\nLikewise from the previous lesson: 1 + 2 + … + n = n(n + 1)/2 = Θ(n²), the harmonic number Hₙ = Θ(log n), and 1 + 2 + 4 + … + 2ⁿ = 2ⁿ⁺¹ − 1 = Θ(2ⁿ). The base of the logarithm is not written in a bound: log₂ n = ln n / ln 2, and changing the base multiplies the logarithm by a constant.',
    ),
    task({ id: 'threshold', title: bi('Порог в определении', 'The threshold in the definition'), prompt: bi('С какого наименьшего натурального n выполнено неравенство {a}n² + {c}n ≤ {C}n²?', 'From which least natural n does the inequality {a}n² + {c}n ≤ {C}n² hold?'), gen: G.threshold }),
    text(
      'working',
      'Теперь рабочая задача. Первая сортировка делает n²/2 сравнений, вторая 20·n·log₂ n. Множитель 20 у второй в десятки раз больше множителя 1/2 у первой, поэтому на маленьких списках первая быстрее. Но n² растёт быстрее n·log n, и порог обязательно наступит. Подстановкой его легко найти: при n = 335 первой нужно 56 112,5 сравнения, а второй около 56 200; при n = 336 первой нужно 56 448, а второй около 56 396. Значит, со списков из 336 элементов вторая сортировка выигрывает.\n\nДальше выигрыш быстро растёт. При n = 10⁶ первой нужно 5·10¹¹ сравнений, то есть около 500 секунд при 10⁹ сравнений в секунду, а второй около 4·10⁸, то есть 0,4 секунды. Если данных станет в тысячу раз больше, n = 10⁹, работа первой вырастет в 10⁶ раз, до 5·10⁸ секунд, а это почти 16 лет. Работа второй вырастет примерно в 1500 раз, до 598 секунд, то есть 10 минут. Оценка Θ предсказывает это заранее: при росте n в 1000 раз функция Θ(n²) растёт в миллион раз, а Θ(n log n) чуть больше чем в тысячу раз.',
      'Now the working problem. The first sort makes n²/2 comparisons, the second 20·n·log₂ n. The factor 20 of the second is dozens of times larger than the factor 1/2 of the first, so on small lists the first is faster. But n² grows faster than n·log n, and the threshold must come. Substitution finds it easily: at n = 335 the first needs 56 112.5 comparisons and the second about 56 200; at n = 336 the first needs 56 448 and the second about 56 396. So from lists of 336 items on the second sort wins.\n\nAfter that the gain grows fast. At n = 10⁶ the first needs 5·10¹¹ comparisons, about 500 seconds at 10⁹ comparisons a second, and the second about 4·10⁸, that is 0.4 seconds. If there is a thousand times more data, n = 10⁹, the work of the first grows 10⁶ times, to 5·10⁸ seconds, which is almost 16 years. The work of the second grows about 1500 times, to 598 seconds, that is 10 minutes. The Θ-bound predicts this in advance: when n grows 1000 times, a Θ(n²) function grows a million times, and a Θ(n log n) function a little more than a thousand times.',
    ),
    check('tries', [
      math(
        'csmath.big-o-family.s0',
        bi('Алгоритм делает 100·n шагов, другой делает n² шагов. С какого наименьшего n второй делает больше шагов, чем первый?', 'One algorithm does 100·n steps, another does n² steps. From which least n does the second do more steps than the first?'),
        { type: 'number', value: '101', exact: true, mistakes: [{ id: 'eq', answer: '100', why: bi('При n = 100 шагов поровну: 100·100 = 100². Больше становится со следующего n.', 'At n = 100 the steps are equal: 100·100 = 100². The second does more from the next n on.') }] },
        { concepts: ['csmath.asymptotic-notation'] },
      ),
    ]),
    task({ id: 'scale', title: bi('Данных стало больше', 'More data'), prompt: bi('Число шагов алгоритма равно {f}, и на входе из n элементов он работает {T} с. Сколько секунд он будет работать на входе, который больше в {mRu}?', 'An algorithm does {f} steps and runs for {T} s on an input of n items. How many seconds will it run on an input {m} times larger?'), gen: G.scaleQuadratic }),
    ...history(
      'history',
      bi('Откуда Ω и Θ', 'Where Ω and Θ came from'),
      bi('Знак O пришёл в информатику из математики, а пользоваться Ω и Θ в том смысле, в каком они даны выше, предложил Дональд Кнут в заметке 1976 года.', 'The sign O came to computer science from mathematics, and using Ω and Θ in the sense given above was proposed by Donald Knuth in a note of 1976.'),
      bi(
        'Знак O математики употребляли задолго до появления компьютеров. Когда анализ алгоритмов стал отдельной областью, оказалось, что одной оценки сверху мало: сказать «сортировка работает за O(n²)» можно и о сортировке, которая работает за n log n. В 1976 году Дональд Кнут опубликовал в журнале SIGACT News заметку «Big Omicron and Big Omega and Big Theta», где предложил определения Ω для оценки снизу и Θ для точного порядка роста, которыми с тех пор пользуются в информатике.',
        'Mathematicians used the sign O long before computers appeared. When the analysis of algorithms became a field of its own, one upper bound turned out to be too little: “a sort runs in O(n²)” can be said even of a sort that runs in n log n. In 1976 Donald Knuth published in SIGACT News the note “Big Omicron and Big Omega and Big Theta”, where he proposed the definitions of Ω for a lower bound and Θ for the exact order of growth that computer science has used ever since.',
      ),
    ),
    quiz('exit', [
      mcq(
        'csmath.big-o-family.exit',
        bi('Почему в оценке роста не пишут множители: говорят «Θ(n²)», а не «Θ(n²/2)»?', 'Why are factors not written in a growth bound: one says “Θ(n²)”, not “Θ(n²/2)”?'),
        options(
          [bi('Множитель лишь сдвигает порог, после которого одна функция обгоняет другую, а порядок роста не меняет', 'A factor only moves the threshold after which one function overtakes another; it does not change the order of growth'), bi('1000·n всё равно уступает n² с n = 1001: множитель входит в константу c определения.', '1000·n still loses to n² from n = 1001: the factor goes into the constant c of the definition.')],
          [bi('Множители всегда малы и на время не влияют', 'Factors are always small and do not affect the time'), bi('Множитель 20 сделал вторую сортировку медленнее на списках до 335 элементов.', 'A factor of 20 made the second sort slower on lists of up to 335 items.')],
          [bi('Так короче, но Θ(n²/2) и Θ(n²) — разные классы', 'It is shorter, but Θ(n²/2) and Θ(n²) are different classes'), bi('Это один и тот же класс: n²/2 ≤ n² и n²/2 ≥ (1/2)·n².', 'It is the same class: n²/2 ≤ n² and n²/2 ≥ (1/2)·n².')],
        ),
        { concepts: ['csmath.asymptotic-notation'] },
      ),
    ]),
  ],
};
