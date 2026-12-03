// The end of module 3: the module quiz (design/10 §4.1: 4–6 tasks of at
// least two types, an application task and the module's documentation task)
// and the module exam (critical tasks, a pass threshold, a retake after 24
// hours with another variant).

import { bi } from '../../../core/i18n';
import type { Exam, Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { deployment, podUids } from './labs';
import { M, src } from './sources';
import { cluster, SHARED_CP, simOnly, text } from './shared';

export const MODULE_QUIZ: QuizItem[] = [
  {
    id: 'deep.q.m03-chain-order',
    kind: 'order',
    prompt: bi('Вы применили новый Deployment `shop`. Расставьте по порядку, что происходит в кластере, пока не запустятся контейнеры.', 'You applied a new Deployment `shop`. Put in order what happens in the cluster until the containers start.'),
    steps: [
      { id: 'store', text: bi('API-сервер записывает Deployment в etcd', 'the API server writes the Deployment into etcd') },
      { id: 'rs', text: bi('контроллер Deployment создаёт набор реплик', 'the Deployment controller creates a ReplicaSet') },
      { id: 'pods', text: bi('контроллер наборов реплик создаёт поды', 'the ReplicaSet controller creates the pods') },
      { id: 'bind', text: bi('планировщик записывает в каждый под имя узла', 'the scheduler writes a node name into every pod') },
      { id: 'run', text: bi('kubelet выбранного узла запускает контейнеры', 'the kubelet of the chosen node starts the containers') },
    ],
    concepts: ['deep.deployment', 'deep.scheduler'],
  },
  {
    id: 'deep.q.m03-who-writes',
    kind: 'match',
    prompt: bi('Сопоставьте поле объекта с тем, кто его пишет.', 'Match each field of an object with who writes it.'),
    pairs: [
      { id: 'spec', left: '`spec.replicas`', right: bi('автор объекта', 'the object’s author') },
      { id: 'rv', left: '`metadata.resourceVersion`', right: bi('API-сервер', 'the API server') },
      { id: 'node', left: '`spec.nodeName`', right: bi('планировщик', 'the scheduler') },
      { id: 'owner', left: '`metadata.ownerReferences`', right: bi('контроллер, создавший объект', 'the controller that created the object') },
    ],
    concepts: ['deep.spec-status', 'deep.owner-reference'],
  },
  {
    id: 'deep.q.m03-orphan-cmd',
    kind: 'fill-command',
    prompt: bi('Удалите Deployment `shop` так, чтобы его набор реплик и поды остались работать.', 'Delete the Deployment `shop` so that its ReplicaSet and pods keep running.'),
    template: 'kubectl delete deployment shop ___',
    answers: ['--cascade=orphan', '--cascade orphan'],
    misconceptions: [
      { match: '--cascade=foreground', why: bi('При `foreground` сборщик мусора удаляет детей первыми, а владельца после них.', 'With `foreground` the garbage collector deletes the children first and the owner after them.') },
      { match: '--cascade=background', why: bi('`background` — способ по умолчанию: дети удаляются следом за владельцем.', '`background` is the default: the children are deleted after the owner.') },
    ],
    concepts: ['deep.gc'],
  },
  mcq(
    'deep.q.m03-two-etcd',
    bi('Для надёжности к одному участнику etcd добавили второй. Как изменилась устойчивость кластера к отказу машины?', 'For reliability a second etcd member was added to one. How did the cluster’s tolerance of a machine failure change?'),
    options(
      [bi('Стала хуже: машин, способных остановить запись, стало две.', 'It got worse: there are now two machines that can stop writes.'), bi('Большинство из двух — два, поэтому кластер из двух участников не переживает ни одного отказа. Устойчивость к одному отказу дают три участника.', 'A majority of two is two, so a cluster of two members survives no failure. Tolerance of one failure takes three members.')],
      [bi('Стала лучше: теперь кластер переживает отказ любого одного участника, потому что у каждой записи есть вторая копия.', 'It got better: the cluster now survives the failure of any one member, because every write has a second copy.'), bi('Оставшийся один участник из двух — не большинство, и записи он принимать не станет.', 'The one remaining member of two is not a majority, and it does not accept writes.')],
      [bi('Не изменилась: кластер по-прежнему останавливает запись при отказе любой из машин, как и с одним участником.', 'It did not change: the cluster still stops writes when any machine fails, just as with one member.'), bi('Изменилась к худшему: раньше запись останавливал отказ одной машины, теперь — любой из двух.', 'It changed for the worse: before, the failure of one machine stopped writes; now that of either of two does.')],
    ),
    ['deep.quorum'],
  ),
  mcq(
    'deep.q.m03-ns-delete',
    bi('Вы удалили пространство имён Kubernetes `shop`. Что стало с процессами контейнеров его подов на узлах?', 'You deleted the Kubernetes namespace `shop`. What happened to the container processes of its pods on the nodes?'),
    options(
      [bi('Они завершились: удаление папки удаляет объекты в ней, а kubelet останавливает контейнеры удалённых подов.', 'They exited: deleting the folder deletes the objects in it, and the kubelet stops the containers of the deleted pods.'), bi('Пространство имён Kubernetes действует через объекты API. Процессы остановил kubelet, когда увидел, что объектов подов больше нет.', 'A Kubernetes namespace acts through API objects. The kubelet stopped the processes when it saw that the pod objects were gone.')],
      [bi('Ничего: пространство имён Kubernetes с процессами не связано.', 'Nothing: a Kubernetes namespace has no link to processes.'), bi('Напрямую не связано, но удаление папки удаляет поды, а за удалёнными подами kubelet останавливает контейнеры.', 'Not directly, but deleting the folder deletes the pods, and the kubelet stops the containers of deleted pods.')],
      [bi('Ядро уничтожило пространства имён процессов вместе с папкой Kubernetes, и все процессы в них завершились аварийно.', 'The kernel destroyed the processes’ namespaces together with the Kubernetes folder, and all processes in them crashed.'), bi('Пространство имён Kubernetes в ядро не попадает. Контейнеры остановил kubelet обычным порядком, сигналом TERM.', 'A Kubernetes namespace never reaches the kernel. The kubelet stopped the containers the ordinary way, with TERM.')],
    ),
    ['deep.k8s-namespace'],
  ),
];

const REPORT = deployment('report', 2);

export const moduleQuiz: Lesson = {
  id: 'deep.m03.quiz',
  block: 'deep',
  title: bi('Проверка по модулю 3', 'Module 3 check'),
  summary: bi(
    'Короткая проверка по всему модулю: путь бланка от kubectl до контейнера, кто какое поле пишет, сборщик мусора, кворум etcd и пространства имён. В конце задание со справкой kubectl и ссылка на экзамен модуля.',
    'A short check over the whole module: a form’s path from kubectl to a container, who writes which field, the garbage collector, the etcd quorum and namespaces. At the end, a task with the kubectl help and a link to the module exam.',
  ),
  introduces: [],
  uses: ['deep.api-object', 'deep.spec-status', 'deep.gc', 'deep.quorum', 'deep.k8s-namespace', 'deep.scheduler'],
  tier: 'core',
  minutes: 10,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.objects, M.gc, M.etcdFaq]),
  sections: [
    { id: 'quiz', kind: 'quiz', step: 'exit', items: MODULE_QUIZ.map((q) => q.id) },
    {
      id: 'docs',
      kind: 'docs',
      step: 'exit',
      mode: 'find',
      prompt: bi('Найдите в справке `kubectl delete`, какие значения принимает флаг, который выбирает, что сборщик мусора сделает с детьми удаляемого объекта. Затем удалите Deployment `report` так, чтобы его поды остались.', 'Find in the `kubectl delete` help which values the flag takes that chooses what the garbage collector does with the children of the deleted object. Then delete the Deployment `report` so that its pods stay.'),
      ref: { page: 'help/kubectl-delete', anchor: 'OPTIONS', line: '--cascade' },
      terminal: {
        setup: cluster({ manifests: [REPORT] }),
        task: {
          id: 'orphan',
          prompt: bi('Deployment `report` удалён, а два его пода продолжают работать.', 'The Deployment `report` is deleted, and its two pods keep running.'),
          check: { when: (f, start) => !(f as unknown as { k8s: { objects: { kind: string; metadata?: { name?: string } }[] } }).k8s.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'report') && podUids(f, 'report').split(',').filter(Boolean).length === 2 && (!start || podUids(f, 'report') === podUids(start, 'report')) },
          concepts: ['deep.gc'],
          real: { images: ['trainer/web:1.0'] },
        },
      },
    },
    text(
      'exam',
      'Когда проверка пройдена, переходите к [экзамену модуля](#/exam/deep.m03.exam). На экзамене пять карточек из трекера, каждая со своим кластером; обязательные задания отмечены, а для сдачи нужно ещё набрать 70 процентов. Открыты справка kubectl, `kubectl explain` и страницы kubernetes.io. Пересдать экзамен можно через сутки, и вариант будет другим.',
      'Once the check is passed, go on to the [module exam](#/exam/deep.m03.exam). The exam has five cards from the tracker, each with its own cluster; the mandatory tasks are marked, and passing also takes 70 percent. The kubectl help, `kubectl explain` and the kubernetes.io pages are open. The exam can be retaken after a day, with another variant.',
      'review',
    ),
  ],
};

