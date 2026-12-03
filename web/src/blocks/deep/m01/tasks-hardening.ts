// Tasks of lesson 8 «Что ещё делает runc: полномочия, seccomp и скрытые пути»
// (text-3.ru.md, deep.hardening · try). The setup starts the runc container
// `prior-box` from the bundle in /lab/bundle (a `runc spec` template with the
// name prior-box, `sleep 100000` and no terminal), so that its CapEff,
// Seccomp and NoNewPrivs can be compared with an unshare shell.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, capBit, deepLab, hostMachine, procs, psProbe, tag, type DeepGoal } from '../lab';

const CAP_NET_ADMIN = 12;

/** prior-box from a runc template: the lead's lesson 7 end state, prepared without the learner. */
export const PRIOR_BOX_SETUP = [
  "cd /lab/bundle && rm -f config.json && runc spec && sed -i -e 's/\"terminal\": true/\"terminal\": false/' -e 's/\"hostname\": \"runc\"/\"hostname\": \"prior-box\"/' -e 's/^\\([[:space:]]*\\)\"sh\"$/\\1\"sleep\", \"100000\"/' config.json",
  'cd /lab/bundle && runc run -d prior-box </dev/null >/dev/null 2>&1',
];

const noAdmin = (f: Facts) => procs(f).filter((p) => p.name === 'bash' && p.capBnd && !capBit(p.capBnd, CAP_NET_ADMIN));
const container = (f: Facts) => procs(f).filter((p) => p.name === 'sleep' && p.noNewPrivs === 1);

export const HARDENING_TASKS: DeepGoal[] = [
  {
    id: 'mine',
    prompt: bi(
      'Посмотрите полномочия своей оболочки на хосте: `grep Cap /proc/self/status` и расшифруйте `CapEff` командой `capsh --decode=<маска>`.',
      'Look at the capabilities of your shell on the host: `grep Cap /proc/self/status`, and decode `CapEff` with `capsh --decode=<mask>`.',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /CapEff:\s+[0-9a-f]{16}/) && anyOut(f, /0x[0-9a-f]+=cap_/) },
    docRef: { url: 'https://man7.org/linux/man-pages/man1/capsh.1.html', label: 'capsh(1)' },
  },
  {
    id: 'drop',
    prompt: bi(
      'Запустите оболочку без полномочия `CAP_NET_ADMIN`: `capsh --drop=cap_net_admin --` и попробуйте в ней выключить интерфейс `lo` командой `ip link set lo down`. Что ответила система?',
      'Start a shell without the capability `CAP_NET_ADMIN`: `capsh --drop=cap_net_admin --`, and try to switch off the interface `lo` in it with `ip link set lo down`. What did the system answer?',
    ),
    reads: ['ps', 'lo'],
    term: true,
    check: {
      when: (f) => noAdmin(f).length > 0 && anyOut(f, /Operation not permitted/),
      fail: [
        {
          if: (f) => /\blo:/.test(tag(f, 'lo', 'lo')) && !/[<,]UP[,>]/.test(tag(f, 'lo', 'lo')),
          say: bi(
            'Интерфейс `lo` выключен: команда выполнилась с полномочием `CAP_NET_ADMIN`. Включите его командой `ip link set lo up` и повторите в оболочке, запущенной через `capsh`.',
            'The interface `lo` is down: the command ran with `CAP_NET_ADMIN`. Bring it back with `ip link set lo up` and repeat in the shell started through `capsh`.',
          ),
        },
      ],
    },
    explain: bi(
      'Система ответила `RTNETLINK answers: Operation not permitted`. Вы по-прежнему root, но ядро проверяет не номер пользователя, а полномочия процесса, и без `CAP_NET_ADMIN` менять сетевые интерфейсы нельзя. Так же ведёт себя root в контейнере Docker, у которого этого полномочия нет.',
      'The system answered `RTNETLINK answers: Operation not permitted`. You are still root, but the kernel checks the process’s capabilities rather than its user ID, and without `CAP_NET_ADMIN` network interfaces cannot be changed. Root in a Docker container, which lacks this capability, behaves the same way.',
    ),
  },
  {
    id: 'compare',
    prompt: bi(
      'Посмотрите строки `CapEff`, `Seccomp` и `NoNewPrivs` у процесса контейнера `prior-box`, запущенного через runc, и сравните с оболочкой, которую вы запустите через `unshare --pid --fork --mount-proc sh`.',
      'Look at the `CapEff`, `Seccomp` and `NoNewPrivs` lines of the process of the container `prior-box`, started through runc, and compare them with a shell you start through `unshare --pid --fork --mount-proc sh`.',
    ),
    reads: ['ps'],
    term: true,
    check: {
      when: (f) => container(f).length > 0 && anyOut(f, /NoNewPrivs:\s+1/) && anyOut(f, /NoNewPrivs:\s+0/) && anyOut(f, /Seccomp:\s+\d/),
    },
  },
];

export const HARDENING_LAB = deepLab({
  id: 'hardening',
  machines: [hostMachine(bi('хост', 'the host'), PRIOR_BOX_SETUP)],
  probes: [psProbe('ps', 'sleep|bash|sh'), { id: 'lo', on: 'host', cmd: 'echo "@lo $(ip -o link show lo)"' }],
  tasks: HARDENING_TASKS,
});
