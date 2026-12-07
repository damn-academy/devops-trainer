// Presenter layer of lesson deep.csi-inside, the hardest lesson of the module:
// the expected output of every step on the lab machine, what `findmnt` shows
// after each CSI call, and what to do when the lesson machine does not boot.

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';
import { PRACTICE_NOTE } from './early';

export const CSI_PRESENTER: Record<string, PresenterNote> = {
  hook: { minutes: 2 },
  idea: {
    minutes: 4,
    note: bi(
      'Образ урока — разъём USB и компания, которая продаёт и ставит сейфы: у неё один офис и монтажник в каждом доме. Попросите слушателей запустить машину урока сейчас: её загрузка занимает время, а понадобится она через двадцать минут.\n\n**Где ломается аналогия.** У драйверов для настоящих кластеров офис и монтажники — разные программы: контроллерная часть работает как Deployment или StatefulSet, а узловой плагин как DaemonSet на каждом узле. Учебный драйвер держит обе половины в одном поде `csi-hostpathplugin-0`, который создаёт StatefulSet `csi-hostpathplugin` в пространстве имён `default`, потому что его «диски» — каталоги одного узла и монтажник ему нужен один. В списке подов кластера слушатели увидят один под драйвера, а не по поду на каждом узле.',
      'The lesson’s picture is the USB port and a company that sells and installs safes: it has one office and an installer in every building. Ask learners to start the lesson machine now: it takes a while to boot, and it will be needed in twenty minutes.\n\n**Where the analogy breaks.** In drivers for real clusters the office and the installers are separate programs: the controller part runs as a Deployment or a StatefulSet, and the node plugin as a DaemonSet on every node. The sample driver keeps both halves in one pod, `csi-hostpathplugin-0`, created by the StatefulSet `csi-hostpathplugin` in the namespace `default`, because its “disks” are directories of one node and it needs only one installer. In the cluster’s pod list learners will see one driver pod, not one pod per node.',
    ),
  },
  'fig-calls': {
    minutes: 2,
    note: bi('Пять строк рисунка показывают пять участников по порядку. Попросите группу запомнить этот порядок: те же вызовы слушатели выполнят руками на машине урока.', 'The five lines of the figure are five parties in order. Ask the group to remember the order: learners will make the same calls by hand on the lesson machine.'),
    skip: bi('Схема `deep.d.csi` ниже показывает тот же путь подробнее, и при нехватке времени рисунок можно не разбирать.', 'The diagram `deep.d.csi` below shows the same path in more detail, so when short of time the figure need not be gone through.'),
  },
  sidecars: {
    minutes: 3,
    note: bi(
      'Главная мысль абзаца в том, что драйвер говорит только на языке CSI, а за объектами Kubernetes следят вспомогательные контейнеры. В поде драйвера они называются с приставкой `csi-`: `csi-provisioner`, `csi-attacher`, `csi-resizer` и `csi-snapshotter`, а на узле работает `node-driver-registrar`. Если у вас есть свой кластер, покажите `kubectl get csidriver` и `kubectl get csinode`: первая команда называет драйверы кластера, вторая показывает, какие драйверы зарегистрированы на каждом узле.',
      'The paragraph’s main point is that the driver speaks only CSI, and sidecar containers watch the Kubernetes objects. In the driver’s pod they are named with the prefix `csi-`: `csi-provisioner`, `csi-attacher`, `csi-resizer` and `csi-snapshotter`, and `node-driver-registrar` runs on the node. If you have a cluster of your own, show `kubectl get csidriver` and `kubectl get csinode`: the first lists the cluster’s drivers, the second shows which drivers are registered on each node.',
    ),
  },
  'd-csi-intro': {
    minutes: 1,
    note: bi('Скажите, откуда начинать чтение схемы: с заявки слева вверху.', 'Say where to start reading the diagram: at the claim at the top left.'),
  },
  'd-csi': { minutes: 4, note: bi('Пройдите по схеме от заявки слева вверху до контейнера справа внизу и назовите на каждой стрелке вызов.', 'Walk the diagram from the claim at the top left to the container at the bottom right and name the call on each arrow.') },
  attach: {
    minutes: 3,
    note: bi(
      'Спросите группу, зачем шаг подключения облачному диску и почему его нет у NFS: облачный диск подключают к виртуальной машине через API облака, а сетевую файловую систему узел монтирует сам. Имя объекта VolumeAttachment состоит из `csi-` и хеша SHA-256 от идентификатора диска, имени драйвера и имени узла, поэтому по имени объект не узнать, а диск и узел видны в колонках `PV` и `NODE` вывода `kubectl get volumeattachment`.',
      'Ask the group why a cloud disk needs the attach step and why NFS does not: a cloud disk is attached to a virtual machine through the cloud’s API, while the node mounts a network filesystem by itself. A VolumeAttachment’s name is `csi-` plus a SHA-256 hash of the disk’s identifier, the driver’s name and the node’s name, so the object cannot be recognised by its name, while the disk and the node show in the columns `PV` and `NODE` of `kubectl get volumeattachment`.',
    ),
  },
  'try-objects': {
    minutes: 5,
    answer: bi('Класс `csi-hostpath-sc` обслуживает драйвер `hostpath.csi.k8s.io`, и у его CSIDriver стоит `attachRequired: true`. Поэтому после создания пода `web` появился VolumeAttachment `csi-…` на узел пода, и в колонке `ATTACHED` у него `true`.', 'The class `csi-hostpath-sc` is served by the driver `hostpath.csi.k8s.io`, whose CSIDriver has `attachRequired: true`. So once pod `web` was created, a VolumeAttachment `csi-…` appeared for the pod’s node, with `true` in its `ATTACHED` column.'),
  },
  'by-hand': {
    minutes: 1,
    note: bi(
      'Проверьте, что у всех машина урока загрузилась. Если у кого-то она не запустилась, пусть слушатель перезагрузит страницу и нажмёт «Запустить машину урока» ещё раз; если и это не помогло, он работает в паре с соседом или следит за вашим экраном, а шаги на машине повторит дома.',
      'Check that everyone’s lesson machine has booted. If someone’s has not started, the learner reloads the page and presses “Start the lesson’s machine” again; if that does not help either, they pair with a neighbour or follow your screen, and repeat the machine steps at home.',
    ),
  },
  'try-create': {
    minutes: 4,
    note: bi(
      'В этом шаге выполняются два вызова контроллерной части. Команда `truncate` ничего не печатает, `ls -l` показывает файл `vol-1.img` размером 67108864 байт, то есть 64 МиБ, а `losetup -f --show` печатает имя устройства. Команда `findmnt` на этом шаге о диске ничего не покажет: устройство подключено к узлу, но ещё не смонтировано.',
      'These are the two calls of the controller part. `truncate` prints nothing, `ls -l` shows the file `vol-1.img` of 67108864 bytes, that is 64 MiB, and `losetup -f --show` prints the device’s name. At this step `findmnt` shows nothing about the disk: the device is attached to the node but not mounted yet.',
    ),
    answer: bi('Файл диска на 64 МиБ создан, а устройство loop получило имя `/dev/loop0`; если на машине уже были занятые устройства loop, номер будет другим.', 'The 64 MiB disk file is created, and the loop device got the name `/dev/loop0`; if the machine already had loop devices in use, the number differs.'),
  },
  stage: {
    minutes: 3,
    note: bi('Нарисуйте на доске три точки монтирования одной файловой системы: `globalmount` узла, каталог тома пода и `/data` контейнера. Два шага узлового плагина нужны потому, что один диск в режиме `ReadWriteOnce` могут использовать несколько подов одного узла: монтируют его один раз, а в каталог каждого пода подключают через bind mount.', 'Draw the three mount points of one filesystem on the board: the node’s `globalmount`, the pod’s volume directory and the container’s `/data`. The node plugin needs two steps because one `ReadWriteOnce` disk may be used by several pods of one node: it is mounted once and put into each pod’s directory with a bind mount.'),
  },
  'try-stage': {
    minutes: 5,
    note: bi(
      'Ожидаемый вывод `findmnt` после NodeStageVolume: строка с путём `…/lab.csi.k8s.io/vol-1/globalmount`, источником `/dev/loop0` и типом `ext4`. Устройство может называться `/dev/loop/0`: это другое имя того же `/dev/loop0`. После NodePublishVolume `findmnt` для каталога тома пода `…/pods/pod-web/volumes/kubernetes.io~csi/pvc-1/mount` показывает тот же источник и тот же тип `ext4`: bind mount не монтирует устройство заново, а показывает ту же файловую систему ещё в одном месте. Linux разрешает и второй `mount /dev/loop0` в каталог пода, и проверка его засчитает, но драйвер так не делает; если кто-то так поступил, спросите, чем это отличается от bind mount.',
      'The expected `findmnt` output after NodeStageVolume: a line with the path `…/lab.csi.k8s.io/vol-1/globalmount`, the source `/dev/loop0` and the type `ext4`. The device may be named `/dev/loop/0`: that is another name of the same `/dev/loop0`. After NodePublishVolume, `findmnt` for the pod’s volume directory `…/pods/pod-web/volumes/kubernetes.io~csi/pvc-1/mount` shows the same source and the same type `ext4`: a bind mount does not mount the device again but shows the same filesystem in one more place. Linux also allows a second `mount /dev/loop0` into the pod’s directory, and the check accepts it, but a driver does not do that; if someone did, ask how it differs from a bind mount.',
    ),
    answer: bi('После `mkfs.ext4` и `mount` в `globalmount` смонтирована ext4 на `/dev/loop0`, а после `mount --bind` та же файловая система видна в каталоге тома пода: `findmnt` показывает для обоих путей один источник и тип `ext4`.', 'After `mkfs.ext4` and `mount`, ext4 on `/dev/loop0` is mounted at `globalmount`, and after `mount --bind` the same filesystem shows in the pod’s volume directory: `findmnt` gives one source and the type `ext4` for both paths.'),
  },
  container: {
    minutes: 3,
    note: bi('Свяжите абзац с первым модулем: контейнер получает своё пространство имён MNT, и пути узла в нём не видны. Если спросят, зачем узловому плагину `mountPropagation: Bidirectional`, ответ такой: без этой настройки монтирования, которые плагин делает в своём поде, остались бы в его пространстве имён, и kubelet на узле их не увидел бы.', 'Tie the paragraph to the first module: the container gets its own MNT namespace, and the node’s paths are not visible in it. If asked why the node plugin needs `mountPropagation: Bidirectional`: without it the mounts the plugin makes in its pod would stay in its namespace, and the kubelet on the node would not see them.'),
  },
  'try-container': {
    minutes: 5,
    note: bi('Строка из `/proc/self/mountinfo` контейнера с точкой монтирования `/data` заканчивается на `- ext4 /dev/loop0 rw,…`, а `cat` на узле читает `order-1` из `globalmount`. Попросите группу найти в этой строке путь узла: его там нет, контейнер видит только свой `/data`.', 'The line of the container’s `/proc/self/mountinfo` with the mount point `/data` ends in `- ext4 /dev/loop0 rw,…`, and `cat` on the node reads `order-1` from `globalmount`. Ask the group to find the node’s path in that line: it is not there, the container sees only its own `/data`.'),
    answer: bi('В дереве монтирования контейнера в `/data` смонтирована ext4 на `/dev/loop0`, а записанный из контейнера файл виден и в `globalmount` на узле.', 'In the container’s mount tree ext4 on `/dev/loop0` is mounted at `/data`, and the file written from the container is visible in `globalmount` on the node too.'),
  },
  teardown: {
    minutes: 2,
    note: bi('Спросите группу, почему DeleteVolume не входит в разборку. Под удалили, а заявка осталась, и диск ещё понадобится, когда под создадут заново.', 'Ask the group why DeleteVolume is not part of the teardown. The pod was deleted but the claim remains, and the disk will be needed again when the pod is recreated.'),
  },
  'try-teardown': {
    minutes: 2,
    note: bi('После разборки `findmnt | grep kubelet` ничего не печатает, `losetup -a` тоже пуст, а `ls -l` по-прежнему показывает файл диска на 64 МиБ. Если слушатель размонтировал `globalmount` раньше каталога пода, устройство не освободится, потому что его держит подключение в каталоге пода, и проверка об этом скажет.', 'After the teardown `findmnt | grep kubelet` prints nothing, `losetup -a` is empty too, and `ls -l` still shows the 64 MiB disk file. If a learner unmounted `globalmount` before the pod’s directory, the device is not freed, because the mount in the pod’s directory holds it, and the check says so.'),
    answer: bi('Сначала контейнер, потом каталог пода, потом `globalmount`, потом устройство loop; файл диска остаётся.', 'First the container, then the pod directory, then `globalmount`, then the loop device; the disk file remains.'),
  },
  'quiz-order': {
    minutes: 2,
    answer: bi(
      'Вызовы идут в таком порядке: CreateVolume, ControllerPublishVolume, NodeStageVolume, NodePublishVolume; первые два вызова делает контроллерная часть, последние два — узловой плагин по просьбе kubelet. Во втором вопросе CreateVolume вызывает external-provisioner, увидев заявку, ControllerPublishVolume — external-attacher, увидев VolumeAttachment, NodeStageVolume и NodePublishVolume — kubelet на узле пода, а ControllerExpandVolume — external-resizer, увидев выросшую заявку.',
      'The calls go in this order: CreateVolume, ControllerPublishVolume, NodeStageVolume, NodePublishVolume; the controller part makes the first two calls, the node plugin the last two at the kubelet’s request. In the second question external-provisioner calls CreateVolume on seeing a claim, external-attacher calls ControllerPublishVolume on seeing a VolumeAttachment, the kubelet on the pod’s node calls NodeStageVolume and NodePublishVolume, and external-resizer calls ControllerExpandVolume on seeing a grown claim.',
    ),
  },
  summary: { minutes: 1 },
  practice: PRACTICE_NOTE,
};
