// Code tasks of module 15 «Пределы вычислимого»: a decision problem in
// lesson 15.1, the program that does the opposite of the predictor in 15.2,
// the run-and-wait playground, the diagonal in 15.3, the reduction
// playground in 15.4, the two goals of lab 15.L and the exam task. The
// tasks of the lab and of lesson 15.2 are judged by the layer
// `csintro.halting` (layer.ts).

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';
import type { HaltingTest } from './layer';

const HALT = ['csintro.halting'];

// ── 15.1 ──

const DUP_REF = 'def has_repeat(xs):\n    seen = set()\n    for x in xs:\n        if x in seen:\n            return True\n        seen.add(x)\n    return False\n';

export const DECIDE: CsTask = {
  id: 'csintro-m15-decide',
  title: bi('Есть ли повтор в списке', 'Does the list have a repeat'),
  prompt: bi(
    'Напишите функцию `has_repeat(xs)`, которая отвечает `True`, если какое-нибудь значение встречается в списке `xs` больше одного раза, и `False` в противном случае. Это задача с ответом «да» или «нет», и ваша функция должна останавливаться с ответом на любом списке, в том числе на пустом.',
    'Write a function `has_repeat(xs)` that answers `True` if some value occurs in the list `xs` more than once and `False` otherwise. This is a problem with a yes-or-no answer, and your function must halt with an answer on every list, the empty one included.',
  ),
  starter: {
    ru: 'def has_repeat(xs):\n    seen = []  # значения, которые уже встречались\n    for x in xs:\n        # 1. если x in seen, значение\n        #    повторилось: верните True\n        # 2. иначе добавьте x: seen.append(x)\n        ...\n    return False\n\n\nprint(has_repeat([3, 1, 4, 1, 5]), has_repeat([2, 7, 1, 8]))\n',
    en: 'def has_repeat(xs):\n    seen = []  # the values met so far\n    for x in xs:\n        # 1. if x in seen, the value\n        #    has repeated: return True\n        # 2. otherwise add x: seen.append(x)\n        ...\n    return False\n\n\nprint(has_repeat([3, 1, 4, 1, 5]), has_repeat([2, 7, 1, 8]))\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'has_repeat', cases: [{ args: [[3, 1, 4, 1, 5]], expect: true }, { args: [[2, 7, 1, 8]], expect: false }, { args: [[]], expect: false }, { args: [[5, 5]], expect: true, hidden: true }] },
    { kind: 'property', id: 'random', fn: 'has_repeat', ref: DUP_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(0, 30) for _ in range(rng.randint(0, 9))]]\n', count: 40 },
  ],
  pass: [`${DUP_REF}\nprint(has_repeat([3, 1, 4, 1, 5]), has_repeat([2, 7, 1, 8]))\n`, 'def has_repeat(xs):\n    for i in range(len(xs)):\n        for j in range(i + 1, len(xs)):\n            if xs[i] == xs[j]:\n                return True\n    return False\n'],
  fail: ['def has_repeat(xs):\n    for i in range(len(xs) - 1):\n        if xs[i] == xs[i + 1]:\n            return True\n    return False\n', 'def has_repeat(xs):\n    return len(xs) > 0\n'],
};

// ── 15.2 ──

const TROUBLE_REF = 'def halts(program, data):\n    return True\n\n\ndef trouble(p):\n    if halts(p, p):\n        while True:\n            pass\n    return "stopped"\n';

export const TROUBLE: CsTask = {
  id: 'csintro-m15-trouble',
  title: bi('Программа, которая спорит с предсказателем', 'A program that argues with the predictor'),
  prompt: bi(
    'Допустим, кто-то написал функцию `halts(program, data)`, которая всегда верно отвечает, остановится ли программа `program` на входе `data`: `True` значит «остановится», `False` значит «зависнет». В редакторе вместо неё стоит заглушка. Напишите функцию `trouble(p)`, которая спрашивает `halts(p, p)`, то есть остановится ли программа `p`, если дать ей на вход её саму, и поступает наоборот: на ответ `True` уходит в бесконечный цикл `while True: pass`, а на ответ `False` останавливается и возвращает строку `"stopped"`. Проверка подставит вместо заглушки предсказателя, который отвечает по-разному, и вызовет `trouble(trouble)`.',
    'Suppose someone has written a function `halts(program, data)` that always answers correctly whether the program `program` halts on the input `data`: `True` means “halts”, `False` means “runs forever”. In the editor a stub stands in its place. Write a function `trouble(p)` that asks `halts(p, p)`, that is, whether the program `p` halts when given itself as input, and does the opposite: on the answer `True` it enters the endless loop `while True: pass`, and on the answer `False` it halts and returns the string `"stopped"`. The check replaces the stub with predictors that answer differently and calls `trouble(trouble)`.',
  ),
  starter: { ru: 'def halts(program, data):\n    # заглушка: настоящего предсказателя проверка подставит сама\n    return True\n\n\ndef trouble(p):\n    return "stopped"\n', en: 'def halts(program, data):\n    # a stub: the check puts the real predictor in its place\n    return True\n\n\ndef trouble(p):\n    return "stopped"\n' },
  tests: [{ kind: 'layer:csintro.halting.trouble', id: 'trouble', fn: 'trouble' } satisfies HaltingTest],
  layers: HALT,
  trace: false,
  pass: [TROUBLE_REF, 'def halts(program, data):\n    return False\n\n\ndef trouble(p):\n    answer = halts(p, p)\n    if answer == False:\n        return "stopped"\n    while True:\n        pass\n'],
  fail: [
    'def halts(program, data):\n    return True\n\n\ndef trouble(p):\n    if halts(p, p):\n        return "stopped"\n    while True:\n        pass\n',
    'def halts(program, data):\n    return True\n\n\ndef trouble(p):\n    if halts(p, 0):\n        while True:\n            pass\n    return "stopped"\n',
  ],
};

