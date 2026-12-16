// Worker nodes of every era, emulated in JavaScript. No containers run:
// a node accepts the pods the version's scheduler bound to it, reports them
// Running (job pods Succeeded a moment later) and keeps itself Ready, using
// the protocol its kubelet used at that time (profile.ts):
//
//   v0.2–v0.12  the node follows its etcd key through the bridge to the
//               in-memory etcd and answers the apiserver's /podInfo and
//               /healthz polls on its own address (listen)
//   v0.13       the node lists its pods through the apiserver; status is
//               still polled from /podInfo
//   v0.14+      the node writes pod status and node status itself, registers
//               its Node from v0.18 and renews a Lease from v1.14
//
// NodeCore holds the logic over an injected HTTP function, so the tests
// replay recorded requests and answers; startNodes() wires it to a runtime.

import { bi, type Bi } from '../../../core/i18n';
import { httpRequest, type Dial } from '../../cozystack-kw/http';
import { guarded } from '../../cozystack-kw/gowasm';
import { httpServer } from '../../cloudlab/httpserve';
import type { TimeMachineRuntime } from '../types';
import { versionById } from '../../../blocks/time-machine/data/versions';
import { Etcd2 } from './etcd2';
import { nodeProfile, type NodeProfile } from './profile';
import {
  leaseObject, microTime, nodeObject, nodePath, nodesPath, normalizePod, parseBoundPods, podInfoBody, podPath, podsPath,
  systemClock, withNodeStatus, withPodStatus, type BoundPodLite, type Clock, type NodeSpec, type Obj, type PodView,
} from './shapes';

export type Http = (method: string, path: string, body?: unknown, contentType?: string) => Promise<{ status: number; body: Obj | undefined }>;

export interface NodeEvent {
  node: string;
  text: Bi;
  kind: 'node' | 'pod' | 'poll' | 'error';
  /** The pod the event is about. */
  pod?: string;
}

/** Three small servers: enough for the scheduler of any version to spread pods. */
export const DEFAULT_NODES: NodeSpec[] = [1, 2, 3].map((i) => ({
  name: `node-${i}`, ip: `10.240.0.${10 + i}`, cpu: 2, memoryMi: 4096, pods: 20, podCIDR: `10.244.${i}.0/24`,
}));

interface Local {
  pod: BoundPodLite;
  ip: string;
  startedAt: string;
}

export class NodeCore {
  readonly profile: NodeProfile;
  apiVersion: string;
  private ipNext = new Map<string, number>();
  private ips = new Map<string, string>();
  /** Pods each node runs, by "namespace/name" (from etcd or from the API list). */
  readonly local = new Map<string, Map<string, Local>>();
  /** Status already posted, by uid. */
  private posted = new Map<string, string>();
  private bootIDs = new Map<string, string>();

  /** What the nodes report as their kubelet version: the tag ('v1.5.0'). */
  readonly kubeletVersion: string;

  constructor(readonly version: string, readonly specs: NodeSpec[], private http: Http, private emit: (e: NodeEvent) => void = () => {}, private clock: Clock = systemClock) {
    this.profile = nodeProfile(version);
    this.kubeletVersion = versionById(version)?.tag ?? version;
    this.apiVersion = this.profile.apiPreference[0];
    for (const n of specs) {
      this.local.set(n.name, new Map());
      this.bootIDs.set(n.name, `${n.name}-boot`.padEnd(36, '0').slice(0, 36));
    }
  }

  spec(name: string): NodeSpec | undefined {
    return this.specs.find((n) => n.name === name);
  }

  /** Asks GET /api which versions the apiserver serves and picks the one this kubelet would use. */
  async discover(): Promise<string> {
    const r = await this.http('GET', '/api').catch(() => undefined);
    const served: string[] = r?.status === 200 && Array.isArray(r.body?.versions) ? r.body!.versions : [];
    this.apiVersion = this.profile.apiPreference.find((v) => served.includes(v)) ?? this.profile.apiPreference[0];
    return this.apiVersion;
  }

  private podIP(n: NodeSpec, key: string): string {
    let ip = this.ips.get(key);
    if (!ip) {
      const k = this.ipNext.get(n.name) ?? 2;
      this.ipNext.set(n.name, k + 1);
      ip = `${n.podCIDR.split('.').slice(0, 3).join('.')}.${k}`;
      this.ips.set(key, ip);
    }
    return ip;
  }

