// Code tasks of module 11 «Структуры данных»: the editors of lessons
// 11.1–11.5, the warehouse lab, the module exam and the placement check.
// The course has no classes yet, so every structure is built from what
// modules 6–8 taught: a node of a linked list or of a tree is a dictionary
// with references to other dictionaries, a stack is a list, a queue is a
// `collections.deque`, a hash table is a list of lists. The hash table is
// judged by the layer csintro.ds (ds-layer.ts), the rest by property tests
// against a reference.

import { bi } from '../../../core/i18n';
import type { TestSpec } from '../../../engine/code/types';
import type { CsTask } from '../shared';
import type { TableTest } from './ds-layer';

export const DS = ['csintro.ds'];

const noDict: TestSpec = {
  kind: 'structure', id: 'own',
  rules: [
    { rule: 'dict', must: false, say: bi('В этом задании хеш-таблицу нужно построить самому, поэтому словарь Python здесь не годится: словарь сам устроен как хеш-таблица.', 'The task is to build the hash table yourself, so a Python dictionary will not do here: it is itself a hash table.') },
    { rule: { call: 'dict' }, must: false, say: bi('В этом задании хеш-таблицу нужно построить самому, поэтому вызов `dict()` здесь не годится.', 'The task is to build the hash table yourself, so `dict()` will not do here.') },
  ],
};

// ── 11.1 ──

const CHAIN_GEN = 'def gen(rng, i):\n    n = rng.randint(0, 7)\n    head = None\n    for v in reversed([rng.randint(1, 99) for _ in range(n)]):\n        head = {"value": v, "next": head}\n    return [head, rng.randint(0, n), rng.randint(100, 200)]\n';
const INSERT_AT_REF = 'def insert_at(head, k, value):\n    if k == 0:\n        return {"value": value, "next": head}\n    node = head\n    for _ in range(k - 1):\n        node = node["next"]\n    node["next"] = {"value": value, "next": node["next"]}\n    return head\n';
const TO_LIST = 'def to_list(head):\n    out = []\n    node = head\n    while node is not None:\n        out.append(node["value"])\n        node = node["next"]\n    return out\n';
const CHAIN_DEMO = '\n\nshelf = {"value": 10, "next": {"value": 20, "next": {"value": 30, "next": None}}}\nshelf = insert_at(shelf, 1, 15)\nprint(to_list(shelf))\n';

const VALUE_AT_REF = 'def value_at(head, k):\n    node = head\n    for _ in range(k):\n        node = node["next"]\n    return node["value"]\n';
const VALUE_GEN = 'def gen(rng, i):\n    n = rng.randint(1, 7)\n    head = None\n    for v in reversed([rng.randint(1, 99) for _ in range(n)]):\n        head = {"value": v, "next": head}\n    return [head, rng.randint(0, n - 1)]\n';
const SHELF = '\n\nshelf = {"value": 10, "next": {"value": 20, "next": {"value": 30, "next": None}}}\nprint(value_at(shelf, 0), value_at(shelf, 2))\n';

/** The step before the insertion: walking along the chain, one line to add. */
export const VALUE_AT: CsTask = {
  id: 'csintro-m11-value-at',
  title: bi('Пройти по цепочке', 'Walking along the chain'),
  prompt: bi(
    'Узел связного списка хранится в словаре с двумя ключами: `"value"` хранит значение, а `"next"` хранит ссылку на следующий узел или `None`, если узел последний. Функция `value_at(head, k)` должна вернуть значение узла на месте `k`, считая с нуля. Цикл уже сделает `k` шагов, но внутри него не хватает строки, которая переходит от узла `node` к следующему узлу. Допишите её вместо `...`.',
    'A node of a linked list is a dictionary with two keys: `"value"` holds the value, and `"next"` holds a reference to the next node, or `None` in the last one. The function `value_at(head, k)` must return the value of the node in place `k`, counting from zero. The loop already makes `k` steps, but inside it the line that moves from the node `node` to the next node is missing. Write it in place of `...`.'),
  starter: {
    ru: `def value_at(head, k):\n    node = head\n    for _ in range(k):\n        # перейдите к следующему узлу: возьмите ссылку из node["next"]\n        ...\n    return node["value"]\n${SHELF}`,
    en: `def value_at(head, k):\n    node = head\n    for _ in range(k):\n        # move to the next node: take the reference from node["next"]\n        ...\n    return node["value"]\n${SHELF}`,
  },
  tests: [
    // A bare `node["next"]` computes the next node and throws it away, so the loop never moves: say so before running.
    { kind: 'structure', id: 'assigns', rules: [{ rule: { node: 'Expr' }, must: false, fn: 'value_at', say: bi('Внутри функции есть строка, которая что-то вычисляет, но никуда не записывает результат: например, `node["next"]` без присваивания оставляет `node` прежним. Чтобы перейти к следующему узлу, напишите `node = node["next"]`.', 'A line inside the function computes something but stores the result nowhere: for example, `node["next"]` without an assignment leaves `node` as it was. To move to the next node, write `node = node["next"]`.') }] },
    { kind: 'values', id: 'example', fn: 'value_at', cases: [{ args: [{ value: 10, next: { value: 20, next: { value: 30, next: null } } }, 0], expect: 10 }, { args: [{ value: 10, next: { value: 20, next: { value: 30, next: null } } }, 2], expect: 30 }] },
    { kind: 'property', id: 'random', fn: 'value_at', ref: VALUE_AT_REF, gen: VALUE_GEN, count: 40 },
  ],
  pass: [`${VALUE_AT_REF}${SHELF}`, 'def value_at(head, k):\n    node = head\n    i = 0\n    while i < k:\n        node = node["next"]\n        i += 1\n    return node["value"]\n'],
  fail: [
    'def value_at(head, k):\n    return head["value"]\n',
    'def value_at(head, k):\n    node = head\n    for _ in range(k - 1):\n        node = node["next"]\n    return node["value"]\n',
  ],
};

