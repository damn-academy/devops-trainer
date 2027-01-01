// Code tasks of module 6 «Функции и абстракция»: the editors of lessons
// 6.1–6.4, the timetable lab and the module exam. Each task carries its
// reference solutions (`pass`) and typical wrong ones (`fail`); the course
// test runs all of them through the Node twin of the runner.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';

// ── shared Python ──

const FARE = 'def fare(age):\n    if age < 7:\n        return 0\n    if age >= 65:\n        return 15\n    return 30\n';

const FARE4 = 'def fare(age):\n    if age < 7:\n        return 0\n    if age < 18:\n        return 20\n    if age < 65:\n        return 30\n    return 15\n';

const NEXT_DEP = 'def next_departure(now, first, last, step):\n    t = first\n    while t < now:\n        t = t + step\n    if t > last:\n        return None\n    return t\n';

const GEN_DEP = 'def gen(rng, i):\n    first = rng.randint(240, 420)\n    step = rng.randint(5, 30)\n    last = first + step * rng.randint(0, 80)\n    now = rng.randint(0, 1439)\n    return [now, first, last, step]\n';

const CLOCK = 'def clock(t):\n    return str(t // 60) + ":" + str(t % 60 // 10) + str(t % 10)\n';

// ── 6.1 ──

export const FARE_RUN: CsTask = {
  id: 'csintro-m06-fare-run',
  title: bi('Функция fare', 'The function fare'),
  prompt: bi(
    'Нажмите «По шагам» и пройдите выполнение кнопкой ▶. Посмотрите, на какую строку Python переходит после вызова `fare(5)` и какой кадр появляется на схеме «Кадры». Затем нажмите «Запустить» и посмотрите на вывод.',
    'Press Step by step and walk through the run with the ▶ button. See which line Python goes to after the call `fare(5)` and which frame appears in the Frames picture. Then press Run and look at the output.',
  ),
  starter: `${FARE}\nprint(fare(5))\nprint(fare(40))\nprint(fare(70) + fare(30))\n`,
};

export const FARE_TEEN: CsTask = {
  id: 'csintro-m06-fare-teen',
  title: bi('Детский тариф', 'A youth fare'),
  prompt: bi(
    'Депо ввело новый тариф: пассажиры от 7 до 17 лет включительно платят 20 монет. Измените функцию `fare` так, чтобы она его учитывала, а остальные тарифы остались прежними: до 7 лет проезд бесплатный, с 65 лет он стоит 15 монет, всем остальным 30 монет. Проверка вызовет `fare` с разными возрастами, в том числе на самых границах тарифов.',
    'The depot has introduced a new fare: passengers aged 7 to 17 inclusive pay 20 coins. Change the function `fare` so that it takes this fare into account while the other fares stay as they were: travel is free under 7, it costs 15 coins from 65 and 30 coins for everyone else. The check calls `fare` with different ages, including the very edges of the fares.',
  ),
  starter: `${FARE}\nprint(fare(12))\n`,
  tests: [
    { kind: 'values', id: 'edges', fn: 'fare', cases: [{ args: [0], expect: 0 }, { args: [6], expect: 0 }, { args: [7], expect: 20 }, { args: [12], expect: 20 }, { args: [17], expect: 20 }, { args: [18], expect: 30 }, { args: [64], expect: 30 }, { args: [65], expect: 15 }, { args: [90], expect: 15, hidden: true }] },
    { kind: 'property', id: 'ages', fn: 'fare', ref: FARE4, gen: 'def gen(rng, i):\n    return [rng.randint(0, 100)]\n', count: 60 },
  ],
  pass: [
    `${FARE4}\nprint(fare(12))\n`,
    'def fare(age):\n    if age >= 65:\n        return 15\n    elif age >= 18:\n        return 30\n    elif age >= 7:\n        return 20\n    else:\n        return 0\n',
  ],
  fail: [
    'def fare(age):\n    if age < 7:\n        return 0\n    if age < 17:\n        return 20\n    if age >= 65:\n        return 15\n    return 30\n',
    'def fare(age):\n    if age < 7:\n        return 0\n    if age <= 18:\n        return 20\n    if age >= 65:\n        return 15\n    return 30\n',
    'def fare(age):\n    if age < 7:\n        print(0)\n    elif age < 18:\n        print(20)\n    elif age < 65:\n        print(30)\n    else:\n        print(15)\n',
  ],
};

const MINUTES_REF = 'def minutes(h, m):\n    return h * 60 + m\n';
const BETWEEN_REF = `${MINUTES_REF}\ndef between(h1, m1, h2, m2):\n    return minutes(h2, m2) - minutes(h1, m1)\n`;

export const MINUTES_BETWEEN: CsTask = {
  id: 'csintro-m06-minutes',
  title: bi('Сколько минут между двумя временами', 'How many minutes between two times'),
  prompt: bi(
    'Напишите две функции. Функция `minutes(h, m)` возвращает, сколько минут прошло от полуночи до времени `h` часов `m` минут: для 7:05 это 425. Функция `between(h1, m1, h2, m2)` возвращает, сколько минут проходит от первого времени до второго, если второе наступает позже в тот же день, и для этого вызывает `minutes`, а не повторяет её вычисление. Обе функции должны возвращать число через `return`: напечатать его недостаточно. Многоточие `...` в заготовке отмечает место, где должен стоять ваш код: замените его строкой с `return`.',
    'Write two functions. The function `minutes(h, m)` returns how many minutes have passed from midnight to the time `h` hours `m` minutes: for 7:05 it is 425. The function `between(h1, m1, h2, m2)` returns how many minutes pass from the first time to the second when the second comes later on the same day, and to do so it calls `minutes` instead of repeating its calculation. Both functions must return the number with `return`: printing it is not enough. The ellipsis `...` in the starter marks the place for your code: replace it with a line with `return`.',
  ),
  starter: 'def minutes(h, m):\n    ...\n\n\ndef between(h1, m1, h2, m2):\n    ...\n\n\nprint(between(7, 50, 8, 15))\n',
  tests: [
    { kind: 'values', id: 'minutes', fn: 'minutes', cases: [{ args: [0, 0], expect: 0 }, { args: [7, 5], expect: 425 }, { args: [23, 59], expect: 1439 }, { args: [12, 30], expect: 750, hidden: true }] },
    { kind: 'values', id: 'between', fn: 'between', cases: [{ args: [7, 50, 8, 15], expect: 25 }, { args: [5, 40, 23, 10], expect: 1050 }, { args: [9, 0, 9, 0], expect: 0 }] },
    { kind: 'property', id: 'between-random', fn: 'between', ref: BETWEEN_REF, gen: 'def gen(rng, i):\n    a = rng.randint(0, 1439)\n    b = rng.randint(a, 1439)\n    return [a // 60, a % 60, b // 60, b % 60]\n', count: 40 },
    { kind: 'structure', id: 'reuse', rules: [{ rule: { call: 'minutes' }, fn: 'between', say: bi('Функция `between` должна вызывать `minutes`, а не повторять умножение на 60: тогда исправление в одном месте исправит оба вычисления.', 'The function `between` must call `minutes` instead of repeating the multiplication by 60: then a fix in one place fixes both calculations.') }] },
  ],
  pass: [
    `${BETWEEN_REF}\nprint(between(7, 50, 8, 15))\n`,
    'def minutes(h, m):\n    total = h * 60\n    total = total + m\n    return total\n\n\ndef between(h1, m1, h2, m2):\n    start = minutes(h1, m1)\n    end = minutes(h2, m2)\n    return end - start\n',
  ],
  fail: [
    'def minutes(h, m):\n    print(h * 60 + m)\n\n\ndef between(h1, m1, h2, m2):\n    return minutes(h2, m2) - minutes(h1, m1)\n',
    'def minutes(h, m):\n    return h * 60 + m\n\n\ndef between(h1, m1, h2, m2):\n    return (h2 - h1) * 60 + m2 - m1\n',
    'def minutes(h, m):\n    return h * 60 + m\n\n\ndef between(h1, m1, h2, m2):\n    return minutes(h1, m1) - minutes(h2, m2)\n',
  ],
};

