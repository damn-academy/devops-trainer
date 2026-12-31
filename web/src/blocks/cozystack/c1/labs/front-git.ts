// Lab c1.front-git «Фронтенд из Git» (module 11, lesson lab-front-git):
// Flux's source-controller and kustomize-controller in cluster front, a
// GitRepository and a Kustomization for the folder front of the team's
// repository, a change of replicas through a commit, and at the end,
// without a ready command, a change made in the cluster bypassing Git that
// Flux reverts at the next reconciliation. Sources: Flux v2 (`flux install
// --components`, source.toolkit.fluxcd.io/v1 GitRepository,
// kustomize.toolkit.fluxcd.io/v1 Kustomization with prune and drift
// correction through server-side apply); the GitOps model of E4
// (cloudlab/gitops, cozystack-kw/gitops).

import { kubectlCalls, readsResource } from '../../labs/cmd';
import { bi } from '../../../../core/i18n';
import type { CozyFacts, CozyLab } from '../../../../engine/cozystack-kw/lab-types';
import { WEB_INGRESS, deployment, ensureFront, ensureWeb, front, typedIn, wentTo } from './clusters';

/** The folder `front` of the team's repository: the objects module 10 left in the cluster. */
export const REPO_FRONT: Record<string, string> = {
  'front/web-deployment.yaml': `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
      - name: web
        image: nginx:1.27
        ports:
        - containerPort: 80
        resources:
          requests:
            cpu: 50m
            memory: 64Mi
        readinessProbe:
          httpGet:
            path: /
            port: 80
`,
  'front/web-service.yaml': `apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: default
spec:
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 80
`,
  'front/web-ingress.yaml': WEB_INGRESS,
};

const FLUX_BLANK = bi(`apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata:
  name: team
  namespace: flux-system
spec:
  interval: 1m
  url: ""                 # впишите: адрес репозитория команды http://git.lab/team.git
  ref:
    branch: ""            # впишите: ветку main
---
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: front-apps
  namespace: flux-system
spec:
  interval: 1m
  path: ""                # впишите: папку ./front
  prune: ""               # впишите: удалять объекты, файлы которых исчезли из Git, true без кавычек
  wait: true
  sourceRef:
    kind: GitRepository
    name: ""              # впишите: имя GitRepository выше
`, `apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata:
  name: team
  namespace: flux-system
spec:
  interval: 1m
  url: ""                 # fill in: the team's repository http://git.lab/team.git
  ref:
    branch: ""            # fill in: the branch main
---
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: front-apps
  namespace: flux-system
spec:
  interval: 1m
  path: ""                # fill in: the directory ./front
  prune: ""               # fill in: delete objects whose files left Git, true without quotes
  wait: true
  sourceRef:
    kind: GitRepository
    name: ""              # fill in: the name of the GitRepository above
`);

const flux = (c: CozyFacts, kind: string, name: string) => front(c)?.inside.flux.find((x) => x.kind === kind && x.name === name && x.ns === 'flux-system');
const head = (c: CozyFacts) => (c.git?.commits ?? []).filter((x) => x.repo === 'team');
/** The learner's commit that sets replicas of Deployment web to 3 in front/web-deployment.yaml. */
const threeCommit = (c: CozyFacts) => head(c).find((x) => /^\s*replicas:\s*3\s*$/m.test(x.files['front/web-deployment.yaml'] ?? ''));
/** A command of the learner that changes the replicas of web inside the cluster. */
const changesReplicas = /\b(scale\b.*--replicas|patch\b.*replicas|edit\s+(deploy|deployment)|apply\b|set\s+replicas)/;
const sets = (n: number) => new RegExp(`--replicas[= ]${n}\\b|"replicas"\\s*:\\s*${n}\\b|replicas:\\s*${n}\\b`);
/**
 * The number of pods Git records in the revision Flux applied: three after
 * the commit of part 3, or whatever a later commit wrote (personas C1 round
 * 2, 18.12.2026: with 2 back in Git the drift goal still waited for 3).
 */
