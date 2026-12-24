// Module 7, lesson 3 «Копия и восстановление машины», after the restore lab:
// a BackupJob or Plan with kind VMInstance and the class cozy-default, what
// the Velero strategy saves and how consistent the copy is, the in-place
// restore and the restore into a child tenant, and how this compares with a
// vSphere snapshot and a Veeam restore. Facts, all at v1.8.0:
// packages/system/backupstrategy-controller/templates/
// strategy-velero-vminstance-default.yaml (includedResources: the
// HelmRelease, VirtualMachine, VMI, pods, DataVolumes, PVCs, ConfigMaps,
// Secrets; snapshotVolumes and snapshotMoveData true; ttl 720h; rendered only
// with velero.bslEnabled, values.yaml), packages/system/velero/values.yaml
// (kubevirt-velero-plugin), KubeVirt v1.9.0 pkg/storage/pod/annotations
// (the launcher pod's Velero pre and post backup hooks run virt-freezer) and
// cmd/virt-freezer («No guest agent, exiting»: without qemu-guest-agent
// nothing is frozen), internal/backupcontroller/velerostrategy_controller.go
// (prepareForRestore: suspend the HelmReleases, runStrategy Halted, rename
// the disk PVCs to <name>-orig-<hash> with keepOriginalPVC defaulting to
// true, keepOriginalIpAndMac defaulting to true, which the code means for an
// in-place restore to keep the OVN address, not run live); a copy into a child
// tenant got a new IP and MAC whatever keepOriginalIpAndMac said, on a live
// Cozystack 1.8.0 stand with the default and with false
// (goldens/1.8.0/live-2026-12-17/claim3-velero-copy-ip-mac.txt); options.targetNamespace must
// exist and lie in the tenant's subtree; a different name in the same
// namespace fails with «restoring to the same namespace with a different
// application name is not supported»), examples/backups/vmi (scenario-user-
// backup.md, scenario-user-restore.md: the -orig PVCs stay until an operator
// deletes them), cozystack-basics clusterroles.yaml (tenant roles only get
// PVCs, none deletes them) and golden 09-access-levels.txt (admin creates
// backupjobs and restorejobs).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, figure, mcq, options, quiz, src, summary, text } from './shared';

