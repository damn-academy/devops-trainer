// Lab c2.drain-vms «Освободить узел с машинами клиентов» (module 10, lesson
// lab-drain-vms). C2-DESIGN «Модуль 10»; goldens/1.8.0/stand-c2-2026-12-24/
// 05-vm-live-migration.txt (a migration ordered by hand) and
// stand-luks-2026-12-24/05-drain-quota-migration.txt (a drain whose
// migration the tenant quota holds).
//
// Start: the machines web of Nordline (u1.medium, 4Gi) and jobs of the Orders
// team (u1.small) run on srv2; Nordline's quota is back to 6 CPU, 12Gi, and
// with dev holding 4Gi its tenant-quota-allocated has 8Gi: the launcher pod of
// web (4342Mi) fits it, a second one next to it does not (persona p36 Ханна,
// 31.12.2026: with web as u1.large, 8438Mi, Nordline ran above its pool from
// the first minute and again after the quota went back). The learner, the platform
// administrator, moves jobs by hand with a VirtualMachineInstanceMigration
// and shows the source and target nodes, drains srv2, finds the migration of
// web waiting with the condition migrationRejectedByResourceQuota, raises
// Nordline's quota within vellum's pool, sees the node empty with no machine
// restarted, and uncordons it. Wrong paths, told in `why`: deleting a
// virt-launcher pod and `drain --disable-eviction` stop the machine instead
// of moving it (KubeVirt v1.9.0 pod-eviction-admitter.go:152–162 is the only
// place that turns an eviction into a migration).
// Review round 29.12.2026: the setup frees Nordline's namespace of what the
// labs before it left (they prepare their own state again), so web fits the
// quota of module 2 on the course platform (ПРА-1/1); before the drain the
// learner lists the machines of the node that cannot move (ЭКС/47); the quota
// goal judges the room the target pod really has, as the platform does
// (ФАК m8-10/12: a u1.large pod asks about 8.3Gi, golden stand-luks/05:109 asks
// 2316Mi for 2Gi of guest memory); after the work the temporary quota goes
// back to 12Gi (ПРА-5/2).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, LabSetup } from '../../../../engine/cozystack-kw/lab-types';
import { NORDLINE, NORDLINE_QUOTA, ORDERS, TREE, createIfMissing, json, patch, typedSince, untilAppReady } from './b-common';
import { quotaNumber } from '../../../../engine/cozystack-kw/facts-c2';
import { field, filled } from './field';
import { NORDLINE_DEV, TENANT_NORDLINE_DEV, clearLeftovers, cores, noticeCleared } from './vellum';

const ID = 'c2.drain-vms';
const WHO = 'platform-admin';
const NODE = 'srv2';
const OTHERS = ['srv1', 'srv3'];

