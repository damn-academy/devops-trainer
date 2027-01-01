// Code tasks of module 20 «Языки и трансляция»: the editors of lessons
// 20.1–20.4, the calculator lab, the module exam and the placement check.
// A token is a string ('12', '+', '('); a tree is an int or a tuple
// (sign, left, right), the shape the parser of lesson 20.2 builds. Programs
// for the toy computer are judged by the layer csintro.toycpu
// (toycpu-layer.ts), which runs them on the engine of module 17.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';
import type { CompileTest } from './toycpu-layer';

const TOY = ['csintro.toycpu'];
const tup = (...xs: unknown[]) => ({ $tuple: xs }) as never;

// ── Shared Python ──

export const TOKENS_REF = `def tokens(text):
    out = []
    number = ''
    for ch in text:
        if ch.isdigit():
            number += ch
            continue
        if number:
            out.append(number)
            number = ''
        if ch in '+-*/()':
            out.append(ch)
    if number:
        out.append(number)
    return out
`;

export const PARSE_REF = `def parse(toks):
    toks = list(toks)

    def peek():
        return toks[0] if toks else None

    def factor():
        tok = toks.pop(0)
        if tok == '(':
            node = expr()
            toks.pop(0)
            return node
        return int(tok)

    def term():
        node = factor()
        while peek() in ('*', '/'):
            op = toks.pop(0)
            node = (op, node, factor())
        return node

    def expr():
        node = term()
        while peek() in ('+', '-'):
            op = toks.pop(0)
            node = (op, node, term())
        return node

    return expr()
`;

export const EVAL_REF = `def evaluate(tree):
    if isinstance(tree, int):
        return tree
    op, left, right = tree
    a = evaluate(left)
    b = evaluate(right)
    if op == '+':
        return a + b
    if op == '-':
        return a - b
    if op == '*':
        return a * b
    return a / b
`;

/** A random expression text, the same shape as randomExpr in core.ts. */
const EXPR_TEXT = `def expr_text(rng, k, signs, lo, hi):
    if k == 1:
        return str(rng.randint(lo, hi))
    left = rng.randint(1, k - 1)
    a = expr_text(rng, left, signs, lo, hi)
    b = expr_text(rng, k - left, signs, lo, hi)
    op = rng.choice(signs)
    if k - left > 1 and rng.random() < 0.6:
        b = '(' + b + ')'
    if left > 1 and rng.random() < 0.3:
        a = '(' + a + ')'
    sp = ' ' if rng.random() < 0.5 else ''
    return a + sp + op + sp + b
`;

/** A random tree in the parser's shape. */
const TREE = `def tree(rng, k, signs):
    if k == 1:
        return rng.randint(0, 12)
    left = rng.randint(1, k - 1)
    return (rng.choice(signs), tree(rng, left, signs), tree(rng, k - left, signs))
`;

// ── 20.1 ──

export const SEMANTICS_PLAY: CsTask = {
  id: 'csintro-m20-semantics',
  title: bi('Одна запись, разные значения', 'One notation, different meanings'),
  prompt: bi(
    'Запустите программу и сравните три строки вывода с тем, что напечатала бы программа на C из текста урока: там `7 / 2` даёт 3, а `-7 / 2` даёт −3.',
    'Run the program and compare the three lines of output with what the C program from the lesson text would print: there `7 / 2` gives 3, and `-7 / 2` gives −3.'),
  starter: 'print(7 / 2)\nprint(7 // 2)\nprint(-7 // 2)\n',
};

const CDIV_REF = 'def c_div(a, b):\n    q = abs(a) // abs(b)\n    if (a < 0) != (b < 0):\n        q = -q\n    return q\n';

export const CDIV: CsTask = {
  id: 'csintro-m20-cdiv',
  title: bi('Деление, как в C', 'Division as in C'),
  prompt: bi(
    'В C деление целых чисел отбрасывает дробную часть, то есть округляет частное к нулю: `7 / 2` равно 3, а `-7 / 2` равно −3. В Python `//` округляет вниз, и `-7 // 2` равно −4. Напишите функцию `c_div(a, b)`, которая делит целые числа по правилу C. Делитель никогда не равен нулю.',
    'In C, division of integers drops the fractional part, that is, it rounds the quotient towards zero: `7 / 2` is 3, and `-7 / 2` is −3. In Python `//` rounds down, and `-7 // 2` is −4. Write a function `c_div(a, b)` that divides integers by the C rule. The divisor is never zero.'),
  starter: 'def c_div(a, b):\n    ...\n\n\nprint(c_div(7, 2), c_div(-7, 2), c_div(7, -2))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'c_div', cases: [{ args: [7, 2], expect: 3 }, { args: [-7, 2], expect: -3 }, { args: [7, -2], expect: -3 }, { args: [-8, -2], expect: 4 }, { args: [0, 5], expect: 0 }] },
    { kind: 'property', id: 'random', fn: 'c_div', ref: CDIV_REF, gen: 'def gen(rng, i):\n    b = rng.choice([x for x in range(-12, 13) if x != 0])\n    return [rng.randint(-200, 200), b]\n', count: 80 },
  ],
  pass: [CDIV_REF, 'def c_div(a, b):\n    return int(a / b)\n'],
  fail: ['def c_div(a, b):\n    return a // b\n', 'def c_div(a, b):\n    return round(a / b)\n'],
};

