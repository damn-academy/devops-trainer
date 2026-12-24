// cozy.x.cake — «Слоёный пирог»: the layers of a Cozystack installation as a
// stack. The story builds the stack from the bottom (servers, Talos Linux,
// the platform cluster, the platform services, Cozystack itself,
// the clients' applications), then two probes at the top test it: a client
// reads from its database (the data path) and a team orders a new database
// (the control path). Each "Stop a layer" switch stops one layer the way it
// stops in real life, and the stack shows what goes on above: a layer either
// stops (red), keeps running but can no longer be changed (amber, with a
// lock), keeps running but cannot be reached over the network (a dark lamp),
// or works. The point the model makes: stopping the control plane or
// Cozystack's API does not stop running databases and machines, it stops
// changes; stopping storage or the network stops the applications themselves.

import { bi, t, type Bi } from '../../../../../core/i18n';
import { h } from '../../../../../core/dom';
import type { Obj as Thing } from '../../../../../engine/scene';
import type { Ask, Brk, Card, Frame, Scene } from '../../../../deep/explainers/kit';

/** The state of a layer or of one of its parts. */
export type St = 'off' | 'ok' | 'frozen' | 'cut' | 'down';
export type LayerId = 'servers' | 'talos' | 'k8s' | 'services' | 'cozy' | 'apps';
export type PartId = 'cp' | 'kubelet' | 'storage' | 'network' | 'virt' | 'ops' | 'operator' | 'api' | 'console' | 'db' | 'vm' | 'cluster';
export type BreakId = 'power' | 'k8s' | 'storage' | 'network' | 'cozy';

export interface CakeState {
  layers: Record<LayerId, St>;
  parts: Record<PartId, St>;
  /** The two probes at the top: null while they are not shown yet. */
  read: boolean | null;
  order: boolean | null;
}

export const LAYERS: LayerId[] = ['servers', 'talos', 'k8s', 'services', 'cozy', 'apps'];
const PARTS_OF: Partial<Record<LayerId, PartId[]>> = {
  k8s: ['cp', 'kubelet'],
  services: ['storage', 'network', 'virt', 'ops'],
  cozy: ['operator', 'api', 'console'],
  apps: ['db', 'vm', 'cluster'],
};
/** Breaks in the order of the stack, bottom first. */
export const BREAKS: BreakId[] = ['power', 'k8s', 'storage', 'network', 'cozy'];

const RANK: Record<St, number> = { off: 0, ok: 1, frozen: 2, cut: 3, down: 4 };
const worst = (a: St, b: St): St => (RANK[a] >= RANK[b] ? a : b);

/** What one stopped layer does to every layer and part of the stack. */
function effect(b: BreakId): { layers: Partial<Record<LayerId, St>>; parts: Partial<Record<PartId, St>> } {
  switch (b) {
    case 'power':
      return {
        layers: { servers: 'down', talos: 'down', k8s: 'down', services: 'down', cozy: 'down', apps: 'down' },
        parts: { cp: 'down', kubelet: 'down', storage: 'down', network: 'down', virt: 'down', ops: 'down', operator: 'down', api: 'down', console: 'down', db: 'down', vm: 'down', cluster: 'down' },
      };
    case 'k8s':
      // Running pods and machines keep running without the API server, and the kubelets keep them running; nothing can change them, and everything that needs the API stops.
      return {
        layers: { k8s: 'down', services: 'frozen', cozy: 'down', apps: 'frozen' },
        parts: { cp: 'down', storage: 'frozen', network: 'frozen', virt: 'frozen', ops: 'down', operator: 'down', api: 'down', console: 'down', db: 'frozen', vm: 'frozen', cluster: 'frozen' },
      };
    case 'storage':
      // Replicated volumes suspend I/O: databases and machines with disks stop answering; the API and the console still accept orders.
      return {
        layers: { services: 'down', apps: 'down' },
        parts: { storage: 'down', db: 'down', vm: 'down', cluster: 'down' },
      };
    case 'network':
      // Open vSwitch, through which Kube-OVN passes pod packets, stops: pods keep running but lose the pod network, so the applications,
      // the console and cozystack-api run but cannot be reached. The control plane of the platform cluster runs on the host network and keeps answering.
      return {
        layers: { services: 'down', cozy: 'cut', apps: 'cut' },
        parts: { network: 'down', api: 'cut', console: 'cut', db: 'cut', vm: 'cut', cluster: 'cut' },
      };
    case 'cozy':
      // The platform's own control path stops; the databases and machines keep running, and their operators keep healing them.
      return {
        layers: { cozy: 'down', apps: 'frozen' },
        parts: { operator: 'down', api: 'down', console: 'down', db: 'frozen', vm: 'frozen', cluster: 'frozen' },
      };
  }
}

const allOk = (): CakeState => ({
  layers: { servers: 'ok', talos: 'ok', k8s: 'ok', services: 'ok', cozy: 'ok', apps: 'ok' },
  parts: { cp: 'ok', kubelet: 'ok', storage: 'ok', network: 'ok', virt: 'ok', ops: 'ok', operator: 'ok', api: 'ok', console: 'ok', db: 'ok', vm: 'ok', cluster: 'ok' },
  read: true,
  order: true,
});

/** The stack after the given breaks: the worst effect wins for every element. */
export function stopped(broken: Iterable<BreakId>): CakeState {
  const st = allOk();
  for (const b of broken) {
    const e = effect(b);
    for (const [k, v] of Object.entries(e.layers) as [LayerId, St][]) st.layers[k] = worst(st.layers[k], v);
    for (const [k, v] of Object.entries(e.parts) as [PartId, St][]) st.parts[k] = worst(st.parts[k], v);
  }
  // A client reads from its database while the database runs; a new order needs every part of the control path and a disk for the database.
  st.read = st.parts.db === 'ok' || st.parts.db === 'frozen';
  st.order = st.layers.k8s === 'ok' && st.parts.api === 'ok' && st.parts.operator === 'ok' && st.parts.ops === 'ok' && st.parts.storage === 'ok' && st.parts.network === 'ok';
  return st;
}

