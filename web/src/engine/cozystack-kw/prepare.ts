// Brings the shared platform to a lab's starting state (stage.ts, and the
// end-to-end test of the labs): the lab's manifests, its home files and its
// identity. No DOM here, so the test runs it under Node.

import type { CozyLab, IdentityId, LabSetup } from './lab-types';
import { t } from '../../core/i18n';
import type { CozystackTab } from './platform';

export interface LabHome {
  tab: CozystackTab;
  files: Record<string, string>;
  identity: IdentityId;
  /** Goals reached per lab (the stage's saved session); absent in tests. */
  goals?: Record<string, [string, number][]>;
}

/** The namespace a manifest names in its metadata (the first one). */
function namespaceOf(doc: string): string | undefined {
  return /^metadata:\s*\n(?:\s+.*\n)*?\s+namespace:\s*(\S+)/m.exec(doc)?.[1]?.replace(/["']/g, '');
}

/**
 * Brings the platform to the lab's starting state: each manifest is created
 * as the platform administrator unless its object exists (kubectl create;
 * AlreadyExists is fine), after the namespace it names exists.
 */
export async function prepareLab(p: LabHome, lab: CozyLab, say: (s: string) => void = () => {}): Promise<void> {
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
  for (const m of lab.prepare ?? []) {
    const ns = namespaceOf(m);
    if (ns) {
      for (let i = 0; i < 240; i++) {
        if (await p.tab.client.getOr(`/api/v1/namespaces/${ns}`)) break;
        if (i % 10 === 0) say(ns);
        await new Promise((r) => setTimeout(r, 500));
      }
    }
    for (let attempt = 0; ; attempt++) {
      const r = await p.tab.kubectl(['create', '-f', '-'], m);
      if (r.code === 0 || /AlreadyExists|already exists/.test(r.stderr)) break;
      // An application whose namespace was just created may meet a cache that does not know it yet.
      if (attempt > 20) throw new Error(`prepare ${lab.id}: ${r.stderr || r.stdout}`);
      await new Promise((res) => setTimeout(res, 1000));
    }
  }
  p.files = { ...Object.fromEntries(Object.entries(lab.files ?? {}).map(([k, v]) => [k, t(v)])), ...p.files };
  if (lab.setup) await lab.setup(labSetup(p, lab, say));
  p.identity = lab.identity;
}

/** The steps of a lab's setup, as the platform administrator and the tenant clusters' administrator. */
export function labSetup(p: LabHome, lab: CozyLab, say: (s: string) => void): LabSetup {
  return {
    kubectl: (args, stdin) => p.tab.kubectl(args, stdin),
    async clusterKubectl(cluster, args, stdin, ns = 'tenant-academy') {
      const { tenantClusters } = await import('./tenantk8s/controller');
      const c = tenantClusters.get(`${ns}/kubernetes-${cluster}`);
      if (!c || c.phase !== 'Ready') return { code: 1, stdout: '', stderr: `cluster ${cluster} is not running\n` };
      return c.endpoint.kubectl(args, stdin);
    },
    async until(what, fn, timeoutMs = 600_000) {
      const end = Date.now() + timeoutMs;
      let n = 0;
      for (;;) {
        if (await fn().catch(() => false)) return;
        if (Date.now() > end) throw new Error(`prepare ${lab.id}: timed out waiting for ${what}`);
        if (n++ % 10 === 0) say(what);
        await new Promise((r) => setTimeout(r, 1000));
      }
    },
    get files() { return p.files; },
    reached: (p.goals?.[lab.id] ?? []).map(([id]) => id),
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
  };
}