// ── 20.2 ──

export const TOKENS: CsTask = {
  id: 'csintro-m20-tokens',
  title: bi('Лексический анализатор', 'A tokenizer'),
  prompt: bi(
    'Напишите функцию `tokens(text)`, которая режет арифметическое выражение на лексемы и возвращает их списком строк: числа из нескольких цифр остаются одной лексемой, знаки `+ - * /` и скобки становятся отдельными лексемами, а пробелы пропускаются. Для `"12+3 * (4-1)"` ответ `[\'12\', \'+\', \'3\', \'*\', \'(\', \'4\', \'-\', \'1\', \')\']`. Устройте функцию как автомат из модели: переменная `number` хранит цифры начатого числа, и пока она не пуста, автомат находится в состоянии «внутри числа».',
    'Write a function `tokens(text)` that cuts an arithmetic expression into tokens and returns them as a list of strings: numbers of several digits stay one token, the signs `+ - * /` and brackets become separate tokens, and spaces are skipped. For `"12+3 * (4-1)"` the answer is `[\'12\', \'+\', \'3\', \'*\', \'(\', \'4\', \'-\', \'1\', \')\']`. Build the function like the automaton of the model: the variable `number` keeps the digits of a number already begun, and while it is not empty, the automaton is in the state “inside a number”.'),
  starter: "def tokens(text):\n    out = []\n    number = ''\n    for ch in text:\n        ...\n    return out\n\n\nprint(tokens('12+3 * (4-1)'))\n",
  tests: [
    { kind: 'values', id: 'example', fn: 'tokens', cases: [{ args: ['12+3 * (4-1)'], expect: ['12', '+', '3', '*', '(', '4', '-', '1', ')'] }, { args: ['7'], expect: ['7'] }, { args: [' 100 / 25 '], expect: ['100', '/', '25'] }] },
    { kind: 'property', id: 'random', fn: 'tokens', ref: TOKENS_REF, gen: `${EXPR_TEXT}\ndef gen(rng, i):\n    return [expr_text(rng, rng.randint(1, 6), '+-*/', 0, 400)]\n`, count: 80 },
  ],
  pass: [TOKENS_REF],
  fail: [
    "def tokens(text):\n    return [ch for ch in text if ch != ' ']\n",
    "def tokens(text):\n    out = []\n    number = ''\n    for ch in text:\n        if ch.isdigit():\n            number += ch\n            continue\n        if number:\n            out.append(number)\n            number = ''\n        if ch in '+-*/()':\n            out.append(ch)\n    return out\n",
  ],
};

const PARSE_STARTER = {
  ru: "def parse(toks):\n    toks = list(toks)\n\n    def peek():\n        return toks[0] if toks else None\n\n    def factor():\n        tok = toks.pop(0)\n        if tok == '(':\n            node = expr()\n            toks.pop(0)          # закрывающая скобка\n            return node\n        return int(tok)\n\n    def term():\n        node = factor()\n        # пока следующая лексема * или /: снять её, прочитать\n        # следующий множитель и собрать кортеж (знак, node, множитель)\n        ...\n        return node\n\n    def expr():\n        node = term()\n        while peek() in ('+', '-'):\n            op = toks.pop(0)\n            node = (op, node, term())\n        return node\n\n    return expr()\n\n\nprint(parse(['2', '+', '3', '*', '4']))\nprint(parse(['8', '/', '4', '/', '2']))\n",
  en: "def parse(toks):\n    toks = list(toks)\n\n    def peek():\n        return toks[0] if toks else None\n\n    def factor():\n        tok = toks.pop(0)\n        if tok == '(':\n            node = expr()\n            toks.pop(0)          # the closing bracket\n            return node\n        return int(tok)\n\n    def term():\n        node = factor()\n        # while the following token is * or /: take it off, read the next\n        # factor and build the tuple (sign, node, factor)\n        ...\n        return node\n\n    def expr():\n        node = term()\n        while peek() in ('+', '-'):\n            op = toks.pop(0)\n            node = (op, node, term())\n        return node\n\n    return expr()\n\n\nprint(parse(['2', '+', '3', '*', '4']))\nprint(parse(['8', '/', '4', '/', '2']))\n",
};

