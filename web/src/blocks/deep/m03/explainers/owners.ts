// deep.owner-threads — ownerReferences as threads. Every pod hangs on a
// thread tied to its ReplicaSet, the ReplicaSet on a thread tied to its
// Deployment, and each thread carries the owner's uid. Deleting the
// Deployment with one of the three cascade modes shows who cuts what: the
// garbage collector removes objects whose thread leads nowhere (background),
// removes the children first while the owner waits behind a finalizer
// (foreground), or unties the threads and leaves the children running
// (orphan). A new Deployment with the same selector adopts the orphans by
// tying a thread with its own new uid.

import { h } from '../../../../core/dom';
import { bi, t, type Bi } from '../../../../core/i18n';
import { el, path, rect, text, type Frame, type Params, type Scene } from '../../explainers/kit';

export type Life = 'live' | 'deleting' | 'gone';
export interface Owned { name: string; uid: string; life: Life; owner: string | null; finalizer?: string }
export interface OwnState { deploy: Owned; rs: Owned; pods: Owned[]; gc: boolean }
export type Cascade = 'background' | 'foreground' | 'orphan';
export type OwnEvent = 'delete' | 'recreate';

const UID1 = 'a1f3c2d9', UID2 = 'e7b40c15', RSUID = '5c2e9a71';

export function ownEvents(p: Params): OwnEvent[] {
  return String(p.events ?? '').split(';').filter((x): x is OwnEvent => x === 'delete' || x === 'recreate');
}

const clone = (s: OwnState): OwnState => ({ deploy: { ...s.deploy }, rs: { ...s.rs }, pods: s.pods.map((x) => ({ ...x })), gc: s.gc });

