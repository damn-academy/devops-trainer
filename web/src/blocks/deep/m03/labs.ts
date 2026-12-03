// The practice lessons at the end of module 3: four labs that state a result,
// not the steps, and check the cluster's state. Each lab joins several ideas
// of the module in one situation from real work.

import { bi } from '../../../core/i18n';
import type { Facts, Lesson } from '../../../core/types';
import type { K8sFacts } from '../../../engine/kube-lite/facts';
import { M, src } from './sources';
import { cluster, realOnly, SHARED_CP, simOnly, step, text } from './shared';

export const deployment = (name: string, replicas: number, labels: Record<string, string> = { app: name }) => `apiVersion: apps/v1
kind: Deployment
metadata:
  name: ${name}
spec:
  replicas: ${replicas}
  selector:
    matchLabels:
${Object.entries(labels).map(([k, v]) => `      ${k}: ${v}`).join('\n')}
  template:
    metadata:
      labels:
${Object.entries(labels).map(([k, v]) => `        ${k}: ${v}`).join('\n')}
    spec:
      containers:
        - name: web
          image: trainer/web:1.0
`;

const k8s = (f: Facts) => (f as unknown as { k8s?: K8sFacts }).k8s;
/** The uids of the pods of an app, sorted: the same string means no pod was recreated. */
export const podUids = (f: Facts | undefined, app: string) => (f ? (k8s(f)?.pods ?? []).filter((p) => p.labels.app === app).map((p) => p.uid).sort().join() : '');

const IMG = { images: ['trainer/web:1.0'] };

const lab = (id: string, title: [string, string], minutes: number, uses: string[], sections: Lesson['sections']): Lesson => ({
  id,
  block: 'deep',
  title: bi(title[0], title[1]),
  introduces: [],
  uses,
  tier: 'core',
  minutes,
  verifiedVersion: 'Kubernetes 1.37 (kube.wasm in the tab and the kube-lite simulator)',
  sources: src([M.owners, M.gc, M.controllers, M.leases, M.ssa, M.apiConcepts]),
  sections,
});

// ── Lab 1: rename a Deployment without restarting its pods ──

const API = deployment('api', 2);

export const labOrphans = lab('deep.m03.lab-orphans', ['Лабораторная: переименовать без перезапуска', 'Lab: rename without a restart'], 20, ['deep.owner-reference', 'deep.gc', 'deep.selector', 'deep.deployment'], [
  text(
    'situation',
    'Команда переходит на новые имена, и Deployment `api` должен называться `api-v2`. Имя объекта поменять нельзя, его можно только создать заново. Но в этот час `api` обслуживает клиентов, и перезапуск подов означает обрыв их соединений. Перенесите приложение под новое имя так, чтобы ни один под не был пересоздан. Файл `api.yaml` с описанием Deployment лежит в домашнем каталоге.',
    'The team is moving to new names, and the Deployment `api` must be called `api-v2`. An object’s name cannot be changed; it can only be created anew. But at this hour `api` serves customers, and restarting the pods means dropping their connections. Move the application under the new name so that not a single pod is recreated. The file `api.yaml` describing the Deployment is in the home directory.',
    'hook',
  ),
  step('lab', cluster({ files: { 'api.yaml': API }, manifests: [API] }), [
    {
      id: 'renamed',
      prompt: bi('Deployment `api` больше нет, а Deployment `api-v2` управляет теми же двумя подами: их имена и номера `uid` не изменились.', 'The Deployment `api` is gone, and the Deployment `api-v2` manages the same two pods: their names and `uid`s have not changed.'),
      check: {
        when: (f, start) =>
          !!k8s(f)?.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'api-v2') &&
          !k8s(f)?.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'api') &&
          podUids(f, 'api').split(',').filter(Boolean).length === 2 &&
          (!start || podUids(f, 'api') === podUids(start, 'api')) &&
          !!k8s(f)?.objects.some((o) => o.kind === 'ReplicaSet' && o.metadata?.labels?.app === 'api' && (o.metadata?.ownerReferences ?? []).some((r: { kind: string; name: string }) => r.kind === 'Deployment' && r.name === 'api-v2')),
        fail: [{ if: (f) => !k8s(f)?.objects.some((o) => o.kind === 'Deployment' && o.metadata?.name === 'api') && podUids(f, 'api').split(',').filter(Boolean).length < 2, say: bi('Сборщик мусора удалил поды вместе со старым Deployment. Верните машину к началу кнопкой «Сбросить машину» и удалите старый Deployment так, чтобы его дети остались.', 'The garbage collector deleted the pods together with the old Deployment. Return the machine to its start with “Reset machine” and delete the old Deployment so that its children stay.') }],
      },
      hints: {
        H1: bi('Новый Deployment с тем же селектором и шаблоном заберёт себе набор реплик без владельца.', 'A new Deployment with the same selector and template adopts a ReplicaSet without an owner.'),
        H2: bi('Флаг `--cascade` команды `kubectl delete` решает, что сборщик мусора сделает с детьми.', 'The `--cascade` flag of `kubectl delete` decides what the garbage collector does with the children.'),
      },
      concepts: ['deep.owner-reference', 'deep.gc'],
      real: IMG,
    },
  ]),
  text(
    'after',
    'Решение состоит из трёх шагов: удалить `api` с флагом `--cascade=orphan`, поменять в `api.yaml` имя на `api-v2` и применить файл. Набор реплик и поды пережили удаление владельца, потому что сборщик мусора только срезал с них бирку. Контроллер нового Deployment нашёл набор реплик по селектору, увидел, что шаблон совпадает, и забрал его себе, поэтому поды никто не пересоздал.',
    'The solution takes three steps: delete `api` with `--cascade=orphan`, change the name in `api.yaml` to `api-v2` and apply the file. The ReplicaSet and the pods survived the owner’s deletion, because the garbage collector only cut the tag off them. The new Deployment’s controller found the ReplicaSet by its selector, saw that the template matched and adopted it, so nobody recreated the pods.',
    'review',
  ),
]);

