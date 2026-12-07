// Admission policies and webhooks (module 7): ValidatingAdmissionPolicy and
// MutatingAdmissionPolicy with their bindings, Validating- and
// MutatingWebhookConfiguration. Policies run their CEL (cel.ts) against the
// request; webhooks are matched like the real ones but never called, since
// nothing in the course runs a webhook server: a matching webhook fails the
// way kube-apiserver reports it (its Service is missing, or nothing answers
// behind it), and failurePolicy decides whether the request goes on.

import { ApiError, type Cluster } from './cluster';
import { selects } from './admission';
import { compile, CelError, CelSyntaxError, evaluate, Message, plain, type Node } from './cel';
import type { KindInfo } from './kinds';
import { clone, isObj, type Obj } from './util';

const ADMREG = 'admissionregistration.k8s.io';
export const POLICY_KINDS = ['ValidatingAdmissionPolicy', 'ValidatingAdmissionPolicyBinding', 'MutatingAdmissionPolicy', 'MutatingAdmissionPolicyBinding', 'ValidatingWebhookConfiguration', 'MutatingWebhookConfiguration'];

/**
 * An admission refusal as kubectl reads it: with reason Invalid kubectl
 * prints "The pods "x" is invalid: : <cause>", the status message stays the
 * server's. A factory, not a subclass: cluster.ts imports this module, so
 * ApiError is not defined yet while it loads.
 */
export function admissionError(code: number, reason: string, message: string, plural: string, objName: string, cause: string): ApiError {
  const e = new ApiError(code, reason, message, reason === 'Invalid');
  e.print = () => (reason === 'Invalid' ? `The ${plural} "${objName}" is invalid: : ${cause}` : `Error from server (${reason}): ${message}`);
  return e;
}

const REASON_CODES: Record<string, number> = { Unauthorized: 401, Forbidden: 403, Invalid: 422, RequestEntityTooLarge: 413 };

// ── the request admission sees ──

export interface AdmissionRequest {
  op: 'CREATE' | 'UPDATE' | 'DELETE' | 'CONNECT';
  info: KindInfo;
  obj: Obj;
  old: Obj | undefined;
  subresource: string;
  user: { username: string; uid?: string; groups: string[]; extra?: Obj };
  dryRun: boolean;
  namespace?: Obj;
}

/** The `request` variable of an admission CEL expression. */
function requestVar(r: AdmissionRequest): Obj {
  return {
    uid: '00000000-0000-0000-0000-000000000000',
    kind: { group: r.info.group, version: r.info.version, kind: r.info.kind },
    resource: { group: r.info.group, version: r.info.version, resource: r.info.plural },
    ...(r.subresource ? { subResource: r.subresource } : {}),
    requestKind: { group: r.info.group, version: r.info.version, kind: r.info.kind },
    requestResource: { group: r.info.group, version: r.info.version, resource: r.info.plural },
    name: r.obj.metadata?.name ?? '',
    ...(r.info.namespaced ? { namespace: r.obj.metadata?.namespace ?? '' } : {}),
    operation: r.op,
    userInfo: r.user,
    dryRun: r.dryRun,
  };
}

// ── matching ──

const match = (xs: string[] | undefined, v: string) => !xs || xs.includes('*') || xs.includes(v);

/** Does a rule (apiGroups, apiVersions, operations, resources, scope) cover the request? `deployments` does not cover `deployments/scale`. */
function ruleMatches(rule: Obj, r: AdmissionRequest): boolean {
  if (!match(rule.apiGroups, r.info.group) || !match(rule.apiVersions, r.info.version) || !match(rule.operations, r.op)) return false;
  const scope = rule.scope ?? '*';
  if (scope === 'Cluster' && r.info.namespaced) return false;
  if (scope === 'Namespaced' && !r.info.namespaced) return false;
  const want = r.subresource ? `${r.info.plural}/${r.subresource}` : r.info.plural;
  return (rule.resources ?? []).some((res: string) => {
    if (res === '*/*') return true;
    if (res === '*') return !r.subresource;
    if (res === want) return true;
    const [base, sub] = res.split('/');
    return !!r.subresource && sub === '*' && base === r.info.plural ? true : base === '*' && sub === r.subresource;
  });
}

