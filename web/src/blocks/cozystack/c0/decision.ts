// The lesson for a decision-maker (persona report 35-olga, round 2026-12-24):
// a CTO or head of infrastructure who chooses a platform for sensitive data
// and reads on a phone. No labs: what Cozystack gives and costs, where data
// lives and what leaves the servers (telemetry), tenant isolation, encryption
// at rest and in transit, backups as a platform service, the audit log,
// single sign-on, upgrades, support, and the questions to ask the team.
// It stands in the course wrap-up, before the closing lesson; the manager
// route of lesson 1 and of the course page leads here directly after lessons 1
// and 2, so every term the route has not introduced is explained where the
// lesson first uses it (re-check 24.12.2026, methodist Н-3).
//
// Every claim is checked against the Cozystack v1.8.0 code and, for
// behaviour, against goldens/1.8.0 (transcripts 07, 11, workshop 09, 14 and
// workshop 20-manager-security.txt, recorded on the workshop cluster; LUKS,
// etcd encryption, IPsec and Kafka/RabbitMQ backups in stand-luks-2026-12-24).
// The audit log reaches the root tenant's log storage only when the root
// tenant has monitoring on: monitoring-agents ships the audit input to
// vlinsert-generic, and packages/core/platform/values.yaml (monitoring.
// rootEnabled) says those redirects dead-end without it; on the nodes
// kube-apiserver keeps the files for 30 days (--audit-log-maxage=30 in
// workshop 20-manager-security.txt).

import { bi } from '../../../core/i18n';
import type { Concept, Lesson, QuizItem, SourceLink } from '../../../core/types';
import { mcq, options } from './m1/shared';
import { BLOCK, S, VERIFIED, src, summary, text } from './m5/shared';

const ID = `${BLOCK}.choosing-platform`;
const DOCS = 'https://cozystack.io/docs/v1.8';
const GH = 'https://github.com/cozystack/cozystack/blob/v1.8.0';

const SRC: Record<string, SourceLink> = {
  telemetry: { title: 'Cozystack v1.8: Telemetry', url: `${DOCS}/operations/configuration/telemetry/` },
  telemetryCode: { title: 'cozystack/cozystack v1.8.0: internal/telemetry', url: 'https://github.com/cozystack/cozystack/tree/v1.8.0/internal/telemetry' },
  encryption: { title: 'Cozystack v1.8: Encryption at Rest', url: `${DOCS}/operations/encryption/` },
  diskEncryption: { title: 'Cozystack v1.8: Creating Encrypted Storage on LINSTOR', url: `${DOCS}/storage/disk-encryption/` },
  platformValues: { title: 'cozystack/cozystack v1.8.0: platform values (networking.encryption, telemetry, authentication, monitoring.rootEnabled)', url: `${GH}/packages/core/platform/values.yaml` },
  tenantValues: { title: 'cozystack/cozystack v1.8.0: tenant values (monitoring)', url: `${GH}/packages/apps/tenant/values.yaml` },
  postgresTls: { title: 'cozystack/cozystack v1.8.0: Postgres application values (tls)', url: `${GH}/packages/apps/postgres/values.yaml` },
  tenantPolicies: { title: 'cozystack/cozystack v1.8.0: tenant network policies', url: `${GH}/packages/apps/tenant/templates/networkpolicy.yaml` },
  auditAgents: { title: 'cozystack/cozystack v1.8.0: monitoring-agents (audit log input)', url: `${GH}/packages/system/monitoring-agents/values.yaml` },
  oidc: { title: 'Cozystack v1.8: Enable OIDC Server', url: `${DOCS}/operations/oidc/enable_oidc/` },
  oidcUsers: { title: 'Cozystack v1.8: Users and roles', url: `${DOCS}/operations/oidc/users_and_roles/` },
  backups: { title: 'Cozystack v1.8: Backup classes', url: `${DOCS}/operations/services/backup-classes/` },
  upgrade: { title: 'Cozystack v1.8: Upgrading Cozystack', url: `${DOCS}/operations/cluster/upgrade/` },
  support: { title: 'Cozystack: Support', url: 'https://cozystack.io/support/' },
  community: { title: 'Cozystack: Community', url: 'https://cozystack.io/community/' },
  compliance: { title: 'Cozystack: Compliance', url: 'https://cozystack.io/compliance/' },
  k8sAudit: { title: 'Auditing — Kubernetes documentation', url: 'https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/' },
};

