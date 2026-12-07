// deep.m06-flash — separate snapshots against one group snapshot. The
// database shop-db keeps its order table on the volume data and its log on the
// volume log, and writes every order twice: first a log record, then the
// order row. A snapshot is a flash that freezes a volume's contents into a
// frame beside it. Two separate snapshots flash the volumes at different
// instants while orders keep coming; a group snapshot flashes both at once.
// The frames are restored into a new database, which replays log records
// that have no row yet (crash recovery), and a check asks whether every order
// row has its log record.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, type Frame, type Knob, type Params, type Pt, type Scene } from '../../explainers/kit';

export interface Shot { n: number; sec: number }
export interface FState {
  log: number;
  data: number;
  sec: number;
  /** The volume being written in this frame and the order number. */
  pen: { vol: 'log' | 'data' | 'both'; n: number } | null;
  shots: { data?: Shot; log?: Shot };
  flash: 'data' | 'log' | 'both' | null;
  restored: { data: number; log: number; replayed: number[]; missing: number[]; checked: boolean } | null;
}

export interface FEff { group: boolean; first: 'log' | 'data'; gap: number }
export const effective = (p: Params): FEff => ({ group: p.how === 'group', first: p.first === 'data' ? 'data' : 'log', gap: Number(p.gap) });

const ORD = (n: number) => bi(`заказ ${n}`, `order ${n}`);

/** The restored database: rows from the data frame, records from the log frame, after replay. */
export function restoreFrom(data: number, log: number): { replayed: number[]; missing: number[] } {
  const replayed: number[] = [];
  const missing: number[] = [];
  for (let i = data + 1; i <= log; i++) replayed.push(i);
  for (let i = log + 1; i <= data; i++) missing.push(i);
  return { replayed, missing };
}

