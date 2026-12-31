// Module 6, lesson 4 «Восстановление после удаления». Backups stay after the
// application is deleted (stand-c2-2026-12-24/03: the Postgres and its volume
// gone, Backups shop-1 and legacy-1 in place); a RestoreJob for a deleted
// application fails at once with «target Postgres application not found …
// (deploy it before requesting a copy restore)» (03); an empty shop ordered
// with the same values, Ready, then RestoreJob shop-back-2: TargetPurged,
// a full-recovery pod, Succeeded with Ready=True
// RestoreCompletedCredentialsPending, the three rows back (03); a
// point-in-time restore with options.recoveryTime into another application
// and a recovery time past the archived WAL failing with
// RecoveryTargetUnreachable (workshop-2026-12-23/09;
// api/backups/v1alpha1/restorejob_types.go); recoveryTime = spec.takenAt
// (the start rounded down) never finishing, a point after the backup's end
// restoring its state, and no recoveryTime bringing back what reached the
// archive (stand-c2-2026-12-30/08). What the target takes from where
// (internal/backupcontroller/cnpgstrategy_controller.go): the major version is
// compared and a mismatch fails with MajorVersionMismatch, leaving the target
// untouched (:2021–2047); the volume size is not checked, so a larger volume
// is a valid target; spec.databases and spec.users are replaced by the
// snapshot kept in the Backup (:2596–2602), while size and preset stay those
// of the order.
// On Cozystack 1.8.0 c2rec was Vellum and acme was Nordline.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const RESTORE_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-rest-missing',
    bi('Nordline удалил Postgres `shop`, и администратор сразу создал RestoreJob из копии `shop-1` без `targetApplicationRef`. Чем он кончится?', 'Nordline deleted the Postgres `shop`, and the administrator at once created a RestoreJob from the backup `shop-1` without `targetApplicationRef`. How does it end?'),
    options(
      [bi('Отказом, потому что целевого приложения нет', 'A refusal, because the target application does not exist'), bi('Без `targetApplicationRef` целью становится исходное приложение, а его удалили. Сообщение прямо говорит заказать его до восстановления.', 'Without `targetApplicationRef` the target is the source application, which was deleted. The message says outright to order it before the restore.')],
      [bi('Платформа сама закажет `shop` и восстановит в него копию', 'The platform orders `shop` itself and restores the backup into it'), bi('Восстановление не заказывает приложений. RestoreJob завершился отказом в ту же секунду.', 'A restore does not order applications. The RestoreJob failed within the same second.')],
      [bi('RestoreJob будет ждать, пока появится `shop`', 'The RestoreJob waits until `shop` appears'), bi('Он не ждёт, а сразу переходит в фазу `Failed`, и после заказа базы нужен новый RestoreJob.', 'It does not wait: it goes to the `Failed` phase at once, and after the database is ordered a new RestoreJob is needed.')],
    ),
    ['cozy.restore-target', 'cozy.restore-job'],
  ),
  {
    id: 'cozy.q.c2-rest-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку, как вернуть Nordline удалённую базу `shop` из копии.', 'Put in order the steps that give Nordline its deleted database `shop` back from a backup.'),
    steps: [
      { id: 'order', text: bi('Заказать пустой `shop` с прежними значениями', 'Order an empty `shop` with the same values') },
      { id: 'ready', text: bi('Дождаться, пока `shop` перейдёт в состояние `Ready`', 'Wait until `shop` is Ready') },
      { id: 'restore', text: bi('Создать RestoreJob из `shop-1`', 'Create a RestoreJob from `shop-1`') },
      { id: 'done', text: bi('Дождаться, пока RestoreJob дойдёт до фазы `Succeeded`', 'Wait until the RestoreJob reaches the `Succeeded` phase') },
      { id: 'verify', text: bi('Войти в базу и проверить данные', 'Log in to the database and check the data') },
    ],
    explain: bi('Восстановление очищает цель и записывает в неё данные копии, поэтому цель сначала должна существовать и быть готовой. В конце RestoreJob сам напоминает проверить вход пользователем приложения.', 'A restore purges the target and loads the backup into it, so the target first has to exist and be ready. At the end the RestoreJob itself reminds you to check that an application user can log in.'),
    concepts: ['cozy.restore-target'],
  },
  mcq(
    'cozy.q.c2-rest-pitr',
    bi('Клиент просит восстановить базу на момент через минуту после последней записи в архив WAL. Что покажет RestoreJob с таким `options.recoveryTime`?', 'A customer asks to restore the database to a moment one minute after the last write to the WAL archive. What does a RestoreJob with such an `options.recoveryTime` show?'),
    options(
      [bi('Фазу `Failed` с причиной `RecoveryTargetUnreachable`', 'The `Failed` phase with the reason `RecoveryTargetUnreachable`'), bi('Восстановление применило весь доступный WAL и не дошло до заданного момента, поэтому завершилось отказом.', 'The recovery replayed all available WAL and did not reach the given moment, so it failed.')],
      [bi('Базу на последний момент, который есть в архиве WAL, без ошибки', 'The database at the last moment in the WAL archive, with no error'), bi('Восстановление не подставило ближайший доступный момент, а завершилось отказом.', 'The restore did not substitute the nearest moment: it failed.')],
      [bi('Отказ API-сервера при создании RestoreJob', 'The API server refusing the RestoreJob at creation'), bi('API-сервер время не проверяет, а ошибка видна в статусе RestoreJob.', 'The API server does not check the time; the error shows in the RestoreJob status.')],
    ),
    ['cozy.pitr', 'cozy.restore-job'],
  ),
];

