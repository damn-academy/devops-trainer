// Concepts of module 7 «Резервные копии и восстановление»: the WAL archive
// and point-in-time recovery, the BackupClass and its strategies, BackupJob,
// Plan, RestoreJob, Velero and the test restore. Checked on Cozystack 1.8.0:
// golden 11-backup.txt and 09-access-levels.txt, the postgres chart README,
// api/backups/v1alpha1, packages/system/backupstrategy-controller,
// examples/backups/postgres and examples/backups/vmi.

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-app-teams.${introducedIn}`,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M7_CONCEPTS: Concept[] = [
  c('cozy.wal-archive', 'backup-what-where', ['архив журнала WAL', 'WAL archive'], [
    'Архив журнала WAL — копия журнала предзаписи PostgreSQL в объектном хранилище. PostgreSQL сначала записывает каждое изменение в журнал, а плагин barman-cloud оператора CloudNativePG отправляет закрытые сегменты журнала в бакет. Базовая копия вместе с архивом журнала позволяет восстановить базу на любой момент между этой резервной копией и последним сегментом, который уже лежит в бакете.',
    'The WAL archive is a copy of PostgreSQL’s write-ahead log in object storage. PostgreSQL first writes every change to the log, and the barman-cloud plugin of the CloudNativePG operator ships the closed log segments to a bucket. A base backup together with the WAL archive can restore the database to any moment between that backup and the last segment already in the bucket.',
  ], { ru: ['архива журнала', 'архиве журнала', 'архив журнала'], en: ['WAL archiving'] }),
  c('cozy.pitr', 'backup-what-where', ['восстановление на момент времени', 'point-in-time recovery'], [
    'Восстановление на момент времени (point-in-time recovery, PITR) — восстановление базы в состояние на заданную секунду. Оператор берёт последнюю базовую копию до этого момента и проигрывает поверх неё архив журнала WAL до заданного времени; в Cozystack время задают полем `recoveryTime` в RFC 3339. Момент должен лежать между концом базовой копии и последним сегментом журнала в бакете, иначе восстановление завершается с причиной `RecoveryTargetUnreachable`.',
    'Point-in-time recovery (PITR) restores a database to its state at a given second. The operator takes the last base backup before that moment and replays the WAL archive on top of it up to the given time; in Cozystack the time is set in the `recoveryTime` field in RFC 3339. The moment must fall between the end of the base backup and the last log segment in the bucket, or the restore fails with the reason `RecoveryTargetUnreachable`.',
  ], { ru: ['восстановления на момент времени'], en: ['PITR'] }),
  c('cozy.backup-class', 'backup-what-where', ['BackupClass', 'BackupClass'], [
    'BackupClass — объект группы `backups.cozystack.io` на всю платформу, который сопоставляет каждому виду приложения стратегию резервного копирования. Для Postgres он выбирает стратегию CNPG, для VMInstance и VMDisk — Velero, для кластера Kubernetes — снимок его etcd вместе с копией объектов и томов через Velero. Стратегия знает, в какой бакет писать. Классы создаёт администратор платформы, а команда только выбирает класс по имени, например `cozy-default`.',
    'A BackupClass is a platform-wide object of the `backups.cozystack.io` group that maps each kind of application to a backup strategy: Postgres to the CNPG strategy, VMInstance and VMDisk to Velero, and a Kubernetes cluster to a snapshot of its etcd together with a copy of its objects and volumes through Velero. The strategy knows which bucket to write to. The platform administrator creates the classes, and a team only picks a class by name, such as `cozy-default`.',
  ], { en: ['BackupClasses', 'backup class'] }),
  c('cozy.backup-job', 'backup-what-where', ['BackupJob', 'BackupJob'], [
    'BackupJob — разовый заказ резервной копии одного приложения тенанта, в котором указывают ссылку на приложение и имя BackupClass. Фаза нового задания сначала пустая, потом контроллер переводит его в `Running` и в конце в `Succeeded` или `Failed`; фазу `Pending` задание получает, только когда ждёт окончания восстановления того же приложения. Когда копия готова, контроллер создаёт объект Backup с тем же именем, на который потом ссылается восстановление.',
    'A BackupJob is a one-off order for a backup of one tenant application: a reference to the application and the name of a BackupClass. A new job starts with an empty phase, then the controller moves it to `Running` and finally to `Succeeded` or `Failed`; a job gets the `Pending` phase only while it waits for a restore of the same application to finish. When the backup is ready, the controller creates a Backup object of the same name, which a restore later refers to.',
  ], { en: ['BackupJobs'] }),
  c('cozy.backup-plan', 'backup-what-where', ['Plan', 'Plan'], [
    'Plan — расписание резервных копий одного приложения: та же ссылка на приложение и BackupClass, что у BackupJob, и выражение cron в `schedule.cron`. Когда наступает время по расписанию, контроллер сам создаёт новый BackupJob.',
    'A Plan is a backup schedule for one application: the same application reference and BackupClass as a BackupJob, plus a cron expression in `schedule.cron`. When the scheduled time comes, the controller creates a new BackupJob itself.',
  ], { ru: ['Plan', 'расписание резервных копий'], en: ['backup plan'] }),
  c('cozy.restore-job', 'restore-how', ['RestoreJob', 'RestoreJob'], [
    'RestoreJob заказывает восстановление из объекта Backup. Без `targetApplicationRef` данные возвращаются в то же приложение и заменяют текущие. Базу Postgres можно восстановить и в другое приложение того же тенанта, указав его в `targetApplicationRef`, а в `options.recoveryTime` задать момент, на который нужно её восстановить. Машину под другим именем в том же пространстве имён восстановить нельзя: её резервную копию восстанавливают в пространство имён дочернего тенанта через `options.targetNamespace`.',
    'A RestoreJob is an order to restore from a Backup object. Without `targetApplicationRef` the data goes back into the same application and replaces what is there. A Postgres database can also be restored into another application of the same tenant named in `targetApplicationRef`, and `options.recoveryTime` sets the moment to restore it to. A machine cannot be restored under another name in the same namespace: a copy of it is restored into a child tenant’s namespace through `options.targetNamespace`.',
  ], { en: ['RestoreJobs'] }),
  c('cozy.velero', 'backup-what-where', ['Velero', 'Velero'], [
    'Velero — программа резервного копирования ресурсов Kubernetes и их томов. В Cozystack стратегия Velero сохраняет виртуальные машины и их диски: объекты VMInstance и VMDisk вместе с данными томов, которые она переносит из снимков в бакет.',
    'Velero is a backup tool for Kubernetes resources and their volumes. In Cozystack the Velero strategy saves virtual machines and their disks: the VMInstance and VMDisk objects together with the volumes’ data, which it moves from snapshots into the bucket.',
  ]),
  c('cozy.restore-drill', 'backup-check', ['проверочное восстановление', 'test restore'], [
    'Проверочное восстановление — регулярное восстановление последней резервной копии в отдельное приложение с проверкой данных. Копия, которую ни разу не восстанавливали, ничего не обещает: проверочное восстановление показывает, что копия полная, что её можно прочитать и сколько времени займёт восстановление.',
    'A test restore is a regular restore of the latest backup into a separate application, followed by a check of the data. A backup that was never restored promises nothing: a test restore shows that the backup is complete, that it can be read, and how long a restore takes.',
  ], { ru: ['проверочного восстановления', 'проверочное восстановление', 'проверочным восстановлением'], en: ['test restores', 'restore drill'] }),
];
