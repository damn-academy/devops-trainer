// Tasks of lesson 1 «Пространства имён: что процесс видит» (text-1.ru.md,
// deep.ns · try). The same goals run as steps of the theory lesson (deep.step,
// one machine for the lesson) and as the inline steps of deep.ns (linux.lab).
// The order follows the theory lesson's portions: uts after «what», lsns and
// persist after the first two paragraphs of «where», nsenter after its third,
// pid after the portion on the PID namespace.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { anyOut, deepLab, hostMachine, out, outs, ownNs, ownPid1, procs, psProbe, tag, type DeepGoal } from '../lab';

const shells = (f: Facts) => procs(f).filter((p) => p.name === 'sh');
const sleeps = (f: Facts) => procs(f).filter((p) => p.name === 'sleep' && /^sleep 1000\b/.test(p.cmd));

/** Output of `ps` run inside a fresh PID namespace: a header, at most three processes, one of them number 1. */
const smallPs = (o: string): boolean => {
  const lines = o.split('\n').filter((l) => l.trim());
  if (!lines.length || !/\bPID\b/.test(lines[0])) return false;
  const rows = lines.slice(1);
  return rows.length >= 1 && rows.length <= 3 && rows.some((l) => /^\s*1\s/.test(l));
};
/** Output of `ps` that lists the host's processes. */
const bigPs = (o: string): boolean => {
  const lines = o.split('\n').filter((l) => l.trim());
  return lines.length > 4 && /\bPID\b/.test(lines[0] ?? '');
};

const H1_PID = bi('Нужны три флага: новое пространство PID, порождение дочернего процесса и перемонтирование `/proc`.', 'You need three flags: a new PID namespace, forking a child process, and remounting `/proc`.');
const hostName = (f: Facts) => out(f, 'hn').trim();

