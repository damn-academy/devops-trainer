// Practice lessons of module 5 in the course `deep`: each theory lesson's
// tasks again from scratch (a fresh real machine for the first three, fresh
// simulated clusters for the rest), and the three homework labs.

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { src } from '../../sources';
import { N } from '../sources';
import { explanations, lab } from '../../../training/shared';
import { practiceLesson } from './lesson';
import { CNI_MAIN } from './tasks-cni';
import { NODES_MAIN } from './tasks-nodes';
import { SVC_MAIN } from './tasks-svc';
import { DNS_TASKS, EXPOSE_TASKS, GATEWAY_TASKS, NETPOL_TASKS, RULE_TASKS, S_DNS, S_EXPOSE, S_GATEWAY, S_NETPOL, S_RULES, S_TYPES, TYPES_TASKS, sim } from './sim';
import { M05_HOMEWORK } from './hw';

const tCni = practiceLesson({
  slug: 'practice-cni',
  theory: { slug: 'cni-plugin', title: bi('Сеть пода на узле: модель Kubernetes и плагин CNI', 'A pod’s network on its node: the Kubernetes model and the CNI plugin') },
  title: bi('Практика: плагин CNI', 'Practice: the CNI plugin'),
  minutes: 30,
  intro: bi(
    'Свежий узел кластера с плагином `lab-bridge` и настройками сети узла. Сыграйте роль среды запуска ещё раз, теперь без подсказок урока: запустите сеть двух подов через плагин и уберите одну из них.',
    'A fresh cluster node with the plugin `lab-bridge` and the node’s network settings. Play the container runtime once more, now without the lesson’s guidance: start the network of two pods through the plugin and remove one of them.',
  ),
  uses: ['deep.cni-plugin', 'deep.ipam'],
  sources: src([N.cniSpec, N.cniBridge, N.hostLocal], [N.networkingRu, N.cniSpec, N.cniBridge]),
  sections: [lab('lab', CNI_MAIN), ...explanations('after', CNI_MAIN.tasks)],
});

const tNodes = practiceLesson({
  slug: 'practice-nodes',
  theory: { slug: 'node-routes', title: bi('Поды на разных узлах: маршруты, VXLAN и MTU', 'Pods on different nodes: routes, VXLAN and MTU') },
  title: bi('Практика: маршруты, VXLAN и MTU', 'Practice: routes, VXLAN and MTU'),
  minutes: 35,
  intro: bi(
    'Свежая пара узлов `node1` и `node2` с подами `pod-a`, `pod-b` и `pod-c`. Соедините поды разных узлов сначала маршрутами, потом туннелем VXLAN, и подберите подам MTU.',
    'A fresh pair of nodes `node1` and `node2` with pods `pod-a`, `pod-b` and `pod-c`. Join the pods of different nodes first with routes, then with a VXLAN tunnel, and set the pods’ MTU right.',
  ),
  uses: ['deep.host-gw', 'deep.vxlan', 'deep.mtu'],
  sources: src([N.flannelBackends, N.vxlanRfc, N.ipLink], [N.networkingRu, N.vxlanRfc, N.ipLink]),
  sections: [lab('lab', NODES_MAIN), ...explanations('after', NODES_MAIN.tasks)],
});

const tSvc = practiceLesson({
  slug: 'practice-service',
  theory: { slug: 'service-dnat', title: bi('Service своими руками: адрес, которого нет ни на одном интерфейсе', 'A Service by hand: an address no interface has') },
  title: bi('Практика: Service из правил DNAT', 'Practice: a Service from DNAT rules'),
  minutes: 35,
  intro: bi(
    'Свежий узел с подами `web-1`, `web-2` и `client`. Соберите сервис `10.96.0.10` из правил DNAT, как это делает kube-proxy, и откройте его на порту узла.',
    'A fresh node with pods `web-1`, `web-2` and `client`. Build the Service `10.96.0.10` from DNAT rules the way kube-proxy does, and open it on a node port.',
  ),
  uses: ['deep.service', 'deep.clusterip', 'deep.dnat', 'deep.br-netfilter', 'deep.nodeport'],
  sources: src([N.virtualIps, N.iptablesExt, N.networkPrereq], [N.serviceRu, N.virtualIps, N.iptablesExt]),
  sections: [lab('lab', SVC_MAIN), ...explanations('after', SVC_MAIN.tasks)],
});