/** namespaceSelector: the labels of the object's namespace; a Namespace is matched by its own labels; other cluster-scoped objects always match. */
function nsMatches(sel: Obj | undefined, r: AdmissionRequest): boolean {
  if (!sel || !Object.keys(sel).length) return true;
  if (r.info.kind === 'Namespace') return selects(sel, r.obj.metadata?.labels ?? {});
  if (!r.info.namespaced) return true;
  return selects(sel, r.namespace?.metadata?.labels ?? {});
}
const objMatches = (sel: Obj | undefined, r: AdmissionRequest) => !sel || !Object.keys(sel).length || selects(sel, r.obj.metadata?.labels ?? {}) || (!!r.old && selects(sel, r.old.metadata?.labels ?? {}));

function resourcesMatch(m: Obj | undefined, r: AdmissionRequest, rulesRequired: boolean): boolean {
  if (!m) return !rulesRequired;
  if (!nsMatches(m.namespaceSelector, r) || !objMatches(m.objectSelector, r)) return false;
  if ((m.excludeResourceRules ?? []).some((x: Obj) => ruleMatches(x, r))) return false;
  if (m.resourceRules?.length) return m.resourceRules.some((x: Obj) => ruleMatches(x, r));
  return !rulesRequired;
}

/** Policies and webhooks never apply to their own kinds, so a broken one can always be fixed. */
const exempt = (r: AdmissionRequest) => r.info.group === ADMREG;

// ── CEL scope ──

const compiled = new Map<string, Node>();
function cel(expr: string): Node {
  let n = compiled.get(expr);
  if (!n) {
    n = compile(expr);
    compiled.set(expr, n);
    if (compiled.size > 500) compiled.delete(compiled.keys().next().value!);
  }
  return n;
}

function scopeFor(r: AdmissionRequest, policy: Obj, objectOverride?: Obj): Obj {
  const scope: Obj = {
    object: r.op === 'DELETE' ? null : (objectOverride ?? r.obj),
    oldObject: r.old ?? null,
    request: requestVar(r),
    params: null,
    namespaceObject: r.namespace ?? null,
    authorizer: null,
  };
  // spec.variables, evaluated on first use: `variables.name`.
  const vars: Obj = {};
  const defs = new Map<string, string>(((policy.spec?.variables ?? []) as Obj[]).map((v) => [v.name, v.expression]));
  scope.variables = (name: string) => {
    if (name in vars) return vars[name];
    const expr = defs.get(name);
    if (expr === undefined) throw new CelError(`no such key: ${name}`);
    vars[name] = evaluate(cel(expr), scope);
    return vars[name];
  };
  return scope;
}

const celText = (e: unknown) => (e instanceof CelError ? e.message : e instanceof CelSyntaxError ? e.report() : String((e as Error)?.message ?? e));

// ── compile-time checks of a policy object ──

