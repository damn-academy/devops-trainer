// Lesson 5 «Контрольные группы: сколько процесс потребляет» (text-2.ru.md,
// rework-v2.ru.md). Portions: the hook; what a cgroup is, with a quiz on an
// empty group; the three controllers and subtree_control, with the step that
// creates `lab` and limits it; the files and counters; the memory model and
// the OOM step; throttling, the CPU model and the throttle step; the process
// limit; what Kubernetes writes into the files, the requests-limits diagram;
// the QoS classes and the live kubepods tree. Rare controllers, pressure
// (with its experienced step), the full budget model and the still tree
// diagram are under «Подробнее».

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { CGROUPS_LAB } from './tasks-cgroups';
import { S, src } from '../sources';
import { diagram, dHowto, look, mcq, more, options, quiz, step, text } from '../shared';

export const CGROUPS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.cgroups-empty',
    bi(
      'Вы записали `100M` в `memory.max` новой группы, но не записали ни одного номера в `cgroup.procs`. На кого действует лимит?',
      'You wrote `100M` into `memory.max` of a new group but wrote no number into `cgroup.procs`. Whom does the limit apply to?',
    ),
    options([bi('Ни на кого.', 'Nobody.'), bi('В группе нет процессов.', 'There are no processes in the group.')], [
      bi('На все процессы машины.', 'All the processes of the machine.'),
      bi('Лимит группы действует только на процессы этой группы и её потомков.', 'A group’s limit applies only to the processes of that group and its descendants.'),
    ]),
    ['deep.cgroup'],
  ),
  mcq(
    'deep.q.cgroups-oomkilled',
    bi('Под получил статус OOMKilled. Что произошло в ядре?', 'A pod got the OOMKilled status. What happened in the kernel?'),
    options(
      bi(
        'Контрольная группа контейнера упёрлась в `memory.max`, OOM killer внутри группы завершил процесс сигналом KILL, и счётчик `oom_kill` в `memory.events` увеличился.',
        'The container’s cgroup hit `memory.max`, the OOM killer inside the group ended a process with the KILL signal, and the `oom_kill` counter in `memory.events` went up.',
      ),
      [
        bi('Закончилась память на всей машине.', 'The whole machine ran out of memory.'),
        bi(
          'Так тоже бывает, но тогда работает OOM killer всей системы, а статус OOMKilled ставится, когда процесс завершён из-за лимита.',
          'That happens too, but then the system-wide OOM killer acts, while the OOMKilled status is set when a process was ended because of the limit.',
        ),
      ],
      [
        bi(
          'Kubelet заметил, что контейнер занимает больше памяти, чем указано в запросе пода, выселил под с узла, чтобы освободить память для соседей, и записал этот статус.',
          'Kubelet noticed that the container used more memory than the pod’s request, evicted the pod from the node to free memory for its neighbours, and recorded this status.',
        ),
        bi(
          'Выселение при нехватке памяти на узле Kubernetes отмечает статусом Evicted, а OOMKilled значит, что процесс завершил OOM killer внутри контрольной группы.',
          'Kubernetes marks an eviction for lack of memory on the node with the Evicted status, while OOMKilled means that the OOM killer inside the cgroup ended the process.',
        ),
      ],
    ),
    ['deep.cgroup'],
  ),
  mcq(
    'deep.q.cgroups-latency',
    bi(
      'Средняя загрузка процессора контейнером двадцать процентов от лимита, а запросы иногда ждут по сто миллисекунд. Где смотреть причину?',
      'A container’s average CPU load is twenty percent of its limit, yet requests sometimes wait a hundred milliseconds. Where do you look for the cause?',
    ),
    options(
      [
        bi('В `cpu.stat` группы контейнера.', 'In the `cpu.stat` of the container’s group.'),
        bi(
          'Если растут `nr_throttled` и `throttled_usec`, приложение в короткие всплески расходует квоту и стоит до конца периода.',
          'If `nr_throttled` and `throttled_usec` grow, the application uses up its quota in short bursts and is paused until the next period.',
        ),
      ],
      [
        bi('В `memory.events`.', 'In `memory.events`.'),
        bi('Память влияет на задержки через `memory.high`, но описанная картина — признак квоты процессора.', 'Memory affects latency through `memory.high`, but the picture described is the sign of a CPU quota.'),
      ],
      [
        bi('В загрузке процессора машины.', 'In the machine’s CPU load.'),
        bi('Машина может быть свободна: квота останавливает группу, даже когда процессор простаивает.', 'The machine may be idle: the quota stops the group even when the CPU has nothing to do.'),
      ],
    ),
    ['deep.throttling'],
  ),
  {
    id: 'deep.q.cgroups-k8s',
    kind: 'match',
    prompt: bi('Сопоставьте поле описания контейнера и файл контрольной группы', 'Match the field of the container description with the cgroup file'),
    pairs: [
      { id: 'cpu-req', left: bi('cpu request', 'cpu request'), right: bi('`cpu.weight`', '`cpu.weight`') },
      { id: 'cpu-lim', left: bi('cpu limit', 'cpu limit'), right: bi('`cpu.max`', '`cpu.max`') },
      { id: 'mem-lim', left: bi('memory limit', 'memory limit'), right: bi('`memory.max`', '`memory.max`') },
      { id: 'mem-req', left: bi('memory request', 'memory request'), right: bi('никуда, только планировщик', 'nowhere, only the scheduler') },
    ],
    concepts: ['deep.kubelet', 'deep.cgroup'],
  },
];

