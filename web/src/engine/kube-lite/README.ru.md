# kube-lite: симулятор Kubernetes

[English](README.md) · Русский

kube-lite моделирует кластер Kubernetes и работает в браузере, внутри модельной Linux-машины из [движка терминала](../terminal/README.ru.md). В нём есть хранилище объектов с подпиской на изменения, небольшой API-сервер с подстановкой значений по умолчанию и проверкой объектов, контроллеры, планировщик, kubelet на каждом узле, сеть кластера с CoreDNS, kube-proxy и NetworkPolicy, а также команды `kubectl` и `helm`, выводящие то же, что настоящие программы. Ученик работает с ним как с кластером k3s из трёх узлов, а курс проверяет результат через раздел фактов `k8s`, который устроен одинаково для симулятора и для настоящего кластера. kube-lite нужен для того, чтобы блок про Kubernetes можно было пройти без кластера, а на этапе с настоящим кластером ученика те же проверки оценивали его работу.

## Что умеет

- **Управляющий слой.** Хранилище держит объекты с `resourceVersion` из одного монотонного счётчика, журнал изменений и подписчиков на изменения; оптимистическая блокировка возвращает настоящий `Conflict` при записи устаревшей версии. API-сервер создаёт, применяет, заменяет, правит и удаляет объекты. При этом изменяющий контроль допуска подставляет значения по умолчанию, благодаря которым `kubectl get -o yaml` выглядит как на настоящем кластере, а сообщения проверки повторяют формат kube-apiserver (`The Deployment "web" is invalid: spec.selector: Required value`).
- **Контроллеры** устроены как циклы согласования, которые смотрят на текущее состояние, а не на события. Каждый из них читает желаемое состояние, сравнивает его с существующим и делает один шаг навстречу, поэтому пропущенное изменение ничего не ломает. Модель охватывает Deployment, ReplicaSet, DaemonSet, Job, StatefulSet, Service и EndpointSlice, привязку томов и контроллер HPA; последние два входят в kube-controller-manager и работают, только пока работает он.
- **Планировщик** отбирает узлы, оценивает их и привязывает под, используя настоящие имена плагинов и настоящее сообщение `FailedScheduling`, например `0/3 nodes are available: 1 node(s) had untolerated taint {k: v}, 2 Insufficient memory.`
- **Kubelet** работает на каждом узле. Он продлевает свой Lease каждые 10 секунд, сообщает состояние узла, скачивает образы (неизвестный тег даёт `ErrImagePull`, а затем `ImagePullBackOff`), выполняет пробы, перезапускает падающие контейнеры с `CrashLoopBackOff` (пауза начинается с 10 секунд и удваивается до 300), завершает контейнер с `OOMKilled` при достижении лимита памяти и корректно останавливает поды. Как и настоящий kubelet, он пишет только статус подов и события, причём через API.
- **Сеть.** Поды получают адреса из `podCIDR` узла, Service получают ClusterIP из `10.43.0.0/16`, CoreDNS работает как Service `kube-dns` с адресом `10.43.0.10`, kube-proxy представлен таблицей правил DNAT, которую можно распечатать в настоящем формате `iptables-save` с настоящими хешами имён цепочек, а NetworkPolicy вычисляется так же, как в kube-router. Запрос из пода проходит ту же лестницу, по которой его отлаживает ученик: DNS, Service, EndpointSlice, под, NetworkPolicy.
- **Типы ресурсов:** Pod, Service, Endpoints, EndpointSlice, ConfigMap, Secret, Namespace, Node, Event, Lease, ServiceAccount, Deployment, ReplicaSet, DaemonSet, StatefulSet, ControllerRevision, Job, HorizontalPodAutoscaler, Ingress, IngressClass, NetworkPolicy, PersistentVolume, PersistentVolumeClaim, StorageClass, CSIDriver, CustomResourceDefinition, четыре вида объектов RBAC и виды объектов для проверки собственных прав. Ресурсы, описанные в CRD, добавляются во время работы.
- **Образы** учебного реестра описаны поведением, а не байтами (`images.ts`): там записано, что делает на узле контейнер из `trainer/web`, `trainer/client`, `trainer/hog`, `trainer/job`, `busybox`, `nginx`, `redis` или из образа одного из дополнений. Тега, которого нет в списке, в реестре не существует.
- **`kubectl`** поддерживает подкоманды `get`, `describe`, `apply`, `create`, `run`, `expose`, `scale`, `delete`, `logs`, `exec`, `rollout`, `set`, `label`, `annotate`, `patch`, `explain`, `config`, `wait`, `cordon`, `uncordon`, `drain`, `taint`, `events`, `version`, `top`, `edit`, `auth`, `cluster-info`, `api-resources` и `api-versions`. Вывод повторяет kubectl v1.37: колонки таблиц для каждого вида объектов вместе с `-o wide`, форматы `-o yaml|json|name`, JSONPath и собственные колонки, а также раскладку `describe` с событиями внизу. На флаг, который в kubectl есть, но не смоделирован, тренажёр отвечает своей строкой вместо «unknown flag». Если в учебном кластере нет нужного ресурса, ученик видит настоящее сообщение «the server doesn't have a resource type» и строку от тренажёра. `kubectl exec` запускает инструменты образа (у `trainer/client` это `curl`, `nslookup`, `dig`, `nc` и `ss`) в окружении пода: с его переменными, файлом `/etc/resolv.conf` со списком поиска кластера, подключёнными ConfigMap и Secret и файлами сервисной учётной записи.
- **`kubectl explain` и `--help`.** Описания полей сокращены по схеме OpenAPI Kubernetes v1.37, и каждый путь к полю становится страницей `explain/<kind>.<path>` офлайновой документации. Тексты `--help` следуют kubectl v1.37, а в `docs.ts` лежат выдержки со страниц kubernetes.io для v1.37 со ссылками на оригиналы.
- **`cluster`** служит собственной панелью управления тренажёра и прямо говорит, что к Kubernetes не относится. Команды панели: `status`, `ff DURATION` (перемотка виртуального времени), `power off|on NODE`, `stop|start COMPONENT [NODE]` (etcd, kube-apiserver, kube-scheduler, kube-controller-manager, kube-proxy, coredns, cni; для kubelet и containerd указывается узел), `iptables [NODE]`, `ip addr|route [NODE]`, `open URL` (проброс порта, открытый так, как его открыл бы браузер), `etcd [PREFIX]`, `timeline [N]`, `curl` с компьютера в офисной сети `192.168.56.0/24`, `git push|rm|log` для Git-репозитория команды и `load DEPLOYMENT CPU`.
- **Дополнения** (`addons.ts`) ставятся так же, как в жизни: пространство имён, CRD, рабочие нагрузки и Service. Контроллер каждого дополнения работает, только пока работает его под. Если дополнение удалить, обслуживаемые им объекты останутся в API, но действовать по ним будет некому, и симптом получится настоящим.
  - `metallb` выдаёт Service типа LoadBalancer адрес EXTERNAL-IP из диапазона `192.168.56.240`–`192.168.56.250` и отвечает на ARP в офисной сети.
  - `traefik` направляет HTTP-запросы по имени хоста и пути для Gateway API (Gateway, HTTPRoute) и Ingress, а TLS берёт из Secret.
  - `csi-hostpath` добавляет StorageClass и CSI-провизионер, благодаря которым PVC получает PV.
  - `cert-manager` превращает Certificate в Secret типа `kubernetes.io/tls`, подписанный офисным удостоверяющим центром.
  - `metrics-server` предоставляет Metrics API для `kubectl top` и контроллера HPA.
  - `flux` запускает source-controller и kustomize-controller: кластер следует за Git-репозиторием, а ручные расхождения откатываются.
  - `prometheus`, `node-exporter` и `kube-state-metrics` дают цели для сбора метрик и оповещения.
