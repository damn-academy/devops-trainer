// Module 3, lesson 4 «Как передать пароль сервису». The connection string of
// libpq (host postgres-orders-rw.tenant-academy, port 5432, database, user;
// minted passwords are 32 letters and digits that need no escaping in a URI or
// a shell, pkg/credentials/format/format.go), the password piped from the mint
// reply into a Secret in the cluster where the service runs, environment
// variables from a Secret read at container start, `kubectl rollout restart`,
// and the change without downtime through a second user, since a mint
// replaces the user's one password (subresources.go) and PostgreSQL checks the
// password only at login. The living model «Пароль в работе» shows the orders.
// The swap back to the first user works only if the tables belong to
// <db>_admin: the init job grants on existing tables and ALTER DEFAULT
// PRIVILEGES has no FOR ROLE (init-script.yaml:403-433), and a mint does not
// rerun the job (credentials.yaml), so migrations run SET ROLE orders_admin.
// The mint goes to the platform's API, the Secret and the restart to the
// service's cluster (context front, module 9).

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, look, mcq, mintCmd, options, quiz, S, src, summary, text } from './shared';

export const HANDOVER_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c1-m3-envfrom',
    bi('В части Deployment сервиса `orders-api` выше заданы `PGHOST` и `PGDATABASE`, а переменной `PGPASSWORD` в списке `env` нет. Откуда сервис возьмёт пароль?', 'In the part of the Deployment of `orders-api` above, `PGHOST` and `PGDATABASE` are set, while the `env` list has no `PGPASSWORD` variable. Where will the service take the password from?'),
    options(
      [bi('Из Secret `orders-db`, который `envFrom` подключает целиком вместе с `PGUSER`', 'From the `orders-db` Secret, which `envFrom` loads whole together with `PGUSER`'), bi('`envFrom` превращает каждый ключ Secret в переменную окружения, поэтому `PGUSER` и `PGPASSWORD` появляются в контейнере, хотя в манифесте их не видно. Пароль остаётся в Secret, а манифест можно хранить в репозитории.', '`envFrom` turns every key of the Secret into an environment variable, so `PGUSER` and `PGPASSWORD` appear in the container although the manifest does not show them. The password stays in the Secret, and the manifest can live in the repository.')],
      [bi('Ниоткуда: libpq войдёт без пароля, раз пользователь задан в `PGUSER`', 'Nowhere: libpq signs in without a password, since the user is set in `PGUSER`'), bi('База требует пароль при входе по сети, и без него libpq не подключится, а сообщит `fe_sendauth: no password supplied`.', 'The database requires a password for a network login, and without one libpq does not connect but reports `fe_sendauth: no password supplied`.')],
      [bi('Из объекта Credential, который libpq сам читает через API платформы при каждом входе', 'From the Credential object, which libpq reads by itself through the platform’s API at every login'), bi('В объекте Credential пароля нет, а libpq ничего не знает об API Kubernetes: он читает только строку подключения и переменные `PG…`.', 'A Credential object holds no password, and libpq knows nothing about the Kubernetes API: it reads only the connection string and the `PG…` variables.')],
    ),
    ['k8s.secret', 'cozy.credential'],
  ),
  mcq(
    'cozy.q.c1-m3-env',
    bi('Сервис читает пароль из Secret `orders-db` через переменную окружения. Почему он и через час после того, как администратор записал в Secret новый пароль, входит в базу со старым?', 'The service reads the password from the `orders-db` Secret through an environment variable. Why does it still sign in to the database with the old password an hour after the administrator wrote a new one into the Secret?'),
    options(
      [bi('Поды запущены до правки Secret, и в их окружении осталось прежнее значение', 'The pods were started before the Secret was changed, and their environment still has the previous value'), bi('Kubernetes подставляет значение из Secret в переменную окружения один раз, когда запускает контейнер. Новое значение получат только новые поды, например после `kubectl rollout restart deployment orders-api`.', 'Kubernetes puts the value from the Secret into the environment variable once, when it starts the container. Only new pods get the new value, for example after `kubectl rollout restart deployment orders-api`.')],
      [bi('Kubernetes обновляет переменные окружения раз в сутки', 'Kubernetes updates environment variables once a day'), bi('Переменные окружения работающего контейнера Kubernetes не меняет вообще.', 'Kubernetes does not change the environment variables of a running container at all.')],
      [bi('Платформа ещё не применила новый пароль в базе, поэтому сервис по-прежнему входит со старым паролем', 'The platform has not applied the new password in the database yet, so the service still signs in with the old password'), bi('CloudNativePG применяет пароль за несколько секунд. Здесь старое значение хранит сам сервис.', 'CloudNativePG applies a password within a few seconds. Here the service itself keeps the old value.')],
    ),
    ['cozy.password-rotation', 'k8s.secret'],
  ),
  mcq(
    'cozy.q.c1-m3-second-user',
    bi('Зачем для смены пароля без простоя команде второй пользователь `web2` с теми же ролями, что у `web`?', 'Why does the team need a second user `web2` with the same roles as `web` to change the password without downtime?'),
    options(
      [bi('Чтобы перевести сервис на него, пока пароль `web` ещё работает', 'To move the service to it while the password of `web` still works'), bi('У пользователя один пароль, и новый `mint` сразу заменяет старый. Поэтому пароль `web2` выдают заранее, а пароль `web` продолжает работать, пока поды не перейдут на `web2`. Отзывают его уже тогда, когда им никто не пользуется.', 'A user has one password, and a new `mint` replaces the old one at once. So the password of `web2` is minted in advance, and the password of `web` keeps working until the pods have moved to `web2`. It is revoked only when nobody uses it.')],
      [bi('Чтобы у сервиса было вдвое больше соединений с базой', 'So that the service has twice as many connections to the database'), bi('Число соединений от числа пользователей не зависит, его задаёт пул в самом сервисе.', 'The number of connections does not depend on the number of users: the pool in the service sets it.')],
      [bi('Потому что пароль пользователя `web` нельзя выдать второй раз', 'Because the password of the `web` user cannot be minted a second time'), bi('Выдавать пароль можно сколько угодно раз, но каждый новый `mint` заменяет предыдущий пароль.', 'A password can be minted any number of times, but every new `mint` replaces the previous password.')],
    ),
    ['cozy.password-rotation', 'cozy.credential'],
  ),
  mcq(
    'cozy.q.c1-m3-open-session',
    bi('Пароль пользователя `report` попал в общий чат, и через час администратор отозвал его запросом `revoke`. Чужой человек успел подключиться к базе с этим паролем ещё до отзыва. Что будет с его сессией?', 'The password of the `report` user ended up in a shared chat, and an hour later the administrator revoked it with a `revoke` request. A stranger had connected to the database with this password before the revoke. What happens to that session?'),
    options(
      [bi('Сессия продолжит работать, пока её не завершат функцией `pg_terminate_backend`', 'The session keeps working until someone ends it with the function `pg_terminate_backend`'), bi('PostgreSQL проверяет пароль только при входе, поэтому отзыв останавливает новые входы, а открытую сессию нужно завершить отдельно.', 'PostgreSQL checks the password only at login, so a revoke stops new logins, while an open session has to be ended separately.')],
      [bi('Сессия закроется в момент отзыва, потому что платформа сменила пароль в базе', 'The session closes at the moment of the revoke, because the platform changed the password in the database'), bi('Смена пароля в базе не трогает уже открытые соединения: пароль сверяется только при входе.', 'Changing the password in the database does not touch connections that are already open: the password is checked only at login.')],
      [bi('Сессия закроется при следующем обновлении приложения, когда задание инициализации пересоздаст роли', 'The session closes at the next application upgrade, when the init job recreates the roles'), bi('Задание инициализации не пересоздаёт существующие роли и не завершает их сессии.', 'The init job does not recreate existing roles and does not end their sessions.')],
    ),
    ['cozy.credential', 'cozy.password-rotation'],
  ),
];