export function run(p: Params): Frame<FState>[] {
  const e = effective(p);
  const frames: Frame<FState>[] = [];
  let st: FState = { log: 3, data: 3, sec: 0, pen: null, shots: {}, flash: null, restored: null };
  const push = (id: string, caption: Bi, focus: string, patch: Partial<FState>, stop?: Frame<FState>['stop']) => {
    st = { ...st, pen: null, flash: null, ...patch };
    frames.push({ id, caption, focus, state: st, ...(stop ? { stop } : {}) });
  };

  push('start', bi(
    'База shop-db записывает каждый заказ дважды. Сначала она добавляет запись о заказе в журнал на томе log, потом строку заказа в таблицу на томе data. По журналу база после внезапного выключения узнаёт, какие строки нужно дописать.',
    'The database shop-db writes every order twice. First it adds a record about the order to the log on the volume log, then the order row to the table on the volume data. After a sudden power cut the database learns from the log which rows it has to add.'), 'db', {});
  push('o4-log', bi('Приходит заказ 4, и база первым делом записывает запись о нём в журнал на томе log.', 'Order 4 arrives, and the database first writes a record about it into the log on the volume log.'), 'vol-log', { log: 4, sec: 1, pen: { vol: 'log', n: 4 } });
  push('o4-data', bi('Затем база записывает строку заказа 4 в таблицу на томе data. Только теперь заказ 4 сохранён в обоих местах.', 'Then the database writes the row of order 4 into the table on the volume data. Only now is order 4 saved in both places.'), 'vol-data', { data: 4, sec: 2, pen: { vol: 'data', n: 4 } });
  push('o5-log', bi('Приходит заказ 5, и база записывает запись о нём в журнал. Строки заказа 5 в таблице ещё нет.', 'Order 5 arrives, and the database writes a record about it into the log. The table has no row of order 5 yet.'), 'vol-log', { log: 5, sec: 3, pen: { vol: 'log', n: 5 } });

  // the first flash: both volumes for a group snapshot, one volume otherwise
  if (e.group) {
    push('snap1', bi(
      'Драйвер снимает групповой снимок shop-group. На одно мгновение он ставит запись на обоих томах на паузу и замораживает их содержимое одновременно: в журнале пять записей, в таблице четыре строки, потому что строку заказа 5 база ещё не записала.',
      'The driver takes the group snapshot shop-group. For one instant it pauses writing on both volumes and freezes their contents at once: the log holds five records and the table four rows, because the database has not written the row of order 5 yet.'), 'group', { flash: 'both', shots: { data: { n: 4, sec: 3 }, log: { n: 5, sec: 3 } } });
  } else if (e.first === 'log') {
    push('snap1', bi(
      'Драйвер снимает отдельный снимок log-snap тома log. Вспышка замораживает журнал таким, каким он был в это мгновение: с пятью записями, последняя из них о заказе 5.',
      'The driver takes the separate snapshot log-snap of the volume log. The flash freezes the log as it was at that instant: with five records, the last of them about order 5.'), 'snap-log', { flash: 'log', shots: { log: { n: 5, sec: 3 } } });
  } else {
    push('snap1', bi(
      'Драйвер снимает отдельный снимок data-snap тома data. Вспышка замораживает таблицу с четырьмя строками: строку заказа 5 база записать ещё не успела.',
      'The driver takes the separate snapshot data-snap of the volume data. The flash freezes the table with four rows: the database has not written the row of order 5 yet.'), 'snap-data', { flash: 'data', shots: { data: { n: 4, sec: 3 } } });
  }
  const dataFrozen = !!st.shots.data;
  push('o5-data', dataFrozen
    ? bi('База дописывает строку заказа 5 в таблицу на томе data. В замороженный кадр снимка она уже не попадает: снимок остался таким, каким его сделала вспышка.', 'The database adds the row of order 5 to the table on the volume data. It no longer gets into the frozen frame of the snapshot: the snapshot stays as the flash made it.')
    : bi('База дописывает строку заказа 5 в таблицу на томе data. Том data ещё не снят, поэтому эта строка попадёт в его будущий снимок.', 'The database adds the row of order 5 to the table on the volume data. The volume data has not been snapped yet, so this row will get into its future snapshot.'), 'vol-data', { data: 5, sec: 4, pen: { vol: 'data', n: 5 } });

  // orders keep coming
  const more = e.group ? 1 : e.gap;
  for (let k = 1; k <= more; k++) {
    const n = 5 + k;
    push(`o${n}`, fmt(bi(
      'Приходит заказ {n}. База записывает запись о нём в журнал и сразу после этого строку в таблицу, так что оба тома растут, а уже снятые кадры не меняются.',
      'Order {n} arrives. The database writes its record into the log and right after that its row into the table, so both volumes grow while the frames already taken stay the same.'), { n }), 'db', { log: n, data: n, sec: 4 + k, pen: { vol: 'both', n } });
  }
  if (!e.group) {
    const second = e.first === 'log' ? 'data' : 'log';
    const n = 5 + e.gap;
    push('snap2', second === 'data'
      ? fmt(bi('Через {g} с после первого снимка драйвер снимает второй снимок data-snap тома data. В его кадре уже {n} строк заказов, а в кадре журнала log-snap записей только пять.', '{g} s after the first snapshot the driver takes the second snapshot data-snap of the volume data. Its frame already holds {n} order rows, while the log frame log-snap holds only five records.'), { g: e.gap + 1, n })
      : fmt(bi('Через {g} с после первого снимка драйвер снимает второй снимок log-snap тома log. В его кадре уже {n} записей, а в кадре таблицы data-snap строк только четыре.', '{g} s after the first snapshot the driver takes the second snapshot log-snap of the volume log. Its frame already holds {n} records, while the table frame data-snap holds only four rows.'), { g: e.gap + 1, n }),
    `snap-${second}`, { flash: second, shots: { ...st.shots, [second]: { n, sec: st.sec } } });
  }

  // restore and check
  const d = st.shots.data!.n, l = st.shots.log!.n;
  const r = restoreFrom(d, l);
  push('restore', bi(
    'Из двух снимков создаются две новые заявки с полем dataSource, и на них запускается база shop-db-restore. Она видит тома такими, какими их заморозили вспышки: каждый том согласован на момент сбоя, как если бы в мгновение его вспышки выключили питание.',
    'Two new claims with a dataSource field are created from the two snapshots, and the database shop-db-restore starts on them. It sees the volumes as the flashes froze them: each volume is crash-consistent, as if the power had been cut at the instant of its flash.'), 'restore', { restored: { data: d, log: l, replayed: [], missing: r.missing, checked: false } });
  push('replay', r.replayed.length
    ? fmt(bi('При запуске база читает журнал и находит записи о заказах {list}, строк которых нет в таблице. Она дописывает эти строки, так же как после выключения питания.', 'At start the database reads the log and finds records about orders {list} that have no rows in the table. It adds those rows, just as after a power cut.'), { list: r.replayed.join(', ') })
    : bi('При запуске база читает журнал, но в нём нет записей о заказах, которых не было бы в таблице, поэтому дописывать ей нечего.', 'At start the database reads the log, but it has no records about orders missing from the table, so there is nothing to add.'),
  'restore', { restored: { data: Math.max(d, l), log: l, replayed: r.replayed, missing: r.missing, checked: false } });
  const total = Math.max(d, l);
  if (r.missing.length) {
    push('check', fmt(bi(
      'Проверка находит в таблице заказы {list}, о которых в журнале нет ни одной записи. Строки попали в данные позже, чем был снят журнал, и база не может отличить их от испорченных.',
      'The check finds orders {list} in the table with no record in the log. The rows got into the data after the log was snapped, and the database cannot tell them from corrupted ones.'), { list: r.missing.join(', ') }), 'restore',
    { restored: { ...st.restored!, checked: true } },
    { tool: ['check: every order has a log record', ...r.missing.map((n) => `order ${n}: no log record`), `FAIL: ${r.missing.length} of ${total} orders have no log record`].join('\n'),
      note: bi('Два отдельных снимка поймали тома в разные мгновения, и таблица оказалась новее журнала. Снимите тома одним групповым снимком: вспышка заморозит их в одно мгновение, и база восстановится по журналу.', 'The two separate snapshots caught the volumes at different instants, and the table turned out newer than the log. Take the volumes with one group snapshot: the flash freezes them at one instant, and the database recovers by its log.') });
  } else {
    push('check', fmt(bi(
      'Проверка проходит, потому что у каждого из {n} заказов в таблице есть запись в журнале. Журнал на снимке был не старше таблицы, и всё, чего не хватало таблице, база дописала из журнала.',
      'The check passes: each of the {n} orders in the table has a record in the log. The log in the snapshot was not older than the table, and the database added from the log everything the table lacked.'), { n: total }), 'restore', { restored: { ...st.restored!, checked: true } });
  }
  return frames;
}

