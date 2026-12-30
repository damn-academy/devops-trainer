// Module 9, lesson 4 «Группы узлов и GPU». The KubernetesNodes fields an
// operator meets in tickets (packages/apps/kubernetes-nodes/values.yaml):
// minReplicas and maxReplicas as the autoscaler bounds (:69–73, the
// annotations at templates/nodegroup.yaml:1067–1068), maxReplicas 0 pausing
// the pool (:72), instanceType u1.medium or resources (:75–86), diskSize
// 20Gi (:79), roles labelling nodes node-role.kubernetes.io/<role> (:82; the
// ingress-nginx add-on selects that role, kubernetes/templates/helmreleases/ingress-nginx.yaml:20),
// gpus with a name such as nvidia.com/AD102GL_L40S and at least 4 GiB of
// memory for the NVIDIA driver (:51–55, :92), maxUnavailable 1 on a GPU pool
// (:95; nodegroup.yaml:1136), the NVIDIA kernel modules chosen by the chart
// (:99). The GPU operator package with its variants default, vgpu and
// container and the optional package cozystack.hami of the iaas bundle
// (packages/core/platform/templates/bundles/iaas.yaml:62–69, :213, :215;
// $gpuEnabled at :63 needs the name in bundles.enabledPackages), the
// cluster add-ons gpuOperator and hami, HAMi needing the GPU operator
// (packages/apps/kubernetes/values.yaml:179–180, :231–236). GPU pools are
// taught from the 1.8.0 charts: the workshop cluster has no GPUs.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, mcq, options, quiz, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const GROUPS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-pool-gpu',
    bi('Клиент заказал группу из двух машин с GPU и не задал `maxUnavailable`. Как пройдёт смена версии этой группы?', 'A customer ordered a node group of two GPU machines and did not set `maxUnavailable`. How does a version change of this node group go?'),
    options(
      [bi('Один узел уходит до того, как готова замена', 'One node leaves before its replacement is ready'), bi('У группы с GPU `maxUnavailable` по умолчанию равен единице: новой машине может понадобиться тот самый GPU, который занимает старая, и с нулём обновление ждало бы его вечно.', 'A node group with GPUs has `maxUnavailable` at one by default: the new machine may need the very GPU the old one holds, and with zero the rollout would wait for it forever.')],
      [bi('Сначала входит новый узел, потом уходит старый, как у любой группы', 'First a new node joins, then an old one leaves, as in any node group'), bi('Так ведёт себя группа без GPU, у которой `maxUnavailable` равен нулю.', 'That is how a node group without GPUs behaves, whose `maxUnavailable` is zero.')],
      [bi('Обе машины пересоздаются одновременно', 'Both machines are recreated at once'), bi('С `maxUnavailable: 1` одновременно уходит не больше одной старой машины, а вторая работает, пока её не заменят.', 'With `maxUnavailable: 1` no more than one old machine leaves at a time, while the other keeps running until it is replaced.')],
    ),
    ['cozy.kubernetes-nodes', 'cozy.surge-rollout'],
  ),
  mcq(
    'cozy.q.c2-pool-zero',
    bi('Nordline пишет, что в его кластере `front` не осталось ни одного рабочего узла, хотя группа `front-workers` есть и её HelmRelease готов. Какое поле группы проверить первым?', 'Nordline writes that its cluster `front` has no worker nodes left, although the node group `front-workers` exists and its HelmRelease is ready. Which field of the node group do you check first?'),
    options(
      [bi('`maxReplicas`, потому что значение `0` ставит группу на паузу и сводит её машины к нулю', '`maxReplicas`, because the value `0` pauses the node group and scales its machines to zero'), bi('Чарт принимает `maxReplicas: 0` без ошибки, и в группе с готовым HelmRelease остаётся ноль машин. Так кластер «без узлов» объясняется одним значением.', 'The chart accepts `maxReplicas: 0` without an error, and a node group with a ready HelmRelease keeps zero machines. That is how a cluster “without nodes” is explained by one value.')],
      [bi('`roles`, потому что без роли узлы не входят в кластер', '`roles`, because without a role nodes do not join the cluster'), bi('Роли только ставят на узлы метки, по которым, например, ingress-nginx выбирает свои узлы; войти в кластер они не мешают.', 'Roles only put labels on the nodes, by which ingress-nginx, for example, picks its nodes; they do not stop nodes from joining the cluster.')],
      [bi('`instanceType`, потому что тип слишком большой для узлов платформы', '`instanceType`, because the type is too large for the platform’s nodes'), bi('Тогда машины были бы созданы и ждали бы места в Pending, а здесь машин нет вовсе.', 'Then the machines would have been created and would wait for room in Pending, while here there are no machines at all.')],
    ),
    ['cozy.kubernetes-nodes', 'cozy.cluster-autoscaler'],
  ),
  mcq(
    'cozy.q.c2-pool-hami',
    bi('Клиенту нужно делить один GPU между несколькими небольшими моделями. Что включают в его кластере?', 'A customer needs to share one GPU between several small models. What is switched on in its cluster?'),
    options(
      [bi('Дополнения `gpuOperator` и `hami`', 'The add-ons `gpuOperator` and `hami`'), bi('HAMi делит GPU между подами и работает поверх оператора GPU, поэтому в кластере включают оба дополнения, а группе узлов дают GPU полем `gpus`.', 'HAMi shares a GPU between pods and works on top of the GPU operator, so both add-ons are switched on in the cluster, and the node group gets the GPU through the `gpus` field.')],
      [bi('Только дополнение `hami`', 'Only the `hami` add-on'), bi('HAMi требует оператора GPU, и без него поды не увидят устройство.', 'HAMi needs the GPU operator, and without it the pods do not see the device.')],
      [bi('Поле `gpus` с числом долей у каждой машины', 'The `gpus` field with a number of shares on each machine'), bi('Поле `gpus` перечисляет устройства машины по имени, а делит GPU между подами HAMi внутри кластера.', 'The `gpus` field lists the machine’s devices by name, while HAMi inside the cluster shares the GPU between pods.')],
    ),
    ['cozy.hami'],
  ),
];

