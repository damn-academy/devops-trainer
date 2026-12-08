// A guest `reboot` on the lab machines, on the real emulator. The learner's
// report of 8 December 2026 (lesson linux.ssh-hops): one machine of a
// multi-machine lab, rebooted, ended in `can't run '/sbin/getty': I/O error`.
// Needs `npm run fetch:v86` and `npm run build:lab-image`; heavy, so it runs
// on request (CI, not a laptop):
//
//   V86_REBOOT=1 npx vitest run tests/v86-reboot.test.ts --silent=false

import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import type { LabManifest } from '../src/engine/v86/assets';
import { createHost } from '../src/engine/v86/host';
import { V86Lab } from '../src/engine/v86/lab';
import type { MachineAssets, TransportFactory, V86Machine } from '../src/engine/v86/machine';

const root = fileURLToPath(new URL('..', import.meta.url));
const lab = `${root}public/v86/lab/`;
const enabled = !!process.env.V86_REBOOT && existsSync(`${lab}manifest.json`);

const inProcess: TransportFactory = (onMessage) => {
  const host = createHost((m) => setTimeout(() => onMessage(m), 0));
  return { post: (m) => void host(m), terminate() {} };
};
const cleanup: (() => void)[] = [];
afterAll(() => cleanup.forEach((f) => f()));

function assets(): MachineAssets {
  const manifest = JSON.parse(readFileSync(`${lab}manifest.json`, 'utf8')) as LabManifest;
  const p = manifest.profiles['lab-node'];
  const kernel = p.kernel ?? manifest.kernel;
  const initrd = p.initrd ?? manifest.initrd;
  return {
    wasm: `${root}node_modules/v86/build/v86.wasm`,
    bios: `${root}public/v86/seabios.bin`,
    vgaBios: `${root}public/v86/vgabios.bin`,
    bzimage: `${lab}${kernel.file}`,
    initrd: `${lab}${initrd.file}`,
    fsJson: `${lab}${p.fsJson}`,
    filesBase: `${lab}files/`,
    cmdline: manifest.cmdline,
    kernelSha: 'test',
  };
}

/** Type `reboot` in the learner's terminal and wait until the machine answers commands again. */
async function reboot(name: string, m: V86Machine): Promise<string> {
  let screen = '';
  const off = m.onOutput((t) => (screen += t));
  const t0 = performance.now();
  m.write('reboot\r');
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setInterval(() => {
        if (/can't run|I\/O error|Kernel panic|No bootable device/.test(screen)) {
          clearInterval(timer);
          reject(new Error(`${name} did not come back:\n${screen.slice(-3000)}`));
        } else if (m.phase === 'ready' && /reboot: Restarting system[\s\S]*[#$] (\x1b\[\?2004h)?$/.test(screen)) {
          clearInterval(timer);
          resolve();
        } else if (performance.now() - t0 > 600_000) {
          clearInterval(timer);
          reject(new Error(`${name}: no prompt after the reboot:\n${screen.slice(-3000)}`));
        }
      }, 250);
    });
  } finally {
    off();
  }
  console.log(`  ${name} rebooted in ${Math.round(performance.now() - t0)} ms`);
  return screen;
}

describe.skipIf(!enabled)('reboot in a multi-machine lab', () => {
  it('every machine, cold-booted or cloned from the boot snapshot, reboots to a working shell', async () => {
    const l = new V86Lab({
      transport: inProcess,
      assets: assets(),
      nodes: [
        { name: 'laptop', ip: '10.0.0.11/24' },
        { name: 'bastion', ip: '10.0.0.12/24' },
      ],
    });
    cleanup.push(() => l.dispose());
    const boots = await l.start();
    console.log(`  boots: ${Object.entries(boots).map(([k, b]) => `${k} ${b?.kind} ${b?.ms} ms`).join(', ')}`);
    expect(boots.bastion?.kind).toBe('restored');

    const macs = { laptop: '02:64:74:00:00:01', bastion: '02:64:74:00:00:02' };
    for (const name of ['bastion', 'laptop'] as const) {
      const m = l.machine(name);
      expect((await m.exec(`echo ${name} > /root/before-reboot && sync`)).exit).toBe(0);
      const events: string[] = [];
      const offEv = m.on((ev) => events.push(ev.t));
      await reboot(name, m);
      offEv();
      expect(events).toContain('machine.reboot');
      // The machine is the same machine after the reboot: its name, its address and MAC, the files on its root.
      const r = await m.exec('hostname; ip -4 -o addr show eth0; cat /sys/class/net/eth0/address; cat /root/before-reboot; ls /sbin/getty >/dev/null && echo root-ok');
      expect(r.exit, r.out).toBe(0);
      expect(r.out).toContain(name === 'laptop' ? '10.0.0.11' : '10.0.0.12');
      expect(r.out).toContain(macs[name]);
      expect(r.out.match(new RegExp(`^${name}$`, 'gm'))?.length, r.out).toBe(2);
      expect(r.out).toContain('root-ok');
      // The learner's terminal marks commands again, so goals are checked after a reboot.
      const done = new Promise<number>((resolve) => {
        const off = m.on((ev) => {
          if (ev.t !== 'cmd.done') return;
          off();
          resolve((ev as unknown as { exit: number }).exit);
        });
      });
      m.write('false\r');
      expect(await done).toBe(1);
    }
    // The two machines still reach each other over the switch.
    const ping = await l.exec('laptop', 'ping -c 1 -W 5 bastion');
    expect(ping.exit, ping.out).toBe(0);
  }, 1_800_000);
});