export const INSERT_AT: CsTask = {
  id: 'csintro-m11-insert-at',
  title: bi('Вставка в связный список', 'Inserting into a linked list'),
  prompt: bi(
    'Узел связного списка хранится в словаре с двумя ключами: `"value"` хранит значение, а `"next"` хранит ссылку на следующий узел или `None`, если узел последний. Допишите функцию `insert_at(head, k, value)`: она вставляет новый узел со значением `value` так, чтобы он оказался на месте `k` (места считаются с нуля), и возвращает начало списка. При `k == 0` новый узел становится началом. Функция `to_list` уже написана: она проходит по цепочке и собирает значения в обычный список Python, чтобы результат было удобно печатать.',
    'A node of a linked list is a dictionary with two keys: `"value"` holds the value, and `"next"` holds a reference to the next node, or `None` in the last one. Complete the function `insert_at(head, k, value)`: it inserts a new node with the value `value` so that it ends up in place `k` (places count from zero) and returns the start of the list. With `k == 0` the new node becomes the start. The function `to_list` is already written: it walks the chain and gathers the values into an ordinary Python list, so that the result is easy to print.'),
  starter: {
    ru: `def insert_at(head, k, value):\n    # новый узел на месте 0 становится началом списка\n    if k == 0:\n        return {"value": value, "next": head}\n    # 1. дойдите до узла на месте k - 1, как в функции value_at\n    node = head\n    ...\n    # 2. создайте новый узел: его "next" — тот узел, что сейчас идёт после node\n    ...\n    # 3. перепишите ссылку node["next"], чтобы она вела к новому узлу\n    ...\n    return head\n\n\n${TO_LIST}${CHAIN_DEMO}`,
    en: `def insert_at(head, k, value):\n    # a new node in place 0 becomes the start of the list\n    if k == 0:\n        return {"value": value, "next": head}\n    # 1. walk to the node in place k - 1, as in the function value_at\n    node = head\n    ...\n    # 2. make the new node: its "next" is the node that now comes after node\n    ...\n    # 3. rewrite the reference node["next"] so that it leads to the new node\n    ...\n    return head\n\n\n${TO_LIST}${CHAIN_DEMO}`,
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'insert_at', cases: [{ args: [{ value: 10, next: { value: 20, next: null } }, 1, 15], expect: { value: 10, next: { value: 15, next: { value: 20, next: null } } } }, { args: [null, 0, 5], expect: { value: 5, next: null } }] },
    { kind: 'property', id: 'random', fn: 'insert_at', ref: INSERT_AT_REF, gen: CHAIN_GEN, count: 80 },
  ],
  pass: [`${INSERT_AT_REF}\n\n${TO_LIST}${CHAIN_DEMO}`, 'def insert_at(head, k, value):\n    if k == 0:\n        return {"value": value, "next": head}\n    prev = head\n    i = 1\n    while i < k:\n        prev = prev["next"]\n        i += 1\n    new = {"value": value, "next": prev["next"]}\n    prev["next"] = new\n    return head\n'],
  fail: [
    INSERT_AT_REF.replace('range(k - 1)', 'range(k)'),
    INSERT_AT_REF.replace('{"value": value, "next": node["next"]}', '{"value": value, "next": None}'),
    'def insert_at(head, k, value):\n    return {"value": value, "next": head}\n',
  ],
};

// ── 11.2 ──

const BALANCED_REF = 'def balanced(s):\n    pairs = {")": "(", "]": "[", "}": "{"}\n    stack = []\n    for ch in s:\n        if ch in "([{":\n            stack.append(ch)\n        elif ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n    return not stack\n';
const BRACKET_GEN = 'def gen(rng, i):\n    if i % 2 == 0:\n        def build(d):\n            if d == 0 or rng.random() < 0.3:\n                return ""\n            o, c = rng.choice(["()", "[]", "{}"])\n            return o + build(d - 1) + c + build(d - 1)\n        s = build(4)\n        if i % 4 == 2 and s:\n            k = rng.randrange(len(s))\n            s = s[:k] + rng.choice("([{)]}") + s[k + 1:]\n        return [s]\n    return ["".join(rng.choice("([{)]}x") for _ in range(rng.randint(0, 10)))]\n';