export const WAIT: CsTask = {
  id: 'csintro-m15-wait',
  title: bi('Запустить и подождать', 'Run it and wait'),
  prompt: bi(
    'Модуль `halting` запускает программы крошечного языка, в котором есть присваивания целых чисел, `if` и `else`, цикл `while True:` и `break`. Функция `run(src, steps)` выполняет программу не больше заданного числа шагов и отвечает `"halted"`, если программа остановилась, или `"running"`, если она всё ещё работает. Запустите три программы с пределом в 1000 шагов и посмотрите на ответы. Затем увеличьте предел так, чтобы функция `run` увидела, что программа `long` останавливается, и подумайте, можно ли так же дождаться ответа для программы `forever`.',
    'The module `halting` can run programs of a tiny language with assignments of whole numbers, `if` and `else`, the loop `while True:` and `break`. The function `run(src, steps)` runs a program for at most the given number of steps and answers `"halted"` if the program stopped or `"running"` if it is still going. Run the three programs with a limit of 1000 steps and look at the answers. Then raise the limit so that the function `run` sees that the program `long` halts, and think about whether you could wait for an answer about the program `forever` in the same way.',
  ),
  starter: 'from halting import run\n\nshort = "x = 5\\nwhile True:\\n    x = x - 1\\n    if x == 0:\\n        break\\n"\nlong = "n = 0\\nwhile True:\\n    n = n + 1\\n    if n == 5000:\\n        break\\n"\nforever = "x = 7\\nwhile True:\\n    x = x - 2\\n    if x == 0:\\n        break\\n"\n\nfor name, src in [("short", short), ("long", long), ("forever", forever)]:\n    print(name, run(src, 1000))\n',
  tests: [{ kind: 'io', id: 'long-halts', cases: [{ stdin: [], expect: 'short halted\nlong halted\nforever running\n' }] }],
  layers: HALT,
  trace: false,
  pass: ['from halting import run\n\nshort = "x = 5\\nwhile True:\\n    x = x - 1\\n    if x == 0:\\n        break\\n"\nlong = "n = 0\\nwhile True:\\n    n = n + 1\\n    if n == 5000:\\n        break\\n"\nforever = "x = 7\\nwhile True:\\n    x = x - 2\\n    if x == 0:\\n        break\\n"\n\nfor name, src in [("short", short), ("long", long), ("forever", forever)]:\n    print(name, run(src, 100000))\n'],
  fail: ['from halting import run\n\nprint("short halted")\nprint("long running")\nprint("forever running")\n'],
};

// ── 15.3 ──

const DIAG_REF = 'def flip_diagonal(table):\n    return [not table[i][i] for i in range(len(table))]\n';

