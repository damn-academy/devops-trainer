// cozy.x.order-path — «Путь заказа». An order card travels from one of three
// doors (the console, kubectl, Terraform) to cozystack-api, which keeps the
// application as a HelmRelease; helm-controller installs the chart postgres,
// whose main object, the CloudNativePG Cluster, goes to the operator; the
// operator creates the instances, and the scheduler lays them out over three
// nodes, filling their memory. The conditions of the application change as
// the order moves: Ready and Released follow the HelmRelease, WorkloadsReady
// follows the WorkloadMonitor. Two breaks stop the order where Cozystack
// 1.8.0 stops it: with the operator stopped, its admission webhook refuses
// the Cluster and the Helm install fails (failurePolicy Fail of the
// cloudnative-pg chart); with an instance larger than the tenant's quota,
// the object is accepted and the pods are refused (transcript 08). Outputs
// are those of transcripts 03 and 08.

import { h } from '../../../../../core/dom';
import { bi, t, type Bi } from '../../../../../core/i18n';
import { el, envelope, line, mover, num, rect, text, type Frame, type Params, type Pt, type Scene } from '../../../../deep/explainers/kit';

/** 1 экземпляр, 2 экземпляра, 5 экземпляров. */
const inst = (n: number) => `${n}\u00a0${n === 1 ? 'экземпляр' : n < 5 ? 'экземпляра' : 'экземпляров'}`;
/** 1 instance, 2 instances. */
const instEn = (n: number) => `${n}\u00a0instance${n === 1 ? '' : 's'}`;
const gib = (x: number) => num(x, 2);
/** A preset's CPU limit in Russian words: 500m процессора, 1 процессор, 4 процессора. */
const cpuRu = (x: string) => `${x}\u00a0${x === '1' ? 'процессор' : 'процессора'}`;

export const NODES = ['srv1', 'srv2', 'srv3'];
/** Memory of each node available to pods, GiB (allocatable of the lab's Talos servers: 130851212Ki), and what the platform's services already use there. */
export const NODE_GIB = 124.8;
export const BASE_GIB = [11.5, 9.5, 10.5];
/** The size the quota break orders: t1.large asks for 4 CPUs (cozy-lib _resourcepresets.tpl). */
export const BIG_PRESET = 't1.large';
export const PRESETS: Record<string, { cpu: string; gib: number }> = {
  't1.micro': { cpu: '500m', gib: 0.25 },
  't1.small': { cpu: '1', gib: 0.5 },
  't1.medium': { cpu: '2', gib: 1 },
  't1.large': { cpu: '4', gib: 2 },
};

type Spot = 'door' | 'api' | 'hr' | 'helm' | 'cnpg' | 'node0' | 'node1' | 'node2';

export interface Pod {
  name: string;
  node: number;
  primary: boolean;
}

export interface OrderState {
  app: boolean;
  hr: boolean;
  cluster: boolean;
  pods: Pod[];
  services: boolean;
  /** The pod creation refused by the tenant quota. */
  refused: boolean;
  /** Lines of the conditions output, as `kubectl get postgreses … -o jsonpath` prints them. */
  conditions: string[];
  /** The instance size this run orders (the quota break orders t1.large whatever the knob says). */
  preset?: string;
  at: Spot | null;
  from?: Spot;
  card?: string[];
}

const cap = (ru: string, en: string): Bi => bi(ru, en);
const REL = 'tenant-academy/postgres-orders';
const CHART = 'postgres@0.0.0+746fab0ad290';
const PROGRESS = ["Ready=Unknown Progressing: Running 'install' action with timeout of 10m0s"];
const NOT_OPERATIONAL = 'WorkloadsReady=False WorkloadMonitorCheck: One or more workloads are not operational';

/** Where the scheduler puts the n-th instance: a node without an instance of this database, the least loaded first. */
export function place(replicas: number): number[] {
  const order = [0, 1, 2].sort((a, b) => BASE_GIB[a] - BASE_GIB[b]);
  return order.slice(0, Math.min(3, replicas));
}

