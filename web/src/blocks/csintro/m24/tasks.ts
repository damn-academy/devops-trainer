// The editors of the final project (plan §7.1): a look at the data of each
// project, then the project editor whose goals are checked by the layer
// csintro.project (project-layer.ts). The reference and the typical wrong
// solutions are in solutions/; tests/csintro-m24-project.test.ts checks
// that each wrong solution fails the goal it is meant to fail.

import { bi } from '../../../core/i18n';
import type { CodeWidgetProps } from '../../../engine/code/widget';
import type { Section } from '../../../core/types';
import { editorProps, type CsTask } from '../shared';
import { PROJECT, type ArchiveTest, type RouterTest, type SearchTest, type TuringTest } from './project-layer';
import CITY from './data/city.txt?raw';
import ARCHIVE_REF from './solutions/archive_ref.py?raw';
import ARCHIVE_NOCHECK from './solutions/archive_nocheck.py?raw';
import ARCHIVE_RAW from './solutions/archive_raw.py?raw';
import ROUTER_REF from './solutions/router_ref.py?raw';
import ROUTER_SLOW from './solutions/router_slow.py?raw';
import ROUTER_WRONG from './solutions/router_wrong.py?raw';
import SEARCH_REF from './solutions/search_ref.py?raw';
import SEARCH_SCAN from './solutions/search_scan.py?raw';
import SEARCH_SUGGEST2 from './solutions/search_suggest2.py?raw';
import TURING_REF from './solutions/turing_ref.py?raw';
import TURING_WRONG from './solutions/turing_wrong.py?raw';

export const CITY_FILES = { 'city.txt': CITY };

const goal = (task: string, test: string, ru: string, en: string) => ({ id: test, label: bi(ru, en), check: { when: `code.tasks[id=${task}].tests[id=${test}].pass = true` } });

// ── project 1: the city router ──

export const ROUTER_LOOK: CsTask = {
  id: 'csintro-m24-router-look',
  title: bi('Карта города в файле', 'The city map in a file'),
  prompt: bi(
    'Программа читает файл `city.txt` с картой вымышленного города Веретеева и печатает его начало. Нажмите «Запустить» и посмотрите, как записана карта: в первой строке число перекрёстков и число улиц, а в каждой следующей строке одна улица — два перекрёстка и время проезда между ними в минутах.',
    'The program reads the file `city.txt` with the map of the invented town of Veretee and prints its beginning. Press “Run” and look at how the map is written: the first line holds the number of crossings and the number of streets, and every following line is one street: two crossings and the driving time between them in minutes.'),
  starter: {
    ru: "text = open('city.txt').read()\nlines = text.split('\\n')\nprint('Первая строка:', lines[0])\nfor line in lines[1:6]:\n    a, b, minutes = line.split()\n    print('улица от перекрёстка', a, 'до перекрёстка', b, '—', minutes, 'мин')\n",
    en: "text = open('city.txt').read()\nlines = text.split('\\n')\nprint('First line:', lines[0])\nfor line in lines[1:6]:\n    a, b, minutes = line.split()\n    print('a street from crossing', a, 'to crossing', b, '-', minutes, 'min')\n",
  },
  trace: false,
};

const ROUTER_TASK = 'csintro-m24-router';

