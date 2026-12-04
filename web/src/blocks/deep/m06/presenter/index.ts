// The presenter layer of module 6, kept beside the lessons as in module 1:
// per lesson, per section id, the minutes, what the presenter shows, the
// expected answer and what to drop when short of time; per lesson and for the
// module, what to prepare. The module index puts it onto the lessons.
//
// Sessions: lessons 1–3 (117 minutes, 89 without the portions marked `skip`),
// lessons 4–5 (85), lessons 6–7 (79) and the module quiz (about 10). The labs
// are homework; taught in class they make a fourth session of 90 minutes.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';
import { POD_VOLUMES_PRESENTER, PV_PVC_PRESENTER, STORAGE_CLASS_PRESENTER } from './early';
import { CSI_PRESENTER } from './csi';
import { SNAPSHOTS_PRESENTER, TOPOLOGY_PRESENTER, VELERO_PRESENTER } from './late';
import { FINAL_PRESENTER, LAB_CSI_PRESENTER, LAB_PENDING_PRESENTER, LAB_RESTORE_PRESENTER } from './practice';

export { EXAM_NOTES } from './practice';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.pod-volumes': POD_VOLUMES_PRESENTER,
  'deep.pv-pvc': PV_PVC_PRESENTER,
  'deep.storage-class': STORAGE_CLASS_PRESENTER,
  'deep.csi-inside': CSI_PRESENTER,
  'deep.volume-topology': TOPOLOGY_PRESENTER,
  'deep.volume-snapshots': SNAPSHOTS_PRESENTER,
  'deep.velero-backup': VELERO_PRESENTER,
  'deep.m06.lab-pending': LAB_PENDING_PRESENTER,
  'deep.m06.lab-csi': LAB_CSI_PRESENTER,
  'deep.m06.lab-restore': LAB_RESTORE_PRESENTER,
  'deep.m06.final': FINAL_PRESENTER,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'Модуль проводят за три занятия по 90 минут. Первое занятие охватывает тома пода, PV и PVC и классы хранения; полный ход этих уроков занимает 117 минут, поэтому в них помечены порции, которые можно пропустить, и без них занятие укладывается в 89 минут. Больше всего времени освобождает блок о StatefulSet в уроке о классах хранения, 11 минут: его задают на дом. Второе занятие, CSI изнутри и топология, занимает 85 минут. Третье занятие, снимки и резервные копии, занимает 79 минут, и в конце его остаётся около десяти минут на проверку по модулю. Во втором и третьем занятиях тоже помечены порции, которые можно пропустить, если группа задержалась на вопросах. Три лабораторные — домашняя работа, вместе около 90 минут; если группа делает их на занятии, это четвёртое занятие.\n\nВсе уроки, кроме урока о CSI, идут в симуляторе кластера, который загружается сразу. Урок о CSI и лабораторная о росте тома идут на учебной машине Linux, и её стоит запустить в начале урока. В кластере во вкладке нет драйвера CSI, контроллера снимков и Velero, поэтому задания, которым они нужны, проверяются в симуляторе, а статические диски, привязку заявок и конфликт узлов локального диска можно пройти и на настоящем кластере во вкладке. Слушатели с собственным кластером повторят все задания там теми же командами, если в кластере есть драйвер CSI. Модуль опирается на тома и монтирование из первого модуля и на StatefulSet из четвёртого.',
  'The module takes three sessions of 90 minutes. The first session covers pod volumes, PV and PVC, and storage classes; the full main line of these lessons is 117 minutes, so they mark the portions that can be skipped, and without them the session fits 89 minutes. The StatefulSet block of the storage class lesson frees the most time, 11 minutes: it is given as homework. The second session, CSI from the inside and topology, takes 85 minutes. The third session, snapshots and backups, takes 79 minutes, which leaves about ten minutes at its end for the module quiz. The second and third sessions also mark portions to skip if the group lingered over questions. The three labs are homework, about 90 minutes together; if the group does them in class, they make a fourth session.\n\nAll lessons except the CSI one run in the cluster simulator, which starts at once. The CSI lesson and the lab on growing a volume run on a Linux lab machine, which is worth starting at the beginning of the lesson. The cluster in the tab has no CSI driver, snapshot controller or Velero, so the tasks that need them are checked in the simulator, while static disks, claim binding and the node conflict of a local disk can be done on the real cluster in the tab as well. Learners with a cluster of their own can repeat all the tasks there with the same commands if it has a CSI driver. The module builds on volumes and mounts from the first module and on StatefulSets from the fourth.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.pod-volumes': bi(
    'Каждый шаг урока начинается на своём кластере, так что шаги можно пропускать. Если спросят, где на узле лежит `emptyDir`: `/var/lib/kubelet/pods/<UID>/volumes/kubernetes.io~empty-dir/<имя>`.',
    'Every step of the lesson starts on a cluster of its own, so steps can be skipped. If asked where `emptyDir` lies on the node: `/var/lib/kubelet/pods/<UID>/volumes/kubernetes.io~empty-dir/<name>`.',
  ),
  'deep.pv-pvc': bi(
    'Удаление `claimRef` — ручная операция администратора, и её стоит показать на своём экране. Если спросят про поле `volumeName` в заявке: его обычно пишет контроллер при привязке, но его можно задать и заранее, чтобы заявка получила определённый диск, а урок показывает это поле на рисунке и в абзаце о привязке.\n\n**Вопросы зала.** «Почему заявка `ReadWriteOnce` подключилась сразу к двум подам?» Оба пода стоят на одном узле, а `ReadWriteOnce` ограничивает узлы; если писать должен только один под, нужен режим `ReadWriteOncePod`, а очерёдность записи решает само приложение. «Можно ли перенести PV в другой кластер?» Объект PV можно создать в другом кластере вручную, указав в нём тот же диск (у драйвера CSI это тот же `volumeHandle`), если система хранения доступна из нового кластера; данные при этом никуда не копируются. Если система хранения другая, данные переносят копией: Velero с копированием через файловую систему или снимком с переносом данных, это урок о резервных копиях.',
    'Removing `claimRef` is a manual administrator’s operation and is worth showing on your own screen. If asked about the field `volumeName` in a claim: the controller usually writes it at binding, but it can also be set in advance so that the claim gets a particular disk, and the lesson shows the field on the figure and in the paragraph on binding.\n\n**Questions from the room.** “Why did a `ReadWriteOnce` claim attach to two pods at once?” Both pods are on one node, and `ReadWriteOnce` limits nodes; if only one pod may write, the mode `ReadWriteOncePod` is needed, and the order of writes is the application’s business. “Can a PV be moved to another cluster?” A PV object can be created in another cluster by hand, naming the same disk in it (for a CSI driver, the same `volumeHandle`), if the storage system is reachable from the new cluster; no data is copied then. If the storage system is different, the data is moved with a backup: Velero with filesystem backup or with a snapshot whose data is moved, which is the backup lesson.',
  ),
  'deep.storage-class': bi(
    'Шаг со StatefulSet закрывает обещание четвёртого модуля о шаблонах заявок; если группа его не проходила, напомните, что поды StatefulSet пронумерованы.\n\nВопрос зала «чем Longhorn или Ceph отличаются от hostpath». Учебный драйвер hostpath делает диски из каталогов одного узла: данные не копируются на другие узлы и пропадут вместе с узлом. Longhorn и Ceph — распределённые системы хранения: они держат несколько копий каждого диска на разных узлах, поэтому диск переживает потерю узла, а под с ним можно запустить на другом узле. Платой за это служат сеть и задержка, потому что каждая запись уходит на несколько узлов.',
    'The StatefulSet step keeps the promise of the fourth module about claim templates; if the group has not taken it, remind them that StatefulSet pods are numbered.\n\nThe question from the room “how do Longhorn or Ceph differ from hostpath”. The sample hostpath driver makes disks from directories of one node: the data is not copied to other nodes and is lost together with the node. Longhorn and Ceph are distributed storage systems: they keep several copies of each disk on different nodes, so a disk survives the loss of a node, and its pod can be started on another node. The price is the network and latency, because every write goes to several nodes.',
  ),
  'deep.csi-inside': bi(
    'Это самый трудный урок модуля, и к нему стоит подготовиться: накануне пройдите шаги на машине урока сами. Шаги на машине идут подряд и опираются друг на друга, поэтому машину не перезапускают до конца урока. Каталоги kubelet на машине устроены как настоящие, но в них стоят понятные имена вместо хеша и UID. Ожидаемый вывод каждого шага, включая `findmnt`, есть в заметках к шагам.\n\nЕсли машина урока не загрузилась, у слушателя два пути: перезагрузить страницу и снова нажать «Запустить машину урока» или работать в паре с соседом. Кнопка «Сбросить машину» возвращает машину к началу урока, и тогда пройденные шаги придётся повторить, пользуясь кнопками с командами под заданием. Если машина не запускается ни у кого, ведите шаги на своём экране, а слушатели повторят их дома.',
    'This is the hardest lesson of the module, and it is worth preparing for: go through the steps on the lesson machine yourself the day before. The steps on the machine follow one another and build on each other, so the machine is not restarted until the end of the lesson. The kubelet directories on the machine have the real layout, but with readable names in place of the hash and the UID. The expected output of every step, `findmnt` included, is in the notes to the steps.\n\nIf the lesson machine has not booted, a learner has two ways: reload the page and press “Start the lesson’s machine” again, or pair with a neighbour. The “Reset the machine” button takes the machine back to the start of the lesson, and then the steps done so far have to be repeated, with the command buttons under the task. If the machine starts for nobody, run the steps on your own screen, and learners repeat them at home.',
  ),
  'deep.volume-topology': bi(
    'Если в группе есть облачные инженеры, спросите, какой режим привязки у их класса по умолчанию: у облачных дисков это почти всегда `WaitForFirstConsumer`.',
    'If the group has cloud engineers, ask which binding mode their default class has: for cloud disks it is almost always `WaitForFirstConsumer`.',
  ),
  'deep.volume-snapshots': bi(
    'Снимки работают только с драйверами, которые их поддерживают, и только при установленном контроллере снимков. Если спросят про свой драйвер, поддержку снимков и групповых снимков проверяют в его документации для установленной версии.',
    'Snapshots work only with drivers that support them and only with the snapshot controller installed. If asked about a particular driver, snapshot and group snapshot support is checked in its documentation for the installed version.',
  ),
  'deep.velero-backup': bi(
    'Шаг с Velero длинный: в нём слушатели делают копию, устраивают аварию и восстанавливаются из копии. Не торопите группу на описании копии, в нём главный вывод урока. Если слушатели будут ставить Velero 1.19 у себя, снимки CSI заработают только с `velero install --features=EnableCSI`, а копирование через файловую систему — только с агентом узла, который включает флаг установки `--use-node-agent`. В кластере урока сервер Velero уже запущен с `--features=EnableCSI`, и агент узла в нём тоже есть.',
    'The Velero step is long: a backup, a disaster, a restore. Do not hurry the group over the backup’s description: it holds the lesson’s main conclusion. If learners install Velero 1.19 themselves, CSI snapshots work only with `velero install --features=EnableCSI`, and filesystem backup only with the node agent, which the install flag `--use-node-agent` turns on. In the lesson cluster the Velero server already runs with `--features=EnableCSI`, and the node agent is there too.',
  ),
  'deep.m06.lab-pending': bi(
    'Это домашняя лабораторная к урокам о заявках, классах хранения и топологии, она занимает около 35 минут. В ней три поломки: заявка `api-data` просит класс `fast`, которого нет; заявке `reports` на 5 ГиБ не хватает размера единственного диска класса `manual`, хотя событие говорит о классе; под `db` требует узел worker-2, а его локальный диск с данными стоит на worker-1. Если лабораторную разбирают на занятии, начните с отчётов: на них слушатели увидят, что событие заявки не всегда называет причину.',
    'This is a homework lab for the lessons on claims, storage classes and topology, and it takes about 35 minutes. It has three faults: the claim `api-data` asks for the class `fast`, which does not exist; the 5 GiB claim `reports` is too big for the only disk of the class `manual`, although the event speaks of the class; pod `db` requires node worker-2, while its local disk with the data is on worker-1. If the lab is reviewed in class, start with the reports: they show learners that a claim’s event does not always name the cause.',
  ),
  'deep.m06.lab-csi': bi(
    'Это домашняя лабораторная к уроку о CSI на учебной машине Linux, она занимает около 25 минут. Том растёт в два шага, как у настоящего драйвера: сначала диск в системе хранения и размер устройства на узле, потом файловая система на нём. Контейнер `web` останавливать нельзя, и проверка это видит.',
    'This is a homework lab for the CSI lesson on a Linux lab machine, and it takes about 25 minutes. The volume grows in two steps, as with a real driver: first the disk in the storage system and the device’s size on the node, then the filesystem on it. The container `web` must not be stopped, and the check sees it.',
  ),
  'deep.m06.lab-restore': bi(
    'Это домашняя лабораторная к уроку о Velero, она занимает около 30 минут. Главное условие — не трогать работающий магазин в `shop`: копию проверяют восстановлением в другое пространство имён, и проверка следит, чтобы под `db` в `shop` не пересоздавался.',
    'This is a homework lab for the Velero lesson, and it takes about 30 minutes. The main condition is to leave the running shop in `shop` alone: the backup is tested by restoring it into another namespace, and the check watches that pod `db` in `shop` is not recreated.',
  ),
  'deep.m06.final': bi(
    'Проверка по модулю занимает около десяти минут, и её удобно провести в конце третьего занятия. Ответы на её вопросы лежат в заметке к проверке, а порядок разбора экзамена, решения всех вариантов его задач и опорные ответы на свободные вопросы — в заметке к разделу об экзамене.',
    'The quiz takes about ten minutes and fits the end of the third session. The answers to the quiz are in the note to the quiz, and how to review the exam, the solutions to every variant of its tasks and the reference answers to its free questions are in the note to the exam portion.',
  ),
};
