// deep.quorum — Raft basics as a council that signs decisions. The etcd
// members sit in a row; the leader takes a write from kube-apiserver, puts it
// into its log and sends copies to the followers. The write counts as done
// when a majority (the quorum) has it in the log. Knobs: how many members and
// how many are down. Action: stop the leader, and the rest elect a new one if
// they still are a majority. Break: a network split that leaves the leader in
// the minority, which can no longer commit while the majority side elects its
// own leader. kube.wasm runs one in-memory member without Raft, so this scene
// is a model only; the error texts are the ones kube-apiserver and etcd print.

import { s } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { el, envelope, line, mover, rect, shortOf, text, type Frame, type Params, type Pt, type Scene } from '../../explainers/kit';

/** A majority of n members. */
export const quorumOf = (n: number) => Math.floor(n / 2) + 1;
/** How many members may fail while the cluster still has a quorum. */
export const tolerates = (n: number) => n - quorumOf(n);

interface Member { alive: boolean; role: 'leader' | 'follower' | 'candidate'; log: number; side: 0 | 1 }
type End = number | 'api';
interface S {
  members: Member[];
  env: { from?: End; to: End; label: string; cls: '' | 'kill' | 'ok' }[];
  acks: number;
  committed: boolean;
  split: boolean;
}

export const TIMEOUT = 'Error from server: etcdserver: request timed out';
export const NO_LEADER = 'Error from server: etcdserver: no leader';
const REV = 414;

