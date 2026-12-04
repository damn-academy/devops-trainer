// The admission chain of module 7, in kube-apiserver's order. Mutating:
// the built-in defaults (admission.ts, run before this), the server fields
// of a CertificateSigningRequest, MutatingAdmissionPolicy, mutating
// webhooks. Then schema validation (admission.ts). Validating: the admission
// kinds' own checks (CEL that does not compile), Pod Security Admission,
// ValidatingAdmissionPolicy, validating webhooks. The cluster calls the two
// hooks from create, replace, apply and patch; warnings and audit
// annotations go to the learner's request (audit.ts), never to the
// requests of the cluster's own controllers.

import { ApiError, type Cluster } from './cluster';
import { actingUser, currentCall } from './audit';
import { admitCsr, runSigner } from './authn';
import type { KindInfo } from './kinds';
import { admitPodSecurity } from './psa';
import { defaultPolicy, mutatingPolicies, POLICY_KINDS, policyErrors, validatingPolicies, webhooks, type AdmissionRequest } from './policy';
import { clone, type Obj } from './util';

const CONTROLLER = { username: 'system:serviceaccount:kube-system:replicaset-controller', groups: ['system:serviceaccounts', 'system:serviceaccounts:kube-system', 'system:authenticated'] };

function request(c: Cluster, obj: Obj, info: KindInfo, prev: Obj | undefined, inLoop: boolean, subresource: string | undefined, dryRun: boolean): AdmissionRequest {
  const call = inLoop ? undefined : currentCall(c);
  const who = call ? actingUser(call.session) : undefined;
  return {
    op: prev ? 'UPDATE' : 'CREATE',
    info,
    obj,
    old: prev,
    subresource: subresource ?? '',
    user: who ? { username: who.user, ...(who.uid ? { uid: who.uid } : {}), groups: who.groups, ...(who.extra ? { extra: who.extra } : {}) } : CONTROLLER,
    dryRun,
    namespace: info.namespaced ? c.get('Namespace', undefined, obj.metadata?.namespace ?? '') : undefined,
  };
}

/** Mutating admission after the built-in defaults; returns the object to validate and store. */
export function admitMutating(c: Cluster, obj: Obj, info: KindInfo, prev: Obj | undefined, inLoop: boolean, subresource?: string): Obj {
  if (POLICY_KINDS.includes(info.kind) && info.group === 'admissionregistration.k8s.io') {
    defaultPolicy(obj);
    return obj;
  }
  if (info.kind === 'CertificateSigningRequest' && !prev) {
    const call = inLoop ? undefined : currentCall(c);
    admitCsr(obj, call ? actingUser(call.session) : undefined);
  }
  const r = request(c, obj, info, prev, inLoop, subresource, false);
  const mutated = mutatingPolicies(c, r);
  webhooks(c, { ...r, obj: mutated }, 'MutatingWebhookConfiguration');
  return mutated;
}

