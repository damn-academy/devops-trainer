# Серверная лаборатория

[English version](README.md)

Серверная лаборатория запускает учебные машины курса в вашем собственном
Kubernetes, а не в браузерах и на ноутбуках учеников. Каждый ученик, который
запускает лабораторию, получает своё учебное пространство: пространство имён
с квотой и сетевой политикой, машины Alpine для уроков Linux и, для уроков
Kubernetes, настоящий кластер kuberoot из одного узла. Терминал открывается
на странице урока, а цели засчитываются по состоянию машин, как в браузере.
Как это устроено и почему: [design/12-server-lab.ru.md](../../design/12-server-lab.ru.md).

## Что нужно

- Kubernetes 1.30 или новее (для небольшой группы хватит k3s на одном
  сервере) с сетевым плагином, который выполняет NetworkPolicy (Cilium,
  Calico, встроенный в k3s). Чарт ставит ValidatingAdmissionPolicy, а она
  стабильна с версии 1.30.
- Узлы amd64 или arm64, которые могут скачивать образы с ghcr.io, или копия
  трёх образов из таблицы ниже в вашем реестре.
- Только для уроков Kubernetes: `/dev/kvm` на узлах, который подам выдаёт
  плагин устройств. Подходит плагин KubeVirt (`devices.kubevirt.io/kvm`) и
  generic-device-plugin от squat (`squat.ai/kvm`). Без KVM оставьте
  `kuberoot.enabled=false`: уроки Linux всё равно пойдут на сервере, а уроки
  Kubernetes останутся в браузере или на ноутбуке ученика.
- Копия сайта курса, которую вы раздаёте сами (`deploy/`).
- Для входа через SSO: клиент OIDC у вашего провайдера (Keycloak, Entra ID,
  Google, Dex) с адресом возврата `<адрес лаборатории>/auth/callback`.
  Достаточно публичного клиента, потому что лаборатория пользуется PKCE.

## Образы

Все три образа собраны для linux/amd64 и linux/arm64 и закреплены в
`values.yaml` по дайджесту. Их собирает `tools/server-lab/images/build.sh`
на хосте Alpine amd64 без Docker, BuildKit и эмуляции, а публикует crane.

| Образ | Что это | Размер (amd64) |
|---|---|---|
| `ghcr.io/damn-academy/server-lab` | контроллер и шлюз на основе distroless | 9 МБ |
| `ghcr.io/damn-academy/lab-node` | учебная машина: Alpine 3.24, OpenRC в роли PID 1, заранее поставленные пакеты уроков и kubectl той версии Kubernetes, что в выпуске kuberoot | 240 МБ |
| `ghcr.io/damn-academy/kuberoot-host` | под `kr-1`: QEMU, прошивка UEFI, dtlab, выпуск kuberoot и kubectl в кэше dtlab | 420 МБ |

## Установка

1. Вход. Для SSO заведите клиент OIDC (см. выше). Без SSO или вместе с ним
   сделайте по токену приглашения на ученика (не короче 16 символов):

   ```sh
   for u in maria ivan; do echo "$(openssl rand -hex 16) $u"; done > invites
   kubectl create namespace server-lab
   kubectl -n server-lab create secret generic server-lab-invites --from-file=invites
   ```

2. Чарт:

   ```sh
   helm install server-lab deploy/server-lab -n server-lab --create-namespace \
     --set 'courseOrigins={https://academy.example.com}' \
     --set site.url=https://lab.example.com \
     --set ingress.enabled=true --set ingress.host=lab.example.com --set ingress.tlsSecret=lab-tls \
     --set auth.oidc.issuer=https://sso.example.com/realms/academy \
     --set auth.oidc.clientID=server-lab \
     --set auth.existingSecret=server-lab-invites \
     --set kuberoot.enabled=true          # только если есть KVM
   ```

   Если поды не достают до провайдера по его публичному адресу (разные
   DNS внутри и снаружи), задайте в `auth.oidc.internalURL` адрес, по
   которому они его видят; имя провайдера в токенах остаётся публичным.

3. Сообщите сайту курса о лаборатории. Чарт создаёт ConfigMap
   `server-lab-site` с файлом `server-lab.json`; смонтируйте его рядом с
   `index.html` сайта в пространстве имён сайта (если сайт живёт в другом,
   скопируйте ConfigMap туда):

   ```yaml
   # в Deployment web из deploy/devops-trainer.yaml
   volumeMounts:
     - {name: server-lab, mountPath: /usr/share/nginx/html/server-lab.json, subPath: server-lab.json}
   volumes:
     - {name: server-lab, configMap: {name: server-lab-site}}
   ```

4. Ученики входят прямо из урока. С SSO страница открывает окно входа
   компании и получает обратно сессию лаборатории (по умолчанию на 12 часов,
   `auth.sessionTTL`). С приглашениями пришлите каждому ученику ссылку
   `https://academy.example.com/?lab-invite=<токен>`: страница сохранит
   токен в браузере и уберёт его из адресной строки.

5. Проверка: откройте урок с машинами (Linux → «Как отдать сайт соседней
   машине через nginx»), нажмите «Запустить на сервере компании», войдите,
   и откроются терминалы машин `web` и `client`.

## Повседневная работа

- Пространства: `kubectl get ns -l app.kubernetes.io/managed-by=damn-server-lab`.
  В аннотациях пространства имён записаны ученик, урок и время последней
  активности. Удаление пространства имён удаляет пространство.