/** The errors kube-apiserver gives when a policy's expressions do not compile. */
export function policyErrors(o: Obj): string[] {
  const errs: string[] = [];
  const check = (path: string, expr: unknown) => {
    if (typeof expr !== 'string') return;
    try {
      compile(expr);
    } catch (e) {
      if (e instanceof CelSyntaxError) errs.push(`${path}: Invalid value: "${expr}": compilation failed: ${e.report()}`);
      else throw e;
    }
  };
  const spec = o.spec ?? {};
  ((spec.variables ?? []) as Obj[]).forEach((v, i) => check(`spec.variables[${i}].expression`, v.expression));
  ((spec.matchConditions ?? []) as Obj[]).forEach((v, i) => check(`spec.matchConditions[${i}].expression`, v.expression));
  if (o.kind === 'ValidatingAdmissionPolicy') {
    if (!(spec.validations ?? []).length && !(spec.auditAnnotations ?? []).length) errs.push('spec.validations: Required value: validations or auditAnnotations must contain at least one item');
    ((spec.validations ?? []) as Obj[]).forEach((v, i) => {
      if (!v.expression) errs.push(`spec.validations[${i}].expression: Required value: expression is not specified`);
      check(`spec.validations[${i}].expression`, v.expression);
      check(`spec.validations[${i}].messageExpression`, v.messageExpression);
      if (v.reason && !(v.reason in REASON_CODES)) errs.push(`spec.validations[${i}].reason: Unsupported value: "${v.reason}": supported values: "Forbidden", "Invalid", "RequestEntityTooLarge", "Unauthorized"`);
    });
  }
  if (o.kind === 'MutatingAdmissionPolicy') {
    if (!(spec.mutations ?? []).length) errs.push('spec.mutations: Required value: mutations must contain at least one item');
    ((spec.mutations ?? []) as Obj[]).forEach((m, i) => {
      if (m.patchType === 'ApplyConfiguration') check(`spec.mutations[${i}].applyConfiguration.expression`, m.applyConfiguration?.expression);
      else if (m.patchType === 'JSONPatch') check(`spec.mutations[${i}].jsonPatch.expression`, m.jsonPatch?.expression);
      else errs.push(`spec.mutations[${i}].patchType: Unsupported value: "${m.patchType ?? ''}": supported values: "ApplyConfiguration", "JSONPatch"`);
    });
  }
  if (o.kind.endsWith('Binding') && !spec.policyName) errs.push('spec.policyName: Required value');
  if (o.kind === 'ValidatingAdmissionPolicyBinding') {
    const acts: string[] = spec.validationActions ?? [];
    if (!acts.length) errs.push('spec.validationActions: Required value: at least one validation action is required');
    acts.forEach((a, i) => { if (!['Deny', 'Warn', 'Audit'].includes(a)) errs.push(`spec.validationActions[${i}]: Unsupported value: "${a}": supported values: "Audit", "Deny", "Warn"`); });
    if (acts.includes('Deny') && acts.includes('Warn')) errs.push('spec.validationActions: Invalid value: ["Deny","Warn"]: must not contain both Deny and Warn (repeating the same validation failure information in the API response and headers serves no purpose)');
  }
  if (o.kind.endsWith('WebhookConfiguration')) {
    ((o.webhooks ?? []) as Obj[]).forEach((w, i) => {
      if (!w.name || !String(w.name).includes('.')) errs.push(`webhooks[${i}].name: Invalid value: "${w.name ?? ''}": should be a domain with at least three segments separated by dots`);
      if (!w.clientConfig?.service && !w.clientConfig?.url) errs.push(`webhooks[${i}].clientConfig: Required value: exactly one of url or service is required`);
      if (!w.sideEffects) errs.push(`webhooks[${i}].sideEffects: Required value: must specify one of None, NoneOnDryRun`);
      if (!(w.admissionReviewVersions ?? []).length) errs.push(`webhooks[${i}].admissionReviewVersions: Required value: must specify one of v1, v1beta1`);
    });
  }
  return errs;
}

/** Server defaults of the six kinds, as `kubectl get -o yaml` shows them. */
export function defaultPolicy(o: Obj): void {
  const mc = (m: Obj | undefined) => {
    if (!m) return m;
    m.matchPolicy ??= 'Equivalent';
    m.namespaceSelector ??= {};
    m.objectSelector ??= {};
    for (const r of m.resourceRules ?? []) r.scope ??= '*';
    return m;
  };
  if (o.kind === 'ValidatingAdmissionPolicy' || o.kind === 'MutatingAdmissionPolicy') {
    o.spec ??= {};
    o.spec.failurePolicy ??= 'Fail';
    mc(o.spec.matchConstraints);
    if (o.kind === 'MutatingAdmissionPolicy') o.spec.reinvocationPolicy ??= 'Never';
    o.status ??= {};
  } else if (o.kind.endsWith('PolicyBinding')) {
    o.spec ??= {};
    mc(o.spec.matchResources);
  } else if (o.kind.endsWith('WebhookConfiguration')) {
    for (const w of o.webhooks ?? []) {
      w.failurePolicy ??= 'Fail';
      w.matchPolicy ??= 'Equivalent';
      w.namespaceSelector ??= {};
      w.objectSelector ??= {};
      w.timeoutSeconds ??= 10;
      if (o.kind === 'MutatingWebhookConfiguration') w.reinvocationPolicy ??= 'Never';
      if (w.clientConfig?.service) w.clientConfig.service.port ??= 443;
      for (const r of w.rules ?? []) r.scope ??= '*';
    }
  }
}

