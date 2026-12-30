// Concepts of module 4 «Доступ: Keycloak, группы и учётные записи» of course
// C2: the realm cozy, the tenant groups, permission inheritance down the tree,
// KeycloakRealmUser, the SubjectAccessReview and the tenant service account.
// Checked on Cozystack 1.8.0 (stand-c2-2026-12-24/02 and 09;
// keycloak-configure/templates/configure-kk.yaml, tenant/templates/keycloakgroups.yaml,
// cozy-lib/templates/_rbac.tpl:83–95, tenant/templates/tenant.yaml).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M4_CONCEPTS: Concept[] = [
  c('cozy.keycloak-realm', 'realm-groups', ['realm `cozy`', 'the `cozy` realm'], [
    'Realm `cozy` — пространство Keycloak, в котором заведены пользователи и группы платформы. Его создаёт компонент `keycloak-configure` пакета движка, когда в пакете платформы включён `authentication.oidc.enabled`. В нём же заведены публичный клиент `kubernetes`, через который kubectl получает токен, и набор полей токена (client scope) `groups`, который добавляет группы пользователя в поле `groups` токена.',
    'The `cozy` realm is the Keycloak realm that holds the platform’s users and groups. The component `keycloak-configure` of the engine package creates it when `authentication.oidc.enabled` is on in the platform package; it also holds the public client `kubernetes`, through which kubectl gets a token, and the client scope `groups`, which puts the user’s groups into the token’s `groups` claim.',
  ], { ru: ['realm cozy', 'realm `cozy`'], en: ['cozy realm'] }),
  c('cozy.tenant-groups', 'realm-groups', ['группы тенанта', 'tenant groups'], [
    'Группы тенанта — четыре группы realm `cozy` с именами `tenant-<путь>-view`, `-use`, `-admin` и `-super-admin`, которые чарт тенанта создаёт объектами KeycloakRealmGroup в пространстве имён тенанта. Чтобы человек получил уровень доступа в тенанте, его включают в одну из этих групп, а RoleBinding тенанта связывает группу с ClusterRole `cozy:tenant:<уровень>`.',
    'Tenant groups are the four groups of the `cozy` realm named `tenant-<path>-view`, `-use`, `-admin` and `-super-admin` that the tenant chart creates as KeycloakRealmGroup objects in the tenant’s namespace. A person gets an access level in a tenant by being put into one of these groups, and the tenant’s RoleBinding ties the group to the ClusterRole `cozy:tenant:<level>`.',
  ], { ru: ['группы тенанта', 'групп тенанта', 'группу тенанта'], en: ['tenant group'] }),
  c('cozy.access-inheritance', 'levels-inheritance', ['наследование прав по дереву', 'permission inheritance down the tree'], [
    'Наследование прав по дереву — правило, по которому RoleBinding тенанта перечисляет не только его собственную группу уровня, но и группы этого уровня и выше у всех его предков вместе с их сервисными учётными записями. Поэтому группа тенанта действует в нём и во всех его потомках, но никогда у родителя или у соседа.',
    'Permission inheritance down the tree is the rule by which a tenant’s RoleBinding lists not only its own group of a level but also the groups of that level and above of all its ancestors, together with their service accounts. So a tenant’s group applies in the tenant and all its descendants, but never at its parent or at a sibling.',
  ], { ru: ['наследования прав', 'наследование прав'], en: ['permission inheritance'] }),
  c('cozy.subject-access-review', 'checking-access', ['SubjectAccessReview', 'SubjectAccessReview'], [
    'SubjectAccessReview — вопрос к API-серверу «может ли пользователь с такими группами выполнить это действие с этим ресурсом», который API-сервер решает по настоящему RBAC и отвечает полем `status.allowed`. Команда `kubectl auth can-i` с ключами `--as` и `--as-group` отправляет его же, а подресурс журналов задают ключом `--subresource=log`. Консоль машины проверяют только объектом SubjectAccessReview с группой `subresources.kubevirt.io`, потому что на платформе Cozystack 1.8.0 can-i отвечал о ней `no` там, где SubjectAccessReview отвечал `true`.',
    'A SubjectAccessReview is a question to the API server, “may a user with these groups do this action on this resource?”, which the API server decides by the real RBAC and answers in the field `status.allowed`. The command `kubectl auth can-i` with the flags `--as` and `--as-group` sends the same question, and the logs subresource is given with `--subresource=log`. A VM console is checked only with a SubjectAccessReview object with the group `subresources.kubevirt.io`, because on Cozystack 1.8.0 can-i answered `no` about it where a SubjectAccessReview answered `true`.',
  ]),
  c('cozy.keycloak-realm-user', 'realm-groups', ['KeycloakRealmUser', 'KeycloakRealmUser'], [
    'KeycloakRealmUser — объект оператора EDP Keycloak, который стоит на платформе: он создаёт пользователя в realm `cozy` с перечисленными в `spec.groups` группами. Изменение списка групп переносит пользователя в новые группы, а удаление объекта удаляет пользователя из Keycloak.',
    'A KeycloakRealmUser is an object of the EDP Keycloak operator installed on the platform: it creates a user in the `cozy` realm with the groups listed in `spec.groups`. Changing the list moves the user into the new groups, and deleting the object deletes the user from Keycloak.',
  ]),
  c('cozy.tenant-service-account', 'kubeconfigs', ['сервисная учётная запись тенанта', 'tenant service account'], [
    'Сервисная учётная запись тенанта — ServiceAccount `tenant-<путь>` в пространстве имён тенанта, которой RoleBinding тенанта дают уровень `super-admin`. Kubeconfig с её токеном работает в тенанте и в его потомках, но не у родителя; программам с меньшими задачами дают свою учётную запись с меньшими правами.',
    'A tenant service account is the ServiceAccount `tenant-<path>` in the tenant’s namespace that the tenant’s RoleBinding binds at the `super-admin` level. A kubeconfig with its token works in the tenant and its descendants but not at the parent; programs with smaller jobs get an account of their own with fewer permissions.',
  ], { ru: ['сервисной учётной записи тенанта', 'сервисную учётную запись тенанта'], en: ['tenant service accounts'] }),
];
