// The module exam deep.exam.m04: tasks on fresh clusters, critical tasks plus
// a threshold, a beyond-the-course task, the Kubernetes documentation open, a
// retake after 24 hours with another variant (the rollout pool).

import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, Task } from '../../../core/types';
import type { Obj } from '../../../engine/kube-lite/util';
import { mcq, options } from '../shared';
import { pdb, spreadWeb3, webDeploy, AGENT_DS } from './setups';
import { cluster, cond, imageOf, live, nodeName, nodeObj, obj, podsOf, ready } from './shared';

// ── the module exam ──

const MAINT_WHY = bi(
  'Задача рассчитана на три рабочих узла с одним подом web на каждом. На настоящем кластере раскладка подов зависит от числа его узлов, и на worker-1 пода web может не оказаться, поэтому задача проверяется в симуляторе.',
  'The task assumes three workers with one web pod on each; on a real cluster the placement depends on how many nodes it has, and worker-1 may hold no web pod at all, so the task is checked in the simulator.',
);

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
  weight: 25,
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
  weight: 20,
  kind: 'task',
  setup: cluster({ controlPlaneTaint: true, workers: 3, nodes: ['cp-1', 'worker-1', 'worker-2', 'worker-3'], manifests: [spreadWeb3, AGENT_DS, pdb('minAvailable', 3)], settle: 60_000 }),
  task: {
    id: 'maintenance',
    real: { simOnly: MAINT_WHY, onServer: { simOnly: MAINT_WHY } },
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
  weight: 10,
  kind: 'task',
  setup: cluster({ manifests: [nightly] }),
  task: {
    id: 'cron',
    prompt: bi('Ночная уборка `nightly` должна пройти сейчас, не дожидаясь расписания, а следующей ночью не запускаться. Расписание менять нельзя. Разовый запуск назовите `nightly-now`.', 'The nightly cleanup `nightly` must run now, without waiting for its schedule, and must not run next night. The schedule must not be changed. Name the one-off run `nightly-now`.'),
    check: { when: (f) => cond(obj(f, 'Job', 'nightly-now'), 'Complete')?.status === 'True' && obj(f, 'CronJob', 'nightly')?.spec?.suspend === true && obj(f, 'CronJob', 'nightly')?.spec?.schedule === '15 1 * * *' },
  },
};

const hold: ExamTask = {
  id: 'hold',
  weight: 10,
  beyond: true,
  kind: 'task',
  setup: cluster({ manifests: [nightly] }),
  task: {
    id: 'hold',
    prompt: bi('Дежурный хочет заранее подготовить разовый запуск уборки `nightly-hold` из CronJob `nightly`, но запустить его только после разрешения. Job `nightly-hold` должен существовать, а его поды не должны работать. Нужное поле Job найдите в документации: в уроках его не было.', 'The on-call engineer wants to prepare a one-off cleanup run `nightly-hold` from the CronJob `nightly` in advance and start it only once allowed. The Job `nightly-hold` must exist, and none of its pods may run. Find the Job field you need in the documentation: the lessons did not show it.'),
    check: { when: (f) => obj(f, 'Job', 'nightly-hold')?.spec?.suspend === true && !podsOf(f, 'nightly-hold').some((p) => live(p)) },
  },
};

const eviction: ExamTask = {
  id: 'eviction',
  weight: 10,
  kind: 'quiz',
  item: mcq('deep.q.m04-exam-evict', bi('На узле кончается память. Под `a` класса Guaranteed занимает 2 ГиБ, под `b` просит 256 МиБ и занимает 1 ГиБ, под `c` без запросов занимает 600 МиБ, а у `b` приоритет выше, чем у `c`. Кого kubelet выселит первым?', 'A node runs out of memory. The Guaranteed pod `a` uses 2 GiB, `b` requests 256 MiB and uses 1 GiB, `c` has no requests and uses 600 MiB, and `b` has a higher priority than `c`. Which pod does the kubelet evict first?'),
    options(
      [bi('`c`.', '`c`.'), bi('Сверх запросов работают `b` и `c`, и среди них первым уходит тот, у кого приоритет ниже.', 'Both `b` and `c` are above their requests, and of these the one with the lower priority goes first.')],
      [bi('`b`.', '`b`.'), bi('`b` превышает запрос сильнее, но превышение сравнивается только между подами с равным приоритетом.', '`b` exceeds its request by more, but the excess is compared only between pods of equal priority.')],
      [bi('`a`.', '`a`.'), bi('`a` занимает больше всех, но не выходит за свой запрос и уходит последним.', '`a` uses the most but stays within its request and goes last.')],
    ), ['deep.node-pressure']),
};

const variantA = stuckRollout('api');

