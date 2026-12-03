// Module 6 of Kubernetes Deep Dive: storage in kube-lite, driven through the
// terminal as a learner would. Texts are those of the pinned upstream
// versions (kubernetes v1.37, csi-driver-host-path v1.19.0,
// external-provisioner v6.4, external-resizer v2.3, external-snapshotter v8.7.1).

import { describe, it, expect } from 'vitest';
import { createTerminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine } from '../src/engine/terminal/shell';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import kubeModule from '../src/engine/kube-lite/module';
import { k8sState } from '../src/engine/kube-lite/state';
import { clusterFacts } from '../src/engine/kube-lite/facts';
import { attachmentName } from '../src/engine/kube-lite/storage';
import { tabwrite } from '../src/engine/kube-lite/storage';
import type { K8sSetup } from '../src/engine/kube-lite/state';

const registry = createTerminalRegistry();
for (const command of [...BUILTINS, ...BASIC_COMMANDS, ...(kubeModule.commands ?? [])]) registry.commands.add(command);
registry.setup.push(...(kubeModule.setup ?? []));

type File = { path: string; content: string };
export async function lab(k8s: K8sSetup, files: Record<string, string> = {}) {
  const m = await createSimMachine({ files: Object.entries(files).map(([name, content]): File => ({ path: `~/${name}`, content })), ext: { k8s } }, { registry });
  const c = k8sState(m).cluster!;
  const run = async (line: string) => {
    const r = await m.exec(line);
    return r.out;
  };
  return { m, c, run };
}

const pod = (name: string, opts: { claim?: string; node?: string; hostPath?: string; mount?: string } = {}) => `apiVersion: v1
kind: Pod
metadata:
  name: ${name}
spec:
${opts.node ? `  nodeSelector:\n    kubernetes.io/hostname: ${opts.node}\n` : ''}  containers:
  - name: app
    image: busybox:1.37
    command: ["sh", "-c", "sleep infinity"]
    volumeMounts:
    - name: data
      mountPath: ${opts.mount ?? '/data'}
  volumes:
  - name: data
${opts.claim ? `    persistentVolumeClaim:\n      claimName: ${opts.claim}\n` : `    hostPath:\n      path: ${opts.hostPath ?? '/srv/shared'}\n      type: DirectoryOrCreate\n`}`;

const pvc = (name: string, o: { cls?: string; size?: string; modes?: string; volumeName?: string; labels?: string; dataSource?: string } = {}) => `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: ${name}
${o.labels ? `  labels:\n    ${o.labels}\n` : ''}spec:
${o.cls !== undefined ? `  storageClassName: ${o.cls}\n` : ''}${o.volumeName ? `  volumeName: ${o.volumeName}\n` : ''}  accessModes: [${o.modes ?? 'ReadWriteOnce'}]
  resources:
    requests:
      storage: ${o.size ?? '1Gi'}
${o.dataSource ? `  dataSource:\n    apiGroup: snapshot.storage.k8s.io\n    kind: VolumeSnapshot\n    name: ${o.dataSource}\n` : ''}`;

const STATIC_PV = `apiVersion: v1
kind: PersistentVolume
metadata:
  name: pv-manual
spec:
  capacity:
    storage: 1Gi
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: manual
  hostPath:
    path: /mnt/data
`;

