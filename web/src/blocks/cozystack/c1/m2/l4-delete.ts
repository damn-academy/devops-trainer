// Module 2, lesson 4 «Удаление и что после него остаётся». Deleting an
// application deletes its HelmRelease; Helm removes the objects of the
// release inventory (transcript 03: init-script Secret, Cluster,
// CredentialTemplates, TenantProjection, WorkloadMonitor), CloudNativePG
// removes the pods, Services and the volumes it owns, and the Credentials go
// (transcript 12). Helm hooks are not in the inventory: the hook Jobs init-job
// and collation-repair-start stay until their ttlSecondsAfterFinished (3600 s)
// runs out (templates/init-job.yaml, collation-repair.yaml), while the Job
// collation-repair, created by collation-repair-start with an ownerReference
// to the Cluster and no TTL, goes with the Cluster
// (collation-repair.yaml:135-152). The inventory lives in the HelmRelease
// status, which only a platform administrator reads. The console asks for
// a confirmation (ApplicationDetailPage.tsx), kubectl does not; delete is an
// `admin` right (transcript 09).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, S, src, summary, text } from '../m1/shared';

export const DELETE_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-delete-gone',
    kind: 'multi',
    prompt: bi('Администратор удалил командой `kubectl delete` базу `orders` с двумя экземплярами и двумя пользователями. Что пропадёт в течение минуты? Отметьте все подходящие варианты.', 'The administrator deleted the `orders` database, with two instances and two users, using `kubectl delete`. What is gone within a minute? Select all that apply.'),
    options: [
      { id: 'hr', text: bi('HelmRelease `postgres-orders`', 'the HelmRelease `postgres-orders`'), correct: true, why: bi('Приложение хранится как HelmRelease, и удаление приложения удаляет и этот HelmRelease.', 'An application is kept as a HelmRelease, and deleting the application deletes it.') },
      { id: 'pvc', text: bi('тома `postgres-orders-1` и `postgres-orders-2` вместе с данными', 'the volumes `postgres-orders-1` and `postgres-orders-2` with their data'), correct: true, why: bi('Тома принадлежат объекту Cluster, и при его удалении Kubernetes удаляет их тоже.', 'The volumes belong to the Cluster object, and when it is deleted Kubernetes deletes them too.') },
      { id: 'cred', text: bi('объекты Credential пользователей `web` и `report`', 'the Credential objects of users `web` and `report`'), correct: true, why: bi('На эталонной платформе `kubectl get credentials` сразу после удаления ответил `No resources found`.', 'On the reference platform `kubectl get credentials` answered `No resources found` right after the deletion.') },
      { id: 'job', text: bi('завершённый под задания `postgres-orders-init-job`', 'the completed pod of the job `postgres-orders-init-job`'), why: bi('Задание начальной настройки — хук Helm, то есть задание, которое Helm запускает после установки, а Helm при удалении трогает только объекты из списка объектов релиза. Через час после завершения Kubernetes сам удалит это задание.', 'The init job is a Helm hook, a job Helm runs after the install, and on deletion Helm touches only the objects in the inventory. Kubernetes deletes the job by itself an hour after it finished.') },
      { id: 'ns', text: bi('пространство имён `tenant-academy`', 'the namespace `tenant-academy`'), why: bi('Пространство имён принадлежит тенанту и пропадает, только когда удаляют сам тенант.', 'The namespace belongs to the tenant and is gone only when the tenant itself is deleted.') },
    ],
    concepts: ['cozy.application', 'k8s.owner'],
  },
  mcq(
    'cozy.q.c1-delete-protect',
    bi('Команда боится, что кто-нибудь по ошибке удалит базу заказов. Какая мера защитит её на Cozystack 1.8?', 'The team is afraid that someone will delete the orders database by mistake. Which measure protects it on Cozystack 1.8?'),
    options(
      [bi('Давать уровень `admin` только тем, кто заказывает и меняет базы, остальным `view` или `use`, и держать резервные копии', 'Give the `admin` level only to those who order and change databases, `view` or `use` to everyone else, and keep backups'), bi('Удалять приложения может только уровень `admin` и выше. Консоль лишь переспрашивает, а kubectl и Terraform удаляют без вопросов, поэтому защищают права и резервные копии.', 'Only the `admin` level and above may delete applications. The console only asks once more, while kubectl and Terraform delete without asking, so rights and backups are what protects.')],
      [bi('Окно подтверждения в консоли, без которого базу не удалить', 'The confirmation window in the console, without which the database cannot be deleted'), bi('Окно появляется только в консоли. `kubectl delete` удаляет приложение сразу.', 'The window appears only in the console. `kubectl delete` deletes the application at once.')],
      [bi('Ничего делать не нужно, потому что тома после удаления остаются в тенанте и базу можно вернуть из них в любой момент', 'Nothing is needed, because the volumes stay in the tenant after the deletion and the database can be brought back from them at any time'), bi('Тома удаляются вместе с объектом Cluster, и данные пропадают. Вернуть базу можно только из резервной копии.', 'The volumes are deleted together with the Cluster object, and the data is gone. The database can be brought back only from a backup.')],
    ),
    ['cozy.access-level'],
  ),
];

