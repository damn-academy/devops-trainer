// Module 2, lesson 5 «Как отключить клиента». The order of offboarding: access
// closed and the load stopped, the last backups, a decision on the data that
// outlives the tenant, the deletion protection off, then the Tenant object
// deleted. Deleting a Tenant removes its whole subtree: children first, the
// apps, the volumes, the namespaces, the four Keycloak groups of each tenant
// and the Backup objects; the parent's pool grows back by the customer's quota
// (stand-c2-2026-12-24/12). The finalizer of a Backup cleans up what its
// strategy owns (internal/backupcontroller/backup_controller.go:118–203):
// Velero's backup with its data (DeleteBackupRequest, :211–252), the dumps of
// MariaDB, Redis, RabbitMQ and Kafka; for CNPG it deletes only the
// postgresql.cnpg.io Backup and leaves the Barman archive (:254–262), as for
// FoundationDB. The archive lives in s3://<system bucket>/<namespace>/<app>/
// (packages/system/backupstrategy-controller/templates/strategy-cnpg-default.yaml:18–20);
// golden 12 did not inspect the bucket (fixes-modsa: stand run). Keeping a machine: a
// RestoreJob copy must land in the RestoreJob's tenant subtree, so the platform
// team's (parent) tenant is refused (velerostrategy_controller.go:653–668,
// namespaceInTenantSubtree :205); the disk leaves as a VirtualMachineExport
// (feature gate VMExport, packages/system/kubevirt/templates/kubevirt-cr.yaml:50;
// KubeVirt v1.9.0 pkg/storage/export/export/vm-source.go:204: the VM must be
// stopped; virtctl vmexport download) and comes back as a VMDisk with source
// upload (packages/apps/vm-disk/values.yaml:21–25). A labelled app does not
// stop the tenant's deletion (stand-c2-2026-12-30/04, part 4). The deletion guardrail: the ValidatingAdmissionPolicy
// cozystack-no-delete-guardrail denies DELETE of any object labelled
// platform.cozystack.io/no-delete=true, also a customer's app; on the app's
// HelmRelease the label shows as apps.cozystack.io-platform.cozystack.io/no-delete
// (stand-c2-2026-12-24/10). Backups: BackupJob with backupClassName
// cozy-default (stand-c2-2026-12-24/03). Cleanups: transcripts/12,
// workshop-2026-12-23/16, workshop-labs-2026-12-24/05.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const OFFBOARD_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-off-order',
    kind: 'order',
    prompt: bi('Договор с клиентом закончился, и по договору копию его базы нужно хранить ещё год. Расставьте шаги отключения по порядку.', 'The contract with a customer has ended, and the contract says a copy of its database has to be kept for another year. Put the offboarding steps in order.'),
    steps: [
      { id: 'access', text: bi('Закрыть людям и программам клиента доступ и остановить его приложения', 'Revoke access for the customer’s people and programs and stop its applications') },
      { id: 'backup', text: bi('Сделать последние резервные копии и дождаться, пока они станут Succeeded', 'Take the last backups and wait until they are Succeeded') },
      { id: 'export', text: bi('Записать, где в бакете платформы лежит архив базы, который нужно хранить', 'Record where the database archive that must be kept lives in the platform bucket') },
      { id: 'label', text: bi('Снять метку `platform.cozystack.io/no-delete` с защищённых приложений', 'Remove the label `platform.cozystack.io/no-delete` from protected applications') },
      { id: 'delete', text: bi('Удалить объект Tenant клиента в пространстве имён родителя', 'Delete the customer’s Tenant object in the parent’s namespace') },
      { id: 'check', text: bi('Проверить, что не осталось пространств имён и томов клиента', 'Check that no namespaces and volumes of the customer are left') },
    ],
    explain: bi('Последние копии делают, когда клиент уже не меняет свои данные. Архив базы Postgres останется в бакете платформы и после удаления тенанта, поэтому его место записывают заранее, пока объект Backup ещё называет его. Метку снимают в последний момент, чтобы защита действовала, пока делаются копии.', 'The last backups are taken once the customer no longer changes its data. The archive of a Postgres database outlives the tenant in the platform bucket, and its place is recorded before the deletion, while the Backup object still names it. The label comes off at the last moment, so that the protection holds while the backups are taken.'),
    concepts: ['cozy.offboarding', 'cozy.no-delete-label'],
  },
  mcq(
    'cozy.q.c2-off-backups',
    bi('Через день после удаления тенанта клиент просит вернуть ему машину из копии, сделанной за день до отключения. Что ответит платформенная команда?', 'A day after the customer’s tenant was deleted, the customer asks for its machine back from a backup taken a day before the offboarding. What does the platform team answer?'),
    options(
      [bi('Копии нет: объекты Backup удалились вместе с пространством имён, а с ними и копия машины в Velero', 'No backup is left: the Backup objects were deleted with the namespace, and so was the machine’s Velero backup'), bi('На платформе Cozystack 1.8.0 копия `tenant-vellum-nordline.legacy-1-*` в `cozy-velero` пропадает через две минуты после удаления тенанта. Машину, которую нужно сохранить, до удаления выгружают с платформы образом диска: в тенант платформенной команды копию не восстановить.', 'On Cozystack 1.8.0 the backup `tenant-vellum-nordline.legacy-1-*` in `cozy-velero` is gone two minutes after the tenant was deleted. A machine that has to be kept is taken off the platform as a disk image before the deletion: its backup cannot be restored into a tenant of the platform team.')],
      [bi('Копия по-прежнему лежит в `cozy-velero`, и её можно восстановить в новый тенант клиента', 'The backup is still in `cozy-velero` and can be restored into a new tenant of the customer'), bi('Резервная копия Velero удаляется вместе с объектом Backup, которому она принадлежит.', 'A Velero backup is deleted together with the Backup object it belongs to.')],
      [bi('Копию можно восстановить из корзины Kubernetes за 30\u00a0дней', 'The backup can be restored from a Kubernetes recycle bin within 30 days'), bi('Корзины у Kubernetes нет, и удалённый объект восстановить нельзя.', 'Kubernetes has no recycle bin: a deleted object is gone.')],
    ),
    ['cozy.offboarding', 'cozy.velero'],
  ),
  mcq(
    'cozy.q.c2-off-label',
    bi('На базе клиента стоит метка `platform.cozystack.io/no-delete=true`. Платформенная команда удаляет объект Postgres. Что произойдёт?', 'The customer’s database carries the label `platform.cozystack.io/no-delete=true`. The platform team deletes the Postgres object. What happens?'),
    options(
      [bi('Политика `cozystack-no-delete-guardrail` откажет и подскажет команду, которая снимает метку', 'The policy `cozystack-no-delete-guardrail` refuses and suggests the command that removes the label'), bi('Политика допуска отклоняет любое удаление объекта с этой меткой, и сообщение называет команду `kubectl label … platform.cozystack.io/no-delete-`.', 'The admission policy rejects any deletion of an object with this label, and the message names the command `kubectl label … platform.cozystack.io/no-delete-`.')],
      [bi('База удалится, потому что эта метка защищает только объекты платформы, а не приложения клиентов', 'The database is deleted, because this label protects only platform objects, not customer applications'), bi('Политика смотрит на метку любого объекта, в том числе приложения клиента.', 'The policy looks at the label of any object, a customer’s application included.')],
      [bi('База удалится, а её HelmRelease останется', 'The database is deleted, and its HelmRelease stays'), bi('До удаления дело не доходит, потому что запрос отклоняет политика.', 'Things do not get as far as a deletion: the policy rejects the request.')],
    ),
    ['cozy.no-delete-label'],
  ),
];