// ── 6.2 ──

export const STACK_MODEL: CsTask = {
  id: 'csintro-m06-stack',
  title: bi('Стопка кадров', 'A pile of frames'),
  prompt: bi(
    'Нажмите «По шагам» и пройдите программу до конца. Следите за колонкой «Кадры»: когда начинается вызов, сверху появляется новый кадр, а когда функция возвращает значение, её кадр исчезает.',
    'Press Step by step and walk through the program to the end. Watch the Frames column: when a call begins, a new frame appears on top, and when the function returns a value, its frame disappears.',
  ),
  starter: 'def fare(age):\n    price = 30\n    if age < 7:\n        price = 0\n    return price\n\n\ndef trip(age, rides):\n    one = fare(age)\n    total = one * rides\n    return total\n\n\ncost = trip(40, 3)\nprint(cost)\n',
};

export const BOARD: CsTask = {
  id: 'csintro-m06-board',
  title: bi('Функция без global', 'A function without global'),
  prompt: bi(
    'Функция `board(n)` добавляет вошедших пассажиров к глобальному счётчику `total` через инструкцию `global`. Перепишите её так, чтобы она получала текущее число пассажиров параметром и возвращала новое: `board(total, n)`. Инструкцией `global` пользоваться нельзя, а программа внизу должна по-прежнему напечатать 17.',
    'The function `board(n)` adds the passengers who got on to the global counter `total` through the `global` statement. Rewrite it so that it takes the current number of passengers as a parameter and returns the new one: `board(total, n)`. The `global` statement is not allowed, and the program at the bottom must still print 17.',
  ),
  starter: 'total = 0\n\n\ndef board(n):\n    global total\n    total = total + n\n\n\nboard(12)\nboard(5)\nprint(total)\n',
  tests: [
    { kind: 'values', id: 'board', fn: 'board', cases: [{ args: [0, 12], expect: 12 }, { args: [12, 5], expect: 17 }, { args: [3, 0], expect: 3 }, { args: [40, 2], expect: 42, hidden: true }] },
    { kind: 'io', id: 'program', cases: [{ stdin: [], expect: '17\n' }] },
    { kind: 'structure', id: 'no-global', rules: [{ rule: { node: 'Global' }, must: false, say: bi('Функция должна получать и возвращать число, а не менять глобальное имя: инструкцию `global` нужно убрать.', 'The function must take and return the number instead of changing a global name: the `global` statement has to go.') }] },
  ],
  pass: [
    'def board(total, n):\n    return total + n\n\n\ntotal = 0\ntotal = board(total, 12)\ntotal = board(total, 5)\nprint(total)\n',
    'def board(total, n):\n    total = total + n\n    return total\n\n\npeople = board(0, 12)\npeople = board(people, 5)\nprint(people)\n',
  ],
  fail: [
    'def board(total, n):\n    total = total + n\n\n\ntotal = 0\nboard(total, 12)\nboard(total, 5)\nprint(total)\n',
    'count = 0\n\n\ndef board(total, n):\n    global count\n    count = total + n\n    return count\n\n\nboard(0, 12)\nboard(count, 5)\nprint(count)\n',
  ],
};

// ── 6.3 ──

const TIMETABLE_GIVEN = {
  ru: `def clock(t):
    """Превращает минуты от полуночи в запись вида 7:05."""
    return str(t // 60) + ":" + str(t % 60 // 10) + str(t % 10)


def wait(now, dep):
    """Сколько минут ждать трамвая, который уходит в dep."""
    return dep - now


def travel(stops, per_stop):
    """Сколько минут ехать stops остановок, если перегон занимает per_stop минут."""
    return stops * per_stop


def arrival(dep, stops, per_stop):
    """Во сколько трамвай, ушедший в dep, доедет через stops остановок."""
    return dep + travel(stops, per_stop)
`,
  en: `def clock(t):
    """Turns minutes since midnight into text like 7:05."""
    return str(t // 60) + ":" + str(t % 60 // 10) + str(t % 10)


def wait(now, dep):
    """How many minutes to wait for the tram that leaves at dep."""
    return dep - now


def travel(stops, per_stop):
    """How many minutes a ride of stops stops takes if one leg takes per_stop minutes."""
    return stops * per_stop


def arrival(dep, stops, per_stop):
    """When the tram that left at dep reaches the stop that is stops stops away."""
    return dep + travel(stops, per_stop)
`,
};

const TIMETABLE_MAIN = {
  ru: `first = minutes(5, 40)
last = minutes(23, 10)
step = 12
now = minutes(7, 3)
dep = next_departure(now, first, last, step)
print("Следующий трамвай в", clock(dep), "через", wait(now, dep), "мин.")
print("На Северной пристани в", clock(arrival(dep, 6, 3)))
`,
  en: `first = minutes(5, 40)
last = minutes(23, 10)
step = 12
now = minutes(7, 3)
dep = next_departure(now, first, last, step)
print("Next tram at", clock(dep), "in", wait(now, dep), "min")
print("At North Pier at", clock(arrival(dep, 6, 3)))
`,
};

