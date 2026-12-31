// Module 3, lesson 1 «Квота, пул и коэффициенты». tenant-quota is rendered by
// the tenant chart from spec.resourceQuotas through cozy-lib's flatten: the
// CPU quota becomes limits.cpu and requests.cpu = quota / cpuAllocationRatio,
// memory becomes limits.memory and requests.memory (ratio 1), storage becomes
// requests.storage, object counts such as pods and services.loadbalancers go in
// unchanged (packages/apps/tenant/templates/quota.yaml:1–9;
// packages/library/cozy-lib/templates/_resources.tpl:11, :122–133, :252–280;
// ratios 10, 1 and 40 at packages/core/platform/values.yaml:943–945). A
// LimitRange gives containers default requests and limits for the resources
// the quota bounds (quota.yaml:10–46: cpu 250m/25m, memory 128Mi, ephemeral
// 2Gi/50Mi). tenant-quota-allocated is the controller-owned quota that tightens
// a parent to its own pool: its quota minus its children's
// (internal/controller/tenantquota/reconciler.go:31–45). Outputs:
// stand-c2-2026-12-24/01 and stand-recheck-2026-12-24/04.

import { bi } from '../../../../core/i18n';
import type { Lesson, QuizItem } from '../../../../core/types';
import { BLOCK, VERIFIED, c1Link, figure, look, mcq, options, quiz, S, src, summary, text } from '../shared';

export const POOL_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.c2-pool-ratio',
    bi('Тенанту `nordline` задали квоту 6\u00a0процессоров и 12\u00a0ГиБ памяти. Какие значения окажутся в его `tenant-quota`?', 'The `nordline` tenant got a quota of 6\u00a0CPUs and 12\u00a0GiB of memory. Which values end up in its `tenant-quota`?'),
    options(
      [bi('limits.cpu 6, requests.cpu 600m, limits.memory и requests.memory по 12Gi', 'limits.cpu 6, requests.cpu 600m, limits.memory and requests.memory of 12Gi each'), bi('Коэффициент процессора 10 делит квоту для запросов, а коэффициент памяти 1 оставляет её прежней. Поэтому на шести процессорах лимитов могут уместиться поды с запросами всего на 600m.', 'The CPU ratio of 10 divides the quota for requests, while the memory ratio of 1 keeps it as is. So pods with requests of only 600m can fit under six CPUs of limits.')],
      [bi('limits.cpu 6 и requests.cpu 6, limits.memory и requests.memory по 12Gi', 'limits.cpu 6 and requests.cpu 6, limits.memory and requests.memory of 12Gi each'), bi('Запросы процессора платформа делит на коэффициент `cpuAllocationRatio`, по умолчанию 10.', 'The platform divides CPU requests by the `cpuAllocationRatio`, 10 by default.')],
      [bi('limits.cpu 60 и requests.cpu 6, limits.memory и requests.memory по 12Gi', 'limits.cpu 60 and requests.cpu 6, limits.memory and requests.memory of 12Gi each'), bi('Квота задаёт лимиты как есть, а уменьшаются только запросы.', 'The quota sets limits as they are, and only the requests shrink.')],
    ),
    ['cozy.allocation-ratio'],
  ),
  mcq(
    'cozy.q.c2-pool-size',
    bi('У тенанта `vellum` квота 44\u00a0процессора, дочерним тенантам выдано 4, 2 и 6, а его собственные поды занимают 1750m лимитов. Что покажет `tenant-quota-allocated` для limits.cpu?', 'The `vellum` tenant has a quota of 44\u00a0CPUs, its child tenants got 4, 2 and 6, and its own pods take 1750m of limits. What does `tenant-quota-allocated` show for limits.cpu?'),
    options(
      ['1750m/32', bi('Пул равен квоте за вычетом квот дочерних тенантов, 44 − 12 = 32, а в графе занятого учитываются собственные поды тенанта.', 'The pool is the quota minus the child tenants’ quotas, 44 − 12 = 32, and the used part counts the tenant’s own pods.')],
      ['1750m/44', bi('Число 44 показывает `tenant-quota`, общую квоту. Пул меньше её на то, что выдано дочерним тенантам.', '`tenant-quota` shows 44, the total quota. The pool is smaller by what the child tenants got.')],
      ['13750m/44', bi('Квоты дочерних тенантов не считаются занятыми, а вычитаются из предела пула.', 'The child tenants’ quotas do not count as used: they are taken off the pool’s limit.')],
    ),
    ['cozy.quota-pool'],
  ),
  mcq(
    'cozy.q.c2-pool-lb',
    bi('В квоте «Аналитики» записано `services.loadbalancers: "0"`. Команда заказывает Postgres с внешним адресом. Что произойдёт?', 'The Analytics quota says `services.loadbalancers: "0"`. The team orders a Postgres with an external address. What happens?'),
    options(
      [bi('Приложение создастся, но квота отклонит Service типа LoadBalancer, и HelmRelease завершится ошибкой', 'The application is created, but the quota refuses the LoadBalancer Service and the HelmRelease fails'), bi('Счётчики объектов попадают в ResourceQuota без изменений, и Kubernetes не даёт создать Service сверх нуля. Ошибка видна в статусе HelmRelease.', 'Object counts go into the ResourceQuota unchanged, and Kubernetes does not allow a Service beyond zero. The error shows in the HelmRelease status.')],
      [bi('cozystack-api откажет в создании приложения и сошлётся на квоту балансировщиков', 'cozystack-api refuses to create the application and points to the load-balancer quota'), bi('cozystack-api проверяет квоты только у тенантов, а Service отклоняет уже ResourceQuota.', 'cozystack-api checks quotas only for tenants, while the ResourceQuota refuses the Service.')],
      [bi('Адрес выдастся, потому что квота на балансировщики в тенантах не работает', 'The address is given, because the load-balancer quota does not work in tenants'), bi('Она работает, если ключ записан в квоте тенанта, как здесь.', 'It works when the key is in the tenant’s quota, as here.')],
    ),
    ['cozy.tenant-quota'],
  ),
];