const tCluster = practiceLesson({
  slug: 'practice-cluster',
  theory: [
    { slug: 'services', title: bi('Service в кластере', 'Services in a cluster') },
    { slug: 'cluster-dns', title: bi('Имена в кластере: CoreDNS', 'Names in a cluster: CoreDNS') },
    { slug: 'netpol', title: bi('Сетевые политики', 'Network policies') },
    { slug: 'gateway', title: bi('Вход снаружи: Ingress и Gateway API', 'The way in from outside: Ingress and the Gateway API') },
  ],
  title: bi('Практика: сервисы, имена, политики и вход в кластере', 'Practice: Services, names, policies and the way in, in a cluster'),
  minutes: 60,
  intro: bi(
    'Задания уроков о сервисах, DNS, сетевых политиках и Gateway API, теперь без подсказок урока. Каждый блок заданий идёт на своём свежем кластере в симуляторе, поэтому их можно делать в любом порядке.',
    'The tasks of the lessons on Services, DNS, network policies and the Gateway API, now without the lessons’ guidance. Each group of tasks runs on its own fresh cluster in the simulator, so they can be done in any order.',
  ),
  uses: ['deep.endpointslice', 'deep.kube-proxy', 'deep.loadbalancer', 'deep.metallb', 'deep.coredns', 'deep.headless', 'deep.network-policy', 'deep.default-deny', 'deep.gatewayclass', 'deep.gateway', 'deep.httproute'],
  sources: src([N.service, N.endpointSlices, N.metallb, N.dns, N.netpol, N.gatewayApi], [N.serviceRu, N.endpointSlices, N.dnsRu, N.netpolRu, N.gatewayApi]),
  sections: [
    sim.term('expose', S_EXPOSE, { ru: 'Сервис для Deployment. В пространстве имён `default` работают Deployment `web` на трёх подах и под `client`, а сервиса пока нет.', en: 'A Service for a Deployment. Namespace `default` runs Deployment `web` on three pods and pod `client`, and there is no Service yet.' }, EXPOSE_TASKS, 'practice'),
    sim.term('rules', S_RULES, { ru: 'Правила kube-proxy. Сервис `web` уже создан.', en: 'kube-proxy’s rules. Service `web` already exists.' }, RULE_TASKS, 'practice'),
    sim.term('types', S_TYPES, { ru: 'Сервис снаружи. Сервис `web` имеет тип ClusterIP, а в кластере работает MetalLB с пулом `192.168.56.240–250`.', en: 'A Service from outside. Service `web` is of type ClusterIP, and MetalLB runs in the cluster with the pool `192.168.56.240–250`.' }, TYPES_TASKS, 'practice'),
    sim.term('dns', S_DNS, { ru: 'Имена. В пространстве имён `shop` работают сервис `web` и под `client`, в пространстве имён `prod` — сервис `api`.', en: 'Names. Namespace `shop` runs Service `web` and pod `client`, namespace `prod` runs Service `api`.' }, DNS_TASKS, 'practice'),
    sim.term('netpol', S_NETPOL, { ru: 'Политики. Платёжный сервис `pay` открыт для всего кластера, а в пространствах имён `shop`, `dev` и `pay` есть по поду `client`.', en: 'Policies. The payment Service `pay` is open to the whole cluster, and namespaces `shop`, `dev` and `pay` each have a pod `client`.' }, NETPOL_TASKS, 'practice'),
    sim.term('gateway', S_GATEWAY, { ru: 'Вход снаружи. В кластере работают MetalLB и Traefik, в пространстве имён `shop` — сервис `web`, а в домашнем каталоге лежит маршрут коллеги `route.yaml`.', en: 'The way in. MetalLB and Traefik run in the cluster, namespace `shop` runs Service `web`, and the home directory holds a colleague’s route `route.yaml`.' }, GATEWAY_TASKS, 'practice'),
  ],
});

export const M05_PRACTICE: Lesson[] = [tCni, tNodes, tSvc, tCluster];
export { M05_HOMEWORK };
