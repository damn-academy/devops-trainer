// Trainer lessons of module 5: each theory lesson's tasks again from scratch
// (a fresh real machine for the first three, a fresh simulated cluster for
// the rest), and the three homework labs.

import { bi } from '../../../core/i18n';
import type { Lesson } from '../../../core/types';
import { src } from '../../deep/sources';
import { N } from '../../deep/m05/sources';
import { explanations, lab, trainerLesson } from '../shared';
import { CNI_MAIN } from './tasks-cni';
import { NODES_MAIN } from './tasks-nodes';
import { SVC_MAIN } from './tasks-svc';
import { DNS_TASKS, EXPOSE_TASKS, GATEWAY_TASKS, NETPOL_TASKS, RULE_TASKS, S_DNS, S_EXPOSE, S_GATEWAY, S_NETPOL, S_RULES, S_TYPES, TYPES_TASKS, sim } from './sim';
import { M05_HOMEWORK } from './hw';

const tCni = trainerLesson({
  slug: 'cni-plugin',
  title: bi('Сеть пода на узле: модель Kubernetes и плагин CNI', 'A pod’s network on its node: the Kubernetes model and the CNI plugin'),
  minutes: 30,
  intro: bi(
    'Свежий узел кластера с плагином `lab-bridge` и настройками сети узла. Сыграйте роль среды запуска ещё раз, теперь без подсказок урока: запустите сеть двух подов через плагин и уберите одну из них.',
    'A fresh cluster node with the plugin `lab-bridge` and the node’s network settings. Play the container runtime once more, now without the lesson’s guidance: start the network of two pods through the plugin and remove one of them.',
  ),
  uses: ['deep.cni-plugin', 'deep.ipam'],
  sources: src([N.cniSpec, N.cniBridge, N.hostLocal], [N.networkingRu, N.cniSpec, N.cniBridge]),
  sections: [lab('lab', CNI_MAIN), ...explanations('after', CNI_MAIN.tasks)],
});

const tNodes = trainerLesson({
  slug: 'node-routes',
  title: bi('Поды на разных узлах: маршруты, VXLAN и MTU', 'Pods on different nodes: routes, VXLAN and MTU'),
  minutes: 35,
  intro: bi(
    'Свежая пара узлов `node1` и `node2` с подами `pod-a`, `pod-b` и `pod-c`. Соедините поды разных узлов сначала маршрутами, потом туннелем VXLAN, и подберите подам MTU.',
    'A fresh pair of nodes `node1` and `node2` with pods `pod-a`, `pod-b` and `pod-c`. Join the pods of different nodes first with routes, then with a VXLAN tunnel, and set the pods’ MTU right.',
  ),
  uses: ['deep.host-gw', 'deep.vxlan', 'deep.mtu'],
  sources: src([N.flannelBackends, N.vxlanRfc, N.ipLink], [N.networkingRu, N.vxlanRfc, N.ipLink]),
  sections: [lab('lab', NODES_MAIN), ...explanations('after', NODES_MAIN.tasks)],
});

const tSvc = trainerLesson({
  slug: 'service-dnat',
  title: bi('Service своими руками: адрес, которого нет ни на одном интерфейсе', 'A Service by hand: an address no interface has'),
  minutes: 35,
  intro: bi(
    'Свежий узел с подами `web-1`, `web-2` и `client`. Соберите сервис `10.96.0.10` из правил DNAT, как это делает kube-proxy, и откройте его на порту узла.',
    'A fresh node with pods `web-1`, `web-2` and `client`. Build the Service `10.96.0.10` from DNAT rules the way kube-proxy does, and open it on a node port.',
  ),
  uses: ['deep.service', 'deep.clusterip', 'deep.dnat', 'deep.br-netfilter', 'deep.nodeport'],
  sources: src([N.virtualIps, N.iptablesExt, N.networkPrereq], [N.serviceRu, N.virtualIps, N.iptablesExt]),
  sections: [lab('lab', SVC_MAIN), ...explanations('after', SVC_MAIN.tasks)],
});