export const BALANCED: CsTask = {
  id: 'csintro-m11-balanced',
  title: bi('Проверка скобок стеком', 'Checking brackets with a stack'),
  prompt: bi(
    'В накладных склада формулы записывают со скобками трёх видов: `()`, `[]` и `{}`. Напишите функцию `balanced(s)`, которая возвращает `True`, если каждая скобка в строке `s` закрыта скобкой того же вида и в правильном порядке, и `False` в остальных случаях. Другие символы при проверке не учитываются. Идите по строке слева направо: открывающую скобку кладите в стек, а встретив закрывающую, снимайте со стека верхнюю и сравнивайте виды. В конце стек должен остаться пустым.',
    'The warehouse’s waybills write formulas with brackets of three kinds: `()`, `[]` and `{}`. Write a function `balanced(s)` that returns `True` if every bracket in the string `s` is closed by a bracket of the same kind and in the right order, and `False` otherwise; other characters do not matter. Go through the string from left to right: push an opening bracket onto the stack, and on meeting a closing one, pop the top bracket off the stack and compare the kinds. At the end the stack must be empty.'),
  starter: {
    ru: 'def balanced(s):\n    stack = []\n    for ch in s:\n        # если ch открывающая скобка, положите её в стек\n        # если ch закрывающая: стек пуст или верхняя скобка другого вида — верните False\n        ...\n    return ...\n\n\nprint(balanced("(a[b]{c})"), balanced("(]"), balanced("(("))\n',
    en: 'def balanced(s):\n    stack = []\n    for ch in s:\n        # if ch is an opening bracket, push it onto the stack\n        # if ch is a closing one: the stack is empty or the top bracket is of another kind — return False\n        ...\n    return ...\n\n\nprint(balanced("(a[b]{c})"), balanced("(]"), balanced("(("))\n',
  },
  tests: [
    { kind: 'values', id: 'examples', fn: 'balanced', cases: [{ args: ['(a[b]{c})'], expect: true }, { args: ['(]'], expect: false }, { args: ['(('], expect: false }, { args: [''], expect: true }, { args: ['([)]'], expect: false }, { args: ['))(('], expect: false }] },
    { kind: 'property', id: 'random', fn: 'balanced', ref: BALANCED_REF, gen: BRACKET_GEN, count: 120 },
  ],
  pass: [`${BALANCED_REF}\n\nprint(balanced("(a[b]{c})"), balanced("(]"), balanced("(("))\n`, 'def balanced(s):\n    stack = []\n    for ch in s:\n        if ch in "([{":\n            stack.append(ch)\n        elif ch in ")]}":\n            if len(stack) == 0:\n                return False\n            top = stack.pop()\n            if "([{".index(top) != ")]}".index(ch):\n                return False\n    return len(stack) == 0\n'],
  fail: [
    'def balanced(s):\n    return s.count("(") == s.count(")") and s.count("[") == s.count("]") and s.count("{") == s.count("}")\n',
    BALANCED_REF.replace('return not stack', 'return True'),
    'def balanced(s):\n    q = []\n    for ch in s:\n        if ch in "([{":\n            q.append(ch)\n        elif ch in ")]}":\n            if not q or "([{".index(q.pop(0)) != ")]}".index(ch):\n                return False\n    return not q\n',
  ],
};

const SERVE_REF = 'from collections import deque\n\n\ndef serve(events):\n    line = deque()\n    served = []\n    for e in events:\n        if e == "next":\n            if line:\n                served.append(line.popleft())\n        else:\n            line.append(e)\n    return served\n';
const SERVE_GEN = 'def gen(rng, i):\n    out = []\n    for k in range(rng.randint(0, 25)):\n        out.append("next" if rng.random() < 0.4 else "order-%d" % rng.randint(1, 99))\n    return [out]\n';

export const SERVE: CsTask = {
  id: 'csintro-m11-serve',
  title: bi('Очередь заказов', 'The order queue'),
  prompt: bi(
    'Заказы склада обрабатывают в порядке поступления. Функция `serve(events)` получает список событий: строка с номером заказа значит, что заказ пришёл, а строка `"next"` значит, что освободился сборщик и берёт следующий заказ, если очередь не пуста. Верните список заказов в том порядке, в каком их взяли. Возьмите очередь `deque` из модуля `collections`: `append` ставит заказ в конец, а `popleft` забирает из начала.',
    'The warehouse processes orders in the order they arrive. The function `serve(events)` gets a list of events: a string with an order number means the order has arrived, and the string `"next"` means a picker is free and takes the next order, if the queue is not empty. Return the list of orders in the order they were taken. Use the queue `deque` from the module `collections`: `append` puts an order at the end, and `popleft` takes one from the front.'),
  starter: {
    ru: 'from collections import deque\n\n\ndef serve(events):\n    line = deque()\n    served = []\n    for e in events:\n        # событие "next": если очередь не пуста, перенесите первый заказ из line в served\n        # любое другое событие — новый заказ: поставьте его в конец line\n        ...\n    return served\n\n\nprint(serve(["order-1", "order-2", "next", "order-3", "next", "next", "next"]))\n',
    en: 'from collections import deque\n\n\ndef serve(events):\n    line = deque()\n    served = []\n    for e in events:\n        # the event "next": if the line is not empty, move the first order from line to served\n        # any other event is a new order: put it at the end of line\n        ...\n    return served\n\n\nprint(serve(["order-1", "order-2", "next", "order-3", "next", "next", "next"]))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'serve', cases: [{ args: [['order-1', 'order-2', 'next', 'order-3', 'next', 'next', 'next']], expect: ['order-1', 'order-2', 'order-3'] }, { args: [['next']], expect: [] }] },
    { kind: 'property', id: 'random', fn: 'serve', ref: SERVE_REF, gen: SERVE_GEN, count: 80 },
  ],
  pass: [`${SERVE_REF}\n\nprint(serve(["order-1", "order-2", "next", "order-3", "next", "next", "next"]))\n`],
  fail: [
    SERVE_REF.replace('line.popleft()', 'line.pop()'),
    SERVE_REF.replace('            if line:\n                served.append(line.popleft())', '            served.append(line.popleft())'),
  ],
};

// ── 11.3 ──

export const HASH_REF = 'def my_hash(key, size):\n    h = 0\n    for ch in key:\n        h = (h * 31 + ord(ch)) % size\n    return h\n\n\ndef make_table(size):\n    return [[] for _ in range(size)]\n\n\ndef put(table, key, value):\n    bucket = table[my_hash(key, len(table))]\n    for pair in bucket:\n        if pair[0] == key:\n            pair[1] = value\n            return\n    bucket.append([key, value])\n\n\ndef get(table, key):\n    bucket = table[my_hash(key, len(table))]\n    for pair in bucket:\n        if pair[0] == key:\n            return pair[1]\n    return None\n';
const HASH_DEMO = '\n\nt = make_table(8)\nput(t, "A-1001", 40)\nput(t, "B-2002", 7)\nput(t, "A-1001", 41)\nprint(get(t, "A-1001"), get(t, "B-2002"), get(t, "C-3003"))\nprint(t)\n';