- **Кластер kubeadm** заданной версии вместо k3s по умолчанию и замена kube-proxy средствами Cilium (`proxyReplacement`) включаются через начальное состояние.
- **Виджеты** модуля лежат в `ui/`. Это «Kubernetes из кубиков» (`k8s.constructor`, послойный конструктор кластера со сценариями), лаборатория контроллеров (`k8s.controller-lab`, где ученик пишет `reconcile(obj, k)`, а тренажёр запускает её на живом кластере), проверка на настоящем кластере (`k8s.real-check`), экран стоимости для уроков с платными ресурсами (`k8s.cost`), самопроверка по вставленному выводу команды (`k8s.output-check`) и необязательный настоящий кластер на управляющем слое kube-wasm (`k8s.real-cluster`).

Симулятор сообщает версию `v1.37.1+k3s1` (константа `K8S_VERSION` в `cluster.ts`), а узлы по умолчанию называются `cp-1`, `worker-1` и `worker-2`.

### Учётные записи API и RBAC

`apiClient(cluster, identity(user, groups))` служит границей авторизации для внешних запросов. Его методы проверяют права на чтение и запись, прежде чем обратиться к доверенному хранилищу и API-серверу. Контроллеры работают с доверенным `Cluster`, поэтому права пользователя не ограничивают согласование. Тот, кто добавляет новую точку входа в API, должен пользоваться этим клиентом, а не внутренними методами `get`, `list` и `put`.

