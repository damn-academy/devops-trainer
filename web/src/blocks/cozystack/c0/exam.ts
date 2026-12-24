// The course exam of «Основы Cozystack» (design C0-DESIGN.ru.md, «Итог
// курса»): tasks on a fresh in-tab Cozystack (Exam.inTab, widget
// cozystack.lab with lab c0.exam in exam mode), judged on the facts of the
// machine `cozystack` (scope `cozy`, CozyFacts). The story is the one of the
// whole course: the platform team of the company Vellum.
//
// The exam plan (goals, weights, critical tasks and the reason for the pass
// mark) is in cozystack/C0-DESIGN.ru.md, «План экзамена». Weights of one
// variant (100): four required real tasks of 15 (a tenant `exam` with a
// quota; a Postgres from a manifest the learner writes and applies with
// kubectl, as in lab 4b; a VMDisk and a VMInstance that become Ready, as in
// lab 5; draining the VM's node without stopping the VM, as in lab 6), a
// diagnosis task of 6 (an order that did not become ready, as in the last
// part but one of lab 4b), one beyond task of 10 that needs `kubectl explain`
// (opening the VM's ports), and eight quiz pools of 3 that cover all six
// modules. The quiz items of the exam are its own: lessons never show them,
// so the points check transfer to a new situation, not memory of a lesson. The "explain" questions carry
// no weight: the learner ticks the key points they covered, and the page
// gives a separate interview-readiness mark (engine/quiz/exam.ts).
// Every task has a pool of alternatives, so a retake gets another variant.