export const HASH_TABLE: CsTask = {
  id: 'csintro-m11-hash-table',
  title: bi('Своя хеш-таблица с цепочками', 'A hash table with chains of your own'),
  prompt: bi(
    'Таблица хранится как список из `size` ячеек, и каждая ячейка хранит список пар `[ключ, значение]`, то есть цепочку. Хеш-функция `my_hash` уже написана: она проходит по символам артикула и превращает его в номер ячейки от 0 до `size − 1`. Допишите `put(table, key, value)`: если ключ уже есть в его ячейке, замените значение, иначе добавьте пару в конец цепочки. Допишите `get(table, key)`: верните значение ключа или `None`, если ключа нет. Словарями Python пользоваться нельзя: проверка сравнит ответы вашей таблицы со словарём на случайных последовательностях операций.',
    'The table is a list of `size` slots, and each slot is a list of pairs `[key, value]`, that is, a chain. The hash function `my_hash` is already written: it goes through the characters of an article code and turns it into a slot number from 0 to `size − 1`. Complete `put(table, key, value)`: if the key is already in its slot, replace the value, otherwise append the pair to the end of the chain. Complete `get(table, key)`: return the key’s value, or `None` if the key is not there. Python dictionaries may not be used: the check compares your table’s answers with a dictionary on random sequences of operations.'),
  starter: {
    ru: `def my_hash(key, size):\n    h = 0\n    for ch in key:\n        h = (h * 31 + ord(ch)) % size\n    return h\n\n\ndef make_table(size):\n    return [[] for _ in range(size)]\n\n\ndef put(table, key, value):\n    bucket = table[my_hash(key, len(table))]\n    # найдите пару с этим ключом или добавьте новую\n    ...\n\n\ndef get(table, key):\n    bucket = table[my_hash(key, len(table))]\n    ...\n${HASH_DEMO}`,
    en: `def my_hash(key, size):\n    h = 0\n    for ch in key:\n        h = (h * 31 + ord(ch)) % size\n    return h\n\n\ndef make_table(size):\n    return [[] for _ in range(size)]\n\n\ndef put(table, key, value):\n    bucket = table[my_hash(key, len(table))]\n    # find the pair with this key or append a new one\n    ...\n\n\ndef get(table, key):\n    bucket = table[my_hash(key, len(table))]\n    ...\n${HASH_DEMO}`,
  },
  tests: [{ kind: 'layer:csintro.ds.table', id: 'ops', size: 8, count: 60 } satisfies TableTest, noDict],
  layers: DS,
  pass: [`${HASH_REF}${HASH_DEMO}`],
  fail: [
    HASH_REF.replace('            pair[1] = value\n            return\n', '            pass\n'),
    HASH_REF.replace('bucket = table[my_hash(key, len(table))]\n    for pair in bucket:\n        if pair[0] == key:\n            return pair[1]', 'bucket = table[0]\n    for pair in bucket:\n        if pair[0] == key:\n            return pair[1]'),
    'store = {}\n\n\ndef make_table(size):\n    return store\n\n\ndef put(table, key, value):\n    table[key] = value\n\n\ndef get(table, key):\n    return table.get(key)\n',
  ],
};

// ── 11.4 ──

const TREE_REF = 'def insert(node, key):\n    if node is None:\n        return {"key": key, "left": None, "right": None}\n    if key < node["key"]:\n        node["left"] = insert(node["left"], key)\n    elif key > node["key"]:\n        node["right"] = insert(node["right"], key)\n    return node\n\n\ndef inorder(node):\n    if node is None:\n        return []\n    return inorder(node["left"]) + [node["key"]] + inorder(node["right"])\n';
const TREE_SORT = '\n\ndef tree_sort(keys):\n    root = None\n    for k in keys:\n        root = insert(root, k)\n    return inorder(root)\n\n\nprint(tree_sort([50, 30, 70, 20, 40, 60, 80, 30]))\n';
const KEYS_GEN = 'def gen(rng, i):\n    return [[rng.randint(1, 60) for _ in range(rng.randint(0, 25))]]\n';

export const TREE_SORT_TASK: CsTask = {
  id: 'csintro-m11-tree',
  title: bi('Двоичное дерево поиска', 'A binary search tree'),
  prompt: bi(
    'Узел дерева хранится в словаре с ключами `"key"`, `"left"` и `"right"`, а пустое поддерево обозначается значением `None`. Допишите две рекурсивные функции. `insert(node, key)` вставляет ключ в дерево с корнем `node` и возвращает корень: меньший ключ уходит в левое поддерево, больший уходит в правое, а ключ, который уже есть, не добавляется второй раз. `inorder(node)` возвращает ключи дерева в порядке обхода: сначала левое поддерево, потом сам узел, потом правое. Функция `tree_sort` уже написана: она вставляет ключи по одному и обходит дерево, и проверка сравнит её ответ с упорядоченным списком различных ключей.',
    'A node of the tree is a dictionary with the keys `"key"`, `"left"` and `"right"`; an empty subtree is `None`. Complete two recursive functions. `insert(node, key)` inserts a key into the tree rooted at `node` and returns the root: a smaller key goes into the left subtree, a larger one into the right, and a key that is already there is not added a second time. `inorder(node)` returns the keys of the tree in traversal order: first the left subtree, then the node itself, then the right subtree. The function `tree_sort` is already written: it inserts the keys one by one and walks the tree, and the check compares its answer with the sorted list of distinct keys.'),
  starter: 'def insert(node, key):\n    if node is None:\n        return {"key": key, "left": None, "right": None}\n    ...\n    return node\n\n\ndef inorder(node):\n    if node is None:\n        return []\n    ...\n' + TREE_SORT,
  tests: [
    { kind: 'values', id: 'example', fn: 'tree_sort', cases: [{ args: [[50, 30, 70, 20, 40, 60, 80, 30]], expect: [20, 30, 40, 50, 60, 70, 80] }, { args: [[]], expect: [] }] },
    { kind: 'property', id: 'random', fn: 'tree_sort', ref: 'def tree_sort(keys):\n    return sorted(set(keys))\n', gen: KEYS_GEN, count: 80 },
    { kind: 'structure', id: 'recursive', rules: [{ rule: 'recursion', fn: 'insert', say: bi('Функция `insert` должна вызывать сама себя: дерево состоит из меньших деревьев, и вставка в дерево сводится к вставке в одно из поддеревьев.', 'The function `insert` must call itself: a tree consists of smaller trees, and inserting into it is inserting into one of the subtrees.') }] },
  ],
  pass: [TREE_REF + TREE_SORT],
  fail: [
    TREE_REF.replace('return inorder(node["left"]) + [node["key"]] + inorder(node["right"])', 'return [node["key"]] + inorder(node["left"]) + inorder(node["right"])') + TREE_SORT,
    TREE_REF.replace('elif key > node["key"]:', 'else:') + TREE_SORT,
    TREE_REF.replace('node["left"] = insert(node["left"], key)', 'insert(node["left"], key)') + TREE_SORT,
  ],
};

