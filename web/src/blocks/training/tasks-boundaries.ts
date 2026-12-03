// Tasks of lesson 4 «Чего пространства имён не изолируют» (text-2.ru.md,
// deep.boundaries · try). The same goals run as steps of the theory lesson
// (deep.step, one machine for the lesson) and as the trainer lesson
// training.boundaries (linux.lab, from scratch).

import { bi } from '../../core/i18n';
import type { Facts } from '../../core/types';
import { anyOut, deepLab, hostMachine, ownNs, ownPid1, procs, psProbe, tag, tags, type DeepGoal } from './lab';

/**
 * Shells of the user `eve` with their user namespace and uid_map, the host's
 * user namespace and eve's uid. Inside a user namespace the real uid of the
 * process stays eve's on the host, so `pgrep -u eve` finds it.
 */
const USERNS_PROBE = {
  id: 'um',
  on: 'host',
  cmd: [
    'echo "@eve $(id -u eve 2>/dev/null)"',
    'echo "@host $(readlink /proc/1/ns/user)"',
    'u=$(id -u eve 2>/dev/null); h=$(readlink /proc/1/ns/user)',
    "for p in $(pgrep -u eve -x 'sh|ash|bash' 2>/dev/null); do",
    "  n=$(readlink /proc/$p/ns/user); m=$(tr -s ' \\t' ' ' < /proc/$p/uid_map 2>/dev/null | tr '\\n' ';')",
    '  echo "@sh $p $n $m"',
    '  [ -n "$u" ] && [ "$n" != "$h" ] && echo "$m" | grep -qE "^ *0 $u 1 *;" && echo $p >> /run/.dt-userns',
    'done',
    "sort -un /run/.dt-userns 2>/dev/null | sed 's/^/@mapped /'",
    'true',
  ].join('\n'),
};

type EveShell = { pid: number; userns: string; map: string };
const eveShells = (f: Facts): EveShell[] =>
  tags(f, 'um', 'sh').map((s) => {
    const [pid, userns, ...map] = s.split(' ');
    return { pid: Number(pid), userns, map: map.join(' ') };
  });
const eveUid = (f: Facts) => tag(f, 'um', 'eve');
/** A shell of eve in its own user namespace whose uid_map says "0 <eve's uid> 1". */
const mapped = (f: Facts) => {
  const uid = eveUid(f);
  return !!uid && eveShells(f).some((s) => s.userns !== tag(f, 'um', 'host') && new RegExp(`(^|;)\\s*0 ${uid} 1\\s*(;|$)`).test(s.map));
};
/**
 * The probe has seen a shell of eve in its own user namespace whose
 * /proc/<pid>/uid_map maps root inside to eve's uid outside. The probe
 * remembers such shells, so the goal stays done after the learner leaves
 * that shell for the next task.
 */
const sawMap = (f: Facts) => !!eveUid(f) && tags(f, 'um', 'mapped').length > 0;