export const ROUTER: CsTask = {
  id: ROUTER_TASK,
  title: bi('Маршрутизатор по городу', 'A router for the city'),
  prompt: bi(
    'Напишите четыре функции. `read_map(text)` превращает текст карты в граф в любом удобном вам виде; готовый вариант уже записан в заготовке, и его можно менять. `fastest(graph, a, b)` возвращает самый быстрый путь от перекрёстка `a` до перекрёстка `b` списком номеров перекрёстков от `a` до `b`. `fewest(graph, a, b)` возвращает путь, который проходит меньше всего улиц. `detour(graph, a, b, closed)` возвращает самый быстрый путь, который не проходит по закрытой улице `closed`: это пара перекрёстков, и улица закрыта в обе стороны. Если пути нет, функция возвращает `None`. Проверка вызывает `read_map` с картами других городов и сверяет длину каждого пути с лучшей возможной. Пробные запуски держите под строкой `if __name__ == \'__main__\':`, как в заготовке: проверка их не выполняет.',
    'Write four functions. `read_map(text)` turns the text of a map into a graph in any form you like; a ready version is already in the starter, and you may change it. `fastest(graph, a, b)` returns the fastest route from crossing `a` to crossing `b` as a list of crossing numbers from `a` to `b`. `fewest(graph, a, b)` returns the route through the fewest streets. `detour(graph, a, b, closed)` returns the fastest route that does not use the closed street `closed`: it is a pair of crossings, and the street is closed in both directions. If there is no route, the function returns `None`. The check calls `read_map` with the maps of other towns and compares the length of every route with the best possible one. Keep trial runs under the line `if __name__ == \'__main__\':`, as in the starter: the check does not run them.'),
  starter: {
    ru: "def read_map(text):\n    # Граф: для каждого перекрёстка список пар (сосед, минуты).\n    lines = text.split('\\n')\n    n, m = map(int, lines[0].split())\n    graph = {v: [] for v in range(n)}\n    for line in lines[1:1 + m]:\n        a, b, minutes = map(int, line.split())\n        graph[a].append((b, minutes))\n        graph[b].append((a, minutes))\n    return graph\n\n\ndef fastest(graph, a, b):\n    ...\n\n\ndef fewest(graph, a, b):\n    ...\n\n\ndef detour(graph, a, b, closed):\n    ...\n\n\nif __name__ == '__main__':\n    graph = read_map(open('city.txt').read())\n    print(fastest(graph, 0, 299))\n",
    en: "def read_map(text):\n    # The graph: for every crossing a list of pairs (neighbour, minutes).\n    lines = text.split('\\n')\n    n, m = map(int, lines[0].split())\n    graph = {v: [] for v in range(n)}\n    for line in lines[1:1 + m]:\n        a, b, minutes = map(int, line.split())\n        graph[a].append((b, minutes))\n        graph[b].append((a, minutes))\n    return graph\n\n\ndef fastest(graph, a, b):\n    ...\n\n\ndef fewest(graph, a, b):\n    ...\n\n\ndef detour(graph, a, b, closed):\n    ...\n\n\nif __name__ == '__main__':\n    graph = read_map(open('city.txt').read())\n    print(fastest(graph, 0, 299))\n",
  },
  tests: [
    { kind: 'layer:csintro.project.router', id: 'right', cities: [[11, 300, [17, 17, 17]], [12, 800, [17, 16, 16]]] } as RouterTest,
    { kind: 'layer:csintro.project.router', id: 'fast', cities: [], timed: { seed: 13, n: 2000, perKind: 3, seconds: 0.1 } } as RouterTest,
  ],
  layers: PROJECT,
  goals: [
    goal(ROUTER_TASK, 'right', 'Цель 1: все 100 запросов на картах из 300 и 800 перекрёстков получают верный путь лучшей длины', 'Goal 1: all 100 queries on maps of 300 and 800 crossings get a right route of the best length'),
    goal(ROUTER_TASK, 'fast', 'Цель 2: на карте из 2 000 перекрёстков каждый запрос занимает меньше 0,1 секунды', 'Goal 2: on a map of 2,000 crossings every query takes less than 0.1 seconds'),
  ],
  pass: [ROUTER_REF],
  fail: [ROUTER_SLOW, ROUTER_WRONG],
};

// ── project 2: the archiver ──

export const ARCHIVE_LOOK: CsTask = {
  id: 'csintro-m24-archive-look',
  title: bi('Каталог, который нужно сжать', 'The catalogue to compress'),
  prompt: bi(
    'Модуль `library` выдаёт каталог библиотеки: записи о вымышленных книгах. Программа печатает две записи и считает, сколько раз в тексте каталога встречаются самые частые знаки. Нажмите «Запустить» и сравните, насколько часто встречается пробел и как редко встречаются заглавные буквы: на этой разнице и строится сжатие.',
    'The module `library` gives the library catalogue: records of invented books. The program prints two records and counts how often the most frequent characters occur in the text of the catalogue. Press “Run” and compare how often the space occurs and how rarely the capital letters do: compression is built on this difference.'),
  starter: {
    ru: "import library\nfrom collections import Counter\n\ntext = library.text('ru', 20000)\nprint(text.split('\\n')[0])\nprint(text.split('\\n')[1])\nprint('Знаков в тексте:', len(text), 'байтов в UTF-8:', len(text.encode('utf-8')))\nfor ch, n in Counter(text).most_common(8):\n    print(repr(ch), n)\n",
    en: "import library\nfrom collections import Counter\n\ntext = library.text('en', 20000)\nprint(text.split('\\n')[0])\nprint(text.split('\\n')[1])\nprint('Characters:', len(text), 'bytes in UTF-8:', len(text.encode('utf-8')))\nfor ch, n in Counter(text).most_common(8):\n    print(repr(ch), n)\n",
  },
  layers: PROJECT,
  trace: false,
};