const gitReplicas = (c: CozyFacts) => {
  const k = flux(c, 'Kustomization', 'front-apps');
  const commit = k ? head(c).find((x) => k.revision.endsWith(x.sha)) : undefined;
  const m = /^\s*replicas:\s*(\d+)\s*$/m.exec(commit?.files['front/web-deployment.yaml'] ?? '');
  return m ? Number(m[1]) : undefined;
};

export const frontGit: CozyLab = {
  id: 'c1.front-git',
  title: bi('Фронтенд из Git', 'The frontend from Git'),
  intro: bi(
    'Команда хочет, чтобы описание фронтенда жило в репозитории, а кластер сам приходил к записанному там. Вы установите в кластер `front` контроллеры Flux, направите их на папку `front` репозитория команды, поменяете число подов фронтенда коммитом и проследите, как изменение дойдёт до кластера, а затем сами проверите, что правка, сделанная в обход Git, в кластере не сохраняется.',
    'The team wants the description of its frontend to live in the repository and the cluster to follow what is written there on its own. You will install the Flux controllers into the `front` cluster, point them at the `front` directory of the team’s repository, change the number of frontend pods with a commit and follow the change into the cluster, and then check for yourself that the cluster does not keep a change made outside Git.',
  ),
  identity: 'academy-admin',
  panel: 'terminal',
  files: { 'flux-front.yaml': FLUX_BLANK },
  async setup(s) {
    await ensureFront(s);
    // A learner who already works on the lab keeps the pods and commits they made.
    if (s.reached.length) return;
    await ensureWeb(s, 2);
    await s.clusterKubectl('front', ['apply', '-f', '-'], WEB_INGRESS);
    await s.gitCommit('team', REPO_FRONT, 'Describe the frontend of the Orders team');
  },
  parts: [
    {
      id: 'install',
      title: bi('Flux в кластере', 'Flux in the cluster'),
      minutes: '0–8',
      body: [
        bi(
          'Установите в кластер `front` два контроллера Flux: source-controller забирает содержимое репозитория, а kustomize-controller применяет его в кластер. Команда `flux install` работает с тем кластером, на который смотрит kubeconfig, а без kubeconfig кластера она ушла бы в тенант платформы, где администратору тенанта не разрешено создавать пространства имён и CRD. Поэтому наберите `flux install --context front --components=source-controller,kustomize-controller`. Когда установка закончится, выведите поды пространства имён `flux-system` командой `kubectl --context front get pods -n flux-system`.',
          'Install two Flux controllers into the `front` cluster: source-controller fetches the repository’s contents, and kustomize-controller applies them to the cluster. `flux install` works on whichever cluster the kubeconfig points to, and without the cluster’s kubeconfig it would go to the platform’s tenant, where a tenant administrator may not create namespaces and CRDs. So type `flux install --context front --components=source-controller,kustomize-controller`. When the install finishes, list the pods of the `flux-system` namespace with `kubectl --context front get pods -n flux-system`.',
        ),
      ],
      goals: [
        {
          id: 'flux-installed',
          text: bi('В кластере front работают source-controller и kustomize-controller', 'source-controller and kustomize-controller run in the `front` cluster'),
          hint: bi('Наберите `flux install --context front --components=source-controller,kustomize-controller`.', 'Type `flux install --context front --components=source-controller,kustomize-controller`.'),
          check: (f) => ['source-controller', 'kustomize-controller'].every((n) => { const d = front(f.c)?.inside.deployments.find((x) => x.name === n && x.ns === 'flux-system'); return !!d && d.ready >= 1; }),
        },
        {
          id: 'flux-seen',
          text: bi('Поды flux-system выведены', 'You listed the pods of `flux-system`'),
          hint: bi('Наберите `kubectl --context front get pods -n flux-system`.', 'Type `kubectl --context front get pods -n flux-system`.'),
          check: (f) => !!typedIn(f.c, 'cluster', /./, (t) => t.exit === 0 && kubectlCalls(t.line).some((k) => readsResource(k, ['pods', 'pod', 'po'])) && t.out.includes('source-controller')),
        },
      ],
    },
    {
      id: 'source',
      title: bi('Flux смотрит в репозиторий', 'Flux watches the repository'),
      minutes: '8–18',
      body: [
        bi(
          'В заготовке `flux-front.yaml` два объекта. GitRepository `team` говорит source-controller, откуда и как часто забирать репозиторий, а Kustomization `front-apps` — какую папку из него применять и удалять ли объекты, файлы которых исчезли из Git. Впишите адрес `http://git.lab/team.git`, ветку `main`, папку `./front`, `prune: true` и имя `team` в ссылке на источник, примените файл командой `kubectl --context front apply -f flux-front.yaml` и следите за сверкой командой `flux get kustomizations --context front --watch`, пока `front-apps` не станет Ready с версией ветки в столбце REVISION.',
          'The draft `flux-front.yaml` has two objects. The `team` GitRepository tells source-controller where to fetch the repository from and how often, and the `front-apps` Kustomization tells which directory of it to apply and whether to delete objects whose files left Git. Fill in the address `http://git.lab/team.git`, the `main` branch, the `./front` directory, `prune: true` and the name `team` in the source reference, apply the file with `kubectl --context front apply -f flux-front.yaml` and watch the reconciliation with `flux get kustomizations --context front --watch` until `front-apps` is Ready with the branch’s revision in the REVISION column.',
        ),
      ],
      goals: [
        {
          id: 'source-ready',
          text: bi('GitRepository team готов и забрал ветку main', 'The `team` GitRepository is ready and has fetched the `main` branch'),
          hint: bi('Впишите адрес и ветку в `flux-front.yaml` и примените его с kubeconfig кластера front.', 'Fill in the address and the branch in `flux-front.yaml` and apply it with the kubeconfig of the front cluster.'),
          check: (f) => { const g = flux(f.c, 'GitRepository', 'team'); return !!g?.ready && g.revision.startsWith('main@'); },
        },
        {
          id: 'ks-ready',
          text: bi('Kustomization front-apps применила папку ./front и удаляет пропавшие из Git объекты', 'The `front-apps` Kustomization applied the `./front` directory and prunes objects that left Git'),
          hint: bi('Наберите `flux get kustomizations --context front`: в сообщении Ready причина, если папка или источник указаны неверно.', 'Type `flux get kustomizations --context front`: the Ready message gives the reason if the directory or the source is wrong.'),
          check: (f) => {
            const k = flux(f.c, 'Kustomization', 'front-apps');
            const g = flux(f.c, 'GitRepository', 'team');
            return !!k?.ready && k.prune === true && /^(\.\/)?front\/?$/.test(k.path ?? '') && !!g && k.revision === g.revision;
          },
        },
      ],
    },
    {
      id: 'change',
      title: bi('Изменение через Git', 'A change through Git'),
      minutes: '18–28',
      body: [
        bi(
          'Склонируйте репозиторий командой `git clone http://git.lab/team.git` и перейдите в него командой `cd team`. Поменяйте в файле `front/web-deployment.yaml` число подов с двух на три командой `nano front/web-deployment.yaml`, затем `git add front/web-deployment.yaml`, `git commit -m "Run three frontend pods"` и `git push`.',
          'Clone the repository with `git clone http://git.lab/team.git` and go into it with `cd team`. Change the number of pods in `front/web-deployment.yaml` from two to three with `nano front/web-deployment.yaml`, then run `git add front/web-deployment.yaml`, `git commit -m "Run three frontend pods"` and `git push`.',
        ),
        bi(
          'Следите за подами фронтенда командой `kubectl --context front get pods -w`: третий под появится после следующей сверки, не позже чем через минуту. Если не хотите ждать, запустите сверку сразу командой `flux reconcile kustomization front-apps --with-source --context front`.',
          'Watch the frontend pods with `kubectl --context front get pods -w`: the third pod appears after the next reconciliation, within a minute. If you do not want to wait, start the reconciliation at once with `flux reconcile kustomization front-apps --with-source --context front`.',
        ),
      ],
      goals: [
        {
          id: 'committed',
          text: bi('На ветке main есть коммит, который ставит Deployment web три пода', 'A commit on `main` sets the `web` Deployment to three pods'),
          hint: bi('Поменяйте `replicas: 2` на `replicas: 3` в `front/web-deployment.yaml`, сделайте коммит и `git push`.', 'Change `replicas: 2` to `replicas: 3` in `front/web-deployment.yaml`, commit and `git push`.'),
          check: (f) => !!threeCommit(f.c),
        },
        {
          id: 'applied',
          text: bi('Flux применил коммит, и у web три готовых пода', 'Flux applied the commit, and `web` has three ready pods'),
          hint: bi('Подождите сверку или запустите её командой `flux reconcile kustomization front-apps --with-source --context front`.', 'Wait for the reconciliation or start it with `flux reconcile kustomization front-apps --with-source --context front`.'),
          check: (f) => {
            const c = threeCommit(f.c);
            const d = deployment(f.c, 'web');
            const k = flux(f.c, 'Kustomization', 'front-apps');
            return !!c && !!d && d.replicas === 3 && d.ready === 3 && !!k && k.revision.endsWith(c.sha);
          },
        },
      ],
    },
    {
      id: 'drift',
      title: bi('Правка в обход Git', 'A change outside Git'),
      minutes: '28–35',
      body: [
        bi(
          'Проверьте сами, что правка, сделанная в обход Git, в кластере не сохраняется: поменяйте число подов фронтенда прямо в кластере `front` и убедитесь, что оно вернулось к записанному в репозитории. Flux замечает правку при следующей сверке, то есть не позже чем через минуту, а часто уже через несколько секунд, поэтому выведите Deployment в той же строке, что и правку, через `&&`, иначе изменённое число можно не застать. Готовых команд здесь нет.',
          'Check for yourself that the cluster does not keep a change made outside Git: change the number of frontend pods right in the `front` cluster and make sure that it is back to what the repository records. Flux notices the change at its next reconciliation, which comes within a minute and often within a few seconds, so print the Deployment on the same line as the change, joined with `&&`, or you may miss the changed number. No commands are given here.',
        ),
      ],
      goals: [
        {
          id: 'drift',
          text: bi('Число подов, изменённое в кластере, Flux вернул к записанному в Git', 'Flux brought the number of pods changed in the cluster back to what Git records'),
          hint: bi('Число подов меняется так же, как в модуле 10, когда вы убирали поды фронтенда; затем посмотрите на Deployment снова, не позже чем через минуту. Цель засчитывается, когда число подов вернулось к трём из коммита третьей части: если третья часть ещё не сделана, Flux вернёт прежние два пода, и цель подождёт этого коммита. Сами возвращать число подов, записанное в Git, не нужно, и приостанавливать Flux тоже.', 'The number of pods changes the same way as in module 10, when you removed the frontend pods; then look at the Deployment again, within a minute. The goal counts once the number of pods is back to the three of the part 3 commit: if part 3 is not done yet, Flux brings back the earlier two pods, and the goal waits for that commit. Do not bring back the number of pods Git records yourself, and do not suspend Flux.'),
          check: (f) => {
            const at = f.done.get('applied');
            if (at === undefined) return false;
            const n = gitReplicas(f.c);
            if (n === undefined) return false;
            const setsGit = sets(n);
            const lines = f.c.typed.filter((t) => t.at > at && wentTo(t) === 'cluster' && t.exit === 0);
            const change = lines.filter((t) => changesReplicas.test(t.line) && /\bweb\b/.test(t.line) && !setsGit.test(t.line)).at(-1);
            if (!change) return false;
            const after = lines.filter((t) => t.at > change.at);
            const k = flux(f.c, 'Kustomization', 'front-apps');
            const d = deployment(f.c, 'web');
            return !after.some((t) => changesReplicas.test(t.line) && setsGit.test(t.line))
              && !f.c.typed.some((t) => t.at > at && /\bflux\s+suspend\b/.test(t.line) && t.exit === 0)
              && !!k?.ready && !k.suspended && !!d && d.replicas === n
              && after.some((t) => /\bget\s+(deploy|deployments?|deployment\.apps|pods?|po)\b/.test(t.line) && (new RegExp(`\\bweb\\s+${n}/${n}\\b`).test(t.out) || (t.out.match(/^web-\S+\s+1\/1\s+Running/gm)?.length ?? 0) === n));
          },
        },
      ],
    },
  ],
};