// ── Lab 2: a lost update ──

const LIMITS = `apiVersion: v1
kind: ConfigMap
metadata:
  name: limits
data:
  cpu: "1"
  memory: 512Mi
`;
const STALE = realOnly(
  'Симулятор не отвергает запись с устаревшим номером версии, поэтому эту лабораторную проверяет только настоящий кластер во вкладке.',
  'The simulator does not reject a write with a stale version number, so this lab is checked only on the real cluster in the tab.',
);

export const labStaleWrite = lab('deep.m03.lab-stale-write', ['Лабораторная: правка, которая не затёрла чужую', 'Lab: an edit that did not overwrite another'], 25, ['deep.resource-version', 'deep.apiserver'], [
  text(
    'situation',
    'Вы и коллега правите один ConfigMap `limits`. Вы сохранили его в файл, чтобы поднять `memory` до `1Gi`, а пока вы правили файл, коллега поднял `cpu` до `2`. Проиграйте эту историю на настоящем кластере во вкладке и убедитесь, что сервер не даст вашей устаревшей копии затереть правку коллеги, а потом внесите свою правку так, чтобы в кластере оказались обе.',
    'You and a colleague edit one ConfigMap, `limits`. You saved it to a file to raise `memory` to `1Gi`, and while you were editing the file, your colleague raised `cpu` to `2`. Play this story out on the real cluster in the tab and make sure the server does not let your stale copy overwrite your colleague’s edit, then make your edit so that both end up in the cluster.',
    'hook',
  ),
  step('lab', cluster({ manifests: [LIMITS] }), [
    {
      id: 'copy',
      prompt: bi('В домашнем каталоге лежит файл `mine.yaml` с копией `limits`, в которой `memory` равно `1Gi`.', 'The home directory holds the file `mine.yaml` with a copy of `limits` in which `memory` is `1Gi`.'),
      check: { when: "files['/home/learner/mine.yaml'].text~'memory: 1Gi' && files['/home/learner/mine.yaml'].text~'resourceVersion'" },
      chips: 'kubectl get configmap limits -o yaml > mine.yaml',
      concepts: ['deep.resource-version'],
      real: STALE,
    },
    {
      id: 'colleague',
      prompt: bi('Коллега успел раньше вас: в кластере у `limits` значение `cpu` равно `2`.', 'Your colleague got there first: in the cluster `limits` has `cpu` equal to `2`.'),
      check: { when: "k8s.objects[kind=ConfigMap][metadata.name=limits].data.cpu='2'" },
      chips: `kubectl patch configmap limits -p '{"data":{"cpu":"2"}}'`,
      concepts: ['deep.resource-version'],
      real: STALE,
    },
    {
      id: 'refused',
      prompt: bi('Ваша устаревшая копия получила отказ: сервер ответил конфликтом на замену объекта из `mine.yaml`.', 'Your stale copy was refused: the server answered the replacement of the object from `mine.yaml` with a conflict.'),
      check: { stdout: /Conflict|the object has been modified/ },
      chips: 'kubectl replace -f mine.yaml',
      concepts: ['deep.resource-version'],
      real: STALE,
    },
    {
      id: 'both',
      prompt: bi('В кластере обе правки: `cpu` равно `2`, а `memory` равно `1Gi`.', 'Both edits are in the cluster: `cpu` is `2` and `memory` is `1Gi`.'),
      check: { when: "k8s.objects[kind=ConfigMap][metadata.name=limits].data.cpu='2' && k8s.objects[kind=ConfigMap][metadata.name=limits].data.memory='1Gi'" },
      hints: { H1: bi('Перечитайте объект и внесите свою правку в свежую копию, или поменяйте одно поле командой `kubectl patch`, которой номер версии не нужен.', 'Read the object again and make your edit in the fresh copy, or change one field with `kubectl patch`, which needs no version number.') },
      concepts: ['deep.resource-version'],
      real: STALE,
    },
  ]),
  text(
    'after',
    'Файл `mine.yaml` хранит `resourceVersion` того момента, когда вы его сохранили. После правки коллеги номер в кластере вырос, и замена с вашим старым номером получила 409 Conflict: без этой проверки правка коллеги пропала бы молча. Правильный выход — перечитать объект и повторить правку на свежей копии; так же поступают контроллеры, когда получают конфликт. Команда `kubectl patch` меняет только названные поля и номер версии не передаёт, поэтому чужие поля она не трогает.',
    'The file `mine.yaml` holds the `resourceVersion` of the moment you saved it. After your colleague’s edit the number in the cluster grew, and the replacement with your old number got 409 Conflict: without this check your colleague’s edit would have been lost silently. The right way out is to read the object again and repeat the edit on the fresh copy; controllers do the same when they get a conflict. `kubectl patch` changes only the named fields and sends no version number, so it does not touch other fields.',
    'review',
  ),
]);