const WFFC = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: csi-hostpath-wffc
provisioner: hostpath.csi.k8s.io
reclaimPolicy: Delete
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
`;

const STORAGE_ADDONS = ['csi-hostpath', 'snapshot-controller'] as K8sSetup['addons'];

describe('1. hostPath volumes live on a node', () => {
  it('a pod on the same node sees the files, a pod on another node does not', async () => {
    const { run } = await lab({}, { 'a.yaml': pod('writer', { node: 'worker-1' }), 'b.yaml': pod('reader', { node: 'worker-1' }), 'c.yaml': pod('other', { node: 'worker-2' }) });
    await run('kubectl apply -f a.yaml -f b.yaml -f c.yaml');
    await run('cluster ff 30s');
    await run(`kubectl exec writer -- sh -c "echo from-worker-1 > /data/note"`);
    expect(await run('kubectl exec reader -- cat /data/note')).toBe('from-worker-1\n');
    const other = await run('kubectl exec other -- cat /data/note 2>&1');
    expect(other).not.toContain('from-worker-1');
    // A new pod on the node finds the directory as it was left.
    await run('kubectl delete pod writer reader --grace-period=0 --force');
    await run('kubectl apply -f b.yaml');
    await run('cluster ff 30s');
    expect(await run('kubectl exec reader -- cat /data/note')).toBe('from-worker-1\n');
  });
});

describe('2. PersistentVolume lifecycle', () => {
  it('static bind → Retain → Released (claimRef kept) → claimRef removed → Available → bound again', async () => {
    const { run, c } = await lab({}, { 'pv.yaml': STATIC_PV, 'pvc.yaml': pvc('claim-manual', { cls: 'manual' }) });
    await run('kubectl apply -f pv.yaml -f pvc.yaml');
    expect(await run('kubectl get pv')).toMatch(/NAME\s+CAPACITY\s+ACCESS MODES\s+RECLAIM POLICY\s+STATUS\s+CLAIM\s+STORAGECLASS\s+VOLUMEATTRIBUTESCLASS\s+REASON\s+AGE\npv-manual\s+1Gi\s+RWO\s+Retain\s+Bound\s+default\/claim-manual\s+manual\s+<unset>/);
    expect(await run('kubectl get pvc')).toMatch(/NAME\s+STATUS\s+VOLUME\s+CAPACITY\s+ACCESS MODES\s+STORAGECLASS\s+VOLUMEATTRIBUTESCLASS\s+AGE\nclaim-manual\s+Bound\s+pv-manual\s+1Gi\s+RWO\s+manual\s+<unset>/);
    await run('kubectl delete pvc claim-manual');
    expect(await run('kubectl get pv pv-manual')).toMatch(/Retain\s+Released\s+default\/claim-manual/);
    expect(c.get('PersistentVolume', undefined, 'pv-manual')!.spec.claimRef.name).toBe('claim-manual');
    // A new claim does not take a Released volume.
    await run('kubectl apply -f pvc.yaml');
    expect(await run('kubectl get pvc claim-manual')).toMatch(/claim-manual\s+Pending/);
    await run('kubectl delete pvc claim-manual');
    expect(await run(`kubectl patch pv pv-manual --type json -p '[{"op":"remove","path":"/spec/claimRef"}]'`)).toBe('persistentvolume/pv-manual patched\n');
    expect(await run('kubectl get pv pv-manual')).toMatch(/Retain\s+Available\s+manual/);
    await run('kubectl apply -f pvc.yaml');
    expect(await run('kubectl get pvc claim-manual')).toMatch(/claim-manual\s+Bound\s+pv-manual/);
  });

  it('a claim asking for a mode no volume offers, or a class that does not exist, stays Pending with the real event', async () => {
    const { run } = await lab({}, { 'pv.yaml': STATIC_PV, 'rwx.yaml': pvc('want-rwx', { cls: 'manual', modes: 'ReadWriteMany' }), 'fast.yaml': pvc('want-fast', { cls: 'fast' }) });
    await run('kubectl apply -f pv.yaml -f rwx.yaml -f fast.yaml');
    await run('cluster ff 10s');
    expect(await run('kubectl get pvc')).toMatch(/want-fast\s+Pending\s+fast[\s\S]*want-rwx\s+Pending\s+manual/);
    expect(await run('kubectl get pv pv-manual')).toMatch(/Available/);
    expect(await run('kubectl describe pvc want-fast')).toMatch(/Warning\s+ProvisioningFailed\s+\S+\s+persistentvolume-controller\s+storageclass\.storage\.k8s\.io "fast" not found/);
    // pv_controller.go: a class that has no provisioner object behind it ("manual") and no matching volume.
    expect(await run('kubectl describe pvc want-rwx')).toMatch(/Warning\s+ProvisioningFailed\s+\S+\s+persistentvolume-controller\s+storageclass\.storage\.k8s\.io "manual" not found/);
  });

  it('a claim with spec.volumeName binds to that volume; Delete removes a dynamic volume', async () => {
    const { run, c } = await lab({ addons: ['csi-hostpath'] }, { 'pv.yaml': STATIC_PV, 'pvc.yaml': pvc('named', { cls: 'manual', volumeName: 'pv-manual' }), 'dyn.yaml': pvc('dyn') });
    await run('kubectl apply -f pv.yaml -f pvc.yaml -f dyn.yaml');
    await run('cluster ff 5s');
    expect(await run('kubectl get pvc named')).toMatch(/named\s+Bound\s+pv-manual/);
    const pvName = c.get('PersistentVolumeClaim', 'default', 'dyn')!.spec.volumeName;
    expect(await run('kubectl describe pvc dyn')).toMatch(/Normal\s+ProvisioningSucceeded\s+\S+\s+hostpath\.csi\.k8s\.io_csi-hostpathplugin-0_\S+\s+Successfully provisioned volume pvc-/);
    await run('kubectl delete pvc dyn');
    await run('cluster ff 5s');
    expect(c.get('PersistentVolume', undefined, pvName)).toBeUndefined();
  });
});

describe('3. topology and WaitForFirstConsumer (K8sSetup.storageTopology)', () => {
  it('CSINode per node with the hostpath driver and the topology label', async () => {
    const { run, c } = await lab({ addons: ['csi-hostpath'], storageTopology: true });
    expect(await run('kubectl get csinode')).toMatch(/NAME\s+DRIVERS\s+AGE\ncp-1\s+1\s+\S+\nworker-1\s+1/);
    expect(c.get('CSINode', undefined, 'worker-1')!.spec.drivers[0]).toEqual({ name: 'hostpath.csi.k8s.io', nodeID: 'worker-1', topologyKeys: ['topology.hostpath.csi/node'] });
    expect(await run('kubectl get nodes -L topology.hostpath.csi/node')).toMatch(/worker-2\s+Ready.*worker-2/);
  });

  it('a WFFC claim waits for its first consumer, then gets a volume on the pod\'s node', async () => {
    const { run, c } = await lab({ addons: ['csi-hostpath'], storageTopology: true }, { 'sc.yaml': WFFC, 'pvc.yaml': pvc('late', { cls: 'csi-hostpath-wffc' }), 'pod.yaml': pod('consumer', { claim: 'late', node: 'worker-2' }) });
    await run('kubectl apply -f sc.yaml -f pvc.yaml');
    await run('cluster ff 10s');
    expect(await run('kubectl get pvc late')).toMatch(/late\s+Pending\s+csi-hostpath-wffc/);
    expect(await run('kubectl describe pvc late')).toMatch(/Normal\s+WaitForFirstConsumer\s+\S+(\s+\(x\d+ over \S+\))?\s+persistentvolume-controller\s+waiting for first consumer to be created before binding/);
    await run('kubectl apply -f pod.yaml');
    await run('cluster ff 30s');
    const claim = c.get('PersistentVolumeClaim', 'default', 'late')!;
    expect(claim.metadata.annotations['volume.kubernetes.io/selected-node']).toBe('worker-2');
    expect(claim.status.phase).toBe('Bound');
    const pv = c.get('PersistentVolume', undefined, claim.spec.volumeName)!;
    expect(pv.spec.nodeAffinity.required.nodeSelectorTerms[0].matchExpressions[0]).toEqual({ key: 'topology.hostpath.csi/node', operator: 'In', values: ['worker-2'] });
    expect(await run('kubectl get pod consumer -o wide')).toMatch(/consumer\s+1\/1\s+Running.*worker-2/);
    expect(await run(`kubectl describe pv ${pv.metadata.name}`)).toMatch(/Node Affinity:\s*\n\s+Required Terms:\s*\n\s+Term 0:\s+topology\.hostpath\.csi\/node in \[worker-2\]/);
  });

  it('an Immediate volume pinned to one node: a pod sent to another node fails to schedule', async () => {
    const { run, c } = await lab({ addons: ['csi-hostpath'], storageTopology: true }, { 'pvc.yaml': pvc('pinned', { cls: 'csi-hostpath-sc' }) });
    await run('kubectl apply -f pvc.yaml');
    await run('cluster ff 5s');
    const pv = c.get('PersistentVolume', undefined, c.get('PersistentVolumeClaim', 'default', 'pinned')!.spec.volumeName)!;
    const home = pv.spec.nodeAffinity.required.nodeSelectorTerms[0].matchExpressions[0].values[0];
    const other = home === 'worker-1' ? 'worker-2' : 'worker-1';
    await m2(run, pod('stray', { claim: 'pinned', node: other }));
    expect(await run('kubectl get pod stray')).toMatch(/stray\s+0\/1\s+Pending/);
    expect(await run('kubectl describe pod stray')).toMatch(/Warning\s+FailedScheduling\s+\S+\s+default-scheduler\s+0\/3 nodes are available: .*node\(s\) didn't match PersistentVolume's node affinity/);
  });

  it('without the option a bound local PV with hostname affinity still restricts scheduling', async () => {
    const local = `apiVersion: v1
