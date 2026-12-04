// deep.m06-backup — what a Velero backup carries out of the cluster and what
// comes back. A cluster with the namespace shop (Deployment db, its pod, the
// Service db, the claim orders whose disk holds orders.txt) and an object
// store outside it. The learner picks how the volume is backed up (not at
// all, file system backup, a CSI snapshot, a CSI snapshot with data movement)
// and what the disaster is (the namespace deleted, or the whole cluster lost
// with its storage), then presses «Back up», «Disaster», «Restore». The
// objects fly to the store as cards; the volume's files fly as a separate
// item only when they are copied, a plain CSI snapshot leaves only a
// reference. A restore brings the objects back, and the files only when the
// backup has them or the snapshot it points to still exists.
//
// Command output is copied from velero main (pkg/cmd/cli/backup/create.go,
// pkg/cmd/cli/restore/create.go, pkg/cmd/util/output/backup_describer.go).

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, type Act, type Frame, type Knob, type Params, type Pt, type Scene } from '../../explainers/kit';

export type Vol = 'none' | 'fs' | 'csi' | 'move';
export type Outcome = 'both' | 'empty' | 'pending';
export const OBJS = ['ns', 'deploy', 'pod', 'svc', 'pvc', 'pv'] as const;
type ObjId = (typeof OBJS)[number];
const POD = 'db-6f8b9c7d4-x2k4q';
const PVN = 'pvc-3a91c0e7';
const NAMES: Record<ObjId, string> = { ns: 'namespace/shop', deploy: 'deployment/db', pod: `pod/${POD}`, svc: 'service/db', pvc: 'pvc/orders', pv: `pv/${PVN}` };
export const BACKUP: Record<Vol, string> = { none: 'shop-plain', fs: 'shop-full', csi: 'shop-snap', move: 'shop-move' };
const FLAGS: Record<Vol, string> = { none: ' --snapshot-volumes=false', fs: ' --default-volumes-to-fs-backup', csi: '', move: ' --snapshot-move-data' };
const STAMP = '20261203153012';

/** What /data/orders.txt looks like after the restore. */
export function outcome(vol: Vol, disaster: 'ns' | 'cluster'): Outcome {
  if (vol === 'none') return 'empty';
  if (vol === 'csi') return disaster === 'ns' ? 'both' : 'pending';
  return 'both';
}

export interface BState {
  cluster: 'old' | 'lost' | 'new';
  /** Objects of shop in the cluster. */
  objs: 'live' | 'gone' | 'back';
  disk: 'full' | 'empty' | 'none' | 'wait';
  snap: boolean;
  /** What lies in the object store for this backup. */
  store: { objs: boolean; vol: 'files' | 'data' | 'ref' | null };
  /** Things flying in this frame. */
  fly: 'objs-out' | 'vol-out' | 'objs-in' | 'vol-in' | 'snap' | null;
  pod: 'running' | 'gone' | 'init' | 'pending' | 'empty';
  lines: string[];
}

