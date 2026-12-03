// Module 5, lesson 5 «Имена в кластере: CoreDNS». The core idea first, as a
// phone book of the building: a short name works inside your own department,
// a longer one across departments. Then resolv.conf of a pod, short and
// cross-namespace names, a headless Service, and the cost of ndots:5.

import { bi } from '../../../core/i18n';
import type { Lesson, QuizItem } from '../../../core/types';
import { DNS_TASKS, S_DNS, sim } from './sim';
import { mcq, options, quiz, text } from '../shared';
import { src } from '../sources';
import { N } from './sources';

export const DNS_QUIZ: QuizItem[] = [
  mcq(
    'deep.q.m05-ndots',
    bi(
      'Приложение в поде обращается к `api.github.com` тысячу раз в минуту, и CoreDNS заметно нагружен. Сколько запросов DNS уходит на каждое такое обращение при `ndots:5` и трёх суффиксах поиска, если не считать кэш?',
      'An application in a pod calls `api.github.com` a thousand times a minute, and CoreDNS is noticeably loaded. How many DNS queries go out for every such call with `ndots:5` and three search suffixes, not counting the cache?',
    ),
    options(
      [bi('Восемь: четыре варианта имени, и на каждый уходят вопросы A и AAAA.', 'Eight: four candidate names, and each gets an A and an AAAA query.'), bi('В имени две точки, меньше пяти, поэтому резолвер сначала пробует три суффикса кластера и только потом имя как есть, и для каждого варианта спрашивает адреса IPv4 и IPv6. Точка в конце, `api.github.com.`, оставила бы два запроса.', 'The name has two dots, fewer than five, so the resolver first tries the three cluster suffixes and only then the name as it is, asking for IPv4 and IPv6 addresses for each. A final dot, `api.github.com.`, would leave two queries.')],
      [bi('Два: A и AAAA для самого имени, оно ведь внешнее.', 'Two: A and AAAA for the name itself, since it is external.'), bi('Резолвер не знает, внешнее ли имя; он смотрит только на число точек.', 'The resolver does not know whether a name is external; it only looks at the number of dots.')],
      [bi('Четыре: три имени с суффиксами кластера и имя как есть.', 'Four: three names with the cluster suffixes and the name as it is.'), bi('Вариантов имени четыре, но на каждый уходят два вопроса: A и AAAA.', 'There are four candidate names, but each gets two queries: A and AAAA.')],
    ),
    ['deep.ndots'],
  ),
];

