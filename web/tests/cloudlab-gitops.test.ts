// The GitOps module of the Cloud-90 lab (engine/cloudlab/gitops): git on the
// in-tab server, the editor, kustomize, and the Flux controllers against a
// small in-memory kube-apiserver that implements what they use (discovery,
// create, merge patch, server-side apply with field ownership of the applied
// configuration, dry run, delete, status subresource).

import { describe, expect, it } from 'vitest';
import { Kube, type Obj } from '../src/engine/cozystack-kw/client';
import { createGitops } from '../src/engine/cloudlab/gitops/module';
import { Editor } from '../src/engine/cloudlab/gitops/editor';
import { build } from '../src/engine/cloudlab/gitops/kustomize';
import { unifiedDiff } from '../src/engine/cloudlab/gitops/git';
import type { CmdIO } from '../src/engine/cloudlab/types';

const strip = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '');

// ---- a fake kube-apiserver -------------------------------------------------

const DISCOVERY: Record<string, [string, string, boolean][]> = {
  '/api/v1': [['Namespace', 'namespaces', false], ['Service', 'services', true], ['Event', 'events', true], ['ServiceAccount', 'serviceaccounts', true], ['Secret', 'secrets', true], ['ConfigMap', 'configmaps', true]],
  '/apis/apps/v1': [['Deployment', 'deployments', true]],
  '/apis/autoscaling/v2': [['HorizontalPodAutoscaler', 'horizontalpodautoscalers', true]],
  '/apis/apiextensions.k8s.io/v1': [['CustomResourceDefinition', 'customresourcedefinitions', false]],
  '/apis/source.toolkit.fluxcd.io/v1': [['GitRepository', 'gitrepositories', true]],
  '/apis/kustomize.toolkit.fluxcd.io/v1': [['Kustomization', 'kustomizations', true]],
};

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
function merge(a: unknown, b: unknown): unknown {
  if (isObj(a) && isObj(b)) {
    const out: Obj = { ...a };
    for (const [k, v] of Object.entries(b)) {
      if (v === null) delete out[k];
      else if (v !== undefined) out[k] = merge(out[k], v);
    }
    return out;
  }
  return structuredClone(b);
}
/** Removes from obj the fields that the manager applied before and no longer applies. */
function dropUnowned(obj: Obj, before: Obj, now: Obj): void {
  for (const k of Object.keys(before)) {
    if (!(k in now)) delete obj[k];
    else if (isObj(before[k]) && isObj(now[k]) && isObj(obj[k])) dropUnowned(obj[k], before[k], now[k]);
  }
}

class FakeApi {
  store = new Map<string, Obj>();
  applied = new Map<string, Obj>();
  rv = 1;
  uid = 1;

