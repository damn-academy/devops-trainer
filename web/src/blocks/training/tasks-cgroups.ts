// Tasks of lesson 5 «Контрольные группы: сколько процесс потребляет»
// (text-2.ru.md, deep.cgroups · try). The v86 goals run as steps of the
// theory lesson (deep.step, one machine for the lesson) and as the trainer
// lesson training.cgroups (linux.lab, from scratch). lab-deep boots the lab
// kernel with CFS bandwidth control (PROFILE_KERNELS in
// scripts/build-lab-image.mjs), so cpu.max and the throttling counters of
// cpu.stat are real, and `burner` (scripts/lab-deep/burner) is the load.

import { bi } from '../../core/i18n';
import type { Facts } from '../../core/types';
import { anyOut, deepLab, has, hostMachine, outs, tag, tags, type DeepGoal } from './lab';

const LAB = '/sys/fs/cgroup/lab';

/** The group `lab`: its controllers, limits, counters and processes (with their names). */
const CG_PROBE = {
  id: 'cg',
  on: 'host',
  cmd: [
    'echo "@root $(cat /sys/fs/cgroup/cgroup.subtree_control)"',
    `if [ -d ${LAB} ]; then`,
    `  echo "@ctl $(cat ${LAB}/cgroup.controllers)"`,
    `  for f in memory.max memory.swap.max cpu.max cpu.stat pids.max memory.events pids.events; do if [ -e ${LAB}/$f ]; then echo "@$f $(tr '\\n' ' ' < ${LAB}/$f)"; else echo "@$f!"; fi; done`,
    `  for p in $(cat ${LAB}/cgroup.procs); do echo "@proc $p $(cat /proc/$p/comm 2>/dev/null)"; done`,
    'else echo "@nolab"; fi',
  ].join('\n'),
};

const exists = (f: Facts) => !has(f, 'cg', 'nolab') && has(f, 'cg', 'ctl');
const val = (f: Facts, file: string) => (has(f, 'cg', file) ? tag(f, 'cg', file) : null);
const counter = (f: Facts, file: string, name: string) => Number(new RegExp(`(?:^|\\s)${name} (\\d+)`).exec(val(f, file) ?? '')?.[1] ?? 0);
const members = (f: Facts) => tags(f, 'cg', 'proc').map((s) => ({ pid: Number(s.split(' ')[0]), name: s.split(' ')[1] ?? '' }));
const controllers = (f: Facts) => tag(f, 'cg', 'ctl').split(/\s+/);

