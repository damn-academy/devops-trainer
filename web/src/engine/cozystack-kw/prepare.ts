// Brings the shared platform to a lab's starting state (stage.ts, and the
// end-to-end test of the labs): the lab's manifests, its home files and its
// identity. No DOM here, so the test runs it under Node.

import type { CozyLab, IdentityId, LabSetup, PrepareStep } from './lab-types';
import { bi, t, type Bi } from '../../core/i18n';
import type { CozystackTab } from './platform';

export interface LabHome {
  tab: CozystackTab;
  files: Record<string, string>;
  identity: IdentityId;
  /** Goals reached per lab (the stage's saved session); absent in tests. */
  goals?: Record<string, [string, number][]>;
  /** Environment variables of the terminal that a lab's setup gave (PGPASSWORD of a minted user). */
  env?: Record<string, string>;
  /** Which lab laid out each home file (state/session.ts); absent in tests that do not care. */
  origins?: Record<string, string>;
  /** What the last prepareLab did with the lab's drafts, for the stage to tell the learner. */
  laidOut?: LaidOut;
}

/** The drafts of a lab in the home directory after prepareLab. */
export interface LaidOut {
  /** Drafts put in the home directory now (new, or replacing another lab's file). */
  laid: string[];
  /** Drafts of this lab the learner already has: left as they are. */
  kept: string[];
  /** Another lab's file of the same name, kept under a new name: [draft, copy]. */
  moved: [string, string][];
  /** What the lab's setup changed in the tenant without the learner asking (LabSetup.notice). */
  notes?: string[];
}

/**
 * Puts the lab's drafts into the home directory. A lab that continues the
 * learner's platform finds the previous labs' files there; before
 * 17.12.2026 a file of the same name was kept, so a lab whose draft shared a
 * name with an earlier lab's file (billing.yaml) opened that file instead of
 * its own (personas C1). Now a draft replaces a file another lab laid out or
 * the learner wrote, which is kept as `<name>.bak`; a draft this lab laid
 * out earlier stays as the learner edited it.
 */
export function layOutFiles(files: Record<string, string>, origins: Record<string, string>, labId: string, drafts: Record<string, string>): LaidOut {
  const r: LaidOut = { laid: [], kept: [], moved: [] };
  for (const [name, text] of Object.entries(drafts)) {
    const current = files[name];
    if (current !== undefined && origins[name] === labId) { r.kept.push(name); continue; }
    if (current !== undefined && current !== text) {
      let copy = `${name}.bak`;
      for (let i = 2; files[copy] !== undefined && files[copy] !== current; i++) copy = `${name}.bak${i}`;
      files[copy] = current;
      r.moved.push([name, copy]);
    }
    files[name] = text;
    origins[name] = labId;
    r.laid.push(name);
  }
  return r;
}

