// Module 9, lesson 2 «Версии и обновления». The allowed minors of 1.8.0 and
// their patch versions (packages/apps/kubernetes/values.yaml:73–81,
// files/versions.yaml); a full version accepted by the API and refused by the
// chart schema, the cluster staying on its version (stand-c2-2026-12-24/04);
// the order: the cluster first, then each pool, the pool check refusing a pool
// ahead of its control plane (kubernetes-nodes/templates/_helpers.tpl:248–278;
// 04); the control plane on Kamaji v1.34.9 → v1.35.6 in about 30 s (04); the
// pool rolled with maxSurge 1 and maxUnavailable 0 (nodegroup.yaml:1122–1144):
// the new machine at once, its node Ready after about 3.5 minutes, the old
// node cordoned only then, about 4 minutes, never zero Ready workers (04); a
// rollout short of room stalling with the new Machine Pending
// (kubernetes-nodes/values.yaml:95); the trap of one file: the pool without
// version took the chart default v1.35 because the check is skipped while the
// KamajiControlPlane does not exist (04); pools need super-admin
// (live-2026-12-17/claim4-kubernetesnodes-access.txt).
// On the reference platform c2rec was Vellum, and the cluster was ordered in
// its tenant kube.
// Version skew: a kubelet may be up to three minors older than the API server
// and never newer, and kube-apiserver is upgraded from one minor to the next
// (kubernetes.io version-skew-policy). The 1.8.0 charts check neither the
// lag nor a skipped minor: kubernetes-nodes.assertParentVersion refuses only a
// pool ahead («lagging the control plane is supported (up to n-3 upstream)»,
// _helpers.tpl:247–276), and packages/apps/kubernetes has no such check. The
// MachineDeployment gets no nodeDrainTimeout (nodegroup.yaml:1122–1143), and
// Cluster API's default 0 waits for the drain of the old node without a limit,
// so a customer PodDisruptionBudget with no allowed disruption holds a rollout.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, mcq, options, quiz, src, summary, text } from '../shared';
import { OPS } from '../sources-ops';

