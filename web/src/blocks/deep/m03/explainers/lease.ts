// deep.lease-race — three copies of kube-controller-manager and one Lease
// object. All three try to write their name into the lease with the same
// resourceVersion; the API server accepts the first write and answers the
// other two with 409 Conflict, so exactly one copy leads. The leader renews
// the lease every two seconds; the others wait. "The leader hangs" stops the
// renewals: the copies wait out leaseDurationSeconds, race again, and a new
// leader takes over, while the controllers stand still for that time.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { el, envelope, mover, rect, text, type Frame, type Pt, type Scene } from '../../explainers/kit';

export type CopyId = 'a' | 'b' | 'c';
export type Role = 'starting' | 'leader' | 'waiting' | 'hung';
export interface LeaseState {
  t: number;
  holder: CopyId | null;
  renew: number | null;
  rv: number;
  transitions: number;
  roles: Record<CopyId, Role>;
  /** Writes in flight: who sends, with which resourceVersion, and whether the server accepts it. */
  writes: { from: CopyId; rv: number; ok: boolean; sent: boolean }[];
}

export const NAME: Record<CopyId, string> = { a: 'cp-1_3f9a', b: 'cp-2_8b1c', c: 'cp-3_c47e' };
const CLOCK = (sec: number) => `10:15:${String(sec).padStart(2, '0')}`;
/** The copy that held the lease before the restart; its renewTime is long past. */
export const OLD = { name: 'cp-1_09d2', renew: '10:01:47' };
export const CONFLICT = 'Error from server (Conflict): Operation cannot be fulfilled on leases.coordination.k8s.io "kube-controller-manager": the object has been modified; please apply your changes to the latest version and try again';