const ARCHIVE_TASK = 'csintro-m24-archive';

export const ARCHIVE: CsTask = {
  id: ARCHIVE_TASK,
  title: bi('Архиватор', 'An archiver'),
  prompt: bi(
    'Напишите две функции. `compress(text)` получает строку и возвращает архив — значение типа `bytes`. `decompress(data)` получает архив и возвращает исходную строку. Если архив повреждён, `decompress` должна завершиться ошибкой, например `raise ValueError(\'архив повреждён\')`, а не вернуть другой текст. Сжимайте кодом Хаффмана, а RLE или словарный метод можно добавить по желанию. Готовые модули сжатия (`zlib`, `gzip`, `bz2`, `lzma`, `zipfile`) в проекте не используются, а модули `struct`, `binascii`, `heapq` и `collections` использовать можно. Пробные запуски держите под строкой `if __name__ == \'__main__\':`.',
    'Write two functions. `compress(text)` gets a string and returns an archive, a value of type `bytes`. `decompress(data)` gets an archive and returns the original string. If the archive is damaged, `decompress` must end with an error, for example `raise ValueError(\'damaged archive\')`, instead of returning another text. Compress with a Huffman code; RLE or a dictionary method may be added if you like. Ready compression modules (`zlib`, `gzip`, `bz2`, `lzma`, `zipfile`) are not used in the project, while the modules `struct`, `binascii`, `heapq` and `collections` may be used. Keep trial runs under the line `if __name__ == \'__main__\':`.'),
  starter: {
    ru: "def compress(text):\n    ...\n\n\ndef decompress(data):\n    ...\n\n\nif __name__ == '__main__':\n    import library\n    text = library.text('ru', 20000)\n    data = compress(text)\n    print('Размер архива:', len(data), 'из', len(text.encode('utf-8')))\n    print('Распаковка вернула исходный текст:', decompress(data) == text)\n",
    en: "def compress(text):\n    ...\n\n\ndef decompress(data):\n    ...\n\n\nif __name__ == '__main__':\n    import library\n    text = library.text('en', 20000)\n    data = compress(text)\n    print('Archive size:', len(data), 'of', len(text.encode('utf-8')))\n    print('Unpacking returned the original text:', decompress(data) == text)\n",
  },
  tests: [
    {
      kind: 'structure',
      id: 'own',
      rules: ['zlib', 'gzip', 'bz2', 'lzma', 'zipfile'].map((m) => ({ rule: { import: m }, must: false, say: bi(`В проекте сжатие пишется своё, поэтому модуль \`${m}\` не используется.`, `The project writes its own compression, so the module \`${m}\` is not used.`) })),
    },
    { kind: 'layer:csintro.project.archive', id: 'round', which: 'round' } as ArchiveTest,
    { kind: 'layer:csintro.project.archive', id: 'ratio', which: 'ratio', ratio: 0.6 } as ArchiveTest,
    { kind: 'layer:csintro.project.archive', id: 'damage', which: 'damage' } as ArchiveTest,
  ],
  layers: PROJECT,
  goals: [
    goal(ARCHIVE_TASK, 'round', 'Цель 1: распаковка возвращает исходный текст на 30 текстах, среди которых пустой и односимвольный', 'Goal 1: unpacking returns the original text on 30 texts, including the empty and one-character ones'),
    goal(ARCHIVE_TASK, 'ratio', 'Цель 2: архив эталонного каталога занимает не больше 0,6 его размера', 'Goal 2: the archive of the reference catalogue takes at most 0.6 of its size'),
    goal(ARCHIVE_TASK, 'damage', 'Цель 3: повреждённый архив распознаётся', 'Goal 3: a damaged archive is recognised'),
    goal(ARCHIVE_TASK, 'own', 'Условие: сжатие своё, без готовых модулей сжатия', 'Condition: the compression is your own, without ready compression modules'),
  ],
  pass: [ARCHIVE_REF],
  fail: [ARCHIVE_NOCHECK, ARCHIVE_RAW, 'import zlib\n\n\ndef compress(text):\n    return zlib.compress(text.encode())\n\n\ndef decompress(data):\n    return zlib.decompress(data).decode()\n'],
};

// ── project 3: your own Turing machine ──