Поддерживаются ресурсы ServiceAccount, Role, ClusterRole, RoleBinding и ClusterRoleBinding. Правила сопоставляют группы API, имена ресурсов и подресурсов, глаголы, `resourceNames`, правила с подстановочными знаками и субъекты User, Group и ServiceAccount. RoleBinding действует в пределах пространства имён, в том числе когда ссылается на ClusterRole, а ClusterRoleBinding действует во всём кластере. Повысить права через Role нельзя, и привязка не может выдать права, которых у вызывающего нет, если у него нет `escalate` или `bind`. Поле roleRef у привязки неизменяемо.

Начальные ClusterRole называются `cluster-admin`, `admin`, `edit` и `view` и охватывают набор ресурсов этого симулятора. Администратор по умолчанию состоит в группе `system:masters`. В kubeconfig есть также контексты `developer` и `deployer`, и ни один из них не получает прав на весь кластер. Если в начальном состоянии явно указано существующее пространство имён `namespace`, симулятор создаёт видимые Role и RoleBinding `training-deployer` в этом пространстве и в других несистемных пространствах сценария; ими пользуется учётная запись для развёртывания в уроках по CI. Она может записывать Deployment и Service и читать рабочие нагрузки, но не имеет доступа к Secret, администрированию узлов, записи объектов RBAC и пространствам имён, созданным позже. Для упражнений по RBAC эту заготовку можно отключить параметром `ext.k8s.trainingDeployer: false`.

Команды:

- `kubectl --as=developer [--as-group=team] get|describe|apply|create|patch|delete ...`
- `kubectl auth can-i VERB RESOURCE[/NAME] [-n NS | -A] [--subresource=log]`
- `kubectl auth can-i --list [--as=USER] [-n NS]`
- `kubectl create role|clusterrole NAME --verb=get,list --resource=pods,pods/log [--resource-name=NAME]`
- `kubectl create rolebinding|clusterrolebinding NAME --role=NAME|--clusterrole=NAME --user=USER|--group=GROUP|--serviceaccount=NS:NAME`
- `kubectl create serviceaccount NAME`; для всех видов RBAC работают get, describe, вывод в YAML и JSON.

Пользователь без привязок получает, например, такой ответ:

```text
Error from server (Forbidden): pods is forbidden: User "developer" cannot list resource "pods" in API group "" in the namespace "prod"
```

Токены, которые симулятор монтирует в под, указывают на настоящую ServiceAccount пода и её UID. Параметр `automountServiceAccountToken: false` учитывается. kubectl внутри пода поддерживает get, auth can-i, apply и create из подключённого манифеста и delete. curl внутри пода принимает заголовок `Authorization: Bearer ...` для GET-запросов к API Kubernetes, в том числе в таком виде:
`sh -c 'curl -k -H "Authorization: Bearer $(cat /var/run/secrets/kubernetes.io/serviceaccount/token)" https://kubernetes.default.svc/api/v1/namespaces/default/pods'`.
Эти токены намеренно действуют только в симуляторе и не являются криптографическими токенами Kubernetes.

### Удостоверения, допуск и аудит

Модуль 7 курса Kubernetes Deep Dive (доступ, удостоверения, допуск) работает в симуляторе с текстами самого API-сервера. Стенограммы в `tests/fixtures/kube-wasm-m07`, записанные на kube-apiserver 1.37 (kube.wasm), воспроизводит тест `tests/kube-lite-m07.test.ts`, который сравнивает каждую строку.

