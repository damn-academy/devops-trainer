// Pod Security Admission (module 7): the namespace labels
// pod-security.kubernetes.io/{enforce,warn,audit}[-version] and the checks of
// the Pod Security Standards (privileged, baseline, restricted) as
// kube-apiserver 1.37 runs them, with its texts and its order: the baseline
// checks the level keeps, then the restricted ones, each sorted by check id
// (a restricted check replaces its baseline twin: capabilities, seccomp,
// volume types). Enforce refuses a pod; warn and controllers (pod templates)
// get "would violate" warnings; audit adds an audit annotation; relabelling a
// namespace warns about the pods already in it.

import { ApiError } from './cluster';
import type { Obj } from './util';

export type Level = 'privileged' | 'baseline' | 'restricted';
const LEVELS: Level[] = ['privileged', 'baseline', 'restricted'];
const PREFIX = 'pod-security.kubernetes.io/';

interface Policy { level: Level; version: string }
const show = (p: Policy) => `${p.level}:${p.version}`;

/** The modes of a namespace from its labels (privileged:latest when unset). */
export function nsPolicies(ns: Obj | undefined): { enforce: Policy; warn: Policy; audit: Policy; set: { enforce: boolean; warn: boolean; audit: boolean } } {
  const l: Obj = ns?.metadata?.labels ?? {};
  const get = (mode: string): Policy => ({ level: (LEVELS.includes(l[PREFIX + mode]) ? l[PREFIX + mode] : 'privileged') as Level, version: l[`${PREFIX}${mode}-version`] ?? 'latest' });
  return { enforce: get('enforce'), warn: get('warn'), audit: get('audit'), set: { enforce: PREFIX + 'enforce' in l, warn: PREFIX + 'warn' in l, audit: PREFIX + 'audit' in l } };
}

/** Wrong label values are refused the way the API server refuses them. */
export function validateNsLabels(ns: Obj): void {
  const l: Obj = ns.metadata?.labels ?? {};
  const errs: string[] = [];
  for (const mode of ['enforce', 'warn', 'audit']) {
    const v = l[PREFIX + mode];
    if (v !== undefined && !LEVELS.includes(v)) errs.push(`metadata.labels[${PREFIX}${mode}]: Invalid value: "${v}": must be one of privileged, baseline, restricted`);
    const ver = l[`${PREFIX}${mode}-version`];
    if (ver !== undefined && ver !== 'latest' && !/^v1\.\d+$/.test(ver)) errs.push(`metadata.labels[${PREFIX}${mode}-version]: Invalid value: "${ver}": must be "latest" or of the form "v1.x"`);
  }
  if (errs.length) throw new ApiError(422, 'Invalid', `namespaces "${ns.metadata.name}" is invalid: ${errs.length === 1 ? errs[0] : `[${errs.join(', ')}]`}`);
}

// ── checks ──

interface Violation { reason: string; detail: string }
type Ctr = Obj & { name: string };

const q = (xs: string[]) => xs.map((x) => `"${x}"`).join(', ');
const many = (xs: string[], one: string, more: string) => (xs.length === 1 ? `${one} ${q(xs)}` : `${more} ${q(xs)}`);
const containersOf = (spec: Obj): Ctr[] => [...(spec.initContainers ?? []), ...(spec.containers ?? []), ...(spec.ephemeralContainers ?? [])];
const sc = (x: Obj) => (x.securityContext ?? {}) as Obj;

const BASELINE_CAPS = new Set(['AUDIT_WRITE', 'CHOWN', 'DAC_OVERRIDE', 'FOWNER', 'FSETID', 'KILL', 'MKNOD', 'NET_BIND_SERVICE', 'SETFCAP', 'SETGID', 'SETPCAP', 'SETUID', 'SYS_CHROOT']);
const SAFE_SYSCTLS = new Set(['kernel.shm_rmid_forced', 'net.ipv4.ip_local_port_range', 'net.ipv4.ip_unprivileged_port_start', 'net.ipv4.tcp_syncookies', 'net.ipv4.ping_group_range', 'net.ipv4.ip_local_reserved_ports', 'net.ipv4.tcp_keepalive_time', 'net.ipv4.tcp_fin_timeout', 'net.ipv4.tcp_keepalive_intvl', 'net.ipv4.tcp_keepalive_probes']);
const RESTRICTED_VOLUMES = new Set(['configMap', 'csi', 'downwardAPI', 'emptyDir', 'ephemeral', 'persistentVolumeClaim', 'projected', 'secret', 'image']);

function addedCaps(cs: Ctr[], allowed: (c: string) => boolean): Violation['detail'] | null {
  const bad = cs.map((c) => ({ c, caps: ((sc(c).capabilities?.add ?? []) as string[]).filter((x) => !allowed(x)) })).filter((x) => x.caps.length);
  if (!bad.length) return null;
  const caps = [...new Set(bad.flatMap((x) => x.caps))];
  return `${many(bad.map((x) => x.c.name), 'container', 'containers')} must not include ${q(caps)} in securityContext.capabilities.add`;
}