/** The disk of the C0 lab vm (goldens/1.8.0/yaml/vm-disk-cirros.yaml) in a tenant; a VMDisk claim is ReadWriteMany Block, which only replicated serves (goldens/1.8.0/stand-c2-2026-12-30/12), so the machines can migrate. */
const disk = (ns: string, name: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: VMDisk
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  source:
    http:
      url: https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img
  storage: 1Gi
  storageClass: replicated
`;
const vm = (ns: string, name: string, type: string) => `apiVersion: apps.cozystack.io/v1alpha1
kind: VMInstance
metadata:
  name: ${name}
  namespace: ${ns}
spec:
  runStrategy: Always
  instanceType: ${type}
  instanceProfile: cirros
  disks:
  - name: ${name}
`;
/** Room for web and its restart onto srv2 (old and new launcher pods together) next to dev's 4Gi: tenant-quota-allocated is this less dev's share. */
const START_MEMORY = '24Gi';
/** The Orders team's quota in the tree of module 2 (b-common ORDERS_TENANT). */
const ORDERS_BASE = { cpu: '4', memory: '8Gi', storage: '40Gi' };
const MACHINES: { ns: string; name: string; type: string }[] = [
  { ns: NORDLINE, name: 'web', type: 'u1.medium' },
  { ns: ORDERS, name: 'jobs', type: 'u1.small' },
];

const MIGRATION = `apiVersion: kubevirt.io/v1
kind: VirtualMachineInstanceMigration
metadata: {name: jobs-move-1, namespace: ${ORDERS}}
spec:
  vmiName: vm-instance-jobs
`;
const WHERE = `kubectl get vmi -n ${ORDERS} vm-instance-jobs -o jsonpath='{.status.migrationState.sourceNode} -> {.status.migrationState.targetNode}{"\\n"}'`;
const DRAIN = `kubectl drain ${NODE} --ignore-daemonsets --delete-emptydir-data --timeout=120s`;
const VMIM_ALL = 'kubectl get vmim -A -o yaml';
const RAISE = `kubectl patch tenants.apps.cozystack.io -n tenant-vellum nordline --type=merge -p '{"spec":{"resourceQuotas":{"memory":"24Gi"}}}'`;

const vmOf = (c: CozyFacts, ns: string, name: string) => (c.vms ?? []).find((v) => v.ns === ns && v.name === name);
const node = (c: CozyFacts, name: string) => c.nodes.find((n) => n.name === name);
const nordlineMemory = (c: CozyFacts) => quotaNumber('memory', (c.tenantTree ?? []).find((t) => t.namespace === NORDLINE)?.quota.memory ?? NORDLINE_QUOTA.memory);
const manualMove = (c: CozyFacts) => (c.migrations ?? []).find((m) => m.origin === 'manual' && m.phase === 'Succeeded' && m.sourceNode && m.targetNode && m.sourceNode !== m.targetNode);
const restarted = (c: CozyFacts) => MACHINES.filter((m) => vmOf(c, m.ns, m.name)?.interrupted).map((m) => m.name);
/** The memory of web's virt-launcher pod: the guest's 4Gi and the launcher's overhead (2316Mi for 2Gi in stand-luks/05:109; the emulator adds 246Mi, kubevirt.ts). */
const WEB_POD = quotaNumber('memory', '4Gi') + quotaNumber('memory', '246Mi');
const nordline = (c: CozyFacts) => c.tenants.find((x) => x.namespace === NORDLINE);
/**
 * Free memory in Nordline's quota now, or undefined when the facts have no numbers. tenant-quota bounds both
 * requests.memory and limits.memory (cozy-lib.resources.flatten, packages/apps/tenant/templates/quota.yaml), so the
 * smaller remainder is the one a new pod meets. A tenant with a child also has tenant-quota-allocated, its quota less
 * what it gave the child (dev holds 4Gi of Nordline's), and the pod must fit that one too: at 20Gi the goal was
 * marked while that quota (16Gi) still refused the move, which passed only at 22Gi (review round 30.12.2026, Н-4).
 */
const room = (hard: Record<string, string> | null | undefined, used: Record<string, string> | undefined) => ['requests.memory', 'limits.memory'].flatMap((k) => {
  const h = hard?.[k];
  return h ? [quotaNumber('memory', h) - quotaNumber('memory', used?.[k] ?? '0')] : [];
});
const freeMemory = (c: CozyFacts) => {
  const t = nordline(c);
  const free = [...room(t?.quotaObject, t?.quotaUsed), ...room(t?.allocatedQuota, t?.allocatedUsed)];
  return t?.quotaUsed && free.length ? Math.min(...free) : undefined;
};
/** Free memory in tenant-quota and in tenant-quota-allocated apart, for the hint that names the one that refuses (p36 Ханна). */
const freeParts = (c: CozyFacts) => {
  const t = nordline(c);
  const min = (xs: number[]) => (xs.length ? Math.min(...xs) : undefined);
  return { quota: min(room(t?.quotaObject, t?.quotaUsed)), pool: min(room(t?.allocatedQuota, t?.allocatedUsed)) };
};
const webMoved = (c: CozyFacts) => (c.migrations ?? []).some((m) => m.vmi === 'vm-instance-web' && m.origin === 'evacuation' && m.phase === 'Succeeded');
const gib = (n: number) => (n / 2 ** 30).toFixed(1).replace(/\.0$/, '');
/**
 * The machines of the node read with their LIVE-MIGRATABLE column, before or after the drain: the output names the
 * node, or both machines that ran on it (after the drain they show on srv1 and srv3 with the same column). The
 * persona round of 29.12.2026 (p31, Arvid) drained first and answered later, and the goal never ticked although
 * the field said «Верно»: a goal reads what the learner saw, in any order.
 */
const listed = (c: CozyFacts, since: number) => typedSince(c, since, /\b(vmi|virtualmachineinstances?)\b/, (o) => /LIVE-MIGRATABLE/.test(o) && (o.includes(NODE) || MACHINES.every((m) => o.includes(`vm-instance-${m.name}`)))).length > 0;
/** Web's evacuation migrations: the drain created them, whether they still wait or went through. */
const webEvacuations = (c: CozyFacts) => (c.migrations ?? []).filter((m) => m.vmi === 'vm-instance-web' && m.origin === 'evacuation');
/**
 * The refusal read: a migration listing, an event listing or a describe whose output names the quota refusal and
 * points at web (its VMI, its migration or Nordline's namespace). A grep that keeps only some lines of the YAML
 * counts as long as one of them names web's side (persona round p31: `kubectl get vmim -A -o yaml | grep -n -A8 …`).
 * The condition goes once the target pod fits, and the FailedCreate events of the VMI keep the refusal after that.
 */
const refusalRead = (c: CozyFacts, since: number) => {
  const names = webEvacuations(c).map((m) => m.name);
  return typedSince(c, since, /\b(vmim|virtualmachineinstancemigrations?|events?|vmi|virtualmachineinstances?)\b|\bdescribe\b/, (o) => /migrationRejectedByResourceQuota|exceeded quota/.test(o)
    && (o.includes('vm-instance-web') || o.includes(NORDLINE) || names.some((n) => o.includes(n)))).length > 0;
};

/** How many machines on srv2 cannot move: none here, their disks are replicated (lesson node-maintenance). */
const STUCK_KEY = 'c2-drain-unmovable';
const UNMOVABLE = field(STUCK_KEY, bi(`Сколько машин на узле ${NODE} не может переехать живой миграцией?`, `How many machines on the node ${NODE} cannot live-migrate?`), {
  placeholder: '0',
  // Both machines have replicated disks (`disk` above), so every one of them can move.
  accept: (v) => /^(0|ноль|none|zero|no)$/i.test(v.trim()),
  right: bi('Столбец LIVE-MIGRATABLE у всех машин узла показывает True: их диски в классе `replicated` доступны с любого узла, и перезапуск никому не грозит. Машину с `False` пришлось бы согласовать с её владельцем до работ.', 'The LIVE-MIGRATABLE column shows True for every machine of the node: their disks in the `replicated` class are reachable from any node, and no one faces a restart. For a machine showing `False`, the downtime would have to be agreed with its owner before the work.'),
  wrong: bi(`Посмотрите на машины узла ${NODE} вместе со столбцом LIVE-MIGRATABLE и посчитайте те, у которых там не True.`, `Look at the machines of the node ${NODE} with the LIVE-MIGRATABLE column and count those where it is not True.`),
});

/** The machines run on srv2, each moved there with the other nodes cordoned, which the setup lifts again. */
/**
 * The child tenant stand of module 3 takes its share of the Orders team's quota (tenant-quota-allocated), and the
 * hand-made migration of jobs then waited with «the target pod exceeds the quota» (the course walk of 30.12.2026).
 * The Orders team keeps the room of the tree of module 2 next to its children: its quota grows by what the children
 * hold, as the platform team would agree within vellum's pool, and never shrinks.
 */
async function ordersRoom(p: LabSetup): Promise<void> {
  const children: Record<string, any>[] = (await json(p, 'tenants.apps.cozystack.io', '-n', ORDERS))?.items ?? [];
  if (!children.length) return;
  const q = (await json(p, 'tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'orders'))?.spec?.resourceQuotas ?? {};
  const sum = (k: 'cpu' | 'memory' | 'storage') => children.reduce((n, c) => n + (k === 'cpu' ? cores(c.spec?.resourceQuotas?.cpu ?? 0) : quotaNumber(k, String(c.spec?.resourceQuotas?.[k] ?? '0'))), 0);
  const want = {
    cpu: Math.max(cores(q.cpu ?? 0), cores(ORDERS_BASE.cpu) + sum('cpu')),
    memory: Math.max(quotaNumber('memory', String(q.memory ?? '0')), quotaNumber('memory', ORDERS_BASE.memory) + sum('memory')),
    storage: Math.max(quotaNumber('storage', String(q.storage ?? '0')), quotaNumber('storage', ORDERS_BASE.storage) + sum('storage')),
  };
  const gi = (bytes: number) => `${Math.ceil(bytes / 2 ** 30)}Gi`;
  await patch(p, ['tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'orders'], { spec: { resourceQuotas: { cpu: String(Math.ceil(want.cpu)), memory: gi(want.memory), storage: gi(want.storage) } } });
}

async function onNode(p: LabSetup): Promise<void> {
  const where = async (m: { ns: string; name: string }) => (await json(p, 'vmi', '-n', m.ns, `vm-instance-${m.name}`))?.status?.nodeName as string | undefined;
  const away: { ns: string; name: string }[] = [];
  for (const m of MACHINES) if ((await where(m)) !== NODE) away.push(m);
  if (!away.length) return;
  for (const n of OTHERS) await p.kubectl(['cordon', n]);
  try {
    for (const m of away) await p.kubectl(['delete', 'vmi', '-n', m.ns, `vm-instance-${m.name}`, '--ignore-not-found', '--wait=false']);
    await p.until(bi(`машины web и jobs запускаются на ${NODE}`, `the machines web and jobs start on ${NODE}`), async () => {
      for (const m of MACHINES) {
        const vmi = await json(p, 'vmi', '-n', m.ns, `vm-instance-${m.name}`);
        if (vmi?.status?.phase !== 'Running' || vmi.status.nodeName !== NODE) return false;
      }
      return true;
    }, 600_000);
  } finally {
    for (const n of OTHERS) await p.kubectl(['uncordon', n]);
  }
}

export const drainVmsLab: CozyLab = {
  id: ID,
  title: bi('Освободить узел с машинами клиентов', 'Free a node with customers’ machines'),
  intro: bi(
    'Администратор платформы просит освободить узел `srv2` для работ. На нём работают машины Nordline и команды «Заказы». Вы перенесёте одну машину вручную, до работ проверите, какие машины узла не смогут переехать, освободите узел, найдёте машину, которой не хватило квоты, договоритесь о временном увеличении квоты, а после работ откроете узел и вернёте квоту, не перезапустив ни одной машины.',
    'The platform administrator asks you to free the node `srv2` for maintenance. Machines of Nordline and of the Orders team run on it. You will move one machine by hand, check before the work which machines of the node will not be able to move, free the node, find the machine that lacked quota, agree on a temporary quota increase, and after the work uncordon the node and return the quota, without restarting any machine.',
  ),
  identity: WHO,
  panel: 'terminal',
  // Nordline's dev is part of the tree the learner built in module 2 and holds 4Gi of Nordline's memory, so a fresh
  // platform shows the same two quotas, tenant-quota and tenant-quota-allocated, as the course platform (Н-4).
  prepare: [...TREE, TENANT_NORDLINE_DEV],
  async setup(p) {
    const reached = new Set(p.reached);
    if (!reached.has('drained')) {
      // The cluster of module 9 and every application of the earlier labs take room in Nordline's namespace (the
      // database shop and the Redis cache of module 6, the disk legacy of module 3, NATS of module 5): with the quota of
      // module 2 the disk of web would not import (review round 29.12.2026, ПРА-1/1). In Orders only the team's
      // database stays next to jobs. Those labs order what they need again when they are opened.
      const mine = (name: string) => (kind: string, o: Record<string, any>) => (kind === 'VMInstance' || kind === 'VMDisk') && o.metadata.name === name;
      // Nordline's dev too: the copy of legacy that module 6 restores there would be moved onto srv2 with web and
      // jobs, and the drain would have a third machine to move (the course walk of 30.12.2026).
      noticeCleared(p, [
        ...await clearLeftovers(p, NORDLINE, mine('web')),
        ...await clearLeftovers(p, NORDLINE_DEV, () => false),
        ...await clearLeftovers(p, ORDERS, (kind, o) => mine('jobs')(kind, o) || (kind === 'Postgres' && o.metadata.name === 'orders')),
      ]);
      await ordersRoom(p);
      // web started before dev took its share: with dev holding 4Gi, tenant-quota-allocated of the quota of module 2
      // is 8Gi, and the launcher pod of web (about 8.3Gi) was refused by it, so the preparation waited for the
      // machines until it failed (review round 30.12.2026, ПРА-1/1; the walk found the 403 of tenant-quota-allocated).
      // The machines start with room, and Nordline's quota of module 2 comes back once they run on srv2: a quota
      // admits new pods only, so web keeps running, and a second launcher pod of web does not fit.
      await patch(p, ['tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'nordline'], { spec: { resourceQuotas: { ...NORDLINE_QUOTA, memory: START_MEMORY } } });
      await p.kubectl(['uncordon', NODE]);
      // The disks first: an order of a machine whose disk does not exist yet fails its first install (vm.yaml:143).
      for (const m of MACHINES) await createIfMissing(p, disk(m.ns, m.name));
      for (const m of MACHINES) await untilAppReady(p, 'vmdisks', m.name, m.ns, 600_000);
      for (const m of MACHINES) await createIfMissing(p, vm(m.ns, m.name, m.type));
      await p.until(bi('машины web и jobs запущены', 'the machines web and jobs are running'), async () => {
        for (const m of MACHINES) if ((await json(p, 'vmi', '-n', m.ns, `vm-instance-${m.name}`))?.status?.phase !== 'Running') return false;
        return true;
      }, 900_000);
      if (!reached.has('moved')) await onNode(p);
      await patch(p, ['tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'nordline'], { spec: { resourceQuotas: NORDLINE_QUOTA } });
      await p.until(bi('квота Nordline снова 12\u00a0ГиБ памяти', 'Nordline’s quota is 12\u00a0GiB of memory again'), async () =>
        quotaNumber('memory', String((await json(p, 'resourcequota', '-n', NORDLINE, 'tenant-quota'))?.spec?.hard?.['limits.memory'] ?? '0')) === quotaNumber('memory', NORDLINE_QUOTA.memory), 300_000);
    }
  },
  sample: {
    command: `kubectl get vmi -n tenant-c2rec-acme vm-instance-legacy -o jsonpath='{.status.migrationState.sourceNode} -> {.status.migrationState.targetNode}  completed={.status.migrationState.completed} mode={.status.migrationState.mode}{"\\n"}'`,
    output: 'ws3 -> ws1  completed=true mode=PreCopy',
  },
  parts: [
    {
      id: 'move',
      title: bi('Перенос вручную', 'A move by hand'),
      minutes: '0–8',
      body: [
        bi(
          'Посмотрите, где работают машины, командой `kubectl get vmi -A -o wide`: `vm-instance-web` Nordline и `vm-instance-jobs` команды «Заказы» на узле `' + NODE + '`. Перенесите машину `jobs` вручную: для этого создайте в `' + ORDERS + '` объект `VirtualMachineInstanceMigration` с `spec.vmiName: vm-instance-jobs`. Клиенты такой объект создать не могут, потому что это действие платформенной команды. Чтобы убедиться в этом, выберите в списке «Работать как» суперадминистратора Nordline (`ops@nordline.example.net`) и спросите `kubectl auth can-i create virtualmachineinstancemigrations -n ' + NORDLINE + '`: ответ будет `no`. Затем вернитесь к администратору кластера. Когда миграция дойдёт до Succeeded, покажите, откуда и куда переехала машина, командой `' + WHERE + '`.',
          'See where the machines run with `kubectl get vmi -A -o wide`: Nordline’s `vm-instance-web` and the Orders team’s `vm-instance-jobs` are on the node `' + NODE + '`. Move the machine `jobs` by hand: create a `VirtualMachineInstanceMigration` object with `spec.vmiName: vm-instance-jobs` in `' + ORDERS + '`. Customers cannot create such an object; it is the platform team’s action. To see it, pick Nordline’s super-admin (`ops@nordline.example.net`) in the “Act as” list and ask `kubectl auth can-i create virtualmachineinstancemigrations -n ' + NORDLINE + '`: the answer is `no`. Then switch back to the cluster administrator. When the migration reaches Succeeded, show where the machine moved from and to with `' + WHERE + '`.',
        ),
      ],
      goals: [
        {
          id: 'moved',
          text: bi('Машина перенесена вручную, показаны узлы до и после', 'A machine is moved by hand, and the nodes before and after are shown'),
          hint: bi('Создайте миграцию `kubectl apply -f -` с телом из `kind: VirtualMachineInstanceMigration` и `spec.vmiName: vm-instance-jobs`, затем наберите `' + WHERE + '`.', 'Create the migration with `kubectl apply -f -` and a body of `kind: VirtualMachineInstanceMigration` with `spec.vmiName: vm-instance-jobs`, then type `' + WHERE + '`.'),
          answer: bi('Наберите `kubectl apply -f -`, введите\n```\n' + MIGRATION + '```\nи нажмите Ctrl+D, затем `' + WHERE + '`.', 'Type `kubectl apply -f -`, enter\n```\n' + MIGRATION + '```\nand press Ctrl+D, then `' + WHERE + '`.'),
          check: (f) => {
            const m = manualMove(f.c);
            return !!m && typedSince(f.c, f.since ?? 0, /\b(vmi|virtualmachineinstances?|vmim|virtualmachineinstancemigrations?)\b/, (o) => o.includes(m.sourceNode) && o.includes(m.targetNode)).length > 0;
          },
          why: (f) => {
            const w = (f.c.migrations ?? []).find((m) => m.origin === 'manual' && m.conditions.includes('migrationRejectedByResourceQuota'));
            if (w) return bi(`Миграция ${w.name} ждёт в фазе ${w.phase}: поду назначения не хватает квоты тенанта. Начните с машины jobs, у команды «Заказы» место есть.`, `The migration ${w.name} waits in the ${w.phase} phase: the target pod lacks the tenant’s quota. Start with the machine jobs; the Orders team has room.`);
            const failed = (f.c.migrations ?? []).find((m) => m.origin === 'manual' && m.phase === 'Failed');
            if (failed) return bi(`Миграция ${failed.name} завершилась неудачей; события объекта покажет \`kubectl get events -n ${failed.ns} --field-selector involvedObject.name=${failed.name}\`.`, `The migration ${failed.name} failed; \`kubectl get events -n ${failed.ns} --field-selector involvedObject.name=${failed.name}\` shows the object’s events.`);
            return undefined;
          },
        },
      ],
    },
    {
      id: 'drain',
      title: bi('Освободить узел', 'Free the node'),
      minutes: '8–25',
      body: [
        bi(
          'До начала работ составьте список машин узла, которые не смогут переехать: их владельцев предупреждают заранее. Посмотрите машины узла `' + NODE + '` со столбцом LIVE-MIGRATABLE и ответьте в поле, сколько из них переехать не может.',
          'Before the work starts, list the machines of the node that will not be able to move: their owners are warned in advance. Look at the machines of the node `' + NODE + '` with the LIVE-MIGRATABLE column and answer in the field how many of them cannot move.',
        ),
        UNMOVABLE,
        bi(
          'Затем освободите узел командой `' + DRAIN + '`. Под virt-launcher машины не вытесняется сразу: проверка вытеснения KubeVirt отказывает drain и вместо этого запускает перенос машины. Если drain завершится по истечении времени ожидания, а машина осталась на узле, найдите её миграцию командой `' + VMIM_ALL + '` и прочитайте её условия. Решите, что нужно изменить, чтобы она прошла, не удаляя поды и не обходя вытеснение. В этой лабораторной договорённость с клиентом означает временное увеличение квоты Nordline в пределах пула `vellum`. Если отказ называет квоту `tenant-quota-allocated` с меньшим лимитом, чем квота Nordline, это не ошибка: у тенанта с дочерним тенантом есть вторая ResourceQuota, из которой вычтено то, что отдано дочернему тенанту `dev`, как объяснял модуль о квотах. Если drain к тому же печатает «Cannot evict pod as it would violate the pod’s disruption budget» для подов платформенных баз в `cozy-keycloak` или `cozy-seaweedfs`, это не машины клиентов: поды платформы ведёт администратор платформы, а цель этой лабораторной проверяет, что с узла ушли машины.',
          'Then free the node with `' + DRAIN + '`. A machine’s virt-launcher pod is not evicted at once: KubeVirt’s webhook refuses the eviction and starts moving the machine instead. If the drain ends by timeout while a machine is still on the node, find its migration with `' + VMIM_ALL + '` and read its conditions. Decide what has to change for it to go through, without deleting pods and without going around the eviction. In this lab, agreeing with the customer means raising Nordline’s quota for a while within the pool of `vellum`. If the refusal names the quota `tenant-quota-allocated` with a lower limit than Nordline’s quota, this is not an error: a tenant with a child tenant has a second ResourceQuota, which subtracts what was given to the child tenant `dev`, as the module on quotas explained. If the drain also prints “Cannot evict pod as it would violate the pod’s disruption budget” for pods of the platform’s databases in `cozy-keycloak` or `cozy-seaweedfs`, these are not customers’ machines: the platform administrator looks after the platform’s pods, and the goal of this lab checks that the machines have left the node.',
        ),
      ],
      goals: [
        {
          id: 'listed',
          text: bi('До освобождения узла найдены его машины, которые не могут переехать', 'Before the node is freed, its machines that cannot move are found'),
          hint: bi('Список машин с узлом и столбцом LIVE-MIGRATABLE даёт широкий вывод `kubectl get vmi`. Посмотрите его до первого drain.', 'The wide output of `kubectl get vmi` gives the machines with their node and the LIVE-MIGRATABLE column. Look at it before the first drain.'),
          check: (f) => filled(STUCK_KEY) && listed(f.c, f.since ?? 0),
          why: (f) => {
            const seen = listed(f.c, f.since ?? 0);
            if (filled(STUCK_KEY) && !seen) return bi('Ответ в поле верный, но цель отмечается по выводу, который вы видели сами: покажите машины узла со столбцом LIVE-MIGRATABLE.', 'The answer in the field is right, but the goal is marked by an output you saw yourself: show the node’s machines with the LIVE-MIGRATABLE column.');
            if (seen && !filled(STUCK_KEY)) return bi('Столбец LIVE-MIGRATABLE вы уже видели. Ответьте в поле шага, сколько машин узла не может переехать.', 'You have seen the LIVE-MIGRATABLE column already. Answer in the step’s field how many machines of the node cannot move.');
            return undefined;
          },
        },
        {
          id: 'found',
          text: bi('Найдена машина, которая не переехала, и причина', 'You found the machine that did not move and why'),
          hint: bi('Наберите `' + VMIM_ALL + '` и найдите миграцию в фазе Pending с условием `migrationRejectedByResourceQuota`.', 'Type `' + VMIM_ALL + '` and find the migration in the Pending phase with the condition `migrationRejectedByResourceQuota`.'),
          // The condition goes once the target pod fits, so what the learner read is the evidence (the output names it).
          check: (f) => webEvacuations(f.c).length > 0 && refusalRead(f.c, f.since ?? 0),
          why: (f) => (webEvacuations(f.c).some((m) => m.phase === 'Succeeded') && !refusalRead(f.c, f.since ?? 0)
            ? bi('Миграция машины web уже прошла, и её условие об отказе квоты исчезло. Отказ сохранили события FailedCreate машины в пространстве имён `' + NORDLINE + '`: прочтите их командой `kubectl get events`.', 'The migration of web has gone through, and its quota refusal condition is gone. The FailedCreate events of the machine in the namespace `' + NORDLINE + '` kept the refusal: read them with `kubectl get events`.')
            : undefined),
        },
        {
          id: 'quota',
          text: bi('Квота Nordline временно увеличена в пределах пула vellum', 'Nordline’s quota is raised for a while within vellum’s pool'),
          hint: bi('Свободной памяти в квоте должно хватить на весь второй под virt-launcher машины web: гостевые 4\u00a0ГиБ и накладные расходы самого virt-launcher. Сколько свободно сейчас, показывают обе ResourceQuota тенанта: `tenant-quota` и `tenant-quota-allocated`, из которой вычтено то, что отдано дочернему тенанту `dev`. Квоту дочернего тенанта меняет суперадминистратор vellum или платформенная команда.', 'The free memory in the quota must hold the whole second virt-launcher pod of web: the guest’s 4\u00a0GiB and the overhead of virt-launcher itself. Both ResourceQuotas of the tenant show how much is free now: `tenant-quota` and `tenant-quota-allocated`, which subtracts what was given to the child tenant `dev`. The child tenant’s quota is changed by vellum’s super-admin or the platform team.'),
          answer: bi('Наберите `' + RAISE + '`.', 'Type `' + RAISE + '`.'),
          // Judged by the room the target pod has, not by a fixed number: the migration went through, or the quota has
          // the whole pod free (ФАК m8-10/12).
          // Either order: web's evacuation went through, which a second launcher pod of 4342Mi does only after the
          // quota grew (tenant-quota-allocated holds 8Gi with web's 4342Mi in it), so the goal holds after the quota went back
          // to 12Gi too; or the quota is raised now with the whole pod free (persona round p31: the goal waited for
          // «found» and stayed unmarked once the quota was back).
          check: (f) => { const free = freeMemory(f.c); return webMoved(f.c) || (nordlineMemory(f.c) > quotaNumber('memory', NORDLINE_QUOTA.memory) && free !== undefined && free >= WEB_POD); },
          why: (f) => {
            const m = nordlineMemory(f.c), free = freeMemory(f.c);
            if (m <= quotaNumber('memory', NORDLINE_QUOTA.memory) || webMoved(f.c) || free === undefined || free >= WEB_POD) return undefined;
            // p36 Ханна: «из них свободно» read as free in the quota, while the room that refused was the pool, tenant-quota-allocated.
            const parts = freeParts(f.c);
            if (parts.pool !== undefined && parts.pool <= (parts.quota ?? Infinity)) return bi(`В квоте Nordline теперь ${gib(m)}\u00a0ГиБ памяти, но поду назначения отказывает вторая ResourceQuota, \`tenant-quota-allocated\`: из её лимита вычтена память, отданная дочернему тенанту \`dev\`, и в ней свободно только ${gib(parts.pool)}\u00a0ГиБ, а поду назначения машины web нужно около ${gib(WEB_POD)}\u00a0ГиБ.`, `Nordline’s quota now has ${gib(m)}\u00a0GiB of memory, but the target pod is refused by the second ResourceQuota, \`tenant-quota-allocated\`: the memory given to the child tenant \`dev\` is subtracted from its limit, and only ${gib(parts.pool)}\u00a0GiB is free in it, while the target pod of web needs about ${gib(WEB_POD)}\u00a0GiB.`);
            return bi(`В квоте Nordline теперь ${gib(m)}\u00a0ГиБ памяти, и в \`tenant-quota\` из них свободно ${gib(free)}\u00a0ГиБ, а поду назначения машины web нужно около ${gib(WEB_POD)}\u00a0ГиБ.`, `Nordline’s quota now has ${gib(m)}\u00a0GiB of memory, and ${gib(free)}\u00a0GiB of it is free in \`tenant-quota\`, while the target pod of web needs about ${gib(WEB_POD)}\u00a0GiB.`);
          },
        },
        {
          id: 'drained',
          text: bi('Узел srv2 пуст, и ни одна машина не перезапускалась', 'The node srv2 is empty, and no machine restarted'),
          hint: bi('Когда квоты хватит, ждущая миграция сама дойдёт до Succeeded. Запустите drain ещё раз, чтобы он закончил работу.', 'Once the quota is enough, the waiting migration reaches Succeeded by itself. Run the drain again so that it finishes.'),
          // The node is cordoned now, or web left it by the drain's evacuation: a node opened again before this goal was
          // checked still counts as freed (any order, persona round p31).
          check: (f) => (node(f.c, NODE)?.unschedulable === true || webMoved(f.c)) && MACHINES.every((m) => { const v = vmOf(f.c, m.ns, m.name); return !!v && v.ready && v.node !== NODE && !v.interrupted; })
            && !(f.c.vms ?? []).some((v) => v.node === NODE),
          why: (f) => {
            const r = restarted(f.c);
            if (!r.length) return undefined;
            const many = r.length > 1;
            return bi(many
              ? `Машины ${r.join(', ')} перезапустились: их поды virt-launcher удалили или вытеснили в обход проверки вытеснения (например, \`kubectl drain --disable-eviction\`), и KubeVirt не перенёс машины, а остановил. Нажмите «Начать с чистой платформы», чтобы пройти шаг заново.`
              : `Машина ${r[0]} перезапустилась: её под virt-launcher удалили или вытеснили в обход проверки вытеснения (например, \`kubectl drain --disable-eviction\`), и KubeVirt не перенёс её, а остановил. Нажмите «Начать с чистой платформы», чтобы пройти шаг заново.`, many
              ? `The machines ${r.join(', ')} restarted: their virt-launcher pods were deleted or evicted around the webhook (for example with \`kubectl drain --disable-eviction\`), so KubeVirt stopped them instead of moving them. Press “Start from a clean platform” to take the step again.`
              : `The machine ${r[0]} restarted: its virt-launcher pod was deleted or evicted around the webhook (for example with \`kubectl drain --disable-eviction\`), so KubeVirt stopped it instead of moving it. Press “Start from a clean platform” to take the step again.`);
          },
        },
      ],
    },
    {
      id: 'after',
      title: bi('После работ', 'After the work'),
      minutes: '25–30',
      body: [
        bi(
          'Администратор платформы закончил работы. Верните узел в работу, чтобы скедулер снова ставил на него поды, и снимите временное увеличение квоты Nordline: клиент согласился на него только на время работ, и прежде в квоте было 12\u00a0ГиБ памяти. После этого в `tenant-quota-allocated` снова хватит места только на один под машины web, поэтому следующий перенос этой машины потребует такой же договорённости с клиентом.',
          'The platform administrator has finished. Put the node back into service, so that the scheduler places pods on it again, and lift the temporary increase of Nordline’s quota: the customer agreed to it only for the time of the work, and the quota had 12\u00a0GiB of memory before. After that `tenant-quota-allocated` again has room for only one pod of web, so the next move of this machine needs the same agreement with the customer.',
        ),
      ],
      goals: [
        {
          id: 'uncordoned',
          text: bi('Узел srv2 снова открыт', 'The node srv2 is open again'),
          hint: bi('Узел снова открывает команда kubectl, которая отменяет действие `cordon`.', 'The node is opened again by the kubectl command that undoes `cordon`.'),
          check: (f) => (f.done.has('drained') || webMoved(f.c)) && node(f.c, NODE)?.unschedulable === false,
        },
        {
          id: 'quota-back',
          text: bi('Квота Nordline снова 12\u00a0ГиБ памяти', 'Nordline’s quota is back to 12\u00a0GiB of memory'),
          hint: bi('Квоту меняют тем же способом, каким её увеличивали, и пишут прежнее значение.', 'The quota is changed the same way it was raised, with the former value.'),
          check: (f) => (f.done.has('drained') || webMoved(f.c)) && nordlineMemory(f.c) <= quotaNumber('memory', NORDLINE_QUOTA.memory),
        },
      ],
    },
  ],
};
