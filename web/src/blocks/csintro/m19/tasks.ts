// Python editors of module 19: putting packets together by number (19.1),
// choosing the next hop from a routing table (19.2), the acknowledgement
// number of a receiver that checks checksums (19.3) and, for the exam, the
// text a receiver can already hand to the program.

import { bi } from '../../../core/i18n';
import type { Plain } from '../../../engine/code/types';
import type { CsTask } from '../shared';

const T = (...v: Plain[]): Plain => ({ $tuple: v });

// ── 19.1 ──

const ASM_REF = 'def assemble(packets, total):\n    parts = dict(packets)\n    for n in range(1, total + 1):\n        if n not in parts:\n            return None\n    return "".join(parts[n] for n in range(1, total + 1))\n';

export const ASSEMBLE: CsTask = {
  id: 'csintro-m19-assemble',
  title: bi('Собрать сводку из пакетов', 'Put the report together from packets'),
  prompt: bi(
    'Сделайте работу сервера из модели. Функция `assemble(packets, total)` получает пакеты в том порядке, в каком они пришли: список пар (номер, кусок текста), где номера идут от 1 до `total`. Верните текст, собранный по порядку номеров, а если какого-то пакета не хватает, верните `None`. Удобно сначала превратить список пар в словарь «номер → кусок» функцией `dict`, а потом пройти номера от 1 до `total`.',
    'Do the server’s work from the model. The function `assemble(packets, total)` gets the packets in the order they arrived: a list of pairs (number, piece of text), with numbers from 1 to `total`. Return the text put together in the order of the numbers, and if some packet is missing, return `None`. It is handy to turn the list of pairs into a dictionary “number → piece” with `dict` first and then go through the numbers from 1 to `total`.'),
  starter: {
    ru: 'def assemble(packets, total):\n    parts = dict(packets)   # номер -> кусок текста\n    ...\n\n\nprint(assemble([(2, " +4.5 C"), (1, "station 7:")], 2))   # station 7: +4.5 C\nprint(assemble([(1, "station 7:")], 2))                     # None\n',
    en: 'def assemble(packets, total):\n    parts = dict(packets)   # number -> piece of text\n    ...\n\n\nprint(assemble([(2, " +4.5 C"), (1, "station 7:")], 2))   # station 7: +4.5 C\nprint(assemble([(1, "station 7:")], 2))                     # None\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'assemble', cases: [
      { args: [[T(2, ' +4.5 C'), T(1, 'station 7:')], 2], expect: 'station 7: +4.5 C' },
      { args: [[T(1, 'station 7:')], 2], expect: null },
      { args: [[T(3, 'c'), T(1, 'a'), T(2, 'b')], 3], expect: 'abc' },
      { args: [[T(4, 'd'), T(1, 'a'), T(2, 'b')], 4], expect: null },
      { args: [[], 0], expect: '' },
    ] },
    { kind: 'property', id: 'random', fn: 'assemble', ref: ASM_REF, gen: 'def gen(rng, i):\n    total = rng.randint(1, 8)\n    pk = [(n, rng.choice(["ab", "c", "de", " ", "7"])) for n in range(1, total + 1)]\n    rng.shuffle(pk)\n    if rng.random() < 0.4:\n        pk.pop(rng.randrange(len(pk)))\n    return [pk, total]\n', count: 60 },
  ],
  pass: [ASM_REF, 'def assemble(packets, total):\n    ordered = sorted(packets)\n    if [n for n, _ in ordered] != list(range(1, total + 1)):\n        return None\n    return "".join(text for _, text in ordered)\n'],
  fail: [
    // Joins in the order of arrival.
    'def assemble(packets, total):\n    if len(packets) < total:\n        return None\n    return "".join(text for _, text in packets)\n',
    // Never notices a missing packet.
    'def assemble(packets, total):\n    return "".join(text for _, text in sorted(packets))\n',
  ],
};

// ── 19.2 ──

const HOP_REF = 'def next_hop(table, address):\n    network = ".".join(address.split(".")[:3]) + ".0/24"\n    if network in table:\n        return table[network]\n    return table.get("default")\n';