export const EXTRACT: CsTask = {
  id: 'csintro-m06-extract',
  title: bi('Выделите две функции', 'Extract two functions'),
  prompt: bi(
    'Программа расписания уже разделена на функции, но двух не хватает. Напишите `minutes(h, m)`, которая возвращает число минут от полуночи, и `next_departure(now, first, last, step)`, которая возвращает время ближайшего трамвая, уходящего не раньше `now`. Трамваи уходят в `first`, `first + step`, `first + 2 * step` и так далее, но не позже `last`; если сегодня трамваев уже нет, функция возвращает `None`. Все времена здесь записаны в минутах от полуночи. Остальные функции и нижнюю часть программы менять не нужно.',
    'The timetable program is already split into functions, but two are missing. Write `minutes(h, m)`, which returns the number of minutes since midnight, and `next_departure(now, first, last, step)`, which returns the time of the nearest tram leaving no earlier than `now`. Trams leave at `first`, `first + step`, `first + 2 * step` and so on, but no later than `last`; if there are no more trams today, the function returns `None`. All times here are written in minutes since midnight. The other functions and the bottom part of the program need no changes.',
  ),
  starter: {
    ru: `def minutes(h, m):\n    """Сколько минут прошло от полуночи до h:m."""\n    ...\n\n\ndef next_departure(now, first, last, step):\n    """Время ближайшего трамвая не раньше now или None."""\n    ...\n\n\n${TIMETABLE_GIVEN.ru}\n\n${TIMETABLE_MAIN.ru}`,
    en: `def minutes(h, m):\n    """How many minutes have passed from midnight to h:m."""\n    ...\n\n\ndef next_departure(now, first, last, step):\n    """The time of the nearest tram no earlier than now, or None."""\n    ...\n\n\n${TIMETABLE_GIVEN.en}\n\n${TIMETABLE_MAIN.en}`,
  },
  tests: [
    { kind: 'values', id: 'minutes', fn: 'minutes', cases: [{ args: [5, 40], expect: 340 }, { args: [0, 0], expect: 0 }, { args: [23, 10], expect: 1390 }] },
    { kind: 'values', id: 'next', fn: 'next_departure', cases: [{ args: [423, 340, 1390, 12], expect: 424 }, { args: [300, 340, 1390, 12], expect: 340 }, { args: [340, 340, 1390, 12], expect: 340 }, { args: [1385, 340, 1390, 12], expect: null }, { args: [1390, 340, 1390, 10], expect: 1390, hidden: true }] },
    { kind: 'property', id: 'next-random', fn: 'next_departure', ref: NEXT_DEP, gen: GEN_DEP, count: 60 },
  ],
  pass: [
    `${MINUTES_REF}\n\n${NEXT_DEP}\n\n${TIMETABLE_GIVEN.en}\n\n${TIMETABLE_MAIN.en}`,
    `def minutes(h, m):\n    return 60 * h + m\n\n\ndef next_departure(now, first, last, step):\n    t = first\n    while t <= last:\n        if t >= now:\n            return t\n        t = t + step\n    return None\n\n\n${TIMETABLE_GIVEN.ru}\n\n${TIMETABLE_MAIN.ru}`,
  ],
  fail: [
    `${MINUTES_REF}\n\ndef next_departure(now, first, last, step):\n    t = first\n    while t <= now:\n        t = t + step\n    if t > last:\n        return None\n    return t\n\n\n${TIMETABLE_GIVEN.en}\n\n${TIMETABLE_MAIN.en}`,
    `${MINUTES_REF}\n\ndef next_departure(now, first, last, step):\n    t = first\n    while t < now:\n        t = t + step\n    return t\n\n\n${TIMETABLE_GIVEN.en}\n\n${TIMETABLE_MAIN.en}`,
  ],
};

export const BY_WAIT: CsTask = {
  id: 'csintro-m06-by-wait',
  title: bi('Трамваи по времени ожидания', 'Trams by waiting time'),
  prompt: bi(
    'Функция `by_wait(deps, now)` получает времена отправления в минутах от полуночи и текущее время `now`, а возвращает те же времена в порядке ожидания: первым идёт трамвай, которого ждать меньше всего. Трамвай, который уже ушёл, придёт снова завтра в то же время, поэтому ждать его `(t - now) % 1440` минут, ведь в сутках 1440 минут. Внутри `by_wait` определите функцию `wait_from_now(t)` и передайте её встроенной функции `sorted` параметром `key`.',
    'The function `by_wait(deps, now)` takes departure times in minutes since midnight and the current time `now`, and returns the same times in the order of waiting: the tram with the shortest wait comes first. A tram that has already left comes again tomorrow at the same time, so its wait is `(t - now) % 1440` minutes, since a day has 1440 minutes. Inside `by_wait`, define a function `wait_from_now(t)` and pass it to the built-in function `sorted` as the parameter `key`.',
  ),
  starter: 'def by_wait(deps, now):\n    return sorted(deps)\n\n\nprint(by_wait([400, 430, 460, 490], 440))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'by_wait', cases: [{ args: [[400, 430, 460, 490], 440], expect: [460, 490, 400, 430] }, { args: [[600, 500], 0], expect: [500, 600] }, { args: [[], 100], expect: [] }] },
    { kind: 'property', id: 'random', fn: 'by_wait', ref: 'def by_wait(deps, now):\n    return sorted(deps, key=lambda t: ((t - now) % 1440, t))\n', gen: 'def gen(rng, i):\n    n = rng.randint(0, 8)\n    deps = rng.sample(range(0, 1440), n)\n    return [deps, rng.randint(0, 1439)]\n', count: 40 },
    { kind: 'structure', id: 'sorted', rules: [{ rule: { call: 'sorted' }, fn: 'by_wait', say: bi('Здесь нужна встроенная функция `sorted` с параметром `key`.', 'This task needs the built-in function `sorted` with the parameter `key`.') }] },
  ],
  pass: [
    'def by_wait(deps, now):\n    def wait_from_now(t):\n        return (t - now) % 1440\n    return sorted(deps, key=wait_from_now)\n\n\nprint(by_wait([400, 430, 460, 490], 440))\n',
  ],
  fail: [
    'def by_wait(deps, now):\n    def wait_from_now(t):\n        return t - now\n    return sorted(deps, key=wait_from_now)\n',
    'def by_wait(deps, now):\n    return sorted(deps)\n',
  ],
};