function run(p: Params, broken: Set<string>): Frame<S>[] {
  const n = Number(p.members);
  const need = quorumOf(n);
  const split = broken.has('split') && n > 1;
  const down = split ? 0 : Math.min(Number(p.down), n - 1);
  const leaderDown = !split && !!p.leaderDown && n > 1;
  const frames: Frame<S>[] = [];
  // The stopped followers are the last ones; etcd-1 is the leader at the start.
  const members0: Member[] = Array.from({ length: n }, (_, i) => ({ alive: i < n - down, role: i === 0 ? 'leader' : 'follower', log: REV - 1, side: 0 }));
  const base: S = { members: members0, env: [], acks: 0, committed: false, split: false };
  const prev = () => (frames.length ? frames[frames.length - 1].state : base);
  const push = (id: string, caption: Bi, focus: string, patch: Partial<S>, stop?: Frame<S>['stop']) =>
    frames.push({ id, caption, focus, state: { ...prev(), env: [], ...patch }, stop });
  const ms = (f: (m: Member, i: number) => Partial<Member>) => prev().members.map((m, i) => ({ ...m, ...f(m, i) }));

  let leader = 0;
  if (split) {
    const near = Math.floor(n / 2);
    push('split', fmt(bi('Сеть разрезала кластер на две части. Лидер etcd-1 остался в части из {a}, а в другой части {b}. Для кворума нужно {q} из {n}.', 'The network has split the cluster in two. The leader etcd-1 is in a part of {a}, and the other part has {b}. A quorum needs {q} of {n}.'), { a: near, b: n - near, q: need, n }),
      'net', { split: true, members: ms((_m, i) => ({ side: i < near ? 0 : 1 })) });
    if (n - near >= need) {
      push('far', fmt(bi('Участники другой части перестали слышать лидера и через секунду выбрали своего: etcd-{k} собрал {b} голоса из {n}, это большинство. Клиенты, которые пишут в эту часть, работают дальше.', 'The members of the other part stopped hearing the leader and after a second elected their own: etcd-{k} gathered {b} votes of {n}, a majority. Clients writing to this part carry on.'), { k: near + 1, b: n - near, n }),
        'member', { members: ms((_m, i) => (i === near ? { role: 'leader' } : {})) });
    } else {
      push('far', fmt(bi('В другой части тоже нет большинства: {b} из {n} голосов не хватает, чтобы выбрать лидера. Ни одна часть не может принимать записи.', 'The other part has no majority either: {b} of {n} votes are not enough to elect a leader. Neither part can take writes.'), { b: n - near, n }),
        'member', {});
    }
    push('write', fmt(bi('kube-apiserver по-прежнему ходит к etcd-1 и приносит запись {r}. Старый лидер кладёт её в свой журнал и рассылает копии, но дойти они могут только до своей части.', 'kube-apiserver still goes to etcd-1 and brings write {r}. The old leader puts it into its log and sends copies, but they can only reach its own part.'), { r: REV }),
      'leader', { members: ms((_m, i) => (i === 0 ? { log: REV } : {})), env: [{ from: 'api', to: 0, label: String(REV), cls: '' }] });
    push('stuck', fmt(bi('Подтверждений набралось {a} из {q} нужных. Запись не считается сделанной, и через время ожидания kube-apiserver отвечает ошибкой. Два лидера не могут одновременно принимать записи, потому что кворум не даёт истории раздвоиться.', 'Only {a} of the {q} needed confirmations came. The write does not count as done, and after the timeout kube-apiserver answers with an error. Two leaders cannot both accept writes: the quorum keeps history from forking.'), { a: near, q: need }),
      'quorum', { acks: near },
      { tool: TIMEOUT, note: bi('Так выглядит запись в меньшинство. Когда сеть восстановится, старый лидер увидит более нового лидера, станет ведомым и сотрёт из журнала неподтверждённую запись.', 'This is what a write into the minority looks like. When the network heals, the old leader sees the newer leader, becomes a follower and drops the unconfirmed write from its log.') });
    return frames;
  }

  if (leaderDown) {
    const alive = members0.filter((m) => m.alive).length - 1;
    push('gone', fmt(bi('Лидер etcd-1 остановился. Остальные перестают получать от него сигналы «я на месте» и ждут. Живых участников осталось {a} из {n}.', 'The leader etcd-1 has stopped. The others stop getting its “I am here” signals and wait. {a} of {n} members are still alive.'), { a: alive, n }),
      'leader', { members: ms((_m, i) => (i === 0 ? { alive: false, role: 'follower' } : {})) });
    if (alive >= need) {
      leader = 1;
      push('elect', fmt(bi('Через секунду без сигналов etcd-2 объявляет себя кандидатом и просит голоса. Он собрал {a} голоса, а нужно {q}: это большинство, и etcd-2 становится новым лидером.', 'After a second without signals etcd-2 declares itself a candidate and asks for votes. It gathered {a} votes, and {q} are needed: that is a majority, and etcd-2 becomes the new leader.'), { a: alive, q: need }),
        'member', { members: ms((_m, i) => (i === 1 ? { role: 'leader' } : {})), env: prev().members.map((m, i) => ({ m, i })).filter(({ m, i }) => m.alive && i > 1).map(({ i }) => ({ from: i, to: 1, label: t(bi('голос', 'vote')), cls: 'ok' as const })) });
    } else {
      push('elect', fmt(bi('Через секунду без сигналов etcd-2 объявляет себя кандидатом и просит голоса, но живых только {a}, а нужно {q}. Лидера выбрать нельзя, и кластер перестаёт принимать записи.', 'After a second without signals etcd-2 declares itself a candidate and asks for votes, but only {a} are alive and {q} are needed. No leader can be elected, and the cluster stops taking writes.'), { a: alive, q: need }),
        'member', { members: ms((m, i) => (i === 1 && m.alive ? { role: 'candidate' } : {})) },
        { tool: NO_LEADER, note: bi('Без лидера etcd не принимает ни одной записи. Кластер оживёт, когда вернутся остановленные участники и снова наберётся большинство.', 'Without a leader etcd accepts no writes. The cluster comes back when the stopped members return and a majority is there again.') });
      return frames;
    }
  }

  const L = `etcd-${leader + 1}`;
  push('write', fmt(bi('kube-apiserver приносит лидеру {l} новую запись, ревизию {r}. Принимать записи может только лидер. В кластере {n} участников, и для кворума нужно {q}.', 'kube-apiserver brings the leader {l} a new write, revision {r}. Only the leader takes writes. The cluster has {n} members, and a quorum needs {q}.'), { l: L, r: REV, n, q: need }),
    'leader', { env: [{ from: 'api', to: leader, label: String(REV), cls: '' }] });
  const followers = prev().members.map((m, i) => ({ m, i })).filter(({ i }) => i !== leader);
  push('copy', n === 1
    ? fmt(bi('Лидер записывает {r} в свой журнал. Других участников нет, и подтверждать запись некому, кроме него самого.', 'The leader writes {r} into its log. There are no other members, and nobody but the leader confirms the write.'), { r: REV })
    : fmt(bi('Лидер записывает {r} в свой журнал и рассылает копию всем ведомым. Каждый, кто жив, допишет её к себе и подтвердит.', 'The leader writes {r} into its log and sends a copy to every follower. Each one that is alive appends it and confirms.'), { r: REV }),
  'leader', { members: ms((_m, i) => (i === leader ? { log: REV } : {})), env: followers.map(({ i }) => ({ from: leader, to: i, label: String(REV), cls: '' as const })) });
  const okF = followers.filter(({ m }) => m.alive);
  const acks = okF.length + 1;
  push('acks', fmt(bi('Подтверждения пришли от {f} ведомых. Вместе с самим лидером запись есть у {a} из {n} участников.', 'Confirmations came from {f} followers. Counting the leader itself, {a} of {n} members have the write.'), { f: okF.length, a: acks, n }),
    'quorum', { members: ms((m, i) => (m.alive && i !== leader ? { log: REV } : {})), acks, env: okF.map(({ i }) => ({ from: i, to: leader, label: '✓', cls: 'ok' as const })) });
  if (acks >= need) {
    push('commit', fmt(bi('{a} из {n} участников составляют большинство, поэтому запись {r} закреплена. Лидер отвечает kube-apiserver, и тот отвечает вам. Выдержать кластер может отказ ещё {t} участников.', '{a} of {n} is a majority, and write {r} is committed. The leader answers kube-apiserver, which answers you. The cluster can survive {t} more failures.'), { a: acks, n, r: REV, t: Math.max(0, acks - need) }),
      'quorum', { committed: true, env: [{ from: leader, to: 'api', label: 'OK', cls: 'ok' }] });
  } else {
    push('stuck', fmt(bi('Запись есть только у {a} из {n}, а нужно {q}. Большинства нет, лидер не может её закрепить, и через время ожидания kube-apiserver отвечает ошибкой.', 'Only {a} of {n} have the write, and {q} are needed. There is no majority, the leader cannot commit it, and after the timeout kube-apiserver answers with an error.'), { a: acks, n, q: need }),
      'quorum', {},
      { tool: TIMEOUT, note: bi('Без кворума etcd не подтверждает ни одной записи, и управляющий слой не может сохранить ни одного изменения. Уже запущенные контейнеры на узлах при этом продолжают работать.', 'Without a quorum etcd confirms no writes, and the control plane cannot store a single change. Containers already running on the nodes keep working.') });
  }
  return frames;
}

