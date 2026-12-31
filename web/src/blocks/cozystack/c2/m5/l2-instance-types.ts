// Module 5, lesson 2 «Типы экземпляров и пресеты». KubeVirt cluster instance
// types of the package kubevirt-instancetypes (69 types in the series cx1, d1,
// gn1, m1, n1, o1, rt1, u1; purposes from the label instancetype.kubevirt.io/class in
// packages/system/kubevirt-instancetypes/templates/instancetypes.yaml, gn1 from
// templates/extra-instancetypes.yaml (gpus: gpu1); memory from resources goes to
// domain.resources.requests.memory (packages/apps/vm-instance/templates/_helpers.tpl
// virtual-machine.domainResources); u1.medium = 1 CPU, 4Gi: stand-c2-2026-12-24/08;
// templates/instancetypes.yaml, extra-instancetypes.yaml:37–145) and the
// resource presets of cozy-lib (t1, c1, s1, u1, m1 from 1:0.5 to 1:8, nano
// 250m to 4xlarge 32; u1.medium = 2 CPU, 8Gi; «Preset key '…' invalid»;
// legacy names kept as aliases and rewritten by migration 39:
// packages/library/cozy-lib/templates/_resourcepresets.tpl:1–98). A type the
// operator adds is used at once (08: x1.medium in status.instancetypeRef); an
// unknown type fails the VMInstance HelmRelease (08: «Specified instanceType
// does not exist in the cluster: u1.huge»); a VM sized by resources with cpu,
// sockets and memory and an empty instanceType, while a partial resources
// block next to the type fails the render with a message naming the missing
// fields (08).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const TYPES_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-types-u1',
    bi('Nordline заказал машину с `instanceType: u1.medium` и Postgres с `resourcesPreset: u1.medium`. Сколько процессоров получит каждый?', 'Nordline ordered a machine with `instanceType: u1.medium` and a Postgres with `resourcesPreset: u1.medium`. How many CPUs does each get?'),
    options(
      [bi('Машина — 1\u00a0процессор и 4\u00a0ГиБ, Postgres — 2\u00a0процессора и 8\u00a0ГиБ', 'The machine gets 1 CPU and 4\u00a0GiB, the Postgres 2 CPUs and 8\u00a0GiB'), bi('Имена совпадают, но тип экземпляра KubeVirt и пресет `cozy-lib` берутся из разных справочников. Поэтому размер проверяют в том справочнике, к которому относится поле.', 'The names match, but these are different tables: a KubeVirt instance type and a `cozy-lib` preset. So the size is checked in the table the field belongs to.')],
      [bi('И машина, и Postgres получат по 2\u00a0процессора и 8\u00a0ГиБ', 'Both the machine and the Postgres get 2 CPUs and 8\u00a0GiB'), bi('Так размечен пресет приложений. Тип экземпляра машины `u1.medium` на платформе Cozystack 1.8.0 дал 1\u00a0процессор и 4\u00a0ГиБ.', 'That is the application preset. The machine instance type `u1.medium` gave 1 CPU and 4\u00a0GiB on Cozystack 1.8.0.')],
      [bi('И машина, и Postgres получат по 1\u00a0процессору и 4\u00a0ГиБ', 'Both the machine and the Postgres get 1 CPU and 4\u00a0GiB'), bi('Так размечен тип экземпляра KubeVirt, а пресет приложений с тем же именем вдвое больше.', 'That is the KubeVirt instance type, while the application preset of the same name is twice as large.')],
    ),
    ['cozy.instance-type', 'cozy.resources-preset'],
  ),
  mcq(
    'cozy.q.c2-types-unknown',
    bi('Клиент заказал машину с `instanceType: u1.huge`, которого на платформе нет. Что он увидит?', 'A customer ordered a machine with `instanceType: u1.huge`, which the platform does not have. What do they see?'),
    options(
      [bi('Заказ принят, а HelmRelease машины завершился ошибкой «Specified instanceType does not exist in the cluster»', 'The order is accepted, while the machine’s HelmRelease fails with “Specified instanceType does not exist in the cluster”'), bi('cozystack-api типы экземпляров не проверяет. Проверка стоит в чарте `vm-instance`, поэтому отказ виден в HelmRelease и в `READY False` приложения.', 'cozystack-api does not check instance types. The check is in the `vm-instance` chart, so the refusal shows in the HelmRelease and in the application’s `READY False`.')],
      [bi('Ошибку от cozystack-api о неизвестном типе сразу при `kubectl apply`, и заказ не примут', 'An error from cozystack-api about an unknown type right at `kubectl apply`, and the order is refused'), bi('На платформе Cozystack 1.8.0 API принял заказ, и ошибка появилась в HelmRelease через минуту.', 'The API accepted the order on Cozystack 1.8.0, and the error appeared in the HelmRelease a minute later.')],
      [bi('Машину с ближайшим похожим типом, который платформа подберёт вместо `u1.huge`', 'A machine of the nearest similar type, which the platform picks instead of `u1.huge`'), bi('Платформа не подбирает тип за клиента.', 'The platform does not pick a type for the customer.')],
    ),
    ['cozy.cluster-instancetype'],
  ),
  mcq(
    'cozy.q.c2-types-partial',
    bi('Клиент оставил тип по умолчанию и дописал в заказ машины только `resources: {memory: 2Gi}`. Что ответит платформа?', 'A customer kept the default type and added only `resources: {memory: 2Gi}` to a machine order. What does the platform answer?'),
    options(
      [bi('Чарт откажет, и HelmRelease назовёт незаданные поля `resources.cpu` и `resources.sockets`', 'The chart refuses, and the HelmRelease names the unset fields `resources.cpu` and `resources.sockets`'), bi('KubeVirt не принимает машину, у которой есть и тип, и явный размер, поэтому чарт отказывает сразу. Размер по `resources` задают целыми `cpu` и `sockets` вместе с `memory` и пустым `instanceType`.', 'KubeVirt does not accept a machine that has both a type and an explicit size, so the chart refuses at once. To size a machine through `resources`, set whole-number `cpu` and `sockets` together with `memory` and leave `instanceType` empty.')],
      [bi('Машина получит тип `u1.medium`, но с 2\u00a0ГиБ памяти вместо положенных по типу', 'The machine gets the type `u1.medium`, but with 2\u00a0GiB of memory instead of the type’s'), bi('Смешать тип и часть размера нельзя, и чарт это проверяет.', 'A type and part of a size cannot be mixed, and the chart checks this.')],
      [bi('Поле `resources` будет пропущено без ошибки, и машина получит размер типа', 'The field `resources` is skipped without an error, and the machine gets the type’s size'), bi('Чарт не пропускает частичный размер, а отказывает длинным сообщением, которое называет недостающие поля.', 'The chart does not skip a partial size: it refuses with a long message that names the missing fields.')],
    ),
    ['cozy.cluster-instancetype'],
  ),
];

