// Homework lab deep.m06.lab-csi (lab m06-csi-grow, real machine): the node of
// lesson 4 with a volume already in use: a 64 MiB disk attached through a
// loop device, ext4 staged and published, the container `web` writing orders
// into it. The learner grows the volume to 128 MiB the way a driver does it,
// ControllerExpandVolume and then NodeExpandVolume, without stopping the
// container and without losing the orders.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import type { LabProbe } from '../../linux/reallab/spec';
import { HOST, deepLab, hostMachine, tag, type DeepGoal } from '../lab';
import { lab, practiceLesson } from '../practice';
import { CSI_SETUP, IMG, PUB, STAGE } from './csi-node';
import { csiInside } from './l4-csi';
import { V, srcs } from './sources';

const MiB = 1024 * 1024;

/** The scene: lesson 4 carried through to a running container with two orders on the volume. */
export const GROW_SETUP: string[] = [
  ...CSI_SETUP,
  `truncate -s 64M ${IMG} && L=$(losetup -f --show ${IMG}) && mkfs.ext4 -q $L && mount $L ${STAGE} && mount --bind ${STAGE} ${PUB}`,
  `lab-ctr run web ${PUB} >/dev/null && lab-ctr exec web 'printf "order-1\\norder-2\\n" > /data/orders.txt'`,
  `mkdir -p /var/lib/lab-break && lab-ctr pid web > /var/lib/lab-break/csi-grow`,
];

const PROBES: LabProbe[] = [
  {
    id: 'grow',
    on: HOST,
    cmd: [
      `L=$(losetup -j ${IMG} 2>/dev/null | cut -d: -f1 | head -1)`,
      `echo "@img $(stat -c %s ${IMG} 2>/dev/null)"`,
      `echo "@dev $([ -n "$L" ] && blockdev --getsize64 $L)"`,
      `echo "@fs $(df -k ${STAGE} 2>/dev/null | awk 'NR==2 && $1 ~ /loop/ {print $2}')"`,
      `echo "@ctrfs $(lab-ctr exec web 'df -k /data' 2>/dev/null | awk 'NR==2 {print $2}')"`,
      `echo "@pub $(findmnt -n -o SOURCE --mountpoint ${PUB} 2>/dev/null | head -1)"`,
      `echo "@orders $(cat ${STAGE}/orders.txt 2>/dev/null | tr '\\n' ' ')"`,
      `was=$(cat /var/lib/lab-break/csi-grow 2>/dev/null); is=$(lab-ctr pid web 2>/dev/null); [ -n "$was" ] && [ "$was" = "$is" ] && kill -0 "$is" 2>/dev/null && echo "@same yes" || echo "@same no"`,
    ].join('\n'),
  },
];

const s = (f: Facts, t: string) => tag(f, 'grow', t);
const kept = (f: Facts) => s(f, 'same') === 'yes' && /order-1 order-2/.test(s(f, 'orders'));
const KEPT = {
  if: (f: Facts) => !kept(f),
  say: bi('Контейнер `web` перезапущен или заказы потеряны: по условию том растёт на ходу, без остановки контейнера и с данными.', 'The container `web` was restarted or the orders are lost: the task says the volume grows online, without stopping the container and with the data.'),
};

