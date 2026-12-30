// A machine on a `local` volume stays with its node (r03 ЭКС/4, coordinator's list for mods-a):
// the class is LINSTOR with allowRemoteVolumeAccess "false" (v1.8 install/cozystack/platform.md:437–446),
// so when the node is drained the machine is not started on another node. The emulator gives the
// volume a PV pinned to the node the scheduler chose (nodes.ts), and the real kube-scheduler of
// kube.wasm keeps the new launcher pod off the other nodes. One lab per process, under the lock:
//
//   COZYSTACK_KW=/w/kw flock /w/heavy.lock nice -n 10 npx vitest run tests/cozystack-c2-modsa-local-e2e.test.ts --maxWorkers=1

import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { enabled, harness } from './cozystack-c1-labs-harness';
import { hardTimeout } from './heavy-timeout';

hardTimeout('cozystack-c2-modsa-local-e2e');

describe.skipIf(!enabled)('c2.local-volume', () => {
  const h = harness('c2.local-volume');
  beforeAll(() => h.boot(), 300_000);
  afterAll(() => h.stop());
  it('does not start a machine on a local volume on another node after a drain', async () => {
    await h.start('c2.drain-vms');
    h.as('platform-admin');
    h.home.files['pinned.yaml'] = `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata: {name: pinned, namespace: tenant-root}
spec:
  source: {http: {url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img}}
  storage: 1Gi
  storageClass: local
---
apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata: {name: pinned, namespace: tenant-root}
spec: {runStrategy: Always, instanceType: u1.small, instanceProfile: cirros, disks: [{name: pinned}]}
`;
    expect((await h.run('kubectl apply -f pinned.yaml')).out).toContain('vminstance.apps.cozystack.io/pinned created');
    const nodeOf = async () => (await h.run("kubectl get vmi -n tenant-root vm-instance-pinned -o jsonpath='{.status.phase} {.status.nodeName}'")).out.trim();
    try {
      await h.until('pinned runs', async () => /^Running srv\d$/.test(await nodeOf()), 600_000);
    } catch (e) {
      for (const c of ['kubectl get vmdisk,vminstance,dv,pvc,vm,vmi -n tenant-root -o wide', 'kubectl get pods -n tenant-root -o wide', 'kubectl get pv -o wide', 'kubectl get events -n tenant-root --sort-by=.lastTimestamp', 'kubectl get hr -n tenant-root']) console.log(`$ ${c}\n${(await h.run(c)).out}`);
      throw e;
    }
    const node = (await nodeOf()).split(' ')[1];
    const vmi = (await h.run('kubectl get vmi -n tenant-root vm-instance-pinned -o wide')).out;
    console.log(vmi);
    const drain = await h.run(`kubectl drain ${node} --ignore-daemonsets --delete-emptydir-data --timeout=60s`);
    console.log(drain.out);
    // Two minutes after the drain the machine has not come up on another node.
    const deadline = Date.now() + 120_000;
    while (Date.now() < deadline) {
      const pods = (await h.run('kubectl get pods -n tenant-root -l vm.kubevirt.io/name=vm-instance-pinned -o wide')).out;
      for (const line of pods.split('\n').filter((l) => /\sRunning\s/.test(l))) expect(line, pods).toContain(node);
      await new Promise((r) => setTimeout(r, 5000));
    }
    console.log((await h.run('kubectl get pods -n tenant-root -l vm.kubevirt.io/name=vm-instance-pinned -o wide')).out);
    console.log((await h.run('kubectl get vmi -n tenant-root -o wide')).out);
  }, 1_800_000);
});