export const TURING_LOOK: CsTask = {
  id: 'csintro-m24-turing-look',
  title: bi('Машина в виде словаря', 'A machine as a dictionary'),
  prompt: bi(
    'Так в проекте записывается машина Тьюринга: словарь с начальным состоянием, пустым символом и правилами. Правило `(\'scan\', \'1\'): (\'1\', \'R\', \'scan\')` читается так: в состоянии `scan` под головкой `1` — записать `1`, сдвинуться вправо и остаться в `scan`. Программа выполняет первые шаги этой машины вручную и печатает ленту. Нажмите «Запустить» и проследите, как головка доходит до конца числа и возвращается с переносом.',
    'This is how the project writes a Turing machine: a dictionary with the starting state, the blank symbol and the rules. The rule `(\'scan\', \'1\'): (\'1\', \'R\', \'scan\')` reads: in the state `scan` with `1` under the head, write `1`, move right and stay in `scan`. The program runs the first steps of this machine by hand and prints the tape. Press “Run” and follow how the head reaches the end of the number and comes back with the carry.'),
  starter: {
    ru: "INC = {'start': 'scan', 'blank': '_', 'rules': {\n    ('scan', '0'): ('0', 'R', 'scan'), ('scan', '1'): ('1', 'R', 'scan'), ('scan', '_'): ('_', 'L', 'carry'),\n    ('carry', '1'): ('0', 'L', 'carry'), ('carry', '0'): ('1', 'N', 'done'), ('carry', '_'): ('1', 'N', 'done'),\n}}\n\ntape = {0: '1', 1: '0', 2: '1', 3: '1'}   # номер клетки: символ\nstate, head = INC['start'], 0\nwhile (state, tape.get(head, '_')) in INC['rules']:\n    write, move, state = INC['rules'][(state, tape.get(head, '_'))]\n    tape[head] = write\n    head += {'L': -1, 'R': 1, 'N': 0}[move]\n    cells = ''.join(tape.get(i, '_') for i in range(-1, 5))\n    print(state.ljust(6), cells, ' головка над клеткой', head)\n",
    en: "INC = {'start': 'scan', 'blank': '_', 'rules': {\n    ('scan', '0'): ('0', 'R', 'scan'), ('scan', '1'): ('1', 'R', 'scan'), ('scan', '_'): ('_', 'L', 'carry'),\n    ('carry', '1'): ('0', 'L', 'carry'), ('carry', '0'): ('1', 'N', 'done'), ('carry', '_'): ('1', 'N', 'done'),\n}}\n\ntape = {0: '1', 1: '0', 2: '1', 3: '1'}   # cell number: symbol\nstate, head = INC['start'], 0\nwhile (state, tape.get(head, '_')) in INC['rules']:\n    write, move, state = INC['rules'][(state, tape.get(head, '_'))]\n    tape[head] = write\n    head += {'L': -1, 'R': 1, 'N': 0}[move]\n    cells = ''.join(tape.get(i, '_') for i in range(-1, 5))\n    print(state.ljust(6), cells, ' head over cell', head)\n",
  },
  trace: false,
};

const TURING_TASK = 'csintro-m24-turing';

