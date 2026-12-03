// Tasks of lesson 5 «Контрольные группы: сколько процесс потребляет»
// (text-2.ru.md, deep.cgroups · try). The v86 goals run as steps of the
// theory lesson (deep.step, one machine for the lesson) and as the trainer
// lesson training.cgroups (linux.lab, from scratch). The throttling goal
// runs on the simulator (THROTTLE_SECTION): the lab kernel has no cpu.max
// until the kernel with CONFIG_CFS_BANDWIDTH lands
// (TODO(feat/lab-kernel-cfs-bandwidth): move «throttle» to CGROUPS_LAB).

import { bi } from '../../core/i18n';
import type { Facts, TerminalSection } from '../../core/types';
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
    `  for f in memory.max memory.swap.max cpu.max pids.max memory.events pids.events; do if [ -e ${LAB}/$f ]; then echo "@$f $(tr '\\n' ' ' < ${LAB}/$f)"; else echo "@$f!"; fi; done`,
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
      fail: [{ if: (f) => exists(f), say: bi('`echo "+memory +cpu +pids" > /sys/fs/cgroup/cgroup.subtree_control`.', '`echo "+memory +cpu +pids" > /sys/fs/cgroup/cgroup.subtree_control`.') }],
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
        // TODO(feat/lab-kernel-cfs-bandwidth): the lab kernel has no cpu.max yet (CONFIG_CFS_BANDWIDTH off); require it unconditionally once it does.
        (val(f, 'cpu.max') === null || val(f, 'cpu.max') === '20000 100000') &&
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
      'Start a new shell `sh`, move it into the group `lab` by writing its number into `cgroup.procs`, and make sure from `/proc/self/cgroup` that it is there.',
    ),
    reads: ['cg'],
    term: true,
    check: {
      when: (f) => members(f).some((p) => p.name === 'sh' || p.name === 'ash') && anyOut(f, /^0::\/lab\s*$/m),
      fail: [
        {
          if: (f) => !members(f).some((p) => p.name === 'sh' || p.name === 'ash'),
          say: bi('Номер текущей оболочки хранится в переменной `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.', 'The number of the current shell is in the variable `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.'),
        },
      ],
    },
    hints: { H1: bi('Номер текущей оболочки хранится в переменной `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.', 'The number of the current shell is in the variable `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.') },
  },
  {
    id: 'oom',
    prompt: bi(
      'В этой оболочке выделите сначала 20 МБ памяти, а потом 200 МБ командой `alloc 20` и `alloc 200` (программа `alloc` занимает указанное число мегабайт и держит их). Что случилось во втором случае? Посмотрите счётчик `oom_kill` в `memory.events`.',
      'In this shell, allocate first 20 MB of memory and then 200 MB with `alloc 20` and `alloc 200` (the program `alloc` takes the given number of megabytes and holds on to them). What happened the second time? Look at the `oom_kill` counter in `memory.events`.',
    ),
    reads: ['cg'],
    check: {
      when: (f) => counter(f, 'memory.events', 'oom_kill') >= 1,
      fail: [
        {
          if: (f) => members(f).length === 0,
          say: bi('Номер текущей оболочки хранится в переменной `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.', 'The number of the current shell is in the variable `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.'),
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
          say: bi('`echo 50M > memory.max`, `echo 0 > memory.swap.max`, `echo "20000 100000" > cpu.max`, `echo 20 > pids.max`.', '`echo 50M > memory.max`, `echo 0 > memory.swap.max`, `echo "20000 100000" > cpu.max`, `echo 20 > pids.max`.'),
        },
      ],
    },
    chips: 'for i in $(seq 30); do sleep 100 & done',
    explain: bi(
      'Оболочка получила ошибку «Resource temporarily unavailable». Так же ведёт себя контейнер, в котором накопились зомби.',
      'The shell got the error “Resource temporarily unavailable”. A container in which zombies have piled up behaves the same way.',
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
  },
];

export const CGROUPS_LAB = deepLab({
  id: 'cgroups',
  machines: [hostMachine(bi('хост', 'the host'))],
  probes: [CG_PROBE],
  tasks: CGROUPS_TASKS,
});

// ── «throttle» on the simulator ──────────────────────────────────────────

type SimCg = { path: string; procs: number[] };
const simLab = (f: Facts) => ((f as unknown as { cgroups?: SimCg[] }).cgroups ?? []).find((g) => g.path === '/lab');
const simStat = (f: Facts, name: string) => Number(new RegExp(`^${name} (\\d+)`, 'm').exec(String(f.files['/sys/fs/cgroup/lab/cpu.stat']?.text ?? ''))?.[1] ?? 0);

/**
 * The simulated machine starts with the group `lab` at a fifth of a core; the
 * learner moves the shell into it first (the login shell is spawned after the
 * setup script, so the script cannot move it). Its cpu.stat counters come
 * from the platform builder's throttling model (today they stay 0).
 */
export const THROTTLE_SECTION: TerminalSection = {
  id: 'throttle',
  kind: 'terminal',
  step: 'try',
  machine: 'sim',
  setup: {
    user: 'root',
    hostname: 'host',
    script: ['mkdir -p /sys/fs/cgroup/lab', 'echo "20000 100000" > /sys/fs/cgroup/lab/cpu.max'],
  },
  intro: bi(
    'Квоту процессора `cpu.max` ядро учебной машины пока не поддерживает, поэтому это задание выполняется на модели машины. Группа `lab` с квотой `20000 100000` здесь уже создана. Сначала перенесите в неё оболочку так же, как в задании выше: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.',
    'The training machine’s kernel does not support the CPU quota `cpu.max` yet, so this task runs on a model of the machine. The group `lab` with the quota `20000 100000` already exists here. First move the shell into it, as in the task above: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.',
  ),
  tasks: [
    {
      id: 'throttle',
      prompt: bi(
        'Запустите в той же оболочке нагрузку на процессор: `burner &`. Посмотрите загрузку командой `top` и прочитайте `cpu.stat` группы. Растёт ли `nr_throttled`?',
        'In the same shell, put load on the CPU: `burner &`. Look at the load with `top` and read the group’s `cpu.stat`. Is `nr_throttled` growing?',
      ),
      check: {
        when: (f) => simStat(f, 'nr_throttled') > 0 && simStat(f, 'throttled_usec') > 0,
        fail: [
          {
            if: (f) => !f.procs.some((p) => p.cmd === 'burner' && (simLab(f)?.procs ?? []).includes(p.pid)),
            say: bi(
              'Нагрузка работает не в группе `lab`. Номер текущей оболочки хранится в переменной `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.',
              'The load is not running in the group `lab`. The number of the current shell is in the variable `$$`: `echo $$ > /sys/fs/cgroup/lab/cgroup.procs`.',
            ),
          },
        ],
      },
      chips: 'burner &',
      docRef: { url: 'https://docs.kernel.org/admin-guide/cgroup-v2.html#cpu-interface-files', label: 'cgroup-v2 · cpu.stat' },
    },
  ],
};
