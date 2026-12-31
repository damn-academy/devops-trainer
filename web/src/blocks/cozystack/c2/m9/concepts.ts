// Concepts of module 9 «Кластеры Kubernetes клиентов» of course C2: the fleet
// of customers' clusters, the minor version of a cluster, the pool version
// check and the surge rollout of worker nodes, and HAMi. Checked on Cozystack
// 1.8.0 (stand-c2-2026-12-24/04; packages/apps/kubernetes/values.yaml:73–81,
// files/versions.yaml; packages/apps/kubernetes-nodes/templates/_helpers.tpl:248–278,
// nodegroup.yaml:1122–1144; packages/core/platform/templates/bundles/iaas.yaml:215).
// The cluster pieces themselves (Kamaji, Cluster API, KubernetesNodes, the
// cluster autoscaler) are concepts of courses C0 and C1.

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M9_CONCEPTS: Concept[] = [
  c('cozy.cluster-fleet', 'cluster-fleet', ['парк кластеров', 'cluster fleet'], [
    'Парком кластеров называют все кластеры Kubernetes, которые клиенты заказали на платформе. Платформенная команда видит их одним списком приложений `Kubernetes` и `KubernetesNodes` во всех тенантах, а версии читает у объектов KamajiControlPlane и MachineDeployment в кластере платформы.',
    'The cluster fleet is all the Kubernetes clusters that customers have ordered on the platform. The platform team sees them as one list of `Kubernetes` and `KubernetesNodes` applications across all tenants, and reads their versions from the KamajiControlPlane and MachineDeployment objects in the platform cluster.',
  ], { ru: ['парка кластеров', 'парк кластеров', 'парком кластеров'], en: ['fleet of clusters'] }),
  c('cozy.minor-version', 'versions-upgrades', ['минорная версия кластера', 'minor version of a cluster'], [
    'Минорной версией называют пару «мажорная.минорная» без номера исправления, например `v1.35`. Поле `version` приложений `Kubernetes` и `KubernetesNodes` принимает только её, а чарт сам подставляет полную версию из своей таблицы: в 1.8.0 `v1.35` превращается в `v1.35.6`. Полную версию API-сервер принимает, но HelmRelease не устанавливается, потому что значения не проходят проверку по схеме чарта.',
    'The minor version is the “major.minor” pair without the patch number, such as `v1.35`. The `version` field of the `Kubernetes` and `KubernetesNodes` applications takes only that, and the chart substitutes the full version from its own table: in 1.8.0 `v1.35` becomes `v1.35.6`. The API server accepts a full version, but the HelmRelease fails on the chart schema.',
  ], { ru: ['минорной версии', 'минорную версию', 'минорная версия'], en: ['minor versions'] }),
  c('cozy.pool-version-check', 'versions-upgrades', ['проверка версии группы узлов', 'node group version check'], [
    'Проверка версии группы узлов — правило чарта `kubernetes-nodes`, по которому минорная версия группы может отставать от control plane своего кластера, но не обгонять его, потому что kubelet не должен быть новее API-сервера. Проверка читает объект KamajiControlPlane и пропускается, пока его нет, поэтому группа, заказанная одним файлом с кластером, может получить более новую версию.',
    'The node group version check is a rule of the `kubernetes-nodes` chart under which a node group’s minor version may lag behind its cluster’s control plane but not lead it, because a kubelet must not be newer than the API server. The check reads the KamajiControlPlane object and is skipped while that object does not exist, so a node group ordered in one file with its cluster can get a newer version.',
  ], { ru: ['проверки версии группы', 'проверку версии группы', 'проверка версии группы'], en: ['node group version checks', 'pool-ahead-of-parent check'] }),
  c('cozy.surge-rollout', 'versions-upgrades', ['обновление узлов с запасом', 'surge rollout of nodes'], [
    'Обновление узлов с запасом — порядок, в котором Cluster API заменяет рабочие узлы группы: сначала создаётся одна новая машина сверх нужного числа (`maxSurge: 1`), и только когда её узел готов, старый узел закрывается для подов и удаляется (`maxUnavailable: 0`). Для такого обновления в квоте и на узлах платформы нужно место ещё на одну машину.',
    'A surge rollout is the order in which Cluster API replaces a node group’s worker nodes: first one new machine is created on top of the needed number (`maxSurge: 1`), and only when its node is ready is an old node cordoned, drained and deleted (`maxUnavailable: 0`). Such a rollout needs room for one more machine in the quota and on the platform’s nodes.',
  ], { ru: ['обновления узлов с запасом', 'обновление узлов с запасом'], en: ['surge rollouts'] }),
  c('cozy.hami', 'node-groups-gpu', ['HAMi', 'HAMi'], [
    'HAMi — открытый проект, который делит один GPU между несколькими подами по памяти и вычислительной доле. В Cozystack 1.8.0 он ставится в кластер клиента дополнением `addons.hami` и требует оператора GPU, а на платформе есть одноимённый необязательный пакет набора `iaas`.',
    'HAMi is an open-source project that shares one GPU between several pods by memory and compute share. In Cozystack 1.8.0 it is installed into a customer’s cluster as the `addons.hami` add-on and needs the GPU operator, and the platform has an optional package of the same name in the `iaas` bundle.',
  ]),
];