const DELETE = `$ kubectl delete postgreses.apps.cozystack.io -n tenant-academy orders
postgres.apps.cozystack.io "orders" deleted from tenant-academy namespace

$ kubectl get credentials.core.cozystack.io -n tenant-academy
No resources found in tenant-academy namespace.`;

const INVENTORY = `  Inventory:
    Entries:
      Id:  tenant-academy_postgres-orders-init-script__Secret
      Id:  tenant-academy_postgres-orders_postgresql.cnpg.io_Cluster
      Id:  tenant-academy_postgres-orders.report_cozystack.io_CredentialTemplate
      Id:  tenant-academy_postgres-orders.web_cozystack.io_CredentialTemplate
      Id:  tenant-academy_postgres-orders-ca_internal.cozystack.io_TenantProjection
      Id:  tenant-academy_postgres-orders_cozystack.io_WorkloadMonitor`;

/**
 * The pods of orders right after the deletion: the pod list of transcript 10 (the same pods, recorded
 * before the deletion) without what the garbage collector removes with the Cluster, its instances
 * postgres-orders-1 and -2 and the Job collation-repair with its pod (ownerReferences to the Cluster,
 * collation-repair.yaml:135-152). The hook Jobs init-job and collation-repair-start keep their completed
 * pods until ttlSecondsAfterFinished: 3600 runs out (init-job.yaml, collation-repair.yaml).
 */
const JOBS = `$ kubectl get pods -n tenant-academy | grep -E 'NAME|orders'
NAME                                           READY   STATUS      RESTARTS   AGE
postgres-orders-collation-repair-start-9trjc   0/1     Completed   0          19m
postgres-orders-init-job-6dmn4                 0/1     Completed   0          19m`;