/** stand-c2-2026-12-24/03: the database deleted, the backups in place, the first restore refused; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const DELETED = `$ kubectl --as=ops@nordline.example.net --as-group=tenant-vellum-nordline-super-admin --as-group=system:authenticated delete postgres -n tenant-vellum-nordline shop
postgres.apps.cozystack.io "shop" deleted from tenant-vellum-nordline namespace

$ sleep 60; kubectl get postgres,pvc -n tenant-vellum-nordline; kubectl get backups -n tenant-vellum-nordline
NAME                                   STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
persistentvolumeclaim/vm-disk-cirros   Bound    pvc-766a128d-80b7-4d49-94b2-fca42cbdda50   1Gi        RWX            replicated     <unset>                 5m8s
NAME       AGE                                                                                                                                              
legacy-1   72s                                                                                                                                              
shop-1     81s                                                                                                                                              
                                                                                                                                                            
$ cat rs.yaml
apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata: {name: shop-back, namespace: tenant-vellum-nordline}
spec:
  backupRef: {name: shop-1}

# 18:36:52 Failed Ready=False/RestoreFailed 
$ kubectl get restorejob -n tenant-vellum-nordline shop-back -o yaml
# …
status:
  completedAt: "2026-12-24T18:36:52Z"
  conditions:
  - lastTransitionTime: "2026-12-24T18:36:52Z"
    message: 'target Postgres application not found: tenant-vellum-nordline/shop (deploy
      it before requesting a copy restore)'
    reason: RestoreFailed
    status: "False"
    type: Ready
  message: 'target Postgres application not found: tenant-vellum-nordline/shop (deploy
    it before requesting a copy restore)'
  phase: Failed
  startedAt: "2026-12-24T18:36:52Z"`;

/** stand-c2-2026-12-24/03: the empty database ordered, then the restore into it; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const RESTORED = `$ cat shop.yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata: {name: shop, namespace: tenant-vellum-nordline}
spec:
  replicas: 1
  size: 2Gi
  resourcesPreset: t1.micro
  users: {app: {}}
  databases: {shop: {roles: {admin: [app]}}}

# 18:38:17 Ready=True Released=True WorkloadsReady=True 
$ kubectl --as=ops@nordline.example.net --as-group=tenant-vellum-nordline-super-admin --as-group=system:authenticated apply -f rs2.yaml
restorejob.backups.cozystack.io/shop-back-2 created

# 18:38:18 Running  | pods: postgres-shop-1:Terminating 
# 18:38:33 Running WALArchiveReady=True/ArchiveCaughtUp TargetPurged=True/ClusterPurged  | pods: postgres-shop-1-full-recovery-hhsbg:Init:0/2 
# 18:38:48 Running WALArchiveReady=True/ArchiveCaughtUp TargetPurged=True/ClusterPurged  | pods: postgres-shop-1-full-recovery-hhsbg:Running 
# 18:39:03 Running WALArchiveReady=True/ArchiveCaughtUp TargetPurged=True/ClusterPurged  | pods: postgres-shop-1-full-recovery-hhsbg:Completed 
# 18:39:18 Running WALArchiveReady=True/ArchiveCaughtUp TargetPurged=True/ClusterPurged  | pods: postgres-shop-1:Init:0/1 postgres-shop-1-full-recovery-hhsbg:Completed 
# 18:39:34 Succeeded WALArchiveReady=True/ArchiveCaughtUp TargetPurged=True/ClusterPurged RecoveryConverged=True/RecoveryConverged Ready=True/RestoreCompletedCredentialsPending  | pods: postgres-shop-1:Running

$ kubectl exec -n tenant-vellum-nordline postgres-shop-1 -c postgres -- psql -d shop -Atc 'SELECT * FROM orders ORDER BY id;'
1|lamp
2|desk
3|chair`;

/** workshop-2026-12-23/09: a point-in-time restore into another application. */
const PITR = `$ cat restorejob.yaml
apiVersion: backups.cozystack.io/v1alpha1
kind: RestoreJob
metadata:
  name: orders-to-restored
  namespace: tenant-cozycourse
spec:
  backupRef:
    name: orders-adhoc
  targetApplicationRef:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: orders-restored
  options:
    recoveryTime: "2026-12-23T23:57:19Z"

$ kubectl get restorejobs.backups.cozystack.io -n tenant-cozycourse
NAME                 PHASE
orders-to-restored   Succeeded`;