  fetch = async (rawPath: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}): Promise<Response> => {
    const [path, query = ''] = rawPath.split('?');
    const q = new URLSearchParams(query);
    const method = init.method ?? 'GET';
    const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    const notFound = () => json(404, { kind: 'Status', message: `${path} not found`, reason: 'NotFound', code: 404 });
    if (method === 'GET' && DISCOVERY[path]) return json(200, { resources: DISCOVERY[path].map(([kind, name, namespaced]) => ({ kind, name, namespaced })) });
    if (path === '/version') return json(200, { gitVersion: 'v1.37.2' });
    const m = /^\/(api\/v1|apis\/[^/]+\/[^/]+)(?:\/namespaces\/([^/]+))?\/([^/]+)(?:\/([^/]+))?(?:\/(status|scale))?$/.exec(path);
    if (!m) return notFound();
    const [, gv, ns, plural, name, sub] = m;
    const keyOf = (n: string, nsp = ns) => `${gv}|${nsp ?? ''}|${plural}|${n}`;
    const kindOf = (DISCOVERY['/' + gv] ?? []).find((r) => r[1] === plural)?.[0];
    const apiVersion = gv === 'api/v1' ? 'v1' : gv.slice(5);
    if (method === 'GET' && !name) {
      const items = [...this.store.entries()].filter(([k]) => k.startsWith(`${gv}|`) && k.split('|')[2] === plural && (!ns || k.split('|')[1] === ns)).map(([, v]) => v);
      return json(200, { kind: `${kindOf}List`, apiVersion, metadata: { resourceVersion: String(this.rv) }, items });
    }
    if (method === 'GET') { const o = this.store.get(keyOf(name!)); return o ? json(200, o) : notFound(); }
    if (method === 'POST') {
      const o: Obj = JSON.parse(init.body!);
      const k = keyOf(o.metadata.name);
      if (this.store.has(k)) return json(409, { message: 'AlreadyExists', code: 409 });
      this.put(k, this.init(o, kindOf!, apiVersion, ns));
      return json(201, this.store.get(k));
    }
    const k = keyOf(name!);
    if (method === 'DELETE') {
      if (!this.store.delete(k)) return notFound();
      if (plural === 'namespaces') for (const key of [...this.store.keys()]) if (key.split('|')[1] === name) this.store.delete(key);
      return json(200, { kind: 'Status', status: 'Success' });
    }
    if (method === 'PATCH') {
      const ct = init.headers?.['Content-Type'] ?? '';
      const body: Obj = JSON.parse(init.body!);
      const live = this.store.get(k);
      if (ct.includes('merge-patch')) {
        if (!live) return notFound();
        const next = merge(live, sub === 'status' ? { status: body.status } : sub ? body : { ...body, status: undefined }) as Obj;
        this.put(k, this.bump(live, next));
        return json(200, this.store.get(k));
      }
      // server-side apply
      const manager = q.get('fieldManager')!;
      const ak = `${k}|${manager}`;
      if (live && live.metadata.namespace && !this.store.has(`api/v1||namespaces|${live.metadata.namespace}`)) return json(404, { message: `namespaces "${ns}" not found` });
      if (ns && !this.store.has(`api/v1||namespaces|${ns}`)) return json(404, { message: `namespaces "${ns}" not found`, code: 404 });
      let next = live ? (merge(live, body) as Obj) : this.init(structuredClone(body), kindOf!, apiVersion, ns);
      const before = this.applied.get(ak);
      if (live && before) dropUnowned(next, before, body);
      if (next.kind === 'Deployment' && next.spec && next.spec.replicas === undefined) next.spec.replicas = 1;
      next = live ? this.bump(live, next) : next;
      if (q.get('dryRun') === 'All') return json(200, next);
      this.applied.set(ak, structuredClone(body));
      this.put(k, next);
      return json(200, next);
    }
    return json(405, { message: 'method not allowed' });
  };

  private init(o: Obj, kind: string, apiVersion: string, ns?: string): Obj {
    o.apiVersion ??= apiVersion;
    o.kind ??= kind;
    o.metadata = { ...o.metadata, uid: `uid-${this.uid++}`, generation: 1, creationTimestamp: '2026-12-10T09:00:00Z', ...(ns ? { namespace: ns } : {}) };
    if (o.kind === 'CustomResourceDefinition') o.status = { conditions: [{ type: 'Established', status: 'True' }] };
    if (o.kind === 'Deployment') { o.spec.replicas ??= 1; o.status = { readyReplicas: o.spec.replicas }; }
    return o;
  }

  private bump(live: Obj, next: Obj): Obj {
    if (JSON.stringify(live.spec) !== JSON.stringify(next.spec)) next.metadata = { ...next.metadata, generation: (live.metadata.generation ?? 1) + 1 };
    return next;
  }

  private put(k: string, o: Obj) {
    o.metadata.resourceVersion = String(++this.rv);
    this.store.set(k, o);
  }

  get(gv: string, ns: string, plural: string, name: string): Obj | undefined {
    return this.store.get(`${gv}|${ns}|${plural}|${name}`);
  }
}

// ---- helpers -----------------------------------------------------------------