export function run(p: Params): Frame<BState>[] {
  const vol = p.vol as Vol;
  const dis = p.disaster === 'cluster' ? 'cluster' : 'ns';
  const phase = Number(p.phase);
  const name = BACKUP[vol];
  const frames: Frame<BState>[] = [];
  let st: BState = { cluster: 'old', objs: 'live', disk: 'full', snap: false, store: { objs: false, vol: null }, fly: null, pod: 'running', lines: [] };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<BState>) => {
    st = { ...st, fly: null, ...patch };
    frames.push({ id, caption, focus, state: st });
  };

  push('start', bi(
    'В пространстве имён shop работает база db: Deployment, его под, сервис и заявка orders. Под записал на диск заявки файл orders.txt с двумя заказами, а сам диск лежит в системе хранения кластера.',
    'The database db runs in the namespace shop: a Deployment, its pod, a Service and the claim orders. The pod has written the file orders.txt with two orders onto the claim’s disk, and the disk itself lies in the cluster’s storage system.'), 'ns', {});
  push('store', bi(
    'Справа хранилище объектов за пределами кластера, место хранения копий default. Velero складывает копии туда, поэтому авария в кластере до них не дотягивается.',
    'On the right is an object store outside the cluster, the backup location default. Velero puts backups there, so a disaster in the cluster does not reach them.'), 'bucket', {});
  if (phase < 1) return frames;

  const cmd = `$ velero backup create ${name} --include-namespaces shop${FLAGS[vol]} --wait`;
  push('b-start', fmt(bi(
    'Команда velero backup create создаёт объект Backup {b}. Velero читает через API все объекты пространства имён shop и связанный с заявкой PV.',
    'velero backup create creates the Backup object {b}. Velero reads through the API every object of the namespace shop and the PV bound to the claim.'), { b: name }), 'velero',
  { lines: [cmd, `Backup request "${name}" submitted successfully.`, 'Waiting for backup to complete. You may safely press ctrl-c to stop waiting - your backup will continue in the background.'] });
  push('b-objects', bi(
    'Velero складывает в хранилище описания пространства имён, Deployment, пода, сервиса, заявки и PV. Это описания объектов в формате JSON, а не данные с диска.',
    'Velero puts the objects into the store: the namespace, the Deployment, the pod, the Service, the claim and the PV. These are descriptions of the objects in JSON, not data from the disk.'), 'bucket', { store: { objs: true, vol: null }, fly: 'objs-out' });
  if (vol === 'none') {
    push('b-vol', bi(
      'Копировать тома Velero не просили, а флаг --snapshot-volumes=false ещё и запрещает снимки. Файл orders.txt в копию не попадает: в хранилище лежат только описания заявки и PV.',
      'Nobody asked to copy volumes, and --snapshot-volumes=false even forbids snapshots. The file orders.txt does not get into the backup: the store holds only the descriptions of the claim and the PV.'), 'disk', {});
  } else if (vol === 'fs') {
    push('b-vol', bi(
      'Агент node-agent на узле пода читает файлы тома из каталога пода и программой Kopia складывает их в хранилище. Теперь в копии есть и описания объектов, и файл orders.txt.',
      'The node-agent on the pod’s node reads the volume’s files from the pod directory and puts them into the store with the program Kopia. Now the backup holds both the object descriptions and the file orders.txt.'), 'agent', { store: { objs: true, vol: 'files' }, fly: 'vol-out' });
  } else {
    push('b-snap', bi(
      'Velero просит драйвер CSI снять снимок тома orders. Снимок появляется рядом с диском, в той же системе хранения, и Velero помечает его политикой Retain, чтобы удаление заявки его не тронуло.',
      'Velero asks the CSI driver to snapshot the volume orders. The snapshot appears next to the disk, in the same storage system, and Velero marks it with the Retain policy so that deleting the claim does not touch it.'), 'snapshot', { snap: true, fly: 'snap' });
    if (vol === 'csi') {
      push('b-ref', bi(
        'В хранилище объектов Velero кладёт только ссылку на снимок. Сами данные тома остаются в системе хранения кластера, рядом с диском.',
        'Into the object store Velero puts only a reference to the snapshot. The volume’s data itself stays in the cluster’s storage system, next to the disk.'), 'bucket', { store: { objs: true, vol: 'ref' }, fly: 'vol-out' });
    } else {
      push('b-move', bi(
        'Агент node-agent подключает снимок как временный том и программой Kopia переносит его данные в хранилище объектов. После этого снимок удаляется, и данные тома теперь лежат вне кластера.',
        'The node-agent mounts the snapshot as a temporary volume and moves its data into the object store with the program Kopia. Then the snapshot is deleted: the volume’s data now lies outside the cluster.'), 'agent', { store: { objs: true, vol: 'data' }, snap: false, fly: 'vol-out' });
    }
  }
  const volumes = vol === 'fs'
    ? ['  Velero-Native Snapshots: <none included>', '', '  CSI Snapshots: <none included>', '', '  Pod Volume Backups - kopia (specify --details for more information):', '    Completed:  1']
    : vol === 'none'
      ? ['  Velero-Native Snapshots: <none included>', '', '  CSI Snapshots: <none included>', '', '  Pod Volume Backups: <none included>']
      : ['  Velero-Native Snapshots: <none included>', '', '  CSI Snapshots:', '    shop/orders:', vol === 'csi' ? '      Snapshot: included, specify --details for more information' : '      Data Movement: included, specify --details for more information', '', '  Pod Volume Backups: <none included>'];
  push('b-done', fmt(bi(
    'Копия {b} готова. Команда velero backup describe показывает Phase: Completed и в разделе Backup Volumes перечисляет, что сохранено для тома orders.',
    'The backup {b} is ready. velero backup describe shows Phase: Completed and lists under Backup Volumes what was saved for the volume orders.'), { b: name }), 'bucket',
  { lines: [...st.lines, '...', `Backup completed with status: Completed. You may check for more information using the commands \`velero backup describe ${name}\` and \`velero backup logs ${name}\`.`, `$ velero backup describe ${name}`, '...', 'Phase:  Completed', '...', 'Backup Volumes:', ...volumes] });
  if (phase < 2) return frames;

  if (dis === 'ns') {
    push('d-ns', bi(
      'Случается авария, и кто-то удаляет пространство имён shop. Вместе с ним удаляются Deployment, под, сервис и заявка orders.',
      'A disaster: someone deletes the namespace shop. The Deployment, the pod, the Service and the claim orders are deleted with it.'), 'ns', { objs: 'gone', pod: 'gone', lines: [...st.lines, '$ kubectl delete namespace shop', 'namespace "shop" deleted'] });
    push('d-disk', st.snap
      ? bi('У класса хранения политика возврата Delete, поэтому вместе с заявкой удаляются PV и диск с файлом orders.txt. Снимок остаётся, потому что он помечен политикой Retain и от заявки не зависит.', 'The storage class has the Delete reclaim policy, so the PV and the disk with orders.txt are deleted together with the claim. The snapshot stays: it is marked Retain and does not depend on the claim.')
      : bi('У класса хранения политика возврата Delete, поэтому вместе с заявкой удаляются PV и диск с файлом orders.txt. В кластере не осталось ни объектов shop, ни данных.', 'The storage class has the Delete reclaim policy, so the PV and the disk with orders.txt are deleted together with the claim. Neither the objects of shop nor the data are left in the cluster.'), 'disk', { disk: 'none' });
  } else {
    push('d-cluster', bi(
      'Случается авария, и кластер теряется целиком, вместе с системой хранения. Пропали все объекты, диск с файлом orders.txt и снимки, а хранилище объектов за пределами кластера уцелело.',
      'A disaster: the whole cluster is lost, together with its storage system. All objects, the disk with orders.txt and the snapshots are gone, while the object store outside the cluster survived.'), 'cluster', { cluster: 'lost', objs: 'gone', pod: 'gone', disk: 'none', snap: false });
    push('d-new', bi(
      'Администратор создаёт новый кластер с тем же драйвером CSI и ставит в него Velero с тем же местом хранения копий. Копия видна и в новом кластере, потому что лежит вне старого.',
      'The administrator creates a new cluster with the same CSI driver and installs Velero in it with the same backup location. The backup is visible in the new cluster too, because it lies outside the old one.'), 'cluster', { cluster: 'new' });
  }
  if (phase < 3) return frames;

  const rname = `${name}-${STAMP}`;
  push('r-start', fmt(bi(
    'Команда velero restore create --from-backup {b} создаёт объект Restore. Velero читает копию из хранилища и создаёт объекты в порядке зависимостей: сначала пространство имён и заявку, потом Deployment, под и сервис.',
    'velero restore create --from-backup {b} creates a Restore object. Velero reads the backup from the store and creates objects in dependency order: the namespace and the claim first, then the Deployment, the pod and the Service.'), { b: name }), 'velero',
  { objs: 'back', pod: 'pending', fly: 'objs-in', lines: [...st.lines, `$ velero restore create --from-backup ${name} --wait`, `Restore request "${rname}" submitted successfully.`, 'Waiting for restore to complete. You may safely press ctrl-c to stop waiting - your restore will continue in the background.'] });
  const out = outcome(vol, dis);
  const done = `Restore completed with status: Completed. You may check for more information using the commands \`velero restore describe ${rname}\` and \`velero restore logs ${rname}\`.`;
  const cat = out === 'both' ? ['$ kubectl -n shop exec deploy/db -- cat /data/orders.txt', 'order-1', 'order-2'] : ["$ kubectl -n shop exec deploy/db -- cat /data/orders.txt", "cat: can't open '/data/orders.txt': No such file or directory", 'command terminated with exit code 1'];
  if (vol === 'none') {
    push('r-disk', bi(
      'Ни снимка, ни файлов в копии нет, а PV с политикой Delete без данных Velero не восстанавливает. Заявка orders получает от провизионера новый пустой диск.',
      'The backup holds neither a snapshot nor files, and Velero does not restore a PV with the Delete policy that has no data. The claim orders gets a new, empty disk from the provisioner.'), 'disk', { disk: 'empty' });
    push('r-end', bi(
      'Под db запускается на пустом диске, и файла orders.txt на нём нет. Объекты вернулись, а данные тома не вернулись.',
      'The pod db starts on the empty disk, and orders.txt is not there. The objects came back, and the volume’s data did not.'), 'pod', { pod: 'empty', lines: [...st.lines, '...', done, ...cat] });
  } else if (vol === 'fs') {
    push('r-disk', bi(
      'Заявка orders получает от провизионера новый пустой диск. Velero добавил в под служебный init-контейнер restore-wait, и база ждёт, пока он не закончит.',
      'The claim orders gets a new, empty disk from the provisioner. Velero has added the helper init container restore-wait to the pod, and the database waits until it finishes.'), 'disk', { disk: 'empty', pod: 'init' });
    push('r-fill', bi(
      'Агент node-agent достаёт файлы тома из хранилища и записывает их на новый диск через каталог пода. Файл orders.txt снова на месте, init-контейнер завершается, и база запускается.',
      'The node-agent takes the volume’s files from the store and writes them onto the new disk through the pod directory. orders.txt is back, the init container finishes, and the database starts.'), 'agent', { disk: 'full', fly: 'vol-in' });
    push('r-end', bi('Восстановление завершено: вернулись и объекты пространства имён shop, и файл orders.txt с двумя заказами.', 'The restore is complete: both the objects of the namespace shop and the file orders.txt with two orders are back.'), 'pod', { pod: 'running', lines: [...st.lines, '...', done, ...cat] });
  } else if (vol === 'move') {
    push('r-fill', bi(
      'Агент node-agent создаёт временный диск, записывает в него данные тома из хранилища программой Kopia и передаёт этот диск заявке orders.',
      'The node-agent creates a temporary disk, restores the volume’s data from the store into it with Kopia and hands that disk over to the claim orders.'), 'agent', { disk: 'full', fly: 'vol-in' });
    push('r-end', bi('Заявка orders привязана к диску с данными, и под db запускается. Вернулись и объекты, и файл orders.txt с двумя заказами.', 'The claim orders is bound to the disk with the data, and the pod db starts. Both the objects and orders.txt with two orders are back.'), 'pod', { pod: 'running', lines: [...st.lines, '...', done, ...cat] });
  } else if (dis === 'ns') {
    push('r-disk', bi(
      'Velero восстанавливает объект снимка, а заявка orders получает поле dataSource со ссылкой на него. Провизионер создаёт диск из снимка, который всё это время лежал в системе хранения.',
      'Velero restores the snapshot object, and the claim orders gets a dataSource field pointing to it. The provisioner creates a disk from the snapshot that lay in the storage system all along.'), 'snapshot', { disk: 'full' });
    push('r-end', bi('Под db запускается, и файл orders.txt на месте. Данные вернулись из снимка, потому что система хранения пережила аварию.', 'The pod db starts, and orders.txt is in place. The data came back from the snapshot, because the storage system survived the disaster.'), 'pod', { pod: 'running', lines: [...st.lines, '...', done, ...cat] });
  } else {
    push('r-disk', bi(
      'Velero восстанавливает объект снимка по ссылке из копии, но в системе хранения нового кластера такого снимка нет. Провизионер не может создать из него диск, и заявка orders остаётся в Pending.',
      'Velero restores the snapshot object from the reference in the backup, but the new cluster’s storage system has no such snapshot. The provisioner cannot create a disk from it, and the claim orders stays Pending.'), 'disk', { disk: 'wait' });
    push('r-end', bi('Под db ждёт диск и не запускается. Ссылка на снимок пережила аварию, а сам снимок пропал вместе со старой системой хранения.', 'The pod db waits for its disk and does not start. The reference to the snapshot survived the disaster, while the snapshot itself was lost with the old storage system.'), 'pod',
    { pod: 'pending', lines: [...st.lines, '$ kubectl -n shop get pvc orders', 'NAME     STATUS    VOLUME   CAPACITY   ACCESS MODES   STORAGECLASS      VOLUMEATTRIBUTESCLASS   AGE', 'orders   Pending                                      csi-hostpath-sc   <unset>                 2m'] });
  }
  return frames;
}

