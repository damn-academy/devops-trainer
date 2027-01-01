// Practical tasks of the part 5 exam (csintro.exam.part5): programs for the
// toy computer of module 17 (critical), Python functions on the network of
// module 19, queries to the library database of module 22, and the module
// ipaddress from the documentation (beyond). The machine programs are run
// in tests/csintro-part35.test.ts, the SQL queries in both languages there
// too, and the Python tasks by the course test on real Python.

import { bi } from '../../../core/i18n';
import type { MachineSet } from '../m17/machine';
import type { SqlTask } from '../m22/sql-core';
import type { CsTask } from '../shared';

// ── the toy computer (critical) ──

const REM_REF = `        IN
        STORE a
        IN
        STORE b
loop:   LOAD a
        SUB b          ; a - b
        JN done        ; negative: a is already the remainder
        STORE a
        JMP loop
done:   LOAD a
        OUT
        HALT
a:      DATA 0
b:      DATA 0
`;

export const P5_REM: MachineSet = {
  task: {
    id: 'csintro-part5-rem',
    profile: 'toycpu',
    limit: 1000,
    cases: [
      { input: [17, 5], expect: 'machine.sout[0] = 2', label: bi('На входе 17 и 5, и программа должна вывести 2.', 'The input is 17 and 5, and the program must output 2.') },
      { input: [3, 7], expect: 'machine.sout[0] = 3', label: bi('На входе 3 и 7, и программа должна вывести 3.', 'The input is 3 and 7, and the program must output 3.') },
      { input: [24, 6], expect: 'machine.sout[0] = 0', label: bi('На входе 24 и 6, и программа должна вывести 0.', 'The input is 24 and 6, and the program must output 0.') },
    ],
    gen: (rng) => {
      const a = rng.int(0, 60), b = rng.int(1, 9);
      return { input: [a, b], expect: `machine.sout[0] = ${a % b}`, label: bi(`На входе ${a} и ${b}, и программа должна вывести ${a % b}.`, `The input is ${a} and ${b}, and the program must output ${a % b}.`) };
    },
    genCount: 5,
  },
  starter: `; Read a and b with IN and output the remainder of a divided by b\n        HALT\n`,
  pass: [REM_REF],
  fail: [
    `        IN\n        STORE a\n        IN\n        STORE b\n        LOAD a\n        SUB b\n        OUT\n        HALT\na:      DATA 0\nb:      DATA 0\n`,
    REM_REF.replace('        JN done        ; negative: a is already the remainder\n        STORE a\n', '        STORE a\n        JN done\n'),
  ],
};

const SUM0_REF = `loop:   IN
        JZ done        ; a zero ends the input
        ADD sum
        STORE sum
        JMP loop
done:   LOAD sum
        OUT
        HALT
sum:    DATA 0
`;

const sum0Label = (xs: number[]) => {
  const s = xs.reduce((a, b) => a + b, 0);
  return bi(`На входе ${[...xs, 0].join(', ')}, и программа должна вывести ${s}.`, `The input is ${[...xs, 0].join(', ')}, and the program must output ${s}.`);
};

export const P5_SUM0: MachineSet = {
  task: {
    id: 'csintro-part5-sum0',
    profile: 'toycpu',
    limit: 1000,
    cases: [
      { input: [5, 12, 3, 0], expect: 'machine.sout[0] = 20', label: sum0Label([5, 12, 3]) },
      { input: [0], expect: 'machine.sout[0] = 0', label: sum0Label([]) },
      { input: [9, 0], expect: 'machine.sout[0] = 9', label: sum0Label([9]) },
    ],
    gen: (rng) => {
      const xs = Array.from({ length: rng.int(1, 5) }, () => rng.int(1, 20));
      return { input: [...xs, 0], expect: `machine.sout[0] = ${xs.reduce((a, b) => a + b, 0)}`, label: sum0Label(xs) };
    },
    genCount: 5,
  },
  starter: `; Read numbers with IN until a 0 arrives and output their sum\n        HALT\n`,
  pass: [SUM0_REF],
  fail: [
    // Outputs the first number only.
    `        IN\n        OUT\n        HALT\n`,
    // Adds the numbers but never stops at the zero.
    SUM0_REF.replace('        JZ done        ; a zero ends the input\n', ''),
  ],
};

// ── the network ──