export const PARSE: CsTask = {
  id: 'csintro-m20-parse',
  title: bi('Рекурсивный разборщик', 'A recursive parser'),
  prompt: bi(
    'В заготовке разборщик по грамматике урока: `expr` собирает слагаемые через `+` и `-`, `factor` читает число или выражение в скобках. Допишите `term`, который собирает множители через `*` и `/`, так же как `expr` собирает слагаемые. Дерево записывается кортежами: `parse([\'2\', \'+\', \'3\', \'*\', \'4\'])` даёт `(\'+\', 2, (\'*\', 3, 4))`, а `8 / 4 / 2` даёт `(\'/\', (\'/\', 8, 4), 2)`, потому что одинаковые знаки собираются слева направо.',
    'The starter holds a parser by the lesson’s grammar: `expr` collects terms joined by `+` and `-`, and `factor` reads a number or an expression in brackets. Finish `term`, which collects factors joined by `*` and `/`, the same way `expr` collects terms. The tree is written with tuples: `parse([\'2\', \'+\', \'3\', \'*\', \'4\'])` gives `(\'+\', 2, (\'*\', 3, 4))`, and `8 / 4 / 2` gives `(\'/\', (\'/\', 8, 4), 2)`, because equal signs are collected from left to right.'),
  starter: PARSE_STARTER,
  tests: [
    { kind: 'values', id: 'example', fn: 'parse', cases: [
      { args: [['2', '+', '3', '*', '4']], expect: tup('+', 2, tup('*', 3, 4)) },
      { args: [['8', '/', '4', '/', '2']], expect: tup('/', tup('/', 8, 4), 2) },
      { args: [['(', '2', '+', '3', ')', '*', '4']], expect: tup('*', tup('+', 2, 3), 4) },
    ] },
    { kind: 'property', id: 'random', fn: 'parse', ref: PARSE_REF, gen: `${EXPR_TEXT}\n${TOKENS_REF}\ndef gen(rng, i):\n    return [tokens(expr_text(rng, rng.randint(2, 6), '+-*/', 0, 30))]\n`, count: 80 },
  ],
  pass: [PARSE_REF],
  fail: [
    PARSE_REF.replace("        while peek() in ('*', '/'):\n            op = toks.pop(0)\n            node = (op, node, factor())\n", ''),
    PARSE_REF.replace("        while peek() in ('*', '/'):\n            op = toks.pop(0)\n            node = (op, node, factor())\n", "        if peek() in ('*', '/'):\n            op = toks.pop(0)\n            node = (op, node, term())\n"),
  ],
};

// ── 20.3 ──

const EVAL_STARTER = "def evaluate(tree):\n    if isinstance(tree, int):\n        return tree\n    op, left, right = tree\n    ...\n\n\nprint(evaluate(('+', 2, ('*', 3, ('-', 4, 1)))))\n";

export const EVALUATE: CsTask = {
  id: 'csintro-m20-evaluate',
  title: bi('Интерпретатор дерева', 'A tree interpreter'),
  prompt: bi(
    'Напишите функцию `evaluate(tree)`, которая вычисляет дерево разбора: число равно самому себе, а у кортежа `(знак, левое, правое)` нужно вычислить оба поддерева и применить к результатам знак `+`, `-`, `*` или `/`. Деление обычное, как `/` в Python. Для дерева выражения `2 + 3 * (4 - 1)` ответ 11.',
    'Write a function `evaluate(tree)` that computes a parse tree: a number equals itself, and for a tuple `(sign, left, right)` both subtrees must be computed and the sign `+`, `-`, `*` or `/` applied to the results. Division is ordinary, like `/` in Python. For the tree of the expression `2 + 3 * (4 - 1)` the answer is 11.'),
  starter: EVAL_STARTER,
  tests: [
    { kind: 'values', id: 'example', fn: 'evaluate', cases: [{ args: [tup('+', 2, tup('*', 3, tup('-', 4, 1)))], expect: 11 }, { args: [7], expect: 7 }, { args: [tup('-', tup('-', 8, 3), 2)], expect: 3 }] },
    { kind: 'property', id: 'random', fn: 'evaluate', ref: EVAL_REF, gen: `${TREE}\ndef gen(rng, i):\n    while True:\n        t = tree(rng, rng.randint(1, 7), '+-*/')\n        try:\n            evaluate_ref(t)\n            return [t]\n        except ZeroDivisionError:\n            pass\n\n${EVAL_REF.replace(/evaluate/g, 'evaluate_ref')}`, count: 80, compare: { close: { rel: 1e-9, abs: 1e-9 } } },
    { kind: 'structure', id: 'recursive', rules: [{ rule: 'recursion', fn: 'evaluate', say: bi('Функция `evaluate` должна вызывать сама себя для поддеревьев: так интерпретатор обходит дерево любой глубины.', 'The function `evaluate` has to call itself on the subtrees: that is how the interpreter walks a tree of any depth.') }] },
  ],
  pass: [EVAL_REF],
  fail: [
    EVAL_REF.replace('return a - b', 'return b - a'),
    "def evaluate(tree):\n    if isinstance(tree, int):\n        return tree\n    op, left, right = tree\n    a = evaluate(left)\n    b = evaluate(right)\n    if op == '+':\n        return a + b\n    if op == '-':\n        return a - b\n    if op == '*':\n        return a * b\n    return a // b\n",
  ],
};

export const DIS_PLAY: CsTask = {
  id: 'csintro-m20-dis',
  title: bi('Байт-код CPython', 'CPython bytecode'),
  prompt: bi(
    'Модуль `dis` показывает байт-код, в который CPython перевёл выражение. Запустите программу, найдите в выводе команды, которые складывают и умножают (`BINARY_OP` со знаком в скобках), и проверьте, в каком порядке они идут. Потом поменяйте выражение на `(price + count) * 2` и сравните.',
    'The module `dis` shows the bytecode into which CPython has translated an expression. Run the program, find the instructions that add and multiply in the output (`BINARY_OP` with the sign in brackets) and check in which order they come. Then change the expression to `(price + count) * 2` and compare.'),
  starter: "import dis\n\ndis.dis('price + count * 2')\n",
};

