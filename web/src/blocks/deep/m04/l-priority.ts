// Lesson 6 of module 4 «Приоритет и вытеснение». Order: the idea (an
// ambulance in a traffic jam, a hospital ward), the first step where
// payments push batch out, preemptionPolicy Never, the built-in classes.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, QuizItem, Task } from '../../../core/types';
import { mcq, options } from '../shared';
import { PRIORITY_LAB } from './setups';
import { live, obj, podsOf, practice, quiz, ready, term, text } from './shared';
import { M, srcs } from './sources';

const cls = (f: Facts, name: string) => obj(f, 'PriorityClass', name, '');
const readyOf = (f: Facts, app: string) => podsOf(f, app).filter((p) => live(p) && ready(p));
const waiting = (f: Facts, app: string) => podsOf(f, app).filter((p) => live(p) && !p.spec?.nodeName);

const CPU_SIM_ONLY = bi(
  'Задание рассчитано на два рабочих узла ровно по два ядра, которые пакетная нагрузка занимает целиком; у настоящего кластера ядер столько, сколько есть у его машин, и места может хватить без вытеснения, поэтому задание проверяется в симуляторе.',
  'The task assumes two workers with exactly two cores each, fully taken by the batch workload; a real cluster has as many cores as its machines have, and there may be room without preemption, so the task is checked in the simulator.',
);

export const PRIORITY_TASKS: Task[] = [
  {
    id: 'class',
    prompt: bi('Кластер занят пакетной нагрузкой `batch`. Создайте класс приоритета `critical` со значением 1000000 и разверните платёжный сервис из файла `payments.yaml`. Обе реплики `payments` должны заработать.', 'The cluster is full of the batch workload `batch`. Create the priority class `critical` with the value 1000000 and deploy the payment service from `payments.yaml`. Both `payments` replicas must run.'),
    check: {
      when: (f) => (cls(f, 'critical')?.value ?? 0) >= 1000000 && readyOf(f, 'payments').length === 2,
      fail: [{ if: (f) => !cls(f, 'critical') && !obj(f, 'Deployment', 'payments'), say: bi('Deployment `payments` ссылается на класс `critical`, которого ещё нет, и API-сервер не создаёт его поды. Сначала создайте класс: `kubectl create priorityclass critical --value=1000000`.', 'The Deployment `payments` refers to the class `critical`, which does not exist yet, and the API server does not create its pods. Create the class first: `kubectl create priorityclass critical --value=1000000`.') }],
    },
    chips: 'kubectl create priorityclass critical --value=1000000 && kubectl apply -f payments.yaml && kubectl get pods -o wide',
    hints: { H1: bi('После создания посмотрите события: `kubectl get events --field-selector reason=Preempted`.', 'After creating it, look at the events: `kubectl get events --field-selector reason=Preempted`.') },
    real: { simOnly: CPU_SIM_ONLY, onServer: { simOnly: CPU_SIM_ONLY } },
  },
  {
    id: 'never',
    prompt: bi('Отчётам тоже нужен приоритет выше пакетной нагрузки, но вытеснять её ради них нельзя. Создайте класс `background` со значением 500000 и `preemptionPolicy: Never` и разверните `reports.yaml`. Под отчётов должен ждать места, не трогая `batch`.', 'Reports also need a priority above the batch workload, but it must not be preempted for them. Create the class `background` with the value 500000 and `preemptionPolicy: Never`, and deploy `reports.yaml`. The reports pod must wait for room without touching `batch`.'),
    check: {
      when: (f) => cls(f, 'background')?.preemptionPolicy === 'Never' && waiting(f, 'reports').length === 1 && readyOf(f, 'batch').length === 4 && readyOf(f, 'payments').length === 2,
      fail: [{ if: (f) => !!cls(f, 'background') && cls(f, 'background')?.preemptionPolicy !== 'Never', say: bi('У класса `background` осталась политика по умолчанию, `PreemptLowerPriority`, и он вытесняет пакетные поды. Удалите класс и создайте его заново с флагом `--preemption-policy=Never`: поле `preemptionPolicy` после создания не меняется.', 'The class `background` kept the default policy, `PreemptLowerPriority`, and it preempts batch pods. Delete the class and create it again with `--preemption-policy=Never`: `preemptionPolicy` cannot be changed after creation.') }],
    },
    chips: 'kubectl create priorityclass background --value=500000 --preemption-policy=Never && kubectl apply -f reports.yaml && kubectl get pods',
    real: { simOnly: CPU_SIM_ONLY, onServer: { simOnly: CPU_SIM_ONLY } },
  },
];