// ── scene ─────────────────────────────────────────────────────────────────

const SNAPS = bi('Снимки', 'Snapshots');
const knobs: Knob[] = [
  { id: 'how', label: bi('Как снимать тома data и log', 'How to snapshot the volumes data and log'), kind: 'choice', default: 'separate', group: SNAPS, options: [
    { id: 'separate', label: bi('Двумя отдельными VolumeSnapshot', 'Two separate VolumeSnapshots') },
    { id: 'group', label: bi('Одним VolumeGroupSnapshot', 'One VolumeGroupSnapshot') },
  ] },
  { id: 'first', label: bi('Какой том снимается первым, если снимки отдельные', 'Which volume is snapped first when the snapshots are separate'), kind: 'choice', default: 'log', group: SNAPS, options: [
    { id: 'log', label: bi('Сначала журнал log', 'The log first') },
    { id: 'data', label: bi('Сначала данные data', 'The data first') },
  ] },
  { id: 'gap', label: bi('Сколько заказов база записывает между двумя отдельными снимками', 'How many orders the database writes between the two separate snapshots'), kind: 'range', min: 1, max: 3, step: 1, default: 2, group: SNAPS },
];

const volCard = (v: 'data' | 'log') => ({
  title: bi(v === 'data' ? 'Том data: таблица заказов' : 'Том log: журнал', v === 'data' ? 'The volume data: the order table' : 'The volume log: the log'),
  what: v === 'data'
    ? bi('Заявка shop-data с таблицей заказов. Строку заказа база пишет сюда вторым шагом, после записи в журнал.', 'The claim shop-data with the order table. The database writes an order row here as the second step, after the log record.')
    : bi('Заявка shop-log с журналом базы. Запись о заказе база делает сюда первым шагом, поэтому журнал никогда не отстаёт от таблицы.', 'The claim shop-log with the database’s log. The database writes the record about an order here as the first step, so the log never lags behind the table.'),
  who: bi('Заявку создаёт владелец базы, а диск для неё создаёт провизионер драйвера CSI. На обеих заявках метка app=shop-db.', 'The database owner creates the claim, the CSI driver’s provisioner the disk. Both claims have the label app=shop-db.'),
  see: `kubectl get pvc shop-${v} --show-labels`,
});
const snapCard = (v: 'data' | 'log') => ({
  title: bi(`Снимок тома ${v}`, `The snapshot of the volume ${v}`),
  what: bi('Замороженный кадр хранит содержимое тома в то мгновение, когда сработала вспышка. Что база пишет на том потом, в кадр уже не попадает.', 'A frozen frame of the volume: its contents at the instant the flash went off. What the database writes to the volume later no longer gets into the frame.'),
  who: bi('Объект VolumeSnapshot создаёт пользователь или групповой снимок, сам снимок — драйвер CSI по вызову CreateSnapshot.', 'A user or a group snapshot creates the VolumeSnapshot object; the CSI driver makes the snapshot itself on CreateSnapshot.'),
  see: 'kubectl get volumesnapshot',
});