export const TURING: CsTask = {
  id: TURING_TASK,
  title: bi('Интерпретатор и три машины', 'An interpreter and three machines'),
  prompt: bi(
    'Напишите функцию `run(machine, tape, limit)`. Машина записана словарём, как в примере выше: `\'start\'` — начальное состояние, `\'blank\'` — пустой символ, `\'rules\'` — правила вида `(состояние, символ): (символ, ход, состояние)`, где ход — `\'L\'`, `\'R\'` или `\'N\'` (стоять на месте). Строка `tape` записана в клетки 0, 1, 2 и так далее, головка стоит над клеткой 0, а клетка слева от клетки k имеет номер k − 1. Функция возвращает список конфигураций: первая — начальная, затем по одной после каждого шага. Машина останавливается, когда для её состояния и символа под головкой нет правила, а функция делает не больше `limit` шагов. Конфигурация — кортеж `(состояние, номер клетки под головкой, словарь {номер клетки: символ})`, где в словаре есть все непустые клетки. Затем запишите три машины: `ADD` складывает два двоичных числа на ленте вида `101+11` и оставляет на ленте только их сумму, `ABC` останавливается в состоянии `\'yes\'`, если лента имеет вид aⁿbⁿcⁿ (при n = 0 лента пуста), и в состоянии `\'no\'` в остальных случаях, а `MINE` решает задачу по вашему выбору на лентах из списка `MINE_TAPES`.',
    'Write a function `run(machine, tape, limit)`. A machine is a dictionary, as in the example above: `\'start\'` is the starting state, `\'blank\'` the blank symbol, and `\'rules\'` the rules of the form `(state, symbol): (symbol, move, state)`, where the move is `\'L\'`, `\'R\'` or `\'N\'` (stay). The string `tape` is written into cells 0, 1, 2 and so on, the head is over cell 0, and the cell to the left of cell k is numbered k − 1. The function returns a list of configurations: the first is the starting one, then one after every step. The machine halts when no rule fits its state and the symbol under the head, and the function makes at most `limit` steps. A configuration is a tuple `(state, number of the cell under the head, dictionary {cell number: symbol})` holding every non-blank cell. Then write three machines: `ADD` adds two binary numbers on a tape like `101+11` and leaves only their sum on the tape, `ABC` halts in the state `\'yes\'` if the tape has the form aⁿbⁿcⁿ (for n = 0 the tape is empty) and in the state `\'no\'` otherwise, and `MINE` solves a task of your choice on the tapes of the list `MINE_TAPES`.'),
  starter: {
    ru: "def run(machine, tape, limit):\n    ...\n\n\nADD = {'start': 'q0', 'blank': '_', 'rules': {}}\nABC = {'start': 'q0', 'blank': '_', 'rules': {}}\nMINE = {'start': 'q0', 'blank': '_', 'rules': {}}\nMINE_TAPES = []\n\n\nif __name__ == '__main__':\n    for conf in run(ADD, '10+1', 50):\n        print(conf)\n",
    en: "def run(machine, tape, limit):\n    ...\n\n\nADD = {'start': 'q0', 'blank': '_', 'rules': {}}\nABC = {'start': 'q0', 'blank': '_', 'rules': {}}\nMINE = {'start': 'q0', 'blank': '_', 'rules': {}}\nMINE_TAPES = []\n\n\nif __name__ == '__main__':\n    for conf in run(ADD, '10+1', 50):\n        print(conf)\n",
  },
  tests: [
    { kind: 'layer:csintro.project.turing', id: 'interp', which: 'interp', seed: 1936, count: 20 } as TuringTest,
    { kind: 'layer:csintro.project.turing', id: 'add', which: 'add' } as TuringTest,
    { kind: 'layer:csintro.project.turing', id: 'abc', which: 'abc' } as TuringTest,
    { kind: 'layer:csintro.project.turing', id: 'mine', which: 'mine' } as TuringTest,
  ],
  layers: PROJECT,
  goals: [
    goal(TURING_TASK, 'interp', 'Цель 1: интерпретатор даёт те же конфигурации, что движок машин Тьюринга, на 20 скрытых машинах', 'Goal 1: the interpreter gives the same configurations as the Turing machine engine on 20 hidden machines'),
    goal(TURING_TASK, 'add', 'Цель 2: машина ADD проходит 12 тестовых лент', 'Goal 2: the machine ADD passes 12 test tapes'),
    goal(TURING_TASK, 'abc', 'Цель 3: машина ABC проходит 15 тестовых лент', 'Goal 3: the machine ABC passes 15 test tapes'),
    goal(TURING_TASK, 'mine', 'Цель 4: своя машина MINE останавливается на каждой из своих лент', 'Goal 4: your machine MINE halts on each of its tapes'),
  ],
  pass: [TURING_REF],
  fail: [TURING_WRONG, TURING_REF.replace("('erase', '1'): ('_', 'R', 'erase'),", "('erase', '1'): ('1', 'R', 'erase'),")],
};

// ── project 4: the library search ──

export const SEARCH_LOOK: CsTask = {
  id: 'csintro-m24-search-look',
  title: bi('Каталог из 2 000 книг', 'A catalogue of 2,000 books'),
  prompt: bi(
    'Модуль `library` выдаёт каталог из 2 000 вымышленных книг: у каждой книги есть номер в списке и запись с названием, местом действия, героями и темами. Программа ищет книги о маяке самым прямым способом: просматривает все записи подряд и считает, сколько записей ей пришлось прочитать. Нажмите «Запустить».',
    'The module `library` gives a catalogue of 2,000 invented books: each book has a number in the list and a record with the title, the setting, the characters and the themes. The program looks for books about a lighthouse in the most direct way: it reads every record in turn and counts how many records it had to read. Press “Run”.'),
  starter: {
    ru: "import library\n\nbooks = library.books('ru')\nprint(books[0])\nread = 0\nfound = []\nfor i, record in enumerate(books):\n    read += 1\n    if 'маяк' in record.lower():\n        found.append(i)\nprint('Нашлось книг:', len(found), 'прочитано записей:', read)\n",
    en: "import library\n\nbooks = library.books('en')\nprint(books[0])\nread = 0\nfound = []\nfor i, record in enumerate(books):\n    read += 1\n    if 'lighthouse' in record.lower():\n        found.append(i)\nprint('Books found:', len(found), 'records read:', read)\n",
  },
  layers: PROJECT,
  trace: false,
};

