// Module 3, the final lesson: a recap and the module test. Items mix the
// theory lessons and both labs; the credentials list follows goldens/1.8.0
// transcript 04 (columns NAME, APPLICATION, USER, ORIGIN, AGE), the refusal
// is PostgreSQL's password authentication message, the Services are those of
// transcript 03. The revoked-user item uses the reports service and the user
// report, so it differs from module 12's item on web.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, finalTitle, mcq, moduleQuiz, options, S, src, text } from './shared';

const REVOKED = `$ kubectl get credentials.core.cozystack.io -n tenant-academy
NAME                     APPLICATION       USER     ORIGIN      AGE
postgres-orders.report   Postgres/orders   report   Revoked     3d
postgres-orders.web      Postgres/orders   web      Minted      3d
postgres-orders.web2     Postgres/orders   web2     NotIssued   3d`;

/** The last line of the service's own log, which the team ships to its log system (no tenant level reads pod logs through the API, transcript 09). */
const SERVICE_LOG = 'FATAL:  password authentication failed for user "report"';

export const M3_FINAL_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m3f-order',
    kind: 'order',
    prompt: bi('Сервис `orders-api` работает от имени пользователя `web`, а в манифесте базы уже есть `web2` с теми же ролями. Расставьте шаги смены пароля так, чтобы сервис не получил ни одного отказа при входе.', 'The service `orders-api` runs as the user `web`, and the database manifest already has `web2` with the same roles. Put the steps of the password change in an order in which the service is never refused a login.'),
    steps: [
      { id: 'mint', text: bi('выдать пароль `web2` запросом `mint`', 'mint a password for `web2`') },
      { id: 'secret', text: bi('записать `web2` и новый пароль в Secret `orders-db`', 'write `web2` and the new password into the Secret `orders-db`') },
      { id: 'restart', text: bi('перезапустить поды командой `kubectl rollout restart deployment orders-api`', 'restart the pods with `kubectl rollout restart deployment orders-api`') },
      { id: 'revoke', text: bi('отозвать пароль `web` запросом `revoke`', 'revoke the password of `web`') },
    ],
    explain: bi('Пароль `web` должен работать, пока последний под не перешёл на `web2`. Отзыв до перезапуска оставит старые поды без новых соединений, а Secret без перезапуска поды не перечитают.', 'The password of `web` has to work until the last pod has moved to `web2`. A revoke before the restart leaves the old pods without new connections, and without a restart the pods will not reread the Secret.'),
    concepts: ['cozy.password-rotation'],
  },
  {
    id: 'cozy.q.c1-m3f-bug',
    kind: 'bugfind',
    prompt: bi('Пользователь `report` нужен для отчётов и должен только читать, но в лабораторной он смог удалить строку из таблицы `orders`. Найдите строку манифеста, из-за которой у него есть право на запись.', 'The user `report` is meant for reports and should only read, yet in the lab it managed to delete a row from the table `orders`. Find the line of the manifest that gives it the right to write.'),
    lang: 'yaml',
    code: `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: orders
  namespace: tenant-academy
spec:
  replicas: 2
  users:
    web: {}
    report: {}
  databases:
    orders:
      roles:
        admin:
        - web
        - report
        readonly: []`,
    bug: [16],
    why: {
      16: bi('`report` стоит в списке `admin`, поэтому входит в роль `orders_admin` со всеми правами на базу. Пользователя `report` нужно перенести в список `readonly`.', '`report` is in the `admin` list, so it is a member of the role `orders_admin` with every right on the database. It belongs in the `readonly` list.'),
      10: bi('Строка `report: {}` только создаёт пользователя. Права на базу ему дают роли в `databases`.', 'The line `report: {}` only creates the user. The roles in `databases` give it rights on the database.'),
      17: bi('Пустой список `readonly` ничего не даёт и не отнимает. Право на запись пришло из другой строки.', 'An empty `readonly` list gives and takes nothing. The right to write came from another line.'),
      15: bi('`web` и должен писать, потому что сервис заказов работает от его имени.', '`web` is meant to write: the order service runs as `web`.'),
      9: bi('Строка `web: {}` создаёт пользователя для сервиса заказов, и прав на базу сама по себе не даёт. Права `web` пришли из списка `admin`, где ему и место.', 'The line `web: {}` creates the user for the order service and grants no rights on the database by itself. The rights of `web` come from the `admin` list, where it belongs.'),
      14: bi('Строка `admin:` только открывает список пользователей с полными правами на базу. Ошибка не в самом списке, а в том, кто в него попал.', 'The line `admin:` only opens the list of users with full rights on the database. The mistake is not the list itself but who got into it.'),
    },
    concepts: ['cozy.pg-users'],
  },
  mcq(
    'cozy.q.c1-m3f-revoked',
    bi(`Утром сервис отчётов \`reports-api\` перестал открывать новые соединения с базой, хотя старые соединения работают. Дежурный вывел список объектов Credential, а в системе журналов, куда команда пересылает журнал сервиса, нашёл его последнюю строку. Что произошло?\n\n\`\`\`\n${REVOKED}\n\`\`\`\n\nПоследняя строка журнала сервиса:\n\n\`\`\`\n${SERVICE_LOG}\n\`\`\``, `In the morning the reports service \`reports-api\` stopped opening new connections to the database, although the old ones keep working. The on-call engineer listed the Credential objects and found the service’s last log line in the log system where the team ships the service’s log. What happened?\n\n\`\`\`\n${REVOKED}\n\`\`\`\n\nThe last line of the service’s log:\n\n\`\`\`\n${SERVICE_LOG}\n\`\`\``),
    options(
      [bi('Сервис всё ещё входит в базу как `report`, а пароль `report` отозван', 'The service still signs in as `report`, whose password was revoked'), bi('Состояние `Revoked` значит, что в базе у `report` случайный пароль, которого никто не знает. Открытые соединения проверку пароля уже прошли, а каждое новое получает отказ, поэтому сервису нужно выдать новый пароль `report` и перезапустить его поды.', 'The state `Revoked` means that `report` has a random password in the database that nobody knows. Open connections have already passed the password check, while every new one is refused, so a new password has to be minted for `report` and the service’s pods restarted.')],
      [bi('База потеряла основной экземпляр, и сервис ждёт переключения', 'The database lost its primary, and the service waits for the failover'), bi('При отказе основного экземпляра ошибка была бы о соединении с сервером. Здесь сервер ответил и отказал в пароле.', 'With a lost primary the error would be about the connection to the server. Here the server answered and refused the password.')],
      [bi('Пользователя `report` удалили из `spec.users`', 'The user `report` was removed from `spec.users`'), bi('Тогда исчез бы и Credential `postgres-orders.report`, а он есть в списке.', 'Then the Credential `postgres-orders.report` would be gone too, and it is in the list.')],
    ),
    ['cozy.credential', 'cozy.password-rotation'],
  ),
  {
    id: 'cozy.q.c1-m3f-origin',
    kind: 'match',
    prompt: bi('Что покажет столбец ORIGIN у объекта Credential после каждого из этих событий? Сопоставьте событие с состоянием.', 'What will the ORIGIN column of a Credential show after each of these events? Match each event with a state.'),
    pairs: [
      { id: 'notissued', left: bi('пользователя `batch` для ночной выгрузки только что добавили в манифест', 'the user `batch` for the nightly export has just been added to the manifest'), right: 'NotIssued' },
      { id: 'minted', left: bi('дежурный получил пароль `batch` в ответе на запрос к подресурсу', 'the on-call engineer got the password of `batch` in the reply to a subresource request'), right: 'Minted' },
      { id: 'revoked', left: bi('пароль `batch` попал в журнал сборки, и администратор закрыл ему новые входы', 'the password of `batch` ended up in a build log, and the administrator closed it to new logins'), right: 'Revoked' },
      { id: 'migrated', left: bi('платформу обновили до 1.8, а пароль пользователя лежал в общем секрете приложения', 'the platform was upgraded to 1.8, and the user’s password sat in the application’s shared secret'), right: 'Migrated' },
    ],
    explain: bi('Новый пользователь получает случайный пароль, которого никто не видел, поэтому `NotIssued`. Ответ на `mint` показывает пароль одному человеку, поэтому `Minted`. Закрыть новые входы можно только запросом `revoke`, поэтому `Revoked`. Пароль из общего секрета прежних версий платформа переносит, и знают его все, кто мог читать тот секрет, поэтому `Migrated`.', 'A new user gets a random password nobody has seen, so `NotIssued`. The reply to `mint` shows the password to one person, so `Minted`. Only a `revoke` request closes new logins, so `Revoked`. The platform carries over a password from the shared secret of earlier versions, and everyone who could read that secret knows it, so `Migrated`.'),
    concepts: ['cozy.credential'],
  },
  {
    id: 'cozy.q.c1-m3f-revoke',
    kind: 'fill-command',
    prompt: bi('Сервис уже работает от имени `web2`, а пароль пользователя `web` приложения Postgres `orders` нужно отозвать. Допишите команду.', 'The service already runs as `web2`, and the password of the user `web` of the Postgres application `orders` has to be revoked. Complete the command.'),
    template: 'kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/___ -f credential-request.json',
    answers: ['postgres-orders.web/revoke'],
    misconceptions: [
      { match: 'web2/', why: bi('Сейчас сервис работает от имени `web2`, и отзыв этого пароля оставит его без новых соединений.', 'The service runs as `web2` now: revoking this password leaves it without new connections.') },
      { match: 'web/mint', why: bi('`mint` выдаст `web` новый пароль. Чтобы пароль не достался никому, нужен `revoke`.', '`mint` issues a new password for `web`. To leave the password with nobody, you need `revoke`.') },
      { match: '^\\s*web/', why: bi('Credential называется по релизу базы, поэтому его имя начинается с `postgres-orders.`.', 'A Credential is named after the database’s release: its name starts with `postgres-orders.`.') },
    ],
    explain: bi('После `revoke` в базе у `web` случайный пароль, которого платформа никому не показывает, а Credential переходит в состояние `Revoked`. Ответ на этот запрос пароля не содержит.', 'After `revoke` the user `web` has a random password in the database that the platform shows to nobody, and the Credential moves to the state `Revoked`. The reply to this request holds no password.'),
    concepts: ['cozy.credential'],
  },
  {
    id: 'cozy.q.c1-m3f-failover',
    kind: 'multi',
    prompt: bi('Узел с основным экземпляром базы `orders` из двух экземпляров потерял питание. Что команда увидит в первые минуты? Отметьте все подходящие варианты.', 'The node with the primary of the two-instance database `orders` lost power. What will the team see in the first minutes? Select all that apply.'),
    options: [
      { id: 'gap', text: bi('новые подключения через `postgres-orders-rw` около минуты не проходят', 'new connections through `postgres-orders-rw` fail for about a minute'), correct: true, why: bi('Пока Kubernetes не пометит узел и CloudNativePG не назначит основным экземпляром реплику, `-rw` ведёт на выключенный экземпляр.', 'Until Kubernetes marks the node and CloudNativePG promotes the replica, `-rw` points to the powered-off instance.') },
      { id: 'ro', text: bi('у `postgres-orders-ro` не остаётся ни одного пода', '`postgres-orders-ro` has no pod left'), correct: true, why: bi('Единственный оставшийся экземпляр стал основным, а `-ro` ведёт только на реплики.', 'The only remaining instance became the primary, and `-ro` points only to replicas.') },
      { id: 'lost', text: bi('несколько последних подтверждённых записей может не оказаться на новом основном экземпляре', 'a few of the last confirmed writes may be missing on the new primary'), correct: true, why: bi('Репликация по умолчанию асинхронная, и реплика могла не получить последние транзакции.', 'Replication is asynchronous by default, and the replica may not have received the last transactions.') },
      { id: 'address', text: bi('сервису нужно вписать адрес нового основного экземпляра', 'the service needs the address of the new primary'), why: bi('`-rw` сам переключается на новый основной экземпляр, адрес остаётся прежним.', '`-rw` switches to the new primary by itself, and the address stays the same.') },
      { id: 'password', text: bi('пароли пользователей нужно выдать заново', 'user passwords have to be minted again'), why: bi('Роли и их пароли хранятся в самой базе и переходят на реплику вместе с данными.', 'Roles and their passwords live in the database itself and reach the replica together with the data.') },
    ],
    concepts: ['cozy.cnpg-services', 'cozy.failover'],
  },
  mcq(
    'cozy.q.c1-m3f-status',
    bi('Ночная сверка бухгалтерии раз в час читает вчерашние счета из базы `invoices` из двух экземпляров. Ей не важно, если данные отстают на несколько секунд, но прерываться при переключении базы она не должна. К какому Service ей подключаться?', 'The accounting team’s nightly check reads yesterday’s invoices once an hour from the two-instance database `invoices`. A lag of a few seconds does not matter to it, but it must not stop when the database fails over. Which Service should it connect to?'),
    options(
      [bi('`postgres-invoices-r`', '`postgres-invoices-r`'), bi('`-r` ведёт на любой готовый экземпляр, поэтому работает и тогда, когда после отказа остался один экземпляр и он стал основным.', '`-r` points to any ready instance, so it works even when one instance is left after the failure and has become the primary.')],
      [bi('`postgres-invoices-ro`', '`postgres-invoices-ro`'), bi('`-ro` ведёт только на реплики, а после отказа у базы из двух экземпляров реплики не остаётся, пока прежний основной экземпляр не вернётся.', '`-ro` points only to replicas, and after a failure a two-instance database has no replica until the former primary returns.')],
      [bi('`postgres-invoices-rw`', '`postgres-invoices-rw`'), bi('`-rw` около минуты ведёт на выключенный экземпляр, пока CloudNativePG не назначит основным экземпляром реплику, и сверка в это время получит отказ.', '`-rw` points to the powered-off instance for about a minute, until CloudNativePG promotes the replica, and the check is refused during that time.')],
    ),
    ['cozy.cnpg-services'],
  ),
];

