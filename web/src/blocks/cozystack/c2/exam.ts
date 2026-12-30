// The exam of the course «Оператор платформы Cozystack»
// (cozystack-platform-operator.exam; C2-DESIGN «Итоговый урок и экзамен»):
// practical tasks judged on the facts of a fresh in-tab platform (Exam.inTab,
// widget cozystack.lab with the lab c2.exam in mode 'exam'), questions
// written for the exam and «explain» questions with key points. The frame
// follows the exam of C1 (c1/exam.ts).
//
// Weights of one variant (100), by the table of the design:
//   onboarding 24 — the task of pool onboard (20, critical) + q-tree and
//     q-access (2 each);
//   platform packages 12 — package (10, critical) + q-packages (2);
//   backups 15 — restore (13, critical) + q-backups (2);
//   catalog 13 — catalog (11) + q-catalog (2);
//   clusters and machines 15 — fleet (13) + q-fleet (2);
//   tickets 16 — two tasks of pool ticket (8 + 8);
//   health and capacity 5 — q-health (3) and q-capacity (2), questions only,
//     because modules 7 and 8 run in the simulator.
// The critical tasks with their questions give 51 points, the tasks alone 43.
// The practical tasks and what the exam platform prepares for each are in
// labs/exam-tasks.ts. Every pool of practical tasks has three variants that
// differ in the fault or the request, not only in names, and a retake after a
// day draws a variant no earlier attempt had while one is left
// (engine/quiz/exam.ts retakeSeed). The two tickets are beyond the course:
// each needs a field of an order that no lesson names (labs/tickets/beyond.ts).
// Health and capacity stay questions because modules 7 and 8 run in the
// simulator (C2-DESIGN «Итоговый урок и экзамен»).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, QuizItem } from '../../../core/types';
import { EXAM_PRACTICE } from './labs/exam-tasks';
import { EXAM_LAB_ID } from './labs/exam-lab';
import { BLOCK, mcq, options } from './shared';

// Alert lists of the q-health questions. Rule names, severities and «for» durations are those of
// packages/system/monitoring-agents/alerts in v1.8.0; the subjects are of the course's story.
/** Two firings of KubePersistentVolumeFillingUp on one volume (kubernetes-storage.yaml:10–55: warning below 15 % free with a four-day forecast, for 1h; critical below 3 %, for 1m) among background alerts (golden 11; kubernetes-resources.yaml:85–100 KubeQuotaFullyUsed is informational). */
const STORAGE_ALERTS = `вчера 21:10  warning        KubePersistentVolumeFillingUp  tenant-vellum-analytics/postgres-reports-1
вчера 18:02  informational  KubeQuotaFullyUsed             tenant-vellum-nordline
03:41        critical       KubePersistentVolumeFillingUp  tenant-vellum-analytics/postgres-reports-1
03:44        warning        HelmReleaseSuspended           tenant-vellum-nordline/kubernetes-front-cilium
всегда       major          Watchdog`;
const STORAGE_ALERTS_EN = `yesterday 21:10  warning        KubePersistentVolumeFillingUp  tenant-vellum-analytics/postgres-reports-1
yesterday 18:02  informational  KubeQuotaFullyUsed             tenant-vellum-nordline
03:41            critical       KubePersistentVolumeFillingUp  tenant-vellum-analytics/postgres-reports-1
03:44            warning        HelmReleaseSuspended           tenant-vellum-nordline/kubernetes-front-cilium
always           major          Watchdog`;
/** A node lost at about 02:50: TargetDown and etcdMembersDown wait 10m (general.rules.yaml:10, etcd.yaml:10), KubeNodeUnreachable and KubeNodeNotReady 15m (kubernetes-system-kubelet.yaml:10–35), so the alerts that name the node come last. */
const NODE_ALERTS = `03:00  critical       etcdMembersDown       tenant-vellum-nordline: etcd кластера front, 1 участник из 3
03:00  warning        TargetDown            kubelet: недоступно 33,33 % целей
03:01  warning        TargetDown            node-exporter: недоступно 33,33 % целей
03:05  warning        KubeNodeUnreachable   srv3
03:05  warning        KubeNodeNotReady      srv3
вчера  informational  KubeQuotaFullyUsed    tenant-vellum-analytics`;
const NODE_ALERTS_EN = `03:00      critical       etcdMembersDown       tenant-vellum-nordline: etcd of the cluster front, 1 member of 3
03:00      warning        TargetDown            kubelet: 33.33% of the targets down
03:01      warning        TargetDown            node-exporter: 33.33% of the targets down
03:05      warning        KubeNodeUnreachable   srv3
03:05      warning        KubeNodeNotReady      srv3
yesterday  informational  KubeQuotaFullyUsed    tenant-vellum-analytics`;
/** PodReplicasColocated (workload-placement.yaml:10–71: more than one running pod of one StatefulSet, ReplicaSet, CNPG Cluster, StrimziPodSet or EtcdCluster on one node, for 1h, warning). */
const COLOCATED_ALERTS = `вчера 14:20  warning  PodReplicasColocated  tenant-vellum-nordline  Cluster/postgres-shop  srv2
вчера 14:20  warning  PodReplicasColocated  tenant-vellum-nordline  EtcdCluster/etcd       srv2
вчера 09:00  warning  HelmReleaseSuspended  tenant-vellum-orders/bucket-media-system`;
const COLOCATED_ALERTS_EN = `yesterday 14:20  warning  PodReplicasColocated  tenant-vellum-nordline  Cluster/postgres-shop  srv2
yesterday 14:20  warning  PodReplicasColocated  tenant-vellum-nordline  EtcdCluster/etcd       srv2
yesterday 09:00  warning  HelmReleaseSuspended  tenant-vellum-orders/bucket-media-system`;

/**
 * Questions written for the exam: situations the lessons did not show, so a learner does not meet a
 * question already seen with its explanation (СЕР-3/3 of the review of 29.12.2026: every question was
 * checked against the module questions of the course). Three per pool, one drawn per variant. None of
 * them shows how to repair what the critical tasks break (ЗАД-6/1). Each claim cites v1.8.0 code or a
 * golden of goldens/1.8.0/stand-c2-2026-12-24.
 */
