# Lab draft: c1.order-cluster «Заказать кластер» (module 9)

Lesson: `cozystack-app-teams.lab-order-cluster`. Phase 2 turns this draft into `labs/order-cluster.ts`.

## Facts this lab relies on (Cozystack 1.8.0 source)

- `packages/apps/kubernetes/values.yaml`: `version` (enum v1.31–v1.35, default `v1.35`; the patch version in `files/versions.yaml`, v1.35 → v1.35.6), `controlPlane.replicas: 2`, `controlPlane.apiServer.resourcesPreset: c1.medium` (2 CPU, 2Gi), controller manager, scheduler and konnectivity `t1.micro` (500m, 256Mi each, `cozy-lib/_resourcepresets.tpl`), `etcd.replicas: 3`.
- `packages/apps/kubernetes/templates/cluster.yaml`: KamajiControlPlane with the extra container `talos-csr-signer` (limits 200m/128Mi); WorkloadMonitor `kubernetes-front` of type control-plane, replicas 2, minReplicas 1.
- `packages/apps/kubernetes/templates/etcd.yaml` and NOTES.txt: EtcdCluster `kubernetes-front-etcd`, members 1000m/512Mi limits and a 4Gi volume each, counted against the tenant quota.
- `packages/apps/kubernetes/templates/cluster-autoscaler/deployment.yaml`: one cluster-autoscaler per cluster in the tenant's namespace, limits 512m/512Mi, `--node-group-auto-discovery=clusterapi:namespace=tenant-academy,clusterName=kubernetes-front`.
- `packages/apps/kubernetes/templates/NOTES.txt`: worker nodes come only from KubernetesNodes pools named `<cluster>-<pool>`; the static admin kubeconfig is read with `kubectl get tenantsecret -n tenant-academy kubernetes-front-admin-kubeconfig -o go-template='{{ printf "%s\n" (index .data "super-admin.conf" | base64decode) }}'`.
- `packages/apps/kubernetes-nodes`: `cluster` (required, immutable), `minReplicas: 0`, `maxReplicas: 10`, `instanceType: u1.medium` (1 vCPU, 4Gi, `kubevirt-instancetypes`), `diskSize: 20Gi`, `roles: []`; the release name must start with `kubernetes-nodes-<cluster>-` or the render fails with `kubernetes-nodes: release name "kubernetes-nodes-<name>" must start with "kubernetes-nodes-front-" — name the KubernetesNodes CR <cluster>-<pool> (cluster="front")` (`templates/_helpers.tpl`); MachineDeployment and MachineHealthCheck `kubernetes-front-workers`; worker VMs `runStrategy: Always`.
- Golden `09-access-levels.txt`: `get secrets` is refused to every tenant level, `get tenantsecrets` is allowed from `use` upwards.
- E4 engine (`origin/c1/e4`, `tenantk8s/`): the controller renders the control plane Deployment with the chart's requests (the tenant ResourceQuota admits or refuses its pods), EtcdMembers with PVCs, Machines/VMs per replica; the Secret `kubernetes-front-admin-kubeconfig` with keys `admin.conf`, `super-admin.conf`, `admin.svc`, `super-admin.svc`, projected by tenantsecrets; the kubeconfig context is named `front`. Facts `clusters[]` = `{name, ns, controlPlane, nodes[{name, ready}], inside{…}}`.
- No golden transcript covers tenant clusters: platform-side `kubectl get` columns come from the real kube-apiserver in the tab.

## prepare