export function leaseRun(dur: number, hang: boolean): Frame<LeaseState>[] {
  const frames: Frame<LeaseState>[] = [];
  const st: LeaseState = { t: 0, holder: null, renew: null, rv: 4180, transitions: 0, roles: { a: 'starting', b: 'starting', c: 'starting' }, writes: [] };
  const push = (id: string, caption: Bi, focus: string, stop?: Frame<LeaseState>['stop']) =>
    frames.push({ id, caption, focus, state: { ...st, roles: { ...st.roles }, writes: st.writes.map((w) => ({ ...w })) }, stop });

  push('start', bi(
    'Запущены три копии kube-controller-manager на трёх узлах управляющего слоя. Вести контроллеры может только одна копия, поэтому каждая сначала читает аренду. Держателем в ней записана копия cp-1_09d2, работавшая до перезапуска, но срок её аренды давно истёк.',
    'Three copies of kube-controller-manager have started on three control-plane nodes. Only one copy may run the controllers, so each first reads the lease. It still names cp-1_09d2, the copy that ran before the restart, but that lease ran out long ago.'), 'lease');
  st.writes = (['a', 'b', 'c'] as CopyId[]).map((from) => ({ from, rv: 4180, ok: false, sent: true }));
  push('race', bi(
    'Все три копии почти одновременно отправляют одну и ту же запись: «держатель — я». В каждом запросе стоит resourceVersion 4180, который копия только что прочитала.',
    'All three copies send almost the same write at once: “the holder is me”. Each request carries resourceVersion 4180, the one the copy has just read.'), 'lease');
  st.writes = st.writes.map((w) => ({ ...w, sent: false, ok: w.from === 'a' }));
  st.rv = 4181; st.holder = 'a'; st.renew = 0; st.transitions = 1;
  st.roles = { a: 'leader', b: 'starting', c: 'starting' };
  push('won', bi(
    'API-сервер принял первую запись, и у аренды стал resourceVersion 4181. Две другие записи несут уже устаревший номер 4180, поэтому сервер ответил им 409 Conflict.',
    'The API server accepted the first write, and the lease now has resourceVersion 4181. The other two writes carry the outdated number 4180, so the server answered them with 409 Conflict.'), 'copy');
  st.writes = [];
  st.roles = { a: 'leader', b: 'waiting', c: 'waiting' };
  push('wait', fmt(bi(
    'Проигравшие копии перечитали аренду и увидели держателя {a}. Они не запускают контроллеры, а каждые две секунды проверяют, продлевается ли аренда.',
    'The losing copies have reread the lease and seen the holder {a}. They do not start their controllers but check every two seconds whether the lease is being renewed.'), { a: NAME.a }), 'copy');
  st.t = 2; st.renew = 2; st.rv = 4182;
  st.writes = [{ from: 'a', rv: 4181, ok: true, sent: false }];
  push('renew', bi(
    'Каждые две секунды лидер продлевает аренду, переписывая renewTime. Каждое продление — обычная запись в API-сервер, поэтому resourceVersion растёт.',
    'Every two seconds the leader renews the lease by rewriting renewTime. Each renewal is an ordinary write to the API server, so resourceVersion grows.'), 'lease');
  st.writes = [];
  st.t = 4; st.renew = 4; st.rv = 4183;
  push('check', fmt(bi(
    'Ожидающие копии сравнивают renewTime с часами: с последнего продления прошло меньше {d} секунд из leaseDurationSeconds, значит, лидер жив и надо ждать дальше.',
    'The waiting copies compare renewTime with the clock: less than {d} seconds of leaseDurationSeconds have passed since the last renewal, so the leader is alive and they keep waiting.'), { d: dur }), 'clock');
  if (!hang) return frames;

  st.roles = { ...st.roles, a: 'hung' };
  st.t = 4 + Math.floor(dur / 2);
  push('hang', bi(
    'Лидер завис, то есть процесс жив, но не отвечает и аренду не продлевает. Контроллеры в нём тоже стоят, а в аренде он по-прежнему записан держателем.',
    'The leader hangs: the process is alive but does not respond and does not renew the lease. The controllers inside it stand still too, and the lease still names it as the holder.'), 'copy', {
    tool: `$ kubectl -n kube-system get lease kube-controller-manager -o yaml\nspec:\n  holderIdentity: ${NAME.a}\n  leaseDurationSeconds: ${dur}\n  leaseTransitions: 1\n  renewTime: "2026-12-03T${CLOCK(4)}.000000Z"`,
    note: fmt(bi('renewTime не меняется. Другие копии займут аренду, только когда с этого времени пройдёт {d} секунд; до тех пор Deployment и наборы реплик никто не обслуживает.', 'renewTime does not change. The other copies take the lease only when {d} seconds have passed since that time; until then nobody serves Deployments and ReplicaSets.'), { d: dur }),
  });
  st.t = 4 + dur;
  st.writes = [{ from: 'b', rv: 4183, ok: false, sent: true }, { from: 'c', rv: 4183, ok: false, sent: true }];
  st.roles = { a: 'hung', b: 'starting', c: 'starting' };
  push('expired', fmt(bi(
    'Прошло {d} секунд без продления, и аренда считается свободной. Обе ожидающие копии отправляют запись «держатель — я» с resourceVersion 4183.',
    '{d} seconds have passed without a renewal, and the lease counts as free. Both waiting copies send the write “the holder is me” with resourceVersion 4183.'), { d: dur }), 'clock');
  st.writes = [{ from: 'b', rv: 4183, ok: true, sent: false }, { from: 'c', rv: 4183, ok: false, sent: false }];
  st.holder = 'b'; st.renew = 4 + dur; st.rv = 4184; st.transitions = 2;
  st.roles = { a: 'hung', b: 'leader', c: 'waiting' };
  push('takeover', fmt(bi(
    'Снова прошла только одна запись, лидером стала {b}, а leaseTransitions вырос до 2. Контроллеры не работали {d} секунд, пока шло ожидание.',
    'Again only one write got through: {b} became the leader, and leaseTransitions grew to 2. The controllers did not run for {d} seconds while the copies waited.'), { b: NAME.b, d: dur }), 'copy');
  st.writes = [{ from: 'a', rv: 4183, ok: false, sent: false }];
  st.t = 6 + dur;
  st.roles = { a: 'starting', b: 'leader', c: 'waiting' };
  push('wake', bi(
    'Прежний лидер очнулся и попробовал продлить аренду со своим старым resourceVersion. Сервер ответил 409 Conflict, и процесс завершился с сообщением leaderelection lost, чтобы перезапуститься уже ожидающей копией.',
    'The former leader has woken up and tried to renew the lease with its old resourceVersion. The server answered 409 Conflict, and the process exited with leaderelection lost to restart as a waiting copy.'), 'copy');
  return frames;
}

