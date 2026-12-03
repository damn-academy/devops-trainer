// The module quiz (deep.m04.quiz, design/10 §4.1: 4–6 items of at least two
// types with application tasks) and the module exam (deep.exam.m04: tasks on
// fresh clusters, critical tasks plus a threshold, the Kubernetes
// documentation open, a retake after 24 hours with another variant).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, Lesson, QuizItem, Task } from '../../../core/types';
import type { Obj } from '../../../engine/kube-lite/util';
import { mcq, options } from '../shared';
import { pdb, spreadWeb3, webDeploy, AGENT_DS } from './setups';
import { cluster, cond, imageOf, live, nodeName, nodeObj, obj, podsOf, practiceLesson, ready } from './shared';
import { M, srcs } from './sources';
import { rollout } from './l-rollout';
import { batch } from './l-batch';
import { scheduling } from './l-scheduling';
import { drain } from './l-drain';
import { pressure } from './l-pressure';

// ── the module quiz ──

export const M04_MODULE_QUIZ: QuizItem[] = [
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
      { id: 'queue', text: bi('под ждёт в очереди планировщика, важные поды раньше', 'the pod waits in the scheduler’s queue, important pods first') },
      { id: 'filter', text: bi('узлы, которые не подходят по запросам, меткам и запретам, отбрасываются', 'nodes that do not fit by requests, labels and taints are dropped') },
      { id: 'score', text: bi('оставшиеся узлы получают баллы', 'the remaining nodes get points') },
      { id: 'bind', text: bi('в под записывается имя узла с наибольшей суммой', 'the name of the node with the highest total is written into the pod') },
      { id: 'kubelet', text: bi('kubelet этого узла запускает контейнеры', 'the kubelet of that node starts the containers') },
    ],
    concepts: ['deep.filter-score'],
  },
  mcq('deep.q.m04-job-restart', bi('Job с `backoffLimit: 2` и `restartPolicy: Never` раз за разом падает с кодом 1. Сколько подов Job вы увидите, когда он сдастся?', 'A Job with `backoffLimit: 2` and `restartPolicy: Never` keeps failing with code 1. How many of its pods will you see once it gives up?'),
    options(
      [bi('Три, каждая попытка в своём поде.', 'Three, each attempt in its own pod.'), bi('С `Never` каждая попытка — новый под, и Job сдаётся, когда неудач стало больше `backoffLimit`.', 'With `Never` every attempt is a new pod, and the Job gives up once failures exceed `backoffLimit`.')],
      [bi('Один, с тремя перезапусками.', 'One, with three restarts.'), bi('Так было бы с `OnFailure`: контейнер перезапускается внутри того же пода.', 'That would be so with `OnFailure`: the container restarts inside the same pod.')],
      [bi('Два: первая попытка и одна повторная.', 'Two: the first attempt and one retry.'), bi('`backoffLimit` считает повторные попытки, а первая попытка идёт сверх них.', '`backoffLimit` counts retries, and the first attempt comes on top of them.')],
    ), ['deep.job']),
  mcq('deep.q.m04-pressure', bi('На узле кончается память. Какое правило защитит под от выселения kubelet лучше всего?', 'A node is running out of memory. Which rule best protects a pod from a kubelet eviction?'),
    options(
      [bi('Запросы памяти, равные настоящему потреблению пода.', 'Memory requests equal to the pod’s real usage.'), bi('Kubelet первыми выселяет поды, которые занимают больше своих запросов.', 'The kubelet first evicts pods that use more than their requests.')],
      [bi('Бюджет перебоев с `minAvailable`, равным числу реплик.', 'A disruption budget with `minAvailable` equal to the replica count.'), bi('Выселение при нехватке ресурсов узла на бюджеты не смотрит.', 'Node-pressure eviction ignores disruption budgets.')],
      [bi('Допуск к метке-запрету `node.kubernetes.io/memory-pressure`.', 'A toleration for the taint `node.kubernetes.io/memory-pressure`.'), bi('Допуск только пускает новые поды на узел, а порядок выселения от него не зависит.', 'The toleration only lets new pods onto the node, and the eviction order does not depend on it.')],
    ), ['deep.node-pressure']),
];

