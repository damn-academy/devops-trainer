// Concepts of module 3 «Квоты» of course C2: the allocation ratio, the tenant
// pool tenant-quota-allocated and the zero pool after a parent is shrunk.
// Checked on Cozystack 1.8.0 (stand-c2-2026-12-24/01; the tenant chart's
// quota template, cozy-lib resources, the tenant quota controller).

import type { Concept } from '../../../../core/types';
import { concept as c } from '../shared';

export const M3_CONCEPTS: Concept[] = [
  c('cozy.allocation-ratio', 'quota-pool', ['коэффициент распределения', 'allocation ratio'], [
    'Коэффициент распределения — значение `resources.cpuAllocationRatio` (по умолчанию 10), `memoryAllocationRatio` (1) или `ephemeralStorageAllocationRatio` (40) пакета платформы, на которое платформа делит лимит, чтобы получить запрос. Квота тенанта в 6\u00a0процессоров становится `limits.cpu: 6` и `requests.cpu: 600m`, а квота памяти переходит в запросы без изменений.',
    'An allocation ratio is the value `resources.cpuAllocationRatio` (10 by default), `memoryAllocationRatio` (1) or `ephemeralStorageAllocationRatio` (40) of the platform package by which the platform divides a limit to get a request. A tenant quota of 6\u00a0CPUs becomes `limits.cpu: 6` and `requests.cpu: 600m`, while a memory quota goes into requests unchanged.',
  ], { ru: ['коэффициента распределения', 'коэффициент'], en: ['allocation ratios', 'cpuAllocationRatio'] }),
  c('cozy.quota-pool', 'quota-pool', ['пул тенанта', 'tenant pool'], [
    'Пул тенанта — ResourceQuota `tenant-quota-allocated`, которую контроллер квот тенантов создаёт у тенанта с дочерними тенантами. Пул равен его квоте за вычетом их квот, но не бывает меньше нуля. Kubernetes применяет самую строгую квоту пространства имён, поэтому собственные поды тенанта ограничены пулом, а cozystack-api выдаёт новым дочерним тенантам только остаток пула за вычетом того, что заняли эти поды.',
    'A tenant pool is the ResourceQuota `tenant-quota-allocated` that the tenant quota controller creates for a tenant with child tenants: its quota minus its child tenants’ quotas, but not below zero. Kubernetes applies a namespace’s strictest quota, so the tenant’s own pods are bounded by the pool, and cozystack-api gives new child tenants only what is left of the pool after those pods.',
  ], { ru: ['пула тенанта', 'пул тенанта', 'пулом'], en: ['tenant-quota-allocated', 'pool'] }),
  c('cozy.zero-pool', 'shrink', ['нулевой пул', 'zero pool'], [
    'Нулевой пул — состояние тенанта, квоту которого уменьшили ниже суммы квот его дочерних тенантов. Платформа принимает такое изменение без ошибки, дочерние тенанты сохраняют свои квоты, `tenant-quota-allocated` показывает 0/0, а любое увеличение квоты дочернего тенанта и любой новый дочерний тенант отклоняются, пока родителю не вернут квоту, а собственные поды родителя при пересоздании получают отказ квоты.',
    'A zero pool is the state of a tenant whose quota was cut below the sum of its child tenants’ quotas. The platform accepts such a change without an error, the child tenants keep their quotas, `tenant-quota-allocated` shows 0/0, any raise of a child tenant’s quota or a new child tenant is refused until the parent gets its quota back, and the parent’s own pods are refused by the quota when they are recreated.',
  ]),
];
