// Module 9, lesson 4 «Обновление кластера». Core idea: a cluster is upgraded
// one minor version at a time, control plane first and the nodes after it,
// because the version skew policy allows a kubelet to be older than the API
// server but never newer. kubeadm upgrades the control plane with `kubeadm
// upgrade plan` and `kubeadm upgrade apply`; each node is then drained, its
// kubelet upgraded and the node uncordoned, so that the applications keep
// running. Practice on cp-1 of a kubeadm cluster (simulator); the work done
// on other nodes over ssh is the trainer command `cluster upgrade-node`.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { figure, howto, k8s, look, node, nodeFacts, nodeOf, objects, ON_NODE, quiz, step, summary, text } from './shared';

export const UPGRADE_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m09-skew-kubelet',
    bi('API-сервер кластера уже обновлён до v1.37, а на одном из узлов работает kubelet v1.34. Что говорит об этом политика перекоса версий?', 'The cluster’s API server is already at v1.37, and one node runs kubelet v1.34. What does the version skew policy say about it?'),
    options(
      [bi('Такое сочетание поддерживается, потому что kubelet может отставать на три версии.', 'Supported: a kubelet may lag by three versions.'), bi('Отставать kubelet может, опережать нельзя. Но следующее обновление control plane, до v1.38, kubeadm уже не выполнит, пока этот узел не обновят.', 'A kubelet may lag behind but never run ahead. But kubeadm will not perform the next control-plane upgrade, to v1.38, until this node is upgraded.')],
      [bi('Такое сочетание не поддерживается, потому что версии kubelet и API-сервера всегда должны совпадать.', 'Not supported: the kubelet and API server versions must always match.'), bi('Если бы версии должны были совпадать, кластер нельзя было бы обновить без остановки, ведь узлы обновляются по одному.', 'If the versions had to match, a cluster could not be upgraded without stopping: nodes are upgraded one at a time.')],
      [bi('Такое сочетание не поддерживается, потому что kubelet может отставать от API-сервера только на одну версию.', 'Not supported: a kubelet may lag behind the API server by one version only.'), bi('На одну версию могут отставать controller-manager и scheduler, а для kubelet правило мягче: три версии.', 'One version of lag applies to controller-manager and scheduler; for the kubelet the rule is softer: three versions.')],
    ),
    ['deep.version-skew'],
  ),
  mcq(
    'deep.q.m09-nodes-first',
    bi('Почему кластер обновляют, начиная с control plane, а не с узлов?', 'Why is a cluster upgraded starting with the control plane rather than the nodes?'),
    options(
      [bi('kubelet не может быть новее API-сервера: новый kubelet может пользоваться полями и API, которых старый сервер ещё не знает.', 'A kubelet must not be newer than the API server: a new kubelet may use fields and APIs that the old server does not know yet.'), bi('Политика перекоса версий разрешает узлам отставать, поэтому сначала обновляют сервер, а узлы догоняют его по одному.', 'The version skew policy lets the nodes lag behind, so the server goes up first and the nodes catch up one at a time.')],
      [bi('Control plane обновляется быстрее, и так простой получается короче.', 'The control plane upgrades faster, and so the downtime is shorter.'), bi('Порядок определяют правила совместимости версий, а не скорость.', 'The order is set by the version compatibility rules, not by speed.')],
      [bi('Узлы нельзя обновлять, пока на них работают поды.', 'Nodes cannot be upgraded while pods run on them.'), bi('Поды с узла выселяют командой `kubectl drain` перед его обновлением, и это не связано с порядком «сервер, потом узлы».', 'Pods are evicted from a node with `kubectl drain` before its upgrade, and this is unrelated to the “server, then nodes” order.')],
    ),
    ['deep.version-skew', 'deep.kubeadm-upgrade'],
  ),
  {
    id: 'deep.q.m09-upgrade-order',
    kind: 'order',
    prompt: bi('Кластер kubeadm обновляют с v1.36 до v1.37. Расставьте шаги по порядку.', 'A kubeadm cluster is upgraded from v1.36 to v1.37. Put the steps in order.'),
    steps: [
      { id: 'kubeadm', text: bi('установить на cp-1 пакет kubeadm v1.37', 'install the kubeadm v1.37 package on cp-1') },
      { id: 'plan', text: bi('`kubeadm upgrade plan`', '`kubeadm upgrade plan`') },
      { id: 'apply', text: bi('`kubeadm upgrade apply v1.37.3 -y`', '`kubeadm upgrade apply v1.37.3 -y`') },
      { id: 'drain', text: bi('`kubectl drain` очередного узла', '`kubectl drain` the next node') },
      { id: 'kubelet', text: bi('обновить на узле kubelet и перезапустить его', 'upgrade the kubelet on the node and restart it') },
      { id: 'uncordon', text: bi('`kubectl uncordon` этого узла', '`kubectl uncordon` that node') },
    ],
    explain: bi(
      'kubeadm обновляет кластер только до своей версии, поэтому сначала ставят новый kubeadm. План показывает, что изменится, `apply` обновляет control plane, и только после этого узлы по одному освобождают от подов, обновляют и возвращают в работу.',
      'kubeadm upgrades a cluster only up to its own version, so the new kubeadm goes first. The plan shows what will change, `apply` upgrades the control plane, and only then the nodes are emptied of pods one by one, upgraded and returned to work.',
    ),
    concepts: ['deep.kubeadm-upgrade'],
  } as QuizItem,
];