export const BOUNDARIES_TASKS: DeepGoal[] = [
  {
    id: 'userns',
    prompt: bi(
      'Создайте пользователя `eve` командой `adduser -D eve`, станьте им командой `su eve` и выполните `unshare --user --map-root-user sh`. Проверьте командой `id`, кто вы внутри, и посмотрите `/proc/self/uid_map`.',
      'Create the user `eve` with `adduser -D eve`, become that user with `su eve` and run `unshare --user --map-root-user sh`. Check with `id` who you are inside, and look at `/proc/self/uid_map`.',
    ),
    reads: ['um'],
    term: true,
    check: {
      when: (f) => sawMap(f) && anyOut(f, /uid=0\(root\)/),
      fail: [
        {
          if: (f) => !eveUid(f),
          say: bi('Создайте пользователя `eve` командой `adduser -D eve`, станьте им командой `su eve` и выполните `unshare --user --map-root-user sh`.', 'Create the user `eve` with `adduser -D eve`, become that user with `su eve` and run `unshare --user --map-root-user sh`.'),
        },
        {
          if: (f) => !mapped(f) && !sawMap(f),
          say: bi(
            'Оболочки пользователя `eve` в своём пространстве имён USER пока нет. Станьте `eve` командой `su eve`, а уже потом выполните `unshare --user --map-root-user sh`.',
            'There is no shell of `eve` in its own USER namespace yet. Become `eve` with `su eve` first, and only then run `unshare --user --map-root-user sh`.',
          ),
        },
      ],
    },
    chips: 'adduser -D eve',
    docRef: { url: 'https://man7.org/linux/man-pages/man7/user_namespaces.7.html', label: 'user_namespaces(7)' },
  },
  {
    id: 'not-root',
    prompt: bi(
      'Не выходя из этой оболочки, попробуйте записать что-нибудь в `/etc/hostname` хоста. Получилось?',
      'Without leaving this shell, try to write something into the host’s `/etc/hostname`. Did it work?',
    ),
    reads: ['um'],
    term: true,
    check: {
      when: (f) => sawMap(f) && anyOut(f, /\/etc\/hostname[^\n]*Permission denied|Permission denied[^\n]*\/etc\/hostname/),
    },
    explain: bi(
      'Внутри вы root, но снаружи вы по-прежнему eve, а файл принадлежит настоящему root хоста.',
      'Inside you are root, but outside you are still eve, and the file belongs to the host’s real root.',
    ),
  },
  {
    id: 'host-info',
    prompt: bi(
      'Выйдите на хост и запустите оболочку во всех пространствах имён, которые вы уже знаете: `unshare --pid --fork --mount-proc --uts --ipc --net sh`. Посмотрите изнутри модель процессора в `/proc/cpuinfo` и объём памяти машины в `/proc/meminfo`. Отличаются ли они от того, что видно на хосте?',
      'Go back to the host and start a shell in all the namespaces you already know: `unshare --pid --fork --mount-proc --uts --ipc --net sh`. From inside, look at the CPU model in `/proc/cpuinfo` and the machine’s memory size in `/proc/meminfo`. Do they differ from what the host sees?',
    ),
    reads: ['ps'],
    term: true,
    check: {
      when: (f) =>
        procs(f).some((p) => p.name === 'sh' && ownPid1(p) && ownNs(f, p, 'uts') && ownNs(f, p, 'ipc') && ownNs(f, p, 'net')) &&
        anyOut(f, /model name|vendor_id/) &&
        anyOut(f, /MemTotal:/),
      fail: [
        {
          if: (f) => !procs(f).some((p) => p.name === 'sh' && ownPid1(p) && ownNs(f, p, 'net')),
          say: bi(
            'Оболочки во всех пространствах имён сейчас нет. Запустите её командой `unshare --pid --fork --mount-proc --uts --ipc --net sh` и читайте файлы из неё.',
            'There is no shell in all the namespaces right now. Start one with `unshare --pid --fork --mount-proc --uts --ipc --net sh` and read the files from it.',
          ),
        },
      ],
    },
    chips: 'unshare --pid --fork --mount-proc --uts --ipc --net sh',
    explain: bi(
      'Пространства имён эти файлы не меняют, и контейнер видит память всей машины, даже если ему выделили её часть. Поэтому старые версии Java и других сред, которые смотрели в `/proc/meminfo`, выбирали размер кучи по памяти машины, а не по лимиту контейнера.',
      'Namespaces do not change these files, and a container sees the memory of the whole machine even if it was given only part of it. That is why old versions of Java and other runtimes that looked at `/proc/meminfo` sized their heap by the machine’s memory rather than by the container’s limit.',
    ),
  },
];

export const BOUNDARIES_LAB = deepLab({
  id: 'boundaries',
  machines: [hostMachine(bi('хост', 'the host'))],
  probes: [psProbe('ps', 'sh|ash'), USERNS_PROBE],
  tasks: BOUNDARIES_TASKS,
});