async function lab() {
  const api = new FakeApi();
  const kube = new Kube(api.fetch);
  let t = Date.parse('2026-12-10T09:00:00Z');
  const logs: string[] = [];
  const g = await createGitops({ kube, log: (s) => logs.push(s), clock: () => t }, { waitMs: 5000 });
  const run = async (line: string[], stdin?: string) => {
    let out = '', err = '';
    const io: CmdIO = { out: (s) => { out += s; }, err: (s) => { err += s; }, stdin, signal: new AbortController().signal, cols: 80, rows: 24 };
    const code = await g.commands[line[0]](line.slice(1), io, undefined as never);
    return { code, out: strip(out), err: strip(err) };
  };
  return { api, kube, g, run, logs, advance: (ms: number) => { t += ms; } };
}

async function bootFlux(l: Awaited<ReturnType<typeof lab>>) {
  expect((await l.run(['flux', 'install'])).code).toBe(0);
  const src = await l.run(['flux', 'create', 'source', 'git', 'duckeats', '--url=http://git.lab/duckeats.git', '--branch=main', '--interval=30s']);
  expect(src.code, src.err).toBe(0);
  const ks = await l.run(['flux', 'create', 'kustomization', 'duckeats', '--source=GitRepository/duckeats', '--path', './', '--prune=true', '--interval', '30s']);
  expect(ks.code, ks.err).toBe(0);
  return { src, ks };
}

async function cloneAndPush(l: Awaited<ReturnType<typeof lab>>, edits: () => Promise<void>, message: string) {
  if (!l.g.git.wcAt('/home/student/duckeats')) expect((await l.run(['git', 'clone', 'http://git.lab/duckeats.git'])).code).toBe(0);
  await l.run(['cd', '/home/student/duckeats']);
  await edits();
  expect((await l.run(['git', 'add', '.'])).code).toBe(0);
  const c = await l.run(['git', 'commit', '-m', message]);
  expect(c.code, c.out + c.err).toBe(0);
  expect((await l.run(['git', 'push'])).code).toBe(0);
}

// ---- tests -------------------------------------------------------------------

describe('cloudlab gitops: git', () => {
  it('clones, edits, commits and pushes', async () => {
    const l = await lab();
    const clone = await l.run(['git', 'clone', 'http://git.lab/duckeats.git']);
    expect(clone.out).toContain("Cloning into 'duckeats'...");
    expect((await l.run(['cd', 'duckeats'])).code).toBe(0);
    expect((await l.run(['pwd'])).out).toBe('/home/student/duckeats\n');
    expect((await l.run(['ls'])).out).toContain('deployment.yaml');
    expect((await l.run(['git', 'status'])).out).toContain('nothing to commit, working tree clean');

    expect((await l.run(['sed', '-i', 's/duckeats:1.0/duckeats:1.1/', 'deployment.yaml'])).code).toBe(0);
    const st = await l.run(['git', 'status']);
    expect(st.out).toContain('Changes not staged for commit:');
    expect(st.out).toMatch(/modified:\s+deployment.yaml/);
    const diff = await l.run(['git', 'diff']);
    expect(diff.out).toContain('-          image: ghcr.io/damn-academy/duckeats:1.0');
    expect(diff.out).toContain('+          image: ghcr.io/damn-academy/duckeats:1.1');
    expect(diff.out).toMatch(/^@@ -\d+,7 \+\d+,7 @@$/m);

    expect((await l.run(['git', 'commit', '-m', 'nothing staged'])).code).toBe(1);
    await l.run(['git', 'add', 'deployment.yaml']);
    expect((await l.run(['git', 'status'])).out).toContain('Changes to be committed:');
    const commit = await l.run(['git', 'commit', '-m', 'Release 1.1']);
    expect(commit.out).toMatch(/^\[main [0-9a-f]{7}\] Release 1\.1\n 1 file changed, 1 insertion\(\+\), 1 deletion\(-\)/);
    expect((await l.run(['git', 'status'])).out).toContain("ahead of 'origin/main' by 1 commit");

    const push = await l.run(['git', 'push']);
    expect(push.err).toMatch(/To http:\/\/git\.lab\/duckeats\.git\n {3}[0-9a-f]{7}\.\.[0-9a-f]{7} {2}main -> main/);
    const facts = await l.g.facts();
    expect(facts.lastCommitMessage).toBe('Release 1.1');
    expect(facts.commits).toBe(2);
    const log = await l.run(['git', 'log', '--oneline']);
    expect(log.out.split('\n')[0]).toMatch(/^[0-9a-f]{7} \(HEAD -> main, origin\/main, origin\/HEAD\) Release 1\.1$/);
    expect(log.out).toContain('Add duckeats manifests');
    expect((await l.run(['git', 'push'])).err).toContain('Everything up-to-date');
  });

  it('reports errors like git', async () => {
    const l = await lab();
    expect((await l.run(['git', 'status'])).err).toContain('fatal: not a git repository');
    expect((await l.run(['git', 'clone', 'http://git.lab/nope.git'])).err).toContain("fatal: repository 'http://git.lab/nope.git' not found");
    await l.run(['git', 'clone', 'http://git.lab/duckeats.git']);
    expect((await l.run(['git', 'clone', 'http://git.lab/duckeats.git'])).err).toContain("destination path 'duckeats' already exists");
    await l.run(['cd', 'duckeats']);
    expect((await l.run(['git', 'add', 'missing.yaml'])).err).toContain("pathspec 'missing.yaml' did not match");
    expect((await l.run(['cat', 'missing.yaml'])).err).toContain('No such file or directory');
  });

  it('writes a unified diff with context', () => {
    const d = strip(unifiedDiff('f', 'a\nb\nc\nd\ne\nf\ng\nh\n', 'a\nb\nc\nD\ne\nf\ng\nh\n'));
    expect(d).toContain('@@ -1,7 +1,7 @@\n a\n b\n c\n-d\n+D\n e\n f\n g\n');
  });
});

