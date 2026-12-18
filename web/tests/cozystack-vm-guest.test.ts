import { describe, expect, it } from 'vitest';
import { cloudInitScript } from '../src/engine/cozystack-kw/vm/cloud-init';
import { guestFacts, guestMemory, guestSizeMi, openVmConsole } from '../src/engine/cozystack-kw/vm/runtime';
import { startExtensions } from '../src/engine/cozystack-kw/ext';
import type { Kube } from '../src/engine/cozystack-kw/client';

describe('C1 guest cloud-config', () => {
  it('keeps Kubernetes decimal and binary quantities in guest device sizes', () => {
    expect(guestSizeMi('20Gi')).toBe(20480);
    expect(guestSizeMi('20G')).toBe(20000000000 / 1048576);
    expect(guestSizeMi('20e9')).toBe(20000000000 / 1048576);
    expect(guestSizeMi('1024')).toBe(1 / 1024);
  });
  it('creates real Linux users, passwords and SSH authorized_keys', () => {
    const script = cloudInitScript(`users:
- name: learner
  plain_text_passwd: "p'ass"
  ssh_authorized_keys: [ssh-ed25519 AAAA learner]
  sudo: ALL=(ALL) NOPASSWD:ALL
`, ['ssh-ed25519 BBBB injected']);
    expect(script).toContain('adduser -D -s /bin/bash');
    expect(script).toContain('chpasswd');
    expect(script).toContain('/home/learner/.ssh/authorized_keys');
    expect(script).toContain('ssh-ed25519 AAAA learner\nssh-ed25519 BBBB injected');
    expect(script).toContain('/etc/sudoers.d/learner');
  });
  it('writes and chmods files before runcmd without running commands in the host', () => {
    const script = cloudInitScript(`write_files:
- path: /srv/www/index.html
  content: "hello $(id)"
  permissions: "0644"
runcmd:
- [busybox, httpd, -p, "8080", -h, /srv/www]
- echo ready > /tmp/ready
`);
    expect(script).toContain("'hello $(id)'");
    expect(script).toContain("chmod '0644' '/srv/www/index.html'");
    expect(script.indexOf('hello $(id)')).toBeLessThan(script.indexOf("'busybox' 'httpd'"));
    expect(script).toContain("sh -c 'echo ready > /tmp/ready'");
    expect(script).toContain('/var/lib/cloud/instance/boot-finished');
  });
  it('preserves shell userdata and rejects invalid user names and file paths', () => {
    const shell = '#!/bin/sh\necho ready > /tmp/ready\n';
    expect(cloudInitScript(shell)).toContain(shell);
    expect(cloudInitScript(shell)).toContain('chmod 700 /var/lib/cloud/instance/user-data.txt');
    expect(() => cloudInitScript('users: [{name: "bad;name"}]')).toThrow('Invalid cloud-init user name');
    expect(() => cloudInitScript('write_files: [{path: relative}]')).toThrow('absolute path');
  });
});

describe('C1 guest lifecycle without browser assets', () => {
  it('closes all serial sessions when KubeVirt deletes the running VMI', async () => {
    let event: ((type: 'DELETED', object: unknown) => void) | undefined;
    const emulators = startExtensions({ client: { informer: (_path: string, fn: typeof event) => { event = fn; return () => {}; } } as unknown as Kube, kubectl: async () => ({ code: 0, stdout: '', stderr: '' }), log: () => {} });
    const vmi = { metadata: { namespace: 'tenant-guest-test', name: 'vm-instance-deleted', uid: 'guest-deleted' }, status: { phase: 'Running' } };
    const serial = await openVmConsole({ client: {} as Kube }, vmi);
    let closed = 0;
    serial.onClose(() => { closed++; });
    serial.start();
    event?.('DELETED', vmi);
    expect(serial.done).toBe(true);
    expect(closed).toBe(1);
    serial.close();
    expect(closed).toBe(1);
    for (const e of emulators) e.stop();
  });
  it('opens an explicit fallback and never reports v86 login or listening without a guest', async () => {
    const vmi = { metadata: { namespace: 'tenant-guest-test', name: 'vm-instance-fallback', uid: 'guest-fallback' }, status: { phase: 'Running' } };
    let user = '';
    const serial = await openVmConsole({ client: {} as Kube }, vmi, u => { user = u; });
    expect(serial.start()).toContain('CirrOS');
    serial.key('\r'); serial.key('cirros\r'); serial.key('gocubsgo\r');
    expect(user).toBe('cirros');
    expect(guestFacts('tenant-guest-test', 'vm-instance-fallback')).toEqual({ backend: 'fallback', loggedIn: false, commands: [], listeningPorts: [], curlReached: false });
    serial.key('\x1d');
    expect(serial.done).toBe(true);
    serial.close();
  });
});

// goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt: CirrOS has no virtio_mem, so its MemTotal stays at
// the boot size after KubeVirt grows the VMI live; the console of the tab's guest shows that size.
describe('guest memory after a live resize', () => {
  it('uses the memory the guest has, not the memory the VMI asks for', () => {
    const vmi = { spec: { domain: { memory: { guest: '4Gi', maxGuest: '8Gi' } } }, status: { memory: { guestAtBoot: '2Gi', guestCurrent: '2Gi', guestRequested: '4Gi' } } };
    expect(guestMemory(vmi)).toBe('2Gi');
    expect(guestMemory({ spec: { domain: { memory: { guest: '2Gi' } } } })).toBe('2Gi');
  });
});
