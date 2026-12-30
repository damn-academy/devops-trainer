// Module 2, lesson 1 «Дерево для компании и дерево для провайдера». A tenant
// is created as an application in its parent's namespace, so the parent is
// the namespace of the order; its namespace is tenant-<parent>-<name> and its
// host <name>.<parent host> unless spec.host is set
// (packages/apps/tenant/templates/namespace.yaml:20–27). The customer's
// super-admin builds its own subtree but cannot read or change its own Tenant
// object in the parent namespace. Everything is stand-c2-2026-12-24/01: the
// company root c2rec (vellum in the course and in the outputs) with the teams
// orders and analytics and the external customer acme (nordline) with dev.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c0Link, figure, mcq, options, quiz, S, src, summary, text } from '../shared';

export const TREES_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-tree-ns',
    bi('Суперадминистратор `vellum` хочет создать для Nordline дочерний тенант `dev` и отправляет объект Tenant `dev` в пространство имён `tenant-vellum`. Что получится?', 'The `vellum` super-admin wants to create a child tenant `dev` for Nordline and sends the Tenant object `dev` to the namespace `tenant-vellum`. What happens?'),
    options(
      [bi('Тенант `dev` станет дочерним для `vellum` с пространством имён `tenant-vellum-dev`, а не для Nordline', 'The `dev` tenant becomes a child tenant of `vellum`, with the namespace `tenant-vellum-dev`, not a child tenant of Nordline'), bi('Родителя тенанта задаёт пространство имён, в которое отправлен заказ. Для Nordline объект нужно отправить в `tenant-vellum-nordline`, и тогда пространство имён будет `tenant-vellum-nordline-dev`.', 'A tenant’s parent is set by the namespace the order is sent to. For Nordline the object has to go to `tenant-vellum-nordline`, and then the namespace is `tenant-vellum-nordline-dev`.')],
      [bi('Платформа сама найдёт Nordline по имени и создаст `tenant-vellum-nordline-dev`', 'The platform finds Nordline by name by itself and creates `tenant-vellum-nordline-dev`'), bi('Платформа не угадывает родителя. Им всегда становится тенант пространства имён заказа.', 'The platform does not guess the parent: it is always the tenant of the order’s namespace.')],
      [bi('Заказ будет отклонён, потому что объект `dev` должен лежать в пространстве имён `tenant-vellum-nordline`', 'The order is refused, because the `dev` object has to be in Nordline’s namespace `tenant-vellum-nordline`'), bi('Создавать дочерние тенанты в своём пространстве имён суперадминистратор `vellum` вправе, поэтому заказ пройдёт, но тенант окажется не у того родителя.', 'The `vellum` super-admin may create child tenants in the `vellum` namespace, so the order goes through, but the tenant ends up under the wrong parent.')],
    ),
    ['cozy.tenant', 'cozy.tenant-namespace'],
  ),
  mcq(
    'cozy.q.c2-tree-host',
    bi('У тенанта `vellum` хост `vellum.cloud.example.org`. Какой хост получат дочерний тенант `orders` без поля `host` и тенант `nordline` с `host: nordline.example.net`?', 'The `vellum` tenant has the host `vellum.cloud.example.org`. Which hosts do the child tenant `orders` without a `host` field and the tenant `nordline` with `host: nordline.example.net` get?'),
    options(
      [bi('`orders.vellum.cloud.example.org` и `nordline.example.net`', '`orders.vellum.cloud.example.org` and `nordline.example.net`'), bi('Без поля `host` тенант получает своё имя перед хостом родителя, а заданный хост берётся как есть, и с него начинаются хосты дочерних тенантов Nordline.', 'Without a `host` field a tenant gets its name in front of the parent’s host, while a set host is taken as is, and the hosts of Nordline’s child tenants start from it.')],
      [bi('`vellum.cloud.example.org` у обоих', '`vellum.cloud.example.org` for both'), bi('Хост родителя дочерний тенант не делит, а продолжает, добавляя к нему своё имя.', 'A child tenant does not share the parent’s host but extends it: the tenant’s name is added to it.')],
      [bi('`orders.vellum.cloud.example.org` и `nordline.vellum.cloud.example.org`', '`orders.vellum.cloud.example.org` and `nordline.vellum.cloud.example.org`'), bi('Поле `host` заменяет вычисленный хост целиком, поэтому у Nordline будет свой домен.', 'The `host` field replaces the computed host entirely, so Nordline has its own domain.')],
    ),
    ['cozy.tenant-host'],
  ),
  mcq(
    'cozy.q.c2-tree-self',
    bi('Суперадминистратор Nordline, у которого в своём тенанте уровень `super-admin`, хочет сам увеличить квоту `nordline` с 6 до 20 процессоров. Что ответит платформа?', 'Nordline’s super-admin, with the `super-admin` level in their tenant, wants to raise the quota of `nordline` from 6 to 20 CPUs themselves. What does the platform reply?'),
    options(
      [bi('Forbidden: объект Tenant `nordline` лежит в пространстве имён `tenant-vellum`, куда у суперадминистратора Nordline нет доступа', 'Forbidden: the Tenant object `nordline` is in the namespace `tenant-vellum`, where Nordline’s super-admin has no access'), bi('Права суперадминистратора действуют в своём тенанте и ниже. Собственный объект Tenant лежит у родителя, поэтому квоту клиента меняет только платформенная команда.', 'A super-admin’s permissions cover their own tenant and everything below it. Their own Tenant object lives at the parent, so only the platform team changes the customer’s quota.')],
      [bi('Квота увеличится, потому что у него высший уровень доступа в своём тенанте', 'The quota grows, because the administrator has the highest access level in the tenant'), bi('Высший уровень тенанта даёт права только внутри поддерева, а свой объект Tenant в него не входит.', 'A tenant’s highest level grants permissions only inside the subtree, and one’s own Tenant object is not part of it.')],
      [bi('Отказ по квоте, потому что у родителя `vellum` не осталось столько свободных процессоров', 'A quota refusal, because the parent `vellum` does not have that many free CPUs left'), bi('До проверки квоты запрос не доходит, потому что его останавливают права.', 'The request does not get as far as the quota check: the permissions stop it.')],
    ),
    ['cozy.access-level', 'cozy.tenant'],
  ),
  // A question between prose sections, so three of them do not run in a row (review round 29.12.2026, v02-06 МЕТ-6/1).
  mcq(
    'cozy.q.c2-tree-cut',
    bi('«Веллум» продаёт место на платформе клиенту Nordline, у которого есть разработка и тестирование. Как разложить Nordline в дереве?', 'Vellum sells space on its platform to the customer Nordline, which has development and testing. How is Nordline placed in the tree?'),
    options(
      [bi('Свой тенант Nordline под `vellum`, а разработку и тестирование клиент заводит в нём сам', 'A tenant of Nordline’s own under `vellum`, in which the customer creates development and testing itself'), bi('Граница доступа и денег клиента проходит по его тенанту, а внутри него администраторы Nordline делят квоту и доступ сами.', 'The boundary of the customer’s access and money runs along its tenant, and inside it Nordline’s administrators share out quota and access themselves.')],
      [bi('Отдельные тенанты разработки и тестирования Nordline прямо под `vellum`', 'Separate tenants for Nordline’s development and testing directly under `vellum`'), bi('Тогда у клиента нет общего тенанта, и делить квоту между своими окружениями ему пришлось бы через платформенную команду.', 'Then the customer has no tenant of its own above them, and it would have to share quota between its environments through the platform team.')],
      [bi('Один тенант с командами «Веллума», где Nordline получает свои пространства имён', 'One tenant with Vellum’s teams, in which Nordline gets namespaces of its own'), bi('Граница доступа и квоты проходит по тенанту, поэтому в общем тенанте клиент видел бы приложения «Веллума».', 'The boundary of access and quota runs along a tenant, so in a shared tenant the customer would see Vellum’s applications.')],
      [bi('Отдельный тенант на каждое приложение Nordline', 'A separate tenant for each application of Nordline'), bi('Тенант режут по границам доступа и денег, а не по приложениям, и такое дерево пришлось бы перерисовывать при каждом заказе.', 'A tenant is cut along the boundaries of access and money, not by application, and such a tree would have to be redrawn at every order.')],
    ),
    ['cozy.tenant'],
  ),
];

