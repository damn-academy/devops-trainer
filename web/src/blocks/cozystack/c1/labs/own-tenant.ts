// Lab c1.own-tenant «Свой тенант» (module 1, lesson lab-own-tenant), as the
// administrator of tenant academy: the learner reads the quota and finds the
// CPU left for academy's own pods, is refused a child tenant and a Secret,
// finds the tenant's secrets through tenantsecrets, orders Postgres reports
// larger than what is left, finds the pod refused with exceeded quota, deletes
// the empty database and orders it again within the quota until it is Ready.
// Editing the pending order is not enough on a real platform (review round
// 23.12.2026, ФАК-1/9): CloudNativePG 1.30.0 waits while a job has no
// completion (internal/controller/cluster_controller.go, runningJobNames) and
// deletes only completed jobs, and a Job's pod template is immutable, so the
// initdb job keeps asking for the old size; the tenant roles have no rights on
// jobs. Run on a live Cozystack 1.8.0 on 23.12.2026 (cozystack/reviews/round-2026-12-23/
// fix-c1a-live-initdb-*.log): 13 minutes after cpu 6 -> 1 the Cluster had cpu 1 and the initdb
// job still asked for 6 and was refused; the delete waited ~5.5 minutes for the running Helm
// action, and the new order was Ready in 90 seconds. The refusal names either quota: the API server reports the first
// ResourceQuota the pod exceeds, `tenant-quota-allocated` on a clean platform
// and `tenant-quota` when earlier labs left more running (ПРА-3/1).
// Outputs: goldens/1.8.0 transcripts 02, 04, 08 and 09; the refusal of the
// initdb job's pod is transcript 08, lines 84-89. The instance size is given
// by explicit `resources` (one CPU number, as in goldens yaml/postgres-toobig.yaml):
// presets come in module 2 (review-01-methodist, finding 3).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab, LabSetup } from '../../../../engine/cozystack-kw/lab-types';
import { NS, POSTGRES_ORDERS, TENANT_ACADEMY, TENANT_TEAMA, answered, app, choice, ensureOrders, getJson, isTrue, livePods, typedAny, typedOk, type ChoiceOption } from './common';

const ID = 'c1.own-tenant';
const WHO = 'academy-admin';
/**
 * On a clean platform tenant-quota-allocated of academy has limits.cpu 6 (8
 * minus teama's 2) and orders on t1.micro takes 2 x 500m, so 5 are left. A
 * learner who continues the platform of earlier labs has other orders
 * running, so the numbers of the question and the goals are read from the
 * live quota (personas C1, 17.12.2026: «5 CPUs» was accepted while the output
 * said limits.cpu 5/6).
 */
const CLEAN = { allocated: 6, allocatedUsed: 1, quota: 8, quotaUsed: 1, requests: 0.6, requestsUsed: 0.1 };

export const POSTGRES_REPORTS_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  replicas: 1
  size: 2Gi
  resources:
    cpu: ""        # впишите: число процессоров одного экземпляра, например "6"
    memory: 1Gi
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: reports
  namespace: tenant-academy
spec:
  replicas: 1
  size: 2Gi
  resources:
    cpu: ""        # fill in: the CPUs of one instance, for example "6"
    memory: 1Gi
`);

const TENANT_SANDBOX = `apiVersion: apps.cozystack.io/v1alpha1
kind: Tenant
metadata:
  name: sandbox
  namespace: tenant-academy
spec:
  resourceQuotas:
    cpu: "1"
    memory: 1Gi