// ── scene ─────────────────────────────────────────────────────────────────

// Flags in option labels use U+2011 (non-breaking hyphen) so a label never wraps inside a flag.
const knobs: Knob[] = [
  { id: 'vol', label: bi('Как Velero копирует данные тома orders', 'How Velero copies the data of the volume orders'), kind: 'choice', default: 'none', group: bi('Резервная копия', 'The backup'), options: [
    { id: 'none', label: bi('Не копировать (\u2011\u2011snapshot\u2011volumes=false)', 'Do not copy (\u2011\u2011snapshot\u2011volumes=false)') },
    { id: 'fs', label: bi('Через файловую систему (\u2011\u2011default\u2011volumes\u2011to\u2011fs\u2011backup)', 'Through the file system (\u2011\u2011default\u2011volumes\u2011to\u2011fs\u2011backup)') },
    { id: 'csi', label: bi('Снимком CSI (сервер с \u2011\u2011features=EnableCSI)', 'With a CSI snapshot (server with \u2011\u2011features=EnableCSI)') },
    { id: 'move', label: bi('Снимком CSI с переносом данных (\u2011\u2011snapshot\u2011move\u2011data)', 'With a CSI snapshot and data movement (\u2011\u2011snapshot\u2011move\u2011data)') },
  ] },
  { id: 'disaster', label: bi('Что теряется при аварии', 'What the disaster takes away'), kind: 'choice', default: 'ns', group: bi('Авария', 'The disaster'), options: [
    { id: 'ns', label: bi('Пространство имён shop', 'The namespace shop') },
    { id: 'cluster', label: bi('Весь кластер вместе с системой хранения', 'The whole cluster with its storage system') },
  ] },
  { id: 'phase', label: bi('Шаг', 'Step'), kind: 'range', default: 0, hidden: true },
];