const PATH_REF = 'def packet_path(routers, start, address):\n    network = ".".join(address.split(".")[:3]) + ".0/24"\n    path = []\n    here = start\n    while here not in path:\n        path.append(here)\n        table = routers[here]\n        via = table.get(network, table.get("default"))\n        if via is None:\n            return None\n        if via == "deliver":\n            return path\n        here = via\n    return None\n';

const PATH_GEN = 'def gen(rng, i):\n    names = ["r1", "r2", "r3", "r4"]\n    nets = ["192.0.2", "198.51.100", "203.0.113"]\n    routers = {}\n    for r in names:\n        t = {}\n        for n in nets:\n            if rng.random() < 0.5:\n                t[n + ".0/24"] = rng.choice(["deliver"] + [x for x in names if x != r])\n        if rng.random() < 0.6:\n            t["default"] = rng.choice([x for x in names if x != r])\n        routers[r] = t\n    return [routers, rng.choice(names), rng.choice(nets + ["10.9.8"]) + "." + str(rng.randint(1, 254))]\n';

export const P5_PATH: CsTask = {
  id: 'csintro.exam.part5.path',
  title: bi('Путь пакета', 'The path of a packet'),
  prompt: bi(
    'Сеть состоит из маршрутизаторов, и у каждого своя таблица маршрутов. `routers` — словарь «имя маршрутизатора → таблица», а таблица — словарь, где ключ — сеть вида `"203.0.113.0/24"` или слово `"default"`. Значение в таблице — имя маршрутизатора, которому надо передать пакет, или слово `"deliver"`: сеть подключена прямо к этому маршрутизатору, и он доставляет пакет сам. Адрес входит в сеть /24, если у них совпадают первые три числа, а строка `"default"` действует, когда подходящей сети в таблице нет. Напишите функцию `packet_path(routers, start, address)`, которая возвращает список маршрутизаторов, через которые пройдёт пакет от `start`, включая тот, что его доставит. Если пакет упрётся в маршрутизатор без подходящей строки или пойдёт по кругу, функция возвращает `None`.',
    'A network is made of routers, each with its own routing table. `routers` is a dictionary “router name → table”, and a table is a dictionary whose key is a network such as `"203.0.113.0/24"` or the word `"default"`. A value in a table is the name of the router to pass the packet to, or the word `"deliver"`: the network is attached right to this router, and it delivers the packet itself. An address is in a /24 network when their first three numbers match, and the row `"default"` applies when the table has no matching network. Write a function `packet_path(routers, start, address)` that returns the list of routers the packet passes from `start`, including the one that delivers it. If the packet hits a router without a matching row or goes round in a circle, the function returns `None`.'),
  starter: 'def packet_path(routers, start, address):\n    network = ".".join(address.split(".")[:3]) + ".0/24"   # "203.0.113.7" -> "203.0.113.0/24"\n    ...\n\n\nnet = {\n    "r1": {"192.0.2.0/24": "deliver", "default": "r2"},\n    "r2": {"203.0.113.0/24": "r3", "default": "r1"},\n    "r3": {"203.0.113.0/24": "deliver"},\n}\nprint(packet_path(net, "r1", "203.0.113.7"))   # ["r1", "r2", "r3"]\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'packet_path', cases: [
      { args: [{ r1: { '192.0.2.0/24': 'deliver', default: 'r2' }, r2: { '203.0.113.0/24': 'r3', default: 'r1' }, r3: { '203.0.113.0/24': 'deliver' } }, 'r1', '203.0.113.7'], expect: ['r1', 'r2', 'r3'] },
      { args: [{ r1: { '192.0.2.0/24': 'deliver', default: 'r2' }, r2: { '203.0.113.0/24': 'r3', default: 'r1' }, r3: { '203.0.113.0/24': 'deliver' } }, 'r2', '192.0.2.10'], expect: ['r2', 'r1'] },
      { args: [{ r1: { default: 'r2' }, r2: { default: 'r1' } }, 'r1', '198.51.100.5'], expect: null },
      { args: [{ r1: { '192.0.2.0/24': 'deliver' } }, 'r1', '10.0.0.1'], expect: null },
    ] },
    { kind: 'property', id: 'random', fn: 'packet_path', ref: PATH_REF, gen: PATH_GEN, count: 100 },
  ],
  pass: [
    PATH_REF,
    'def packet_path(routers, start, address):\n    prefix = address.split(".")[:3]\n    path = [start]\n    while True:\n        table = routers[path[-1]]\n        via = None\n        for net, hop in table.items():\n            if net != "default" and net.split(".")[:3] == prefix:\n                via = hop\n        if via is None:\n            via = table.get("default")\n        if via is None:\n            return None\n        if via == "deliver":\n            return path\n        if via in path:\n            return None\n        path.append(via)\n',
  ],
  fail: [
    // Never notices a circle: stops only after a fixed number of hops and returns the path anyway.
    'def packet_path(routers, start, address):\n    network = ".".join(address.split(".")[:3]) + ".0/24"\n    path = []\n    here = start\n    for _ in range(10):\n        path.append(here)\n        via = routers[here].get(network, routers[here].get("default"))\n        if via is None or via == "deliver":\n            return path\n        here = via\n    return path\n',
    // Uses the default row before the matching network.
    PATH_REF.replace('table.get(network, table.get("default"))', 'table.get("default", table.get(network))'),
  ],
};

