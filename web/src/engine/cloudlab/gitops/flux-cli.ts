// The flux command line, the subset the lab uses: install, check, version,
// create source git, create kustomization, get, reconcile, suspend, resume,
// events. Output follows flux 2.7.

import { stringify } from 'yaml';
import { apiPath, ApiError, Kube, now, type Obj } from '../../cozystack-kw/client';
import { CONTROLLERS, controllerDeployment, CRDS, FLUX_NS, FLUX_VERSION, KUSTOMIZE, SOURCE } from './crds';
import type { FluxControllers } from './controllers';

type IO = { out(s: string): void; err(s: string): void; signal?: AbortSignal };

const OK = '\x1b[32m✔\x1b[0m';
const FAIL = '\x1b[31m✗\x1b[0m';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function flags(args: string[]): { pos: string[]; f: Record<string, string> } {
  const pos: string[] = [];
  const f: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      if (eq > 0) f[a.slice(2, eq)] = a.slice(eq + 1);
      else if (i + 1 < args.length && !args[i + 1].startsWith('-') && !['prune', 'with-source', 'export', 'all-namespaces', 'wait'].includes(a.slice(2))) f[a.slice(2)] = args[++i];
      else f[a.slice(2)] = 'true';
    } else if (a === '-n') f.namespace = args[++i] ?? '';
    else if (a === '-A') f['all-namespaces'] = 'true';
    else pos.push(a);
  }
  return { pos, f };
}

function ready(o: Obj): Obj | undefined {
  return (o.status?.conditions ?? []).find((c: Obj) => c.type === 'Ready');
}

function table(rows: string[][]): string {
  const w = rows[0].map((_, i) => Math.max(...rows.map((r) => r[i].length)));
  return rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c : c.padEnd(w[i]))).join('\t').trimEnd()).join('\n') + '\n';
}

const shortRev = (r: string | undefined) => (r ? r.replace(/(@sha1:[0-9a-f]{8})[0-9a-f]+$/, '$1') : '');

export class FluxCli {
  constructor(private kube: Kube, private ctl: FluxControllers, private waitMs = 60_000) {}

  async run(args: string[], io: IO): Promise<number> {
    const [cmd, ...rest] = args;
    try {
      switch (cmd) {
        case 'install': return await this.install(io, flags(rest).f.components);
        case 'check': return await this.check(io);
        case 'version': return await this.version(io);
        case 'create': return await this.create(rest, io);
        case 'get': return await this.get(rest, io);
        case 'reconcile': return await this.reconcile(rest, io);
        case 'suspend': case 'resume': return await this.suspend(cmd, rest, io);
        case 'events': return await this.events(rest, io);
        case undefined: case 'help': case '--help': case '-h':
          io.out(`Command line utility for assembling Kubernetes CD pipelines the GitOps way.

Usage:
  flux [command]

Available Commands:
  check       Check requirements and installation
  create      Create or update sources and resources
  events      Display Kubernetes events for Flux resources
  get         Get the resources and their status
  install     Install or upgrade Flux
  reconcile   Reconcile sources and resources
  resume      Resume suspended resources
  suspend     Suspend reconciliation of resources
  version     Print the client and server-side components version information

Examples:
  flux install
  flux create source git duckeats --url=http://git.lab/duckeats.git --branch=main --interval=30s
  flux create kustomization duckeats --source=GitRepository/duckeats --path=./ --prune=true --interval=30s
  flux get kustomizations
  flux reconcile kustomization duckeats --with-source
`);
          return cmd ? 0 : 1;
        default:
          io.err(`✗ unknown command "${cmd}" for "flux"\n`);
          return 1;
      }
    } catch (e) {
      io.err(`${FAIL} ${e instanceof ApiError ? (() => { try { return JSON.parse(e.body).message; } catch { return e.message; } })() : (e as Error).message}\n`);
      return 1;
    }
  }

  private async installed(): Promise<boolean> {
    return !!(await this.kube.getOr(`/apis/apiextensions.k8s.io/v1/customresourcedefinitions/kustomizations.kustomize.toolkit.fluxcd.io`)) && (await this.ctl.installed());
  }

  private async notInstalled(io: IO): Promise<boolean> {
    if (await this.installed()) return false;
    io.err(`${FAIL} Flux is not installed in the cluster: run flux install first\n`);
    return true;
  }

