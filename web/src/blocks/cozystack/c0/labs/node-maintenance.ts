// Lab 6 «Обслуживание и отказ узла» (module 6): drain the node the VM runs
// on (the VM live-migrates), uncordon it, power off the node with the
// Postgres primary (CloudNativePG fails over; the instance on the `local`
// volume waits for its node, so the cluster shows 1 of 2 ready until the
// node is back, and the application stays Ready: its Ready follows the
// HelmRelease), power it on again.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { LAB4B_DATABASES, NS, POSTGRES_ORDERS, TENANT_ACADEMY, VM_DISK_CIRROS, VM_INSTANCE_DEMO, allNodesReady, app, clearForQuota, clearedNotice, isTrue, livePods } from './common';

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
  // A live migration runs the target pod beside the source, so for a while the machine takes its
  // quota twice. With demo2 of lab 5 and the databases of lab 4b in the tenant the target pod did not
  // fit, the migration waited and drain with it (persona round 24.12.2026): they go before part 1.
  setup: async (s) => {
    if (s.reached.length) return;
    const removed = await clearForQuota(s, [...LAB4B_DATABASES, ['vminstances', 'demo2', 'VMInstance demo2'], ['vmdisks', 'cirros2', 'VMDisk cirros2']]);
    if (removed.length) s.notice(clearedNotice(removed, 'чтобы в квоте хватило места для второго пода машины на время живой миграции', 'so that the quota has room for the machine’s second pod during the live migration'));
  },
  sample: {
    command: 'kubectl get pods -n tenant-academy -l kubevirt.io=virt-launcher -o wide',
    output: 'NAME                                   READY   STATUS    RESTARTS   AGE     IP             NODE      NOMINATED NODE   READINESS GATES\nvirt-launcher-vm-instance-demo-mn9zh   1/1     Running   0          5m15s   10.244.0.140   srv1      <none>           1/1',
  },
  parts: [
    {
      id: 'drain',
      title: bi('Плановое обслуживание', 'Planned maintenance'),
      minutes: '0–15',
      body: [
        bi(
          'Лабораторная работает от имени администратора платформы, потому что узлами управляет он, а не тенант. Сначала дождитесь, пока база и машина будут готовы, и найдите узел машины `demo`: команда `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` показывает его в столбце NODENAME строки `vm-instance-demo`. Запомните возраст машины и её адрес в столбце IP: после переезда ни то, ни другое не изменится.',
          'The lab acts as the platform administrator, because nodes are managed by the administrator, not by a tenant. First wait until the database and the machine are ready and find the node of the `demo` machine: `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy` shows it in the NODENAME column of the `vm-instance-demo` row. Note the machine’s age and its address in the IP column: neither changes after the move.',
        ),
        bi(
          'Выведите этот узел на обслуживание командой `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`, подставив вместо `srv1` имя своего узла. Команда drain закрывает узел для новых подов и выселяет с него поды. Флаг `--ignore-daemonsets` разрешает ей оставить на узле поды DaemonSet, например агенты сети и хранилища, которые всё равно работают на каждом узле. Флаг `--delete-emptydir-data` разрешает выселять поды с томами emptyDir, содержимое которых при этом стирается; такой том есть у пода virt-launcher, и без флага drain откажется выселять машину. Под машины KubeVirt не даёт выселить: его вебхук `virt-launcher-eviction-interceptor.kubevirt.io` отклоняет запрос и вместо выселения начинает перенос машины на другой узел. Поэтому drain печатает строку `evicting pod` и раз в пять секунд повторяет попытку с сообщением `will retry after 5s` и ответом вебхука `Evacuation in progress`, пока KubeVirt переносит машину. На время переезда у машины работают два пода virt-launcher, старый и новый, и оба занимают место в квоте тенанта; лабораторная заранее освободила для этого место, но если его не хватит, переезд будет ждать, а в событиях тенанта появится предупреждение FailedCreate со словами `exceeded quota`. Объект миграции при этом остаётся в фазе Pending с условием `migrationRejectedByResourceQuota` и не исчезает, даже когда drain закончился по тайм-ауту: переезд продолжится сам, как только в квоте появится место. Если на узле работает основной экземпляр базы, он сначала передаёт роль реплике. Пока drain работает, переезд виден на панели серверов, а когда команда закончится, проверьте машину командой `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`.',
          'Drain that node with `kubectl drain srv1 --ignore-daemonsets --delete-emptydir-data`, with your node’s name in place of `srv1`. The drain command closes the node to new pods and evicts the pods on it. The `--ignore-daemonsets` flag lets it leave DaemonSet pods on the node, such as the network and storage agents that run on every node anyway. The `--delete-emptydir-data` flag lets it evict pods with emptyDir volumes, whose content is erased; the virt-launcher pod has such a volume, and without the flag drain will not evict the machine. KubeVirt does not let the machine’s pod be evicted: its webhook `virt-launcher-eviction-interceptor.kubevirt.io` denies the request and starts moving the machine to another node instead. So drain prints an `evicting pod` line and retries every five seconds with the message `will retry after 5s` and the webhook’s response `Evacuation in progress` while KubeVirt moves the machine. During the move the machine has two virt-launcher pods, the old one and the new one, and both take room in the tenant’s quota; the lab made room for this beforehand, but if there is not enough, the move waits, and the tenant’s events show a FailedCreate warning with the words `exceeded quota`. The migration object then stays in the Pending phase with the condition `migrationRejectedByResourceQuota` and does not go away even when drain has ended on a timeout: the move goes on by itself as soon as the quota has room. If the database primary runs on the node, it first hands its role to the replica. While drain runs, the Servers panel shows the move, and once the command finishes, check the machine with `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`.',
        ),
        bi(
          'Экземпляр базы, том которого лежит на этом узле, переехать не может: том класса `local` есть только на одном сервере, поэтому под экземпляра ждёт, пока узел снова откроется. Когда работы на узле закончены, верните его командой `kubectl uncordon srv1`. Экземпляр запустится на нём снова и получит от основного экземпляра все изменения, которые пропустил.',
          'The database instance whose volume sits on that node cannot move: a `local` volume exists on one server only, so the instance’s pod waits until the node opens again. Once the work on the node is done, return it with `kubectl uncordon srv1`. The instance starts on it again and receives from the primary every change it missed.',
        ),
      ],
      goals: [
        {
          id: 'drained',
          text: bi('Узел машины demo закрыт для подов, и подов тенанта на нём не осталось', 'The node of the `demo` machine is closed to pods, and no tenant pods are left on it'),
          hint: bi('Узел машины `demo` показывает столбец NODENAME строки `vm-instance-demo`; наберите `kubectl drain <узел> --ignore-daemonsets --delete-emptydir-data` с этим узлом.', 'The node of the `demo` machine is in the NODENAME column of the `vm-instance-demo` row; type `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data` with that node.'),
          check: (f) => {
            const n = firstNode(f.c);
            return !!n && !!f.c.nodes.find((x) => x.name === n && x.unschedulable) && !livePods(f.c).some((p) => p.ns === NS && p.node === n);
          },
        },
        {
          id: 'migrated',
          text: bi('Машина demo переехала живой миграцией и не останавливалась', 'The `demo` machine moved by live migration and never stopped'),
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
      minutes: '15–30',
      body: [
        bi(
          'Плановое обслуживание даёт платформе время, а отказ — нет. Найдите основной экземпляр базы: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy`, столбец PRIMARY, и его узел командой `kubectl get pods -n tenant-academy -o wide`. Выключите этот узел кнопкой «Выключить» на панели серверов или командой `node fail srv2`, подставив вместо `srv2` свой узел.',
          'Planned maintenance gives the platform time, a failure does not. Find the database primary: `kubectl get clusters.postgresql.cnpg.io -n tenant-academy`, the PRIMARY column, and its node with `kubectl get pods -n tenant-academy -o wide`. Power that node off with the Power off button on the Servers panel or with `node fail srv2`, with your node’s name in place of `srv2`.',
        ),
        bi(
          'Выключенный узел перестаёт сообщать API-серверу, что работает, и меньше чем через минуту Kubernetes помечает его NotReady. CloudNativePG видит, что основной экземпляр недоступен, и примерно за двадцать секунд назначает основным экземпляром реплику на другом узле, а Service `postgres-orders-rw` теперь указывает на неё. Репликация в заказе по умолчанию асинхронная, поэтому транзакции, которые бывший основной экземпляр подтвердил, но не успел передать реплике, при отказе могут потеряться; синхронную репликацию включают в заказе полем `quorum`. Следите за этим командой `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`. Второй экземпляр на другом узле оператор не создаёт, потому что его том класса `local` остался на выключенном сервере, и до возвращения узла в столбце READY будет один экземпляр из двух. Приложение `orders` при этом остаётся Ready: его условие Ready повторяет HelmRelease, а чарт никто не переустанавливал. WorkloadsReady тоже остаётся True, потому что WorkloadMonitor базы считает её работающей, пока готов хотя бы один экземпляр. Когда основной экземпляр сменился, включите узел кнопкой «Включить» или командой `node recover srv2`.',
          'A powered-off node stops reporting to the API server, and in less than a minute Kubernetes marks it NotReady. CloudNativePG sees that the primary is unreachable and within about twenty seconds promotes the replica on another node, and the `postgres-orders-rw` Service now points to it. Replication in an order is asynchronous by default, so transactions the former primary confirmed but had not yet sent to the replica can be lost in a failure; synchronous replication is turned on with the `quorum` field of the order. Follow this with `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`. The operator does not create the second instance on another node, because its `local` volume stayed on the powered-off server, so the READY column shows one of the two instances until the node is back. The `orders` application stays Ready meanwhile: its Ready condition follows the HelmRelease, and nobody reinstalled the chart. WorkloadsReady stays True as well, because the database’s WorkloadMonitor counts it as working while at least one instance is ready. Once the primary has changed, power the node on with the Power on button or with `node recover srv2`.',
        ),
        bi(
          'Если на выключенном узле работала машина, KubeVirt не переносит её на другой узел. Её под virt-launcher остаётся привязан к этому узлу: через 300\u00a0с Kubernetes помечает его Terminating, но удалить под не может, пока узел не отвечает, потому что никто не подтвердил, что машина на нём остановлена. Поэтому машина ждёт свой узел. Когда узел включается, оказывается, что машина на нём остановилась вместе с сервером: KubeVirt завершает её прежний экземпляр и запускает машину заново, и скедулер может поставить её на любой узел. Имя и IP-адрес у машины остаются прежними, а возраст в выводе `kubectl get virtualmachineinstances.kubevirt.io` начинается заново, потому что гостевая система загрузилась ещё раз.',
          'If a machine ran on the powered-off node, KubeVirt does not move it to another node. Its virt-launcher pod stays bound to that node: after 300 s Kubernetes marks the pod Terminating, but cannot delete it while the node does not respond, because nobody has confirmed that the machine on it has stopped. So the machine waits for its node. Once the node is powered on, the machine turns out to have stopped together with the server: KubeVirt ends its old instance and starts the machine again, and the scheduler may place it on any node. The machine keeps its name and IP address, while its age in `kubectl get virtualmachineinstances.kubevirt.io` starts again, because the guest booted once more.',
        ),
      ],
      goals: [
        {
          id: 'failover',
          text: bi('Узел основного экземпляра выключен, основным экземпляром стала реплика, а приложение осталось Ready', 'The primary’s node is off, the replica became the primary, and the application stayed Ready'),
          hint: bi('Найдите узел основного экземпляра и наберите `node fail <узел>`.', 'Find the primary’s node and type `node fail <node>`.'),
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
    {
      id: 'own',
      title: bi('Обслуживание без подсказок', 'Maintenance without hints'),
      minutes: '30–40',
      body: [
        bi(
          'Последнюю задачу решите сами. Теперь обновить прошивку нужно на том узле, где машина `demo` работает сейчас. Проведите обслуживание целиком: освободите узел так, чтобы машина не остановилась, а потом верните его в работу, чтобы все три узла снова принимали поды и оба экземпляра базы были готовы. Команд в этой части нет: порядок действий подскажет первая подсказка, а команды покажет вторая.',
          'Solve the last task on your own. Now the firmware has to be updated on the node where the `demo` machine runs at the moment. Carry out the whole maintenance: clear the node so that the machine does not stop, then bring the node back so that all three nodes take pods again and both database instances are ready. This part has no commands: the first hint gives the order of steps, and the second shows the commands.',
        ),
      ],
      goals: [
        {
          id: 'own-drained',
          text: bi('Машина demo второй раз переехала живой миграцией и не останавливалась', 'The `demo` machine moved by live migration a second time and never stopped'),
          hint: bi('Сначала найдите узел, на котором машина работает сейчас, затем закройте его для подов и выселите с него поды так же, как в первой части.', 'First find the node the machine runs on now, then close it to pods and evict its pods as in the first part.'),
          answer: bi('Наберите `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`, возьмите узел из столбца NODENAME строки `vm-instance-demo` и наберите `kubectl drain <узел> --ignore-daemonsets --delete-emptydir-data`.', 'Type `kubectl get virtualmachineinstances.kubevirt.io -n tenant-academy`, take the node from the NODENAME column of the `vm-instance-demo` row and type `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data`.'),
          check: (f) => {
            const v = demo(f.c);
            // `interrupted` stays true for good if the machine shared the node powered off in the
            // failure part, so the second move is judged by the migration count alone. A machine that
            // stood on that node was started again, and its new VMI counts its migrations from zero:
            // the count of the VirtualMachine is the one that says «second» (persona round 24.12.2026).
            return f.done.has('recovered') && !!v && (v.vmMigrations ?? v.migrations) >= 2 && v.phase === 'Running' && f.c.nodes.some((n) => n.unschedulable);
          },
        },
        {
          id: 'own-back',
          text: bi('Узел возвращён в работу, все три узла открыты для подов, и оба экземпляра базы готовы', 'The node is back in service, all three nodes take pods, and both database instances are ready'),
          hint: bi('Откройте узел для подов той же командой, что и в первой части, и дождитесь, пока экземпляр базы на нём снова станет готов.', 'Open the node to pods with the same command as in the first part and wait until the database instance on it is ready again.'),
          answer: bi('Наберите `kubectl uncordon <узел>` и следите за базой командой `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`.', 'Type `kubectl uncordon <node>` and follow the database with `kubectl get clusters.postgresql.cnpg.io -n tenant-academy -w`.'),
          check: (f) => f.done.has('own-drained') && allNodesReady(f.c) && f.c.nodes.every((n) => !n.unschedulable) && (f.c.postgres.find((x) => x.name === 'orders' && x.ns === NS)?.readyInstances ?? 0) >= 2,
        },
      ],
    },
  ],
};