const NAMES: Record<LayerId, Bi> = {
  servers: bi('Серверы', 'Servers'),
  talos: bi('Talos Linux', 'Talos Linux'),
  k8s: bi('Кластер платформы', 'Platform cluster'),
  services: bi('Хранилище, сеть, виртуализация', 'Storage, networking, virtualization'),
  cozy: bi('Cozystack', 'Cozystack'),
  apps: bi('Приложения клиентов', 'Clients’ applications'),
};
const SUBS: Record<LayerId, Bi> = {
  servers: bi('srv1, srv2, srv3: процессоры, память, диски, сеть', 'srv1, srv2, srv3: CPU, memory, disks, network'),
  talos: bi('система узлов без оболочки и SSH, управляется через API', 'the nodes’ system with no shell or SSH, managed through an API'),
  k8s: bi('', ''),
  services: bi('', ''),
  cozy: bi('', ''),
  apps: bi('', ''),
};
const WHO: Record<LayerId, Bi> = {
  servers: bi('инженеры ЦОДа', 'data center engineers'),
  talos: bi('администратор платформы', 'platform administrator'),
  k8s: bi('администратор платформы', 'platform administrator'),
  services: bi('ставит Cozystack', 'installed by Cozystack'),
  cozy: bi('администратор платформы', 'platform administrator'),
  apps: bi('команды клиентов', 'client teams'),
};
const PART_LABEL: Record<PartId, string> = {
  cp: 'API server, etcd, scheduler', kubelet: 'kubelet on every node',
  storage: 'LINSTOR', network: 'Kube-OVN + Cilium', virt: 'KubeVirt', ops: 'operators',
  operator: 'cozystack-operator + Flux', api: 'cozystack-api', console: 'console',
  db: 'Postgres orders', vm: 'VM legacy', cluster: 'Kubernetes staging',
};
const PART_LABEL_RU: Partial<Record<PartId, string>> = { cp: 'API-сервер, etcd, скедулер', kubelet: 'kubelet на каждом узле', ops: 'операторы', console: 'консоль', vm: 'машина legacy', cluster: 'Kubernetes staging' };
const partLabel = (p: PartId) => t(bi(PART_LABEL_RU[p] ?? PART_LABEL[p], PART_LABEL[p]));

const STATE_WORD: Record<St, Bi> = {
  off: bi('', ''),
  ok: bi('✓ работает', '✓ works'),
  frozen: bi('! работает, но не меняется', '! runs, cannot change'),
  cut: bi('◌ работает, но недоступен по сети', '◌ runs, unreachable over the network'),
  down: bi('⨯ остановлен', '⨯ stopped'),
};

const BREAK_LABELS: Record<BreakId, Bi> = {
  power: bi('Серверы: отключить питание всех трёх узлов', 'Servers: cut the power to all three nodes'),
  k8s: bi('Kubernetes: остановить API-сервер и etcd кластера платформы', 'Kubernetes: stop the API server and etcd of the platform cluster'),
  storage: bi('Хранилище: тома LINSTOR недоступны на всех узлах', 'Storage: LINSTOR volumes unavailable on all nodes'),
  network: bi('Сеть: остановить Open vSwitch на узлах, через который Kube-OVN пропускает пакеты подов', 'Networking: stop Open vSwitch on the nodes, which Kube-OVN passes pod packets through'),
  cozy: bi('Cozystack: остановить cozystack-operator, Flux, cozystack-api и консоль', 'Cozystack: stop cozystack-operator, Flux, cozystack-api and the console'),
};
const BREAK_LAYER: Record<BreakId, LayerId> = { power: 'servers', k8s: 'k8s', storage: 'services', network: 'services', cozy: 'cozy' };

/** The first frame shows the servers; each next frame lays one layer on top. */
const BUILD: { layer: LayerId; caption: Bi }[] = [
  { layer: 'servers', caption: bi(
    'В основании пирога лежат три сервера поставщика, srv1, srv2 и srv3. Всё, что платформа продаст клиентам, складывается из их процессоров, памяти, дисков и сети, а следят за ними инженеры центра обработки данных.',
    'At the base of the cake are the provider’s three servers, srv1, srv2 and srv3. Everything the platform will sell to clients is made of their CPU, memory, disks and network, and data center engineers look after them.') },
  { layer: 'talos', caption: bi(
    'На серверы загружается Talos Linux. В этой системе нет оболочки и входа по SSH, поэтому администратор платформы настраивает и обновляет узлы только через API Talos, и все три узла остаются одинаковыми.',
    'The servers boot Talos Linux. The system has no shell and no SSH login, so the platform administrator configures and upgrades the nodes only through the Talos API, and all three nodes stay identical.') },
  { layer: 'k8s', caption: bi(
    'Talos запускает на узлах Kubernetes, и получается кластер платформы. В нём будет работать вся платформа, а его API-сервер станет единственной дверью для всех заказов клиентов.',
    'Talos starts Kubernetes on the nodes, and the result is the platform cluster. The whole platform will run in it, and its API server becomes the only door for every client order.') },
  { layer: 'services', caption: bi(
    'Поверх Kubernetes Cozystack ставит службы, без которых облака нет: хранилище LINSTOR для томов, сеть Kube-OVN и Cilium, виртуализацию KubeVirt и операторы баз данных, которые будут обслуживать заказанные базы.',
    'On top of Kubernetes, Cozystack installs the services no cloud can do without: LINSTOR storage for volumes, Kube-OVN and Cilium networking, KubeVirt virtualization and the database operators that will look after the ordered databases.') },
  { layer: 'cozy', caption: bi(
    'Следующим слоем лежит сам Cozystack. Его оператор и Flux ставят и обновляют всё, что лежит ниже, cozystack-api принимает заказы в группе apps.cozystack.io, а консоль показывает клиентам каталог.',
    'The next layer is Cozystack itself. Its operator and Flux install and upgrade everything below, cozystack-api takes orders in the apps.cozystack.io group, and the console shows clients the catalog.') },
  { layer: 'apps', caption: bi(
    'Наверху лежат приложения клиентов: база Postgres orders, виртуальная машина legacy и кластер Kubernetes staging. Клиенты заказали их сами, и только этот слой они видят.',
    'At the top are the clients’ applications: the orders Postgres database, the legacy virtual machine and the staging Kubernetes cluster. The clients ordered them themselves, and this is the only layer they see.') },
];

