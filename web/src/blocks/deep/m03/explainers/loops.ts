// deep.loops — controllers as loops that compare two numbers. A Deployment
// "shop" owns a ReplicaSet, the ReplicaSet owns pods, and every controller
// wears a dial "wants N / has M". Nobody sends a controller a command: the
// learner deletes a pod, changes replicas or the image, and each controller
// on its next turn sees the dials disagree and takes one step. When
// kube-controller-manager is stopped, the dials disagree and nobody moves.

import { h } from '../../../../core/dom';
import { bi, fmt, t, type Bi } from '../../../../core/i18n';
import { el, line, rect, text, type Frame, type Params, type Scene } from '../../explainers/kit';

export type PodPhase = 'new' | 'run';
export interface Pod { name: string; phase: PodPhase }
export interface Rs { hash: string; image: string; want: number; pods: Pod[] }
export interface LoopState {
  want: number;
  image: string;
  rss: Rs[];
  kcm: boolean;
}
export type LoopEvent = 'kill' | 'scale' | 'image';

const HASH: Record<string, string> = { '1.0': '7c9d4b5f6', '1.1': '5d8f9c7b4' };
const SUFFIX = ['k2x8p', 'q7w4n', 'm5r9t', 'z3c6v', 'h8j2d', 'p4n7s', 'w9b3f', 't6y1k', 'c2v8m', 'r7d5x', 'n3h9q', 'f8g4w', 'b5l2z', 'j9s6e'];

export function loopEvents(p: Params): LoopEvent[] {
  return String(p.events ?? '').split(';').filter((x): x is LoopEvent => x === 'kill' || x === 'scale' || x === 'image');
}

const clone = (s: LoopState): LoopState => ({ ...s, rss: s.rss.map((r) => ({ ...r, pods: r.pods.map((x) => ({ ...x })) })) });
export const have = (r: Rs) => r.pods.length;
export const total = (s: LoopState) => s.rss.reduce((n, r) => n + r.pods.length, 0);
const pname = (r: Rs, sfx: string) => `shop-${r.hash}-${sfx}`;

