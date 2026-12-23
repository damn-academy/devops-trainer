// Concepts of module 1 «Что такое платформа для построения облаков». Most of
// them are names that other blocks of the site also mention in passing
// (Cozystack, console, catalog), so the glossary scan is off for them and
// only the lessons' `introduces` and glossary links are checked.

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const c = (id: string, introducedIn: string, term: [string, string], short: [string, string], forms?: Concept['forms'], scan = false): Concept => ({
  id,
  term: bi(term[0], term[1]),
  short: bi(short[0], short[1]),
  introducedIn: `cozystack-fundamentals.${introducedIn}`,
  scan,
  ...(forms ? { forms } : {}),
});

export const M1_CONCEPTS: Concept[] = [
  c('cozy.managed-service', 'cloud-services', ['управляемая услуга', 'managed service'], [
    'Управляемая услуга — услуга облака, в которой клиент описывает, что ему нужно (например, PostgreSQL с двумя экземплярами и диском на 10 ГиБ), а установку, передачу данных между экземплярами, обновления, резервное копирование и восстановление после сбоев берёт на себя поставщик. Клиент получает адрес и учётные данные, а не сервер, который надо обслуживать.',
    'A managed service is a cloud service in which the client describes what it needs (for example, PostgreSQL with two instances and a 10 GiB disk), and the provider takes care of installation, data transfer between the instances, upgrades, backups and recovery after failures. The client gets an address and credentials, not a server to look after.',
  ], { ru: ['управляемой услуги', 'управляемые услуги', 'управляемых услуг', 'управляемую услугу', 'управляемыми услугами'], en: ['managed services'] }),
  c('cozy.self-service', 'cloud-services', ['самообслуживание', 'self-service'], [
    'Самообслуживание — свойство облака, при котором клиент сам заказывает, меняет и удаляет услуги через консоль или API, не отправляя заявку инженеру и не дожидаясь его. Заказ выполняет программа, поэтому он занимает минуты, а не дни.',
    'Self-service is the property of a cloud that lets clients order, change and delete services themselves through a console or an API, without filing a ticket and waiting for an engineer. A program carries out the order, so it takes minutes rather than days.',
  ], { ru: ['самообслуживания', 'самообслуживанием', 'самообслуживании'] }),
  c('cozy.cloud-platform', 'cloud-services', ['платформа для построения облаков', 'platform for building clouds'], [
    'Платформа для построения облаков — программное обеспечение, которое поставщик ставит на свои серверы, чтобы превратить их в облако: набор управляемых услуг с самообслуживанием, изоляцией клиентов, квотами и учётом потребления. Сама платформа ничего не продаёт: облако и его услуги принадлежат тому, кто платформу установил.',
    'A platform for building clouds is software a provider installs on its own servers to turn them into a cloud: a set of managed services with self-service, client isolation, quotas and usage accounting. The platform itself sells nothing: the cloud and its services belong to whoever installed it.',
  ], { ru: ['платформы для построения облаков', 'платформу для построения облаков', 'платформой для построения облаков'], en: ['platforms for building clouds'] }),
  c('cozy.cozystack', 'why-kubernetes', ['Cozystack', 'Cozystack'], [
    'Cozystack — платформа для построения облаков с открытым исходным кодом (лицензия Apache 2.0), проект CNCF. Она ставится на серверы с Talos Linux или на готовый кластер Kubernetes и даёт поставщику каталог управляемых услуг: базы данных, виртуальные машины, кластеры Kubernetes, хранилище и сеть, которые клиенты заказывают сами через консоль, kubectl или Terraform.',
    'Cozystack is an open-source platform for building clouds (Apache License 2.0) and a CNCF project. It is installed on servers with Talos Linux or on an existing Kubernetes cluster and gives a provider a catalog of managed services: databases, virtual machines, Kubernetes clusters, storage and networking, which clients order themselves through a console, kubectl or Terraform.',
  ]),
  c('cozy.console', 'lab-first-look', ['консоль Cozystack', 'Cozystack console'], [
    'Консоль Cozystack — веб-приложение, через которое клиенты и администраторы заказывают и смотрят услуги платформы. Своей базы данных у неё нет: консоль обращается к API Kubernetes от имени вошедшего пользователя и строит страницы и формы по описаниям приложений каталога, поэтому видит только то, что этому пользователю разрешено.',
    'The Cozystack console is the web application through which clients and administrators order and inspect the platform’s services. It has no database of its own: the console calls the Kubernetes API on behalf of the signed-in user and builds its pages and forms from the descriptions of the catalog’s applications, so it shows exactly what that user is allowed to see.',
  ], { ru: ['консоли Cozystack', 'консоль', 'консоли', 'консолью'], en: ['console'] }),
  c('cozy.catalog', 'lab-first-look', ['каталог приложений', 'application catalog'], [
    'Каталог приложений — список услуг, которые клиент может заказать на платформе: базы данных, очереди сообщений, виртуальные машины и диски, кластеры Kubernetes, бакеты S3. В консоли Cozystack 1.8 каталог называется Marketplace и разбит на разделы IaaS, PaaS и NaaS. Каждая карточка каталога построена по описанию приложения (ApplicationDefinition).',
    'The application catalog is the list of services a client can order on the platform: databases, message queues, virtual machines and disks, Kubernetes clusters, S3 buckets. In the Cozystack 1.8 console the catalog is called Marketplace and is split into the IaaS, PaaS and NaaS sections. Each card of the catalog is built from an application description (ApplicationDefinition).',
  ], { ru: ['каталога приложений', 'каталогом приложений', 'каталоге приложений', 'каталог', 'каталога', 'каталоге'], en: ['catalog', 'Marketplace'] }),
  c('cozy.apps-api', 'lab-first-look', ['API приложений apps.cozystack.io', 'application API apps.cozystack.io'], [
    'API приложений `apps.cozystack.io` — группа API, в которой каждое приложение каталога выглядит как обычный вид объектов Kubernetes: `Postgres`, `VMInstance`, `Tenant` и другие. Её обслуживает cozystack-api, подключённый к API-серверу через API Aggregation Layer, поэтому заказ можно сделать командой `kubectl apply`, а список видов показывает `kubectl api-resources --api-group=apps.cozystack.io`.',
    'The application API `apps.cozystack.io` is the API group in which every catalog application looks like an ordinary Kubernetes kind: `Postgres`, `VMInstance`, `Tenant` and others. cozystack-api serves it, plugged into the API server through the API Aggregation Layer, so an order can be placed with `kubectl apply`, and `kubectl api-resources --api-group=apps.cozystack.io` lists the kinds.',
  ], { en: ['apps.cozystack.io'] }),
  c('cozy.kubevirt', 'why-kubernetes', ['KubeVirt', 'KubeVirt'], [
    'KubeVirt — дополнение к Kubernetes, которое запускает виртуальные машины. Каждая машина работает внутри пода, а описывается объектами API, поэтому машинами управляют теми же средствами, что и контейнерами. В Cozystack на KubeVirt работают виртуальные машины клиентов и рабочие узлы их кластеров Kubernetes.',
    'KubeVirt is an add-on to Kubernetes that runs virtual machines. Each machine runs inside a pod and is described by API objects, so machines are managed with the same tools as containers. In Cozystack, KubeVirt runs clients’ virtual machines and the worker nodes of their Kubernetes clusters.',
  ]),
];