export const GROW_TASKS: DeepGoal[] = [
  {
    id: 'controller',
    prompt: bi(
      'Система хранения выделила тому 128 МиБ, и узел видит блочное устройство этого размера; контейнер при этом продолжает работать.',
      'The storage system has given the volume 128 MiB, and the node sees a block device of that size; the container keeps running meanwhile.',
    ),
    reads: ['grow'],
    check: {
      when: (f) => Number(s(f, 'img')) >= 128 * MiB && Number(s(f, 'dev')) >= 128 * MiB && kept(f),
      fail: [KEPT, { if: (f) => Number(s(f, 'img')) >= 128 * MiB && Number(s(f, 'dev')) < 128 * MiB, say: bi('Файл диска вырос, а устройство loop об этом не знает: ядро запомнило размер при подключении.', 'The disk file has grown, but the loop device does not know: the kernel remembered the size at attach time.') }],
    },
    hints: {
      H1: bi('Это ControllerExpandVolume: сначала растёт сам диск в системе хранения, потом узел должен перечитать размер устройства.', 'This is ControllerExpandVolume: first the disk itself grows in the storage system, then the node has to re-read the device’s size.'),
      H2: bi('`truncate` меняет размер файла, а `losetup -c` просит ядро перечитать размер устройства loop.', '`truncate` changes a file’s size, and `losetup -c` asks the kernel to re-read a loop device’s size.'),
    },
  },
  {
    id: 'node',
    prompt: bi(
      'Контейнер `web` видит в `/data` файловую систему больше 100 МиБ, оба заказа на месте, и контейнер не перезапускался.',
      'The container `web` sees a filesystem larger than 100 MiB at `/data`, both orders are in place, and the container was not restarted.',
    ),
    reads: ['grow'],
    after: true,
    check: {
      when: (f) => Number(s(f, 'ctrfs')) > 100 * 1024 && Number(s(f, 'fs')) > 100 * 1024 && kept(f) && /loop/.test(s(f, 'pub')),
      fail: [KEPT, { if: (f) => Number(s(f, 'dev')) >= 128 * MiB && Number(s(f, 'fs')) <= 100 * 1024, say: bi('Устройство выросло, а файловая система на нём нет: её размер записан в ней самой.', 'The device has grown, but the filesystem on it has not: its size is written inside it.') }],
    },
    hints: {
      H1: bi('Это NodeExpandVolume: узловой плагин растягивает файловую систему на смонтированном устройстве.', 'This is NodeExpandVolume: the node plugin grows the filesystem on the mounted device.'),
      H2: bi('ext4 умеет расти без размонтирования командой `resize2fs` для устройства.', 'ext4 can grow without unmounting, with `resize2fs` for the device.'),
    },
    explain: bi(
      'Рост тома в Kubernetes идёт теми же двумя шагами. Пользователь увеличивает запрос в заявке, external-resizer вызывает ControllerExpandVolume, и диск растёт в системе хранения. Затем kubelet на узле пода вызывает NodeExpandVolume, и узловой плагин растягивает файловую систему. Пока второй шаг не сделан, у заявки стоит условие `FileSystemResizePending`, а ext4 и XFS растут без остановки пода.',
      'Growing a volume in Kubernetes takes the same two steps. The user raises the claim’s request, external-resizer calls ControllerExpandVolume, and the disk grows in the storage system. Then the kubelet on the pod’s node calls NodeExpandVolume, and the node plugin grows the filesystem. Until the second step is done, the claim has the condition `FileSystemResizePending`, and ext4 and XFS grow without stopping the pod.',
    ),
  },
];

export const GROW_LAB = deepLab({
  id: 'm06-csi-grow',
  machines: [hostMachine(bi('узел кластера', 'a cluster node'), GROW_SETUP)],
  probes: PROBES,
  tasks: GROW_TASKS,
});

export const labCsi: Lesson = practiceLesson({
  id: 'deep.m06.lab-csi',
  title: bi('Лабораторная модуля 6: том растёт на ходу', 'Module 6 lab: growing a volume online'),
  theory: { slug: 'csi-inside', title: csiInside.title },
  summary: bi('Увеличить используемый том с 64 до 128 МиБ двумя вызовами CSI, ControllerExpandVolume и NodeExpandVolume, не останавливая контейнер и не теряя данных.', 'Grow a volume in use from 64 to 128 MiB with two CSI calls, ControllerExpandVolume and NodeExpandVolume, without stopping the container and without losing data.'),
  minutes: 25,
  sources: srcs([V.csiSpec, V.pv, V.losetup]),
  uses: ['deep.csi', 'deep.csi-node', 'deep.node-stage', 'deep.volume-expansion'],
  intro: bi(
    `Лабораторную лучше выполнять с ноутбука: команды набираются в терминале настоящей машины Linux. Это узел из урока о CSI, и на нём уже работает том: диск \`${IMG}\` на 64 МиБ подключён через устройство loop, ext4 смонтирована в \`${STAGE}\` и подключена в каталог пода, а контейнер \`web\` записал в \`/data/orders.txt\` два заказа. Места стало мало. Увеличьте том до 128 МиБ так, как это делают драйвер и kubelet, не останавливая контейнер и не теряя заказов.`,
    `Do this lab on a laptop: the commands are typed in the terminal of a real Linux machine. This is the node of the CSI lesson, and a volume is already in use on it: the 64 MiB disk \`${IMG}\` is attached through a loop device, ext4 is mounted at \`${STAGE}\` and put into the pod’s directory, and the container \`web\` has written two orders into \`/data/orders.txt\`. Space has run short. Grow the volume to 128 MiB the way the driver and the kubelet do it, without stopping the container and without losing the orders.`,
  ),
  sections: [lab('lab', GROW_LAB)],
});
