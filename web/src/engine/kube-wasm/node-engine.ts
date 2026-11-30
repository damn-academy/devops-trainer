// kube.wasm (control plane, main thread) and an RV64 kuberoot worker node
// (emulator workers) in one tab, as a module: the dev page node.html and the
// lesson pages (tab-cluster.ts) start the same engine. The node boots the
// r22-kubewasm-worker medium (tools/kube-wasm/node/node-media.py) with a
// Membership the control plane issued laid over the medium's placeholder,
// or resumes from a checkpoint, and reaches the apiserver at 10.0.0.1:6443
// on the tab's emulated network; the lab host accepts those connections and
// bridges them into kube.wasm.

import { loadKubeWasm, type Loaded } from './loader';
import { createRV64Network } from '../rv64/network';
import { fetchSource } from '../labhost/mirror';
import type { RegistryEvent } from '../labhost/registry';
import { sharedTable, atomicModule, HartMailboxes, granuleTableBytes } from '../rv64/smp';
import { createSharedCompiler } from '../rv64/shared-compiler';
import { hartBudget, jitCeilingBytes, MiB } from '../rv64/host-memory';
import type { TcpConn } from '../labhost/tcp';
import { checkpointStore, readObject, restoreRam, validateCheckpoint, type SMPCheckpoint } from '../rv64/smp-checkpoint';
import { isEncoding, type Encoding } from '../rv64/objects';
import { ObjectPool } from '../rv64/object-pool';
import { restoreTimeOffset } from '../rv64/restore-clock';
import { sha256 } from '../rv64/snapshot';
import { ipToNum } from '../labhost/wire';
import type { HTTPDisk } from '../rv64/block';

export const NODE_NAME = 'kuberoot-000001'; // kinit names the node after the last MAC bytes
export const NODE_IP = '10.0.0.10'; // the first DHCP lease of the lab network

export interface SavedTcp { vlan: number; local: { ip: number; port: number }; remote: { ip: number; port: number }; snd: number; rcv: number }
/** node.json of a published node; paths are relative to it. */
export interface NodeBundle {
  format: 'dt.kube-node/v1'; objects: string; encoding?: Encoding;
  kubeWasm: { sha256: string; bytes: number }; wasmExec: { sha256: string };
  checkpoint: string; media: string; coreSha256: string;
}
interface Media { url: string; bytes: number; version: string; join: { offset: number; bytes: number }; chunks?: string[]; encoding?: Encoding }
export interface KubeState { pki: Record<string, string>; etcd: string; tcp?: SavedTcp[] }

export interface NodeEngineOptions {
  /** URL of a published node.json (tools/kube-wasm/publish-node.mjs); implies the restore. */
  node?: string | null;
  /** Base URL of a raw checkpoint: smp.json, kube-state.json, <sha256>.bin. */
  restore?: string | null;
  /** Medium manifest when booting (default /rv64/r22-kubewasm-worker.json). */
  media?: string | null;
  /** Dev build of kube.wasm and wasm_exec.js when no node.json is given. */
  wasm?: string;
  wasmExec?: string;
  harts?: number;
  memoryMb?: number;
  /** klog verbosity of the components. */
  v?: number;
  /** Environment of the Go program (GOGC, GOMEMLIMIT, GODEBUG). */
  goenv?: Record<string, string>;
  apiserverArgs?: string[];
  /** false: control plane only. */
  emulator?: boolean;
  clock?: 'continuous' | 'elapsed';
  /** Client ports of the node to reset, for checkpoints saved without their connections. */
  resetPorts?: number[];
  /** false: read the medium over HTTP only, without Cache Storage. */
  diskCache?: boolean;
  jitBudgetMb?: string | null;
  compilePool?: number;
  /** Runs once kube.wasm is loaded, before the control plane starts (files it reads at start). */
  beforeStart?(k: Loaded): void;
  /** Component logs of the Go program (fd 1 and 2), line by line. */
  onLog?(fd: number, text: string): void;
  /** Text the node prints on its console. */
  onConsole?(text: string): void;
  /** A named moment, in ms since the engine started; each name once. */
  onMark?(name: string, ms: number, marks: Record<string, number>): void;
  onError?(text: string): void;
  /** Base URL of the site's image registry (default /registry/, tools/trainer-images). */
  registry?: string | null;
  /** Each request the node's containerd makes to registry.lab. */
  onRegistry?(e: RegistryEvent): void;
}

