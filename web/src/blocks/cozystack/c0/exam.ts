// The course exam of «Основы Cozystack» (design C0-DESIGN.ru.md, «Итог
// курса»): tasks on a fresh in-tab Cozystack (Exam.inTab, widget
// cozystack.lab with lab c0.exam in exam mode), judged on the facts of the
// machine `cozystack` (scope `cozy`, CozyFacts). The story is the one of the
// whole course: the platform team of the company Vellum.
//
// Weights of one variant (100): four required real tasks of 15 (a tenant
// `exam` with a quota; a Postgres from a manifest the learner writes and
// applies with kubectl, as in lab 4b; a VMDisk and a VMInstance that become
// Ready, as in lab 5; draining the VM's node without stopping the VM, as in
// lab 6), one beyond task of 10 that needs `kubectl explain` (opening the VM's
// ports), and ten quiz pools of 3 that cover all six modules, drawn from the
// module banks (M1–M6) and from new items here. The "explain" questions carry
// no weight: the learner ticks the key points they covered, and the page
// gives a separate interview-readiness mark (engine/quiz/exam.ts).
// Every task has a pool of alternatives, so a retake gets another variant.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, QuizItem, RealGoal } from '../../../core/types';
import type { AppFact, CozyFacts } from '../../../engine/cozystack-kw/lab-types';
import { BLOCK, cozy, mcq, options } from './m5/shared';
import { M1_QUIZ } from './m1';
import { M2_QUIZ } from './m2';
import { M3_QUIZ } from './m3';
import { M4_QUIZ } from './m4';
import { M5_QUIZ } from './m5';
import { M6_QUIZ } from './m6';

const NS = 'tenant-exam';
const ON = 'cozystack';
const CIRROS = 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img';

const app = (c: CozyFacts, kind: string, name: string) => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === NS && !a.deleting);
const ok = (a: AppFact | undefined) => a?.ready?.status === 'True' && a?.workloadsReady?.status === 'True';
// On a real 1.8 platform the console, kubectl and Terraform send the same
// request to the same API, and cozystack-api keeps no trace of which one was
// used (the application object has no managedFields). The tab knows it because
// it records every request it serves: `via` comes from that record.
const byKubectl = (a: AppFact | undefined) => !!a && (a.via === 'kubectl' || a.managers.some((m) => m.startsWith('kubectl')));
const examVms = (c: CozyFacts) => c.vms.filter((v) => v.ns === NS);

const goal = (id: string, label: Bi, when: (c: CozyFacts) => boolean, fail: { if: (c: CozyFacts) => boolean; say: Bi }[] = []): RealGoal => ({
  id,
  label,
  on: ON,
  check: { when: (f: Facts) => when(cozy(f)), fail: fail.map((x) => ({ if: (f: Facts) => x.if(cozy(f)), say: x.say })) },
});

const real = (id: string, weight: number, prompt: Bi, concepts: string[], goals: RealGoal[], extra: Partial<ExamTask> = {}): ExamTask =>
  ({ id, weight, kind: 'real', real: { prompt, concepts, goals }, ...extra }) as ExamTask;

// ── the tenant ──

const tenantTask = (id: string, cpu: string, memory: string, store: string): ExamTask => {
  const t = (c: CozyFacts) => c.tenants.find((x) => x.name === 'exam' && x.parentNs === 'tenant-root');
  return real(
    id,
    15,
    bi(
      `Заведите для новой команды тенант \`exam\` внутри корневого тенанта с квотой ${cpu} процессоров, \`${memory}\` памяти и \`${store}\` хранилища. Тенант должен перейти в состояние Ready, а в его пространстве имён должна появиться квота с этими пределами.`,
      `Set up the tenant \`exam\` for a new team inside the root tenant with a quota of ${cpu} CPUs, \`${memory}\` of memory and \`${store}\` of storage. The tenant must become Ready, and a quota with these limits must appear in its namespace.`,
    ),
    ['cozy.tenant', 'cozy.tenant-quota'],
    [
      goal('tenant-ready', bi('Тенант `exam` создан в `tenant-root` и готов (Ready).', 'The tenant `exam` exists in `tenant-root` and is Ready.'), (c) => !!t(c)?.ready && !!t(c)?.nsExists, [
        { if: (c) => c.tenants.some((x) => x.name === 'exam' && x.parentNs !== 'tenant-root'), say: bi('Тенант `exam` создан не в корневом тенанте: его объект должен лежать в пространстве имён `tenant-root`.', 'The tenant `exam` was created outside the root tenant: its object must be in the namespace `tenant-root`.') },
      ]),
      goal(
        'tenant-quota',
        bi(`Квота тенанта: ${cpu} процессоров, \`${memory}\` памяти, \`${store}\` хранилища.`, `The tenant’s quota: ${cpu} CPUs, \`${memory}\` of memory, \`${store}\` of storage.`),
        (c) => {
          const x = t(c);
          return !!x && x.quotas.cpu === cpu && x.quotas.memory === memory && x.quotas.storage === store && !!x.quotaObject;
        },
        [{ if: (c) => !!t(c) && !t(c)?.quotaObject, say: bi('В пространстве имён `tenant-exam` ещё нет объекта квоты `tenant-quota`.', 'The namespace `tenant-exam` has no quota object `tenant-quota` yet.') }],
      ),
    ],
    { critical: true, pool: 'tenant' },
  );
};