Учётные данные (`authn.ts`). kubectl проверяет пользователя из kubeconfig до любого запроса. Токен ServiceAccount, выданный командой `kubectl create token NAME [--duration=10m] [--audience=…] [-o yaml]`, представляет собой подписанный JWT с UID учётной записи: он перестаёт действовать, когда истекает срок или учётную запись удаляют, даже если затем создают новую с тем же именем. Клиентский сертификат получают через CertificateSigningRequest: запрос одобряют командой `kubectl certificate approve|deny NAME`, после чего подписывающий контроллер в controller manager выпускает сертификат для `kubernetes.io/kube-apiserver-client`, а закрытый ключ в kubeconfig должен ему соответствовать. На неизвестный токен или сертификат, который кластер не подписывал, kubectl отвечает `error: You must be logged in to the server (Unauthorized)`. Команды `kubectl config set-cluster` и `set-credentials` записывают kubeconfig (с `--embed-certs` содержимое файлов встраивается в него), а `kubectl auth whoami [-o yaml]` показывает пользователя, его UID, группы и идентификатор учётных данных. Флаги `--as` и `--as-group` по-прежнему подменяют пользователя, а `base64` (кодирование и `-d`) работает как команда оболочки.

Допуск (`admit.ts`, `policy.ts`, `psa.ts`, `cel.ts`). Каждое создание, обновление, patch и apply, в том числе с `--dry-run=server`, а также поды, которые создают контроллеры, проходят цепочку в том порядке, в каком её проходит kube-apiserver: встроенные значения по умолчанию, MutatingAdmissionPolicy, изменяющие вебхуки, проверка схемы, Pod Security admission, ValidatingAdmissionPolicy и проверяющие вебхуки. Политики выполняют подмножество CEL (макросы, необязательные значения, строки, списки, словари, значения `Object{}` и JSONPatch) и сообщают об ошибках компиляции и вычисления теми же словами, что и API-сервер; поддерживаются действия привязки Deny, Warn и Audit, а также `reason`, `messageExpression`, `matchConditions`, `variables` и `failurePolicy`. Команда `kubectl scale` идёт через подресурс `scale`, поэтому правило для `deployments` её не видит. Вебхуки сопоставляются с запросом так же, как настоящие, но отвечать им некому: подходящий вебхук завершается ошибкой `service "x" not found` или `connection refused`, и дальнейшее решает его `failurePolicy`. Pod Security читает метки пространства имён `pod-security.kubernetes.io/{enforce,warn,audit}` и выполняет проверки уровней baseline и restricted в порядке API-сервера: уровень enforce отклоняет под, рабочие нагрузки и уровень warn получают предупреждения, а при смене метки пространства имён API-сервер предупреждает о подах, которые в нём уже работают. Отклонённый под контроллера становится событием `FailedCreate` его ReplicaSet.

Аудит (`audit.ts`). Каждый запрос kubectl ученика записывается как событие аудита в формате JSON, которым пользуется kube-apiserver: с пользователем, подменённым пользователем, причиной решения RBAC и аннотациями `pod-security.kubernetes.io/*` и `validation.policy.admission.k8s.io/validation_failure`. Команда `cluster audit` печатает изменения и отказы из журнала, по одному событию в строке; в кластере во вкладке браузера она читает журнал самого kube-apiserver с того момента, когда упражнение получило кластер.

### StatefulSet

Контроллер создаёт поды с порядковыми номерами в именах, полями hostname и subdomain и метками `statefulset.kubernetes.io/pod-name`, `apps.kubernetes.io/pod-index` и `controller-revision-hash`. Политика OrderedReady запускает следующий под только после готовности предыдущего, а при уменьшении числа реплик удаляет поды начиная со старшего номера и дожидается их завершения. Политика Parallel создаёт и завершает реплики одновременно. Скользящее обновление заменяет сначала под со старшим номером и ждёт его готовности, прежде чем двигаться дальше; поддерживаются partition и OnDelete. ControllerRevision хранят историю шаблона в хранилище объектов.

Headless Service с подходящим селектором делает доступным имя `db-0.db.default.svc.cluster.local`. Шаблоны PVC превращаются в `data-db-0` и так далее, привязываются через существующие механизмы привязки томов и контроллер CSI и остаются после уменьшения числа реплик и удаления. Чтобы заявки на тома привязались, установите `csi-hostpath` и укажите `csi-hostpath-sc` или заранее создайте статические PV.

Среди команд есть get, describe, scale, set image и `kubectl rollout status|history|undo statefulset/NAME` с таймаутом и наблюдением, параметрами revision и to-revision и статусом, учитывающим partition. Пример колонок:

```text
NAME  READY  AGE
db    3/3    90s

REVISION  CHANGE-CAUSE
1         <none>
2         <none>
```

### Учебные чарты Helm