kind: PersistentVolume
metadata:
  name: local-w1
spec:
  capacity:
    storage: 1Gi
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: local
  local:
    path: /mnt/disk1
  nodeAffinity:
    required:
      nodeSelectorTerms:
      - matchExpressions:
        - key: kubernetes.io/hostname
          operator: In
          values: [worker-1]
`;
    const { run } = await lab({}, { 'pv.yaml': local, 'pvc.yaml': pvc('disk', { cls: 'local' }), 'bad.yaml': pod('bad', { claim: 'disk', node: 'worker-2' }), 'good.yaml': pod('good', { claim: 'disk' }) });
    await run('kubectl apply -f pv.yaml -f pvc.yaml -f bad.yaml -f good.yaml');
    await run('cluster ff 30s');
    expect(await run('kubectl describe pod bad')).toMatch(/0\/3 nodes are available: 1 node\(s\) didn't match PersistentVolume's node affinity, 2 node\(s\) didn't match Pod's node affinity\/selector/);
    expect(await run('kubectl get pod good -o wide')).toMatch(/good\s+1\/1\s+Running.*worker-1/);
  });
});

async function m2(run: (l: string) => Promise<string>, manifest: string) {
  // kubectl apply -f - with a here-string is not needed: write the file through the shell.
  await run(`cat > /tmp/m.yaml <<'EOF'\n${manifest}EOF`);
  await run('kubectl apply -f /tmp/m.yaml');
  await run('cluster ff 30s');
}

describe('4. CSI objects', () => {
  it('CSIDriver as deployed, the plugin pod\'s containers, VolumeAttachment while a pod uses the volume', async () => {
    const { run, c } = await lab({ addons: ['csi-hostpath'] }, { 'pvc.yaml': pvc('data'), 'pod.yaml': pod('app', { claim: 'data' }) });
    expect(await run('kubectl get csidriver')).toMatch(/NAME\s+ATTACHREQUIRED\s+PODINFOONMOUNT\s+STORAGECAPACITY\s+TOKENREQUESTS\s+REQUIRESREPUBLISH\s+MODES\s+AGE\nhostpath\.csi\.k8s\.io\s+true\s+true\s+false\s+<unset>\s+false\s+Persistent,Ephemeral/);
    expect(await run('kubectl get csidriver hostpath.csi.k8s.io -o yaml')).toContain('attachRequired: true');
    expect(await run('kubectl get statefulset csi-hostpathplugin')).toMatch(/csi-hostpathplugin\s+1\/1/);
    const plugin = c.get('Pod', 'default', 'csi-hostpathplugin-0')!;
    expect(plugin.spec.containers.map((x: { name: string }) => x.name)).toEqual(['hostpath', 'node-driver-registrar', 'liveness-probe', 'csi-attacher', 'csi-provisioner', 'csi-resizer', 'csi-snapshotter']);
    await run('kubectl apply -f pvc.yaml -f pod.yaml');
    await run('cluster ff 30s');
    const app = c.get('Pod', 'default', 'app')!;
    const pv = c.get('PersistentVolume', undefined, c.get('PersistentVolumeClaim', 'default', 'data')!.spec.volumeName)!;
    const name = attachmentName(pv.spec.csi.volumeHandle, 'hostpath.csi.k8s.io', app.spec.nodeName);
    expect(name).toMatch(/^csi-[0-9a-f]{64}$/);
    expect(await run('kubectl get volumeattachment')).toMatch(new RegExp(`NAME\\s+ATTACHER\\s+PV\\s+NODE\\s+ATTACHED\\s+AGE\\n${name}\\s+hostpath\\.csi\\.k8s\\.io\\s+${pv.metadata.name}\\s+${app.spec.nodeName}\\s+true`));
    expect(await run('kubectl describe pod app')).toMatch(/Normal\s+SuccessfulAttachVolume\s+\S+\s+attachdetach-controller\s+AttachVolume\.Attach succeeded for volume "pvc-/);
    expect(clusterFacts(c).objects?.some((o) => o.kind === 'VolumeAttachment')).toBe(true);
    await run('kubectl delete pod app --grace-period=0 --force');
    await run('cluster ff 5s');
    expect(c.list('VolumeAttachment')).toHaveLength(0);
  });

  it('the kubelet waits for the attachment: without the attacher the pod stays ContainerCreating', async () => {
    const { run, c } = await lab({ addons: ['csi-hostpath'] }, { 'pvc.yaml': pvc('data'), 'pod.yaml': pod('app', { claim: 'data' }) });
    await run('kubectl apply -f pvc.yaml');
    await run('cluster ff 5s');
    await run('kubectl scale statefulset csi-hostpathplugin --replicas=0');
    await run('cluster ff 40s');
    await run('kubectl apply -f pod.yaml');
    await run('cluster ff 30s');
    expect(await run('kubectl get pod app')).toMatch(/app\s+0\/1\s+ContainerCreating/);
    expect(c.list('VolumeAttachment')[0].status.attached).toBe(false);
    await run('kubectl scale statefulset csi-hostpathplugin --replicas=1');
    await run('cluster ff 60s');
    expect(await run('kubectl get pod app')).toMatch(/app\s+1\/1\s+Running/);
  });
});

describe('PVC updates: ValidatePersistentVolumeClaimUpdate of v1.37', () => {
  const FORBIDDEN = 'spec: Forbidden: spec is immutable after creation except resources.requests and volumeAttributesClassName for bound claims';

  it('a Pending claim keeps its access modes: apply prints the field diff, the claim stays as it was', async () => {
    const { run, c } = await lab({}, { 'pvc.yaml': pvc('data', { cls: 'manual' }), 'rwx.yaml': pvc('data', { cls: 'manual', modes: 'ReadWriteMany' }) });
    await run('kubectl apply -f pvc.yaml');
    expect(await run('kubectl apply -f rwx.yaml 2>&1')).toBe(`The PersistentVolumeClaim "data" is invalid: ${FORBIDDEN}