// ── Lab 3: the control plane accepts but nobody works ──

const SOLO = `apiVersion: v1
kind: Pod
metadata:
  name: solo
spec:
  containers:
    - name: web
      image: trainer/web:1.0
`;
const BROKEN = simOnly(
  'Управляющий слой во вкладке нельзя остановить по частям, поэтому эту лабораторную проверяет симулятор, где программы управляющего слоя останавливает команда `cluster stop`.',
  'The control plane in the tab cannot be stopped piece by piece, so the simulator checks this lab; there the `cluster stop` command stops control-plane programs.',
  SHARED_CP,
);

export const labBrokenCp = lab('deep.m03.lab-broken-cp', ['Лабораторная: кластер принимает, но не исполняет', 'Lab: the cluster accepts but does not carry out'], 25, ['deep.kcm', 'deep.scheduler', 'deep.replicaset', 'deep.deployment'], [
  text(
    'situation',
    'Утром команда магазина пожаловалась: Deployment `shop` применён, kubectl ответил `created`, а подов нет. Под `solo`, созданный вручную, висит в Pending. Выясните, какие программы управляющего слоя не работают, и верните кластер в строй. Состояние программ показывает команда `cluster status`, а запускает их `cluster start <имя>`.',
    'In the morning the shop team complained: the Deployment `shop` is applied, kubectl answered `created`, and there are no pods. The pod `solo`, created by hand, hangs in Pending. Find out which control-plane programs are not running and bring the cluster back into service. `cluster status` shows the programs’ state, and `cluster start <name>` starts them.',
    'hook',
  ),
  step('lab', cluster({ manifests: [deployment('shop', 2), SOLO], components: { 'controller-manager': false, scheduler: false } }), [
    {
      id: 'pods',
      prompt: bi('У Deployment `shop` появились набор реплик и два пода.', 'The Deployment `shop` has got a ReplicaSet and two pods.'),
      check: { when: 'k8s.objects[kind=ReplicaSet][metadata.labels.app=shop]#=1 && k8s.pods[labels.app=shop]#=2' },
      concepts: ['deep.kcm'],
      real: BROKEN,
    },
    {
      id: 'running',
      prompt: bi('Поды `shop` и под `solo` получили узлы и готовы.', 'The `shop` pods and the pod `solo` have got nodes and are ready.'),
      check: { when: "k8s.pods[labels.app=shop][ready=true]#=2 && k8s.pods[name=solo][ready=true]#=1 && k8s.pods[node='']#=0" },
      concepts: ['deep.scheduler'],
      real: BROKEN,
    },
  ]),
  text(
    'after',
    'Остановлены были две программы. Без kube-controller-manager Deployment лежит в etcd, но контроллер Deployment не заводит набор реплик, и подов нет. Без kube-scheduler поды существуют как объекты, но поле `nodeName` пустое, и ни один kubelet их не запускает. Запустив kube-controller-manager, вы получили поды в Pending, а запустив kube-scheduler, получили узлы и работающие контейнеры. Пустой `nodeName` без событий планировщика — главный признак того, что планировщик не работает.',
    'Two programs were stopped. Without kube-controller-manager the Deployment lies in etcd, but the Deployment controller makes no ReplicaSet, and there are no pods. Without kube-scheduler the pods exist as objects, but `nodeName` is empty, and no kubelet starts them. Starting kube-controller-manager gave you pods in Pending, and starting kube-scheduler gave them nodes and running containers. An empty `nodeName` without scheduler events is the main sign that the scheduler is not running.',
    'review',
  ),
]);