export const nodeGroupsGpu: Lesson = {
  id: `${BLOCK}.node-groups-gpu`,
  block: BLOCK,
  title: bi('Группы узлов клиентов, GPU и HAMi', 'Customers’ node groups, GPUs and HAMi'),
  summary: bi(
    'Урок разбирает поля KubernetesNodes, о которых приходят обращения: границы автоматического масштабирования, тип экземпляра, роли узлов, GPU и `maxUnavailable`. Затем он показывает, как GPU доходит до подов клиента через оператор GPU и как HAMi делит одну карту между подами.',
    'The lesson goes through the KubernetesNodes fields that tickets are about: the autoscaling bounds, the instance type, node roles, GPUs and `maxUnavailable`. Then it shows how a GPU reaches the customer’s pods through the GPU operator and how HAMi shares one card between pods.',
  ),
  introduces: ['cozy.hami'],
  uses: ['cozy.kubernetes-nodes', 'cozy.cluster-autoscaler', 'cozy.instance-type', 'cozy.surge-rollout', 'cozy.cluster-addons', 'cozy.platform-package', 'cozy.bundles'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([OPS.nodesValues, OPS.nodesGroup, OPS.k8sValues, OPS.iaasBundle, OPS.hami]),
  sections: [
    text(
      'hook',
      'Обращения о группах узлов звучат по-разному: «кластер не растёт под нагрузкой», «ingress не встаёт на нужные узлы», «новая машина с GPU не готова». За каждым стоит одно из полей приложения [[cozy.kubernetes-nodes|KubernetesNodes]], и платформенной команде достаточно знать, что делает каждое поле, чтобы найти причину по описанию группы, не заходя в кластер клиента.',
      'Tickets about node groups come in different words: “the cluster does not grow under load”, “the ingress does not land on the right nodes”, “the new GPU machine is not ready”. Behind each one is a field of the [[cozy.kubernetes-nodes|KubernetesNodes]] application, and knowing what each field does lets the platform team find the cause from the node group’s description without going into the customer’s cluster.',
      'hook',
    ),
    text(
      'size',
      'Размер группы задают два числа. `minReplicas` и `maxReplicas` — нижняя и верхняя границы, внутри которых число машин выбирает [[cozy.cluster-autoscaler|cluster-autoscaler]]: чарт записывает их в аннотации MachineDeployment, а cluster-autoscaler по этим аннотациям добавляет машину, когда подам не хватает места, и убирает лишнюю. `maxReplicas: 0` ставит группу на паузу и сводит её машины к нулю, поэтому кластер «без узлов» иногда объясняется этим значением. Размер каждой машины задаёт [[cozy.instance-type|тип экземпляра]] `instanceType`, по умолчанию `u1.medium`, или пара `resources.cpu` и `resources.memory`, которая заменяет тип целиком. Системный диск узла по умолчанию занимает 20\u00a0ГиБ.',
      'Two numbers set a node group’s size. `minReplicas` and `maxReplicas` are the lower and upper bounds within which the [[cozy.cluster-autoscaler|cluster autoscaler]] picks the number of machines: the chart writes them into the MachineDeployment’s annotations, and the autoscaler adds a machine when pods lack room and removes a spare one. `maxReplicas: 0` pauses the node group and scales its machines to zero, so a cluster “without nodes” is sometimes explained by exactly this value. Each machine’s size is set by the [[cozy.instance-type|instance type]] `instanceType`, `u1.medium` by default, or by the pair `resources.cpu` and `resources.memory`, which replaces the type entirely. A node’s system disk takes 20 GiB by default.',
    ),
    quiz('check-zero', 'cozy.q.c2-pool-zero'),
    text(
      'roles',
      'Поле `roles` ставит на узлы группы метки `node-role.kubernetes.io/<роль>`. Для группы, на которой должен работать ingress-nginx клиента, чарт ждёт роль `ingress-nginx`, и обращение «ingress не встаёт» часто означает, что ни у одной группы этой роли нет.',
      'The `roles` field puts the labels `node-role.kubernetes.io/<role>` on the node group’s nodes. For the node group that should run the customer’s ingress-nginx the chart expects the role `ingress-nginx`, and the ticket “the ingress does not come up” often means that no node group has this role.',
    ),
    text(
      'gpu',
      'GPU машинам группы дают полем `gpus`, где каждое устройство названо по имени ресурса, например `nvidia.com/AD102GL_L40S`. Драйверу NVIDIA нужно не меньше 4\u00a0ГиБ памяти машины, поэтому GPU не ставят на маленькие типы. Модули ядра NVIDIA чарт подключает сам, если в группе есть устройство `nvidia.com/`. У группы с GPU `maxUnavailable` по умолчанию равен единице, и при обновлении один узел уходит раньше, чем готова замена: новой машине может понадобиться тот самый GPU, который занимает старая. Клиента с одной машиной GPU об этом предупреждают заранее, потому что на время обновления его кластер остаётся без GPU.',
      'GPUs are given to a node group’s machines through the `gpus` field, where each device is named by its resource name, such as `nvidia.com/AD102GL_L40S`. The NVIDIA driver needs at least 4 GiB of the machine’s memory, so GPUs are not put on small types. The chart loads the NVIDIA kernel modules by itself when the node group has an `nvidia.com/` device. A node group with GPUs has `maxUnavailable` at one by default, and during an upgrade one node leaves before its replacement is ready: the new machine may need the very GPU the old one holds. A customer with a single GPU machine is warned about this in advance, because the cluster stays without a GPU during the upgrade.',
    ),
    quiz('check-gpu', 'cozy.q.c2-pool-gpu'),
    text(
      'platform',
      'Чтобы GPU можно было отдать машине, его сначала готовит платформа. Необязательный пакет `cozystack.gpu-operator` из набора `iaas`, который ставится, только если его имя перечислено в `bundles.enabledPackages` пакета платформы, ставит на узлы платформы оператор GPU в одном из трёх вариантов: `default` отдаёт машине карту целиком, `vgpu` делит её средствами драйвера vGPU, а `container` отдаёт GPU обычным подам платформы, а не машинам. Внутри кластера клиента устройство видят поды только тогда, когда в его `addons` включён `gpuOperator`.',
      'Before a GPU can be given to a machine, the platform has to prepare it. The optional `cozystack.gpu-operator` package of the `iaas` bundle, installed only when its name is listed in `bundles.enabledPackages` of the platform package, installs the GPU operator on the platform’s nodes in one of three variants: `default` gives a machine the whole card, `vgpu` splits it with the vGPU driver, and `container` gives GPUs to the platform’s ordinary pods rather than to machines. Inside a customer’s cluster the pods see the device only when `gpuOperator` is switched on in its `addons`.',
    ),
    text(
      'hami',
      'Одна большая карта часто избыточна для небольшой модели, и тогда в кластере клиента включают [[cozy.hami|HAMi]]. HAMi делит GPU между подами по памяти и вычислительной доле, а в Cozystack 1.8.0 ставится дополнением `addons.hami`, которое требует включённого оператора GPU. На платформе есть и одноимённый необязательный пакет набора `iaas`, но для кластера клиента достаточно дополнения. Всё, что урок говорит о GPU, взято из чартов 1.8.0, потому что на платформе, где снимались выводы для уроков курса, GPU нет.',
      'One large card is often too much for a small model, and then [[cozy.hami|HAMi]] is switched on in the customer’s cluster. HAMi shares a GPU between pods by memory and compute share, and in Cozystack 1.8.0 it is installed as the `addons.hami` add-on, which needs the GPU operator on. The platform also has an optional package of the same name in the `iaas` bundle, but for a customer’s cluster the add-on is enough. Everything the lesson says about GPUs comes from the 1.8.0 charts, because the platform on which the course outputs were recorded has no GPUs.',
    ),
    quiz('check-hami', 'cozy.q.c2-pool-hami'),
    summary(
      'Число машин группы выбирает cluster-autoscaler между `minReplicas` и `maxReplicas`, `maxReplicas: 0` ставит группу на паузу, а размер машины задаёт `instanceType` или пара `resources`. Роль `ingress-nginx` указывает, на каких узлах работает ingress клиента. GPU дают полем `gpus` машинам не меньше 4\u00a0ГиБ памяти, такая группа обновляется с `maxUnavailable: 1`, а делить карту между подами помогает HAMi поверх оператора GPU.',
      'The cluster autoscaler picks a node group’s machine count between `minReplicas` and `maxReplicas`, `maxReplicas: 0` pauses the node group, and a machine’s size is set by `instanceType` or the `resources` pair. The `ingress-nginx` role says where the customer’s ingress runs. GPUs are given through the `gpus` field to machines with at least 4 GiB of memory, such a node group upgrades with `maxUnavailable: 1`, and HAMi on top of the GPU operator helps share a card between pods.',
    ),
  ],
};