export const VERSIONS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-ver-order',
    bi('Nordline просит перевести кластер `front` и его группу `front-workers` с `v1.34` на `v1.35`. С чего начать?', 'Nordline asks to move the cluster `front` and its node group `front-workers` from `v1.34` to `v1.35`. Where do you start?'),
    options(
      [bi('Сменить `version` у приложения `Kubernetes`, дождаться control plane на `v1.35.6`, потом сменить версию группы', 'Change `version` on the `Kubernetes` application, wait for the control plane on `v1.35.6`, then change the node group’s version'), bi('Рабочий узел может отставать от API-сервера, но не обгонять его, поэтому сначала обновляют control plane, а потом каждую группу.', 'A worker may lag behind the API server but not lead it, so the control plane is upgraded first and then each node group.')],
      [bi('Сменить версию группы, чтобы новые узлы были готовы заранее', 'Change the node group’s version so that the new nodes are ready in advance'), bi('Чарт группы откажет: версия группы обгонит control plane, HelmRelease группы станет `Ready=False`, и узлы останутся прежними.', 'The node group’s chart refuses: the node group’s version would lead the control plane, the node group’s HelmRelease goes `Ready=False`, and the nodes stay as they were.')],
      [bi('Сменить обе версии одной командой, чтобы не было периода разных версий', 'Change both versions in one command, so that there is no period of different versions'), bi('Проверка группы смотрит на текущую версию control plane, а тот ещё на `v1.34.9`, поэтому группа получит отказ.', 'The node group check looks at the current control plane version, which is still `v1.34.9`, so the node group is refused.')],
    ),
    ['cozy.pool-version-check'],
  ),
  mcq(
    'cozy.q.c2-ver-full',
    bi('Администратор Nordline записал в кластер `version: v1.35.6`, и через полминуты приложение `front` стало `Ready=False`. Что с кластером?', 'Nordline’s administrator wrote `version: v1.35.6` into the cluster, and half a minute later the application `front` went `Ready=False`. What is the state of the cluster?'),
    options(
      [bi('Он работает на прежней версии, а HelmRelease не прошёл проверку по схеме чарта', 'It runs its former version, and the HelmRelease failed on the chart schema'), bi('Поле ждёт минорную версию из списка `v1.35`, `v1.34`, `v1.33`, `v1.32`, `v1.31`. API-сервер принял заказ, но Helm отклонил значения по схеме, и control plane остался как был.', 'The field expects a minor version from the list `v1.35`, `v1.34`, `v1.33`, `v1.32`, `v1.31`. The API server accepted the order, but Helm refused on the schema, and the control plane stayed as it was.')],
      [bi('Control plane остановлен, потому что версия неверная', 'The control plane is stopped because the version is wrong'), bi('Отказ Helm ничего не меняет в работающем кластере: KamajiControlPlane остался готов на своей версии.', 'A Helm refusal changes nothing in the running cluster: the KamajiControlPlane stayed ready on its version.')],
      [bi('API-сервер не принял заказ с этой версией, и поле `version` осталось прежним', 'The API server refused the order with this version, and `version` stayed the same'), bi('API-сервер принял заказ, и в `version` теперь записано `v1.35.6`. Отказ пришёл позже, от Helm.', 'The API server accepted the order, and `version` now holds `v1.35.6`. The refusal came later, from Helm.')],
    ),
    ['cozy.minor-version'],
  ),
  mcq(
    'cozy.q.c2-ver-onefile',
    bi('Клиент заказал одним файлом кластер `v1.34` и группу узлов без поля `version`. Что покажет `kubectl get kamajicontrolplane,machinedeployment` через минуту?', 'A customer ordered in one file a `v1.34` cluster and a node group without the `version` field. What does `kubectl get kamajicontrolplane,machinedeployment` show a minute later?'),
    options(
      [bi('Control plane на `v1.34.9`, а MachineDeployment группы на `v1.35.6`', 'The control plane on `v1.34.9` and the node group’s MachineDeployment on `v1.35.6`'), bi('Группа без версии берёт значение по умолчанию `v1.35`, а проверка чарта пропускается, пока KamajiControlPlane не создан. Так группа обгоняет свой кластер.', 'A node group without a version takes the default `v1.35`, and the chart’s check is skipped while the KamajiControlPlane has not been created. That is how the node group leads its cluster.')],
      [bi('Обе версии `v1.34.9`, потому что группа без поля `version` берёт версию кластера', 'Both on `v1.34.9`, because a node group without a `version` field takes the cluster’s version'), bi('Группа не наследует версию кластера: у неё своё поле со своим значением по умолчанию.', 'The node group does not inherit the cluster’s version: it has its own field with its own default.')],
      [bi('Отказ чарта группы, потому что группа обгоняет кластер', 'A refusal of the node group’s chart, because the node group leads the cluster'), bi('Проверке не с чем сравнивать, пока control plane не создан, поэтому отказа нет.', 'The check has nothing to compare with until the control plane is created, so there is no refusal.')],
    ),
    ['cozy.pool-version-check', 'cozy.minor-version'],
  ),
  mcq(
    'cozy.q.c2-ver-cp',
    bi('Через 16\u00a0секунд после смены версии кластера `front` строка наблюдения показывает `kcp=v1.35.6 init=true ready=true app=Unknown api=v1.34.9`. Можно ли уже менять версию группы узлов?', 'Sixteen seconds after the version of the cluster `front` was changed, the watch line shows `kcp=v1.35.6 init=true ready=true app=Unknown api=v1.34.9`. Can the node group’s version be changed already?'),
    options(
      [bi('Нет, API-сервер ещё отвечает прежней версией, и ждут строки с `app=True` и `api=v1.35.6`', 'No, the API server still answers with the old version: wait for a line with `app=True` and `api=v1.35.6`'), bi('KamajiControlPlane уже записал новую версию, но поды API-сервера ещё заменяются. Шаг закончен, когда приложение готово и API-сервер отвечает новой версией; на платформе Cozystack 1.8.0 это случилось через 31\u00a0секунду.', 'The KamajiControlPlane already holds the new version, but the API server pods are still being replaced. The step is over when the application is ready and the API server answers with the new version; on Cozystack 1.8.0 that happened after 31 seconds.')],
      [bi('Да, KamajiControlPlane уже на `v1.35.6` и готов', 'Yes, the KamajiControlPlane is already on `v1.35.6` and ready'), bi('Версия KamajiControlPlane говорит о заказе, а не о работающих подах: API-сервер ещё отвечает `v1.34.9`.', 'The KamajiControlPlane’s version reflects the order, not the running pods: the API server still answers `v1.34.9`.')],
      [bi('Нет, control plane сломан, потому что приложение в состоянии Unknown', 'No, the control plane is broken, because the application is Unknown'), bi('Unknown здесь значит, что обновление идёт, а не что кластер сломан: через пятнадцать секунд приложение было готово.', 'Unknown here means the upgrade is under way, not that the cluster is broken: fifteen seconds later the application was ready.')],
    ),
    ['cozy.minor-version', 'cozy.kamaji'],
  ),
  mcq(
    'cozy.q.c2-ver-stuck',
    bi('Обновление группы `front-workers` идёт уже час: новая машина работает, её узел Ready, а старый узел стоит в состоянии `Ready,SchedulingDisabled` и не удаляется. Где искать причину?', 'The rollout of the node group `front-workers` has been running for an hour: the new machine runs and its node is Ready, while the old node stays `Ready,SchedulingDisabled` and is not deleted. Where do you look for the cause?'),
    options(
      [bi('В бюджетах PodDisruptionBudget и событиях вытеснения в кластере клиента (`kubectl get pdb -A`)', 'In the PodDisruptionBudgets and eviction events of the customer’s cluster (`kubectl get pdb -A`)'), bi('Перед удалением Cluster API освобождает старый узел внутри кластера клиента, а чарт не задаёт MachineDeployment `nodeDrainTimeout`, поэтому бюджет PodDisruptionBudget клиента, который не разрешает вытеснить ни одного пода, задерживает узел сколько угодно. Это решают с клиентом.', 'Before deleting it, Cluster API drains the old node inside the customer’s cluster, and the chart sets no `nodeDrainTimeout` on the MachineDeployment, so a customer PodDisruptionBudget with no allowed disruption holds the node indefinitely. This is settled with the customer.')],
      [bi('В квоте тенанта, где новой машине не хватило места', 'In the tenant’s quota, where the new machine lacked room'), bi('Новая машина уже работает, значит, место для неё нашлось. Нехватка места оставила бы её в Pending.', 'The new machine already runs, so room for it was found. A lack of room would have left it Pending.')],
      [bi('В HelmRelease группы, где чарт отказал, потому что группа обогнала control plane', 'In the node group’s HelmRelease, where the chart refused because the node group got ahead of the control plane'), bi('При таком отказе ни одна машина не пересоздаётся, а здесь новая машина уже создана и готова.', 'With such a refusal no machine is recreated, while here the new machine has been created and is ready.')],
    ),
    ['cozy.surge-rollout', 'cozy.cluster-api'],
  ),
];

