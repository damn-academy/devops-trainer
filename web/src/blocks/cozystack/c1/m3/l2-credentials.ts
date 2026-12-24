// Module 3, lesson 2 «Как выдать, отозвать и сменить пароль через Credentials API». One
// Credential per Postgres user (CredentialTemplate of credentials.yaml), its
// origins NotIssued, Migrated, Minted, Revoked (credential_types.go); mint
// returns a fresh password once and stores only its SCRAM verifier, revoke
// stores a discarded random one (subresources.go); the account Secret
// <release>.<user>.account carries the label cnpg.io/reload, so CloudNativePG
// applies a new password within seconds (release notes v1.8.0). One password
// per user: a second mint replaces the first. Events CredentialIssued and
// CredentialRevoked «password of user <u> issued|revoked by <who>» on the
// application (event.go). The old Secret <release>-credentials is gone
// (release notes, transcript 04). Rights: get for all four levels, mint and
// revoke for admin and super-admin (transcript 09). Outputs: transcript 04.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, figure, matrix, mcq, mintCmd, options, quiz, S, src, summary, text } from './shared';

export const CREDENTIALS_QUIZ: QuizItem[] = [
  {
    id: 'cozy.q.c1-m3-origin',
    kind: 'match',
    prompt: bi('Сопоставьте значение столбца ORIGIN у объекта Credential с тем, кто сейчас знает действующий пароль пользователя.', 'Match each value of the ORIGIN column of a Credential with who knows the user’s current password now.'),
    pairs: [
      { id: 'notissued', left: 'NotIssued', right: bi('никто, потому что пароль случайный и его никому не показывали', 'nobody: the password is random and was shown to no one') },
      { id: 'minted', left: 'Minted', right: bi('тот, кто вызвал `mint`, потому что пароль показан ему один раз', 'whoever called `mint`: the password was shown to them once') },
      { id: 'revoked', left: 'Revoked', right: bi('никто, потому что пароль отозван, а новый не выдан', 'nobody: the password was revoked and no new one issued') },
      { id: 'migrated', left: 'Migrated', right: bi('все, кто мог читать прежний Secret с паролем до обновления платформы', 'everyone who could read the old Secret with the password before the platform upgrade') },
    ],
    explain: bi('Credential хранит не пароль, а его происхождение. Войти в базу можно только в двух состояниях из четырёх, и это `Minted` и `Migrated`. В состоянии `Migrated` пароль раньше лежал в Secret, который читали многие, поэтому после обновления платформы его стоит заменить новым `mint`.', 'A Credential holds where the password came from, not the password itself. A login is possible in only two of the four states, `Minted` and `Migrated`. In the `Migrated` state, the password used to sit in a Secret that many people could read, so after the platform upgrade it should be replaced with a new `mint`.'),
    concepts: ['cozy.credential'],
  },
  {
    id: 'cozy.q.c1-m3-mint-cmd',
    kind: 'fill-command',
    prompt: bi('Администратору тенанта нужен пароль пользователя `report` базы `orders`. Тело запроса лежит в файле `credential-request.json`. Допишите команду.', 'The tenant administrator needs a password for the `report` user of the `orders` database. The request body is in the `credential-request.json` file. Complete the command.'),
    template: 'kubectl create --raw /apis/core.cozystack.io/v1alpha1/namespaces/tenant-academy/credentials/___ -f credential-request.json',
    answers: ['postgres-orders.report/mint'],
    misconceptions: [
      { match: '^\\s*orders\\.report', why: bi('Credential называется по релизу, а релиз базы — `postgres-orders`, поэтому имя начинается с `postgres-`.', 'A Credential is named after the release, and the database’s release is `postgres-orders`, so the name starts with `postgres-`.') },
      { match: 'report/revoke', why: bi('`revoke` отзывает пароль и нового не выдаёт. Пароль выдаёт подресурс `mint`.', '`revoke` withdraws the password and issues no new one. The `mint` subresource issues a password.') },
      { match: 'report\\s*$', why: bi('Запрос нужно отправить не самому Credential, а его подресурсу, поэтому допишите `/mint`.', 'The request goes to the Credential’s subresource rather than to the Credential itself: add `/mint`.') },
    ],
    explain: bi('Ответ на этот запрос содержит пароль в поле `status.password`, и больше его не покажет никто: платформа хранит только проверочное значение SCRAM, из которого пароль не восстановить.', 'The reply to this request holds the password in the `status.password` field, and nobody will show it again: the platform keeps only a SCRAM verifier, from which the password cannot be recovered.'),
    concepts: ['cozy.credential'],
  },
  mcq(
    'cozy.q.c1-m3-remint',
    bi('Сервис заказов работает от имени пользователя `web`. Разработчик потерял пароль и выдал `web` новый запросом `mint`, а сервис пока не трогал. Что будет с сервисом через минуту?', 'The order service runs as the `web` user. A developer lost the password and minted a new one for `web`, without touching the service yet. What happens to the service a minute later?'),
    options(
      [bi('Открытые соединения останутся, а новые получат отказ', 'Open connections stay, while new ones are rejected'), bi('У пользователя один пароль, и `mint` его заменил. PostgreSQL проверяет пароль только при входе, поэтому уже открытые соединения не разрываются, но любое новое соединение сервиса старым паролем не пройдёт.', 'A user has one password, and `mint` replaced it. PostgreSQL checks the password only at login, so connections that are already open stay, but any new connection of the service with the old password fails.')],
      [bi('Ничего не изменится, и старый пароль будет работать, пока его не отзовут командой `revoke`', 'Nothing: the old password works until someone revokes it with `revoke`'), bi('Двух паролей у одного пользователя не бывает, и новый `mint` сразу заменяет действующий.', 'A user never has two passwords: a new `mint` replaces the current one at once.')],
      [bi('Все соединения сервиса оборвутся в тот момент, когда выдан новый пароль', 'All of the service’s connections break the moment the new password is minted'), bi('Смена пароля не закрывает открытые сессии PostgreSQL, она действует только на новые входы.', 'A password change does not close open PostgreSQL sessions; it affects only new logins.')],
    ),
    ['cozy.credential'],
  ),
  mcq(
    'cozy.q.c1-m3-audit',
    bi('Двадцать минут назад кто-то выдал пользователю `web` новый пароль, и сервис заказов начал получать отказы при входе. Платформа «Веллума» пускает людей в консоль через Keycloak. Где команда найдёт, кто это сделал?', 'Twenty minutes ago someone minted a new password for the `web` user, and the order service began to get rejected logins. The Vellum platform signs people in to the console through Keycloak. Where will the team find who did it?'),
    options(
      [bi('В событии `CredentialIssued` у приложения `orders` и в поле `status.history` объекта `postgres-orders.web`', 'In the `CredentialIssued` event of the `orders` application and in the `status.history` field of the `postgres-orders.web` object'), bi('Событие называет того, кто отправил запрос, и при входе через Keycloak это имя человека. События хранятся около часа, поэтому двадцатиминутное ещё на месте, а `status.history` хранит десять последних операций с паролем, начиная с самой свежей.', 'The event names whoever sent the request, which with Keycloak sign-in is a person’s name. Events are kept for about an hour, so one from twenty minutes ago is still there, and `status.history` keeps the last ten operations on the password, newest first.')],
      [bi('В журнале PostgreSQL, где рядом с новым паролем записано имя пользователя консоли, который отправил запрос на выдачу', 'In the PostgreSQL log, which records each new password next to the name of the console user in the tenant who sent the mint request'), bi('Пароль в журналы не попадает, а PostgreSQL видит только оператора, который применил проверочное значение.', 'The password never gets into logs, and PostgreSQL sees only the operator that applied the verifier.')],
      [bi('Нигде, потому что запрос `mint` не создаёт ни события, ни записи в самом объекте Credential', 'Nowhere, because a `mint` request creates neither an event nor a record in the Credential object itself'), bi('Каждая выдача пароля оставляет запись в истории объекта Credential и событие у приложения.', 'Every mint leaves a record in the Credential object’s history and an event on the application.')],
    ),
    ['cozy.credential'],
  ),
  mcq(
    'cozy.q.c1-m3-who-knows',
    bi('В выводе выше у объекта `postgres-orders.web` происхождение пароля `NotIssued`, а в поле `by` записан `system:serviceaccount:cozy-system:cozystack-controller`. Кто сейчас может войти в базу как `web`?', 'In the output above the `postgres-orders.web` object has the password origin `NotIssued`, and the `by` field holds `system:serviceaccount:cozy-system:cozystack-controller`. Who can sign in to the database as `web` now?'),
    options(
      [bi('Никто, потому что пароль задан, но не показан ни одному человеку и ни одной программе', 'Nobody, because the password is set but has been shown to no person and no program'), bi('Пароль задал контроллер платформы, а `NotIssued` значит, что его не показали никому. Поле `by` называет того, кто задал пароль, а не того, кто его знает. Войти станет можно после запроса `mint`.', 'The platform’s controller set the password, and `NotIssued` means it was shown to nobody. The `by` field names who set the password, not who knows it. A login becomes possible after a `mint` request.')],
      [bi('Контроллер `cozystack-controller`, и сервис войдёт в базу по его токену', 'The `cozystack-controller` controller, and the service signs in with its token'), bi('Контроллер записывает пароль в служебный секрет пользователя, а свой токен сервисам не раздаёт. Войти как `web` можно только с паролем, который выдал запрос `mint`.', 'The controller writes the password into the user’s internal secret and does not hand its token to services. Signing in as `web` takes a password issued by a `mint` request.')],
      [bi('Любой уровень доступа тенанта, потому что пароль лежит в поле `status` объекта и виден каждому', 'Any access level of the tenant, because the password sits in the object’s `status` field for all to read'), bi('В `status` записаны только происхождение пароля и история операций, а самого пароля в объекте нет.', '`status` holds only the password’s origin and the history of operations; the password itself is not in the object.')],
    ),
    ['cozy.credential'],
  ),
];