export const EXAM_QUIZ: QuizItem[] = [
  // ── q-tree ──
  // Golden 12, lines 65 and 94–106: deleting a tenant removes the four Keycloak groups of each tenant of the subtree.
  // Golden 09, lines 57–82 and 127–146: people are KeycloakRealmUser objects in cozy-keycloak, outside every tenant, and a
  // user leaves Keycloak only when that object is deleted. Lesson m2 «Как отключить клиента»: access is closed first.
  mcq(
    'cozy.q.c2-exam-offboard-users',
    bi('Nordline отключили: объект Tenant `nordline` удалён, и пространств имён и томов клиента не осталось. Через неделю служба безопасности спрашивает, что стало с учётными записями двух инженеров Nordline в Keycloak. Что ответит оператор платформы?', 'Nordline has been offboarded: the Tenant object `nordline` is deleted, and no namespaces or volumes of the customer are left. A week later the security team asks what became of the Keycloak accounts of two Nordline engineers. What does the platform operator answer?'),
    options(
      [bi('Учётные записи остались, но прав в тенантах у них нет', 'The accounts are still there, but they have no rights in any tenant'), bi('Тенант удалил свои группы Keycloak, а учётные записи описаны объектами KeycloakRealmUser в `cozy-keycloak`, вне поддерева клиента. Человек уходит из Keycloak, только когда удаляют его объект, поэтому доступ закрывают первым шагом отключения.', 'The tenant deleted its Keycloak groups, while the accounts are KeycloakRealmUser objects in `cozy-keycloak`, outside the customer’s subtree. A person leaves Keycloak only when that object is deleted, which is why access is closed as the first step of offboarding.')],
      [bi('Учётные записи удалились вместе с группами тенантов, потому что принадлежали им', 'The accounts were deleted with the tenants’ groups, because they belonged to them'), bi('Учётная запись ссылается на группы, но не принадлежит им и хранится в `cozy-keycloak`, а не в пространстве имён тенанта.', 'An account refers to groups but does not belong to them, and it lives in `cozy-keycloak`, not in a tenant’s namespace.')],
      [bi('Учётные записи остались и по-прежнему дают уровень `admin` в тенанте `vellum`, пока их не удалят', 'The accounts are still there and keep giving the `admin` level in the tenant `vellum` until they are deleted'), bi('Права давали группы тенантов Nordline, а их удалили вместе с тенантами. В `vellum` эти люди не состояли.', 'The rights came from the groups of Nordline’s tenants, and those were deleted with the tenants. These people were never in `vellum`.')],
      [bi('Платформа заблокировала учётные записи, и через 30\u00a0дней Keycloak удалит их сам', 'The platform locked the accounts, and Keycloak deletes them by itself after 30 days'), bi('Ни платформа, ни Keycloak сами учётные записи не блокируют и не удаляют.', 'Neither the platform nor Keycloak locks or deletes accounts by itself.')],
    ),
    ['cozy.offboarding', 'cozy.keycloak-realm-user'],
  ),
  // Golden 12, lines 38–78: the child dev went Terminating after about a minute, acme followed, both namespaces were gone about two minutes after the delete; volumes went 3 → 0 within a minute.
  mcq(
    'cozy.q.c2-exam-offboard-wait',
    bi('Договор с Nordline закончился, копии выгружены, и оператор платформы удалил объект Tenant `nordline` в `tenant-vellum`. Через 40\u00a0секунд он видит, что `tenant-vellum-nordline` всё ещё `Active`, `tenant-vellum-nordline-dev` перешло в `Terminating`, а из трёх томов клиента остался один. Что ему делать?', 'The contract with Nordline has ended, the backups have been exported, and the platform operator deleted the Tenant object `nordline` in `tenant-vellum`. After 40 seconds the platform operator sees that `tenant-vellum-nordline` is still `Active`, `tenant-vellum-nordline-dev` has gone `Terminating`, and one of the customer’s three volumes is left. What should the platform operator do?'),
    options(
      [bi('Подождать: поддерево удаляется снизу вверх, и через пару минут проверить, что пространств имён и томов не осталось', 'Wait: the subtree is deleted from the bottom up; in a couple of minutes check that no namespaces or volumes are left'), bi('На платформе Cozystack 1.8.0 дочерний тенант ушёл первым примерно через минуту, а оба пространства имён пропали через две минуты после удаления.', 'On Cozystack 1.8.0 the child tenant went first after about a minute, and both namespaces were gone two minutes after the deletion.')],
      [bi('Снять финализаторы с `tenant-vellum-nordline`, потому что родитель завис в `Active` и не удаляется', 'Remove the finalizers from `tenant-vellum-nordline`, because the parent hangs in `Active` and is not deleted'), bi('Ничего не зависло, потому что родитель ждёт, пока удалится дочерний тенант. Снятые финализаторы оставили бы объекты без уборки.', 'Nothing is stuck: the parent waits for the child tenant to go. Removing the finalizers would leave objects behind.')],
      [bi('Удалить объект Tenant `dev` отдельно, потому что удаление родителя не удаляет дочерние тенанты', 'Delete the Tenant object `dev` separately, because deleting the parent does not delete child tenants'), bi('Удаление тенанта само удаляет всё его поддерево, и `dev` уже удаляется.', 'Deleting a tenant deletes its whole subtree by itself, and `dev` is already being deleted.')],
      [bi('Создать тенант заново и удалить сначала его приложения', 'Create the tenant again and delete its applications first'), bi('Приложения уходят вместе с пространством имён, и из трёх томов уже остался один.', 'The applications go together with the namespace, and only one of the three volumes is left already.')],
    ),
    ['cozy.offboarding'],
  ),
  // Golden 12, line 106: the parent's pool grew back by the deleted tenant's quota; the remainder is the quota minus the children's quotas and what the parent's own pods use (golden 01; quota.go:120–194).
  mcq(
    'cozy.q.c2-exam-offboard-pool',
    bi('У тенанта `vellum` квота 24\u00a0процессора. Его дочерним тенантам выданы `nordline` 6 (из них 2 у его тенанта `dev`), `orders` 4 и `analytics` 8, а собственные поды `vellum` занимают 2. Nordline отключили, и оба его тенанта удалены. Сколько процессоров `vellum` теперь может выдать новому дочернему тенанту?', 'The tenant `vellum` has a quota of 24 CPUs. Its child tenants have `nordline` 6 (of which 2 are held by its tenant `dev`), `orders` 4 and `analytics` 8, and `vellum`’s own pods take 2. Nordline was offboarded, and both its tenants are deleted. How many CPUs can `vellum` now give a new child tenant?'),
    options(
      [bi('10', '10'), bi('В пул вернулись все 6\u00a0процессоров Nordline, вместе с выданными `dev`. Остаток: 24 − 4 − 8 − 2 = 10.', 'All 6 CPUs of Nordline came back to the pool, the ones given to `dev` included. The remainder: 24 − 4 − 8 − 2 = 10.')],
      [bi('8', '8'), bi('Квота `dev` была частью квоты Nordline и вернулась вместе с ней, отдельно её вычитать не нужно.', 'The quota of `dev` was a part of the quota of Nordline and came back with it; it is not subtracted separately.')],
      [bi('12', '12'), bi('Собственные поды `vellum` по-прежнему занимают его пул, и отказ называет их «in use by its pool».', '`vellum`’s own pods still take its pool, and the refusal names them “in use by its pool”.')],
      [bi('4, пока квоту Nordline не вернут вручную', '4, until Nordline’s quota is given back by hand'), bi('Возвращать ничего не нужно, потому что пул родителя считается от квот существующих дочерних тенантов.', 'Nothing has to be given back: the parent’s pool is computed from the quotas of the child tenants that exist.')],
    ),
    ['cozy.offboarding', 'cozy.quota-pool'],
  ),
  // ── q-access ──
  // cozystack-basics/templates/clusterroles.yaml: cozy:tenant:view:base reads credentials (who set a password and when, never the value) but not tenantsecrets; cozy:tenant:use:base adds tenantsecrets (lines 209–242); no level reads Secret (golden 02).
  mcq(
    'cozy.q.c2-exam-password-level',
    bi('Аналитику из команды «Аналитика», у которого уровень `view`, нужен пароль базы `reports`, чтобы подключить к ней отчёты. Заказывать и удалять приложения ему не нужно. Что ему выдать?', 'An analyst on the Analytics team with the `view` level needs the password of the database `reports` to connect reports to it. The analyst does not need to order or delete applications. What should the analyst get?'),
    options(
      [bi('Уровень `use`, с которого начинается чтение паролей приложений через tenantsecrets', 'The level `use`: reading application passwords through tenantsecrets starts with it'), bi('Уровень `view` только смотрит, а `use` добавляет то, чем пользуются, не заказывая: консоль машины и пароли приложений.', 'The level `view` only looks, and `use` adds what one uses without ordering: a machine’s console and application passwords.')],
      [bi('Ничего, потому что на уровне `view` пароль виден в объекте Credential', 'Nothing: with the `view` level the password is visible in the Credential object'), bi('Credential хранит, кто и когда задал пароль, но не сам пароль.', 'A Credential holds who set the password and when, but not the password itself.')],
      [bi('Уровень `admin`, чтобы он прочитал Secret базы', 'The level `admin`, so that the analyst reads the database’s Secret'), bi('Secret через API не читает ни один уровень тенанта, а `admin` дал бы ещё и право удалять базы.', 'No level of a tenant reads Secrets through the API, and `admin` would also give permission to delete databases.')],
      [bi('Уровень `super-admin`, потому что пароли выдаёт только он', 'The level `super-admin`, because only it gives out passwords'), bi('Задавать новые пароли может уже `admin`, а читать готовые может `use`. Уровень `super-admin` нужен для дочерних тенантов.', 'Issuing passwords starts at `admin`, and reading existing ones at `use`. The level `super-admin` is for child tenants.')],
    ),
    ['cozy.access-level', 'cozy.tenantsecrets'],
  ),
  // clusterroles.yaml: cozy:tenant:admin:base lists the application kinds it may create and delete and has no tenants; cozy:tenant:super-admin:base allows every verb on apps.cozystack.io. Golden 01: a customer's super-admin cannot read its own Tenant object in the parent namespace.
  mcq(
    'cozy.q.c2-exam-tenant-delete-level',
    bi('Nordline закрывает своё окружение `dev` и хочет сам удалить тенант `dev` вместе с его приложениями. Объект Tenant `dev` лежит в `tenant-vellum-nordline`. У кого из сотрудников клиента это получится?', 'Nordline closes its environment `dev` and wants to delete the tenant `dev` with its applications by itself. The Tenant object `dev` is in `tenant-vellum-nordline`. Which of the customer’s staff can do it?'),
    options(
      [bi('У того, кто состоит в группе `super-admin` тенанта `nordline`', 'Whoever is in the `super-admin` group of the tenant `nordline`'), bi('Объект Tenant `dev` лежит в пространстве имён Nordline, а тенанты создаёт и удаляет только уровень `super-admin`.', 'The Tenant object `dev` is in Nordline’s namespace, and only the level `super-admin` creates and deletes tenants.')],
      [bi('У того, кто состоит в группе `admin` тенанта `nordline`, потому что `admin` удаляет приложения', 'Whoever is in the `admin` group of the tenant `nordline`, because `admin` deletes applications'), bi('Уровень `admin` удаляет базы, машины и другие приложения из своего списка, а тенантов в этом списке нет.', 'The level `admin` deletes databases, machines and the other applications on its list, and tenants are not on it.')],
      [bi('У того, кто состоит в группе `super-admin` самого тенанта `dev`', 'Whoever is in the `super-admin` group of the tenant `dev` itself'), bi('Группы `dev` действуют в `tenant-vellum-nordline-dev` и ниже, а объект `dev` лежит уровнем выше, где у них прав нет.', 'The groups of `dev` apply in `tenant-vellum-nordline-dev` and below, while the object `dev` lies one level up, where they have no permissions.')],
      [bi('Ни у кого, потому что тенанты клиентов удаляет только платформенная команда', 'Nobody: only the platform team deletes customers’ tenants'), bi('Дочерние тенанты клиента — его собственные, и суперадминистратор клиента управляет ими сам.', 'A customer’s child tenants are its own, and the customer’s super-admin manages them.')],
    ),
    ['cozy.access-level', 'cozy.access-inheritance'],
  ),
  // Golden 10, lines 5–11 and 64–89: the policy cozystack-no-delete-guardrail matches only DELETE; removing the label from the app lets the delete through. clusterroles.yaml: cozy:tenant:admin:base may update and patch postgreses.
  mcq(
    'cozy.q.c2-exam-guard-owner',
    bi('Платформенная команда поставила метку `platform.cozystack.io/no-delete=true` на Postgres `shop` клиента Nordline. Может ли администратор Nordline с уровнем `admin` всё же удалить эту базу?', 'The platform team put the label `platform.cozystack.io/no-delete=true` on the Postgres `shop` of the customer Nordline. Can an administrator of Nordline with the `admin` level still delete this database?'),
    options(
      [bi('Может: сначала снимет метку, на что у него есть право, а потом удалит базу', 'Yes: the administrator first removes the label, which the level allows, and then deletes the database'), bi('Уровень `admin` может менять объект базы, а политика проверяет только удаление. Метка защищает от удаления по ошибке, а не от владельца.', 'The level `admin` may change the database object, and the policy checks only deletion. The label protects against accidental deletion, not against the owner.')],
      [bi('Не может, потому что снять метку вправе только платформенная команда', 'No: only the platform team may remove the label'), bi('Права на метку отдельно не выдаются: она часть объекта, а объект базы `admin` менять может.', 'There is no separate permission for the label: it is a part of the object, and `admin` may change the database object.')],
      [bi('Не может, потому что политика отклоняет и изменение метки', 'No: the policy also refuses a change of the label'), bi('Политика `cozystack-no-delete-guardrail` смотрит только на запросы DELETE.', 'The policy `cozystack-no-delete-guardrail` looks only at DELETE requests.')],
      [bi('Может, потому что метка действует только на пробное удаление `--dry-run=server`', 'Yes, because the label works only on a dry-run deletion `--dry-run=server`'), bi('На платформе Cozystack 1.8.0 настоящее удаление с меткой было отклонено так же, как пробное.', 'On Cozystack 1.8.0 a real deletion with the label was refused just like the trial one.')],
    ),
    ['cozy.no-delete-label', 'cozy.access-level'],
  ),
  // ── q-packages ──
  // internal/operator/package_reconciler.go:458–510 (createOrUpdateHelmRelease writes the whole spec from the package and keeps only spec.suspend of the existing object), 233–247 (it does so only while the package's dependencies are ready) and 1576–1580 (Owns HelmRelease: a change of a generated HelmRelease starts a reconcile of its package).
  mcq(
    'cozy.q.c2-exam-timeout-edit',
    bi('На работающей платформе, где все пакеты готовы, коллега увеличил у HelmRelease `cert-manager` поле `spec.timeout`, чтобы установка не обрывалась. Что будет с этой правкой?', 'On a running platform where every package is ready, a colleague raised the field `spec.timeout` of the HelmRelease `cert-manager` so that the installation is not cut short. What happens to this edit?'),
    options(
      [bi('Через несколько секунд поле вернётся к прежнему значению', 'In a few seconds the field goes back to its old value'), bi('Оператор Cozystack следит за HelmRelease, которые создал, и при любом их изменении сверяет пакет, записывая спецификацию из пакета заново.', 'The Cozystack operator watches the HelmReleases it created and reconciles the package whenever they change, writing the spec from the package again.')],
      [bi('Правка останется до следующего обновления Cozystack', 'The edit stays until the next upgrade of Cozystack'), bi('Ждать обновления не нужно, потому что изменение HelmRelease само запускает сверку пакета.', 'No upgrade is needed: a change of the HelmRelease starts a reconciliation of the package by itself.')],
      [bi('Правка останется навсегда, потому что оператор Cozystack только создаёт HelmRelease', 'The edit stays for good, because the Cozystack operator only creates HelmReleases'), bi('Оператор Cozystack не только создаёт HelmRelease, но и обновляет существующие по своему пакету.', 'The Cozystack operator not only creates HelmReleases but also updates the existing ones from its package.')],
      [bi('API-сервер отклонит правку, потому что HelmRelease платформы защищены меткой', 'The API server refuses the edit, because the platform’s HelmReleases are protected with a label'), bi('Метка `no-delete` защищает от удаления, а не от изменения, и на этом HelmRelease её нет.', 'The `no-delete` label protects from deletion, not from change, and this HelmRelease does not carry it.')],
    ),
    ['cozy.package-helmrelease'],
  ),
  // package_reconciler.go:498 (hr.Spec.Suspend = existing.Spec.Suspend); alerts/flux.yaml HelmReleaseSuspended; golden 11 (HelmReleaseSuspended in platform namespaces).
  mcq(
    'cozy.q.c2-exam-suspend-stays',
    bi('Ночью коллега приостановил HelmRelease `monitoring-agents` пакета платформы (`spec.suspend: true`) и забыл об этом. С тех пор оператор Cozystack сверял пакет уже несколько раз. Что утром покажет этот HelmRelease?', 'At night a colleague suspended the HelmRelease `monitoring-agents` of a platform package (`spec.suspend: true`) and forgot about it. Since then the Cozystack operator has reconciled the package several times. What does this HelmRelease show in the morning?'),
    options(
      [bi('Он всё ещё приостановлен, а в Alerta висит оповещение `HelmReleaseSuspended`', 'It is still suspended, and `HelmReleaseSuspended` is firing in Alerta'), bi('Оператор Cozystack переписывает спецификацию из пакета, но поле `suspend` переносит с существующего объекта. Снимать приостановку нужно вручную.', 'The Cozystack operator writes the spec from the package but carries the field `suspend` over from the existing object. The suspension has to be lifted by hand.')],
      [bi('Приостановка снята, потому что оператор Cozystack переписал спецификацию из пакета', 'The suspension is lifted, because the Cozystack operator wrote the spec from the package'), bi('Это единственное поле, которое оператор Cozystack не переписывает, чтобы приостановку можно было использовать.', 'This is the one field the Cozystack operator does not write over, so that a suspension can be used.')],
      [bi('HelmRelease удалён, и оператор Cozystack создал его заново', 'The HelmRelease was deleted, and the Cozystack operator created it again'), bi('Приостановленный HelmRelease никто не удаляет, и Flux лишь перестаёт его сверять.', 'Nobody deletes a suspended HelmRelease: Flux just stops reconciling it.')],
      [bi('Пакет `Ready=False`, и оператор Cozystack ждёт снятия приостановки', 'The package is `Ready=False`, and the Cozystack operator waits for the suspension to be lifted'), bi('Ready пакета говорит, что его HelmRelease созданы, и приостановка его не меняет.', 'A package’s Ready says that its HelmReleases are created, and a suspension does not change it.')],
    ),
    ['cozy.package-helmrelease', 'cozy.alert-background'],
  ),
  // package_reconciler.go:261 (a component with enabled: false is skipped) and 1523–1574 (cleanupOrphanedHelmReleases deletes the package's HelmReleases that are no longer desired); api/v1alpha1/package_types.go:65–82.
  mcq(
    'cozy.q.c2-exam-component-off',
    bi('На работающей платформе, где все пакеты готовы, оператор платформы в пакете с тремя компонентами записал одному из них `components.<имя>.enabled: false` в объекте Package. Что станет с HelmRelease этого компонента?', 'On a running platform where every package is ready, the platform operator set `components.<name>.enabled: false` for one of the three components of a package in its Package object. What happens to the HelmRelease of this component?'),
    options(
      [bi('Оператор Cozystack удалит его, а HelmRelease двух других компонентов останутся', 'The Cozystack operator deletes it, and the HelmReleases of the other two components stay'), bi('Оператор Cozystack удаляет HelmRelease своего пакета, которых больше нет в желаемом списке. Аннотация keep защищает объект Package, но не его HelmRelease.', 'The Cozystack operator deletes the HelmReleases of its package that are no longer in the desired list. The keep annotation protects the Package object, not its HelmReleases.')],
      [bi('Он останется благодаря аннотации `helm.sh/resource-policy: keep`', 'It stays thanks to the annotation `helm.sh/resource-policy: keep`'), bi('Эта аннотация стоит на объектах Package, которые создал чарт пакета платформы, а HelmRelease компонентов удаляет оператор Cozystack.', 'This annotation is on the Package objects the platform package’s chart created, while the Cozystack operator deletes the components’ HelmReleases.')],
      [bi('Он будет приостановлен, а его ресурсы продолжат работать', 'It is suspended, and its resources keep running'), bi('Выключенный компонент оператор Cozystack не приостанавливает, а удаляет его HelmRelease.', 'The Cozystack operator does not suspend a disabled component; it deletes its HelmRelease.')],
      [bi('Ничего не изменится, пока не поменяют вариант пакета', 'Nothing changes until the package’s variant is changed'), bi('Поле `components` читается при каждой сверке пакета, вариант для этого менять не нужно.', 'The field `components` is read at every reconcile of the package; the variant does not have to change.')],
    ),
    ['cozy.package', 'cozy.package-helmrelease'],
  ),
  // ── q-backups ──
  // backup-controller/templates/tenant-clusterroles.yaml: cozy:backups:view reads plans, backupjobs, restorejobs, backups and backupclasses; cozy:backups:admin creates and deletes only plans, backupjobs and restorejobs.
  mcq(
    'cozy.q.c2-exam-backup-delete',
    bi('Суперадминистратор Nordline хочет удалить старую копию `shop-1`, чтобы она не занимала место, и отправляет `kubectl delete backup shop-1`. Что ответит API-сервер?', 'Nordline’s super-admin wants to delete the old backup `shop-1` so that it takes no space, and sends `kubectl delete backup shop-1`. What does the API server answer?'),
    options(
      [bi('Откажет, ведь копии удаляет только платформенная команда', 'It refuses: only the platform team deletes backups'), bi('Ни один уровень тенанта не удаляет объекты Backup: уровни создают и удаляют планы, заказы копий и восстановлений, а сами копии только читают.', 'No level of a tenant deletes Backup objects: the levels create and delete plans, backup orders and restores, and only read the backups themselves.')],
      [bi('Удалит копию, потому что `super-admin` может всё в своём тенанте', 'It deletes the backup, because `super-admin` may do anything in its tenant'), bi('Уровень `super-admin` может всё с приложениями `apps.cozystack.io`, а копии лежат в другой группе API, `backups.cozystack.io`.', 'The level `super-admin` may do anything with the applications of `apps.cozystack.io`, while backups are in another API group, `backups.cozystack.io`.')],
      [bi('Удалит объект Backup, а сама копия останется в хранилище', 'It deletes the Backup object, and the backup itself stays in the storage'), bi('До удаления дело не доходит: API-сервер отказывает по правам.', 'The request never gets that far: the API server refuses for lack of permissions.')],
      [bi('Откажет, пока не удалён план, по которому снята копия', 'It refuses until the plan that took the backup is deleted'), bi('Копии не привязаны к плану, и даже без плана тенант не может удалить копию.', 'A plan does not hold backups: even without a plan the tenant cannot delete a backup.')],
    ),
    ['cozy.backup-job', 'cozy.access-level'],
  ),
  // plan_controller.go:85 (a BackupJob gets the Plan as its controller owner); velerostrategy_controller.go:593–594 («No OwnerReferences set on Backup. The Backup must survive BackupJob deletion»); cnpgstrategy_controller.go:1816–1840 (no owner either).
  mcq(
    'cozy.q.c2-exam-plan-deleted',
    bi('Nordline переходит на новое расписание и удалил старый план `shop-nightly`, по которому снято двенадцать копий базы `shop`. Что стало с ними?', 'Nordline moves to a new schedule and deleted the old plan `shop-nightly`, which took twelve backups of the database `shop`. What happened to them?'),
    options(
      [bi('Копии остались, ушли только заказы копий плана', 'The backups stayed; only the plan’s backup orders were deleted'), bi('BackupJob принадлежат плану и удаляются вместе с ним, а у объектов Backup владельца нет, чтобы копии пережили уборку заказов.', 'BackupJobs belong to the plan and are deleted with it, while Backup objects have no owner, so that backups survive the cleanup of the orders.')],
      [bi('Все двенадцать копий удалились вместе с планом', 'All twelve backups were deleted with the plan'), bi('Копии не связаны с планом владением, и сборщик мусора Kubernetes их не трогает.', 'The backups are not tied to the plan by ownership, and the Kubernetes garbage collector leaves them alone.')],
      [bi('Копии остались, но восстановить их можно только по новому плану', 'The backups stayed, but they can be restored only through the new plan'), bi('RestoreJob ссылается на копию, а не на план, и план для восстановления не нужен.', 'A RestoreJob refers to a backup, not to a plan, and no plan is needed for a restore.')],
      [bi('Осталась только последняя копия, а остальные удалились', 'Only the last backup stayed, and the others were deleted'), bi('Хранить только последнюю копию план не умеет: в Cozystack 1.8.0 у плана нет настройки хранения.', 'A plan cannot keep only the last backup: in Cozystack 1.8.0 a plan has no retention setting.')],
    ),
    ['cozy.backup-plan'],
  ),
  // Golden 03 summary: deleting the Postgres app deleted its volume, but its Backup objects stayed in the namespace. Golden 12: they go only with the namespace.
  mcq(
    'cozy.q.c2-exam-app-deleted-backups',
    bi('Сотрудник Nordline по ошибке удалил базу `shop` час назад. Клиент спрашивает, пропали ли вместе с ней и её копии. Что ему ответить?', 'A member of Nordline’s staff deleted the database `shop` by mistake an hour ago. The customer asks whether its backups are gone with it. What should the customer be told?'),
    options(
      [bi('Копии на месте и уходят только вместе с тенантом', 'The backups are in place and go only with the tenant'), bi('На платформе Cozystack 1.8.0 удаление базы удалило её том, а объекты Backup остались в пространстве имён тенанта. Они уходят только вместе с пространством имён.', 'On Cozystack 1.8.0 the deletion of the database deleted its volume, and the Backup objects stayed in the tenant’s namespace. They go only together with the namespace.')],
      [bi('Копии удалились вместе с базой, потому что принадлежат ей', 'The backups were deleted with the database, because they belong to it'), bi('Копия ссылается на приложение, но не принадлежит ему, поэтому удаление базы её не трогает.', 'A backup refers to the application but does not belong to it, so the deletion of the database leaves it alone.')],
      [bi('Копии остались вместе с томом базы', 'The backups stayed together with the database’s volume'), bi('Том ушёл вместе с базой. Остались только копии.', 'The volume went with the database. Only the backups stayed.')],
      [bi('Копии остались только в Velero, а объектов Backup больше нет', 'The backups stayed only in Velero, and the Backup objects are gone'), bi('Базы Postgres копирует CloudNativePG, а не Velero, и объекты Backup остаются в пространстве имён.', 'Postgres databases are backed up by CloudNativePG, not Velero, and the Backup objects stay in the namespace.')],
    ),
    ['cozy.backup-strategy', 'cozy.offboarding'],
  ),
  // ── q-catalog ──
  // Golden 10, lines 5–11 and 38–47: the binding selects platform.cozystack.io/no-delete=true; the app's label reaches its HelmRelease as apps.cozystack.io-platform.cozystack.io/no-delete=true, which the binding does not select. The app is the view of its HelmRelease (pkg/registry/apps/application/rest.go, convertHelmReleaseToApplication).
  mcq(
    'cozy.q.c2-exam-guard-hr',
    bi('На Postgres `shop` клиента стоит метка `platform.cozystack.io/no-delete=true`. Коллега из платформенной команды удаляет напрямую HelmRelease `postgres-shop` в пространстве имён клиента. Что произойдёт?', 'The customer’s Postgres `shop` carries the label `platform.cozystack.io/no-delete=true`. A colleague from the platform team deletes the HelmRelease `postgres-shop` in the customer’s namespace directly. What happens?'),
    options(
      [bi('Удаление пройдёт, и база удалится вместе с HelmRelease', 'The deletion goes through, and the database is deleted with the HelmRelease'), bi('На HelmRelease метка приложения стоит с приставкой `apps.cozystack.io-`, а политика выбирает объекты только по `platform.cozystack.io/no-delete=true`. Чтобы защитить и HelmRelease, метку ставят на него самого.', 'On the HelmRelease the application’s label carries the prefix `apps.cozystack.io-`, while the policy selects objects only by `platform.cozystack.io/no-delete=true`. To protect the HelmRelease too, the label is put on it directly.')],
      [bi('Политика отклонит удаление, потому что метка приложения есть и на его HelmRelease', 'The policy refuses the deletion, because the application’s label is on its HelmRelease too'), bi('На HelmRelease она стоит под другим ключом, с приставкой `apps.cozystack.io-`, и под выбор политики не попадает.', 'On the HelmRelease it is under another key, with the prefix `apps.cozystack.io-`, and the policy does not select it.')],
      [bi('HelmRelease удалится, а база продолжит работать и останется видна клиенту', 'The HelmRelease is deleted, and the database keeps running and stays visible to the customer'), bi('Объект приложения показывает его HelmRelease. Без HelmRelease Flux удаляет релиз, и объекта Postgres тоже нет.', 'An application is a view of its HelmRelease. Without the HelmRelease Flux removes the release, and the Postgres object is gone too.')],
      [bi('Удаление пройдёт только с `--dry-run=server`', 'The deletion goes through only with `--dry-run=server`'), bi('Пробное удаление ничего не удаляет, а настоящее политика здесь не остановит.', 'A trial deletion deletes nothing, and the policy does not stop the real one here.')],
    ),
    ['cozy.deletion-guardrail', 'cozy.no-delete-label'],
  ),
  // Golden 08, lines 148–167: a VMDisk with source.image got a DataVolume with source pvc vm-default-images-alpine-3.21 in cozy-public and was ready in about 40 s.
  mcq(
    'cozy.q.c2-exam-image-clone',
    bi('Клиент спрашивает, почему его диск из образа `alpine-3.21` коллекции платформы готов за 40\u00a0секунд, а диск, который он загрузил по ссылке с сайта дистрибутива, готовился десять минут. Что ответить?', 'The customer asks why its disk from the image `alpine-3.21` of the platform’s collection was ready in 40 seconds, while the disk it loaded from a link on the distribution’s site took ten minutes. What should the customer be told?'),
    options(
      [bi('Диск из коллекции клонирует уже загруженный том в `cozy-public`', 'A disk from the collection clones a volume already in `cozy-public`'), bi('На платформе Cozystack 1.8.0 DataVolume такого диска ссылался на том `vm-default-images-alpine-3.21` в `cozy-public`, а диск по ссылке скачивает образ заново.', 'On Cozystack 1.8.0 the DataVolume of such a disk pointed at the volume `vm-default-images-alpine-3.21` in `cozy-public`, while a disk from a link downloads the image again.')],
      [bi('Образы коллекции хранятся на каждом узле и копируются с локального диска', 'Collection images are kept on every node and copied from the local disk'), bi('Коллекция — это тома в `cozy-public`, а не файлы на узлах.', 'The collection is volumes in `cozy-public`, not files on the nodes.')],
      [bi('Диск из образа создаётся пустым и заполняется при первом запуске машины', 'A disk from an image is created empty and filled at the machine’s first start'), bi('Диск становится готовым, когда клон тома закончен, и машина получает уже заполненный диск.', 'The disk becomes ready when the volume clone is done, and the machine gets a filled disk.')],
      [bi('Платформа ограничивает скорость загрузки по ссылке для дисков клиентов', 'The platform limits the download speed from links for customers’ disks'), bi('Такого ограничения нет, разница в том, что диску из коллекции нечего скачивать.', 'There is no such limit; the difference is that a disk from the collection has nothing to download.')],
    ),
    ['cozy.vm-image-collection'],
  ),
  // packages/system/kubevirt-instancetypes/templates/instancetypes.yaml: cx1.* set dedicatedCPUPlacement: true, isolateEmulatorThread and hugepages; o1.medium sets memory overcommitPercent: 50; u1.* set neither.
  mcq(
    'cozy.q.c2-exam-type-cx1',
    bi('База клиента на машине `u1.xlarge` замедляется, когда соседние машины на узле нагружают процессор. Клиент готов платить за машину, которой соседи не мешают. Какую серию типов экземпляров ему предложить?', 'The customer’s database on a `u1.xlarge` machine slows down when neighboring machines on the node load the CPU. The customer is ready to pay for a machine that neighbors do not disturb. Which series of instance types should be offered?'),
    options(
      [bi('`cx1`, проверив, что узлы дают выделенные ядра и hugepages', '`cx1`, after checking that the nodes provide dedicated cores and hugepages'), bi('Типы `cx1` закрепляют за машиной ядра процессора и берут память в hugepages, поэтому соседи на них не влияют.', 'The `cx1` types pin CPU cores to the machine and take memory in hugepages, so neighbors do not affect them.')],
      [bi('`o1`, потому что эта серия рассчитана на нагрузку', '`o1`, because this series is meant for load'), bi('Серия `o1` перепродаёт память на 50\u00a0%, то есть делит узел с соседями ещё сильнее.', 'The `o1` series overcommits memory by 50%, so it shares the node with neighbors even more.')],
      [bi('`u1.2xlarge`, чтобы у базы было вдвое больше процессоров', '`u1.2xlarge`, so that the database has twice as many CPUs'), bi('Больше процессоров у `u1` не делает их выделенными: соседи по-прежнему делят те же ядра.', 'More CPUs in `u1` do not make them dedicated: neighbors still share the same cores.')],
      [bi('Свой тип экземпляра с тем же размером, что у `u1.xlarge`', 'An instance type of its own with the size of `u1.xlarge`'), bi('Размер тот же, а выделенных ядер у такого типа нет, пока их не задали так же, как у `cx1`.', 'The size is the same, and such a type has no dedicated cores unless they are set as in `cx1`.')],
    ),
    ['cozy.cluster-instancetype', 'cozy.instance-type'],
  ),
  // ── q-fleet ──
  // packages/apps/kubernetes-nodes/values.yaml:95 («With 0, a rollout needs room for one extra VM: a pool short of quota or capacity for it stalls, with the new Machine Pending») and templates/nodegroup.yaml:1122–1142 (maxSurge 1, maxUnavailable 0 without gpus). The pod size of u1.xlarge is that of m8 (c2-m8-inst-match).
  mcq(
    'cozy.q.c2-exam-rollout-quota',
    bi('У Nordline квота памяти 48\u00a0ГиБ, из них занято 44: две машины `u1.xlarge` группы `front-workers` резервируют чуть больше 16\u00a0ГиБ каждая, остальное — база. У группы нет GPU, и поле `maxUnavailable` не задано. Оператор платформы переводит её на `v1.35`. Что произойдёт?', 'Nordline has a memory quota of 48 GiB, of which 44 are used: the two `u1.xlarge` machines of the group `front-workers` reserve slightly more than 16 GiB each, the rest is a database. The node group has no GPUs and no `maxUnavailable`. The platform operator moves it to `v1.35`. What happens?'),
    options(
      [bi('Обновление остановится, и новая машина будет ждать в Pending места в квоте', 'The rollout stalls: the new machine waits in Pending for room in the quota'), bi('Замена создаётся до того, как уходит старая машина, а в квоте свободно 4\u00a0ГиБ. Обновление пойдёт, когда в квоте найдётся ещё около 16\u00a0ГиБ или группе зададут `maxUnavailable: 1`.', 'The replacement is created before the old machine goes, and 4 GiB of the quota are free. The rollout goes on once about 16 more GiB are found in the quota or the node group gets `maxUnavailable: 1`.')],
      [bi('Сначала удалится старая машина, освободит 16\u00a0ГиБ квоты, и на её место встанет новая', 'The old machine is deleted first, frees 16 GiB of the quota, and the new one takes its place'), bi('Так идёт группа с GPU или с `maxUnavailable: 1`. У этой группы старый узел уходит, только когда новый готов.', 'This is how a node group with GPUs or with `maxUnavailable: 1` goes. In this group the old node leaves only once the new one is ready.')],
      [bi('Платформа на время обновления разрешит превысить квоту на одну машину, а потом вернёт лимит', 'The platform lets the quota be exceeded by one machine for the rollout and then restores the limit'), bi('Квоту тенанта API-сервер проверяет для каждого пода, и исключений для обновлений нет.', 'The API server checks the tenant quota for every pod, and there are no exceptions for rollouts.')],
      [bi('Обновление пройдёт, потому что квота считает только процессоры', 'The rollout goes through, because the quota counts only CPUs'), bi('Квота тенанта считает и память, и под новой машины просит те же 16\u00a0ГиБ.', 'The tenant quota counts memory too, and the new machine’s pod asks for the same 16 GiB.')],
    ),
    ['cozy.surge-rollout', 'cozy.kubernetes-nodes'],
  ),
  // Golden 04: the control plane on Kamaji answered v1.35.6 at +31 s while the workers stayed v1.34.9 until the pool's version was raised; raising the pool first is refused («pool version ... is ahead of parent cluster»).
  mcq(
    'cozy.q.c2-exam-cp-first',
    bi('Оператор платформы перевёл кластер `front` на `v1.35`. Через минуту API-сервер кластера отвечает `v1.35.6`, а `kubectl get nodes` в кластере клиента показывает оба узла на `v1.34.9`. Что это значит?', 'The platform operator moved the cluster `front` to `v1.35`. A minute later the cluster’s API server answers `v1.35.6`, while `kubectl get nodes` in the customer’s cluster shows both nodes on `v1.34.9`. What does this mean?'),
    options(
      [bi('Так и должно быть: узлы останутся на `v1.34`, пока не сменят версию их группы', 'This is as it should be: the nodes stay on `v1.34` until their node group’s version is raised'), bi('На платформе Cozystack 1.8.0 control plane обновился примерно за 30\u00a0секунд, а рабочие узлы сменились только после того, как сменили версию группы.', 'On Cozystack 1.8.0 the control plane was upgraded in about 30 seconds, and the workers changed only after the node group’s version was raised.')],
      [bi('Обновление сорвалось, и кластер нужно вернуть на `v1.34`', 'The upgrade failed, and the cluster has to go back to `v1.34`'), bi('Ничего не сорвалось: control plane и группы узлов обновляются отдельно.', 'Nothing failed: the control plane and the node groups are upgraded separately.')],
      [bi('Узлы обновятся сами через несколько минут вслед за control plane', 'The nodes upgrade by themselves in a few minutes, following the control plane'), bi('Группа с заданной `version: v1.34` остаётся на своей версии, пока её не поменяют.', 'A node group with `version: v1.34` set keeps its version until it is changed.')],
      [bi('Надо было начинать с группы узлов, а теперь их не обновить', 'The node group had to come first, and now the nodes cannot be upgraded'), bi('Всё наоборот, потому что группу, которая опережает control plane, чарт не обновит.', 'It is the other way round: the chart does not upgrade a node group that runs ahead of the control plane.')],
    ),
    ['cozy.pool-version-check', 'cozy.minor-version'],
  ),
  // nodegroup.yaml:1122–1142 (maxSurge 1, maxUnavailable 0 without gpus); golden 04: one worker was replaced in about 4 minutes with no moment without a Ready worker.
  mcq(
    'cozy.q.c2-exam-rollout-time',
    bi('В группе `front-workers` три узла без GPU, `maxUnavailable` не задан. На платформе Cozystack 1.8.0 замена одного узла заняла около 4\u00a0минут. Сколько примерно займёт смена версии всей группы и сколько готовых узлов останется у клиента в худший момент?', 'The group `front-workers` has three nodes without GPUs, and `maxUnavailable` is not set. On Cozystack 1.8.0 replacing one node took about 4 minutes. About how long does a version change of the whole node group take, and how many ready nodes does the customer keep at the worst moment?'),
    options(
      [bi('Около 12\u00a0минут, и все три узла останутся готовыми', 'About 12 minutes, and all three nodes stay ready'), bi('Узлы меняются по одному, потому что `maxSurge` равен единице, а старый узел уходит только после того, как новый готов.', 'The nodes change one at a time, because `maxSurge` is one, and an old node leaves only after the new one is ready.')],
      [bi('Около 4\u00a0минут, потому что все узлы меняются одновременно', 'About 4 minutes, because all the nodes change at once'), bi('Сверх нужного числа платформа создаёт одну машину, а не три.', 'The platform creates one machine above the needed number, not three.')],
      [bi('Около 12\u00a0минут, и на это время готовыми останутся два узла', 'About 12 minutes, with two nodes ready during this time'), bi('Два узла остались бы при `maxUnavailable: 1`, а здесь он равен нулю.', 'Two nodes would stay with `maxUnavailable: 1`, and here it is zero.')],
      [bi('Около 8\u00a0минут, потому что машины заменяются парами', 'About 8 minutes, because the machines are replaced in pairs'), bi('`maxSurge` равен единице при любом размере группы.', '`maxSurge` is one whatever the size of the node group.')],
    ),
    ['cozy.surge-rollout'],
  ),
  // ── q-health ──
  mcq(
    'cozy.q.c2-exam-storm-volume',
    bi(`Дежурный открыл Alerta платформы в 03:50\u00a0UTC и видит вот что:\n\n\`\`\`\n${STORAGE_ALERTS}\n\`\`\`\n\nЧто из этого он берёт в работу сейчас?`, `The on-call operator opened the platform’s Alerta at 03:50 UTC and sees this:\n\n\`\`\`\n${STORAGE_ALERTS_EN}\n\`\`\`\n\nWhich of these does the platform operator take up now?`),
    options(
      [bi('Том `postgres-reports-1`, на котором с 03:41 осталось меньше 3\u00a0% места', 'The volume `postgres-reports-1`: since 03:41 it has less than 3% of space left'), bi('Вчерашнее предупреждение говорило, что том базы «Аналитики» заполнится за четыре дня. Новое критическое срабатывание того же правила значит, что места почти нет, и это причина, а не фон.', 'Yesterday’s warning said that the volume of the Analytics database would fill up within four days. A new critical firing of the same rule means that there is almost no space, and this is a cause, not background.')],
      [bi('Ничего, потому что оба оповещения о томе действуют со вчерашнего дня и уже известны', 'Nothing: both volume alerts have been firing since yesterday and are already known to the shift'), bi('Со вчерашнего дня действует только прогноз. Критическое оповещение пришло в 03:41.', 'Only the forecast has been firing since yesterday. The critical alert came at 03:41.')],
      [bi('`HelmReleaseSuspended` кластера Nordline, потому что оно самое свежее', 'The `HelmReleaseSuspended` of Nordline’s cluster, because it is the latest'), bi('Приостановленный HelmRelease ничего не ломает прямо сейчас, и его разбирают днём.', 'A suspended HelmRelease breaks nothing right now, and it can wait for the day shift.')],
      [bi('Квоту Nordline, потому что она заполнена целиком', 'Nordline’s quota, because it is fully used'), bi('`KubeQuotaFullyUsed` имеет важность informational и действует со вчерашнего вечера, так что это фон.', '`KubeQuotaFullyUsed` has severity `informational` and has been firing since yesterday evening: it is background.')],
    ),
    ['cozy.alert-background', 'cozy.vmrule'],
  ),
  mcq(
    'cozy.q.c2-exam-storm-node',
    bi(`Ночью дежурный видит в Alerta платформы такие оповещения:\n\n\`\`\`\n${NODE_ALERTS}\n\`\`\`\n\nСколько за ними причин и какое оповещение называет место причины?`, `At night the on-call operator sees these alerts in the platform’s Alerta:\n\n\`\`\`\n${NODE_ALERTS_EN}\n\`\`\`\n\nHow many causes are behind them, and which alert names the place of the cause?`),
    options(
      [bi('Одна новая причина, узел `srv3`: правила его оповещений ждут 15\u00a0минут, а не 10', 'One new cause, the node `srv3`: the rules of its alerts wait 15 minutes, not 10'), bi('Оповещения об узле пришли последними, потому что их правила ждут дольше. Треть целей kubelet и node-exporter — это один узел из трёх, и etcd кластера потерял участника на нём же. Оповещение о квоте «Аналитики» действует со вчерашнего дня и к ночи отношения не имеет.', 'The alerts about the node came last, because their rules wait longer. A third of the kubelet and node-exporter targets is one node of three, and the cluster’s etcd lost the member on it. The Analytics quota alert has been firing since yesterday and has nothing to do with the night.')],
      [bi('Одна причина, `etcdMembersDown`, потому что оно пришло первым и самое важное', 'One cause, `etcdMembersDown`, because it came first and is the most severe'), bi('Первым оно пришло только из-за более короткого ожидания правила, а etcd кластера Nordline потерял участника вместе с узлом.', 'It came first only because its rule waits less, and the etcd of Nordline’s cluster lost its member together with the node.')],
      [bi('Три причины: потерян участник etcd, пропали цели сбора метрик и не отвечает узел `srv3`', 'Three causes: a lost etcd member, missing scrape targets and the unreachable node `srv3`'), bi('Все три говорят об одном узле: на нём стояли и цели сбора метрик, и участник etcd.', 'All three speak of one node: both the scrape targets and the etcd member were on it.')],
      [bi('Две причины, узел `srv3` и квота «Аналитики»', 'Two causes, the node `srv3` and the Analytics quota'), bi('Оповещение о квоте действует со вчерашнего дня с важностью informational. Это фон, а не ночная причина.', 'The quota alert has been firing since yesterday with severity `informational`. It is background, not a cause of the night.')],
    ),
    ['cozy.root-alert', 'cozy.vmrule'],
  ),
  mcq(
    'cozy.q.c2-exam-colocated',
    bi(`Утром администратор платформы собирается освободить узел \`srv2\`, чтобы заменить в нём диск. В Alerta платформы со вчерашнего дня действуют такие оповещения:\n\n\`\`\`\n${COLOCATED_ALERTS}\n\`\`\`\n\nЧто дежурный оператор платформы делает с ними до начала работ?`, `In the morning the platform administrator is going to drain the node \`srv2\` to replace a disk in it. These alerts have been firing in the platform’s Alerta since yesterday:\n\n\`\`\`\n${COLOCATED_ALERTS_EN}\n\`\`\`\n\nWhat does the on-call operator do with them before the work starts?`),
    options(
      [bi('Считает первые два риском, потому что освобождение `srv2` остановит сразу несколько реплик', 'Treats the first two as a risk: draining `srv2` stops several replicas at once'), bi('`PodReplicasColocated` срабатывает, когда несколько подов одной базы или одного etcd стоят на одном узле: здесь на `srv2` стоят обе реплики базы `shop` и больше одного участника etcd кластера Nordline. Перед освобождением этого узла такое оповещение перестаёт быть фоном.', '`PodReplicasColocated` fires when several pods of one database or one etcd run on one node: here both replicas of `shop` and more than one etcd member of Nordline’s cluster run on `srv2`. Before that node is drained, such an alert stops being background.')],
      [bi('Откладывает все три как фон, потому что они действуют со вчерашнего дня и ничего нового не говорят', 'Puts all three aside as background: they have been firing since yesterday and say nothing new'), bi('Давность здесь ничего не решает, потому что работы на `srv2` затронут те самые поды, о которых говорят первые два.', 'The age does not decide here: the work on `srv2` affects exactly the pods the first two speak of.')],
      [bi('Начинает с `HelmReleaseSuspended`, потому что бакет перестал работать и его нужно чинить первым', 'Starts with `HelmReleaseSuspended`, because the bucket stopped working and must be fixed first'), bi('Приостановленный HelmRelease Flux больше не сверяет, а бакет продолжает работать.', 'Flux stops reconciling a suspended HelmRelease, and the bucket keeps working.')],
      [bi('Передаёт первые два администратору платформы как сбой узла `srv2`, чтобы тот разобрался до начала работ', 'Hands the first two to the platform administrator as a failure of the node `srv2` to sort out before the work'), bi('Узел исправен: оповещение говорит о том, как поды разложены по узлам, а это видно и решается на уровне платформы.', 'The node is healthy: the alert speaks of how pods are laid out over the nodes, which is seen and handled at the platform level.')],
    ),
    ['cozy.root-alert', 'cozy.alert-background'],
  ),
  // ── q-capacity ──
  // The pod of u1.xlarge reserves slightly more than 16 GiB (c2-m8-inst-match, golden of m8); the N−1 rule of m8 (cozy.n-minus-one).
  mcq(
    'cozy.q.c2-exam-n1-count',
    bi('На платформе четыре узла, каждый отдаёт подам 96\u00a0ГиБ, а запросы памяти всех подов занимают 250\u00a0ГиБ. Новый клиент просит машины `u1.xlarge`, каждая резервирует чуть больше 16\u00a0ГиБ. Сколько таких машин можно дать, сохранив запас на освобождение одного узла?', 'The platform has four nodes, each gives 96 GiB to pods, and the memory requests of all pods take 250 GiB. A new customer asks for `u1.xlarge` machines, each reserving slightly more than 16 GiB. How many such machines can be given while keeping room to drain one node?'),
    options(
      [bi('Две', 'Two'), bi('Три узла дают 288\u00a0ГиБ, свободно 38, а три машины заняли бы больше 48.', 'Three nodes give 288 GiB, 38 are free, and three machines would take more than 48.')],
      [bi('Восемь', 'Eight'), bi('Столько поместится на все четыре узла (384 − 250 = 134), но тогда освобождать узел будет некуда.', 'This many fit on all four nodes (384 − 250 = 134), but then there is nowhere to drain a node to.')],
      [bi('Ни одной', 'None'), bi('Запас на один узел есть, потому что три узла дают 288\u00a0ГиБ при 250 занятых.', 'There is N-1 headroom: three nodes give 288 GiB with 250 used.')],
      [bi('Шесть', 'Six'), bi('Это 96\u00a0ГиБ, ёмкость одного узла, но место считают от свободного, а не от размера узла.', 'This is 96 GiB, the capacity of one node, but the room is counted from what is free, not from the size of a node.')],
    ),
    ['cozy.n-minus-one', 'cozy.node-allocation'],
  ),
  // cpuAllocationRatio 10 (m8; golden 01: requests.cpu is a tenth of the CPU quota); the pod of u1.xlarge reserves 400m and slightly more than 16 GiB (c2-m8-inst-match).
  mcq(
    'cozy.q.c2-exam-node-fit',
    bi('Пустой узел отдаёт подам 48\u00a0процессоров и 120\u00a0ГиБ памяти. Сколько машин `u1.xlarge` (4\u00a0процессора и 16\u00a0ГиБ) на него встанет?', 'An empty node gives 48 CPUs and 120 GiB of memory to pods. How many `u1.xlarge` machines (4 CPUs and 16 GiB) fit on it?'),
    options(
      [bi('Семь, потому что раньше кончится память', 'Seven: memory runs out first'), bi('Под virt-launcher машины резервирует 400m процессора и чуть больше 16\u00a0ГиБ: восемь машин заняли бы больше 128\u00a0ГиБ, а процессора хватило бы на сто двадцать.', 'The machine’s pod reserves 400m CPU and slightly more than 16 GiB: eight machines would take more than 128 GiB, while the CPU would last for a hundred and twenty.')],
      [bi('Двенадцать, потому что раньше кончится процессор', 'Twelve: the CPU runs out first'), bi('На узле машина резервирует десятую часть своих процессоров, 400m, а не четыре.', 'On a node a machine reserves a tenth of its CPUs, 400m, not four.')],
      [bi('Сто двадцать, потому что процессор перепродаётся', 'A hundred and twenty, because the CPU is overcommitted'), bi('Процессор и правда позволил бы, но память не перепродаётся, и её хватит на семь.', 'The CPU would indeed allow it, but memory is not overcommitted, and it lasts for seven.')],
      [bi('Семь с половиной, то есть восемь, если одна машина возьмёт меньше памяти', 'Seven and a half, that is eight if one machine takes less memory'), bi('Под резервирует память машины целиком, и половины машины на узел не поставить.', 'A pod reserves the machine’s memory in full, and half a machine cannot be put on a node.')],
    ),
    ['cozy.node-allocation', 'cozy.allocation-ratio'],
  ),
  // packages/apps/postgres/values.yaml:59,68 (replicas 2, size 10Gi) and templates/db.yaml:475–476 (every CNPG instance gets a volume of `size`); a storage quota becomes requests.storage (golden 01).
  mcq(
    'cozy.q.c2-exam-storage-replicas',
    bi('У тенанта «Заказов» квота хранилища 40\u00a0ГиБ, и 12\u00a0ГиБ уже заняли диски машин. Команда заказывает Postgres с `size: 15Gi`, не меняя число реплик. Хватит ли квоты?', 'The Orders tenant has a storage quota of 40 GiB, and machine disks already take 12 GiB. The team orders a Postgres with `size: 15Gi` without changing the number of replicas. Is the quota enough?'),
    options(
      [bi('Не хватит, потому что каждая из двух реплик базы получит свой том на 15\u00a0ГиБ', 'No: each of the database’s two replicas gets its own 15 GiB volume'), bi('По умолчанию `replicas: 2`, и CloudNativePG даёт каждому экземпляру том размера `size`, поэтому базе нужно 30\u00a0ГиБ при 28 свободных.', 'By default `replicas: 2`, and CloudNativePG gives each instance a volume of the size `size`, so the database needs 30 GiB with 28 free.')],
      [bi('Хватит, потому что база просит 15\u00a0ГиБ, а свободно 28', 'Yes: the database asks for 15 GiB, and 28 are free'), bi('15\u00a0ГиБ просит каждая из двух реплик.', 'Each of the two replicas asks for 15 GiB.')],
      [bi('Не хватит, потому что реплицируемое хранилище считается в квоте трижды, по числу копий', 'No: replicated storage is counted three times in the quota, by the number of copies'), bi('Квота считает размер заявок на тома, а не копии данных, которые хранилище создаёт под ними.', 'The quota counts the size of volume claims, not the copies the storage keeps under them.')],
      [bi('Хватит, потому что диски машин в квоту хранилища не входят', 'Yes, because machine disks are not part of the storage quota'), bi('Диски машин — такие же заявки на тома в пространстве имён тенанта, и квота их считает.', 'Machine disks are volume claims in the tenant’s namespace like any other, and the quota counts them.')],
    ),
    ['cozy.tenant-quota'],
  ),
];