const tServices = trainerLesson({
  slug: 'services',
  title: bi('Service в кластере: EndpointSlice, kube-proxy и внешние адреса', 'Services in a cluster: EndpointSlice, kube-proxy and external addresses'),
  minutes: 25,
  intro: bi(
    'Три задания в симуляторе кластера, каждое на своём свежем кластере: опубликовать Deployment сервисом, найти правила kube-proxy и вывести сервис наружу.',
    'Three tasks in the cluster simulator, each on its own fresh cluster: publish a Deployment as a Service, find kube-proxy’s rules and take the Service outside.',
  ),
  uses: ['deep.endpointslice', 'deep.kube-proxy', 'deep.loadbalancer', 'deep.metallb'],
  sources: src([N.service, N.endpointSlices, N.metallb], [N.serviceRu, N.endpointSlices, N.metallb]),
  sections: [
    sim.term('expose', S_EXPOSE, { ru: 'Deployment `web` на трёх подах и под `client`, сервиса нет.', en: 'Deployment `web` on three pods and pod `client`; no Service.' }, EXPOSE_TASKS, 'practice'),
    sim.term('rules', S_RULES, { ru: 'Сервис `web` уже создан.', en: 'Service `web` already exists.' }, RULE_TASKS, 'practice'),
    sim.term('types', S_TYPES, { ru: 'Сервис `web` типа ClusterIP, в кластере работает MetalLB с пулом `192.168.56.240–250`.', en: 'Service `web` of type ClusterIP; MetalLB runs in the cluster with the pool `192.168.56.240–250`.' }, TYPES_TASKS, 'practice'),
  ],
});

const tDns = trainerLesson({
  slug: 'cluster-dns',
  title: bi('Имена в кластере: CoreDNS', 'Names in a cluster: CoreDNS'),
  minutes: 15,
  intro: bi(
    'Сервисы `web` в пространстве имён `shop` и `api` в `prod`, под `client` в `shop`. Разберитесь, как под находит сервисы по имени, и сделайте headless-сервис.',
    'Services `web` in namespace `shop` and `api` in `prod`, pod `client` in `shop`. Work out how the pod finds Services by name, and make a headless Service.',
  ),
  uses: ['deep.coredns', 'deep.service-name', 'deep.headless'],
  sources: src([N.dns, N.coredns], [N.dnsRu, N.coredns]),
  sections: [sim.term('lab', S_DNS, { ru: 'Пространства имён `shop` и `prod`.', en: 'Namespaces `shop` and `prod`.' }, DNS_TASKS, 'practice')],
});

const tNetpol = trainerLesson({
  slug: 'netpol',
  title: bi('Сетевые политики: по умолчанию открыто всё', 'Network policies: everything is open by default'),
  minutes: 15,
  intro: bi(
    'Платёжный сервис `pay` открыт для всего кластера. Закройте его и откройте только для магазина.',
    'The payment Service `pay` is open to the whole cluster. Close it and open it only to the shop.',
  ),
  uses: ['deep.network-policy', 'deep.default-deny'],
  sources: src([N.netpol], [N.netpolRu]),
  sections: [sim.term('lab', S_NETPOL, { ru: 'Пространства имён `shop`, `dev` и `pay`, в каждом под `client`.', en: 'Namespaces `shop`, `dev` and `pay`, each with a pod `client`.' }, NETPOL_TASKS, 'practice')],
});

const tGateway = trainerLesson({
  slug: 'gateway',
  title: bi('Вход снаружи: Ingress и Gateway API', 'The way in from outside: Ingress and the Gateway API'),
  minutes: 15,
  intro: bi(
    'Шлюз Traefik уже работает, а маршрут магазина от коллеги не работает. Найдите шлюз и почините маршрут по его условиям.',
    'The Traefik gateway already runs, but a colleague’s route for the shop does not work. Find the gateway and fix the route from its conditions.',
  ),
  uses: ['deep.gatewayclass', 'deep.gateway', 'deep.httproute'],
  sources: src([N.gateway, N.gatewayApi], [N.gateway, N.gatewayApi]),
  sections: [sim.term('lab', S_GATEWAY, { ru: 'MetalLB и Traefik, сервис `web` в `shop`, файл `route.yaml`.', en: 'MetalLB and Traefik, Service `web` in `shop`, the file `route.yaml`.' }, GATEWAY_TASKS, 'practice')],
});

export const M05_TRAINING: Lesson[] = [tCni, tNodes, tSvc, tServices, tDns, tNetpol, tGateway];
export { M05_HOMEWORK };
