import { describe, expect, it } from 'vitest';
import { parse, stringify } from 'yaml';
import { diskSource, firmwareUuid, vmChartDocuments } from '../src/engine/cozystack-kw/vm/chart';
import { DEFAULT_VM_IMAGE_COLLECTION } from '../src/engine/cozystack-kw/vm/images';
import { volumeStatuses } from '../src/engine/cozystack-kw/kubevirt';
import type { Kube } from '../src/engine/cozystack-kw/client';

const hr = (values: object) => ({ metadata: { name: 'vm-instance-demo', namespace: 'tenant-academy' }, spec: { values } });
const baseline = () => [{ apiVersion: 'kubevirt.io/v1', kind: 'VirtualMachine', metadata: { name: 'vm-instance-demo' }, spec: { template: { spec: { domain: { devices: {} } } } } }, { apiVersion: 'v1', kind: 'Service', metadata: { name: 'vm-instance-demo' }, spec: { selector: { 'app.kubernetes.io/instance': 'vm-instance-demo' } } }].map(o => stringify(o));
const kube = { getOr: async (path: string) => path.includes('datavolumes/') ? { metadata: { annotations: { 'vm-disk.cozystack.io/optical': String(path.endsWith('iso')) } } } : path.endsWith('/virtualmachineclusterinstancetypes/u1.medium') || path.endsWith('/virtualmachineclusterpreferences/ubuntu') ? { metadata: {} } : undefined } as unknown as Kube;

describe('E5 chart contract (Cozystack v1.8.0 templates)', () => {
  it('rejects unknown effective instance types and profiles and missing sizing', async () => {
    await expect(vmChartDocuments(kube, hr({ instanceType: 'typo' }), 'vm-instance', baseline())).rejects.toThrow('Specified instanceType does not exist in the cluster: typo');
    await expect(vmChartDocuments(kube, hr({ instanceProfile: 'typo' }), 'vm-instance', baseline())).rejects.toThrow('Specified instanceProfile does not exist in the cluster: typo');
    for (const instanceType of ['', null]) await expect(vmChartDocuments(kube, hr({ instanceType }), 'vm-instance', baseline())).rejects.toThrow('Either instanceType or resources');
  });
  it('does not look up a stale type replaced by complete resources or an omitted preference', async () => {
    const out = (await vmChartDocuments(kube, hr({ instanceType: 'stale', instanceProfile: '', resources: { cpu: 2, sockets: 1, memory: '4Gi' } }), 'vm-instance', baseline())).map(d => parse(d));
    expect(out[0].spec.instancetype).toBeUndefined();
    expect(out[0].spec.preference).toBeUndefined();
  });
  it('offers the 16 default image names and 20Gi capacities', () => {
    expect(DEFAULT_VM_IMAGE_COLLECTION).toHaveLength(16);
    expect(DEFAULT_VM_IMAGE_COLLECTION.every(image => image.storage === '20Gi' && image.architecture === 'amd64')).toBe(true);
    expect(DEFAULT_VM_IMAGE_COLLECTION.find(image => image.name === 'ubuntu-24.04')?.url).toBe('https://cloud-images.ubuntu.com/noble/current/noble-server-cloudimg-amd64.img');
  });
  it('assigns bus-specific Linux targets without duplicating vda', () => {
    expect(volumeStatuses({ spec: { volumes: [{ name: 'root' }, { name: 'data' }, { name: 'iso' }], domain: { devices: { disks: [{ name: 'root', disk: { bus: 'virtio' } }, { name: 'data', disk: { bus: 'virtio' } }, { name: 'iso', cdrom: { bus: 'sata' } }] } } } }).map(v => v.target)).toEqual(['vda', 'vdb', 'sda']);
  });
  it('rejects unknown golden images before accepting a release', async () => {
    const empty = { getOr: async () => undefined } as unknown as Kube;
    const release = { metadata: { name: 'vm-disk-bad', namespace: 'tenant-academy' }, spec: { values: { storage: '20Gi', source: { image: { name: 'missing' } } } } };
    await expect(vmChartDocuments(empty, release, 'vm-disk', [stringify({ kind: 'DataVolume', metadata: {}, spec: {} })])).rejects.toThrow('golden image "vm-default-images-missing" not found');
  });
  it('maps image and disk to PVC clone sources and absent source to blank', () => {
    expect(diskSource({ source: { image: { name: 'ubuntu-24.04' } } }, 'tenant-academy')).toEqual({ pvc: { name: 'vm-default-images-ubuntu-24.04', namespace: 'cozy-public' } });
    expect(diskSource({ source: { disk: { name: 'system' } } }, 'tenant-academy')).toEqual({ pvc: { name: 'vm-disk-system', namespace: 'tenant-academy' } });
    expect(diskSource({}, 'tenant-academy')).toEqual({ blank: {} });
    expect(() => diskSource({ source: { http: {}, image: {} } }, 'a')).toThrow('Exactly one type of source');
  });
  it('preserves disk order and bus, attaches optical and user-data, and exposes requested ports', async () => {
    const out = (await vmChartDocuments(kube, hr({ disks: [{ name: 'system' }, { name: 'data', bus: 'scsi' }, { name: 'iso' }], cloudInit: '#cloud-config\npassword: demo', sshKeys: ['ssh-ed25519 example'], cloudInitSeed: 'first', external: true, externalPorts: [22, 8080] }), 'vm-instance', baseline())).map(d => parse(d));
    const vm = out.find(o => o.kind === 'VirtualMachine');
    expect(vm.spec.template.spec.domain.devices.disks).toEqual([{ name: 'disk-system', disk: {}, bootOrder: 1 }, { name: 'disk-data', disk: { bus: 'scsi' }, bootOrder: 2 }, { name: 'disk-iso', cdrom: {}, bootOrder: 3 }, { name: 'cloudinitdisk', disk: {} }]);
    expect(vm.spec.template.spec.volumes[2]).toEqual({ name: 'disk-iso', dataVolume: { name: 'vm-disk-iso' } });
    expect(out.find(o => o.metadata.name.endsWith('-cloud-init')).stringData.userdata).toBe('#cloud-config\npassword: demo\n');
    expect(out.find(o => o.metadata.name.endsWith('-ssh-keys')).stringData.key0).toBe('ssh-ed25519 example');
    expect(out.find(o => o.kind === 'Service').spec).toMatchObject({ type: 'LoadBalancer', ports: [{ port: 22, targetPort: 22 }, { port: 8080, targetPort: 8080 }] });
  });
  it('uses resources in place of instancetype and makes seed an instance identity', async () => {
    const out = (await vmChartDocuments(kube, hr({ resources: { cpu: '2', sockets: '2', memory: '4Gi' }, disks: [] }), 'vm-instance', baseline())).map(d => parse(d));
    expect(out[0].spec.instancetype).toBeUndefined();
    expect(out[0].spec.template.spec.domain.cpu).toEqual({ cores: 2, sockets: 2 });
    const first = await firmwareUuid('tenant-academy', 'vm-instance-demo', 'first');
    expect(first).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-9[a-f0-9]{3}-[a-f0-9]{12}$/);
    expect(await firmwareUuid('tenant-academy', 'vm-instance-demo', 'first')).toBe(first);
    expect(await firmwareUuid('tenant-academy', 'vm-instance-demo', 'second')).not.toBe(first);
  });
});