const SEARCH_TASK = 'csintro-m24-search';

export const SEARCH: CsTask = {
  id: SEARCH_TASK,
  title: bi('Поисковик по библиотеке', 'A search engine for the library'),
  prompt: bi(
    'Напишите три функции. `build_index(books)` получает список записей и строит индекс в любом удобном вам виде. `search(index, query)` возвращает номера книг, в записи которых есть каждое слово запроса, не больше десяти номеров. Слова — это последовательности букв и цифр без учёта регистра, их даёт `re.findall(r\'\\w+\', text.lower())`. Книги идут по убыванию суммы: сколько раз в записи встречаются слова запроса, а при равной сумме — по возрастанию номера. `suggest(index, word)` получает слово, которого нет в каталоге, и возвращает слово каталога, которое отличается от него одной правкой: одна буква вставлена, удалена или заменена. Пробные запуски держите под строкой `if __name__ == \'__main__\':`.',
    'Write three functions. `build_index(books)` gets the list of records and builds an index in any form you like. `search(index, query)` returns the numbers of the books whose record contains every word of the query, at most ten numbers. Words are runs of letters and digits, case ignored; `re.findall(r\'\\w+\', text.lower())` gives them. The books go in descending order of the sum of how many times the words of the query occur in the record, and books with an equal sum go in ascending order of number. `suggest(index, word)` gets a word that is not in the catalogue and returns a catalogue word that differs from it by one edit: one letter inserted, deleted or replaced. Keep trial runs under the line `if __name__ == \'__main__\':`.'),
  starter: {
    ru: "import re\n\n\ndef build_index(books):\n    ...\n\n\ndef search(index, query):\n    ...\n\n\ndef suggest(index, word):\n    ...\n\n\nif __name__ == '__main__':\n    import library\n    books = library.books('ru')\n    index = build_index(books)\n    print(search(index, 'маяк капитан'))\n    print(suggest(index, 'капитна'))\n",
    en: "import re\n\n\ndef build_index(books):\n    ...\n\n\ndef search(index, query):\n    ...\n\n\ndef suggest(index, word):\n    ...\n\n\nif __name__ == '__main__':\n    import library\n    books = library.books('en')\n    index = build_index(books)\n    print(search(index, 'lighthouse captain'))\n    print(suggest(index, 'captian'))\n",
  },
  tests: [
    { kind: 'layer:csintro.project.search', id: 'right', which: 'ok' } as SearchTest,
    { kind: 'layer:csintro.project.search', id: 'speed', which: 'speed', factor: 20 } as SearchTest,
    { kind: 'layer:csintro.project.search', id: 'suggest', which: 'suggest' } as SearchTest,
  ],
  layers: PROJECT,
  goals: [
    goal(SEARCH_TASK, 'right', 'Цель 1: верные книги в верном порядке на 50 скрытых запросах', 'Goal 1: the right books in the right order on 50 hidden queries'),
    goal(SEARCH_TASK, 'speed', 'Цель 2: поиск по индексу выполняет хотя бы в 20 раз меньше операций, чем полный перебор', 'Goal 2: the search through the index takes at least 20 times fewer operations than a full scan'),
    goal(SEARCH_TASK, 'suggest', 'Цель 3: подсказка находит слово на расстоянии 1', 'Goal 3: the suggestion finds a word at distance 1'),
  ],
  pass: [SEARCH_REF],
  fail: [SEARCH_SCAN, SEARCH_SUGGEST2],
};

export const M24_TASK_LIST: CsTask[] = [ROUTER_LOOK, ROUTER, ARCHIVE_LOOK, ARCHIVE, TURING_LOOK, TURING, SEARCH_LOOK, SEARCH];

/** An editor section of a project lesson; the router's editors also get the map file. */
export function projectEditor(id: string, t: CsTask, step: Section['step'], files?: Record<string, string>): Section {
  const props: CodeWidgetProps = { ...editorProps(t, t.trace ?? false), ...(files ? { files } : {}) };
  return { id, kind: 'widget', step, widget: 'code', props };
}
