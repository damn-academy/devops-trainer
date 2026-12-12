// Lab 6 «Обслуживание и отказ узла» (module 6): drain the node the VM runs
// on (the VM live-migrates), uncordon it, power off the node with the
// Postgres primary (CloudNativePG fails over; the instance on the `local`
// volume waits for its node, so the cluster shows 1 of 2 ready until the
// node is back, and the application stays Ready: its Ready follows the
// HelmRelease), power it on again.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_ORDERS, TENANT_ACADEMY, VM_DISK_CIRROS, VM_INSTANCE_DEMO, allNodesReady, app, isTrue, livePods } from './common';

const demo = (c: CozyFacts) => c.vms.find((v) => v.name === 'demo' && v.ns === NS);
/** The node the machine ran on when the lab saw it first. */
const firstNode = (c: CozyFacts) => demo(c)?.nodesSeen[0];

export const nodeMaintenance: CozyLab = {
  id: 'c0.node-maintenance',
  title: bi('Обслуживание и отказ узла', 'Node maintenance and node failure'),
  intro: bi(
    'Вы выведете на обслуживание узел, на котором работает машина, и увидите, как она переезжает живой миграцией, а потом выключите узел с основным экземпляром Postgres и увидите, как CloudNativePG назначает реплику основным экземпляром. Лабораторная сама готовит базу orders и машину demo, если их ещё нет.',
    'You will drain the node a virtual machine runs on and watch it move by live migration, then power off the node with the Postgres primary and watch CloudNativePG promote the replica. The lab prepares the database orders and the machine demo itself if they are not there yet.',
  ),
  identity: 'platform-admin',
  prepare: [TENANT_ACADEMY, POSTGRES_ORDERS, VM_DISK_CIRROS, VM_INSTANCE_DEMO],
  sample: {
    command: 'kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide',
    output: 'NAME                                   READY   STATUS    RESTARTS   AGE     IP             NODE      NOMINATED NODE   READINESS GATES\nvirt-launcher-vm-instance-demo-mn9zh   1/1     Running   0          5m15s   10.244.0.140   cozy-01   <none>           1/1',
  },
  parts: [
    {
      id: 'drain',
      title: bi('Плановое обслуживание', 'Planned maintenance'),
      minutes: '0–20',
      body: [
        bi(
          'Лабораторная работает от имени администратора платформы, потому что узлами управляет он, а не тенант. Сначала дождитесь, пока база и машина будут готовы, и найдите узел машины: `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`, столбец NODENAME. Запомните возраст машины и её адрес в столбце IP: после переезда ни то, ни другое не изменится.',
          'The lab acts as the platform administrator, because nodes are managed by the administrator, not by a tenant. First wait until the database and the machine are ready and find the machine\'s node: `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`, the NODENAME column. Note the machine\'s age and its address in the IP column: neither changes after the move.',
        ),
        bi(
          'Выведите этот узел на обслуживание командой `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`, подставив вместо `srv1` имя своего узла. Команда drain закрывает узел для новых подов и выселяет с него поды. Под машины защищён бюджетом прерываний (PodDisruptionBudget), то есть объектом, который запрещает выселять под, пока его работу некому принять. Поэтому drain повторяет попытку, пока KubeVirt переносит машину на другой узел. Если на узле работает основной экземпляр базы, он сначала передаёт роль реплике. Пока drain работает, переезд виден на панели серверов, а когда команда закончится, проверьте машину командой `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`.',
          'Drain that node with `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`, with your node\'s name in place of `srv1`. The drain command closes the node to new pods and evicts the pods on it. The machine\'s pod is protected by a PodDisruptionBudget, an object that forbids evicting a pod while nothing can take over its work. So drain keeps retrying while KubeVirt moves the machine to another node. If the database primary runs on the node, it first hands its role to the replica. While drain runs, the Servers panel shows the move, and once the command finishes, check the machine with `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`.',
        ),
        bi(
          'Экземпляр базы, том которого лежит на этом узле, переехать не может: том класса `local` есть только на одном сервере, поэтому под экземпляра ждёт, пока узел снова откроется. Когда работы на узле закончены, верните его командой `kubectl uncordon srv1`. Экземпляр запустится на нём снова и получит от основного экземпляра все изменения, которые пропустил.',
          'The database instance whose volume sits on that node cannot move: a `local` volume exists on one server only, so the instance\'s pod waits until the node opens again. Once the work on the node is done, return it with `kubectl uncordon srv1`. The instance starts on it again and receives from the primary every change it missed.',
        ),
      ],
      goals: [
        {
          id: 'drained',
          text: bi('Узел машины закрыт для подов, и подов тенанта на нём не осталось', 'The machine\'s node is closed to pods, and no tenant pods are left on it'),
          hint: bi('Наберите `kubectl drain <узел> --ignore-daemonsets --delete-emptydir-data` с узлом машины.', 'Type `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data` with the machine\'s node.'),
          check: (f) => {
            const n = firstNode(f.c);
            return !!n && !!f.c.nodes.find((x) => x.name === n && x.unschedulable) && !livePods(f.c).some((p) => p.ns === NS && p.node === n);
          },
        },
        {
          id: 'migrated',
          text: bi('Машина переехала живой миграцией и не останавливалась', 'The machine moved by live migration and never stopped'),
          hint: bi('Наберите `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` и сравните NODENAME с прежним.', 'Type `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` and compare NODENAME with the earlier one.'),
          check: (f) => {
            const v = demo(f.c);
            return !!v && v.migrations >= 1 && v.phase === 'Running' && v.node !== v.nodesSeen[0] && !v.interrupted;
          },
        },
        {
          id: 'uncordoned',
          text: bi('Узел возвращён в работу', 'The node is back in service'),
          hint: bi('Наберите `kubectl uncordon <узел>`.', 'Type `kubectl uncordon <node>`.'),
          check: (f) => f.done.has('drained') && f.c.nodes.length === 3 && f.c.nodes.every((n) => !n.unschedulable),
        },
      ],
    },
    {
      id: 'failure',
      title: bi('Отказ узла', 'A node failure'),
      minutes: '20–40',
      body: [
        bi(
          'Плановое обслуживание даёт платформе время, а отказ — нет. Найдите основной экземпляр базы: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy`, столбец PRIMARY, и его узел командой `kubectl get pods -n tenant-academy -o wide`. Выключите этот узел кнопкой «Выключить» на панели серверов или командой `node fail srv2`, подставив вместо `srv2` свой узел.',
          'Planned maintenance gives the platform time, a failure does not. Find the database primary: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy`, the PRIMARY column, and its node with `kubectl get pods -n tenant-academy -o wide`. Power that node off with the Power off button on the Servers panel or with `node fail srv2`, with your node\'s name in place of `srv2`.',
        ),
        bi(
          'Выключенный узел перестаёт сообщать API-серверу, что работает, и меньше чем через минуту Kubernetes помечает его NotReady. CloudNativePG видит, что основной экземпляр недоступен, и назначает основным экземпляром реплику на другом узле, а Service `postgres-orders-rw` теперь указывает на неё. Следите за этим командой `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`. Второй экземпляр на другом узле оператор не создаёт, потому что его том класса `local` остался на выключенном сервере, и до возвращения узла в столбце READY будет один экземпляр из двух. Приложение `orders` при этом остаётся Ready: его условие Ready повторяет HelmRelease, а чарт никто не переустанавливал. WorkloadsReady тоже остаётся True, потому что WorkloadMonitor базы считает её работающей, пока готов хотя бы один экземпляр. Когда основной экземпляр сменился, включите узел кнопкой «Включить» или командой `node recover srv2`.',
          'A powered-off node stops telling the API server that it works, and in less than a minute Kubernetes marks it NotReady. CloudNativePG sees that the primary is unreachable and promotes the replica on another node, and the Service `postgres-orders-rw` now points to it. Follow this with `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`. The operator does not create the second instance on another node, because its `local` volume stayed on the powered-off server, so the READY column shows one of the two instances until the node is back. The application `orders` stays Ready meanwhile: its Ready condition follows the HelmRelease, and nobody reinstalled the chart. WorkloadsReady stays True as well, because the database\'s WorkloadMonitor counts it as working while at least one instance is ready. Once the primary has changed, power the node on with the Power on button or with `node recover srv2`.',
        ),
        bi(
          'Если на выключенном узле работала машина, KubeVirt не переносит её на другой узел. Её под virt-launcher остаётся привязан к этому узлу: через 300\u00a0с Kubernetes помечает его Terminating, но удалить под не может, пока узел молчит, потому что никто не подтвердил, что машина на нём остановлена. Поэтому машина ждёт свой узел и возвращается вместе с ним, с тем же именем и тем же IP-адресом.',
          'If a machine ran on the powered-off node, KubeVirt does not move it to another node. Its virt-launcher pod stays bound to that node: after 300 s Kubernetes marks the pod Terminating, but cannot delete it while the node is silent, because nobody has confirmed that the machine on it has stopped. So the machine waits for its node and comes back with it, with the same name and the same IP address.',
        ),
      ],
      goals: [
        {
          id: 'failover',
          text: bi('Узел основного экземпляра выключен, основным экземпляром стала реплика, а приложение осталось Ready', 'The primary\'s node is off, the replica became the primary, and the application stayed Ready'),
          hint: bi('Найдите узел основного экземпляра и наберите `node fail <узел>`.', 'Find the primary\'s node and type `node fail <node>`.'),
          check: (f) => {
            const p = f.c.postgres.find((x) => x.name === 'orders' && x.ns === NS);
            const off = f.c.nodes.filter((n) => n.off).map((n) => n.name);
            return !!p && off.length > 0 && p.failovers >= 1 && !!p.primaryNode && !off.includes(p.primaryNode) && isTrue(app(f.c, 'Postgres', 'orders')) && isTrue(app(f.c, 'Postgres', 'orders'), 'workloadsReady');
          },
        },
        {
          id: 'recovered',
          text: bi('Узел включён, все три узла Ready, и оба экземпляра базы снова готовы', 'The node is powered on, all three nodes are Ready, and both database instances are ready again'),
          hint: bi('Нажмите кнопку «Включить» на панели серверов или наберите `node recover <узел>`.', 'Press the Power on button on the Servers panel or type `node recover <node>`.'),
          check: (f) => f.done.has('failover') && allNodesReady(f.c) && (f.c.postgres.find((x) => x.name === 'orders' && x.ns === NS)?.readyInstances ?? 0) >= 2,
        },
      ],
    },
  ],
};
