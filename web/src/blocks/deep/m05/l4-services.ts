// Module 5, lesson 4 «Service в кластере: EndpointSlice, kube-proxy и
// внешние адреса». After the hand-made Service, the same in a cluster: who
// keeps the list of pods (the EndpointSlice controller, a duty roster), who
// writes the rules on every node (kube-proxy), and who hands out the external
// addresses (MetalLB). In the Kubernetes simulator: the steps of lesson 3 are
// now done by the cluster.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { EXPOSE_TASKS, RULE_TASKS, S_EXPOSE, S_RULES, S_TYPES, TYPES_TASKS, sim } from './practice/sim';
import { mcq, options, quiz, text } from '../shared';
import { src } from '../sources';
import { practiceLink } from './practice/lesson';
import { N } from './sources';

export const SERVICES_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m05-unready',
    bi(
      'Под за сервисом работает, но перестал проходить проверку готовности (readiness). Что с ним сделает кластер?',
      'A pod behind a Service runs, but has stopped passing its readiness check. What does the cluster do with it?',
    ),
    options(
      [bi('Его адрес в EndpointSlice станет неготовым, и kube-proxy перестанет слать на него трафик; сам под продолжит работать.', 'Its address in the EndpointSlice turns not ready, and kube-proxy stops sending it traffic; the pod itself keeps running.'), bi('Готовность решает, получает ли под трафик, а не живёт ли он.', 'Readiness decides whether a pod gets traffic, not whether it lives.')],
      [bi('kubelet перезапустит контейнер.', 'kubelet restarts the container.'), bi('Перезапуск делает проверка живости (liveness), а не готовности.', 'A restart comes from the liveness check, not the readiness check.')],
      [bi('Сразу ничего: kube-proxy заметит проблему по ошибкам соединений с этим подом и исключит его из балансировки только после нескольких неудач.', 'Nothing at first: kube-proxy notices the problem from failed connections to this pod and drops it from balancing only after several failures.'), bi('kube-proxy не следит за соединениями, он только переписывает правила по EndpointSlice.', 'kube-proxy does not watch connections; it only rewrites the rules from the EndpointSlice.')],
    ),
    ['deep.endpointslice'],
  ),
  mcq(
    'deep.q.m05-pending',
    bi(
      'В кластере на своих серверах создали сервис типа LoadBalancer, и в колонке `EXTERNAL-IP` уже час написано `<pending>`. Почему?',
      'In a cluster on its own servers, someone created a Service of type LoadBalancer, and the column `EXTERNAL-IP` has said `<pending>` for an hour. Why?',
    ),
    options(
      [bi('В кластере нет программы, которая выдаёт внешние адреса, например MetalLB.', 'The cluster has no program that hands out external addresses, MetalLB for example.'), bi('Сам Kubernetes адресов не выдаёт: в облаке это делает контроллер облака, на своих серверах — MetalLB или похожий проект.', 'Kubernetes itself does not hand out addresses: in a cloud the cloud controller does, on your own servers MetalLB or a similar project.')],
      [bi('Поды сервиса ещё не готовы, и адрес выдадут, когда у них пройдёт проверка готовности.', 'The Service’s pods are not ready yet, and the address comes once their readiness check has passed.'), bi('Адрес выдают сервису, а не подам, и готовность подов на это не влияет.', 'The address goes to the Service, not to the pods, and pod readiness does not affect it.')],
      [bi('kube-proxy не успел записать правила.', 'kube-proxy has not written the rules yet.'), bi('kube-proxy пишет правила для уже выданного адреса, но сам его не выдаёт.', 'kube-proxy writes rules for an address once it has been given, but does not give it.')],
    ),
    ['deep.loadbalancer', 'deep.metallb'],
  ),
];

