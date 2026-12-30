// Concepts of module 2 «Дерево тенантов, подключение и отключение» of course
// C2: the tenant host, the scheduling class, the deletion-protection label
// and customer offboarding. Checked on Cozystack 1.8.0
// (stand-c2-2026-12-24/01, 10, 12; packages/apps/tenant, the
// scheduling-class and no-delete policies).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M2_CONCEPTS: Concept[] = [
  c('cozy.tenant-host', 'trees', ['хост тенанта', 'tenant host'], [
    'Хост тенанта — доменное имя, от которого строятся адреса сервисов и приложений тенанта. Без поля `host` он складывается из имени тенанта и хоста родителя (`orders.vellum.cloud.example.org`), а с полем `host` берётся как задан (`nordline.example.net`), и хосты дочерних тенантов продолжают уже его. Хост записан в метке пространства имён `namespace.cozystack.io/host`.',
    'A tenant host is the domain name from which the addresses of the tenant’s services and applications are built. Without a `host` field it is made of the tenant’s name and the parent’s host (`orders.vellum.cloud.example.org`), and with a `host` field it is taken as given (`nordline.example.net`), and the hosts of child tenants extend it. The host is written in the namespace label `namespace.cozystack.io/host`.',
  ], { ru: ['хоста тенанта', 'хост тенанта'], en: ['tenant hosts'] }),
  c('cozy.scheduling-class', 'scheduling-classes', ['класс размещения', 'scheduling class'], [
    'Класс размещения — объект SchedulingClass из пакета `cozystack.cozystack-scheduler`, который описывает, на каких узлах и как раскладывать поды, полями `nodeSelector`, `nodeAffinity`, `podAffinity`, `podAntiAffinity` и `topologySpreadConstraints`. Тенант наследует класс родителя, а приложение может выбрать другой класс, только если он есть в списке `allowedSchedulingClasses` тенанта; иначе его отклоняет политика `cozystack-application-scheduling-class-policy`.',
    'A scheduling class is a SchedulingClass object from the package `cozystack.cozystack-scheduler` that describes on which nodes and how pods are placed, with the fields `nodeSelector`, `nodeAffinity`, `podAffinity`, `podAntiAffinity` and `topologySpreadConstraints`. A tenant inherits its parent’s class, and an application may choose another class only if it is in the tenant’s `allowedSchedulingClasses` list; otherwise the policy `cozystack-application-scheduling-class-policy` rejects it.',
  ], { ru: ['класса размещения', 'классы размещения', 'классом размещения'], en: ['scheduling classes', 'SchedulingClass'] }),
  c('cozy.no-delete-label', 'offboarding', ['метка защиты от удаления', 'deletion-protection label'], [
    'Метка `platform.cozystack.io/no-delete=true` защищает любой объект от удаления: политика допуска `cozystack-no-delete-guardrail` отклоняет его удаление и подсказывает команду, которая снимает метку. На свежей платформе метка стоит на пространствах имён `cozy-system` и `tenant-root`, а на приложение клиента её ставит платформенная команда или администратор клиента; на HelmRelease приложения она видна как `apps.cozystack.io-platform.cozystack.io/no-delete`.',
    'The label `platform.cozystack.io/no-delete=true` protects any object from deletion: the admission policy `cozystack-no-delete-guardrail` rejects its deletion and suggests the command that removes the label. On a fresh platform the label sits on the namespaces `cozy-system` and `tenant-root`, and the platform team or the customer’s administrator puts it on a customer’s application; on the application’s HelmRelease it shows as `apps.cozystack.io-platform.cozystack.io/no-delete`.',
  ], { ru: ['метку защиты от удаления', 'метки защиты от удаления'], en: ['no-delete label'] }),
  c('cozy.offboarding', 'offboarding', ['отключение клиента', 'customer offboarding'], [
    'Отключение клиента — удаление его тенанта объектом Tenant у родителя, после того как клиенту закрыли доступ, сделали последние резервные копии, решили судьбу данных, которые останутся после тенанта, и сняли метку защиты. Вместе с тенантом удаляются его дочерние тенанты, приложения, тома, пространства имён, группы Keycloak и объекты Backup с копиями машин в Velero, архив баз Postgres остаётся в бакете платформы, а квота возвращается в пул родителя.',
    'Customer offboarding is deleting the customer’s tenant through the Tenant object at the parent, after the customer’s access was revoked, the last backups were taken, the fate of the data that outlives the tenant was decided and the protection label was removed. Together with the tenant go its child tenants, applications, volumes, namespaces, Keycloak groups and the Backup objects with the machines’ backups in Velero, the archive of Postgres databases stays in the platform bucket, and the quota returns to the parent’s pool.',
  ], { ru: ['отключения клиента', 'отключить клиента'], en: ['offboarding'] }),
];