export interface HartSnapshot { blob: Uint8Array; deviceBlob?: Uint8Array; ticks: number }
export interface EmuMetrics { mips?: number; jitShare?: number; clock?: number; compiled?: unknown }

export interface NodeEngine {
  k: Loaded;
  marks: Record<string, number>;
  mark(name: string): void;
  /** Started from a checkpoint (the node already has its Membership). */
  restored: boolean;
  harts: number;
  bytes: number;
  disk: { url: string; bytes: number; version: string };
  /** Bridged connections to the apiserver so far. */
  conns(): number;
  emu(): EmuMetrics[];
  /** Types a line on the node console (hart 0's serial input). */
  sendConsole(text: string): void;
  /** Stops all harts at the snapshot barrier and returns their state. */
  pause(): Promise<Map<number, HartSnapshot>>;
  resume(): void;
  /** What a checkpoint needs besides the harts' blobs. */
  machine(): { memory: WebAssembly.Memory; control: SharedArrayBuffer; mail: SharedArrayBuffer; wasmSha256: string; tcp(): SavedTcp[] } | undefined;
  /** The node's lease renewal time (its heartbeat), ms since the epoch; 0 if none. */
  leaseRenewed(): Promise<number>;
  /** The tab's emulated network and the medium, for more nodes (extra-node.ts). */
  services: ReturnType<typeof createRV64Network>;
  mediaUrl: string;
}

