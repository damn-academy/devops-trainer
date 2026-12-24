// E5: the existing Alpine lab image, one real v86 guest per tab. KubeVirt
// migration keeps the VMI uid, and therefore keeps this guest and its RAM.
import { bi, t } from '../../../core/i18n';
import type { CozystackTab } from '../platform';
import type { Obj, Kube } from '../client';
import { registerEmulator } from '../ext';
import { GuestConsole, CONNECTED } from '../guest';
import { setRoute, removeRoute, type HttpRequest } from '../net/routes';
import { LabHost } from '../../labhost/host';
import { httpRequest } from '../../labhost/http';
import { ipToNum } from '../../labhost/wire';
import { L2Switch } from '../../v86/switch';
import { connectMachine } from '../../v86/fabric';
import { shq } from '../../v86/protocol';
import type { V86Machine } from '../../v86/machine';
import { cloudInitScript } from './cloud-init';

export interface VmGuestFacts {
  backend: 'v86' | 'fallback' | 'stopped';
  loggedIn: boolean;
  commands: string[];
  listeningPorts: number[];
  curlReached: boolean;
}
interface Runtime {
  ns: string; name: string; uid: string; ip: string;
  facts: VmGuestFacts;
  machine?: V86Machine;
  listeners: Set<(s: string) => void>;
  logins: Set<(user: string) => void>;
  sessions: Set<() => void>;
  host?: LabHost;
  unplug?: () => void;
  routes: Set<string>;
  timer?: ReturnType<typeof setInterval>;
  tail: string;
  stopped: boolean;
  boot?: Promise<void>;
  fallback?: GuestConsole;
  saving?: Promise<void>;
  awaitingLogin?: boolean;
  /** A resumed guest is rebooting: what it listened on before is not what it will serve. */
  rebooting?: boolean;
  /** Until the first login prompt of a boot, the boot's root shell is kept off the console. */
  hideShell?: boolean;
  /** An unfinished line held back while the boot's shell is hidden. */
  held?: string;
}
const runtimes = new Map<string, Runtime>();
let active: Runtime | undefined;
let retiring: Promise<void> = Promise.resolve();
const sessionKey = `cozy-guest-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const key = (ns: string, name: string) => `${ns}/${name}`;
export function guestFacts(ns: string, name: string): VmGuestFacts {
  const f = runtimes.get(key(ns, name))?.facts;
  return f ? { ...f, commands: [...f.commands], listeningPorts: [...f.listeningPorts] } : { backend: 'stopped', loggedIn: false, commands: [], listeningPorts: [], curlReached: false };
}
function stop(r: Runtime, save = true) {
  r.stopped = true;
  for (const close of [...r.sessions]) close();
  clearInterval(r.timer);
  r.unplug?.();
  for (const c of r.host?.connections() ?? []) c.destroy();
  if (r.machine && !r.saving) {
    const machine = r.machine;
    r.saving = (save ? machine.persist().catch(() => null) : Promise.resolve(null)).then(() => { machine.dispose(); });
    retiring = r.saving;
  }
  for (const id of r.routes) removeRoute(id);
  r.routes.clear();
  r.facts.backend = 'stopped';
  r.facts.listeningPorts = [];
  if (active === r) active = undefined;
}
const print = (r: Runtime, text: string) => { for (const f of r.listeners) f(text); };

// The lab image logs root in on ttyS0 at boot, and the runtime starts the login loop from that
// shell. Its lines («login[…]: root login on 'ttyS0'», «lab:~#», the exec of the login loop)
// looked like somebody's open root session (persona round 24.12.2026). A real VM's console shows
// the boot and then a login prompt, so these lines are dropped until that prompt appears.
const ANSI = /\x1b\][^\x07]*\x07|\x1b\[[0-9;?]*[A-Za-z]/g;
const SHELL_LINE = /root login on|^[\w.@-]+:[~/][^#$]*[#$] |while :; do \/bin\/login; done/;
const LOGIN_PROMPT = /(?:^|[\r\n])(?:[\w.-]+ )?login: ?$/;
/** What of a boot's output the console shows while the boot's shell is hidden. */
export function bootConsoleText(r: { hideShell?: boolean; held?: string }, text: string): string {
  if (!r.hideShell) return text;
  const all = (r.held ?? '') + text;
  const parts = all.split(/(?<=\n)/);
  const last = parts[parts.length - 1].endsWith('\n') ? '' : parts.pop()!;
  let out = '';
  for (const line of parts) if (!SHELL_LINE.test(line.replace(ANSI, ''))) out += line;
  if (LOGIN_PROMPT.test(last.replace(ANSI, ''))) {
    // The login prompt ends the boot: the rest of the line (a hidden prompt and the echoed loop) goes.
    const clean = last.replace(ANSI, '');
    const at = clean.search(/(?:[\w.-]+ )?login: ?$/);
    out += clean.slice(at);
    r.hideShell = false;
    r.held = '';
  } else r.held = last;
  return out;
}
const decode = (value: string) => new TextDecoder().decode(Uint8Array.from(atob(value), c => c.charCodeAt(0)));
async function userData(kube: Kube, vmi: Obj): Promise<{ data: string; keys: string[] }> {
  let data = '';
  const keys: string[] = [];
  // Cozystack v1.8.0 vm-instance/templates/{vm,secret}.yaml: userdata
  // Secret and noCloud accessCredentials are separate inputs to the guest.
  for (const v of vmi.spec?.volumes ?? []) {
    const c = v.cloudInitNoCloud ?? v.cloudInitConfigDrive;
    if (!c) continue;
    data = c.userData ?? (c.userDataBase64 ? decode(c.userDataBase64) : '');
    if (c.secretRef?.name) {
      const s = await kube.getOr(`/api/v1/namespaces/${vmi.metadata.namespace}/secrets/${c.secretRef.name}`);
      data = s?.data?.userdata ? decode(s.data.userdata) : s?.stringData?.userdata ?? data;
    }
  }
  for (const a of vmi.spec?.accessCredentials ?? []) {
    const name = a.sshPublicKey?.source?.secret?.secretName;
    if (!name) continue;
    const s = await kube.getOr(`/api/v1/namespaces/${vmi.metadata.namespace}/secrets/${name}`);
    keys.push(...Object.values(s?.data ?? {}).map(v => decode(String(v))), ...Object.values(s?.stringData ?? {}).map(String));
  }
  return { data, keys };
}
/**
 * The memory the guest itself sees. The tab's guest, like CirrOS 0.6.3 on a live Cozystack 1.8.0 stand, has no
 * virtio_mem driver, so memory KubeVirt hotplugs later never reaches it: KubeVirt keeps status.memory.guestCurrent
 * at the boot size, and MemTotal stays (goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt).
 */
export function guestMemory(vmi: Obj): string {
  return String(vmi.status?.memory?.guestCurrent ?? vmi.status?.memory?.guestAtBoot ?? vmi.spec?.domain?.memory?.guest ?? '128Mi');
}

export function guestSizeMi(q: string): number {
  const m = /^(\d+(?:\.\d+)?)([KMGTPE]i|[kKMGTPE]|[eE][+-]?\d+)?$/.exec(q);
  if (!m) throw new Error(`Invalid disk storage quantity: ${q}`);
  const unit = m[2] ?? '';
  const power = 'KMGTPE'.indexOf(unit[0]?.toUpperCase() ?? '') + 1;
  const bytes = Number(m[1]) * (/^[eE][+-]?\d+$/.test(unit) ? 10 ** Number(unit.slice(1)) : unit ? (unit.endsWith('i') ? 1024 : 1000) ** power : 1);
  return Math.ceil(bytes / 512) * 512 / 1048576;
}
async function diskSizes(kube: Kube, vmi: Obj): Promise<number[]> {
  const out: number[] = [];
  for (const d of vmi.spec?.domain?.devices?.disks ?? []) {
    const v = (vmi.spec?.volumes ?? []).find((v: Obj) => v.name === d.name);
    const name = v?.dataVolume?.name ?? v?.persistentVolumeClaim?.claimName;
    if (!name) continue;
    const pvc = await kube.getOr(`/api/v1/namespaces/${vmi.metadata.namespace}/persistentvolumeclaims/${name}`);
    out.push(guestSizeMi(String(pvc?.spec?.resources?.requests?.storage ?? '1Gi')));
  }
  return out;
}
async function probe(r: Runtime, kube: Kube) {
  if (r.stopped || !r.machine || r.machine.phase !== 'ready') return;
  // A command sent while the guest goes down for a reboot never answers; a
  // probe that waited for it would stop every later probe (the interval skips
  // while one runs), and the guest's ports would never be read again.
  const result = await Promise.race([r.machine.exec("ss -H -ltn | awk '{print $4}'"), new Promise<undefined>((res) => setTimeout(() => res(undefined), 10_000))]);
  if (r.stopped || !result) return;
  // While a resumed guest reboots, what it still listens on is about to go away.
  r.facts.listeningPorts = r.rebooting ? [] : [...new Set(result.out.split('\n').map(s => Number(s.match(/:(\d+)\s*$/)?.[1])).filter(n => n > 0))];
  const routes = new Set<string>();
  const add = (ip: string, port: number, target: number) => {
    const id = `vm:${r.ns}/${r.name}:${ip}:${port}`;
    routes.add(id);
    setRoute({ id, ip, port, http: async (req: HttpRequest) => {
      if (!r.host || r.stopped) throw new Error('VM guest is stopped');
      if (req.scheme !== 'http') throw new Error('TLS is not supported by the in-page guest HTTP bridge');
      const res = await httpRequest(r.host, { ip: r.ip, port: target, target: req.path, method: req.method, headers: req.headers, body: req.body, timeoutMs: 15000 });
      r.facts.curlReached = true;
      return { status: res.status, headers: res.headers, body: new TextDecoder().decode(res.body), from: `vm ${r.ns}/${r.name}` };
    } });
  };
  for (const p of r.facts.listeningPorts) add(r.ip, p, p);
  const services = (await kube.get(`/api/v1/namespaces/${r.ns}/services`)).items ?? [];
  for (const svc of services) {
    if (svc.spec?.selector?.['vm.kubevirt.io/name'] !== r.name && svc.spec?.selector?.['kubevirt.io/domain'] !== r.name && svc.spec?.selector?.['app.kubernetes.io/instance'] !== r.name) continue;
    for (const address of svc.status?.loadBalancer?.ingress ?? []) for (const p of svc.spec?.ports ?? []) {
      if (address.ip && (p.protocol ?? 'TCP') === 'TCP') add(address.ip, p.port, Number(p.targetPort ?? p.port));
    }
  }
  for (const id of r.routes) if (!routes.has(id)) removeRoute(id);
  r.routes = routes;
}
async function boot(r: Runtime, kube: Kube, vmi: Obj) {
  const { V86Machine, defaultAssets, interactivePrompt, identityScript } = await import('../../v86/machine');
  const assets = await defaultAssets('lab-node');
  if (r.stopped) return;
  const sizes = await diskSizes(kube, vmi);
  const init = await userData(kube, vmi);
  if (r.stopped) return;
  const vmUid = (vmi.metadata.ownerReferences ?? []).find((o: Obj) => o.kind === 'VirtualMachine')?.uid ?? r.uid;
  const m = new V86Machine({ id: `cozy-${r.uid}`, profile: 'lab-node', assets, memoryMB: 128, stateKey: `${sessionKey}-${r.ns}-${r.name}-${vmUid}`, onReboot: 'media', disks: sizes.slice(0, 2).map((sizeMB, i) => ({ slot: i ? 'hdb' : 'hda', sizeMB })), bootCache: true, identity: { hostname: r.name, ip: `${r.ip}/16`, mac: vmi.status?.interfaces?.[0]?.mac } });
  r.machine = m;
  r.hideShell = true;
  r.held = '';
  const sw = new L2Switch();
  const host = r.host = new LabHost();
  const gateway = r.ip.split('.').slice(0, 2).join('.') + '.255.254';
  host.addInterface(1, ipToNum(gateway), 16);
  const detach = host.attach(sw);
  const unplug = connectMachine(sw, m, { mode: 'access', vlan: 1 });
  r.unplug = () => { unplug(); detach(); };
  m.onOutput(text => {
    r.tail = (r.tail + text).slice(-2048);
    if (/(?:^|[\r\n])(?:[\w.-]+ )?login: ?$/.test(r.tail)) r.awaitingLogin = true;
    const login = r.tail.match(/\x1eCOZY_LOGIN:([^\r\n]+)\r?\n/);
    if (login && r.awaitingLogin) {
      r.awaitingLogin = false;
      r.facts.loggedIn = true;
      for (const f of r.logins) f(login[1]);
      r.tail = '';
    }
    print(r, bootConsoleText(r, text.replace(/\x1eCOZY_LOGIN:[^\r\n]+\r?\n/g, '')));
  });
  m.on(e => {
    const record = e.record as { line?: string; cmd?: string } | undefined;
    if (e.t === 'cmd.done' && r.facts.loggedIn && record) {
      const command = record.line ?? record.cmd;
      if (command) { r.facts.commands.push(command); r.facts.commands = r.facts.commands.slice(-400); }
    }
  });
  await m.start();
  if (r.stopped) { m.dispose(); return; }
  // Reuse the lab image's 9p root. First two declared disks are sparse IDE
  // devices. Additional disks use Linux device-mapper zero targets: real
  // block devices with the declared sizes, but writes are discarded. This
  // keeps 9p from allocating a GiB-sized buffer when extending a file.
  const attachExtraDisks = async () => {
    for (let i = 2; i < sizes.length; i++) {
      const result = await m.exec(`dmsetup info cozy-disk${i} >/dev/null 2>&1 || dmsetup create cozy-disk${i} --table "0 ${Math.floor(sizes[i] * 2048)} zero"`);
      if (result.exit) throw new Error(`Cannot attach guest disk ${i}: ${result.out}`);
    }
  };
  const configure = async () => {
    await attachExtraDisks();
    // vm-instance/templates/vm.yaml uses cloudInitSeed in firmware.uuid.
    // A changed NoCloud instance identity requests first-boot setup again.
    const seed = String(vmi.spec?.domain?.firmware?.uuid ?? 'default');
    const previousSeed = await m.exec('cat /var/lib/cloud/instance/cozy-seed 2>/dev/null');
    if (previousSeed.out.trim() !== seed) {
      const setup = await m.exec(cloudInitScript(init.data, init.keys));
      if (setup.exit) throw new Error(`cloud-init failed: ${setup.out}`);
      await m.exec(`printf %s ${shq(seed)} > /var/lib/cloud/instance/cozy-seed`);
    }
    const profile = `export PS1=${interactivePrompt()}\nprintf '\\036COZY_LOGIN:%s\\n' "$(id -un)"\n`;
    await m.exec(`printf %s ${shq(profile)} > /etc/profile.d/cozy-console.sh`);
  };
  r.facts.backend = 'v86';
  // A getty keeps offering login: BusyBox login gives up after 60 s and, run once, left the
  // console to the boot's root shell again (personas C1 round 2, 18.12.2026); the loop asks again,
  // after a timeout and after the learner logs out, as getty respawned by init does.
  const loginPrompt = () => { r.awaitingLogin = true; m.write("exec sh -c 'while :; do /bin/login; done'\r", false); };
  m.on(e => { if (e.t === 'machine.reboot') { r.hideShell = true; r.held = ''; } });
  m.on(e => { if (e.t === 'machine.reboot') void configure().then(() => { r.rebooting = false; loginPrompt(); }).catch(e => print(r, `${String(e)}\r\n`)); });
  if (m.resumed) {
    // A replacement VMI has a new pod IP/MAC. Keep its guest files, but
    // refresh the persisted NIC config before rebooting the saved machine.
    const machineId = (await m.exec('cat /etc/machine-id')).out.trim();
    const identity = await m.exec(identityScript(m.identity, { sshd: true, newKeys: false, random: { machineId } }));
    if (identity.exit) throw new Error(`Guest network setup failed: ${identity.out}`);
    // The saved guest's services are about to go down with the reboot: no
    // listening ports or routes until the new boot has been configured.
    r.rebooting = true;
    r.facts.listeningPorts = [];
    await m.exec("nohup sh -c 'sleep 1; reboot' >/dev/null 2>&1 &");
  }
  else { await configure(); loginPrompt(); }
  let probing = false;
  r.timer = setInterval(() => {
    if (probing) return;
    probing = true;
    void probe(r, kube).catch(() => {}).finally(() => { probing = false; });
  }, 2000);
  await probe(r, kube);
}
export interface VmSerial {
  start(): string;
  key(data: string): string;
  readonly done: boolean;
  onOutput(fn: (text: string) => void): () => void;
  onClose(fn: () => void): () => void;
  close(): void;
}
export async function openVmConsole(tab: Pick<CozystackTab, 'client'>, vmi: Obj, onLogin: (user: string) => void = () => {}): Promise<VmSerial> {
  const ns = vmi.metadata.namespace, name = vmi.metadata.name;
  let r = runtimes.get(key(ns, name));
  if (r && (r.uid !== vmi.metadata.uid || r.stopped)) { stop(r); await r.saving; r = undefined; }
  if (!r) {
    await retiring;
    if (active?.facts.backend === 'fallback') { stop(active); await active?.saving; }
    if (active) throw new Error(t(bi(`Остановите ${active.ns}/${active.name}, чтобы открыть другую машину.`, `Stop ${active.ns}/${active.name} before opening another Linux guest`))); // ru-review
    r = { ns, name, uid: vmi.metadata.uid, ip: vmi.status?.interfaces?.[0]?.ipAddress ?? '10.244.0.2', facts: { backend: 'stopped', loggedIn: false, commands: [], listeningPorts: [], curlReached: false }, listeners: new Set(), logins: new Set(), sessions: new Set(), routes: new Set(), tail: '', stopped: false };
    runtimes.set(key(ns, name), r);
    active = r;
  }
  const runtime = r;
  let done = false;
  if (typeof Worker === 'undefined' && !runtime.machine) {
    runtime.facts.backend = 'fallback';
    runtime.fallback ??= new GuestConsole({ vmi: name, ip: runtime.ip, mac: '02:00:00:00:00:01', memoryMi: guestSizeMi(guestMemory(vmi)), diskGi: 1 }, { onLogin: user => { for (const fn of runtime.logins) fn(user); } });
  }
  let started = false;
  runtime.logins.add(onLogin);
  const attached = new Set<(s: string) => void>();
  const closeListeners = new Set<() => void>();
  const close = () => {
    if (done) return;
    done = true;
    runtime.sessions.delete(close);
    runtime.logins.delete(onLogin);
    for (const f of attached) runtime.listeners.delete(f);
    attached.clear();
    for (const f of [...closeListeners]) f();
    closeListeners.clear();
  };
  runtime.sessions.add(close);
  return {
    get done() { return done || runtime.stopped; },
    start() {
      if (!started) {
        started = true;
        if (!runtime.boot && !runtime.fallback) runtime.boot = boot(runtime, tab.client, vmi).catch(e => {
          if (runtime.stopped) return;
          // Only missing assets use the compatibility console; configuration
          // and boot failures remain visible errors, never simulated success.
          if ((!runtime.machine || runtime.machine.phase !== 'ready') && /missing in this build|fetch|404|Failed to load/i.test(String(e))) {
            runtime.machine?.dispose(); runtime.unplug?.(); runtime.machine = undefined;
            runtime.facts.backend = 'fallback';
            runtime.fallback = new GuestConsole({ vmi: name, ip: runtime.ip, mac: '02:00:00:00:00:01', memoryMi: guestSizeMi(guestMemory(vmi)), diskGi: 1 }, { onLogin });
            print(runtime, t(bi('Файлы v86 недоступны. Открыта учебная оболочка CirrOS.\r\n', 'v86 assets unavailable. Using the CirrOS fallback shell.\r\n'))); // ru-review
          } else {
            print(runtime, `\r\n${t(bi('Не удалось запустить Linux.', 'Linux guest failed.'))} ${String(e)}\r\n`); // ru-review
            stop(runtime, false);
          }
        });
        else if (runtime.machine?.phase === 'ready') runtime.machine.write('\r', false);
      }
      return CONNECTED(name) + (runtime.fallback ? t(bi('Файлы v86 недоступны. Открыта учебная оболочка CirrOS.\r\n', 'v86 assets unavailable. Using the CirrOS fallback shell.\r\n')) : ''); // ru-review
    },
    key(data) {
      if (data.includes('\x1d')) { close(); return '\r\n'; }
      if (runtime.fallback) return runtime.fallback.key(data);
      if (!done && runtime.facts.backend === 'v86') runtime.machine?.write(data, runtime.facts.loggedIn && !runtime.awaitingLogin);
      return '';
    },
    onOutput(fn) { runtime.listeners.add(fn); attached.add(fn); return () => { runtime.listeners.delete(fn); attached.delete(fn); }; },
    onClose(fn) { if (done) queueMicrotask(fn); else closeListeners.add(fn); return () => { closeListeners.delete(fn); }; },
    close,
  };
}
/**
 * Boots the guest of a running VMI with no console attached (a console
 * session is opened and detached at once; the guest keeps running), waits
 * until it is configured, and runs `service.command` as root unless the
 * guest already listens on `service.port`. The guest of a tab boots again
 * after every page reload, so what the learner started by hand in a
 * previous lab (nginx of c1.billing-vm) is gone; c1.billing-external
 * starts it here so that its text holds (personas C1, 17.12.2026).
 */
export async function startGuest(tab: Pick<CozystackTab, 'client'>, ns: string, name: string, service?: { port: number; command: string }, timeoutMs = 300_000): Promise<void> {
  if (typeof Worker === 'undefined') return;
  const vmi = await tab.client.getOr(`/apis/kubevirt.io/v1/namespaces/${ns}/virtualmachineinstances/${name}`);
  if (!vmi || vmi.status?.phase !== 'Running') return;
  const serial = await openVmConsole(tab, vmi);
  serial.start();
  serial.close();
  const r = runtimes.get(key(ns, name));
  if (!r || r.fallback) return;
  await r.boot;
  const end = Date.now() + timeoutMs;
  while (!r.stopped && (r.machine?.phase !== 'ready' || r.rebooting)) {
    if (Date.now() > end) throw new Error(`guest ${ns}/${name} did not boot`);
    await new Promise((res) => setTimeout(res, 1000));
  }
  if (!service || r.stopped || !r.machine) return;
  const ports = await r.machine.exec("ss -H -ltn | awk '{print $4}'");
  if (new RegExp(`:${service.port}\\s*$`, 'm').test(ports.out)) return;
  const started = await r.machine.exec(service.command);
  if (started.exit) throw new Error(`${service.command}: ${started.out}`);
  await probe(r, tab.client as Kube);
}

registerEmulator('vm-guest', ({ client }) => {
  const unwatch = client.informer('/apis/kubevirt.io/v1/virtualmachineinstances', (type, vmi) => {
    const r = runtimes.get(key(vmi.metadata.namespace, vmi.metadata.name));
    if (r && (type === 'DELETED' || vmi.metadata.uid !== r.uid || ['Failed', 'Succeeded'].includes(vmi.status?.phase) || vmi.metadata.deletionTimestamp)) stop(r);
  });
  return { name: 'vm-guest', stop() { unwatch(); for (const r of runtimes.values()) stop(r); runtimes.clear(); } };
});
