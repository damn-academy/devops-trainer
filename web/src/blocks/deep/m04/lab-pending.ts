// Lab of module 4 (a practice lesson at the end of the module): a statement
// that describes the result, not the steps, on a cluster of its own; the
// goals read the cluster's state.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { cpuMilli, type Obj } from '../../../engine/kube-lite/util';
import { webDeploy } from './setups';
import { cluster, file, live, nodeName, nodeObj, podsOf, term } from './shared';
import { M, srcs } from './sources';
import { scheduling } from './l-scheduling';
import { simOnly, readyCount, dep, tpl } from './lab-kit';
import { practiceLesson } from '../practice';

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
  title: bi('Лабораторная: почему поды не запускаются', 'Lab: why the pods do not start'),
  theory: { slug: 'scheduling', title: scheduling.title },
  summary: bi('Найти по событиям, почему поды трёх Deployment застряли в Pending, и запустить их, не снимая запрета с выделенного узла.', 'Find from the events why the pods of three Deployments are stuck in Pending, and start them without removing the taint from the dedicated node.'),
  minutes: 40,
  sources: srcs([M.scheduler, M.assign, M.taints]),
  intro: bi(
    'В кластере три Deployment — `api`, `ml` и `cache`, — и у каждого часть подов застряла в `Pending`. Узел worker-2 отдан под обучение моделей: на нём метка `gpu=true` и запрет `gpu=true:NoExecute`, и так должно остаться. Нагрузка `ml` должна работать только там, а `cache` должен работать в трёх репликах. Найдите причину у каждого Deployment и добейтесь, чтобы все поды работали, не меняя числа реплик и не снимая запрета с узла. Манифесты всех трёх лежат в домашнем каталоге.',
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
      check: {
        when: (f) => readyCount(f, 'api') === 1 && cpuMilli(tpl(f, 'api')?.containers?.[0]?.resources?.requests?.cpu ?? 0) > 0,
        fail: [
          { if: (f) => cpuMilli(tpl(f, 'api')?.containers?.[0]?.resources?.requests?.cpu ?? 0) === 0, say: bi('Без запроса процессора планировщик перестанет учитывать `api` и сможет поставить его на перегруженный узел. Оставьте запрос, но такой, который помещается на узел.', 'Without a CPU request the scheduler stops accounting for `api` and may put it on an overloaded node. Keep a request, one that fits a node.') },
        ],
      },
    },
    {
      id: 'ml',
      prompt: bi('Под `ml` работает на узле worker-2, а запрет с узла не снят.', 'The `ml` pod runs on worker-2, and the taint is still on the node.'),
      check: {
        when: (f) => readyCount(f, 'ml') === 1 && podsOf(f, 'ml').every((p) => !live(p) || p.spec?.nodeName === nodeName(f, 'worker-2')) && (nodeObj(f, 'worker-2')?.spec?.taints ?? []).some((t: Obj) => t.key === 'gpu'),
        fail: [
          { if: (f) => !(nodeObj(f, 'worker-2')?.spec?.taints ?? []).some((t: Obj) => t.key === 'gpu'), say: bi('С узла worker-2 снят запрет `gpu`, а по условию он должен остаться. Верните запрет и дайте подам `ml` исключение для запрета `gpu`.', 'The `gpu` taint was removed from worker-2, and the statement says it must stay. Put the taint back and give the `ml` pods a toleration for it.') },
        ],
      },
    },
    {
      id: 'cache',
      prompt: bi('Работают все три реплики `cache`.', 'All three `cache` replicas run.'),
      check: {
        when: (f) => dep(f, 'cache')?.spec?.replicas === 3 && readyCount(f, 'cache') === 3,
        fail: [
          { if: (f) => dep(f, 'cache')?.spec?.replicas !== 3, say: bi('Число реплик `cache` по условию менять нельзя: их должно быть три.', 'The statement says the replica count of `cache` must not change: there must be three.') },
        ],
      },
    },
  ]), bi('В кластере три Deployment, поды которых застряли в `Pending`.', 'A cluster with three stuck Deployments.'))],
});