const GEN_STARTER = (ru: boolean) => `import toycpu

${TOKENS_REF}
${PARSE_REF}
def compile_expr(text):
    tree = parse(tokens(text))
    code = []
    data = {}

    def cell(n):
        ${ru ? '# метка ячейки данных, в которой лежит число n' : '# the label of a data cell that holds the number n'}
        data['c' + str(n)] = n
        return 'c' + str(n)

    def gen(node):
        ${ru ? '# node — число или кортеж (знак, левое, правое),\n        # у которого правая часть всегда число' : '# node is a number or a tuple (sign, left, right)\n        # whose right part is always a number'}
        ...

    gen(tree)
    code += ['STORE result', 'HALT']
    for name, value in data.items():
        code.append(name + ': DATA ' + str(value))
    code.append('result: DATA 0')
    return '\\n'.join(code)


program = compile_expr('7 + 5 - 3')
print(program)
print(${ru ? "'в ячейке result:'" : "'in the cell result:'"}, toycpu.run(program)['result'])
`;

const GEN_BODY = "        if isinstance(node, int):\n            code.append('LOAD ' + cell(node))\n            return\n        op, left, right = node\n        gen(left)\n        if op == '+':\n            code.append('ADD ' + cell(right))\n        else:\n            code.append('SUB ' + cell(right))\n";

const SUM_REF = GEN_STARTER(false).replace("        # node is a number or a tuple (sign, left, right)\n        # whose right part is always a number\n        ...\n", GEN_BODY);

export const COMPILE_SUM: CsTask = {
  id: 'csintro-m20-compile-sum',
  title: bi('Компилятор сумм и разностей', 'A compiler of sums and differences'),
  prompt: bi(
    'Допишите функцию `gen` компилятора: она обходит дерево выражения из чисел, `+` и `-` без скобок и добавляет в список `code` команды игрушечного компьютера. Для числа это `LOAD` ячейки с этим числом, а для узла сначала команды левой части, а затем `ADD` или `SUB` ячейки с правым числом. Ячейки данных заводит готовая функция `cell(n)`, а конец программы уже дописан: результат попадает в ячейку `result`. Модуль `toycpu` выполняет программу на игрушечном компьютере, и проверка тоже запустит её на нём для 25 выражений.',
    'Finish the compiler’s function `gen`: it walks the tree of an expression made of numbers, `+` and `-` without brackets and appends instructions of the toy computer to the list `code`. For a number that is `LOAD` of the cell with this number, and for a node it is first the instructions of the left part and then `ADD` or `SUB` of the cell with the right number. The ready function `cell(n)` creates the data cells, and the end of the program is already written: the result goes into the cell `result`. The module `toycpu` runs the program on the toy computer, and the check runs it there too, for 25 expressions.'),
  starter: { ru: GEN_STARTER(true), en: GEN_STARTER(false) },
  tests: [{ kind: 'layer:csintro.toycpu.compile', id: 'sums', count: 25, terms: [1, 5], lo: 0, hi: 60, parens: false, examples: ['7 + 5 - 3', '42'] } satisfies CompileTest],
  layers: TOY,
  pass: [SUM_REF],
  fail: [
    SUM_REF.replace("            code.append('SUB ' + cell(right))\n", "            code.append('ADD ' + cell(right))\n"),
    SUM_REF.replace("        gen(left)\n        if op == '+':", "        if op == '+':").replace("            code.append('SUB ' + cell(right))\n", "            code.append('SUB ' + cell(right))\n        gen(left)\n"),
  ],
};

// ── 20.4 ──

export const PARADIGMS_PLAY: CsTask = {
  id: 'csintro-m20-paradigms',
  title: bi('Три стиля в одном языке', 'Three styles in one language'),
  prompt: bi(
    'Все три части программы считают стоимость товаров на полке. Запустите программу и убедитесь, что три числа совпадают, а потом добавьте в список четвёртый товар и посмотрите, какую из частей пришлось менять.',
    'All three parts of the program compute the value of the goods on a shelf. Run the program and make sure the three numbers are the same, then add a fourth item to the list and see which of the parts had to be changed.'),
  starter: {
    ru: "shelf = [('мука', 3, 120), ('соль', 5, 40), ('масло', 2, 310)]\n\n# императивный стиль: команды меняют переменную total\ntotal = 0\nfor name, count, price in shelf:\n    total = total + count * price\nprint(total)\n\n# функциональный стиль: значение собирается из функций, ничего не меняется\nprint(sum(map(lambda item: item[1] * item[2], shelf)))\n\n\n# объектный стиль: у каждого товара свой метод\nclass Item:\n    def __init__(self, name, count, price):\n        self.name = name\n        self.count = count\n        self.price = price\n\n    def value(self):\n        return self.count * self.price\n\n\nitems = [Item(*row) for row in shelf]\nprint(sum(item.value() for item in items))\n",
    en: "shelf = [('flour', 3, 120), ('salt', 5, 40), ('oil', 2, 310)]\n\n# imperative style: commands change the variable total\ntotal = 0\nfor name, count, price in shelf:\n    total = total + count * price\nprint(total)\n\n# functional style: the value is built from functions, nothing changes\nprint(sum(map(lambda item: item[1] * item[2], shelf)))\n\n\n# object-oriented style: each item has its own method\nclass Item:\n    def __init__(self, name, count, price):\n        self.name = name\n        self.count = count\n        self.price = price\n\n    def value(self):\n        return self.count * self.price\n\n\nitems = [Item(*row) for row in shelf]\nprint(sum(item.value() for item in items))\n",
  },
};

