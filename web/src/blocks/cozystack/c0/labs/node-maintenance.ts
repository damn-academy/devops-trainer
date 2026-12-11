// Lab 6 «Обслуживание и отказ узла» (module 6): drain the node the VM runs
// on (the VM live-migrates), uncordon it, power off the node with the
// Postgres primary (CloudNativePG fails over), power it on again.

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
    'Вы выведете на обслуживание узел, на котором работает машина, и увидите, как она переезжает живой миграцией, а потом выключите узел с основным экземпляром Postgres и увидите, как CloudNativePG делает основной реплику. Лабораторная сама готовит базу orders и машину demo, если их ещё нет.',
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
          'Лабораторная работает от имени администратора платформы, потому что узлами управляет он, а не тенант. Сначала дождитесь, пока база и машина будут готовы, и найдите узел машины: `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`, столбец NODENAME. Запомните возраст машины: после переезда он не сбросится.',
          'The lab acts as the platform administrator, because nodes are managed by the administrator, not by a tenant. First wait until the database and the machine are ready and find the machine\'s node: `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`, the NODENAME column. Note the machine\'s age: it will not reset after the move.',
        ),
        bi(
          'Выведите этот узел на обслуживание командой `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`, подставив имя своего узла. Drain закрывает узел для новых подов и выселяет с него поды. Под машины защищён бюджетом прерываний, и drain повторяет попытку, пока KubeVirt переносит машину на другой узел; основной экземпляр базы сначала передаёт роль реплике. Пока drain работает, переезд виден на панели серверов, а когда команда закончится, проверьте машину командой `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`.',
          'Drain that node with `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`, putting in the name of your node. Drain closes the node to new pods and evicts the pods on it. The machine\'s pod is protected by a disruption budget, so drain keeps retrying while KubeVirt moves the machine to another node; the database primary first hands its role to the replica. While drain runs, the servers panel shows the move, and once the command finishes, check the machine with `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`.',
        ),
        bi(
          'Когда работы на узле закончены, верните его командой `kubectl uncordon srv1`. Экземпляр базы, том которого лежит на этом узле, вернётся на него и догонит основной.',
          'Once the work on the node is done, return it with `kubectl uncordon srv1`. The database instance whose volume lives on that node comes back to it and catches up with the primary.',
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
          'Плановое обслуживание даёт платформе время, а отказ — нет. Найдите основной экземпляр базы: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy`, столбец PRIMARY, и его узел командой `kubectl get pods -n tenant-academy -o wide`. Выключите этот узел кнопкой на панели серверов или командой `node fail srv2`, подставив свой узел.',
          'Planned maintenance gives the platform time, a failure does not. Find the database primary: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy`, the PRIMARY column, and its node with `kubectl get pods -n tenant-academy -o wide`. Power that node off with the button on the servers panel or with `node fail srv2`, putting in your node.',
        ),
        bi(
          'Выключенный узел перестаёт отправлять сигналы, и примерно через 40 секунд Kubernetes помечает его NotReady. CloudNativePG видит, что основной экземпляр недоступен, и делает основной реплику на другом узле; Service `postgres-orders-rw` начинает вести на неё. Следите командой `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`. Когда основной сменился, включите узел той же кнопкой или командой `node recover srv2`.',
          'A powered-off node stops sending heartbeats, and about 40 seconds later Kubernetes marks it NotReady. CloudNativePG sees that the primary is unreachable and promotes the replica on another node; the Service `postgres-orders-rw` starts leading to it. Follow it with `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`. Once the primary has changed, power the node on with the same button or with `node recover srv2`.',
        ),
      ],
      goals: [
        {
          id: 'failover',
          text: bi('Узел основного экземпляра выключен, основным стала реплика, приложение Ready', 'The primary\'s node is off, the replica became the primary, the application is Ready'),
          hint: bi('Найдите узел основного экземпляра и наберите `node fail <узел>`.', 'Find the primary\'s node and type `node fail <node>`.'),
          check: (f) => {
            const p = f.c.postgres.find((x) => x.name === 'orders' && x.ns === NS);
            const off = f.c.nodes.filter((n) => n.off).map((n) => n.name);
            return !!p && off.length > 0 && p.failovers >= 1 && !!p.primaryNode && !off.includes(p.primaryNode) && isTrue(app(f.c, 'Postgres', 'orders'));
          },
        },
        {
          id: 'recovered',
          text: bi('Узел включён, все три узла Ready', 'The node is powered on, all three nodes are Ready'),
          hint: bi('Нажмите кнопку включения на панели серверов или наберите `node recover <узел>`.', 'Press the power button on the servers panel or type `node recover <node>`.'),
          check: (f) => f.done.has('failover') && allNodesReady(f.c),
        },
      ],
    },
  ],
};
