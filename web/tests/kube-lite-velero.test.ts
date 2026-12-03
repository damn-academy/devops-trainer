// Velero v1.19.0 in kube-lite: backups and restores through the velero CLI,
// as a learner runs them in module 6 of Kubernetes Deep Dive.

import { describe, it, expect } from 'vitest';
import { createTerminalRegistry } from '../src/engine/terminal/registry';
import { createSimMachine } from '../src/engine/terminal/shell';
import { BASIC_COMMANDS } from '../src/engine/terminal/commands/basic';
import { BUILTINS } from '../src/engine/terminal/commands/builtins';
import kubeModule from '../src/engine/kube-lite/module';
import { k8sState, type K8sSetup } from '../src/engine/kube-lite/state';
import { goDuration, cronMatches } from '../src/engine/kube-lite/velero';

const registry = createTerminalRegistry();
for (const command of [...BUILTINS, ...BASIC_COMMANDS, ...(kubeModule.commands ?? [])]) registry.commands.add(command);
registry.setup.push(...(kubeModule.setup ?? []));

const SHOP = `apiVersion: v1
kind: Namespace
metadata:
  name: shop
---
apiVersion: v1
kind: ConfigMap
metadata:
  name: settings
  namespace: shop
data:
  currency: EUR
---
apiVersion: v1
kind: Service
metadata:
  name: db
  namespace: shop
spec:
  clusterIP: None
  selector:
    app: db
  ports:
  - port: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: db
  namespace: shop
spec:
  serviceName: db
  replicas: 1
  selector:
    matchLabels:
      app: db
  template:
    metadata:
      labels:
        app: db
    spec:
      containers:
      - name: db
        image: busybox:1.37
        command: ["sh", "-c", "sleep infinity"]
        volumeMounts:
        - name: data
          mountPath: /data
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: [ReadWriteOnce]
      resources:
        requests:
          storage: 1Gi
`;

const ADDONS = ['csi-hostpath', 'snapshot-controller', 'velero'] as K8sSetup['addons'];

async function lab(k8s: K8sSetup = {}) {
  const m = await createSimMachine({ files: [{ path: '~/shop.yaml', content: SHOP }], ext: { k8s: { addons: ADDONS, manifests: [SHOP], settle: 60_000, ...k8s } } }, { registry });
  const c = k8sState(m).cluster!;
  const run = async (line: string) => (await m.exec(line)).out;
  return { m, c, run };
}

describe('velero add-on', () => {
  it('server, node-agent, the default location on MinIO', async () => {
    const { run, c } = await lab();
    expect(await run('kubectl -n velero get deploy,ds')).toMatch(/deployment\.apps\/velero\s+1\/1\s+1\s+1[\s\S]*daemonset\.apps\/node-agent\s+3\s+3\s+3\s+3\s+3/);
    expect(await run('velero backup-location get')).toMatch(/^NAME\s+PROVIDER\s+BUCKET\/PREFIX\s+PHASE\s+LAST VALIDATED\s+ACCESS MODE\s+DEFAULT\ndefault\s+aws\s+velero\s+Available\s+\d{4}-\d\d-\d\d \d\d:\d\d:\d\d \+0000 UTC\s+ReadWrite\s+true\n$/);
    expect(c.get('BackupStorageLocation', 'velero', 'default')!.spec.config.s3Url).toBe('http://minio.minio.svc:9000');
  });
});