const STOP_CAPTION: Record<BreakId, Bi> = {
  power: bi(
    'Питание всех трёх серверов отключилось, и серверы остановились. Пока на схеме погас только нижний слой, а что стало со слоями над ним, покажет следующий шаг.',
    'The power to all three servers went off, and the servers stopped. So far only the bottom layer has gone dark; the next step shows what became of the layers above it.'),
  k8s: bi(
    'API-сервер и etcd кластера платформы остановились, а kubelet на узлах работает. Поды и машины продолжают работать, потому что kubelet не останавливает их без команды API-сервера, но ни один контроллер больше не может ничего изменить.',
    'The API server and etcd of the platform cluster stopped, while the kubelets on the nodes keep running. Pods and machines keep running, because a kubelet does not stop them unless the API server tells it to, but no controller can change anything any more.'),
  storage: bi(
    'Тома LINSTOR стали недоступны на всех узлах. Запись на диски приостановилась, и всё, что хранит данные на этих томах, перестало отвечать.',
    'LINSTOR volumes became unavailable on all nodes. Writes to the disks are suspended, and everything that keeps data on those volumes stopped responding.'),
  network: bi(
    'На узлах остановился Open vSwitch, через который Kube-OVN пропускает пакеты подов, и поды потеряли сеть. Control plane кластера платформы работает в сети самих узлов и по-прежнему отвечает.',
    'Open vSwitch, which Kube-OVN passes pod packets through, stopped on the nodes, and the pods lost their network. The control plane of the platform cluster runs on the nodes’ own network and still responds.'),
  cozy: bi(
    'Остановились cozystack-operator, Flux, cozystack-api и консоль. Kubernetes, хранилище и сеть под ними работают как прежде.',
    'cozystack-operator, Flux, cozystack-api and the console stopped. Kubernetes, storage and networking below them work as before.'),
};
const ABOVE_CAPTION: Record<BreakId, Bi> = {
  power: bi(
    'Выше серверов работать нечему: у системы, Kubernetes и приложений нет процессоров, памяти и дисков, на которых они выполнялись бы.',
    'Nothing above the servers can run: the system, Kubernetes and the applications have no CPU, memory or disks to run on.'),
  k8s: bi(
    'Хранилище, сеть и приложения клиентов продолжают работать, но заморожены: оператор базы не переключит её на реплику после сбоя, а машину нельзя остановить. Cozystack и консоль остановились, потому что без API-сервера им нечего делать.',
    'Storage, networking and the clients’ applications keep running but are frozen: the database operator cannot fail over to the replica after a failure, and a machine cannot be stopped. Cozystack and the console stopped, because without the API server they have nothing to work with.'),
  storage: bi(
    'База orders, машина legacy и узлы кластера staging хранят данные на томах, поэтому они остановились. Консоль и cozystack-api работают и примут новый заказ, но новая база не получит диска и не станет готовой.',
    'The orders database, the legacy machine and the nodes of the staging cluster keep their data on volumes, so they stopped. The console and cozystack-api work and will accept a new order, but the new database will get no disk and will never become ready.'),
  network: bi(
    'Приложения клиентов работают, но до них нельзя достучаться ни снаружи, ни изнутри. Консоль и cozystack-api тоже работают в подах, поэтому и до них нельзя достучаться.',
    'The clients’ applications run, but nobody can reach them from outside or inside. The console and cozystack-api also run in pods, so they cannot be reached either.'),
  cozy: bi(
    'Приложения клиентов работают как прежде, и оператор базы по-прежнему переключит её на реплику после сбоя. Но заказать новое приложение или изменить существующее нельзя, пока cozystack-api и консоль не вернутся.',
    'The clients’ applications run as before, and the database operator will still fail over to the replica after a failure. But nobody can order a new application or change an existing one until cozystack-api and the console come back.'),
};
/** What an operator sees in a terminal when the lowest stopped layer stops. */
const TOOL: Record<BreakId, string> = {
  power: '$ kubectl get nodes\nUnable to connect to the server: dial tcp 192.0.2.10:6443: connect: no route to host',
  k8s: '$ kubectl get nodes\nThe connection to the server 192.0.2.10:6443 was refused - did you specify the right host or port?',
  storage: '$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders\nNAME     READY   WORKLOADS   AGE   VERSION\norders   True    False       12d   746fab0ad290',
  network: '$ psql -h 10.96.140.23 -U web shop\npsql: error: connection to server at "10.96.140.23", port 5432 failed: Connection timed out\n\tIs the server running on that host and accepting TCP/IP connections?',
  cozy: '$ kubectl get postgreses.apps.cozystack.io -n tenant-academy\nError from server (ServiceUnavailable): the server is currently unable to handle the request (get postgreses.apps.cozystack.io)',
};
const TOOL_NOTE: Record<BreakId, Bi> = {
  power: bi('kubectl не находит API-сервер: машина, на которой он работал, выключена. Причину ищут не в Kubernetes, а в питании и сети серверов.', 'kubectl cannot find the API server: the machine it ran on is off. The cause is not in Kubernetes but in the servers’ power and network.'),
  k8s: bi('Сервер на месте, но порт 6443 закрыт: API-сервер не запущен. Приложения в это время работают, и клиенты могут даже не заметить сбоя, пока ничего не меняют.', 'The server is there, but port 6443 is closed: the API server is not running. Meanwhile the applications run, and clients may not even notice until they try to change something.'),
  storage: bi('Приложение заказано и установлено, поэтому READY показывает True, а столбец WORKLOADS показывает False: поды базы не работают. Как читать такие условия, разбирает модуль 4.', 'The application is ordered and installed, so READY shows True, while the WORKLOADS column shows False: the database’s pods are not working. Module 4 explains how to read such conditions.'),
  network: bi('Клиент подключается к базе данных shop, которая работает в приложении Postgres orders, но пакеты до неё не доходят, и клиент ждёт до истечения времени ожидания. Сама база при этом работает, а нарушен сетевой путь к ней.', 'The client connects to the database shop, which lives in the Postgres application orders, but the packets do not reach it, and the client waits until the timeout. The database itself works; the network path to it is broken.'),
  cozy: bi('API-сервер Kubernetes отвечает, но группу apps.cozystack.io он передаёт cozystack-api, а тот не отвечает. Команды к обычным подам и узлам при этом работают.', 'The Kubernetes API server responds, but it hands the apps.cozystack.io group to cozystack-api, which does not respond. Commands about ordinary pods and nodes still work.'),
};