/** Starts kube.wasm and, unless emulator is false, the worker node; resolves once the emulator runs. */
export async function startNodeEngine(o: NodeEngineOptions): Promise<NodeEngine> {
  const harts = o.harts ?? 2;
  const memoryMb = o.memoryMb ?? 1024;
  const t0 = performance.now();
  const marks: Record<string, number> = {};
  const mark = (name: string) => {
    if (name in marks) return;
    marks[name] = Math.round(performance.now() - t0);
    o.onMark?.(name, marks[name], marks);
  };
  const bundleUrl = o.node ? new URL(o.node, location.href).href : null;
  const bundle = bundleUrl ? await (await fetch(bundleUrl)).json() as NodeBundle : undefined;
  if (bundle && (bundle.format !== 'dt.kube-node/v1' || (bundle.encoding !== undefined && !isEncoding(bundle.encoding)))) throw new Error('unsupported node.json');
  const inBundle = (path: string) => new URL(path, bundleUrl!).href;
  const restoreBase = bundle ? inBundle(bundle.checkpoint) : o.restore ? new URL(o.restore, location.href).href : null;
  const mediaUrl = new URL(bundle ? inBundle(bundle.media) : o.media ?? '/rv64/r22-kubewasm-worker.json', location.href).href;
  const mediaLoaded = fetch(mediaUrl).then((r) => r.json()) as Promise<Media>;
  const coreSha256 = () => fetch('/rv64/rv64_core_bg.wasm').then((r) => r.arrayBuffer()).then((b) => sha256(new Uint8Array(b)));
  const emulated = o.emulator !== false;
  const bytes = memoryMb * MiB, pages = bytes / 65536 + 1;
  // A published node is read by workers (fetch, decode, checksum), and its
  // guest RAM is restored while kube.wasm downloads and starts.
  const pool = bundle && emulated ? new ObjectPool() : undefined;
  const guest = restoreBase && emulated ? loadGuest(restoreBase) : undefined;
  guest?.catch(() => undefined); // awaited below; not an unhandled rejection meanwhile
  async function loadGuest(base: string) {
    const memory = new WebAssembly.Memory({ initial: pages, maximum: pages, shared: true });
    const smpUrl = new URL('smp.json', base).href;
    const [media, wasmSha256, checkpoint] = await Promise.all([mediaLoaded, coreSha256(), fetch(smpUrl).then((r) => r.json() as Promise<SMPCheckpoint>)]);
    validateCheckpoint(checkpoint, harts, bytes, wasmSha256, { url: media.url, bytes: media.bytes, version: media.version });
    const store = { ...checkpointStore(checkpoint, smpUrl), pool };
    await restoreRam(store, checkpoint.ram, new Uint8Array(memory.buffer, 64, bytes));
    const [control, mail, device, ...cpus] = await Promise.all([checkpoint.control, checkpoint.mail, checkpoint.device, ...checkpoint.cpus].map((ref) => readObject(store, ref)));
    mark('checkpoint loaded');
    return { memory, checkpoint, wasmSha256, control: control!, mail: mail!, device: device!, cpus };
  }
  const k = await loadKubeWasm({
    wasmUrl: o.wasm ?? './dist/kube.wasm',
    wasmObject: bundle && { base: inBundle(bundle.objects), sha256: bundle.kubeWasm.sha256, bytes: bundle.kubeWasm.bytes, encoding: bundle.encoding,
      read: pool && ((b, ref, opts) => pool.read(b, ref, opts)) },
    wasmExecUrl: bundle ? inBundle(`${bundle.objects}${bundle.wasmExec.sha256}.js`) : o.wasmExec ?? './dist/wasm_exec.js',
    // The Go linear memory never shrinks: a soft limit keeps it at ~0.31
    // instead of ~0.37 GiB with a node (twice as many collections).
    env: o.goenv ?? { GOGC: '50', GOMEMLIMIT: '300MiB' },
    onOutput: (fd, text) => { if (o.onLog) o.onLog(fd, text); else if (fd === 2 && !/^[IW]\d/.test(text)) console.warn(text); },
  });
  o.beforeStart?.(k);
  // An emulated node posts its status minutes late at times; with the
  // default 50 s grace the node lifecycle controller marks it Unknown and
  // evicts its pods.
  const controllerManagerArgs = ['--node-monitor-grace-period=5m'];
  let restore: { pki: Record<string, Uint8Array>; etcd: Uint8Array } | undefined;
  let savedTcp: SavedTcp[] = [];
  if (restoreBase) {
    const st = await (await fetch(new URL('kube-state.json', restoreBase))).json() as KubeState;
    savedTcp = st.tcp ?? [];
    // The wrong sequence number draws a challenge ACK, answered with an exact reset.
    for (const port of o.resetPorts ?? []) {
      savedTcp.push({ vlan: 1, local: { ip: ipToNum('10.0.0.1'), port: 6443 }, remote: { ip: ipToNum(NODE_IP), port }, snd: 0, rcv: 0 });
    }
    restore = { pki: Object.fromEntries(Object.entries(st.pki).map(([n, v]) => [n, unb64(v)])), etcd: unb64(st.etcd) };
  }
  await k.api.start({ v: o.v ?? 0, apiserverArgs: o.apiserverArgs ?? [], controllerManagerArgs, restore });
  await k.api.ready();
  mark('apiserver ready');

  const media = await mediaLoaded;
  const disk = { url: media.chunks ? new URL(media.url, mediaUrl).href : media.url, bytes: media.bytes, version: media.version, ...(o.diskCache === false ? { noCache: true } : {}) };
  // A published medium is read by chunk objects (see HTTPDisk.chunks); the
  // checkpoint records only the medium's identity.
  let httpDisk: HTTPDisk = media.chunks ? { ...disk, chunks: media.chunks, encoding: media.encoding } : disk;
  if (!restore) {
    // A restored node already has its Membership (and certificates) in RAM.
    const membership = await k.api.joinMembership(NODE_NAME, NODE_IP);
    const ticket = new TextEncoder().encode(membership);
    if (ticket.length > media.join.bytes) throw new Error('membership does not fit the placeholder');
    const data = new Uint8Array(media.join.bytes).fill(0x20); // JSON allows trailing spaces
    data.set(ticket);
    httpDisk = { ...httpDisk, overlay: [{ offset: media.join.offset, data }] };
  }

  // registry.lab (10.0.0.1/v2/): the site's static registry, where the
  // node's containerd pulls docker.io images (tools/trainer-images).
  const services = createRV64Network(fetchSource(new URL('/mirror/', location.href).href), undefined, {
    source: fetchSource(new URL(o.registry ?? '/registry/', location.href).href),
    onServe: o.onRegistry,
  });
  // The first node keeps 10.0.0.10 (a restored one has it already, without asking again).
  services.dhcp.setFixed(1, '02:44:54:00:00:01', { ip: ipToNum(NODE_IP), prefix: 24, gateway: ipToNum('10.0.0.1'), dns: [ipToNum('10.0.0.1')], domain: 'lab' });
  let conns = 0;
  services.host.listen({ port: 6443, onConn: (c) => { conns++; bridge(k, c, '127.0.0.1:6443'); } });
  // apiserver → kubelet (logs, exec): kube.wasm dials 10.0.0.10:10250, the
  // page opens that connection on the emulated network.
  const listenErr = k.api.listen(`${NODE_IP}:10250`, (g) => queueMicrotask(() => {
    services.host.connect(ipToNum(NODE_IP), 10250, { timeoutMs: 60000 }).then((c) => {
      let open = true;
      g.start((b) => queueMicrotask(() => { if (open) c.write(b); }), () => queueMicrotask(() => { if (open) c.end(); }));
      c.onData((b) => g.write(b));
      c.onEnd(() => g.end());
      c.onClose(() => { open = false; g.close(); });
    }, () => g.close());
  }));
  if (listenErr) throw new Error(`listen ${NODE_IP}:10250: ${listenErr}`);

  const leaseRenewed = async () => {
    const r = await k.api.kubectl(['get', 'lease', NODE_NAME, '-n', 'kube-node-lease', '-o', 'jsonpath={.spec.renewTime}']);
    return Date.parse(r.stdout) || 0;
  };
  const base = {
    k, marks, mark, restored: !!restore, harts, bytes, disk, conns: () => conns, leaseRenewed, services, mediaUrl,
  };
  if (!emulated) {
    mark('emulator skipped');
    return { ...base, emu: () => [], sendConsole() {}, pause: () => Promise.reject(new Error('no emulator')), resume() {}, machine: () => undefined };
  }

  // The emulator, as in rv64/smp-kuberoot.ts, without checkpoints or profiling.
  // A restored node never boots: no kernel or initrd. A booting one hands
  // them to hart 0 (transferred, not copied).
  const [kernel, initrd] = restoreBase ? [undefined, undefined] : await Promise.all(['/rv64/slim-vmlinuz.efi', '/rv64/slim-initrd.cpio']
    .map((u) => fetch(u).then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b))));
  const restored = await guest;
  pool?.dispose();
  const memory = restored?.memory ?? new WebAssembly.Memory({ initial: pages, maximum: pages, shared: true });
  const module = atomicModule(pages), mail = new HartMailboxes(harts).words.buffer as SharedArrayBuffer;
  const control = new SharedArrayBuffer(harts * 64), ctl = new Int32Array(control);
  const generations = sharedTable(bytes / 4096 * 4);
  const granules = sharedTable(granuleTableBytes(memory.buffer.byteLength));
  const snap = new SharedArrayBuffer((2 + 2 * harts) * 4);
  const wasmSha256 = restored?.wasmSha256 ?? await coreSha256();
  let checkpoint: SMPCheckpoint | undefined;
  const initialBlobs: Uint8Array[] = [];
  let initialDevice: Uint8Array | undefined;
  let epoch = performance.timeOrigin + performance.now();
  if (restored) {
    checkpoint = restored.checkpoint;
    new Uint8Array(control).set(restored.control);
    new Uint8Array(mail).set(restored.mail);
    initialBlobs.push(...restored.cpus);
    initialDevice = restored.device;
    // continuous (default) resumes the guest clock where it stopped, so
    // containerd and the kubelet see no jump; the node lifecycle controller
    // times node heartbeats with its own clock. elapsed moves the guest
    // clock forward by the time the checkpoint lay unused.
    epoch = -restoreTimeOffset(checkpoint.ticks, checkpoint.capturedAt, o.clock ?? 'continuous', Date.now(), performance.timeOrigin + performance.now()) / 10000;
  } else {
    for (let h = 0; h < harts; h++) ctl[h * 16] = 1;
  }
  const ceiling = jitCeilingBytes(o.jitBudgetMb ?? null, import.meta.env.VITE_RV64_JIT_BUDGET_MB);
  const hostBudget = Math.min(ceiling, hartBudget(memory.buffer.byteLength + generations.buffer.byteLength + granules.buffer.byteLength, Array(harts).fill(128 * MiB)));
  // One code cache for all harts (blocks are shared between them, least
  // recently used ones evicted).
  const compiler = createSharedCompiler(harts * hostBudget, harts, o.compilePool ?? harts);
  const workers: Worker[] = [];
  services.network.addPort('kube-wasm-node', { mode: 'access' }, (frame) => workers[0]?.postMessage({ frame }));
  const snapshots = new Map<number, HartSnapshot>();
  let captured: (() => void) | undefined;
  const decoder = new TextDecoder();
  const emu: Record<number, { retired: number; jit: number; host: number; ticks: number } & EmuMetrics> = {};
  for (let hart = 0; hart < harts; hart++) {
    const w = new Worker(new URL('../rv64/smp-cpu.worker.ts', import.meta.url), { type: 'module' });
    workers.push(w);
    w.onerror = (e) => o.onError?.(`hart ${hart} worker error: ${e.message}`);
    w.onmessage = ({ data }) => {
      if (data.type === 'net') services.network.receive('kube-wasm-node', data.frame);
      else if (data.type === 'metrics') {
        // Emulator speed per hart: millions of guest instructions per host
        // second, the share run by compiled blocks, and guest vs host time.
        const prev = emu[data.hart];
        const now = { retired: Number(data.retired), jit: Number(data.jitRetired), host: Number(data.hostMonotonicMs), ticks: Number(data.guestTicks) };
        if (prev) {
          const dt = (now.host - prev.host) / 1000, dr = now.retired - prev.retired;
          emu[data.hart] = { ...now, mips: Math.round(dr / dt / 1e6), jitShare: dr ? Math.round((now.jit - prev.jit) / dr * 100) / 100 : 0,
            clock: Math.round((now.ticks - prev.ticks) / 1e7 / dt * 100) / 100, compiled: data.compiled };
        } else emu[data.hart] = now;
      }
      else if (data.type === 'snapshot') {
        snapshots.set(data.hart, data);
        if (snapshots.size === harts) captured?.();
      }
      else if (data.type === 'error') o.onError?.(`hart ${hart}: ${data.error}`);
      else if (data.type === 'console') {
        const text = decoder.decode(data.bytes).replace(/\r/g, '');
        if (text.includes('RV64_KUBEWASM_JOIN')) mark('membership read');
        if (text.includes('RV64_KUBEWASM_IMAGE busybox.tar')) mark('busybox image loaded');
        if (text.includes('RV64_KUBEWASM_IMAGE_FAILED')) mark('image import failed');
        if (text.includes('RV64_KUBEWASM_IMAGES')) mark('images loaded');
        o.onConsole?.(text);
      }
    };
    const compilerPort = compiler.connect(hart);
    w.postMessage({
      initialRestore: checkpoint ? { blob: initialBlobs[hart], deviceBlob: hart === 0 ? initialDevice : undefined } : undefined,
      snap, compilerPort, hostBudget, hart, harts, bytes, memory, module, mail, control, generations, granules, epoch, httpDisk,
      guestProfile: 0, guestProfileDeferred: false, guestProfileTaskCommOffset: 0,
      kernel: hart ? undefined : kernel, initrd: hart ? undefined : initrd,
      cmdline: 'earlycon=sbi console=hvc0 nokaslr initcall_blacklist=jent_mod_init kuberoot.root=PARTLABEL=KUBEROOT-MEDIA:/kuberoot/rootfs.squashfs kuberoot.verbose kuberoot.profile=emulator rv64.epoch=' + Math.floor(Date.now() / 1000),
    }, hart === 0 && kernel && initrd ? [compilerPort, kernel.buffer, initrd.buffer] : [compilerPort]);
  }
  mark('emulator started');
  const sendConsole = (text: string) => workers[0]?.postMessage({ input: new TextEncoder().encode(text) });
  if (checkpoint) {
    // Checkpoints taken before the zero file was removed keep it in /run, a
    // tmpfs: up to half of the guest's RAM. Free it; its pages are zero.
    // The continuous clock resumes the guest's wall time where the capture
    // left it, hours or days ago: certificates the tab signs now would be
    // "not yet valid" for the node, and every timestamp it reports would lag.
    // Step the wall clock to the host's; the monotonic clock, which timers
    // and timeouts use, is left alone. Console input sent before the harts
    // have restored their device state is lost with it, so send this (and
    // the zero file's removal) once they run, and once more later.
    const afterRestore = () => sendConsole(
      'busybox rm -f /run/kubewasm-zero; ' +
      `busybox date -u -s @${Math.floor(Date.now() / 1000)} >/dev/null\n`);
    setTimeout(afterRestore, 2000);
    setTimeout(afterRestore, 20_000);
  }
  if (savedTcp.length) {
    // Without this the restored kubelet waits on connections whose far end
    // is gone and sends nothing that would reveal it (measured: no
    // heartbeat in 10 minutes, ESTABLISHED sockets in netstat).
    setTimeout(() => {
      for (const c of savedTcp) services.host.resetPeer(c.vlan, c.local, c.remote, c.snd, c.rcv);
      mark(`reset ${savedTcp.length} saved connections`);
    }, 1000);
  }
  const restoredHeartbeat = restore ? await leaseRenewed() : Infinity;

  // Watch the node; approve kubelet serving certificates (they are not
  // approved automatically) so that logs and exec can reach the kubelet.
  const maintain = async () => {
    const nodes = await k.api.kubectl(['get', 'nodes', '-o', 'jsonpath={range .items[*]}{.metadata.name}={.status.conditions[?(@.type=="Ready")].status}{"\\n"}{end}']);
    if (nodes.stdout.includes(NODE_NAME)) mark('node registered');
    if (nodes.stdout.includes(`${NODE_NAME}=True`)) mark('node Ready');
    // The restored store already says Ready: wait for the kubelet to renew
    // its node lease (its heartbeat; the Ready condition's timestamp only
    // moves with status reports, every 5 minutes). With the continuous
    // clock the guest's timestamps lag, so compare with the saved lease.
    if (restore && !('fresh heartbeat' in marks) && await leaseRenewed() > restoredHeartbeat) mark('fresh heartbeat');
    const csrs = await k.api.kubectl(['get', 'csr', '-o', 'jsonpath={range .items[?(@.spec.signerName=="kubernetes.io/kubelet-serving")]}{.metadata.name}{" "}{.status.certificate}{"\\n"}{end}']);
    for (const line of csrs.stdout.split('\n')) {
      const [name, cert] = line.split(' ');
      if (name && !cert) await k.api.kubectl(['certificate', 'approve', name]);
    }
  };
  void (async () => {
    for (;;) {
      try { await maintain(); } catch (e) { o.onError?.(`maintenance: ${String(e)}`); }
      await new Promise((r) => setTimeout(r, 5000));
    }
  })();

  return {
    ...base,
    emu: () => Object.values(emu).map(({ mips, jitShare, clock, compiled }) => ({ mips, jitShare, clock, compiled })),
    sendConsole,
    async pause() {
      snapshots.clear();
      const sv = new Int32Array(snap);
      const done = new Promise<void>((resolve) => { captured = resolve; });
      Atomics.store(sv, 0, 1);
      workers.forEach((w) => w.postMessage({ snapshot: 1 }));
      await done;
      return new Map(snapshots);
    },
    resume() { Atomics.store(new Int32Array(snap), 1, 1); },
    machine: () => ({
      memory, control, mail, wasmSha256,
      tcp: () => services.host.connections().map((c) => ({ vlan: c.vlan, local: c.local, remote: c.remote, ...c.sequence })),
    }),
  };
}

/** Forwards one guest TCP connection into kube.wasm. */
function bridge(k: Loaded, c: TcpConn, target: string) {
  let open = true;
  // Go calls these from inside its own call into JavaScript: act on them
  // later, so that nothing they trigger enters the Go program meanwhile.
  const g = k.api.connect(target, (b) => queueMicrotask(() => { if (open) c.write(b); }), () => queueMicrotask(() => { if (open) c.end(); }));
  c.onData((b) => g.write(b));
  c.onEnd(() => g.end());
  c.onClose(() => { open = false; g.close(); });
}

export const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };
export const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