/** stand-c2-2026-12-24/10, cut. */
const GUARD = `$ kubectl delete vmdisk -n tenant-root blank --wait=false
The vmdisks "blank" is invalid: : ValidatingAdmissionPolicy 'cozystack-no-delete-guardrail' with binding 'cozystack-no-delete-guardrail' denied request: Deletion blocked: object carries platform.cozystack.io/no-delete=true. To bypass, first remove the label: kubectl label <kind> <name> --namespace <ns> platform.cozystack.io/no-delete- (omit --namespace for cluster-scoped resources)

$ kubectl label vmdisk -n tenant-root blank platform.cozystack.io/no-delete-
vmdisk.apps.cozystack.io/blank unlabeled

$ kubectl delete vmdisk -n tenant-root blank --wait=false
vmdisk.apps.cozystack.io "blank" deleted from tenant-root namespace`;

/** stand-c2-2026-12-24/12, two minutes after the delete; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const AFTER = `$ kubectl delete tenant -n tenant-vellum nordline --wait=false
tenant.apps.cozystack.io "nordline" deleted from tenant-vellum namespace

$ kubectl get ns | grep tenant-vellum-nordline || echo 'no tenant-vellum-nordline* namespaces'
no tenant-vellum-nordline* namespaces

$ kubectl get pv --no-headers | grep -c -E 'tenant-vellum-nordline(-dev)?/' || true
0

$ kubectl get backups.velero.io -n cozy-velero --no-headers | grep tenant-vellum-nordline || echo 'no velero backups of nordline left'
no velero backups of nordline left

$ kubectl get keycloakrealmgroups -A | grep tenant-vellum-nordline || echo 'no keycloak groups of nordline left'
no keycloak groups of nordline left`;

export const offboarding: Lesson = {
  id: `${BLOCK}.offboarding`,
  block: BLOCK,
  title: bi('Как отключить клиента и что удаляется вместе с тенантом', 'How to offboard a customer and what goes with the tenant'),
  summary: bi(
    'Клиента отключают в таком порядке: закрыть доступ и остановить приложения, сделать последние резервные копии, решить, что делать с данными, которые останутся после тенанта, снять метку `platform.cozystack.io/no-delete` и удалить объект Tenant. Вместе с тенантом удаляются его дочерние тенанты, приложения, тома, пространства имён, группы Keycloak и объекты Backup, а с ними копии машин в Velero. Архив баз Postgres остаётся в бакете платформы.',
    'A customer is offboarded in this order: revoke access and stop the applications, take the last backups, decide what to do with the data that outlives the tenant, remove the label `platform.cozystack.io/no-delete` and delete the Tenant object. Together with the tenant go its child tenants, applications, volumes, namespaces, Keycloak groups and the Backup objects, and with them the machines’ backups in Velero. The archive of Postgres databases stays in the platform bucket.',
  ),
  introduces: ['cozy.no-delete-label', 'cozy.offboarding'],
  uses: ['cozy.tenant', 'cozy.velero', 'cozy.backup-job', 'cozy.tenant-quota', 'k8s.namespace', 'k8s.pvc', 'k8s.label'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.noDelete, S.vap, S.keycloakGroups, S.velero]),
  sections: [
    text(
      'hook',
      'Пилот Nordline закончился, договор не продлили, и клиента нужно отключить. Ошибка здесь необратима: удалённый тенант не вернуть, а то, что клиент просил сохранить, могло уйти вместе с ним. Поэтому отключение делают по порядку, и каждый шаг проверяют, прежде чем переходить к следующему.',
      'Nordline’s pilot has ended, the contract was not renewed, and the customer has to be offboarded. A mistake here cannot be undone: a deleted tenant does not come back, and whatever the customer asked to keep might have gone with it. So offboarding is done in order, and each step is checked before moving to the next.',
      'hook',
    ),
    text(
      'what-goes',
      'Тенант удаляют как приложение, объектом Tenant в пространстве имён родителя, а не удалением пространства имён. Платформа сама удаляет всё поддерево: сначала дочерние тенанты, затем приложения и их тома, пространства имён, четыре группы Keycloak каждого тенанта и объекты Backup. Финализатор объекта Backup убирает то, чем владеет стратегия копии: копию машины в Velero вместе с её данными, дампы MariaDB, Redis, RabbitMQ и Kafka. Архив базы Postgres устроен иначе. Стратегия CloudNativePG удаляет только объект Backup оператора CloudNativePG, а базовые копии и журналы WAL остаются в системном бакете платформы (его заказывает заявка BucketClaim `bucket-cozy-backups`) под префиксом `<пространство имён>/<приложение>/`; так же остаётся и архив FoundationDB. Поэтому после удаления у платформы нет копий машин клиента, но есть архив его баз, на который не ссылается уже ни один объект. На платформе Cozystack 1.8.0 удаление занимает около двух минут, а пул родителя вырастает на квоту клиента:',
      'A tenant is deleted as an application, through the Tenant object in the parent’s namespace, not by deleting the namespace. The platform removes the whole subtree itself: the child tenants first, then the applications and their volumes, the namespaces, the four Keycloak groups of each tenant and the Backup objects. The finalizer of a Backup object cleans up what the backup’s strategy owns: the machine’s backup in Velero with its data, the dumps of MariaDB, Redis, RabbitMQ and Kafka. The archive of a Postgres database works differently. The CloudNativePG strategy deletes only the CloudNativePG operator’s Backup object, while the base backups and the WAL files stay in the platform’s system bucket (ordered by the BucketClaim `bucket-cozy-backups`) under the prefix `<namespace>/<application>/`, and so does the archive of FoundationDB. So after the deletion the platform has no backups of the customer’s machines, but it does have the archive of its databases, which no object refers to any more. On Cozystack 1.8.0 the deletion takes about two minutes, and the parent’s pool grows by the customer’s quota:',
    ),
    figure('after', AFTER),
    quiz('check-backups', 'cozy.q.c2-off-backups'),
    text(
      'guard',
      'Чтобы важное не удалили по ошибке, на любой объект ставят метку [[cozy.no-delete-label|platform.cozystack.io/no-delete=true]]. Политика допуска `cozystack-no-delete-guardrail` отклоняет удаление любого объекта с этой меткой, в том числе приложения клиента, а на свежей платформе метка уже стоит на пространствах имён `cozy-system` и `tenant-root`. Отдельного поля защиты у приложений в версии 1.8.0 нет. Метка на приложении внутри тенанта не останавливает удаление самого тенанта: на платформе Cozystack 1.8.0 тенант с защищённой базой удалился за полминуты вместе с этой базой и её томом. При отключении клиента метку снимают последней, сразу перед удалением:',
      'To keep important things from being deleted by mistake, any object can carry the label [[cozy.no-delete-label|platform.cozystack.io/no-delete=true]]. The admission policy `cozystack-no-delete-guardrail` rejects the deletion of any object with this label, a customer’s application included, and on a fresh platform the label already sits on the namespaces `cozy-system` and `tenant-root`. Applications have no separate protection field in version 1.8.0. The label on an application inside a tenant does not stop the deletion of the tenant itself: on Cozystack 1.8.0 a tenant with a protected database was deleted within half a minute, together with that database and its volume. When a customer is offboarded, the label comes off last, right before the deletion:',
    ),
    figure('guard-out', GUARD),
    text(
      'order',
      'Отсюда порядок [[cozy.offboarding|отключения клиента]]. Сначала клиенту закрывают доступ: его людей убирают из групп тенантов в Keycloak, а сервисные учётные записи, чьи kubeconfig лежат в его тенантах, удаляют. Затем останавливают его приложения и, если договор даёт клиенту срок забрать данные, выдерживают этот срок, потому что дальше шаги необратимы. После этого делают последние резервные копии объектами BackupJob и ждут, пока они станут Succeeded. Затем решают судьбу данных. Архив базы, который по договору нужно хранить, останется в бакете платформы, и его префикс записывают, пока объект Backup ещё его называет, чтобы в срок удалить архив через хранилище объектов. Машину, которую нужно сохранить, из копии в тенант платформенной команды не восстановить: стратегия Velero пускает копию только в тенант клиента и его потомков, как покажет модуль 6, а они удаляются вместе с клиентом. Поэтому остановленную машину до удаления выгружают с платформы файлом образа диска через объект VirtualMachineExport из KubeVirt, например командой `virtctl vmexport download`, а позже этот файл можно загрузить в VMDisk тенанта платформенной команды. В конце снимают метку защиты, потому что защита по договору закончилась, удаляют объект Tenant и проверяют, что не осталось пространств имён `tenant-<родитель>-<клиент>*` и их томов.',
      'Hence the order of [[cozy.offboarding|customer offboarding]]. First the customer’s access is revoked: its people are removed from the tenants’ groups in Keycloak, and the service accounts whose kubeconfigs live in its tenants are deleted. Then its applications are stopped and, if the contract gives the customer time to take its data, that time is waited out, because the steps after it cannot be undone. After that the last backups are taken with BackupJob objects, and you wait until they are Succeeded. Then the fate of the data is decided. A database archive the contract says to keep stays in the platform bucket, and its prefix is recorded while the Backup object still names it, so that the archive is deleted through the object store when the time comes. A machine that has to be kept cannot be restored from its backup into a tenant of the platform team: the Velero strategy lets a backup only into the customer’s tenant and its descendants, as module 6 shows, and they are deleted with the customer. So the stopped machine is taken off the platform before the deletion as a disk image file, through KubeVirt’s VirtualMachineExport object, for example with `virtctl vmexport download`, and later that file can be uploaded into a VMDisk of a platform team’s tenant. At the end the protection label comes off, because the protection under the contract has ended, the Tenant object is deleted, and you check that no namespaces `tenant-<parent>-<customer>*` and their volumes are left.',
    ),
    quiz('check-order', 'cozy.q.c2-off-order', 'cozy.q.c2-off-label'),
    summary(
      'Тенант удаляют объектом Tenant у родителя, и платформа удаляет всё поддерево: дочерние тенанты, приложения, тома, пространства имён, группы Keycloak и объекты Backup вместе с копиями машин в Velero, а архив баз Postgres остаётся в бакете платформы. Метка `platform.cozystack.io/no-delete=true` на любом объекте заставляет политику `cozystack-no-delete-guardrail` отклонять его удаление. Клиента отключают так: закрыть доступ и остановить приложения, сделать последние резервные копии, решить судьбу архива баз и машин, снять метку, удалить тенант и проверить, что томов и пространств имён не осталось.',
      'A tenant is deleted through the Tenant object at the parent, and the platform removes the whole subtree: child tenants, applications, volumes, namespaces, Keycloak groups and the Backup objects with the machines’ backups in Velero, while the archive of Postgres databases stays in the platform bucket. The label `platform.cozystack.io/no-delete=true` on any object makes the policy `cozystack-no-delete-guardrail` reject its deletion. A customer is offboarded like this: revoke access and stop the applications, take the last backups, decide the fate of the databases’ archive and of the machines, remove the label, delete the tenant and check that no volumes and namespaces are left.',
    ),
  ],
};
