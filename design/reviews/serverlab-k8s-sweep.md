# Kubernetes tasks of stage 1 on the server lab: the sweep

English · [Русский](serverlab-k8s-sweep.ru.md)

01.12.2026 · branch `feat/serverlab-k8s-cicd` (after `feat/serverlab-k8s-stage1`) · sweep `web/scripts/k8s-sweep.mjs` with `ENGINES=server`

**Result: of the 139 Kubernetes terminal tasks of stage 1, 136 run on a real kuberoot cluster in a server-lab space, and all 136 of them pass with the same checks as in the browser; 3 stay in the simulator there, each with its reason. Since the previous run the 20 CI and GitOps tasks run on the server too: a push from the lesson's terminal reaches a Git server in the space, the pipeline's jobs run there and deploy into the space's cluster, and Argo CD in that cluster follows the space's repositories. In the tab's real cluster 83 tasks run; the server adds 53.**

## What was run

Every Kubernetes practice terminal of stage 1 (lessons, "find in the docs" sections and exams, `web/src/blocks/kubernetes/inventory.ts`) was mounted with the page's own `mountLab`, switched to the engine "On the company's server", and every task was driven from `web/scripts/k8s-sweep/catalog.mjs` by typing into the terminal: first a wrong attempt that must not pass, then the solution that must. A task passes when its goal turns green and the wrong attempt did not turn it green. The page signed in to the lab with an invitation and created the learner's spaces itself, as a learner's browser does.

| | |
|---|---|
| Stand | the workshop cluster (Talos 1.12.6, Kubernetes 1.34.3, KubeVirt, Kube-OVN), namespace `damn-server-lab` |
| Lab | chart `deploy/server-lab` 0.7.0 of this branch, gateway `server-lab` 0.5.0 and `kuberoot-host` 0.4.0 built from this branch by `tools/server-lab/images/build.sh` into a registry inside the cluster |
| Cluster | kuberoot 0.2.0 (edge): Kubernetes 1.37.2, one node `kuberoot-000001`, and for the exercises with two worker nodes a second space with `kuberoot-000001` and `kuberoot-000002`; Argo CD 3.1.9 (core install) for the GitOps exercises |
| Browser | headless Chromium of Playwright 1.65.1 in a pod of the same cluster, one worker |
| Command | `ENGINES=server SERVER_LAB_URL=http://server-lab.damn-server-lab.svc.cozy.local SERVER_LAB_TOKEN=… node web/scripts/k8s-sweep.mjs` |

## Result

| | Tasks |
|---|---|
| Kubernetes terminal tasks of stage 1 | 139 |
| Run on the server | 136 |
| Pass | 136 |
| Fail | 0 |
| Stay in the simulator on the server (reasons below) | 3 |
| Time of a passed task: median / 90th percentile / longest | 18.9 s / 36 s / 359 s |

The final run went through all 139 tasks in one go, in 88 minutes, on the branch's last commit. The longest task is `k8s-1.architecture/lab/failover`: `cluster power off worker-2` pauses the second node's VM, and the task waits until Kubernetes marks the node NotReady and moves its pods, as it does with a real machine switched off.