const SKIP_ERROR = `$ kubeadm version -o short
v1.37.3
$ kubeadm upgrade apply v1.38.0 -y
[upgrade/versions] Cluster version: v1.36.7
[upgrade/versions] kubeadm version: v1.37.3
error: error execution phase preflight: the version argument is invalid due to these fatal errors:

	- Specified version to upgrade to "v1.38.0" is too high; kubeadm can upgrade only 1 minor version at a time
	- Specified version to upgrade to "v1.38.0" is at least one minor release higher than the kubeadm minor release (38 > 37). Such an upgrade is not supported`;

const READY_FOR_NODES = { version: 'v1.37.3', kubelets: { 'cp-1': 'v1.36.7', 'worker-1': 'v1.36.7', 'worker-2': 'v1.36.7' }, watch: { ns: 'shop', name: 'web' } };
const SHOP = ['kubectl create namespace shop', 'kubectl create deployment web --image=nginx:1.27 --replicas=4 -n shop'];

const webPodsOn = (f: Parameters<typeof objects>[0], n: string) => objects(f).filter((o) => o.kind === 'Pod' && o.metadata?.namespace === 'shop' && (o.spec as { nodeName?: string } | undefined)?.nodeName === n).length;
const cordoned = (f: Parameters<typeof objects>[0], n: string) => !!objects(f).find((o) => o.kind === 'Node' && o.metadata?.name === n)?.spec?.unschedulable;