export const NEXT_HOP: CsTask = {
  id: 'csintro-m19-next-hop',
  title: bi('Кому передать пакет', 'Whom to pass the packet to'),
  prompt: bi(
    'Сделайте работу маршрутизатора. Таблица маршрутов — словарь, где ключ — сеть вида `"203.0.113.0/24"` или слово `"default"`, а значение — куда передать пакет. Все сети в таблице имеют вид /24, то есть адрес входит в сеть, если у них совпадают первые три числа. Функция `next_hop(table, address)` возвращает значение строки, в сеть которой входит адрес, а если такой строки нет — значение строки `"default"`. Если нет и её, верните `None`: пакет придётся выбросить.',
    'Do a router’s work. A routing table is a dictionary whose key is a network such as `"203.0.113.0/24"` or the word `"default"`, and whose value is where to pass the packet. All networks in the table are /24, so an address is in a network when their first three numbers match. The function `next_hop(table, address)` returns the value of the row whose network contains the address, and if there is no such row, the value of the `"default"` row. If there is none either, return `None`: the packet has to be dropped.'),
  starter: {
    ru: 'def next_hop(table, address):\n    network = ".".join(address.split(".")[:3]) + ".0/24"   # "203.0.113.10" -> "203.0.113.0/24"\n    ...\n\n\nr1 = {"192.0.2.0/24": "eth0", "198.51.100.0/24": "eth1", "203.0.113.0/24": "198.51.100.2"}\nprint(next_hop(r1, "203.0.113.10"))   # 198.51.100.2\nprint(next_hop(r1, "8.8.8.8"))        # None\n',
    en: 'def next_hop(table, address):\n    network = ".".join(address.split(".")[:3]) + ".0/24"   # "203.0.113.10" -> "203.0.113.0/24"\n    ...\n\n\nr1 = {"192.0.2.0/24": "eth0", "198.51.100.0/24": "eth1", "203.0.113.0/24": "198.51.100.2"}\nprint(next_hop(r1, "203.0.113.10"))   # 198.51.100.2\nprint(next_hop(r1, "8.8.8.8"))        # None\n',
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'next_hop', cases: [
      { args: [{ '192.0.2.0/24': 'eth0', '198.51.100.0/24': 'eth1', '203.0.113.0/24': '198.51.100.2' }, '203.0.113.10'], expect: '198.51.100.2' },
      { args: [{ '192.0.2.0/24': 'eth0', '198.51.100.0/24': 'eth1', '203.0.113.0/24': '198.51.100.2' }, '8.8.8.8'], expect: null },
      { args: [{ '192.0.2.0/24': 'eth0', default: '192.0.2.1' }, '203.0.113.10'], expect: '192.0.2.1' },
      { args: [{ '192.0.2.0/24': 'eth0', default: '192.0.2.1' }, '192.0.2.77'], expect: 'eth0' },
    ] },
    { kind: 'property', id: 'random', fn: 'next_hop', ref: HOP_REF, gen: 'def gen(rng, i):\n    nets = ["192.0.2", "198.51.100", "203.0.113", "10.1.2"]\n    table = {n + ".0/24": rng.choice(["eth0", "eth1", "192.0.2.1"]) for n in nets if rng.random() < 0.6}\n    if rng.random() < 0.5:\n        table["default"] = "198.51.100.1"\n    addr = rng.choice(nets + ["8.8.8"]) + "." + str(rng.randint(1, 254))\n    return [table, addr]\n', count: 60 },
  ],
  pass: [HOP_REF, 'def next_hop(table, address):\n    a = address.split(".")\n    for network, via in table.items():\n        if network != "default" and network.split(".")[:3] == a[:3]:\n            return via\n    return table["default"] if "default" in table else None\n'],
  fail: [
    'def next_hop(table, address):\n    return table.get("default")\n',
    'def next_hop(table, address):\n    network = ".".join(address.split(".")[:3]) + ".0/24"\n    return table.get(network)\n',
  ],
};

// ── 19.3 ──

const CHECKSUM = 'def checksum(data):\n    return sum(ord(c) for c in data) % 256\n';
const ACK_REF = `${CHECKSUM}\n\ndef ack(segments):\n    good = set()\n    for n, data, c in segments:\n        if checksum(data) == c:\n            good.add(n)\n    n = 1\n    while n in good:\n        n += 1\n    return n\n`;
const SEG_GEN = 'def gen(rng, i):\n    def checksum(data):\n        return sum(ord(c) for c in data) % 256\n    total = rng.randint(1, 7)\n    segs = []\n    for n in range(1, total + 1):\n        if rng.random() < 0.15:\n            continue\n        data = rng.choice(["station", " 7:", " +4.5", " C", ", wind"])\n        c = checksum(data)\n        if rng.random() < 0.2:\n            c = (c + 1) % 256\n        segs.append((n, data, c))\n    rng.shuffle(segs)\n    return [segs]\n';