export const m04Quiz: Lesson = practiceLesson({
  id: 'deep.m04.quiz',
  title: bi('Квиз модуля 4', 'Module 4 quiz'),
  theory: [rollout, batch, scheduling, drain, pressure],
  minutes: 10,
  sources: srcs([M.deployment, M.job, M.scheduler, M.drain, M.pressure]),
  intro: bi('Пять вопросов по всему модулю, около десяти минут. В двух нужно найти ошибку в манифесте или дописать команду.', 'Five questions on the whole module, about ten minutes. Two of them ask you to find a mistake in a manifest or complete a command.'),
  sections: [
    { id: 'quiz', kind: 'quiz', step: 'exit', items: M04_MODULE_QUIZ.map((q) => q.id) },
    {
      id: 'exam',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      title: bi('Экзамен модуля', 'The module exam'),
      body: bi(
        '[Экзамен модуля](#/exam/deep.exam.m04) состоит из пяти задач на свежих кластерах: вернуть сломанную выкладку, запустить поды, которым мешают правила размещения, провести обслуживание узла при строгом бюджете, запустить уборку вне расписания и ответить на вопрос о выселении. Документация Kubernetes и `kubectl explain` открыты. Экзамен засчитан при 70 % баллов, если решены обе обязательные задачи; пересдача — через сутки, с другим вариантом.',
        '[The module exam](#/exam/deep.exam.m04) has five tasks on fresh clusters: recover a broken rollout, get pods running that placement rules hold back, carry out node maintenance under a strict budget, run a cleanup outside its schedule and answer a question on eviction. The Kubernetes documentation and `kubectl explain` are open. The exam passes at 70% of the points if both required tasks are solved; a retake comes after a day, with another variant.',
      ),
    },
  ],
});

// ── the module exam ──

const deployOf = (f: Facts, name: string) => obj(f, 'Deployment', name);
const readyCount = (f: Facts, app: string) => podsOf(f, app).filter((p) => live(p) && ready(p)).length;

/** A Deployment whose rollout of trainer/web:2.0 is stuck; the task is to get the working version back. */
function stuckRollout(name: string): { setup: ReturnType<typeof cluster>; task: Task } {
  const m = webDeploy({ replicas: 4, image: 'trainer/web:1.1', extra: '  minReadySeconds: 10\n  progressDeadlineSeconds: 60\n' }).replace(/: web\b/g, `: ${name}`);
  return {
    setup: cluster({ manifests: [m], kubectl: [`kubectl set image deployment/${name} ${name}=trainer/web:2.0`], settle: 120_000 }),
    task: {
      id: 'rollout',
      prompt: bi(`После выкладки новой версии часть подов Deployment \`${name}\` перестала отвечать. Верните сервису работающую версию, чтобы все четыре реплики были доступны и подов неработающей версии не осталось.`, `After a new version was rolled out, some pods of the Deployment \`${name}\` stopped answering. Bring the working version back so that all four replicas are available and no pods of the broken version remain.`),
      check: { when: (f) => imageOf(deployOf(f, name)) === 'trainer/web:1.1' && readyCount(f, name) === 4 && !podsOf(f, name).some((p) => live(p) && imageOf(p) === 'trainer/web:2.0') },
    },
  };
}

const mlDeploy = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ml
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ml
  template:
    metadata:
      labels:
        app: ml
    spec:
      nodeSelector:
        accel: "true"
      containers:
      - name: ml
        image: trainer/web:1.0
`;

const placement: ExamTask = {
  id: 'placement',
  weight: 2,
  critical: true,
  kind: 'task',
  setup: cluster({ controlPlaneTaint: true, workers: 2, manifests: [mlDeploy], kubectl: ['kubectl label node worker-2 accel=true', 'kubectl taint node worker-2 accel=true:NoSchedule'], settle: 60_000 }),
  task: {
    id: 'placement',
    prompt: bi('Поды Deployment `ml` не запускаются. Узел worker-2 отдан под эту нагрузку и закрыт для остальных, и так должно остаться. Добейтесь, чтобы обе реплики `ml` работали на worker-2.', 'The pods of the Deployment `ml` do not start. Worker-2 is given over to this workload and closed to others, and it must stay so. Get both `ml` replicas running on worker-2.'),
    check: { when: (f) => readyCount(f, 'ml') === 2 && podsOf(f, 'ml').every((p) => !live(p) || p.spec?.nodeName === nodeName(f, 'worker-2')) && (nodeObj(f, 'worker-2')?.spec?.taints ?? []).some((t: Obj) => t.key === 'accel') },
  },
};

const maintenance: ExamTask = {
  id: 'maintenance',
  weight: 2,
  kind: 'task',
  setup: cluster({ controlPlaneTaint: true, workers: 3, nodes: ['cp-1', 'worker-1', 'worker-2', 'worker-3'], manifests: [spreadWeb3, AGENT_DS, pdb('minAvailable', 3)], settle: 60_000 }),
  task: {
    id: 'maintenance',
    prompt: bi('Подготовьте узел worker-1 к перезагрузке: на нём не должно остаться подов, кроме агента DaemonSet, у сервиса `web` всё время должны быть готовые поды, а бюджет перебоев сервиса должен остаться и разрешать выселить один под.', 'Prepare worker-1 for a reboot: no pods but the DaemonSet agent may stay on it, the service `web` must have ready pods all the time, and the service’s disruption budget must stay and allow evicting one pod.'),
    check: {
      when: (f) => {
        const b = obj(f, 'PodDisruptionBudget', 'web');
        const allows = !!b && ((b.spec?.maxUnavailable ?? 0) >= 1 || (b.spec?.minAvailable !== undefined && b.spec.minAvailable < 3));
        return nodeObj(f, 'worker-1')?.spec?.unschedulable === true && !podsOf(f, 'web').some((p) => live(p) && p.spec?.nodeName === nodeName(f, 'worker-1')) && readyCount(f, 'web') === 3 && allows;
      },
    },
  },
};

const nightly = `apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly
spec:
  schedule: "15 1 * * *"
  jobTemplate:
    spec:
      completions: 2
      template:
        spec:
          restartPolicy: Never
          containers:
          - name: nightly
            image: trainer/job:1.0