const API: (n: boolean) => Pt = (n) => (n ? [190, 45] : [395, 45]);
const memberAt = (i: number, total: number, narrow: boolean): Pt => narrow
  ? [190 + (i - (total - 1) / 2) * 72, 250]
  : [395 + (i - (total - 1) / 2) * 150, 230];

export const quorumScene: Scene<S> = {
  id: 'deep.quorum',
  title: bi('Кворум etcd: запись действует, когда её приняло большинство', 'The etcd quorum: a write is committed once a majority has stored it'),
  summary: bi(
    'Вверху kube-apiserver, ниже в ряд участники кластера etcd. Лидер отмечен короной, под каждым участником — номер последней записи в его журнале. Запись изображена конвертом, подтверждение — зелёной галочкой, а остановленный участник — бледным кругом. Справа внизу счётчик подтверждений.',
    'At the top is kube-apiserver, below it the members of the etcd cluster in a row. The leader wears a crown, and under each member is the number of the last write in its log. A write is an envelope, a confirmation a green tick, and a stopped member a pale circle. The confirmation counter is at the bottom right.'),
  legend: [
    { cls: 'sw-env', text: bi('запись, которую рассылает лидер', 'a write the leader sends out') },
    { cls: 'sw-ok', text: bi('подтверждение или голос', 'a confirmation or a vote') },
    { cls: 'sw-pale', text: bi('остановленный участник', 'a stopped member') },
  ],
  knobs: [
    { id: 'members', label: bi('Сколько участников в кластере etcd', 'How many members in the etcd cluster'), kind: 'choice', default: '3', options: [
      { id: '1', label: bi('1', '1') }, { id: '3', label: bi('3', '3') }, { id: '4', label: bi('4', '4') }, { id: '5', label: bi('5', '5') }] },
    { id: 'down', label: bi('Сколько ведомых остановлено', 'How many followers are stopped'), kind: 'range', default: 0, min: 0, max: 4, step: 1 },
    { id: 'leaderDown', label: bi('Лидер остановлен', 'The leader is stopped'), kind: 'toggle', default: false, hidden: true },
  ],
  actions: [
    { id: 'stop-leader', label: bi('Остановить лидера', 'Stop the leader'), apply: (p) => ({ ...p, leaderDown: true }), when: (p) => !p.leaderDown && Number(p.members) > 1 },
    { id: 'start-leader', label: bi('Вернуть лидера', 'Bring the leader back'), apply: (p) => ({ ...p, leaderDown: false }), when: (p) => !!p.leaderDown },
  ],
  breaks: [{ id: 'split', label: bi('Разрезать сеть так, что лидер в меньшинстве', 'Split the network so that the leader is in the minority') }],
  asks: [
    {
      id: 'one-of-three',
      prompt: bi('В кластере из трёх участников остановился один ведомый. Пройдёт ли запись?', 'In a cluster of three, one follower has stopped. Will the write go through?'),
      options: [
        { id: 'yes', text: bi('Пройдёт, ведь двое из трёх составляют большинство', 'Yes: two of three is a majority') },
        { id: 'no', text: bi('Не пройдёт, потому что нужны все трое', 'No: all three are needed') },
      ],
      trigger: (c, p) => c.kind === 'param' && c.id === 'down' && Number(c.value) === 1 && p.members === '3' && !p.leaderDown,
      resolve: (f) => (f.some((x) => x.state.committed) ? 'yes' : 'no'),
      why: bi('Для кластера из трёх участников кворум равен двум. Лидер и оставшийся ведомый вместе составляют большинство, поэтому кластер из трёх переживает отказ одного участника.', 'The quorum of three is two. The leader and the remaining follower together are a majority, so a cluster of three survives one failure.'),
    },
    {
      id: 'four',
      prompt: bi('Участников стало четыре вместо трёх. Отказ скольких из них кластер переживёт?', 'There are now four members instead of three. How many failures will the cluster survive?'),
      options: [
        { id: '1', text: bi('Одного, как и с тремя', 'One, as with three') },
        { id: '2', text: bi('Двух, ведь участников стало больше', 'Two: there are more members') },
      ],
      trigger: (c) => c.kind === 'param' && c.id === 'members' && c.value === '4',
      resolve: () => String(tolerates(4)),
      why: bi('Кворум четырёх — три, поэтому без потери большинства можно лишиться только одного. Четвёртый участник добавляет нагрузку, но не надёжность, и кластеры etcd собирают из нечётного числа участников.', 'The quorum of four is three, so only one member may be lost without losing the majority. A fourth member adds load but not reliability, which is why etcd clusters have an odd number of members.'),
    },
  ],
  cards: {
    api: { title: 'kube-apiserver', what: bi('Клиент etcd: приносит записи лидеру и ждёт, пока запись закрепят.', 'The etcd client: it brings writes to the leader and waits until the write is committed.'), who: bi('Его соединения с etcd заданы флагом --etcd-servers.', 'Its connections to etcd are set by the --etcd-servers flag.'), see: 'kubectl get --raw /readyz/etcd' },
    member: { title: bi('Участник кластера etcd', 'An etcd member'), what: bi('Одна копия базы etcd со своим журналом. Участники договариваются между собой по протоколу Raft: голосуют за лидера и подтверждают записи.', 'One copy of the etcd database with its own log. Members agree with each other over the Raft protocol: they vote for a leader and confirm writes.'), who: bi('В рабочем кластере это три или пять машин управляющего слоя. Во вкладке тренажёра участник один, и Raft там нет.', 'In a production cluster these are three or five control plane machines. The trainer tab has a single member and no Raft.'), see: 'etcdctl member list -w table' },
    leader: { title: bi('Лидер', 'The leader'), what: bi('Участник, за которого проголосовало большинство. Только он принимает записи и рассылает их ведомым; живость он подтверждает регулярными сигналами.', 'The member a majority voted for. Only it takes writes and sends them to the followers; it shows it is alive with regular signals.'), who: bi('Выбирают сами участники, когда сигналы от прежнего лидера пропадают.', 'The members elect it themselves when signals from the old leader stop.'), see: 'etcdctl endpoint status --cluster -w table' },
    quorum: { title: bi('Кворум', 'The quorum'), what: bi('Кворум — это большинство участников кластера, например два из трёх или три из пяти. Запись действует, когда её сохранило большинство, и лидером становится тот, за кого проголосовало большинство.', 'A majority of members: two of three, three of five. A write counts once a majority has stored it, and the leader is the one a majority voted for.'), who: bi('Кворум вычисляют из размера кластера как половину участников плюс один.', 'The number follows from the cluster size: half plus one.'), see: 'etcdctl endpoint health --cluster' },
    net: { title: bi('Разрез сети', 'A network split'), what: bi('Участники по разные стороны разреза не слышат друг друга. Принимать записи может только сторона, где осталось большинство.', 'Members on different sides of the split cannot hear each other. Only the side with a majority can take writes.'), who: bi('Его устраивает сбой сети между машинами или стойками.', 'A network fault between machines or racks causes it.'), see: 'etcdctl endpoint status --cluster -w table' },
  },
  size: (n) => (n ? { w: 380, h: 470 } : { w: 790, h: 400 }),
  run,
  draw(g, f, v) {
    const st = f.state;
    const n = v.narrow;
    const total = st.members.length;
    const [ax, ay] = API(n);
    g.append(el('api', quorumScene, '', rect(ax - 90, ay - 24, 180, 48, 'box-proc'), text(ax, ay + 5, 'kube-apiserver', 'dx-mono dx-small', 0, 'middle')));
    const r = n ? 28 : 40;
    if (st.split) {
      const near = Math.floor(total / 2);
      const x = (memberAt(near - 1, total, n)[0] + memberAt(near, total, n)[0]) / 2;
      g.append(el('net', quorumScene, '', line([x, n ? 110 : 110], [x, n ? 380 : 340], 'wire-err'),
        text(x, n ? 395 : 360, t(bi('разрез сети', 'network split')), 'dx-small dx-errt', 0, 'middle')));
    }
    st.members.forEach((m, i) => {
      const [x, y] = memberAt(i, total, n);
      const cls = !m.alive ? 'box' : m.role === 'leader' ? 'box-warn' : m.role === 'candidate' ? 'box-proc' : 'box-kernel';
      g.append(el(m.role === 'leader' && m.alive ? 'leader' : 'member', quorumScene, m.alive ? '' : 'pale',
        s('circle', { cx: x, cy: y, r, class: cls }) as SVGElement,
        text(x, y + 4, `etcd-${i + 1}`, 'dx-mono dx-small', 0, 'middle'),
        m.role === 'leader' && m.alive ? text(x, y - r - 8, t(bi('♛ лидер', '♛ leader')), 'dx-small', 0, 'middle') : null,
        m.role === 'candidate' ? text(x, y - r - 8, t(bi('кандидат', 'candidate')), 'dx-small', 0, 'middle') : null,
        !m.alive ? text(x, y - r - 8, t(bi('остановлен', 'stopped')), 'dx-small dx-errt', 0, 'middle') : null,
        rect(x - (n ? 30 : 42), y + r + 10, n ? 60 : 84, 22, m.log >= REV ? 'box-ok' : 'box', 3),
        text(x, y + r + 25, n ? String(m.log) : t(bi(`журнал: ${m.log}`, `log: ${m.log}`)), 'dx-mono dx-small', 0, 'middle')));
    });
    const need = quorumOf(total);
    const qx = n ? 190 : 650, qy = n ? 430 : 360;
    g.append(el('quorum', quorumScene, st.committed ? 'dx-pop' : '', rect(qx - 125, qy - 18, 250, 36, st.committed ? 'box-ok' : f.stop ? 'box-err' : 'box', 4),
      text(qx, qy + 5, t(fmt(bi('подтверждений {a}, нужно {q} из {n}', 'confirmations {a}, need {q} of {n}'), { a: st.acks, q: need, n: total })), 'dx-small', 0, 'middle')));
    const seen: Record<string, number> = {};
    for (const e of st.env) {
      // Several envelopes to one member (the confirmations) stack instead of covering each other.
      const k = String(e.to);
      const nth = (seen[k] = (seen[k] ?? -1) + 1);
      const at = (x: End): Pt => (x === 'api' ? [ax, ay + 40] : ((p) => [p[0], p[1] - r - 46] as Pt)(memberAt(x, total, n)));
      const src = e.from !== undefined ? at(e.from) : undefined;
      g.append(mover(src, e.to === 'api' ? at(e.to) : ((p) => [p[0], p[1] - nth * 26] as Pt)(shortOf(src, at(e.to), 34)), v, envelope([e.label], e.cls, n ? 46 : 60)));
    }
  },
  delta(_prev, next, c, _p0, p1) {
    if (c.kind === 'break' && c.id === 'split' && Number(p1.members) === 1) return bi('Участник один, резать нечего: разрез сети на этот кластер не влияет.', 'There is one member and nothing to split: a network split does not affect this cluster.');
    if (c.kind !== 'param' && c.kind !== 'action') return null;
    const n = Number(p1.members);
    const ok = next.some((f) => f.state.committed);
    return fmt(bi('В кластере {n} участников, кворум {q}, кластер переживает отказ {t}. Запись {ok}.', 'The cluster has {n} members, a quorum of {q}, and survives {t} failures. The write {ok}.'),
      { n, q: quorumOf(n), t: tolerates(n), ok: ok ? t(bi('проходит', 'goes through')) : t(bi('не проходит', 'does not go through')) });
  },
};
