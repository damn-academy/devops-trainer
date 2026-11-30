// More worker nodes for the real cluster in the tab. The first node is
// restored from the published checkpoint (node-engine.ts); every further one
// boots the same medium in its own RV64 emulator, on the same emulated
// network, with its own MAC (kinit names the node after its last three
// bytes: kuberoot-000002…), a fixed DHCP lease (10.0.0.11…) and a
// Membership of its own laid over the medium's join placeholder, so it joins
// the tab's control plane as a new node. kuberoot-node routes the pod
// subnets between the nodes.
//
// The emulator start mirrors the boot path of startNodeEngine; it is kept
// apart so that the first node's engine stays as it is.

import type { HTTPDisk } from '../rv64/block';
import type { Encoding } from '../rv64/objects';
import { sharedTable, atomicModule, HartMailboxes, granuleTableBytes } from '../rv64/smp';
import { createSharedCompiler } from '../rv64/shared-compiler';
import { hartBudget, jitCeilingBytes, MiB } from '../rv64/host-memory';
import { ipToNum } from '../labhost/wire';
import type { NodeEngine } from './node-engine';

interface Media { url: string; bytes: number; version: string; join: { offset: number; bytes: number }; chunks?: string[]; encoding?: Encoding }

export interface ExtraNode {
  name: string;
  ip: string;
  /** Guest RAM, bytes. */
  bytes: number;
  marks: Record<string, number>;
  /** The last 32 KB the node printed on its console. */
  console(): string;
  /** Stops the emulator (the node goes NotReady, as a powered-off machine). */
  stop(): void;
  /** Holds every hart at the snapshot barrier: the node is off until power(true). */
  power(on: boolean): Promise<void>;
  readonly on: boolean;
}

/** The n-th node (n ≥ 2): name, address and MAC. */
export function nodeIdentity(n: number) {
  const hex = n.toString(16).padStart(6, '0');
  return { name: `kuberoot-${hex}`, ip: `10.0.0.${9 + n}`, mac: `02:44:54:${hex.slice(0, 2)}:${hex.slice(2, 4)}:${hex.slice(4, 6)}` };
}