export const clusterUpgrade: Lesson = {
  id: 'deep.cluster-upgrade',
  block: 'deep',
  title: bi('Обновление кластера: порядок версий и узлы по одному', 'Upgrading a cluster: the order of versions and nodes one at a time'),
  summary: bi(
    'Кластер обновляют на одну минорную версию за раз: сначала control plane, потом узлы. Политика перекоса версий разрешает kubelet отставать от API-сервера на три версии, но не опережать его. kubeadm обновляет control plane командами `kubeadm upgrade plan` и `kubeadm upgrade apply`, а каждый узел перед обновлением освобождают от подов через `kubectl drain` и после возвращают через `kubectl uncordon`, чтобы приложения продолжали работать.',
    'A cluster is upgraded one minor version at a time: the control plane first, then the nodes. The version skew policy lets a kubelet lag behind the API server by three versions, but never run ahead of it. kubeadm upgrades the control plane with `kubeadm upgrade plan` and `kubeadm upgrade apply`, and each node is emptied of pods with `kubectl drain` before its upgrade and returned with `kubectl uncordon` after it, so the applications keep running.',
  ),
  introduces: ['deep.version-skew', 'deep.kubeadm-upgrade'],
  uses: ['deep.kubeadm', 'deep.kubelet', 'deep.node', 'deep.cert-renewal', 'deep.apiserver', 'deep.static-pod', 'deep.drain', 'deep.cordon', 'deep.eviction-api', 'deep.pdb', 'deep.daemonset', 'deep.coredns', 'deep.kube-proxy'],
  tier: 'core',
  minutes: 45,
  verifiedVersion: 'kubeadm v1.36.7 → v1.37.3 (deep/module-09/real/06*); the kube-lite simulator',
  sources: src([M.skew, M.kubeadmUpgrade, M.drain]),
  sections: [
    text(
      'idea',
      'Новая минорная версия Kubernetes выходит три раза в год, и каждая поддерживается около четырнадцати месяцев. Кластер, который не обновляют, через год с небольшим остаётся без исправлений безопасности. При этом обновить кластер одним щелчком нельзя: компоненты переходят на новую версию по очереди, и какое-то время старые и новые работают вместе. Чтобы такое смешение было безопасным, проект Kubernetes записал, какие сочетания версий поддерживаются. Эти правила называют [[deep.version-skew|политикой перекоса версий]]: перекосом здесь называют разницу в минорных версиях между компонентами. Обновление кластера kubeadm входит в программу экзамена CKA (раздел о жизненном цикле кластера), и на дежурстве его приходится делать три раза в год.',
      'A new minor version of Kubernetes comes out three times a year, and each is supported for about fourteen months. A cluster that is not upgraded is left without security fixes in a little over a year. Yet a cluster cannot be upgraded in one click: the components move to the new version in turn, and for a while old and new ones work together. To keep such a mix safe, the Kubernetes project wrote down which combinations of versions are supported. This is the [[deep.version-skew|version skew policy]], where skew means the gap in minor versions between components. Upgrading a kubeadm cluster is part of the CKA exam curriculum (the cluster lifecycle section), and on call it has to be done three times a year.',
      'hook',
    ),
    text(
      'skew',
      'Точкой отсчёта в этой политике служит API-сервер: версии остальных компонентов сравнивают с его версией. controller-manager и scheduler могут отставать от него на одну минорную версию, kubelet и kube-proxy — на три. Из компонентов кластера опережать API-сервер не может ни один: новый компонент может обратиться к полю или API, которых старый сервер ещё не знает. kubectl — клиент, а не компонент кластера, и ему разрешено отличаться от API-сервера на одну минорную версию в обе стороны. Если управляющих узлов несколько, то и API-серверов несколько, и самый новый из них может отличаться от самого старого не больше чем на одну минорную версию. На заводе из первых уроков это значит, что новые станки ставят в цех только тогда, когда контора уже умеет ими командовать. Из этого правила следует порядок обновления: сначала обновляют control plane, потом узлы, а сам control plane переводят на одну минорную версию за раз, так что с v1.36 на v1.38 идут через v1.37.',
      'Its central figure is the API server, and the other components are measured from it. controller-manager and scheduler may lag behind it by one minor version, the kubelet and kube-proxy by three. No cluster component may run ahead of the API server: a newer component may use a field or an API that the old server does not know yet. kubectl is a client rather than a cluster component, and it may differ from the API server by one minor version either way. With several control-plane nodes there are several API servers, and the newest may differ from the oldest by at most one minor version. At the factory of the first lessons this means new machines go into the shop only once the head office knows how to run them. Hence the order of an upgrade. The control plane goes first, then the nodes, and the control plane itself goes up one minor version at a time: from v1.36 to v1.38 one goes through v1.37.',
    ),
    ...look('ladder', 'deep.x.m09-skew'),
    text(
      'kubeadm',
      '[[deep.kubeadm-upgrade|Обновление кластера kubeadm]] начинают с самого kubeadm: он обновляет кластер только до своей версии, поэтому на cp-1 сначала ставят пакет kubeadm новой версии. Затем `kubeadm upgrade plan` проверяет кластер и показывает, какие компоненты и до каких версий будут обновлены, а `kubeadm upgrade apply v1.37.3` выполняет план. Эта команда заменяет манифесты статических подов API-сервера, controller-manager, scheduler и etcd, ждёт, пока kubelet перезапустит их, обновляет kube-proxy и CoreDNS и заодно продлевает сертификаты управляющего узла, о которых шла речь в прошлом уроке. Попытку перепрыгнуть через версию kubeadm отклоняет на предварительной проверке (preflight), ещё до того, как что-то поменять. Вот как это выглядит на настоящем кластере:',
      '[[deep.kubeadm-upgrade|Upgrading a kubeadm cluster]] starts with kubeadm itself: it upgrades a cluster only up to its own version, so the kubeadm package of the new version is installed on cp-1 first. Then `kubeadm upgrade plan` checks the cluster and shows which components will be upgraded and to which versions, and `kubeadm upgrade apply v1.37.3` carries out the plan. It replaces the static pod manifests of the API server, controller-manager, scheduler and etcd, waits for the kubelet to restart them, upgrades kube-proxy and CoreDNS, and on the way renews the control-plane node’s certificates from the previous lesson. kubeadm rejects a version skip in its preflight checks, before it changes anything. This is how it looks on a real cluster:',
    ),
    figure('skip', SKIP_ERROR),
    howto(
      'panel-howto',
      'В терминале ниже кластер v1.36.7, а на cp-1 уже стоит kubeadm v1.37.3. Работу на другом узле, которую администратор делает по ssh (`kubeadm upgrade node`, пакеты kubelet и kubectl новой версии, `systemctl restart kubelet` и перезагрузка), в симуляторе заменяет одна команда тренажёра: `cluster upgrade-node УЗЕЛ ВЕРСИЯ`. Перед заменой она, как и настоящий администратор, проверяет политику перекоса версий.',
      'In the terminal below the cluster is v1.36.7, and kubeadm v1.37.3 is already installed on cp-1. The work on another node that an administrator does over ssh (`kubeadm upgrade node`, the kubelet and kubectl packages of the new version, `systemctl restart kubelet` and a reboot) is simulated by one trainer command: `cluster upgrade-node NODE VERSION`. Like a real administrator, it checks the version skew policy first.',
    ),
    step('control-plane', node({ version: 'v1.36.7', kubeadm: 'v1.37.3' }), [
      {
        id: 'nodes-first',
        prompt: bi('Попробуйте начать не с того конца: обновите kubelet на worker-1 до v1.37.3 раньше control plane и прочитайте, почему команда тренажёра отказалась это делать.', 'Try starting from the wrong end: upgrade the kubelet on worker-1 to v1.37.3 before the control plane and read why the trainer command declined.'),
        check: { stdout: /would be newer than kube-apiserver v1\.36\.7/ },
        hints: { H1: bi('`cluster upgrade-node worker-1 v1.37.3`', '`cluster upgrade-node worker-1 v1.37.3`') },
        concepts: ['deep.version-skew'],
        real: ON_NODE,
      },
      {
        id: 'plan',
        prompt: bi('Посмотрите план обновления: до какой версии kubeadm предлагает обновить control plane и какую команду для этого выполнить.', 'Look at the upgrade plan: to which version kubeadm offers to raise the control plane and which command to run for it.'),
        check: { stdout: /kubeadm upgrade apply v1\.37\.3/ },
        hints: { H1: bi('`kubeadm upgrade` и подкоманда, которая строит план.', '`kubeadm upgrade` and the subcommand that builds the plan.') },
        concepts: ['deep.kubeadm-upgrade'],
        real: ON_NODE,
      },
      {
        id: 'apply',
        prompt: bi('Обновите control plane до v1.37.3.', 'Upgrade the control plane to v1.37.3.'),
        check: {
          when: (f) => nodeFacts(f)?.version === 'v1.37.3',
          fail: [{ if: (f) => nodeFacts(f)?.version !== 'v1.37.3', say: bi('API-сервер всё ещё v1.36.7. Без флага `-y` kubeadm спрашивает подтверждение и, не получив ответа, завершается без обновления.', 'The API server is still v1.36.7. Without the `-y` flag kubeadm asks for confirmation and, getting no answer in the terminal, exits without upgrading.') }],
        },
        hints: { H1: bi('Команду подсказал план. Добавьте к ней `-y`, чтобы kubeadm не спрашивал подтверждения.', 'The plan gave the command. Add `-y` so that kubeadm does not ask for confirmation.') },
        concepts: ['deep.kubeadm-upgrade'],
        real: ON_NODE,
      },
    ]),
    text(
      'drain-idea',
      'Control plane обновлён, а узлы пока на v1.36.7, и политика это разрешает. Обновление узла заканчивается перезапуском kubelet, а часто и перезагрузкой машины, и поды на нём при этом останавливаются. Чтобы приложения этого не заметили, узел перед обновлением освобождают. `kubectl cordon` запрещает планировщику ставить на узел новые поды, а `kubectl drain` делает то же и вдобавок выселяет поды, которые там работают. Выселяет он их через [[deep.eviction-api|Eviction API]], поэтому соблюдает [[deep.pdb|PodDisruptionBudget]] приложения: если бюджет не разрешает убрать ещё один под, drain ждёт, пока замена на другом узле станет готова. Контроллеры создают выселенным подам замену на других узлах. Поды DaemonSet команда drain не выселяет, потому что заменить их на других узлах нечем, но без флага `--ignore-daemonsets` она отказывается работать, пока на узле есть такие поды. После обновления узел возвращают в работу командой `kubectl uncordon`. Так узлы обновляют по одному, и в каждый момент остальные узлы обслуживают приложения.',
      'The control plane is upgraded, while the nodes are still at v1.36.7, and the policy allows it. Upgrading a node ends with a restart of the kubelet, often with a reboot of the machine too, and the pods on it stop. So that the applications do not notice, the node is emptied before the upgrade. `kubectl cordon` marks the node unschedulable, so the scheduler places no new pods on it, and `kubectl drain` does the same and also evicts the pods running there. It evicts them through the [[deep.eviction-api|Eviction API]], so it respects the application’s [[deep.pdb|PodDisruptionBudget]]: if the budget allows no more pods to go, drain waits until a replacement on another node is ready. Their controllers create replacements for the evicted pods on other nodes. drain leaves DaemonSet pods alone, since nothing could replace them anyway, so it needs the `--ignore-daemonsets` flag. After the upgrade the node is returned to work with `kubectl uncordon`. So the nodes go one at a time, and at every moment the others carry the load.',
    ),
    step('nodes', node({ ...READY_FOR_NODES, kubectl: SHOP }), [
      {
        id: 'drain',
        prompt: bi('Освободите worker-1 перед обновлением: запретите ставить на него поды и выселите оттуда поды приложения `web` из пространства имён `shop`.', 'Empty worker-1 before its upgrade: forbid putting pods on it and evict the pods of the `web` application in the `shop` namespace from it.'),
        check: {
          when: (f) => cordoned(f, 'worker-1') && webPodsOn(f, 'worker-1') === 0,
          fail: [{ if: (f) => !cordoned(f, 'worker-1'), say: bi('worker-1 всё ещё принимает поды. drain начинает с того же, что делает cordon.', 'worker-1 still accepts pods. drain starts with what cordon does.') }],
        },
        hints: { H1: bi('`kubectl drain worker-1 --ignore-daemonsets`', '`kubectl drain worker-1 --ignore-daemonsets`') },
        concepts: ['deep.kubeadm-upgrade'],
        real: ON_NODE,
      },
      {
        id: 'worker-1',
        prompt: bi('Обновите kubelet на worker-1 до v1.37.3 и верните узел в работу.', 'Upgrade the kubelet on worker-1 to v1.37.3 and return the node to work.'),
        check: { when: (f) => nodeOf(f, 'worker-1')?.version === 'v1.37.3' && !cordoned(f, 'worker-1') && !(nodeFacts(f)?.abrupt ?? []).includes('worker-1') },
        hints: { H1: bi('`cluster upgrade-node worker-1 v1.37.3`, затем `kubectl uncordon worker-1`.', '`cluster upgrade-node worker-1 v1.37.3`, then `kubectl uncordon worker-1`.') },
        concepts: ['deep.kubeadm-upgrade'],
        real: ON_NODE,
      },
      {
        id: 'all',
        prompt: bi('Обновите так же worker-2 и сам cp-1, чтобы ни один узел не перезагрузился с работающими подами приложения. cp-1 тоже освобождают, потому что на нём работают поды CoreDNS и, возможно, поды приложения.', 'Upgrade worker-2 and cp-1 itself the same way, so that no node reboots with application pods still running on it. cp-1 is drained too: CoreDNS pods and perhaps application pods run on it.'),
        check: {
          when: (f) => (k8s(f).nodes ?? []).length === 3 && (k8s(f).nodes ?? []).every((n) => n.version === 'v1.37.3' && n.ready) && !['cp-1', 'worker-1', 'worker-2'].some((n) => cordoned(f, n)) && (nodeFacts(f)?.abrupt ?? []).length === 0,
          fail: [
            { if: (f) => (nodeFacts(f)?.abrupt ?? []).length > 0, say: bi('Узел перезагрузился, когда на нём ещё работали поды приложения: их остановили без предупреждения. Перед обновлением узел освобождают через drain.', 'A node rebooted while application pods still ran on it: they were stopped without warning. A node is drained before its upgrade.') },
            { if: (f) => ['cp-1', 'worker-1', 'worker-2'].some((n) => cordoned(f, n)), say: bi('Один из узлов так и остался закрытым для новых подов. После обновления его возвращают командой uncordon.', 'One of the nodes is still closed to new pods. After the upgrade it is returned with uncordon.') },
          ],
        },
        concepts: ['deep.kubeadm-upgrade'],
        real: ON_NODE,
      },
    ]),
    quiz('check', 'deep.q.m09-skew-kubelet', 'deep.q.m09-nodes-first', 'deep.q.m09-upgrade-order'),
    summary(
      'Политика перекоса версий сравнивает версии всех компонентов с версией API-сервера: controller-manager и scheduler могут отставать на одну минорную версию, kubelet и kube-proxy на три, а опережать его не может ни один компонент кластера; kubectl разрешено отличаться на одну версию в обе стороны. Поэтому кластер kubeadm обновляют на одну версию за раз: новый kubeadm, `kubeadm upgrade plan`, `kubeadm upgrade apply`, а потом узлы по одному через drain, обновление kubelet и uncordon. В следующем уроке разберём, как сохранить и восстановить базу etcd, в которой control plane хранит все объекты кластера.',
      'The version skew policy measures everything from the API server: controller-manager and scheduler may lag by one minor version, the kubelet and kube-proxy by three, and no cluster component may run ahead of it; kubectl may differ by one version either way. So a kubeadm cluster is upgraded one version at a time: a new kubeadm, `kubeadm upgrade plan`, `kubeadm upgrade apply`, then the nodes one by one with drain, a kubelet upgrade and uncordon. The next lesson shows how to save and bring back what the control plane keeps: the etcd database.',
    ),
  ],
};