// ── 11.5 ──

const URGENT_REF = 'import heapq\n\n\ndef urgent_first(events):\n    heap = []\n    served = []\n    for e in events:\n        if e == "serve":\n            if heap:\n                served.append(heapq.heappop(heap))\n        else:\n            heapq.heappush(heap, e)\n    return served\n';
const URGENT_GEN = 'def gen(rng, i):\n    return [["serve" if rng.random() < 0.35 else rng.randint(1, 9) for _ in range(rng.randint(0, 30))]]\n';

export const URGENT: CsTask = {
  id: 'csintro-m11-urgent',
  title: bi('Срочные заказы первыми', 'Urgent orders first'),
  prompt: bi(
    'У каждого заказа есть срочность — число от 1 до 9, и чем меньше число, тем срочнее заказ. Функция `urgent_first(events)` получает список событий: число значит, что пришёл заказ такой срочности, а строка `"serve"` значит, что сборщик берёт самый срочный из ждущих заказов, если они есть. Верните список срочностей в том порядке, в каком заказы взяли. Храните ждущие заказы в куче модуля `heapq`: `heapq.heappush(heap, x)` кладёт число, а `heapq.heappop(heap)` забирает наименьшее.',
    'Each order has an urgency, a number from 1 to 9, and the smaller the number, the more urgent the order. The function `urgent_first(events)` gets a list of events: a number means an order of that urgency has arrived, and the string `"serve"` means a picker takes the most urgent waiting order, if there is one. Return the list of urgencies in the order the orders were taken. Keep the waiting orders in a heap of the module `heapq`: `heapq.heappush(heap, x)` puts a number in, and `heapq.heappop(heap)` takes the smallest out.'),
  starter: {
    ru: 'import heapq\n\n\ndef urgent_first(events):\n    heap = []\n    served = []\n    for e in events:\n        # событие "serve": если куча не пуста, снимите с неё самый срочный заказ heapq.heappop и добавьте в served\n        # число — новый заказ: положите его в кучу heapq.heappush\n        ...\n    return served\n\n\nprint(urgent_first([5, 2, 8, "serve", 1, "serve", "serve", "serve"]))\n',
    en: 'import heapq\n\n\ndef urgent_first(events):\n    heap = []\n    served = []\n    for e in events:\n        # the event "serve": if the heap is not empty, pop the most urgent order with heapq.heappop and append it to served\n        # a number is a new order: push it onto the heap with heapq.heappush\n        ...\n    return served\n\n\nprint(urgent_first([5, 2, 8, "serve", 1, "serve", "serve", "serve"]))\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'urgent_first', cases: [{ args: [[5, 2, 8, 'serve', 1, 'serve', 'serve', 'serve']], expect: [2, 1, 5, 8] }, { args: [['serve']], expect: [] }] },
    { kind: 'property', id: 'random', fn: 'urgent_first', ref: URGENT_REF, gen: URGENT_GEN, count: 80 },
    { kind: 'structure', id: 'heap', rules: [{ rule: { call: 'heapq.heappop' }, say: bi('Это задание учит работать с кучей, поэтому самый срочный заказ нужно забирать вызовом `heapq.heappop`.', 'The task is to learn to work with a heap, so the most urgent order has to be taken with a call of `heapq.heappop`.') }] },
  ],
  pass: [`${URGENT_REF}\n\nprint(urgent_first([5, 2, 8, "serve", 1, "serve", "serve", "serve"]))\n`],
  fail: [
    URGENT_REF.replace('heapq.heappop(heap)', 'heap.pop(0)'),
    'import heapq\n\n\ndef urgent_first(events):\n    heap = []\n    served = []\n    for e in events:\n        if e == "serve":\n            if heap:\n                served.append(heapq.heappop(heap))\n        else:\n            heap.append(e)\n    return served\n',
  ],
};

// ── lab 11.L ──

const DESK_REF = 'from collections import deque\n\n\ndef returns_desk(events):\n    pile = []\n    done = []\n    for e in events:\n        if e == "take":\n            if pile:\n                done.append(pile.pop())\n        else:\n            pile.append(e)\n    return done\n\n\ndef order_line(events):\n    line = deque()\n    done = []\n    for e in events:\n        if e == "take":\n            if line:\n                done.append(line.popleft())\n        else:\n            line.append(e)\n    return done\n';
const DESK_GEN = 'def gen(rng, i):\n    return [["take" if rng.random() < 0.4 else "R%d" % rng.randint(1, 99) for _ in range(rng.randint(0, 30))]]\n';
const DESK_DEMO = '\n\nevents = ["R1", "R2", "take", "R3", "take", "take", "take"]\nprint(returns_desk(events))\nprint(order_line(events))\n';