const HTTP_REF = 'def parse_response(text):\n    lines = text.split("\\n")\n    code = int(lines[0].split()[1])\n    length = None\n    for line in lines[1:]:\n        if line == "":\n            break\n        name, value = line.split(":", 1)\n        if name.strip().lower() == "content-length":\n            length = int(value.strip())\n    return [code, length]\n';

const HTTP_GEN = 'def gen(rng, i):\n    code, reason = rng.choice([[200, "OK"], [404, "Not Found"], [301, "Moved Permanently"], [500, "Internal Server Error"]])\n    heads = []\n    if rng.random() < 0.5:\n        heads.append(rng.choice(["Server", "server", "SERVER"]) + ": weather")\n    if rng.random() < 0.7:\n        heads.append(rng.choice(["Content-Length", "content-length", "CONTENT-LENGTH"]) + ":" + rng.choice(["", " ", "  "]) + str(rng.randint(0, 5000)))\n    if rng.random() < 0.5:\n        heads.insert(rng.randint(0, len(heads)), "Content-Type: text/plain")\n    body = rng.choice(["", "Content-Length: 7", "ok"])\n    return ["HTTP/1.1 " + str(code) + " " + reason + "\\n" + "\\n".join(heads) + "\\n\\n" + body]\n';

export const P5_HTTP: CsTask = {
  id: 'csintro.exam.part5.http',
  title: bi('Разбор ответа сервера', 'Reading a server’s response'),
  prompt: bi(
    'Программа получила ответ веб-сервера целиком, одной строкой. Строки ответа разделены знаком перевода строки `\\n`: первая строка — строка состояния вида `HTTP/1.1 404 Not Found`, за ней идут заголовки вида `Имя: значение`, затем пустая строка и тело ответа. Напишите функцию `parse_response(text)`, которая возвращает список из двух чисел: код состояния и значение заголовка `Content-Length`, или `None` на месте второго числа, если такого заголовка нет. Имена заголовков не зависят от регистра букв, а пробелов после двоеточия может быть сколько угодно, в том числе ни одного. Тело ответа заголовками не считается, даже если похоже на них.',
    'A program has received a web server’s whole response as one string. The lines of the response are separated by the newline `\\n`: the first line is the status line, such as `HTTP/1.1 404 Not Found`, then come headers of the form `Name: value`, then an empty line and the body. Write a function `parse_response(text)` that returns a list of two numbers: the status code and the value of the header `Content-Length`, or `None` in place of the second number if there is no such header. Header names do not depend on letter case, and there may be any number of spaces after the colon, including none. The body does not count as headers, even if it looks like them.'),
  starter: 'def parse_response(text):\n    lines = text.split("\\n")\n    ...\n\n\nprint(parse_response("HTTP/1.1 200 OK\\nContent-Type: text/plain\\nContent-Length: 12\\n\\nhello, world"))   # [200, 12]\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'parse_response', cases: [
      { args: ['HTTP/1.1 200 OK\nContent-Type: text/plain\nContent-Length: 12\n\nhello, world'], expect: [200, 12] },
      { args: ['HTTP/1.1 404 Not Found\ncontent-length:0\n\n'], expect: [404, 0] },
      { args: ['HTTP/1.1 301 Moved Permanently\nLocation: /new\n\nContent-Length: 5'], expect: [301, null] },
    ] },
    { kind: 'property', id: 'random', fn: 'parse_response', ref: HTTP_REF, gen: HTTP_GEN, count: 100 },
  ],
  pass: [
    HTTP_REF,
    'def parse_response(text):\n    head = text.split("\\n\\n", 1)[0]\n    first, *headers = head.split("\\n")\n    result = [int(first.split(" ")[1]), None]\n    for h in headers:\n        if ":" in h and h[:h.index(":")].lower() == "content-length":\n            result[1] = int(h[h.index(":") + 1:])\n    return result\n',
  ],
  fail: [
    // Reads the body as headers too.
    HTTP_REF.replace('        if line == "":\n            break\n', '        if ":" not in line:\n            continue\n'),
    // Compares header names with their case.
    HTTP_REF.replace('name.strip().lower() == "content-length"', 'name.strip() == "Content-Length"'),
  ],
};

