// The live model beside the terminal: the version's scheduler queue and the
// three nodes with the pods it bound to them. Every second the panel reads
// pods and nodes from the apiserver in the version's own API, so a pod chip
// leaves the queue and lands on a node at the moment the real scheduler
// writes the binding, then turns green when the node reports it running.
// Each chip and node opens a card that explains it in the terms of that
// version: which field holds the binding, how the node learns about pods.

import { clear, h } from '../../core/dom';
import { bi, t, type Bi } from '../../core/i18n';
import type { NodeProfile } from './nodes/profile';
import { nodesPath, normalizeNode, normalizePod, podsPath, type NodeSpec, type NodeView, type PodView } from './nodes/shapes';
import type { Http } from './nodes/kubelet';

export interface ClusterState {
  pods: PodView[];
  nodes: NodeView[];
}

/** Reads pods and nodes in the API version the nodes use. */
export async function readCluster(http: Http, apiVersion: string): Promise<ClusterState> {
  const [p, n] = await Promise.all([http('GET', podsPath(apiVersion)), http('GET', nodesPath(apiVersion))]);
  return {
    pods: p.status === 200 ? (p.body?.items ?? []).map((o: Record<string, unknown>) => normalizePod(o, apiVersion)) : [],
    // v1beta1 minion lists of 2014 carried the nodes in "minions" before "items" took over.
    nodes: n.status === 200 ? (n.body?.items ?? n.body?.minions ?? []).map((o: Record<string, unknown>) => normalizeNode(o, apiVersion)) : [],
  };
}

/** How a node of this version learns about the pods bound to it, in one sentence. */
export function howNodeLearns(p: NodeProfile, node: string): Bi {
  if (p.manifests === 'etcd-hosts') return bi(
    `Узел ${node} читает список своих подов прямо из etcd, по ключу /registry/hosts/${node}/kubelet, а apiserver раз в несколько секунд спрашивает узел по HTTP (/podInfo), работают ли контейнеры.`,
    `Node ${node} reads its pod list straight from etcd, key /registry/hosts/${node}/kubelet, and the apiserver asks the node over HTTP (/podInfo) every few seconds whether the containers run.`);
  if (p.manifests === 'etcd-boundpods') return bi(
    `Узел ${node} читает объект BoundPods из etcd, по ключу /registry/nodes/${node}/boundpods, а apiserver опрашивает узел по HTTP, чтобы узнать статус подов.`,
    `Node ${node} reads a BoundPods object from etcd, key /registry/nodes/${node}/boundpods, and the apiserver polls the node over HTTP for pod status.`);
  if (p.podInfo !== 'none') return bi(
    `Узел ${node} узнаёт о своих подах у apiserver, а статус подов apiserver всё ещё выясняет сам, опрашивая узел по HTTP.`,
    `Node ${node} learns about its pods from the apiserver, while the apiserver still polls the node over HTTP for pod status.`);
  return bi(
    `Узел ${node} узнаёт о своих подах у apiserver и сам записывает в API их статус и статус узла${p.lease ? ', а ещё каждые несколько секунд продлевает свой Lease, по которому control plane понимает, что узел жив' : ''}.`,
    `Node ${node} learns about its pods from the apiserver and writes their status and its own status to the API${p.lease ? ', renewing its Lease every few seconds so the control plane knows it is alive' : ''}.`);
}

const PHASE_TEXT: Record<string, Bi> = {
  Pending: bi('ждёт: узел ещё не сообщил, что контейнеры запущены', 'pending: the node has not reported its containers as started yet'),
  Running: bi('работает: узел сообщил, что контейнеры запущены', 'running: the node reported its containers as started'),
  Succeeded: bi('завершён: контейнеры задания отработали с кодом 0', 'succeeded: the job’s containers exited with code 0'),
  Failed: bi('завершился с ошибкой', 'failed'),
  Unknown: bi('состояние неизвестно', 'state unknown'),
};

export interface Panel {
  el: HTMLElement;
  update(s: ClusterState): void;
  /** A sentence about the last change, shown under the model. */
  say(text: Bi): void;
  dispose(): void;
}