  private async install(io: IO, selection?: string): Promise<number> {
    const requested = selection?.split(',') ?? CONTROLLERS.map((c) => c.name);
    if (requested.some((name) => !CONTROLLERS.some((c) => c.name === name))) throw new Error('unsupported Flux component');
    const components = CONTROLLERS.filter((c) => requested.includes(c.name));
    io.out(`✚ generating manifests\n${OK} manifests build completed\n► installing components in ${FLUX_NS} namespace\n`);
    const line = (ref: string, created: boolean) => io.out(`${ref} ${created ? 'created' : 'unchanged'}\n`);
    for (const c of CRDS) line(`CustomResourceDefinition/${c.metadata.name}`, !!(await this.kube.ensure('/apis/apiextensions.k8s.io/v1/customresourcedefinitions', c)));
    line(`Namespace/${FLUX_NS}`, !!(await this.kube.ensure('/api/v1/namespaces', { apiVersion: 'v1', kind: 'Namespace', metadata: { name: FLUX_NS, labels: { 'app.kubernetes.io/instance': FLUX_NS, 'app.kubernetes.io/part-of': 'flux', 'pod-security.kubernetes.io/warn': 'restricted' } } })));
    for (const c of components) line(`ServiceAccount/${FLUX_NS}/${c.name}`, !!(await this.kube.ensure(`/api/v1/namespaces/${FLUX_NS}/serviceaccounts`, { apiVersion: 'v1', kind: 'ServiceAccount', metadata: { name: c.name, namespace: FLUX_NS } })));
    for (const svc of ['notification-controller', 'source-controller'].filter((name) => requested.includes(name))) {
      line(`Service/${FLUX_NS}/${svc}`, !!(await this.kube.ensure(`/api/v1/namespaces/${FLUX_NS}/services`, { apiVersion: 'v1', kind: 'Service', metadata: { name: svc, namespace: FLUX_NS }, spec: { selector: { app: svc }, ports: [{ name: 'http', port: 80, targetPort: 'http' }] } })));
    }
    for (const c of components) line(`Deployment/${FLUX_NS}/${c.name}`, !!(await this.kube.ensure(`/apis/apps/v1/namespaces/${FLUX_NS}/deployments`, controllerDeployment(c))));
    io.out(`${OK} installed components\n${OK} reconciled components\n◎ verifying installation\n`);
    // wait for the CRDs to be served and the controllers to run
    for (const c of CRDS) {
      for (let t = 0; t < 30; t++) {
        const live = await this.kube.getOr(`/apis/apiextensions.k8s.io/v1/customresourcedefinitions/${c.metadata.name}`);
        if (live?.status?.conditions?.some((x: Obj) => x.type === 'Established' && x.status === 'True')) break;
        await sleep(200);
      }
    }
    let allReady = true;
    for (const c of components) {
      const ok = await this.deploymentReady(c.name, this.waitMs);
      io.out(`${ok ? OK : FAIL} ${c.name}: deployment ${ok ? 'ready' : 'not ready'}\n`);
      allReady &&= ok;
    }
    io.out(allReady ? `${OK} install finished\n` : `${FAIL} install finished, but some controllers are not ready yet (kubectl get pods -n ${FLUX_NS})\n`);
    return allReady ? 0 : 1;
  }

  private async deploymentReady(name: string, waitMs: number): Promise<boolean> {
    const until = Date.now() + waitMs;
    for (;;) {
      const d = await this.kube.getOr(`/apis/apps/v1/namespaces/${FLUX_NS}/deployments/${name}`);
      if (d && (d.status?.readyReplicas ?? 0) >= 1) return true;
      if (Date.now() >= until) return false;
      await sleep(500);
    }
  }

  private async version(io: IO): Promise<number> {
    io.out(`flux: ${FLUX_VERSION}\n`);
    if (await this.installed()) {
      io.out(`distribution: flux-${FLUX_VERSION}\n`);
      for (const c of CONTROLLERS) io.out(`${c.name}: ${c.image.split(':').pop()}\n`);
    }
    return 0;
  }

  private async check(io: IO): Promise<number> {
    const v = await this.kube.getOr('/version');
    io.out(`► checking prerequisites\n${OK} Kubernetes ${v?.gitVersion ?? 'v1.37.2'} >=1.33.0-0\n► checking version in cluster\n`);
    if (!(await this.installed())) { io.out(`${FAIL} no flux installation found\n`); return 1; }
    io.out(`${OK} distribution: flux-${FLUX_VERSION}\n${OK} bootstrapped: false\n► checking controllers\n`);
    let ok = true;
    for (const c of CONTROLLERS) {
      const r = await this.deploymentReady(c.name, 0);
      ok &&= r;
      io.out(`${r ? OK : FAIL} ${c.name}: deployment ${r ? 'ready' : 'not ready'}\n► ${c.image}\n`);
    }
    io.out(`► checking crds\n${CRDS.map((c) => `${OK} ${c.metadata.name}/v1\n`).join('')}`);
    io.out(ok ? `${OK} all checks passed\n` : `${FAIL} check failed\n`);
    return ok ? 0 : 1;
  }

