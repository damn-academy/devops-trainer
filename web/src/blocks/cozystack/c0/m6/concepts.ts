// Concepts of module 6: storage, networking and node failure.

import { bi } from '../../../../core/i18n';
import type { Concept } from '../../../../core/types';

const STORAGE = 'cozystack-fundamentals.storage';
const NET = 'cozystack-fundamentals.network-observability';
const LAB = 'cozystack-fundamentals.lab-node-maintenance';

export const M6_CONCEPTS: Concept[] = [
  {
    id: 'cozy.drbd',
    term: bi('DRBD', 'DRBD'),
    short: bi(
      'DRBD — модуль ядра Linux, который копирует блочное устройство по сети на другие узлы: запись считается выполненной, когда она дошла до копий. LINSTOR раскладывает такие тома класса `replicated` по узлам.',
      'DRBD is a Linux kernel module that copies a block device over the network to other nodes: a write counts as done once it has reached the copies. LINSTOR places such volumes of the `replicated` class on the nodes.',
    ),
    introducedIn: STORAGE,
    scan: false,
  },
  {
    id: 'cozy.bucket',
    term: bi('Bucket', 'Bucket'),
    forms: { ru: ['бакет', 'бакета', 'бакеты', 'бакетов'] },
    short: bi(
      'Bucket — приложение каталога Cozystack, которое заказывает бакет S3, хранилище файлов с доступом по протоколу S3, и пользователей с ключами к нему. Бакет обслуживает SeaweedFS тенанта или ближайшего предка.',
      'Bucket is a Cozystack catalog application that orders an S3 bucket, a file store reached over the S3 protocol, and users with keys to it. The bucket is served by the SeaweedFS of the tenant or of its nearest ancestor.',
    ),
    introducedIn: STORAGE,
    scan: false,
  },
  {
    id: 'cozy.seaweedfs',
    term: bi('SeaweedFS', 'SeaweedFS'),
    short: bi(
      'SeaweedFS — распределённое объектное хранилище, которое в Cozystack обслуживает бакеты S3. Тенант получает своё хранилище флагом `seaweedfs: true`, а без него пользуется хранилищем ближайшего предка.',
      'SeaweedFS is a distributed object store that serves S3 buckets in Cozystack. A tenant gets its own store with the flag `seaweedfs: true`, and without it uses the store of its nearest ancestor.',
    ),
    introducedIn: STORAGE,
    scan: false,
  },
  {
    id: 'cozy.tenant-ingress',
    term: bi('ingress тенанта', 'tenant ingress'),
    short: bi(
      'Ingress тенанта — контроллер входящего трафика HTTP и HTTPS, через который публикуются приложения тенанта. Флаг `ingress: true` ставит тенанту собственный контроллер, а без него тенант публикует приложения через контроллер ближайшего предка.',
      'Tenant ingress is the HTTP and HTTPS ingress controller that publishes the tenant’s applications. The flag `ingress: true` gives the tenant a controller of its own, and without it the tenant publishes through the controller of its nearest ancestor.',
    ),
    introducedIn: NET,
    scan: false,
  },
  {
    id: 'cozy.metallb',
    term: bi('MetalLB', 'MetalLB'),
    short: bi(
      'MetalLB — балансировщик для кластеров на своих серверах: он выдаёт Service типа LoadBalancer внешний адрес из пула, который задал администратор, и объявляет этот адрес в сети через ARP (режим L2) или BGP.',
      'MetalLB is a load balancer for clusters on your own servers: it gives a LoadBalancer Service an external address from a pool the administrator set, and announces that address on the network through ARP (L2 mode) or BGP.',
    ),
    introducedIn: NET,
    scan: false,
  },
  {
    id: 'cozy.tenant-isolation',
    term: bi('изоляция тенантов', 'tenant isolation'),
    short: bi(
      'Изоляция тенантов — сетевые политики Cilium, которые Cozystack создаёт вместе с тенантом: приложения соседних тенантов не видят друг друга, а родительский тенант может обращаться к дочерним.',
      'Tenant isolation is the set of Cilium network policies Cozystack creates with a tenant: applications of sibling tenants cannot reach each other, while a parent tenant can reach its children.',
    ),
    introducedIn: NET,
    scan: false,
  },
  {
    id: 'cozy.tenant-monitoring',
    term: bi('мониторинг тенанта', 'tenant monitoring'),
    short: bi(
      'Мониторинг тенанта — метрики, журналы и Grafana, которые платформа собирает для приложений тенанта. Флаг `monitoring: true` ставит тенанту собственный стек, а без него данные уходят в мониторинг ближайшего предка; журналы с версии 1.8 видны и в консоли.',
      'Tenant monitoring is the metrics, logs and Grafana the platform collects for the tenant’s applications. The flag `monitoring: true` gives the tenant a stack of its own, and without it the data goes to the monitoring of its nearest ancestor; since version 1.8 logs are also shown in the console.',
    ),
    introducedIn: NET,
    scan: false,
  },
  {
    id: 'cozy.failover',
    term: bi('переключение на реплику', 'failover'),
    short: bi(
      'Переключение на реплику — то, что делает CloudNativePG, когда основной экземпляр базы недоступен: он назначает основным экземпляром самую свежую реплику и направляет на неё Service `-rw`. Когда прежний основной экземпляр возвращается, он становится репликой.',
      'Failover is what CloudNativePG does when the primary instance of a database is unreachable: it promotes the most up-to-date replica and points the `-rw` Service at it. The former primary rejoins as a replica when it comes back.',
    ),
    introducedIn: LAB,
    scan: false,
  },
];
