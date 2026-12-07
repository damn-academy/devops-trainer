// The module exam deep.exam.m06: tasks on fresh clusters, each in a pool of
// variants so that a retake after 24 hours gets other tasks; a critical
// restore task, a beyond-the-course task, the documentation open. No variant
// repeats a lesson step that has a ready-made solution button.

import type { AddonId } from '../../../engine/kube-lite/addons';
import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, Task, TerminalSetup } from '../../../core/types';
import { mcq, options } from '../shared';
import { claim, pv } from './l2-pv-pvc';
import { GROUP_CLASS, pvcYaml, podYaml, SNAP_CLASS } from './l6-snapshots';
import { SHOP, SHOP_WRITE, VELERO_SNAP_CLASS, dbPod, done, restores } from './l7-velero';
import { bound, claimsOf, cluster, file, obj, pvc, pvOf, ready, sawOut, SIM_ONLY } from './shared';

const ADDONS: AddonId[] = ['csi-hostpath', 'snapshot-controller', 'velero'];
const shopBack = (f: Facts) => bound(pvc(f, 'orders', 'shop')) && ready(dbPod(f));
/** Whether some command printed exactly these lines. */
const printedExactly = (f: Facts, text: string) => ((f.term?.main ?? []) as { out?: string }[]).some((r) => (r.out ?? '').trim().split(/\s*\n\s*/).join('\n') === text);
const gi = (q: unknown) => (/^(\d+)Gi$/.test(String(q ?? '')) ? Number(String(q).slice(0, -2)) : 0);
const sameUid = (f: Facts, s: Facts | undefined, get: (x: Facts) => { metadata?: { uid?: string } } | undefined) => {
  const now = get(f)?.metadata?.uid;
  return !!now && (!s || get(s)?.metadata?.uid === now);
};
// A task without its own `real` needs the CSI driver, the snapshot
// controller or Velero and stays in the simulator; static disks run on the
// real clusters too (`real: {}`).
const task = (id: string, weight: number, setup: TerminalSetup, t: Task, extra: Partial<ExamTask> = {}): ExamTask => ({ id, weight, kind: 'task', setup, task: { ...t, real: t.real ?? SIM_ONLY }, ...extra } as ExamTask);

// ── restore (critical): A — prove a backup next to the live shop; B — the newest backup has no volume data ──

/** Variant A: restore the nightly backup under another namespace name, leaving the live shop alone. */
const restoreA = task('restore-a', 25, cluster({
  addons: ADDONS,
  manifests: [VELERO_SNAP_CLASS, ...SHOP],
  kubectl: [...SHOP_WRITE, 'velero backup create shop-daily --include-namespaces shop --default-volumes-to-fs-backup --wait', 'kubectl -n shop exec deploy/db -- sh -c "echo order-3 >> /data/orders.txt"'],
}), {
  id: 'restore',
  prompt: bi(
    'Аудитор просит доказать, что ночная копия `shop-daily` пригодна для восстановления. Разверните её рядом с работающим магазином, в пространстве имён `shop-audit`: база `db` там работает, и в её `/data/orders.txt` ровно те заказы, что были в копии, `order-1` и `order-2`. Работающий магазин в `shop` трогать нельзя: его под не должен пересоздаваться.',
    'An auditor asks for proof that the nightly backup `shop-daily` can be restored. Bring it up next to the running shop, in the namespace `shop-audit`: the database `db` runs there, and its `/data/orders.txt` holds exactly the orders that were in the backup, `order-1` and `order-2`. The running shop in `shop` must not be touched: its pod must not be recreated.',
  ),
  check: {
    when: (f, s) => restores(f).some((r) => r.spec?.backupName === 'shop-daily' && r.spec?.namespaceMapping?.shop === 'shop-audit' && done(r)) && bound(pvc(f, 'orders', 'shop-audit')) && ready(dbPod(f, 'shop-audit')) && printedExactly(f, 'order-1\norder-2') && sameUid(f, s, (x) => dbPod(x)),
    fail: [
      { if: (f: Facts, s?: Facts) => !sameUid(f, s, (x) => dbPod(x)), say: bi('Под базы в `shop` пересоздан или удалён, а работающий магазин по условию трогать нельзя.', 'The database pod in `shop` was recreated or deleted, while the task says the running shop must not be touched.') },
      { if: (f) => restores(f).some((r) => r.spec?.backupName === 'shop-daily' && !r.spec?.namespaceMapping?.shop), say: bi('Восстановление без смены имени пишет в работающий `shop`, а объекты, которые там уже есть, Velero пропускает. Копию нужно развернуть под другим именем пространства имён.', 'A restore without a new name writes into the running `shop`, and Velero skips the objects that already exist there. The backup has to be brought up under another namespace name.') },
    ],
  },
}, { critical: true, pool: 'restore' });