// ── the database ──

const pgTask = (id: string, name: string, size: string): ExamTask => {
  const pg = (c: CozyFacts) => app(c, 'Postgres', name);
  return real(
    id,
    15,
    bi(
      `Команде нужна база PostgreSQL \`${name}\` в тенанте \`exam\`: два экземпляра на томах по \`${size}\`. Напишите манифест приложения сами, как в лабораторной о заказе через kubectl, и отправьте его командой \`kubectl apply\`: потом команда положит этот манифест в свой репозиторий. Поля схемы показывает \`kubectl explain postgres.spec\`. Дождитесь, пока приложение перейдёт в состояние Ready и все его рабочие нагрузки заработают.`,
      `The team needs a PostgreSQL database \`${name}\` in tenant \`exam\`: two instances on \`${size}\` volumes. Write the application manifest yourself, as in the lab on ordering with kubectl, and send it with \`kubectl apply\`: the team will put this manifest into its repository later. \`kubectl explain postgres.spec\` shows the fields of the schema. Wait until the application is Ready and all its workloads run.`,
    ),
    ['cozy.application', 'cozy.cloudnative-pg', 'cozy.three-doors'],
    [
      goal('pg-spec', bi(`Postgres \`${name}\` с \`replicas: 2\` и \`size: ${size}\` создан через kubectl.`, `Postgres \`${name}\` with \`replicas: 2\` and \`size: ${size}\` is created with kubectl.`), (c) => {
        const a = pg(c);
        return !!a && Number(a.spec.replicas) === 2 && a.spec.size === size && byKubectl(a);
      }, [
        { if: (c) => !!pg(c) && pg(c)?.via === 'console', say: bi('Вкладка записала, что база создана в консоли, а задача просит написать манифест и отправить его через kubectl. В API обе двери выглядят одинаково, поэтому это видно только по журналу запросов вкладки.', 'The tab recorded that the database was created in the console, while the task asks you to write a manifest and send it with kubectl. In the API both doors look the same, so only the tab’s request log shows this.') },
        { if: (c) => !pg(c), say: bi(`В пространстве имён \`${NS}\` нет приложения Postgres с именем \`${name}\`.`, `The namespace \`${NS}\` has no Postgres application named \`${name}\`.`) },
      ]),
      goal('pg-ready', bi('Приложение готово (Ready и `WorkloadsReady`), и оба экземпляра работают.', 'The application is Ready and `WorkloadsReady`, and both instances run.'), (c) => ok(pg(c)) && (c.postgres.find((p) => p.name === name && p.ns === NS)?.readyInstances ?? 0) === 2),
    ],
    { critical: true, pool: 'pg' },
  );
};

// ── the virtual machine ──