export function ownersRun(p: Params, broken: Set<string>): Frame<OwnState>[] {
  const frames: Frame<OwnState>[] = [];
  const cascade = (p.cascade ?? 'background') as Cascade;
  const down = broken.has('gc');
  const st: OwnState = {
    deploy: { name: 'shop', uid: UID1, life: 'live', owner: null },
    rs: { name: 'shop-7c9d4b5f6', uid: RSUID, life: 'live', owner: UID1 },
    pods: ['k2x8p', 'q7w4n', 'm5r9t'].map((s, i) => ({ name: `shop-7c9d4b5f6-${s}`, uid: `p${i}`, life: 'live' as Life, owner: RSUID })),
    gc: !down,
  };
  const push = (id: string, caption: Bi, focus: string, stop?: Frame<OwnState>['stop']) => frames.push({ id, caption, focus, state: clone(st), stop });

  push('tree', bi(
    'Deployment shop, его набор реплик и три пода. Нити между ними — записи ownerReferences: каждый объект хранит ссылку на своего владельца, а владелец о своих объектах ничего не записывает.',
    'The Deployment shop, its ReplicaSet and three pods. The threads between them are ownerReferences records: each object keeps a reference to its owner, and the owner records nothing about its objects.'), 'thread');
  push('uid', bi(
    'На нити записано не только имя владельца, но и его uid. Если удалить Deployment и создать новый с тем же именем, у него будет другой uid, и старая нить к нему уже не ведёт.',
    'The thread records not only the owner’s name but also its uid. If you delete the Deployment and create a new one with the same name, it gets a different uid, and the old thread no longer leads to it.'), 'rs');

  const evs = ownEvents(p);
  if (down && !evs.includes('delete')) evs.push('delete');
  const gcStop = (fin: string): Frame<OwnState>['stop'] => fin
    ? {
      tool: `$ kubectl get deploy shop -o jsonpath='{.metadata.deletionTimestamp} {.metadata.finalizers}'\n2026-12-03T10:15:42Z ["${fin}"]`,
      note: bi('Deployment помечен на удаление и ждёт: снять эту метку должен сборщик мусора, а он не работает. Объект будет висеть, пока не запустится kube-controller-manager.', 'The Deployment is marked for deletion and waits: the garbage collector must remove this mark, and it is not running. The object hangs until kube-controller-manager starts.'),
    }
    : {
      tool: `$ kubectl get rs -l app=shop -o jsonpath='{.items[0].metadata.ownerReferences[0].uid}'\n${UID1}…\n$ kubectl get deploy shop\nError from server (NotFound): deployments.apps "shop" not found`,
      note: bi('Набор реплик и поды остались и ссылаются на владельца, которого нет. Удаляет таких сирот сборщик мусора в kube-controller-manager, а он остановлен.', 'The ReplicaSet and the pods remain and reference an owner that does not exist. The garbage collector in kube-controller-manager deletes such objects, and it is stopped.'),
    };

  for (const ev of evs) {
    if (ev === 'delete' && st.deploy.life === 'live') {
      if (cascade === 'background') {
        st.deploy.life = 'gone';
        push('del', bi(
          'Вы выполнили kubectl delete deploy shop. API-сервер сразу удалил Deployment, а набор реплик и поды не тронул: нить набора теперь ведёт в никуда.',
          'You ran kubectl delete deploy shop. The API server deleted the Deployment at once and did not touch the ReplicaSet or the pods: the thread of the set now leads nowhere.'), 'thread', down ? gcStop('') : undefined);
        if (down) continue;
        st.rs.life = 'gone';
        push('gc-rs', bi(
          'Сборщик мусора заметил набор реплик, чей владелец исчез, и удалил его. Теперь в никуда ведут нити подов.',
          'The garbage collector noticed a ReplicaSet whose owner has disappeared and deleted it. Now the threads of the pods lead nowhere.'), 'gc');
        for (const x of st.pods) x.life = 'gone';
        push('gc-pods', bi(
          'На следующем проходе сборщик мусора удалил и поды. Всю цепочку разобрал он, а kubectl отправил только один запрос на удаление.',
          'On its next pass the garbage collector deleted the pods too. It took the whole chain apart, while kubectl sent a single delete request.'), 'gc');
      } else if (cascade === 'foreground') {
        st.deploy.life = 'deleting';
        st.deploy.finalizer = 'foregroundDeletion';
        push('del', bi(
          'Вы выполнили kubectl delete deploy shop --cascade=foreground. Deployment не исчез: API-сервер записал в него время удаления и метку foregroundDeletion, и объект ждёт своих подчинённых.',
          'You ran kubectl delete deploy shop --cascade=foreground. The Deployment did not disappear: the API server wrote a deletion time and the foregroundDeletion mark into it, and the object waits for its dependents.'), 'deploy', down ? gcStop('foregroundDeletion') : undefined);
        if (down) continue;
        st.rs.life = 'deleting';
        st.rs.finalizer = 'foregroundDeletion';
        for (const x of st.pods) x.life = 'gone';
        push('fg-pods', bi(
          'Сборщик мусора идёт сверху вниз и помечает так же набор реплик, а удаляет сначала то, у чего подчинённых нет, то есть поды.',
          'The garbage collector goes from the top down and marks the ReplicaSet the same way, and it deletes first what has no dependents, that is, the pods.'), 'gc');
        st.rs.life = 'gone';
        push('fg-rs', bi(
          'Подов не осталось, и сборщик мусора снял метку с набора реплик. Набор удалён.',
          'No pods are left, and the garbage collector removed the mark from the ReplicaSet. The set is deleted.'), 'gc');
        st.deploy.life = 'gone';
        push('fg-deploy', bi(
          'Последним удалён сам Deployment. Команда kubectl delete с флагом --wait дождалась бы того момента, когда не осталось ни одного подчинённого.',
          'The Deployment itself is deleted last. kubectl delete with --wait would wait for exactly this moment, when no dependent is left.'), 'deploy');
      } else {
        st.deploy.life = 'deleting';
        st.deploy.finalizer = 'orphan';
        push('del', bi(
          'Вы выполнили kubectl delete deploy shop --cascade=orphan. API-сервер записал в Deployment время удаления и метку orphan: перед удалением нужно отвязать подчинённых.',
          'You ran kubectl delete deploy shop --cascade=orphan. The API server wrote a deletion time and the orphan mark into the Deployment: its dependents must be untied before it goes.'), 'deploy', down ? gcStop('orphan') : undefined);
        if (down) continue;
        st.rs.owner = null;
        st.deploy.life = 'gone';
        push('orph', bi(
          'Сборщик мусора убрал из набора реплик ссылку на владельца, снял метку, и Deployment удалён. Набор реплик и поды остались и работают, а нить у подов по-прежнему ведёт к набору.',
          'The garbage collector removed the owner reference from the ReplicaSet and the mark from the Deployment, and the Deployment is deleted. The ReplicaSet and the pods remain and keep running, and the pods’ threads still lead to the set.'), 'rs');
      }
    } else if (ev === 'recreate' && st.deploy.life === 'gone' && st.rs.life === 'live') {
      st.deploy = { name: 'shop', uid: UID2, life: 'live', owner: null };
      push('new', bi(
        'Вы снова создали Deployment shop с тем же шаблоном. Имя то же, а uid новый, и набор реплик пока ни к кому не привязан.',
        'You created the Deployment shop again with the same template. The name is the same, the uid is new, and the ReplicaSet is not tied to anybody yet.'), 'deploy');
      st.rs.owner = UID2;
      push('adopt', bi(
        'Контроллер Deployment нашёл набор, который подходит под его селектор и не имеет управляющего владельца, и усыновил его: записал нить со своим новым uid. Поды при этом не пересоздавались.',
        'The Deployment controller found a set that matches its selector and has no controlling owner, and adopted it: it wrote a thread with its own new uid. The pods were not recreated.'), 'thread');
    }
  }
  return frames;
}