const FUNC_REF = 'def heavy_total(shelf, limit):\n    return sum(map(lambda item: item[1] * item[2], filter(lambda item: item[2] > limit, shelf)))\n';

export const FUNCTIONAL: CsTask = {
  id: 'csintro-m20-functional',
  title: bi('Без изменяемых переменных', 'Without changing variables'),
  prompt: bi(
    'Функция `heavy_total(shelf, limit)` получает список товаров `(название, количество, цена)` и считает стоимость только тех, чья цена больше `limit`. В заготовке она написана в императивном стиле. Перепишите её в функциональном: без циклов и без переменной, которая накапливает сумму, из `sum`, `map`, `filter` и `lambda` или из генератора внутри `sum`. Проверка сравнит ответы на 60 случайных полках и убедится, что в функции нет цикла `for` или `while`.',
    'The function `heavy_total(shelf, limit)` gets a list of goods `(name, count, price)` and computes the value of only those whose price is greater than `limit`. In the starter it is written in the imperative style. Rewrite it in the functional style: without loops and without a variable that accumulates the sum, from `sum`, `map`, `filter` and `lambda` or from a generator inside `sum`. The check compares the answers on 60 random shelves and makes sure the function has no `for` or `while` loop.'),
  starter: "def heavy_total(shelf, limit):\n    total = 0\n    for name, count, price in shelf:\n        if price > limit:\n            total = total + count * price\n    return total\n\n\nprint(heavy_total([('a', 3, 120), ('b', 5, 40), ('c', 2, 310)], 100))\n",
  tests: [
    { kind: 'values', id: 'example', fn: 'heavy_total', cases: [{ args: [[['a', 3, 120], ['b', 5, 40], ['c', 2, 310]], 100], expect: 980 }, { args: [[], 10], expect: 0 }, { args: [[['a', 2, 100], ['b', 1, 150]], 100], expect: 150 }] },
    { kind: 'property', id: 'random', fn: 'heavy_total', ref: FUNC_REF, gen: "def gen(rng, i):\n    shelf = [(rng.choice('abcdefg'), rng.randint(0, 9), rng.randint(1, 400)) for _ in range(rng.randint(0, 8))]\n    return [shelf, rng.randint(0, 300)]\n", count: 60 },
    { kind: 'structure', id: 'noloop', rules: [{ rule: 'loop', must: false, fn: 'heavy_total', say: bi('В функциональном стиле нет циклов `for` и `while`: сумму собирают `sum` и `map` или генератор внутри `sum`.', 'The functional style has no `for` or `while` loops: the sum is built by `sum` and `map` or by a generator inside `sum`.') }] },
  ],
  pass: [FUNC_REF, 'def heavy_total(shelf, limit):\n    return sum(count * price for name, count, price in shelf if price > limit)\n'],
  fail: [
    "def heavy_total(shelf, limit):\n    total = 0\n    for name, count, price in shelf:\n        if price > limit:\n            total = total + count * price\n    return total\n",
    'def heavy_total(shelf, limit):\n    return sum(map(lambda item: item[1] * item[2], filter(lambda item: item[2] >= limit, shelf)))\n',
  ],
};

// ── Lab 20.L ──

const CALC_STARTER = {
  ru: "# Перенесите сюда свои функции из уроков 20.2 и 20.3\n# и допишите то, чего не хватает.\n\ndef tokens(text):\n    ...\n\n\ndef parse(toks):\n    ...\n\n\ndef evaluate(tree):\n    ...\n\n\ndef calc(text):\n    return evaluate(parse(tokens(text)))\n\n\nprint(calc('2 + 3 * (4 - 1)'))\nprint(calc('20 / 4 / 5'))\n",
  en: "# Bring your functions from lessons 20.2 and 20.3 here\n# and add what is missing.\n\ndef tokens(text):\n    ...\n\n\ndef parse(toks):\n    ...\n\n\ndef evaluate(tree):\n    ...\n\n\ndef calc(text):\n    return evaluate(parse(tokens(text)))\n\n\nprint(calc('2 + 3 * (4 - 1)'))\nprint(calc('20 / 4 / 5'))\n",
};

const CALC_REF = `${TOKENS_REF}\n${PARSE_REF}\n${EVAL_REF}\ndef calc(text):\n    return evaluate(parse(tokens(text)))\n`;

export const CALC_GEN = `${EXPR_TEXT}\ndef gen(rng, i):\n    while True:\n        s = expr_text(rng, rng.randint(1, 7), '+-*/', 0, 20)\n        try:\n            eval(s)\n            return [s]\n        except ZeroDivisionError:\n            pass\n`;

