// Module 6, lesson 5 «Восстановление в другой тенант». A machine's backup
// restored with options.targetNamespace into the child tenant's namespace:
// Succeeded within a minute, a new IP (10.244.7.125 against 10.244.7.104 of
// the original), the copy taking the child's quota (stand-c2-2026-12-24/03);
// the same into a sibling tenant refused «… is not within tenant …; a
// cross-tenant restore is not allowed» (03;
// internal/backupcontroller/velerostrategy_controller.go:653–668); a restore
// into the same namespace under another name refused for Velero
// (:670–677), renaming implemented only for VMInstance (:679–). The restored
// machine starts at once with the original's disk (03: Running 115 s after
// the restore); runStrategy Halted is a VMInstance value
// (packages/apps/vm-instance/values.yaml:55–63).
// The parent refused by the same check: namespaceInTenantSubtree (:205) wants
// the label tenant.cozystack.io/<RestoreJob namespace>, which a parent lacks.
// On Cozystack 1.8.0 c2rec was Vellum and acme was Nordline.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const OTHER_TENANT_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-other-sibling',
    bi('Администратор Nordline создаёт в своём пространстве имён RestoreJob машины `legacy` с `options.targetNamespace: tenant-vellum-orders`, пространством имён соседнего клиента. Что произойдёт?', 'Nordline’s administrator creates a RestoreJob for the machine `legacy` in his own namespace, with `options.targetNamespace: tenant-vellum-orders`, a neighboring customer’s namespace. What happens?'),
    options(
      [bi('Отказ с сообщением, что восстановление между тенантами запрещено', 'A refusal saying that a restore across tenants is not allowed'), bi('Стратегия Velero пускает копию только в пространства имён того же тенанта и его потомков, потому что сам Velero работает с правами всего кластера.', 'The Velero strategy lets a backup into namespaces of the same tenant and its descendants only, because Velero itself runs with cluster-wide permissions.')],
      [bi('Машина появится у соседа', 'The machine appears at the neighbor’s'), bi('Так и было бы без проверки, поэтому стратегия её делает.', 'That is what would happen without the check, which is why the strategy runs it.')],
      [bi('Отказ API-сервера, потому что у администратора нет прав в чужом тенанте', 'An API server refusal, because the administrator has no permissions in the other tenant'), bi('RestoreJob создаётся в его собственном пространстве имён, и API-сервер его принимает. Отказ присылает стратегия, и он виден в статусе RestoreJob.', 'The RestoreJob is created in his own namespace, and the API server accepts it. The refusal comes from the strategy and shows in the RestoreJob status.')],
    ),
    ['cozy.tenant-restore-boundary'],
  ),
  mcq(
    'cozy.q.c2-other-copy',
    bi('Машина `legacy` восстановлена из копии в `tenant-vellum-nordline-dev` рядом с работающим оригиналом. Что верно о восстановленной машине?', 'The machine `legacy` is restored from a backup into `tenant-vellum-nordline-dev` next to the running original. What is true about the restored machine?'),
    options(
      [bi('У неё новый адрес, и она занимает квоту `dev`', 'It has a new address and counts against the quota of `dev`'), bi('На платформе Cozystack 1.8.0 восстановленная машина получила другой IP, а квота дочернего тенанта показала её поды, процессор и память.', 'On Cozystack 1.8.0 the restored machine got a different IP, and the child tenant’s quota showed its pods, CPU and memory.')],
      [bi('Она получила адрес оригинала, а оригинал остановлен', 'It got the original’s address, and the original was stopped'), bi('Оригинал продолжил работать, а у восстановленной машины свой адрес.', 'The original kept running, and the restored machine has its own address.')],
      [bi('Она занимает квоту родительского тенанта', 'It counts against the parent tenant’s quota'), bi('Восстановленная машина находится в пространстве имён `dev` и считается в его квоте.', 'The restored machine is in the namespace of `dev` and counts against its quota.')],
    ),
    ['cozy.tenant-restore-boundary', 'cozy.velero'],
  ),
];

