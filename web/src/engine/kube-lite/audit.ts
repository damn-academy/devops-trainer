// The simulator's API server audit log and the request a kubectl call is
// making (module 7). Every request of the learner's kubectl goes through the
// API client (rbac.ts apiClient), which records one event per request in the
// JSON shape kube-apiserver writes with the tab's audit policy
// (real-facts.ts AUDIT_POLICY: Metadata, RequestResponse for
// selfsubjectaccessreviews, nothing for events, leases, discovery,
// authentication and watches). Admission reads the request from here: who
// asks (request.userInfo of a policy) and where its warnings and audit
// annotations go. Requests of the cluster's own controllers are not logged,
// as the trainer's view filters them anyway (audit-view.ts).

import type { Cluster } from './cluster';
import { hex, sha256, type Obj } from './util';

/** An authenticated user as kube-apiserver sees it. */
export interface Principal {
  user: string;
  uid?: string;
  groups: string[];
  extra?: Record<string, string[]>;
}

/** One kubectl invocation: who it authenticated as, whom it impersonates, the warnings it prints. */
export interface Session {
  principal: Principal;
  impersonated?: Principal;
  warnings: string[];
}

/** The API request in flight: its session and the annotations admission adds to its audit event. */
export interface ApiCall {
  session: Session;
  annotations: Record<string, string>;
  dryRun: boolean;
}

const calls = new WeakMap<Cluster, ApiCall>();

/** The learner's request being served by this cluster, if any. */
export const currentCall = (c: Cluster): ApiCall | undefined => calls.get(c);
/** Who a request acts as: the impersonated user, or the authenticated one. */
export const actingUser = (s: Session): Principal => s.impersonated ?? s.principal;

/** What an API request touches. */
export interface CallTarget {
  verb: string;
  resource: string;
  group: string;
  version: string;
  namespace?: string;
  name?: string;
  subresource?: string;
}

const UNLOGGED_GROUPS = new Set(['events.k8s.io', 'coordination.k8s.io', 'discovery.k8s.io', 'authentication.k8s.io']);
const MAX_EVENTS = 600;

function requestURI(t: CallTarget): string {
  const base = t.group ? `/apis/${t.group}/${t.version}` : `/api/${t.version}`;
  const ns = t.namespace ? `/namespaces/${t.namespace}` : '';
  const withName = t.name && (t.verb !== 'create' || t.subresource) && t.verb !== 'list';
  return `${base}${ns}/${t.resource}${withName ? `/${t.name}` : ''}${t.subresource ? `/${t.subresource}` : ''}`;
}