Tenant `academy` as after module 8. As super-admin before the learner starts, the lab sets the quota of tenant `academy` to `cpu: "24"`, `memory: 64Gi`, `storage: 150Gi` (the course story: Vellum's platform team raised it for the cluster; lesson `node-groups` counts the cost: ~12.9 CPU and 52Gi of storage for `front` with two `u1.medium` workers). If an application `front` already exists (a learner repeating the lab), the lab deletes it and its pools first. Identity `academy-admin` (`erin@example.org`).

Draft file in the editor, `~/front.yaml`:

```yaml
apiVersion: apps.cozystack.io/v1alpha1
kind: Kubernetes
metadata:
  name: ___                 # front
  namespace: tenant-academy
spec:
  version: ___              # v1.35
  controlPlane:
    replicas: ___           # 2
---
apiVersion: apps.cozystack.io/v1alpha1
kind: KubernetesNodes
metadata:
  name: ___                 # front-workers
  namespace: tenant-academy
spec:
  cluster: ___              # front
  minReplicas: ___          # 2
  maxReplicas: ___          # 3
  instanceType: ___         # u1.medium
```

## Part 1. The quota and the order (0–12 min)

RU. Кластер команды займёт квоту тенанта, поэтому начните с неё: выведите квоту тенанта academy и найдите, сколько процессора в ней свободно. Затем допишите заготовку `~/front.yaml`: кластер `front` версии v1.35 с двумя экземплярами control plane и группу узлов `front-workers` для этого кластера, от двух до трёх машин `u1.medium`. Отправьте файл командой `kubectl apply -f ~/front.yaml` и выведите приложения Kubernetes и KubernetesNodes тенанта.

EN. The team's cluster will take up the tenant quota, so start with it: list the quota of tenant academy and find how much CPU is free. Then fill in the draft `~/front.yaml`: cluster `front`, version v1.35, with two control plane instances, and the node pool `front-workers` for this cluster with two to three `u1.medium` machines. Send the file with `kubectl apply -f ~/front.yaml` and list the tenant's Kubernetes and KubernetesNodes applications.

Goals:

- `quota`: the learner listed the tenant quota (typed `get resourcequota` in `tenant-academy`, the output contains `tenant-quota`). Fact: `typed`.
- `ordered`: Kubernetes `front` exists with `controlPlane.replicas: 2`; KubernetesNodes `front-workers` with `cluster: front`, `minReplicas: 2`, `maxReplicas: 3`, `instanceType: u1.medium`. Fact: `apps` entries of kinds Kubernetes and KubernetesNodes with their `spec`.
- Misconception to model: a pool named `workers` (without the `front-` prefix) is created by the API but its HelmRelease fails with the chart's message; `kubectl get kubernetesnodeses -n tenant-academy workers -o jsonpath='{range .status.conditions[*]}…'` shows `Ready=False InstallFailed` with `must start with "kubernetes-nodes-front-"`. The hint tells the learner to delete it and use the name `front-workers`.
- Misconception to model: a pool with `instanceType: u1.2xlarge` and `minReplicas: 3` exceeds the quota; the virt-launcher pods are refused with `exceeded quota` in the events of `tenant-academy`, and the Machines stay Provisioning.

## Part 2. Watch the cluster being built (12–25 min)

RU. Пока кластер собирается, выведите поды пространства имён тенанта и найдите среди них три группы: поды control plane `kubernetes-front-…`, участников etcd `kubernetes-front-etcd-…` и поды virt-launcher машин `kubernetes-front-workers-…`. Посмотрите на квоту ещё раз и сравните, сколько процессора стало занято. Дождитесь, пока приложение `front` станет Ready.

EN. While the cluster is being built, list the pods of the tenant's namespace and find three groups among them: the control plane pods `kubernetes-front-…`, the etcd members `kubernetes-front-etcd-…` and the virt-launcher pods of the machines `kubernetes-front-workers-…`. Look at the quota again and compare how much CPU is now used. Wait until application `front` is Ready.

Goals:

- `pods`: the learner listed the pods of `tenant-academy` while the control plane pods existed (typed `get pods` in `tenant-academy`, output contains `kubernetes-front-etcd` and `virt-launcher`). Fact: `typed`.
- `ready`: cluster `front` has control plane `Ready` and two nodes, both ready; application `front` Ready. Fact: `clusters[name=front]`, `apps`.

## Part 3. Final goal without a ready command (25–35 min)

RU. Команде нужен доступ к своему кластеру. Сохраните kubeconfig кластера `front` в файл `~/front.kubeconfig` и выведите узлы кластера `front`.

EN. The team needs access to its cluster. Save the kubeconfig of cluster `front` to the file `~/front.kubeconfig` and list the nodes of cluster `front`.

Goals:

- `kubeconfig`: the file `front.kubeconfig` holds a kubeconfig whose server is the endpoint of cluster `front`, obtained through `tenantsecret` (typed command reads `kubernetes-front-admin-kubeconfig`). Fact: home files and `typed`.
- `nodes`: a `kubectl get nodes` ran against cluster `front` (with `--kubeconfig front.kubeconfig`, `KUBECONFIG=front.kubeconfig` or `--context front`) and printed two Ready nodes. Fact: `typed` with the context the shell resolved, plus `clusters[name=front].nodes`.
- Hint without a ready command: «Секрет с kubeconfig называется по имени релиза кластера и отдаётся через tenantsecrets; нужный ключ подсказывает чарт приложения». No complete command line in the hint.
- Misconception to model: `kubectl get secret kubernetes-front-admin-kubeconfig -n tenant-academy` is refused (`Forbidden`, as in golden 09); `get nodes` without the kubeconfig goes to the platform cluster and is refused for a tenant administrator (cluster-scoped `nodes`).

## After the lab

State for `c1.front-cluster`: cluster `front` Ready with two workers, `~/front.kubeconfig` in the home directory (context `front`). Module 10 (`front-https.draft.md`) refers to the context `front`: the E4 kubeconfig names its context after the cluster, so `--context front` works with `KUBECONFIG=front.kubeconfig`.