export const restoreDeleted: Lesson = {
  id: `${BLOCK}.restore-deleted`,
  block: BLOCK,
  title: bi('Восстановление удалённого приложения из копии', 'Restoring a deleted application from a backup'),
  summary: bi(
    'Копии остаются после удаления приложения, но восстановить их можно только в существующее приложение. Поэтому удалённую базу сначала заказывают пустой с прежними значениями, ждут готовности и только потом создают RestoreJob, который очищает цель и записывает в неё данные копии. Восстановление на момент времени задают полем `options.recoveryTime`.',
    'Backups survive the deletion of an application, but they can be restored only into an existing application. So you first order the deleted database again, empty and with the same values, wait until it is ready, and only then create a RestoreJob, which purges the target and loads the backup into it. A point-in-time restore is set with the field `options.recoveryTime`.',
  ),
  introduces: ['cozy.restore-target'],
  uses: ['cozy.restore-job', 'cozy.backup-job', 'cozy.pitr'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.restoreJobTypes, S.backupJobTypes, S.backupDocs]),
  sections: [
    text(
      'hook',
      'Администратор Nordline пишет в обращении, что сотрудник по ошибке удалил базу `shop` и магазин стоит. Копия `shop-1` у клиента есть, и от платформенной команды ждут, что база вернётся быстро и с теми же данными. В выводах ниже пространство имён клиента называется `tenant-vellum-nordline`.',
      'Nordline’s administrator writes a ticket: an employee deleted the database `shop` by mistake, and the shop is down. The customer has the backup `shop-1`, and the platform team is expected to bring the database back quickly and with the same data. The customer’s namespace in the outputs below is `tenant-vellum-nordline`.',
      'hook',
    ),
    text(
      'stays',
      'При удалении приложения удаляется его том, а копии остаются: объекты Backup лежат в пространстве имён клиента. Восстановление же пишет в [[cozy.restore-target|цель]], и без поля `targetApplicationRef` целью становится исходное приложение. Раз его нет, первый RestoreJob завершился отказом в ту же секунду, и сообщение прямо говорит, что делать:',
      'Deleting an application takes its volume but not its backups: the Backup objects stay in the customer’s namespace. A restore, however, writes into a [[cozy.restore-target|target]], and without the field `targetApplicationRef` the target is the source application. Since it is gone, the first RestoreJob failed within the same second, and the message says outright what to do:',
    ),
    figure('deleted', DELETED),
    quiz('check-missing', 'cozy.q.c2-rest-missing'),
    text(
      'restore',
      'Поэтому сначала заказывают пустую базу `shop` с прежними значениями: той же мажорной версией PostgreSQL, тем же пресетом и томом не меньше прежнего. Если версия другая, RestoreJob отказывает с причиной `MajorVersionMismatch` и цель не трогает, а том больше прежнего восстановлению не мешает. Пользователей и базы стратегия CloudNativePG при восстановлении заменит теми, что записаны в копии, а размер тома и пресет не хранят ни журнал аудита, ни объект Backup. Их берут из Git клиента или из манифеста, сохранённого до аварии, поэтому манифесты приложений заранее хранят в Git. Когда пустая база перешла в состояние `Ready`, новый RestoreJob очистил её, запустил под полного восстановления и через минуту перешёл в фазу `Succeeded`, а три строки, записанные до копии, вернулись. Причина `RestoreCompletedCredentialsPending` напоминает, что пароли пользователей приложения выставит следующее обновление релиза, поэтому вход пользователем приложения проверяют отдельно:',
      'So first an empty database `shop` is ordered with the same values: the same PostgreSQL major version, the same preset and a volume no smaller than before. If the major version differs, the RestoreJob refuses with the reason `MajorVersionMismatch` and leaves the target untouched; a larger volume does not get in the way. On restore the CloudNativePG strategy replaces users and databases with those recorded in the backup, but neither the audit log nor the Backup object records the volume size or the preset. You take them from the customer’s Git or from a manifest saved before the outage, which is why application manifests belong in Git in advance. Once the empty database was `Ready`, a new RestoreJob purged it, started a full recovery pod and went to `Succeeded` a minute later, and the three rows written before the backup were back. The reason `RestoreCompletedCredentialsPending` reminds you that the next release upgrade sets the application users’ passwords, so logging in as an application user is checked separately:',
    ),
    figure('restored', RESTORED),
    quiz('check-order', 'cozy.q.c2-rest-order'),
    text(
      'pitr',
      'Если данные испортили, а не удалили, Postgres можно вернуть на момент перед ошибкой. Для этого в RestoreJob задают `options.recoveryTime`, а чтобы не трогать работающую базу, целью делают другое приложение полем `targetApplicationRef`. Момент должен попадать в архив WAL: восстановление на время позже последней записи в архив завершилось на платформе Cozystack 1.8.0 фазой `Failed` с причиной `RecoveryTargetUnreachable`. Не подходит и время самой копии из поля `spec.takenAt` объекта Backup. Это начало копии, округлённое вниз до секунды, и оно раньше её настоящего начала, поэтому восстановление на этот момент не нашло базовую копию: кластер базы сообщил «Cluster is unrecoverable and needs manual intervention», а RestoreJob остался в Running без ошибки. Состояние копии вернул момент через несколько секунд после её конца, а восстановление без `recoveryTime` вернуло всё, что успело дойти до архива.',
      'If data was corrupted rather than deleted, Postgres can be taken back to a moment before the mistake. To do this, set `options.recoveryTime` in the RestoreJob, and to leave the running database alone, another application is made the target with the field `targetApplicationRef`. The moment has to fall within the WAL archive: on Cozystack 1.8.0 a restore to a time after the last write to the archive ended in the `Failed` phase with the reason `RecoveryTargetUnreachable`. The time of the backup itself, the field `spec.takenAt` of the Backup object, does not work either. It is the backup’s start rounded down to the second, earlier than its real start, so a restore to that moment found no base backup: the database cluster reported “Cluster is unrecoverable and needs manual intervention”, and the RestoreJob stayed Running with no error. The backup’s state came back with a moment a few seconds after its end, and a restore without `recoveryTime` brought back everything that had reached the archive.',
    ),
    figure('pitr-out', PITR),
    quiz('check-pitr', 'cozy.q.c2-rest-pitr'),
    summary(
      'Копии остаются после удаления приложения, но RestoreJob без `targetApplicationRef` пишет в исходное приложение, и для удалённого он сразу завершается отказом. Удалённую базу заказывают пустой с прежними значениями, ждут, пока она перейдёт в состояние `Ready`, и создают новый RestoreJob, который очищает цель и записывает в неё данные копии, после чего вход пользователем приложения проверяют отдельно. Испорченные данные Postgres возвращают на момент времени полем `options.recoveryTime`, в другое приложение и в пределах архива WAL.',
      'Backups stay after an application is deleted, but a RestoreJob without `targetApplicationRef` writes into the source application and fails at once for a deleted one. You order the deleted database again, empty and with the same values, wait for `Ready` and create a new RestoreJob, which purges the target and loads the backup, after which logging in as an application user is checked separately. Corrupted Postgres data is taken back to a point in time with the field `options.recoveryTime`, into another application and within the WAL archive.',
    ),
  ],
};
