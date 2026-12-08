// deep.x.m09-snapshot — a snapshot of the card index. etcd is a row of cards
// (the API objects) with a revision counter. The camera takes a snapshot at
// revision R (the file etcd-snap.db); then someone deletes the namespace shop
// and someone creates the namespace after-backup; the restore puts the photo
// back, and the store is as it was at R: shop returns, after-backup is gone.
// A toggle adds the database volume of shop: the PVC object comes back, but
// the disk it pointed to was deleted with the namespace, so the claim is
// Lost; files on volumes are what Velero (module 6) keeps, not etcd.
// Break: the snapshot is restored into a new directory, but etcd.yaml still
// points at the old one, so nothing changes.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { type Act, type Frame, type Knob, type Params, type Scene } from '../../explainers/kit';
import type { Obj as Thing } from '../../../../engine/scene';

export interface Obj { id: string; kind: string; name: string; ns: string; rev: number; note?: 'lost' }
export interface PState {
  clock: string;
  rev: number;
  objs: Obj[];
  photo: { rev: number; clock: string; objs: Obj[] } | null;
  /** Pods of shop running on the nodes. */
  pods: number;
  disk: 'there' | 'gone' | 'none';
  restored: boolean;
}

const BASE: Obj[] = [
  { id: 'ns-default', kind: 'Namespace', name: 'default', ns: '', rev: 4 },
  { id: 'ns-shop', kind: 'Namespace', name: 'shop', ns: '', rev: 210 },
  { id: 'deploy', kind: 'Deployment', name: 'web', ns: 'shop', rev: 214 },
  { id: 'cm', kind: 'ConfigMap', name: 'web-config', ns: 'shop', rev: 212 },
  { id: 'secret', kind: 'Secret', name: 'db-password', ns: 'shop', rev: 213 },
];
const PVC: Obj = { id: 'pvc', kind: 'PersistentVolumeClaim', name: 'data-db', ns: 'shop', rev: 216 };

/** The objects left after a namespace is deleted. */
const without = (objs: Obj[], ns: string) => objs.filter((o) => o.ns !== ns && !(o.kind === 'Namespace' && o.name === ns));