export const flashScene: Scene<FState> = {
  id: 'deep.m06-flash',
  title: bi('Отдельные снимки и групповой снимок', 'Separate snapshots and a group snapshot'),
  summary: bi(
    'Слева база shop-db, а посередине её тома с таблицей заказов data и журналом log. Конверт показывает, на какой том база пишет сейчас. Вспышка над томом изображает снимок: она замораживает содержимое тома в кадр справа от него, и дальше кадр не меняется. Пунктирная рамка вокруг обоих кадров обозначает групповой снимок. Справа база, восстановленная из кадров, и проверка: у каждого ли заказа есть запись в журнале.',
    'On the left is the database shop-db, in the middle its volumes: the order table data and the log. The envelope shows which volume the database writes to now. A flash over a volume is a snapshot: it freezes the volume’s contents into the frame to its right, and the frame does not change afterwards. A dashed frame around both frames is a group snapshot. On the right is the database restored from the frames, with the check: does every order have a record in the log.'),
  legend: [
    { cls: 'sw-x6-vol', text: bi('том, на который база пишет', 'a volume the database writes to') },
    { cls: 'sw-x6-flash', text: bi('вспышка: снимок в это мгновение', 'a flash: a snapshot at this instant') },
    { cls: 'sw-x6-frozen', text: bi('замороженный кадр снимка', 'the frozen frame of a snapshot') },
    { cls: 'sw-x6-group', text: bi('групповой снимок обоих томов', 'a group snapshot of both volumes') },
    { cls: 'sw-env', text: bi('запись заказа на том', 'an order being written to a volume') },
  ],
  knobs,
  asks: [{
    id: 'check',
    prompt: bi('Базу восстановили из снимков, снятых так, как сейчас выбрано в параметрах. Пройдёт ли проверка «у каждого заказа в таблице есть запись в журнале»?', 'The database was restored from snapshots taken as the parameters say now. Will the check “every order in the table has a record in the log” pass?'),
    options: [
      { id: 'yes', text: bi('Пройдёт: у каждого заказа найдётся запись', 'It passes: every order has a record') },
      { id: 'no', text: bi('Не пройдёт: у части заказов записи не будет', 'It fails: some orders have no record') },
    ],
    trigger: (c) => c.kind === 'frame' && c.id === 'check',
    resolve: (f) => (f.at(-1)!.state.restored?.missing.length ? 'no' : 'yes'),
    why: bi('Всё решает, не новее ли таблица на снимке, чем журнал. Журнал, снятый позже таблицы, база догонит сама, дописав строки по журналу. Таблица, снятая позже журнала, содержит заказы, о которых журнал ничего не знает, а групповой снимок такого не допускает: оба тома замораживаются в одно мгновение.', 'It all depends on whether the table in the snapshot is newer than the log. A log snapped later than the table the database catches up with itself by adding rows from the log. A table snapped later than the log holds orders the log knows nothing about, and a group snapshot rules that out: both volumes freeze at one instant.'),
  }],
  cards: {
    db: { title: bi('База shop-db', 'The database shop-db'), what: bi('Под с базой данных. Каждый заказ она пишет сначала в журнал, потом в таблицу, и по журналу умеет восстанавливаться после внезапного выключения.', 'A pod with a database. It writes every order to the log first and to the table second, and it can recover by the log after a sudden power cut.'), who: bi('StatefulSet shop-db.', 'The StatefulSet shop-db.'), see: 'kubectl get pod shop-db-0 -o wide' },
    env: { title: bi('Запись заказа', 'An order being written'), what: bi('Конверт показывает, что база пишет сейчас и на какой том: запись в журнал или строку в таблицу.', 'The envelope shows what the database writes now and to which volume: a log record or a table row.'), who: bi('База shop-db.', 'The database shop-db.'), see: 'kubectl exec shop-db-0 -- ls -l /data /log' },
    'vol-data': volCard('data'), 'vol-log': volCard('log'),
    'snap-data': snapCard('data'), 'snap-log': snapCard('log'),
    flash: { title: bi('Вспышка снимка', 'The snapshot flash'), what: bi('Мгновение, в которое драйвер снимает том. Отдельный снимок вспыхивает над одним томом, групповой — над обоими сразу.', 'The instant at which the driver takes the volume. A separate snapshot flashes over one volume, a group snapshot over both at once.'), who: bi('Драйвер CSI по вызову CreateSnapshot или CreateVolumeGroupSnapshot.', 'The CSI driver on CreateSnapshot or CreateVolumeGroupSnapshot.'), see: 'kubectl get volumesnapshotcontent' },
    group: { title: 'VolumeGroupSnapshot shop-group', what: bi('Групповой снимок выбирает заявки по метке app=shop-db и снимает их в одну точку времени. Для каждой заявки он создаёт свой VolumeSnapshot.', 'A group snapshot selects claims by the label app=shop-db and takes them at one point in time. For each claim it creates a VolumeSnapshot of its own.'), who: bi('Пользователь создаёт объект, контроллер снимков и external-snapshotter выполняют его через драйвер CSI.', 'A user creates the object; the snapshot controller and external-snapshotter carry it out through the CSI driver.'), see: 'kubectl get volumegroupsnapshot shop-group' },
    restore: { title: bi('Восстановленная база shop-db-restore', 'The restored database shop-db-restore'), what: bi('База на двух новых заявках, созданных из снимков полем dataSource. Зелёным отмечены строки, которые она дописала по журналу, красным — заказы без записи в журнале.', 'A database on two new claims created from the snapshots with the dataSource field. Green marks the rows it added from the log, red the orders without a log record.'), who: bi('Владелец базы создаёт заявки из снимков и запускает на них базу.', 'The database owner creates the claims from the snapshots and starts the database on them.'), see: 'kubectl get pvc -l app=shop-db-restore' },
  },
  size: (narrow) => (narrow ? { w: 390, h: 700 } : { w: 800, h: 430 }),
  run: (p) => run(p),
  draw(g, f, v) {
    const st = f.state;
    const N = v.narrow;
    const R = N
      ? { db: [6, 6, 378, 44], data: [6, 58, 186, 190], log: [198, 58, 186, 190], sdata: [6, 260, 186, 184], slog: [198, 260, 186, 184], group: [2, 254, 386, 196], rest: [6, 458, 378, 236] }
      : { db: [12, 150, 132, 110], data: [168, 16, 200, 196], log: [168, 222, 200, 196], sdata: [404, 20, 166, 188], slog: [404, 226, 166, 188], group: [396, 10, 182, 410], rest: [600, 16, 188, 402] };
    const RH = 18;
    g.append(el('db', flashScene, '', rect(R.db[0], R.db[1], R.db[2], R.db[3], 'box-proc', 8),
      text(R.db[0] + 10, R.db[1] + 20, 'shop-db', 'dx-mono dx-big'),
      text(R.db[0] + 10, R.db[1] + 36, t(fmt(bi('часы: 00:0{s}', 'clock: 00:0{s}'), { s: st.sec })), 'dx-small dx-mono')));
    const rows = (x: number, y: number, n: number, kind: 'data' | 'log', fresh: number | null) => {
      const out: SVGElement[] = [];
      for (let i = 1; i <= n; i++) {
        const label = kind === 'data' ? t(ORD(i)) : t(bi(`запись: заказ ${i}`, `record: order ${i}`));
        out.push(text(x, y + (i - 1) * RH, label, i === fresh ? 'dx-small x6-row-new' : 'dx-small'));
      }
      return out;
    };
    for (const kind of ['data', 'log'] as const) {
      const r = kind === 'data' ? R.data : R.log;
      const fresh = st.pen && (st.pen.vol === kind || st.pen.vol === 'both') ? st.pen.n : null;
      g.append(el(`vol-${kind}`, flashScene, '', rect(r[0], r[1], r[2], r[3], 'x6-vol', 6),
        text(r[0] + 8, r[1] + 18, t(bi(`том ${kind}`, `volume ${kind}`)), 'dx-big'),
        ...rows(r[0] + 12, r[1] + 40, st[kind], kind, fresh)));
      if (st.flash === kind || st.flash === 'both') g.append(el('flash', flashScene, '', rect(r[0] - 3, r[1] - 3, r[2] + 6, r[3] + 6, 'x6-flash', 8), text(r[0] + r[2] - 10, r[1] + 18, t(bi('вспышка', 'flash')), 'dx-small', 0, 'end')));
      const shot = st.shots[kind];
      const s = kind === 'data' ? R.sdata : R.slog;
      if (shot) {
        const name = st.flash === 'both' || (st.shots.data && st.shots.log && st.shots.data.sec === st.shots.log.sec) ? t(bi(`снимок ${kind}`, `${kind} snapshot`)) : `${kind}-snap`;
        g.append(el(`snap-${kind}`, flashScene, st.flash === kind || st.flash === 'both' ? (v.animate ? 'dx-pop' : '') : '', rect(s[0], s[1], s[2], s[3], 'x6-frozen', 4),
          text(s[0] + 8, s[1] + 16, name, 'dx-small dx-mono'),
          text(s[0] + 8, s[1] + 30, t(fmt(bi('снят в 00:0{s}', 'taken at 00:0{s}'), { s: shot.sec })), 'dx-small dx-muted'),
          ...rows(s[0] + 12, s[1] + 50, shot.n, kind, null)));
      } else {
        g.append(el(`snap-${kind}`, flashScene, 'pale', rect(s[0], s[1], s[2], s[3], 'x6-ghost', 4), text(s[0] + 8, s[1] + 16, t(bi('снимка пока нет', 'no snapshot yet')), 'dx-small dx-muted')));
      }
    }
    if (st.shots.data && st.shots.log && st.shots.data.sec === st.shots.log.sec) {
      const r = R.group;
      g.append(el('group', flashScene, '', rect(r[0], r[1], r[2], r[3], 'x6-group', 10), text(r[0] + r[2] / 2, r[1] + r[3] - 3, 'shop-group', 'dx-small dx-mono', 0, 'middle')));
    }
    // the write envelope
    if (st.pen) {
      const from: Pt = [R.db[0] + R.db[2] / 2, R.db[1] + R.db[3] / 2];
      const vol = st.pen.vol === 'data' ? R.data : R.log;
      const to: Pt = N ? [vol[0] + vol[2] / 2, vol[1] + 26] : [vol[0] - 4, vol[1] + vol[3] / 2];
      g.append(el('env', flashScene, '', mover(from, to, v, envelope([t(ORD(st.pen.n)), st.pen.vol === 'both' ? t(bi('журнал, затем таблица', 'log, then table')) : st.pen.vol === 'log' ? t(bi('в журнал', 'to the log')) : t(bi('в таблицу', 'to the table'))], '', N ? 140 : 130))));
    }
    // the restored database
    const r = R.rest;
    const rs = st.restored;
    const box = el('restore', flashScene, rs ? '' : 'pale', rect(r[0], r[1], r[2], r[3], rs?.checked && rs.missing.length ? 'box-err' : rs?.checked ? 'box-ok' : 'box', 6),
      text(r[0] + 8, r[1] + 18, 'shop-db-restore', 'dx-mono dx-big'),
      text(r[0] + 8, r[1] + 34, rs ? t(bi('из двух снимков', 'from the two snapshots')) : t(bi('ещё не создана', 'not created yet')), 'dx-small dx-muted'));
    if (rs) {
      for (let i = 1; i <= rs.data; i++) {
        const y = r[1] + 56 + (i - 1) * (N ? 18 : 20);
        const bad = rs.checked && rs.missing.includes(i);
        const fixed = rs.replayed.includes(i);
        const tail = bad ? t(bi('нет в журнале', 'not in the log')) : fixed ? t(bi('дописан по журналу', 'added from the log')) : rs.checked ? t(bi('есть в журнале', 'in the log')) : '';
        box.append(text(r[0] + 12, y, `${t(ORD(i))}${tail ? ': ' + tail : ''}`, bad ? 'dx-small x6-row-bad' : fixed ? 'dx-small x6-row-new' : 'dx-small'));
      }
    }
    g.append(box);
  },
  below(f) {
    const st = f.state;
    if (!st.shots.data && !st.shots.log) return null;
    const row = (kind: 'data' | 'log') => {
      const s = st.shots[kind];
      const name = st.shots.data && st.shots.log && st.shots.data.sec === st.shots.log.sec ? t(bi(`от shop-group, том ${kind}`, `from shop-group, volume ${kind}`)) : `${kind}-snap`;
      return h('tr', {}, h('td', {}, name), h('td', {}, `shop-${kind}`), h('td', {}, s ? `00:0${s.sec}` : '—'), h('td', {}, s ? (kind === 'data' ? t(bi(`строки заказов 1–${s.n}`, `order rows 1–${s.n}`)) : t(bi(`записи о заказах 1–${s.n}`, `records of orders 1–${s.n}`))) : '—'));
    };
    const rs = st.restored;
    return h('div.dx-below', {},
      h('h5', {}, t(bi('Что заморожено в снимках', 'What the snapshots froze'))),
      h('table.x6-table', {},
        h('tr', {}, ...[bi('Снимок', 'Snapshot'), bi('Заявка', 'Claim'), bi('Когда снят', 'Taken at'), bi('Что в кадре', 'What the frame holds')].map((c) => h('th', {}, t(c)))),
        row('data'), row('log')),
      rs?.checked ? h('p', {}, h('strong', {}, `${t(bi('Проверка', 'Check'))}: `), rs.missing.length
        ? t(fmt(bi('не пройдена, у заказов {l} нет записи в журнале.', 'failed, orders {l} have no log record.'), { l: rs.missing.join(', ') }))
        : t(bi('пройдена, у каждого заказа есть запись в журнале.', 'passed, every order has a log record.'))) : null);
  },
  delta(_prev, next, c) {
    if (c.kind !== 'param') return null;
    const end = next.at(-1)!.state.restored!;
    const d = next.at(-1)!.state.shots;
    const res = end.missing.length
      ? fmt(bi('таблица на снимке новее журнала, и проверка не пройдёт для заказов {l}', 'the table in the snapshot is newer than the log, and the check fails for orders {l}'), { l: end.missing.join(', ') })
      : bi('журнал на снимке не старше таблицы, и проверка пройдёт', 'the log in the snapshot is not older than the table, and the check passes');
    return {
      ru: `Теперь в кадре таблицы ${d.data!.n} строк, а в кадре журнала ${d.log!.n} записей, поэтому ${res.ru}.`,
      en: `Now the table frame holds ${d.data!.n} rows and the log frame ${d.log!.n} records, so ${res.en}.`,
    };
  },
};

