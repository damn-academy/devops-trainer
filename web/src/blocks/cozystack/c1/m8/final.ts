// Module 8, the final lesson: a recap and the module test (disks and their
// sources, cloud-init and cloudInitSeed, LiveUpdate and RestartRequired, the
// external address, reading golden 07-vm.txt). The golden item starts from
// the VMI line of golden 07 (Running … 2Gi) and gives in its prompt what the
// answer rests on: the VMI condition LiveMigratable=False and the KubeVirt
// v1.9.0 message «memory updated in template spec. Memory-hotplug is only
// available for migratable VMs» (pkg/virt-controller/watch/vm/vm.go), so the
// answer follows from the lesson vm-changes. The type change itself is not
// recorded on 1.8.0.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, finalTitle, mcq, moduleQuiz, options, src, text } from '../m7/shared';

export const M8_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m8f-sources',
    kind: 'match',
    prompt: bi('Сопоставьте диск машины с тем, как его заказать.', 'Match each machine disk with how to order it.'),
    pairs: [
      { id: 'image', left: bi('системный диск с Rocky Linux 9 из коллекции', 'a system disk with Rocky Linux 9 from the collection'), right: '`source.image.name: rocky-9`' },
      { id: 'empty', left: bi('пустой диск под данные программы', 'an empty disk for the program’s data'), right: bi('без `source`, только `storage`', 'no `source`, only `storage`') },
      { id: 'clone', left: bi('копия уже настроенного диска `system`', 'a copy of the already set-up disk `system`'), right: '`source.disk.name: system`' },
      { id: 'http', left: bi('образ поставщика по ссылке', 'a vendor image from a link'), right: '`source.http.url`' },
    ],
    explain: bi('Источник диска задаёт, чем CDI наполнит том при создании, а дальше диск с источником больше не связан.', 'A disk’s source sets what CDI fills the volume with on creation, and after that the disk is no longer tied to its source.'),
    concepts: ['cozy.vmdisk', 'cozy.vm-image-collection'],
  },
  {
    id: 'cozy.q.c1-m8f-golden',
    kind: 'mcq',
    prompt: bi(
      'Для машины `demo` с типом `u1.small` команда\n\n```\nkubectl get virtualmachineinstances.kubevirt.io -n tenant-academy vm-instance-demo -o jsonpath=\'{.status.phase} {.status.interfaces[0].ipAddress} {.spec.domain.cpu.cores} cores {.spec.domain.memory.guest}{"\\n"}\'\n```\n\nвыводит `Running 10.244.0.140 1 cores 2Gi`, а у её VMI условие `LiveMigratable` равно `False`. Команда сменила тип на `u1.medium`. Через минуту та же команда снова вывела `2Gi`, а у VirtualMachine `vm-instance-demo` появилось условие RestartRequired с сообщением «memory updated in template spec. Memory-hotplug is only available for migratable VMs». Что это значит?',
      'For the machine `demo` with type `u1.small`, the command\n\n```\nkubectl get virtualmachineinstances.kubevirt.io -n tenant-academy vm-instance-demo -o jsonpath=\'{.status.phase} {.status.interfaces[0].ipAddress} {.spec.domain.cpu.cores} cores {.spec.domain.memory.guest}{"\\n"}\'\n```\n\nprints `Running 10.244.0.140 1 cores 2Gi`, and its VMI has the condition `LiveMigratable` set to `False`. The team changed the type to `u1.medium`. A minute later the same command printed `2Gi` again, and the VirtualMachine `vm-instance-demo` got the RestartRequired condition with the message "memory updated in template spec. Memory-hotplug is only available for migratable VMs". What does this mean?',
    ),
    options: [
      { id: 'a', text: bi('новый тип принят, но до работающей машины не дошёл; машина получит 4 ГиБ после перезапуска', 'the new type was accepted but did not reach the running machine; it gets 4 GiB after a restart'), correct: true, why: bi('Условие RestartRequired ставят на изменение, которое записано в объект машины, но ждёт загрузки. Память KubeVirt добавляет на ходу только через живую миграцию, а условие `LiveMigratable=False` и сообщение говорят, что эту машину перенести нельзя.', 'RestartRequired marks a change that is written into the machine object but waits for a boot. KubeVirt adds memory on the fly only through live migration, and the condition `LiveMigratable=False` and the message say this machine cannot be moved.') },
      { id: 'b', text: bi('платформа отклонила тип `u1.medium`, и в объекте машины остался `u1.small`', 'the platform rejected the type `u1.medium`, and the machine object still has `u1.small`'), why: bi('Отклонённое изменение не дошло бы до объекта VirtualMachine, и условия RestartRequired на нём не было бы. Условие как раз говорит, что изменение принято.', 'A rejected change would never reach the VirtualMachine object, and it would have no RestartRequired condition. The condition says exactly that the change was accepted.') },
      { id: 'c', text: bi('машина уже перезапустилась сама, но гостевая система не увидела новой памяти', 'the machine has already restarted on its own, but the guest did not see the new memory'), why: bi('KubeVirt сам машину не перезапускает. Условие ждёт, пока перезапуск сделает команда, кнопкой Restart или командой `virtctl restart`.', 'KubeVirt does not restart the machine on its own. The condition waits for the team to restart it, with the Restart button or `virtctl restart`.') },
      { id: 'd', text: bi('у `u1.medium` столько же памяти, сколько у `u1.small`', '`u1.medium` has as much memory as `u1.small`'), why: bi('`u1.small` даёт машине 2 ГиБ памяти, а `u1.medium` даёт 4 ГиБ. Процессор у обоих один, и различаются они только памятью.', '`u1.small` gives 2 GiB and `u1.medium` 4 GiB. Both have one CPU, and they differ only in memory.') },
    ],
    concepts: ['cozy.live-update', 'cozy.restart-required', 'cozy.instance-type'],
  },
  {
    id: 'cozy.q.c1-m8f-ports',
    kind: 'bugfind',
    prompt: bi(
      'Команда хотела, чтобы на машину `billing` можно было войти по SSH и открыть отчёты на порту 8080 снаружи. SSH снаружи не работает. Найдите строку с ошибкой.',
      'The team wanted to log in to the machine `billing` over SSH and open the reports on port 8080 from outside. SSH from outside does not work. Find the line with the mistake.',
    ),
    lang: 'yaml',
    code: `spec:
  runStrategy: Always
  instanceType: u1.small
  external: true
  externalMethod: PortList
  externalPorts:
  - 8080`,
    bug: [7],
    why: {
      7: bi('Свой список заменяет `[22]` по умолчанию, поэтому порт 22 нужно перечислить рядом с 8080.', 'A list of your own replaces the default `[22]`, so port 22 has to be listed next to 8080.'),
      5: bi('`PortList` — верный режим, если машине нужны только эти порты; ошибка в самом списке.', '`PortList` is the right mode when the machine needs only these ports; the mistake is in the list itself.'),
      4: bi('Без `external: true` у машины не было бы внешнего адреса вовсе.', 'Without `external: true` the machine would have no external address at all.'),
    },
    concepts: ['cozy.vm-external'],
  },
  mcq(
    'cozy.q.c1-m8f-restart',
    bi(
      'Администратор добавил машине `billing` третий диск, и у VirtualMachine появилось условие RestartRequired. Применить изменение вечером поручили разработчику с уровнем доступа `use`. Что он может сделать?',
      'An administrator added a third disk to the machine `billing`, and the VirtualMachine got the RestartRequired condition. A developer with the `use` access level is asked to apply the change in the evening. What can he do?',
    ),
    options(
      [bi('Нажать Restart на странице машины в консоли или выполнить `virtctl restart vm-instance-billing -n tenant-academy`', 'Press Restart on the machine’s page in the console or run `virtctl restart vm-instance-billing -n tenant-academy`'), bi('Подресурс `restart` разрешён уровню `use`, так показывает матрица доступа эталона 1.8.0. Перезапуск применяет все изменения, которые ждали загрузки.', 'The `restart` subresource is allowed for the `use` level, as the access matrix of the 1.8.0 reference shows. The restart applies all the changes that waited for a boot.')],
      [bi('Поставить `runStrategy: Halted`, дождаться, пока объект VMI пропадёт, и вернуть `Always`', 'Set `runStrategy: Halted`, wait for the VMI object to disappear, and set `Always` back'), bi('Это тоже перезапуск, но смена `runStrategy` меняет само приложение, а это разрешено только уровню `admin` и выше.', 'That is a restart too, but changing `runStrategy` changes the application itself, which only `admin` and above may do.')],
      [bi('Ничего: KubeVirt применит изменение сам, перенеся машину живой миграцией на новый под', 'Nothing: KubeVirt applies the change on its own, moving the machine to a new pod by live migration'), bi('Живая миграция переносит машину как есть; список дисков гостевая система читает только при загрузке.', 'Live migration moves the machine as it is; the guest reads the disk list only at boot.')],
    ),
    ['cozy.restart-required'],
  ),
  {
    id: 'cozy.q.c1-m8f-ci',
    kind: 'order',
    prompt: bi(
      'Команда поменяла описание `cloudInit` машины `billing` и хочет, чтобы гостевая система его применила. Расставьте шаги по порядку.',
      'The team changed the `cloudInit` description of the machine `billing` and wants the guest to apply it. Put the steps in order.',
    ),
    steps: [
      { id: 'edit', text: bi('изменить `cloudInit` в манифесте машины', 'change `cloudInit` in the machine’s manifest') },
      { id: 'seed', text: bi('сменить `cloudInitSeed`, например с `billing-1` на `billing-2`', 'change `cloudInitSeed`, for example from `billing-1` to `billing-2`') },
      { id: 'apply', text: bi('применить манифест и найти у машины условие RestartRequired', 'apply the manifest and find the RestartRequired condition on the machine') },
      { id: 'restart', text: bi('перезапустить машину кнопкой Restart или командой `virtctl restart`', 'restart the machine with the Restart button or `virtctl restart`') },
      { id: 'check', text: bi('войти в консоль и проверить результат описания', 'log in to the console and check the description’s result') },
    ],
    explain: bi('Без смены `cloudInitSeed` cloud-init при перезапуске увидит знакомую машину и ничего не применит.', 'Without a new `cloudInitSeed`, cloud-init sees a familiar machine at the restart and applies nothing.'),
    concepts: ['cozy.cloud-init', 'cozy.restart-required'],
  },
  {
    id: 'cozy.q.c1-m8f-wholeip',
    kind: 'multi',
    prompt: bi('Что верно о режиме `externalMethod: WholeIP`? Выберите все верные ответы.', 'Which is true of `externalMethod: WholeIP` mode? Select all that apply.'),
    options: [
      { id: 'all', text: bi('снаружи до машины доходят все порты внешнего адреса', 'every port of the external address reaches the machine from outside'), correct: true, why: bi('Машине отдаётся весь адрес, а не список портов.', 'The machine gets the whole address rather than a list of ports.') },
      { id: 'fw', text: bi('закрывать лишние порты должен межсетевой экран гостевой системы', 'the guest system’s firewall must close the ports it does not need'), correct: true, why: bi('Платформа в этом режиме порты не фильтрует.', 'The platform does not filter ports in this mode.') },
      { id: 'default', text: bi('это режим по умолчанию', 'it is the default mode'), why: bi('По умолчанию действует `PortList`.', 'The default is `PortList`.') },
      { id: 'internal', text: bi('он работает без `external: true`', 'it works without `external: true`'), why: bi('Режим выбирает, как пропускать трафик на внешний адрес, а адрес появляется только с `external: true`.', 'The mode chooses how traffic reaches the external address, and the address exists only with `external: true`.') },
    ],
    concepts: ['cozy.vm-external'],
  },
];