const c = (id: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: ID,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const DECISION_CONCEPTS: Concept[] = [
  c('cozy.telemetry', ['телеметрия платформы', 'platform telemetry'], [
    'Телеметрия платформы — сведения об установке Cozystack, которые оператор и контроллер платформы по умолчанию раз в 15 минут отправляют на адрес telemetry.cozystack.io: версии Cozystack и Kubernetes, число узлов, ёмкость кластера, установленные пакеты, число томов и число приложений каждого вида. Данных приложений, имён тенантов и пользователей в них нет. Отключают телеметрию двумя настройками: `cozystackOperator.disableTelemetry` в пакете установки платформы и `telemetry.disabled` в настройках самой платформы.',
    'Platform telemetry is the information about a Cozystack installation that the platform operator and controller send to telemetry.cozystack.io every 15 minutes by default: the Cozystack and Kubernetes versions, the number of nodes, the cluster capacity, the installed packages, the number of volumes and the number of applications of each kind. It contains no application data and no tenant or user names. It is turned off with two settings: `cozystackOperator.disableTelemetry` in the platform’s installation package and `telemetry.disabled` in the settings of the platform itself.',
  ], { ru: ['телеметрии платформы', 'телеметрию платформы', 'телеметрия', 'телеметрию', 'телеметрии'], en: ['telemetry'] }),
  c('cozy.encryption-at-rest', ['шифрование на дисках', 'encryption at rest'], [
    'Шифрование на дисках — запись данных на диск в зашифрованном виде, чтобы их нельзя было прочитать, забрав диск или его копию. В Cozystack 1.8 без дополнительной настройки так хранятся только секреты Kubernetes в etcd кластера платформы. Значения заказов в объектах HelmRelease, тома баз данных и диски машин записываются открытыми, пока администратор не включит для них шифрование: для HelmRelease — в настройках шифрования etcd, для томов — классом хранения со слоем LUKS.',
    'Encryption at rest means writing data to disk encrypted, so that nobody can read it by taking the disk or a copy of it. In Cozystack 1.8 only Kubernetes Secrets in the platform cluster’s etcd are stored this way without extra configuration. Order values in HelmRelease objects, database volumes and machine disks are written in plain form until the administrator turns encryption on for them: for HelmRelease objects in the etcd encryption settings, for volumes with a storage class that has a LUKS layer.',
  ], { ru: ['шифрования на дисках', 'шифрованием на дисках', 'шифрованию на дисках'], en: [] }),
  c('cozy.audit-log', ['журнал аудита', 'audit log'], [
    'Журнал аудита — записи API-сервера кластера платформы о каждом запросе к API: кто его сделал (пользователь и его группы), с какого адреса, какое действие над каким объектом и в каком пространстве имён, когда и с каким результатом. В Cozystack 1.8 на узлах с Talos его включает Talos, и API-сервер хранит файлы журнала на узлах control plane 30 дней. Если у корневого тенанта включён мониторинг, сборщик журналов платформы отправляет записи ещё и в систему журналов корневого тенанта. Действий внутри баз данных и машин, например SQL-запросов, в журнале нет.',
    'The audit log is the record the platform cluster’s API server keeps of every API request: who made it (the user and their groups), from which address, which action on which object in which namespace, when and with what result. In Cozystack 1.8 on Talos nodes, Talos turns it on, and the API server keeps the log files on the control plane nodes for 30 days. If monitoring is on in the root tenant, the platform’s log collector also sends the entries to the root tenant’s log storage. The log does not contain actions inside databases and machines, such as SQL queries.',
  ], { ru: ['журнала аудита', 'журнале аудита', 'журналом аудита'], en: ['audit logs'] }),
];

export const DECISION_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.dec-telemetry-what',
    bi(
      'Служба безопасности спрашивает, что Cozystack с настройками по умолчанию отправляет за пределы ваших серверов. Что ей ответить?',
      'The security team asks what Cozystack with its default settings sends outside your servers. What do you tell them?',
    ),
    options(
      [bi('Раз в 15 минут — сведения об установке: версии, число узлов, ёмкость, пакеты и число приложений каждого вида', 'Every 15 minutes, installation details: versions, node count, capacity, packages and application counts by kind'), bi('Это телеметрия платформы: её отправляют оператор и контроллер, а данных приложений и имён тенантов в ней нет.', 'This is platform telemetry: the operator and the controller send it, and it contains no application data and no tenant names.')],
      [bi('Ничего: платформа не обращается к адресам за пределами ваших серверов', 'Nothing: the platform never contacts addresses outside your servers'), bi('По умолчанию оператор и контроллер платформы отправляют телеметрию на telemetry.cozystack.io; её отключают двумя настройками.', 'By default the platform operator and controller send telemetry to telemetry.cozystack.io; two settings turn it off.')],
      [bi('Резервные копии баз данных, которые хранятся у разработчиков платформы', 'Database backups, which the platform’s developers keep'), bi('Резервные копии уходят в бакет корневого тенанта на ваших же серверах, а не к разработчикам.', 'Backups go to a bucket of the root tenant on your own servers, not to the developers.')],
      [bi('Журналы приложений и метрики узлов, чтобы авторы платформы могли помочь при сбое', 'Application logs and node metrics, so that the platform’s authors can help in a failure'), bi('Журналы остаются в системе журналов корневого тенанта на ваших серверах; в телеметрии только счётчики и версии.', 'Logs stay in the root tenant’s log storage on your servers; telemetry holds only counts and versions.')],
    ),
    ['cozy.telemetry'],
  ),
  mcq(
    'cozy.q.dec-telemetry-off',
    bi(
      'Чтобы выключить телеметрию, администратор включил в настройках самой платформы только `telemetry.disabled`, а пакет установки платформы не менял. Что продолжит уходить на telemetry.cozystack.io?',
      'To turn telemetry off, the administrator set only `telemetry.disabled` in the settings of the platform itself and left the platform’s installation package unchanged. What will keep going to telemetry.cozystack.io?',
    ),
    options(
      [bi('Сведения оператора платформы об узлах, ёмкости, пакетах и томах', 'The platform operator’s information about nodes, capacity, packages and volumes'), bi('`telemetry.disabled` выключает отправку только у контроллера; оператор выключает настройка `cozystackOperator.disableTelemetry` в пакете установки.', '`telemetry.disabled` stops only the controller; the operator is stopped by the `cozystackOperator.disableTelemetry` setting in the installation package.')],
      [bi('Ничего: эта настройка выключает всю телеметрию платформы', 'Nothing: this setting turns off all platform telemetry'), bi('Телеметрию отправляют два компонента, и эта настройка выключает только контроллер.', 'Two components send telemetry, and this setting stops only the controller.')],
      [bi('Число заказанных приложений каждого вида, которое считает контроллер', 'The number of ordered applications of each kind, which the controller counts'), bi('Число приложений отправляет контроллер, а его как раз выключает `telemetry.disabled`.', 'The application counts come from the controller, and `telemetry.disabled` is the setting that stops it.')],
      [bi('Имена тенантов и пользователей, которые завели команды', 'The names of the tenants and users the teams created'), bi('Имён тенантов и пользователей в телеметрии нет ни при каких настройках.', 'Telemetry never contains tenant or user names, whatever the settings.')],
    ),
    ['cozy.telemetry'],
  ),
  mcq(
    'cozy.q.dec-audit-who',
    bi(
      'Аудитор просит показать, кто вчера вечером удалил базу данных в тенанте бухгалтерии. Мониторинг корневого тенанта включён. Где это искать?',
      'An auditor asks you to show who deleted a database in the accounting tenant last night. Monitoring is on in the root tenant. Where do you look?',
    ),
    options(
      [bi('В журнале аудита API-сервера, который платформа собирает в систему журналов корневого тенанта', 'In the API server’s audit log, which the platform collects into the root tenant’s log storage'), bi('Удаление базы — запрос к API платформы, и API-сервер записал, кто его сделал; при включённом мониторинге корневого тенанта запись есть и в его системе журналов.', 'Deleting a database is a request to the platform API, and the API server recorded who made it; with monitoring on in the root tenant the entry is also in its log storage.')],
      [bi('В журнале самой базы PostgreSQL, где записаны её запросы', 'In the log of the PostgreSQL database itself, which records its queries'), bi('База удаляется запросом к API платформы, а не SQL-запросом, и её журнал удаляется вместе с ней.', 'The database is deleted with a request to the platform API, not with SQL, and its log goes away with it.')],
      [bi('На странице приложения в консоли тенанта, в разделе с его событиями', 'On the application’s page in the tenant console, in its events section'), bi('Удалённого приложения в консоли больше нет: консоль показывает текущее состояние, а не историю действий.', 'A deleted application is no longer in the console: the console shows the current state, not the history of actions.')],
      [bi('Нигде: Kubernetes не записывает, кто что сделал', 'Nowhere: Kubernetes does not record who did what'), bi('API-сервер кластера платформы ведёт журнал аудита: на узлах с Talos его включает Talos.', 'The platform cluster’s API server keeps an audit log: on Talos nodes Talos turns it on.')],
    ),
    ['cozy.audit-log'],
  ),
  mcq(
    'cozy.q.dec-audit-scope',
    bi(
      'Что из этого журнал аудита кластера платформы **не** покажет?',
      'Which of these will the platform cluster’s audit log **not** show?',
    ),
    options(
      [bi('Какие строки сотрудник прочитал SQL-запросом в базе данных', 'Which rows an employee read with an SQL query in a database'), bi('SQL-запрос выполняет сама база, а не API-сервер, поэтому в журнал аудита он не попадает; такие действия записывают средства самой базы.', 'The database itself runs an SQL query, not the API server, so it does not reach the audit log; the database records such actions with its own tools.')],
      [bi('Кто заказал виртуальную машину в тенанте', 'Who ordered a virtual machine in a tenant'), bi('Заказ машины — запрос к API платформы, и журнал записывает пользователя, действие и объект.', 'Ordering a machine is a request to the platform API, and the log records the user, the action and the object.')],
      [bi('С какого адреса пришёл запрос к API', 'Which address a request to the API came from'), bi('Журнал записывает, с какого адреса пришёл каждый запрос: это поле есть в каждой записи аудита Kubernetes.', 'The log records which address every request came from: every Kubernetes audit entry has this field.')],
      [bi('Получил ли пользователь отказ в правах', 'Whether a user was denied access'), bi('Журнал записывает результат каждого запроса, в том числе отказ с кодом 403.', 'The log records the result of every request, including 403 denials.')],
    ),
    ['cozy.audit-log'],
  ),
  mcq(
    'cozy.q.dec-at-rest',
    bi(
      'Что на установке Cozystack 1.8 хранится на дисках в зашифрованном виде без дополнительной настройки?',
      'What does a Cozystack 1.8 installation keep encrypted on disk without extra configuration?',
    ),
    options(
      [bi('Секреты Kubernetes в etcd кластера платформы', 'Kubernetes Secrets in the platform cluster’s etcd'), bi('На узлах с Talos API-сервер записывает секреты в etcd зашифрованными, а остальные объекты и тома — открытыми.', 'On Talos nodes the API server writes Secrets to etcd encrypted, and other objects and volumes in plain form.')],
      [bi('Тома баз данных в классе хранения `replicated`', 'Database volumes in the `replicated` storage class'), bi('Классы `local` и `replicated` пишут данные без шифрования; для шифрования томов администратор создаёт отдельный класс со слоем LUKS.', 'The `local` and `replicated` classes write data unencrypted; to encrypt volumes the administrator creates a separate class with a LUKS layer.')],
      [bi('Диски виртуальных машин', 'Virtual machine disks'), bi('Диск машины — такой же том в классе `local` или `replicated`, и без класса с LUKS он не шифруется.', 'A machine disk is the same kind of volume in the `local` or `replicated` class, and without a LUKS class it is not encrypted.')],
      [bi('Все диски узлов целиком, вместе с томами баз и машин', 'Every node disk as a whole, with database and machine volumes'), bi('Шифрования всех дисков узлов Cozystack 1.8 не включает: тома баз и диски машин шифруются только в отдельном классе хранения с LUKS.', 'Cozystack 1.8 does not turn on encryption of every node disk: database volumes and machine disks are encrypted only in a separate storage class with LUKS.')],
    ),
    ['cozy.encryption-at-rest'],
  ),
  mcq(
    'cozy.q.dec-luks-cost',
    bi(
      'Для томов с картами пациентов администратор создал класс хранения со слоем шифрования LUKS. Что команде нужно учесть по документации Cozystack?',
      'For the volumes with patients’ records the administrator created a storage class with a LUKS encryption layer. What does the team have to plan for, according to the Cozystack documentation?',
    ),
    options(
      [bi('Парольную фразу вводят после каждого перезапуска контроллера LINSTOR, и её нельзя потерять', 'The passphrase is entered after every LINSTOR controller restart and must never be lost'), bi('Фраза открывает ключи томов: без неё новые тома не создаются, а с её потерей теряются все зашифрованные данные.', 'The passphrase unlocks the volume keys: without it new volumes are not created, and losing it means losing all the encrypted data.')],
      [bi('Ничего: такой класс работает так же, как `replicated`, без лишних шагов', 'Nothing: such a class works like `replicated`, with no extra steps'), bi('Ключи томов открываются парольной фразой, и её вводят после каждого перезапуска контроллера LINSTOR.', 'The volume keys are unlocked with a passphrase, which is entered after every restart of the LINSTOR controller.')],
      [bi('Секреты Kubernetes в etcd после этого перестанут шифроваться', 'Kubernetes Secrets in etcd will no longer be encrypted after this'), bi('Шифрование секретов в etcd задаёт API-сервер, и класс хранения его не касается.', 'Encryption of Secrets in etcd is set by the API server, and a storage class does not affect it.')],
      [bi('Ключи шифрования томов будут лежать в бакете корневого тенанта', 'The volume encryption keys will be kept in the root tenant’s bucket'), bi('В бакете корневого тенанта лежат резервные копии, а ключи томов LINSTOR открывает парольной фразой администратора.', 'The root tenant’s bucket holds backups, while LINSTOR unlocks the volume keys with the administrator’s passphrase.')],
    ),
    ['cozy.encryption-at-rest'],
  ),
];

