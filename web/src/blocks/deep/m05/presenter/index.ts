// The presenter layer of module 5, kept beside the lessons as in module 1:
// per lesson, per section id, the minutes, what the presenter shows, the
// expected answer and what to drop when short of time; per lesson and for the
// module, what to prepare. The module index puts it onto the lessons.
import { bi, type Bi } from '../../../../core/i18n';
import type { LessonId, PresenterNote } from '../../../../core/types';
import { CNI_PRESENTER } from './cni';
import { NODES_PRESENTER } from './nodes';
import { SERVICE_DNAT_PRESENTER } from './service-dnat';
import { SERVICES_PRESENTER } from './services';
import { DNS_PRESENTER } from './dns';
import { NETPOL_PRESENTER } from './netpol';
import { GATEWAY_PRESENTER } from './gateway';

export const PRESENTER: Record<LessonId, Record<string, PresenterNote>> = {
  'deep.cni-plugin': CNI_PRESENTER,
  'deep.node-routes': NODES_PRESENTER,
  'deep.service-dnat': SERVICE_DNAT_PRESENTER,
  'deep.services': SERVICES_PRESENTER,
  'deep.cluster-dns': DNS_PRESENTER,
  'deep.netpol': NETPOL_PRESENTER,
  'deep.gateway': GATEWAY_PRESENTER,
};

/** What the presenter of the whole module prepares: shown on the module plan in presenter mode. */
export const MODULE_NOTE = bi(
  'Модуль удобно провести за три занятия: сеть подов на узле и между узлами (95 минут), Service от правил DNAT до kube-proxy (90 минут), затем имена, сетевые политики и вход снаружи (95 минут). Первые три урока идут на учебной машине Linux в браузере, а остальные четыре в симуляторе кластера, который загружается сразу. Попросите слушателей запустить машину урока, как только начнёте рассказывать урок: её первая загрузка занимает время.\n\nУроки 4–7 опираются на второй, третий и четвёртый модули: метки и селекторы, Deployment, проверки готовности, пространства имён Kubernetes и манифесты. Если группа их не проходила, перед уроком о сервисах потратьте пять минут на метку и селектор, на поля `port` и `targetPort` сервиса и на то, что пространство имён Kubernetes — папка объектов, а не сетевое пространство ядра.',
  'The module fits three sessions: the pod network on a node and between nodes (95 minutes), the Service from DNAT rules to kube-proxy (90 minutes), then names, network policies and the way in from outside (95 minutes). The first three lessons run on a Linux lab machine in the browser, and the other four in the cluster simulator, which starts at once. Ask learners to start the lesson machine as soon as you begin the lesson: its first boot takes a while.\n\nLessons 4–7 build on modules 2–4: labels and selectors, Deployments, readiness checks, Kubernetes namespaces and manifests. If the group has not taken them, spend five minutes before the lesson on Services on a label and a selector, on a Service’s fields `port` and `targetPort`, and on a Kubernetes namespace being a folder of objects rather than a kernel network namespace.',
);

