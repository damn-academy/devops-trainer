// Module 6, the lab lesson «Политика копирования для Nordline» (lab
// c2.backup-policy, built by the lab task on the C2 engine). Start: Nordline
// has the Postgres shop, the Redis cache and the machine legacy, no backups.
// Goals: a Plan on cozy-default for each application with the schedule the
// learner converted to UTC from the task («каждую ночь в 02:00 по времени
// клиента, UTC+3»); the first backup of each Succeeded; the learner names what
// Velero saves for the machine and what the Redis strategy saves. Wrong
// paths: a cron in local time (the check compares the next run time);
// backupClassName: default (BackupClassNotFound, immutable, the hint explains
// recreating). C2-DESIGN «Модуль 6»; goldens workshop-2026-12-23/14,
// workshop-labs-2026-12-24/01, stand-c2-2026-12-24/03.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, lab, S, src, text } from '../shared';

export const labBackupPolicy: Lesson = {
  id: `${BLOCK}.lab-backup-policy`,
  block: BLOCK,
  title: bi('Лабораторная работа «Политика копирования для Nordline»', 'Lab: a backup policy for Nordline'),
  summary: bi(
    'Вы настраиваете для Nordline ночные копии базы, кэша и машины в его часовом поясе и проверяете, что первая копия каждого приложения прошла.',
    'You set up nightly backups of Nordline’s database, cache and machine in its time zone and check that the first backup of each application went through.',
  ),
  introduces: [],
  uses: ['cozy.backup-plan', 'cozy.backup-job', 'cozy.backup-class', 'cozy.backup-strategy', 'cozy.velero'],
  tier: 'core',
  // 35 minutes of work plus about 10 minutes of preparation on the course
  // platform (review round 29.12.2026, ПРА-12/1).
  minutes: 45,
  verifiedVersion: VERIFIED,
  sources: src([S.backupClassDefault, S.planController, S.veleroStrategy, S.redisStrategy]),
  sections: [
    text(
      'why',
      'Политику копирования клиент вспоминает в тот день, когда что-то потерял. Если расписание плана записано не в том часовом поясе или план не работает вовсе, это выяснится в тот же день, поэтому платформенная команда проверяет политику сразу: сначала то, что первая копия каждого приложения прошла, а в следующей лабораторной то, что из копии база действительно восстанавливается.',
      'A customer remembers the backup policy on the day they lose something. If a plan is in the wrong time zone or does not work at all, that comes out exactly then, so the platform team checks the policy at once: first that the first backup of each application went through, and in the next lab that a database really comes back from a backup.',
      'hook',
    ),
    text(
      'what',
      'У Nordline есть Postgres `shop`, Redis `cache` и машина `legacy`, а копий нет. Клиент просит копировать всё каждую ночь в 02:00 по своему времени, а его пояс UTC+3. Создайте для каждого приложения план с классом `cozy-default` с расписанием по UTC, добейтесь, чтобы первая копия каждого приложения прошла, и назовите, что сохраняет Velero для машины и что сохраняет стратегия Redis.',
      'Nordline has the Postgres `shop`, the Redis `cache` and the machine `legacy`, and no backups. The customer asks to back up everything every night at 02:00 its local time, and its zone is UTC+3. Create a plan on the class `cozy-default` for each application with a schedule in UTC, get the first backup of each application to go through, and say what Velero saves for the machine and what the Redis strategy saves.',
    ),
    lab('c2.backup-policy'),
    ...after(
      text(
        'saw',
        'Если вы записали расписание по местному времени, проверка сравнила время следующего запуска и показала, что копия пойдёт в 05:00 по времени клиента. Если первая копия была заказана с `backupClassName: default`, вы увидели условие `BackupClassNotFound` и отказ «backupClassName is immutable» при попытке исправить поле, и заказ пришлось пересоздать.',
        'If you wrote the schedule in local time, the check compared the next run time and showed that the backup would start at 05:00 the customer’s time. If the first backup was ordered with `backupClassName: default`, you saw the condition `BackupClassNotFound` and the refusal “backupClassName is immutable” when trying to fix the field, and the order had to be recreated.',
        'review',
      ),
      text(
        'saw-next',
        'Для машины Velero сохраняет её объекты вместе с данными дисков, а стратегия Redis сохраняет снимок RDB в хранилище копий. Статуса у планов нет, поэтому работу политики дальше проверяют по тому, что каждую ночь появляются новые BackupJob в фазе `Succeeded`.',
        'For the machine Velero saves its objects together with the disks’ data, and the Redis strategy saves an RDB snapshot to the backup storage. Plans have no status, so from now on the policy is checked by new BackupJobs in the Succeeded phase appearing every night.',
        'review',
      ),
    ),
  ],
};
