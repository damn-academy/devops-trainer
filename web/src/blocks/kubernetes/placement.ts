// "Show what you know" for both Kubernetes blocks (01 §4, 05 §2). Beginners
// get the readiness check of 05 §2.1 (Docker and networks, not Kubernetes);
// Intermediate and Experienced get tasks on a training cluster checked by
// its facts, plus key questions. Retakes after 72 hours take variant 2.

import { bi } from '../../core/i18n';
import type { Facts, PlacementTask, QuizItem } from '../../core/types';
import type { K8sFacts } from '../../engine/kube-lite/facts';
import type { Obj } from '../../engine/kube-lite/util';
import { EXAM_SETUPS } from './exam';
import { DEPLOY_LAB, NETPOL_LAB, SCALING_LAB, SERVICE_BROKEN, STORAGE_LAB, TROUBLE_LAB, WEB_HPA, ns } from './setups';

const k8s = (f: Facts) => f.k8s as K8sFacts;
const reach = (f: Facts, from: string, to: string) => k8s(f).reach?.find((r) => r.from === from && r.to === to)?.status ?? 0;
const dep = (f: Facts, name: string, ns = 'default') => k8s(f).deployments.find((d) => d.ns === ns && d.name === name);
const kobj = (f: Facts, kind: string, name: string, ns = 'default') => k8s(f).objects.find((o) => o.kind === kind && o.metadata?.name === name && (o.metadata?.namespace ?? 'default') === ns);
const podUids = (f: Facts, ns: string, app: string) => k8s(f).pods.filter((p) => p.ns === ns && p.labels.app === app).map((p) => p.uid).sort().join();