export const CGROUPS_TASKS: DeepGoal[] = [
  {
    id: 'create',
    prompt: bi(
      'Посмотрите, какие контроллеры доступны дочерним группам корня: `cat /sys/fs/cgroup/cgroup.subtree_control`. Если `memory`, `cpu` и `pids` в списке нет, включите их, затем создайте группу `/sys/fs/cgroup/lab`.',
      'See which controllers the root makes available to its child groups: `cat /sys/fs/cgroup/cgroup.subtree_control`. If `memory`, `cpu` and `pids` are not in the list, enable them, then create the group `/sys/fs/cgroup/lab`.',
    ),
    reads: ['cg'],
    check: {
      when: (f) => exists(f) && ['memory', 'cpu', 'pids'].every((c) => controllers(f).includes(c)),
      fail: [{ if: (f) => exists(f), say: bi('Группа `lab` создана, но контроллеры `memory`, `cpu` и `pids` для неё не включены: `echo "+memory +cpu +pids" > /sys/fs/cgroup/cgroup.subtree_control`.', 'The group `lab` exists, but the `memory`, `cpu` and `pids` controllers are not enabled for it: `echo "+memory +cpu +pids" > /sys/fs/cgroup/cgroup.subtree_control`.') }],
    },
    chips: 'cat /sys/fs/cgroup/cgroup.subtree_control',
    docRef: { url: 'https://docs.kernel.org/admin-guide/cgroup-v2.html#controlling-controllers', label: 'cgroup-v2 · subtree_control' },
    hints: { H1: bi('`echo "+memory +cpu +pids" > /sys/fs/cgroup/cgroup.subtree_control`.', '`echo "+memory +cpu +pids" > /sys/fs/cgroup/cgroup.subtree_control`.') },
  },
  {
    id: 'limits',
    prompt: bi(
      'Задайте группе `lab` лимит памяти 50 МиБ без подкачки, пятую часть одного ядра процессора и не больше 20 процессов.',
      'Give the group `lab` a memory limit of 50 MiB with no swap, a fifth of one CPU core and at most 20 processes.',
    ),
    reads: ['cg'],
    check: {
      when: (f) =>
        val(f, 'memory.max') === '52428800' &&
        (val(f, 'memory.swap.max') === null || val(f, 'memory.swap.max') === '0') &&
        val(f, 'cpu.max') === '20000 100000' &&
        val(f, 'pids.max') === '20',
      fail: [
        {
          if: (f) => !!val(f, 'memory.max') && val(f, 'memory.max') !== 'max' && val(f, 'memory.max') !== '52428800',
          say: bi(
            'Лимит памяти должен быть 50 МиБ, то есть 52428800 байт. Запись `echo 50M > memory.max` ядро считает в мебибайтах.',
            'The memory limit must be 50 MiB, that is 52428800 bytes. The kernel reads `echo 50M > memory.max` in mebibytes.',
          ),
        },
      ],
    },
    hints: {
      H1: bi('Каждый лимит — это запись в свой файл: `memory.max`, `memory.swap.max`, `cpu.max`, `pids.max`.', 'Each limit is a write into its own file: `memory.max`, `memory.swap.max`, `cpu.max`, `pids.max`.'),
      H2: bi('`echo 50M > memory.max`, `echo 0 > memory.swap.max`, `echo "20000 100000" > cpu.max`, `echo 20 > pids.max`.', '`echo 50M > memory.max`, `echo 0 > memory.swap.max`, `echo "20000 100000" > cpu.max`, `echo 20 > pids.max`.'),
    },
  },
  {
    id: 'enter',
    prompt: bi(
      'Запустите новую оболочку `sh`, перенесите её в группу `lab`, записав её номер в `cgroup.procs`, и убедитесь по `/proc/self/cgroup`, что она там.',
      'Start a new shell `sh`, move it into the group `lab` by writing its PID into `cgroup.procs`, and make sure from `/proc/self/cgroup` that it is there.',
    ),
    reads: ['cg'],
    term: true,
    check: {
      when: (f) => members(f).some((p) => p.name === 'sh' || p.name === 'ash') && anyOut(f, /^0::\/lab\s*$/m),
      fail: [
        {
          if: (f) => !members(f).some((p) => p.name === 'sh' || p.name === 'ash'),
          say: bi('Номер текущей оболочки хранится в переменной `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.', 'The PID of the current shell is in the variable `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.'),
        },
      ],
    },
    hints: { H1: bi('Номер текущей оболочки хранится в переменной `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.', 'The PID of the current shell is in the variable `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.') },
  },
  {
    id: 'oom',
    prompt: bi(
      'В этой оболочке выделите сначала 20 МиБ памяти, а потом 200 МиБ командой `alloc 20` и `alloc 200` (программа `alloc` занимает указанное число мебибайт и держит их). Что случилось во втором случае? Посмотрите счётчик `oom_kill` в `memory.events`.',
      'In this shell, allocate first 20 MiB of memory and then 200 MiB with `alloc 20` and `alloc 200` (the program `alloc` takes the given number of mebibytes and holds on to them). What happened the second time? Look at the `oom_kill` counter in `memory.events`.',
    ),
    reads: ['cg'],
    check: {
      when: (f) => counter(f, 'memory.events', 'oom_kill') >= 1,
      fail: [
        {
          if: (f) => members(f).length === 0,
          say: bi('В группе `lab` нет ни одного процесса. Номер текущей оболочки хранится в переменной `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.', 'The group `lab` has no processes. The PID of the current shell is in the variable `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.'),
        },
      ],
    },
    chips: 'alloc 200',
    explain: bi(
      'Программа упёрлась в `memory.max`, и OOM killer завершил её сигналом KILL. В Kubernetes в этот момент под получает статус OOMKilled.',
      'The program ran into `memory.max`, and the OOM killer ended it with the KILL signal. In Kubernetes, this is the moment a pod gets the OOMKilled status.',
    ),
  },
  {
    id: 'throttle',
    prompt: bi(
      'Запустите в той же оболочке нагрузку на процессор: `burner &`. Посмотрите загрузку командой `top` и прочитайте `cpu.stat` группы. Растёт ли `nr_throttled`?',
      'In the same shell, put load on the CPU: `burner &`. Look at the load with `top` and read the group’s `cpu.stat`. Is `nr_throttled` growing?',
    ),
    reads: ['cg'],
    check: {
      when: (f) => val(f, 'cpu.max') === '20000 100000' && counter(f, 'cpu.stat', 'nr_throttled') > 0 && counter(f, 'cpu.stat', 'throttled_usec') > 0,
      fail: [
        {
          if: (f) => val(f, 'cpu.max') !== '20000 100000',
          say: bi('Квота процессора группы `lab` пока не `20000 100000`: `echo "20000 100000" > /sys/fs/cgroup/lab/cpu.max`.', 'The CPU quota of the group `lab` is not `20000 100000` yet: `echo "20000 100000" > /sys/fs/cgroup/lab/cpu.max`.'),
        },
        {
          if: (f) => !members(f).some((p) => p.name === 'burner'),
          say: bi(
            'Нагрузка работает не в группе `lab`. Номер текущей оболочки хранится в переменной `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.',
            'The load is not running in the group `lab`. The PID of the current shell is in the variable `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.',
          ),
        },
      ],
    },
    chips: 'burner &',
    docRef: { url: 'https://docs.kernel.org/admin-guide/cgroup-v2.html#cpu-interface-files', label: 'cgroup-v2 · cpu.stat' },
    explain: bi(
      'Да, растёт. Программа `burner` в каждом периоде расходует квоту в 20 мс и стоит до следующего периода, поэтому `nr_throttled` и `throttled_usec` в `cpu.stat` увеличиваются, а `top` показывает около двадцати процентов одного ядра.',
      'Yes, it grows. `burner` uses up its 20 ms quota in every period and is paused until the next one, so `nr_throttled` and `throttled_usec` in `cpu.stat` go up, and `top` shows about twenty percent of one core.',
    ),
  },
  {
    id: 'pids',
    prompt: bi(
      'Попробуйте запустить в группе 30 процессов: `for i in $(seq 30); do sleep 100 & done`. Сколько запустилось? Посмотрите `pids.events`.',
      'Try to start 30 processes in the group: `for i in $(seq 30); do sleep 100 & done`. How many started? Look at `pids.events`.',
    ),
    reads: ['cg'],
    check: {
      when: (f) => counter(f, 'pids.events', 'max') >= 1 && members(f).length <= 20,
      fail: [
        {
          if: (f) => val(f, 'pids.max') !== '20',
          say: bi('Лимит процессов пока не 20: `echo 20 > /sys/fs/cgroup/lab/pids.max`.', 'The process limit is not 20 yet: `echo 20 > /sys/fs/cgroup/lab/pids.max`.'),
        },
      ],
    },
    chips: 'for i in $(seq 30); do sleep 100 & done',
    explain: bi(
      'Запустилось меньше тридцати процессов: в группе их может быть не больше 20 вместе с оболочкой, поэтому остальные запуски получили ошибку «Resource temporarily unavailable», а счётчик `max` в `pids.events` вырос. Так же ведёт себя контейнер, в котором накопились зомби.',
      'Fewer than thirty processes started: the group may hold no more than 20 of them, the shell included, so the remaining starts got the error “Resource temporarily unavailable”, and the `max` counter in `pids.events` went up. A container in which zombies have piled up behaves the same way.',
    ),
  },
  {
    id: 'pressure',
    prompt: bi(
      'Прочитайте `cpu.pressure` и `memory.pressure` группы `lab`. Что значит число в поле `avg10`?',
      'Read `cpu.pressure` and `memory.pressure` of the group `lab`. What does the number in the `avg10` field mean?',
    ),
    term: true,
    check: {
      // Both files print a "some avg10=…" line; two of them in the recent output mean both were read.
      when: (f) => outs(f).reduce((n, o) => n + (o.match(/^some avg10=/gm)?.length ?? 0), 0) >= 2,
    },
    chips: 'cat /sys/fs/cgroup/lab/cpu.pressure /sys/fs/cgroup/lab/memory.pressure',
    docRef: { url: 'https://docs.kernel.org/accounting/psi.html', label: 'PSI' },
    explain: bi(
      'Поле `avg10` показывает в процентах, какую долю последних десяти секунд хотя бы один процесс группы ждал процессора или памяти. В группе, которая простаивает, там 0.00, а у группы, которую держит квота, число в `cpu.pressure` заметно больше нуля.',
      'The `avg10` field shows, in percent, what share of the last ten seconds at least one process of the group waited for the CPU or memory. In an idle group it is 0.00, while for a group held back by its quota the number in `cpu.pressure` is well above zero.',
    ),
  },
];

export const CGROUPS_LAB = deepLab({
  id: 'cgroups',
  machines: [hostMachine(bi('хост', 'the host'))],
  probes: [CG_PROBE],
  tasks: CGROUPS_TASKS,
});
