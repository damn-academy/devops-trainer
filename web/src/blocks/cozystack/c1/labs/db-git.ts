// Lab c1.db-git «База из Git» (module 11, lesson lab-db-git): Flux in
// cluster front applies the folder platform of the team's repository to
// tenant academy of the platform through a kubeconfig the platform team
// issued for a ServiceAccount bound to the tenant's `admin` level; the
// learner stores it as a Secret, fills in the Kustomization `platform`,
// orders Postgres `audit` with a commit and, at the end, without a ready
// command, removes it the GitOps way and checks that the application is
// gone. Sources: Flux Kustomization `spec.kubeConfig.secretRef` (key
// `value` or `value.yaml`, exec plugins refused by default), `targetNamespace`,
// prune by `status.inventory` with the `kustomize.toolkit.fluxcd.io/name`
// label as ownership; Cozystack v1.8.0 packages/extra/info templates
// (the tenant's own kubeconfigs: OIDC with an exec plugin, or the
// super-admin token of ServiceAccount tenant-academy), cozystack-basics
// clusterroles.yaml (no tenant level reads helmreleases), golden
// 09-access-levels.txt (the admin group is bound to cozy:tenant:admin, use
// and view), pkg/registry/apps/application/rest.go (labels kept).

import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { NS, app, ensureFront, front, isTrue, typedIn } from './clusters';

const SA = 'flux';

const KS_BLANK = bi(`apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: platform
  namespace: flux-system
spec:
  interval: 1m
  path: ""                # впишите: папку ./platform
  prune: true
  wait: true
  targetNamespace: ""     # впишите: пространство имён тенанта tenant-academy
  kubeConfig:
    secretRef:
      name: ""            # впишите: Secret с kubeconfig, academy-kubeconfig
  sourceRef:
    kind: GitRepository
    name: team
`, `apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: platform
  namespace: flux-system
spec:
  interval: 1m
  path: ""                # fill in: the directory ./platform
  prune: true
  wait: true
  targetNamespace: ""     # fill in: the tenant's namespace tenant-academy
  kubeConfig:
    secretRef:
      name: ""            # fill in: the Secret with the kubeconfig, academy-kubeconfig
  sourceRef:
    kind: GitRepository
    name: team
`);

const AUDIT_BLANK = bi(`apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ""          # впишите: имя базы audit
spec:
  replicas: ""      # впишите: один экземпляр, число без кавычек
  size: ""          # впишите: том 1 ГиБ, 1Gi
`, `apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ""          # fill in: the database name audit
spec:
  replicas: ""      # fill in: one instance, a number without quotes
  size: ""          # fill in: a 1 GiB volume, 1Gi
`);

const GIT_REPOSITORY = `apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata:
  name: team
  namespace: flux-system
spec:
  interval: 1m
  url: http://git.lab/team.git
  ref:
    branch: main
`;

