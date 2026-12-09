// Module 9, lesson 6 «Неизменяемые узлы и Cluster API». Core idea: a node
// that is repaired by hand for years drifts from its neighbours; an
// immutable node is built whole into an image (read-only root, no package
// manager, no ssh, settings through an API: Talos, Flatcar, Bottlerocket,
// kuberoot) and is not changed in place but replaced by a new machine of a
// new image. Cluster API describes machines as Kubernetes objects (Machine,
// MachineSet, MachineDeployment) and replaces them as a Deployment replaces
// pods. Practice on cp-1 of a kubeadm cluster whose nodes run kuberoot
// (simulator): the trainer command `cluster replace-node` stands for the
// controller that boots a new machine and deletes the old one.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { mcq, options } from '../shared';
import { M, src } from './sources';
import { deployment, howto, k8s, look, node, nodeFacts, ON_NODE, quiz, step, summary, text } from './shared';

export const IMAGE = { osImage: 'kuberoot 0.1.0 (edge)' };
export const KUBEROOT_NODES = { 'cp-1': IMAGE, 'worker-1': IMAGE, 'worker-2': IMAGE };

export const IMMUTABLE_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m09-drift',
    bi('На одном из десяти узлов, которые годами чинили вручную, поды падают с ошибкой, которой нет на остальных. Как с таким случаем справляются, если узлы неизменяемые?', 'On one of ten nodes that were repaired by hand for years, pods fail with an error the others do not show. How does the immutable-node approach treat such a case?'),
    options(
      [bi('Узел заменяют новой машиной из того же образа, что у остальных.', 'The node is replaced with a new machine from the same image as the others.'), bi('Все узлы из одного образа одинаковы, поэтому, чтобы вернуть кластер в рабочее состояние, не нужно сначала до конца разбираться в неисправном узле. Разобраться в причине можно потом, по журналам.', 'All nodes from one image are identical, so a faulty node does not have to be understood fully to bring the cluster back into working order. The cause can be studied later, from the logs.')],
      [bi('На узел заходят по ssh, сравнивают пакеты и настройки с соседними узлами и вручную приводят его к ним.', 'One logs in to the node over ssh, compares its packages and settings with the neighbours and brings it in line by hand.'), bi('На неизменяемом узле обычно нет ни входа по ssh, ни менеджера пакетов: систему меняют только заменой образа.', 'An immutable node usually has neither an ssh login nor a package manager: the system changes only by replacing the image.')],
      [bi('Узел перезагружают, и он сам возвращается к исходному образу.', 'The node is rebooted, and it returns to the original image by itself.'), bi('Перезагрузка вернёт систему узла к образу, но не уберёт причину, если она в данных узла или в железе. Замена машины убирает и то, и другое.', 'A reboot restores the read-only root but does not remove the cause if it lies in the node’s data or hardware. Replacing the machine removes both.')],
    ),
    ['deep.immutable-node'],
  ),
  {
    id: 'deep.q.m09-capi-match',
    kind: 'match',
    prompt: bi('Сопоставьте объект Cluster API с объектом Kubernetes, который устроен так же', 'Match each Cluster API object with the Kubernetes object built the same way'),
    pairs: [
      { id: 'machine', left: bi('Machine', 'Machine'), right: bi('Pod: одна машина, как один под', 'Pod: one machine, as one pod') },
      { id: 'set', left: bi('MachineSet', 'MachineSet'), right: bi('ReplicaSet: держит нужное число одинаковых машин', 'ReplicaSet: keeps the wanted number of identical machines') },
      { id: 'deploy', left: bi('MachineDeployment', 'MachineDeployment'), right: bi('Deployment: при смене образа заменяет машины по одной', 'Deployment: replaces machines one at a time when the image changes') },
    ],
    concepts: ['deep.cluster-api'],
  } as QuizItem,
];

const nodeNames = (f: Parameters<typeof k8s>[0]) => (k8s(f).nodes ?? []).map((n) => n.name);

