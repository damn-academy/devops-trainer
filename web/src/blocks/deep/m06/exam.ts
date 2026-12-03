// The module exam deep.exam.m06: tasks on fresh clusters, a critical restore
// task with two variants (the pool `restore`), a beyond-the-course task, the
// documentation open, a retake after 24 hours with another variant.

import type { AddonId } from '../../../engine/kube-lite/addons';
import { bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts } from '../../../core/types';
import { mcq, options } from '../shared';
import { claim, pv } from './l2-pv-pvc';
import { pvcYaml, podYaml, SNAP_CLASS } from './l6-snapshots';
import { SHOP, SHOP_WRITE, VELERO_SNAP_CLASS, done, restores } from './l7-velero';
import { bound, claimsOf, cluster, file, obj, pvc, pvOf, ready, sawOut, SIM_ONLY } from './shared';

const ADDONS: AddonId[] = ['csi-hostpath', 'snapshot-controller', 'velero'];
const shopBack = (f: Facts) => bound(pvc(f, 'orders', 'shop')) && ready(obj(f, 'Pod', 'db', 'shop'));

/** Variant A: one backup with the volume data; the namespace was deleted. */
const restoreA: ExamTask = {
  id: 'restore-a',
  weight: 25,
  critical: true,
  pool: 'restore',
  kind: 'task',
  setup: cluster({ addons: ADDONS, manifests: [VELERO_SNAP_CLASS, ...SHOP], kubectl: [...SHOP_WRITE, 'velero backup create shop-daily --include-namespaces shop --default-volumes-to-fs-backup --wait', 'kubectl delete namespace shop --wait'] }),
  task: {
    id: 'restore',
    real: SIM_ONLY,
    prompt: bi('Ночью кто-то удалил пространство имён `shop` вместе с базой заказов. Верните магазин: под `db` в `shop` работает, и в его `/data/orders.txt` снова есть заказы `order-1` и `order-2`.', 'At night someone deleted the namespace `shop` together with the orders database. Bring the shop back: pod `db` in `shop` runs, and its `/data/orders.txt` again holds the orders `order-1` and `order-2`.'),
    check: { when: (f) => restores(f).some(done) && shopBack(f) && sawOut(f, /order-1\s+order-2/) },
  },
};

/** Variant B: the newest backup has no volume data; the right one is older. */
const restoreB: ExamTask = {
  id: 'restore-b',
  weight: 25,
  critical: true,
  pool: 'restore',
  kind: 'task',
  setup: cluster({ addons: ADDONS, manifests: [VELERO_SNAP_CLASS, ...SHOP], kubectl: [...SHOP_WRITE, 'velero backup create shop-monday --include-namespaces shop --default-volumes-to-fs-backup --wait', 'velero backup create shop-tuesday --include-namespaces shop --snapshot-volumes=false --wait', 'kubectl delete namespace shop --wait'] }),
  task: {
    id: 'restore',
    real: SIM_ONLY,
    prompt: bi('Ночью кто-то удалил пространство имён `shop` вместе с базой заказов. В Velero две копии магазина. Верните магазин так, чтобы под `db` в `shop` работал и в его `/data/orders.txt` снова были заказы `order-1` и `order-2`.', 'At night someone deleted the namespace `shop` together with the orders database. Velero has two backups of the shop. Bring the shop back so that pod `db` in `shop` runs and its `/data/orders.txt` again holds the orders `order-1` and `order-2`.'),
    check: {
      when: (f) => restores(f).some((r) => r.spec?.backupName === 'shop-monday' && done(r)) && shopBack(f) && sawOut(f, /order-1\s+order-2/),
      fail: [{ if: (f) => restores(f).some((r) => r.spec?.backupName === 'shop-tuesday'), say: bi('В копии `shop-tuesday` нет файлов тома: её делали без копирования томов. Удалите пустой магазин и восстановите его из другой копии.', 'The backup `shop-tuesday` has no volume files: it was made without volume backup. Delete the empty shop and restore it from the other backup.') }],
    },
  },
};

