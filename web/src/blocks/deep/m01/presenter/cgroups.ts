// Presenter layer of lesson deep.cgroups (session 3).

import { bi } from '../../../../core/i18n';
import type { PresenterNote } from '../../../../core/types';

export const CGROUPS_PRESENTER: Record<string, PresenterNote> = {
  hook: {
    minutes: 2,
    note: bi(
      'Спросите зал, у кого поды получали статус `OOMKilled` и у кого были задержки при низкой загрузке процессора. Обе истории разбираются в этом занятии.',
      'Ask the room who has had pods with the `OOMKilled` status and who has seen delays at a low CPU load. Both stories are taken apart in this session.',
    ),
  },
  what: {
    minutes: 3,
    note: bi(
      'Подчеркните разницу с пространствами имён: пространство имён решает, что процесс видит, а контрольная группа решает, сколько он берёт.',
      'Stress the difference from namespaces: a namespace decides what a process sees, a cgroup decides how much it takes.',
    ),
  },
  'quiz-empty': {
    minutes: 1,
    answer: bi(
      'Ни на кого: лимит группы действует только на её процессы, а в группе их нет.',
      'Nobody: a group’s limit applies only to its processes, and the group has none.',
    ),
  },
  controllers: {
    minutes: 4,
    note: bi(
      'Частая ошибка на практике — контроллер не включён у родителя, и файла лимита в группе нет. Скажите об этом заранее, задание ниже на это опирается.',
      'A frequent mistake in practice is a controller not enabled at the parent, so the group has no limit file. Say this beforehand: the task below relies on it.',
    ),
  },
  'controllers-more': { minutes: 2 },
  'try-create': {
    minutes: 8,
    note: bi(
      'Сюда входит загрузка машины урока, около минуты. Если в `cgroup.subtree_control` корня контроллеры уже включены, создание группы сводится к `mkdir`. Частая ошибка в лимите памяти — запись без суффикса: `echo 50 > memory.max` даёт 50 байт, а не 50 МиБ.',
      'This includes booting the lesson machine, about a minute. If the root’s `cgroup.subtree_control` already lists the controllers, creating the group comes down to `mkdir`. A common mistake in the memory limit is a write without a suffix: `echo 50 > memory.max` gives 50 bytes, not 50 MiB.',
    ),
  },
  files: {
    minutes: 3,
    note: bi(
      'Пройдитесь по таблице сверху вниз и подчеркните, что на большинство вопросов о контейнере отвечают два файла: `memory.events` и `cpu.stat`.',
      'Go through the table from top to bottom and stress that two files answer most questions about a container: `memory.events` and `cpu.stat`.',
    ),
  },
  pressure: { minutes: 2 },
  'try-pressure': {
    minutes: 3,
    answer: bi(
      'Поле `avg10` показывает в процентах, какую долю последних десяти секунд хотя бы один процесс группы ждал ресурса. В простаивающей группе там 0.00.',
      'The `avg10` field shows, in percent, what share of the last ten seconds at least one process of the group waited for the resource. In an idle group it is 0.00.',
    ),
  },
  'look-budget-mem-intro': { minutes: 1 },
  'look-budget-mem': {
    minutes: 4,
    note: bi(
      'Поднимите запрос приложения выше `memory.max`: зал увидит, что OOM killer выбирает самый большой процесс группы, а маленькая оболочка остаётся. Обратите внимание на счётчики `high`, `max` и `oom_kill` под сосудом.',
      'Raise the application’s request above `memory.max`: the room sees that the OOM killer picks the largest process of the group, while the small shell survives. Point out the `high`, `max` and `oom_kill` counters under the jar.',
    ),
  },
  'try-oom': {
    minutes: 6,
    answer: bi(
      'Команда `alloc 20` выполняется, а `alloc 200` завершается сообщением `Killed`: группа упёрлась в предел 50 МиБ, OOM killer завершил программу сигналом KILL, и счётчик `oom_kill` в `memory.events` стал равен 1.',
      '`alloc 20` runs, while `alloc 200` ends with the message `Killed`: the group hit its 50 MiB limit, the OOM killer ended the program with KILL, and the `oom_kill` counter in `memory.events` became 1.',
    ),
  },
  throttling: {
    minutes: 3,
    note: bi(
      'Это главная мысль занятия для практиков: при низкой средней загрузке запросы ждут из-за квоты. Нарисуйте на доске период в 100 мс, из которого восемь потоков съедают квоту за шесть миллисекунд.',
      'This is the main point of the session for practitioners: at a low average load, requests wait because of the quota. Draw a 100 ms period on the board in which eight threads eat up the quota in six milliseconds.',
    ),
  },
  'look-budget-cpu-intro': { minutes: 1 },
  'look-budget-cpu': {
    minutes: 5,
    note: bi(
      'Поставьте восемь потоков при квоте 50 мс: группа работает шесть с небольшим миллисекунд и стоит до следующего периода. Потом включите соседнюю группу и покажите, что без квоты процессор делится по весам `cpu.weight`.',
      'Set eight threads with a 50 ms quota: the group runs for a little over six milliseconds and is paused until the next period. Then turn on the neighbour group and show that without a quota the CPU is shared by `cpu.weight`.',
    ),
  },
  'try-throttle': {
    minutes: 5,
    answer: bi(
      'Да, растёт: `burner` в каждом периоде расходует квоту в 20 мс и стоит до следующего периода, поэтому растут `nr_throttled` и `throttled_usec`, а `top` показывает около двадцати процентов одного ядра.',
      'Yes, it grows: `burner` uses up its 20 ms quota in every period and is paused until the next one, so `nr_throttled` and `throttled_usec` grow, and `top` shows about twenty percent of one core.',
    ),
  },
  'quiz-latency': {
    minutes: 1,
    answer: bi(
      'В `cpu.stat` группы контейнера: если растут `nr_throttled` и `throttled_usec`, задержки объясняются квотой.',
      'In the `cpu.stat` of the container’s group: if `nr_throttled` and `throttled_usec` grow, the quota explains the delays.',
    ),
  },
  'try-pids': {
    minutes: 3,
    note: bi(
      'Перед заданием попросите остановить `burner` командой `kill %1`: он тоже занимает место в пределе процессов.',
      'Before the task, ask the learners to stop `burner` with `kill %1`: it also takes a place in the process limit.',
    ),
    answer: bi(
      'Запускается меньше тридцати процессов: в группе их может быть не больше 20 вместе с оболочкой. Остальные запуски получают ошибку «Resource temporarily unavailable», и счётчик `max` в `pids.events` растёт.',
      'Fewer than thirty processes start: the group may hold no more than 20 of them, the shell included. The remaining starts get the error “Resource temporarily unavailable”, and the `max` counter in `pids.events` grows.',
    ),
  },
  k8s: {
    minutes: 5,
    note: bi(
      'Вес для запроса `500m` зависит от версии контейнерной среды: 59 в runc 1.4, crun 1.23 и новее и 20 в более старых. Если на узлах у слушателей другое число, дело в версии.',
      'The weight for a `500m` request depends on the container runtime version: 59 in runc 1.4, crun 1.23 and newer, and 20 in older ones. If the learners see another number on their nodes, the version is the reason.',
    ),
  },
  'quiz-oomkilled': {
    minutes: 1,
    answer: bi(
      'Группа контейнера упёрлась в `memory.max`, OOM killer внутри группы завершил процесс сигналом KILL, и счётчик `oom_kill` в `memory.events` вырос. Выселение пода Kubernetes отмечает другим статусом, Evicted.',
      'The container’s group hit `memory.max`, the OOM killer inside the group ended a process with KILL, and the `oom_kill` counter in `memory.events` went up. Kubernetes marks an eviction with another status, Evicted.',
    ),
  },
  'd-requests-limits-intro': { minutes: 1 },
  'd-requests-limits': {
    minutes: 3,
    skip: bi(
      'Пропустите схему: таблица в порции о Kubernetes говорит то же самое, а классы QoS объяснит следующая порция.',
      'If short of time, skip the diagram: the table in the Kubernetes portion says the same, and the next portion explains the QoS classes.',
    ),
  },
  'quiz-k8s': {
    minutes: 2,
    answer: bi(
      'Запрос процессора становится `cpu.weight`, лимит процессора — `cpu.max`, лимит памяти — `memory.max`, а запрос памяти в контрольную группу не пишется: им пользуется только планировщик.',
      'The CPU request becomes `cpu.weight`, the CPU limit `cpu.max`, the memory limit `memory.max`, and the memory request is not written into the cgroup: only the scheduler uses it.',
    ),
  },
  qos: {
    minutes: 4,
    note: bi(
      'Если у слушателей есть доступ к узлу Kubernetes, предложите после занятия найти по этому пути группу своего пода и прочитать её `memory.events`.',
      'If learners have access to a Kubernetes node, suggest that after the session they find their pod’s group by this path and read its `memory.events`.',
    ),
  },
  'look-cgroup-tree-intro': { minutes: 1 },
  'look-cgroup-tree': {
    minutes: 5,
    note: bi(
      'Поставьте запросы равными лимитам, и под переедет в `kubepods.slice` с классом Guaranteed. Уберите лимиты, и он станет Burstable, а без запросов и лимитов — BestEffort.',
      'Set the requests equal to the limits, and the pod moves to `kubepods.slice` with the Guaranteed class. Remove the limits, and it becomes Burstable; with neither requests nor limits it is BestEffort.',
    ),
    skip: bi(
      'Покажите путь к группе контейнера из порции о классах QoS и пропустите модель.',
      'If short of time, show the path to the container’s group from the QoS portion and skip the model.',
    ),
  },
  summary: { minutes: 1 },
  'look-intro': { minutes: 1 },
  look: { minutes: 4 },
  'd-cgroup-tree-intro': { minutes: 1 },
  'd-cgroup-tree': { minutes: 3 },
};
