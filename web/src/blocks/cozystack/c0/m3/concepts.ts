// Concepts of module 3 «Тенанты»: the tenant and its tree, the namespace and
// the inherited services, the quota and how it is shared down the tree, the
// four access levels. Every fact is checked on Cozystack 1.8.0
// (cozystack/goldens/1.8.0, transcripts 02, 08 and 09).

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms']): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-fundamentals.${introducedIn}`,
  scan: false,
  ...(forms ? { forms } : {}),
});

export const M3_CONCEPTS: Concept[] = [
  c('cozy.tenant', 'tenants', ['тенант', 'tenant'], [
    'Тенант — главная единица изоляции в Cozystack: отдельное пространство для клиента или команды со своими пользователями, квотой, доменом и приложениями. Его создают, как любое приложение каталога, объектом `Tenant` группы `apps.cozystack.io` в пространстве имён родительского тенанта; имя тенанта состоит только из строчных латинских букв и цифр, без дефисов.',
    'A tenant is the main unit of isolation in Cozystack: a separate space for a client or a team with its own users, quota, domain and applications. It is created like any catalog application, as a `Tenant` object of the `apps.cozystack.io` group in the namespace of its parent tenant; a tenant name consists only of lowercase letters and digits, with no dashes.',
  ], { ru: ['тенанта', 'тенанты', 'тенантов', 'тенанту', 'тенантом', 'тенанте', 'тенантам', 'тенантами', 'тенантах'], en: ['tenants'] }),
  c('cozy.root-tenant', 'tenants', ['корневой тенант', 'root tenant'], [
    'Корневой тенант `root` с пространством имён `tenant-root` создаётся при установке платформы, и от него растёт всё дерево тенантов. В нём обычно работают общие сервисы, которыми пользуются дочерние тенанты: ingress, мониторинг, etcd и хранилище SeaweedFS.',
    'The root tenant `root`, with the `tenant-root` namespace, is created when the platform is installed, and the whole tenant tree grows from it. It usually runs the shared services that child tenants use: ingress, monitoring, etcd and SeaweedFS storage.',
  ], { ru: ['корневого тенанта', 'корневому тенанту', 'корневом тенанте'], en: ['root tenants'] }),
  c('cozy.tenant-namespace', 'tenants', ['пространство имён тенанта', 'tenant namespace'], [
    'Пространство имён тенанта — namespace Kubernetes, в котором работают приложения тенанта. Тенант `academy` из `tenant-root` получает `tenant-academy`, а его дочерний тенант `teama` получает `tenant-academy-teama`: имя складывается из имени родителя и имени тенанта. Метки пространства имён говорят, чьими общими сервисами пользуется тенант и кто его предки.',
    'The tenant namespace is the Kubernetes namespace that holds the tenant’s applications. The `academy` Tenant in `tenant-root` gets `tenant-academy`, and its child tenant `teama` gets `tenant-academy-teama`: the name joins the parent’s name and the tenant’s. The namespace’s labels say whose shared services the tenant uses and who its ancestors are.',
  ], { ru: ['пространства имён тенанта', 'пространстве имён тенанта', 'пространством имён тенанта'], en: ['tenant namespaces'] }),
  c('cozy.inherited-service', 'tenants', ['наследуемый сервис', 'inherited service'], [
    'Наследуемый сервис — общий сервис тенанта (ingress, monitoring, etcd или seaweedfs), которым пользуются его потомки, если не запустили свой. Метка вида `namespace.cozystack.io/ingress=tenant-root` на пространстве имён тенанта указывает, чей сервис обслуживает его приложения; включив в тенанте свой сервис, например `ingress: true`, тенант перестаёт пользоваться родительским.',
    'An inherited service is a shared service of a tenant (ingress, monitoring, etcd or seaweedfs) that its descendants use unless they run their own. A label like `namespace.cozystack.io/ingress=tenant-root` on the tenant’s namespace says whose service serves its applications; once a tenant turns on its own service, for example `ingress: true`, it stops using the parent’s.',
  ], { ru: ['наследуемые сервисы', 'наследуемого сервиса', 'наследуемых сервисов', 'наследуемыми сервисами', 'наследуемым сервисом', 'наследуемому сервису'], en: ['inherited services'] }),
  c('cozy.tenant-quota', 'quotas-access', ['квота тенанта', 'tenant quota'], [
    'Квота тенанта — предел ресурсов, который задают полем `spec.resourceQuotas` объекта `Tenant`: процессоры, память, хранилище и число объектов. Cozystack превращает его в ResourceQuota `tenant-quota` в пространстве имён тенанта; лимиты процессора там равны квоте, а запросы составляют десятую часть, потому что платформа по умолчанию выделяет на виртуальный процессор 1/10 настоящего.',
    'A tenant quota is a limit on resources set in the `spec.resourceQuotas` field of the `Tenant` object: CPU, memory, storage and object counts. Cozystack turns it into the `tenant-quota` ResourceQuota in the tenant’s namespace; the CPU limits there equal the quota, while the requests are a tenth of it, because by default the platform reserves 1/10 of a real CPU per virtual CPU.',
  ], { ru: ['квоты тенанта', 'квоту тенанта', 'квотой тенанта', 'квоте тенанта'], en: ['tenant quotas'] }),
  c('cozy.hierarchical-quota', 'quotas-access', ['иерархическая квота', 'hierarchical quota'], [
    'Иерархическая квота — правило, по которому квота дочернего тенанта вычитается из квоты родителя. Родителю остаётся ResourceQuota `tenant-quota-allocated`, равная его квоте минус выданное детям; дочерний тенант, который просит больше остатка, Cozystack отклоняет ещё при создании, и в сообщении называет остаток.',
    'A hierarchical quota is the rule that a child tenant’s quota is taken out of its parent’s. The parent is left with the `tenant-quota-allocated` ResourceQuota, equal to its quota minus what its children were given; a child tenant that asks for more than is left is rejected by Cozystack at creation, and the message names what is left.',
  ], { ru: ['иерархической квоты', 'иерархическую квоту', 'иерархические квоты'], en: ['hierarchical quotas'] }),
  c('cozy.access-level', 'quotas-access', ['уровень доступа', 'access level'], [
    'Уровень доступа к тенанту — одна из четырёх ролей: `view` читает, `use` вдобавок открывает консоль машины и читает секреты тенанта через `tenantsecrets`, `admin` заказывает и удаляет приложения, `super-admin` вдобавок создаёт дочерние тенанты. Каждому уровню соответствует группа пользователей `tenant-<имя>-<уровень>`; права родительского тенанта действуют и в дочерних.',
    'A tenant access level is one of four roles: `view` reads, `use` also opens a machine’s console and reads the tenant’s secrets through `tenantsecrets`, `admin` orders and deletes applications, and `super-admin` also creates child tenants. Each level is a user group `tenant-<name>-<level>`; the parent tenant’s permissions also hold in its children.',
  ], { ru: ['уровня доступа', 'уровни доступа', 'уровней доступа', 'уровнем доступа', 'уровнях доступа'], en: ['access levels'] }),
];