`;

/** CPU of a quantity in cores: "8", 8, "2500m". */
export function cores(q: unknown): number {
  const s = String(q ?? '').trim();
  if (!s) return NaN;
  return s.endsWith('m') ? Number(s.slice(0, -1)) / 1000 : Number(s);
}

/** The academy quota now: limits.cpu of both quotas and requests.cpu of the allocated one, in cores; the clean platform's before the first facts. */
export function academyQuota(c: CozyFacts | undefined, clean: typeof CLEAN = CLEAN): typeof CLEAN {
  const a = c?.tenants.find((x) => x.name === 'academy' && x.parentNs === 'tenant-root');
  if (!a?.allocatedQuota || !a.quotaObject) return clean;
  const n = (q: Record<string, string> | null | undefined, k: string) => { const v = cores(q?.[k] ?? 0); return Number.isFinite(v) ? v : 0; };
  const reqHard = a.allocatedQuota['requests.cpu'] !== undefined ? a.allocatedQuota : a.quotaObject;
  const reqUsed = a.allocatedQuota['requests.cpu'] !== undefined ? a.allocatedUsed : a.quotaUsed;
  return {
    allocated: n(a.allocatedQuota, 'limits.cpu'), allocatedUsed: n(a.allocatedUsed, 'limits.cpu'),
    quota: n(a.quotaObject, 'limits.cpu'), quotaUsed: n(a.quotaUsed, 'limits.cpu'),
    requests: n(reqHard, 'requests.cpu'), requestsUsed: n(reqUsed, 'requests.cpu'),
  };
}

/** CPUs left for academy's new pods: limits.cpu of tenant-quota-allocated minus what academy's pods take. */
export const freeCpu = (c: CozyFacts | undefined) => { const q = academyQuota(c); return Math.max(0, q.allocated - q.allocatedUsed); };

const num = (x: number, lang: 'ru' | 'en') => { const r = Math.round(x * 1000) / 1000; return lang === 'ru' ? String(r).replace('.', ',') : String(r); };
/** «5 процессоров», «1 процессор», «1,5 процессора» / «5 CPUs». */
export function cpus(x: number): ReturnType<typeof bi> {
  const r = Math.round(x * 1000) / 1000;
  const n = Math.abs(r) % 100, d = n % 10;
  const ru = !Number.isInteger(r) ? 'процессора' : n > 10 && n < 20 ? 'процессоров' : d === 1 ? 'процессор' : d >= 2 && d <= 4 ? 'процессора' : 'процессоров';
  return bi(`${num(r, 'ru')}\u00a0${ru}`, `${num(r, 'en')}\u00a0${r === 1 ? 'CPU' : 'CPUs'}`);
}
export const milli = (x: number) => `${Math.round(x * 1000)}m`;

const reports = (c: CozyFacts) => app(c, 'Postgres', 'reports');
const reportsCpu = (c: CozyFacts) => cores((reports(c)?.spec.resources as { cpu?: unknown } | undefined)?.cpu);
const reportsPods = (c: CozyFacts) => livePods(c).filter((p) => p.ns === NS && p.labels['cnpg.io/cluster'] === 'postgres-reports' && p.phase === 'Running');

const QUOTA_LEFT: ChoiceOption[] = [
  {
    text: (f) => cpus(freeCpu(f?.c)),
    right: true,
    why: (f) => {
      const q = academyQuota(f?.c);
      return bi(
        `В \`tenant-quota-allocated\` лимит ${cpus(q.allocated).ru}: квота academy без процессоров, выданных teama. Поды academy уже занимают из него ${cpus(q.allocatedUsed).ru}, так что для новых подов остаётся ${cpus(freeCpu(f?.c)).ru}.`,
        `The limit in \`tenant-quota-allocated\` is ${cpus(q.allocated).en}: academy’s quota without the CPUs given to teama. Academy’s pods already take ${cpus(q.allocatedUsed).en} of it, so ${cpus(freeCpu(f?.c)).en} are left for new pods.`,
      );
    },
  },
  {
    text: (f) => { const q = academyQuota(f?.c); return cpus(Math.max(0, q.quota - q.quotaUsed)); },
    right: false,
    why: bi('Это остаток в `tenant-quota`, но два процессора из восьми выданы дочернему тенанту teama, и поды academy их занять не могут. Остаток для своих подов показывает меньшая квота, `tenant-quota-allocated`.', 'That is what `tenant-quota` has left, but two of the eight CPUs are given to the child tenant teama, and academy’s pods cannot take them. What is left for your own pods is shown by the smaller quota, `tenant-quota-allocated`.'),
  },
  {
    text: (f) => { const q = academyQuota(f?.c); const x = milli(Math.max(0, q.requests - q.requestsUsed)); return bi(x, x); },
    right: false,
    why: bi('Это остаток запросов процессора (`requests.cpu`). Квота тенанта ограничивает и запросы, и лимиты, а заказ базы упирается в лимиты: при настройках платформы по умолчанию запрос пода в десять раз меньше его лимита.', 'That is what is left of CPU requests (`requests.cpu`). The tenant quota limits both requests and limits, and a database order runs into the limits: with the default settings a pod’s request is a tenth of its limit.'),
  },
];