export const DIAG: CsTask = {
  id: 'csintro-m15-diagonal',
  title: bi('Строка, которой нет в таблице', 'A row that is not in the table'),
  prompt: bi(
    'Таблица `table` — список из n строк, и в каждой строке n значений `True` или `False`: в строке i и столбце j записано, остановится ли программа номер i на входе номер j. Напишите функцию `flip_diagonal(table)`, которая возвращает новую строку из n значений: на месте i в ней стоит значение, противоположное `table[i][i]`. Такая строка отличается от каждой строки таблицы хотя бы в одном месте, а именно на диагонали.',
    'The table `table` is a list of n rows, and each row holds n values `True` or `False`: row i, column j says whether program number i halts on input number j. Write a function `flip_diagonal(table)` that returns a new row of n values: in place i it holds the opposite of `table[i][i]`. Such a row differs from every row of the table in at least one place, namely on the diagonal.',
  ),
  starter: 'def flip_diagonal(table):\n    return []\n\n\nt = [[True, False, True], [False, False, True], [True, True, True]]\nrow = flip_diagonal(t)\nprint(row)\nprint(row in t)\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'flip_diagonal', cases: [{ args: [[[true, false, true], [false, false, true], [true, true, true]]], expect: [false, true, false] }, { args: [[]], expect: [] }, { args: [[[false]]], expect: [true], hidden: true }] },
    { kind: 'property', id: 'random', fn: 'flip_diagonal', ref: DIAG_REF, gen: 'def gen(rng, i):\n    n = rng.randint(1, 7)\n    return [[[rng.random() < 0.5 for _ in range(n)] for _ in range(n)]]\n', count: 30 },
  ],
  pass: [`${DIAG_REF}\nt = [[True, False, True], [False, False, True], [True, True, True]]\nrow = flip_diagonal(t)\nprint(row)\nprint(row in t)\n`, 'def flip_diagonal(table):\n    row = []\n    for i in range(len(table)):\n        row.append(table[i][i] == False)\n    return row\n'],
  fail: ['def flip_diagonal(table):\n    return [not x for x in table[0]]\n', 'def flip_diagonal(table):\n    return [table[i][i] for i in range(len(table))]\n'],
};

// ── 15.4 ──

export const REDUCE: CsTask = {
  id: 'csintro-m15-hello',
  title: bi('Свести остановку к слову hello', 'Reduce halting to the word hello'),
  prompt: bi(
    'Функция `wrap(src)` дописывает к любой программе `src` последнюю строку, которая печатает `hello`, а `exec` запускает получившуюся программу с выключенной обычной печатью. Новая программа печатает `hello` тогда и только тогда, когда `src` останавливается. Запустите пример на остановившейся программе, затем замените её текст на `"while True:\\n    pass"` и подумайте, почему запуск теперь не кончается.',
    'The function `wrap(src)` adds to any program `src` a last line that prints `hello`, and `exec` runs the resulting program with ordinary printing turned off. The new program prints `hello` if and only if `src` halts. Run the example on a program that halts, then replace its text with `"while True:\\n    pass"` and think about why the run now does not end.',
  ),
  starter: 'def wrap(src):\n    return src + "\\n_say(\'hello\')\\n"\n\n\nsrc = "total = 0\\nfor i in range(10):\\n    total = total + i\\nprint(total)"\nprogram = wrap(src)\nprint(program)\nexec(program, {"print": lambda *a, **k: None, "_say": print})\n',
  trace: false,
};

// ── lab 15.L ──

const ANALYSE_REF = 'from halting import run\n\n\ndef analyse(src):\n    if "while" not in src:\n        return "halts"\n    if "break" not in src:\n        return "loops"\n    if run(src, 100000) == "halted":\n        return "halts"\n    return "unknown"\n';

export const LAB_ANALYSE: CsTask = {
  id: 'csintro-m15-lab-analyse',
  title: bi('Цель 1. Приближённый анализатор зависаний', 'Goal 1. An approximate halting analyser'),
  prompt: bi(
    'Напишите функцию `analyse(src)`, которая по тексту программы крошечного языка отвечает строкой `"halts"` (остановится), `"loops"` (зависнет) или `"unknown"` (не знаю). Проверка даст ей 30 программ. Анализатор не имеет права ошибиться ни на одной из них, но на программах без цикла, на циклах без `break` и на коротких обратных отсчётах он должен дать определённый ответ. В этом поможет функция `run(src, steps)` из модуля `halting`: программа, которая остановилась за отведённые шаги, точно останавливается.',
    'Write a function `analyse(src)` that answers, from the text of a program of the tiny language, with the string `"halts"`, `"loops"` or `"unknown"`. The check gives it 30 programs. The analyser may not be wrong on any of them, but on programs without a loop, on loops without `break` and on short countdowns it must give a definite answer. The function `run(src, steps)` from the module `halting` helps: a program that stopped within the given steps certainly halts.',
  ),
  starter: { ru: 'from halting import run\n\n\ndef analyse(src):\n    # верните "halts", "loops" или "unknown"\n    return "unknown"\n\n\nprint(analyse("x = 1\\ny = x + 2\\n"))\n', en: 'from halting import run\n\n\ndef analyse(src):\n    # return "halts", "loops" or "unknown"\n    return "unknown"\n\n\nprint(analyse("x = 1\\ny = x + 2\\n"))\n' },
  tests: [{ kind: 'layer:csintro.halting.analyse', id: 'analyse', fn: 'analyse' } satisfies HaltingTest],
  goals: [{ id: 'analyse', label: bi('Цель 1: анализатор не ошибается ни на одной из 30 программ и даёт определённый ответ на всех программах, где ответ ясен', 'Goal 1: the analyser is wrong on none of the 30 programs and answers on all where the answer is clear'), check: { when: "code.passed has 'csintro-m15-lab-analyse'" } }],
  layers: HALT,
  trace: false,
  pass: [`${ANALYSE_REF}\nprint(analyse("x = 1\\ny = x + 2\\n"))\n`, 'from halting import run\n\n\ndef analyse(src):\n    if run(src, 1000) == "halted":\n        return "halts"\n    if "break" not in src:\n        return "loops"\n    return "unknown"\n'],
  fail: [
    'from halting import run\n\n\ndef analyse(src):\n    if run(src, 1000) == "halted":\n        return "halts"\n    return "loops"\n',
    'def analyse(src):\n    return "unknown"\n',
    'def analyse(src):\n    return "loops" if "while" in src else "halts"\n',
  ],
};

