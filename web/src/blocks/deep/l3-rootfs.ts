// Lesson 3 «Своё дерево монтирования и корень из образа» (text-2.ru.md,
// Урок 3; the mount tree from entities.ru.md). Portions: the image layers
// step; overlayfs with the mount and cow steps; the mount namespace and
// propagation; chroot and pivot_root with the pivot step and, for the
// experienced level, the escape step. The overlay portions come before the
// mount namespace (the lead has them after it) so that every portion is
// followed by its own task in the lead's task order.

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { ROOTFS_LAB } from '../training/tasks-rootfs';
import { S, src } from './sources';
import { figure, look, mcq, options, practice, quiz, step, text, diagram } from './shared';

export const ROOTFS_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.rootfs-order',
    kind: 'order',
    prompt: bi('Расставьте шаги смены корня по порядку', 'Put the steps of changing the root in order'),
    steps: [
      { id: 'ns', text: bi('создать новое пространство имён монтирования', 'create a new mount namespace') },
      { id: 'bind', text: bi('смонтировать новый корень сам на себя через `mount --bind`', 'mount the new root onto itself with `mount --bind`') },
      { id: 'dir', text: bi('создать внутри него каталог для старого корня', 'create a directory for the old root inside it') },
      { id: 'pivot', text: bi('выполнить `pivot_root`', 'run `pivot_root`') },
      { id: 'umount', text: bi('перейти в `/` и отмонтировать старый корень командой `umount -l`', 'change to `/` and unmount the old root with `umount -l`') },
    ],
    concepts: ['deep.pivot-root'],
  },
  mcq(
    'deep.q.rootfs-whiteout',
    bi('Контейнер удалил файл, который лежит в слое образа. Что произошло на диске?', 'A container deleted a file that lies in an image layer. What happened on disk?'),
    options(
      [bi('Файл остался в нижнем слое.', 'The file stayed in the lower layer.'), bi('В верхнем слое контейнера появилась заглушка, которая скрывает его в `merged`.', 'A placeholder appeared in the container’s upper layer that hides it in `merged`.')],
      [
        bi('Файл удалился из слоя образа, и его больше не видят другие контейнеры.', 'The file was deleted from the image layer, and other containers no longer see it.'),
        bi('Нижние слои только для чтения, и их делят все контейнеры этого образа.', 'The lower layers are read-only, and all containers of this image share them.'),
      ],
      [
        bi('Overlayfs вернула ошибку, потому что слой только для чтения.', 'Overlayfs returned an error because the layer is read-only.'),
        bi('Контейнер может удалять любые файлы своего корня; overlayfs запоминает удаление в верхнем слое.', 'A container can delete any file of its root; overlayfs records the deletion in the upper layer.'),
      ],
    ),
    ['deep.overlayfs'],
  ),
  mcq(
    'deep.q.rootfs-copyup',
    bi('Почему первая запись в файл образа размером в гигабайт занимает заметное время?', 'Why does the first write to a one-gigabyte file of the image take noticeable time?'),
    options(
      bi('Перед первой записью overlayfs копирует файл из нижнего слоя в верхний целиком.', 'Before the first write, overlayfs copies the whole file from the lower layer to the upper one.'),
      [bi('Overlayfs шифрует верхний слой.', 'Overlayfs encrypts the upper layer.'), bi('Overlayfs ничего не шифрует, задержку даёт копирование.', 'Overlayfs encrypts nothing; the delay comes from copying.')],
      [bi('Overlayfs проверяет контрольную сумму всего нижнего слоя, прежде чем разрешить запись в любой его файл.', 'Overlayfs checks the checksum of the whole lower layer before it allows a write to any of its files.'), bi('Контрольные суммы слоёв проверяет среда запуска при скачивании образа, а не overlayfs при записи. Задержку даёт копирование файла наверх.', 'The runtime checks the layers’ checksums when it downloads the image, not overlayfs on a write. The delay comes from copying the file up.')],
    ),
    ['deep.overlayfs'],
  ),
  mcq(
    'deep.q.rootfs-pivot',
    bi('Чем pivot_root лучше chroot для контейнера?', 'Why is pivot_root better than chroot for a container?'),
    options(
      bi('Pivot_root меняет корень у всего пространства имён монтирования, и после отмонтирования старого корня путей к файлам хоста не остаётся, а из chroot процесс с правами root может выйти.', 'Pivot_root changes the root of the whole mount namespace, and once the old root is unmounted no paths to the host’s files remain, while a process with root rights can get out of a chroot.'),
      [bi('Pivot_root работает быстрее.', 'Pivot_root is faster.'), bi('Оба вызова выполняются мгновенно; разница в изоляции.', 'Both calls complete instantly; the difference is in isolation.')],
    ),
    ['deep.pivot-root'],
  ),
];