export function mountPanel(version: string, profile: NodeProfile, specs: NodeSpec[]): Panel {
  const now = h('p.tm-now', { role: 'status', 'aria-live': 'polite' }, t(bi('Скедулер ждёт подов. Создайте под в терминале, и он появится в очереди над узлами.', 'The scheduler is waiting for pods. Create one in the terminal and it appears in the queue above the nodes.')));
  const card = h('div.tm-card', { hidden: true, role: 'region', 'aria-label': t(bi('Карточка элемента', 'Element card')) });
  const queue = h('div.tm-chips.tm-queue-chips');
  const queueBox = h('div.tm-queue', {},
    h('p.tm-queue-title', {}, t(bi(`Очередь скедулера ${version}: поды, которым ещё не выбран узел`, `The ${version} scheduler’s queue: pods without a node yet`))),
    queue);
  const nodeBoxes = new Map<string, { box: HTMLElement; chips: HTMLElement; ready: HTMLElement; fill: HTMLElement; count: HTMLElement }>();
  const nodesRow = h('div.tm-nodes');
  for (const n of specs) {
    const chips = h('div.tm-chips');
    const ready = h('span.tm-ready', { 'data-ready': 'Unknown' }, t(bi('ещё не в API', 'not in the API yet')));
    const fill = h('span.tm-fill');
    const count = h('span.tm-count', {}, '0');
    const head = h('button.tm-node-head', { type: 'button', 'aria-label': t(bi(`Узел ${n.name}: что это`, `Node ${n.name}: what it is`)) }, h('b', {}, n.name), ' ', ready);
    head.addEventListener('click', () => showNode(n));
    const box = h('section.tm-node', { 'data-node': n.name },
      head,
      h('p.tm-node-meta', {}, `${n.ip} · ${n.cpu} CPU · ${n.memoryMi / 1024} GiB`),
      h('div.tm-bar', { title: t(bi(`Сколько подов из ${n.pods} уже на узле`, `How many of ${n.pods} pods are on the node`)) }, fill),
      h('p.tm-node-meta', {}, count, ' ', t(bi(`из ${n.pods} подов`, `of ${n.pods} pods`))),
      chips);
    nodeBoxes.set(n.name, { box, chips, ready, fill, count });
    nodesRow.append(box);
  }
  const legend = h('p.tm-legend', {},
    h('span.tm-chip.tm-pending', {}, 'Pending'), ' ', t(bi('под ждёт узла или запуска контейнеров;', 'the pod waits for a node or for its containers;')), ' ',
    h('span.tm-chip.tm-running', {}, 'Running'), ' ', t(bi('узел сообщил, что под работает;', 'the node reported the pod running;')), ' ',
    h('span.tm-chip.tm-succeeded', {}, 'Succeeded'), ' ', t(bi('под задания завершился. Щёлкните под или узел, чтобы прочитать, что он такое.', 'a job pod finished. Click a pod or a node to read what it is.')));
  const el = h('section.tm-cluster', { 'aria-label': t(bi('Узлы и поды', 'Nodes and pods')) },
    h('h3', {}, t(bi('Узлы и поды', 'Nodes and pods'))), legend, queueBox, nodesRow, now, card);

  let pods: PodView[] = [];
  const seen = new Set<string>();

  function openCard(title: string, ...body: (Node | string)[]) {
    clear(card);
    const close = h('button.btn.small.ghost', { type: 'button' }, t(bi('Закрыть', 'Close')));
    close.addEventListener('click', () => { card.hidden = true; });
    card.append(h('h4', {}, title), ...body, close);
    card.hidden = false;
  }

  function showNode(n: NodeSpec) {
    openCard(t(bi(`Узел ${n.name}`, `Node ${n.name}`)),
      h('p', {}, t(bi(
        `Это рабочий сервер кластера с адресом ${n.ip}, двумя процессорными ядрами и 4 ГиБ памяти. Вместо настоящего kubelet на нём работает программа на JavaScript, которая говорит с control plane так, как говорил kubelet версии ${version}, но контейнеров не запускает.`,
        `This is a worker server at ${n.ip} with two cores and 4 GiB of memory. Instead of a real kubelet, a JavaScript program talks to the control plane the way the ${version} kubelet did, without running containers.`))),
      h('p', {}, t(howNodeLearns(profile, n.name))),
      h('p', {}, t(bi('Посмотреть на узел из терминала можно командой ', 'To see the node from the terminal, run ')), h('code', {}, profile.manifests === 'etcd-hosts' ? 'kubecfg list minions' : `kubectl get ${profile.registers ? 'nodes' : 'minions'}`), '.'));
  }

  function showPod(p: PodView) {
    openCard(t(bi(`Под ${p.name}`, `Pod ${p.name}`)),
      h('p', {}, t(bi(
        `Под — группа контейнеров, которые всегда запускаются вместе на одном узле. В этом поде ${p.containers.length === 1 ? 'один контейнер' : `контейнеров: ${p.containers.length}`} (${p.containers.map((c) => `${c.name}, образ ${c.image}`).join('; ')}).`,
        `A pod is a group of containers that always run together on one node. This pod has ${p.containers.length} container(s): ${p.containers.map((c) => `${c.name}, image ${c.image}`).join('; ')}.`))),
      h('p', {}, t(p.node ? bi(
        `Скедулер версии ${version} выбрал для пода узел ${p.node} и записал его имя в поле ${p.bindingField}.`,
        `The ${version} scheduler chose node ${p.node} and wrote its name to the field ${p.bindingField}.`) : bi(
        `Скедулер ещё не выбрал узел: поле ${p.bindingField} пустое.`,
        `The scheduler has not chosen a node yet: the field ${p.bindingField} is empty.`))),
      h('p', {}, t(bi('Состояние пода: ', 'State: ')), t(PHASE_TEXT[p.phase] ?? PHASE_TEXT.Unknown), p.podIP ? `, IP ${p.podIP}` : '', '.'));
  }

  function chip(p: PodView, landed: boolean): HTMLElement {
    const c = h('button', { type: 'button', class: `tm-chip tm-${p.phase.toLowerCase()}${landed ? ' tm-landed' : ''}${p.deleting ? ' tm-deleting' : ''}`, 'data-pod': p.name, 'data-phase': p.phase, title: `${p.namespace}/${p.name}: ${p.phase}` }, p.name);
    c.addEventListener('click', () => showPod(p));
    return c;
  }

  return {
    el,
    update(s: ClusterState) {
      pods = s.pods.filter((p) => p.namespace !== 'kube-system');
      clear(queue);
      for (const p of pods.filter((x) => !x.node || !nodeBoxes.has(x.node))) queue.append(chip(p, false));
      if (!queue.childElementCount) queue.append(h('span.tm-empty', {}, t(bi('очередь пуста', 'the queue is empty'))));
      for (const [name, b] of nodeBoxes) {
        const mine = pods.filter((p) => p.node === name);
        clear(b.chips);
        for (const p of mine) {
          const key = `${p.uid}@${name}`;
          b.chips.append(chip(p, !seen.has(key)));
          seen.add(key);
        }
        const spec = specs.find((n) => n.name === name)!;
        b.count.textContent = String(mine.length);
        b.fill.style.width = `${Math.min(100, (mine.length / spec.pods) * 100)}%`;
        const nv = s.nodes.find((n) => n.name === name);
        b.ready.dataset.ready = nv ? nv.ready : 'Unknown';
        b.ready.textContent = !nv ? t(bi('ещё не в API', 'not in the API yet')) : nv.ready === 'True' ? t(bi('готов', 'Ready')) : nv.ready === 'False' ? t(bi('не готов', 'NotReady')) : t(bi('известен apiserver', 'known to the apiserver'));
      }
    },
    say(text: Bi) {
      now.textContent = t(text);
    },
    dispose() {
      clear(el);
    },
  };
}
