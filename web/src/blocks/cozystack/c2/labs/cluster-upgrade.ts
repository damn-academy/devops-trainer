// Lab c2.cluster-upgrade «Обновить кластер клиента» (module 9, lesson
// lab-cluster-upgrade). C2-DESIGN «Модуль 9»; goldens/1.8.0/stand-c2-2026-12-24/
// 04-tenant-cluster-upgrade.txt.
//
// Start: Nordline's cluster front on v1.34 (control plane v1.34.9) with the
// pool front-workers pinned to v1.34 and one node; Nordline has the quota of
// golden 04 for it (30 CPU, 40Gi, 150Gi). The learner, the platform
// administrator, upgrades the control plane to v1.35 first and waits for it,
// then the pool; the machine history shows the new node Running before the
// old one went (maxSurge 1), and every node reports v1.35.6. Wrong paths,
// told in `why`: the pool first (the kubernetes-nodes chart refuses a pool
// ahead of its control plane, nodegroup.yaml:28), and a full version
// v1.35.6 in spec.version (cozystack-api accepts it, the chart's schema
// refuses: "value must be one of 'v1.35', …").

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, TenantClusterFact } from '../../../../engine/cozystack-kw/lab-types';
import { NORDLINE, TREE, createIfMissing, json, patch } from './b-common';

const ID = 'c2.cluster-upgrade';
const WHO = 'platform-admin';
const FROM = 'v1.34';
const TO = 'v1.35';
/** The patch versions the charts pin for a minor (golden 04: v1.34 → KamajiControlPlane v1.34.9, v1.35 → MachineDeployment v1.35.6). */
const FROM_FULL = 'v1.34.9';
const TO_FULL = 'v1.35.6';
const POOL = 'front-workers';
/** Golden 04, line 3: the tenant of the recording had 30 CPU, 40Gi and 150Gi for its cluster. */
const CLUSTER_QUOTA = { cpu: '30', memory: '40Gi', storage: '150Gi' };

const FRONT = `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: front
  namespace: ${NORDLINE}
spec:
  version: ${FROM}
  controlPlane:
    replicas: 2
`;
const WORKERS = `apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: ${POOL}
  namespace: ${NORDLINE}
spec:
  cluster: front
  version: ${FROM}
  minReplicas: 1
  maxReplicas: 2
  instanceType: u1.medium
`;

const CP_PATCH = `kubectl patch kubernetes -n ${NORDLINE} front --type merge -p '{"spec":{"version":"${TO}"}}'`;
const POOL_PATCH = `kubectl patch kubernetesnodes -n ${NORDLINE} ${POOL} --type merge -p '{"spec":{"version":"${TO}"}}'`;
const WATCH = `kubectl get kamajicontrolplane,machinedeployment,machine -n ${NORDLINE}`;
/** The machines followed as they change: started before the pool's patch, it prints every phase of both machines. */
const WATCH_MACHINES = `kubectl get machine -n ${NORDLINE} -w`;
/** The history afterwards: the events Cluster API records about the MachineDeployment, its MachineSets and Machines (tenantk8s/controller.ts capiEvent). */
const EVENTS = `kubectl get events -n ${NORDLINE} --sort-by=.lastTimestamp`;

const front = (c: CozyFacts): TenantClusterFact | undefined => (c.clusters ?? []).find((x) => x.name === 'front' && x.ns === NORDLINE);
const pool = (c: CozyFacts) => front(c)?.versions?.pools.find((p) => p.name === POOL);
const release = (c: CozyFacts, name: string) => c.releases.find((r) => r.ns === NORDLINE && r.name === name);
const refusal = (c: CozyFacts, name: string) => { const r = release(c, name); return r?.ready?.status === 'False' ? r.ready.message ?? '' : ''; };

/** The control plane runs v1.35.6 and is ready. */
const cpDone = (c: CozyFacts) => { const v = front(c)?.versions; return !!v && v.app === TO && v.controlPlane === TO_FULL && v.controlPlaneReady; };

/**
 * The pool's rollout as the machine history recorded it: a machine on the
 * new version became Running before the last machine on the old version
 * went, and that new machine came after the control plane was ready.
 */