export const VM_BACKUP_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m7-vm-freeze',
    bi(
      'Команда заказала BackupJob для работающей машины `billing`. В гостевой системе не установлен qemu-guest-agent. В каком состоянии окажутся файлы на дисках в резервной копии?',
      'The team ordered a BackupJob for the running machine `billing`. The guest has no qemu-guest-agent installed. In what state are the files on the disks in the backup?',
    ),
    options(
      [bi('Как после внезапного отключения питания: машина продолжала писать на диски, пока Velero снимал их снимки', 'As after a sudden power cut: the machine kept writing to its disks while Velero took their snapshots'), bi('Перед снимком KubeVirt вызывает `virt-freezer`, но без агента в гостевой системе ему некого попросить остановить запись, и он выходит, ничего не сделав. Базы данных внутри машины восстановятся из такой резервной копии по своему журналу, если файлы базы и журнал лежат на одном диске, а файлы, которые программа писала в момент снимка, могут оказаться недописанными.', 'Before the snapshot KubeVirt calls `virt-freezer`, but with no agent in the guest it has nobody to ask to stop writing, and it exits having done nothing. Databases inside the machine recover from such a backup through their own log if the database files and the log sit on one disk, while files the program was writing at that moment may be incomplete.')],
      [bi('Резервная копия машины заморозит файловые системы на время снимка средствами KubeVirt', 'A machine backup freezes the file systems for the snapshot with KubeVirt’s own tools'), bi('Заморозить файловые системы может только агент внутри гостевой системы. Без qemu-guest-agent заморозки нет.', 'Only an agent inside the guest can freeze its file systems. Without qemu-guest-agent there is no freeze.')],
      [bi('Платформа остановит машину на время резервного копирования, а потом запустит снова', 'The platform stops the machine for the backup and starts it again afterwards'), bi('BackupJob машину не останавливает, и резервная копия снимается с работающей машины. Машину останавливает восстановление на место, а не копия.', 'A BackupJob does not stop the machine: the backup is taken from the running machine. An in-place restore stops the machine, a backup does not.')],
    ),
    ['cozy.velero', 'cozy.backup-job'],
  ),
  mcq(
    'cozy.q.c1-m7-vm-inplace',
    bi(
      'Обновление программы испортило файлы на диске машины `billing`, и администратор тенанта заказал RestoreJob из ночной резервной копии без `options.targetNamespace`. Что произойдёт с машиной?',
      'An update of the program corrupted files on the disk of the `billing` machine, and the tenant administrator ordered a RestoreJob from last night’s backup without `options.targetNamespace`. What happens to the machine?',
    ),
    options(
      [bi('Машина остановится, её текущие диски отложат с `-orig-` в имени, а диски из резервной копии займут их место', 'The machine stops, its current disks are set aside with `-orig-` in the name, and disks from the backup take their place'), bi('Так выглядит восстановление на место. Отложенные тома — страховка на случай, если резервная копия окажется хуже испорченного диска; сами они не удаляются, и убирать их потом придётся администратору платформы.', 'That is how an in-place restore goes. The set-aside volumes are a safety net in case the backup turns out worse than the corrupted disk; nothing removes them, and the platform administrator has to clear them later.')],
      [bi('Контроллер восстановит диски поверх текущих, не останавливая машину, а гостевая система увидит прежние файлы', 'The controller restores the disks over the current ones without stopping the machine, and the guest sees the old files'), bi('Диск нельзя подменить, пока работающая машина его использует, поэтому контроллер сначала ставит машине `runStrategy: Halted` и ждёт, пока она остановится.', 'A disk cannot be swapped while the running machine holds it open, so the controller first sets `runStrategy: Halted` on the machine and waits until it stops.')],
      [bi('Рядом с `billing` появится вторая машина из резервной копии с новым именем, а `billing` продолжит работать', 'A second machine from the backup appears next to `billing` under a new name, and `billing` keeps running'), bi('Так работает восстановление в другое пространство имён с `options.targetNamespace`. Без него резервная копия возвращается в саму машину `billing`.', 'That is a restore into another namespace with `options.targetNamespace`. Without it the backup goes back into the `billing` machine itself.')],
    ),
    ['cozy.restore-job', 'cozy.velero'],
  ),
  {
    id: 'cozy.q.c1-m7-vm-copy',
    kind: 'bugfind',
    prompt: bi(
      'Команда хочет проверить ночную резервную копию машины `billing`, не останавливая саму машину. Этот RestoreJob завершился фазой `Failed`. Найдите строку с ошибкой.',
      'The team wants to check last night’s backup of the `billing` machine without stopping the machine itself. This RestoreJob ended in the `Failed` phase. Find the line with the mistake.',
    ),
    lang: 'yaml',
    code: `apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: billing-check
  namespace: tenant-academy
spec:
  backupRef:
    name: billing-nightly-29957940
  targetApplicationRef:
    apiGroup: apps.cozystack.io
    kind: VMInstance
    name: billing-check`,
    // Line 9 counts too: the fix drops the whole targetApplicationRef block for options.targetNamespace (personas 24.12.2026).
    bug: [12, 9],
    why: {
      9: bi('Ошибка стоит в этом блоке, потому что заказ восстанавливает машину под другим именем в то же пространство имён. Velero возвращает тома под их прежними именами, и они столкнулись бы с дисками работающей `billing`, поэтому контроллер отказывает с сообщением «restoring to the same namespace with a different application name is not supported». Исправление — убрать блок `targetApplicationRef` и восстановить копию в пространство имён дочернего тенанта через `options.targetNamespace`.', 'The mistake sits in this block, because the order restores the machine under another name into the same namespace. Velero brings the volumes back under their old names, and they would collide with the disks of the running `billing`, so the controller rejects with the message "restoring to the same namespace with a different application name is not supported". The fix is to drop the `targetApplicationRef` block and restore the copy into a child tenant’s namespace through `options.targetNamespace`.'),
      12: bi('Восстановить машину под другим именем в то же пространство имён нельзя: Velero возвращает тома под их прежними именами, и они столкнутся с дисками работающей `billing`. Контроллер отказывает с сообщением «restoring to the same namespace with a different application name is not supported». Проверочную резервную копию восстанавливают в пространство имён дочернего тенанта через `options.targetNamespace`.', 'A machine cannot be restored under another name into the same namespace: Velero brings the volumes back under their old names, and they would collide with the disks of the running `billing`. The controller rejects with the message "restoring to the same namespace with a different application name is not supported". A test copy is restored into a child tenant’s namespace through `options.targetNamespace`.'),
      8: bi('Ссылка на объект Backup верная, потому что восстановление всегда начинается с готовой резервной копии.', 'The reference to the Backup object is right: a restore always starts from a finished backup.'),
      11: bi('Вид приложения верный, резервная копия сделана с VMInstance.', 'The application kind is right: the backup was taken of a VMInstance.'),
      5: bi('RestoreJob создают в пространстве имён тенанта, где лежит резервная копия, и `tenant-academy` здесь верно.', 'A RestoreJob is created in the namespace of the tenant that holds the backup, and `tenant-academy` is right here.'),
    },
    concepts: ['cozy.restore-job'],
  },
  mcq(
    'cozy.q.c1-m7-vm-order',
    bi(
      'Команде нужна ночная резервная копия машины `billing`, а заказывать её может только администратор тенанта. Что он создаёт в пространстве имён `tenant-academy`?',
      'The team needs a nightly backup of the `billing` machine, and only the tenant administrator can order it. What does the administrator create in the `tenant-academy` namespace?',
    ),
    options(
      [bi('Plan со ссылкой на VMInstance `billing` и классом `cozy-default`', 'A Plan that refers to the `billing` VMInstance and the `cozy-default` class'), bi('Резервную копию машины заказывают теми же объектами, что и копию базы, а стратегию Velero для VMInstance выбирает класс.', 'A machine is backed up with the same objects as a database, and the class picks the Velero strategy for a VMInstance.')],
      [bi('VirtualMachineSnapshot системы KubeVirt для машины `billing` с расписанием', 'A KubeVirt VirtualMachineSnapshot of the `billing` machine with a schedule'), bi('Ролям тенанта объекты снимков KubeVirt не доступны, а снимок без переноса в бакет пропал бы вместе с хранилищем.', 'Tenant roles have no access to KubeVirt snapshot objects, and a snapshot not moved into the bucket would be lost together with the storage.')],
      [bi('Объект Backup системы Velero в пространстве имён `cozy-velero`', 'A Velero Backup object in the `cozy-velero` namespace'), bi('Объекты Velero создаёт сама стратегия в системном пространстве имён, к которому у тенанта нет доступа.', 'The strategy itself creates Velero objects in a system namespace the tenant has no access to.')],
    ),
    ['cozy.backup-plan', 'cozy.velero'],
  ),
];