export const LAB_DESK: CsTask = {
  id: 'csintro-m11-lab-desk',
  title: bi('Стопка возвратов и очередь заказов', 'The returns pile and the order queue'),
  prompt: bi(
    'Обе функции получают список событий: строка с номером значит, что пришла вещь, а строка `"take"` значит, что работник берёт следующую вещь, если она есть. `returns_desk(events)` обслуживает стопку возвратов: первой берут вещь, положенную последней. `order_line(events)` обслуживает очередь заказов: первым берут заказ, пришедший раньше всех. Каждая функция возвращает список взятых вещей по порядку.',
    'Both functions get a list of events: a string with a number means an item has arrived, and the string `"take"` means a worker takes the next item, if there is one. `returns_desk(events)` serves the returns pile: the item put down last is taken first. `order_line(events)` serves the order queue: the order that arrived earliest is taken first. Each function returns the list of items taken, in order.'),
  starter: 'from collections import deque\n\n\ndef returns_desk(events):\n    pile = []\n    done = []\n    ...\n    return done\n\n\ndef order_line(events):\n    line = deque()\n    done = []\n    ...\n    return done\n' + DESK_DEMO,
  tests: [
    { kind: 'property', id: 'stack', fn: 'returns_desk', ref: DESK_REF, gen: DESK_GEN, count: 100, edge: [[[]], [['take']], [['R1', 'R2', 'take', 'take']]] },
    { kind: 'property', id: 'queue', fn: 'order_line', ref: DESK_REF, gen: DESK_GEN, count: 100, edge: [[[]], [['take']], [['R1', 'R2', 'take', 'take']]] },
  ],
  goals: [{ id: 'desk', label: bi('Цель 1: стопка возвратов и очередь заказов ведут себя по правилам на случайных последовательностях событий', 'Goal 1: the returns pile and the order queue follow the rules on random sequences of events'), check: { when: 'code.tasks[id=csintro-m11-lab-desk].tests[id=stack].pass = true && code.tasks[id=csintro-m11-lab-desk].tests[id=queue].pass = true' } }],
  pass: [DESK_REF + DESK_DEMO],
  fail: [DESK_REF.replace('done.append(pile.pop())', 'done.append(pile.pop(0))'), DESK_REF.replace('done.append(line.popleft())', 'done.append(line.pop())')],
};

const LAB_TABLE_PASS = 'def my_hash(key, size):\n    h = 0\n    for ch in key:\n        h = (h * 31 + ord(ch)) % size\n    return h\n\n\ndef make_table():\n    return [[[] for _ in range(8)], 0]\n\n\ndef grow(table):\n    old = table[0]\n    table[0] = [[] for _ in range(2 * len(old))]\n    for bucket in old:\n        for pair in bucket:\n            table[0][my_hash(pair[0], len(table[0]))].append(pair)\n\n\ndef put(table, key, value):\n    bucket = table[0][my_hash(key, len(table[0]))]\n    for pair in bucket:\n        if pair[0] == key:\n            pair[1] = value\n            return\n    bucket.append([key, value])\n    table[1] += 1\n    if table[1] > len(table[0]):\n        grow(table)\n\n\ndef get(table, key):\n    for pair in table[0][my_hash(key, len(table[0]))]:\n        if pair[0] == key:\n            return pair[1]\n    return None\n\n\ndef remove(table, key):\n    bucket = table[0][my_hash(key, len(table[0]))]\n    for i in range(len(bucket)):\n        if bucket[i][0] == key:\n            bucket.pop(i)\n            table[1] -= 1\n            return\n';
const LAB_TABLE_DEMO = '\n\nt = make_table()\nfor i in range(100):\n    put(t, "A-%04d" % i, i)\nremove(t, "A-0007")\nprint(get(t, "A-0042"), get(t, "A-0007"))\n';

export const LAB_TABLE: CsTask = {
  id: 'csintro-m11-lab-table',
  title: bi('Поиск по артикулу', 'Lookup by article code'),
  prompt: bi(
    'Напишите хеш-таблицу артикулов без словарей Python: `make_table()` создаёт пустую таблицу, `put(table, key, value)` кладёт или заменяет значение, `get(table, key)` возвращает значение или `None`, `remove(table, key)` удаляет ключ, а если ключа нет, ничего не делает. Как устроить таблицу внутри, решаете вы, а хеш-функция из урока 11.3 для этого годится. Проверка положит в таблицу 10 000 артикулов и найдёт каждый: в среднем при поиске искомый ключ должен сравниваться не больше чем с тремя ключами таблицы. Значит, таблица должна сама добавлять ячейки, когда ключей становится много.',
    'Write a hash table of article codes without Python dictionaries: `make_table()` creates an empty table, `put(table, key, value)` puts in or replaces a value, `get(table, key)` returns the value or `None`, and `remove(table, key)` deletes a key and does nothing if the key is not there. How the table is arranged inside is up to you; the hash function from lesson 11.3 will do. The check puts 10,000 article codes into the table and looks each one up: on average a lookup must compare the key with at most three keys of the table. So the table has to add slots by itself when there get to be many keys.'),
  starter: 'def my_hash(key, size):\n    h = 0\n    for ch in key:\n        h = (h * 31 + ord(ch)) % size\n    return h\n\n\ndef make_table():\n    ...\n\n\ndef put(table, key, value):\n    ...\n\n\ndef get(table, key):\n    ...\n\n\ndef remove(table, key):\n    ...\n' + LAB_TABLE_DEMO,
  tests: [{ kind: 'layer:csintro.ds.table', id: 'table', count: 80, remove: true, probes: { n: 10000, max: 3 } } satisfies TableTest, noDict],
  layers: DS,
  goals: [{ id: 'table', label: bi('Цель 2: хеш-таблица верно кладёт, находит и удаляет, а поиск на 10 000 ключах в среднем сравнивает не больше трёх ключей', 'Goal 2: the hash table puts, finds and removes correctly, and a lookup on 10,000 keys compares at most three keys on average'), check: { when: 'code.tasks[id=csintro-m11-lab-table].tests[id=table].pass = true && code.tasks[id=csintro-m11-lab-table].tests[id=own].pass = true' } }],
  pass: [LAB_TABLE_PASS + LAB_TABLE_DEMO],
  fail: [
    LAB_TABLE_PASS.replace('    if table[1] > len(table[0]):\n        grow(table)\n', ''),
    LAB_TABLE_PASS.replace('            bucket.pop(i)\n            table[1] -= 1\n            return\n', '            return\n'),
  ],
};