export const PRIORITY_QUIZ: QuizItem[] = [
  mcq('deep.q.prio-pdb', bi('Под с высоким приоритетом не помещается никуда, а вытеснить нужные поды мешает бюджет перебоев (PodDisruptionBudget). Что сделает планировщик, если другого выхода нет?', 'A high-priority pod fits nowhere, and a PodDisruptionBudget stands in the way of preempting the pods needed. What does the scheduler do if there is no other way?'),
    options(
      [bi('Вытеснит поды, нарушив бюджет: при вытеснении он старается соблюдать бюджеты, но не обязан.', 'It preempts the pods and breaks the budget: during preemption it tries to respect budgets but is not bound by them.'), bi('Бюджет строго соблюдает только API выселения, которым пользуется `kubectl drain`.', 'Only the eviction API, which `kubectl drain` uses, strictly respects budgets.')],
      [bi('Оставит под в `Pending`, пока бюджет не разрешит.', 'It leaves the pod `Pending` until the budget allows.'), bi('Сначала планировщик ищет узел, где бюджет не нарушится, но если такого нет, вытесняет всё равно.', 'The scheduler first looks for a node where no budget breaks, but if there is none, it preempts anyway.')],
      [bi('Вытеснит поды с другого узла, где бюджета нет, даже если места там не хватит.', 'It preempts pods on another node with no budget, even if that does not free enough room.'), bi('Вытеснение имеет смысл только там, где после него под поместится.', 'Preemption makes sense only where the pod fits afterwards.')],
    ), ['deep.preemption']),
  mcq('deep.q.prio-never', bi('Чем класс приоритета с `preemptionPolicy: Never` отличается от класса с тем же значением и политикой по умолчанию?', 'How does a priority class with `preemptionPolicy: Never` differ from a class with the same value and the default policy?'),
    options(
      [bi('Поды выходят из очереди планировщика так же рано, но никого не вытесняют и ждут свободного места.', 'Pods leave the scheduler’s queue just as early, but preempt nobody and wait for free room.'), bi('Политика выключает только вытеснение, а место в очереди даёт значение класса.', 'The policy switches off preemption only, and the class value gives the place in the queue.')],
      [bi('Такие поды нельзя вытеснить подам с большим приоритетом.', 'Such pods cannot be preempted by higher-priority pods.'), bi('Политика говорит о том, может ли вытеснять сам под, а не о том, могут ли вытеснить его.', 'The policy says whether the pod itself may preempt, not whether it can be preempted.')],
      [bi('Значение приоритета у таких подов не учитывается вовсе.', 'Such pods’ priority value is ignored altogether.'), bi('Значение по-прежнему решает порядок в очереди планировщика.', 'The value still decides the order in the scheduler’s queue.')],
    ), ['deep.priority-class']),
];