const flux = (c: CozyFacts, kind: string, name: string) => front(c)?.inside.flux.find((x) => x.kind === kind && x.name === name && x.ns === 'flux-system');
const commits = (c: CozyFacts) => (c.git?.commits ?? []).filter((x) => x.repo === 'team');
const auditFile = (files: Record<string, string>) => files['platform/postgres-audit.yaml'] ?? '';
// The learner's file keeps the draft's comments after the values.
const describesAudit = (text: string) => /^kind:\s*Postgres\s*(#.*)?$/m.test(text) && /^\s+name:\s*["']?audit["']?\s*(#.*)?$/m.test(text);
/** The repository's newest commit: the Git server lists commits in the order they were made. */
const head = (c: CozyFacts) => commits(c).at(-1);

export const dbGit: CozyLab = {
  id: 'c1.db-git',
  title: bi('База из Git', 'A database from Git'),
  intro: bi(
    'Команда хочет заказывать и базы данных через Git. Вы дадите Flux в кластере `front` уровень доступа `admin` в тенанте academy через kubeconfig сервисной учётной записи, которую завела платформенная команда, направите его на папку `platform` репозитория, закажете коммитом базу `audit`, а затем сами уберёте её из тенанта так, как это делают в GitOps.',
    'The team wants to order databases through Git as well. You will give Flux in the `front` cluster the access level `admin` in the academy tenant through the kubeconfig of a service account the platform team created, point it at the `platform` directory of the repository, order the `audit` database with a commit, and then remove it from the tenant yourself the GitOps way.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  files: { 'flux-platform.yaml': KS_BLANK, 'postgres-audit.yaml': AUDIT_BLANK },
  async setup(s) {
    await ensureFront(s);
    // Module 11's first lab leaves Flux and the GitRepository team in front; a direct link gets them here.
    if ((await s.clusterKubectl('front', ['get', 'deployment', 'kustomize-controller', '-n', 'flux-system', '-o', 'name'])).code !== 0) {
      const r = await s.flux('front', ['install', '--components=source-controller,kustomize-controller']);
      if (r.code) throw new Error(`flux install: ${r.out}`);
    }
    await s.until(bi('CRD Flux', 'Flux CRDs'), async () => (await s.clusterKubectl('front', ['apply', '-f', '-'], GIT_REPOSITORY)).code === 0, 300_000);
    // The platform team's part (as for the CI pipeline of module 1): a ServiceAccount of the tenant bound to
    // cozy:tenant:admin (view and use aggregate into it) and a kubeconfig with its token, without an exec plugin,
    // in a Secret labeled for tenantsecrets.
    const objs = [{ apiVersion: 'v1', kind: 'ServiceAccount', metadata: { name: SA, namespace: NS } },
      { apiVersion: 'rbac.authorization.k8s.io/v1', kind: 'RoleBinding', metadata: { name: `${SA}-admin`, namespace: NS }, roleRef: { apiGroup: 'rbac.authorization.k8s.io', kind: 'ClusterRole', name: 'cozy:tenant:admin' }, subjects: [{ kind: 'ServiceAccount', name: SA, namespace: NS }] },
      { apiVersion: 'v1', kind: 'Secret', metadata: { name: `${SA}-kubeconfig`, namespace: NS, labels: { 'internal.cozystack.io/tenantresource': 'true' } }, type: 'Opaque', data: { kubeconfig: btoa(s.serviceAccountKubeconfig(NS, SA)) } }];
    const r = await s.kubectl(['apply', '-f', '-'], JSON.stringify({ apiVersion: 'v1', kind: 'List', items: objs }));
    if (r.code) throw new Error(`flux service account: ${r.stderr}`);
    if (!s.reached.length) {
      await s.gitCommit('team', { 'platform/.keep': '', 'platform/postgres-audit.yaml': null }, 'Add the folder for platform applications');
      if ((await s.kubectl(['get', 'postgreses.apps.cozystack.io', 'audit', '-n', NS, '-o', 'name'])).code === 0) await s.kubectl(['delete', 'postgreses.apps.cozystack.io', 'audit', '-n', NS, '--wait=false']);
    }
  },
  parts: [
    {
      id: 'rights',
      title: bi('Права для Flux', 'Permissions for Flux'),
      minutes: '0–10',
      body: [
        bi(
          'Flux в кластере `front` применяет объекты в свой кластер, а чтобы заказывать приложения в тенанте, ему нужен kubeconfig API-сервера платформы. Готовые kubeconfig тенанта для этого не подходят: тот, что выдаёт `tenantsecrets`, входит через Keycloak программой oidc-login, а kustomize-controller не запускает такие программы, токен же сервисной учётной записи `tenant-academy` даёт права `super-admin`. Поэтому платформенная команда «Веллума» сделала для Flux то же, что в модуле 1 для конвейера CI: завела в `tenant-academy` сервисную учётную запись `flux`, привязала её к роли `cozy:tenant:admin` привязкой `flux-admin` и положила kubeconfig с её токеном в секрет `flux-kubeconfig`, который показывает `tenantsecrets`.',
          'Flux in the `front` cluster applies objects to its own cluster, and to order applications in the tenant it needs a kubeconfig of the platform’s API server. The tenant’s ready-made kubeconfigs are not suitable: the one `tenantsecrets` gives signs in through Keycloak with the oidc-login program, which kustomize-controller does not run, and the token of the service account `tenant-academy` carries `super-admin` permissions. So Vellum’s platform team did for Flux what it did for the CI pipeline in module 1: it created the service account `flux` in `tenant-academy`, bound it to the `cozy:tenant:admin` role with the binding `flux-admin` and put a kubeconfig with its token into the `flux-kubeconfig` secret, which `tenantsecrets` shows.',
        ),
        bi(
          'Прочитайте этот kubeconfig в файл: `kubectl get tenantsecrets -n tenant-academy flux-kubeconfig -o jsonpath=\'{.data.kubeconfig}\' | base64 -d > flux.kubeconfig`. Сохраните его в кластере `front` как Secret `academy-kubeconfig` в пространстве имён `flux-system`, положив в ключ `value`: `kubectl --context front create secret generic academy-kubeconfig -n flux-system --from-file=value=flux.kubeconfig`. В этом файле бессрочный токен с правами `admin` в тенанте: им можно удалять приложения и выдавать пароли, поэтому локальную копию сразу удаляют командой `rm flux.kubeconfig`, а Secret в кластере `front` доступен только его администраторам. Затем допишите заготовку `flux-platform.yaml`: папку `./platform`, пространство имён `tenant-academy` и имя Secret. Примените её командой `kubectl --context front apply -f flux-platform.yaml` и проверьте командой `flux get kustomizations --context front`, что Kustomization `platform` стала Ready. Папка пока пустая, поэтому Ready здесь значит только, что Flux прочитал репозиторий и Secret; дошёл ли он до API-сервера платформы, покажет первый заказ в следующей части.',
          'Read this kubeconfig into a file: `kubectl get tenantsecrets -n tenant-academy flux-kubeconfig -o jsonpath=\'{.data.kubeconfig}\' | base64 -d > flux.kubeconfig`. Save it in the `front` cluster as the `academy-kubeconfig` Secret in the `flux-system` namespace, under the `value` key: `kubectl --context front create secret generic academy-kubeconfig -n flux-system --from-file=value=flux.kubeconfig`. The file holds a token with no expiry and `admin` permissions in the tenant, enough to delete applications and mint passwords, so the local copy is deleted right away with `rm flux.kubeconfig`, and the Secret in the `front` cluster is readable only by its administrators. Then fill in the draft `flux-platform.yaml`: the `./platform` directory, the `tenant-academy` namespace and the Secret’s name. Apply it with `kubectl --context front apply -f flux-platform.yaml` and check with `flux get kustomizations --context front` that the `platform` Kustomization is Ready. The directory is empty for now, so Ready here only means that Flux read the repository and the Secret; whether it reaches the platform’s API server, the first order in the next part shows.',
        ),
      ],
      goals: [
        {
          id: 'secret',
          text: bi('В кластере front есть Secret academy-kubeconfig с ключом value', 'The `front` cluster has the `academy-kubeconfig` Secret with the `value` key'),
          hint: bi('Наберите команду создания Secret из шага, с kubeconfig кластера front.', 'Type the command from the step that creates the Secret, with the kubeconfig of the front cluster.'),
          check: (f) => !!front(f.c)?.inside.secrets?.some((x) => x.name === 'academy-kubeconfig' && x.ns === 'flux-system' && (x.keys.includes('value') || x.keys.includes('value.yaml'))),
        },
        {
          id: 'ks-platform',
          text: bi('Kustomization platform готова и применяет папку в tenant-academy через этот Secret', 'The `platform` Kustomization is ready and applies the directory to `tenant-academy` through this Secret'),
          hint: bi('Впишите значения в `flux-platform.yaml` и примените его с kubeconfig кластера front. Если Secret назван иначе или ключ не `value`, в сообщении Ready будет причина.', 'Fill in `flux-platform.yaml` and apply it with the kubeconfig of the front cluster. If the Secret is named otherwise or the key is not `value`, the Ready message gives the reason.'),
          check: (f) => { const k = flux(f.c, 'Kustomization', 'platform'); return !!k?.ready && k.kubeConfigSecret === 'academy-kubeconfig' && k.targetNamespace === NS && /^(\.\/)?platform\/?$/.test(k.path ?? ''); },
        },
      ],
    },
    {
      id: 'order',
      title: bi('База из Git', 'The database from Git'),
      minutes: '10–22',
      body: [
        bi(
          'В склонированном репозитории `team` создайте файл `platform/postgres-audit.yaml`: заготовка лежит в домашней папке, скопируйте её командой `cp postgres-audit.yaml team/platform/postgres-audit.yaml` и впишите базу `audit` из одного экземпляра с томом `1Gi`. Пространство имён в файле указывать не нужно, потому что его подставит поле `targetNamespace`. Если репозитория в домашней папке нет, склонируйте его командой `git clone http://git.lab/team.git`, а если он есть, обновите командой `git -C team pull`.',
          'In the cloned `team` repository create the `platform/postgres-audit.yaml` file: the draft is in the home directory, copy it with `cp postgres-audit.yaml team/platform/postgres-audit.yaml` and fill in the `audit` database with one instance and a `1Gi` volume. The file needs no namespace, because the `targetNamespace` field fills it in. If the repository is not in the home directory, clone it with `git clone http://git.lab/team.git`, and if it is, update it with `git -C team pull`.',
        ),
        bi(
          'Сделайте коммит и отправьте его: `git -C team add platform/postgres-audit.yaml`, `git -C team commit -m "Order the audit database"`, `git -C team push`. Следите за приложением в тенанте командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w`, пока READY и WORKLOADS не станут True. Если не хотите ждать сверку, запустите её командой `flux reconcile kustomization platform --with-source --context front`.',
          'Commit and push: `git -C team add platform/postgres-audit.yaml`, `git -C team commit -m "Order the audit database"`, `git -C team push`. Watch the application in the tenant with `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` until READY and WORKLOADS are True. If you do not want to wait for the reconciliation, start it with `flux reconcile kustomization platform --with-source --context front`.',
        ),
      ],
      goals: [
        {
          id: 'committed',
          text: bi('На ветке main есть файл platform/postgres-audit.yaml с базой audit', 'The `main` branch has the `platform/postgres-audit.yaml` file with the `audit` database'),
          hint: bi('Впишите значения в файл в папке `team/platform`, сделайте коммит и `git push`.', 'Fill in the file in the `team/platform` directory, commit and `git push`.'),
          check: (f) => commits(f.c).some((x) => describesAudit(auditFile(x.files))),
        },
        {
          id: 'ordered',
          text: bi('Flux заказал Postgres audit в тенанте academy', 'Flux ordered Postgres `audit` in the academy tenant'),
          hint: bi('Подождите сверку Kustomization `platform` или запустите её командой из шага.', 'Wait for the reconciliation of the `platform` Kustomization or start it with the command from the step.'),
          check: (f) => { const a = app(f.c, 'Postgres', 'audit'); return !!a && a.labels?.['kustomize.toolkit.fluxcd.io/name'] === 'platform' && a.via !== 'console' && a.via !== 'kubectl'; },
        },
        {
          id: 'ready',
          text: bi('База audit готова, и Kustomization platform применила этот коммит', 'The `audit` database is ready, and the `platform` Kustomization applied this commit'),
          hint: bi('Наберите `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` и дождитесь True в обоих столбцах.', 'Type `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` and wait for True in both columns.'),
          check: (f) => {
            const a = app(f.c, 'Postgres', 'audit');
            const k = flux(f.c, 'Kustomization', 'platform');
            const added = commits(f.c).find((x) => describesAudit(auditFile(x.files)));
            return isTrue(a) && isTrue(a, 'workloadsReady') && !!k?.ready && !!added && k.revision.endsWith(added.sha)
              && f.c.typed.some((t) => [0, 130, -1].includes(t.exit) && t.context === 'management' && /\bget\s+(postgreses|postgres|pg)\b/.test(t.line) && /^audit\s+True\s+True\s/m.test(t.out));
          },
        },
      ],
    },
    {
      id: 'remove',
      title: bi('Убрать базу через Git', 'Remove the database through Git'),
      minutes: '22–30',
      body: [
        bi(
          'База `audit` больше не нужна. Уберите её из тенанта так, как это делают в GitOps, без команды delete в тенанте, и проверьте, что приложения `audit` больше нет в списке баз тенанта. HelmRelease приложения тенанту не виден ни на одном уровне доступа, поэтому смотрите на само приложение. События пространства имён тенант читает, и там удаление тоже видно: helm-controller записывает у `helmrelease/postgres-audit` событие UninstallSucceeded. Удаление файла из Git стирает базу вместе с её томами, и тот же результат дают перенос файла в другую папку, смена `path` и удаление самой Kustomization. Поэтому с рабочей базой перед таким коммитом делают резервную копию, а базы, которые нельзя терять, помечают аннотацией `kustomize.toolkit.fluxcd.io/prune: disabled`, и Flux их не удаляет. База `audit` учебная, и её можно удалить сразу. Готовых команд здесь нет.',
          'The `audit` database is no longer needed. Remove it from the tenant the GitOps way, without a delete command in the tenant, and check that the `audit` application is no longer in the tenant’s list of databases. A tenant cannot see the application’s HelmRelease at any access level, so look at the application itself. The tenant does read the namespace’s events, and the removal shows there too: helm-controller records the event UninstallSucceeded on `helmrelease/postgres-audit`. Removing the file from Git erases the database together with its volumes, and moving the file to another directory, changing `path` or deleting the Kustomization itself does the same. So before such a commit a production database gets a backup, and databases that must not be lost carry the annotation `kustomize.toolkit.fluxcd.io/prune: disabled`, which keeps Flux from deleting them. The `audit` database is a training one and can be deleted right away. No commands are given here.',
        ),
      ],
      goals: [
        {
          id: 'pruned',
          text: bi('Файл базы удалён из Git, и Flux убрал приложение audit из тенанта', 'The database’s file is removed from Git, and Flux removed the `audit` application from the tenant'),
          hint: bi('В GitOps тенант описывает репозиторий: то, чего нет в репозитории, Flux при включённом `prune` убирает сам. Если удалить базу командой kubectl, а файл оставить в Git, Flux при следующей сверке закажет её снова.', 'In GitOps the repository describes the tenant: what the repository lacks, Flux removes by itself when `prune` is on. If you delete the database with kubectl and leave the file in Git, Flux orders it again at the next reconciliation.'),
          check: (f) => {
            const at = f.done.get('ready');
            const h = head(f.c);
            const k = flux(f.c, 'Kustomization', 'platform');
            // The removal reached the tenant through the last push, not through a delete typed after it.
            const pushed = f.c.typed.filter((t) => t.exit === 0 && /^git\b.*\bpush\b/.test(t.line)).at(-1)?.at ?? 0;
            const deletedByHand = f.c.typed.some((t) => t.exit === 0 && t.at > pushed && /\bdelete\b.*\b(postgres|postgreses|pg)(\.apps\.cozystack\.io)?\b.*\baudit\b/.test(t.line) && t.context === 'management');
            return at !== undefined && !!h && !auditFile(h.files) && !!k?.ready && k.revision.endsWith(h.sha) && !app(f.c, 'Postgres', 'audit')
              && !f.c.releases.some((r) => r.name === 'postgres-audit' && r.ns === NS) && !deletedByHand
              && !!typedIn(f.c, 'platform', /\bget\s+(postgreses|postgres|pg)\b/, (t) => t.exit === 0 && t.at > at && !/^audit\s/m.test(t.out));
          },
        },
      ],
    },
  ],
};