// ── 6.4 ──

export const TEST_FARE: CsTask = {
  id: 'csintro-m06-test-fare',
  title: bi('Тесты к тарифу', 'Tests for the fare'),
  prompt: bi(
    'Тариф депо такой: до 7 лет проезд бесплатный, с 7 до 17 лет включительно он стоит 20 монет, с 18 до 64 лет 30 монет, с 65 лет 15 монет. Напишите функцию `test_fare(f)`, которая проверяет переданную ей функцию тарифа через `assert`. Проверка вызовет ваши тесты сначала на верной реализации, и тогда все `assert` должны пройти, а затем на нескольких неверных, и каждую из них ваши тесты должны поймать. Неверные версии ошибаются на границах тарифов.',
    'The depot’s fares are as follows: travel is free under 7, it costs 20 coins from 7 to 17 inclusive, 30 coins from 18 to 64 and 15 coins from 65. Write a function `test_fare(f)` that checks the fare function it is given with `assert`. The check calls your tests first on the correct implementation, and then every `assert` must pass, and then on several wrong ones, and your tests must catch each of them. The wrong versions are mistaken at the edges of the fares.',
  ),
  starter: 'def test_fare(f):\n    assert f(40) == 30\n',
  tests: [
    {
      kind: 'mutation',
      id: 'mutation',
      fn: 'test_fare',
      target: 'fare',
      ref: FARE4,
      mutants: [
        'def fare(age):\n    if age <= 7:\n        return 0\n    if age < 18:\n        return 20\n    if age < 65:\n        return 30\n    return 15\n',
        'def fare(age):\n    if age < 7:\n        return 0\n    if age < 17:\n        return 20\n    if age < 65:\n        return 30\n    return 15\n',
        'def fare(age):\n    if age < 7:\n        return 0\n    if age < 18:\n        return 20\n    if age <= 65:\n        return 30\n    return 15\n',
        'def fare(age):\n    if age < 7:\n        return 0\n    if age < 65:\n        return 30\n    return 15\n',
      ],
    },
  ],
  pass: [
    'def test_fare(f):\n    assert f(0) == 0\n    assert f(6) == 0\n    assert f(7) == 20\n    assert f(17) == 20\n    assert f(18) == 30\n    assert f(64) == 30\n    assert f(65) == 15\n',
    'def test_fare(f):\n    for age in range(0, 100):\n        if age < 7:\n            want = 0\n        elif age < 18:\n            want = 20\n        elif age < 65:\n            want = 30\n        else:\n            want = 15\n        assert f(age) == want, age\n',
  ],
  fail: [
    'def test_fare(f):\n    assert f(3) == 0\n    assert f(12) == 20\n    assert f(40) == 30\n    assert f(80) == 15\n',
    'def test_fare(f):\n    assert f(7) == 20\n    assert f(17) == 20\n    assert f(65) == 30\n',
  ],
};

export const ASSERT_PLAY: CsTask = {
  id: 'csintro-m06-assert-play',
  title: bi('Первые assert', 'The first asserts'),
  prompt: bi(
    'Запустите программу: все три проверки верны, поэтому она ничего не печатает и завершается без ошибки. Допишите четвёртый `assert` с ложным условием, например `assert wait(30, 25) >= 0`, запустите программу снова и прочитайте, что сообщает Python.',
    'Run the program: all three checks hold, so it prints nothing and ends without an error. Add a fourth `assert` with a false condition, for example `assert wait(30, 25) >= 0`, run the program again and read what Python reports.',
  ),
  starter: 'def wait(now, dep):\n    return dep - now\n\n\nassert wait(10, 25) == 15\nassert wait(0, 0) == 0\nassert wait(100, 112) == 12\n',
};

export const READ_AGE: CsTask = {
  id: 'csintro-m06-read-age',
  title: bi('Возраст из строки', 'An age from text'),
  prompt: bi(
    'Функция `read_age(text)` получает то, что пассажир набрал на табло, и возвращает возраст числом. Если текст нельзя превратить в целое число, например `"abc"`, пустую строку или `"3.5"`, функция возвращает `-1`. Вызов `int(text)` в таком случае завершается ошибкой `ValueError`: перехватите её конструкцией `try`/`except`.',
    'The function `read_age(text)` takes what a passenger entered on the screen and returns the age as a number. If the text cannot be turned into a whole number, such as `"abc"`, an empty string or `"3.5"`, the function returns `-1`. In that case the call `int(text)` ends with a `ValueError`: catch it with `try`/`except`.',
  ),
  starter: 'def read_age(text):\n    return int(text)\n\n\nprint(read_age("12"))\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'read_age', cases: [{ args: ['12'], expect: 12 }, { args: [' 7 '], expect: 7 }, { args: ['abc'], expect: -1 }, { args: [''], expect: -1 }, { args: ['3.5'], expect: -1 }, { args: ['70'], expect: 70, hidden: true }] },
    { kind: 'structure', id: 'try', rules: [{ rule: { node: 'Try' }, say: bi('Ошибку `ValueError` нужно перехватить конструкцией `try`/`except`.', 'The `ValueError` has to be caught with `try`/`except`.') }] },
  ],
  pass: [
    'def read_age(text):\n    try:\n        return int(text)\n    except ValueError:\n        return -1\n',
    'def read_age(text):\n    age = -1\n    try:\n        age = int(text)\n    except ValueError:\n        pass\n    return age\n',
  ],
  fail: [
    'def read_age(text):\n    if text.isdigit():\n        return int(text)\n    return -1\n',
    'def read_age(text):\n    return int(text)\n',
  ],
};

// ── lab 6.L ──

const LAB_REF = `def travel(a, b, per_stop):
    return abs(b - a) * per_stop


def arrival(dep, a, b, per_stop):
    return (dep + travel(a, b, per_stop)) % 1440


${NEXT_DEP.replace('next_departure', 'next_tram')}

${CLOCK}

def timetable(first, last, step):
    text = ""
    t = first
    while t <= last:
        text = text + clock(t) + "\\n"
        t = t + step
    return text
`;

