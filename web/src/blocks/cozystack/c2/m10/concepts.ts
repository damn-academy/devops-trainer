// Concepts of module 10 «Машины клиентов» of course C2: the migration object,
// the eviction strategy of the platform, the eviction webhook of KubeVirt and
// the machine preference. Checked on Cozystack 1.8.0 with KubeVirt v1.9.0
// (stand-c2-2026-12-24/05; stand-luks-2026-12-24/05-drain-quota-migration.txt;
// packages/system/kubevirt/templates/kubevirt-cr.yaml:129, :134–142;
// packages/apps/kubernetes-nodes/templates/nodegroup.yaml:739 (External);
// docs v1.8 operations/cluster/upgrade-to-v1.7.md:216 (a VM on a node-bound disk stays down);
// kubevirt pkg/virt-api/webhooks/validating-webhook/admitters/pod-eviction-admitter.go:127–183;
// packages/system/kubevirt-instancetypes/templates/preferences.yaml).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M10_CONCEPTS: Concept[] = [
  c('cozy.vmim', 'vm-migration', ['VirtualMachineInstanceMigration', 'VirtualMachineInstanceMigration'], [
    'VirtualMachineInstanceMigration — объект KubeVirt, который заказывает перенос работающей машины на другой узел живой миграцией. Его фаза идёт от Pending через Scheduling и Running к Succeeded, а узлы источника и назначения, время и режим копирования записываются в `status.migrationState` машины. На платформе создать его может только платформенная команда.',
    'VirtualMachineInstanceMigration is a KubeVirt object that orders a running machine to move to another node by live migration. Its phase goes from Pending through Scheduling and Running to Succeeded, and the source and target nodes, the timing and the copy mode are recorded in the machine’s `status.migrationState`. On the platform only the platform team can create it.',
  ], { ru: ['VirtualMachineInstanceMigration'], en: ['migration object'] }),
  c('cozy.eviction-strategy', 'node-maintenance', ['стратегия вытеснения машин', 'VM eviction strategy'], [
    'Стратегия вытеснения говорит KubeVirt, что делать с машиной, когда её под virt-launcher вытесняют с узла. Машинам приложения VMInstance платформа задаёт `LiveMigrateIfPossible`: машина, которая может переехать, переезжает живой миграцией, а машина, которая не может, вытесняется, останавливается и запускается снова по своему `runStrategy` там, где доступен её том. Заявки дисков VMDisk открыты в режиме ReadWriteMany в любом классе, поэтому машины VMInstance при освобождении узла переезжают. Рабочим узлам кластеров Kubernetes клиентов чарт группы узлов задаёт стратегию `External`, и их при освобождении узла заменяет Cluster API.',
    'The eviction strategy tells KubeVirt what to do with a machine when its virt-launcher pod is evicted from a node. The platform gives the machines of the VMInstance application `LiveMigrateIfPossible`: a machine that can move is moved by live migration, and a machine that cannot is evicted, stops and starts again according to its `runStrategy` wherever its volume is reachable. VMDisk claims are ReadWriteMany in every class, so VMInstance machines move when a node is freed. The workers of customers’ Kubernetes clusters get the `External` strategy from the node group chart, and Cluster API replaces them when a node is freed.',
  ], { ru: ['стратегии вытеснения', 'стратегию вытеснения', 'стратегия вытеснения'], en: ['eviction strategies'] }),
  c('cozy.eviction-interceptor', 'node-maintenance', ['проверка вытеснения KubeVirt (admission webhook)', 'KubeVirt eviction webhook'], [
    'Проверкой вытеснения KubeVirt называют admission webhook `virt-launcher-eviction-interceptor.kubevirt.io`, который перехватывает запрос на вытеснение пода virt-launcher. Для машины, которая может переехать, проверка отказывает в вытеснении и вместо него заказывает перенос, поэтому `kubectl drain` печатает отказ за отказом, пока миграция не завершится. Для машины, которая переехать не может, проверка пропускает вытеснение.',
    'The eviction webhook `virt-launcher-eviction-interceptor.kubevirt.io` intercepts an eviction request for a virt-launcher pod. For a machine that can move it refuses the eviction and orders a migration instead, so `kubectl drain` prints refusal after refusal until the migration is done. For a machine that cannot move it lets the eviction through.',
  ], { ru: ['проверки вытеснения', 'проверку вытеснения', 'проверкой вытеснения', 'проверка вытеснения'], en: ['eviction interceptor'] }),
  c('cozy.vm-preference', 'vm-preferences', ['предпочтение машины', 'machine preference'], [
    'Предпочтение — объект KubeVirt VirtualMachineClusterPreference с настройками под гостевую систему: шина дисков, модель сетевой карты, часы, прошивка, TPM и минимальные процессор и память. Поле `instanceProfile` приложения VMInstance называет предпочтение по имени, а платформа ставит 54 таких объекта из проекта common-instancetypes.',
    'A preference is a KubeVirt VirtualMachineClusterPreference object with settings for the guest system: the disk bus, the network card model, the clock, the firmware, the TPM and the minimum CPU and memory. The `instanceProfile` field of the VMInstance application names a preference, and the platform installs 54 such objects from the common-instancetypes project.',
  ], { ru: ['предпочтения машины', 'предпочтение машины', 'предпочтений'], en: ['machine preferences', 'preferences'] }),
];