export const cgroups: Lesson = {
  id: 'deep.cgroups',
  block: 'deep',
  title: bi('Контрольные группы: сколько процесс потребляет', 'Cgroups: how much a process uses'),
  summary: bi(
    'Контрольная группа — это каталог в `/sys/fs/cgroup` с общим бюджетом и учётом для процессов, чьи номера записаны в `cgroup.procs`.',
    'A cgroup is a directory in `/sys/fs/cgroup` with a shared budget and accounting for the processes whose PIDs are written in `cgroup.procs`.',
  ),
  introduces: ['deep.kubelet'],
  uses: ['deep.cgroup', 'deep.namespace', 'deep.pod', 'deep.signal'],
  tier: 'core',
  minutes: 85,
  sources: src(
    [S.cgroupV2, S.cgroupsMan, S.psi, S.k8sResources, S.k8sQos],
    [S.ruCgroupsWiki, S.ruK8sContainers, S.cgroupV2, S.k8sResources, S.k8sQos],
  ),
  sections: [
    text(
      'hook',
      'Приложение в Kubernetes перезапускается раз в час, и в описании пода написано `OOMKilled`. Другое приложение отвечает с задержкой в сотни миллисекунд, хотя мониторинг показывает, что процессор загружен на двадцать процентов. У обеих историй одна причина: пределы, которые вы указали в описании пода, ядро исполняет через [[deep.cgroup|контрольные группы]], и у этих пределов есть подробности, которые не видны из Kubernetes. Пространства имён решают, что процесс видит, а контрольные группы решают, сколько он может взять. В этом уроке вы создадите контрольную группу руками, поймаете в ней OOM и троттлинг и увидите, во что превращаются requests и limits пода.',
      'An application in Kubernetes restarts once an hour, and the pod description says `OOMKilled`. Another application answers with a delay of hundreds of milliseconds, although monitoring shows the CPU twenty percent busy. Both stories have one cause: the limits you set in the pod description are enforced by the kernel through [[deep.cgroup|cgroups]], and these limits have details that cannot be seen from Kubernetes. Namespaces decide what a process sees, and cgroups decide how much it may take. In this lesson you will create a cgroup by hand, catch an OOM and throttling in it and see what a pod’s requests and limits turn into.',
      'hook',
    ),
    text(
      'what',
      'Контрольная группа — это группа процессов, у которой есть общий бюджет ресурсов и общий учёт потребления. Группы образуют дерево: у корневой группы есть дочерние, у тех свои, и лимит родителя ограничивает всех его потомков вместе. В современных системах используется вторая версия интерфейса, cgroup v2, и всё дерево видно как каталоги в `/sys/fs/cgroup`. Каждая группа — это каталог, а её настройки и счётчики — файлы в этом каталоге. Создать группу значит создать каталог командой `mkdir`, поменять лимит значит записать число в файл, а узнать потребление значит прочитать файл.\n\nПроцесс состоит ровно в одной контрольной группе, и его номер записан в файле `cgroup.procs` этой группы. Чтобы перенести процесс в группу, достаточно записать его номер в этот файл. Дочерние процессы рождаются в группе родителя, поэтому, как и с пространствами имён, в группу помещают только первый процесс контейнера. Узнать группу процесса можно в файле `/proc/<номер>/cgroup`, где для cgroup v2 одна строка вида `0::/lab`.',
      'A cgroup is a group of processes that has a shared resource budget and shared accounting of consumption. Groups form a tree: the root group has children, those have their own, and a parent’s limit restricts all of its descendants together. Modern systems use the second version of the interface, cgroup v2, and the whole tree is visible as directories in `/sys/fs/cgroup`. Each group is a directory, and its settings and counters are files in that directory. To create a group means to create a directory with `mkdir`, to change a limit means to write a number into a file, and to learn the consumption means to read a file.\n\nA process belongs to exactly one cgroup, and its PID is written in the `cgroup.procs` file of that group. To move a process into a group, it is enough to write its PID into this file. Child processes are born in their parent’s group, so, as with namespaces, only the container’s first process is placed into the group. You can find a process’s group in the file `/proc/<pid>/cgroup`, which for cgroup v2 holds one line like `0::/lab`.',
    ),
    quiz('quiz-empty', 'deep.q.cgroups-empty'),
    text(
      'controllers',
      'Каждый вид ресурса учитывает своя часть ядра, которую называют контроллером. Нам понадобятся три.\n\nКонтроллер `cpu` делит процессорное время. Он умеет две вещи: давать группе долю процессора относительно соседей, когда процессор нужен всем, и жёстко ограничивать её, например не больше четверти одного ядра.\n\nКонтроллер `memory` считает память, которую заняли процессы группы, и не даёт выйти за предел. Когда предел достигнут и освободить нечего, ядро завершает один из процессов группы.\n\nКонтроллер `pids` считает процессы группы и не даёт их число превысить предел. Так защищаются от программы, которая в цикле порождает процессы, пока машина не встанет.\n\nКонтроллер работает в группе, только если его включили у родителя. Список контроллеров, доступных детям группы, записан в файле `cgroup.subtree_control` родителя, и включают их записью вида `echo "+memory +cpu +pids" > cgroup.subtree_control`.',
      'Each kind of resource is accounted for by its own part of the kernel, called a controller. We will need three.\n\nThe `cpu` controller divides CPU time. It does two things: it gives a group a share of the CPU relative to its neighbours when everyone needs the CPU, and it caps the group hard, for example at no more than a quarter of one core.\n\nThe `memory` controller counts the memory the group’s processes have taken and does not let them go over the limit. When the limit is reached and nothing can be freed, the kernel ends one of the group’s processes.\n\nThe `pids` controller counts the group’s processes and does not let their number exceed the limit. This protects the machine from a program that spawns processes in a loop until the machine grinds to a halt.\n\nA controller works in a group only if it was enabled at the parent. The list of controllers available to a group’s children is written in the parent’s `cgroup.subtree_control` file, and they are enabled with a write like `echo "+memory +cpu +pids" > cgroup.subtree_control`.',
    ),
    ...more(
      text(
        'controllers-more',
        'Кроме этих трёх, у ядра есть и другие контроллеры. Контроллер `io` ограничивает чтение и запись на диск, `cpuset` привязывает группу к определённым ядрам процессора и узлам памяти, а `hugetlb`, `rdma` и `misc` отвечают за более редкие ресурсы.\n\nЕсть правило, которое удивляет новичков: в группе, которая включила контроллеры для своих детей, не может быть собственных процессов. Исключение сделано только для корневой группы. Поэтому процессы живут в листьях дерева, а промежуточные группы только распределяют бюджет.',
        'Besides these three, the kernel has other controllers. The `io` controller limits disk reads and writes, `cpuset` binds a group to particular CPU cores and memory nodes, and `hugetlb`, `rdma` and `misc` handle rarer resources.\n\nThere is a rule that surprises newcomers: a group that has controllers enabled for its children must hold no processes, except the root group. That is why processes live in the leaves of the tree, and intermediate groups only distribute the budget.',
      ),
    ),
    step('try-create', CGROUPS_LAB, ['create', 'limits'], {
      intro: bi(
        'Вы root на машине с cgroup v2. Вы создадите группу `lab`, дадите ей лимиты, перенесёте в неё оболочку и вызовете в ней OOM, троттлинг и упор в предел процессов.',
        'You are root on a machine with cgroup v2. You will create the group `lab`, give it limits, move a shell into it and trigger an OOM kill, throttling and the process limit in it.',
      ),
    }),
    text(
      'files',
      'Кроме лимитов, у каждой группы есть счётчики, и в них ответ на большинство вопросов о том, что произошло с контейнером.\n\n| Файл | Что в нём |\n|---|---|\n| `cgroup.procs` | номера процессов группы |\n| `cgroup.subtree_control` | контроллеры, включённые для дочерних групп |\n| `cpu.max` | квота и период в микросекундах |\n| `cpu.stat` | потреблённое время и счётчики троттлинга `nr_throttled` и `throttled_usec` |\n| `memory.current` | сколько памяти группа занимает сейчас |\n| `memory.max`, `memory.high` | жёсткий и мягкий пределы памяти |\n| `memory.events` | сколько раз группа упиралась в `high` и `max` и сколько раз срабатывал OOM killer (`oom_kill`) |\n| `pids.max`, `pids.events` | предел числа процессов и сколько раз группа в него упиралась |',
      'Besides limits, every group has counters, and they hold the answer to most questions about what happened to a container.\n\n| File | What it holds |\n|---|---|\n| `cgroup.procs` | the PIDs of the group’s processes |\n| `cgroup.subtree_control` | the controllers enabled for child groups |\n| `cpu.max` | the quota and the period in microseconds |\n| `cpu.stat` | the time consumed and the throttling counters `nr_throttled` and `throttled_usec` |\n| `memory.current` | how much memory the group takes now |\n| `memory.max`, `memory.high` | the hard and the soft memory limits |\n| `memory.events` | how many times the group hit `high` and `max` and how many times the OOM killer fired (`oom_kill`) |\n| `pids.max`, `pids.events` | the process limit and how many times the group hit it |',
    ),
    ...more(
      text(
        'pressure',
        'Ещё у группы есть файлы давления `cpu.pressure` и `memory.pressure` (pressure stall information). Они показывают, какую долю времени за последние десять секунд, минуту и пять минут хотя бы один процесс группы стоял в ожидании ресурса. Это самый прямой способ узнать, страдает ли контейнер от нехватки ресурса, потому что загрузка процессора в процентах этого не показывает.',
        'A group also has the pressure files `cpu.pressure` and `memory.pressure` (pressure stall information). They show what share of time over the last ten seconds, minute and five minutes at least one process of the group stood waiting for a resource. It is the most direct way to learn whether a container suffers from a shortage of a resource, because CPU load in percent does not show it.',
      ),
      step('try-pressure', CGROUPS_LAB, ['pressure'], { levels: ['experienced'] }),
    ),
    ...look(
      'deep.budget-mem',
      bi(
        'Схема ниже показывает память одной группы как сосуд: уровень в сосуде — это `memory.current`, жёлтая черта — `memory.high`, красная — `memory.max`. Начните с того, что поднимите запрос приложения выше красной черты, и посмотрите, что ядро делает на каждой черте и как меняются счётчики `memory.events` под сосудом.',
        'The diagram below shows the memory of one group as a jar: the level in the jar is `memory.current`, the yellow line is `memory.high`, the red one is `memory.max`. Start by raising the application’s request above the red line, and watch what the kernel does at each line and how the `memory.events` counters under the jar change.',
      ),
      bi(
        'Ручки задают, сколько памяти просит приложение и где проходят черты `memory.high` и `memory.max`. Перед проигрыванием схема спросит, что произойдёт, и сверит ваш ответ с моделью. Щелчок по сосуду, черте, процессу или счётчику открывает карточку.',
        'The knobs set how much memory the application asks for and where the `memory.high` and `memory.max` lines are. Before playing, the diagram asks what will happen and checks your answer against the model. A click on the jar, a line, a process or a counter opens a card.',
      ),
      undefined,
      'look-budget-mem',
    ),
    step('try-oom', CGROUPS_LAB, ['enter', 'oom']),
    text(
      'throttling',
      'Квота процессора устроена так, что задержки появляются при низкой средней загрузке. Представьте приложение с квотой `50000 100000`, то есть половина ядра, в котором работают восемь потоков. Пришёл запрос, и все восемь потоков одновременно взялись за работу. За шесть с небольшим миллисекунд реального времени они вместе израсходовали пятьдесят миллисекунд процессорного времени, и ядро остановило всю группу до конца периода, то есть на девяносто с лишним миллисекунд. Средняя загрузка за секунду при этом небольшая, а запрос ждал почти сотню миллисекунд. Такие остановки считаются в `cpu.stat`: `nr_throttled` — сколько периодов группа была остановлена, `throttled_usec` — сколько микросекунд она простояла. Если эти числа растут, задержки приложения объясняются квотой, а не нехваткой процессора на машине.',
      'The CPU quota works in such a way that delays appear at a low average load. Imagine an application with the quota `50000 100000`, that is, half a core, in which eight threads work. A request arrives, and all eight threads take up the work at once. In a little over six milliseconds of real time they have together used up fifty milliseconds of CPU time, and the kernel pauses the whole group until the next period, that is, for over ninety milliseconds. The average load over a second stays small, yet the request waited almost a hundred milliseconds. Such stops are counted in `cpu.stat`: `nr_throttled` is how many periods the group was stopped in, `throttled_usec` is how many microseconds it was paused. If these numbers grow, the application’s delays are explained by the quota, not by a shortage of CPU on the machine.',
    ),
    ...look(
      'deep.budget-cpu',
      bi(
        'Схема ниже раскладывает процессорное время группы на ленту из периодов по 100 мс, по дорожке на поток: зелёным отмечено время работы, красной штриховкой — остановка, когда квота `cpu.max` кончилась. Увеличьте число потоков, не меняя квоту, и сравните время ответа под лентой и счётчики `cpu.stat` справа.',
        'The diagram below lays the group’s CPU time out on a tape of 100 ms periods, one lane per thread: green marks running time, red hatching the pause after the `cpu.max` quota has run out. Raise the number of threads without changing the quota, and compare the response time under the tape and the `cpu.stat` counters on the right.',
      ),
      bi(
        'Ручки задают число одновременно работающих потоков и квоту `cpu.max` на период. Галочка «Соседняя группа тоже загружает процессор» и её вес показывают, как работает `cpu.weight`, когда за процессор соревнуются двое. Перед проигрыванием схема спросит, сколько миллисекунд группа будет работать в каждом периоде. Щелчок по дорожке, штриховке или счётчику открывает карточку.',
        'The knobs set the number of threads working at the same time and the `cpu.max` quota per period. The “The neighbour group loads the CPU too” checkbox and its weight show how `cpu.weight` works when two groups compete for the CPU. Before playing, the diagram asks how many milliseconds the group will run in each period. A click on a lane, the hatching or a counter opens a card.',
      ),
      undefined,
      'look-budget-cpu',
    ),
    step('try-throttle', CGROUPS_LAB, ['throttle']),
    quiz('quiz-latency', 'deep.q.cgroups-latency'),
    step('try-pids', CGROUPS_LAB, ['pids']),
    text(
      'k8s',
      'Теперь можно сказать, во что превращаются ресурсы, которые вы описываете для контейнера в Kubernetes. На каждой машине кластера работает агент [[deep.kubelet|kubelet]]: он получает описание подов, которые должны работать на этой машине, и поручает контейнерной среде их запустить. В описании контейнера есть два набора чисел: requests, то есть сколько ресурсов контейнеру гарантировать, и limits, то есть больше скольки ему не давать. Kubelet переводит их в файлы контрольной группы контейнера.\n\n| В описании контейнера | В контрольной группе | Что происходит |\n|---|---|---|\n| `cpu` request `500m` | `cpu.weight` 59 (в runc 1.4, crun 1.23 и новее; в более старых версиях 20) | доля процессора при конкуренции |\n| `cpu` limit `500m` | `cpu.max` = `50000 100000` | троттлинг при превышении |\n| `memory` limit `256Mi` | `memory.max` = `268435456` | при превышении OOM killer и статус `OOMKilled`, код 137 |\n| `memory` request | в контрольную группу не пишется | учитывается только планировщиком и при вытеснении подов |\n| `podPidsLimit` в настройках kubelet | `pids.max` группы пода | защита машины от бесконечного порождения процессов |\n\nЗапись `500m` значит пятьсот тысячных ядра, то есть половину ядра. Request по процессору становится весом, а не гарантией в строгом смысле: когда процессор свободен, контейнер получит больше, а когда занят, получит долю, пропорциональную весу. Request по памяти ядру не передаётся вовсе: планировщик Kubernetes по нему решает, на какую машину поставить под, а kubelet по нему решает, какие поды вытеснять первыми, когда памяти на машине мало.',
      'Now we can say what the resources you describe for a container in Kubernetes turn into. On every machine of the cluster the agent [[deep.kubelet|kubelet]] runs: it receives the description of the pods that must run on this machine and has the container runtime start them. The container description holds two sets of numbers: requests, that is, how many resources to guarantee the container, and limits, that is, how much it must not be given beyond. Kubelet translates them into the files of the container’s cgroup.\n\n| In the container description | In the cgroup | What happens |\n|---|---|---|\n| `cpu` request `500m` | `cpu.weight` 59 (in runc 1.4, crun 1.23 and newer; 20 in older versions) | the CPU share under contention |\n| `cpu` limit `500m` | `cpu.max` = `50000 100000` | throttling when exceeded |\n| `memory` limit `256Mi` | `memory.max` = `268435456` | when exceeded, the OOM killer and the `OOMKilled` status, code 137 |\n| `memory` request | not written into the cgroup | used only by the scheduler and when evicting pods |\n| `podPidsLimit` in the kubelet settings | `pids.max` of the pod’s group | protects the machine from endless process spawning |\n\nThe entry `500m` means 500 millicores, that is, half a core. A CPU request becomes a weight, not a guarantee in the strict sense: when the CPU is free, the container gets more, and when it is busy, it gets a share proportional to its weight. A memory request is not passed to the kernel at all: the Kubernetes scheduler uses it to decide which machine to put the pod on, and kubelet uses it to decide which pods to evict first when the machine runs short of memory.',
    ),
    quiz('quiz-oomkilled', 'deep.q.cgroups-oomkilled'),
    ...diagram(
      'deep.d.requests-limits',
      bi(
        'Схема ниже сводит таблицу выше в одну картинку и добавляет к ней расчёт. Каждая строка читается слева направо: поле в описании контейнера, файл контрольной группы, значение для примера и то, что из этого следует. Начните с верхней строки, запроса процессора, и проследите, как из `500m` получается вес, а внизу посмотрите, как по тем же числам определяется класс QoS, о котором следующая порция.',
        'The diagram below gathers the table above into one picture and adds the arithmetic. Read each row from left to right: the field in the container description, the cgroup file, the value for the example and what follows from it. Start with the top row, the CPU request, and follow how `500m` becomes a weight, then look at the bottom to see how the same numbers decide the QoS class, which the next portion is about.',
      ),
      dHowto(bi('Кнопка над схемой показывает, какие значения kubelet запишет в `memory.min` и `memory.high`, если включена функция MemoryQoS.', 'The button above the diagram shows which values kubelet writes into `memory.min` and `memory.high` when the MemoryQoS feature is on.')),
    ),
    quiz('quiz-k8s', 'deep.q.cgroups-k8s'),
    text(
      'qos',
      'Контрольные группы подов kubelet раскладывает по дереву в зависимости от класса качества обслуживания пода (QoS). Под, у которого requests равны limits по всем ресурсам, получает класс Guaranteed, под с какими-то requests — Burstable, под без requests и limits — BestEffort. Путь к группе контейнера выглядит так:\n\n```\n/sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice/kubepods-burstable-pod<UID>.slice/cri-containerd-<ID>.scope/\n```\n\nЗная этот путь, инженер на машине кластера может прочитать `memory.events` и `cpu.stat` любого контейнера и узнать, сколько раз в нём срабатывал OOM killer и сколько он простоял из-за квоты.',
      'Kubelet lays out the pods’ cgroups in the tree according to the pod’s quality of service class (QoS). A pod whose requests equal its limits for all resources gets the Guaranteed class, a pod with some requests gets Burstable, a pod with neither requests nor limits gets BestEffort. The path to a container’s group looks like this:\n\n```\n/sys/fs/cgroup/kubepods.slice/kubepods-burstable.slice/kubepods-burstable-pod<UID>.slice/cri-containerd-<ID>.scope/\n```\n\nKnowing this path, an engineer on a cluster machine can read `memory.events` and `cpu.stat` of any container and learn how many times the OOM killer fired in it and how long it stood still because of the quota.',
    ),
    ...look(
      'deep.cgroup-tree',
      bi(
        'Схема ниже собирает урок на одном узле Kubernetes. Слева настоящее дерево групп от корня `/sys/fs/cgroup` через `kubepods.slice` и группу класса QoS до группы пода и групп его контейнеров, справа файлы, которые kubelet записывает в группу контейнера. Подвигайте запросы и лимиты контейнера и посмотрите, какие числа появятся в `cpu.weight`, `cpu.max` и `memory.max` и в какую ветку дерева переедет под.',
        'The diagram below brings the lesson together on one Kubernetes node. On the left is a real group tree from the root `/sys/fs/cgroup` through `kubepods.slice` and the QoS class group down to the pod’s group and the groups of its containers, and on the right the files kubelet writes into the container’s group. Move the container’s requests and limits and see which numbers appear in `cpu.weight`, `cpu.max` and `memory.max` and which branch of the tree the pod moves to.',
      ),
      bi(
        'Ручки сверху задают запросы и лимиты контейнера так же, как поля `resources` в описании пода; под схемой показан получившийся фрагмент YAML и класс QoS. В разделе «Сломать» можно убрать `memory` из `subtree_control` у `kubepods.slice` и увидеть, что файла `memory.max` у контейнера не станет. Щелчок по группе или файлу открывает карточку.',
        'The knobs at the top set the container’s requests and limits the same way as the `resources` fields of a pod description; under the diagram you see the resulting YAML fragment and the QoS class. In the “Break it” section you can remove `memory` from the `subtree_control` of `kubepods.slice` and see that the container no longer has a `memory.max` file. A click on a group or a file opens a card.',
      ),
      undefined,
      'look-cgroup-tree',
    ),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Контрольная группа — это каталог в `/sys/fs/cgroup` с общим бюджетом и учётом для процессов, чьи номера записаны в `cgroup.procs`. Лимиты задаются записью в файлы `cpu.max`, `memory.max`, `pids.max`, а ответы на вопросы «почему тормозит» и «почему перезапустился» лежат в `cpu.stat`, `memory.events`, `pids.events` и файлах давления. Kubernetes переводит limits контейнера в `cpu.max` и `memory.max`, request процессора в `cpu.weight`, а request памяти оставляет планировщику.',
        'A cgroup is a directory in `/sys/fs/cgroup` with a shared budget and accounting for the processes whose PIDs are written in `cgroup.procs`. Limits are set by writing into the files `cpu.max`, `memory.max`, `pids.max`, and the answers to “why is it slow” and “why did it restart” lie in `cpu.stat`, `memory.events`, `pids.events` and the pressure files. Kubernetes turns a container’s limits into `cpu.max` and `memory.max`, the CPU request into `cpu.weight`, and leaves the memory request to the scheduler.',
      ),
    },
    ...more(
      look(
        'deep.budget',
        bi(
          'Схема ниже соединяет обе модели урока в одну: слева шкала памяти группы с отметками `memory.high` и `memory.max`, справа лента процессорного времени по периодам в сто миллисекунд. Меняйте лимиты и нагрузку и смотрите, когда ядро замедляет процессы, когда останавливает их до следующего периода и когда вызывает OOM killer.',
          'The diagram below joins both models of the lesson into one: on the left the group’s memory scale with the marks `memory.high` and `memory.max`, on the right the CPU time tape in hundred-millisecond periods. Change the limits and the load and watch when the kernel slows the processes down, when it pauses them until the next period and when it calls the OOM killer.',
        ),
        bi(
          'Подвигайте ручки слева для памяти и справа для процессора. Красная штриховка на ленте — время, когда ядро держит группу остановленной. Счётчики под схемой — это те же файлы, которые вы прочитали в терминале.',
          'Move the knobs on the left for memory and on the right for the CPU. The red hatching on the tape is the time the kernel keeps the group paused. The counters under the diagram are the same files you read in the terminal.',
        ),
      ),
      diagram(
        'deep.d.cgroup-tree',
        bi(
          'Неподвижная схема ниже показывает то же дерево групп узла Kubernetes, что и модель в уроке, со всеми ветками сразу: рамка внутри рамки означает дочернюю группу, и лимит рамки действует на всё, что внутри. Начните с корня слева и спуститесь до группы контейнера, а справа сравните файлы контейнера с путём его процесса.',
          'The still diagram below shows the same group tree of a Kubernetes node as the model in the lesson, with all branches at once: a frame inside a frame is a child group, and a frame’s limit applies to everything inside it. Start at the root on the left and go down to the container’s group, then on the right compare the container’s files with the path of its process.',
        ),
        dHowto(),
      ),
    ),
  ],
};
