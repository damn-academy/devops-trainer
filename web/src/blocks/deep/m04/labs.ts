// Labs of module 4, practice lessons at the end of the module: a statement that describes the result, not the
// steps, on a cluster of its own; the goals read the cluster's state.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson, Task } from '../../../core/types';
import { cpuMilli, type Obj } from '../../../engine/kube-lite/util';
import { AGENT_DS, dbSts, pdb, spreadWeb3, webDeploy } from './setups';
import { cluster, cond, file, imageOf, live, nodeName, nodeObj, obj, objs, podsOf, practiceLesson, ready, term } from './shared';
import { M, srcs } from './sources';
import { rollout } from './l-rollout';
import { scheduling } from './l-scheduling';
import { drain } from './l-drain';
import { batch } from './l-batch';

const why = bi(
  'Лабораторная рассчитана на узлы модели с их именами и размерами; на настоящем кластере их число и размеры другие, и условие задачи там не воспроизводится.',
  'The lab is built for the model’s nodes with their names and sizes; a real cluster has other numbers and sizes, and the problem cannot be reproduced there.',
);
const simOnly = (ts: Task[]): Task[] => ts.map((t) => ({ ...t, real: { simOnly: why, onServer: { simOnly: why } } }));
const readyCount = (f: Facts, app: string) => podsOf(f, app).filter((p) => live(p) && ready(p)).length;
const dep = (f: Facts, name: string) => obj(f, 'Deployment', name);
const tpl = (f: Facts, name: string): Obj | undefined => dep(f, name)?.spec?.template?.spec;

// ── 1. A rollout that does not hurt users ──

const shop = webDeploy({ replicas: 4 }).replace(/: web\b/g, ': shop').replace(/        readinessProbe:[\s\S]*$/, '');
const zeroish = (v: unknown) => v === 0 || v === '0' || v === '0%';

export const labRollout: Lesson = practiceLesson({
  id: 'deep.m04.lab-rollout',
  title: bi('Лабораторная модуля 4: выкладка, которую не замечают пользователи', 'Module 4 lab: a rollout users do not notice'),
  theory: [rollout],
  minutes: 40,
  sources: srcs([M.deployment]),
  intro: bi(
    'Магазин `shop` работает на четырёх репликах, и прошлая выкладка сломанной версии на несколько минут выключила половину из них. Настройте Deployment так, чтобы следующая выкладка не уменьшала число готовых подов ни на один, а сломанная версия останавливала выкладку не позже чем через две минуты, даже если она успевает несколько секунд проходить проверку готовности. Затем проверьте настройку на образе `trainer/web:2.0`, который аварийно завершается после запуска, и верните рабочую версию так, чтобы в истории выкладок осталась причина `rollback from 2.0`. Манифест лежит в файле `shop.yaml`; контейнер отвечает на проверку готовности по адресу `/ready` на порту 80.',
    'The shop `shop` runs on four replicas, and the last rollout of a broken version switched half of them off for several minutes. Set up the Deployment so that the next rollout never lowers the number of ready pods by even one, and a broken version stops the rollout within two minutes at most, even if it passes the readiness probe for a few seconds. Then test the setup with the image `trainer/web:2.0`, which crashes after it starts, and bring the working version back so that the rollout history keeps the cause `rollback from 2.0`. The manifest is in `shop.yaml`; the container answers the readiness probe at `/ready` on port 80.',
  ),
  sections: [term('lab', cluster({ manifests: [shop], settle: 60_000 }, [file('~/shop.yaml', shop)]), simOnly([
    {
      id: 'safe',
      prompt: bi('Выкладка не уменьшает число готовых подов, у пода есть проверка готовности, новый под засчитывается доступным только после нескольких секунд готовности, а срок выкладки не больше двух минут; все четыре реплики готовы.', 'A rollout never lowers the number of ready pods, the pod has a readiness probe, a new pod counts as available only after several seconds of readiness, and the progress deadline is two minutes at most; all four replicas are ready.'),
      check: { when: (f) => !!tpl(f, 'shop')?.containers?.[0]?.readinessProbe && zeroish(dep(f, 'shop')?.spec?.strategy?.rollingUpdate?.maxUnavailable) && (dep(f, 'shop')?.spec?.minReadySeconds ?? 0) >= 5 && (dep(f, 'shop')?.spec?.progressDeadlineSeconds ?? 600) <= 120 && (dep(f, 'shop')?.status?.availableReplicas ?? 0) >= 4 && (dep(f, 'shop')?.status?.updatedReplicas ?? 0) >= 4 && (dep(f, 'shop')?.status?.replicas ?? 0) === 4 },
    },
    {
      id: 'stuck',
      prompt: bi('Образ `trainer/web:2.0` выложен, выкладка остановилась по сроку, а пользователям по-прежнему отвечают четыре готовых пода.', 'The image `trainer/web:2.0` is rolled out, the rollout stopped on its deadline, and four ready pods still answer users.'),
      check: { when: (f) => imageOf(dep(f, 'shop')) === 'trainer/web:2.0' && cond(dep(f, 'shop'), 'Progressing')?.reason === 'ProgressDeadlineExceeded' && (dep(f, 'shop')?.status?.availableReplicas ?? 0) >= 4 },
    },
    {
      id: 'back',
      prompt: bi('Работает прежняя версия с проверкой готовности, подов версии 2.0 не осталось, а у последней ревизии записана причина `rollback from 2.0`.', 'The previous version with the readiness probe runs, no pods of version 2.0 are left, and the latest revision has the cause `rollback from 2.0`.'),
      check: {
        when: (f) => {
          const rs = objs(f, 'ReplicaSet').filter((r) => r.metadata.name.startsWith('shop-')).sort((a, b) => Number(b.metadata.annotations?.['deployment.kubernetes.io/revision'] ?? 0) - Number(a.metadata.annotations?.['deployment.kubernetes.io/revision'] ?? 0))[0];
          return imageOf(dep(f, 'shop')) === 'trainer/web:1.0' && !!tpl(f, 'shop')?.containers?.[0]?.readinessProbe && readyCount(f, 'shop') === 4 && !podsOf(f, 'shop').some((p) => live(p) && imageOf(p) === 'trainer/web:2.0') && rs?.metadata?.annotations?.['kubernetes.io/change-cause'] === 'rollback from 2.0';
        },
      },
    },
  ]), bi('Кластер с Deployment `shop`.', 'A cluster with the Deployment `shop`.'))],
});

