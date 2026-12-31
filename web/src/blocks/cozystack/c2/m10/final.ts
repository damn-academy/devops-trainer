// Module 10, the final lesson: a recap and the module test. Outputs are those
// of stand-c2-2026-12-24/05 and stand-luks-2026-12-24/05-drain-quota-migration.txt;
// the machine that cannot move follows the KubeVirt v1.9.0 code
// (pod-eviction-admitter.go:152–162); a VMDisk claim is ReadWriteMany in every
// class, and a machine with a disk in `local` never starts (stand-c2-2026-12-30/12-vm-local-disk.txt).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, src, text } from '../shared';
import { OPS } from '../sources-ops';

/** stand-luks-2026-12-24/05: the migration KubeVirt ordered during the drain. */
const PENDING = `$ kubectl get vmim -n tenant-academy -o jsonpath='{range .items[*]}{.metadata.name} {.status.phase} {range .status.conditions[*]}{.type}={.status} {end}{"\\n"}{end}'
kubevirt-evacuation-fkjg5 Pending migrationRejectedByResourceQuota=True `;

export const M10_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-m10f-bug',
    kind: 'bugfind',
    prompt: bi('Этот объект должен перенести машину `legacy` клиента Nordline на другой узел. Найдите строку с ошибкой.', 'This object should move Nordline’s machine `legacy` to another node. Find the line with the mistake.'),
    lang: 'yaml',
    code: `apiVersion: kubevirt.io/v1
kind: VirtualMachineInstanceMigration
metadata: {name: legacy-move-2, namespace: tenant-vellum-nordline}
spec:
  vmiName: legacy`,
    bug: [5],
    why: {
      5: bi('Поле называет экземпляр VirtualMachineInstance, а у VMInstance `legacy` он называется `vm-instance-legacy`.', 'The field names the VirtualMachineInstance, and for the VMInstance `legacy` it is called `vm-instance-legacy`.'),
      2: bi('Перенос заказывают объектом VirtualMachineInstanceMigration, и строка верна.', 'A move is ordered with a VirtualMachineInstanceMigration object, so this line is correct.'),
      3: bi('Объект миграции лежит в пространстве имён машины, здесь это тенант Nordline.', 'The migration object lives in the machine’s namespace, here Nordline’s tenant.'),
    },
    concepts: ['cozy.vmim'],
  },
  mcq(
    'cozy.q.c2-m10f-pending',
    bi(`Drain узла завершился по истечении времени ожидания, и оператор платформы видит этот объект. Что делать?\n\n\`\`\`\n${PENDING}\n\`\`\``, `The node drain timed out, and the platform operator sees this object. What next?\n\n\`\`\`\n${PENDING}\n\`\`\``),
    options(
      [bi('Освободить в квоте клиента место на целый под машины, и миграция завершится сама', 'Free room for a whole machine pod in the customer’s quota, and the migration finishes by itself'), bi('Миграция ждёт, пока под назначения поместится в квоту, и не исчезает, когда у drain истекает время ожидания. На платформе Cozystack 1.8.0 она завершилась через несколько секунд после того, как квоту увеличили.', 'The migration waits until the target pod fits into the quota and does not disappear after the drain’s timeout. On Cozystack 1.8.0 it finished a few seconds after the quota was raised.')],
      [bi('Удалить зависшую миграцию и повторить drain с ключом `--disable-eviction`, чтобы обойти проверку вытеснения', 'Delete the stuck migration and repeat the drain with `--disable-eviction` so that it bypasses the webhook'), bi('Этот ключ удаляет поды в обход вытеснения, и машина остановится вместо переноса.', 'That flag deletes pods instead of evicting them, and the machine stops instead of moving.')],
      [bi('Создать PodDisruptionBudget для машины', 'Create a PodDisruptionBudget for the machine'), bi('PodDisruptionBudget не добавит места в квоте, а поду назначения не хватает как раз места.', 'A PodDisruptionBudget adds no room in the quota, and room is what the target pod lacks.')],
    ),
    ['cozy.vmim', 'cozy.eviction-interceptor'],
  ),
  {
    id: 'cozy.q.c2-m10f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку фазы объекта миграции, которые платформа Cozystack 1.8.0 показала при переносе машины `legacy`.', 'Put in order the phases of the migration object that Cozystack 1.8.0 showed while moving the machine `legacy`.'),
    steps: [
      { id: 'pending', text: bi('Pending, второй под virt-launcher ещё без узла', 'Pending, the second virt-launcher pod has no node yet') },
      { id: 'scheduling', text: bi('Scheduling, второй под создаётся на узле назначения', 'Scheduling, the second pod is being created on the target node') },
      { id: 'running', text: bi('Running, оба пода работают, память копируется', 'Running, both pods run, the memory is being copied') },
      { id: 'succeeded', text: bi('Succeeded, машина работает на новом узле', 'Succeeded, the machine runs on the new node') },
    ],
    explain: bi('От заказа до Succeeded прошло 16\u00a0секунд, а копирование памяти заняло две из них.', 'From the order to Succeeded took 16 seconds, two of which went to copying the memory.'),
    concepts: ['cozy.vmim'],
  },
  {
    id: 'cozy.q.c2-m10f-match',
    kind: 'match',
    prompt: bi('Сопоставьте действие оператора платформы с тем, что случится с переносимой машиной клиента.', 'Match each action of the platform operator with what happens to a customer’s movable machine.'),
    pairs: [
      { id: 'drain', left: bi('`kubectl drain` узла', '`kubectl drain` of the node'), right: bi('машина переезжает живой миграцией', 'the machine live-migrates') },
      { id: 'delete', left: bi('удаление пода virt-launcher', 'deleting the virt-launcher pod'), right: bi('машина останавливается и запускается заново', 'the machine stops and starts again') },
      { id: 'disable', left: bi('`kubectl drain --disable-eviction`', '`kubectl drain --disable-eviction`'), right: bi('поды удаляются в обход проверки вытеснения, машины останавливаются', 'the pods are deleted, bypassing the webhook, and the machines stop') },
      { id: 'vmim', left: bi('VirtualMachineInstanceMigration', 'VirtualMachineInstanceMigration'), right: bi('машина переезжает, узел остаётся открытым', 'the machine moves, the node stays open') },
    ],
    explain: bi('Без остановки машину переносят только вытеснение, которое проверка KubeVirt превращает в перенос, и ручная миграция.', 'Only an eviction through the webhook and a manual migration move a machine without stopping it.'),
    concepts: ['cozy.eviction-interceptor', 'cozy.vmim'],
  },
  {
    id: 'cozy.q.c2-m10f-fill',
    kind: 'fill-command',
    prompt: bi('Работы на узле `srv2` закончены. Допишите команду, которая снова откроет узел для подов.', 'The work on the node `srv2` is finished. Complete the command that lets pods land on the node again.'),
    template: 'kubectl ___ srv2',
    answers: ['uncordon'],
    misconceptions: [
      { match: '^\\s*cordon', why: bi('`cordon` закрывает узел для новых подов, а открывает его `uncordon`.', '`cordon` stops new pods from landing on the node, while `uncordon` lets them land again.') },
      { match: '^\\s*drain', why: bi('`drain` освобождает узел, а после работ узел нужно открыть.', '`drain` frees the node, and after the work the node has to be opened.') },
    ],
    explain: bi('Без этой команды скедулер так и не будет ставить поды на `srv2`.', 'Without this command the scheduler never puts pods on `srv2` again.'),
    concepts: ['k8s.drain'],
  },
  {
    id: 'cozy.q.c2-m10f-signs',
    kind: 'multi',
    prompt: bi('Какие утверждения о машинах клиентов на Cozystack 1.8.0 верны?', 'Which statements about customers’ machines on Cozystack 1.8.0 are true?'),
    options: [
      { id: 'team', text: bi('переносить машины клиентов может только платформенная команда', 'only the platform team can move customers’ machines'), correct: true, why: bi('Ни `admin`, ни `super-admin` тенанта не могут создать объект миграции.', 'Neither `admin` nor `super-admin` of a tenant can create a migration object.') },
      { id: 'room', text: bi('для переноса в квоте клиента нужно место на целый под машины', 'a move needs room for a whole machine pod in the customer’s quota'), correct: true, why: bi('Под назначения просит столько же, сколько исходный, и оба работают одновременно.', 'The target pod requests as much as the source pod, and both run at once.') },
      { id: 'rwx', text: bi('заявка диска VMDisk открыта в режиме ReadWriteMany в любом классе', 'a VMDisk claim is ReadWriteMany in every class'), correct: true, why: bi('Чарт `vm-disk` режима доступа не задаёт, и CDI берёт из StorageProfile LINSTOR набор ReadWriteMany. В классе `local` такая заявка тома не получает, и машина не запускается.', 'The `vm-disk` chart sets no access mode, and CDI takes the ReadWriteMany set from the LINSTOR StorageProfile. In the `local` class such a claim gets no volume, and the machine does not start.') },
      { id: 'pdb', text: bi('у каждой машины есть PodDisruptionBudget', 'every machine has a PodDisruptionBudget'), why: bi('У машин на платформе PodDisruptionBudget нет.', 'Machines on the platform have no PodDisruptionBudget.') },
      { id: 'syncfailed', text: bi('предупреждение `SyncFailed` при переносе означает сбой', 'a `SyncFailed` warning during a move means a failure'), why: bi('Два таких предупреждения входят в обычную передачу машины между подами.', 'Two such warnings belong to the normal handover of a machine between pods.') },
    ],
    concepts: ['cozy.vmim', 'cozy.eviction-strategy'],
  },
  mcq(
    'cozy.q.c2-m10f-pref',
    bi('Машина Nordline с `instanceProfile: windows.11` не запускается на типе `u1.small` с одним процессором. Почему?', 'Nordline’s machine with `instanceProfile: windows.11` does not start on the `u1.small` type with one CPU. Why?'),
    options(
      [bi('Предпочтение требует не меньше двух процессоров и 4\u00a0ГиБ памяти', 'The preference requires at least two CPUs and 4 GiB of memory'), bi('Требования к машине записаны в самом предпочтении, и тип экземпляра должен им удовлетворять.', 'The machine requirements are written in the preference itself, and the instance type has to meet them.')],
      [bi('Windows на платформе не поддерживается ни в одном типе и ни в одном предпочтении', 'Windows is not supported on the platform, in any instance type or preference'), bi('Для Windows есть двадцать предпочтений, и машина с Windows заказывается обычным VMInstance.', 'There are twenty Windows preferences, and a Windows machine is ordered as an ordinary VMInstance.')],
      [bi('Для Windows нужен вариант `.virtio`', 'Windows needs the `.virtio` variant'), bi('Вариант `.virtio` меняет устройства, а требования к процессору и памяти у пары одинаковые.', 'The `.virtio` variant changes the devices, while the pair’s CPU and memory requirements are the same.')],
    ),
    ['cozy.vm-preference'],
  ),
];