  /** The pods a node found in etcd (eras A and B): the new list replaces the old one. */
  setBound(node: string, pods: BoundPodLite[]): void {
    const n = this.spec(node);
    const mine = this.local.get(node);
    if (!n || !mine) return;
    const seen = new Set<string>();
    for (const p of pods) {
      const key = `${p.namespace}/${p.name}`;
      seen.add(key);
      if (!mine.has(key)) {
        mine.set(key, { pod: p, ip: this.podIP(n, key), startedAt: this.clock.now() });
        this.emit({ node, kind: 'pod', pod: p.name, text: bi(
          `Узел ${node} нашёл под ${p.name} в своём списке в etcd и считает его контейнеры запущенными.`,
          `Node ${node} found pod ${p.name} in its list in etcd and treats its containers as started.`) });
      }
    }
    for (const key of [...mine.keys()]) if (!seen.has(key)) {
      mine.delete(key);
      this.emit({ node, kind: 'pod', pod: key.split('/')[1], text: bi(
        `Пода ${key.split('/')[1]} больше нет в списке узла ${node} в etcd, и узел его остановил.`,
        `Pod ${key.split('/')[1]} left node ${node}'s list in etcd, so the node stopped it.`) });
    }
  }

  /** The answer of a node's HTTP server: /healthz, /podInfo and /api/v1beta1/podInfo, /api/v1beta1/nodeInfo. */
  serve(node: string, method: string, url: URL): { status: number; body: string; type: string } {
    const n = this.spec(node);
    if (!n) return { status: 404, body: 'no such node', type: 'text/plain' };
    if (url.pathname === '/healthz') return { status: 200, body: 'ok', type: 'text/plain' };
    if (url.pathname === '/api/v1beta1/nodeInfo') {
      return { status: 200, body: JSON.stringify({ kind: 'NodeInfo', apiVersion: 'v1beta1', containerRuntimeVersion: 'emulated' }), type: 'application/json' };
    }
    if ((url.pathname === '/podInfo' || url.pathname === '/api/v1beta1/podInfo') && method === 'GET' && this.profile.podInfo !== 'none') {
      const id = url.searchParams.get('podID') ?? '';
      if (!id) return { status: 400, body: "Missing 'podID=' query entry.", type: 'text/plain' };
      const ns = url.searchParams.get('podNamespace') ?? '';
      const mine = this.local.get(node)!;
      const hit = mine.get(`${ns}/${id}`) ?? [...mine.values()].find((l) => l.pod.name === id);
      if (!hit) return { status: 404, body: 'Pod does not exist', type: 'text/plain' };
      // /podInfo answers a PodInfo map; the versioned path answers the v1beta1 object of the time.
      const shape = url.pathname === '/podInfo' ? (this.profile.podInfo === 'dockerMap' ? 'dockerMap' : 'map')
        : this.profile.podInfo === 'map' || this.profile.podInfo === 'dockerMap' ? 'containerInfo' : this.profile.podInfo;
      // A pod with restartPolicy never: its containers run once and exit with code 0 a few seconds after the start.
      const now = this.clock.now();
      const exitedAt = hit.pod.once && Date.parse(now) - Date.parse(hit.startedAt) >= 3000 ? now : undefined;
      this.emit({ node, kind: 'poll', pod: id, text: exitedAt ? bi(
        `Apiserver спросил узел ${node}, как дела у пода ${id} (${url.pathname}), и узел ответил, что контейнеры завершились с кодом 0 и по политике перезапуска не запускаются снова.`,
        `The apiserver asked node ${node} about pod ${id} (${url.pathname}); the node answered that its containers exited with code 0 and, by the restart policy, are not started again.`) : bi(
        `Apiserver спросил узел ${node}, как дела у пода ${id} (${url.pathname}), и узел ответил, что контейнеры работают.`,
        `The apiserver asked node ${node} about pod ${id} (${url.pathname}); the node answered that its containers are running.`) });
      return { status: 200, body: JSON.stringify(podInfoBody(shape, hit.pod, n, hit.ip, hit.startedAt, exitedAt)), type: 'application/json' };
    }
    return { status: 404, body: '404 page not found', type: 'text/plain' };
  }

