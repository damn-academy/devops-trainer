// The kubelet of cp-1 as a systemd service (module 9 of Kubernetes Deep
// Dive): `systemctl status|stop|start|restart kubelet` and `journalctl -u
// kubelet` on the control-plane node of the simulator. At start the kubelet
// reads /var/lib/kubelet/config.yaml the way kubelet 1.36/1.37 does and
// fails with its own message when the file cannot be read, is not valid
// YAML, names a runtime socket that does not exist or a client CA file that
// is missing; a static pod directory that does not exist only produces a
// warning, and the kubelet then stops the static pods. Other units go to
// the machine's systemd model.

import YAML from 'yaml';
import type { CmdContext, ShellCommand, SimMachineApi } from '../../../core/types';
import type { Cluster } from '../cluster';
import { SYSTEMD_COMMANDS } from '../../terminal/commands/sysd';
import { k8sState } from '../state';
import type { Obj } from '../util';
import { MANIFESTS, nodeOps, sync, type KubeletState, type NodeOpsData } from './state';

export const KUBELET_CONFIG_PATH = '/var/lib/kubelet/config.yaml';
const SOCKETS = ['/run/containerd/containerd.sock', '/var/run/containerd/containerd.sock'];
const EXEC = '/usr/bin/kubelet $KUBELET_KUBECONFIG_ARGS $KUBELET_CONFIG_ARGS $KUBELET_KUBEADM_ARGS $KUBELET_EXTRA_ARGS';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const two = (n: number) => String(n).padStart(2, '0');
const clock = (d: Date) => `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}:${two(d.getUTCSeconds())}`;
const journalTime = (ms: number) => {
  const d = new Date(ms);
  return `${MONTHS[d.getUTCMonth()]} ${two(d.getUTCDate())} ${clock(d)}`;
};
const klogTime = (ms: number) => {
  const d = new Date(ms);
  return `${two(d.getUTCMonth() + 1)}${two(d.getUTCDate())} ${clock(d)}.${String(d.getUTCMilliseconds() * 1000 + 123).padStart(6, '0')}`;
};

export function initKubelet(m: SimMachineApi, c: Cluster, d: NodeOpsData): void {
  const fs = m.rootFs;
  for (const s of SOCKETS) {
    const dir = s.slice(0, s.lastIndexOf('/'));
    if (!fs.exists(dir)) fs.mkdir(dir, { parents: true });
    if (!fs.exists(s)) fs.writeFile(s, '');
  }
  d.kubelet = { running: true, since: c.now - 3_600_000, pid: 812, staticPodPath: MANIFESTS, restarts: 0, log: [] };
  log(d.kubelet, c.now - 3_600_000, `I${klogTime(c.now - 3_600_000)}     812 server.go:530] "Kubelet version" kubeletVersion="${c.node('cp-1')?.kubeadmVersion ?? d.version}"`);
}

function log(k: KubeletState, at: number, line: string, unit = `kubelet[${k.pid}]`): void {
  k.log.push({ at, line: `${unit}: ${line}` });
  if (k.log.length > 200) k.log.splice(0, k.log.length - 200);
}