Команду `helm` регистрирует этот модуль. Репозитории являются псевдонимами в памяти для встроенных чартов `nginx-web`, `postgres-like` и `podinfo` версии 1.0.0. Чарт с состоянием запускает учебный веб-образ как нагрузку, похожую на базу данных, и PostgreSQL не реализует. Отрисовка объединяет значения чарта по умолчанию, YAML-файлы из `-f` в заданном порядке и переопределения `--set` с точечной записью. Среди значений есть replicaCount, image, service, resources, env и, для postgres-like, persistence. Отрисовщики заранее написаны на TypeScript и не являются интерпретатором шаблонов Go общего назначения.

Поддерживаемые команды:

```sh
helm repo add training https://charts.example.test
helm repo update
helm repo list
helm search repo [QUERY]
helm show values training/nginx-web
helm template web training/nginx-web -f values.yaml --set replicaCount=3
helm lint training/nginx-web
helm install web training/nginx-web [-n NS --create-namespace] [--wait --timeout=5m]
helm upgrade web training/nginx-web --install --set replicaCount=4
helm list [-A]
helm status web
helm get values web [--all]
helm get manifest web
helm history web
helm rollback web 1
helm uninstall web [--keep-history]
```

При обновлении поддерживается `--reuse-values`. Чужие ресурсы молча присвоить нельзя. Ошибки проверки выводятся как `Error: UPGRADE FAILED: ...` до изменения рабочих нагрузок, а истёкшее ожидание записывает релиз как неудавшийся. Успешное обновление переводит старую ревизию в состояние superseded, а откат создаёт новую ревизию. Записи о релизах хранятся в Secret с именами вида `sh.helm.release.v1.web.v1` и типом `helm.sh/release.v1` и несут метки Helm с владельцем, именем, статусом и версией. Содержимое записи в симуляторе представляет собой JSON в base64, а не сжатый формат самого Helm. Репозитории, релизы и решения авторизации сохраняются в снимках кластера. Обёртка Helm для оболочки учитывает пользователя и пространство имён, выбранные в kubeconfig.

Колонки вывода:

```text
NAME  NAMESPACE  REVISION  UPDATED  STATUS  CHART  APP VERSION
REVISION  UPDATED  STATUS  CHART  APP VERSION  DESCRIPTION
```

### Планирование, приоритеты и бюджеты прерываний

Планировщик проверяет узлы фильтрами профиля по умолчанию в том же порядке, что и kube-scheduler, и пишет в FailedScheduling настоящие причины, в том числе про правила совместного и раздельного размещения подов и про ограничения равномерного распределения. Оценка узлов складывается из взвешенных плагинов, приведённых к шкале 0–100, поэтому предпочтительное сродство с узлом, ограничения PreferNoSchedule, предпочтительное (анти)сродство подов и ScheduleAnyway влияют на выбор узла. Ожидающие поды планировщик берёт по убыванию приоритета.

Классы приоритета (`pc`) уже содержат `system-cluster-critical` и `system-node-critical`. Плагин допуска Priority вычисляет `spec.priority`, отклоняет неизвестный класс (у ReplicaSet тогда появляется событие FailedCreate) и не принимает приоритет, записанный вручную. При вытеснении планировщик выбирает узел и жертвы по правилам kube-scheduler, в первую очередь щадит поды, защищённые бюджетом, помечает жертвы условием DisruptionTarget и событием Preempted и записывает узел в `status.nominatedNodeName` вытесняющего пода.

Бюджет прерываний (`pdb`) обслуживает контроллер, который считает здоровые поды и допустимое число прерываний. API выселения отвечает кодом 429 с настоящим сообщением, а `kubectl drain` выселяет поды через него и повторяет попытку каждые 5 секунд виртуального времени. Без `--timeout` команда останавливается через 5 виртуальных минут с пометкой `(trainer)`, а с `--timeout` завершается настоящей ошибкой `global timeout reached`.

### CronJob, Job и выселение при нехватке памяти

CronJob (`cj`) понимает синтаксис cron с именами, шагами, дескрипторами и `@every`, а также поле `timeZone`. Контроллер создаёт Job с именем `<cronjob>-<минуты с начала эпохи>`, соблюдает `concurrencyPolicy`, `suspend`, `startingDeadlineSeconds` и пределы истории и пишет те же события, что настоящий. Job поддерживает режим Indexed, очередь работ без `completions` и `podFailurePolicy` с действиями FailJob и Ignore.