/** `kubectl get` tables of the admission kinds. */
export function accessTable(kind: string, ago: (ts: string | undefined) => string): { head: string[]; rows: (o: Obj) => string[] } {
  const paramKind = (o: Obj) => (o.spec?.paramKind ? `${o.spec.paramKind.apiVersion}/${o.spec.paramKind.kind}` : '<unset>');
  const paramRef = (o: Obj) => { const p = o.spec?.paramRef; return !p ? '<unset>' : p.name ? (p.namespace ? `${p.namespace}/${p.name}` : p.name) : '*'; };
  switch (kind) {
    case 'ValidatingAdmissionPolicy':
      return { head: ['NAME', 'VALIDATIONS', 'PARAMKIND', 'AGE'], rows: (o) => [o.metadata.name, String((o.spec?.validations ?? []).length), paramKind(o), ago(o.metadata.creationTimestamp)] };
    case 'MutatingAdmissionPolicy':
      return { head: ['NAME', 'MUTATIONS', 'PARAMKIND', 'AGE'], rows: (o) => [o.metadata.name, String((o.spec?.mutations ?? []).length), paramKind(o), ago(o.metadata.creationTimestamp)] };
    case 'ValidatingAdmissionPolicyBinding':
    case 'MutatingAdmissionPolicyBinding':
      return { head: ['NAME', 'POLICYNAME', 'PARAMREF', 'AGE'], rows: (o) => [o.metadata.name, o.spec?.policyName ?? '', paramRef(o), ago(o.metadata.creationTimestamp)] };
    default:
      return { head: ['NAME', 'WEBHOOKS', 'AGE'], rows: (o) => [o.metadata.name, String((o.webhooks ?? []).length), ago(o.metadata.creationTimestamp)] };
  }
}

// ── evaluation ──

interface Outcome { warnings: string[]; auditFailures: Obj[] }

function bindingsOf(c: Cluster, kind: string, policy: string): Obj[] {
  return c.list(kind).filter((b) => b.spec?.policyName === policy).sort((a, b) => a.metadata.name.localeCompare(b.metadata.name));
}

/** matchConditions of a policy: all true to apply; an error follows failurePolicy. */
function conditionsHold(policy: Obj, scope: Obj, fail: (msg: string) => void): boolean {
  for (const mc of (policy.spec?.matchConditions ?? []) as Obj[]) {
    try {
      if (evaluate(cel(mc.expression), scope) !== true) return false;
    } catch (e) {
      fail(`failed to evaluate matchCondition '${mc.name}': ${celText(e)}`);
      return false;
    }
  }
  return true;
}

const plural = (r: AdmissionRequest) => (r.info.group ? `${r.info.plural}.${r.info.group}` : r.info.plural);

/** Runs every ValidatingAdmissionPolicy that binds to the request: Deny throws, Warn and Audit are returned. */
export function validatingPolicies(c: Cluster, r: AdmissionRequest): Outcome {
  const out: Outcome = { warnings: [], auditFailures: [] };
  if (exempt(r)) return out;
  const policies = c.list('ValidatingAdmissionPolicy').sort((a, b) => a.metadata.name.localeCompare(b.metadata.name));
  for (const p of policies) {
    if (!resourcesMatch(p.spec?.matchConstraints, r, true)) continue;
    for (const b of bindingsOf(c, 'ValidatingAdmissionPolicyBinding', p.metadata.name)) {
      if (!resourcesMatch(b.spec?.matchResources, r, false)) continue;
      const actions: string[] = b.spec?.validationActions ?? [];
      const ignore = p.spec?.failurePolicy === 'Ignore';
      const scope = scopeFor(r, p);
      const failures: { msg: string; index: number; reason?: string }[] = [];
      if (!conditionsHold(p, scope, (msg) => { if (!ignore) failures.push({ msg, index: 0 }); })) { if (!failures.length) continue; }
      if (!failures.length) {
        ((p.spec?.validations ?? []) as Obj[]).forEach((v, index) => {
          let ok: unknown;
          try {
            ok = evaluate(cel(v.expression), scope);
            if (typeof ok !== 'boolean') throw new CelError(`expression '${v.expression}' resulted in a non-bool value`);
          } catch (e) {
            if (!ignore) failures.push({ msg: `expression '${v.expression}' resulted in error: ${celText(e)}`, index });
            return;
          }
          if (ok) return;
          let msg = v.message as string | undefined;
          if (v.messageExpression) {
            try {
              const m = evaluate(cel(v.messageExpression), scope);
              if (typeof m === 'string' && m.trim() && !m.includes('\n')) msg = m;
            } catch {
              // A failing messageExpression falls back to message.
            }
          }
          failures.push({ msg: msg ?? `failed expression: ${v.expression}`, index, reason: v.reason });
        });
      }
      for (const f of failures) {
        if (actions.includes('Audit')) out.auditFailures.push({ message: f.msg, policy: p.metadata.name, binding: b.metadata.name, expressionIndex: f.index, validationActions: actions });
        if (actions.includes('Warn')) out.warnings.push(`Validation failed for ValidatingAdmissionPolicy '${p.metadata.name}' with binding '${b.metadata.name}': ${f.msg}`);
      }
      const deny = actions.includes('Deny') ? failures[0] : undefined;
      if (deny) {
        const reason = deny.reason && deny.reason in REASON_CODES ? deny.reason : 'Invalid';
        const cause = `ValidatingAdmissionPolicy '${p.metadata.name}' with binding '${b.metadata.name}' denied request: ${deny.msg}`;
        throw Object.assign(admissionError(REASON_CODES[reason], reason, `${plural(r)} "${r.obj.metadata?.name ?? ''}" is forbidden: ${cause}`, r.info.plural, r.obj.metadata?.name ?? '', cause), { audit: out });
      }
    }
  }
  return out;
}