export const choosingPlatform: Lesson = {
  id: ID,
  block: BLOCK,
  title: bi('Что руководителю нужно знать о данных, безопасности и цене', 'What a decision-maker needs to know about data, security and cost'),
  summary: bi(
    'Урок для того, кто выбирает платформу: что даёт Cozystack и чего он стоит, где лежат данные и что уходит наружу, как разделены команды, что шифруется, как устроены резервные копии, журнал аудита, вход сотрудников, обновления и поддержка, и какие вопросы задать своей команде.',
    'A lesson for whoever chooses the platform: what Cozystack gives and what it costs, where the data lives and what leaves the servers, how teams are separated, what is encrypted, how backups, the audit log, employee sign-in, upgrades and support work, and which questions to ask your team.',
  ),
  introduces: ['cozy.telemetry', 'cozy.encryption-at-rest', 'cozy.audit-log'],
  uses: ['cozy.cloud-platform', 'cozy.tenant', 'cozy.access-level', 'cozy.tenant-isolation', 'cozy.linstor', 'cozy.drbd', 'cozy.talos', 'cozy.seaweedfs'],
  tier: 'core',
  // About 14 000 characters of prose and six questions: 25 minutes at the pace of the other lessons of
  // the course (re-check 24.12.2026, methodist Н-4); lesson 1 and the course page count the manager route with it.
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([
    S.guides,
    S.concepts,
    SRC.telemetry,
    SRC.telemetryCode,
    SRC.encryption,
    SRC.diskEncryption,
    SRC.platformValues,
    SRC.tenantValues,
    SRC.postgresTls,
    SRC.tenantPolicies,
    SRC.auditAgents,
    SRC.oidc,
    SRC.oidcUsers,
    SRC.backups,
    SRC.upgrade,
    SRC.support,
    SRC.community,
    SRC.compliance,
    SRC.k8sAudit,
  ]),
  sections: [
    text(
      'situation',
      'Этот урок написан для того, кто выбирает платформу и отвечает за выбор перед руководством и службой безопасности, то есть для технического директора или руководителя инфраструктуры. Представьте сеть клиник, которая переносит свою медицинскую систему из публичного облака на собственные серверы. Инженеры предлагают построить внутреннее облако на Cozystack, финансовый директор спрашивает, во что это обойдётся, а служба безопасности приносит список вопросов: где будут лежать карты пациентов, кто сможет их увидеть, что шифруется, как вернуть данные после сбоя, кто и когда что изменил и кто поможет, если платформа откажет.\n\nДля ответов на эти вопросы не нужны ни лабораторные, ни команды, поэтому урок разбирает их по порядку обычным текстом, а в конце даёт список вопросов, которые стоит задать своей команде до решения. Технические термины урок объясняет там, где они встречаются впервые. Всё, что урок говорит о поведении платформы, сверено с кодом Cozystack 1.8.0 и проверено на работающей установке этой версии.',
      'This lesson is written for whoever chooses the platform and answers for the choice to management and the security team, that is, for a CTO or a head of infrastructure. Imagine a network of clinics that is moving its medical system from a public cloud to its own servers. The engineers suggest building an internal cloud on Cozystack, the finance director asks what it will cost, and the security team brings a list of questions: where the patients’ records will live, who will be able to see them, what is encrypted, how to get data back after a failure, who changed what and when, and who will help if the platform fails.\n\nAnswering these questions takes no labs and no commands, so the lesson goes through them in order in plain prose and ends with a list of questions worth asking your team before you decide. The lesson explains each technical term where it first appears. Everything the lesson says about how the platform behaves has been checked against the Cozystack 1.8.0 code and tried on a running installation of that version.',
      'hook',
    ),
    text(
      'cost',
      'Cozystack превращает собственные серверы компании в облако с самообслуживанием. Команды сами заказывают базы данных, очереди сообщений, виртуальные машины и кластеры Kubernetes, платформа следит, чтобы заказанное работало, а квоты не дают одной команде занять ресурсы, на которые рассчитывают остальные. Чем такой путь отличается от OpenStack, Proxmox, VMware и публичного облака, разобрано в уроке [«Почему облако строят на Kubernetes»](/ru/lesson/cozystack-fundamentals.why-kubernetes).\n\nЦена этого выбора складывается из серверов и людей. Серверов нужно не меньше трёх, и для небольшой рабочей установки документация советует для каждого от 16 до 32 ядер и 64 ГиБ памяти. Платформенной команде придётся знать Kubernetes и обслуживать всё, что лежит под платформой: узлы с Talos Linux, операционной системой, собранной только для узлов Kubernetes, хранилище, сеть, их обновления и отказы. Лицензионных платежей нет: код Cozystack открыт по лицензии Apache 2.0, и ставить платформу можно без договора с какой-либо компанией.',
      'Cozystack turns a company’s own servers into a self-service cloud. Teams order databases, message queues, virtual machines and Kubernetes clusters themselves, the platform makes sure what they ordered keeps working, and quotas stop one team from taking the resources the others count on. How this path differs from OpenStack, Proxmox, VMware and a public cloud is covered in the lesson [“Why clouds are built on Kubernetes”](/en/lesson/cozystack-fundamentals.why-kubernetes).\n\nThe cost of this choice comes down to servers and people. You need at least three servers, and for a small production installation the documentation recommends 16 to 32 cores and 64 GiB of memory for each. The platform team has to know Kubernetes and look after everything under the platform: the nodes with Talos Linux, an operating system built only for Kubernetes nodes, storage, networking, their upgrades and failures. There are no license fees: the Cozystack code is open under the Apache 2.0 license, and you can install the platform without a contract with any company.',
      'explain',
      ['Что даёт платформа и чего она стоит', 'What the platform gives and what it costs'],
    ),
    text(
      'data',
      'Cozystack ставят на собственные серверы, и всё, что хранят команды, остаётся на них. Тома баз данных и дисков машин лежат на дисках узлов, файлы бакетов — в объектном хранилище SeaweedFS на тех же узлах, а резервные копии — в бакете корневого тенанта. Корневой тенант — это верхнее пространство платформы, которым распоряжается платформенная команда; что такое тенант, урок разбирает ниже. Журналы и метрики собирает система мониторинга самой платформы, которая работает в том же корневом тенанте. Данных приложений платформа авторам Cozystack не передаёт, и учётная запись у них для работы с платформой не нужна. Наружу платформа обращается, чтобы скачать образы своих программ из внешних реестров и запросить сертификаты у Let’s Encrypt, но данных приложений при этом не отправляет.\n\nИз сведений о самой установке наружу по умолчанию уходит только [[cozy.telemetry|телеметрия платформы]]. Раз в 15 минут оператор платформы отправляет на адрес telemetry.cozystack.io сведения об установке: версии Cozystack и Kubernetes, число узлов с их операционной системой и ядром, ёмкость кластера, список установленных пакетов, число балансировщиков нагрузки и число томов по размерам и драйверам хранилища. Контроллер платформы добавляет к ним, сколько приложений каждого вида заказано. Установку в этих сведениях обозначает идентификатор служебного пространства имён `kube-system`, а имён тенантов, приложений и пользователей в них нет. Телеметрию отправляют два компонента, поэтому и отключают её двумя настройками: одна, `cozystackOperator.disableTelemetry`, задаётся в пакете установки платформы, другая, `telemetry.disabled`, — в настройках самой платформы. Если включить только одну из них, второй компонент продолжит отправку.',
      'Cozystack is installed on your own servers, and everything the teams store stays on them. Database volumes and machine disks live on the nodes’ disks, bucket files in the SeaweedFS object storage on the same nodes, and backups in a bucket of the root tenant. The root tenant is the top-level space of the platform, which the platform team manages; the lesson explains below what a tenant is. Logs and metrics are collected by the platform’s own monitoring, which runs in the same root tenant. The platform passes no application data to the Cozystack developers, and you need no account with them to use it. The platform does reach outside to download the images of its programs from external registries and to request certificates from Let’s Encrypt, but it sends no application data while doing so.\n\nOf the information about the installation itself, the only thing that leaves by default is [[cozy.telemetry|platform telemetry]]. Every 15 minutes the platform operator sends information about the installation to telemetry.cozystack.io: the Cozystack and Kubernetes versions, the number of nodes with their operating system and kernel, the cluster capacity, the list of installed packages, the number of load balancers and the number of volumes by size and storage driver. The platform controller adds how many applications of each kind have been ordered. The data identifies the installation by the ID of the cluster’s system namespace `kube-system`, and it contains no tenant, application or user names. Two components send telemetry, so two settings turn it off: one, `cozystackOperator.disableTelemetry`, is set in the platform’s installation package, the other, `telemetry.disabled`, in the settings of the platform itself. If you set only one of them, the other component keeps sending.',
      'explain',
      ['Где лежат данные и что уходит наружу', 'Where the data lives and what leaves the servers'],
    ),
    {
      id: 'q-data',
      kind: 'quiz',
      step: 'exit',
      items: ['cozy.q.dec-telemetry-what', 'cozy.q.dec-telemetry-off'],
    },
    text(
      'isolation',
      'Каждая команда или каждый клиент облака получает [[cozy.tenant|тенант]], своё пространство в платформе с квотой процессоров, памяти и дисков. Права в тенанте выдают четырьмя [[cozy.access-level|уровнями доступа]], от наблюдателя до суперадминистратора. Ни один из этих уровней не позволяет пользователю тенанта читать секреты Kubernetes, то есть объекты, в которых платформа хранит ключи, пароли и сертификаты: пароли к базам своего тенанта он получает через отдельный API платформы.\n\nСеть тенантов разделяют сетевые политики, то есть правила о том, кто к кому может обращаться; их исполняет сетевой компонент Cilium, а создаёт платформа вместе с тенантом. На установке Cozystack 1.8.0 у нового тенанта сразу появилось двенадцать таких правил. Они разрешают программам тенанта обращаться друг к другу, к службе имён, к API платформы и к её общим службам, а соединение из соседнего тенанта не устанавливается: проверочная программа в соседнем тенанте не дождалась ответа от программы, которая внутри своего тенанта отвечала сразу. Подробнее об этом рассказывают уроки [«Тенант как единица изоляции»](/ru/lesson/cozystack-fundamentals.tenants) и [«Сеть и наблюдение»](/ru/lesson/cozystack-fundamentals.network-observability), а о том, в скольких копиях и на каких узлах лежат данные, — урок [«Как платформа хранит тома и файлы»](/ru/lesson/cozystack-fundamentals.storage).',
      'Each team or each client of the cloud gets a [[cozy.tenant|tenant]], its own space in the platform with a quota of CPU, memory and disk. Permissions in a tenant are given with four [[cozy.access-level|access levels]], from viewer to super-admin. None of these levels lets a tenant user read Kubernetes Secrets, the objects in which the platform keeps keys, passwords and certificates: the user gets the tenant’s database passwords through a separate platform API.\n\nTenant networks are separated by network policies, rules about who may connect to whom; the Cilium networking component enforces them, and the platform creates them together with the tenant. On a Cozystack 1.8.0 installation, twelve such rules appeared for a new tenant right away. They let the tenant’s programs talk to each other, to the name service, to the platform API and to its shared services, but a connection from a neighboring tenant does not get through: a test program in the neighboring tenant got no response from a program that responded at once inside its own tenant. The lessons [“The tenant, the unit of isolation”](/en/lesson/cozystack-fundamentals.tenants) and [“Networking and observability”](/en/lesson/cozystack-fundamentals.network-observability) say more about this, and the lesson [“How the platform stores volumes and files”](/en/lesson/cozystack-fundamentals.storage) explains in how many copies and on which nodes the data lives.',
      'explain',
      ['Как разделены команды', 'How teams are kept apart'],
    ),
    text(
      'encryption',
      'О шифровании служба безопасности обычно задаёт два вопроса: шифруются ли данные на дисках и шифруются ли они при передаче по сети.\n\n[[cozy.encryption-at-rest|Шифрование на дисках]] Cozystack 1.8 по умолчанию включает для секретов Kubernetes. Их хранит etcd, база данных со всеми объектами кластера платформы, и на узлах с Talos Linux API-сервер записывает секреты в etcd зашифрованными, а остальные объекты, например описания настроек приложений, записывает открытым текстом. Ключ шифрования лежит в конфигурации Talos на узлах control plane, то есть на серверах, где работают API-сервер и etcd, и документация Cozystack описывает, как вынести его во внешнюю систему управления ключами, например в HashiCorp Vault. Значения заказов приложений, в которых тоже бывают пароли, хранятся в объектах HelmRelease, которыми платформа описывает установку каждого приложения, в том же etcd и не шифруются. На установке 1.8.0 пароль пользователя RabbitMQ, заданный в заказе, читался прямо из etcd, хотя секрет, который платформа создала по этому заказу, был зашифрован. Та же документация описывает, как добавить объекты HelmRelease к шифруемым.\n\nТома баз данных и диски машин в стандартных классах хранения `local` и `replicated` записываются без шифрования. [[cozy.linstor|LINSTOR]] шифрует тома средствами LUKS, стандартного шифрования дисков в Linux, если администратор создаст для этого отдельный класс хранения со слоем шифрования. Такой класс требует дополнительной работы: по документации Cozystack парольную фразу, которой открываются ключи томов, нужно вводить заново после каждого перезапуска контроллера LINSTOR. На установке 1.8.0, пока фразу после перезапуска не ввели, новый том в зашифрованном классе не создавался, а уже подключённый том продолжал работать на своём узле, но на другой узел не переезжал. Документация предупреждает, что с потерей этой фразы теряются все зашифрованные данные.\n\nВ сети шифрование зависит от того, о каком соединении речь. Адреса приложений, опубликованные наружу, получают сертификаты Let’s Encrypt, которые платформа запрашивает и продлевает сама, поэтому браузеры и программы клиентов соединяются с ними по TLS, то есть по зашифрованному каналу. PostgreSQL по умолчанию принимает соединения по TLS, и сертификат каждой базы подписывает её собственный удостоверяющий центр. Если база открыта наружу, она отклоняет нешифрованные соединения от всех клиентов, в том числе изнутри кластера, а база, доступная только внутри кластера, по умолчанию принимает и нешифрованные соединения, пока в её заказе не включено требование TLS. В стандартном варианте установки, на серверах с Talos, трафик программ между узлами можно зашифровать протоколом IPsec настройкой платформы `networking.encryption.enabled`, а по умолчанию она выключена. Копирование томов между узлами, которое делает DRBD, идёт напрямую между адресами узлов, и эта настройка его не шифрует: на установке 1.8.0 с включённым IPsec туннель с трафиком программ шёл зашифрованным, а данные тома передавались между узлами обычным TCP.',
      'The security team usually asks two questions about encryption: is the data encrypted on disk, and is it encrypted on the network?\n\nCozystack 1.8 turns on [[cozy.encryption-at-rest|encryption at rest]] by default for Kubernetes Secrets. They are stored in etcd, the database in which the platform cluster keeps all its objects, and on Talos Linux nodes the API server writes Secrets to etcd encrypted, while other objects, such as descriptions of application settings, are written in plain text. The encryption key lives in the Talos configuration of the control plane nodes, the servers that run the API server and etcd, and the Cozystack documentation describes how to move it to an external key management system such as HashiCorp Vault. Application order values, which can also contain passwords, are kept in HelmRelease objects, with which the platform describes the installation of each application, in the same etcd, and they are not encrypted. On a 1.8.0 installation, the password of a RabbitMQ user set in the order could be read straight from etcd, although the Secret that the platform created from that order was encrypted. The same documentation describes how to add HelmRelease objects to the encrypted data.\n\nDatabase volumes and machine disks in the standard `local` and `replicated` storage classes are written unencrypted. [[cozy.linstor|LINSTOR]] encrypts volumes with LUKS, the standard Linux disk encryption, if the administrator creates a separate storage class with an encryption layer for it. Such a class comes at a cost: according to the Cozystack documentation, the passphrase that unlocks the volume keys has to be entered again after every restart of the LINSTOR controller. On a 1.8.0 installation, until the passphrase was entered after a restart, a new volume in the encrypted class was not created, and a volume already in use kept working on its node but did not move to another node. The documentation warns that losing this passphrase means losing all the encrypted data.\n\nOn the network, encryption depends on which connection you mean. Application addresses published outside get Let’s Encrypt certificates that the platform requests and renews itself, so clients’ browsers and programs connect to them over TLS, an encrypted channel. PostgreSQL accepts TLS connections by default, and each database’s certificate is signed by the database’s own certificate authority. A database exposed outside rejects unencrypted connections from every client, including those inside the cluster, while a database reachable only inside the cluster accepts unencrypted connections by default until TLS is required in its order. In the standard installation variant, on servers with Talos, traffic between programs on different nodes can be encrypted with IPsec with the platform’s `networking.encryption.enabled` setting, which is off by default. Volume replication between nodes, which DRBD does, runs directly between the node addresses, and this setting does not encrypt it: on a 1.8.0 installation with IPsec turned on, the tunnel carrying program traffic was encrypted, while volume data traveled between the nodes over plain TCP.',
      'explain',
      ['Что шифруется', 'What is encrypted'],
    ),
    {
      id: 'q-encryption',
      kind: 'quiz',
      step: 'exit',
      items: ['cozy.q.dec-at-rest', 'cozy.q.dec-luks-cost'],
    },
    text(
      'backups',
      'Резервное копирование в Cozystack 1.8 — услуга платформы, а не самодельные скрипты каждой команды. Администратор платформы описывает в классе резервного копирования, чем копировать каждый вид приложения: PostgreSQL — средствами CloudNativePG, программы, которая обслуживает базы PostgreSQL; виртуальные машины и их диски — средствами Velero, программы резервного копирования для Kubernetes. Для MariaDB, ClickHouse, MongoDB и Redis в стандартном классе `cozy-default` указаны свои способы, а у Kafka этот класс сохраняет только описания топиков с их настройками, у RabbitMQ — описания виртуальных хостов, пользователей, прав и очередей. Самих сообщений он не сохраняет ни у Kafka, ни у RabbitMQ: на установке 1.8.0 в резервные копии не попало ни одно записанное сообщение. Команда сама заказывает разовую копию объектом `BackupJob` или копии по расписанию объектом `Plan`, а восстанавливает данные объектом `RestoreJob` в ту же базу или в новую. На установке 1.8.0 копия базы PostgreSQL была готова за одну-две минуты; первая копия подключила к базе плагин резервного копирования, и экземпляры базы при этом перезапускались. Восстановление в новую базу на заданный момент времени вернуло и строки, удалённые после копии, и строку, добавленную после неё.\n\nКопии хранятся в бакете корневого тенанта, то есть в объектном хранилище SeaweedFS на тех же серверах. Поэтому для резервного копирования в корневом тенанте должно быть включено объектное хранилище: без него заказанная копия не создаётся, а в её состоянии платформа пишет, что не нашла учётные данные бакета. Копия на тех же серверах спасает от ошибки человека и от отказа отдельного узла, но не от потери всего центра обработки данных, поэтому план на случай аварии должен говорить, куда копии уходят за пределы площадки.',
      'Backup in Cozystack 1.8 is a platform service, not home-made scripts in every team. The platform administrator describes in a backup class how each kind of application is copied: PostgreSQL with CloudNativePG, the program that looks after PostgreSQL databases; virtual machines and their disks with Velero, a backup program for Kubernetes. The standard `cozy-default` class has its own method for MariaDB, ClickHouse, MongoDB and Redis, while for Kafka it saves only the topic definitions with their settings, and for RabbitMQ the definitions of virtual hosts, users, permissions and queues. It saves the messages of neither Kafka nor RabbitMQ: on a 1.8.0 installation, not one of the written messages ended up in the backups. A team orders a one-off backup itself with a `BackupJob` object or scheduled backups with a `Plan` object, and restores data with a `RestoreJob` object into the same database or a new one. On a 1.8.0 installation a PostgreSQL backup was ready within one to two minutes; the first backup attached a backup plugin to the database, and the database instances restarted while it did. A restore into a new database to a chosen moment brought back both the rows deleted after the backup and the row added after it.\n\nBackups are kept in a bucket of the root tenant, that is, in the SeaweedFS object storage on the same servers. So for backups to work, object storage has to be enabled in the root tenant: without it an ordered backup is not created, and its status says that the platform could not find the bucket’s credentials. A copy on the same servers protects against human error and against the failure of one node, but not against losing the whole data center, so the disaster recovery plan has to say where backups go outside the site.',
      'explain',
      ['Резервные копии', 'Backups'],
    ),
    text(
      'audit',
      'На вопрос «кто и когда это изменил» отвечает [[cozy.audit-log|журнал аудита]]. Его ведёт API-сервер кластера платформы, через который проходят все обращения к платформе. В Cozystack 1.8 на узлах с Talos журнал включает Talos, и API-сервер хранит его файлы на узлах control plane 30 дней; на вариантах платформы, которые ставят на готовый кластер Kubernetes без Talos, журнал аудита настраивают средствами этого кластера. Сборщик журналов платформы отправляет записи в систему журналов корневого тенанта, но только когда у корневого тенанта включён мониторинг (поле `monitoring: true` его объекта Tenant). Без мониторинга записи остаются только в файлах на узлах control plane, поэтому стоит проверить, что он включён. Через API проходит всё, что пользователи делают с платформой, будь то заказ базы в консоли, команда в командной строке или изменение, которое платформа применяет из репозитория Git, поэтому журнал записывает каждое такое действие. На установке 1.8.0 заказ базы от имени пользователя тенанта оставил в системе журналов корневого тенанта запись, в которой названы пользователь и его группа, действие, вид объекта и тенант, время и ответ API-сервера о том, что объект создан. Действий внутри баз данных и машин, например SQL-запросов к картам пациентов, в журнале нет: их записывают средства самой базы или гостевой системы.',
      'The [[cozy.audit-log|audit log]] answers the question “who changed this and when”. The platform cluster’s API server, through which every request to the platform passes, keeps it. In Cozystack 1.8 on Talos nodes, Talos turns the log on, and the API server keeps its files on the control plane nodes for 30 days; on the platform variants installed on an existing Kubernetes cluster without Talos, the audit log is set up with that cluster’s own tools. The platform’s log collector sends the entries to the root tenant’s log storage, but only when monitoring is on in the root tenant (the `monitoring: true` field of its Tenant object). Without monitoring the entries stay only in the files on the control plane nodes, so it is worth checking that it is on. Everything users do with the platform goes through the API, whether it is ordering a database in the console, a command on the command line or a change the platform applies from a Git repository, so the log records every such action. On a 1.8.0 installation, a database order made on behalf of a tenant user left an entry in the root tenant’s log storage that names the user and their group, the action, the kind of object and the tenant, the time, and the API server’s response that the object was created. The log does not contain actions inside databases and machines, such as SQL queries to the patients’ records: the database or the guest system records those with its own tools.',
      'explain',
      ['Кто и когда что изменил', 'Who changed what, and when'],
    ),
    {
      id: 'q-audit',
      kind: 'quiz',
      step: 'exit',
      items: ['cozy.q.dec-audit-who', 'cozy.q.dec-audit-scope'],
    },
    text(
      'access',
      'Сотрудники могут входить в консоль и в командную строку kubectl через единый вход компании. По умолчанию он выключен, а включает его настройка `authentication.oidc.enabled` пакета платформы. Тогда платформа ставит Keycloak, сервер единого входа с открытым кодом, администратор указывает его в настройках Talos как источник токенов для API-сервера кластера платформы, и для каждого тенанта в Keycloak автоматически появляются четыре группы по уровням доступа: чтобы дать сотруднику права в тенанте, его добавляют в нужную группу. К Keycloak можно подключить внешний источник учётных записей, и документация Cozystack описывает подключение GitLab и Google.\n\nОбновление платформы состоит из двух независимых частей. Компоненты самой платформы обновляют, ставя новую версию пакета установки `cozy-installer`: перед этим администратор читает заметки к каждой промежуточной версии и проверяет состояние платформы, а дальше платформа обновляет свои пакеты сама в порядке зависимостей (это разбирает урок [«Пакеты и Flux»](/ru/lesson/cozystack-fundamentals.packages)). Операционную систему Talos Linux на серверах и версию Kubernetes кластера платформы обновляют отдельно, по одному узлу за раз, поэтому на время обновления узла его нагрузка должна помещаться на остальных.\n\nПоддержку можно получить двумя путями: во-первых, сообщество отвечает на вопросы в Telegram, в каналах #cozystack в Slack сообществ Kubernetes и CNCF и в GitHub Discussions, а раз в две недели проводит открытую встречу; ответ там никто не гарантирует. Во-вторых, коммерческую поддержку оказывают компании, перечисленные на странице Support сайта проекта, и сроки ответа определяет договор с ними. На том же сайте есть раздел Compliance, где для GDPR, PCI DSS и DORA разобрано, что платформа обеспечивает сама, что включается настройкой и что остаётся за компанией.',
      'Employees can sign in to the console and to the kubectl command line through the company’s single sign-on. It is off by default, and the platform Package setting `authentication.oidc.enabled` turns it on. The platform then installs Keycloak, an open-source single sign-on server, the administrator names it in the Talos configuration as the token issuer for the platform cluster’s API server, and for every tenant four groups appear in Keycloak automatically, one per access level: to give an employee permissions in a tenant, you add them to the right group. An external source of accounts can be connected to Keycloak, and the Cozystack documentation describes connecting GitLab and Google.\n\nUpgrading the platform has two independent parts. The platform’s own components are upgraded by installing a new version of the `cozy-installer` installation package: before that the administrator reads the notes for every version in between and checks the platform’s state, and then the platform upgrades its packages itself in dependency order (the lesson [“Packages and Flux”](/en/lesson/cozystack-fundamentals.packages) covers this). The Talos Linux operating system on the servers and the Kubernetes version of the platform cluster are upgraded separately, one node at a time, so while a node is being upgraded its load has to fit on the others.\n\nSupport comes in two ways: first, the community answers questions in Telegram, in the #cozystack channels of the Kubernetes and CNCF Slack workspaces and in GitHub Discussions, and holds an open meeting every two weeks; nobody guarantees an answer there. Second, commercial support is provided by the companies listed on the Support page of the project site, and the contract with them sets the response times. The same site has a Compliance section that goes through GDPR, PCI DSS and DORA and says what the platform provides by itself, what is turned on by a setting and what stays with the company.',
      'explain',
      ['Вход сотрудников, обновления и поддержка', 'Employee sign-in, upgrades and support'],
    ),
    text(
      'checklist',
      'Прежде чем принять решение, задайте своей команде эти вопросы и попросите ответы письменно:\n\n1. На каких серверах встанет платформа, сколько их и какой запас останется, когда один сервер выведен на обновление или отказал?\n2. Кто в команде будет обслуживать Kubernetes, Talos, хранилище и сеть, и кто подменяет этого человека в отпуске?\n3. Отключаем ли мы телеметрию, и кто проверит, что выключены обе настройки?\n4. Какие данные требуют шифрования на дисках, создаём ли мы для них класс хранения с LUKS и где хранится его парольная фраза?\n5. Требуем ли мы TLS для баз данных внутри кластера и включаем ли шифрование трафика между узлами?\n6. Как часто делаются резервные копии каждой базы, куда они уходят за пределы площадки, когда мы последний раз восстанавливали из них данные и сколько это заняло?\n7. Включён ли мониторинг корневого тенанта, сколько хранится журнал аудита, кто его читает и куда он копируется за пределы кластера?\n8. Подключён ли вход через Keycloak к каталогу сотрудников, и как уволенный сотрудник теряет доступ?\n9. Кто и в каком порядке обновляет платформу, Talos и Kubernetes, и как мы проверяем обновление до рабочей установки?\n10. Нужна ли нам коммерческая поддержка, и с какими сроками ответа?',
      'Before you decide, ask your team these questions and ask for written answers:\n\n1. Which servers will the platform run on, how many, and how much spare capacity is left when one server is taken out for an upgrade or fails?\n2. Who on the team will look after Kubernetes, Talos, storage and networking, and who covers for that person on vacation?\n3. Do we turn telemetry off, and who checks that both settings are off?\n4. Which data needs encryption on disk, do we create a storage class with LUKS for it, and where is its passphrase kept?\n5. Do we require TLS for databases inside the cluster, and do we turn on encryption of traffic between nodes?\n6. How often is each database backed up, where do the backups go outside the site, when did we last restore data from them and how long did it take?\n7. Is monitoring on in the root tenant, how long is the audit log kept, who reads it, and where is it copied outside the cluster?\n8. Is sign-in through Keycloak connected to the employee directory, and how does a departing employee lose access?\n9. Who upgrades the platform, Talos and Kubernetes, in which order, and how do we check an upgrade before the production installation?\n10. Do we need commercial support, and with which response times?',
      'review',
      ['Вопросы для команды', 'Questions for your team'],
    ),
    summary(
      'Cozystack оставляет данные на ваших серверах и по умолчанию отправляет наружу только телеметрию, которую отключают двумя настройками. Тенанты разделяют команды правами и сетевыми политиками, секреты в etcd зашифрованы, а шифрование томов, TLS внутри кластера и шифрование трафика между узлами включаются отдельно. Резервные копии заказываются как услуга и лежат в объектном хранилище тех же серверов, журнал аудита записывает каждый запрос к API платформы и попадает в систему журналов корневого тенанта, когда у него включён мониторинг, единый вход работает через Keycloak, а платформу и Talos обновляют по отдельности. Ценой остаются не меньше трёх серверов и команда, которая знает Kubernetes.',
      'Cozystack keeps the data on your servers and by default sends out only telemetry, which two settings turn off. Tenants keep teams apart with permissions and network policies, Secrets in etcd are encrypted, while volume encryption, TLS inside the cluster and encryption of traffic between nodes are turned on separately. Backups are ordered as a service and kept in object storage on the same servers, the audit log records every request to the platform API and reaches the root tenant’s log storage when monitoring is on there, single sign-on works through Keycloak, and the platform and Talos are upgraded separately. The price is at least three servers and a team that knows Kubernetes.',
    ),
  ],
};
