// Module 5, lesson 7 «Вход снаружи: Ingress и Gateway API». The core idea
// first, as the reception of an office building with one street address:
// the reception reads whom the visitor came to and sends them to the right
// office. Ingress briefly, then the three objects of the Gateway API and the
// split of roles, with the living model deep.gateway («Розетки Gateway»),
// then a broken route fixed by its status conditions in the simulator.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { GATEWAY_TASKS, S_GATEWAY, sim } from './sim';
import { look, mcq, options, quiz, text } from '../shared';
import { src } from '../sources';
import { N } from './sources';

export const GATEWAY_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m05-gw-roles',
    bi(
      'Команда магазина хочет опубликовать новый сайт на общем адресе кластера. Какой объект она создаёт в своём пространстве имён?',
      'The shop team wants to publish a new site on the cluster’s shared address. Which object does it create in its own namespace?',
    ),
    options(
      [bi('HTTPRoute, который ссылается на общий Gateway в `parentRefs`.', 'An HTTPRoute that refers to the shared Gateway in `parentRefs`.'), bi('Gateway и класс шлюзов принадлежат команде платформы; приложения приносят только маршруты.', 'The Gateway and the gateway class belong to the platform team; applications bring only routes.')],
      [bi('Свой Gateway в своём пространстве имён и с тем же адресом, что у общего.', 'Its own Gateway in its own namespace, with the same address as the shared one.'), bi('Адрес выдаётся шлюзу, и второй шлюз получил бы другой адрес и свой прокси.', 'An address is given to a gateway, and a second gateway would get another address and its own proxy.')],
      [bi('Новый GatewayClass.', 'A new GatewayClass.'), bi('Класс называет контроллер шлюзов, его ставят вместе с контроллером на весь кластер.', 'A class names a gateway controller; it is installed with the controller for the whole cluster.')],
    ),
    ['deep.httproute', 'deep.gateway'],
  ),
  mcq(
    'deep.q.m05-resolvedrefs',
    bi(
      'Маршрут принят шлюзом (`Accepted=True`), но в его `status` стоит `ResolvedRefs=False` с причиной `BackendNotFound`. Что ответит шлюз на запрос с именем из этого маршрута?',
      'The gateway accepted a route (`Accepted=True`), but its `status` says `ResolvedRefs=False` with reason `BackendNotFound`. What does the gateway answer to a request with this route’s name?',
    ),
    options(
      [bi('Ошибку 500: маршрут найден, а сервиса, куда он ведёт, нет.', 'Error 500: the route was found, but the Service it leads to does not exist.'), bi('Имя совпало с принятым маршрутом, поэтому это не 404; отправить запрос некуда, поэтому шлюз отвечает ошибкой сервера.', 'The name matched an accepted route, so it is not 404; there is nowhere to send the request, so the gateway answers with a server error.')],
      [bi('404: маршрута как будто нет.', '404: as if there were no route.'), bi('404 бывает, когда ни один принятый маршрут не подошёл к имени.', '404 comes when no accepted route fits the name.')],
      [bi('Ответ любого другого сервиса из того же пространства имён.', 'An answer from any other Service of the same namespace.'), bi('Шлюз не подбирает сервис сам, он идёт только туда, куда ведёт маршрут.', 'The gateway does not pick a Service itself; it goes only where the route leads.')],
    ),
    ['deep.httproute'],
  ),
];

