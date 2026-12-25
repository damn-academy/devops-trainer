// Lab c2.drain-vms «Освободить узел с машинами клиентов» (module 10, lesson
// lab-drain-vms). C2-DESIGN «Модуль 10»; goldens/1.8.0/stand-c2-2026-12-24/
// 05-vm-live-migration.txt (a migration ordered by hand) and
// stand-luks-2026-12-24/05-drain-quota-migration.txt (a drain whose
// migration the tenant quota holds).
//
// Start: the machines web of Nordline (u1.large, 8Gi) and jobs of the Orders
// team (u1.small) run on srv2; Nordline's quota is back to 6 CPU, 12Gi, so a
// second virt-launcher pod of web does not fit. The learner, the platform
// administrator, moves jobs by hand with a VirtualMachineInstanceMigration
// and shows the source and target nodes, drains srv2, finds the migration of
// web waiting with the condition migrationRejectedByResourceQuota, raises
// Nordline's quota within vellum's pool, sees the node empty with no machine
// restarted, and uncordons it. Wrong paths, told in `why`: deleting a
// virt-launcher pod and `drain --disable-eviction` stop the machine instead
// of moving it (KubeVirt v1.9.0 pod-eviction-admitter.go:152–162 is the only
// place that turns an eviction into a migration).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, LabSetup } from '../../../../engine/cozystack-kw/lab-types';
import { NORDLINE, NORDLINE_QUOTA, ORDERS, TREE, createIfMissing, json, patch, typedSince, untilAppReady } from './b-common';
import { quotaNumber } from '../../../../engine/cozystack-kw/facts-c2';

const ID = 'c2.drain-vms';
const WHO = 'platform-admin';
const NODE = 'srv2';
const OTHERS = ['srv1', 'srv3'];