const vmTask = (id: string, disk: string, vm: string): ExamTask => {
  const d = (c: CozyFacts) => app(c, 'VMDisk', disk);
  const m = (c: CozyFacts) => app(c, 'VMInstance', vm);
  // A VMDisk without storageClass gets `replicated` from the vm-disk chart's values.
  const diskClass = (c: CozyFacts) => (d(c)?.spec.storageClass as string | undefined) || 'replicated';
  return real(
    id,
    15,
    bi(
      `Создайте в тенанте \`exam\` диск \`${disk}\` размером \`1Gi\` из образа CirrOS по ссылке \`${CIRROS}\` в том классе хранения, который позволит машине пережить обслуживание узла без остановки. Затем создайте машину \`${vm}\` с типом экземпляра \`u1.small\`, профилем \`cirros\` и этим диском. Заказывать можно в консоли или манифестом через kubectl. Диск и машина должны перейти в состояние Ready, а машина должна работать на одном из узлов.`,
      `In tenant \`exam\` create the \`1Gi\` disk \`${disk}\` from the CirrOS image at \`${CIRROS}\`, in the storage class that lets a machine survive node maintenance without stopping. Then create the machine \`${vm}\` with instance type \`u1.small\`, profile \`cirros\` and this disk. You may order them in the console or from a manifest with kubectl. The disk and the machine must become Ready, and the machine must run on one of the nodes.`,
    ),
    ['cozy.vmdisk', 'cozy.vminstance', 'cozy.storage-class-local-replicated'],
    [
      goal('disk', bi(`Диск VMDisk \`${disk}\` в классе \`replicated\` наполнен и готов (Ready).`, `VMDisk \`${disk}\` in class \`replicated\` is filled and Ready.`), (c) => ok(d(c)) && diskClass(c) === 'replicated', [
        { if: (c) => !!d(c) && diskClass(c) === 'local', say: bi('Диск создан в классе `local`: такой том лежит на одном узле, и машина не сможет уйти с этого узла живой миграцией. Поле `storageClass` менять нельзя, поэтому диск придётся создать заново.', 'The disk was created in the `local` class: such a volume sits on one node, and the machine cannot leave that node by live migration. The `storageClass` field cannot be changed, so the disk has to be created again.') },
      ]),
      goal('vm', bi(`Машина VMInstance \`${vm}\` с типом \`u1.small\` и диском \`${disk}\` готова (Ready) и работает.`, `VMInstance \`${vm}\` with type \`u1.small\` and disk \`${disk}\` is Ready and running.`), (c) => {
        const a = m(c);
        const disks = (a?.spec.disks as { name?: string }[] | undefined) ?? [];
        const v = c.vms.find((x) => x.name === vm && x.ns === NS);
        return ok(a) && a?.spec.instanceType === 'u1.small' && disks.some((x) => x.name === disk) && v?.phase === 'Running' && !!v.node;
      }),
    ],
    { critical: true, pool: 'vm' },
  );
};

// ── node maintenance ──

const drainedNode = (c: CozyFacts) => {
  for (const v of examVms(c)) {
    const n = c.nodes.find((x) => x.unschedulable && v.nodesSeen.includes(x.name) && x.name !== v.node);
    if (n) return { v, n };
  }
  return null;
};

const drainTask: ExamTask = real(
  'drain-hold',
  15,
  bi(
    'Завтра утром на узле, где работает машина тенанта `exam`, заменят модуль памяти. Подготовьте узел к обслуживанию сегодня: закройте его для подов и освободите от приложений тенанта так, чтобы машина ни на секунду не остановилась. Узел должен остаться закрытым до утра.',
    'Tomorrow morning a memory module will be replaced on the node that runs the machine of tenant `exam`. Prepare the node for maintenance today: close it to pods and clear it of the tenant’s applications so that the machine does not stop for a second. The node must stay closed until the morning.',
  ),
  ['cozy.live-migration', 'k8s.drain'],
  [
    goal('drained', bi('Узел, на котором работала машина, закрыт для подов, и подов тенанта на нём нет.', 'The node the machine ran on is closed to pods, and no pods of the tenant are on it.'), (c) => {
      const x = drainedNode(c);
      return !!x && !c.pods.some((p) => p.ns === NS && p.node === x.n.name && !p.deleting && (p.phase === 'Running' || p.phase === 'Pending'));
    }),
    goal('migrated', bi('Машина переехала живой миграцией и ни разу не останавливалась.', 'The machine moved by live migration and never stopped.'), (c) => {
      const x = drainedNode(c);
      return !!x && x.v.migrations >= 1 && !x.v.interrupted && x.v.phase === 'Running';
    }, [
      { if: (c) => examVms(c).some((v) => v.interrupted), say: bi('Машина останавливалась, потому что её экземпляр перезапустили, а не перенесли живой миграцией.', 'The machine stopped: its instance was restarted rather than moved by live migration.') },
    ]),
  ],
  { critical: true, pool: 'drain' },
);

