// Lab of module 4 (a practice lesson at the end of the module): a statement
// that describes the result, not the steps, on a cluster of its own; the
// goals read the cluster's state.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { type Obj } from '../../../engine/kube-lite/util';
import { AGENT_DS, dbSts, pdb, spreadWeb3 } from './setups';
import { cluster, live, nodeName, nodeObj, obj, objs, term } from './shared';
import { M, srcs } from './sources';
import { drain } from './l-drain';
import { simOnly, readyCount } from './lab-kit';
import { practiceLesson } from '../practice';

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
  theory: { slug: 'drain', title: drain.title },
  summary: bi('Освободить узел для перезагрузки так, чтобы сервисы всё время отвечали, а затем вернуть его в работу.', 'Free a node for a reboot so that the services keep answering all the time, then bring it back into service.'),
  minutes: 40,
  sources: srcs([M.drain, M.disruptions, M.pdbTask]),
  intro: bi(
    'Узлу worker-1 нужна перезагрузка. На нём работают реплики сервиса `web` и базы данных `db`, агент `agent` и отладочный под `debug`, который кто-то забыл удалить. Освободите узел от всего, кроме агента, так, чтобы у `web` и `db` всё время оставались готовые поды, а бюджеты перебоев обоих приложений после работы продолжали защищать их при следующем обслуживании. Когда узел свободен, считайте, что перезагрузка прошла, и снова откройте его для подов.',
    'Worker-1 needs a reboot. It runs replicas of the service `web` and the database `db`, the agent `agent` and a debugging pod `debug` that someone forgot to delete. Clear the node of everything except the agent so that `web` and `db` keep ready pods all the time, and the disruption budgets of both applications keep protecting them at the next maintenance. Once the node is clear, assume the reboot is done and uncordon it.',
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
      prompt: bi('Узел worker-1 закрыт для новых подов, на нём работает только агент, у `web` и `db` по три готовых пода, а бюджеты обоих приложений существуют и разрешают выселить один под.', 'Worker-1 is cordoned and runs only the agent, `web` and `db` have three ready pods each, and the budgets of both applications exist and allow evicting one pod.'),
      check: {
        when: (f) => nodeObj(f, 'worker-1')?.spec?.unschedulable === true && !objs(f, 'Pod').some((p) => nonDaemon(p) && p.spec?.nodeName === nodeName(f, 'worker-1')) && readyCount(f, 'web') === 3 && readyCount(f, 'db') === 3 && budgetAllows(obj(f, 'PodDisruptionBudget', 'web')) && budgetAllows(obj(f, 'PodDisruptionBudget', 'db')),
        fail: [
          { if: (f) => !obj(f, 'PodDisruptionBudget', 'web') || !obj(f, 'PodDisruptionBudget', 'db'), say: bi('Бюджет перебоев одного из приложений удалён. По условию оба бюджета остаются и защищают приложения при следующем обслуживании.', 'The disruption budget of one of the applications was deleted. The statement says both budgets stay and protect the applications at the next maintenance.') },
          { if: (f) => !budgetAllows(obj(f, 'PodDisruptionBudget', 'web')), say: bi('Бюджет `web` по-прежнему требует все три пода и не разрешает ни одного выселения. Разрешите отсутствие одного пода.', 'The `web` budget still demands all three pods and allows no eviction. Allow one pod to be missing.') },
          { if: (f) => objs(f, 'Pod').some((p) => live(p) && p.metadata.name === 'debug'), say: bi('Под `debug` не принадлежит ни одному контроллеру, поэтому `kubectl drain` его не выселяет без флага `--force`, а после выселения его никто не пересоздаст.', 'The pod `debug` belongs to no controller, so `kubectl drain` does not evict it without `--force`, and nobody recreates it after the eviction.') },
        ],
      },
    },
    {
      id: 'back',
      prompt: bi('Узел worker-1 снова открыт для подов, и у `web` и `db` по три готовых пода.', 'Worker-1 is uncordoned, and `web` and `db` have three ready pods each.'),
      check: { when: (f) => nodeObj(f, 'worker-1')?.spec?.unschedulable !== true && readyCount(f, 'web') === 3 && readyCount(f, 'db') === 3 && budgetAllows(obj(f, 'PodDisruptionBudget', 'web')) },
    },
  ]), bi('Кластер из трёх рабочих узлов.', 'A cluster of three workers.'))],
});
