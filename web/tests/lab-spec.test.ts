// The lab contract (design/13-lab-contract.md): existing lesson and exam
// descriptions map to one backend-neutral spec without being rewritten.

import { describe, expect, it } from 'vitest';
import { needsVM, specProblems, wireSpec } from '../src/core/lab-spec';
import { DISK_LAB, INSTALL_LAB, WEB_LAB } from '../src/blocks/linux/reallab/labs';
import { labSpecOf as linuxSpec } from '../src/blocks/linux/reallab/spec';
import { vlanLab } from '../src/blocks/networks/reallab/labs';
import { labSpecOf as netSpec } from '../src/blocks/networks/reallab/spec';
import { labSpecOfExam } from '../src/app/real/spec';
import type { RealLab } from '../src/core/types';

describe('lab spec', () => {
  it('maps a linux.lab lab to Alpine machines on one network at the tab’s addresses', () => {
    const s = linuxSpec(WEB_LAB, 'linux.web');
    expect(specProblems(s)).toEqual([]);
    expect(s.machines.map((m) => [m.name, m.os, m.nics?.[0].address, m.nics?.[0].mac])).toEqual([
      ['web', 'alpine', '10.0.0.11/24', '02:64:74:00:00:01'],
      ['client', 'alpine', '10.0.0.12/24', '02:64:74:00:00:02'],
    ]);
    expect(s.machines.some(needsVM)).toBe(false);
  });

  it('says which labs need more than a container', () => {
    expect(linuxSpec(DISK_LAB, 'd').machines.some(needsVM)).toBe(true);
    expect(linuxSpec(INSTALL_LAB, 'i').machines[0].os).toBe('installer');
  });

  it('keeps switch ports: access VLANs and a trunk with its tagged VLANs', () => {
    const s = netSpec(vlanLab);
    expect(specProblems(s)).toEqual([]);
    expect(s.machines.map((m) => m.nics?.[0].port)).toEqual([
      { mode: 'access', vlan: 10 },
      { mode: 'access', vlan: 20 },
      { mode: 'trunk', vlan: 1, vlans: [10, 20] },
    ]);
    expect(JSON.stringify(wireSpec(s))).not.toContain('role');
  });

  it('maps an exam on real machines to Ubuntu machines, and a Kubernetes collector to a kubeadm cluster', () => {
    const host: RealLab = { track: 't', order: { ru: '', en: '' }, machines: [{ id: 'app-01', role: { ru: '', en: '' }, collect: [] }] } as unknown as RealLab;
    const s = labSpecOfExam(host, 'linux.exam.disk');
    expect(s.machines[0]).toMatchObject({ name: 'app-01', os: 'ubuntu' });
    expect(s.cluster).toBeUndefined();
    const k8s = labSpecOfExam({ ...host, collector: { name: 'trainer-check.sh', text: '' } } as RealLab, 'k8s-2.exam');
    expect(k8s.cluster).toMatchObject({ flavour: 'kubeadm', nodes: 3 });
  });
});