  /** Registers the nodes (v0.18+) and posts their status once. */
  async register(): Promise<void> {
    if (!this.profile.registers) return;
    for (const n of this.specs) {
      const r = await this.http('POST', nodesPath(this.apiVersion), nodeObject(n, this.apiVersion, this.kubeletVersion, this.clock, this.bootIDs.get(n.name)));
      if (r.status === 201 || r.status === 200) this.emit({ node: n.name, kind: 'node', text: bi(
        `Узел ${n.name} зарегистрировал себя в API: создал объект Node с ${n.cpu} ядрами и ${n.memoryMi / 1024} ГиБ памяти.`,
        `Node ${n.name} registered itself with the API: it created a Node object with ${n.cpu} cores and ${n.memoryMi / 1024} GiB of memory.`) });
      else if (r.status !== 409) this.emit({ node: n.name, kind: 'error', text: bi(`Узел ${n.name} не зарегистрировался: HTTP ${r.status}.`, `Node ${n.name} could not register: HTTP ${r.status}.`) });
    }
  }

  /** One heartbeat: node status (v0.14+) and the Lease (v1.14+). */
  async beat(): Promise<void> {
    for (const n of this.specs) {
      if (this.profile.nodeStatus !== 'none') await this.postNodeStatus(n);
      if (this.profile.lease) await this.renewLease(n);
    }
  }

  private async postNodeStatus(n: NodeSpec): Promise<void> {
    const v = this.apiVersion;
    let cur = await this.http('GET', nodePath(v, n.name));
    if (cur.status === 404) {
      // The node is not in the API yet (no -machines entry): create it as a later kubelet would.
      await this.http('POST', nodesPath(v), nodeObject(n, v, this.kubeletVersion, this.clock, this.bootIDs.get(n.name)));
      cur = await this.http('GET', nodePath(v, n.name));
    }
    if (cur.status !== 200 || !cur.body) return;
    const wasReady = JSON.stringify(cur.body).includes('kubelet is posting ready status');
    const next = withNodeStatus(cur.body, n, v, this.kubeletVersion, this.profile.conditionTrue, this.clock, this.bootIDs.get(n.name));
    const path = this.profile.nodeStatus === 'status' ? nodePath(v, n.name, 'status') : nodePath(v, n.name);
    const r = await this.http('PUT', path, next);
    if (r.status === 200 && !wasReady) this.emit({ node: n.name, kind: 'node', text: bi(
      `Узел ${n.name} сообщил в API, что он готов принимать поды (условие Ready).`,
      `Node ${n.name} told the API it is ready to accept pods (condition Ready).`) });
  }

  private async renewLease(n: NodeSpec): Promise<void> {
    const path = `/apis/coordination.k8s.io/v1/namespaces/kube-node-lease/leases/${n.name}`;
    const cur = await this.http('GET', path);
    if (cur.status === 200 && cur.body) {
      await this.http('PUT', path, { ...cur.body, spec: { ...cur.body.spec, holderIdentity: n.name, leaseDurationSeconds: 40, renewTime: microTime() } });
      return;
    }
    const r = await this.http('POST', '/apis/coordination.k8s.io/v1/namespaces/kube-node-lease/leases', leaseObject(n.name, microTime()));
    if (r.status === 201) this.emit({ node: n.name, kind: 'node', text: bi(
      `Узел ${n.name} завёл себе Lease в пространстве имён kube-node-lease и будет продлевать его каждые несколько секунд.`,
      `Node ${n.name} created its Lease in namespace kube-node-lease and will renew it every few seconds.`) });
  }