// ── 2. Three pods that wait ──

const api = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
spec:
  replicas: 1
  selector:
    matchLabels:
      app: api
  template:
    metadata:
      labels:
        app: api
    spec:
      containers:
      - name: api
        image: trainer/web:1.0
        resources:
          requests:
            cpu: "3"
            memory: 128Mi
`;
const ml = api.replace(/: api\b/g, ': ml').replace('      containers:', '      nodeSelector:\n        gpu: "true"\n      containers:').replace('cpu: "3"', 'cpu: 200m');
const cache = webDeploy({ replicas: 3 }).replace(/: web\b/g, ': cache').replace('    spec:\n      containers:', `    spec:
      affinity:
        podAntiAffinity:
          requiredDuringSchedulingIgnoredDuringExecution:
          - labelSelector:
              matchLabels:
                app: cache
            topologyKey: kubernetes.io/hostname
      containers:`);

export const labPending: Lesson = practiceLesson({
  id: 'deep.m04.lab-pending',
  title: bi('Лабораторная модуля 4: почему поды не запускаются', 'Module 4 lab: why the pods do not start'),
  theory: [scheduling],
  minutes: 40,
  sources: srcs([M.scheduler, M.assign, M.taints]),
  intro: bi(
    'В кластере три Deployment — `api`, `ml` и `cache`, — и у каждого часть подов застряла в `Pending`. Узел worker-2 отдан под обучение моделей: на нём метка `gpu=true` и метка-запрет `gpu=true:NoExecute`, и так должно остаться. Нагрузка `ml` должна работать только там, а `cache` должен работать в трёх репликах. Найдите причину у каждого Deployment и добейтесь, чтобы все поды работали, не меняя числа реплик и не снимая запрета с узла. Манифесты всех трёх лежат в домашнем каталоге.',
    'The cluster has three Deployments, `api`, `ml` and `cache`, and some pods of each are stuck `Pending`. Worker-2 is given over to model training: it has the label `gpu=true` and the taint `gpu=true:NoExecute`, and it must stay so. The `ml` workload must run only there, and `cache` must run three replicas. Find the reason for each Deployment and get all pods running without changing the replica counts or removing the taint. The manifests of all three are in the home directory.',
  ),
  sections: [term('lab', cluster({
    controlPlaneTaint: true,
    workers: 2,
    kubectl: ['kubectl label node worker-2 gpu=true', 'kubectl taint node worker-2 gpu=true:NoExecute'],
    manifests: [api, ml, cache],
    settle: 60_000,
  }, [file('~/api.yaml', api), file('~/ml.yaml', ml), file('~/cache.yaml', cache)]), simOnly([
    {
      id: 'api',
      prompt: bi('Под `api` работает и по-прежнему задаёт запрос процессора.', 'The `api` pod runs and still sets a CPU request.'),
      check: { when: (f) => readyCount(f, 'api') === 1 && cpuMilli(tpl(f, 'api')?.containers?.[0]?.resources?.requests?.cpu ?? 0) > 0 },
    },
    {
      id: 'ml',
      prompt: bi('Под `ml` работает на узле worker-2, а метка-запрет с узла не снята.', 'The `ml` pod runs on worker-2, and the taint is still on the node.'),
      check: { when: (f) => readyCount(f, 'ml') === 1 && podsOf(f, 'ml').every((p) => !live(p) || p.spec?.nodeName === nodeName(f, 'worker-2')) && (nodeObj(f, 'worker-2')?.spec?.taints ?? []).some((t: Obj) => t.key === 'gpu') },
    },
    {
      id: 'cache',
      prompt: bi('Работают все три реплики `cache`.', 'All three `cache` replicas run.'),
      check: { when: (f) => dep(f, 'cache')?.spec?.replicas === 3 && readyCount(f, 'cache') === 3 },
    },
  ]), bi('Кластер с тремя застрявшими Deployment.', 'A cluster with three stuck Deployments.'))],
});

// ── 3. Maintenance of a node ──

const debugPod = `apiVersion: v1
kind: Pod
metadata:
  name: debug