export const LAB_TREE: CsTask = {
  ...TREE_SORT_TASK,
  id: 'csintro-m11-lab-tree',
  title: bi('Каталог артикулов по порядку', 'The catalogue of article codes in order'),
  prompt: bi(
    'Каталогу нужен список артикулов по возрастанию, который обновляется при каждом новом товаре. Напишите `insert(node, key)` и `inorder(node)` для двоичного дерева поиска, как в уроке 11.4: узел хранится в словаре с ключами `"key"`, `"left"` и `"right"`, а повторный ключ не добавляется. Функция `tree_sort` вставляет ключи и обходит дерево, а проверка сравнит её ответ с упорядоченным списком различных ключей на случайных наборах.',
    'The catalogue needs the list of article codes in ascending order, updated with every new product. Write `insert(node, key)` and `inorder(node)` for a binary search tree, as in lesson 11.4: a node is a dictionary with the keys `"key"`, `"left"` and `"right"`, and a repeated key is not added. The function `tree_sort` inserts the keys and walks the tree; the check compares its answer with the sorted list of distinct keys on random sets.'),
  starter: 'def insert(node, key):\n    ...\n\n\ndef inorder(node):\n    ...\n' + TREE_SORT,
  goals: [{ id: 'tree', label: bi('Цель 3: двоичное дерево поиска выдаёт ключи по порядку', 'Goal 3: the binary search tree gives the keys in order'), check: { when: 'code.tasks[id=csintro-m11-lab-tree].tests[id=random].pass = true && code.tasks[id=csintro-m11-lab-tree].tests[id=example].pass = true' } }],
};

// ── exam ──

const BACK_REF = 'def back_pages(actions):\n    history = []\n    shown = []\n    for a in actions:\n        if a == "back":\n            if len(history) > 1:\n                history.pop()\n            shown.append(history[-1] if history else None)\n        else:\n            history.append(a)\n    return shown\n';

export const EXAM_IMPL_A: CsTask = {
  id: 'csintro.exam.m11.impl-a',
  title: bi('Кнопка «Назад» в каталоге', 'The Back button of the catalogue'),
  prompt: bi(
    'Каталог склада запоминает открытые страницы. Функция `back_pages(actions)` получает список действий: имя страницы значит, что её открыли, а строка `"back"` значит, что нажали «Назад» и каталог вернулся на предыдущую страницу. Если открыта только одна страница, «Назад» оставляет её на месте, а если не открыто ни одной, показывает `None`. Верните список страниц, которые каталог показал после каждого нажатия «Назад».',
    'The warehouse catalogue remembers the pages opened. The function `back_pages(actions)` gets a list of actions: a page name means the page was opened, and `"back"` means Back was pressed and the catalogue returned to the previous page. If only one page is open, Back leaves it in place, and if none is open, it shows `None`. Return the list of pages the catalogue showed after each press of Back.'),
  starter: 'def back_pages(actions):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'back_pages', cases: [{ args: [['home', 'tools', 'saws', 'back', 'back', 'back']], expect: ['tools', 'home', 'home'] }, { args: [['back']], expect: [null] }] },
    { kind: 'property', id: 'random', fn: 'back_pages', ref: BACK_REF, gen: 'def gen(rng, i):\n    return [["back" if rng.random() < 0.4 else rng.choice(["home", "tools", "saws", "paint", "glue"]) for _ in range(rng.randint(0, 20))]]\n', count: 100 },
  ],
  pass: [BACK_REF],
  fail: [BACK_REF.replace('if len(history) > 1:', 'if history:'), 'def back_pages(actions):\n    pages = [a for a in actions if a != "back"]\n    return [pages[0] if pages else None for a in actions if a == "back"]\n'],
};

const HEIGHT_REF = 'def tree_height(keys):\n    root = None\n\n    def insert(node, key):\n        if node is None:\n            return {"key": key, "left": None, "right": None}\n        if key < node["key"]:\n            node["left"] = insert(node["left"], key)\n        elif key > node["key"]:\n            node["right"] = insert(node["right"], key)\n        return node\n\n    def height(node):\n        if node is None:\n            return 0\n        return 1 + max(height(node["left"]), height(node["right"]))\n\n    for k in keys:\n        root = insert(root, k)\n    return height(root)\n';

export const EXAM_IMPL_B: CsTask = {
  id: 'csintro.exam.m11.impl-b',
  title: bi('Высота дерева поиска', 'The height of a search tree'),
  prompt: bi(
    'Напишите функцию `tree_height(keys)`: она вставляет ключи по порядку в пустое двоичное дерево поиска (повторный ключ не добавляется) и возвращает высоту дерева — число узлов на самом длинном пути от корня до листа. У пустого дерева высота равна 0, а у дерева из одного узла она равна 1.',
    'Write a function `tree_height(keys)`: it inserts the keys in order into an empty binary search tree (a repeated key is not added) and returns the height of the tree, the number of nodes on the longest path from the root to a leaf. An empty tree has height 0, and a tree of one node has height 1.'),
  starter: 'def tree_height(keys):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'tree_height', cases: [{ args: [[50, 30, 70, 20]], expect: 3 }, { args: [[]], expect: 0 }, { args: [[1, 2, 3, 4, 5]], expect: 5 }] },
    { kind: 'property', id: 'random', fn: 'tree_height', ref: HEIGHT_REF, gen: KEYS_GEN, count: 100 },
  ],
  pass: [HEIGHT_REF],
  fail: [HEIGHT_REF.replace('return 0\n        return 1 + max', 'return 0\n        return 1 + min'), 'def tree_height(keys):\n    return len(set(keys))\n'],
};