export const m10Final: Lesson = {
  id: `${BLOCK}.m10-final`,
  block: BLOCK,
  title: finalTitle(10),
  summary: bi('Тест модуля проверяет, как платформенная команда переносит машины клиентов, освобождает узел, находит машину, которая не переехала, и выбирает предпочтения машин.', 'The module quiz checks how the platform team moves customers’ machines, frees a node, finds a machine that did not move and picks machine preferences.'),
  introduces: [],
  uses: ['cozy.vmim', 'cozy.eviction-strategy', 'cozy.eviction-interceptor', 'cozy.vm-preference', 'cozy.live-migration', 'k8s.drain'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([OPS.kubevirtMigration, OPS.kubevirtCr, OPS.evictionAdmitter, OPS.preferences]),
  sections: [
    text(
      'recap',
      'В этом модуле вы работали с машинами клиентов. Переносит их платформенная команда объектом VirtualMachineInstanceMigration, а результат читает в `migrationState`. При освобождении узла проверка вытеснения KubeVirt превращает вытеснение переносимой машины в перенос, и если перенос не идёт, причину показывают объект миграции и события, например нехватка квоты на под назначения. Машина, которая переехать не может, вытесняется и запускается снова, а машина с диском в классе `local` на Cozystack 1.8.0 не запускается вовсе, и это видно по WORKLOADS False при READY True; drain задерживают и бюджеты первичных экземпляров баз. Предпочтение машины задаёт настройки под её гостевую систему.',
      'In this module you worked with customers’ machines. The platform team moves them with a VirtualMachineInstanceMigration object and reads the result in `migrationState`. While a node is freed, the KubeVirt eviction webhook turns the eviction of a movable machine into a move, and if the move does not proceed, the cause is shown by the migration object and the events, such as a lack of quota for the target pod. A machine that cannot move is evicted and started again, while a machine with a disk in the `local` class does not start at all on Cozystack 1.8.0, which shows as WORKLOADS False with READY True; the PodDisruptionBudgets of database primaries also hold up the drain. A machine’s preference sets the settings for its guest system.',
      'review',
    ),
    moduleQuiz(10, M10_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, посмотрите на машины своей платформы. Сколько из них не может переехать, и знают ли их владельцы, что такая машина перезапустится? Нет ли среди заказанных машин таких, у которых READY True, а WORKLOADS False? Хватит ли клиентам квоты на под назначения? В следующем модуле вы соберёте всё пройденное в метод разбора обращений клиентов.',
      'Before you go on, look at the machines of your own platform. How many of them cannot move, and do their owners know such a machine will restart? Are there machines among the orders that show READY True but WORKLOADS False? Do customers have enough quota for the target pod? In the next module you will gather everything covered so far into a method for working customers’ tickets.',
      'review',
    ),
  ],
};
