// The seven parts of "Build and break a cloud in 90 minutes": what to do,
// the goals of each part, and the checks that tick them from facts (the
// cluster's objects, the modules' facts and the commands typed). A goal,
// once reached, stays reached; some goals need the one before them, which
// is how "after the node went down" or "after the nuke" are expressed.

import { APP_NS, DB_CLUSTER } from './commands';

export interface TypedLine { line: string; at: number; exit?: number }

export interface StepFacts {
  /** Facts by provider: 'cluster' (the platform), and each module's. */
  p: Record<string, Record<string, unknown>>;
  typed: TypedLine[];
  /** When each reached goal was reached (ms). */
  done: Map<string, number>;
  now: number;
}

export interface Goal {
  id: string;
  text: string;
  hint: string;
  check(f: StepFacts): boolean;
}

export interface Part {
  id: string;
  title: string;
  minutes: string;
  /** Paragraphs; `code` spans are commands the learner can click to type them. */
  body: string[];
  goals: Goal[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
const C = (f: StepFacts): Any => f.p.cluster ?? {};
const ran = (f: StepFacts, re: RegExp, after = 0) => f.typed.some((t) => t.at >= after && t.exit === 0 && re.test(t.line));
const after = (f: StepFacts, id: string) => f.done.get(id) ?? Infinity;
const appPods = (f: StepFacts): Any[] => (C(f).pods ?? []).filter((p: Any) => p.ns === APP_NS && !p.labels?.['cnpg.io/cluster'] && !p.deleting);
const dbPods = (f: StepFacts): Any[] => (C(f).pods ?? []).filter((p: Any) => p.ns === APP_NS && p.labels?.['cnpg.io/cluster'] && p.labels?.['cnpg.io/podRole'] !== 'pooler' && !p.deleting && p.phase === 'Running');
const db = (f: StepFacts): Any | undefined => (C(f).clusters ?? []).find((c: Any) => c.ns === APP_NS);
const app = (f: StepFacts): Any | undefined => (C(f).deployments ?? []).find((d: Any) => d.ns === APP_NS);
const hpa = (f: StepFacts): Any | undefined => (C(f).hpas ?? []).find((x: Any) => x.ns === APP_NS);
const primaryNode = (f: StepFacts): string | undefined => {
  const c = db(f);
  return c && (C(f).pods ?? []).find((p: Any) => p.ns === APP_NS && p.name === c.primary)?.node;
};

/** The primary's node when the learner powered it off, remembered for the failover goal. */
const memo: { killedPrimary?: string; killedNode?: string } = {};

export const PARTS: Part[] = [
  {
    id: 'cluster',
    title: 'A real cluster',
    minutes: '0–10',
    body: [
      "This tab runs a real Kubernetes control plane: kube-apiserver, etcd, the scheduler and the controller manager, compiled to WebAssembly. Three worker nodes, `srv1`, `srv2` and `srv3`, are simulated in JavaScript. Each has 2 CPUs and 4 GiB of memory and reports itself as a Talos Linux machine. Everything you type goes to the real API, and `kubectl`, `psql`, `git`, `flux` and `curl` work as usual. A few commands belong to the lab itself: `node off` and `node on` power a node down and up, `hey` and `load` send traffic, and `nuke` waits for the finale. Click any command in this text to type it into the terminal.",
      "You type in pane 1. Pane 2 lists every pod in the cluster with the node it runs on and refreshes every two seconds. Pane 3 shows the events of the cluster as they happen and marks each goal you reach.",
      "In the next hour you will build a small cloud for DuckEats, a food delivery app: its database in part 2 and the app itself in part 3. Both live in a namespace called `duckeats`. A namespace is a separate area of the cluster: names only have to be unique inside it, and deleting it deletes everything in it. You create it in part 2, and from then on pane 2 shows only that namespace.",
      "In this part you see that Kubernetes keeps the state you asked for on its own:\n- `kubectl get nodes` asks the API server for all Node objects. STATUS Ready means the node's kubelet reports in on time. `kubectl get nodes -o wide` adds the IP, the operating system and the container runtime; if its lines wrap, make the text smaller with A− above the panes.\n- `kubectl create deployment hello --image=nginx --replicas=3` creates a Deployment named hello. The Deployment creates a ReplicaSet, the ReplicaSet creates three pods, and the scheduler picks a node for each. Pane 2 shows where they landed.\n- `kubectl get pods` lists the pods with their names. Copy one name for the next command.\n- `kubectl delete pod <name>` deletes that pod. Within a second the ReplicaSet sees two pods instead of three and creates a new one with a new name.",
      "That loop, compare the desired state with the real one and fix the difference, is all Kubernetes does. Every part of this lab is another controller running the same loop.",
    ],
    goals: [
      { id: 'nodes', text: 'List the three nodes', hint: 'Run `kubectl get nodes`. All three should say Ready.', check: (f) => ran(f, /^(kubectl|k)\s+get\s+(nodes?|no)\b/) && (C(f).nodes ?? []).filter((n: Any) => n.ready).length >= 3 },
      { id: 'deploy', text: 'Run three replicas of a Deployment', hint: '`kubectl create deployment hello --image=nginx --replicas=3`, then `kubectl get pods -o wide` shows where the scheduler put them.', check: (f) => (C(f).deployments ?? []).some((d: Any) => d.ns === 'default' && d.replicas >= 3 && d.ready >= 3) },
      { id: 'heal', text: 'Delete a pod and see it come back', hint: 'Copy a pod name from `kubectl get pods` and run `kubectl delete pod <name>`. The ReplicaSet creates a replacement within a second.', check: (f) => (C(f).deletedPods ?? []).some((p: Any) => p.ns === 'default' && p.owner === 'ReplicaSet') && (C(f).deployments ?? []).some((d: Any) => d.ns === 'default' && d.ready >= d.replicas && d.replicas >= 1) },
    ],
  },
  {
    id: 'database',
    title: 'A managed database is an operator',
    minutes: '10–25',
    body: [
      "A managed database in a cloud, like Amazon RDS, is a program that watches a description of the database you want and makes it real. CloudNativePG is such a program, an operator, and it already runs in this cluster. In this part you hand it a description and watch it build a PostgreSQL cluster of three instances: one primary that takes writes and two replicas that copy it.",
      "- `cat db.yaml` prints the manifest. It describes an object of kind Cluster, which CloudNativePG added to the Kubernetes API, with `instances: 3`.\n- `kubectl create namespace duckeats` creates the namespace for the app and its database. The manifest names this namespace, and Kubernetes refuses objects for a namespace that does not exist.\n- `kubectl apply -f db.yaml` sends the manifest to the API server. From here on the operator does the work.\n- `kubectl get clusters -n duckeats -w` shows the Cluster object; `-n` picks the namespace and `-w` keeps watching for changes. Watch STATUS and READY go from 0 to 3, then press Ctrl+C to get the prompt back.\n- `kubectl get pods -n duckeats -o wide` shows the instance pods `orders-db-1`, `-2` and `-3` and their nodes. The operator asks the scheduler to keep them on different nodes, so losing one node never takes two copies. The pods that end in `-initdb` and `-join` are one-off jobs that created the primary and cloned the replicas.",
      "The operator also creates what the app needs to connect:\n- `kubectl get secrets -n duckeats` lists the Secrets with the database credentials. The app will read `orders-db-app` in part 3.\n- `kubectl get svc -n duckeats` lists the Services: `orders-db-rw` always points at the primary, and `orders-db-ro` at the replicas.\n- `psql -h orders-db-rw.duckeats -c \"select version()\"` connects through that Service and runs one query. The address reads as the Service `orders-db-rw` in the namespace `duckeats`.",
    ],
    goals: [
      { id: 'db-created', text: `Create the ${DB_CLUSTER} cluster`, hint: `\`kubectl create namespace ${APP_NS}\` and \`kubectl apply -f db.yaml\`.`, check: (f) => !!db(f) },
      { id: 'db-ready', text: 'Three instances are ready', hint: `\`kubectl get clusters -n ${APP_NS}\` shows READY 3 when the replicas have caught up.`, check: (f) => (db(f)?.ready ?? 0) >= 3 },
      { id: 'db-spread', text: 'One instance on each node', hint: `\`kubectl get pods -n ${APP_NS} -o wide\`: the NODE column has srv1, srv2 and srv3.`, check: (f) => new Set(dbPods(f).map((p: Any) => p.node)).size >= 3 },
      { id: 'psql', text: 'Run a query with psql', hint: `\`psql -h ${DB_CLUSTER}-rw.${APP_NS} -c "select version()"\``, check: (f) => ran(f, /^psql\b|^(kubectl|k)\s+exec\b.*psql/) },
    ],
  },
  {
    id: 'gitops',
    title: 'The app comes from git',
    minutes: '25–40',
    body: [
      "Nobody runs `kubectl apply` by hand on a production cluster. The desired state lives in a git repository, and Flux, another set of controllers, keeps the cluster equal to it. This is called GitOps: to change the cluster, you change git. A git server runs in this tab with the DuckEats repository.",
      "First look at what is in git:\n- `git clone http://git.lab/duckeats.git` copies the repository into a `duckeats` folder, and `cd duckeats` enters it.\n- `ls` shows the manifests: `namespace.yaml`, `deployment.yaml`, `service.yaml`, a disabled `hpa.yaml` and `kustomization.yaml`, which lists the files Flux should apply.\n- `cat deployment.yaml` shows the app: two replicas, 0.3 CPU requested per pod, and the database address taken from the Secret `orders-db-app`.\n- `git log --oneline` shows the history of the repository.",
      "Then connect Flux to the repository:\n- `flux install` installs the Flux controllers into their own namespace, `flux-system`.\n- `flux create source git duckeats --url=http://git.lab/duckeats.git --branch=main --interval=30s` tells Flux where the repository is and to fetch it every 30 seconds.\n- `flux create kustomization duckeats --source=GitRepository/duckeats --path=./ --prune=true --interval=30s` tells Flux what to apply from it: everything listed in `kustomization.yaml` at the root. `--prune=true` means that a file removed from git is removed from the cluster too.\n- `flux get kustomizations` shows READY True once Flux has applied the repository, and `kubectl get deploy,svc,pods -n duckeats` shows the app that appeared without any `kubectl apply`.",
      "Now change the cluster behind git's back:\n- `kubectl scale deployment duckeats -n duckeats --replicas=5` sets five replicas by hand. Pane 2 shows three new pods.\n- At its next sync, at most 30 seconds later, Flux sees that the cluster differs from git and puts the number back to two. `flux reconcile kustomization duckeats` makes it sync at once.",
      "Finally, use the app:\n- `curl -X POST http://duckeats.duckeats.svc/orders -d '{\"item\":\"quackburger\"}'` places an order: `-X POST` sends a POST request, and `-d` is its body. The address is the Service `duckeats` in the namespace `duckeats`.\n- `curl http://duckeats.duckeats.svc/orders` lists the orders. Each one shows which pod and node served it.\n- The rows are stored in Postgres: `psql -h orders-db-rw.duckeats -c \"select count(*) from orders\"` counts them.",
    ],
    goals: [
      { id: 'flux', text: 'Point Flux at the repository', hint: '`flux install`, then `flux create source git …` and `flux create kustomization …` from the text above. `flux get kustomizations` shows READY True.', check: (f) => !!(f.p.gitops as Any)?.kustomizationReady || (app(f)?.ready ?? 0) >= 1 },
      { id: 'app-up', text: 'Flux deployed DuckEats', hint: `\`kubectl get pods -n ${APP_NS}\`: the app pods should be Running.`, check: (f) => (app(f)?.ready ?? 0) >= 1 },
      { id: 'drift', text: 'Scale by hand and watch Flux revert it', hint: `\`kubectl scale deployment duckeats -n ${APP_NS} --replicas=5\`, then wait for the next Flux sync or run \`flux reconcile kustomization duckeats\`.`, check: (f) => {
        if (Number((f.p.gitops as Any)?.driftCorrections ?? 0) > 0 && ran(f, /scale\b.*duckeats/)) return true;
        const s = [...f.typed].reverse().find((t) => t.exit === 0 && /scale\b.*duckeats/.test(t.line) && /--replicas[= ](\d+)/.test(t.line));
        if (!s) return false;
        const want = Number(/--replicas[= ](\d+)/.exec(s.line)![1]);
        return !!app(f) && app(f).replicas !== want;
      } },
      { id: 'order', text: 'Place an order with curl', hint: `\`curl -X POST http://duckeats.${APP_NS}.svc/orders -d '{"item":"quackburger"}'\``, check: (f) => ran(f, /^curl\b.*(-X\s*POST|-d|--data)\b.*duckeats/) },
    ],
  },
  {
    id: 'autoscaling',
    title: 'Autoscaling is a feedback loop',
    minutes: '40–55',
    body: [
      "The HorizontalPodAutoscaler, HPA for short, is one more controller. It reads CPU usage from the metrics API and changes the number of replicas of a Deployment so that each pod stays near 50% of the CPU it requested. In this part you add it through git, load the app until the cluster runs out of room, and watch it scale back down.",
      "- `kubectl top nodes` and `kubectl top pods -n duckeats` show the CPU and memory in use. Each node has 2 CPUs, which `kubectl top` counts as 2000m (millicores), and each DuckEats pod asks for 300m, so the cluster fills up quickly.",
      "Add the autoscaler through git, not kubectl. In the `duckeats` folder:\n- `sed -i 's/^# //' hpa.yaml` removes the comment marks from the HPA manifest, which turns it on.\n- `sed -i 's/# - hpa.yaml/- hpa.yaml/' kustomization.yaml` adds the file to the list that Flux applies.\n- `sed -i 's/replicas: 2//' deployment.yaml` removes the fixed replica count; otherwise Flux would keep setting 2 and the HPA would keep changing it. If you prefer an editor, `edit <file>` opens one on the full screen.\n- `git commit -am \"autoscale duckeats\"` records the change, `git push` sends it to the server, and `flux reconcile kustomization duckeats --with-source` makes Flux fetch and apply it now. A short dip to one replica while Flux applies the change is normal.\n- `kubectl get hpa -n duckeats` shows the autoscaler: its target, the current CPU and the number of replicas.",
      "Now load the app:\n- `hey -z 3m -q 25 -c 4 -m POST http://duckeats.duckeats.svc/orders` sends orders for three minutes (`-z 3m`) from four workers (`-c 4`), each sending 25 requests a second (`-q 25`), so 100 requests a second in total. It runs in the background, so the prompt comes back at once.\n- In pane 2, press Ctrl+C and run `dashboard`: it shows requests per second, latency, CPU and replicas as they change.\n- `kubectl get hpa -n duckeats -w` shows the HPA raising the replica count. When the nodes run out of CPU, new pods stay Pending in `kubectl get pods -n duckeats`: the scheduler has nowhere to put them. `kubectl describe pod <name> -n duckeats` shows why at the bottom, in its events.\n- `load stop` stops the traffic. The HPA waits for its stabilisation window of 30 seconds and then returns to two replicas.",
    ],
    goals: [
      { id: 'top', text: 'Read the metrics with kubectl top', hint: '`kubectl top pods -n duckeats`', check: (f) => ran(f, /^(kubectl|k)\s+top\b/) },
      { id: 'hpa', text: 'Create the autoscaler through git', hint: 'Edit the clone, `git commit -am …`, `git push`, then `kubectl get hpa -n duckeats`.', check: (f) => !!hpa(f) },
      { id: 'scale-up', text: 'Load makes the replicas grow', hint: '`hey -z 3m -q 25 -c 4 -m POST http://duckeats.duckeats.svc/orders`, then watch `kubectl get hpa -n duckeats -w`.', check: (f) => { const x = hpa(f); return !!x && x.current > x.min; } },
      { id: 'pending', text: 'See a pod stuck in Pending', hint: 'Keep the load running: at 100 requests per second the autoscaler asks for more pods than the nodes can hold. `kubectl get pods -n duckeats` shows them, and `kubectl describe pod <name>` tells why.', check: (f) => appPods(f).some((p: Any) => p.phase === 'Pending') },
      { id: 'scale-down', text: 'The load stops and replicas go back down', hint: '`load stop`, then wait about a minute.', check: (f) => { const x = hpa(f); return !!x && f.done.has('scale-up') && x.current <= x.min; } },
    ],
  },
  {
    id: 'failover',
    title: 'Pull the plug',
    minutes: '55–65',
    body: [
      "In this part you break a node on purpose while the app is under load and measure how long the app was down. You will see three controllers react: the node lifecycle controller notices the node is gone, CloudNativePG promotes a replica to primary, and the Services stop sending traffic to pods on the dead node.",
      "- `kubectl get clusters -n duckeats` shows which instance is the primary in the PRIMARY column, and `kubectl get pods -n duckeats -o wide` shows its node.\n- `hey -z 5m -q 20 http://duckeats.duckeats.svc/orders` keeps reading the orders for five minutes in the background. `load status` shows how many requests succeeded and failed so far.\n- `node off srv2` powers off that node; use the name of your primary's node. Its kubelet stops reporting in, and requests that reach it start to fail.\n- `kubectl get nodes -w` shows the node turn NotReady about 20 seconds later, when the node lifecycle controller notices that its heartbeat stopped. Press Ctrl+C to stop watching.\n- `kubectl get clusters -n duckeats -w` shows CloudNativePG promote a replica: the PRIMARY column changes to another instance.\n- `curl http://duckeats.duckeats.svc/orders` checks that the app answers again. If both app pods happened to run on the node you powered off, the app stays down: Kubernetes waits five minutes before it moves pods off a lost node. Power the node back on and try again.\n- `node on srv2` powers the node back on. The old primary rejoins as a replica, and `load status` shows how long the app was down.",
    ],
    goals: [
      { id: 'kill-primary', text: 'Power off the node of the primary', hint: `The primary's node is in \`kubectl get pods -n ${APP_NS} -o wide\`; then \`node off <node>\`.`, check: (f) => {
        const n = primaryNode(f);
        const failed: string[] = C(f).failedNodes ?? [];
        if (n && failed.includes(n)) {
          memo.killedNode = n;
          memo.killedPrimary = db(f)?.primary;
          return true;
        }
        return false;
      } },
      { id: 'failover', text: 'A replica becomes the new primary', hint: `\`kubectl get clusters -n ${APP_NS} -w\` shows the primary change.`, check: (f) => {
        const c = db(f);
        const n = primaryNode(f);
        return f.done.has('kill-primary') && !!c && c.primary !== memo.killedPrimary && !!n && !(C(f).failedNodes ?? []).includes(n);
      } },
      { id: 'recovered', text: 'The app answers again', hint: `\`curl http://duckeats.${APP_NS}/orders\``, check: (f) => ran(f, /^curl\b.*duckeats/, after(f, 'failover')) },
      { id: 'node-back', text: 'Power the node back on', hint: '`node on <node>`', check: (f) => f.done.has('kill-primary') && (C(f).failedNodes ?? []).length === 0 },
    ],
  },
  {
    id: 'state',
    title: 'Where state lives',
    minutes: '65–85',
    body: [
      "A cluster keeps its state in three places: etcd holds the objects, git holds the desired state, and backups hold the data. In this part you set up backups, then delete everything in the `duckeats` namespace and bring it back from git and from the backup.",
      "First, send the database's backups to object storage, a MinIO server that runs in its own namespace, `backup`. Because it lives outside `duckeats`, deleting `duckeats` does not touch it.\n- `cd ~` goes back to the home folder, where the manifests are.\n- `cat backup.yaml` shows the change: the Cluster gets a `barmanObjectStore` section with the MinIO address and a bucket.\n- `kubectl apply -f backup.yaml` turns on continuous archiving: from now on the database's write-ahead log, the record of every change, streams to MinIO.\n- `kubectl apply -f backup-now.yaml` creates a Backup object, and the operator takes a base backup, a full copy of the database.\n- `kubectl get backups -n duckeats` shows it completed, and `mc ls -r minio/backups` lists the files in the bucket.\n- Place a few more orders with `curl -X POST http://duckeats.duckeats.svc/orders -d '{\"item\":\"quackburger\"}'`. They are not in the base backup, but the write-ahead log carries them to MinIO too.",
      "Now the finale:\n- `nuke` deletes the `duckeats` namespace, and Kubernetes deletes everything in it: the app, the database, its Secrets and every order. Before that it writes the current time into `restore.yaml`.\n- Within a minute Flux puts the namespace and the app back, because both are described in git. `kubectl get pods -n duckeats` shows the app pods again.\n- `curl http://duckeats.duckeats.svc/orders` fails: the database was never in git, so it did not come back, and the orders exist only in the backup now.",
      "Restore the orders:\n- `cat restore.yaml` shows a Cluster that starts from the backup instead of an empty database: `bootstrap.recovery` points at the backups in MinIO, and `targetTime` is the moment just before the nuke.\n- `kubectl apply -f restore.yaml` creates it. CloudNativePG copies the base backup and replays the write-ahead log up to `targetTime`.\n- `curl http://duckeats.duckeats.svc/orders` lists the orders again, including the ones you placed after the base backup.",
    ],
    goals: [
      { id: 'backup-on', text: 'Turn on backups to object storage', hint: '`kubectl apply -f backup.yaml`', check: (f) => !!db(f)?.backup },
      { id: 'backup-done', text: 'Take a base backup', hint: `\`kubectl apply -f backup-now.yaml\`, then \`kubectl get backups -n ${APP_NS}\`.`, check: (f) => (C(f).backups ?? []).some((b: Any) => b.phase === 'completed') },
      { id: 'nuke', text: 'Nuke the namespace', hint: '`nuke`', check: (f) => ran(f, /^nuke\b/) },
      { id: 'flux-back', text: 'Flux brings the app back, without orders', hint: `\`kubectl get pods -n ${APP_NS}\` and \`curl http://duckeats.${APP_NS}/orders\`.`, check: (f) => f.done.has('nuke') && (app(f)?.ready ?? 0) >= 1 },
      { id: 'restored', text: 'Restore the database to a point in time', hint: '`cat restore.yaml` shows the target time, then `kubectl apply -f restore.yaml`.', check: (f) => f.done.has('nuke') && !!db(f)?.recovery && (db(f)?.ready ?? 0) >= 1 },
      { id: 'orders-back', text: 'The orders are back', hint: `\`curl http://duckeats.${APP_NS}/orders\``, check: (f) => {
        const restored = ((f.p.cnpg as Any)?.clusters ?? []).find((c: Any) => c.namespace === APP_NS && c.recoveredFrom);
        return ran(f, /^curl\b.*duckeats.*orders/, after(f, 'restored')) && Number(restored?.orders ?? 0) > 0 && Number((f.p.app as Any)?.totalOrders ?? 0) > 0;
      } },
    ],
  },
  {
    id: 'recap',
    title: 'What you saw',
    minutes: '85–90',
    body: [
      'Every part of this cloud was a controller comparing a desired state with the real one: the ReplicaSet that recreated your pod, the operator that built and failed over Postgres, the autoscaler that followed the load, and Flux that rebuilt the app from git.',
      'State survived only where you put it on purpose. The objects lived in etcd, the app in git and the orders in backups. The nuke took the first, and the other two brought the cloud back.',
    ],
    goals: [],
  },
];

export const ALL_GOALS: Goal[] = PARTS.flatMap((p) => p.goals);
