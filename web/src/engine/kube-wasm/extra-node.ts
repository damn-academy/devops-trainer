// More worker nodes for the real cluster in the tab. The first node is
// restored from the published checkpoint (node-engine.ts); every further one
// boots the same medium in its own RV64 emulator, on the same emulated
// network, with its own MAC (kinit names the node after its last three
// bytes: kuberoot-000002…), a fixed DHCP lease (10.0.0.11…) and a
// Membership of its own laid over the medium's join placeholder, so it joins
// the tab's control plane as a new node. kuberoot-node routes the pod
// subnets between the nodes.
//
// Its harts start as the first node's do (harts.ts).

import type { HTTPDisk } from '../rv64/block';
import type { Encoding } from '../rv64/objects';
import { MiB } from '../rv64/host-memory';
import { fetchBootFiles, startHarts } from './harts';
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
  const bytes = (o.memoryMb ?? 1024) * MiB;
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

  const [kernel, initrd] = await fetchBootFiles();
  const decoder = new TextDecoder();
  let log = '';
  // Power off: the harts stop at the snapshot barrier (epoch e) until resumed.
  const held = new Set<number>();
  let heldAll: (() => void) | undefined, epoch = 0, on = true;
  const macBytes = new Uint8Array(mac.split(':').map((x) => parseInt(x, 16)));
  const { workers, snap } = startHarts({
    harts, bytes, services, port: `kube-wasm-node-${n}`, httpDisk, epoch: performance.timeOrigin + performance.now(),
    boot: { kernel, initrd, mac: macBytes },
    onError: (text) => o.onError?.(`${name} ${text}`),
    onMessage: (data, hart) => {
      if (data.type === 'snapshot') { held.add(data.hart as number); if (held.size === harts) heldAll?.(); }
      else if (data.type === 'error') o.onError?.(`${name} hart ${hart}: ${data.error}`);
      else if (data.type === 'console') {
        const text = decoder.decode(data.bytes as Uint8Array).replace(/\r/g, '');
        log = (log + text).slice(-32768);
        if (text.includes('RV64_KUBEWASM_JOIN')) mark('membership read');
        if (text.includes('RV64_KUBEWASM_IMAGES')) mark('images loaded');
      }
    },
  });
  const sv = new Int32Array(snap);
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
