// Module 9, the final lesson: a recap and the module test. Outputs are those
// of stand-c2-2026-12-24/04; the fields are those of
// packages/apps/kubernetes/values.yaml and packages/apps/kubernetes-nodes/values.yaml
// of v1.8.0.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, src, text } from '../shared';
import { OPS } from '../sources-ops';

/** stand-c2-2026-12-24/04: the pool's HelmRelease after the pool was raised first (the pool lines and the end of the message left out, …). */
const AHEAD = `$ sleep 45; kubectl get kubernetesnodes -n tenant-c2rec-kube front-workers; kubectl get hr -n tenant-c2rec-kube kubernetes-nodes-front-workers 2>/dev/null || kubectl get hr -n tenant-c2rec-kube | grep -i worker
…
NAME                             AGE     READY   STATUS
kubernetes-nodes-front-workers   7m59s   False   Helm upgrade failed for release tenant-c2rec-kube/kubernetes-nodes-front-workers with chart kubernetes-nodes@0.0.0+56441c085b4a: execution error at (kubernetes-nodes/templates/nodegroup.yaml:28:4): kubernetes-nodes: pool version "v1.35" is ahead of parent cluster "kubernetes-front" version "v1.34.9" — a worker kubelet may not run ahead of the apiserver. …`;

export const M9_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c2-m9f-bug',
    kind: 'bugfind',
    prompt: bi('Этим заказом платформенная команда переводит кластер Nordline на `v1.35`, но через полминуты приложение стало `Ready=False`. Найдите строку с ошибкой.', 'With this order the platform team moves Nordline’s cluster to `v1.35`, but half a minute later the application went `Ready=False`. Find the line with the mistake.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata: {name: front, namespace: tenant-vellum-nordline}
spec:
  version: v1.35.6
  controlPlane: {replicas: 2}`,
    bug: [5],
    why: {
      5: bi('Поле ждёт минорную версию `v1.35`. Полную версию API-сервер принимает, но схема чарта её отклоняет, и кластер остаётся на прежней версии.', 'The field expects the minor version `v1.35`. The API server accepts a full version, but the chart schema refuses it, and the cluster stays on its former version.'),
      6: bi('Два экземпляра control plane — значение по умолчанию, оно верное.', 'Two control plane replicas is the default, and it is correct.'),
      3: bi('Имя и пространство имён кластера записаны верно.', 'The cluster’s name and namespace are written correctly.'),
    },
    concepts: ['cozy.minor-version'],
  },
  mcq(
    'cozy.q.c2-m9f-ahead',
    bi(`Коллега прислал этот вывод после того, как начал обновление кластера Nordline. Вывод снят на платформе Cozystack 1.8.0, где тенант «Веллума» назывался \`c2rec\`, а кластер клиента находился в дочернем тенанте \`kube\`, поэтому пространство имён называется \`tenant-c2rec-kube\`. Что делать дальше?\n\n\`\`\`\n${AHEAD}\n\`\`\``, `A colleague sent this output after starting the upgrade of Nordline’s cluster. It was taken on Cozystack 1.8.0, where Vellum’s tenant was called \`c2rec\` and the customer’s cluster sat in its child tenant \`kube\`, so the namespace is called \`tenant-c2rec-kube\`. What next?\n\n\`\`\`\n${AHEAD}\n\`\`\``),
    options(
      [bi('Вернуть группе `v1.34`, обновить кластер до `v1.35`, затем снова сменить версию группы', 'Set the node group back to `v1.34`, upgrade the cluster to `v1.35`, then raise the node group again'), bi('Группа не может обгонять control plane, а тот ещё на `v1.34.9`. Узлы не тронуты, поэтому достаточно соблюсти порядок и обновить сначала кластер, а потом группу.', 'A node group cannot lead its control plane, which is still on `v1.34.9`. The nodes are untouched, so it is enough to keep the order: the cluster first, then the node group.')],
      [bi('Удалить HelmRelease группы, чтобы он пересоздался', 'Delete the node group’s HelmRelease so that it is recreated'), bi('Пересозданный HelmRelease упадёт на той же проверке, потому что версии остались прежними.', 'A recreated HelmRelease fails on the same check, because the versions are unchanged.')],
      [bi('Подождать, пока узлы группы обновятся до `v1.35`, а сообщение об ошибке уйдёт само собой', 'Wait until the node group’s nodes update to `v1.35` and the error message goes away by itself'), bi('Узлы не обновляются, MachineDeployment остался на `v1.34.9`, и сам этот отказ не пройдёт.', 'The nodes are not updating, the MachineDeployment stayed on `v1.34.9`, and the refusal will not go away on its own.')],
    ),
    ['cozy.pool-version-check'],
  ),
  {
    id: 'cozy.q.c2-m9f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку то, что платформа Cozystack 1.8.0 показала при обновлении группы `front-workers` из одного узла.', 'Put in order what Cozystack 1.8.0 showed while upgrading the one-node node group `front-workers`.'),
    steps: [
      { id: 'new', text: bi('новая машина на `v1.35.6` создаётся, старый узел работает', 'a new machine on `v1.35.6` is created while the old node runs') },
      { id: 'ready', text: bi('узел новой машины становится Ready', 'the new machine’s node becomes Ready') },
      { id: 'cordon', text: bi('старый узел получает `SchedulingDisabled`, его машина удаляется', 'the old node gets `SchedulingDisabled`, its machine is deleted') },
      { id: 'done', text: bi('в кластере остаётся один узел на `v1.35.6`', 'one node on `v1.35.6` remains in the cluster') },
    ],
    explain: bi('С `maxSurge: 1` и `maxUnavailable: 0` замена входит в кластер раньше, чем уходит старый узел, поэтому в кластере всё время есть хотя бы один готовый рабочий узел.', 'With `maxSurge: 1` and `maxUnavailable: 0` the replacement joins the cluster before the old node leaves, so the number of ready workers never drops to zero.'),
    concepts: ['cozy.surge-rollout'],
  },
  {
    id: 'cozy.q.c2-m9f-match',
    kind: 'match',
    prompt: bi('Сопоставьте поле KubernetesNodes с тем, что оно делает.', 'Match each KubernetesNodes field with what it does.'),
    pairs: [
      { id: 'max', left: bi('`maxReplicas: 0`', '`maxReplicas: 0`'), right: bi('ставит группу на паузу и сводит её машины к нулю', 'pauses the node group and scales its machines to zero') },
      { id: 'roles', left: bi('`roles: [ingress-nginx]`', '`roles: [ingress-nginx]`'), right: bi('помечает узлы, на которых работает ingress клиента', 'labels the nodes on which the customer’s ingress runs') },
      { id: 'gpus', left: bi('`gpus`', '`gpus`'), right: bi('отдаёт машинам группы устройства GPU по имени', 'gives the node group’s machines GPU devices by name') },
      { id: 'unavail', left: bi('`maxUnavailable: 1`', '`maxUnavailable: 1`'), right: bi('разрешает обновлению убрать узел до готовности замены', 'lets a rollout remove a node before its replacement is ready') },
    ],
    explain: bi('Обращения о группах узлов почти всегда объясняются одним из этих полей, и его видно в описании группы без входа в кластер клиента.', 'Tickets about node groups are almost always explained by one of these fields, and it is visible in the node group’s description without entering the customer’s cluster.'),
    concepts: ['cozy.kubernetes-nodes'],
  },
  {
    id: 'cozy.q.c2-m9f-fill',
    kind: 'fill-command',
    prompt: bi('Допишите команду, которая переводит кластер `front` клиента Nordline на Kubernetes 1.35.', 'Complete the command that moves Nordline’s cluster `front` to Kubernetes 1.35.'),
    template: `kubectl patch kubernetes -n tenant-vellum-nordline front --type merge -p '{"spec":{"version":"___"}}'`,
    answers: ['v1.35'],
    misconceptions: [
      { match: '^\\s*v1\\.35\\.\\d+', why: bi('Полную версию схема чарта отклоняет. Поле ждёт минорную версию, а номер исправления подставляет чарт.', 'The chart schema refuses a full version. The field expects a minor version, and the chart supplies the patch number.') },
      { match: '^\\s*1\\.35', why: bi('Значение пишется с буквой `v`, как в списке разрешённых версий.', 'The value is written with the letter `v`, as in the list of allowed versions.') },
    ],
    explain: bi('Через полминуты KamajiControlPlane покажет `v1.35.6`, и тогда можно менять версию групп узлов.', 'Half a minute later the KamajiControlPlane shows `v1.35.6`, and then the node groups’ versions can be changed.'),
    concepts: ['cozy.minor-version'],
  },
  {
    id: 'cozy.q.c2-m9f-signs',
    kind: 'multi',
    prompt: bi('Какие утверждения о кластере клиента в Cozystack 1.8.0 верны?', 'Which statements about a customer’s cluster in Cozystack 1.8.0 are true?'),
    options: [
      { id: 'cp', text: bi('его control plane работает подами в кластере платформы', 'its control plane runs as pods in the platform cluster'), correct: true, why: bi('Control plane запускает Kamaji в пространстве имён тенанта.', 'Kamaji runs the control plane in the tenant’s namespace.') },
      { id: 'onefile', text: bi('группа без поля `version`, заказанная одним файлом с кластером `v1.34`, может получить `v1.35.6`', 'a node group without the `version` field, ordered in one file with a `v1.34` cluster, can get `v1.35.6`'), correct: true, why: bi('Проверка чарта пропускается, пока control plane не создан.', 'The chart’s check is skipped while the control plane has not been created.') },
      { id: 'room', text: bi('обновлению группы нужно место в квоте ещё на одну машину', 'a node group upgrade needs room in the quota for one more machine'), correct: true, why: bi('Замена создаётся сверх нужного числа машин.', 'The replacement is created on top of the needed number of machines.') },
      { id: 'appver', text: bi('столбец VERSION приложения `Kubernetes` показывает версию Kubernetes', 'the VERSION column of the `Kubernetes` application shows the Kubernetes version'), why: bi('Он показывает сборку чарта, а версию видно у KamajiControlPlane.', 'It shows the chart build, while the version is visible on the KamajiControlPlane.') },
      { id: 'admin', text: bi('уровень `admin` тенанта может менять группы узлов', 'the tenant’s `admin` level can change node groups'), why: bi('Группы узлов заказывает и меняет только `super-admin`.', 'Only `super-admin` orders and changes node groups.') },
    ],
    concepts: ['cozy.cluster-fleet', 'cozy.pool-version-check', 'cozy.surge-rollout'],
  },
  mcq(
    'cozy.q.c2-m9f-gpu',
    bi('Клиент с единственной машиной GPU в группе просит обновить кластер. О чём его предупредить?', 'A customer with a single GPU machine in its node group asks for a cluster upgrade. What do you warn it about?'),
    options(
      [bi('На время обновления группы кластер останется без GPU', 'During the node group upgrade the cluster will be without a GPU'), bi('У группы с GPU `maxUnavailable` равен единице: старая машина уходит раньше, чем готова новая, потому что новой нужен тот же GPU.', 'A GPU node group has `maxUnavailable` at one: the old machine leaves before the new one is ready, because the new one needs the same GPU.')],
      [bi('Обновление требует второй карты GPU на всё время замены узла', 'The upgrade needs a second GPU card for the whole node replacement'), bi('Второй карты как раз нет, поэтому группа с GPU обновляется без запаса.', 'Because there is no second card, a GPU node group upgrades without a surge.')],
      [bi('GPU-группы не обновляются, их пересоздают вручную', 'GPU node groups are not upgraded, they are recreated by hand'), bi('Группа обновляется сменой `version`, как любая другая, только с `maxUnavailable: 1`.', 'The node group upgrades by changing `version`, like any other, only with `maxUnavailable: 1`.')],
    ),
    ['cozy.kubernetes-nodes', 'cozy.surge-rollout'],
  ),
  mcq(
    'cozy.q.c2-m9f-skip',
    bi('Кластер `reports` клиента работает на `v1.32`, и клиент просит сразу `v1.35`. Как платформенная команда проводит обновление?', 'A customer’s cluster `reports` runs `v1.32`, and the customer asks for `v1.35` right away. How does the platform team carry out the upgrade?'),
    options(
      [bi('Тремя шагами через `v1.33` и `v1.34`, на каждом дожидаясь готовности кластера и обновляя вслед за ним группы', 'In three steps through `v1.33` and `v1.34`, at each one waiting for the cluster to be ready and upgrading the node groups after it'), bi('API-сервер Kubernetes обновляют на одну минорную версию за раз, а чарт 1.8.0 пропуск версий не проверяет, поэтому за порядком следит платформенная команда. Группы идут следом, чтобы их отставание не копилось.', 'The Kubernetes API server is upgraded one minor version at a time, and the 1.8.0 chart does not check for a skipped version, so the team keeps the order. The node groups follow so that their lag does not pile up.')],
      [bi('Одной правкой `version: v1.35`, потому что чарт сам проведёт кластер через промежуточные версии', 'With one edit, `version: v1.35`, because the chart walks the cluster through the versions in between'), bi('Чарт ничего такого не делает и пропуск версий не проверяет, поэтому за порядком следит команда.', 'The chart does nothing of the kind and does not check for a skipped version, so the team watches the order.')],
      [bi('Сначала переводит группы на `v1.35`, чтобы узлы были готовы заранее', 'First moves the node groups to `v1.35` so that the nodes are ready in advance'), bi('Чарт группы откажет, потому что группа обгонит control plane.', 'The node group’s chart refuses, because the node group would lead the control plane.')],
    ),
    ['cozy.minor-version', 'cozy.pool-version-check'],
  ),
];