export const rootfs: Lesson = {
  id: 'deep.rootfs',
  block: 'deep',
  title: bi('Своё дерево монтирования и корень из образа', 'Its own mount tree and a root from the image'),
  summary: bi(
    'Пространство имён монтирования даёт контейнеру своё дерево точек монтирования, и чтобы монтирования не утекали на хост, его делают private. Корень контейнера собирает overlayfs из слоёв образа и верхнего слоя контейнера: изменения копируются наверх, удаления помечаются заглушками, и всё это пропадает вместе с контейнером, поэтому данные хранят в томах. Сменить корень надёжно позволяет pivot_root с последующим отмонтированием старого корня.',
    'The mount namespace gives a container its own tree of mount points, and it is made private so that mounts do not leak to the host. Overlayfs builds the container’s root from the image layers and the container’s upper layer: changes are copied up, deletions are marked with placeholders, and all of it disappears with the container, which is why data is kept in volumes. Pivot_root followed by unmounting the old root changes the root reliably.',
  ),
  introduces: ['deep.pivot-root', 'deep.overlayfs'],
  uses: ['deep.namespace'],
  tier: 'core',
  minutes: 60,
  sources: src([S.mountNs, S.sharedSubtree, S.pivotRoot, S.chroot, S.overlayfs], [S.ruChrootWiki, S.ruDockerWiki, S.mountNs, S.pivotRoot, S.overlayfs]),
  sections: [
    text(
      'hook',
      'Внутри контейнера команда `cat /etc/os-release` сообщает, что это Alpine, хотя на хосте стоит Ubuntu. Файлы, которые приложение записало в контейнере, исчезают, когда контейнер пересоздают, а десять контейнеров из одного образа размером в гигабайт занимают на диске немногим больше одного гигабайта. За всеми тремя наблюдениями стоят два механизма: пространство имён монтирования, которое даёт контейнеру своё дерево файловых систем, и файловая система overlayfs, которая собирает корень контейнера из слоёв образа.',
      'Inside a container, `cat /etc/os-release` reports Alpine, although the host runs Ubuntu. Files that the application wrote in the container disappear when the container is recreated, while ten containers from one one-gigabyte image take up little more than one gigabyte on disk. Behind all three observations are two mechanisms: the mount namespace, which gives the container its own tree of filesystems, and the overlayfs filesystem, which builds the container’s root from the image layers.',
      'hook',
    ),
    step('try-layers', ROOTFS_LAB, ['layers'], {
      intro: bi(
        'В каталоге `/lab/img` лежат два слоя маленького образа: `base` с корнем на основе busybox и `app` с приложением. Вы соберёте из них корень контейнера и смените на него корень.',
        'The directory `/lab/img` holds two layers of a small image: `base`, with a root based on busybox, and `app`, with the application. You will build the container’s root from them and switch the root to it.',
      ),
    }),
    text(
      'overlay',
      'Каталог, который станет корнем контейнера, собирает файловая система [[deep.overlayfs|overlayfs]]. Образ контейнера состоит из слоёв: базовый слой с дистрибутивом, над ним слой с установленными пакетами, над ним слой с приложением. Каждый слой — это каталог с файлами, которые в этом слое добавлены или изменены. Overlayfs накладывает слои друг на друга так, как прозрачные плёнки накладывают на проектор, и показывает результат как один каталог.\n\nУ монтирования overlayfs четыре каталога. В `lowerdir` перечисляются нижние слои, только для чтения; это слои образа, и их делят между собой все контейнеры, запущенные из этого образа. Каталог `upperdir` — верхний слой, в который пишет контейнер; у каждого контейнера он свой. Каталог `workdir` нужен самой overlayfs для служебных операций. Каталог `merged` — точка монтирования, где виден результат, и он станет корнем контейнера:\n\n```\nmount -t overlay overlay -o lowerdir=/img/app:/img/base,upperdir=/c/upper,workdir=/c/work /c/merged\n```',
      'The directory that will become the container’s root is built by the [[deep.overlayfs|overlayfs]] filesystem. A container image consists of layers: a base layer with the distribution, above it a layer with the installed packages, above that a layer with the application. Each layer is a directory with the files that were added or changed in that layer. Overlayfs lays the layers on top of one another, the way transparent sheets are laid on an overhead projector, and shows the result as a single directory.\n\nAn overlayfs mount has four directories. `lowerdir` lists the lower layers, which are read-only; these are the image layers, and all containers started from this image share them. `upperdir` is the upper layer that the container writes to; each container has its own. `workdir` is needed by overlayfs itself for internal operations. `merged` is the mount point where the result is visible, and it will become the container’s root:\n\n```\nmount -t overlay overlay -o lowerdir=/img/app:/img/base,upperdir=/c/upper,workdir=/c/work /c/merged\n```',
    ),
    ...diagram('deep.d.overlay'),
    figure(
      'fig-overlay',
      `
 /c/merged  (what the container sees as /)
   /etc/os-release  ◀── base        /app/server  ◀── app
   /etc/motd        ◀── app  (app hides base's motd)
 ─────────────────────────────────────────────────────────
 upperdir  /c/upper       read-write, one per container   (empty)
 lowerdir  /img/app       read-only   /app/server  /etc/motd
 lowerdir  /img/base      read-only   /etc/os-release  /etc/motd  /bin/sh
 workdir   /c/work        overlayfs's own scratch space, same fs as upper

 lookup goes top-down: upper → app → base, the first hit wins
 lowerdir=/img/app:/img/base   ← the upper of the lower layers comes first
`,
    ),
    step('try-mount', ROOTFS_LAB, ['mount']),
    text(
      'cow',
      'Когда контейнер меняет файл из нижнего слоя, overlayfs сначала копирует файл целиком в верхний слой и только потом меняет копию. Это называется копированием при записи (copy-on-write), и поэтому первая запись в большой файл образа медленная. Когда контейнер удаляет файл нижнего слоя, overlayfs не может его удалить, потому что нижний слой только для чтения, и вместо этого кладёт в верхний слой особый файл-заглушку (whiteout), который скрывает файл в `merged`. Когда контейнер пересоздают, верхний слой создают заново, и всё, что в нём было, пропадает. Поэтому данные, которые должны пережить контейнер, хранят не в его корне, а в томах: отдельных каталогах или дисках, которые монтируют в дерево контейнера поверх корня.',
      'When a container changes a file from a lower layer, overlayfs first copies the whole file into the upper layer and only then changes the copy. This is called copy-on-write, and it is why the first write to a large image file is slow. When a container deletes a file of a lower layer, overlayfs cannot delete it, because the lower layer is read-only, and instead puts a special placeholder file (a whiteout) into the upper layer, which hides the file in `merged`. When the container is recreated, the upper layer is created anew, and everything that was in it is lost. That is why data that must outlive the container is kept not in its root but in volumes: separate directories or disks mounted into the container’s tree on top of the root.',
    ),
    figure(
      'fig-cow',
      `
 echo hi >> /c/merged/etc/motd            rm /c/merged/etc/issue
 ───────────────────────────────          ───────────────────────────────────
 upper  etc/motd   (copied up, + "hi")    upper  etc/issue  c 0 0  (whiteout)
 app    etc/motd   unchanged              base   etc/issue  unchanged
                                          merged etc/issue  → No such file

 $ ls -l /c/upper/etc
 -rw-r--r--  1 root root   ...   motd
 c---------  1 root root  0, 0   issue      ← character device 0:0
`,
    ),
    step('try-cow', ROOTFS_LAB, ['cow']),
    ...look(
      'deep.overlay',
      bi(
        'Схема ниже показывает корень контейнера в разрезе. Внизу лежат слои образа, над ними верхний слой контейнера, а сверху — то, что видит контейнер, когда читает каталог `/`. Нажимая на файлы сверху, вы будете читать, менять и удалять их и увидите, на какой слой при этом смотрит overlayfs и что она кладёт в верхний слой.',
        'The diagram below shows the container’s root in cross-section. At the bottom lie the image layers, above them the container’s upper layer, and on top what the container sees when it reads the directory `/`. By clicking the files on top you will read, change and delete them and see which layer overlayfs looks at as you do and what it puts into the upper layer.',
      ),
      bi(
        'Щёлкните файл в верхнем окне и выберите действие. Луч показывает, из какого слоя overlayfs берёт файл. Кнопка «Пересоздать контейнер» показывает, что остаётся после пересоздания.',
        'Click a file in the top window and choose an action. The ray shows which layer overlayfs takes the file from. The “Recreate the container” button shows what remains after recreation.',
      ),
    ),
    quiz('quiz-overlay', 'deep.q.rootfs-whiteout', 'deep.q.rootfs-copyup'),
    text(
      'mnt',
      'Linux видит все файлы как одно дерево, которое начинается с корня `/`. Диски, разделы, сетевые и виртуальные файловые системы подключаются к этому дереву в точках монтирования: `/proc`, `/sys`, `/boot` и так далее. Список точек монтирования процесса лежит в файле `/proc/self/mountinfo`, и этот список отделяет пространство имён монтирования. Процесс в новом пространстве имён монтирования получает копию списка родителя, а дальше всё, что он монтирует и отмонтирует, меняет только его копию.\n\nЗдесь есть ловушка, из-за которой монтирования иногда «утекают» на хост. В Linux у каждой точки монтирования есть режим распространения (propagation). В режиме shared точка монтирования связана со своими копиями в других пространствах имён, и монтирование внутри одной копии появляется во всех. Systemd при загрузке делает корень shared, потому что так удобнее службам. Если создать новое пространство имён монтирования и ничего не поменять, связь сохранится, и смонтированное в контейнере появится на хосте. Поэтому первым делом в новом пространстве имён режим меняют на private командой `mount --make-rprivate /`: буква r значит, что режим меняется у всего поддерева. Команда `unshare` делает это сама, а контейнерные среды выставляют режим в своей настройке.',
      'Linux sees all files as one tree that starts at the root `/`. Disks, partitions, network and virtual filesystems are attached to this tree at mount points: `/proc`, `/sys`, `/boot` and so on. The list of a process’s mount points is in the file `/proc/self/mountinfo`, and it is this list that the mount namespace separates. A process in a new mount namespace gets a copy of its parent’s list, and from then on everything it mounts and unmounts changes only its own copy.\n\nThere is a trap here that sometimes makes mounts “leak” to the host. In Linux every mount point has a propagation mode. In shared mode a mount point is linked to its copies in other namespaces, and a mount inside one copy appears in all of them. Systemd makes the root shared at boot, because that is more convenient for services. If you create a new mount namespace and change nothing, the link stays, and what is mounted in the container appears on the host. That is why the first thing done in a new namespace is to switch the mode to private with `mount --make-rprivate /`: the letter r means that the mode changes for the whole subtree. The `unshare` command does this by itself, and container runtimes set the mode in their configuration.',
    ),
    ...diagram('deep.d.mount-ns'),
    figure(
      'fig-propagation',
      `
 root "/" is shared (systemd)            after mount --make-rprivate /
 ─────────────────────────────           ─────────────────────────────
 host ns          container ns           host ns          container ns
   /  ◀═══ peer ═══▶  /                    /                  /
   │                  │                    │                  │
   │                  └─ mount /mnt/x      │                  └─ mount /mnt/x
   └─ /mnt/x  ◀── appears here too         └─ (nothing)       (stays inside)

 findmnt -o TARGET,PROPAGATION /     →   /  shared      |   /  private
`,
    ),
    text(
      'rootfs',
      'Своё дерево монтирования — ещё не свой корень. Контейнеру нужно, чтобы каталог с файлами образа стал для него корнем `/`, а файлы хоста стали недоступны вовсе.\n\nСтарый способ сменить корень — системный вызов и команда `chroot`. Она меняет корень только у одного процесса и его потомков, и процесс с правами root может из такого корня выйти. Для этого достаточно, например, открыть каталог за пределами нового корня до вызова chroot, или зайти в `/proc/1/root`, где ядро показывает корень процесса номер 1 хоста. Поэтому контейнерные среды пользуются вызовом [[deep.pivot-root|pivot_root]]. Он меняет корень у всего пространства имён монтирования и переносит старый корень в подкаталог нового. После этого старый корень отмонтируют командой `umount -l`, и в дереве контейнера не остаётся ни одной точки, через которую видны файлы хоста.',
      'Its own mount tree is not yet its own root. The container needs the directory with the image’s files to become its root `/`, and the host’s files to become unreachable altogether.\n\nThe old way to change the root is the `chroot` system call and command. It changes the root of only one process and its descendants, and a process with root rights can get out of such a root. For that it is enough, for example, to open a directory outside the new root before calling chroot, or to go into `/proc/1/root`, where the kernel shows the root of the host’s process number 1. That is why container runtimes use the [[deep.pivot-root|pivot_root]] call. It changes the root of the whole mount namespace and moves the old root into a subdirectory of the new one. After that the old root is unmounted with `umount -l`, and no point is left in the container’s tree through which the host’s files are visible.',
    ),
    figure(
      'fig-pivot',
      `
 chroot /c/merged /bin/sh                pivot_root . .oldroot ; umount -l /.oldroot
 ─────────────────────────────           ──────────────────────────────────────────
 mount tree (unchanged, host's):         mount tree of the new mount namespace:
   /          host root  ◀─┐               /           overlay /c/merged
   ├─ /c/merged  overlay   │               ├─ /proc    procfs (own)
   └─ /proc   procfs       │               └─ /.oldroot  host root  ✗ unmounted
                           │
 process root = /c/merged  │              process root = /  (the overlay)
 ls /proc/1/root/  ────────┘ → bin lab proc sys …   ls /.oldroot → empty
 (the host's root is still reachable)    (no path to the host's files is left)
`,
    ),
    ...look('deep.mounts', null, null, undefined, 'look-mounts'),
    text(
      'about-mount-tree',
      'Точка монтирования — это каталог, к которому подключена файловая система: раздел диска, сетевой ресурс, виртуальная файловая система вроде `/proc` или отдельный каталог, подключённый в другое место (bind mount). Все такие подключения вместе образуют дерево монтирования, которое ядро хранит для каждого пространства MNT отдельно. Посмотреть его можно командой `findmnt` или в файле `/proc/<номер>/mountinfo`.\n\nКогда создаётся новое пространство монтирования, ядро копирует в него дерево родителя. Дальше изменения в двух копиях идут независимо, если только не настроено распространение.',
      'A mount point is a directory to which a filesystem is attached: a disk partition, a network share, a virtual filesystem such as `/proc`, or a separate directory attached in another place (a bind mount). All such attachments together form the mount tree, which the kernel keeps separately for each MNT namespace. You can look at it with the `findmnt` command or in the file `/proc/<number>/mountinfo`.\n\nWhen a new mount namespace is created, the kernel copies the parent’s tree into it. From then on the changes in the two copies go their separate ways, unless propagation is set up.',
    ),
    text(
      'pivot-conditions',
      'У вызова pivot_root есть условия. Новый корень должен быть точкой монтирования, поэтому каталог образа сначала монтируют сам на себя командой `mount --bind`. Каталог для старого корня должен лежать внутри нового. И всё это делается в отдельном пространстве имён монтирования, иначе корень сменится у всей машины.',
      'The pivot_root call has conditions. The new root must be a mount point, so the image directory is first mounted onto itself with `mount --bind`. The directory for the old root must lie inside the new one. And all of this is done in a separate mount namespace, otherwise the root changes for the whole machine.',
    ),
    step('try-pivot', ROOTFS_LAB, ['pivot']),
    quiz('quiz-pivot', 'deep.q.rootfs-order', 'deep.q.rootfs-pivot'),
    step('try-escape', ROOTFS_LAB, ['escape'], { levels: ['experienced'] }),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Пространство имён монтирования даёт контейнеру своё дерево точек монтирования, и чтобы монтирования не утекали на хост, его делают private. Корень контейнера собирает overlayfs из слоёв образа и верхнего слоя контейнера: изменения копируются наверх, удаления помечаются заглушками, и всё это пропадает вместе с контейнером, поэтому данные хранят в томах. Сменить корень надёжно позволяет pivot_root с последующим отмонтированием старого корня.',
        'The mount namespace gives a container its own tree of mount points, and it is made private so that mounts do not leak to the host. Overlayfs builds the container’s root from the image layers and the container’s upper layer: changes are copied up, deletions are marked with placeholders, and all of it disappears with the container, which is why data is kept in volumes. Pivot_root followed by unmounting the old root changes the root reliably.',
      ),
    },
    practice('rootfs'),
  ],
};