/** Reports, if it is the C0 lab's database (no `resources`): the lab starts without it. */
async function removeOldReports(p: LabSetup): Promise<void> {
  const r = await getJson(p, 'postgreses.apps.cozystack.io', '-n', NS, 'reports');
  if (!r || r.spec?.resources) return;
  await p.kubectl(['delete', 'postgreses.apps.cozystack.io', '-n', NS, 'reports', '--wait=false']);
  await p.until(bi('удалена база reports', 'postgreses/reports deleted'), async () => !(await getJson(p, 'postgreses.apps.cozystack.io', '-n', NS, 'reports')));
}

export const ownTenant: CozyLab = {
  id: ID,
  title: bi('Свой тенант', 'Your own tenant'),
  intro: bi(
    'Команда «Заказы» компании «Веллум» получила тенант academy и хочет знать его границы до того, как запустит в нём сервис. От имени администратора тенанта вы найдёте остаток квоты, увидите, какие команды платформа не пропустит, найдёте секреты тенанта, закажете базу больше остатка и сами закажете её заново так, чтобы она поместилась в квоту.',
    'Vellum’s Orders team got the academy tenant and wants to know its boundaries before running a service in it. As the tenant administrator you will find what is left of the quota, see which commands the platform does not let through, find the tenant’s secrets, order a database larger than what is left and order it again yourself so that it fits the quota.',
  ),
  identity: WHO,
  panel: 'terminal',
  prepare: [TENANT_ACADEMY, TENANT_TEAMA, POSTGRES_ORDERS],
  async setup(p) {
    await ensureOrders(p);
    await removeOldReports(p);
  },
  files: { 'postgres-reports.yaml': POSTGRES_REPORTS_BLANK, 'tenant-sandbox.yaml': TENANT_SANDBOX },
  // Recorded on the in-tab platform of this lab (Cozystack 1.8.0, cozy.wasm) after the reference path of part «big»:
  // the database reports with cpu "6" in tenant-academy, refused by the quota without teama's share.
  sample: {
    command: 'kubectl get events -n tenant-academy | grep exceeded',
    output: '1s          Warning   FailedCreate           job/postgres-reports-1-initdb                      Error creating: pods "postgres-reports-1-initdb-jt64p" is forbidden: exceeded quota: tenant-quota-allocated, requested: limits.cpu=6,requests.cpu=600m, used: limits.cpu=1,requests.cpu=100m, limited: limits.cpu=6,requests.cpu=600m',
  },
  parts: [
    {
      id: 'quota',
      title: bi('Квота тенанта', 'The tenant’s quota'),
      minutes: '0–8',
      body: [
        bi(
          'Вы работаете в терминале от имени `erin@example.org`, администратора тенанта academy с уровнем доступа `admin`. Команде нужно знать, сколько ещё можно заказать, прежде чем заказ упрётся в квоту. Выведите квоты тенанта командой `kubectl get resourcequota -n tenant-academy`. Строк в ответе две: `tenant-quota` описывает всю квоту academy, а `tenant-quota-allocated` — квоту без той части, которую academy выдала дочернему тенанту teama. Столбец LIMIT показывает, сколько лимитов занято и сколько разрешено, например `limits.cpu: 1/6`.',
          'You work in the terminal as `erin@example.org`, the administrator of the academy tenant with the `admin` access level. The team needs to know how much more it can order before an order runs into the quota. List the tenant’s quotas with `kubectl get resourcequota -n tenant-academy`. The response has two lines: `tenant-quota` describes all of academy’s quota, and `tenant-quota-allocated` the quota without the part academy gave to the child tenant teama. The LIMIT column shows how much of the limits is used and how much is allowed, for example `limits.cpu: 1/6`.',
        ),
        choice(`${ID}/quota-left`, bi('Сколько лимитов процессора свободно для новых подов academy?', 'How much CPU limit is free for academy’s new pods?'), QUOTA_LEFT),
      ],
      goals: [
        {
          id: 'quota-read',
          text: bi('Квоты тенанта academy выведены', 'You listed the quotas of the academy tenant'),
          hint: bi('Наберите `kubectl get resourcequota -n tenant-academy`.', 'Type `kubectl get resourcequota -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\b(get|describe)\s+(resourcequotas?|quota)\b/, ['tenant-quota-allocated'], WHO),
        },
        {
          id: 'quota-left',
          text: bi('Найдено, сколько процессора свободно для новых подов academy', 'You found how much CPU is free for academy’s new pods'),
          hint: bi('Ответьте на вопрос под текстом шага. Смотрите на меньшую из двух квот и на лимиты, а не на запросы.', 'Answer the question below the step’s text. Look at the smaller of the two quotas and at the limits, not the requests.'),
          check: (f) => f.done.has('quota-read') && answered(`${ID}/quota-left`),
        },
      ],
    },
    {
      id: 'refused',
      title: bi('Чего команде нельзя', 'What the team may not do'),
      minutes: '8–15',
      body: [
        bi(
          'Попробуйте две вещи, которые в своём кластере вы делали бы не задумываясь. Создайте дочерний тенант из готового файла командой `kubectl apply -f tenant-sandbox.yaml`, а потом попробуйте прочитать секреты пространства имён командой `kubectl get secrets -n tenant-academy`. Обе команды получат ответ Forbidden. Первую не пропустит RBAC, потому что создавать тенанты может только уровень `super-admin`. Вторую не пропустит потому, что объекты Secret в пространстве имён тенанта не читает ни один уровень доступа тенанта.',
          'Try two things you would do without a second thought in your own cluster. Create a child tenant from the prepared file with `kubectl apply -f tenant-sandbox.yaml`, and then try to read the namespace’s secrets with `kubectl get secrets -n tenant-academy`. Both commands get a Forbidden response. RBAC rejects the first one because only the `super-admin` access level may create tenants. It rejects the second one because no access level of the tenant reads Secret objects in the tenant’s namespace.',
        ),
      ],
      goals: [
        {
          id: 'no-tenant',
          text: bi('Получен отказ при создании дочернего тенанта', 'Rejected when creating a child tenant'),
          hint: bi('Наберите `kubectl apply -f tenant-sandbox.yaml`.', 'Type `kubectl apply -f tenant-sandbox.yaml`.'),
          check: (f) => {
            const x = typedAny(f.c, /\bkubectl\s+(apply|create)\b.*tenant-sandbox/, [/forbidden/i], WHO);
            return !!x && x.exit > 0 && !f.c.tenants.some((t) => t.name === 'sandbox');
          },
        },
        {
          id: 'no-secret',
          text: bi('Получен отказ при чтении Secret', 'Rejected when reading a Secret'),
          hint: bi('Наберите `kubectl get secrets -n tenant-academy`.', 'Type `kubectl get secrets -n tenant-academy`.'),
          check: (f) => {
            const x = typedAny(f.c, /\bget\s+(secrets?)\b/, [/forbidden/i], WHO);
            return !!x && x.exit > 0;
          },
        },
      ],
    },
    {
      id: 'tenantsecrets',
      title: bi('Секреты тенанта', 'The tenant’s secrets'),
      minutes: '15–20',
      body: [
        bi(
          'Секреты, которые тенанту положено видеть, отдаёт ресурс `tenantsecrets` из группы `core.cozystack.io`. Выведите их список командой `kubectl get tenantsecrets -n tenant-academy` и найдите среди них kubeconfig тенанта и сертификат базы `orders`, по которому клиенты базы проверяют её сервер. Секрета с токеном сервисной учётной записи `tenant-academy` в списке нет: платформа «Веллума» впускает людей через Keycloak, а такой токен чарт `info` создаёт только без Keycloak, как вы видели в уроке «Как войти».',
          'The secrets the tenant is meant to see are served by the `tenantsecrets` resource of the `core.cozystack.io` group. List them with `kubectl get tenantsecrets -n tenant-academy` and find the tenant’s kubeconfig and the certificate of the `orders` database among them; the database’s clients check its server with that certificate. The list has no secret with the token of the service account `tenant-academy`: the Vellum platform signs people in through Keycloak, and the `info` chart creates that token only without Keycloak, as you saw in the lesson “How to sign in”.',
        ),
      ],
      goals: [
        {
          id: 'tenantsecrets',
          text: bi('Секреты тенанта найдены через tenantsecrets', 'You found the tenant’s secrets through tenantsecrets'),
          hint: bi('Наберите `kubectl get tenantsecrets -n tenant-academy`.', 'Type `kubectl get tenantsecrets -n tenant-academy`.'),
          check: (f) => !!typedOk(f.c, /\bget\s+tenantsecrets?(\.core\.cozystack\.io)?\b/, ['postgres-orders', /kubeconfig/], WHO),
        },
      ],
    },
    {
      id: 'big',
      title: bi('Заказ больше квоты', 'An order larger than the quota'),
      minutes: '20–30',
      body: [
        bi(
          'В домашней папке лежит заготовка `postgres-reports.yaml`: база `reports` из одного экземпляра, у которой размер экземпляра задан явно, полем `resources`. В нём не заполнено число процессоров `cpu`. Откройте файл командой `nano postgres-reports.yaml` и впишите шесть процессоров, `"6"` в кавычках: столько просит отдел отчётов, а свободно меньше, как вы нашли в первой части. Сохраните файл сочетанием Ctrl+S, выйдите сочетанием Ctrl+X и закажите базу командой `kubectl apply -f postgres-reports.yaml`.',
          'Your home directory has a draft, `postgres-reports.yaml`: the `reports` database with one instance, whose instance size is given explicitly in the `resources` field. Its number of CPUs, `cpu`, is left empty. Open the file with `nano postgres-reports.yaml` and fill in six CPUs, `"6"` in quotes: that is what the reporting team asks for, and fewer are free, as you found in the first part. Save the file with Ctrl+S, leave with Ctrl+X and order the database with `kubectl apply -f postgres-reports.yaml`.',
        ),
        bi(
          'API примет заказ, потому что квота тенанта проверяет поды, а не приложения. Убедитесь в этом командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy`, а потом найдите, почему у базы нет ни одного пода. Выведите условия базы командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -o jsonpath=\'{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}\'`: платформа выполняет установку с таймаутом в 10\u00a0минут и ждёт поды базы. Объект Cluster оператора CloudNativePG, в котором видна фаза установки, администратору тенанта недоступен, поэтому причину ищите в событиях пространства имён: `kubectl get events -n tenant-academy`. Отказ записан в событии задания `postgres-reports-1-initdb`: это задание создаёт базу перед первым экземпляром, и его под получает тот же размер, что и экземпляр. В событии названа одна квота, та, которую под превысил первой: на чистой платформе это `tenant-quota-allocated`, а если прошлые лабораторные оставили в тенанте работающие приложения, может оказаться и `tenant-quota`.',
          'The API accepts the order: the tenant quota checks pods, not applications. Make sure of it with `kubectl get postgreses.apps.cozystack.io -n tenant-academy`, and then find why the database has no pod at all. Print the database’s conditions with `kubectl get postgreses.apps.cozystack.io -n tenant-academy reports -o jsonpath=\'{range .status.conditions[*]}{.type}={.status} {.reason}: {.message}{"\\n"}{end}\'`: the platform runs the install with a 10-minute timeout and waits for the database’s pods. The CloudNativePG Cluster object, which shows the install phase, is not readable for a tenant administrator, so look for the reason in the namespace’s events: `kubectl get events -n tenant-academy`. The rejection is in an event of the `postgres-reports-1-initdb` job: this job creates the database before the first instance, and its pod gets the same size as the instance. The event names one quota, the first one the pod exceeds: on a clean platform it is `tenant-quota-allocated`, and if earlier labs left applications running in the tenant, it may be `tenant-quota`.',
        ),
      ],
      goals: [
        {
          id: 'big-accepted',
          text: bi('База reports больше остатка квоты принята API', 'The `reports` database, larger than what is left of the quota, is accepted by the API'),
          hint: bi('Впишите в `postgres-reports.yaml` значение `cpu: "6"` и наберите `kubectl apply -f postgres-reports.yaml`.', 'Put `cpu: "6"` into `postgres-reports.yaml` and type `kubectl apply -f postgres-reports.yaml`.'),
          check: (f) => {
            const a = reports(f.c);
            return !!a && reportsCpu(f.c) * Number(a.spec.replicas ?? 1) > freeCpu(f.c) && reportsPods(f.c).length === 0;
          },
        },
        {
          id: 'big-event',
          text: bi('Найдено событие exceeded quota у задания базы reports', 'You found the exceeded quota event of the `reports` database’s job'),
          hint: bi('Наберите `kubectl get events -n tenant-academy` и найдите строку задания `postgres-reports-1-initdb`.', 'Type `kubectl get events -n tenant-academy` and find the line of the `postgres-reports-1-initdb` job.'),
          check: (f) => f.done.has('big-accepted') && !!typedOk(f.c, /\b(get\s+(events?|ev)|describe|events)\b/, [/postgres-reports-1-initdb[\s\S]*exceeded quota: tenant-quota\b|exceeded quota: tenant-quota\b[\s\S]*postgres-reports-1-initdb/], WHO),
        },
      ],
    },
    {
      id: 'fix',
      title: bi('Заказать базу заново в пределах квоты', 'Order the database again within the quota'),
      minutes: '30–45',
      body: [
        bi(
          'Первое, что хочется сделать, — уменьшить число процессоров в том же заказе. Платформа примет правку и при следующей попытке установки перенесёт новый размер в объект Cluster, но базу это не запустит. Оператор CloudNativePG не создаёт экземпляр, пока задание `postgres-reports-1-initdb` не завершилось, а шаблон пода в уже созданном задании Kubernetes изменить нельзя, поэтому задание продолжит просить шесть процессоров, и квота продолжит его отклонять. Удалить задание администратор тенанта не может, потому что на задания у ролей тенанта прав нет. Данных в базе ещё нет, поэтому её удаляют целиком командой `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports` и заказывают заново с размером, который помещается в квоту. Вместе с приложением платформа удаляет релиз Helm, объект Cluster и его задание.',
          'The first thing you want to do is lower the number of CPUs in the same order. The platform accepts the change and copies the new size into the Cluster object at the next install attempt, but that does not start the database. The CloudNativePG operator does not create an instance until the `postgres-reports-1-initdb` job has completed, and the pod template of a Kubernetes job that already exists cannot be changed, so the job keeps asking for six CPUs and the quota keeps rejecting it. A tenant administrator cannot delete the job, because the tenant roles have no permissions on jobs. The database has no data yet, so you delete it as a whole with `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports` and order it again with a size that fits the quota. Together with the application the platform deletes the Helm release, the Cluster object and its job.',
        ),
        bi(
          'Дальше решите задачу сами, без готовой команды. Сделайте так, чтобы база `reports` стала Ready и WorkloadsReady, не трогая квоту тенанта. Остаток квоты вы нашли в первой части. Учтите, что после установки чарт запускает служебные задания с лимитом в один процессор, пока экземпляр базы уже работает, поэтому заказ, который займёт весь остаток до последнего процессора, снова остановится, теперь на задании. Команда `kubectl delete` возвращает приглашение только тогда, когда база исчезла, а это занимает до десяти минут. Если прервать ожидание сочетанием Ctrl+C, удаление продолжится, и всё это время база остаётся в выводе `kubectl get postgreses.apps.cozystack.io -n tenant-academy`. Платформа не прерывает попытку установки, которая шла в момент удаления, а дожидается её конца, то есть отказа по истечении десяти минут, и только потом удаляет релиз Helm, задание и заявку на том. Новый заказ в это время не принимается: `kubectl apply -f postgres-reports.yaml` выводит предупреждение `Warning: Detected changes to resource reports which is currently being deleted.`, а если размер в файле тот же, что вы уже вписали, отвечает `unchanged`. Новой базы такая команда не создаёт, потому что обращается к тому же объекту, который удаляется. Поэтому дождитесь, пока база пропадёт из списка, и только тогда отправьте заказ снова: новая база становится готовой примерно через две минуты. Старые отказы задания с шестью процессорами ещё будут видны в событиях, потому что Kubernetes хранит события около часа. Если вы продолжаете платформу прошлых лабораторных и в первой части свободных процессоров оказалось меньше двух, базе не хватит места при любом размере: сначала освободите квоту, удалив то, что прошлые работы просили удалить, или остановив машину `billing` полем `runStrategy: Halted`.',
          'From here, solve the task yourself, with no command given. Make the `reports` database Ready and WorkloadsReady without touching the tenant’s quota. You found what is left of the quota in the first part. Keep in mind that after the install the chart runs helper jobs with a limit of one CPU while the database instance is already running, so an order that takes every last CPU of what is left stops again, this time at a job. `kubectl delete` gives the prompt back only once the database is gone, which takes up to ten minutes. If you stop the wait with Ctrl+C, the deletion goes on, and all that time the database stays in the output of `kubectl get postgreses.apps.cozystack.io -n tenant-academy`. The platform does not interrupt the install attempt that was running at the moment of deletion: it waits for that attempt to end, which means failing after its ten-minute timeout, and only then deletes the Helm release, the job and the volume claim. A new order is not accepted in that time: `kubectl apply -f postgres-reports.yaml` prints the warning `Warning: Detected changes to resource reports which is currently being deleted.` and, if the size in the file is the one you already put there, answers `unchanged`. The command creates no new database, because it addresses the same object that is being deleted. So wait until the database is gone from the list and only then send the order again: the new database becomes ready in about two minutes. The old rejections of the job with six CPUs stay visible in the events, because Kubernetes keeps events for about an hour. If you continue the platform of earlier labs and the first part showed fewer than two free CPUs, the database will not fit at any size: free the quota first by deleting what earlier labs asked you to delete, or by stopping the `billing` machine with `runStrategy: Halted`.',
        ),
      ],
      goals: [
        {
          id: 'fixed',
          text: bi('База reports заказана заново, помещается в квоту и готова', 'The `reports` database is ordered again, fits the quota and is ready'),
          hint: bi('Удалите заказ `reports` целиком, как сказано в тексте шага, и дождитесь, пока он пропадёт из списка приложений: пока платформа доводит до конца начатую попытку установки, это занимает до десяти минут, и повторный заказ в это время новой базы не создаёт. Экземпляру можно отдать остаток процессора из первой части без одного: этот процессор займут служебные задания чарта. Впишите новое число в `postgres-reports.yaml` и закажите базу снова.', 'Delete the `reports` order as a whole, as the step’s text says, and wait until it is gone from the list of applications: while the platform finishes the install attempt that was running, this takes up to ten minutes, and ordering again in that time creates no new database. The instance can get what was left of the CPU in the first part minus one: that CPU goes to the chart’s helper jobs. Put the new number into `postgres-reports.yaml` and order the database again.'),
          answer: bi('Удалите базу командой `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. На чистой платформе свободно пять процессоров, и один из них нужен служебным заданиям, которые выполняются по одному, поэтому экземпляру остаётся четыре. Когда база пропадёт из списка, впишите в `postgres-reports.yaml` значение `cpu: "4"` и наберите `kubectl apply -f postgres-reports.yaml`. Если в первой части свободных процессоров оказалось другое число, впишите его без одного.', 'Delete the database with `kubectl delete postgreses.apps.cozystack.io -n tenant-academy reports`. On a clean platform five CPUs are free, and one of them is needed by the helper jobs, which run one at a time, so four are left for the instance. Once the database is gone from the list, put `cpu: "4"` into `postgres-reports.yaml` and type `kubectl apply -f postgres-reports.yaml`. If the first part showed another number of free CPUs, put that number minus one.'),
          check: (f) => {
            const a = reports(f.c);
            const academy = f.c.tenants.find((x) => x.name === 'academy' && x.parentNs === 'tenant-root');
            // A database stuck on the old initdb job never gets here, so Ready means it was ordered again within the quota.
            return f.done.has('big-event') && !!a && isTrue(a) && isTrue(a, 'workloadsReady') && String(academy?.quotas.cpu) === '8';
          },
        },
      ],
    },
  ],
};
