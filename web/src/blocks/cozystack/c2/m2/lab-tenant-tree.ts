// Module 2, the lab lesson «Дерево для „Веллума“ и Nordline» (lab
// c2.tenant-tree, built by the lab task on the C2 engine): as super-admin of
// vellum (44 CPU, 100Gi, 600Gi, child orders) the learner creates analytics
// with a quota and no LoadBalancers and nordline with its own host, switches to
// Nordline's administrator to create dev, reads the size of vellum's pool and
// gets the refusal of an oversized staging (C2-DESIGN «Модуль 2»;
// stand-c2-2026-12-24/01).

import { bi } from '../../../../core/i18n';
import type { Lesson } from '../../../../core/types';
import { BLOCK, VERIFIED, after, figure, lab, S, src, text } from '../shared';

/** stand-c2-2026-12-24/01: the pool of c2rec after its three children; names and hosts replaced with the course's: c2rec → vellum, acme → nordline. */
const POOL = `$ kubectl get resourcequota -n tenant-vellum tenant-quota-allocated
NAME                     REQUEST                                                                                                  LIMIT
tenant-quota-allocated   requests.cpu: 200m/3200m, requests.memory: 328435456/81604378624, requests.storage: 356912201728/480Gi   limits.cpu: 1750m/32, limits.memory: 1673741824/76Gi`;

export const labTenantTree: Lesson = {
  id: `${BLOCK}.lab-tenant-tree`,
  block: BLOCK,
  title: bi('Лабораторная работа «Дерево для „Веллума“ и Nordline»', 'Lab: a tree for Vellum and Nordline'),
  summary: bi(
    'От имени суперадминистратора `vellum` вы создаёте тенант команды «Аналитика» без балансировщиков нагрузки и тенант клиента Nordline со своим хостом, а от имени суперадминистратора Nordline — его тенант `dev`, читаете пул `vellum` и получаете отказ, когда заказываете тенант с квотой больше остатка пула.',
    'As the `vellum` super-admin you create a tenant for the Analytics team without load balancers and a tenant for the customer Nordline with its own host, then, as Nordline’s super-admin, its `dev` tenant; you read the pool of `vellum` and get a refusal when you order a tenant with a quota larger than what is left of the pool.',
  ),
  introduces: [],
  uses: ['cozy.tenant', 'cozy.tenant-host', 'cozy.tenant-namespace', 'cozy.tenant-quota', 'cozy.hierarchical-quota', 'cozy.access-level'],
  tier: 'core',
  minutes: 40,
  verifiedVersion: VERIFIED,
  sources: src([S.tenantValues, S.tenantNamespace, S.quotaCheck]),
  sections: [
    text(
      'why',
      'Дерево тенантов строят один раз и потом долго им пользуются, поэтому первое дерево стоит собрать вручную и посмотреть, что платформа делает на каждом шаге: какие имена получают пространства имён, откуда берётся хост, что видит клиент и как родитель узнаёт, сколько у него осталось.',
      'A tenant tree is built once and kept for a long time, so the first tree is worth assembling by hand while watching what the platform does at each step: which names the namespaces get, where the host comes from, what the customer sees and how the parent learns how much it has left.',
      'hook',
    ),
    text(
      'what',
      'У тенанта `vellum` квота 44 процессора, 100 ГиБ памяти и 600 ГиБ хранилища, и в нём уже есть тенант `orders`. Вы работаете суперадминистратором `vellum`. Создайте тенант `analytics` с квотой, в которой запрещены балансировщики нагрузки (`services.loadbalancers: "0"`), и тенант `nordline` со своим хостом `nordline.example.net`. Затем переключитесь на роль суперадминистратора Nordline и создайте у него тенант `dev`. Вернитесь к своей роли, найдите пул `tenant-quota-allocated` тенанта `vellum` и впишите его размер по процессору. В конце от имени Nordline попробуйте создать тенант `staging` с квотой больше остатка и впишите остаток, который назовёт отказ.',
      'The `vellum` tenant has a quota of 44 CPUs, 100 GiB of memory and 600 GiB of storage, and it already holds the `orders` tenant. You work as the `vellum` super-admin. Create the tenant `analytics` with a quota that forbids load balancers (`services.loadbalancers: "0"`), and the tenant `nordline` with its own host `nordline.example.net`. Then switch to the role of Nordline’s super-admin and create its tenant `dev`. Go back to your role, find the `tenant-quota-allocated` pool of `vellum` and type its CPU size. Finally, as Nordline, try to create a tenant `staging` larger than what is left and type the remainder the refusal names.',
    ),
    lab('c2.tenant-tree'),
    ...after(
      text(
        'saw',
        'Если тенант `dev` получил пространство имён `tenant-vellum-dev`, а не `tenant-vellum-nordline-dev`, значит, вы создали его от своего имени в пространстве имён `tenant-vellum`: родителя задаёт пространство имён заказа. Пул `vellum` равен его квоте за вычетом квот дочерних тенантов. Когда `vellum` выдал дочерним тенантам 4, 2 и 6 процессоров, пул составил 44 − 12 = 32 процессора:',
        'If the `dev` tenant got the namespace `tenant-vellum-dev` instead of `tenant-vellum-nordline-dev`, you created it under your own name in the namespace `tenant-vellum`: the parent is set by the order’s namespace. The pool of `vellum` equals its quota minus its child tenants’ quotas. When `vellum` gave its child tenants 4, 2 and 6 CPUs, the pool came to 44 − 12 = 32 CPUs:',
        'review',
      ),
      figure('saw-pool', POOL),
      text(
        'saw-next',
        'Отказ `staging` пришёл от cozystack-api сразу, ещё до создания тенанта, и назвал три слагаемых: сколько разрешено родителю, сколько уже выдано другим дочерним тенантам и сколько занято его собственными подами. Этот расчёт подробно разбирает модуль 3, посвящённый квотам.',
        'The refusal of `staging` came from cozystack-api at once, before the tenant was created, and named three terms: how much the parent is allowed, how much is already given to other child tenants and how much its own pods take. Module 3, on quotas, explains this calculation in detail.',
        'review',
      ),
    ),
  ],
};
