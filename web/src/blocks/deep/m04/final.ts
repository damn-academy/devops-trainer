// The last lesson of module 4: the module quiz (design/10 §4.1: 4–6 items,
// 5–10 minutes, at least two types, an application item) and the way to the
// module exam deep.exam.m04. The items mix the lessons of the module.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, srcs } from './sources';

// ── the module quiz ──

export const FINAL_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m04-pdb-bug',
    kind: 'bugfind',
    prompt: bi('Из-за этих манифестов `kubectl drain` любого узла с подом `web` повторяет попытки бесконечно. Щёлкните по строке с ошибкой.', 'Because of these manifests `kubectl drain` of any node with a `web` pod retries forever. Click the line with the mistake.'),
    lang: 'yaml',
    code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: web
---
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: web
spec:
  minAvailable: 3
  selector:
    matchLabels:
      app: web`,
    bug: [16],
    why: {
      6: bi('Три реплики — обычное число, оно само по себе выселениям не мешает.', 'Three replicas is an ordinary number; by itself it does not block evictions.'),
      16: bi('Бюджет требует, чтобы готовыми были все три пода, и разрешает ноль выселений. Нужен `maxUnavailable: 1` или `minAvailable: 2`.', 'The budget requires all three pods to be ready and allows zero evictions. It needs `maxUnavailable: 1` or `minAvailable: 2`.'),
      19: bi('Селектор бюджета совпадает с метками подов, так и должно быть.', 'The budget’s selector matches the pods’ labels, as it should.'),
    },
    concepts: ['deep.pdb'],
  },
  {
    id: 'deep.q.m04-drain-flag',
    kind: 'fill-command',
    prompt: bi('На узле работает агент из DaemonSet, и `kubectl drain worker-1` отказывается работать. Допишите флаг, который разрешает пропустить поды DaemonSet.', 'A DaemonSet agent runs on the node, and `kubectl drain worker-1` refuses to work. Add the flag that allows skipping DaemonSet pods.'),
    template: 'kubectl drain worker-1 ___',
    answers: ['--ignore-daemonsets', '--ignore-daemonsets=true'],
    misconceptions: [{ match: '--force', why: bi('`--force` разрешает удалить поды без контроллера, а поды DaemonSet по-прежнему остановят команду.', '`--force` allows deleting pods without a controller, and DaemonSet pods still stop the command.') }],
    concepts: ['deep.drain'],
  },
  {
    id: 'deep.q.m04-cycle',
    kind: 'order',
    prompt: bi('Расставьте по порядку, что происходит с новым подом, которому хватает места в кластере.', 'Put in order what happens to a new pod that has room in the cluster.'),
    steps: [
      { id: 'queue', text: bi('под ждёт в очереди планировщика, где важные поды стоят впереди', 'the pod waits in the scheduler’s queue, important pods first') },
      { id: 'filter', text: bi('узлы, которые не подходят по запросам, меткам и запретам, отбрасываются', 'nodes that do not fit by requests, labels and taints are dropped') },
      { id: 'score', text: bi('оставшиеся узлы получают баллы', 'the remaining nodes get points') },
      { id: 'bind', text: bi('в под записывается имя узла с наибольшей суммой', 'the name of the node with the highest total is written into the pod') },
      { id: 'kubelet', text: bi('kubelet этого узла запускает контейнеры', 'the kubelet of that node starts the containers') },
    ],
    concepts: ['deep.filter-score'],
  },
  mcq('deep.q.m04-job-restart', bi('Job с `backoffLimit: 2` и `restartPolicy: Never` раз за разом завершается с кодом 1. Сколько подов Job вы увидите, когда он сдастся?', 'A Job with `backoffLimit: 2` and `restartPolicy: Never` keeps failing with code 1. How many of its pods will you see once it gives up?'),
    options(
      [bi('Три, каждая попытка в своём поде.', 'Three, each attempt in its own pod.'), bi('С `Never` каждая попытка запускается в новом поде, и Job сдаётся, когда неудач стало больше `backoffLimit`.', 'With `Never` every attempt is a new pod, and the Job gives up once failures exceed `backoffLimit`.')],
      [bi('Один, с тремя перезапусками.', 'One, with three restarts.'), bi('Так было бы с `OnFailure`: контейнер перезапускается внутри того же пода.', 'That would be so with `OnFailure`: the container restarts inside the same pod.')],
      [bi('Два: первая попытка и одна повторная.', 'Two: the first attempt and one retry.'), bi('`backoffLimit` считает повторные попытки, а первая попытка идёт сверх них.', '`backoffLimit` counts retries, and the first attempt comes on top of them.')],
    ), ['deep.job']),
  mcq('deep.q.m04-pressure', bi('На узле кончается память. Какое правило защитит под от выселения kubelet лучше всего?', 'A node is running out of memory. Which rule best protects a pod from a kubelet eviction?'),
    options(
      [bi('Запросы памяти, равные настоящему потреблению пода.', 'Memory requests equal to the pod’s real usage.'), bi('Kubelet первыми выселяет поды, которые занимают больше своих запросов.', 'The kubelet first evicts pods that use more than their requests.')],
      [bi('Бюджет перебоев с `minAvailable`, равным числу реплик.', 'A disruption budget with `minAvailable` equal to the replica count.'), bi('Выселение при нехватке ресурсов узла на бюджеты не смотрит.', 'Node-pressure eviction ignores disruption budgets.')],
      [bi('Исключение для запрета `node.kubernetes.io/memory-pressure`.', 'A toleration for the taint `node.kubernetes.io/memory-pressure`.'), bi('Исключение только пускает новые поды на узел, а порядок выселения от него не зависит.', 'The toleration only lets new pods onto the node, and the eviction order does not depend on it.')],
    ), ['deep.node-pressure']),
];

export const final: Lesson = {
  id: 'deep.m04.final',
  block: 'deep',
  title: bi('Итоги модуля 4: проверка и экзамен', 'Module 4 wrap-up: quiz and exam'),
  summary: bi(
    'Квиз модуля проверяет, как связаны выкладка, планировщик и пути, которыми под уходит с узла, а экзамен — что вы умеете управлять нагрузками на кластере.',
    'The module quiz checks how rollouts, the scheduler and the ways a pod leaves a node fit together, and the exam checks that you can manage workloads on a cluster.',
  ),
  introduces: [],
  uses: ['deep.pdb', 'deep.drain', 'deep.filter-score', 'deep.job', 'deep.node-pressure'],
  tier: 'core',
  minutes: 10,
  sources: srcs([M.deployment, M.job, M.scheduler, M.drain, M.pressure]),
  sections: [
    {
      id: 'intro',
      kind: 'text',
      step: 'hook',
      body: bi(
        'Квиз модуля из пяти вопросов охватывает весь модуль и занимает около десяти минут. В двух вопросах нужно найти ошибку в манифесте или дописать команду, а остальные проверяют, понимаете ли вы, как выкладка, планировщик и выселение работают вместе.',
        'Five questions on the whole module, about ten minutes. Two of them ask you to find a mistake in a manifest or complete a command; the rest ask how the module’s mechanisms work together.',
      ),
    },
    { id: 'quiz', kind: 'quiz', step: 'exit', title: bi('Квиз модуля', 'Module quiz'), items: FINAL_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        '[Экзамен модуля](#/exam/deep.exam.m04) длится 45 минут и состоит из шести задач: пяти на свежих кластерах и одного вопроса. На кластерах нужно вернуть сломанную выкладку, запустить поды, которым мешают правила размещения, провести обслуживание узла при строгом бюджете, запустить уборку вне расписания и придержать разовый запуск до разрешения, а вопрос касается выселения. Поле, нужное для задачи о разовом запуске, в уроках не встречалось, и его придётся найти в документации: документация Kubernetes и `kubectl explain` во время экзамена открыты. Экзамен засчитан, если вы набрали 70 % баллов и решили обе обязательные задачи, то есть вернули рабочую версию и разместили поды на выделенном узле. Пересдать экзамен можно через сутки, и тогда вам достанется другой вариант задач.',
        '[The module exam](#/exam/deep.exam.m04) has six tasks on fresh clusters: recover a broken rollout, get pods running that placement rules hold back, carry out node maintenance under a strict budget, run a cleanup outside its schedule, hold a one-off run until it is allowed, and answer a question on eviction. For the next-to-last task you will find the field you need in the documentation; the lessons did not show it. The Kubernetes documentation and `kubectl explain` are open. The exam passes at 70% of the points if both required tasks are solved; a retake comes after a day, with another variant.',
      ),
    },
  ],
};