/** The frames of the model. */
export function run(_p: unknown, brokenSet: Set<string>): Frame<CakeState>[] {
  const broken = BREAKS.filter((b) => brokenSet.has(b));
  const frames: Frame<CakeState>[] = [];
  const built = new Set<LayerId>();
  const blank = (): CakeState => {
    const st = allOk();
    for (const l of LAYERS) if (!built.has(l)) st.layers[l] = 'off';
    for (const [l, parts] of Object.entries(PARTS_OF) as [LayerId, PartId[]][]) for (const p of parts) if (!built.has(l)) st.parts[p] = 'off';
    st.read = null;
    st.order = null;
    return st;
  };
  for (const b of BUILD) {
    built.add(b.layer);
    frames.push({ id: `build-${b.layer}`, caption: b.caption, focus: b.layer, state: blank() });
  }
  frames.push({
    id: 'probes',
    caption: bi(
      'Пирог собран, и наверху появились две проверки. Клиент читает данные из базы orders, и запрос проходит вниз до тома на диске сервера. Команда заказывает новую базу, и заказ проходит через консоль, cozystack-api, Kubernetes и оператор. Обе проверки сейчас проходят.',
      'The cake is built, and two probes appear on top. A client reads from the orders database, and the request goes down to a volume on a server’s disk. A team orders a new database through the console, cozystack-api, Kubernetes and the operator. Both probes pass.'),
    focus: 'probes',
    state: allOk(),
  });
  if (!broken.length) return frames;
  // The lowest stopped layer tells the story; the others add their own effect to the same picture.
  const first = broken[0];
  const only = stopped([first]);
  const mid = allOk();
  mid.layers[BREAK_LAYER[first]] = only.layers[BREAK_LAYER[first]];
  for (const p of PARTS_OF[BREAK_LAYER[first]] ?? []) mid.parts[p] = only.parts[p];
  if (first === 'power') for (const l of LAYERS) mid.layers[l] = l === 'servers' ? 'down' : 'ok';
  // The probes are hidden until the run reaches the result, so they never show a pass that the caption contradicts.
  mid.read = null;
  mid.order = null;
  frames.push({ id: `stop-${first}`, caption: STOP_CAPTION[first], focus: BREAK_LAYER[first], state: mid });
  const after = stopped(broken);
  const extra = broken.length > 1
    ? bi(' Остальные остановленные слои добавили к картине свои последствия.', ' The other stopped layers added their own consequences to the picture.')
    : null;
  const cap = extra ? bi(ABOVE_CAPTION[first].ru + extra.ru, ABOVE_CAPTION[first].en + extra.en) : ABOVE_CAPTION[first];
  frames.push({ id: 'above', caption: cap, focus: 'apps', state: { ...after, read: null, order: null } });
  frames.push({
    id: 'probes-after',
    caption: bi(
      `Проверки наверху пирога показывают итог. ${after.read && after.order ? 'Проходят и чтение из базы, и заказ новой базы.' : after.read ? 'Чтение из базы проходит, а заказ новой базы не проходит.' : after.order ? 'Чтение из базы не проходит, а заказ новой базы проходит.' : 'Не проходят ни чтение из базы, ни заказ новой базы.'}`,
      `The probes at the top of the cake show the result. ${after.read && after.order ? 'Both reading from the database and ordering a new one pass.' : after.read ? 'Reading from the database passes, while ordering a new database fails.' : after.order ? 'Reading from the database fails, while ordering a new database passes.' : 'Neither reading from the database nor ordering a new one passes.'}`),
    focus: 'probes',
    state: after,
    stop: { tool: TOOL[first], note: TOOL_NOTE[first] },
  });
  return frames;
}

const layerCard = (l: LayerId): Card => ({
  title: NAMES[l],
  what: {
    servers: bi('Физические серверы поставщика с процессорами, памятью, дисками и сетевыми картами. Минимальная установка по документации Cozystack — три сервера по восемь ядер и 24 ГиБ памяти, а для небольшой промышленной установки документация советует от 16 до 32 ядер и 64 ГиБ памяти на сервере.', 'The provider’s physical servers with CPUs, memory, disks and network cards. The minimal installation in the Cozystack documentation is three servers with eight cores and 24 GiB of memory each, and for a small production installation the documentation recommends 16 to 32 cores and 64 GiB of memory per server.'),
    talos: bi('Операционная система узлов, собранная только для Kubernetes: без оболочки, SSH и менеджера пакетов, с корневой файловой системой только для чтения. Узел настраивают файлом конфигурации через API Talos.', 'The nodes’ operating system, built only for Kubernetes: no shell, SSH or package manager, with a read-only root file system. A node is configured with a configuration file through the Talos API.'),
    k8s: bi('Кластер Kubernetes, в котором работает вся платформа. Его control plane работает на тех же трёх узлах, а API-сервер принимает все заказы клиентов, от базы данных до виртуальной машины.', 'The Kubernetes cluster in which the whole platform runs. Its control plane runs on the same three nodes, and its API server takes every client order, from a database to a virtual machine.'),
    services: bi('Службы, которые превращают кластер Kubernetes в основу облака: блочное хранилище LINSTOR с копиями томов на нескольких узлах через модуль ядра DRBD, сеть Kube-OVN и Cilium с изоляцией клиентов, виртуализация KubeVirt и операторы баз данных и очередей, например CloudNativePG для PostgreSQL.', 'The services that turn a Kubernetes cluster into the base of a cloud: LINSTOR block storage with volume copies on several nodes through the DRBD kernel module, Kube-OVN and Cilium networking with client isolation, KubeVirt virtualization, and the operators of databases and queues, such as CloudNativePG for PostgreSQL.'),
    cozy: bi('Сама платформа: cozystack-operator и Flux ставят и обновляют все слои ниже по пакетам, cozystack-api обслуживает группу apps.cozystack.io, через которую делаются заказы, а консоль показывает каталог и заказанные приложения.', 'The platform itself: cozystack-operator and Flux install and upgrade every layer below from packages, cozystack-api serves the apps.cozystack.io group through which orders are made, and the console shows the catalog and the ordered applications.'),
    apps: bi('Базы данных, виртуальные машины и кластеры Kubernetes, которые клиенты заказали в каталоге. Клиент видит только этот слой и только свои приложения в нём.', 'The databases, virtual machines and Kubernetes clusters that clients ordered from the catalog. A client sees only this layer and only its own applications in it.'),
  }[l],
  who: {
    servers: bi('Серверы обслуживают инженеры центра обработки данных: следят за питанием, меняют диски и прокладывают сетевые кабели.', 'Data center engineers look after the servers: they watch the power, replace disks and lay network cables.'),
    talos: bi('Узлы настраивает и обновляет администратор платформы командой talosctl или инструментом Talm.', 'The platform administrator configures and upgrades the nodes with talosctl or the Talm tool.'),
    k8s: bi('Кластер обслуживает администратор платформы, а компоненты control plane на узлах запускает Talos.', 'The platform administrator looks after the cluster, and Talos starts the control-plane components on the nodes.'),
    services: bi('Эти службы ставит и обновляет Cozystack по своим пакетам, а администратор платформы задаёт их настройки, например классы хранения.', 'Cozystack installs and upgrades these services from its packages, and the platform administrator sets their options, such as the storage classes.'),
    cozy: bi('Администратор платформы ставит и обновляет Cozystack, выбирает вариант и задаёт значения главного пакета.', 'The platform administrator installs and upgrades Cozystack, chooses the variant and sets the main package’s values.'),
    apps: bi('Команды клиентов заказывают и меняют их сами, в консоли, командой kubectl или через Terraform.', 'Client teams order and change them themselves, in the console, with kubectl or through Terraform.'),
  }[l],
  whoLabel: bi('Кто обслуживает', 'Who runs it'),
  see: {
    servers: 'kubectl describe node srv1',
    talos: 'kubectl get nodes -o wide   # OS-IMAGE: Talos',
    k8s: 'kubectl get nodes',
    services: 'kubectl get storageclasses; kubectl get helmreleases -A',
    cozy: 'kubectl get packages.cozystack.io',
    apps: 'kubectl api-resources --api-group=apps.cozystack.io',
  }[l],
});