spec:
  nodeSelector:
    kubernetes.io/hostname: worker-1
  containers:
  - name: debug
    image: busybox:1.37
    command: ["sleep", "infinity"]
`;
const dbPdb = pdb('maxUnavailable', 1).replace(/: web\b/g, ': db');
const nonDaemon = (p: Obj) => live(p) && !(p.metadata.ownerReferences ?? []).some((r: Obj) => r.kind === 'DaemonSet');
const budgetAllows = (b?: Obj) => !!b && ((b.spec?.maxUnavailable ?? 0) >= 1 || (b.spec?.minAvailable !== undefined && b.spec.minAvailable < 3));

export const labMaintenance: Lesson = practiceLesson({
  id: 'deep.m04.lab-maintenance',
  title: bi('Лабораторная модуля 4: обслуживание узла без простоя', 'Module 4 lab: node maintenance without downtime'),
  theory: [drain],
  minutes: 40,
  sources: srcs([M.drain, M.disruptions, M.pdbTask]),
  intro: bi(
    'Узлу worker-1 нужна перезагрузка. На нём работают реплики сервиса `web` и базы данных `db`, агент `agent` и отладочный под `debug`, который кто-то забыл удалить. Освободите узел от всего, кроме агента, так, чтобы у `web` и `db` всё время оставались готовые поды, а бюджеты перебоев обоих приложений после работы продолжали защищать их при следующем обслуживании. Когда узел свободен, считайте, что перезагрузка прошла, и верните его в оборот.',
    'Worker-1 needs a reboot. It runs replicas of the service `web` and the database `db`, the agent `agent` and a debugging pod `debug` that someone forgot to delete. Clear the node of everything except the agent so that `web` and `db` keep ready pods all the time, and the disruption budgets of both applications keep protecting them at the next maintenance. Once the node is clear, assume the reboot is done and put it back into rotation.',
  ),
  sections: [term('lab', cluster({
    controlPlaneTaint: true,
    workers: 3,
    nodes: ['cp-1', 'worker-1', 'worker-2', 'worker-3'],
    manifests: [spreadWeb3, dbSts(), AGENT_DS, pdb('minAvailable', 3), dbPdb, debugPod],
    settle: 90_000,
  }), simOnly([
    {
      id: 'drained',
      prompt: bi('Узел worker-1 выведен из оборота, на нём работает только агент, у `web` и `db` по три готовых пода, а бюджеты обоих приложений существуют и разрешают выселить один под.', 'Worker-1 is out of rotation and runs only the agent, `web` and `db` have three ready pods each, and the budgets of both applications exist and allow evicting one pod.'),
      check: {
        when: (f) => nodeObj(f, 'worker-1')?.spec?.unschedulable === true && !objs(f, 'Pod').some((p) => nonDaemon(p) && p.spec?.nodeName === nodeName(f, 'worker-1')) && readyCount(f, 'web') === 3 && readyCount(f, 'db') === 3 && budgetAllows(obj(f, 'PodDisruptionBudget', 'web')) && budgetAllows(obj(f, 'PodDisruptionBudget', 'db')),
      },
    },
    {
      id: 'back',
      prompt: bi('Узел worker-1 снова в обороте, и у `web` и `db` по три готовых пода.', 'Worker-1 is back in rotation, and `web` and `db` have three ready pods each.'),
      check: { when: (f) => nodeObj(f, 'worker-1')?.spec?.unschedulable !== true && readyCount(f, 'web') === 3 && readyCount(f, 'db') === 3 && budgetAllows(obj(f, 'PodDisruptionBudget', 'web')) },
    },
  ]), bi('Кластер из трёх рабочих узлов.', 'A cluster of three workers.'))],
});

// ── 4. A nightly export ──

const job = (f: Facts) => obj(f, 'CronJob', 'export');
const jt = (f: Facts): Obj | undefined => job(f)?.spec?.jobTemplate?.spec;

export const labBatch: Lesson = practiceLesson({
  id: 'deep.m04.lab-batch',
  title: bi('Лабораторная модуля 4: ночная выгрузка', 'Module 4 lab: a nightly export'),
  theory: [batch],
  minutes: 30,
  sources: srcs([M.job, M.cronjob]),
  intro: bi(
    'Нужна ночная выгрузка данных `export`: каждый день в 02:30 по берлинскому времени (`Europe/Berlin`) запускать образ `trainer/job:1.0` с переменной `DURATION=5` четыре раза, не больше двух запусков одновременно. Если прошлая выгрузка ещё идёт, новая не начинается. Выгрузка сдаётся после трёх неудач или через десять минут работы, законченные выгрузки удаляются через час, а хранятся пять последних удачных и две неудачные. Создайте CronJob и, не дожидаясь ночи, проверьте его разовым запуском `export-now`.',
    'A nightly data export `export` is needed: every day at 02:30 Berlin time (`Europe/Berlin`) run the image `trainer/job:1.0` with `DURATION=5` four times, at most two runs at once. If the previous export is still going, a new one does not start. An export gives up after three failures or after ten minutes of work, finished exports are deleted after an hour, and the five latest successful and two failed ones are kept. Create the CronJob and, without waiting for the night, test it with a one-off run `export-now`.',
  ),
  sections: [term('lab', cluster({}), [
    {
      id: 'cron',
      prompt: bi('CronJob `export` создан с расписанием, часовым поясом, политикой одновременных запусков, числом запусков и их параллельностью, пределами неудач и времени, сроком хранения и глубиной истории из условия.', 'The CronJob `export` exists with the schedule, time zone, concurrency policy, completions and parallelism, failure and time limits, retention and history depth from the statement.'),
      check: {
        when: (f) => {
          const c = job(f)?.spec;
          const j = jt(f);
          const ctr = j?.template?.spec?.containers?.[0];
          return c?.schedule === '30 2 * * *' && c?.timeZone === 'Europe/Berlin' && c?.concurrencyPolicy === 'Forbid' && c?.successfulJobsHistoryLimit === 5 && c?.failedJobsHistoryLimit === 2
            && j?.completions === 4 && j?.parallelism === 2 && j?.backoffLimit === 3 && j?.activeDeadlineSeconds === 600 && j?.ttlSecondsAfterFinished === 3600
            && ctr?.image === 'trainer/job:1.0' && (ctr?.env ?? []).some((e: Obj) => e.name === 'DURATION' && String(e.value) === '5');
        },
      },
    },
    {
      id: 'manual',
      prompt: bi('Разовый запуск `export-now`, созданный из CronJob, закончился четырьмя успешными завершениями.', 'The one-off run `export-now`, created from the CronJob, finished with four successful completions.'),
      check: { when: (f) => cond(obj(f, 'Job', 'export-now'), 'Complete')?.status === 'True' && obj(f, 'Job', 'export-now')?.status?.succeeded === 4 },
    },
  ], bi('Пустой кластер.', 'An empty cluster.'))],
});

export const LABS: Lesson[] = [labRollout, labPending, labMaintenance, labBatch];