const PV_DATA = pv('pv-data', '1Gi', ['ReadWriteOnce'], '/mnt/disks/pv-data');
const pending: ExamTask = {
  id: 'pending',
  weight: 20,
  kind: 'task',
  setup: cluster({ manifests: [PV_DATA, claim('reports', '1Gi', 'ReadWriteMany'), podYaml('reports', { '/data': 'reports' })] }),
  task: {
    id: 'pending',
    prompt: bi('Под `reports` не запускается, хотя администратор подготовил для него диск `pv-data`. Пусть под работает, а его заявка `reports` будет привязана именно к `pv-data`.', 'Pod `reports` does not start, although the administrator prepared the disk `pv-data` for it. Make the pod run with its claim `reports` bound to `pv-data` itself.'),
    check: { when: (f) => ready(obj(f, 'Pod', 'reports')) && pvc(f, 'reports')?.spec?.volumeName === 'pv-data' && bound(pvc(f, 'reports')) },
  },
};

const DB = podYaml('db', { '/data': 'db-data' });
const BEFORE = `apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: before-upgrade
spec:
  volumeSnapshotClassName: csi-hostpath-snapclass
  source:
    persistentVolumeClaimName: db-data
`;
const rollback: ExamTask = {
  id: 'rollback',
  weight: 20,
  kind: 'task',
  setup: cluster({
    addons: ['csi-hostpath', 'snapshot-controller'],
    manifests: [SNAP_CLASS, pvcYaml('db-data'), DB],
    kubectl: ['kubectl exec db -- sh -c "echo schema-1 > /data/schema.txt"', 'kubectl apply -f before-upgrade.yaml', 'kubectl wait volumesnapshot/before-upgrade --for=jsonpath={.status.readyToUse}=true', 'kubectl exec db -- sh -c "echo schema-2-broken > /data/schema.txt"'],
  }, [file('before-upgrade.yaml', BEFORE)]),
  task: {
    id: 'rollback',
    real: SIM_ONLY,
    prompt: bi('Обновление испортило схему базы `db`. Перед обновлением сняли снимок `before-upgrade`. Пусть под `db` снова работает и читает данные из этого снимка с заявки `db-restored`; испорченную заявку `db-data` оставьте для разбора.', 'The upgrade broke the schema of the database `db`. The snapshot `before-upgrade` was taken before the upgrade. Make pod `db` run again reading the data from that snapshot on the claim `db-restored`; keep the broken claim `db-data` for investigation.'),
    check: {
      when: (f) => {
        const p = obj(f, 'Pod', 'db');
        const c = pvc(f, 'db-restored');
        return ready(p) && claimsOf(p).includes('db-restored') && c?.spec?.dataSource?.kind === 'VolumeSnapshot' && c?.spec?.dataSource?.name === 'before-upgrade' && bound(c) && !!pvc(f, 'db-data');
      },
    },
  },
};

const grow: ExamTask = {
  id: 'grow',
  weight: 10,
  kind: 'task',
  setup: cluster({ addons: ['csi-hostpath'], manifests: [pvcYaml('logs'), podYaml('logger', { '/logs': 'logs' })] }),
  task: {
    id: 'grow',
    real: SIM_ONLY,
    prompt: bi('Журналам `logger` стало тесно. Увеличьте их заявку `logs` до 3 ГиБ так, чтобы том на самом деле вырос, не удаляя заявку.', 'The `logger` logs have run out of room. Grow their claim `logs` to 3 GiB so that the volume really grows, without deleting the claim.'),
    check: { when: (f) => pvc(f, 'logs')?.status?.capacity?.storage === '3Gi' && pvOf(f, pvc(f, 'logs'))?.spec?.capacity?.storage === '3Gi' },
  },
};