export function run(p: Params, broken: Set<string>): Frame<PState>[] {
  const phase = Number(p.phase);
  const volume = !!p.volume;
  const late = p.snapAt === 'after';
  const frames: Frame<PState>[] = [];
  let st: PState = { clock: '09:55', rev: 216, objs: volume ? [...BASE, PVC] : BASE, photo: null, pods: 3, disk: volume ? 'there' : 'none', restored: false };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<PState>, stop?: Frame<PState>['stop']) => {
    st = { ...st, ...patch };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };
  push('start', volume ? bi(
    'В etcd лежат объекты кластера: пространство имён shop, его Deployment, ConfigMap, Secret и заявка на том data-db. Счётчик ревизий показывает номер последней записи. Данные базы лежат не в etcd, а на диске, который выдал том.',
    'etcd holds the cluster’s objects: the namespace shop, its Deployment, ConfigMap, Secret and the volume claim data-db. The revision counter shows the number of the last write. The database files are not in etcd but on the disk behind the volume.')
    : bi(
      'В etcd лежат объекты кластера, среди них пространство имён shop, его Deployment, ConfigMap и Secret. Счётчик ревизий показывает номер последней записи, и каждая запись в API увеличивает его на единицу.',
      'etcd holds the cluster’s objects: the namespace shop, its Deployment, ConfigMap and Secret. The revision counter shows the number of the last write, and every write to the API adds one to it.'), 'etcd', {});
  if (phase === 0) return frames;

  const snap = () => push('snap', fmt(bi(
    'В {c} администратор снимает снимок командой etcdctl snapshot save. Камера фотографирует все карточки на ревизии {r}, и файл etcd-snap.db уходит в хранилище вне кластера.',
    'At {c} the administrator takes a snapshot with etcdctl snapshot save. The camera photographs every card at revision {r}, and the file etcd-snap.db goes to storage outside the cluster.'), { c: st.clock, r: st.rev }), 'photo',
  { photo: { rev: st.rev, clock: st.clock, objs: st.objs } });
  const disaster = () => {
    push('delete', bi(
      'В 10:05 кто-то по ошибке удаляет пространство имён shop. Вместе с ним API-сервер удаляет все его объекты, а kubelet на узлах останавливает поды магазина.',
      'At 10:05 someone deletes the namespace shop by mistake. The API server deletes all its objects with it, and the kubelets on the nodes stop the shop pods.'), 'ns-shop',
    { clock: '10:05', rev: st.rev + (volume ? 9 : 8), objs: without(st.objs, 'shop'), pods: 0, disk: volume ? 'gone' : 'none' });
    if (volume) push('disk', bi('Заявка data-db удалена, и том с политикой Delete удаляется вместе с ней: диска с файлами базы больше нет.', 'The claim data-db is deleted, and its volume with the Delete policy goes with it: the disk with the database files no longer exists.'), 'disk', {});
    push('after', bi(
      'В 10:07 другая команда создаёт пространство имён after-backup и работает в нём. Кластер работает дальше, и счётчик ревизий растёт.',
      'At 10:07 another team creates the namespace after-backup and works in it. The cluster goes on, the revision counter grows.'), 'ns-after',
    { clock: '10:07', rev: st.rev + 3, objs: [...st.objs, { id: 'ns-after', kind: 'Namespace', name: 'after-backup', ns: '', rev: st.rev + 1 }] });
  };
  if (late) { disaster(); push('clock', bi('Наступает 10:08, время планового снимка.', 'It is 10:08, the time of the scheduled snapshot.'), 'photo', { clock: '10:08' }); snap(); }
  else { push('clock', bi('Наступает 10:00, время планового снимка.', 'It is 10:00, the time of the scheduled snapshot.'), 'photo', { clock: '10:00' }); snap(); disaster(); }
  if (phase === 1) return frames;

  if (broken.has('olddir')) {
    push('wrongdir', bi(
      'В 10:10 etcdutl snapshot restore разворачивает снимок в новый каталог /var/lib/etcd-restore. Но в манифесте etcd.yaml том данных по-прежнему указывает на /var/lib/etcd, и etcd запускается на старых данных.',
      'At 10:10 etcdutl snapshot restore unpacks the snapshot into the new directory /var/lib/etcd-restore. But in the manifest etcd.yaml the data volume still points at /var/lib/etcd, and etcd comes up on the old data.'), 'etcd',
    { clock: '10:10' },
    { tool: '$ kubectl get ns shop\nError from server (NotFound): namespaces "shop" not found', note: bi('Восстановленные данные лежат в новом каталоге, но etcd о нём не знает. Поменяйте в /etc/kubernetes/manifests/etcd.yaml путь hostPath тома etcd-data на /var/lib/etcd-restore, и kubelet перезапустит etcd на них.', 'The restored data is in the new directory, but etcd does not know about it. Change the hostPath of the etcd-data volume in /etc/kubernetes/manifests/etcd.yaml to /var/lib/etcd-restore, and the kubelet restarts etcd on it.') });
    return frames;
  }
  const photo = st.photo!;
  const shopBack = photo.objs.some((o) => o.id === 'ns-shop');
  push('restore', fmt(bi(
    'В 10:10 администратор останавливает API-сервер, разворачивает снимок командой etcdutl snapshot restore и запускает etcd на восстановленных данных. Картотека снова такая, какой была на ревизии {r} в {c}.',
    'At 10:10 the administrator stops the API server, unpacks the snapshot with etcdutl snapshot restore and starts etcd on the restored data. The card index is again as it was at revision {r} at {c}.'), { r: photo.rev, c: photo.clock }), 'etcd',
  { clock: '10:10', objs: photo.objs.map((o) => (o.id === 'pvc' ? { ...o, note: 'lost' as const } : o)), rev: photo.rev, restored: true });
  push('result', shopBack ? bi(
    'Пространство имён shop вернулось, и контроллеры снова создают его поды: kubelet запускает их на узлах. Пространства имён after-backup нет, потому что его создали после снимка, и всё записанное после снимка потеряно.',
    'The namespace shop is back, and the controllers create its pods again: the kubelets start them on the nodes. The namespace after-backup is gone, because it was created after the snapshot, and everything written after the snapshot is lost.')
    : bi(
      'Снимок сделан уже после удаления shop, поэтому восстановление его не вернуло, а after-backup остался: он был на фотографии. Снимок спасает только то, что было в кластере в момент съёмки.',
      'The snapshot was taken after shop had been deleted, so the restore did not bring it back, while after-backup stayed: it was in the photo. A snapshot saves only what the cluster had at the moment it was taken.'), shopBack ? 'ns-shop' : 'photo',
  { pods: shopBack ? 3 : 0 });
  if (volume && shopBack) {
    push('lost', bi(
      'Заявка data-db вернулась из снимка, но диска, на который она указывала, больше нет: заявка в состоянии Lost, и база не запускается. Снимок etcd хранит объекты API, а не файлы на томах; файлы сохраняет Velero.',
      'The claim data-db came back from the snapshot, but the disk it pointed to is gone: the claim is Lost, and the database does not start. An etcd snapshot keeps API objects, not files on volumes; Velero keeps the files.'), 'pvc', {},
    { tool: '$ kubectl -n shop get pvc data-db\nNAME      STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   AGE\ndata-db   Lost     pvc-8f3c2a1e-5b7d-4e9a-a6c1-2d4f6b8e0a13   0                         csi-hostpath   15m', note: bi('Объект PersistentVolumeClaim вернулся, а файлов базы нет. Для данных на томах нужен отдельный бэкап, например Velero со снимками томов или копированием файлов (модуль 6).', 'The PersistentVolumeClaim object is back, but the database files are not. Data on volumes needs a backup of its own, such as Velero with volume snapshots or file copies (module 6).') });
  }
  return frames;
}