/** Merges an apply configuration into an object: maps key by key, lists of named items by name, other lists replaced. */
function applyMerge(target: unknown, patch: unknown): unknown {
  if (isObj(patch) && isObj(target)) {
    const out: Obj = { ...target };
    for (const [k, v] of Object.entries(patch)) out[k] = v === null ? undefined : applyMerge(target[k], v);
    for (const k of Object.keys(out)) if (out[k] === undefined) delete out[k];
    return out;
  }
  if (Array.isArray(patch) && Array.isArray(target) && patch.every((x) => isObj(x) && typeof x.name === 'string') && target.every((x) => isObj(x) && typeof x.name === 'string')) {
    const out = target.map((x) => ({ ...x }));
    for (const item of patch as Obj[]) {
      const i = out.findIndex((x) => x.name === item.name);
      if (i >= 0) out[i] = applyMerge(out[i], item) as Obj;
      else out.push(item);
    }
    return out;
  }
  return clone(patch);
}

/** RFC 6902 on a JSON value (the JSONPatch mutations). */
export function jsonPatch(doc: Obj, ops: Obj[]): Obj {
  const out = clone(doc);
  const parts = (p: string) => String(p).split('/').slice(1).map((s) => s.replace(/~1/g, '/').replace(/~0/g, '~'));
  const parent = (path: string[]): [Obj | unknown[], string] => {
    let cur: any = out;
    for (const k of path.slice(0, -1)) {
      if (cur === undefined || cur === null) throw new CelError(`JSON Patch: doc is missing path: "/${path.join('/')}"`);
      cur = Array.isArray(cur) ? cur[Number(k)] : cur[k];
    }
    if (cur === undefined || cur === null) throw new CelError(`JSON Patch: doc is missing path: "/${path.join('/')}"`);
    return [cur, path[path.length - 1]];
  };
  const getAt = (path: string[]) => { const [p, k] = parent(path); return Array.isArray(p) ? p[Number(k)] : (p as Obj)[k]; };
  const remove = (path: string[]) => { const [p, k] = parent(path); if (Array.isArray(p)) p.splice(Number(k), 1); else { if (!(k in (p as Obj))) throw new CelError(`JSON Patch: remove operation does not apply: doc is missing path: "/${path.join('/')}"`); delete (p as Obj)[k]; } };
  const add = (path: string[], v: unknown) => { const [p, k] = parent(path); if (Array.isArray(p)) { if (k === '-') p.push(v); else p.splice(Number(k), 0, v); } else (p as Obj)[k] = v; };
  for (const op of ops) {
    const path = parts(op.path);
    switch (op.op) {
      case 'add': add(path, clone(op.value)); break;
      case 'remove': remove(path); break;
      case 'replace': { const [p, k] = parent(path); if (Array.isArray(p)) p[Number(k)] = clone(op.value); else { if (!(k in (p as Obj))) throw new CelError(`JSON Patch: replace operation does not apply: doc is missing key: /${path.join('/')}`); (p as Obj)[k] = clone(op.value); } break; }
      case 'move': { const v = getAt(parts(op.from)); remove(parts(op.from)); add(path, v); break; }
      case 'copy': add(path, clone(getAt(parts(op.from)))); break;
      case 'test': if (JSON.stringify(getAt(path)) !== JSON.stringify(op.value)) throw new CelError(`JSON Patch: test operation failed for path "/${path.join('/')}"`); break;
      default: throw new CelError(`JSON Patch: unexpected operation "${op.op}"`);
    }
  }
  return out;
}