/** stand-c2-2026-12-24/08: the shipped types and one of them. */
const SERIES = `$ kubectl get virtualmachineclusterinstancetypes --no-headers | awk '{print $1}' | sed 's/\\..*//' | sort | uniq -c
     12 cx1
     10 d1
      4 gn1
     10 m1
      6 n1
      9 o1
      8 rt1
     10 u1

$ kubectl get virtualmachineclusterinstancetype u1.medium -o jsonpath='{.spec}{"\\n"}'
{"cpu":{"guest":1},"memory":{"guest":"4Gi"}}`;

/** stand-c2-2026-12-24/08: a type of the platform team's own, used by a machine. */
const OWN = `$ cat it.yaml
apiVersion: instancetype.kubevirt.io/v1beta1
kind: VirtualMachineClusterInstancetype
metadata:
  name: x1.medium
  labels: {instancetype.kubevirt.io/class: general.purpose}
spec:
  cpu: {guest: 3}
  memory: {guest: 6Gi}

$ kubectl apply -f it.yaml
virtualmachineclusterinstancetype.instancetype.kubevirt.io/x1.medium created

$ kubectl get vm -n tenant-root vm-instance-custom -o jsonpath='{.status.instancetypeRef}{"\\n"}'
{"controllerRevisionRef":{"name":"vm-instance-custom-x1.medium-v1beta1-f1322b51-e2a5-4611-b83c-df0fe3b7c8e8-1"},"kind":"VirtualMachineClusterInstancetype","name":"x1.medium"}`;