export const gatewayLesson: Lesson = {
  id: 'deep.gateway',
  block: 'deep',
  title: bi('Вход снаружи: Ingress и Gateway API', 'Getting traffic into the cluster: Ingress and the Gateway API'),
  summary: bi(
    'Один внешний адрес обслуживает много сайтов: прокси на входе смотрит на имя в запросе и выбирает сервис. В Gateway API за это отвечают три объекта: класс шлюзов называет контроллер, Gateway открывает адрес и порт, а маршруты HTTPRoute из пространств имён приложений связывают имя с сервисом. Шлюз пишет в маршрут, принял ли он его и нашёл ли сервис.',
    'One external address serves many sites: the proxy at the entrance looks at the name in the request and picks the Service. In the Gateway API three objects do this: the gateway class names the controller, the Gateway opens an address and a port, and HTTPRoutes from the applications’ namespaces bind a name to a Service. The gateway writes into a route whether it accepted it and found the Service.',
  ),
  introduces: ['deep.ingress', 'deep.gateway-api', 'deep.gatewayclass', 'deep.gateway', 'deep.httproute'],
  uses: ['deep.loadbalancer', 'deep.metallb', 'deep.service', 'deep.endpointslice', 'deep.kube-proxy'],
  tier: 'core',
  minutes: 40,
  sources: src([N.ingress, N.gateway, N.gatewayApi, N.gatewayRoles], [N.ingress, N.gateway, N.gatewayApi, N.gatewayRoles]),
  sections: [
    text(
      'hook',
      'Сервис типа LoadBalancer даёт один внешний адрес одному сервису. Сайтов в кластере десятки, а внешних адресов мало, и сертификаты TLS удобнее держать в одном месте. Нужен один вход, который по запросу понимает, к какому сервису его отправить.',
      'A Service of type LoadBalancer gives one external address to one Service. A cluster has dozens of sites, there are only a few external addresses, and TLS certificates are easier to keep in one place. What is needed is one entrance that understands from a request which Service to send it to.',
      'hook',
    ),
    text(
      'idea',
      'Представьте бизнес-центр с одним адресом на улице. Посетитель приходит на ресепшен и называет компанию, к которой пришёл, а ресепшен по списку отправляет его на нужный этаж. Здание и ресепшен содержит управляющая компания, а строки в списке приносят арендаторы.\n\nВ кластере ресепшен — прокси на входе, например Traefik или Envoy: программа, которая принимает запрос клиента и сама передаёт его дальше. Прокси получает запрос на общий адрес, читает имя сайта в заголовке `Host` (строке запроса HTTP, куда браузер пишет имя сайта из адресной строки) и путь и выбирает сервис. Первым такой список описал объект [[deep.ingress|Ingress]]: правила «имя и путь → сервис». Ему не хватало разделения ролей, и всё, кроме самого простого, уходило в аннотации — свободные пометки на объекте, которые понимает только конкретный прокси. Поэтому появился [[deep.gateway-api|Gateway API]].',
      'Picture an office building with one street address. A visitor comes to the reception and names the company they came to see, and the reception sends them to the right floor by its list. The building management runs the building and the reception, and the tenants bring the lines of the list.\n\nIn a cluster the reception is the proxy at the entrance, Traefik or Envoy for example: a program that takes a client’s request and passes it on itself. The proxy gets a request at the shared address, reads the site’s name in the `Host` header (the line of the HTTP request where the browser writes the site’s name from the address bar) and the path, and picks the Service. The first object to describe such a list was [[deep.ingress|Ingress]]: rules “name and path → Service”. It lacked a split of roles, and everything beyond the simplest went into annotations, free-form notes on the object that only a particular proxy understands. That is why the [[deep.gateway-api|Gateway API]] appeared.',
    ),
    text(
      'objects',
      'В Gateway API список разделён на три объекта по тому, кто за что отвечает. [[deep.gatewayclass|GatewayClass]] называет контроллер, который будет строить входы, и ставится вместе с этим контроллером. [[deep.gateway|Gateway]] создаёт команда платформы: адрес, порты и протоколы входа, то есть его слушатели. [[deep.httproute|HTTPRoute]] создают команды приложений в своих пространствах имён: какое имя и какой путь вести к какому сервису. Маршрут называет шлюз в поле `parentRefs`, а шлюз решает, пускать ли маршруты из этого пространства имён, и пишет ответ в `status` маршрута.\n\nМаршрут магазина целиком выглядит так:\n\n```yaml\napiVersion: gateway.networking.k8s.io/v1\nkind: HTTPRoute\nmetadata:\n  name: shop\n  namespace: shop\nspec:\n  parentRefs:\n  - name: traefik-gateway\n    namespace: traefik\n  hostnames:\n  - shop.example\n  rules:\n  - backendRefs:\n    - name: web\n      port: 80\n```\n\n`parentRefs` называет шлюз и его пространство имён, `hostnames` — имена сайта, а `backendRefs` в правиле — сервис и его порт в пространстве имён самого маршрута. Какие пространства имён шлюз пускает, задаёт поле `allowedRoutes` у слушателя. По умолчанию это `from: Same`, то есть только пространство имён самого шлюза, поэтому общий шлюз для команд приложений открывают явно, значением `from: All` или выбором пространств имён по меткам.',
      'In the Gateway API the list is split into three objects by who is responsible for what. A [[deep.gatewayclass|GatewayClass]] names the controller that will build the entrances and is installed together with that controller. A [[deep.gateway|Gateway]] is created by the platform team: the entrance’s address, ports and protocols, that is, its listeners. An [[deep.httproute|HTTPRoute]] is created by application teams in their own namespaces: which name and path lead to which Service. A route names the gateway in the field `parentRefs`, and the gateway decides whether to let in routes from that namespace and writes the answer into the route’s `status`.\n\nThe shop’s route in full looks like this:\n\n```yaml\napiVersion: gateway.networking.k8s.io/v1\nkind: HTTPRoute\nmetadata:\n  name: shop\n  namespace: shop\nspec:\n  parentRefs:\n  - name: traefik-gateway\n    namespace: traefik\n  hostnames:\n  - shop.example\n  rules:\n  - backendRefs:\n    - name: web\n      port: 80\n```\n\n`parentRefs` names the gateway and its namespace, `hostnames` the site’s names, and `backendRefs` in a rule the Service and its port in the route’s own namespace. Which namespaces the gateway lets in is set by the listener’s field `allowedRoutes`. The default is `from: Same`, only the gateway’s own namespace, so a shared gateway is opened to application teams explicitly, with `from: All` or by selecting namespaces by their labels.',
    ),
    ...look(
      'deep.gateway',
      bi(
        'Модель ниже показывает шлюз как щиток с розетками, а маршруты как вилки со шнурами к сервисам. Сначала пройдите по шагам запрос в магазин и посмотрите, какие условия шлюз пишет в маршрут. Затем смените имя в запросе на блог и на несуществующий сайт. Потом разрешите слушателю принимать маршруты только из его собственного пространства имён и спрогнозируйте, что станет с магазином.',
        'The model below shows the gateway as a panel of sockets and the routes as plugs with cords to Services. First step through a request to the shop and see which conditions the gateway writes into the route. Then change the name in the request to the blog and to a site that does not exist. After that let the listener accept routes only from its own namespace and predict what happens to the shop.',
      ),
      bi(
        'Кнопка ▶ ведёт запрос дальше; подсвечен объект, который сейчас работает, а под схемой видно, что покажет `kubectl get httproute`. В «Параметрах» меняются имя в заголовке `Host` и поле `allowedRoutes` слушателя. Переключатели «Сломать» убирают контроллер класса, отправляют маршрут к несуществующему шлюзу или к несуществующему сервису.',
        'The ▶ button moves the request on; the object working now is highlighted, and under the diagram you see what `kubectl get httproute` shows. In “Parameters” you change the name in the `Host` header and the listener’s `allowedRoutes` field. The “Break it” switches remove the class’s controller, or send the route to a gateway or a Service that does not exist.',
      ),
    ),
    quiz('quiz-roles', 'deep.q.m05-gw-roles'),
    sim.term(
      'try-gateway',
      S_GATEWAY,
      {
        ru: 'В кластере работают MetalLB и Traefik со своим классом шлюзов и шлюзом. В пространстве имён `shop` работает сервис `web` на двух подах, а в домашнем каталоге лежит файл `route.yaml` с маршрутом от коллеги. Команда `cluster curl` отправляет запрос из сети офиса, где имя `shop.example` указывает на адрес шлюза. Исправленный маршрут можно записать в тот же файл командой `cat > route.yaml <<EOF`, затем строки манифеста и строка `EOF`, а применить командой `kubectl apply -f route.yaml`.',
        en: 'MetalLB and Traefik run in the cluster, with Traefik’s gateway class and gateway. In namespace `shop` Service `web` runs on two pods, and the home directory holds the file `route.yaml` with a colleague’s route. The command `cluster curl` sends a request from the office network, where the name `shop.example` points at the gateway’s address. The fixed route can be written into the same file with `cat > route.yaml <<EOF`, then the manifest’s lines and the line `EOF`, and applied with `kubectl apply -f route.yaml`.',
      },
      GATEWAY_TASKS,
    ),
    { ...text(
      'ingress-path',
      'До пода прокси запрос доходит путём из прошлых уроков: адрес шлюза выдал MetalLB, правила kube-proxy привели пакет к поду прокси. Дальше прокси сам смотрит в EndpointSlice сервиса из `backendRefs` и отправляет запрос одному из подов напрямую, мимо ClusterIP: так он может сам распределять запросы и повторять неудачные. Схема ниже показывает этот путь целиком и даёт сравнить Ingress и Gateway API на одном маршруте; это справочный материал.',
      'The request reaches the proxy’s pod along the path of the previous lessons: MetalLB gave the gateway’s address, and kube-proxy’s rules brought the packet to the proxy’s pod. From there the proxy itself looks into the EndpointSlice of the Service from `backendRefs` and sends the request to one of the pods directly, past the ClusterIP: that way it can spread the requests and retry failed ones itself. The diagram below shows this path in full and lets you compare Ingress and the Gateway API on one route; it is reference material.',
    ), detail: true },
    {
      id: 'path',
      detail: true,
      kind: 'explainer',
      step: 'look',
      explainer: 'k8s.ingress-path',
      howto: bi(
        'Кнопка ▶ ведёт запрос по одному участку пути. В «Параметрах» выбираются вход в кластер, политика `externalTrafficPolicy`, объект маршрута (Ingress или HTTPRoute) и время ответа пода. Переключатели «Сломать» оставляют сервис без готовых подов или обрывают соединение посреди ответа.',
        'The ▶ button moves the request one hop. In “Parameters” you choose the way into the cluster, the `externalTrafficPolicy`, the route object (Ingress or HTTPRoute) and the pod’s response time. The “Break it” switches leave the Service without ready pods or cut the connection mid-answer.',
      ),
    },
    quiz('quiz-refs', 'deep.q.m05-resolvedrefs'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'Один внешний адрес обслуживает много сайтов: прокси на входе читает имя в заголовке `Host` и выбирает сервис. Ingress описывает это одним объектом. Gateway API делит его по ролям: GatewayClass называет контроллер, Gateway с его слушателями создаёт команда платформы, HTTPRoute создают команды приложений. Почему маршрут не работает, видно по условиям в его `status`: `Accepted` говорит, принял ли его шлюз, а `ResolvedRefs` — нашёлся ли сервис.',
        'One external address serves many sites: the proxy at the entrance reads the name in the `Host` header and picks the Service. Ingress describes this with one object. The Gateway API splits it by roles: GatewayClass names the controller, the platform team creates the Gateway with its listeners, application teams create HTTPRoutes. Why a route does not work shows in the conditions of its `status`: `Accepted` says whether the gateway accepted it, and `ResolvedRefs` whether the Service was found.',
      ),
    },
  ],
};