const item = (id: string): QuizItem => {
  const x = EXAM_QUIZ.find((q) => q.id === id);
  if (!x) throw new Error(`C2 exam: no quiz item ${id}`);
  return x;
};
const q = (id: string, pool: string, weight: number): ExamTask => ({ id: id.replace('cozy.q.', 'q-'), weight, pool, kind: 'quiz', item: item(id) });

/** The quiz pools of the design's table, three questions each, one drawn per variant, with their weights. */
export const QUIZ_POOLS: Record<string, { weight: number; ids: string[] }> = {
  'q-tree': { weight: 2, ids: ['cozy.q.c2-exam-offboard-users', 'cozy.q.c2-exam-offboard-wait', 'cozy.q.c2-exam-offboard-pool'] },
  'q-access': { weight: 2, ids: ['cozy.q.c2-exam-password-level', 'cozy.q.c2-exam-tenant-delete-level', 'cozy.q.c2-exam-guard-owner'] },
  'q-packages': { weight: 2, ids: ['cozy.q.c2-exam-timeout-edit', 'cozy.q.c2-exam-suspend-stays', 'cozy.q.c2-exam-component-off'] },
  'q-backups': { weight: 2, ids: ['cozy.q.c2-exam-backup-delete', 'cozy.q.c2-exam-plan-deleted', 'cozy.q.c2-exam-app-deleted-backups'] },
  'q-catalog': { weight: 2, ids: ['cozy.q.c2-exam-guard-hr', 'cozy.q.c2-exam-image-clone', 'cozy.q.c2-exam-type-cx1'] },
  'q-fleet': { weight: 2, ids: ['cozy.q.c2-exam-rollout-quota', 'cozy.q.c2-exam-cp-first', 'cozy.q.c2-exam-rollout-time'] },
  'q-health': { weight: 3, ids: ['cozy.q.c2-exam-storm-volume', 'cozy.q.c2-exam-storm-node', 'cozy.q.c2-exam-colocated'] },
  'q-capacity': { weight: 2, ids: ['cozy.q.c2-exam-n1-count', 'cozy.q.c2-exam-node-fit', 'cozy.q.c2-exam-storage-replicas'] },
};