let counter = 0;
function auditID(c: Cluster): string {
  const h = hex(sha256(`audit:${++counter}:${c.now}`));
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${'89ab'[parseInt(h[16], 16) % 4]}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const userInfo = (p: Principal): Obj => ({ username: p.user, ...(p.uid ? { uid: p.uid } : {}), groups: p.groups, ...(p.extra ? { extra: p.extra } : {}) });
const micro = (ms: number) => new Date(ms).toISOString().replace(/Z$/, '000Z');

interface Outcome {
  code: number;
  authorized: boolean;
  error?: { message: string; reason: string };
  uid?: string;
}

function record(c: Cluster, t: CallTarget, call: ApiCall, o: Outcome): void {
  if (t.verb === 'watch' || UNLOGGED_GROUPS.has(t.group) || (t.group === '' && t.resource === 'events')) return;
  const s = call.session;
  const objectRef: Obj = { resource: t.resource, ...(t.namespace ? { namespace: t.namespace } : {}), ...(t.name ? { name: t.name } : {}), ...(t.group ? { apiGroup: t.group } : {}), apiVersion: t.version, ...(t.subresource ? { subresource: t.subresource } : {}) };
  const details = t.name ? { name: t.name, ...(t.group ? { group: t.group } : {}), kind: t.resource, ...(o.uid ? { uid: o.uid } : {}) } : undefined;
  const responseStatus: Obj = o.error
    ? { metadata: {}, status: 'Failure', message: o.error.message, reason: o.error.reason, ...(details ? { details } : {}), code: o.code }
    : t.verb === 'delete'
      ? { metadata: {}, status: 'Success', ...(details ? { details } : {}), code: o.code }
      : { metadata: {}, code: o.code };
  const event = {
    kind: 'Event',
    apiVersion: 'audit.k8s.io/v1',
    level: t.resource === 'selfsubjectaccessreviews' ? 'RequestResponse' : 'Metadata',
    auditID: auditID(c),
    stage: 'ResponseComplete',
    requestURI: requestURI(t) + (call.dryRun ? '?dryRun=All' : ''),
    verb: t.verb,
    user: userInfo(s.principal),
    ...(s.impersonated ? { impersonatedUser: { username: s.impersonated.user, groups: s.impersonated.groups }, authenticationMetadata: { impersonationConstraint: 'impersonate:user-info' } } : {}),
    sourceIPs: ['127.0.0.1'],
    userAgent: 'kubectl/v1.37.1 (linux/amd64) kubernetes/kube-lite',
    objectRef,
    responseStatus,
    requestReceivedTimestamp: micro(c.now),
    stageTimestamp: micro(c.now),
    annotations: { 'authorization.k8s.io/decision': o.authorized ? 'allow' : 'forbid', 'authorization.k8s.io/reason': '', ...call.annotations },
  };
  const log = (c.ext.audit ??= []) as string[];
  log.push(JSON.stringify(event));
  if (log.length > MAX_EVENTS) log.splice(0, log.length - MAX_EVENTS);
}

/**
 * Serves one API request of the learner: makes it the current request
 * (admission reads it), runs it, and writes its audit event. `run` calls
 * `authorized()` once the authorizer allowed it; a 403 before that is the
 * authorizer's refusal, one after it comes from admission.
 */
export function serveCall<T>(c: Cluster, session: Session, target: CallTarget | null, dryRun: boolean, run: (authorized: () => void) => T): T {
  const call: ApiCall = { session, annotations: {}, dryRun };
  const prev = calls.get(c);
  calls.set(c, call);
  let authorized = false;
  try {
    const result = run(() => (authorized = true));
    if (target) {
      const r = result as Obj | { result?: string; obj?: Obj } | undefined;
      const created = target.verb === 'create' || (r as { result?: string })?.result === 'created';
      record(c, { ...target, verb: created ? 'create' : target.verb }, call, { code: created ? 201 : 200, authorized: true, uid: (r as Obj)?.metadata?.uid });
    }
    return result;
  } catch (e) {
    const err = e as { code?: number; reason?: string; message?: string; raw?: boolean };
    if (target && typeof err.code === 'number' && err.code > 0) record(c, target, call, { code: err.code, authorized, error: { message: err.message ?? '', reason: err.reason ?? '' } });
    throw e;
  } finally {
    if (prev) calls.set(c, prev);
    else calls.delete(c);
  }
}

/** A request refused before it reached a resource (401 of a bad credential). */
export function recordUnauthorized(c: Cluster, session: Session | null): void {
  const log = (c.ext.audit ??= []) as string[];
  log.push(JSON.stringify({ kind: 'Event', apiVersion: 'audit.k8s.io/v1', level: 'Metadata', auditID: auditID(c), stage: 'ResponseStarted', requestURI: '/api', verb: 'get', user: session ? userInfo(session.principal) : {}, sourceIPs: ['127.0.0.1'], userAgent: 'kubectl/v1.37.1 (linux/amd64) kubernetes/kube-lite', responseStatus: { metadata: {}, status: 'Failure', message: 'Unauthorized', reason: 'Unauthorized', code: 401 }, requestReceivedTimestamp: micro(c.now), stageTimestamp: micro(c.now) }));
}

/** The simulator's audit log as kube-apiserver writes it: one JSON event per line. */
export function auditLog(c: Cluster): string {
  return ((c.ext.audit ?? []) as string[]).map((l) => l + '\n').join('');
}