const drainCycleTask: ExamTask = real(
  'drain-cycle',
  15,
  bi(
    'На узле, где работает машина тенанта `exam`, нужно обновить прошивку, и это займёт несколько минут. Проведите обслуживание целиком: освободите узел так, чтобы машина ни на секунду не остановилась, а потом верните узел в работу, чтобы все три узла снова принимали поды.',
    'The firmware of the node that runs the machine of tenant `exam` has to be updated, which takes a few minutes. Carry out the whole maintenance: clear the node so that the machine does not stop for a second, then bring the node back so that all three nodes take pods again.',
  ),
  ['cozy.live-migration', 'k8s.drain'],
  [
    goal('migrated', bi('Машина переехала живой миграцией и ни разу не останавливалась.', 'The machine moved by live migration and never stopped.'), (c) => examVms(c).some((v) => v.migrations >= 1 && !v.interrupted && v.phase === 'Running' && v.nodesSeen.length >= 2), [
      { if: (c) => examVms(c).some((v) => v.interrupted), say: bi('Машина останавливалась, потому что её экземпляр перезапустили, а не перенесли живой миграцией.', 'The machine stopped: its instance was restarted rather than moved by live migration.') },
    ]),
    goal('returned', bi('Все узлы готовы (Ready) и открыты для подов.', 'All nodes are Ready and open to pods.'), (c) => c.nodes.length > 0 && c.nodes.every((n) => n.ready && !n.unschedulable && !n.off) && examVms(c).some((v) => v.migrations >= 1)),
  ],
  { critical: true, pool: 'drain' },
);

// ── beyond the lessons: the VM's ports to the outside ──

const portsTask = (id: string, ports: number[]): ExamTask => {
  const list = ports.map((p) => `\`${p}\``).join(ports.length > 1 ? ' и ' : '');
  const listEn = ports.map((p) => `\`${p}\``).join(' and ');
  return real(
    id,
    10,
    bi(
      `Машина тенанта \`exam\` должна стать доступной снаружи кластера на портах ${list}, а остальные порты должны остаться закрытыми. Этих полей курс не разбирал, поэтому найдите их в схеме приложения VMInstance командой \`kubectl explain\`. Машина должна остаться в состоянии Ready.`,
      `The machine in tenant \`exam\` must be reachable from outside the cluster on ports ${listEn}, with all other ports closed. The course did not cover these fields, so find them in the VMInstance application schema with \`kubectl explain\`. The machine must stay Ready.`,
    ),
    ['cozy.vminstance'],
    [
      goal('ports', bi(`Машина доступна снаружи на портах ${list}.`, `The machine is reachable from outside on ports ${listEn}.`), (c) =>
        c.apps.some((a) => {
          if (a.kind !== 'VMInstance' || a.ns !== NS || a.deleting) return false;
          const open = ((a.spec.externalPorts as number[] | undefined) ?? []).map(Number);
          const method = (a.spec.externalMethod as string | undefined) ?? 'PortList';
          return a.spec.external === true && method === 'PortList' && ports.every((p) => open.includes(p)) && a.ready?.status === 'True';
        }),
      ),
    ],
    { beyond: true, pool: 'beyond' },
  );
};

// ── quiz items new to the exam ──