const JOB = `apiVersion: backups.cozystack.io/v1alpha1
kind: Plan
metadata:
  name: billing-nightly
  namespace: tenant-academy
spec:
  applicationRef:
    apiGroup: apps.cozystack.io
    kind: VMInstance
    name: billing
  backupClassName: cozy-default
  schedule:
    type: cron
    cron: "0 3 * * *"`;

const STRATEGY = `# strategy-velero-vminstance-default.yaml, Cozystack v1.8.0 (abridged)
includedResources:
  - helmreleases.helm.toolkit.fluxcd.io
  - virtualmachines.kubevirt.io
  - virtualmachineinstances.kubevirt.io
  - pods
  - datavolumes.cdi.kubevirt.io
  - persistentvolumeclaims
  - configmaps
  - secrets
  - controllerrevisions.apps
snapshotVolumes: true
snapshotMoveData: true
ttl: 720h0m0s`;

const COPY = `apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: billing-check
  namespace: tenant-academy
spec:
  backupRef:
    name: billing-nightly-29957940
  options:
    targetNamespace: tenant-academy-check`;

export const vmBackup: Lesson = {
  id: 'cozystack-app-teams.vm-backup',
  block: BLOCK,
  title: bi('Резервная копия и восстановление машины', 'Backing up and restoring a machine'),
  summary: bi(
    'Машину сохраняют теми же BackupJob и Plan, что и базу, только со ссылкой на VMInstance: класс `cozy-default` отдаёт её стратегии Velero, которая сохраняет объекты машины и переносит снимки её дисков в бакет на 30 дней. Восстановление на место останавливает машину, откладывает её текущие диски и возвращает данные из резервной копии. Проверочную копию машины восстанавливают в пространство имён дочернего тенанта, не трогая работающую машину, и копия получает новые адреса IP и MAC.',
    'A machine is backed up with the same BackupJob and Plan as a database, only with a reference to a VMInstance: the `cozy-default` class hands it to the Velero strategy, which saves the machine’s objects and moves snapshots of its disks into the bucket for 30 days. An in-place restore stops the machine, sets its current disks aside and brings the data back from the backup. A test copy of a machine is restored into a child tenant’s namespace without touching the running machine, and the copy gets new IP and MAC addresses.',
  ),
  introduces: [],
  uses: ['cozy.velero', 'cozy.backup-class', 'cozy.backup-job', 'cozy.backup-plan', 'cozy.restore-job', 'cozy.vminstance', 'cozy.vmdisk', 'cozy.tenant', 'cozy.bucket', 'cozy.access-level'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.backupVmExamples, S.backupStrategies, S.backupApi, S.velero, S.kubevirtVelero, S.srcVeleroRestore]),
  sections: [
    text(
      'hook',
      'Кроме базы `orders` у команды «Заказы» есть виртуальная машина `billing` со старой программой расчёта счетов: в модуле 8 вы соберёте её сами. Данные программы лежат на диске машины, и если обновление программы испортит файлы, их нужно вернуть так же, как строки базы. Урок объясняет, как заказать резервную копию машины, что в неё попадает и какими двумя способами машину восстанавливают. Тем, кто раньше сохранял машины в vSphere, урок заодно показывает, что здесь работает так же, а что иначе.',
      'Besides the `orders` database, the Orders team has a virtual machine `billing` with the old invoicing program: in module 8 you will build it yourself. The program’s data sits on the machine’s disk, and if a program update corrupts the files, they have to be brought back just like the database rows. This lesson explains how to order a backup of a machine, what goes into it and the two ways a machine is restored. For those who used to back up machines in vSphere, it also shows what works the same way here and what differs.',
      'hook',
    ),
    text(
      'order',
      'Отдельных объектов для машин нет: резервную копию заказывают тем же [[cozy.backup-job|BackupJob]] или [[cozy.backup-plan|Plan]], что и для базы, и меняют только ссылку на приложение. Класс `cozy-default` сопоставляет VMInstance стратегию `cozy-default-velero-vminstance`, и копию делает [[cozy.velero|Velero]]. Заказывать копии и восстановление, как и для базы, может уровень доступа `admin`. Этот Plan сохраняет машину `billing` каждую ночь в три часа. Каждый раз он создаёт BackupJob, имя которого складывается из имени плана и номера минуты, например `billing-nightly-29957940`, и готовая копия получает то же имя:',
      'There are no separate objects for machines: a backup is ordered with the same [[cozy.backup-job|BackupJob]] or [[cozy.backup-plan|Plan]] as for a database, and only the application reference changes. The `cozy-default` class maps VMInstance to the `cozy-default-velero-vminstance` strategy, and [[cozy.velero|Velero]] makes the backup. As with a database, the `admin` access level may order backups and restores. This Plan backs up the `billing` machine every night at three o’clock. Each time it creates a BackupJob named after the plan and a minute number, such as `billing-nightly-29957940`, and the finished backup gets the same name:',
    ),
    figure('plan-code', JOB),
    quiz('check-order', 'cozy.q.c1-m7-vm-order'),
    text(
      'what',
      'Стратегия перечисляет, что Velero берёт в резервную копию: объекты самой машины (HelmRelease приложения, VirtualMachine, VirtualMachineInstance и под), её диски (DataVolume и тома PVC), а также ConfigMap и Secret машины, в том числе описание первого запуска гостевой системы (cloud-init, о нём рассказывает модуль 8). Тома Velero не читает с работающей машины файл за файлом. Он снимает снимок каждого тома средствами хранилища и переносит данные снимка в бакет, поэтому копия лежит в объектном хранилище, а не рядом с дисками. Копия хранится 30 дней, и это тоже задаёт стратегия, а не команда. Машина во время копии продолжает работать:',
      'The strategy lists what Velero takes into the backup: the machine’s own objects (the application’s HelmRelease, the VirtualMachine, the VirtualMachineInstance and the pod), its disks (DataVolumes and PVC volumes), and the machine’s ConfigMaps and Secrets, among them the description of the guest’s first boot (cloud-init, covered in module 8). Velero does not read the volumes file by file from the running machine. It takes a snapshot of each volume through the storage and moves the snapshot’s data into the bucket, so the backup lives in object storage rather than next to the disks. The backup is kept for 30 days, which the strategy sets too, not the team. The machine keeps running during the backup:',
    ),
    figure('strategy', STRATEGY),
    text(
      'freeze',
      'Насколько согласованы файлы в резервной копии, зависит от гостевой системы. Перед снимком KubeVirt вызывает в поде машины программу `virt-freezer`, и если в гостевой системе работает qemu-guest-agent, агент на время снимка останавливает запись в файловые системы, а потом снова её разрешает. Без агента замораживать некому, и копия получается такой, как диск после внезапного отключения питания: базы данных внутри машины восстановятся по своему журналу, если их файлы и журнал лежат на одном диске, а файлы, которые программа писала в этот момент, могут оказаться недописанными. Поэтому в машину, которую нужно сохранять, ставят qemu-guest-agent.',
      'How consistent the files in the backup are depends on the guest. Before the snapshot KubeVirt runs the program `virt-freezer` in the machine’s pod, and if qemu-guest-agent runs in the guest, the agent stops writes to the file systems for the snapshot and then allows them again. Without the agent there is nobody to freeze anything, and the backup is like a disk after a sudden power cut: databases inside the machine recover through their own log if their files and log sit on one disk, while files the program was writing at that moment may be incomplete. That is why a machine that needs backing up gets qemu-guest-agent installed.',
    ),
    quiz('check-freeze', 'cozy.q.c1-m7-vm-freeze'),
    text(
      'vmware-snapshot',
      'В vSphere снимок машины — ещё не резервная копия: файл изменений лежит рядом с диском в том же хранилище и пропадёт вместе с ним. Резервную копию делает отдельная программа вроде Veeam, которая берёт временный снимок и переносит данные в свой репозиторий. Здесь всё устроено так же, только место программы резервного копирования занимает Velero, а место репозитория — бакет платформы.',
      'In vSphere a machine snapshot is not yet a backup: its delta file sits next to the disk on the same datastore and is lost together with it. A backup is made by a separate program such as Veeam, which takes a temporary snapshot and moves the data into its own repository. Here it works the same way, except that Velero takes the place of the backup program and the platform’s bucket takes the place of the repository.',
    ),
    text(
      'in-place',
      'Восстановить машину можно двумя способами. Первый — на место: [[cozy.restore-job|RestoreJob]] ссылается на объект Backup и не указывает другого пространства имён. Контроллер сначала приостанавливает выкладку машины и её дисков, ставит машине `runStrategy: Halted` и ждёт, пока она остановится. Потом он переименовывает текущие тома дисков в `<имя>-orig-<хеш>`, чтобы они остались страховкой, и Velero создаёт тома заново из копии. Для такого восстановления в коде контроллера предназначено поле `options.keepOriginalIpAndMac`, по умолчанию равное `true`: оно должно вернуть машине прежние адреса IP и MAC, чтобы соседям ничего не пришлось перенастраивать. Отложенные тома никто не удаляет сам, а у ролей тенанта нет права удалять тома, поэтому, когда команда убедилась, что восстановленная машина в порядке, их убирает администратор платформы. Для бывшего администратора VMware это похоже на восстановление машины целиком в исходное место в Veeam, только прежние диски не перезаписываются, а откладываются в сторону.',
      'A machine can be restored in two ways. The first is in place: the [[cozy.restore-job|RestoreJob]] refers to a Backup object and names no other namespace. The controller first suspends the rollout of the machine and its disks, sets `runStrategy: Halted` on the machine and waits until it stops. Then it renames the disks’ current volumes to `<name>-orig-<hash>` so they remain as a safety net, and Velero creates the volumes again from the backup. In the controller’s code the `options.keepOriginalIpAndMac` field, `true` by default, is intended for this kind of restore: it is there to give the machine back its old IP and MAC addresses, so that its neighbors need no changes. Nothing removes the set-aside volumes on its own, and the tenant roles have no permission to delete volumes, so once the team is sure the restored machine is fine, the platform administrator clears them. To a former VMware administrator this resembles a Veeam restore of an entire machine to its original location, except that the old disks are set aside rather than overwritten.',
    ),
    quiz('check-in-place', 'cozy.q.c1-m7-vm-inplace'),
    text(
      'copy',
      'Второй способ — восстановить машину рядом с исходной, когда работающую машину трогать нельзя, например для проверочного восстановления. Под другим именем в то же пространство имён машину восстановить не получится: Velero возвращает тома под их прежними именами, и контроллер отказывает в таком восстановлении. Копию восстанавливают в пространство имён дочернего тенанта, которое указывают в `options.targetNamespace`. Тенант должен уже существовать и быть дочерним для тенанта, где лежит копия, иначе контроллер откажет. Исходная машина при этом продолжает работать. Копия получает от сети новые адреса IP и MAC, поэтому исходной машине она не мешает. Поле `keepOriginalIpAndMac` на это не влияет: на Cozystack 1.8.0 копию восстанавливали и с этим полем по умолчанию, и со значением `false`, и оба раза у неё оказывались новые адреса. RestoreJob копии выглядит так:',
      'The second way is a copy alongside, when the running machine must not be touched, for example for a test restore. A machine cannot be restored under another name into the same namespace: Velero brings the volumes back under their old names, and the controller rejects such a restore. The copy is restored into a child tenant’s namespace, given in `options.targetNamespace`. That tenant must already exist and be a child of the tenant holding the backup, or the controller rejects. The source machine keeps running. The copy gets new IP and MAC addresses from the network, so it stays out of the source machine’s way. The `keepOriginalIpAndMac` field makes no difference here: on Cozystack 1.8.0 a copy was restored both with the field at its default and with `false`, and both times it came up with new addresses. The copy’s RestoreJob looks like this:',
    ),
    figure('copy-code', COPY),
    quiz('check-copy', 'cozy.q.c1-m7-vm-copy'),
    summary(
      'Резервную копию машины заказывают тем же BackupJob или Plan со ссылкой на VMInstance, и класс `cozy-default` отдаёт её стратегии Velero. Velero сохраняет объекты машины, её диски, ConfigMap и Secret, снимает снимки томов и переносит их данные в бакет на 30 дней, а машина во время копии работает. С qemu-guest-agent файловые системы на время снимка замораживаются, без него копия похожа на диск после отключения питания. Восстановление на место останавливает машину, откладывает её тома под именами `-orig-` и запускает её снова. Проверочную копию восстанавливают в пространство имён дочернего тенанта через `options.targetNamespace`, и она получает новые адреса IP и MAC.',
      'A machine is backed up with the same BackupJob or Plan referring to a VMInstance, and the `cozy-default` class hands it to the Velero strategy. Velero saves the machine’s objects, its disks, ConfigMaps and Secrets, snapshots the volumes and moves their data into the bucket for 30 days, while the machine keeps running. With qemu-guest-agent the file systems are frozen for the snapshot; without it the backup is like a disk after a power cut. An in-place restore stops the machine, sets its volumes aside under `-orig-` names and starts it again. A test copy is restored into a child tenant’s namespace through `options.targetNamespace`, and it gets new IP and MAC addresses.',
    ),
  ],
};
