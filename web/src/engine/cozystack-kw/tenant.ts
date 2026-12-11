// The parts of the tenant chart (packages/apps/tenant, templates/namespace.yaml
// and quota.yaml) that depend on the parent tenant and on the values: the
// namespace with the labels of the inherited services and of its ancestors,
// the cozystack-values Secret the tenant's own releases read, the
// ResourceQuota tenant-quota and its LimitRange. helm rendered the chart once,
// offline, so these objects are written here the way the templates write
// them; the rest of the chart (role bindings, network policies, the info
// release) comes from the rendered manifest.

import type { Obj } from './client';

/** The tenant's namespace: tenant-<name> under tenant-root, <parent namespace>-<name> deeper (the chart's tenant.name). */
export function tenantNamespace(name: string, parentNs: string): string {
  return parentNs === 'tenant-root' ? `tenant-${name}` : `${parentNs}-${name}`;
}

/** The services a tenant namespace inherits: the `_namespace` block of the parent's cozystack-values Secret. */
export interface ParentValues {
  host?: string;
  etcd?: string;
  ingress?: string;
  gateway?: string;
  monitoring?: string;
  seaweedfs?: string;
}

/** Reads the `_namespace:` block of a cozystack-values values.yaml (flat `key: value` lines). */
export function parseNamespaceValues(yaml: string): ParentValues {
  const out: Record<string, string> = {};
  let inside = false;
  for (const line of yaml.split('\n')) {
    if (/^_namespace:\s*$/.test(line)) {
      inside = true;
      continue;
    }
    if (inside && /^\S/.test(line)) break;
    const m = inside ? /^\s+([\w-]+):\s*(.*)$/.exec(line) : null;
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

/** cozystack's default CPU allocation ratio: a tenant's CPU request quota is its limit divided by it. */
const CPU_ALLOCATION_RATIO = 10;

export function quantityBytes(q: string): number {
  const m = /^([0-9.]+)([a-zA-Z]*)$/.exec(String(q).trim());
  if (!m) return NaN;
  const mult: Record<string, number> = { '': 1, k: 1e3, M: 1e6, G: 1e9, T: 1e12, Ki: 1024, Mi: 1024 ** 2, Gi: 1024 ** 3, Ti: 1024 ** 4 };
  return Number(m[1]) * (mult[m[2]] ?? NaN);
}

export function quantityCores(q: string): number {
  const s = String(q).trim();
  return s.endsWith('m') ? Number(s.slice(0, -1)) / 1000 : Number(s);
}

const COUNTS = /^(pods|services|services\.loadbalancers|services\.nodeports|services\.clusterip|configmaps|secrets|persistentvolumeclaims|replicationcontrollers|resourcequotas)$/;

/**
 * spec.hard of the tenant's ResourceQuota, as cozy-lib.resources.flatten
 * writes it: cpu and memory become limits as written plus requests (cpu
 * divided by the CPU allocation ratio, memory in bytes), storage becomes
 * requests.storage, object counts stay as they are. Checked with helm on
 * the v1.8.0 chart: {cpu: 8, memory: 16Gi, storage: 60Gi} gives
 * limits.cpu 8, limits.memory 16Gi, requests.cpu 0.8, requests.memory
 * 17179869184, requests.storage 60Gi (transcript 02 prints the same quota
 * after the API server normalised it: 800m).
 */
export function tenantQuota(rq: Record<string, unknown> | undefined): Record<string, string> {
  const hard: Record<string, string> = {};
  for (const [k, raw] of Object.entries(rq ?? {})) {
    const v = String(raw);
    if (k === 'cpu') {
      hard['limits.cpu'] = v;
      hard['requests.cpu'] = String(Math.round((quantityCores(v) / CPU_ALLOCATION_RATIO) * 1e6) / 1e6);
    } else if (k === 'memory' || k === 'ephemeral-storage') {
      hard[`limits.${k}`] = v;
      hard[`requests.${k}`] = String(Math.round(quantityBytes(v)));
    } else if (k === 'storage') hard['requests.storage'] = v;
    else hard[COUNTS.test(k) || k.includes('.') ? k : `requests.${k}`] = v;
  }
  return hard;
}

const q = (v: string) => JSON.stringify(v);

/** The tenant objects that depend on the parent and the values, as YAML documents (namespace first). */
export function tenantObjects(hr: Obj, parent: ParentValues, parentUid?: string): string[] {
  const name = String(hr.metadata.name).replace(/^tenant-/, '');
  const ns: string = hr.metadata.namespace;
  const v: Obj = hr.spec?.values ?? {};
  const own = tenantNamespace(name, ns);
  const host = v.host ? String(v.host) : parent.host ? `${name}.${parent.host}` : '';
  const pick = (k: 'etcd' | 'ingress' | 'monitoring' | 'seaweedfs') => (v[k] ? own : parent[k] ?? '');
  const svc = { etcd: pick('etcd'), ingress: pick('ingress'), gateway: v.gateway ? own : parent.gateway ?? '', monitoring: pick('monitoring'), seaweedfs: pick('seaweedfs') };
  // tenant.ancestorTenantLabels: tenant-root, every dash-prefix of the namespace name, and the namespace itself.
  const parts = own.split('-');
  const ancestors = new Set(['tenant-root']);
  for (let i = 2; i <= parts.length; i++) ancestors.add(parts.slice(0, i).join('-'));
  const labels = [
    ...[...ancestors].sort().map((a) => `    tenant.cozystack.io/${a}: ""`),
    ...Object.entries(svc).map(([k, x]) => `    namespace.cozystack.io/${k}: ${q(x)}`),
    `    namespace.cozystack.io/host: ${q(host)}`,
    '    alpha.kubevirt.io/auto-memory-limits-ratio: "1.0"',
    // Set on a real 1.8.0 by Flux sharding (transcript 02); the tab has one shard.
    '    internal.cozystack.io/flux-shard: "shard0"',
  ];
  const owner = parentUid
    ? `\n  ownerReferences:\n  - apiVersion: v1\n    blockOwnerDeletion: true\n    controller: true\n    kind: Namespace\n    name: ${ns}\n    uid: ${parentUid}`
    : '';
  const out = [
    `apiVersion: v1\nkind: Namespace\nmetadata:\n  name: ${own}\n  labels:\n${labels.join('\n')}${owner}`,
    `apiVersion: v1\nkind: Secret\nmetadata:\n  name: cozystack-values\n  namespace: ${own}\n  labels:\n    reconcile.fluxcd.io/watch: Enabled\ntype: Opaque\nstringData:\n  values.yaml: |\n    _namespace:\n${Object.entries({ ...svc, host }).map(([k, x]) => `      ${k}: ${q(x)}`).join('\n')}`,
  ];
  const hard = tenantQuota(v.resourceQuotas);
  if (Object.keys(hard).length) {
    out.push(`apiVersion: v1\nkind: ResourceQuota\nmetadata:\n  name: tenant-quota\n  namespace: ${own}\nspec:\n  hard:\n${Object.entries(hard).map(([k, x]) => `    ${k}: ${q(x)}`).join('\n')}`);
    const has = (r: string) => `requests.${r}` in hard || `limits.${r}` in hard;
    const def: string[] = [];
    const req: string[] = [];
    if (has('cpu')) {
      def.push('        cpu: "250m"');
      req.push('        cpu: "25m"');
    }
    if (has('memory')) {
      def.push('        memory: "128Mi"');
      req.push('        memory: "128Mi"');
    }
    if (has('ephemeral-storage')) {
      def.push('        ephemeral-storage: "2Gi"');
      req.push('        ephemeral-storage: "50Mi"');
    }
    if (def.length) out.push(`apiVersion: v1\nkind: LimitRange\nmetadata:\n  name: tenant-range-limits\n  namespace: ${own}\nspec:\n  limits:\n    - default:\n${def.join('\n')}\n      defaultRequest:\n${req.join('\n')}\n      type: Container`);
  }
  return out;
}