  private async create(args: string[], io: IO): Promise<number> {
    const { pos, f } = flags(args);
    const ns = f.namespace ?? FLUX_NS;
    const [what, sub] = pos;
    let obj: Obj, path: string, kind: string, apiVersion: string, name: string;
    if (what === 'source' && sub === 'git') {
      name = pos[2];
      if (!name) { io.err(`${FAIL} name is required\n`); return 1; }
      if (!f.url) { io.err(`${FAIL} url is required\n`); return 1; }
      if (!f.branch && !f.tag && !f.commit) f.branch = 'main';
      kind = 'GitRepository'; apiVersion = SOURCE;
      obj = { apiVersion, kind, metadata: { name, namespace: ns }, spec: { interval: f.interval ?? '1m0s', ref: f.tag ? { tag: f.tag } : f.commit ? { commit: f.commit } : { branch: f.branch }, url: f.url } };
      path = apiPath(SOURCE, 'gitrepositories', ns);
    } else if (what === 'kustomization' || what === 'ks') {
      name = sub;
      if (!name) { io.err(`${FAIL} name is required\n`); return 1; }
      if (!f.source) { io.err(`${FAIL} source is required\n`); return 1; }
      const [sk, sn] = f.source.includes('/') ? f.source.split('/') : ['GitRepository', f.source];
      const [srcNs, srcName] = sn.includes('.') ? [sn.split('.')[1], sn.split('.')[0]] : [undefined, sn];
      kind = 'Kustomization'; apiVersion = KUSTOMIZE;
      const p = f.path ?? './';
      obj = { apiVersion, kind, metadata: { name, namespace: ns }, spec: { interval: f.interval ?? '1m0s', path: p.startsWith('./') || p === '.' ? p : `./${p}`, prune: f.prune === 'true', sourceRef: { kind: sk, name: srcName, ...(srcNs ? { namespace: srcNs } : {}) }, ...(f['target-namespace'] ? { targetNamespace: f['target-namespace'] } : {}), ...(f.wait === 'true' ? { wait: true } : {}),
        // flux v2 create kustomization --kubeconfig-secret-ref: Secret in the Kustomization namespace, key 'value'.
        ...(f['kubeconfig-secret-ref'] ? { kubeConfig: { secretRef: { name: f['kubeconfig-secret-ref'] } } } : {}) } };
      path = apiPath(KUSTOMIZE, 'kustomizations', ns);
    } else {
      io.err(`${FAIL} usage: flux create source git <name> --url=<url> --branch=main --interval=30s\n       flux create kustomization <name> --source=GitRepository/<name> --path=./ --prune=true --interval=30s\n`);
      return 1;
    }
    if (f.export === 'true') { io.out('---\n' + stringify(obj)); return 0; }
    if (await this.notInstalled(io)) return 1;
    const label = kind === 'GitRepository' ? 'GitRepository source' : 'Kustomization';
    io.out(`✚ generating ${label}\n► applying ${label}\n`);
    const existing = await this.kube.getOr(`${path}/${name}`);
    if (existing) await this.kube.merge(`${path}/${name}`, { spec: obj.spec });
    else await this.kube.create(path, obj);
    io.out(`${OK} ${label} ${existing ? 'updated' : 'created'}\n◎ waiting for ${label} reconciliation\n`);
    const done = await this.waitFor(`${path}/${name}`, (o) => o.status?.observedGeneration === o.metadata.generation, io.signal);
    const c = done ? ready(done) : undefined;
    if (!done || c?.status !== 'True') { io.err(`${FAIL} ${c?.message ?? 'timeout waiting for reconciliation'}\n`); return 1; }
    if (kind === 'GitRepository') io.out(`${OK} GitRepository source reconciliation completed\n${OK} fetched revision: ${done.status.artifact.revision}\n`);
    else io.out(`${OK} Kustomization ${name} is ready\n${OK} applied revision ${done.status.lastAppliedRevision}\n`);
    return 0;
  }