@@ -1,6 +1,6 @@
 {
  "AccessModes": [
-  "ReadWriteOnce"
+  "ReadWriteMany"
  ],
  "Selector": null,
  "Resources": {

`);
    expect(c.get('PersistentVolumeClaim', 'default', 'data')!.spec.accessModes).toEqual(['ReadWriteOnce']);
    // A Pending claim may not change its size either: requests are free only for bound claims.
    expect(await run(`kubectl patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}' 2>&1`)).toContain(`${FORBIDDEN}
@@ -6,7 +6,7 @@
  "Resources": {
   "Limits": null,
   "Requests": {
-   "storage": "1Gi"
+   "storage": "2Gi"
   }
  },
  "VolumeName": "",
`);
  });

  it('a bound claim: another class and another access mode are refused in one diff, a bigger size is allowed', async () => {
    const { run, c } = await lab({ addons: ['csi-hostpath'] }, { 'pvc.yaml': pvc('data'), 'new.yaml': pvc('data', { cls: 'fast', modes: 'ReadWriteOnce, ReadWriteMany', size: '2Gi' }) });
    await run('kubectl apply -f pvc.yaml');
    await run('cluster ff 10s');
    const claim = c.get('PersistentVolumeClaim', 'default', 'data')!;
    expect(claim.status.phase).toBe('Bound');
    const pv = claim.spec.volumeName;
    expect(await run('kubectl apply -f new.yaml 2>&1')).toBe(`The PersistentVolumeClaim "data" is invalid: ${FORBIDDEN}
@@ -1,6 +1,7 @@
 {
  "AccessModes": [
-  "ReadWriteOnce"
+  "ReadWriteOnce",
+  "ReadWriteMany"
  ],
  "Selector": null,
  "Resources": {
@@ -10,7 +11,7 @@
   }
  },
  "VolumeName": "${pv}",
- "StorageClassName": "csi-hostpath-sc",
+ "StorageClassName": "fast",
  "VolumeMode": "Filesystem",
  "DataSource": null,
  "DataSourceRef": null,

`);
    expect(await run(`kubectl patch pvc data -p '{"spec":{"storageClassName":"other"}}' 2>&1`)).toContain(`${FORBIDDEN}\n`);
    expect(await run(`kubectl patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"2048Mi"}}}}'`)).toBe('persistentvolumeclaim/data patched\n');
    expect(await run(`kubectl patch pvc data -p '{"spec":{"volumeMode":"Block"}}' 2>&1`)).toContain('volumeMode: Invalid value: "Block": field is immutable');
  });

  it('a claim without a class may get one (the retroactive default class), and a repeated apply passes', async () => {
    const { run, c } = await lab({}, { 'pvc.yaml': pvc('data') });
    await run('kubectl apply -f pvc.yaml');
    expect(c.get('PersistentVolumeClaim', 'default', 'data')!.spec.storageClassName).toBeUndefined();
    expect(await run('kubectl apply -f pvc.yaml')).toBe('persistentvolumeclaim/data unchanged\n');
    expect(await run(`kubectl patch pvc data -p '{"spec":{"storageClassName":"manual"}}'`)).toBe('persistentvolumeclaim/data patched\n');
  });
});