/** stand-c2-2026-12-24/04: the pool raised before the cluster; names replaced with the course's: tenant-c2rec-kube → tenant-vellum-nordline. */
const AHEAD = `$ kubectl patch kubernetesnodes -n tenant-vellum-nordline front-workers --type merge -p '{"spec":{"version":"v1.35"}}'
kubernetesnodes.apps.cozystack.io/front-workers patched

$ sleep 45; kubectl get kubernetesnodes -n tenant-vellum-nordline front-workers; kubectl get hr -n tenant-vellum-nordline kubernetes-nodes-front-workers 2>/dev/null || kubectl get hr -n tenant-vellum-nordline | grep -i worker
NAME            READY   WORKLOADS   AGE     VERSION
front-workers   False   True        7m59s   56441c085b4a
NAME                             AGE     READY   STATUS
kubernetes-nodes-front-workers   7m59s   False   Helm upgrade failed for release tenant-vellum-nordline/kubernetes-nodes-front-workers with chart kubernetes-nodes@0.0.0+56441c085b4a: execution error at (kubernetes-nodes/templates/nodegroup.yaml:28:4): kubernetes-nodes: pool version "v1.35" is ahead of parent cluster "kubernetes-front" version "v1.34.9" — a worker kubelet may not run ahead of the apiserver. A worker minor may lag the control plane (rolling upgrade) but not lead it; set .version to at most the parent Kubernetes CR's minor.

$ kubectl get machinedeployment -n tenant-vellum-nordline
NAME                       CLUSTER            AVAILABLE   DESIRED   CURRENT   READY   AVAILABLE   UP-TO-DATE   PHASE     AGE     VERSION
kubernetes-front-workers   kubernetes-front   True        1         1         1       1           1            Running   7m57s   v1.34.9`;