  /**
   * Runs the controllers until the object is handled and Ready is True. A
   * handled object that stays not ready for five seconds is returned as is,
   * so that the caller prints the controller's message.
   */
  private async waitFor(path: string, handled: (o: Obj) => boolean, signal?: AbortSignal): Promise<Obj | undefined> {
    const until = Date.now() + this.waitMs;
    let failingSince = 0;
    let last: Obj | undefined;
    while (Date.now() < until && !signal?.aborted) {
      await this.ctl.tick();
      last = await this.kube.getOr(path);
      if (last && handled(last)) {
        if (ready(last)?.status === 'True') return last;
        failingSince ||= Date.now();
        if (Date.now() - failingSince > 5000) return last;
      }
      await sleep(300);
    }
    return last && handled(last) ? last : undefined;
  }

  private async get(args: string[], io: IO): Promise<number> {
    const { pos, f } = flags(args);
    const [what, sub] = pos;
    const all = f['all-namespaces'] === 'true';
    const ns = f.namespace ?? FLUX_NS;
    let kinds: ('git' | 'ks')[];
    let name: string | undefined;
    if ((what === 'sources' || what === 'source') && (sub === 'git' || sub === 'all')) { kinds = ['git']; name = pos[2]; }
    else if (what === 'kustomizations' || what === 'kustomization' || what === 'ks') { kinds = ['ks']; name = sub; }
    else if (what === 'all') kinds = ['git', 'ks'];
    else { io.err(`${FAIL} usage: flux get sources git | flux get kustomizations | flux get all\n`); return 1; }
    if (await this.notInstalled(io)) return 1;
    let printed = false;
    for (const k of kinds) {
      const base = k === 'git' ? apiPath(SOURCE, 'gitrepositories', all ? undefined : ns) : apiPath(KUSTOMIZE, 'kustomizations', all ? undefined : ns);
      let items: Obj[] = (await this.kube.get(base)).items ?? [];
      if (name) items = items.filter((o) => o.metadata.name === name);
      if (!items.length) {
        if (name) { io.err(`${FAIL} ${k === 'git' ? 'GitRepository' : 'Kustomization'} object '${name}' not found in "${ns}" namespace\n`); return 1; }
        continue;
      }
      const prefix = kinds.length > 1 ? (k === 'git' ? 'gitrepository/' : 'kustomization/') : '';
      const rows = [[...(all ? ['NAMESPACE'] : []), 'NAME', 'REVISION', 'SUSPENDED', 'READY', 'MESSAGE']];
      for (const o of items) {
        const c = ready(o);
        const rev = k === 'git' ? o.status?.artifact?.revision : o.status?.lastAppliedRevision;
        rows.push([...(all ? [o.metadata.namespace] : []), prefix + o.metadata.name, shortRev(rev), o.spec?.suspend ? 'True' : 'False', c?.status ?? 'Unknown', c?.message ?? 'reconciliation in progress']);
      }
      if (printed) io.out('\n');
      io.out(table(rows));
      printed = true;
    }
    if (!printed) io.err(`${FAIL} no ${kinds.length > 1 ? 'Flux' : kinds[0] === 'git' ? 'GitRepository source' : 'Kustomization'} objects found in "${ns}" namespace\n`);
    return 0;
  }

  private async annotate(path: string): Promise<string> {
    const t = now().replace('Z', '.' + String(Date.now() % 1000).padStart(3, '0') + 'Z');
    await this.kube.merge(path, { metadata: { annotations: { 'reconcile.fluxcd.io/requestedAt': t } } });
    return t;
  }

  private async reconcileSource(name: string, ns: string, io: IO): Promise<number> {
    const path = apiPath(SOURCE, 'gitrepositories', ns, name);
    if (!(await this.kube.getOr(path))) { io.err(`${FAIL} GitRepository.source.toolkit.fluxcd.io "${name}" not found\n`); return 1; }
    io.out(`► annotating GitRepository ${name} in ${ns} namespace\n`);
    const t = await this.annotate(path);
    io.out(`${OK} GitRepository annotated\n◎ waiting for GitRepository reconciliation\n`);
    const done = await this.waitFor(path, (o) => o.status?.lastHandledReconcileAt === t, io.signal);
    const c = done ? ready(done) : undefined;
    if (!done || c?.status !== 'True') { io.err(`${FAIL} ${c?.message ?? 'timeout waiting for reconciliation'}\n`); return 1; }
    io.out(`${OK} fetched revision ${done.status.artifact.revision}\n`);
    return 0;
  }