/** The second variant: the version before the broken one is bad too, so the task is a rollback to a given revision, not to the previous one. */
function olderRevision(name: string): { setup: ReturnType<typeof cluster>; task: Task } {
  const m = webDeploy({ replicas: 4, image: 'trainer/web:1.0', extra: '  minReadySeconds: 10\n  progressDeadlineSeconds: 60\n' }).replace(/: web\b/g, `: ${name}`);
  return {
    setup: cluster({ manifests: [m], kubectl: [`kubectl set image deployment/${name} ${name}=trainer/web:1.1`, `kubectl rollout status deployment/${name} --timeout=180s`, `kubectl set image deployment/${name} ${name}=trainer/web:2.0`], settle: 120_000 }),
    task: {
      id: 'rollout',
      prompt: bi(`Выкладка версии 2.0 Deployment \`${name}\` застряла, а в версии 1.1, которая работала до неё, вчера нашли ошибку в расчёте цен. Верните сервис на версию 1.0 из первой ревизии, чтобы все четыре реплики были доступны и подов других версий не осталось.`, `The rollout of version 2.0 of the Deployment \`${name}\` is stuck, and yesterday a pricing bug was found in version 1.1, which ran before it. Bring the service back to version 1.0 from the first revision so that all four replicas are available and no pods of other versions remain.`),
      check: {
        when: (f) => imageOf(deployOf(f, name)) === 'trainer/web:1.0' && readyCount(f, name) === 4 && !podsOf(f, name).some((p) => live(p) && imageOf(p) !== 'trainer/web:1.0'),
        fail: [{ if: (f) => imageOf(deployOf(f, name)) === 'trainer/web:1.1', say: bi('Сервис вернулся на версию 1.1, в которой нашли ошибку: обычный откат идёт на одну ревизию назад. Нужна ревизия с версией 1.0.', 'The service went back to version 1.1, which has the bug: a plain rollback goes one revision back. The revision with version 1.0 is needed.') }],
      },
    },
  };
}
const variantB = olderRevision('shop');

export const M04_EXAM: Exam = {
  id: 'deep.exam.m04',
  block: 'deep',
  title: bi('Экзамен модуля 4: нагрузки и планирование', 'Module 4 exam: workloads and scheduling'),
  intro: bi(
    'Экзамен состоит из шести задач: пяти на свежих кластерах и одного вопроса. Засчитывается состояние кластера, а какими командами вы к нему пришли, не проверяется. Документация Kubernetes и `kubectl explain` открыты, подсказок нет. Экзамен засчитан при 70 % баллов, если решены обе обязательные задачи: возврат рабочей версии и размещение подов на выделенном узле.',
    'Six tasks: five on fresh clusters and one question. The state of the cluster counts; which commands got you there is not checked. The Kubernetes documentation and `kubectl explain` are open, and there are no hints. The exam passes at 70% of the points if both required tasks are solved: bringing the working version back and placing pods on the dedicated node.',
  ),
  story: bi(
    'Неделя дежурства. Во вторник выкладка новой версии сломала сервис, в среду команда машинного обучения не может запустить обучение на выделенном узле, в четверг нужно перезагрузить узел, а в пятницу уборку нужно провести днём, пропустить ночью и подготовить ещё один запуск, который пойдёт только по разрешению.',
    'An on-call week. On Tuesday a new version’s rollout broke a service, on Wednesday the machine learning team cannot start training on the dedicated node, on Thursday a node needs a reboot, and on Friday the cleanup must run in the daytime, be skipped at night, and one more run must be prepared that starts only when allowed.',
  ),
  minutes: 45,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: [
    { id: 'rollout-a', weight: 25, critical: true, pool: 'rollout', kind: 'task', setup: variantA.setup, task: variantA.task },
    { id: 'rollout-b', weight: 25, critical: true, pool: 'rollout', kind: 'task', setup: variantB.setup, task: variantB.task },
    placement,
    maintenance,
    cron,
    hold,
    eviction,
  ],
  explain: [
    {
      id: 'why-ready',
      prompt: bi('Почему без проверки готовности сломанная выкладка Deployment выключает работающие поды, а с проверкой и `maxUnavailable: 0` не задевает пользователей?', 'Why does a broken Deployment rollout switch working pods off without a readiness probe, while with a probe and `maxUnavailable: 0` users are not touched?'),
      keyPoints: [
        bi('Контроллер считает под доступным по условию Ready, которое ставит kubelet по проверке готовности.', 'The controller counts a pod as available by the Ready condition, which the kubelet sets from the readiness probe.'),
        bi('Без проверки под готов, как только запустился контейнер, и старые поды убираются.', 'Without a probe a pod is ready as soon as its container starts, and old pods are removed.'),
        bi('С `maxUnavailable: 0` старый под убирается только после того, как новый стал доступным.', 'With `maxUnavailable: 0` an old pod is removed only after a new one has become available.'),
      ],
    },
    {
      id: 'evict-vs-drain',
      prompt: bi('Чем выселение при обслуживании узла отличается от выселения при нехватке памяти на узле?', 'How does eviction during node maintenance differ from eviction when a node runs short of memory?'),
      keyPoints: [
        bi('`kubectl drain` выселяет через API, и бюджет перебоев может ответить отказом 429.', '`kubectl drain` evicts through the API, and the disruption budget can refuse with 429.'),
        bi('Kubelet при нехватке памяти выселяет сам и на бюджеты не смотрит.', 'The kubelet evicts by itself when memory runs short and ignores budgets.'),
        bi('Kubelet выбирает поды, которые превышают свои запросы, с учётом приоритета.', 'The kubelet picks pods that exceed their requests, taking priority into account.'),
      ],
    },
  ],
};