export const ACK: CsTask = {
  id: 'csintro-m19-ack',
  title: bi('Какой номер подтвердить', 'Which number to acknowledge'),
  prompt: bi(
    'Сделайте работу получателя из модели. Каждый сегмент — тройка (номер, данные, контрольная сумма), и сегменты пришли в любом порядке. Контрольную сумму данных считает готовая функция `checksum`: в настоящем TCP она устроена иначе, но смысл тот же. Сегмент, у которого записанная сумма не совпала с посчитанной, получатель выбрасывает. Функция `ack(segments)` возвращает номер, который получатель напишет в подтверждении: первый номер, начиная с 1, которого среди целых сегментов нет.',
    'Do the receiver’s work from the model. Each segment is a triple (number, data, checksum), and the segments arrived in any order. The ready function `checksum` computes the checksum of the data: in real TCP it is built differently, but the idea is the same. The receiver drops a segment whose recorded sum does not match the computed one. The function `ack(segments)` returns the number the receiver will write in its acknowledgement: the first number, starting from 1, that is not among the intact segments.'),
  starter: {
    ru: `${CHECKSUM}\n\ndef ack(segments):\n    good = set()   # номера целых сегментов\n    ...\n\n\nprint(ack([(2, "b", 98), (1, "a", 97)]))   # 3\nprint(ack([(2, "b", 98), (1, "a", 0)]))    # 1: сегмент 1 повреждён\n`,
    en: `${CHECKSUM}\n\ndef ack(segments):\n    good = set()   # numbers of intact segments\n    ...\n\n\nprint(ack([(2, "b", 98), (1, "a", 97)]))   # 3\nprint(ack([(2, "b", 98), (1, "a", 0)]))    # 1: segment 1 is damaged\n`,
  },
  tests: [
    { kind: 'values', id: 'cases', fn: 'ack', cases: [
      { args: [[T(2, 'b', 98), T(1, 'a', 97)]], expect: 3 },
      { args: [[T(2, 'b', 98), T(1, 'a', 0)]], expect: 1 },
      { args: [[T(1, 'a', 97), T(3, 'c', 99)]], expect: 2 },
      { args: [[]], expect: 1 },
    ] },
    { kind: 'property', id: 'random', fn: 'ack', ref: ACK_REF, gen: SEG_GEN, count: 60 },
  ],
  pass: [ACK_REF, `${CHECKSUM}\n\ndef ack(segments):\n    good = sorted(n for n, d, c in segments if checksum(d) == c)\n    want = 1\n    for n in good:\n        if n == want:\n            want += 1\n    return want\n`],
  fail: [
    // Does not check the checksum.
    `${CHECKSUM}\n\ndef ack(segments):\n    have = {n for n, d, c in segments}\n    n = 1\n    while n in have:\n        n += 1\n    return n\n`,
    // Acknowledges past the gap.
    `${CHECKSUM}\n\ndef ack(segments):\n    good = [n for n, d, c in segments if checksum(d) == c]\n    return max(good) + 1 if good else 1\n`,
  ],
};

// ── the exam ──

const DELIV_REF = `${CHECKSUM}\n\ndef delivered(segments):\n    good = {}\n    for n, data, c in segments:\n        if checksum(data) == c:\n            good[n] = data\n    text = ""\n    n = 1\n    while n in good:\n        text += good[n]\n        n += 1\n    return text\n`;

export const DELIVERED: CsTask = {
  id: 'csintro-m19-ex-delivered',
  title: bi('Что уже можно отдать программе', 'What can already go to the program'),
  prompt: bi(
    'Получатель TCP отдаёт программе байты только по порядку: пока сегмента не хватает, всё, что пришло после него, ждёт. Каждый сегмент — тройка (номер, данные, контрольная сумма), сегменты пришли в любом порядке, а повреждённые, у которых сумма не совпала с посчитанной функцией `checksum`, выбрасываются. Напишите функцию `delivered(segments)`, которая возвращает текст, уже готовый для программы: данные целых сегментов 1, 2, 3 и так далее, склеенные по порядку до первого пропуска.',
    'A TCP receiver hands bytes to the program only in order: while a segment is missing, everything that came after it waits. Each segment is a triple (number, data, checksum), the segments arrived in any order, and damaged ones, whose sum does not match the one computed by `checksum`, are dropped. Write a function `delivered(segments)` that returns the text already ready for the program: the data of the intact segments 1, 2, 3 and so on, joined in order up to the first gap.'),
  starter: `${CHECKSUM}\n\ndef delivered(segments):\n    ...\n`,
  tests: [
    { kind: 'values', id: 'cases', fn: 'delivered', cases: [
      { args: [[T(2, 'b', 98), T(1, 'a', 97)]], expect: 'ab' },
      { args: [[T(2, 'b', 98), T(1, 'a', 0)]], expect: '' },
      { args: [[T(1, 'a', 97), T(3, 'c', 99)]], expect: 'a' },
      { args: [[]], expect: '' },
    ] },
    { kind: 'property', id: 'random', fn: 'delivered', ref: DELIV_REF, gen: SEG_GEN, count: 60 },
  ],
  pass: [DELIV_REF],
  fail: [
    `${CHECKSUM}\n\ndef delivered(segments):\n    return "".join(d for n, d, c in sorted(segments) if checksum(d) == c)\n`,
    `${CHECKSUM}\n\ndef delivered(segments):\n    good = {n: d for n, d, c in segments}\n    text = ""\n    n = 1\n    while n in good:\n        text += good[n]\n        n += 1\n    return text\n`,
  ],
};