export const m3Final: Lesson = {
  id: `${BLOCK}.m3-final`,
  block: BLOCK,
  title: finalTitle(3),
  summary: bi('Тест модуля проверяет, как вместе работают пользователи и роли базы, Credentials API, смена пароля через второго пользователя и поведение сервиса при отказе основного экземпляра.', 'The module quiz checks how the database’s users and roles, the Credentials API, the password change through a second user and the service’s behavior during a primary failure work together.'),
  introduces: [],
  uses: ['cozy.pg-users', 'cozy.credential', 'cozy.password-rotation', 'cozy.cnpg-services', 'cozy.failover'],
  tier: 'core',
  minutes: 15,
  verifiedVersion: VERIFIED,
  sources: src([S.postgresChart, S.credentials, S.cnpgServices, S.cnpgFailover]),
  sections: [
    text(
      'recap',
      'В этом модуле команда «Заказы» настроила доступ к своей базе. Пользователей она перечисляет в `spec.users`, а права на базу даёт ролями `admin` и `readonly` в `spec.databases`. Пароль каждого пользователя выдаёт Credentials API: запрос `mint` показывает новый пароль один раз и заменяет прежний, `revoke` оставляет пользователя со случайным паролем, а состояние Credential говорит, кто вообще может войти. PostgreSQL проверяет пароль только при входе, поэтому пароль меняют через второго пользователя: выдают ему пароль, записывают в Secret сервиса, перезапускают поды и только потом отзывают старый, а таблицы сервис создаёт от имени роли `orders_admin`, чтобы они остались доступны обоим пользователям. При отказе основного экземпляра сервис около минуты не может открыть новые соединения через `-rw`, а потом попадает на новый основной экземпляр по тому же адресу, и команда знает, сколько записей стоил такой отказ. Тест ниже проверяет всё это вместе, а следующий модуль знакомит с другими базами данных каталога.',
      'In this module the Orders team set up access to its database. It lists users in `spec.users` and grants rights on the database with the `admin` and `readonly` roles in `spec.databases`. The Credentials API issues every user’s password: a `mint` request shows the new password once and replaces the previous one, `revoke` leaves the user with a random password, and the Credential’s state tells who can sign in at all. PostgreSQL checks the password only at login, so the password is changed through a second user: a password is minted for it and written into the service’s Secret, the pods restart, and only then is the old one revoked, while the service creates tables as the role `orders_admin`, so that they stay open to both users. When the primary fails, the service cannot open new connections through `-rw` for about a minute and then reaches the new primary at the same address, and the team knows how many writes such a failure cost. The quiz below checks all of this together, and the next module introduces the other databases of the catalog.',
      'review',
    ),
    moduleQuiz(3, M3_FINAL_QUIZ.map((q) => q.id)),
    text(
      'transfer',
      'Теперь примерьте модуль к своей работе. Сколько программ и людей сейчас входят в базу вашего сервиса под одним и тем же пользователем, и кто из них на самом деле должен только читать? Когда пароль базы вашего сервиса меняли в последний раз, сколько длился простой и кто узнал о смене последним? Знаете ли вы, сколько подтверждённых записей пропадает у вашего сервиса при отказе основного экземпляра и повторяет ли он оборванные запросы сам?',
      'Now try the module on your own work. How many programs and people sign in to your service’s database as one and the same user now, and which of them should in fact only read? When was your service’s database password last changed, how long was the downtime, and who learned about the change last? Do you know how many confirmed writes your service loses when the primary fails, and does it retry broken queries by itself?',
      'review',
    ),
  ],
};
