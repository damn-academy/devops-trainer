// E5 integration against both real API servers. Shapes: Cozystack v1.8.0
// packages/apps/{vm-disk,vm-instance}; phases/columns: golden 07-vm.txt.
// COZYSTACK_KW=/w/e5/web/public/cozystack-kw npx vitest run tests/cozystack-vm-e5.test.ts
import { existsSync, readFileSync } from 'node:fs';
import vm from 'node:vm';
import { afterAll, describe, expect, it } from 'vitest';
import type { Bundle } from '../src/engine/cozystack-kw/helm';
import type { CozystackTab } from '../src/engine/cozystack-kw/platform';
import type { Obj } from '../src/engine/cozystack-kw/client';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-vm-e5');

const DIR = process.env.COZYSTACK_KW ?? '';
const enabled = !!DIR && ['kube.wasm', 'wasm_exec.js', 'cozy.wasm', 'cozystack-bundle.json'].every((f) => existsSync(`${DIR}/${f}`));
const NS = 'tenant-academy';
const app = (plural: string, name = '') => `/apis/apps.cozystack.io/v1alpha1/namespaces/${NS}/${plural}${name ? `/${name}` : ''}`;
const kv = (plural: string, name = 'vm-instance-billing') => `/apis/kubevirt.io/v1/namespaces/${NS}/${plural}/${name}`;
const dv = (name: string) => `/apis/cdi.kubevirt.io/v1beta1/namespaces/${NS}/datavolumes/vm-disk-${name}`;
const ready = (o: Obj | undefined) => o?.status?.conditions?.some((c: Obj) => c.type === 'Ready' && c.status === 'True');