export async function startExtraNode(engine: NodeEngine, n: number, o: { memoryMb?: number; harts?: number; onMark?(name: string, ms: number): void; onError?(text: string): void } = {}): Promise<ExtraNode> {
  const { name, ip, mac } = nodeIdentity(n);
  const harts = o.harts ?? 2;
  const bytes = (o.memoryMb ?? 1024) * MiB, pages = bytes / 65536 + 1;
  const t0 = performance.now();
  const marks: Record<string, number> = {};
  const mark = (m: string) => { if (!(m in marks)) { marks[m] = Math.round(performance.now() - t0); o.onMark?.(m, marks[m]); } };
  const { k, services, mediaUrl } = engine;

  services.dhcp.setFixed(1, mac, { ip: ipToNum(ip), prefix: 24, gateway: ipToNum('10.0.0.1'), dns: [ipToNum('10.0.0.1')], domain: 'lab' });
  // apiserver → this kubelet (logs, exec), as for the first node.
  const listenErr = k.api.listen(`${ip}:10250`, (g) => queueMicrotask(() => {
    services.host.connect(ipToNum(ip), 10250, { timeoutMs: 60000 }).then((c) => {
      let open = true;
      g.start((b) => queueMicrotask(() => { if (open) c.write(b); }), () => queueMicrotask(() => { if (open) c.end(); }));
      c.onData((b) => g.write(b));
      c.onEnd(() => g.end());
      c.onClose(() => { open = false; g.close(); });
    }, () => g.close());
  }));
  if (listenErr) throw new Error(`listen ${ip}:10250: ${listenErr}`);

  const media = await (await fetch(mediaUrl)).json() as Media;
  const membership = new TextEncoder().encode(await k.api.joinMembership(name, ip));
  if (membership.length > media.join.bytes) throw new Error('membership does not fit the placeholder');
  const join = new Uint8Array(media.join.bytes).fill(0x20);
  join.set(membership);
  const disk = { url: media.chunks ? new URL(media.url, mediaUrl).href : media.url, bytes: media.bytes, version: media.version };
  const httpDisk: HTTPDisk = { ...(media.chunks ? { ...disk, chunks: media.chunks, encoding: media.encoding } : disk), overlay: [{ offset: media.join.offset, data: join }] };

  const [kernel, initrd] = await Promise.all(['/rv64/slim-vmlinuz.efi', '/rv64/slim-initrd.cpio'].map((u) => fetch(u).then((r) => r.arrayBuffer()).then((b) => new Uint8Array(b))));
  const memory = new WebAssembly.Memory({ initial: pages, maximum: pages, shared: true });
  const module = atomicModule(pages), mail = new HartMailboxes(harts).words.buffer as SharedArrayBuffer;
  const control = new SharedArrayBuffer(harts * 64), ctl = new Int32Array(control);
  for (let h = 0; h < harts; h++) ctl[h * 16] = 1;
  const generations = sharedTable(bytes / 4096 * 4);
  const granules = sharedTable(granuleTableBytes(memory.buffer.byteLength));
  const snap = new SharedArrayBuffer((2 + 2 * harts) * 4);
  const ceiling = jitCeilingBytes(null, import.meta.env.VITE_RV64_JIT_BUDGET_MB);
  const hostBudget = Math.min(ceiling, hartBudget(memory.buffer.byteLength + generations.buffer.byteLength + granules.buffer.byteLength, Array(harts).fill(128 * MiB)));
  const compiler = createSharedCompiler(harts * hostBudget, harts, harts);
  const workers: Worker[] = [];
  const port = `kube-wasm-node-${n}`;
  services.network.addPort(port, { mode: 'access' }, (frame) => workers[0]?.postMessage({ frame }));
  const decoder = new TextDecoder();
  let log = '';
  // Power off: the harts stop at the snapshot barrier (epoch e) until resumed.
  const sv = new Int32Array(snap);
  const held = new Set<number>();
  let heldAll: (() => void) | undefined, epoch = 0, on = true;
  const macBytes = new Uint8Array(mac.split(':').map((x) => parseInt(x, 16)));
  for (let hart = 0; hart < harts; hart++) {
    const w = new Worker(new URL('../rv64/smp-cpu.worker.ts', import.meta.url), { type: 'module' });
    workers.push(w);
    w.onerror = (e) => o.onError?.(`${name} hart ${hart} worker error: ${e.message}`);
    w.onmessage = ({ data }) => {
      if (data.type === 'net') services.network.receive(port, data.frame);
      else if (data.type === 'snapshot') { held.add(data.hart); if (held.size === harts) heldAll?.(); }
      else if (data.type === 'error') o.onError?.(`${name} hart ${hart}: ${data.error}`);
      else if (data.type === 'console') {
        const text = decoder.decode(data.bytes).replace(/\r/g, '');
        log = (log + text).slice(-32768);
        if (text.includes('RV64_KUBEWASM_JOIN')) mark('membership read');
        if (text.includes('RV64_KUBEWASM_IMAGES')) mark('images loaded');
      }
    };
    const compilerPort = compiler.connect(hart);
    w.postMessage({
      snap, compilerPort, hostBudget, hart, harts, bytes, memory, module, mail, control, generations, granules, epoch: performance.timeOrigin + performance.now(), httpDisk,
      guestProfile: 0, guestProfileDeferred: false, guestProfileTaskCommOffset: 0, mac: hart === 0 ? macBytes : undefined,
      kernel: hart ? undefined : kernel, initrd: hart ? undefined : initrd,
      cmdline: 'earlycon=sbi console=hvc0 nokaslr initcall_blacklist=jent_mod_init kuberoot.root=PARTLABEL=KUBEROOT-MEDIA:/kuberoot/rootfs.squashfs kuberoot.verbose kuberoot.profile=emulator rv64.epoch=' + Math.floor(Date.now() / 1000),
    }, hart === 0 ? [compilerPort, kernel.buffer, initrd.buffer] : [compilerPort]);
  }
  mark('emulator started');
  return {
    name, ip, bytes, marks, console: () => log, stop: () => { for (const w of workers) w.terminate(); },
    get on() { return on; },
    async power(want: boolean) {
      if (want === on) return;
      if (!want) {
        held.clear();
        const done = new Promise<void>((r) => { heldAll = r; });
        Atomics.store(sv, 0, ++epoch);
        for (const w of workers) w.postMessage({ snapshot: epoch });
        await done;
        on = false;
      } else {
        Atomics.store(sv, 1, epoch);
        on = true;
      }
    },
  };
}