/** stand-c2-2026-12-24/08: an unknown type, a partial size and a full size. */
const REFUSALS = `$ sleep 60; kubectl get vminstance -n tenant-root
NAME      READY   WORKLOADS   AGE   VERSION
custom    True    False       60s   7a8ac962c5cb
partial   False   <none>      60s   7a8ac962c5cb
sized     True    False       60s   7a8ac962c5cb
unknown   False   <none>      60s   7a8ac962c5cb

$ kubectl get hr -n tenant-root vm-instance-unknown -o jsonpath='{.status.conditions[?(@.type=="Ready")].status} {.status.conditions[?(@.type=="Ready")].message}{"\\n"}'
False Helm install failed for release tenant-root/vm-instance-unknown with chart vm-instance@0.0.0+7a8ac962c5cb: execution error at (vm-instance/templates/vm.yaml:7:6): Specified instanceType does not exist in the cluster: u1.huge

$ kubectl get hr -n tenant-root vm-instance-partial -o jsonpath='{.status.conditions[?(@.type=="Ready")].status} {.status.conditions[?(@.type=="Ready")].message}{"\\n"}'
False Helm install failed for release tenant-root/vm-instance-partial with chart vm-instance@0.0.0+7a8ac962c5cb: execution error at (vm-instance/templates/vm.yaml:5:21): instanceType "u1.medium" cannot be combined with a resources block that sizes the VM only in part. Sizing came from resources.memory, but not from resources.cpu, resources.sockets. resources.cpu and resources.sockets size the VM only when both are set to whole numbers. KubeVirt rejects a VirtualMachine that carries an instancetype matcher together with explicit domain cpu or memory, so either give resources.cpu, resources.sockets and resources.memory values that all size the VM, or clear resources.memory and let the instance type size it.

$ kubectl get vm -n tenant-root -o custom-columns=NAME:.metadata.name,INSTANCETYPE:.spec.instancetype.name,CPU:.spec.template.spec.domain.cpu.cores,SOCKETS:.spec.template.spec.domain.cpu.sockets,MEMORY:.spec.template.spec.domain.memory.guest
NAME                 INSTANCETYPE   CPU      SOCKETS   MEMORY
vm-instance-custom   x1.medium      <none>   <none>    <none>
vm-instance-sized    <none>         2        1         <none>`;

