// Module 10, lesson 2 «Свой адрес из пула и балансировщик TCP». The second and
// the third way of publishing, split out of the request-path lesson so that it
// stands right before the lab c1.db-external: a LoadBalancer Service with an
// address from the MetalLB pool (the LoadBalancer mode of the ingress-nginx
// addon, served by the KubeVirt cloud controller, and `external: true` of a
// catalog application), the TLS rule the postgres chart writes for an
// external database (it holds for in-cluster clients too), and the TCP
// Balancer with its endpoints, target ports, PROXY header and client networks.
// Facts: packages/apps/postgres (templates/external-svc.yaml, templates/db.yaml
// pg_hba, values.yaml tls.required), packages/apps/kubernetes (kccm),
// packages/apps/tcp-balancer (values.yaml, templates/configmap.yaml,
// templates/service.yaml), Cozystack 1.8.0.

import { bi } from '../../../../core/i18n';
import type { QuizItem } from '../../../../core/types';
import { NAMES, S, figure, lesson, mcq, options, quiz, src, summary, text } from './shared';

export const OWN_ADDRESS_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m10-tcp-mode',
    bi(
      'Команда открыла через TCP Balancer веб-сервер на двух машинах тенанта и поставила `mode: tcp-with-proxy`, чтобы видеть адреса клиентов в журнале. Веб-сервер PROXY protocol не настроен. Что увидят клиенты?',
      'The team exposed a web server on two of the tenant’s machines through a TCP Balancer and set `mode: tcp-with-proxy` to see client addresses in the log. The web server is not set up for the PROXY protocol. What do the clients see?',
    ),
    options(
      [bi('Соединения будут обрываться, потому что веб-сервер не поймёт заголовок PROXY', 'Connections break, because the web server does not understand the PROXY header'), bi('HAProxy отправляет заголовок PROXY первым в каждом соединении, и сервер, который его не ждёт, считает его ошибкой протокола. Либо сервер настраивают на PROXY protocol, либо оставляют режим `tcp`, который чарт ставит по умолчанию.', 'HAProxy sends the PROXY header first in every connection, and a server that does not expect it treats it as a protocol error. Either the server is set up for the PROXY protocol, or the mode stays `tcp`, which the chart sets by default.')],
      [bi('Всё будет работать, а в журнале появятся адреса клиентов', 'Everything works, and client addresses appear in the log'), bi('Адреса клиентов появятся, только если веб-сервер поддерживает заголовок PROXY.', 'Client addresses appear only when the web server can read the PROXY header.')],
      [bi('Балансировщик сам отключит заголовок для этого сервера', 'The balancer turns the header off for this server by itself'), bi('Режим задаётся для всего балансировщика, и HAProxy не проверяет, понимает ли его сервер.', 'The mode is set for the whole balancer, and HAProxy does not check whether the server understands it.')],
    ),
    ['cozy.tcp-balancer'],
  ),
  mcq(
    'cozy.q.c1-m10-way',
    bi('Аналитик хочет подключаться к базе `reports` клиентом psql со своего ноутбука, а не из кластера. Каким путём команде опубликовать базу?', 'An analyst wants to connect to the `reports` database with psql from their laptop, not from the cluster. Which way should the team publish the database?'),
    options(
      [bi('Включить у Postgres `reports` поле `external: true`, чтобы у базы появился свой адрес из пула', 'Set `external: true` on Postgres `reports` so that the database gets its own address from the pool'), bi('Ingress принимает только HTTP и HTTPS, а psql работает по протоколу PostgreSQL. Поле `external` создаёт Service типа LoadBalancer, и MetalLB выдаёт ему адрес из пула.', 'Ingress takes only HTTP and HTTPS, while psql uses the PostgreSQL protocol. The `external` field creates a LoadBalancer Service, and MetalLB gives it an address from the pool.')],
      [bi('Добавить имя базы в `addons.ingressNginx.hosts` кластера front', 'Add the database’s name to `addons.ingressNginx.hosts` of the front cluster'), bi('Этот список управляет правилами для кластера front, а база работает в пространстве имён тенанта, и её протокол не HTTP.', 'This list controls the rules for the front cluster, while the database runs in the tenant’s namespace, and its protocol is not HTTP.')],
      [bi('Создать Ingress в пространстве имён `tenant-academy`, который ведёт на Service `postgres-reports-rw`', 'Create an Ingress in the `tenant-academy` namespace that points to the `postgres-reports-rw` Service'), bi('Ingress описывает правила HTTP по имени сайта и пути. Соединение PostgreSQL через него не пройдёт.', 'An Ingress describes HTTP rules by site name and path. A PostgreSQL connection does not get through it.')],
    ),
    ['cozy.external-service'],
  ),
  mcq(
    'cozy.q.c1-m10-sslmode',
    bi('У Postgres `reports` включён `external: true`, поле `tls` не задано. Аналитик подключается по внешнему адресу с параметром `sslmode=disable`. Что он получит?', 'Postgres `reports` has `external: true`, and the `tls` field is not set. An analyst connects to the external address with `sslmode=disable`. What do they get?'),
    options(
      [bi('Отказ сервера ещё до проверки пароля', 'A rejection from the server before the password is checked'), bi('Если поле `tls.required` не задано, чарт для внешней базы считает его включённым и пишет в pg_hba правило `hostssl`, а за ним `host all all all reject`. Клиент без шифрования получает отказ.', 'When the `tls.required` field is not set, the chart treats it as on for an external database and writes a `hostssl` rule into pg_hba followed by `host all all all reject`. A client without encryption is rejected.')],
      [bi('Обычное подключение без шифрования, как к внутреннему адресу', 'An ordinary connection without encryption, as to the internal address'), bi('Так было бы только при `tls.required: false`.', 'That would happen only with `tls.required: false`.')],
      [bi('Подключение, которое платформа сама переведёт на TLS', 'A connection the platform switches to TLS itself'), bi('Шифрование согласуют клиент и сервер, и с `sslmode=disable` клиент о нём даже не просит.', 'Encryption is agreed between the client and the server, and with `sslmode=disable` the client does not even ask for it.')],
    ),
    ['cozy.external-service'],
  ),
  mcq(
    'cozy.q.c1-m10-internal',
    bi('Сервис отчётов работает в подах тенанта academy и подключается к `postgres-reports-rw` с параметром `sslmode=disable`. Команда включила у Postgres `reports` поле `external: true`, а поле `tls` не трогала. Что станет с сервисом отчётов?', 'The reports service runs in pods of the academy tenant and connects to `postgres-reports-rw` with `sslmode=disable`. The team turned on `external: true` on Postgres `reports` and left the `tls` field alone. What happens to the reports service?'),
    options(
      [bi('Сервер начнёт отклонять его новые подключения', 'The server starts rejecting its new connections'), bi('Правило `host all all all reject` в pg_hba действует на все соединения по сети. Сервер не отличает под тенанта от внешнего клиента, поэтому сервису нужно перейти на `sslmode=require`.', 'The `host all all all reject` rule in pg_hba applies to every network connection. The server cannot tell a tenant pod from an external client, so the service has to move to `sslmode=require`.')],
      [bi('Сервис отчётов продолжит работать без шифрования через внутренний адрес', 'The reports service keeps working without encryption through the internal address'), bi('Чарт пишет одно правило pg_hba для всего сервера, а не для отдельного Service.', 'The chart writes one pg_hba rule for the whole server, not for a single Service.')],
      [bi('Платформа сама переведёт его соединения на TLS', 'The platform switches its connections to TLS itself'), bi('Шифрование выбирает клиент параметром `sslmode`, и платформа его соединения не меняет.', 'The client chooses encryption with its `sslmode` parameter, and the platform does not change its connections.')],
    ),
    ['cozy.external-service'],
  ),
  mcq(
    'cozy.q.c1-m10-tcp',
    bi('Старая программа выгрузок работает на двух виртуальных машинах тенанта и принимает HTTPS на порту 8443. Её нужно открыть по адресу из пула, но только для сети офиса `203.0.113.0/24`. Какие значения TCP Balancer это делают?', 'An old export program runs on two virtual machines of the tenant and takes HTTPS on port 8443. It has to be opened at an address from the pool, but only to the office network `203.0.113.0/24`. Which TCP Balancer values do that?'),
    options(
      [bi('`httpAndHttps.endpoints` с адресами машин, `targetPorts.https: 8443`, `whitelist` с сетью офиса, `whitelistHTTP: true`, `external: true`', '`httpAndHttps.endpoints` with the machines’ addresses, `targetPorts.https: 8443`, `whitelist` with the office network, `whitelistHTTP: true`, `external: true`'), bi('Балансировщик принимает соединения на порту 443 и передаёт их на порт 8443 машин. Поле `whitelistHTTP` включает проверку сети клиента, а `external` даёт Service адрес из пула.', 'The balancer takes connections on port 443 and passes them to port 8443 of the machines. The `whitelistHTTP` field turns on the check of the client’s network, and `external` gives the Service an address from the pool.')],
      [bi('`httpAndHttps.endpoints` с адресами машин, `targetPorts.https: 8443`, `whitelist` с сетью офиса, `external: true`', '`httpAndHttps.endpoints` with the machines’ addresses, `targetPorts.https: 8443`, `whitelist` with the office network, `external: true`'), bi('Для портов HTTP и HTTPS чарт добавляет проверку сети только при `whitelistHTTP: true`, а без него балансировщик пустит всех.', 'For the HTTP and HTTPS ports the chart adds the network check only with `whitelistHTTP: true`, and without it the balancer lets everyone in.')],
      [bi('`httpAndHttps.endpoints` с адресами машин, `targetPorts.https: 8443`, `whitelist` с сетью офиса, `whitelistHTTP: true`', '`httpAndHttps.endpoints` with the machines’ addresses, `targetPorts.https: 8443`, `whitelist` with the office network, `whitelistHTTP: true`'), bi('Без `external` чарт создаёт Service типа ClusterIP, и снаружи до балансировщика не дотянуться.', 'Without `external` the chart creates a ClusterIP Service, and the balancer cannot be reached from outside.')],
    ),
    ['cozy.tcp-balancer'],
  ),
];