| Lesson or exam | Tasks | Pass | Fail | Simulator only |
|---|---|---|---|---|
| `cicd-k8s.deploy` | 4 | 4 | 0 | 0 |
| `k8s-3.gitops` | 5 | 5 | 0 | 0 |
| `k8s-1.first-pod` | 7 | 7 | 0 | 0 |
| `k8s-1.reconcile` | 6 | 6 | 0 | 0 |
| `k8s-1.deployments` | 5 | 5 | 0 | 0 |
| `k8s-1.architecture` | 3 | 3 | 0 | 0 |
| `k8s-1.operators` | 2 | 2 | 0 | 0 |
| `k8s-1.network` | 4 | 3 | 0 | 1 |
| `k8s-1.services` | 6 | 5 | 0 | 1 |
| `k8s-1.dns` | 4 | 4 | 0 | 0 |
| `k8s-1.ingress` | 4 | 4 | 0 | 0 |
| `k8s-1.netpol` | 3 | 3 | 0 | 0 |
| `k8s-1.troubleshoot` | 2 | 2 | 0 | 0 |
| `k8s-1.config` | 6 | 6 | 0 | 0 |
| `k8s-1.storage` | 13 | 13 | 0 | 0 |
| `k8s-1.health` | 3 | 3 | 0 | 0 |
| `k8s-1.scaling` | 3 | 3 | 0 | 0 |
| `k8s-1.helm` | 7 | 7 | 0 | 0 |
| `k8s-1.access` | 10 | 10 | 0 | 0 |
| `final.exam.capstone` | 3 | 3 | 0 | 0 |
| `final.exam.oncall` | 1 | 1 | 0 | 0 |
| `k8s-3.exam.rebuild` | 1 | 1 | 0 | 0 |
| `k8s-1.exam` | 12 | 12 | 0 | 0 |
| `k8s-1.exam.cka` | 19 | 18 | 0 | 1 |
| `cicd-k8s.exam` | 6 | 6 | 0 | 0 |

The time of a task is from the first typed line to the green goal, wrong attempt included; most of it is the sweep's own pauses after each command (the prompt, then 0.8 s for the check). Taking the cluster over for the next exercise (removing what the earlier one created and applying the new setup) took a median of 10.6 seconds and at most 68 (the exercise whose setup waits for a crashing pod to restart); the first start of a space, from the request to the learner's prompt, took about two and a half minutes for one node and about three for two (the final run found the one-node space up and started the two-node space twice, after the lab had removed it as idle in between). The median is longer than in the previous run (8.3 s) because the CI tasks wait for real pipelines (a push runs the build and the deployment before the prompt comes back; the `gate` tasks wait out the two minutes of `rollout status`), and every kubectl write now also reads the workloads in the same call.

## What stays in the simulator on the server, and why

| Tasks | Why |
|---|---|
| `k8s-1.network/lab/route` | The answer is flannel's route to another node's pod range in the simulator's addresses (`10.42.0.0/24 via 10.42.0.0 dev flannel.1`); kuberoot's pod network has other routes and addresses. |
| `k8s-1.services/lab/rule` | The task looks for the iptables chain `KUBE-SERVICES`; kuberoot's kube-proxy runs in nftables mode, which has no such chain. |
| `k8s-1.exam.cka/daemonset` | The check wants an agent pod on three nodes, one of them named `cp-1`; the server's clusters have one or two nodes named after their MAC. |

These three are the whole list. The page says the same reasons next to each task (`web/src/blocks/kubernetes/real-engine.ts`).

## What had to change for the server, found by the sweep

- The kuberoot node is named after its MAC; the gateway now gives the VM a fixed MAC, so the node is `kuberoot-000001`, the name the checks give the simulator's `worker-1`. Two-node exercises get a second space whose nodes are bridged to the pod network and joined through kuberoot's node API, and `cluster power off worker-2` pauses that node's VM.
- The lessons' images: kuberoot-host's archive now carries `trainer/*` and the Docker Hub tags the tab's node has under the names the lessons use (`mirror-pack` takes `NAME=REF`).
- The gateway's `exec` lost a byte of standard input at every 4 KiB frame (an image name lost a letter); stdin now goes in 1 KiB frames.
- Authorization decisions, which the tab reads from its audit log, come from kubectl's own requests (`-v=6`), from the access reviews `auth can-i` sends, and from a `kubectl get` run inside a pod.
- kuberoot enforces the baseline Pod Security level and warns at the restricted one; the server's cluster gives namespaces the privileged level, as the simulator and the tab check none.
- kuberoot's kernel has no NFQUEUE, so kube-network-policies cannot enforce anything there; `tools/server-lab/netpol` (lab-netpol) enforces NetworkPolicies with plain nftables filter rules.
- kuberoot's own packages (metrics-server, local-path) come up in their own time; resets now keep their namespaces and cluster objects, local-path is never the default class, and CoreDNS gets its replica back after an exercise that scaled it to zero.
- A setup that breaks something or declares a settle time is judged only after its pods finished terminating and its workloads are up, as the simulator's settle time does.
- The real facts bridge now gives StatefulSets their pods by ordinal and their claims, as the simulator does, and reads ControllerRevisions; checks that read addresses accept kuberoot's plan (pods 10.200.0.0/16, Services 10.201.0.0/16).