/** The disk of the C0 lab vm (goldens/1.8.0/yaml/vm-disk-cirros.yaml) in a tenant; replicated volumes are shared, so the machines can migrate. */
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
const MACHINES: { ns: string; name: string; type: string }[] = [
  { ns: NORDLINE, name: 'web', type: 'u1.large' },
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
const RAISE = `kubectl patch tenants.apps.cozystack.io -n tenant-vellum nordline --type=merge -p '{"spec":{"resourceQuotas":{"memory":"20Gi"}}}'`;

const vmOf = (c: CozyFacts, ns: string, name: string) => (c.vms ?? []).find((v) => v.ns === ns && v.name === name);
const node = (c: CozyFacts, name: string) => c.nodes.find((n) => n.name === name);
const nordlineMemory = (c: CozyFacts) => quotaNumber('memory', (c.tenantTree ?? []).find((t) => t.namespace === NORDLINE)?.quota.memory ?? NORDLINE_QUOTA.memory);
const manualMove = (c: CozyFacts) => (c.migrations ?? []).find((m) => m.origin === 'manual' && m.phase === 'Succeeded' && m.sourceNode && m.targetNode && m.sourceNode !== m.targetNode);
const restarted = (c: CozyFacts) => MACHINES.filter((m) => vmOf(c, m.ns, m.name)?.interrupted).map((m) => m.name);

/** The machines run on srv2, each moved there with the other nodes cordoned, which the setup lifts again. */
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
    'Администратор серверов просит освободить узел `srv2` для работ. На нём работают машины Nordline и команды «Заказы». Вы перенесёте одну машину вручную, освободите узел, найдёте машину, которой не хватило квоты, договоритесь о временном увеличении квоты и откроете узел после работ, не перезапустив ни одной машины.',
    'The server administrator asks to free the node `srv2` for maintenance. Machines of Nordline and of the Orders team run on it. You will move one machine by hand, free the node, find the machine that lacked quota, agree on a temporary quota increase and open the node after the work, without restarting any machine.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: TREE,
  async setup(p) {
    const reached = new Set(p.reached);
    if (!reached.has('drained')) {
      // The cluster of module 9 and machines of other labs would hold Nordline's room: they go, and the learner is told.
      const gone: string[] = [];
      if (await json(p, 'kubernetes.apps.cozystack.io', '-n', NORDLINE, 'front')) {
        await p.kubectl(['delete', 'kubernetesnodes.apps.cozystack.io', '-n', NORDLINE, '--all', '--wait=false']);
        await p.kubectl(['delete', 'kubernetes.apps.cozystack.io', '-n', NORDLINE, 'front', '--wait=false']);
        gone.push('Kubernetes front');
      }
      for (const v of (await json(p, 'vminstances.apps.cozystack.io', '-n', NORDLINE))?.items ?? []) {
        if (v.metadata.name === 'web') continue;
        await p.kubectl(['delete', 'vminstances.apps.cozystack.io', '-n', NORDLINE, v.metadata.name, '--wait=false']);
        gone.push(`VMInstance ${v.metadata.name}`);
      }
      if (gone.length) p.notice(bi(`Подготовка удалила из тенанта Nordline то, что осталось от прошлых лабораторных: ${gone.join(', ')}.`, `The preparation deleted what earlier labs left in Nordline’s tenant: ${gone.join(', ')}.`));
      await p.until(bi('кластер front Nordline удалён', 'Nordline’s cluster front is deleted'), async () => !(await json(p, 'kubernetes.apps.cozystack.io', '-n', NORDLINE, 'front')), 600_000);
      // Nordline's quota of module 2: no room for a second launcher pod of web.
      await patch(p, ['tenants.apps.cozystack.io', '-n', 'tenant-vellum', 'nordline'], { spec: { resourceQuotas: NORDLINE_QUOTA } });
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
          'Посмотрите, где работают машины, командой `kubectl get vmi -A -o wide`: `vm-instance-web` Nordline и `vm-instance-jobs` команды «Заказы» на узле `' + NODE + '`. Перенесите машину `jobs` вручную, для этого создайте в `' + ORDERS + '` объект `VirtualMachineInstanceMigration` с `spec.vmiName: vm-instance-jobs`. Клиенты такой объект создать не могут, это действие платформенной команды. Когда миграция дойдёт до Succeeded, покажите, откуда и куда переехала машина, командой `' + WHERE + '`.',
          'See where the machines run with `kubectl get vmi -A -o wide`: Nordline’s `vm-instance-web` and the Orders team’s `vm-instance-jobs` are on the node `' + NODE + '`. Move the machine `jobs` by hand: create a `VirtualMachineInstanceMigration` object with `spec.vmiName: vm-instance-jobs` in `' + ORDERS + '`. Customers cannot create such an object; it is the platform team’s action. When the migration reaches Succeeded, show where the machine moved from and to with `' + WHERE + '`.',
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
          'Освободите узел командой `' + DRAIN + '`. Под virt-launcher машины не выселяется сразу: вебхук KubeVirt отказывает в выселении и вместо этого запускает перенос машины. Если drain закончится по таймауту, а машина осталась на узле, найдите её миграцию командой `' + VMIM_ALL + '` и прочитайте её условия. Решите, что нужно изменить, чтобы она прошла, не удаляя поды и не обходя выселение. В этой лабораторной договорённость с клиентом означает временное увеличение квоты Nordline в пределах пула `vellum`.',
          'Free the node with `' + DRAIN + '`. A machine’s virt-launcher pod is not evicted at once: KubeVirt’s webhook refuses the eviction and starts moving the machine instead. If the drain ends by timeout while a machine is still on the node, find its migration with `' + VMIM_ALL + '` and read its conditions. Decide what has to change for it to go through, without deleting pods and without going around the eviction. In this lab, agreeing with the customer means raising Nordline’s quota for a while within the pool of `vellum`.',
        ),
      ],
      goals: [
        {
          id: 'found',
          text: bi('Найдена машина, которая не переехала, и причина', 'You found the machine that did not move and why'),
          hint: bi('Наберите `' + VMIM_ALL + '` и найдите миграцию в фазе Pending с условием `migrationRejectedByResourceQuota`.', 'Type `' + VMIM_ALL + '` and find the migration in the Pending phase with the condition `migrationRejectedByResourceQuota`.'),
          // The condition goes once the target pod fits, so what the learner read is the evidence (the output names it).
          check: (f) => (f.c.migrations ?? []).some((m) => m.vmi === 'vm-instance-web' && m.origin === 'evacuation')
            && typedSince(f.c, f.since ?? 0, /\b(vmim|virtualmachineinstancemigrations?|events)\b|\bdescribe\b/, (o) => /migrationRejectedByResourceQuota|exceeded quota/.test(o) && o.includes('vm-instance-web')).length > 0,
        },
        {
          id: 'quota',
          text: bi('Квота Nordline временно увеличена в пределах пула vellum', 'Nordline’s quota is raised for a while within vellum’s pool'),
          hint: bi('Памяти в квоте должно хватить на второй под virt-launcher машины web, примерно ещё 8\u00a0ГиБ. Квоту дочернего тенанта меняет суперадминистратор vellum или платформенная команда.', 'The quota must have memory for a second virt-launcher pod of web, about 8\u00a0GiB more. The child tenant’s quota is changed by vellum’s super-admin or the platform team.'),
          answer: bi('Наберите `' + RAISE + '`.', 'Type `' + RAISE + '`.'),
          check: (f) => f.done.has('found') && nordlineMemory(f.c) >= quotaNumber('memory', '20Gi'),
          why: (f) => {
            const m = nordlineMemory(f.c);
            return m > quotaNumber('memory', NORDLINE_QUOTA.memory) && m < quotaNumber('memory', '20Gi') ? bi(`В квоте Nordline теперь ${m / 2 ** 30}Gi памяти, а второму поду машины web нужно ещё около 8Gi сверх того, что занято.`, `Nordline’s quota now has ${m / 2 ** 30}Gi of memory, while web’s second pod needs about 8Gi more than is used.`) : undefined;
          },
        },
        {
          id: 'drained',
          text: bi('Узел srv2 пуст, и ни одна машина не перезапускалась', 'The node srv2 is empty, and no machine restarted'),
          hint: bi('Когда квоты хватит, ждущая миграция сама дойдёт до Succeeded. Запустите drain ещё раз, чтобы он закончил работу.', 'Once the quota is enough, the waiting migration reaches Succeeded by itself. Run the drain again so that it finishes.'),
          check: (f) => node(f.c, NODE)?.unschedulable === true && MACHINES.every((m) => { const v = vmOf(f.c, m.ns, m.name); return !!v && v.ready && v.node !== NODE && !v.interrupted; })
            && !(f.c.vms ?? []).some((v) => v.node === NODE),
          why: (f) => {
            const r = restarted(f.c);
            return r.length ? bi(`Машина ${r.join(', ')} перезапустилась: её под virt-launcher удалили или выселили в обход вебхука (например, \`kubectl drain --disable-eviction\`), и KubeVirt не перенёс её, а остановил. Нажмите «Начать с чистой платформы», чтобы пройти шаг заново.`, `The machine ${r.join(', ')} restarted: its virt-launcher pod was deleted or evicted around the webhook (for example with \`kubectl drain --disable-eviction\`), so KubeVirt stopped it instead of moving it. Press “Start from a clean platform” to take the step again.`) : undefined;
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
          'Администратор серверов закончил работы. Откройте узел командой `kubectl uncordon ' + NODE + '`, чтобы скедулер снова ставил на него поды. Временно увеличенную квоту Nordline верните к прежним 12\u00a0ГиБ, когда клиенту она больше не нужна.',
          'The server administrator has finished. Open the node with `kubectl uncordon ' + NODE + '` so that the scheduler places pods on it again. Return Nordline’s temporarily raised quota to the former 12\u00a0GiB once the customer no longer needs it.',
        ),
      ],
      goals: [
        {
          id: 'uncordoned',
          text: bi('Узел srv2 снова открыт', 'The node srv2 is open again'),
          hint: bi('Узел открывает команда kubectl, обратная cordon.', 'The node is opened by the kubectl command that undoes cordon.'),
          check: (f) => f.done.has('drained') && node(f.c, NODE)?.unschedulable === false,
        },
      ],
    },
  ],
};
