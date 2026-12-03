// Lesson 3 «Своё дерево монтирования и корень из образа» (text-2.ru.md,
// Урок 3; rework-v2.ru.md). Portions: the two halves of the lesson; overlayfs
// with the layers, mount and cow steps and its model; the mount tree and the
// mount namespace; chroot and pivot_root with the mounts model, the pivot
// step and, for the experienced level, the escape step. Propagation modes,
// the chroot escape and the two still diagrams are under «Подробнее».

import { bi } from '../../core/i18n';
import type { Lesson, QuizItem } from '../../core/types';
import { ROOTFS_LAB } from '../training/tasks-rootfs';
import { S, src } from './sources';
import { diagram, dHowto, look, mcq, more, options, practice, quiz, step, text } from './shared';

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
      [bi('Overlayfs проверяет контрольную сумму всего нижнего слоя, прежде чем разрешить запись в любой его файл.', 'Overlayfs checks the checksum of the whole lower layer before it allows a write to any of its files.'), bi('Контрольные суммы слоёв проверяет контейнерная среда при скачивании образа, а не overlayfs при записи. Задержку даёт копирование файла наверх.', 'The container runtime checks the layers’ checksums when it downloads the image, not overlayfs on a write. The delay comes from copying the file up.')],
    ),
    ['deep.overlayfs'],
  ),
  mcq(
    'deep.q.rootfs-pivot',
    bi('Чем pivot_root лучше chroot для контейнера?', 'Why is pivot_root better than chroot for a container?'),
    options(
      bi('Вызов pivot_root меняет корень у всего пространства имён монтирования, и после отмонтирования старого корня путей к файлам хоста не остаётся, а из chroot процесс с правами root может выйти.', 'The pivot_root call changes the root directory of the whole mount namespace, and once the old root is unmounted no paths to the host’s files remain, while a process running as root can escape a chroot.'),
      [bi('Вызов pivot_root работает быстрее.', 'The pivot_root call is faster.'), bi('Оба вызова выполняются мгновенно; разница в изоляции.', 'Both calls complete instantly; the difference is in isolation.')],
    ),
    ['deep.pivot-root'],
  ),
];