export const m8Final: Lesson = {
  id: 'cozystack-app-teams.m8-final',
  block: BLOCK,
  title: finalTitle(8),
  summary: bi('Тест модуля проверяет, как команда собирает машину из дисков, настраивает её через cloud-init, меняет её размер и открывает ей внешний адрес.', 'The module quiz checks how a team builds a machine from disks, sets it up through cloud-init, changes its size and gives it an external address.'),
  introduces: [],
  uses: ['cozy.vm-image-collection', 'cozy.cloud-init', 'cozy.live-update', 'cozy.restart-required', 'cozy.vm-external', 'cozy.vmdisk', 'cozy.vminstance'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.vmDisk, S.vmInstance, S.srcVmInstance, S.srcKubevirt]),
  sections: [
    text(
      'recap',
      'В этом модуле команда «Заказы» перенесла программу расчёта счетов на виртуальную машину `billing`. Системный диск машины взят из коллекции образов платформы, а данные лежат на отдельном пустом диске, чтобы систему можно было пересоздать без риска для них. Пользователя, файлы и первые команды задаёт описание cloud-init, которое гостевая система выполняет при первом запуске, а применить изменённое описание заново помогает смена `cloudInitSeed`. Рост памяти и процессоров доходит до работающей машины через живую миграцию, если машину можно перенести и квота вмещает второй под на время переезда. Уменьшение памяти и смена дисков ждут перезапуска, о чём говорит условие RestartRequired, а перезапустить машину кнопкой Restart или командой `virtctl restart` может уже уровень `use`. Поле `external` даёт машине внешний адрес, и в режиме `PortList` снаружи проходят только порты из `externalPorts`. Тест ниже проверяет всё это вместе; в следующем модуле команда заказывает собственный кластер Kubernetes для фронтенда.',
      'In this module the Orders team moved the invoicing program onto the virtual machine `billing`. The machine’s system disk comes from the platform’s image collection, and the data sits on a separate empty disk so that the system can be recreated without risking it. Users, files and first commands are set by a cloud-init description the guest carries out on its first boot, and a new `cloudInitSeed` makes it apply a changed description again. Growing memory and CPUs reaches a running machine through live migration if the machine can be moved and the quota fits a second pod during the move. A memory reduction and disk changes wait for a restart, which the RestartRequired condition reports, and the `use` level can already restart the machine with the Restart button or `virtctl restart`. The `external` field gives the machine an external address, and in `PortList` mode only the ports in `externalPorts` get through from outside. The quiz below checks all of this together; in the next module the team orders a Kubernetes cluster of its own for the frontend.',
      'review',
    ),
    moduleQuiz(8, M8_FINAL_QUIZ.map((q) => q.id)),
  ],
};
