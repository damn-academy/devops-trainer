// Module 5, lesson 4 «Service в кластере: EndpointSlice, kube-proxy и
// внешние адреса». After the hand-made Service, the same in a cluster: who
// keeps the list of pods (the EndpointSlice controller, a duty roster), who
// writes the rules on every node (kube-proxy), and who hands out the external
// addresses (MetalLB). In the Kubernetes simulator: the steps of lesson 3 are
// now done by the cluster.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { EXPOSE_TASKS, RULE_TASKS, S_EXPOSE, S_RULES, S_TYPES, TYPES_TASKS, sim } from './sim';
import { mcq, options, quiz, text } from '../shared';
import { src } from '../sources';
import { N } from './sources';

export const SERVICES_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m05-unready',
    bi(
      'Под за сервисом работает, но перестал проходить проверку готовности (readiness). Что с ним сделает кластер?',
      'A pod behind a Service runs, but has stopped passing its readiness check. What does the cluster do with it?',
    ),
    options(
      [bi('Его адрес в EndpointSlice станет неготовым, и kube-proxy перестанет слать на него трафик; сам под продолжит работать.', 'Its address in the EndpointSlice turns not ready, and kube-proxy stops sending it traffic; the pod itself keeps running.'), bi('Готовность решает, получает ли под трафик, но не решает, работает ли он.', 'Readiness decides whether a pod gets traffic, not whether it lives.')],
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
    'В кластере правила из прошлого урока пишут программы. Контроллер EndpointSlice ведёт список подов каждого сервиса и отмечает, какие из них готовы, kube-proxy на каждом узле превращает готовые адреса в правила DNAT, а внешний адрес для сервиса типа LoadBalancer выдаёт отдельная программа, на своих серверах обычно MetalLB.',
    'In a cluster, programs write the rules of the previous lesson. The EndpointSlice controller keeps the list of pods of every Service and marks which of them are ready, kube-proxy on every node turns the ready addresses into DNAT rules, and a separate program hands out the external address of a LoadBalancer Service, on your own servers usually MetalLB.',
  ),
  introduces: ['deep.endpointslice', 'deep.kube-proxy', 'deep.loadbalancer', 'deep.metallb'],
  uses: ['deep.service', 'deep.clusterip', 'deep.dnat', 'deep.nodeport', 'deep.conntrack', 'deep.pod', 'deep.k8s-controller', 'deep.kcm', 'deep.selector', 'deep.readiness', 'deep.apiserver', 'deep.manifest', 'deep.label', 'deep.watch'],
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
      'Вернёмся к справочной службе. Чтобы оператор знал, с кем соединять, у службы есть график дежурств: кто сегодня на месте и готов отвечать. График ведёт один человек, а копию держит каждый оператор, и операторов столько, сколько этажей в здании.\n\nВ кластере график дежурств — объект [[deep.endpointslice|EndpointSlice]]. Его ведёт [[deep.k8s-controller|контроллер]] в [[deep.kcm|kube-controller-manager]]: он находит поды по [[deep.selector|селектору]] сервиса, вписывает их адреса и отмечает, какие из них [[deep.readiness|готовы отвечать]]. Оператор на каждом этаже — [[deep.kube-proxy|kube-proxy]], который работает на каждом узле, читает EndpointSlice из [[deep.apiserver|API]] и пишет правила только для готовых адресов, как вы в прошлом уроке.',
      'Back to the information desk. For the operator to know whom to connect, the desk has a duty roster: who is in today and ready to answer. One person keeps the roster, every operator holds a copy, and there are as many operators as there are floors in the building.\n\nIn a cluster the duty roster is the [[deep.endpointslice|EndpointSlice]] object. A [[deep.k8s-controller|controller]] in [[deep.kcm|kube-controller-manager]] keeps it: it finds the pods by the Service’s [[deep.selector|selector]], writes in their addresses and marks which of them are [[deep.readiness|ready to answer]]. The operator on every floor is [[deep.kube-proxy|kube-proxy]], which runs on every node, reads the EndpointSlices from the [[deep.apiserver|API]] and writes rules for the ready addresses only, as you did in the previous lesson.',
    ),
    text(
      'object',
      'Сам объект Service небольшой. Так выглядит [[deep.manifest|манифест]] сервиса `web` для подов из прошлого урока, которые слушали порт 8080:\n\n```yaml\napiVersion: v1\nkind: Service\nmetadata:\n  name: web\nspec:\n  selector:\n    app: web\n  ports:\n  - port: 80\n    targetPort: 8080\n```\n\nУ него три главных поля. `selector` говорит, какие поды стоят за сервисом: все поды с [[deep.label|меткой]] `app: web`. Метка — пара «ключ: значение» в описании пода, а селектор выбирает поды по таким парам. `port` — порт, на котором слушает сам сервис, а `targetPort` — порт, на который DNAT переписывает пакет, то есть порт контейнера. Если `targetPort` не совпадает с портом, который слушает программа в поде, список подов будет полон, а соединение получит отказ. В шаге ниже поды слушают порт 80, и команда `kubectl expose` запишет 80 в оба поля.',
      'The Service object itself is small. This is the [[deep.manifest|manifest]] of Service `web` for the pods of the previous lesson, which listened on port 8080:\n\n```yaml\napiVersion: v1\nkind: Service\nmetadata:\n  name: web\nspec:\n  selector:\n    app: web\n  ports:\n  - port: 80\n    targetPort: 8080\n```\n\nIt has three main fields. `selector` says which pods are behind the Service: all pods [[deep.label|labelled]] `app: web`. A label is a “key: value” pair in a pod’s description, and a selector picks pods by such pairs. `port` is the port the Service itself listens on, and `targetPort` is the port DNAT rewrites the packet to, that is, the container’s port. If `targetPort` does not match the port the program in the pod listens on, the list of pods is full, and the connection is refused. In the step below the pods listen on port 80, and `kubectl expose` writes 80 into both fields.',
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
      'В списке EndpointSlice видны адреса подов и порт, на который их переписывает DNAT. Контроллер [[deep.watch|следит]] за подами, и при масштабировании список обновился без вашего участия. Адреса хранятся кусками до ста штук, отсюда слово slice. Раньше был один объект Endpoints на весь сервис, и при тысяче подов каждое изменение одного пода рассылалось всем узлам целиком.',
      'The EndpointSlice list shows the pods’ addresses and the port DNAT rewrites to. The controller [[deep.watch|watches]] the pods, and on scaling the list was updated without you. The addresses are kept in pieces of up to a hundred, hence the word slice. There used to be one Endpoints object per Service, and with a thousand pods every change of one pod was sent to all nodes in full.',
    ),
    { id: 'look-intro', kind: 'text', step: 'look', body: bi(
      'Схема ниже показывает путь одного запроса от клиента к сервису: через правила kube-proxy на узле клиента к одному из подов и обратно. Начните с трёх подов и посмотрите, сколько раз запрос попадает в каждый. Затем включите неготовность пода `web-2` и посмотрите, как он остался в списке с пометкой «не готов» и перестал получать запросы. Режим keep-alive покажет, почему все запросы одного соединения уходят в один под: это работа conntrack. Схема взята из курса Kubernetes, поэтому адреса в ней из кластера k3s: поды `10.42.x.x`, сервисы `10.43.x.x`.',
      'The diagram below shows the path of one request from a client to a Service: through kube-proxy’s rules on the client’s node to one of the pods and back. Start with three pods and see how often the request lands in each. Then make pod `web-2` not ready and see how it stays in the list marked “not ready” and stops getting requests. The keep-alive mode shows why all requests of one connection go to one pod: that is conntrack’s work. The diagram comes from the Kubernetes course, so its addresses are those of a k3s cluster: pods `10.42.x.x`, Services `10.43.x.x`.',
    ) },
    {
      id: 'look',
      kind: 'explainer',
      step: 'look',
      explainer: 'k8s.service-path',
      howto: bi(
        'Кнопка ▶ ведёт запрос по одному участку; подсвечен участник, который сейчас работает. В «Параметрах» меняются число подов, готовность `web-2`, keep-alive и способ, которым kube-proxy записывает правила. Переключатели «Сломать» вносят опечатку в селектор, неверный `targetPort` или останавливают kube-proxy.',
        'The ▶ button moves the request one hop; the participant working now is highlighted. In “Parameters” you change the number of pods, the readiness of `web-2`, keep-alive and the way kube-proxy writes the rules. The “Break it” switches put a typo into the selector, a wrong `targetPort`, or stop kube-proxy.',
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
      'd-kube-proxy-intro',
      'Вы только что нашли эти цепочки в кластере. Схема ниже показывает, кто их пишет: слева объекты в API и контроллер, который ведёт EndpointSlice, справа kube-proxy на одном узле и цепочки, которые он строит по этим объектам. Это те же цепочки, что вы набирали руками в прошлом уроке, только с префиксом `KUBE`. Начните с входа в таблицу `nat`, цепочек `PREROUTING` и `OUTPUT`, и пройдите путь пакета до пода.',
      'You have just found these chains in the cluster. The diagram below shows who writes them: on the left the objects in the API and the controller that keeps the EndpointSlice, on the right kube-proxy on one node and the chains it builds from these objects. They are the chains you typed by hand in the previous lesson, only with the prefix `KUBE`. Start at the entry into the `nat` table, the chains `PREROUTING` and `OUTPUT`, and follow the packet’s path to the pod.',
      'look',
    ),
    { id: 'd-kube-proxy', kind: 'explainer', step: 'look', explainer: 'deep.d.kube-proxy', howto: bi('Щёлкните любой элемент схемы, и под ней откроется карточка: что это, кто это создаёт и какой командой это увидеть на настоящем узле. Схема неподвижна, её удобно разбирать вслух по стрелкам.', 'Click any element of the diagram to open a card under it: what it is, who creates it and which command shows it on a real node. The diagram does not move; it is handy for walking through aloud along the arrows.') },
    text(
      'types',
      'Остался вопрос, как попасть в сервис снаружи. NodePort вы уже открывали руками: kube-proxy делает то же для сервиса типа NodePort. Но клиенту неудобно помнить адреса узлов и высокие порты. Тип [[deep.loadbalancer|LoadBalancer]] просит у инфраструктуры отдельный внешний адрес, как справочная служба просит у телефонной компании городской номер.\n\nСам Kubernetes внешних адресов не выдаёт. В облаке это делает контроллер облака, который создаёт балансировщик провайдера. На своих серверах эту роль обычно играет [[deep.metallb|MetalLB]]: он берёт свободный адрес из пула, который ему дал администратор, записывает его в `status` сервиса и объявляет в сети, что этот адрес отвечает на этом узле. Дальше пакет ловят всё те же правила kube-proxy.',
      'The question left is how to reach a Service from outside. You have already opened a NodePort by hand: kube-proxy does the same for a Service of type NodePort. But it is awkward for a client to remember node addresses and high ports. The type [[deep.loadbalancer|LoadBalancer]] asks the infrastructure for a separate external address, as the information desk asks the phone company for an outside line.\n\nKubernetes itself does not hand out external addresses. In a cloud the cloud controller does it by creating the provider’s load balancer. On your own servers this role usually goes to [[deep.metallb|MetalLB]]: it takes a free address from the pool the administrator gave it, writes it into the Service’s `status` and announces on the network that this address answers on this node. From there the same kube-proxy rules catch the packet.',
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
        'Контроллер EndpointSlice ведёт список подов каждого сервиса с пометкой о готовности каждого. kube-proxy на каждом узле читает этот список и пишет для готовых подов цепочки `KUBE-SERVICES`, `KUBE-SVC-…` и `KUBE-SEP-…`. NodePort добавляет правило на порт узла. LoadBalancer просит внешний адрес, и выдаёт его не Kubernetes, а контроллер облака или MetalLB.',
        'The EndpointSlice controller keeps the list of pods of every Service, with each one marked ready or not. kube-proxy on every node reads that list and writes, for the ready pods, the chains `KUBE-SERVICES`, `KUBE-SVC-…` and `KUBE-SEP-…` from it. NodePort adds a rule for a node port. LoadBalancer asks for an external address, and it is not Kubernetes that hands it out but the cloud controller or MetalLB.',
      ),
    },
  ],
};
