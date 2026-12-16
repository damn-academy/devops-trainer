# Lab draft: c1.db-git «База из Git» (module 11)

Lesson: `cozystack-app-teams.lab-db-git`. Phase 2 turns this draft into `labs/db-git.ts`.

## Facts this lab relies on

- Flux `Kustomization.spec.kubeConfig.secretRef.name`: a Secret in the Kustomization's namespace whose key `value` (or `value.yaml`) holds a kubeconfig; the Kustomization then applies to that cluster. `targetNamespace` sets the namespace of every object.
- Flux labels applied objects with `kustomize.toolkit.fluxcd.io/name` and `kustomize.toolkit.fluxcd.io/namespace` and prunes by them; `kustomize.toolkit.fluxcd.io/prune: disabled` exempts an object.
- cozystack-api 1.8.0 keeps application labels (stored on the HelmRelease with the prefix `apps.cozystack.io-`) and filters lists by label selectors (`pkg/registry/apps/application/rest.go`), so Flux can find and prune its applications. It implements `rest.Patcher` and create-on-update, which server-side apply needs.
- Golden `09-access-levels.txt`: the level `admin` orders and deletes applications; golden `12-cleanup.txt`: deleting an application removes its HelmRelease, pods and credentials.
- The engine (stream E4) gives the lab a kubeconfig of tenant academy's administrator (`tab.managementKubeconfig`) and supports `flux create kustomization --kubeconfig-secret-ref`; its browser check already created Postgres `flux-db` in `tenant-academy` this way.

## prepare

State after `c1.front-git`: Flux in `front`, GitRepository `team` Ready, Kustomization `front-apps` Ready. The lab writes the tenant administrator's kubeconfig to `~/academy.kubeconfig` (the identity `erin@example.org` of the level `admin`, as in module 1). The repository has an empty folder `platform/` with a `.keep` file. No Postgres `audit` exists.

Draft file `~/flux-platform.yaml` (applied in cluster `front`):

```yaml
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: platform
  namespace: flux-system
spec:
  interval: 1m
  path: ___                 # ./platform
  prune: true
  wait: true
  targetNamespace: ___      # tenant-academy
  kubeConfig:
    secretRef:
      name: ___             # academy-kubeconfig
  sourceRef:
    kind: GitRepository
    name: team
```

Draft file in the cloned repository `platform/postgres-audit.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Postgres
metadata:
  name: ___         # audit
spec:
  replicas: ___     # 1
  size: ___         # 1Gi
```

## Part 1. Give Flux the tenant's rights (0–10 min)

RU. Сохраните kubeconfig администратора тенанта в кластере `front` как Secret `academy-kubeconfig` в пространстве имён `flux-system`, положив файл `~/academy.kubeconfig` в ключ `value`. Затем допишите заготовку `~/flux-platform.yaml`: папку `./platform`, пространство имён `tenant-academy` и имя Secret. Примените её в кластере `front` и проверьте, что Kustomization `platform` стала Ready: папка пока пустая, но Flux уже подключился к API-серверу платформы.

EN. Save the tenant administrator's kubeconfig in cluster `front` as the Secret `academy-kubeconfig` in the namespace `flux-system`, with the file `~/academy.kubeconfig` under the key `value`. Then fill in the draft `~/flux-platform.yaml`: the folder `./platform`, the namespace `tenant-academy` and the Secret's name. Apply it in cluster `front` and check that the Kustomization `platform` is Ready: the folder is empty for now, but Flux has already connected to the platform's API server.

Goals:

- `secret`: Secret `academy-kubeconfig` in `flux-system` of `front` with a key `value` holding a kubeconfig of tenant academy. Fact: `clusters.front` (Secret keys; the engine checks the kubeconfig's server and identity, not the text).
- `ks-platform`: Kustomization `platform` Ready with `kubeConfig.secretRef.name: academy-kubeconfig` and `targetNamespace: tenant-academy`. Fact: `clusters.front` flux objects.
- Misconception to model: a Secret with the key `kubeconfig` instead of `value` makes the Kustomization not Ready with Flux's message about the missing key (the engine already raises `kubeconfig Secret <name> has no key value`; align the text with kustomize-controller's).

## Part 2. The database from Git (10–22 min)

RU. В склонированном репозитории допишите файл `platform/postgres-audit.yaml`: база `audit` из одного экземпляра с томом 1Gi. Пространство имён в файле не нужно, его подставит поле `targetNamespace`. Сделайте коммит, отправьте его и следите за приложением командой `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` с kubeconfig тенанта, пока READY и WORKLOADS не станут True.

EN. In the cloned repository fill in the file `platform/postgres-audit.yaml`: the database `audit` with one instance and a 1Gi volume. The file needs no namespace: the field `targetNamespace` fills it in. Commit, push and watch the application with `kubectl get postgreses.apps.cozystack.io -n tenant-academy -w` using the tenant's kubeconfig until READY and WORKLOADS are True.

Goals:

- `committed`: a commit on `main` adds `platform/postgres-audit.yaml` with kind Postgres, name `audit`. Fact: `git`.
- `ordered`: Postgres `audit` exists in `tenant-academy`, created by kustomize-controller through the identity of the tenant kubeconfig, carrying the label `kustomize.toolkit.fluxcd.io/name: platform`. Fact: `apps` (who ordered and how, labels).
- `ready`: `audit` Ready and WorkloadsReady, and Kustomization `platform` Ready at that commit. Fact: `apps` conditions, `clusters.front` flux objects, `typed`.

## Part 3. Final goal without a ready command (22–30 min)

RU. База `audit` больше не нужна. Уберите её из тенанта так, как это делают в GitOps, без команды delete в тенанте, и проверьте, что приложение и его HelmRelease исчезли.

EN. The database `audit` is no longer needed. Remove it from the tenant the GitOps way, without a delete command in the tenant, and check that the application and its HelmRelease are gone.

Goals:

- `pruned`: a commit on `main` removes `platform/postgres-audit.yaml`, after which Postgres `audit` was deleted by kustomize-controller (not by the learner's kubectl), and the HelmRelease `postgres-audit` no longer exists. Fact: `git`, `apps` (deleted by), platform HelmRelease list.
- Hint without a ready command: «В GitOps тенант описывает репозиторий: то, чего нет в репозитории, Flux при включённом `prune` убирает сам».
- Misconception to model: `kubectl delete postgres audit` in the tenant while the file is still in Git: Flux orders the database again at the next reconciliation.
