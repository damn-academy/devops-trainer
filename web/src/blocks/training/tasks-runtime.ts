// Tasks of lesson 7 «Docker, containerd и runc: кто собирает контейнер»
// (text-3.ru.md, deep.runtime · try). runc runs on the lab machine, so the
// lesson takes the lead's runc variant: the learner writes config.json with
// `runc spec`, edits it, runs the container and gives it a memory limit. The
// same goals run as steps of the theory lesson (deep.step) and as the trainer
// lesson training.runtime (linux.lab, from scratch).

import { bi } from '../../core/i18n';
import type { Facts } from '../../core/types';
import { anyOut, deepLab, has, hostMachine, tag, type DeepGoal } from './lab';

const BUNDLE = '/lab/bundle';
const ID = 'prior-box';

/**
 * The bundle's config.json on one line, the container's runc state on one
 * line, and (while it exists) its cgroup and that cgroup's memory.max.
 */
const RT_PROBE = {
  id: 'rt',
  on: 'host',
  cmd: [
    `if [ -f ${BUNDLE}/config.json ]; then echo "@cfg $(tr -d '\\n' < ${BUNDLE}/config.json)"; else echo "@cfg!"; fi`,
    `echo "@state $(runc state ${ID} 2>/dev/null | tr -d '\\n')"`,
    `pid=$(runc state ${ID} 2>/dev/null | sed -n 's/.*"pid": *\\([0-9]*\\).*/\\1/p' | head -n 1)`,
    'if [ -n "$pid" ] && [ "$pid" != 0 ] && [ -r /proc/$pid/cgroup ]; then',
    '  cg=$(sed -n "s/^0:://p" /proc/$pid/cgroup)',
    '  echo "@cg $cg"',
    '  echo "@mem $(cat /sys/fs/cgroup$cg/memory.max 2>/dev/null)"',
    'fi',
  ].join('\n'),
};