describe('5. volume expansion', () => {
  it('a bound claim of an expandable class grows; the file system finishes on the node', async () => {
    const { run, c } = await lab({ addons: ['csi-hostpath'] }, { 'pvc.yaml': pvc('data'), 'pod.yaml': pod('app', { claim: 'data' }) });
    await run('kubectl apply -f pvc.yaml -f pod.yaml');
    await run('cluster ff 30s');
    expect(await run(`kubectl patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}'`)).toBe('persistentvolumeclaim/data patched\n');
    await run('cluster ff 10s');
    const claim = c.get('PersistentVolumeClaim', 'default', 'data')!;
    expect(claim.status.capacity.storage).toBe('2Gi');
    expect(claim.status.allocatedResources.storage).toBe('2Gi');
    expect(c.get('PersistentVolume', undefined, claim.spec.volumeName)!.spec.capacity.storage).toBe('2Gi');
    const d = await run('kubectl describe pvc data');
    expect(d).toMatch(/Capacity:\s+2Gi/);
    expect(d).toMatch(/Normal\s+ExternalExpanding\s+\S+\s+volume_expand\s+waiting for an external controller to expand this PVC/);
    expect(d).toMatch(/Normal\s+Resizing\s+\S+\s+external-resizer hostpath\.csi\.k8s\.io\s+External resizer is resizing volume pvc-/);
    expect(d).toMatch(/Normal\s+FileSystemResizeRequired\s+\S+\s+external-resizer hostpath\.csi\.k8s\.io\s+Require file system resize of volume on node/);
    expect(d).toMatch(/Normal\s+FileSystemResizeSuccessful\s+\S+\s+kubelet, \S+\s+MountVolume\.NodeExpandVolume succeeded for volume "pvc-\S+" \S+/);
    expect(d).toMatch(/Used By:\s+app/);
  });

  it('without a running pod the claim waits in FileSystemResizePending', async () => {
    const { run } = await lab({ addons: ['csi-hostpath'] }, { 'pvc.yaml': pvc('data') });
    await run('kubectl apply -f pvc.yaml');
    await run('cluster ff 5s');
    await run(`kubectl patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}'`);
    await run('cluster ff 10s');
    const d = await run('kubectl describe pvc data');
    expect(d).toMatch(/Capacity:\s+1Gi/);
    expect(d).toMatch(/Conditions:\n\s+Type\s+Status\s+LastProbeTime\s+LastTransitionTime\s+Reason\s+Message\n\s+----.*\n\s+FileSystemResizePending\s+True\s+Mon, 01 Jan 0001 00:00:00 \+0000\s+\w{3}, \d\d \w{3} \d{4} [\d:]+ \+0000\s+Waiting for user to \(re-\)start a pod to finish file system resize of volume on node\./);
  });

  it('rejections: a class without allowVolumeExpansion, shrinking, an unbound claim', async () => {
    const noexp = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: fixed
provisioner: hostpath.csi.k8s.io
allowVolumeExpansion: false
`;
    const { run } = await lab({ addons: ['csi-hostpath'] }, { 'sc.yaml': noexp, 'pvc.yaml': pvc('data', { cls: 'fixed' }), 'big.yaml': pvc('big', { size: '2Gi' }) });
    await run('kubectl apply -f sc.yaml -f pvc.yaml -f big.yaml');
    await run('cluster ff 5s');
    expect(await run(`kubectl patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"2Gi"}}}}' 2>&1`)).toBe('Error from server (Forbidden): persistentvolumeclaims "data" is forbidden: only dynamically provisioned pvc can be resized and the storageclass that provisions the pvc must support resize\n');
    expect(await run(`kubectl patch pvc big -p '{"spec":{"resources":{"requests":{"storage":"1Gi"}}}}' 2>&1`)).toContain('spec.resources.requests.storage: Forbidden: field can not be less than status.capacity');
  });
});

