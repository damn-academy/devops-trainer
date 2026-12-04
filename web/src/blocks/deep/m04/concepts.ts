// Concepts of module 4 «Нагрузки и планирование». The card text (`short`)
// is the first paragraph of the entity in ~/projects/damn-academy/deep/
// module-04/entities.ru.md; that file is generated from ENTITIES below
// (scripts in the module folder), so the card, the reference and the
// lesson never drift apart. `who` and `see` are the reference's second
// paragraph: who creates the thing and which command shows it.

import { bi, type Bi } from '../../../core/i18n';
import type { Concept } from '../../../core/types';

export interface Entity {
  id: string;
  lesson: string;
  term: [string, string];
  what: [string, string];
  who: [string, string];
  see: string[];
}

const e = (id: string, lesson: string, term: [string, string], what: [string, string], who: [string, string], see: string[]): Entity => ({ id, lesson, term, what, who, see });

export const ENTITIES: Entity[] = [
  // ── Deployment updates ──
  e('deep.rolling-update', 'deep.rollout', ['постепенная выкладка', 'rolling update'], [
    'Постепенная выкладка (rolling update) — способ, которым Deployment заменяет поды старой версии подами новой, не останавливая сервис. Контроллер ведёт замену шагами: добавляет новые поды и убирает старые так, чтобы общее число подов не превышало `replicas` больше чем на `maxSurge`, а число доступных не опускалось ниже `replicas` больше чем на `maxUnavailable`. Новый под считается доступным, когда проверка готовности проходит у него не меньше `minReadySeconds` секунд подряд, поэтому сломанная версия застревает на первых шагах, а старые поды продолжают работать.',
    'A rolling update is how a Deployment replaces the pods of the old version with pods of the new one without stopping the service. The controller works in steps: it adds new pods and removes old ones so that the total never exceeds `replicas` by more than `maxSurge` and the number of available pods never falls below `replicas` by more than `maxUnavailable`. A new pod counts as available once its readiness probe has passed for at least `minReadySeconds` in a row, so a broken version gets stuck in the first steps while the old pods keep serving.',
  ], [
    'Стратегию задают в `spec.strategy` Deployment; по умолчанию это `RollingUpdate` с `maxSurge: 25%` и `maxUnavailable: 25%`. Выкладку ведёт контроллер Deployment в kube-controller-manager.',
    'The strategy is set in the Deployment’s `spec.strategy`; the default is `RollingUpdate` with `maxSurge: 25%` and `maxUnavailable: 25%`. The Deployment controller in kube-controller-manager runs the rollout.',
  ], ['kubectl rollout status deployment/web', 'kubectl get rs -w', 'kubectl describe deployment web']),
  e('deep.revision', 'deep.rollout', ['ревизия', 'revision'], [
    'Ревизия — номер версии шаблона пода в Deployment. Каждый новый шаблон получает свой ReplicaSet, а номер ревизии записывается в его аннотацию `deployment.kubernetes.io/revision`. Старые ReplicaSet с нулём реплик и есть история выкладок: откат копирует шаблон из старого ReplicaSet обратно в Deployment и становится новой ревизией. Сколько старых ReplicaSet хранить, задаёт `revisionHistoryLimit`, по умолчанию 10.',
    'A revision is the version number of a Deployment’s pod template. Every new template gets its own ReplicaSet, and the revision number is written into its annotation `deployment.kubernetes.io/revision`. The old ReplicaSets scaled to zero are the rollout history: a rollback copies the template of an old ReplicaSet back into the Deployment and becomes a new revision. `revisionHistoryLimit` sets how many old ReplicaSets are kept, 10 by default.',
  ], [
    'Номер ставит контроллер Deployment, причину берёт из аннотации `kubernetes.io/change-cause` в Deployment.',
    'The Deployment controller sets the number and takes the cause from the Deployment’s annotation `kubernetes.io/change-cause`.',
  ], ['kubectl rollout history deployment/web', 'kubectl rollout history deployment/web --revision=2', 'kubectl rollout undo deployment/web --to-revision=1']),
  e('deep.progress-deadline', 'deep.rollout', ['срок выкладки', 'progress deadline'], [
    'Срок выкладки (`progressDeadlineSeconds`, по умолчанию 600 секунд) — время, за которое выкладка Deployment должна продвинуться хотя бы на один доступный под. Если этого не произошло, условие `Progressing` получает статус `False` и причину `ProgressDeadlineExceeded`. Сам Kubernetes при этом ничего не откатывает: это условие служит сигналом для человека, системы выкладки и команды `kubectl rollout status`, которая завершается с ошибкой.',
    'The progress deadline (`progressDeadlineSeconds`, 600 seconds by default) is the time within which a Deployment’s rollout must advance by at least one available pod. If it does not, the `Progressing` condition gets status `False` and reason `ProgressDeadlineExceeded`. Kubernetes itself rolls nothing back: the condition is a signal for a person, a delivery pipeline and `kubectl rollout status`, which exits with an error.',
  ], ['Условие ставит контроллер Deployment.', 'The Deployment controller sets the condition.'], ['kubectl describe deployment web', "kubectl get deployment web -o jsonpath='{.status.conditions}'"]),

  // ── StatefulSet and DaemonSet ──
  e('deep.statefulset', 'deep.stateful', ['StatefulSet', 'StatefulSet'], [
    'StatefulSet — контроллер для подов, которым нужна постоянная идентичность: имя с порядковым номером (`db-0`, `db-1`), постоянное сетевое имя и свой том, который переживает пересоздание пода. По умолчанию он создаёт поды по одному в порядке номеров и ждёт готовности предыдущего, удаляет в обратном порядке, а обновляет от старшего номера к младшему. Удалённый под возвращается с тем же именем.',
    'A StatefulSet is a controller for pods that need a stable identity: a name with an ordinal (`db-0`, `db-1`), a stable network name and a volume of their own that survives the pod being recreated. By default it creates pods one at a time in ordinal order and waits for the previous one to be ready, deletes them in reverse order and updates from the highest ordinal down. A deleted pod comes back with the same name.',
  ], [
    'Работает в kube-controller-manager; историю шаблонов хранит в объектах ControllerRevision, номер пода пишет в метку `apps.kubernetes.io/pod-index`.',
    'It runs in kube-controller-manager; it keeps the template history in ControllerRevision objects and writes the pod’s ordinal into the label `apps.kubernetes.io/pod-index`.',
  ], ['kubectl get statefulset db', 'kubectl get pods -l app=db', 'kubectl get controllerrevisions']),
  e('deep.daemonset', 'deep.stateful', ['DaemonSet', 'DaemonSet'], [
    'DaemonSet — контроллер, который держит по одному поду на каждом подходящем узле: появился узел — появился под, удалили узел — удалился под. Число реплик у него не задают. Каждому поду контроллер прописывает правило размещения ровно на свой узел и исключения для служебных запретов, поэтому агенты журналов, мониторинга и сети работают даже на узлах, выведенных на обслуживание или испытывающих нехватку памяти.',
    'A DaemonSet is a controller that keeps one pod on every suitable node: a node appears, a pod appears; a node is removed, its pod goes. You do not set a replica count. The controller gives every pod an affinity rule for its own node only and tolerations for the system taints, so log, monitoring and network agents keep running even on nodes under maintenance or short of memory.',
  ], ['Работает в kube-controller-manager.', 'It runs in kube-controller-manager.'], ['kubectl get daemonset -A', 'kubectl get pods -o wide -l app=agent']),

  // ── Job and CronJob ──
  e('deep.job', 'deep.batch', ['Job', 'Job'], [
    'Job — контроллер для работы, у которой есть конец. Он создаёт поды и считает успешные завершения; когда их набралось `completions`, Job получает условие `Complete`. `parallelism` ограничивает число одновременно работающих подов, `backoffLimit` — число неудач, после которого Job сдаётся с условием `Failed`, `activeDeadlineSeconds` — общий срок. У подов Job `restartPolicy` бывает только `OnFailure` или `Never`.',
    'A Job is a controller for work that has an end. It creates pods and counts successful completions; once there are `completions` of them, the Job gets the `Complete` condition. `parallelism` caps the pods running at once, `backoffLimit` is the number of failures after which the Job gives up with the `Failed` condition, and `activeDeadlineSeconds` is the overall deadline. A Job’s pods have `restartPolicy` set to `OnFailure` or `Never` only.',
  ], ['Работает в kube-controller-manager; Job создаёт человек, конвейер или CronJob.', 'It runs in kube-controller-manager; a person, a pipeline or a CronJob creates Jobs.'], ['kubectl get jobs', 'kubectl describe job report', 'kubectl logs job/report']),
  e('deep.cronjob', 'deep.batch', ['CronJob', 'CronJob'], [
    'CronJob — контроллер, который по расписанию в формате cron создаёт Job. `concurrencyPolicy` решает, что делать, если прошлый запуск ещё работает: запустить рядом (`Allow`), пропустить (`Forbid`) или заменить (`Replace`). Контроллер хранит несколько последних успешных и неудачных Job, остальные удаляет. `suspend: true` приостанавливает расписание.',
    'A CronJob is a controller that creates Jobs on a cron schedule. `concurrencyPolicy` decides what to do when the previous run is still going: start another one beside it (`Allow`), skip (`Forbid`) or replace it (`Replace`). The controller keeps a few of the latest successful and failed Jobs and deletes the rest. `suspend: true` pauses the schedule.',
  ], ['Работает в kube-controller-manager.', 'It runs in kube-controller-manager.'], ['kubectl get cronjobs', 'kubectl get jobs --watch', 'kubectl create job manual-1 --from=cronjob/cleanup']),

  // ── the scheduler ──
  e('deep.filter-score', 'deep.scheduling', ['фильтрация и оценка', 'filtering and scoring'], [
    'Планировщик выбирает узел для пода в два прохода. Сначала фильтрация: каждый узел проверяется набором правил (хватит ли запрошенных ресурсов, подходит ли узел по меткам, есть ли у пода исключения для запретов узла), и узлы, не прошедшие хотя бы одно правило, отбрасываются. Потом оценка: оставшиеся узлы получают баллы за свободные ресурсы, предпочтения пода и другие признаки, и под достаётся узлу с наибольшей суммой. Если после фильтрации не осталось ни одного узла, под остаётся в `Pending`, а в событии `FailedScheduling` перечислено, сколько узлов отпало и по какой причине.',
    'The scheduler picks a node for a pod in two passes. First filtering: every node is checked by a set of rules (are there enough requested resources, does the node match by labels, does the pod tolerate the node’s taints), and nodes that fail any rule are dropped. Then scoring: the remaining nodes get points for free resources, the pod’s preferences and other signs, and the pod goes to the node with the highest total. If no node is left after filtering, the pod stays `Pending`, and the `FailedScheduling` event lists how many nodes were dropped and why.',
  ], [
    'Работает в kube-scheduler; каждое правило реализует отдельный плагин планировщика с именем вроде `NodeResourcesFit` или `TaintToleration`. Для расчёта ресурсов планировщик складывает запросы (`requests`) подов на узле и сравнивает с `allocatable` узла, а настоящую загрузку не смотрит.',
    'It runs in kube-scheduler; every rule is one of its plugins, named like `NodeResourcesFit` or `TaintToleration`. For resources the scheduler adds up the requests of the pods on a node and compares them with the node’s `allocatable`; it does not look at actual usage.',
  ], ['kubectl describe pod web-0', 'kubectl get events --field-selector reason=FailedScheduling', 'kubectl describe node worker-1']),
  e('deep.node-affinity', 'deep.scheduling', ['nodeSelector и node affinity', 'nodeSelector and node affinity'], [
    'Правила, которые привязывают под к узлам по их меткам. `nodeSelector` — простой список меток, которые обязаны быть у узла. Node affinity умеет больше: операторы `In`, `NotIn`, `Exists`, `DoesNotExist`, `Gt` и `Lt`, обязательные правила (`requiredDuringSchedulingIgnoredDuringExecution`) и пожелания с весами (`preferredDuringScheduling…`). Слова `IgnoredDuringExecution` означают, что правило проверяется только при размещении: если метку с узла сняли позже, работающий под там и останется.',
    'Rules that tie a pod to nodes by their labels. `nodeSelector` is a plain list of labels the node must have. Node affinity can do more: the operators `In`, `NotIn`, `Exists`, `DoesNotExist`, `Gt` and `Lt`, hard rules (`requiredDuringSchedulingIgnoredDuringExecution`) and weighted preferences (`preferredDuringScheduling…`). `IgnoredDuringExecution` means the rule is checked only at placement: if the label is removed from the node later, the running pod stays there.',
  ], [
    'Пишет автор манифеста в `spec.nodeSelector` и `spec.affinity.nodeAffinity` пода; метки узлам ставит администратор или облако (`topology.kubernetes.io/zone`).',
    'The manifest’s author writes them in the pod’s `spec.nodeSelector` and `spec.affinity.nodeAffinity`; an administrator or the cloud sets node labels (`topology.kubernetes.io/zone`).',
  ], ['kubectl get nodes --show-labels', 'kubectl label node worker-2 disk=ssd']),
  e('deep.taint', 'deep.scheduling', ['запрет (taint)', 'taint'], [
    'Запрет (taint) — отметка на узле вида `ключ=значение:эффект`, которая отталкивает поды. Эффект `NoSchedule` не даёт размещать на узле новые поды, `PreferNoSchedule` просит планировщик избегать узла, `NoExecute` вдобавок выгоняет с узла уже работающие поды. Kubernetes сам ставит такие метки узлам, которые не готовы, недоступны, выведены на обслуживание или испытывают нехватку ресурсов.',
    'A taint is a mark on a node of the form `key=value:effect` that repels pods. The `NoSchedule` effect keeps new pods off the node, `PreferNoSchedule` asks the scheduler to avoid it, and `NoExecute` also drives out pods already running there. Kubernetes itself taints nodes that are not ready, unreachable, under maintenance or short of resources.',
  ], [
    'Ставит администратор командой `kubectl taint` или компоненты Kubernetes (контроллер жизненного цикла узлов).',
    'An administrator sets them with `kubectl taint`, or Kubernetes components do (the node lifecycle controller).',
  ], ['kubectl describe node worker-1 | grep Taints', 'kubectl taint node worker-1 gpu=true:NoSchedule']),
  e('deep.toleration', 'deep.scheduling', ['исключение из запрета (toleration)', 'toleration'], [
    'Исключение из запрета (toleration) — запись в описании пода, которая разрешает ему встать на узел с определённым запретом. Исключение только разрешает и никуда не притягивает: под с исключением может встать и на обычный узел. Чтобы отдать узлы одной нагрузке, ставят и запрет на узлы, и правило размещения (nodeSelector или node affinity) в поды. Для `NoExecute` поле `tolerationSeconds` говорит, сколько секунд под может остаться на узле после появления метки.',
    'A toleration is an entry in a pod’s spec that allows it onto a node with a certain taint. It only allows and never attracts: a pod with a toleration may as well land on an ordinary node. To dedicate nodes to one workload you set both a taint on the nodes and a placement rule (nodeSelector or node affinity) in the pods. For `NoExecute`, `tolerationSeconds` says how many seconds the pod may stay on the node after the taint appears.',
  ], ['Пишет автор манифеста в `spec.tolerations`; DaemonSet и admission добавляют свои.', 'The manifest’s author writes them in `spec.tolerations`; DaemonSets and admission add their own.'], ["kubectl get pod web -o jsonpath='{.spec.tolerations}'"]),

  // ── pods relative to each other ──
  e('deep.pod-affinity', 'deep.spread', ['pod affinity и anti-affinity', 'pod affinity and anti-affinity'], [
    'Правила, которые размещают под с оглядкой на другие поды. Pod affinity требует или просит поставить под туда, где уже работают поды с определёнными метками, anti-affinity — туда, где их нет. Что значит «там же», задаёт `topologyKey`: с ключом `kubernetes.io/hostname` это один узел, с ключом `topology.kubernetes.io/zone` — одна зона. Обязательное anti-affinity по узлу даёт не больше одной реплики на узел, и лишние реплики остаются в `Pending`.',
    'Rules that place a pod with regard to other pods. Pod affinity requires or asks to put the pod where pods with certain labels already run; anti-affinity, where they do not. What “the same place” means is set by `topologyKey`: with `kubernetes.io/hostname` it is one node, with `topology.kubernetes.io/zone` one zone. Required anti-affinity by node gives at most one replica per node, and the extra replicas stay `Pending`.',
  ], ['Пишет автор манифеста в `spec.affinity.podAffinity` и `podAntiAffinity`; проверяет плагин InterPodAffinity планировщика.', 'The manifest’s author writes them in `spec.affinity.podAffinity` and `podAntiAffinity`; the scheduler’s InterPodAffinity plugin checks them.'], ['kubectl get pods -o wide -l app=web']),
  e('deep.topology-spread', 'deep.spread', ['распределение по топологии', 'topology spread constraints'], [
    'Правило `topologySpreadConstraints` просит планировщик раскладывать поды одной нагрузки по зонам или узлам равномерно. Перекос (skew) — разница между числом подов в самом заполненном и самом пустом домене; `maxSkew` задаёт допустимый перекос. При `whenUnsatisfiable: DoNotSchedule` под, который нарушил бы правило, остаётся в `Pending`, при `ScheduleAnyway` правило становится пожеланием. В отличие от anti-affinity, правило допускает несколько подов в одном домене.',
    'The `topologySpreadConstraints` rule asks the scheduler to spread the pods of one workload evenly over zones or nodes. The skew is the difference between the number of pods in the fullest and in the emptiest domain; `maxSkew` sets the allowed skew. With `whenUnsatisfiable: DoNotSchedule` a pod that would break the rule stays `Pending`; with `ScheduleAnyway` the rule becomes a preference. Unlike anti-affinity, it allows several pods in one domain.',
  ], ['Пишет автор манифеста в `spec.topologySpreadConstraints`; проверяет плагин PodTopologySpread планировщика.', 'The manifest’s author writes it in `spec.topologySpreadConstraints`; the scheduler’s PodTopologySpread plugin checks it.'], ['kubectl get pods -o wide -l app=web', 'kubectl get nodes -L topology.kubernetes.io/zone']),

  // ── priority ──
  e('deep.priority-class', 'deep.priority', ['класс приоритета (PriorityClass)', 'PriorityClass'], [
    'PriorityClass — объект кластера, который даёт имя числу-приоритету. Под ссылается на класс полем `priorityClassName`, и при создании пода API-сервер записывает число в `spec.priority`. Поды с большим приоритетом раньше выходят из очереди планировщика и могут вытеснять поды с меньшим. Встроенные классы `system-cluster-critical` и `system-node-critical` (около двух миллиардов) зарезервированы для компонентов кластера; класс с `globalDefault: true` достаётся подам без класса.',
    'A PriorityClass is a cluster object that gives a name to a priority number. A pod refers to a class with `priorityClassName`, and when the pod is created the API server writes the number into `spec.priority`. Pods with higher priority leave the scheduler’s queue first and may preempt pods with lower priority. The built-in classes `system-cluster-critical` and `system-node-critical` (about two billion) are reserved for cluster components; a class with `globalDefault: true` goes to pods without a class.',
  ], ['Создаёт администратор кластера.', 'A cluster administrator creates them.'], ['kubectl get priorityclasses', "kubectl get pod web -o jsonpath='{.spec.priority}'"]),
  e('deep.preemption', 'deep.priority', ['вытеснение (preemption)', 'preemption'], [
    'Вытеснение (preemption) — действие планировщика, когда под с высоким приоритетом никуда не помещается. Планировщик ищет узел, на котором удаление подов с меньшим приоритетом освободит достаточно места, удаляет эти поды с обычным сроком на завершение и записывает в под-вытеснитель поле `nominatedNodeName`. Бюджеты перебоев (PodDisruptionBudget) он старается соблюдать, но не обязан. Класс с `preemptionPolicy: Never` поднимает под в очереди, но вытеснять запрещает.',
    'Preemption is what the scheduler does when a high-priority pod fits nowhere. It looks for a node where removing lower-priority pods frees enough room, deletes those pods with their usual grace period and writes `nominatedNodeName` into the preempting pod. It tries to respect PodDisruptionBudgets but is not bound by them. A class with `preemptionPolicy: Never` moves a pod up the queue but forbids preemption.',
  ], ['Выполняет плагин DefaultPreemption планировщика.', 'The scheduler’s DefaultPreemption plugin does it.'], ['kubectl get events --field-selector reason=Preempted', 'kubectl get pods -o wide']),

  // ── maintenance ──
  e('deep.cordon', 'deep.drain', ['cordon', 'cordon'], [
    'Команда `kubectl cordon` закрывает узел для новых подов: записывает в узел поле `spec.unschedulable: true`, и Kubernetes добавляет узлу запрет `node.kubernetes.io/unschedulable:NoSchedule`. Работающие поды остаются на месте, новые на узел не попадают (кроме подов DaemonSet, у которых есть исключение для этого запрета). Команда `kubectl uncordon` снова открывает узел для подов.',
    'The `kubectl cordon` command cordons a node, closing it to new pods: it sets `spec.unschedulable: true` on the node, and Kubernetes adds the taint `node.kubernetes.io/unschedulable:NoSchedule`. Running pods stay; new ones do not land there (except DaemonSet pods, which tolerate it). `kubectl uncordon` puts the node back.',
  ], ['Пишет администратор через kubectl; запрет ставит контроллер жизненного цикла узлов.', 'An administrator writes it through kubectl; the node lifecycle controller sets the taint.'], ['kubectl get nodes', 'kubectl cordon worker-1']),
  e('deep.drain', 'deep.drain', ['drain', 'drain'], [
    'Команда `kubectl drain` готовит узел к обслуживанию: закрывает его для новых подов, как `cordon`, а затем по одному выселяет с него поды через API выселения, соблюдая бюджеты перебоев. Поды DaemonSet она пропускает только с флагом `--ignore-daemonsets`, поды без контроллера удаляет только с `--force` (их никто не пересоздаст), а поды с томом `emptyDir` — только с `--delete-emptydir-data`, потому что данные тома пропадут. Если выселение запрещено бюджетом, команда повторяет попытку каждые пять секунд.',
    'The `kubectl drain` command prepares a node for maintenance: it cordons it like `cordon`, then evicts its pods one by one through the eviction API, respecting disruption budgets. It skips DaemonSet pods only with `--ignore-daemonsets`, deletes pods without a controller only with `--force` (nobody will recreate them), and pods with an `emptyDir` volume only with `--delete-emptydir-data`, because the volume’s data is lost. When a budget forbids an eviction, it retries every five seconds.',
  ], ['Это логика самой программы kubectl, на сервере такого действия нет.', 'This is logic of the kubectl program itself; the server has no such action.'], ['kubectl drain worker-1 --ignore-daemonsets', 'kubectl uncordon worker-1']),
  e('deep.eviction-api', 'deep.drain', ['API выселения', 'the eviction API'], [
    'API выселения — вежливый способ удалить под: запрос `POST` к подресурсу `pods/<имя>/eviction`. Перед удалением API-сервер проверяет бюджеты перебоев, которые выбирают этот под. Если бюджет разрешает, под удаляется с обычным сроком на завершение, а иначе запрос получает ответ 429 «Cannot evict pod as it would violate the pod\'s disruption budget» и под остаётся. Обычный `kubectl delete pod` бюджеты не проверяет.',
    'The eviction API is the polite way to delete a pod: a `POST` to the subresource `pods/<name>/eviction`. Before deleting, the API server checks the disruption budgets that select this pod. If a budget allows it, the pod is deleted with its usual grace period; otherwise the request gets a 429 answer “Cannot evict pod as it would violate the pod\'s disruption budget” and the pod stays. A plain `kubectl delete pod` does not check budgets.',
  ], ['Обслуживает kube-apiserver; вызывают kubectl drain, автомасштабировщик кластера, системы обновления узлов.', 'kube-apiserver serves it; kubectl drain, the cluster autoscaler and node upgrade tools call it.'], ['kubectl drain worker-1 --ignore-daemonsets']),
  e('deep.pdb', 'deep.drain', ['бюджет перебоев (PodDisruptionBudget)', 'PodDisruptionBudget'], [
    'PodDisruptionBudget (PDB) — объект, который говорит, сколько подов из выбранных меткой можно одновременно потерять по плановым причинам. Его задают одним из двух полей: `minAvailable` (сколько подов должно оставаться готовыми) или `maxUnavailable` (сколько может отсутствовать). Контроллер бюджетов считает готовые поды и пишет в статус `disruptionsAllowed`, а API выселения сверяется с этим числом. На внезапные потери, например отказ узла или выселение kubelet при нехватке памяти, бюджет не действует.',
    'A PodDisruptionBudget (PDB) says how many of the pods it selects may be lost at once for planned reasons. It is set with one of two fields: `minAvailable` (how many pods must stay ready) or `maxUnavailable` (how many may be missing). The disruption controller counts ready pods and writes `disruptionsAllowed` into the status, and the eviction API checks that number. The budget does not cover involuntary losses such as a node failure or a kubelet eviction under memory pressure.',
  ], ['Создаёт владелец приложения рядом с его Deployment или StatefulSet; статус считает контроллер disruption в kube-controller-manager.', 'The application’s owner creates it beside the Deployment or StatefulSet; the disruption controller in kube-controller-manager computes the status.'], ['kubectl get pdb', 'kubectl describe pdb web']),

  // ── node pressure ──
  e('deep.node-pressure', 'deep.pressure', ['выселение при нехватке ресурсов узла', 'node-pressure eviction'], [
    'Выселение при нехватке ресурсов узла — действие kubelet, когда на узле кончается память, место на диске или номера процессов. Kubelet сравнивает сигналы (`memory.available`, `nodefs.available` и другие) с порогами, по умолчанию `memory.available<100Mi`. Когда порог пройден, узел получает условие вроде `MemoryPressure` и запрет, а kubelet завершает поды по одному. Первыми уходят поды, которые потребляют больше своих запросов, среди них — с меньшим приоритетом, затем — с большим превышением. Выселенный под остаётся в списке в фазе `Failed` с причиной `Evicted`, а его контроллер создаёт замену.',
    'Node-pressure eviction is what the kubelet does when a node runs out of memory, disk space or process IDs. The kubelet compares signals (`memory.available`, `nodefs.available` and others) with thresholds, by default `memory.available<100Mi`. Once a threshold is crossed, the node gets a condition such as `MemoryPressure` and a taint, and the kubelet ends pods one by one. Pods using more than their requests go first, among them those with lower priority, then those exceeding their requests by more. An evicted pod stays in the list in phase `Failed` with reason `Evicted`, and its controller creates a replacement.',
  ], [
    'Делает kubelet на узле; пороги задают его настройки `evictionHard` и `evictionSoft`. Бюджеты перебоев здесь не действуют.',
    'The kubelet on the node does it; its settings `evictionHard` and `evictionSoft` set the thresholds. Disruption budgets do not apply here.',
  ], ['kubectl describe node worker-1', 'kubectl get pods --field-selector=status.phase=Failed', 'kubectl describe pod <evicted-pod>']),
];

export const M04_CONCEPTS: Concept[] = ENTITIES.map((x) => ({ id: x.id, term: bi(x.term[0], x.term[1]), short: bi(x.what[0], x.what[1]), introducedIn: x.lesson, scan: false }));

export const entityOf = (id: string): Entity => {
  const x = ENTITIES.find((e) => e.id === id);
  if (!x) throw new Error(`m04: no entity ${id}`);
  return x;
};

/** The card text of an entity for a model or a diagram: what it is. */
export const what = (id: string): Bi => bi(entityOf(id).what[0], entityOf(id).what[1]);
