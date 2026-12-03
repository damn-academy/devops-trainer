// The company's servers as lab providers (design/13-lab-contract.md): the
// server lab's gateway runs a spec on its Kubernetes (pods, fixed-address
// networks over VXLAN) or on Linux servers whose agents registered with it.
// The page sees both alike: machines with root exec, facts collected with
// the v86 scripts, and a terminal over WebSocket.

import type { LabSpec } from '../../core/lab-spec';
import type { LabProvider, LabSession } from '../lab/provider';
import { serverLabConfig, type ServerLab } from './client';
import { ServerMachine } from './machine';

const SETUP_DONE = '/etc/dt/setup-done';

/** A provider on the gateway's backend `kind`; `signIn` returns the lab once the learner is signed in. */
export function serverProvider(kind: 'kubernetes' | 'byo', signIn: () => Promise<ServerLab>): LabProvider {
  return {
    id: kind,
    async supports(spec: LabSpec) {
      if (!(await serverLabConfig())) return 'this site has no server lab';
      if (kind === 'byo' && spec.cluster) return 'a cluster runs in the lab’s Kubernetes, not on registered servers';
      if (kind === 'byo' && spec.machines.some((m) => m.os === 'installer')) return 'installer media boots in the lab’s Kubernetes, not on registered servers';
      // The server's machines do not carry the container kit (lab-deep) or an outside host yet.
      if (spec.machines.some((m) => m.needs?.containers)) return 'the container kit (lab-deep) runs only in the browser lab for now';
      if (spec.machines.some((m) => m.needs?.kubelet)) return 'the Kubernetes node kit (lab-kube) runs only in the browser lab for now';
      if (spec.networks?.some((n) => n.outside)) return 'the outside host at 10.0.0.1 exists only in the browser lab for now';
      return true;
    },
    async start(spec, o) {
      const progress = o.progress ?? (() => {});
      const lab = await signIn();
      progress({ phase: 'create' });
      const first = await lab.space(o.fresh ? `${o.key}/fresh-${Date.now()}` : o.key, spec, kind);
      const space = await lab.ready(first.id, (s) => progress({ phase: 'create', detail: s.machines.map((m) => `${m.name} ${m.ready ? '✓' : '…'}`).join(', ') }));
      const machines = new Map(space.machines.map((m) => [m.name, new ServerMachine(lab, space.id, m.name, m.bootFrom)]));
      // Setup runs once per machine: a returning learner finds the machines as they left them.
      for (const m of spec.machines) {
        const sm = machines.get(m.name);
        if (!sm || !m.setup?.length || sm.bootFrom === 'disk') continue;
        if ((await sm.exec(`test -e ${SETUP_DONE}`)).exit === 0) continue;
        for (const [i, cmd] of m.setup.entries()) {
          progress({ phase: 'setup', machine: m.name, detail: `${i + 1}/${m.setup.length}` });
          await sm.exec(cmd);
        }
        await sm.exec(`mkdir -p /etc/dt && touch ${SETUP_DONE}`);
      }
      progress({ phase: 'ready' });
      const session: LabSession = {
        provider: kind,
        machine(name) {
          const m = machines.get(name);
          if (!m) throw new Error(`no machine ${name} in the space`);
          return m;
        },
        addresses: () =>
          Object.fromEntries(spec.machines.map((m) => [m.name, m.nics?.[0]?.address?.replace(/\/\d+$/, '') ?? space.machines.find((x) => x.name === m.name)?.ip ?? ''])),
        async reset() {
          return 'the machines on the server are not reset: close the space and start it again';
        },
        async persist() {},
        async destroy() {
          await lab.remove(space.id);
        },
        dispose() {},
      };
      return session;
    },
  };
}
