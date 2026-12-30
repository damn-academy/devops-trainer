// Concepts of module 6 «Резервные копии как услуга» of course C2: the backup
// strategy behind a route of a BackupClass, the target of a restore and the
// tenant boundary of a restore. Checked on Cozystack 1.8.0
// (stand-c2-2026-12-24/03; api/backups/v1alpha1/backupclass_types.go:49–75;
// internal/backupcontroller/velerostrategy_controller.go:653–668).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M6_CONCEPTS: Concept[] = [
  c('cozy.backup-strategy', 'backup-class', ['стратегия резервного копирования', 'backup strategy'], [
    'Стратегия резервного копирования — объект группы `strategy.backups.cozystack.io` (`CNPG` для CloudNativePG, Velero, Redis, Kafka и другие), который знает, как сохранить и восстановить приложения одного вида. Класс BackupClass связывает вид приложения со стратегией, а у вида без маршрута в классе стратегии нет, и копию с этим классом сделать нечем.',
    'A backup strategy is an object of the `strategy.backups.cozystack.io` group (`CNPG` for CloudNativePG, Velero, Redis, Kafka and others) that knows how to save and restore applications of one kind. A BackupClass ties an application kind to a strategy, while a kind without a route in the class has no strategy, and nothing can make a backup of it with that class.',
  ], { ru: ['стратегии резервного копирования', 'стратегию резервного копирования', 'стратегией'], en: ['backup strategies'] }),
  c('cozy.restore-target', 'restore-deleted', ['цель восстановления', 'restore target'], [
    'Целью восстановления называют приложение, в которое RestoreJob записывает копию. Без `targetApplicationRef` целью становится исходное приложение, и оно должно существовать: копию удалённой базы восстанавливают, заказав пустую базу с прежними значениями и дождавшись её готовности. Восстановление очищает цель и записывает в неё данные из копии.',
    'The restore target is the application into which a RestoreJob writes the backup. Without `targetApplicationRef` the target is the source application, and it must exist: the backup of a deleted database is restored by ordering an empty database with the same values and waiting until it is ready. The restore purges the target and loads the backup’s data into it.',
  ], { ru: ['цели восстановления', 'цель восстановления'], en: ['restore targets'] }),
  c('cozy.tenant-restore-boundary', 'restore-other-tenant', ['граница тенанта при восстановлении', 'tenant boundary of a restore'], [
    'Граница тенанта при восстановлении — правило стратегии Velero, по которому копию можно восстановить полем `options.targetNamespace` только в пространство имён того же тенанта или его потомков. Восстановление в соседний или родительский тенант завершается отказом «a cross-tenant restore is not allowed».',
    'The tenant boundary of a restore is the Velero strategy’s rule under which a backup can be restored with the field `options.targetNamespace` only into a namespace of the same tenant or of its descendants. A restore into a sibling or parent tenant fails with the refusal “a cross-tenant restore is not allowed”.',
  ], { ru: ['границы тенанта', 'границу тенанта'], en: ['cross-tenant restore'] }),
];
