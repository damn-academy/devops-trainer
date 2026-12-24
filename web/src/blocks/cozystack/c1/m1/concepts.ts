// Concepts of module 1 «Тенант команды» of course C1: the tenant's secrets
// served to its users, the tenant kubeconfig with sign-in through Keycloak
// (programs get a ServiceAccount from the platform team, see l2-sign-in.ts),
// and the refusal of a pod by the quota after the application was accepted.
// Checked on Cozystack 1.8.0 (goldens transcripts 04, 08, 09; the info chart).

import type { Concept } from '../../../../core/types';
import { concept as c } from './shared';

export const M1_CONCEPTS: Concept[] = [
  c('cozy.tenantsecrets', 'team-rights', ['tenantsecrets', 'tenantsecrets'], [
    '`tenantsecrets` — ресурс API `core.cozystack.io`, через который пользователи тенанта читают свои секреты, не получая прав на объекты Secret. Он показывает только те Secret пространства имён тенанта, которые платформа пометила как принадлежащие тенанту: kubeconfig тенанта, сертификат базы, ключи бакета, kubeconfig кластера тенанта. Читают его уровни `use`, `admin` и `super-admin`.',
    '`tenantsecrets` is a resource of the `core.cozystack.io` API through which tenant users read their secrets without permissions on Secret objects. It shows only those Secrets of the tenant’s namespace that the platform has marked as belonging to the tenant: the tenant kubeconfig, a database certificate, bucket keys, the kubeconfig of the team’s cluster. The `use`, `admin` and `super-admin` levels read it.',
  ], { en: ['tenantsecret', 'tenant secrets'] }),
  c('cozy.tenant-kubeconfig', 'sign-in', ['kubeconfig тенанта', 'tenant kubeconfig'], [
    'kubeconfig тенанта — файл `kubeconfig-tenant-<имя>` из `tenantsecrets`, с которым kubectl работает в пространстве имён тенанта. Пароля и токена в нём нет: пользователь описан командой `kubectl oidc-login get-token` (плагин kubelogin), которая получает токен при входе человека в Keycloak, поэтому права определяет группа этого человека. Программам без человека он не подходит: для них платформенная команда создаёт сервисную учётную запись, привязанную к роли нужного уровня, и кладёт её kubeconfig в `tenantsecrets`.',
    'A tenant kubeconfig is the `kubeconfig-tenant-<name>` file from `tenantsecrets`, with which kubectl works in the tenant’s namespace. It holds no password and no token: the user is described by the `kubectl oidc-login get-token` command (the kubelogin plugin), which gets a token when a person signs in to Keycloak, so that person’s group decides the permissions. It does not suit programs without a person: for them the platform team creates a service account bound to the role of the needed level and puts its kubeconfig into `tenantsecrets`.',
  ], { ru: ['kubeconfig тенанта'], en: ['tenant kubeconfigs'] }),
  c('cozy.pod-quota-refusal', 'quota-refusals', ['отказ пода по квоте', 'pod rejection by the quota'], [
    'Отказ пода по квоте — то, как квота тенанта останавливает приложение. cozystack-api принимает приложение, не проверяя квоту, а Kubernetes сверяет с ResourceQuota каждый под в момент его создания и не создаёт тот, которому не хватило места. Отказ виден в событии FailedCreate с текстом exceeded quota, поды проверяются по одному, поэтому заказ может остановиться на середине, а через 10 минут HelmRelease завершается ошибкой по истечении времени ожидания.',
    'A pod rejection by the quota is how a tenant quota stops an application. cozystack-api accepts an application without checking the quota, while Kubernetes checks every pod against the ResourceQuota when it is created and does not create one that does not fit. The rejection shows in a FailedCreate event with the text exceeded quota, pods are checked one at a time, so an order can stop halfway, and after 10 minutes the HelmRelease fails on a timeout.',
  ], { ru: ['отказа пода по квоте', 'отказ по квоте'], en: ['rejected by the quota'] }),
];