// ── the module exam ──

const API = deployment('api', 2);
const BAD_SCHED = `apiVersion: v1
kind: Pod
metadata:
  name: report
spec:
  schedulerName: default-schedular
  containers:
    - name: web
      image: trainer/web:1.0
`;
const PODS = ['front-a', 'front-b', 'front-canary', 'back-a'].map((n) => `apiVersion: v1
kind: Pod
metadata:
  name: ${n}
  labels:
    app: shop
    tier: ${n.startsWith('front') ? 'front' : 'back'}${n.endsWith('canary') ? '\n    canary: "true"' : ''}
spec:
  containers:
    - name: web
      image: trainer/web:1.0
`);
const STOPPED = simOnly(
  'Управляющий слой во вкладке нельзя остановить по частям, поэтому это задание идёт в симуляторе.',
  'The control plane in the tab cannot be stopped piece by piece, so this task runs in the simulator.',
  SHARED_CP,
);
const IMG = { images: ['trainer/web:1.0'] };
const k8sOf = (f: unknown) => (f as { k8s: { objects: { kind: string; metadata?: { name?: string; labels?: Record<string, string>; ownerReferences?: { kind: string; name: string }[] } }[]; pods: { name: string; node: string; ready: boolean; labels: Record<string, string> }[] } }).k8s;