const LAB_STUBS = {
  ru: `def travel(a, b, per_stop):
    """Сколько минут ехать от остановки номер a до остановки номер b.

    Остановки на линии пронумерованы подряд, перегон между соседними остановками
    занимает per_stop минут, а ехать можно в любую сторону.
    """
    ...


def arrival(dep, a, b, per_stop):
    """Во сколько трамвай, ушедший с остановки a в dep, приедет на остановку b.

    Время в минутах от полуночи; после полуночи отсчёт начинается с нуля,
    поэтому ответ всегда от 0 до 1439. Пользуйтесь функцией travel.
    """
    ...


def next_tram(now, first, last, step):
    """Время ближайшего трамвая, который уходит не раньше now.

    Трамваи уходят в first, first + step, first + 2 * step и так далее,
    но не позже last. Если трамваев сегодня больше нет, верните None.
    """
    ...


def clock(t):
    """Запись времени t (минуты от полуночи, от 0 до 1439) вида 7:05.

    Часы пишутся без ведущего нуля, минуты всегда двумя цифрами.
    """
    ...


def timetable(first, last, step):
    """Расписание остановки одной строкой: все отправления от first до last.

    Каждое время записано так, как его пишет clock, и после каждого стоит
    перевод строки "\\n". Если first позже last, верните пустую строку.
    """
    ...


print(timetable(340, 400, 12))
`,
  en: `def travel(a, b, per_stop):
    """How many minutes it takes to ride from stop number a to stop number b.

    The stops of the line are numbered in a row, a leg between neighbours
    takes per_stop minutes, and the ride can go in either direction.
    """
    ...


def arrival(dep, a, b, per_stop):
    """When the tram that left stop a at dep arrives at stop b.

    Times are in minutes since midnight; after midnight the count starts
    again from zero, so the answer is always from 0 to 1439. Use travel.
    """
    ...


def next_tram(now, first, last, step):
    """The time of the nearest tram that leaves no earlier than now.

    Trams leave at first, first + step, first + 2 * step and so on,
    but no later than last. If there are no more trams today, return None.
    """
    ...


def clock(t):
    """The time t (minutes since midnight, from 0 to 1439) written like 7:05.

    Hours are written without a leading zero, minutes always with two digits.
    """
    ...


def timetable(first, last, step):
    """The timetable of a stop as one string: all departures from first to last.

    Each time is written as clock writes it and is followed by a line
    break "\\n". If first is later than last, return an empty string.
    """
    ...


print(timetable(340, 400, 12))
`,
};

export const LAB_FUNCTIONS: CsTask = {
  id: 'csintro-m06-lab-functions',
  title: bi('Пять функций расписания', 'Five timetable functions'),
  prompt: bi(
    'В редакторе пять заготовок функций, и у каждой есть строка документации, которая описывает, что функция получает и что должна вернуть. Напишите тела всех пяти функций. Проверка вызывает каждую на скрытых входах, в том числе на границах: последний трамвай, полночь, пустое расписание.',
    'The editor holds five function stubs, and each has a docstring that describes what the function takes and what it must return. Write the bodies of all five functions. The check calls each of them on hidden inputs, including the edges: the last tram, midnight, an empty timetable.',
  ),
  starter: LAB_STUBS,
  tests: [
    { kind: 'values', id: 'travel', fn: 'travel', cases: [{ args: [1, 5, 3], expect: 12 }, { args: [5, 1, 3], expect: 12 }, { args: [4, 4, 3], expect: 0, hidden: true }] },
    { kind: 'values', id: 'arrival', fn: 'arrival', cases: [{ args: [600, 1, 5, 3], expect: 612 }, { args: [1430, 1, 5, 3], expect: 2 }, { args: [1439, 2, 3, 1], expect: 0, hidden: true }] },
    { kind: 'property', id: 'arrival-random', fn: 'arrival', ref: LAB_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 1439), rng.randint(1, 20), rng.randint(1, 20), rng.randint(1, 6)]\n', count: 40 },
    { kind: 'values', id: 'next_tram', fn: 'next_tram', cases: [{ args: [423, 340, 1390, 12], expect: 424 }, { args: [340, 340, 1390, 12], expect: 340 }, { args: [1385, 340, 1390, 12], expect: null, hidden: true }] },
    { kind: 'property', id: 'next-random', fn: 'next_tram', ref: LAB_REF, gen: GEN_DEP, count: 40 },
    { kind: 'values', id: 'clock', fn: 'clock', cases: [{ args: [425], expect: '7:05' }, { args: [0], expect: '0:00' }, { args: [1439], expect: '23:59' }, { args: [600], expect: '10:00', hidden: true }] },
    { kind: 'property', id: 'clock-random', fn: 'clock', ref: LAB_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 1439)]\n', count: 40 },
    { kind: 'values', id: 'timetable', fn: 'timetable', cases: [{ args: [340, 400, 12], expect: '5:40\n5:52\n6:04\n6:16\n6:28\n6:40\n' }, { args: [500, 400, 10], expect: '' }, { args: [600, 600, 15], expect: '10:00\n', hidden: true }] },
    { kind: 'property', id: 'timetable-random', fn: 'timetable', ref: LAB_REF, gen: 'def gen(rng, i):\n    first = rng.randint(0, 1400)\n    return [first, rng.randint(first - 30, 1439), rng.randint(5, 60)]\n', count: 30 },
  ],
  pass: [
    `${LAB_REF}\n\nprint(timetable(340, 400, 12))\n`,
    `def travel(a, b, per_stop):
    if b > a:
        return (b - a) * per_stop
    return (a - b) * per_stop


def arrival(dep, a, b, per_stop):
    t = dep + travel(a, b, per_stop)
    while t >= 1440:
        t = t - 1440
    return t


def next_tram(now, first, last, step):
    t = first
    while t <= last:
        if t >= now:
            return t
        t = t + step
    return None


def clock(t):
    h = t // 60
    m = t % 60
    if m < 10:
        return str(h) + ":0" + str(m)
    return str(h) + ":" + str(m)


def timetable(first, last, step):
    text = ""
    for t in range(first, last + 1, step):
        text = text + clock(t) + "\\n"
    return text
`,
  ],
  fail: [
    LAB_REF.replace('return (dep + travel(a, b, per_stop)) % 1440', 'return dep + travel(a, b, per_stop)'),
    LAB_REF.replace('return str(t // 60) + ":" + str(t % 60 // 10) + str(t % 10)', 'return str(t // 60) + ":" + str(t % 60)'),
    LAB_REF.replace('    while t <= last:\n        text', '    while t < last:\n        text'),
    LAB_REF.replace('return abs(b - a) * per_stop', 'return (b - a) * per_stop'),
  ],
};

const LAB_TEST_STARTER = 'def test_next_tram(f):\n    assert f(300, 340, 1390, 12) == 340\n\n\ndef test_clock(f):\n    assert f(615) == "10:15"\n\n\ndef test_arrival(f):\n    assert f(600, 1, 4, 3) == 609\n';