/** The whole run: the start, then every event of p.events, as the real controllers would react. */
export function loopsRun(p: Params, broken: Set<string>): Frame<LoopState>[] {
  const frames: Frame<LoopState>[] = [];
  const down = broken.has('kcm');
  let st: LoopState = { want: 3, image: '1.0', rss: [], kcm: true };
  let n = 0;
  const next = () => SUFFIX[n++ % SUFFIX.length];
  const push = (id: string, caption: Bi, focus: string, stop?: Frame<LoopState>['stop']) => {
    frames.push({ id, caption, focus, state: clone(st), stop });
    // what was created in this frame is running by the next one
    for (const r of st.rss) for (const x of r.pods) x.phase = 'run';
  };
  const cur = () => st.rss[st.rss.length - 1];

  push('create', bi(
    'Вы отправили в API-сервер Deployment shop с тремя репликами. Пока это только запись в etcd: ни набора реплик, ни подов ещё нет, поэтому у Deployment «хочу 3», а «есть 0».',
    'You have sent the Deployment shop with three replicas to the API server. So far it is only a record in etcd: there is no ReplicaSet and no pods yet, so the Deployment says “want 3” and “have 0”.'), 'deploy');
  st.rss.push({ hash: HASH['1.0'], image: '1.0', want: 3, pods: [] });
  push('rs', bi(
    'Контроллер Deployment увидел новый объект и не нашёл для его шаблона набора реплик. Он сделал один шаг: создал ReplicaSet с тем же шаблоном и числом реплик 3.',
    'The Deployment controller noticed the new object and found no ReplicaSet for its template. It took one step: it created a ReplicaSet with the same template and three replicas.'), 'rs');
  for (let i = 0; i < 3; i++) cur().pods.push({ name: pname(cur(), next()), phase: 'new' });
  push('pods', bi(
    'Контроллер наборов реплик сравнил «хочу 3» с «есть 0» и создал три пода по шаблону. Он не знает, кто и зачем создал набор: ему достаточно разницы между двумя числами.',
    'The ReplicaSet controller compared “want 3” with “have 0” and created three pods from the template. It does not know who created the set or why: the difference between two numbers is enough.'), 'rs');
  push('ready', bi(
    'Поды запустились, и у обоих контроллеров «хочу» совпало с «есть». Делать им больше нечего, и они ждут через watch следующего изменения.',
    'The pods have started, and for both controllers “want” matches “have”. They have nothing left to do: they wait on a watch for the next change.'), 'pod');

  const evs = loopEvents(p);
  if (down) {
    st.kcm = false;
    push('down', bi(
      'Процесс kube-controller-manager остановился. API-сервер и etcd работают, kubectl отвечает, но в этом процессе жили оба контроллера, и сравнивать числа больше некому.',
      'The kube-controller-manager process has stopped. The API server and etcd work and kubectl answers, but both controllers lived in this process, and nobody is left to compare the numbers.'), 'kcm');
    if (!evs.includes('kill')) evs.push('kill');
  }

  let k = 0;
  for (const ev of evs) {
    k++;
    if (ev === 'kill') {
      const r = cur();
      const gone = r.pods.shift();
      if (!gone) continue;
      if (down) {
        const rows = r.pods.map((x) => `${x.name}   1/1   Running   0   3m`).join('\n');
        push(`kill-${k}`, fmt(bi(
          'Вы удалили под {pod}. Подов стало меньше, чем хочет набор реплик, но контроллер наборов реплик остановлен вместе с kube-controller-manager, и нового пода не будет.',
          'You have deleted the pod {pod}. There are fewer pods than the ReplicaSet wants, but the ReplicaSet controller is stopped together with kube-controller-manager, and no new pod will appear.'), { pod: gone.name }), 'rs', {
          tool: `$ kubectl get pods -l app=shop\nNAME   READY   STATUS   RESTARTS   AGE\n${rows}\n$ kubectl get rs shop-${r.hash}\nNAME              DESIRED   CURRENT   READY   AGE\nshop-${r.hash}   ${r.want}         ${r.want}         ${r.want}       3m`,
          note: bi(
            'Подов два, а в статусе набора по-прежнему записано три: статус тоже пишет контроллер, и он остановлен. Запустите kube-controller-manager, и на первом же проходе цикла контроллер создаст недостающий под.',
            'There are two pods, but the status of the set still says three: the controller writes the status too, and it is stopped. Start kube-controller-manager, and on its first turn the controller creates the missing pod.'),
        });
        continue;
      }
      push(`kill-${k}`, fmt(bi(
        'Вы удалили под {pod}. Ни kubectl, ни API-сервер его не заменяют: в etcd стало на одну запись меньше. Числа расходятся сначала у набора реплик, у которого «есть» теперь меньше, чем «хочу». Deployment ничего не замечает, потому что его набор реплик на месте.',
        'You have deleted the pod {pod}. Neither kubectl nor the API server replaces it: there is one record fewer in etcd. The numbers diverge first at the ReplicaSet, which now has fewer pods than it wants. The Deployment notices nothing, because its ReplicaSet is still there.'), { pod: gone.name }), 'rs');
      const born = { name: pname(r, next()), phase: 'new' as PodPhase };
      r.pods.push(born);
      push(`fix-${k}`, fmt(bi(
        'На следующем проходе цикла контроллер наборов реплик увидел разницу и создал новый под {pod}. Это другой под с другим именем, потому что удалённый под не восстанавливают, а заменяют.',
        'On its next turn the ReplicaSet controller saw the difference and created a new pod, {pod}. It is a different pod with a different name: the old one is not restored but replaced.'), { pod: born.name }), 'pod');
    } else if (ev === 'scale') {
      if (st.want === 4) continue;
      st.want = 4;
      if (down) {
        push(`scale-${k}`, bi(
          'Вы записали в Deployment replicas: 4. Запись в etcd прошла, но контроллер Deployment остановлен, и набор реплик по-прежнему хочет три пода.',
          'You have set replicas: 4 in the Deployment. The write reached etcd, but the Deployment controller is stopped, and the ReplicaSet still wants three pods.'), 'deploy', {
          tool: `$ kubectl get deploy shop\nNAME   READY   UP-TO-DATE   AVAILABLE   AGE\nshop   3/3     3            3           4m`,
          note: bi('В выводе по-прежнему 3/3: число 4 есть только в spec, а статус и поды меняют контроллеры, которые сейчас не работают.', 'The output still says 3/3: the number 4 exists only in spec, and the status and the pods are changed by controllers that are not running now.'),
        });
        continue;
      }
      push(`scale-${k}`, bi(
        'Вы записали в Deployment replicas: 4. Это снова только изменение записи: у Deployment теперь «хочу 4», а подов по-прежнему три.',
        'You have set replicas: 4 in the Deployment. Again this only changes a record: the Deployment now wants 4, and there are still three pods.'), 'deploy');
      cur().want = 4;
      push(`scale-rs-${k}`, bi(
        'Контроллер Deployment не создаёт поды сам. Он переписал число реплик в своём наборе на 4, и теперь разница появилась у набора реплик.',
        'The Deployment controller does not create pods itself. It changed the replica count of its ReplicaSet to 4, and now the ReplicaSet has the difference.'), 'deploy');
      cur().pods.push({ name: pname(cur(), next()), phase: 'new' });
      push(`scale-pod-${k}`, bi(
        'Контроллер наборов реплик увидел «хочу 4» и «есть 3» и создал четвёртый под. Каждый контроллер сделал по одному шагу на своём уровне.',
        'The ReplicaSet controller saw “want 4” and “have 3” and created a fourth pod. Each controller took one step at its own level.'), 'rs');
    } else {
      if (st.image === '1.1') continue;
      st.image = '1.1';
      if (down) {
        push(`image-${k}`, bi(
          'Вы поменяли в шаблоне Deployment образ на trainer/web:1.1. Обновление не начинается, потому что новый набор реплик создаёт контроллер Deployment, а он остановлен.',
          'You have changed the image in the Deployment template to trainer/web:1.1. The rollout does not start: the Deployment controller creates the new ReplicaSet, and it is stopped.'), 'deploy', {
          tool: `$ kubectl rollout status deploy/shop\nWaiting for deployment "shop" rollout to finish: 0 out of ${st.want} new replicas have been updated...`,
          note: bi('Команда ждёт бесконечно, потому что число обновлённых реплик пишет в статус контроллер Deployment.', 'The command waits forever: the Deployment controller writes the number of updated replicas into the status.'),
        });
        continue;
      }
      push(`image-${k}`, bi(
        'Вы поменяли в шаблоне Deployment образ на trainer/web:1.1. Для нового шаблона у контроллера Deployment нет набора реплик, а старый набор с образом 1.0 больше не подходит.',
        'You have changed the image in the Deployment template to trainer/web:1.1. The Deployment controller has no ReplicaSet for the new template, and the old set with image 1.0 no longer matches.'), 'deploy');
      const old = cur();
      const neu: Rs = { hash: HASH['1.1'], image: '1.1', want: 0, pods: [] };
      st.rss.push(neu);
      const N = st.want;
      for (let i = 1; i <= N; i++) {
        neu.want = i;
        neu.pods.push({ name: pname(neu, next()), phase: 'new' });
        old.want = N - i;
        old.pods.shift();
        push(`roll-${k}-${i}`, i === 1
          ? fmt(bi(
            'Контроллер Deployment создал второй набор реплик и дал ему один под. Как только новый под готов, контроллер уменьшает старый набор на один, и подов всё время не меньше {n}.',
            'The Deployment controller created a second ReplicaSet and gave it one pod. As soon as the new pod is ready, the controller shrinks the old set by one, so there are never fewer than {n} pods.'), { n: N })
          : fmt(bi(
            'На следующем шаге того же цикла новый набор хочет {a}, а старый хочет {b}. Контроллер Deployment меняет только два числа, а поды создаёт и удаляет контроллер наборов реплик.',
            'The next step of the same loop: the new set wants {a}, the old one wants {b}. The Deployment controller changes only two numbers, and the ReplicaSet controller creates and deletes the pods.'), { a: i, b: N - i }), 'rs');
      }
      push(`rolled-${k}`, bi(
        'Обновление закончено, и все поды теперь из нового набора. Старый набор остался с нулём реплик, и по нему kubectl rollout undo может вернуть прежнюю версию.',
        'The rollout is complete: all pods come from the new set. The old set stays with zero replicas, and kubectl rollout undo can return to the previous version from it.'), 'rs');
    }
  }
  if (st.rss.some((r) => r.pods.some((x) => x.phase === 'new')) && !down) {
    push('settled', bi(
      'Новые поды запустились, и у каждого контроллера «хочу» снова совпадает с «есть». Контроллеры замирают до следующего изменения.',
      'The new pods have started, and every controller again has what it wants. The controllers go quiet until the next change.'), 'pod');
  }
  return frames;
}