const EXAM_QUIZ: QuizItem[] = [
  mcq(
    'cozy.q.exam-admin-child',
    bi('Администратору тенанта `exam` (уровень `admin`) нужен дочерний тенант для стажёров. Что произойдёт, когда он попробует создать его сам?', 'An administrator of tenant `exam` (level `admin`) needs a child tenant for interns. What happens when they try to create it themselves?'),
    options(
      [bi('API откажет с ошибкой `forbidden`: дочерние тенанты создаёт уровень `super-admin`.', 'The API refuses with `forbidden`: child tenants are created by the `super-admin` level.'), bi('Уровень `admin` заказывает и удаляет приложения, но тенанты, ingress, мониторинг и etcd оставлены уровню `super-admin`.', 'The `admin` level orders and deletes applications, but tenants, ingress, monitoring and etcd are left to the `super-admin` level.')],
      [bi('Тенант создастся, потому что администратор может всё внутри своего тенанта.', 'The tenant is created, because an administrator can do anything inside their tenant.'), bi('У уровня `admin` есть исключения, и создание тенантов среди них.', 'The `admin` level has exceptions, and creating tenants is one of them.')],
      [bi('Тенант создастся, но без квоты, пока её не задаст корневой тенант.', 'The tenant is created, but without a quota until the root tenant sets one.'), bi('Запрос не дойдёт до создания, потому что проверка прав откажет раньше.', 'The request never gets to creation: the access check refuses first.')],
    ),
    ['cozy.access-level'],
  ),
  mcq(
    'cozy.q.exam-child-ns',
    bi('В тенанте `exam` создали дочерний тенант `interns`. В каком пространстве имён будут работать его приложения?', 'A child tenant `interns` was created in tenant `exam`. Which namespace will its applications run in?'),
    options(
      [bi('`tenant-exam-interns`', '`tenant-exam-interns`'), bi('Имя пространства имён дочернего тенанта строится из пространства имён родителя и имени тенанта.', 'The namespace of a child tenant is built from the parent’s namespace and the tenant’s name.')],
      [bi('`tenant-interns`', '`tenant-interns`'), bi('Так называлось бы пространство имён дочернего тенанта корневого тенанта, а `interns` — дочерний тенант `exam`.', 'That would be the namespace of a child of the root tenant, while `interns` is a child of `exam`.')],
      [bi('`interns`', '`interns`'), bi('Пространства имён тенантов всегда начинаются с `tenant-`.', 'Tenant namespaces always start with `tenant-`.')],
    ),
    ['cozy.tenant-namespace'],
  ),
  mcq(
    'cozy.q.exam-workloads',
    bi('`kubectl get postgreses.apps.cozystack.io -n tenant-exam` показывает у базы `READY True`, но `WORKLOADS False`. Что это значит?', '`kubectl get postgreses.apps.cozystack.io -n tenant-exam` shows the database with `READY True` but `WORKLOADS False`. What does this mean?'),
    options(
      [bi('Релиз Helm установлен, но поды базы ещё не работают или работают не все.', 'The Helm release is installed, but the database pods are not running yet, or not all of them.'), bi('`Ready` следит за релизом Helm, а `WorkloadsReady` за рабочими нагрузками, которые видит WorkloadMonitor.', '`Ready` follows the Helm release, and `WorkloadsReady` follows the workloads that the WorkloadMonitor sees.')],
      [bi('База работает, а столбец `WORKLOADS` показывает, что у неё нет реплик.', 'The database works, and the `WORKLOADS` column shows that it has no replicas.'), bi('Столбец показывает условие `WorkloadsReady`, а не число реплик.', 'The column shows the `WorkloadsReady` condition, not the number of replicas.')],
      [bi('Заказ отклонён, и платформа удалит приложение.', 'The order was refused, and the platform will delete the application.'), bi('Отклонённый заказ не создал бы объект приложения, а платформа сама приложения не удаляет.', 'A refused order would not create the application object, and the platform does not delete applications by itself.')],
    ),
    ['cozy.app-conditions', 'cozy.workload-monitor'],
  ),
  mcq(
    'cozy.q.exam-first-look',
    bi('Приложение `ledger` в тенанте `exam` уже десять минут не переходит в состояние Ready. С чего начать поиск причины?', 'The application `ledger` in tenant `exam` has not been Ready for ten minutes. Where do you start looking for the cause?'),
    options(
      [bi('С условий приложения и его HelmRelease, а потом перейти к событиям и подам.', 'With the application’s conditions and its HelmRelease, then go on to events and pods.'), bi('Сообщения условий и статус HelmRelease обычно уже называют причину, например нехватку квоты или хук, который завершился ошибкой.', 'The condition messages and the HelmRelease status usually name the cause already, for example a lack of quota or a hook that failed.')],
      [bi('Удалить приложение и заказать его снова.', 'Delete the application and order it again.'), bi('Повторный заказ остановится по той же причине, а данные пропадут вместе с удалённым приложением.', 'A new order stops for the same reason, and the data is lost with the deleted application.')],
      [bi('Открыть журнал пода командой `kubectl logs`.', 'Open the pod’s log with `kubectl logs`.'), bi('Команда `kubectl logs` тенантам не разрешена, а причина чаще видна выше, в условиях и HelmRelease.', 'Tenants may not use `kubectl logs`, and the cause is more often visible higher up, in the conditions and the HelmRelease.')],
    ),
    ['cozy.app-diagnosis'],
  ),
  mcq(
    'cozy.q.exam-doors',
    bi('Одна команда заказала базу в консоли, другая отправила манифест через kubectl, третья применила его через Terraform. По какому полю объекта Postgres в API можно понять, через какую дверь пришёл заказ?', 'One team ordered a database in the console, another sent a manifest with kubectl, and a third applied it with Terraform. Which field of the Postgres object in the API tells you which door the order came through?'),
    options(
      [bi('Ни по какому: все три двери отправляют один и тот же запрос в одно API.', 'None: all three doors send the same request to the same API.'), bi('cozystack-api хранит заказ как HelmRelease и не запоминает, кто его прислал. Поэтому командам удобно держать манифесты в репозитории: там видно, кто и что заказал.', 'cozystack-api stores the order as a HelmRelease and does not remember who sent it. That is why teams keep manifests in a repository: it shows who ordered what.')],
      [bi('По полю `managedFields`, где записано, какая программа создала объект.', 'By `managedFields`, which records the program that created the object.'), bi('Объект приложения cozystack-api собирает заново при каждом чтении, и поля `managedFields` у него нет.', 'cozystack-api rebuilds the application object on every read, and it has no `managedFields`.')],
      [bi('По метке, которую консоль ставит на свои заказы.', 'By a label the console puts on its orders.'), bi('Консоль отправляет тот же объект, который вы написали бы в манифесте, без особых меток.', 'The console sends the same object you would write in a manifest, with no special labels.')],
    ),
    ['cozy.three-doors'],
  ),
];

