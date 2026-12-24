// Lab 3 «Тенант для команды» (module 3): the learner fills in the quota of
// tenant academy, finds its namespace, ingress label and tenant-quota, sees
// the tenant admin refused, creates the child tenant teama as the
// super-admin, sees the hierarchical quota at work (tenant-quota-allocated,
// a child asking for more than academy has left is refused at admission)
// and on their own creates teamb within what is left.
// Outputs: goldens/1.8.0 transcripts 02, 08 and 09.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, TenantFact } from '../../../../engine/cozystack-kw/lab-types';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { TENANT_ACADEMY_BLANK, TENANT_TEAMA_BLANK, TENANT_TOOBIG, sameQuantity, typedOk } from './common';

const academy = (c: CozyFacts): TenantFact | undefined => c.tenants.find((t) => t.name === 'academy' && t.parentNs === 'tenant-root');
const teama = (c: CozyFacts): TenantFact | undefined => c.tenants.find((t) => t.name === 'teama' && t.parentNs === 'tenant-academy');
const teamb = (c: CozyFacts): TenantFact | undefined => c.tenants.find((t) => t.name === 'teamb' && t.parentNs === 'tenant-academy');
/** The words cozystack-api ends a hierarchical quota refusal with (pkg/registry/apps/application/quota.go, transcript 08). */
export const QUOTA_REFUSAL = 'a tenant may not be granted more quota than its nearest ancestor bounding a resource has left';