/** The namespace a manifest names in its metadata (the first one). */
function namespaceOf(doc: string): string | undefined {
  return /^metadata:\s*\n(?:\s+.*\n)*?\s+namespace:\s*(\S+)/m.exec(doc)?.[1]?.replace(/["']/g, '');
}

/**
 * Brings the platform to the lab's starting state: each manifest is created
 * as the platform administrator unless its object exists (kubectl create;
 * AlreadyExists is fine), after the namespace it names exists; the steps
 * (lab-types.ts PrepareStep) run in their place in the list.
 */
export async function prepareLab(p: LabHome, lab: CozyLab, say: (s: string) => void = () => {}): Promise<void> {
  // A writer left running by a lab that ended early (obs/writer.ts) would refuse this lab's `writer`.
  (await import('./obs/writer')).stopWriter();
  // The terminal's environment is the lab's own (setEnv in its setup): a password an earlier lab put into
  // PGPASSWORD would win over ~/.pgpass, as in libpq, and sign the owner in with the wrong one.
  p.env = {};
  // Patches first: they set objects that exist from boot, which the manifests may rely on.
  for (const x of lab.preparePatches ?? []) {
    const args = ['patch', x.resource, x.name, ...(x.namespace ? ['-n', x.namespace] : []), '--type', 'merge', '-p', JSON.stringify(x.patch)];
    for (let attempt = 0; ; attempt++) {
      const r = await p.tab.kubectl(args);
      if (r.code === 0) break;
      if (attempt > 20) throw new Error(`prepare ${lab.id}: ${r.stderr || r.stdout}`);
      await new Promise((res) => setTimeout(res, 1000));
    }
  }
  await runPrepare(p, lab, lab.prepare ?? [], say);
  // Every lab starts in the home folder, not where `cd` left the previous one (personas C1, 17.12.2026).
  const { workspace } = await import('./gitops/repository');
  const { HOME } = await import('../cloudlab/gitops/fs');
  workspace.fs.cwd = HOME;
  const files = { ...p.files };
  const origins = p.origins ?? {};
  p.laidOut = layOutFiles(files, origins, lab.id, Object.fromEntries(Object.entries(lab.files ?? {}).map(([k, v]) => [k, t(v)])));
  p.files = files;
  p.origins = origins;
  if (lab.setup) await lab.setup(labSetup(p, lab, say));
  p.identity = lab.identity;
}

/**
 * Runs a list of manifests and steps (CozyLab.prepare, or a ticket's
 * preparation, CozyTicket.prepare): each manifest is created as the platform
 * administrator unless its object exists, after the namespace it names exists.
 */
export async function runPrepare(p: LabHome, lab: CozyLab, items: (string | PrepareStep)[], say: (s: string) => void = () => {}): Promise<void> {
  for (const m of items) {
    if (typeof m !== 'string') { await step(p, lab, m, say); continue; }
    const ns = namespaceOf(m);
    if (ns) await namespace(p, ns, say);
    // A manifest of an operator's API registers that operator's CRDs first (crd-families.ts).
    await p.tab.crds?.ensureFor(m.split(/^---\s*$/m));
    for (let attempt = 0; ; attempt++) {
      const r = await p.tab.kubectl(['create', '--save-config', '-f', '-'], m);
      if (r.code === 0 || /AlreadyExists|already exists/.test(r.stderr)) break;
      // An API server validates a create before it looks for the object: cozystack-api refused to create the
      // existing Tenant dev with «exceeds the remaining "memory" quota» when a later lab's machine filled
      // Nordline (review round 30.12.2026, Н-3). The object is there, so there is nothing to create.
      if (await exists(p, m)) break;
      // After «Start from a clean platform» the tenant controller creates the
      // namespaces of the tree a while after the Tenant objects (ПРА-8/1): wait for it.
      if (ns && /namespaces? "[^"]+" not found/.test(r.stderr) && attempt < 600) { await namespace(p, ns, say); await new Promise((res) => setTimeout(res, 1000)); continue; }
      // An application whose namespace was just created may meet a cache that does not know it yet.
      if (attempt > 20) throw new Error(`prepare ${lab.id}: ${r.stderr || r.stdout}`);
      await new Promise((res) => setTimeout(res, 1000));
    }
  }
}

/** Whether every object of a manifest exists (`kubectl get -f -` as the platform administrator). */
export async function exists(p: Pick<LabHome, 'tab'>, manifest: string): Promise<boolean> {
  return (await p.tab.kubectl(['get', '-f', '-', '-o', 'name'], manifest)).code === 0;
}

/** Waits up to ten minutes for a namespace: a tenant's appears when its chart is installed. */
export async function namespace(p: Pick<LabHome, 'tab'>, ns: string, say: (s: string) => void): Promise<void> {
  for (let i = 0; i < 1200; i++) {
    if (await p.tab.client.getOr(`/api/v1/namespaces/${ns}`)) return;
    if (i % 10 === 0) say(ns);
    await new Promise((r) => setTimeout(r, 500));
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function step(p: LabHome, lab: CozyLab, s: PrepareStep, say: (s: string) => void): Promise<void> {
  if ('kubectl' in s) {
    const ns = s.kubectl[s.kubectl.indexOf('-n') + 1];
    if (s.kubectl.includes('-n') && ns) await namespace(p, ns, say);
    for (let attempt = 0; ; attempt++) {
      const r = await p.tab.kubectl(s.kubectl, s.stdin);
      if (r.code === 0) return;
      if (attempt > 20) {
        if (s.required) throw new Error(`prepare ${lab.id}: kubectl ${s.kubectl.join(' ')}: ${r.stderr || r.stdout}`);
        say(`kubectl ${s.kubectl[0]}: ${r.stderr.trim()}`);
        return;
      }
      await sleep(1000);
    }
  }
  if ('wait' in s) {
    const re = new RegExp(s.wait.match, 'm');
    const end = Date.now() + (s.wait.timeoutSec ?? 300) * 1000;
    for (let i = 0; ; i++) {
      const r = await p.tab.kubectl(['get', ...s.wait.args]);
      if (r.code === 0 && re.test(r.stdout)) return;
      if (Date.now() > end) throw new Error(`prepare ${lab.id}: waited for ${s.wait.args.join(' ')} =~ ${s.wait.match}: ${(r.stderr || r.stdout).trim()}`);
      if (i % 10 === 0) say(s.wait.args.join(' '));
      await sleep(1000);
    }
  }
  const [ns, cluster] = s.sql.cluster.split('/');
  for (let i = 0; ; i++) {
    const r = await p.tab.kubectl(['get', 'clusters.postgresql.cnpg.io', cluster, '-n', ns, '-o', 'jsonpath={.status.readyInstances}']);
    if (r.code === 0 && Number(r.stdout) > 0) break;
    if (i > 600) throw new Error(`prepare ${lab.id}: Postgres ${s.sql.cluster} is not ready`);
    if (i % 10 === 0) say(s.sql.cluster);
    await sleep(1000);
  }
  const { databaseFor } = await import('./psql');
  await (await databaseFor(s.sql.cluster)).exec(s.sql.sql);
}

/** The steps of a lab's setup, as the platform administrator and the tenant clusters' administrator. */
export interface SetupOptions {
  /** LabSetup.again: the ticket is prepared again. */
  again?: boolean;
  /** What a preparation that gave up waiting tells the learner to do (default: start from a clean platform). */
  advice?: Bi;
}

export function labSetup(p: LabHome, lab: CozyLab, say: (s: string) => void, o: SetupOptions = {}): LabSetup {
  const advice = o.advice ?? bi('Нажмите «Начать с чистой платформы», и лабораторная подготовит всё заново.', 'Press “Start from a clean platform”, and the lab prepares everything again.');
  return {
    kubectl: (args, stdin) => p.tab.kubectl(args, stdin),
    async clusterKubectl(cluster, args, stdin, ns = 'tenant-academy') {
      const { tenantClusters } = await import('./tenantk8s/controller');
      const c = tenantClusters.get(`${ns}/kubernetes-${cluster}`);
      if (!c || c.phase !== 'Ready') return { code: 1, stdout: '', stderr: `cluster ${cluster} is not running\n` };
      return c.endpoint.kubectl(args, stdin);
    },
    async until(label, fn, timeoutMs = 600_000) {
      const what = typeof label === 'string' ? label : t(label);
      const end = Date.now() + timeoutMs;
      let n = 0;
      for (;;) {
        if (await fn().catch(() => false)) return;
        if (Date.now() > end) throw new Error(`${t(bi(`подготовка не дождалась: ${what}.`, `the preparation gave up waiting: ${what}.`))} ${t(advice)}`);
        if (n++ % 10 === 0) say(what);
        await new Promise((r) => setTimeout(r, 1000));
      }
    },
    get files() { return p.files; },
    reached: (p.goals?.[lab.id] ?? []).map(([id]) => id),
    again: !!o.again,
    managementKubeconfig: () => p.tab.managementKubeconfig ?? '',
    serviceAccountKubeconfig: (ns, name) => {
      if (!p.tab.serviceAccountKubeconfig) throw new Error('the platform cannot issue service account kubeconfigs');
      return p.tab.serviceAccountKubeconfig(ns, name);
    },
    async gitCommit(repo, files, message) {
      const { workspace } = await import('./gitops/repository');
      await workspace.ready();
      await workspace.server.commitFiles(repo, files, message);
    },
    async sql(ns, app, statements) {
      const { configurePostgres, databaseFor } = await import('./psql');
      const cluster = `${ns}/postgres-${app}`;
      const values = (await p.tab.client.getOr(`/apis/helm.toolkit.fluxcd.io/v2/namespaces/${ns}/helmreleases/postgres-${app}`))?.spec?.values ?? {};
      await configurePostgres(cluster, values);
      await (await databaseFor(cluster)).exec(statements);
    },
    async startGuest(ns, vmi, service) {
      const { startGuest } = await import('./vm/runtime');
      await startGuest(p.tab, ns, vmi, service);
    },
    async fillVolume(ns, pod) {
      const { fillVolume, quantity } = await import('./obs/metrics');
      const object = await p.tab.client.getOr(`/api/v1/namespaces/${ns}/pods/${pod}`);
      const claim = object?.spec?.volumes?.find((v: { persistentVolumeClaim?: { claimName: string } }) => v.persistentVolumeClaim)?.persistentVolumeClaim?.claimName;
      const pvc = claim ? await p.tab.client.getOr(`/api/v1/namespaces/${ns}/persistentvolumeclaims/${claim}`) : undefined;
      fillVolume(ns, pod, quantity(pvc?.status?.capacity?.storage ?? pvc?.spec?.resources?.requests?.storage, 1024 ** 3));
    },
    async mergeKubeconfig(text) {
      const { mergedConfig } = await import('./tenantk8s/contexts');
      const { parse } = await import('yaml');
      const current = p.files['.kube/config'];
      const others = current ? [current, text] : [text];
      // The platform context stays current: plain kubectl keeps going to the platform.
      const merged = parse(mergedConfig(others));
      merged['current-context'] = 'management';
      const { stringify } = await import('yaml');
      p.files['.kube/config'] = stringify(merged);
    },
    async flux(cluster, args, ns = 'tenant-academy') {
      const { tenantClusters } = await import('./tenantk8s/controller');
      const { fluxOn } = await import('./gitops/flux');
      const c = tenantClusters.get(`${ns}/kubernetes-${cluster}`);
      if (!c || c.phase !== 'Ready') return { code: 1, out: `cluster ${cluster} is not running\n` };
      let out = '';
      const code = await fluxOn(p.tab.bundle.crds, c.endpoint, args, { out: (x) => { out += x; }, err: (x) => { out += x; } }).catch((e) => { out += String(e); return 1; });
      return { code, out };
    },
    say,
    notice: (text) => { (p.laidOut ??= { laid: [], kept: [], moved: [] }).notes = [...(p.laidOut.notes ?? []), t(text)]; },
    setEnv: (name, value) => { p.env = { ...p.env, [name]: value }; },
    setFile: (name, content) => {
      // A draft the lab's setup writes follows the same rule as the lab's `files` (layOutFiles).
      const r = layOutFiles(p.files, p.origins ??= {}, lab.id, { [name]: t(content) });
      const all = p.laidOut ??= { laid: [], kept: [], moved: [] };
      all.laid.push(...r.laid); all.kept.push(...r.kept); all.moved.push(...r.moved);
    },
  };
}
