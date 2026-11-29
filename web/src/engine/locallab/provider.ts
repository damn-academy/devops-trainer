// dtlab as a lab provider (design/13-lab-contract.md). The local lab runs on
// the learner's computer and starts its machines itself (`dtlab up`), so the
// page does not create them; it finds the running lab, maps the spec's
// machines to its VMs and runs an exam's collector there through dtlab's API.
// Terminals stay in the learner's own terminal (`dtlab ssh <vm>`).

import type { LabSpec } from '../../core/lab-spec';
import type { LabMachine, LabProvider, LabSession } from '../lab/provider';
import { collectFacts, detectLab, LAB_VM_ADDR, vmForMachine, type LabStatus } from './client';

function unsupported(what: string): never {
  throw new Error(`dtlab ${what}: use \`dtlab ssh <vm>\` in your terminal`);
}

/** A session over a running dtlab; `vmOf` names the VM an exam machine plays, when the exam says. */
export function dtlabSession(status: LabStatus, vmOf: Record<string, string | undefined> = {}): LabSession {
  const machine = (name: string): LabMachine => {
    const vm = vmForMachine(name, status, vmOf[name]);
    if (!vm) throw new Error(`the running dtlab has no VM for ${name}`);
    return {
      name,
      bootFrom: 'image',
      exec: () => unsupported('runs no commands for the page'),
      facts: () => unsupported('gives facts through exam collectors only'),
      watchPredicates() {},
      watchPaths() {},
      on: () => () => {},
      mountTerminal: () => unsupported('has no terminal on the page'),
      collect: (r) => collectFacts({ vm, nonce: r.nonce, machine: r.machine, track: r.track, script: r.script, args: r.args }),
    };
  };
  return {
    provider: 'dtlab',
    machine,
    addresses: () => Object.fromEntries(status.vms.map((v) => [v.name, v.ip || LAB_VM_ADDR[v.name] || ''])),
    reset: async () => 'run `dtlab destroy` and `dtlab up` for clean machines',
    persist: async () => {},
    destroy: async () => unsupported('is removed with `dtlab destroy`'),
    dispose() {},
  };
}

export const dtlabProvider: LabProvider = {
  id: 'dtlab',
  async supports(spec: LabSpec) {
    if (spec.machines.some((m) => m.os !== 'ubuntu')) return 'dtlab runs Ubuntu machines and kuberoot; Alpine labs run in the tab or on a server';
    return (await detectLab()) ? true : 'no dtlab answers on this computer';
  },
  async start() {
    const status = await detectLab();
    if (!status) throw new Error('no dtlab answers on this computer: run `dtlab up`');
    return dtlabSession(status);
  },
};
