// Module 8, the final lesson: a recap and the module test (disks and their
// sources, cloud-init and cloudInitSeed, LiveUpdate and RestartRequired, the
// external address, reading golden 07-vm.txt). The golden item quotes the
// live Cozystack 1.8.0 stand (goldens/1.8.0/live-2026-12-17/
// claim2-vm-memory-growth.txt, part 3): billing booted with u1.micro (1Gi,
// maxGuest 4Gi), grew live to u1.medium, and the change to u1.large left the
// VMI at 4Gi with RestartRequired «memory hotplug not supported, Guest memory
// is greater than the configured maxGuest memory».

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, S, VERIFIED, finalTitle, mcq, moduleQuiz, options, src, text } from '../m7/shared';

export const M8_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m8f-sources',
    kind: 'match',
    prompt: bi('Сопоставьте диск машины с тем, как его заказать.', 'Match each machine disk with how to order it.'),
    pairs: [
      { id: 'image', left: bi('системный диск с Rocky Linux 9 из коллекции', 'a system disk with Rocky Linux 9 from the collection'), right: 'source.image.name: rocky-9' },
      { id: 'empty', left: bi('пустой диск под данные программы', 'an empty disk for the program’s data'), right: bi('без `source`, только `storage`', 'no `source`, only `storage`') },
      { id: 'clone', left: bi('копия уже настроенного диска `system`', 'a copy of the already set-up disk `system`'), right: 'source.disk.name: system' },
      { id: 'http', left: bi('образ поставщика по ссылке', 'a vendor image from a link'), right: 'source.http.url' },
    ],
    explain: bi('Источник диска задаёт, чем CDI наполнит том при создании, а дальше диск с источником больше не связан.', 'A disk’s source sets what CDI fills the volume with on creation, and after that the disk is no longer tied to its source.'),
    concepts: ['cozy.vmdisk', 'cozy.vm-image-collection'],
  },
  {
    id: 'cozy.q.c1-m8f-golden',
    kind: 'mcq',
    prompt: bi(
      'Машина `billing` с CirrOS загрузилась с типом `u1.micro` (1 ГиБ), а потом команда на ходу увеличила её до `u1.medium` (4 ГиБ). Теперь команда сменила тип на `u1.large` (8 ГиБ), и через минуту администратор платформы, которому, в отличие от ролей тенанта, виден объект VMI, вывел его так:\n\n```\n$ kubectl get vmi -n tenant-academy vm-instance-billing -o jsonpath=\'guest={.spec.domain.memory.guest} maxGuest={.spec.domain.memory.maxGuest}{"\\n"}status.memory={.status.memory}{"\\n"}\'\nguest=4Gi maxGuest=4Gi\nstatus.memory={"guestAtBoot":"1Gi","guestCurrent":"1Gi","guestRequested":"4Gi","memoryOverhead":"268Mi"}\n```\n\nУ VirtualMachine `vm-instance-billing` появилось условие RestartRequired с сообщением «memory hotplug not supported, Guest memory is greater than the configured maxGuest memory». Что это значит?',
      'The machine `billing` with CirrOS booted with the type `u1.micro` (1 GiB), and later the team raised it to `u1.medium` (4 GiB) on the fly. Now the team changed the type to `u1.large` (8 GiB), and a minute later the platform administrator, who, unlike the tenant roles, can see the VMI object, printed it like this:\n\n```\n$ kubectl get vmi -n tenant-academy vm-instance-billing -o jsonpath=\'guest={.spec.domain.memory.guest} maxGuest={.spec.domain.memory.maxGuest}{"\\n"}status.memory={.status.memory}{"\\n"}\'\nguest=4Gi maxGuest=4Gi\nstatus.memory={"guestAtBoot":"1Gi","guestCurrent":"1Gi","guestRequested":"4Gi","memoryOverhead":"268Mi"}\n```\n\nThe VirtualMachine `vm-instance-billing` got the RestartRequired condition with the message "memory hotplug not supported, Guest memory is greater than the configured maxGuest memory". What does this mean?',
    ),
    options: [
      { id: 'a', text: bi('новый тип принят, но 8 ГиБ больше потолка `maxGuest`, и машина получит их только после перезапуска', 'the new type was accepted, but 8 GiB is above the ceiling `maxGuest`, so the machine gets it only after a restart'), correct: true, why: bi('Машина загрузилась с 1 ГиБ, поэтому KubeVirt записал ей потолок `maxGuest` в 4 ГиБ и память выше потолка на ходу не меняет. Условие RestartRequired говорит, что изменение записано в объект машины и ждёт загрузки.', 'The machine booted with 1 GiB, so KubeVirt gave it the ceiling `maxGuest` of 4 GiB and does not change memory above the ceiling on the fly. The RestartRequired condition says the change is written into the machine object and waits for a boot.') },
      { id: 'b', text: bi('платформа отклонила тип `u1.large`, и в объекте машины остался `u1.medium`', 'the platform rejected the type `u1.large`, and the machine object still has `u1.medium`'), why: bi('Отклонённое изменение не дошло бы до объекта VirtualMachine, и условия RestartRequired на нём не было бы. Условие как раз говорит, что изменение принято.', 'A rejected change would never reach the VirtualMachine object, and it would have no RestartRequired condition. The condition says exactly that the change was accepted.') },
      { id: 'c', text: bi('для второго пода `virt-launcher` не нашлось места на узлах', 'there was no room on the nodes for a second `virt-launcher` pod'), why: bi('Нехватку места показало бы событие `migrationTargetPodUnschedulable` у миграции в фазе Scheduling, а сообщение условия говорит о потолке `maxGuest`.', 'A lack of room would show as the event `migrationTargetPodUnschedulable` on a migration in the Scheduling phase, while the condition’s message names the ceiling `maxGuest`.') },
      { id: 'd', text: bi('гостевая система уже получила 4 ГиБ, раз в `guest` стоит 4Gi', 'the guest already has 4 GiB, since `guest` says 4Gi'), why: bi('Поля `guest` и `guestRequested` говорят, сколько памяти машина просит. Сколько видит гостевая система, показывает `guestCurrent`, и здесь это 1Gi: в ядре этой гостевой системы нет драйвера `virtio_mem`.', 'The fields `guest` and `guestRequested` say how much memory the machine asks for. What the guest sees is shown by `guestCurrent`, and here it is 1Gi: this guest’s kernel has no `virtio_mem` driver.') },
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
  externalPorts: [8080]`,
    bug: [6],
    why: {
      6: bi('Свой список заменяет `[22]` по умолчанию, поэтому порт 22 нужно перечислить рядом с 8080.', 'A list of your own replaces the default `[22]`, so port 22 has to be listed next to 8080.'),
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
      [bi('Поставить `runStrategy: Halted`, дождаться, пока `kubectl get vm` покажет Stopped, и вернуть `Always`', 'Set `runStrategy: Halted`, wait until `kubectl get vm` shows Stopped, and set `Always` back'), bi('Это тоже перезапуск, но смена `runStrategy` меняет само приложение, а это разрешено только уровню `admin` и выше.', 'That is a restart too, but changing `runStrategy` changes the application itself, which only `admin` and above may do.')],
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
      { id: 'edit', text: bi('изменить в манифесте машины `cloudInit` и сменить `cloudInitSeed`, например с `billing-1` на `billing-2`', 'in the machine’s manifest, change `cloudInit` and change `cloudInitSeed`, for example from `billing-1` to `billing-2`') },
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
      'В этом модуле команда «Заказы» перенесла программу расчёта счетов на виртуальную машину `billing`. Системный диск машины взят из коллекции образов платформы, а данные лежат на отдельном пустом диске, чтобы систему можно было пересоздать без риска для них. Пользователя, файлы и первые команды задаёт описание cloud-init, которое гостевая система выполняет при первом запуске, а применить изменённое описание заново помогает смена `cloudInitSeed`. Изменение памяти в обе стороны и рост числа процессоров доходят до работающей машины через живую миграцию, если память остаётся между размером при загрузке и потолком `maxGuest` и для второго пода на время переезда есть место. Память за этими границами и смена дисков ждут перезапуска, о чём говорит условие RestartRequired, а перезапустить машину кнопкой Restart или командой `virtctl restart` может уже уровень `use`. Поле `external` даёт машине внешний адрес, и в режиме `PortList` снаружи проходят только порты из `externalPorts`. Тест ниже проверяет всё это вместе; в следующем модуле команда заказывает собственный кластер Kubernetes для фронтенда.',
      'In this module the Orders team moved the invoicing program onto the virtual machine `billing`. The machine’s system disk comes from the platform’s image collection, and the data sits on a separate empty disk so that the system can be recreated without risking it. Users, files and first commands are set by a cloud-init description the guest carries out on its first boot, and a new `cloudInitSeed` makes it apply a changed description again. A memory change either way and a growing number of CPUs reach a running machine through live migration if the memory stays between the boot size and the ceiling `maxGuest` and there is room for a second pod during the move. Memory beyond these bounds and disk changes wait for a restart, which the RestartRequired condition reports, and the `use` level can already restart the machine with the Restart button or `virtctl restart`. The `external` field gives the machine an external address, and in `PortList` mode only the ports in `externalPorts` get through from outside. The quiz below checks all of this together; in the next module the team orders a Kubernetes cluster of its own for the frontend.',
      'review',
    ),
    moduleQuiz(8, M8_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Перенесите это на свою работу. Вспомните виртуальную машину в вашей компании, которую никто не решается трогать, и запишите, из какого образа собран её диск, что настраивается при первом запуске, какие порты открыты наружу и кому они видны, и как её перезапускают после изменения. Такого описания хватит, чтобы заказать её на платформе как VMInstance и проверить, что она запускается так же, как старая.',
      'Now apply this to your own work. Think of a virtual machine in your company that nobody dares to touch, and write down which image its disk was built from, what is set up at first boot, which ports are open to the outside and who can reach them, and how it is restarted after a change. Such a description is enough to order it on the platform as a VMInstance and check that it starts the same way as the old one.',
      'exit',
    ),
  ],
};
