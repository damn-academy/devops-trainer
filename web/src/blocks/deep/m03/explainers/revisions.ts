// deep.revisions — etcd as an accounting ledger. Every write in the cluster
// gets the next line number of one shared ledger (the revision), and an object
// carries the number of the line where it last changed (resourceVersion). A
// controller reads through the API server with a place marker (watch from
// resourceVersion N) and, after a lost connection, continues from the marker. Two clients that edit the same
// ConfigMap meet the optimistic lock: the second write with a stale number
// gets 409 Conflict. Breaks: a write without resourceVersion silently loses the
// first change; compaction tears out the old pages and the returning watcher
// gets an ERROR event with code 410 (Expired). Messages are the real ones of kube.wasm 1.37.

import { s } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';

interface Line { rev: number; key: string; op: string }
type Spot = 'alice' | 'bob' | 'ledger' | 'obj' | 'watch';
interface Client { rv: number | null; color: string | null }
interface S {
  ledger: Line[];
  /** Lines at or below this revision were removed by compaction (0: none). */
  compacted: number;
  a: { rv: number; color: string } | null;
  watcher: { bookmark: number | null; online: boolean; got: string[]; error: string | null };
  alice: Client;
  bob: Client;
  env: { from?: Spot; to: Spot; lines: string[]; cls: '' | 'kill' | 'ok' } | null;
  conflict: string | null;
}

export const CONFLICT = 'Error from server (Conflict): error when replacing "a.yaml": Operation cannot be fulfilled on configmaps "a": the object has been modified; please apply your changes to the latest version and try again';
export const expired = (asked: number, compacted: number) =>
  `{"type":"ERROR","object":{"kind":"Status","apiVersion":"v1","metadata":{},"status":"Failure","message":"too old resource version: ${asked} (${compacted})","reason":"Expired","code":410}}`;

/** The optimistic lock of kube-apiserver: an update carrying a resourceVersion must carry the current one. */
export function accepts(current: number, sent: number | null): boolean {
  return sent === null || sent === current;
}

/** A watch from resourceVersion N works while N is not older than the compacted revision. */
export function canResume(bookmark: number, compacted: number): boolean {
  return bookmark >= compacted;
}