`;

const cron: ExamTask = {
  id: 'cron',
  weight: 1,
  kind: 'task',
  setup: cluster({ manifests: [nightly] }),
  task: {
    id: 'cron',
    prompt: bi('Ночная уборка `nightly` должна пройти сейчас, не дожидаясь расписания, а следующей ночью не запускаться. Расписание менять нельзя. Разовый запуск назовите `nightly-now`.', 'The nightly cleanup `nightly` must run now, without waiting for its schedule, and must not run next night. The schedule must not be changed. Name the one-off run `nightly-now`.'),
    check: { when: (f) => cond(obj(f, 'Job', 'nightly-now'), 'Complete')?.status === 'True' && obj(f, 'CronJob', 'nightly')?.spec?.suspend === true && obj(f, 'CronJob', 'nightly')?.spec?.schedule === '15 1 * * *' },
  },
};

const eviction: ExamTask = {
  id: 'eviction',
  weight: 1,
  kind: 'quiz',
  item: mcq('deep.q.m04-exam-evict', bi('На узле кончается память. Под `a` класса Guaranteed занимает 2 ГиБ, под `b` просит 256 МиБ и занимает 1 ГиБ, под `c` без запросов занимает 600 МиБ, а у `b` приоритет выше, чем у `c`. Кого kubelet выселит первым?', 'A node runs out of memory. The Guaranteed pod `a` uses 2 GiB, `b` requests 256 MiB and uses 1 GiB, `c` has no requests and uses 600 MiB, and `b` has a higher priority than `c`. Whom does the kubelet evict first?'),
    options(
      [bi('`c`.', '`c`.'), bi('Сверх запросов работают `b` и `c`, и среди них первым уходит тот, у кого приоритет ниже.', 'Both `b` and `c` are above their requests, and of these the one with the lower priority goes first.')],
      [bi('`b`.', '`b`.'), bi('`b` превышает запрос сильнее, но превышение сравнивается только между подами с равным приоритетом.', '`b` exceeds its request by more, but the excess is compared only between pods of equal priority.')],
      [bi('`a`.', '`a`.'), bi('`a` занимает больше всех, но не выходит за свой запрос и уходит последним.', '`a` uses the most but stays within its request and goes last.')],
    ), ['deep.node-pressure']),
};

const variantA = stuckRollout('api');
const variantB = stuckRollout('shop');

export const M04_EXAM: Exam = {
  id: 'deep.exam.m04',
  block: 'deep',
  title: bi('Экзамен модуля 4: нагрузки и планирование', 'Module 4 exam: workloads and scheduling'),
  intro: bi(
    'Пять задач: четыре на свежих кластерах и один вопрос. Засчитывается состояние кластера, а какими командами вы к нему пришли, не проверяется. Документация Kubernetes и `kubectl explain` открыты, подсказок нет. Экзамен засчитан при 70 % баллов, если решены обе обязательные задачи: возврат рабочей версии и размещение подов на выделенном узле.',
    'Five tasks: four on fresh clusters and one question. The state of the cluster counts; which commands got you there is not checked. The Kubernetes documentation and `kubectl explain` are open, and there are no hints. The exam passes at 70% of the points if both required tasks are solved: bringing the working version back and placing pods on the dedicated node.',
  ),
  story: bi(
    'Неделя дежурства. Во вторник выкладка новой версии сломала сервис, в среду команда машинного обучения не может запустить обучение на выделенном узле, в четверг нужно перезагрузить узел, а в пятницу уборку нужно провести днём и пропустить ночью.',
    'An on-call week. On Tuesday a new version’s rollout broke a service, on Wednesday the machine learning team cannot start training on the dedicated node, on Thursday a node needs a reboot, and on Friday the cleanup must run in the daytime and be skipped at night.',
  ),
  minutes: 45,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: [
    { id: 'rollout-a', weight: 2, critical: true, pool: 'rollout', kind: 'task', setup: variantA.setup, task: variantA.task },
    { id: 'rollout-b', weight: 2, critical: true, pool: 'rollout', kind: 'task', setup: variantB.setup, task: variantB.task },
    placement,
    maintenance,
    cron,
    eviction,
  ],
};
