// Concepts of module 10 «Публикация наружу»: the name of an application in the
// tenant's domain, the Proxied mode of a tenant cluster's ingress-nginx, the
// external address of a catalog application and the TCP Balancer. The tenant
// ingress, MetalLB and tenant isolation are C0's (cozystack-fundamentals.network-observability).
// Facts: the kubernetes chart (templates/ingress.yaml, helmreleases/ingress-nginx.yaml,
// NOTES.txt), the postgres chart (external-svc.yaml, values.yaml), the
// tcp-balancer chart and golden 02-tenants.txt, Cozystack 1.8.0.

import type { Concept } from '../../../../core/types';
import { concept as c } from './shared';

export const M10_CONCEPTS: Concept[] = [
  c('cozy.app-hostname', 'request-path', ['имя приложения в домене тенанта', 'application name in the tenant domain'], [
    'Имя приложения в домене тенанта — адрес, по которому публикуют сайт тенанта, например `front.academy.<домен платформы>`. Домен тенанта записан в метке `namespace.cozystack.io/host` его пространства имён; на учебной платформе это имя в зоне sslip.io, которая отвечает адресом, записанным в самом имени.',
    'An application name in the tenant domain is the address a tenant’s site is published at, such as `front.academy.<platform domain>`. The tenant’s domain is in the `namespace.cozystack.io/host` label of its namespace; on the training platform it is a name in the sslip.io zone, which responds with the address written in the name itself.',
  ], { ru: ['имени приложения в домене тенанта', 'имена в домене тенанта'], en: ['application names in the tenant domain'] }),
  c('cozy.ingress-proxied', 'request-path', ['режим Proxied', 'Proxied mode'], [
    'Режим Proxied — способ публикации кластера тенанта, при котором ingress-nginx кластера стоит за ingress тенанта. Чарт создаёт в ingress тенанта правило с ssl-passthrough для имён из `addons.ingressNginx.hosts` и Service, который ведёт на порты 30000 и 30001 узлов с ролью ingress-nginx; TLS расшифровывает уже кластер тенанта.',
    'Proxied mode is the way of publishing a tenant cluster in which the cluster’s ingress-nginx sits behind the tenant ingress. The chart creates a rule with ssl-passthrough in the tenant ingress for the names in `addons.ingressNginx.hosts` and a Service that points to ports 30000 and 30001 of the nodes with the role ingress-nginx; the tenant cluster decrypts TLS itself.',
  ], { ru: ['режиме Proxied', 'режим `Proxied`', 'режиме `Proxied`'], en: ['Proxied'] }),
  c('cozy.external-service', 'own-address', ['внешний адрес приложения', 'external address of an application'], [
    'Внешний адрес приложения — адрес из пула MetalLB, который получает Service типа LoadBalancer. Приложения каталога включают его полем `external: true`: у Postgres появляется Service `postgres-<имя>-external-write`, который ведёт на основной экземпляр, и сервер требует TLS от всех клиентов по сети, в том числе от подов тенанта.',
    'An application’s external address is an address from the MetalLB pool that a LoadBalancer Service gets. Catalog applications turn it on with the `external: true` field: Postgres gets the `postgres-<name>-external-write` Service, which points to the primary, and the server requires TLS from every network client, tenant pods included.',
  ], { ru: ['внешнего адреса', 'внешний адрес', 'внешним адресом'], en: ['external address', 'external: true'] }),
  c('cozy.tcp-balancer', 'own-address', ['TCP Balancer', 'TCP Balancer'], [
    'TCP Balancer — приложение каталога на HAProxy, которое принимает соединения TCP на портах HTTP и HTTPS и передаёт их на перечисленные адреса без расшифровки. Поле `whitelistHTTP` вместе со списком `whitelist` пускает к нему только клиентов из перечисленных сетей, а поле `external` даёт ему свой адрес из пула.',
    'TCP Balancer is a catalog application built on HAProxy that takes TCP connections on the HTTP and HTTPS ports and passes them to the listed endpoints without decrypting them. The `whitelistHTTP` field together with the list `whitelist` lets only clients from the listed networks reach it, and the `external` field gives it an address of its own from the pool.',
  ], { en: ['TCP balancer'] }),
];