const actions: Act[] = [
  { id: 'backup', label: bi('Сделать копию', 'Back up'), apply: (p) => ({ ...p, phase: 1 }), when: (p) => Number(p.phase) === 0 },
  { id: 'disaster', label: bi('Устроить аварию', 'Cause the disaster'), apply: (p) => ({ ...p, phase: 2 }), when: (p) => Number(p.phase) === 1 },
  { id: 'restore', label: bi('Восстановить из копии', 'Restore from the backup'), apply: (p) => ({ ...p, phase: 3 }), when: (p) => Number(p.phase) === 2 },
  { id: 'reset', label: bi('Начать сначала', 'Start over'), apply: (p) => ({ ...p, phase: 0 }), when: (p) => Number(p.phase) > 0 },
];

const itemCard = (id: ObjId, what: Bi) => ({
  title: bi(`В хранилище: ${NAMES[id]}`, `In the store: ${NAMES[id]}`),
  what,
  who: bi('Velero при резервном копировании; файлы лежат в корзине под backups/<имя копии>/.', 'Velero during the backup; the files lie in the bucket under backups/<backup name>/.'),
  see: 'velero backup describe <backup> --details',
});

const OUT: Record<Outcome, Bi> = {
  both: bi('файл orders.txt вернётся с обоими заказами', 'orders.txt comes back with both orders'),
  empty: bi('под запустится на пустом диске без orders.txt', 'the pod starts on an empty disk without orders.txt'),
  pending: bi('заявка будет ждать диска, и под не запустится', 'the claim waits for a disk, and the pod does not start'),
};