/** stand-c2-2026-12-24/01; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const POOL = `$ kubectl get resourcequota -n tenant-vellum
NAME                     REQUEST                                                                                                   LIMIT
tenant-quota             requests.cpu: 200m/4400m, requests.memory: 328435456/107374182400, requests.storage: 356912201728/600Gi   limits.cpu: 1750m/44, limits.memory: 1673741824/100Gi
tenant-quota-allocated   requests.cpu: 200m/3200m, requests.memory: 328435456/81604378624, requests.storage: 356912201728/480Gi    limits.cpu: 1750m/32, limits.memory: 1673741824/76Gi

$ kubectl get resourcequota -n tenant-vellum-analytics
NAME           REQUEST                                                                                                      LIMIT
tenant-quota   requests.cpu: 0/200m, requests.memory: 0/4294967296, requests.storage: 0/20Gi, services.loadbalancers: 0/0   limits.cpu: 0/2, limits.memory: 0/4Gi`;

/** stand-recheck-2026-12-24/04. */
const LB = `Helm upgrade failed for release tenant-lbzero/postgres-edge with chart postgres@0.0.0+746fab0ad290: failed to create resource: services "postgres-edge-external-write" is forbidden: exceeded quota: tenant-quota, requested: services.loadbalancers=1, used: services.loadbalancers=0, limited: services.loadbalancers=0`;