const LIST = `$ kubectl get credentials.core.cozystack.io -n tenant-academy
NAME                     APPLICATION       USER     ORIGIN      AGE
postgres-orders.report   Postgres/orders   report   NotIssued   2m40s
postgres-orders.web      Postgres/orders   web      NotIssued   2m40s

$ kubectl get secret -n tenant-academy postgres-orders-credentials 2>&1
Error from server (NotFound): secrets "postgres-orders-credentials" not found`;

const YAML = `$ kubectl get credentials.core.cozystack.io -n tenant-academy postgres-orders.web -o yaml
apiVersion: core.cozystack.io/v1alpha1
kind: Credential
metadata:
  name: postgres-orders.web
  namespace: tenant-academy
spec:
  application:
    apiGroup: apps.cozystack.io
    kind: Postgres
    name: orders
  user: web
status:
  history:
  - at: "2026-12-09T21:23:37Z"
    by: system:serviceaccount:cozy-system:cozystack-controller
    operation: Create
  password:
    at: "2026-12-09T21:23:37Z"
    by: system:serviceaccount:cozy-system:cozystack-controller
    origin: NotIssued`;

const MINT = `$ cat credential-request.json
{"apiVersion":"core.cozystack.io/v1alpha1","kind":"CredentialRequest"}

$ ${mintCmd('postgres-orders.web')}
{
  "kind": "CredentialRequest",
  "apiVersion": "core.cozystack.io/v1alpha1",
  "metadata": {},
  "spec": {},
  "status": {
    "username": "web",
    "password": "<redacted>",
    "issuedAt": "2026-12-09T21:26:19Z"
  }
}`;