export const backupScene: Scene<BState> = {
  id: 'deep.m06-backup',
  title: bi('Резервная копия Velero: что уезжает и что возвращается', 'A Velero backup: what leaves and what comes back'),
  summary: bi(
    'Слева кластер: пространство имён shop с объектами, Velero с агентом node-agent и внизу система хранения с диском. Справа хранилище объектов за пределами кластера. При копировании объекты улетают в хранилище карточками, а файлы тома, если их копируют, летят отдельным зелёным предметом; пунктирная карточка обозначает только ссылку на снимок. Бледные объекты удалены. Под схемой выводится результат команд velero и kubectl.',
    'On the left is the cluster: the namespace shop with its objects, Velero with the node-agent, and the storage system with the disk at the bottom. On the right is an object store outside the cluster. During a backup the objects fly to the store as cards, and the volume’s files as a separate green item when they are copied; a dashed card is only a reference to a snapshot. Pale objects are deleted. Under the drawing is the output of velero and kubectl.'),
  legend: [
    { cls: 'sw-x6-item', text: bi('описание объекта в хранилище', 'an object description in the store') },
    { cls: 'sw-x6-item-data', text: bi('данные тома в хранилище', 'volume data in the store') },
    { cls: 'sw-x6-item-ref', text: bi('ссылка на снимок в системе хранения кластера', 'a reference to a snapshot in the cluster’s storage') },
    { cls: 'sw-x6-disk', text: bi('диск с файлом orders.txt', 'the disk with orders.txt') },
    { cls: 'sw-x6-disk-empty', text: bi('пустой диск или диск, которого ждут', 'an empty disk or a disk being waited for') },
  ],
  knobs,
  actions,
  asks: [
    {
      id: 'what-goes',
      prompt: bi('Вы делаете копию тем способом копирования тома orders, который выбран сейчас в параметрах. Что окажется в хранилище объектов для этого тома?', 'You make a backup with the way of copying the volume orders chosen now in the parameters. What gets into the object store for this volume?'),
      options: [
        { id: 'nothing', text: bi('Ничего, кроме описаний заявки и PV', 'Nothing but the descriptions of the claim and the PV') },
        { id: 'files', text: bi('Данные тома, вынесенные из кластера', 'The volume’s data, carried out of the cluster') },
        { id: 'ref', text: bi('Только ссылка на снимок в системе хранения', 'Only a reference to a snapshot in the storage system') },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'backup',
      resolve: (f) => { const v = f.at(-1)!.state.store.vol; return v === 'ref' ? 'ref' : v ? 'files' : 'nothing'; },
      why: bi('Объекты Velero копирует всегда, а данные тома — только по просьбе. Копирование через файловую систему и перенос данных снимка выносят данные в хранилище объектов. Снимок без переноса остаётся в системе хранения кластера, и в копию попадает лишь ссылка на него.', 'Velero always copies the objects, and a volume’s data only when asked. File system backup and snapshot data movement carry the data into the object store. A snapshot without movement stays in the cluster’s storage system, and the backup gets only a reference to it.'),
    },
    {
      id: 'what-back',
      prompt: bi('Вы восстанавливаете shop из копии, сделанной выбранным сейчас способом, после выбранной сейчас аварии. Что будет с файлом /data/orders.txt?', 'You restore shop from the backup made the way chosen now, after the disaster chosen now. What becomes of /data/orders.txt?'),
      options: [
        { id: 'both', text: OUT.both },
        { id: 'empty', text: OUT.empty },
        { id: 'pending', text: OUT.pending },
      ],
      trigger: (c) => c.kind === 'action' && c.id === 'restore',
      resolve: (f) => { const s = f.at(-1)!.state; return s.pod === 'pending' ? 'pending' : s.pod === 'empty' ? 'empty' : 'both'; },
      why: bi('Объекты возвращаются всегда, потому что лежат в хранилище объектов. Файлы возвращаются, если копия хранит сами данные, или если снимок, на который она ссылается, пережил аварию в системе хранения. Без копии тома заявка получает новый пустой диск.', 'The objects always come back, because they lie in the object store. The files come back if the backup keeps the data itself, or if the snapshot it refers to survived the disaster in the storage system. Without a volume copy the claim gets a new, empty disk.'),
    },
  ],
  cards: {
    cluster: { title: bi('Кластер', 'The cluster'), what: bi('Кластер Kubernetes с системой хранения. При потере кластера целиком пропадают и объекты из etcd, и диски со снимками.', 'A Kubernetes cluster with a storage system. When the whole cluster is lost, both the objects in etcd and the disks with snapshots are gone.'), who: bi('Администратор кластера.', 'The cluster administrator.'), see: 'kubectl get nodes' },
    ns: { title: bi('Пространство имён shop', 'The namespace shop'), what: bi('Пространство имён приложения. Velero копирует его объекты по флагу --include-namespaces shop.', 'The application’s namespace. Velero copies its objects by the flag --include-namespaces shop.'), who: bi('Владелец приложения.', 'The application owner.'), see: 'kubectl get all,pvc -n shop' },
    deploy: { title: 'Deployment db', what: bi('Описывает базу целиком, то есть образ, число реплик и шаблон пода с заявкой orders.', 'The database’s description: the image, the replica count, the pod template with the claim orders.'), who: bi('Владелец приложения.', 'The application owner.'), see: 'kubectl -n shop get deploy db -o yaml' },
    pod: { title: bi(`Под ${POD}`, `The pod ${POD}`), what: bi('Под базы, в который заявка orders подключена в /data. Подпись под именем говорит, работает ли он, ждёт ли диска или ждёт init-контейнер restore-wait.', 'The database pod with the claim orders mounted at /data. The line under the name says whether it runs, waits for a disk or waits for the restore-wait init container.'), who: bi('Под создаёт ReplicaSet Deployment db, а при восстановлении его создаёт Velero.', 'The ReplicaSet of the Deployment db; Velero during a restore.'), see: 'kubectl -n shop get pod -o wide' },
    svc: { title: 'Service db', what: bi('Постоянный адрес базы внутри кластера. Velero копирует и восстанавливает его как обычный объект.', 'The database’s stable address inside the cluster. Velero copies and restores it as an ordinary object.'), who: bi('Владелец приложения.', 'The application owner.'), see: 'kubectl -n shop get svc db' },
    pvc: { title: bi('Заявка orders', 'The claim orders'), what: bi('Заявка на диск базы. При восстановлении она получает новый диск от провизионера, диск из снимка или диск с перенесёнными данными.', 'The claim for the database’s disk. On a restore it gets a new disk from the provisioner, a disk from a snapshot or a disk with moved data.'), who: bi('Заявку создаёт владелец приложения, а при восстановлении её создаёт Velero.', 'The application owner; Velero during a restore.'), see: 'kubectl -n shop get pvc orders' },
    pv: { title: `PV ${PVN}`, what: bi('Объект PV диска заявки orders с политикой возврата Delete: при удалении заявки удаляются и он, и диск.', 'The PV of the claim orders’ disk with the Delete reclaim policy: when the claim is deleted, both it and the disk go.'), who: bi('Провизионер драйвера CSI.', 'The CSI driver’s provisioner.'), see: `kubectl get pv ${PVN}` },
    disk: { title: bi('Диск с файлом orders.txt', 'The disk with orders.txt'), what: bi('Настоящий диск в системе хранения кластера. Пунктир означает, что диск пустой или что заявка его ещё ждёт.', 'The real disk in the cluster’s storage system. A dashed frame means the disk is empty or the claim still waits for it.'), who: bi('Драйвер CSI по вызову CreateVolume.', 'The CSI driver on CreateVolume.'), see: 'kubectl -n shop exec deploy/db -- cat /data/orders.txt' },
    snapshot: { title: bi('Снимок тома orders', 'The snapshot of the volume orders'), what: bi('Снимок CSI, который Velero просит снять при копировании. Он лежит в той же системе хранения, что и диск, и пропадает вместе с ней.', 'The CSI snapshot Velero asks for during a backup. It lies in the same storage system as the disk and is lost together with it.'), who: bi('Драйвер CSI по просьбе Velero.', 'The CSI driver at Velero’s request.'), see: 'kubectl get volumesnapshotcontent' },
    storage: { title: bi('Система хранения кластера', 'The cluster’s storage system'), what: bi('Хранилище, где драйвер CSI создаёт диски и снимки. Она часть кластера, поэтому копия, оставшаяся в ней, не переживёт её потерю.', 'The storage where the CSI driver creates disks and snapshots. It is part of the cluster, so a copy left in it does not survive its loss.'), who: bi('Администратор кластера.', 'The cluster administrator.'), see: 'kubectl get storageclass' },
    velero: { title: 'Velero', what: bi('Сервер Velero в пространстве имён velero. Он выполняет объекты Backup и Restore: читает и создаёт объекты через API и пишет копии в место хранения.', 'The Velero server in the namespace velero. It carries out Backup and Restore objects: it reads and creates objects through the API and writes backups to the storage location.'), who: bi('Администратор ставит его командой velero install.', 'The administrator installs it with velero install.'), see: 'velero backup get' },
    agent: { title: 'node-agent', what: bi('Агент Velero на каждом узле. Он читает файлы томов из каталогов подов при копировании через файловую систему, переносит данные снимков и записывает данные обратно при восстановлении.', 'Velero’s agent on every node. It reads volume files from pod directories for file system backup, moves snapshot data, and writes the data back on a restore.'), who: bi('DaemonSet node-agent, его ставит velero install --use-node-agent.', 'The DaemonSet node-agent, installed by velero install --use-node-agent.'), see: 'kubectl -n velero get pods -l name=node-agent' },
    bucket: { title: bi('Хранилище объектов, место хранения default', 'The object store, backup location default'), what: bi('Корзина S3 за пределами кластера. Velero хранит в ней копии, и авария в кластере их не трогает.', 'An S3 bucket outside the cluster. Velero keeps backups in it, and a disaster in the cluster does not touch them.'), who: bi('Объект BackupStorageLocation default указывает на неё; создаёт его velero install.', 'The BackupStorageLocation default points to it; velero install creates it.'), see: 'velero backup-location get' },
    'item-ns': itemCard('ns', bi('Описание пространства имён shop в JSON.', 'The description of the namespace shop in JSON.')),
    'item-deploy': itemCard('deploy', bi('Описание Deployment db в JSON, из него Velero создаст Deployment заново.', 'The description of the Deployment db in JSON, from which Velero recreates the Deployment.')),
    'item-pod': itemCard('pod', bi('Описание пода базы в JSON. Данных его тома в нём нет.', 'The description of the database pod in JSON. It holds none of its volume’s data.')),
    'item-svc': itemCard('svc', bi('Описание Service db в JSON.', 'The description of the Service db in JSON.')),
    'item-pvc': itemCard('pvc', bi('Описание заявки orders в JSON: размер, класс, режим доступа. Файлов диска в нём нет.', 'The description of the claim orders in JSON: size, class, access mode. It holds no files of the disk.')),
    'item-pv': itemCard('pv', bi('Описание PV в JSON. Без данных тома Velero его не восстанавливает, а просит провизионер создать новый диск.', 'The description of the PV in JSON. Without volume data Velero does not restore it but lets the provisioner create a new disk.')),
    'item-files': { title: bi('Файлы тома orders', 'The files of the volume orders'), what: bi('Файлы тома, которые node-agent прочитал из каталога пода и сохранил программой Kopia. Из них Velero заполняет новый диск при восстановлении.', 'The volume’s files that the node-agent read from the pod directory and saved with Kopia. From them Velero fills the new disk on a restore.'), who: bi('node-agent, объект PodVolumeBackup.', 'The node-agent, a PodVolumeBackup object.'), see: 'kubectl -n velero get podvolumebackups' },
    'item-data': { title: bi('Данные снимка тома orders', 'The snapshot data of the volume orders'), what: bi('Содержимое снимка, перенесённое в хранилище объектов. Сам снимок после переноса удалён, и копия от системы хранения кластера не зависит.', 'The snapshot’s contents moved into the object store. The snapshot itself is deleted after the move, and the backup does not depend on the cluster’s storage system.'), who: bi('Модуль переноса данных Velero в node-agent, объект DataUpload.', 'Velero’s data mover in the node-agent, a DataUpload object.'), see: 'kubectl -n velero get datauploads' },
    'item-ref': { title: bi('Ссылка на снимок', 'A reference to the snapshot'), what: bi('Описание VolumeSnapshotContent с идентификатором снимка в системе хранения. Самих данных здесь нет, поэтому, если снимок пропадёт, ссылка будет вести в пустоту.', 'The description of the VolumeSnapshotContent with the snapshot’s identifier in the storage system. The data itself is not here: if the snapshot is lost, the reference leads nowhere.'), who: bi('Velero при копировании со снимком CSI.', 'Velero during a backup with a CSI snapshot.'), see: 'velero backup describe <backup> --details' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 830 } : { w: 800, h: 460 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const st = f.state;
    const N = v.narrow;
    const L = N
      ? { cluster: [6, 6, 378, 444], ns: [14, 30, 362, 134], deploy: [22, 56, 170, 40], svc: [198, 56, 170, 40], pod: [22, 100, 170, 56], pvc: [198, 100, 170, 56], pv: [14, 172, 176, 42], velero: [198, 172, 178, 42], agent: [198, 220, 178, 42], storage: [14, 268, 362, 172], disk: [22, 294, 200, 90], snap: [230, 294, 138, 90], store: [6, 460, 378, 362] }
      : { cluster: [12, 12, 516, 436], ns: [24, 36, 330, 228], deploy: [36, 66, 145, 42], svc: [195, 66, 145, 42], pod: [36, 118, 145, 60], pvc: [195, 118, 145, 60], pv: [366, 206, 150, 58], velero: [366, 36, 150, 80], agent: [366, 124, 150, 72], storage: [24, 276, 492, 160], disk: [40, 306, 200, 116], snap: [260, 306, 140, 116], store: [544, 12, 244, 436] };
    const lost = st.cluster === 'lost';
    g.append(el('cluster', backupScene, '', rect(L.cluster[0], L.cluster[1], L.cluster[2], L.cluster[3], lost ? 'x6-cluster-lost' : 'x6-cluster', 10),
      text(L.cluster[0] + 10, L.cluster[1] + 16, t(lost ? bi('Кластер потерян', 'The cluster is lost') : st.cluster === 'new' ? bi('Новый кластер', 'A new cluster') : bi('Кластер', 'The cluster')), lost ? 'dx-big dx-errt' : 'dx-big')));
    const gone = st.objs === 'gone';
    const popIn = st.fly === 'objs-in' && v.animate ? 'dx-pop' : '';
    const ob = (id: ObjId | 'ns', r: number[], cls: string, l1: string, l2: string) =>
      g.append(el(id, backupScene, gone ? 'gone' : popIn, rect(r[0], r[1], r[2], r[3], cls, 6), text(r[0] + 8, r[1] + 16, l1, 'dx-small dx-mono'), l2 ? text(r[0] + 8, r[1] + 31, l2, 'dx-small dx-muted') : null));
    ob('ns', L.ns, 'x6-ns', 'namespace shop', '');
    ob('deploy', L.deploy, 'x6-obj', 'Deployment db', '');
    ob('svc', L.svc, 'x6-obj', 'Service db', '');
    const podLine = st.pod === 'running' ? 'Running' : st.pod === 'init' ? 'Init: restore-wait' : st.pod === 'pending' ? 'Pending' : st.pod === 'empty' ? t(bi('Running, диск пуст', 'Running, empty disk')) : '';
    ob('pod', L.pod, st.pod === 'running' || st.pod === 'empty' ? 'x6-pod' : 'x6-pod-wait', N ? 'pod db-…x2k4q' : `pod ${POD.slice(0, 14)}…`, podLine);
    ob('pvc', L.pvc, st.disk === 'wait' ? 'x6-obj-wait' : 'x6-obj', 'PVC orders', st.disk === 'wait' ? 'Pending' : st.objs === 'gone' ? '' : 'Bound');
    ob('pv', L.pv, 'x6-obj', `PV ${PVN}`, '');
    if (!lost) {
      g.append(el('velero', backupScene, '', rect(L.velero[0], L.velero[1], L.velero[2], L.velero[3], 'box-proc', 6), text(L.velero[0] + 8, L.velero[1] + 18, 'Velero', 'dx-big'), text(L.velero[0] + 8, L.velero[1] + 34, t(bi('сервер копий', 'backup server')), 'dx-small')));
      g.append(el('agent', backupScene, '', rect(L.agent[0], L.agent[1], L.agent[2], L.agent[3], 'box-proc', 6), text(L.agent[0] + 8, L.agent[1] + 18, 'node-agent', 'dx-big dx-mono'), text(L.agent[0] + 8, L.agent[1] + 34, t(bi('на каждом узле', 'on every node')), 'dx-small')));
    }
    g.append(el('storage', backupScene, lost ? 'gone' : '', rect(L.storage[0], L.storage[1], L.storage[2], L.storage[3], 'x6-storage', 8), text(L.storage[0] + 8, L.storage[1] + 16, t(bi('Система хранения', 'Storage system')), 'dx-small dx-muted')));
    const d = L.disk;
    if (st.disk !== 'none') {
      const files = st.disk === 'full' ? ['orders.txt:', '  order-1', '  order-2'] : st.disk === 'empty' ? [t(bi('пустой диск', 'an empty disk'))] : [t(bi('ждёт диск', 'waiting for a disk'))];
      g.append(el('disk', backupScene, st.fly === 'vol-in' && v.animate ? 'dx-pop' : '', rect(d[0], d[1], d[2], d[3], st.disk === 'full' ? 'x6-disk' : 'x6-disk-empty', 8),
        text(d[0] + 10, d[1] + 18, t(bi('диск заявки orders', 'the disk of orders')), 'dx-small'),
        ...files.map((l, i) => text(d[0] + 10, d[1] + 36 + i * 14, l, 'dx-small dx-mono'))));
    } else {
      g.append(el('disk', backupScene, 'gone', rect(d[0], d[1], d[2], d[3], 'x6-disk-empty', 8), text(d[0] + 10, d[1] + 18, t(bi('диск удалён', 'disk deleted')), 'dx-small')));
    }
    if (st.snap) {
      const r = L.snap;
      g.append(el('snapshot', backupScene, st.fly === 'snap' && v.animate ? 'dx-pop' : '', rect(r[0], r[1], r[2], r[3], 'x6-frozen', 6),
        text(r[0] + 8, r[1] + 18, t(bi('снимок', 'snapshot')), 'dx-small'), text(r[0] + 8, r[1] + 34, 'orders.txt', 'dx-small dx-mono'), text(r[0] + 8, r[1] + 48, 'Retain', 'dx-small dx-muted')));
    }
    // the object store
    const S = L.store;
    g.append(el('bucket', backupScene, '', rect(S[0], S[1], S[2], S[3], 'x6-store', 10),
      text(S[0] + 10, S[1] + 18, t(bi('Хранилище объектов (S3)', 'Object store (S3)')), 'dx-big'),
      text(S[0] + 10, S[1] + 34, st.store.objs ? `backups/${BACKUP[v.p.vol as Vol]}/` : t(bi('копий пока нет', 'no backups yet')), 'dx-small dx-mono')));
    const ih = N ? 34 : 36, gap = N ? 40 : 42, iy0 = S[1] + (N ? 46 : 50);
    const objPos: Record<ObjId, number[]> = { ns: L.ns, deploy: L.deploy, pod: L.pod, svc: L.svc, pvc: L.pvc, pv: L.pv };
    const slot = (i: number): Pt => [S[0] + 10, iy0 + i * gap];
    if (st.store.objs) {
      OBJS.forEach((id, i) => {
        const from: Pt | undefined = st.fly === 'objs-out' ? [objPos[id][0], objPos[id][1]] : undefined;
        g.append(el(`item-${id}`, backupScene, '', mover(from, slot(i), v, rect(0, 0, S[2] - 20, ih, 'x6-item', 4), text(8, ih / 2 + 4, NAMES[id], 'dx-small dx-mono'))));
      });
    }
    if (st.store.vol) {
      const id = st.store.vol === 'files' ? 'item-files' : st.store.vol === 'data' ? 'item-data' : 'item-ref';
      const label = st.store.vol === 'files' ? t(bi('файлы тома orders (Kopia)', 'files of orders (Kopia)')) : st.store.vol === 'data' ? t(bi('данные снимка orders (Kopia)', 'snapshot data of orders (Kopia)')) : t(bi('ссылка на снимок orders', 'reference to the orders snapshot'));
      const from: Pt | undefined = st.fly === 'vol-out' ? (st.store.vol === 'ref' ? [L.velero[0], L.velero[1]] : [L.agent[0], L.agent[1]]) : undefined;
      g.append(el(id, backupScene, '', mover(from, slot(6), v, rect(0, 0, S[2] - 20, ih, st.store.vol === 'ref' ? 'x6-item-ref' : 'x6-item-data', 4), text(8, ih / 2 + 4, label, 'dx-small'))));
    }
    // copies flying back on a restore
    if (st.fly === 'objs-in' || st.fly === 'vol-in') {
      const from = slot(st.fly === 'objs-in' ? 2 : 6);
      const to: Pt = st.fly === 'objs-in' ? [L.ns[0] + L.ns[2] / 2, L.ns[1] + L.ns[3] / 2] : [d[0] + d[2] / 2, d[1] + d[3] / 2];
      g.append(el(st.fly === 'objs-in' ? 'velero' : 'agent', backupScene, '', mover([from[0] + 100, from[1] + 18], to, v, envelope(st.fly === 'objs-in' ? [t(bi('объекты shop', 'objects of shop'))] : ['orders.txt'], 'ok', 120))));
    }
  },
  below(f) {
    if (!f.state.lines.length) return null;
    return h('div.dx-below', {}, h('h5', {}, t(bi('Что печатают команды', 'What the commands print'))), h('pre.dx-term', {}, f.state.lines.join('\n')));
  },
  delta(_prev, _next, c, _p0, p1) {
    if (c.kind !== 'param' || c.id === 'phase') return null;
    const o = outcome(p1.vol as Vol, p1.disaster === 'cluster' ? 'cluster' : 'ns');
    return { ru: `При таком способе копирования и такой аварии после восстановления ${OUT[o].ru}.`, en: `With this way of copying and this disaster, after the restore ${OUT[o].en}.` };
  },
};