/** Notes for the presenter of a whole lesson: what to prepare and what to watch. */
export const LESSON_NOTES: Record<LessonId, Bi> = {
  'deep.cni-plugin': bi(
    'Задания урока идут на одной машине и опираются друг на друга: под `pod-a` из шага с командой `ADD` нужен в следующих шагах. Попросите слушателей не перезапускать машину до конца урока. Если спросят, почему в их кластере нет моста `cni0`: у Calico и Cilium моста нет, они прописывают маршрут к каждому поду или ставят программы eBPF.',
    'The tasks of the lesson run on one machine and build on each other: the pod `pod-a` from the step with the command `ADD` is needed in the steps after it. Ask learners not to restart the machine until the end of the lesson. If asked why their cluster has no bridge `cni0`: Calico and Cilium have no bridge, they add a route to every pod or load eBPF programs.',
  ),
  'deep.node-routes': bi(
    'Узлы `node1` и `node2` на машине урока — пространства имён на одной машине Linux, соединённые общим коммутатором. Маршруты из одного шага убираются в следующем, поэтому машину до конца урока не перезапускают. На вопрос об облаке: MTU сети узлов там бывает меньше 1500 (в GCP по умолчанию 1460), поэтому плагин берёт MTU с интерфейса узла и вычитает из него 50 байт.',
    'The nodes `node1` and `node2` on the lesson machine are namespaces on one Linux machine, joined by a shared switch. The routes from one step are removed in the next, so the machine is not restarted until the end of the lesson. On the cloud question: the node network’s MTU there may be below 1500 (1460 by default in GCP), so the plugin takes the MTU from the node’s interface and subtracts 50 bytes.',
  ),
  'deep.service-dnat': bi(
    'Главная ловушка урока — запрос из пода, который зависает без сообщения об ошибке, пока не включён `br_netfilter`. Не включайте модуль заранее: группа должна увидеть зависший запрос.',
    'The lesson’s main trap is the request from a pod that hangs without an error message until `br_netfilter` is on. Do not turn the module on beforehand: the group should see the hanging request.',
  ),
  'deep.services': bi(
    'Урок идёт в симуляторе кластера. На вопросы зала о других режимах: в режиме IPVS адреса сервисов назначены интерфейсу `kube-ipvs0` и отвечают на ping, режим nftables устроен как iptables, а Cilium обходится без kube-proxy, это тема отдельного модуля. Внешний адрес LoadBalancer в облаке выдаёт cloud-controller-manager.',
    'The lesson runs in the cluster simulator. On the room’s questions about other modes: in IPVS mode the Service addresses sit on the interface `kube-ipvs0` and answer ping, the nftables mode works like iptables, and Cilium does without kube-proxy, which is the subject of a separate module. In a cloud, cloud-controller-manager hands out the LoadBalancer address.',
  ),
  'deep.cluster-dns': bi(
    'Урок идёт в симуляторе кластера, подготовка не нужна.',
    'The lesson runs in the cluster simulator, and needs no preparation.',
  ),
  'deep.netpol': bi(
    'Урок идёт в симуляторе кластера, где политики исполняет плагин сети с их поддержкой. В модели урока есть переключатель на flannel, на нём видно, что без такого плагина политика ничего не закрывает.',
    'The lesson runs in the cluster simulator, where a network plugin that supports policies enforces them. The lesson’s model has a switch to flannel, which shows that without such a plugin a policy closes nothing.',
  ),
  'deep.gateway': bi(
    'Урок идёт в симуляторе кластера, где уже стоят класс шлюзов `traefik` и общий шлюз `traefik-gateway`. Маршрут коллеги с ошибкой в имени сервиса лежит в файле `route.yaml`.',
    'The lesson runs in the cluster simulator, where the gateway class `traefik` and the shared gateway `traefik-gateway` are already in place. The colleague’s route with the wrong Service name lies in the file `route.yaml`.',
  ),
  'deep.m05.lab-podnet': bi(
    'Домашняя лабораторная. Поломок четыре: туннель на `node2` создан с номером сети 43 вместо 42, на `node1` выключена пересылка, у `pod-c` нет маршрута по умолчанию, а у подов MTU 1500 при туннеле 1450.',
    'A homework lab. There are four breaks: the tunnel on `node2` was created with network number 43 instead of 42, forwarding is off on `node1`, `pod-c` has no default route, and the pods have MTU 1500 with a 1450 tunnel.',
  ),
  'deep.m05.lab-ladder': bi(
    'Домашняя лабораторная. CoreDNS уменьшен до нуля подов, у сервиса `web` указан `targetPort` 8080 при порте контейнера 80, в селекторе сервиса `pay` опечатка `pya`, а в пространстве имён `pay` стоит запрет по умолчанию без разрешения для `shop`.',
    'A homework lab. CoreDNS is scaled to zero pods, the Service `web` has `targetPort` 8080 while the container’s port is 80, the selector of the Service `pay` has the typo `pya`, and the namespace `pay` has a default deny without an allowance for `shop`.',
  ),
  'deep.m05.lab-sites': bi(
    'Домашняя лабораторная. Нужны два маршрута HTTPRoute, каждый в своём пространстве имён и с `parentRefs` на `traefik-gateway`.',
    'A homework lab. It takes two HTTPRoutes, each in its own namespace and with `parentRefs` to `traefik-gateway`.',
  ),
  'deep.m05.final': bi(
    'Проверка по модулю занимает около десяти минут, её удобно провести в конце третьего занятия. Ответы: адреса подов в EndpointSlice пишет контроллер в kube-controller-manager, цепочки KUBE-SVC — kube-proxy, адрес LoadBalancer — MetalLB, адрес на `eth0` пода — плагин CNI, HTTPRoute — команда приложения. В политике ошибка в строке 10: вместо `podSelector` нужен `namespaceSelector`. Маршрут на `node1` ведёт через `192.168.56.12`. MTU подов при сети в 9000 байт — 8950. Путь запроса: адрес от MetalLB, правила kube-proxy до пода прокси, маршрут по заголовку Host, адреса подов сервиса из `backendRefs` в EndpointSlice, запрос прямо в под приложения мимо ClusterIP.',
    'The quiz takes about ten minutes, and fits the end of the third session. Answers: the controller in kube-controller-manager writes the pod addresses into the EndpointSlice, kube-proxy writes the KUBE-SVC chains, MetalLB hands out the LoadBalancer address, the CNI plugin puts the address on the pod’s `eth0`, and the application team writes the HTTPRoute. The policy’s mistake is on line 10: it needs `namespaceSelector` instead of `podSelector`. The route on `node1` goes through `192.168.56.12`. The pods’ MTU on a 9000-byte network is 8950. The request’s path: the address from MetalLB, the kube-proxy rules to the proxy’s pod, the route by the Host header, the pod addresses of the Service from `backendRefs` in its EndpointSlice, the request straight to the application’s pod past the ClusterIP.',
  ),
};