/** stand-c2-2026-12-24/04: the cluster first; kcp is the KamajiControlPlane, api the version the API server answers; names replaced with the course's: tenant-c2rec-kube → tenant-vellum-nordline. */
const CP = `$ kubectl patch kubernetes -n tenant-vellum-nordline front --type merge -p '{"spec":{"version":"v1.35"}}'
kubernetes.apps.cozystack.io/front patched

# +1s kcp=v1.34.9 init=true ready=true app=False api=v1.34.9
# +16s kcp=v1.35.6 init=true ready=true app=Unknown api=v1.34.9
# +31s kcp=v1.35.6 init=true ready=true app=True api=v1.35.6`;

/** stand-c2-2026-12-24/04: the pool rolls; lines every 15 s, some left out (…); names replaced with the course's: tenant-c2rec-kube → tenant-vellum-nordline. */
const ROLL = `$ kubectl patch kubernetesnodes -n tenant-vellum-nordline front-workers --type merge -p '{"spec":{"version":"v1.35"}}'
kubernetesnodes.apps.cozystack.io/front-workers patched

# +0s machines: x6br2-jrjbx:Running:7m | nodes: x6br2-jrjbx:Ready:v1.34.9
# +15s machines: s8zkw-l72fx:11s:v1.35.6 x6br2-jrjbx:Running:7m15s | nodes: x6br2-jrjbx:Ready:v1.34.9
…
# +183s machines: s8zkw-l72fx:2m59s:v1.35.6 x6br2-jrjbx:Running:10m | nodes: x6br2-jrjbx:Ready:v1.34.9
# +198s machines: s8zkw-l72fx:Running:3m14s x6br2-jrjbx:Running:10m | nodes: s8zkw-l72fx:NotReady:v1.35.6 x6br2-jrjbx:Ready:v1.34.9
# +213s machines: s8zkw-l72fx:Running:3m29s x6br2-jrjbx:Deleting:10m | nodes: s8zkw-l72fx:Ready:v1.35.6 x6br2-jrjbx:Ready,SchedulingDisabled:v1.34.9
# +229s machines: s8zkw-l72fx:Running:3m45s x6br2-jrjbx:Deleting:10m | nodes: s8zkw-l72fx:Ready:v1.35.6 x6br2-jrjbx:Ready,SchedulingDisabled:v1.34.9
# +244s machines: s8zkw-l72fx:Running:4m | nodes: s8zkw-l72fx:Ready:v1.35.6 `;

/** stand-c2-2026-12-24/04:143–157: a full version in version, written into a cluster already on v1.35 (:124–141; p36 Ханна read the
 * output as a v1.34.9 cluster that moved); names replaced with the course's: tenant-c2rec-kube → tenant-vellum-nordline. */
const FULL = `$ kubectl patch kubernetes -n tenant-vellum-nordline front --type merge -p '{"spec":{"version":"v1.35.6"}}'
kubernetes.apps.cozystack.io/front patched

$ sleep 30; kubectl get kubernetes -n tenant-vellum-nordline front; kubectl get hr -n tenant-vellum-nordline kubernetes-front -o jsonpath='{.status.conditions[?(@.type=="Ready")].message}{"\\n"}'
NAME    READY   WORKLOADS   AGE   VERSION
front   False   True        14m   65807bd208bc
Helm upgrade failed for release tenant-vellum-nordline/kubernetes-front with chart kubernetes@0.0.0+65807bd208bc: values don't meet the specifications of the schema(s) in the following chart(s):
kubernetes:
- at '/version': value must be one of 'v1.35', 'v1.34', 'v1.33', 'v1.32', 'v1.31'

$ kubectl get kamajicontrolplane -n tenant-vellum-nordline
NAME               VERSION   INITIALIZED   READY   AGE
kubernetes-front   v1.35.6   true          true    14m`;

