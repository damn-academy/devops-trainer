// Tasks of the lesson «CSI изнутри» (deep.csi-inside), the node part. One
// lab-deep machine is a cluster node with the kubelet's directories; the
// learner performs the five CSI calls of a volume's life by hand with the
// kernel's own tools and then takes them back in reverse order.

import { bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import { deepLab, hostMachine, tag, type DeepGoal } from '../lab';
import { CSI_SETUP, CSI_STATE, IMG, PUB, STAGE } from './csi-node';

const s = (f: Facts, t: string) => tag(f, 'csi', t);
const loop = (f: Facts) => /^\/dev\/loop\/?\d+$/.test(s(f, 'loop'));
const ext4At = (f: Facts, t: 'stage' | 'pub') => /^\/dev\/loop\/?\d+(\[\S*\])? ext4$/.test(s(f, t));

export const CSI_TASKS: DeepGoal[] = [
  {
    id: 'create',
    prompt: bi(
      `Сыграйте систему хранения, которая выполняет вызов CreateVolume: создайте «диск» — файл \`${IMG}\` размером 64 МиБ.`,
      `Play the storage system serving the call CreateVolume: create the “disk”, a file \`${IMG}\` of 64 MiB.`,
    ),
    reads: ['csi'],
    check: { when: (f) => Number(s(f, 'img')) >= 64 * 1024 * 1024 },
    chips: `truncate -s 64M ${IMG}`,
    explain: bi(
      'У настоящей системы хранения на этом месте был бы новый диск в облаке или новый логический том в массиве. Узел о нём пока ничего не знает: диск есть, но ни к одной машине не подключён.',
      'A real storage system would have a new cloud disk or a new logical volume in an array at this point. The node knows nothing about it yet: the disk exists but is attached to no machine.',
    ),
  },
  {
    id: 'attach',
    prompt: bi(
      'Теперь вызов ControllerPublishVolume: подключите диск к узлу как блочное устройство через устройство loop и посмотрите, какое имя устройства он получил.',
      'Now the call ControllerPublishVolume: attach the disk to the node as a block device through a loop device and see which device name it got.',
    ),
    reads: ['csi'],
    check: { when: (f) => loop(f), fail: [{ if: (f) => !s(f, 'img'), say: bi('Файла диска нет: сначала создайте его.', 'There is no disk file: create it first.') }] },
    chips: `losetup -f --show ${IMG}`,
    explain: bi(
      'На узле появилось блочное устройство `/dev/loop0`. Так же в облаке после подключения диска к виртуальной машине в ней появляется `/dev/vdb` или `/dev/nvme1n1`. Подключение делает контроллерная часть драйвера через API облака, а не программа на узле.',
      'A block device `/dev/loop0` appeared on the node. In a cloud, likewise, `/dev/vdb` or `/dev/nvme1n1` appears in a virtual machine once a disk is attached to it. The attaching is done by the driver’s controller part through the cloud’s API, not by a program on the node.',
    ),
  },
  {
    id: 'stage',
    prompt: bi(
      `Вызов NodeStageVolume выполняет узловой плагин: создайте на устройстве файловую систему ext4 и смонтируйте её в общий для узла каталог \`${STAGE}\`.`,
      `The node plugin serves the call NodeStageVolume: make an ext4 filesystem on the device and mount it at the node-wide directory \`${STAGE}\`.`,
    ),
    reads: ['csi'],
    check: { when: (f) => ext4At(f, 'stage'), fail: [{ if: (f) => !loop(f), say: bi('Диск ещё не подключён к узлу: устройства loop для него нет.', 'The disk is not attached to the node yet: it has no loop device.') }] },
    chips: `mkfs.ext4 -q $(losetup -j ${IMG} | cut -d: -f1) && mount $(losetup -j ${IMG} | cut -d: -f1) ${STAGE}`,
    explain: bi(
      'Файловую систему узловой плагин создаёт только на пустом диске; на диске с данными он её просто монтирует. Каталог `globalmount` — один на узел: если тот же диск нужен двум подам на этом узле, второй раз его не монтируют. В выводе `findmnt` устройство может называться `/dev/loop/0`: это другое имя того же `/dev/loop0`, которое вернула команда `losetup -j`.',
      'The node plugin makes a filesystem only on an empty disk; a disk with data it simply mounts. The `globalmount` directory is one per node: if two pods on this node need the same disk, it is not mounted a second time. `findmnt` may name the device `/dev/loop/0`: that is another name of the same `/dev/loop0`, the one `losetup -j` returned.',
    ),
  },
  {
    id: 'publish',
    prompt: bi(
      `Вызов NodePublishVolume: подключите смонтированный диск в каталог тома пода \`${PUB}\`, не монтируя устройство второй раз.`,
      `The call NodePublishVolume: put the mounted disk into the pod’s volume directory \`${PUB}\` without mounting the device a second time.`,
    ),
    reads: ['csi'],
    check: { when: (f) => ext4At(f, 'pub'), fail: [{ if: (f) => !ext4At(f, 'stage'), say: bi('В общем каталоге узла ещё ничего не смонтировано: сначала выполните NodeStageVolume.', 'Nothing is mounted at the node-wide directory yet: do NodeStageVolume first.') }] },
    chips: `mount --bind ${STAGE} ${PUB}`,
    hints: { H1: bi('Каталог в другое место подключает bind mount, вы делали его в первом модуле.', 'A bind mount attaches a directory elsewhere; you made one in the first module.') },
  },
  {
    id: 'container',
    prompt: bi(
      'Сыграйте контейнерную среду: запустите контейнер `web` с каталогом тома пода в `/data` командой `lab-ctr run`, запишите из контейнера строку `order-1` в `/data/orders.txt` и посмотрите, что смонтировано в `/data` с точки зрения контейнера.',
      'Play the container runtime: start the container `web` with the pod’s volume directory at `/data` using `lab-ctr run`, write the line `order-1` into `/data/orders.txt` from inside the container and see what is mounted at `/data` from the container’s point of view.',
    ),
    reads: ['csi'],
    check: { when: (f) => s(f, 'file') === 'order-1' && /^ext4 \/dev\/loop\/?\d+$/.test(s(f, 'ctr')) },
    chips: `lab-ctr run web ${PUB} && lab-ctr exec web 'echo order-1 > /data/orders.txt' && lab-ctr exec web 'cat /proc/self/mountinfo' | grep ' /data '`,
    explain: bi(
      'Строка, записанная из контейнера, лежит на том же диске, что и в каталоге `globalmount` на узле: все три точки монтирования ведут к одной файловой системе на `/dev/loop0`. В дереве монтирования контейнера диск виден в `/data`, а пути узла ему не видны вовсе.',
      'The line written from inside the container lies on the same disk as in the node’s `globalmount` directory: all three mount points lead to one filesystem on `/dev/loop0`. In the container’s mount tree the disk shows at `/data`, and the node’s paths are not visible to it at all.',
    ),
  },
  {
    id: 'teardown',
    prompt: bi(
      'Под удалили. Разберите всё в обратном порядке: остановите контейнер, выполните NodeUnpublishVolume, NodeUnstageVolume и ControllerUnpublishVolume. Файл диска оставьте: его удалит только DeleteVolume.',
      'The pod was deleted. Take everything apart in reverse order: stop the container, do NodeUnpublishVolume, NodeUnstageVolume and ControllerUnpublishVolume. Keep the disk file: only DeleteVolume removes it.',
    ),
    reads: ['csi'],
    after: true,
    check: {
      when: (f) => !s(f, 'ctr') && !s(f, 'pub') && !s(f, 'stage') && !loop(f) && Number(s(f, 'img')) > 0,
      fail: [
        { if: (f) => !s(f, 'img'), say: bi('Файл диска удалён, а с ним и данные: это уже DeleteVolume. Создайте задание заново.', 'The disk file is deleted, and the data with it: that is DeleteVolume already. Start the task over.') },
        { if: (f) => !!s(f, 'pub') && !s(f, 'stage'), say: bi('Общий каталог размонтирован, а каталог пода ещё нет. Устройство так не освободится: его держит подключение в каталоге пода.', 'The node-wide directory is unmounted, while the pod’s directory is not. The device is not freed this way: the mount in the pod’s directory holds it.') },
      ],
    },
    chips: `lab-ctr stop web && umount ${PUB} && umount ${STAGE} && losetup -d $(losetup -j ${IMG} | cut -d: -f1)`,
    explain: bi(
      'Порядок разборки обратный порядку сборки, и каждый шаг делает тот же участник, что и при сборке: контейнер останавливает среда, каталог пода и общий каталог освобождает узловой плагин, а диск от узла отключает контроллерная часть. Данные остались в файле диска и вернутся при следующем подключении.',
      'Teardown runs in the reverse order of setup, and every step is done by the same party as on the way in: the runtime stops the container, the node plugin frees the pod directory and the node-wide directory, and the controller part detaches the disk from the node. The data stayed in the disk file and comes back at the next attach.',
    ),
  },
];

export const CSI_LAB = deepLab({
  id: 'm06-csi',
  machines: [hostMachine(bi('узел кластера', 'a cluster node'), CSI_SETUP)],
  probes: [{ id: 'csi', on: 'host', cmd: CSI_STATE }],
  tasks: CSI_TASKS,
});