/** What a kubelet start does with the configuration on disk: the error it exits with, or the static pod directory it watches. */
export function checkConfig(m: SimMachineApi): { error?: string; staticPodPath?: string; warn?: string } {
  const fs = m.rootFs;
  let text: string;
  try {
    text = fs.readFile(KUBELET_CONFIG_PATH);
  } catch {
    return { error: `failed to load kubelet config file, path: ${KUBELET_CONFIG_PATH}, error: failed to load Kubelet config file ${KUBELET_CONFIG_PATH}, error failed to read kubelet config file "${KUBELET_CONFIG_PATH}", error: open ${KUBELET_CONFIG_PATH}: no such file or directory` };
  }
  let cfg: Obj;
  try {
    cfg = YAML.parse(text) as Obj;
  } catch (e) {
    const line = (e as { linePos?: { line: number }[] }).linePos?.[0]?.line ?? 1;
    return { error: `failed to load kubelet config file, path: ${KUBELET_CONFIG_PATH}, error: failed to load Kubelet config file ${KUBELET_CONFIG_PATH}, error failed to decode: yaml: line ${line}: mapping values are not allowed in this context` };
  }
  if (!cfg || typeof cfg !== 'object' || cfg.kind !== 'KubeletConfiguration')
    return { error: `failed to load kubelet config file, path: ${KUBELET_CONFIG_PATH}, error: failed to load Kubelet config file ${KUBELET_CONFIG_PATH}, error failed to decode: Object 'Kind' is missing in '${text.split('\n')[0]}'` };
  const ca = cfg.authentication?.x509?.clientCAFile;
  if (typeof ca === 'string' && ca && !fs.exists(ca)) return { error: `failed to construct kubelet dependencies: unable to load client CA file ${ca}: open ${ca}: no such file or directory` };
  const ep = String(cfg.containerRuntimeEndpoint ?? 'unix:///run/containerd/containerd.sock');
  const sock = ep.replace(/^unix:\/\//, '');
  if (!SOCKETS.includes(sock) || !fs.exists(sock))
    return {
      error: `failed to run Kubelet: validate service connection: validate CRI v1 runtime API for endpoint "${ep}": rpc error: code = Unavailable desc = connection error: desc = "transport: Error while dialing: dial unix ${sock}: connect: no such file or directory"`,
    };
  const dir = String(cfg.staticPodPath ?? '').replace(/\/+$/, '');
  if (!dir) return { staticPodPath: '' };
  if (!fs.exists(dir)) return { staticPodPath: dir, warn: `"Unable to read config path" err="path does not exist, ignoring" path="${dir}"` };
  return { staticPodPath: dir };
}

/** systemctl start kubelet: reads the configuration; a failure leaves the service restarting every 10 s. */
export function startKubelet(m: SimMachineApi, c: Cluster, d: NodeOpsData): boolean {
  const k = d.kubelet!;
  const n = c.node('cp-1');
  k.pid += 37;
  const r = checkConfig(m);
  log(k, c.now, `I${klogTime(c.now)} ${String(k.pid).padStart(8)} server.go:530] "Kubelet version" kubeletVersion="${n?.kubeadmVersion ?? d.version}"`);
  if (r.error) {
    k.running = false;
    k.error = r.error;
    k.restarts++;
    log(k, c.now, `E${klogTime(c.now)} ${String(k.pid).padStart(8)} run.go:72] "command failed" err="${r.error.replace(/"/g, '\\"')}"`);
    log(k, c.now, `kubelet.service: Main process exited, code=exited, status=1/FAILURE`, 'systemd[1]');
    log(k, c.now, `kubelet.service: Failed with result 'exit-code'.`, 'systemd[1]');
    if (n) n.kubelet = false;
    return false;
  }
  if (r.warn) log(k, c.now, `E${klogTime(c.now)} ${String(k.pid).padStart(8)} file.go:105] ${r.warn}`);
  k.running = true;
  k.error = undefined;
  k.since = c.now;
  d.staleMirror = false;
  k.staticPodPath = r.staticPodPath ?? '';
  log(k, c.now, `I${klogTime(c.now)} ${String(k.pid).padStart(8)} kubelet.go:2536] "Starting kubelet main sync loop"`);
  if (n) {
    n.kubelet = true;
    c.renewLease(n);
  }
  // The kubelet reads the static pod directory again: what is not there is stopped.
  d.seen = {};
  sync(m, c);
  return true;
}

export function stopKubelet(c: Cluster, d: NodeOpsData): void {
  const k = d.kubelet!;
  if (k.running) {
    log(k, c.now, 'Stopping kubelet.service - kubelet: The Kubernetes Node Agent...', 'systemd[1]');
    log(k, c.now, 'kubelet.service: Deactivated successfully.', 'systemd[1]');
    log(k, c.now, 'Stopped kubelet.service - kubelet: The Kubernetes Node Agent.', 'systemd[1]');
  }
  k.running = false;
  k.error = undefined;
  const n = c.node('cp-1');
  if (n) n.kubelet = false;
}

const ago = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}min ago`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h}h ${m % 60}min ago` : `${Math.floor(h / 24)} days ago`;
};
const since = (ms: number) => {
  const d = new Date(ms);
  return `${DAYS[d.getUTCDay()]} ${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())} ${clock(d)} UTC`;
};