/** After the run: are there as many pods as the newest set wants? */
export function healed(frames: Frame<LoopState>[]): boolean {
  const s = frames[frames.length - 1].state;
  const r = s.rss[s.rss.length - 1];
  return !!r && have(r) === r.want;
}

const W = bi('хочу', 'want');
const H = bi('есть', 'have');

export const loopsScene: Scene<LoopState> = {
  id: 'deep.loops',
  title: bi('Контроллеры: хочу и есть', 'Controllers: want and have'),
  summary: bi(
    'Слева Deployment, в середине его наборы реплик, справа поды. У каждого контроллера два числа, которые показывают, сколько он хочет и сколько есть. Когда числа расходятся, контроллер делает шаг, чтобы они совпали. Сверху процесс kube-controller-manager, в котором эти контроллеры работают.',
    'On the left is the Deployment, in the middle its ReplicaSets, on the right the pods. Each controller has two numbers: how many it wants and how many there are. When the numbers differ, the controller takes a step to make them match. At the top is kube-controller-manager, the process the controllers run in.'),
  legend: [
    { cls: 'sw-err', text: bi('«есть» не совпадает с «хочу», и контроллеру есть что делать', '“have” differs from “want”: the controller has work to do') },
    { cls: 'sw-env', text: bi('под только что создан и запускается', 'the pod has just been created and is starting') },
    { cls: 'sw-ok', text: bi('под работает', 'the pod is running') },
    { cls: 'sw-pale', text: bi('набор реплик с нулём подов, оставлен для отката', 'a ReplicaSet with zero pods, kept for rollback') },
  ],
  knobs: [{ id: 'events', label: bi('События', 'Events'), kind: 'choice', default: '', hidden: true }],
  breakTitle: bi('Сломать', 'Break it'),
  breaks: [{ id: 'kcm', label: bi('Остановить kube-controller-manager', 'Stop kube-controller-manager') }],
  actions: [
    { id: 'kill', label: bi('Удалить один под', 'Delete one pod'), apply: (p) => ({ ...p, events: `${p.events};kill` }) },
    { id: 'scale', label: bi('Записать replicas: 4', 'Set replicas: 4'), apply: (p) => ({ ...p, events: `${p.events};scale` }), when: (p) => !loopEvents(p).includes('scale') },
    { id: 'image', label: bi('Сменить образ на 1.1', 'Change the image to 1.1'), apply: (p) => ({ ...p, events: `${p.events};image` }), when: (p) => !loopEvents(p).includes('image') },
    { id: 'reset', label: bi('Начать сначала', 'Start over'), apply: (p) => ({ ...p, events: '' }), when: (p) => loopEvents(p).length > 0 },
  ],
  asks: [{
    id: 'kill',
    prompt: bi('Вы удаляете один из подов. Что произойдёт дальше?', 'You delete one of the pods. What happens next?'),
    options: [
      { id: 'new', text: bi('Набор реплик создаст новый под с другим именем', 'The ReplicaSet creates a new pod with a different name') },
      { id: 'same', text: bi('Тот же под запустится заново с прежним именем', 'The same pod starts again with its old name') },
      { id: 'none', text: bi('Подов так и останется на один меньше', 'There stays one pod fewer') },
    ],
    trigger: (c) => c.kind === 'action' && c.id === 'kill',
    resolve: (f) => (healed(f) ? 'new' : 'none'),
    why: bi(
      'Удалённый под никто не восстанавливает. Контроллер наборов реплик видит, что подов меньше, чем нужно, и создаёт новый под по шаблону. Если kube-controller-manager остановлен, сравнивать некому, и подов остаётся меньше.',
      'Nobody restores a deleted pod. The ReplicaSet controller sees that there are fewer pods than needed and creates a new one from the template. If kube-controller-manager is stopped, nobody compares, and there stay fewer pods.'),
  }],
  cards: {
    kcm: {
      title: 'kube-controller-manager',
      what: bi('Процесс control plane, в котором работают несколько десятков встроенных контроллеров: наборов реплик, Deployment, пространств имён, сборщика мусора, узлов и других. Каждый контроллер в нём — отдельный цикл согласования, а общий у них только процесс и соединение с API-сервером.', 'A control-plane process that runs several dozen built-in controllers: ReplicaSets, Deployments, namespaces, the garbage collector, nodes and others. Each controller in it is a separate reconcile loop; they share only the process and the connection to the API server.'),
      who: bi('Его запускает kubelet узла control plane как статический под, а в kubeadm-кластере его манифест лежит в /etc/kubernetes/manifests.', 'The kubelet of a control-plane node starts it as a static pod; in a kubeadm cluster its manifest lies in /etc/kubernetes/manifests.'),
      see: 'kubectl -n kube-system get pods -l component=kube-controller-manager',
    },
    loop: {
      title: bi('Цикл согласования', 'The reconcile loop'),
      what: bi('Контроллер работает по кругу: читает желаемое состояние, читает фактическое, делает шаг к желаемому и ждёт следующего изменения. Он каждый раз смотрит на состояние целиком, а не на то, какое событие пришло, поэтому пропущенное событие ничего не ломает.', 'A controller works in a loop: it reads the desired state, reads the actual one, takes a step towards the desired state and waits for the next change. Each time it looks at the whole state rather than at the event that arrived, so a missed event breaks nothing.'),
      who: bi('Круг запускает изменение объекта, которое контроллер видит через watch, или периодическая повторная проверка.', 'A turn starts on a change the controller sees on its watch, or on a periodic resync.'),
    },
    deploy: {
      title: 'Deployment',
      what: bi('Объект, который описывает приложение целиком: шаблон пода, число реплик и способ обновления. Контроллер Deployment не создаёт поды сам: для каждого шаблона он заводит набор реплик и двигает число реплик в старом и новом наборах, пока обновление не закончится.', 'An object that describes the whole application: the pod template, the number of replicas and the update strategy. The Deployment controller does not create pods itself: for each template it creates a ReplicaSet and moves the replica counts of the old and new sets until the rollout is over.'),
      who: bi('Его создаёте вы, например командой kubectl create deployment или манифестом.', 'You create it, for example with kubectl create deployment or a manifest.'),
      see: 'kubectl get deploy shop -o wide',
    },
    rs: {
      title: bi('ReplicaSet (набор реплик)', 'ReplicaSet'),
      what: bi('Объект, который говорит «подов с такими метками должно быть столько-то» и несёт шаблон, по которому их создавать. Контроллер наборов реплик считает поды, подходящие под селектор, и создаёт недостающие или удаляет лишние.', 'An object that says “there must be this many pods with these labels” and carries the template to create them from. The ReplicaSet controller counts the pods that match the selector and creates the missing ones or deletes the extra ones.'),
      who: bi('Его создаёт контроллер Deployment, а в конце имени стоит хеш шаблона пода.', 'The Deployment controller creates it, and the name ends with the hash of the pod template.'),
      see: 'kubectl get rs -l app=shop',
    },
    pod: {
      title: bi('Под', 'Pod'),
      what: bi('Под — запись в etcd о том, какие контейнеры запустить. Удалённый под не восстанавливают: набор реплик создаёт вместо него новый под со своим именем.', 'A pod is a record in etcd saying which containers to run. A deleted pod is not restored: the ReplicaSet creates a new pod with its own name instead.'),
      who: bi('Его создаёт контроллер наборов реплик по шаблону из своего набора.', 'The ReplicaSet controller creates it from the template of its set.'),
      see: 'kubectl get pods -l app=shop',
    },
  },
  size: (n) => (n ? { w: 380, h: 640 } : { w: 860, h: 420 }),
  run: (p, broken) => loopsRun(p, broken),
  draw(g, f, v) {
    const n = v.narrow;
    const st = f.state;
    // kube-controller-manager band with its two loops
    const bw = n ? 360 : 820;
    const kcm = el('kcm', loopsScene, '', rect(10, 10, bw, 56, st.kcm ? 'box-proc' : 'box-zombie', 8),
      text(22, 30, 'kube-controller-manager', 'dx-big dx-mono'),
      text(22, 50, t(st.kcm ? bi('работает', 'running') : bi('остановлен', 'stopped')), st.kcm ? 'dx-small dx-muted' : 'dx-small dx-errt'));
    g.append(kcm);
    const chips = [bi('↻ контроллер Deployment', '↻ Deployment controller'), bi('↻ контроллер наборов реплик', '↻ ReplicaSet controller')];
    chips.forEach((c, i) => {
      const x = n ? 190 + 0 : 330 + i * 250, y = n ? 18 + i * 22 : 24;
      g.append(el('loop', loopsScene, st.kcm ? '' : 'pale', rect(x, y, n ? 170 : 236, n ? 18 : 28, 'chip', 5), text(x + 8, y + (n ? 13 : 18), t(c), 'dx-small')));
    });

    const dial = (x: number, y: number, want: number, has: number) => {
      const off = want !== has;
      return [
        rect(x, y, 70, 22, 'chip', 4), text(x + 35, y + 15, `${t(W)} ${want}`, 'dx-small dx-mono', 0, 'middle'),
        rect(x + 76, y, 70, 22, off ? 'box-err' : 'chip', 4), text(x + 111, y + 15, `${t(H)} ${has}`, off ? 'dx-small dx-mono dx-errt' : 'dx-small dx-mono', 0, 'middle'),
      ];
    };

    // Deployment
    const dx = n ? 95 : 30, dy = n ? 84 : 140;
    g.append(el('deploy', loopsScene, '', rect(dx, dy, 190, 104, 'box', 10),
      text(dx + 12, dy + 22, 'Deployment shop', 'dx-big'),
      text(dx + 12, dy + 42, `trainer/web:${st.image}`, 'dx-mono dx-small dx-muted'),
      ...dial(dx + 12, dy + 62, st.want, total(st))));

    // ReplicaSets and their pods
    st.rss.forEach((r, i) => {
      const rx = n ? 80 : 300, ry = n ? 230 + i * 200 : 92 + i * 160;
      const empty = r.want === 0 && r.pods.length === 0;
      g.append(line(n ? [dx + 95, dy + 104] : [dx + 190, dy + 52], n ? [rx + 110, ry] : [rx, ry + 52], 'wire-thin'));
      g.append(el('rs', loopsScene, empty ? 'pale' : '', rect(rx, ry, 220, 104, 'box', 10),
        text(rx + 12, ry + 22, `ReplicaSet shop-${r.hash}`, 'dx-mono dx-small'),
        text(rx + 12, ry + 42, `trainer/web:${r.image}`, 'dx-mono dx-small dx-muted'),
        ...dial(rx + 12, ry + 62, r.want, have(r))));
      r.pods.forEach((x, j) => {
        const px = n ? 14 + j * 90 : 560 + j * 72, py = n ? ry + 124 : ry + 22;
        g.append(line(n ? [rx + 110, ry + 104] : [rx + 220, ry + 52], n ? [px + 40, py] : [px, py + 30], 'wire-thin'));
        g.append(el('pod', loopsScene, x.phase === 'new' ? 'dx-pop' : '', rect(px, py, n ? 82 : 66, 60, x.phase === 'new' ? 'box-warn' : 'box-ok', 8),
          text(px + (n ? 41 : 33), py + 24, x.name.slice(-5), 'dx-mono dx-small', 0, 'middle'),
          text(px + (n ? 41 : 33), py + 42, t(x.phase === 'new' ? bi('запуск', 'starting') : bi('работает', 'running')), 'dx-small dx-muted', 0, 'middle')));
      });
    });
  },
  below(f) {
    const r = f.state.rss[f.state.rss.length - 1];
    if (!r) return null;
    return h('div.dx-below', {}, h('pre.dx-term', {}, `$ kubectl get rs -l app=shop\nNAME              DESIRED\n${f.state.rss.map((x) => `shop-${x.hash}   ${x.want}`).join('\n')}`));
  },
  delta(_prev, next, c) {
    if (c.kind === 'break') return c.on
      ? bi('kube-controller-manager остановлен: объекты по-прежнему можно менять, но никто не приводит мир в соответствие с ними.', 'kube-controller-manager is stopped: objects can still be changed, but nobody brings the world in line with them.')
      : bi('kube-controller-manager снова работает, и контроллеры доводят числа до совпадения.', 'kube-controller-manager runs again, and the controllers bring the numbers back in line.');
    if (c.kind !== 'action') return null;
    if (c.id === 'kill') return healed(next) ? bi('Под удалён, и набор реплик создал вместо него новый.', 'The pod was deleted, and the ReplicaSet created a new one in its place.') : bi('Под удалён, а замены нет, потому что контроллеры остановлены.', 'The pod was deleted, and there is no replacement: the controllers are stopped.');
    if (c.id === 'scale') return bi('Число реплик поменялось в Deployment, а до подов его довели два контроллера по очереди.', 'The replica count changed in the Deployment, and two controllers in turn carried it down to the pods.');
    if (c.id === 'image') return bi('Новый образ дал новый шаблон, а новый шаблон — новый набор реплик.', 'The new image made a new template, and the new template a new ReplicaSet.');
    return null;
  },
};