export const tenant: CozyLab = {
  id: 'c0.tenant',
  title: bi('Тенант для команды', 'A tenant for a team'),
  intro: bi(
    'Учебная команда «Веллума» просит у платформенной команды свой тенант. Вы допишете манифест тенанта academy с квотой и создадите его, найдёте его пространство имён, метку ingress и объект квоты, убедитесь, что администратор тенанта не может создать дочерний тенант, создадите дочерний тенант teama от имени суперадминистратора и увидите, как квота academy делится между тенантами.',
    'Vellum’s training team asks the platform team for a tenant of its own. You will finish the manifest of the academy tenant with its quota and create it, find its namespace, ingress label and quota object, make sure that a tenant administrator cannot create a child tenant, create the child tenant teama as the super-admin, and see how the quota of academy is shared between tenants.',
  ),
  identity: 'platform-admin',
  files: { 'tenant-academy.yaml': TENANT_ACADEMY_BLANK, 'tenant-teama.yaml': TENANT_TEAMA_BLANK, 'tenant-toobig.yaml': TENANT_TOOBIG },
  sample: {
    command: 'kubectl get resourcequota -n tenant-academy',
    output: 'NAME           REQUEST                                                                          LIMIT                                    AGE\ntenant-quota   requests.cpu: 0/800m, requests.memory: 0/17179869184, requests.storage: 0/60Gi   limits.cpu: 0/8, limits.memory: 0/16Gi   8s',
  },
  parts: [
    {
      id: 'create',
      title: bi('Тенант academy с квотой', 'The academy tenant with a quota'),
      minutes: '0–10',
      body: [
        bi(
          'Тенант — это приложение каталога, как и база данных, поэтому его заказывают тем же способом. В домашней папке лежит заготовка манифеста `tenant-academy.yaml`: в ней тенант `academy` создаётся в пространстве имён `tenant-root`, то есть внутри корневого тенанта, а значения квоты `resourceQuotas` оставлены пустыми. Откройте файл в редакторе командой `nano tenant-academy.yaml` и впишите квоту, о которой просит команда: восемь процессоров (`"8"`), 16 ГиБ памяти (`16Gi`) и 60 ГиБ хранилища (`60Gi`). Сохраните файл сочетанием Ctrl+S и выйдите из редактора сочетанием Ctrl+X.',
          'A tenant is a catalog application, just like a database, so it is ordered the same way. Your home directory has a draft manifest, `tenant-academy.yaml`: it creates the `academy` tenant in the `tenant-root` namespace, that is, inside the root tenant, and leaves the values of `resourceQuotas` empty. Open the file in the editor with `nano tenant-academy.yaml` and fill in the quota the team asks for: eight CPUs (`"8"`), 16 GiB of memory (`16Gi`) and 60 GiB of storage (`60Gi`). Save the file with Ctrl+S and leave the editor with Ctrl+X.',
        ),
        bi(
          'Отправьте манифест командой `kubectl apply -f tenant-academy.yaml` и следите за готовностью командой `kubectl get tenants.apps.cozystack.io -n tenant-root`: через несколько секунд у `academy` в столбце READY появится True. Если оставить поле пустым, API откажет и назовёт поле, которое не прошло проверку. Тот же тенант можно создать и в консоли, в каталоге или на странице тенантов, задав те же значения квоты.',
          'Send the manifest with `kubectl apply -f tenant-academy.yaml` and watch it become ready with `kubectl get tenants.apps.cozystack.io -n tenant-root`: within a few seconds `academy` shows True in the READY column. If a field stays empty, the API rejects the manifest and names the field that failed the check. You can also create the same tenant in the console, from the catalog or the tenants page, with the same quota values.',
        ),
      ],
      goals: [
        {
          id: 'academy',
          text: bi('Тенант academy с квотой в 8 процессоров, 16 ГиБ памяти и 60 ГиБ хранилища готов', 'The `academy` Tenant is ready, with a quota of 8 CPUs, 16 GiB of memory and 60 GiB of storage'),
          hint: bi('Впишите квоту командой `nano tenant-academy.yaml`, затем наберите `kubectl apply -f tenant-academy.yaml`.', 'Fill in the quota with `nano tenant-academy.yaml`, then type `kubectl apply -f tenant-academy.yaml`.'),
          check: (f) => {
            const t = academy(f.c);
            return !!t && t.ready && sameQuantity(t.quotas.cpu, 8) && sameQuantity(t.quotas.memory, '16Gi') && sameQuantity(t.quotas.storage, '60Gi');
          },
        },
      ],
    },
    {
      id: 'namespace',
      title: bi('Пространство имён и квота', 'The namespace and the quota'),
      minutes: '10–20',
      body: [
        bi(
          'Чарт тенанта создал пространство имён `tenant-academy`. Выведите его метки командой `kubectl get namespace tenant-academy --show-labels` и найдите `namespace.cozystack.io/ingress=tenant-root`: своего ingress у тенанта нет, и запросы к его сайтам будет принимать ingress корневого тенанта. Так же записаны и другие наследуемые сервисы: мониторинг, etcd и хранилище SeaweedFS.',
          'The tenant chart created the `tenant-academy` namespace. Show its labels with `kubectl get namespace tenant-academy --show-labels` and find `namespace.cozystack.io/ingress=tenant-root`: the tenant has no ingress of its own, so the ingress of the root tenant will take the requests to its websites. The other inherited services are recorded the same way: monitoring, etcd and the SeaweedFS storage.',
        ),
        bi(
          'Квота тенанта стала объектом ResourceQuota с именем `tenant-quota`. Команда `kubectl get resourcequota -n tenant-academy` покажет его пределы: восемь процессоров и 16 ГиБ памяти стали пределами limits, предел запросов процессора (requests) платформа сделала в десять раз меньше, а хранилище стало пределом `requests.storage`.',
          'The tenant’s quota became a ResourceQuota object named `tenant-quota`. The `kubectl get resourcequota -n tenant-academy` command shows its limits: eight CPUs and 16 GiB of memory became limits, the platform made the limit on CPU requests ten times lower, and the storage became the limit `requests.storage`.',
        ),
      ],
      goals: [
        {
          id: 'ns-label',
          text: bi('Найти метку ingress пространства имён tenant-academy', 'Find the ingress label of the `tenant-academy` namespace'),
          hint: bi('Наберите `kubectl get namespace tenant-academy --show-labels`.', 'Type `kubectl get namespace tenant-academy --show-labels`.'),
          check: (f) => {
            const t = academy(f.c);
            return !!t && t.nsExists && t.nsLabels['namespace.cozystack.io/ingress'] === 'tenant-root' && !!typedOk(f.c, /tenant-academy/, [/namespace\.cozystack\.io\/ingress["=:\s]+"?tenant-root/]);
          },
        },
        {
          id: 'quota',
          text: bi('Найти объект tenant-quota с пределами тенанта', 'Find the `tenant-quota` object with the tenant’s limits'),
          hint: bi('Наберите `kubectl get resourcequota -n tenant-academy`.', 'Type `kubectl get resourcequota -n tenant-academy`.'),
          check: (f) => {
            const q = academy(f.c)?.quotaObject;
            return !!q && q['limits.cpu'] === '8' && q['limits.memory'] === '16Gi' && q['requests.storage'] === '60Gi' && !!typedOk(f.c, /\b(resourcequotas?|quota)\b/, ['tenant-quota']);
          },
        },
      ],
    },
    {
      id: 'access',
      title: bi('Кто может создать дочерний тенант', 'Who may create a child tenant'),
      minutes: '20–30',
      body: [
        bi(
          'Теперь посмотрите на тенант глазами его администратора. В строке «Работать как» над консолью выберите `erin@example.org`, администратора тенанта academy, и попробуйте создать дочерний тенант из второй заготовки: `kubectl apply -f tenant-teama.yaml`. Роль `cozy:tenant:admin` разрешает заказывать приложения, но не тенанты, поэтому API ответит ошибкой Forbidden ещё до проверки полей.',
          'Now look at the tenant through its administrator’s eyes. In the “Act as” bar above the console, choose `erin@example.org`, the administrator of the academy tenant, and try to create a child tenant from the second draft: `kubectl apply -f tenant-teama.yaml`. The `cozy:tenant:admin` role allows ordering applications but not tenants, so the API responds with a Forbidden error before it checks any field.',
        ),
        bi(
          'Дочерние тенанты создаёт суперадминистратор. Выберите `dana@example.org`, суперадминистратора academy, и допишите в `tenant-teama.yaml` квоту команды teama: два процессора и 4 ГиБ памяти. Хранилище в этой квоте не указано, поэтому teama будет пользоваться хранилищем academy вместе с ней. Отправьте манифест той же командой и выведите все тенанты командой `kubectl get tenants.apps.cozystack.io -n tenant-academy`. Пространство имён нового тенанта называется `tenant-academy-teama`: имя дочернего тенанта приписывается к имени родителя.',
          'Child tenants are created by the super-admin. Choose `dana@example.org`, the super-admin of academy, and fill in the quota of team teama in `tenant-teama.yaml`: two CPUs and 4 GiB of memory. This quota names no storage, so teama will share the storage of academy with it. Send the manifest with the same command and list the tenants with `kubectl get tenants.apps.cozystack.io -n tenant-academy`. The new tenant’s namespace is called `tenant-academy-teama`: the child’s name is appended to the parent’s.',
        ),
      ],
      goals: [
        {
          id: 'forbidden',
          text: bi('Администратор тенанта получил отказ при создании дочернего тенанта', 'The tenant administrator was rejected when creating a child tenant'),
          hint: bi('Выберите erin@example.org в строке «Работать как» и наберите `kubectl apply -f tenant-teama.yaml`.', 'Choose erin@example.org in the “Act as” bar and type `kubectl apply -f tenant-teama.yaml`.'),
          check: (f) =>
            f.c.typed.some((t) => t.who === 'academy-admin' && t.exit !== 0 && /\b(apply|create)\b/.test(t.line) && /forbidden/i.test(t.out) && /"tenants"/.test(t.out)) &&
            !f.c.apps.some((a) => a.kind === 'Tenant' && a.ns === 'tenant-academy' && a.createdBy === 'erin@example.org'),
        },
        {
          id: 'teama',
          text: bi('Суперадминистратор создал тенант teama с квотой в два процессора и 4 ГиБ памяти, и тенант готов', 'The super-admin created the `teama` tenant with a quota of two CPUs and 4 GiB of memory, and the tenant is ready'),
          hint: bi('Выберите dana@example.org, допишите квоту командой `nano tenant-teama.yaml` и наберите `kubectl apply -f tenant-teama.yaml`.', 'Choose dana@example.org, fill in the quota with `nano tenant-teama.yaml` and type `kubectl apply -f tenant-teama.yaml`.'),
          check: (f) => {
            const t = teama(f.c);
            const a = f.c.apps.find((x) => x.kind === 'Tenant' && x.name === 'teama' && x.ns === 'tenant-academy');
            return !!t && t.ready && t.namespace === 'tenant-academy-teama' && t.nsExists && sameQuantity(t.quotas.cpu, 2) && sameQuantity(t.quotas.memory, '4Gi') && a?.createdBy === 'dana@example.org';
          },
        },
      ],
    },
    {
      id: 'hierarchy',
      title: bi('Квота делится между тенантами', 'The quota is shared between tenants'),
      minutes: '30–45',
      body: [
        bi(
          'Квота teama не добавилась к квоте academy, а вычлась из неё: дочерний тенант получает свою долю из квоты ближайшего предка, который ограничивает тот же ресурс. Как квота поделена, контроллер квот тенантов записывает в объекты `tenant-quota-allocated`. Выведите квоты обоих тенантов командами `kubectl get resourcequota -n tenant-academy` и `kubectl get resourcequota -n tenant-academy-teama`. У academy в `tenant-quota-allocated` осталось шесть процессоров и 12 ГиБ памяти, а у teama этот объект ограничивает только хранилище, которое она берёт у academy.',
          'The quota of teama was not added to the quota of academy but taken out of it: a child tenant gets its share from the quota of its nearest ancestor that bounds the same resource. The tenant quota controller writes how the quota is split into `tenant-quota-allocated` objects. Show the quotas of both tenants with `kubectl get resourcequota -n tenant-academy` and `kubectl get resourcequota -n tenant-academy-teama`. In `tenant-quota-allocated`, academy has six CPUs and 12 GiB of memory left, while for teama this object bounds only the storage it takes from academy.',
        ),
        bi(
          'В домашней папке лежит манифест `tenant-toobig.yaml`: тенант `toobig` просит 20 процессоров и 64 ГиБ памяти, то есть больше, чем есть у academy. От имени `dana@example.org` отправьте его командой `kubectl apply -f tenant-toobig.yaml`. Cozystack проверяет квоту при приёме заказа, поэтому API откажет сразу и не создаст ни тенант, ни HelmRelease. В сообщении об ошибке сказано, сколько осталось у academy, сколько уже отдано дочерним тенантам и сколько занято её приложениями.',
          'Your home directory has the manifest `tenant-toobig.yaml`: The `toobig` tenant asks for 20 CPUs and 64 GiB of memory, which is more than academy has. As `dana@example.org`, send it with `kubectl apply -f tenant-toobig.yaml`. Cozystack checks the quota when it accepts the order, so the API rejects at once and creates neither the tenant nor a HelmRelease. The error message says how much academy has left, how much is already given to child tenants and how much its applications use.',
        ),
        bi(
          'Последнюю задачу решите сами. Учебной команде нужен ещё один тенант, `teamb`, с квотой в один процессор и 2 ГиБ памяти. Напишите его манифест и создайте тенант от имени суперадминистратора. Эта квота тоже вычтется из квоты academy, и если запросить больше, чем осталось, API ответит тем же отказом, что и на `toobig`.',
          'Solve the last task on your own. The training team needs one more tenant, `teamb`, with a quota of one CPU and 2 GiB of memory. Write its manifest and create the tenant as the super-admin. This quota is also taken out of the quota of academy, and if you ask for more than is left, the API rejects the same way it rejected `toobig`.',
        ),
      ],
      goals: [
        {
          id: 'allocated',
          text: bi('Объект tenant-quota-allocated тенанта teama найден', 'You found the `tenant-quota-allocated` object of the teama tenant'),
          hint: bi('Наберите `kubectl get resourcequota -n tenant-academy-teama`.', 'Type `kubectl get resourcequota -n tenant-academy-teama`.'),
          check: (f) => !!teama(f.c)?.allocatedQuota?.['requests.storage'] && !!typedOk(f.c, /tenant-academy-teama/, ['tenant-quota-allocated']),
        },
        {
          id: 'refused',
          text: bi('Заказ тенанта toobig отклонён: он просит больше, чем осталось у academy', 'The order of the `toobig` tenant is rejected: it asks for more than academy has left'),
          hint: bi('Выберите dana@example.org и наберите `kubectl apply -f tenant-toobig.yaml`.', 'Choose dana@example.org and type `kubectl apply -f tenant-toobig.yaml`.'),
          check: (f) => f.c.typed.some((t) => t.exit !== 0 && /\b(apply|create)\b/.test(t.line) && t.out.includes(QUOTA_REFUSAL)) && !f.c.tenants.some((t) => t.name === 'toobig'),
        },
        {
          id: 'teamb',
          text: bi('Тенант teamb с квотой в один процессор и 2 ГиБ памяти готов', 'The `teamb` Tenant with a quota of one CPU and 2 GiB of memory is ready'),
          hint: bi('Напишите манифест по образцу `tenant-teama.yaml`: тенант создаётся в пространстве имён `tenant-academy`.', 'Write a manifest after the model of `tenant-teama.yaml`: the tenant is created in the `tenant-academy` namespace.'),
          check: (f) => {
            const t = teamb(f.c);
            // Any form of the same quantity counts: `1` or `1000m`, `2Gi` or `2048Mi`.
            return !!t && t.ready && sameQuantity(t.quotas.cpu, 1) && sameQuantity(t.quotas.memory, '2Gi');
          },
        },
      ],
    },
  ],
};
