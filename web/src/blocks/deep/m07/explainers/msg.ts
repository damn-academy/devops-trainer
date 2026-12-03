// The real texts of kube-apiserver 1.37 (kube.wasm 1.37.2) that the living
// models of module 7 show. Recorded in tests/fixtures/kube-wasm-m07/*.json and
// ~/projects/damn-academy/deep/module-07/real/p*.out. Where a model needs the
// same message for another object name, the helper substitutes only the name
// (or the namespace, the binding name, the level) in the recorded format; the
// format itself comes from the recording or from the source named beside it.

export const UNAUTHORIZED = 'error: You must be logged in to the server (Unauthorized)';

/** 01-authn: alice with a client certificate, no rights yet. */
/** What the API server answers a request without credentials (kube-apiserver 1.37, anonymous access on): a Status object. */
export const FORBIDDEN_ANON = '{"kind":"Status","apiVersion":"v1","status":"Failure","message":"pods is forbidden: User \\"system:anonymous\\" cannot list resource \\"pods\\" in API group \\"\\" in the namespace \\"default\\"","reason":"Forbidden","details":{"kind":"pods"},"code":403}';
export const FORBIDDEN_ALICE = 'Error from server (Forbidden): pods is forbidden: User "alice" cannot list resource "pods" in API group "" in the namespace "default"';
/** 02-service-accounts: the ServiceAccount shop:ci, no rights yet. */
export const FORBIDDEN_CI = 'Error from server (Forbidden): pods is forbidden: User "system:serviceaccount:shop:ci" cannot list resource "pods" in API group "" in the namespace "shop"';

export const WHOAMI_ALICE = `ATTRIBUTE                                           VALUE
Username                                            alice
Groups                                              [devs system:authenticated]
Extra: authentication.kubernetes.io/credential-id   [X509SHA256=d167a6377f41f15dcf6f3545a1f43098fc2eaa31aef1f81b9a9e8acc93595adb]`;

export const WHOAMI_CI = `ATTRIBUTE                                           VALUE
Username                                            system:serviceaccount:shop:ci
UID                                                 4a5906c8-7fa0-438a-ae06-a400563940d8
Groups                                              [system:serviceaccounts system:serviceaccounts:shop system:authenticated]
Extra: authentication.kubernetes.io/credential-id   [JTI=6c63a11c-9921-4c09-88bc-761b018e32cf]`;

export const WHOAMI_ADMIN = `ATTRIBUTE   VALUE
Username    admin
UID         admin
Groups      [system:masters system:authenticated]`;

export const CSR_ISSUED = `NAME    AGE   SIGNERNAME                            REQUESTOR   REQUESTEDDURATION   CONDITION
alice   2s    kubernetes.io/kube-apiserver-client   admin       24h                 Approved,Issued`;

export const SA_UID = '4a5906c8-7fa0-438a-ae06-a400563940d8';

// ── RBAC (03-rbac, 07-audit, p2.out) ───────────────────────────────────────

export const ESCALATION = `Error from server (Forbidden): roles.rbac.authorization.k8s.io "deleter" is forbidden: user "alice" (groups=["system:authenticated"]) is attempting to grant RBAC permissions not currently held:
{APIGroups:[""], Resources:["pods"], Verbs:["delete"]}`;

/**
 * The reason an RBAC allow carries in the audit log and in SubjectAccessReview.
 * Recorded: `RoleBinding "alice-reads/shop" of Role "pod-reader" to User "alice"` and
 * `RoleBinding "bob-edit/shop" of ClusterRole "edit" to User "bob"`. The format of the
 * others is the one of plugin/pkg/auth/authorizer/rbac/rbac.go and
 * pkg/registry/rbac/validation/rule.go (describeSubject).
 */
export function rbacReason(binding: { kind: 'RoleBinding' | 'ClusterRoleBinding'; name: string; ns?: string; roleKind: 'Role' | 'ClusterRole'; role: string }, subject: string): string {
  const b = binding.kind === 'RoleBinding' ? `RoleBinding "${binding.name}/${binding.ns}"` : `ClusterRoleBinding "${binding.name}"`;
  return `RBAC: allowed by ${b} of ${binding.roleKind} "${binding.role}" to ${subject}`;
}

// ── Admission policies (04-vap, 05-map-webhook, p2.out, p3.out) ────────────

export const VAP_TYPO = `The ValidatingAdmissionPolicy "broken" is invalid: spec.validations[0].expression: Invalid value: "object.spec.containers.all(c, c.image.startsWith('registry.lab/')": compilation failed: ERROR: <input>:1:66: Syntax error: missing ')' at '<EOF>'
 | object.spec.containers.all(c, c.image.startsWith('registry.lab/')
 | .................................................................^`;