export const LAB_TESTS: CsTask = {
  id: 'csintro-m06-lab-tests',
  title: bi('Тесты, которые ловят ошибки', 'Tests that catch mistakes'),
  prompt: bi(
    'Напишите три тестовые функции: `test_next_tram(f)`, `test_clock(f)` и `test_arrival(f)`. Каждая получает реализацию функции из прошлого редактора и проверяет её через `assert` по тем же строкам документации. Проверка запустит ваши тесты на верных реализациях, и тогда они должны пройти, а затем на трёх подложенных неверных: в одной ближайший трамвай считается неверно, когда пассажир приходит ровно к отправлению, в другой минуты иногда пишутся одной цифрой, в третьей время прибытия после полуночи выходит за 1439. Каждый из тестов должен поймать свою неверную реализацию. Тесты, которые уже стоят в заготовке, верны, но слишком слабы, чтобы поймать эти ошибки.',
    'Write three test functions: `test_next_tram(f)`, `test_clock(f)` and `test_arrival(f)`. Each takes an implementation of the function from the previous editor and checks it with `assert` against the same docstrings. The check runs your tests on correct implementations, and then they must pass, and then on three planted wrong ones: in one the nearest tram is wrong when the passenger comes exactly at a departure, in another the minutes are sometimes written with one digit, and in the third the arrival time after midnight goes past 1439. Each of your tests must catch its wrong implementation. The tests already in the stub are correct but too weak to catch these mistakes.',
  ),
  starter: LAB_TEST_STARTER,
  tests: [
    { kind: 'mutation', id: 'next-tram', fn: 'test_next_tram', target: 'next_tram', ref: LAB_REF, mutants: [LAB_REF.replace('while t < now:', 'while t <= now:')] },
    { kind: 'mutation', id: 'clock', fn: 'test_clock', target: 'clock', ref: LAB_REF, mutants: [LAB_REF.replace('return str(t // 60) + ":" + str(t % 60 // 10) + str(t % 10)', 'return str(t // 60) + ":" + str(t % 60)')] },
    { kind: 'mutation', id: 'arrival', fn: 'test_arrival', target: 'arrival', ref: LAB_REF, mutants: [LAB_REF.replace('return (dep + travel(a, b, per_stop)) % 1440', 'return dep + travel(a, b, per_stop)')] },
  ],
  pass: [
    'def test_next_tram(f):\n    assert f(300, 340, 1390, 12) == 340\n    assert f(340, 340, 1390, 12) == 340\n    assert f(352, 340, 1390, 12) == 352\n    assert f(1385, 340, 1390, 12) is None\n\n\ndef test_clock(f):\n    assert f(615) == "10:15"\n    assert f(425) == "7:05"\n    assert f(0) == "0:00"\n\n\ndef test_arrival(f):\n    assert f(600, 1, 4, 3) == 609\n    assert f(1430, 1, 5, 3) == 2\n',
    'def test_next_tram(f):\n    for t in [340, 352, 364]:\n        assert f(t, 340, 1390, 12) == t\n\n\ndef test_clock(f):\n    for t, want in [(425, "7:05"), (60, "1:00"), (1439, "23:59")]:\n        assert f(t) == want, t\n\n\ndef test_arrival(f):\n    for dep in [1435, 1439]:\n        assert 0 <= f(dep, 1, 3, 4) <= 1439\n',
  ],
  fail: [
    LAB_TEST_STARTER,
    'def test_next_tram(f):\n    assert f(340, 340, 1390, 12) == 340\n\n\ndef test_clock(f):\n    assert f(425) == "7:05"\n\n\ndef test_arrival(f):\n    assert f(1430, 1, 5, 3) == 1442\n',
  ],
};

// ── exam ──

const LATE_REF = 'def late(planned, actual):\n    if actual > planned:\n        return actual - planned\n    return 0\n';
const PRICE_REF = `${FARE4}\n\ndef ticket_price(age, rides):\n    total = fare(age) * rides\n    if total > 90:\n        return 90\n    return total\n`;
const COUNT_REF = 'def departures(first, last, step):\n    if last < first:\n        return 0\n    return (last - first) // step + 1\n';
const VALID_REF = 'def transfer_valid(bought, now, limit):\n    return bought <= now and now - bought <= limit\n';