  /** Lists the pods once and acts on those bound to our nodes (eras C and D). */
  async syncPods(): Promise<PodView[]> {
    const v = this.apiVersion;
    const r = await this.http('GET', podsPath(v));
    if (r.status !== 200 || !r.body) return [];
    const pods: { raw: Obj; view: PodView }[] = (r.body.items ?? []).map((raw: Obj) => ({ raw, view: normalizePod(raw, v) }));
    const keep = new Map<string, Set<string>>(this.specs.map((n) => [n.name, new Set()]));
    for (const { raw, view } of pods) {
      const n = view.node ? this.spec(view.node) : undefined;
      if (!n) continue;
      const key = `${view.namespace}/${view.name}`;
      keep.get(n.name)!.add(key);
      if (view.deleting) {
        if (this.profile.confirmsDeletion) {
          const d = await this.http('DELETE', podPath(v, view.namespace, view.name), { kind: 'DeleteOptions', apiVersion: v, gracePeriodSeconds: 0 });
          if (d.status === 200) this.emit({ node: n.name, kind: 'pod', pod: view.name, text: bi(
            `Узел ${n.name} остановил под ${view.name} и подтвердил apiserver, что его можно удалить.`,
            `Node ${n.name} stopped pod ${view.name} and confirmed to the apiserver that it can be removed.`) });
        }
        continue;
      }
      const mine = this.local.get(n.name)!;
      if (!mine.has(key)) mine.set(key, { pod: { namespace: view.namespace, name: view.name, uid: view.uid, containers: view.containers }, ip: this.podIP(n, key), startedAt: this.clock.now() });
      if (this.profile.podInfo !== 'none') continue; // v0.13: the apiserver still polls /podInfo
      const want = view.job ? 'Succeeded' : 'Running';
      if (view.phase === want || view.phase === 'Failed' || this.posted.get(view.uid) === want) continue;
      const first = view.phase === 'Pending' ? 'Running' : want;
      await this.postPod(n, raw, view, first);
      if (view.job && first === 'Running') setTimeout(() => void this.finishJob(n, view), 2000);
    }
    for (const [node, keys] of keep) {
      const mine = this.local.get(node)!;
      for (const key of [...mine.keys()]) if (!keys.has(key)) mine.delete(key);
    }
    return pods.map((p) => p.view);
  }

  private async postPod(n: NodeSpec, raw: Obj, view: PodView, phase: 'Running' | 'Succeeded'): Promise<void> {
    const v = this.apiVersion;
    const key = `${view.namespace}/${view.name}`;
    // The items of a list carry no kind: the v1beta1 decoder of v0.14–v0.18 then loses the pod's id
    // and answers "the name of the object () does not match the name on the URL".
    const next = withPodStatus({ kind: 'Pod', apiVersion: v, ...raw }, v, this.kubeletVersion, n, this.podIP(n, key), phase, this.clock);
    const r = await this.http('PUT', podPath(v, view.namespace, view.name, 'status'), next);
    if (r.status !== 200) return; // a conflict: the next pass reads the pod again
    this.posted.set(view.uid, phase);
    this.emit({ node: n.name, kind: 'pod', pod: view.name, text: phase === 'Running' ? bi(
      `Узел ${n.name} увидел под ${view.name}, который скедулер назначил ему, запустил его контейнеры и записал в API статус Running.`,
      `Node ${n.name} saw pod ${view.name}, which the scheduler bound to it, started its containers and wrote status Running to the API.`) : bi(
      `Контейнеры пода ${view.name} на узле ${n.name} завершили работу с кодом 0, и узел записал статус Succeeded.`,
      `The containers of pod ${view.name} on node ${n.name} exited with code 0, so the node wrote status Succeeded.`) });
  }

  private async finishJob(n: NodeSpec, view: PodView): Promise<void> {
    const r = await this.http('GET', podPath(this.apiVersion, view.namespace, view.name));
    if (r.status === 200 && r.body) await this.postPod(n, r.body, normalizePod(r.body, this.apiVersion), 'Succeeded');
  }
}

export interface NodeSim {
  core: NodeCore;
  specs: NodeSpec[];
  stop(): void;
}