describe('velero backup with file system backup, then disaster and restore', () => {
  it('fs-backup → delete the namespace → restore → the old data is back', async () => {
    const { run, c } = await lab();
    await run(`kubectl -n shop exec db-0 -- sh -c "echo order-1 > /data/orders"`);
    await run(`kubectl -n shop exec db-0 -- sh -c "echo order-2 >> /data/orders"`);
    const create = await run('velero backup create shop-full --include-namespaces shop --default-volumes-to-fs-backup --wait');
    expect(create).toMatch(/^Backup request "shop-full" submitted successfully\.\nWaiting for backup to complete\. You may safely press ctrl-c to stop waiting - your backup will continue in the background\.\n\.+\nBackup completed with status: Completed\. You may check for more information using the commands `velero backup describe shop-full` and `velero backup logs shop-full`\.\n$/);
    const b = c.get('Backup', 'velero', 'shop-full')!;
    expect(b.spec.defaultVolumesToFsBackup).toBe(true);
    expect(b.status.phase).toBe('Completed');
    const pvbs = c.list('PodVolumeBackup', 'velero');
    expect(pvbs).toHaveLength(1);
    expect(pvbs[0].metadata.labels['velero.io/backup-name']).toBe('shop-full');
    expect(pvbs[0].status.phase).toBe('Completed');
    expect(await run('velero backup get')).toMatch(/^NAME\s+STATUS\s+ERRORS\s+WARNINGS\s+CREATED\s+EXPIRES\s+STORAGE LOCATION\s+QUEUE POSITION\s+SELECTOR\nshop-full\s+Completed\s+0\s+0\s+\d{4}-\d\d-\d\d [\d:]+ \+0000 UTC\s+29d\s+default\s+<none>\n$/);
    const d = await run('velero backup describe shop-full');
    expect(d).toMatch(/^Name:\s+shop-full\nNamespace:\s+velero\n/);
    expect(d).toMatch(/\nPhase:\s+Completed\n/);
    expect(d).toMatch(/Namespaces:\n  Included:  shop\n  Excluded:  <none>\n/);
    expect(d).toMatch(/File System Backup \(Default\):\s+true/);
    expect(d).toMatch(/TTL:\s+720h0m0s/);
    expect(d).toMatch(/Backup Volumes:\n  Velero-Native Snapshots: <none included>\n\n  CSI Snapshots: <none included>\n\n  Pod Volume Backups - kopia \(specify --details for more information\):\n    Completed:  1\n/);
    expect(await run('velero backup describe shop-full --details')).toMatch(/Pod Volume Backups - kopia:\n    Completed:\n      shop\/db-0: data \(size: \d+\)/);
    expect(await run('velero backup logs shop-full')).toContain('Backup completed');

    await run('kubectl delete namespace shop --wait');
    await run('cluster ff 60s');
    expect(c.get('Namespace', undefined, 'shop')).toBeUndefined();

    const restore = await run('velero restore create shop-back --from-backup shop-full --wait');
    expect(restore).toMatch(/^Restore request "shop-back" submitted successfully\.\nWaiting for restore to complete\. You may safely press ctrl-c to stop waiting - your restore will continue in the background\.\n\.+\nRestore completed with status: Completed\. You may check for more information using the commands `velero restore describe shop-back` and `velero restore logs shop-back`\.\n$/);
    await run('cluster ff 60s');
    expect(await run('kubectl -n shop exec db-0 -- cat /data/orders')).toBe('order-1\norder-2\n');
    expect(await run('kubectl -n shop get cm settings -o jsonpath={.data.currency}')).toBe('EUR');
    expect(await run('kubectl -n shop get svc db')).toMatch(/db\s+ClusterIP\s+None/);
    expect(c.get('Restore', 'velero', 'shop-back')!.spec.backupName).toBe('shop-full');
    expect(await run('velero restore get')).toMatch(/^NAME\s+BACKUP\s+STATUS\s+STARTED\s+COMPLETED\s+ERRORS\s+WARNINGS\s+CREATED\s+SELECTOR\nshop-back\s+shop-full\s+Completed\s/);
    expect(await run('velero restore describe shop-back')).toMatch(/kopia Restores \(specify --details for more information\):\n  Completed:  1\n/);
  });

  it('restoring over an existing namespace skips what exists; a mapping restores beside it', async () => {
    const { run, c } = await lab();
    await run(`kubectl -n shop exec db-0 -- sh -c "echo v1 > /data/v"`);
    await run('velero backup create b1 --include-namespaces shop --default-volumes-to-fs-backup --wait');
    await run('kubectl -n shop patch cm settings -p \'{"data":{"currency":"USD"}}\'');
    await run('velero restore create r1 --from-backup b1 --wait');
    const r1 = c.get('Restore', 'velero', 'r1')!;
    expect(r1.status.phase).toBe('Completed');
    expect(r1.status.warnings).toBe(1);
    expect(await run('velero restore describe r1')).toMatch(/Warnings:\n  Velero:   <none>\n  Cluster:  <none>\n  Namespaces:\n    shop:  could not restore, ConfigMap "settings" already exists\. Warning: the in-cluster version is different than the backed-up version/);
    expect(await run('kubectl -n shop get cm settings -o jsonpath={.data.currency}')).toBe('USD');

    await run('velero restore create r2 --from-backup b1 --namespace-mappings shop:shop-test --wait');
    await run('cluster ff 60s');
    expect(c.get('Restore', 'velero', 'r2')!.spec.namespaceMapping).toEqual({ shop: 'shop-test' });
    expect(await run('kubectl -n shop-test exec db-0 -- cat /data/v')).toBe('v1\n');
    expect(await run('velero restore describe r2')).toMatch(/Namespace mappings:\s+shop=shop-test/);
  });
});