const DSN = `postgresql://web@postgres-orders-rw.tenant-academy:5432/orders

host=postgres-orders-rw.tenant-academy port=5432 dbname=orders user=web`;

const HANDOVER = `$ PASSWORD=$(${mintCmd('postgres-orders.web2')} | jq -r .status.password)

$ kubectl create secret generic orders-db \\
    --from-literal=PGUSER=web2 --from-literal=PGPASSWORD="$PASSWORD" \\
    --dry-run=client -o yaml | kubectl --context front apply -f -
secret/orders-db configured

$ kubectl --context front rollout restart deployment orders-api
deployment.apps/orders-api restarted`;

const DEPLOY = `      containers:
      - name: api
        env:
        - name: PGHOST
          value: <db-address>
        - name: PGDATABASE
          value: orders
        envFrom:
        - secretRef:
            name: orders-db`;

export const passwordHandover: Lesson = {
  id: `${BLOCK}.password-handover`,
  block: BLOCK,
  title: bi('Как передать пароль сервису', 'How to hand a password to a service'),
  summary: bi(
    'Выданный пароль нужен не человеку, а сервису, и показывают его только один раз. Урок разбирает строку подключения к базе, перенос пароля из ответа `mint` в Secret сервиса без вывода на экран и порядок смены пароля, при котором сервис ни разу не получает отказ. Схема «Пароль в работе» показывает, что происходит с сервисом при каждом порядке шагов.',
    'A service, not a person, needs a minted password, and it is shown only once. The lesson covers the database connection string, moving the password from the `mint` reply into the service’s Secret without printing it, and the order of steps in which the service is never denied a login. The diagram “A password at work” shows what happens to the service for every order of the steps.',
  ),
  introduces: ['cozy.password-rotation'],
  uses: ['cozy.credential', 'cozy.pg-users', 'cozy.cloudnative-pg', 'k8s.secret', 'k8s.deployment', 'k8s.rolling-update', 'k8s.service'],
  tier: 'core',
  minutes: 20,
  verifiedVersion: VERIFIED,
  sources: src([S.credentials, S.credentialsRest, S.pgConnString, S.libpqParams, S.pgAuthPassword, S.k8sSecrets, S.rolloutRestart]),
  sections: [
    text(
      'hook',
      'Пароль, который вы получили запросом `mint`, нужен сервису заказов, а не вам. Положить его в репозиторий или в образ нельзя: репозиторий читают все разработчики, а образ хранится в реестре годами. Передавать его в чате тоже плохо, потому что тогда пароль останется в истории переписки. А пароль, который однажды попал не туда, придётся менять, и делать это нужно так, чтобы сервис не остановился посреди рабочего дня. После урока вы передадите пароль сервису через Secret, не показывая его на экране, и смените его так, что сервис ни разу не получит отказ при входе.',
      'The password you got with a `mint` request is needed by the order service, not by you. It cannot go into the repository or the image: every developer reads the repository, and an image stays in the registry for years. Passing it on in a chat is bad too, because then the password stays in the chat history. And a password that once ended up in the wrong place will have to be changed, which has to happen without stopping the service in the middle of a working day. After the lesson you will hand a password to a service through a Secret without showing it on screen and change it so that the service is never denied a login.',
      'hook',
    ),
    text(
      'dsn',
      'Сервис подключается к базе по строке подключения библиотеки libpq, которой пользуются почти все клиенты PostgreSQL. В ней указаны адрес, порт, имя базы и пользователь, а записать её можно в виде адреса или в виде пар ключ и значение. Адрес зависит от того, где работает сервис. Программе в сети тенанта, например на его виртуальной машине, подходит имя Service `postgres-orders-rw`, который всегда ведёт на основной экземпляр базы, и о нём подробнее пойдёт речь в следующем уроке. Программа в кластере Kubernetes этого же тенанта, например в кластере `front`, тоже доходит до базы по внутреннему адресу, но только по полному имени с доменом платформы, `postgres-orders-rw.tenant-academy.svc.cozy.local`: короткое имя `postgres-orders-rw.tenant-academy` из пода такого кластера не находится, что проверено на Cozystack 1.8.0. Внешний адрес базы, о котором рассказывает [урок «Свой адрес из пула и балансировщик TCP»](' + c1Link('own-address') + '), нужен программе за пределами платформы, например клиенту на ноутбуке аналитика. Ниже строка для программы в сети тенанта:',
      'A service connects to the database with a connection string of the libpq library, which almost every PostgreSQL client uses. The string holds the address, the port, the database name and the user, and it can be written as a URI or as key and value pairs. The address depends on where the service runs. A program in the tenant’s network, for example on its virtual machine, can use the name of the `postgres-orders-rw` Service, which always points to the database’s primary, and the next lesson covers it in more detail. A program in a Kubernetes cluster of the same tenant, such as cluster `front`, also reaches the database at an internal address, but only by the full name in the platform’s domain, `postgres-orders-rw.tenant-academy.svc.cozy.local`: the short name `postgres-orders-rw.tenant-academy` does not resolve from a pod of such a cluster, as checked on Cozystack 1.8.0. The database’s external address, the subject of [the lesson “An address of its own and the TCP Balancer”](' + c1Link('own-address') + '), is for a program outside the platform, such as a client on an analyst’s laptop. Below is the string for a program in the tenant’s network:',
    ),
    figure('dsn-string', DSN),
    text(
      'password-apart',
      'Пароля в строке нет, и так удобнее. Libpq берёт недостающие части из переменных окружения `PGHOST`, `PGDATABASE`, `PGUSER` и `PGPASSWORD`, поэтому адрес и имя базы можно записать прямо в манифест сервиса, а пользователя и пароль взять из Secret. Пароли, которые выдаёт платформа, состоят из 32 латинских букв и цифр, так что даже в строке подключения или в командной оболочке их не нужно экранировать. Так выглядит часть Deployment сервиса `orders-api`, где вместо `<db-address>` стоит адрес базы для того места, где работает сервис, а Secret `orders-db` подключён целиком как переменные окружения:',
      'There is no password in the string, and that is more convenient. libpq takes the missing parts from the environment variables `PGHOST`, `PGDATABASE`, `PGUSER` and `PGPASSWORD`, so the address and the database name can go straight into the service’s manifest, while the user and the password come from a Secret. The passwords the platform issues are 32 Latin letters and digits, so they need no escaping even in a connection string or a shell. This is the part of the Deployment of the service `orders-api`, where `<db-address>` stands for the database address that fits the place the service runs in, and the `orders-db` Secret is loaded whole as environment variables:',
    ),
    figure('deploy', DEPLOY),
    quiz('check-envfrom', 'cozy.q.c1-m3-envfrom'),
    text(
      'pipe',
      'Secret лежит в том кластере Kubernetes, где работает сервис, например в собственном кластере команды, о котором пойдёт речь в [уроке «Когда команде нужен свой кластер»](' + c1Link('own-cluster') + '). Пароль можно перенести из ответа `mint` прямо в Secret, ни разу не выводя его на экран: утилита jq достаёт поле `status.password` в переменную оболочки, а `kubectl create secret` с ключами `--dry-run=client -o yaml` и `kubectl apply` создаёт Secret или обновляет уже существующий. После этого поды нужно перезапустить, потому что переменные окружения из Secret Kubernetes подставляет один раз, когда запускает контейнер. Обратите внимание, что команды идут в два разных места. Пароль выдаёт API платформы, поэтому `mint` уходит туда, а Secret и перезапуск относятся к кластеру, где работает сервис, и в примере ниже им указан контекст этого кластера, `front`:',
      'The Secret is kept in the Kubernetes cluster where the service runs, for example in the team’s own cluster, the subject of [the lesson “When a team needs a cluster of its own”](' + c1Link('own-cluster') + '). The password can go from the `mint` reply straight into the Secret without ever being printed: the jq tool takes the field `status.password` into a shell variable, and `kubectl create secret` with `--dry-run=client -o yaml` piped into `kubectl apply` creates the Secret or updates an existing one. After that the pods have to be restarted, because Kubernetes fills in environment variables from a Secret only once, when it starts the container. Note that the commands go to two different places. The platform’s API issues the password, so `mint` goes there, while the Secret and the restart belong to the cluster where the service runs, and in the example below they name that cluster’s context, `front`:',
    ),
    figure('handover', HANDOVER),
    quiz('check-env', 'cozy.q.c1-m3-env'),
    text(
      'one-password',
      'Порядок этих команд решает, заметит ли сервис смену пароля. Вы уже знаете, что у пользователя Postgres один пароль, и повторный `mint` сразу заменяет старый. Если выдать новый пароль тому же пользователю `web`, от имени которого работает сервис, то с этого момента и до конца перезапуска каждое новое соединение сервиса со старым паролем получает отказ. Поэтому для [[cozy.password-rotation|смены пароля без простоя]] в манифест заранее добавляют второго пользователя `web2` с теми же ролями. Сервис переводят на него, пока пароль `web` ещё работает, и только потом отзывают пароль `web`. В следующий раз пользователи меняются местами: выдают новый пароль `web`, переводят сервис обратно и отзывают пароль `web2`. Это работает, если таблицы базы принадлежат роли `orders_admin`, а не пользователю. Задание инициализации выдаёт права только на те таблицы, которые уже есть, а смена пароля его не запускает, поэтому таблица, созданная от имени `web2`, будет недоступна `web` до следующего обновления приложения. Пусть миграции сервиса выполняют `SET ROLE orders_admin;` перед тем, как создавать таблицы.',
      'The order of these commands decides whether the service notices the password change. You already know that a Postgres user has one password and that a repeated `mint` replaces the old one at once. If you mint a new password for the same user `web` the service runs as, then from that moment until the end of the restart every new connection of the service with the old password is rejected. So for a [[cozy.password-rotation|password change without downtime]] a second user `web2` with the same roles is added to the manifest in advance. The service is moved to it while the password of `web` still works, and only then is the password of `web` revoked. Next time the users swap places: a new password is minted for `web`, the service moves back, and the password of `web2` is revoked. This works if the database’s tables belong to the `orders_admin` role, not to a user. The init job grants privileges only on the tables that already exist, and a password change does not run it, so a table created as `web2` stays out of reach of `web` until the next upgrade of the application. Let the service’s migrations run `SET ROLE orders_admin;` before they create tables.',
    ),
    ...look(
      'password-model',
      'cozy.x.password-at-work',
      bi(
        'Схема ниже показывает сервис заказов во время смены пароля. Слева Secret `orders-db`, из которого поды берут пароль при запуске, рядом сам сервис `orders-api` с тремя подами и их открытыми соединениями, затем база `orders` с ролями `web` и `web2`, а справа объекты Credential обоих пользователей. Сверху стоит администратор тенанта: пароль, выданный запросом `mint`, попадает к нему и только через него доходит до Secret. Конверт показывает, что передаётся на каждом шаге, а после каждого действия один из подов открывает новое соединение, и вы видите, примет ли его база. Сначала схема проигрывает порядок, при котором сервис не получает ни одного отказа.',
        'The diagram below shows the order service during a password change. On the left is the `orders-db` Secret, from which the pods take the password at start, next to it the service `orders-api` itself with three pods and their open connections, then the `orders` database with the roles `web` and `web2`, and on the right the Credential objects of both users. On top stands the tenant administrator: a password issued by a `mint` request reaches them and only through them gets to the Secret. The envelope shows what is passed on at each step, and after every action one of the pods opens a new connection, so you see whether the database accepts it. First the diagram plays the order in which the service is not rejected once.',
      ),
      bi(
        'Нажмите «Проиграть» или листайте кнопкой «Шаг вперёд», чтобы пройти безопасный порядок до конца. Щёлкните по любому блоку, чтобы открыть карточку с объяснением и командой. Потом нажмите в разделе «Действия» кнопку «Начать с начала» и составьте свой порядок из кнопок выдачи пароля, записи в Secret, перезапуска и отзыва. Перед опасными шагами схема спросит, что случится. Под схемой видно число отказов при входе, число открытых соединений и последние строки журнала сервиса.',
        'Press “Play” or step with “Step forward” to go through the safe order to the end. Click any block to open a card with an explanation and a command. Then press “Start over” under “Actions” and build your own order from the buttons for minting, writing the Secret, restarting and revoking. Before risky steps the diagram asks what will happen. Under the diagram you see the number of rejected logins, the number of open connections and the last lines of the service’s log.',
      ),
      bi('Отказ, который вы видели в журнале сервиса, понадобится в модуле 12: сервис, который входит в базу с отозванным паролем, — одна из трёх поломок в [лабораторной «Три сломанных приложения»](' + c1Link('lab-three-broken') + '), и найти её нужно будет по состоянию Credential.', 'The rejection you saw in the service’s log will come up in module 12: a service that signs in with a revoked password is one of the three faults in [the lab “Three broken applications”](' + c1Link('lab-three-broken') + '), and you will have to find it by the state of the Credential.'),
    ),
    quiz('check-second-user', 'cozy.q.c1-m3-second-user'),
    text(
      'open-sessions',
      'Одна особенность отзыва касается безопасности. PostgreSQL проверяет пароль только при входе, поэтому отзыв не закрывает уже открытые соединения: если пароль украли и злоумышленник успел подключиться, его сессия продолжит работать, пока он её не закроет. Отзыв останавливает новые входы, а чтобы закрыть оставшиеся сессии, команда выдаёт этому пользователю новый пароль, входит в базу как этот пользователь и завершает остальные его сессии функцией `pg_terminate_backend`: PostgreSQL разрешает пользователю завершать сессии своей же роли. После этого пароль снова отзывают.',
      'One detail of revoking concerns security. PostgreSQL checks the password only at login, so a revoke does not close connections that are already open: if a password was stolen and the attacker has connected, their session keeps working until they close it. A revoke stops new logins, and to close the remaining sessions the team mints a new password for this user, signs in with it and ends the user’s other sessions with the function `pg_terminate_backend`: PostgreSQL lets a user end sessions of its own role. After that the password is revoked again.',
    ),
    quiz('check-open-session', 'cozy.q.c1-m3-open-session'),
    summary(
      'Сервис подключается к базе по строке libpq с адресом `postgres-orders-rw`, а пользователя и пароль берёт из Secret в своём кластере через переменные `PGUSER` и `PGPASSWORD`. Пароль переносят из ответа `mint` в Secret через jq, не выводя на экран, а потом перезапускают поды, потому что переменные окружения заполняются при запуске контейнера. Чтобы сменить пароль без простоя, сервис переводят на второго пользователя с теми же ролями: выдают ему пароль, записывают в Secret, перезапускают поды и только потом отзывают прежний пароль. Отзыв останавливает новые входы, но не закрывает открытые соединения.',
      'A service connects to the database with a libpq string pointing at `postgres-orders-rw` and takes the user and the password from a Secret in its own cluster through the variables `PGUSER` and `PGPASSWORD`. The password goes from the `mint` reply into the Secret through jq without being printed, and then the pods are restarted, because environment variables are filled in when the container starts. To change the password without downtime, the service moves to a second user with the same roles: a password is minted for it and written into the Secret, the pods restart, and only then is the previous password revoked. A revoke stops new logins but does not close open connections.',
    ),
  ],
};