/** An Http over a Dial into the apiserver's plain listener. */
export function httpOver(dial: Dial): Http {
  return async (method, path, body, contentType = 'application/json') => {
    const r = await httpRequest(dial, path, { method, headers: body === undefined ? { Accept: 'application/json' } : { 'Content-Type': contentType, Accept: 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await r.text();
    let parsed: Obj | undefined;
    try { parsed = text ? JSON.parse(text) : undefined; } catch { parsed = { text }; }
    return { status: r.status, body: parsed };
  };
}

/** A Dial into an address inside the runtime; bytes are handed over in microtasks, never from inside Go's callback. */
export function dialer(rt: TimeMachineRuntime, addr: string): Dial {
  return (onData, onClose) => guarded(rt.connect(addr, (b) => queueMicrotask(() => onData(b)), (e) => queueMicrotask(() => onClose(e))));
}

/** Starts the nodes of `rt`'s version; resolves once they are registered and serving. */
export async function startNodes(rt: TimeMachineRuntime, o: { specs?: NodeSpec[]; onEvent?: (e: NodeEvent) => void; beatMs?: number; syncMs?: number } = {}): Promise<NodeSim> {
  const specs = o.specs ?? DEFAULT_NODES;
  const info = rt.info();
  const emit = o.onEvent ?? (() => {});
  const core = new NodeCore(rt.version, specs, httpOver(dialer(rt, info.apiserver)), emit);
  const ctrl = new AbortController();
  const timers: ReturnType<typeof setInterval>[] = [];

  // The node's own address: the apiserver dials it for /podInfo and /healthz.
  if (core.profile.podInfo !== 'none' || core.profile.manifests !== 'api') {
    for (const n of specs) {
      const errs: string[] = [];
      for (const addr of [`${n.name}:${info.kubeletPort}`, `${n.ip}:${info.kubeletPort}`]) {
        const err = rt.listen(addr, (raw) => {
          const conn = guarded(raw);
          let closed = false;
          const close = () => { if (!closed) { closed = true; queueMicrotask(() => conn.close()); } };
          const server = httpServer(async (req) => {
            const a = core.serve(n.name, req.method, new URL(req.url));
            return new Response(a.body, { status: a.status, headers: { 'Content-Type': a.type } });
          }, (b) => queueMicrotask(() => { if (!closed) conn.write(b); }), close, `http://${n.name}`);
          raw.start((b) => server.push(b), close);
        });
        if (err) errs.push(`${addr}: ${err}`);
      }
      if (errs.length === 2) emit({ node: n.name, kind: 'error', text: bi(`Узел ${n.name} не открыл свой адрес: ${errs.join('; ')}`, `Node ${n.name} could not listen: ${errs.join('; ')}`) });
    }
  }

  await core.discover();
  if (core.profile.manifests !== 'api') {
    const etcd = new Etcd2(dialer(rt, info.etcd ?? '127.0.0.1:4001'));
    for (const n of specs) {
      const key = core.profile.manifests === 'etcd-hosts' ? `/registry/hosts/${n.name}/kubelet` : `/registry/nodes/${n.name}/boundpods`;
      void etcd.follow(key, (value) => {
        try {
          core.setBound(n.name, parseBoundPods(core.profile.manifests as 'etcd-hosts' | 'etcd-boundpods', value));
        } catch (e) {
          emit({ node: n.name, kind: 'error', text: bi(`Узел ${n.name} не разобрал значение ключа ${key}: ${String(e)}`, `Node ${n.name} could not parse ${key}: ${String(e)}`) });
        }
      }, ctrl.signal, (e) => emit({ node: n.name, kind: 'error', text: bi(`Узел ${n.name}: etcd не ответил (${String(e)}).`, `Node ${n.name}: etcd did not answer (${String(e)}).`) }));
      emit({ node: n.name, kind: 'node', text: bi(
        `Узел ${n.name} следит за ключом ${key} в etcd: туда apiserver записывает поды, которые скедулер назначил этому узлу.`,
        `Node ${n.name} follows key ${key} in etcd, where the apiserver writes the pods the scheduler bound to this node.`) });
    }
  } else {
    await core.register();
    let syncing = false;
    const sync = async () => {
      if (syncing || ctrl.signal.aborted) return;
      syncing = true;
      try { await core.syncPods(); } catch (e) { console.warn(`[time-machine nodes] ${String(e)}`); } finally { syncing = false; }
    };
    timers.push(setInterval(() => void sync(), o.syncMs ?? 1000));
  }
  if (core.profile.nodeStatus !== 'none' || core.profile.lease) {
    let beating = false;
    const beat = async () => {
      if (beating || ctrl.signal.aborted) return;
      beating = true;
      try { await core.beat(); } catch (e) { console.warn(`[time-machine nodes] ${String(e)}`); } finally { beating = false; }
    };
    await beat();
    timers.push(setInterval(() => void beat(), o.beatMs ?? 5000));
  }
  return { core, specs, stop() { ctrl.abort(); for (const t of timers) clearInterval(t); } };
}