## How the CI and GitOps tasks run on the server

The lesson's terminal keeps the simulator's Git and its forge, with pipelines, CI variables and `glab`, so the forge facts the checks read come from the same place as in the browser. What the forge does in the real world now happens in the learner's space.

- **A Git server.** The kuberoot media pod serves `https://forge.edu/<group>/<name>.git`, the address the lessons' repositories have, with Git's own `git http-backend`. The page carries every push there: it writes the simulator's commits as Git writes them and pushes them from the learner machine with `git push --mirror`. The simulator stores trees as text, so the real commits get other ids; the page keeps both names and reads Argo CD's revisions back in the simulator's, so `git log` in the terminal and `kubectl get application -o wide` show the same revision.
- **A runner.** Every job of the pipeline runs on the learner machine, as GitLab Runner's shell executor runs it: a fresh clone of the commit from the space's forge, the job's variables as its whole environment (no kubeconfig of the learner's), File variables as files. `kubectl` in a job reaches the space's cluster only with the key the job was given; the scenario's deployer key becomes a real token of the ServiceAccount `deployer` with the simulator's `training-deployer` role. `docker build` and `docker push` build the image from the Dockerfile's base and its `COPY` without a container engine and push it to `registry.forge.edu`, the space's registry on the media pod, from which the node pulls it back through its mirror.
- **Argo CD.** The first GitOps exercise installs Argo CD's core install (3.1.9, images in kuberoot-host's archive) into the space's cluster, with the default project and signing key the absent API server would make, the space's CA and the forge's address; resets keep it installed and stop it until the next GitOps exercise. After every push the page asks Argo CD to look again, as a forge's webhook would, and waits until it has compared and synced.

What the sweep found on the way: the deployer key needs the API server's certificate name (`tls-server-name`) besides its address; `trainer/web:2.0` is Ready for a moment before it panics, so on a real cluster a rollout of it finished and the pipeline stayed green; the CI lessons' Deployments now count a pod available after 10 seconds (`minReadySeconds`, which the simulator honours too); Argo CD's self-heal undid a learner's `kubectl scale` before the facts were read, so after every kubectl write the page notes the workloads at once; a space the lab had removed after its idle time was not started again, which the long runs showed on the two-node exercises (the page now starts a new one, waiting while the old one is being removed, and the gateway answers 404 for a space being removed); a fresh two-node space got the CSI driver's node label after the exercise had taken its start, so the check that the node labels were left alone failed, and a new space now waits for that label; and the rollback task of `k8s-1.deployments` took the highest revision of every ReplicaSet in the cluster, so on a cluster that had served many exercises (CoreDNS edited a few times) its wrong attempt passed, and it now counts the revisions of `web` only; resets kept every custom resource definition, so the Website type of the operators lesson outlived its exercise on a space the page came back to, and resets now remove the definitions an exercise made, keeping kuberoot's and Argo CD's.

## Running it again

The sweep needs a server lab with the chart of this branch, its page origin among `courseOrigins`, and an invitation:

```bash
helm upgrade server-lab deploy/server-lab --reuse-values --set 'courseOrigins={http://localhost:5197}'
cd web && ENGINES=server SERVER_LAB_URL=<lab URL as the browser reaches it> SERVER_LAB_TOKEN=<invitation> \
  OUT=/tmp/server.jsonl node scripts/k8s-sweep.mjs
```

`ONLY` and `SKIP` take prefixes of terminal keys; `CONSOLE=1` also logs the page's console, where the server's cluster says how long taking it over took.