/** stand-c2-2026-12-24/03: the copy for dev, its address and the child's quota; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const DEV = `$ cat rv-dev.yaml
apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata: {name: legacy-to-dev, namespace: tenant-vellum-nordline}
spec:
  backupRef: {name: legacy-1}
  options: {targetNamespace: tenant-vellum-nordline-dev}


$ kubectl get restorejob -n tenant-vellum-nordline legacy-to-dev -o jsonpath='{.status.phase}  {.status.message}{"\\n"}'
Succeeded  

$ kubectl get vmi -n tenant-vellum-nordline -o wide
NAME                 AGE     PHASE     IP             NODENAME   READY   LIVE-MIGRATABLE   PAUSED
vm-instance-legacy   9m16s   Running   10.244.7.104   ws3        True    True              
                                                                                           
$ sleep 45; kubectl get vmi -n tenant-vellum-nordline-dev -o wide; kubectl get vmi -n tenant-vellum-nordline-dev vm-instance-legacy -o jsonpath='{.metadata.annotations.ovn\\.kubernetes\\.io/mac_address}{"\\n"}'; kubectl get vmi -n tenant-vellum-nordline vm-instance-legacy -o jsonpath='{.metadata.annotations.ovn\\.kubernetes\\.io/mac_address}{"\\n"}'
NAME                 AGE    PHASE     IP             NODENAME   READY   LIVE-MIGRATABLE   PAUSED
vm-instance-legacy   115s   Running   10.244.7.125   ws4        True    True              
                                                                                          
$ kubectl get resourcequota -n tenant-vellum-nordline-dev
NAME           REQUEST                                                                                                     LIMIT                                       AGE
tenant-quota   pods: 1/10, requests.cpu: 100m/200m, requests.memory: 780Mi/4294967296, requests.storage: 1073741824/20Gi   limits.cpu: 1/2, limits.memory: 780Mi/4Gi   21m`;

/** stand-c2-2026-12-24/03: the same backup into the sibling's namespace; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const SIB = `$ cat rv-sib.yaml
apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata: {name: legacy-to-sib, namespace: tenant-vellum-nordline}
spec:
  backupRef: {name: legacy-1}
  options: {targetNamespace: tenant-vellum-orders}


$ sleep 20; kubectl get restorejob -n tenant-vellum-nordline legacy-to-sib -o jsonpath='{.status.phase}  {.status.message}{"\\n"}'
Failed  target namespace "tenant-vellum-orders" is not within tenant "tenant-vellum-nordline"; a cross-tenant restore is not allowed`;

export const restoreOtherTenant: Lesson = {
  id: `${BLOCK}.restore-other-tenant`,
  block: BLOCK,
  title: bi('Восстановление копии машины в другой тенант', 'Restoring a machine’s backup into another tenant'),
  summary: bi(
    'Копию машины восстанавливают в пространство имён дочернего тенанта полем `options.targetNamespace`, и она работает рядом с оригиналом, с новым адресом и в квоте дочернего тенанта. В соседний тенант стратегия Velero копию не пускает, а под другим именем в то же пространство имён восстановить нельзя.',
    'A machine’s backup is restored into a child tenant’s namespace with the field `options.targetNamespace`, and it runs next to the original, with a new address and in the child tenant’s quota. The Velero strategy does not let a backup into a sibling tenant, and it cannot be restored into the same namespace under another name.',
  ),
  introduces: ['cozy.tenant-restore-boundary'],
  uses: ['cozy.restore-job', 'cozy.velero', 'cozy.vminstance', 'cozy.tenant'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.veleroStrategy, S.restoreJobTypes, S.backupDocs, OPS.vmInstanceValues]),
  sections: [
    text(
      'hook',
      'Администратор Nordline просит копию старой машины `legacy` в тенанте `dev`, чтобы проверить на ней обновление, не трогая работающую. Заодно он спрашивает, нельзя ли отдать такую же копию соседней команде «Заказы». Ответ на оба вопроса даёт [[cozy.tenant-restore-boundary|граница тенанта]], которую соблюдает стратегия Velero. В выводах ниже пространство имён Nordline называется `tenant-vellum-nordline`, его дочернего тенанта `dev` — `tenant-vellum-nordline-dev`, а команды «Заказы» — `tenant-vellum-orders`.',
      'Nordline’s administrator asks for a copy of the old machine `legacy` in the tenant `dev`, to test an upgrade on it without touching the running one. He also asks whether the same copy could be given to the neighboring Orders team. Both questions are answered by the [[cozy.tenant-restore-boundary|tenant boundary]] that the Velero strategy keeps. In the outputs below Nordline’s namespace is `tenant-vellum-nordline`, that of its child tenant `dev` is `tenant-vellum-nordline-dev`, and that of the Orders team is `tenant-vellum-orders`.',
      'hook',
    ),
    text(
      'dev',
      'Копию машины восстанавливают в другое пространство имён полем `options.targetNamespace` RestoreJob. На платформе Cozystack 1.8.0 копия `legacy` в `dev` была готова меньше чем через минуту и запустилась рядом с работающим оригиналом. У неё свой IP, а квота дочернего тенанта показала её под, процессор и память, поэтому место под копию должно быть в квоте `dev`:',
      'A machine’s backup is restored into another namespace with the RestoreJob field `options.targetNamespace`. On Cozystack 1.8.0 the copy of `legacy` in `dev` was ready in under a minute and started next to the running original. It has its own IP, and the child tenant’s quota showed its pod, CPU and memory, so the quota of `dev` must have room for the copy:',
    ),
    figure('dev-out', DEV),
    quiz('check-dev', 'cozy.q.c2-other-copy'),
    text(
      'twin',
      'Восстановленная машина становится двойником оригинала. У неё тот же диск, а значит, те же учётные записи, ключи SSH, пароли к внешним базам и задания по расписанию, и работать она начинает сразу после восстановления. Она может писать в те же очереди и базы и отправлять те же письма, что и оригинал. Поэтому клиенту заранее говорят, что машина в `dev` работает с теми же учётными данными. Если она не должна касаться внешних систем, её останавливают сразу после восстановления, задав восстановленному VMInstance `runStrategy: Halted`, и запускают снова только после того, как клиент поменял в ней то, что делает её двойником.',
      'The restored machine is a twin of the original. It has the same disk, and so the same accounts, SSH keys, passwords for external databases and scheduled jobs, and it starts working right after the restore. It can write into the same queues and databases and send the same emails as the original. So the customer is told in advance that the machine in `dev` runs with the same credentials. If it must not touch external systems, it is stopped right after the restore by setting `runStrategy: Halted` on the restored VMInstance, and started again only after the customer has changed in it whatever makes it a twin.',
    ),
    text(
      'sibling',
      'Сам Velero восстанавливает объекты с правами всего кластера, поэтому стратегия проверяет, что целевое пространство имён принадлежит тому же тенанту или его потомку. Соседний тенант этой проверки не проходит, как и родительский или системный, и RestoreJob завершается отказом, хотя API-сервер его принял:',
      'Velero itself restores objects with cluster-wide permissions, so the strategy checks that the target namespace belongs to the same tenant or to a descendant of it. A sibling tenant fails this check, as does a parent or a system namespace, and the RestoreJob fails, although the API server accepted it:',
    ),
    figure('sibling-out', SIB),
    quiz('check-sibling', 'cozy.q.c2-other-sibling'),
    text(
      'offboarding',
      'Та же граница действует, когда клиента отключают. Тенант платформенной команды для клиента родительский, поэтому копию машины клиента стратегия туда не пустит, а дочерние тенанты клиента удаляются вместе с ним. Машину, которую нужно сохранить после отключения, до удаления тенанта выгружают с платформы файлом образа диска, как говорит урок об отключении клиента.',
      'The same boundary holds when a customer is offboarded. The platform team’s tenant is the customer’s parent, so the strategy does not let the customer’s machine backup in there, while the customer’s child tenants are deleted with it. A machine that has to be kept after the offboarding is taken off the platform as a disk image file before the tenant is deleted, as the lesson on offboarding a customer says.',
    ),
    text(
      'rename',
      'Есть ещё два ограничения Cozystack 1.8.0, которые видны по коду стратегии. Восстановить копию в то же пространство имён под другим именем нельзя: Velero записывает данные в тома с исходными именами, и стратегия отклоняет такой RestoreJob с советом использовать `options.targetNamespace`. Переименование при восстановлении в другое пространство имён реализовано только для VMInstance, а для остальных видов стратегия отказывает сразу, а не оставляет приложение с прежним именем.',
      'There are two more 1.8.0 limits that show in the strategy’s code. A backup cannot be restored into the same namespace under another name: Velero writes the data into volumes with the original names, and the strategy refuses such a RestoreJob with the advice to use `options.targetNamespace`. Renaming during a restore into another namespace is implemented only for VMInstance, and for other kinds the strategy refuses at once instead of leaving the application with its former name.',
    ),
    summary(
      'Копию машины восстанавливают в пространство имён дочернего тенанта полем `options.targetNamespace`, и она работает рядом с оригиналом, с новым адресом и в квоте дочернего тенанта. Стратегия Velero отказывает в восстановлении в соседний, родительский или системный тенант, потому что сам Velero работает с правами всего кластера. В то же пространство имён под другим именем копию не восстановить, а переименование работает только для VMInstance.',
      'A machine’s backup is restored into a child tenant’s namespace with the field `options.targetNamespace`, and it runs next to the original, with a new address and in the child tenant’s quota. The Velero strategy refuses a restore into a sibling, parent or system namespace, because Velero itself runs with cluster-wide permissions. A backup cannot be restored into the same namespace under another name, and renaming works only for VMInstance.',
    ),
  ],
};
