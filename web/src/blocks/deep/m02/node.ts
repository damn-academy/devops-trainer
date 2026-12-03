// The machine of module 2 and the probes that read it. The machine is the
// v86 profile `lab-kube` (scripts/lab-kube): Alpine with containerd, crun,
// the kubelet in standalone mode (staticPodPath /etc/kubernetes/manifests),
// crictl, the CNI bridge, the images busybox:1.37, pause and lab/noshell:1
// imported at boot, and `lab-api up`, which starts etcd and kube-apiserver
// on the same machine, restarts the kubelet against them and writes
// /root/.kube/config. The node is called node-1.
//
// Every check reads the machine through probes (root commands on the service
// channel): crictl and kubectl print JSON, and the helpers below turn it into
// typed facts. Goals that look at what the learner saw read the outputs of
// the learner's commands (`term.main[].out`), never the typed lines.

import type { Bi } from '../../../core/i18n';
import type { Facts } from '../../../core/types';
import type { LabMachine, LabProbe, LabProfile } from '../../linux/reallab/spec';
import { deepLab, out, type DeepGoal, type DeepLabProps } from '../lab';

export const KUBE_PROFILE = 'lab-kube' as LabProfile;
/** The same node whose boot snapshot already runs etcd and kube-apiserver: they take minutes to start on the emulated CPU. */
export const KUBE_API_PROFILE = 'lab-kube-api' as LabProfile;
export const NODE = 'node';
export const NODE_NAME = 'node-1';
export const MANIFESTS = '/etc/kubernetes/manifests';

/** Waits until the kubelet answers; the boot service of lab-kube starts containerd and the kubelet. */
export const KUBE_SETUP: string[] = ['/usr/libexec/dt/lab-kube-setup >/dev/null 2>&1; true'];
/** The control plane on the node: `lab-api up` (idempotent), as lessons 2–5 start. */
export const API_SETUP: string[] = [...KUBE_SETUP, 'lab-api up >/dev/null 2>&1; true'];

/** The node of a lab; `api`: the lab uses the API server, so the machine boots with it already running. */
export function nodeMachine(role: Bi, setup: string[] = KUBE_SETUP, api = setup.some((c) => c.startsWith('lab-api up')), memoryMB = 768): LabMachine {
  return { name: NODE, role, profile: api ? KUBE_API_PROFILE : KUBE_PROFILE, memoryMB, setup };
}

export { deepLab, type DeepGoal, type DeepLabProps };

// ── CRI facts ───────────────────────────────────────────────────────────

export interface Sandbox { id: string; name: string; uid: string; state: string; attempt: number; created: number }
export interface Ctr { id: string; pod: string; podId: string; name: string; state: string; attempt: number; image: string }

/** `crictl pods` and `crictl ps -a` as JSON, separated by a line `@@ctrs`. */
export const criProbe: LabProbe = { id: 'cri', on: NODE, cmd: 'crictl pods -o json 2>/dev/null; echo @@ctrs; crictl ps -a -o json 2>/dev/null' };

const json = (s: string): any => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};

export function sandboxes(f: Facts): Sandbox[] {
  const [a] = out(f, 'cri').split('@@ctrs');
  const items = (json(a ?? '')?.items ?? []) as any[];
  return items.map((x) => ({ id: x.id, name: x.metadata?.name ?? '', uid: x.metadata?.uid ?? '', state: x.state ?? '', attempt: Number(x.metadata?.attempt ?? 0), created: Number(x.createdAt ?? 0) }));
}

export function containers(f: Facts): Ctr[] {
  const [, b] = out(f, 'cri').split('@@ctrs');
  const items = (json(b ?? '')?.containers ?? []) as any[];
  const pods = new Map(sandboxes(f).map((s) => [s.id, s.name]));
  return items.map((x) => ({ id: x.id, podId: x.podSandboxId, pod: x.labels?.['io.kubernetes.pod.name'] ?? pods.get(x.podSandboxId) ?? '', name: x.metadata?.name ?? '', state: x.state ?? '', attempt: Number(x.metadata?.attempt ?? 0), image: x.image?.image ?? '' }));
}

