// Tasks of lesson 3 «Своё дерево монтирования и корень из образа»
// (text-2.ru.md, deep.rootfs · try). The same goals run as steps of the theory
// lesson and as the trainer lesson training.rootfs. The image layers are
// /lab/img/base and /lab/img/app of the lab-deep profile; their file contents
// are read by probes, never hard-coded.

import { bi } from '../../core/i18n';
import type { Facts } from '../../core/types';
import { anyOut, deepLab, has, hostMachine, out, outs, subLab, tag, tags, type DeepGoal } from './lab';

const LOWER = 'lowerdir=/lab/img/app:/lab/img/base';
const MOUNT = `mkdir -p /c/upper /c/work /c/merged && mount -t overlay overlay -o ${LOWER},upperdir=/c/upper,workdir=/c/work /c/merged`;

/** The overlay line of /c/merged in the host's mountinfo. */
const ovl = (f: Facts) => out(f, 'ovl');
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Command output without colour codes (busybox `ls` colours directory names). */
const plain = (o: string) => o.replace(/\x1b\[[0-9;]*m/g, '');

/** Shells in their own mount namespace: the root line, the old root's leftovers and /proc, per process. */
type Pivoted = { pid: number; root: string; host: boolean; old: boolean; proc: boolean };
function pivoted(f: Facts): Pivoted[] {
  return out(f, 'root')
    .split(/^@p /m)
    .slice(1)
    .map((b) => {
      const lines = b.split('\n');
      return {
        pid: Number(lines[0]),
        root: (lines.find((l) => l.startsWith('root ')) ?? '').slice(5),
        host: lines.some((l) => l.startsWith('hostfs ')),
        old: lines.some((l) => l.startsWith('old ')),
        proc: lines.includes('proc'),
      };
    });
}
const onMerged = (p: Pivoted) => / - overlay /.test(p.root) && p.root.includes('upperdir=/c/upper');
/** The image's PRETTY_NAME (read from the layers) appeared in a command's output. */
const osrShown = (f: Facts) => !!tag(f, 'img', 'osr') && outs(f).some((o) => o.includes(tag(f, 'img', 'osr')));

export const ROOTFS_TASKS: DeepGoal[] = [
  {
    id: 'layers',
    prompt: bi(
      'Посмотрите, что лежит в слоях: `ls /lab/img/base /lab/img/app`, и прочитайте файл `/etc/motd` в обоих слоях.',
      'Look at what the layers hold: `ls /lab/img/base /lab/img/app`, and read the file `/etc/motd` in both layers.',
    ),
    reads: ['img'],
    term: true,
    check: {
      // Both motd texts were printed (the first line of each, as the probe read it from the layer).
      when: (f) => {
        const base = tag(f, 'img', 'base');
        const app = tag(f, 'img', 'app');
        return !!base && !!app && anyOut(f, new RegExp(esc(base))) && anyOut(f, new RegExp(esc(app)));
      },
    },
    chips: 'ls /lab/img/base /lab/img/app',
  },
  {
    id: 'mount',
    prompt: bi(
      'Создайте каталоги `/c/upper`, `/c/work` и `/c/merged` и смонтируйте в `/c/merged` overlayfs, где `app` лежит над `base`, а писать можно в `/c/upper`.',
      'Create the directories `/c/upper`, `/c/work` and `/c/merged` and mount an overlayfs on `/c/merged` in which `app` lies over `base` and writes go to `/c/upper`.',
    ),
    reads: ['ovl'],
    check: {
      when: (f) => / - overlay /.test(ovl(f)) && ovl(f).includes(LOWER) && ovl(f).includes('upperdir=/c/upper'),
      fail: [{ if: (f) => ovl(f).includes('lowerdir=/lab/img/base:/lab/img/app'), say: bi('Слои в lowerdir перечислены в обратном порядке: первым пишут верхний из нижних слоёв, то есть `/lab/img/app`.', 'The layers in lowerdir are in the wrong order: list the topmost layer first, that is `/lab/img/app`.') }],
    },
    docRef: { url: 'https://docs.kernel.org/filesystems/overlayfs.html', label: 'overlayfs · lowerdir' },
    hints: {
      H1: bi('Первым в lowerdir пишут верхний из нижних слоёв.', 'List the topmost layer first in lowerdir.'),
      H2: bi(`\`${MOUNT.replace(/^mkdir -p \/c\/upper \/c\/work \/c\/merged && /, '')}\``, `\`${MOUNT.replace(/^mkdir -p \/c\/upper \/c\/work \/c\/merged && /, '')}\``),
    },
  },
  {
    id: 'cow',
    prompt: bi(
      'Допишите строку в `/c/merged/etc/motd` и удалите файл `/c/merged/etc/issue`. Посмотрите, что появилось в `/c/upper/etc` командой `ls -l /c/upper/etc`, и убедитесь, что в `/lab/img/base/etc` оба файла на месте.',
      'Append a line to `/c/merged/etc/motd` and delete the file `/c/merged/etc/issue`. Look at what has appeared in `/c/upper/etc` with `ls -l /c/upper/etc`, and make sure that both files are still in place in `/lab/img/base/etc`.',
    ),
    reads: ['upper'],
    check: {
      when: (f) => {
        const st = tags(f, 'upper', 'st');
        const motd = st.some((l) => /\/c\/upper\/etc\/motd regular( empty)? file/.test(l));
        const issue = st.some((l) => /\/c\/upper\/etc\/issue character special file 0 0$/.test(l));
        return motd && issue && has(f, 'upper', 'intact');
      },
    },
    explain: bi(
      'Изменённый файл скопировался в верхний слой целиком, а на месте удалённого лежит заглушка: символьное устройство с номерами 0, 0.',
      'The changed file was copied into the upper layer in full, and in place of the deleted one lies a placeholder: a character device with numbers 0, 0.',
    ),
  },
  {
    id: 'pivot',
    prompt: bi(
      'Запустите оболочку в новых пространствах имён монтирования и PID и смените её корень на `/c/merged` вызовом pivot_root, а старый корень отмонтируйте.',
      'Start a shell in new mount and PID namespaces, change its root to `/c/merged` with the pivot_root call, and unmount the old root.',
    ),
    reads: ['root', 'img'],
    term: true,
    check: {
      // A shell whose root is the overlay of /c/merged with no mount of the host's root filesystem left, and the image's os-release printed.
      when: (f) => (pivoted(f).some((p) => onMerged(p) && !p.host && !p.old) || has(f, 'root', 'pivoted')) && osrShown(f),
      fail: [
        {
          if: (f) => pivoted(f).some((p) => onMerged(p) && (p.host || p.old)),
          say: bi('Корень сменён, но старый корень ещё смонтирован: отмонтируйте его командой `umount -l /.oldroot`.', 'The root has changed, but the old root is still mounted: unmount it with `umount -l /.oldroot`.'),
        },
        {
          if: (f) => pivoted(f).some((p) => onMerged(p) && !p.host && !p.old) && !osrShown(f),
          say: bi('Корень сменён. Выполните в новой оболочке `cat /etc/os-release` и посмотрите, какую систему теперь видит процесс.', 'The root has changed. Run `cat /etc/os-release` in the new shell and see which system the process sees now.'),
        },
      ],
    },
    docRef: { url: 'https://man7.org/linux/man-pages/man2/pivot_root.2.html', label: 'pivot_root(2)' },
    hints: {
      H1: bi(
        'Порядок такой: новые пространства имён, bind-монтирование нового корня самого на себя, каталог для старого корня внутри нового, pivot_root, переход в `/`, отмонтирование старого корня.',
        'The order is: new namespaces, a bind mount of the new root onto itself, a directory for the old root inside the new one, pivot_root, a change to `/`, unmounting the old root.',
      ),
      H2: bi(
        '`unshare --mount --pid --fork sh`, затем `mount --bind /c/merged /c/merged && mkdir -p /c/merged/.oldroot && cd /c/merged && pivot_root . .oldroot && cd / && umount -l /.oldroot && mount -t proc proc /proc`',
        '`unshare --mount --pid --fork sh`, then `mount --bind /c/merged /c/merged && mkdir -p /c/merged/.oldroot && cd /c/merged && pivot_root . .oldroot && cd / && umount -l /.oldroot && mount -t proc proc /proc`',
      ),
    },
  },
  {
    id: 'escape',
    prompt: bi(
      'Сравните с chroot. В отдельной оболочке выполните `chroot /c/merged /bin/sh` и посмотрите `ls /proc/1/root/` (после монтирования `/proc`). Что вы видите?',
      'Compare with chroot. In a separate shell run `chroot /c/merged /bin/sh` and look at `ls /proc/1/root/` (after mounting `/proc`). What do you see?',
    ),
    reads: ['chroot'],
    term: true,
    check: {
      // A shell chrooted into /c/merged is alive, and a listing of the host's root was printed: it has /lab, which the image has not.
      when: (f) => has(f, 'chroot', 'chroot') && outs(f).map(plain).some((o) => !/\/lab\/img/.test(o) && /(^|\s)lab(\s|$)/m.test(o) && /(^|\s)proc(\s|$)/m.test(o)),
      fail: [
        {
          if: (f) => !has(f, 'chroot', 'chroot'),
          say: bi('Сначала войдите в корень образа командой `chroot /c/merged /bin/sh` и выполняйте команды в этой оболочке.', 'First enter the image’s root with `chroot /c/merged /bin/sh` and run the commands in that shell.'),
        },
      ],
    },
    docRef: { url: 'https://man7.org/linux/man-pages/man2/chroot.2.html', label: 'chroot(2)' },
    explain: bi(
      'Через корень процесса номер 1 видна файловая система хоста. После pivot_root и отмонтирования старого корня такого пути нет.',
      'Through the root directory of PID 1 you can see the host’s filesystem. After pivot_root and unmounting the old root there is no such path.',
    ),
  },
];

export const ROOTFS_LAB = deepLab({
  id: 'rootfs',
  machines: [hostMachine(bi('хост', 'the host'), ['md5sum /lab/img/base/etc/motd /lab/img/base/etc/issue > /run/.dt-base.md5'])],
  probes: [
    {
      id: 'img',
      on: 'host',
      cmd: [
        'for l in base app; do echo "@$l $(grep -m1 . /lab/img/$l/etc/motd 2>/dev/null)"; done',
        'f=/lab/img/app/etc/os-release; [ -e $f ] || f=/lab/img/base/etc/os-release',
        'v=$(sed -n \'s/^PRETTY_NAME=//p\' $f | tr -d \'"\'); [ -n "$v" ] || v=$(grep -m1 . $f); echo "@osr $v"',
      ].join('\n'),
    },
    { id: 'ovl', on: 'host', cmd: "grep ' /c/merged ' /proc/self/mountinfo" },
    {
      id: 'upper',
      on: 'host',
      cmd: [
        "stat -c '@st %n %F %t %T' /c/upper/etc/motd /c/upper/etc/issue 2>/dev/null",
        'md5sum -c /run/.dt-base.md5 >/dev/null 2>&1 && echo @intact',
      ].join('\n'),
    },
    {
      id: 'root',
      on: 'host',
      // Per shell in its own mount namespace: its root mount, what is left of the old root and whether /proc is mounted.
      // A shell found pivoted cleanly is remembered in /run/.dt-pivoted (`@pivoted`), so that the goal still
      // stands after the learner leaves that shell for the next task.
      cmd: [
        'hf=$(awk \'$5=="/"{for(i=7;i<=NF;i++)if($i=="-"){print $(i+1);exit}}\' /proc/1/mountinfo)',
        'h=$(readlink /proc/1/ns/mnt)',
        'for p in $(pgrep -x sh); do m=$(readlink /proc/$p/ns/mnt 2>/dev/null) || continue; [ "$m" = "$h" ] && continue',
        '  r=$(awk -v hf="$hf" \'{t="";for(i=7;i<=NF;i++)if($i=="-"){t=$(i+1);break}} $5=="/"{print "root " $0; if($0 ~ / - overlay / && $0 ~ /upperdir=\\/c\\/upper/) ov=1; next} $5 ~ /^\\/\\.oldroot/{print "old " $5; bad=1} t==hf{print "hostfs " $5; bad=1} $5=="/proc"{print "proc"} END{if(ov && !bad) print "clean"}\' /proc/$p/mountinfo 2>/dev/null)',
        '  echo "@p $p"; echo "$r"; case "$r" in *clean*) touch /run/.dt-pivoted;; esac',
        'done',
        '[ -e /run/.dt-pivoted ] && echo @pivoted; true',
      ].join('\n'),
    },
    { id: 'chroot', on: 'host', cmd: 'for p in $(pgrep -x sh); do [ "$(readlink /proc/$p/root)" = /c/merged ] && echo "@chroot $p"; done; true' },
  ],
  tasks: ROOTFS_TASKS,
});

/** The trainer's main lab: every goal but the experienced «escape». */
export const ROOTFS_MAIN_LAB = subLab(ROOTFS_LAB, 'rootfs-main', ['layers', 'mount', 'cow', 'pivot']);

/** The trainer's separate lab for the experienced «escape» task: the overlay is mounted in advance. */
export const ROOTFS_ESCAPE_LAB = subLab(ROOTFS_LAB, 'rootfs-escape', ['escape'], { autostart: false, setup: [MOUNT] });