/** Validating admission after schema validation: throws the refusal, records warnings and audit annotations. */
export function admitValidating(c: Cluster, obj: Obj, info: KindInfo, prev: Obj | undefined, inLoop: boolean, opts: { dryRun?: boolean; subresource?: string; status?: boolean } = {}): void {
  if (POLICY_KINDS.includes(info.kind) && info.group === 'admissionregistration.k8s.io') {
    const errs = policyErrors(obj);
    if (errs.length) throw new ApiError(422, 'Invalid', `The ${info.kind} "${obj.metadata?.name ?? ''}" is invalid: ${errs.length === 1 ? errs[0] : `[${errs.join(', ')}]`}`, true);
    return;
  }
  const call = inLoop ? undefined : currentCall(c);
  const subresource = opts.subresource ?? (opts.status ? 'status' : undefined);
  const r = request(c, obj, info, prev, inLoop, subresource, !!opts.dryRun);
  const warnings: string[] = [];
  const annotations: Record<string, string> = {};
  const flush = (audit?: { warnings: string[]; auditFailures: Obj[] }) => {
    if (!call) return;
    if (audit) {
      warnings.push(...audit.warnings);
      if (audit.auditFailures.length) {
        const key = 'validation.policy.admission.k8s.io/validation_failure';
        const prior = call.annotations[key] ? (JSON.parse(call.annotations[key]) as Obj[]) : [];
        annotations[key] = JSON.stringify([...prior, ...audit.auditFailures]);
      }
    }
    call.session.warnings.push(...warnings);
    Object.assign(call.annotations, annotations);
  };
  if (!subresource) {
    const pods = info.kind === 'Namespace' && prev ? c.list('Pod', obj.metadata.name) : [];
    const psa = admitPodSecurity(obj, prev, r.namespace, pods, !!opts.dryRun);
    warnings.push(...psa.warnings);
    Object.assign(annotations, psa.annotations);
  }
  try {
    const out = validatingPolicies(c, r);
    webhooks(c, r, 'ValidatingWebhookConfiguration');
    flush(out);
  } catch (e) {
    flush((e as { audit?: { warnings: string[]; auditFailures: Obj[] } }).audit);
    throw e;
  }
}

/**
 * kube-apiserver admits a create before storage finds the name taken, so a
 * policy or Pod Security refuses a pod that already exists with its own
 * message, not "already exists". Runs only when something could refuse.
 */
export function admitExisting(c: Cluster, obj: Obj, info: KindInfo, inLoop: boolean, defaults: (o: Obj) => Obj): void {
  if (inLoop || (POLICY_KINDS.includes(info.kind) && info.group === 'admissionregistration.k8s.io')) return;
  const ns = info.namespaced ? c.get('Namespace', undefined, obj.metadata?.namespace ?? '') : undefined;
  const psa = info.kind === 'Pod' && Object.keys(ns?.metadata?.labels ?? {}).some((k) => k.startsWith('pod-security.kubernetes.io/enforce'));
  if (!psa && !POLICY_KINDS.some((k) => c.list(k).length)) return;
  const defaulted = admitMutating(c, defaults(clone(obj)), info, undefined, inLoop);
  admitValidating(c, defaulted, info, undefined, inLoop, { dryRun: true });
}

/**
 * kubectl apply reports "configured" when its patch is not empty, even if
 * the stored object comes out the same. The lists of the admission kinds
 * (rules, validations, webhooks) are replaced whole, so a manifest without
 * the server's defaults (scope: '*') always makes a patch.
 */
export function applyChanges(info: KindInfo, desired: Obj, live: Obj): boolean {
  if (info.group !== 'admissionregistration.k8s.io') return false;
  // Every field the manifest sets is compared with the live one; a list is compared whole.
  const differs = (want: unknown, have: unknown): boolean => {
    if (want && typeof want === 'object' && !Array.isArray(want)) return !have || typeof have !== 'object' || Object.entries(want as Obj).some(([k, v]) => differs(v, (have as Obj)[k]));
    return JSON.stringify(want) !== JSON.stringify(have);
  };
  const { status: _status, ...spec } = desired;
  void _status;
  return differs({ ...spec, metadata: { ...spec.metadata, annotations: undefined } }, { ...live, metadata: { ...live.metadata, annotations: undefined } });
}

/** Controllers of the access modules that run with the controller manager: the CSR signer. */
export function runAccessControllers(c: Cluster): void {
  runSigner(c);
}

/**
 * A pod a controller creates: on refusal (Pod Security, a policy, a
 * webhook) the owner gets the FailedCreate event the controller writes and
 * no pod is made, instead of the error stopping the control loop.
 */
export function controllerCreate(c: Cluster, owner: Obj, pod: Obj, controller: string): Obj | undefined {
  try {
    return c.create(pod, {});
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    c.event(owner, 'Warning', 'FailedCreate', `Error creating: ${e.message}`, controller);
    return undefined;
  }
}