export const quotaPool: Lesson = {
  id: `${BLOCK}.quota-pool`,
  block: BLOCK,
  title: bi('Квота, пул и коэффициенты', 'Quota, pool and ratios'),
  summary: bi(
    'Квота тенанта превращается в ResourceQuota `tenant-quota`. Процессор переходит в лимиты как есть, а в запросы — поделённым на коэффициент 10; память становится лимитами и равными им запросами, а счётчики объектов переходят без изменений. Как только у тенанта появляются дочерние тенанты, контроллер создаёт вторую квоту, `tenant-quota-allocated`, то есть пул, равный квоте за вычетом их квот.',
    'A tenant’s quota becomes the ResourceQuota `tenant-quota`: CPU goes into the limits as it is and into the requests divided by a ratio of 10, memory becomes limits and equal requests, and object counts go over unchanged. As soon as a tenant has child tenants, the controller creates a second quota, `tenant-quota-allocated`, a pool equal to the quota minus the child tenants’ quotas.',
  ),
  introduces: ['cozy.allocation-ratio', 'cozy.quota-pool'],
  uses: ['cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.tenant', 'k8s.resources'],
  tier: 'core',
  minutes: 25,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantQuotaTpl, S.resourcesTpl, S.platformValues, S.quotaController, S.limitRange]),
  sections: [
    text(
      'hook',
      'Nordline жалуется, что ему продали 6\u00a0процессоров, а `kubectl describe quota` показывает какие-то 600m. Финансовый директор «Веллума» спрашивает, сколько процессоров компания ещё может раздать. Чтобы ответить обоим, нужно знать, во что платформа превращает квоту тенанта и откуда берётся вторая квота в пространстве имён родителя. К концу модуля вы будете считать квоту и пул тенанта, находить по следу отказа место, где отказала квота, и уменьшать квоту клиента, не обнуляя пул родителя; это проверят лабораторная и тест модуля.',
      'Nordline complains that it was sold 6\u00a0CPUs while `kubectl describe quota` shows some 600m. Vellum’s finance director asks how many CPUs the company can still hand out. To answer both, you need to know what the platform turns a tenant’s quota into and where the second quota in the parent’s namespace comes from. By the end of the module you will work out a tenant’s quota and pool, find from the trace of a refusal where the quota refused, and shrink a customer’s quota without leaving the parent a zero pool; the lab and the module quiz check this.',
      'hook',
    ),
    text(
      'flatten',
      'В [курсе «Cozystack для команд приложений»](' + c1Link('quota-refusals') + ') квота тенанта была границей, в которую упирается команда. Платформа строит эту границу так. Поле `resourceQuotas` объекта Tenant превращается в ResourceQuota `tenant-quota` в пространстве имён тенанта. Квота на процессор становится `limits.cpu` как есть и `requests.cpu`, поделённым на [[cozy.allocation-ratio|коэффициент распределения]] `cpuAllocationRatio`, по умолчанию 10. Память становится `limits.memory` и равным ей `requests.memory`, потому что её коэффициент равен 1. Хранилище становится `requests.storage`, а счётчики объектов вроде `pods` и `services.loadbalancers` переходят без изменений. Рядом шаблон ставит LimitRange, который даёт контейнерам без своих значений запросы и лимиты по умолчанию, чтобы такие поды тоже проходили квоту.',
      'In [the course Cozystack for Application Teams](' + c1Link('quota-refusals') + ') a tenant’s quota was a boundary the team runs into. The platform builds it like this. The Tenant object’s `resourceQuotas` field becomes the ResourceQuota `tenant-quota` in the tenant’s namespace. The CPU quota becomes `limits.cpu` as is and `requests.cpu` divided by the [[cozy.allocation-ratio|allocation ratio]] `cpuAllocationRatio`, 10 by default. Memory becomes `limits.memory` and an equal `requests.memory`, because its ratio is 1. Storage becomes `requests.storage`, and object counts such as `pods` and `services.loadbalancers` go over unchanged. Next to it the template puts a LimitRange that gives containers without values of their own default requests and limits, so that such pods pass the quota too.',
    ),
    quiz('check-ratio', 'cozy.q.c2-pool-ratio'),
    text(
      'pool',
      'Как только у тенанта появляется первый дочерний тенант, контроллер квот тенантов создаёт в его пространстве имён вторую квоту, `tenant-quota-allocated`. Это [[cozy.quota-pool|пул тенанта]], равный его квоте за вычетом квот дочерних тенантов. Kubernetes применяет самую строгую из квот пространства имён, поэтому собственные поды родителя ограничены пулом, а не всей квотой. У `vellum` квота 44\u00a0процессора, дочерним тенантам выдано 12, и пул составляет 32:',
      'As soon as a tenant has its first child tenant, the tenant quota controller creates a second quota in its namespace, `tenant-quota-allocated`. This is the [[cozy.quota-pool|tenant pool]]: its quota minus its child tenants’ quotas. Kubernetes applies the strictest of a namespace’s quotas, so the parent’s own pods are bounded by the pool, not by the whole quota. `vellum` has a quota of 44\u00a0CPUs, 12 went to its child tenants, and the pool is 32:',
    ),
    figure('pool-out', POOL),
    quiz('check-pool', 'cozy.q.c2-pool-size'),
    text(
      'counts',
      'Счётчики объектов работают так же, как ресурсы: ключ `services.loadbalancers: "0"` в квоте «Аналитики» запрещает команде балансировщики нагрузки. Приложение с внешним адресом при этом создаётся, а Service типа LoadBalancer отклоняет ResourceQuota, и ошибку показывает HelmRelease приложения:',
      'Object counts work the same way as resources: the key `services.loadbalancers: "0"` in the Analytics quota forbids the team to create load balancers. An application with an external address is still created, while the ResourceQuota refuses the LoadBalancer Service, and the application’s HelmRelease shows the error:',
    ),
    figure('lb', LB),
    quiz('check-lb', 'cozy.q.c2-pool-lb'),
    ...look(
      'levels',
      'cozy.x.c2-quota-levels',
      bi(
        'Модель показывает квоты двух уровней дерева «Веллума» — `vellum` с командами и клиентом и Nordline с его тенантом `dev`, — а третий ряд показывает заказ, который отправляет суперадминистратор Nordline. Синие части полосы выданы дочерним тенантам, жёлтая занята собственными подами тенанта, а строка под полосой показывает пул `tenant-quota-allocated`.',
        'The model shows the quotas of two levels of Vellum’s tree (`vellum` with its teams and customer, and Nordline with its `dev` tenant), and a third row shows an order sent by Nordline’s super-admin. The blue parts of a bar are given to child tenants, the yellow part is used by the tenant’s own pods, and the line under the bar shows the `tenant-quota-allocated` pool.',
      ),
      bi(
        'Нажмите «Проиграть», затем выберите заказ: тенант staging на 2 или на 5\u00a0процессоров. Посмотрите, при каком заказе cozystack-api откажет и какие три слагаемых назовёт. Займите пул собственными подами Nordline и повторите заказ на 2. В разделе «Сломать» уменьшите квоту Nordline до 1\u00a0процессора и попробуйте увеличить квоту `dev`.',
        'Press “Play”, then choose an order: a staging tenant of 2 or of 5\u00a0CPUs. See for which order cozystack-api refuses and which three terms it names. Fill the pool with Nordline’s own pods and repeat the order of 2. Under “Break it” cut Nordline’s quota to 1\u00a0CPU and try to raise the quota of `dev`.',
      ),
      bi('Сообщения модели совпадают с сообщениями Cozystack 1.8.0. В следующем уроке вы разберёте остальные места, где квота отказывает.', 'The model’s messages are those of Cozystack 1.8.0. In the next lesson you will go through the other places where the quota refuses.'),
    ),
    summary(
      'Квота тенанта становится ResourceQuota `tenant-quota`. Лимиты процессора переходят в неё как есть, запросы процессора делятся на коэффициент 10, у памяти лимиты и запросы равны, счётчики объектов переходят без изменений, а LimitRange даёт контейнерам значения по умолчанию. У тенанта с дочерними тенантами контроллер создаёт пул `tenant-quota-allocated`, равный квоте за вычетом их квот, и собственные поды тенанта ограничены этим пулом.',
      'A tenant’s quota becomes the ResourceQuota `tenant-quota`: CPU limits as is, CPU requests divided by a ratio of 10, memory as limits and equal requests, object counts unchanged, and a LimitRange gives containers default values. For a tenant with child tenants the controller creates the pool `tenant-quota-allocated`, equal to the quota minus the child tenants’ quotas, and the tenant’s own pods are bounded by this pool.',
    ),
  ],
};