const partCard = (p: PartId): Card => ({
  title: partLabel(p),
  what: {
    cp: bi('Control plane кластера платформы: API-сервер принимает все запросы, etcd хранит состояние кластера, а скедулер раскладывает новые поды по узлам. Когда они остановлены, ничего в кластере нельзя создать или изменить.', 'The control plane of the platform cluster: the API server takes every request, etcd stores the cluster’s state, and the scheduler places new pods on nodes. While they are stopped, nothing in the cluster can be created or changed.'),
    kubelet: bi('kubelet работает на каждом узле и запускает поды, которые назначены этому узлу. Без API-сервера он продолжает поддерживать уже запущенные поды, но новых указаний не получает.', 'A kubelet runs on every node and starts the pods assigned to that node. Without the API server it keeps the pods it already runs going but gets no new instructions.'),
    storage: bi('LINSTOR раскладывает тома по дискам узлов, а модуль ядра DRBD повторяет каждую запись тома класса replicated на других узлах.', 'LINSTOR places volumes on the nodes’ disks, and the DRBD kernel module repeats every write of a replicated volume on other nodes.'),
    network: bi('Kube-OVN раздаёт адреса подам и машинам и строит виртуальные сети, а Cilium обрабатывает пакеты в ядре, заменяет kube-proxy и применяет сетевые политики.', 'Kube-OVN gives addresses to pods and machines and builds virtual networks, while Cilium processes packets in the kernel, replaces kube-proxy and enforces network policies.'),
    virt: bi('KubeVirt запускает каждую виртуальную машину внутри пода и описывает её объектами API. Работающая машина продолжает работать, даже если управляющие части KubeVirt остановлены.', 'KubeVirt runs each virtual machine inside a pod and describes it with API objects. A running machine keeps running even if KubeVirt’s managing parts are stopped.'),
    ops: bi('Операторы приложений каталога: CloudNativePG для PostgreSQL, операторы MariaDB, Kafka, Redis и других. Они создают поды и тома заказанных приложений и восстанавливают их после сбоев.', 'The operators of the catalog applications: CloudNativePG for PostgreSQL and operators for MariaDB, Kafka, Redis and others. They create the pods and volumes of ordered applications and restore them after failures.'),
    operator: bi('cozystack-operator превращает пакеты платформы в HelmRelease, а Flux ставит по ним Helm-чарты в нужном порядке и следит, чтобы установленное совпадало с описанием.', 'cozystack-operator turns the platform’s packages into HelmReleases, and Flux installs the Helm charts from them in the right order and keeps what is installed matching the description.'),
    api: bi('cozystack-api обслуживает группу apps.cozystack.io через API Aggregation Layer: заказ Postgres приходит к нему, а он создаёт HelmRelease приложения.', 'cozystack-api serves the apps.cozystack.io group through the API Aggregation Layer: a Postgres order comes to it, and it creates the application’s HelmRelease.'),
    console: bi('Веб-консоль Cozystack. Она обращается к API Kubernetes от имени вошедшего пользователя и строит каталог по описаниям приложений.', 'The Cozystack web console. It calls the Kubernetes API on behalf of the signed-in user and builds the catalog from the application descriptions.'),
    db: bi('База PostgreSQL orders, которую клиент заказал в каталоге: два экземпляра в подах на разных узлах, данные на томах LINSTOR.', 'The orders PostgreSQL database that a client ordered from the catalog: two instances in pods on different nodes, data on LINSTOR volumes.'),
    vm: bi('Виртуальная машина legacy для старого сервиса клиента. Она работает внутри пода KubeVirt, а её диск лежит на томе класса replicated.', 'The legacy virtual machine for the client’s old service. It runs inside a KubeVirt pod, and its disk is on a replicated volume.'),
    cluster: bi('Кластер Kubernetes staging, который клиент заказал для себя. Его рабочие узлы — виртуальные машины KubeVirt в кластере платформы.', 'The staging Kubernetes cluster that a client ordered for itself. Its worker nodes are KubeVirt virtual machines in the platform cluster.'),
  }[p],
  who: ['db', 'vm', 'cluster'].includes(p)
    ? bi('Клиент заказал это приложение сам, а оператор платформы следит за ним и восстанавливает после сбоев.', 'The client ordered this application, and a platform operator looks after it and restores it after failures.')
    : ['operator', 'api', 'console'].includes(p)
      ? bi('Администратор платформы ставит и обновляет Cozystack, и эта часть обновляется вместе с ним.', 'The platform administrator installs and upgrades Cozystack, and this part is upgraded with it.')
      : ['cp', 'kubelet'].includes(p)
        ? bi('Эту часть кластера обслуживает администратор платформы, а запускает на узлах Talos.', 'The platform administrator looks after this part of the cluster, and Talos starts it on the nodes.')
        : bi('Cozystack ставит и обновляет эту службу сам, из своих пакетов.', 'Cozystack installs and upgrades this service itself, from its own packages.'),
  whoLabel: bi('Кто обслуживает', 'Who runs it'),
  see: {
    cp: 'kubectl get --raw /readyz', kubelet: 'kubectl get nodes',
    storage: 'kubectl get storageclasses', network: 'kubectl get helmreleases -n cozy-cilium', virt: 'kubectl get helmreleases -A | grep kubevirt', ops: 'kubectl get helmreleases -A | grep operator',
    operator: 'kubectl get packages.cozystack.io', api: 'kubectl api-resources --api-group=apps.cozystack.io', console: 'kubectl get helmreleases -n cozy-dashboard',
    db: 'kubectl get postgreses.apps.cozystack.io -A', vm: 'kubectl get vminstances.apps.cozystack.io -A', cluster: 'kubectl get kuberneteses.apps.cozystack.io -A',
  }[p],
});