export const LAB_CALC: CsTask = {
  id: 'csintro-m20-lab-calc',
  title: bi('Калькулятор', 'The calculator'),
  prompt: bi(
    'Соберите калькулятор `calc(text)`: лексический анализатор, разборщик и интерпретатор дерева. Выражения состоят из целых чисел, знаков `+ - * /` и скобок, деление обычное. Проверка подаст вашей функции 100 случайных выражений и сравнит ответы с тем, что вычисляет сам Python функцией `eval` на тех же строках.',
    'Assemble the calculator `calc(text)`: the tokenizer, the parser and the tree interpreter. Expressions consist of integers, the signs `+ - * /` and brackets, and division is ordinary. The check gives your function 100 random expressions and compares the answers with what Python itself computes with the function `eval` on the same strings.'),
  starter: CALC_STARTER,
  tests: [
    { kind: 'values', id: 'example', fn: 'calc', cases: [{ args: ['2 + 3 * (4 - 1)'], expect: 11 }, { args: ['20 / 4 / 5'], expect: 1 }, { args: ['8 - 3 - 2'], expect: 3 }], compare: { close: { rel: 1e-9, abs: 1e-9 } } },
    { kind: 'property', id: 'eval', fn: 'calc', ref: 'def calc(text):\n    return eval(text)\n', gen: CALC_GEN, count: 100, compare: { close: { rel: 1e-9, abs: 1e-9 } } },
  ],
  goals: [{ id: 'calc', label: bi('Цель 1: калькулятор совпадает с `eval` на 100 случайных выражениях', 'Goal 1: the calculator matches `eval` on 100 random expressions'), check: { when: 'code.tasks[id=csintro-m20-lab-calc].tests[id=eval].pass = true' } }],
  pass: [CALC_REF],
  fail: [
    'def calc(text):\n    tokens = text.replace(" ", "")\n    result = 0\n    sign = 1\n    number = ""\n    for ch in tokens + "+":\n        if ch.isdigit():\n            number += ch\n        else:\n            result += sign * int(number or 0)\n            number = ""\n            sign = -1 if ch == "-" else 1\n    return result\n',
    CALC_REF.replace("        while peek() in ('*', '/'):\n            op = toks.pop(0)\n            node = (op, node, factor())\n", "        if peek() in ('*', '/'):\n            op = toks.pop(0)\n            node = (op, node, term())\n"),
  ],
};

const LAB_COMPILE_STARTER = (ru: boolean) => `import toycpu

${TOKENS_REF}
${PARSE_REF}
def compile_expr(text):
    tree = parse(tokens(text))
    code = []
    data = {}

    def cell(n):
        data['c' + str(n)] = n
        return 'c' + str(n)

    def gen(node, depth):
        ${ru ? '# depth — сколько временных ячеек t0, t1, … уже заняты\n        # внешними узлами; свободна ячейка с номером depth' : '# depth is how many temporary cells t0, t1, … are already\n        # taken by outer nodes; the cell numbered depth is free'}
        ...

    gen(tree, 0)
    code += ['STORE result', 'HALT']
    for name, value in data.items():
        code.append(name + ': DATA ' + str(value))
    code.append('result: DATA 0')
    return '\\n'.join(code)


program = compile_expr('50 - (20 - 5)')
print(program)
print(toycpu.run(program)['result'])
`;

const LAB_GEN_BODY = "        if isinstance(node, int):\n            code.append('LOAD ' + cell(node))\n            return\n        op, left, right = node\n        name = 'ADD' if op == '+' else 'SUB'\n        if isinstance(right, int):\n            gen(left, depth)\n            code.append(name + ' ' + cell(right))\n            return\n        temp = 't' + str(depth)\n        data[temp] = 0\n        gen(right, depth)\n        code.append('STORE ' + temp)\n        gen(left, depth + 1)\n        code.append(name + ' ' + temp)\n";

const LAB_COMPILE_REF = LAB_COMPILE_STARTER(false).replace("        # depth is how many temporary cells t0, t1, … are already\n        # taken by outer nodes; the cell numbered depth is free\n        ...\n", LAB_GEN_BODY);

export const LAB_COMPILE: CsTask = {
  id: 'csintro-m20-lab-compile',
  title: bi('Компилятор для игрушечного компьютера', 'A compiler for the toy computer'),
  prompt: bi(
    'Теперь в выражениях есть скобки, и правая часть узла может оказаться целым поддеревом, например в `50 - (20 - 5)`. У игрушечного компьютера один аккумулятор, поэтому значение правого поддерева нужно сначала вычислить и сохранить во временную ячейку, затем вычислить левую часть и прибавить или вычесть временную ячейку. Допишите `gen(node, depth)`. Проверка скомпилирует 30 случайных выражений из чисел от 0 до 100 со знаками `+`, `-` и скобками, запустит каждую программу на игрушечном компьютере модуля 17 и сравнит число в ячейке `result` со значением выражения. Все программы должны поместиться в 32 ячейки.',
    'Now the expressions have brackets, and the right part of a node may be a whole subtree, as in `50 - (20 - 5)`. The toy computer has one accumulator, so the value of the right subtree has to be computed first and saved in a temporary cell, then the left part computed and the temporary cell added or subtracted. Finish `gen(node, depth)`. The check compiles 30 random expressions of numbers from 0 to 100 with the signs `+`, `-` and brackets, runs each program on the toy computer of module 17 and compares the number in the cell `result` with the value of the expression. Every program has to fit in 32 cells.'),
  starter: { ru: LAB_COMPILE_STARTER(true), en: LAB_COMPILE_STARTER(false) },
  tests: [{ kind: 'layer:csintro.toycpu.compile', id: 'toy', count: 30, terms: [2, 5], lo: 0, hi: 100, parens: true, examples: ['50 - (20 - 5)', '9 - (8 - (7 - 6))', '(60 - (30 - 10)) - (40 - 25)'] } satisfies CompileTest],
  layers: TOY,
  goals: [{ id: 'compile', label: bi('Цель 2: программы для игрушечного компьютера дают верный результат на 30 выражениях', 'Goal 2: the programs for the toy computer give the right result on 30 expressions'), check: { when: 'code.tasks[id=csintro-m20-lab-compile].tests[id=toy].pass = true' } }],
  pass: [LAB_COMPILE_REF],
  fail: [
    SUM_REF,
    LAB_COMPILE_REF.replace("        gen(left, depth + 1)\n", "        gen(left, depth)\n"),
  ],
};