export const priority: Lesson = {
  id: 'deep.priority',
  block: 'deep',
  title: bi('Приоритет и вытеснение', 'Priority and preemption'),
  summary: bi(
    'Класс приоритета даёт подам число, по которому планировщик решает, чей под важнее. Важный под раньше выходит из очереди, а если ему нет места, планировщик освобождает место, удаляя поды с меньшим приоритетом.',
    'A priority class gives pods a number by which the scheduler decides whose pod matters more. An important pod leaves the queue first, and if there is no room for it, the scheduler makes room by deleting pods with lower priority.',
  ),
  introduces: [],
  uses: ['deep.pod', 'deep.filter-score', 'deep.grace-period', 'deep.deployment', 'deep.events'],
  tier: 'core',
  minutes: 35,
  sources: srcs([M.priority]),
  sections: [
    text('hook',
      'Кластер на ночь отдан пакетным расчётам, и они заняли все ядра. В это время падает узел, на котором работал платёжный сервис, и его поды нужно где-то запустить заново, а места нет. По правилам прошлых уроков платёжные поды будут ждать в `Pending`, пока расчёт не закончится утром.',
      'The cluster is given over to batch computation for the night, and it has taken every core. Meanwhile the node where the payment service ran goes down, and its pods must be started again somewhere, but there is no room. By the rules of the previous lessons the payment pods wait `Pending` until the computation ends in the morning.',
      'hook'),
    text('idea',
      'На дороге в пробке все машины равны, пока не появляется скорая помощь: ей уступают дорогу, и некоторым приходится съехать на обочину. В кластере то же делает приоритет. [[deep.priority-class|Класс приоритета (PriorityClass)]] даёт имя числу, под ссылается на класс полем `priorityClassName`, и чем больше число, тем важнее под. Важный под раньше других выходит из очереди планировщика, а если ему нигде нет места, планировщик выбирает узел, где хватит места после удаления подов с меньшим приоритетом, удаляет их и ставит туда важный под. Это называется [[deep.preemption|вытеснением (preemption)]]. Вытесненные поды не исчезают навсегда: их контроллеры создают замену, и она ждёт своего места в очереди, как машины, вернувшиеся с обочины.',
      'In a traffic jam all cars are equal until an ambulance appears: everyone gives way, and some have to pull onto the shoulder. In a cluster priority does the same. A [[deep.priority-class|PriorityClass]] gives a name to a number, a pod refers to a class with `priorityClassName`, and the larger the number, the more important the pod. An important pod leaves the scheduler’s queue before the others, and if there is no room for it anywhere, the scheduler picks a node where there will be room once lower-priority pods are gone, deletes them and puts the important pod there. This is called [[deep.preemption|preemption]]. The preempted pods do not vanish for good: their controllers create replacements, which wait for their turn in the queue, like cars coming back from the shoulder.'),
    term('try-priority', PRIORITY_LAB, PRIORITY_TASKS, bi(
      'Два рабочих узла по два ядра. Deployment `batch` из шести реплик по 600 миллиядер занял их почти целиком: на каждом узле по три пода. Файлы `payments.yaml` и `reports.yaml` описывают ещё две нагрузки с такими же запросами, и у каждой свой класс приоритета, которого пока нет.',
      'Two workers with two cores each. The Deployment `batch`, six replicas of 600 millicores, has taken them almost entirely: three pods on each node. The files `payments.yaml` and `reports.yaml` describe two more workloads with the same requests, each with its own priority class, which does not exist yet.',
    )),
    text('how',
      'Когда под `payments` не прошёл фильтрацию ни на одном узле, планировщик перешёл к вытеснению. Для каждого узла он прикинул, каких подов с меньшим приоритетом достаточно убрать, чтобы под поместился, выбрал узел с наименьшим ущербом, записал имя узла в поле `nominatedNodeName` пода-вытеснителя и удалил выбранные поды с их обычным сроком на завершение. Пока поды завершаются, место придержано для вытеснителя, хотя под с ещё большим приоритетом может его занять, а в событиях появляется `Preempted`. Бюджеты перебоев, о которых пойдёт речь в следующем уроке, планировщик при выборе старается соблюдать, но если иначе места не найти, нарушает их.\n\nКласс с `preemptionPolicy: Never` даёт подам место повыше в очереди, но вытеснять запрещает: под отчётов ждёт, пока место освободится само. Поле `globalDefault: true` назначает класс всем подам без `priorityClassName`, а без такого класса их приоритет равен нулю. Два встроенных класса, `system-cluster-critical` и `system-node-critical`, со значениями около двух миллиардов зарезервированы для компонентов кластера вроде CoreDNS и сетевого модуля, чтобы пользовательская нагрузка не могла их вытеснить.',
      'When the `payments` pod failed filtering on every node, the scheduler turned to preemption. For every node it worked out which lower-priority pods are enough to remove for the pod to fit, chose the node with the least damage, wrote the node’s name into the preemptor’s `nominatedNodeName` and deleted the chosen pods with their usual grace period. While the pods are ending, the room is set aside for the preemptor, although a pod with an even higher priority can still take it, and `Preempted` appears in the events. The scheduler tries to respect disruption budgets, which the next lesson covers, but breaks them if there is no other way to find room.\n\nA class with `preemptionPolicy: Never` gives pods a higher place in the queue but forbids preemption: the reports pod waits until room frees up by itself. `globalDefault: true` assigns a class to every pod without `priorityClassName`, and without such a class their priority is zero. Two built-in classes, `system-cluster-critical` and `system-node-critical`, with values of about two billion, are reserved for cluster components like CoreDNS and the network plugin, so that user workloads cannot preempt them.'),
    quiz('q-priority', 'deep.q.prio-pdb', 'deep.q.prio-never'),
    practice(),
  ],
};