describe('velero backup without volume data', () => {
  it('--snapshot-volumes=false keeps the manifests only: the restored claim is empty', async () => {
    const { run, c } = await lab();
    await run(`kubectl -n shop exec db-0 -- sh -c "echo precious > /data/orders"`);
    expect(await run('velero backup create manifests-only --include-namespaces shop --snapshot-volumes=false --wait')).toContain('Backup completed with status: Completed.');
    expect(c.list('PodVolumeBackup', 'velero')).toHaveLength(0);
    expect(await run('velero backup describe manifests-only')).toMatch(/Velero-Native Snapshot PVs:\s+false[\s\S]*Pod Volume Backups: <none included>/);
    await run('kubectl delete namespace shop --wait');
    await run('cluster ff 60s');
    await run('velero restore create --from-backup manifests-only --wait');
    await run('cluster ff 60s');
    expect(await run('kubectl -n shop get pvc')).toMatch(/data-db-0\s+Bound/);
    expect(await run('kubectl -n shop exec db-0 -- cat /data/orders 2>&1')).not.toContain('precious');
  });

  it('without a VolumeSnapshotClass labelled for velero the CSI snapshot fails: PartiallyFailed', async () => {
    const { run, c } = await lab();
    const out = await run('velero backup create try --include-namespaces shop --wait');
    expect(out).toContain('Backup completed with status: PartiallyFailed.');
    expect(c.get('Backup', 'velero', 'try')!.status.errors).toBe(1);
    expect(await run('velero backup describe try')).toMatch(/Phase:\s+PartiallyFailed \(run `velero backup logs try` for more information\)[\s\S]*ensure that the desired VolumeSnapshot class has the velero\.io\/csi-volumesnapshot-class label/);
  });

  it('a server without --features=EnableCSI skips the CSI action: no snapshot, the claim is saved as an object only', async () => {
    const { run, c } = await lab();
    expect(await run(`kubectl -n velero get deploy velero -o jsonpath='{.spec.template.spec.containers[0].args}'`)).toBe('["server","--features=EnableCSI","--uploader-type=kopia"]');
    const d = c.get('Deployment', 'velero', 'velero')!;
    const tpl = d.spec.template;
    c.put({ ...d, spec: { ...d.spec, template: { ...tpl, spec: { ...tpl.spec, containers: [{ ...tpl.spec.containers[0], args: ['server', '--uploader-type=kopia'] }] } } } });
    await run('cluster ff 60s');
    await run('kubectl label volumesnapshotclass csi-hostpath-snapclass velero.io/csi-volumesnapshot-class=true');
    await run(`kubectl -n shop exec db-0 -- sh -c "echo lost > /data/orders"`);
    expect(await run('velero backup create noflag --include-namespaces shop --wait')).toContain('Backup completed with status: Completed.');
    expect(c.list('VolumeSnapshot')).toHaveLength(0);
    expect(c.list('VolumeSnapshotContent')).toHaveLength(0);
    expect(c.get('Backup', 'velero', 'noflag')!.status.csiVolumeSnapshotsAttempted).toBeUndefined();
    expect(await run('velero backup describe noflag')).toMatch(/Backup Volumes:\n  Velero-Native Snapshots: <none included>\n\n  CSI Snapshots: <none included>\n\n  Pod Volume Backups: <none included>\n/);
    expect(await run('velero backup logs noflag')).toContain('msg="Skip action velero.io/csi-pvc-backupper for resource persistentvolumeclaims:shop/data-db-0, because the CSI feature is not enabled. Feature setting is ."');
    await run('kubectl delete namespace shop --wait');
    await run('cluster ff 60s');
    await run('velero restore create --from-backup noflag --wait');
    await run('cluster ff 60s');
    expect(await run('kubectl -n shop get pvc')).toMatch(/data-db-0\s+Bound/);
    expect(await run('kubectl -n shop exec db-0 -- cat /data/orders 2>&1')).not.toContain('lost');
  });

  it('with --features=EnableCSI and a labelled class the snapshot is kept in the cluster', async () => {
    const { run, c } = await lab();
    await run('kubectl label volumesnapshotclass csi-hostpath-snapclass velero.io/csi-volumesnapshot-class=true');
    expect(await run('velero backup create snap --include-namespaces shop --wait')).toContain('Backup completed with status: Completed.');
    expect(c.get('Backup', 'velero', 'snap')!.status.csiVolumeSnapshotsAttempted).toBe(1);
    expect(c.list('VolumeSnapshotContent').some((x) => x.spec.deletionPolicy === 'Retain')).toBe(true);
    expect(await run('velero backup describe snap')).toMatch(/CSI Snapshots:\n    shop\/data-db-0:\n/);
  });

  it('--snapshot-move-data with a labelled class: DataUpload, and the data comes back', async () => {
    const { run, c } = await lab();
    await run('kubectl label volumesnapshotclass csi-hostpath-snapclass velero.io/csi-volumesnapshot-class=true');
    await run(`kubectl -n shop exec db-0 -- sh -c "echo moved > /data/f"`);
    expect(await run('velero backup create moved --include-namespaces shop --snapshot-move-data --wait')).toContain('Backup completed with status: Completed.');
    const du = c.list('DataUpload', 'velero');
    expect(du).toHaveLength(1);
    expect(du[0].status.phase).toBe('Completed');
    expect(c.get('Backup', 'velero', 'moved')!.spec.snapshotMoveData).toBe(true);
    expect(await run('velero backup describe moved')).toMatch(/CSI Snapshots:\n    shop\/data-db-0:\n      Data Movement: included, specify --details for more information/);
    await run('kubectl delete namespace shop --wait');
    await run('cluster ff 60s');
    await run('velero restore create back --from-backup moved --wait');
    await run('cluster ff 60s');
    expect(await run('kubectl -n shop exec db-0 -- cat /data/f')).toBe('moved\n');
  });
});

