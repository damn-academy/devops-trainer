// Concepts of module 8 «Виртуальные машины для сервиса»: the default image
// collection, cloud-init, the external address of a machine with its two
// modes, KubeVirt's LiveUpdate rollout and the RestartRequired condition.
// Checked on Cozystack 1.8.0: packages/system/vm-default-images/values.yaml,
// the live stand of goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt
// (memory up and down by migration between the boot size and maxGuest),
// packages/apps/vm-disk and vm-instance (values, templates/service.yaml),
// packages/system/kubevirt/templates/kubevirt-cr.yaml (vmRolloutStrategy:
// LiveUpdate), golden 07-vm.txt, golden 09-access-levels.txt (the restart
// subresource for use, admin and super-admin) and screenshot 04 (Start,
// Restart, Stop in the console).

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

export const M8_CONCEPTS: Concept[] = [
  c('cozy.vm-image-collection', 'vm-legacy', ['коллекция образов', 'image collection'], [
    'Коллекция образов — готовые системные диски популярных дистрибутивов Linux, которые администратор платформы загружает один раз в пространство имён `cozy-public`. Диск VMDisk с полем `source.image.name`, например `ubuntu-24.04` или `rocky-9`, получает копию такого образа за секунды, без скачивания из интернета. Образы занимают 20 ГиБ, поэтому диск из коллекции не может быть меньше.',
    'The image collection is a set of prebuilt system disks of popular Linux distributions that the platform administrator loads once into the `cozy-public` namespace. A VMDisk with the `source.image.name` field, such as `ubuntu-24.04` or `rocky-9`, gets a copy of such an image within seconds, with no download from the internet. The images take 20 GiB, so a disk from the collection cannot be smaller.',
  ], { ru: ['коллекции образов', 'коллекцию образов', 'коллекцией образов'], en: ['default images'] }),
  c('cozy.cloud-init', 'vm-legacy', ['cloud-init', 'cloud-init'], [
    'cloud-init — программа, которая при первом запуске гостевой системы настраивает её по описанию в формате `#cloud-config`: создаёт пользователей, записывает файлы, выполняет команды. В Cozystack это описание передают полем `cloudInit` машины VMInstance, а ключи SSH — полем `sshKeys`. Описание применяется один раз на машину; поле `cloudInitSeed` меняет идентификатор машины, и тогда гостевая система применяет описание заново.',
    'cloud-init is a program that sets up a guest system on its first boot from a description in `#cloud-config` format: it creates users, writes files and runs commands. In Cozystack this description is passed in the `cloudInit` field of a VMInstance, and SSH keys in the `sshKeys` field. The description is applied once per machine; the `cloudInitSeed` field changes the machine’s instance ID, and then the guest applies the description again.',
  ]),
  c('cozy.vm-external', 'vm-changes', ['внешний адрес машины', 'external address of a machine'], [
    'Внешний адрес машины — адрес из пула MetalLB, по которому машина доступна снаружи кластера. Его включает поле `external: true` у VMInstance: чарт создаёт Service `vm-instance-<имя>` типа LoadBalancer. В режиме `PortList` (по умолчанию) снаружи проходят только порты из `externalPorts`, по умолчанию 22, а в режиме `WholeIP` машине отдаётся весь адрес со всеми портами.',
    'The external address of a machine is an address from the MetalLB pool that reaches the machine from outside the cluster. It is turned on by `external: true` on a VMInstance: the chart creates a `vm-instance-<name>` Service of type LoadBalancer. In `PortList` mode (the default) only the ports listed in `externalPorts` get through from outside, 22 by default, while `WholeIP` mode gives the machine the whole address with every port.',
  ], { ru: ['внешнего адреса машины', 'внешний адрес', 'внешнего адреса'], en: ['external address', 'externalPorts'] }),
  c('cozy.live-update', 'vm-changes', ['LiveUpdate', 'LiveUpdate'], [
    'LiveUpdate — режим KubeVirt, в котором часть изменений машины доходит до работающей машины без перезапуска. Cozystack включает его для всей платформы. Память KubeVirt на ходу и увеличивает, и уменьшает, а процессоры добавляет: он создаёт под нового размера и переносит туда машину живой миграцией, поэтому на время переезда нужно место для второго пода на узле и в квоте тенанта. Память меняется так только между размером при загрузке и потолком `maxGuest`, вчетверо бо́льшим, и не ниже 1 ГиБ, а гостевая система видит её, если в её ядре есть драйвер `virtio_mem`. Память за этими границами, смена дисков и `cloudInitSeed` требуют перезапуска.',
    'LiveUpdate is a KubeVirt mode in which some changes to a machine reach the running machine without a restart. Cozystack turns it on for the whole platform. KubeVirt both raises and lowers memory on the fly and adds CPUs: it creates a pod of the new size and moves the machine there by live migration, so during the move a second pod needs room on a node and in the tenant’s quota. Memory changes this way only between the boot size and the ceiling `maxGuest`, four times larger, and never below 1 GiB, and the guest sees it if its kernel has the `virtio_mem` driver. Memory beyond these bounds, changing disks and `cloudInitSeed` need a restart.',
  ]),
  c('cozy.restart-required', 'vm-changes', ['RestartRequired', 'RestartRequired'], [
    'RestartRequired — условие машины KubeVirt, которое говорит, что изменение принято, но до работающей машины дойдёт только после перезапуска. Его сообщение объясняет причину, например «a non-live-updatable field was changed in the template spec». Перезапускают машину кнопкой «Restart» в консоли или командой `virtctl restart`, и это разрешено уже уровню доступа `use`. Тот же результат даёт смена `runStrategy` на `Halted` и обратно на `Always`, но это изменение приложения, и его может сделать только уровень `admin` и выше.',
    'RestartRequired is a condition of a KubeVirt machine saying a change was accepted but will reach the running machine only after a restart. Its message explains why, for example "a non-live-updatable field was changed in the template spec". A machine is restarted with the Restart button in the console or with `virtctl restart`, which the `use` access level is already allowed to do. Setting `runStrategy` to `Halted` and back to `Always` has the same effect, but that changes the application, which only `admin` and above may do.',
  ]),
];