export const WEBHOOK_GONE = 'error: failed to create deployment: Internal error occurred: failed calling webhook "guard.policy.example.com": failed to call webhook: Post "https://guard.policy.svc:443/validate?timeout=5s": service "guard" not found';

/** Recorded for `kubectl create deployment` (big, nolabel) and `kubectl run` (hub, order); other names substituted. */
export function vapDenied(kind: 'deployment' | 'pod', name: string, policy: string, binding: string, message: string): string {
  return kind === 'deployment'
    ? `error: failed to create deployment: deployments.apps "${name}" is forbidden: ValidatingAdmissionPolicy '${policy}' with binding '${binding}' denied request: ${message}`
    : `Error from server (Forbidden): pods "${name}" is forbidden: ValidatingAdmissionPolicy '${policy}' with binding '${binding}' denied request: ${message}`;
}
/** Recorded for replicas-limit with Warn. */
export function vapWarning(policy: string, binding: string, message: string): string {
  return `Warning: Validation failed for ValidatingAdmissionPolicy '${policy}' with binding '${binding}': ${message}`;
}
/** Recorded annotation value for Warn+Audit; the list of actions follows the binding. */
export function vapAuditAnnotation(policy: string, binding: string, message: string, actions: string[]): string {
  return `[{"message":"${message}","policy":"${policy}","binding":"${binding}","expressionIndex":0,"validationActions":[${actions.map((a) => `"${a}"`).join(',')}]}]`;
}
export const created = (kind: 'deployment' | 'pod', name: string) => (kind === 'deployment' ? `deployment.apps/${name} created` : `pod/${name} created`);
export const NO_SUCH_KEY = "expression 'object.metadata.labels.team != ''' resulted in error: no such key: team";

// ── Pod Security Admission (06-psa, p2.out) ────────────────────────────────

/** The four restricted reasons, recorded for containers "web", "another", "before", "old". */
export function restrictedDetails(c: string): string {
  return `allowPrivilegeEscalation != false (container "${c}" must set securityContext.allowPrivilegeEscalation=false), unrestricted capabilities (container "${c}" must set securityContext.capabilities.drop=["ALL"]), runAsNonRoot != true (pod or container "${c}" must set securityContext.runAsNonRoot=true), seccompProfile (pod or container "${c}" must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost")`;
}
export const psaRefused = (pod: string, level: string, details: string) => `Error from server (Forbidden): pods "${pod}" is forbidden: violates PodSecurity "${level}:latest": ${details}`;
export const psaWarning = (level: string, details: string) => `Warning: would violate PodSecurity "${level}:latest": ${details}`;

export const PSA_LABEL_RESTRICTED = `$ kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=restricted
namespace/legacy labeled (server dry run)
Warning: existing pods in namespace "legacy" violate the new PodSecurity enforce level "restricted:latest"
Warning: old: allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, seccompProfile
Warning: root: host namespaces, allowPrivilegeEscalation != false, unrestricted capabilities, runAsNonRoot != true, seccompProfile`;

export const PSA_LABEL_BASELINE = `$ kubectl label --dry-run=server --overwrite namespace legacy pod-security.kubernetes.io/enforce=baseline
namespace/legacy labeled (server dry run)
Warning: existing pods in namespace "legacy" violate the new PodSecurity enforce level "baseline:latest"
Warning: root: host namespaces`;

export const psaFailedCreate = (level: string) => `$ kubectl -n legacy get events --field-selector=reason=FailedCreate
LAST SEEN   TYPE      REASON         OBJECT                      MESSAGE
4s          Warning   FailedCreate   replicaset/api-7f98bcb695   Error creating: pods "api-7f98bcb695-ctdrf" is forbidden: violates PodSecurity "${level}:latest": ${restrictedDetails('web')}`;

// ── Audit (07-audit, p2.out) ───────────────────────────────────────────────

export const AUDIT_REASON_BOB = 'RBAC: allowed by RoleBinding "bob-edit/shop" of ClusterRole "edit" to User "bob"';
export const FORBIDDEN_ALICE_DELETE = 'Error from server (Forbidden): pods "x" is forbidden: User "alice" cannot delete resource "pods" in API group "" in the namespace "shop"';
export const VAP_FAILURE_ANNOTATION = '[{"message":"no more than 5 replicas","policy":"replicas-limit","binding":"replicas-limit-shop","expressionIndex":0,"validationActions":["Warn","Audit"]}]';