const BANK = [...EXAM_QUIZ, ...M1_QUIZ, ...M2_QUIZ, ...M3_QUIZ, ...M4_QUIZ, ...M5_QUIZ, ...M6_QUIZ];
const item = (id: string): QuizItem => {
  const q = BANK.find((x) => x.id === id);
  if (!q) throw new Error(`exam: no quiz item ${id}`);
  return q;
};
const QUIZ_WEIGHT = 3;
const q = (id: string, pool: string): ExamTask => ({ id: id.replace('cozy.q.', 'q-'), weight: QUIZ_WEIGHT, pool, kind: 'quiz', item: item(id) });

/** Ten quiz pools, one question each per variant: every module of the course is asked. */
export const QUIZ_POOLS: Record<string, string[]> = {
  // module 1: what a platform for building clouds is
  'q-cloud': ['cozy.q.m1-managed', 'cozy.q.m1-reconcile', 'cozy.q.m1-what-cozystack', 'cozy.q.m1-platform'],
  // module 2: the layers, the data path and the control path
  'q-layers': ['cozy.q.m2-cozy-down', 'cozy.q.m2f-symptoms', 'cozy.q.m2-talos'],
  // module 2: packages, Flux and variants
  'q-packages': ['cozy.q.m2-generated', 'cozy.q.m2f-depends', 'cozy.q.m2-variant'],
  // modules 1–2: the catalog and ApplicationDefinition
  'q-catalog': ['cozy.q.m1f-catalog-match', 'cozy.q.m2-appdef', 'cozy.q.m2f-explain'],
  // module 3: tenants and access levels
  'q-tenant': ['cozy.q.exam-admin-child', 'cozy.q.exam-child-ns', 'cozy.q.m3-dash'],
  // module 3: quotas down the tree
  'q-quota': ['cozy.q.m3-requests', 'cozy.q.m3-allocated', 'cozy.q.m3f-allocated'],
  // module 4: the order path and the three doors
  'q-order': ['cozy.q.m4-who-pods', 'cozy.q.m4f-ro', 'cozy.q.exam-doors'],
  // module 4: the state of an application
  'q-app': ['cozy.q.exam-workloads', 'cozy.q.exam-first-look', 'cozy.q.m4-unknown'],
  // module 5: virtual machines
  'q-vm': ['cozy.q.m5-launcher-node', 'cozy.q.m5f-drain-vm'],
  // module 6: storage and networking
  'q-infra': ['cozy.q.m6-db-local', 'cozy.q.m6-drbd-write', 'cozy.q.m6-isolation', 'cozy.q.m6-logs'],
};

const TASKS: ExamTask[] = [
  tenantTask('tenant-6', '6', '12Gi', '40Gi'),
  tenantTask('tenant-8', '8', '16Gi', '50Gi'),
  pgTask('pg-billing', 'billing', '3Gi'),
  pgTask('pg-ledger', 'ledger', '4Gi'),
  vmTask('vm-gateway', 'boot', 'gateway'),
  vmTask('vm-bastion', 'system', 'bastion'),
  drainTask,
  drainCycleTask,
  portsTask('ports-web', [80, 443]),
  portsTask('ports-alt', [8443]),
  ...Object.entries(QUIZ_POOLS).flatMap(([pool, ids]) => ids.map((id) => q(id, pool))),
];