// ── the library database ──

export const P5_SQL_AUTHORS: SqlTask = {
  id: 'csintro-part5-sql-authors',
  title: bi('Чьи книги читают', 'Whose books are read'),
  prompt: bi('Для каждого автора, чьи книги хоть раз брали, выведите имя автора и число выдач его книг. Сначала идут авторы с большим числом выдач, а при равном числе — по имени в алфавитном порядке.', 'For each author whose books have been taken at least once, show the author’s name and the number of loans of their books. Authors with more loans come first, and at an equal number they go by name in alphabetical order.'),
  starter: 'SELECT * FROM loans;',
  ref: 'SELECT books.author, COUNT(*) FROM loans JOIN books ON books.id = loans.book_id GROUP BY books.author ORDER BY COUNT(*) DESC, books.author',
  fail: [
    'SELECT books.author, COUNT(*) FROM books GROUP BY books.author ORDER BY COUNT(*) DESC, books.author',
    'SELECT books.author, COUNT(*) FROM loans JOIN books ON books.id = loans.book_id GROUP BY books.author ORDER BY books.author',
  ],
};

export const P5_SQL_OLD: SqlTask = {
  id: 'csintro-part5-sql-old',
  title: bi('Старые книги на руках', 'Old books out on loan'),
  prompt: bi('Выведите имя читателя и название книги для каждой книги, изданной раньше 1950 года, которую сейчас держат на руках, то есть ещё не вернули. Упорядочьте строки по названию книги.', 'Show the reader’s name and the book’s title for every book published before 1950 that is out on loan now, that is, not yet returned. Order the rows by the title of the book.'),
  starter: 'SELECT * FROM loans;',
  ref: 'SELECT readers.name, books.title FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.reader_id WHERE loans.returned IS NULL AND books.year < 1950 ORDER BY books.title',
  fail: [
    'SELECT readers.name, books.title FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.reader_id WHERE books.year < 1950 ORDER BY books.title',
    'SELECT readers.name, books.title FROM loans JOIN books ON books.id = loans.book_id JOIN readers ON readers.id = loans.reader_id WHERE loans.returned IS NULL ORDER BY books.title',
  ],
};

export const PART5_SQL: SqlTask[] = [P5_SQL_AUTHORS, P5_SQL_OLD];

// ── beyond: ipaddress ──

const ROUTE_REF = 'import ipaddress\n\n\ndef route(table, address):\n    addr = ipaddress.ip_address(address)\n    best = None\n    for net, via in table.items():\n        if net == "default":\n            continue\n        n = ipaddress.ip_network(net)\n        if addr in n and (best is None or n.prefixlen > best[0]):\n            best = (n.prefixlen, via)\n    if best is not None:\n        return best[1]\n    return table.get("default")\n';

const ROUTE_GEN = 'import ipaddress\n\n\ndef gen(rng, i):\n    table = {}\n    base = "10." + str(rng.randint(0, 3)) + "." + str(rng.randint(0, 3)) + "." + str(rng.randint(0, 255))\n    for plen in [8, 16, 20, 24, 28]:\n        if rng.random() < 0.6:\n            a = base if rng.random() < 0.7 else "10." + str(rng.randint(0, 3)) + ".9." + str(rng.randint(0, 255))\n            net = ipaddress.ip_network(a + "/" + str(plen), strict=False)\n            table[str(net)] = rng.choice(["eth0", "eth1", "eth2", "10.0.0.1"])\n    if rng.random() < 0.5:\n        table["default"] = "192.0.2.1"\n    addr = base if rng.random() < 0.6 else "10." + str(rng.randint(0, 3)) + "." + str(rng.randint(0, 3)) + "." + str(rng.randint(0, 255))\n    return [table, addr]\n';