export const instanceTypes: Lesson = {
  id: `${BLOCK}.instance-types`,
  block: BLOCK,
  title: bi('Типы экземпляров машин и пресеты приложений', 'Machine instance types and application presets'),
  summary: bi(
    'Размер машины задаёт тип экземпляра KubeVirt, а размер приложения — пресет `cozy-lib`, и одинаковые имена в них значат разное. Свой тип оператор платформы добавляет объектом VirtualMachineClusterInstancetype. Заказ с несуществующим типом или с частичным размером чарт `vm-instance` отклоняет, и ошибка видна в HelmRelease машины, а полный размер задают через `resources` с пустым типом.',
    'A machine’s size is set by a KubeVirt instance type and an application’s size by a `cozy-lib` preset, and the same names mean different things in them. The platform operator adds a custom type as a VirtualMachineClusterInstancetype object. An unknown type and a partial size fail in the machine’s HelmRelease, and a full size is given through `resources` with an empty type.',
  ),
  introduces: ['cozy.cluster-instancetype'],
  uses: ['cozy.instance-type', 'cozy.resources-preset', 'cozy.vminstance', 'cozy.kubevirt', 'cozy.catalog'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.instancetypes, S.extraInstancetypes, S.presets, S.vmInstanceChart, S.migration39, S.instancetypeDocs]),
  sections: [
    text(
      'hook',
      'Nordline переносит на платформу старый сервер с тремя процессорами и 6\u00a0ГиБ памяти и не находит такого размера в списке машин. Заодно клиент спрашивает, почему его Postgres с пресетом `u1.medium` занял вдвое больше, чем машина `u1.medium`. Оба вопроса касаются справочников размеров, которые ведёт платформенная команда.',
      'Nordline is moving an old server with three CPUs and 6\u00a0GiB of memory to the platform and does not find such a size in the machine list. The customer also asks why its Postgres with the preset `u1.medium` took twice as much as a `u1.medium` machine. Both questions are about the size tables the platform team keeps.',
      'hook',
    ),
    text(
      'two-tables',
      'Справочников два. Размер машины задаёт тип экземпляра KubeVirt: пакет `kubevirt-instancetypes` ставит 69 типов в восьми сериях, и `u1.medium` в нём означает 1\u00a0процессор и 4\u00a0ГиБ. Размер приложения задаёт [пресет](' + c1Link('presets-resources') + ') `resourcesPreset` из библиотеки `cozy-lib`: серии `t1`, `c1`, `s1`, `u1` и `m1` с отношением процессора к памяти от 1:0,5 до 1:8 и размерами от `nano` (250m) до `4xlarge` (32\u00a0процессора), и `u1.medium` здесь означает 2\u00a0процессора и 8\u00a0ГиБ. Неизвестный пресет чарт отклоняет сообщением «Preset key \'…\' invalid», а старые имена без серии, такие как `small`, работают как псевдонимы со своими прежними значениями, и миграция 39 переписывает их на новые.',
      'There are two tables. A machine’s size is set by a KubeVirt instance type: the package `kubevirt-instancetypes` installs 69 types in eight series, and `u1.medium` there means 1 CPU and 4\u00a0GiB. An application’s size is set by the [preset](' + c1Link('presets-resources') + ') `resourcesPreset` of the `cozy-lib` library: the series `t1`, `c1`, `s1`, `u1` and `m1` with a CPU-to-memory ratio from 1:0.5 to 1:8 and sizes from `nano` (250m) to `4xlarge` (32\u00a0CPUs), and `u1.medium` here means 2\u00a0CPUs and 8\u00a0GiB. The chart rejects an unknown preset with the message “Preset key \'…\' invalid”, while old names without a series, such as `small`, work as aliases with their former values, and migration 39 rewrites them to the new ones.',
    ),
    figure('series', SERIES),
    text(
      'series-classes',
      'Назначение серии записано в метке `instancetype.kubevirt.io/class` каждого типа. Серия `u1` общего назначения, и машины клиентов обычно заказывают в ней. Серия `o1` перепродаёт память гостя, `m1` рассчитана на нагрузку с большой памятью, `cx1` даёт машине выделенные процессоры для вычислений, `d1` тоже даёт выделенные процессоры, `n1` предназначена для сетевых функций, а `rt1` — для задач реального времени. Четыре типа `gn1` с видеокартой NVIDIA пакет платформы добавляет отдельно, и они помечены устаревшими меткой `instancetype.kubevirt.io/deprecated`.',
      'The purpose of a series is written in the label `instancetype.kubevirt.io/class` of every type. The series `u1` is general purpose, and customers’ machines are usually ordered in it. The series `o1` overcommits the guest’s memory, `m1` is meant for memory-heavy workloads, `cx1` gives a machine dedicated CPUs for computing, `d1` gives dedicated CPUs too, `n1` is meant for network functions, and `rt1` for real-time tasks. The four `gn1` types with an NVIDIA GPU are added by the platform package separately, and they are marked deprecated with the label `instancetype.kubevirt.io/deprecated`.',
    ),
    quiz('check-tables', 'cozy.q.c2-types-u1'),
    text(
      'own',
      'Размер, которого нет в списке, оператор платформы добавляет сам [[cozy.cluster-instancetype|типом экземпляра кластера]], объектом VirtualMachineClusterInstancetype. Тип уровня кластера виден во всех тенантах, и машина с ним сразу получает ссылку на него в `status.instancetypeRef`. На платформе Cozystack 1.8.0 тип `x1.medium` на 3\u00a0процессора и 6\u00a0ГиБ заработал сразу, и ничего перезапускать не пришлось:',
      'When a size is missing from the list, the platform operator adds it as a [[cozy.cluster-instancetype|cluster instance type]], a VirtualMachineClusterInstancetype object. A cluster-wide type is visible in every tenant, and a machine with it gets a reference to it in `status.instancetypeRef` at once. On Cozystack 1.8.0 the type `x1.medium` of 3\u00a0CPUs and 6\u00a0GiB worked without restarting anything:',
    ),
    figure('own-out', OWN),
    text(
      'refusals',
      'Тип экземпляра cozystack-api не проверяет, поэтому заказ с несуществующим типом принимается, а отказ появляется позже в HelmRelease машины. Размер можно задать и без типа, полем `resources` с целыми `cpu` и `sockets` вместе с `memory` и пустым `instanceType`. Частичный блок `resources` рядом с типом чарт `vm-instance` отклоняет, потому что KubeVirt не принимает машину, у которой есть и тип, и явный размер. Сообщение длинное, но называет, каких полей не хватает:',
      'cozystack-api does not check the instance type, so an order with an unknown type is accepted, and the refusal appears later in the machine’s HelmRelease. A size can also be given without a type, with the field `resources` holding whole `cpu` and `sockets` together with `memory` and an empty `instanceType`. The `vm-instance` chart rejects a partial `resources` block next to a type, because KubeVirt does not accept a machine that has both a type and an explicit size. The message is long but names the missing fields:',
    ),
    figure('refusals-out', REFUSALS),
    text(
      'sized-memory',
      'Столбец MEMORY у машины `sized` пуст, хотя память ей задана: чарт `vm-instance` пишет память из `resources` не в `domain.memory.guest`, который читает этот вывод, а в `domain.resources.requests.memory` машины. Размер такой машины показывает `kubectl get vm -n tenant-root vm-instance-sized -o jsonpath=\'{.spec.template.spec.domain.resources}\'`.',
      'The MEMORY column of the machine `sized` is empty, although it was given memory: the `vm-instance` chart writes the memory from `resources` not into `domain.memory.guest`, which this output reads, but into the machine’s `domain.resources.requests.memory`. The size of such a machine is shown by `kubectl get vm -n tenant-root vm-instance-sized -o jsonpath=\'{.spec.template.spec.domain.resources}\'`.',
    ),
    quiz('check-refusals', 'cozy.q.c2-types-unknown', 'cozy.q.c2-types-partial'),
    summary(
      'Размер машин задают типами экземпляров KubeVirt, а размер приложений — пресетами `cozy-lib`, и одно и то же имя `u1.medium` означает в справочнике машин 1\u00a0процессор, а в справочнике приложений 2\u00a0процессора. Свой размер оператор платформы добавляет объектом VirtualMachineClusterInstancetype, и машина использует его сразу. Несуществующий тип и частичный блок `resources` рядом с типом отклоняет чарт `vm-instance` в HelmRelease машины, а полный размер задают через `resources` с целыми `cpu`, `sockets`, `memory` и пустым `instanceType`.',
      'Machines are measured by KubeVirt instance types and applications by `cozy-lib` presets, and the same name `u1.medium` means 1\u00a0CPU in the machine table and 2\u00a0CPUs in the application table. The platform operator adds a custom size as a VirtualMachineClusterInstancetype object, and a machine uses it at once. An unknown type and a partial `resources` block next to a type are rejected by the `vm-instance` chart in the machine’s HelmRelease, and a full size is given through `resources` with whole `cpu`, `sockets`, `memory` and an empty `instanceType`.',
    ),
  ],
};