function surge(c: CozyFacts, cpAt: number): boolean {
  const ms = (front(c)?.machines ?? []).filter((m) => m.pool === `kubernetes-front-${POOL.replace(/^front-/, '')}`);
  const fresh = ms.filter((m) => m.version === TO_FULL && m.running !== undefined && m.created >= cpAt);
  const old = ms.filter((m) => m.version === FROM_FULL);
  return fresh.length > 0 && old.length > 0 && old.every((o) => o.deleted !== undefined && fresh.some((n) => n.running! <= o.deleted!));
}

export const clusterUpgradeLab: CozyLab = {
  id: ID,
  title: bi('Обновить кластер клиента', 'Upgrade a customer’s cluster'),
  intro: bi(
    'Кластер `front` клиента Nordline работает на Kubernetes v1.34, и клиент просит перейти на v1.35. Вы обновите сначала control plane, затем группу рабочих узлов и по истории машин покажете, что новый узел вошёл в кластер раньше, чем ушёл старый.',
    'Nordline’s cluster `front` runs Kubernetes v1.34, and the customer asks to move to v1.35. You will upgrade the control plane first, then the worker node group, and show from the machine history that the new node came up before the old one left.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: TREE,
  async setup(p) {
    const reached = new Set(p.reached);
    // The platform team gave Nordline the quota of golden 04 for its cluster (the drain lab of module 10 takes it back).
    const nordline = await json(p, 'tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'nordline');
    if (String(nordline?.spec?.resourceQuotas?.cpu) !== CLUSTER_QUOTA.cpu) await patch(p, ['tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'nordline'], { spec: { resourceQuotas: CLUSTER_QUOTA } });
    // Machines of other labs in Nordline would take the cluster's room: they go, and the learner is told.
    const vms = (await json(p, 'vminstances.apps.cozystack.io', '-n', NORDLINE))?.items ?? [];
    for (const vm of vms) await p.kubectl(['delete', 'vminstances.apps.cozystack.io', '-n', NORDLINE, vm.metadata.name, '--wait=false']);
    if (vms.length) p.notice(bi(`Подготовка удалила машины Nordline из прошлых лабораторных (${vms.map((v: { metadata: { name: string } }) => v.metadata.name).join(', ')}), чтобы кластеру хватило квоты.`, `The preparation deleted Nordline’s machines of earlier labs (${vms.map((v: { metadata: { name: string } }) => v.metadata.name).join(', ')}) so that the cluster has room in the quota.`));
    if (!reached.has('cp')) {
      // A cluster that is not on v1.34 at a fresh start is ordered again: Kamaji does not go back a minor.
      const app = await json(p, 'kubernetes.apps.cozystack.io', '-n', NORDLINE, 'front');
      if (app && app.spec?.version !== FROM) {
        await p.kubectl(['delete', 'kubernetesnodes.apps.cozystack.io', '-n', NORDLINE, POOL, '--ignore-not-found']);
        await p.kubectl(['delete', 'kubernetes.apps.cozystack.io', '-n', NORDLINE, 'front']);
        await p.until(bi('старый кластер front удалён', 'the old cluster front is deleted'), async () => !(await json(p, 'kubernetes.apps.cozystack.io', '-n', NORDLINE, 'front')), 600_000);
        p.notice(bi('Подготовка заказала кластер front заново на v1.34, потому что он уже был на другой версии.', 'The preparation ordered the cluster front again on v1.34, because it was on another version.'));
      }
      await createIfMissing(p, FRONT);
      await createIfMissing(p, WORKERS);
      const nodes = await json(p, 'kubernetesnodes.apps.cozystack.io', '-n', NORDLINE, POOL);
      if (nodes && nodes.spec?.version !== FROM) await patch(p, ['kubernetesnodes.apps.cozystack.io', '-n', NORDLINE, POOL], { spec: { version: FROM } });
    }
    await p.until(bi('кластер front и его узел готовы', 'the cluster front and its node are ready'), async () => {
      const kcp = await json(p, 'kamajicontrolplane', '-n', NORDLINE, 'kubernetes-front');
      const md = await json(p, 'machinedeployment', '-n', NORDLINE, `kubernetes-${POOL}`);
      return !!kcp?.status?.ready && (md?.status?.readyReplicas ?? 0) >= 1;
    }, 1_200_000);
  },
  sample: {
    command: `kubectl get kamajicontrolplane,machinedeployment -n ${NORDLINE}`,
    output: `NAME                                                                VERSION   INITIALIZED   READY   AGE\nkamajicontrolplane.controlplane.cluster.x-k8s.io/kubernetes-front   v1.34.9   true          true    7m11s\n\nNAME                                                          CLUSTER            AVAILABLE   DESIRED   CURRENT   READY   AVAILABLE   UP-TO-DATE   PHASE     AGE     VERSION\nmachinedeployment.cluster.x-k8s.io/kubernetes-front-workers   kubernetes-front   True        1         1         1       1           1            Running   7m11s   v1.34.9`,
  },
  parts: [
    {
      id: 'control-plane',
      title: bi('Сначала control plane', 'The control plane first'),
      minutes: '0–12',
      body: [
        bi(
          'Посмотрите, на каких версиях сейчас control plane и группа узлов, командой `' + WATCH + '`. Рабочий узел не может работать на версии новее, чем API-сервер его кластера, поэтому сначала обновляют control plane, потом группу узлов, а версию control plane меняют на одну минорную версию за шаг: с v1.34 на v1.35, не пропуская ни одной. В поле `spec.version` приложения Kubernetes пишут только минорную версию, а полную версию выбирает чарт. Обновите control plane командой `' + CP_PATCH + '` и дождитесь, когда KamajiControlPlane покажет `' + TO_FULL + '`, а приложение `front` снова станет готовым.',
          'See which versions the control plane and the node group run now with `' + WATCH + '`. A worker may not run a newer version than its cluster’s API server, so the upgrade order is the control plane first, then the node group, and the control plane goes up one minor version per step: from v1.34 to v1.35, never skipping one. The `spec.version` field of a Kubernetes application takes only the minor version; the chart picks the exact one. Upgrade the control plane with `' + CP_PATCH + '` and wait until the KamajiControlPlane shows `' + TO_FULL + '` and the application `front` is ready again.',
        ),
      ],
      goals: [
        {
          id: 'cp',
          text: bi('Control plane кластера front работает на v1.35.6 и готов', 'The control plane of front runs v1.35.6 and is ready'),
          hint: bi('Наберите `' + CP_PATCH + '`, затем следите за `' + WATCH + '`.', 'Type `' + CP_PATCH + '`, then watch `' + WATCH + '`.'),
          check: (f) => cpDone(f.c),
          why: (f) => {
            const m = refusal(f.c, 'kubernetes-front');
            if (/value must be one of/.test(m)) return bi(`Helm отклонил значения по схеме чарта, и HelmRelease кластера показывает ошибку: «${m}». API-сервер принял полную версию, но схема чарта знает только минорные. Запишите в \`spec.version\` значение \`${TO}\`.`, `Helm rejected the values against the chart’s schema, and the cluster’s HelmRelease shows the error: “${m}”. The API server accepted the full version, but the chart’s schema accepts only minor versions. Put \`${TO}\` into \`spec.version\`.`);
            const v = front(f.c)?.versions;
            // Golden stand-c2-2026-12-24/04:93–95: the KamajiControlPlane stays ready on the new version, the application
            // is not ready yet and the API server still answers the old one (r04 ФАК m8-10/10).
            if (v?.app === TO && v.controlPlane === TO_FULL && !v.controlPlaneReady) return bi(`Control plane обновляется: KamajiControlPlane уже на \`${TO_FULL}\`, но приложение \`front\` ещё не готово, и API-сервер кластера может отвечать прежней версией. Дождитесь готовности приложения.`, `The control plane is upgrading: the KamajiControlPlane is on \`${TO_FULL}\` already, but the application \`front\` is not ready yet, and the cluster’s API server may still answer the old version. Wait until the application is ready.`);
            return undefined;
          },
        },
      ],
    },
    {
      id: 'pool',
      title: bi('Потом группа узлов', 'Then the node group'),
      minutes: '12–30',
      body: [
        bi(
          'Теперь обновите группу узлов командой `' + POOL_PATCH + '`. Cluster API заменяет машины по одной: сначала создаёт машину на новой версии, ждёт, пока её узел станет Ready, и только потом выводит старый узел из работы и удаляет его машину. Новая и старая машины существуют вместе недолго, поэтому сразу после патча запустите `' + WATCH_MACHINES + '`: эта команда печатает каждую смену фазы обеих машин, пока вы не остановите её клавишами Ctrl+C. Историю можно прочесть и после, в событиях пространства имён командой `' + EVENTS + '`: Cluster API записывает, когда создал новую MachineSet и её машину, когда уменьшил старую MachineSet, вывел старый узел из работы и удалил его машину. Когда старая машина уйдёт, проверьте версии узлов внутри кластера командой `kubectl get nodes` с kubeconfig кластера front.',
          'Now upgrade the node group with `' + POOL_PATCH + '`. Cluster API replaces machines one at a time: it creates a machine on the new version first, waits until its node is Ready, and only then cordons and drains the old node and deletes its machine. The new and the old machine exist side by side only for a short time, so start `' + WATCH_MACHINES + '` right after the patch: it prints every phase change of both machines until you stop it with Ctrl+C. The history can also be read afterwards in the namespace’s events with `' + EVENTS + '`: Cluster API records when it created the new MachineSet and its machine, when it scaled the old MachineSet down, drained the old node and deleted its machine. When the old machine is gone, check the node versions inside the cluster with `kubectl get nodes` and the cluster front’s kubeconfig.',
        ),
      ],
      goals: [
        {
          id: 'pool',
          text: bi('Группа узлов обновлена после control plane: новый узел вошёл в кластер раньше, чем ушёл старый', 'The node group is upgraded after the control plane: the new node joined the cluster before the old one left'),
          hint: bi('Когда control plane стал готов, наберите `' + POOL_PATCH + '` и сразу после него `' + WATCH_MACHINES + '`. Если машины уже сменились, их историю покажут события: `' + EVENTS + '`.', 'Once the control plane is ready, type `' + POOL_PATCH + '` and right after it `' + WATCH_MACHINES + '`. If the machines have already changed, the events show their history: `' + EVENTS + '`.'),
          check: (f) => {
            const cpAt = f.done.get('cp');
            const p = pool(f.c);
            return cpAt !== undefined && p?.version === TO && p.machineDeployment === TO_FULL && surge(f.c, cpAt);
          },
          why: (f) => {
            const m = refusal(f.c, `kubernetes-nodes-${POOL}`);
            if (/is ahead of parent cluster/.test(m)) return bi(`Шаблон чарта группы узлов остановил обновление, и HelmRelease группы узлов показывает ошибку: «${m}». Сначала обновите control plane, затем группу узлов.`, `The node group chart’s template stopped the upgrade, and the node group’s HelmRelease shows the error: “${m}”. Upgrade the control plane first, then the node group.`);
            if (/value must be one of/.test(m)) return bi(`Helm отклонил значения по схеме чарта, и HelmRelease группы узлов показывает ошибку: «${m}». В \`spec.version\` пишут минорную версию \`${TO}\`.`, `Helm rejected the values against the chart’s schema, and the node group’s HelmRelease shows the error: “${m}”. \`spec.version\` takes the minor version \`${TO}\`.`);
            return undefined;
          },
        },
        {
          id: 'nodes',
          text: bi('Все узлы кластера front работают на v1.35.6', 'Every node of front runs v1.35.6'),
          hint: bi('Дождитесь, когда старая машина уйдёт, и посмотрите версии узлов внутри кластера front, подключившись к нему по его kubeconfig.', 'Wait until the old machine is gone and look at the node versions inside the cluster front, connecting to it with its kubeconfig.'),
          check: (f) => {
            const n = front(f.c)?.nodes ?? [];
            return f.done.has('pool') && n.length > 0 && n.every((x) => x.ready && x.version === TO_FULL);
          },
        },
      ],
    },
  ],
};