// ── Lab 4: hand a field over to the automation ──

const SHOP = deployment('shop', 2);
const SSA = realOnly(
  'Симулятор не ведёт записи о владельцах полей и не выполняет server-side apply, поэтому эту лабораторную проверяет только настоящий кластер во вкладке.',
  'The simulator keeps no records of field owners and does not run server-side apply, so this lab is checked only on the real cluster in the tab.',
);

export const labFieldOwner = lab('deep.m03.lab-field-owner', ['Лабораторная: отдать поле автоматике', 'Lab: hand a field over to the automation'], 25, ['deep.ssa', 'deep.managed-fields'], [
  text(
    'situation',
    'Вы применяете `shop.yaml` способом server-side apply при каждой выкладке, а число реплик теперь должна менять автоматика под именем `autoscaler`. После первого же её изменения ваша выкладка начала падать с конфликтом. Настройте всё так, чтобы автоматика управляла числом реплик, а ваши выкладки проходили без конфликтов и без флага `--force-conflicts`. Работает только на настоящем кластере во вкладке.',
    'You apply `shop.yaml` with server-side apply on every rollout, and now an automation named `autoscaler` is to change the number of replicas. After its very first change your rollout started failing with a conflict. Set things up so that the automation manages the replicas while your rollouts go through without conflicts and without `--force-conflicts`. Works only on the real cluster in the tab.',
    'hook',
  ),
  step('lab', cluster({ files: { 'shop.yaml': SHOP } }), [
    {
      id: 'own',
      prompt: bi('Deployment `shop` создан из `shop.yaml` способом server-side apply.', 'The Deployment `shop` is created from `shop.yaml` with server-side apply.'),
      check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop]#=1', stdout: /serverside-applied/ },
      chips: 'kubectl apply --server-side -f shop.yaml',
      concepts: ['deep.ssa'],
      real: { ...SSA, ...IMG },
    },
    {
      id: 'auto',
      prompt: bi('Автоматика `autoscaler` поставила четыре реплики, записав поле от своего имени.', 'The automation `autoscaler` has set four replicas, writing the field under its own name.'),
      check: { when: 'k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=4' },
      chips: `kubectl patch deployment shop -p '{"spec":{"replicas":4}}' --field-manager=autoscaler`,
      concepts: ['deep.managed-fields'],
      real: { ...SSA, ...IMG },
    },
    {
      id: 'handover',
      prompt: bi('Ваша выкладка `shop.yaml` способом server-side apply проходит без флага `--force-conflicts`, а реплик остаётся четыре.', 'Your server-side apply rollout of `shop.yaml` goes through without `--force-conflicts`, and there are still four replicas.'),
      check: {
        when: "k8s.objects[kind=Deployment][metadata.name=shop].spec.replicas=4 && !(files['/home/learner/shop.yaml'].text~'replicas')",
        stdout: /serverside-applied/,
        fail: [{ if: "files['/home/learner/shop.yaml'].text~'replicas'", say: bi('В `shop.yaml` всё ещё есть поле `replicas`, и при каждой выкладке вы спорите за него с автоматикой.', 'There is still a `replicas` field in `shop.yaml`, and on every rollout you dispute it with the automation.') }],
      },
      hints: { H1: bi('Поле, которого нет в вашем манифесте, перестаёт быть вашим при следующем применении.', 'A field that is not in your manifest stops being yours on the next apply.') },
      concepts: ['deep.ssa', 'deep.managed-fields'],
      real: { ...SSA, ...IMG },
    },
  ]),
  text(
    'after',
    'Решение — убрать `replicas` из `shop.yaml`. При server-side apply сервер считает вашими те поля, которые есть в манифесте; поле, которое из манифеста исчезло, перестаёт быть вашим, и его единственным владельцем остаётся `autoscaler`. Флаг `--force-conflicts` здесь не помог бы: он вернул бы реплики к двум при каждой выкладке, и автоматика с вами спорила бы бесконечно.',
    'The solution is to remove `replicas` from `shop.yaml`. With server-side apply the server counts the fields in your manifest as yours; a field that has disappeared from the manifest stops being yours, and `autoscaler` stays its only owner. `--force-conflicts` would not help here: it would set the replicas back to two on every rollout, and the automation would dispute with you forever.',
    'review',
  ),
]);

export const M03_LABS: Lesson[] = [labOrphans, labStaleWrite, labBrokenCp, labFieldOwner];
