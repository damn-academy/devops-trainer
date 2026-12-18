import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/engine/cozystack-kw/vm/runtime', () => ({
  guestFacts: () => ({ backend: 'stopped', loggedIn: false, commands: [], listeningPorts: [], curlReached: false }),
}));
import { vmFact } from '../src/engine/cozystack-kw/vm/facts';

const vmi = {
  metadata: { name: 'vm-instance-billing', namespace: 'tenant-academy', uid: 'a', annotations: { 'kubevirt.io/cluster-instancetype-name': 'u1.small' } },
  spec: {
    domain: { devices: { disks: [{ name: 'root', disk: { bus: 'virtio' } }, { name: 'data', disk: { bus: 'sata' } }, { name: 'seed', cdrom: { bus: 'sata' } }, { name: 'cloudinit', disk: { bus: 'virtio' } }] } },
    volumes: [{ name: 'root', dataVolume: { name: 'vm-disk-root' } }, { name: 'data', persistentVolumeClaim: { claimName: 'vm-disk-data' } }, { name: 'seed', dataVolume: { name: 'vm-disk-seed' } }, { name: 'cloudinit', cloudInitNoCloud: { userData: '#cloud-config' } }],
  },
  status: { phase: 'Running', nodeName: 'srv2', conditions: [{ type: 'Ready', status: 'True' }] },
};
const dv = (name: string, size: string, ns = 'tenant-academy') => ({ metadata: { name: `vm-disk-${name}`, namespace: ns }, spec: { storage: { resources: { requests: { storage: size } } } } });

describe('E5 VM lab evidence', () => {
  it('keeps disk order, excludes cloud-init media and scopes disk sizes to the tenant', () => {
    const f = vmFact(vmi, undefined, [dv('root', '99Gi', 'tenant-other'), dv('root', '20Gi'), dv('data', '5Gi'), dv('seed', '1Gi')], []);
    expect(f.disks).toEqual([
      { name: 'root', size: '20Gi', bus: 'virtio', optical: false },
      { name: 'data', size: '5Gi', bus: 'sata', optical: false },
      { name: 'seed', size: '1Gi', bus: 'sata', optical: true },
    ]);
    expect(f.guest).toEqual({ backend: 'stopped', loggedIn: false, commands: [], listeningPorts: [], curlReached: false });
  });

  it('distinguishes pending instance changes and exposes only assigned external addresses', () => {
    const vm = { spec: { instancetype: { name: 'u1.medium' } }, status: { conditions: [{ type: 'RestartRequired', status: 'True' }] } };
    const svc = { metadata: { name: 'vm-instance-billing', namespace: 'tenant-academy' }, spec: { type: 'LoadBalancer', ports: [{ port: 80, targetPort: 8080 }] } };
    const f = vmFact(vmi, vm, [], [svc], { migrations: 1, nodes: ['srv1', 'srv2'], interrupted: false });
    expect(f).toMatchObject({ instanceType: 'u1.small', requestedInstanceType: 'u1.medium', restartRequired: true, externalAddress: '', migrations: 1, interrupted: false });
    expect(f.externalPorts).toEqual([{ port: 80, targetPort: 8080, protocol: 'TCP' }]);
    expect(vmFact(vmi, vm, [], [{ ...svc, status: { loadBalancer: { ingress: [{ ip: '192.0.2.40' }] } } }]).externalAddress).toBe('192.0.2.40');
    expect(vmFact(vmi, vm, [], [{ ...svc, spec: { ...svc.spec, type: 'ClusterIP' } }]).externalPorts).toEqual([]);
  });

  // goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt: after a live grow the VMI asks for the new size,
  // while a guest without virtio_mem (CirrOS) keeps the memory it booted with.
  it('reports the memory the VMI asks for apart from the memory the guest has', () => {
    const grown = { ...vmi, spec: { ...vmi.spec, domain: { ...vmi.spec.domain, memory: { guest: '4Gi', maxGuest: '8Gi' } } }, status: { ...vmi.status, memory: { guestAtBoot: '2Gi', guestCurrent: '2Gi', guestRequested: '4Gi' } } };
    expect(vmFact(grown, undefined, [], [])).toMatchObject({ memoryRequested: '4Gi', memoryCurrent: '2Gi', memoryAtBoot: '2Gi' });
  });

  it('reports expanded PVC capacity rather than the immutable import size', () => {
    const pvc = { metadata: { name: 'vm-disk-data', namespace: 'tenant-academy' }, spec: { resources: { requests: { storage: '8Gi' } } }, status: { capacity: { storage: '8Gi' } } };
    expect(vmFact(vmi, undefined, [dv('data', '5Gi')], [], undefined, [pvc]).disks?.[1].size).toBe('8Gi');
  });
});