type Check = { id: string; level: Level; overrides?: string; run: (spec: Obj, meta: Obj) => Violation | null };

const CHECKS: Check[] = [
  {
    id: 'appArmorProfile', level: 'baseline', run: (spec, meta) => {
      const bad = Object.entries((meta.annotations ?? {}) as Obj).filter(([k, v]) => k.startsWith('container.apparmor.security.beta.kubernetes.io/') && v !== 'runtime/default' && !String(v).startsWith('localhost/'));
      const typed = [spec, ...containersOf(spec)].filter((x) => sc(x).appArmorProfile?.type === 'Unconfined');
      if (!bad.length && !typed.length) return null;
      return { reason: 'forbidden AppArmor profile', detail: [...bad.map(([k, v]) => `${k}="${v}"`), ...(typed.length ? ['securityContext.appArmorProfile.type="Unconfined"'] : [])].join(', ') };
    },
  },
  { id: 'capabilities_baseline', level: 'baseline', run: (spec) => { const d = addedCaps(containersOf(spec), (c) => BASELINE_CAPS.has(c)); return d ? { reason: 'non-default capabilities', detail: d } : null; } },
  {
    id: 'hostNamespaces', level: 'baseline', run: (spec) => {
      const set = ['hostNetwork', 'hostPID', 'hostIPC'].filter((k) => spec[k] === true).map((k) => `${k}=true`);
      return set.length ? { reason: 'host namespaces', detail: set.join(', ') } : null;
    },
  },
  {
    id: 'hostPathVolumes', level: 'baseline', run: (spec) => {
      const vs = ((spec.volumes ?? []) as Obj[]).filter((v) => v.hostPath).map((v) => v.name);
      return vs.length ? { reason: 'hostPath volumes', detail: many(vs, 'volume', 'volumes') } : null;
    },
  },
  {
    id: 'hostPorts', level: 'baseline', run: (spec) => {
      const bad = containersOf(spec).map((c) => ({ c, ports: ((c.ports ?? []) as Obj[]).filter((p) => p.hostPort).map((p) => String(p.hostPort)) })).filter((x) => x.ports.length);
      if (!bad.length) return null;
      const ports = [...new Set(bad.flatMap((x) => x.ports))];
      return { reason: 'hostPort', detail: `${many(bad.map((x) => x.c.name), 'container', 'containers')} ${bad.length === 1 ? 'uses' : 'use'} ${ports.length === 1 ? 'hostPort' : 'hostPorts'} ${ports.join(', ')}` };
    },
  },
  {
    id: 'privileged', level: 'baseline', run: (spec) => {
      const bad = containersOf(spec).filter((c) => sc(c).privileged === true).map((c) => c.name);
      return bad.length ? { reason: 'privileged', detail: `${many(bad, 'container', 'containers')} must not set securityContext.privileged=true` } : null;
    },
  },
  {
    id: 'procMount', level: 'baseline', run: (spec) => {
      const bad = containersOf(spec).filter((c) => sc(c).procMount && sc(c).procMount !== 'Default').map((c) => c.name);
      return bad.length ? { reason: 'procMount', detail: `${many(bad, 'container', 'containers')} must not set securityContext.procMount to "Unmasked"` } : null;
    },
  },
  {
    id: 'seLinuxOptions', level: 'baseline', run: (spec) => {
      const okType = (t?: string) => !t || ['container_t', 'container_init_t', 'container_kvm_t', 'container_engine_t'].includes(t);
      const bad = [spec, ...containersOf(spec)].some((x) => { const o = sc(x).seLinuxOptions; return o && (!okType(o.type) || o.user || o.role); });
      return bad ? { reason: 'seLinuxOptions', detail: 'forbidden securityContext.seLinuxOptions' } : null;
    },
  },
  {
    id: 'seccompProfile_baseline', level: 'baseline', run: (spec) => {
      const parts: string[] = [];
      if (sc(spec).seccompProfile?.type === 'Unconfined') parts.push('pod must not set securityContext.seccompProfile.type to "Unconfined"');
      const bad = containersOf(spec).filter((c) => sc(c).seccompProfile?.type === 'Unconfined').map((c) => c.name);
      if (bad.length) parts.push(`${many(bad, 'container', 'containers')} must not set securityContext.seccompProfile.type to "Unconfined"`);
      return parts.length ? { reason: 'seccompProfile', detail: parts.join('; ') } : null;
    },
  },
  {
    id: 'sysctls', level: 'baseline', run: (spec) => {
      const bad = ((sc(spec).sysctls ?? []) as Obj[]).map((s) => s.name).filter((n) => !SAFE_SYSCTLS.has(n));
      return bad.length ? { reason: 'forbidden sysctls', detail: bad.join(', ') } : null;
    },
  },
  {
    id: 'windowsHostProcess', level: 'baseline', run: (spec) => {
      const bad = [spec, ...containersOf(spec)].some((x) => sc(x).windowsOptions?.hostProcess === true);
      return bad ? { reason: 'hostProcess', detail: 'pod or containers must not set securityContext.windowsOptions.hostProcess=true' } : null;
    },
  },
  {
    id: 'allowPrivilegeEscalation', level: 'restricted', run: (spec) => {
      const bad = containersOf(spec).filter((c) => sc(c).allowPrivilegeEscalation !== false).map((c) => c.name);
      return bad.length ? { reason: 'allowPrivilegeEscalation != false', detail: `${many(bad, 'container', 'containers')} must set securityContext.allowPrivilegeEscalation=false` } : null;
    },
  },
  {
    id: 'capabilities_restricted', level: 'restricted', overrides: 'capabilities_baseline', run: (spec) => {
      const cs = containersOf(spec);
      const parts: string[] = [];
      const noDrop = cs.filter((c) => !((sc(c).capabilities?.drop ?? []) as string[]).includes('ALL')).map((c) => c.name);
      if (noDrop.length) parts.push(`${many(noDrop, 'container', 'containers')} must set securityContext.capabilities.drop=["ALL"]`);
      const add = addedCaps(cs, (c) => c === 'NET_BIND_SERVICE');
      if (add) parts.push(add);
      return parts.length ? { reason: 'unrestricted capabilities', detail: parts.join('; ') } : null;
    },
  },
  {
    id: 'restrictedVolumes', level: 'restricted', overrides: 'hostPathVolumes', run: (spec) => {
      const bad = ((spec.volumes ?? []) as Obj[]).map((v) => ({ name: v.name as string, type: Object.keys(v).find((k) => k !== 'name') ?? '' })).filter((v) => !RESTRICTED_VOLUMES.has(v.type));
      if (!bad.length) return null;
      const types = [...new Set(bad.map((v) => v.type))];
      return { reason: 'restricted volume types', detail: `${many(bad.map((v) => v.name), 'volume', 'volumes')} ${bad.length === 1 ? 'uses' : 'use'} ${types.length === 1 ? 'restricted volume type' : 'restricted volume types'} ${q(types)}` };
    },
  },
  {
    id: 'runAsNonRoot', level: 'restricted', run: (spec) => {
      const parts: string[] = [];
      const pod = sc(spec).runAsNonRoot;
      if (pod === false) parts.push('pod must not set securityContext.runAsNonRoot=false');
      const cs = containersOf(spec);
      const off = cs.filter((c) => sc(c).runAsNonRoot === false).map((c) => c.name);
      if (off.length) parts.push(`${many(off, 'container', 'containers')} must not set securityContext.runAsNonRoot=false`);
      if (pod !== true) {
        const unset = cs.filter((c) => sc(c).runAsNonRoot === undefined).map((c) => c.name);
        if (unset.length && pod === undefined) parts.push(`pod or ${many(unset, 'container', 'containers')} must set securityContext.runAsNonRoot=true`);
      }
      return parts.length ? { reason: 'runAsNonRoot != true', detail: parts.join('; ') } : null;
    },
  },
  {
    id: 'runAsUser', level: 'restricted', run: (spec) => {
      const parts: string[] = [];
      if (sc(spec).runAsUser === 0) parts.push('pod must not set runAsUser=0');
      const bad = containersOf(spec).filter((c) => sc(c).runAsUser === 0).map((c) => c.name);
      if (bad.length) parts.push(`${many(bad, 'container', 'containers')} must not set runAsUser=0`);
      return parts.length ? { reason: 'runAsUser=0', detail: parts.join('; ') } : null;
    },
  },
  {
    id: 'seccompProfile_restricted', level: 'restricted', overrides: 'seccompProfile_baseline', run: (spec) => {
      const ok = (t?: string) => t === 'RuntimeDefault' || t === 'Localhost';
      const parts: string[] = [];
      const pod = sc(spec).seccompProfile?.type;
      if (pod !== undefined && !ok(pod)) parts.push(`pod must not set securityContext.seccompProfile.type to "${pod}"`);
      const cs = containersOf(spec);
      const bad = cs.filter((c) => sc(c).seccompProfile?.type !== undefined && !ok(sc(c).seccompProfile.type));
      if (bad.length) parts.push(`${many(bad.map((c) => c.name), 'container', 'containers')} must not set securityContext.seccompProfile.type to ${q([...new Set(bad.map((c) => sc(c).seccompProfile.type as string))])}`);
      if (pod === undefined) {
        const unset = cs.filter((c) => sc(c).seccompProfile?.type === undefined).map((c) => c.name);
        if (unset.length) parts.push(`pod or ${many(unset, 'container', 'containers')} must set securityContext.seccompProfile.type to "RuntimeDefault" or "Localhost"`);
      }
      return parts.length ? { reason: 'seccompProfile', detail: parts.join('; ') } : null;
    },
  },
];