export function orderRun(p: Params, broken: Set<string>): Frame<OrderState>[] {
  const n = Number(p.replicas);
  const preset = broken.has('quota') ? BIG_PRESET : String(p.preset);
  const door = String(p.door);
  const out: Frame<OrderState>[] = [];
  const base: OrderState = { app: false, hr: false, cluster: false, pods: [], services: false, refused: false, conditions: [], at: null, preset };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<OrderState> = {}, stop?: Frame<OrderState>['stop']) => {
    const prev = out.length ? out[out.length - 1].state : base;
    out.push({ id, caption, focus, state: { ...prev, at: null, from: undefined, card: undefined, ...patch }, ...(stop ? { stop } : {}) });
  };
  const card = ['Postgres orders', `replicas: ${n}`, `resourcesPreset: ${preset}`];

  push('door', {
    console: cap(
      `Администратор тенанта academy открывает в консоли карточку Postgres из каталога, вводит имя \`orders\`, число экземпляров ${n} и размер \`${preset}\` и нажимает кнопку создания. Консоль отправляет в API тот же объект Postgres, который вы написали бы в YAML.`,
      `The administrator of tenant academy opens the Postgres card of the catalog in the console, enters the name \`orders\`, ${instEn(n)} and the size \`${preset}\`, and presses the create button. The console sends the API the same Postgres object you would write in YAML.`,
    ),
    kubectl: cap(
      `Администратор тенанта academy выполняет \`kubectl apply -f postgres-orders.yaml\`. В файле объект Postgres с именем \`orders\`, числом экземпляров ${n} и размером \`${preset}\`, и kubectl отправляет его в API.`,
      `The administrator of tenant academy runs \`kubectl apply -f postgres-orders.yaml\`. The file holds a Postgres object named \`orders\` with ${instEn(n)} and the size \`${preset}\`, and kubectl sends it to the API.`,
    ),
    terraform: cap(
      `Администратор тенанта academy выполняет \`terraform apply\`. Ресурс \`kubernetes_manifest\` описывает объект Postgres с именем \`orders\`, числом экземпляров ${n} и размером \`${preset}\`, и провайдер kubernetes отправляет его в API.`,
      `The administrator of tenant academy runs \`terraform apply\`. The resource \`kubernetes_manifest\` describes a Postgres object named \`orders\` with ${instEn(n)} and the size \`${preset}\`, and the kubernetes provider sends it to the API.`,
    ),
  }[door] ?? cap('', ''), 'door', { card, at: 'door' });

  push('api', cap(
    'Сервер `cozystack-api` проверяет, что администратору тенанта можно создавать приложения Postgres, и сверяет поля со схемой из ApplicationDefinition `postgres`. Приложение принято, и `kubectl get postgreses` уже показывает `orders`, хотя READY пока Unknown.',
    'The server `cozystack-api` checks that a tenant administrator may create Postgres applications and that the fields match the ApplicationDefinition `postgres`. The application is accepted, and `kubectl get postgreses` lists `orders` with READY Unknown.',
  ), 'api', { app: true, card, at: 'api', from: 'door' });

  push('hr', cap(
    `Отдельно \`cozystack-api\` приложение не хранит: он записывает его как HelmRelease \`postgres-orders\` с чартом \`postgres\`, а поля \`spec\` становятся значениями чарта. Условие Ready приложения повторяет условие HelmRelease: установка идёт, причина Progressing.`,
    `\`cozystack-api\` writes the application as the HelmRelease \`postgres-orders\` with the chart \`postgres\`, and the \`spec\` fields become the chart’s values. The application’s Ready condition repeats the HelmRelease’s: the install is running, reason Progressing.`,
  ), 'hr', { hr: true, conditions: PROGRESS, card: ['HelmRelease', 'postgres-orders', 'chart: postgres'], at: 'hr', from: 'api' });

  if (broken.has('operator')) {
    const fail = `Helm install failed for release ${REL} with chart ${CHART}: … failed calling webhook "mcluster.cnpg.io": … no endpoints available for service "cnpg-webhook-service"`;
    push('webhook', cap(
      'Контроллер Helm пытается создать объект Cluster, но оператор CloudNativePG остановлен вместе со своим admission webhook. Kubernetes не может спросить webhook и отказывает, поэтому установка завершается ошибкой, а Ready приложения становится False с причиной InstallFailed.',
      'The Helm controller tries to create the Cluster object, but the CloudNativePG operator is stopped together with its admission webhook. Kubernetes cannot ask the webhook and refuses, so the install fails, and the application’s Ready becomes False with reason InstallFailed.',
    ), 'helm', { conditions: [`Ready=False InstallFailed: ${fail}`, `Released=False InstallFailed: ${fail}`], card: ['Cluster postgres-orders', 'webhook: no endpoints'], at: 'helm', from: 'hr' }, {
      tool: `$ kubectl get hr -n tenant-academy postgres-orders\nNAME              READY   STATUS\npostgres-orders   False   ${fail}`,
      note: cap('Заказ остановился на HelmRelease: без оператора нельзя создать даже объект Cluster.', 'The order stopped at the HelmRelease: without the operator not even the Cluster object can be created.'),
    });
    return out;
  }

  push('helm', cap(
    `Контроллер Helm из Flux устанавливает чарт, и появляются объект Cluster \`postgres-orders\` на ${inst(n)}, WorkloadMonitor, который считает рабочие экземпляры, и записи учётных данных пользователей \`web\` и \`report\`. Экземпляров пока нет, поэтому WorkloadsReady равно False.`,
    `Flux’s Helm controller installs the chart, and the Cluster \`postgres-orders\` for ${instEn(n)} appears, with a WorkloadMonitor that counts working instances and the credential records of the users \`web\` and \`report\`. There are no instances yet, so WorkloadsReady is False.`,
  ), 'helm', { cluster: true, conditions: [...PROGRESS, NOT_OPERATIONAL], card: ['Cluster postgres-orders', `instances: ${n}`], at: 'cnpg', from: 'hr' });

  if (broken.has('quota')) {
    // The event of transcript 08 for the requests of t1.large: 4 CPUs and 2Gi of limits, a tenth of the CPU as requests.
    const event = 'Error creating: pods "postgres-orders-1-initdb-jdrsv" is forbidden: exceeded quota: tenant-quota, requested: limits.cpu=4,limits.memory=2Gi,requests.cpu=400m,requests.memory=2147483648, used: limits.cpu=0,limits.memory=0,requests.cpu=0,requests.memory=0, limited: limits.cpu=2,limits.memory=4Gi,requests.cpu=200m,requests.memory=4294967296';
    push('initdb', cap(
      'Оператор создаёт задание initdb, но экземпляр `t1.large` просит лимит в 4\u00a0процессора, а администратор платформы уменьшил квоту тенанта до 2\u00a0процессоров и 4\u00a0ГиБ. Kubernetes не создаёт под, оператор повторяет попытки, а Cluster остаётся в состоянии «Setting up primary» без подов.',
      'The operator creates the initdb job, but a `t1.large` instance asks for a limit of 4\u00a0CPUs, while the platform administrator has cut the tenant’s quota to 2\u00a0CPUs and 4\u00a0GiB. Kubernetes does not create the pod, the operator keeps retrying, and the Cluster stays in “Setting up primary” with no pods.',
    ), 'cnpg', { refused: true });
    const fail = `Helm install failed for release ${REL} with chart ${CHART}: timeout waiting for: [Cluster/tenant-academy/postgres-orders status: 'InProgress']`;
    push('timeout', cap(
      'Через 10\u00a0минут контроллер Helm перестаёт ждать, пока Cluster станет готов, и установка завершается ошибкой. Ready и Released становятся False с причиной InstallFailed, WorkloadsReady остаётся False, а причину, превышение квоты, показывают только события пространства имён.',
      'After 10\u00a0minutes the Helm controller stops waiting for the Cluster to become ready, and the install fails. Ready and Released become False with reason InstallFailed, WorkloadsReady stays False, and the cause, the exceeded quota, shows only in the namespace’s events.',
    ), 'quota', { conditions: [`Ready=False InstallFailed: ${fail}`, `Released=False InstallFailed: ${fail}`, NOT_OPERATIONAL] }, {
      tool: `$ kubectl get events -n tenant-academy --sort-by=.lastTimestamp | grep -i quota\n16s   Warning   FailedCreate   job/postgres-orders-1-initdb   ${event}`,
      note: cap('Приложение принято, а его поды не прошли квоту тенанта.', 'The application was accepted, and its pods did not pass the tenant’s quota.'),
    });
    return out;
  }

  const nodes = place(n);
  const pods: Pod[] = [];
  nodes.forEach((node, i) => {
    const pod: Pod = { name: `postgres-orders-${i + 1}`, node, primary: i === 0 };
    pods.push(pod);
    const used = BASE_GIB[node] + PRESETS[preset].gib;
    push(`pod-${i + 1}`, i === 0
      ? cap(
        `Оператор CloudNativePG видит новый Cluster и создаёт первый экземпляр, \`${pod.name}\`, с томом 2 ГиБ на классе \`local\`. Скедулер ставит его на ${NODES[node]}, где свободной памяти больше всего, и экземпляр занимает там ${gib(PRESETS[preset].gib).ru} ГиБ. Этот экземпляр становится основным и принимает запись.`,
        `The CloudNativePG operator sees the new Cluster and creates the first instance, \`${pod.name}\`, with a 2 GiB volume of class \`local\`. The scheduler puts it on ${NODES[node]}, the node with the most free memory, where it takes ${gib(PRESETS[preset].gib).en} GiB. It becomes the primary and takes the writes.`,
      )
      : cap(
        `Оператор создаёт реплику \`${pod.name}\`, которая копирует данные с основного экземпляра. Скедулер ставит её на ${NODES[node]}, где ещё нет экземпляра этой базы, поэтому при отказе одного узла база не потеряет ${n === 2 ? 'оба экземпляра' : 'больше одного экземпляра'}. Память узла заполнена на ${gib(used).ru} ГиБ из ${gib(NODE_GIB).ru}.`,
        `The operator creates the replica \`${pod.name}\`, which copies the data from the primary. The scheduler puts it on ${NODES[node]}, where no instance of this database runs yet, so the loss of one node does not take down ${n === 2 ? 'both instances' : 'more than one instance'}. The node’s memory is now ${gib(used).en} GiB of ${gib(NODE_GIB).en}.`,
      ), `node${node}`, { pods: [...pods], at: `node${node}` as Spot, from: 'cnpg', card: [pod.name, t(bi(`${cpuRu(PRESETS[preset].cpu)}, ${gib(PRESETS[preset].gib).ru} ГиБ памяти`, `${PRESETS[preset].cpu} CPU, ${gib(PRESETS[preset].gib).en} GiB of memory`))] });
  });
  push('services', cap(
    'Оператор создаёт три Service: `postgres-orders-rw` указывает на основной экземпляр и годится для записи, `postgres-orders-ro` только на реплики, а `postgres-orders-r` на любой экземпляр. Приложение тенанта подключается по этим именам, не зная, где работает основной экземпляр.',
    'The operator creates three Services: `postgres-orders-rw` points to the primary and is used for writes, `postgres-orders-ro` only to the replicas, and `postgres-orders-r` to any instance. The tenant’s application connects by these names without knowing where the primary runs.',
  ), 'cnpg', { services: true });
  push('ready', cap(
    `WorkloadMonitor видит ${n} из ${n} рабочих экземпляров, и WorkloadsReady становится True. Контроллер Helm дождался готовности Cluster, поэтому Ready и Released тоже True. В эталонной записи от ${door === 'console' ? 'нажатия кнопки создания' : `\`${door} apply\``} до этой минуты прошло около двух с половиной минут.`,
    `The WorkloadMonitor sees ${n} of ${instEn(n)} working, and WorkloadsReady becomes True. The Helm controller saw the Cluster become ready, so Ready and Released are True as well. In the reference recording this took about two and a half minutes from ${door === 'console' ? 'pressing the create button' : `\`${door} apply\``}.`,
  ), 'api', {
    conditions: [
      `Ready=True InstallSucceeded: Helm install succeeded for release ${REL}.v1 with chart ${CHART}`,
      `Released=True InstallSucceeded: Helm install succeeded for release ${REL}.v1 with chart ${CHART}`,
      'WorkloadsReady=True WorkloadMonitorCheck: All workloads are operational',
    ],
  });
  return out;
}

// ── drawing ─────────────────────────────────────────────────────────────

const BOX: Record<'door' | 'api' | 'hr' | 'helm' | 'cnpg', { x: number; y: number; w: number; h: number }> = {
  door: { x: 16, y: 24, w: 150, h: 76 },
  api: { x: 196, y: 24, w: 160, h: 76 },
  hr: { x: 386, y: 24, w: 160, h: 76 },
  helm: { x: 386, y: 128, w: 160, h: 64 },
  cnpg: { x: 584, y: 24, w: 180, h: 168 },
};
const NODE_X = [16, 278, 540];
const NODE_Y = 236;
const NODE_W = 224;
const mid = (b: { x: number; y: number; w: number; h: number }): Pt => [b.x + b.w / 2, b.y + b.h / 2];
/** The travelling envelope: wide enough for its longest line, «webhook: no endpoints» and the size of an instance. */
const ENV_W = 196;
const POS: Record<Spot, Pt> = {
  door: [Math.max(mid(BOX.door)[0], ENV_W / 2 + 4), 132], api: [mid(BOX.api)[0], 132], hr: [mid(BOX.hr)[0], 214], helm: [mid(BOX.helm)[0], 214], cnpg: [mid(BOX.cnpg)[0], 214],
  node0: [NODE_X[0] + NODE_W / 2, 214], node1: [NODE_X[1] + NODE_W / 2, 214], node2: [NODE_X[2] + NODE_W / 2, 214],
};
const DOOR_NAME: Record<string, Bi> = { console: bi('Консоль', 'Console'), kubectl: bi('kubectl', 'kubectl'), terraform: bi('Terraform', 'Terraform') };

function draw(g: SVGGElement, f: Frame<OrderState>, v: { animate: boolean; p: Params }) {
  const s = f.state;
  const add = (...xs: SVGElement[]) => xs.forEach((x) => g.append(x));
  const door = String(v.p.door);
  const preset = PRESETS[s.preset ?? String(v.p.preset)] ?? PRESETS['t1.micro'];
  const failed = s.conditions.some((c) => c.startsWith('Ready=False'));
  // wires
  // Each wire is signed with what the block on its left does to the one on its right and opens the right block's card.
  const wire = (card: string, ln: SVGElement, label: Bi, at: Pt, anchor: 'start' | 'middle' = 'middle') =>
    g.append(el(card, scene, '', ln, text(at[0], at[1], t(label), 'dx-small dx-muted', 0, anchor)));
  wire('api', line([BOX.door.x + BOX.door.w, 62], [BOX.api.x, 62], 'wire'), bi('создаёт Postgres', 'creates Postgres'), [(BOX.door.x + BOX.door.w + BOX.api.x) / 2, 14]);
  wire('hr', line([BOX.api.x + BOX.api.w, 62], [BOX.hr.x, 62], s.hr ? 'wire' : 'wire-dash'), bi('создаёт HelmRelease', 'creates HelmRelease'), [(BOX.api.x + BOX.api.w + BOX.hr.x) / 2, 14]);
  wire('helm', line([mid(BOX.hr)[0], BOX.hr.y + BOX.hr.h], [mid(BOX.helm)[0], BOX.helm.y], s.hr ? 'wire' : 'wire-dash'), bi('передаёт чарт', 'hands over the chart'), [mid(BOX.hr)[0] + 8, 118], 'start');
  wire('cnpg', line([BOX.helm.x + BOX.helm.w, 160], [BOX.cnpg.x, 160], s.cluster ? 'wire' : failed ? 'wire-err' : 'wire-dash'), bi('Cluster', 'Cluster'), [(BOX.helm.x + BOX.helm.w + BOX.cnpg.x) / 2, 152]);
  // door
  g.append(el('door', scene, '', rect(BOX.door.x, BOX.door.y, BOX.door.w, BOX.door.h, 'box'),
    text(mid(BOX.door)[0], BOX.door.y + 22, t(bi('Дверь', 'Door')), 'dx-small dx-muted', 0, 'middle'),
    text(mid(BOX.door)[0], BOX.door.y + 44, t(DOOR_NAME[door] ?? DOOR_NAME.console), 'dx-big', 0, 'middle'),
    text(mid(BOX.door)[0], BOX.door.y + 64, t(bi('администратор academy', 'academy admin')), 'dx-small dx-muted', 0, 'middle')));
  // api with the application and its conditions
  const ready = s.conditions.find((c) => c.startsWith('Ready='))?.split(' ')[0].slice(6) ?? (s.app ? 'Unknown' : '—');
  const wl = s.conditions.find((c) => c.startsWith('WorkloadsReady='))?.split(' ')[0].slice(15) ?? '—';
  g.append(el('api', scene, s.app ? '' : 'pale', rect(BOX.api.x, BOX.api.y, BOX.api.w, BOX.api.h, s.app ? (failed ? 'box box-err' : ready === 'True' ? 'box box-ok' : 'box box-ns') : 'box'),
    text(mid(BOX.api)[0], BOX.api.y + 20, 'cozystack-api', 'dx-mono dx-small', 0, 'middle'),
    text(mid(BOX.api)[0], BOX.api.y + 38, s.app ? 'Postgres orders' : t(bi('приложения нет', 'no application')), 'dx-small', 0, 'middle'),
    text(mid(BOX.api)[0], BOX.api.y + 54, `Ready ${ready}`, ready === 'True' ? 'dx-mono dx-small dx-okt' : ready === 'False' ? 'dx-mono dx-small dx-errt' : 'dx-mono dx-small', 0, 'middle'),
    text(mid(BOX.api)[0], BOX.api.y + 68, `WorkloadsReady ${wl}`, wl === 'True' ? 'dx-mono dx-small dx-okt' : wl === 'False' ? 'dx-mono dx-small dx-errt' : 'dx-mono dx-small', 0, 'middle')));
  // HelmRelease and helm-controller
  g.append(el('hr', scene, s.hr ? '' : 'pale', rect(BOX.hr.x, BOX.hr.y, BOX.hr.w, BOX.hr.h, s.hr ? (failed ? 'box box-err' : ready === 'True' ? 'box box-ok' : 'box box-ns') : 'box'),
    text(mid(BOX.hr)[0], BOX.hr.y + 22, 'HelmRelease', 'dx-small', 0, 'middle'),
    text(mid(BOX.hr)[0], BOX.hr.y + 40, 'postgres-orders', 'dx-mono dx-small', 0, 'middle'),
    text(mid(BOX.hr)[0], BOX.hr.y + 58, 'chart: postgres', 'dx-mono dx-small dx-muted', 0, 'middle')));
  g.append(el('helm', scene, s.hr ? '' : 'pale', rect(BOX.helm.x, BOX.helm.y, BOX.helm.w, BOX.helm.h, 'box box-proc'),
    text(mid(BOX.helm)[0], BOX.helm.y + 26, 'helm-controller', 'dx-mono dx-small', 0, 'middle'),
    text(mid(BOX.helm)[0], BOX.helm.y + 44, t(bi('Flux ставит чарт', 'Flux installs the chart')), 'dx-small dx-muted', 0, 'middle')));
  // the operator with its Cluster and Services
  g.append(el('cnpg', scene, s.cluster ? '' : 'pale', rect(BOX.cnpg.x, BOX.cnpg.y, BOX.cnpg.w, BOX.cnpg.h, s.refused ? 'box box-warn' : 'box box-proc'),
    text(mid(BOX.cnpg)[0], BOX.cnpg.y + 20, t(bi('оператор CloudNativePG', 'CloudNativePG operator')), 'dx-small', 0, 'middle'),
    text(mid(BOX.cnpg)[0], BOX.cnpg.y + 40, s.cluster ? `Cluster postgres-orders` : '', 'dx-mono dx-small', 0, 'middle'),
    text(mid(BOX.cnpg)[0], BOX.cnpg.y + 56, s.refused ? 'Setting up primary' : s.pods.length ? `${s.pods.length}/${Number(v.p.replicas)} ready` : '', s.refused ? 'dx-mono dx-small dx-errt' : 'dx-mono dx-small dx-muted', 0, 'middle')));
  if (s.services) {
    ['rw', 'ro', 'r'].forEach((k, i) => g.append(el(`svc-${k}`, scene, '', rect(BOX.cnpg.x + 10, BOX.cnpg.y + 72 + i * 30, BOX.cnpg.w - 20, 24, 'chip', 4),
      text(mid(BOX.cnpg)[0], BOX.cnpg.y + 88 + i * 30, `svc postgres-orders-${k}`, 'dx-mono dx-small', 0, 'middle'))));
  }
  if (s.refused) {
    g.append(el('quota', scene, '', rect(BOX.cnpg.x + 10, BOX.cnpg.y + 72, BOX.cnpg.w - 20, 54, 'box box-err', 4),
      text(mid(BOX.cnpg)[0], BOX.cnpg.y + 92, 'tenant-quota', 'dx-mono dx-small', 0, 'middle'),
      text(mid(BOX.cnpg)[0], BOX.cnpg.y + 110, 'limits.cpu 4 > 2', 'dx-mono dx-small dx-errt', 0, 'middle')));
  }
  // nodes with their memory
  NODES.forEach((name, i) => {
    const x = NODE_X[i];
    const pods = s.pods.filter((p) => p.node === i);
    const used = BASE_GIB[i] + pods.length * preset.gib;
    const unit = (NODE_W - 24) / NODE_GIB;
    g.append(el(`node${i}`, scene, '', rect(x, NODE_Y, NODE_W, 190, 'box'),
      text(x + 12, NODE_Y + 22, name, 'dx-big'),
      text(x + 12, NODE_Y + 40, t(bi(`память: ${gib(used).ru} из ${gib(NODE_GIB).ru} ГиБ`, `memory: ${gib(used).en} of ${gib(NODE_GIB).en} GiB`)), 'dx-small dx-muted'),
      rect(x + 12, NODE_Y + 50, NODE_W - 24, 14, 'fill-idle', 3),
      rect(x + 12, NODE_Y + 50, BASE_GIB[i] * unit, 14, 'fill-mem', 3),
      // An instance takes a fraction of a percent of a large node: its part of the bar is never thinner than 5 px, so it stays visible.
      pods.length ? rect(x + 12 + BASE_GIB[i] * unit, NODE_Y + 50, Math.max(5 * pods.length, pods.length * preset.gib * unit), 14, 'fill-ok', 3) : null));
    pods.forEach((p, k) => {
      g.append(el(`pod-${p.name}`, scene, '', rect(x + 12, NODE_Y + 76 + k * 54, NODE_W - 24, 46, 'box box-ok', 4),
        text(x + 22, NODE_Y + 94 + k * 54, p.name, 'dx-mono dx-small'),
        text(x + 22, NODE_Y + 112 + k * 54, `${p.primary ? 'primary' : 'replica'} · ${preset.gib < 1 ? `${preset.gib * 1024}Mi` : `${preset.gib}Gi`} · pvc 2Gi`, 'dx-mono dx-small dx-muted')));
    });
  });
  // the card that travels
  if (s.at && s.card) {
    const from = s.from ? POS[s.from] : undefined;
    g.append(mover(from, POS[s.at], { narrow: false, p: v.p, animate: v.animate }, envelope(s.card, failed ? 'kill' : '', ENV_W)));
  }
}

export const orderScene: Scene<OrderState> = {
  id: 'cozy.x.order-path',
  title: bi('Путь заказа', 'The order path'),
  summary: bi(
    'Заказ базы Postgres идёт от двери, через которую его подали, к API-серверу Cozystack и превращается в HelmRelease, контроллер Helm ставит чарт, а оператор CloudNativePG раскладывает экземпляры по трём узлам. На каждом шаге видно, что изменилось в условиях Ready и WorkloadsReady приложения. Шкала памяти узла показывает, что уже занято платформой и сколько добавили экземпляры базы.',
    'An order for a Postgres database goes from the door it came through to the Cozystack API server, turns into a HelmRelease, the Helm controller installs the chart, and the CloudNativePG operator lays the instances out over three nodes. Each step shows what changed in the application’s Ready and WorkloadsReady conditions. A node’s memory bar shows what the platform already uses there and how much the database instances added.',
  ),
  legend: [
    { cls: 'sw-env', text: bi('Конверт: заказ и объекты, которые он порождает', 'Envelope: the order and the objects it gives rise to') },
    { cls: 'sw-mem', text: bi('Память узла, занятая платформой', 'Node memory used by the platform') },
    { cls: 'sw-run', text: bi('Память узла, занятая экземплярами базы', 'Node memory used by the database instances') },
    { cls: 'sw-err', text: bi('Красная рамка: здесь заказ остановился', 'Red frame: the order stopped here') },
  ],
  knobs: [
    {
      id: 'door',
      label: bi('Через какую дверь администратор подаёт заказ', 'Which door the administrator uses for the order'),
      kind: 'choice',
      default: 'console',
      group: bi('Заказ', 'The order'),
      options: [
        { id: 'console', label: bi('консоль Cozystack', 'the Cozystack console') },
        { id: 'kubectl', label: bi('kubectl apply', 'kubectl apply') },
        { id: 'terraform', label: bi('terraform apply', 'terraform apply') },
      ],
    },
    { id: 'replicas', label: bi('Сколько экземпляров PostgreSQL заказано (replicas)', 'How many PostgreSQL instances are ordered (replicas)'), kind: 'range', default: 2, min: 1, max: 3, step: 1, group: bi('Заказ', 'The order') },
    {
      id: 'preset',
      label: bi('Размер экземпляра (resourcesPreset)', 'Instance size (resourcesPreset)'),
      kind: 'choice',
      default: 't1.micro',
      group: bi('Заказ', 'The order'),
      options: Object.entries(PRESETS).map(([id, x]) => ({ id, label: bi(`${id}: ${cpuRu(x.cpu)}, ${gib(x.gib).ru} ГиБ`, `${id}: ${x.cpu} CPU, ${gib(x.gib).en} GiB`) })),
    },
  ],
  breaks: [
    { id: 'operator', label: bi('Оператор CloudNativePG остановлен вместе со своим admission webhook, который проверяет каждый новый объект Cluster', 'The CloudNativePG operator is stopped together with its admission webhook, which checks every new Cluster object') },
    { id: 'quota', label: bi('Администратор платформы уменьшил квоту тенанта academy до 2\u00a0процессоров, а заказ просит экземпляр t1.large на 4\u00a0процессора', 'The platform administrator cut the quota of tenant academy to 2\u00a0CPUs, while the order asks for a t1.large instance of 4\u00a0CPUs') },
  ],
  asks: [
    {
      id: 'operator',
      prompt: bi('Оператор CloudNativePG остановлен, и его admission webhook, который проверяет объекты Cluster, тоже не отвечает. Администратор заказывает базу. На каком шаге заказ остановится?', 'The CloudNativePG operator is stopped, and its admission webhook that checks Cluster objects does not answer either. The administrator orders a database. At which step will the order stop?'),
      options: [
        { id: 'api', text: bi('cozystack-api откажется принять приложение Postgres', 'cozystack-api refuses to accept the Postgres application') },
        { id: 'hr', text: bi('Установка HelmRelease завершится ошибкой: объект Cluster не создастся', 'The HelmRelease install fails: the Cluster object is not created') },
        { id: 'pods', text: bi('Объект Cluster создастся, а поды так и не появятся', 'The Cluster object is created, and the pods never appear') },
      ],
      trigger: (c) => c.kind === 'break' && c.id === 'operator' && c.on,
      resolve: (frames) => {
        const s = frames[frames.length - 1].state;
        return !s.app ? 'api' : !s.cluster ? 'hr' : 'pods';
      },
      why: bi('Оператор не только создаёт поды: его admission webhook проверяет каждый объект Cluster, и в чарте CloudNativePG у этой проверки `failurePolicy: Fail`. Пока webhook не отвечает, Kubernetes не создаёт Cluster, и ошибку показывает HelmRelease.', 'The operator does more than create pods: its admission webhook checks every Cluster object, and the CloudNativePG chart sets `failurePolicy: Fail` for that check. While the webhook does not answer, Kubernetes does not create the Cluster, and the HelmRelease shows the error.'),
    },
    {
      id: 'quota',
      prompt: bi('Администратор платформы уменьшил квоту тенанта до 2\u00a0процессоров, а экземпляр заказанной базы просит лимит в 4\u00a0процессора. Примет ли cozystack-api объект Postgres?', 'The platform administrator cut the tenant’s quota to 2\u00a0CPUs, while an instance of the ordered database asks for a limit of 4\u00a0CPUs. Will cozystack-api accept the Postgres object?'),
      options: [
        { id: 'accepted', text: bi('Примет, а под отклонит квота тенанта', 'It accepts it, and the tenant’s quota refuses the pod') },
        { id: 'refused', text: bi('Не примет и сразу ответит ошибкой о квоте', 'It refuses it and replies with a quota error at once') },
      ],
      trigger: (c) => c.kind === 'break' && c.id === 'quota' && c.on,
      resolve: (frames) => (frames[frames.length - 1].state.app ? 'accepted' : 'refused'),
      why: bi('При создании Cozystack проверяет квоту только у дочерних тенантов. Приложение принимается, а квоту применяет Kubernetes, когда оператор пытается создать под, поэтому отказ виден в событиях, а не в ответе на заказ.', 'At creation Cozystack checks the quota only for child tenants. The application is accepted, and Kubernetes applies the quota when the operator tries to create a pod, so the refusal shows in the events, not in the reply to the order.'),
    },
  ],
  cards: {
    door: { title: bi('Дверь заказа', 'The door of the order'), what: bi('Дверь — способ подать заказ: консоль, kubectl или Terraform. Все три отправляют в API Cozystack один и тот же объект Postgres, и по объекту нельзя узнать, через какую дверь он пришёл: `cozystack-api` хранит заказ как HelmRelease и этого не запоминает.', 'A door is the way an order is placed: the console, kubectl or Terraform. All three send the Cozystack API the same Postgres object, and the object does not tell which door it came through: `cozystack-api` keeps the order as a HelmRelease and does not remember that.'), who: bi('Дверь выбирает администратор тенанта, который подаёт заказ.', 'The tenant administrator who places the order picks the door.'), see: 'kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o yaml' },
    api: { title: 'cozystack-api', what: bi('API-сервер группы `apps.cozystack.io`. Он проверяет права и схему, хранит приложение как HelmRelease и показывает его условия Ready, Released и WorkloadsReady.', 'The API server of the group `apps.cozystack.io`. It checks rights and the schema, keeps the application as a HelmRelease and shows its conditions Ready, Released and WorkloadsReady.'), who: bi('Сервер ставит платформа, и он работает в пространстве имён `cozy-system`.', 'The platform installs the server, and it runs in the namespace `cozy-system`.'), see: "kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{\"\\n\"}{end}'" },
    hr: { title: 'HelmRelease postgres-orders', what: bi('Запись о том, какой чарт и с какими значениями установить. Её условие Ready приложение повторяет как свои Ready и Released.', 'The record of which chart to install with which values. The application repeats its Ready condition as its own Ready and Released.'), who: bi('HelmRelease создаёт cozystack-api по заказу.', 'cozystack-api creates the HelmRelease from the order.'), see: 'kubectl get hr -n tenant-academy postgres-orders' },
    helm: { title: 'helm-controller', what: bi('Контроллер Flux, который устанавливает и обновляет чарты по объектам HelmRelease и ждёт готовности созданных объектов до 10 минут.', 'The Flux controller that installs and upgrades charts from HelmRelease objects and waits up to 10 minutes for the created objects to become ready.'), who: bi('Контроллер ставит платформа вместе с Flux.', 'The platform installs the controller together with Flux.'), see: 'kubectl describe hr -n tenant-academy postgres-orders' },
    cnpg: { title: bi('Оператор CloudNativePG', 'The CloudNativePG operator'), what: bi('Оператор, который по объекту Cluster создаёт экземпляры PostgreSQL, их тома и Service, назначает основной экземпляр, а когда тот пропадает, делает основным экземпляром одну из реплик.', 'The operator that creates PostgreSQL instances, their volumes and Services from a Cluster object, picks the primary and fails over to a replica when the primary is lost.'), who: bi('Оператор ставит платформа, и он работает в пространстве имён `cozy-postgres-operator`.', 'The platform installs the operator, and it runs in the namespace `cozy-postgres-operator`.'), see: 'kubectl get clusters.postgresql.cnpg.io -n tenant-academy' },
    quota: { title: 'tenant-quota', what: bi('Квота тенанта, которая не пропускает под экземпляра: он просит больше процессоров, чем у тенанта есть.', 'The tenant’s quota, which does not let the instance’s pod through: it asks for more CPU than the tenant has.'), who: bi('Квоту создаёт Cozystack по полю `spec.resourceQuotas` тенанта.', 'Cozystack creates the quota from the tenant’s field `spec.resourceQuotas`.'), see: 'kubectl get resourcequota -n tenant-academy' },
    'svc-rw': { title: 'postgres-orders-rw', what: bi('Service, который указывает на основной экземпляр. Через него приложение пишет в базу.', 'The Service that points to the primary. The application writes to the database through it.'), who: bi('Этот объект создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this object.'), see: 'kubectl get svc -n tenant-academy' },
    'svc-ro': { title: 'postgres-orders-ro', what: bi('Service, который указывает только на реплики. Через него удобно читать отчёты, не нагружая основной экземпляр.', 'The Service that points only to the replicas. Reports can read through it without loading the primary.'), who: bi('Этот объект создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this object.'), see: 'kubectl get svc -n tenant-academy' },
    'svc-r': { title: 'postgres-orders-r', what: bi('Service, который указывает на любой экземпляр, основной или реплику.', 'The Service that points to any instance, the primary or a replica.'), who: bi('Этот объект создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this object.'), see: 'kubectl get svc -n tenant-academy' },
    node0: { title: 'srv1', what: bi('Узел кластера с 32\u00a0процессорами и 124,8\u00a0ГиБ памяти для подов, как у серверов в лабораторных. Шкала показывает память, занятую службами платформы и экземплярами базы.', 'A cluster node with 32\u00a0CPUs and 124.8\u00a0GiB of memory for pods, like the servers in the labs. The bar shows the memory used by the platform’s services and by the database instances.'), who: bi('Узел в кластер добавляет администратор платформы.', 'The platform administrator adds the node to the cluster.'), see: 'kubectl describe node srv1' },
    node1: { title: 'srv2', what: bi('Узел кластера с 32\u00a0процессорами и 124,8\u00a0ГиБ памяти для подов, как у серверов в лабораторных. Шкала показывает память, занятую службами платформы и экземплярами базы.', 'A cluster node with 32\u00a0CPUs and 124.8\u00a0GiB of memory for pods, like the servers in the labs. The bar shows the memory used by the platform’s services and by the database instances.'), who: bi('Узел в кластер добавляет администратор платформы.', 'The platform administrator adds the node to the cluster.'), see: 'kubectl describe node srv2' },
    node2: { title: 'srv3', what: bi('Узел кластера с 32\u00a0процессорами и 124,8\u00a0ГиБ памяти для подов, как у серверов в лабораторных. Шкала показывает память, занятую службами платформы и экземплярами базы.', 'A cluster node with 32\u00a0CPUs and 124.8\u00a0GiB of memory for pods, like the servers in the labs. The bar shows the memory used by the platform’s services and by the database instances.'), who: bi('Узел в кластер добавляет администратор платформы.', 'The platform administrator adds the node to the cluster.'), see: 'kubectl describe node srv3' },
    'pod-postgres-orders-1': { title: 'postgres-orders-1', what: bi('Первый экземпляр базы, основной: он принимает запись. У него свой том на классе `local`, данные на другие узлы копирует сам PostgreSQL.', 'The first instance of the database, the primary: it takes the writes. It has its own volume of class `local`; PostgreSQL itself copies the data to the other nodes.'), who: bi('Этот объект создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this object.'), see: 'kubectl get pods -n tenant-academy -o wide' },
    'pod-postgres-orders-2': { title: 'postgres-orders-2', what: bi('Реплика: копирует данные с основного экземпляра и может стать основным экземпляром, если тот пропадёт.', 'A replica: it copies the data from the primary and can become the primary if that one is lost.'), who: bi('Этот объект создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this object.'), see: 'kubectl get pods -n tenant-academy -o wide' },
    'pod-postgres-orders-3': { title: 'postgres-orders-3', what: bi('Вторая реплика на третьем узле.', 'The second replica, on the third node.'), who: bi('Этот объект создаёт оператор CloudNativePG.', 'The CloudNativePG operator creates this object.'), see: 'kubectl get pods -n tenant-academy -o wide' },
  },
  size: () => ({ w: 780, h: 440 }),
  // The instance size knob shows the size the run orders: the quota break orders t1.large.
  knobsFor: (f): Params => (f.state.preset ? { preset: f.state.preset } : {}),
  done: bi('Заказ дошёл до готовой базы. Теперь смените дверь или размер экземпляра либо сломайте заказ в разделе «Сломать».', 'The order reached a ready database. Now change the door or the instance size, or break the order under “Break it”.'),
  cardUnderStage: true,
  compactPhone: true,
  scrollOnPhone: true,
  run: orderRun,
  draw: (g, f, v) => draw(g, f, v),
  below(f) {
    const s = f.state;
    if (!s.conditions.length) return null;
    const cmd = "$ kubectl get postgreses.apps.cozystack.io -n tenant-academy orders -o jsonpath='{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{\"\\n\"}{end}'";
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl', 'What kubectl shows'))), h('pre.dx-term.dx-wrap', {}, [cmd, ...s.conditions].join('\n')));
  },
  delta(_prev, next, c) {
    const last = next[next.length - 1].state;
    if (c.kind === 'param' && c.id === 'door') return bi('Дверь сменилась, а дальше путь тот же: в API приходит тот же объект Postgres.', 'The door changed, and the rest of the path is the same: the same Postgres object reaches the API.');
    if (c.kind === 'param' && c.id === 'replicas') return bi(`Теперь база состоит из ${last.pods.length === 1 ? 'одного экземпляра' : `${last.pods.length}\u00a0экземпляров`}, и каждый стоит на своём узле.`, last.pods.length === 1 ? 'There is now one instance, on a node of its own.' : `There are now ${last.pods.length} instances, each on a node of its own.`);
    if (c.kind === 'param' && c.id === 'preset') return bi(`Каждый экземпляр теперь занимает ${gib(PRESETS[String(c.value)].gib).ru} ГиБ памяти узла: это число стоит в плашке экземпляра и добавилось к подписи шкалы. На узле со 124,8 ГиБ такая доля почти не меняет ширину зелёной части шкалы.`, `Each instance now takes ${gib(PRESETS[String(c.value)].gib).en} GiB of node memory: the figure is on the instance’s box and is added to the bar’s caption. On a node with 124.8 GiB such a share hardly changes the width of the green part of the bar.`);
    return null;
  },
};

// `draw` needs the scene for its cards; keep one reference.
const scene = orderScene;