function status(c: Cluster, k: KubeletState): string {
  const head = `● kubelet.service - kubelet: The Kubernetes Node Agent\n     Loaded: loaded (/usr/lib/systemd/system/kubelet.service; enabled; preset: enabled)\n    Drop-In: /usr/lib/systemd/system/kubelet.service.d\n             └─10-kubeadm.conf\n`;
  if (k.running)
    return `${head}     Active: active (running) since ${since(k.since)}; ${ago(c.now - k.since)}\n       Docs: https://kubernetes.io/docs/\n   Main PID: ${k.pid} (kubelet)\n      Tasks: 14 (limit: 4915)\n     Memory: 46.8M (peak: 52.1M)\n     CGroup: /system.slice/kubelet.service\n             └─${k.pid} /usr/bin/kubelet --bootstrap-kubeconfig=/etc/kubernetes/bootstrap-kubelet.conf --kubeconfig=/etc/kubernetes/kubelet.conf --config=/var/lib/kubelet/config.yaml --container-runtime-endpoint=unix:///var/run/containerd/containerd.sock --pod-infra-container-image=registry.k8s.io/pause:3.10\n\n${k.log.slice(-3).map((x) => `${journalTime(x.at)} cp-1 ${x.line}`).join('\n')}\n`;
  if (k.error)
    return `${head}     Active: activating (auto-restart) (Result: exit-code) since ${since(c.now)}; 3s ago\n       Docs: https://kubernetes.io/docs/\n    Process: ${k.pid} ExecStart=${EXEC} (code=exited, status=1/FAILURE)\n   Main PID: ${k.pid} (code=exited, status=1/FAILURE)\n\n${k.log.slice(-3).map((x) => `${journalTime(x.at)} cp-1 ${x.line}`).join('\n')}\n`;
  return `${head}     Active: inactive (dead) since ${since(c.now)}; ${ago(0)}\n       Docs: https://kubernetes.io/docs/\n\n${k.log.slice(-3).map((x) => `${journalTime(x.at)} cp-1 ${x.line}`).join('\n')}\n`;
}

const isKubelet = (a: string) => a === 'kubelet' || a === 'kubelet.service';
const SYSTEMCTL = SYSTEMD_COMMANDS.find((x) => x.name === 'systemctl')!;
const JOURNALCTL = SYSTEMD_COMMANDS.find((x) => x.name === 'journalctl')!;

function node(ctx: CmdContext): { c: Cluster; d: NodeOpsData; k: KubeletState } | null {
  const m = ctx.machine as SimMachineApi;
  const d = nodeOps(m);
  const c = k8sState(m).cluster;
  if (!d?.kubelet || !c) return null;
  return { c, d, k: d.kubelet };
}

export const kubeletSystemctl: ShellCommand = {
  ...SYSTEMCTL,
  run(ctx) {
    const args = ctx.argv.slice(1).filter((a) => !a.startsWith('-'));
    const x = args.some(isKubelet) ? node(ctx) : null;
    if (!x) return SYSTEMCTL.run(ctx);
    const { c, d, k } = x;
    const verb = args[0];
    if (['stop', 'start', 'restart'].includes(verb) && ctx.user.uid !== 0) {
      ctx.err(`Failed to ${verb} kubelet.service: Access denied\nSee system logs and 'systemctl status kubelet.service' for details.\n`);
      return 1;
    }
    switch (verb) {
      case 'status':
        ctx.out(status(c, k));
        return k.running ? 0 : 3;
      case 'is-active':
        ctx.out(k.running ? 'active\n' : k.error ? 'activating\n' : 'inactive\n');
        return k.running ? 0 : 3;
      case 'stop':
        stopKubelet(c, d);
        return 0;
      case 'start':
        if (!k.running) startKubelet(ctx.machine as SimMachineApi, c, d);
        return 0;
      case 'restart':
        stopKubelet(c, d);
        startKubelet(ctx.machine as SimMachineApi, c, d);
        return 0;
      case 'daemon-reload':
      case 'enable':
        return 0;
      default:
        return SYSTEMCTL.run(ctx);
    }
  },
};

export const kubeletJournalctl: ShellCommand = {
  ...JOURNALCTL,
  run(ctx) {
    const a = ctx.argv.slice(1);
    const unit = a.includes('-u') ? a[a.indexOf('-u') + 1] : a.find((x) => x.startsWith('--unit='))?.slice(7) ?? a.find((x) => x.startsWith('-u') && x.length > 2)?.slice(2);
    const x = unit && isKubelet(unit) ? node(ctx) : null;
    if (!x) return JOURNALCTL.run(ctx);
    const n = a.includes('-n') ? Number(a[a.indexOf('-n') + 1]) : a.find((y) => /^--lines=\d+$/.test(y)) ? Number(a.find((y) => /^--lines=/.test(y))!.slice(8)) : undefined;
    const lines = x.k.log.map((y) => `${journalTime(y.at)} cp-1 ${y.line}`);
    ctx.out((n ? lines.slice(-n) : lines).join('\n') + '\n');
    return 0;
  },
};