describe.skipIf(!enabled)('E5: virtual machine application lifecycle', () => {
  let tab: CozystackTab;
  const log: string[] = [];
  afterAll(() => { tab?.stop(); console.log(log.join('\n')); });
  async function until<T>(label: string, read: () => Promise<T | false | undefined>, timeout = 180_000): Promise<T> {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const result = await read();
      if (result) return result;
      await new Promise((r) => setTimeout(r, 400));
    }
    throw new Error(`Timed out: ${label}`);
  }
  async function create(plural: string, kind: string, name: string, spec: Obj) {
    for (let i = 0; ; i++) {
      try { return await tab.client.create(app(plural), { apiVersion: 'apps.cozystack.io/v1alpha1', kind, metadata: { name, namespace: NS }, spec }); }
      catch (error) {
        const e = error as { status?: number; body?: string };
        if (i >= 20 || e.status !== 404 || !/namespaces/.test(e.body ?? '')) throw error;
        await new Promise((r) => setTimeout(r, 1000));
      }
    }
  }
  async function disk(name: string, spec: Obj) {
    await create('vmdisks', 'VMDisk', name, { storage: '20Gi', storageClass: 'replicated', ...spec });
    return until(`disk ${name} succeeded`, async () => { const d = await tab.client.getOr(dv(name)); return d?.status?.phase === 'Succeeded' && d; });
  }

  it('boots the platform and tenant', async () => {
    vm.runInThisContext(readFileSync(`${DIR}/wasm_exec.js`, 'utf8'));
    const [kubeModule, cozyModule] = await Promise.all(['kube', 'cozy'].map((s) => WebAssembly.compile(readFileSync(`${DIR}/${s}.wasm`))));
    const { bootCozystack } = await import('../src/engine/cozystack-kw/platform');
    tab = await bootCozystack({ kube: { wasmUrl: '', wasmModule: kubeModule, wasmExecUrl: '' }, cozy: cozyModule, bundle: JSON.parse(readFileSync(`${DIR}/cozystack-bundle.json`, 'utf8')) as Bundle, stepMs: 200, onLog: (s) => log.push(s) });
    await until('root tenant ready', async () => ready(await tab.client.getOr('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants/root')));
    await tab.client.create('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants', { apiVersion: 'apps.cozystack.io/v1alpha1', kind: 'Tenant', metadata: { name: 'academy', namespace: 'tenant-root' }, spec: {} });
    await until('academy Ready', async () => ready(await tab.client.getOr('/apis/apps.cozystack.io/v1alpha1/namespaces/tenant-root/tenants/academy')));
  }, 300_000);

  it('imports the default image, blank, HTTP, clone and optical disks', async () => {
    const image = await disk('system', { source: { image: { name: 'ubuntu-24.04' } } });
    expect(image.spec.source.pvc).toEqual({ namespace: 'cozy-public', name: 'vm-default-images-ubuntu-24.04' });
    const blank = await disk('data', { storage: '3Gi' });
    expect(blank.spec.source.blank).toEqual({});
    const http = await disk('http', { storage: '1Gi', source: { http: { url: 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img' } } });
    expect(http.spec.source.http.url).toContain('cirros-0.6.3');
    expect(http.status.progress).toBe('100.0%');
    const clone = await disk('clone', { source: { disk: { name: 'system' } } });
    expect(clone.spec.source.pvc).toEqual({ namespace: NS, name: 'vm-disk-system' });
    const optical = await disk('install', { optical: true, source: { http: { url: 'https://example.org/install.iso' } } });
    expect(optical.metadata.annotations['vm-disk.cozystack.io/optical']).toBe('true');
    const columns = await tab.kubectl(['get', 'datavolumes.cdi.kubevirt.io', '-n', NS]);
    expect(columns.code, columns.stderr).toBe(0);
    expect(columns.stdout).toMatch(/PHASE\s+PROGRESS\s+RESTARTS\s+AGE/);
    expect(columns.stdout).toMatch(/vm-disk-http\s+Succeeded\s+100.0%/);
  }, 900_000);

  it('attaches ordered disks, cloud-init and SSH keys, and exposes the requested ports', async () => {
    const userData = '#cloud-config\nusers:\n  - name: learner\n    plain_text_passwd: lab-password\n    lock_passwd: false\nwrite_files:\n  - path: /srv/index.html\n    content: hello-from-billing\nruncmd:\n  - [sh, -c, "touch /tmp/cloud-init-ran"]\n';
    await create('vminstances', 'VMInstance', 'billing', {
      runStrategy: 'Always', instanceType: 'u1.small', instanceProfile: 'ubuntu',
      disks: [{ name: 'system', bus: 'virtio' }, { name: 'data', bus: 'sata' }, { name: 'install', bus: 'sata' }],
      cloudInit: userData, cloudInitSeed: 'e5-first-boot', sshKeys: ['ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAINdamAGCsQq31Uv+08lkBzoO4XLz2qYjJa8CGmj3B1Ea learner'],
      external: true, externalPorts: [22, 8080],
    });
    const vmi = await until('VMI Running', async () => { const v = await tab.client.getOr(kv('virtualmachineinstances')); return v?.status?.phase === 'Running' && ready(v) && v; }, 300_000);
    const disks = vmi.spec.domain.devices.disks;
    expect(disks.slice(0, 3).map((d: Obj) => d.name)).toEqual(['disk-system', 'disk-data', 'disk-install']);
    expect(disks[0].disk.bus).toBe('virtio');
    expect(disks[1].disk.bus).toBe('sata');
    expect(disks[2].cdrom.bus).toBe('sata');
    expect(vmi.spec.domain.memory.guest).toBe('2Gi');
    const secret = await tab.client.get(`/api/v1/namespaces/${NS}/secrets/vm-instance-billing-cloud-init`);
    expect(Buffer.from(secret.data.userdata, 'base64').toString()).toBe(userData);
    const ssh = await tab.client.get(`/api/v1/namespaces/${NS}/secrets/vm-instance-billing-ssh-keys`);
    expect(Buffer.from(ssh.data.key0, 'base64').toString()).toBe('ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAINdamAGCsQq31Uv+08lkBzoO4XLz2qYjJa8CGmj3B1Ea learner');
    expect(vmi.spec.accessCredentials[0].sshPublicKey.source.secret.secretName).toBe('vm-instance-billing-ssh-keys');
    const service = await tab.client.get(`/api/v1/namespaces/${NS}/services/vm-instance-billing`);
    expect(service.spec.type).toBe('LoadBalancer');
    expect(service.spec.ports.map((p: Obj) => p.port)).toEqual([22, 8080]);
    // E2's MetalLB model gives the external Service one address of the tenant pool.
    await until('LoadBalancer address', async () => (await tab.client.get(`/api/v1/namespaces/${NS}/services/vm-instance-billing`)).status?.loadBalancer?.ingress?.length === 1);
  }, 400_000);

  it('keeps the VMI identity on migration and live resize, and restarts for a new seed', async () => {
    const before = await tab.client.get(kv('virtualmachineinstances'));
    const node = before.status.nodeName;
    // KubeVirt v1.9.0 evacuates a node for the taint kubevirt.io/drain:NoSchedule, not for a cordon (p35 Рафаэль).
    expect((await tab.kubectl(['taint', 'nodes', node, 'kubevirt.io/drain=draining:NoSchedule'])).code).toBe(0);
    const migrated = await until('live migration', async () => { const v = await tab.client.get(kv('virtualmachineinstances')); return v.status.nodeName !== node && v.status.migrationState?.completed && v; });
    expect(migrated.metadata.uid).toBe(before.metadata.uid);
    expect(migrated.status.interfaces[0].ipAddress).toBe(before.status.interfaces[0].ipAddress);
    expect((await tab.kubectl(['taint', 'nodes', node, 'kubevirt.io/drain-'])).code).toBe(0);
    await tab.client.merge(app('vminstances', 'billing'), { spec: { instanceType: 'u1.medium' } });
    await until('live memory resize', async () => (await tab.client.get(kv('virtualmachineinstances'))).spec.domain.memory.guest === '4Gi');
    await tab.client.merge(app('vminstances', 'billing'), { spec: { cloudInitSeed: 'e5-new-seed' } });
    await until('RestartRequired condition', async () => { const v = await tab.client.get(kv('virtualmachines')); return v.status.conditions?.some((c: Obj) => c.type === 'RestartRequired' && c.status === 'True'); });
    const old = await tab.client.get(kv('virtualmachineinstances'));
    expect(old.metadata.uid).toBe(before.metadata.uid);
    expect(old.spec.domain.memory.guest).toBe('4Gi');
    await tab.client.merge(app('vminstances', 'billing'), { spec: { runStrategy: 'Halted' } });
    await until('VM stopped', async () => !(await tab.client.getOr(kv('virtualmachineinstances'))));
    await tab.client.merge(app('vminstances', 'billing'), { spec: { runStrategy: 'Always' } });
    const restarted = await until('VM restarted', async () => { const v = await tab.client.getOr(kv('virtualmachineinstances')); return v?.status?.phase === 'Running' && ready(v) && v; }, 300_000);
    expect(restarted.metadata.uid).not.toBe(before.metadata.uid);
    expect(restarted.spec.domain.memory.guest).toBe('4Gi');
    expect((await tab.client.get(kv('virtualmachines'))).status.conditions.some((c: Obj) => c.type === 'RestartRequired' && c.status === 'True')).toBe(false);
  }, 600_000);
  // goldens/1.8.0/live-2026-12-17/claim2-vm-memory-growth.txt: memory grows and shrinks live by a workload-update
  // migration while it stays between the boot size and maxGuest (four times the boot size); with no room for the
  // target pod the migration waits in Scheduling; below 1Gi or above maxGuest the VM gets RestartRequired. The
  // guest has no virtio_mem, so status.memory.guestCurrent stays at the boot size.
  it('resizes memory live between the boot size and maxGuest, and waits in Scheduling without room', async () => {
    const restartMessage = async () => ((await tab.client.get(kv('virtualmachines'))).status.conditions ?? []).find((c: Obj) => c.type === 'RestartRequired' && c.status === 'True')?.message as string | undefined;
    const migrations = async () => ((await tab.client.get(`/apis/kubevirt.io/v1/namespaces/${NS}/virtualmachineinstancemigrations`)).items ?? []) as Obj[];
    const setType = (instanceType: string) => tab.client.merge(app('vminstances', 'billing'), { spec: { instanceType } });
    // Boot the machine with u1.micro (1Gi), as on the stand: maxGuest is then 4Gi.
    await tab.client.merge(app('vminstances', 'billing'), { spec: { runStrategy: 'Halted' } });
    await until('VM stopped', async () => !(await tab.client.getOr(kv('virtualmachineinstances'))));
    await tab.client.merge(app('vminstances', 'billing'), { spec: { instanceType: 'u1.micro', runStrategy: 'Always' } });
    const booted = await until('VM booted with u1.micro', async () => { const v = await tab.client.getOr(kv('virtualmachineinstances')); return v?.status?.phase === 'Running' && ready(v) && v.spec.domain.memory.guest === '1Gi' && v; }, 300_000);
    expect(booted.spec.domain.memory).toMatchObject({ guest: '1Gi', maxGuest: '4Gi' });
    expect(booted.status.memory).toMatchObject({ guestAtBoot: '1Gi', guestCurrent: '1Gi', guestRequested: '1Gi' });
    const node = booted.status.nodeName;
    const others = (await tab.client.get('/api/v1/nodes')).items.map((n: Obj) => n.metadata.name).filter((n: string) => n !== node);
    for (const n of others) expect((await tab.kubectl(['cordon', n])).code).toBe(0);
    const before = (await migrations()).length;
    await setType('u1.medium');
    const waiting = await until('migration waits in Scheduling', async () => (await migrations()).find((m) => m.metadata.name.startsWith('kubevirt-workload-update-') && m.status?.phase === 'Scheduling'));
    await until('migrationTargetPodUnschedulable event', async () => ((await tab.client.get(`/api/v1/namespaces/${NS}/events`)).items ?? []).some((e: Obj) => e.reason === 'migrationTargetPodUnschedulable' && e.involvedObject?.name === waiting.metadata.name && e.message === `Migration target pod for VMI [${NS}/vm-instance-billing] is currently unschedulable.`));
    const stuck = await tab.client.get(kv('virtualmachineinstances'));
    expect(stuck.status.nodeName).toBe(node);
    expect(stuck.status.memory.guestCurrent).toBe('1Gi');
    expect(await restartMessage()).toBeUndefined();
    for (const n of others) expect((await tab.kubectl(['uncordon', n])).code).toBe(0);
    const grown = await until('grown by migration', async () => { const v = await tab.client.get(kv('virtualmachineinstances')); return v.status.nodeName !== node && v.status.migrationState?.completed && v.spec.domain.memory.guest === '4Gi' && v; });
    expect(grown.metadata.uid).toBe(booted.metadata.uid);
    expect(grown.status.memory).toMatchObject({ guestAtBoot: '1Gi', guestCurrent: '1Gi', guestRequested: '4Gi' });
    expect((await migrations()).find((m) => m.metadata.name === waiting.metadata.name)?.status?.phase).toBe('Succeeded');
    await setType('u1.small');
    await until('shrunk by migration', async () => { const v = await tab.client.get(kv('virtualmachineinstances')); return v.spec.domain.memory.guest === '2Gi' && v.status.migrationState?.completed && (await migrations()).filter((m) => m.status?.phase === 'Succeeded').length >= before + 2 && v; });
    expect(await restartMessage()).toBeUndefined();
    await setType('u1.nano');
    expect(await until('below 1Gi needs a restart', restartMessage)).toBe('memory hotplug not supported, Memory hotplug is only available for VMs with at least 1Gi of guest memory');
    expect((await tab.client.get(kv('virtualmachineinstances'))).spec.domain.memory.guest).toBe('2Gi');
    await setType('u1.small');
    await until('RestartRequired gone', async () => (await restartMessage()) === undefined);
    await setType('u1.large');
    expect(await until('above maxGuest needs a restart', restartMessage)).toBe('memory hotplug not supported, Guest memory is greater than the configured maxGuest memory');
    expect((await tab.client.get(kv('virtualmachineinstances'))).spec.domain.memory.guest).toBe('2Gi');
  }, 600_000);
  // Review round 23.12.2026, ПРА-11/1: a disk ordered on the class local stays Pending; deleted
  // and ordered again on replicated under the same name, it must import, not wait for the old
  // handler that held the name for five minutes.
  it('imports a disk ordered again on another class after the first order was deleted', async () => {
    const url = 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img';
    await create('vmdisks', 'VMDisk', 'again', { storage: '1Gi', storageClass: 'local', source: { http: { url } } });
    await until('first order pending', async () => (await tab.client.getOr(dv('again')))?.metadata?.uid);
    await new Promise((r) => setTimeout(r, 3000));
    await tab.client.del(app('vmdisks', 'again'));
    await until('first DataVolume gone', async () => !(await tab.client.getOr(dv('again'))), 120_000);
    await create('vmdisks', 'VMDisk', 'again', { storage: '1Gi', storageClass: 'replicated', source: { http: { url } } });
    const d = await until('second order succeeded', async () => { const x = await tab.client.getOr(dv('again')); return x?.status?.phase === 'Succeeded' && x; }, 120_000);
    expect(d.spec.storage?.storageClassName ?? d.spec.pvc?.storageClassName).toBe('replicated');
  }, 300_000);
});