/** stand-c2-2026-12-24/01, the tree of c2rec; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const TREE = `$ kubectl get tenants -n tenant-vellum
NAME        READY   WORKLOADS   AGE   VERSION
analytics   True    <none>      40s   9aa47a033229
nordline    True    <none>      40s   9aa47a033229
orders      True    <none>      40s   9aa47a033229

$ kubectl get ns -l tenant.cozystack.io/tenant-vellum -L namespace.cozystack.io/host
NAME                      STATUS   AGE     HOST
tenant-vellum             Active   3m12s   vellum.cloud.example.org
tenant-vellum-analytics   Active   38s     analytics.vellum.cloud.example.org
tenant-vellum-nordline    Active   38s     nordline.example.net
tenant-vellum-orders      Active   38s     orders.vellum.cloud.example.org`;

/** stand-c2-2026-12-24/01, the customer's administrator; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const CUSTOMER = `$ kubectl --as=ops@nordline.example.net --as-group=tenant-vellum-nordline-super-admin --as-group=system:authenticated apply -f dev.yaml
tenant.apps.cozystack.io/dev created

$ kubectl --as=ops@nordline.example.net --as-group=tenant-vellum-nordline-super-admin --as-group=system:authenticated get tenants -n tenant-vellum
Error from server (Forbidden): tenants.apps.cozystack.io is forbidden: User "ops@nordline.example.net" cannot list resource "tenants" in API group "apps.cozystack.io" in the namespace "tenant-vellum"`;

export const trees: Lesson = {
  id: `${BLOCK}.trees`,
  block: BLOCK,
  title: bi('Дерево тенантов для компании и для провайдера', 'A tenant tree for a company and for a provider'),
  summary: bi(
    'Компания делит платформу на отделы и окружения, провайдер — на клиентов и их подразделения, и в обоих случаях граница доступа и квоты проходит по тенанту. Родителя задаёт пространство имён заказа, пространство имён тенанта называется `tenant-<родитель>-<имя>`, а хост — `<имя>.<хост родителя>`, если не задан свой. Клиент строит своё поддерево сам, но свой объект Tenant не видит.',
    'A company splits the platform into departments and environments, a provider into customers and their divisions, and in both cases the boundary of access and quota runs along a tenant. The parent is set by the order’s namespace, the tenant’s namespace is called `tenant-<parent>-<name>`, and its host is `<name>.<parent host>` unless one of its own is set. A customer builds its subtree itself but does not see its own Tenant object.',
  ),
  introduces: ['cozy.tenant-host'],
  uses: ['cozy.tenant', 'cozy.root-tenant', 'cozy.tenant-namespace', 'cozy.access-level', 'cozy.tenant-quota', 'k8s.namespace', 'k8s.label'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantValues, S.tenantNamespace, S.quotaCheck]),
  sections: [
    text(
      'hook',
      'Платформенная команда «Веллума» получила поддерево `vellum` с правами суперадминистратора и должна разложить в нём всех, кто будет заказывать приложения: команду «Заказы», команду «Аналитика» и внешнего клиента Nordline, которому «Веллум» продаёт место на своей платформе. От того, как нарисовано дерево, зависит, кто чьи приложения видит, кто кому может выдать квоту и что останется у клиента, если его отключить. Перерисовывать дерево потом дорого, потому что тенант нельзя перенести к другому родителю, поэтому его проектируют до первого заказа. К концу модуля вы будете строить дерево тенантов для компании и для провайдера и отключать клиента так, чтобы его копии сохранились; это проверят лабораторные и тест модуля.',
      'Vellum’s platform team got the subtree `vellum` with super-admin permissions and has to place in it everyone who will order applications: the Orders team, the Analytics team and the external customer Nordline, to whom Vellum sells space on its platform. The shape of the tree decides who sees whose applications, who can grant quota to whom and what the customer is left with when it is offboarded. Redrawing the tree later is expensive, because a tenant cannot be moved to another parent, so it is designed before the first order. By the end of the module you will build a tenant tree for a company and for a provider and offboard a customer so that its backups are kept; the labs and the module quiz check this.',
      'hook',
    ),
    text(
      'two-shapes',
      'В [уроке о тенантах](' + c0Link('tenants') + ') курса «Основы Cozystack» тенант был единицей изоляции: у него своё пространство имён, своя квота и свои группы доступа, а дочерний тенант получает часть квоты родителя. Компания обычно режет дерево по отделам, а внутри отдела — по окружениям: `orders` и под ним `dev` и `prod`. Провайдер режет его по клиентам, и каждый клиент получает свой тенант, внутри которого сам заводит подразделения и окружения. Граница проходит там, где должна проходить граница доступа и денег: всё, что внутри тенанта, его администраторы видят и делят сами, а за его пределы не выходят.',
      'In [the lesson on tenants](' + c0Link('tenants') + ') of the Cozystack Fundamentals course a tenant was the unit of isolation: it has its own namespace, its own quota and its own access groups, and a child tenant gets part of the parent’s quota. A company usually cuts the tree by departments and, inside a department, by environments: `orders` with `dev` and `prod` under it. A provider cuts it by customers, and each customer gets a tenant of its own in which it creates its divisions and environments itself. The boundary runs where the boundary of access and money has to run: everything inside a tenant its administrators see and share out themselves, and they do not reach beyond it.',
    ),
    quiz('check-cut', 'cozy.q.c2-tree-cut'),
    text(
      'names',
      'Тенант заказывают как приложение, в пространстве имён родителя, и родителем его делает это пространство имён. Пространство имён нового тенанта называется `tenant-<родитель>-<имя>`: тенант `dev` в пространстве имён `tenant-vellum-nordline` получает `tenant-vellum-nordline-dev`. [[cozy.tenant-host|Хост тенанта]] без поля `host` складывается из его имени и хоста родителя, а с полем `host` берётся как задан. Само поле только называет домен. Записи DNS, например `*.nordline.example.net`, заводит владелец домена и направляет их на адрес ingress или gateway, через который публикуется тенант. Адрес для этих записей платформенная команда сообщает владельцу домена; его показывает `kubectl get svc` для ingress или gateway ближайшего предка, у которого эти сервисы включены. Сертификат предка не покрывает собственный домен клиента, поэтому тенанту со своим `host`, которому нужен публичный адрес, включают `gateway: true`, и он получает свой адрес балансировщика и свой сертификат. Так выглядит дерево «Веллума», в котором у Nordline свой домен:',
      'A tenant is ordered as an application in the parent’s namespace, and it is that namespace that makes the parent. The new tenant’s namespace is called `tenant-<parent>-<name>`: the tenant `dev` in the namespace `tenant-vellum-nordline` gets `tenant-vellum-nordline-dev`. The [[cozy.tenant-host|tenant host]] without a `host` field is made of its name and the parent’s host, and with a `host` field it is taken as given. The field itself only names the domain. The DNS records, such as `*.nordline.example.net`, are created by the domain’s owner and pointed at the address of the ingress or gateway through which the tenant is published. The platform team gives that address to the domain’s owner: `kubectl get svc` shows it for the ingress or gateway of the nearest ancestor that has these services switched on. An ancestor’s certificate does not cover the customer’s own domain, so a tenant with its own `host` that needs a public address gets `gateway: true`, and with it an address of its own on a load balancer and a certificate of its own. This is Vellum’s tree, in which Nordline has a domain of its own:',
    ),
    figure('tree', TREE),
    quiz('check-names', 'cozy.q.c2-tree-ns', 'cozy.q.c2-tree-host'),
    text(
      'customer-admin',
      'Клиенту выдают уровень `super-admin` в его тенанте, и дальше он строит своё поддерево сам: создаёт дочерние тенанты, делит между ними свою квоту и выдаёт доступ своим людям. Свой объект Tenant он при этом не видит, потому что тот лежит в пространстве имён родителя. Поэтому квоту, хост и сервисы клиента меняет только платформенная команда, а клиент не может ни увеличить себе квоту, ни заглянуть к соседям:',
      'The customer gets the `super-admin` level in its tenant, and from there it builds its subtree itself: it creates child tenants, shares its quota out among them and grants access to its people. It does not see its own Tenant object, though, because that object lives in the parent’s namespace. So only the platform team changes the customer’s quota, host and services, and the customer can neither raise its own quota nor look into its neighbors’ tenants:',
    ),
    figure('customer', CUSTOMER),
    quiz('check-self', 'cozy.q.c2-tree-self'),
    summary(
      'Дерево режут по границам доступа и денег: компания — по отделам и окружениям, провайдер — по клиентам. Родителя тенанта задаёт пространство имён, в которое отправлен заказ, пространство имён тенанта называется `tenant-<родитель>-<имя>`, а хост складывается из имени и хоста родителя, если не задано поле `host`. Клиент с уровнем `super-admin` строит своё поддерево сам, но его собственный объект Tenant лежит у родителя, и квоту клиента меняет только платформенная команда.',
      'The tree is cut along the boundaries of access and money: a company by departments and environments, a provider by customers. A tenant’s parent is set by the namespace the order is sent to, the tenant’s namespace is called `tenant-<parent>-<name>`, and its host is made of its name and the parent’s host unless a `host` field is set. A customer with the `super-admin` level builds its subtree itself, but its own Tenant object lives at the parent, and only the platform team changes the customer’s quota.',
    ),
  ],
};