export const m03Exam: Exam = {
  id: 'deep.m03.exam',
  block: 'deep',
  title: bi('Экзамен модуля 3: дежурство у управляющего слоя', 'Module 3 exam: on duty at the control plane'),
  intro: bi(
    'Перед вами пять карточек из трекера, и у каждой свой кластер. Сначала выясните, на каком участке управляющего слоя застряла работа, а потом чините так, как написано в карточке: если сказано «не перезапуская поды», пересоздание подов не засчитывается. Открыты справка kubectl, `kubectl explain` и страницы kubernetes.io, а наставник выключен. Задания проверяются по состоянию кластера.',
    'Five cards from the tracker, each with its own cluster. First find out at which part of the control plane the work got stuck, then fix it the way the card says: where it says “without restarting the pods”, recreated pods do not count. The kubectl help, `kubectl explain` and the kubernetes.io pages are open; the mentor is off. Tasks are checked by the state of the cluster.',
  ),
  story: bi(
    'Вы дежурите в платформенной команде. За смену пришли карточки от команды магазина, команды отчётов и от соседей по кластеру.',
    'You are on duty in the platform team. During the shift cards came from the shop team, the reports team and the neighbours on the cluster.',
  ),
  minutes: 45,
  pass: 0.7,
  allowedDocs: ['kubectl-explain', 'help', 'kubernetes.io'],
  tasks: [
    {
      id: 'rename',
      weight: 1,
      critical: true,
      kind: 'task',
      setup: cluster({ files: { 'api.yaml': API }, manifests: [API] }),
      task: {
        id: 'x-rename',
        prompt: bi('Карточка «Переименовать `api` в `api-v2`». Deployment `api` должен называться `api-v2`, не перезапуская поды: те же два пода, теперь под управлением `api-v2`. Описание лежит в `api.yaml`.', 'Card “Rename `api` to `api-v2`”. The Deployment `api` must be called `api-v2` without restarting the pods: the same two pods, now managed by `api-v2`. The description is in `api.yaml`.'),
        check: {
          when: (f, start) => {
            const k = k8sOf(f);
            return k.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'api-v2') && !k.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'api') && podUids(f, 'api').split(',').filter(Boolean).length === 2 && (!start || podUids(f, 'api') === podUids(start, 'api'));
          },
        },
        concepts: ['deep.owner-reference', 'deep.gc'],
        real: IMG,
      },
    },
    {
      id: 'stopped',
      weight: 1,
      critical: true,
      kind: 'task',
      setup: cluster({ manifests: [deployment('shop', 2)], components: { 'controller-manager': false } }),
      task: {
        id: 'x-stopped',
        prompt: bi('Карточка «Магазин не поднимается». Deployment `shop` применён, а подов нет. Добейтесь двух готовых подов `shop`.', 'Card “The shop does not come up”. The Deployment `shop` is applied, and there are no pods. Get two ready `shop` pods.'),
        check: { when: 'k8s.pods[labels.app=shop][ready=true]#=2' },
        concepts: ['deep.kcm'],
        real: STOPPED,
      },
    },
    {
      id: 'pending',
      weight: 1,
      kind: 'task',
      setup: cluster({ manifests: [BAD_SCHED] }),
      task: {
        id: 'x-pending',
        prompt: bi('Карточка «Отчёт висит в Pending». Под `report` не запускается уже час. Добейтесь, чтобы под с этим именем из того же образа работал.', 'Card “The report hangs in Pending”. The pod `report` has not started for an hour. Get a pod with this name from the same image running.'),
        check: { when: "k8s.pods[name=report][ready=true]#=1 && k8s.pods[name=report][image='trainer/web:1.0']#=1" },
        concepts: ['deep.scheduler'],
        real: IMG,
      },
    },
    {
      id: 'labels',
      weight: 1,
      kind: 'task',
      setup: cluster({ manifests: PODS }),
      task: {
        id: 'x-labels',
        prompt: bi('Карточка «Пометить стабильные витрины». Наклейте метку `release=stable` на все поды слоя `front`, кроме пробных с меткой `canary`, и больше ни на какие.', 'Card “Mark the stable storefronts”. Put the label `release=stable` on all pods of the `front` tier except the trial ones labelled `canary`, and on no others.'),
        check: { when: "k8s.pods[labels.release=stable]#=2 && k8s.pods[name=front-a][labels.release=stable]#=1 && k8s.pods[name=front-b][labels.release=stable]#=1" },
        concepts: ['deep.selector', 'deep.label'],
        real: IMG,
      },
    },
    {
      id: 'watch',
      weight: 1,
      kind: 'quiz',
      item: mcq(
        'deep.q.m03-exam-410',
        bi('Карточка «Оператор пишет 410 Gone и начинает всё заново». Свой контроллер команды после каждого долгого обрыва связи перечитывает все объекты. Что это значит?', 'Card “The operator logs 410 Gone and starts over”. A team’s own controller re-reads all objects after every long loss of connection. What does it mean?'),
        options(
          [bi('Контроллер ведёт себя правильно: история, с которой он хотел продолжить watch, уплотнена, и единственный выход — прочитать список заново.', 'The controller behaves correctly: the history it wanted to continue its watch from has been compacted, and the only way out is to read the list again.'), bi('Ответ 410 означает, что номер ревизии стал слишком старым. Повторное чтение списка — штатное поведение client-go.', 'The 410 answer means the revision number has become too old. Reading the list again is the normal behaviour of client-go.')],
          [bi('etcd потерял данные, и кластер нужно восстанавливать из резервной копии.', 'etcd has lost data, and the cluster must be restored from a backup.'), bi('Уплотнение удаляет только старые версии объектов; текущие данные на месте.', 'Compaction removes only old versions of objects; the current data is in place.')],
          [bi('API-сервер перегружен и отказывает в запросах.', 'The API server is overloaded and refuses requests.'), bi('Перегрузку сервер обозначает кодом 429, а 410 говорит об устаревшем номере ревизии.', 'The server marks overload with code 429, while 410 speaks of a stale revision number.')],
        ),
        ['deep.compaction', 'deep.watch'],
      ),
    },
  ],
  explain: [
    {
      id: 'why-level',
      prompt: bi('Объясните, почему контроллеру Kubernetes не страшно пропустить событие.', 'Explain why a Kubernetes controller does not mind missing an event.'),
      keyPoints: [
        bi('контроллер сравнивает желаемое состояние с фактическим целиком', 'the controller compares the whole desired state with the actual one'),
        bi('пропущенная разница видна на следующем круге', 'a missed difference is visible on the next round'),
        bi('после переподключения контроллер читает список заново', 'after reconnecting the controller reads the list again'),
      ],
    },
  ],
};

export const M03_EXAMS: Exam[] = [m03Exam];
