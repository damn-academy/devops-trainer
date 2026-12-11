# Run it yourself

You can run this workshop anywhere: in a university class, at a meetup or inside a company. Every participant gets their own Kubernetes cluster in a browser tab, so you need no cloud accounts, no shared environment and no software on the laptops. This page covers what to prepare, what to say at the start, what happens in each part and how to help someone who is stuck.

## Before the session

Participants need a laptop with a modern browser and about 1.5 GB of free memory. Nobody has to sign up. The first start downloads about 25 MB, and the terminal is ready 10 to 20 seconds after "Start the lab". Once loaded, the lab also works offline, so a network outage in the room does not stop anyone who has already started.

Put the short link `damn.academy/w/build-and-break-a-cloud` or a QR code for it on the screen. For an English-speaking audience, use `damn.academy/en/w/build-and-break-a-cloud`, which opens the workshop in English whatever the browser language is. The day before, go through the whole lab yourself on the kind of laptop participants will bring, and show it on the projector with the "Bigger text (projector)" button.

## What to say at the start

Use the first two minutes for three points. Each participant has a real Kubernetes cluster with three nodes in their tab, with a real API server, a real scheduler and real controllers. In 90 minutes they will build a small cloud for DuckEats, a food delivery app, with a replicated PostgreSQL database, GitOps and autoscaling, and then break it: power off a node and, in the finale, delete everything and bring it back. Everyone goes at their own pace: the goals on the left tick themselves when the cluster reaches the right state, and clicking a goal shows a hint with the exact command.

## What participants have after they press Start

The tab runs a Kubernetes control plane compiled to WebAssembly: kube-apiserver, etcd, the scheduler and the controller manager. Three nodes, `srv1`, `srv2` and `srv3`, are simulated in JavaScript. Each has 2 CPUs and 4 GiB of memory and reports itself as a Talos Linux machine. Every command goes to the real API, so the objects, events and errors are real. There are no containers: a pod counts as running once the node's simulated kubelet has accepted it, and the DuckEats app answers requests from JavaScript.

Before the first command, the cluster already has the CloudNativePG operator, MinIO object storage in the `backup` namespace, a git server at `http://git.lab` with the DuckEats repository, and the metrics API, so `kubectl top` works from the start. Participants install Flux themselves in part 3. The `duckeats` namespace does not exist at first: participants create it in part 2, and it will hold both the database and the app.

The home folder has four manifests. `db.yaml` describes a PostgreSQL cluster of three instances, `backup.yaml` turns on backups to MinIO, `backup-now.yaml` takes a base backup and `restore.yaml` restores the database from a backup. Before it deletes anything, `nuke` writes the current time into the `targetTime` field of `restore.yaml`.

The screen has three panes. Participants type commands in pane 1. Pane 2 lists the pods and their nodes and refreshes every two seconds; once the `duckeats` namespace exists, it shows only that namespace. Pane 3 shows cluster events as they happen and marks each goal reached. Besides the usual `kubectl`, `psql`, `git`, `flux`, `curl` and `mc`, the lab has its own commands: `node off` and `node on` power a node down and up, `hey` and `load` generate traffic, `dashboard` shows requests per second, latency, CPU and replicas, `edit` opens a full-screen editor, and `nuke` deletes the whole `duckeats` namespace.

## What happens in each part

**Part 1, "A real cluster" (minutes 0–10).** Participants see three Ready nodes, create a Deployment with three replicas and delete one pod. Within a second the ReplicaSet sees two pods instead of three and creates a new one. This part carries the main idea of the workshop: Kubernetes is a set of controllers that compare the desired state with the real one and fix the difference.

**Part 2, "A managed database is an operator" (minutes 10–25).** Participants create the `duckeats` namespace and apply `db.yaml`. The CloudNativePG operator sees the Cluster object and makes it real: it creates the primary, clones two replicas from it, and asks the scheduler to put the instances on different nodes. The operator stores the credentials in a Secret, and `psql` connects through the `orders-db-rw` Service, which always points at the primary. Participants see that a cloud database such as Amazon RDS works the same way: a program watches a description of the database.