/** stand-c2-2026-12-24/04: a v1.34 cluster and a pool without version, ordered in one file; names replaced with the course's: tenant-c2rec-kube → tenant-vellum-nordline. */
const ONEFILE = `$ cat front.yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata: {name: front, namespace: tenant-vellum-nordline}
spec:
  version: v1.34
  controlPlane: {replicas: 2}
---
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata: {name: front-workers, namespace: tenant-vellum-nordline}
spec:
  cluster: front
  minReplicas: 1
  maxReplicas: 2
  instanceType: u1.medium

# about a minute later
$ kubectl get kamajicontrolplane,machinedeployment -n tenant-vellum-nordline
NAME                                                                VERSION   INITIALIZED   READY   AGE
kamajicontrolplane.controlplane.cluster.x-k8s.io/kubernetes-front   v1.34.9   false         false   58s

NAME                                                          CLUSTER            AVAILABLE   DESIRED   CURRENT   READY   AVAILABLE   UP-TO-DATE   PHASE       AGE   VERSION
machinedeployment.cluster.x-k8s.io/kubernetes-front-workers   kubernetes-front   False       1         0         0       0           0            ScalingUp   58s   v1.35.6`;

export const versionsUpgrades: Lesson = {
  id: `${BLOCK}.versions-upgrades`,
  block: BLOCK,
  title: bi('Версии кластеров клиентов и порядок обновления', 'Versions of customers’ clusters and the order of an upgrade'),
  summary: bi(
    'Поле `version` принимает только минорную версию из пяти разрешённых. Обновляют сначала кластер, по одной минорной версии за шаг, потом каждую группу узлов, и чарт не пускает группу вперёд control plane. Узлы заменяются по одному, с запасом в одну машину, а группа без явной версии, заказанная одним файлом с кластером, может обогнать его.',
    'The `version` field takes only a minor version out of five allowed ones. The cluster is upgraded first, one minor version per step, and then each node group, and the chart does not let a node group get ahead of the control plane. Nodes roll with a surge of one machine, and a node group without an explicit version ordered in one file with its cluster can get ahead of it.',
  ),
  introduces: ['cozy.minor-version', 'cozy.pool-version-check', 'cozy.surge-rollout'],
  uses: ['cozy.cluster-fleet', 'cozy.kubernetes-nodes', 'cozy.kamaji', 'cozy.cluster-api', 'cozy.package-helmrelease', 'cozy.access-level'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([OPS.k8sValues, OPS.k8sVersions, OPS.nodesHelpers, OPS.nodesGroup, OPS.nodesValues, OPS.versionSkew, OPS.capiRollout]),
  sections: [
    text(
      'hook',
      'Nordline пишет, что его разработчикам нужна возможность Kubernetes `v1.35`, а кластер `front` и его группа узлов `front-workers` работают на `v1.34`. Обновление кластера клиента платформа делает сама, но порядок шагов и проверку результата выбирает платформенная команда. Ошибка в порядке не ломает кластер, а оставляет его наполовину обновлённым, и заметно это становится не сразу.',
      'Nordline writes that its developers need a Kubernetes `v1.35` feature, while the cluster `front` and its node group `front-workers` run `v1.34`. The platform upgrades a customer’s cluster by itself, but the order of the steps and the check of the result are the platform team’s choice. A mistake in the order does not break the cluster but leaves it half upgraded, and that does not show at once.',
      'hook',
    ),
    text(
      'allowed',
      'Cozystack 1.8.0 разрешает пять [[cozy.minor-version|минорных версий]]: `v1.35` (значение по умолчанию), `v1.34`, `v1.33`, `v1.32` и `v1.31`. Чарт превращает их в полные версии `v1.35.6`, `v1.34.9`, `v1.33.13`, `v1.32.13` и `v1.31.14`, поэтому номер исправления выбирает платформа, а не клиент. Полную версию в поле `version` API-сервер принимает, но HelmRelease кластера не проходит проверку по схеме чарта, и кластер продолжает работать на прежней версии. Так это выглядит на кластере `front` клиента Nordline, который к этому моменту уже обновили до минорной версии `v1.35`, то есть до `v1.35.6`: администратор записал в поле ту же версию, но полностью.',
      'Cozystack 1.8.0 allows five [[cozy.minor-version|minor versions]]: `v1.35` (the default), `v1.34`, `v1.33`, `v1.32` and `v1.31`. The chart turns them into the full versions `v1.35.6`, `v1.34.9`, `v1.33.13`, `v1.32.13` and `v1.31.14`, so the patch number is chosen by the platform, not by the customer. The API server accepts a full version in the `version` field, but the cluster’s HelmRelease fails on the chart schema, and the cluster keeps running its former version. This is how it looks on Nordline’s cluster `front`, which by then had already been upgraded to the minor version `v1.35`, that is, to `v1.35.6`: the administrator wrote the same version into the field, only in full.',
    ),
    figure('full-out', FULL),
    text(
      'full-read',
      'Приложение `front` стало `Ready=False`, но KamajiControlPlane остался готов на прежней `v1.35.6`, потому что Helm не применил новые значения. Если бы кластер работал на `v1.34.9`, он так же остался бы на `v1.34.9`. Исправляют это возвратом минорной версии `v1.35`, и через полминуты приложение снова готово.',
      'The application `front` went `Ready=False`, but the KamajiControlPlane stayed ready on its former `v1.35.6`, because Helm did not apply the new values. Had the cluster run `v1.34.9`, it would have stayed on `v1.34.9` just the same. The fix is to set the minor version `v1.35` back, and half a minute later the application is ready again.',
    ),
    quiz('check-full', 'cozy.q.c2-ver-full'),
    text(
      'order',
      'Kubernetes допускает, чтобы kubelet рабочего узла отставал от API-сервера не больше чем на три минорные версии, но не опережал его. Поэтому при обновлении сначала меняют версию кластера, а потом версию каждой группы узлов, и чарт `kubernetes-nodes` следит за этим порядком. [[cozy.pool-version-check|Проверка версии группы]] сравнивает минорную версию группы с версией KamajiControlPlane и отказывает, если группа обгоняет control plane. На платформе Cozystack 1.8.0 группу попробовали обновить раньше кластера:',
      'Kubernetes allows a worker’s kubelet to lag behind the API server by at most three minor versions, but never to lead it. So an upgrade moves the cluster’s version first and then the version of each node group, and the `kubernetes-nodes` chart keeps this order. The [[cozy.pool-version-check|node group version check]] compares the node group’s minor version with the KamajiControlPlane’s version and refuses if the node group leads the control plane. On Cozystack 1.8.0 we tried to upgrade the node group before the cluster:',
    ),
    figure('ahead-out', AHEAD),
    text(
      'ahead-read',
      'HelmRelease группы стал `Ready=False` с полным объяснением в сообщении, а MachineDeployment остался на `v1.34.9`, так что ни один узел не пересоздавался. Отставать группе можно, и это обычное состояние между двумя шагами обновления. Копить отставание нельзя: kubelet может отставать от API-сервера не больше чем на три минорные версии, а чарт 1.8.0 проверяет только опережение, поэтому группы обновляют вслед за кластером на каждом шаге.',
      'The node group’s HelmRelease went `Ready=False` with a full explanation in its message, while the MachineDeployment stayed on `v1.34.9`, so no node was recreated. A node group may lag behind, and that is the normal state between the two steps of an upgrade. The lag must not pile up: a kubelet may lag behind the API server by at most three minor versions, and the 1.8.0 chart checks only a node group that leads, so the node groups are upgraded after the cluster at every step.',
    ),
    quiz('check-order', 'cozy.q.c2-ver-order'),
    text(
      'cp',
      'В правильном порядке первым меняют `version` у приложения `Kubernetes`. Control plane на Kamaji обновляется быстро, потому что Kamaji заменяет поды API-сервера, а не машины: на платформе Cozystack 1.8.0 API-сервер ответил версией `v1.35.6` через 31\u00a0секунду после заказа. Версию кластера меняют на одну минорную версию за шаг: Kubernetes не поддерживает пропуск минорных версий API-сервера, поэтому с `v1.32` на `v1.35` идут через `v1.33` и `v1.34`, на каждом шаге дожидаясь готовности приложения и новой версии в ответе API-сервера. Чарт `kubernetes` 1.8.0 пропуск версий не проверяет, и следить за этим должна платформенная команда. Перед сменой минорной версии проверяют и то, не обращается ли кто-то в кластере клиента к API, которые новая версия удаляет: об этом говорит метрика API-сервера `apiserver_requested_deprecated_apis`, а клиента заранее предупреждают об окне работ.',
      'In the right order, `version` on the `Kubernetes` application is changed first. A control plane on Kamaji upgrades quickly, because Kamaji replaces API server pods rather than machines: on Cozystack 1.8.0 the API server answered with version `v1.35.6` 31 seconds after the order. The cluster’s version is raised one minor version per step: Kubernetes does not support skipping minor versions of the API server, so `v1.32` goes to `v1.35` through `v1.33` and `v1.34`, waiting at every step for the application to be ready and for the API server to answer with the new version. The 1.8.0 `kubernetes` chart does not check for a skipped version, so the platform team has to watch it. Before a minor version changes, the team also checks whether anything in the customer’s cluster still calls APIs the new version removes: the API server metric `apiserver_requested_deprecated_apis` tells that, and the customer is warned about the maintenance window in advance.',
    ),
    figure('cp-out', CP),
    quiz('check-cp', 'cozy.q.c2-ver-cp'),
    text(
      'roll',
      'Затем меняют версию группы, и Cluster API заменяет её узлы [[cozy.surge-rollout|с запасом]]. Чарт задаёт MachineDeployment `maxSurge: 1` и `maxUnavailable: 0`: новая машина создаётся сразу сверх нужного числа, а старый узел закрывается для подов, освобождается и удаляется только после того, как новый стал Ready. На платформе Cozystack 1.8.0 группа из одного узла обновилась примерно за четыре минуты, и ни в один момент кластер не оставался без готового рабочего узла:',
      'Then the node group’s version is changed, and Cluster API replaces its nodes in a [[cozy.surge-rollout|surge rollout]]. The chart gives the MachineDeployment `maxSurge: 1` and `maxUnavailable: 0`: a new machine is created at once on top of the needed number, and an old node is cordoned, drained and deleted only after the new one has become Ready. On Cozystack 1.8.0 a node group of one node upgraded in about four minutes, and at no moment did the cluster have zero ready workers:',
    ),
    figure('roll-out', ROLL),
    text(
      'roll-room',
      'Новая машина три с половиной минуты загружалась и входила в кластер, а старый узел всё это время принимал поды. За такой запас платят местом: для обновления в квоте тенанта и на узлах платформы нужна ещё одна машина группы. Если места нет, обновление останавливается, новая Machine остаётся Pending, и платформенная команда либо освобождает место, либо ставит группе `maxUnavailable: 1`, соглашаясь на время остаться на узел меньше. У группы с GPU `maxUnavailable` по умолчанию равен единице, потому что новой машине может понадобиться тот самый GPU, который занимает старая. Бывает и так, что новый узел готов, а старый часами стоит в состоянии `Ready,SchedulingDisabled`. Перед удалением Cluster API освобождает старый узел внутри кластера клиента, а чарт не задаёт MachineDeployment `nodeDrainTimeout`, и по умолчанию Cluster API ждёт освобождения без ограничения. Если у клиента есть PodDisruptionBudget, который не разрешает вытеснить ни одного пода (в столбце ALLOWED DISRUPTIONS стоит 0), узел не освободится никогда. Тогда в кластере клиента смотрят `kubectl get pdb -A` и события вытеснения подов и договариваются с клиентом.',
      'The new machine spent three and a half minutes booting and joining the cluster, and the old node took pods all that time. The surge costs room: the upgrade needs one more machine of the node group in the tenant’s quota and on the platform’s nodes. Without room the upgrade stalls, the new Machine stays Pending, and the platform team either makes room or sets `maxUnavailable: 1` on the node group, accepting one node fewer for a while. A node group with GPUs has `maxUnavailable` set to one by default, because the new machine may need the very GPU the old one holds. It also happens that the new node is ready while the old one stays `Ready,SchedulingDisabled` for hours. Before deleting it, Cluster API drains the old node inside the customer’s cluster, the chart sets no `nodeDrainTimeout` on the MachineDeployment, and by default Cluster API waits for the drain without a limit. If the customer has a PodDisruptionBudget that allows no disruption, the node never drains. Then the platform operator looks at `kubectl get pdb -A` and the pods’ eviction events in the customer’s cluster and settles it with the customer.',
    ),
    quiz('check-stuck', 'cozy.q.c2-ver-stuck'),
    text(
      'onefile',
      'Проверка группы читает KamajiControlPlane и пропускается, если его ещё нет. Это и есть ловушка заказа одним файлом: группа без поля `version` берёт значение по умолчанию `v1.35`, control plane в момент, когда Helm обрабатывает чарт группы, ещё не создан, и чарт не находит, с чем сравнить. На платформе Cozystack 1.8.0 кластер `v1.34` и группа без версии, заказанные вместе, получили control plane `v1.34.9` и MachineDeployment `v1.35.6`:',
      'The node group check reads the KamajiControlPlane and is skipped if it does not exist yet. That is the trap of an order in one file: a node group without the `version` field takes the default `v1.35`, the control plane has not been created when the node group renders, and the chart finds nothing to compare with. On Cozystack 1.8.0 a `v1.34` cluster and a node group without a version, ordered together, got a `v1.34.9` control plane and a `v1.35.6` MachineDeployment:',
    ),
    figure('onefile-out', ONEFILE),
    text(
      'onefile-fix',
      'Поэтому версию группы указывают явно, а после любого заказа или обновления кластера проверяют пару версий командой `kubectl get kamajicontrolplane,machinedeployment`. Платформенная команда исправила группу одной правкой `version: v1.34`, и через сорок секунд MachineDeployment перешёл на `v1.34.9`. Помните и о правах: группы узлов заказывает и меняет [[cozy.access-level|уровень]] `super-admin` тенанта, а `admin` может заказать кластер, но не его группу, поэтому обновление групп клиента часто делает платформенная команда.',
      'So the node group’s version is set explicitly, and after any order or upgrade of a cluster the pair of versions is checked with `kubectl get kamajicontrolplane,machinedeployment`. The platform team fixed the node group on Cozystack 1.8.0 with one edit, `version: v1.34`, and forty seconds later the MachineDeployment moved to `v1.34.9`. Mind the permissions too: node groups are ordered and changed by the tenant’s `super-admin` [[cozy.access-level|level]], while `admin` can order a cluster but not its node group, so the platform team often upgrades a customer’s node groups.',
    ),
    quiz('check-onefile', 'cozy.q.c2-ver-onefile'),
    summary(
      'Поле `version` принимает только минорную версию `v1.31`–`v1.35`, полную версию отклоняет схема чарта, и кластер остаётся на прежней. Сначала обновляют кластер, по одной минорной версии за шаг, и control plane на Kamaji переходит на новую версию примерно за полминуты, потом каждую группу: чарт не пускает группу вперёд control plane, а узлы заменяются по одному, с запасом в одну машину, которой нужно место в квоте. Старый узел уходит только после освобождения, и бюджет PodDisruptionBudget клиента может задерживать его без ограничения. Группе всегда задают версию явно и после работ сверяют версии KamajiControlPlane и MachineDeployment.',
      'The `version` field takes only a minor version `v1.31`–`v1.35`, a full version is refused by the chart schema, and the cluster stays on its former one. The cluster is upgraded first, one minor version per step, and a control plane on Kamaji moves to the new version in about half a minute, then each node group: the chart does not let a node group get ahead of the control plane, and nodes roll with a surge of one machine, which needs room in the quota. An old node leaves only after it is drained, and a customer PodDisruptionBudget can hold it without a limit. A node group always gets an explicit version, and after the work the versions of the KamajiControlPlane and MachineDeployment are compared.',
    ),
  ],
};