Каждый kubelet считает свободную память узла как объём памяти за вычетом системной части и рабочих наборов контейнеров. Когда её становится меньше 100Mi, узел сообщает MemoryPressure, получает ограничение `node.kubernetes.io/memory-pressure:NoSchedule`, а kubelet раз в 10 секунд выселяет по одному поду в порядке, принятом в Kubernetes. Выселенный под остаётся в API в состоянии Failed с причиной Evicted, и контроллер создаёт ему замену. Условие снимается через 5 минут после последнего превышения порога.

### Ограничения

Агрегация ролей RBAC и авторизация URL, не относящихся к ресурсам, не реализованы. Начальные роли охватывают смоделированные ресурсы, а не всю поверхность обнаружения API Kubernetes. Симулятор не проверяет сертификаты внешних kubeconfig и криптографические токены; имена пользователей в контекстах обозначают уже прошедшие проверку учебные учётные записи. Внутри пода поддерживается меньшее подмножество команд и API, чем у kubectl на хосте. Произвольные записи через HTTP API, истечение и ротация токенов и вебхуки контроля допуска не моделируются.

У StatefulSet не реализованы `minReadySeconds`, очистка истории ревизий, поведение maxUnavailable за флагом возможности, политики автоматического удаления PVC и настоящая репликация данных. Заявки на тома всегда сохраняются. Проверка объектов расширяет написанную вручную модель схемы и значений по умолчанию Kubernetes и не является полной реализацией соответствия OpenAPI.

Helm не скачивает репозитории, не загружает произвольные каталоги чартов, не вычисляет шаблоны Go, хуки и зависимости и не выполняет атомарных транзакций. Таблицы сохраняют настоящий порядок колонок, но время и выравнивание упрощены. `helm --wait` опирается на смоделированную готовность нагрузок, а не на полный набор проверок готовности из апстрима.

Контейнеры не исполняют настоящего кода: их поведение берётся из таблицы образов в `images.ts`.

