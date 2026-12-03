// The presenter layer of module 6, kept beside the lessons as in module 1:
// per lesson, per section id, the minutes, what the presenter shows, the
// expected answer and what to drop when short of time; per lesson and for the
// module, what to prepare. The module index puts it onto the lessons.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';
import { POD_VOLUMES_PRESENTER, PV_PVC_PRESENTER, STORAGE_CLASS_PRESENTER } from './early';
import { CSI_PRESENTER, SNAPSHOTS_PRESENTER, TOPOLOGY_PRESENTER, VELERO_PRESENTER } from './late';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.pod-volumes': POD_VOLUMES_PRESENTER,
  'deep.pv-pvc': PV_PVC_PRESENTER,
  'deep.storage-class': STORAGE_CLASS_PRESENTER,
  'deep.csi-inside': CSI_PRESENTER,
  'deep.volume-topology': TOPOLOGY_PRESENTER,
  'deep.volume-snapshots': SNAPSHOTS_PRESENTER,
  'deep.velero-backup': VELERO_PRESENTER,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'Модуль удобно провести за три занятия: тома пода, PV и PVC, классы хранения (около 110 минут), CSI изнутри и топология (около 85 минут), снимки и резервные копии (около 75 минут). Все уроки, кроме урока о CSI, идут в симуляторе кластера, который загружается сразу; урок о CSI идёт на учебной машине Linux, и её стоит запустить в начале урока.\n\nКластер во вкладке собран без контроллеров постоянных томов, поэтому задания модуля проверяются в симуляторе; слушатели с собственным кластером могут повторить их там теми же командами, если в кластере есть драйвер CSI. Модуль опирается на тома и монтирование из первого модуля и на StatefulSet из четвёртого.',
  'The module fits three sessions: pod volumes, PV and PVC, storage classes (about 110 minutes), CSI from the inside and topology (about 85 minutes), snapshots and backups (about 75 minutes). All lessons except the CSI one run in the cluster simulator, which starts at once; the CSI lesson runs on a Linux lab machine, which is worth starting at the beginning of the lesson.\n\nThe cluster in the tab is built without the persistent volume controllers, so the module’s tasks are checked in the simulator; learners with a cluster of their own can repeat them there with the same commands if it has a CSI driver. The module builds on volumes and mounts from the first module and on StatefulSets from the fourth.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.pod-volumes': bi(
    'Каждый шаг урока начинается на своём кластере, так что шаги можно пропускать. Если спросят, где на узле лежит `emptyDir`: `/var/lib/kubelet/pods/<UID>/volumes/kubernetes.io~empty-dir/<имя>`.',
    'Every step of the lesson starts on a cluster of its own, so steps can be skipped. If asked where `emptyDir` lies on the node: `/var/lib/kubelet/pods/<UID>/volumes/kubernetes.io~empty-dir/<name>`.',
  ),
  'deep.pv-pvc': bi(
    'Удаление `claimRef` — ручная операция администратора, и её стоит показать на своём экране. Если спросят про `volumeName` в заявке: это заранее заданная привязка, она встретится на экзамене модуля.',
    'Removing `claimRef` is a manual administrator’s operation and is worth showing on your own screen. If asked about `volumeName` in a claim: it is a binding set in advance, and it comes up in the module exam.',
  ),
  'deep.storage-class': bi(
    'Шаг со StatefulSet закрывает обещание четвёртого модуля о шаблонах заявок; если группа его не проходила, напомните, что поды StatefulSet пронумерованы.',
    'The StatefulSet step keeps the promise of the fourth module about claim templates; if the group has not taken it, remind them that StatefulSet pods are numbered.',
  ),
  'deep.csi-inside': bi(
    'Шаги на машине Linux идут подряд и опираются друг на друга: машину не перезапускают до конца урока. Каталоги kubelet на машине настоящие по форме, но в них стоят понятные имена вместо хеша и UID.',
    'The steps on the Linux machine follow one another and build on each other: the machine is not restarted until the end of the lesson. The kubelet directories on the machine have the real layout, but with readable names in place of the hash and the UID.',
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
    'Шаг с Velero длинный: копия, авария, восстановление. Не торопите группу на описании копии, в нём главный вывод урока.',
    'The Velero step is long: a backup, a disaster, a restore. Do not hurry the group over the backup’s description: it holds the lesson’s main conclusion.',
  ),
};