// ── Exam ──

const POSTFIX_REF = "def postfix(tree):\n    if isinstance(tree, int):\n        return [str(tree)]\n    op, left, right = tree\n    return postfix(left) + postfix(right) + [op]\n";

export const EXAM_POSTFIX: CsTask = {
  id: 'csintro-m20-exam-postfix',
  title: bi('Обратная польская запись', 'Reverse Polish notation'),
  prompt: bi(
    'Стековые машины, например виртуальная машина CPython, выполняют выражение в обратной польской записи: сначала оба операнда, потом знак. Дерево `(\'+\', 2, (\'*\', 3, 4))` записывается как `[\'2\', \'3\', \'4\', \'*\', \'+\']`. Напишите `postfix(tree)`, которая переводит дерево разбора в такой список строк.',
    'Stack machines, such as the CPython virtual machine, carry out an expression in reverse Polish notation: both operands first, then the sign. The tree `(\'+\', 2, (\'*\', 3, 4))` is written as `[\'2\', \'3\', \'4\', \'*\', \'+\']`. Write `postfix(tree)`, which translates a parse tree into such a list of strings.'),
  starter: 'def postfix(tree):\n    ...\n\n\nprint(postfix((\'+\', 2, (\'*\', 3, 4))))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'postfix', cases: [{ args: [tup('+', 2, tup('*', 3, 4))], expect: ['2', '3', '4', '*', '+'] }, { args: [5], expect: ['5'] }] },
    { kind: 'property', id: 'random', fn: 'postfix', ref: POSTFIX_REF, gen: `${TREE}\ndef gen(rng, i):\n    return [tree(rng, rng.randint(1, 7), '+-*/')]\n`, count: 60 },
  ],
  pass: [POSTFIX_REF],
  fail: ["def postfix(tree):\n    if isinstance(tree, int):\n        return [str(tree)]\n    op, left, right = tree\n    return [op] + postfix(left) + postfix(right)\n", "def postfix(tree):\n    if isinstance(tree, int):\n        return [str(tree)]\n    op, left, right = tree\n    return postfix(right) + postfix(left) + [op]\n"],
};

const STACK_REF = "def run_postfix(items):\n    stack = []\n    for x in items:\n        if x in '+-*/':\n            b = stack.pop()\n            a = stack.pop()\n            if x == '+':\n                stack.append(a + b)\n            elif x == '-':\n                stack.append(a - b)\n            elif x == '*':\n                stack.append(a * b)\n            else:\n                stack.append(a / b)\n        else:\n            stack.append(int(x))\n    return stack.pop()\n";

export const EXAM_STACK: CsTask = {
  id: 'csintro-m20-exam-stack',
  title: bi('Стековая машина', 'A stack machine'),
  prompt: bi(
    'Напишите `run_postfix(items)`, которая выполняет выражение в обратной польской записи, как стековая машина: число кладётся на стек, а знак снимает два верхних числа, применяется к ним и кладёт результат обратно. Верхнее число стека — правый операнд. `run_postfix([\'8\', \'2\', \'-\', \'3\', \'*\'])` равно 18. Деление обычное.',
    'Write `run_postfix(items)`, which carries out an expression in reverse Polish notation the way a stack machine does: a number is pushed onto the stack, and a sign pops the two top numbers, is applied to them and pushes the result back. The top number of the stack is the right operand. `run_postfix([\'8\', \'2\', \'-\', \'3\', \'*\'])` equals 18. Division is ordinary.'),
  starter: 'def run_postfix(items):\n    stack = []\n    ...\n\n\nprint(run_postfix([\'8\', \'2\', \'-\', \'3\', \'*\']))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'run_postfix', cases: [{ args: [['8', '2', '-', '3', '*']], expect: 18 }, { args: [['7']], expect: 7 }] },
    { kind: 'property', id: 'random', fn: 'run_postfix', ref: STACK_REF, gen: `${TREE}\n${POSTFIX_REF}\n${EVAL_REF}\ndef gen(rng, i):\n    while True:\n        t = tree(rng, rng.randint(1, 7), '+-*/')\n        try:\n            evaluate(t)\n            return [postfix(t)]\n        except ZeroDivisionError:\n            pass\n`, count: 60, compare: { close: { rel: 1e-9, abs: 1e-9 } } },
  ],
  pass: [STACK_REF],
  fail: [STACK_REF.replace('            b = stack.pop()\n            a = stack.pop()\n', '            a = stack.pop()\n            b = stack.pop()\n')],
};