const START: Line[] = [
  { rev: 350, key: 'pods/default/web-1', op: 'MODIFIED' },
  { rev: 351, key: 'leases/kube-node-lease/worker-1', op: 'MODIFIED' },
  { rev: 352, key: 'events/default/web-1.18a', op: 'ADDED' },
];

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const away = !!p.away;
  const frames: Frame<S>[] = [];
  const base: S = { ledger: START, compacted: 0, a: null, watcher: { bookmark: null, online: false, got: [], error: null }, alice: { rv: null, color: null }, bob: { rv: null, color: null }, env: null, conflict: null };
  const prev = () => (frames.length ? frames[frames.length - 1].state : base);
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) => {
    frames.push({ id, caption, focus, state: { ...prev(), env: null, conflict: null, ...patch }, stop });
  };
  const write = (key: string, op: string): Line[] => {
    const l = prev().ledger;
    return [...l, { rev: l[l.length - 1].rev + 1, key, op }];
  };
  /** A change of ConfigMap a reaches the watcher at once only while it is online. */
  const seen = (rev: number) => {
    const w = prev().watcher;
    return w.online ? { ...w, bookmark: rev, got: [...w.got, `MODIFIED a ${rev}`] } : w;
  };

  push('create', bi('Журнал etcd — это бухгалтерская книга: каждая запись в кластере получает следующий номер строки. Вы создаёте ConfigMap a, запись ложится строкой 353, и этот номер становится resourceVersion объекта.',
    'The etcd log is an accounting ledger: every write in the cluster gets the next line number. You create the ConfigMap a, the write lands on line 353, and this number becomes the object’s resourceVersion.'),
  'ledger', { ledger: write('configmaps/default/a', 'ADDED'), a: { rv: 353, color: 'white' }, env: { from: 'alice', to: 'ledger', lines: ['create cm a', 'color: white'], cls: '' } });
  push('watch', bi('Контроллер просит у API-сервера список ConfigMap, запоминает номер 353 как закладку и открывает watch с этого номера. В книгу он сам не заглядывает: сервер будет пересказывать ему каждое изменение после строки 353.',
    'A controller asks the API server for the list of ConfigMaps, keeps 353 as its place marker and opens a watch from that number. It never looks into the ledger itself: the server will relay every change after line 353.'),
  'watch', { watcher: { bookmark: 353, online: true, got: [], error: null } });
  push('update', bi('Вы меняете цвет на blue. Запись ложится строкой 354, у объекта resourceVersion становится 354, а контроллер получает событие MODIFIED и передвигает закладку на 354.',
    'You change the colour to blue. The write lands on line 354, the object’s resourceVersion becomes 354, and the controller gets a MODIFIED event and moves its place marker to 354.'),
  'watch', { ledger: write('configmaps/default/a', 'MODIFIED'), a: { rv: 354, color: 'blue' }, watcher: seen(354), env: { from: 'ledger', to: 'watch', lines: ['MODIFIED a', 'resourceVersion 354'], cls: 'ok' } });
  push('other', bi('Кто-то создаёт под web-2, и он занимает строку 355. Счётчик у книги один на весь кластер, поэтому номер вырос, а у ConfigMap a остался 354: этот объект никто не трогал. Контроллер ConfigMap событие не получил.',
    'Someone creates the pod web-2, and it takes line 355. The ledger has one counter for the whole cluster, so the number grew, while ConfigMap a keeps 354: nobody touched it. The ConfigMap controller got no event.'),
  'ledger', { ledger: write('pods/default/web-2', 'ADDED') });
  if (away) {
    push('away', bi('У контроллера оборвалась связь с сервером. Он помнит закладку 354 и, когда вернётся, попросит всё, что было после неё. Пока его нет, правки продолжаются.',
      'The controller has lost its connection to the server. It remembers place marker 354 and, when it returns, will ask for everything after it. While it is away, edits go on.'),
    'watch', { watcher: { ...prev().watcher, online: false } });
  }
  push('read2', bi('Алиса и Борис почти одновременно читают ConfigMap a, чтобы поправить цвет. У обоих в руках копия с resourceVersion 354 и цветом blue.',
    'Alice and Bob read ConfigMap a at almost the same moment to change its colour. Both hold a copy with resourceVersion 354 and the colour blue.'),
  'obj', { alice: { rv: 354, color: 'blue' }, bob: { rv: 354, color: 'blue' }, env: { from: 'obj', to: 'alice', lines: ['a @ 354', 'color: blue'], cls: 'ok' } });
  push('alice', bi('Алиса отправляет замену с цветом green и номером 354. Номер совпадает с текущим, сервер принимает запись, она ложится строкой 356, и resourceVersion объекта становится 356.',
    'Alice sends a replace with the colour green and number 354. The number matches the current one, the server accepts the write, it lands on line 356, and the object’s resourceVersion becomes 356.'),
  'alice', { ledger: write('configmaps/default/a', 'MODIFIED'), a: { rv: 356, color: 'green' }, alice: { rv: 356, color: 'green' }, watcher: seen(356), env: { from: 'alice', to: 'ledger', lines: ['replace a @ 354', 'color: green'], cls: '' } });
  if (broken.has('norv')) {
    push('bob-norv', bi('Борис убрал из своего бланка resourceVersion и отправил замену с цветом red. Без номера сервер не может сравнить версии и принимает запись строкой 357. Зелёный цвет Алисы пропал, и ни она, ни Борис об этом не узнали.',
      'Bob removed resourceVersion from his form and sent a replace with the colour red. Without the number the server cannot compare versions and accepts the write on line 357. Alice’s green is gone, and neither she nor Bob learned about it.'),
    'bob', { ledger: write('configmaps/default/a', 'MODIFIED'), a: { rv: 357, color: 'red' }, bob: { rv: 357, color: 'red' }, watcher: seen(357), env: { from: 'bob', to: 'ledger', lines: ['replace a', 'color: red'], cls: 'kill' } },
    { tool: '$ kubectl replace -f a.yaml\nconfigmap/a replaced\n$ kubectl get cm a -o jsonpath=\'{.data.color}\'\nred',
      note: bi('Такую ошибку называют потерянным обновлением, потому что никто не увидел сообщения, а правка Алисы исчезла из объекта. Так бывает, когда клиент пишет объект целиком без resourceVersion. С номером сервер ответил бы 409 Conflict.',
        'This is a lost update: there is no error, and Alice’s edit has vanished. It happens when a client writes a whole object without resourceVersion. With the number the server would have answered 409 Conflict.') });
    return frames;
  }
  push('bob', bi('Борис отправляет замену с цветом red и тем же номером 354. Объект уже на 356, номер устарел, и сервер отвечает 409 Conflict. Запись не принята, правка Алисы цела.',
    'Bob sends a replace with the colour red and the same number 354. The object is already at 356, the number is stale, and the server answers 409 Conflict. The write is refused, and Alice’s edit is safe.'),
  'bob', { env: { from: 'bob', to: 'ledger', lines: ['replace a @ 354', 'color: red'], cls: 'kill' }, conflict: '409 Conflict' });
  push('retry', bi('Борис перечитывает объект, видит green и номер 356, решает, что red всё-таки нужен, и отправляет замену с номером 356. Запись принята строкой 357.',
    'Bob reads the object again, sees green and number 356, decides that red is still needed and sends a replace with number 356. The write is accepted on line 357.'),
  'bob', { ledger: write('configmaps/default/a', 'MODIFIED'), a: { rv: 357, color: 'red' }, bob: { rv: 357, color: 'red' }, watcher: seen(357), env: { from: 'bob', to: 'ledger', lines: ['replace a @ 356', 'color: red'], cls: '' } });
  if (!away) {
    push('live', bi('Контроллер был на связи всё это время и получил оба изменения сразу, строки 356 и 357. Отклонённая попытка Бориса в книгу не попала, и события о ней нет.',
      'The controller stayed connected the whole time and received both changes at once, lines 356 and 357. Bob’s refused attempt never entered the ledger, and there is no event about it.'),
    'watch', {});
    return frames;
  }
  if (broken.has('compacted')) {
    push('compact', bi('Пока контроллер отсутствовал, прошло пять минут, и kube-apiserver попросил etcd уплотнить историю до строки 357. Старые версии объектов стёрты, книга начинается с 357.',
      'While the controller was away, five minutes passed, and kube-apiserver asked etcd to compact the history up to line 357. The old versions of objects are erased, and the ledger now starts at 357.'),
    'ledger', { compacted: 357 });
    push('back', bi('Контроллер вернулся и просит watch с закладки 354. Этих страниц больше нет ни в etcd, ни в окне истории API-сервера, и сервер присылает событие ERROR с кодом 410 (Expired). Тогда контроллер заново читает список и открывает watch с его номера.',
      'The controller is back and asks for a watch from place marker 354. Those pages exist neither in etcd nor in the API server’s history window, so the server sends an ERROR event with code 410 (Expired). The controller then lists the objects again and opens a watch from that list’s number.'),
    'watch', { watcher: { ...prev().watcher, online: false, error: '410 (Expired)' }, env: { from: 'watch', to: 'ledger', lines: ['watch from 354'], cls: 'kill' } },
    { tool: `$ kubectl get --raw '/api/v1/namespaces/default/configmaps?watch=1&resourceVersion=354'\n${expired(354, 357)}`,
      note: bi('Это настоящий ответ kube-apiserver 1.37 во вкладке, только номера другие. Библиотека client-go при таком ответе сама перечитывает список, поэтому контроллеры его переживают.',
        'This is the real answer of kube-apiserver 1.37 in the tab; only the numbers differ. On this answer the client-go library lists again by itself, so controllers survive it.') });
    return frames;
  }
  push('back', bi('Контроллер вернулся и просит watch с закладки 354. Сервер находит в книге всё, что было после неё, и присылает два события MODIFIED, для строк 356 и 357. Ни одно изменение не потеряно.',
    'The controller is back and asks for a watch from place marker 354. The server finds everything after it in the ledger and sends two MODIFIED events, for lines 356 and 357. No change is lost.'),
  'watch', { watcher: { bookmark: 357, online: true, got: [...prev().watcher.got, 'MODIFIED a 356', 'MODIFIED a 357'], error: null }, env: { from: 'ledger', to: 'watch', lines: ['MODIFIED a 356', 'MODIFIED a 357'], cls: 'ok' } });
  return frames;
}