export const P5_ROUTE: CsTask = {
  id: 'csintro.exam.part5.route',
  title: bi('Самая точная строка маршрута', 'The most specific route'),
  prompt: bi(
    'Этого не было в курсе. В курсе все сети в таблице маршрутов были вида /24, а настоящие таблицы хранят сети с любой длиной префикса: `"10.0.0.0/8"`, `"10.1.0.0/16"`, `"10.1.2.128/25"`. Адрес может входить сразу в несколько сетей таблицы, и тогда маршрутизатор выбирает строку с самым длинным префиксом, то есть самую точную. Напишите функцию `route(table, address)`, которая возвращает значение такой строки, значение строки `"default"`, если подходящей сети нет, или `None`, если нет и её. Воспользуйтесь модулем стандартной библиотеки `ipaddress`: его справка открыта в просмотрщике документации.',
    'This was not in the course. In the course every network in a routing table was a /24, while real tables hold networks with any prefix length: `"10.0.0.0/8"`, `"10.1.0.0/16"`, `"10.1.2.128/25"`. An address may be in several networks of the table at once, and then the router picks the row with the longest prefix, the most specific one. Write a function `route(table, address)` that returns the value of that row, the value of the row `"default"` if no network matches, or `None` if there is no such row either. Use the standard library module `ipaddress`: its page is open in the documentation viewer.'),
  starter: 'def route(table, address):\n    ...\n\n\ntable = {"10.0.0.0/8": "eth0", "10.1.0.0/16": "eth1", "10.1.2.128/25": "eth2", "default": "192.0.2.1"}\nprint(route(table, "10.1.2.200"))   # eth2\nprint(route(table, "10.1.9.9"))     # eth1\nprint(route(table, "8.8.8.8"))      # 192.0.2.1\n',
  tests: [
    { kind: 'values', id: 'example', fn: 'route', cases: [
      { args: [{ '10.0.0.0/8': 'eth0', '10.1.0.0/16': 'eth1', '10.1.2.128/25': 'eth2', default: '192.0.2.1' }, '10.1.2.200'], expect: 'eth2' },
      { args: [{ '10.0.0.0/8': 'eth0', '10.1.0.0/16': 'eth1', '10.1.2.128/25': 'eth2', default: '192.0.2.1' }, '10.1.2.100'], expect: 'eth1' },
      { args: [{ '10.0.0.0/8': 'eth0', '10.1.0.0/16': 'eth1', '10.1.2.128/25': 'eth2', default: '192.0.2.1' }, '8.8.8.8'], expect: '192.0.2.1' },
      { args: [{ '10.0.0.0/8': 'eth0' }, '11.0.0.1'], expect: null },
    ] },
    { kind: 'property', id: 'random', fn: 'route', ref: ROUTE_REF, gen: ROUTE_GEN, count: 100 },
  ],
  pass: [
    ROUTE_REF,
    'def route(table, address):\n    def num(a):\n        p = [int(x) for x in a.split(".")]\n        return ((p[0] * 256 + p[1]) * 256 + p[2]) * 256 + p[3]\n    a = num(address)\n    best, via = -1, table.get("default")\n    for net, hop in table.items():\n        if net == "default":\n            continue\n        base, plen = net.split("/")\n        plen = int(plen)\n        shift = 32 - plen\n        if a >> shift == num(base) >> shift and plen > best:\n            best, via = plen, hop\n    return via\n',
  ],
  fail: [
    // The first matching row, not the most specific one.
    'import ipaddress\n\n\ndef route(table, address):\n    addr = ipaddress.ip_address(address)\n    for net, via in table.items():\n        if net != "default" and addr in ipaddress.ip_network(net):\n            return via\n    return table.get("default")\n',
    // Forgets the default row.
    ROUTE_REF.replace('    return table.get("default")\n', '    return None\n'),
  ],
};

export const PART5_TASKS: CsTask[] = [P5_PATH, P5_HTTP, P5_ROUTE];
export const PART5_MACHINES: MachineSet[] = [P5_REM, P5_SUM0];
