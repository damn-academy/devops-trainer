# Lab draft: c1.front-git «Фронтенд из Git» (module 11)

Lesson: `cozystack-app-teams.lab-front-git`. Phase 2 turns this draft into `labs/front-git.ts`.

## Facts this lab relies on

- Flux v2: `flux install --components=source-controller,kustomize-controller` creates the namespace `flux-system` with Deployments `source-controller` and `kustomize-controller`; it ends with `✔ install finished`.
- `GitRepository` (`source.toolkit.fluxcd.io/v1`): `interval`, `url`, `ref.branch`. `Kustomization` (`kustomize.toolkit.fluxcd.io/v1`): `interval`, `path`, `prune`, `wait`, `sourceRef`. Ready condition with message `Applied revision: main@sha1:<sha>`; `flux get kustomizations` columns `NAME REVISION SUSPENDED READY MESSAGE`.
- kustomize-controller applies with server-side apply every interval and so restores fields managed in Git (drift correction); `flux reconcile kustomization <name> --with-source`, `flux suspend` / `flux resume`.
- The engine (stream E4) already has the in-tab Git server `http://git.lab/team.git`, `git clone/add/commit/push/log`, `flux install`, the GitRepository/Kustomization emulator with drift correction and prune, and `flux get`/`reconcile`/`create kustomization`.
- No golden: the outputs come from the engine's Flux emulator, which must follow Flux's own formats above.

## prepare

State after module 10: cluster `front` with Deployment `web` (2 replicas), Service `web`, Ingress `web` (from `c1.front-https`; the lab creates them if missing), kubeconfig of `front` available in the terminal (same way as module 9). The Git server holds `team.git` with branch `main` and the folder `front/` containing `web-deployment.yaml` (`replicas: 2`), `web-service.yaml` and `web-ingress.yaml`, identical to what runs in the cluster. Flux is not installed.

Draft file `~/flux-front.yaml` (applied in cluster `front`):

```yaml
apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata:
  name: team
  namespace: flux-system
spec:
  interval: 1m
  url: ___              # http://git.lab/team.git
  ref:
    branch: ___         # main
---
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: front-apps
  namespace: flux-system
spec:
  interval: 1m
  path: ___             # ./front
  prune: ___            # true
  wait: true
  sourceRef:
    kind: GitRepository
    name: ___           # team
```

## Part 1. Flux in the cluster (0–8 min)

RU. Установите в кластер `front` два контроллера Flux командой `flux install --components=source-controller,kustomize-controller`. Команда работает с тем кластером, на который смотрит kubeconfig, поэтому сначала убедитесь, что вы в кластере `front`, а не в тенанте платформы. Когда установка закончится, выведите поды пространства имён `flux-system`.

EN. Install two Flux controllers into cluster `front` with `flux install --components=source-controller,kustomize-controller`. The command works on whichever cluster the kubeconfig points to, so first make sure you are in cluster `front`, not in the platform's tenant. When the install finishes, list the pods of the namespace `flux-system`.

Goals:

- `flux-installed`: in `front`, Deployments `source-controller` and `kustomize-controller` in `flux-system` are Available. Fact: `clusters.front` (namespaces, deployments).
- `flux-seen`: the learner listed the pods of `flux-system` in `front` (typed, output contains `source-controller`).
- Misconception to model: `flux install` against the platform kubeconfig of tenant academy is refused (the tenant may not create namespaces or CRDs); the refusal text comes from the real kube-apiserver of the tab.

## Part 2. Point Flux at the repository (8–18 min)

RU. Допишите заготовку `~/flux-front.yaml`: адрес репозитория команды `http://git.lab/team.git`, ветку `main`, папку `./front`, удаление объектов, файлы которых исчезли из Git, и ссылку на GitRepository `team`. Примените её в кластере `front` и следите командой `flux get kustomizations --watch`, пока `front-apps` не станет Ready с версией ветки в столбце REVISION.

EN. Fill in the draft `~/flux-front.yaml`: the team's repository `http://git.lab/team.git`, the branch `main`, the folder `./front`, deleting objects whose files left Git, and the reference to the GitRepository `team`. Apply it in cluster `front` and watch with `flux get kustomizations --watch` until `front-apps` is Ready with the branch's revision in the REVISION column.

Goals:

- `source-ready`: GitRepository `team` Ready with an artifact of `main`. Fact: `clusters.front` flux objects (kind, Ready, revision).
- `ks-ready`: Kustomization `front-apps` Ready, `lastAppliedRevision` equals the head of `main`, `prune: true`. Fact: `clusters.front` flux objects and `git` (head sha).
- Misconception to model: `path: front` without `./` works too in Flux; `path: ./frontend` gives `kustomization path not found: stat /tmp/kustomization-…/frontend: no such file or directory` and Ready False.

## Part 3. A change through Git (18–28 min)

RU. Склонируйте репозиторий командой `git clone http://git.lab/team.git`, поменяйте в файле `front/web-deployment.yaml` число подов с двух на три, сделайте коммит с понятным сообщением и отправьте его командой `git push`. Следите за подами фронтенда в кластере `front`: третий под появится после следующей сверки. Если не хотите ждать минуту, запустите сверку сразу командой `flux reconcile kustomization front-apps --with-source`.

EN. Clone the repository with `git clone http://git.lab/team.git`, change the number of pods in `front/web-deployment.yaml` from two to three, commit with a clear message and push with `git push`. Watch the frontend's pods in cluster `front`: the third pod appears after the next reconciliation. If you do not want to wait a minute, start the reconciliation at once with `flux reconcile kustomization front-apps --with-source`.

Goals:

- `committed`: a commit on `main` changes `replicas` of Deployment `web` to 3. Fact: `git` (commits, files, diff).
- `applied`: Deployment `web` in `front` has 3 ready replicas, and Kustomization `front-apps` has that commit as `lastAppliedRevision`. Fact: `clusters.front` and `git.applied`.

## Part 4. Final goal without a ready command (28–35 min)

RU. Проверьте сами, что кластер не держит правку, сделанную в обход Git: поменяйте число подов фронтенда прямо в кластере `front` и убедитесь, что через минуту оно вернулось к записанному в репозитории.

EN. Check for yourself that the cluster does not keep a change made bypassing Git: change the number of frontend pods right in cluster `front` and make sure that a minute later it is back to what the repository records.

Goals:

- `drift`: the learner changed `spec.replicas` of Deployment `web` in `front` to a value other than 3 (any of scale, edit, patch, apply), and after that the Deployment returned to 3 through a Flux reconciliation, with the Kustomization not suspended. Fact: `clusters.front` Deployment history (who changed: the learner, then kustomize-controller) and `typed` (a get of the Deployment after the restore).
- Hint without a ready command: «Число подов меняется так же, как в модуле 10, когда вы убирали поды фронтенда; затем подождите минуту и посмотрите на Deployment снова».