const PV_ARCHIVE = pv('pv-archive', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-archive');
const PV_SPARE = pv('pv-spare', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-spare');
const retain: ExamTask = {
  id: 'retain',
  weight: 15,
  beyond: true,
  kind: 'task',
  setup: cluster({ manifests: [PV_ARCHIVE, PV_SPARE, claim('old-archive', '2Gi', 'ReadWriteOnce').replace('spec:\n', 'spec:\n  volumeName: pv-archive\n')], kubectl: ['kubectl wait pvc/old-archive --for=jsonpath={.status.phase}=Bound --timeout=60s', 'kubectl delete pvc old-archive --wait'] }),
  task: {
    id: 'retain',
    prompt: bi('Заявку `old-archive` удалили, а её диск остался в состоянии Released. Создайте заявку `archive` на 2 ГиБ, которая гарантированно получит этот диск, а не какой-то другой свободный. Нужное поле заявки найдите в документации: в уроках его не было.', 'The claim `old-archive` was deleted, and its disk stayed Released. Create a 2 GiB claim `archive` that is guaranteed to get that disk and not some other free one. Find the claim field you need in the documentation: the lessons did not show it.'),
    check: {
      when: (f) => {
        const c = pvc(f, 'archive');
        const old = c?.spec?.volumeName;
        return bound(c) && !!old && old !== 'pv-spare' && obj(f, 'PersistentVolume', old, '')?.spec?.hostPath?.path === '/mnt/disks/pv-archive';
      },
    },
  },
};

const etcd: ExamTask = {
  id: 'etcd',
  weight: 10,
  kind: 'quiz',
  item: mcq('deep.q.m06-exam-etcd', bi('Управляющий слой кластера восстановили из снимка etcd, снятого час назад. За этот час в одной из заявок класса с политикой `Delete` база записала новые строки, а другую заявку удалили. Что будет с этими томами?', 'The cluster’s control plane was restored from an etcd snapshot taken an hour ago. During that hour a database wrote new rows into one claim of a class with the `Delete` policy, and another claim was deleted. What happens to those volumes?'),
    options(
      [bi('Новые строки на месте; удалённая заявка вернётся как объект, но её диск уже удалён.', 'The new rows are in place; the deleted claim comes back as an object, but its disk is already gone.'), bi('etcd хранит объекты, а не данные томов: данные живут в системе хранения своей жизнью, а диск по политике `Delete` удалили вместе с заявкой.', 'etcd keeps objects, not volume data: the data lives its own life in the storage system, and the disk was deleted together with the claim under the `Delete` policy.')],
      [bi('Оба тома вернутся в состояние часовой давности.', 'Both volumes return to their state of an hour ago.'), bi('Данные томов в снимок etcd не попадают и не откатываются.', 'Volume data does not get into an etcd snapshot and is not rolled back.')],
      [bi('Удалённая заявка вернётся вместе со своими данными.', 'The deleted claim comes back together with its data.'), bi('Вернётся только объект заявки; диск в системе хранения уже удалён.', 'Only the claim object comes back; the disk in the storage system is already deleted.')],
    ), ['deep.velero', 'deep.reclaim-policy']),
};

export const M06_EXAM: Exam = {
  id: 'deep.exam.m06',
  block: 'deep',
  title: bi('Экзамен модуля 6: хранение данных и резервные копии', 'Module 6 exam: storage and backups'),
  intro: bi(
    'Шесть задач: пять на свежих кластерах и один вопрос. Засчитывается состояние кластера, а какими командами вы к нему пришли, не проверяется. Документация Kubernetes, `kubectl explain` и `velero --help` открыты, подсказок нет. Экзамен засчитан при 70 % баллов, если решена обязательная задача: восстановление магазина из копии.',
    'Six tasks: five on fresh clusters and one question. The state of the cluster counts; which commands got you there is not checked. The Kubernetes documentation, `kubectl explain` and `velero --help` are open, and there are no hints. The exam passes at 70% of the points if the required task is solved: restoring the shop from a backup.',
  ),
  story: bi(
    'Неделя дежурства у команды хранения. В понедельник ночью удалили магазин, во вторник отчёты не получили свой диск, в среду обновление испортило базу, в четверг кончилось место под журналы, а в пятницу архиву нужно вернуть старый диск.',
    'An on-call week on the storage team. On Monday night the shop was deleted, on Tuesday the reports did not get their disk, on Wednesday an upgrade broke a database, on Thursday the logs ran out of room, and on Friday the archive needs its old disk back.',
  ),
  minutes: 45,
  pass: 0.7,
  retakeHours: 24,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: [restoreA, restoreB, pending, rollback, grow, retain, etcd],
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
        bi('Снимок мгновенный, но живёт в той же системе хранения и пропадёт вместе с ней.', 'A snapshot is instant but lives in the same storage system and is lost together with it.'),
        bi('Velero кладёт объекты и данные томов в хранилище объектов вне кластера.', 'Velero puts objects and volume data into an object store outside the cluster.'),
        bi('Снимок — быстрый откат перед рискованным изменением, копия Velero — защита от потери кластера или хранилища.', 'A snapshot is a quick way back before a risky change; a Velero backup protects against losing the cluster or the storage.'),
      ],
    },
  ],
};