const SPOT = (n: boolean): Record<Spot, Pt> => n
  ? { alice: [95, 55], bob: [285, 55], ledger: [190, 200], obj: [100, 500], watch: [280, 500] }
  : { alice: [95, 95], bob: [95, 245], ledger: [370, 150], obj: [675, 85], watch: [675, 250] };

export const revisionsScene: Scene<S> = {
  id: 'deep.revisions',
  title: bi('Книга ревизий: resourceVersion, watch и уплотнение', 'The revision ledger: resourceVersion, watch and compaction'),
  summary: bi(
    'Посередине журнал etcd в виде бухгалтерской книги: каждая запись в кластере занимает следующую строку с номером. Справа ConfigMap a со своим resourceVersion и контроллер, который следит за ним через watch с закладкой: строки книги ему пересказывает API-сервер. Слева Алиса и Борис, которые правят один и тот же объект.',
    'In the middle is the etcd log drawn as an accounting ledger: every write in the cluster takes the next numbered line. On the right, the ConfigMap a with its resourceVersion and a controller that follows it through a watch with a place marker: the API server relays the ledger lines to it. On the left, Alice and Bob, who edit the same object.'),
  legend: [
    { cls: 'sw-env', text: bi('запрос на запись', 'a write request') },
    { cls: 'sw-ok', text: bi('ответ сервера или событие watch', 'a server answer or a watch event') },
    { cls: 'sw-kill', text: bi('отказ или потерянная правка', 'a refusal or a lost edit') },
    { cls: 'sw-pale', text: bi('строки, стёртые уплотнением', 'lines erased by compaction') },
  ],
  knobs: [
    { id: 'away', label: bi('У контроллера обрывается связь на время правок', 'The controller loses its connection during the edits'), kind: 'toggle', default: true },
  ],
  breaks: [
    { id: 'norv', label: bi('Борис пишет без resourceVersion (потерянное обновление)', 'Bob writes without resourceVersion (a lost update)') },
    { id: 'compacted', label: bi('Уплотнить историю, пока контроллера нет (код 410)', 'Compact the history while the controller is away (code 410)') },
  ],
  asks: [
    {
      id: 'stale',
      prompt: bi('Борис отправляет замену с `resourceVersion: 354`, а объект уже на 356. Что ответит сервер?', 'Bob sends a replace with `resourceVersion: 354`, while the object is already at 356. What will the server answer?'),
      options: [
        { id: 'ok', text: bi('Примет, и победит последняя запись', 'Accepts it: the last write wins') },
        { id: 'conflict', text: bi('Откажет с 409 Conflict', 'Refuses with 409 Conflict') },
        { id: 'merge', text: bi('Объединит правки Алисы и Бориса', 'Merges Alice’s and Bob’s edits') },
      ],
      trigger: (c) => c.kind === 'frame' && c.id === 'bob',
      resolve: (f) => (f.find((x) => x.id === 'bob')?.state.conflict ? 'conflict' : 'ok'),
      why: bi('Номер в бланке говорит, с какой версии Борис начинал. Сервер сравнивает его с текущим, и при расхождении замену не принимает: кто-то успел изменить объект раньше.', 'The number in the form says which version Bob started from. The server compares it with the current one and refuses the replace if they differ: someone changed the object first.'),
    },
    {
      id: 'compacted',
      prompt: bi('Контроллер вернётся с закладкой 354, а историю уплотнили до 357. Что он получит?', 'The controller returns with place marker 354, and the history was compacted up to 357. What will it get?'),
      options: [
        { id: 'events', text: bi('Пропущенные события 356 и 357', 'The missed events 356 and 357') },
        { id: 'expired', text: bi('Событие ERROR с кодом 410 (Expired), потому что этих страниц больше нет', 'An ERROR event with code 410 (Expired), because those pages are gone') },
        { id: 'nothing', text: bi('Ничего особенного, watch откроется как обычно', 'Nothing, the watch simply opens') },
      ],
      trigger: (c, p) => c.kind === 'break' && c.id === 'compacted' && c.on && !!p.away,
      resolve: (f) => (f.some((x) => x.state.watcher.error) ? 'expired' : 'events'),
      why: bi('После уплотнения книга начинается с 357, а продолжить с 354 значит прочитать строки, которых нет. Сервер присылает код 410 (Expired), и клиент начинает заново со свежего списка.', 'After compaction the ledger starts at 357, and continuing from 354 means reading lines that are gone. The server sends code 410 (Expired), and the client starts again from a fresh list.'),
    },
  ],
  cards: {
    ledger: { title: bi('Журнал ревизий etcd', 'The etcd revision log'), what: bi('Каждое изменение любого объекта получает номер из одного общего счётчика. Старые версии хранятся, пока их не сотрёт уплотнение.', 'Every change of any object gets a number from one shared counter. Old versions are kept until compaction erases them.'), who: bi('Пишет в журнал только kube-apiserver. Во вкладке это модель etcd в памяти с теми же ревизиями.', 'Only kube-apiserver writes to it. In the tab it is an in-memory model of etcd with the same revisions.'), see: 'kubectl get cm -o jsonpath={.metadata.resourceVersion}' },
    line: { title: bi('Строка журнала', 'A line of the log'), what: bi('Каждая строка хранит одну запись, то есть номер ревизии, ключ объекта вида /registry/<ресурс>/<пространство>/<имя> и то, что с ним сделали.', 'One write: the revision number, the object key /registry/<resource>/<namespace>/<name> and what happened to it.'), who: bi('Её создаёт etcd при каждой записи от kube-apiserver.', 'etcd creates it on every write from kube-apiserver.'), see: 'kubectl get --raw \'/api/v1/namespaces/default/configmaps?watch=1&resourceVersion=1\'' },
    obj: { title: 'ConfigMap a', what: bi('Объект и его resourceVersion — номер строки, где он изменился последний раз. Чужие записи этот номер не двигают.', 'The object and its resourceVersion, the number of the line where it last changed. Writes to other objects do not move it.'), who: bi('Номер выставляет kube-apiserver после записи в etcd.', 'kube-apiserver sets the number after the write to etcd.'), see: 'kubectl get cm a -o yaml' },
    watch: { title: bi('Контроллер с закладкой', 'A controller with a place marker'), what: bi('Watch — долгий запрос к API-серверу, на который сервер присылает события ADDED, MODIFIED и DELETED. Закладка — последний увиденный resourceVersion: с него watch продолжают после обрыва.', 'A watch is a long request to the API server, which sends ADDED, MODIFIED and DELETED events in reply. The place marker is the last resourceVersion seen: the watch resumes from it after a break.'), who: bi('Так работают все контроллеры, планировщик и kubelet; в терминале — kubectl get -w.', 'Every controller, the scheduler and kubelet work like this; in a terminal, kubectl get -w.'), see: 'kubectl get cm -w --output-watch-events' },
    alice: { title: bi('Алиса', 'Alice'), what: bi('Клиент, который прочитал объект и отправляет замену вместе с прочитанным resourceVersion.', 'A client that read the object and sends a replace together with the resourceVersion it read.'), who: bi('Человек с kubectl replace или программа с client-go.', 'A person with kubectl replace or a program with client-go.'), see: 'kubectl get cm a -o yaml > a.yaml' },
    bob: { title: bi('Борис', 'Bob'), what: bi('Второй клиент, который правит тот же объект с той же копией. Его замена приходит второй.', 'The second client, editing the same object from the same copy. His replace arrives second.'), who: bi('Человек или программа, как и Алиса.', 'A person or a program, like Alice.'), see: 'kubectl replace -f a.yaml' },
    conflict: { title: '409 Conflict', what: bi('Отказ сервера принять замену с устаревшим resourceVersion. Такую защиту называют оптимистической блокировкой, потому что никто ничего не запирает, а проверка идёт в момент записи.', 'The server refuses a replace with a stale resourceVersion. This is optimistic locking: nothing is locked, the check happens at the moment of the write.'), who: bi('Отвечает kube-apiserver; клиент должен перечитать объект и повторить.', 'kube-apiserver answers; the client must read the object again and retry.'), see: 'kubectl replace -f a.yaml' },
  },
  size: (n) => (n ? { w: 380, h: 640 } : { w: 790, h: 430 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const P = SPOT(n);
    // clients
    for (const who of ['alice', 'bob'] as const) {
      const c = st[who];
      const [x, y] = P[who];
      g.append(el(who, revisionsScene, '', rect(x - 80, y - 32, 160, 64, 'box-proc'),
        text(x, y - 12, t(who === 'alice' ? bi('Алиса', 'Alice') : bi('Борис', 'Bob')), 'dx-small', 0, 'middle'),
        text(x, y + 6, c.rv ? `a @ ${c.rv}` : t(bi('копии нет', 'no copy')), 'dx-mono dx-small', 0, 'middle'),
        c.color ? text(x, y + 22, `color: ${c.color}`, 'dx-mono dx-small dx-muted', 0, 'middle') : null));
    }
    // ledger
    const lx = n ? 20 : 230, ly = n ? 140 : 25, lw = n ? 340 : 290, rowH = n ? 26 : 30;
    const rows = st.ledger.slice(-9);
    g.append(el('ledger', revisionsScene, '', rect(lx, ly, lw, 36 + rows.length * rowH, 'box-kernel', 6),
      text(lx + 10, ly + 22, t(bi('etcd: книга ревизий', 'etcd: the revision ledger')), 'dx-small')));
    rows.forEach((r, i) => {
      const y = ly + 36 + i * rowH;
      const gone = st.compacted > 0 && r.rev < st.compacted;
      const mine = r.key.startsWith('configmaps');
      g.append(el('line', revisionsScene, gone ? 'pale' : '', rect(lx + 6, y + 2, lw - 12, rowH - 4, mine ? 'box-warn' : 'box', 3),
        text(lx + 14, y + rowH / 2 + 4, String(r.rev), 'dx-mono dx-small'),
        text(lx + 52, y + rowH / 2 + 4, `${r.key.length > (n ? 30 : 26) ? r.key.slice(0, n ? 29 : 25) + '…' : r.key}`, 'dx-mono dx-small'),
        text(lx + lw - 12, y + rowH / 2 + 4, r.op, 'dx-mono dx-small dx-muted', 0, 'end')));
      if (gone) g.append(s('line', { x1: lx + 6, y1: y + rowH / 2, x2: lx + lw - 6, y2: y + rowH / 2, class: 'wire-err' }) as SVGElement);
    });
    if (st.compacted) g.append(text(lx + lw / 2, ly + 40 + rows.length * rowH + 14, t(bi(`уплотнено до ${st.compacted}`, `compacted up to ${st.compacted}`)), 'dx-small dx-errt', 0, 'middle'));
    // object
    const [ox, oy] = P.obj;
    if (st.a) g.append(el('obj', revisionsScene, f.focus === 'alice' || f.focus === 'bob' ? 'dx-pop' : '', rect(ox - 90, oy - 40, 180, 80, 'box-ok'),
      text(ox, oy - 18, 'ConfigMap a', 'dx-small', 0, 'middle'),
      text(ox, oy + 2, `color: ${st.a.color}`, 'dx-mono dx-small', 0, 'middle'),
      text(ox, oy + 22, `resourceVersion: ${st.a.rv}`, 'dx-mono dx-small', 0, 'middle')));
    // watcher
    const [wx, wy] = P.watch;
    const w = st.watcher;
    if (w.bookmark !== null) {
      const got = w.got.slice(-3);
      g.append(el('watch', revisionsScene, w.online ? '' : 'pale', rect(wx - 90, wy - 50, 180, 100, w.error ? 'box-err' : 'box-proc'),
        text(wx, wy - 30, t(bi('контроллер, watch', 'controller, watch')), 'dx-small', 0, 'middle'),
        text(wx, wy - 12, t(bi(`закладка: ${w.bookmark}`, `marker: ${w.bookmark}`)), 'dx-mono dx-small', 0, 'middle'),
        text(wx, wy + 6, w.error ?? t(w.online ? bi('на связи', 'connected') : bi('связи нет', 'disconnected')), w.error ? 'dx-small dx-errt' : 'dx-small dx-muted', 0, 'middle'),
        ...got.map((x, i) => text(wx, wy + 22 + i * 13, x, 'dx-mono dx-small dx-okt', 0, 'middle'))));
    }
    if (st.conflict) {
      const [bx, by] = P.bob;
      g.append(el('conflict', revisionsScene, 'dx-pop dx-shake', rect(bx - 70, by + (n ? 40 : 42), 140, 30, 'box-err'), text(bx, by + (n ? 60 : 62), st.conflict, 'dx-mono dx-small', 0, 'middle')));
    }
    if (st.env) {
      // The envelope stops under the ledger, not on its lines, so it never hides them.
      const below: Pt = [lx + lw / 2, ly + 36 + rows.length * rowH + 60];
      const spot = (k: keyof typeof P): Pt => (k === 'ledger' ? below : P[k]);
      // An arriving envelope waits next to its box: above it, or below the clients at the top of the narrow layout.
      const HALF: Record<string, number> = { alice: 32, bob: 32, obj: 40, watch: 50 };
      const [tx, ty] = P[st.env.to];
      const half = HALF[st.env.to] ?? 0;
      const to: Pt = st.env.to === 'ledger' ? below : n && (st.env.to === 'alice' || st.env.to === 'bob') ? [tx, ty + half + 24] : [tx, ty - half - 24];
      const from = st.env.from ? spot(st.env.from) : undefined;
      g.append(mover(from, to, v, envelope(st.env.lines, st.env.cls, n ? 140 : 150)));
    }
  },
  delta(_prev, next, c, _p0, p1) {
    if (c.kind === 'break' && c.id === 'compacted' && !p1.away) return bi('Контроллер всё время на связи и получает события сразу, поэтому уплотнение ему не мешает: закладка всегда свежая.', 'The controller stays connected and gets events at once, so compaction does not hurt it: its place marker is always fresh.');
    if (c.kind === 'param' && c.id === 'away') return p1.away
      ? bi('Контроллер пропустит две правки, вернётся с закладкой 354 и дочитает их из книги.', 'The controller misses two edits, returns with place marker 354 and reads them from the ledger.')
      : bi('Контроллер на связи и получает каждое изменение сразу, по одному событию на строку.', 'The controller is connected and gets every change at once, one event per line.');
    void next;
    return null;
  },
};