- Пространство, которым не пользовались дольше `spaces.idle` (30 минут),
  удаляется; открытый терминал держит его живым. Ученик, который вернулся
  раньше, находит машины такими, какими их оставил.
- Добавить или отозвать приглашение: поправьте Secret, лаборатория
  перечитает его. С SSO доступ определяет провайдер; пространство
  принадлежит субъекту токена, а показанное имя берётся из
  `auth.oidc.nameClaim`.
- Обновление: `helm upgrade`. Работающие пространства сохраняют свои поды,
  новые создаются уже с новыми настройками.

## Ресурсы

| Шаблон | На ученика (запрос / предел) | 20 учеников | 100 учеников |
|---|---|---|---|
| Linux, две машины | 50m CPU, 64 МиБ / 1 CPU, 512 МиБ на машину | 4 CPU, 6 ГиБ | 16 CPU, 26 ГиБ |
| kuberoot | 0,5 CPU, 2,5 ГиБ / 2 CPU, 3,5 ГиБ | 20 CPU, 50 ГиБ | 100 CPU, 250 ГиБ |

На кластере воркшопов пространство Linux из двух машин было готово за
8 секунд, когда образ уже лежал на узле, а пространство с kuberoot — примерно
за 95 секунд, из которых 18 ушли на первую загрузку образа на этот узел.

## Без интернета

Скопируйте три образа в свой реестр (`crane copy` сохраняет обе
архитектуры), укажите копии в `image.repository`, `linux.image` и
`kuberoot.image` и задайте `spaces.internet=false`: тогда машины видят
только друг друга и DNS.

- Машинам Linux больше ничего не нужно: их пакеты лежат в образе.
- Узел kuberoot загружается без единой загрузки из сети: образ несёт выпуск
  kuberoot и, в кэше dtlab, kubectl той версии Kubernetes, что в выпуске, а
  `kr-init` запускает `dtlab up --offline` (то же делает `DTLAB_OFFLINE=1`).
  В этом режиме dtlab отказывается что-либо скачивать и называет файл,
  которого не хватает.
- Поды на нём тоже запускаются без интернета (kuberoot-host 0.2.0 и новее).
  Образ несёт архив образов для своей архитектуры
  (`tools/server-lab/images/mirror-pack`): образ pause, пакеты дистрибутива
  (CoreDNS, local-path, metrics-server) с их чартами, образами и подписанным
  индексом, образы курса (`ghcr.io/damn-academy/trainer/{web,client,hog,job}`),
  а также `nginx:alpine` и `redis:8-alpine`. Агент dtlab раздаёт его как
  реестр только для чтения и загружает узел с `kuberoot.registry-mirror`,
  поэтому containerd и менеджер пакетов тянут всё оттуда. Образу не из архива
  интернет по-прежнему нужен — добавьте его в `ARCHIVE_IMAGES` в `build.sh`.
- На кластере воркшопов с `spaces.internet=false` пространство kuberoot
  было готово через 98 секунд, узел стал Ready на 100-й, CoreDNS заработал на
  141-й, а задание с kubectl (Deployment из `trainer/web:1.0` с двумя
  готовыми подами и Service с обеими конечными точками) выполнено на 143-й,
  на kuberoot-host 0.2.0 (kuberoot v0.2.0).

## Безопасность

Что именно может ServiceAccount лаборатории:

| Где | Права | Зачем |
|---|---|---|
| кластер | namespaces: get, list, create, patch, delete | создавать пространства, отмечать активность, удалять простаивающие |
| кластер | rolebindings: create | привязывать роль пространства в новом пространстве |
| кластер | clusterroles: bind, только `<release>-space` | то же самое, не владея этой ролью нигде |
| каждое пространство, через его RoleBinding | pods, services, resourcequotas: get, list, create, delete; pods/exec: get, create; networkpolicies: get, list, create, delete | запускать машины, открывать терминалы, собирать факты |

RBAC не умеет ограничить ClusterRole частью пространств имён, поэтому это
делает ValidatingAdmissionPolicy `<release>-spaces`: запрос учётной записи
лаборатории на создание, изменение или удаление пространства имён проходит
только для имён, которые начинаются с `<spaces.prefix>-` и несут метку
`app.kubernetes.io/managed-by=damn-server-lab`, а RoleBinding — только в
таких пространствах и только на роль пространства. Выполнять команды в
подах, читать или создавать поды где-либо ещё, читать Secret и привязывать
другие роли эта учётная запись не может.

- Ученик — root внутри своих машин, но не на узлах: машины — обычные поды
  без привилегий, поду kuberoot выдаётся только `/dev/kvm`. С
  `spaces.userNamespaces=true` (Linux 6.3+, containerd 2+, пространства
  пользователей разрешены на узлах) root в машине на узле становится
  непривилегированным пользователем.
- Сетевая политика пускает машины пространства друг к другу, к DNS и в
  интернет, но не в частные сети: другие пространства, сервисы кластера и
  API-сервер недоступны.
- SSO: шлюз проверяет подпись ID-токена (RS256 или ES256, ключи из JWKS
  провайдера), провайдера, получателя, срок и nonce и отдаёт свою сессию
  только страницам из `courseOrigins`. Сессию подписывает ключ, который
  чарт создаёт один раз и хранит в Secret `<release>-session`.