const REVOKE = `$ ${mintCmd('postgres-orders.report', 'revoke')}
{
  "kind": "CredentialRequest",
  "apiVersion": "core.cozystack.io/v1alpha1",
  "metadata": {},
  "spec": {},
  "status": {
    "username": "report",
    "issuedAt": "2026-12-09T21:26:19Z"
  }
}

$ kubectl get credentials.core.cozystack.io -n tenant-academy
NAME                     APPLICATION       USER     ORIGIN    AGE
postgres-orders.report   Postgres/orders   report   Revoked   2m43s
postgres-orders.web      Postgres/orders   web      Minted    2m43s`;

const RIGHTS = `VERB GROUP/RESOURCE[/SUBRESOURCE] (NAMESPACE)                      view   use    admin  super
get core.cozystack.io/credentials (tenant-academy)                 yes    yes    yes    yes
create core.cozystack.io/credentials/mint (tenant-academy)         no     no     yes    yes
create core.cozystack.io/credentials/revoke (tenant-academy)       no     no     yes    yes`;

export const credentialsApi: Lesson = {
  id: `${BLOCK}.credentials-api`,
  block: BLOCK,
  title: bi('Как выдать, отозвать и сменить пароль через Credentials API', 'How to mint, revoke and change a password through the Credentials API'),
  summary: bi(
    'Пароли пользователей Postgres в Cozystack 1.8 не лежат в секрете, который можно прочитать. На каждого пользователя есть объект Credential, а пароль выдаёт запрос `mint`, один раз и только тому, кто его отправил. Урок показывает состояния Credential, выдачу, отзыв и смену пароля, то, кто из команды может это делать, и где потом видно, кто и когда выдал пароль.',
    'Postgres user passwords in Cozystack 1.8 do not sit in a secret anyone can read. Every user has a Credential object, and the `mint` request issues the password once and only to whoever sent it. The lesson shows the states of a Credential, minting, revoking and changing a password, who in the team may do this, and where you later see who issued a password and when.',
  ),
  introduces: ['cozy.credential'],
  uses: ['cozy.pg-users', 'cozy.access-level', 'cozy.tenantsecrets', 'cozy.application', 'k8s.secret', 'k8s.events'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.credentials, S.postgresCredentials, S.credentialsRest, S.credentialTypes, S.credentialEvents, S.releaseNotes, S.roles, S.pgAuthPassword]),
  sections: [
    text(
      'hook',
      'До версии 1.8 пароли пользователей Postgres лежали в секрете `<релиз>-credentials`, и прочитать их мог любой, у кого был доступ к этому секрету, в любой момент и сколько угодно раз. Узнать, кто из команды видел пароль сервиса, было нельзя, а сменить его можно было только правкой манифеста. В версии 1.8 этот секрет исчез, и пароль теперь получают отдельным запросом: в ответе он показан один раз, а в объекте рядом записано, кто и когда его получил. Этот урок объясняет, как с этим работать.',
      'Before version 1.8 Postgres user passwords sat in the `<release>-credentials` secret, and anyone with access to that secret could read them at any moment and as many times as they liked. There was no way to tell who in the team had seen the service’s password, and changing it took an edit of the manifest. In version 1.8 this secret is gone, and a password now comes from a separate request: the reply shows it once, and an object next to it records who received it and when. This lesson explains how to work with that.',
      'hook',
    ),
    text(
      'object',
      'Для каждого пользователя из `spec.users` платформа заводит объект [[cozy.credential|Credential]] в API `core.cozystack.io`. Он называется по релизу приложения и имени пользователя, например `postgres-orders.web`, появляется вместе с пользователем и исчезает, когда пользователя убирают из манифеста или удаляют приложение. Сразу после заказа базы `orders` объекты выглядели так, а прежнего секрета с паролями уже не было:',
      'For every user in `spec.users` the platform keeps a [[cozy.credential|Credential]] object in the `core.cozystack.io` API. It is named after the application’s release and the user, for example `postgres-orders.web`; it appears together with the user and disappears when the user is removed from the manifest or the application is deleted. Right after the `orders` database was ordered, the objects looked like this, and the old secret with the passwords no longer existed:',
    ),
    figure('list', LIST),
    text(
      'origin',
      'Пароля в объекте нет, и это сделано нарочно: столбец ORIGIN показывает только, откуда взялся действующий пароль и, значит, кто его знает. Состояние `NotIssued` означает, что контроллер платформы задал пользователю случайный пароль и никому его не показал, поэтому войти в базу как этот пользователь пока не может никто. Состояние `Migrated` бывает у пользователей, чей пароль до обновления платформы до версии 1.8 лежал в общем секрете приложения: пароль перенесён оттуда, и знают его все, кто мог читать тот секрет. Подробности видны в самом объекте: поле `status.password` говорит, кто и когда в последний раз менял пароль, а `status.history` хранит десять последних операций с ним, начиная с самой свежей. Полную историю всех операций хранит журнал аудита API-сервера, который читает администратор платформы:',
      'There is no password in the object, and that is deliberate: the ORIGIN column shows only where the current password came from and therefore who knows it. The state `NotIssued` means that the platform’s controller gave the user a random password and showed it to nobody, so nobody can sign in as this user yet. The state `Migrated` belongs to users whose password, before the platform was upgraded to version 1.8, sat in the application’s shared secret: the password was carried over from there, and everyone who could read that secret knows it. The object itself shows the details: the `status.password` field says who changed the password last and when, and `status.history` keeps the last ten operations on it, newest first. The full history of every operation is in the API server’s audit log, which the platform administrator reads:',
    ),
    figure('yaml', YAML),
    quiz('check-who-knows', 'cozy.q.c1-m3-who-knows'),
    text(
      'mint',
      'Пароль выдают запросом к подресурсу `mint`. У kubectl нет отдельной команды для таких подресурсов, поэтому запрос отправляют командой `kubectl create --raw`, а его тело, одну строку JSON с видом объекта CredentialRequest, сохраняют в файл. Платформа создаёт новый случайный пароль, сохраняет у себя только его проверочное значение SCRAM, из которого пароль не восстановить, и возвращает сам пароль в поле `status.password`. В ответе ниже, записанном на настоящей платформе 1.8.0, пароль заменён на `<redacted>`:',
      'The `mint` subresource issues the password. kubectl has no separate command for subresources, so the request is sent with `kubectl create --raw`, and its body, one line of JSON naming the CredentialRequest kind, is kept in a file. The platform creates a new random password, keeps only its SCRAM verifier, from which the password cannot be recovered, and returns the password itself in the `status.password` field. In the reply below, recorded on a real 1.8.0 platform, the password is replaced with `<redacted>`:',
    ),
    figure('mint-out', MINT),
    text(
      'once',
      'После этого ORIGIN у `postgres-orders.web` становится `Minted`. Новый пароль платформа записывает в служебный секрет пользователя, оператор CloudNativePG через несколько секунд применяет его в базе, и с этого момента база принимает только его. Показать пароль второй раз платформа не может, потому что сама его больше не знает. Если пароль потерян, его не ищут, а выдают новый.',
      'After this the ORIGIN of `postgres-orders.web` becomes `Minted`. The platform writes the new password into the user’s internal secret, the CloudNativePG operator applies it in the database within a few seconds, and from then on the database accepts only this password. The platform cannot show the password a second time, because it no longer knows it itself. If a password is lost, nobody searches for it: a new one is minted.',
    ),
    quiz('check-origin', 'cozy.q.c1-m3-origin', 'cozy.q.c1-m3-mint-cmd'),
    text(
      'revoke',
      'Запрос к подресурсу `revoke` отзывает пароль. Платформа и здесь записывает в базу новый случайный пароль, но в ответе его не возвращает, поэтому никто не может войти в базу как этот пользователь, пока кто-нибудь снова не выдаст пароль запросом `mint`. Отзывают пароль, когда пользователь больше не нужен, но удалять его из манифеста рано, или когда пароль мог попасть в чужие руки:',
      'A request to the `revoke` subresource withdraws the password. Here too the platform writes a new random password into the database, but it does not return it in the reply, so nobody can sign in as this user until someone mints a password again. A password is revoked when the user is no longer needed but it is too early to remove it from the manifest, or when the password may have fallen into the wrong hands:',
    ),
    figure('revoke-out', REVOKE),
    text(
      'change',
      'Отдельной операции смены пароля нет, потому что у пользователя всегда один действующий пароль: повторный `mint` выдаёт новый, а прежний через несколько секунд перестаёт подходить. Отзыв и смена действуют только на новые входы. PostgreSQL проверяет пароль, когда программа подключается, поэтому соединения, открытые со старым паролем, продолжают работать, пока программа сама их не закроет. Сервис с пулом соединений поэтому замечает смену пароля не сразу, а когда открывает следующее соединение, и следующий урок разбирает, как сменить пароль сервиса так, чтобы он этого не заметил вовсе.',
      'There is no separate operation for changing a password, because a user always has one current password: a repeated `mint` issues a new one, and the previous one stops working within a few seconds. Revoking and changing affect only new logins. PostgreSQL checks the password when a program connects, so connections opened with the old password keep working until the program closes them itself. A service with a connection pool therefore notices a password change only when it opens its next connection, and the next lesson shows how to change a service’s password so that it does not notice at all.',
    ),
    quiz('check-remint', 'cozy.q.c1-m3-remint'),
    text(
      'who',
      'Видеть объекты Credential и их историю может любой уровень доступа тенанта, а выдавать и отзывать пароли — только `admin` и `super-admin`. В эталонной матрице прав это три строки:',
      'Any access level of the tenant may see the Credential objects and their history, while only `admin` and `super-admin` may mint and revoke passwords. In the reference permissions matrix these are three rows:',
    ),
    matrix('rights', RIGHTS),
    text(
      'audit',
      'Кроме истории в самом объекте, каждая выдача пароля и каждый отзыв оставляют событие у приложения. Событие с причиной `CredentialIssued` или `CredentialRevoked` содержит текст вида `password of user web issued by anna@vellum.example`, где в конце стоит имя того, кто отправил запрос, а сам пароль в событие не попадает. События Kubernetes хранит недолго, по умолчанию около часа, поэтому для вчерашних выдач остаются история в объекте и журнал аудита. Те же кнопки выдачи и отзыва есть в консоли Cozystack на вкладке учётных данных приложения, и запрос из консоли записывается так же, от имени вошедшего в неё человека, потому что на платформе «Веллума» в консоль входят через Keycloak. На платформе без Keycloak консоль работает по токену сервисной учётной записи тенанта, и тогда в событии будет имя этой учётной записи, `system:serviceaccount:tenant-academy:tenant-academy`, а не человека.',
      'Besides the history in the object itself, every mint and every revoke leaves an event on the application. An event with the reason `CredentialIssued` or `CredentialRevoked` holds a text like `password of user web issued by anna@vellum.example`, ending with the name of whoever sent the request, and the password itself never gets into the event. Kubernetes keeps events for a short time, about an hour by default, so for yesterday’s mints the object’s history and the audit log remain. The same mint and revoke buttons are in the Cozystack console, on the application’s credentials tab, and a request from the console is recorded the same way, under the name of the person signed in to it, because on the Vellum platform people sign in to the console through Keycloak. On a platform without Keycloak the console works with the token of the tenant’s service account, and then the event names that account, `system:serviceaccount:tenant-academy:tenant-academy`, not a person.',
    ),
    quiz('check-audit', 'cozy.q.c1-m3-audit'),
    summary(
      'На каждого пользователя Postgres есть объект Credential `postgres-<приложение>.<пользователь>`, а прежнего секрета `<релиз>-credentials` в версии 1.8 нет. Credential хранит не пароль, а его происхождение, и оно бывает одним из четырёх: `NotIssued`, `Minted`, `Revoked` или `Migrated`. Подресурс `mint` выдаёт новый пароль один раз и заменяет прежний, `revoke` отзывает пароль и нового не выдаёт; обе операции доступны уровням `admin` и `super-admin` и оставляют запись в истории объекта и событие у приложения. Смена и отзыв действуют только на новые входы, а открытые соединения продолжают работать.',
      'Every Postgres user has a Credential object `postgres-<application>.<user>`, and the old secret `<release>-credentials` does not exist in version 1.8. A Credential holds where the password came from, not the password itself: `NotIssued`, `Minted`, `Revoked` or `Migrated`. The `mint` subresource issues a new password once and replaces the previous one, and `revoke` withdraws the password without issuing a new one; both are open to the `admin` and `super-admin` access levels and leave a record in the object’s history and an event on the application. A change or a revoke affects only new logins, and open connections keep working.',
    ),
  ],
};