export const servicesLesson: Lesson = {
  id: 'deep.services',
  block: 'deep',
  title: bi('Service в кластере: EndpointSlice, kube-proxy и внешние адреса', 'Services in a cluster: EndpointSlice, kube-proxy and external addresses'),
  summary: bi(
    'В кластере правила из прошлого урока пишут программы. Контроллер EndpointSlice ведёт список готовых подов каждого сервиса, kube-proxy на каждом узле превращает его в правила DNAT, а внешний адрес для сервиса типа LoadBalancer выдаёт отдельная программа, на своих серверах обычно MetalLB.',
    'In a cluster, programs write the rules of the previous lesson. The EndpointSlice controller keeps the list of ready pods of every Service, kube-proxy on every node turns it into DNAT rules, and a separate program hands out the external address of a LoadBalancer Service, on your own servers usually MetalLB.',
  ),
  introduces: ['deep.endpointslice', 'deep.kube-proxy', 'deep.loadbalancer', 'deep.metallb'],
  uses: ['deep.service', 'deep.clusterip', 'deep.dnat', 'deep.nodeport', 'deep.controller', 'deep.pod'],
  tier: 'core',
  minutes: 45,
  sources: src([N.service, N.endpointSlices, N.virtualIps, N.metallb], [N.serviceRu, N.endpointSlices, N.virtualIps, N.metallb]),
  sections: [
    text(
      'hook',
      'В прошлом уроке вы сами вписали адреса двух подов в правила. В кластере поды появляются и исчезают каждую минуту, а узлов десятки. Кто-то должен знать, какие поды сейчас стоят за сервисом, и переписывать правила на всех узлах сразу.',
      'In the previous lesson you wrote the addresses of two pods into the rules yourself. In a cluster pods appear and disappear every minute, and there are dozens of nodes. Someone has to know which pods are behind a Service right now and rewrite the rules on all nodes at once.',
      'hook',
    ),
    text(
      'idea',
      'Вернёмся к справочной службе. Чтобы оператор знал, с кем соединять, у службы есть график дежурств: кто сегодня на месте и готов отвечать. График ведёт один человек, а копию держит каждый оператор, и операторов столько, сколько этажей в здании.\n\nВ кластере график дежурств — объект [[deep.endpointslice|EndpointSlice]]. Его ведёт контроллер в kube-controller-manager: он находит поды по селектору сервиса и вписывает адреса тех, что готовы. Оператор на каждом этаже — [[deep.kube-proxy|kube-proxy]], который работает на каждом узле, читает EndpointSlice из API и пишет по ним правила, как вы в прошлом уроке.',
      'Back to the information desk. For the operator to know whom to connect, the desk has a duty roster: who is in today and ready to answer. One person keeps the roster, every operator holds a copy, and there are as many operators as there are floors in the building.\n\nIn a cluster the duty roster is the [[deep.endpointslice|EndpointSlice]] object. A controller in kube-controller-manager keeps it: it finds the pods by the Service’s selector and writes in the addresses of the ready ones. The operator on every floor is [[deep.kube-proxy|kube-proxy]], which runs on every node, reads the EndpointSlices from the API and writes rules from them, as you did in the previous lesson.',
    ),
    sim.term(
      'try-expose',
      S_EXPOSE,
      {
        ru: 'Кластер из трёх узлов, в пространстве имён `default` работает Deployment `web` на трёх подах (образ отвечает строкой «Hello from» с именем и адресом пода) и под `client` с `curl`. Сервиса пока нет.',
        en: 'A three-node cluster; in namespace `default` the Deployment `web` runs three pods (the image answers “Hello from” with the pod’s name and address) and pod `client` with `curl`. There is no Service yet.',
      },
      EXPOSE_TASKS,
    ),
    text(
      'slices',
      'В списке EndpointSlice видны адреса подов и порт, на который их переписывает DNAT. Контроллер следит за подами, и при масштабировании список обновился без вашего участия. Адреса хранятся кусками до ста штук, отсюда слово slice. Раньше был один объект Endpoints на весь сервис, и при тысяче подов каждое изменение одного пода рассылалось всем узлам целиком.',
      'The EndpointSlice list shows the pods’ addresses and the port DNAT rewrites to. The controller watches the pods, and on scaling the list was updated without you. The addresses are kept in pieces of up to a hundred, hence the word slice. There used to be one Endpoints object per Service, and with a thousand pods every change of one pod was sent to all nodes in full.',
    ),
    { id: 'look-intro', kind: 'text', step: 'look', body: bi(
      'Схема ниже показывает путь одного запроса от клиента к сервису: через правила kube-proxy на узле клиента к одному из подов и обратно. Начните с трёх подов и посмотрите, сколько раз запрос попадает в каждый. Затем включите неготовность пода `web-2` и проследите, где он пропал из списка. Режим keep-alive покажет, почему все запросы одного соединения уходят в один под: это работа conntrack.',
      'The diagram below shows the path of one request from a client to a Service: through kube-proxy’s rules on the client’s node to one of the pods and back. Start with three pods and see how often the request lands in each. Then make pod `web-2` not ready and follow where it dropped out of the list. The keep-alive mode shows why all requests of one connection go to one pod: that is conntrack’s work.',
    ) },
    {
      id: 'look',
      kind: 'explainer',
      step: 'look',
      explainer: 'k8s.service-path',
      howto: bi(
        'Кнопка «Шаг вперёд» ведёт запрос по одному участку; подсвечен участник, который сейчас работает. В «Параметрах» меняются число подов, готовность `web-2`, keep-alive и способ, которым kube-proxy записывает правила. Переключатели «Сломать» вносят опечатку в селектор, неверный `targetPort` или останавливают kube-proxy.',
        '“Step forward” moves the request one hop; the participant working now is highlighted. In “Parameters” you change the number of pods, the readiness of `web-2`, keep-alive and the way kube-proxy writes the rules. The “Break it” switches put a typo into the selector, a wrong `targetPort`, or stop kube-proxy.',
      ),
    },
    text(
      'rules',
      'Теперь найдём правила kube-proxy. В симуляторе их печатает команда `cluster iptables <узел>`, на настоящем узле то же даёт `iptables -t nat -S`. Вы узнаете знакомые цепочки: `KUBE-SERVICES` с правилом на каждый сервис, `KUBE-SVC-…` с вероятностями и `KUBE-SEP-…` с DNAT. Вместо имён у цепочек хэши, а в комментарии kube-proxy пишет, какому сервису правило принадлежит.',
      'Now let us find kube-proxy’s rules. In the simulator the command `cluster iptables <node>` prints them; on a real node `iptables -t nat -S` gives the same. You will recognise the familiar chains: `KUBE-SERVICES` with one rule per Service, `KUBE-SVC-…` with probabilities and `KUBE-SEP-…` with DNAT. Instead of names the chains have hashes, and kube-proxy writes in a comment which Service a rule belongs to.',
    ),
    sim.term(
      'try-rules',
      S_RULES,
      {
        ru: 'Тот же кластер, у Deployment `web` уже есть сервис `web` на порту 80.',
        en: 'The same cluster; Deployment `web` already has Service `web` on port 80.',
      },
      RULE_TASKS,
    ),
    text(
      'types',
      'Остался вопрос, как попасть в сервис снаружи. NodePort вы уже открывали руками: kube-proxy делает то же для сервиса типа NodePort. Но клиенту неудобно помнить адреса узлов и высокие порты. Тип [[deep.loadbalancer|LoadBalancer]] просит у инфраструктуры отдельный внешний адрес, как справочная служба просит у телефонной компании городской номер.\n\nСам Kubernetes внешних адресов не выдаёт. В облаке это делает контроллер облака, который создаёт балансировщик провайдера. На своих серверах эту роль обычно играет [[deep.metallb|MetalLB]]: он берёт свободный адрес из пула, который ему дал администратор, записывает его в `status` сервиса и объявляет в сети, что этот адрес отвечает на этом узле. Дальше пакет ловят всё те же правила kube-proxy.',
      'The question left is how to reach a Service from outside. You have already opened a NodePort by hand: kube-proxy does the same for a Service of type NodePort. But it is awkward for a client to remember node addresses and high ports. The type [[deep.loadbalancer|LoadBalancer]] asks the infrastructure for a separate external address, as the information desk asks the phone company for a city number.\n\nKubernetes itself does not hand out external addresses. In a cloud the cloud controller does it by creating the provider’s load balancer. On your own servers this role usually goes to [[deep.metallb|MetalLB]]: it takes a free address from the pool the administrator gave it, writes it into the Service’s `status` and announces on the network that this address answers on this node. From there the same kube-proxy rules catch the packet.',
    ),
    sim.term(
      'try-types',
      S_TYPES,
      {
        ru: 'Тот же кластер с сервисом `web` типа ClusterIP. В кластере работает MetalLB с пулом адресов `192.168.56.240–250` из сети офиса. Команда `cluster curl` отправляет запрос с ноутбука в сети офиса, а не из пода.',
        en: 'The same cluster with Service `web` of type ClusterIP. MetalLB runs in the cluster with the address pool `192.168.56.240–250` of the office network. The command `cluster curl` sends a request from a laptop on the office network, not from a pod.',
      },
      TYPES_TASKS,
    ),
    quiz('quiz', 'deep.q.m05-unready', 'deep.q.m05-pending'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Контроллер EndpointSlice ведёт список готовых подов каждого сервиса. kube-proxy на каждом узле читает этот список и пишет по нему цепочки `KUBE-SERVICES`, `KUBE-SVC-…` и `KUBE-SEP-…`. NodePort добавляет правило на порт узла. LoadBalancer просит внешний адрес, и выдаёт его не Kubernetes, а контроллер облака или MetalLB.',
        'The EndpointSlice controller keeps the list of ready pods of every Service. kube-proxy on every node reads that list and writes the chains `KUBE-SERVICES`, `KUBE-SVC-…` and `KUBE-SEP-…` from it. NodePort adds a rule for a node port. LoadBalancer asks for an external address, and it is not Kubernetes that hands it out but the cloud controller or MetalLB.',
      ),
    },
    practiceLink('practice-cluster'),
  ],
};