export const immutableNodes: Lesson = {
  id: 'deep.immutable-nodes',
  block: 'deep',
  title: bi('Неизменяемые узлы и Cluster API: заменять, а не чинить', 'Immutable nodes and Cluster API: replace rather than repair'),
  summary: bi(
    'Узлы, которые годами чинят вручную, со временем становятся непохожими друг на друга. Неизменяемый узел собран в образ целиком: корневая файловая система доступна только для чтения, менеджера пакетов нет, настройки приходят при загрузке или через API. Его не обновляют на месте, а заменяют новой машиной из нового образа. Cluster API описывает машины объектами Kubernetes и заменяет их по одной, как Deployment заменяет поды.',
    'Nodes repaired by hand for years drift apart over time. An immutable node is built whole into an image: a read-only root, no package manager, and settings come at boot or through an API. It is not upgraded in place but replaced by a new machine from a new image. Cluster API describes machines as Kubernetes objects and replaces them one at a time, as a Deployment replaces pods.',
  ),
  introduces: ['deep.immutable-node', 'deep.cluster-api'],
  uses: ['deep.node', 'deep.kubeadm-upgrade', 'deep.version-skew', 'deep.drain', 'deep.reconcile', 'deep.replicaset', 'deep.deployment', 'deep.crd', 'deep.operator'],
  tier: 'core',
  minutes: 30,
  verifiedVersion: 'Cluster API book (cluster-api.sigs.k8s.io); the kube-lite simulator',
  sources: src([M.kuberoot, M.talos, M.clusterApi, M.capiConcepts]),
  sections: [
    text(
      'idea',
      'В прошлых уроках вы обновляли узлы на месте: ставили пакеты новой версии, перезапускали kubelet, правили конфигурацию и продлевали сертификаты. Так кластеры обслуживают годами, и у такого подхода есть цена. На одном узле когда-то обновили ядро, на втором поменяли параметр sysctl ради одной задачи, на третьем вручную поправили конфигурацию containerd. Через два года десять узлов кластера оказываются десятью разными машинами, и ошибку, которая случается только на одной из них, приходится расследовать днями.\n\n[[deep.immutable-node|Неизменяемый узел]] решает это иначе. Система узла целиком собрана в образ: ядро, containerd, kubelet и их настройки. Корневая файловая система доступна только для чтения, менеджера пакетов нет, а настройки узел получает при загрузке или через свой API. Так устроены Talos Linux, Flatcar, Bottlerocket и kuberoot. У Talos и kuberoot нет даже входа по ssh; у Flatcar и Bottlerocket он есть или включается, но чинить через него узел не принято. Узел из образа не чинят и не обновляют на месте. Его заменяют: рядом запускают новую машину из нового образа, она входит в кластер, а старую удаляют.',
      'In the previous lessons you upgraded nodes in place: installed the packages of a new version, restarted the kubelet, edited the configuration and renewed certificates. People work like this for years, and it has a price. On one node someone once upgraded the kernel, on the second changed a sysctl parameter for one task, on the third edited the containerd configuration by hand. Two years later the ten nodes of the cluster are ten different machines, and an error that happens on only one of them takes days to investigate.\n\nAn [[deep.immutable-node|immutable node]] solves this differently. The node’s system is built whole into an image: the kernel, containerd, the kubelet and their settings. The root file system is read-only, there is no package manager, and the node gets its settings at boot or through its own API. Such systems are Talos Linux, Flatcar, Bottlerocket and kuberoot. Talos and kuberoot have no ssh login at all; Flatcar and Bottlerocket have one or can turn it on, but nodes are not repaired through it. A node from an image is not repaired or upgraded in place. It is replaced: a new machine from a new image starts next to it, joins the cluster, and the old one is deleted.',
      'hook',
    ),
    text(
      'capi',
      'Заменять машины руками так же утомительно, как руками пересоздавать поды, поэтому появился [[deep.cluster-api|Cluster API]]. Это проект Kubernetes, который описывает машины кластера объектами Kubernetes в отдельном управляющем кластере, который управляет остальными. Объект Machine описывает одну машину, как Pod описывает один под. MachineSet держит нужное число одинаковых машин, как ReplicaSet держит нужное число подов. MachineDeployment при смене образа или версии создаёт новый MachineSet и по одной создаёт в нём новые машины, а старые удаляет, как Deployment при смене образа контейнера. Перед удалением старой машины контроллер освобождает её узел от подов так же, как это делает `kubectl drain`. А MachineHealthCheck заменяет машину, узел которой слишком долго остаётся NotReady.\n\nУправляющие машины описывает отдельный объект, KubeadmControlPlane. Он тоже заменяет машины по одной: сначала добавляет новую, потом выводит старую из кластера etcd и удаляет её. Порядок версий из прошлого урока при этом не отменяется, поэтому с Cluster API обновление кластера выглядит так: сначала в KubeadmControlPlane меняют версию на v1.37 и ждут, пока заменятся все управляющие машины, а потом в MachineDeployment меняют образ с kuberoot для v1.36 на kuberoot для v1.37, и рабочие машины сменяются по одной.\n\nУправляющий кластер нужен потому, что кластер не может надёжно заменять собственные управляющие машины: заменяя их, он на время лишился бы той части себя, которая ведёт замену.',
      'Replacing machines by hand is as tedious as recreating pods by hand, which is why [[deep.cluster-api|Cluster API]] appeared. It is a Kubernetes project that describes the cluster’s machines as Kubernetes objects in a management cluster. A Machine is one machine, as a Pod is one pod. A MachineSet keeps the wanted number of identical machines, like a ReplicaSet. A MachineDeployment, when the image or the version changes, creates a new MachineSet and, one at a time, creates new machines in it and deletes the old ones, like a Deployment when the container image changes. Before deleting an old machine the controller empties its node of pods the way `kubectl drain` does. And a MachineHealthCheck replaces a machine whose node stays NotReady too long.\n\nThe control-plane machines are described by a separate object, the KubeadmControlPlane. It also replaces machines one at a time: it adds a new one first, then removes an old one from the etcd cluster and deletes it. The order of versions from the previous lesson still holds, so with Cluster API an upgrade looks like this: first the version in the KubeadmControlPlane is changed to v1.37 and all control-plane machines are replaced, then the image in the MachineDeployment is changed from kuberoot for v1.36 to kuberoot for v1.37, and the worker machines are replaced one by one.\n\nThe management cluster is needed because a cluster cannot reliably replace its own control-plane machines: while replacing them it would lose for a while the very part of itself that runs the replacement.',
    ),
    ...look('machines', 'deep.x.m09-replace'),
    howto(
      'panel-howto',
      'В терминале ниже узлы кластера работают на kuberoot, control plane уже обновлён до v1.37.3, а рабочие узлы ещё на v1.36.7. Контроллер, который запускает новую машину из образа и удаляет старую, в симуляторе заменяет команда тренажёра `cluster replace-node УЗЕЛ ВЕРСИЯ`. В отличие от настоящего Cluster API, она не освобождает узел сама, поэтому освобождать его придётся вам, и станет видно, зачем этот шаг нужен.',
      'In the terminal below the cluster’s nodes run kuberoot, the control plane is already at v1.37.3, and the workers are still at v1.36.7. The controller that starts a new machine from the image and deletes the old one is simulated by the trainer command `cluster replace-node NODE VERSION`. Unlike the real Cluster API it does not empty the node by itself: this shows why the step is needed.',
    ),
    step('replace', node({ version: 'v1.37.3', kubelets: { 'worker-1': 'v1.36.7', 'worker-2': 'v1.36.7' }, nodeInfo: KUBEROOT_NODES, kubectl: ['kubectl create deployment web --image=nginx:1.27 --replicas=4'] }), [
      {
        id: 'image',
        prompt: bi('Посмотрите, какая система и какое ядро работают на узлах кластера.', 'See which system and which kernel run on the cluster’s nodes.'),
        check: { stdout: /OS-IMAGE\s+KERNEL-VERSION[\s\S]*kuberoot/ },
        hints: { H1: bi('Широкий вывод списка узлов добавляет колонки с их системой.', 'The wide output of the node list adds columns with their system.') },
        concepts: ['deep.immutable-node'],
        real: ON_NODE,
      },
      {
        id: 'worker-1',
        prompt: bi('Замените worker-1 новой машиной из образа v1.37.3 так, чтобы поды приложения `web` не остановились вместе со старой машиной.', 'Replace worker-1 with a new machine from the v1.37.3 image so that the pods of the `web` application do not stop together with the old machine.'),
        check: {
          when: (f) => !nodeNames(f).includes('worker-1') && (k8s(f).nodes ?? []).some((n) => !['cp-1', 'worker-1', 'worker-2'].includes(n.name) && n.version === 'v1.37.3' && n.ready) && !(nodeFacts(f)?.abrupt ?? []).includes('worker-1'),
          fail: [{ if: (f) => (nodeFacts(f)?.abrupt ?? []).includes('worker-1'), say: bi('Старую машину удалили, когда на ней ещё работали поды приложения. Перед заменой узел освобождают.', 'The old machine was deleted while application pods still ran on it. The node is emptied before a replacement.') }],
        },
        hints: { H1: bi('`kubectl drain worker-1 --ignore-daemonsets`, затем `cluster replace-node worker-1 v1.37.3`.', '`kubectl drain worker-1 --ignore-daemonsets`, then `cluster replace-node worker-1 v1.37.3`.') },
        concepts: ['deep.immutable-node', 'deep.cluster-api'],
        real: ON_NODE,
      },
      {
        id: 'worker-2',
        prompt: bi('Замените так же worker-2 и проверьте, что у всех рабочих узлов теперь версия v1.37.3, а приложение `web` снова работает всеми четырьмя подами.', 'Replace worker-2 the same way and check that all workers are now v1.37.3 and the `web` application runs all four pods again.'),
        check: {
          when: (f) => !nodeNames(f).includes('worker-2') && (k8s(f).nodes ?? []).every((n) => n.version === 'v1.37.3' && n.ready) && (nodeFacts(f)?.abrupt ?? []).length === 0 && deployment(f, 'default', 'web')?.ready === 4,
          fail: [{ if: (f) => (nodeFacts(f)?.abrupt ?? []).length > 0, say: bi('Одну из машин удалили вместе с работающими подами приложения.', 'One of the machines went away with application pods still running on it.') }],
        },
        concepts: ['deep.cluster-api'],
        real: ON_NODE,
      },
    ]),
    text(
      'where',
      'Узлы, которые вы заменили, получили новые имена. Имя новой машине порождает контроллер, поэтому её узел не путается со старым, а объект Node старой машины удаляется вместе с ней. В кластере с Cluster API имена узлов часто совпадают с именами объектов Machine и выглядят как `md-0-7d9f8-x2kqp`. То, что вы делали вручную в уроках этого модуля, при этом не теряет смысла: kubelet, сертификаты, etcd и порядок версий работают так же, а меняется только исполнитель шагов, и вместо человека по ssh их выполняет контроллер по описанию.',
      'The nodes you replaced got new names. The controller generates the name of a new machine, so its node is never confused with the old one, and the old machine’s Node object is deleted together with it. In a cluster with Cluster API node names often match the names of Machine objects and look like `md-0-7d9f8-x2kqp`. The manual work on nodes from this module’s lessons is not wasted: the kubelet, the certificates, etcd and the order of versions work the same way, and what changes is who carries out the steps, a person over ssh or a controller from a description.',
    ),
    quiz('check', 'deep.q.m09-drift', 'deep.q.m09-capi-match'),
    summary(
      'Неизменяемый узел собран в образ целиком и меняется только заменой: новая машина из нового образа входит в кластер, старую освобождают от подов и удаляют. Cluster API описывает машины объектами Machine, MachineSet и MachineDeployment и заменяет их по одной, как Deployment заменяет поды. Правила версий и освобождение узла перед заменой остаются теми же, что при обновлении на месте.',
      'An immutable node is built whole into an image and changes only by replacement: a new machine from a new image joins the cluster, and the old one is emptied of pods and deleted. Cluster API describes machines as Machine, MachineSet and MachineDeployment objects and replaces them one at a time, as a Deployment replaces pods. The version rules and emptying a node before replacing it stay the same as for an in-place upgrade.',
    ),
  ],
};