describe('6. volume snapshots', () => {
  const SNAP = (name: string, claim: string) => `apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: ${name}
spec:
  volumeSnapshotClassName: csi-hostpath-snapclass
  source:
    persistentVolumeClaimName: ${claim}
`;

  it('a snapshot keeps the data of its moment; a claim restored from it has that data', async () => {
    const { run, c } = await lab({ addons: STORAGE_ADDONS }, { 'pvc.yaml': pvc('data'), 'pod.yaml': pod('app', { claim: 'data' }), 'snap.yaml': SNAP('before-upgrade', 'data'), 'restore.yaml': pvc('restored', { dataSource: 'before-upgrade' }), 'check.yaml': pod('check', { claim: 'restored' }) });
    await run('kubectl apply -f pvc.yaml -f pod.yaml');
    await run('cluster ff 30s');
    await run(`kubectl exec app -- sh -c "echo v1 > /data/version"`);
    await run('kubectl apply -f snap.yaml');
    expect(await run('kubectl get vs')).toMatch(/NAME\s+READYTOUSE\s+SOURCEPVC\s+SOURCESNAPSHOTCONTENT\s+RESTORESIZE\s+SNAPSHOTCLASS\s+SNAPSHOTCONTENT\s+CREATIONTIME\s+AGE\nbefore-upgrade\s+false\s+data\s+csi-hostpath-snapclass\s+snapcontent-/);
    await run('kubectl wait volumesnapshot/before-upgrade --for=jsonpath={.status.readyToUse}=true');
    await run(`kubectl exec app -- sh -c "echo v2 > /data/version"`);
    const vs = c.get('VolumeSnapshot', 'default', 'before-upgrade')!;
    expect(vs.status.readyToUse).toBe(true);
    expect(vs.status.boundVolumeSnapshotContentName).toBe(`snapcontent-${vs.metadata.uid}`);
    expect(await run('kubectl get vs before-upgrade')).toMatch(/before-upgrade\s+true\s+data\s+1Gi\s+csi-hostpath-snapclass\s+snapcontent-\S+\s+\S+\s+\S+/);
    expect(await run('kubectl get vsc')).toMatch(/NAME\s+READYTOUSE\s+RESTORESIZE\s+DELETIONPOLICY\s+DRIVER\s+VOLUMESNAPSHOTCLASS\s+VOLUMESNAPSHOT\s+VOLUMESNAPSHOTNAMESPACE\s+AGE\nsnapcontent-\S+\s+true\s+1073741824\s+Delete\s+hostpath\.csi\.k8s\.io\s+csi-hostpath-snapclass\s+before-upgrade\s+default/);
    expect(await run('kubectl describe vs before-upgrade')).toMatch(/Normal\s+CreatingSnapshot\s+\S+\s+snapshot-controller\s+Waiting for a snapshot default\/before-upgrade to be created by the CSI driver\.[\s\S]*SnapshotReady\s+\S+\s+snapshot-controller\s+Snapshot default\/before-upgrade is ready to use\./);
    await run('kubectl apply -f restore.yaml -f check.yaml');
    await run('cluster ff 30s');
    expect(await run('kubectl exec check -- cat /data/version')).toBe('v1\n');
    expect(await run('kubectl exec app -- cat /data/version')).toBe('v2\n');
    expect(await run('kubectl describe pvc restored')).toMatch(/DataSource:\n\s+APIGroup:\s+snapshot\.storage\.k8s\.io\n\s+Kind:\s+VolumeSnapshot\n\s+Name:\s+before-upgrade/);
    // deletionPolicy Delete: the content goes with the snapshot.
    await run('kubectl delete vs before-upgrade');
    await run('cluster ff 2s');
    expect(c.list('VolumeSnapshotContent')).toHaveLength(0);
  });

  it('a claim from a missing snapshot reports the provisioner error', async () => {
    const { run } = await lab({ addons: STORAGE_ADDONS }, { 'restore.yaml': pvc('restored', { dataSource: 'nope' }) });
    await run('kubectl apply -f restore.yaml');
    await run('cluster ff 5s');
    expect(await run('kubectl describe pvc restored')).toMatch(/Warning\s+ProvisioningFailed\s+\S+\s+hostpath\.csi\.k8s\.io_\S+\s+error getting handle for DataSource Type VolumeSnapshot by Name nope: error getting snapshot nope from api server: volumesnapshots\.snapshot\.storage\.k8s\.io "nope" not found/);
  });

  it('a group snapshot takes every selected claim at the same instant', async () => {
    const vgsclass = `apiVersion: groupsnapshot.storage.k8s.io/v1beta2
kind: VolumeGroupSnapshotClass
metadata:
  name: csi-hostpath-groupsnapclass
driver: hostpath.csi.k8s.io
deletionPolicy: Delete
`;
    const vgs = `apiVersion: groupsnapshot.storage.k8s.io/v1
kind: VolumeGroupSnapshot
metadata:
  name: db-group
spec:
  volumeGroupSnapshotClassName: csi-hostpath-groupsnapclass
  source:
    selector:
      matchLabels:
        app: db
`;
    const { run, c } = await lab({ addons: STORAGE_ADDONS }, { 'a.yaml': pvc('db-data', { labels: 'app: db' }), 'b.yaml': pvc('db-wal', { labels: 'app: db' }), 'cls.yaml': vgsclass, 'vgs.yaml': vgs });
    await run('kubectl apply -f a.yaml -f b.yaml -f cls.yaml');
    await run('cluster ff 5s');
    await run('kubectl apply -f vgs.yaml');
    await run('cluster ff 5s');
    const g = c.get('VolumeGroupSnapshot', 'default', 'db-group')!;
    expect(g.status.readyToUse).toBe(true);
    expect(await run('kubectl get vgs')).toMatch(new RegExp(`NAME\\s+READYTOUSE\\s+VOLUMEGROUPSNAPSHOTCLASS\\s+VOLUMEGROUPSNAPSHOTCONTENT\\s+CREATIONTIME\\s+AGE\\ndb-group\\s+true\\s+csi-hostpath-groupsnapclass\\s+groupsnapcontent-${g.metadata.uid}`));
    const members = c.list('VolumeSnapshot', 'default');
    expect(members).toHaveLength(2);
    for (const vs of members) {
      expect(vs.metadata.name).toMatch(/^snapshot-[0-9a-f]{64}$/);
      expect(vs.status.boundVolumeSnapshotContentName).toBe(vs.metadata.name.replace('snapshot-', 'snapcontent-'));
      expect(vs.status.readyToUse).toBe(true);
      expect(vs.metadata.ownerReferences[0].kind).toBe('VolumeGroupSnapshot');
    }
    expect(members.map((x) => x.spec.source.persistentVolumeClaimName).sort()).toEqual(['db-data', 'db-wal']);
    expect(await run('kubectl get vgsc')).toMatch(/groupsnapcontent-\S+\s+true\s+Delete\s+hostpath\.csi\.k8s\.io\s+csi-hostpath-groupsnapclass\s+default\s+db-group/);
    await run('kubectl delete vgs db-group');
    await run('cluster ff 2s');
    expect(c.list('VolumeSnapshot', 'default')).toHaveLength(0);
    expect(c.list('VolumeGroupSnapshotContent')).toHaveLength(0);
  });
});

describe('describe uses Go text/tabwriter', () => {
  it('columns are blocks of contiguous lines', () => {
    expect(tabwrite('A:\tx\nLonger:\ty\nSource:\n    T:\tz\nE:\t1')).toBe('A:       x\nLonger:  y\nSource:\n    T:  z\nE:      1');
  });
});
