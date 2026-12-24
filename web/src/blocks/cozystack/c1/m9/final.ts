// Module 9, the final lesson: a recap and the module test (the order of
// getting a working cluster, symptoms matched with their causes, a bug hunt
// in a node group manifest, the `kubectl get nodes` output of a group after a
// machine went down, what the tenant quota pays for, and the field that keeps
// three machines in a group). Facts as in the lessons: packages/apps/kubernetes
// and packages/apps/kubernetes-nodes of v1.8.0, golden 09-access-levels.txt.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { S, finalTitle, lesson, mcq, moduleQuiz, options, src, text } from './shared';

export const M9_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m9f-order',
    kind: 'order',
    prompt: bi('Расставьте по порядку шаги, которые проходит команда от пустого тенанта до первой команды kubectl в своём кластере front.', 'Arrange in order the steps a team goes through from an empty tenant to the first kubectl command in its own front cluster.'),
    steps: [
      { id: 'app', text: bi('заказать приложение Kubernetes `front`', 'order the Kubernetes application `front`') },
      { id: 'group', text: bi('заказать группу узлов `front-workers` с полем `cluster: front`', 'order the node group `front-workers` with the `cluster: front` field') },
      { id: 'ready', text: bi('дождаться, пока control plane и узлы станут Ready', 'wait until the control plane and the nodes are Ready') },
      { id: 'secret', text: bi('прочитать `super-admin.conf` из `kubernetes-front-admin-kubeconfig` через `tenantsecrets`', 'read `super-admin.conf` from `kubernetes-front-admin-kubeconfig` through `tenantsecrets`') },
      { id: 'nodes', text: bi('выполнить `kubectl --kubeconfig front.kubeconfig get nodes`', 'run `kubectl --kubeconfig front.kubeconfig get nodes`') },
    ],
    explain: bi('Без группы узлов у кластера нет рабочих узлов, а kubeconfig появляется, когда готов control plane; поэтому оба заказа идут первыми, а вызовы kubectl в кластере — последними.', 'Without a node group the cluster has no workers, and the kubeconfig appears once the control plane is ready; so both orders come first and the commands in the cluster come last.'),
    concepts: ['cozy.kubernetes-nodes', 'cozy.cluster-kubeconfig'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-m9f-symptom',
    kind: 'match',
    prompt: bi('Сопоставьте то, что увидела команда, с причиной.', 'Match what the team saw with its cause.'),
    pairs: [
      { id: 'nonodes', left: bi('`kubectl get nodes` в кластере front печатает `No resources found`', '`kubectl get nodes` in the front cluster prints `No resources found`'), right: bi('для кластера не заказана ни одна группа узлов', 'no node group has been ordered for the cluster') },
      { id: 'name', left: bi('группа узлов не Ready, в условии сообщение `must start with "kubernetes-nodes-front-"`', 'the node group is not Ready, and its condition says `must start with "kubernetes-nodes-front-"`'), right: bi('имя группы не начинается с имени кластера', 'the group’s name does not start with the cluster’s name') },
      { id: 'forbidden', left: bi('`kubectl logs` отвечает `Forbidden`', '`kubectl logs` responds `Forbidden`'), right: bi('вызов kubectl ушёл в кластер платформы, а не в кластер front', 'the command went to the platform cluster, not to the front cluster') },
      { id: 'pending', left: bi('новые поды `web` в Pending, а машин в группе уже `maxReplicas`', 'new pods of `web` are Pending, and the group already has `maxReplicas` machines'), right: bi('cluster-autoscaler упёрся в верхнюю границу группы', 'the cluster autoscaler hit the group’s upper bound') },
    ],
    explain: bi('Каждый симптом указывает на своё место: на заказы в тенанте, на чарт группы, на выбранный контекст kubectl или на границы группы.', 'Each symptom points to its own place: the orders in the tenant, the group’s chart, the selected kubectl context, or the group’s bounds.'),
    concepts: ['cozy.kubernetes-nodes', 'cozy.cluster-autoscaler', 'cozy.cluster-kubeconfig'],
  },
  {
    id: 'cozy.q.c1-m9f-bug',
    kind: 'bugfind',
    prompt: bi('Команда хочет, чтобы фронтенд продолжал работать при отказе машины, и заказала для кластера front эту группу узлов. Через неделю единственная машина выключилась, и сайт не отвечал, пока KubeVirt не запустил её снова. Найдите строку, из-за которой сервис при отказе остановился.', 'The team wants the frontend to survive a machine failure and ordered this node group for the front cluster. A week later the only machine went down, and the site did not respond until KubeVirt started it again. Find the line that kept the service from surviving the failure.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: front-workers
  namespace: tenant-academy
spec:
  cluster: front
  minReplicas: 1
  maxReplicas: 3
  instanceType: u1.medium`,
    bug: [8],
    why: {
      8: bi('С `minReplicas: 1` cluster-autoscaler может оставить в группе одну машину, а MachineHealthCheck в группе из одной машины не срабатывает: 50% от одной машины округляется до нуля. Сервису, который должен работать и при отказе машины, нужно не меньше двух.', 'With `minReplicas: 1` the cluster autoscaler may keep one machine in the group, and the MachineHealthCheck does not act in a group of one: 50% of one machine rounds down to zero. A service that survives a machine failure needs at least two.'),
      4: bi('Здесь всё верно, потому что имя `front-workers` начинается с имени кластера, как требует чарт.', 'This line is right: the name `front-workers` starts with the cluster’s name, as the chart requires.'),
      9: bi('Здесь всё верно: верхняя граница не мешает оставить две машины и оставляет cluster-autoscaler место для третьей.', 'This line is right: the upper bound does not prevent keeping two machines and leaves the cluster autoscaler room for a third.'),
      10: bi('Здесь всё верно: размер машины не влияет на то, продолжит ли сервис работать при отказе одной из них.', 'This line is right: the machine size does not decide whether the service survives the loss of one machine.'),
    },
    concepts: ['cozy.machine-health-check', 'cozy.cluster-autoscaler'],
  },
  mcq(
    'cozy.q.c1-m9f-nodes',
    bi(
      'Через минуту после того, как выключилась одна из машин группы, разработчик видит в своём кластере такой вывод:\n\n```\n$ kubectl --kubeconfig front.kubeconfig get nodes\nNAME                                   STATUS     ROLES    AGE   VERSION\nkubernetes-front-workers-7b9f6-k2x4q   NotReady   <none>   25m   v1.35.6\nkubernetes-front-workers-7b9f6-p8m3z   Ready      <none>   25m   v1.35.6\n```\n\nВ группе две машины, у Deployment `web` два пода, по одному на узле. Что произойдёт дальше, если машина сама не вернётся?',
      'A minute after one of the group’s machines went down, a developer sees this output in their cluster:\n\n```\n$ kubectl --kubeconfig front.kubeconfig get nodes\nNAME                                   STATUS     ROLES    AGE   VERSION\nkubernetes-front-workers-7b9f6-k2x4q   NotReady   <none>   25m   v1.35.6\nkubernetes-front-workers-7b9f6-p8m3z   Ready      <none>   25m   v1.35.6\n```\n\nThe group has two machines, and the `web` Deployment has two pods, one on each node. What happens next if the machine does not come back by itself?',
    ),
    options(
      [bi('Через несколько минут под `web` появится на втором узле, а машину заменит MachineHealthCheck', 'In a few minutes a pod of `web` appears on the second node, and the MachineHealthCheck replaces the machine'), bi('Это два независимых механизма восстановления: поды заменяет Deployment кластера front, а машину — Cluster API по проверке группы, ведь 50% от двух машин — одна. Пока замены нет, запросы обслуживает под на втором узле.', 'These are two independent recovery mechanisms: the Deployment of the front cluster replaces the pod, and Cluster API replaces the machine through the group’s check, since 50% of two machines is one. Until the replacement arrives, the pod on the second node serves the requests.')],
      [bi('Ничего не произойдёт, потому что группа из двух машин не запускает замену', 'Nothing happens, because a group of two machines starts no replacement'), bi('Не запускает замену группа из одной машины; в группе из двух порог равен одной машине, и её заменят.', 'It is a group of one machine that starts no replacement; in a group of two the threshold is one machine, and it is replaced.')],
      [bi('Платформа перенесёт под `web` живой миграцией вместе с машиной', 'The platform moves the pod of `web` by live migration together with the machine'), bi('Выключенную машину нельзя перенести живой миграцией, а поды кластера front платформа не видит.', 'A machine that is down cannot be live-migrated, and the platform does not see the pods of the front cluster.')],
    ),
    ['cozy.machine-health-check'],
  ),
  {
    id: 'cozy.q.c1-m9f-quota',
    kind: 'multi',
    prompt: bi('Квота тенанта academy почти исчерпана. Какие изменения освободят в ней процессор?', 'The quota of the academy tenant is almost used up. Which changes free CPU in it?'),
    options: [
      { id: 'cp', text: bi('поставить `controlPlane.replicas: 1` у кластера front', 'set `controlPlane.replicas: 1` on the front cluster'), correct: true, why: bi('Один экземпляр control plane освобождает около 3,7 процессора, но API-сервер кластера тогда зависит от одного узла платформы.', 'Dropping one control plane instance frees about 3.7 CPUs, but the cluster’s API server then depends on one platform node.') },
      { id: 'max', text: bi('уменьшить `maxReplicas` группы, в которой машин меньше этой границы', 'lower `maxReplicas` of a group that has fewer machines than that bound'), why: bi('Верхняя граница квоту не резервирует, потому что квоту занимают только машины, которые уже работают.', 'The upper bound reserves no quota: only machines that already run take it up.') },
      { id: 'smaller', text: bi('перевести машины группы с `u1.large` на `u1.medium`', 'move the group’s machines from `u1.large` to `u1.medium`'), correct: true, why: bi('У машины `u1.medium` один процессор, у `u1.large` два, а квоту каждая машина занимает по своему размеру.', 'A `u1.medium` machine has one CPU and a `u1.large` two, and each machine takes quota by its size.') },
      { id: 'pods', text: bi('уменьшить Deployment `web` в кластере front до одного пода, когда в группе с `minReplicas: 2` работают две машины', 'scale the `web` Deployment in the front cluster down to one pod while the group with `minReplicas: 2` runs two machines'), why: bi('Поды внутри кластера квоту тенанта не занимают. Освободить её может только машина, которую cluster-autoscaler уберёт с опустевшего узла, а ниже `minReplicas` он группу не уменьшит.', 'Pods inside the cluster take no tenant quota. Only a machine the cluster autoscaler removes from an emptied node can free it, and it does not shrink the group below `minReplicas`.') },
    ],
    concepts: ['cozy.tenant-quota', 'cozy.kubernetes-nodes'],
  } as QuizItem,
  {
    id: 'cozy.q.c1-m9f-fill',
    kind: 'fill-command',
    prompt: bi('Перед распродажей команда хочет, чтобы в группе `front-workers` всегда было не меньше трёх машин. Допишите команду.', 'Before a sale the team wants the `front-workers` group to always have at least three machines. Complete the command.'),
    template: `kubectl patch kubernetesnodes front-workers -n tenant-academy --type merge -p '{"spec":{"___":3}}'`,
    answers: ['minReplicas'],
    misconceptions: [
      { match: '^maxReplicas$', why: bi('Верхняя граница только разрешает третью машину, а добавит её cluster-autoscaler лишь тогда, когда подам не хватит места.', 'The upper bound only allows a third machine, and the cluster autoscaler adds it only when pods run out of room.') },
      { match: '^replicas$', why: bi('Поля `replicas` у группы нет, потому что число машин выбирает cluster-autoscaler между `minReplicas` и `maxReplicas`.', 'A group has no `replicas` field: the cluster autoscaler picks the number of machines between `minReplicas` and `maxReplicas`.') },
    ],
    concepts: ['cozy.cluster-autoscaler'],
  } as QuizItem,
];

export const m9Final = lesson({
  slug: 'm9-final',
  title: finalTitle(9),
  summary: bi('Тест модуля проверяет, как вместе работают кластер тенанта, его группы узлов, kubeconfig из `tenantsecrets` и квота тенанта, которую кластер делит с остальными приложениями.', 'The module quiz checks how the tenant cluster, its node groups, the kubeconfig from `tenantsecrets` and the tenant quota the cluster shares with other applications work together.'),
  introduces: [],
  uses: ['cozy.tenant-kubernetes', 'cozy.kubernetes-nodes', 'cozy.cluster-kubeconfig', 'cozy.machine-health-check', 'cozy.cluster-addons', 'cozy.cluster-autoscaler', 'cozy.tenant-quota', 'cozy.kamaji', 'cozy.cluster-api'],
  minutes: 15,
  sources: src([S.kubernetesApp, S.kubernetesReadme, S.nodesReadme, S.nodesValues, S.capiMhc]),
  sections: [
    text(
      'recap',
      'В этом модуле команда «Заказы» получила свой кластер Kubernetes. Он собран из двух приложений каталога: `kubernetes` даёт control plane подами Kamaji и отдельный etcd в пространстве имён тенанта, а группа узлов KubernetesNodes с именем `<кластер>-<группа>` даёт рабочие узлы виртуальными машинами Cluster API. Платформа отвечает за то, на чём кластер работает, и заменяет машины, узлы которых перестали отвечать, а команда отвечает за всё внутри и работает там администратором с kubeconfig из `tenantsecrets`. Размер группы задают границами `minReplicas` и `maxReplicas`, а квоту тенанта занимают control plane, etcd, служебные поды кластера, машины и тома, которые заказывает кластер, но не процессор и память подов команды; кластер с двумя машинами берёт около 17 процессоров. В следующем модуле вы опубликуете фронтенд из этого кластера наружу.',
      'In this module the Orders team got a Kubernetes cluster of its own. It is put together from two catalog applications: `kubernetes` gives the control plane as Kamaji pods and a separate etcd in the tenant’s namespace, and a KubernetesNodes node group named `<cluster>-<group>` gives the worker nodes as Cluster API virtual machines. The platform is responsible for what the cluster runs on and replaces machines whose nodes stopped responding, while the team is responsible for everything inside and works there as an administrator with the kubeconfig from `tenantsecrets`. A group’s size is set with the bounds `minReplicas` and `maxReplicas`, and the tenant quota is taken by the control plane, etcd, the cluster’s system pods, the machines and the volumes the cluster orders, but not by the CPU and memory of the team’s pods; a cluster with two machines takes about 17 CPUs. In the next module you will publish the frontend from this cluster.',
      'review',
    ),
    moduleQuiz(9, M9_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Перенесите это на свою работу. Подумайте о сервисе своей команды, которому нужен собственный кластер Kubernetes, и запишите, какие операторы или контроллеры ему нужны и почему приложений каталога не хватит, сколько машин понадобится в группе узлов при обычной и при пиковой нагрузке и поместится ли это вместе с подами control plane в квоту тенанта. Если не поместится, этот расчёт и станет вашей заявкой платформенной команде.',
      'Now apply this to your own work. Think of a service of your team that needs a Kubernetes cluster of its own, and write down which operators or controllers it needs and why catalog applications will not do, how many machines the node group needs under normal and peak load, and whether that fits into the tenant quota together with the control plane pods. If it does not fit, this calculation becomes your request to the platform team.',
      'exit',
    ),
  ],
});