describe('cloudlab gitops: editor', () => {
  it('moves, types, saves and exits', () => {
    const ed = new Editor('replicas: 2\nimage: x\n', 'deployment.yaml', 80, 24);
    let saved = '';
    const save = (t: string) => { saved = t; };
    expect(ed.feed('\x1b[F\x7f5', save)).toBeUndefined();
    expect(ed.feed('\x1b[B\x1b[Hnew-', save)).toBeUndefined();
    expect(ed.render()).toContain('(modified)');
    expect(ed.feed('\x13', save)).toBeUndefined();
    expect(saved).toBe('replicas: 5\nnew-image: x\n');
    expect(ed.feed('\x18', save)).toEqual({ exit: true, saved: false });
  });

  it('asks before leaving a modified buffer, keeps indentation on Enter', () => {
    const ed = new Editor('spec:\n  a: 1\n', 'f.yaml');
    let saved = '';
    ed.feed('\x1b[B\x1b[F\rb: 2', () => {});
    expect(ed.lines).toEqual(['spec:', '  a: 1', '  b: 2']);
    expect(ed.feed('\x18', () => {})).toBeUndefined();
    expect(ed.render()).toContain('Save modified buffer?');
    expect(ed.feed('y', (t) => { saved = t; })).toEqual({ exit: true, saved: true });
    expect(saved).toBe('spec:\n  a: 1\n  b: 2\n');
  });

  it('runs full-screen through raw keys and writes the file', async () => {
    const l = await lab();
    await l.run(['git', 'clone', 'http://git.lab/duckeats.git']);
    let onData: (d: string) => void = () => {};
    let screen = '';
    const io = { out: (s: string) => { screen += s; }, err: () => {}, signal: new AbortController().signal, cols: 80, rows: 24, keys: (cb: (d: string) => void) => { onData = cb; return () => {}; } };
    const done = l.g.commands.edit(['duckeats/README.md'], io, undefined as never);
    await Promise.resolve();
    expect(screen).toContain('\x1b[?1049h');
    onData('X');
    onData('\x13');
    onData('\x18');
    expect(await done).toBe(0);
    expect(screen).toContain('\x1b[?1049l');
    expect(l.g.fs.read('/home/student/duckeats/README.md')!.startsWith('X# duckeats')).toBe(true);
  });
});