export const readySandbox = (f: Facts, name: string) => sandboxes(f).find((s) => s.name === name && s.state === 'SANDBOX_READY');
export const runningCtr = (f: Facts, pod: string, name: string) => containers(f).find((c) => c.pod === pod && c.name === name && c.state === 'CONTAINER_RUNNING');

// ── API facts ───────────────────────────────────────────────────────────

/** A pod as JSON from the API (empty when there is none). */
export const podProbe = (id: string, name: string): LabProbe => ({ id, on: NODE, cmd: `kubectl get pod ${name} -o json 2>/dev/null` });
/** Events of one object, as JSON (they outlive the object for an hour). */
export const eventsProbe = (id: string, name: string): LabProbe => ({ id, on: NODE, cmd: `kubectl get events --field-selector involvedObject.name=${name} -o json 2>/dev/null` });

export const pod = (f: Facts, probe: string): any => json(out(f, probe)) ?? null;
export const events = (f: Facts, probe: string): { reason: string; message: string; count: number }[] =>
  ((json(out(f, probe))?.items ?? []) as any[]).map((e) => ({ reason: e.reason ?? '', message: e.message ?? '', count: Number(e.count ?? e.series?.count ?? 1) }));

export const phase = (p: any): string => p?.status?.phase ?? '';
export const cstatus = (p: any, name: string, kind: 'containerStatuses' | 'initContainerStatuses' | 'ephemeralContainerStatuses' = 'containerStatuses'): any =>
  ((p?.status?.[kind] ?? []) as any[]).find((c) => c.name === name) ?? null;
export const waitingReason = (p: any, name: string): string => cstatus(p, name)?.state?.waiting?.reason ?? '';
export const restarts = (p: any, name: string): number => Number(cstatus(p, name)?.restartCount ?? 0);
export const ctrSpec = (p: any, name: string, list: 'containers' | 'initContainers' = 'containers'): any => ((p?.spec?.[list] ?? []) as any[]).find((c) => c.name === name) ?? null;

// ── the whole namespace at once ─────────────────────────────────────────

/** All pods of the default namespace as JSON. */
export const podsProbe: LabProbe = { id: 'pods', on: NODE, cmd: 'kubectl get pods -o json 2>/dev/null' };
/** All events of the default namespace as JSON. */
export const allEventsProbe: LabProbe = { id: 'events', on: NODE, cmd: 'kubectl get events -o json 2>/dev/null' };

export const podsOf = (f: Facts): any[] => (json(out(f, 'pods'))?.items ?? []) as any[];
export const podNamed = (f: Facts, name: string): any => podsOf(f).find((p) => p?.metadata?.name === name) ?? null;
export const eventsOf = (f: Facts, name: string): { reason: string; message: string }[] =>
  ((json(out(f, 'events'))?.items ?? []) as any[]).filter((e) => e?.involvedObject?.name === name).map((e) => ({ reason: e.reason ?? '', message: e.message ?? '' }));
export const ready = (p: any, name: string): boolean => cstatus(p, name)?.ready === true;
export const running = (p: any, name: string, kind: 'containerStatuses' | 'initContainerStatuses' | 'ephemeralContainerStatuses' = 'containerStatuses'): boolean =>
  !!cstatus(p, name, kind)?.state?.running;

/** A shell line that applies a manifest given inline (setup of a lab). */
export const applyYaml = (yaml: string): string => `kubectl apply -f - >/dev/null 2>&1 <<'EOF'\n${yaml}\nEOF`;

/** Builds the lab props of a module 2 lesson. */
export function kubeLab(p: { id: string; machines: LabMachine[]; tasks: DeepGoal[]; probes: LabProbe[]; intro?: Bi; autostart?: boolean }): DeepLabProps {
  return deepLab(p);
}
