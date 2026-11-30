// The RV64 emulator of one kuberoot node in the tab: its shared guest RAM,
// hart mailboxes and code cache, and one worker per hart on the tab's
// emulated network. The first node (node-engine.ts, booted or restored from
// a checkpoint) and every further node (extra-node.ts, booted) start their
// harts here.

import { sharedTable, atomicModule, HartMailboxes, granuleTableBytes } from '../rv64/smp';
import { createSharedCompiler } from '../rv64/shared-compiler';
import { hartBudget, jitCeilingBytes, MiB } from '../rv64/host-memory';
import type { HTTPDisk } from '../rv64/block';
import type { createRV64Network } from '../rv64/network';

/** The kernel command line of every node: kinit reads the wall clock from rv64.epoch. */
export const nodeCmdline = () =>
  'earlycon=sbi console=hvc0 nokaslr initcall_blacklist=jent_mod_init kuberoot.root=PARTLABEL=KUBEROOT-MEDIA:/kuberoot/rootfs.squashfs kuberoot.verbose kuberoot.profile=emulator rv64.epoch=' + Math.floor(Date.now() / 1000);

/** The slim kernel and initrd a booting node starts from. */
export const fetchBootFiles = () => Promise.all(['/rv64/slim-vmlinuz.efi', '/rv64/slim-initrd.cpio']
  .map((u) => fetch(u).then((r) => {
    // Without this check a missing file (the site's index page) booted as a kernel and the node stayed silent.
    if (!r.ok || r.headers.get('content-type')?.startsWith('text/html')) throw new Error(`${u}: ${r.status}`);
    return r.arrayBuffer();
  }).then((b) => new Uint8Array(b)))) as Promise<[Uint8Array, Uint8Array]>;

export interface HartsOptions {
  harts: number;
  /** Guest RAM, bytes. */
  bytes: number;
  services: ReturnType<typeof createRV64Network>;
  /** The node's port on the emulated switch. */
  port: string;
  httpDisk: HTTPDisk;
  /** Guest clock origin (host ms) handed to the workers. */
  epoch: number;
  /** Guest RAM restored from a checkpoint; a new shared memory otherwise. */
  memory?: WebAssembly.Memory;
  /** A checkpoint's control words, mailboxes and per-hart blobs (hart 0's device state too). */
  restore?: { control: Uint8Array; mail: Uint8Array; cpus: Uint8Array[]; device: Uint8Array };
  /** A booting node: kernel and initrd (handed to hart 0) and the network card's MAC. */
  boot?: { kernel: Uint8Array; initrd: Uint8Array; mac?: Uint8Array };
  jitBudgetMb?: string | null;
  compilePool?: number;
  /** Every message a hart worker posts other than network frames. */
  onMessage(data: { type: string; hart: number; [k: string]: unknown }, hart: number): void;
  onError?(text: string): void;
}

export interface Harts {
  workers: Worker[];
  memory: WebAssembly.Memory;
  control: SharedArrayBuffer;
  mail: SharedArrayBuffer;
  /** Snapshot coordination words: [0] request epoch, [1] resume epoch. */
  snap: SharedArrayBuffer;
  sendConsole(text: string): void;
}

export function startHarts(o: HartsOptions): Harts {
  const { harts, bytes } = o;
  const pages = bytes / 65536 + 1;
  const memory = o.memory ?? new WebAssembly.Memory({ initial: pages, maximum: pages, shared: true });
  const module = atomicModule(pages), mail = new HartMailboxes(harts).words.buffer as SharedArrayBuffer;
  const control = new SharedArrayBuffer(harts * 64), ctl = new Int32Array(control);
  if (o.restore) {
    new Uint8Array(control).set(o.restore.control);
    new Uint8Array(mail).set(o.restore.mail);
  } else {
    for (let h = 0; h < harts; h++) ctl[h * 16] = 1;
  }
  const generations = sharedTable(bytes / 4096 * 4);
  const granules = sharedTable(granuleTableBytes(memory.buffer.byteLength));
  const snap = new SharedArrayBuffer((2 + 2 * harts) * 4);
  const ceiling = jitCeilingBytes(o.jitBudgetMb ?? null, import.meta.env.VITE_RV64_JIT_BUDGET_MB);
  const hostBudget = Math.min(ceiling, hartBudget(memory.buffer.byteLength + generations.buffer.byteLength + granules.buffer.byteLength, Array(harts).fill(128 * MiB)));
  // One code cache for all harts (blocks are shared between them, least
  // recently used ones evicted).
  const compiler = createSharedCompiler(harts * hostBudget, harts, o.compilePool ?? harts);
  const workers: Worker[] = [];
  o.services.network.addPort(o.port, { mode: 'access' }, (frame) => workers[0]?.postMessage({ frame }));
  for (let hart = 0; hart < harts; hart++) {
    const w = new Worker(new URL('../rv64/smp-cpu.worker.ts', import.meta.url), { type: 'module' });
    workers.push(w);
    w.onerror = (e) => o.onError?.(`hart ${hart} worker error: ${e.message}`);
    w.onmessage = ({ data }) => {
      if (data.type === 'net') o.services.network.receive(o.port, data.frame);
      else o.onMessage(data, hart);
    };
    const compilerPort = compiler.connect(hart);
    const boot = hart === 0 ? o.boot : undefined;
    w.postMessage({
      initialRestore: o.restore ? { blob: o.restore.cpus[hart], deviceBlob: hart === 0 ? o.restore.device : undefined } : undefined,
      snap, compilerPort, hostBudget, hart, harts, bytes, memory, module, mail, control, generations, granules, epoch: o.epoch, httpDisk: o.httpDisk,
      guestProfile: 0, guestProfileDeferred: false, guestProfileTaskCommOffset: 0, mac: boot?.mac,
      kernel: boot?.kernel, initrd: boot?.initrd, cmdline: nodeCmdline(),
    }, boot ? [compilerPort, boot.kernel.buffer, boot.initrd.buffer] : [compilerPort]);
  }
  return {
    workers, memory, control, mail, snap,
    sendConsole: (text: string) => workers[0]?.postMessage({ input: new TextEncoder().encode(text) }),
  };
}