const FOOL_REF = 'from halting import run\n\nCANDIDATES = [\n    "x = 0\\nwhile True:\\n    x = 1 - x\\n    if x == 5:\\n        break\\n",\n    "n = 0\\nwhile True:\\n    n = n + 1\\n    if n == 500:\\n        break\\n",\n]\n\n\ndef fool(analyser):\n    for p in CANDIDATES:\n        truth = "halts" if run(p, 200000) == "halted" else "loops"\n        if analyser(p) != truth:\n            return p\n    return CANDIDATES[0]\n';

const foolTask = (id: string, title: ReturnType<typeof bi>, pick?: number[], goal?: ReturnType<typeof bi>): CsTask => ({
  id,
  title,
  prompt: bi(
    'В модуле `halting` есть пять наивных анализаторов зависаний (`ANALYSERS`), и у каждого своё правило; `help(analyser)` печатает его правило. Проверка выберет для вас один из них и передаст его функции `fool(analyser)`. Напишите `fool` так, чтобы она вернула текст программы крошечного языка, на которой этот анализатор ошибается. Зависающая программа должна ходить по кругу, возвращаясь в уже пройденное состояние, а останавливающаяся программа должна остановиться за 200 000 шагов: так проверка узнаёт верный ответ. Внутри `fool` можно вызывать `analyser(src)`, так же как `trouble` из урока 15.2 спрашивала предсказателя.',
    'The module `halting` has five naive halting analysers (`ANALYSERS`), each with its own rule; `help(analyser)` prints its rule. The check chooses one of them for you and passes it to the function `fool(analyser)`. Write `fool` so that it returns the text of a program of the tiny language on which this analyser is wrong. A looping program must go round in a circle, coming back to a state it has already been in, and a halting one must halt within 200,000 steps: this is how the check learns the right answer. You may call `analyser(src)` inside `fool`, just as `trouble` in lesson 15.2 asked the predictor.',
  ),
  starter: 'from halting import ANALYSERS, run\n\n\ndef fool(analyser):\n    return "x = 1\\n"\n\n\nfor a in ANALYSERS:\n    print(a.__name__, a(fool(a)))\n',
  tests: [{ kind: 'layer:csintro.halting.fool', id: 'fool', fn: 'fool', ...(pick ? { pick } : {}) } satisfies HaltingTest],
  ...(goal ? { goals: [{ id: 'fool', label: goal, check: { when: `code.passed has '${id}'` } }] } : {}),
  layers: HALT,
  trace: false,
  pass: [FOOL_REF],
  fail: ['def fool(analyser):\n    return "x = 1\\ny = x * 3\\n"\n', 'def fool(analyser):\n    return 42\n', 'def fool(analyser):\n    return "x = 0\\nwhile True:\\n    x = x + 1\\n"\n'],
});

export const LAB_FOOL = foolTask('csintro-m15-lab-fool', bi('Цель 2. Программа, на которой анализатор ошибается', 'Goal 2. A program on which the analyser is wrong'), undefined, bi('Цель 2: доставшийся вам анализатор ошибается на вашей программе', 'Goal 2: the analyser you got is wrong on your program'));

// ── the module exam ──

export const EX_FOOL_A = foolTask('csintro-m15-ex-fool-a', bi('Обмануть анализатор', 'Fool the analyser'), [0, 1, 2]);
export const EX_FOOL_B = foolTask('csintro-m15-ex-fool-b', bi('Обмануть анализатор', 'Fool the analyser'), [3, 4]);

export const M15_TASK_LIST: CsTask[] = [DECIDE, TROUBLE, WAIT, DIAG, REDUCE, LAB_ANALYSE, LAB_FOOL, EX_FOOL_A, EX_FOOL_B];