describe('cloudlab gitops: kustomize', () => {
  it('builds resources, namespace, images and patches', () => {
    const tree = new Map(Object.entries({
      'kustomization.yaml': 'resources:\n  - app\nnamespace: shop\nimages:\n  - name: nginx\n    newTag: "1.27"\npatches:\n  - target:\n      kind: Deployment\n    patch: |\n      - op: replace\n        path: /spec/replicas\n        value: 3\n  - patch: |\n      apiVersion: apps/v1\n      kind: Deployment\n      metadata:\n        name: web\n      spec:\n        template:\n          spec:\n            containers:\n              - name: web\n                env:\n                  - name: A\n                    value: "1"\n',
      'app/d.yaml': 'apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  replicas: 1\n  template:\n    spec:\n      containers:\n        - name: web\n          image: nginx:1.25\n---\napiVersion: v1\nkind: Namespace\nmetadata:\n  name: shop\n',
    }));
    const objs = build(tree, './');
    const d = objs.find((o) => o.kind === 'Deployment')!;
    expect(d.metadata.namespace).toBe('shop');
    expect(d.spec.replicas).toBe(3);
    expect(d.spec.template.spec.containers[0]).toEqual({ name: 'web', image: 'nginx:1.27', env: [{ name: 'A', value: '1' }] });
    expect(objs.find((o) => o.kind === 'Namespace')!.metadata.namespace).toBeUndefined();
  });
});

