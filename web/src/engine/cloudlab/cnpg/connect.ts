// How a client reaches a cluster's database: by the -rw, -ro or -r Service
// (or an instance pod) name, with the credentials of the cluster's secret.
// The answer depends on the instances behind the Service right now: during a
// failover -rw has no primary, and connections time out or are refused, as
// they do on a real cluster.

import type { Lab } from '../types';
import type { ClusterState, Operator } from './operator';

export type Kind = 'rw' | 'ro' | 'r' | 'pod';

export interface ConnInfo {
  host?: string;
  port?: number;
  user?: string;
  password?: string;
  dbname?: string;
}

/** Parses postgresql://user:pass@host:port/db and "host=... user=..." strings. */
export function parseConnInfo(s: string): ConnInfo | undefined {
  if (/^postgres(ql)?:\/\//.test(s)) {
    try {
      const u = new URL(s.replace(/^postgres(ql)?:/, 'http:'));
      return { host: u.hostname || undefined, port: u.port ? Number(u.port) : undefined, user: decodeURIComponent(u.username) || undefined, password: decodeURIComponent(u.password) || undefined, dbname: decodeURIComponent(u.pathname.slice(1)) || undefined };
    } catch {
      return undefined;
    }
  }
  if (/\w+=/.test(s)) {
    const o: Record<string, string> = {};
    for (const m of s.matchAll(/(\w+)\s*=\s*('(?:[^'\\]|\\.)*'|\S+)/g)) o[m[1]] = m[2].replace(/^'|'$/g, '');
    return { host: o.host, port: o.port ? Number(o.port) : undefined, user: o.user, password: o.password, dbname: o.dbname };
  }
  return undefined;
}

export interface Target {
  st: ClusterState;
  kind: Kind;
  host: string;
}

/** Finds the cluster behind a host name: <cluster>-rw[.<ns>[.svc[.cluster.local]]] or an instance pod. */
export function resolveHost(op: Operator, host: string, defaultNs?: string): Target | undefined {
  const m = /^([a-z0-9-]+?)(?:-(rw|ro|r)|-(\d+))(?:\.([a-z0-9-]+))?(?:\.svc(?:\.cluster\.local)?)?\.?$/.exec(host.toLowerCase());
  if (!m) return undefined;
  const name = m[1];
  const kind: Kind = m[2] ? (m[2] as Kind) : 'pod';
  const all = [...op.clusters.values()].filter((st) => st.name === name && (!m[4] || st.ns === m[4]));
  const st = all.find((s) => s.ns === (defaultNs ?? 'default')) ?? all[0];
  return st ? { st, kind, host } : undefined;
}

export class ConnError extends Error {}

/** Waits for a server that can take this connection; throws the error psql would print. */
export async function reach(lab: Lab, t: Target, c: ConnInfo, pod?: string): Promise<void> {
  const st = t.st;
  const where = `connection to server at "${t.host}", port ${c.port ?? 5432} failed`;
  const failed = new Set(lab.nodes.failed());
  if (!st.ready || !st.db) throw new ConnError(`${where}: Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?`);
  const snap = st.snap;
  const timeout = async () => {
    await new Promise((r) => setTimeout(r, 3000));
    throw new ConnError(`${where}: Connection timed out\n\tIs the server running on that host and accepting TCP/IP connections?`);
  };
  const refused = () => { throw new ConnError(`${where}: Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?`); };
  if (t.kind === 'rw' || (t.kind === 'pod' && pod === snap.primary)) {
    if (st.failingOver || !snap.primary) refused();
    if (snap.primaryNode && failed.has(snap.primaryNode)) {
      // The node lost power: until Kubernetes notices, the Service still points at it.
      if (snap.primaryNodeReady) await timeout();
      refused();
    }
  } else if (t.kind === 'ro') {
    if (!snap.replicas.some((r) => r.ok)) refused();
  } else if (t.kind === 'r') {
    const primaryOk = !!snap.primary && !(snap.primaryNode && failed.has(snap.primaryNode)) && !st.failingOver;
    if (!primaryOk && !snap.replicas.some((r) => r.ok)) refused();
  } else {
    const r = snap.replicas.find((x) => x.name === pod);
    if (!r) refused();
    if (failed.has(r!.node)) await timeout();
  }
  const app = st.appSecret;
  const user = c.user ?? 'app';
  if (c.password !== undefined && app && user === app.user && c.password !== app.password) {
    throw new ConnError(`${where}: FATAL:  password authentication failed for user "${user}"`);
  }
  if (app && user !== app.user && user !== 'postgres') throw new ConnError(`${where}: FATAL:  password authentication failed for user "${user}"`);
}

/** Read-only connections: the -ro Service and replica pods run in hot standby. */
export function readOnlyTarget(t: Target, pod?: string): boolean {
  return t.kind === 'ro' || (t.kind === 'pod' && pod !== t.st.snap.primary);
}
