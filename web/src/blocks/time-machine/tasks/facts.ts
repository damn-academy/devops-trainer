// The facts a goal check reads, taken from the running control plane of the
// version. Objects come straight from the API over the in-page connection
// (GET on the plain listener, the same bytes kubectl gets), which works in
// every era without depending on a CLI's output flags:
//   v1 (v0.19+)       discovery: /api/v1, then /apis and each group's
//                     preferred version, to find the resource of a kind;
//   v1beta1, v1beta3  no reliable discovery lists, so the core kinds of
//                     2014-2015 have fixed paths (the tags' pkg/master).
// Commands run through the sandbox shell with the version's own CLI.

import type { Http } from '../../../engine/time-machine/nodes/kubelet';
import { normalizePod, type Obj } from '../../../engine/time-machine/nodes/shapes';

export interface ObjectView {
  kind: string;
  name: string;
  namespace?: string;
  labels: Record<string, string>;
  /** Pods only: the node the scheduler bound it to, and its phase. */
  node?: string;
  phase?: string;
  raw: Obj;
}

export interface CommandResult {
  code: number;
  out: string;
}

export interface Facts {
  /** Every object of the kind, in all namespaces; empty when the version does not serve the kind. */
  list(kind: string): Promise<ObjectView[]>;
  /** Runs a command line in the sandbox shell. */
  run(line: string): Promise<CommandResult>;
}

/** Resource paths of the kinds the v1beta1 and v1beta3 apiservers served (pkg/master/master.go of v0.4–v0.18). */
const LEGACY: Record<string, { v1beta1: string; v1beta3: string }> = {
  Pod: { v1beta1: 'pods', v1beta3: 'pods' },
  ReplicationController: { v1beta1: 'replicationControllers', v1beta3: 'replicationcontrollers' },
  Service: { v1beta1: 'services', v1beta3: 'services' },
  Endpoints: { v1beta1: 'endpoints', v1beta3: 'endpoints' },
  Node: { v1beta1: 'minions', v1beta3: 'nodes' },
  Minion: { v1beta1: 'minions', v1beta3: 'nodes' },
  Event: { v1beta1: 'events', v1beta3: 'events' },
};

interface ResourceList { resources?: { name: string; kind?: string }[] }
interface GroupList { groups?: { name: string; preferredVersion?: { groupVersion: string }; versions?: { groupVersion: string }[] }[] }

/** The kinds of the core v1 group in v1.0. */
const CORE_V1 = new Set(['Pod', 'ReplicationController', 'Service', 'Endpoints', 'Node', 'Namespace', 'Event', 'Secret', 'ServiceAccount', 'PersistentVolume', 'PersistentVolumeClaim', 'ResourceQuota', 'LimitRange', 'PodTemplate', 'ComponentStatus']);

/** The resource name of a kind, as the API of v1.0 and v1.1 names it. */
export function pluralOf(kind: string): string {
  const k = kind.toLowerCase();
  if (k.endsWith('endpoints')) return k;
  if (k.endsWith('s')) return `${k}es`;
  if (k.endsWith('y')) return `${k.slice(0, -1)}ies`;
  return `${k}s`;
}

/** Finds the list path of a kind through the v1 discovery documents. */
export class Discovery {
  private paths = new Map<string, string>();
  /** When a kind was last not found: a CRD may register it later, so a miss is retried after missTtl ms. */
  private misses = new Map<string, number>();
  private groups?: Promise<string[]>;
  constructor(private http: Http, private now: () => number = Date.now, private missTtl = 10_000) {}

  async pathOf(kind: string): Promise<string | null> {
    const hit = this.paths.get(kind);
    if (hit) return hit;
    const missed = this.misses.get(kind);
    if (missed !== undefined && this.now() - missed < this.missTtl) return null;
    if (missed !== undefined) this.groups = undefined; // the API groups may have changed since
    const found = (await this.search('/api/v1', kind)) ?? (await this.searchGroups(kind));
    if (found) { this.paths.set(kind, found); this.misses.delete(kind); } else this.misses.set(kind, this.now());
    return found;
  }

  private async search(prefix: string, kind: string): Promise<string | null> {
    const r = await this.http('GET', prefix);
    // v1.0 serves no resource list at /api/v1: the core kinds have fixed paths there.
    if (r.status === 404 && prefix === '/api/v1') return CORE_V1.has(kind) ? `${prefix}/${pluralOf(kind)}` : null;
    if (r.status !== 200) return null;
    // Before v1.2 the resource list carries no kind field: match the plural name.
    const res = (r.body as ResourceList)?.resources?.find((x) => !x.name.includes('/') && (x.kind ? x.kind === kind : x.name === pluralOf(kind)));
    return res ? `${prefix}/${res.name}` : null;
  }

  private async searchGroups(kind: string): Promise<string | null> {
    this.groups ??= this.http('GET', '/apis').then((r) =>
      // Every served version, the preferred one first: in v1.8 batch prefers v1, but CronJob lives in batch/v1beta1.
      r.status === 200 ? ((r.body as GroupList)?.groups ?? []).flatMap((g) => [...new Set([g.preferredVersion?.groupVersion, ...(g.versions ?? []).map((x) => x.groupVersion)])].filter((x): x is string => !!x)) : []);
    for (const gv of await this.groups) {
      const p = await this.search(`/apis/${gv}`, kind);
      if (p) return p;
    }
    return null;
  }
}

export function viewOf(kind: string, raw: Obj, apiVersion: string): ObjectView {
  // A v1beta1 pod keeps its containers in desiredState.manifest: goals name them
  // by the later path spec.containers, which is added here.
  if (kind === 'Pod' && !raw.spec && raw.desiredState?.manifest?.containers) raw = { ...raw, spec: { containers: raw.desiredState.manifest.containers } };
  const meta = raw.metadata ?? {};
  const v: ObjectView = {
    kind,
    name: meta.name ?? raw.id ?? '',
    namespace: meta.namespace ?? raw.namespace,
    labels: meta.labels ?? raw.labels ?? {},
    raw,
  };
  if (kind === 'Pod') {
    const p = normalizePod(raw, apiVersion);
    v.node = p.node;
    v.phase = p.phase;
  }
  return v;
}

/** Facts read from the API of a running control plane. */
export function apiFacts(http: Http, apiVersion: string, run: (line: string) => Promise<CommandResult>): Facts {
  const discovery = apiVersion === 'v1' ? new Discovery(http) : null;
  return {
    async list(kind) {
      let path: string | null;
      if (discovery) path = await discovery.pathOf(kind);
      else {
        const legacy = LEGACY[kind];
        path = legacy ? `/api/${apiVersion}/${legacy[apiVersion as 'v1beta1' | 'v1beta3'] ?? legacy.v1beta3}` : null;
      }
      if (!path) return [];
      const r = await http('GET', path);
      if (r.status !== 200) return [];
      const items: Obj[] = (r.body as Obj)?.items ?? (r.body as Obj)?.minions ?? [];
      return items.map((o) => viewOf(kind, o, apiVersion));
    },
    run,
  };
}