/** Variant B: the newest backup has no volume data; the right one is older. */
const restoreB = task('restore-b', 25, cluster({
  addons: ADDONS,
  manifests: [VELERO_SNAP_CLASS, ...SHOP],
  kubectl: [...SHOP_WRITE, 'velero backup create shop-monday --include-namespaces shop --default-volumes-to-fs-backup --wait', 'velero backup create shop-tuesday --include-namespaces shop --snapshot-volumes=false --wait', 'kubectl delete namespace shop --wait'],
}), {
  id: 'restore',
  prompt: bi('Ночью кто-то удалил пространство имён `shop` вместе с базой заказов. В Velero две копии магазина. Верните магазин так, чтобы база `db` в `shop` работала и в её `/data/orders.txt` снова были заказы `order-1` и `order-2`.', 'At night someone deleted the namespace `shop` together with the orders database. Velero has two backups of the shop. Bring the shop back so that the database `db` in `shop` runs and its `/data/orders.txt` again holds the orders `order-1` and `order-2`.'),
  check: {
    when: (f) => restores(f).some((r) => r.spec?.backupName === 'shop-monday' && done(r)) && shopBack(f) && sawOut(f, /order-1\s+order-2/),
    fail: [{ if: (f) => restores(f).some((r) => r.spec?.backupName === 'shop-tuesday'), say: bi('В копии `shop-tuesday` нет файлов тома: её делали без копирования томов. Удалите пустой магазин и восстановите его из другой копии.', 'The backup `shop-tuesday` has no volume files: it was made without volume backup. Delete the empty shop and restore it from the other backup.') }],
  },
}, { critical: true, pool: 'restore' });

// ── pending: a pod waits for its claim; the reason differs per variant ──

const withLabels = (yaml: string, labels: string) => yaml.replace(/^metadata:\n(\s+name: .*\n)/m, (_m, name: string) => `metadata:\n${name}  labels:\n    ${labels}\n`);
const withSelector = (yaml: string, labels: string) => yaml.replace(/^spec:\n/m, `spec:\n  selector:\n    matchLabels:\n      ${labels}\n`);
const pendingTask = (id: string, disk: string, app: string, diskYaml: string, claimYaml: string, ru: string, en: string, more?: (f: Facts) => boolean) => {
  const pod = podYaml(app, { '/data': app });
  return task(id, 20, cluster({ manifests: [diskYaml, claimYaml, pod] }, [file(`${app}-pvc.yaml`, claimYaml), file(`${app}-pod.yaml`, pod)]), {
    id: 'pending',
    real: {},
    prompt: bi(
      `Под \`${app}\` не запускается, хотя администратор подготовил для него диск \`${disk}\`. ${ru} Пусть под работает, а его заявка \`${app}\` будет привязана именно к \`${disk}\`. Манифесты заявки и пода лежат в домашнем каталоге.`,
      `Pod \`${app}\` does not start, although the administrator prepared the disk \`${disk}\` for it. ${en} Make the pod run with its claim \`${app}\` bound to \`${disk}\` itself. The manifests of the claim and the pod are in the home directory.`,
    ),
    check: { when: (f) => ready(obj(f, 'Pod', app)) && pvc(f, app)?.spec?.volumeName === disk && bound(pvc(f, app)) && (!more || more(f)) },
  }, { pool: 'pending' });
};