export const leaders = (f: Frame<LeaseState>) => (Object.values(f.state.roles) as Role[]).filter((r) => r === 'leader').length;

const POS = (n: boolean): Record<CopyId, Pt> => (n
  ? { a: [80, 60], b: [300, 60], c: [190, 470] }
  : { a: [110, 90], b: [110, 330], c: [750, 210] });
const LEASE = (n: boolean) => (n ? { x: 40, y: 160, w: 300, hgt: 190 } : { x: 290, y: 110, w: 300, hgt: 200 });

const ROLE: Record<Role, Bi> = {
  starting: bi('пробует занять', 'trying to take it'),
  leader: bi('лидер: контроллеры работают', 'leader: controllers run'),
  waiting: bi('ждёт', 'waiting'),
  hung: bi('завис', 'hung'),
};

export const leaseScene: Scene<LeaseState> = {
  id: 'deep.lease-race',
  title: bi('Гонка за аренду', 'The race for the lease'),
  summary: bi(
    'В середине аренда — маленький объект Lease, в котором записано, кто сейчас держит роль. Вокруг три копии kube-controller-manager. Конверты — их записи в аренду: зелёный принят сервером, красный отвергнут с 409 Conflict.',
    'In the middle is the lease, a small Lease object that records who holds the role now. Around it are three copies of kube-controller-manager. The envelopes are their writes to the lease: a green one was accepted by the server, a red one rejected with 409 Conflict.'),
  legend: [
    { cls: 'sw-ok', text: bi('лидер, только в этой копии работают контроллеры', 'the leader: controllers run only in this copy') },
    { cls: 'sw-env', text: bi('запись в аренду в пути', 'a write to the lease on its way') },
    { cls: 'sw-kill', text: bi('запись отвергнута: 409 Conflict', 'the write was rejected: 409 Conflict') },
    { cls: 'sw-zombie', text: bi('копия зависла', 'the copy hangs') },
  ],
  knobs: [
    { id: 'duration', label: bi('Срок аренды (leaseDurationSeconds)', 'Lease term (leaseDurationSeconds)'), kind: 'choice', default: '15', group: bi('Аренда', 'Lease'), options: [
      { id: '10', label: bi('10 с', '10 s') },
      { id: '15', label: bi('15 с', '15 s') },
      { id: '30', label: bi('30 с', '30 s') },
    ] },
  ],
  breaks: [{ id: 'hang', label: bi('Лидер завис', 'The leader hangs') }],
  asks: [{
    id: 'race',
    prompt: bi('Три копии одновременно пишут своё имя в аренду с одним и тем же resourceVersion. Сколько записей примет API-сервер?', 'Three copies write their names into the lease at once with the same resourceVersion. How many writes does the API server accept?'),
    options: [
      { id: 'one', text: bi('Одну, остальные получат 409 Conflict', 'One, the others get 409 Conflict') },
      { id: 'all', text: bi('Все три, победит последняя', 'All three, the last one wins') },
      { id: 'none', text: bi('Ни одной, нужна блокировка', 'None, a lock is needed') },
    ],
    trigger: (c) => c.kind === 'frame' && c.id === 'won',
    resolve: (f) => (f.some((x) => x.id === 'won' && (x.state as LeaseState).writes.filter((w) => w.ok).length === 1) ? 'one' : 'all'),
    why: bi('Первая запись меняет resourceVersion аренды. Две другие несут старый номер, и API-сервер отвергает их: замена объекта с устаревшим resourceVersion не проходит. Отдельная блокировка не нужна.', 'The first write changes the lease’s resourceVersion. The other two carry the old number, and the API server rejects them: replacing an object with an outdated resourceVersion fails. No separate lock is needed.'),
  }],
  cards: {
    lease: {
      title: bi('Аренда (Lease)', 'Lease'),
      what: bi('Небольшой объект группы `coordination.k8s.io`, который говорит, кто сейчас держит некоторую роль: в нём записаны держатель (`holderIdentity`), срок аренды (`leaseDurationSeconds`) и время последнего продления (`renewTime`). Если продления не было дольше срока, аренда считается свободной.', 'A small object of the `coordination.k8s.io` group that says who holds a role now: it records the holder (`holderIdentity`), the term (`leaseDurationSeconds`) and the time of the last renewal (`renewTime`). If there has been no renewal for longer than the term, the lease counts as free.'),
      who: bi('Аренду kube-controller-manager в пространстве kube-system создаёт и продлевает сам лидер. Во вкладке тренажёра программа запущена в одной копии с выключенным выбором лидера, поэтому такой аренды там нет; на рабочем кластере её показывает команда ниже.', 'The leader itself creates and renews the kube-controller-manager lease in kube-system. In the trainer tab the program runs as a single copy with leader election turned off, so this lease does not exist there; on a production cluster the command below shows it.'),
      see: 'kubectl -n kube-system get lease kube-controller-manager -o yaml',
    },
    copy: {
      title: bi('Копия kube-controller-manager', 'A copy of kube-controller-manager'),
      what: bi('Выбор лидера позволяет запустить несколько копий программы так, чтобы работала только одна. Каждая копия пытается записать своё имя в одну и ту же аренду, и запись удаётся только той, что успела первой. Остальные ждут и следят за арендой.', 'Leader election lets several copies of a program run so that only one works. Each copy tries to write its name into the same lease, and only the one that gets there first succeeds. The others wait and watch the lease.'),
      who: bi('Копии запускает kubelet каждого узла управляющего слоя как статические поды; имя держателя состоит из имени узла и случайного номера.', 'The kubelet of each control-plane node starts the copies as static pods; the holder name consists of the node name and a random number.'),
      see: 'kubectl -n kube-system get pods -l component=kube-controller-manager -o wide',
    },
    clock: {
      title: bi('Часы и срок аренды', 'The clock and the lease term'),
      what: bi('Ожидающие копии сравнивают renewTime из аренды со своими часами. У kube-controller-manager по умолчанию срок 15 секунд, продление каждые 2 секунды, а если продлить не удаётся 10 секунд, лидер сам отказывается от роли. Чем длиннее срок, тем дольше кластер стоит без контроллеров после сбоя лидера.', 'The waiting copies compare the lease’s renewTime with their own clock. kube-controller-manager defaults to a 15-second term, a renewal every 2 seconds, and a leader that cannot renew for 10 seconds gives up the role itself. The longer the term, the longer the cluster stands without controllers after the leader fails.'),
      who: bi('Сроки задают флаги --leader-elect-lease-duration, --leader-elect-renew-deadline и --leader-elect-retry-period.', 'The flags --leader-elect-lease-duration, --leader-elect-renew-deadline and --leader-elect-retry-period set the timings.'),
      see: 'kubectl -n kube-system get lease',
    },
  },
  size: (n) => (n ? { w: 380, h: 540 } : { w: 860, h: 420 }),
  run: (p, broken) => leaseRun(Number(p.duration ?? 15), broken.has('hang')),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const pos = POS(n);
    const L = LEASE(n);
    // clock
    g.append(el('clock', leaseScene, '', rect(n ? 130 : 370, n ? 112 : 30, 140, 34, 'chip', 6),
      text(n ? 200 : 440, n ? 134 : 52, `t = ${st.t} ${t(bi('с', 's'))}`, 'dx-mono', 0, 'middle')));
    // the lease
    const rows: [string, string][] = [
      ['holderIdentity', st.holder ? NAME[st.holder] : OLD.name],
      ['leaseDurationSeconds', String(v.p.duration ?? 15)],
      ['renewTime', st.renew === null ? OLD.renew : CLOCK(st.renew)],
      ['leaseTransitions', String(st.transitions)],
      ['resourceVersion', String(st.rv)],
    ];
    const lease = el('lease', leaseScene, '', rect(L.x, L.y, L.w, L.hgt, 'box', 10),
      text(L.x + 14, L.y + 24, 'Lease kube-system/kube-controller-manager', 'dx-mono dx-small'));
    rows.forEach(([k, val], i) => {
      const y = L.y + 54 + i * 28;
      lease.append(text(L.x + 14, y, k, 'dx-mono dx-small dx-muted'), text(L.x + L.w - 14, y, val, i === 0 && st.holder ? 'dx-mono dx-small dx-okt' : 'dx-mono dx-small', 0, 'end'));
    });
    g.append(lease);
    // the copies
    for (const id of ['a', 'b', 'c'] as CopyId[]) {
      const [x, y] = pos[id];
      const r = st.roles[id];
      const cls = r === 'leader' ? 'box-ok' : r === 'hung' ? 'box-zombie' : 'box-proc';
      g.append(el('copy', leaseScene, '', rect(x - 75, y - 30, 150, 60, cls, 10),
        text(x, y - 8, NAME[id], 'dx-mono dx-small', 0, 'middle'),
        text(x, y + 10, t(ROLE[r]), r === 'hung' ? 'dx-small dx-errt' : 'dx-small dx-muted', 24, 'middle', 12)));
    }
    // writes in flight or answered
    const target: Pt = [L.x + L.w / 2, L.y + L.hgt / 2];
    st.writes.forEach((w, i) => {
      const [x, y] = pos[w.from];
      const at: Pt = w.sent ? [x + (target[0] - x) * 0.35, y + (target[1] - y) * 0.35 + (i - 1) * 8] : [x, y + (n ? 50 : -54)];
      const from: Pt | undefined = w.sent ? [x, y] : [(x + target[0]) / 2, (y + target[1]) / 2];
      const lines = w.sent ? ['PUT lease', `rv ${w.rv}`] : w.ok ? ['200 OK'] : ['409 Conflict'];
      g.append(mover(from, at, v, envelope(lines, w.sent ? '' : w.ok ? 'ok' : 'kill', 110)));
    });
  },
  below(f) {
    const answered = f.state.writes.filter((w) => !w.sent);
    if (answered.some((w) => !w.ok)) return h('div.dx-below', {}, h('pre.dx-term', {}, CONFLICT));
    return h('div.dx-below', {}, h('pre.dx-term', {}, `$ kubectl -n kube-system get lease kube-controller-manager\nNAME                      HOLDER      AGE\nkube-controller-manager   ${f.state.holder ? NAME[f.state.holder] : OLD.name}   41d`));
  },
  delta(_prev, next, c) {
    if (c.kind === 'param' && c.id === 'duration') {
      const hung = next.some((f) => f.id === 'takeover');
      return hung
        ? fmt(bi('Теперь без лидера кластер стоит {d} секунд: столько ждут другие копии, прежде чем занять аренду.', 'Now the cluster stands without a leader for {d} seconds: that is how long the other copies wait before taking the lease.'), { d: String(c.value) })
        : bi('Срок аренды влияет только на сбой лидера. Включите «Лидер завис», чтобы увидеть разницу.', 'The lease term matters only when the leader fails. Turn on “The leader hangs” to see the difference.');
    }
    if (c.kind === 'break') return c.on ? bi('Лидер перестал продлевать аренду.', 'The leader stopped renewing the lease.') : null;
    return null;
  },
};