  private async reconcile(args: string[], io: IO): Promise<number> {
    const { pos, f } = flags(args);
    const ns = f.namespace ?? FLUX_NS;
    if (await this.notInstalled(io)) return 1;
    if (pos[0] === 'source' && pos[1] === 'git' && pos[2]) return this.reconcileSource(pos[2], ns, io);
    if ((pos[0] === 'kustomization' || pos[0] === 'ks') && pos[1]) {
      const name = pos[1];
      const path = apiPath(KUSTOMIZE, 'kustomizations', ns, name);
      const k = await this.kube.getOr(path);
      if (!k) { io.err(`${FAIL} Kustomization.kustomize.toolkit.fluxcd.io "${name}" not found\n`); return 1; }
      if (k.spec?.suspend) { io.err(`${FAIL} resource is suspended\n`); return 1; }
      if (f['with-source'] === 'true') {
        const src = k.spec.sourceRef;
        const code = await this.reconcileSource(src.name, src.namespace ?? ns, io);
        if (code) return code;
      }
      io.out(`► annotating Kustomization ${name} in ${ns} namespace\n`);
      const t = await this.annotate(path);
      io.out(`${OK} Kustomization annotated\n◎ waiting for Kustomization reconciliation\n`);
      const done = await this.waitFor(path, (o) => o.status?.lastHandledReconcileAt === t, io.signal);
      const c = done ? ready(done) : undefined;
      if (!done || c?.status !== 'True') { io.err(`${FAIL} ${c?.message ?? 'timeout waiting for reconciliation'}\n`); return 1; }
      io.out(`${OK} applied revision ${done.status.lastAppliedRevision}\n`);
      return 0;
    }
    io.err(`${FAIL} usage: flux reconcile kustomization <name> [--with-source] | flux reconcile source git <name>\n`);
    return 1;
  }

  private async suspend(cmd: string, args: string[], io: IO): Promise<number> {
    const { pos, f } = flags(args);
    const ns = f.namespace ?? FLUX_NS;
    const isKs = pos[0] === 'kustomization' || pos[0] === 'ks';
    const isGit = pos[0] === 'source' && pos[1] === 'git';
    const name = isKs ? pos[1] : isGit ? pos[2] : undefined;
    if (!name) { io.err(`${FAIL} usage: flux ${cmd} kustomization <name> | flux ${cmd} source git <name>\n`); return 1; }
    const kind = isKs ? 'Kustomization' : 'GitRepository';
    const path = isKs ? apiPath(KUSTOMIZE, 'kustomizations', ns, name) : apiPath(SOURCE, 'gitrepositories', ns, name);
    if (!(await this.kube.getOr(path))) { io.err(`${FAIL} ${kind} "${name}" not found in "${ns}" namespace\n`); return 1; }
    if (cmd === 'suspend') {
      io.out(`► suspending ${kind.toLowerCase()} ${name} in ${ns} namespace\n`);
      await this.kube.merge(path, { spec: { suspend: true } });
      io.out(`${OK} ${kind.toLowerCase()} suspended\n`);
      return 0;
    }
    io.out(`► resuming ${kind.toLowerCase()} ${name} in ${ns} namespace\n`);
    await this.kube.merge(path, { spec: { suspend: null } });
    io.out(`${OK} ${kind.toLowerCase()} resumed\n◎ waiting for ${kind} reconciliation\n`);
    const t = await this.annotate(path);
    const done = await this.waitFor(path, (o) => o.status?.lastHandledReconcileAt === t, io.signal);
    if (done && ready(done)?.status === 'True') io.out(`${OK} ${kind} ${name} reconciliation completed\n${OK} applied revision ${isKs ? done.status.lastAppliedRevision : done.status.artifact?.revision}\n`);
    return 0;
  }

  private async events(args: string[], io: IO): Promise<number> {
    const { f } = flags(args);
    const ns = f.namespace ?? FLUX_NS;
    const list: Obj[] = ((await this.kube.get(`/api/v1/namespaces/${ns}/events`)).items ?? []).filter((e: Obj) => ['GitRepository', 'Kustomization'].includes(e.involvedObject?.kind));
    if (!list.length) { io.out(`No events found in ${ns} namespace.\n`); return 0; }
    list.sort((a, b) => String(a.lastTimestamp).localeCompare(String(b.lastTimestamp)));
    const age = (t: string) => {
      const s = Math.max(0, Math.round((Date.now() - Date.parse(t)) / 1000));
      return s < 120 ? `${s}s` : `${Math.round(s / 60)}m`;
    };
    const rows = [['LAST SEEN', 'TYPE', 'REASON', 'OBJECT', 'MESSAGE']];
    for (const e of list) rows.push([age(e.lastTimestamp), e.type, e.reason, `${e.involvedObject.kind}/${e.involvedObject.name}`, String(e.message).replace(/\n/g, '\n' + ' '.repeat(0))]);
    io.out(table(rows));
    return 0;
  }
}