**Part 3, "The app comes from git" (minutes 25–40).** Participants clone the repository, install Flux and point it at the repository. Flux compares the cluster with git every 30 seconds, and DuckEats appears in the cluster although nobody ran `kubectl apply`. Then participants change the replica count by hand, and Flux puts the value from git back at its next sync. An order placed with `curl` lands in PostgreSQL. The takeaway: with GitOps, git is the source of truth, and a manual change lasts only until the next sync.

**Part 4, "Autoscaling is a feedback loop" (minutes 40–55).** Participants add a HorizontalPodAutoscaler through git: they edit the files, commit, push, and Flux applies the change. They also remove the fixed replica count from the Deployment; otherwise Flux and the HPA would keep overwriting each other. Load from `hey` drives CPU up, and the HPA adds replicas. Each pod requests 0.3 CPU and the database already uses part of the nodes' CPU, so at some point new pods stay Pending: the scheduler has nowhere to put them. After `load stop`, the HPA waits out its 30-second stabilization window and goes back to two replicas.

**Part 5, "Pull the plug" (minutes 55–65).** Under load, participants power off the node that runs the database primary. About 20 seconds later the node lifecycle controller marks the node NotReady, the Services stop sending traffic to its pods, and CloudNativePG promotes a replica. The app answers again, and `load status` shows how long it was down. After `node on`, the old primary rejoins as a replica.

**Part 6, "Where state lives" (minutes 65–85).** Participants turn on backups to MinIO, take a base backup and place a few more orders, which the write-ahead log (WAL) carries to storage. `nuke` deletes the `duckeats` namespace with the app, the database and the orders. Flux brings the app back from git, but the database was never in git, so `curl` returns an error. Participants apply `restore.yaml`: CloudNativePG creates a new cluster from the base backup and replays the log up to the moment before the nuke, and every order comes back.

**Part 7, "What you saw" (minutes 85–90).** Wrap up with the whole room. Every part of the cloud turned out to be a controller, and state survived only where it was kept on purpose: the objects in etcd, the app in git, the orders in backups. The nuke took the first, and the other two brought the cloud back. Remind everyone that the lab stays at the same link, so anyone who did not finish can do it at home.

## When someone is stuck

- A goal does not tick. Ask them to click the goal: the hint has the exact command. Goals tick from the state of the cluster, not from the command text, so their own command works too if it leads to the same state.
- The app does not answer after `node off`. Both DuckEats pods were on the node they powered off, and Kubernetes waits five minutes before it moves pods off a lost node. They should run `node on` with the node name and repeat `curl`, and the goal will tick. This is a good moment to talk about `tolerationSeconds` and taint-based eviction.
- Pods stay Pending in part 4. That is expected: the HPA asks for more pods than three nodes can hold.
- Flux did not revert the replica count. Wait for the next sync or run `flux reconcile kustomization duckeats`.
- `curl` reports a database error after `nuke`. That is expected: the app came back from git, but the database is not in git. Next come `cat restore.yaml` and `kubectl apply -f restore.yaml`.
- A wide table wraps, for example `kubectl get nodes -o wide`. Press A− above the terminal two or three times, and on a small screen also zoom the page out.
- The tab is slow. Close other heavy tabs. Reloading the page starts a new cluster from part 1, so reload only as a last resort.
- Someone has a weak laptop or only a phone. Pair them with a neighbor.

## For those who finish early

- Power off the primary's node under load and use `load status` to count the failed requests and the seconds of downtime.
- After `nuke`, open `restore.yaml` with `edit`, set the time a few minutes earlier and see which orders are missing after the restore.
- Change `maxReplicas` or the CPU target of the HPA in git and compare the behavior under the same load.
- Power off two nodes at once and see what happens to a database of three instances.