/** The bank, looked up by id; placement items get ids of their own so answers are not mixed with lesson answers. */
export function placementFor(quiz: QuizItem[]) {
  const pick = (id: string, as: string): QuizItem => ({ ...quiz.find((q) => q.id === id)!, id: as });

  const stage1: PlacementTask[] = [
    {
      id: 'k8s.place.b1',
      level: 'beginner',
      key: true,
      concepts: ['k8s.desired-state'],
      kind: 'quiz',
      item: {
        id: 'k8s.place.q.image',
        kind: 'mcq',
        prompt: bi('Чем образ отличается от контейнера?', 'How is an image different from a container?'),
        options: [
          { id: 'right', text: bi('Образ состоит из неизменяемых слоёв и настроек, а контейнер работает как процесс, запущенный из образа', 'An image is an immutable set of layers and settings; a container is a process started from it'), correct: true },
          { id: 'proc', text: bi('Образ работает как запущенный процесс, а контейнер лежит файлом на диске', 'An image is a running process, a container is a file on disk'), why: bi('Всё наоборот, потому что образ лежит в хранилище и ничего не делает, пока из него не запустили контейнер.', 'The other way round: an image sits in storage and does nothing until a container is started from it.') },
          { id: 'same', text: bi('Это одно и то же', 'They are the same thing'), why: bi('Из одного образа можно запустить сколько угодно контейнеров, значит, это разные вещи.', 'You can start any number of containers from one image — so they are different things.') },
        ],
        explain: bi('Без этого различия Kubernetes не объяснить, потому что под ссылается на образ, а kubelet запускает из этого образа контейнеры.', 'Kubernetes cannot be explained without this distinction: a pod refers to an image, and the kubelet starts containers from it.'),
      },
    },
    {
      id: 'k8s.place.b2',
      level: 'beginner',
      key: false,
      concepts: ['k8s.network-model'],
      kind: 'quiz',
      item: {
        id: 'k8s.place.q.ports',
        kind: 'mcq',
        prompt: bi('На сервере `ss -ltn` показывает `0.0.0.0:80` и `0.0.0.0:8080`. Что это значит?', 'On a server `ss -ltn` shows `0.0.0.0:80` and `0.0.0.0:8080`. What does it mean?'),
        options: [
          { id: 'right', text: bi('Это два слушающих сокета на всех адресах машины, и к ним обращаются по разным портам', 'Two listening sockets on every address of the machine, reached by different ports'), correct: true },
          { id: 'ips', text: bi('У машины два IP-адреса', 'The machine has two IP addresses'), why: bi('0.0.0.0 означает «все адреса машины», а различаются здесь порты, а не адреса.', '0.0.0.0 means "every address of the machine"; what differs here is the ports, not the addresses.') },
          { id: 'one', text: bi('Это один и тот же сокет', 'The same socket'), why: bi('Сокет определяется адресом и портом, и раз порты разные, разные и сокеты.', 'A socket is defined by an address and a port; different ports — different sockets.') },
        ],
      },
    },
    { id: 'k8s.place.i1', level: 'intermediate', key: true, concepts: ['k8s.pod', 'k8s.replicaset'], kind: 'quiz', item: pick('k8s.q.pod.delete', 'k8s.place.q.delete') },
    { id: 'k8s.place.i2', level: 'intermediate', key: false, concepts: ['k8s.deployment'], kind: 'quiz', item: pick('k8s.q.dep.order', 'k8s.place.q.order') },
    {
      id: 'k8s.place.i3',
      level: 'intermediate',
      key: true,
      concepts: ['k8s.deployment', 'k8s.service', 'k8s.namespace'],
      kind: 'task',
      setup: { hostname: 'laptop', ext: { k8s: { manifests: [ns('shop'), 'apiVersion: v1\nkind: Pod\nmetadata:\n  name: client\n  namespace: shop\nspec:\n  containers:\n  - name: client\n    image: trainer/client:1.0\n'] } } },
      task: {
        id: 'shop',
        prompt: bi('Создайте в namespace `shop` Deployment `web` из образа `trainer/web:1.0` на три реплики и Service `web` на порту 80. Под `client` должен получать ответ по адресу `http://web.shop`.', 'In namespace `shop`: Deployment `web` from `trainer/web:1.0` with 3 replicas and Service `web` on port 80. Pod `client` must get an answer from `http://web.shop`.'),
        check: {
          when: "k8s.deployments[ns=shop][name=web].ready=3 && k8s.reach[from='shop/client'][to='web.shop'].status=200",
          fail: [
            { if: (f) => !dep(f, 'web', 'shop') && k8s(f).deployments.some((d) => d.name === 'web'), say: bi('Deployment `web` создан не в namespace `shop`, а под `client` ищет его сервис по имени `web.shop`.', 'The Deployment `web` was created outside the `shop` namespace, and the `client` pod looks for its service by the name `web.shop`.') },
            { if: (f) => (dep(f, 'web', 'shop')?.ready ?? 0) !== 3, say: bi('У Deployment `web` в namespace `shop` не три готовые реплики. Посмотрите `kubectl -n shop get deploy web` и, если поды не запускаются, их события.', 'The Deployment `web` in `shop` does not have three ready replicas. Look at `kubectl -n shop get deploy web` and, if the pods do not start, at their events.') },
            { if: () => true, say: bi('Поды работают, но `client` не получает ответа по адресу `http://web.shop`: Service `web` в namespace `shop` отсутствует или его порты не ведут к подам. Посмотрите `kubectl -n shop get svc,endpointslices`.', 'The pods run, but `client` gets no answer from `http://web.shop`: the Service `web` in `shop` is missing or its ports do not lead to the pods. Look at `kubectl -n shop get svc,endpointslices`.') },
          ],
        },
      },
    },
    {
      id: 'k8s.place.i4',
      level: 'intermediate',
      key: false,
      variant: 1,
      concepts: ['k8s.rolling-update'],
      kind: 'task',
      setup: DEPLOY_LAB,
      task: {
        id: 'rollout',
        prompt: bi('Примените файл `~/web.yaml` и переведите Deployment `web` на образ `trainer/web:1.1`: все четыре пода должны работать на новой версии.', 'Apply `~/web.yaml` and move Deployment `web` to `trainer/web:1.1`: all 4 pods must run the new version.'),
        check: {
          when: "k8s.deployments[ns=default][name=web].image='trainer/web:1.1' && k8s.deployments[ns=default][name=web].updated=4 && k8s.deployments[ns=default][name=web].ready=4",
          fail: [
            { if: (f) => !dep(f, 'web'), say: bi('Deployment `web` в кластере нет: файл `~/web.yaml` так и не применили.', 'There is no Deployment `web` in the cluster: `~/web.yaml` was never applied.') },
            { if: (f) => dep(f, 'web')?.image !== 'trainer/web:1.1', say: bi('Deployment `web` по-прежнему запускает поды не из образа `trainer/web:1.1`. Посмотрите столбец IMAGES в выводе `kubectl get deploy web -o wide`.', 'The Deployment `web` still runs its pods from an image other than `trainer/web:1.1`. Look at the IMAGES column of `kubectl get deploy web -o wide`.') },
            { if: () => true, say: bi('Новый образ записан в Deployment, но обновлены и готовы ещё не все четыре пода. Посмотрите, чем закончилась выкладка, командой `kubectl rollout status deployment/web`.', 'The new image is in the Deployment, but not all four pods are updated and ready yet. Use `kubectl rollout status deployment/web` to see how the rollout ended.') },
          ],
        },
      },
    },
    {
      id: 'k8s.place.i4b',
      level: 'intermediate',
      key: false,
      variant: 2,
      concepts: ['k8s.revision'],
      kind: 'task',
      setup: EXAM_SETUPS.rollback,
      task: {
        id: 'undo',
        prompt: bi('Deployment `web` обновили до версии, контейнеры которой аварийно завершаются сразу после запуска. Верните последнюю работавшую версию так, чтобы были готовы четыре пода.', 'Deployment `web` was rolled out to a version that crashes. Bring back the last working version: 4 ready pods.'),
        check: {
          when: "k8s.deployments[ns=default][name=web].image='trainer/web:1.1' && k8s.deployments[ns=default][name=web].ready>=4",
          fail: [
            { if: (f) => dep(f, 'web')?.image === 'trainer/web:2.0', say: bi('Deployment `web` по-прежнему работает на сломанной версии. Список прежних версий показывает `kubectl rollout history deployment/web`.', 'The Deployment `web` still runs the broken version. `kubectl rollout history deployment/web` lists the earlier versions.') },
            { if: (f) => dep(f, 'web')?.image !== 'trainer/web:1.1', say: bi('Deployment `web` вернули не на последнюю работавшую версию, а на другую. Сравните ревизии в выводе `kubectl rollout history deployment/web`.', 'The Deployment `web` went back to some other version, not the last one that worked. Compare the revisions in `kubectl rollout history deployment/web`.') },
            { if: () => true, say: bi('Нужная версия возвращена, но готовых подов пока меньше четырёх. Посмотрите `kubectl get pods`.', 'The right version is back, but fewer than four pods are ready so far. Look at `kubectl get pods`.') },
          ],
        },
      },
    },
    { id: 'k8s.place.i5', level: 'intermediate', key: false, concepts: ['k8s.cluster-dns'], kind: 'quiz', item: pick('k8s.q.dns.name', 'k8s.place.q.dns') },
    { id: 'k8s.place.i6', level: 'intermediate', key: false, concepts: ['k8s.ingress'], kind: 'quiz', item: pick('k8s.q.in.504', 'k8s.place.q.504') },
    { id: 'k8s.place.e1', level: 'experienced', key: true, concepts: ['k8s.clusterip', 'k8s.kube-proxy'], kind: 'quiz', item: pick('k8s.q.svc.ip', 'k8s.place.q.ip') },
    {
      id: 'k8s.place.e2',
      level: 'experienced',
      key: true,
      variant: 1,
      concepts: ['k8s.service', 'k8s.endpointslice', 'k8s.label'],
      kind: 'task',
      setup: SERVICE_BROKEN,
      task: {
        id: 'fix',
        prompt: bi('Service `api` в namespace `prod` не отвечает. Почините его, не пересоздавая поды.', 'Service `api` in namespace `prod` does not answer. Fix it without recreating the pods.'),
        check: {
          when: (f, start) => {
            const s = k8s(f).services.find((x) => x.ns === 'prod' && x.name === 'api');
            const uids = (x?: Facts) => (x ? k8s(x).pods.filter((p) => p.ns === 'prod' && p.labels.app === 'api-v2').map((p) => p.uid).sort().join() : '');
            return !!s && s.endpoints >= 2 && (!start || uids(f) === uids(start));
          },
          fail: [
            { if: (f: Facts, start?: Facts) => !!start && podUids(f, 'prod', 'api-v2') !== podUids(start, 'prod', 'api-v2'), say: bi('Поды `api` пересоздали или поменяли им метки, а задание просит починить Service, не трогая поды.', 'The `api` pods were recreated or relabelled, and the task asks to fix the Service without touching the pods.') },
            { if: (f) => !k8s(f).services.some((x) => x.ns === 'prod' && x.name === 'api'), say: bi('Service `api` в namespace `prod` удалён и не создан заново.', 'The Service `api` in `prod` was deleted and not created again.') },
            { if: () => true, say: bi('В EndpointSlice сервиса `api` по-прежнему меньше двух подов, потому что его селектор не находит поды приложения. Сравните `kubectl -n prod get svc api -o wide` с выводом `kubectl -n prod get pods --show-labels`.', 'The EndpointSlice of the `api` Service still has fewer than two pods, because its selector does not find the application pods. Compare `kubectl -n prod get svc api -o wide` with `kubectl -n prod get pods --show-labels`.') },
          ],
        },
      },
    },
    {
      id: 'k8s.place.e2b',
      level: 'experienced',
      key: true,
      variant: 2,
      concepts: ['k8s.service', 'k8s.networkpolicy'],
      kind: 'task',
      setup: TROUBLE_LAB,
      task: {
        id: 'ladder',
        prompt: bi('Под `client` в namespace `shop` не может обратиться ни к `web` в namespace shop, ни к `pay` в namespace pay. Почините оба пути, не пересоздавая поды и не удаляя политику в namespace pay.', 'Pod `client` in namespace `shop` reaches neither `web` (shop) nor `pay` (namespace pay). Fix both paths without recreating pods and without deleting the policy in pay.'),
        check: {
          when: "k8s.reach[from='shop/client'][to='web.shop'].status=200 && k8s.reach[from='shop/client'][to='pay.pay'].status=200 && k8s.objects[kind=NetworkPolicy][metadata.name=only-shop-frontend]#=1",
          fail: [
            { if: "k8s.objects[kind=NetworkPolicy][metadata.name=only-shop-frontend]#=0", say: bi('Политику `only-shop-frontend` в namespace `pay` удалили, а по условию её нужно было сохранить.', 'The policy `only-shop-frontend` in `pay` was deleted, and the task says it must stay.') },
            { if: (f) => reach(f, 'shop/client', 'web.shop') !== 200, say: bi('Путь от `client` до `web` в namespace shop по-прежнему не работает. Посмотрите в `kubectl -n shop describe svc web`, на какой порт Service направляет запросы, и сравните его с портом, который слушают поды.', 'The path from `client` to `web` in shop still does not work. Look in `kubectl -n shop describe svc web` at the port the Service sends requests to and compare it with the port the pods listen on.') },
            { if: () => true, say: bi('Путь от `client` до `pay` по-прежнему закрыт политикой `only-shop-frontend`: под `client` её правилу не соответствует. Сравните метки пода с тем, что разрешает политика.', 'The path from `client` to `pay` is still closed by `only-shop-frontend`: the `client` pod does not match its rule. Compare the pod’s labels with what the policy allows.') },
          ],
        },
      },
    },
    { id: 'k8s.place.e3', level: 'experienced', key: false, concepts: ['k8s.resources'], kind: 'quiz', item: pick('k8s.q.h.reason', 'k8s.place.q.oom') },
    {
      id: 'k8s.place.e4',
      level: 'experienced',
      key: true,
      concepts: ['k8s.node', 'k8s.scheduler'],
      kind: 'task',
      setup: EXAM_SETUPS.drain,
      task: {
        id: 'maint',
        prompt: bi('Выведите `worker-2` на обслуживание так, чтобы новых подов на нём не было, рабочих подов из namespace `default` тоже, а у `web` всё это время должно быть три готовых пода.', 'Take `worker-2` out for maintenance: no new pods may land on it, no workload pods of `default` may stay, and `web` keeps three ready pods all along.'),
        check: {
          when: (f) => {
            const k = k8s(f);
            return !!k.nodes.find((n) => n.name === 'worker-2')?.unschedulable && !k.pods.some((p) => p.ns === 'default' && p.node === 'worker-2' && p.owner) && (k.deployments.find((d) => d.name === 'web')?.ready ?? 0) >= 3;
          },
          fail: [
            { if: (f) => !k8s(f).nodes.find((n) => n.name === 'worker-2')?.unschedulable, say: bi('Узел `worker-2` по-прежнему принимает новые поды, потому что его не пометили недоступным для планирования. Посмотрите столбец STATUS в выводе `kubectl get nodes`.', '`worker-2` still accepts new pods, because it was not marked unschedulable. Look at the STATUS column of `kubectl get nodes`.') },
            { if: (f) => k8s(f).pods.some((p) => p.ns === 'default' && p.node === 'worker-2' && p.owner), say: bi('Узел `worker-2` закрыт для новых подов, но рабочие поды из namespace `default` на нём остались. Посмотрите `kubectl get pods -o wide`.', '`worker-2` is closed to new pods, but workload pods of `default` are still on it. Look at `kubectl get pods -o wide`.') },
            { if: () => true, say: bi('Узел освобождён, но сейчас у Deployment `web` меньше трёх готовых подов. Посмотрите `kubectl get deploy web` и события подов, которые не готовы.', 'The node is cleared, but right now the Deployment `web` has fewer than three ready pods. Look at `kubectl get deploy web` and at the events of the pods that are not ready.') },
          ],
        },
      },
    },
    {
      id: 'k8s.place.e5',
      level: 'experienced',
      key: false,
      concepts: ['k8s.networkpolicy', 'k8s.default-deny'],
      kind: 'task',
      setup: NETPOL_LAB,
      task: {
        id: 'np',
        prompt: bi('Закройте namespace `pay` для всех, кроме подов с меткой role=frontend из namespace `shop`. Клиент из namespace `dev` с той же меткой должен остаться снаружи.', 'Close `pay` to everyone except role=frontend pods of namespace `shop`. The client from `dev` with the same label must stay outside.'),
        check: {
          when: (f) =>
            reach(f, 'shop/client', 'pay.pay') === 200 &&
            reach(f, 'dev/client', 'pay.pay') !== 200 &&
            k8s(f).objects.some((o) => o.kind === 'NetworkPolicy' && o.metadata?.namespace === 'pay' && (o.spec?.ingress ?? []).some((r: Obj) => (r.from ?? []).some((p: Obj) => p.namespaceSelector && p.podSelector))),
          fail: [
            { if: (f) => reach(f, 'shop/client', 'pay.pay') !== 200, say: bi('Клиент из namespace `shop` тоже не проходит в `pay`: разрешающее правило не подходит ни под его namespace, ни под его метки. Посмотрите `kubectl -n pay describe networkpolicy`.', 'The client from `shop` cannot get into `pay` either: the allowing rule matches neither its namespace nor its labels. Look at `kubectl -n pay describe networkpolicy`.') },
            { if: (f) => reach(f, 'dev/client', 'pay.pay') === 200, say: bi('Клиент из namespace `dev` с той же меткой по-прежнему проходит в `pay`. Посмотрите, закрыт ли namespace для всех остальных и как в правиле from сочетаются условие на namespace и условие на метку пода.', 'The client from `dev` with the same label still gets into `pay`. Look at whether the namespace is closed to everyone else and how the rule’s from combines the namespace condition with the pod label condition.') },
            { if: () => true, say: bi('Пути работают так, как нужно, но правило пропускает любой под из namespace `shop`, а не только поды с меткой role=frontend.', 'The paths work as they should, but the rule lets in any pod from `shop`, not only pods labelled role=frontend.') },
          ],
        },
      },
    },
    { id: 'k8s.place.e6', level: 'experienced', key: false, concepts: ['k8s.networkpolicy'], kind: 'quiz', item: pick('k8s.q.np.or', 'k8s.place.q.or') },
    { id: 'k8s.place.e7', level: 'experienced', key: false, concepts: ['k8s.networkpolicy', 'k8s.cni'], kind: 'quiz', item: pick('k8s.q.tr.cni', 'k8s.place.q.cni') },
    { id: 'k8s.place.i7', level: 'intermediate', key: false, concepts: ['k8s.pvc', 'k8s.pv'], kind: 'quiz', item: pick('k8s.q.st.node', 'k8s.place.q.pvcnode') },
    {
      id: 'k8s.place.e8',
      level: 'experienced',
      key: false,
      concepts: ['k8s.pvc', 'k8s.storageclass', 'k8s.csi'],
      kind: 'task',
      setup: STORAGE_LAB,
      task: {
        id: 'pvc',
        prompt: bi('Под приложения `reports` в namespace `default` не запускается. Найдите причину и почините его, не удаляя Deployment `reports`.', 'The `reports` pod in namespace `default` does not start. Find the cause and fix it without deleting Deployment `reports`.'),
        check: {
          when: (f, start) => {
            const uid = (x?: Facts) => (x ? k8s(x).objects.find((o) => o.kind === 'Deployment' && o.metadata?.name === 'reports')?.metadata?.uid : undefined);
            const pvc = k8s(f).objects.find((o) => o.kind === 'PersistentVolumeClaim' && o.metadata?.name === 'reports');
            return pvc?.status?.phase === 'Bound' && k8s(f).pods.some((p) => p.labels.app === 'reports' && p.ready) && !!uid(f) && (!start || uid(f) === uid(start));
          },
          fail: [
            { if: (f: Facts, start?: Facts) => !kobj(f, 'Deployment', 'reports') || (!!start && kobj(f, 'Deployment', 'reports')?.metadata?.uid !== kobj(start, 'Deployment', 'reports')?.metadata?.uid), say: bi('Deployment `reports` удалили или пересоздали, а задание просит починить под, не удаляя Deployment.', 'The Deployment `reports` was deleted or recreated, and the task asks to fix the pod without deleting it.') },
            { if: (f) => kobj(f, 'PersistentVolumeClaim', 'reports')?.status?.phase !== 'Bound', say: bi('Заявка PVC `reports` не привязана к тому: её нет или она по-прежнему ждёт в состоянии Pending. Посмотрите `kubectl describe pvc reports` и список классов хранилища `kubectl get storageclass`.', 'The PVC `reports` is not bound to a volume: it is missing or still Pending. Look at `kubectl describe pvc reports` and the list of storage classes, `kubectl get storageclass`.') },
            { if: () => true, say: bi('Заявка PVC привязана к тому, но под `reports` пока не готов. Посмотрите `kubectl get pods` и события пода.', 'The PVC is bound, but the `reports` pod is not ready yet. Look at `kubectl get pods` and at the pod’s events.') },
          ],
        },
      },
    },
    {
      id: 'k8s.place.e9',
      level: 'experienced',
      key: false,
      concepts: ['k8s.hpa', 'k8s.metrics-server', 'k8s.resources'],
      kind: 'task',
      setup: { ...SCALING_LAB, ext: { k8s: { ...(SCALING_LAB.ext as { k8s: Record<string, unknown> }).k8s, manifests: [...((SCALING_LAB.ext as { k8s: { manifests: string[] } }).k8s.manifests), WEB_HPA] } } },
      task: {
        id: 'hpa',
        prompt: bi('У HPA `web` в столбце TARGETS стоит «<unknown>». Добейтесь, чтобы он показывал загрузку в процентах.', 'HPA `web` shows “<unknown>” in TARGETS. Make it show the load in percent.'),
        check: {
          when: (f) => (k8s(f).objects.find((o) => o.kind === 'HorizontalPodAutoscaler' && o.metadata?.name === 'web')?.status?.currentMetrics ?? []).length > 0,
          fail: [
            { if: (f) => !kobj(f, 'HorizontalPodAutoscaler', 'web'), say: bi('HPA `web` удалён, а задание просит добиться, чтобы загрузку в процентах показывал он.', 'The HPA `web` was deleted, and the task asks for it to show the load in percent.') },
            { if: (f) => !(kobj(f, 'Deployment', 'web')?.spec?.template?.spec?.containers ?? []).every((c: Obj) => c.resources?.requests?.cpu), say: bi('HPA по-прежнему не может посчитать загрузку в процентах, потому что ему не от чего их считать: у контейнеров Deployment `web` не хватает одной настройки ресурсов. Посмотрите события в `kubectl describe hpa web`.', 'The HPA still cannot compute the load in percent, because it has nothing to count the percentage from: the containers of the Deployment `web` lack one resource setting. Look at the events in `kubectl describe hpa web`.') },
            { if: () => true, say: bi('У контейнеров задан запрос процессора, но HPA ещё не получил метрики: они появляются, когда поды с новой настройкой поработают некоторое время.', 'The containers have a CPU request, but the HPA has not received metrics yet: they appear once the pods with the new setting have run for a while.') },
          ],
        },
      },
    },
    { id: 'k8s.place.e10', level: 'experienced', key: false, concepts: ['k8s.rbac'], kind: 'quiz', item: pick('k8s.q.acc.binding', 'k8s.place.q.rbac') },
    { id: 'k8s.place.e11', level: 'experienced', key: false, concepts: ['k8s.oidc'], kind: 'quiz', item: pick('k8s.q.acc.fired', 'k8s.place.q.oidc') },
  ];

  const stage2: PlacementTask[] = [
    { id: 'k8s2.place.i1', level: 'intermediate', key: true, concepts: ['k8s.cgroup-driver'], kind: 'quiz', item: pick('k8s.q.prep.cgroup', 'k8s2.place.q.cgroup') },
    { id: 'k8s2.place.i2', level: 'intermediate', key: false, concepts: ['k8s.kubeadm', 'k8s.static-pod'], kind: 'quiz', item: pick('k8s.q.real.static', 'k8s2.place.q.static') },
    { id: 'k8s2.place.i3', level: 'intermediate', key: false, concepts: ['k8s.cni'], kind: 'quiz', item: pick('k8s.q.cni.pending', 'k8s2.place.q.pending') },
    { id: 'k8s2.place.1', level: 'experienced', key: true, concepts: ['k8s.etcd-snapshot'], kind: 'quiz', item: pick('k8s.q.real.etcdutl', 'k8s2.place.q.etcdutl') },
    { id: 'k8s2.place.e2', level: 'experienced', key: true, concepts: ['k8s.tls-bootstrap'], kind: 'quiz', item: pick('k8s.q.adm.hash', 'k8s2.place.q.hash') },
    { id: 'k8s2.place.e3', level: 'experienced', key: true, concepts: ['k8s.version-skew'], kind: 'quiz', item: pick('k8s.q.up.skew', 'k8s2.place.q.skew') },
    { id: 'k8s2.place.e4', level: 'experienced', key: false, concepts: ['k8s.kubeadm', 'k8s.pki'], kind: 'quiz', item: pick('k8s.q.adm.phases', 'k8s2.place.q.phases') },
    { id: 'k8s2.place.e5', level: 'experienced', key: false, concepts: ['k8s.etcd-snapshot'], kind: 'quiz', item: pick('k8s.q.etcd.order', 'k8s2.place.q.restore') },
  ];
  return { stage1, stage2 };
}