const knobs: Knob[] = [
  { id: 'snapAt', label: bi('Когда снят снимок', 'When the snapshot was taken'), kind: 'choice', default: 'before', options: [
    { id: 'before', label: bi('В 10:00, до удаления shop', 'At 10:00, before shop was deleted') },
    { id: 'after', label: bi('В 10:08, после удаления shop', 'At 10:08, after shop was deleted') },
  ] },
  { id: 'volume', label: bi('А данные тома? У базы в shop есть том data-db', 'What about volume data? The database in shop has the volume data-db'), kind: 'toggle', default: false },
  // The whole morning plays by default: the snapshot, the accident, the restore.
  { id: 'phase', label: bi('Ход событий', 'The course of events'), kind: 'range', default: 2, hidden: true },
];

const actions: Act[] = [
  // Shortcuts to the key moments; Play and the step buttons walk through all of them.
  { id: 'day', label: bi('Прожить утро: снимок и беда', 'Live through the morning: the snapshot and the accident'), apply: (p) => p, goto: 'snap' },
  { id: 'restore', label: bi('Восстановить из снимка', 'Restore from the snapshot'), apply: (p) => p, goto: (f) => f.findIndex((x) => x.id === 'restore' || x.id === 'wrongdir') },
];

const objCard = (what: Bi) => ({ what, who: bi('Пишет API-сервер в etcd по запросам людей и контроллеров.', 'The API server writes it to etcd on the requests of people and controllers.') });

