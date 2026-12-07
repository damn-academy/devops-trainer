// Words of deep.d.disruptions (module 4). The Russian is the builder's draft
// written to web/STYLE-RU.md.
import type { Bi } from '../../../core/i18n';
import type { ItemText } from './engine/types';

const b = (ru: string, en: string): Bi => ({ ru, en });

export const text: Record<string, ItemText> = {
  // ── kubectl drain ──
  drainT: {
    label: b('Обслуживание узла', 'Node maintenance'),
    sub: b('администратор запускает kubectl drain', 'an administrator runs kubectl drain'),
    what: b('Добровольный уход: узел нужно перезагрузить или обновить, и поды с него убирают заранее.', 'A voluntary departure: the node has to be rebooted or upgraded, and its pods are moved off in advance.'),
    who: b('Администратор или автоматическое обновление кластера.', 'An administrator or an automated cluster upgrade.'),
    see: ['kubectl drain worker-1 --ignore-daemonsets'],
  },
  drainM: {
    label: 'eviction API',
    sub: 'POST pods/eviction',
    what: b('kubectl drain просит API-сервер выселить каждый под узла отдельным запросом к подресурсу pods/eviction.', 'kubectl drain asks the API server to evict each pod of the node with its own request to the pods/eviction subresource.'),
    who: b('kube-apiserver принимает запрос.', 'kube-apiserver takes the request.'),
    see: ['kubectl drain worker-1 --ignore-daemonsets -v=6'],
  },
  drainC: {
    label: b('Проверка PDB', 'PDB check'),
    sub: b('ALLOWED DISRUPTIONS больше нуля?', 'ALLOWED DISRUPTIONS above zero?'),
    what: b('API-сервер разрешает выселение, только если бюджет перебоев позволяет потерять ещё один под. Иначе он отвечает кодом 429, и kubectl повторяет запрос каждые 5 секунд.', 'The API server allows the eviction only if the disruption budget lets one more pod go. Otherwise it answers 429, and kubectl retries every 5 seconds.'),
    who: b('kube-apiserver по объекту PodDisruptionBudget.', 'kube-apiserver, from the PodDisruptionBudget object.'),
    see: ['kubectl get pdb'],
  },
  drainR: {
    label: b('Удаление со сроком на завершение', 'Graceful deletion'),
    sub: b('под получает TERM и срок terminationGracePeriodSeconds, по умолчанию 30 секунд', 'the pod gets TERM and terminationGracePeriodSeconds, 30 seconds by default'),
    what: b('Под удаляется так же, как командой kubectl delete: контейнеры получают сигнал TERM и время завершить работу.', 'The pod is deleted just as with kubectl delete: the containers get TERM and time to finish.'),
    who: b('kubelet останавливает контейнеры после того, как API-сервер пометил под на удаление.', 'kubelet stops the containers after the API server marks the pod for deletion.'),
    see: ['kubectl get pods -w'],
  },
  drainPdb: { label: b('Бюджет перебоев: да', 'Disruption budget: yes'), what: b('drain никогда не нарушает бюджет и скорее будет ждать бесконечно.', 'drain never violates the budget and would rather wait forever.'), who: b('Проверку делает API-сервер.', 'The API server does the check.'), see: ['kubectl get pdb'] },
  drainGrace: { label: b('Срок на завершение: да', 'Grace period: yes'), what: b('Поду даётся его terminationGracePeriodSeconds; флаг --grace-period у drain может его изменить.', 'The pod gets its terminationGracePeriodSeconds; drain’s --grace-period flag can override it.'), who: b('kubelet.', 'kubelet.'), see: ['kubectl get pod web-1 -o jsonpath={.spec.terminationGracePeriodSeconds}'] },
  drainRe: { label: b('Замену создаёт контроллер: да', 'Controller recreates: yes'), what: b('ReplicaSet или StatefulSet создаёт новый под, и планировщик ставит его на другой узел, потому что этот закрыт.', 'The ReplicaSet or StatefulSet creates a new pod, and the scheduler places it on another node, since this one is closed.'), who: b('Контроллер владельца пода.', 'The controller that owns the pod.'), see: ['kubectl get pods -o wide -w'] },

  // ── a Deployment rollout ──
  rolloutT: {
    label: b('Выкладка новой версии', 'A new version rollout'),
    sub: b('kubectl set image или apply меняет шаблон пода', 'kubectl set image or apply changes the pod template'),
    what: b('Шаблон пода в Deployment изменился, и контроллер заменяет старые поды новыми по шагам.', 'The pod template of a Deployment changed, and the controller replaces old pods with new ones step by step.'),
    who: b('Тот, кто выкладывает: человек или конвейер.', 'Whoever rolls out: a person or a pipeline.'),
    see: ['kubectl rollout status deployment/web'],
  },
  rolloutM: {
    label: b('Контроллер Deployment', 'Deployment controller'),
    sub: 'kube-controller-manager',
    what: b('Контроллер Deployment уменьшает старый ReplicaSet, а тот удаляет лишние поды обычным удалением, без API выселения.', 'The Deployment controller scales the old ReplicaSet down, and it deletes the extra pods with a plain deletion, without the eviction API.'),
    who: b('kube-controller-manager.', 'kube-controller-manager.'),
    see: ['kubectl get rs -w'],
  },
  rolloutC: {
    label: b('maxUnavailable и готовность', 'maxUnavailable and readiness'),
    sub: b('бюджет перебоев не проверяется', 'the disruption budget is not checked'),
    what: b('Сколько старых подов можно убрать, решают maxUnavailable и проверка готовности новых подов. PodDisruptionBudget при этом никто не читает.', 'How many old pods may go is decided by maxUnavailable and the readiness probe of the new pods. Nobody reads the PodDisruptionBudget here.'),
    who: b('Контроллер Deployment.', 'The Deployment controller.'),
    see: ['kubectl get deployment web -o jsonpath={.spec.strategy}'],
  },
  rolloutR: {
    label: b('Удаление со сроком на завершение', 'Graceful deletion'),
    sub: b('под получает TERM и свой срок на завершение', 'the pod gets TERM and its grace period'),
    what: b('Старый под удаляется так же, как командой kubectl delete: контейнеры получают сигнал TERM и время завершить работу.', 'The old pod is deleted just as with kubectl delete: the containers get TERM and time to finish.'),
    who: b('kubelet останавливает контейнеры.', 'kubelet stops the containers.'),
    see: ['kubectl get pods -w'],
  },
  rolloutPdb: { label: b('Бюджет перебоев: нет', 'Disruption budget: no'), what: b('Контроллер удаляет поды напрямую, мимо API выселения, поэтому бюджет выкладку не останавливает. Сервис защищают maxUnavailable и проверка готовности.', 'The controller deletes pods directly, bypassing the eviction API, so the budget does not stop a rollout. What protects the service is maxUnavailable and the readiness probe.'), who: b('Контроллер Deployment.', 'The Deployment controller.'), see: ['kubectl get pdb'] },
  rolloutGrace: { label: b('Срок на завершение: да', 'Grace period: yes'), what: b('Старые поды получают свой terminationGracePeriodSeconds.', 'Old pods get their terminationGracePeriodSeconds.'), who: b('kubelet.', 'kubelet.'), see: ['kubectl get pods -w'] },
  rolloutRe: { label: b('Замену создаёт контроллер: да', 'Controller recreates: yes'), what: b('Поды новой версии создаёт новый ReplicaSet, и при maxSurge больше нуля они появляются раньше, чем уходят старые.', 'The new ReplicaSet creates the pods of the new version, and with maxSurge above zero they appear before the old ones go.'), who: b('Контроллер Deployment и ReplicaSet.', 'The Deployment and ReplicaSet controllers.'), see: ['kubectl get rs'] },

  // ── preemption ──
  preemptT: {
    label: b('Важному поду нет места', 'An important pod has no room'),
    sub: b('под с высоким приоритетом ждёт в очереди', 'a high-priority pod waits in the queue'),
    what: b('Ни один узел не подходит поду, а на каком-то узле работают поды с меньшим приоритетом.', 'No node fits the pod, while some node runs pods with lower priority.'),
    who: b('Приоритет задаёт PriorityClass пода.', 'The pod’s PriorityClass sets the priority.'),
    see: ['kubectl get priorityclass'],
  },
  preemptM: {
    label: 'kube-scheduler',
    sub: 'PostFilter: DefaultPreemption',
    what: b('Планировщик ищет узел, где удаление подов с меньшим приоритетом освободит место, и выбирает тот, где жертв меньше всего.', 'The scheduler looks for a node where deleting lower-priority pods frees room and picks the one with the fewest victims.'),
    who: b('kube-scheduler, плагин DefaultPreemption.', 'kube-scheduler, the DefaultPreemption plugin.'),
    see: ['kubectl get events --field-selector reason=Preempted'],
  },
  preemptC: {
    label: b('Старается не нарушить PDB', 'Tries not to violate PDBs'),
    sub: b('узлы без нарушений бюджета в приоритете', 'nodes without budget violations come first'),
    what: b('Планировщик предпочитает жертвы, чьё удаление не нарушит бюджет. Если таких нет, он нарушит бюджет: приоритет важнее.', 'The scheduler prefers victims whose deletion does not break a budget. If there are none, it will break the budget: priority wins.'),
    who: b('kube-scheduler.', 'kube-scheduler.'),
    see: ['kubectl get pdb'],
  },
  preemptR: {
    label: b('Удаление жертв', 'Victims deleted'),
    sub: b('со сроком на завершение; вытесняющий под ждёт с nominatedNodeName', 'with a grace period; the preemptor waits with nominatedNodeName'),
    what: b('Жертвы удаляются с обычным сроком на завершение, а вытесняющий под стоит в очереди, пока место не освободится.', 'Victims are deleted gracefully, while the preemptor waits in the queue until the room is free.'),
    who: b('kube-scheduler удаляет жертвы через API-сервер.', 'kube-scheduler deletes the victims through the API server.'),
    see: ['kubectl get pod payments -o jsonpath={.status.nominatedNodeName}'],
  },
  preemptPdb: { label: b('Бюджет перебоев: по возможности', 'Disruption budget: if possible'), what: b('Бюджет учитывается при выборе жертв, но не останавливает вытеснение.', 'The budget is weighed when choosing victims, but it does not stop preemption.'), who: b('kube-scheduler.', 'kube-scheduler.'), see: ['kubectl get pdb'] },
  preemptGrace: { label: b('Срок на завершение: да', 'Grace period: yes'), what: b('Жертвы получают свой terminationGracePeriodSeconds.', 'Victims get their terminationGracePeriodSeconds.'), who: b('kubelet.', 'kubelet.'), see: ['kubectl get events --field-selector reason=Killing'] },
  preemptRe: { label: b('Замену создаёт контроллер: да', 'Controller recreates: yes'), what: b('Контроллер жертвы создаёт новый под, но тот может ждать в Pending, если места больше нет.', 'The victim’s controller creates a new pod, though it may wait as Pending if there is no room left.'), who: b('Контроллер владельца пода.', 'The controller that owns the pod.'), see: ['kubectl get pods --field-selector status.phase=Pending'] },

  // ── taint NoExecute ──
  taintT: {
    label: b('Запрет NoExecute на узле', 'A NoExecute taint on the node'),
    sub: b('например, узел перестал отвечать: not-ready, unreachable', 'say, the node went silent: not-ready, unreachable'),
    what: b('Запрет (taint) с эффектом NoExecute выгоняет с узла поды, у которых нет исключения для него. Такие запреты ставит контроллер узлов, когда узел пропал, или администратор.', 'A taint with the NoExecute effect drives off the node the pods that do not tolerate it. The node controller sets such taints when a node vanishes, or an administrator does.'),
    who: b('Контроллер узлов или администратор.', 'The node controller or an administrator.'),
    see: ['kubectl describe node worker-2 | grep Taints'],
  },
  taintM: {
    label: 'taint-eviction-controller',
    sub: 'kube-controller-manager',
    what: b('Контроллер, который удаляет поды без подходящего исключения (toleration) с узлов, на которых стоит запрет NoExecute.', 'The controller that deletes pods without a matching toleration from nodes with a NoExecute taint.'),
    who: b('Входит в kube-controller-manager.', 'Part of kube-controller-manager.'),
    see: ['kubectl get events --field-selector reason=TaintManagerEviction'],
  },
  taintC: {
    label: 'tolerationSeconds',
    sub: b('сколько под может ещё оставаться на узле', 'how long the pod may still stay'),
    what: b('Если у пода есть исключение для запрета с ограничением tolerationSeconds, под удалят по истечении этого времени. По умолчанию исключения для запретов not-ready и unreachable действуют 300 секунд.', 'If the pod tolerates the taint with tolerationSeconds, it is deleted when that time runs out. By default pods tolerate not-ready and unreachable for 300 seconds.'),
    who: b('Значение по умолчанию дописывает встроенное правило API-сервера DefaultTolerationSeconds.', 'The DefaultTolerationSeconds admission plugin adds the default.'),
    see: ['kubectl get pod web-1 -o jsonpath={.spec.tolerations}'],
  },
  taintR: {
    label: b('Удаление пода', 'Pod deleted'),
    sub: b('обычное удаление; бюджет перебоев не проверяется', 'a plain deletion; the disruption budget is not asked'),
    what: b('Контроллер удаляет под через API-сервер напрямую, без eviction API, поэтому бюджет не проверяется.', 'The controller deletes the pod through the API server directly, not the eviction API, so the budget is not checked.'),
    who: b('taint-eviction-controller.', 'The taint-eviction-controller.'),
    see: ['kubectl get events --field-selector reason=TaintManagerEviction'],
  },
  taintPdb: { label: b('Бюджет перебоев: нет', 'Disruption budget: no'), what: b('Удаление идёт мимо eviction API, бюджет не останавливает его.', 'The deletion bypasses the eviction API; the budget does not stop it.'), who: b('taint-eviction-controller.', 'The taint-eviction-controller.'), see: ['kubectl get pdb'] },
  taintGrace: { label: b('Срок на завершение: да', 'Grace period: yes'), what: b('Если kubelet на узле работает, контейнеры получают обычный срок на завершение.', 'If kubelet on the node is running, the containers get their usual grace period.'), who: b('kubelet.', 'kubelet.'), see: ['kubectl get pods -o wide -w'] },
  taintRe: { label: b('Замену создаёт контроллер: да', 'Controller recreates: yes'), what: b('Контроллер владельца создаёт новый под на другом узле.', 'The owner’s controller creates a new pod on another node.'), who: b('Контроллер владельца пода.', 'The controller that owns the pod.'), see: ['kubectl get pods -o wide'] },

  // ── node pressure ──
  pressureT: {
    label: b('Узлу не хватает ресурса', 'The node runs short'),
    sub: b('память, диск или inode ниже порога', 'memory, disk or inodes below the threshold'),
    what: b('Свободной памяти или места на диске узла осталось меньше порога evictionHard.', 'The node’s free memory or disk space fell below the evictionHard threshold.'),
    who: b('Нагрузка подов; порог задаёт конфигурация kubelet.', 'The pods’ load; the kubelet configuration sets the threshold.'),
    see: ['kubectl describe node worker-1 | grep -A6 Conditions'],
  },
  pressureM: {
    label: 'kubelet',
    sub: 'eviction manager',
    what: b('Часть kubelet, которая каждые 10 секунд сравнивает ресурсы узла с порогами и при нехватке выселяет поды.', 'The part of kubelet that compares the node’s resources with the thresholds every 10 seconds and evicts pods in a shortage.'),
    who: b('kubelet на каждом узле.', 'kubelet on every node.'),
    see: ['journalctl -u kubelet | grep -i evict'],
  },
  pressureC: {
    label: b('Очередь на выселение', 'The eviction order'),
    sub: b('сверх запроса? приоритет? насколько сверх?', 'over the request? priority? how far over?'),
    what: b('Первыми выселяются поды, которые заняли больше своего запроса; среди них сначала поды с меньшим приоритетом, потом те, кто сильнее превысил запрос.', 'First go pods using more than their request; among them lower priority first, then those furthest over their request.'),
    who: b('kubelet.', 'kubelet.'),
    see: ['kubectl top pods'],
  },
  pressureR: {
    label: b('Под выселен', 'The pod is evicted'),
    sub: b('статус Failed, причина Evicted; на узле запрет memory-pressure', 'status Failed, reason Evicted; the node gets the memory-pressure taint'),
    what: b('kubelet останавливает контейнеры и оставляет под в списке со статусом Failed и сообщением о нехватке ресурса.', 'kubelet stops the containers and leaves the pod listed as Failed with a message about the shortage.'),
    who: b('kubelet.', 'kubelet.'),
    see: ['kubectl get pods --field-selector status.phase=Failed'],
  },
  pressurePdb: { label: b('Бюджет перебоев: нет', 'Disruption budget: no'), what: b('kubelet спасает узел и бюджеты не проверяет.', 'kubelet is saving the node and does not ask about budgets.'), who: b('kubelet.', 'kubelet.'), see: ['kubectl get pdb'] },
  pressureGrace: { label: b('Срок на завершение: нет', 'Grace period: no'), what: b('При жёстком пороге evictionHard контейнеры останавливаются сразу. Срок даётся только при мягком пороге evictionSoft.', 'At the hard evictionHard threshold the containers stop at once. A grace period is given only at the soft evictionSoft threshold.'), who: b('kubelet.', 'kubelet.'), see: ['kubectl get --raw /api/v1/nodes/worker-1/proxy/configz'] },
  pressureRe: { label: b('Замену создаёт контроллер: да', 'Controller recreates: yes'), what: b('Контроллер создаёт новый под, но на этот узел его не пустит запрет, пока нехватка не пройдёт.', 'The controller creates a new pod, but the taint keeps it off this node until the shortage is over.'), who: b('Контроллер владельца пода.', 'The controller that owns the pod.'), see: ['kubectl get pods -o wide'] },

  // ── OOM killer ──
  oomT: {
    label: b('Контейнер упёрся в предел', 'The container hit its limit'),
    sub: b('память группы достигла limits.memory', 'the group’s memory reached limits.memory'),
    what: b('Процессы контейнера заняли столько памяти, сколько записано в memory.max его контрольной группы.', 'The container’s processes took as much memory as memory.max of its control group allows.'),
    who: b('Процесс приложения; предел пишет kubelet по limits.memory.', 'The application process; kubelet writes the limit from limits.memory.'),
    see: ['cat /sys/fs/cgroup/kubepods.slice/.../memory.max'],
  },
  oomM: {
    label: b('Ядро: OOM killer', 'The kernel: OOM killer'),
    sub: 'memory.max',
    what: b('OOM killer ядра выбирает процесс внутри этой контрольной группы и завершает его сигналом KILL. Kubernetes в этом решении не участвует.', 'The kernel’s OOM killer picks a process inside this control group and ends it with KILL. Kubernetes takes no part in the decision.'),
    who: b('Ядро Linux.', 'The Linux kernel.'),
    see: ['dmesg | grep -i "memory cgroup out of memory"'],
  },
  oomC: {
    label: b('Ничего не проверяется', 'Nothing is checked'),
    sub: b('ни бюджет, ни приоритет, ни класс QoS', 'neither budget, nor priority, nor QoS class'),
    what: b('Ядро действует внутри группы мгновенно, правила Kubernetes до него не доходят.', 'The kernel acts inside the group instantly; Kubernetes rules never reach it.'),
    who: b('Ядро Linux.', 'The Linux kernel.'),
    see: ['cat /sys/fs/cgroup/kubepods.slice/.../memory.events'],
  },
  oomR: {
    label: b('Это не выселение', 'This is not an eviction'),
    sub: b('контейнер перезапускается на месте: OOMKilled, код 137, RESTARTS растёт', 'the container restarts in place: OOMKilled, exit code 137, RESTARTS grows'),
    what: b('Под остаётся на том же узле с тем же именем, kubelet перезапускает только контейнер по restartPolicy. При повторах перезапуски идут с растущей паузой (CrashLoopBackOff).', 'The pod stays on the same node with the same name, and kubelet restarts only the container per restartPolicy. On repeats the restarts come with a growing pause (CrashLoopBackOff).'),
    who: b('kubelet по restartPolicy пода.', 'kubelet, per the pod’s restartPolicy.'),
    see: ['kubectl get pod web-1', 'kubectl describe pod web-1 | grep -A3 "Last State"'],
  },
  oomPdb: { label: b('Бюджет перебоев: не применяется', 'Disruption budget: does not apply'), what: b('Под не покидает узел, поэтому бюджет здесь ни при чём.', 'The pod does not leave the node, so the budget is beside the point.'), who: b('Ядро Linux.', 'The Linux kernel.'), see: ['kubectl get pdb'] },
  oomGrace: { label: b('Срок на завершение: нет', 'Grace period: no'), what: b('Сигнал KILL нельзя перехватить, процесс завершается мгновенно.', 'The KILL signal cannot be caught; the process ends at once.'), who: b('Ядро Linux.', 'The Linux kernel.'), see: ['kubectl get pod web-1 -o jsonpath={.status.containerStatuses[0].lastState}'] },
  oomRe: { label: b('Пересоздаётся контейнер, а не под', 'The container restarts, not the pod'), what: b('Контроллер ничего не делает: под тот же, перезапускается только его контейнер.', 'The controller does nothing: the pod is the same, only its container restarts.'), who: b('kubelet.', 'kubelet.'), see: ['kubectl get pod web-1 -o jsonpath={.status.containerStatuses[0].restartCount}'] },
};
