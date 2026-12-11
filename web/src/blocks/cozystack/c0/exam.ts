// The course exam of «Основы Cozystack» (design C0-DESIGN.ru.md, «Итог
// курса»): tasks on a fresh in-tab Cozystack (Exam.inTab, widget
// cozystack.lab with lab c0.exam in exam mode), judged on the facts of the
// machine `cozystack` (scope `cozy`, CozyFacts). Real tasks: a tenant `exam`
// with a quota, a Postgres ordered with kubectl, a VMDisk and a VMInstance
// that become Ready, draining the VM's node without stopping the VM, and a
// beyond task that needs `kubectl explain` (opening the VM's ports to the
// outside). Quiz tasks come from the module banks and from new items here.
// Every task has a pool of alternatives, so a retake gets another variant.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, QuizItem, RealGoal } from '../../../core/types';
import type { AppFact, CozyFacts } from '../../../engine/cozystack-kw/lab-types';
import { BLOCK, cozy, mcq, options } from './m5/shared';
import { M5_QUIZ } from './m5';
import { M6_QUIZ } from './m6';

const NS = 'tenant-exam';
const ON = 'cozystack';
const CIRROS = 'https://download.cirros-cloud.net/0.6.3/cirros-0.6.3-x86_64-disk.img';

const app = (c: CozyFacts, kind: string, name: string) => c.apps.find((a) => a.kind === kind && a.name === name && a.ns === NS && !a.deleting);
const ok = (a: AppFact | undefined) => a?.ready?.status === 'True' && a?.workloadsReady?.status === 'True';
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
      `Заведите для новой команды тенант \`exam\` внутри корневого тенанта с квотой ${cpu} процессоров, ${memory} памяти и ${store} хранилища. Тенант должен стать Ready, а в его пространстве имён должна появиться квота с этими пределами.`,
      `Set up the tenant \`exam\` for a new team inside the root tenant with a quota of ${cpu} CPUs, ${memory} of memory and ${store} of storage. The tenant must become Ready, and a quota with these limits must appear in its namespace.`,
    ),
    ['cozy.tenant', 'cozy.tenant-quota'],
    [
      goal('tenant-ready', bi('Тенант `exam` создан в `tenant-root` и Ready.', 'The tenant `exam` exists in `tenant-root` and is Ready.'), (c) => !!t(c)?.ready && !!t(c)?.nsExists, [
        { if: (c) => c.tenants.some((x) => x.name === 'exam' && x.parentNs !== 'tenant-root'), say: bi('Тенант `exam` создан не в корневом тенанте: его объект должен лежать в пространстве имён `tenant-root`.', 'The tenant `exam` was created outside the root tenant: its object must be in the namespace `tenant-root`.') },
      ]),
      goal(
        'tenant-quota',
        bi(`Квота тенанта: ${cpu} процессоров, ${memory} памяти, ${store} хранилища.`, `The tenant’s quota: ${cpu} CPUs, ${memory} of memory, ${store} of storage.`),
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
      `Команде нужна база PostgreSQL \`${name}\` в тенанте \`exam\`: два экземпляра на томах по ${size}. Закажите её через kubectl манифестом приложения, а не в консоли, и дождитесь, пока приложение станет Ready и все его рабочие нагрузки заработают.`,
      `The team needs a PostgreSQL database \`${name}\` in tenant \`exam\`: two instances on ${size} volumes. Order it with kubectl from an application manifest rather than in the console, and wait until the application is Ready and all its workloads run.`,
    ),
    ['cozy.application', 'cozy.cloudnative-pg', 'cozy.three-doors'],
    [
      goal('pg-spec', bi(`Postgres \`${name}\` с \`replicas: 2\` и \`size: ${size}\`, созданный через kubectl.`, `Postgres \`${name}\` with \`replicas: 2\` and \`size: ${size}\`, created with kubectl.`), (c) => {
        const a = pg(c);
        return !!a && Number(a.spec.replicas) === 2 && a.spec.size === size && byKubectl(a);
      }, [
        { if: (c) => !!pg(c) && pg(c)?.via === 'console', say: bi('База создана в консоли, а задача просит заказать её через kubectl.', 'The database was created in the console, while the task asks to order it with kubectl.') },
        { if: (c) => !pg(c), say: bi(`В пространстве имён \`${NS}\` нет приложения Postgres с именем \`${name}\`.`, `The namespace \`${NS}\` has no Postgres application named \`${name}\`.`) },
      ]),
      goal('pg-ready', bi('Приложение Ready и `WorkloadsReady`, оба экземпляра работают.', 'The application is Ready and `WorkloadsReady`, and both instances run.'), (c) => ok(pg(c)) && (c.postgres.find((p) => p.name === name && p.ns === NS)?.readyInstances ?? 0) === 2),
    ],
    { critical: true, pool: 'pg' },
  );
};