export const EXAM_LATE: CsTask = {
  id: 'csintro-m06-exam-late',
  title: bi('Опоздание трамвая', 'How late a tram is'),
  prompt: bi(
    'Напишите функцию `late(planned, actual)`. Она получает время отправления по расписанию и настоящее время отправления, оба в минутах от полуночи, и возвращает, на сколько минут трамвай опоздал. Если трамвай ушёл вовремя или раньше, функция возвращает 0.',
    'Write a function `late(planned, actual)`. It takes the timetabled departure time and the real departure time, both in minutes since midnight, and returns how many minutes late the tram was. If the tram left on time or early, the function returns 0.',
  ),
  starter: 'def late(planned, actual):\n    ...\n',
  tests: [
    { kind: 'values', id: 'hidden', fn: 'late', cases: [{ args: [600, 607], expect: 7, hidden: true }, { args: [600, 600], expect: 0, hidden: true }, { args: [600, 590], expect: 0, hidden: true }, { args: [0, 1], expect: 1, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'late', ref: LATE_REF, gen: 'def gen(rng, i):\n    p = rng.randint(0, 1400)\n    return [p, p + rng.randint(-20, 30)]\n', count: 40 },
  ],
  pass: [LATE_REF, 'def late(planned, actual):\n    return max(0, actual - planned)\n'],
  fail: ['def late(planned, actual):\n    return actual - planned\n', 'def late(planned, actual):\n    if actual > planned:\n        print(actual - planned)\n    return 0\n'],
};

export const EXAM_PRICE: CsTask = {
  id: 'csintro-m06-exam-price',
  title: bi('Цена поездок за день', 'The price of a day’s rides'),
  prompt: bi(
    'Напишите функцию `ticket_price(age, rides)`, которая возвращает, сколько монет пассажир возраста `age` заплатит за `rides` поездок в один день. Одна поездка стоит: до 7 лет 0 монет, с 7 до 17 лет включительно 20 монет, с 18 до 64 лет 30 монет, с 65 лет 15 монет. Больше 90 монет в день никто не платит: на этой сумме за день срабатывает дневной билет. Удобно сначала написать функцию цены одной поездки.',
    'Write a function `ticket_price(age, rides)` that returns how many coins a passenger aged `age` pays for `rides` rides in one day. One ride costs 0 coins under 7, 20 coins from 7 to 17 inclusive, 30 coins from 18 to 64 and 15 coins from 65. Nobody pays more than 90 coins a day: at that sum a day ticket takes over. It helps to write the function for the price of one ride first.',
  ),
  starter: 'def ticket_price(age, rides):\n    ...\n',
  tests: [
    { kind: 'values', id: 'hidden', fn: 'ticket_price', cases: [{ args: [40, 2], expect: 60, hidden: true }, { args: [40, 4], expect: 90, hidden: true }, { args: [17, 3], expect: 60, hidden: true }, { args: [6, 10], expect: 0, hidden: true }, { args: [65, 6], expect: 90, hidden: true }, { args: [7, 0], expect: 0, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'ticket_price', ref: PRICE_REF, gen: 'def gen(rng, i):\n    return [rng.randint(0, 100), rng.randint(0, 8)]\n', count: 60 },
  ],
  pass: [PRICE_REF, 'def ticket_price(age, rides):\n    if age < 7:\n        one = 0\n    elif age <= 17:\n        one = 20\n    elif age <= 64:\n        one = 30\n    else:\n        one = 15\n    return min(one * rides, 90)\n'],
  fail: [
    'def ticket_price(age, rides):\n    if age < 7:\n        one = 0\n    elif age < 17:\n        one = 20\n    elif age < 65:\n        one = 30\n    else:\n        one = 15\n    return min(one * rides, 90)\n',
    `${FARE4}\n\ndef ticket_price(age, rides):\n    return fare(age) * rides\n`,
  ],
};

export const EXAM_COUNT: CsTask = {
  id: 'csintro-m06-exam-count',
  title: bi('Сколько отправлений', 'How many departures'),
  prompt: bi(
    'Напишите функцию `departures(first, last, step)`, которая возвращает, сколько трамваев уходит с остановки за день. Первый трамвай уходит в `first`, следующие уходят через каждые `step` минут, а последний уходит не позже `last`. Все времена записаны в минутах от полуночи. Если `last` раньше `first`, трамваев нет, и функция возвращает 0.',
    'Write a function `departures(first, last, step)` that returns how many trams leave the stop in a day. The first tram leaves at `first`, the next ones leave every `step` minutes, and the last leaves no later than `last`. All times are in minutes since midnight. If `last` is earlier than `first`, there are no trams and the function returns 0.',
  ),
  starter: 'def departures(first, last, step):\n    ...\n',
  tests: [
    { kind: 'values', id: 'hidden', fn: 'departures', cases: [{ args: [340, 400, 12], expect: 6, hidden: true }, { args: [340, 399, 12], expect: 5, hidden: true }, { args: [600, 600, 15], expect: 1, hidden: true }, { args: [500, 400, 10], expect: 0, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'departures', ref: COUNT_REF, gen: 'def gen(rng, i):\n    first = rng.randint(0, 1400)\n    return [first, rng.randint(first - 50, 1439), rng.randint(1, 60)]\n', count: 60 },
  ],
  pass: [COUNT_REF, 'def departures(first, last, step):\n    n = 0\n    t = first\n    while t <= last:\n        n = n + 1\n        t = t + step\n    return n\n'],
  fail: ['def departures(first, last, step):\n    return (last - first) // step\n', 'def departures(first, last, step):\n    return (last - first) // step + 1\n'],
};

export const EXAM_VALID: CsTask = {
  id: 'csintro-m06-exam-valid',
  title: bi('Действует ли пересадка', 'Is a transfer still valid'),
  prompt: bi(
    'Напишите функцию `transfer_valid(bought, now, limit)`. Билет куплен в момент `bought`, а текущее время равно `now`; оба времени записаны в минутах от полуночи, и пересадка по билету действует `limit` минут включительно. Функция возвращает `True`, если пересадка сейчас действует, и `False`, если её срок вышел или время `now` раньше покупки.',
    'Write a function `transfer_valid(bought, now, limit)`. The ticket was bought at `bought`, the time now is `now`, both in minutes since midnight, and a transfer on the ticket is valid for `limit` minutes inclusive. The function returns `True` if the transfer is valid now and `False` if its time is up or `now` is earlier than the purchase.',
  ),
  starter: 'def transfer_valid(bought, now, limit):\n    ...\n',
  tests: [
    { kind: 'values', id: 'hidden', fn: 'transfer_valid', cases: [{ args: [600, 630, 45], expect: true, hidden: true }, { args: [600, 645, 45], expect: true, hidden: true }, { args: [600, 646, 45], expect: false, hidden: true }, { args: [600, 590, 45], expect: false, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'transfer_valid', ref: VALID_REF, gen: 'def gen(rng, i):\n    b = rng.randint(0, 1300)\n    return [b, b + rng.randint(-10, 90), rng.randint(15, 60)]\n', count: 60 },
  ],
  pass: [VALID_REF, 'def transfer_valid(bought, now, limit):\n    if now < bought:\n        return False\n    if now - bought > limit:\n        return False\n    return True\n'],
  fail: ['def transfer_valid(bought, now, limit):\n    return now - bought < limit\n', 'def transfer_valid(bought, now, limit):\n    return now - bought <= limit\n'],
};

export const EXAM_TEST_LATE: CsTask = {
  id: 'csintro-m06-exam-test-late',
  title: bi('Тесты к функции опоздания', 'Tests for the lateness function'),
  prompt: bi(
    'Функция `late(planned, actual)` возвращает, на сколько минут трамвай опоздал, и 0, если он ушёл вовремя или раньше. Напишите функцию `test_late(f)`, которая проверяет переданную реализацию через `assert`. Верную реализацию ваши тесты должны пропустить, а каждую из нескольких неверных поймать.',
    'The function `late(planned, actual)` returns how many minutes late a tram was, and 0 if it left on time or early. Write a function `test_late(f)` that checks the implementation it is given with `assert`. Your tests must let the correct implementation pass and catch each of several wrong ones.',
  ),
  starter: 'def test_late(f):\n    ...\n',
  tests: [{ kind: 'mutation', id: 'mutation', fn: 'test_late', target: 'late', ref: LATE_REF, mutants: ['def late(planned, actual):\n    return actual - planned\n', 'def late(planned, actual):\n    if actual > planned:\n        return planned - actual\n    return 0\n', 'def late(planned, actual):\n    if actual >= planned:\n        return actual - planned + 1\n    return 0\n'] }],
  pass: ['def test_late(f):\n    assert f(600, 607) == 7\n    assert f(600, 600) == 0\n    assert f(600, 590) == 0\n'],
  fail: ['def test_late(f):\n    assert f(600, 590) == 0\n', 'def test_late(f):\n    assert f(600, 607) == 7\n    assert f(600, 590) == -10\n'],
};

export const EXAM_TEST_COUNT: CsTask = {
  id: 'csintro-m06-exam-test-count',
  title: bi('Тесты к счёту отправлений', 'Tests for the departure count'),
  prompt: bi(
    'Функция `departures(first, last, step)` возвращает, сколько трамваев уходит с остановки: первый трамвай уходит в `first`, следующие уходят через каждые `step` минут, а последний уходит не позже `last`. Если `last` раньше `first`, функция возвращает 0. Напишите функцию `test_departures(f)`, которая проверяет переданную реализацию через `assert`. Верную реализацию ваши тесты должны пропустить, а каждую из нескольких неверных поймать.',
    'The function `departures(first, last, step)` returns how many trams leave the stop: the first at `first`, then every `step` minutes, the last no later than `last`, and 0 if `last` is earlier than `first`. Write a function `test_departures(f)` that checks the implementation it is given with `assert`. Your tests must let the correct implementation pass and catch each of several wrong ones.',
  ),
  starter: 'def test_departures(f):\n    ...\n',
  tests: [{ kind: 'mutation', id: 'mutation', fn: 'test_departures', target: 'departures', ref: COUNT_REF, mutants: ['def departures(first, last, step):\n    if last < first:\n        return 0\n    return (last - first) // step\n', 'def departures(first, last, step):\n    return (last - first) // step + 1\n', 'def departures(first, last, step):\n    if last <= first:\n        return 0\n    return (last - first) // step + 1\n'] }],
  pass: ['def test_departures(f):\n    assert f(340, 400, 12) == 6\n    assert f(600, 600, 15) == 1\n    assert f(500, 400, 10) == 0\n'],
  fail: ['def test_departures(f):\n    assert f(340, 400, 12) == 6\n', 'def test_departures(f):\n    assert f(340, 400, 12) == 5\n'],
};

export const EXAM_BY_LENGTH: CsTask = {
  id: 'csintro-m06-exam-by-length',
  title: bi('Остановки по длине названия', 'Stops by name length'),
  prompt: bi(
    'Напишите функцию `by_length(names)`, которая возвращает названия остановок от самого короткого к самому длинному, а названия одной длины оставляет в том порядке, в каком они шли. Такой возможности в курсе не было: найдите в документации встроенной функции `sorted` (вызовите `help(sorted)` или откройте справку Python), как задать, по какому признаку упорядочивать, и сохраняет ли она порядок равных элементов. Длину строки возвращает встроенная функция `len`.',
    'Write a function `by_length(names)` that returns the names of stops from the shortest to the longest and keeps names of the same length in the order in which they came. The course has not covered this: find in the documentation of the built-in function `sorted` (call `help(sorted)` or open the Python documentation) how to set what to order by and whether it keeps the order of equal elements. The built-in function `len` returns the length of a string.',
  ),
  starter: 'def by_length(names):\n    ...\n',
  tests: [
    { kind: 'values', id: 'hidden', fn: 'by_length', cases: [{ args: [['Пристань', 'Депо', 'Рынок', 'Мост']], expect: ['Депо', 'Мост', 'Рынок', 'Пристань'], hidden: true }, { args: [['bb', 'a', 'cc', 'd']], expect: ['a', 'd', 'bb', 'cc'], hidden: true }, { args: [[]], expect: [], hidden: true }] },
    { kind: 'property', id: 'random', fn: 'by_length', ref: 'def by_length(names):\n    return sorted(names, key=len)\n', gen: 'def gen(rng, i):\n    return [["".join(rng.choice("abcxyz") for _ in range(rng.randint(1, 6))) for _ in range(rng.randint(0, 7))]]\n', count: 40 },
  ],
  pass: ['def by_length(names):\n    return sorted(names, key=len)\n'],
  fail: ['def by_length(names):\n    return sorted(names)\n', 'def by_length(names):\n    return sorted(names, key=len, reverse=True)\n'],
};

export const EXAM_LATEST: CsTask = {
  id: 'csintro-m06-exam-latest',
  title: bi('Отправления от позднего к раннему', 'Departures from latest to earliest'),
  prompt: bi(
    'Напишите функцию `latest_first(deps)`, которая возвращает времена отправления от самого позднего к самому раннему. Такой возможности в курсе не было: найдите в документации встроенной функции `sorted` (вызовите `help(sorted)` или откройте справку Python), какой её параметр меняет порядок на обратный.',
    'Write a function `latest_first(deps)` that returns the departure times from the latest to the earliest. The course has not covered this: find in the documentation of the built-in function `sorted` (call `help(sorted)` or open the Python documentation) which of its parameters reverses the order.',
  ),
  starter: 'def latest_first(deps):\n    ...\n',
  tests: [
    { kind: 'values', id: 'hidden', fn: 'latest_first', cases: [{ args: [[400, 430, 380]], expect: [430, 400, 380], hidden: true }, { args: [[5]], expect: [5], hidden: true }, { args: [[]], expect: [], hidden: true }] },
    { kind: 'property', id: 'random', fn: 'latest_first', ref: 'def latest_first(deps):\n    return sorted(deps, reverse=True)\n', gen: 'def gen(rng, i):\n    return [[rng.randint(0, 1439) for _ in range(rng.randint(0, 8))]]\n', count: 40 },
  ],
  pass: ['def latest_first(deps):\n    return sorted(deps, reverse=True)\n', 'def latest_first(deps):\n    def minus(t):\n        return -t\n    return sorted(deps, key=minus)\n'],
  fail: ['def latest_first(deps):\n    return sorted(deps)\n', 'def latest_first(deps):\n    return deps\n'],
};

export const LESSON_TASKS: CsTask[] = [FARE_RUN, FARE_TEEN, MINUTES_BETWEEN, STACK_MODEL, BOARD, EXTRACT, BY_WAIT, TEST_FARE, ASSERT_PLAY, READ_AGE, LAB_FUNCTIONS, LAB_TESTS];
export const EXAM_FN = [EXAM_LATE, EXAM_PRICE, EXAM_COUNT, EXAM_VALID];
export const EXAM_MUT = [EXAM_TEST_LATE, EXAM_TEST_COUNT];
export const EXAM_SORTED = [EXAM_BY_LENGTH, EXAM_LATEST];
