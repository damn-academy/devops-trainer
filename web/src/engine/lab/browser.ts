// The browser provider (design/13-lab-contract.md): a lab spec's machines as
// v86 machines of the lab images on the page's switch (engine/v86/lab.ts).
// Alpine machines boot lab-node (lab-deep when they need the container kit),
// installer machines lab-installer; ports and addresses come from the spec's
// network cards. A network with `outside` gets the outside host at 10.0.0.1
// (engine/labhost/outside.ts). Nothing leaves the tab.

import type { LabSpec, LabSpecMachine } from '../../core/lab-spec';
import type { ProfileId } from '../v86/profiles';
import type { V86Lab } from '../v86/lab';
import type { V86Machine } from '../v86/machine';
import type { LabMachine, LabProvider, LabSession } from './provider';

type Snapshot = Awaited<ReturnType<V86Machine['snapshot']>>;

function asLabMachine(m: V86Machine): LabMachine {
  return {
    name: m.id,
    get bootFrom() {
      return m.bootFrom;
    },
    exec: (cmd) => m.exec(cmd),
    facts: (scopes) => m.facts(scopes),
    watchPredicates: (p) => m.watchPredicates(p),
    watchPaths: (p) => m.watchPaths(p),
    on: (fn) => m.on(fn),
    onOutput: (fn) => m.onOutput(fn),
    async mountTerminal(el, o) {
      const { mountConsole } = await import('../v86/console');
      return mountConsole(el, m, o);
    },
  };
}

/** The v86 profile a spec machine boots. */
export function browserProfile(m: LabSpecMachine): ProfileId {
  if (m.os === 'installer') return 'lab-installer';
  if (m.needs?.kubelet) return m.needs.controlPlane ? 'lab-kube-api' : 'lab-kube';
  return m.needs?.containers ? 'lab-deep' : 'lab-node';
}

export const browserProvider: LabProvider = {
  id: 'browser',
  async supports(spec: LabSpec) {
    if (spec.cluster) return 'a Kubernetes cluster of machines does not fit in a tab';
    if (spec.machines.some((m) => m.os === 'ubuntu')) return 'the tab runs Alpine machines, not Ubuntu';
    if (spec.machines.some((m) => m.arch === 'riscv64')) return 'the v86 lab runs x86 machines; riscv64 machines run in the rv64 engine';
    // The x86 toolchain image (lab-asm) needs packages the locked v3.24 set no longer gets from the mirror.
    if (spec.machines.some((m) => m.needs?.toolchain)) return 'the v86 lab has no toolchain image yet';
    return true;
  },
  async start(spec, o) {
    const progress = o.progress ?? (() => {});
    const { V86Lab } = await import('../v86/lab');
    const lab: V86Lab = new V86Lab({
      nodes: spec.machines.map((m) => {
        const nic = m.nics?.[0];
        return {
          name: m.name,
          profile: browserProfile(m),
          ip: nic?.address,
          dhcp: nic?.dhcp,
          mac: nic?.mac,
          gateway: nic?.gateway,
          port: nic?.port,
          memoryMB: m.memoryMB,
          disks: m.needs?.disks,
          stateKey: o.fresh ? undefined : `lab-${o.key}-${m.name}`,
        };
      }),
    });
    let unplugOutside: (() => void) | undefined;
    if (spec.networks?.some((n) => n.outside)) {
      const { attachOutside } = await import('../labhost/outside');
      unplugOutside = attachOutside(lab.switch);
    }
    const machines = new Map<string, LabMachine>();
    const snaps = new Map<string, Snapshot>();
    const attach = (name: string) => {
      if (!machines.has(name) && lab.nodes.has(name)) machines.set(name, asLabMachine(lab.machine(name)));
      return machines.get(name);
    };
    progress({ phase: 'boot', machine: spec.machines[0]?.name });
    try {
      await lab.start((name) => {
        attach(name);
        const next = spec.machines[spec.machines.findIndex((m) => m.name === name) + 1];
        if (next) progress({ phase: 'boot', machine: next.name });
      });
      for (const m of spec.machines) {
        const vm = lab.machine(m.name);
        attach(m.name);
        if (!vm.resumed) {
          for (const [i, cmd] of (m.setup ?? []).entries()) {
            progress({ phase: 'setup', machine: m.name, detail: `${i + 1}/${m.setup!.length}` });
            await lab.exec(m.name, cmd);
          }
        }
        // A machine restored from a learner's saved state skipped setup, and
        // what the kernel keeps only while running is not in old saves.
        if (vm.bootFrom === 'image') for (const cmd of m.everyStart ?? []) await lab.exec(m.name, cmd);
        if (vm.bootFrom === 'image') snaps.set(m.name, await vm.snapshot());
      }
    } catch (e) {
      unplugOutside?.();
      lab.dispose();
      throw e;
    }
    progress({ phase: 'ready' });
    const session: LabSession = {
      provider: 'browser',
      machine: (name) => attach(name) ?? (() => { throw new Error(`no machine ${name}`); })(),
      addresses: () => Object.fromEntries(spec.machines.map((m, i) => [m.name, (m.nics?.[0]?.address ?? `10.0.0.${11 + i}/24`).replace(/\/\d+$/, '')])),
      async reset() {
        for (const m of spec.machines) {
          const vm = lab.machine(m.name);
          const snap = snaps.get(m.name);
          if (vm.bootFrom === 'disk' || !snap) return m.name;
          // The snapshot of a resumed machine is the learner's saved state, not the start of the exercise:
          // such a machine boots fresh, gets the setup again, and later resets return to that.
          if (vm.resumed) {
            if (!(await vm.restoreFresh())) return m.name;
            for (const cmd of m.setup ?? []) await lab.exec(m.name, cmd);
            for (const cmd of m.everyStart ?? []) await lab.exec(m.name, cmd);
            snaps.set(m.name, await vm.snapshot());
            continue;
          }
          await vm.restore(snap);
        }
        await lab.persist();
      },
      persist: () => lab.persist(),
      async destroy() {
        unplugOutside?.();
        lab.dispose();
      },
      dispose() {
        unplugOutside?.();
        void lab.persist().finally(() => lab.dispose());
      },
    };
    return session;
  },
};
