// Lesson 8 of module 4 «Когда узлу не хватает памяти». Order: the idea (a
// lifeboat: who leaves first is decided in advance), the first step where a
// hog gets evicted, the ranking and its link to QoS from module 1, the
// model deep.pressure, the limit that keeps a hog inside its own cgroup.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem, Task } from '../../../core/types';
import { bytes, type Obj } from '../../../engine/kube-lite/util';
import { mcq, options } from '../shared';
import { PRESSURE_LAB } from './setups';
import { cond, live, model, nodeObj, obj, objs, podsOf, practice, quiz, ready, term, text } from './shared';
import { M, srcs } from './sources';

const evicted = (f: Facts) => objs(f, 'Pod').filter((p) => p.status?.phase === 'Failed' && p.status?.reason === 'Evicted');
const pressured = (f: Facts) => cond(nodeObj(f, 'worker-1'), 'MemoryPressure')?.status === 'True';
const hogLimit = (f: Facts) => obj(f, 'Deployment', 'hog')?.spec?.template?.spec?.containers?.[0]?.resources?.limits?.memory;
const oomed = (p: Obj) => (p.status?.containerStatuses ?? []).some((c: Obj) => c.lastState?.terminated?.reason === 'OOMKilled' || c.state?.terminated?.reason === 'OOMKilled');

const simOnly = (ts: Task[]): Task[] => ts.map((t) => ({ ...t, real: { simOnly: PRESSURE_WHY, onServer: { simOnly: PRESSURE_WHY } } }));
const PRESSURE_WHY = bi(
  'Задание заполняет память узла до порога выселения. На настоящем кластере это заняло бы много времени и задело бы всё, что работает на узле, поэтому задание проверяется в симуляторе.',
  'The task fills a node’s memory up to the eviction threshold on purpose; on a real cluster that would take long and hit everything running on the node, so the task is checked in the simulator.',
);

export const PRESSURE_TASKS: Task[] = simOnly([
  {
    id: 'evict',
    prompt: bi('На узле worker-1 работают две реплики `web`. Разверните `hog.yaml`: под `hog` просит 64 МиБ, а занимает почти всю память узла. Следите за подами и за условиями узла, пока kubelet кого-нибудь не выселит.', 'Two `web` replicas run on worker-1. Deploy `hog.yaml`: the `hog` pod requests 64 MiB but takes almost all of the node’s memory. Watch the pods and the node’s conditions until the kubelet evicts someone.'),
    check: { when: (f) => evicted(f).some((p) => p.metadata.name.startsWith('hog-')) && podsOf(f, 'web').filter((p) => live(p) && ready(p)).length === 2 },
    chips: 'kubectl apply -f hog.yaml && kubectl get pods -w',
    hints: { H1: bi('Условия узла видны в `kubectl describe node worker-1`, в разделе Conditions: ищите `MemoryPressure`.', 'The node’s conditions are in `kubectl describe node worker-1`, in the Conditions section: look for `MemoryPressure`.') },
  },
  {
    id: 'read',
    prompt: bi('Найдите выселенный под и прочитайте в `kubectl describe pod`, почему kubelet выбрал для выселения этот под. В списке подов у него будет статус `ContainerStatusUnknown` или `Error`, а причину `Evicted` покажет `describe`.', 'Find the evicted pod and read in `kubectl describe pod` why the kubelet chose it. The pod list shows it as `ContainerStatusUnknown` or `Error`, and `describe` shows the reason `Evicted`.'),
    check: { stdout: /low on resource: memory/ },
    chips: 'kubectl get pods --field-selector=status.phase=Failed && kubectl describe pods -l app=hog',
  },
  {
    id: 'limit',
    prompt: bi('Ограничьте `hog` его собственной памятью: задайте в шаблоне Deployment ограничение `limits.memory: 256Mi`. Теперь при превышении его завершит ядро внутри его контрольной группы, а узел не почувствует нехватки.', 'Confine `hog` to its own memory: set the limit `limits.memory: 256Mi` in the Deployment’s template. Now when it goes over, the kernel ends it inside its own cgroup, and the node feels no shortage.'),
    check: {
      when: (f) => bytes(hogLimit(f) ?? '0') > 0 && bytes(hogLimit(f)) <= 1024 ** 3 && !pressured(f) && podsOf(f, 'hog').some((p) => live(p) && oomed(p)),
      fail: [{ if: (f) => !hogLimit(f), say: bi('В шаблоне `hog` всё ещё нет `limits.memory`. Без ограничения контейнер может занять всю память узла.', 'The `hog` template still has no `limits.memory`. Without a limit the container can take all the node’s memory.') }],
    },
    chips: `kubectl patch deployment hog --type=json -p '[{"op":"add","path":"/spec/template/spec/containers/0/resources/limits","value":{"memory":"256Mi"}}]' && kubectl get pods -w`,
  },
  {
    id: 'cleanup',
    prompt: bi('Выселенные поды остались в списке в фазе `Failed`. Удалите их одной командой по фазе пода.', 'The evicted pods stayed in the list in phase `Failed`. Delete them with one command by the pod’s phase.'),
    check: { when: (f) => objs(f, 'Pod').every((p) => p.status?.phase !== 'Failed') },
    chips: 'kubectl delete pods --field-selector=status.phase=Failed',
  },
]);