const breaks: Brk[] = BREAKS.map((id) => ({ id, label: BREAK_LABELS[id] }));

const asks: Ask[] = [
  {
    id: 'cake-k8s',
    prompt: bi(
      'Остановим API-сервер и etcd кластера платформы, а остальные слои не тронем. Что будет с запросами клиента к уже работающей базе orders?',
      'We stop the API server and etcd of the platform cluster and leave the other layers alone. What happens to the client’s requests to the orders database, which is already running?',
    ),
    options: [
      { id: 'serve', text: bi('База продолжит отвечать на запросы', 'The database keeps responding to requests') },
      { id: 'stop', text: bi('База сразу перестанет отвечать', 'The database stops responding at once') },
      { id: 'move', text: bi('База переедет на другой узел и ответит после перерыва', 'The database moves to another node and responds after a pause') },
    ],
    trigger: (c) => c.kind === 'break' && c.id === 'k8s' && c.on,
    resolve: (frames) => (frames[frames.length - 1].state as CakeState).read ? 'serve' : 'stop',
    why: bi(
      'kubelet на узлах не останавливает поды без команды API-сервера, поэтому база продолжает работать и отвечать. Перестаёт работать всё, что меняет систему: заказы, обновления и переключение на реплику после сбоя.',
      'The kubelets on the nodes do not stop pods without an instruction from the API server, so the database keeps running and responding. What stops is everything that changes the system: orders, upgrades and failing over to the replica after a failure.',
    ),
  },
  {
    id: 'cake-storage',
    prompt: bi(
      'Теперь тома LINSTOR недоступны, а Kubernetes, cozystack-api и консоль работают. Пройдёт ли заказ новой базы данных до готовой базы?',
      'Now the LINSTOR volumes are unavailable, while Kubernetes, cozystack-api and the console work. Will an order for a new database end in a ready database?',
    ),
    options: [
      { id: 'no', text: bi('Нет: заказ примут, но база не станет готовой без диска', 'No: the order is accepted, but the database never becomes ready without a disk') },
      { id: 'yes', text: bi('Да: заказ проходит через API, а хранилище для этого не нужно', 'Yes: the order goes through the API, and storage is not needed for that') },
      { id: 'reject', text: bi('Нет: консоль откажется принимать заказ', 'No: the console does not accept the order') },
    ],
    trigger: (c) => c.kind === 'break' && c.id === 'storage' && c.on,
    resolve: (frames) => (frames[frames.length - 1].state as CakeState).order ? 'yes' : 'no',
    why: bi(
      'Консоль и cozystack-api примут заказ, и Flux установит чарт, но базе нужен том. Пока хранилище недоступно, оператор не дождётся диска, и база останется неготовой.',
      'The console and cozystack-api accept the order, and Flux installs the chart, but the database needs a volume. While storage is unavailable, the operator never gets a disk, and the database stays not ready.',
    ),
  },
];

// ── drawing ────────────────────────────────────────────────────────────────

const FAM: Record<LayerId, string> = { servers: 'node', talos: 'neutral', k8s: 'cp', services: 'store', cozy: 'obj', apps: 'flow' };
const lampState = (s: St) => (s === 'ok' ? 'on' : s === 'frozen' ? 'warn' : s === 'down' ? 'err' : 'off');
const partWord: Partial<Record<St, Bi>> = { cut: bi('недоступны по сети', 'unreachable') };

/** How a layer names its state: a layer whose parts stopped only in part names the stopped parts instead of «stopped» for the whole layer. */
function stateWord(st: CakeState, l: LayerId): string {
  const s = st.layers[l];
  if (s === 'off') return '';
  const parts = PARTS_OF[l] ?? [];
  const down = parts.filter((p) => st.parts[p] === 'down');
  const cut = parts.filter((p) => st.parts[p] === 'cut');
  if (down.length && down.length < parts.length) {
    const names = down.map(partLabel).join(', ');
    return s === 'frozen'
      ? t(bi(`! не меняется; остановлены: ${names}`, `! cannot change; stopped: ${names}`))
      : t(bi(`⨯ остановлены: ${names}`, `⨯ stopped: ${names}`));
  }
  if (cut.length && cut.length < parts.length) return `◌ ${t(partWord.cut!)}: ${cut.map(partLabel).join(', ')}`;
  return t(STATE_WORD[s]);
}

/** Layer heights, bottom first. On a phone a layer with parts lays them out in two columns under its name and state. */
/** On a phone a part with a long name (more than 22 characters) takes a whole row, and the others go two to
 * a row: «cozystack-operator + Flux» and «API-сервер, etcd, скедулер» did not fit a half-width plate at 390 and
 * 320 pixels (re-check 24.12.2026, found by the engine stream). */