describe('cloudlab gitops: Flux', () => {
  it('installs, applies the repository and reports like flux', async () => {
    const l = await lab();
    const fresh = await l.run(['flux', 'get', 'kustomizations']);
    expect(fresh.err).toContain('Flux is not installed');
    const { src, ks } = await bootFlux(l);
    expect(src.out).toMatch(/fetched revision: main@sha1:[0-9a-f]{40}/);
    expect(ks.out).toContain('Kustomization duckeats is ready');
    const d = l.api.get('apis/apps/v1', 'duckeats', 'deployments', 'duckeats')!;
    expect(d.spec.replicas).toBe(2);
    expect(d.metadata.labels['kustomize.toolkit.fluxcd.io/name']).toBe('duckeats');
    expect(d.spec.template.spec.containers[0].env[0].valueFrom.secretKeyRef).toEqual({ name: 'orders-db-app', key: 'uri' });
    expect(l.api.get('api/v1', 'duckeats', 'services', 'duckeats')!.spec.ports[0].port).toBe(80);
    expect(l.api.get('apis/apps/v1', 'flux-system', 'deployments', 'kustomize-controller')).toBeDefined();
    const get = await l.run(['flux', 'get', 'kustomizations']);
    expect(get.out).toMatch(/^NAME\s+REVISION\s+SUSPENDED\s+READY\s+MESSAGE\nduckeats\s+main@sha1:[0-9a-f]{8}\s+False\s+True\s+Applied revision: main@sha1:[0-9a-f]{40}\n$/);
    expect((await l.run(['flux', 'get', 'sources', 'git'])).out).toContain("stored artifact for revision 'main@sha1:");
    const facts = await l.g.facts();
    expect(facts).toMatchObject({ gitRepositoryReady: true, kustomizationReady: true, appliedHead: true, driftCorrections: 0 });
    expect(facts.inventory).toEqual(['_duckeats__Namespace', 'duckeats_duckeats__Service', 'duckeats_duckeats_apps_Deployment']);
    // an idle interval changes nothing
    l.advance(31_000);
    await l.g.controllers.tick();
    expect((await l.g.facts()).driftCorrections).toBe(0);
  });

  it('reverts a manual kubectl scale at the next interval', async () => {
    const l = await lab();
    await bootFlux(l);
    await l.kube.merge('/apis/apps/v1/namespaces/duckeats/deployments/duckeats', { spec: { replicas: 5 } });
    await l.g.controllers.tick();
    expect(l.api.get('apis/apps/v1', 'duckeats', 'deployments', 'duckeats')!.spec.replicas).toBe(5);
    l.advance(31_000);
    await l.g.controllers.tick();
    expect(l.api.get('apis/apps/v1', 'duckeats', 'deployments', 'duckeats')!.spec.replicas).toBe(2);
    const facts = await l.g.facts();
    expect(facts.driftCorrections).toBe(1);
    expect(facts.lastDrift).toBe('Deployment/duckeats/duckeats configured');
    expect(l.logs.some((s) => s.includes('Deployment/duckeats/duckeats configured'))).toBe(true);
  });

  it('applies the HPA from git and leaves its replica count alone', async () => {
    const l = await lab();
    await bootFlux(l);
    await cloneAndPush(l, async () => {
      expect((await l.run(['sed', '-i', 's/^# //', 'hpa.yaml'])).code).toBe(0);
      await l.run(['sed', '-i', 's/# - hpa.yaml/- hpa.yaml/', 'kustomization.yaml']);
      await l.run(['sed', '-i', 's/^  replicas: 2$//', 'deployment.yaml']);
    }, 'Enable the HPA');
    expect((await l.g.facts()).hpaEnabledInGit).toBe(true);
    const r = await l.run(['flux', 'reconcile', 'kustomization', 'duckeats', '--with-source']);
    expect(r.code, r.err).toBe(0);
    expect(r.out).toContain('► annotating GitRepository duckeats in flux-system namespace');
    expect(r.out).toMatch(/applied revision main@sha1:[0-9a-f]{40}/);
    const hpa = l.api.get('apis/autoscaling/v2', 'duckeats', 'horizontalpodautoscalers', 'duckeats')!;
    expect(hpa.spec).toMatchObject({ minReplicas: 2, maxReplicas: 20, scaleTargetRef: { kind: 'Deployment', name: 'duckeats' } });
    // the HPA scales the Deployment; Flux must not take it back
    await l.kube.merge('/apis/apps/v1/namespaces/duckeats/deployments/duckeats', { spec: { replicas: 6 } });
    for (let i = 0; i < 3; i++) {
      l.advance(31_000);
      await l.g.controllers.tick();
    }
    expect(l.api.get('apis/apps/v1', 'duckeats', 'deployments', 'duckeats')!.spec.replicas).toBe(6);
    expect((await l.g.facts()).appliedHead).toBe(true);
  });

  it('prunes what was removed from git and restores what was deleted from the cluster', async () => {
    const l = await lab();
    await bootFlux(l);
    await cloneAndPush(l, async () => {
      expect((await l.run(['git', 'rm', 'service.yaml'])).out).toContain("rm 'service.yaml'");
      await l.run(['sed', '-i', 's/  - service.yaml//', 'kustomization.yaml']);
    }, 'Remove the service');
    l.advance(31_000);
    await l.g.controllers.tick();
    expect(l.api.get('api/v1', 'duckeats', 'services', 'duckeats')).toBeUndefined();
    const facts = await l.g.facts();
    expect(facts.prunes).toBe(1);
    expect(facts.inventory).not.toContain('duckeats_duckeats__Service');
    // the finale: the namespace is deleted, Flux brings the app back
    await l.kube.del('/api/v1/namespaces/duckeats');
    expect(l.api.get('apis/apps/v1', 'duckeats', 'deployments', 'duckeats')).toBeUndefined();
    l.advance(31_000);
    await l.g.controllers.tick();
    expect(l.api.get('apis/apps/v1', 'duckeats', 'deployments', 'duckeats')!.spec.replicas).toBe(2);
    const ev = await l.run(['flux', 'events']);
    expect(ev.out).toContain('Namespace/duckeats created');
  });

  it('reports a build error from git as not ready', async () => {
    const l = await lab();
    await bootFlux(l);
    await cloneAndPush(l, async () => { await l.run(['sed', '-i', 's/service.yaml/svc.yaml/', 'kustomization.yaml']); }, 'Typo');
    await l.run(['flux', 'reconcile', 'source', 'git', 'duckeats']);
    l.advance(31_000);
    await l.g.controllers.tick();
    const get = await l.run(['flux', 'get', 'ks']);
    expect(get.out).toMatch(/duckeats\s+main@sha1:\w+\s+False\s+False\s+kustomize build failed: accumulating resources/);
    expect((await l.g.facts()).kustomizationReady).toBe(false);
  });
});