/** The claim asks for a read-only mode the disk does not offer, while the pod writes. */
const pendingMode = pendingTask('pending-mode', 'pv-exports', 'exports',
  pv('pv-exports', '1Gi', ['ReadWriteOnce'], '/mnt/disks/pv-exports'), claim('exports', '1Gi', 'ReadOnlyMany'),
  'Под пишет на этот диск выгрузки для бухгалтерии.', 'The pod writes exports for accounting onto that disk.',
  (f) => (pvc(f, 'exports')?.spec?.accessModes ?? []).some((m: string) => m.startsWith('ReadWrite')));
/** The claim asks for more than the disk has. */
const pendingSize = pendingTask('pending-size', 'pv-reports', 'reports',
  pv('pv-reports', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-reports'), claim('reports', '3Gi', 'ReadWriteOnce'),
  'Отчётам по расчёту хватит 2 ГиБ.', 'By the estimate the reports need no more than 2 GiB.');
/** The claim selects disks by a label the disk does not carry. */
const pendingSelector = pendingTask('pending-selector', 'pv-cache', 'cache',
  withLabels(pv('pv-cache', '1Gi', ['ReadWriteOnce'], '/mnt/disks/pv-cache'), 'tier: archive'), withSelector(claim('cache', '1Gi', 'ReadWriteOnce'), 'tier: fast'),
  'Других дисков для кеша не будет.', 'There will be no other disks for the cache.');

// ── rollback: a database back to the state before a broken upgrade ──

const BEFORE = `apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: before-upgrade
spec:
  volumeSnapshotClassName: csi-hostpath-snapclass
  source:
    persistentVolumeClaimName: db-data
`;
const BEFORE_GROUP = `apiVersion: groupsnapshot.storage.k8s.io/v1
kind: VolumeGroupSnapshot
metadata:
  name: before-upgrade
spec:
  volumeGroupSnapshotClassName: csi-hostpath-groupsnapclass
  source:
    selector:
      matchLabels:
        app: db
`;
const schemaBack = (f: Facts) => sawOut(f, /^schema-1\s*$/m);
const fromSnap = (c: ReturnType<typeof pvc>, snap: string) => c?.spec?.dataSource?.kind === 'VolumeSnapshot' && c?.spec?.dataSource?.name === snap;

/** Variant: one snapshot of a 2 GiB claim, restored into a bigger claim. */
const DB_SIZE = podYaml('db', { '/data': 'db-data' });
const rollbackSize = task('rollback-size', 20, cluster({
  addons: ['csi-hostpath', 'snapshot-controller'],
  manifests: [SNAP_CLASS, pvcYaml('db-data').replace('storage: 1Gi', 'storage: 2Gi'), DB_SIZE],
  kubectl: ['kubectl exec db -- sh -c "echo schema-1 > /data/schema.txt"', 'kubectl apply -f before-upgrade.yaml', 'kubectl wait volumesnapshot/before-upgrade --for=jsonpath={.status.readyToUse}=true', 'kubectl exec db -- sh -c "echo schema-2-broken > /data/schema.txt"'],
}, [file('before-upgrade.yaml', BEFORE), file('db.yaml', DB_SIZE)]), {
  id: 'rollback',
  prompt: bi(
    'Обновление испортило схему базы `db`. Перед обновлением сняли снимок `before-upgrade` её заявки `db-data` на 2 ГиБ. Пусть под `db` снова работает на заявке `db-restored`, созданной из этого снимка, и заодно получит больше места: 3 ГиБ. В `/data/schema.txt` пода должно снова быть `schema-1`. Испорченную заявку `db-data` оставьте для разбора; манифест пода лежит в файле `db.yaml`.',
    'The upgrade broke the schema of the database `db`. Before the upgrade, the snapshot `before-upgrade` was taken of its 2 GiB claim `db-data`. Make pod `db` run again on the claim `db-restored` created from that snapshot, and give it more room on the way: 3 GiB. The pod’s `/data/schema.txt` must say `schema-1` again. Keep the broken claim `db-data` for investigation; the pod manifest is in `db.yaml`.',
  ),
  check: {
    when: (f) => {
      const p = obj(f, 'Pod', 'db');
      const c = pvc(f, 'db-restored');
      return ready(p) && claimsOf(p).includes('db-restored') && fromSnap(c, 'before-upgrade') && gi(c?.spec?.resources?.requests?.storage) >= 3 && bound(c) && !!pvc(f, 'db-data') && schemaBack(f);
    },
  },
}, { pool: 'rollback' });

/** Variant: the data and the log were taken with one group snapshot; both come back from its members. */
const DB_GROUP = podYaml('db', { '/data': 'db-data', '/wal': 'db-wal' });
/** The member snapshot of the group `before-upgrade` that a claim was restored from, and the claim it was taken of. */
const memberSource = (f: Facts, c: ReturnType<typeof pvc>) => {
  const snap = c?.spec?.dataSource?.kind === 'VolumeSnapshot' ? obj(f, 'VolumeSnapshot', c.spec.dataSource.name) : undefined;
  const inGroup = (snap?.metadata?.ownerReferences ?? []).some((o: { kind?: string; name?: string }) => o.kind === 'VolumeGroupSnapshot' && o.name === 'before-upgrade');
  return inGroup ? String(snap?.spec?.source?.persistentVolumeClaimName ?? '') : '';
};
const rollbackGroup = task('rollback-group', 20, cluster({
  addons: ['csi-hostpath', 'snapshot-controller'],
  manifests: [SNAP_CLASS, GROUP_CLASS, pvcYaml('db-data', 'app: db'), pvcYaml('db-wal', 'app: db'), DB_GROUP],
  kubectl: ['kubectl exec db -- sh -c "echo schema-1 > /data/schema.txt"', 'kubectl exec db -- sh -c "echo wal-1 > /wal/log.txt"', 'kubectl apply -f before-upgrade.yaml', 'kubectl wait volumegroupsnapshot/before-upgrade --for=jsonpath={.status.readyToUse}=true', 'kubectl exec db -- sh -c "echo schema-2-broken > /data/schema.txt"', 'kubectl exec db -- sh -c "echo wal-2-broken >> /wal/log.txt"'],
}, [file('before-upgrade.yaml', BEFORE_GROUP), file('db.yaml', DB_GROUP)]), {
  id: 'rollback',
  prompt: bi(
    'Обновление испортило базу `db`, у которой данные лежат на заявке `db-data`, а журнал — на `db-wal`. Перед обновлением обе заявки сняли одним групповым снимком `before-upgrade`. Пусть под `db` снова работает на двух новых заявках, восстановленных из снимков этой группы: `db-data-restored` из снимка `db-data` в `/data` и `db-wal-restored` из снимка `db-wal` в `/wal`. В `/data/schema.txt` пода должно снова быть `schema-1`. Старые заявки оставьте для разбора; манифест пода лежит в файле `db.yaml`.',
    'The upgrade broke the database `db`, which keeps its data on the claim `db-data` and its log on `db-wal`. Before the upgrade both claims were taken with one group snapshot `before-upgrade`. Make pod `db` run again on two new claims restored from the snapshots of that group: `db-data-restored` from the snapshot of `db-data` at `/data`, and `db-wal-restored` from the snapshot of `db-wal` at `/wal`. The pod’s `/data/schema.txt` must say `schema-1` again. Keep the old claims for investigation; the pod manifest is in `db.yaml`.',
  ),
  check: {
    when: (f) => {
      const p = obj(f, 'Pod', 'db');
      const vol = (name: string) => (p?.spec?.volumes ?? []).find((v: { name: string }) => v.name === name)?.persistentVolumeClaim?.claimName;
      const data = pvc(f, 'db-data-restored');
      const wal = pvc(f, 'db-wal-restored');
      return ready(p) && vol('data') === 'db-data-restored' && vol('wal') === 'db-wal-restored' && bound(data) && bound(wal) && memberSource(f, data) === 'db-data' && memberSource(f, wal) === 'db-wal' && !!pvc(f, 'db-data') && !!pvc(f, 'db-wal') && schemaBack(f);
    },
    fail: [{ if: (f) => !!pvc(f, 'db-data-restored') && !memberSource(f, pvc(f, 'db-data-restored')), say: bi('Заявка `db-data-restored` создана не из снимка группы `before-upgrade`. Снимки отдельных заявок, которые создал групповой снимок, видны в `kubectl get volumesnapshot`.', 'The claim `db-data-restored` was not created from a snapshot of the group `before-upgrade`. The snapshots of single claims that the group snapshot created are shown by `kubectl get volumesnapshot`.') }],
  },
}, { pool: 'rollback' });

// ── grow: a volume that has to grow, stopped by different things ──

const LOGGER = podYaml('logger', { '/logs': 'logs' });
const NO_GROW_CLASS = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: standard
provisioner: hostpath.csi.k8s.io
reclaimPolicy: Delete
volumeBindingMode: Immediate
`;
const grown = (f: Facts, s?: Facts) => pvc(f, 'logs')?.status?.capacity?.storage === '3Gi' && pvOf(f, pvc(f, 'logs'))?.spec?.capacity?.storage === '3Gi' && ready(obj(f, 'Pod', 'logger')) && sameUid(f, s, (x) => pvc(x, 'logs'));

/** Variant: the class does not allow expansion. */
const growClass = task('grow-class', 10, cluster({ addons: ['csi-hostpath'], manifests: [NO_GROW_CLASS, pvcYaml('logs').replace('spec:\n', 'spec:\n  storageClassName: standard\n'), LOGGER] }), {
  id: 'grow',
  prompt: bi('Журналам `logger` стало тесно. Увеличьте их заявку `logs` до 3 ГиБ так, чтобы том на самом деле вырос, не удаляя заявку.', 'The `logger` logs have run out of room. Grow their claim `logs` to 3 GiB so that the volume really grows, without deleting the claim.'),
  check: { when: grown },
}, { pool: 'grow' });

/** Variant: the claim was grown while no pod used it, and the file system waits for a pod. */
const growRestart = task('grow-restart', 10, cluster({
  addons: ['csi-hostpath'],
  manifests: [pvcYaml('logs')],
  kubectl: ['kubectl wait pvc/logs --for=jsonpath={.status.phase}=Bound', `kubectl patch pvc logs -p '{"spec":{"resources":{"requests":{"storage":"3Gi"}}}}'`],
}, [file('logger.yaml', LOGGER)]), {
  id: 'grow',
  prompt: bi(
    'Под `logger` остановили на время обслуживания хранилища, и тогда же его заявку `logs` увеличили до 3 ГиБ. Обслуживание закончилось, а в состоянии заявки по-прежнему 1 ГиБ. Доведите расширение тома до конца, не удаляя заявку: в её состоянии должно быть 3 ГиБ, а `logger` снова должен работать. Манифест пода лежит в файле `logger.yaml`.',
    'Pod `logger` was stopped for storage maintenance, and its claim `logs` was grown to 3 GiB at the same time. The maintenance is over, but the claim’s status still says 1 GiB. Finish the volume expansion without deleting the claim: its status must say 3 GiB, and `logger` must run again. The pod manifest is in `logger.yaml`.',
  ),
  check: { when: grown },
}, { pool: 'grow' });

// ── beyond the course: something the lessons did not show, found in the documentation ──

/**
 * Variant: reserve a Released disk for a claim that does not exist yet, by
 * pre-binding it from the PV side (`spec.claimRef` with a name and no uid),
 * while another claim waits for any free disk of that size.
 */
const PV_ARCHIVE = pv('pv-archive', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-archive');
const ARCHIVE = claim('archive', '2Gi', 'ReadWriteOnce');
const ANALYTICS = claim('analytics', '2Gi', 'ReadWriteOnce');
// The disk is pre-bound to old-archive from both sides, so that analytics,
// created in the same apply, cannot take it before old-archive does; the
// setup's commands then need no file from the home directory, which the
// real clusters' admin kubectl does not see.
const PV_ARCHIVE_HELD = PV_ARCHIVE.replace('spec:\n', 'spec:\n  claimRef:\n    name: old-archive\n    namespace: default\n');
const beyondReserve = task('beyond-reserve', 15, cluster({
  manifests: [PV_ARCHIVE_HELD, claim('old-archive', '2Gi', 'ReadWriteOnce').replace('spec:\n', 'spec:\n  volumeName: pv-archive\n'), ANALYTICS],
  kubectl: ['kubectl wait pvc/old-archive --for=jsonpath={.status.phase}=Bound', 'kubectl delete pvc old-archive --wait'],
}, [file('archive.yaml', ARCHIVE), file('analytics.yaml', ANALYTICS)]), {
  id: 'beyond',
  real: {},
  prompt: bi(
    'Заявку `old-archive` удалили, а её диск `pv-archive` с данными архива остался в состоянии Released. Этот диск должна получить заявка `archive` из файла `archive.yaml`, а заявка `analytics` другой команды, которая ждёт любой свободный диск на 2 ГиБ, получить его не должна. Как закрепить диск за заявкой, которой ещё нет, найдите в документации: в уроках этого не было.',
    'The claim `old-archive` was deleted, and its disk `pv-archive` with the archive data stayed Released. The claim `archive` from `archive.yaml` must get this disk, and another team’s claim `analytics`, which waits for any free 2 GiB disk, must not. Find in the documentation how to reserve a disk for a claim that does not exist yet: the lessons did not show it.',
  ),
  check: {
    when: (f) => bound(pvc(f, 'archive')) && pvc(f, 'archive')?.spec?.volumeName === 'pv-archive' && pvc(f, 'analytics')?.spec?.volumeName !== 'pv-archive' && obj(f, 'PersistentVolume', 'pv-archive', '')?.spec?.hostPath?.path === '/mnt/disks/pv-archive',
    fail: [{ if: (f) => pvc(f, 'analytics')?.spec?.volumeName === 'pv-archive', say: bi('Диск с архивом достался заявке `analytics`: освобождённый диск забирает первая подходящая заявка. Его нужно было закрепить за `archive` до того, как он стал свободным.', 'The archive disk went to the claim `analytics`: a freed disk goes to the first claim that fits. It had to be reserved for `archive` before it became free.') }],
  },
}, { beyond: true, pool: 'beyond' });

/** Variant: copy a claim with its files into a new claim, without snapshots (CSI volume cloning). */
const REPORTER = podYaml('reporter', { '/data': 'reports' });
const beyondClone = task('beyond-clone', 15, cluster({
  addons: ['csi-hostpath'],
  manifests: [pvcYaml('reports'), REPORTER],
  kubectl: ['kubectl exec reporter -- sh -c "echo q3-total > /data/report.txt"'],
}), {
  id: 'beyond',
  prompt: bi(
    'Перед миграцией отчётов нужна копия заявки `reports` с теми же файлами: новая заявка `reports-copy` в том же пространстве имён. Контроллера снимков в кластере нет, а под `reporter`, который пишет отчёты, останавливать нельзя. Как создать заявку сразу с данными другой заявки, найдите в документации: в уроках этого не было.',
    'Before a migration of the reports, a copy of the claim `reports` with the same files is needed: a new claim `reports-copy` in the same namespace. The cluster has no snapshot controller, and pod `reporter`, which writes the reports, must not be stopped. Find in the documentation how to create a claim that starts with the data of another claim: the lessons did not show it.',
  ),
  check: {
    when: (f, s) => {
      const c = pvc(f, 'reports-copy');
      const src = c?.spec?.dataSourceRef ?? c?.spec?.dataSource;
      return bound(c) && src?.kind === 'PersistentVolumeClaim' && src?.name === 'reports' && bound(pvc(f, 'reports')) && ready(obj(f, 'Pod', 'reporter')) && sameUid(f, s, (x) => obj(x, 'Pod', 'reporter'));
    },
  },
}, { beyond: true, pool: 'beyond' });

const etcd: ExamTask = {
  id: 'etcd',
  weight: 10,
  kind: 'quiz',
  item: mcq('deep.q.m06-exam-etcd', bi('Control plane кластера восстановили из снимка etcd, снятого час назад. За этот час в одной из заявок класса с политикой `Delete` база записала новые строки, а другую заявку удалили. Что будет с этими томами?', 'The cluster’s control plane was restored from an etcd snapshot taken an hour ago. During that hour a database wrote new rows into one claim of a class with the `Delete` policy, and another claim was deleted. What happens to those volumes?'),
    options(
      [bi('Новые строки на месте; удалённая заявка вернётся как объект, но её диск уже удалён.', 'The new rows are in place; the deleted claim comes back as an object, but its disk is already gone.'), bi('etcd хранит объекты, а не данные томов: данные хранятся в системе хранения независимо от etcd, а диск по политике `Delete` удалили вместе с заявкой.', 'etcd keeps objects, not volume data: the data is kept in the storage system independently of etcd, and the disk was deleted together with the claim under the `Delete` policy.')],
      [bi('Оба тома вернутся в состояние часовой давности.', 'Both volumes return to their state of an hour ago.'), bi('Данные томов в снимок etcd не попадают и не откатываются.', 'Volume data does not get into an etcd snapshot and is not rolled back.')],
      [bi('Удалённая заявка вернётся вместе со своими данными.', 'The deleted claim comes back together with its data.'), bi('Вернётся только объект заявки; диск в системе хранения уже удалён.', 'Only the claim object comes back; the disk in the storage system is already deleted.')],
    ), ['deep.velero', 'deep.reclaim-policy']),
};

export const M06_EXAM: Exam = {
  id: 'deep.exam.m06',
  block: 'deep',
  title: bi('Экзамен модуля 6: хранение данных и резервные копии', 'Module 6 exam: storage and backups'),
  intro: bi(
    'Экзамен состоит из шести карточек: пять задач решаются на свежих кластерах, а шестая карточка — вопрос. Засчитывается состояние кластера, а какими командами вы к нему пришли, не проверяется. Документация Kubernetes, `kubectl explain` и `velero --help` открыты, подсказок нет. Экзамен засчитан при 70 % баллов, если решена обязательная задача: восстановление из копии Velero. При пересдаче через сутки задачи будут другими.',
    'Six tasks: five on fresh clusters and one question. The state of the cluster counts; which commands got you there is not checked. The Kubernetes documentation, `kubectl explain` and `velero --help` are open, and there are no hints. The exam passes at 70% of the points if the required task is solved: a restore from a Velero backup. A retake after a day gets other tasks.',
  ),
  story: bi(
    'Неделя дежурства у команды хранения. В понедельник пришлось восстанавливать магазин из копии Velero, во вторник приложение не получило свой диск, в среду обновление испортило базу, в четверг кончилось место под журналы, а в пятницу пришла задача, которой не было в уроках.',
    'An on-call week on the storage team. On Monday the shop had to be restored from a Velero backup, on Tuesday an application did not get its disk, on Wednesday an upgrade broke a database, on Thursday the logs ran out of room, and on Friday came a task the lessons did not cover.',
  ),
  minutes: 45,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: [restoreA, restoreB, pendingMode, pendingSize, pendingSelector, rollbackSize, rollbackGroup, growClass, growRestart, beyondReserve, beyondClone, etcd],
  explain: [
    {
      id: 'why-wffc',
      prompt: bi('Почему для локальных и зональных дисков класс хранения ставят в режим `WaitForFirstConsumer`, а не `Immediate`?', 'Why is a storage class for local and zonal disks set to `WaitForFirstConsumer` rather than `Immediate`?'),
      keyPoints: [
        bi('Такой диск можно подключить только к узлам одного места, это записано в `nodeAffinity` его PV.', 'Such a disk can be attached only to the nodes of one place, which is written in its PV’s `nodeAffinity`.'),
        bi('С `Immediate` диск создаётся до выбора узла пода, и требования пода могут с ним не совпасть.', 'With `Immediate` the disk is created before the pod’s node is chosen, and the pod’s requirements may not match it.'),
        bi('С `WaitForFirstConsumer` сначала планировщик выбирает узел, и диск создаётся там.', 'With `WaitForFirstConsumer` the scheduler chooses the node first, and the disk is created there.'),
      ],
    },
    {
      id: 'snap-vs-backup',
      prompt: bi('Чем снимок тома отличается от резервной копии Velero, и когда нужно то и другое?', 'How does a volume snapshot differ from a Velero backup, and when is each needed?'),
      keyPoints: [
        bi('Снимок мгновенный, но хранится в той же системе хранения и пропадёт вместе с ней.', 'A snapshot is instant but is kept in the same storage system and is lost together with it.'),
        bi('Velero кладёт объекты и данные томов в хранилище объектов вне кластера.', 'Velero puts objects and volume data into an object store outside the cluster.'),
        bi('Снимок — быстрый откат перед рискованным изменением, копия Velero — защита от потери кластера или хранилища.', 'A snapshot is a quick way back before a risky change; a Velero backup protects against losing the cluster or the storage.'),
      ],
    },
  ],
};