const AST_REF = "import ast\n\n\ndef top_operator(text):\n    return type(ast.parse(text, mode='eval').body.op).__name__\n";

export const EXAM_AST: CsTask = {
  id: 'csintro-m20-exam-ast',
  title: bi('Разборщик самого Python', 'Python’s own parser'),
  prompt: bi(
    'У Python есть свой разборщик в модуле `ast`, которого в уроках не было. Прочитайте в справке описание функции `ast.parse` и узлов `Expression` и `BinOp` и напишите `top_operator(text)`: для выражения из чисел, знаков и скобок она возвращает имя класса операции в корне дерева, например `\'Add\'` для `2 * 3 + 4` и `\'Mult\'` для `(2 + 3) * 4`.',
    'Python has its own parser in the module `ast`, which the lessons did not cover. Read the description of the function `ast.parse` and of the nodes `Expression` and `BinOp` in the documentation and write `top_operator(text)`: for an expression of numbers, signs and brackets it returns the name of the class of the operation at the root of the tree, for example `\'Add\'` for `2 * 3 + 4` and `\'Mult\'` for `(2 + 3) * 4`.'),
  starter: 'import ast\n\n\ndef top_operator(text):\n    ...\n\n\nprint(top_operator(\'2 * 3 + 4\'))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'top_operator', cases: [{ args: ['2 * 3 + 4'], expect: 'Add' }, { args: ['(2 + 3) * 4'], expect: 'Mult' }, { args: ['8 - 2 - 1'], expect: 'Sub' }] },
    { kind: 'property', id: 'random', fn: 'top_operator', ref: AST_REF, gen: `${EXPR_TEXT}\ndef gen(rng, i):\n    return [expr_text(rng, rng.randint(2, 6), '+-*/', 1, 30)]\n`, count: 40 },
  ],
  pass: [AST_REF],
  fail: ["def top_operator(text):\n    for ch, name in (('+', 'Add'), ('-', 'Sub'), ('*', 'Mult'), ('/', 'Div')):\n        if ch in text:\n            return name\n"],
};

// ── Placement ──

export const PLACE_EVAL: CsTask = { ...EVALUATE, id: 'csintro-m20-pl-evaluate' };

const PARTS_REF = "import ast\n\n\ndef root_parts(text):\n    node = ast.parse(text, mode='eval').body\n    return (type(node.left).__name__, type(node.right).__name__)\n";

export const EXAM_AST_B: CsTask = {
  id: 'csintro-m20-exam-ast-parts',
  title: bi('Части корня в дереве Python', 'The parts of the root in Python’s tree'),
  prompt: bi(
    'У Python есть свой разборщик в модуле `ast`, которого в уроках не было. Прочитайте в справке описание функции `ast.parse` и узлов `Expression` и `BinOp` и напишите `root_parts(text)`: для выражения из чисел, знаков и скобок она возвращает кортеж из имён классов левого и правого ребёнка корня. Для `2 * 3 + 4` ответ `(\'BinOp\', \'Constant\')`, потому что слева стоит умножение, а справа число.',
    'Python has its own parser in the module `ast`, which the lessons did not cover. Read the description of the function `ast.parse` and of the nodes `Expression` and `BinOp` in the documentation and write `root_parts(text)`: for an expression of numbers, signs and brackets it returns a tuple of the class names of the root’s left and right children. For `2 * 3 + 4` the answer is `(\'BinOp\', \'Constant\')`, because the multiplication stands on the left and a number on the right.'),
  starter: 'import ast\n\n\ndef root_parts(text):\n    ...\n\n\nprint(root_parts(\'2 * 3 + 4\'))\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'root_parts', cases: [{ args: ['2 * 3 + 4'], expect: tup('BinOp', 'Constant') }, { args: ['8 - (2 - 1)'], expect: tup('Constant', 'BinOp') }, { args: ['5 + 6'], expect: tup('Constant', 'Constant') }] },
    { kind: 'property', id: 'random', fn: 'root_parts', ref: PARTS_REF, gen: `${EXPR_TEXT}\ndef gen(rng, i):\n    return [expr_text(rng, rng.randint(2, 6), '+-*/', 1, 30)]\n`, count: 40 },
  ],
  pass: [PARTS_REF],
  fail: ["def root_parts(text):\n    return ('BinOp', 'Constant')\n"],
};

export const EXAM_TASKS: CsTask[] = [EXAM_POSTFIX, EXAM_STACK, EXAM_AST, EXAM_AST_B];

export const M20_TASK_LIST: CsTask[] = [SEMANTICS_PLAY, CDIV, TOKENS, PARSE, EVALUATE, DIS_PLAY, COMPILE_SUM, PARADIGMS_PLAY, FUNCTIONAL, LAB_CALC, LAB_COMPILE, ...EXAM_TASKS, PLACE_EVAL];
