// The trainer's view of an API server audit log (`cluster audit`): the same
// JSON events kube-apiserver writes, one per line, filtered to what a learner
// investigates — changes (create, update, patch, delete) and refusals (401,
// 403) — without the requests of the cluster's own controllers and of access
// reviews (`kubectl auth can-i`). The simulator writes its log in the same
// shape (kube-lite), the real cluster in the tab reads kube-apiserver's file.
// No imports: Node loads this file directly when recording fixtures.

export interface AuditEvent {
  verb?: string;
  userAgent?: string;
  objectRef?: { resource?: string; apiGroup?: string };
  responseStatus?: { code?: number };
  [k: string]: unknown;
}

const WRITES = new Set(['create', 'update', 'patch', 'delete', 'deletecollection']);
const REVIEWS = new Set(['selfsubjectaccessreviews', 'selfsubjectrulesreviews', 'selfsubjectreviews', 'subjectaccessreviews', 'tokenreviews']);

/**
 * Requests of the cluster's own machinery: a component's user agent carries
 * its name after the commit (`… kubernetes/<commit>/replicaset-controller`),
 * kubelets and control-plane programs name themselves first, and their
 * users are system:node:* and system:kube-*.
 */
function machinery(e: AuditEvent): boolean {
  const ua = e.userAgent ?? '';
  const user = (e.user as { username?: string } | undefined)?.username ?? '';
  return /kubernetes\/\S+\/\S+$/.test(ua) || /^(kubelet|kube-scheduler|kube-controller-manager)\//.test(ua) || /^system:(node:|kube-)/.test(user);
}

/** Is this event shown by `cluster audit`? */
export function shownInAudit(e: AuditEvent): boolean {
  if (machinery(e)) return false;
  if (REVIEWS.has(e.objectRef?.resource ?? '')) return false;
  const code = e.responseStatus?.code ?? 0;
  return WRITES.has(e.verb ?? '') || code === 401 || code === 403;
}

/** The lines of a JSON-lines audit log that `cluster audit` prints, the last `max` of them. */
export function auditView(log: string, max = 50): string[] {
  const out: string[] = [];
  for (const line of log.split('\n')) {
    if (!line.trim()) continue;
    let e: AuditEvent;
    try { e = JSON.parse(line); } catch { continue; }
    if (shownInAudit(e)) out.push(line);
  }
  return out.slice(-max);
}