/** What a pod (spec and metadata) violates at a level, in the order kube-apiserver reports it. */
export function violations(spec: Obj, meta: Obj, level: Level): Violation[] {
  if (level === 'privileged') return [];
  const active = CHECKS.filter((c) => level === 'restricted' || c.level === 'baseline');
  const replaced = new Set(active.map((c) => c.overrides).filter(Boolean));
  return active.filter((c) => !replaced.has(c.id)).map((c) => c.run(spec, meta ?? {})).filter((v): v is Violation => !!v);
}

const full = (p: Policy, vs: Violation[]) => `PodSecurity "${show(p)}": ${vs.map((v) => `${v.reason} (${v.detail})`).join(', ')}`;

/** The pod template of a workload, as PSA reads it. */
function templateOf(o: Obj): Obj | null {
  switch (o.kind) {
    case 'Deployment': case 'ReplicaSet': case 'StatefulSet': case 'DaemonSet': case 'Job': case 'ReplicationController': case 'PodTemplate':
      return o.kind === 'PodTemplate' ? o.template ?? null : o.spec?.template ?? null;
    case 'CronJob':
      return o.spec?.jobTemplate?.spec?.template ?? null;
  }
  return null;
}

export interface PsaResult { warnings: string[]; annotations: Record<string, string> }