export const m9Final: Lesson = {
  id: `${BLOCK}.m9-final`,
  block: BLOCK,
  title: finalTitle(9),
  summary: bi('Тест модуля проверяет, где работают части кластера клиента, как читать его версии, в каком порядке обновлять кластер и группы, как заменяются узлы и что делают поля групп узлов.', 'The module quiz checks where the parts of a customer’s cluster run, how to read its versions, in which order to upgrade the cluster and its node groups, how nodes are replaced and what node group fields do.'),
  introduces: [],
  uses: ['cozy.cluster-fleet', 'cozy.minor-version', 'cozy.pool-version-check', 'cozy.surge-rollout', 'cozy.hami', 'cozy.kubernetes-nodes'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([OPS.k8sValues, OPS.nodesValues, OPS.nodesHelpers, OPS.nodesGroup]),
  sections: [
    text(
      'recap',
      'В этом модуле вы обслуживали парк кластеров клиентов. Control plane и etcd каждого кластера работают в кластере платформы, а рабочие узлы — машины KubeVirt, и версии этих частей видны у KamajiControlPlane и MachineDeployment. Поле `version` принимает только минорную версию. Сначала обновляют кластер, по одной минорной версии за шаг, потом каждую группу, и чарт не пускает группу вперёд control plane, кроме случая, когда группу заказали одним файлом с кластером и без явной версии; отставание групп больше чем на три минорные версии чарт не проверяет. Узлы заменяются по одному, с запасом в одну машину, группа с GPU удаляет одну старую машину, не дожидаясь замены, а старый узел уходит только после освобождения, которое может задержать PodDisruptionBudget клиента.',
      'In this module you ran the fleet of customers’ clusters. The control plane and etcd of each cluster run in the platform cluster, the worker nodes are KubeVirt machines, and the versions of these parts are visible on the KamajiControlPlane and MachineDeployment. The `version` field takes only a minor version. The cluster is upgraded first, one minor version per step, then each node group, and the chart does not let a node group get ahead of the control plane, except when the node group was ordered in one file with the cluster and without an explicit version; the chart does not catch node groups lagging by more than three minor versions. Nodes roll with a surge of one machine, a GPU node group lets one old machine go without waiting for its replacement, and an old node leaves only after it is drained, which a customer PodDisruptionBudget can hold up.',
      'review',
    ),
    moduleQuiz(9, M9_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Прежде чем идти дальше, посмотрите на парк своей платформы. Какие кластеры отстали по версии, и у каких групп версия не совпадает с control plane? Хватит ли квоты клиентов на лишнюю машину при обновлении? В следующем модуле вы займётесь машинами клиентов: будете переносить их между узлами и освобождать узел для обслуживания.',
      'Before you go on, look at the fleet of your own platform. Which clusters lag behind in version, and which node groups have a version that does not match their control plane? Is there enough customer quota for the extra machine during an upgrade? In the next module you will work with customers’ machines: you will move them between nodes and free a node for maintenance.',
      'review',
    ),
  ],
};