export const dnsLesson: Lesson = {
  id: 'deep.cluster-dns',
  block: 'deep',
  title: bi('Имена в кластере: CoreDNS', 'Names in a cluster: CoreDNS'),
  summary: bi(
    'CoreDNS отвечает на имена сервисов вида `имя.пространство.svc.cluster.local`. Под знает его адрес и список суффиксов из своего `/etc/resolv.conf`, поэтому внутри своего пространства имён хватает короткого имени, а в чужом нужно дописать пространство имён. Headless-сервис вместо одного адреса возвращает адреса всех подов.',
    'CoreDNS answers Service names of the form `name.namespace.svc.cluster.local`. A pod knows its address and the list of suffixes from its `/etc/resolv.conf`, so within its own namespace a short name is enough, and for another namespace the namespace has to be added. A headless Service returns the addresses of all pods instead of one address.',
  ),
  introduces: ['deep.coredns', 'deep.service-name', 'deep.ndots', 'deep.headless'],
  uses: ['deep.service', 'deep.clusterip', 'deep.endpointslice', 'deep.dnat'],
  tier: 'core',
  minutes: 30,
  sources: src([N.dns, N.coredns, N.resolvConf], [N.dnsRu, N.coredns, N.resolvConf]),
  sections: [
    text(
      'hook',
      'Адрес сервиса не меняется, но и запоминать его никто не хочет: в манифестах и настройках приложений пишут имена. Кто-то должен превращать имя `web` в ClusterIP, и делать это так, чтобы `web` в одном пространстве имён не путался с `web` в другом. Здесь пространство имён — не сетевое пространство ядра из первых уроков модуля, а папка объектов Kubernetes: сервис `web` в папке `shop` и сервис `web` в папке `blog` — два разных сервиса.',
      'A Service’s address does not change, but nobody wants to remember it either: manifests and application settings use names. Someone has to turn the name `web` into a ClusterIP, and in such a way that `web` in one namespace is not confused with `web` in another. A namespace here is not the kernel’s network namespace of the module’s first lessons but a folder of Kubernetes objects: Service `web` in folder `shop` and Service `web` in folder `blog` are two different Services.',
      'hook',
    ),
    text(
      'idea',
      'Представьте внутренний телефонный справочник большой компании. Внутри своего отдела вы звоните коллеге по имени, и справочник ищет его сначала в вашем отделе. Чтобы позвонить в соседний отдел, к имени добавляют название отдела, а полное имя с названием компании работает откуда угодно.\n\nВ кластере справочник — [[deep.coredns|CoreDNS]], сервер DNS, который читает сервисы из API. Полное [[deep.service-name|имя сервиса]] выглядит как `web.shop.svc.cluster.local`: имя, пространство имён, слово `svc` и домен кластера. Kubelet записывает в `/etc/resolv.conf` каждого пода адрес сервера DNS и список суффиксов, начиная с пространства имён самого пода. Адрес этот — ClusterIP сервиса `kube-dns`, за которым стоят поды CoreDNS, поэтому сам запрос DNS доходит до них через правила DNAT из урока о сервисах. Резолвер — часть системной библиотеки в программе, которая превращает имя в адрес: он читает `resolv.conf` и пробует суффиксы по очереди.',
      'Picture the internal phone book of a large company. Within your own department you call a colleague by name, and the book looks for them in your department first. To call another department you add the department’s name, and the full name with the company’s name works from anywhere.\n\nIn a cluster the phone book is [[deep.coredns|CoreDNS]], a DNS server that reads Services from the API. The full [[deep.service-name|Service name]] looks like `web.shop.svc.cluster.local`: the name, the namespace, the word `svc` and the cluster domain. Kubelet writes the DNS server’s address and a list of suffixes into every pod’s `/etc/resolv.conf`, starting with the pod’s own namespace. That address is the ClusterIP of Service `kube-dns`, behind which the CoreDNS pods stand, so the DNS query itself reaches them through the DNAT rules of the lesson on Services. The resolver is the part of the system library in a program that turns a name into an address: it reads `resolv.conf` and tries the suffixes in turn.',
    ),
    sim.term(
      'try-dns',
      S_DNS,
      {
        ru: 'В пространстве имён `shop` работает сервис `web` на двух подах и под `client` с `nslookup` и `curl`, в пространстве имён `prod` — сервис `api`.',
        en: 'In namespace `shop` Service `web` runs on two pods, together with pod `client` with `nslookup` and `curl`; in namespace `prod` there is Service `api`.',
      },
      DNS_TASKS.slice(0, 3),
    ),
    text(
      'headless',
      'Иногда приложению нужен не один адрес, а все поды сразу, например клиенту базы данных, который сам выбирает ведущий узел. Для этого делают [[deep.headless|headless-сервис]]: в нём `clusterIP: None`, правил kube-proxy для него нет, а CoreDNS на его имя возвращает адреса всех готовых подов из EndpointSlice.',
      'Sometimes an application needs not one address but all pods at once, for example a database client that picks the leader itself. For that there is the [[deep.headless|headless Service]]: it has `clusterIP: None`, kube-proxy writes no rules for it, and CoreDNS answers its name with the addresses of all ready pods from the EndpointSlice.',
    ),
    sim.term(
      'try-headless',
      S_DNS,
      {
        ru: 'Тот же кластер в исходном состоянии. Манифест удобно записать в файл командой `cat > web-pods.yaml <<EOF`, затем строки манифеста и строка `EOF`, а применить командой `kubectl apply -f web-pods.yaml`.',
        en: 'The same cluster in its initial state. A manifest is easiest written into a file with `cat > web-pods.yaml <<EOF`, then the manifest’s lines and the line `EOF`, and applied with `kubectl apply -f web-pods.yaml`.',
      },
      DNS_TASKS.slice(3),
    ),
    text(
      'ndots',
      'Строка `options ndots:5` в `resolv.conf` значит: если в имени меньше пяти точек, сначала пробовать его со всеми суффиксами, и только потом как есть. Для имён сервисов это удобно, а у внешних имён есть цена, и её показывает схема ниже. Для неё важен параметр [[deep.ndots|ndots]].',
      'The line `options ndots:5` in `resolv.conf` means: if a name has fewer than five dots, try it with all suffixes first and only then as it is. For Service names this is convenient, but external names pay a price, and the diagram below shows it. The parameter that matters for it is [[deep.ndots|ndots]].',
    ),
    { id: 'look-intro', kind: 'text', step: 'look', body: bi(
      'Выберите имя, которое ищет приложение, и пройдите запросы резолвера по шагам. Начните с `web`, затем `web.prod`, затем `api.github.com` и сравните, сколько запросов ушло в CoreDNS до ответа. Последним выберите имя с точкой на конце.',
      'Pick the name the application looks up and step through the resolver’s queries. Start with `web`, then `web.prod`, then `api.github.com`, and compare how many queries went to CoreDNS before the answer. Pick the name with a final dot last.',
    ) },
    {
      id: 'look',
      kind: 'explainer',
      step: 'look',
      explainer: 'k8s.ndots',
      howto: bi(
        'Кнопка ▶ отправляет следующий запрос резолвера; карточка на линии показывает имя, которое он спрашивает, и ответ. В «Параметрах» меняются имя, значение `ndots` и кэш CoreDNS. Переключатели «Сломать» останавливают CoreDNS или убирают из его настроек пересылку внешних имён.',
        'The ▶ button sends the resolver’s next query; the card on the line shows the name it asks and the answer. In “Parameters” you change the name, the value of `ndots` and the CoreDNS cache. The “Break it” switches stop CoreDNS or remove the forwarding of external names from its settings.',
      ),
    },
    quiz('quiz', 'deep.q.m05-ndots'),
    {
      id: 'summary',
      kind: 'callout',
      tone: 'note',
      step: 'review',
      body: bi(
        'CoreDNS отвечает на имена `имя.пространство.svc.cluster.local` по сервисам из API. Под спрашивает его по адресу из `/etc/resolv.conf` и перебирает суффиксы, поэтому внутри своего пространства имён хватает `web`, а в чужом нужно `api.prod`. Headless-сервис возвращает адреса всех готовых подов. Из-за `ndots:5` внешнее имя без точки на конце стоит шести лишних запросов: по два на каждый суффикс.',
        'CoreDNS answers names `name.namespace.svc.cluster.local` from the Services in the API. A pod asks it at the address from `/etc/resolv.conf` and tries the suffixes, so within its own namespace `web` is enough, and for another one `api.prod` is needed. A headless Service returns the addresses of all ready pods. Because of `ndots:5`, an external name without a final dot costs six extra queries: two per suffix.',
      ),
    },
  ],
};
