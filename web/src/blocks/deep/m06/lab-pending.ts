// Homework lab deep.m06.lab-pending (cluster simulator): three applications
// whose pods are stuck in Pending because of their claims, each for a different
// reason of the module: a class that does not exist, a static disk that is
// too small, a local disk on another node. The statement describes the
// result and the constraints, not the steps.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import { practiceLesson } from '../practice';
import { claim, pv as pvYaml } from './l2-pv-pvc';
import { REPORT_POD, TOPO } from './l5-topology';
import { podYaml } from './l6-snapshots';
import { bound, cluster, file, obj, prior, pvc, ready, term } from './shared';
import { V, srcs } from './sources';

const API_CLAIM = claim('api-data', '1Gi', 'ReadWriteOnce', 'fast');
const REPORTS_CLAIM = claim('reports', '5Gi', 'ReadWriteOnce', 'manual');
const DB_CLAIM = claim('db-data', '1Gi', 'ReadWriteOnce', 'local');
const LOCAL_CLASS = `apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: local
provisioner: kubernetes.io/no-provisioner
volumeBindingMode: Immediate
`;
/** A local disk with node affinity to one node, as an administrator creates it. */
const localPv = (name: string, node: string) => `apiVersion: v1
kind: PersistentVolume
metadata:
  name: ${name}
spec:
  capacity:
    storage: 1Gi
  accessModes: [ReadWriteOnce]
  persistentVolumeReclaimPolicy: Retain
  storageClassName: local
  local:
    path: /mnt/disks/${name}
  nodeAffinity:
    required:
      nodeSelectorTerms:
      - matchExpressions:
        - key: kubernetes.io/hostname
          operator: In
          values: [${node}]
`;
const DB_POD = REPORT_POD.replace(/report\b/g, 'db').replace('claimName: reports', 'claimName: db-data');

const SETUP = cluster(
  {
    ...TOPO,
    manifests: [
      LOCAL_CLASS,
      pvYaml('pv-reports', '2Gi', ['ReadWriteOnce'], '/mnt/disks/pv-reports'),
      localPv('local-db', 'worker-1'),
      API_CLAIM,
      REPORTS_CLAIM,
      DB_CLAIM,
      podYaml('api', { '/data': 'api-data' }),
      podYaml('reports', { '/data': 'reports' }),
      DB_POD,
    ],
  },
  [file('api-data.yaml', API_CLAIM), file('reports.yaml', REPORTS_CLAIM), file('db.yaml', DB_POD)],
);

const req = (f: Facts, name: string) => String(pvc(f, name)?.spec?.resources?.requests?.storage ?? '');
const gi = (q: string) => (/^(\d+)Gi$/.test(q) ? Number(q.slice(0, -2)) : 0);

export const labPending: Lesson = practiceLesson({
  id: 'deep.m06.lab-pending',
  title: bi('Лабораторная модуля 6: почему заявки ждут в Pending', 'Module 6 lab: why the claims are stuck in Pending'),
  theory: { slug: 'pv-pvc', title: bi('Постоянные тома: PV и PVC', 'Persistent volumes: PV and PVC') },
  summary: bi('Найти, почему поды трёх приложений ждут свои тома, и запустить их, сохранив объём заявок и данные локального диска.', 'Find out why the pods of three applications wait for their volumes, and start them while keeping the claims’ sizes and the local disk’s data.'),
  minutes: 35,
  sources: srcs([V.pv, V.storageClasses, V.topology]),
  uses: ['deep.pvc', 'deep.pv', 'deep.storageclass', 'deep.wffc', 'deep.volume-topology', 'deep.pv-binder', ...prior('deep.events')],
  intro: bi(
    'В кластере три приложения, `api`, `reports` и `db`, и поды всех трёх ждут в `Pending`, потому что их заявки не получили диски. Отчётам нужно не меньше 5 ГиБ. База `db` уже работала на локальном диске `local-db` узла worker-1, и данные на нём нужно сохранить. Класс хранения по умолчанию в кластере — `csi-hostpath-sc`. Найдите причину у каждого приложения по [[deep.events|событиям]] заявок и подов, а где их не хватает — сравнив заявку с дисками, и запустите все три пода.',
    'The cluster has three applications, `api`, `reports` and `db`, and the pods of all three are stuck in `Pending` because their claims got no disks. The reports need at least 5 GiB. The database `db` already ran on the local disk `local-db` of worker-1, and the data on it must be kept. The cluster’s default storage class is `csi-hostpath-sc`. Find the reason for each application from the [[deep.events|events]] of the claims and pods, and where they are not enough, by comparing the claim with the disks; then start all three pods.',
  ),
  sections: [...term('lab', SETUP, [
    {
      id: 'api',
      prompt: bi('Под `api` работает с привязанной заявкой `api-data`.', 'Pod `api` runs with the claim `api-data` bound.'),
      check: { when: (f) => ready(obj(f, 'Pod', 'api')) && bound(pvc(f, 'api-data')) },
    },
    {
      id: 'reports',
      prompt: bi('Под `reports` работает, а его заявка `reports` просит не меньше 5 ГиБ и привязана.', 'Pod `reports` runs, and its claim `reports` asks for at least 5 GiB and is bound.'),
      check: {
        when: (f) => ready(obj(f, 'Pod', 'reports')) && bound(pvc(f, 'reports')) && gi(req(f, 'reports')) >= 5,
        fail: [{ if: (f) => !!req(f, 'reports') && gi(req(f, 'reports')) < 5, say: bi('Заявку уменьшили, а отчётам по условию нужно не меньше 5 ГиБ. Дайте им диск нужного размера.', 'The claim was made smaller, while the reports need at least 5 GiB. Give them a disk of the needed size.') }],
      },
    },
    {
      id: 'db',
      prompt: bi('Под `db` работает, а его заявка `db-data` привязана к локальному диску `local-db` с данными.', 'Pod `db` runs, and its claim `db-data` is bound to the local disk `local-db` with the data.'),
      check: {
        when: (f) => ready(obj(f, 'Pod', 'db')) && pvc(f, 'db-data')?.spec?.volumeName === 'local-db' && bound(pvc(f, 'db-data')),
        fail: [{ if: (f) => !!pvc(f, 'db-data')?.spec?.volumeName && pvc(f, 'db-data')?.spec?.volumeName !== 'local-db', say: bi('Заявка `db-data` получила новый пустой диск, а данные базы остались на `local-db`. Под должен прийти к диску, а не наоборот.', 'The claim `db-data` got a new empty disk, while the database’s data stayed on `local-db`. The pod has to come to the disk, not the other way round.') }],
      },
    },
  ], bi('Кластер с узлами worker-1 и worker-2 и тремя застрявшими приложениями. Файлы `api-data.yaml`, `reports.yaml` и `db.yaml` лежат в домашнем каталоге.', 'A cluster with nodes worker-1 and worker-2 and three stuck applications. The files `api-data.yaml`, `reports.yaml` and `db.yaml` are in the home directory.'))],
});