export const podsAlive = (frames: Frame<OwnState>[]) => frames[frames.length - 1].state.pods.filter((x) => x.life === 'live').length;

const ALIVE = (o: Owned) => o.life !== 'gone';

export const ownersScene: Scene<OwnState> = {
  id: 'deep.owner-threads',
  title: bi('Нити владельцев', 'Owner threads'),
  summary: bi(
    'Сверху Deployment, под ним набор реплик, внизу поды. Каждый объект висит на нити к своему владельцу, и на нити записан uid владельца. Слева сборщик мусора, который ищет объекты, чья нить ведёт в никуда.',
    'At the top is the Deployment, below it the ReplicaSet, at the bottom the pods. Each object hangs on a thread to its owner, and the thread carries the owner’s uid. On the left is the garbage collector: it looks for objects whose thread leads nowhere.'),
  legend: [
    { cls: 'sw-ok', text: bi('объект существует', 'the object exists') },
    { cls: 'sw-env', text: bi('объект помечен на удаление и ждёт', 'the object is marked for deletion and waits') },
    { cls: 'sw-err', text: bi('нить ведёт к владельцу, которого нет', 'the thread leads to an owner that does not exist') },
  ],
  knobs: [
    { id: 'cascade', label: bi('Как удалять (флаг --cascade)', 'How to delete (the --cascade flag)'), kind: 'choice', default: 'background', options: [
      { id: 'background', label: bi('background', 'background') },
      { id: 'foreground', label: bi('foreground', 'foreground') },
      { id: 'orphan', label: bi('orphan', 'orphan') },
    ] },
    { id: 'events', label: bi('События', 'Events'), kind: 'choice', default: '', hidden: true },
  ],
  breaks: [{ id: 'gc', label: bi('Остановить сборщик мусора (kube-controller-manager не работает)', 'Stop the garbage collector (kube-controller-manager is down)') }],
  actions: [
    { id: 'delete', label: bi('Удалить Deployment', 'Delete the Deployment'), apply: (p) => ({ ...p, events: `${p.events};delete` }), when: (p) => !ownEvents(p).includes('delete') },
    { id: 'recreate', label: bi('Создать Deployment заново', 'Create the Deployment again'), apply: (p) => ({ ...p, events: `${p.events};recreate` }), when: (p) => p.cascade === 'orphan' && ownEvents(p).includes('delete') && !ownEvents(p).includes('recreate') },
    { id: 'reset', label: bi('Начать сначала', 'Start over'), apply: (p) => ({ ...p, events: '' }), when: (p) => ownEvents(p).length > 0 },
  ],
  asks: [
    {
      id: 'orphan',
      prompt: bi('Вы удаляете Deployment с --cascade=orphan. Будут ли поды работать после этого?', 'You delete the Deployment with --cascade=orphan. Will the pods keep running afterwards?'),
      options: [
        { id: 'yes', text: bi('Да, поды и набор реплик останутся', 'Yes, the pods and the ReplicaSet stay') },
        { id: 'no', text: bi('Нет, поды удалятся вместе с Deployment', 'No, the pods are deleted together with the Deployment') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'delete' && p.cascade === 'orphan',
      resolve: (f) => (podsAlive(f) > 0 ? 'yes' : 'no'),
      why: bi('При orphan сборщик мусора не удаляет подчинённых, а убирает из набора реплик ссылку на владельца. Поды привязаны к набору, а не к Deployment, поэтому работают дальше.', 'With orphan the garbage collector does not delete the dependents but removes the owner reference from the ReplicaSet. The pods are tied to the set, not to the Deployment, so they keep running.'),
    },
    {
      id: 'who',
      prompt: bi('Вы удаляете Deployment. Кто удалит его поды?', 'You delete the Deployment. Who deletes its pods?'),
      options: [
        { id: 'kubectl', text: bi('kubectl отправит запрос на каждый под', 'kubectl sends a request for every pod') },
        { id: 'gc', text: bi('Сборщик мусора в kube-controller-manager', 'The garbage collector in kube-controller-manager') },
        { id: 'nobody', text: bi('Никто, поды останутся', 'Nobody, the pods stay') },
      ],
      trigger: (c, p) => c.kind === 'action' && c.id === 'delete' && p.cascade !== 'orphan',
      resolve: (f) => (podsAlive(f) > 0 ? 'nobody' : 'gc'),
      why: bi('kubectl отправляет один запрос на удаление Deployment. Набор реплик и поды удаляет сборщик мусора, двигаясь по ссылкам ownerReferences; если он остановлен, они остаются.', 'kubectl sends one request to delete the Deployment. The garbage collector deletes the ReplicaSet and the pods by following ownerReferences; if it is stopped, they stay.'),
    },
  ],
  cards: {
    deploy: {
      title: 'Deployment shop',
      what: bi('Это владелец верхнего уровня, и у него самого нитей наверх нет. Его uid выдаёт API-сервер при создании, и он не повторяется, даже если создать объект с тем же именем.', 'The top-level owner: it has no thread upwards. The API server assigns its uid on creation, and it never repeats, even for an object created with the same name.'),
      who: bi('Его создаёте вы.', 'You create it.'),
      see: "kubectl get deploy shop -o jsonpath='{.metadata.uid}'",
    },
    rs: {
      title: bi('ReplicaSet (набор реплик)', 'ReplicaSet'),
      what: bi('Набор реплик и владелец подов, и подчинённый Deployment. У него одна нить наверх с признаком controller: true.', 'The ReplicaSet is both the owner of the pods and a dependent of the Deployment. It has one thread upwards marked controller: true.'),
      who: bi('Его создаёт контроллер Deployment и сразу записывает ссылку на владельца.', 'The Deployment controller creates it and writes the owner reference right away.'),
      see: "kubectl get rs -l app=shop -o jsonpath='{.items[0].metadata.ownerReferences}'",
    },
    pod: {
      title: bi('Под', 'Pod'),
      what: bi('Под знает только свой набор реплик: его нить ведёт к набору, а не к Deployment.', 'A pod knows only its ReplicaSet: its thread leads to the set, not to the Deployment.'),
      who: bi('Его создаёт контроллер наборов реплик.', 'The ReplicaSet controller creates it.'),
      see: "kubectl get pods -l app=shop -o custom-columns=NAME:.metadata.name,OWNER:.metadata.ownerReferences[0].name",
    },
    thread: {
      title: 'ownerReferences',
      what: bi('`metadata.ownerReferences` — список владельцев объекта: вид, имя и уникальный номер (`uid`) объекта, которому он принадлежит. Ссылка с признаком `controller: true` называет того, кто объектом управляет, и такой владелец может быть только один.', '`metadata.ownerReferences` is the list of an object’s owners: the kind, the name and the unique number (`uid`) of the object it belongs to. A reference marked `controller: true` names the one that manages the object, and there can be only one such owner.'),
      who: bi('Ссылку записывает контроллер, когда создаёт объект или усыновляет его.', 'The controller writes the reference when it creates or adopts an object.'),
    },
    gc: {
      title: bi('Сборщик мусора', 'The garbage collector'),
      what: bi('Контроллер в kube-controller-manager, который удаляет объекты, чьих владельцев больше нет. Когда вы удаляете Deployment, его наборы реплик и поды удаляет не kubectl, а сборщик мусора, двигаясь по ссылкам `ownerReferences`.', 'A controller in kube-controller-manager that deletes objects whose owners are gone. When you delete a Deployment, it is the garbage collector, not kubectl, that deletes its ReplicaSets and pods, following the `ownerReferences` links.'),
      who: bi('Он работает внутри kube-controller-manager.', 'It runs inside kube-controller-manager.'),
    },
    fin: {
      title: bi('Отметка о незавершённом удалении (finalizer)', 'Unfinished-deletion marker (finalizer)'),
      what: bi('Пока в `metadata.finalizers` есть хоть одна запись, API-сервер не удаляет объект, а только записывает время удаления. Отметки `foregroundDeletion` и `orphan` снимает сборщик мусора, когда закончит свою часть работы. Такие отметки называют finalizer, и подробно их разбирает восьмой модуль.', 'While `metadata.finalizers` has at least one entry, the API server does not delete the object but only records the deletion time. The garbage collector removes the `foregroundDeletion` and `orphan` markers when it has done its part. Module 8 covers finalizers in detail.'),
      who: bi('Отметку ставит API-сервер по флагу --cascade запроса на удаление.', 'The API server sets the marker according to the --cascade flag of the delete request.'),
      see: "kubectl get deploy shop -o jsonpath='{.metadata.finalizers}'",
    },
  },
  size: (n) => (n ? { w: 380, h: 470 } : { w: 860, h: 400 }),
  run: (p, broken) => ownersRun(p, broken),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    const box = (o: Owned) => (o.life === 'deleting' ? 'box-warn' : 'box-ok');
    const D = n ? { x: 130, y: 20, w: 200 } : { x: 330, y: 30, w: 200 };
    const R = n ? { x: 100, y: 160, w: 260 } : { x: 300, y: 160, w: 260 };
    const pw = n ? 116 : 150;
    const P = (i: number) => (n ? { x: 4 + i * 126, y: 320 } : { x: 160 + i * 200, y: 300 });
    const thread = (x1: number, y1: number, x2: number, y2: number, ok: boolean, uid: string, at: [number, number] | null) => {
      const wire = path(`M${x1} ${y1} C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}`, ok ? 'wire' : 'wire-err');
      g.append(at ? el('thread', ownersScene, '', wire, text(at[0], at[1], `uid ${uid}`, `dx-mono dx-small ${ok ? 'dx-muted' : 'dx-errt'}`)) : el('thread', ownersScene, '', wire));
    };
    // the garbage collector
    g.append(el('gc', ownersScene, st.gc ? '' : 'pale', rect(n ? 4 : 20, n ? 20 : 40, n ? 116 : 200, n ? 60 : 70, st.gc ? 'box-proc' : 'box-zombie', 10),
      text(n ? 62 : 120, n ? 44 : 70, t(bi('сборщик мусора', 'garbage collector')), 'dx-small', 0, 'middle'),
      text(n ? 62 : 120, n ? 62 : 90, t(st.gc ? bi('работает', 'running') : bi('остановлен', 'stopped')), st.gc ? 'dx-small dx-muted' : 'dx-small dx-errt', 0, 'middle')));
    // threads first, objects on top
    if (ALIVE(st.rs) && st.rs.owner) {
      const x1 = R.x + R.w / 2, x2 = D.x + D.w / 2;
      thread(x1, R.y, x2, D.y + 70, ALIVE(st.deploy) && st.deploy.uid === st.rs.owner, st.rs.owner, [(x1 + x2) / 2 + 6, (R.y + D.y + 70) / 2]);
    }
    // the pod threads fork from one point under the ReplicaSet: one uid label beside the fork
    let labelled = false;
    st.pods.forEach((x, i) => {
      if (!ALIVE(x) || !x.owner) return;
      const q = P(i);
      thread(q.x + pw / 2, q.y, R.x + R.w / 2, R.y + 70, ALIVE(st.rs), x.owner, labelled ? null : [R.x + R.w / 2 + (n ? 32 : 40), R.y + 84]);
      labelled = true;
    });
    const obj = (id: string, o: Owned, x: number, y: number, w: number, title: string) => {
      if (!ALIVE(o)) {
        g.append(rect(x, y, w, 70, 'box-zombie', 10), text(x + w / 2, y + 40, t(bi('удалён', 'deleted')), 'dx-small dx-muted', 0, 'middle'));
        return;
      }
      const node = el(id, ownersScene, '', rect(x, y, w, 70, box(o), 10), text(x + 10, y + 22, title, 'dx-mono dx-small'), text(x + 10, y + 40, `uid ${o.uid}`, 'dx-mono dx-small dx-muted'));
      g.append(node);
      if (o.finalizer) g.append(el('fin', ownersScene, 'dx-pop', rect(x + 8, y + 48, w - 16, 18, 'chip-hit', 4), text(x + w / 2, y + 61, o.finalizer, 'dx-mono dx-small', 0, 'middle')));
    };
    obj('deploy', st.deploy, D.x, D.y, D.w, `Deployment ${st.deploy.name}`);
    obj('rs', st.rs, R.x, R.y, R.w, `ReplicaSet ${st.rs.name}`);
    st.pods.forEach((x, i) => { const q = P(i); obj('pod', x, q.x, q.y, pw, `shop-…-${x.name.slice(-5)}`); });
  },
  below(f) {
    const rs = f.state.rs;
    const out = rs.life === 'gone'
      ? 'Error from server (NotFound): replicasets.apps "shop-7c9d4b5f6" not found'
      : rs.owner
        ? `[{"apiVersion":"apps/v1","blockOwnerDeletion":true,"controller":true,"kind":"Deployment","name":"shop","uid":"${rs.owner}-…"}]`
        : t(bi('(пусто, у набора реплик нет владельца)', '(empty: the ReplicaSet has no owner)'));
    return h('div.dx-below', {}, h('pre.dx-term', {}, `$ kubectl get rs shop-7c9d4b5f6 -o jsonpath='{.metadata.ownerReferences}'\n${out}`));
  },
  delta(_prev, next, c, _p0, p1) {
    if (c.kind === 'param' && c.id === 'cascade') return ({
      background: bi('background: Deployment исчезает сразу, а подчинённых сборщик мусора удаляет следом.', 'background: the Deployment disappears at once, and the garbage collector deletes the dependents afterwards.'),
      foreground: bi('foreground: Deployment ждёт, пока сборщик мусора удалит всех подчинённых, и уходит последним.', 'foreground: the Deployment waits until the garbage collector deletes all dependents, and goes last.'),
      orphan: bi('orphan: подчинённых отвязывают, а не удаляют.', 'orphan: the dependents are untied, not deleted.'),
    } as Record<string, Bi>)[String(p1.cascade)] ?? null;
    if (c.kind === 'action' && c.id === 'recreate') return bi('Новый Deployment усыновил старый набор реплик, и поды работают без перерыва.', 'The new Deployment adopted the old ReplicaSet, and the pods run without a break.');
    if (c.kind === 'action' && c.id === 'delete') return podsAlive(next) > 0 ? bi('Поды остались работать.', 'The pods kept running.') : bi('Поды удалены сборщиком мусора.', 'The garbage collector deleted the pods.');
    return null;
  },
};