export const rootfs: Lesson = {
  id: 'deep.rootfs',
  block: 'deep',
  title: bi('Своё дерево монтирования и корень из образа', 'The container’s own mount tree and its root filesystem'),
  summary: bi(
    'Пространство имён монтирования даёт контейнеру своё дерево точек монтирования, и чтобы монтирования не утекали на хост, его делают private. Корень контейнера собирает overlayfs из слоёв образа и верхнего слоя контейнера: изменения копируются наверх, удаления помечаются заглушками, и всё это пропадает вместе с контейнером, поэтому данные хранят в томах. Сменить корень надёжно позволяет pivot_root с последующим отмонтированием старого корня.',
    'The mount namespace gives a container its own tree of mount points, and it is made private so that mounts do not leak to the host. Overlayfs builds the container’s root filesystem from the image layers and the container’s upper layer: changes are copied up, deletions are marked with placeholders, and all of it disappears with the container, which is why data is kept in volumes. The pivot_root call followed by unmounting the old root changes the root directory reliably.',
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
    text(
      'halves',
      'Этот урок состоит из двух частей, которые вместе отвечают на вопрос, откуда у контейнера свои файлы. Сначала мы посмотрим, как из слоёв образа собирают один каталог, а потом — как этот каталог подставляют процессу вместо корня `/` хоста.',
      'This lesson has two parts that together answer the question of where a container gets its own files. First we will see how one directory is assembled from the image layers, and then how this directory is put in place of the host’s root `/` for a process.',
    ),
    text(
      'overlay',
      'Каталог, который станет корнем контейнера, собирает файловая система [[deep.overlayfs|overlayfs]]. Образ контейнера состоит из слоёв: базовый слой с дистрибутивом, над ним слой с установленными пакетами, над ним слой с приложением. Каждый слой — это каталог с файлами, которые в этом слое добавлены или изменены. Overlayfs накладывает слои друг на друга так, как прозрачные плёнки накладывают на проектор, и показывает результат как один каталог.\n\nУ монтирования overlayfs четыре каталога. В `lowerdir` перечисляются нижние слои, только для чтения; это слои образа, и их делят между собой все контейнеры, запущенные из этого образа. Каталог `upperdir` — верхний слой, в который пишет контейнер; у каждого контейнера он свой. Каталог `workdir` нужен самой overlayfs для служебных операций. Каталог `merged` — точка монтирования, где виден результат, и он станет корнем контейнера:\n\n```\nmount -t overlay overlay -o lowerdir=/img/app:/img/base,upperdir=/c/upper,workdir=/c/work /c/merged\n```',
      'The directory that will become the container’s root is built by the [[deep.overlayfs|overlayfs]] filesystem. A container image consists of layers: a base layer with the distribution, above it a layer with the installed packages, above that a layer with the application. Each layer is a directory with the files that were added or changed in that layer. Overlayfs lays the layers on top of one another, the way transparent sheets are laid on an overhead projector, and shows the result as a single directory.\n\nAn overlayfs mount has four directories. `lowerdir` lists the lower layers, which are read-only; these are the image layers, and all containers started from this image share them. `upperdir` is the upper layer that the container writes to; each container has its own. `workdir` is needed by overlayfs itself for internal operations. `merged` is the mount point where the result is visible, and it will become the container’s root:\n\n```\nmount -t overlay overlay -o lowerdir=/img/app:/img/base,upperdir=/c/upper,workdir=/c/work /c/merged\n```',
    ),
    step('try-layers', ROOTFS_LAB, ['layers'], {
      intro: bi(
        'В каталоге `/lab/img` лежат два слоя маленького образа: `base` с корнем на основе busybox и `app` с приложением. Вы соберёте из них корень контейнера и смените на него корень.',
        'The directory `/lab/img` holds two layers of a small image: `base`, with a root based on busybox, and `app`, with the application. You will build the container’s root from them and switch the root to it.',
      ),
    }),
    step('try-mount', ROOTFS_LAB, ['mount']),
    text(
      'cow',
      'Когда контейнер меняет файл из нижнего слоя, overlayfs сначала копирует файл целиком в верхний слой и только потом меняет копию. Это называется копированием при записи (copy-on-write), и поэтому первая запись в большой файл образа медленная. Когда контейнер удаляет файл нижнего слоя, overlayfs не может его удалить, потому что нижний слой только для чтения, и вместо этого кладёт в верхний слой особый файл-заглушку (whiteout), который скрывает файл в `merged`. Когда контейнер пересоздают, верхний слой создают заново, и всё, что в нём было, пропадает. Поэтому данные, которые должны пережить контейнер, хранят не в его корне, а в томах: отдельных каталогах или дисках, которые монтируют в дерево контейнера поверх корня.',
      'When a container changes a file from a lower layer, overlayfs first copies the whole file into the upper layer and only then changes the copy. This is called copy-on-write, and it is why the first write to a large image file is slow. When a container deletes a file of a lower layer, overlayfs cannot delete it, because the lower layer is read-only, and instead puts a special placeholder file (a whiteout) into the upper layer, which hides the file in `merged`. When the container is recreated, the upper layer is created anew, and everything that was in it is lost. That is why data that must outlive the container is kept not in its root but in volumes: separate directories or disks mounted into the container’s tree on top of the root.',
    ),
    step('try-cow', ROOTFS_LAB, ['cow']),
    ...look(
      'deep.overlay',
      bi(
        'Схема ниже показывает корень контейнера в разрезе: внизу слои образа, над ними верхний слой контейнера, а сверху то, что видит контейнер в каталоге `/`. Начните с того, что измените файл из нижнего слоя, а потом удалите другой, и посмотрите, что overlayfs кладёт в верхний слой.',
        'The diagram below shows the container’s root filesystem in cross-section: the image layers at the bottom, the container’s upper layer above them, and on top what the container sees in the directory `/`. Start by changing a file from a lower layer, then delete another one, and watch what overlayfs puts into the upper layer.',
      ),
      bi(
        'Щёлкните файл в верхнем окне и выберите действие. Луч показывает, из какого слоя overlayfs берёт файл. Кнопка «Пересоздать контейнер» показывает, что остаётся после пересоздания.',
        'Click a file in the top window and choose an action. The ray shows which layer overlayfs takes the file from. The “Recreate the container” button shows what remains after recreation.',
      ),
    ),
    quiz('quiz-overlay', 'deep.q.rootfs-whiteout', 'deep.q.rootfs-copyup'),
    text(
      'mnt',
      'Точка монтирования — это каталог, к которому подключена файловая система. Когда вы вставляете флешку и она появляется в `/media/usb`, каталог `/media/usb` становится точкой монтирования. Весь файловый мир Linux собран из таких подключений: корень `/` — одна файловая система, `/proc` — другая, `/dev` — третья. Список всех подключений называют деревом монтирования, и его видно командой `findmnt`.\n\nУ контейнера своё дерево монтирования, потому что он состоит в своём пространстве имён MNT. Подключения внутри контейнера не видны хосту, и наоборот.\n\nСписок точек монтирования процесса лежит в файле `/proc/self/mountinfo`, и этот список отделяет пространство имён монтирования. Процесс в новом пространстве имён монтирования получает копию списка родителя, а дальше всё, что он монтирует и отмонтирует, меняет только его копию.',
      'A mount point is a directory to which a filesystem is attached. When you plug in a USB stick and it shows up in `/media/usb`, the directory `/media/usb` becomes a mount point. The whole file world of Linux is assembled from such attachments: the root `/` is one filesystem, `/proc` is another, `/dev` a third. The list of all attachments is called the mount tree, and the `findmnt` command shows it.\n\nA container has its own mount tree because it belongs to its own MNT namespace. Mounts inside the container are not visible to the host, and the other way round.\n\nThe list of a process’s mount points is in the file `/proc/self/mountinfo`, and it is this list that the mount namespace separates. A process in a new mount namespace gets a copy of its parent’s list, and from then on everything it mounts and unmounts changes only its own copy.',
    ),
    text(
      'rootfs',
      'Своё дерево монтирования — ещё не свой корень. Контейнеру нужно, чтобы каталог с файлами образа стал для него корнем `/`, а файлы хоста стали недоступны вовсе.\n\nСтарый способ сменить корень — системный вызов и команда `chroot`. Она меняет корень только у одного процесса и его потомков, и процесс с правами root может из такого корня выйти. Поэтому контейнерные среды пользуются вызовом [[deep.pivot-root|pivot_root]]. Он меняет корень у всего пространства имён монтирования и переносит старый корень в подкаталог нового. После этого старый корень отмонтируют командой `umount -l`, и в дереве контейнера не остаётся ни одной точки, через которую видны файлы хоста.',
      'Having its own mount tree does not yet give the container its own root directory. The container needs the directory with the image’s files to become its root `/`, and the host’s files to become unreachable altogether.\n\nThe old way to change the root directory is the `chroot` system call and command. It changes the root of only one process and its descendants, and a process running as root can escape such a chroot. That is why container runtimes use the [[deep.pivot-root|pivot_root]] call. It changes the root of the whole mount namespace and moves the old root into a subdirectory of the new one. After that the old root is unmounted with `umount -l`, and no point is left in the container’s tree through which the host’s files are visible.',
    ),
    text(
      'pivot-conditions',
      'У вызова pivot_root есть условия. Новый корень должен быть точкой монтирования, поэтому каталог образа сначала монтируют сам на себя командой `mount --bind`. Каталог для старого корня должен лежать внутри нового. И всё это делается в отдельном пространстве имён монтирования, иначе корень сменится у всей машины.',
      'The pivot_root call has conditions. The new root must be a mount point, so the image directory is first mounted onto itself with `mount --bind`. The directory for the old root must lie inside the new one. And all of this is done in a separate mount namespace, otherwise the root changes for the whole machine.',
    ),
    ...look(
      'deep.mounts',
      bi(
        'Схема ниже показывает, как меняют корень контейнера. Слева дерево монтирования хоста, справа его копия в пространстве имён контейнера, и стрелка «корень» показывает, откуда процесс отсчитывает пути. Сначала посмотрите, как pivot_root переносит старый корень в `/.oldroot` и как `umount -l` его отключает, а потом выберите chroot и сравните, удастся ли процессу выбраться к файлам хоста.',
        'The diagram below shows how a container’s root directory is changed. On the left is the host’s mount tree, on the right its copy in the container’s mount namespace, and the “root” arrow shows where the process counts paths from. First watch pivot_root move the old root to `/.oldroot` and `umount -l` detach it, then pick chroot and compare whether the process manages to get out to the host’s files.',
      ),
      bi(
        'Переключатель «Чем меняют корень» выбирает `pivot_root` или `chroot`. Переключатель режима распространения показывает, что бывает, если копию дерева не сделать private: об этом рассказано в части «Подробнее» в конце урока. В разделе «Сломать» можно пропустить команду `umount -l /.oldroot` и посмотреть, что остаётся видно контейнеру. Щелчок по дереву, трубе или стрелке корня открывает карточку.',
        'The “How the root is changed” switch picks `pivot_root` or `chroot`. The propagation mode switch shows what happens if the copy of the tree is not made private: the “More detail” part at the end of the lesson explains it. In the “Break it” section you can skip the `umount -l /.oldroot` command and see what stays visible to the container. A click on the tree, the pipe or the root arrow opens a card.',
      ),
      undefined,
      'look-mounts',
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
        'The mount namespace gives a container its own tree of mount points, and it is made private so that mounts do not leak to the host. Overlayfs builds the container’s root filesystem from the image layers and the container’s upper layer: changes are copied up, deletions are marked with placeholders, and all of it disappears with the container, which is why data is kept in volumes. The pivot_root call followed by unmounting the old root changes the root directory reliably.',
      ),
    },
    ...more(
      text(
        'mnt-propagation',
        'В пространстве имён монтирования есть ловушка, из-за которой монтирования иногда «утекают» на хост. В Linux у каждой точки монтирования есть режим распространения (propagation). В режиме shared точка монтирования связана со своими копиями в других пространствах имён, и монтирование внутри одной копии появляется во всех. Systemd при загрузке делает корень shared, потому что так удобнее службам. Если создать новое пространство имён монтирования и ничего не поменять, связь сохранится, и смонтированное в контейнере появится на хосте. Поэтому первым делом в новом пространстве имён режим меняют на private командой `mount --make-rprivate /`: буква r значит, что режим меняется у всего поддерева. Команда `unshare` делает это сама, а контейнерные среды выставляют режим в своей настройке.',
        'Mount namespaces have a trap that sometimes makes mounts “leak” to the host. In Linux every mount point has a propagation mode. In shared mode a mount point is linked to its copies in other namespaces, and a mount inside one copy appears in all of them. Systemd makes the root shared at boot, because that is more convenient for services. If you create a new mount namespace and change nothing, the link stays, and what is mounted in the container appears on the host. That is why the first thing done in a new namespace is to switch the mode to private with `mount --make-rprivate /`: the letter r means that the mode changes for the whole subtree. The `unshare` command does this by itself, and container runtimes set the mode in their configuration.',
      ),
      text(
        'chroot-escape',
        'Процессу с правами root выйти из chroot несложно. Для этого достаточно, например, открыть каталог за пределами нового корня до вызова chroot, или зайти в `/proc/1/root`, где ядро показывает корень процесса номер 1 хоста.',
        'A process running as root escapes a chroot easily. For that it is enough, for example, to open a directory outside the new root before calling chroot, or to go into `/proc/1/root`, where the kernel shows the root directory of the host’s PID 1.',
      ),
      diagram(
        'deep.d.overlay',
        bi(
          'Неподвижная схема ниже показывает то же устройство overlayfs, что и модель в уроке, одной картинкой: слои образа, верхний слой контейнера и `merged`. Её удобно держать как шпаргалку к команде `mount -t overlay`.',
          'The still diagram below shows the same overlayfs structure as the model in the lesson in one picture: the image layers, the container’s upper layer and `merged`. It works as a cheat sheet for the `mount -t overlay` command.',
        ),
        dHowto(bi('Кнопка над схемой добавляет второй контейнер из того же образа.', 'The button above the diagram adds a second container from the same image.')),
      ),
      diagram(
        'deep.d.mount-ns',
        bi(
          'Неподвижная схема ниже собирает на одной картинке дерево монтирования хоста, его копию у контейнера и два способа сменить корень. Начните с левой части и переключите режимы распространения, а потом справа сравните chroot и pivot_root.',
          'The still diagram below gathers the host’s mount tree, the container’s copy of it and two ways to change the root directory in one picture. Start on the left and switch the propagation modes, then compare chroot and pivot_root on the right.',
        ),
        dHowto(bi('Кнопки над схемой переключают режим распространения и показывают итог после `umount -l`.', 'The buttons above the diagram switch the propagation mode and show the result after `umount -l`.')),
      ),
    ),
    practice('rootfs'),
  ],
};