const byPool = (pool: string) => EXAM_PRACTICE.filter((x) => x.task.pool === pool).map((x) => x.task);
const quiz = (pool: string) => QUIZ_POOLS[pool].ids.map((id) => q(id, pool, QUIZ_POOLS[pool].weight));

const TASKS: ExamTask[] = [
  ...byPool('package'),
  ...byPool('onboard'), ...quiz('q-tree'), ...quiz('q-access'),
  ...quiz('q-packages'),
  ...byPool('restore'), ...quiz('q-backups'),
  ...byPool('catalog'), ...quiz('q-catalog'),
  ...byPool('fleet'), ...quiz('q-fleet'),
  ...byPool('ticket'),
  ...quiz('q-health'), ...quiz('q-capacity'),
];

export const C2_EXAM: Exam = {
  id: `${BLOCK}.exam`,
  block: BLOCK,
  title: bi('Экзамен курса «Оператор платформы Cozystack»', 'Course exam: Cozystack Platform Operator'),
  intro: bi(
    'Экзамен идёт на свежей платформе Cozystack в этой вкладке, где уже работает дерево тенантов «Веллума» с клиентом Nordline и включён вход через Keycloak, а вы работаете оператором платформы с правами администратора кластера. Семь задач выполняются на платформе, и засчитывается её состояние вместе с тем, что показывают набранные вами команды. Задачи не зависят друг от друга, поэтому браться за них можно в любом порядке. Три задачи критические, и без любой из них экзамен не сдан: подключить клиента с деревом тенантов, квотами и доступом, вернуть пакет платформы в готовое состояние и восстановить базу клиента из резервной копии. Ни одна задача не повторяет лабораторную курса: неисправности и просьбы в них новые, а для двух обращений клиентов нужна настройка, которой в уроках не было, и найти её придётся в описании полей заказа, которое отдаёт API-сервер. Восемь вопросов проверяют, как вы понимаете платформу, а когда вы сдадите практику, экзамен задаст ещё два вопроса «объясните»: они не приносят баллов, но показывают, готовы ли вы объяснить решение коллеге. Экзамен сдан при 70 баллах из 100 и всех критических задачах. Пересдать его можно через сутки, и тогда в каждой практической задаче будет другой вариант, с другой неисправностью или просьбой и другими именами.',
    'The exam runs on a fresh Cozystack platform in this tab, where Vellum’s tenant tree with the customer Nordline already runs and people sign in through Keycloak, and you act as a platform operator with cluster administrator permissions. Seven tasks are done on the platform, and what counts is its state together with what the commands you typed show. The tasks do not depend on one another, so you can take them in any order. Three tasks are critical, and you fail the exam if any one of them is not done: onboarding a customer with its tenant tree, quotas and access, bringing a platform package back to ready, and restoring a customer’s database from a backup. No task repeats a lab of the course: the faults and requests in them are new, and two customer tickets need a setting the lessons did not show, which you will have to find in the description of the order’s fields that the API server serves. Eight questions check how you understand the platform, and when you submit the practical part, the exam asks two more questions of the “explain” kind: they earn no points but show whether you are ready to explain a decision to a colleague. You pass with 70 points of 100 and every critical task. You can retake the exam after a day, and every practical task will then come in another variant, with another fault or request and other names.',
  ),
  story: bi(
    'Вы выходите на смену в платформенную команду «Веллума». В очереди ждут подключение нового клиента или команды, пакет платформы, который не становится готовым, просьба о базе из резервной копии, машина клиента, которая не запускается, освобождение узла для обслуживания и два обращения клиентов с просьбами, каких в уроках не было.',
    'You start a shift in Vellum’s platform team. The queue holds the onboarding of a new customer or team, a platform package that does not become ready, a request about a database from a backup, a customer’s machine that does not start, freeing a node for maintenance, and two customer tickets with requests of a kind the lessons did not show.',
  ),
  minutes: 120,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: ['kubectl-explain', 'help'],
  draws: { ticket: 2 },
  tasks: TASKS,
  explain: [
    {
      id: 'e-quota-tree',
      pool: 'e-tenants',
      prompt: bi('«Зачем родителю своя квота, если у каждого дочернего тенанта она и так есть?» — спрашивает руководитель клиента.', '“Why does the parent need a quota of its own if every child tenant already has one?” the customer’s lead asks.'),
      keyPoints: [
        bi('квота родителя — потолок для всего поддерева: API-сервер отказывает дочернему тенанту, которому не хватает остатка родителя', 'the parent’s quota is the ceiling for the whole subtree: the API server refuses a child tenant for which the parent’s remainder is too small'),
        bi('остаток родителя — его квота минус квоты дочерних тенантов и то, что занимают его собственные поды, и отказ называет эти числа', 'the parent’s remainder is its quota minus the child tenants’ quotas and what its own pods take, and the refusal names these numbers'),
        bi('так родитель не может пообещать дочерним тенантам больше, чем получил сам, а оператор платформы видит, сколько ещё можно раздать', 'this way the parent cannot promise its child tenants more than it got itself, and the platform operator sees how much is left to hand out'),
        bi('когда остатка не хватает, увеличивают квоту родителя или уменьшают квоту другого дочернего тенанта, а квоты дочерних тенантов родитель меняет сам', 'when the remainder is too small, the parent’s quota is raised or another child tenant’s quota is lowered, and the parent changes its child tenants’ quotas itself'),
      ],
    },
    {
      id: 'e-groups',
      pool: 'e-tenants',
      prompt: bi('«Почему бы не дописать пользователя в RoleBinding тенанта?» — спрашивает новый инженер команды.', '“Why can’t we just add the user to the tenant’s RoleBinding?” a new engineer on the team asks.'),
      keyPoints: [
        bi('субъекты RoleBinding тенанта задаёт его чарт, и Helm возвращает их к шаблону при обновлении релиза', 'the tenant chart sets the subjects of the tenant’s RoleBindings, and Helm puts them back to the template on the next release upgrade'),
        bi('у каждого тенанта четыре группы Keycloak по уровням, и человека добавляют в группу нужного уровня', 'every tenant has four Keycloak groups by level, and a person is put into the group of the right level'),
        bi('права группы действуют в тенанте и во всех его потомках, поэтому подрядчику дают группу самого нижнего тенанта, который ему нужен', 'a group’s permissions apply in the tenant and all its descendants, so a contractor gets the group of the lowest tenant they need'),
        bi('после изменения права проверяют вопросом к API-серверу, например `kubectl auth can-i`', 'after a change the permissions are checked by asking the API server, for example with `kubectl auth can-i`'),
      ],
    },
    {
      id: 'e-restore',
      pool: 'e-duty',
      prompt: bi('«Почему для восстановления удалённой базы сначала заказывают пустую?» — спрашивает клиент.', '“Why order an empty database first to restore a deleted one?” the customer asks.'),
      keyPoints: [
        bi('восстановление копии в Cozystack 1.8.0 требует существующей цели и без неё завершается ошибкой', 'restoring a backup in Cozystack 1.8.0 needs an existing target and fails without one'),
        bi('пустую базу заказывают на той же мажорной версии PostgreSQL, на которой снята копия, и с томом не меньше прежнего', 'the empty database is ordered on the PostgreSQL major version the backup was taken on, with a volume no smaller than before'),
        bi('копию можно восстановить в тенант клиента или в его потомка, а восстановление в соседний или родительский тенант платформа отклоняет', 'a backup can be restored into the customer’s tenant or its descendant, while the platform refuses a restore into a sibling or parent tenant'),
      ],
    },
    {
      // ЭКС/35 and ЗАД-12/1 of the review of 29.12.2026: the question no longer presupposes an escalation
      // the learner made, and names the addressee as the course line does (C3 owns Kube-OVN).
      // OVNMemberNotConnected: packages/system/monitoring-agents/alerts/kubeovn-plunger.yaml:10–16
      // (ovn_member_connected == 0 for 2m, «Member <sid> (ip=<ip>) reports no cluster connectivity»).
      id: 'e-escalate',
      pool: 'e-duty',
      prompt: bi('Ночью в Alerta платформы пришло оповещение `OVNMemberNotConnected` с адресом одного из узлов. «Почему такое оповещение оператор платформы не чинит сам и что он передаёт дальше?» — спрашивает новый оператор платформы в смене.', 'At night `OVNMemberNotConnected` with the address of one of the nodes is firing in the platform’s Alerta. “Why does a platform operator not fix such an alert themselves, and what do they hand on?” a new platform operator on the shift asks.'),
      keyPoints: [
        bi('оповещение говорит, что участник кластера баз OVN, компонента ovn-central системного пакета Kube-OVN, потерял связь с остальными участниками; этот слой сопровождает администратор платформы, а оператор платформы с правами администратора кластера его не перенастраивает', 'the alert says that a member of the OVN database cluster, the component ovn-central of the system package Kube-OVN, lost its connection to the other members; this layer is maintained by the platform administrator, and a platform operator with cluster administrator permissions does not reconfigure it'),
        bi('до передачи оператор платформы проверяет то, что видно с уровня платформы: какой это участник и узел, с какого времени действует оповещение и какие оповещения о клиентах пришли после него', 'before handing it on, the platform operator checks what the platform level shows: which member and node it is, since when the alert has been firing and which alerts about customers came after it'),
        bi('в записи для администратора платформы названы оповещение, время, адрес узла и то, что уже проверено, чтобы он не начинал заново', 'the record for the platform administrator names the alert, the time, the node’s address and what has been checked, so that the platform administrator does not start over'),
      ],
    },
  ],
  inTab: {
    widget: 'cozystack.lab',
    props: { lab: EXAM_LAB_ID, mode: 'exam' },
    // The exam mode of the widget boots a fresh platform and prepares the drawn tasks (labs/exam-lab.ts).
    how: [
      bi('Платформа Cozystack выше запускается сама, как только начинается попытка, и готовит задачи вашего варианта. Подготовка длится дольше, чем в лабораторных, потому что платформа воспроизводит сразу несколько сбоев. Когда платформа готова, над консолью появляются её три узла. Задания выполняйте в консоли или в терминале платформы, а переключаются они кнопками «Консоль» и «Терминал» над окном.', 'The Cozystack platform above starts by itself when the attempt begins and prepares the tasks of your variant. The preparation takes longer than in the labs, because the platform reproduces several failures at once. Once the platform is ready, its three nodes appear above the console. Do the tasks in the platform’s console or terminal; the buttons “Console” and “Terminal” above the window switch between them.'),
      bi('Пункты в карточках отмечаются сами, как только платформа придёт в нужное состояние. Когда закончите, нажмите «Сдать практику» внизу страницы.', 'The items on the cards tick themselves as soon as the platform reaches the required state. When you are done, press “Submit the practical part” at the bottom of the page.'),
    ],
  },
};

export const C2_EXAMS: Exam[] = [C2_EXAM];
