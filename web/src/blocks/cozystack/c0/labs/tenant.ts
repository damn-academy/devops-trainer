// Lab 3 «Тенант для команды» (module 3): tenant academy with a quota, its
// namespace and ingress label, the tenant-quota object, the tenant admin's
// refusal and the child tenant teama created by the super-admin.
// Outputs: goldens/1.8.0 transcripts 02 and 09.

import { bi } from '../../../../core/i18n';
import type { CozyFacts, TenantFact } from '../../../../engine/cozystack-kw/lab-types';
import type { CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { TENANT_ACADEMY, TENANT_TEAMA, typedOk } from './common';

const academy = (c: CozyFacts): TenantFact | undefined => c.tenants.find((t) => t.name === 'academy' && t.parentNs === 'tenant-root');
const teama = (c: CozyFacts): TenantFact | undefined => c.tenants.find((t) => t.name === 'teama' && t.parentNs === 'tenant-academy');

export const tenant: CozyLab = {
  id: 'c0.tenant',
  title: bi('Тенант для команды', 'A tenant for a team'),
  intro: bi(
    'Вы создадите тенант academy с квотой, найдёте его пространство имён, метку ingress и объект квоты, убедитесь, что администратор тенанта не может создать дочерний тенант, и создадите дочерний тенант teama от имени суперадминистратора.',
    'You will create tenant academy with a quota, find its namespace, ingress label and quota object, make sure a tenant administrator cannot create a child tenant, and create the child tenant teama as the super-admin.',
  ),
  identity: 'platform-admin',
  files: { 'tenant-academy.yaml': TENANT_ACADEMY, 'tenant-teama.yaml': TENANT_TEAMA },
  sample: {
    command: 'kubectl get resourcequota -n tenant-academy',
    output: 'NAME           REQUEST                                                                          LIMIT                                    AGE\ntenant-quota   requests.cpu: 0/800m, requests.memory: 0/17179869184, requests.storage: 0/60Gi   limits.cpu: 0/8, limits.memory: 0/16Gi   8s',
  },
  parts: [
    {
      id: 'create',
      title: bi('Тенант academy с квотой', 'Tenant academy with a quota'),
      minutes: '0–10',
      body: [
        bi(
          'Тенант — это приложение каталога, как и база данных, поэтому его заказывают тем же способом. В домашней папке лежит манифест: посмотрите его командой `cat tenant-academy.yaml`. В нём тенант `academy` создаётся в пространстве имён `tenant-root`, то есть внутри корневого тенанта, а `resourceQuotas` ограничивает его восемью процессорами, 16 ГиБ памяти и 60 ГиБ хранилища.',
          'A tenant is a catalog application, just like a database, so it is ordered the same way. Your home folder has a manifest: look at it with `cat tenant-academy.yaml`. It creates tenant `academy` in the namespace `tenant-root`, that is, inside the root tenant, and `resourceQuotas` limits it to eight CPUs, 16 GiB of memory and 60 GiB of storage.',
        ),
        bi(
          'Отправьте манифест командой `kubectl apply -f tenant-academy.yaml` и следите за готовностью командой `kubectl get tenants.apps.cozystack.io -n tenant-root`: через несколько секунд у `academy` в столбце READY появится True. Тот же тенант можно создать в консоли, в каталоге или на странице тенантов, задав те же значения квоты.',
          'Send the manifest with `kubectl apply -f tenant-academy.yaml` and watch it become ready with `kubectl get tenants.apps.cozystack.io -n tenant-root`: within a few seconds `academy` shows True in the READY column. You can also create the same tenant in the console, from the catalog or the tenants page, with the same quota values.',
        ),
      ],
      goals: [
        {
          id: 'academy',
          text: bi('Тенант academy с квотой 8 CPU, 16Gi, 60Gi готов', 'Tenant academy with a quota of 8 CPUs, 16Gi, 60Gi is ready'),
          hint: bi('Наберите `kubectl apply -f tenant-academy.yaml`, затем `kubectl get tenants.apps.cozystack.io -n tenant-root`.', 'Type `kubectl apply -f tenant-academy.yaml`, then `kubectl get tenants.apps.cozystack.io -n tenant-root`.'),
          check: (f) => {
            const t = academy(f.c);
            return !!t && t.ready && t.quotas.cpu === '8' && t.quotas.memory === '16Gi' && t.quotas.storage === '60Gi';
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
          'Чарт тенанта создал пространство имён `tenant-academy`. Выведите его метки командой `kubectl get namespace tenant-academy --show-labels` и найдите `namespace.cozystack.io/ingress=tenant-root`: своего ingress у академии нет, и её сайты будет принимать ingress корневого тенанта. Так же записаны и другие наследуемые службы: мониторинг, etcd и хранилище SeaweedFS.',
          'The tenant chart created the namespace `tenant-academy`. Show its labels with `kubectl get namespace tenant-academy --show-labels` and find `namespace.cozystack.io/ingress=tenant-root`: the academy has no ingress of its own, so the root tenant\'s ingress will take its websites. The other inherited services are recorded the same way: monitoring, etcd and the SeaweedFS storage.',
        ),
        bi(
          'Квота тенанта стала объектом ResourceQuota с именем `tenant-quota`. Команда `kubectl get resourcequota -n tenant-academy` покажет его пределы: восемь процессоров и 16 ГиБ памяти стали пределами limits, запросы requests платформа выставила в десять раз меньше по процессору, а хранилище стало пределом `requests.storage`.',
          'The tenant\'s quota became a ResourceQuota object named `tenant-quota`. The command `kubectl get resourcequota -n tenant-academy` shows its limits: eight CPUs and 16 GiB of memory became limits, the platform set the CPU requests ten times lower, and the storage became the limit `requests.storage`.',
        ),
      ],
      goals: [
        {
          id: 'ns-label',
          text: bi('Найти метку ingress пространства имён tenant-academy', 'Find the ingress label of the namespace tenant-academy'),
          hint: bi('Наберите `kubectl get namespace tenant-academy --show-labels`.', 'Type `kubectl get namespace tenant-academy --show-labels`.'),
          check: (f) => {
            const t = academy(f.c);
            return !!t && t.nsExists && t.nsLabels['namespace.cozystack.io/ingress'] === 'tenant-root' && !!typedOk(f.c, /tenant-academy/, [/namespace\.cozystack\.io\/ingress["=:\s]+"?tenant-root/]);
          },
        },
        {
          id: 'quota',
          text: bi('Найти объект tenant-quota с пределами тенанта', 'Find the tenant-quota object with the tenant\'s limits'),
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
      minutes: '20–35',
      body: [
        bi(
          'Теперь посмотрите на тенант глазами его администратора. В строке «Работать как» над консолью выберите `erin@example.org`, администратора тенанта academy, и попробуйте создать дочерний тенант из манифеста: `kubectl apply -f tenant-teama.yaml`. Роль `cozy:tenant:admin` разрешает заказывать приложения, но не тенанты, поэтому API ответит ошибкой Forbidden.',
          'Now look at the tenant through its administrator\'s eyes. In the Act as bar above the console, choose `erin@example.org`, the administrator of tenant academy, and try to create a child tenant from the manifest: `kubectl apply -f tenant-teama.yaml`. The role `cozy:tenant:admin` allows ordering applications but not tenants, so the API answers with a Forbidden error.',
        ),
        bi(
          'Дочерние тенанты создаёт суперадминистратор. Выберите `dana@example.org`, суперадминистратора academy, и повторите ту же команду, а потом выведите все тенанты командой `kubectl get tenants.apps.cozystack.io -n tenant-academy`. Пространство имён нового тенанта называется `tenant-academy-teama`: имя дочернего тенанта приписывается к имени родителя.',
          'Child tenants are created by the super-admin. Choose `dana@example.org`, academy\'s super-admin, repeat the same command, and list the tenants with `kubectl get tenants.apps.cozystack.io -n tenant-academy`. The new tenant\'s namespace is called `tenant-academy-teama`: the child\'s name is appended to the parent\'s.',
        ),
      ],
      goals: [
        {
          id: 'forbidden',
          text: bi('Администратор тенанта получил отказ при создании дочернего тенанта', 'The tenant administrator was refused when creating a child tenant'),
          hint: bi('Выберите erin@example.org в строке «Работать как» и наберите `kubectl apply -f tenant-teama.yaml`.', 'Choose erin@example.org in the Act as bar and type `kubectl apply -f tenant-teama.yaml`.'),
          check: (f) =>
            f.c.typed.some((t) => t.who === 'academy-admin' && t.exit !== 0 && /\b(apply|create)\b/.test(t.line) && /forbidden/i.test(t.out) && /"tenants"/.test(t.out)) &&
            !f.c.apps.some((a) => a.kind === 'Tenant' && a.ns === 'tenant-academy' && a.createdBy === 'erin@example.org'),
        },
        {
          id: 'teama',
          text: bi('Суперадминистратор создал тенант teama, и он готов', 'The super-admin created tenant teama, and it is ready'),
          hint: bi('Выберите dana@example.org и наберите `kubectl apply -f tenant-teama.yaml`.', 'Choose dana@example.org and type `kubectl apply -f tenant-teama.yaml`.'),
          check: (f) => {
            const t = teama(f.c);
            const a = f.c.apps.find((x) => x.kind === 'Tenant' && x.name === 'teama' && x.ns === 'tenant-academy');
            return !!t && t.ready && t.namespace === 'tenant-academy-teama' && t.nsExists && a?.createdBy === 'dana@example.org';
          },
        },
      ],
    },
  ],
};
