// The Kubernetes node kit on the server lab: a lab-kube machine is offered on
// both backends, and the page gives a machine that lacks the kit the
// gateway's install script before the lesson's setup.

import { execFileSync } from 'node:child_process';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/engine/serverlab/client', async (orig) => ({ ...(await orig<object>()), serverLabConfig: async () => ({ url: 'https://lab.example/' }) }));
import { labSpecOf, type RealLabProps } from '../src/blocks/linux/reallab/spec';
import type { ExecResult, ServerLab } from '../src/engine/serverlab/client';
import { kubeKitCommand, serverProvider } from '../src/engine/serverlab/provider';

const role = { ru: 'узел', en: 'the node' };
const SETUP = ['/usr/libexec/dt/lab-kube-setup >/dev/null 2>&1; true', 'lab-api up >/dev/null 2>&1; true'];
const props = (profile: 'lab-kube' | 'lab-kube-api'): RealLabProps => ({ machines: [{ name: 'node', role, profile, memoryMB: 768, setup: SETUP }], tasks: [] });

function fakeLab(calls: { cmd: string; timeout?: number }[], answer: (cmd: string) => ExecResult = () => ({ out: '', err: '', exit: 1 })): ServerLab {
  return {
    space: async () => ({ id: 'dsl-x', machines: [] }),
    ready: async () => ({ id: 'dsl-x', machines: [{ name: 'node', ready: true, ip: '10.244.0.9', phase: 'Running' }] }),
    exec: async (_id: string, _m: string, cmd: string, _stdin?: string, timeout?: number) => {
      calls.push({ cmd, timeout });
      return cmd.includes('/agent/kit/') || cmd.startsWith('cd ') || cmd.startsWith('mkdir') ? { out: '', err: '', exit: 0 } : answer(cmd);
    },
    remove: async () => {},
  } as unknown as ServerLab;
}

describe('lab-kube on the server lab', () => {
  it('is offered on the lab’s Kubernetes and on registered servers', async () => {
    for (const kind of ['kubernetes', 'byo'] as const) {
      const p = serverProvider(kind, async () => {
        throw new Error('no sign-in');
      });
      expect(await p.supports(labSpecOf(props('lab-kube'), 'deep.m02'))).toBe(true);
      expect(await p.supports(labSpecOf(props('lab-kube-api'), 'deep.m02'))).toBe(true);
    }
  });

  it('travels as an Alpine machine with its own kernel and the node kit', () => {
    const spec = labSpecOf(props('lab-kube-api'), 'deep.m02');
    expect(spec.machines[0]).toMatchObject({ os: 'alpine', memoryMB: 768, needs: { kernel: true, kubelet: true, controlPlane: true } });
  });

  it('installs the kit from the gateway only where it is missing, with the control plane when asked', () => {
    const plain = kubeKitCommand('https://lab.example/', { needs: { kubelet: true } });
    expect(plain).toMatch(/^test -x \/usr\/libexec\/dt\/lab-kube-setup \|\| \{/);
    expect(plain).toContain(`'https://lab.example/agent/kit/lab-kube/install.sh'`);
    expect(plain).toContain(`LAB_KIT_GW='https://lab.example' sh /tmp/lab-kube-install; }`);
    expect(kubeKitCommand('https://lab.example', { needs: { kubelet: true, controlPlane: true } })).toMatch(/sh \/tmp\/lab-kube-install api; \}$/);
    // The command is valid sh.
    execFileSync('sh', ['-n', '-c', plain]);
  });

  it('runs the kit before the lesson’s setup and stops when it fails', async () => {
    const calls: { cmd: string; timeout?: number }[] = [];
    const p = serverProvider('byo', async () => fakeLab(calls));
    const spec = labSpecOf(props('lab-kube-api'), 'deep.m02');
    await p.start(spec, { key: 'deep.m02' });
    const kit = calls.findIndex((c) => c.cmd.includes('/agent/kit/lab-kube/install.sh'));
    const setup = calls.findIndex((c) => c.cmd.includes('lab-kube-setup >/dev/null'));
    expect(kit).toBeGreaterThanOrEqual(0);
    expect(calls[kit].cmd).toMatch(/ api; \}$/);
    expect(calls[kit].timeout).toBe(300);
    expect(setup).toBeGreaterThan(kit);

    const failing = {
      ...fakeLab([]),
      exec: async (_id: string, _m: string, cmd: string) =>
        cmd.includes('/agent/kit/') ? { out: '', err: 'lab-kube: the node kit needs Alpine Linux (apk)\n', exit: 2 } : { out: '', err: '', exit: 1 },
    } as unknown as ServerLab;
    await expect(serverProvider('byo', async () => failing).start(spec, { key: 'k' })).rejects.toThrow(/did not install on node: lab-kube: the node kit needs Alpine Linux/);
  });
});