/**
 * Pod Security admission of one request. Throws the API server's 403 when
 * the enforce level refuses a pod; returns the warnings and audit
 * annotations otherwise.
 */
export function admitPodSecurity(o: Obj, prev: Obj | undefined, ns: Obj | undefined, pods: Obj[], dryRun: boolean): PsaResult {
  const out: PsaResult = { warnings: [], annotations: {} };
  if (o.kind === 'Namespace') {
    validateNsLabels(o);
    const now = nsPolicies(o).enforce;
    const before = prev ? nsPolicies(prev).enforce : { level: 'privileged' as Level, version: 'latest' };
    if (now.level === 'privileged' || (now.level === before.level && now.version === before.version)) return out;
    // Pods in the namespace that the new enforce level would refuse, with the reasons only, grouped like the API server does.
    const groups = new Map<string, string[]>();
    for (const p of pods) {
      if (p.metadata.deletionTimestamp || p.status?.phase === 'Succeeded' || p.status?.phase === 'Failed') continue;
      const vs = violations(p.spec ?? {}, p.metadata, now.level);
      if (!vs.length) continue;
      const key = vs.map((v) => v.reason).join(', ');
      groups.set(key, [...(groups.get(key) ?? []), p.metadata.name]);
    }
    if (!groups.size) return out;
    out.warnings.push(`existing pods in namespace "${o.metadata.name}" violate the new PodSecurity enforce level "${show(now)}"`);
    for (const [reasons, names] of groups) out.warnings.push(`${names[0]}${names.length > 1 ? ` (and ${names.length - 1} other pod${names.length > 2 ? 's' : ''})` : ''}: ${reasons}`);
    void dryRun;
    return out;
  }
  const isPod = o.kind === 'Pod';
  const tpl = isPod ? null : templateOf(o);
  if (!isPod && !tpl) return out;
  if (!isPod && prev && JSON.stringify(templateOf(prev)) === JSON.stringify(tpl)) return out;
  if (isPod && prev) return out;
  const pol = nsPolicies(ns);
  const spec = (isPod ? o.spec : tpl!.spec) ?? {};
  const meta = (isPod ? o.metadata : tpl!.metadata) ?? {};
  const enforce = violations(spec, meta, pol.enforce.level);
  if (isPod) {
    out.annotations[`${PREFIX}enforce-policy`] = show(pol.enforce);
    if (enforce.length) throw new ApiError(403, 'Forbidden', `pods "${o.metadata.name}" is forbidden: violates ${full(pol.enforce, enforce)}`);
  } else if (enforce.length) out.warnings.push(`would violate ${full(pol.enforce, enforce)}`);
  const warn = violations(spec, meta, pol.warn.level);
  if (warn.length && !(!isPod && show(pol.warn) === show(pol.enforce))) out.warnings.push(`would violate ${full(pol.warn, warn)}`);
  const audit = violations(spec, meta, pol.audit.level);
  if (audit.length) out.annotations[`${PREFIX}audit-violations`] = `would violate ${full(pol.audit, audit)}`;
  return out;
}