export const C0_EXAM: Exam = {
  id: 'cozystack-fundamentals.exam',
  block: BLOCK,
  title: bi('Экзамен курса «Основы Cozystack»', 'Course exam: Cozystack Fundamentals'),
  intro: bi(
    'Экзамен идёт на свежей платформе Cozystack в этой вкладке. Пять задач выполняются на платформе, и засчитывается её состояние: тенанты, приложения, узлы и машины, а не набранные команды. Четыре из них обязательные, по 15 баллов: тенант с квотой, база данных из манифеста, который вы пишете сами и отправляете через kubectl, машина из диска и обслуживание её узла. Пятая задача, на 10 баллов, выходит за рамки уроков. Ещё десять вопросов из тестов всех шести модулей, по 3 балла, проверяют, как вы понимаете платформу. Подсказок нет, но справка открыта: `kubectl explain` показывает схему любого приложения, а у команд есть `--help`. Экзамен сдан, если вы набрали не меньше 70 баллов из 100 и решили все четыре обязательные задачи. В конце будут два вопроса «объясните», которые в баллы не входят: вы отвечаете своими словами, сверяете ответ с ключевыми пунктами и отмечаете те, что назвали, а если в каждом ответе названо не меньше трёх четвертей пунктов, протокол получает отметку готовности к собеседованию. Пересдача открывается через сутки, и в ней будут другие имена и параметры.',
    'The exam runs on a fresh Cozystack platform in this tab. Five tasks are done on the platform, and what counts is its state: tenants, applications, nodes and machines, not the commands you typed. Four of them are required, 15 points each: a tenant with a quota, a database from a manifest you write yourself and send with kubectl, a machine from a disk, and the maintenance of its node. The fifth task, worth 10 points, goes beyond the lessons. Ten more questions from the quizzes of all six modules, 3 points each, check how you understand the platform. There are no hints, but the documentation is open: `kubectl explain` shows the schema of any application, and commands have `--help`. You pass the exam with at least 70 of 100 points and all four required tasks solved. At the end come two “explain” questions that do not count towards the points: you answer in your own words, compare your answer with the key points and tick the ones you covered, and if each answer covers at least three quarters of its points, the protocol gets the interview-readiness mark. You can retake the exam after 24 hours, with different names and parameters.',
  ),
  story: bi(
    'Облако «Веллума» на Cozystack заработало, и продуктовые команды начали в нём заказывать. Руководитель команды платформы передаёт вам три задачи из системы учёта задач. Служба доставки собрала новую команду маршрутизации, и ей нужен свой тенант с квотой и база данных; на экзамене этот тенант называется `exam`. Базу нужно заказать манифестом, чтобы потом положить его в репозиторий команды. Старый шлюз, который обменивается данными с перевозчиками, работает только на виртуальной машине, и её нужно запустить в том же тенанте. А узел, на котором окажется эта машина, ждёт обслуживания, и перевозчики не должны заметить перерыва в работе шлюза.',
    'Vellum’s cloud on Cozystack is up, and the product teams have started ordering in it. The lead of the platform team hands you three tickets from the tracker. The delivery service has put together a new routing team, which needs a tenant of its own with a quota and a database; in the exam this tenant is called `exam`. The database must be ordered from a manifest so that it can go into the team’s repository later. The old gateway that exchanges data with the carriers runs only on a virtual machine, which has to be set up in the same tenant. And the node this machine lands on is due for maintenance, and the carriers must not notice any downtime of the gateway.',
  ),
  minutes: 60,
  pass: 0.7,
  allowedDocs: ['kubectl-explain', 'help'],
  tasks: TASKS,
  explain: [
    {
      id: 'e-vmotion',
      pool: 'e-vm',
      prompt: bi(
        'Администратор VMware спрашивает: «Где в Cozystack vMotion, и почему машина не перезагрузилась, когда вы вывели её узел на обслуживание?»',
        'A VMware administrator asks: “Where is vMotion in Cozystack, and why did the machine not reboot when you drained its node?”',
      ),
      keyPoints: [
        bi('машина работает в поде virt-launcher, и вывод узла выселяет этот под', 'the machine runs in a virt-launcher pod, and draining the node evicts that pod'),
        bi('Cozystack задаёт машинам тенантов стратегию `LiveMigrateIfPossible`, и KubeVirt вместо остановки переносит память машины в новый под на другом узле', 'Cozystack sets the strategy `LiveMigrateIfPossible` for tenant machines, and instead of stopping the machine KubeVirt copies its memory into a new pod on another node'),
        bi('для этого диск должен быть доступен с другого узла, поэтому он лежит в классе `replicated` с режимом `RWX`', 'for this the disk must be reachable from the other node, which is why it sits in the `replicated` class with mode `RWX`'),
      ],
    },
    {
      id: 'e-two-apps',
      pool: 'e-vm',
      prompt: bi('Коллега спрашивает: «Зачем в Cozystack машина и её диск — два разных приложения?»', 'A colleague asks: “Why are a machine and its disk two different applications in Cozystack?”'),
      keyPoints: [
        bi('диск VMDisk хранит данные и существует отдельно от машины, поэтому машину можно пересоздать с другим размером', 'the VMDisk keeps the data and exists apart from the machine, so the machine can be recreated with another size'),
        bi('VMInstance задаёт размер типом экземпляра и профиль гостевой системы', 'the VMInstance sets the size with an instance type and the guest profile'),
        bi('диск наполняет CDI из образа, ссылки, загрузки или копии другого диска', 'CDI fills the disk from an image, a URL, an upload or a copy of another disk'),
      ],
    },
    {
      id: 'e-db-local',
      pool: 'e-vm',
      prompt: bi('Команда спрашивает: «Почему наша база лежит на томах без копий, а машина на томах с тремя копиями? Разве база не важнее?»', 'A team asks: “Why does our database sit on volumes without copies while the machine sits on volumes with three copies? Isn’t the database more important?”'),
      keyPoints: [
        bi('база сама держит реплику на другом узле, и CloudNativePG переключается на неё при отказе', 'the database keeps a replica on another node itself, and CloudNativePG fails over to it'),
        bi('копирование ещё и средствами DRBD замедлило бы запись, не сделав базу надёжнее', 'copying with DRBD as well would slow writes down without making the database safer'),
        bi('у машины реплик нет, поэтому её единственный диск копирует DRBD', 'a machine has no replicas, so DRBD copies its only disk'),
      ],
    },
    {
      id: 'e-platform',
      pool: 'e-platform',
      prompt: bi('Финансовый директор «Веллума» спрашивает: «Мы купили облако?»', 'Vellum’s finance director asks: “Did we buy a cloud?”'),
      keyPoints: [
        bi('Cozystack — платформа для построения облаков, а облаком её делают наши серверы и наша команда платформы', 'Cozystack is a platform for building clouds, and our servers and our platform team make it a cloud'),
        bi('платформа даёт самообслуживание, то есть команды сами заказывают базы, машины и кластеры в своих тенантах', 'the platform gives self-service: teams order databases, machines and clusters in their tenants themselves'),
        bi('тенанты отделяют команды друг от друга квотами, уровнями доступа и сетевыми политиками', 'tenants keep teams apart with quotas, access levels and network policies'),
      ],
    },
    {
      id: 'e-layers',
      pool: 'e-platform',
      prompt: bi('Дежурному ночью пишут: «База не отвечает, и консоль Cozystack не открывается». В каком слое искать причину и почему?', 'At night the on-call engineer gets a message: “The database does not answer, and the Cozystack console does not open.” Which layer do you look in, and why?'),
      keyPoints: [
        bi('оба признака сразу дают только слои на пути данных под базой и консолью: питание серверов или сеть подов', 'only the data-path layers under both the database and the console give both symptoms at once: the servers’ power or the pod network'),
        bi('если бы остановилось только хранилище, консоль бы работала, а если только cozystack-api, база бы отвечала', 'had only storage stopped, the console would work, and had only cozystack-api stopped, the database would answer'),
        bi('сначала проверить `kubectl get nodes`: если узлы отвечают, искать в сети', 'check `kubectl get nodes` first: if the nodes answer, look in the network'),
      ],
    },
  ],
  inTab: { widget: 'cozystack.lab', props: { lab: 'c0.exam', mode: 'exam' } },
};

export const C0_EXAMS: Exam[] = [C0_EXAM];