/** Seconds since midnight of a wall-clock time «HH:MM»: the model clock counts them. */
export function secondsOf(clock: string): number {
  const [hh, mm] = clock.split(':').map(Number);
  return hh * 3600 + mm * 60;
}
/** «HH:MM» for seconds since midnight, as the clock shows it. */
export function hhmm(sec: number): string {
  const m = Math.floor(sec / 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export const snapshotScene: Scene<PState> = {
  id: 'deep.x.m09-snapshot',
  title: bi('Снимок картотеки', 'A snapshot of the card index'),
  summary: bi(
    'Слева etcd: карточки объектов и счётчик ревизий. Справа камера и фотография, то есть файл снимка. Внизу узлы с подами магазина и диск тома. Пройдите утро, в которое снимают снимок и случается авария, затем восстановите кластер и сравните карточки с фотографией.',
    'Left: etcd with object cards and the revision counter. Right: the camera and the photo, that is the snapshot file. Below: the nodes with the shop pods and the volume disk. Live through a morning with a snapshot and an accident, then restore the cluster and compare the cards with the photo.'),
  legend: [
    { cls: 'sw-ok', text: bi('объект есть в etcd', 'the object is in etcd') },
    { cls: 'sw-err', text: bi('объект вернулся, но его данных нет', 'the object is back, but its data is not') },
    { cls: 'sw-env', text: bi('фотография: файл снимка', 'the photo: the snapshot file') },
  ],
  knobs,
  actions,
  breaks: [{ id: 'olddir', label: bi('Восстановить в новый каталог и не поправить etcd.yaml', 'Restore into a new directory and leave etcd.yaml unchanged') }],
  asks: [{
    id: 'snap-after',
    prompt: bi('Снимок снят в 10:00, пространство имён after-backup создано в 10:05, восстановление в 10:10. Будет ли after-backup в кластере после восстановления?', 'The snapshot is taken at 10:00, the namespace after-backup is created at 10:05, the restore happens at 10:10. Is after-backup in the cluster after the restore?'),
    options: [
      { id: 'no', text: bi('Нет, его нет на снимке', 'No, it is not in the snapshot') },
      { id: 'yes', text: bi('Да, восстановление только добавляет недостающее', 'Yes, a restore only adds what is missing') },
    ],
    trigger: (c) => c.kind === 'frame' && c.id === 'restore',
    resolve: (f) => (f.at(-1)!.state.objs.some((o: Obj) => o.id === 'ns-after') ? 'yes' : 'no'),
    why: bi('Восстановление не сливает снимок с текущими данными, а заменяет картотеку целиком. Всё, что записано после снимка, пропадает, поэтому снимки снимают часто и по расписанию.', 'A restore does not merge the snapshot with the current data; it replaces the whole card index. Everything written after the snapshot is lost, which is why snapshots are taken often and on a schedule.'),
  }],
  cards: {
    etcd: { title: 'etcd', what: bi('Хранилище всех объектов кластера. Счётчик ревизий растёт с каждой записью.', 'The store of every object of the cluster. The revision counter grows with every write.'), who: bi('Статический под etcd на узле control plane, данные в /var/lib/etcd.', 'The etcd static pod on a control-plane node, data in /var/lib/etcd.'), see: 'etcdctl endpoint status -w table' },
    photo: { title: 'etcd-snap.db', what: bi('Снимок — это копия всей базы etcd на одной ревизии в одном файле. Хранить его нужно вне кластера.', 'The snapshot: a copy of the whole etcd database at one revision in one file. Keep it outside the cluster.'), who: bi('Администратор командой etcdctl snapshot save или задание по расписанию.', 'The administrator with etcdctl snapshot save, or a scheduled job.'), see: 'etcdutl snapshot status etcd-snap.db -w table' },
    'ns-default': { title: 'Namespace default', ...objCard(bi('Пространство имён по умолчанию.', 'The default namespace.')), see: 'kubectl get ns' },
    'ns-shop': { title: 'Namespace shop', ...objCard(bi('Пространство имён магазина. При его удалении удаляются все объекты внутри.', 'The shop namespace. Deleting it deletes every object inside.')), see: 'kubectl get ns shop' },
    'ns-after': { title: 'Namespace after-backup', ...objCard(bi('Пространство имён, созданное после снимка.', 'A namespace created after the snapshot.')), see: 'kubectl get ns after-backup' },
    deploy: { title: 'Deployment shop/web', ...objCard(bi('Приложение магазина, три пода.', 'The shop application, three pods.')), see: 'kubectl -n shop get deploy' },
    cm: { title: 'ConfigMap shop/web-config', ...objCard(bi('Настройки приложения.', 'The application settings.')), see: 'kubectl -n shop get cm' },
    secret: { title: 'Secret shop/db-password', ...objCard(bi('Пароль базы. Снимок etcd содержит секреты, поэтому его хранят так же бережно, как ключи кластера.', 'The database password. An etcd snapshot contains secrets, so it is kept as carefully as the cluster keys.')), see: 'kubectl -n shop get secret' },
    pvc: { title: 'PVC shop/data-db', ...objCard(bi('Заявка на том базы. Сама заявка — объект API, а файлы базы лежат на диске тома.', 'The database volume claim. The claim is an API object, while the database files are on the volume’s disk.')), see: 'kubectl -n shop get pvc' },
    disk: { title: bi('Диск тома', 'The volume disk'), what: bi('Диск с файлами базы. Его нет в etcd, и снимок etcd его не сохраняет.', 'The disk with the database files. It is not in etcd, and an etcd snapshot does not keep it.'), who: bi('Драйвер CSI по заявке data-db.', 'The CSI driver for the claim data-db.'), see: 'kubectl get pv' },
    pods: { title: bi('Поды магазина', 'The shop pods'), what: bi('Процессы на узлах. Их запускает kubelet по объектам из etcd и останавливает, когда объектов нет.', 'Processes on the nodes. The kubelet starts them from the objects in etcd and stops them when the objects are gone.'), who: bi('ReplicaSet и kubelet.', 'The ReplicaSet and the kubelet.'), see: 'kubectl -n shop get pods -o wide' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 720 } : { w: 800, h: 496 }),
  run,
  time: (f) => secondsOf(f.state.clock),
  timeLabel: (sec) => hhmm(sec),
  clockAt: (size) => (size.w < 500 ? [296, 514] : [size.w - 96, 344]),
  // The living model: the drawer of etcd holds index cards and a revision
  // counter. The camera flashes and prints a photograph of the drawer; the
  // accident crosses cards out and throws them out of the drawer; the
  // restore lays the cards of the photograph back, and a card written after
  // the snapshot is left outside the drawer.
  objects(f, v) {
    const st = f.state;
    const N = v.narrow;
    const out: Thing[] = [];
    const E = N ? { x: 6, y: 8, w: 378, h: 290 } : { x: 20, y: 16, w: 420, h: 300 };
    out.push({ key: 'drawer', kind: 'box', ...E, label: 'etcd', props: { fam: 'store', shape: 'drawer' }, card: 'etcd' });
    out.push({ key: 'rev', kind: 'counter', x: E.x + E.w - 130, y: E.y + 4, w: 120, h: 40, label: t(bi('ревизия', 'revision')), props: { n: st.rev }, card: 'etcd', seq: 1 });
    const name = (o: Obj) => `${o.kind} ${o.ns ? `${o.ns}/` : ''}${o.name}`;
    const ids = ['ns-default', 'ns-shop', 'deploy', 'cm', 'secret', 'pvc', 'ns-after'];
    let row = 0;
    for (const id of ids) {
      const o = st.objs.find((x) => x.id === id);
      if (!o) continue;
      out.push({
        key: `card-${id}`, kind: 'card', x: E.x + 12, y: E.y + 48 + row++ * 34, w: E.w - 24, h: 28, label: name(o), state: o.note === 'lost' ? 'lost' : undefined,
        props: { rev: o.rev }, card: id, from: st.restored ? 'photo' : undefined, seq: st.restored ? 1 + row * 0.4 : 0,
      });
    }
    // A namespace written after the snapshot is not in the photograph: the restore leaves its card outside.
    const lostAfter = st.restored && !st.objs.some((o) => o.id === 'ns-after') && st.photo && !st.photo.objs.some((o) => o.id === 'ns-after');
    if (lostAfter) out.push({ key: 'card-ns-after', kind: 'card', x: E.x, y: N ? 500 : E.y + E.h + 10, w: N ? 260 : 320, h: 28, label: 'Namespace after-backup', state: 'struck', card: 'ns-after', seq: 2 });
    // The camera and the photograph (the snapshot file).
    const C = N ? { x: 6, y: 318 } : { x: 466, y: 24 };
    // The camera comes in at the time of the scheduled snapshot.
    if (f.id !== 'start') out.push({ key: 'camera', kind: 'camera', ...C, state: f.id === 'snap' ? 'flash' : 'idle', card: 'photo' });
    if (!st.photo) {
      if (f.id !== 'start') out.push({ key: 'nophoto', kind: 'text', x: N ? 84 : 466, y: N ? 326 : 96, w: 200, label: t(bi('Снимка пока нет', 'No snapshot yet')), state: 'muted', props: { size: 'small' }, card: 'photo' });
    } else {
      const Ph = N ? { x: 84, y: 306, w: 300, h: 186 } : { x: 548, y: 16, w: 236, h: 236 };
      out.push({
        key: 'photo', kind: 'photo', ...Ph, from: 'camera', seq: 1, card: 'photo',
        label: `etcd-snap.db · ${t(bi('ревизия', 'revision'))} ${st.photo.rev} · ${st.photo.clock}`,
        props: { lines: st.photo.objs.map(name), lh: N ? 18 : 24 },
      });
    }
    // The nodes with the shop pods, and the volume disk.
    const B = N ? { x: 6, y: 540, w: 378, h: 92 } : { x: 20, y: 368, w: 420, h: 112 };
    out.push({ key: 'nodes', kind: 'box', ...B, label: t(bi('Узлы: поды магазина', 'The nodes: shop pods')), props: { fam: 'node' }, card: 'pods' });
    for (let i = 0; i < 3; i++) {
      const pw = N ? 112 : 126;
      out.push({ key: `pod-${i}`, kind: 'pod', x: B.x + 10 + i * (pw + 8), y: B.y + (N ? 40 : 52), w: pw, h: 38, label: 'shop/web', sub: t(i < st.pods ? bi('работает', 'running') : bi('остановлен', 'stopped')), state: i < st.pods ? 'ready' : 'ghost', card: 'pods', seq: 2, motion: f.id === 'result' && i < st.pods ? 'layer' : undefined });
    }
    if (st.disk !== 'none') {
      const D = N ? { x: 6, y: 646 } : { x: 470, y: 368 };
      if (st.disk === 'there') out.push({ key: 'disk', kind: 'vessel', x: D.x + 4, y: D.y + 8, w: 44, h: 60, value: 0.7, card: 'disk' });
      out.push({ key: 'disk-t', kind: 'text', x: D.x + 60, y: D.y + 16, w: 240, label: t(st.disk === 'gone' ? bi('⨯ Диск тома удалён', '⨯ The volume disk is deleted') : bi('Диск тома: файлы базы', 'The volume disk: database files')), state: st.disk === 'gone' ? 'err' : undefined, props: { size: 'small' }, card: 'disk' });
      out.push({ key: 'disk-n', kind: 'text', x: D.x + 60, y: D.y + 34, w: 240, label: t(bi('не в etcd', 'not in etcd')), state: 'muted', props: { size: 'small' }, card: 'disk' });
    }
    return out;
  },
  below(f) {
    const ns = ['default', 'kube-system', ...f.state.objs.filter((o) => o.kind === 'Namespace' && o.name !== 'default').map((o) => o.name)];
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что покажет kubectl get ns', 'What kubectl get ns shows'))), h('pre.dx-term', {}, `$ kubectl get ns\nNAME           STATUS   AGE\n${ns.map((n) => `${n.padEnd(15)}Active   12d`).join('\n')}`));
  },
};
