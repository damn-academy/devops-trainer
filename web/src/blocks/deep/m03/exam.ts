// The module exam of module 3, deep.exam.m03 (design/10 §6.1): six cards
// from the tracker, each on its own cluster; two critical tasks, a beyond-
// the-course task found in the kubectl help, pools so that a retake after
// 24 hours gets another variant, and an explain question.

import { bi } from '../../../core/i18n';
import type { Exam } from '../../../core/types';
import { mcq, options } from '../shared';
import { deployment, podUids } from './lab-common';
import { cluster, REAL_CP, SHARED_CP, simOnly } from './shared';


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
const BIG_POD = `apiVersion: v1
kind: Pod
metadata:
  name: report
spec:
  containers:
    - name: web
      image: trainer/web:1.0
      resources:
        requests:
          cpu: "64"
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
  'Control plane во вкладке нельзя остановить по частям, поэтому задание проверяется в симуляторе. ' + REAL_CP[0],
  'The control plane in the tab cannot be stopped piece by piece, so the task is checked in the simulator. ' + REAL_CP[1],
  SHARED_CP,
);
const IMG = { images: ['trainer/web:1.0'] };
const k8sOf = (f: unknown) => (f as { k8s: { objects: { kind: string; metadata?: { name?: string; labels?: Record<string, string>; annotations?: Record<string, string>; ownerReferences?: { kind: string; name: string }[] } }[]; pods: { name: string; node: string; ready: boolean; labels: Record<string, string> }[] } }).k8s;

export const M03_EXAM: Exam = {
  id: 'deep.exam.m03',
  block: 'deep',
  title: bi('Экзамен модуля 3: дежурство у control plane', 'Module 3 exam: on duty at the control plane'),
  intro: bi(
    'Перед вами шесть карточек из трекера, и у пяти из них свой кластер. Сначала выясните, на каком участке control plane застряла работа, а потом чините так, как написано в карточке: если сказано «не перезапуская поды», пересоздание подов не засчитывается. Открыты справка kubectl, `kubectl explain` и страницы kubernetes.io, а наставник выключен. Одна карточка требует того, чего в курсе не было: ответ найдётся в справке kubectl. Задания проверяются по состоянию кластера.',
    'Six cards from the tracker, each with its own cluster. First find out at which part of the control plane the work got stuck, then fix it the way the card says: where it says “without restarting the pods”, recreated pods do not count. The kubectl help, `kubectl explain` and the kubernetes.io pages are open; the mentor is off. One card asks for something the course did not show: the answer is in the kubectl help. Tasks are checked by the state of the cluster.',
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
      weight: 25,
      critical: true,
      kind: 'task',
      setup: cluster({ files: { 'api.yaml': API }, manifests: [API] }),
      task: {
        id: 'x-rename',
        prompt: bi('Карточка «Переименовать `api` в `api-v2`». Deployment `api` должен называться `api-v2`, а поды при этом перезапускать нельзя: те же два пода должны работать под управлением `api-v2`. Описание лежит в `api.yaml`.', 'Card “Rename `api` to `api-v2`”. The Deployment `api` must be called `api-v2` without restarting the pods: the same two pods, now managed by `api-v2`. The description is in `api.yaml`.'),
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
      weight: 20,
      critical: true,
      kind: 'task',
      setup: cluster({ manifests: [deployment('shop', 2)], components: { 'controller-manager': false } }),
      task: {
        id: 'x-stopped',
        prompt: bi('Карточка «Магазин не запускается». Deployment `shop` применён, а подов нет. Добейтесь двух готовых подов `shop`.', 'Card “The shop does not come up”. The Deployment `shop` is applied, and there are no pods. Get two ready `shop` pods.'),
        check: { when: 'k8s.pods[labels.app=shop][ready=true]#=2' },
        concepts: ['deep.kcm'],
        real: STOPPED,
      },
    },
    {
      id: 'pending',
      weight: 20,
      pool: 'pending',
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
      id: 'pending-node',
      weight: 20,
      pool: 'pending',
      kind: 'task',
      setup: cluster({ manifests: [BIG_POD] }),
      task: {
        id: 'x-pending-node',
        prompt: bi('Карточка «Отчёт висит в Pending». Под `report` не запускается уже час, а в его событиях планировщик жалуется на узлы. Добейтесь, чтобы под с этим именем из того же образа работал.', 'Card “The report hangs in Pending”. The pod `report` has not started for an hour, and the scheduler complains about the nodes in its events. Get a pod with this name from the same image running.'),
        check: { when: "k8s.pods[name=report][ready=true]#=1 && k8s.pods[name=report][image='trainer/web:1.0']#=1" },
        concepts: ['deep.scheduler'],
        real: IMG,
      },
    },
    {
      id: 'labels',
      weight: 15,
      pool: 'labels',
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
      id: 'labels-back',
      weight: 15,
      pool: 'labels',
      kind: 'task',
      setup: cluster({ manifests: PODS }),
      task: {
        id: 'x-labels-back',
        prompt: bi('Карточка «Пометить стабильный слой». Наклейте метку `release=stable` на все поды магазина, кроме подов слоя `front`, и больше ни на какие.', 'Card “Mark the stable tier”. Put the label `release=stable` on all shop pods except the pods of the `front` tier, and on no others.'),
        check: { when: "k8s.pods[labels.release=stable]#=1 && k8s.pods[name=back-a][labels.release=stable]#=1" },
        concepts: ['deep.selector', 'deep.label'],
        real: IMG,
      },
    },
    {
      id: 'owner',
      weight: 10,
      beyond: true,
      kind: 'task',
      setup: cluster({ manifests: [deployment('report', 2)] }),
      task: {
        id: 'x-owner',
        prompt: bi('Карточка «Кто хозяин отчётов». Запишите на Deployment `report` пометку `owner=reports` так, чтобы она не попала в метки и не участвовала в селекторах. Поды трогать нельзя.', 'Card “Who owns the reports”. Put the note `owner=reports` on the Deployment `report` so that it does not become a label and takes no part in selectors. The pods must not be touched.'),
        check: {
          when: (f, start) =>
            k8sOf(f).objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'report' && o.metadata.annotations?.owner === 'reports' && !o.metadata.labels?.owner) &&
            (!start || podUids(f, 'report') === podUids(start, 'report')),
        },
        concepts: ['deep.api-object'],
        real: IMG,
      },
    },
    {
      id: 'watch',
      weight: 10,
      kind: 'quiz',
      item: mcq(
        'deep.q.m03-exam-410',
        bi('Карточка «Оператор пишет в журнал код 410 (Expired) и начинает всё заново». Контроллер, который команда написала сама, после каждого долгого обрыва связи перечитывает все объекты. Что это значит?', 'Card “The operator logs code 410 (Expired) and starts over”. A team’s own controller re-reads all objects after every long loss of connection. What does it mean?'),
        options(
          [bi('Контроллер ведёт себя правильно: истории, с которой он хотел продолжить watch, у API-сервера уже нет, и единственный выход — прочитать список заново.', 'The controller behaves correctly: the API server no longer has the history it wanted to continue its watch from, and the only way out is to read the list again.'), bi('Ответ 410 означает, что номер ревизии стал слишком старым. Повторное чтение списка — штатное поведение client-go.', 'The 410 answer means the revision number has become too old. Reading the list again is the normal behaviour of client-go.')],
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
        bi('пропущенную разницу контроллер увидит на следующем проходе цикла', 'a missed difference is visible on the next round'),
        bi('после переподключения контроллер читает список заново', 'after reconnecting the controller reads the list again'),
      ],
    },
  ],
};