type Config = { hostname?: string; process?: { args?: string[]; terminal?: boolean }; linux?: { namespaces?: { type: string }[]; resources?: { memory?: { limit?: number } } } };
const parse = <T>(s: string): T | null => {
  try {
    return JSON.parse(s) as T;
  } catch {
    return null;
  }
};
const config = (f: Facts): Config | null => (has(f, 'rt', 'cfg') ? parse<Config>(tag(f, 'rt', 'cfg')) : null);
const state = (f: Facts) => parse<{ id?: string; pid?: number; status?: string }>(tag(f, 'rt', 'state'));
const running = (f: Facts) => state(f)?.status === 'running';
const pid = (f: Facts) => state(f)?.pid ?? 0;
const edited = (f: Facts) => {
  const c = config(f);
  return !!c && c.hostname === ID && JSON.stringify(c.process?.args) === JSON.stringify(['sh', '-c', 'hostname; sleep 1000']) && c.process?.terminal === false;
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

const EDIT_HINT = bi(
  'Файл можно править в `vi`. Без редактора те же правки делает `sed -i` с заменами `"terminal": true` на `"terminal": false`, `"hostname": "runc"` на `"hostname": "prior-box"` и строки `"sh"` в `args` на `"sh", "-c", "hostname; sleep 1000"`.',
  'You can edit the file in `vi`. Without an editor, `sed -i` makes the same changes by replacing `"terminal": true` with `"terminal": false`, `"hostname": "runc"` with `"hostname": "prior-box"` and the line `"sh"` in `args` with `"sh", "-c", "hostname; sleep 1000"`.',
);

export const RUNTIME_TASKS: DeepGoal[] = [
  {
    id: 'spec',
    prompt: bi(
      'Перейдите в каталог `/lab/bundle`, где уже лежит корень `rootfs`, и создайте файл описания контейнера командой `runc spec`. Найдите в `config.json` список пространств имён и аргументы процесса.',
      'Go to the directory `/lab/bundle`, where the root `rootfs` already lies, and create the container description file with `runc spec`. Find the list of namespaces and the process arguments in `config.json`.',
    ),
    reads: ['rt'],
    term: true,
    check: {
      when: (f) => !!config(f) && anyOut(f, /"namespaces"/) && anyOut(f, /"args"/),
      fail: [
        {
          if: (f) => !config(f),
          say: bi('Файла `/lab/bundle/config.json` пока нет. Выполните `cd /lab/bundle` и затем `runc spec`.', 'There is no `/lab/bundle/config.json` yet. Run `cd /lab/bundle` and then `runc spec`.'),
        },
      ],
    },
    chips: 'cd /lab/bundle',
    docRef: { url: 'https://github.com/opencontainers/runtime-spec/blob/main/config.md', label: 'OCI runtime-spec · config.json' },
  },
  {
    id: 'edit',
    prompt: bi(
      'Поменяйте в `config.json` имя машины на `prior-box`, а аргументы процесса — на `sh -c "hostname; sleep 1000"`, и отключите терминал (`"terminal": false`).',
      'In `config.json`, change the machine name to `prior-box` and the process arguments to `sh -c "hostname; sleep 1000"`, and turn the terminal off (`"terminal": false`).',
    ),
    reads: ['rt'],
    check: {
      when: edited,
      fail: [
        {
          if: (f) => has(f, 'rt', 'cfg') && !config(f),
          say: bi('После правки `config.json` перестал быть правильным JSON: проверьте запятые и кавычки рядом с тем, что вы меняли.', 'After the edit `config.json` is no longer valid JSON: check the commas and quotes next to what you changed.'),
        },
      ],
    },
    hints: { H1: EDIT_HINT },
  },
  {
    id: 'run',
    prompt: bi(
      'Запустите контейнер командой `runc run -d prior-box` и посмотрите его в списке `runc list`. Найдите на хосте его процесс, его пространства имён командой `lsns -p <номер>` и его контрольную группу в `/proc/<номер>/cgroup`.',
      'Start the container with `runc run -d prior-box` and look at it in the list `runc list`. Find its process on the host, its namespaces with `lsns -p <number>` and its cgroup in `/proc/<number>/cgroup`.',
    ),
    reads: ['rt'],
    term: true,
    check: {
      when: (f) => {
        const p = pid(f);
        const cg = tag(f, 'rt', 'cg');
        return (
          running(f) &&
          p > 0 &&
          anyOut(f, new RegExp(`^${ID}\\s+${p}\\s+running`, 'm')) &&
          anyOut(f, new RegExp(`\\b(uts|mnt|pid|ipc|net)\\s+\\d+\\s+${p}\\b`)) &&
          !!cg &&
          anyOut(f, new RegExp(`^0::${esc(cg)}\\s*$`, 'm'))
        );
      },
      fail: [
        {
          if: (f) => !running(f),
          say: bi(
            'Контейнер `prior-box` сейчас не работает. Запустите его из каталога `/lab/bundle` командой `runc run -d prior-box`.',
            'The container `prior-box` is not running now. Start it from the directory `/lab/bundle` with `runc run -d prior-box`.',
          ),
        },
      ],
    },
    chips: 'runc run -d prior-box',
    hints: {
      H1: bi('Номер процесса стоит в столбце PID вывода `runc list`.', 'The process number is in the PID column of `runc list`.'),
    },
    docRef: { url: 'https://github.com/opencontainers/runc/blob/main/man/runc-run.8.md', label: 'runc-run(8)' },
  },
  {
    id: 'limits',
    prompt: bi(
      'Остановите и удалите контейнер, добавьте в `config.json` лимит памяти 64 МиБ в разделе `linux.resources.memory.limit` и запустите снова. Убедитесь, что в контрольной группе контейнера `memory.max` равно 67108864.',
      'Stop and delete the container, add a memory limit of 64 MiB to `config.json` in the section `linux.resources.memory.limit`, and start it again. Make sure that `memory.max` in the container’s cgroup equals 67108864.',
    ),
    reads: ['rt'],
    check: {
      when: (f) => running(f) && tag(f, 'rt', 'mem') === '67108864',
      fail: [
        {
          if: (f) => config(f)?.linux?.resources?.memory?.limit === 67108864 && running(f),
          say: bi(
            'Лимит в `config.json` есть, но работает контейнер, запущенный до правки. runc читает файл только при создании контейнера: удалите его командой `runc delete -f prior-box` и запустите снова.',
            'The limit is in `config.json`, but the running container was started before the edit. runc reads the file only when it creates a container: delete it with `runc delete -f prior-box` and start it again.',
          ),
        },
        {
          if: (f) => has(f, 'rt', 'cfg') && !config(f),
          say: bi('После правки `config.json` перестал быть правильным JSON: проверьте запятые и кавычки рядом с тем, что вы меняли.', 'After the edit `config.json` is no longer valid JSON: check the commas and quotes next to what you changed.'),
        },
      ],
    },
    hints: {
      H1: bi(
        'Раздел `"resources"` в `config.json` уже есть. Добавьте в него `"memory": { "limit": 67108864 }`, например командой `sed -i \'s/"resources": {/"resources": { "memory": { "limit": 67108864 },/\' config.json`.',
        'The section `"resources"` is already in `config.json`. Add `"memory": { "limit": 67108864 }` to it, for example with `sed -i \'s/"resources": {/"resources": { "memory": { "limit": 67108864 },/\' config.json`.',
      ),
    },
    explain: bi(
      'Лимит из `config.json` runc записал в файл `memory.max` контрольной группы контейнера, то есть сделал то же, что вы делали руками командой `echo` в уроке о контрольных группах.',
      'runc wrote the limit from `config.json` into the file `memory.max` of the container’s cgroup, that is, it did what you did by hand with `echo` in the lesson on cgroups.',
    ),
  },
];

export const RUNTIME_LAB = deepLab({
  id: 'runtime',
  machines: [hostMachine(bi('хост', 'the host'))],
  probes: [RT_PROBE],
  tasks: RUNTIME_TASKS,
});