/** Runs every MutatingAdmissionPolicy that binds to the request; returns the mutated object. */
export function mutatingPolicies(c: Cluster, r: AdmissionRequest): Obj {
  if (exempt(r)) return r.obj;
  let obj = r.obj;
  for (const p of c.list('MutatingAdmissionPolicy').sort((a, b) => a.metadata.name.localeCompare(b.metadata.name))) {
    if (!resourcesMatch(p.spec?.matchConstraints, r, true)) continue;
    for (const b of bindingsOf(c, 'MutatingAdmissionPolicyBinding', p.metadata.name)) {
      if (!resourcesMatch(b.spec?.matchResources, { ...r, obj }, false)) continue;
      const ignore = p.spec?.failurePolicy === 'Ignore';
      const deny = (msg: string) => {
        const cause = `MutatingAdmissionPolicy '${p.metadata.name}' with binding '${b.metadata.name}' denied request: ${msg}`;
        throw admissionError(422, 'Invalid', `${plural(r)} "${r.obj.metadata?.name ?? ''}" is forbidden: ${cause}`, r.info.plural, r.obj.metadata?.name ?? '', cause);
      };
      const scope = scopeFor(r, p, obj);
      if (!conditionsHold(p, scope, (msg) => { if (!ignore) deny(msg); })) continue;
      for (const m of (p.spec?.mutations ?? []) as Obj[]) {
        const expr: string = m.patchType === 'JSONPatch' ? m.jsonPatch?.expression : m.applyConfiguration?.expression;
        try {
          const v = evaluate(cel(expr), { ...scope, object: obj });
          if (m.patchType === 'JSONPatch') {
            if (!Array.isArray(v)) throw new CelError(`expression '${expr}' must return an array of JSONPatch values`);
            obj = jsonPatch(obj, v.map((x) => plain(x) as Obj));
          } else {
            if (!(v instanceof Message) || v.type !== 'Object') throw new CelError(`expression '${expr}' must return an Object value`);
            obj = applyMerge(obj, plain(v)) as Obj;
          }
        } catch (e) {
          if (!ignore) deny(`expression '${expr}' resulted in error: ${celText(e)}`);
        }
      }
    }
  }
  return obj;
}

/**
 * Webhooks of the request (validating or mutating). Each matching webhook is
 * "called": nothing answers, and with failurePolicy Fail the request fails
 * with the API server's text.
 */
export function webhooks(c: Cluster, r: AdmissionRequest, kind: 'ValidatingWebhookConfiguration' | 'MutatingWebhookConfiguration'): void {
  if (exempt(r)) return;
  for (const cfg of c.list(kind)) {
    for (const w of (cfg.webhooks ?? []) as Obj[]) {
      if (!(w.rules ?? []).some((x: Obj) => ruleMatches(x, r)) || !nsMatches(w.namespaceSelector, r) || !objMatches(w.objectSelector, r)) continue;
      let skip = false;
      for (const mc of (w.matchConditions ?? []) as Obj[]) {
        try { if (evaluate(cel(mc.expression), scopeFor(r, {})) !== true) skip = true; } catch { skip = w.failurePolicy === 'Ignore'; }
      }
      if (skip || w.failurePolicy === 'Ignore') continue;
      const timeout = w.timeoutSeconds ?? 10;
      let url: string, why: string;
      const svc = w.clientConfig?.service;
      if (svc) {
        const port = svc.port ?? 443;
        url = `https://${svc.name}.${svc.namespace}.svc:${port}${svc.path ?? ''}?timeout=${timeout}s`;
        const s = c.get('Service', svc.namespace, svc.name);
        why = !s ? `service "${svc.name}" not found` : `dial tcp ${s.spec?.clusterIP}:${port}: address ${s.spec?.clusterIP}:${port}: connect: Connection refused`;
      } else {
        const u = String(w.clientConfig?.url ?? '');
        url = `${u}${u.includes('?') ? '&' : '?'}timeout=${timeout}s`;
        why = `dial tcp: lookup ${u.replace(/^https?:\/\//, '').split(/[/:]/)[0]}: no such host`;
      }
      throw new ApiError(500, 'InternalError', `Internal error occurred: failed calling webhook "${w.name}": failed to call webhook: Post "${url}": ${why}`);
    }
  }
}
