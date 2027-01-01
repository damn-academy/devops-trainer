// Python editors of module 18: the carousel of lesson 18.2 written as a
// function, and its variant for the module exam, which counts how long the
// editor waits for its turn.

import { bi } from '../../../core/i18n';
import type { CsTask } from '../shared';

const RR_REF = 'from collections import deque\n\n\ndef round_robin(jobs, quantum):\n    queue = deque(jobs.items())\n    t = 0\n    done = []\n    while queue:\n        name, left = queue.popleft()\n        run = min(quantum, left)\n        t += run\n        left -= run\n        if left > 0:\n            queue.append((name, left))\n        else:\n            done.append((name, t))\n    return done\n';
const RR_GEN = 'def gen(rng, i):\n    names = ["music", "download", "editor", "build", "search", "archive"]\n    k = rng.randint(1, 5)\n    jobs = {n: rng.randint(1, 120) for n in names[:k]}\n    return [jobs, rng.choice([5, 10, 20, 50])]\n';

export const ROUND_ROBIN: CsTask = {
  id: 'csintro-m18-round-robin',
  title: bi('Карусель на Python', 'The carousel in Python'),
  prompt: bi(
    'Запишите карусель из модели функцией. `round_robin(jobs, quantum)` получает словарь «имя программы → сколько миллисекунд работы ей осталось» и длину кванта. Программы получают процессор по кругу в порядке словаря, каждая не больше чем на квант; программа, у которой работа кончилась, уходит с карусели. Функция возвращает список пар (имя, момент окончания) в том порядке, в каком программы заканчивали работу. Очередь удобно держать в `deque` из модуля 11.',
    'Write the carousel of the model as a function. `round_robin(jobs, quantum)` gets a dictionary “program name → how many milliseconds of work it has left” and the length of the quantum. The programs get the processor round in turn in the order of the dictionary, each for at most a quantum; a program whose work is over leaves the carousel. The function returns a list of pairs (name, moment of finishing) in the order in which the programs finished. The queue is handy to keep in a `deque` from module 11.'),
  starter: {
    ru: 'from collections import deque\n\n\ndef round_robin(jobs, quantum):\n    queue = deque(jobs.items())   # пары (имя, сколько осталось)\n    t = 0\n    done = []\n    while queue:\n        ...\n    return done\n\n\nprint(round_robin({"music": 30, "editor": 10}, 20))   # [("editor", 30), ("music", 40)]\n',
    en: 'from collections import deque\n\n\ndef round_robin(jobs, quantum):\n    queue = deque(jobs.items())   # pairs (name, time left)\n    t = 0\n    done = []\n    while queue:\n        ...\n    return done\n\n\nprint(round_robin({"music": 30, "editor": 10}, 20))   # [("editor", 30), ("music", 40)]\n',
  },
  tests: [
    { kind: 'values', id: 'example', fn: 'round_robin', cases: [
      { args: [{ music: 30, editor: 10 }, 20], expect: [{ $tuple: ['editor', 30] }, { $tuple: ['music', 40] }] },
      { args: [{ a: 5 }, 50], expect: [{ $tuple: ['a', 5] }] },
      { args: [{ a: 100, b: 100 }, 50], expect: [{ $tuple: ['a', 150] }, { $tuple: ['b', 200] }] },
      { args: [{}, 10], expect: [] },
    ] },
    { kind: 'property', id: 'random', fn: 'round_robin', ref: RR_REF, gen: RR_GEN, count: 60 },
  ],
  pass: [RR_REF, 'def round_robin(jobs, quantum):\n    left = dict(jobs)\n    order = list(jobs)\n    t = 0\n    done = []\n    while order:\n        for name in list(order):\n            run = min(quantum, left[name])\n            t += run\n            left[name] -= run\n            if left[name] == 0:\n                done.append((name, t))\n                order.remove(name)\n    return done\n'],
  fail: [
    // Lets each program run to the end at once: first come, first served.
    'def round_robin(jobs, quantum):\n    t = 0\n    done = []\n    for name, left in jobs.items():\n        t += left\n        done.append((name, t))\n    return done\n',
    // Always spends a whole quantum, even when less work is left.
    RR_REF.replace('        t += run\n', '        t += quantum\n'),
  ],
};

const WAIT_REF = 'def editor_wait(ahead, quantum, key):\n    t = 0\n    for left in ahead:\n        t += min(quantum, left)\n    return max(0, t - key)\n';

export const EDITOR_WAIT: CsTask = {
  id: 'csintro-m18-ex-wait',
  title: bi('Сколько ждёт редактор', 'How long the editor waits'),
  prompt: bi(
    'Карусель начала новый круг в момент 0. Перед редактором в очереди стоят программы, и `ahead` — список того, сколько миллисекунд работы осталось у каждой. Каждая программа занимает процессор на квант `quantum` или меньше, если работы осталось меньше. Клавишу нажали в момент `key`, а редактор получит процессор, когда отработают все, кто перед ним. Напишите функцию `editor_wait(ahead, quantum, key)`, которая возвращает, сколько миллисекунд пройдёт от нажатия до того, как редактор получит процессор; если к моменту нажатия очередь уже прошла, ответ 0.',
    'The carousel started a new round at moment 0. Programs stand in the queue ahead of the editor, and `ahead` is the list of how many milliseconds of work each has left. Each program takes the processor for the quantum `quantum`, or less if less work is left. The key was pressed at moment `key`, and the editor gets the processor once everyone ahead of it has run. Write a function `editor_wait(ahead, quantum, key)` that returns how many milliseconds pass from the press until the editor gets the processor; if the queue has already passed by the moment of the press, the answer is 0.'),
  starter: 'def editor_wait(ahead, quantum, key):\n    ...\n',
  tests: [
    { kind: 'values', id: 'cases', fn: 'editor_wait', cases: [
      { args: [[100, 100, 100], 50, 5], expect: 145 },
      { args: [[100, 100, 100], 200, 5], expect: 295 },
      { args: [[10, 100], 50, 5], expect: 55 },
      { args: [[10], 50, 30], expect: 0 },
      { args: [[], 50, 5], expect: 0 },
    ] },
    { kind: 'property', id: 'random', fn: 'editor_wait', ref: WAIT_REF, gen: 'def gen(rng, i):\n    return [[rng.randint(1, 300) for _ in range(rng.randint(0, 5))], rng.choice([10, 20, 50, 100, 200]), rng.randint(0, 60)]\n', count: 60 },
  ],
  pass: [WAIT_REF, 'def editor_wait(ahead, quantum, key):\n    start = sum(min(quantum, x) for x in ahead)\n    return start - key if start > key else 0\n'],
  fail: [
    'def editor_wait(ahead, quantum, key):\n    return len(ahead) * quantum - key\n',
    'def editor_wait(ahead, quantum, key):\n    return sum(ahead) - key\n',
  ],
};