describe('velero schedules', () => {
  it('schedule create/get and the backups it makes', async () => {
    const { run, c } = await lab();
    expect(await run('velero schedule create nightly --schedule "0 3 * * *" --include-namespaces shop --default-volumes-to-fs-backup --ttl 168h')).toBe('Schedule "nightly" created successfully.\n');
    const s = c.get('Schedule', 'velero', 'nightly')!;
    expect(s.spec.schedule).toBe('0 3 * * *');
    expect(s.spec.template).toMatchObject({ includedNamespaces: ['shop'], defaultVolumesToFsBackup: true, ttl: '168h0m0s' });
    await run('cluster ff 1s');
    expect(await run('velero schedule get')).toMatch(/^NAME\s+STATUS\s+CREATED\s+SCHEDULE\s+BACKUP TTL\s+LAST BACKUP\s+SELECTOR\s+PAUSED\nnightly\s+Enabled\s+[\d-]+ [\d:]+ \+0000 UTC\s+0 3 \* \* \*\s+168h0m0s\s+n\/a\s+<none>\s+false\n$/);
    await run('velero schedule create often --schedule "*/5 * * * *" --include-namespaces shop --snapshot-volumes=false');
    await run('cluster ff 6m');
    const made = c.list('Backup', 'velero').filter((b) => b.metadata.labels?.['velero.io/schedule-name'] === 'often');
    expect(made).toHaveLength(1);
    expect(made[0].metadata.name).toMatch(/^often-\d{12}00$/);
    expect(made[0].status.phase).toBe('Completed');
    expect(c.list('Backup', 'velero').some((b) => b.metadata.labels?.['velero.io/schedule-name'] === 'nightly')).toBe(false);
  });

  it('Go durations and cron', () => {
    expect(goDuration(720 * 3_600_000)).toBe('720h0m0s');
    expect(goDuration(600_000)).toBe('10m0s');
    expect(cronMatches('0 3 * * *', Date.parse('2026-11-19T03:00:00Z'))).toBe(true);
    expect(cronMatches('*/15 * * * *', Date.parse('2026-11-19T03:30:00Z'))).toBe(true);
    expect(cronMatches('*/15 * * * *', Date.parse('2026-11-19T03:31:00Z'))).toBe(false);
  });
});

describe('setup lines', () => {
  it('K8sSetup.kubectl runs velero and quoted kubectl exec lines like a terminal', async () => {
    const { run, c } = await lab({
      kubectl: [`kubectl -n shop exec db-0 -- sh -c "echo from-setup > /data/s"`, 'velero backup create setup-b --include-namespaces shop --default-volumes-to-fs-backup --wait', 'kubectl delete namespace shop --wait'],
      settle: 60_000,
    });
    expect(c.get('Backup', 'velero', 'setup-b')!.status.phase).toBe('Completed');
    await run('velero restore create --from-backup setup-b --wait');
    await run('cluster ff 60s');
    expect(await run('kubectl -n shop exec db-0 -- cat /data/s')).toBe('from-setup\n');
  });
});