const WIDE_LABEL = 22;
function narrowSlots(l: LayerId): { row: number; col: number; span: 1 | 2 }[] {
  const out: { row: number; col: number; span: 1 | 2 }[] = [];
  let row = 0, col = 0;
  for (const p of PARTS_OF[l] ?? []) {
    const wide = partLabel(p).length > WIDE_LABEL;
    if (wide || col === 2) { if (col > 0) row++; col = 0; }
    out.push({ row, col, span: wide ? 2 : 1 });
    if (wide) { row++; col = 0; } else col++;
  }
  return out;
}
const rowsOf = (l: LayerId) => { const s = narrowSlots(l); return s.length ? s.at(-1)!.row + 1 : 0; };
const heightOf = (l: LayerId, narrow: boolean) => (narrow ? (PARTS_OF[l] ? 44 + rowsOf(l) * 30 + 4 : 60) : 56);
const GAP = 8;
const topOf = (narrow: boolean) => (narrow ? 92 : 78);
/** The y of every layer: the stack grows upwards from the bottom layer. */
function layerY(narrow: boolean): Record<LayerId, number> {
  const out = {} as Record<LayerId, number>;
  let y = topOf(narrow);
  for (const l of [...LAYERS].reverse()) {
    out[l] = y;
    y += heightOf(l, narrow) + GAP;
  }
  return out;
}
const stackBottom = (narrow: boolean) => topOf(narrow) + LAYERS.reduce((a, l) => a + heightOf(l, narrow) + GAP, 0);

function objects(f: Frame<CakeState>, v: { narrow: boolean }): Thing[] {
  const st = f.state;
  const N = v.narrow;
  const out: Thing[] = [];
  const X = N ? 6 : 16;
  const W = N ? 378 : 560;
  const Y = layerY(N);
  LAYERS.forEach((l, i) => {
    const s = st.layers[l];
    const y = Y[l];
    const H = heightOf(l, N);
    const parts = PARTS_OF[l];
    const desc = parts ? '' : t(SUBS[l]);
    const word = stateWord(st, l);
    out.push({
      key: l, kind: 'box', x: X, y, w: W, h: H,
      // On a phone the state goes on its own line under the name; who runs the layer is in its card.
      label: N || !word ? t(NAMES[l]) : `${t(NAMES[l])}   ${word}`,
      sub: N ? [word, desc].filter(Boolean).join('\n') : desc,
      // A red frame only when the whole layer stopped; a layer that stopped in part shows its stopped parts in red.
      state: s === 'off' ? 'off' : s === 'down' && (!parts || parts.every((p) => st.parts[p] === 'down')) ? 'err' : undefined,
      props: { fam: FAM[l] }, card: l, seq: i === LAYERS.length - 1 ? 1 : 0,
    });
    out.push({ key: `lamp-${l}`, kind: 'lamp', x: X + W - 26, y: y + 8, w: 14, h: 14, state: lampState(s), card: l });
    if (s === 'frozen') out.push({ key: `lock-${l}`, kind: 'lock', x: X + W - 52, y: y + 4, w: 18, h: 22, state: 'closed', card: l, seq: 1 });
    if (parts) {
      const cols = N ? 2 : parts.length;
      const unit = (W - 20 - (cols - 1) * 6) / cols;
      const slots = narrowSlots(l);
      parts.forEach((p, k) => {
        const ps = st.parts[p];
        const { row, col, span } = N ? slots[k] : { row: 0, col: k, span: 1 };
        const cw = unit * span + (span - 1) * 6;
        const px = X + 10 + col * (unit + 6), py = y + (N ? 44 + row * 30 : 26), ph = N ? 26 : 24;
        // A stopped part is a box with a red frame, as in the legend; a chip would draw its stop mark over the layer's name.
        out.push(ps === 'down'
          ? { key: `part-${p}`, kind: 'box', x: px, y: py, w: cw, h: ph, label: partLabel(p), state: 'err', props: { fam: FAM[l] }, card: `part-${p}` }
          : {
            key: `part-${p}`, kind: 'chip', x: px, y: py, w: cw, h: ph,
            label: partLabel(p), state: ps === 'frozen' ? 'warn' : undefined,
            props: { fam: ps === 'off' ? 'neutral' : FAM[l] }, card: `part-${p}`, cls: ps === 'off' ? 'sc-off' : ps === 'cut' ? 'sc-dim' : undefined,
          });
      });
    }
    // Who runs the layer: a tag beside the stack on a wide screen.
    if (!N && s !== 'off') out.push({ key: `who-${l}`, kind: 'chip', x: X + W + 14, y: y + 14, w: 196, h: 30, label: t(WHO[l]), props: { fam: 'neutral' }, card: l });
  });
  // The two probes at the top: a client's read and a team's new order, each with a seal that says whether it passed.
  if (st.read !== null) {
    const py = N ? 8 : 10;
    const pw = N ? 180 : 220;
    out.push({ key: 'probe-read', kind: 'envelope', x: X, y: py, w: pw, h: N ? 70 : 56, label: t(bi('SELECT из базы orders', 'SELECT from orders')), sub: t(bi('чтение данных клиентом', 'a client reads data')), state: st.read ? undefined : 'rejected', props: { seal: st.read ? 'ok' : 'err' }, card: 'probes', seq: 2 });
    out.push({ key: 'probe-order', kind: 'envelope', x: X + pw + (N ? 18 : 24), y: py, w: pw, h: N ? 70 : 56, label: t(bi('заказ Postgres new', 'order Postgres new')), sub: t(bi('новая база для команды', 'a new database for a team')), state: st.order ? undefined : 'rejected', props: { seal: st.order ? 'ok' : 'err' }, card: 'probes', seq: 2 });
  }
  return out;
}