Ссылки: [kubectl auth can-i](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_auth/kubectl_auth_can-i/), [жизненный цикл Helm 3](https://helm.sh/docs/v3/intro/using_helm/).

## Как устроен

`cluster.ts` содержит `Cluster`, модель управляющего слоя: хранилище, API-сервер и цикл. Время в нём виртуальное. Метод `advance(ms)` двигает часы вперёд по одной секунде и на каждом шаге запускает контроллеры, планировщик и kubelet, пока изменения не прекратятся; `syncReal()` пропускает реальные секунды как виртуальные, но не больше минуты за раз. Всё состояние хранится как обычный JSON, поэтому кластер реализует `Snapshotable`, и кнопка «Сбросить экран» вместе с сохранённым прогрессом работают без особого кода.

Остальные файлы:

- `admission.ts` отвечает за значения по умолчанию и проверку объектов, `kinds.ts` описывает типы ресурсов и их имена в kubectl, а `manifests.ts` читает YAML из нескольких документов, JSON и `kind: List` и сообщает об ошибках разбора словами kubectl.
- `controllers.ts`, `statefulset.ts`, `scheduler.ts`, `kubelet.ts`, `network.ts` и `addons.ts` реализуют описанные выше компоненты.
- `rbac.ts` содержит учётные записи, сопоставление правил, `apiClient` и начальные роли, а `pod-api.ts` реализует API изнутри пода и токены сервисных учётных записей симулятора.
- `helm.ts` содержит отрисовку чартов, жизненный цикл релизов и команду `helm`.
- В `kubectl/` лежат `index.ts` (сама команда и `runKubectl`), `args.ts` (разбор флагов по образцу cobra и pflag, который узнаёт настоящие флаги, не смоделированные в kube-lite), `printers.ts`, `describe.ts`, `explain.ts`, `help.ts` и `podshell.ts` (то, что выполняет `kubectl exec`).
- `trainer-cmd.ts` реализует панель `cluster`.
- `state.ts` привязывает кластер к машине (`machine.ext('k8s')`), пишет kubeconfig в `~/.kube/config` и содержит обработчик начального состояния `k8s`.
- `facts.ts` формирует раздел фактов `k8s`, а `checkblob.ts` превращает блок, напечатанный `trainer-check.sh` на настоящем кластере, в такие же факты.
- `sandbox.ts` запускает код контроллеров, написанный учеником. Живого клиента этот код не получает: при каждом вызове согласования ему передаётся JSON-снимок объектов, которые ему разрешено читать, а он возвращает список действий (создать, изменить, удалить). Тренажёр проверяет эти действия и отправляет их в API-сервер с узкими правами контроллера. В браузере вызов выполняется в отдельном Worker, собранном из Blob; до запуска кода ученика Worker убирает из своей глобальной области и цепочки прототипов `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`, `indexedDB`, `caches`, `navigator`, `BroadcastChannel` и вложенные Worker. На каждый вызов отводится 200 мс (`SandboxRunner`), и Worker, не ответивший вовремя, завершается.
- В `ui/` лежат виджеты.
- `module.ts` регистрирует `kubectl`, `helm` и `cluster`, раздел фактов `k8s`, обработчик начального состояния `k8s`, страницы документации и виджеты.

### Начальное состояние

Поле `TerminalSetup.ext.k8s` (тип `K8sSetup` в `state.ts`) принимает `nodes`, `components`, `controlPlaneTaint`, `manifests` (YAML, который применяется до появления приглашения), `kubectl` (команды, выполняемые от имени администратора кластера), `settle` (виртуальное время после манифестов, по умолчанию 30 секунд), `namespace`, `trainingDeployer`, `contexts` (дополнительные контексты kubeconfig), `after` (изменения питания, компонентов и kubelet для сценария «вам достался сломанный кластер»), `bare` (запуск без CoreDNS), `addons`, `proxyReplacement`, `kubeadmVersion` и `seed`.

### Факты для уроков

`clusterFacts(c)`, то есть `facts.k8s`, возвращает `objects`, `pods`, `nodes`, `deployments`, `services`, `components`, журнал изменений `timeline`, а в симуляторе ещё и `reach` (HTTP-пробу от каждого пода с именем `client` к каждому Service). Форма у этих фактов та же, что у фактов, полученных с настоящего кластера, поэтому одно условие проверяет оба случая:

```text
k8s.objects[kind=Deployment][metadata.name=web].status.readyReplicas>=3
k8s.pods[ns=shop][ready=true]#>=3
k8s.nodes[ready=true]#>=3
```

Кроме того, в факты входят:

- `rbac.objects` с ServiceAccount и всеми четырьмя видами объектов RBAC и `rbac.decisions` с пользователем и группами, глаголом, ресурсом, группой API, пространством имён, именем и итогом проверки;
- `statefulsets` с пространством имён и именем, числом реплик и готовых реплик, текущей и обновлённой ревизиями, именами подов с номерами, их готовностью и ссылками на PVC, а также с именами, фазами и томами сохранённых PVC;
- `helm.releases` с последней записью для каждой пары пространства имён и имени и `helm.revisions` со всеми сохранёнными записями, их значениями, манифестами и статусом.

Факт `objects` включает объекты всех видов, в том числе Secret с релизами Helm.

### Как модуль подключается

`module.ts` экспортирует `defineModule({ commands, facts, setup, docs, widgets })`. Модули движков находит `src/core/registry.ts` автоматически, раньше модулей блоков; договорённости описаны в [`web/CONTRACTS.ru.md`](../../../CONTRACTS.ru.md), а типы лежат в `src/core/types.ts`. Проектное описание находится в разделе 5 файла [`design/05-kubernetes.ru.md`](../../../../design/05-kubernetes.ru.md).

## Как запустить отдельно

Курс запускается локально из каталога `web/`:

```sh
cd web
npm ci
npm run dev      # http://localhost:5173
```

У симулятора есть своя страница в разделе «Песочница» на сайте, [https://damn.academy/#/sandbox/kube-lite](https://damn.academy/#/sandbox/kube-lite), и он работает в каждом уроке по Kubernetes, например `http://localhost:5173/#/lesson/k8s-1.first-pod`.

Из кода симулятором можно пользоваться на двух уровнях. Машина с `kubectl` собирается по образцу `tests/kubernetes-kube-lite.test.ts`:

```ts
import { createTerminalRegistry } from './src/engine/terminal/registry';
import { createSimMachine, stripAnsi } from './src/engine/terminal/shell';
import { ALL_COMMANDS } from './src/engine/terminal/module';
import kubeModule from './src/engine/kube-lite/module';
import { k8sState } from './src/engine/kube-lite/state';

const reg = createTerminalRegistry();
for (const c of [...ALL_COMMANDS, ...(kubeModule.commands ?? [])]) reg.commands.add(c);
reg.facts.push(...(kubeModule.facts ?? []));
reg.setup.push(...(kubeModule.setup ?? []));

const m = await createSimMachine({ ext: { k8s: { nodes: ['cp-1', 'worker-1'] } } }, { registry: reg });
await m.exec('kubectl create deployment web --image=trainer/web:1.0 --replicas=3');
k8sState(m).cluster!.advance(30_000);            // пропустить 30 виртуальных секунд
console.log(stripAnsi((await m.exec('kubectl get pods')).out));
const facts = await m.facts();                   // facts.k8s.pods, facts.k8s.objects …
```

Кластером можно пользоваться и без машины, как в `tests/kube-lite-depth.test.ts`. Для этого создаётся `new Cluster({ nodes: ['a'] })`, у которого есть методы `create`, `apply`, `patch`, `delete`, `get`, `list`, `advance`, `snapshot` и `restore`. Запросы, которые должны пройти авторизацию, отправляются через `apiClient(cluster, identity('developer'))` из `rbac.ts`, Helm вызывается через `runHelm(cluster, argv, readFile)`, а факты получаются через `clusterFacts(cluster)`.

Сценарий проверки, который собирает такие же факты с настоящего кластера, лежит в `web/public/check/trainer-check.sh`.

## Тесты

Все перечисленные тесты запускаются командой `npm test` и не зависят от переменных окружения. `tests/kubernetes-realcheck.test.ts` и `tests/kubernetes-exams.test.ts` запускают `trainer-check.sh` через `bash` с подставным `kubectl` в `PATH`, поэтому им нужен `bash`.

- `tests/kubernetes-kube-lite.test.ts` проверяет вспомогательные функции (хеши, количества ресурсов, возраст объектов) и кластер: хранилище, контроллеры, планировщик, kubelet, сеть и вывод kubectl.
- `tests/kube-lite-depth.test.ts` проверяет границу авторизации API и команды RBAC, согласование StatefulSet, жизненный цикл релизов Helm, а также отказы при авторизации и выкатке.
- `tests/kube-lite-fidelity.test.ts` содержит регрессионные проверки точности уроков.
- `tests/kube-lite-m07.test.ts`, `tests/kube-lite-cel.test.ts` и `tests/kube-lite-real-reset.test.ts` сверяют модуль 7 с записями kube-apiserver 1.37, проверяют подмножество CEL и сброс настоящего кластера: удаление объектов допуска и меток Pod Security.
- `tests/kubernetes-addons.test.ts` проверяет, что каждое дополнение работает, только пока оно установлено и его под запущен, и что каждый сценарий конструктора показывает свой настоящий симптом.
- `tests/kubernetes-access-storage-helm.test.ts`, `tests/kubernetes-content.test.ts`, `tests/kubernetes-beginner-solutions.test.ts`, `tests/kubernetes-round2.test.ts`, `tests/kubernetes-w4.test.ts` и `tests/kubernetes-exams.test.ts` доказывают, что каждое задание по Kubernetes в начале не выполнено и выполняется после эталонного решения.
- `tests/kubernetes-realcheck.test.ts` проверяет `trainer-check.sh` и разбор напечатанного им блока.
- `tests/k8s-code-engine.test.ts`, `tests/git-cicd-a7.test.ts`, `tests/monitoring-round2.test.ts`, `tests/career-round2.test.ts` и `tests/platform-round2.test.ts` относятся к другим блокам, которые работают на kube-lite.
- `e2e/smoke.spec.ts` (`npm run test:e2e`, Playwright) проверяет в браузере, что `kubectl apply -f pod.yaml` в уроке `#/lesson/k8s-1.first-pod` создаёт работающий под.

## Как помочь проекту

Код находится в `web/src/engine/kube-lite/`. Перед отправкой изменения выполните в каталоге `web/`:

```sh
npm run typecheck
npm test
```

Вывод и сообщения об ошибках должны повторять kubectl v1.37 и kube-apiserver, чтобы прочитанное здесь ученик узнал на настоящем кластере. Новая точка входа в API должна проходить через `apiClient`. Порядок работы описан в [CONTRIBUTING.ru.md](../../../../CONTRIBUTING.ru.md).

## Лицензия

Apache License 2.0, текст лежит в [LICENSE](../../../../LICENSE). Проект живёт в организации [damn-academy](https://github.com/damn-academy) на GitHub, и мы рады любому вкладу. Тексты `kubectl explain` и `--help` сокращены по kubernetes/kubernetes и kubernetes/kubectl (Apache-2.0), а выдержки с kubernetes.io взяты из kubernetes/website (CC BY 4.0, © The Kubernetes Authors).
