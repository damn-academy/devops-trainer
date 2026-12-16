# Lab draft: c1.front-cluster «Фронтенд в своём кластере» (module 9)

Lesson: `cozystack-app-teams.lab-front-cluster`. Phase 2 turns this draft into `labs/front-cluster.ts`.

## Facts this lab relies on

- E4 engine (`origin/c1/e4`, `tenantk8s/`): a second kube.wasm is the API server of cluster `front`; worker VMs become Nodes; pods the tenant scheduler places get IPs and run; `kubectl logs` (`-c`, `--tail`, `--timestamps`) and `kubectl exec <pod> -- cat /usr/share/nginx/html/index.html` work inside a tenant cluster, logs come from `obs/logs.ts` under the key `tenant-academy/kubernetes-front/<ns>`; the shell follows client-go for `--kubeconfig`, `--context`, `KUBECONFIG=`; the stage bar shows the current context. Facts `clusters[name=front].inside.{deployments, pods, services}`.
- Golden `09-access-levels.txt`: `get pods/log` and `create pods/exec` in `tenant-academy` are refused to every tenant level; `kubectl logs` of a pod in the platform cluster as `academy-admin` gets `Forbidden`.
- Pods inside cluster `front` run on the worker VMs and do not appear in the ResourceQuota of `tenant-academy`; only a new worker VM (added by cluster-autoscaler between `minReplicas` and `maxReplicas`) changes it.
- Image: `nginx:1.27` serving a page that names its pod (as the E4 README example and `front-https.draft.md`).

## prepare

State after `c1.order-cluster`: cluster `front` Ready with pool `front-workers` (two `u1.medium` workers), `~/front.kubeconfig` (context `front`). If the cluster is missing, the lab orders it with the values of `c1.order-cluster` and writes `~/front.kubeconfig` itself. In cluster `front` the namespace `default` has no Deployment `web` (deleted if present).

Draft file in the editor, `~/web.yaml` (applied in cluster `front`):

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: default
spec:
  replicas: ___             # 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: ___            # web
    spec:
      containers:
      - name: web
        image: nginx:1.27
        ports:
        - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: default
spec:
  selector:
    app: ___                # web
  ports:
  - port: ___               # 80
    targetPort: 80
```

## Part 1. The frontend in the team's cluster (0–12 min)

RU. Допишите заготовку `~/web.yaml`: Deployment `web` из двух подов и Service `web` на порту 80, который выбирает эти поды по метке `app: web`. Примените файл в кластере `front` командой `kubectl --kubeconfig ~/front.kubeconfig apply -f ~/web.yaml` и дождитесь, пока оба пода станут готовы.

EN. Fill in the draft `~/web.yaml`: Deployment `web` with two pods and Service `web` on port 80, which picks these pods by the label `app: web`. Apply the file in cluster `front` with `kubectl --kubeconfig ~/front.kubeconfig apply -f ~/web.yaml` and wait until both pods are ready.

Goals:

- `deployed`: in cluster `front` Deployment `web` has 2 replicas, 2 ready; Service `web` exists with port 80 and the selector `app: web`, and its endpoints list two pod addresses. Fact: `clusters[name=front].inside`.
- Misconception to model: applying `~/web.yaml` without the kubeconfig sends it to the platform cluster, where the tenant administrator is refused (`deployments.apps is forbidden` in `tenant-academy`, or the namespace `default` is not the tenant's); the hint points at the stage bar showing the context.

## Part 2. Three pods and the quota (12–25 min)

RU. Выведите поды `web` вместе с узлами, на которых они работают (`-o wide`), и квоту тенанта academy в кластере платформы. Увеличьте Deployment `web` до трёх подов, дождитесь, пока третий под станет готов, и выведите квоту ещё раз.

EN. List the pods of `web` with the nodes they run on (`-o wide`) and the quota of tenant academy in the platform cluster. Scale Deployment `web` to three pods, wait until the third pod is ready, and list the quota again.

Goals:

- `spread`: the learner listed the pods of `web` with `-o wide` in cluster `front` and the output shows pods on both nodes. Fact: `typed` plus `clusters[name=front].inside.pods`.
- `scaled`: Deployment `web` in `front` reached 3 replicas, 3 ready. Fact: `clusters[name=front].inside.deployments`.
- `quota-same`: the learner listed the quota of `tenant-academy` before and after the scale, and `requests.cpu`/`limits.cpu` used did not change. Fact: `typed` (two `get resourcequota` outputs, one before and one after `scaled`).

## Part 3. Final goal without a ready command (25–35 min)

RU. Разработчик просит показать, что пишет фронтенд в журнал. Прочитайте журнал одного из подов `web` в кластере `front`, попробуйте прочитать журнал любого пода в пространстве имён `tenant-academy` кластера платформы и сравните ответы. Потом верните Deployment `web` к двум подам: с ними работает следующий модуль.

EN. A developer asks to see what the frontend writes to its log. Read the log of one of the pods of `web` in cluster `front`, try to read the log of any pod in the namespace `tenant-academy` of the platform cluster, and compare the answers. Then bring Deployment `web` back to two pods: the next module works with them.

Goals:

- `logs`: a `kubectl logs` of a pod of `web` ran against cluster `front` and printed nginx log lines. Fact: `typed` with the resolved context `front` and non-empty output.
- `logs-refused`: a `kubectl logs` of a pod in `tenant-academy` ran against the platform cluster and got `Forbidden`. Fact: `typed` with context `management` and exit code 1.
- `back`: Deployment `web` in `front` has 2 replicas, 2 ready, after `scaled`. Fact: `clusters[name=front].inside.deployments` and goal order.
- Hint without a ready command: «Журнал пода показывает kubectl; важно, в какой кластер уходит команда». No `kubectl logs` line and no `kubectl scale` line in the hint.