const FIRST_SEEN_REF = 'def first_seen(scans):\n    return list(dict.fromkeys(scans))\n';

export const EXAM_DICT_A: CsTask = {
  id: 'csintro.exam.m11.dict-a',
  title: bi('Артикулы в порядке первого сканирования', 'Article codes in the order of first scan'),
  prompt: bi(
    'Сканер на приёмке записывает артикул каждой коробки, и один артикул встречается много раз. Напишите функцию `first_seen(scans)`, которая возвращает список различных артикулов в том порядке, в каком каждый встретился впервые. В курсе не говорилось, в каком порядке словарь Python хранит ключи: найдите в документации Python, что об этом гарантирует тип `dict`, и решите задачу словарём.',
    'The scanner at the receiving dock records the article code of every box, and one code occurs many times. Write a function `first_seen(scans)` that returns the list of distinct codes in the order in which each first occurred. The course has not said in what order a Python dictionary keeps its keys: find in the Python documentation what the type `dict` guarantees about this, and solve the task with a dictionary.'),
  starter: 'def first_seen(scans):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'first_seen', cases: [{ args: [['B-2', 'A-1', 'B-2', 'C-3', 'A-1']], expect: ['B-2', 'A-1', 'C-3'] }, { args: [[]], expect: [] }] },
    { kind: 'property', id: 'random', fn: 'first_seen', ref: FIRST_SEEN_REF, gen: 'def gen(rng, i):\n    return [[rng.choice(["A-1", "B-2", "C-3", "D-4", "E-5", "F-6", "G-7"]) for _ in range(rng.randint(0, 30))]]\n', count: 80 },
    { kind: 'structure', id: 'dict', rules: [{ rule: 'dict', say: bi('В этом задании нужно выяснить по документации, как словарь хранит порядок ключей, поэтому решение должно строить словарь.', 'The task is to learn from the documentation how a dictionary keeps the order of its keys, so the solution has to build a dictionary.') }] },
  ],
  pass: ['def first_seen(scans):\n    seen = {}\n    for s in scans:\n        if s not in seen:\n            seen[s] = True\n    return list(seen)\n', 'def first_seen(scans):\n    return list({s: 0 for s in scans})\n'],
  fail: ['def first_seen(scans):\n    return sorted(set(scans))\n', 'def first_seen(scans):\n    seen = {}\n    for s in scans:\n        seen[s] = True\n    return sorted(seen)\n'],
};

const GROUP_REF = 'def by_shelf(items):\n    shelves = {}\n    for name, shelf in items:\n        if shelf not in shelves:\n            shelves[shelf] = []\n        shelves[shelf].append(name)\n    return [[s, names] for s, names in shelves.items()]\n';

export const EXAM_DICT_B: CsTask = {
  id: 'csintro.exam.m11.dict-b',
  title: bi('Товары по стеллажам', 'Products by rack'),
  prompt: bi(
    'Список `items` состоит из пар `[товар, стеллаж]`. Напишите функцию `by_shelf(items)`, которая возвращает список пар `[стеллаж, [товары]]`: стеллажи идут в том порядке, в каком каждый встретился впервые, а товары внутри стеллажа идут в порядке исходного списка. В курсе не говорилось, в каком порядке словарь Python хранит ключи: найдите в документации Python, что об этом гарантирует тип `dict`, и соберите группы в словаре.',
    'The list `items` consists of pairs `[product, rack]`. Write a function `by_shelf(items)` that returns a list of pairs `[rack, [products]]`: the racks come in the order in which each first occurred, and the products within a rack in the order of the list. The course has not said in what order a Python dictionary keeps its keys: find in the Python documentation what the type `dict` guarantees about this, and gather the groups in a dictionary.'),
  starter: 'def by_shelf(items):\n    ...\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'by_shelf', cases: [{ args: [[['saw', 'R7'], ['glue', 'R2'], ['nails', 'R7']]], expect: [['R7', ['saw', 'nails']], ['R2', ['glue']]] }, { args: [[]], expect: [] }] },
    { kind: 'property', id: 'random', fn: 'by_shelf', ref: GROUP_REF, gen: 'def gen(rng, i):\n    return [[["p%d" % k, rng.choice(["R1", "R2", "R3", "R4", "R5"])] for k in range(rng.randint(0, 20))]]\n', count: 80 },
    { kind: 'structure', id: 'dict', rules: [{ rule: 'dict', say: bi('В этом задании нужно выяснить по документации, как словарь хранит порядок ключей, поэтому решение должно строить словарь.', 'The task is to learn from the documentation how a dictionary keeps the order of its keys, so the solution has to build a dictionary.') }] },
  ],
  pass: [GROUP_REF],
  fail: [GROUP_REF.replace('for s, names in shelves.items()]', 'for s, names in sorted(shelves.items())]')],
};

// ── placement ──

export const PLACE_BALANCED: CsTask = {
  ...BALANCED,
  id: 'csintro-m11-place-balanced',
  starter: 'def balanced(s):\n    ...\n',
  pass: [BALANCED_REF],
};

export const EXAM_TASKS: CsTask[] = [EXAM_IMPL_A, EXAM_IMPL_B, EXAM_DICT_A, EXAM_DICT_B];

export const M11_TASK_LIST: CsTask[] = [VALUE_AT, INSERT_AT, BALANCED, SERVE, HASH_TABLE, TREE_SORT_TASK, URGENT, LAB_DESK, LAB_TABLE, LAB_TREE, ...EXAM_TASKS, PLACE_BALANCED];