export const deleteLeftovers: Lesson = {
  id: `${BLOCK}.delete-leftovers`,
  block: BLOCK,
  title: bi('Удаление и что после него остаётся', 'Deletion and what is left after it'),
  summary: bi(
    'Удаление приложения удаляет его HelmRelease, а с ним объекты из списка объектов релиза (inventory): объект Cluster оператора, а за ним поды, Service и тома с данными, и объекты Credential пользователей. Задания-хуки (начальная настройка, запуск проверки сортировки строк, а после недавнего обновления и preflight) в этот список не входят и остаются ещё около часа после завершения, пока их не удалит Kubernetes. Консоль переспрашивает перед удалением, а kubectl и Terraform удаляют сразу, поэтому базу защищают права `admin` и резервные копии.',
    'Deleting an application deletes its HelmRelease, and with it the objects of the chart’s inventory: the operator’s Cluster object, and after it the pods, Services and volumes with the data, and the users’ Credential objects. The hook jobs (the initial setup, the start of the collation repair and, after a recent upgrade, preflight) are not in the inventory and stay for about an hour after they finish, until Kubernetes deletes them. The console asks before deleting, while kubectl and Terraform delete at once, so the `admin` rights and backups are what protects a database.',
  ),
  introduces: [],
  uses: ['cozy.application', 'cozy.cloudnative-pg', 'cozy.access-level', 'cozy.upgrade-hooks', 'k8s.helm-release', 'k8s.owner', 'k8s.pvc'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.postgresChart, S.helmHooks, S.jobTtl, S.roles, S.cnpgStorage]),
  sections: [
    text(
      'hook',
      'Учебная база `reports-test`, которую команда заказала для проверки отчётов, больше не нужна, и она занимает квоту. Удалить её можно одной командой, но перед этим команде стоит знать, что пропадёт вместе с базой, что останется в тенанте и можно ли будет вернуть удалённое. Этот урок отвечает на эти три вопроса и объясняет, почему защиту от случайного удаления дают права, а не окно подтверждения. Выводы в уроке записаны на платформе, где удаляли базу `orders`: у `reports-test` те же объекты, только их имена начинаются с `postgres-reports-test`.',
      'The training database `reports-test`, which the team ordered to test reports, is no longer needed, and it takes up quota. One command deletes it, but before that the team should know what goes away with the database, what stays in the tenant and whether the deleted data can be brought back. This lesson answers these three questions and explains why protection from an accidental deletion comes from rights, not from a confirmation window. The outputs in this lesson were recorded on a platform where the database `orders` was deleted: `reports-test` has the same objects, only their names start with `postgres-reports-test`.',
      'hook',
    ),
    text(
      'chain',
      'Удаление идёт по пути заказа в обратную сторону. Сервер cozystack-api удаляет HelmRelease приложения, и контроллер Helm удаляет всё, что записано в списке объектов релиза (inventory). У базы `orders` в этот список входят секрет со скриптом начальной настройки, объект Cluster оператора CloudNativePG, объекты CredentialTemplate пользователей, TenantProjection сертификата и WorkloadMonitor. Список хранится в статусе HelmRelease, который пользователю тенанта не виден, поэтому здесь он показан так, как её видит администратор платформы:',
      'Deletion follows the order path backwards. cozystack-api deletes the application’s HelmRelease, and the Helm controller deletes everything written in the inventory of the installed chart. For the `orders` database the inventory holds the secret with the initial setup script, the Cluster object of the CloudNativePG operator, the users’ CredentialTemplate objects, the certificate’s TenantProjection and the WorkloadMonitor. The inventory is kept in the HelmRelease status, which a tenant user cannot see, so here it is shown as a platform administrator sees it:',
    ),
    figure('inventory', INVENTORY),
    text(
      'owners',
      'Подов, Service и томов в этом списке нет, но они удаляются тоже. Их создал оператор, и он записал в каждый из них ссылку на владельца, объект Cluster. Когда пропадает владелец, сборщик мусора Kubernetes удаляет всё, что ему принадлежит, в том числе тома `postgres-orders-1` и `postgres-orders-2`, а с ними и данные. Вместе с CredentialTemplate пропадают и объекты Credential пользователей. Вот как это выглядело на эталонной платформе:',
      'Pods, Services and volumes are not in the inventory, but they are deleted too. The operator created them and wrote into each a reference to its owner, the Cluster object. When the owner is gone, the Kubernetes garbage collector deletes everything that belongs to it, including the volumes `postgres-orders-1` and `postgres-orders-2`, and the data with them. The users’ Credential objects go together with the CredentialTemplates. This is how it looked on the reference platform:',
    ),
    figure('delete', DELETE),
    quiz('check-gone', 'cozy.q.c1-delete-gone'),
    text(
      'leftovers',
      'Остаются задания, которые чарт запускает как хуки Helm, то есть до или после установки и обновления: задание начальной настройки `init-job` и задание `collation-repair-start`, которое запускает проверку сортировки строк. Хуки не входят в список объектов релиза, поэтому при удалении Helm их не трогает. Если базу обновляли меньше часа назад, к ним добавляется и задание `preflight`, которое выполнялось перед обновлением. У каждого из этих заданий задан срок жизни после завершения, один час, и через час Kubernetes удаляет задание вместе с его завершённым подом. Само задание проверки `collation-repair`, которое создаёт `collation-repair-start`, принадлежит объекту Cluster и пропадает вместе с ним. Так что, если сразу после удаления базы вы видите в списке подов строки со статусом `Completed`, это не остатки сломанной базы, а задания, которые скоро пропадут сами. Список ниже собран для базы, которую в последний час не обновляли:',
      'What stays are the jobs the chart runs as Helm hooks, that is, before or after an install or upgrade: the init job `init-job` and the job `collation-repair-start`, which starts the collation repair. Hooks are not in the inventory, so Helm does not touch them on deletion. If the database was upgraded less than an hour ago, the job `preflight`, which ran before the upgrade, is among them too. Each of these jobs has a time to live after it finishes, one hour, and an hour later Kubernetes deletes the job together with its completed pod. The repair job itself, `collation-repair`, which `collation-repair-start` creates, belongs to the Cluster object and goes together with it. So if right after deleting a database you see lines with the status `Completed` in the pod list, they are not remains of a broken database but jobs that will soon be gone on their own. The list below is for a database that was not upgraded in the last hour:',
    ),
    figure('jobs', JOBS),
    text(
      'protect',
      'Вернуть удалённую базу нельзя: тома удалены, и данные остались только в резервных копиях, если команда их делала (о них рассказывает [урок о том, что и куда сохраняет платформа](' + c1Link('backup-what-where') + ')). Перед удалением консоль переспрашивает, показывая окно с текстом `Delete Postgres "orders"? This cannot be undone.` Такое окно есть только в консоли: `kubectl delete` и Terraform удаляют приложение без вопросов. Поэтому от случайного удаления базу защищают права и резервные копии. Удалять приложения может уровень `admin` и выше, так что этот уровень получают только те, кто заказывает и меняет базы, а остальным хватает `view` или `use`.',
      'A deleted database cannot be brought back: the volumes are deleted, and the data is left only in backups, if the team made them (they are the subject of [the lesson on what the platform saves and where](' + c1Link('backup-what-where') + ')). Before deleting, the console asks again in a window that says `Delete Postgres "orders"? This cannot be undone.` Only the console has such a window: `kubectl delete` and Terraform delete an application without asking. So rights and backups protect a database from an accidental deletion. The `admin` level and above may delete applications, so only those who order and change databases get that level, while `view` or `use` is enough for everyone else.',
    ),
    quiz('check-protect', 'cozy.q.c1-delete-protect'),
    summary(
      'Удаление приложения удаляет его HelmRelease, Helm удаляет объекты из списка объектов релиза, а сборщик мусора удаляет то, чем владел объект Cluster: поды, Service и тома с данными. Объекты Credential пропадают вместе с приложением. Хуки Helm в список объектов релиза не входят и остаются ещё около часа после завершения, а задание `collation-repair` пропадает вместе с объектом Cluster. Удалённую базу возвращают только из резервной копии, а от случайного удаления защищают права `admin` и резервные копии, потому что kubectl и Terraform не переспрашивают.',
      'Deleting an application deletes its HelmRelease, Helm deletes the objects of the chart’s inventory, and the garbage collector deletes what the Cluster object owned: pods, Services and volumes with the data. Credential objects go with the application. Helm hook jobs are not in the inventory and stay for about an hour after they finish, while the job `collation-repair` goes with the Cluster object. A deleted database comes back only from a backup, and the `admin` rights and backups protect it from an accidental deletion, because kubectl and Terraform do not ask twice.',
    ),
  ],
};