// ── the virtual machine ──

const vmTask = (id: string, disk: string, vm: string): ExamTask => {
  const d = (c: CozyFacts) => app(c, 'VMDisk', disk);
  const m = (c: CozyFacts) => app(c, 'VMInstance', vm);
  return real(
    id,
    15,
    bi(
      `Создайте в тенанте \`exam\` диск \`${disk}\` из образа CirrOS по ссылке \`${CIRROS}\` размером 1Gi в том классе хранения, с которым машина переживёт обслуживание узла без остановки. Затем создайте машину \`${vm}\` с типом экземпляра \`u1.small\`, профилем \`cirros\` и этим диском. Диск и машина должны стать Ready, а машина должна работать на одном из узлов.`,
      `In tenant \`exam\` create the disk \`${disk}\` from the CirrOS image at \`${CIRROS}\`, 1Gi in size, in the storage class with which a machine survives node maintenance without stopping. Then create the machine \`${vm}\` with instance type \`u1.small\`, profile \`cirros\` and this disk. The disk and the machine must become Ready, and the machine must run on one of the nodes.`,
    ),
    ['cozy.vmdisk', 'cozy.vminstance', 'cozy.storage-class-local-replicated'],
    [
      goal('disk', bi(`VMDisk \`${disk}\` в классе \`replicated\` наполнен и Ready.`, `VMDisk \`${disk}\` in class \`replicated\` is filled and Ready.`), (c) => ok(d(c)) && d(c)?.spec.storageClass === 'replicated', [
        { if: (c) => d(c)?.spec.storageClass === 'local', say: bi('Диск создан в классе `local`: такой том лежит на одном узле, и машина не переедет с него живой миграцией. Поле `storageClass` менять нельзя, поэтому диск придётся создать заново.', 'The disk was created in the `local` class: such a volume sits on one node, and the machine cannot leave it by live migration. The `storageClass` field cannot be changed, so the disk has to be created again.') },
      ]),
      goal('vm', bi(`VMInstance \`${vm}\` с типом \`u1.small\` и диском \`${disk}\` Ready и работает.`, `VMInstance \`${vm}\` with type \`u1.small\` and disk \`${disk}\` is Ready and running.`), (c) => {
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
    'Tomorrow morning a memory module will be replaced on the node the machine of tenant `exam` runs on. Prepare the node for maintenance today: close it to pods and clear it of the tenant’s applications so that the machine does not stop for a second. The node must stay closed until the morning.',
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
    'The firmware of the node the machine of tenant `exam` runs on has to be updated, which takes a few minutes. Carry out the whole maintenance: clear the node so that the machine does not stop for a second, then bring the node back so that all three nodes take pods again.',
  ),
  ['cozy.live-migration', 'k8s.drain'],
  [
    goal('migrated', bi('Машина переехала живой миграцией и ни разу не останавливалась.', 'The machine moved by live migration and never stopped.'), (c) => examVms(c).some((v) => v.migrations >= 1 && !v.interrupted && v.phase === 'Running' && v.nodesSeen.length >= 2), [
      { if: (c) => examVms(c).some((v) => v.interrupted), say: bi('Машина останавливалась, потому что её экземпляр перезапустили, а не перенесли живой миграцией.', 'The machine stopped: its instance was restarted rather than moved by live migration.') },
    ]),
    goal('returned', bi('Все узлы Ready и открыты для подов.', 'All nodes are Ready and open to pods.'), (c) => c.nodes.length > 0 && c.nodes.every((n) => n.ready && !n.unschedulable && !n.off) && examVms(c).some((v) => v.migrations >= 1)),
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
      `Машину тенанта \`exam\` нужно открыть снаружи кластера на портах ${list}, оставив остальные порты закрытыми. В курсе этого не было: найдите нужные поля в схеме приложения VMInstance командой \`kubectl explain\`. Машина должна остаться Ready.`,
      `The machine of tenant \`exam\` has to be opened from outside the cluster on ports ${listEn}, keeping the other ports closed. The course did not show this: find the fields you need in the VMInstance application schema with \`kubectl explain\`. The machine must stay Ready.`,
    ),
    ['cozy.vminstance'],
    [
      goal('ports', bi(`Машина открыта снаружи на портах ${list}.`, `The machine is open from outside on ports ${listEn}.`), (c) =>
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

// ── quiz items new to the exam (modules 1–4 topics) ──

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
    bi('Приложение `ledger` в тенанте `exam` уже десять минут не Ready. С чего начать поиск причины?', 'The application `ledger` in tenant `exam` has not been Ready for ten minutes. Where do you start looking for the cause?'),
    options(
      [bi('С условий приложения и его HelmRelease, а потом перейти к событиям и подам.', 'With the application’s conditions and its HelmRelease, then go on to events and pods.'), bi('Сообщения условий и статус HelmRelease обычно уже называют причину, например нехватку квоты или упавший хук.', 'The condition messages and the HelmRelease status usually name the cause already, for example a lack of quota or a failed hook.')],
      [bi('Удалить приложение и заказать его снова.', 'Delete the application and order it again.'), bi('Повторный заказ упрётся в ту же причину, а данные пропадут вместе с удалённым приложением.', 'A new order hits the same cause, and the data is lost with the deleted application.')],
      [bi('Открыть журнал пода командой `kubectl logs`.', 'Open the pod’s log with `kubectl logs`.'), bi('Тенантам `kubectl logs` не разрешён, а причина чаще видна выше, в условиях и HelmRelease.', '`kubectl logs` is not allowed to tenants, and the cause is more often visible higher up, in the conditions and the HelmRelease.')],
    ),
    ['cozy.app-diagnosis'],
  ),
];

const item = (id: string): QuizItem => {
  const q = [...EXAM_QUIZ, ...M5_QUIZ, ...M6_QUIZ].find((x) => x.id === id);
  if (!q) throw new Error(`exam: no quiz item ${id}`);
  return q;
};
const q = (id: string, pool: string): ExamTask => ({ id: id.replace('cozy.q.', 'q-'), weight: 6, pool, kind: 'quiz', item: item(id) });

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
  q('cozy.q.exam-admin-child', 'q-tenant'),
  q('cozy.q.exam-child-ns', 'q-tenant'),
  q('cozy.q.exam-workloads', 'q-app'),
  q('cozy.q.exam-first-look', 'q-app'),
  q('cozy.q.m5-launcher-node', 'q-vm'),
  q('cozy.q.m5f-drain-vm', 'q-vm'),
  q('cozy.q.m6-db-local', 'q-storage'),
  q('cozy.q.m6-drbd-write', 'q-storage'),
  q('cozy.q.m6-isolation', 'q-net'),
  q('cozy.q.m6-logs', 'q-net'),
];

export const C0_EXAM: Exam = {
  id: 'cozystack-fundamentals.exam',
  block: BLOCK,
  title: bi('Экзамен курса «Основы Cozystack»', 'Course exam: Cozystack Fundamentals'),
  intro: bi(
    'Экзамен идёт на свежей платформе Cozystack в этой вкладке. Пять задач выполняются на платформе, а засчитывается её состояние: тенанты, приложения, узлы и машины, а не набранные команды. Ещё пять вопросов проверяют, как вы понимаете платформу. Подсказок нет, но справка открыта: `kubectl explain` показывает схему любого приложения, а у команд есть `--help`. Экзамен сдан, если набрано 70 баллов из 100 и решены четыре обязательные задачи: тенант, база данных, машина и обслуживание узла. Пересдача открывается через сутки, и в ней будут другие имена и параметры.',
    'The exam runs on a fresh Cozystack platform in this tab. Five tasks are done on the platform, and what counts is its state: tenants, applications, nodes and machines, not the commands you typed. Five more questions check how you understand the platform. There are no hints, but the documentation is open: `kubectl explain` shows the schema of any application, and commands have `--help`. The exam passes with 70 points of 100 and the four required tasks solved: the tenant, the database, the machine and the node maintenance. A retake opens after a day and comes with other names and parameters.',
  ),
  story: bi(
    'Вы первый день работаете в команде платформы логистической компании «Меридиан», которая построила внутреннее облако на Cozystack. Руководитель передаёт вам три карточки из трекера. Новой команде маршрутизации нужен свой тенант с квотой и база данных, причём заказать её нужно манифестом, чтобы потом положить его в репозиторий команды. Старый шлюз обмена данными с перевозчиками работает только на виртуальной машине, и её нужно запустить в том же тенанте. А узел, на котором окажется эта машина, ждёт обслуживания, и перевозчики не должны заметить перерыва.',
    'It is your first day in the platform team of the logistics company Meridian, which built an internal cloud on Cozystack. Your lead hands you three cards from the tracker. The new routing team needs a tenant of its own with a quota and a database, and the database must be ordered from a manifest so that it can go into the team’s repository later. The old data exchange gateway with the carriers runs only on a virtual machine, which has to be set up in the same tenant. And the node this machine lands on is due for maintenance, and the carriers must not notice a break.',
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
        bi('Cozystack задаёт стратегию `LiveMigrateIfPossible`, и KubeVirt вместо остановки переносит память машины в новый под на другом узле', 'Cozystack sets the strategy `LiveMigrateIfPossible`, and instead of stopping the machine KubeVirt copies its memory into a new pod on another node'),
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
      prompt: bi('Клиент спрашивает: «Почему моя база лежит на томах без копий, а машина на томах с тремя копиями? Разве база не важнее?»', 'A client asks: “Why does my database sit on volumes without copies while the machine sits on volumes with three copies? Isn’t the database more important?”'),
      keyPoints: [
        bi('база сама держит реплику на другом узле, и CloudNativePG переключается на неё при отказе', 'the database keeps a replica on another node itself, and CloudNativePG fails over to it'),
        bi('копирование ещё и средствами DRBD замедлило бы запись, не сделав базу надёжнее', 'copying with DRBD as well would slow writes down without making the database safer'),
        bi('у машины реплик нет, поэтому её единственный диск копирует DRBD', 'a machine has no replicas, so DRBD copies its only disk'),
      ],
    },
    {
      id: 'e-platform',
      prompt: bi('Финансовый директор спрашивает: «Мы купили облако?»', 'The finance director asks: “Did we buy a cloud?”'),
      keyPoints: [
        bi('Cozystack — платформа для построения облаков, а облаком её делают наши серверы и наши команды', 'Cozystack is a platform for building clouds, and our servers and our teams make it a cloud'),
        bi('платформа даёт самообслуживание, то есть команды сами заказывают базы, машины и кластеры в своих тенантах', 'the platform gives self-service: teams order databases, machines and clusters in their tenants themselves'),
        bi('тенанты отделяют команды друг от друга квотами, уровнями доступа и сетевыми политиками', 'tenants keep teams apart with quotas, access levels and network policies'),
      ],
    },
  ],
  inTab: { widget: 'cozystack.lab', props: { lab: 'c0.exam', mode: 'exam' } },
};

export const C0_EXAMS: Exam[] = [C0_EXAM];