import { bi, type Bi } from '../../../core/i18n';
import type { Exam, ExamTask, Facts, QuizItem, RealGoal } from '../../../core/types';
import type { AppFact, CozyFacts } from '../../../engine/cozystack-kw/lab-types';
import { BLOCK, cozy, mcq, options } from './m5/shared';
import { quantity, sameQuantity } from './labs/common';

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
      `Set up the \`exam\` tenant for a new team inside the root tenant with a quota of ${cpu} CPUs, \`${memory}\` of memory and \`${store}\` of storage. The tenant must become Ready, and a quota with these limits must appear in its namespace.`,
    ),
    ['cozy.tenant', 'cozy.tenant-quota'],
    [
      goal('tenant-ready', bi('Тенант `exam` создан в `tenant-root` и готов (Ready).', 'The `exam` tenant exists in `tenant-root` and is Ready.'), (c) => !!t(c)?.ready && !!t(c)?.nsExists, [
        { if: (c) => c.tenants.some((x) => x.name === 'exam' && x.parentNs !== 'tenant-root'), say: bi('Тенант `exam` создан не в корневом тенанте: его объект должен лежать в пространстве имён `tenant-root`.', 'The `exam` tenant was created outside the root tenant: its object must be in the `tenant-root` namespace.') },
      ]),
      goal(
        'tenant-quota',
        bi(`Квота тенанта: ${cpu} процессоров, \`${memory}\` памяти, \`${store}\` хранилища.`, `The tenant’s quota: ${cpu} CPUs, \`${memory}\` of memory, \`${store}\` of storage.`),
        (c) => {
          const x = t(c);
          // Any form of the same quantity counts: `12Gi` or `12288Mi`, `6` or `6000m`.
          return !!x && sameQuantity(x.quotas.cpu, cpu) && sameQuantity(x.quotas.memory, memory) && sameQuantity(x.quotas.storage, store) && !!x.quotaObject;
        },
        [{ if: (c) => !!t(c) && !t(c)?.quotaObject, say: bi('В пространстве имён `tenant-exam` ещё нет объекта квоты `tenant-quota`.', 'The `tenant-exam` namespace has no quota object `tenant-quota` yet.') }],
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
      `The team needs a PostgreSQL database \`${name}\` in the \`exam\` tenant: two instances on \`${size}\` volumes. Write the application manifest yourself, as in the lab on ordering with kubectl, and send it with \`kubectl apply\`: the team will put this manifest into its repository later. \`kubectl explain postgres.spec\` shows the fields of the schema. Wait until the application is Ready and all its workloads are running.`,
    ),
    ['cozy.application', 'cozy.cloudnative-pg', 'cozy.three-doors'],
    [
      goal('pg-spec', bi(`Postgres \`${name}\` с \`replicas: 2\` и \`size: ${size}\` создан через kubectl.`, `Postgres \`${name}\` with \`replicas: 2\` and \`size: ${size}\` is created with kubectl.`), (c) => {
        const a = pg(c);
        return !!a && Number(a.spec.replicas) === 2 && a.spec.size === size && byKubectl(a);
      }, [
        { if: (c) => !!pg(c) && pg(c)?.via === 'console', say: bi('Вкладка записала, что база создана в консоли, а задача просит написать манифест и отправить его через kubectl. В API обе двери выглядят одинаково, поэтому это видно только по журналу запросов вкладки.', 'The tab recorded that the database was created in the console, while the task asks you to write a manifest and send it with kubectl. In the API both doors look the same, so only the tab’s request log shows this.') },
        { if: (c) => !pg(c), say: bi(`В пространстве имён \`${NS}\` нет приложения Postgres с именем \`${name}\`.`, `The \`${NS}\` namespace has no Postgres application named \`${name}\`.`) },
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
      `Создайте в тенанте \`exam\` диск \`${disk}\` размером \`1Gi\` из образа CirrOS по ссылке \`${CIRROS}\` в том классе хранения, при котором машина продолжит работать во время обслуживания узла. Затем создайте машину \`${vm}\` с типом экземпляра \`u1.small\`, профилем \`cirros\` и этим диском. Заказывать можно в консоли или манифестом через kubectl. Диск и машина должны перейти в состояние Ready, а машина должна работать на одном из узлов.`,
      `In the \`exam\` tenant create the \`1Gi\` the \`${disk}\` disk from the CirrOS image at \`${CIRROS}\`, in the storage class that lets a machine keep running through node maintenance. Then create the \`${vm}\` machine with instance type \`u1.small\`, the \`cirros\` profile and this disk. You may order them in the console or from a manifest with kubectl. The disk and the machine must become Ready, and the machine must run on one of the nodes.`,
    ),
    ['cozy.vmdisk', 'cozy.vminstance', 'cozy.storage-class-local-replicated'],
    [
      goal('disk', bi(`Диск VMDisk \`${disk}\` в классе \`replicated\` наполнен и готов (Ready).`, `The \`${disk}\` VMDisk in the \`replicated\` class is filled and Ready.`), (c) => ok(d(c)) && diskClass(c) === 'replicated', [
        { if: (c) => !!d(c) && diskClass(c) === 'local', say: bi('Диск создан в классе `local`: такой том лежит на одном узле, и машина не сможет уйти с этого узла живой миграцией. Поле `storageClass` менять нельзя, поэтому диск придётся создать заново.', 'The disk was created in the `local` class: such a volume sits on one node, and the machine cannot leave that node by live migration. The `storageClass` field cannot be changed, so the disk has to be created again.') },
      ]),
      goal('vm', bi(`Машина VMInstance \`${vm}\` с типом \`u1.small\` и диском \`${disk}\` готова (Ready) и работает.`, `The \`${vm}\` VMInstance with the \`u1.small\` type and the \`${disk}\` disk is Ready and running.`), (c) => {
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
    'Завтра утром на узле, где работает машина тенанта `exam`, заменят модуль памяти. Подготовьте узел к обслуживанию сегодня: закройте его для подов и освободите от приложений тенанта так, чтобы машина продолжала работать без перезапуска. Узел должен остаться закрытым до утра.',
    'Tomorrow morning a memory module will be replaced on the node that runs the machine of tenant `exam`. Prepare the node for maintenance today: close it to pods and clear it of the tenant’s applications so that the machine keeps running without a restart. The node must stay closed until the morning.',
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
    'На узле, где работает машина тенанта `exam`, нужно обновить прошивку, и это займёт несколько минут. Проведите обслуживание целиком: освободите узел так, чтобы машина продолжала работать без перезапуска, а потом верните узел в работу, чтобы все три узла снова принимали поды.',
    'The firmware of the node that runs the machine of tenant `exam` has to be updated, which takes a few minutes. Carry out the whole maintenance: clear the node so that the machine keeps running without a restart, then bring the node back so that all three nodes take pods again.',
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
  const onRu = ports.length > 1 ? 'на портах' : 'на порту';
  const onEn = ports.length > 1 ? 'on ports' : 'on port';
  return real(
    id,
    10,
    bi(
      `Машина тенанта \`exam\` должна стать доступной снаружи кластера ${onRu} ${list}, а остальные порты должны остаться закрытыми. Этих полей курс не разбирал, поэтому найдите их в схеме приложения VMInstance командой \`kubectl explain\`. Машина должна остаться в состоянии Ready.`,
      `The machine in the \`exam\` tenant must be reachable from outside the cluster ${onEn} ${listEn}, with all other ports closed. The course did not cover these fields, so find them in the VMInstance application schema with \`kubectl explain\`. The machine must stay Ready.`,
    ),
    ['cozy.vminstance'],
    [
      goal('ports', bi(`Машина доступна снаружи ${onRu} ${list}.`, `The machine is reachable from outside ${onEn} ${listEn}.`), (c) =>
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

// ── diagnosis: an order that did not become ready ──

/**
 * The learner sends a colleague's manifest from the home folder (c0.exam lab
 * files): its instance asks for more CPU or memory than any variant of the
 * tenant quota gives, so the quota refuses the bootstrap pod with `exceeded
 * quota` (goldens/1.8.0 transcript 08). The task is solved when the order is
 * fixed and the database works, with the tenant quota left as the tenant task
 * set it (6–8 CPUs, 12–16 GiB).
 */
const stuckTask = (id: string, name: string, file: string): ExamTask => {
  const pg = (c: CozyFacts) => app(c, 'Postgres', name);
  const t = (c: CozyFacts) => c.tenants.find((x) => x.name === 'exam' && x.parentNs === 'tenant-root');
  const quotaKept = (c: CozyFacts) => {
    const x = t(c);
    return !!x && quantity(x.quotas.cpu) <= 8 && quantity(x.quotas.memory) <= quantity('16Gi');
  };
  return real(
    id,
    6,
    bi(
      `Команда маршрутизации прислала манифест своей базы \`${name}\`: он лежит в домашней папке, в файле \`${file}\`. Отправьте его командой \`kubectl apply -f ${file}\` от имени администратора платформы. База не станет готовой: найдите причину и исправьте заказ так, чтобы база заработала в тенанте \`exam\`. Квоту тенанта не меняйте. Исправить заказ можно любым способом, в том числе удалить его и отправить исправленный манифест заново: засчитывается готовая база \`${name}\`, а не то, как вы к ней пришли.`,
      `The routing team sent the manifest of its \`${name}\` database: it is in your home directory, in the \`${file}\` file. Send it with \`kubectl apply -f ${file}\` as the platform administrator. The database will not become ready: find the cause and fix the order so that the database works in the \`exam\` tenant. Do not change the tenant quota. You may fix the order any way you like, including deleting it and sending the corrected manifest again: what counts is a ready \`${name}\` database, not how you got there.`,
    ),
    ['cozy.app-diagnosis', 'cozy.tenant-quota'],
    [
      goal(`${id}-ready`, bi(`База \`${name}\` готова (Ready и \`WorkloadsReady\`), а квота тенанта осталась прежней.`, `The \`${name}\` database is Ready and \`WorkloadsReady\`, and the tenant quota is unchanged.`), (c) => ok(pg(c)) && quotaKept(c), [
        { if: (c) => !pg(c), say: bi(`В пространстве имён \`${NS}\` нет приложения Postgres \`${name}\`: отправьте манифест из файла \`${file}\`.`, `The \`${NS}\` namespace has no Postgres application \`${name}\`: send the manifest from the \`${file}\` file.`) },
        { if: (c) => !!t(c) && !quotaKept(c), say: bi('Квота тенанта `exam` увеличена, а задача просит исправить заказ, не меняя квоту.', 'The quota of tenant `exam` was raised, while the task asks you to fix the order without changing the quota.') },
        // The bootstrap job keeps the first request: an edited order does not recreate it (live 1.8.0, persona round 24.12.2026).
        { if: (c) => !!pg(c) && !ok(pg(c)), say: bi('Задание начальной настройки базы создано с запросом из первого манифеста и не пересоздаётся, если поменять ресурсы и снова выполнить `kubectl apply` или `kubectl patch`. Удалите заказ, дождитесь, пока он исчезнет, и отправьте исправленный манифест заново.', 'The database’s initial setup job was created with the request of the first manifest and is not recreated when you change the resources and run `kubectl apply` or `kubectl patch` again. Delete the order, wait until it is gone, and send the corrected manifest again.') },
      ]),
    ],
    { pool: 'stuck' },
  );
};

// ── quiz items new to the exam ──

const EXAM_QUIZ: QuizItem[] = [
  // module 1: what a cloud is
  mcq(
    'cozy.q.exam-cloud-audit',
    bi('Аудитор сравнивает облако «Веллума» с прежней схемой, где отдел эксплуатации выдавал серверы по заявкам. Какой признак отличает облако?', 'An auditor compares Vellum’s cloud with the old setup, where the operations department handed out servers on request. Which feature sets the cloud apart?'),
    options(
      [bi('Команды сами заказывают услуги через API или консоль в пределах своей квоты, и инженер в заказе не участвует', 'Teams order services themselves through the API or the console within their quota, and no engineer takes part in the order'), bi('Облако складывается из самообслуживания, изоляции клиентов, квот и учёта потребления, и первое из них отличает его от выдачи серверов по заявкам.', 'A cloud is made of self-service, client isolation, quotas and usage accounting, and the first of them is what sets it apart from handing out servers on request.')],
      [bi('Серверы стоят в чужом центре обработки данных', 'The servers stand in someone else’s data center'), bi('Облако можно построить и на своих серверах, как это делает «Веллум». Облаком его делает не место, а свойства.', 'A cloud can be built on your own servers too, as Vellum does. What makes it a cloud is its properties, not its location.')],
      [bi('Все сервисы работают в виртуальных машинах', 'All services run in virtual machines'), bi('Управляемые базы и кластеры тоже услуги облака, и виртуальные машины его не определяют.', 'Managed databases and clusters are cloud services too, and virtual machines do not define a cloud.')],
    ),
    ['cozy.self-service', 'cozy.cloud-platform'],
  ),
  mcq(
    'cozy.q.exam-cloud-managed',
    bi('Команде аналитики нужен Postgres для отчётов. Ей предлагают два пути: заказать виртуальную машину и поставить на неё Postgres самой или заказать Postgres из каталога. Что команда получает во втором случае?', 'The analytics team needs Postgres for reports. It is offered two ways: order a virtual machine and install Postgres on it itself, or order Postgres from the catalog. What does the team get in the second case?'),
    options(
      [bi('Платформа сама разворачивает базу, ведёт реплики и переключает их при сбое, а команда описывает только размер и число экземпляров', 'The platform deploys the database itself, runs the replicas and fails over when something breaks, while the team only describes the size and the number of instances'), bi('Это и есть управляемая услуга: обслуживание остаётся заботой платформы, а клиент описывает, что ему нужно.', 'That is what a managed service is: the upkeep stays the platform’s concern, and the client describes what it needs.')],
      [bi('Вход на сервер базы по SSH, чтобы настроить её под себя', 'SSH access to the database server to tune it'), bi('Управляемая услуга, наоборот, не даёт клиенту сервера, который надо обслуживать.', 'A managed service, on the contrary, gives the client no server to look after.')],
      [bi('Базу без квоты, потому что услуги каталога квоту не расходуют', 'A database without a quota, because catalog services do not use the quota'), bi('Экземпляры базы из каталога — такие же поды тенанта, и квота тенанта считает их ресурсы.', 'The instances of a catalog database are pods of the tenant like any other, and the tenant quota counts their resources.')],
    ),
    ['cozy.managed-service'],
  ),
  // module 2: the layers
  mcq(
    'cozy.q.exam-layers-flux',
    bi('Контроллеры Flux на кластере платформы остановились на час, а всё остальное работает. Что происходит в это время?', 'The Flux controllers on the platform cluster stopped for an hour, and everything else works. What happens during that time?'),
    options(
      [bi('Работающие базы и машины отвечают клиентам, а новые заказы не разворачиваются: HelmRelease появляются, но чарты по ним никто не устанавливает', 'Running databases and machines keep serving clients, while new orders are not deployed: HelmReleases appear, but nobody installs the charts for them'), bi('Flux ставит и обновляет чарты, то есть лежит на пути управления. Поды приложений работают без него под присмотром kubelet и операторов.', 'Flux installs and upgrades charts, so it sits on the control path. Application pods run without it, looked after by the kubelet and the operators.')],
      [bi('Все приложения клиентов останавливаются, потому что их больше никто не обслуживает', 'All client applications stop, because nobody looks after them any more'), bi('Остановка Flux не трогает уже работающие поды: их запускает и перезапускает не Flux, а kubelet на узлах.', 'Stopping Flux does not touch pods that already run: the kubelet on the nodes starts and restarts them, not Flux.')],
      [bi('API отклоняет новые заказы с ошибкой', 'The API rejects new orders with an error'), bi('Заказ принимает cozystack-api, и Flux ему для этого не нужен. Заказ будет создан, но не станет готовым, пока Flux не вернётся.', 'Orders are accepted by cozystack-api, which does not need Flux for that. The order is created but does not become ready until Flux is back.')],
    ),
    ['cozy.flux'],
  ),
  mcq(
    'cozy.q.exam-layers-talos',
    bi('Новый администратор хочет войти на узел платформы по SSH, чтобы прочитать журнал kubelet. Что ему ответить?', 'A new administrator wants to log in to a platform node over SSH to read the kubelet log. What do you tell them?'),
    options(
      [bi('На Talos нет SSH и оболочки: журналы и настройки узла читают через API Talos командой `talosctl`', 'Talos has no SSH and no shell: node logs and settings are read through the Talos API with `talosctl`'), bi('Talos управляется только через свой API, поэтому журнал kubelet показывает команда вроде `talosctl logs kubelet`.', 'Talos is managed only through its API, so the kubelet log is shown by a command such as `talosctl logs kubelet`.')],
      [bi('SSH выключен по умолчанию, и его включают в конфигурации машины', 'SSH is off by default and is turned on in the machine configuration'), bi('В Talos нет сервера SSH, который можно было бы включить: узлом управляют только через API.', 'Talos has no SSH server that could be turned on: the node is managed only through the API.')],
      [bi('Журнал kubelet показывает `kubectl logs` для пода kubelet', 'The kubelet log is shown by `kubectl logs` for the kubelet pod'), bi('kubelet — служба узла, а не под, поэтому `kubectl logs` его журнала не покажет.', 'The kubelet is a node service, not a pod, so `kubectl logs` does not show its log.')],
    ),
    ['cozy.talos'],
  ),
  // module 2: packages, variants and the catalog
  mcq(
    'cozy.q.exam-pkg-generic',
    bi('Компания хочет поставить Cozystack на кластер Kubernetes, который уже работает у неё на серверах без Talos. Что выбрать при установке?', 'A company wants to install Cozystack on a Kubernetes cluster that already runs on its servers without Talos. What does it choose at installation?'),
    options(
      [bi('Вариант платформы с окончанием `-generic`, рассчитанный на готовый кластер без Talos', 'A platform variant ending in `-generic`, made for an existing cluster without Talos'), bi('Варианты различаются набором пакетов, и у вариантов `-generic` он рассчитан на кластер, который поставили без Talos.', 'Variants differ in their set of packages, and the `-generic` ones are made for a cluster installed without Talos.')],
      [bi('Тот же вариант, что и для Talos: платформа сама поймёт, где работает', 'The same variant as for Talos: the platform works out where it runs by itself'), bi('Вариант задаёт, какие пакеты платформа ставит, и сама она его не выбирает.', 'The variant sets which packages the platform installs, and the platform does not pick it by itself.')],
      [bi('Сначала переустановить серверы на Talos: без него Cozystack не ставится', 'Reinstall the servers on Talos first: Cozystack does not install without it'), bi('Варианты `-generic` ставят платформу на готовый кластер, и переустановка не нужна.', 'The `-generic` variants install the platform on an existing cluster, and no reinstall is needed.')],
    ),
    ['cozy.variant'],
  ),
  mcq(
    'cozy.q.exam-pkg-catalog',
    bi('Команда спрашивает, почему в каталоге её тенанта нет приложения, которое описано в документации Cozystack. От чего зависит набор приложений в каталоге?', 'A team asks why its tenant’s catalog lacks an application described in the Cozystack documentation. What decides the set of applications in the catalog?'),
    options(
      [bi('От пакетов, которые поставлены на платформе: приложение появляется в каталоге вместе со своим ApplicationDefinition', 'On the packages installed on the platform: an application appears in the catalog together with its ApplicationDefinition'), bi('Каждый вид приложения каталога описывает объект ApplicationDefinition, а ставит его пакет, который включил вариант или администратор платформы.', 'Each kind of catalog application is described by an ApplicationDefinition object, installed by a package that the variant or the platform administrator turned on.')],
      [bi('От квоты тенанта: приложения, которые в неё не помещаются, скрыты', 'On the tenant quota: applications that do not fit it are hidden'), bi('Квоту проверяют, когда создаются поды заказа, а каталог её не учитывает.', 'The quota is checked when the pods of an order are created, and the catalog does not take it into account.')],
      [bi('От уровня доступа: пользователи с уровнем `view` видят меньше приложений', 'On the access level: users with the `view` level see fewer applications'), bi('Уровень доступа решает, может ли пользователь заказать приложение, а виды приложений в каталоге задают поставленные пакеты.', 'The access level decides whether a user may order an application, while the kinds of applications in the catalog come from the installed packages.')],
    ),
    ['cozy.application-definition', 'cozy.catalog'],
  ),
  // module 3: tenants, quotas and access levels
  mcq(
    'cozy.q.exam-tenant-share',
    bi('Квота тенанта `exam` — 6 процессоров. Его суперадминистратор создал дочерний тенант `interns` с квотой в 2 процессора. Сколько процессоров осталось на приложения самого `exam`?', 'The `exam` Tenant has a quota of 6 CPUs. Its super-admin created a child tenant `interns` with a quota of 2 CPUs. How many CPUs are left for the applications of `exam` itself?'),
    options(
      [bi('4', '4'), bi('Квота дочернего тенанта берётся из квоты родителя, и контроллер квот записывает остаток в `tenant-quota-allocated`.', 'A child tenant’s quota is taken out of its parent’s, and the quota controller writes what is left into `tenant-quota-allocated`.')],
      [bi('6', '6'), bi('Квота дочернего тенанта не выдаётся сверх квоты родителя, а вычитается из неё.', 'A child tenant’s quota is not granted on top of the parent’s but taken out of it.')],
      [bi('8', '8'), bi('Дочерний тенант не добавляет процессоров родителю: он получает долю из его квоты.', 'A child tenant adds no CPUs to its parent: it gets a share of the parent’s quota.')],
    ),
    ['cozy.hierarchical-quota'],
  ),
  mcq(
    'cozy.q.exam-tenant-view',
    bi('Пользователь с уровнем доступа `view` в тенанте `exam` пытается удалить базу, которая мешает ему в списке. Что ответит API?', 'A user with the `view` access level in the `exam` tenant tries to delete a database that clutters their list. What does the API return?'),
    options(
      [bi('Отказ `forbidden`: уровень `view` только читает приложения', 'A `forbidden` rejection: the `view` level only reads applications'), bi('Уровень `view` видит приложения и их состояние, а заказывать и удалять их может уровень `admin` и выше.', 'The `view` level sees applications and their state, while ordering and deleting them takes the `admin` level or higher.')],
      [bi('Удалит, если эту базу заказал он сам', 'It deletes the database if the user ordered it themselves'), bi('Права в тенанте задаёт уровень доступа, а не то, кто создал объект.', 'Permissions in a tenant come from the access level, not from who created the object.')],
      [bi('Удалит после подтверждения администратора тенанта', 'It deletes it after the tenant administrator confirms'), bi('Шага подтверждения в API нет: запрос либо разрешён ролью, либо отклонён.', 'The API has no confirmation step: a request is either allowed by a role or rejected.')],
    ),
    ['cozy.access-level'],
  ),
  // module 4: the order path and the state of an application
  mcq(
    'cozy.q.exam-doors-takeover',
    bi('Ночью дежурный заказал базу `routes` в консоли, а утром команда хочет вести её дальше манифестом в Git и применять его через kubectl. Что нужно сделать?', 'At night the on-call engineer ordered the `routes` database in the console, and in the morning the team wants to manage it from a manifest in Git, applied with kubectl. What has to be done?'),
    options(
      [bi('Написать манифест с тем же видом, именем и пространством имён и применять его: kubectl правит тот же объект, который создала консоль', 'Write a manifest with the same kind, name and namespace and apply it: kubectl edits the same object the console created'), bi('Все двери ведут к одному объекту приложения в одном API, поэтому базу не нужно ни пересоздавать, ни переносить.', 'All doors lead to one application object in one API, so the database needs neither recreating nor moving.')],
      [bi('Удалить базу и заказать её заново через kubectl', 'Delete the database and order it again with kubectl'), bi('Пересоздавать базу незачем, а вместе с удалённым приложением удалятся и данные.', 'There is no reason to recreate the database, and its data would be deleted together with the application.')],
      [bi('Попросить администратора платформы переписать HelmRelease базы на kubectl', 'Ask the platform administrator to switch the database’s HelmRelease over to kubectl'), bi('HelmRelease создаёт cozystack-api по объекту приложения, и от двери, через которую пришёл заказ, он не зависит.', 'cozystack-api creates the HelmRelease from the application object, and it does not depend on the door the order came through.')],
    ),
    ['cozy.three-doors'],
  ),
  // module 5: virtual machines
  mcq(
    'cozy.q.exam-vm-class',
    bi('Диск машины по ошибке заказали в классе `local`, и при обслуживании узла машина не переезжает. Как это исправить?', 'A machine’s disk was ordered in the `local` class by mistake, and the machine does not move during node maintenance. How do you fix it?'),
    options(
      [bi('Заказать новый диск в классе `replicated`, например копией старого, и пересоздать машину с ним', 'Order a new disk in the `replicated` class, for example as a copy of the old one, and recreate the machine with it'), bi('Класс у созданного диска не меняется, а CDI может наполнить новый диск копией другого диска.', 'The class of an existing disk cannot be changed, and CDI can fill a new disk with a copy of another disk.')],
      [bi('Поменять в VMDisk поле `storageClass` на `replicated`', 'Change the `storageClass` field of the VMDisk to `replicated`'), bi('Класс хранения задаётся при создании диска, и потом его не меняют.', 'The storage class is set when the disk is created and is not changed afterwards.')],
      [bi('Включить живую миграцию в VMInstance', 'Turn on live migration in the VMInstance'), bi('Платформа уже задаёт машинам стратегию `LiveMigrateIfPossible`. Мешает том, который лежит на одном узле.', 'The platform already gives machines the `LiveMigrateIfPossible` strategy. What stands in the way is a volume that sits on one node.')],
    ),
    ['cozy.vmdisk', 'cozy.storage-class-local-replicated'],
  ),
  mcq(
    'cozy.q.exam-vm-pod',
    bi('Администратор VMware хочет понять, сколько процессора и памяти узла занимает работающая машина `gateway`. На какой объект кластера платформы ему смотреть?', 'A VMware administrator wants to know how much of a node’s CPU and memory the running machine `gateway` takes. Which object of the platform cluster should they look at?'),
    options(
      [bi('На под virt-launcher машины: скедулер учитывает его запросы ресурсов, как у любого пода', 'The machine’s virt-launcher pod: the scheduler counts its resource requests like those of any pod'), bi('Машина работает внутри пода virt-launcher, поэтому её ресурсы на узле — это ресурсы этого пода.', 'The machine runs inside the virt-launcher pod, so its resources on the node are that pod’s resources.')],
      [bi('На объект VMInstance', 'The VMInstance object'), bi('VMInstance — заказ приложения. Ресурсы узла занимает не он, а под, который по нему запускает KubeVirt.', 'A VMInstance is an application order. It is not what takes the node’s resources: the pod KubeVirt starts for it is.')],
      [bi('На объект DataVolume диска', 'The disk’s DataVolume object'), bi('DataVolume описывает том диска и его наполнение, а не работающую машину.', 'A DataVolume describes the disk’s volume and how it is filled, not the running machine.')],
    ),
    ['cozy.virt-launcher'],
  ),
  // module 5: Kubernetes clusters of tenants
  mcq(
    'cozy.q.exam-cluster-choice',
    bi('Команде нужен PostgreSQL для одного сервиса. Один инженер предлагает заказать свой кластер Kubernetes и поставить в него оператор, другой — заказать Postgres из каталога. Что выбрать?', 'A team needs PostgreSQL for one service. One engineer suggests ordering its own Kubernetes cluster and installing an operator in it, another suggests ordering Postgres from the catalog. Which do you choose?'),
    options(
      [bi('Postgres из каталога: оператор, реплики и обновления берёт на себя платформа, а свой кластер команде пришлось бы обслуживать самой', 'Postgres from the catalog: the platform takes care of the operator, the replicas and the upgrades, while the team would have to look after its own cluster itself'), bi('Свой кластер нужен, когда команде нужен свой API Kubernetes. Для одной базы он добавляет команде заботу о кластере и операторе.', 'An own cluster is for a team that needs its own Kubernetes API. For a single database it only adds a cluster and an operator for the team to look after.')],
      [bi('Свой кластер: иначе база будет видна другим тенантам', 'An own cluster: otherwise the database is visible to other tenants'), bi('Приложения тенанта отделены от других тенантов и без своего кластера.', 'A tenant’s applications are kept apart from other tenants without an own cluster too.')],
      [bi('Свой кластер: Postgres из каталога работает без реплик', 'An own cluster: catalog Postgres runs without replicas'), bi('У Postgres из каталога число экземпляров задаёт поле `replicas`.', 'The number of instances of catalog Postgres is set by the `replicas` field.')],
    ),
    ['cozy.tenant-kubernetes', 'cozy.managed-service'],
  ),
  mcq(
    'cozy.q.exam-cluster-nodes',
    bi('Команда заказала кластер Kubernetes с группой из трёх рабочих узлов. Что эти узлы представляют собой на кластере платформы?', 'A team ordered a Kubernetes cluster with a group of three worker nodes. What are these nodes on the platform cluster?'),
    options(
      [bi('Виртуальные машины KubeVirt в пространстве имён тенанта, которые Cluster API создаёт по группе узлов', 'KubeVirt virtual machines in the tenant’s namespace, which Cluster API creates for the node group'), bi('Рабочие узлы кластера тенанта — машины, а control plane работает подами, которые запускает Kamaji.', 'The worker nodes of a tenant cluster are machines, while the control plane runs as pods started by Kamaji.')],
      [bi('Поды с kubelet в пространстве имён тенанта', 'Pods with a kubelet in the tenant’s namespace'), bi('Подами работает control plane, а kubelet рабочего узла работает внутри виртуальной машины.', 'The control plane runs as pods, while a worker node’s kubelet runs inside a virtual machine.')],
      [bi('Три физических сервера, которые платформа отдаёт тенанту целиком', 'Three physical servers the platform hands over to the tenant entirely'), bi('Серверы платформы общие для всех тенантов, а тенант получает виртуальные машины в пределах своей квоты.', 'The platform’s servers are shared by all tenants, and a tenant gets virtual machines within its quota.')],
    ),
    ['cozy.tenant-kubernetes', 'cozy.cluster-api'],
  ),
  // module 6: storage and networking
  mcq(
    'cozy.q.exam-infra-ingress',
    bi('Сервис команды в тенанте `exam` должен открываться из интернета по адресу `routes.exam.example.org`. Через что пойдёт запрос?', 'A team’s service in the `exam` tenant must open from the internet at `routes.exam.example.org`. What does the request go through?'),
    options(
      [bi('Через ingress, которым пользуется тенант, свой или унаследованный от предка; его внешний адрес раздаёт MetalLB', 'Through the ingress the tenant uses, its own or one inherited from an ancestor; MetalLB gives it its external address'), bi('Метка пространства имён тенанта говорит, чьим ingress он пользуется, а внешний адрес этого ingress объявляет MetalLB.', 'A label of the tenant’s namespace says whose ingress it uses, and MetalLB announces the external address of that ingress.')],
      [bi('Напрямую на адрес пода сервиса', 'Straight to the address of the service’s pod'), bi('Адреса подов внутренние и меняются при каждом перезапуске пода, снаружи до них не дойти.', 'Pod addresses are internal and change on every restart, so they cannot be reached from outside.')],
      [bi('Через API-сервер кластера платформы', 'Through the API server of the platform cluster'), bi('API-сервер принимает запросы к API, а пользовательский трафик сервисов через него не идёт.', 'The API server takes requests to the API, and the services’ user traffic does not pass through it.')],
    ),
    ['cozy.tenant-ingress', 'cozy.metallb'],
  ),
  mcq(
    'cozy.q.exam-infra-bucket',
    bi('Команда заказала бакет `exports`, и ночная выгрузка должна писать в него файлы по протоколу S3. Что выгрузке нужно для подключения?', 'A team ordered the `exports` bucket, and a nightly export must write files to it over S3. What does the export need to connect?'),
    options(
      [bi('Ключи доступа пользователя бакета, которого перечисляет поле `users` манифеста', 'The access keys of a bucket user listed in the `users` field of the manifest'), bi('Платформа выдаёт ключи каждому пользователю бакета, а файлы хранит SeaweedFS и отдаёт их по S3.', 'The platform gives keys to every bucket user, and SeaweedFS keeps the files and serves them over S3.')],
      [bi('Том PVC, который нужно подключить к поду выгрузки', 'A PVC to mount into the export pod'), bi('Бакет — не том: к нему подключаются по сети по протоколу S3.', 'A bucket is not a volume: you connect to it over the network with S3.')],
      [bi('Пароль администратора тенанта', 'The tenant administrator’s password'), bi('Доступ к бакету дают ключи его пользователей, а не учётная запись администратора.', 'Access to a bucket comes from its users’ keys, not from the administrator’s account.')],
    ),
    ['cozy.bucket'],
  ),
  // module 4: the state of an application
  mcq(
    'cozy.q.exam-workloads',
    bi('`kubectl get postgreses.apps.cozystack.io -n tenant-exam` показывает у базы `READY True`, но `WORKLOADS False`. Что это значит?', '`kubectl get postgreses.apps.cozystack.io -n tenant-exam` shows the database with `READY True` but `WORKLOADS False`. What does this mean?'),
    options(
      [bi('Релиз Helm установлен, но ни один экземпляр базы ещё не работает', 'The Helm release is installed, but no database instance is running yet'), bi('`Ready` следит за релизом Helm, а `WorkloadsReady` за рабочими нагрузками, которые видит WorkloadMonitor. WorkloadMonitor базы считает её работающей, когда готов хотя бы один экземпляр, поэтому `False` значит, что не работает ни один.', '`Ready` follows the Helm release, and `WorkloadsReady` follows the workloads that the WorkloadMonitor sees. The database’s WorkloadMonitor counts it as working when at least one instance is ready, so `False` means that none is running.')],
      [bi('База работает, а столбец `WORKLOADS` показывает, что у неё нет реплик', 'The database is running, and the `WORKLOADS` column shows that it has no replicas'), bi('Столбец показывает условие `WorkloadsReady`, а не число реплик.', 'The column shows the `WorkloadsReady` condition, not the number of replicas.')],
      [bi('Заказ отклонён, и платформа удалит приложение', 'The order was rejected, and the platform will delete the application'), bi('Отклонённый заказ не создал бы объект приложения, а платформа сама приложения не удаляет.', 'A rejected order would not create the application object, and the platform does not delete applications by itself.')],
    ),
    ['cozy.app-conditions', 'cozy.workload-monitor'],
  ),
  mcq(
    'cozy.q.exam-first-look',
    bi('Приложение `ledger` в тенанте `exam` уже десять минут не переходит в состояние Ready. С чего начать поиск причины?', 'The `ledger` application in the `exam` tenant has not been Ready for ten minutes. Where do you start looking for the cause?'),
    options(
      [bi('С условий приложения и его HelmRelease, а потом перейти к событиям и подам', 'With the application’s conditions and its HelmRelease, then go on to events and pods'), bi('Сообщения условий и статус HelmRelease обычно уже называют причину, например нехватку квоты или хук, который завершился ошибкой.', 'The condition messages and the HelmRelease status usually name the cause already, for example a lack of quota or a hook that failed.')],
      [bi('Удалить приложение и заказать его снова', 'Delete the application and order it again'), bi('Повторный заказ остановится по той же причине, а данные пропадут вместе с удалённым приложением.', 'A new order stops for the same reason, and the data is lost with the deleted application.')],
      [bi('Открыть журнал пода командой `kubectl logs`', 'Open the pod’s log with `kubectl logs`'), bi('Команда `kubectl logs` тенантам не разрешена, а причина чаще видна выше, в условиях и HelmRelease.', 'Tenants may not use `kubectl logs`, and the cause is more often visible higher up, in the conditions and the HelmRelease.')],
    ),
    ['cozy.app-diagnosis'],
  ),
];

const BANK = EXAM_QUIZ;
const item = (id: string): QuizItem => {
  const q = BANK.find((x) => x.id === id);
  if (!q) throw new Error(`exam: no quiz item ${id}`);
  return q;
};
const QUIZ_WEIGHT = 3;
const q = (id: string, pool: string): ExamTask => ({ id: id.replace('cozy.q.', 'q-'), weight: QUIZ_WEIGHT, pool, kind: 'quiz', item: item(id) });

/**
 * Eight quiz pools, one question each per variant: every module of the course
 * is asked. Every item is the exam's own (EXAM_QUIZ): the lessons never show
 * it, so a learner meets a new situation, not a question they saw with its
 * explanation (review round 2026-12-23, ЗАД-3/2).
 */
export const QUIZ_POOLS: Record<string, string[]> = {
  // module 1: what a cloud and a platform for building clouds are
  'q-cloud': ['cozy.q.exam-cloud-audit', 'cozy.q.exam-cloud-managed'],
  // module 2: the layers, the data path and the control path
  'q-layers': ['cozy.q.exam-layers-flux', 'cozy.q.exam-layers-talos'],
  // module 2: packages, variants and the catalog
  'q-packages': ['cozy.q.exam-pkg-generic', 'cozy.q.exam-pkg-catalog'],
  // module 3: tenants, quotas down the tree and access levels
  'q-tenant': ['cozy.q.exam-tenant-share', 'cozy.q.exam-tenant-view'],
  // module 4: the order path, the three doors and the state of an application
  'q-order': ['cozy.q.exam-workloads', 'cozy.q.exam-first-look', 'cozy.q.exam-doors-takeover'],
  // module 5: virtual machines
  'q-vm': ['cozy.q.exam-vm-class', 'cozy.q.exam-vm-pod'],
  // module 5: Kubernetes clusters of tenants
  'q-cluster': ['cozy.q.exam-cluster-choice', 'cozy.q.exam-cluster-nodes'],
  // module 6: storage and networking
  'q-infra': ['cozy.q.exam-infra-ingress', 'cozy.q.exam-infra-bucket'],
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
  stuckTask('stuck-cpu', 'payroll', 'payroll.yaml'),
  stuckTask('stuck-memory', 'invoices', 'invoices.yaml'),
  ...Object.entries(QUIZ_POOLS).flatMap(([pool, ids]) => ids.map((id) => q(id, pool))),
];

export const C0_EXAM: Exam = {
  id: 'cozystack-fundamentals.exam',
  block: BLOCK,
  title: bi('Экзамен курса «Основы Cozystack»', 'Course exam: Cozystack Fundamentals'),
  intro: bi(
    'Экзамен идёт на свежей платформе Cozystack в этой вкладке. Шесть задач выполняются на платформе, и засчитывается её состояние: тенанты, приложения, узлы и машины, а не набранные команды. Четыре из них обязательные, по 15\u00a0баллов: тенант с квотой, база данных из манифеста, который вы пишете сами и отправляете через kubectl, машина из диска и обслуживание её узла. Пятая задача, на 10\u00a0баллов, выходит за рамки уроков: поле, которое она требует, вы найдёте в схеме приложения. Шестая, на 6\u00a0баллов, даёт заказ, который не становится готовым: причину нужно найти самому и исправить заказ. Ещё восемь вопросов по всем шести модулям, по 3\u00a0балла, проверяют, как вы понимаете платформу; в уроках этих вопросов не было. Подсказок нет, но справка открыта: `kubectl explain` показывает схему любого приложения, а у команд есть `--help`. Экзамен сдан, если вы набрали не меньше 70\u00a0баллов из 100 и решили все четыре обязательные задачи. В конце будут два вопроса «объясните», которые в баллы не входят: вы отвечаете своими словами, сверяете ответ с ключевыми пунктами и отмечаете те, что назвали, а если в каждом ответе названо не меньше трёх четвертей пунктов, протокол экзамена получает отметку готовности к собеседованию; у каждого вопроса три пункта, так что для отметки нужно назвать все три. Пересдача открывается через сутки, и в ней будут другие имена и параметры.',
    'The exam runs on a fresh Cozystack platform in this tab. Six tasks are done on the platform, and what counts is its state: tenants, applications, nodes and machines, not the commands you typed. Four of them are required, 15 points each: a tenant with a quota, a database from a manifest you write yourself and send with kubectl, a machine from a disk, and the maintenance of its node. The fifth task, worth 10 points, goes beyond the lessons: you find the field it needs in the application schema. The sixth, worth 6 points, gives you an order that does not become ready: you find the cause yourself and fix the order. Eight more questions on all six modules, 3 points each, check how you understand the platform; the lessons did not show these questions. There are no hints, but the documentation is open: `kubectl explain` shows the schema of any application, and commands have `--help`. You pass the exam with at least 70 of 100 points and all four required tasks solved. At the end come two “explain” questions that do not count toward the points: you answer in your own words, compare your answer with the key points and tick the ones you covered, and if each answer covers at least three quarters of its points, your exam report is marked interview-ready; each question has three points, so the mark needs all three. You can retake the exam after 24 hours, with different names and parameters.',
  ),
  story: bi(
    'Облако «Веллума» на Cozystack заработало, и продуктовые команды начали в нём заказывать. Руководитель платформенной команды передаёт вам задачи из системы учёта задач. Служба доставки собрала новую команду маршрутизации, и ей нужен свой тенант с квотой и база данных; на экзамене этот тенант называется `exam`. Базу нужно заказать манифестом, чтобы потом положить его в репозиторий команды, а вторая база, которую команда пыталась заказать сама, так и не заработала. Старый шлюз, который обменивается данными с перевозчиками, работает только на виртуальной машине, и её нужно запустить в том же тенанте. А узел, на котором окажется эта машина, ждёт обслуживания, и перевозчики не должны заметить перерыва в работе шлюза.',
    'Vellum’s cloud on Cozystack is up, and the product teams have started ordering in it. The lead of the platform team hands you tickets from the tracker. The delivery service has put together a new routing team, which needs a tenant of its own with a quota and a database; in the exam this tenant is called `exam`. The database must be ordered from a manifest so that it can go into the team’s repository later, and a second database the team tried to order itself never started working. The old gateway that exchanges data with the carriers runs only on a virtual machine, which has to be set up in the same tenant. And the node this machine lands on is due for maintenance, and the carriers must not notice any downtime of the gateway.',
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
        bi('вместо остановки KubeVirt переносит машину живой миграцией: копирует её память в новый под на другом узле (у машин тенантов Cozystack задаёт для этого стратегию `LiveMigrateIfPossible`, называть её не обязательно)', 'instead of stopping the machine KubeVirt moves it by live migration: it copies the memory into a new pod on another node (Cozystack sets the `LiveMigrateIfPossible` strategy for tenant machines for this; naming it is optional)'),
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
        bi('у базы есть собственная реплика на другом узле, и CloudNativePG переключается на неё при отказе', 'the database has a replica of its own on another node, and CloudNativePG fails over to it'),
        bi('копирование ещё и средствами DRBD замедлило бы запись и умножило бы место на дисках, а надёжности добавило бы немного: её базе уже дают реплики', 'copying with DRBD as well would slow writes down and multiply the disk space, while adding little safety: the replicas already give the database that'),
        bi('у машины реплик нет, поэтому её единственный диск копирует DRBD', 'a machine has no replicas, so DRBD copies its only disk'),
      ],
    },
    {
      id: 'e-platform',
      pool: 'e-platform',
      prompt: bi('Финансовый директор «Веллума» спрашивает: «Мы купили облако?»', 'Vellum’s finance director asks: “Did we buy a cloud?”'),
      keyPoints: [
        bi('Cozystack — платформа для построения облаков, а облаком её делают наши серверы и наша платформенная команда', 'Cozystack is a platform for building clouds, and our servers and our platform team make it a cloud'),
        bi('платформа даёт самообслуживание, то есть команды сами заказывают базы, машины и кластеры в своих тенантах', 'the platform gives self-service: teams order databases, machines and clusters in their tenants themselves'),
        bi('тенанты отделяют команды друг от друга: у каждой команды свои квоты и права, а её сеть отделена от чужих (достаточно назвать два из этих средств)', 'tenants keep teams apart: each team has its own quotas and permissions, and its network is separated from the others (naming two of these means is enough)'),
      ],
    },
    {
      id: 'e-layers',
      pool: 'e-platform',
      prompt: bi('Дежурному ночью пишут: «База не отвечает, и консоль Cozystack не открывается». В каком слое искать причину и почему?', 'At night the on-call engineer gets a message: “The database does not respond, and the Cozystack console does not open.” Which layer do you look in, and why?'),
      keyPoints: [
        bi('на модели слоёв из курса оба признака сразу дают только слои на пути данных под базой и консолью: питание серверов или сеть подов, а на настоящей установке к ним добавляются общий ingress и внешний адрес, через которые идут оба запроса', 'in the course’s model of layers only the data-path layers under both the database and the console give both symptoms at once: the servers’ power or the pod network, and on a real installation the shared ingress and the external address that both requests pass through join them'),
        bi('если бы остановились только тома хранилища, консоль бы работала, а если только cozystack-api, база бы отвечала', 'had only the storage volumes stopped, the console would work, and had only cozystack-api stopped, the database would respond'),
        bi('сначала проверить `kubectl get nodes`: если узлы отвечают, искать в сети', 'check `kubectl get nodes` first: if the nodes respond, look in the network'),
      ],
    },
  ],
  inTab: { widget: 'cozystack.lab', props: { lab: 'c0.exam', mode: 'exam' } },
};

export const C0_EXAMS: Exam[] = [C0_EXAM];