export const NS_TASKS: DeepGoal[] = [
  {
    id: 'uts',
    prompt: bi(
      'Запустите оболочку в новом пространстве имён UTS командой `unshare --uts sh`, смените в ней имя машины на `box` и убедитесь командой `hostname`, что имя сменилось. Потом выйдите командой `exit` и проверьте имя на хосте.',
      'Start a shell in a new UTS namespace with `unshare --uts sh`, change the hostname in it to `box` and make sure with `hostname` that the name has changed. Then leave with `exit` and check the name on the host.',
    ),
    reads: ['hn'],
    term: true,
    check: {
      // `hostname` printed `box`, while the host itself kept its own name.
      when: (f) => anyOut(f, /^box\s*$/m) && hostName(f) !== '' && hostName(f) !== 'box',
      fail: [
        {
          if: (f) => hostName(f) === 'box',
          say: bi(
            'Если сменить имя на хосте, оно сменится для всей машины. Сначала `unshare --uts sh`, потом уже `hostname box`.',
            'If you change the hostname on the host, it changes for the whole machine. First `unshare --uts sh`, and only then `hostname box`.',
          ),
        },
      ],
    },
    chips: 'unshare --uts sh',
    docRef: { url: 'https://man7.org/linux/man-pages/man7/uts_namespaces.7.html', label: 'uts_namespaces(7)' },
    hints: { H1: bi('Если сменить имя на хосте, оно сменится для всей машины. Сначала `unshare --uts sh`, потом уже `hostname box`.', 'If you change the hostname on the host, it changes for the whole machine. First `unshare --uts sh`, and only then `hostname box`.') },
  },
  {
    id: 'lsns',
    prompt: bi(
      'Посмотрите, какие пространства имён уже есть на машине, командой `lsns`. Сколько в списке сетевых пространств имён?',
      'See which namespaces already exist on the machine with `lsns`. How many network namespaces are in the list?',
    ),
    term: true,
    check: { when: (f) => anyOut(f, /\bNS\s+TYPE\s+NPROCS\b/) },
    chips: 'lsns',
    docRef: { url: 'https://man7.org/linux/man-pages/man8/lsns.8.html', label: 'lsns(8)' },
    hints: { H1: bi('Тип пространства имён написан в столбце TYPE.', 'The type of the namespace is in the TYPE column.') },
    explain: bi(
      'Если вы ещё не запускали `unshare --net`, сетевое пространство имён в списке одно: его создало ядро при загрузке, и в нём состоят все процессы хоста. Новые сетевые пространства появятся, когда вы запустите `unshare --net` в задании ниже.',
      'If you have not run `unshare --net` yet, there is one network namespace in the list: the kernel created it at boot, and every host process belongs to it. New network namespaces appear when you run `unshare --net` in the task below.',
    ),
  },
  {
    id: 'persist',
    prompt: bi(
      'Создайте постоянное пространство имён UTS, которое переживёт свой процесс: `mkdir -p /run/ns && touch /run/ns/uts && unshare --uts=/run/ns/uts hostname keeper`. Процесс `hostname` сразу завершится. Выполните `nsenter --uts=/run/ns/uts hostname` и убедитесь, что имя сохранилось.',
      'Create a persistent UTS namespace that outlives its process: `mkdir -p /run/ns && touch /run/ns/uts && unshare --uts=/run/ns/uts hostname keeper`. The `hostname` process exits at once. Run `nsenter --uts=/run/ns/uts hostname` and make sure the name has survived.',
    ),
    reads: ['persist'],
    check: {
      // /run/ns/uts is an nsfs mount point, and the namespace behind it is named `keeper`.
      when: (f) => / \/run\/ns\/uts .* - nsfs /.test(out(f, 'persist')) && tag(f, 'persist', 'name') === 'keeper',
    },
    chips: 'mkdir -p /run/ns && touch /run/ns/uts && unshare --uts=/run/ns/uts hostname keeper',
    docRef: { url: 'https://man7.org/linux/man-pages/man1/unshare.1.html', label: 'unshare(1) · --uts=file' },
    explain: bi(
      'Пространство имён пережило единственный процесс, потому что на него ссылается точка монтирования. Так же устроены пространства имён, которые создаёт `ip netns add`.',
      'The namespace outlived its only process because a mount point refers to it. The namespaces that `ip netns add` creates work the same way.',
    ),
  },
  {
    id: 'nsenter',
    prompt: bi(
      'Оставьте в фоне процесс в новом сетевом пространстве имён: `unshare --net sleep 1000 &`. Выполните `ip link` внутри его сетевого пространства имён командой `nsenter`, не заходя в него оболочкой. Какие интерфейсы там есть?',
      'Leave a process running in the background in a new network namespace: `unshare --net sleep 1000 &`. Run `ip link` inside its network namespace with `nsenter`, without entering it with a shell. Which interfaces are there?',
    ),
    reads: ['ps'],
    term: true,
    check: {
      // A sleep lives in its own network namespace, and a link list with lo and without eth0 was printed.
      when: (f) => sleeps(f).some((p) => ownNs(f, p, 'net')) && outs(f).some((o) => /^1: lo:/m.test(o) && !/eth0/.test(o)),
      fail: [
        {
          if: (f) => !sleeps(f).some((p) => ownNs(f, p, 'net')),
          say: bi('Сначала оставьте в фоне процесс в новом сетевом пространстве имён: `unshare --net sleep 1000 &`.', 'First leave a process running in the background in a new network namespace: `unshare --net sleep 1000 &`.'),
        },
      ],
    },
    chips: 'unshare --net sleep 1000 &',
    docRef: { url: 'https://man7.org/linux/man-pages/man1/nsenter.1.html', label: 'nsenter(1)' },
    hints: { H1: bi('Номер процесса покажет `pgrep sleep`. Команда выглядит так: `nsenter --target <номер> --net ip link`.', '`pgrep sleep` shows the PID. The command looks like this: `nsenter --target <pid> --net ip link`.') },
    explain: bi(
      'Внутри один интерфейс `lo`, и он выключен (`state DOWN`): новое сетевое пространство имён начинается пустым, и сеть в него проводят отдельно. Об этом урок о сети контейнера.',
      'There is one interface inside, `lo`, and it is down (`state DOWN`): a new network namespace starts empty, and the network is wired into it separately. The lesson on the container’s network is about that.',
    ),
  },
  {
    id: 'pid',
    prompt: bi(
      'Запустите оболочку в новых пространствах имён PID и монтирования так, чтобы она стала процессом номер 1 и `ps` показывал только её процессы.',
      'Start a shell in new PID and mount namespaces so that it becomes PID 1 and `ps` shows only its processes.',
    ),
    reads: ['ps'],
    term: true,
    check: {
      // A shell is PID 1 of its own namespace, and a `ps` listed no more than three processes, one of them number 1.
      when: (f) => shells(f).some(ownPid1) && outs(f).some(smallPs),
      fail: [{ if: (f) => shells(f).some(ownPid1) && outs(f).some(bigPs) && !outs(f).some(smallPs), say: H1_PID }],
    },
    docRef: { url: 'https://man7.org/linux/man-pages/man1/unshare.1.html', label: 'unshare(1)' },
    hints: { H1: H1_PID, H2: bi('`unshare --pid --fork --mount-proc sh`.', '`unshare --pid --fork --mount-proc sh`.') },
  },
];

export const NS_LAB = deepLab({
  id: 'ns',
  // A namespace file can be bind-mounted only under a private mount; the root is shared at boot.
  machines: [hostMachine(bi('хост', 'the host'), ['mkdir -p /run/ns && { mountpoint -q /run/ns || mount --bind /run/ns /run/ns; } && mount --make-private /run/ns'])],
  probes: [
    psProbe('ps', 'sleep|sh|unshare'),
    { id: 'hn', on: 'host', cmd: 'hostname' },
    { id: 'persist', on: 'host', cmd: "grep ' /run/ns/uts ' /proc/self/mountinfo; echo \"@name $(nsenter --uts=/run/ns/uts hostname 2>&1)\"" },
  ],
  tasks: NS_TASKS,
});