export const PRESSURE_QUIZ: QuizItem[] = [
  mcq('deep.q.pressure-first', bi('На узле не хватает памяти. Под `db` класса Guaranteed занимает 1 ГиБ, под `web` просит 256 МиБ и занимает 200 МиБ, под `cache` просит 128 МиБ и занимает 900 МиБ, под `report` без запросов занимает 300 МиБ. Приоритеты у всех равны. Кого kubelet выселит первым?', 'A node is short of memory. The Guaranteed pod `db` uses 1 GiB, `web` requests 256 MiB and uses 200 MiB, `cache` requests 128 MiB and uses 900 MiB, `report` has no requests and uses 300 MiB. All priorities are equal. Which pod does the kubelet evict first?'),
    options(
      [bi('`cache`.', '`cache`.'), bi('Сначала идут поды сверх запросов, это `cache` и `report`; при равном приоритете первым уходит тот, кто превысил запрос больше: `cache` на 772 МиБ, `report` на 300.', 'Pods above their requests go first, `cache` and `report`; with equal priority the one exceeding its request more goes first: `cache` by 772 MiB, `report` by 300.')],
      [bi('`report`.', '`report`.'), bi('Класс BestEffort не уходит первым автоматически: порядок решает превышение запроса, а у `cache` оно больше.', 'The BestEffort class does not automatically go first: the excess over the request decides, and `cache` exceeds by more.')],
      [bi('`db`.', '`db`.'), bi('`db` занимает больше всех, но не превышает свой запрос, поэтому он среди последних.', '`db` uses the most but does not exceed its request, so it is among the last.')],
    ), ['deep.node-pressure', 'deep.qos']),
  mcq('deep.q.pressure-limit', bi('Под без ограничения памяти разрастается, и узел подходит к порогу выселения. Что изменится, если задать поду `limits.memory`?', 'A pod without a memory limit grows, and the node nears the eviction threshold. What changes if the pod gets `limits.memory`?'),
    options(
      [bi('Ядро завершит его со статусом OOMKilled, и узел до порога не дойдёт.', 'The kernel ends it with status OOMKilled, and the node never reaches the threshold.'), bi('Ограничение из первого модуля держит разрастание внутри одного пода.', 'The limit from module 1 keeps the growth inside one pod.')],
      [bi('Kubelet выселит его раньше остальных подов, потому что у него есть ограничение.', 'The kubelet evicts it before the other pods because it has a limit.'), bi('До выселения дело не дойдёт: ядро завершит контейнер, как только он упрётся в ограничение.', 'It never comes to eviction: the kernel ends the container as soon as it hits the limit.')],
      [bi('Ничего не изменится, потому что ограничения действуют только на процессор.', 'Nothing changes, because limits apply to the CPU only.'), bi('Ограничение памяти действует через memory.max контрольной группы, вы видели его в первом модуле.', 'The memory limit acts through the cgroup’s memory.max, which you saw in module 1.')],
    ), ['deep.node-pressure']),
];

