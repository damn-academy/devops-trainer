// The switch tap for a lab on the company's servers (design/13-lab-contract.md).
// There the switch is spread over the machines (VXLAN, tools/server-lab
// network.go), so the tap is too: while recording, every machine runs
// tcpdump on its lab card for the frames it sends, the page reads the new
// bytes of each capture and feeds them to the same SwitchTap the tab's
// switch has, as frames entering the switch from that machine's port. The
// line knobs are `tc netem` on the machine's card, the real thing the tab's
// knobs imitate. Checks, the frame list and the .pcap read the tap as usual.

import type { LabSession } from '../../../engine/lab/provider';
import type { L2Switch } from '../../../engine/v86/switch';
import { SwitchTap, type LineParams } from './tap';

const CAP = '/run/dt-capture.pcap';

/** pcap records after the file header: [time (ms), frame bytes]. */
export function pcapRecords(buf: Uint8Array, headerDone: boolean): { frames: { at: number; bytes: Uint8Array }[]; used: number } {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let off = headerDone ? 0 : 24;
  const frames: { at: number; bytes: Uint8Array }[] = [];
  if (!headerDone && buf.length < 24) return { frames, used: 0 };
  for (;;) {
    if (off + 16 > buf.length) break;
    const sec = v.getUint32(off, true);
    const usec = v.getUint32(off + 4, true);
    const len = v.getUint32(off + 8, true);
    if (off + 16 + len > buf.length) break;
    frames.push({ at: sec * 1000 + Math.floor(usec / 1000), bytes: buf.slice(off + 16, off + 16 + len) });
    off += 16 + len;
  }
  return { frames, used: off };
}

export interface ServerTap {
  tap: SwitchTap;
  dispose(): void;
}

export function serverTap(session: LabSession, machines: string[], onFrames: () => void): ServerTap {
  const fake = { receive: (_port: string, _frame: Uint8Array) => [] as string[] } as unknown as L2Switch;
  const tap = new SwitchTap(fake);
  const read = new Map<string, number>();
  let timer = 0;
  let polling = false;
  const poll = async () => {
    if (polling || !tap.capturing) return;
    polling = true;
    try {
      for (const m of machines) {
        const from = read.get(m) ?? 0;
        const r = await session.machine(m).exec(`[ -f ${CAP} ] && tail -c +${from + 1} ${CAP} | base64 | tr -d '\\n'`);
        if (!r.out.trim()) continue;
        const bytes = Uint8Array.from(atob(r.out.trim()), (c) => c.charCodeAt(0));
        const { frames, used } = pcapRecords(bytes, from > 0);
        read.set(m, from + used);
        for (const f of frames) fake.receive(m, f.bytes);
      }
      onFrames();
    } catch {
      /* a machine is busy or restarting: the next poll reads on */
    } finally {
      polling = false;
    }
  };
  const start = tap.start.bind(tap);
  const stop = tap.stop.bind(tap);
  tap.start = () => {
    start();
    read.clear();
    for (const m of machines) void session.machine(m).exec(`pkill -x tcpdump 2>/dev/null; rm -f ${CAP}; (setsid tcpdump -i eth0 -Q out -U -w ${CAP} >/dev/null 2>&1 &)`);
    timer = window.setInterval(() => void poll(), 1500);
  };
  tap.stop = () => {
    stop();
    clearInterval(timer);
    for (const m of machines) void session.machine(m).exec('pkill -x tcpdump 2>/dev/null; true');
  };
  const setLine = tap.setLine.bind(tap);
  tap.setLine = (port: string, p: Partial<LineParams>) => {
    setLine(port, p);
    const l = tap.line(port);
    const cmd = l.lossPct || l.delayMs
      ? `tc qdisc replace dev eth0 root netem${l.delayMs ? ` delay ${l.delayMs}ms` : ''}${l.lossPct ? ` loss ${l.lossPct}%` : ''}`
      : 'tc qdisc del dev eth0 root 2>/dev/null; true';
    void session.machine(port).exec(cmd);
  };
  return {
    tap,
    dispose() {
      clearInterval(timer);
      tap.dispose();
    },
  };
}