const EXTERNAL = `# packages/apps/postgres/templates/external-svc.yaml (Cozystack 1.8.0, trimmed)
{{- if .Values.external }}
kind: Service
metadata:
  name: {{ .Release.Name }}-external-write
spec:
  type: LoadBalancer
  externalTrafficPolicy: Local
  ports:
  - name: postgres
    port: 5432
  selector:
    cnpg.io/cluster: {{ .Release.Name }}
    role: primary
{{- end }}`;

const TCP = `apiVersion: apps.cozystack.io/v1alpha1
kind: TCPBalancer
metadata:
  name: exports
  namespace: tenant-academy
spec:
  external: true
  httpAndHttps:
    mode: tcp-with-proxy
    targetPorts:
      http: 80
      https: 443
    endpoints:
    - 10.244.3.17
    - 10.244.5.40
  whitelistHTTP: true
  whitelist:
  - 203.0.113.0/24`;

export const ownAddress = lesson({
  slug: 'own-address',
  title: bi('Свой адрес из пула и балансировщик TCP', 'An address of its own and the TCP Balancer'),
  summary: bi(
    'Сервис, который работает не по HTTP, публикуют своим адресом из пула MetalLB: его получает Service типа LoadBalancer, а у приложений каталога его включает поле `external: true`. Урок показывает, какой Service создаёт чарт Postgres, почему после этого сервер требует TLS от всех клиентов, в том числе от подов тенанта, и когда вместо этого берут приложение каталога TCP Balancer.',
    'A service that does not use HTTP is published at an address of its own from the MetalLB pool: a LoadBalancer Service gets one, and for catalog applications the `external: true` field turns it on. The lesson shows which Service the Postgres chart creates, why the server then requires TLS from every client, tenant pods included, and when the catalog application TCP Balancer is used instead.',
  ),
  introduces: ['cozy.external-service', 'cozy.tcp-balancer'],
  uses: ['cozy.tenant', 'cozy.tenant-ingress', 'cozy.metallb', 'cozy.ingress-proxied', 'cozy.application', 'cozy.cloudnative-pg', 'k8s.service'],
  minutes: 15,
  sources: src([S.postgresApp, S.postgresChart, S.kccm, S.metallb, S.metallbL2, S.metallbAnnounce, S.l2Advertisement, S.pgSsl, S.tcpBalancer, S.tcpChart]),
  sections: [
    text(
      'hook',
      'Аналитику финансового отдела нужно подключаться к базе `reports` клиентом psql со своего ноутбука. Прошлый урок провёл по имени запрос HTTPS, но ingress принимает только HTTP и HTTPS, а psql работает по протоколу PostgreSQL. Этот урок разбирает два других пути публикации: свой адрес из пула MetalLB и приложение каталога TCP Balancer. После него вы включите внешний адрес у базы в лабораторной и будете знать, что при этом меняется для всех её клиентов.',
      'An analyst from the finance department needs to connect to the `reports` database with psql from their laptop. The previous lesson followed an HTTPS request by name, but ingress takes only HTTP and HTTPS, while psql uses the PostgreSQL protocol. This lesson covers the two other ways of publishing: an address of its own from the MetalLB pool and the catalog application TCP Balancer. After it you will enable an external address for the database in the lab and know what that changes for all of its clients.',
      'hook',
    ),
    text(
      'own-address',
      `Свой адрес из пула получает любой Service типа LoadBalancer: MetalLB выдаёт ему адрес, и по этому адресу клиент может работать по любому протоколу TCP. Такой путь есть и у кластера, и у приложений каталога. Если перевести дополнение ingress-nginx кластера в режим LoadBalancer, контроллер кластера получит Service типа LoadBalancer. Облачный контроллер KubeVirt, который чарт ставит рядом с каждым кластером тенанта, создаст для контроллера кластера Service в \`tenant-academy\`, и MetalLB выдаст адрес, например ${NAMES.lbIp}. Правило в ingress тенанта при этом исчезнет, поэтому имя нужно связать с новым адресом записью DNS. Сколько таких адресов получит команда, решает платформенная команда: адрес из пула расходует квоту тенанта, только если в его \`resourceQuotas\` задан ключ \`services.loadbalancers\`, а без этого ключа число адресов ограничено лишь размером пула.\n\nПриложения каталога получают [[cozy.external-service|внешний адрес]] полем \`external: true\`. Для Postgres чарт создаёт Service \`postgres-<имя>-external-write\`, который ведёт только на основной экземпляр:`,
      `Any LoadBalancer Service gets an address of its own from the pool: MetalLB gives it an address, and at that address a client can use any TCP protocol. This way is open to both a cluster and catalog applications. If the cluster’s ingress-nginx addon is switched to LoadBalancer mode, the cluster’s controller gets a LoadBalancer Service. The KubeVirt cloud controller, which the chart installs next to every tenant cluster, creates a Service for the cluster’s controller in \`tenant-academy\`, and MetalLB gives it an address such as ${NAMES.lbIp}. The rule in the tenant ingress disappears at the same time, so the name has to be tied to the new address with a DNS record. How many such addresses a team gets is up to the platform team: an address from the pool counts against the tenant’s quota only if its \`resourceQuotas\` sets the \`services.loadbalancers\` key, and without that key only the size of the pool limits the number of addresses.\n\nCatalog applications get an [[cozy.external-service|external address]] with the \`external: true\` field. For Postgres the chart creates the \`postgres-<name>-external-write\` Service, which points only to the primary:`,
    ),
    figure('external', EXTERNAL),
    // Verified: Cozystack v1.8.0 hack/e2e-post-install-prep.sh (L2Advertisement for the pool cozystack),
    // postgres/templates/external-svc.yaml (externalTrafficPolicy: Local, selector role: primary),
    // MetalLB v0.16.1 speaker/layer2_controller.go ShouldAnnounce (Local: nodesWithEndpoint), concepts/layer2.
    text(
      'failover-address',
      'MetalLB на платформе курса работает в режиме L2, как его настраивают и тесты самой Cozystack 1.8.0. В этом режиме адрес из пула объявляет в локальной сети один узел, и весь входящий трафик этого адреса проходит через него. У Service `postgres-<имя>-external-write` задано `externalTrafficPolicy: Local`, и для такого Service MetalLB выбирает объявляющий узел только среди узлов, где работает готовый под этого Service, то есть основной экземпляр базы. Когда база переключается на другой экземпляр, CloudNativePG помечает новый основной под ролью `primary`, Service начинает вести на него, и MetalLB объявляет адрес уже с узла нового основного экземпляра. Адрес базы при этом не меняется, но открытые соединения обрываются, и клиенты подключаются заново, как только новый основной экземпляр начал принимать соединения.',
      'MetalLB on the platform of the course runs in L2 mode, as Cozystack 1.8.0 configures it in its own tests. In this mode one node announces an address of the pool to the local network, and all incoming traffic of that address goes through that node. The `postgres-<name>-external-write` Service has `externalTrafficPolicy: Local`, and for such a Service MetalLB picks the announcing node only among the nodes that run a ready pod of the Service, that is, the database primary. When the database fails over to another instance, CloudNativePG labels the new primary pod with the `primary` role, the Service starts pointing to it, and MetalLB announces the address from the node of the new primary. The database keeps its address, but open connections break, and clients connect again as soon as the new primary accepts connections.',
    ),
    quiz('check-way', 'cozy.q.c1-m10-way'),
    text(
      'external-tls',
      'Внешний адрес видят все, кто может до него дотянуться, поэтому чарт Postgres защищает его шифрованием. Если поле `tls.required` не задано, чарт для внешней базы считает его включённым: он пишет в правила доступа PostgreSQL (pg_hba) строку `hostssl` для соединений с TLS, а за ней `host all all all reject`, и клиент без шифрования получает отказ. Это правило действует на все соединения по сети, в том числе от подов тенанта, потому что сервер не может отличить под от внешнего клиента. Сервис, который подключается к `postgres-reports-rw` с `sslmode=disable`, после включения `external` тоже получит отказ, поэтому внутренние сервисы переводят хотя бы на `sslmode=require` до того, как открывают базу наружу. Поле `tls.required: false` вернуло бы им доступ без шифрования, но тогда без шифрования стал бы доступен и внешний адрес.\n\nПараметр `sslmode=require` шифрует канал, но не проверяет сертификат сервера, поэтому от подмены сервера на пути не защищает. Внешний клиент подключается с `sslmode=verify-full`: он проверяет, что сертификат выписан центром сертификации тенанта на это имя. Сертификат центра лежит в секрете `postgres-reports.tenant-ca`, который команда читает через `tenantsecrets`, а внешние имена чарт добавляет в сертификат сервера. Пароль пользователя команда выдаёт через Credentials API, как в модуле 3, и открывает внешний доступ только пользователю с правом чтения и только на время, пока он нужен. Когда внешний доступ больше не нужен, поле `external` выключают, и Service вместе с адресом исчезает.',
      'An external address is visible to anyone who can reach it, so the Postgres chart protects it with encryption. When the `tls.required` field is not set, the chart treats it as on for an external database: it writes a `hostssl` line for TLS connections into PostgreSQL’s access rules (pg_hba), followed by `host all all all reject`, and a client without encryption is rejected. This rule applies to every network connection, tenant pods included, because the server cannot tell a pod from an external client. A service that connects to `postgres-reports-rw` with `sslmode=disable` is rejected too once `external` is on, so internal services are moved to at least `sslmode=require` before the database is opened to the outside. The `tls.required: false` field would give them plaintext access back, but then the external address would accept plaintext as well.\n\nThe parameter `sslmode=require` encrypts the channel but does not check the server’s certificate, so it does not protect against a server swapped on the way. An external client connects with `sslmode=verify-full`: it checks that the certificate was issued by the tenant’s certificate authority for this name. The authority’s certificate is in the `postgres-reports.tenant-ca` secret, which the team reads through `tenantsecrets`, and the chart adds the external names to the server certificate. The team issues the user’s password through the Credentials API, as in module 3, and opens external access only to a read-only user and only for as long as it is needed. When external access is no longer needed, the `external` field is turned off, and the Service goes away together with the address.',
    ),
    quiz('check-sslmode', 'cozy.q.c1-m10-sslmode', 'cozy.q.c1-m10-internal'),
    text(
      'tcp',
      'Третий путь открывает приложение каталога [[cozy.tcp-balancer|TCP Balancer]]: его HAProxy принимает соединения на портах 80 и 443 и передаёт их на перечисленные адреса, ничего не расшифровывая. Балансировщик берут, когда сервис работает не в подах, а, например, на виртуальных машинах тенанта, и соединения нужно разложить между ними или пустить только клиентов из известных сетей. В поле `httpAndHttps.endpoints` перечисляют адреса машин, в `targetPorts` — порты, на которые балансировщик передаёт соединения, а режим `tcp-with-proxy` добавляет к соединению заголовок PROXY с адресом клиента; его включают, только если сервис на машинах понимает PROXY protocol, иначе соединения будут обрываться, а по умолчанию чарт ставит режим `tcp`. Поле `whitelistHTTP: true` пускает только клиентов из сетей, перечисленных в `whitelist`, а `external: true` даёт балансировщику свой адрес из пула; без него чарт создаёт Service типа ClusterIP, доступный только внутри платформы:',
      'The third way is the catalog application [[cozy.tcp-balancer|TCP Balancer]]: its HAProxy takes connections on ports 80 and 443 and passes them to the listed endpoints without decrypting anything. The balancer is used when a service runs outside pods, for example on the tenant’s virtual machines, and connections have to be spread over them or only clients from known networks may come in. The `httpAndHttps.endpoints` field lists the machines’ addresses, `targetPorts` the ports the balancer passes connections to, and the mode `tcp-with-proxy` adds a PROXY header with the client’s address to the connection; it is turned on only if the service on the machines understands the PROXY protocol, otherwise connections break, and by default the chart sets the mode `tcp`. The `whitelistHTTP: true` field lets in only clients from the networks listed in `whitelist`, and `external: true` gives the balancer an address of its own from the pool; without it the chart creates a ClusterIP Service reachable only from inside the platform:',
    ),
    figure('tcp-values', TCP),
    quiz('check-tcp', 'cozy.q.c1-m10-tcp', 'cozy.q.c1-m10-tcp-mode'),
    summary(
      'Сервис, который работает не по HTTP, публикуют своим адресом из пула: его получает Service типа LoadBalancer, у кластера — в режиме LoadBalancer дополнения ingress-nginx, у Postgres — по полю `external: true`. Внешний Service базы ведёт только на основной экземпляр, а сервер с этого момента требует TLS от всех клиентов по сети, в том числе от подов тенанта. TCP Balancer передаёт соединения на перечисленные адреса без расшифровки и пускает только нужные сети, если включён `whitelistHTTP`.',
      'A service that does not use HTTP is published at an address of its own from the pool: a LoadBalancer Service gets it, for a cluster in the LoadBalancer mode of the ingress-nginx addon, for Postgres with the `external: true` field. The database’s external Service points only to the primary, and from then on the server requires TLS from every network client, tenant pods included. A TCP Balancer passes connections to the listed endpoints without decrypting them and lets in only the chosen networks when `whitelistHTTP` is on.',
    ),
  ],
});
