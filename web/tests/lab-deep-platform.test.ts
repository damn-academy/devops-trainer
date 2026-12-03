// The lab-deep machine on the page side: how a lesson asks for it, which
// profile and kernel parameters it boots with, that the other profiles keep
// their boot-snapshot keys, and the outside host at 10.0.0.1.
import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/engine/serverlab/client', async (orig) => ({ ...(await orig<object>()), serverLabConfig: async () => ({ url: 'https://lab.example' }) }));
import { labSpecOf, labMemoryMB, type RealLabProps } from '../src/blocks/linux/reallab/spec';
import { needsVM } from '../src/core/lab-spec';
import { browserProfile } from '../src/engine/lab/browser';
import { serverProvider } from '../src/engine/serverlab/provider';
import { LabHost } from '../src/engine/labhost/host';
import { httpRequest } from '../src/engine/labhost/http';
import { attachOutside, outsideBody, OUTSIDE_ADDRESS } from '../src/engine/labhost/outside';
import { ipToNum } from '../src/engine/labhost/wire';
import type { LabManifest } from '../src/engine/v86/assets';
import { imageHash, profileCmdline } from '../src/engine/v86/boot-snapshot';
import { PROFILES } from '../src/engine/v86/profiles';
import { L2Switch } from '../src/engine/v86/switch';

const props: RealLabProps = {
  machines: [{ name: 'host', role: { ru: 'машина', en: 'the machine' }, profile: 'lab-deep' }],
  tasks: [],
  outside: true,
};

const manifest = (deepCmdline?: string): LabManifest =>
  ({
    schema: 'dt.v86-lab-image/v1',
    distro: { name: 'Alpine Linux', release: 'v3.24', arch: 'x86', mirror: '' },
    kernel: { file: 'vmlinuz-virt', version: '6.18', package: 'linux-virt' },
    initrd: { file: 'initramfs-lab' },
    filesBase: 'files/',
    cmdline: 'rw root=host9p rootfstype=9p console=ttyS0',
    store: { files: 0, bytes: 0 },
    profiles: {
      'lab-node': { fsJson: 'lab-node.fs.json', packages: [], world: [], rootBytes: 0, entries: 0 },
      'lab-deep': { fsJson: 'lab-deep.fs.json', packages: [], world: [], rootBytes: 0, entries: 0, ...(deepCmdline ? { cmdline: deepCmdline } : {}) },
    },
    outputs: { 'vmlinuz-virt': { size: 1, sha256: 'k' }, 'initramfs-lab': { size: 1, sha256: 'i' }, 'lab-node.fs.json': { size: 1, sha256: 'n' }, 'lab-deep.fs.json': { size: 1, sha256: 'd' } },
    downloads: [],
  }) as LabManifest;

describe('lab-deep: the machine a lesson asks for', () => {
  it('is a 256 MB Alpine machine with the container kit', () => {
    expect(PROFILES['lab-deep']).toMatchObject({ image: 'alpine', memoryMB: 256, nic: 'virtio', sshd: false });
    expect(labMemoryMB(props)).toBe(256 + 60);
  });

  it('travels in the lab spec as an Alpine machine that needs its own kernel and the container kit, on a network with an outside host', () => {
    const spec = labSpecOf(props, 'deep.test');
    expect(spec.networks).toEqual([{ name: 'lab', cidr: '10.0.0.0/24', outside: true }]);
    expect(spec.machines[0]).toMatchObject({ os: 'alpine', needs: { kernel: true, containers: true } });
    expect(needsVM(spec.machines[0])).toBe(true);
    expect(browserProfile(spec.machines[0])).toBe('lab-deep');
    // Other machines keep their profiles and their specs.
    const plain = labSpecOf({ ...props, outside: undefined, machines: [{ name: 'a', role: props.machines[0].role }] }, 'x');
    expect(plain.networks).toEqual([{ name: 'lab', cidr: '10.0.0.0/24' }]);
    expect(plain.machines[0].needs).toBeUndefined();
    expect(browserProfile(plain.machines[0])).toBe('lab-node');
    expect(browserProfile({ name: 'i', os: 'installer' })).toBe('lab-installer');
  });

  it('is not offered on the server lab, which has neither the kit nor the outside host', async () => {
    const p = serverProvider('kubernetes', async () => { throw new Error('no sign-in'); });
    expect(await p.supports(labSpecOf(props, 'deep.test'))).toMatch(/container kit/);
    expect(await p.supports(labSpecOf({ ...props, machines: [{ name: 'a', role: props.machines[0].role }] }, 'x'))).toMatch(/outside host/);
    expect(await p.supports(labSpecOf({ ...props, outside: undefined, machines: [{ name: 'a', role: props.machines[0].role }] }, 'x'))).toBe(true);
  });
});

describe('lab-deep: kernel parameters and boot-snapshot keys', () => {
  it('adds the profile’s own parameters after the image’s', () => {
    const m = manifest('psi=1');
    expect(profileCmdline(m, 'lab-deep')).toBe('rw root=host9p rootfstype=9p console=ttyS0 psi=1');
    expect(profileCmdline(m, 'lab-node')).toBe('rw root=host9p rootfstype=9p console=ttyS0');
  });

  it('keys a profile’s snapshot by its parameters, and leaves the other profiles’ keys as they were', async () => {
    const withPsi = manifest('psi=1');
    const without = manifest();
    expect(await imageHash(withPsi, 'lab-node.fs.json')).toBe(await imageHash(without, 'lab-node.fs.json'));
    expect(await imageHash(withPsi, 'lab-deep.fs.json')).not.toBe(await imageHash(without, 'lab-deep.fs.json'));
  });
});

describe('the outside host', () => {
  it('owns 10.0.0.1 and answers HTTP with the address the request came from', async () => {
    const sw = new L2Switch();
    const unplug = attachOutside(sw);
    const client = new LabHost({ mac: '02:64:74:00:00:0b' });
    client.addInterface(1, ipToNum('10.0.0.11'), 24);
    client.attach(sw, 'client');
    const r = await httpRequest(client, { ip: OUTSIDE_ADDRESS, port: 80, target: '/' });
    expect(r.status).toBe(200);
    expect(new TextDecoder().decode(r.body)).toBe(outsideBody('10.0.0.11'));
    expect(outsideBody('10.0.0.11')).toBe('hello from outside, you came from 10.0.0.11\n');
    unplug();
    await expect(httpRequest(client, { ip: OUTSIDE_ADDRESS, port: 80, target: '/', timeoutMs: 300 })).rejects.toThrow();
  });
});