export const pressure: Lesson = {
  id: 'deep.pressure',
  block: 'deep',
  title: bi('Когда узлу не хватает памяти', 'When a node runs out of memory'),
  summary: bi(
    'Когда свободная память узла опускается ниже порога, kubelet выселяет поды по одному, начиная с тех, кто занял больше своих запросов. Выселенный под остаётся в списке с причиной Evicted, а контроллер создаёт замену. Ограничение памяти держит разрастание пода внутри его контрольной группы, и до выселения дело не доходит.',
    'When a node’s free memory falls below a threshold, the kubelet evicts pods one by one, starting with those that took more than their requests. An evicted pod stays in the list with the reason Evicted, and the controller creates a replacement. A memory limit keeps a pod’s growth inside its cgroup, and it never comes to eviction.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.kubelet', 'deep.qos', 'deep.cgroup', 'deep.priority-class', 'deep.taint', 'deep.pdb'],
  tier: 'core',
  minutes: 40,
  sources: srcs([M.pressure]),
  sections: [
    text('hook',
      'В первом модуле контейнер, который упёрся в своё ограничение памяти, завершало ядро, и под получал статус OOMKilled. Но если у пода ограничения нет, он может занять всю память узла. Тогда страдают все поды на узле, а ядро, у которого кончилась память, запускает OOM killer, и тот завершает процесс с наибольшей оценкой `oom_score`. Поправку к этой оценке, `oom_score_adj`, kubelet ставит по классу QoS, а себя защищает почти полностью, и всё же жертвой может стать не тот контейнер, который занял память. Чтобы до этого не доходило, kubelet следит за памятью узла сам и заранее выбирает, кого убрать.',
      'In module 1 a container that hit its memory limit was killed by the kernel, and the pod got status OOMKilled. But a pod without a limit can take all of the node’s memory. Then every pod on the node suffers, and the kernel, out of memory, runs the OOM killer, which kills the process with the highest `oom_score`. The kubelet sets the correction to that score, `oom_score_adj`, by QoS class and protects itself almost entirely, yet the victim can still be a container other than the one that ate the memory. To keep that from happening, the kubelet watches the node’s memory itself and picks in advance which pod to remove.',
      'hook'),
    text('idea',
      'На спасательной шлюпке, которая начинает черпать воду, решение, кто пересядет в другую шлюпку, принимают заранее и по правилам, а не в панике. Первыми пересаживают тех, кто взял с собой больше багажа, чем заявлял при посадке, а среди них — тех, кто менее важен для экипажа. Kubelet поступает так же. Когда свободная память узла опускается ниже порога, по умолчанию ниже 100 МиБ, узел получает условие `MemoryPressure`, и kubelet начинает [[deep.node-pressure|выселять поды по одному]]. Первыми уходят поды, которые занимают больше своих запросов, среди них — с меньшим приоритетом, а при равном приоритете — те, кто превысил запрос сильнее.\n\nКласс QoS из первого модуля kubelet при выборе не смотрит, но порядок обычно с ним совпадает. Под класса Guaranteed не может занять больше запроса, превышения у него нет, и он уходит последним. Под BestEffort без запросов превышает их любым потреблением и потому оказывается среди первых. Место пода Burstable в этой очереди зависит от того, насколько он вышел за свой запрос.',
      'On a lifeboat that starts taking on water, the decision about who moves to another boat is made in advance and by rules, not in a panic. Those who brought more luggage than they declared when boarding move first, and among them those less important to the crew. The kubelet does the same. When the node’s free memory falls below a threshold, by default 100 MiB, the node gets the `MemoryPressure` condition and the kubelet starts [[deep.node-pressure|evicting pods one by one]]. Pods using more than their requests go first, among them those with lower priority, and with equal priority those exceeding their request by more.\n\nThe kubelet does not look at the QoS class from module 1 when it picks, but the order usually matches it. A Guaranteed pod cannot use more than its request, so it has no excess and goes last. A BestEffort pod with no requests exceeds them with any usage and so ends up among the first. A Burstable pod depends on how far it went over its request.'),
    term('try-pressure', PRESSURE_LAB, PRESSURE_TASKS, bi(
      'В кластере два рабочих узла, и у каждого примерно четыре гибибайта памяти. На worker-1 работают две реплики `web` без запросов. Образ `trainer/hog:1.0` занимает столько мебибайт, сколько записано в переменной `MEM_MB`, а в файле `hog.yaml` там 3900, почти вся память узла.',
      'Two workers with about four gibibytes of memory each. Two `web` replicas without requests run on worker-1. The image `trainer/hog:1.0` takes as many mebibytes as the `MEM_MB` variable says, and `hog.yaml` sets 3900, almost all of the node’s memory.',
    )),
    text('after',
      'Выселенный под не удаляется, а остаётся в списке. Команда `kubectl get pods` показывает у него статус завершённого контейнера, обычно `ContainerStatusUnknown`, а `kubectl describe pod` — фазу `Failed`, причину `Evicted` и сообщение вида `The node was low on resource: memory. Threshold quantity: 100Mi, available: …Ki. Container hog was using …Ki, request is 64Mi, has larger consumption of memory.` Его контроллер создаёт замену, но на время нехватки узел получает запрет `node.kubernetes.io/memory-pressure:NoSchedule`, и замена встаёт на другой узел или ждёт. Выселенные поды копятся в списке, пока их не удалит человек или сборщик мусора при большом числе завершённых подов.\n\nТакое выселение не обращается к API выселения и не смотрит на бюджеты перебоев: kubelet спасает узел, и ждать ему некогда. Порог `memory.available<100Mi` жёсткий, и под завершается без обычного срока на завершение. Kubelet можно настроить и на мягкие пороги `evictionSoft` с выдержкой, а кроме памяти он следит за местом на диске (`nodefs.available`, `imagefs.available`) и числом процессов (`pid.available`). Сигналы памяти и числа процессов дают условия `MemoryPressure` и `PIDPressure`, оба дисковых сигнала, `nodefs` и `imagefs`, — общее условие `DiskPressure`, и к каждому условию узел получает свой запрет.',
      'An evicted pod is not deleted; it stays in the list. `kubectl get pods` shows the status of its ended container, usually `ContainerStatusUnknown`, and `kubectl describe pod` shows phase `Failed`, reason `Evicted` and a message like `The node was low on resource: memory. Threshold quantity: 100Mi, available: …Ki. Container hog was using …Ki, request is 64Mi, has larger consumption of memory.` Its controller creates a replacement, but while the shortage lasts the node carries the taint `node.kubernetes.io/memory-pressure:NoSchedule`, and the replacement lands on another node or waits. Evicted pods pile up in the list until a person deletes them or the garbage collector does when there are many finished pods.\n\nSuch an eviction does not go through the eviction API and ignores disruption budgets: the kubelet is saving the node and has no time to wait. The `memory.available<100Mi` threshold is hard, and the pod ends without its usual grace period. The kubelet can also be set up with soft thresholds `evictionSoft` with a grace period, and besides memory it watches disk space (`nodefs.available`, `imagefs.available`) and the number of processes (`pid.available`). The memory and process signals give the conditions `MemoryPressure` and `PIDPressure`, both disk signals, `nodefs` and `imagefs`, give one shared condition `DiskPressure`, and every condition comes with its own taint on the node.'),
    ...model('look', 'deep.pressure', bi(
      'В модели узел нарисован банкой с памятью, а поды — слоями внутри неё. У каждого слоя пунктиром отмечен запрос и заливкой — настоящее потребление, а у верхнего края банки проведена линия порога выселения. Под рисунком таблица, по которой kubelet выбирает, кого выселить: превышает ли под свой запрос, какой у него приоритет и насколько он вышел за запрос. Класса QoS в таблице нет, потому что kubelet по нему не выбирает.',
      'In the model the node is a jar of memory, and the pods are layers inside it. Every layer shows its request as a dashed mark and its real usage as fill, and near the top of the jar runs the eviction threshold line. Under the drawing is the table the kubelet uses to pick which pod to evict: whether the pod exceeds its request, its priority and how far it went over the request. The QoS class is not in the table, because the kubelet does not pick by it.',
    ), bi(
      'Пройдите шаги кнопкой «Шаг вперёд» и найдите момент, когда у узла появляется условие MemoryPressure. Потом поменяйте запросы `cache` и приоритет `report` и посмотрите, как меняется порядок в таблице. Включите ограничение памяти у `hog`: узел больше не доходит до порога. В блоке «Сломать» выключите порог выселения и посмотрите, кого тогда завершит ядро.',
      'Go through the steps with “Step forward” and find the moment the node gets the MemoryPressure condition. Then change the requests of `cache` and the priority of `report` and see how the order in the table changes. Switch on the memory limit for `hog`: the node no longer reaches the threshold. In “Break it” switch off the eviction threshold and see which process the kernel kills then.',
    )),
    quiz('q-pressure', 'deep.q.pressure-first', 'deep.q.pressure-limit'),
    text('wrap',
      'Модуль начинался с вопроса, как Kubernetes заменяет поды при выкладке, а закончился тем, как он убирает их с узла. Между этими точками четыре контроллера для разных видов работы, планировщик с его фильтрацией и оценкой по запросам и три пути, которыми под уходит с узла: плановое выселение через API с бюджетом перебоев, вытеснение планировщиком ради более важного пода и выселение kubelet ради самого узла. Во всех трёх случаях решение опирается на то, что записано в манифесте: запросы, ограничения, метки, приоритет и бюджет.',
      'The module began with how Kubernetes replaces pods during a rollout and ended with how it removes them from a node. In between are four controllers for different kinds of work, the scheduler with its filtering and scoring by requests, and three ways a pod leaves a node: a planned eviction through the API with a disruption budget, preemption by the scheduler for a more important pod, and eviction by the kubelet for the sake of the node itself. In all three the decision rests on what the manifest says: requests, limits, labels, priority and the budget.',
      'review'),
    practice(),
  ],
};