export const cakeScene: Scene<CakeState> = {
  id: 'cozy.x.cake',
  title: bi('Слоёный пирог Cozystack', 'The Cozystack layer cake'),
  summary: bi(
    'Слои платформы лежат стопкой: внизу серверы, наверху приложения клиентов. Лампа в углу слоя показывает, работает ли он. Конверты наверху — две проверки, чтение клиента из базы и заказ новой базы, и печать на конверте показывает, прошла ли проверка.',
    'The platform’s layers lie in a stack: servers at the bottom, clients’ applications at the top. The light in a layer’s corner shows whether it works. The envelopes at the top are two probes, a client reading from its database and a new database order, and the seal on each envelope shows whether the probe passed.',
  ),
  legend: [
    { cls: 'sw-ok', text: bi('Зелёная лампа означает, что слой работает', 'A green light means the layer works') },
    { cls: 'sw-env', text: bi('Жёлтая лампа и замок означают, что слой работает, но изменить его нельзя', 'An amber light and a lock mean the layer runs but cannot be changed') },
    { cls: 'sw-zombie', text: bi('Тёмная лампа означает, что слой работает, но до него нельзя достучаться по сети', 'A dark light means the layer runs but cannot be reached over the network') },
    { cls: 'sw-err', text: bi('Красная рамка и красная лампа означают, что слой или его часть остановлены', 'A red frame and a red light mean the layer or a part of it is stopped') },
  ],
  knobs: [],
  breaks,
  breakTitle: bi('Остановить слой', 'Stop a layer'),
  exclusiveBreaks: bi('Все слои работают', 'All layers work'),
  breaksAfter: 'probes',
  breaksLocked: bi('Остановки откроются, когда пирог будет собран, то есть на последнем шаге с двумя проверками.', 'The stops open once the cake is built, at the last step with the two probes.'),
  done: bi('Пирог собран. Теперь остановите по одному слою и посмотрите, что перестаёт работать выше него.', 'The cake is built. Now stop one layer at a time and see what stops working above it.'),
  cardUnderStage: true,
  compactPhone: true,
  scrollOnPhone: true,
  asks,
  cards: {
    ...Object.fromEntries(LAYERS.map((l) => [l, layerCard(l)])),
    ...Object.fromEntries((['cp', 'kubelet', 'storage', 'network', 'virt', 'ops', 'operator', 'api', 'console', 'db', 'vm', 'cluster'] as PartId[]).map((p) => [`part-${p}`, partCard(p)])),
    probes: {
      title: bi('Две проверки', 'Two probes'),
      what: bi('Левый конверт — запрос клиента к уже работающей базе orders: он проходит, пока работают база, её поды, сеть и том на диске. Правый конверт — заказ новой базы: он проходит, только если работают консоль, cozystack-api, Kubernetes, оператор базы и хранилище, из которого база получит диск.', 'The left envelope is a client’s request to the running database orders: it passes while the database, its pods, the network and the volume on disk work. The right envelope is an order for a new database: it passes only if the console, cozystack-api, Kubernetes, the database operator and the storage that gives the database its disk all work.'),
      who: bi('Клиент и команда разработки, которые пользуются облаком.', 'A client and a development team using the cloud.'),
      whoLabel: bi('Кто отправляет', 'Who sends them'),
    },
  },
  size: (narrow) => (narrow ? { w: 390, h: stackBottom(true) + 4 } : { w: 800, h: stackBottom(false) + 4 }),
  run: (p, broken) => run(p, broken),
  // After a stop the run opens on the frame where the layer stops, so the learner steps through what happened above it to the result.
  jump: (c, frames) => (c.kind === 'break' && c.on ? frames.findIndex((f) => f.id.startsWith('stop-')) : undefined),
  delta(_prev, next, c) {
    if (c.kind !== 'break') return null;
    const last = next[next.length - 1].state;
    if (!c.on || last.read === null) return bi('Все слои снова работают, и обе проверки проходят.', 'All layers work again, and both probes pass.');
    const layer = NAMES[BREAK_LAYER[c.id as BreakId]];
    const read = last.read ? bi('проходит', 'passes') : bi('не проходит', 'fails');
    const order = last.order ? bi('проходит', 'passes') : bi('не проходит', 'fails');
    return bi(
      `Остановлен слой «${layer.ru}». Чтение из базы ${read.ru}, заказ новой базы ${order.ru}; шаги ниже показывают, почему.`,
      `The layer “${layer.en}” is stopped. Reading from the database ${read.en}, and ordering a new database ${order.en}; the steps below show why.`,
    );
  },
  objects,
  below(f) {
    // A stopped run already shows the administrator's view in the «Stopped» block above.
    const tool = f.stop ? null : SEE[f.id];
    if (!tool) return null;
    return h('div.dx-below', {}, h('h5', {}, t(bi('Как посмотреть на этот слой', 'How to look at this layer'))), h('pre.dx-term', {}, tool));
  },
};

/** Real 1.8.0 outputs for the build frames (cozystack/goldens/1.8.0/transcripts/01-platform-overview.txt). */
const SEE: Record<string, string> = {
  'build-talos': '$ kubectl get nodes -o wide\nNAME      STATUS   ROLES           AGE   VERSION   INTERNAL-IP    EXTERNAL-IP   OS-IMAGE          KERNEL-VERSION          CONTAINER-RUNTIME\ncozy-01   Ready    control-plane   12d   v1.37.1   10.43.250.10   <none>        Talos (v1.14.2)   6.18.54-talos (amd64)   containerd://2.3.6',
  'build-k8s': '$ kubectl get nodes -o wide\nNAME      STATUS   ROLES           AGE   VERSION   INTERNAL-IP    EXTERNAL-IP   OS-IMAGE          KERNEL-VERSION          CONTAINER-RUNTIME\ncozy-01   Ready    control-plane   12d   v1.37.1   10.43.250.10   <none>        Talos (v1.14.2)   6.18.54-talos (amd64)   containerd://2.3.6',
  'build-services': '$ kubectl get helmreleases -A | grep -E "NAME|cilium "\nNAMESPACE                        NAME                            AGE     READY   STATUS\ncozy-cilium                      cilium                          12d     True    Helm upgrade succeeded for release cozy-cilium/cilium.v5 with chart cozy-cilium@0.0.0+7db11cec07ac',
  'build-cozy': '$ kubectl get deploy -n cozy-system cozystack-operator -o jsonpath=\'{.spec.template.spec.containers[0].image}{"\\n"}\'\nghcr.io/cozystack/cozystack/cozystack-operator:v1.8.0@sha256:9cd065d158b8c12f43b3ae63f2c235c4304da115edcc2ab215603952b22e0f27',
  'build-apps': '$ kubectl api-resources --api-group=apps.cozystack.io | grep -E "KIND|Postgres|VMInstance|Kubernetes$"\nNAME                   SHORTNAMES   APIVERSION                   NAMESPACED   KIND\nkuberneteses                        apps.cozystack.io/v1alpha1   true         Kubernetes\npostgreses                          apps.cozystack.io/v1alpha1   true         Postgres\nvminstances                         apps.cozystack.io/v1alpha1   true         VMInstance',
};

/** Ids of the cards that objects() may reference, for tests. */
export const CAKE_CARD_IDS = Object.keys(cakeScene.cards);
export type { Thing };
